'use strict'
// Desktop renderer with simulated preload frames. No game, microphone or
// keyboard injection. The recording path only sees this detached Chromium tab.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const app=path.resolve('MERIDIAN-1.2/app/src')
const home=path.resolve('out/qa1226/mission-ground-050')
const out=process.env.SL_QA_CAPTURE||path.join(home,'qa')
fs.mkdirSync(out,{recursive:true});process.env.SL_QA_CAPTURE=out
const {fixture}=require('./test-replay-platform.cjs')
const record=require('./record-display.cjs')
const {walkingArea}=require(path.join(app,'telemetry/flight-model.cjs'))._internals
const recordMode=process.argv.includes('--record'),reference=process.argv.includes('--reference')
const titles={orison:'从九尾手中夺回平台',tsg:'Seeking Tactical Strike Group',onyx:'Jorrit Dossier: Onyx Personnel Files',hathor:'研究需要关键资源'}
const errors=[],phases=[],log=[],reports=[]
let seq=0
function model(onFoot){
 const m=fixture()
 if(onFoot){
  m.ship=m.flight=null;m.defense={}
  m.flags={hasVehicle:false,onFoot:true}
  m.context={game:'IN_GAME',motion:'ON_FOOT',op:'',role:''}
  m.location={map:{system:'stanton',body:'Crusader',city:'Orison',place:'Orison',zh:'奥里森'},walkingArea:walkingArea({hierarchy:[{displayName:'Cloudview Center'}]})}
 }
 return m
}
async function prepare(browser,onFoot,calm=false){
 const p=await browser.newPage({viewport:{width:recordMode?1536:1280,height:recordMode?864:720},reducedMotion:calm?'reduce':'no-preference'})
 p.setDefaultTimeout(5200)
 p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.stack?.slice(0,175))})
 p.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))errors.push('external')})
 if(reference)for(const f of ['mission-film.js','strike-brief.js','story-player.js']){
  await p.route('**/v5/'+f,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(home,'original-'+f))}))
 }
 await p.addInitScript(()=>{
  window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,report(){},manualControl:()=>{throw Error('unexpected control')}}
  window.displaySettings={listen:cb=>window.pref=cb}
 })
 await p.goto(pathToFileURL(path.join(app,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
 await p.evaluate(m=>{
  window.sampleModel=m
  window.log=[]
  control({visible:true,steady:false,displayPrefs:{boot:0,pilotTour:false,captainTour:false,desktopPage:'auto',qvTrigger:'contract',nyxBriefing:true,missionBriefings:true}})
  link({kind:'connected'})
  let n=0,last=''
  window.send=()=>tm({...sampleModel,frameSeq:String(++n),timestamp:Date.now()})
  send();window.timer=setInterval(send,85)
  window.activeFilm=()=>SLMissionFilm.current||StrikeBrief.current
  window.read=()=>{
   const a=activeFilm()
   if(!a)return null
   const r=a.root,b=r.getBoundingClientRect(),s=getComputedStyle(r)
   return {id:a.id||'tsg',phase:r.dataset.flight,ground:r.dataset.ground||'',time:Math.round(a.time),paused:a.paused,light:!!r.querySelector('.sl-walk-transmission'),left:b.x,top:b.y,w:b.width,h:b.height,opacity:+s.opacity,clip:s.clipPath}
  }
  function trace(){
   const a=activeFilm(),phase=a?.root.dataset.flight||'none'
   if(last!==phase){window.log.push({phase,at:performance.now(),time:a?.time});last=phase}
   requestAnimationFrame(trace)
  }
  trace()
 },model(onFoot))
 await p.waitForSelector(onFoot?'.ground-nav:not([hidden]) .foot-plan:visible':'#phone-map:visible')
 await p.waitForTimeout(650)
 return p
}
async function exercise(p,id,ground,calm=false,term='natural'){
 const title=titles[id],briefSeq=++seq,w=ms=>p.waitForTimeout(ms)
 const info=()=>p.evaluate(()=>window.read())
 const empty=()=>p.waitForFunction(()=>!activeFilm()&&!document.querySelector('.sl-mission-film,.sb-cinema,.sl-walk-transmission'))
 const waitPhase=step=>p.waitForFunction(x=>activeFilm()?.root.dataset.flight===x,step)
 const snap=label=>p.screenshot({path:path.join(out,[ground?'walk':'flight',id,label].join('-')+'.png')})
 await p.evaluate(({title,briefSeq})=>{
  window.log.length=0;sampleModel.contract={id:String(9770+briefSeq),active:true,tracked:true,title,completed:0,total:2,briefSeq,trackedMs:44999};send()
 },{title,briefSeq})
 await w(260);assert.equal(await info(),null,id+' must not start 1 ms early')
 const launch=async()=>{
  await p.evaluate(()=>{sampleModel.contract.trackedMs=45000;send()})
  await p.waitForFunction(()=>!!activeFilm())
 }
 const row={id,ground,calm,term,before:44999,trigger:45000};reports.push(row)
 const play=async()=>{
  if(recordMode)await w(1160)
  await launch()
  if(!calm&&!reference){
   await waitPhase('enter')
   await p.waitForFunction(()=>activeFilm()?.root?.getAnimations().some(a=>a.effect.getKeyframes().length>1&&a.effect.getKeyframes()[0].clipPath))
   row.initial=await p.evaluate(()=>{
    const r=activeFilm().root
    const motion=r.getAnimations().find(a=>a.effect.getKeyframes()[0].clipPath)
    const frames=motion.effect.getKeyframes()
    const start=new DOMMatrix(frames[0].transform)
    const anchor=document.querySelector(r.dataset.ground?'.ground-nav .foot-plan':'#phone-map').getBoundingClientRect()
    return {count:frames.length,curve:motion.effect.getTiming().easing,duration:motion.effect.getTiming().duration,
       delta:[start.e+innerWidth*.5-anchor.left-anchor.width*.5,start.f+innerHeight*.5-anchor.top-anchor.height*.5],scale:start.a}
   })
   assert.ok(row.initial.delta.every(v=>Math.abs(v)<.12),JSON.stringify(row.initial))
   assert.equal(row.initial.duration,ground?1370:1680);assert.equal(row.initial.count,ground?17:2)
   if(term==='reverse'){
    await w(415);await p.evaluate(()=>activeFilm().close())
    await empty();return
   }
   await w(430)
   row.middle=await info()
   assert.equal(row.middle.id,id);assert.equal(row.middle.time,0)
   assert.equal(row.middle.ground,ground?'true':'');assert.equal(row.middle.light,ground)
   if(!recordMode&&term==='natural')await snap('in')
  }
  await waitPhase('play');await w(recordMode?1810:145)
  row.full=await info()
  assert.equal(row.full.id,id)
  assert.equal(row.full.light,false)
  assert.equal(Math.round(row.full.w),p.viewportSize().width)
  assert.equal(Math.round(row.full.h),p.viewportSize().height)
  if(term==='emergency'){
   await p.evaluate(()=>{SLStories.tick(sampleModel,{urgent:true})})
   assert.equal(await info(),null);return
  }
  if(!recordMode){
   await p.evaluate(()=>activeFilm().root.querySelector('[data-cmd=pause]').click())
   const a=await info();await w(135);const b=await info()
   assert.ok(a.paused&&b.paused&&b.time===a.time)
   await p.evaluate(()=>activeFilm().root.querySelector('[data-cmd=pause]').click())
  }
  await p.evaluate(()=>activeFilm().close());await empty()
  if(recordMode)await w(910)
 }
 if(recordMode&&term==='outro'){
  await launch();await waitPhase('play')
  await p.evaluate(()=>activeFilm().jump(activeFilm().duration-3050))
  await record(p,'03-'+id+'-end',async()=>{await waitPhase('hold');await empty();await w(850)})
 }else if(recordMode){
  await record(p,(ground?'01-':'02-')+id+'-'+(ground?'walk':'flight'),play)
 }else if(term==='natural'){
  await launch();await waitPhase('enter');await w(475);await snap('in')
  const m=await info();assert.equal(m.light,ground);assert.equal(m.time,0)
  await waitPhase('play')
  await p.evaluate(()=>activeFilm().jump(activeFilm().duration-320))
  await waitPhase('hold')
  const c=await info();await w(810);const d=await info()
  assert.equal(c.time,d.time);assert.equal(d.phase,'hold')
  await waitPhase('leave');await w(535)
  const e=await info();assert.equal(e.light,ground);assert.equal(e.time,c.time)
  await snap('out');await empty()
 }else await play()
 await w(275);assert.equal(await info(),null,'contract sequence replayed')
 assert.equal(await p.locator('.sl-walk-transmission').count(),0)
 row.phases=await p.evaluate(()=>window.log)
 if(['natural','outro'].includes(term)){
  const find=k=>row.phases.find(e=>e.phase===k)
  row.holdMs=find('leave').at-find('hold').at
  assert.ok(row.holdMs>=960&&row.holdMs<1390)
 }
 if(ground)await p.waitForSelector('.ground-nav .foot-plan:visible')
 console.log(id,ground?'ground':'flight',term,'pass')
}
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 try{
  let p=await prepare(b,true)
  if(recordMode){
   await exercise(p,'orison',true,false,'manual')
   if(!reference)await exercise(p,'tsg',true,false,'outro')
  }else{
   for(const id of ['orison','tsg'])await exercise(p,id,true,false,'natural')
   await exercise(p,'hathor',true,false,'manual')
   await exercise(p,'onyx',true,false,'reverse')
   await exercise(p,'orison',true,false,'emergency')
   await exercise(p,'tsg',true,false,'emergency')
  }
  await p.close()
  if(!reference){
   p=await prepare(b,false)
   await exercise(p,'orison',false,false,'manual')
   if(!recordMode)await exercise(p,'tsg',false,false,'manual')
   await p.close()
   if(!recordMode){
    p=await prepare(b,true,true)
    await exercise(p,'orison',true,true,'manual')
    await exercise(p,'tsg',true,true,'manual')
    await p.close()
   }
  }
  assert.deepEqual(errors,[])
 }finally{
  fs.writeFileSync(path.join(out,'ground-check.json'),JSON.stringify({reports,errors},null,2))
  await b.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
