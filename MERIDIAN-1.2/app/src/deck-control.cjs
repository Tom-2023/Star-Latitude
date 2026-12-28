'use strict'
// Main process only. A physical press always takes its binding from the latest
// live model; the local adapter cannot supply a game command or a capability.
const keys=Object.freeze({
 'gear.toggle':'gear','coupled.toggle':'coupled','lock.toggle':'lock',
 'door.open':'dooropen','door.close':'doorclose','atc.request':'atc',
 'vtol.toggle':'vtol','lights.toggle':'lights'
})
const power=require('./renderer/v5/flight-power.js')
const {classify}=require('./gear-model.cjs')
const gunStates=Object.entries(require('./voice-actions.cjs').table).filter(([id,rule])=>rule.gun&&id.endsWith('.on'))
const operations=Object.freeze({MINING:'mining',SALVAGE:'salvage',SCANNING:'scan',QUANTUM_NAVIGATION:'quantum',COMBAT:'combat',MISSILE:'combat'})
function operatingMode(m){
 const c=m?.context
 if(!c)return
 if(c.game==='FRONT_END')return 'idle'
 if(c.game!=='IN_GAME'||c.menuOpen!==false)return
 if(c.motion==='EVA'||c.motion==='ON_FOOT')return 'foot'
 if(c.motion!=='SEATED'||m.flags?.hasVehicle!==true)return
 // An operator using a mining or salvage station remains on its tool page.
 // Never infer the station from the ship's name or a missing pilot signal.
 if(c.op==='MINING'||c.op==='SALVAGE')return operations[c.op]
 if(c.role==='GUNNER'||c.role==='CREW'||c.op==='TURRET'||c.turret===true)return 'crew'
 if(c.role!=='PILOT')return
 if(m.quantum?.state==='TRAVELING')return 'quantum'
 if(Object.hasOwn(operations,c.op))return operations[c.op]
 if(['GROUND','GRAVLEV','BOAT'].includes(c.kind))return
 if(c.landedKnown===true&&m.flags.landed===true)return 'landing'
 if(c.op==='FLIGHT')return 'flight'
 if(c.op==='UNSPECIFIED'&&m.flight?.masterMode==='SCM')return 'combat'
}
function switchReadings(m){
 const x=m?.context,out={}
 if(!x||x.game!=='IN_GAME'||x.menuOpen!==false||x.motion!=='SEATED'||!m.flags?.hasVehicle)return out
 const state=v=>v===true?'on':v===false?'off':'unknown'
 const position=(v,a,b)=>v===a?'on':v===b?'off':v==='DEPLOYING'||v==='RETRACTING'?'pending':'unknown'
 const powerWait=m.control?.powerPending
 const record=(value,...names)=>{for(const id of names)out[id]=value}
 record(position(x.gear,'DEPLOYED','RETRACTED'),'gear.toggle','tool.gear')
 record(position(x.vtol,'DEPLOYED','RETRACTED'),'vtol.toggle','tool.vtol')
 record(position(x.transformation,'DEPLOYED','RETRACTED'),'wings.open','wings.close','tool.transform')
 record(position(x.door,'OPENED','CLOSED'),'door.open','door.close','tool.door','tool.doortoggle')
 record(position(x.doorLock,'LOCKED','UNLOCKED'),'lock.toggle','tool.lock')
 record(state(x.lights),'lights.toggle','tool.lights')
 record(state(m.flight?.ifcs?.coupled),'coupled.toggle','tool.coupled')
 for(const [id,value] of [['power',power.supply(m)],['engine',x.power?.engine],['shield',x.power?.shield],['weapon',x.power?.weapon],
  ['gsafe',m.flight?.ifcs?.gSafe],['esp',m.flight?.ifcs?.esp],['assist',m.flight?.ifcs?.proximity],['hud',x.hud]]){
  const pending=powerWait===id||powerWait==='ready'&&(id==='engine'||id==='power')
  record(pending?'pending':state(value),'tool.'+id,id+'.on',id+'.off')
 }
 record(powerWait==='ready'?'pending':state(power.running(m)),'tool.ready')
 for(const [id,rule] of gunStates){
  record(state(m.weapons?.available===false?undefined:rule.state(m)),'tool.'+rule.key,id,id.slice(0,-2)+'off')
 }
 if(['FLIGHT','COMBAT','MISSILE','SCANNING','MINING','SALVAGE','QUANTUM_NAVIGATION'].includes(x.op))
  record(state(x.op==='SCANNING'),'tool.scan','mode.scan')
 return out
}
// VehicleShields.faces uses Front, Back, Left, Right. flight-model.cjs
// keeps this order and converts to 0..100. The deck draws clockwise from front.
function shieldReading(defense){
 const pct=v=>Number.isFinite(v)&&v>=0&&v<=100?Math.round(v):null
 const raw=Array.isArray(defense?.faces)?defense.faces:[]
 const total=pct(defense?.shield)??(raw.length===1?pct(raw[0]):null)
 const faces=raw.length===4?[raw[0],raw[3],raw[1],raw[2]].map(pct):
   raw.length===2?[pct(raw[0]),null,pct(raw[1]),null]:[]
 return {total,faces:faces.some(v=>v!==null)?faces:[]}
}
// Forward only bounded receipt codes, never SDK text, seat tokens or errors.
const receipts=new Set(['OK','MAP_INACTIVE','FILTERED','RATE_LIMITED','UNKNOWN_ACTION',
 'HOLD_NOT_ALLOWED','FAILED','UNAVAILABLE','STALE'])
