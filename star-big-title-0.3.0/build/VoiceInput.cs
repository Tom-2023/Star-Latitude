// Offline constrained list recognition. A probe reads language metadata; it
// does not construct a recognizer. No raw transcript leaves this process.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Windows.Globalization;
using Windows.Media.Devices;
using Windows.Media.SpeechRecognition;

internal static class VoiceInput {
    static readonly object LogLock = new object();
    internal static readonly ManualResetEvent Done = new ManualResetEvent(false);
    static volatile bool active;
    internal static void Emit(string value) {
        lock (LogLock) {
            try { Console.Out.WriteLine(value); Console.Out.Flush(); }
            catch { Done.Set(); }
        }
    }
    internal static string Canon(string phrase) {
        return String.Concat(phrase.ToLowerInvariant().Where(ch => Char.IsLetterOrDigit(ch)));
    }
    static void Changed(object sender, DefaultAudioCaptureDeviceChangedEventArgs args) {
        // Do not silently switch to a different microphone.
        if (args.Role != AudioDeviceRole.Default && args.Role != AudioDeviceRole.Communications) return;
        active = false;
        Emit("ERROR device");
        Done.Set();
    }
    // Standalone output-only mode. No capture device, command grammar, cloud
    // service or speaker is opened. PCM goes back to the app's master mixer.
    static int Radio(bool list) {
        if (!Console.IsInputRedirected || !Console.IsOutputRedirected) return 2;
        using (var speech = new System.Speech.Synthesis.SpeechSynthesizer()) {
            var voices = speech.GetInstalledVoices().Where(v => v.Enabled)
                .Select(v => v.VoiceInfo)
                .Where(v => v.Culture.TwoLetterISOLanguageName == "zh" || v.Culture.TwoLetterISOLanguageName == "en")
                .ToArray();
            if (list) {
                foreach (var v in voices)
                    Emit("SPEAKER " + v.Culture.Name + " " + Convert.ToBase64String(Encoding.UTF8.GetBytes(v.Name)));
                return 0;
            }
            var format = new System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,
                System.Speech.AudioFormat.AudioBitsPerSample.Sixteen,
                System.Speech.AudioFormat.AudioChannel.Mono);
            int count = 0;
            string line;
            while ((line = Console.ReadLine()) != null) {
                if (line.Length > 2048 || ++count > 2) return 2;
                var p = line.Split('\t');
                if (p.Length != 3 || (p[0] != "zh" && p[0] != "en")) return 2;
                var voice = Encoding.UTF8.GetString(Convert.FromBase64String(p[1]));
                var text = Encoding.UTF8.GetString(Convert.FromBase64String(p[2]));
                if (text.Length == 0 || text.Length > 160 || text.Any(Char.IsControl)) return 2;
                var match = voices.Where(v => v.Culture.TwoLetterISOLanguageName == p[0])
                    .OrderByDescending(v => v.Name == voice).ThenByDescending(v => v.Culture.Name == (p[0] == "zh" ? "zh-CN" : "en-US"))
                    .FirstOrDefault();
                if (match == null) { Emit("ERROR language"); return 3; }
                using (var stream = new System.IO.MemoryStream()) {
                    speech.SelectVoice(match.Name);
                    speech.SetOutputToAudioStream(stream,format);
                    speech.Speak(text);
                    speech.SetOutputToNull();
                    if (stream.Length <= 0 || stream.Length > 640000) return 4;
                    Emit("SAMPLE " + Convert.ToBase64String(stream.ToArray()));
                }
            }
            return count > 0 ? 0 : 2;
        }
    }
#if SL_KWS
    internal static bool UseKws;
