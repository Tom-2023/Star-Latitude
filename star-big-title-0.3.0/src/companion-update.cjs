'use strict';
// The desktop build number and the Android package version can change independently.
// The update card compares Android versionCode, never filenames or APK byte changes.
const fs=require('node:fs'),path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
function validPackage(folder,meta){
 try{
  if(!meta||!Number.isSafeInteger(meta.versionCode)||meta.versionCode<1||
    !/^\d+\.\d+\.\d+(?:-[a-z0-9.]+)?$/i.test(meta.versionName)||
    !/^[^/\\]+\.apk$/i.test(meta.fileName)||!/^[0-9a-f]{64}$/.test(meta.apkHash))return false;
  const apk=path.join(folder,meta.fileName),st=fs.lstatSync(apk);
  return st.isFile()&&st.size>0&&st.size<=67108864&&
   createHash('sha256').update(fs.readFileSync(apk)).digest('hex')===meta.apkHash
 }catch{return false}
}
function previous(dir,file){
 try{
  const old=JSON.parse(fs.readFileSync(file,'utf8'));
  return old.schema===1&&Number.isSafeInteger(old.high)&&old.high>0?old.high:null
 }catch(e){if(e.code!=='ENOENT')return null}
 // Migrate once from the last release with no Android version ledger. Its bundled
 // companion was beta.5 (code 25). Unknown profiles establish a silent baseline.
 try{
  const old=JSON.parse(fs.readFileSync(path.join(dir,'updates.json'),'utf8'));
  if(Object.hasOwn(old.viewed||{},'0.4.4'))return 25
 }catch{}
 return null
}
function companionUpdate({dir,folder,meta,first,log=()=>{}}){
 const available=validPackage(folder,meta);
 let checked=false;
 return {available,take(installed=0){
  if(!available||checked)return null;
  checked=true;
  const file=path.join(dir,'companion-update.json');
  const code=meta.versionCode,old=previous(dir,file);
  if(old!==null&&old>=code)return null;
  if(!validPackage(folder,meta))return null;
  const tmp=file+'.'+randomUUID()+'.tmp';
  try{
   fs.writeFileSync(tmp,JSON.stringify({schema:1,high:code}),{flag:'wx',mode:0o600});
   fs.renameSync(tmp,file)
  }catch{
   try{fs.unlinkSync(tmp)}catch{}
   log('companion-version-write-failed');return null
  }
  if(first||old===null||installed>=code)return null;
  return {versionCode:code,versionName:meta.versionName}
 }}
}
module.exports={companionUpdate,validPackage};
