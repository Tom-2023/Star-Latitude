'use strict'
// Offline. Real desktop renderer + preload (simulated IPC), or the actual
// MobileHost over loopback. No microphone, hardware or game link.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module')
const app=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../MERIDIAN-1.2/app'),'src')
const {createDeckControl}=require(path.join(app,'deck-control.cjs'))
const {create}=require(path.join(app,'voice-view-relay.cjs'))
const words=require('../star-big-title-0.3.0/src/voice-library.cjs')
const out=path.resolve(process.env.SL_VOICE_SMOKE_DIR||'out/qa1226/continuation/voice-relay')
const lang=process.env.SL_QA_LANGUAGE||'zh'
const mode=process.argv[2]||'desktop'
assert.ok(['desktop','phone','remote'].includes(mode))
fs.mkdirSync(out,{recursive:true})
if(mode==='remote')process.env.SL_REMOTE_DESKTOP='1'
else delete process.env.SL_REMOTE_DESKTOP
process.argv[2]=mode==='remote'?'phone':mode
process.env.SL_LOCAL_SUITE='voiceviews'
delete process.env.SL_QA_CAPTURE
const config={language:lang,boot:0,audioEnabled:false,captainTour:false,pilotTour:false,phoneBriefings:true,missionBriefings:true,nyxBriefing:true,qvTrigger:'arrival',desktopPage:'auto',phonePage:'auto'}
const library=words.build(lang)
const allViews=[...new Set([...library.byName.values()].filter(x=>x.kind==='view').map(x=>x.id))]
const sensor=path.join(app,'preload.cjs')
const preload=fs.readFileSync(sensor,'utf8').match(/onVoiceView:cb=>ipcRenderer\.on\('voice-view'[^]*?\n  \}\),/)[0]
const bridge=()=>{
 window.ipcRenderer={on:(type,fn)=>{if(type==='voice-view')window.viewHandler=fn},send:(type,seq,status)=>{if(type==='panel-voice-view-reply')window.answer={seq,status}}}
 window.deliverView=m=>{window.answer=null;window.viewHandler({},m);return window.answer}
}
const runner=require.resolve('./test-live-display.cjs')
const run=fs.readFileSync(runner,'utf8').replace('window.monitor={onHardware()', '('+bridge.toString()+')();window.monitor={'+preload+'onHardware()')
const extra=require.resolve('./check-voice-views.cjs')
const target=new Module(extra)
target.exports=smoke
require.cache[extra]=target
const harness=new Module(runner)
harness.filename=runner;harness.paths=module.paths
harness._compile(run,runner)

