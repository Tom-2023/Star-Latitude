'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),os=require('node:os'),fs=require('node:fs')
const policy=require('../src/alert-policy.cjs')
const rules=require('../src/alert-rules.cjs')
const {open}=require('../src/alert-clips.cjs')
const proto=require('@grpc/proto-loader').loadSync('sc/game/telemetry/v1/api.proto',{
 keepCase:false,longs:String,enums:String,defaults:true,oneofs:true,includeDirs:[path.join(__dirname,'../sdk')]
})['sc.game.telemetry.v1.TelemetryStreamResponse']
const G='VEHICLE_COMPONENT_DEPLOYMENT_STATE_',RED='ANNUNCIATOR_STATE_MAJOR_ON'
const fresh=t=>{
 const root=fs.realpathSync(os.tmpdir()),dir=fs.mkdtempSync(path.join(root,'sl-alert-rules-'))
 t.after(()=>{if(path.dirname(fs.realpathSync(dir))===root&&path.basename(dir).startsWith('sl-alert-rules-'))fs.rmSync(dir,{recursive:true,force:true})})
 return dir
}
function simulation(only,overrides={},throughProto=false){
 const chosen=Array.isArray(only)?Object.fromEntries(only.map(k=>[k,'computer'])):only
 const routes={...policy.blank(),...chosen}
 const config={...rules.defaults}
 for(const [key,value] of Object.entries(overrides))config[key]={...config[key],...value}
 const frame={state:{gear:G+'RETRACTED',isLanded:false},instruments:{radarAltitude:95,altitude:400,speed:70,verticalSpeedIndicator:-4}}
 const hull={className:'RSI_Polaris',type:'VEHICLE_TYPE_SPACESHIP',power:{powerplants:true,sensors:true},health:.86,annunciators:{},flight:frame}
 const raw={actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}},header:{},game:{state:'GAME_STATE_IN_GAME'},vehicle:{state:hull}}
 const cues=[]
 let seq=0,now=0
 const driver=policy.driver(cue=>cues.push({...cue,time:now}),{rules:()=>config})
 const tick=(ms,id=++seq)=>{
  raw.header.sequence=String(id);now=ms
  driver.tick(throughProto?proto.deserialize(proto.serialize(raw)):raw,routes,ms)
 }
 const run=(start,until,step=100)=>{for(let t=start;t<=until;t+=step)tick(t)}
 return {config,routes,raw,hull,state:frame.state,inst:frame.instruments,cues,tick,run,keys:()=>cues.map(x=>x.key)}
}

