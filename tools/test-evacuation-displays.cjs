'use strict'
// Run via the project's Electron binary. All windows remain offscreen, all
// profiles and captures live in out/qa1226. No real input, game or speakers.
// Production renderers, desktop preload, MobileHost and alarm state machine.
// The test substitutes the game feed and the shell's IPC wiring only.
const {app, BrowserWindow, ipcMain}=require('electron')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const {MobileHost}=require(path.join(src,'mobile-host.cjs'))
const policy=require('../star-big-title-0.3.0/src/alert-policy.cjs')
const {shipProfile}=require(path.join(src,'telemetry/ship-profile.cjs'))
const dest=path.resolve(__dirname,'../out/qa1226/tour-evac')
fs.mkdirSync(dest,{recursive:true})
const userData=fs.mkdtempSync(path.join(dest,'isolated-'))
for(const key of ['appData','userData','sessionData','crashDumps'])app.setPath(key,userData)
app.disableHardwareAcceleration()
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('disable-features','MediaRouter')
app.on('window-all-closed',()=>{})
const safety=setTimeout(()=>{console.error('FAIL isolated display timeout');app.exit(3)},61000)
const sleep=n=>new Promise(r=>setTimeout(r,n))
const views=[],errors=[],checks=[]
const prefs={boot:0,pilotTour:false,language:'zh',theme:'orbit',pixelShift:false,displayEdition:'plus'}
const hull={className:'RSI_Polaris',name:'RSI Polaris',type:'VEHICLE_TYPE_SPACESHIP',health:.21}
const raw={vehicle:{state:hull},actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}},header:{sequence:0}}
const model={source:'live',flags:{hasVehicle:true,landed:false,onFoot:false},ship:{...hull,...shipProfile(hull)},frameSeq:1,timestamp:Date.now(),bootAt:Date.now()-33000,
 flight:{speedMps:242,altitude:1640,radarAltitude:1278,masterMode:'NAV',heading:74,gForce:1.3,ifcs:{coupled:true,gSafe:true}},
 context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'},role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'FLIGHT',menuOpen:false,
 lights:false,vtol:'RETRACTED',power:{main:true,engine:true,shield:true,weapon:true}},resources:{h2:76,qf:54},defense:{hull:21,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},
 location:{map:{system:'stanton',body:'Crusader',place:'Orison',zh:'奥里森',level:'city'}},weapons:{list:[],countermeasures:[]},telemetry:{serverFps:24,ping:42}}
