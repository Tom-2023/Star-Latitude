'use strict'
// Offline synthetic SDK frames. No connection to the game or any real profile.
// Set SL_SEAT_BROWSER=1 for a separate Chromium plus loopback display smoke test.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createRequire}=require('node:module')
const root=path.resolve(__dirname,'..'),src=path.join(root,'MERIDIAN-1.2/app/src')
const local=createRequire(path.join(src,'panel-session.cjs'))
const out=path.join(root,'out','qa1226','continuation','crew-seats-1227','qa')
fs.mkdirSync(out,{recursive:true})
const crew=local('./renderer/v5/crew-station.js')
const fire=local('./renderer/v5/fire-control.js')
const layouts=local('./renderer/v5/ship-layouts.js')
const tours=local('./renderer/v5/command-tour-spec.js')
const {commandMap}=local('./telemetry/commands.cjs')
const {withContext}=local('./telemetry/context.cjs')
const {buildLiveModel}=local('./telemetry/flight-model.cjs')
const {gauges}=local('./mobile-model.cjs')
const {diagnostics}=local('./diagnostics.cjs')
const {settings}=require('../star-big-title-0.3.0/src/latitude.cjs')
const policy=require('../star-big-title-0.3.0/src/alert-policy.cjs')
const defs=local('@grpc/proto-loader').loadSync('sc/game/telemetry/v1/api.proto',{
 keepCase:false,longs:String,enums:String,defaults:true,oneofs:true,includeDirs:[path.join(src,'telemetry/proto')]
})
const packet=defs['sc.game.telemetry.v1.TelemetryStreamResponse']
const mk5='RSI_Constellation_Mk5_Centaurus',iron='DRAK_Ironclad',assault='DRAK_Ironclad_Assault'
const matrix=layouts.rows.filter(r=>r.id.startsWith('constellationmk')||/^[acm]2hercules/.test(r.id))
let seq=0
function rig(ship=mk5,seatName='CoPilot',role='CREW',op='FLIGHT',opts={}){
 const state={name:opts.name||ship.replaceAll('_',' '),className:ship,type:'VEHICLE_TYPE_'+(opts.kind||'SPACESHIP'),
  power:{powerplants:opts.power!==false,engines:true,weapons:true,shieldGenerators:true,shieldEmitters:true},
  flight:{state:{gear:'VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED'},instruments:{altitude:1128,radarAltitude:1000}},
  masterMode:{mode:'VEHICLE_MASTER_MODE_SCM',spooled:true},health:.96,shields:{level:.8,faces:[.8,.8,.8,.8]}}
 const raw=packet.deserialize(packet.serialize({header:{sequence:String(++seq)},game:{state:'GAME_STATE_IN_GAME',menuOpen:!!opts.menu},
  vehicle:opts.none?null:{state},actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_'+(opts.motion||'SEATED'),
    crewRole:'ACTOR_CREW_ROLE_'+role,seatName,operatorMode:'ACTOR_OPERATOR_MODE_'+op}}}))
 const m=withContext(buildLiveModel(raw),raw)
 return {raw,m,phone:gauges()(m)}
}
const describe=(ship,seat,role,op)=>[ship,seat,role,op].join(' ')
function check(expected,...args){
 const r=rig(...args)
 for(const model of [r.m,r.phone]){
  assert.equal(crew.role(model),expected,describe(...args)+' → '+JSON.stringify(model.context))
  assert.equal(model.context.role,args[2]||'CREW')
 }
 return r
}
function heard({raw},unsafe=false,muted=false){
 const greet=policy.boarding(),p=policy.factory(),events=[]
 if(muted)p.welcomeCaptain=false
 for(const t of [0,990,1960,2999,3000,4000,5100]){
  const event=greet.check(raw.vehicle.state,raw,p,t,unsafe)
  if(event)events.push([t,event.key])
 }
 return events
}
test('SDK → display → private phone projection: seven Constellations and Hercules A/C/M2 incl. editions',()=>{
 assert.equal(matrix.filter(r=>r.id.startsWith('constellationmk')).length,7)
 assert.ok(['a2hercules','c2hercules','m2hercules'].every(id=>matrix.some(r=>r.id===id)))
 for(const row of matrix){
  for(const label of ['CoPilot','Co-Pilot','Co-Pilot 2','co_pilot','COPILOT','Co Pilot','coPilotSeat','CoPilotRight','副驾驶席','副驾','port_NameSeatCoPilot','hardpoint_seat_copilot_right']){
   const {m,phone}=check('captain',row.classes[0],label,'CREW','FLIGHT',{name:row.name})
   assert.equal(phone.context.specialist,'captain')
   assert.equal(phone.context.seatName,undefined)
   assert.equal(phone.context.role,'CREW')
   assert.ok(m.flags.hasVehicle)
  }
 }
 check('captain',mk5,'RSI_Constellation_Mk5_CoPilot_SeatDashboard','UNSPECIFIED','INACTIVE')
 check('captain',mk5,'RSI_Constellation_GS_Copilot_Left_SCItem_SeatDashboard')
 check('captain','CRUS_Starlifter_C2','CRUS_Starlifter_SCItem_Seat_CoPilot','PILOT')
 check('captain','GAMA_Railen','Co-Pilot')
 check('captain','RSI_Perseus','Co-Pilot')
 check('captain','ORIG_400i','ORIG_400i_Seat_Bridge_Right')
})
test('An independent captain chair takes priority over a copilot, cabins and accessories do not count',()=>{
 for(const ship of ['RSI_Polaris','RSI_Galaxy','RSI_Galaxy_TEMP_Cargo','RSI_Galaxy_TEMP_Medical','AEGS_Idris_M','AEGS_Idris_P','AEGS_Javelin','MISC_Hull_C','MISC_Starfarer','MISC_Starfarer_Gemini']){
  check('',ship,'Co-Pilot')
  check('captain',ship,'hardpoint_seat_captain')
 }
 check('captain','AEGS_Hammerhead_GS','Co-Pilot')
 check('captain','ORIG_400i','Co-Pilot')
 check('','ORIG_400i','ORIG_400i_SCItem_Seat_Captain')
 for(const seat of ['hardpoint_seat_captains_quarters','hardpoint_flair_copilot','Captain Chair Guest','Co-Pilot Passenger','passenger','床位','舰长室','乘客座位','副驾驶乘客','bunk','Crew Seat 1','seat_copilot_seat_access','hardpoint_SeatAccess_Captain','CoPilot Drone','CoPilot Turret','Engineering Captain','Crew','Pilot','Operations',''])check('',mk5,seat)
 check('',mk5,'Co-Pilot','CREW','FLIGHT',{motion:'ON_FOOT'})
 check('',mk5,'Co-Pilot','CREW','FLIGHT',{none:true})
 check('',mk5,'Co-Pilot','CREW','FLIGHT',{kind:'GROUND'})
 check('pilot',mk5,'','PILOT')
})
test('Ironclad front/rear/pod: no inference from mode, seat number or access ports',()=>{
 for(const hull of [iron,assault,'DRAK_Ironclad_Assault_Collector_Military']){
  for(const seat of ['DRAK_Ironclad_SCItem_SeatDashboard_Pilot','DRAK_Ironclad_SCItem_SeatDashboard_Operations','hardpoint_seat_remote_turret_left','hardpoint_seat_remote_turret_right','Deck 3 Forward Left','三楼指挥舱前排右座'])check('captain',hull,seat)
  for(const seat of ['DRAK_Ironclad_SCItem_SeatDashboard_Operations_Assault_Rear','hardpoint_seat_assault_remote_turret_left','hardpoint_seat_assault_remote_turret_right','后排炮塔','Deck 3 Rear Turret']){
   const {m}=check('gunner',hull,seat)
   assert.equal(fire.active(m),false,'UI-only gunner must not enable controls')
  }
  for(const seat of ['DRAK_Command_Module_SCItem_SeatDashboard_Pilot','DRAK_Command_Module_SCItem_SeatDashboard_CoPilot','四楼指挥模块驾驶席','Command Pod Pilot'])check('pilot',hull,seat)
  for(const seat of ['DRAK_Command_Module_SCItem_Seat_Console','DRAK_Command_Module_SCItem_Seat_Console_Turret','hardpoint_security_console','port_NameSeatCoPilot','port_NameSeatGunner','CoPilot','Pilot','Operations','Seat 1','Rear','Deck 3',''])check('',hull,seat)
  check('gunner',hull,'hardpoint_seat_remote_turret_left','CREW','TURRET')
  check('gunner',hull,'DRAK_Ironclad_SCItem_SeatDashboard_Pilot','GUNNER','FLIGHT')
  check('pilot',hull,'Pilot','PILOT')
 }
 check('pilot','DRAK_Command_Module','hardpoint_seat_copilot')
 check('','DRAK_Command_Module','DRAK_Command_Module_SCItem_Seat_Console')
 check('',mk5,'DRAK_Ironclad_SCItem_SeatDashboard_Pilot')
})
test('Specialists, real turret signal and privacy in both projections',()=>{
 check('engineer',mk5,'Engineering CoPilot')
 check('engineer',mk5,'Engineering Control Panel')
 check('torpedo','RSI_Polaris','Torpedo Console')
 check('',mk5,'Torpedo Console')
 check('gunner',mk5,'CoPilot','CREW','TURRET')
 check('gunner',mk5,'CoPilot','GUNNER','COMBAT')
 check('gunner',mk5,'Rear Gunner Seat')
 const privateSeat='PrivateNick73'
 for(const [role,op] of [['GUNNER','TURRET'],['CREW','COMBAT']]){
  for(const raw of [privateSeat,'CoPilot '+privateSeat,privateSeat+' Turret','炮塔 '+privateSeat]){
   const {phone}=rig(mk5,raw,role,op)
   assert.ok(!JSON.stringify(phone).includes(privateSeat))
  }
 }
 for(const label of ['Remote Turret 2','左舷炮塔'])assert.equal(rig(mk5,label,'GUNNER','TURRET').phone.context.seatName,label)
 const available=new Set(['v_weapon_staggered_fire_on','v_power_set_on','v_set_quantum_mode','v_toggle_landing_system','v_power_set_off'])
 for(const sample of [rig(),rig(assault,'hardpoint_seat_assault_remote_turret_left'),rig(iron,'DRAK_Command_Module_SCItem_SeatDashboard_CoPilot')]){
  for(const model of [sample.m,sample.phone])assert.deepEqual(commandMap(model,available),{})
 }
})

