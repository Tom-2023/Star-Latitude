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

const {commandMap}=require(path.join(app,'src/telemetry/commands.cjs'));
const actions=['v_close_all_doors','v_open_all_doors','v_toggle_all_doors','v_lock_all_doors','v_unlock_all_doors'];
function seat(door='OPENED',lock='UNLOCKED'){
 const m=model(true,true);
 Object.assign(m.context,{door,doorLock:lock});return m
}
test('a hardware switch before pointer-up invalidates the previous toggle, including an identical binding',async t=>{
 const {clock,step,d,events}=setup(t);const inbox=[];
 const link={stream:true,actionMetadata:{},client:{
  listTriggerableActions(r,m,o,cb){cb(null,{actions:[{actionName:actions[2]}]})},
  triggerGameAction(r,m,o,cb){inbox.push(r.actionName);cb(null,{status:'TRIGGER_GAME_ACTION_STATUS_OK'})}
 }};
 const c=commands(()=>link,clock);
 const a=seat(),b=seat('CLOSED');
 c.frame(a);await new Promise(setImmediate);c.frame(a);
 step(b,80);c.frame(b);
 assert.equal(await c.press('door',a.control.token),'STALE');
 assert.equal(await c.press('doorclose',b.control.token),'UNAVAILABLE');
 assert.deepEqual(inbox,[]);
 assert.equal(await c.press('door',b.control.token),'OK');
 assert.equal(await c.press('door',b.control.token),'RATE_LIMITED');
 assert.deepEqual(inbox,[actions[2]]);
});
test('separate one-way actions are never synthesized from the toggle or a lock command',()=>{
 const available=new Set(actions),called=m=>commandMap(m,available);
 const open=called(seat()),closed=called(seat('CLOSED'));
 for(const row of [open,closed]){
  assert.equal(row.doorclose,actions[0]);assert.equal(row.dooropen,actions[1]);
  assert.equal(row.doortoggle,actions[2]);
 }
 assert.equal(open.door,actions[0]);assert.equal(closed.door,actions[1]);
 assert.equal(open.lock,undefined);assert.equal(closed.lock,actions[3]);
 const locked=called(seat('CLOSED','LOCKED'));
 assert.equal(locked.door,undefined);assert.equal(locked.dooropen,undefined);assert.equal(locked.doortoggle,undefined);assert.equal(locked.lock,actions[4]);
 const disabled=patch=>{const m=seat();patch(m);assert.deepEqual(called(m),{})}
 disabled(m=>m.quantum={state:'TRAVELING'});disabled(m=>m.context.role='PASSENGER');disabled(m=>m.context.menuOpen=true);
 assert.equal(called(seat('CLOSING')).doorclose,undefined);
});
test('accepted is not a door confirmation. Observe direction, gap, seat, lock and no echo',t=>{
 const {d,events,step}=setup(t)
 const request=(m,k='doorclose',reply='OK')=>d.press('phone',k,reply,m,actions[0]);
 const types=()=>events().filter(e=>e.event==='door-check').map(x=>x.type)
 request(seat());step(seat('CLOSED'));assert.deepEqual(types(),['changed'])
 request(seat());for(let i=0;i<11;i++)step(seat())
 request(seat('CLOSED'));step(seat());for(let i=0;i<10;i++)step(seat('CLOSED'))
 request(seat());for(let i=0;i<11;i++)step(seat('UNKNOWN'))
 request(seat());step(seat('CLOSED'),2700)
 request(seat());step({flags:{hasVehicle:false}})
 request(seat());request(seat('CLOSED'),'lock');step(seat('CLOSED','LOCKED'))
 request(seat(),'doorclose','DENIED');step(seat('CLOSED'))
 assert.deepEqual(types(),['changed','unchanged','unchanged','unobserved','interrupted','interrupted','superseded','changed'])
 assert.equal(events().find(e=>e.event==='door-check').kind,actions[0])
})
test('telemetry cadence, stream holes and FPS/loss are independent, sampled and filtered in batch mode',async t=>{
 let tstamp=50000
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-stats-'))
 const f=path.join(dir,'flight-check.jsonl')
 t.after(()=>{if(fs.existsSync(f))fs.unlinkSync(f);fs.rmdirSync(dir)})
 const d=diagnostics(dir,()=>tstamp,true);
 const debug={fps:60.5123,frameTimeMs:16.5,mainThreadMs:10,gpuMs:13,renderThreadMs:9,server:{fps:27,maxFrameTimeMs:40,hitchCount:1,shardId:'secret'},network:{pingMs:90,packetLossPercent:.1,address:'secret'},token:'secret'};
 const up=()=>{const m=seat();m.flags.hasVehicle=false;return m}
 for(let n=0;n<40;n++){d.frame(n>=4&&n<39?seat():up(),debug);tstamp+=50}
 tstamp+=3050;d.frame(up(),debug);await d.close()
 const raw=fs.readFileSync(f,'utf8')
 assert.equal(raw.includes('secret'),false)
 const rows=raw.trim().split('\n').map(l=>clean(JSON.parse(l))).filter(r=>r?.event==='performance')
 assert.deepEqual(rows.map(r=>r.type),['start','seat-enter','interval','seat-exit','stream-gap'])
 assert.equal(rows[1].serverFps,27);assert.equal(rows[2].samples,20);assert.equal(rows[4].gapMs,3100);
 assert.equal(rows[2].clientFps,60.5);assert.equal(rows[2].lossPct,.1)
})

