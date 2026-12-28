'use strict'
// Isolated 0.5.0 settings/IPC + settings renderer. No real profile or sound device.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/audio-master')
fs.mkdirSync(out,{recursive:true})
process.env.TEMP=process.env.TMP=fs.mkdtempSync(path.join(out,'fixture-'))
process.env.SL_QA_CAPTURE=out
const src=path.resolve('star-big-title-0.3.0/src'),panel=path.resolve('MERIDIAN-1.2/app/src')
const {preferences}=require(path.join(src,'preferences.cjs'))
const {settings}=require(path.join(src,'latitude.cjs'))
const policy=require(path.join(src,'alert-policy.cjs'))
const {open,titleKeys}=require(path.join(src,'alert-clips.cjs'))
const tones=require(path.join(panel,'renderer/v5/alert-tone.js'))
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {launch}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const read=f=>fs.readFileSync(f,'utf8')
function fragment(source,x,y){const a=source.indexOf(x),b=source.indexOf(y,a+1);assert(a>=0&&b>a,x+' or '+y);return source.slice(a,b)}
function profile(dir,data){
 const file=path.join(dir,'latitude.json')
 if(data)fs.writeFileSync(file,JSON.stringify(data))
 const prefs=preferences(dir,'zh'),suite=settings(dir,'zh',prefs),bank=open(dir)
 const panelRead=vm.runInNewContext(fragment(read(path.join(panel,'panel-session.cjs')),'const idleMain=','let displayPrefs=')+'readDisplay',{fs,require:require('node:module').createRequire(path.join(panel,'panel-session.cjs')),consoleFile:file,host:{},path,Buffer,app:{isReady:()=>false}})
 const s=read(path.join(src,'release.cjs'))
 const send=fragment(s,"const alertPolicy=require('./alert-policy.cjs')",'function watchWarnings(')
 const volume=fragment(s,'function applySound(','overlay.setTitleMix')
 const change=fragment(s,'function changePreference(',"handle('preference'")
 const inbox={pc:[],phone:[],levels:[],devices:[]}
 const env={fs,win:{isDestroyed:()=>false,webContents:{isDestroyed:()=>false,send:(t,x)=>{assert.equal(t,'flight-alert');inbox.pc.push(x)}}},
  instruments:{read:()=>({units:['phone']}),alertPhone:x=>(inbox.phone.push(x),true),refreshAudio:()=>inbox.devices.push(panelRead())},
  overlay:{setVolume:v=>inbox.levels.push(v)},support:{mark:x=>assert.fail(x)},tray:null,approved:true,quitting:false,observedHull:{className:'ORIG_600i'},
  error:'',appearanceKeys:[],refresh(){},clearTimeout,Buffer,prefs,suite,bank,require:id=>{assert.equal(id,'./alert-policy.cjs');return policy}}
 const exec=vm.runInNewContext(send+'\n'+volume+'\n'+change+'\nalarmSettings=suite.read();alertBank=bank;activeRoutes=cueRoutes();applySound();({changePreference,soundEvent,routes:()=>activeRoutes,driver:flightWarnings})',env)
 return {prefs,suite,bank,panelRead,inbox,...exec}
}
function tests(){
 const dir=process.env.TEMP
 const app=profile(dir),state=app.suite.read(),display=app.panelRead()
 assert.equal(state.audioEnabled,true)
 assert.equal(state.tourVoice,true)
 assert.equal(state.briefingVoice,true)
 assert.equal(app.prefs.value.sound,true)
 assert.equal(display.audioEnabled,true)
 assert.equal(display.tourVoice,true)
 assert.equal(display.briefingVoice,true)
 assert.equal(display.phoneSound,false)
 for(const style of titleKeys)assert.equal(app.bank.list()[style].enabled,true)
 for(const k of policy.order){
  const imported=['proximity','mamba'].includes(k)
  assert.equal(state.alerts[k],imported?'off':'computer',k)
  assert.equal(app.bank.list()[k].enabled,!imported,k)
  assert.equal(app.routes()[k],state.alerts[k],k)
  if(!imported){
   assert.ok(app.bank.playback(k,{className:'ORIG_600i'})||tones.available(k,'civil'),k+' civil')
   assert.ok(app.bank.playback(k,{className:'RSI_Polaris'})||tones.available(k,'combat'),k+' combat')
  }
 }
 const old=profile(dir,{alerts:{gearUp:'off',system:'off',shieldAlarm:'phone',welcomeCaptain:'off',missile:'phone'},alertVolume:0,tourVoice:false,first:1})
 const migrated=old.suite.read()
 assert.equal(migrated.alertVolume,0)
 assert.equal(migrated.tourVoice,false)
 for(const k of ['gearUp','system','powerAlarm','weaponAlarm','welcomeCaptain'])assert.equal(migrated.alerts[k],'off',k)
 assert.equal(migrated.alerts.shieldAlarm,'phone')
 assert.equal(migrated.alerts.missile,'phone')
 assert.equal(migrated.alerts.welcomePilot,'computer')
 assert.equal(old.panelRead().phoneSound,false)
 assert(old.changePreference('alertVolume',61))
 assert.equal(old.panelRead().phoneSound,true)
 assert(old.bank.change('eject','level',45))
 const pcm=old.bank.playback('ejectVoice',{className:'RSI_Polaris'}).slice(0,6400)
 assert(old.bank.change('mamba','clip',pcm))
 assert(old.bank.change('military','on',false))
 assert(old.changePreference('briefingVoice',false))
 const cue=(output,key)=>old.soundEvent({key,output,preview:{className:'ORIG_600i'}})
 assert(cue('phone','missile')&&cue('computer','eject'))
 assert.equal(old.changePreference('audioEnabled',false),true)
 assert.equal(old.panelRead().phoneSound,false)
 assert.equal(old.inbox.devices.at(-1).audioEnabled,false)
 assert.equal(old.inbox.levels.at(-1),0)
 assert.equal(old.inbox.pc.at(-1),null)
 assert.equal(old.inbox.phone.at(-1),null)
 assert(Object.values(old.routes()).every(route=>route==='off'))
 assert(!cue('phone','missile')&&!cue('computer','eject'))
 assert.equal(old.suite.change('audioEnabled',1),false,'invalid values rejected')
 const restart=profile(dir)
 assert.equal(restart.suite.read().audioEnabled,false)
 assert.equal(restart.inbox.levels.at(-1),0)
 assert(restart.changePreference('audioEnabled',true))
 assert.equal(restart.panelRead().audioEnabled,true)
 assert.equal(restart.panelRead().phoneSound,true)
 assert.equal(restart.panelRead().briefingVoice,false)
 assert.equal(restart.suite.read().tourVoice,false)
 assert.equal(restart.inbox.levels.at(-1),restart.prefs.value.volume/100)
 assert.equal(restart.suite.read().alertVolume,61)
 assert.equal(restart.bank.list().military.enabled,false)
 assert.equal(restart.bank.list().eject.level,45)
 assert.equal(restart.bank.playback('mamba',{}),pcm)
 assert.deepEqual(restart.suite.read().alerts,migrated.alerts)
 assert(restart.changePreference('sound',false))
 assert(restart.changePreference('audioEnabled',false))
 assert(restart.changePreference('audioEnabled',true))
 assert.equal(restart.inbox.levels.at(-1),0)
 const entirelyMuted=profile(dir,{alertVolume:28,alerts:policy.blank()})
 assert(Object.values(entirelyMuted.routes()).every(x=>x==='off'))
 console.log('PASS configuration, actual main sender, panel prefs, persistent levels, title overrides and restored routes',policy.order.length)
 return {settings:{...state,sound:true},bank:app.bank.list()}
}
async function ui(data){
 const browser=await launch(),errors=[]
 try{
  const page=await browser.newPage({viewport:{width:1280,height:840}})
  page.setDefaultTimeout(4500)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,350))})
  const {outputFiles:[{text}]}=await build({entryPoints:[path.join(src,'settings/view.js')],bundle:true,format:'esm',write:false,target:'chrome140'})
  await page.route('**/*',r=>{
   const url=r.request().url()
   if(url.endsWith('/settings/bundle.js'))return r.fulfill({contentType:'text/javascript',body:text})
   if(!/^(file:|blob:|data:)/.test(url)){errors.push(url);return r.abort()}
   return r.continue()
  })
  await page.exposeFunction('reviewHost',()=>null)
  const seed=data=>{

   const s=window.settings,start=s.state
   s.state=async()=>({...await start(),...data.settings})
   s.alertClips=async()=>data.bank
   const subscribe=s.listen
   s.listen=f=>{subscribe(state=>f({...state,...data.settings}))}
   const change=s.change
   s.change=(key,value)=>{data.settings[key]=value;if(key==='language')data.settings.ui=value;change(key,value)}
  }
  await page.addInitScript({content:'('+String(duty)+')();('+String(seed)+')('+JSON.stringify(data)+');'})
  await page.goto(pathToFileURL(path.join(src,'settings/index.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.keyboard.press('Escape')
  await page.locator('#pages [data-page=preferences]').click()
  await page.locator('#section-tabs [data-jump=alerts]').click()
  const item=key=>page.locator('[data-output="'+key+'"]')
  const is=async(key,v)=>assert.equal(await item(key).getAttribute('aria-checked'),String(v),key)
  await is('audioEnabled',true)
  await is('briefingVoice',true)
  await is('tourVoice',true)
  const snap=async name=>{
   await page.waitForTimeout(390)
   const metrics=await page.locator('.aw-global').evaluate(el=>[...el.querySelectorAll('button')].map(n=>[n.clientWidth,n.scrollWidth,n.clientHeight,n.scrollHeight]))
   assert(metrics.every(([w,x,h,y])=>w>20&&w+1>=x&&h+1>=y),name+JSON.stringify(metrics))
   await page.screenshot({path:path.join(out,name+'.png')})
  }
  await snap('audio-on')
  await item('briefingVoice').click();await item('audioEnabled').click()
  await is('audioEnabled',false)
  await is('briefingVoice',false)
  await is('tourVoice',true)
  assert.equal(await page.locator('[data-audition]:enabled').count(),0)
  assert(await page.locator('#previewSound').evaluate(b=>b.disabled))
  assert(await page.locator('[data-mix-play]').isDisabled())
  assert.equal(await page.locator('[data-cue=missile] [data-route=computer]').getAttribute('aria-pressed'),'true')
  await snap('audio-muted')
  await item('audioEnabled').click();await is('audioEnabled',true)
  await is('briefingVoice',false)
  await item('tourVoice').click();await is('tourVoice',false)
  await page.locator('#alerts [data-section="4"]').click()
  await is('audioEnabled',true)
  await page.evaluate(()=>{settings.change('theme','glass');settings.change('glassTone','mist')})
  await snap('audio-titles')
  await page.setViewportSize({width:983,height:725})
  await page.evaluate(()=>{settings.change('language','en');settings.change('glassTone','graphite')})
  await snap('audio-compact')
  await page.evaluate(()=>{settings.change('theme','briefing');settings.change('language','zh')})
  await snap('audio-briefing')
  await page.locator('.aw-help').click()
  await page.waitForFunction(()=>document.querySelector('#topic').textContent.includes('声音总开关'))
  await page.screenshot({path:path.join(out,'audio-guide.png')})
  await page.evaluate(()=>{settings.change('first',true);settings.change('theme','glass');settings.change('glassTone','mist')})
  await page.locator('#bulletin').click()
  await page.locator('#accept').click()
  assert((await page.locator('#intro').textContent()).includes('声音总开关'))
  await page.waitForTimeout(450)
  await page.screenshot({path:path.join(out,'audio-startup.png')})
  assert.deepEqual(errors,[])
  console.log('PASS production settings UI, both languages, all outputs, muted tests and saved sub-mutes')
 }finally{await browser.close()}
}
const data=tests()
if(!process.argv.includes('--no-ui'))ui(data).catch(e=>{console.error(e);process.exitCode=1})
