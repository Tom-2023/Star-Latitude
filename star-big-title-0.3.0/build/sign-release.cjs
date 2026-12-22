'use strict';
// Maintainer tool. Runs on Windows under the publishing account, never in the app.
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const home=path.join(os.homedir(),'.star-latitude-signing');
const privateFile=path.join(home,'releases-v1.dpapi');
const pub=path.resolve(__dirname,'../src/update-public.pem');
const notes=require('../src/update-notes.json');
const fail=m=>{throw new Error(m)};
if(process.platform!=='win32')fail('Signing requires the original publishing account on Windows');
const rel=path.relative(path.resolve(__dirname,'..','..'),home);
if(!path.isAbsolute(rel)&&!rel.startsWith('..'+path.sep))fail('Signing path must be outside the project');
function dataProtection(input,protect){
 const command="$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;$b=[System.IO.MemoryStream]::new();[Console]::OpenStandardInput().CopyTo($b);$out=[Security.Cryptography.ProtectedData]::"+(protect?'Protect':'Unprotect')+"($b.ToArray(),$null,'CurrentUser');[Console]::OpenStandardOutput().Write($out,0,$out.Length)";
 const r=spawnSync(path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',command],{input,windowsHide:true,timeout:18000});
 if(r.status!==0||!r.stdout?.length)fail("Unable to use Windows data protection");
 return r.stdout;
}
function init(){
 if(fs.existsSync(pub)||fs.existsSync(privateFile))fail('The signing identity already exists. Never replace a pinned key.');
 fs.mkdirSync(home,{recursive:true});
 const pair=crypto.generateKeyPairSync('ed25519');
 const priv=pair.privateKey.export({type:'pkcs8',format:'der'});
 const box=dataProtection(priv,true);
 const check=dataProtection(box,false);
 if(!priv.equals(check))fail('Protection failed');
 fs.writeFileSync(privateFile,box,{flag:'wx',mode:0o600});priv.fill(0);check.fill(0);
 fs.writeFileSync(pub,pair.publicKey.export({type:'spki',format:'pem'}),{flag:'wx'});
 console.log('New public key pinned. Keep the original DPAPI file with the publishing account.');
}
async function publish(file,commit){
 if(!/^[a-f0-9]{40}$/.test(commit))fail('Provide the full release commit');
 const {version,project,channel,history}=notes;
 if(path.basename(file)!=='Star-Latitude-'+version+'-win-x64.zip'||history[0].version!==version)fail('Package name and changelog must match this build');
 const hash=crypto.createHash('sha256');
 let bytes=0;for await(const b of fs.createReadStream(file)){bytes+=b.length;hash.update(b)}
 const manifest={schema:1,project,channel,version,tag:'v'+version,commit,asset:path.basename(file),bytes,sha256:hash.digest('hex'),date:history[0].date,changes:history[0].changes};
 const payload=Buffer.from(JSON.stringify(manifest));
 const key=dataProtection(fs.readFileSync(privateFile),false);
 let signature;
 try{signature=crypto.sign(null,payload,{key,format:'der',type:'pkcs8'})}finally{key.fill(0)}
 if(!crypto.verify(null,payload,fs.readFileSync(pub),signature))fail('Wrong signing identity');
 const signed=JSON.stringify({payload:payload.toString('base64'),signature:signature.toString('base64')},null,2)+'\n';
 require('../src/update-feed.cjs').verify(signed,manifest.tag);
 fs.writeFileSync(path.join(path.dirname(file),'Star-Latitude.update.json'),signed,{flag:'wx'});
 fs.writeFileSync(file+'.sha256',manifest.sha256+'  '+manifest.asset+'\n',{flag:'wx'});
 console.log(manifest.asset,manifest.sha256,manifest.bytes)
}
if(require.main===module){
 const [op,a,b]=process.argv.slice(2);
 if(op==='init')init();else if(op==='sign'&&a&&b)publish(path.resolve(a),b).catch(e=>{console.error(e.message);process.exitCode=1});
 else fail('Expected init or sign ARCHIVE COMMIT')
}
