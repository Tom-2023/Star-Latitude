'use strict'
// Star Latitude · one warning decision per official frame. Never queues old cues.
// Optional game cues triggered exclusively by new, valid telemetry. A menu,
// a missing packet or an instrument with a zero sentinel cannot start a cue.
const faultKeys={pwr:'powerAlarm',wpn:'weaponAlarm',thr:'engineAlarm',shld:'shieldAlarm',cool:'coolAlarm',qdrv:'driveAlarm',radr:'radarAlarm'}
const mechanics=['gearUp','gearDown','doorOpen','doorShut','lock','unlock','coupled','vtol']
const order=['eject','missile','pull','terrain','sink','traffic','proximity',...Object.values(faultKeys),'system',
 'qtTicks','qtDisconnect',...mechanics,'fire','atcCall']
const enabled=(s,k)=>s?.[k]==='computer'||s?.[k]==='phone'
function observedSwitches(v){
 const {state={},settings={}}=v.flight||{}
 const flag=(s,yes,no)=>s===yes?true:s===no?false:undefined
 const deploy=x=>flag(x,'VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED','VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED')
 return {
  gear:deploy(state.gear),vtol:deploy(state.vtol),
  door:flag(v.doors?.openState,'DOOR_OPEN_STATE_OPENED','DOOR_OPEN_STATE_CLOSED'),
  lock:flag(v.doors?.lockState,'DOOR_LOCK_STATE_LOCKED','DOOR_LOCK_STATE_UNLOCKED'),
  coupled:settings.ifcsCoupled?.enabled===false?undefined:settings.ifcsCoupled?.active
 }
}
function switchCue(k,on){
 return k==='gear'?(on?'gearDown':'gearUp'):k==='door'?(on?'doorOpen':'doorShut'):k==='lock'?(on?'lock':'unlock'):k
}

const channels=['off','computer','phone']
const blank=()=>Object.fromEntries(order.map(k=>[k,'off']))
function sanitize(s){
 const out=blank()
 for(const k of order){
  const value=s?.[k]??(Object.values(faultKeys).includes(k)?s?.system:undefined)
  if(channels.includes(value))out[k]=value
 }
 return out
}
const valid=s=>s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).length===order.length&&order.every(k=>channels.includes(s[k]))
const level=s=>String(s||'').replace(/^ANNUNCIATOR_STATE_/,'')
const warned=s=>/^(MAJOR|MINOR)_(ON|FLASHING)$/.test(level(s))
const major=s=>/^MAJOR_(ON|FLASHING)$/.test(level(s))
function detector(observe){
 const relatch={eject:4300,missile:2000,terrain:4600,proximity:3800,system:5200}
 let last=-Infinity,craft='',seq,alert={},lastAt={},lastId='',lastSound=-Infinity,terrainAt,sinkAt,pullAt
 function clear(){
  observe?.(null);last=-Infinity;craft='';seq=undefined;alert={};lastAt={};lastId='';lastSound=-Infinity;terrainAt=sinkAt=pullAt=undefined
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
  if(last+800<now)terrainAt=sinkAt=pullAt=undefined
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
  const drop=-inst?.verticalSpeedIndicator
  if(fly&&drop>=20&&h<=500)sinkAt??=now
  else sinkAt=undefined
  if(risk&&h<=65&&h/drop<=3)pullAt??=now
  else pullAt=undefined
  const faults=Object.entries(faultKeys).map(([k,key])=>[key,major(lamps?.[k])])
  const prox=warned(lamps?.prox)
  const current={
   pull:now-pullAt>=120||!!(alert.pull&&fly&&h<90&&drop>7),
   sink:now-sinkAt>=180||!!(alert.sink&&fly&&h<580&&drop>12),
   ...Object.fromEntries(faults),
   eject:validHealth&&(alert.eject?v.health<.15:v.health<=.100001),
   missile:warned(lamps?.misl),
   terrain:(risk&&now-terrainAt>=120)||(alert.terrain&&fly&&h<165&&inst.verticalSpeedIndicator< -4),
   traffic:prox,proximity:prox,
   system:faults.some(([key,on])=>on&&!Object.hasOwn(settings||{},key))
  }
  const launch=order.find(k=>enabled(settings,k)&&current[k]&&!alert[k]&&
    !(k==='proximity'&&enabled(settings,'traffic'))&&
    !(k==='sink'&&current.terrain&&enabled(settings,'terrain'))&&
    now-(lastAt[k]??-Infinity)>=(relatch[k]??(k==='traffic'?3800:4600)))
  alert=current
  observe?.(current,settings,now,v)
  if(!launch)return
  // One high-priority transition at once. A new ejection always preempts.
  if(now-lastSound<980&&order.indexOf(launch)>=order.indexOf(lastId)&&!(lastId==='terrain'&&launch==='pull'))return
  lastAt[launch]=lastSound=now;lastId=launch
  return {key:launch,output:settings[launch]}
 }
 return {tick,clear,ejecting:()=>!!alert.eject}
}