function createDeckControl({read,manual,viewAction,now=Date.now}){
 function sample(){
  const m=read()
  if(!m||m.source==='demo'||m.source==='replay')return {reason:'OFFLINE'}
  const t=now()-m?.timestamp
  if(!Number.isFinite(t)||t<0||t>1050)return {reason:'STALE'}
  return {m}
 }
 const frame=()=>sample().m||null
 function block(m,view=false,key=''){
  if(m.control?.locked)return 'LOCKED'
  if(m.context?.game!=='IN_GAME'||m.context.menuOpen!==false)return 'MENU'
  if(view)return ''
  // The basic lights switch retains its original in-transit SDK exception.
  if(m.quantum?.state==='TRAVELING'&&key!=='lights')return 'QUANTUM'
  if(m.control?.powerPending)return 'POWER_PENDING'
  if(!Array.isArray(m.control?.keys))return 'ACTIONS'
  if(typeof m.control.token!=='string'||!/^\d+-\d+-\d+$/.test(m.control.token))return 'STALE'
  return ''
 }
 function unavailable(m,key){
  const x=m.context
  if(key==='lock'&&(!['LOCKED','UNLOCKED'].includes(x.doorLock)||x.doorLock==='UNLOCKED'&&x.door!=='CLOSED')||
     (key==='dooropen'||key==='doortoggle')&&x.doorLock!=='UNLOCKED'||
     key.startsWith('door')&&['OPENING','CLOSING'].includes(x.door)||
     ['DEPLOYING','RETRACTING'].includes(x[key])||
     key==='power'&&typeof power.supply(m)!=='boolean'||
     key==='engine'&&(typeof x.power?.engine!=='boolean'||power.standby(m))||
     key==='coupled'&&m.flight?.ifcs?.canCouple===false)return 'STATE'
  // An empty action menu can also be an unfinished capability query.
  return m.control.keys.length?'UNSUPPORTED':'ACTIONS'
 }
 async function issue(key,token){
  try{
   const code=await manual(key,token,'deck')
   return {ok:code==='OK',reason:receipts.has(code)?code:'UNAVAILABLE'}
  }catch{return {ok:false,reason:'UNAVAILABLE'}}
 }
 function pilot(m){
  const c=m?.context
  return m?.flags?.hasVehicle===true&&c?.role==='PILOT'&&c.motion==='SEATED'&&
   c.game==='IN_GAME'&&c.menuOpen===false&&!m.control?.locked&&!m.control?.powerPending&&Array.isArray(m?.control?.keys)&&
   typeof m.control.token==='string'&&/^\d+-\d+-\d+$/.test(m.control.token)
 }
 function state(){
  const m=frame()
  const maker=/^([A-Za-z]{2,8})_/.exec(m?.ship?.className||'')?.[1].toLowerCase()||'default'
  const visual={maker,follow:operatingMode(m),status:switchReadings(m)}
  if(m?.context?.game==='IN_GAME'&&m.context.menuOpen===false&&m.context.motion==='SEATED'&&m.flags?.hasVehicle===true){
   visual.gearKind=classify(m.ship)
   visual.shieldHealth=shieldReading(m.defense)
  }
  if(!pilot(m))return{enabled:{},active:{},...visual}
  const c=m.context
  return{...visual,enabled:Object.fromEntries(Object.entries(keys).map(([id,key])=>[id,m.control.keys.includes(key)])),
   active:{'gear.toggle':c.gear==='DEPLOYED','vtol.toggle':c.vtol==='DEPLOYED','lights.toggle':c.lights===true,
    'door.open':c.door==='OPENED','door.close':c.door==='CLOSED','lock.toggle':c.doorLock==='LOCKED',
    'coupled.toggle':m.flight?.ifcs?.coupled===true}}
 }
 function check(action){
  if(typeof action!=='string'||!Object.hasOwn(keys,action))return {reason:'UNSUPPORTED'}
  const {m,reason}=sample()
  const stop=reason||block(m,false,keys[action])
  if(stop)return {reason:stop}
  if(!pilot(m))return {reason:'SEAT'}
  const key=keys[action]
  if(!m.control.keys.includes(key))return {reason:unavailable(m,key)}
  return {key,token:m.control.token}
 }
 async function pressResult(action){
  const {key,token,reason}=check(action)
  return reason?{ok:false,reason}:issue(key,token)
 }
 const press=async action=>(await pressResult(action)).ok
 const guard=require('./voice-guard.cjs').create({frame,pilot,manual})
 const {blockedExtra,...extras}=require('./deck-extra.cjs').create({frame,sample,guard,issue,block,unavailable,viewAction})
 // Disabled keys may only be inspected. Never request a ticket or dispatch to
 // find out why the operator cannot press one now.
 const blockedReason=action=>typeof action==='string'&&Object.hasOwn(keys,action)?
  check(action).reason||'':blockedExtra(action)
 return {state,press,pressResult,blockedReason,...guard,...extras}
}
module.exports={createDeckControl}
