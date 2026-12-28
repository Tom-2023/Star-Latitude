'use strict';
// Offline controls only. No game, USB, desktop session, listener or keystrokes.
// The context fixtures mirror devices/decks/test-extra.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const menu=require('../star-big-title-0.3.0/src/deck-model.js');
const {commandMap,gestures,commands}=require('../MERIDIAN-1.2/app/src/telemetry/commands.cjs');
const {createDeckControl}=require('../MERIDIAN-1.2/app/src/deck-control.cjs');
const {table}=require('../MERIDIAN-1.2/app/src/voice-actions.cjs');
const tok='35-7-530'
const flags={fcstagger:'staggeredFire',fcgimbal:'gimbalsLocked',fclag:'useLagPips',fclight:'lightAmplification',fcline:'precisionLines',fcsingle:'useSinglePips',fcfade:'useFadingPips'}
const pages=new Map('map.open map.close view.back qt.toggle qt.time qt.distance ship.open cargo.open medical.open medical.range armory.open walk.open contract.open engineering.open deck.next deck.previous deck.up deck.down gunner.open'.split(' ').map(id=>[id,[id,undefined]]))
for(const key of ['recent','tsg','orison','nyx','onyx','hathor'])pages.set('film.play.'+key,['film.play',key])
for(let i=-20;i<=20;i++)pages.set('deck.level.'+(i<0?'b'+(-i):i),['deck.level',i])
for(let i=1;i<=4;i++)pages.set('drive.shop.s'+i,['drive.shop','s'+i])
pages.set('mineral.list',['mineral.list','all'])
const event=id=>id.startsWith('tool.')?id.slice(5):table[id]?.key
const bind=(frame,allow=true)=>{
 const actions=commandMap(frame,{has:key=>allow&&typeof key==='string'&&key.length>0})
 frame.control={keys:Object.keys(actions),token:tok}
 return frame
}
function model(id){
 const action=event(id)||'',t=table[id]?.target
 const turret=action.startsWith('fc'),isFoot=Object.hasOwn(gestures,action)
 const op=turret?'TURRET':action.startsWith('sal')&&action!=='salvmode'?'SALVAGE':action==='minetype'?'MINING':id==='mode.flight'?'SCANNING':id==='mode.exitqt'?'QUANTUM_NAVIGATION':'FLIGHT'
 const power={main:action==='power'?!t:action!=='ready',engine:action==='engine'?!t:action!=='ready',weapon:!t,shield:!t}
 const x={game:'IN_GAME',menuOpen:false,role:turret?'GUNNER':'PILOT',motion:'SEATED',op,turret,
  seatName:turret?'turret_1':'pilot',kind:'SHIP',power,hud:!t,landedKnown:true,lights:true,
  transformation:id==='wings.close'?'DEPLOYED':'RETRACTED',gear:'RETRACTED',vtol:'RETRACTED',door:'CLOSED',doorLock:'UNLOCKED',
  lamps:{misl:['decoy','noise'].includes(action)?'MAJOR_ON':'OFF'}}
 const r={timestamp:Date.now(),source:'live',ship:{className:'DRAK_Ironclad',role:'Freight'},context:x,
  flags:{onFoot:false,hasVehicle:true,landed:true},flight:{masterMode:id==='mode.nav'?'SCM':'NAV',ifcs:{coupled:true,canCouple:true,gSafe:!t,esp:!t,proximity:!t}},
  quantum:{state:'IDLE'},defense:{hull:100},weapons:{available:true,countermeasures:[{type:'NOISE',amount:1},{type:'DECOY',amount:1}]}}
 for(const f of Object.values(flags))r.weapons[f]=!t
 if(id==='mode.mining'||op==='MINING')r.ship={className:'MISC_Prospector',role:'Mining'}
 if(id==='mode.salvage'||op==='SALVAGE')r.ship={className:'DRAK_Vulture',role:'Salvage'}
 if(isFoot){r.flags={onFoot:true,hasVehicle:false};delete r.ship;x.motion='ON_FOOT';x.role='';x.op=''}
 return bind(r)
}