test('Host greeting and bilingual caption match the open panel once, only when enabled',()=>{
 for(const [frame,key] of [[rig(),'Captain'],[rig(assault,'hardpoint_seat_remote_turret_left'),'Captain'],
    [rig(assault,'hardpoint_seat_assault_remote_turret_right'),'Gunner'],[rig(mk5,'CoPilot','CREW','TURRET'),'Gunner'],
    [rig(mk5,'CoPilot','GUNNER','COMBAT'),'Gunner'],[rig(iron,'DRAK_Command_Module_SCItem_SeatDashboard_Pilot'),'Pilot'],
    [rig(iron,'Engineering Seat'),'Engineer'],[rig('RSI_Polaris','Torpedo Console'),'Torpedo']]){
  assert.deepEqual(heard(frame),[[3000,'welcome'+key]])
 }
 for(const f of [rig('RSI_Polaris'),rig(iron,'port_NameSeatCoPilot'),rig(mk5,'passenger'),rig(mk5,'Crew Seat'),rig(mk5,'CoPilot','CREW','FLIGHT',{power:false})])assert.deepEqual(heard(f),[])
 assert.deepEqual(heard(rig(),true),[])
 assert.deepEqual(heard(rig(),false,true),[])
 const role=crew.role(rig().phone)
 assert.equal(crew.welcome({mode:'seat'},role,false),'欢迎舰长登舰')
 assert.equal(crew.welcome({mode:'seat'},role,true),'Welcome aboard, Captain')
 assert.equal(crew.welcome({mode:'off'},role,false),'')
 assert.equal(crew.welcome({mode:'custom',lines:['欢迎 {席位}']},role,false),'欢迎 舰长')
})
test('Host SDK framing and local-only diagnostics retain station/view labels, never raw seat names',async()=>{
 const dir=fs.mkdtempSync(path.join(out,'diagnostics-'))
 let stamp=10000
 const log=diagnostics(dir,()=>stamp,false)
 const cases=[['CoPilot PrivateNick73','copilot','captain'],['Crew Seat PrivateNick73','other','none'],['PrivateNick73 Passenger','passenger','none'],['','none','none']]
 for(const [label] of cases){log.frame(rig(mk5,label).m);stamp+=1510}
 await log.close()
 const s=fs.readFileSync(path.join(dir,'flight-check.jsonl'),'utf8')
 assert.ok(!s.includes('PrivateNick73')&&!s.includes('"seatName"'))
 const logs=s.trim().split(/\r?\n/).map(a=>JSON.parse(a))
 for(const [name,kind,role] of cases)assert.ok(logs.some(l=>l.stationNamed===!!name&&l.stationKind===kind&&l.stationView===role),s)
})
test('Existing user preferences survive reload, both tours on desktop, off on phone by default',()=>{
 const dir=fs.mkdtempSync(path.join(out,'settings-')),load=()=>settings(dir,'zh-CN',{value:{titleStyle:'original'},patch:()=>true})
 const prefs=load()
 assert.equal(prefs.read().captainTour,true)
 assert.equal(prefs.read().phoneBriefings,false)
 assert.equal(prefs.read().pilotTour,true)
 assert.ok(prefs.change('captainTour',false))
 assert.ok(prefs.change('pilotTour',false))
 const saved=load().read()
 assert.equal(saved.captainTour,false)
 assert.equal(saved.pilotTour,false)
})
const story=fs.readFileSync(path.join(src,'renderer/v5/story-player.js'),'utf8')
function theatre(prefs={captainTour:true},unit='desktop'){
 const played=[],stopped=[]
 const doc={body:{dataset:{}},hidden:false,querySelector:()=>null,addEventListener(){}}
 let stamp=0
 const w={latitudeUnit:unit,latitudePrefs:prefs,addEventListener(){},CommandTour:{
  state:()=>({active:false}),available:ship=>!!tours.resolve(ship),
  play:o=>{played.push({t:stamp,role:o.role,id:tours.resolve(o.ship)?.id,device:o.device});return true},
  stop:r=>stopped.push(r)}}
 const boot={presenting:false}
 vm.runInNewContext(story,{CrewStation:crew,window:w,document:doc,ShipBoot:boot,performance:{now:()=>stamp}})
 return {played,stopped,w,boot,doc,tick(t,m,s={}){
  stamp=t;w.SLStories.tick(m,{role:crew.role(m),k:'rsi',still:true,...s})
 }}
}
test('Latest original tour geometry resolves on the host and remote desktop after 3 seconds, once',()=>{
 const rows=matrix.concat(layouts.rows.filter(r=>['ironclad','ironcladassault'].includes(r.id)))
 const routed=[]
 for(const row of rows){
  const label=row.id.startsWith('ironclad')?'hardpoint_seat_remote_turret_right':'CoPilot'
  const sample=rig(row.classes[0],label,'CREW','FLIGHT',{name:row.name})
  for(const m of [sample.m,sample.phone]){
   const id=tours.resolve(m.ship)?.id
   assert.ok(id,row.id)
   const v=theatre()
   v.tick(0,m);v.tick(2999,m);assert.equal(v.played.length,0)
   v.tick(3000,m);v.tick(9999,m)
   assert.deepEqual(v.played,[{t:3000,role:'captain',id,device:'desktop'}])
   v.tick(10000,rig(mk5,'Gunner Seat','GUNNER','TURRET').m)
   assert.deepEqual(v.stopped,['seat'])
   routed.push({model:row.id,id,endpoint:m===sample.m?'host':'projection'})
  }
 }
 fs.writeFileSync(path.join(out,'routes.json'),JSON.stringify(routed,null,2))
})
test('No stale, preview, non-live, silent-phone or premature playback, controls remain independent',()=>{
 const {m,phone}=rig(),pilot=rig(iron,'DRAK_Command_Module_SCItem_SeatDashboard_Pilot').m
 const run=(v,m,o)=>{for(const t of [0,2999,3000,9300])v.tick(t,m,o);return v.played.map(p=>p.role)}
 assert.deepEqual(run(theatre({}),m),[])
 assert.deepEqual(run(theatre({}),pilot),['pilot'])
 assert.deepEqual(run(theatre({pilotTour:false,captainTour:true}),pilot),[])
 assert.deepEqual(run(theatre({captainTour:true},'phone'),phone),[])
 assert.deepEqual(run(theatre({captainTour:true,phoneBriefings:false},'phone'),phone),[])
 assert.deepEqual(run(theatre({captainTour:true,phoneBriefings:true},'phone'),phone),['captain'])
 assert.deepEqual(run(theatre({captainTour:false,phoneBriefings:true},'phone'),phone),[])
 assert.deepEqual(run(theatre({captainTour:true,phoneBriefings:true},'phone'),{...phone,source:'replay'}),[])
 assert.deepEqual(run(theatre({phoneBriefings:true},'phone'),pilot),['pilot'])
 assert.deepEqual(run(theatre({phoneBriefings:true,pilotTour:false},'phone'),pilot),[])
 const opt=theatre({captainTour:true,phoneBriefings:false},'phone')
 opt.tick(0,phone);opt.tick(60000,phone);opt.w.latitudePrefs.phoneBriefings=true
 opt.tick(61000,phone);opt.tick(63999,phone);assert.equal(opt.played.length,0)
 opt.tick(64000,phone);assert.equal(opt.played.length,1);assert.equal(opt.played[0].device,'phone')
 opt.w.latitudePrefs.phoneBriefings=false;opt.tick(64100,phone);assert.deepEqual(opt.stopped,['disabled'])
 opt.w.latitudePrefs.phoneBriefings=true;opt.tick(65000,phone);opt.tick(70000,phone);assert.equal(opt.played.length,1)
 assert.deepEqual(run(theatre(),{...m,source:'replay'}),[])
 const demo=theatre();demo.w.mobileMode={demo:true};assert.deepEqual(run(demo,m),[])
 for(const f of [rig(mk5,''),rig(mk5,'Passenger'),rig('RSI_Polaris','CoPilot')]){
  assert.deepEqual(run(theatre(),f.m,{role:'captain'}),[])
 }
 for(const o of [{travel:true},{gunner:true},{urgent:true}])assert.deepEqual(run(theatre(),m,o),[])
 const hold=theatre();hold.tick(0,m);hold.tick(2999,m)
 hold.tick(3000,rig(mk5,'').m,{role:'captain'})
 assert.equal(hold.played.length,0)
 hold.tick(3100,m);assert.equal(hold.played.length,1)
 hold.tick(3200,m,{urgent:true});assert.deepEqual(hold.stopped,['emergency'])
 const delayed=theatre();delayed.tick(0,rig(mk5,'CoPilot','CREW','FLIGHT',{power:false}).m);delayed.tick(6000,m)
 delayed.tick(8999,m);assert.equal(delayed.played.length,0)
 delayed.boot.presenting=true;delayed.tick(9000,m);assert.equal(delayed.played.length,0)
 delayed.boot.presenting=false;delayed.tick(9120,m);assert.equal(delayed.played.length,1)
 delayed.w.latitudePrefs.captainTour=false;delayed.tick(9200,m);assert.deepEqual(delayed.stopped,['disabled'])
})

