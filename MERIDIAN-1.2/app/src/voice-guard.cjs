'use strict'
const extra=require('./voice-actions.cjs')
// Read only a fresh seat from the same sampler as the hardware keys.
// A change in seat/ship, missing telemetry, busy animation or unsupported
// direction ends the attempt. No queue or retry and never a synthetic key.
const binary=(value,on,off)=>value===on?true:value===off?false:null
const actions={
 'gear.up':['gear',false], 'gear.down':['gear',true],
 'coupled.on':['coupled',true], 'coupled.off':['coupled',false],
 'lights.on':['lights',true], 'lights.off':['lights',false],
 'vtol.on':['vtol',true], 'vtol.off':['vtol',false],
 'lock.on':['lock',true], 'lock.off':['lock',false],
 'door.open':['dooropen',true], 'door.close':['doorclose',false],
 'atc.request':['atc',null],'cargo.request':['cargo',null]
}
function seat(m){
 if(!m||m.control?.locked===true||!m.control?.keys?.length||!m.ship?.className)return ''
 return [m.control.token.split('-')[0],m.ship.className,m.context.seatName||''].join('|')
}
function check(m,cmd){
 if(Object.hasOwn(extra.table,cmd))return extra.check(m,cmd)
 if(!Object.hasOwn(actions,cmd)||!seat(m)||m.context.role!=='PILOT'||require('./renderer/v5/fire-control.js').active(m))return {status:'blocked'}
 const [key,target]=actions[cmd]
 const c=m.context
 const door=binary(c.door,'OPENED','CLOSED')
 const values={gear:binary(c.gear,'DEPLOYED','RETRACTED'),vtol:binary(c.vtol,'DEPLOYED','RETRACTED'),
  coupled:m.flight?.ifcs?.coupled,lights:c.lights,lock:binary(c.doorLock,'LOCKED','UNLOCKED'),
  dooropen:door,doorclose:door}
 if(target!==null){
  if(typeof values[key]!=='boolean')return {status:'unknown'}
  if(values[key]===target)return {status:'unchanged'}
 }
 if(!m.control.keys.includes(key)||m.control.powerPending||
    (key==='coupled'&&m.flight?.ifcs?.canCouple===false)||
    (key==='lock'&&target===true&&door!==false)||
    (key==='dooropen'&&c.doorLock!=='UNLOCKED')||
    (m.quantum?.state==='TRAVELING'&&key!=='lights'))return {status:'blocked'}
 return {key}
}
function create({frame,pilot,manual}){
 const sample=()=>{const m=frame();return pilot(m)||extra.eligible(m)?m:null}
 const voiceSeat=()=>{
  const m=frame(),c=m?.context
  if(!m||c?.game!=='IN_GAME'||c.menuOpen!==false||m.control?.locked)return ''
  if(m.flags?.onFoot===true&&c.motion==='ON_FOOT')return '@foot|'+(c.seatName||'')
  if(c.motion!=='SEATED'||m.flags?.hasVehicle!==true||!m.ship?.className||!['CREW','PILOT','GUNNER'].includes(c.role))return ''
  if(pilot(m)||extra.eligible(m)){
   const id=seat(m)
   if(id)return c.role==='PILOT'&&!c.turret&&c.op!=='TURRET'?id:c.role+'|'+id
  }
  // Read-only local screens need no game command capability.
  return '@display|'+[m.ship.className,c.role,c.seatName||''].join('|')
 }
 async function voice(cmd,source){
  const m=sample()
  if(!source||!seat(m)||source!==voiceSeat())return 'seat'
  const {key,status}=check(m,cmd)
  if(status)return status
  const receipt=await manual(key,m.control.token,'voice')
  return receipt==='OK'?'sent':receipt==='STALE'?'stale':receipt==='RATE_LIMITED'?'busy':'blocked'
 }
 // A sent request is never relabelled as completed on a timer. Only a
 // later telemetry frame showing the requested state can confirm it.
 function confirmed(cmd,source){
  if(cmd==='atc.request'||cmd==='cargo.request'||!source)return false
  const m=sample()
  return !!seat(m)&&source===voiceSeat()&&check(m,cmd).status==='unchanged'
 }
 return {voiceSeat,voice,confirmed}
}
module.exports={create,actions}
