'use strict'
// Only a fake SDK object and isolated local displays. No keyboard bridge,
// game, payment page, microphone, network service or installed client.
const {launch,fixture,out}=require('./test-replay-platform.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {duty}=require('./test-replay-ui.cjs')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {commands,commandMap}=require('../MERIDIAN-1.2/app/src/telemetry/commands.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const ui=path.resolve('star-big-title-0.3.0/src/settings')
const checks=[],errors=[]
const record=require('./record-display.cjs'),film=process.argv.includes('--film')
const snap=(page,key)=>page.screenshot({path:path.join(out,'ground-'+key+'.png')})
const setup=page=>{
 page.setDefaultTimeout(6300)
 page.on('pageerror',e=>{console.error(e.stack?.slice(0,220));errors.push(e.message)})
 page.on('request',r=>{if(!/^(file:|blob:|data:|http:\/\/127\.0\.0\.1:)/.test(r.url()))errors.push('external request')})
}
function parked(){
 const m=fixture()
 m.context.armistice=true;m.context.gear='DEPLOYED';m.flags.landed=true
 Object.assign(m.flight,{speedMps:0,altitude:0,radarAltitude:0})
 return m
}
const special={actionName:'mobiglas',category:'player',holdable:false}
const mock=(m,actions=[special],status='OK',wallClock=false)=>{
 let now=Date.now(),seq=0
 const seen=[]
 const link={actionMetadata:{},stream:{},client:{
  listTriggerableActions(_,md,opts,cb){cb(null,{actions})},
  triggerGameAction(req,md,opts,cb){seen.push(req);cb(null,{status:'TRIGGER_GAME_ACTION_STATUS_'+status})}
 }}
 // Timers may coalesce on busy build machines. UI and guard share wall
 // time when testing clicks; pure logic still has a deterministic clock.
 const cmd=commands(()=>link,wallClock?Date.now:()=>now)
 const tick=(ms=0)=>{now+=ms;m.frameSeq=String(++seq);m.timestamp=Date.now();cmd.frame(m);return m}
 return {cmd,tick,seen,init:async()=>{tick();await Promise.resolve();tick(1)}}
}
async function contract(){
 const real=new Set(['mobiglas']),other=new Set(['v_set_refuel_mode','mobiglas_hold','vehicle_repair','mobile'])
 assert.equal(commandMap(parked(),real).mobiglas,'mobiglas')
 assert.equal(commandMap(parked(),other).mobiglas,undefined)
 for(const [key,fields] of Object.entries({
  role:{role:'CAPTAIN'},seat:{motion:'ON_FOOT'},menu:{menuOpen:true},unknown:{menuOpen:undefined},land:{landedKnown:false},game:{game:'LOADING'}
 })){
  const m=parked();Object.assign(m.context,fields);assert.equal(commandMap(m,real).mobiglas,undefined,key)
 }
 const flight=parked();flight.flags.landed=false;assert.equal(commandMap(flight,real).mobiglas,undefined)
 const qt=parked();qt.quantum={state:'TRAVELING'};assert.equal(commandMap(qt,real).mobiglas,undefined)
 for(const category of [null,'','vehicle','player_other']){
  const m=parked(),sample=mock(m,[{...special,category}]);await sample.init()
  assert.equal(await sample.cmd.press('mobiglas',m.control.token),'UNAVAILABLE')
  assert.equal(sample.seen.length,0)
 }
 for(const status of ['OK','MAP_INACTIVE','FILTERED','RATE_LIMITED','UNKNOWN_ACTION','FAILED']){
  const m=parked(),a=mock(m,[special],status);await a.init()
  assert.equal(await a.cmd.press('mobiglas',m.control.token),status)
  a.tick(600);assert.equal(await a.cmd.press('mobiglas',m.control.token),'RATE_LIMITED')
  const old=m.control.token
  a.tick(4100);assert.equal(await a.cmd.press('mobiglas',old),'STALE')
  m.flags.landed=false;a.tick(50)
  assert.equal(await a.cmd.press('mobiglas',m.control.token),'UNAVAILABLE')
  assert.deepEqual(a.seen,[{actionName:'mobiglas'}])
 }
 checks.push({type:'actions',public:'player / mobiglas',serviceActions:0,retries:0,statuses:6})
}
async function credits(browser){
 const page=await browser.newPage({viewport:{width:1332,height:866}});setup(page)
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(ui,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 try{
  await page.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
  await page.addInitScript(duty)
  await page.exposeFunction('reviewHost',()=>null)
  await page.goto(pathToFileURL(path.join(ui,'index.html')).href);await page.evaluate(()=>document.fonts.ready)
  await page.keyboard.press('Escape')
  const btn=page.locator('#credits .sl-tip-link')
  assert.equal(await btn.isVisible(),false)
  assert.equal(await page.locator('#welcome .sl-tip-link,#hero .sl-tip-link').count(),0)
  await page.evaluate(()=>{window.opens=[];window.latitude.external=async id=>{opens.push(id);return true}})
  // Credits moved under Help. Open both levels using their visible controls.
  await page.locator('#pages > [data-page=help]').click()
  await page.locator('#section-tabs [data-page=credits]').click()
  await btn.waitFor({state:'visible'})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForTimeout(520)
  for(const lang of ['zh','en']) for(const [theme,tone] of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
   await page.evaluate(([l,t,c])=>{settings.change('language',l);settings.change('glassTone',c);settings.change('theme',t)},[lang,theme,tone])
   for(const [width,height] of [[860,580],[1320,832]]){
    await page.setViewportSize({width,height})
    await btn.evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(180)
    const data=await btn.evaluate(el=>{const r=el.getBoundingClientRect();return {hit:el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),inside:r.right<=innerWidth&&r.bottom<=innerHeight,overflow:el.scrollWidth-el.clientWidth,label:el.innerText}})
    checks.push({type:'credits',lang,theme,tone,width,...data})
    assert.match(data.label,lang==='zh'?/充电/:/Bilibili/)
    if(width>1000&&lang==='zh')await snap(page,'credits-'+theme+'-'+tone)
   }
  }
  assert.deepEqual(await page.evaluate(()=>opens),[])
  await btn.click()
  assert.deepEqual(await page.evaluate(()=>opens),['home'])
  assert.equal(require('../star-big-title-0.3.0/src/links.json').home,'https://space.bilibili.com/395248170')
 }finally{await page.close()}
}
async function panel(browser,phone,lang='zh'){
 const prefix=(phone?'phone':'display')+'-'+lang
 const page=await browser.newPage({viewport:phone?{width:926,height:428}:{width:1366,height:768},hasTouch:phone,deviceScaleFactor:1})
 setup(page)
 let host,timer,allowed=true
 const m=parked(),fake=mock(m,[special],'OK',true)
 await fake.init()
 const press=(key,token)=>fake.cmd.press(key,token)
 const click=sel=>phone?page.locator(sel).first().tap():page.locator(sel).first().click()
 const wait=ms=>page.waitForTimeout(ms)
 try{
  if(phone){
   host=new MobileHost({permitted:()=>allowed,press,state:()=>({unit:'phone',kind:'connected',tour:false,demo:false,displayPrefs:{boot:0,language:lang,pilotTour:false,phonePage:'auto'}})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   timer=setInterval(()=>host.frame(fake.tick(90)),90)
   await page.goto(host.invite().url);await page.waitForSelector('#link.ready',{state:'attached',timeout:9500})
  }else{
   await page.exposeFunction('desktopPress',press)
   await page.addInitScript(()=>{
    window.monitor={onHardware(){},onControl:f=>window.control=f,onTelemetry:f=>window.tm=f,onVoice(){},
     onTelemetryStatus:f=>window.link=f,press:(k,v)=>window.desktopPress(k,v),report(){}}
    window.displaySettings={listen:f=>window.pref=f}
   })
   await page.goto(pathToFileURL(path.resolve('MERIDIAN-1.2/app/src/renderer/index.html')).href+'?boot=0&lang='+lang+'&shift=off')
   await page.evaluate(l=>{control({visible:true,steady:true,displayPrefs:{desktopPage:'auto',language:l,pilotTour:false}});link({kind:'connected'})},lang)
   timer=setInterval(()=>page.evaluate(x=>tm(x),fake.tick(100)).catch(()=>{}),100)
  }
  await page.waitForSelector('.cockpit:visible');await wait(1540)
  const option=i=>'.service-sheet:visible .ground-options button:nth-child('+i+')'
  const exercise=async()=>{
   if(film)await wait(750)
   if(lang==='en'){
    await click('[data-key=ctrl]:visible,.native-keys:visible')
    await wait(210);await click('.ground-help:visible')
   }else await click('.service-guide:visible')
   await page.waitForSelector(option(2));await wait(250)
   assert.equal(await page.locator('.svc-toggle,.svc-arm').count(),0)
   assert.equal(await page.locator('.service-sheet:visible main button').count(),3)
   assert.equal(fake.seen.length,0)
   await snap(page,prefix+'-direct')
   if(film)await wait(710)
   const pick=lang==='en'?1:phone?2:3
   await click(option(pick));await wait(420)
   assert.deepEqual(fake.seen,[{actionName:'mobiglas'}])
   const line=page.locator('.service-sheet:visible footer')
   assert.match(await line.innerText(),/已发送|request sent/i)
   await snap(page,prefix+'-receipt')
   if(film)await wait(925)
   await click(option(pick===3?1:3));await wait(240)
   assert.equal(fake.seen.length,1)
   await page.waitForFunction(()=>[...document.querySelectorAll('.service-sheet:not([hidden]) footer')].some(x=>/核对费用|review the quote/i.test(x.innerText)))
   await wait(film?860:160)
   await snap(page,prefix+'-after')
  }
  if(film&&lang==='zh'){
   await record(page,'ground-direct-'+prefix,exercise)
   // The recorder encodes synchronously and can pause our synthetic frame
   // producer past its stale threshold. The real UI correctly closes then.
   await wait(610)
   if(!await page.locator('.service-sheet:visible').count()){
    await click('.service-guide:visible');await wait(180)
   }
  }else await exercise()
  const sizes=phone?[[390,844],[360,800],[720,720],[850,360],[1060,630]]:[[1366,768],[1280,1024],[960,1080]]
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});await wait(340)
   const info=await page.locator('.service-sheet:visible').evaluate(el=>{
    const box=el.querySelector('section').getBoundingClientRect()
    const over=[...el.querySelectorAll('button,header,main,footer,p')].filter(e=>e.getClientRects().length).map(e=>e.scrollWidth-e.clientWidth)
    const main=el.querySelector('main')
    return {inside:box.left>=-1&&box.right<=innerWidth+1&&box.top>=-1&&box.bottom<=innerHeight+1,overflow:Math.max(...over),scroll:main.scrollHeight-main.clientHeight}
   })
   checks.push({type:prefix,width,height,...info})
   if(width===390||width===1366||width===850)await snap(page,prefix+'-'+width)
  }
  if(phone){
   allowed=false;await wait(550)
   assert.match(await page.locator('.service-sheet:visible footer').innerText(),/只读模式|Read only/)
   await click(option(1));await wait(200);assert.equal(fake.seen.length,1)
   await snap(page,prefix+'-readonly')
  }else{
   await page.locator('.service-sheet:visible header button').click();await wait(180)
   await click('.service-guide:visible');await wait(240)
   await page.waitForFunction(()=>[...document.querySelectorAll('.service-sheet:not([hidden]) footer')].some(x=>/点一项|Tap once/.test(x.innerText)))
   await wait(240);await click(option(2));await wait(230)
   assert.equal(fake.seen.length,2)
   m.flags.landed=false;await wait(330)
   assert.match(await page.locator('.service-sheet:visible footer').innerText(),/请先着陆|Land and stay/)
   await click(option(1));assert.equal(fake.seen.length,2)
   await snap(page,prefix+'-air')
  }
 }catch(e){
  await snap(page,prefix+'-error').catch(()=>{})
  throw e
 }finally{clearInterval(timer);host?.stop();await page.close()}
}
async function main(){
 await contract()
 const only=process.argv.slice(2).find(x=>!x.startsWith('--'))
 if(only==='logic')return console.log('ground logic ok')
 const b=await launch()
 try{
  for(const [key,fn] of [['phone',()=>panel(b,true)],['display',()=>panel(b,false)],['phone-en',()=>panel(b,true,'en')],['display-en',()=>panel(b,false,'en')],['credits',()=>credits(b)]]){
   if(!only||key===only)await fn()
  }
 }finally{
  await b.close()
  fs.writeFileSync(path.join(out,'ground-'+(only||'all')+'.json'),JSON.stringify({checks,errors},null,2))
 }
 const bad=checks.filter(x=>x.inside===false||x.hit===false||x.overflow>2)
 console.log(JSON.stringify({checks:checks.length,errors,bad}))
 assert.equal(errors.length+bad.length,0)
}
main().catch(e=>{console.error(e);process.exitCode=1})