if(process.env.SL_SEAT_BROWSER==='1')test('Real isolated renderer and paired WebViews (no audio, no external connection)',{timeout:125000},async()=>{
 const {pathToFileURL}=require('node:url')
 const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
 const {MobileHost}=local('./mobile-host.cjs')
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio','--disable-background-networking']})
 const report=[]
 try{
  for(const endpoint of ['host','phone','remote','opted-phone']){
   const handset=endpoint.endsWith('phone'),remote=endpoint!=='host',enabled=endpoint!=='phone'
   const prefs={boot:0,language:'zh',desktopPage:'auto',phonePage:'auto',captainTour:true,pilotTour:true,tourVoice:false,tourCaptions:true,audioEnabled:false,phoneBriefings:enabled}
   const page=await browser.newPage({viewport:handset?{width:926,height:428}:{width:1366,height:768},hasTouch:remote})
   const errors=[],calls=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(6500)
   await page.route('**/*',r=>/^(?:file:|data:|blob:|http:\/\/127\.0\.0\.1:)/.test(r.request().url())?r.continue():r.abort())
   const snapshot=async(tag,save=true)=>{
    const o=await page.evaluate(()=>({
     console:!!document.querySelector('.sl-crew-console:not([hidden])'),
     captain:!!document.querySelector('.sl-crew-console:not([hidden]) .sl-command-plot'),
     fire:!!document.querySelector('.sl-fire:not([hidden])'),
     tour:window.CommandTour?.state().active||false,job:window.CommandTour?.state().role||'',
     unit:window.latitudeUnit||'',captainTour:window.latitudePrefs?.captainTour,
     boot:!!window.ShipBoot?.presenting,controlAttempts:window.controlAttempts||0
    }))
    if(save)await page.screenshot({path:path.join(out,endpoint+'-'+tag+'.png')})
    report.push({endpoint,tag,...o})
    fs.writeFileSync(path.join(out,'screens.json'),JSON.stringify(report,null,2))
    assert.equal(o.controlAttempts,0);assert.deepEqual(calls,[]);assert.deepEqual(errors,[])
    return o
   }
   let m=rig(mk5,'Co-Pilot').m,host,timer,count=0
   const set=async model=>{m=model;if(!remote)await page.evaluate(v=>{window.model=v;sendFrame()},m)}
   try{
    if(remote){
     host=new MobileHost({permitted:()=>false,press:async k=>{calls.push(k);return 'DENIED'},
      state:()=>({unit:handset?'phone':'desktop',demo:false,kind:'connected',tour:false,displayPrefs:prefs})})
     await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
     timer=setInterval(()=>host.frame({...m,frameSeq:String(++count),timestamp:Date.now()}),65)
     await page.goto(host.invite().url)
     await page.waitForSelector('#link.ready',{state:'attached',timeout:8500})
    }else{
     await page.addInitScript(()=>{
      window.controlAttempts=0
      window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,report(){},manualControl(){window.controlAttempts++}}
      window.displaySettings={listen(){}}
      let n=0
      window.sendFrame=()=>{if(window.tm&&window.model)tm({...model,frameSeq:String(++n),timestamp:Date.now()})}
     })
     await page.goto(pathToFileURL(path.join(src,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
     await page.evaluate(([first,p])=>{window.model=first;control({visible:true,steady:false,displayPrefs:p});link({kind:'connected'});sendFrame();window.pulse=setInterval(sendFrame,61)},[m,prefs])
    }
    await page.waitForSelector('.sl-crew-console:not([hidden])')
    await page.waitForTimeout(410)
    const first=await snapshot('01-copilot')
    assert.equal(first.console,true);assert.equal(first.tour,false)
    await set(rig(mk5,'','CREW','COMBAT').m);await page.waitForTimeout(395)
    assert.equal((await snapshot('02-sparse',false)).console,true)
    await set(rig(mk5,'Co-Pilot').m)
    await page.waitForTimeout(3450)
    const tour=await snapshot('03-tour')
    assert.equal(tour.tour,enabled,JSON.stringify(tour))
    if(enabled)assert.equal(tour.job,'captain')
    await set(rig(mk5,'Passenger').m);await page.waitForTimeout(450)
    const left=await snapshot('04-passenger',false);assert.equal(left.console,false);assert.equal(left.tour,false)
    await set(rig(assault,'DRAK_Ironclad_SCItem_SeatDashboard_Pilot').m)
    await page.waitForTimeout(920)
    assert.equal((await snapshot('05-front')).console,true)
    await set(rig(assault,'hardpoint_seat_assault_remote_turret_left').m)
    await page.waitForTimeout(960)
    const rear=await snapshot('06-rear')
    assert.ok(rear.fire&&!rear.console&&!rear.tour,JSON.stringify(rear))
    assert.match(await page.locator('.sl-fire:not([hidden])').innerText(),/遥控炮塔\s*·\s*后左舷/)
    await set(rig(assault,'DRAK_Command_Module_SCItem_SeatDashboard_Pilot').m)
    await page.waitForTimeout(1050)
    const pilot=await snapshot('07-pod')
    assert.ok(!pilot.fire&&!pilot.console)
    await page.waitForTimeout(3150)
    const pilotTour=await snapshot('08-pod-tour')
    assert.equal(pilotTour.tour,enabled,JSON.stringify(pilotTour))
    if(enabled)assert.equal(pilotTour.job,'pilot')
    await set(rig('RSI_Polaris','Co-Pilot').m);await page.waitForTimeout(3350)
    const polaris=await snapshot('09-dedicated-chair',false)
    assert.ok(!polaris.tour&&!polaris.console)
    await set(rig('RSI_Polaris','Captain Chair').m);await page.waitForTimeout(730)
    assert.equal((await snapshot('10-native-captain')).console,true)
    await set(rig('RSI_Polaris','').m);await page.waitForTimeout(1510)
    assert.equal((await snapshot('11-timeout',false)).console,false)
   }finally{
    clearInterval(timer);await page.close();await host?.stop()
   }
  }
 }finally{await browser.close()}
})

test('Gatac copilot switches quickly, dedicated Polaris chair prevents a copilot promotion',()=>{
 const {AutoDirector}=local('./renderer/v5/director.js')
 for(const start of ['PILOT','GUNNER']){
  for(const [ship,delay] of [['GAMA_Railen',300],['RSI_Polaris',1320]]){
   const d=new AutoDirector()
   const enter=(t,role)=>{
    const op=role==='GUNNER'?'TURRET':'FLIGHT'
    const {m}=rig(ship,role==='CREW'?'Co-Pilot':'',role,op)
    d.ingest(m,t);return d.home
   }
   for(const t of [0,180,360])enter(t,start)
   assert.equal(d.home,start.toLowerCase())
   for(const t of [400,580,699,700,1010,1370,1719].filter(t=>t<400+delay))assert.equal(enter(t,'CREW'),start.toLowerCase(),ship+' @'+t)
   assert.equal(enter(400+delay,'CREW'),'crew',ship+' @'+(400+delay))
  }
 }
})
test('Rear station labels are deduced only from the identified Ironclad turret, never a private raw string',()=>{
 for(const [name,expected] of [
   ['hardpoint_seat_assault_remote_turret_left','遥控炮塔 · 后左舷'],
   ['hardpoint_seat_assault_remote_turret_right','遥控炮塔 · 后右舷'],
   ['DRAK_Ironclad_SCItem_SeatDashboard_Operations_Assault_Rear','遥控炮塔 · 后']
 ]){
  for(const [role,op] of [['CREW','FLIGHT'],['GUNNER','TURRET']]){
   const {m,phone}=rig(assault,name,role,op)
   assert.equal(fire.seatTitle(crew.gunLabel(m)),expected)
   assert.equal(fire.seatTitle(phone.context.seatName),expected)
   assert.equal(crew.role(phone),'gunner')
   assert.ok(!JSON.stringify(phone).includes(name))
   assert.equal(fire.active(phone),role==='GUNNER')
  }
 }
 assert.equal(crew.gunLabel(rig(mk5,'hardpoint_seat_assault_remote_turret_left').m),'')
})

test('A reused port display label is weaker than a named copilot or hardpoint',()=>{
 for(const hull of ['AEGS_Reclaimer','ANVL_Carrack','ANVL_Carrack_Expedition']){
  check('',hull,'port_NameSeatCoPilot')
  check('',hull,'hardpoint_seat_drone_left')
  check('captain',hull,'CoPilot')
  check('captain',hull,'hardpoint_seat_copilot')
 }
})
test('Bilingual display settings and guide explain optional captain priority, without a fixed voice count',async()=>{
 const dir=path.join(root,'star-big-title-0.3.0/src/settings')
 const js=fs.readFileSync(path.join(dir,'guide.js'))
 const {guide}=await import('data:text/javascript;base64,'+js.toString('base64'))
 const item=guide.find(entry=>entry[0]==='briefings')
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8')
 const line=html.split('\n').find(l=>l.includes('id="captainTour"'))
 assert.ok(line);assert.equal(html.match(/id="captainTour"/g).length,1)
 assert.equal(item.length,11)
 assert.match(item[9],/副屏与动画.*舰长逐层导览/)
 assert.match(item[10],/Captain’s deck tour under Displays/)
 for(const [cn,en] of [[item[9],item[10]],[line,line]]){
  assert.match(cn,/独立舰长席.*副驾/)
  assert.match(en,/dedicated captain’s chair.*confirmed copilot/)
  assert.doesNotMatch(cn+en,/27 个船型|27 supported ships|副驾必播/)
 }
 assert.match(line,/默认开启.*On by default/)
})
test('Tour clock coordinates real host welcome signals and cutoffs',()=>{
 const {m}=rig()
 const announce={captainTour:true,tourSignals:true,tourGreetingCaptain:2300}
 const prompt=theatre(announce)
 prompt.tick(0,m);prompt.tick(3000,m)
 assert.equal(prompt.played.length,0)
 prompt.w.SLStories.speech({key:'welcomePilot',ms:2100})
 prompt.tick(3220,m);assert.equal(prompt.played.length,0)
 prompt.w.SLStories.speech({key:'welcomeCaptain',ms:2100})
 prompt.tick(3221,m);assert.equal(prompt.played.length,1)
 const quiet=theatre(announce)
 quiet.tick(0,m);quiet.tick(3499,m);assert.equal(quiet.played.length,0)
 quiet.tick(3500,m);assert.equal(quiet.played.length,1)
 const blocked=theatre(announce)
 blocked.boot.presenting=true;blocked.tick(0,m);blocked.tick(3500,m)
 blocked.boot.presenting=false;blocked.tick(35001,m);assert.equal(blocked.played.length,0)
})

test('A hull remembers a started tour through walking, switching seats, outages and power cycles. Manual replay requires a live seat.',()=>{
 const c=rig().m,p=rig(mk5,'Pilot','PILOT').m
 const walk=rig(mk5,'','CREW','INACTIVE',{none:true,motion:'ON_FOOT'}).m
 const t=theatre()
 t.tick(0,c);t.tick(3000,c)
 assert.equal(t.played.length,1)
 t.tick(4000,walk)
 assert.equal(t.w.SLStories.replayTour('current'),'unavailable')
 t.tick(8000,c);t.tick(12000,c);t.w.SLStories.leave()
 t.tick(14000,c);t.tick(18000,c)
 t.tick(19000,rig(mk5,'CoPilot','CREW','FLIGHT',{power:false}).m)
 t.tick(19500,c);t.tick(22800,c)
 assert.equal(t.played.length,1)
 assert.equal(crew.role(p),'pilot')
 t.tick(29000,p);t.tick(33000,p)
 assert.equal(t.played.length,1)
 assert.equal(t.w.SLStories.replayTour('current'),'opened')
 assert.equal(t.played.at(-1).role,'pilot')
 const other=rig(iron,'DRAK_Command_Module_SCItem_SeatDashboard_Pilot').m
 t.tick(36000,other);t.tick(39500,other)
 assert.equal(t.played.length,3)
 t.tick(41000,c);t.tick(44300,c)
 assert.equal(t.played.length,3)
})
test('Only zero health, a confirmed departure and a healthy reboarding rearm a known class',()=>{
 const c=rig().m,t=theatre(),dead={...c,defense:{hull:0}},walk={...c,context:{...c.context,motion:'ON_FOOT'},flags:{hasVehicle:false}}
 t.tick(0,c);t.tick(3500,c)
 t.tick(4000,{...dead,source:'replay'});t.tick(5000,walk)
 t.tick(6500,c);t.tick(9600,c);assert.equal(t.played.length,1)
 t.tick(10000,dead,{urgent:true});t.tick(11000,c)
 t.tick(11500,walk);t.tick(12000,c);t.tick(16000,c)
 assert.equal(t.played.length,1)
 t.tick(17000,dead,{urgent:true})
 t.tick(18000,walk);t.tick(19100,c);t.tick(22400,c)
 assert.equal(t.played.length,2)
})

test('Vacating the seat preempts a running tour even on the first frame of an arrival',()=>{
 for(const unit of ['desktop','phone'])for(const pilot of [false,true])for(const keep of [false,true]){
  const r=pilot?rig(iron,'DRAK_Command_Module_SCItem_SeatDashboard_Pilot'):rig()
  const seated=unit==='desktop'?r.m:r.phone
  const v=theatre({pilotTour:true,captainTour:true,nyxBriefing:true,phoneBriefings:true},unit)
  v.tick(0,seated);v.tick(3200,seated)
  assert.equal(v.played.length,1)
  assert.equal(v.w.SLStories.queue('nyx'),true)
  const foot={...seated,ship:keep?seated.ship:null,flags:{...seated.flags,hasVehicle:keep,onFoot:true},
   context:{...seated.context,motion:'ON_FOOT'}}
  v.tick(3230,foot)
  assert.deepEqual(v.stopped,['seat'])
  assert.equal(v.w.SLStories.replayTour('current'),'unavailable')
  v.tick(3650,foot);v.tick(10400,foot)
  assert.equal(v.played.length,1)
  v.tick(10600,seated);v.tick(14900,seated)
  assert.equal(v.played.length,1)
 }
})