test('coupled toggle-only, disabled and unknown state, door lock prerequisites',()=>{
 const map=(ifcs,door='CLOSED')=>commandMap({...seat(door),flight:{ifcs}},new Set(['v_ifcs_vector_decoupling_toggle','v_toggle_all_doorlocks']));
 assert.equal(map({coupled:false}).coupled,'v_ifcs_vector_decoupling_toggle');
 assert.equal(map({coupled:true,canCouple:false}).coupled,undefined);
 assert.equal(map({canCouple:true}).coupled,undefined);
 assert.equal(map({}).lock,'v_toggle_all_doorlocks');
 for(const d of ['OPENED','UNSPECIFIED','CLOSING'])assert.equal(map({},d).lock,undefined);
});
test('discovery can recover without reconnect, stale toggle blocked, no action replay',async()=>{
 let now=3000,queries=0;const calls=[];
 const link={stream:true,actionMetadata:{},client:{
  listTriggerableActions(r,m,o,cb){if(++queries===1)return cb(new Error('warming up'));cb(null,{actions:['v_ifcs_vector_decoupling_toggle','v_toggle_all_doorlocks'].map(actionName=>({actionName}))})},
  triggerGameAction(r,m,o,cb){calls.push(r.actionName);cb(null,{status:'TRIGGER_GAME_ACTION_STATUS_OK'})}
 }};
 const c=commands(()=>link,()=>now),v=seat('CLOSED');v.flight={ifcs:{coupled:true}};
 const pump=async()=>{c.frame(v);await new Promise(setImmediate)};
 await pump();now+=1499;await pump();assert.equal(queries,1);
 now++;await pump();await pump();assert.equal(queries,2);
 const tok=v.control.token;v.flight.ifcs.coupled=false;now+=50;await pump();
 assert.equal(await c.press('coupled',tok),'STALE');
 assert.equal(await c.press('lock',v.control.token),'OK');
 now+=1200;await pump();assert.deepEqual(calls,['v_toggle_all_doorlocks']);
 v.ship.className='DRAK_Ironclad';now+=20;await pump();await pump();
 assert.equal(queries,3);assert.equal(await c.press('coupled',v.control.token),'OK');
 assert.deepEqual(calls,['v_toggle_all_doorlocks','v_ifcs_vector_decoupling_toggle']);
});
