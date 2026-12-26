'use strict'
// The game exposes the tracked definition, not an acceptance event. Time it at
// the host once, across receiver joins, seat changes and objective revisions.
// Project only a session-local number and an age. Never send a raw contract ID.
let next=0
function trackingClock(){
 const history=new Map()
 let last='',lastAt=-Infinity
 return function stamp(contract,now=performance.now(),wall=Date.now()){
  if(!contract||typeof contract!=='object')return
  // A telemetry adapter may recycle this object after completion or expiry.
  if(Object.hasOwn(contract,'briefSeq'))delete contract.briefSeq
  if(Object.hasOwn(contract,'trackedMs'))delete contract.trackedMs
  const id=String(contract.id??'').trim()
  const expiry=Number.isSafeInteger(contract.endsAt)?contract.endsAt:0
  if(!id||/^[0-]+$/.test(id)||!contract.title)return
  const key=id+'\0'+expiry
  if((expiry&&wall>=expiry)||contract.completed===true||contract.finished===true||
    (contract.total>0&&contract.completed>=contract.total)||contract.tracked===false||contract.accepted===false||contract.active===false){
   history.delete(key)
   if(last===key)last=''
   return
  }
  let entry=history.get(key)
  // A definition ID is reused across accepts. Absence alone cannot prove a new
  // accept, especially on a missing packet or when flipping tracked objectives.
  if(!entry||now-entry.seen>600000){
   entry={seq:++next,start:now}
  }else if((key!==last||now-lastAt>2500)&&entry.seen-entry.start<45000){
   // Re-selecting before playback must not launch a stale timer immediately.
   entry.start=now
  }
  entry.seen=lastAt=now
  last=key
  history.delete(key);history.set(key,entry)
  if(history.size>64)history.delete(history.keys().next().value)
  const age=Math.floor(now-entry.start)
  if(age>=0&&age<=60000){
   contract.briefSeq=entry.seq
   contract.trackedMs=age
  }
 }
}
module.exports={trackingClock}
