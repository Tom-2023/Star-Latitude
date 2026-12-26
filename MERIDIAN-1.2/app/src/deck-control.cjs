'use strict'
// Main process only. A physical press always takes its binding from the latest
// live model; the local adapter cannot supply a game command or a capability.
const keys=Object.freeze({
 'gear.toggle':'gear','coupled.toggle':'coupled','lock.toggle':'lock',
 'door.open':'dooropen','door.close':'doorclose','atc.request':'atc',
 'vtol.toggle':'vtol','lights.toggle':'lights'
})
function createDeckControl({read,manual,viewAction,now=Date.now}){
 function frame(){
  const m=read()
  const t=now()-m?.timestamp
  if(!m||!Number.isFinite(t)||t<0||t>1050||m.source==='demo'||m.source==='replay')return null
  return m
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
  if(!pilot(m))return{enabled:{},active:{},maker}
  const c=m.context
  return{maker,enabled:Object.fromEntries(Object.entries(keys).map(([id,key])=>[id,m.control.keys.includes(key)])),
   active:{'gear.toggle':c.gear==='DEPLOYED','vtol.toggle':c.vtol==='DEPLOYED','lights.toggle':c.lights===true,
    'door.open':c.door==='OPENED','door.close':c.door==='CLOSED','lock.toggle':c.doorLock==='LOCKED',
    'coupled.toggle':m.flight?.ifcs?.coupled===true}}
 }
 async function press(action){
  const m=frame()
  if(!Object.hasOwn(keys,action)||!pilot(m)||!m.control.keys.includes(keys[action]))return false
  return await manual(keys[action],m.control.token,'deck')==='OK'
 }
 const guard=require('./voice-guard.cjs').create({frame,pilot,manual})
 return {state,press,...guard,...require('./deck-extra.cjs').create({frame,guard,manual,viewAction})}
}
module.exports={createDeckControl}
