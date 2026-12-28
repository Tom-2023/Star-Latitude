// Star Latitude. Built with the Windows .NET Framework compiler, no elevation.
// This small worker runs beside the installation so the EXE and DLLs can be
// replaced after Electron releases them. Network and signature checks live in
// the old trusted main process. Never run files from an unverified download.
using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Threading;
internal static class UpdateRunner {
 const string Brand="Star Latitude.exe";
 const string Prefix=".sl-stage-";
 const string Marker="StarLatitude.release";
 static readonly StringComparer CI=StringComparer.OrdinalIgnoreCase;
 static string work,nonce,current,backup,stage,outer;
 static readonly Regex version=new Regex(@"^(0|[1-9]\d{0,5})(\.(0|[1-9]\d{0,5})){2}$");
 static readonly Regex reserved=new Regex(@"^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)",RegexOptions.IgnoreCase);
 static readonly Regex digest=new Regex("^[0-9a-f]{64}$");
 static void Require(bool b){if(!b) throw new InvalidDataException();}
 static bool Below(string folder,string fullPath){
  // Drive roots already end in a separator. Canonicalize both operands while
  // preserving the component boundary (D:\Apps must not match D:\Apps-old).
  string prefix=Path.GetFullPath(folder).TrimEnd(Path.DirectorySeparatorChar)+Path.DirectorySeparatorChar;
  string child=Path.GetFullPath(fullPath);
  return child.Length>prefix.Length && child.StartsWith(prefix,StringComparison.OrdinalIgnoreCase);
 }
 static string In(string dir,string name){
  Require(!String.IsNullOrEmpty(name)&&!Path.IsPathRooted(name)&&name.IndexOf('\\')<0);
  foreach(string seg in name.Split('/')){
   Require(seg.Length>0&&seg.Length<=245&&!seg.EndsWith(".")&&!seg.EndsWith(" ")&&!seg.EndsWith("~")&&
    seg.IndexOfAny(Path.GetInvalidFileNameChars())<0&&!reserved.IsMatch(seg));
  }
  string full=Path.GetFullPath(Path.Combine(dir,name.Replace('/','\\')));
  Require(Below(dir,full));return full;
 }
 static void Plain(string p){Require((File.GetAttributes(p)&FileAttributes.ReparsePoint)==0);}
 static string Hash(string file){
  using(var h=SHA256.Create())using(var stream=File.OpenRead(file))
   return BitConverter.ToString(h.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
 }
 static void CheckTree(string dir,HashSet<string> seen,HashSet<string> dirs){
  Plain(dir);
  foreach(string p in Directory.EnumerateFileSystemEntries(dir)){
   Plain(p);
   if(Directory.Exists(p)){Require(dirs.Contains(p));CheckTree(p,seen,dirs);}
   else Require(seen.Remove(p));
  }
 }
 static void CheckBundle(string dir,string ver,bool verify){
  Plain(dir);
  string file=In(dir,Marker),list=In(dir,"SHA256.txt");
  Plain(file);Plain(list);
  Require(new FileInfo(file).Length<1024&&new FileInfo(list).Length<8*1024*1024);
  string[] id=File.ReadAllLines(file,Encoding.UTF8);
  Require(id.Length==3&&id[0]=="Tom-2023/Star-Latitude"&&id[1]==ver&&Regex.IsMatch(id[2],"^[0-9a-f]{40}$"));
  var inventory=new HashSet<string>(CI){list};
  var dirs=new HashSet<string>(CI);
  foreach(string line in File.ReadLines(list,Encoding.UTF8)){
   Require(line.Length>66&&line.Substring(64,2)=="  "&&digest.IsMatch(line.Substring(0,64)));
   string p=In(dir,line.Substring(66));
   Require(inventory.Count<30000&&inventory.Add(p));
   string parent=Path.GetDirectoryName(p);
   while(!CI.Equals(dir,parent)){Require(Below(dir,parent));dirs.Add(parent);parent=Path.GetDirectoryName(parent);}
   if(verify){Plain(p);Require(Hash(p)==line.Substring(0,64));}
  }
  foreach(string required in new[]{Brand, Marker,"resources/app.asar","resources/StarLatitude.Update.exe","Instruments/runtime/resources/app/src/panel-session.cjs"})
   Require(inventory.Contains(In(dir,required)));
  CheckTree(dir,inventory,dirs);Require(inventory.Count==0);
 }
 // A repair uses the authenticated NEW inventory, even if the old list is missing.
 // Allow missing files, never claim an unrelated folder or take along untracked files.
 static void RepairTarget(string dir,string ver,string id){
  Plain(dir);
  string marker=In(dir,Marker);
  Plain(marker);
  Require(new FileInfo(marker).Length<1024);
  string[] head=File.ReadAllLines(marker,Encoding.UTF8);
  Require(head.Length==3 && head[0]=="Tom-2023/Star-Latitude" && head[1]==ver && head[2]==id);
  var known=new HashSet<string>(CI){In(dir,"SHA256.txt")};
  var folders=new HashSet<string>(CI);
  foreach(string line in File.ReadLines(In(stage,"SHA256.txt"),Encoding.UTF8)){
   string p=In(dir,line.Substring(66));
   Require(known.Add(p));
   string parent=Path.GetDirectoryName(p);
   while(!CI.Equals(dir,parent)){Require(Below(dir,parent));folders.Add(parent);parent=Path.GetDirectoryName(parent);}
  }
  CheckTree(dir,known,folders);
 }
 static void Extract(string zip,string ver,string sha,string revision){
  Plain(zip);
  Require(!Directory.Exists(stage)&&Hash(zip)==sha);
  Directory.CreateDirectory(stage);
  string first="Star-Latitude-"+ver+"-win-x64/";
  long bytes=0;
  using(var stream=File.OpenRead(zip))using(var archive=new ZipArchive(stream,ZipArchiveMode.Read,false,Encoding.UTF8)){
   Require(archive.Entries.Count>5&&archive.Entries.Count<=30000);
   foreach(ZipArchiveEntry item in archive.Entries){
    Require(item.FullName.StartsWith(first,StringComparison.Ordinal));
    if(item.FullName==first)continue;
    string name=item.FullName.Substring(first.Length);
    if(name.EndsWith("/")){In(stage,name.TrimEnd('/'));continue;}
    string outPath=In(stage,name);
    Require(item.Length>=0&&item.Length<=805306368);
    bytes+=item.Length;Require(bytes<2147483648L);
    Directory.CreateDirectory(Path.GetDirectoryName(outPath));
    using(var content=item.Open())using(var dest=new FileStream(outPath,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
     byte[] b=buffer;int n;long count=0;
     while((n=content.Read(b,0,b.Length))!=0){
      count+=n;Require(count<=item.Length);
      dest.Write(b,0,n);
     }
     Require(count==item.Length);
    }
   }
  }
  CheckBundle(stage,ver,true);
  Require(File.ReadAllLines(In(stage,Marker))[2]==revision);
 }
 static readonly byte[] buffer=new byte[131072];
 static void Signal(string label){
  try{if(work!=null)File.WriteAllText(In(work,"status"),label,Encoding.ASCII);}catch{}
 }
 static Process Run(bool reverted){
  var launch=new ProcessStartInfo(In(current,Brand)){UseShellExecute=false,WorkingDirectory=current};
  launch.EnvironmentVariables["SL_RELEASE_TRIAL"]=nonce;
  launch.EnvironmentVariables["SL_RELEASE_STATE"]=reverted?"restored":"trial";
  return Process.Start(launch);
 }
 static void MoveTree(string from,string to){
  Require(CI.Equals(from,current)||CI.Equals(from,stage)||CI.Equals(from,backup));
  Require(CI.Equals(to,current)||CI.Equals(to,backup)||CI.Equals(to,In(work,"failed")));
  Require(Below(outer,from)&&Below(outer,to));
  Plain(from);
  for(int i=0;i<40;i++){
   try{Directory.Move(from,to);return;}
   catch(IOException){if(i==39)throw;}
   catch(UnauthorizedAccessException){if(i==39)throw;}
   Thread.Sleep(180);
  }
 }
 static int Main(string[] args){
  Process parent=null,child=null;
  string error="install";
  bool exited=false,moved=false,launched=false;
  try{
   string path=Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory).TrimEnd('\\');
   Require(Regex.IsMatch(Path.GetFileName(path),@"^\.sl-stage-[0-9a-f]{32}$"));
   Plain(path);
   work=path;nonce=Path.GetFileName(work).Substring(Prefix.Length);outer=Path.GetDirectoryName(work);
   bool repair=args.Length==6&&args[5]=="repair";
   Require((args.Length==5||repair)&&version.IsMatch(args[1])&&version.IsMatch(args[2])&&
    (repair?args[1]==args[2]:new Version(args[2])>new Version(args[1]))&&digest.IsMatch(args[3])&&Regex.IsMatch(args[4],"^[a-f0-9]{40}$"));
   error="install-parent";
   parent=Process.GetProcessById(Int32.Parse(args[0]));
   string exe=Path.GetFullPath(parent.MainModule.FileName);
   Require(!parent.HasExited);
   error="install-name";Require(CI.Equals(Path.GetFileName(exe),Brand));
   error="install-path";
   current=Path.GetDirectoryName(exe);
   Require(!CI.Equals(current,work)&&CI.Equals(Path.GetDirectoryName(current),outer));
   error="install-worker";
   string own=System.Reflection.Assembly.GetExecutingAssembly().Location;
   if(!repair)Require(Hash(own)==Hash(In(current,"resources/StarLatitude.Update.exe")));
   error="install-backup";
   stage=In(work,"next");
   backup=In(outer,"Star-Latitude-backup-"+args[1]+"-"+nonce.Substring(0,8));
   Require(!Directory.Exists(backup));
   error="folder";if(!repair)CheckBundle(current,args[1],false);
   error="package";Extract(In(work,"release.zip"),args[2],args[3],args[4]);
   if(repair){
    error="install-worker";Require(Hash(own)==Hash(In(stage,"resources/StarLatitude.Update.exe")));
    error="folder";RepairTarget(current,args[1],args[4]);
   }
   File.Delete(In(work,"release.zip"));
   Signal("ready");error="cancelled";
   for(int i=0;!File.Exists(In(work,"apply"));i++){
    if(i>900||parent.HasExited||File.Exists(In(work,"cancel")))return 3;
    Thread.Sleep(100);
   }
   if(!parent.WaitForExit(60000))return 4;
   exited=true;error="swap";
   if(repair)RepairTarget(current,args[1],args[4]);else CheckBundle(current,args[1],false);
   MoveTree(current,backup);moved=true;
   MoveTree(stage,current);launched=true;
   error="boot";child=Run(false);
   for(int i=0;i<700;i++){
    if(child.HasExited)break;
    if(File.Exists(In(work,"healthy"))&&!child.WaitForExit(1800)){
     Signal("installed");return 0;
    }
    Thread.Sleep(100);
   }
   if(!child.HasExited){
    Require(CI.Equals(Path.GetFullPath(child.MainModule.FileName),In(current,Brand)));
    child.Kill();child.WaitForExit(12000);
   }
   throw new InvalidDataException();
  }catch{
   Signal(error);
   if(!exited)return 5;
   try{
    if(launched)MoveTree(current,In(work,"failed"));
    if(moved)MoveTree(backup,current);
    Signal("restored");Run(true);
   }catch{Signal("manual");}
   return 6;
  }finally{
   if(parent!=null)parent.Dispose();if(child!=null)child.Dispose();
  }
 }
}