async function smoke({page,phone,host,set,flight,walk,tap,wait,events}) {
 const relay=create(),desktop={},messages=[],receipts=[],shots=[],keys=[]
 // The first valid 'opened' result wins. A late result, wrong transport,
 // duplicate, or a game acknowledgement must never impersonate a viewer.
 const mirror=create(),a={},b={}
 const reply=state=>({key:a,send:({seq})=>{
  mirror.receipt(seq,{},'opened');mirror.receipt(seq,b,'sent')
  mirror.receipt(seq,a,state);mirror.receipt(seq,a,'opened')
 }})
 const second=state=>({key:b,send:({seq})=>mirror.receipt(seq,b,state)})
 assert.equal(await mirror.deliver([reply('blocked'),second('unavailable')],'map.open'),'blocked')
 assert.equal(await mirror.deliver([reply('unchanged'),second('blocked')],'map.open'),'unchanged')
 assert.equal(await mirror.deliver([reply('unavailable'),second('opened')],'map.open'),'opened')
 assert.equal(await mirror.deliver([],'map.open'),'unavailable')
 if(phone)host.voiceViewReceipt=(seq,ws,state)=>{receipts.push([seq,state]);relay.receipt(seq,ws,state)}
 async function settings(value){
  if(phone)host.send('display-prefs',value)
  else await page.evaluate(v=>{pref(v);control({displayPrefs:v})},value)
  await wait(120)
 }
 await settings(config)
 const peers=()=>phone?(!host.idle&&host.peer?[{key:host.peer,send:arg=>host.send('voice-view',arg)}]:[]):
   [{key:desktop,send:packet=>{void page.evaluate(m=>window.deliverView(m),packet).then(({seq,status})=>{receipts.push([seq,status]);relay.receipt(seq,desktop,status)})}}]
 let model=flight(),age=0
 const send=async(id,value,source)=>{
  if(!source||source!==deck.voiceSeat())return 'blocked'
  const result=await relay.deliver(peers(),id,value)
  messages.push({id,value,result})
  return result
 }
 const deck=createDeckControl({read:()=>({...model,timestamp:Date.now()-age}),manual:async k=>{keys.push(k);return 'DENIED'},viewAction:send})
 async function load(m){
  model=m
  if(m.ship&&!m.ship.className)m.ship.className='RSI_Polaris'
  m.context.menuOpen??=false
  await set(m)
 }
 const snap=async label=>{
  await wait(410);const file=mode+'-'+lang+'-'+label+'.png';shots.push(file)
  await page.screenshot({path:path.join(out,file)})
 }
 const view=async(id,value,expected='opened')=>{
  const result=await send(id,value,deck.voiceSeat())
  assert.equal(result,expected,id+': '+String(value)+' / '+mode)
 }
 const query=async(text,id,expected='opened')=>{
  const entry=words.resolve(text,lang)
  assert.equal(entry?.id,id,text)
  assert.equal(words.isIntent(entry,lang),'view')
  await view(id,entry.value,expected)
 }
 const key=async(name,result='opened')=>{
  const before=receipts.length
  const requested=await deck.pressExtra(name)
  assert.equal(receipts.length,before+1,name+' missing receipt / '+mode)
  assert.equal(receipts.at(-1)[1],result,name+' / '+mode)
  assert.equal(requested,['opened','unchanged'].includes(result),name)
 }
 const show=selector=>page.locator(selector+':visible').first().waitFor()
 const hide=selector=>page.locator(selector+':visible').first().waitFor({state:'hidden'})
 const text=selector=>page.locator(selector+':visible').first().innerText()
 const language=(zh,en)=>lang==='en'?en:zh
 const closeFilm=()=>page.evaluate(()=>{window.SLMissionFilm.clear();window.StrikeBrief.clear()})
 const film=()=>page.evaluate(()=>{const f=SLMissionFilm.current||StrikeBrief.current; return f?.root?.isConnected?[f.id||'tsg',f.key||null,f.time]:null})
 try{
  await load(model)
  await page.evaluate(()=>{
   window.receivedEvents=[]
   for(const type of ['submit','click','input','change'])document.addEventListener(type,e=>receivedEvents.push(type+':'+e.target.tagName),true)
   const original=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){receivedEvents.push('write:'+k);return original.call(this,k,v)}
  })
  const fresh=deck.voiceSeat()
  assert.ok(fresh?.startsWith('@display|'),fresh)
  assert.equal(await send('map.open',null,'old-seat'),'blocked')
  for(const fault of [{source:'demo'},{source:'replay'},{context:{...model.context,menuOpen:true}},{control:{locked:true}}]){
   const save=model;model={...model,...fault}
   assert.equal(await deck.pressExtra('map.open'),false)
   assert.equal(deck.voiceSeat(),'')
   model=save
  }
  age=1300;assert.equal(await deck.pressExtra('map.open'),false);age=0
  assert.ok(deck.availableExtras().enabled['gunner.open'])
  assert.equal(await deck.pressExtra('deck.level.b999'),false)
  assert.equal(messages.length,0)
  await view('gear.toggle',null,'unavailable')
  await view('film.play','__proto__','unavailable')
  await key('gunner.open')
  await show('.sl-crew-console[data-seat="gunner"] .sl-gun-rails [data-gun]')
  assert.match(await text('.sl-crew-console'),/预览|PREVIEW|Station preview/)
  await key('gunner.open','unchanged')
  await key('cargo.open','blocked')
  await key('film.play.nyx','blocked')
  await snap('gunner')
  await key('view.back')
  await hide('.sl-crew-console')
  await query(language('查看炮手位','show gunner panel'),'gunner.open')
  await key('view.back')
  await key('film.play.recent','unavailable')
  await key('ship.open')
  await key('deck.level.2')
  await key('deck.level.2','unchanged')
  await key('deck.level.0','unavailable')
  await key('deck.up')
  await key('deck.down')
  await key('deck.previous')
  await key('deck.next')
  await view('deck.name','货运与动力','unchanged')
  await key('medical.open')
  await show('.sl-atlas [data-sl="dsfilter:med"].on')
  await snap('medical')
  await key('medical.range')
  await show('.sl-range-grid')
  assert.match(await text('.sl-atlas'),/Orison|奥里森/)
  await key('film.play.hathor','blocked')
  await key('view.back');await key('view.back')
  await query(language('查看医疗舱','show medical bay'),'medical.open')
  await key('view.back')
  await key('cargo.open');await show('.fr-root')
  await key('view.back');await key('view.back')
  await key('armory.open');await show('.sa-root')
  await key('view.back');await key('view.back')
  await key('engineering.open');await show('.sl-maint')
  await key('view.back')
  model.contract={id:'1',title:'Pilots',objective:'Pick up'}
  await load(model);await key('contract.open');await show('.job-detail');await key('view.back')
  delete model.contract
  await key('map.open')
  await show('.map-detail')
  for(const [sys,cn,en] of [['pyro','打开派罗','show Pyro'],['nyx','尼克斯在哪儿','show Nyx'],['stanton','打开斯坦顿','show Stanton']]){
   await query(language(cn,en),'map.place')
   await show('.map-detail .nav-region[data-region="'+sys+'"][aria-pressed=true]')
   await view('map.place',sys+'|@system','unchanged')
  }
  await view('map.place','unknown|@system','unavailable')
  await query(language('死星空间站怎么走','how do I get to Checkmate'),'map.place')
  await show('.map-detail .nav-region[data-region="pyro"][aria-pressed=true]')
  await show('.map-detail .stock-sheet')
  assert.match(await text('.map-detail .stock-sheet'),/UEX Corp/)
  await query(language('死星空间站有什么服务','services at Checkmate'),'map.place','unchanged')
  await snap('checkmate')
  await query(language('赤天使空间站有什么服务','services at Seraphim Station'),'map.place')
  await show('.map-detail .stock-sheet')
  assert.match(await text('.map-detail .stock-sheet'),/UEX Corp/)
  await snap('seraphim')
  await view('map.place',269,'unchanged')
  await show('.map-detail .sl-port-scene[data-port="seraphim"]')
  await key('film.play.recent','blocked');await key('map.close')
  await hide('.map-detail')
  for(const name of ['mineral.list','drive.shop.s1','drive.shop.s2','drive.shop.s3','drive.shop.s4']){
   await key(name);await show('#sl-voice-catalog')
  }
  await query(language('北极星多少钱','price of Polaris'),'ship.price')
  await query(language('奥里森卖什么船','what ships are sold at Orison'),'site.ships')
  assert.equal(await page.locator('#sl-voice-catalog .vc-row').count(),12)
  await query(language('炽天使空间站卖什么配件','what parts are sold at Seraphim Station'),'site.parts')
  assert.ok(await page.locator('#sl-voice-catalog .vc-row').count()>0)
  await view('site.parts','__proto__','unavailable')
  await view('site.ships','pyro/Orison','unavailable')
  await query(language('查看北极星的默认武器配置','show Polaris weapons'),'ship.weapons')
  await query(language('查看量子矿','find Quantainium'),'mineral.find')
  await key('gunner.open','blocked');await key('view.back');await hide('#sl-voice-catalog')
  await key('qt.time','unavailable')
  model.flags.landed=false;model.context.gear='RETRACTED'
  model.location.map={system:'stanton',origin:'Crusader',destination:'ArcCorp',destName:'Area18',progress:.74}
  model.quantum={state:'TRAVELING',travelProgress:.74,dest:'Area18',remainingM:1250017910,etaSeconds:44}
  await load(model);await wait(650)
  await key('qt.distance');await key('qt.toggle');await key('qt.time','unchanged')
  await key('film.play.nyx','blocked')
  model.quantum.etaSeconds=2;await load(model);await key('qt.toggle','blocked')
  await load(flight());await wait(760)
  for(const lamp of ['MINOR_ON','MAJOR_FLASHING']){
   model.context.lamps.misl=lamp;await load(model)
   await key('gunner.open','blocked');await key('film.play.onyx','blocked')
  }
  await load(flight());await wait(500)
  if(phone&&!process.env.SL_REMOTE_DESKTOP){
   await settings({...config,phoneBriefings:false});await key('film.play.nyx','unavailable')
   await settings(config)
  }
  await settings({...config,missionBriefings:false,nyxBriefing:false,qvTrigger:'off'})
  await key('film.play.nyx');await wait(170)
  assert.equal((await film())?.[0],'nyx','Nyx I autoplay off must not block manual playback')
  await closeFilm();await wait(110)
  for(const id of ['orison','onyx','hathor','tsg'])await key('film.play.'+id,'unavailable')
  await settings(config)
  for(const id of ['nyx','orison','onyx','hathor','tsg']){
   await key('film.play.'+id)
   await wait(170);const current=await film()
   assert.equal(current?.[0],id)
   await key('gunner.open','blocked')
   await key('film.play.'+(id==='nyx'?'orison':'nyx'),'blocked')
   await page.evaluate(()=>{const f=SLMissionFilm.current||StrikeBrief.current;f.jump(6900,true)})
   assert.ok((await film())[2]>5000)
   await key('film.play.recent')
   assert.ok((await film())[2]<1300)
   await closeFilm();await wait(110);assert.equal(await film(),null)
   await query(language('重播','replay'),'film.play')
   const restored=await film();assert.deepEqual(restored.slice(0,2),current.slice(0,2))
   await closeFilm();await wait(90)
  }
  // The last Onyx cut is a specific operation, including the repeat.
  // A later unrelated tracked contract must not hijack the replay.
  await page.evaluate(()=>SLMissionFilm.mount(document.body,{id:'onyx',route:'P2M2_Repeat',steady:true,paused:true})?.key)
  assert.equal((await film())?.[1],'P2M2_Repeat')
  await closeFilm()
  model.contract={id:'X',title:'Jorrit Dossier: Onyx Personnel Files',tracked:true}
  await load(model)
  await key('film.play.recent')
  assert.equal((await film())?.[1],'P2M2_Repeat')
  await view('film.play','tracked','blocked')
  assert.equal((await film())?.[1],'P2M2_Repeat')
  await closeFilm()
  await key('film.play.onyx')
  assert.equal((await film())?.[1],'P1M1')
  await closeFilm()
  await query(language('打开当前任务的PV','open the current mission briefing'),'film.play')
  assert.equal((await film())?.[1],'P1M1')
  await view('film.play','tracked')
  assert.equal((await film())?.[1],'P1M1')
  await closeFilm()
  model.contract={id:'S',title:'Siege of Orison',tracked:true}
  await load(model)
  await query(language('重播任务PV','replay the mission PV'),'film.play')
  assert.equal((await film())?.[0],'orison')
  await closeFilm()
  model.contract.completed=true
  await load(model)
  await view('film.play','tracked','unavailable')
  // The completed Siege cannot replay as a tracked mission, but Orison still has an arrival film.
  assert.deepEqual([model.location.map.system,model.location.map.body,model.location.map.place],['stanton','Crusader','Orison'])
  await view('film.play','location','opened')
  await wait(210)
  assert.equal((await film())?.[0],'arrival-11')
  await closeFilm()
  await wait(150)
  assert.equal(await film(),null)
  model.location.map={system:'unknown',body:'Unknown',place:'Unknown'}
  await load(model)
  await view('film.play','location','unavailable')
  model.location.map={system:'nyx',body:'Nyx I'}
  await load(model)
  await query(language('打开当前地点介绍','open the location introduction'),'film.play')
  assert.equal((await film())?.[0],'nyx')
  await closeFilm()
  await view('tour.play','pilot','unavailable')
  await settings({...config,pilotTour:true,captainTour:true})
  model.context.power.main=true
  await load(model);await wait(560)
  const openTour=async(role,words)=>{
   // Phones now follow opted-in ship tours on the same terms as a second display.
   await query(words,'tour.play','opened')
   const state=()=>page.evaluate(()=>window.CommandTour.state())
   assert.equal((await state()).role,role)
   await page.waitForFunction(()=>window.CommandTour.state().phase==='playing')
   await view('tour.play',role==='pilot'?'captain':'pilot','unavailable')
   assert.equal((await state()).role,role)
   await page.evaluate(()=>{window.CommandTour.seek(7600);window.CommandTour.pause(true)})
   await view('tour.play','current')
   assert.equal((await state()).paused,false)
   assert.ok((await state()).elapsedMs<1300)
   await page.evaluate(()=>window.CommandTour.stop('seat'));await wait(340)
  }
  await openTour('pilot',language('重播驾驶员的欢迎语','replay the pilot’s welcome message'))
  model.context={...model.context,role:'CREW',specialist:'captain',seatName:'hardpoint_seat_captain'}
  await load(model);await wait(1150)
  if(mode!=='phone')await openTour('captain',language('打开舰长导引','open the captain’s tour'))
  await settings(config)
  const fc=flight()
  fc.context={...fc.context,op:'TURRET',role:'GUNNER',seatName:'Manned Turret 01',turret:true}
  await load(fc);await show('.sl-fire');await key('gunner.open','unchanged')
  await key('medical.open','blocked')
  const fighter=flight()
  fighter.ship={className:'ANVL_Arrow',name:'Anvil Arrow',nameEn:'Arrow',makerKey:'anvl'}
  await load(fighter);await wait(750)
  await key('gunner.open','unavailable');await key('medical.open','unavailable')
  await key('medical.range','unavailable')
  const foot=walk('Levski')
  foot.location={map:{system:'nyx',place:'Levski',body:'Delamar',level:'station',zh:'列夫斯基'},hierarchy:['Levski'],walkingArea:'public'}
  await load(foot);await wait(1270)
  await show('.ground-nav')
  await hide('.seat-transfer')
  await key('walk.open','unchanged');await view('walk.place','levski','unchanged')
  await key('deck.level.0');await key('deck.down');await key('deck.level.0')
  await snap('levski')
  await key('view.back')
  await page.evaluate(()=>FieldAtlas.open('onyx',{guide:true}))
  await show('dialog.sl-field')
  await view('deck.name','研究区 04–05')
  await key('deck.level.b4','unchanged');await key('deck.down');await key('deck.level.b6','unchanged')
  await key('view.back')
  await key('film.play.hathor');await wait(180)
  assert.equal((await film())?.[0],'hathor')
  await closeFilm()
  if(phone){
   const lobby=walk('Levski')
   lobby.context.game='FRONTEND'
   lobby.flags.onFoot=false
   await load(lobby);await wait(470)
   assert.equal(host.idle,true,'clock must restore the idle gate')
   assert.equal(await deck.pressExtra('map.open'),false)
  }
  const missed=allViews.filter(id=>!messages.some(x=>x.id===id))
  assert.deepEqual(missed,[])
  assert.deepEqual(keys,[]);assert.deepEqual(events,[])
  assert.deepEqual(await page.evaluate(()=>receivedEvents),[])
  assert.equal(receipts.length,messages.length)
  console.log('PASS',mode,lang,allViews.length,'IDs,',receipts.length,'acks, no telemetry actions or storage/inputs')
 }catch(e){
  await snap('issue')
  console.error('Recent requests',messages.slice(-3),await page.evaluate(()=>({unit:window.latitudeUnit,prefs:window.latitudePrefs?.phoneBriefings,active:document.activeElement?.className,film:window.SLMissionFilm?.current?.id,page:document.querySelector('.cockpit')?.dataset.page,dialogs:[...document.querySelectorAll('dialog[open],.util-popup,.sl-crew-console,.sl-fire,.ship-boot,.sl-atlas,.map-detail')].filter(x=>x.offsetWidth).map(x=>x.className)})))
  throw e
 }finally{
  fs.writeFileSync(path.join(out,mode+'-'+lang+'.json'),JSON.stringify({mode,lang,allViews,messages,receipts,shots,keys},null,2))
 }
}
