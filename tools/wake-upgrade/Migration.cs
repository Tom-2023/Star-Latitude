using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Win32.SafeHandles;

namespace StarLatitude.WakeUpgrade {
    // The only trusted install lists are the two originally published Windows x64 lists.
    // Never derive a new allow-list from the selected folder or an update download.
    internal sealed class MigrationError : Exception {
        internal readonly string Code;
        internal MigrationError(string code, string message) : base(message) { Code=code; }
    }

    internal sealed class Plan {
        internal string Install, Version, Source, Target, Backup;
        internal bool Reuse, Empty;
    }

    internal sealed class Migration : IDisposable {
        const string NoLink="检测到链接、重定向或不支持的路径。请保留原目录，选择完整解压的官方版本。";
        const string Changed="安装内容不符合官方清单。请保留现有文件，另选完整解压的 0.6.0 或 0.6.1 正式版。";
        const string Busy="请先从托盘退出星纬，并关闭占用文件的程序，再重新检查。";
        const string ModelError="唤醒目录缺件、内容不符或含有其他文件。请保留原目录，不要自行删除。";
        const string TargetError="用户目录已有其他内容或未完成的迁移。助手不会覆盖，请保留现场并联系支持。";
        const string NoKit="这里没有需要迁移的唤醒组件。如更新仍提示 folder，请检查是否还有其他文件。";
        const string MainFile="Star Latitude.exe";
        const string Wake="wake-kws";
        static readonly StringComparer CI=StringComparer.OrdinalIgnoreCase;
        static readonly string[] Commits={
            "aef00a7f5f4ab5958ab2b52f8f816887740784e6",
            "589af25146d24d24578f7ab4f9fd70f7a7b72bdf"
        };
        static readonly string[] Lists={
            "62160FB0EA1750BF130A89CE792765070D17AF5A380154F16B885ABDE082816C",
            "35484DA15A367223A00601DEBFCBC17A9EB253F16D31E759E88BCD04C39B0717"
        };
        sealed class ModelPart {
            internal readonly string Name, Digest;
            internal readonly int Length;
            internal ModelPart(string name, int length, string digest) {
                Name=name; Length=length; Digest=digest;
            }
        }
        static readonly ModelPart[] Kit={
            new ModelPart("decoder-epoch-13-avg-2-chunk-8-left-64.onnx",759829,"63A22DD60F40FFF082AC3E09AFA507F6787DA36DF76DED2FBE145FA233E22C21"),
            new ModelPart("encoder-epoch-13-avg-2-chunk-8-left-64.int8.onnx",4600657,"2CA84D6BFE73E1EA3C9C49F600F7CAD1C9DDD423C53C906B8BFE802444DD78D5"),
            new ModelPart("joiner-epoch-13-avg-2-chunk-8-left-64.int8.onnx",86629,"190D4067B4CC20B72A42A1916E69D92052000FB7051A427EBB1BC72A69207DC1"),
            new ModelPart("tokens.txt",1928,"2D3F32311F9B692B964DA3C90E830258D3E78E013CB0C992DBFB15CD5A1A71B0"),
            new ModelPart("onnxruntime.dll",17799168,"7F66F939A881BAF4F46A2216496798EDF4A1429878B646D12674AA62F27D8A25"),
            new ModelPart("sherpa-onnx-c-api.dll",5864960,"ED3560D8ABD22766F97C873C00E51701FA92BE2A2B9A20646E21A8CDE681FB6A")
        };

