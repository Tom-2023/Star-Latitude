'use strict'
// Chromium loads the real settings modules in memory. Calls use the real main
// entry's preload methods from test-workshop-release, with no real desktop.
const {mainFixture}=require('./test-workshop-release.cjs')
const {launch,fixture,panelSrc,out}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {test}=require('node:test')
const root=path.resolve('star-big-title-0.3.0/src/settings')
const proof=path.join(out,'workshop'),story=require('./community/example-story.json')
test('release workshop boundary, plus sound settings and live HUD if the workshop is enabled',async t=>{
 fs.mkdirSync(proof,{recursive:true})
 const qa=mainFixture(t)
 await qa.start()
 const {settings,latitude}=qa.settings
 // As in test-workshop-release, a paused workshop must be absent at every
 // public boundary. Keep the full interactive test below for workshop builds.
 if(!('workshop' in settings)){
  assert.equal(qa.handlers.has('workshop'),false)
  assert.equal('workshop' in latitude,false)
  for(const name of ['index.html','console.js','view.js']){
   const file=fs.readFileSync(path.join(root,name),'utf8')
   assert.doesNotMatch(file,/data-(?:page|topic)=["']workshop|src=["'][^"']*workshop|(?:import|require).*workshop[.-]/i,name)
  }
  assert.equal(typeof settings.change,'function')
  assert.ok(await settings.state())
  return
 }
 assert.equal(await latitude.proceed('本软件完全免费'),true)
 await settings.change('titlesEnabled',false);await settings.change('boot',0)
 await settings.change('pilotTour',false);await settings.change('alertVolume',0)
 const {scenes,...base}=story
 const a={...base,title:'本地测试 · 收起提示',kind:'sound',audio:{alert:'gearUp',pcm:Buffer.alloc(1600).toString('base64')}}
 assert.equal((await settings.workshop('save',{work:a})).work.kind,'sound')
 await settings.setAlertClip('gearUp','level',42)
 const errors=[],calls=[],refresh=[],packets=[],trace=[]
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(root,'view.js')],bundle:true,format:'esm',write:false,legalComments:'inline',minify:true,target:'chrome140'})
 const browser=await launch()
 t.after(async()=>browser.close())
 async function create(width,height){
  const p=await browser.newPage({viewport:{width,height}})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route(/^https?:/,route=>{errors.push('unexpected network access');return route.abort()})
  return p
 }
 const page=await create(1500,1100)
 await page.exposeFunction('reviewHost',()=>null)
 await page.exposeFunction('consoleRequest',(op,args)=>{
  assert.ok(['workshop','alertClips','setAlertClip','state','change','licenses'].includes(op))
  if(op==='workshop')assert.ok(['list','get','save','flag','applySound'].includes(args[0]))
  calls.push(op==='workshop'?args[0]:op)
  return settings[op](...args)
 })
 // Keep only non-workshop panels (updates, account, diagnostics) on the fixture.
 await page.addInitScript(duty)
 await page.addInitScript(()=>{
  const install=()=>{
   if(!window.settings)return
   for(const m of ['workshop','alertClips','setAlertClip','state','change','licenses'])
    window.settings[m]=(...args)=>window.consoleRequest(m,args)
   window.settings.onAlertLibraryChanged=cb=>window.qaAlertUpdate=cb
  }
  install();document.addEventListener('readystatechange',install,{once:true})
 })
 settings.onAlertLibraryChanged(()=>refresh.push(page.evaluate(()=>window.qaAlertUpdate())))
 await page.route('**/settings/bundle.js',route=>route.fulfill({contentType:'text/javascript',body:text}))
 await page.goto(pathToFileURL(path.join(root,'index.html')).href)
 const click=s=>page.locator(s).first().click()
 const shot=(p,id)=>p.screenshot({path:path.join(proof,'bridge-'+id+'.png')})
 const tab=n=>click('#pages [data-page="'+n+'"]')
 const wk=n=>page.locator('#workshop [data-wk="'+n+'"]').first()
 const confirm=()=>page.locator('.wk-confirm[open] button').nth(1).click()
 const gear='[data-edit-sound="gearUp"]'
 const home=async()=>{
  await tab('alerts')
  await click('#alerts [data-section="2"]')
  await page.locator(gear).waitFor()
  await page.waitForTimeout(380)
  return page.locator(gear).textContent()
 }
 try{
  await page.waitForSelector('#pages [data-page=workshop]')
  await page.keyboard.press('Escape')
  const before=await home()
  assert.match(before,/原声.*42%/)
  await shot(page,'1-before')
  await tab('workshop')
  await wk('tab-local').click()
  await wk('apply-sound').click()
  await page.locator('.wk-confirm[open]').waitFor()
  assert.equal(refresh.length,0)
  await shot(page,'2-review')
  await confirm()
  await page.waitForFunction(sel=>document.querySelector(sel)?.textContent.includes('自定义'),gear)
  await Promise.all(refresh)
  assert.equal(refresh.length,1)
  const after=await home()
  assert.match(after,/自定义.*42%/)
  await shot(page,'3-after')
  await tab('workshop')
  await wk('new-story').click()
  await wk('title').fill('归航灯 · 奥里森')
  await wk('author').fill('星纬演示组')
  await wk('event').selectOption('arrival')
  await wk('match').fill('Orison')
  await wk('line-zh').fill('奥里森到了  先跟着引导灯走')
  await wk('line-en').fill('Welcome to Orison. Follow the landing lights.')
  await wk('save').click();await wk('enable').click()
  await confirm()
  await page.waitForFunction(()=>document.querySelector('[data-wk=enable]')?.textContent.includes('停用'))
  const approved=(await settings.workshop('list')).items.find(w=>w.kind==='story')
  assert.ok(approved.enabled)
  await shot(page,'4-enabled')
  assert.equal(await latitude.panels('right'),true)
  const hud=await create(1366,768)
  await hud.exposeFunction('panelReport',status=>qa.tools.report(status))
  await hud.addInitScript(()=>{
   window.monitor={onHardware(){},onControl:f=>window.control=f,onVoice(){},onEvacuation(){},report:s=>void window.panelReport(s),
    onTelemetry:f=>window.tm=f,onTelemetryStatus:f=>window.link=f}
   window.displaySettings={listen(){}}
  })
  await hud.goto(pathToFileURL(path.join(panelSrc,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
  const pass=(name,value)=>{
   if(name==='control'&&value.workshop)packets.push(value.workshop)
   trace.push(hud.evaluate(([k,v])=>window[k](v),[name,value]).catch(e=>errors.push(e.message)))
  }
  qa.tools.onTelemetryStatus(m=>pass('link',m))
  qa.tools.onControl(m=>pass('control',m))
  qa.tools.onTelemetry(m=>pass('tm',m))
  // Initial control fires when the shell is ready to show. Replay only that
  // local packet, before beginning a new entirely synthetic telemetry session.
  pass('control',qa.events.findLast(e=>e.number===1&&e.k==='control'&&e.v?.displayPrefs).v)
  await settings.connect('fake-local-qa')
  const m=fixture()
  let n=0,first=true,place={id:'RR_CRU_LEO',display_name:'Seraphim Station'}
  const start=Date.now()
  const frame=()=>{
   const model={...m,frameSeq:String(++n),timestamp:Date.now()}
   qa.stream.instrumentFrame({qa:true,model},{})
   qa.stream.onFrame({hierarchy:[{id:'StantonSolarSystem',display_name:'Stanton'},place],
    game:'GAME_STATE_IN_GAME',menu:false,quantum:'QUANTUM_TRAVEL_STATE_IDLE'},first)
   first=false
  }
  const timer=setInterval(frame,100)
  try{
   frame()
   await hud.waitForSelector('.cockpit:visible')
   await hud.waitForTimeout(620)
   assert.deepEqual(packets,[])
   place={id:'Stanton2_Orison',display_name:'Orison'}
   await hud.waitForSelector('.sl-workshop-film canvas')
   await hud.waitForTimeout(820)
   assert.equal(packets.length,1)
   assert.equal(packets[0].work.id,approved.id)
   await shot(hud,'5-play')
   await wk('enable').click()
   await hud.locator('.sl-workshop-film').waitFor({state:'detached'})
   assert.equal(packets.at(-1).op,'disable')
   await hud.waitForTimeout(250)
   await shot(hud,'6-stop')
  }finally{clearInterval(timer);await Promise.all(trace)}
  await settings.disconnect()
  assert.deepEqual(errors,[])
  assert.deepEqual(qa.errs,[])
  assert.equal((await settings.state()).alerts.gearUp,'off')
  const report={transport:'in-process simulated Electron, actual app entries and Preload',evidence:'Chromium, synthetic telemetry',network:false,before,after,refresh:refresh.length,calls,steps:packets.map(e=>e.op),frames:n,duration:Date.now()-start}
  fs.writeFileSync(path.join(proof,'bridge-proof.json'),JSON.stringify(report,null,2))
  console.log('console',before,'->',after,'refresh',refresh.length,'HUD',report.steps,n)
 }catch(e){
  await shot(page,'error').catch(()=>{})
  console.error(errors.slice(0,5),calls.slice(-10),qa.errs)
  throw e
 }
})
