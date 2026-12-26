'use strict'
// Explicit voice destinations, constrained again by commandMap on the same live seat.
// A mode change and a power switch are never inferred from the other.
const gun=require('./renderer/v5/fire-control.js').active
const power=require('./renderer/v5/flight-power.js')
const switches={
 'power':['power',m=>power.supply(m)],
 'engine':['engine',m=>m.context.power?.engine],
 'shield':['shield',m=>m.context.power?.shield],
 'weapon':['weapon',m=>m.context.power?.weapon],
 'gsafe':['gsafe',m=>m.flight?.ifcs?.gSafe],
 'esp':['esp',m=>m.flight?.ifcs?.esp],
 'assist':['assist',m=>m.flight?.ifcs?.proximity],
 'hud':['hud',m=>m.context.hud]
}
const gunFlags={stagger:'staggeredFire',gimbal:'gimbalsLocked',lag:'useLagPips',amplify:'lightAmplification',lines:'precisionLines',single:'useSinglePips',fade:'useFadingPips'}
const gunRequests={stagger:'fcstagger',gimbal:'fcgimbal',lag:'fclag',amplify:'fclight',lines:'fcline',single:'fcsingle',fade:'fcfade'}
const ops={exitqt:['flymode','FLIGHT'],flight:['flymode','FLIGHT'],quantum:['qtmode','QUANTUM_NAVIGATION'],weapons:['gunsmode','COMBAT'],mining:['minemode','MINING'],salvage:['salvmode','SALVAGE'],scan:['scan','SCANNING']}
const table=Object.create(null)
for(const [k,[key,state]] of Object.entries(switches))for(const on of [true,false])table[k+(on?'.on':'.off')]={key,state,target:on}
for(const [k,prop] of Object.entries(gunFlags))for(const on of [true,false])table[k+(on?'.on':'.off')]={gun:true,key:gunRequests[k],state:m=>m.weapons?.[prop],target:on}
for(const [k,[key,target]] of Object.entries(ops))table['mode.'+k]={key,target,state:m=>m.context.op}
for(const key of ['nav','scm'])table['mode.'+key]={key,state:m=>m.flight?.masterMode,target:key.toUpperCase()}
for(const on of [true,false])table['wings.'+(on?'open':'close')]={key:on?'wingout':'wingin',target:on?'DEPLOYED':'RETRACTED',state:m=>m.context.transformation}
function eligible(m){
 const c=m?.context
 return !!(m?.flags?.hasVehicle&&c?.game==='IN_GAME'&&c.motion==='SEATED'&&c.menuOpen===false&&!m.control?.locked&&
   Array.isArray(m.control?.keys)&&typeof m.control?.token==='string'&&/^\d+-\d+-\d+$/.test(m.control.token)&&(c.role==='PILOT'||gun(m)))
}
function supports(m,id){
 const role=String(m.ship?.role||'')
 if(id==='wings.open'||id==='wings.close'){
  // Transform may operate a cargo spindle or a non-aircraft mechanism.
  const c=String(m.ship?.className||'')
  return !!c&&!/hull[_ -]?[a-e](?:$|[_ -])|cargo.?spindle/i.test(c)&&!/GROUND|WHEELED|TRACKED|BOAT|HOVER/.test(m.context?.kind||'')&&!/ground vehicle|地面载具/i.test(role)
 }
 if(id==='mode.mining')return /(?:\bmining\b|采矿|采掘)/i.test(role)||Array.isArray(m.miningHeads)&&m.miningHeads.length>0
 if(id==='mode.salvage')return /(?:\bsalvage\b|打捞|残骸回收)/i.test(role)
 return true
}
function check(m,id){
 const rule=table[id],x=m?.context
 if(!rule||!eligible(m)||m.quantum?.state==='TRAVELING'||m.control.powerPending||!supports(m,id))return {status:'blocked'}
 if(rule.gun){
  if((!gun(m)&&!(x.role==='PILOT'&&['fcstagger','fclag'].includes(rule.key)))||m.weapons?.available===false)return {status:'blocked'}
 }else if(x.role!=='PILOT'||gun(m))return {status:'blocked'}
 const val=rule.state(m)
 if(typeof val!==typeof rule.target||val==='UNSPECIFIED'||val==='')return {status:'unknown'}
 // "Exit quantum" only leaves quantum navigation. Don't change a different role mode.
 if(id==='mode.exitqt'&&val!=='QUANTUM_NAVIGATION'&&val!=='FLIGHT')return {status:'blocked'}
 if(id==='mode.nav'&&val==='NAV'&&x.op==='QUANTUM_NAVIGATION')
  return m.control.keys.includes('flymode')?{key:'flymode'}:{status:'blocked'}
 if(val===rule.target)return {status:'unchanged'}
 if(['weapon.on','shield.on','engine.on'].includes(id)&&power.supply(m)!==true)return {status:'blocked'}
 if(rule.key.startsWith('wing')&&!['DEPLOYED','RETRACTED'].includes(val))return {status:'unknown'}
 return m.control.keys.includes(rule.key)?{key:rule.key}:{status:'blocked'}
}
module.exports={table:Object.freeze(table),check,eligible,supports}
