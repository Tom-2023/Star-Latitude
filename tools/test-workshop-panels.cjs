'use strict'
// Exercise the real HUD and WebSocket projector with synthetic telemetry only.
const {launch,fixture,panelSrc,out}=require('./test-replay-platform.cjs')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {create}=require('../star-big-title-0.3.0/src/workshop-triggers.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),record=require('./record-display.cjs')
const target=path.join(out,'workshop'),film=process.argv.includes('--film')
process.env.SL_QA_CAPTURE=target
fs.mkdirSync(target,{recursive:true})
const prefs={boot:0,language:'zh',desktopPage:'auto',phonePage:'auto',pilotTour:false,captainTour:false,phoneBriefings:true}
function packet(m){
 let clock=0
 const approved=[{...require('./community/example-story.json'),trigger:{event:'arrival',match:'Orison'}}]
 const triggers=create({enabled:()=>approved,clock:()=>clock})
 assert.equal(triggers.frame(m),null)
 assert.equal(triggers.arrival({id:'Stanton2_Orison',display_name:'Orison'},'orison'),true)
 clock=2400
 const play=triggers.frame(m)
 assert.equal(play?.op,'play')
 return play
}
async function test(browser,unit){
 const model=fixture(),play=packet(model)
 const phone=unit==='phone',remote=unit!=='local'
 const page=await browser.newPage({viewport:phone?{width:926,height:428}:unit==='desktop'?{width:902,height:800}:{width:1366,height:768},hasTouch:remote})
 let host,timer,seq=0,events=0,commands=0,errors=[]
 const proof={unit,checks:[]}
 const shot=n=>page.screenshot({path:path.join(target,'workshop-hud-'+unit+'-'+n+'.png')})
 const send=p=>remote?host.send('workshop',p):page.evaluate(workshop=>window.control({workshop}),p)
 const apply=async(hull=92,misl='NOMINAL',menuOpen=false)=>{
  model.defense.hull=hull;Object.assign(model.context,{lamps:{misl},menuOpen})
  if(!remote)await page.evaluate(m=>window.activeModel=m,model)
 }
 const show=()=>page.locator('.sl-workshop-film')
 const wait=ms=>page.waitForTimeout(ms)
 const verify=async()=>{
  assert.equal(await show().count(),0,'community player must be closed')
  assert.equal(await page.evaluate(()=>window.originalHUD===document.querySelector('.cockpit')),true,'HUD identity')
 }
 page.setDefaultTimeout(6000)
 page.on('websocket',ws=>ws.on('framereceived',ev=>{if(String(ev.payload).startsWith('["workshop"'))events++}))
 page.on('pageerror',e=>{console.log(unit,e.message.slice(0,100));errors.push(e.message.slice(0,100))})
 await page.route('**/*',route=>{
  const u=new URL(route.request().url())
  if(u.protocol==='file:'||u.hostname==='127.0.0.1'||u.protocol==='data:'||u.protocol==='blob:')return route.continue()
  errors.push('external request');return route.abort()
 })
 try{
  if(remote){
   host=new MobileHost({permitted:()=>false,press:()=>{commands++;throw Error('No commands')},state:()=>({unit,kind:'connected',tour:false,demo:false,displayPrefs:prefs})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   timer=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),100)
   await page.goto(host.invite().url)
   await page.waitForSelector('#link.ready',{state:'attached',timeout:9500})
  }else{
   await page.addInitScript(()=>{
    window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onVoice(){},onEvacuation(){},onTelemetryStatus:cb=>window.link=cb,report(){}}
    window.displaySettings={listen:cb=>window.pref=cb}
   })
   await page.goto(pathToFileURL(path.join(panelSrc,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
   await page.evaluate(([m,prefs])=>{
    window.activeModel=m
    control({visible:true,steady:false,displayPrefs:prefs})
    link({kind:'connected'})
    let seq=0
    const frame=()=>tm({...window.activeModel,frameSeq:String(++seq),timestamp:Date.now()})
    frame();setInterval(frame,100)
   },[model,prefs])
  }
  await page.waitForSelector('.cockpit:visible')
  await wait(1600)
  await page.evaluate(()=>window.originalHUD=document.querySelector('.cockpit'))
  if(phone){
   await send(play);await wait(500)
   await verify()
   assert.equal(await page.evaluate(()=>typeof window.SLWorkshopDisplay),'undefined')
   assert.equal(events,0)
   proof.checks.push('no scripts or workshop events even when phoneBriefings=true')
  }else{
   const exercise=async()=>{
    if(film)await wait(650)
    await send(play)
    await show().waitFor({state:'visible'})
    await wait(film?3550:560)
    assert.ok(await show().locator('canvas').count())
    await shot('arrival')
    proof.checks.push('custom arrival without matching built-in contract')
    const close=show().locator('[data-workshop-close]')
    if(remote)await close.tap()
    else await close.click()
    await wait(film?1050:160)
    await verify()
    proof.checks.push('close preserves the same dashboard')
    await send(play);await show().waitFor({state:'visible'})
    await wait(film?1750:190)
    await apply(7)
    await show().waitFor({state:'detached',timeout:1500})
    await verify()
    await wait(film?1450:320);await shot('priority')
    proof.checks.push('hull warning interrupts')
   }
   if(film)await record(page,'workshop-hud-'+unit,exercise)
   else await exercise()
   await apply();await wait(1400)
   await send({...play,reserved:'nyx'});await wait(400);await verify()
   proof.checks.push('built-in film has priority')
   for(const [name,interrupt] of [
     ['revoked',()=>send({op:'disable',ids:[play.work.id]})],
     ['Esc',()=>page.keyboard.press('Escape')],
     ['menu',()=>apply(92,'NOMINAL',true)],
     ['missile',()=>apply(92,'MAJOR_FLASHING')]
   ]){
    await send(play);await show().waitFor({state:'visible'})
    await interrupt();await show().waitFor({state:'detached',timeout:1500});await verify()
    await apply();await wait(300)
    proof.checks.push(name)
   }
   const clip={...play,work:{...play.work,scenes:[{...play.work.scenes[0],seconds:2}]}}
   await send(clip);await show().waitFor({state:'visible'})
   await show().waitFor({state:'detached',timeout:4500});await verify()
   proof.checks.push('end returns to HUD')
   await send(clip);await show().waitFor({state:'visible'})
   if(remote)host.send('status',{kind:'lost'})
   else await page.evaluate(()=>window.link({kind:'lost'}))
   await show().waitFor({state:'detached',timeout:900})
   proof.checks.push('disconnect')
   if(remote)assert.ok(events>=8,'desktop WebSocket received actual workshop events')
  }
  assert.equal(commands,0)
  assert.deepEqual(errors,[])
  console.log(unit,proof.checks.length,'checks','WebSocket messages',events,'game actions',commands)
  return {...proof,events,commands}
 }catch(e){
  await shot('debug').catch(()=>{})
  console.log(unit,'error',e.message.slice(0,200),await page.evaluate(()=>({
   unit:window.latitudeUnit,mode:document.body?.dataset.mode,link:document.querySelector('#link')?.className,
   display:typeof window.SLWorkshopDisplay,player:typeof window.SLWorkshopPlayer,
   scene:window.__monitorStats?.id,errors:!!window.error,
   active:!!window.CommandTour?.state()?.active,story:!!window.SLMissionFilm?.current,
   intro:typeof ShipBoot!=='undefined'&&ShipBoot.presenting,hidden:document.hidden
  })).catch(()=>{}))
  throw e
 }finally{clearInterval(timer);await page.close();host?.stop()}
}
;(async()=>{
 const browser=await launch()
 try{
  const results=[]
  for(const unit of ['local','desktop','phone'])if(!process.env.SL_WORKSHOP_UNIT||unit===process.env.SL_WORKSHOP_UNIT)results.push(await test(browser,unit))
  if(results.length===3)fs.writeFileSync(path.join(target,'panel-proof.json'),JSON.stringify(results,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.replace(/(127\.0\.0\.1:\d+)\/\S+/g,'$1/[local]').slice(0,650));process.exitCode=1})
