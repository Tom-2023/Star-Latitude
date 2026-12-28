'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const v5='../app/src/renderer/v5/'
const fire=require(v5+'fire-control.js')
const {gauges}=require('../app/src/mobile-model.cjs')
const alerts=require(v5+'alert-tone.js')
test('only explicit gunner/turret indicators identify the station, no pilot inference from weapon controls',()=>{
 const seated=more=>fire.active({context:{motion:'SEATED',...more}})
 assert.equal(seated({role:'PILOT',op:'GUNNERY',turret:true}),false)
 assert.equal(seated({role:'CREW',op:'GUNNERY'}),false)
 assert.equal(seated({role:'GUNNER'}),true)
 assert.equal(seated({role:'CREW',turret:true}),true)
 assert.equal(seated({role:'CREW',op:'TURRET'}),true)
 for(const motion of ['ON_FOOT','EVA'])assert.equal(seated({motion,role:'GUNNER',op:'TURRET'}),false)
 assert.equal(fire.active({context:{role:'GUNNER'},flags:{onFoot:true}}),false)
})
test('station name and actual weapon name cross the phone allowlist only in gunner mode',()=>{
 const frame=gauges()
 const m={context:{motion:'SEATED',role:'PILOT',seatName:'Upper'},weapons:{available:true,list:[{name:'a'.repeat(284),preset:true,powered:false,ready:false,privateValue:123}]}}
 let p=frame(m)
 assert.ok(!('seatName'in p.context));assert.ok(!('name'in p.weapons.list[0]))
 m.context.role='GUNNER';p=frame(m)
 assert.equal(p.context.seatName,'Upper');assert.equal(p.weapons.list[0].name.length,180)
 assert.deepEqual(Object.keys(p.weapons.list[0]).sort(),['name','powered','preset','ready'])
 for(const raw of ['Upper Captain Alice','Upper left','Unknown','Lower 1567','Upper_Private']) {
  m.context.seatName=raw;assert.ok(!('seatName'in frame(m).context),raw)
 }
 m.context.seatName='Lower';assert.equal(frame(m).context.seatName,'Lower')
 m.context.motion='ON_FOOT';assert.ok(!('seatName'in frame(m).context))
})
test('catalogue lookup is exact and ambiguous labels or unknown weapons do not return a spec',()=>{
 const a={name:'CF-227 Badger Repeater'},b={name:'CF 227 Badger Laser Repeater'}
 const find=fire.lookup({'badger-a':a})
 assert.equal(find('CF-227 Badger Laser Repeater'),a)
 assert.equal(find('Badger'),null);assert.equal(find(''),null)
 assert.equal(fire.lookup({a,b})('CF-227 Badger Repeater'),null)
})
test('warning recordings stay bounded, finite, distinct and silent at their ends',()=>{
 const lengths=new Set(),originals=new Set(),legacy=['terrain','eject','missile','system','proximity']
 // Narration, the selectable GPWS call and imports arrive in the authenticated sound packet.
 // test-flight-alert-phone.cjs also checks the actual decoded mobile samples.
 // The renderer has no standalone (and potentially fabricated) fallback.
 const external=new Set(['gearCheck','mamba','ejectVoice','cabinPA','welcomePilot','welcomeCaptain','welcomeGunner','welcomeEngineer','welcomeTorpedo','easonAck'])
 const embedded=alerts.keys.filter(k=>!external.has(k))
 for(const k of alerts.keys.filter(k=>external.has(k))){
  assert.equal(alerts.audio(k),null,k);assert.equal(alerts.audio(k,'civil'),null,k)
 }
 for(const k of embedded){
  const a=alerts.audio(k);assert.ok(a instanceof Float32Array)
  assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<.6))
  assert.ok(Math.abs(a[0])<.001);assert.ok(Math.abs(a.at(-1))<.001)
  assert.ok(a.some(v=>v>(k==='lock'?.02:.05)),k);lengths.add(a.length)
  if(legacy.includes(k))originals.add(a.length)
  if(['gearUp','gearDown','doorOpen','doorShut','lock','unlock'].includes(k))assert.ok(a.slice(-1600).every(v=>v===0),k)
 }
 assert.equal(originals.size,5);assert.ok(lengths.size>=20);assert.equal(alerts.audio('unknown'),null)
 for(const k of embedded){
  const a=alerts.audio(k,'civil')
  assert.ok(a.length>2500&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<.55))
  if(legacy.includes(k))assert.equal(a.length===alerts.audio(k).length,k==='missile')
 }
})
test('camera varies depth, projected scale and azimuth together',()=>{
 const code=require('node:fs').readFileSync(require.resolve(v5+'system-space.js'),'utf8')
 const {project}=require('node:vm').runInNewContext(code+';SystemSpace')
 const cam={cos:1,sin:0,sp:.6,cp:.8,scale:1,x:500,y:240,eye:400}
 const near=project([70,-100,0],cam),far=project([70,100,0],cam)
 assert.ok(near.k>far.k&&near.x>far.x&&near.depth<far.depth)
 assert.notEqual(project([70,100,-20],cam).y,far.y)
 const turned=project([70,100,0],{...cam,cos:0,sin:1})
 assert.ok(turned.x<500);assert.notEqual(turned.depth,far.depth)
})
test('engineering terminal requires actor evidence, never a room, contract or fault',()=>{
 const crew=require(v5+'crew-station.js')
 const send=gauges()
 const context={game:'IN_GAME',motion:'ON_FOOT',role:'UNSPECIFIED'}
 const m={flags:{onFoot:true},context,location:{hierarchy:['Engineering Screen']},contract:{title:'Engineering panel'}}
 for(const seatName of [undefined,'Engineering Room','Engineering Room Door','引擎舱','Engine Room','Engineering console passenger']){
  context.seatName=seatName
  assert.equal(crew.terminal(context),false)
  assert.equal(crew.terminal(send(m).context),false)
 }
 for(const seatName of ['SoftLock_EngineeringScreen_Drak','引擎舱控制面板','Engineering Terminal']){
  context.seatName=seatName
  const result=send(m)
  assert.equal(crew.terminal(context),true)
  assert.equal(crew.terminal(result.context),true)
  assert.equal(result.context.seatName,undefined)
  assert.equal(crew.role(result),'')
 }
 for(const x of [{role:'PILOT'},{turret:true},{motion:'EVA'}])
  assert.equal(crew.terminal({...context,...x}),false)
 const seated={flags:{hasVehicle:true},ship:{name:'Drake Ironclad'},context:{...context,motion:'SEATED'}}
 assert.equal(crew.role(seated),'engineer')
 assert.equal(crew.role(send(seated)),'engineer')
})
