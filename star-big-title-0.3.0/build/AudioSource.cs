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
#if SL_KWS
        public WakeKws Spotter;
#endif
        public void Feed(byte[] samples,int n) {
#if SL_KWS
            if(Spotter!=null)Spotter.Remember(samples,n);
#endif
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
        const string addressed=@"^(?:(?:你好|嗨|哈喽|嘿|在吗|你在吗)?(?:伊森|依森|eason|eson)啊?|(?:伊森|依森|eason|eson)(?:你好|在吗|你在吗)|(?:hello|hi|hey|areyouthere)(?:eason|eson)|(?:eason|eson)areyouthere)$";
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
    // Reject empty callbacks, isolated clicks and a near-silent noise floor.
    // Check only the supplied utterance. Do not persist audio or open a device.
    static bool HasSignal(RecognitionResult r) {
        if(r==null||r.Audio==null)return false;
        var audio=r.Audio;
        if(audio.Duration.TotalMilliseconds<120)return false;
        if(audio.Format.SamplesPerSecond!=16000||audio.Format.BitsPerSample!=16||audio.Format.ChannelCount!=1)return true;
        using(var raw=new MemoryStream()){
            try{
                audio.WriteToAudioStream(raw);
                var samples=raw.GetBuffer();
                int voiced=0;
                for(int i=0;i+640<=raw.Length;i+=640){
                    long energy=0;
                    for(int j=i;j<i+640;j+=2){
                        int x=(short)(samples[j]|(samples[j+1]<<8));
                        energy+=(long)x*x;
                    }
                    if(energy>=320L*48*48&&++voiced>=4)return true;
                }
                return false;
            }finally{Array.Clear(raw.GetBuffer(),0,(int)raw.Length);}
        }
    }
    public static int Local(string tag,string device,List<string> phrases,Dictionary<string,int> ids, bool check) {
        bool remote=device=="phone";
        if(!remote&&!check)WatchParent();
        var recognized=SpeechRecognitionEngine.InstalledRecognizers().FirstOrDefault(d=>d.Culture.Name==tag);
        if(recognized==null){VoiceInput.Emit("ERROR language");return 3;}
        Endpoint dvc=remote||check?null:Find(device);
        if(!remote&&!check&&dvc==null){VoiceInput.Emit("ERROR device");return 3;}
#if SL_KWS
        using(var pending=VoiceInput.UseKws?new WakeKws.Pending(tag,ids):null)
#endif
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
                    "你好","你好啊","嗨","哈喽","嗨你好","你在吗","在吗","嘿","有人吗","请问在吗","谁在说话","谁啊",
                    "你叫什么","你叫什么名字","你叫什么来着","你的名字是什么","你是谁","你怎么样",
                    "今天天气","今天的天气怎么样","天气怎么样","天气如何","明天会下雨吗","现在几点",
                    "嗯","嗯嗯","哦","听得到吗","喂喂","收到","明白","我在开船","你在哪儿","队友去哪里了","我在看屏幕","等我一下","等一下","谢谢你"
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
                recognizer.LoadGrammar(new Grammar(calls){Priority=2});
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
                // Short names and navigation requests are complete desktop
                // commands. Without its own path SAPI can prune e.g. 安卓
                // before considering it in the 14k-entry optional prefix list.
                // Only include existing labels. Never add an action to the map.
                if(actions.Contains("连接安卓")&&actions.Contains("安卓教程")){
                    // A short label following Eson can mask the final "在吗".
                    // Keep short navigation names and their addressed forms
                    // separate from the optional English-name branch.
                    var shortNames=actions.Where(t=>t=="概览"||t=="平板").ToArray();
                    if(shortNames.Length>0){
                        var labelsOnly=new GrammarBuilder{Culture=recognized.Culture};
                        labelsOnly.Append(new Choices(shortNames));
                        recognizer.LoadGrammar(new Grammar(labelsOnly));
                        var addressedNames=wakes.Where(n=>n!="Eson"&&n!="Eason").ToArray();
                        if(addressedNames.Length>0){
                            var addressed=new GrammarBuilder{Culture=recognized.Culture};
                            addressed.Append(new Choices(addressedNames.SelectMany(n=>shortNames.Select(t=>n+t)).ToArray()));
                            recognizer.LoadGrammar(new Grammar(addressed));
                        }
                        actions=actions.Except(shortNames).ToArray();
                    }
                    var nameCheck=wakes.Where(t=>(t=="伊森"||t=="依森"||t=="Eason"||t=="Eson")&&ids.ContainsKey(VoiceInput.Canon(t+"在吗"))).ToArray();
                    if(nameCheck.Length>0){
                        var checkIn=new GrammarBuilder{Culture=recognized.Culture};
                        checkIn.Append(new Choices(nameCheck));
                        checkIn.Append(new Choices(new[]{"在吗","在么","在嘛"}));
                        recognizer.LoadGrammar(new Grammar(checkIn){Priority=2});
                    }
                    // Give a standalone reply a real path. Do not rank bare
                    // phone model names above the wake word or mode names.
                    var endings=actions.Where(t=>new[]{"拜拜","白白","取消","算了","退下","拜拜伊森","伊森拜拜","再见","先这样","不用了"}.Contains(t)).ToArray();
                    if(endings.Length>0){
                        var replies=new GrammarBuilder{Culture=recognized.Culture};
                        replies.Append(new Choices(endings));
                        recognizer.LoadGrammar(new Grammar(replies){Priority=2});
                    }
                    var shortTurns=actions.Where(t=>System.Text.RegularExpressions.Regex.IsMatch(t,
                        @"^(?:换个?皮肤|换个?主题|(?:换个?|换成|切换到|切到)?(?:雾蓝|雾兰|木兰|木子|木紫|暮紫|石墨|昼夜|尼克斯一)(?:皮肤|主题|啊|吧)?|拜拜|白白|拜拜伊森|伊森拜拜|再见|先这样|退下|退下吧|先退下|算了|取消|不用了|停止监听)$")).ToArray();
                    if(shortTurns.Length>0){
                        var turns=new GrammarBuilder{Culture=recognized.Culture};
                        turns.Append(new Choices(shortTurns));
                        recognizer.LoadGrammar(new Grammar(turns){Priority=1});
                    }
                    var labels=new[]{
                        "实体控制台","打开实体控制台","切换到实体控制台","去实体控制台","实体键盘","打开实体键盘","控制台","打开控制台","妙联宝",
                        "所有记录","航程回顾","切换皮肤","声音设置","如何连接苹果手机","近三天","打开设置","安卓",
                        "打开飞行报告","连接安卓","连接手机","如何连接安卓手机","近一天","近七天","详细记录",
                        "飞行报告","音频设置","显示校准","记录设置","报告概览","今日航签","打开星图","打开详细记录",
                        "伊森助手","桌面语音","打开音频设置","苹果","连接华为手机","如何连接华为手机","连接鸿蒙","手机","平板","换个皮肤"
                    };
                    var devices=actions.Where(t=>labels.Contains(t)).ToArray();
                    if(devices.Length>0){
                        var quick=new GrammarBuilder{Culture=recognized.Culture};
                        quick.Append(new Choices(devices));
                        recognizer.LoadGrammar(new Grammar(quick){Priority=1});
                        if(wakes.Length>0){
                            var named=new GrammarBuilder{Culture=recognized.Culture};
                            named.Append(new Choices(wakes));
                            named.Append(new Choices(devices));
                            recognizer.LoadGrammar(new Grammar(named){Priority=1});
                        }
                    }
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
#if SL_KWS
            var spotter=pending==null?null:pending.Get();
            if(VoiceInput.UseKws)VoiceInput.Emit(spotter==null?"KWS unavailable":"KWS ready");
            input.Spotter=spotter;
#endif
            if(check){VoiceInput.Emit("LIST "+phrases.Count);return 0;}
            if(VoiceInput.Done.WaitOne(0))return 0;
            var fmt=new SpeechAudioFormatInfo(16000,AudioBitsPerSample.Sixteen,AudioChannel.Mono);
            recognizer.SetInputToAudioStream(input,fmt);
            recognizer.InitialSilenceTimeout=TimeSpan.Zero;
            recognizer.BabbleTimeout=TimeSpan.FromSeconds(4);
            recognizer.EndSilenceTimeout=TimeSpan.FromMilliseconds(290);
            recognizer.EndSilenceTimeoutAmbiguous=TimeSpan.FromMilliseconds(490);
            // Both grammar engines share this gate. Low-confidence SAPI text
            // never executes. The optional local detector can only return a
            // current vocabulary ID after checking the complete audio segment.
            Action<RecognitionResult,bool> dispatch=delegate(RecognitionResult r,bool recognizedSpeech){
                if(VoiceInput.Done.WaitOne(0))return;
                try{if(!HasSignal(r)){VoiceInput.Emit("REJECT");return;}}
                catch{VoiceInput.Emit("REJECT");return;}
                bool chatter=r!=null&&r.Grammar!=null&&r.Grammar==conversation;
                string outcome=recognizedSpeech&&r!=null&&!chatter&&r.Confidence>=.74f?
                    MatchLocal(r.Text,ids,wakes,courtesy):"REJECT";
#if SL_KWS
                if(spotter!=null)outcome=spotter.Decide(r,outcome,chatter);
#endif
                if(!VoiceInput.Done.WaitOne(0))VoiceInput.Emit(outcome);
            };
            recognizer.SpeechRecognized+=(sender,args)=>dispatch(args.Result,true);
            recognizer.SpeechRecognitionRejected+=(sender,args)=>dispatch(args.Result,false);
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
