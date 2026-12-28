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
function create({frame,guard,manual,viewAction}){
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
 async function pressExtra(id,holdContext){
  if(typeof id!=='string'||id.length>48)return false
  const m=frame(),source=guard.voiceSeat()
  if(!m||!source)return false
  if(pages.has(id)){
   if(typeof viewAction!=='function')return false
   const [action,value]=pages.get(id)
   return ['opened','unchanged'].includes(await viewAction(action,value,source))
  }
  if(!ready(m))return false
  // The bridge grants a one-shot, in-process ticket. A normal display
  // stamp, a dial press or a replayed JSON object cannot produce one.
  if(id.startsWith('tool.')&&!permitted(m,id.slice(5))){
   const name=id.slice(5),ticket=forDeck(m,name,holdContext)
   if(!ticket)return false
   return await manual(name,ticket,'deck')==='OK'
  }
  const key=id.startsWith('tool.')&&permitted(m,id.slice(5))?id.slice(5):
    Object.hasOwn(rules.table,id)?rules.check(m,id).key:null
  if(!key||!m.control.keys.includes(key))return false
  return await manual(key,m.control.token,'deck')==='OK'
 }
 return {availableExtras,pressExtra}
}
module.exports={create}