#endif
    static int Run(string[] args) {
        Console.InputEncoding = new UTF8Encoding(false);
        Console.OutputEncoding = new UTF8Encoding(false);
        if (args.Length == 1 && args[0] == "--radio-voices") return Radio(true);
        if (args.Length == 1 && args[0] == "--radio-render") return Radio(false);
        if (args.Length == 1 && args[0] == "--devices") return Inputs.Enumerate();
        if (args.Length == 2 && args[0] == "--meter" && Console.IsInputRedirected && Console.IsOutputRedirected) return Inputs.Meter(args[1]);
        var langs = SpeechRecognizer.SupportedGrammarLanguages;
        if (args.Length == 1 && args[0] == "--probe") {
            foreach (var l in langs) Emit("LANG " + l.LanguageTag);
            foreach (var tag in Inputs.Languages()) Emit("PCM " + tag);
            return 0;
        }
#if SL_KWS
        if (args.Length == 4 && args[3] == "--kws" && (args[0] == "--input" || args[0] == "--check-input")) {
            UseKws = true;
            args = args.Take(3).ToArray();
        }
#endif
        bool local = args.Length == 3 && (args[0] == "--input" || args[0] == "--check-input");
        if (!local && (args.Length != 2 || (args[0] != "--listen" && args[0] != "--check"))) return 2;
        Language lang = langs.FirstOrDefault(l => l.LanguageTag == args[1]);
        if (!local && lang == null) { Emit("ERROR language"); return 3; }
        if (!Console.IsInputRedirected || !Console.IsOutputRedirected) return 2;
        string line;
        var phrases = new List<string>();
        var ids = new Dictionary<string,int>();
        while ((line = Console.ReadLine()) != null && line != ".") {
            if (line.Length > 88 || phrases.Count >= 16384) return 2;
            var key = Canon(line);
            if (key.Length == 0 || ids.ContainsKey(key)) return 2;
            ids.Add(key,phrases.Count);
            phrases.Add(line);
        }
        if (line != "." || phrases.Count < 2) return 2;
        if (local) {
            if (args[2] == "default") MediaDevice.DefaultAudioCaptureDeviceChanged += Changed;
            try { return Inputs.Local(args[1],args[2],phrases,ids,args[0]=="--check-input"); }
            finally { if (args[2] == "default") MediaDevice.DefaultAudioCaptureDeviceChanged -= Changed; }
        }
        var list = new SpeechRecognitionListConstraint(phrases,"SL-Deck");
        if (args[0] == "--check") {
            Emit("LIST " + list.Commands.Count);
            return 0;
        }
        // Explicitly authorized mode only. Parent closes the pipe on suspend,
        // seat change, expiration, app exit and after accepting one command.
        var stop = new Thread(delegate() { try { Console.ReadLine(); } catch {} finally { Done.Set(); } });
        stop.IsBackground = true;
        stop.Start();
        if (Done.WaitOne(0)) return 0;
        MediaDevice.DefaultAudioCaptureDeviceChanged += Changed;
        try {
            using (var sr = new SpeechRecognizer(lang)) {
                sr.Constraints.Add(list);
                var compiled = sr.CompileConstraintsAsync().AsTask().GetAwaiter().GetResult();
                if (compiled.Status != SpeechRecognitionResultStatus.Success) {
                    Emit("ERROR grammar"); return 4;
                }
                if (Done.WaitOne(0)) return 0;
                var session = sr.ContinuousRecognitionSession;
                session.ResultGenerated += (sender, e) => {
                    if (!active || Done.WaitOne(0)) return;
                    var r = e.Result;
                    int id;
                    if (r.Status != SpeechRecognitionResultStatus.Success ||
                        r.Confidence != SpeechRecognitionConfidence.High ||
                        !ids.TryGetValue(Canon(r.Text),out id)) {
                        Emit("REJECT"); return;
                    }
                    Emit("MATCH " + id);
                };
                session.Completed += (sender, e) => {
                    if (Done.WaitOne(0)) return;
                    active = false;
                    Emit(e.Status == SpeechRecognitionResultStatus.TimeoutExceeded ? "TIMEOUT" : "ERROR stopped");
                    Done.Set();
                };
                session.StartAsync().AsTask().GetAwaiter().GetResult();
                active = true;
                if (!Done.WaitOne(0)) Emit("READY");
                Done.WaitOne();
                active = false;
                try { session.CancelAsync().AsTask().Wait(500); } catch {}
            }
        } finally { MediaDevice.DefaultAudioCaptureDeviceChanged -= Changed; }
        return 0;
    }
    [MTAThread]
    static int Main(string[] args) {
        try { return Run(args); }
        catch (UnauthorizedAccessException) { Emit("ERROR permission"); }
        catch (Exception e) {
            uint code = unchecked((uint)e.HResult);
            if (code == 0x80070005 || code == 0x80045509) Emit("ERROR permission");
            else if (code == 0x80070490 || code == 0x88890004 || code == 0x8889000A) Emit("ERROR device");
            else Emit("ERROR runtime");
        }
        return 5;
    }
}
