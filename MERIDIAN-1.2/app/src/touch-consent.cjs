// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Only a local public-key fingerprint and its expiration survive an app restart.
// This never replaces pairing, game permissions or a deliberate user tap.
const {createHash,createPublicKey,verify,randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const LIFE=30*86400000;
const valid=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
function challenge(origin,clock=Date.now,web=false){
 const nonce=randomBytes(24).toString('base64url'),expires=clock()+12000;
 let used=false;
 return {nonce,consume(raw){
  if(used||clock()>=expires)return '';
  used=true;
  if(typeof raw!=='string'||raw.length>340)return '';
  try{
   const {key,sig}=JSON.parse(raw);
   if(typeof key!=='string'||typeof sig!=='string')return '';
   const valid64=(value,pattern)=>pattern.test(value)&&Buffer.from(value,'base64url').toString('base64url')===value;
   let pub;
   if(web){
    if(!valid64(key,/^[A-Za-z0-9_-]{87}$/)||!valid64(sig,/^[A-Za-z0-9_-]{86}$/))return '';
    const point=Buffer.from(key,'base64url');
    if(point.length!==65||point[0]!==4)return '';
    pub=createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:point.subarray(1,33).toString('base64url'),y:point.subarray(33).toString('base64url')}});
   }else{
    if(!valid64(key,/^[A-Za-z0-9_-]{110,150}$/)||!valid64(sig,/^[A-Za-z0-9_-]{80,104}$/))return '';
    pub=createPublicKey({key:Buffer.from(key,'base64url'),format:'der',type:'spki'});
   }
   if(pub.asymmetricKeyType!=='ec'||pub.asymmetricKeyDetails?.namedCurve!=='prime256v1')return '';
   const bytes=Buffer.from((web?'STAR-LATITUDE-WEB-V1':'STAR-LATITUDE-TOUCH-V1')+'\n'+origin+'\n'+nonce,'ascii');
   if(!verify('sha256',bytes,{key:pub,dsaEncoding:web?'ieee-p1363':'der'},Buffer.from(sig,'base64url')))return '';
   return createHash('sha256').update(pub.export({format:'der',type:'spki'})).digest('hex');
  }catch{return ''}
 }};
}
function consent(dir,clock=Date.now,index=0){
 const file=path.join(dir,index===1?'trusted-touch-panel.json':'trusted-touch.json');
 let saved,manual=null,auto=null,blocked=null,onceKey=null;
 try{
  const t=JSON.parse(fs.readFileSync(file,'utf8'));
  if(valid(t?.fingerprint)&&((Number.isSafeInteger(t.until)&&t.until>clock()&&t.until<=clock()+LIFE)||
       (t.version===2&&t.permanent===true&&t.until===null)))saved=t;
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
 const permanent=()=>saved?.version===2&&saved.permanent===true&&saved.until===null;
 const exists=()=>!!saved&&(permanent()||saved.until>clock());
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
 function remember(s,on,always=false){
  if(!s||!valid(s.verified))return false;
  if(!on){if(!matches(s))return false;manual=null;blocked=s;return forget()}
  const next=always===true?{version:2,fingerprint:s.verified,permanent:true,until:null}:{fingerprint:s.verified,until:clock()+LIFE};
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
 return {reset,grant,remember,forget,exists,permanent,matches,enabled,reconnect,verified};
}
module.exports={consent,challenge};