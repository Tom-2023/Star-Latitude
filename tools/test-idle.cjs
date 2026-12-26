'use strict'
// Isolated instrument tests. A browser emulates viewport sizes; no personal devices are accessed.
// A real MobileHost serves the phone client, and the desktop receives preload callbacks locally.
const {launch,fixture,panelSrc,out}=require('./test-replay-platform.cjs')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const record=require('./record-display.cjs')
const sizes={
 phone:[[926,428],[390,844],[360,740],[344,882],[320,568],[320,320],[760,760],[720,802],[800,705],[1112,834],[768,1024],[2560,1600]],
 desktop:[[1366,768],[1920,1080],[1280,800],[1280,960],[1600,1000],[1024,1280],[1080,1920],[1024,1024],[1920,820],[2560,720],[720,1280],[3440,1440]]
}
const tones=[['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]
const issues=[],report=[]
async function install(browser,phone,options={}){
 const name=phone?'phone':'desktop'
 const page=await browser.newPage({viewport:{width:phone?390:1366,height:phone?844:768},deviceScaleFactor:options.dpr||1,hasTouch:phone,locale:'zh-CN'})
 page.on('pageerror',e=>{console.error(e.stack.slice(0,250));issues.push(e.message)})
 page.on('console',e=>{if(e.type()==='error'&&(!e.text().includes('favicon')))issues.push(e.text().slice(0,200))})
 page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('favicon.ico'))issues.push('asset '+r.status()+' '+new URL(r.url()).pathname)})
 page.setDefaultTimeout(5100)
 const preferences={boot:0,language:'zh',theme:'orbit',glassTone:'mist',pixelShift:false,...options.prefs}
 await page.addInitScript(isPhone=>{
  const Real=Date
  // Fixed date/time is used only in this isolated preview to exercise the 07:00/19:00 boundaries.
  window.localHour=(h,m)=>window.now=new Real(2026,11,26,h,m).getTime()
  window.localHour(16,44)
  const anchor=Real.now()
  window.Date=class extends Real{constructor(...args){super(...(args.length?args:[window.now+Real.now()-anchor]))}static now(){return Real.now()}}
  if(!isPhone){
   const prefs=[]
   window.monitor={onControl:f=>window.control=f,onTelemetry:f=>window.tm=f,onTelemetryStatus:f=>window.link=f,onHardware(){},report(){}}
   window.displaySettings={listen:f=>prefs.push(f)}
   window.preference=p=>prefs.forEach(f=>f(p))
  }
 },phone)
 let host
 async function connect(){
 if(phone){
  host=new MobileHost({permitted:()=>false,press:async()=>{issues.push('unexpected control');return 'DENIED'},state:()=>({unit:'phone',kind:'waiting_game',demo:false,tour:false,displayPrefs:preferences})})
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  await page.goto(host.invite().url)
  await page.waitForSelector('#link.ready',{state:'attached',timeout:8100})
  host.send('status',{kind:'waiting_game',paired:true})
 }else{
  await page.goto(pathToFileURL(path.join(panelSrc,'renderer/index.html')).href+'?boot='+preferences.boot+'&lang=zh&shift=off')
  await page.evaluate(p=>{preference(p);control({visible:true,steady:false,displayPrefs:p});link({kind:'waiting_game',paired:true})},preferences)
 }
 }
 try{
  if(options.onConnect)await options.onConnect(page,connect)
  else await connect()
 }catch(e){host?.stop();await page.close().catch(()=>{});throw e}
 const idle=page.locator('.departure:not([hidden])')
 const sample=t=>page.waitForTimeout(t)
 const set=async(theme,tone='mist',language='zh',expectedTone)=>{
  Object.assign(preferences,{theme,glassTone:tone,language})
  const next=tone==='auto'?expectedTone:theme==='glass'?tone:'mist'
  if(host)host.send('display-prefs',preferences)
  else await page.evaluate(p=>preference(p),preferences)
  await page.waitForFunction(([skin,t,lang])=>{
   const el=document.querySelector('.departure:not([hidden])')
   return el?.dataset.idle===skin&&el?.dataset.glass===t&&document.documentElement.lang.startsWith(lang)
  },[theme,next,language])
 }
 const snap=async key=>{if(process.env.SL_SNAPS){await sample(580);await page.screenshot({path:path.join(out,'idle-'+name+'-'+key+'.png')})}}
 const box=async(w,h)=>{
  await page.setViewportSize({width:w,height:h})
  await page.waitForTimeout(45)
  const d=await idle.evaluate(root=>{
   const el=sel=>root.querySelector(sel),rect=n=>n.getBoundingClientRect(),text=n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect()}
   const outside=r=>r.left<-.6||r.right>innerWidth+.6||r.top<-.6||r.bottom>innerHeight+.6
   const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
   const fail=[]
   for(const e of root.querySelectorAll('.depart-grid header>:is(b,span), article small,.depart-time,.depart-date,.idle-maker,footer small,footer b')){
    if(e.offsetWidth&&outside(text(e)))fail.push([e.className||e.innerText.slice(0,14),'overflow'])
   }
   const a=text(el('header b')),b=rect(el('header span')),c=rect(el('article')),d=rect(el('footer'))
   if(overlap(a,b)||overlap(b,c)||overlap(c,d))fail.push(['overlap'])
   const z=text(el('.depart-time')),map=rect(el('aside'))
   if(overlap(z,map))fail.push(['clock / globe'])
   const visual=rect(el('aside svg'))
   if(visual.width<60||visual.height<52)fail.push(['chart too small',visual.width,visual.height])
   return {failed:fail,skin:root.dataset.idle,tone:root.dataset.glass,clock:el('.depart-time').textContent,lang:document.documentElement.lang}
  })
  if(d.failed.length)issues.push(JSON.stringify([name,w,h,d]))
  report.push([name,w,h,d.lang,d.skin,d.tone])
 }
 async function brand(){
  const m=fixture()
  m.ship={name:'Drake Corsair',makerKey:'drak',manufacturer:'Drake Interplanetary',nameEn:'Corsair',nameZh:'海盗船'}
  let seq=0
  const status=async kind=>host?host.send('status',{kind,paired:true}):page.evaluate(k=>link({kind:k,paired:true}),kind)
  await status('connected')
  for(let i=0;i<11;i++){
   m.frameSeq=++seq;m.timestamp=Date.now()
   if(host)host.frame(m)
   else await page.evaluate(e=>tm(e),m)
   await sample(75)
  }
  await page.locator('.cockpit:visible').first().waitFor()
  await sample(380)
  await status('waiting_game')
  await page.locator('.departure[data-idle-maker=drak]:visible').waitFor()
  assert.ok(await page.locator('.idle-maker:visible').count())
  await page.waitForFunction(()=>document.querySelector('.idle-maker img')?.naturalWidth>0)
  await sample(500)
 }
 await idle.waitFor()
 await sample(680)
 return {page,name,sample,set,snap,box,idle,brand,host,preferences,stop:async()=>{host?.stop();await page.close()}}
}
async function verify(browser,phone){
 const env=await install(browser,phone)
 const {page,name,sample,set,snap,box,idle,brand}=env
 try{
  const matrix=process.env.SL_FAST_ONLY?[]:sizes[name]
  for(const lang of ['zh','en'])for(const [theme,tone]of tones){
   await set(theme,tone,lang)
   if(lang==='zh'){
    const size=phone?[390,844]:[1366,768]
    await page.setViewportSize({width:size[0],height:size[1]})
    await snap(theme==='glass'?tone:theme)
    const state=()=>idle.evaluate(el=>getComputedStyle(el.querySelector('.idle-turn')).transform)
    const before=await state();let moved=before
    // During a batched QA run Windows may defer painting while loading fonts.
    for(let i=0;i<9&&moved===before;i++){await sample(190);moved=await state()}
    assert.notEqual(moved,before,'motion missing '+name+' '+tone)
   }
   for(const [w,h] of matrix)await box(w,h)
  }
  await page.setViewportSize({width:phone?926:1366,height:phone?428:768})
  for(const [h,m,t]of [[6,58,'graphite'],[7,0,'mist'],[18,58,'mist'],[19,0,'graphite']]){
   await page.evaluate(([h,m])=>localHour(h,m),[h,m])
   await set('glass','auto','zh',t)
  }
  await set('orbit')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForSelector('.departure[data-idle-quiet=true]')
  await sample(550)
  assert.equal(await idle.evaluate(el=>el.querySelector('aside').getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForSelector('.departure[data-idle-quiet=false]')
  await brand()
  await snap('last-drake')
  if(phone){
   await page.locator('.depart-time').tap()
   await page.waitForSelector('#actions:visible')
   await page.locator('#back').tap()
  }
  console.log('PASS',name,'rendered themes, clock transitions, reduced motion, brand continuity')
 }finally{await env.stop()}
}
async function demo(browser,phone){
 const env=await install(browser,phone)
 try{
  const {page,set,sample,brand,name}=env
  await sample(2250)
  await record(page,'idle-'+name,async()=>{
   await sample(4200)
   for(const [theme,tone]of tones.slice(1)){
    await set(theme,tone)
    await sample(theme==='briefing'?5100:3770)
   }
   await set('orbit');await sample(640);await brand();await sample(2800)
  })
 }finally{await env.stop()}
}
if(require.main===module)(async()=>{
 const b=await launch()
 try{
  for(const phone of [false,true]){
   if(process.env.SL_RECORD_REVIEW)await demo(b,phone)
   else await verify(b,phone)
  }
  if(report.length)fs.writeFileSync(path.join(out,'idle-layouts.json'),JSON.stringify({report,issues},null,2))
  if(issues.length)throw Error(JSON.stringify([...new Set(issues)].slice(0,12)))
  console.log('PASS',report.length,'viewport checks')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
module.exports={install,sizes,issues,tones}
