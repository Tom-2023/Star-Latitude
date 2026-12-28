'use strict'
// Run with node --test tools/test-voice-wake-legacy-061.cjs
// The real settings renderer and controller use memory-only storage, fake
// recognition and a controllable installer. No settings, device, or network I/O.
const {test,before,after}=require('node:test')
const assert=require('node:assert/strict'),path=require('node:path')
const {EventEmitter}=require('node:events')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {create}=require('../star-big-title-0.3.0/src/voice-service.cjs')
const ui=path.resolve(__dirname,'../star-big-title-0.3.0/src/settings')
const next=()=>new Promise(r=>setImmediate(r))
const off={manual:false,continuous:false,lang:'zh'}
const old={...off,continuous:true}
let browser,text
before(async()=>{
 const result=await build({entryPoints:[path.join(ui,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 text=result.outputFiles[0].text
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--disable-background-networking','--disable-sync','--mute-audio']})
})
after(async()=>{await browser?.close()})

function controller(t,prefs=off,installed=false){
 let saved={...prefs},pending
 const downloads=[],listeners=[],writes=[]
 const win=Object.assign(new EventEmitter(),{isDestroyed:()=>false,webContents:{isDestroyed:()=>false,send(){}}})
 const engine={
  probe:async()=>({zh:'zh-CN',en:'en-US'}),devices:async()=>[],
  wakeInstalled:()=>installed,
  installWake(request){
   // An installer runs only for this confirmed request and can be cancelled.
   assert.equal(request?.confirmed,true)
   assert.equal(request.signal?.aborted,false)
   assert.equal(pending,undefined,'duplicate installer')
   downloads.push(request)
   return new Promise(resolve=>{pending=resolve})
  },
  listen(options){
   const job={...options,closed:false,close(){job.closed=true}}
   listeners.push(job)
   setImmediate(()=>{if(!job.closed){
    if(options.wakeBoost)options.emit('kws',installed)
    options.emit('ready')
   }})
   return job
  }
 }
 const service=create({engine,win,store:{read:()=>saved,save:v=>{saved={...v};writes.push(saved);return true}},
  enabled:()=>true,gameFront:()=>false,panels:()=>null,assistant:{active:()=>true},receive(){},interfaceLanguage:prefs.lang})
 t.after(()=>{service.close();pending?.(false)})
 service.start()
 return {service,listeners,downloads,writes,saved:()=>saved,finish:async ok=>{
  assert.equal(typeof pending,'function');installed=ok;pending(ok);pending=undefined;await next()
 }}
}
function stub({lang}){
 const data={
  phase:'idle',error:'',version:'0.6.0',ui:lang,language:lang,accepted:true,first:false,hasContact:true,
  titleX:7,titleY:45,titleWidth:85,detailScale:100,mode:'both',sound:false,volume:50,titleStyle:'cinematic',
  titleTiming:'short',titleSide:'left',desktopPage:'auto',display:{w:1920,h:1080,dpr:1},
  pixelShift:false,boot:0,custom:[],theme:'glass',glassTone:'graphite'
 }
 let changed
 window.settings={
  state:async()=>({...data}),listen:f=>changed=f,
  change:(k,v)=>{if(k==='language')data.ui=v;data[k]=v;changed?.({...data})},
  previewSound(){},adjustVolume(){},licenses:async()=>''
 }
 const update={version:data.version,history:[],read:[],events:[],state:'no-release',enabled:false}
 window.latitude={
  replay:async()=>null,accountHistory:async()=>({state:'ready',sessions:[]}),
  outputs:async()=>({devices:0,paired:false,live:false}),panels:async()=>false,
  showConnect(){},onUpdate(){},onUpdateReopen(){},ready:async()=>true,external:async()=>false,
  updateState:async()=>update,updatePolicy:async()=>update,updateCheck:async()=>update,
  voiceInput:(...args)=>window.invokeVoice(...args),onVoiceInput:f=>window.refreshVoice=f
 }
}

async function panel(t,prefs,installed=false){
 const d=controller(t,prefs,installed),lang=prefs.lang
 const p=await browser.newPage({viewport:{width:1130,height:800},serviceWorkers:'block',reducedMotion:'reduce'})
 const errors=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',err=>errors.push(err.message))
 t.after(async()=>{await p.close();assert.deepEqual(errors,[])})
 await p.route('**/*',r=>{
  const url=r.request().url()
  if(url.endsWith('/settings/bundle.js'))return r.fulfill({contentType:'text/javascript',body:text})
  if(/^(file:|data:|blob:)/.test(url))return r.continue()
  errors.push('Unexpected network access');return r.abort()
 })
 await p.addInitScript(stub,{lang})
 await p.exposeFunction('invokeVoice',(cmd,arg)=>{
  assert(['read','phrases','devices','apply','restrict','off'].includes(cmd),cmd)
  return d.service.run(cmd,arg)
 })
 await p.goto(pathToFileURL(path.join(ui,'index.html')).href)
 await p.waitForFunction(()=>document.querySelector('#console')?.hidden===false)
 await p.evaluate(()=>document.fonts.ready)
 await p.keyboard.press('Escape')
 await p.locator('#pages>[data-page=voice]').click()
 await p.waitForSelector('#vc-live:not(:empty)')
 await p.waitForSelector('#vc-rows .vc-line',{state:'attached'})
 const boost=p.locator('#vc-boost'),review=p.locator('[data-vc=review]'),apply=p.locator('[data-vc=apply]')
 const refresh=async()=>{
  await next()
  await p.evaluate(s=>window.refreshVoice(s),d.service.summary())
 }
 const openConfirm=async()=>{
  assert.equal(await review.isEnabled(),true,'Review settings must be available')
  await review.click();await apply.waitFor({state:'visible'})
  assert.equal(await apply.isEnabled(),true)
  await refresh()
  assert.equal(await apply.isVisible(),true,'Status refresh must not close the review')
  assert.equal(await apply.isEnabled(),true,'Review must still allow deliberate confirmation')
  return p.locator('#vc-consent').innerText()
 }
 const confirm=async()=>{
  const count=d.writes.length
  await apply.click()
  await apply.waitFor({state:'hidden'})
  await refresh()
  assert.equal(d.writes.length,count+1)
 }
 await refresh()
 return {...d,p,review,boost,refresh,openConfirm,confirm,continuous:p.locator('#voice [data-toggle=continuous]')}
}

test('No start or model download without microphone consent',async t=>{
 const d=controller(t)
 for(const confirm of [false,undefined]){
  const r=await d.service.run('apply',{...old,wakeBoost:true,confirm})
  assert.equal(r.ok,false);assert.equal(r.reason,'confirm')
 }
 assert.equal(d.service.summary().phase,'off')
 assert.deepEqual([d.listeners.length,d.downloads.length,d.writes.length],[0,0,0])
 const r=await d.service.run('apply',{...off,manual:true,wakeBoost:true,confirm:true})
 assert.equal(r.ok,true);assert.deepEqual([d.listeners.length,d.downloads.length],[0,0])
})

test('Turning off wake cancels the active installation and a late result cannot reopen it',async t=>{
 const d=controller(t)
 const result=await d.service.run('apply',{...old,wakeBoost:true,confirm:true})
 assert.equal(result.ok,true)
 assert.equal(d.downloads.length,1)
 assert.equal(d.downloads[0].signal.aborted,false)
 await d.service.run('off')
 assert.equal(d.downloads[0].signal.aborted,true)
 const count=d.listeners.length
 await d.finish(true)
 await next()
 assert.equal(d.service.summary().phase,'off')
 assert.equal(d.service.summary().preparingWake,false)
 assert.equal(d.downloads.length,1)
 assert.equal(d.listeners.length,count)
 assert(d.listeners.every(job=>job.closed))
})

for(const lang of ['zh','en']){
 test('New profile '+lang+': an unchecked enhancement still enables ordinary wake',async t=>{
  const v=await panel(t,{...off,lang})
  await v.continuous.click()
  // Looking at the default suggestion and backing out is not permission.
  assert.equal(await v.boost.isChecked(),true)
  assert.match(await v.openConfirm(),/GitHub.*PyPI/)
  await v.p.locator('[data-vc=back]').click()
  await v.refresh()
  assert.deepEqual([v.listeners.length,v.downloads.length,v.writes.length],[0,0,0])
  await v.boost.uncheck()
  await v.refresh()
  assert.equal(await v.boost.isChecked(),false)
  assert.doesNotMatch(await v.openConfirm(),/GitHub|PyPI/)
  assert.deepEqual([v.listeners.length,v.downloads.length,v.writes.length],[0,0,0])
  await v.confirm()
  assert.equal(v.saved().wakeBoost,false)
  assert.equal(v.listeners.at(-1).wakeBoost,false)
  assert.equal(v.downloads.length,0)
 })

 test('Older always-on profile '+lang+': no prior enhancement setting or model',async t=>{
  const v=await panel(t,{...old,lang})
  assert.equal(v.listeners.at(-1).wakeBoost,false)
  assert.equal(v.downloads.length,0)
  if(!await v.boost.isChecked())await v.boost.check()
  assert.equal(await v.review.isEnabled(),true,'A suggested download requires a usable confirmation')
  await v.boost.uncheck()
  for(let i=0;i<3;i++)await v.refresh()
  assert.equal(await v.boost.isChecked(),false,'Status refresh must not undo opt-out')
  assert.deepEqual([v.downloads.length,v.writes.length],[0,0])
  if(await v.review.isEnabled()){
   assert.doesNotMatch(await v.openConfirm(),/GitHub|PyPI/)
   await v.confirm()
   assert.equal(v.saved().wakeBoost,false)
  }
  assert(v.listeners.every(job=>!job.wakeBoost));assert.equal(v.downloads.length,0)
  await v.boost.check()
  assert.match(await v.openConfirm(),/GitHub.*PyPI/)
  assert.equal(v.downloads.length,0)
  await v.confirm();assert.equal(v.downloads.length,1)
  assert.equal(v.saved().wakeBoost,true)
 })

 test('Failed enhancement download '+lang+': retry once after renewed consent',async t=>{
  const v=await panel(t,{...old,lang,wakeBoost:true})
  assert.equal(await v.boost.isChecked(),true)
  for(let i=0;i<2;i++){
   await v.refresh()
   assert.equal(v.downloads.length,i)
   assert.match(await v.openConfirm(),/GitHub.*PyPI/)
   assert.equal(v.downloads.length,i)
   await v.confirm()
   assert.equal(v.downloads.length,i+1)
   assert.equal(v.service.summary().preparingWake,true)
   await v.refresh()
   assert.equal(await v.review.isEnabled(),false,'No duplicate in-flight download')
   await v.finish(i===1);await v.refresh()
   assert.equal(v.service.summary().preparingWake,false)
   assert.equal(v.service.summary().wakeInstalled,i===1)
   if(!i)assert.equal(v.service.summary().phase,'standby')
  }
  assert.equal(v.downloads.length,2)
 })
}
for(const installed of [true,false]){
 test('Persisted opt-out survives migration and updates with installed='+installed,async t=>{
  const v=await panel(t,{...old,wakeBoost:false},installed)
  await v.refresh()
  assert.equal(await v.boost.isChecked(),false)
  assert.equal(v.service.summary().prefs.wakeBoost,false)
  assert.equal(v.listeners.at(-1).wakeBoost,false)
  assert.equal(v.downloads.length,0)
  assert.deepEqual(v.writes,[])
 })
}
