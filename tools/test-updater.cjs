// Exercises the actual release worker with throwaway simulated installations.
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),child=require('node:child_process'),os=require('node:os')
const assert=require('node:assert/strict')
const here=path.resolve(__dirname,'../star-big-title-0.3.0/build/generated')
const worker=path.join(here,'StarLatitude.Update.exe')
const base=fs.mkdtempSync(path.join(os.tmpdir(),'star-latitude-更新 '))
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
   var info=new ProcessStartInfo(Path.Combine(work,"runner.exe"),Process.GetCurrentProcess().Id+" 0.4.3 0.4.4 "+args[1]+" "+args[2]);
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
child.execFileSync(path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe'),['/nologo','/target:winexe','/platform:x64','/optimize+','/out:'+app,check],{windowsHide:true})
function tree(root,ver,flag,rev){
 const values={'Star Latitude.exe':fs.readFileSync(app),'StarLatitude.release':'Tom-2023/Star-Latitude\n'+ver+'\n'+rev+'\n','test.cfg':flag,'resources/StarLatitude.Update.exe':fs.readFileSync(worker),'resources/app.asar':'foo','Instruments/runtime/resources/app/src/panel-session.cjs':'// probe','说明 & Readme.txt':ver}
 for(const [k,v] of Object.entries(values))write(path.join(root,k),v)
 write(path.join(root,'SHA256.txt'),Object.entries(values).map(([k,v])=>hash(v)+'  '+k+'\n').join(''))
}
async function fake(name,want){
 const dir=path.join(base,name),old=path.join(dir,'星纬 Beta & Test'),src=path.join(dir,'Star-Latitude-0.4.4-win-x64'),work=path.join(dir,'.sl-stage-'+crypto.randomBytes(16).toString('hex'))
 fs.mkdirSync(work,{recursive:true})
 const r='1'.repeat(40)
 tree(old,'0.4.3','old','0'.repeat(40));tree(src,'0.4.4',name,r)
 if(name==='foreign')write(path.join(old,'用户自己的.txt'),'must keep')
 if(name==='corrupt')write(path.join(src,'test.cfg'),'corrupt data')
 if(name==='unlisted')write(path.join(src,'extra.file'),'unauthorized')
 const zip=path.join(work,'release.zip')
 const code='import sys,pathlib,zipfile\np=pathlib.Path(sys.argv[1])\nwith zipfile.ZipFile(sys.argv[2],"w",8) as z:\n for f in p.rglob("*"):\n  if f.is_file():z.write(f,f.relative_to(p.parent))\n if sys.argv[3]=="unsafe":z.writestr(p.name+"/../escape.txt","forbidden")'
 child.execFileSync('python',['-c',code,src,zip,name],{windowsHide:true})
 write(path.join(work,'runner.exe'),fs.readFileSync(worker))
 const digest=name==='digest'?'2'.repeat(64):hash(fs.readFileSync(zip))
 const started=child.spawnSync(path.join(old,'Star Latitude.exe'),[work,digest,r],{cwd:old,stdio:'ignore',timeout:33000,windowsHide:true})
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
 if(name==='foreign')assert.equal(read(path.join(old,'用户自己的.txt')),'must keep')
 assert.equal(fs.existsSync(path.join(work,'escape.txt')),false)
}
;(async()=>{
 for(const [name,want] of [['digest','package'],['foreign','folder'],['unlisted','package'],['unsafe','package'],['corrupt','package'],['break','restored'],['success','installed']])await fake(name,want)
 console.log('7 release scenarios passed')
})().catch(e=>{console.error(e.message,base);process.exitCode=1})