// Leave a short quiet interval between the optional disconnection and T-3.
// Consume each threshold once even if the relevant channel is muted. The
// current ETA chooses the second, so a late packet never queues old ticks.
function auxiliary(){
 let first=-Infinity,history={},previous=-Infinity
 let travelling=false,played=0,advisory=false
 function reset(){
  first=-Infinity;previous=-Infinity;history={}
  travelling=false;played=0;advisory=false
 }
 function update(v,settings,now){
  const result={},qt=v.quantumTravel
  const trend=/_TRAVELING$/.test(qt?.state||'')
  const eta=trend&&Number.isFinite(qt.etaSeconds)&&qt.etaSeconds>0?qt.etaSeconds:null
  if(!trend){played=0;advisory=false}
  if(now-previous>1600||trend!==travelling){history={};first=now}
  if(trend&&eta!=null){
   if(eta<=6.80&&!advisory){
    advisory=true
    if(eta>6.22&&enabled(settings,'qtDisconnect'))result.opening=true
   }
   if(eta<=3.05){
    const tick=3-Math.max(1,Math.ceil(eta-.05))
    if(tick>=0&&tick<=2&&!(played&(1<<tick))){
     played|=(2<<tick)-1
     if(eta>=3-tick-.42&&enabled(settings,'qtTicks'))result.second=tick
    }
   }
  }
  result.inRange=eta!=null&&eta>3.05&&eta<=7.05
  previous=now;travelling=trend
  if(!trend){
   for(const [k,value] of Object.entries(observedSwitches(v))){
    if(typeof value!=='boolean')continue
    const old=history[k];history[k]={value,t:now}
    if(!old||old.value===value||now-old.t>12500||now-first<300)continue
    const cue=switchCue(k,value)
    if(!result.command&&enabled(settings,cue))result.command=cue
   }
  }
  return result
 }
 return {update,reset}
}

// Tower approval has no reliable flag in this SDK. The three recordings
// are available for size-aware auditions only. A sent request is not a clearance.
function chimeSize(v={}){
 const size=String(v.size||'').toLowerCase(),pad=String(v.padType||'').toUpperCase()
 if(size==='capital'||pad==='XL')return 'triple'
 if(size==='large'||pad==='L')return 'double'
 const hull=String(v.className||v.nameEn||v.name||'').replace(/[^a-z0-9]/ig,'')
 if(/^(?:orig(?:in)?)?890jump/i.test(hull))return 'triple'
 if(/^(?:orig(?:in)?)?600i/i.test(hull))return 'double'
 if(/^(snub|vehicle|small|medium)$/.test(size)||/^(TINY|XS|S|M)$/.test(pad))return 'short'
 return 'unknown'
}

// Renew on verified frames. Losing the signal stops audio on both devices.
function driver(send){
 let held=null,serial=0,lastPulse=-Infinity,lastCaution=-Infinity,extra=null
 const aux=auxiliary()
 function release(){
  if(!held)return
  const stop={...held,live:'stop'}
  held=null;lastPulse=-Infinity;send(stop)
 }
 const gate=detector((current,settings,now,v)=>{
  if(!current){release();extra=null;lastCaution=-Infinity;aux.reset();return}
  extra=aux.update(v,settings,now)
  if(!held)return
  if(current.eject||settings[held.key]!==held.output||
    (held.key==='missile'?!current.missile:!extra.inRange||current.missile))release()
  if(held&&now-lastPulse>=320){lastPulse=now;send(held)}
 })
 function tick(raw,settings,now=performance.now()){
  extra=null
  const cue=gate.tick(raw,settings,now)
  if(!extra)return
  if(cue?.key==='missile'&&!gate.ejecting()){
   release();held={...cue,live:'keep',id:++serial}
   lastPulse=now;lastCaution=now;send(held);return
  }
  if(cue?.key==='eject'||cue&&held?.key!=='missile'&&!gate.ejecting()){
   release();lastCaution=now
   send({...cue,variant:variant(raw.vehicle.state)});return
  }
  if(held||gate.ejecting()||now-lastCaution<1340)return
  if(extra.opening){
   held={key:'qtDisconnect',output:settings.qtDisconnect,variant:variant(raw.vehicle.state),live:'keep',id:++serial}
   lastPulse=now;send(held)
  }else if(extra.second!=null)send({key:'qtTicks',step:extra.second,output:settings.qtTicks})
  else if(extra.command)send({key:extra.command,output:settings[extra.command]})
 }
 return {tick,clear(){release();gate.clear()},release}
}
// The same manufacturer also builds fighters. Do not switch every Origin craft.
function variant(v){
 const name=String(v?.className||v?.name||'');
 return /^orig[_ -](?:300i|315p|400i|600i|890[_ -]?jump)(?:[_ -]|$)/i.test(name)&&
 !/(?:combat|military|racing|racer)/i.test(name)?'civil':'combat'
}
module.exports={order,valid,blank,sanitize,detector,driver,variant,chimeSize}
