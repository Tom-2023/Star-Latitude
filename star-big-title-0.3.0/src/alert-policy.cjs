'use strict'
// Star Latitude · one warning decision per official frame. Never queues old cues.
const order=['eject','missile','terrain','proximity','system']
const channels=['off','computer','phone']
const blank=()=>Object.fromEntries(order.map(k=>[k,'off']))
const sanitize=s=>({...blank(),...Object.fromEntries(order.filter(k=>channels.includes(s?.[k])).map(k=>[k,s[k]]))})
const valid=s=>s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===order.length&&order.every(k=>channels.includes(s[k]))
const level=s=>String(s||'').replace(/^ANNUNCIATOR_STATE_/,'')
const warned=s=>/^(MAJOR|MINOR)_(ON|FLASHING)$/.test(level(s))
const major=s=>/^MAJOR_(ON|FLASHING)$/.test(level(s))
function detector(){
 const relatch={eject:4300,missile:2000,terrain:4600,proximity:3800,system:5200}
 let last=-Infinity,craft='',seq,alert={},lastAt={},lastId='',lastSound=-Infinity,terrainAt
 function clear(){
  last=-Infinity;craft='';seq=undefined;alert={};lastAt={};lastId='';lastSound=-Infinity;terrainAt=undefined
 }
 function tick(raw,settings,now=performance.now()){
  const v=raw?.vehicle?.state,x=raw?.actor?.state,g=raw?.game?.state
  if(!v||raw.game?.menuOpen||g&&g!=='GAME_STATE_IN_GAME'||/_ON_FOOT$|_EVA$/.test(x?.locomotion||'')){
   if(craft)clear();return
  }
  // Replayed frames are not fresh alerts, even after a pause. A new game
  // session is explicitly reset by the connection lifecycle.
  const n=raw.header?.sequence
  if(n!=null){
   const value=String(n)
   if(!/^\d{1,20}$/.test(value)||seq!=null&&BigInt(value)<=BigInt(seq))return
  }
  const id=[v.className,v.name].join('/')
  if(id!==craft){clear();craft=id}
  if(last+2500<now)terrainAt=undefined
  if(n!=null)seq=String(n)
  last=now
  const lamps=v.annunciators,inst=v.flight?.instruments
  const validHealth=Number.isFinite(v.health)&&v.health>=0&&v.health<=1
  const h=inst?.radarAltitude
  // Use the game's radar altitude and measured descent only in planetary flight.
  // Zero is also protobuf's implicit default. Never treat that as impact.
  const fly=v.type==='VEHICLE_TYPE_SPACESHIP'&&v.flight?.state?.isLanded===false&&
   !/_TRAVELING$/.test(v.quantumTravel?.state||'')&&Number.isFinite(inst?.altitude)&&Number.isFinite(h)&&h>0&&h<1e8
  const risk=fly&&Number.isFinite(inst.verticalSpeedIndicator)&&h<=120&&inst.verticalSpeedIndicator<=-12
  if(!risk)terrainAt=undefined
  else terrainAt??=now
  const current={
   eject:validHealth&&(alert.eject?v.health<.15:v.health<=.100001),
   missile:warned(lamps?.misl),
   terrain:(risk&&now-terrainAt>=120)||(alert.terrain&&fly&&h<165&&inst.verticalSpeedIndicator< -4),
   proximity:warned(lamps?.prox),
   system:!!lamps&&['pwr','wpn','thr','shld','cool','qdrv','radr'].some(k=>major(lamps[k]))
  }
  const launch=order.find(k=>channels.includes(settings?.[k])&&settings[k]!=='off'&&current[k]&&!alert[k]&&now-(lastAt[k]??-Infinity)>=relatch[k])
  alert=current
  if(!launch)return
  // One high-priority transition at once. A new ejection always preempts.
  if(now-lastSound<980&&order.indexOf(launch)>=order.indexOf(lastId))return
  lastAt[launch]=lastSound=now;lastId=launch
  return {key:launch,output:settings[launch]}
 }
 return {tick,clear}
}
module.exports={order,valid,blank,sanitize,detector}
