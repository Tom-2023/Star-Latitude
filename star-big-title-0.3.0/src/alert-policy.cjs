'use strict'
// Star Latitude · one warning decision per official frame. Never queues old cues.
// Optional game cues triggered exclusively by new, valid telemetry. A menu,
// a missing packet or an instrument with a zero sentinel cannot start a cue.
const {defaults:ruleDefaults,speedMatches}=require('./alert-rules.cjs')
const faultKeys={pwr:'powerAlarm',wpn:'weaponAlarm',thr:'engineAlarm',shld:'shieldAlarm',cool:'coolAlarm',qdrv:'driveAlarm',radr:'radarAlarm'}
const mechanics=['gearUp','gearDown','doorOpen','doorShut','lock','unlock','coupled','vtol']
const order=['mamba','eject','ejectVoice','pull','missile','terrain','sink','traffic','proximity','gearCheck',...Object.values(faultKeys),'system',
 'qtTicks','qtDisconnect',...mechanics,'fire','atcCall','cabinPA','welcomePilot','welcomeCaptain','welcomeGunner','welcomeEngineer','welcomeTorpedo','easonAck']
const enabled=(s,k)=>s?.[k]==='computer'||s?.[k]==='phone'
function observedSwitches(v){
 // Unset nested protobuf messages decode to null in the live stream.
 const state=v.flight?.state||{},settings=v.flight?.settings||{}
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
// Leave import-only slots unassigned until a player supplies a clip. The
// all-off map is still used by the master output gate and the detector.
const importedOnly=k=>k==='mamba'||k==='proximity'
const factory=()=>Object.fromEntries(order.map(k=>[k,importedOnly(k)?'off':'computer']))
function sanitize(s,fallback=blank()){
 const out={...fallback}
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
// Radar altitude describes terrain below the hull, not an object ahead.
// Leave time for frame delivery and mode changes. Never infer wall distance from speed.
function descentWindow(drop){
 return 11+Math.min(9,Math.max(0,drop-20)*.05)
}
function detector(observe,getRules){
 const relatch={mamba:15000,pull:6000,eject:4300,missile:2000,terrain:4600,proximity:3800,system:5200}
 // Only debounce an isolated *new* propulsion warning around a quantum
 // boundary. Do not mask genuine persistent damage, drive failure or power loss.
 let lastQT='',qtUntil=-Infinity,thrAt,waitingTHR=false
 let gearAt,gearClearAt,gearAnnounced=false,radarAnnounced=false,ruleSet
 let previousHealth,critical=false,last=-Infinity,craft='',seq,alert={},lastAt={},lastId='',lastSound=-Infinity,terrainAt,sinkAt,pullAt
 function clear(){
  lastQT='';qtUntil=-Infinity;thrAt=undefined;waitingTHR=false
  gearAt=gearClearAt=undefined;gearAnnounced=radarAnnounced=false;ruleSet=undefined
  observe?.(null);previousHealth=undefined;critical=false;last=-Infinity;craft='';seq=undefined;alert={};lastAt={};lastId='';lastSound=-Infinity;terrainAt=sinkAt=pullAt=undefined
 }
 function tick(raw,settings,now=performance.now()){
  const v=raw?.vehicle?.state,x=raw?.actor?.state,g=raw?.game?.state
  // Reject old sequence numbers even for menu or walking packets. Only
  // connection-level clear() should reset the last accepted sequence.
  const n=raw?.header?.sequence
  if(n!=null){
   const value=String(n)
   if(!/^\d{1,20}$/.test(value)||seq!=null&&BigInt(value)<=BigInt(seq))return
  }
  if(!v||raw.game?.menuOpen||g&&g!=='GAME_STATE_IN_GAME'||/_ON_FOOT$|_EVA$/.test(x?.locomotion||'')){
   const mark=n!=null?String(n):seq
   if(craft)clear()
   seq=mark
   return
  }
  const id=[v.className,v.name].join('/')
  if(id!==craft){clear();craft=id}
  const rules=getRules?.()||ruleDefaults
  if(last+800<now||now<last){
   if(now<last){lastQT='';qtUntil=-Infinity;thrAt=undefined;waitingTHR=false}
   gearAt=gearClearAt=terrainAt=sinkAt=pullAt=previousHealth=undefined
  }else if(ruleSet!==rules){
   if(ruleSet?.terrain!==rules.terrain)terrainAt=undefined
   if(ruleSet?.sink!==rules.sink)sinkAt=undefined
   if(ruleSet?.pull!==rules.pull)pullAt=undefined
   const old=ruleSet?.gearCheck,next=rules.gearCheck
   if(!old||['height','speed','descent','direction'].some(k=>old[k]!==next[k]))gearAt=undefined
  }
  ruleSet=rules
  if(n!=null)seq=String(n)
  last=now
  const lamps=v.annunciators,inst=v.flight?.instruments
  const validHealth=Number.isFinite(v.health)&&v.health>=0&&v.health<=1
  // A transition from known good health, never a spawn, a lost actor or silence.
  const mamba=validHealth&&!critical&&previousHealth>.01&&v.health<=.01&&v.type==='VEHICLE_TYPE_SPACESHIP'
  if(validHealth&&v.health>.15)critical=false
  if(mamba)critical=true
  const hpDrop=validHealth&&previousHealth!=null&&previousHealth-v.health>.0001
  previousHealth=validHealth?v.health:undefined
  const h=inst?.radarAltitude
  // Use the game's radar altitude and measured descent only in planetary flight.
  // Zero is also protobuf's implicit default. Never treat that as impact.
  const fly=v.type==='VEHICLE_TYPE_SPACESHIP'&&v.flight?.state?.isLanded===false&&
   !/_TRAVELING$/.test(v.quantumTravel?.state||'')&&Number.isFinite(inst?.altitude)&&Number.isFinite(h)&&h>0&&h<1e8
  const {terrain,sink,pull,gearCheck,radarAlarm}=rules
  const drop=Number.isFinite(inst?.verticalSpeedIndicator)?-inst.verticalSpeedIndicator:NaN
  const qualifies=rule=>fly&&speedMatches(rule,inst.speed)
  const descent=rule=>drop>=Math.fround(rule.descent)
  const risk=qualifies(terrain)&&h<terrain.height&&descent(terrain)
  if(risk)terrainAt??=now
  else terrainAt=undefined
  if(qualifies(sink)&&h<=sink.height&&descent(sink))sinkAt??=now
  else sinkAt=undefined
  const eta=fly&&drop>0?h/drop:Infinity
  const horizon=pull.lead||descentWindow(drop)
  const predict=qualifies(pull)&&(!pull.ceiling||h<=pull.ceiling)
  const approaching=predict&&descent(pull)&&eta<=horizon
  if(approaching)pullAt??=now
  else pullAt=undefined
  // Baseline gear up is NOT an alert. Require confirmed retraction and fresh
  // descending planetary flight. Starting deployment stops reminders immediately.
  const retracted=v.flight?.state?.gear==='VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED'
  const gearRisk=retracted&&qualifies(gearCheck)&&h<=gearCheck.height&&descent(gearCheck)
  if(gearRisk){
   gearClearAt=undefined;gearAt??=now
  }else{
   gearAt=undefined
   // Missing samples and momentary speed fluctuations are not a new approach.
   if(v.flight?.state?.isLanded===true||v.flight?.state?.gear==='VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED'){
    gearAnnounced=false;gearClearAt=undefined
   }else if(fly&&retracted&&Number.isFinite(drop)){
    gearClearAt??=now
    if(now-gearClearAt>=1200)gearAnnounced=false
   }else gearClearAt=undefined
  }
  // RADR is a shared sensors indicator, not authoritative target-lock data.
  // Keep genuine fault chimes, suppress the speculative voice on known power-off.
  const sensors=v.power?.powerplants!==false&&v.power?.sensors!==false
  const qt=String(v.quantumTravel?.state||'').replace(/^QUANTUM_TRAVEL_STATE_/,'')
  // Some jumps go straight from travel to IDLE. Do not start a new
  // grace period on every low-rate update or extend it beyond a real fault.
  if(qt!==lastQT){
   if(qt==='TRAVELING')qtUntil=now+1350
   else if(qt==='COOLDOWN'||lastQT==='TRAVELING')qtUntil=now+500
   lastQT=qt
  }
  const red=major(lamps?.thr)
  if(!red){thrAt=undefined;waitingTHR=false}
  else thrAt??=now
  // A drive or power fault retains its own independent route. An impact or
  // hull loss confirms risk immediately, even in the middle of a transition.
  const transition=now<qtUntil||qt==='ALIGNING'&&now-thrAt<400
  const suppressTHR=red&&v.type==='VEHICLE_TYPE_SPACESHIP'&&transition&&now-thrAt<1750&&
   !hpDrop&&!major(lamps?.hit)&&!alert.engineAlarm
  if(suppressTHR)waitingTHR=true
  const faults=Object.entries(faultKeys).map(([k,key])=>[key,major(lamps?.[k])&&
   (k!=='thr'||!suppressTHR)&&
   (key!=='radarAlarm'||!radarAlarm.spoken||sensors)])
  const prox=warned(lamps?.prox)
  const current={
   mamba,
   pull:now-pullAt>=160||approaching&&eta<=2||!!(alert.pull&&predict&&drop>pull.descent*2/3&&eta<horizon+3),
   sink:now-sinkAt>=180||!!(alert.sink&&qualifies(sink)&&h<sink.height*1.16&&drop>sink.descent*.6),
   gearCheck:now-gearAt>=240,
   ...Object.fromEntries(faults),
   eject:validHealth&&(alert.eject?v.health<.15:v.health<=.100001),
   missile:warned(lamps?.misl),
   terrain:(risk&&now-terrainAt>=120)||(alert.terrain&&qualifies(terrain)&&h<terrain.height*1.375&&drop>terrain.descent/3),
   traffic:prox,proximity:prox,
   system:faults.some(([key,on])=>on&&!Object.hasOwn(settings||{},key))
  }
  // A repeat is a fresh decision, never a timer or a looping audio buffer.
  // Reserve the output for distress, missile and imminent impact warnings.
  const blocked=current.eject||current.missile&&enabled(settings,'missile')||
    current.pull&&enabled(settings,'pull')&&eta<=3
  // Muting consumes the current edge. A continuing reminder still needs new
  // qualifying telemetry, and a new fault takes priority over any repeat.
  if(current.gearCheck&&!enabled(settings,'gearCheck'))gearAnnounced=true
  if(!current.radarAlarm)radarAnnounced=false
  else if(!enabled(settings,'radarAlarm'))radarAnnounced=true
  const reminder=(key,rule,announced)=>{
   if(blocked||now-lastSound<1800)return false
   if(announced&&rule.mode!=='repeat')return false
   const gap=announced?rule.interval*1000:1800
   return now-(lastAt[key]??-Infinity)>=Math.max(gap,(rule.clipMs||0)+250)
  }
  // A new, confirmed THR may share a frame with an earlier warning.
  // Re-evaluate on fresh red frames only, never replay a cleared or muted lamp.
  if(waitingTHR&&current.engineAlarm&&!enabled(settings,'engineAlarm'))waitingTHR=false
  const launch=order.find(k=>{
   if(!enabled(settings,k)||!current[k])return false
   const since=now-(lastAt[k]??-Infinity)
   if(k==='gearCheck')return reminder(k,gearCheck,gearAnnounced)
   // The named voice may wait for the preceding call to finish, provided
   // the live lamp is still red. Preserve original group chime arbitration.
   if(k==='radarAlarm'&&(radarAlarm.spoken||radarAlarm.mode==='repeat'&&alert[k]))
    return sensors&&reminder(k,radarAlarm,radarAnnounced)
   if((alert[k]&&!(k==='engineAlarm'&&waitingTHR))||k==='proximity'&&enabled(settings,'traffic'))return false
   if((k==='sink'||k==='terrain')&&current.pull&&enabled(settings,'pull'))return false
   if(k==='sink'&&current.terrain&&enabled(settings,'terrain'))return false
   return since>=(relatch[k]??(k==='traffic'?3800:4600))
  })
  alert=current
  observe?.(current,settings,now,v,raw)
  if(!launch)return
  // One high-priority transition at once. A new ejection always preempts.
  if(now-lastSound<980&&order.indexOf(launch)>=order.indexOf(lastId)&&!(lastId==='terrain'&&launch==='pull'))return
  if(launch==='engineAlarm')waitingTHR=false
  if(launch==='gearCheck')gearAnnounced=true
  if(launch==='radarAlarm')radarAnnounced=true
  lastAt[launch]=lastSound=now;lastId=launch
  return {key:launch,output:settings[launch]}
 }
 return {tick,clear,ejecting:()=>!!alert.eject}
}

// Leave a short quiet interval between the optional disconnection and T-3.
// Consume each threshold once even if the relevant channel is muted. The
// current ETA chooses the second, so a late packet never queues old ticks.
// Keep the ship and role classification identical to the deck terminal.
const path=require('node:path')
let crew,profile
function speakerContext(v,raw){
 const base=process.versions.electron&&require('electron').app?.isPackaged
  ?path.resolve(path.dirname(process.execPath),'Instruments/runtime/resources/app/src')
  :path.resolve(__dirname,'../../MERIDIAN-1.2/app/src')
 crew??=require(path.join(base,'renderer/v5/crew-station.js'))
 profile??=require(path.join(base,'telemetry/ship-profile.cjs')).shipProfile
 const actor=raw?.actor?.state,short=str=>String(str||'').split('_').at(-1)
 const x={motion:short(actor?.locomotion),role:short(actor?.crewRole),seatName:actor?.seatName,turret:!!raw?.turret,
  op:actor?.operatorMode==='ACTOR_OPERATOR_MODE_TURRET'?'TURRET':'',kind:String(v?.type||'').replace(/^VEHICLE_TYPE_/,'')}
 const seat=crew.role({context:x,ship:v,flags:{hasVehicle:true}})
 return {seat,passenger:passengerShip(v,profile)}
}
function passengerShip(v,resolve){
 if(v?.type!=='VEHICLE_TYPE_SPACESHIP')return false
 return require('./boarding-voices.cjs').bank((resolve?{...resolve(v),...v}:v)).touring
}
function boarding(){
 let poweredSince,blockedUntil=0
 let since=0,stable=0,said=false,played=false,last=-Infinity,id='',role='',passenger=false
 function reset(){poweredSince=undefined;blockedUntil=0;since=stable=0;said=played=passenger=false;last=-Infinity;id=role=''}
 function check(v,raw,settings,now,unsafe){
  if(raw?.actor?.state?.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'||v.type!=='VEHICLE_TYPE_SPACESHIP'){reset();return}
  const actor=raw.actor.state
  const next=[v.className,v.name,actor.crewRole,actor.seatName,!!raw.turret,actor.operatorMode==='ACTOR_OPERATOR_MODE_TURRET'].join('|')
  if(!id||next!==id||now-last>1250||now<last){
   const {seat,passenger:ok}=speakerContext(v,raw)
   // Sitting through a brief interruption must not cause a second greeting.
   if(id!==next){said=false;played=false}
   id=next;role=seat;passenger=ok;since=now;stable=0;poweredSince=undefined;blockedUntil=0
  }
  last=now;stable++
  // Only the explicit reactor flag counts here. Engine power is a separate channel.
  if(v.power?.powerplants!==true){poweredSince=undefined;return}
  poweredSince??=now
  if(stable<2||now-poweredSince<3000)return
  if(!said){
   said=true
   const key=role&&'welcome'+role[0].toUpperCase()+role.slice(1)
   if(!unsafe&&key&&enabled(settings,key)&&now-poweredSince<4500){
    blockedUntil=now+8500
    return {key,output:settings[key]}
   }
  }
  if(!played&&now-since>=30000&&now>=blockedUntil){
   played=true
   if(!unsafe&&passenger&&enabled(settings,'cabinPA'))return {key:'cabinPA',output:settings.cabinPA}
  }
 }
 return {check,reset}
}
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
function driver(send,options={}){
 let lastWasGearCheck=false
 let held=null,serial=0,lastPulse=-Infinity,lastCaution=-Infinity,extra=null,voiceTo=null
 const aux=auxiliary(),welcome=boarding()
 function endVoice(){
  if(voiceTo){
   send({key:'ejectVoice',output:voiceTo,live:'stop',id:0})
   if(held?.key==='eject'&&held.output!==voiceTo)lastPulse=-Infinity
  }
  voiceTo=null
 }
 function release(){
  if(!held)return
  const stop={...held,live:'stop'}
  held=null;lastPulse=-Infinity;send(stop)
 }
 // One incident is latched from <=10% to >=15%. View acknowledgement
 // has no bearing on audio. Never schedule future utterances on stale data.
 let event=null,broadcast=0,newFrame=0
 const snapshot=()=>broadcast
 function publish(id){
  if(broadcast===id)return
  broadcast=id;options.changed?.(id)
 }
 function silence(){
  if(held?.key==='eject')release()
  endVoice()
  publish(0)
 }
 function mute(id){
  if(!event||!broadcast||broadcast!==id||event.id!==id)return false
  event.muted=true;silence();return true
 }
 function distress(v,settings,now){
  if(!event)event={id:++serial,at:now,count:0,due:now,muted:false}
  const e=event
  const mode=options.mode?.()||'three'
  if(mode==='40s'&&now-e.at>=40000)e.muted=true
  if(held&&(held.key!=='eject'||held.output!==settings.eject))release()
  if(e.muted){silence();return}
  if(!held&&enabled(settings,'eject')){
   held={key:'eject',output:settings.eject,live:'keep',id:++serial,variant:variant(v)}
   lastPulse=-Infinity
  }
  // A local player knows when its own voice finishes. On split outputs only,
  // send the remaining duration after a successful dispatch, never the PCM.
  const split=held&&enabled(settings,'ejectVoice')&&held.output!==settings.ejectVoice
  if(split&&voiceTo&&e.audibleUntil>now&&options.voiceOnline?.(voiceTo)===false)endVoice()
  if(!split&&held&&now-lastPulse>=320){lastPulse=now;send(held)}
  if(enabled(settings,'ejectVoice')&&(e.count<3||mode==='loop')&&now>=e.due){
   const output=settings.ejectVoice
   const sent=send({key:'ejectVoice',output})
   const duration=Number(options.duration?.(v))
   const ms=Number.isFinite(duration)&&duration>=40&&duration<=10000?duration:5900
   // One retry after an unavailable endpoint, never an accumulating queue.
   if(sent!==false){
    voiceTo=output;e.count++;e.until=now+ms+200
    e.due=e.until+900
    e.audibleUntil=now+ms+(held?.output===output?200:0)
    if(split)lastPulse=-Infinity
   }else e.due=now+1200
  }
  if(split&&now-lastPulse>=320){
   lastPulse=now
   const left=voiceTo&&e.audibleUntil>now?Math.min(10000,Math.ceil(e.audibleUntil-now)):0
   send(left?{...held,remoteVoiceMs:left}:held)
  }
  publish(held||voiceTo&&e.until>now?e.id:0)
 }
 const gate=detector((current,settings,now,v,raw)=>{
  if(!current){release();endVoice();event=null;publish(0);extra=null;lastWasGearCheck=false;lastCaution=-Infinity;aux.reset();welcome.reset();return}
  newFrame++
  extra=aux.update(v,settings,now)
  const urgent=held||now-lastCaution<2400||extra.inRange||Object.values(current).some(Boolean)
  extra.boarding=welcome.check(v,raw,settings,now,urgent)
  if(!current.eject||voiceTo&&settings.ejectVoice!==voiceTo)endVoice()
  if(current.eject){distress(v,settings,now);return}
  if(event){event=null;publish(0)}
  if(held?.key==='eject')release()
  if(!held)return
  if(settings[held.key]!==held.output||
    (held.key==='missile'?!current.missile:!extra.inRange||current.missile))release()
  if(held&&now-lastPulse>=320){lastPulse=now;send(held)}
 },options.rules)
 function tick(raw,settings,now=performance.now()){
  extra=null
  const cue=gate.tick(raw,settings,now)
  if(!extra)return
  if(gate.ejecting()){
   if(cue?.key==='mamba'&&!held&&!voiceTo)send(cue)
   return
  }
  if(cue?.key==='missile'&&!gate.ejecting()){
   lastWasGearCheck=false;release();held={...cue,live:'keep',id:++serial}
   lastPulse=now;lastCaution=now;send(held);return
  }
  if(cue?.key==='eject'||cue?.key==='mamba'||cue?.key==='pull'&&!gate.ejecting()||cue&&held?.key!=='missile'&&!gate.ejecting()){
   release();lastCaution=now;lastWasGearCheck=cue.key==='gearCheck'
   send({...cue,variant:variant(raw.vehicle.state)});return
  }
  if(held||gate.ejecting())return
  // Do not lose a fast successful deployment to the previous warning's cooldown.
  if(lastWasGearCheck&&extra.command==='gearDown'){
   lastWasGearCheck=false;send({key:'gearDown',output:settings.gearDown});return
  }
  if(now-lastCaution<1340)return
  if(extra.opening){
   held={key:'qtDisconnect',output:settings.qtDisconnect,variant:variant(raw.vehicle.state),live:'keep',id:++serial}
   lastPulse=now;send(held)
  }else if(extra.second!=null)send({key:'qtTicks',step:extra.second,output:settings.qtTicks})
  else if(extra.command)send({key:extra.command,output:settings[extra.command]})
  else if(extra.boarding)send(extra.boarding)
 }
 return {tick,pauseAudio(){release();silence()},clear(){release();gate.clear()},snapshot,mute,frame:()=>newFrame,release,cancelVoice:endVoice}
}
// The same manufacturer also builds fighters. Do not switch every Origin craft.
function variant(v){
 const name=String(v?.className||v?.name||'');
 return /^orig[_ -](?:300i|315p|400i|600i|890[_ -]?jump)(?:[_ -]|$)/i.test(name)&&
 !/(?:combat|military|racing|racer)/i.test(name)?'civil':'combat'
}
module.exports={speakerContext,observedSwitches,passengerShip,boarding,descentWindow,order,valid,blank,factory,importedOnly,sanitize,detector,driver,variant,chimeSize}
