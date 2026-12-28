'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const policy=require('../src/alert-policy.cjs')
const all=Object.fromEntries(policy.order.map(k=>[k,k==='missile'?'phone':'computer']))
const on='ANNUNCIATOR_STATE_MAJOR_FLASHING'
function session(){
 const state={className:'DRAK_Test',type:'VEHICLE_TYPE_SPACESHIP',annunciators:{},flight:{state:{isLanded:false},instruments:{}}}
 const x={locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}
 const raw={vehicle:{state},actor:{state:x},game:{state:'GAME_STATE_IN_GAME'},header:{}}
 const policyState=policy.detector()
 let seq=9800000000000000001n
 const next=(ms,settings=all,n=seq++)=>{
  raw.header.sequence=n.toString()
  return policyState.tick(raw,settings,ms)
 }
 return {state,x,raw,next,policyState}
}
test('all routes default off, validate and reject unknown output',()=>{
 assert.deepEqual(Object.values(policy.blank()),Array(policy.order.length).fill('off'))
 assert.ok(policy.valid(all))
 for(const v of [null,[],{}, {...all,system:'both'}, {...all,anything:'phone'}])assert.ok(!policy.valid(v))
 const safe=policy.sanitize({eject:'music',missile:'phone'})
 assert.equal(safe.eject,'off');assert.equal(safe.missile,'phone')
})
test('one transition, one device, no repeats on stalled, reordered or aliased frames',()=>{
 const {state,x,next}=session()
 state.annunciators.misl=on
 assert.deepEqual(next(10),{key:'missile',output:'phone'})
 for(let n=20;n<2998;n+=36)assert.equal(next(n),undefined)
 state.annunciators.misl='ANNUNCIATOR_STATE_OFF'
 assert.equal(next(8000,all,9800000000000000002n),undefined)
 x.seatName='remote B'
 state.annunciators.misl='ANNUNCIATOR_STATE_MINOR_ON'
 assert.equal(next(12000),undefined)
 state.annunciators.misl='ANNUNCIATOR_STATE_OFF';next(12061)
 state.annunciators.misl=on
 assert.deepEqual(next(12113),{key:'missile',output:'phone'})
})
test('output changes mid-alert cannot replay the alert, including the initial off state',()=>{
 for(const route of ['computer','phone','off']){
  const {state,next}=session()
  state.annunciators.misl=on
  assert.equal(next(0,{...all,missile:route})?.output,route==='off'?undefined:route)
  assert.equal(next(10,all),undefined)
  assert.equal(next(5000,{...all,missile:'computer'}),undefined)
 }
})
test('ejection wins a simultaneous alert, uses hysteresis and preempts a missile',()=>{
 const {state,next}=session()
 Object.assign(state.annunciators,{misl:on,wpn:on,prox:on});state.health=.09
 assert.deepEqual(next(10),{key:'eject',output:'computer'})
 for(const [i,v]of [.112,.10,.0999,.082,.03].entries()){state.health=v;assert.equal(next(1400*i+20),undefined)}
 state.health=.16;state.annunciators={};next(6300);
 state.annunciators.misl=on;assert.equal(next(6400).key,'missile')
 state.health=.04;assert.equal(next(6450).key,'eject')
})
test('terrain advisory requires continuous valid descent, airborne, positive height and altitude source',()=>{
 const {state,next}=session(),f=state.flight,i=f.instruments
 Object.assign(i,{radarAltitude:81,verticalSpeedIndicator:-15})
 next(0);assert.equal(next(450),undefined)
 i.altitude=123;f.state.isLanded=true;next(490);assert.equal(next(650),undefined)
 f.state.isLanded=false;i.radarAltitude=0;next(700);assert.equal(next(900),undefined)
 i.radarAltitude=40;i.verticalSpeedIndicator=-4;next(999);assert.equal(next(1250),undefined)
 const routes={...all,pull:"off"};i.verticalSpeedIndicator=-12;next(1300,routes);assert.equal(next(1419,routes),undefined)
 assert.equal(next(1420,routes).key,'terrain')
 i.radarAltitude=146;next(1480);i.radarAltitude=25;assert.equal(next(1600),undefined)
})
test('proximity, serious faults only, no warning on foot or at the menu',()=>{
 const {state,next,x,raw}=session()
 state.annunciators.wpn='ANNUNCIATOR_STATE_MINOR_ON';assert.equal(next(0),undefined)
 state.annunciators.prox=on;assert.equal(next(300,{...all,traffic:'off'}).key,'proximity')
 state.annunciators={cool:on};assert.equal(next(2000,{system:'computer'}).key,'system')
 state.health=0;x.locomotion='ACTOR_LOCOMOTION_STATE_ON_FOOT';assert.equal(next(4000),undefined)
 x.locomotion='ACTOR_LOCOMOTION_STATE_SEATED';raw.game.menuOpen=true;assert.equal(next(6000),undefined)
 raw.game.menuOpen=false;raw.game.state='GAME_STATE_LOADING';assert.equal(next(7000),undefined)
})
test('title B and C waveform lengths keep pace with both entrance speeds',()=>{
 for(const stem of ['cinematic','cinematic-classic','tactical'])for(const speed of ['short','long']){
  const w=require('fs').readFileSync(require('path').join(__dirname,'../src',stem+'-04-'+speed+'.wav'))
  assert.equal(w.toString('ascii',0,4),'RIFF')
  assert.equal(w.readUInt32LE(24),48000);assert.equal(w.readUInt16LE(22),1)
  const offset=w.indexOf('data')+8
  assert.equal((w.length-offset)/96000,speed==='short'?(stem==='tactical'?1.84:2.53):3.34)
 }
})
test('loop lease is renewed by fresh warning frames, stopped on loss, and never renewed by replay',()=>{
 const result=[],d=policy.driver(p=>result.push(p))
 const v={className:'RSI_Polaris',health:.92,annunciators:{misl:on}}
 const tick=(t,id,extra={})=>d.tick({header:{sequence:String(id)},vehicle:{state:v},game:{state:'GAME_STATE_IN_GAME',...extra}},all,t)
 tick(1,1);tick(230,2);tick(450,2);assert.equal(result.length,1)
 tick(451,3);tick(815,4)
 assert.deepEqual(result.map(r=>[r.live,r.id]),[['keep',1],['keep',1],['keep',1]])
 v.annunciators.misl='OFF';tick(821,5);assert.equal(result.at(-1).live,'stop')
 v.annunciators.misl=on;tick(3422,6);assert.equal(result.at(-1).id,2)
 tick(3490,7,{menuOpen:true});assert.equal(result.at(-1).live,'stop')
 tick(3790,8);d.clear();assert.equal(result.at(-1).live,'stop')
})
test('hull warning cuts off a live missile recording without delayed resumption',()=>{
 const cues=[],d=policy.driver(c=>cues.push(c))
 const state={className:'ORIG_400i',health:.72,annunciators:{misl:on}}
 const tick=n=>d.tick({vehicle:{state},header:{sequence:n}},all,n*345)
 tick(1);state.health=.09;tick(2);tick(3);state.health=.14;tick(4)
 assert.deepEqual(cues.map(a=>[a.key,a.live]),[['missile','keep'],['missile','stop'],['eject','keep'],['ejectVoice',undefined],['eject','keep'],['eject','keep']])
 assert.equal(cues.at(-1).variant,'civil')
 assert.equal(policy.variant({className:'ORIG_325a'}),'combat')
 assert.equal(policy.variant({className:'ORIG_350r'}),'combat')
})

