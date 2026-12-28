'use strict'
// Physical controls and voice can use the same destinations. Only the name
// of a configured control crosses this boundary. No raw game action or argument.
const rules=require('./voice-actions.cjs')
const {layout,tooling,gestures,deckBindings,forDeck}=require('./telemetry/commands.cjs')
const tools=new Set([...Object.keys(layout),...Object.keys(gestures),
 ...Object.values(tooling).flatMap(x=>Object.keys(x)),
 'fcstagger','fclight','fcgimbal','fclag','fcsingle','fcline','fcfade','decoy','noise','mobiglas','doortoggle'])
const pages=new Map('map.open map.close view.back qt.toggle qt.time qt.distance ship.open cargo.open medical.open medical.range armory.open walk.open contract.open engineering.open deck.next deck.previous deck.up deck.down gunner.open'.split(' ').map(id=>[id,[id]]))
pages.set('mineral.list',['mineral.list','all'])
for(const key of ['recent','tsg','hathor','orison','onyx','nyx'])pages.set('film.play.'+key,['film.play',key])
for(let i=-20;i<=20;i++)pages.set('deck.level.'+(i<0?'b'+(-i):i),['deck.level',i])
for(let i=1;i<=4;i++)pages.set('drive.shop.s'+i,['drive.shop','s'+i])
const gameKeys=Object.keys(rules.table)
const ready=m=>!!m&&!m.control?.locked&&!m.control?.powerPending&&Array.isArray(m.control?.keys)&&typeof m.control?.token==='string'&&/^\d+-\d+-\d+$/.test(m.control.token)&&m.quantum?.state!=='TRAVELING'
function permitted(m,k){
 if(!ready(m)||!tools.has(k)||!m.control.keys.includes(k))return false
 if(Object.hasOwn(gestures,k))return m.flags?.onFoot===true&&!m.flags.hasVehicle&&m.context.motion==='ON_FOOT'
 if(!rules.eligible(m))return false
 if(k.startsWith('fc'))return m.weapons?.available!==false
 return m.context.role==='PILOT'&&!m.context.turret&&m.context.op!=='TURRET'
}
function create({frame,sample,guard,issue,block,unavailable,viewAction}){
 function availableExtras(){
  const m=frame(),enabled={},active={}
  let holdContext
  if(m&&guard.voiceSeat()){
   if(typeof viewAction==='function')for(const id of pages.keys())enabled[id]=true
   if(ready(m)){
    for(const k of tools)if(permitted(m,k))enabled['tool.'+k]=true
    const physical=deckBindings(m)
    if(physical){
     for(const name of physical.keys)enabled['tool.'+name]=true
     if(physical.keys.some(k=>k==='exitseat'||k==='eject'))holdContext=physical.context
    }
    for(const id of gameKeys){
     const r=rules.check(m,id)
     if(r.key)enabled[id]=true
     if(r.status==='unchanged')active[id]=true
    }
   }
  }
  return {enabled,active,...(holdContext?{holdContext}:{})}
 }
 function check(id){
  if(typeof id!=='string'||id.length>48)return {reason:'UNSUPPORTED'}
  const {m,reason}=sample()
  const view=pages.has(id),stop=reason||block(m,view)
  if(stop)return {reason:stop}
  const source=guard.voiceSeat()
  if(!source)return {reason:'SEAT'}
  if(view)return typeof viewAction==='function'?{source}:{reason:'NO_DISPLAY'}
  if(!ready(m))return {reason:'UNAVAILABLE'}
  if(id.startsWith('tool.')){
   const key=id.slice(5)
   if(permitted(m,key)){
    // This is "enter scan mode", not a toggle. An already selected mode
    // needs no second SDK request and is not a new command receipt.
    if(key==='scan'&&m.context.op==='SCANNING')return {reason:'UNCHANGED'}
    return {key,m}
   }
   if(deckBindings(m)?.keys.includes(key))return {key,m,physical:true}
   if(Object.hasOwn(gestures,key)?!m.flags?.onFoot:!rules.eligible(m)||
      !key.startsWith('fc')&&(m.context.role!=='PILOT'||m.context.turret||m.context.op==='TURRET'))return {reason:'SEAT'}
   return {reason:unavailable(m,key)}
  }
  if(!Object.hasOwn(rules.table,id))return {reason:'UNSUPPORTED'}
  const r=rules.check(m,id)
  if(r.key&&m.control.keys.includes(r.key))return {key:r.key,m}
  if(r.status==='unchanged')return {reason:'UNCHANGED'}
  if(r.status==='unknown')return {reason:'STATE'}
  if(!rules.eligible(m)||!rules.table[id].gun&&m.context.role!=='PILOT')return {reason:'SEAT'}
  return {reason:unavailable(m,rules.table[id].key)}
 }
 const blockedExtra=id=>check(id).reason||''
 async function pressExtraResult(id,holdContext){
  const {key,m,physical,source,reason}=check(id)
  if(reason)return {ok:reason==='UNCHANGED'&&id==='tool.scan',reason}
  if(source){
   const [action,value]=pages.get(id)
   try{
    const r=await viewAction(action,value,source)
    if(r==='opened'||r==='unchanged')return {ok:true,reason:r==='opened'?'OPENED':'UNCHANGED'}
    if(r==='blocked')return {ok:false,reason:'VIEW_BLOCKED'}
    if(r==='no_display')return {ok:false,reason:'NO_DISPLAY'}
   }catch{}
   return {ok:false,reason:'VIEW_UNAVAILABLE'}
  }
  // The bridge grants a one-shot, in-process ticket. A normal display
  // stamp, a dial press or a replayed JSON object cannot produce one.
  if(physical){
   const ticket=forDeck(m,key,holdContext)
   if(!ticket)return {ok:false,reason:'STATE'}
   return issue(key,ticket)
  }
  return issue(key,m.control.token)
 }
 const pressExtra=async(id,holdContext)=>(await pressExtraResult(id,holdContext)).ok
 return {availableExtras,pressExtra,pressExtraResult,blockedExtra}
}
module.exports={create}