const player={ 'gear.toggle':'gear','coupled.toggle':'coupled','lock.toggle':'lock','door.open':'dooropen','door.close':'doorclose','atc.request':'atc','vtol.toggle':'vtol','lights.toggle':'lights'};
const protectedOnly=['tool.exitseat','tool.eject'];
const detail=(d,id,ctx)=>Object.hasOwn(player,id)?d.pressResult(id):d.pressExtraResult(id,ctx);
test('Each ordinary action produces one scoped receipt and never forwards arbitrary status text',async()=>{
 const hits=[],mutable={},covered=new Set();
 let live;
 const direct=createDeckControl({read:()=>live,manual:(key,stamp,source)=>{
  hits.push({key,stamp,source});if(mutable.throw)throw Error('mock failure');
  return mutable.code||'OK';
 },viewAction:(id,value)=>{hits.push({id,value});if(mutable.throw)throw Error('mock failure');return mutable.view||'opened'}});
 const fresh=id=>{live=model(id);hits.length=0};
 for(const id of [...Object.keys(player),...menu.extras]){
  const p=pages.has(id);
  fresh(id);
  assert.equal(direct.blockedReason(id),'',id);
  assert.equal(hits.length,0,id+' lookup dispatched');
  const r=await detail(direct,id);assert.deepEqual(r,{ok:true,reason:p?'OPENED':'OK'},id);
  assert.equal(hits.length,1,id);
  const key=player[id]||event(id);const act=commandMap(live,{has:n=>!!n})[key];
  if(p){const [action,value]=pages.get(id);assert.deepEqual(hits[0],{id:action,value},id)}
  else{assert(act,id+' raw command absent');assert.deepEqual(hits[0],{key,stamp:tok,source:'deck'},id);}
  covered.add(id);
  if(!p){
   for(const code of ['MAP_INACTIVE','FILTERED','RATE_LIMITED','UNKNOWN_ACTION','FAILED','UNAVAILABLE','HOLD_NOT_ALLOWED','STALE','do not expose arbitrary text']){
    fresh(id);mutable.code=code;const res=await detail(direct,id);delete mutable.code;
    assert.deepEqual(res,{ok:false,reason:code.startsWith('do not')?'UNAVAILABLE':code},id);
    assert.equal(hits.length,1)
   }
   fresh(id);live=bind(live,false);const blocked=await detail(direct,id);assert.equal(blocked.ok,false,id);
   assert.equal(hits.length,0,id+' blocked unexpectedly dispatched');
  }else{
   for(const [reply,reason,ok] of [['opened','OPENED',true],['unchanged','UNCHANGED',true],['blocked','VIEW_BLOCKED',false],['unavailable','VIEW_UNAVAILABLE',false],['no_display','NO_DISPLAY',false],['x','VIEW_UNAVAILABLE',false]]){
    fresh(id);mutable.view=reply;assert.deepEqual(await detail(direct,id),{ok,reason},id);delete mutable.view;
    assert.equal(hits.length,1)
   }
  }
  fresh(id);mutable.throw=true;assert.deepEqual(await detail(direct,id),{ok:false,reason:p?'VIEW_UNAVAILABLE':'UNAVAILABLE'});delete mutable.throw;
 }
 const other=menu.actions.filter(id=>!covered.has(id)&&!menu.physicalOnly.includes(id));
 assert.equal(pages.size,71);
 assert.deepEqual(other.filter(id=>id!=='none'&&id!=='voice.wake'&&!menu.panels[id]&&!menu.desktop.includes(id)&&
  !menu.isMeter(id)&&!['audio.mute','audio.up','audio.down','view.next','view.prev','page.next','page.prev'].includes(id)),[]);
});

const base={ 'tool.ping':'v_invoke_ping','lock.toggle':'v_lock_all_doors','vtol.toggle':'v_vtol_on','lights.toggle':'v_lights_on','tool.power':'v_power_set_off','tool.scan':'v_set_scan_mode'};
const opposite=['v_unlock_all_doors','v_vtol_off','v_lights_off','v_power_set_on'];
const toggle=['v_toggle_all_doorlocks','v_vtol_toggle','v_lights','v_power_toggle'];
const names=[...Object.values(base),...opposite,...toggle,'v_starmap','v_set_flight_mode','v_emergency_exit','v_eject','v_atc_request','v_atc_loading_area_request','v_toggle_docking_request','v_power_set_thrusters_off','v_power_set_thrusters_on'];
async function build(o={}){
 const sent=[],views=[];
 let now=100000,sample;
 const link={stream:{},actionMetadata:o.noAuth?null:{},client:{
  listTriggerableActions(req,md,options,cb){
   const actions=(o.names||names).map(actionName=>({actionName,category:'seat_general',holdable:actionName==='v_invoke_ping'}));
   cb(o.discoveryError?Error('mock denied'):null,{actions});
  },
  triggerGameAction(req,md,options,cb){
   sent.push({...req});
   cb(o.err?Error('mock disconnected'):null,{status:'TRIGGER_GAME_ACTION_STATUS_'+(o.response||'OK')});
  }
 }};
 const command=commands(()=>link,()=>now);
 function frame(ms=0){
  now+=ms;
  const m=model('tool.ping');
  m.context.lights=false;m.flags.landed=false;
  o.mutate?.(m);
  m.timestamp=now-(o.age||0);
  command.frame(m);
  Object.assign(m.control,o.ctrl);
  sample=m;
 }
 const deck=createDeckControl({now:()=>now,read:()=>o.unlinked?null:sample,
  manual:(key,stamp)=>command.press(key,stamp),
  viewAction:id=>{views.push(id);return 'opened'}});
 frame();await new Promise(resolve=>setImmediate(resolve));frame();
 return {deck,sent,views,frame};
}

