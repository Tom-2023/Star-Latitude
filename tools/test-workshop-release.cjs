'use strict'
// Runs the actual unbundled main entry, both preload bridges and panel session
// against in-process stand-ins. No real app, microphone, browser or game window.
// Profile and synthetic files remain in one disposable directory.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createRequire}=require('node:module')
const {setTimeout:delay}=require('node:timers/promises')
const story=require('./community/example-story.json')
const src=path.resolve(__dirname,'../star-big-title-0.3.0/src')
const right=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const scratch=path.resolve(__dirname,'../out/isolated-test')
const trust=path.join(src,'release.cjs')
const real=createRequire(trust)
const noop=()=>{},forbid=()=>{throw Error('Unavailable in workshop test')}
const sys=['node:fs','node:path','node:module','node:fs/promises']
// Read the original files without rewriting their code or bypassing their guards.
// Unknown dependencies must stop the run, not start any new operating system service.
function load(file,shims,allow,globals={}){
 const imports=createRequire(file)
 const body=fs.readFileSync(file,'utf8')
 const mod={exports:{}}
 const request=k=>{
  if(Object.hasOwn(shims,k))return shims[k]
  if(allow.includes(k)||sys.includes(k))return imports(k)
  throw Error('unhandled dependency in '+path.basename(file)+' '+k)
 }
 const params={require:request,__dirname:path.dirname(file),__filename:file,module:mod,exports:mod.exports,...globals}
 vm.compileFunction(body,Object.keys(params),{filename:file})(...Object.values(params))
 return mod.exports
}
function mainFixture(t,rig=null,receivers=null){
 fs.mkdirSync(scratch,{recursive:true})
 const dir=fs.mkdtempSync(path.join(scratch,'workshop-entry-'))
 const errs=[],events=[],handlers=new Map(),windows=[],marks=[],mixes=[]
 const sandbox={appData:dir,userData:path.join(dir,'Star Latitude'),temp:dir,sessionData:dir}
 fs.mkdirSync(sandbox.userData)
 let prepared,sessionOptions,stream,settings,tools,opened,saveTarget
 const app=Object.assign(new EventEmitter(),{
  commandLine:{hasSwitch:()=>false},isPackaged:false,
  setName:noop,setAppUserModelId:noop,isReady:()=>true,requestSingleInstanceLock:()=>true,
  getPath:key=>{assert.ok(Object.hasOwn(sandbox,key));return sandbox[key]},
  setPath:(k,v)=>assert.equal(sandbox[k],v),getVersion:()=>'0.4.12',getPreferredSystemLanguages:()=>['zh-CN'],
  whenReady:()=>({then:cb=>Promise.resolve().then(cb)}),quit:forbid,exit:forbid
 })
 const size={width:1600,height:900},desktop={id:1,size,bounds:{x:0,y:0,...size},workAreaSize:size,workArea:{x:0,y:0,...size},scaleFactor:1}
 const screen=Object.assign(new EventEmitter(),{getPrimaryDisplay:()=>desktop,getAllDisplays:()=>[desktop]})
 const ipcMain=Object.assign(new EventEmitter(),{handle:(key,fn)=>{assert.ok(!handlers.has(key),key);handlers.set(key,fn)}})
 class BrowserWindow extends EventEmitter{
  constructor(options){
   super();this.opts=options
   this.webContents=Object.assign(new EventEmitter(),{
    mainFrame:{parent:null},isDestroyed:()=>false,setWindowOpenHandler:noop,
    send:(k,v)=>{events.push({k,v,number:windows.indexOf(this)});this.renderer.emit(k,{},structuredClone(v))}
   })
   const ipc={sender:this.webContents,senderFrame:this.webContents.mainFrame}
   this.renderer=Object.assign(new EventEmitter(),{
    async invoke(k,...args){
     assert.ok(handlers.has(k),k)
     return structuredClone(await handlers.get(k)(ipc,...structuredClone(args)))
    },
    send:(k,...args)=>ipcMain.emit(k,ipc,...structuredClone(args))
   })
   windows.push(this)
  }
  isDestroyed(){return this.closed===true}
  show(){}
  focus(){}
  close(){if(!this.closed){this.closed=true;this.emit('closed')}}
  destroy(){this.close()}
  setMenu(){}
  showInactive(){}
  isVisible(){return true}
  // Simulate a pilot with the game in front, not the settings window.
  isFocused(){return false}
  isMinimized(){return false}
  async loadFile(p){
   const pref=this.opts.webPreferences
   assert.ok(pref.sandbox&&pref.contextIsolation&&pref.nodeIntegration===false)
   assert.ok([path.join(src,'settings','index.html'),path.join(right,'renderer','index.html'),path.join(right,'renderer','pair.html')].includes(p))
   const result={}
   const preload={contextBridge:{exposeInMainWorld:(k,v)=>{result[k]=v}},ipcRenderer:this.renderer}
   load(pref.preload,{electron:preload},[],{window:{addEventListener:noop}})
   if(result.settings)settings=result
   else if(result.pairing&&receivers)receivers.pairing=result.pairing
   else tools=result.monitor
  }
 }
 class Tray extends EventEmitter{setContextMenu(){}setToolTip(){}destroy(){}}
 const electron={
  app,screen,ipcMain,BrowserWindow,Tray,
  Menu:{setApplicationMenu:noop,buildFromTemplate:v=>v},
  nativeImage:{createFromPath:()=>({isEmpty:()=>false,resize:noop})},
  shell:{openExternal:forbid,openPath:forbid},powerMonitor:new EventEmitter(),session:{fromPartition:()=>({})},
  dialog:{
   showErrorBox:(title,text)=>errs.push('app error '+String(text).slice(0,140)),
   showOpenDialog:async(win)=>{assert.equal(win,windows[0]);return opened?{filePaths:[opened]}:{canceled:true}},
   showSaveDialog:async(win)=>{assert.equal(win,windows[0]);return saveTarget?{filePath:saveTarget}:{canceled:true}}
  }
 }
 const common={electron}
 const values={process:{env:{},argv:['node'],platform:process.platform,execPath:process.execPath}}
 const panel=load(path.join(right,'panel-session.cjs'),{
  ...common,'./hardware.cjs':{HardwareSampler:class{start(){}stop(){}}},
  './renderer/panel-chrome.js':{watch:noop,native:()=>({}),query:()=>({})},
  './touch-consent.cjs':require(path.join(right,'touch-consent.cjs')),
  ...(receivers?{'./mobile-host.cjs':receivers.mobile}:{}),
  './mining-reference.cjs':{init:noop},'./arms-sync.cjs':{singleton:{init:noop,read:noop}},
  './mining-log.cjs':{miningLog:()=>({})},'./deck-control.cjs':rig?createRequire(path.join(right,'panel-session.cjs'))('./deck-control.cjs'):{createDeckControl:()=>({})},
  './diagnostics.cjs':{diagnostics:()=>({close:noop,paired:noop,capabilities:noop,link:noop,frame:noop,press:noop})},
  './phone-mic.cjs':{createPhoneMic:()=>({close:noop})}, // No capture or phone session in this fixture.
  './official-news.cjs':{create:()=>({set:noop,snapshot:()=>null,close:noop})},
  './telemetry/live-service.cjs':{LiveService:class{
   constructor(options){this.options=options}
   start(){
    if(receivers){this.attachment={close:noop};return}
    this.attachment=this.options.attach({
     onStatus:this.options.onStatus,
     onData:raw=>{assert.equal(raw.qa,true);this.options.onFrame(raw.model,{})}
    })
   }
   stop(){this.attachment.close()}
   async press(key){if(!rig)throw Error('Synthetic input unavailable');rig.actions.push(key);return 'OK'}
  }}
 },['./displays.cjs','./receiver-trust.cjs','./voice-view-relay.cjs','./narration.cjs','./cargo-journal.cjs'],values)
 const panelMain={
  hasSavedReceivers:panel.hasSavedReceivers,
  account:()=>({observe:noop,close:noop,reset:noop}),
  start:opts=>{sessionOptions=opts;try{return panel.start(opts)}catch(e){if(receivers)errs.push(String(e.stack));throw e}}
 }
 const latitude=real('./latitude.cjs')
 assert.equal(latitude.panelEntry(false),path.join(right,'panel-session.cjs'))
 const cache=class{async save(){}}
 const updates={read:()=>({state:'disabled'})}
 const overlay={attachDesk:noop,setAppearance:noop,setVolume:noop,setTitleMix:v=>mixes.push(v),hide:noop,
  destroy:noop,setContext:noop,show:()=>true,replay:()=>true,hideAutomatic:noop}
 const local={
  ...common,
  './latitude.cjs':{...latitude,panelModule:()=>panelMain},
  './passphrase.cjs':{PassphraseCache:cache},
  './stream.cjs':{validPassphrase:s=>s==='fake-local-qa',subscribe:(s,cb)=>{assert.equal(s,'fake-local-qa');stream=cb;return ()=>{stream=null}}},
  './support.cjs':{session:()=>({mark:k=>marks.push(k)})},
  './quantum-music.cjs':real('./quantum-music.cjs'),
  './ship-radio.cjs':real('./ship-radio.cjs'),
  './overlay.cjs':{createOverlay:()=>overlay},'./quantum-zoom.cjs':{QuantumZoom:class{update(){return false}}},
  './replay-key.cjs':{watchReplayKey:()=>noop},'./chrome-watch.cjs':{watch:noop,overlay:p=>p},
  './companion-update.cjs':{companionUpdate:()=>({available:false})},
  './arrival-journal.cjs':{journal:()=>noop},'./game-window.cjs':{gameRect:()=>rig?{x:0,y:0,width:1600,height:900}:null},
  './voice-assistant.cjs':real('./voice-assistant.cjs'),'./voice-shortcut.cjs':{watchVoiceKey:()=>noop},
  './deck-desk.cjs':{create:()=>({close:noop})},'./voice-service.cjs':{create:()=>({start:noop,close:noop,visible:()=>null})},
  './replay-desk.cjs':{create:()=>({close:noop})},'./ship-caption.cjs':{create:()=>({destroy:noop,close:noop})},
  './update-manager.cjs':{manager:()=>updates,watchReleases:()=>noop},'./update-feed.cjs':{systemFetch:()=>forbid},
  './site-library.cjs':{create:()=>({})},'./clock-library.cjs':{create:()=>({close:noop})},
  './flight-report-fuel.cjs':{create:()=>({lookup:()=>null,close:noop})},
  './contract-reference.cjs':{create:()=>noop},'./reference-sync.cjs':{create:()=>({start:noop,close:noop})},
  './title-preview.cjs':{createPreview:()=>noop},'./device-profile.cjs':{},'./lan-assistant.cjs':{assistant:()=>forbid}
 }
 if(rig){
  // The primary process, panel, event store and intent machine are real.
  // Stand in only for hardware I/O. There is no microphone or RPC access.
  assert.equal(typeof rig.engine?.listen,'function')
  assert.equal(typeof rig.engine?.probe,'function')
  local['./voice-service.cjs']={create:opt=>real('./voice-service.cjs').create({...opt,engine:rig.engine})}
  const writer=load(path.join(src,'replay-desk.cjs'),{
   electron:{clipboard:{writeText:url=>{rig.address=url}}},
   './obs-source.cjs':{create:opts=>real('./obs-source.cjs').create({...opts,portNumber:0})}
  },['./replay-store.cjs'])
  local['./replay-desk.cjs']={create:opt=>(rig.desk=writer.create(opt))}
 }
 const modules=['preferences','titles','alert-policy','site-rules','flight-session','alert-clips','workshop-host','workshop-triggers','arrival-group','mission-cards','arrival-watch'].map(n=>'./'+n+'.cjs').concat('./title-motion.js')
 t.after(()=>{
  try{app.emit('before-quit')}finally{
   const resolved=fs.realpathSync(dir)
   assert.equal(path.dirname(resolved),fs.realpathSync(scratch))
   assert.match(path.basename(resolved),/^workshop-entry-[a-zA-Z0-9]+$/)
   assert.ok(fs.lstatSync(dir).isDirectory())
   fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
  }
 })
 const start=async()=>{
  app.whenReady=()=>({then(cb){prepared=Promise.resolve().then(cb);return prepared}})
  load(trust,local,modules,values)
  await prepared;await Promise.resolve()
  assert.ok(settings,'actual release preload')
  assert.equal(marks.includes('workshop-unavailable'),false)
 }
 return {
  start,dir,windows,marks,errs,handlers,events,mixes,app,
  get settings(){return settings},get tools(){return tools},get stream(){return stream},
  get options(){return sessionOptions},dialog(p){opened=saveTarget=p}
 }
}
module.exports={mainFixture}
if(require.main===module)test('release entry + settings preload + instrument session + panel preload with synthetic frames',async t=>{
 const qa=mainFixture(t)
 await qa.start()
 const {settings:ui,latitude}=qa.settings
 const workshop=ui.workshop
 // 0.5: deferred by the project owner. Verify there is no exposed workshop IPC
 // while exercising the public consumer path with the same fixture.
 if(workshop===undefined){
  assert.equal(qa.handlers.has('workshop'),false)
  assert.equal((await ui.state()).accepted,false)
  assert.equal(await latitude.proceed(''),false)
  assert.equal(await latitude.proceed('本软件完全免费'),true)
  assert.equal((await ui.state()).accepted,true)
  for(const [key,v] of Object.entries({briefingOutput:'follow',pilotOutput:'off',captainOutput:'phone'})){
   assert.equal((await ui.state())[key],key==='briefingOutput'?'computer':'follow')
   await ui.change(key,v)
   await ui.change(key,'other')
   assert.equal((await ui.state())[key],v)
  }
  assert.equal(await latitude.panels('right'),true,qa.errs.join(' / '))
  assert.ok(qa.tools)
  assert.equal(qa.tools.workshop,undefined)
  assert.equal(qa.options.workshop,undefined)
  assert.equal(qa.windows.length,2)
  assert.deepEqual(qa.errs,[])
  return
 }
 assert.equal((await ui.state()).accepted,false)
 assert.deepEqual(await workshop('list'),{error:'forbidden'})
 assert.equal(await latitude.proceed(''),false)
 assert.equal(await latitude.proceed('本软件完全免费'),true)
 assert.equal((await ui.state()).accepted,true)
 assert.deepEqual(await workshop('list'),{connected:false,revision:0,items:[]})
 const trusted=qa.windows[0].webContents
 assert.equal(await qa.handlers.get('workshop')({sender:trusted,senderFrame:{parent:trusted.mainFrame}},'list',{}),undefined)
 assert.equal(await qa.handlers.get('workshop')({sender:{},senderFrame:trusted.mainFrame},'list',{}),undefined)
 const work={...story,trigger:{event:'arrival',match:'Orison'},sponsor:'https://space.bilibili.com/1'}
 assert.equal((await workshop('save',{work})).work.id,work.id)
 assert.equal((await workshop('flag',{id:work.id,enabled:true})).enabled,true)
 const qr=await workshop('qr',{url:work.sponsor})
 assert.match(qr.svg,/^data:image\/svg\+xml;base64,/)
 assert.deepEqual(await workshop('export',{work}),{ok:false,canceled:true})
 qa.dialog(path.join(qa.dir,'demo.slwork'))
 assert.deepEqual(await workshop('export',{work}),{ok:true})
 assert.equal((await workshop('import')).work.id,work.id)
 assert.deepEqual(await workshop('publish',{id:work.id}),{error:'offline'})
 assert.deepEqual(await workshop('ai',{url:'https://unused.invalid/v1/chat/completions'}),{error:'confirm'})
 const {scenes,...base}=story
 const audio={...base,id:'1'.repeat(32),kind:'sound',audio:{alert:'gearUp',pcm:Buffer.alloc(2560,1).toString('base64')}}
 const route=(await ui.state()).alerts.gearUp
 await ui.setAlertClip('gearUp','level',42)
 let changes=0,display
 ui.onAlertLibraryChanged(()=>{changes++;display=ui.alertClips()})
 assert.deepEqual(await workshop('applySound',{id:audio.id}),{error:'apply'})
 assert.equal(changes,0)
 assert.equal((await workshop('save',{work:audio})).work.id,audio.id)
 assert.deepEqual(await workshop('applySound',{id:audio.id}),{ok:true})
 assert.equal(changes,1)
 const clips=await display
 assert.equal(clips.gearUp.custom,true)
 assert.equal(clips.gearUp.level,42)
 assert.equal((await ui.state()).alerts.gearUp,route)
 const title={...audio,id:'2'.repeat(32),audio:{...audio.audio,alert:'cinematic'}}
 await ui.setAlertClip('cinematic','on',false)
 assert.equal((await workshop('save',{work:title})).work.id,title.id)
 assert.deepEqual(await workshop('applySound',{id:title.id}),{ok:true})
 assert.equal(changes,2)
 assert.equal(qa.mixes.at(-1).cinematic.on,false)
 assert.equal((await display).cinematic.custom,true)
 assert.equal(qa.events.some(e=>e.k==='flight-alert'&&e.v),false)
 assert.equal(await latitude.panels('right'),true,qa.errs.join(' / '))
 assert.ok(qa.options.workshop(),'assigned workshop callback')
 assert.ok(qa.tools,'actual instrument preload')
 assert.equal(qa.windows.length,2)
 assert.equal(qa.tools.workshop,undefined)
 const messages=[]
 qa.tools.onControl(v=>{if(v?.workshop)messages.push(v.workshop)})
 qa.tools.report({id:'cruise'})
 await ui.change('alertVolume',0)
 await ui.change('titlesEnabled',false)
 await ui.connect('fake-local-qa')
 const model={source:'live',flags:{hasVehicle:true},context:{game:'IN_GAME',motion:'SEATED'},contract:null,
  ship:{className:'RSI_Polaris'},quantum:{state:'IDLE'},defense:{hull:95}}
 const frame=(place,first=false,menu=false)=>{
  qa.stream.instrumentFrame({qa:true,model},{})
  qa.stream.onFrame({hierarchy:[{id:'StantonSolarSystem',display_name:'Stanton'},place],game:'GAME_STATE_IN_GAME',menu,quantum:'QUANTUM_TRAVEL_STATE_IDLE'},first)
 }
 const orison={id:'Stanton2_Orison',display_name:'Orison'}
 const other={id:'RR_CRU_LEO',display_name:'Seraphim Station'}
 frame(other,true)
 frame(orison)
 await delay(570)
 frame(orison)
 assert.equal(messages.length,0)
 await delay(1290)
 frame(orison)
 assert.equal(messages.length,0)
 await delay(1220)
 frame(orison)
 assert.equal(messages.length,1)
 assert.equal(messages[0].work.id,work.id)
 assert.equal(messages[0].event,'arrival')
 assert.equal(messages[0].work.sponsor,undefined)
 assert.equal(messages[0].work.description,undefined)
 assert.equal((await workshop('flag',{id:work.id,enabled:false})).enabled,false)
 frame(orison)
 assert.deepEqual(messages.at(-1),{op:'disable',ids:[work.id]})
 assert.equal(qa.marks.some(k=>/panel-start-error|workshop-.*unavailable/.test(k)),false,qa.marks.join(','))
 assert.deepEqual(qa.errs,[])
 await ui.disconnect()
 const artifacts=fs.readdirSync(path.join(qa.dir,'Star Latitude'))
 assert.ok(artifacts.includes('Workshop')&&artifacts.includes('AlertClips'))
})
