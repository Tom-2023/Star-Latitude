// Exercises the actual release worker with throwaway simulated installations.
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),child=require('node:child_process'),os=require('node:os')
const assert=require('node:assert/strict')
const base=fs.mkdtempSync(path.join(os.tmpdir(),'star-latitude-更新 '))
// Test the current source, even if the last public package predates a fix.
const worker=process.env.SL_TEST_UPDATE_RUNNER||path.join(base,'StarLatitude.Update.exe')
const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
if(!process.env.SL_TEST_UPDATE_RUNNER)child.execFileSync(compiler,['/nologo','/target:winexe','/platform:x64','/optimize+','/r:System.IO.Compression.dll','/out:'+worker,path.resolve(__dirname,'../star-big-title-0.3.0/build/UpdateRunner.cs')],{windowsHide:true})
const check=path.join(base,'fixture.cs'),app=path.join(base,'stub.exe')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function write(f,x){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,x)}
write(check,`using System;
using System.IO;
using System.Diagnostics;
using System.Threading;
public class Fixture{
 public static int Main(string[] args){
  try{
   string run=Environment.GetEnvironmentVariable("SL_RELEASE_TRIAL");
   string state=Environment.GetEnvironmentVariable("SL_RELEASE_STATE");
   if(run!=null){
    File.WriteAllText(state+".txt","ran");
    if(state=="trial" && File.ReadAllText("test.cfg")!="break"){
     File.WriteAllText(Path.Combine(Directory.GetParent(Directory.GetCurrentDirectory()).FullName,".sl-stage-"+run,"healthy"),"ok");
     Thread.Sleep(2500);
    }
    return 0;
   }
   var work=args[0];
   // Probe the compiled worker without requiring access to a drive root.
   var runner=System.Reflection.Assembly.Load(File.ReadAllBytes(Path.Combine(work,"runner.exe"))).GetType("UpdateRunner");
   var flags=System.Reflection.BindingFlags.Static|System.Reflection.BindingFlags.NonPublic;
   var resolve=runner.GetMethod("In",flags);
   var below=runner.GetMethod("Below",flags);
   foreach(string root in new string[]{@"D:\\",@"D:\\Games",@"D:\\Games\\",@"D:\\游戏 目录"}){
    string n="Star-Latitude-backup-0.4.11-23456789";
    if((string)resolve.Invoke(null,new object[]{root,n})!=Path.Combine(root,n))return 7;
    if(!(bool)below.Invoke(null,new object[]{root,Path.Combine(root,"星纬")}))return 7;
   }
   foreach(string outside in new string[]{@"D:\\GamesX\\app",@"D:\\Games\\..\\app",@"E:\\Games\\app",@"D:\\Games"}){
    if((bool)below.Invoke(null,new object[]{@"D:\\Games",outside}))return 8;
   }
   var info=new ProcessStartInfo(Path.Combine(work,"runner.exe"),Process.GetCurrentProcess().Id+(args.Length>3?" 0.4.4 0.4.4 ":" 0.4.3 0.4.4 ")+args[1]+" "+args[2]+(args.Length>3?" repair":""));
   info.UseShellExecute=false;info.WorkingDirectory=work;
   var child=Process.Start(info);
   for(int i=0;i<400&&!child.HasExited;i++){
    string q=Path.Combine(work,"status");
    if(File.Exists(q)&&File.ReadAllText(q)=="ready"){
     File.WriteAllText(Path.Combine(work,"apply"),"1");
     return 0;
    }
    Thread.Sleep(50);
   }
   return 1;
  }catch(Exception e){File.WriteAllText("error.txt",e.Message);return 2;}
 }
}`)
child.execFileSync(compiler,['/nologo','/target:winexe','/platform:x64','/optimize+','/out:'+app,check],{windowsHide:true})
function tree(root,ver,flag,rev){
 const values={'Star Latitude.exe':fs.readFileSync(app),'StarLatitude.release':'Tom-2023/Star-Latitude\n'+ver+'\n'+rev+'\n','test.cfg':flag,'resources/StarLatitude.Update.exe':fs.readFileSync(worker),'resources/app.asar':'foo','Instruments/runtime/resources/app/src/panel-session.cjs':'// probe','说明 & Readme.txt':ver}
 for(const [k,v] of Object.entries(values))write(path.join(root,k),v)
 write(path.join(root,'SHA256.txt'),Object.entries(values).map(([k,v])=>hash(v)+'  '+k+'\n').join(''))
}
async function fake(name,want){
 const dir=path.join(base,name),old=path.join(dir,'星纬 Beta & Test'),src=path.join(dir,'Star-Latitude-0.4.4-win-x64'),work=path.join(dir,'.sl-stage-'+crypto.randomBytes(16).toString('hex'))
 fs.mkdirSync(work,{recursive:true})
 const r='1'.repeat(40)
 const repair=name.startsWith('repair')
 tree(old,repair?'0.4.4':'0.4.3','old',repair&&name!=='repair-wrong'?r:'0'.repeat(40));tree(src,'0.4.4',name,r)
 if(repair){
  fs.unlinkSync(path.join(old,'说明 & Readme.txt'))
  fs.unlinkSync(path.join(old,'resources/StarLatitude.Update.exe'))
  fs.unlinkSync(path.join(old,'SHA256.txt'))
  write(path.join(old,'resources/app.asar'),'bad')
 }
 if(name==='foreign'||name==='repair-foreign')write(path.join(old,'用户自己的.txt'),'must keep')
 if(name==='corrupt')write(path.join(src,'test.cfg'),'corrupt data')
 if(name==='unlisted')write(path.join(src,'extra.file'),'unauthorized')
 const zip=path.join(work,'release.zip')
 const code='import sys,pathlib,zipfile\np=pathlib.Path(sys.argv[1])\nwith zipfile.ZipFile(sys.argv[2],"w",8) as z:\n for f in p.rglob("*"):\n  if f.is_file():z.write(f,f.relative_to(p.parent))\n if sys.argv[3]=="unsafe":z.writestr(p.name+"/../escape.txt","forbidden")'
 child.execFileSync('python',['-c',code,src,zip,name],{windowsHide:true})
 write(path.join(work,'runner.exe'),fs.readFileSync(worker))
 const digest=name==='digest'?'2'.repeat(64):hash(fs.readFileSync(zip))
 const exe=path.join(old,name==='renamed'?'Custom.exe':'Star Latitude.exe')
 if(name==='renamed')fs.copyFileSync(path.join(old,'Star Latitude.exe'),exe)
 const started=child.spawnSync(exe,[work,digest,r,...(repair?['repair']:[])],{cwd:old,stdio:'ignore',timeout:33000,windowsHide:true})
 const read=p=>{try{return fs.readFileSync(p,'utf8')}catch{return ''}}
 const status=()=>read(path.join(work,'status'))
 for(let i=0;i<350;i++){
  if(status()===want&&(name!=='break'||fs.existsSync(path.join(old,'restored.txt'))))break
  if(!['','ready','boot','swap','restored',want].includes(status()))break
  await new Promise(resolve=>setTimeout(resolve,60))
 }
 const backups=fs.readdirSync(dir).filter(x=>x.startsWith('Star-Latitude-backup-'))
 console.log(name,started.status,status(),backups.length,read(path.join(old,'error.txt')).slice(0,75))
 assert.equal(status(),want)
 assert.equal(read(path.join(old,'test.cfg')),want==='installed'?name:'old')
 assert.equal(backups.length,want==='installed'?1:0)
 if(backups.length)assert.equal(read(path.join(dir,backups[0],'test.cfg')),'old')
 if(name==='break')assert.equal(read(path.join(old,'restored.txt')),'ran')
 if(repair&&want==='installed'){
  assert.equal(read(path.join(old,'resources/app.asar')),'foo')
  assert.equal(read(path.join(old,'说明 & Readme.txt')),'0.4.4')
  assert.equal(read(path.join(dir,backups[0],'resources/app.asar')),'bad')
 }
 if(name==='foreign'||name==='repair-foreign')assert.equal(read(path.join(old,'用户自己的.txt')),'must keep')
 assert.equal(fs.existsSync(path.join(work,'escape.txt')),false)
}
;(async()=>{
 for(const [name,want] of [['renamed','install-name'],['digest','package'],['foreign','folder'],['unlisted','package'],['unsafe','package'],['corrupt','package'],['break','restored'],['success','installed'],['repair-wrong','folder'],['repair-foreign','folder'],['repair-good','installed']])await fake(name,want)
 console.log('11 release scenarios plus root directory checks passed')
})().catch(e=>{console.error(e.message,base);process.exitCode=1})