test('Physical-only functions keep their private bindings and protected seat actions need the same held context',async()=>{
 const physicalMap={
  'tool.exitseat':'v_emergency_exit','tool.eject':'v_eject','tool.transform':'v_transform_cycle','tool.turret1':'v_enter_remote_turret_1','tool.portlock':'v_toggle_all_portlocks'
 };
 assert.deepEqual([...menu.physicalOnly].sort(),Object.keys(physicalMap).sort());
 for(const [id,actionName] of Object.entries(physicalMap)){
  const r=await build({names:[actionName]});const cap=r.deck.availableExtras();
  assert(cap.enabled[id]);assert.equal(r.deck.blockedReason(id),'');assert.equal(r.sent.length,0);
  if(protectedOnly.includes(id)){
   assert.deepEqual(await detail(r.deck,id,{}),{ok:false,reason:'STATE'});
   assert.deepEqual(await detail(r.deck,id),{ok:false,reason:'STATE'});assert.equal(r.sent.length,0);
  }
  assert.deepEqual(await detail(r.deck,id,cap.holdContext),{ok:true,reason:'OK'},id);assert.deepEqual(r.sent,[{actionName}]);
 }
});

test('N4 pilot controls preserve gate reasons, no unsolicited retries and no false scan changes',async()=>{
 async function one(name,opt,id,ok,reason,count=0){
  const r=await build(opt);
  const before=r.deck.blockedReason(id);assert.equal(r.sent.length+r.views.length,0,name+' read-only');
  const a=await detail(r.deck,id);
  assert.deepEqual(a,{ok,reason},name+' '+id);
  assert.equal(r.sent.length,count,name+' '+id);
  if(!ok&&count===0)assert.equal(before,reason,name+' '+id);
  if(count)assert.deepEqual(r.sent,[{actionName:base[id]}]);
 }
 for(const id of Object.keys(base)){
  await one('live',{},id,true,'OK',1);
  await one('disconnected',{unlinked:true},id,false,'OFFLINE');
  await one('expired',{age:1051},id,false,'STALE');
  await one('future',{age:-1},id,false,'STALE');
  await one('demo',{mutate:m=>m.source='demo'},id,false,'OFFLINE');
  await one('replay',{mutate:m=>m.source='replay'},id,false,'OFFLINE');
  await one('menu',{mutate:m=>m.context.menuOpen=true},id,false,'MENU');
  await one('noPermissions',{discoveryError:true},id,false,'ACTIONS');
  await one('authMissing',{noAuth:true},id,false,'ACTIONS');
  await one('onFoot',{mutate:m=>{m.context.motion='ON_FOOT';m.flags={hasVehicle:false,onFoot:true};delete m.ship}},id,false,'SEAT');
  await one('crew',{mutate:m=>m.context.role='CREW'},id,false,'SEAT');
  await one('gunner',{mutate:m=>Object.assign(m.context,{role:'GUNNER',op:'TURRET',turret:true})},id,false,'SEAT');
  await one('powerPending',{ctrl:{powerPending:'power'}},id,false,'POWER_PENDING');
  await one('badToken',{ctrl:{token:'-'}},id,false,'STALE');
  await one('locked',{ctrl:{locked:true}},id,false,'LOCKED');
  const light=id==='lights.toggle';
  await one('quantum',{mutate:m=>m.quantum.state='TRAVELING'},id,light,light?'OK':'QUANTUM',light?1:0);
  await one('simulatedSdkRejected',{response:'FILTERED'},id,false,'FILTERED',1);
  await one('simulatedSdkWrongContext',{response:'MAP_INACTIVE'},id,false,'MAP_INACTIVE',1);
  await one('simulatedSdkFailure',{err:true},id,false,'UNAVAILABLE',1);
 }
 await one('noPingCapability',{names:names.filter(n=>n!=='v_invoke_ping')},'tool.ping',false,'UNSUPPORTED');
 await one('scanSelected',{mutate:m=>m.context.op='SCANNING'},'tool.scan',true,'UNCHANGED');
 await one('scanSelectedTarget',{mutate:m=>m.context.op='SCANNING'},'mode.scan',false,'UNCHANGED');
 await one('openDoor',{mutate:m=>m.context.door='OPENED'},'lock.toggle',false,'STATE');
 await one('changingVTOL',{mutate:m=>m.context.vtol='DEPLOYING'},'vtol.toggle',false,'STATE');
 await one('unknownPower',{mutate:m=>m.context.power={}},'tool.power',false,'STATE');
 await one('lightsExtraQT',{mutate:m=>m.quantum.state='TRAVELING'},'tool.lights',false,'QUANTUM');
 const r=await build();
 assert.deepEqual(await detail(r.deck,'tool.ping'),{ok:true,reason:'OK'});
 r.frame(359);
 assert.deepEqual(await detail(r.deck,'tool.scan'),{ok:false,reason:'RATE_LIMITED'});
 assert.deepEqual(r.sent,[{actionName:'v_invoke_ping'}]);
 r.frame(1);
 assert.deepEqual(await detail(r.deck,'tool.scan'),{ok:true,reason:'OK'});
 assert.deepEqual(r.sent,[{actionName:'v_invoke_ping'},{actionName:'v_set_scan_mode'}]);
});
