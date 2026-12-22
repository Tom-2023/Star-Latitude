// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Only a local public-key fingerprint and its expiration survive an app restart.
// This never replaces pairing, game permissions or a deliberate user tap.
const {createHash,createPublicKey,verify,randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const LIFE=30*86400000;
const valid=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
function challenge(origin,clock=Date.now){
 const nonce=randomBytes(24).toString('base64url'),expires=clock()+12000;
 let used=false;
 return {nonce,consume(raw){
  if(used||clock()>=expires)return '';
  used=true;
  if(typeof raw!=='string'||raw.length>340)return '';
  try{
   const {key,sig}=JSON.parse(raw);
   if(typeof key!=='string'||typeof sig!=='string'||!/^[A-Za-z0-9_-]{110,150}$/.test(key)||!/^[A-Za-z0-9_-]{80,104}$/.test(sig))return '';
   const pub=createPublicKey({key:Buffer.from(key,'base64url'),format:'der',type:'spki'});
   if(pub.asymmetricKeyType!=='ec'||pub.asymmetricKeyDetails?.namedCurve!=='prime256v1')return '';
   const bytes=Buffer.from('STAR-LATITUDE-TOUCH-V1\n'+origin+'\n'+nonce,'ascii');
   if(!verify('sha256',bytes,pub,Buffer.from(sig,'base64url')))return '';
   return createHash('sha256').update(pub.export({format:'der',type:'spki'})).digest('hex');
  }catch{return ''}
 }};
}
function consent(dir,clock=Date.now,index=0){
 const file=path.join(dir,index===1?'trusted-touch-panel.json':'trusted-touch.json');
 let saved,manual=null,auto=null,blocked=null,onceKey=null;
 try{
  const t=JSON.parse(fs.readFileSync(file,'utf8'));
  if(valid(t?.fingerprint)&&Number.isSafeInteger(t.until)&&t.until>clock()&&t.until<=clock()+LIFE)saved=t;
 }catch{/* read only by default */}
 function persist(next){
  try{
   if(!next){
    // Use the file operation directly. Check that a revoke really reached the disk on Windows paths.
    try{fs.unlinkSync(file)}catch(e){if(e.code!=='ENOENT')throw e}
    return !fs.existsSync(file)
   }
   const tmp=file+'.new';
   fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600});
   fs.renameSync(tmp,file);return true
  }catch{return false}
 }
 const exists=()=>!!saved&&saved.until>clock();
 const matches=s=>!!s&&exists()&&saved.fingerprint===s.verified;
 function reset(){manual=null;auto=null;blocked=null;onceKey=null}
 function grant(s,on){
  if(!s)return false;
  // The explicit local off switch takes priority over a delayed device response.
  blocked=on?null:s;manual=on?s:null;auto=null;onceKey=on?s.verified:null;
  if(!on&&matches(s))return forget();
  return true;
 }
 function forget(){
  saved=null;auto=null;return persist(null);
 }
 function remember(s,on){
  if(!s||!valid(s.verified))return false;
  if(!on){if(!matches(s))return false;manual=null;blocked=s;return forget()}
  const next={fingerprint:s.verified,until:clock()+LIFE};
  if(!persist(next))return false;
  saved=next;blocked=manual=onceKey=null;auto=s;return true;
 }
 function reconnect(s){
  // A remembered grant needs fresh device proof on every socket.
  auto=null;
  if(s!==manual||onceKey)manual=null;
 }
 function verified(s){
  if(!s||s===blocked)return;
  if(s===manual&&!onceKey)onceKey=s.verified;
  if(onceKey&&s.verified===onceKey)manual=s;
  if(matches(s)){manual=null;onceKey=null;auto=s}
 }
 function enabled(s){return !!s&&s!==blocked&&(manual===s||auto===s&&matches(s))}
 return {reset,grant,remember,forget,exists,matches,enabled,reconnect,verified};
}
module.exports={consent,challenge};