function windowFor(name,w,h,local){
 const win=new BrowserWindow({show:false,frame:false,width:w,height:h,useContentSize:true,webPreferences:{
  contextIsolation:true,sandbox:true,nodeIntegration:false,offscreen:true,backgroundThrottling:false,
  ...(local?{preload:path.join(src,'preload.cjs')}:{})}})
 win.on('show',()=>errors.push('unexpected visible window'))
 const wc=win.webContents
 wc.setAudioMuted(true)
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('console-message',e=>{if(e?.level==='error')errors.push((name+' '+e.message).split('#')[0].slice(0,152))})
 wc.on('render-process-gone',(_,detail)=>errors.push(name+' '+detail.reason))
 const run=(fn,arg)=>wc.executeJavaScript('('+fn.toString()+')('+(arg===undefined?'':JSON.stringify(arg))+')')
 const send=(k,v)=>wc.send(k,v)
 const read=()=>run(()=>{
  const box=document.querySelector('.emergency-warning'),rim=document.querySelector('.sl-hull-perimeter'),key=document.querySelector('.sl-evac-mute')
  if(!box||!rim||!key)return {missing:true,offline:document.hidden,ready:document.querySelector('#link')?.className,bridge:!!window.monitor}
  const note=key.getBoundingClientRect(),x=note.left+note.width/2,y=note.top+note.height/2
  return {page:document.querySelector('.cockpit')?.dataset.page,full:!box.hidden,edge:!rim.hidden,empty:!rim.innerHTML&&getComputedStyle(rim).pointerEvents==='none',
   mute:!key.hidden&&!!note.width,lang:key.textContent,under:key.contains(document.elementFromPoint(x,y)),onScreen:note.left>=0&&note.right<=innerWidth&&note.top>=0&&note.bottom<=innerHeight,
   x,y,visible:!document.hidden,dpr:devicePixelRatio,layout:window.latitudeUnit,contact:window.monitor?.silenceAlarm instanceof Function||typeof window.monitor?.silenceAlarm==='function'}
 })
 async function expect(shape,reason,ms=5100){
  let last
  for(const end=Date.now()+ms;Date.now()<end;){
   last=await read()
   if(!last.missing&&Object.entries(shape).every(([k,v])=>last[k]===v)){
    assert.ok(last.empty&&last.visible&&last.contact,name+': empty and non-blocking edge, ready bridge')
    if(last.mute)assert.ok(last.under&&last.onScreen,'mute must have a hit area inside '+name)
    checks.push({name,reason,...shape})
    return last
   }
   await sleep(78)
  }
  assert.fail(name+' '+reason+' expected '+JSON.stringify(shape)+' actual '+JSON.stringify(last)+' '+errors.slice(0,2))
 }
 const tap=async(useMute,part='center')=>{
  const point=await run(([yes,part])=>{
   const b=document.querySelector('.sl-evac-mute'),el=yes?(part==='icon'?b.querySelector('svg'):part==='label'?b.querySelector('span'):b):document.querySelector('.emergency-warning .instruction')
   const r=el.getBoundingClientRect()
   const x=Math.round(r.left+r.width*.5),y=Math.round(r.top+r.height*.5)
   const node=document.elementFromPoint(x,y)
   return {x,y,inside:b.contains(node),area:r.width>0&&r.height>0}
  },[useMute,part])
  assert.ok(point.area&&point.inside===useMute,'invalid hit target '+name)
  const before=await read()
  const input={x:point.x,y:point.y,button:'left',clickCount:1}
  wc.sendInputEvent({...input,type:'mouseMove'})
  wc.sendInputEvent({...input,type:'mouseDown'})
  await sleep(45)
  const whileHeld=await read()
  wc.sendInputEvent({...input,type:'mouseUp'})
  if(useMute)checks.push({name,reason:'press '+part,x:point.x,y:point.y,centerWhileHeld:whileHeld.x})
  await sleep(110)
  if(useMute){
   const after=await read()
   console.log(name,part,'point',point.x,'center',before.x,'held',whileHeld.x,'full',after.full)
   if(Math.abs(whileHeld.x-before.x)>0.5){
    fs.writeFileSync(path.join(dest,'evac-press-evidence.json'),JSON.stringify({name,part,point,before,whileHeld,after},null,2))
   }
   assert.ok(Math.abs(whileHeld.x-before.x)<=.5,'mute shifts horizontally on '+name)
  }
 }
 const capture=async tag=>{
  await sleep(220)
  const shot=await wc.capturePage()
  assert.ok(!shot.isEmpty())
  fs.writeFileSync(path.join(dest,'evac-'+name+'-'+tag+'.png'),shot.toPNG())
 }
 const view={win,wc,run,send,expect,read,tap,capture}
 views.push(view)
 return view
}
async function test(){
 const desktop=windowFor('panel',1366,768,true)
 let permitted=false,remoteCalls=0,localCalls=0,permissionChecks=0,shipActions=0,host,clock
 const packets=[],states=[]
 const policyOutput={eject:'computer',ejectVoice:'phone'}
 const active=policy.driver(packet=>{packets.push(packet);return true},{duration:()=>4700,mode:()=>'three',changed:id=>{
  states.push(id)
  desktop.send('evacuation',id)
  if(host?.active)host.send('evacuation',host.permitted()?id:0)
 }})
 const isMain=e=>e.sender===desktop.wc&&e.senderFrame===desktop.wc.mainFrame
 ipcMain.handle('evac-current',e=>isMain(e)?active.snapshot():0)
 ipcMain.handle('evac-mute',(e,id)=>{assert(isMain(e));localCalls++;return active.mute(id)})
 for(const key of ['arms-index','site-index','mining-data','station-quotes','panel-history'])ipcMain.handle(key,()=>null)
 ipcMain.handle('manual-control',()=>{shipActions++;return 'DENIED'})
 host=new MobileHost({press:async()=>{shipActions++;return 'DENIED'},permitted:()=>{permissionChecks++;return permitted},
  silenceAlarm:id=>{remoteCalls++;return active.mute(id)},
  state:()=>({unit:'phone',kind:'connected',demo:false,steady:false,tour:false,displayPrefs:prefs,evacuation:active.snapshot()})})
 let phone
 const tick=()=>{
  raw.header.sequence++
  active.tick(raw,policyOutput,Date.now())
  model.frameSeq=raw.header.sequence;model.timestamp=Date.now();model.defense.hull=Math.round(hull.health*100)
  desktop.send('telemetry',model)
  if(host.active)host.frame(model)
 }
 const set=v=>{hull.health=v/100;tick()}
 const grant=state=>{permitted=state;host.send('evacuation',permitted?active.snapshot():0)}
 const quiet=()=>{assert.equal(active.snapshot(),0);assert.deepEqual(packets.slice(-2).map(p=>[p.key,p.output,p.live]),[['eject','computer','stop'],['ejectVoice','phone','stop']])}
 const ringing=()=>{assert.ok(active.snapshot()>0);assert.ok(packets.some(p=>p.key==='eject'&&p.live==='keep'));assert.ok(packets.some(p=>p.key==='ejectVoice'&&!p.live))}
 try{
  await desktop.win.loadFile(path.join(src,'renderer/index.html'),{query:{lang:'zh',boot:'0',shift:'off'}})
  desktop.send('display-prefs',prefs)
  desktop.send('control',{visible:true,steady:false,displayPrefs:prefs})
  desktop.send('telemetry-status',{kind:'connected',paired:true})
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  phone=windowFor('phone',390,844,false)
  await phone.win.loadURL(host.invite().url)
  clock=setInterval(tick,115);tick()
  await phone.expect({full:false,edge:false,mute:false,layout:'phone'},'read-only display connected')
  assert(host.active)
  let muteRequests=0
  host.peer.on('message',(b,binary)=>{if(!binary&&/^evac:[1-9][0-9]{0,14}$/.test(String(b)))muteRequests++})
  host.send('status',{kind:'connected',paired:true})
  await sleep(920)
  const beforeD=await desktop.read(),beforeP=await phone.read()
  set(11)
  await desktop.expect({full:false,edge:false,mute:false},'no premature warning')
  set(10)
  await desktop.expect({full:true,edge:false,mute:true,lang:'本次静音'},'local alarm')
  await phone.expect({full:true,edge:false,mute:false},'read-only alarm')
  ringing()
  const serial=active.snapshot()
  assert.equal(await phone.run(id=>window.monitor.silenceAlarm(id),serial),false)
  await phone.tap(false)
  await phone.expect({full:false,edge:true,mute:false,page:beforeP.page},'dismiss to original phone page')
  await desktop.expect({full:true,edge:false,mute:true},'phone dismissal is local')
  assert.equal(remoteCalls+localCalls,0);assert.equal(active.snapshot(),serial)
  await desktop.capture('full')
  await phone.capture('perimeter')
  await desktop.tap(true,'icon')
  await desktop.expect({full:true,edge:false,mute:false},'local silence does not acknowledge')
  quiet()
  assert.equal(localCalls,1);assert.equal(remoteCalls,0)
  await desktop.tap(false)
  await desktop.expect({full:false,edge:true,mute:false,page:beforeD.page},'dismiss to original desktop page')
  set(14);await sleep(325);quiet()
  set(15)
  await phone.expect({full:false,edge:false,mute:false},'repaired clears edge')
  grant(true)
  set(9)
  await phone.expect({full:true,edge:false,mute:true,lang:'本次静音'},'authorized phone alarm')
  await phone.capture('full')
  const next=active.snapshot()
  assert.notEqual(next,serial)
  // Exercise a stale permission from an already-rendered control. The server
  // must reject the request even before the read-only UI update arrives.
  permitted=false
  assert.equal(muteRequests,0)
  const polls=permissionChecks
  await phone.tap(true,'label')
  assert(permissionChecks>polls);assert.equal(muteRequests,1)
  assert.equal(remoteCalls,0);assert.equal(active.snapshot(),next)
  grant(false)
  await phone.expect({full:true,edge:false,mute:false},'permission withdrawn')
  grant(true)
  await phone.expect({full:true,edge:false,mute:true},'permission restored')
  await desktop.tap(false)
  await desktop.expect({full:false,edge:true,mute:false},'dismiss while audio continues')
  assert.equal(active.snapshot(),next);ringing()
  await phone.tap(true,'label')
  await phone.expect({full:true,edge:false,mute:false},'authorized phone silence does not acknowledge')
  assert.equal(remoteCalls,1);assert.equal(muteRequests,2)
  quiet()
  await phone.tap(false)
  await phone.expect({full:false,edge:true,mute:false},'phone only perimeter')
  set(16)
  await desktop.expect({full:false,edge:false,mute:false},'reset')
  set(8)
  await desktop.expect({full:true,edge:false,mute:true},'new incident')
  const latest=active.snapshot()
  assert.notEqual(latest,next)
  assert.equal(await desktop.run(id=>window.monitor.silenceAlarm(id),next),false)
  assert.equal(await phone.run(id=>window.monitor.silenceAlarm(id),next),false)
  assert.equal(active.snapshot(),latest)
  await phone.expect({full:true,edge:false,mute:true},'new incident can still be muted')
  await phone.tap(true)
  await phone.expect({full:true,edge:false,mute:false},'center hit')
  quiet()
  assert.equal(remoteCalls,2);assert.equal(muteRequests,3)
  set(15);await sleep(220)
  assert.equal(shipActions,0);assert.deepEqual(errors,[])
  assert.ok(views.every(v=>!v.win.isVisible()))
  const report={states,muteRequests,permissionChecks,localCalls,remoteCalls,shipActions,checks,errors}
  fs.writeFileSync(path.join(dest,'evac-result.json'),JSON.stringify(report,null,2))
  console.log('PASS',checks.length,'display checks',states,'zero game actions')
 }finally{
  clearInterval(clock)
  active.clear()
  host.stop()
  for(const x of views)if(!x.win.isDestroyed())x.win.destroy()
 }
}
app.whenReady().then(test).then(()=>{clearTimeout(safety);app.exit(0)}).catch(e=>{
 console.error('FAIL',String(e.stack).split('#pair=')[0].slice(0,780));app.exit(1)
})
