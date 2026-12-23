'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const app=process.env.MERIDIAN_TEST_APP||path.resolve(__dirname,'../app');
const {diagnostics}=require(path.join(app,'src/diagnostics.cjs'));
const {commands}=require(path.join(app,'src/telemetry/commands.cjs'));
const {clean}=require('../../star-big-title-0.3.0/src/support.cjs');
const model=(main,engine)=>({flags:{hasVehicle:true,landed:true},ship:{className:'RSI_Galaxy'},context:{power:{main,engine},role:'PILOT',landedKnown:true,game:'IN_GAME',op:'COMBAT',menuOpen:false}});
function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-power-'));
 const filename=path.join(dir,'flight-check.jsonl');
 t.after(()=>{if(fs.existsSync(filename))fs.unlinkSync(filename);fs.rmdirSync(dir)});
 let now=2000000;
 const d=diagnostics(dir,()=>now);
 function step(m,ms=500){now+=ms;d.frame(m)}
 function events(){return fs.readFileSync(filename,'utf8').trim().split('\n').map(s=>JSON.parse(s)).map(clean).filter(Boolean)}
 return {d,step,events,clock:()=>now,out:()=>events().filter(e=>e.event==='power-check').map(e=>e.type)}
}
test('local disconnect log retains only allowlisted reasons',t=>{
 const {d,events}=setup(t);
 for(const reason of ['LINK TIMEOUT','STREAM ENDED','WAITING FOR GAME','runtime-specific'])d.link('waiting_game',reason);
 assert.deepEqual(events().map(r=>r.type),['stream_timeout','stream_ended','unavailable',undefined]);
});
test('ready, main first, then engines, no second RPC',async t=>{
 const {d,step,clock,out,events}=setup(t),calls=[];
 const link={client:{listTriggerableActions(_r,_md,_opts,cb){cb(null,{actions:[{actionName:'v_flightready'}]})},triggerGameAction(r,md,o,cb){calls.push(r);cb(null,{status:'TRIGGER_GAME_ACTION_STATUS_OK'})}},stream:true,actionMetadata:{}};
 const svc=commands(()=>link,clock);const m=model(false,false);
 svc.frame(m);await new Promise(setImmediate);svc.frame(m);
 let action;const token=m.control.token;
 const status=await svc.press('ready',token,n=>{action=n});
 d.press('phone','ready',status,m,action);
 step(model(true,false));step(model(true,false));step(model(true,true));step(model(true,true));
 assert.deepEqual(calls,[{actionName:'v_flightready'}]);
 assert.deepEqual(out(),['main_only','changed']);
 const [entry]=events();assert.equal(entry.kind,'v_flightready');assert.deepEqual(entry.power,{main:false,engine:false});
 assert.equal(events().filter(e=>e.event==='power-check').at(-1).elapsedMs,1500);
 assert.ok(!JSON.stringify(events()).includes(token));
});
test('an accepted action without a matching state stays unconfirmed',t=>{
 const {d,step,out,events}=setup(t);
 d.press('phone','power','OK',model(true,true),'v_power_set_off');
 for(let i=0;i<11;i++)step(model(true,true));
 assert.deepEqual(out(),['unchanged']);
 assert.equal(events().find(e=>e.event==='power-check').elapsedMs,5500);
 d.press('desktop','ready','OK',model(false,false),'v_flightready');
 for(let i=0;i<23;i++)step(model(true,false));
 assert.deepEqual(out(),['unchanged','main_only']);
 step(model(true,false));
 assert.deepEqual(out(),['unchanged','main_only','partial']);
 d.press('phone','engine','OK',model(true,false),'v_power_set_thrusters_on');
 step(model(true,true));
 assert.equal(out().at(-1),'changed');
});
test('unobserved power, seat exit, discontinuity, denial and supersession stay separate',t=>{
 const {d,step,out,events}=setup(t);
 const start=()=>d.press('phone','power','OK',model(true,true),'v_power_set_off');
 start();for(let i=0;i<11;i++)step(model(undefined,false));start();step({flags:{hasVehicle:false}});
 start();step(model(false,false),2800);start();d.link('offline');
 start();start();step(model(false,false));
 d.press('phone','power','FILTERED',model(true,true),'do_not_include_this');step(model(false,false));
 assert.deepEqual(out(),['unobserved','interrupted','interrupted','interrupted','superseded','changed']);
 assert.ok(!JSON.stringify(events()).includes('do_not_include_this'));
});
test('delayed main-only echo protects both displays until the 7997 ms engine report',async t=>{
 const {d,step,clock,out,events}=setup(t),calls=[];
 const link={client:{listTriggerableActions(_r,_m,_o,cb){cb(null,{actions:['v_flightready','v_power_set_thrusters_on','v_power_set_off'].map(actionName=>({actionName}))})},triggerGameAction(r,m,o,cb){calls.push(r.actionName);cb(null,{status:'OK'})}},stream:true,actionMetadata:{}};
 const svc=commands(()=>link,clock),m=model(false,false);
 svc.frame(m);await new Promise(setImmediate);svc.frame(m);
 const first=m.control.token;
 d.press('phone','ready',await svc.press('ready',first),m,'v_flightready');
 for(let i=0;i<15;i++){
  const f=model(true,false);step(f);svc.frame(f);
  assert.equal(f.control.powerPending,'ready');
  assert.equal(await svc.press('engine',f.control.token),'RATE_LIMITED')
 }
 const f=model(true,true);step(f,497);svc.frame(f);
 assert.equal(f.control.powerPending,undefined);
 assert.deepEqual(out(),['main_only','changed']);assert.equal(events().at(-1).elapsedMs??events().find(e=>e.type==='changed').elapsedMs,7997);
 assert.deepEqual(calls,['v_flightready']);
 assert.equal(await svc.press('power',first),'STALE');
 assert.equal(await svc.press('power',f.control.token),'OK');
 const off=model(false,false);step(off,624);svc.frame(off);
 assert.equal(off.control.powerPending,undefined);assert.deepEqual(calls,['v_flightready','v_power_set_off']);
});

