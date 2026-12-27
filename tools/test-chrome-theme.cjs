'use strict'
// Browser-only review. The real renderer runs with a dummy display bridge and
// synthetic invitations. No tokens, game, pairing server or personal settings.
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {watch}=require('../star-big-title-0.3.0/src/chrome-watch.cjs')
const prefs=require('../MERIDIAN-1.2/app/src/renderer/panel-chrome.js')
const {launch,out,panelSrc}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const record=require('./record-display.cjs')
const root=path.resolve('star-big-title-0.3.0/src/settings')
const fixture=path.join(panelSrc,'renderer')
const film=process.argv.includes('--film'),errors=[],checks=[]
const tones=[
 {theme:'orbit',glassTone:'mist',id:'orbit'},
 {theme:'glass',glassTone:'mist',id:'mist'},
 {theme:'glass',glassTone:'graphite',id:'graphite'},
 {theme:'glass',glassTone:'planet',id:'planet'},
 {theme:'briefing',glassTone:'mist',id:'briefing'}
]
const url=file=>pathToFileURL(file).href
const wait=(page,ms)=>page.waitForTimeout(ms)
const shot=(page,name)=>page.screenshot({path:path.join(out,'chrome-'+name+'.png')})
function testNative(){
 let style=tones[1],hue,band
 const w=Object.assign(new EventEmitter(),{setTitleBarOverlay:x=>band=x,setBackgroundColor:x=>hue=x,isDestroyed:()=>false})
 watch(w,()=>({...prefs.palette(style),height:44}))
 for(const x of tones){
  style=x;w.emit('focus')
  assert.equal(band.color,'#00000000');assert.equal(hue,prefs.palette(style).color);assert.equal(band.symbolColor,prefs.palette(style).symbolColor)
  assert.equal(band.height,44)
 }
 w.emit('closed');assert.equal(w.listenerCount('focus'),0)
 prefs.watch(w,()=>style)
 for(const x of tones){
  style=x;w.emit('focus')
  assert.equal(band.color,'#00000000');assert.equal(hue,prefs.palette(style).color);assert.equal(band.symbolColor,prefs.palette(style).symbolColor)
  assert.equal(band.height,34)
  assert.deepEqual(Object.keys(prefs.query({...x,language:'zh',fakeCredential:'QA'})).sort(),['glassTone','lang','theme'])
 }
 w.emit('closed');assert.equal(w.listenerCount('focus'),0)
 for(const hour of [0,6,7,18,19,23])assert.equal(prefs.palette({theme:'glass',glassTone:'auto'},hour).tone,hour<7||hour>=19?'graphite':'mist')
}
function track(page){
 page.setDefaultTimeout(4800)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,300))})
 page.on('requestfailed',r=>{if(!r.url().includes('favicon'))errors.push(path.basename(r.url())+' '+r.failure().errorText)})
}
async function timedSample(page){
 const frames=path.join(out,'capture','chrome-marks')
 fs.mkdirSync(frames,{recursive:true})
 let cursor=0
 for(const tone of tones){
  await page.evaluate(async({theme,glassTone})=>{
   window.settings.change('glassTone',glassTone)
   window.settings.change('theme',theme)
   document.querySelector('#sl-reveal').click()
   const pause=()=>{
    window.timelineMarks=document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().duration))
    for(const a of timelineMarks){a.pause();a.currentTime=0}
   }
   pause()
   await new Promise(r=>requestAnimationFrame(r))
   pause()
  },tone)
  for(let i=0;i<90;i++){
   await page.evaluate(ms=>{for(const a of timelineMarks)a.currentTime=ms},i*1000/30)
   await page.screenshot({path:path.join(frames,String(cursor++)+'.jpg'),type:'jpeg',quality:93})
  }
  await page.keyboard.press('Escape')
 }
 require('node:child_process').execFileSync('ffmpeg',['-v','error','-nostdin','-y','-framerate','30','-i','%d.jpg','-frames:v',String(cursor),'-an','-c:v','libx264','-threads','4','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'chrome-marks.mp4')],{cwd:frames})
}
async function desk(browser){
 const page=await browser.newPage({viewport:{width:1280,height:820},deviceScaleFactor:1})
 track(page)
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(root,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 await page.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
 assert(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('chrome-theme.css'))
 await page.addInitScript(duty)
 await page.exposeFunction('reviewHost',()=>null)
 await page.goto(url(path.join(root,'index.html')))
 await page.locator('#sl-reveal').waitFor({state:'attached'})
 await page.evaluate(()=>document.fonts.ready)
 const start=theme=>page.evaluate(({theme,glassTone})=>{
  window.settings.change('glassTone',glassTone)
  window.settings.change('theme',theme)
  document.querySelector('#sl-reveal').click()
 },theme)
 const skip=()=>page.keyboard.press('Escape')
 await skip()
 if(process.argv.includes('--timed'))await timedSample(page)
 if(film)await record(page,'chrome-launch',async()=>{
  for(const tone of tones){await start(tone);await wait(page,3090)}
 })
 for(const tone of tones){
  await start(tone)
  await page.waitForSelector('#sl-opening')
  const report=await page.evaluate(()=>{
   const bar=document.querySelector('.window-bar'),s=getComputedStyle(bar)
   const icons=[...document.querySelectorAll('.window-bar>.sl-wordmark,#rail .brand>.sl-wordmark')]
   return {bare:icons.length===2&&icons.every(el=>!el.querySelector('rect')&&el.getBBox().width>60&&getComputedStyle(el).boxShadow==='none'),skin:document.documentElement.dataset.skin,bg:s.backgroundColor,head:parseFloat(s.height),
    strokes:document.querySelectorAll('#sl-opening [pathLength]').length,
    live:document.querySelector('#console').getAnimations().length,
    space:innerWidth-document.querySelector('#status').getBoundingClientRect().right}
  })
  const expected=prefs.palette(tone).color.slice(1).match(/../g).map(x=>parseInt(x,16))
  assert.equal(report.bg,'rgb('+expected.join(', ')+')')
  assert(report.bare);assert.equal(report.head,44);assert.equal(report.skin,tone.theme);assert.equal(report.strokes,5)
  assert(report.live>=1&&report.space>=145)
  await page.evaluate(()=>{for(const a of [...document.querySelector('#sl-opening').getAnimations({subtree:true}),...document.querySelector('#console').getAnimations()]){a.pause();a.currentTime=1090}})
  await shot(page,tone.id+'-mark')
  if(process.argv.includes('--diag')&&tone.id==='orbit'){
   for(const ms of [1250,1390,1470,1520,1580,1630,1700,1740,1820,2000]){
    const probe=await page.evaluate(ms=>{
     const root=document.querySelector('#console')
     for(const a of [...document.querySelector('#sl-opening').getAnimations({subtree:true}),...root.getAnimations()]){a.pause();a.currentTime=ms}
     return [getComputedStyle(root).clipPath,getComputedStyle(root).opacity,getComputedStyle(document.querySelector('.sl-open-emblem')).opacity]
    },ms)
    await shot(page,'demo-'+ms)
    console.log(ms,...probe)
   }
  }
  await skip()
  assert.equal(await page.locator('#sl-opening').count(),0)
  await wait(page,225)
  await shot(page,tone.id+'-main')
  await start(tone)
  await page.evaluate(()=>document.querySelector('#support').showModal())
  await wait(page,305)
  assert.equal(await page.locator('#sl-opening').count(),0)
  await shot(page,tone.id+'-support')
  await page.evaluate(()=>document.querySelector('#support').close())
  checks.push({panel:'main',tone:tone.id,...report})
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await start(tones[1]);assert.equal(await page.locator('#sl-opening').count(),0)
 await page.close()
}
function initAux(){
 const listeners=[]
 window.displaySettings={listen:f=>listeners.push(f)}
 window.applyTone=x=>listeners.forEach(f=>f({...x,language:new URLSearchParams(location.search).get('lang')}))
 window.actions=[]
 window.pairing={listen:cb=>window.renderPair=cb,act:(...args)=>actions.push(args)}
 window.telemetrySettings={save:async()=>{actions.push('save');return 'invalid'},clear:async()=>{actions.push('clear');return 'ok'}}
 window.pairFixture=phase=>{
  const base={choices:[{name:'Wi-Fi',address:'192.0.2.16'}],current:'192.0.2.16',selected:0,sequence:8}
  const invite={address:'http://192.0.2.16:4178',expires:Date.now()+107000,modules:Array.from({length:41},(_,i)=>Array.from({length:41},(_,j)=>((i*23+j*41+i*j)%17)>8))}
  window.renderPair({...base,...(['compare','scan','replace'].includes(phase)?invite:{}),
   ...(phase==='compare'?{compare:'3806',compareUntil:Date.now()+41000}:{}),
   ...(phase==='replace'?{replacing:true,known:true}:{}),
   ...(phase==='online'?{active:true,known:true,canTouch:true,verified:true,slots:[{unit:'phone',active:true},{unit:'desktop'}]}:{}),
   ...(phase==='hold'?{known:true}:{}),
   ...(phase==='error'?{error:'QA · Test environment'}:{})})
 }
}
async function aux(browser){
 for(const ui of ['zh','en']){
  const page=await browser.newPage({viewport:{width:856,height:526},deviceScaleFactor:1})
  track(page);await page.addInitScript(initAux)
  await page.goto(url(path.join(fixture,'pair.html'))+'?lang='+ui)
  await page.evaluate(()=>document.fonts.ready)
  const set=(tone,phase)=>page.evaluate(({tone,phase})=>{window.applyTone(tone);window.pairFixture(phase)},{tone,phase})
  if(film&&ui==='zh')await record(page,'chrome-pair',async()=>{
   for(const tone of tones){
    await set(tone,'compare');await wait(page,1200);await set(tone,'online');await wait(page,1580)
   }
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await wait(page,220)
  for(const tone of tones){
   for(const phase of ['wait','scan','replace','compare','online','hold','error']){
    await set(tone,phase)
    const report=await page.evaluate(()=>{
     const css=getComputedStyle(document.documentElement)
     const section=document.querySelector('section').getBoundingClientRect(),footer=document.querySelector('footer').getBoundingClientRect()
     const visible=[...document.querySelectorAll('button,select')].filter(e=>e.getClientRects().length)
     return {lang:window.StarDisplay.en?'en':'zh',tab:getComputedStyle(document.querySelector('#role0')).backgroundColor,phase:document.body.dataset.state,theme:document.documentElement.dataset.theme,top:css.getPropertyValue('--top').trim(),gap:footer.top-section.bottom,
      clipped:visible.filter(e=>e.offsetWidth+2<e.scrollWidth||e.getBoundingClientRect().bottom>innerHeight+1||e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id),
      selected:document.querySelector('#periods [aria-checked=true]')?.id,
      commands:actions.length}
    })
    checks.push({panel:'pair',tone:tone.id,ui,...report})
    assert.equal(report.lang,ui);assert.notEqual(report.tab,'rgba(0, 0, 0, 0)');assert.equal(report.theme,prefs.palette(tone).tone)
    assert.equal(report.top,prefs.palette(tone).color)
    assert.equal(report.commands,0);assert.equal(report.phase,phase)
    if(report.clipped.length||report.gap < -1)console.warn(tone.id,ui,phase,report.clipped,report.gap)
    if(phase==='online')assert.equal(report.selected,'always')
    if(phase==='online'||ui==='zh'&&phase==='compare')await shot(page,'pair-'+tone.id+'-'+ui+'-'+phase)
   }
  }
  await set(tones[1],'online')
  await page.locator('#readOnly').click()
  assert.deepEqual(await page.evaluate(()=>actions),[])
  await page.locator('#done').click()
  assert.deepEqual(await page.evaluate(()=>actions),[['finish',{sequence:8,period:'readOnly'},0]])
  await page.setViewportSize({width:546,height:457})
  await page.goto(url(path.join(fixture,'settings.html'))+'?lang='+ui)
  for(const tone of tones){
   await page.evaluate(t=>applyTone(t),tone)
   if(ui==='zh')await shot(page,'telemetry-'+tone.id)
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),prefs.palette(tone).tone)
   assert.equal(await page.evaluate(()=>actions.length),0)
   assert.equal(await page.evaluate(()=>document.querySelector('#key').type),'password')
   checks.push({panel:'telemetry',tone:tone.id,ui})
  }
  await page.close()
 }
}
;(async()=>{
 testNative()
 const b=await launch()
 try{
  if(!process.argv.includes('--aux'))await desk(b)
  if(!process.argv.includes('--desk'))await aux(b)
  fs.writeFileSync(path.join(out,'chrome-checks.json'),JSON.stringify({errors,checks},null,2))
  assert.deepEqual(errors,[])
  assert.deepEqual(checks.filter(x=>x.clipped?.length||x.gap < -1),[])
  console.log('PASS native chrome +',checks.length,'display and action checks')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
