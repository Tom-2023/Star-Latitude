// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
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
 for(let i=0;i<11;i++)step(model(true,false));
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