test('numeric settings persist independently, reject bad units and do not erase imported audio',t=>{
 const dir=fresh(t),a=open(dir)
 const pcm=Buffer.alloc(320000,5).toString('base64')
 assert.ok(a.change('gearCheck','clip',pcm))
 const rule={height:230,descent:3.3,speed:90,direction:'max',mode:'repeat',interval:4}
 assert.ok(a.change('gearCheck','rule',rule))
 assert.ok(a.change('gearCheck','level',88))
 for(const bad of [{height:0},{speed:Infinity},{speed:'70'},{speed:-1},{descent:NaN},{descent:0},{descent:3.22},{mode:'flashing'},{interval:1},{interval:61},{interval:4.5},{direction:'any'},{other:1}]){
  assert.equal(a.change('gearCheck','rule',{...rule,...bad}),false)
 }
 for(const value of [null,false,[],{},''])assert.equal(a.change('pull','rule',value),false)
 for(const key of ['gearDown','__proto__','powerAlarm','../gearUp'])assert.equal(a.change(key,'rule',rule),false)
 const b=open(dir)
 assert.deepEqual(b.list().gearCheck.rule,rule)
 assert.equal(b.list().gearCheck.level,88)
 assert.equal(b.triggerRules().gearCheck.clipMs,10000)
 assert.ok(b.change('gearCheck','voice','too-low-gear'))
 assert.notEqual(b.playback('gearCheck'),pcm)
 assert.equal(b.clip('gearCheck'),pcm)
 assert.ok(b.change('gearCheck','rule',rules.defaults.gearCheck))
 assert.equal(b.clip('gearCheck'),pcm)
 assert.deepEqual(b.list().gearCheck.rule,rules.defaults.gearCheck)
 assert.equal(b.list().gearCheck.level,88)
})
test('legacy imports survive an upgrade and old group settings remain in effect',t=>{
 const dir=fresh(t),pcm=Buffer.alloc(6400,17).toString('base64')
 fs.mkdirSync(path.join(dir,'AlertClips'))
 fs.writeFileSync(path.join(dir,'AlertClips','gearUp.json'),JSON.stringify({level:66,pcm}))
 fs.writeFileSync(path.join(dir,'AlertClips','terrain.json'),JSON.stringify({level:50,pcm:null,rule:{height:-3}}))
 const b=open(dir)
 assert.equal(b.playback('gearUp'),pcm)
 assert.equal(b.list().gearUp.voice,'custom')
 assert.equal(b.list().gearUp.level,66)
 assert.deepEqual(b.triggerRules().terrain,rules.defaults.terrain)
 assert.equal(b.list().radarAlarm.voice,'group')
 assert.ok(b.change('system','voice','warning'))
 assert.equal(b.playback('radarAlarm'),b.playback('system'))
})
test('voice selectors resolve all approved clips, including distinct male and female audio',t=>{
 const a=open(fresh(t)),unique=new Set()
 for(const [k,ids] of Object.entries({gearCheck:['too-low-gear','fbw-too-low-gear','777-too-low-gear','gear-check','gear-check-male'],radarAlarm:['radar-lock','radar-lock-male'],gearUp:['gear-up','gear-up-male'],gearDown:['gear-down','gear-down-male']})){
  for(const id of ids){
   assert.ok(a.change(k,'voice',id));const b=Buffer.from(a.playback(k),'base64')
   assert.ok(b.length>16000&&b.length<72000&&b.length%2===0)
   let peak=0
   for(let i=0;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i)))
   assert.ok(peak>2000&&peak<30000)
   assert.equal(b.readInt16LE(0),0);assert.equal(b.readInt16LE(b.length-2),0)
   assert.equal(b.equals(fs.readFileSync(path.join(__dirname,'../src/voices',id+'.wav')).subarray(44)),true)
   unique.add(a.playback(k))
  }
 }
 assert.equal(unique.size,11)
 assert.ok(a.change('gearUp','voice','original'));assert.equal(a.playback('gearUp'),null)
 assert.equal(a.change('gearDown','voice','gear-up'),false)
 assert.equal(a.change('radarAlarm','voice','gear-down'),false)
})
test('once is one confirmed approach, not an initial gear-up call or a transient dip',()=>{
 const a=simulation({gearCheck:'phone'},{},true)
 a.inst.radarAltitude=155;a.run(0,1000)
 a.inst.radarAltitude=150;a.inst.verticalSpeedIndicator=-2;a.tick(1100);a.tick(1320)
 assert.equal(a.cues.length,0)
 a.tick(1340);a.run(1400,8000)
 a.tick(10400);a.run(10500,12100)
 assert.deepEqual(a.cues.map(c=>[c.time,c.output]),[[1340,'phone']])
 a.inst.verticalSpeedIndicator=3;a.run(12200,14000)
 a.inst.verticalSpeedIndicator=-3;a.run(14100,16000)
 assert.equal(a.cues.length,2)
})
test('repeating is fresh-frame-only and stops at deployment, landing, jump, level flight or lost data',()=>{
 for(const mutate of [x=>x.state.gear=G+'DEPLOYING',x=>x.state.gear=G+'DEPLOYED',x=>x.state.gear=G+'RETRACTING',x=>delete x.state.gear,x=>x.state.isLanded=true,x=>x.inst.verticalSpeedIndicator=0,x=>x.inst.verticalSpeedIndicator=2,x=>x.inst.radarAltitude=151,x=>x.inst.radarAltitude=0,x=>delete x.inst.altitude,x=>x.hull.quantumTravel={state:'QUANTUM_TRAVEL_STATE_TRAVELING'},x=>x.raw.game.menuOpen=true,x=>x.raw.actor.state.locomotion='ACTOR_LOCOMOTION_STATE_ON_FOOT',x=>delete x.raw.vehicle,x=>x.routes.gearCheck='off']){
  const a=simulation(['gearCheck'],{gearCheck:{mode:'repeat',interval:2}})
  a.run(0,4400)
  assert.deepEqual(a.cues.map(x=>x.time),[300,2300,4300])
  a.tick(7600,20);assert.equal(a.cues.length,3)
  mutate(a);a.run(7800,13400)
  assert.equal(a.cues.length,3,String(mutate))
 }
})
test('a long imported warning is never cut off by the same repeat',()=>{
 const a=simulation(['gearCheck'],{gearCheck:{mode:'repeat',interval:2,clipMs:10000}})
 a.run(0,20800)
 assert.deepEqual(a.cues.map(x=>x.time),[300,10600])
})
test('one-shot completion reports only final states even after a fast response to GPWS',()=>{
 const a=simulation(['gearUp','gearDown','gearCheck'],{},true)
 a.run(0,400);a.state.gear=G+'DEPLOYING';a.run(500,700)
 a.state.gear=G+'DEPLOYED';a.run(800,3500);a.inst.radarAltitude=500
 a.state.gear=G+'RETRACTING';a.run(3600,3800)
 a.state.gear=G+'RETRACTED';a.run(3900,6200)
 assert.deepEqual(a.keys(),['gearCheck','gearDown','gearUp'])
})
test('RADR uses only the major lamp, supports once or repeat, no MISL or missile mode inference',()=>{
 for(const mode of ['once','repeat']){
  const a=simulation({radarAlarm:'phone'},{radarAlarm:{mode,interval:3,spoken:true}},true)
  a.raw.actor.state.operatorMode='ACTOR_OPERATOR_MODE_MISSILE'
  a.hull.annunciators.misl=RED
  for(const light of ['UNSPECIFIED','NOMINAL','OFF','MINOR_ON','MINOR_FLASHING']){
   a.hull.annunciators.radr='ANNUNCIATOR_STATE_'+light;a.tick(a.cues.length+10)
  }
  a.hull.annunciators.radr=RED;a.hull.power.sensors=false;a.run(100,500)
  a.hull.power.sensors=true;a.hull.power.powerplants=false;a.run(600,1100)
  assert.equal(a.cues.length,0)
  a.hull.power.powerplants=true;a.run(1200,3000)
  a.hull.annunciators.radr='ANNUNCIATOR_STATE_MAJOR_FLASHING';a.run(3100,8000)
  assert.deepEqual(a.cues.map(c=>c.time),mode==='once'?[1200]:[1200,4200,7200])
  a.hull.annunciators.radr='ANNUNCIATOR_STATE_NOMINAL';a.run(8100,16000)
  a.hull.annunciators.radr=RED;a.tick(16100)
  assert.equal(a.cues.at(-1).time,16100)
  assert.ok(a.cues.every(x=>x.output==='phone'&&x.key==='radarAlarm'))
 }
})
test('height, descent and min/max speed gates combine on all four rows at matching boundaries',()=>{
 for(const key of ['terrain','sink','pull','gearCheck'])for(const direction of ['min','max']){
  const changes={speed:83.2,direction,descent:7.2,...(key==='pull'?{ceiling:110,lead:16}:{height:110})}
  const a=simulation([key],{[key]:changes},true)
  Object.assign(a.inst,{radarAltitude:110,verticalSpeedIndicator:-7.2,speed:direction==='min'?82:84})
  a.run(0,600);a.inst.speed=0;a.run(700,1200)
  a.inst.speed=83.2;a.inst.radarAltitude=111;a.run(1300,2200)
  a.inst.radarAltitude=110;a.inst.verticalSpeedIndicator=-7.1;a.run(2300,3000)
  assert.equal(a.cues.length,0,key+direction)
  if(key==='terrain')a.inst.radarAltitude=109.9
  a.inst.verticalSpeedIndicator=-7.2;a.run(3100,3800)
  assert.deepEqual(a.keys(),[key],key+direction)
 }
})
test('fixed pull-up horizon is a prediction, disabled additional gates retain original behavior',()=>{
 const a=simulation(['pull'],{pull:{lead:17}})
 Object.assign(a.inst,{radarAltitude:341,verticalSpeedIndicator:-20})
 a.run(0,600);a.inst.radarAltitude=340;a.tick(700);a.tick(859)
 assert.equal(a.cues.length,0)
 a.tick(860);assert.deepEqual(a.keys(),['pull'])
})
test('missile, ejection and last-second pull stay above reminders',()=>{
 const a=simulation(['pull','missile','radarAlarm','gearCheck'],{radarAlarm:{mode:'repeat',interval:2,spoken:true},gearCheck:{mode:'repeat',interval:2}})
 a.hull.annunciators.radr=RED;a.hull.annunciators.misl=RED;a.run(0,4200)
 assert.ok(a.keys().every(k=>k==='missile'))
 a.hull.annunciators.misl='';a.inst.radarAltitude=28;a.inst.verticalSpeedIndicator=-18
 a.run(4300,8200)
 assert.equal(a.keys().at(-1),'pull')
 a.hull.health=.09;a.inst.verticalSpeedIndicator=-4;a.run(8300,11200)
 assert.equal(a.keys().at(-1),'pull')
})

