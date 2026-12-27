// WASAPI capture into a bounded, memory-only PCM pipe. --devices is metadata
// only. --meter never constructs a recognizer. No endpoint volume writes.
using System;
using System.IO;
using System.Text;
using System.Threading;
using System.Linq;
using System.Diagnostics;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Speech.AudioFormat;
using System.Speech.Recognition;

internal static class Inputs {
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Devices {
        void EnumAudioEndpoints(int flow, int mask, out Collection c);
        void GetDefaultAudioEndpoint(int flow, int role, out Endpoint dev);
    }
    [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Collection {
        void GetCount(out uint n);
        void Item(uint i, out Endpoint d);
    }
    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Endpoint {
        void Activate(ref Guid id, int context, IntPtr param, [MarshalAs(UnmanagedType.IUnknown)]out object r);
        void OpenPropertyStore(int readOnly, out Store s);
        void GetId([MarshalAs(UnmanagedType.LPWStr)]out string id);
    }
    [StructLayout(LayoutKind.Sequential)] struct PropertyKey { public Guid fmt; public uint id; }
    [StructLayout(LayoutKind.Explicit,Size=24)] struct Variant {
        [FieldOffset(0)] public ushort kind;
        [FieldOffset(8)] public IntPtr pointer;
    }
    [DllImport("ole32.dll")] static extern int PropVariantClear(ref Variant p);
    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Store {
        void GetCount(out uint n);
        void GetAt(uint i,out PropertyKey key);
        void GetValue(ref PropertyKey key,out Variant v);
    }
    [StructLayout(LayoutKind.Sequential,Pack=2)] struct Pcm {
        public ushort format, channels;
        public uint samples, bytes;
        public ushort align, bits, extra;
    }
    [ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Client {
        void Initialize(int mode,uint flags,long duration,long period,ref Pcm format,IntPtr session);
        void GetBufferSize(out int size);
        void GetStreamLatency(out long latency);
        void GetCurrentPadding(out uint n);
        void IsFormatSupported();
        void GetMixFormat();
        void GetDevicePeriod();
        void Start();
        void Stop();
        void Reset();
        void SetEventHandle();
        void GetService(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)]out object res);
    }
    [ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Capture {
        void GetBuffer(out IntPtr buf, out int count, out uint flags, IntPtr pos, IntPtr qpc);
        void ReleaseBuffer(int count);
        void GetNextPacketSize(out int count);
    }
    static string Id(Endpoint d) {
        string raw; d.GetId(out raw);
        // Stable between reboots without sending any device path to a renderer.
        using(var hash=System.Security.Cryptography.SHA256.Create()) {
            return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(raw))).Replace("-","").ToLowerInvariant();
        }
    }
    static string Name(Endpoint d) {
        Store props; d.OpenPropertyStore(0,out props);
        var key=new PropertyKey {fmt=new Guid("A45C254E-DF1C-4EFD-8020-67D146A850E0"),id=14};
        Variant v; props.GetValue(ref key,out v);
        try { return v.kind==31 ? Marshal.PtrToStringUni(v.pointer) : null; }
        finally { PropVariantClear(ref v); }
    }
    static Endpoint Find(string id) {
        var e=(Devices)new Enumerator();
        Endpoint def=null; string system="";
        try { e.GetDefaultAudioEndpoint(1,0,out def); if(def!=null)system=Id(def); }catch(COMException){}
        if(id=="default")return def;
        Collection list; e.EnumAudioEndpoints(1,1,out list);
        uint n; list.GetCount(out n);
        for(uint i=0;i<Math.Min(256,n);i++) {
            try {
                Endpoint d; list.Item(i,out d);
                string code=Id(d);
                if(id!=null) {if(id==code)return d;continue;}
                string name=Name(d);
                if(!String.IsNullOrWhiteSpace(name))
                    VoiceInput.Emit("DEVICE "+code+" "+(code==system?"1":"0")+" "+Convert.ToBase64String(Encoding.UTF8.GetBytes(name)));
            } catch(COMException){}
        }
        return null;
    }
    static void WatchParent() {
        Thread thr=new Thread(delegate(){
            try{Console.ReadLine();}catch{}finally{ VoiceInput.Done.Set(); }
        });
        thr.IsBackground=true; thr.Start();
    }
    // Mono s16le 16 kHz, converted by the Windows audio engine in shared mode.
    // Keep the original session and the system mixer untouched.
    static void Pump(Endpoint dev, SoundPipe input) {
        var stop=VoiceInput.Done;
        Guid iid=typeof(Client).GUID;
        object o; dev.Activate(ref iid,23,IntPtr.Zero,out o);
        var c=(Client)o;
        var pcm=new Pcm{ format=1,channels=1,samples=16000,bytes=32000,align=2,bits=16 };
        c.Initialize(0,0x88000000u,1500000L,0,ref pcm,IntPtr.Zero);
        iid=typeof(Capture).GUID;
        c.GetService(ref iid,out o);
        var capture=(Capture)o;
        c.Start();
        var clock=Stopwatch.StartNew();
        long next=0;int peak=0;
        byte[] scratch=new byte[8192];
        if(!stop.WaitOne(0))VoiceInput.Emit("READY");
        try {
            while(!stop.WaitOne(12)) {
                int frames;
                capture.GetNextPacketSize(out frames);
                while(frames!=0&&!stop.WaitOne(0)){
                    IntPtr buf;uint flags;
                    capture.GetBuffer(out buf,out frames,out flags,IntPtr.Zero,IntPtr.Zero);
                    int used=frames*2;
                    try {
                        if(used<=0||used>scratch.Length)throw new IOException("Invalid capture packet");
                        if((flags&2)!=0)Array.Clear(scratch,0,used);
                        else Marshal.Copy(buf,scratch,0,used);
                        if(input!=null)input.Feed(scratch,used);
                        else for(int j=0;j<used;j+=2)peak=Math.Max(peak,Math.Abs((int)(short)(scratch[j]|(scratch[j+1]<<8))));
                    } finally {capture.ReleaseBuffer(frames);}
                    capture.GetNextPacketSize(out frames);
                }
                if(input==null&&clock.ElapsedMilliseconds>=next){
                    VoiceInput.Emit("LEVEL "+peak);
                    next=clock.ElapsedMilliseconds+80;peak=0;
                    if(clock.ElapsedMilliseconds>=10250)break;
                }
            }
        } finally{ c.Stop(); Array.Clear(scratch,0,scratch.Length); }
    }
    // A slow decoder must fail closed rather than execute an old spoken action.
    sealed class SoundPipe : Stream {
        readonly byte[] data=new byte[32000];
        int start,count;long position;bool done;
        public void Feed(byte[] samples,int n) {
            lock(data) {
                if(done)return;
                if(count+n>data.Length)throw new IOException("Delayed input");
                int pos=(start+count)%data.Length, first=Math.Min(n,data.Length-pos);
                Buffer.BlockCopy(samples,0,data,pos,first);
                if(first<n)Buffer.BlockCopy(samples,first,data,0,n-first);
                count+=n; Monitor.PulseAll(data);
            }
        }
        public void End(){lock(data){done=true;Array.Clear(data,0,data.Length);Monitor.PulseAll(data);}}
        public override int Read(byte[] b,int at,int size) {
            lock(data) {
                if(size==0)return 0;
                // SAPI interprets short reads as EOS, including the first partial capture packet.
                while(count<Math.Min(size,data.Length)&&!done&&!VoiceInput.Done.WaitOne(0))Monitor.Wait(data,100);
                if(done||VoiceInput.Done.WaitOne(0))return 0;
                int n=Math.Min(size,count), first=Math.Min(n,data.Length-start);
                Buffer.BlockCopy(data,start,b,at,first);
                if(first<n) Buffer.BlockCopy(data,0,b,at+first,n-first);
                position+=n;count-=n;start=(start+n)%data.Length;
                return n;
            }
        }
        public override bool CanRead{get{return true;}}
        public override bool CanWrite{get{return false;}}
        public override bool CanSeek{get{return false;}}
        public override long Length{get{return Int64.MaxValue;}}
        public override long Position{get{return position;}set{throw new NotSupportedException();}}
        public override void Flush(){}
        public override void SetLength(long l){throw new NotSupportedException();}
        public override void Write(byte[] b,int p,int count){throw new NotSupportedException();}
        public override long Seek(long a,SeekOrigin o){if(a==0&&o==SeekOrigin.Current)return position;throw new NotSupportedException();}
    }
    public static string[] Languages(){
        try{return SpeechRecognitionEngine.InstalledRecognizers().Select(d=>d.Culture.Name).Distinct().ToArray();}
        catch{return new string[0];}
    }
    public static int Enumerate(){
        Find(null);return 0;
    }
    public static int Meter(string id) {
        WatchParent();
        Endpoint ep=Find(id);
        if(ep==null){VoiceInput.Emit("ERROR device");return 3;}
        try{Pump(ep,null);}
        catch(COMException error){if((uint)error.HResult==0x80070005)throw;VoiceInput.Emit("ERROR device");return 3;}
        return 0;
    }
    static Thread Forward(SoundPipe pipe){
        var read=new Thread(delegate(){
            try{
                while(!VoiceInput.Done.WaitOne(0)){
                    var next=Console.ReadLine();
                    if(next==null||next.Length!=1708)break;
                    var data=Convert.FromBase64String(next);
                    if(data.Length!=1280)break;
                    pipe.Feed(data,data.Length);
                    Array.Clear(data,0,data.Length);
                }
            }catch{if(!VoiceInput.Done.WaitOne(0))VoiceInput.Emit("ERROR device");}
            finally{VoiceInput.Done.Set();pipe.End();}
        });
        read.IsBackground=true;read.Start();return read;
    }
    // The JS list begins with the addressed calls. Accept only named forms
    // from that block, longest first, even if an older list has bare greetings.
    internal static string[] WakePhrases(IEnumerable<string> phrases) {
        const string addressed=@"^(?:(?:你好|嘿|在吗|你在吗)?(?:伊森|依森|eason|eson)|(?:伊森|依森|eason|eson)(?:你好|在吗|你在吗)|(?:hello|hey|areyouthere)(?:eason|eson)|(?:eason|eson)areyouthere)$";
        return phrases.TakeWhile(word=>System.Text.RegularExpressions.Regex.IsMatch(VoiceInput.Canon(word),addressed))
                      .OrderByDescending(word=>VoiceInput.Canon(word).Length).ToArray();
    }
    internal static string[] Courtesy(bool zh) {
        return zh?new[]{"麻烦你","麻烦","请你","请","帮我","给我"}:new[]{"could you","can you","please"};
    }
    internal static string MatchLocal(string text,Dictionary<string,int> ids,string[] wakes,string[] courtesy) {
        int id;
        string key=VoiceInput.Canon(text);
        if(ids.TryGetValue(key,out id))return "MATCH "+id;
        bool prompt=false;
        foreach(var word in wakes){
            string call=VoiceInput.Canon(word);
            if(key.StartsWith(call,StringComparison.Ordinal)){
                key=key.Substring(call.Length);prompt=true;break;
            }
        }
        if(!ids.TryGetValue(key,out id)){
            foreach(var word in courtesy){
                string filler=VoiceInput.Canon(word);
                if(key.StartsWith(filler,StringComparison.Ordinal)){
                    key=key.Substring(filler.Length);break;
                }
            }
        }
        if(!ids.TryGetValue(key,out id)||wakes.Any(word=>VoiceInput.Canon(word)==key))return "REJECT";
        return "MATCH "+id+(prompt?" P":"");
    }
    public static int Local(string tag,string device,List<string> phrases,Dictionary<string,int> ids, bool check) {
        bool remote=device=="phone";
        if(!remote&&!check)WatchParent();
        var recognized=SpeechRecognitionEngine.InstalledRecognizers().FirstOrDefault(d=>d.Culture.Name==tag);
        if(recognized==null){VoiceInput.Emit("ERROR language");return 3;}
        Endpoint dvc=remote||check?null:Find(device);
        if(!remote&&!check&&dvc==null){VoiceInput.Emit("ERROR device");return 3;}
        using(var recognizer=new SpeechRecognitionEngine(recognized))
        using(var input=new SoundPipe()){
            var gb=new GrammarBuilder{Culture=recognized.Culture};
            // Reuse a single vocabulary under optional wake and courtesy tokens,
            // instead of expanding every model and place for every salutation.
            bool zh=tag.StartsWith("zh",StringComparison.OrdinalIgnoreCase);
            string[] wakes=WakePhrases(phrases),courtesy=Courtesy(zh);
            foreach(var block in new[]{wakes,courtesy}) {
                if(block.Length==0)continue;
                var prefixes=new GrammarBuilder{Culture=recognized.Culture};
                prefixes.Append(new Choices(block));
                gb.Append(prefixes,0,1);
            }
            // Give the name its own complete grammar. A single short utterance
            // otherwise competes with thousands of possible continuations.
            // WakePhrases sorts the leading block. Keep the original ID map.
            var actions=phrases.Skip(wakes.Length).ToArray();
            // Without alternatives, SAPI may treat casual questions and crew
            // chatter as a short name with almost 100% confidence. Give that
            // speech a non-command path without claiming any vocabulary IDs.
            Grammar conversation=null;
            if(zh&&wakes.Length>0){
                var chatter=new[]{
                    "你好","你好啊","你在吗","在吗","嘿","有人吗","请问在吗","谁在说话","谁啊",
                    "你叫什么","你叫什么名字","你叫什么来着","你的名字是什么","你是谁","你怎么样",
                    "今天天气","今天的天气怎么样","天气怎么样","天气如何","明天会下雨吗","现在几点",
                    "我在开船","你在哪儿","队友去哪里了","我在看屏幕","等我一下","等一下","谢谢你"
                }.Where(word=>!ids.ContainsKey(VoiceInput.Canon(word))).ToArray();
                if(chatter.Length>0){
                    var other=new GrammarBuilder{Culture=recognized.Culture};
                    other.Append(new Choices(chatter));
                    conversation=new Grammar(other);
                    recognizer.LoadGrammar(conversation);
                }
            }
            if(wakes.Length>0){
                var calls=new GrammarBuilder{Culture=recognized.Culture};
                calls.Append(new Choices(wakes));
                recognizer.LoadGrammar(new Grammar(calls));
            }
            if(zh){
                // Keep the name, replay verb and object separate. With 13k+
                // actions the optional prefix grammar can hear ArcCorp instead.
                // Only include existing media requests and existing call names.
                var names=wakes.Where(x=>x=="伊森"||x=="依森").ToArray();
                var replay=actions.Where(t=>t.Length>2&&t.StartsWith("重播",StringComparison.Ordinal))
                                  .Select(t=>t.Substring(2)).ToArray();
                if(names.Length>0&&replay.Length>0){
                    var media=new GrammarBuilder{Culture=recognized.Culture};
                    media.Append(new Choices(names));
                    media.Append("重播");
                    media.Append(new Choices(replay));
                    recognizer.LoadGrammar(new Grammar(media){Priority=1});
                }
                // Preserve the distinction between Nyx itself and the spoken
                // planet numbers. Keep the general grammar for polite requests.
                var locations=actions.Where(t=>t.StartsWith("尼克斯",StringComparison.Ordinal)).ToArray();
                if(locations.Length>0){
                    var nyx=new GrammarBuilder{Culture=recognized.Culture};
                    nyx.Append(new Choices(locations));
                    recognizer.LoadGrammar(new Grammar(nyx));
                }
            }
            if(actions.Length>0){
                gb.Append(new Choices(actions));
                recognizer.LoadGrammar(new Grammar(gb));
            }
            if(check){VoiceInput.Emit("LIST "+phrases.Count);return 0;}
            if(VoiceInput.Done.WaitOne(0))return 0;
            var fmt=new SpeechAudioFormatInfo(16000,AudioBitsPerSample.Sixteen,AudioChannel.Mono);
            recognizer.SetInputToAudioStream(input,fmt);
            recognizer.InitialSilenceTimeout=TimeSpan.Zero;
            recognizer.BabbleTimeout=TimeSpan.FromSeconds(4);
            recognizer.EndSilenceTimeout=TimeSpan.FromMilliseconds(290);
            recognizer.EndSilenceTimeoutAmbiguous=TimeSpan.FromMilliseconds(490);
            recognizer.SpeechRecognized+=(sender,args)=>{
                if(VoiceInput.Done.WaitOne(0))return;
                var r=args.Result;
                if(r==null||r.Grammar==conversation||r.Confidence<.74f){ VoiceInput.Emit("REJECT"); return; }
                VoiceInput.Emit(MatchLocal(r.Text,ids,wakes,courtesy));
            };
            recognizer.SpeechRecognitionRejected+=(sender,args)=>{
                if(!VoiceInput.Done.WaitOne(0))VoiceInput.Emit("REJECT");
            };
            recognizer.RecognizeCompleted+=(sender,args)=>{
                if(!VoiceInput.Done.WaitOne(0)){VoiceInput.Emit("ERROR stopped");VoiceInput.Done.Set();}
            };
            try {
                recognizer.RecognizeAsync(RecognizeMode.Multiple);
                if(remote) {
                    Forward(input);
                    VoiceInput.Emit("READY");
                    VoiceInput.Done.WaitOne();
                } else Pump(dvc,input);
            }catch(COMException error){
                if((uint)error.HResult==0x80070005)throw;
                VoiceInput.Emit("ERROR device");return 3;
            }finally{
                VoiceInput.Done.Set();
                input.End();
                try{recognizer.RecognizeAsyncCancel();}catch(InvalidOperationException){}
            }
        }
        return 0;
    }
}