const FlightPower=require(path.join(app,'src/renderer/v5/flight-power.js'));
const {commandMap}=require(path.join(app,'src/telemetry/commands.cjs'));
function parked(engine=false){
 const m=model(true,engine);
 Object.assign(m.context.power,{life:true,cooling:true,gravity:false,sensors:false,shieldGen:false,emitters:false,shield:false,weapon:false});
 m.context.lamps={qdrv:'OFF'};m.quantum={state:'OFF'};return m;
}
const bindings=['v_power_set_on','v_power_set_off','v_power_set_thrusters_on','v_power_set_thrusters_off','v_flightready','v_power_toggle'];
// 20:24 Galaxy. The weapon flag stayed high even before life support came up.
function coldWithWeapons(engine=false){
 const m=parked(engine);
 Object.assign(m.context.power,{weapon:true,life:false});
 Object.assign(m.context.lamps,{pwr:'NOMINAL',radr:'OFF',thr:engine?'NOMINAL':'OFF'});
 m.quantum.state='IDLE';return m;
}
test('parked with weapons latched: start once, do not reverse on the thruster-only echo, follow a manual start',async t=>{
 const {d,step,clock,out}=setup(t),calls=[];
 const client={
  listTriggerableActions(_r,_m,_o,cb){cb(null,{actions:bindings.map(actionName=>({actionName}))})},
  triggerGameAction(r,_m,_o,cb){calls.push(r.actionName);cb(null,{status:'OK'})}
 };
 const link={client,stream:true,actionMetadata:{}},svc=commands(()=>link,clock);
 function next(m,ms=500){step(m,ms);svc.frame(m);return m}
 const m=coldWithWeapons();
 svc.frame(m);await new Promise(setImmediate);next(m);
 assert.equal(FlightPower.launch(m),'ready');
 assert.equal(m.context.power.main,true);
 assert.equal(m.context.power.weapon,true);
 assert.equal(FlightPower.supply(m),false);
 assert.deepEqual(commandMap(m,new Set(bindings)),{power:'v_power_set_on',ready:'v_flightready'});
 assert.deepEqual(commandMap(m,new Set(['v_power_toggle','v_power_set_off','v_power_set_thrusters_on'])),{});
 const token=m.control.token;
 d.press('phone','ready',await svc.press('ready',token),m,calls[0]);
 assert.equal(await svc.press('ready',token),'STALE');
 for(let i=1;i<=10;i++){
  const f=next(coldWithWeapons(i>=5));
  assert.equal(FlightPower.launch(f),'ready');
  assert.equal(FlightPower.running(f),false);
  assert.equal(f.control.powerPending,'ready');
  assert.equal(await svc.press('ready',f.control.token),'RATE_LIMITED');
  assert.equal(await svc.press('engine',f.control.token),'UNAVAILABLE');
  assert.deepEqual(out(),[]);
 }
 const stillCold=next(coldWithWeapons(true));
 assert.equal(stillCold.control.powerPending,undefined);
 assert.equal(FlightPower.launch(stillCold),'ready');
 assert.deepEqual(out(),['unchanged']);
 assert.deepEqual(calls,['v_flightready']);
 // A lamp changed 155 ms before the actual system switches in the capture.
 const lamp=coldWithWeapons(true);lamp.context.lamps.radr='NOMINAL';
 next(lamp);assert.equal(FlightPower.launch(lamp),'ready');
 const on=structuredClone(lamp);
 Object.assign(on.context.power,{life:true,sensors:true,shield:true,shieldGen:true,emitters:true});
 next(on,155);
 assert.equal(FlightPower.launch(on),'power');
 assert.equal(await svc.press('ready',stillCold.control.token),'UNAVAILABLE');
 assert.equal(await svc.press('power',stillCold.control.token),'STALE');
 d.press('desktop','power',await svc.press('power',on.control.token),on,calls.at(-1));
 const off=next(model(false,false),532);
 assert.equal(FlightPower.launch(off),'ready');
 assert.equal(off.control.powerPending,undefined);
 assert.deepEqual(out(),['unchanged','changed']);
 assert.deepEqual(calls,['v_flightready','v_power_set_off']);
});
test('active, unknown or unparked buses are not inferred cold from a weapon flag',()=>{
 for(const mutate of [m=>m.context.power.life=true,m=>delete m.context.power.life,m=>delete m.context.power.shield,m=>delete m.context.power.sensors,
  m=>m.context.power.gravity=true,m=>m.context.power.shieldGen=true,m=>m.context.power.emitters=true,
  m=>m.context.power.sensors=true,m=>delete m.context.lamps.qdrv,m=>m.flags.landed=false,
  m=>m.context.landedKnown=false,m=>m.quantum.state='TRAVELING',m=>m.context.op='MINING',m=>m.context.op='SALVAGE']){
  const m=coldWithWeapons();mutate(m);
  assert.equal(FlightPower.standby(m),false);assert.equal(commandMap(m,new Set(bindings)).ready,undefined);
 }
 const powered=coldWithWeapons();Object.assign(powered.context.power,{life:true,sensors:true,shieldGen:true,emitters:true,shield:true});
 assert.equal(FlightPower.launch(powered),'engine');
 assert.equal(commandMap(powered,new Set(bindings)).engine,'v_power_set_thrusters_on');
});
test('MOLE Teach: a real staged startup remains a single request on both displays',async t=>{
 const {d,step,clock,out,events}=setup(t),calls=[];
 const link={stream:true,actionMetadata:{},client:{
  listTriggerableActions(_r,_m,_o,cb){cb(null,{actions:bindings.map(actionName=>({actionName}))})},
  triggerGameAction(r,_m,_o,cb){calls.push(r.actionName);cb(null,{status:'OK'})}
 }};
 const svc=commands(()=>link,clock);
 const mobile=require(path.join(app,'src/mobile-model.cjs')).gauges();
 const ship=parked();ship.ship.className='ARGO_MOLE_Teach';
 Object.assign(ship.context.lamps,{pwr:'NOMINAL',thr:'OFF',radr:'OFF'});
 svc.frame(ship);await new Promise(setImmediate);svc.frame(ship);
 assert.equal(FlightPower.launch(mobile(ship)),'ready');
 d.press('phone','ready',await svc.press('ready',ship.control.token),ship,calls[0]);
 // Times relative to the click: 775, 878, 931, 1088 and 2763 ms.
 for(const [ms,thr,sensors,systems,engine] of [
  [775,'MAJOR_ON',false,false,false],[103,'MAJOR_ON',true,false,false],
  [53,'NOMINAL',true,false,false],[157,'NOMINAL',true,true,false],
  [800,'NOMINAL',true,true,false],[875,'NOMINAL',true,true,true]
 ]){
  const m=structuredClone(ship);
  Object.assign(m.context.lamps,{radr:'NOMINAL',thr});
  Object.assign(m.context.power,{sensors,weapon:systems,shield:systems,shieldGen:systems,emitters:systems,engine});
  step(m,ms);svc.frame(m);
  assert.equal(FlightPower.launch(mobile(m)),FlightPower.launch(m));
  if(!engine){
   assert.equal(m.control.powerPending,'ready');
   assert.equal(await svc.press(FlightPower.launch(m),m.control.token),'RATE_LIMITED');
  }else{
   assert.equal(m.control.powerPending,undefined);
   assert.equal(FlightPower.launch(m),'power');
  }
 }
 assert.deepEqual(calls,['v_flightready']);
 assert.deepEqual(out(),['main_only','changed']);
 assert.deepEqual(events().filter(e=>e.event==='power-check').map(e=>e.elapsedMs),[878,2763]);
});
test('parked Galaxy: reactor and life support do not select engines or shutdown',async t=>{
 const {d,step,clock,out}=setup(t),calls=[];
 const link={client:{listTriggerableActions(_r,_m,_o,cb){cb(null,{actions:bindings.map(actionName=>({actionName}))})},triggerGameAction(r,md,o,cb){calls.push(r.actionName);cb(null,{status:'TRIGGER_GAME_ACTION_STATUS_OK'})}},stream:true,actionMetadata:{}};
 const svc=commands(()=>link,clock),cold=parked(),thr=parked(true),on=parked(true);
 Object.assign(on.context.power,{shield:true,shieldGen:true,emitters:true,weapon:true,sensors:true});
 const next=m=>{step(m);svc.frame(m)};
 svc.frame(cold);await new Promise(setImmediate);next(cold);
 for(const m of [cold,thr]){
  assert.equal(FlightPower.launch(m),'ready');assert.equal(FlightPower.running(m),false);
  assert.deepEqual(commandMap(m,new Set(bindings)),{power:'v_power_set_on',ready:'v_flightready'});
  assert.deepEqual(commandMap(m,new Set(['v_power_toggle'])),{});
 }
 const token=cold.control.token;d.press('phone','ready',await svc.press('ready',token),cold,'v_flightready');
 next(thr);assert.equal(thr.control.powerPending,'ready');assert.deepEqual(out(),[]);
 next(on);assert.equal(FlightPower.launch(on),'power');assert.equal(on.control.powerPending,undefined);assert.deepEqual(out(),['changed']);
 assert.equal(await svc.press('power',token),'STALE');
 d.press('desktop','power',await svc.press('power',on.control.token),on,'v_power_set_off');
 next(thr);assert.equal(thr.control.powerPending,undefined);assert.deepEqual(out(),['changed','changed']);
 assert.deepEqual(calls,['v_flightready','v_power_set_off']);assert.equal(FlightPower.launch(thr),'ready');
});
test('incomplete or flying equipment is not assumed to be in standby',()=>{
 const m=parked();m.context.power.sensors=true;
 assert.equal(FlightPower.launch(m),'engine');
 for(const k of ['weapon','sensors','shieldGen','emitters','gravity']){
  const f=parked();delete f.context.power[k];assert.equal(FlightPower.standby(f),false)
 }
 for(const adjust of [m=>m.flags.landed=false,m=>m.context.landedKnown=false,m=>m.context.lamps.qdrv='NOMINAL',m=>m.context.op='SALVAGE',m=>m.quantum.state='TRAVELING']){
  const f=parked();adjust(f);assert.equal(FlightPower.standby(f),false)
 }
 const n=parked();delete n.context.power.main;assert.equal(FlightPower.launch(n),'');assert.equal(commandMap(n,new Set(bindings)).power,undefined);
});