        [StructLayout(LayoutKind.Sequential)]
        struct FileInfoNative {
            internal uint Attr, CreatedLo, CreatedHi, AccessLo, AccessHi, WriteLo, WriteHi;
            internal uint Volume, SizeHi, SizeLo, Links, FileIdHi, FileIdLo;
        }
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        static extern SafeFileHandle CreateFileW(string path,uint access,FileShare share,IntPtr security,uint creation,uint flags,IntPtr template);
        [DllImport("kernel32.dll",SetLastError=true)]
        static extern bool GetFileInformationByHandle(SafeFileHandle file,out FileInfoNative info);
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        static extern uint GetFinalPathNameByHandleW(SafeFileHandle h,StringBuilder path,uint length,uint flags);
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        static extern bool CreateDirectoryW(string path,IntPtr attributes);
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode)]
        static extern uint GetDriveTypeW(string root);
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        static extern uint GetFileAttributesW(string path);
        static void Require(bool ok,string code,string msg) {
            if(!ok) throw new MigrationError(code,msg);
        }
        static bool Present(string path) {
            uint attr=GetFileAttributesW(path);
            if(attr!=0xffffffff) {
                Require((attr & 0x400)==0,"link",NoLink);
                return true;
            }
            int error=Marshal.GetLastWin32Error();
            if(error==2||error==3) return false;
            throw new Win32Exception(error);
        }
        static string Local(string path) {
            Require(!String.IsNullOrEmpty(path)&&path.Length>3&&path.Length<248&&path[1]==':'&&
                path[2]=='\\'&&Char.IsLetter(path[0])&&path.IndexOf(':',2)<0&&
                GetDriveTypeW(path.Substring(0,3))==3,"path",NoLink);
            Require(CI.Equals(Path.GetFullPath(path),path),"path",NoLink);
            return path;
        }
        static bool Inside(string root,string p) {
            return CI.Equals(root,p)||p.StartsWith(root+"\\",StringComparison.OrdinalIgnoreCase);
        }
        static void CheckHandle(SafeFileHandle h,string path,bool directory) {
            FileInfoNative i;
            if(!GetFileInformationByHandle(h,out i)) throw new Win32Exception();
            Require((i.Attr&0x400)==0&&((i.Attr&0x10)!=0)==directory,"link",NoLink);
            if(!directory) Require(i.Links==1,"hardlink",NoLink);
            var final=new StringBuilder(520);
            uint size=GetFinalPathNameByHandleW(h,final,(uint)final.Capacity,0);
            Require(size>0&&size<final.Capacity&&CI.Equals(final.ToString(),@"\\?\"+path),"alias",NoLink);
        }
        readonly List<IDisposable> held=new List<IDisposable>();
        readonly HashSet<string> locked=new HashSet<string>(CI);
        readonly Dictionary<string,string> files=new Dictionary<string,string>(CI);
        readonly HashSet<string> dirs=new HashSet<string>(CI);
        readonly List<FileStream> original=new List<FileStream>();
        readonly Func<bool> isRunning;
        readonly string localData, helper;
        internal Migration(string localDirectory,string executable,Func<bool> active) {
            localData=Local(localDirectory);
            helper=Local(executable);
            isRunning=active;
        }
        public void Dispose() {
            for(int i=held.Count-1;i>=0;i--) held[i].Dispose();
            held.Clear();
        }
        // Inspect each component individually. Open the link itself if a path changes
        // between enumeration and opening. Block renaming of the visited parents.
        static SafeFileHandle Pin(string path) {
            Local(path);
            var h=CreateFileW(path,0x80,FileShare.Read|FileShare.Write,IntPtr.Zero,3,0x02200000,IntPtr.Zero);
            if(h.IsInvalid) throw new Win32Exception();
            try { CheckHandle(h,path,true); return h; } catch { h.Dispose();throw; }
        }
        void PinTree(string dir) {
            if(dir.Length==3||locked.Contains(dir)) return;
            PinTree(Path.GetDirectoryName(dir));
            held.Add(Pin(dir)); locked.Add(dir);
        }
        static void CreateNewDir(string dir) {
            Local(dir);
            if(!CreateDirectoryW(dir,IntPtr.Zero)) throw new Win32Exception();
        }
        static FileStream LockedFile(string path) {
            Local(path);
            var h=CreateFileW(path,0x80000000,FileShare.None,IntPtr.Zero,3,0x08200000,IntPtr.Zero);
            if(h.IsInvalid) throw new Win32Exception();
            try {
                CheckHandle(h,path,false);
                return new FileStream(h,FileAccess.Read,8192);
            } catch { h.Dispose();throw; }
        }
        static string Hash(Stream stream) {
            stream.Position=0;
            using(var sha=SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","");
        }
        static string Contents(Stream s) {
            s.Position=0;
            using(var r=new StreamReader(s,new UTF8Encoding(false,true),true,4096,true)) return r.ReadToEnd();
        }
        FileStream HoldFile(string file) {
            var f=LockedFile(file);
            held.Add(f);return f;
        }
        static void KitNames(string dir) {
            var names=new HashSet<string>(StringComparer.Ordinal);
            foreach(var item in Kit) names.Add(item.Name);
            foreach(var file in Directory.EnumerateFileSystemEntries(dir)) {
                Require(names.Remove(Path.GetFileName(file))&&Present(file)&&
                    (File.GetAttributes(file)&FileAttributes.Directory)==0,"kit",ModelError);
            }
            Require(names.Count==0,"kit",ModelError);
        }
        // The source and destination are independently verified. An existing
        // destination is reusable only when the entire six-file set is exact.
        void VerifyKit(string dir,bool source,bool keep) {
            var pins=new List<IDisposable>();
            try {
                var pin=Pin(dir);
                if(source) sourceDirectory=pin;
                pins.Add(pin);
                KitNames(dir);
                foreach(var m in Kit) {
                    string path=Path.Combine(dir,m.Name);
                    var input=LockedFile(path);
                    pins.Add(input);
                    Require(input.Length==m.Length&&Hash(input)==m.Digest,"content",ModelError);
                    if(source) original.Add(input);
                }
                if(keep) { held.AddRange(pins);pins.Clear(); }
            } finally {
                for(int i=pins.Count-1;i>=0;i--) pins[i].Dispose();
            }
        }
        int ReadIndex(string root) {
            string list=Path.Combine(root,"SHA256.txt");
            var stream=HoldFile(list);
            Require(stream.Length==270554,"manifest",Changed);
            int index=Array.IndexOf(Lists,Hash(stream));
            Require(index>=0,"manifest",Changed);
            foreach(var line in Contents(stream).Split(new[]{'\n'},StringSplitOptions.RemoveEmptyEntries)) {
                string entry=line.TrimEnd('\r');
                Require(entry.Length>66&&entry.Substring(64,2)=="  ","manifest",Changed);
                string path=Path.Combine(root,entry.Substring(66).Replace('/','\\'));
                Require(Inside(root,Local(path)),"manifest",Changed);
                files.Add(path,entry.Substring(0,64).ToUpperInvariant());
                for(string d=Path.GetDirectoryName(path);!CI.Equals(d,root);d=Path.GetDirectoryName(d)) dirs.Add(d);
            }
            Require(files.Count==1853,"manifest",Changed);
            foreach(string key in new[]{MainFile,"StarLatitude.release",@"resources\app.asar",
                @"resources\StarLatitude.Update.exe",@"resources\Get-WakeModel.ps1",
                @"Instruments\runtime\resources\app\src\panel-session.cjs"})
                Require(files.ContainsKey(Path.Combine(root,key)),"manifest",Changed);
            return index;
        }
        void InspectTree(string dir,string list,string source,HashSet<string> seen,HashSet<string> folders) {
            foreach(string p in Directory.EnumerateFileSystemEntries(dir)) {
                Require(Present(p),"path",NoLink);
                if(CI.Equals(p,source)) {
                    Require(String.Equals(p,source,StringComparison.Ordinal)&&folders.Add(p)&&
                        (File.GetAttributes(p)&FileAttributes.Directory)!=0,"kit",ModelError);
                } else if((File.GetAttributes(p)&FileAttributes.Directory)!=0) {
                    Require(dirs.Contains(p)&&folders.Add(p),"extra",Changed);
                    PinTree(p);
                    InspectTree(p,list,source,seen,folders);
                } else {
                    Require((files.ContainsKey(p)||CI.Equals(p,list))&&seen.Add(p),"extra",Changed);
                }
            }
        }
        void Inventory(Plan plan) {
            var seen=new HashSet<string>(CI);
            var folders=new HashSet<string>(CI);
            InspectTree(plan.Install,Path.Combine(plan.Install,"SHA256.txt"),plan.Source,seen,folders);
            Require(seen.Count==files.Count+1&&dirs.IsSubsetOf(folders),"missing",Changed);
            Require(folders.Contains(plan.Source),"absent",NoKit);
            if(sourceDirectory!=null) CheckSource(plan);
        }
        static bool IsEmpty(string dir) { return Directory.GetFileSystemEntries(dir).Length==0; }
        static void CheckSource(Plan p) {
            Require(Present(p.Source),"changed",Changed);
            if(p.Empty) Require(IsEmpty(p.Source),"kit",ModelError);
            else KitNames(p.Source);
        }
        void BusyCheck() { Require(!isRunning(),"busy",Busy); }
        bool InspectTarget(string target,bool create) {
            PinTree(localData);
            var root=localData;
            foreach(string segment in new[]{"Star Latitude","Speech","kws-v1"}) {
                root=Path.Combine(root,segment);
                if(!Present(root)) {
                    if(!create)return false;
                    CreateNewDir(root);
                }
                PinTree(root);
            }
            foreach(string item in Directory.EnumerateFileSystemEntries(root))
                Require(String.Equals(target,item,StringComparison.Ordinal)&&Present(item),"target",TargetError);
            return Present(target);
        }
        internal Plan Inspect(string selected) {
            BusyCheck();
            var p=new Plan();
            Require(String.Equals(Path.GetFileName(Local(selected)),MainFile,StringComparison.Ordinal),"name","请选择安装目录中的 Star Latitude.exe。");
            p.Install=Local(Path.GetDirectoryName(selected));
            p.Source=Local(Path.Combine(p.Install,@"resources\wake-kws"));
            p.Target=Local(Path.Combine(localData,@"Star Latitude\Speech\kws-v1\wake-kws"));
            Require(!Inside(p.Install,helper),"inside","请把助手放在星纬安装目录外运行，再重新选择主程序。");
            Require(!Inside(p.Install,p.Target)&&!Inside(Path.GetDirectoryName(p.Target),p.Install),"path",NoLink);
            // The longest planned model name must also fit in the legacy Windows path limit.
            Local(Path.Combine(localData,@"Star Latitude\Speech\kws-v1\.wake-stage-"+Guid.NewGuid().ToString("N"),Kit[1].Name));
            PinTree(p.Install);
            int ix=ReadIndex(p.Install);
            p.Version="0.6."+ix;
            Inventory(p);
            p.Empty=IsEmpty(p.Source);
            if(p.Empty) {
                sourceDirectory=Pin(p.Source);held.Add(sourceDirectory);
                CheckSource(p);
            } else {
                VerifyKit(p.Source,true,true);
                p.Reuse=InspectTarget(p.Target,false);
                if(p.Reuse) VerifyKit(p.Target,false,true);
            }
            foreach(var item in files) {
                var stream=HoldFile(item.Key);
                Require(Hash(stream)==item.Value,"digest",Changed);
                if(CI.Equals(item.Key,Path.Combine(p.Install,"StarLatitude.release"))) {
                    Require(Contents(stream).Replace("\r\n","\n")==
                        "Tom-2023/Star-Latitude\n"+p.Version+"\n"+Commits[ix]+"\n","marker",Changed);
                }
            }
            BusyCheck();
            return p;
        }
        internal Plan Apply(Plan preview) {
            // Re-run every check after consent. Hold the checked files and parent
            // directories open until the destination has been fully verified.
            Plan p=Inspect(Path.Combine(preview.Install,MainFile));
            Require(p.Install==preview.Install&&p.Version==preview.Version&&p.Target==preview.Target&&
                p.Source==preview.Source&&p.Reuse==preview.Reuse&&p.Empty==preview.Empty,"changed","目录在确认后发生了变化，请重新检查。");
            string parent=Path.GetDirectoryName(p.Install);
            string backup=Local(Path.Combine(parent,"星纬唤醒备份-"+p.Version+"-"+DateTime.Now.ToString("yyyyMMdd-HHmmss")+"-"+Guid.NewGuid().ToString("N").Substring(0,10)));
            p.Backup=Local(Path.Combine(backup,Wake));
            Require(!Inside(p.Install,p.Backup)&&!Inside(backup,p.Install)&&!Present(backup),"backup",NoLink);
            if(!p.Empty) Require(InspectTarget(p.Target,true)==p.Reuse,"target",TargetError);
            if(!p.Empty&&!p.Reuse) {
                string stage=Path.Combine(Path.GetDirectoryName(p.Target),".wake-stage-"+Guid.NewGuid().ToString("N"));
                CreateNewDir(stage);
                using(var lockStage=Pin(stage)) {
                    for(int i=0;i<Kit.Length;i++) {
                        var input=original[i];input.Position=0;
                        using(var output=new FileStream(Path.Combine(stage,Kit[i].Name),FileMode.CreateNew,FileAccess.Write,FileShare.None)) {
                            input.CopyTo(output);output.Flush(true);
                        }
                    }
                }
                VerifyKit(stage,false,false);
                Require(!Present(p.Target),"target",TargetError);
                Directory.Move(stage,p.Target);
                VerifyKit(p.Target,false,true);
            }
            if(!p.Empty) {
                Require(InspectTarget(p.Target,false),"target",TargetError);
                KitNames(p.Target);
            }
            Inventory(p);
            BusyCheck();
            CreateNewDir(backup);
            PinTree(backup);
            for(int i=0;i<original.Count;i++) CheckHandle(original[i].SafeFileHandle,Path.Combine(p.Source,Kit[i].Name),false);
            // Windows cannot rename the directory while its files are locked.
            // Only release the six source files and their directory, last of all.
            foreach(var input in original) input.Dispose();
            sourceDirectory.Dispose();
            CheckSource(p);
            Directory.Move(p.Source,p.Backup);
            return p;
        }
        SafeFileHandle sourceDirectory;
    }
}