test('actual AGL boundaries in the game stream: low altitude below 500 m and sink at or below 5000 m',()=>{
 assert.equal(rules.defaults.terrain.height,500)
 assert.equal(rules.defaults.sink.height,5000)
 for(const [key,h,rate,play] of [
   ['sink',5000,20,true],['sink',5000.5,31,false],['sink',4500,19.9,false],
   ['terrain',500,33,false],['terrain',499.5,12,true],['terrain',300,11.9,false],
   ['terrain',0,60,false],['sink',-1,60,false]
 ]){
  const a=simulation([key],{},true)
  Object.assign(a.inst,{radarAltitude:h,altitude:9000,verticalSpeedIndicator:-rate})
  a.run(0,1100);assert.deepEqual(a.keys(),play?[key]:[],key+' '+h+' '+rate)
 }
 for(const key of ['sink','terrain'])for(const state of ['landed','travel','missing']){
  const a=simulation([key],{},true)
  Object.assign(a.inst,{radarAltitude:200,verticalSpeedIndicator:-35})
  if(state==='landed')a.state.isLanded=true
  if(state==='travel')a.hull.quantumTravel={state:'QUANTUM_TRAVEL_STATE_TRAVELING'}
  if(state==='missing')delete a.inst.radarAltitude
  a.run(0,700);assert.deepEqual(a.keys(),[],key+' '+state)
 }
})