test('title and panel expose identical warning names and keep old preferences',()=>{
 const tones=require('../../MERIDIAN-1.2/app/src/renderer/v5/alert-tone.js')
 assert.deepEqual(tones.keys,policy.order)
 const old=policy.sanitize({system:'phone',eject:'computer'})
 assert.equal(old.shieldAlarm,'phone')
 assert.equal(old.traffic,'off')
 assert.equal(policy.sanitize({...old,shieldAlarm:'off'}).shieldAlarm,'off')
 assert.ok(tones.audio('atcCall','triple').length>tones.audio('atcCall','double').length)
 assert.ok(tones.audio('atcCall','double').length>tones.audio('atcCall','short').length)
})
test('size aware cabin audition and migration never invent a received clearance',()=>{
 const {shipProfile}=require('../../MERIDIAN-1.2/app/src/telemetry/ship-profile.cjs')
 for(const [name,tier] of [['600i Touring','double'],['600i Explorer','double'],['890 Jump','triple'],['Arrow','short']]){
  assert.equal(policy.chimeSize(shipProfile({name})),tier,name)
 }
 assert.equal(policy.chimeSize(),'unknown')
 const {state,next}=session()
 state.annunciators={wpn:on,pwr:on};state.health=.2
 assert.equal(next(100,{fire:'computer',atcCall:'computer'}),undefined)
})
test('independent severe-fault routes remain disabled when explicitly turned off',()=>{
 const {state,next}=session()
 state.annunciators={pwr:on}
 assert.equal(next(0,{...all,powerAlarm:'off'}),undefined)
 state.annunciators={wpn:on}
 assert.deepEqual(next(890,{...all,weaponAlarm:'phone'}),{key:'weaponAlarm',output:'phone'})
 state.annunciators={prox:on}
 assert.equal(next(2700).key,'traffic')
})
test('rate, altitude and short time to ground use held samples only',()=>{
 const {state,next}=session(),i=state.flight.instruments
 Object.assign(i,{radarAltitude:3000,altitude:3870,verticalSpeedIndicator:-29})
 next(0);assert.equal(next(179),undefined)
 assert.equal(next(180).key,'sink')
 i.radarAltitude=105;next(890);assert.equal(next(1040).key,'terrain')
 i.radarAltitude=48;assert.equal(next(1190).key,'pull');assert.equal(next(1340),undefined)
 i.radarAltitude=0;next(2100);assert.equal(next(2300),undefined)
})
function probe(){
 const out=[],driver=policy.driver(c=>out.push(c)),{state,raw}=session()
 let seq=0
 const tick=(time,settings=all,id=++seq)=>{raw.header.sequence=id;driver.tick(raw,settings,time)}
 return {state,raw,tick,out,driver}
}
test('vehicle controls stay quiet on startup, motion, replay, unsupported fields and ship swap',()=>{
 const {state,tick,out}=probe(),k=state.flight.state
 const gear='VEHICLE_COMPONENT_DEPLOYMENT_STATE_'
 k.gear=gear+'DEPLOYED';state.doors={openState:'DOOR_OPEN_STATE_CLOSED'}
 tick(0);k.gear=gear+'RETRACTING';tick(400)
 k.gear=gear+'RETRACTED';tick(450,all,2)
 assert.equal(out.length,0)
 tick(600);tick(850)
 state.doors.openState='DOOR_OPEN_STATE_OPENED';tick(1180)
 state.doors.openState='DOOR_OPEN_STATE_CLOSED';tick(2260)
 state.className='CRUS_A2';state.doors.openState='DOOR_OPEN_STATE_OPENED';tick(2940)
 state.flight.settings={ifcsCoupled:{enabled:false,active:false}};tick(3390)
 state.flight.settings.ifcsCoupled={enabled:true,active:true};tick(3450)
 assert.deepEqual(out.map(x=>x.key),['gearUp','doorOpen','doorShut'])
})
test('disconnect ends before three ticks, missed frames never queue, interrupted jump stops',()=>{
 const {state,tick,out}=probe()
 state.className='ORIG_600i_Touring'
 const q=state.quantumTravel={state:'QUANTUM_TRAVEL_STATE_TRAVELING'}
 const at=(eta,t)=>{q.etaSeconds=eta;tick(t)}
 at(7.02,10);at(6.72,340);at(6.43,620);at(6.2,832)
 at(3.03,4000);at(2.95,4090);at(2,5000);at(.98,6020);at(1.1,6120)
 assert.equal(out[0].variant,'civil')
 assert.deepEqual(out.map(x=>x.live||x.step),['keep','keep','stop',0,1,2])
 q.state='OFF';tick(6250);q.state='QUANTUM_TRAVEL_STATE_TRAVELING';at(6.63,8420)
 q.state='OFF';tick(8790)
 assert.equal(out.at(-1).live,'stop')
 q.state='QUANTUM_TRAVEL_STATE_TRAVELING';at(1.93,10020);at(2.95,10030)
 assert.deepEqual(out.filter(x=>x.key==='qtTicks').map(x=>x.step),[0,1,2,1])
})

