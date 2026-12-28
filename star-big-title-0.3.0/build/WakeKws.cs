// Optional name confirmation, local only. sherpa-onnx C ABI v2.0.4 x64.
// Pure local rescoring of one SAPI interval with the caller’s active IDs.
// No audio capture, outside service, or application controls here.
using System;
using System.IO;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Security.Cryptography;

internal sealed class WakeKws : IDisposable {
    const string Folder="wake-kws";
    // Production uses the same Windows known folder as voice-wake-path.cjs.
    // Never accept a destination from command-line text, cwd or an env var.
    static string ModelDirectory(){
        var home=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
#if SL_KWS_ISOLATED
        // Compiled only by tools/wake-060/test-offline.cjs.
        return Path.Combine(home.FullName,Folder);
#else
        if(String.Equals(home.Name,"generated",StringComparison.OrdinalIgnoreCase)&&home.Parent!=null&&
           String.Equals(home.Parent.Name,"build",StringComparison.OrdinalIgnoreCase))
            return Path.Combine(home.FullName,Folder);
        var local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if(String.IsNullOrEmpty(local)||local.Length<=3||local[1]!=':'||local[2]!='\\'||
           new DriveInfo(Path.GetPathRoot(local)).DriveType!=DriveType.Fixed)throw new IOException();
        return Path.Combine(local,"Star Latitude","Speech","kws-v1",Folder);
#endif
    }
    [StructLayout(LayoutKind.Sequential)]
    struct FileInfoNative {
        public uint Attributes;
        public System.Runtime.InteropServices.ComTypes.FILETIME Created,Accessed,Written;
        public uint Volume,HighSize,LowSize,Links,HighIndex,LowIndex;
    }
    [DllImport("kernel32.dll",SetLastError=true)]
    static extern bool GetFileInformationByHandle(Microsoft.Win32.SafeHandles.SafeFileHandle handle,out FileInfoNative info);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
    static extern uint GetFinalPathNameByHandle(Microsoft.Win32.SafeHandles.SafeFileHandle handle,StringBuilder name,uint size,uint flags);
    static void CheckFile(FileStream stream,string path){
        FileInfoNative info;
        var name=new StringBuilder(512);
        uint count=GetFinalPathNameByHandle(stream.SafeFileHandle,name,(uint)name.Capacity,0);
        if(count==0||count>=name.Capacity||!String.Equals(name.ToString(),@"\\?\"+path,StringComparison.OrdinalIgnoreCase)||
           !GetFileInformationByHandle(stream.SafeFileHandle,out info)||info.Links!=1||
           (info.Attributes&(uint)FileAttributes.ReparsePoint)!=0)throw new IOException();
    }
    static readonly string[] Files={
        "onnxruntime.dll",
        "sherpa-onnx-c-api.dll",
        "encoder-epoch-13-avg-2-chunk-8-left-64.int8.onnx",
        "decoder-epoch-13-avg-2-chunk-8-left-64.onnx",
        "joiner-epoch-13-avg-2-chunk-8-left-64.int8.onnx",
        "tokens.txt",
    };
    static readonly string[] Digests={
        "7F66F939A881BAF4F46A2216496798EDF4A1429878B646D12674AA62F27D8A25",
        "ED3560D8ABD22766F97C873C00E51701FA92BE2A2B9A20646E21A8CDE681FB6A",
        "2CA84D6BFE73E1EA3C9C49F600F7CAD1C9DDD423C53C906B8BFE802444DD78D5",
        "63A22DD60F40FFF082AC3E09AFA507F6787DA36DF76DED2FBE145FA233E22C21",
        "190D4067B4CC20B72A42A1916E69D92052000FB7051A427EBB1BC72A69207DC1",
        "2D3F32311F9B692B964DA3C90E830258D3E78E013CB0C992DBFB15CD5A1A71B0",
    };
    // The official API takes UTF-8 path strings, including on Windows.
    [StructLayout(LayoutKind.Sequential)]
    struct Model {
        public IntPtr Encoder,Decoder,Joiner,ParaEncoder,ParaDecoder,ZipCtc,Tokens;
        public int Threads;
        public IntPtr Provider;
        public int Debug;
        public IntPtr Kind,Unit,Bpe,TokensBuffer;
        public int TokensSize;
        public IntPtr NemoCtc,ToneCtc,Kaldi;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct Config {
        public int Rate,Bins;
        public Model Network;
        public int Paths,Blanks;
        public float Score,Threshold;
        public IntPtr KeywordFile,Keywords;
        public int Size;
    }
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
    static extern IntPtr LoadLibraryEx(string name,IntPtr reserved,uint flags);
    [DllImport("kernel32.dll",ExactSpelling=true)]
    static extern IntPtr GetProcAddress(IntPtr module,string name);
    [DllImport("kernel32.dll")]
    static extern bool FreeLibrary(IntPtr module);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate IntPtr NewDetector(ref Config config);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate IntPtr NewStream(IntPtr detector);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate void Release(IntPtr pointer);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate void Push(IntPtr stream,int rate,[In]float[] pcm,int samples);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int IsReady(IntPtr detector,IntPtr stream);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate void Step(IntPtr detector,IntPtr stream);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate IntPtr Result(IntPtr detector,IntPtr stream);
    IntPtr runtime,api,detector;
    Push accept;
    Step decode;
    IsReady ready;
    Result result;
    Release freeResult,freeStream,freeDetector;
    readonly object sync=new object();
    readonly List<IntPtr> pointers=new List<IntPtr>();
    int wakeIndex;
    volatile bool disabled;
    // SAPI can clip a leading "不要" from a rejected utterance. Keep a short
    // memory-only look-behind and include the already buffered endpoint tail
    // before checking the acoustic bounds. No samples survive disposal.
    readonly byte[] ring=new byte[7*32000];
    long cursor,consumed,blockedThrough;
    long deferredFrom=-1,deferredTo;
    string tablet;
    readonly HashSet<string> deckPages=new HashSet<string>();
    readonly HashSet<string> deskNames=new HashSet<string>();
    readonly HashSet<string> safeReplies=new HashSet<string>();
    public void Remember(byte[] data,int length) {
        lock(ring){
            if(disabled||length>ring.Length)return;
            int where=(int)(cursor%ring.Length),first=Math.Min(length,ring.Length-where);
            Buffer.BlockCopy(data,0,ring,where,first);
            if(first<length)Buffer.BlockCopy(data,first,ring,0,length-first);
            cursor+=length;
        }
    }
    byte[] Window(System.Speech.Recognition.RecognizedAudio audio,out long offset,out long boundary,out bool rejoined){
        long from=audio.AudioPosition.Ticks*16/10000*2;
        long to=from+audio.Duration.Ticks*16/10000*2;
        offset=Math.Max(0,from-(gearContext?22400:30400));
        // SAPI can split 收起起落架 or 伊森切换皮肤 into two callbacks.
        // Reuse the original window ONCE, including any
        // negation before the split. Remember offsets only, never a command.
        rejoined=deferredFrom>=0&&from>=deferredFrom&&from<=deferredTo+25600;
        if(rejoined)offset=Math.Min(offset,deferredFrom);
        deferredFrom=-1;
        boundary=to;
        lock(ring){
            long end=Math.Min(to+(deckPages.Count>0?35840:16000),cursor);
            if(offset<cursor-ring.Length||from<0||to<=from||to>cursor||end<=offset)return null;
            int count=(int)(end-offset);
            byte[] data=new byte[count];
            int where=(int)(offset%ring.Length),first=Math.Min(count,ring.Length-where);
            Buffer.BlockCopy(ring,where,data,0,first);
            if(first<count)Buffer.BlockCopy(ring,0,data,first,count-first);
            return data;
        }
    }

    T Export<T>(string symbol) where T:class {
        var address=GetProcAddress(api,"SherpaOnnx"+symbol);
        if(address==IntPtr.Zero)throw new EntryPointNotFoundException();
        return (T)(object)Marshal.GetDelegateForFunctionPointer(address,typeof(T));
    }
    IntPtr Utf8(string text){
        var buf=Encoding.UTF8.GetBytes(text+"\0");
        var ptr=Marshal.AllocHGlobal(buf.Length);
        pointers.Add(ptr);
        Marshal.Copy(buf,0,ptr,buf.Length);
        return ptr;
    }
    static IntPtr Library(string file) {
        // Restrict imports to the pinned pair and the Windows system directory.
        var mod=LoadLibraryEx(file,IntPtr.Zero,0x00000100u|0x00000800u);
        if(mod==IntPtr.Zero)throw new DllNotFoundException();
        return mod;
    }
    // Tight, bilingual by session. Text is resolved against the supplied
    // vocabulary. No keyword may synthesize a command in another context.
    static readonly string[][] Gear={
        new[]{"打开起落架","d ǎ k āi q ǐ l uò j ià"},
        new[]{"收起起落架","sh ōu q ǐ q ǐ l uò j ià"},
        new[]{"起落架放下","q ǐ l uò j ià f àng x ià"},
        new[]{"起落架升起","q ǐ l uò j ià sh ēng q ǐ"},
        new[]{"帮我打开起落架","b āng w ǒ d ǎ k āi q ǐ l uò j ià"},
        new[]{"帮我收起起落架","b āng w ǒ sh ōu q ǐ q ǐ l uò j ià"},
        new[]{"起落架打开","q ǐ l uò j ià d ǎ k āi"},
        new[]{"起落架收起起落架","q ǐ l uò j ià sh ōu q ǐ q ǐ l uò j ià"}
    };
    static readonly string[][] Desktop={
        // The Mandarin desktop grammar can confuse a short summary request
        // with a greeting. Verify the full phrase before accepting a shortcut.
        new[]{"实体控制台","sh í t ǐ k òng zh ì t ái :2.0 #0.24"},
        new[]{"打开实体控制台","d ǎ k āi sh í t ǐ k òng zh ì t ái :2.0 #0.24"},
        new[]{"控制台","k òng zh ì t ái :1.85 #0.26"},new[]{"打开控制台","d ǎ k āi k òng zh ì t ái :1.85 #0.26"},
        new[]{"实体键盘","sh í t ǐ j iàn p án :1.85 #0.26"},new[]{"打开实体键盘","d ǎ k āi sh í t ǐ j iàn p án :1.85 #0.26"},
        new[]{"妙联宝","m iào l ián b ǎo"},
        new[]{"概览","g ài l ǎn"},new[]{"报告概览","b ào g ào g ài l ǎn"},
        new[]{"所有记录","s uǒ y ǒu j ì l ù"},
        new[]{"航程回顾","h áng ch éng h uí g ù"},
        new[]{"切换皮肤","q iē h uàn p í f ū :1.65 #0.35"},
        new[]{"声音设置","sh ēng y īn sh è zh ì"},
        new[]{"如何连接苹果手机","r ú h é l ián j iē p íng g uǒ sh ǒu j ī"},
        new[]{"近三天","j ìn s ān t iān"},
        new[]{"打开设置","d ǎ k āi sh è zh ì"},
        new[]{"安卓","ān zh uó"},new[]{"打开飞行报告","d ǎ k āi f ēi x íng b ào g ào"},
        new[]{"连接安卓","l ián j iē ān zh uó"},
        new[]{"换个皮肤","h uàn g e p í f ū"},
        new[]{"换皮肤","h uàn p í f ū"},
        // 石墨 is polyphonic. Score complete turns too so a shorter keyword
        // inside a request never has to stand in for the whole sentence.
        new[]{"石墨","sh í m ò :1.55 #0.30"},new[]{"石墨","sh í m ó :1.55 #0.30"},
        new[]{"石墨皮肤","sh í m ò p í f ū"},new[]{"石墨皮肤","sh í m ó p í f ū"},
        new[]{"换成石墨","h uàn ch éng sh í m ò"},new[]{"换个石墨","h uàn g è sh í m ò"},
        new[]{"换成石墨皮肤","h uàn ch éng sh í m ò p í f ū"},
        new[]{"切换到石墨","q iē h uàn d ào sh í m ò :1.8 #0.35"},new[]{"切换石墨","q iē h uàn sh í m ò"},
        new[]{"换石墨","h uàn sh í m ò"},new[]{"换石墨","h uàn sh í m ó"},
        new[]{"换个石墨皮肤","h uàn g è sh í m ò p í f ū :2.0 #0.30"},new[]{"换个石墨皮肤","h uàn g è sh í m ó p í f ū :2.0 #0.30"},
        new[]{"算了","s uàn l e"},new[]{"算了","s uàn l a"},
        new[]{"拜拜伊森","b āi b āi y ī s ēn"},
        new[]{"拜拜","b ài b ài"},new[]{"白白","b ái b ái"},
        new[]{"拜拜","b āi b āi"},new[]{"拜拜","b ái b ai"},
        new[]{"拜拜","b ài b ai"},new[]{"拜拜","b ài b ài y ī s ēn"},
        new[]{"再见","z ài j iàn :1.55 #0.35"},new[]{"先这样","x iān zh è y àng :1.6 #0.35"},
        new[]{"鸿蒙","h óng m éng"},
        new[]{"退下","t uì x ià"},new[]{"取消","q ǔ x iāo"},
        new[]{"连接鸿蒙","l ián j iē h óng m éng"},
        new[]{"如何连接华为手机","r ú h é l ián j iē h uá w éi sh ǒu j ī"}
    };
    [StructLayout(LayoutKind.Sequential)]
    struct Hit {
        public IntPtr Key,Tokens,TokenArray;
        public int Length;
        public IntPtr Times;
        public float Start;
        public IntPtr Json;
    }
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate IntPtr ExtraStream(IntPtr detector,IntPtr keywords);
    ExtraStream extra;
    NewStream open;
    IntPtr nameKeywords,heyKeywords;
    bool hasCommands,gearContext;
    string summary,themeQuestion;
    readonly Dictionary<string,string> match=new Dictionary<string,string>();
    readonly Dictionary<string,int> directions=new Dictionary<string,int>();
    string Vocabulary(bool zh,Dictionary<string,int> ids,string name) {
        if(!zh)return name;
        gearContext=ids.ContainsKey("收起起落架")&&ids.ContainsKey("打开起落架");
        bool desk=ids.ContainsKey("安卓教程")&&ids.ContainsKey("连接安卓");
        if(desk==gearContext)return name;
        int tabletId;
        if(desk){
            foreach(var t in new[]{"华为","鸿蒙","平板","概览","安卓","苹果","手机","鸿蒙手机","华为手机"}){
                int idx;
                if(ids.TryGetValue(t,out idx))deskNames.Add("MATCH "+idx);
            }
            foreach(var t in new[]{"拜拜","白白","退下","取消","再见","先这样","算了","拜拜伊森","伊森拜拜","伊森白白"}){
                int idx;
                if(ids.TryGetValue(t,out idx))safeReplies.Add("MATCH "+idx);
            }
        }
        if(desk&&ids.TryGetValue("平板",out tabletId))tablet="MATCH "+tabletId;
        int overview;
        if(desk&&ids.TryGetValue("概览",out overview))summary="MATCH "+overview;
        if(desk&&ids.TryGetValue("切换皮肤",out overview))themeQuestion="MATCH "+overview;
        var phrases=gearContext?Gear:Desktop;
        var words=new StringBuilder();
        for(int i=0;i<phrases.Length;i++){
            int id;
            if(!ids.TryGetValue(phrases[i][0],out id))continue;
            if(desk&&(phrases[i][0].EndsWith("控制台",StringComparison.Ordinal)||
                      phrases[i][0].EndsWith("实体键盘",StringComparison.Ordinal)))deckPages.Add("MATCH "+id);
            string label="a"+i,withName="p"+i;
            words.Append(phrases[i][1]+" @"+label+"\n");
            bool dismiss=safeReplies.Contains("MATCH "+id);
            if(!dismiss)words.Append("y ī s ēn "+phrases[i][1]+" @"+withName+"\n");
            match[label]="MATCH "+id;
            // Require the complete name and the command in the same path.
            // A separate name hit never authorizes an unaddressed phrase.
            match[withName]="MATCH "+id+" P";
            if(gearContext)directions["MATCH "+id]=i%2;
        }
        if(words.Length==0)return name;
        words.Append("b ú y ào :1.7 #0.25 @no\nb ié :1.7 #0.25 @no\nb ù y ào @no\n");
        hasCommands=true;
        nameKeywords=Utf8("y ī s ēn :1.15 #0.22 @yisen");
        if(desk&&ids.ContainsKey("嘿伊森"))heyKeywords=Utf8("h ēi y ī s ēn :1.65 #0.25 @yisen");
        return words.ToString();
    }
    void Init(bool zh,Dictionary<string,int> ids) {
        if(IntPtr.Size!=8||Marshal.SizeOf(typeof(Model))!=144||Marshal.SizeOf(typeof(Config))!=192)
            throw new PlatformNotSupportedException();
        var dir=ModelDirectory();
        for(var d=new DirectoryInfo(dir);d!=null;d=d.Parent)
            if((d.Attributes&FileAttributes.ReparsePoint)!=0)throw new IOException();
        if(Directory.GetFileSystemEntries(dir).Length!=Files.Length)throw new IOException();
        var paths=new string[Files.Length];
        var held=new List<FileStream>();
        try {
            using(var sha=SHA256.Create()){
                for(int i=0;i<Files.Length;i++){
                    paths[i]=Path.Combine(dir,Files[i]);
                    if((File.GetAttributes(paths[i])&FileAttributes.ReparsePoint)!=0)throw new IOException();
                    var source=new FileStream(paths[i],FileMode.Open,FileAccess.Read,FileShare.Read);
                    held.Add(source);
                    CheckFile(source,paths[i]);
                    if(source.Length>20*1024*1024||BitConverter.ToString(sha.ComputeHash(source)).Replace("-","")!=Digests[i])
                        throw new InvalidDataException();
                }
            }
            runtime=Library(paths[0]);
            api=Library(paths[1]);
            var create=Export<NewDetector>("CreateKeywordSpotter");
            open=Export<NewStream>("CreateKeywordStream");
            freeDetector=Export<Release>("DestroyKeywordSpotter");
            freeStream=Export<Release>("DestroyOnlineStream");
            accept=Export<Push>("OnlineStreamAcceptWaveform");
            ready=Export<IsReady>("IsKeywordStreamReady");
            decode=Export<Step>("DecodeKeywordStream");
            extra=Export<ExtraStream>("CreateKeywordStreamWithKeywords");
            result=Export<Result>("GetKeywordResult");
            freeResult=Export<Release>("DestroyKeywordResult");
            // Never listen for a bare greeting. The English name alone is
            // phonetically embedded in common words like "reason" and "season".
            const string en="HH EY1 IY1 Z AH0 N @hey_eason\nHH AY1 IY1 Z AH0 N @hi_eason\nHH AH0 L OW1 IY1 Z AH0 N @hello_eason\nAA1 R Y UW1 DH EH1 R IY1 Z AH0 N @there_eason\n";
            var words=Vocabulary(zh,ids,zh?"y ī s ēn @yisen\n":en);
            var config=new Config{
                // Wait for a possible suffix (e.g. 拜拜伊森, 石墨皮肤) in
                // desktop turns only. Leave wake-only and flight timing alone.
                Rate=16000,Bins=80,Paths=4,Blanks=hasCommands&&!gearContext?4:1,
                Score=hasCommands?1.35f:zh?1.15f:1.4f,Threshold=hasCommands?.52f:zh?.22f:.54f,
                Keywords=Utf8(words),Size=Encoding.UTF8.GetByteCount(words),
                Network=new Model{
                    Encoder=Utf8(paths[2]),Decoder=Utf8(paths[3]),Joiner=Utf8(paths[4]),
                    Tokens=Utf8(paths[5]),Threads=1,Provider=Utf8("cpu")
                }
            };
            detector=create(ref config);
            if(detector==IntPtr.Zero)throw new InvalidDataException();
            var probe=open(detector);
            if(probe==IntPtr.Zero)throw new InvalidDataException();
            freeStream(probe);
        } finally {
            foreach(var f in held)f.Dispose();
        }
    }
    // Only model setup runs independently of SAPI grammar compilation.
    // Audio capture still starts after both checks have completed.
    internal sealed class Pending : IDisposable {
        readonly System.Threading.Tasks.Task<WakeKws> pending;
        internal Pending(string language,Dictionary<string,int> ids) {
            pending=System.Threading.Tasks.Task.Run(()=>WakeKws.Open(language,ids));
        }
        internal WakeKws Get(){return pending.GetAwaiter().GetResult();}
        public void Dispose(){
            var spotter=Get();
            if(spotter!=null)spotter.Dispose();
        }
    }
    public static WakeKws Open(string language,Dictionary<string,int> ids) {
        bool zh=language.StartsWith("zh",StringComparison.OrdinalIgnoreCase);
        var name=zh?"伊森":"eason";
        var engine=new WakeKws();
        if(!ids.TryGetValue(name,out engine.wakeIndex))return null;
        try{engine.Init(zh,ids);return engine;}
        catch{engine.Dispose();return null;}
    }
    // SAPI has already segmented one user utterance. Decode precisely that
    // interval, so a stale call cannot spill into an adjacent command. No
    // microphone, transcript logging, disk cache, or second set of weights.
    string Detect(float[] pcm,IntPtr keywords,out float start,out float end) {
        start=end=0;
        var stream=keywords==IntPtr.Zero?open(detector):extra(detector,keywords);
        if(stream==IntPtr.Zero)throw new InvalidDataException();
        try{
            accept(stream,16000,pcm,pcm.Length);
            while(ready(detector,stream)!=0){
                decode(detector,stream);
                var r=result(detector,stream);
                if(r==IntPtr.Zero)continue;
                try{
                    var hit=(Hit)Marshal.PtrToStructure(r,typeof(Hit));
                    if(hit.Key==IntPtr.Zero||Marshal.ReadByte(hit.Key)==0)continue;
                    if(hit.Times==IntPtr.Zero||hit.Length<2||hit.Length>64)return "no";
                    var ts=new float[hit.Length];
                    Marshal.Copy(hit.Times,ts,0,ts.Length);
                    start=ts[0];end=ts[ts.Length-1];
                    return Marshal.PtrToStringAnsi(hit.Key);
                }finally{freeResult(r);}
            }
            return "";
        }finally{freeStream(stream);}
    }
    static string Direct(string match){
        return match.EndsWith(" P",StringComparison.Ordinal)?match.Substring(0,match.Length-2):match;
    }
    string RejectFragment(long boundary){
        // A second SAPI callback can contain only the last half of a
        // compound sentence. Suppress the entire continuation, not just its
        // leading verb. A fresh utterance after the short hold remains valid.
        blockedThrough=boundary+48000;
        return "REJECT";
    }
    public string Decide(System.Speech.Recognition.RecognitionResult r,string native,bool chatter) {
        if(r==null)return native;
        lock(sync){
            if(disabled)return native;
            float[] pcm=null;
            byte[] data=null;
            try{
                var audio=r.Audio;
                if(audio==null||audio.Duration.TotalMilliseconds<140||audio.Duration.TotalMilliseconds>4800)return native;
                if(audio.Format.SamplesPerSecond!=16000||audio.Format.BitsPerSample!=16||audio.Format.ChannelCount!=1)return native;
                long offset,boundary;
                bool rejoined;
                data=Window(audio,out offset,out boundary,out rejoined);
                if(data==null)return rejoined?"REJECT":native;
                // SAPI may split "please do not" and the action into two
                // adjacent callbacks. Never arm or execute the continuation.
                if(audio.AudioPosition.Ticks*16/10000*2<blockedThrough)return "REJECT";
                int length=data.Length/2;
                if(length<2200||length>97000)return native;
                // Short buffers also get enough zero context for the decoder.
                const int pad=4480;
                pcm=new float[pad+length+11200];
                float peak=0;
                for(int i=0;i<length;i++){
                    float value=(short)(data[2*i]|(data[2*i+1]<<8))*(1f/32768);
                    pcm[i+pad]=value;
                    peak=Math.Max(peak,Math.Abs(value));
                }
                if(peak<.008f)return native;
                float limit=Math.Max(.003f,peak*.048f);
                int first=pad,last=pad+length-1;
                while(first<last&&Math.Abs(pcm[first])<limit)first++;
                while(last>first&&Math.Abs(pcm[last])<limit)last--;
                // Anchor the first voiced sample at a consistent decoder
                // offset without dropping any part of the utterance.
                int shift=first-6880;
                if(shift!=0){
                    Array.Copy(pcm,first-2400,pcm,4480,last-first+4801);
                    Array.Clear(pcm,0,4480);
                    Array.Clear(pcm,last-shift+2401,pcm.Length-(last-shift+2401));
                    first-=shift;
                    last-=shift;
                }
                float a,z;
                if(hasCommands){
                    string label=Detect(pcm,IntPtr.Zero,out a,out z);
                    // A bare greeting can be heard as 概览 by the native
                    // recognizer. Require an independent keyword hit, retrying
                    // the frame alignment with the same model and threshold.
                    bool checkSummary=summary!=null&&Direct(native)==summary;
                    // Some slower, unaddressed gear commands land between
                    // frames. Try 10 ms then 30 ms before giving up.
                    for(int i=0;label.Length==0&&i<(gearContext?2:checkSummary?1:0);i++){
                        int delta=gearContext?(i==0?160:320):480;
                        Array.Copy(pcm,0,pcm,delta,pcm.Length-delta);
                        Array.Clear(pcm,0,delta);
                        first+=delta;last+=delta;shift-=delta;
                        label=Detect(pcm,IntPtr.Zero,out a,out z);
                    }
                    if(label=="no")return RejectFragment(boundary);
                    string picked;
                    bool recognized=match.TryGetValue(label,out picked);
                    bool askTheme=recognized&&themeQuestion!=null&&Direct(picked)==themeQuestion;
                    bool deckPage=recognized&&deckPages.Contains(Direct(picked));
                    if(rejoined&&!gearContext&&!askTheme&&!deckPage)return RejectFragment(boundary);
                    int quietTail=pad+length-(last+shift);
                    if(!rejoined&&(askTheme||deckPage||(gearContext&&(label.Length!=0||native=="REJECT")))&&quietTail<2800){
                        // Never execute an unfinished phrase. Only a complete
                        // match over both halves may pass the same guards below.
                        deferredFrom=offset;
                        deferredTo=boundary;
                        return "REJECT";
                    }
                    if(rejoined&&label.Length==0)return RejectFragment(boundary);
                    if(checkSummary&&label.Length==0)native="REJECT";
                    if(recognized){
                        // A keyword alone is not a complete imperative. Reject
                        // negation, questions, another speaker and multi-step
                        // requests at either side of this one contiguous hit.
                        float trailingLimit=deckPage ? .245f : gearContext||safeReplies.Contains(Direct(picked)) ? .165f : .12f;
                        if(!(a>=0&&z>a&&a-first/16000f<=.215f&&last/16000f-z<=trailingLimit))
                            return RejectFragment(boundary);
                        int direction,other;
                        if(gearContext&&directions.TryGetValue(Direct(native),out direction)&&
                            directions.TryGetValue(Direct(picked),out other)&&direction!=other)return RejectFragment(boundary);
                        long started=offset+(long)(32000*a)+(shift-pad)*2;
                        long finished=offset+(long)(32000*z)+(shift-pad)*2;
                        if(started<consumed)return "REJECT";
                        // A desktop label may be split before its last
                        // syllable. Leave the full second segment eligible,
                        // without treating the first fragment as an action.
                        // The desktop theme question opens a picker only. Its
                        // last syllable may arrive up to 320 ms after SAPI.
                        // SAPI can split 实体控制台 after 实体. Only complete deck
                        // names may use the extra buffered endpoint audio.
                        if(finished>boundary+(deckPage?28000:askTheme?10240:8000)||quietTail<2800)
                            return gearContext?RejectFragment(boundary):"REJECT";
                        consumed=deckPage?Math.Max(boundary,finished):boundary;
                        return picked;
                    }
                    // A partial "切换皮肤" can be returned as "平板" before
                    // the word finishes. Wait for the next complete segment.
                    if(tablet!=null&&Direct(native)==tablet&&
                       (pad+length-(last+shift)<2800||offset+2L*(last+shift-pad)>boundary+3200))return "REJECT";
                }
                // Name-only fallback cannot append a name to any other
                // result. Keep conversational anti-triggers and all eligible
                // high-confidence SAPI actions intact.
                if(chatter||native!="REJECT"&&!deskNames.Contains(Direct(native)))return native;
                var name=Detect(pcm,nameKeywords,out a,out z);
                // A joined 嘿伊森啊 can lose the leading vowel of 伊森. Only
                // retry a complete greeting, never a command or a bare 嘿.
                if(name.Length==0&&heyKeywords!=IntPtr.Zero&&System.Text.RegularExpressions.Regex.IsMatch(
                    VoiceInput.Canon(r.Text),@"^(?:嘿|嗨)(?:伊森|依森|eason|eson)啊?$")){
                    name=Detect(pcm,heyKeywords,out a,out z);
                    if(a-first/16000f>.215f)return native;
                }
                if(name=="yisen"&&(last/16000f-z>.32f||a-first/16000f>.84f))return native;
                if(name=="yisen"||name=="hey_eason"||name=="hi_eason"||name=="hello_eason"||name=="there_eason")
                    return "MATCH "+wakeIndex;
                return native;
            }catch{
                disabled=true;
                VoiceInput.Emit("KWS unavailable");
                return native;
            }finally{
                if(data!=null)Array.Clear(data,0,data.Length);
                if(pcm!=null)Array.Clear(pcm,0,pcm.Length);
            }
        }
    }
    public void Dispose(){
        lock(sync){
            disabled=true;
            lock(ring){Array.Clear(ring,0,ring.Length);}
            if(detector!=IntPtr.Zero){freeDetector(detector);detector=IntPtr.Zero;}
            foreach(var ptr in pointers)Marshal.FreeHGlobal(ptr);
            pointers.Clear();
            if(api!=IntPtr.Zero){FreeLibrary(api);api=IntPtr.Zero;}
            if(runtime!=IntPtr.Zero){FreeLibrary(runtime);runtime=IntPtr.Zero;}
        }
    }
}
