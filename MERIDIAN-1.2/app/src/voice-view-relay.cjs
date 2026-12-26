'use strict'
// A receipt is scoped to the exact transport that saw the request. No client
// can originate an action or turn a view receipt into a game confirmation.
function create(){
 let sequence=0
 const pending=new Map()
 function deliver(peers,id,value){
  if(!peers.length||pending.size>3)return Promise.resolve('unavailable')
  const seq=++sequence
  return new Promise(resolve=>{
   const waiting=new Set(peers.map(p=>p.key))
   let answer='unavailable'
   const done=()=>{if(!pending.delete(seq))return;clearTimeout(timer);resolve(answer)}
   const timer=setTimeout(done,520)
   pending.set(seq,(peer,result)=>{
    if(!waiting.delete(peer))return
    if(result==='opened'||(result==='unchanged'&&answer!=='opened')||result==='blocked'&&answer==='unavailable')answer=result
    if(answer==='opened'||!waiting.size)done()
   })
   for(const p of peers){
    try{p.send({seq,id,value})}catch{receipt(seq,p.key,'blocked')}
   }
  })
 }
 function receipt(seq,key,status){
  if(Number.isSafeInteger(seq)&&['opened','unchanged','unavailable','blocked'].includes(status))
   pending.get(seq)?.(key,status)
 }
 return {deliver,receipt}
}
module.exports={create}