test('predictive pull is issued ten to twenty seconds out at 5, 10 and 30 Hz',()=>{
 for(const rate of [5,10,30])for(const drop of [12,20,29,60,100,200,350]){
  const {state,next}=session(),i=state.flight.instruments,at=[]
  Object.assign(i,{verticalSpeedIndicator:-drop,altitude:5000})
  for(let n=0;n<rate*24;n++){
   const eta=24-n/rate;i.radarAltitude=drop*eta
   if(next(n*1000/rate)?.key==='pull')at.push(eta)
  }
  assert.equal(at.length,1);assert.ok(at[0]>=10&&at[0]<=20,String([rate,drop,at]))
 }
})
test('urgent pull cuts through a missile, no alert in quantum, no forward guess',()=>{
 const {state,tick,out}=probe(),i=state.flight.instruments
 Object.assign(i,{speed:1300,verticalSpeedIndicator:0,radarAltitude:100,altitude:123})
 tick(0);tick(200);assert.equal(out.length,0)
 i.verticalSpeedIndicator=-80;state.quantumTravel={state:'QUANTUM_TRAVEL_STATE_TRAVELING'}
 tick(400);tick(600);assert.equal(out.length,0)
 state.annunciators.misl=on;tick(650);delete state.quantumTravel;tick(710)
 assert.deepEqual(out.map(x=>[x.key,x.live]),[['missile','keep'],['missile','stop'],['pull',undefined]])
})
test('custom critical sound requires a continuous valid crossing, not reconnect or spawn',()=>{
 const {state,next}=session(),only={mamba:'phone'}
 for(const [time,value] of [[0,0],[100,.7],[200,undefined],[300,0],[400,.6],[2100,.005],[2300,.3]]){
  state.health=value;assert.equal(next(time,only),undefined)
 }
 state.health=.009;assert.deepEqual(next(2420,only),{key:'mamba',output:'phone'})
 state.health=0;assert.equal(next(2560,only),undefined)
})

