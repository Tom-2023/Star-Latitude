// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Only official balance observations. Never infer an item, purpose or a transfer
// between disconnected samples. No persistence when OS encryption is unavailable.
const fs=require('node:fs'),path=require('node:path')
const MAX=4096,ROWS=1000,LIVE_ROWS=100,CAP=2*1024*1024
// Cap changes across reconnects per character. Empty sessions never use a
// transaction slot. The v1 file stays readable without decrypting to disk.
function retain(sessions){
 const left=new Map(),empty=new Map(),out=[]
 for(const s of sessions){
  const n=left.get(s.owner)??ROWS
  if(!s.rows.length){
   const k=(empty.get(s.owner)||0)+1
   empty.set(s.owner,k)
   if(k>30)continue
  }else{
   if(!n)continue
   if(s.rows.length>n){s.rows=s.rows.slice(0,n);s.cut=true}
   left.set(s.owner,n-s.rows.length)
  }
  out.push(s)
  if(out.length>=MAX)break
 }
 return out
}
const whole=n=>typeof n==='string'&&/^-?\d{1,21}$/.test(n)
const time=t=>Number.isSafeInteger(t)&&t>=0&&t<8640000000000000
function valid(s){
 return !!s&&typeof s.owner==='string'&&s.owner.length>0&&s.owner.length<=120&&time(s.start)&&time(s.at)&&time(s.end)&&
  s.start<=s.at&&s.at<=s.end&&whole(s.total)&&Array.isArray(s.rows)&&s.rows.length<=ROWS&&
  s.rows.every((r,i)=>Array.isArray(r)&&r.length===3&&time(r[0])&&r[0]>=s.start&&r[0]<=(i?s.rows[i-1][0]:s.at)&&whole(r[1])&&whole(r[2]))
}
function historyStore(dir,os){
 const file=path.join(dir,'auec-history.bin')
 let state='ready',all=[],dirty=false,timer
 const available=()=>os?.isEncryptionAvailable()&&os.getSelectedStorageBackend?.()!=='basic_text'
 try{
  if(!available())state='unavailable'
  else if(fs.existsSync(file)){
   if(fs.statSync(file).size>CAP)throw Error('limit')
   const decoded=JSON.parse(os.decryptString(fs.readFileSync(file)))
   if(decoded.v!==1||!Array.isArray(decoded.all)||decoded.all.length>MAX||!decoded.all.every(valid))throw Error('format')
   all=retain(decoded.all)
  }
 }catch{state='unreadable'}
 function flush(){
  clearTimeout(timer);timer=undefined
  if(!dirty)return
  const tmp=file+'.new-'+process.pid
  try{
   if(!available())throw Error('locked')
   const data=os.encryptString(JSON.stringify({v:1,all}))
   if(!Buffer.isBuffer(data)||!data.length||data.length>CAP)throw Error('limit')
   fs.mkdirSync(dir,{recursive:true})
   fs.writeFileSync(tmp,data,{mode:0o600,flag:'wx',flush:true})
   fs.renameSync(tmp,file)
   dirty=false;state='ready'
  }catch{
   try{fs.unlinkSync(tmp)}catch{}
   state='write'
  }
 }
 function change(s){
  if(!s?.owner||state==='unavailable'||state==='unreadable')return
  if(all[0]!==s)all.unshift(s)
  all=retain(all)
  dirty=true
  if(!timer){timer=setTimeout(flush,750);timer.unref?.()}
 }
 // Never send owner, file names, or arbitrary properties from the saved object.
 function list(owner,skip){
  const who=owner===undefined?all[0]?.owner:owner
  const sessions=who?all.filter(s=>s.owner===who&&s!==skip).map(({total,start,at,end,rows,cut})=>({total,start,at,end,...(cut===true?{cut:true}:{}),rows:rows.map(r=>[r[0],r[1],r[2]])})):[]
  return {state,sessions}
 }
 function clear(){
  clearTimeout(timer);timer=undefined
  try{if(fs.existsSync(file))fs.unlinkSync(file)}catch{return false}
  all=[];dirty=false
  try{state=available()?'ready':'unavailable'}catch{state='unavailable'}
  return true
 }
 return {change,flush,list,clear}
}
function ledger(store){
 let session=null,snapshot
 function reset(){
  if(session?.owner)store?.change(session)
  session=null;snapshot=undefined
 }
 function sample(raw,model,now=Date.now()){
  const a=raw?.actor?.state,b=a?.uecBalance
  if(!a||model?.context?.game!=='IN_GAME'||b==null||!time(now)||typeof b==='number'&&!Number.isSafeInteger(b)||!whole(String(b))){
   reset();return
  }
  const name=typeof a.playerName==='string'?a.playerName.trim().slice(0,120):''
  const total=String(b)
  if(!session||session.owner!==name||now<session.end||now-session.end>2400){
   reset()
   session={owner:name,start:now,at:now,end:now,total,rows:[]}
   store?.change(session)
  }else{
   session.end=now
   if(session.total===total)return snapshot
   const delta=BigInt(total)-BigInt(session.total)
   if(session.rows.length===ROWS)session.cut=true
   session.rows=[[now,String(delta),total],...session.rows.slice(0,ROWS-1)]
   session.total=total;session.at=now
   store?.change(session)
  }
  // Do not stream 1,000 transactions with each flight telemetry frame.
  snapshot={total,at:session.at,start:session.start,rows:session.rows.slice(0,LIVE_ROWS),rowCount:session.rows.length}
  return snapshot
 }
 const history=(local=false)=>{
  if(!store)return {state:'unavailable',sessions:[]}
  if(local)return store.list(session?.owner||undefined)
  if(!session?.owner)return {state:'offline',sessions:[]}
  const result=store.list(session.owner,session)
  if(session.rows.length>LIVE_ROWS)result.active={start:session.start,at:session.at,total:session.total,rows:session.rows.map(r=>r.slice()),cut:session.cut===true}
  return result
 }
 return {
  sample,reset,history,current:()=>snapshot,
  // Only used by the local flight log at the first valid balance. Never
  // expose the character key or mix in sessions belonging to another pilot.
  before:(owner,start)=>{
   if(!owner||!time(start))return null
   const prior=store?.list(owner)?.sessions?.find(r=>r.end<start)
   return prior?{total:prior.total,at:prior.end}:null
  },
  observe:(raw,now)=>sample(raw,{context:{game:raw?.game?.state==='GAME_STATE_IN_GAME'?'IN_GAME':''}},now),
  close:()=>{reset();store?.flush()},
  clear:()=>{if(!store?.clear())return false;session=null;snapshot=undefined;return true}
 }
}
module.exports={ledger,historyStore,create:(dir,os)=>ledger(historyStore(dir,os))}
