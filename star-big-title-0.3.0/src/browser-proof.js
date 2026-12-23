// A separate signing identity for each browser profile and local PC origin.
// Only a public key and a proof of the current server challenge leave the device.
// On a trusted HTTP LAN SubtleCrypto can be missing. Keep this fallback local.
import {p256} from '@noble/curves/nist.js'
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const STORE='devices',ID='touch-1'
function openDb(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('star-latitude-consent',1)
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE)
  req.onsuccess=()=>resolve(req.result)
  req.onerror=req.onblocked=()=>reject(new Error('Storage unavailable'))
 })
}
function access(db,add){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,add?'readwrite':'readonly')
  const bucket=tx.objectStore(STORE)
  const req=add?bucket.add(add,ID):bucket.get(ID)
  tx.oncomplete=()=>resolve(add||req.result)
  tx.onabort=()=>reject(new Error('Storage unavailable'))
 })
}
async function identity(){
 const db=await openDb()
 try {
  const old=await access(db)
  if(old)return old
  const keys=crypto.subtle?await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']):p256.keygen()
  try{return await access(db,keys)}catch{
   // Two tabs may have opened together. Reuse the record that won.
   const saved=await access(db)
   if(!saved)throw new Error('Storage unavailable')
   return saved
  }
 }finally{db.close()}
}
export async function signChallenge(nonce){
 if(!/^[A-Za-z0-9_-]{32}$/.test(nonce)||!crypto.getRandomValues||window!==window.top)throw new Error('Unavailable')
 const keys=await identity()
 const msg=new TextEncoder().encode('STAR-LATITUDE-WEB-V1\n'+location.origin+'\n'+nonce)
 if(keys.privateKey){
  const key=await crypto.subtle.exportKey('raw',keys.publicKey)
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,msg)
  return {key:b64(key),sig:b64(sig)}
 }
 return {key:b64(p256.getPublicKey(keys.secretKey,false)),sig:b64(p256.sign(msg,keys.secretKey))}
}
