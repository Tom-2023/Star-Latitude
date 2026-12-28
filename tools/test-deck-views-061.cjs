'use strict'
// Real DeckControl, panel relay, preload, renderer and loopback mobile transport.
// The test supplies simulated device/seat data. It never contacts a live game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),vm=require('node:vm')
const app=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../MERIDIAN-1.2/app'),'src')
const {createDeckControl}=require(path.join(app,'deck-control.cjs'))
const {create}=require(path.join(app,'voice-view-relay.cjs'))
const mode=process.argv[2]||'desktop'
assert.ok(['desktop','phone','remote'].includes(mode))
if(mode==='remote')process.env.SL_REMOTE_DESKTOP='1'
else delete process.env.SL_REMOTE_DESKTOP
process.argv[2]=mode==='remote'?'phone':mode
process.env.SL_LOCAL_SUITE='voiceviews'
const session=fs.readFileSync(path.join(app,'panel-session.cjs'),'utf8')
const controller=session.slice(session.indexOf('function deckTarget()'),session.indexOf('const voiceSnapshot='))
assert.match(controller,/function viewAction/)
const preload=fs.readFileSync(path.join(app,'preload.cjs'),'utf8').match(/onVoiceView:cb=>ipcRenderer\.on\('voice-view'[^]*?\n  \}\),/)[0]
const bridge=()=>{
 window.ipcRenderer={on:(type,fn)=>{if(type==='voice-view')window.viewHandler=fn},send:(type,seq,status)=>{if(type==='panel-voice-view-reply')window.answer={seq,status}}}
 window.deliverView=m=>{window.answer=null;window.viewHandler({},m);return window.answer}
}
const runner=require.resolve('./test-live-display.cjs'),extra=require.resolve('./check-voice-views.cjs')
const script=fs.readFileSync(runner,'utf8').replace('window.monitor={onHardware()', '('+bridge.toString()+')();window.monitor={'+preload+'onHardware()')
require.cache[extra]={id:extra,filename:extra,loaded:true,exports:test}
const harness=new Module(runner)
harness.filename=runner;harness.paths=module.paths
harness._compile(script,runner)
async function test({page,phone,host,set,flight,wait,snap}){
 const viewRelay=create(),win={webContents:{}},calls=[],rows=[],m=flight()
 m.ship.className='RSI_Polaris'
 m.context.menuOpen=false
 const settings={language:'zh',boot:0,audioEnabled:false,captainTour:false,pilotTour:false}
 let visible=true,evacuating=false
 if(phone)host.voiceViewReceipt=(seq,ws,state)=>viewRelay.receipt(seq,ws,state)
 function send(type,packet){
  assert.equal(type,'voice-view')
  void page.evaluate(p=>window.deliverView(p),packet).then(({seq,status})=>viewRelay.receipt(seq,win.webContents,status))
 }
 const env={viewRelay,win,send,localVisible:()=>!phone&&visible,loaded:true,demo:false,closing:false,deckActive:true,linkKind:'connected',
  slots:phone?[{host,unit:()=>mode==='remote'?'desktop':'phone'}]:[],eachPhone:fn=>{if(phone&&visible)fn(host)},evacuation:()=>evacuating}
 const {viewAction,deckTarget}=vm.runInNewContext(controller+'\n;({viewAction,deckTarget})',env)
 const deck=env.deck=createDeckControl({read:()=>({...m,timestamp:Date.now()}),manual:async k=>{calls.push(k);return 'DENIED'},viewAction:(...args)=>viewAction(...args,true)})
 async function pin(key){
   settings.phonePage=settings.desktopPage=key
   if(phone)host.send('display-prefs',settings)
   else await page.evaluate(v=>{pref(v);control({displayPrefs:v})},settings)
   await set(m);await wait(750)
 }
 async function press(id,physical=true){
  const result=physical?await deck.pressExtraResult(id):await viewAction(id,undefined,deck.voiceSeat())
  await wait(550)
  const view=await page.evaluate(()=>{
    const live=s=>!!document.querySelector(s)?.getClientRects().length
    return {pin:document.querySelector('.cockpit').dataset.pin,atlas:live('.sl-atlas'),cargo:live('.sl-atlas .fr-root'),map:live('.map-detail'),scu:document.querySelector('.sl-atlas .fr-root')?.innerText?.includes('SCU')}
  })
  rows.push({id,result,...view})
  if(physical)assert.equal(result.ok,true,JSON.stringify(rows))
  return {...view,result}
 }
 await pin('auto')
 assert.equal(deckTarget(),mode==='phone'?'phonePage':'desktopPage')
 assert.equal(await viewAction('cargo.open',undefined,'',true),'blocked')
 visible=false
 assert.equal((await deck.pressExtraResult('cargo.open')).reason,'NO_DISPLAY')
 visible=true
 evacuating=true
 assert.equal((await deck.pressExtraResult('cargo.open')).reason,'VIEW_BLOCKED')
 evacuating=false
 const cargo=await press('cargo.open')
 assert.ok(cargo.cargo&&cargo.scu)
 await press('view.back');await press('view.back')
 await pin('map')
 const voice=await press('cargo.open',false)
 assert.ok(voice.map&&!voice.cargo&&voice.result==='blocked')
 const pinned=await press('cargo.open')
 assert.ok(pinned.cargo&&pinned.scu&&!pinned.map&&pinned.pin==='map')
 if(process.env.SL_QA_CAPTURE)await snap(mode+'-cargo')
 const b1=await press('view.back'),b2=await press('view.back'),b3=await press('view.back')
 assert.ok(b1.atlas&&!b1.cargo&&!b2.atlas&&b2.map&&!b3.map&&b3.pin==='auto',JSON.stringify(rows))
 const map=await press('map.open')
 assert.equal(map.map,true)
 assert.deepEqual(calls,[])
 console.log('Deck display verified',mode,rows.length,'visible actions, game commands',calls.length)
}
