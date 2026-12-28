// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const Countermeasures=require('../renderer/v5/countermeasures.js');
const FlightPower=require('../renderer/v5/flight-power.js');
// Closed list. User gesture -> one available, named SDK action. No holds, input
// emulation, combat, destructive commands, queues or replay on reconnect.
const layout={
 gear:['v_toggle_landing_system','v_deploy_landing_system','v_retract_landing_system'],
 door:['v_toggle_all_doors','v_open_all_doors','v_close_all_doors'],
 lock:['v_toggle_all_doorlocks','v_lock_all_doors','v_unlock_all_doors'],
 atc:['v_atc_request'],cargo:['v_atc_loading_area_request'],dock:['v_toggle_docking_request'],
 power:['v_power_toggle','v_power_set_on','v_power_set_off'],
 engine:['v_power_toggle_thrusters','v_power_set_thrusters_on','v_power_set_thrusters_off'],
 shield:['v_power_toggle_shields','v_power_set_shields_on','v_power_set_shields_off'],
 weapon:['v_power_toggle_weapons','v_power_set_weapons_on','v_power_set_weapons_off'],
 lights:['v_lights','v_lights_on','v_lights_off'],
 vtol:['v_vtol_toggle','v_vtol_on','v_vtol_off'],
 gsafe:['v_ifcs_toggle_gforce_safety','v_ifcs_gsafe_on','v_ifcs_gsafe_off'],
 coupled:['v_ifcs_vector_decoupling_toggle','v_ifcs_vector_decoupling_off','v_ifcs_vector_decoupling_on'],
 ready:['v_flightready'],hud:['v_flight_advanced_hud_toggle'],map:['v_starmap'],
 mode:['v_master_mode_cycle'],ping:['v_invoke_ping'],assist:['v_ifcs_proximity_assist_toggle'],
 scan:['v_set_scan_mode'],nav:['v_master_mode_set_nav'],scm:['v_master_mode_set_scm'],esp:['v_ifcs_toggle_esp']
};
const tooling={
 MINING:{minetype:'v_toggle_mining_laser_type'},
 SALVAGE:{salfrac:'v_salvage_focus_fracture',saldiss:'v_salvage_focus_disintegrate',salcycle:'v_salvage_cycle_modifiers_focused',salleft:'v_salvage_focus_left',salright:'v_salvage_focus_right',salboth:'v_salvage_focus_all_heads',salplus:'v_salvage_increase_beam_spacing',salminus:'v_salvage_decrease_beam_spacing',salreset:'v_salvage_reset_gimbal'}
};
const walks=['agree','angry','atease','attention','blah','bored','bow','burp','cheer','chicken','clap','come','cry','dance','disagree','failure','flex','flirt','gasp','gloat','greet','laugh','launch','point','rude','salute','sit','sleep','smell','taunt','threaten','wait','wave','whistle'];
const gestures={wipe:'visor_wipe',...Object.fromEntries(walks.map(k=>[k,'emote_'+k]))};
// Commands here can only change display or fire-pattern settings. Never shoot,
 // target, deploy ordnance or transfer a player to another seat.
 const gunView=require('../renderer/v5/fire-control.js').active;
 const gunOptions={
 "fcstagger": [
  "staggeredFire",
  "v_weapon_staggered_fire_on",
  "v_weapon_staggered_fire_off"
 ],
 "fclight": [
  "lightAmplification",
  "v_light_amplification_on",
  "v_light_amplification_off"
 ],
 "fcgimbal": [
  "gimbalsLocked",
  "v_weapon_gimbals_state_set_locked",
  "v_weapon_gimbals_state_set_unlocked"
 ],
 "fclag": [
  "useLagPips",
  "v_weapon_pip_set_lag",
  "v_weapon_pip_set_lead"
 ],
 "fcsingle": [
  "useSinglePips",
  "v_weapon_pip_combination_type_set_single",
  "v_weapon_pip_combination_type_set_combined_weapon_group"
 ],
 "fcline": [
  "precisionLines",
  "v_weapon_pip_prec_line_on",
  "v_weapon_pip_prec_line_off"
 ],
 "fcfade": [
  "useFadingPips",
  "v_weapon_pip_fade_on",
  "v_weapon_pip_fade_off"
 ]
};
 const gunToggle={fcstagger:'v_weapon_staggered_fire_toggle',fclight:'v_light_amplification_toggle',fcgimbal:'v_weapon_gimbals_state_toggle',fclag:'v_weapon_pip_toggle_lead_lag',fcsingle:'v_weapon_pip_combination_type_toggle',fcline:'v_weapon_pip_prec_line_toggle',fcfade:'v_weapon_pip_fade_toggle'};
 function gunMap(model,available){
  const x=model.context,out={};
  if(!model.flags?.hasVehicle||x.motion!=='SEATED'||x.game!=='IN_GAME'||x.menuOpen!==false||model.weapons?.available===false||model.quantum?.state==='TRAVELING')return out;
  for(const [k,[field,on,off]] of Object.entries(gunOptions)){
   const value=model.weapons?.[field];
   if(typeof value!=='boolean'||k==='fclight'&&!x.turret)continue;
   const request=value?off:on;
   if(available.has(request))out[k]=request;
   else if(gunToggle[k]&&available.has(gunToggle[k]))out[k]=gunToggle[k];
  }
  return out
 }