test('tourism PA plays once after 30 continuous seconds and never masks warnings or greets a nickname',()=>{
 for(const [ship,tour] of [['ORIG_400i',true],['ORIG_600i',true],['ORIG_890Jump',true],['RSI_Constellation_Phoenix',true],['CRUS_Spirit_E1',true],['DRAK_Ironclad_Assault',false],['RSI_Polaris',false],['ORIG_325a',false]]){
  const q=policy.boarding(),{raw,state,x}=session()
  Object.assign(x,{crewRole:'ACTOR_CREW_ROLE_PILOT',seatName:'Pilot',nickname:'not transmitted'})
  state.className=ship;state.power={powerplants:true,engines:false}
  let got=[]
  for(let i=0;i<=62;i++){
   const cue=q.check(state,raw,all,i*1000,false)
   if(cue)got.push([i,cue.key])
  }
  assert.deepEqual(got,[[3,'welcomePilot'],...(tour?[[30,'cabinPA']]:[])],ship)
  x.locomotion='ACTOR_LOCOMOTION_STATE_ON_FOOT'
  q.check(state,raw,all,64000,false)
  x.locomotion='ACTOR_LOCOMOTION_STATE_SEATED'
  for(let i=65;i<=97;i++)assert.equal(q.check(state,raw,all,i*1000,true),undefined)
 }
})
test('ship roles require real seated hints',()=>{
 const {raw,state,x}=session()
 state.className='RSI_Polaris'
 for(const [r,title,sound] of [['GUNNER','turret 2','Gunner'],['CREW','Captain','Captain'],['CREW','Engineering','Engineer'],['CREW','Torpedo operator','Torpedo'],['CREW','Passenger',null]]){
  const b=policy.boarding()
  Object.assign(x,{crewRole:'ACTOR_CREW_ROLE_'+r,seatName:title})
  state.power={powerplants:true,engines:false}
  for(const ms of [0,800,1600,2400,2999])assert.equal(b.check(state,raw,all,ms,false),undefined)
  assert.deepEqual(b.check(state,raw,all,3000,false),sound?{key:'welcome'+sound,output:'computer'}:undefined)
 }
})

test('OFF never means a fault. Explicit game warnings and a separate power state are preserved',()=>{
 const e=require('../../MERIDIAN-1.2/app/src/renderer/v5/engineering.js')
 const {next,state}=session()
 for(const lamps of [{shld:'OFF',wpn:'OFF'},{shld:'NOMINAL',wpn:'NOMINAL'},{}]){
  const context={lamps,power:{weapon:true,main:true,engine:false,shield:false,shieldGen:true,emitters:false}}
  const rows=e.inspect({context})
  assert.deepEqual(rows.filter(r=>r.flag).map(r=>r.id),['engine'])
 }
 state.annunciators={wpn:'ANNUNCIATOR_STATE_OFF',shld:'ANNUNCIATOR_STATE_OFF'}
 assert.equal(next(10),undefined)
 const rows=e.inspect({context:{lamps:{shld:'MAJOR_FLASHING'},power:{shield:true}}})
 assert.ok(rows.find(r=>r.id==='shield'&&r.flag&&r.level===3&&r.flashing))
 state.annunciators.shld=on;assert.equal(next(500).key,'shieldAlarm')
})
