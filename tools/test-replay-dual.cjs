'use strict'
// Local integration. A real MobileHost is paired to a headless phone on 127.0.0.1.
// A second browser renders the desktop instrument using simulated preload events.
// All model data is invented. No game, external service, screen or audio capture.
const {launch,viewer,fixture,panelSrc,out,folder}=require('./test-replay-platform.cjs')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const record=require('./record-display.cjs')
async function capture(browser){
 const recorder=store.recorder({folder,panelSrc})
 const errors=[],events=[],evidence=[],labels=[]
 const view=(id,msg)=>{
  evidence.push({id,ms:recorder.read().length,msg})
  recorder.event(id,msg)
 }
 const address={address:'127.0.0.1',netmask:'255.0.0.0'}
 const displayPrefs={pilotTour:false,boot:0,language:'zh',desktopPage:'auto',phonePage:'auto',instruments:'plus'}
 const host=new MobileHost({permitted:()=>false,press:async key=>{events.push(key);return 'DENIED'},
  pinView:async()=>false,replayState:p=>view('phone',p),state:()=>({unit:'phone',demo:false,kind:'connected',tour:false,displayPrefs})})
 const phone=await browser.newPage({viewport:{width:926,height:428},deviceScaleFactor:1,hasTouch:true})
 const desktop=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1})
 for(const page of [phone,desktop]){
  page.setDefaultTimeout(4300)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,300))})
  page.on('console',e=>{if(e.type()==='error'&&/STAR LATITUDE/i.test(e.text()))errors.push(e.text().slice(0,180))})
 }
 const tap=async(p,h)=>{const l=p.locator(h+':visible').first();if(p===phone)await l.tap();else await l.click()}
 const change=async(p,k)=>{await tap(p,'#phone-mode');await p.waitForTimeout(370);await tap(p,'.flight-pages [data-page='+k+']')}
 const model=fixture()
 model.wallet={start:12345,total:'780003',account:'DO-NOT-KEEP',rows:[['PRIVATE',21]]}
 model.contract={title:'DO-NOT-STORE',giver:'Agent P',token:'DO-NOT-EVER-STORE'}
 let seq=0,timer,pending=false
 const epoch=performance.now()
 function tick(){
  const elapsed=performance.now()-epoch
  model.frameSeq=String(++seq)
  model.timestamp=Date.now()
  model.flight.speedMps=236+Math.sin(elapsed*.00036)*38+elapsed*.004
  model.flight.heading=(70+elapsed/345)%360
  model.flight.radarAltitude=1450+Math.sin(elapsed*.0006)*110
  model.flight.altitude=model.flight.radarAltitude+450
  host.frame(model)
  recorder.frame(model,3)
  if(!pending){
   pending=true
   desktop.evaluate(m=>window.tm(m),model).catch(e=>errors.push(e.message)).finally(()=>pending=false)
  }
 }
 const label=s=>labels.push([recorder.read().length,s])
 const wait=t=>phone.waitForTimeout(t)
 try{
  await desktop.exposeFunction('captureToHost',p=>view('desktop',p))
  await desktop.addInitScript(()=>{
   window.ask=[]
   window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,
    report(){},watchReplay:cb=>window.beginProbe=cb,replayState:p=>window.captureToHost(p),press:async k=>{ask.push(k);return 'DENIED'},pinView:async()=>false}
   window.displaySettings={listen:cb=>window.pref=cb}
  })
  await desktop.goto(pathToFileURL(path.join(panelSrc,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
  await desktop.evaluate(p=>{control({visible:true,steady:false,displayPrefs:p});link({kind:'connected'})},displayPrefs)
  await host.open(address,0)
  tick();timer=setInterval(tick,55)
  const invite=host.invite()
  await phone.goto(invite.url)
  await phone.waitForSelector('#link.ready',{state:'attached',timeout:8200})
  for(const page of [phone,desktop])await page.locator('.cockpit:visible').first().waitFor()
  await wait(500)
  assert.equal(evidence.length,0)
  recorder.start('both')
  host.send('replay-watch',true)
  await desktop.evaluate(()=>window.beginProbe(true))
  label('cruise')
  await wait(1200)
  label('phone combat')
  await change(phone,'combat')
  await wait(1050)
  label('desktop map')
  await tap(desktop,'#phone-map')
  await desktop.locator('.map-detail:visible').first().waitFor()
  await wait(1400)
  label('phone cargo')
  await change(phone,'cargo')
  await wait(1060)
  label('desktop cargo')
  await tap(desktop,'.map-detail .nav-back')
  await wait(370)
  await change(desktop,'cargo')
  await wait(600)
  label('phone deck')
  await tap(phone,'.sl-phone-deck')
  await wait(1510)
  label('phone arms')
  await tap(phone,'.sl-atlas [data-sl="arms"]')
  await wait(1220)
  label('desktop mining')
  await desktop.evaluate(p=>pref({...p,desktopPage:'mining'}),displayPrefs)
  await wait(1370)
  label('phone cargo grid')
  await tap(phone,'.sl-atlas [data-sl="close"]')
  await wait(340)
  await tap(phone,'.sl-atlas [data-sl="cargo"]')
  await wait(1660)
  label('stop')
  await recorder.stop()
  host.send('replay-watch',false);await desktop.evaluate(()=>window.beginProbe(false))
  const count=evidence.length
  await wait(350)
  assert.equal(evidence.length,count)
  assert.deepEqual(errors,[])
  assert.deepEqual(events,[])
  assert.deepEqual(await desktop.evaluate(()=>window.ask),[])
  const file=await recorder.latest(),text=fs.readFileSync(file,'utf8')
  assert.ok(!text.includes('DO-NOT-')&&!text.includes('780003')&&!text.includes('127.0.0.1')&&!text.includes(invite.url.slice(-12)))
  const rows=text.trim().split('\n').map(JSON.parse)
  for(const i of [0,1]){
   const states=rows.filter(e=>e[1]==='v'&&e[2]===i).map(e=>e[3]),actions=rows.filter(e=>e[1]==='p'&&e[2]===i)
   assert.ok(actions.length>1,'missing click reports on track '+i)
   if(i===0){
    for(const page of ['home','combat','cargo'])assert.ok(states.some(e=>e.page===page),'missing '+page)
    for(const tab of ['plan','arms','cargo'])assert.ok(states.some(e=>e.atlas===tab),'missing deck '+tab)
   }else {
    assert.ok(states.some(e=>e.fullMap&&e.page==='home'))
    assert.ok(states.some(e=>e.page==='cargo'))
    assert.ok(states.some(e=>e.pin==='mining'&&e.page==='work'))
   }
  }
  const copy=path.join(out,'replay-both.slrec')
  fs.copyFileSync(file,copy)
  fs.writeFileSync(path.join(out,'replay-checks.json'),JSON.stringify({labels,reads:recorder.read(),events:evidence},null,2))
  console.log('captured',recorder.read().frames,'readings',fs.statSync(copy).size,'bytes',labels)
  return copy
 }catch(e){
  console.error('Stopped at',labels.at(-1),errors)
  for(const p of [phone,desktop])await p.screenshot({path:path.join(out,p===phone?'replay-debug-phone.png':'replay-debug-desktop.png')}).catch(()=>{})
  console.log(evidence.map(x=>[x.ms,x.id,x.msg.action?.key||x.msg.atlas||x.msg.page||'blank']).slice(-24))
  throw e
 }finally{clearInterval(timer);await recorder.stop();host.stop();await phone.close();await desktop.close()}
}
async function inspect(browser,file){
 const labels=JSON.parse(fs.readFileSync(path.join(out,'replay-checks.json'))).labels
 await viewer(browser,file,async(page,info)=>{
  assert.ok(info.complete&&info.seen===3&&info.markers.length>=4)
  const current=()=>page.evaluate(()=>[...document.querySelectorAll('iframe')].map(n=>{
   const q=s=>n.contentDocument.querySelector(s),hud=q('.cockpit')
   return [hud?.hidden?'offline':hud?.dataset.page,q('.sl-atlas:not([hidden])')?.dataset.view||'',!!q('.map-detail:not([hidden])'),hud?.dataset.pin]
  }))
  const seek=ms=>page.locator('#time').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},ms)
  const key=label=>labels.find(pair=>pair[1]===label)[0]
  await page.waitForTimeout(850)
  await page.click('#play')
  await seek(key('phone cargo')-400)
  await page.waitForTimeout(880)
  const a=await current()
  assert.equal(a[0][0],'combat');assert.ok(a[1][2])
  await seek(key('stop')-500)
  await page.waitForTimeout(920)
  const b=await current()
  assert.equal(b[0][1],'cargo');assert.equal(b[1][3],'mining')
  await seek(75);await page.waitForTimeout(990)
  const c=await current()
  assert.deepEqual(c,[['home','',false,'auto'],['home','',false,'auto']])
  if(process.env.SL_RECORD_REVIEW){
   await record(page,'replay-dual',async()=>{
    await page.waitForTimeout(320)
    await page.click('#play')
    await page.waitForTimeout(info.length+180)
    await page.click('[data-unit="phone"]')
    await page.waitForTimeout(1000)
    await page.click('[data-unit="desktop"]')
    await page.waitForTimeout(1030)
    await page.click('[data-unit="both"]')
    await page.waitForTimeout(1000)
   })
  }
  console.log('dual playback verified',info.length,'ms',info.markers.length,'marks')
 })
}
if(require.main===module)(async()=>{
 const b=await launch()
 try{const f=process.env.SL_PLAY_ONLY?path.join(out,'replay-both.slrec'):await capture(b);await inspect(b,f)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