function commandMap(model,available){
 const x=model?.context;
 if(x?.game==='IN_GAME'&&x.menuOpen===false&&model.flags?.onFoot&&!model.flags.hasVehicle&&x.motion==='ON_FOOT'){
  return Object.fromEntries(Object.entries(gestures).filter(([,name])=>available.has(name)));
 }
 if(gunView(model))return gunMap(model,available);
 if(!model?.flags?.hasVehicle||x?.role!=='PILOT'||x.game!=='IN_GAME'||x.menuOpen)return {};
 const moves=new Set(['DEPLOYING','RETRACTING']);
 const binary=(v,on,off)=>v===on?true:v===off?false:null;
 const status={gear:binary(x.gear,'DEPLOYED','RETRACTED'),vtol:binary(x.vtol,'DEPLOYED','RETRACTED'),
  door:binary(x.door,'OPENED','CLOSED'),lock:binary(x.doorLock,'LOCKED','UNLOCKED'),
  lights:x.lights,power:FlightPower.supply(model),engine:x.power?.engine,weapon:x.power?.weapon,shield:x.power?.shield,
  coupled:model.flight?.ifcs?.coupled,gsafe:model.flight?.ifcs?.gSafe};
 const out=Countermeasures.allowed(model,available);
 // A pilot can request the reported lead/lag sight or firing pattern, never
 // the turret-only options. Changes use the same state/token latch as gunMap.
 const pilotSights=gunMap(model,available);
 for(const key of ['fcstagger','fclag'])if(pilotSights[key])out[key]=pilotSights[key];
 // The SDK exposes a player-level mobiGlas toggle, not an order or a
 // Landing Services deep link. menuOpen describes Pause, never wrist state.
 if(model.flags.landed===true&&x.landedKnown===true&&x.motion==='SEATED'&&x.menuOpen===false&&
    model.quantum?.state!=='TRAVELING'&&available.has('mobiglas'))out.mobiglas='mobiglas';
 // Directional actions must never be substituted with a toggle. An independent
 // input device can have changed the real doors before the next SDK sample.
 if(model.quantum?.state!=='TRAVELING'&&!['OPENING','CLOSING'].includes(x.door)){
  if(available.has('v_close_all_doors'))out.doorclose='v_close_all_doors';
  if(x.doorLock==='UNLOCKED'&&available.has('v_open_all_doors'))out.dooropen='v_open_all_doors';
  if(x.doorLock==='UNLOCKED'&&available.has('v_toggle_all_doors'))out.doortoggle='v_toggle_all_doors';
 }
 // These are one-way actions in CIG's action list. Never substitute a
 // master-mode cycle, an inferred position or a generic input toggle.
 if(x.motion==='SEATED'&&x.menuOpen===false&&model.quantum?.state!=='TRAVELING'){
  if(x.transformation==='RETRACTED'&&available.has('v_transform_deploy'))out.wingout='v_transform_deploy';
  if(x.transformation==='DEPLOYED'&&available.has('v_transform_retract'))out.wingin='v_transform_retract';
  if(x.op&&x.op!=='UNSPECIFIED'){
   if(x.op!=='QUANTUM_NAVIGATION'&&available.has('v_set_quantum_mode'))out.qtmode='v_set_quantum_mode';
   if(x.op!=='COMBAT'&&available.has('v_set_guns_mode'))out.gunsmode='v_set_guns_mode';
  }
 }
 if(model.quantum?.state!=='TRAVELING'&&x.op!=='COMBAT')for(const [k,f] of [['minemode','mining'],['salvmode','salvage'],['flymode','flight']]){
  const action='v_set_'+f+'_mode';if(x.op!==f.toUpperCase()&&available.has(action))out[k]=action;
 }
 if(model.quantum?.state!=='TRAVELING'&&Object.hasOwn(tooling,x.op))for(const [k,name] of Object.entries(tooling[x.op]))if(available.has(name))out[k]=name;
 for(const [key,[toggle,on,off]] of Object.entries(layout)){
  if(moves.has(x[key]))continue;
  // A loading-area request is a distinct pilot action. Never substitute landing
  // or toggled docking, including while the seat or capability list is changing.
  if(key==='cargo'&&(x.motion!=='SEATED'||x.menuOpen!==false||x.turret||x.op==='TURRET'))continue;
  if(key==='coupled'&&(typeof status.coupled!=='boolean'||model.flight.ifcs.canCouple===false))continue;
  if(key==='ready'&&(FlightPower.launch(model)!=='ready'||['MINING','SALVAGE'].includes(x.op)))continue;
  if((key==='engine'||key==='power')&&typeof status[key]!=='boolean')continue;
  if(key==='engine'&&FlightPower.standby(model))continue;
  if(key==='door'&&(!['OPENED','CLOSED'].includes(x.door)||(x.door==='CLOSED'&&x.doorLock!=='UNLOCKED')))continue;
  if(key==='lock'&&(!['LOCKED','UNLOCKED'].includes(x.doorLock)||(x.doorLock==='UNLOCKED'&&x.door!=='CLOSED')))continue;
  if(model.quantum?.state==='TRAVELING'&&!['map','hud','lights'].includes(key))continue;
  const current=status[key],direct=current===false?on:current===true?off:null;
  if(direct&&available.has(direct))out[key]=direct;
  else if(toggle&&available.has(toggle)&&!(key==='power'&&FlightPower.standby(model)))out[key]=toggle;
 }
 return out;
}
function unary(link,rpc,request,issued){
 const client=link?.client,md=link?.actionMetadata,stream=link?.stream;
 if(!client||!md||link.stopped||!stream||typeof client[rpc]!=='function')return Promise.reject(new Error('offline'));
 return new Promise((resolve,reject)=>{
  const bound=()=>client===link.client&&stream===link.stream&&!link.stopped;
  let failed=false;
  client[rpc](request,md,{deadline:new Date(Date.now()+1800)},(error,v)=>{
   if(error||!bound()){failed=true;return reject(new Error('unavailable'))}
   resolve(v);
  });
  // Only local dispatch is relevant here. A returned SDK status, even a
  // rejection, is neither a landing clearance nor permission to retry.
  if(issued)queueMicrotask(()=>{
   try{if(!failed&&bound())issued()}catch{} // Optional briefing only.
  });
 });
}
// Keep physical controls outside every display/voice command map. A private
// single-use ticket is only meaningful within this process and this driver.
// No new action name or raw seat identifier is sent to a mobile client.
const deckFrames=new WeakMap(),deckTickets=new WeakMap();
const deckBindings=m=>deckFrames.get(m?.control);
const protectedSeatKey=k=>k==='exitseat'||k==='eject';
function seatedPilot(m){
 const x=m?.context;
 return m?.source==='live'&&m.flags?.hasVehicle===true&&!m.flags.onFoot&&!!m.ship?.className&&
  x?.role==='PILOT'&&x.game==='IN_GAME'&&x.motion==='SEATED'&&x.menuOpen===false&&
  !x.turret&&x.op!=='TURRET'&&['SPACESHIP','SHIP'].includes(x.kind)&&m.quantum?.state!=='TRAVELING';
}
function deckMap(m,available){
 if(!seatedPilot(m))return {};
 const out={},x=m.context;
 function add(key,name){if(available.has(name))out['deck:'+key]=name}
 add('portlock','v_toggle_all_portlocks');
 add('turret1','v_enter_remote_turret_1');
 if(['DEPLOYED','RETRACTED'].includes(x.transformation)){
  if(available.has('v_transform_cycle'))add('transform','v_transform_cycle');
  else add('transform',x.transformation==='DEPLOYED'?'v_transform_retract':'v_transform_deploy');
 }
 // Use pilot toggles only if the local SDK advertises them. Do not assume
 // that the turret's night-vision bit is also the cockpit's current state.
 add('fclight','v_light_amplification_toggle');
 if(m.weapons?.available!==false){
  add('fcgimbal','v_weapon_gimbals_state_toggle');
  add('fcstagger','v_weapon_staggered_fire_toggle');
 }
 if(x.landedKnown===true&&typeof m.flags.landed==='boolean'&&['OFF','IDLE','COOLDOWN'].includes(m.quantum?.state)){
  add('exitseat','v_emergency_exit');
  if(!m.flags.landed)add('eject','v_eject');
 }
 return out;
}
function forDeck(m,key,context){
 const packet=deckBindings(m);
 if(!packet?.keys.includes(key)||!seatedPilot(m)||m.control.locked||m.control.powerPending||
    protectedSeatKey(key)&&context!==packet.context)return null;
 const ticket=Object.freeze({});
 deckTickets.set(ticket,{key,stamp:m.control.token,context:packet.context,map:packet.map});
 return ticket;
}
function commands(getLink,clock=Date.now,capabilities=()=>{},atcIssued){
 let deckContext,deckState='';
 let lastWrist=-Infinity,version=0,index=null,owner=null,busy=false,ts=-Infinity,latest=-Infinity,binding={},since=0,shipId='',mark=0;
 let lastTool='',slot='',controlState='',awaiting=null,lastPower=null;
 const circuit=k=>['ready','power','engine'].includes(k);
 const selection=['salleft','salright','salboth','salfrac','saldiss'];
 let retryAt=Infinity,misses=0,discoverySeat=null;
 function reset(){deckContext=undefined;deckState='';retryAt=Infinity;misses=0;discoverySeat=null;awaiting=null;lastPower=null;lastTool=slot='';version++;index=null;binding={};owner=null;latest=-Infinity;shipId='';mark++}
 // Only re-query the capability list. Never replay a game action.
 async function discover(link,seat){
  owner=link.client;discoverySeat=seat;retryAt=Infinity;
  const current=++version;
  index=new Set();
  try{
   const res=await unary(link,'listTriggerableActions',{});
   if(version!==current||owner!==link.client)return;
   // CIG snapshot actions.toml lists mobiglas under player. Do not
   // substitute vehicle refuelling mode, a fuzzy match or a held action.
   const seatAction=new Set(['v_toggle_all_portlocks','v_enter_remote_turret_1','v_emergency_exit','v_eject','v_light_amplification_toggle']);
   index=new Set((res.actions||[]).filter(a=>
    (a?.actionName!=='mobiglas'||a.category==='player')&&
    (!seatAction.has(a?.actionName)||!a.category||a.category==='seat_general')
   ).map(a=>a?.actionName).filter(Boolean));
   capabilities([...index]);
  }catch{
   if(version!==current||owner!==link.client)return;
   capabilities(null);
  }
  if(index.size)misses=0;
  else retryAt=clock()+Math.min(30000,1500*2**Math.min(5,misses++));
 }
 function frame(m){
  const link=getLink();
  if(!link?.client||!link?.stream){reset();return}
  const now=clock(), ship=m.flags.hasVehicle?(m.ship?.className||m.ship?.name||''):m.flags.onFoot?'@foot':'';
  const seat=[ship,m.context?.role,m.context?.seatName].join('|');
  if(owner!==link.client)reset();
  if(discoverySeat!==seat||now>=retryAt){
   if(discoverySeat!==seat)misses=0;
   discover(link,seat);
  }
  if(ship!==shipId||now-latest>1600){awaiting=null;mark++;shipId=ship;since=now}
  const station=[ship,m.context?.op,m.context?.role,m.context?.seatName].join('|');
  if(station!==slot)mark++;
  if(slot!==station||now-latest>1600){lastTool='';slot=station}
  if(lastTool)m.context.lastTool=lastTool;
  // A click spanning liftoff or a power transition must not turn into the opposite operation.
  const signal=[m.flags.landed,m.context?.landedKnown,m.context?.power?.main,m.context?.power?.engine,m.context?.transformation,m.weapons?.staggeredFire,m.weapons?.useLagPips,m.context?.power?.weapon,m.context?.power?.shield,FlightPower.standby(m),m.context?.door,m.context?.doorLock,m.flight?.ifcs?.coupled,m.flight?.ifcs?.canCouple,...(gunView(m)?Object.values(gunOptions).map(([field])=>m.weapons?.[field]):[])].join('/');
  if(signal!==controlState){controlState=signal;mark++}
  const next=commandMap(m,index||new Set());
  // One shared latch for both displays. Check the live channel on every telemetry
  // frame. No key injection, command retry, delayed toggle, or extra RPC.
  const p=m.context?.power;
  lastPower={main:FlightPower.supply(m),engine:p?.engine};
  if(awaiting){
   const {key,before,at}=awaiting,signalKey=key==='power'?'main':'engine';
   const confirmed=key==='ready'?FlightPower.running(m)===true:
    typeof lastPower[signalKey]==='boolean'&&lastPower[signalKey]!==before[signalKey];
   const late=key==='ready'&&FlightPower.supply(m)===true&&p?.engine!==true;
   if(confirmed||!m.flags?.hasVehicle||m.context?.role!=='PILOT'||now-at>=(late?12000:5500)||now<at){awaiting=null;mark++}
  }
  if(next.minetype){
   if(!lastTool){
    // The game publishes a toggle but no laser subtype. Keep an explicit
    // one-press switch, with calibration available as a separate opt-in.
    next.markfrac=next.markextr=next.minetype;
   }else{
    next[lastTool==='minfract'?'minextract':'minfract']=next.minetype;
    next.minclear=next.minetype;
    delete next.minetype;
   }
  }
  if(Object.keys(next).some(k=>next[k]!==binding[k])||Object.keys(binding).some(k=>!next[k]))mark++;
  const privateKeys=deckMap(m,index||new Set());
  // Keep the same identity as long as the game continuously confirms the
  // same link, ship, seat, flight state and capabilities. Never transfer a
  // held action through a telemetry gap, menu, takeoff or seat change.
  const signature=version+'/'+mark+'/'+m.quantum?.state+'/'+JSON.stringify(privateKeys);
  if(signature!==deckState||now-latest>1050||now<latest){deckContext=Object.freeze({});deckState=signature}
  binding=next;latest=now;
  m.control={keys:Object.keys(next),token:version+'-'+mark+'-'+now};
  if(Object.keys(privateKeys).length){
   deckFrames.set(m.control,{keys:Object.keys(privateKeys).map(k=>k.slice(5)),context:deckContext,map:privateKeys});
  }
  if(awaiting)m.control.powerPending=awaiting.key;
 }
 async function press(key,token,onAction){
  const claim=deckTickets.get(token);
  if(claim){
   deckTickets.delete(token);
   if(claim.key!==key||claim.context!==deckContext)return 'UNAVAILABLE';
   token=claim.stamp;
  }
  const selected=claim?claim.map:binding;
  const lookup=claim?'deck:'+key:key;
  const now=clock();
  if(typeof key!=='string'||!Object.hasOwn(selected,lookup)||typeof token!=='string'||!/^\d+-\d+-\d+$/.test(token))return 'UNAVAILABLE';
  const [ver,idx,time]=token.split('-').map(Number);
  if(!shipId||ver!==version||idx!==mark||time<since||time>latest||now-time>1500||now-latest>1200)return 'STALE';
  if(busy||now-ts<360||awaiting&&circuit(key)||key==='mobiglas'&&now-lastWrist<4500)return 'RATE_LIMITED';
  const link=getLink(),name=selected[lookup],seat=slot;
  if(key==='cargo'&&name!=='v_atc_loading_area_request')return 'UNAVAILABLE';
  if(!link||owner!==link.client||!index?.has(name))return 'UNAVAILABLE';
  // Local calibration never sends an action. Explicit target presses are
  // translated to a single game toggle only for the opposite, calibrated mode.
  if(['markfrac','markextr','minclear'].includes(key)){
   lastTool=({markfrac:'minfract',markextr:'minextract',minclear:''})[key];
   binding={};mark++;return 'OK';
  }
  // Both displays share this latch. Even a missing reply must not cause
  // a double tap to immediately toggle the wrist closed on the other device.
  if(key==='mobiglas')lastWrist=now;
  busy=true;ts=now;
  const pending=circuit(key)&&lastPower?{key,at:now,before:lastPower}:null;
  if(pending){awaiting=pending;mark++}
  let accepted=false;
  try{
   if(typeof onAction==='function')onAction(name);
   const issued=key==='atc'&&name==='v_atc_request'&&typeof atcIssued==='function'?()=>{
    if(ver===version&&seat===slot&&link===getLink()&&owner===link.client)atcIssued()
   }:undefined;
   const result=await unary(link,'triggerGameAction',{actionName:name},issued);
   const code=String(result.status).replace(/^TRIGGER_GAME_ACTION_STATUS_/,'');
   accepted=code==='OK'&&ver===version;
   if(code==='OK'&&ver===version&&seat===slot&&(selection.includes(key)||key==='minfract'||key==='minextract')){
    lastTool=key;binding={};mark++
   }
   return ver===version&&['OK','MAP_INACTIVE','FILTERED','RATE_LIMITED','UNKNOWN_ACTION','FAILED'].includes(code)?code:'UNAVAILABLE';
  }catch{if(key==='minfract'||key==='minextract'){lastTool='';binding={};mark++}return 'UNAVAILABLE'}finally{if(pending&&!accepted&&awaiting===pending){awaiting=null;mark++}busy=false}
 }
 return {reset,frame,press};
}
module.exports={commands,commandMap,deckBindings,forDeck,layout,gestures,tooling};
