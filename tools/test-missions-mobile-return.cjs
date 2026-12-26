'use strict'
// This runs against test-live-display's loopback phone UI and simulated
// telemetry only. Screen recording captures the isolated page, no audio.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const tag=(process.argv[2]||'trial').replace(/[^\w-]/g,''),movie=process.argv.includes('--clip')
const out=path.resolve('out/qa1226/mission-mobile-check-'+tag)
fs.mkdirSync(out,{recursive:true})
process.env.SL_LOCAL_SUITE='stories';process.env.SL_QA_CAPTURE=out;process.argv[2]='phone'
require('./check-stories.cjs')
require.cache[require.resolve('./check-stories.cjs')].exports=async({page,phone,host,flight,set,tap,wait,snap})=>{
 assert.ok(phone)
 const conf={boot:0,desktopPage:'auto',captainTour:false,pilotTour:false,language:'zh',qvTrigger:'contract',phoneBriefings:false}
 const m=flight(),log=[]
 m.context.power={main:true,engine:true,shield:true,weapon:true}
 const pref=async opts=>{Object.assign(conf,opts);host.send('display-prefs',conf);await wait(285)}
 const cd=await page.context().newCDPSession(page)
 await cd.send('Emulation.setDeviceMetricsOverride',{width:926,height:428,deviceScaleFactor:2,mobile:true})
 await pref({});await set(m)
 await page.locator('#phone-orbits .sl-port-scene[data-mini]:not([inert])').waitFor({timeout:5500})
 await wait(840)
 await page.evaluate(()=>{
  window.visibleMovie=()=>window.SLMissionFilm?.current||window.StrikeBrief?.current
  window.cnt=0
  const ctx=CanvasRenderingContext2D.prototype,old=ctx.setTransform
  ctx.setTransform=function(...args){
   if(this.canvas.isConnected&&this.canvas.closest('#phone-orbits'))window.cnt++
   return old.apply(this,args)
  }
 })
 const key=id=>host.send('brief',{key:id,full:true})
 const state=async title=>{
  const row=await page.evaluate(name=>{const f=visibleMovie();return {name,id:f?.id||(f?'tsg':''),phase:f?.root?.dataset.flight??'',t:f?.time||0,mini:window.cnt,active:document.querySelectorAll('.sl-mission-film,.sl-brief').length,port:document.querySelector('#phone-orbits .sl-port-scene:not([inert])')?.dataset.port}},title)
  log.push(row);fs.writeFileSync(path.join(out,'states.json'),JSON.stringify(log,null,2));return row
 }
 const clear=()=>page.waitForFunction(()=>!visibleMovie(),null,{timeout:4600})
 let briefSeq=0
 const start=async id=>{
  const title={tsg:'Seeking Tactical Strike Group',onyx:'Jorrit Dossier: Onyx Personnel Files',orison:'Siege of Orison',hathor:'研究需要关键资源'}[id]
  m.contract=title?{id:String(910+briefSeq),title,completed:0,total:2,briefSeq:++briefSeq,trackedMs:45100}:null
  await set(m);await wait(260);if(id==='nyx')key(id)
  await page.waitForFunction(()=>visibleMovie()?.time>200,null,{timeout:8800})
  const a=await state('play '+id)
  assert.equal(a.id,id);assert.equal(a.phase,'play');assert.equal(a.active,1)
  await wait(movie?2390:580)
  const b=await state('hidden '+id)
  assert.equal(b.id,id);assert.equal(b.mini,a.mini,'hidden animation '+id);assert.ok(b.t>a.t+200)
 }
 const resumed=async id=>{
  await clear()
  const a=await state('closed '+id)
  await wait(movie?1250:460)
  const b=await state('resumed '+id)
  assert.equal(b.active,0)
  assert.ok(b.mini>a.mini,'map stopped after '+id)
  assert.equal(b.port,'orison')
 }
 key('nyx');await wait(675)
 assert.equal((await state('default off')).active,0)
 await pref({phoneBriefings:true})
 const run=async()=>{
  await wait(1050)
  await start('tsg')
  await page.evaluate(()=>visibleMovie().root.querySelector('[data-cmd="close"]').click())
  await resumed('tsg manual')
  await start('nyx')
  await page.evaluate(()=>visibleMovie().root.querySelector('[data-cmd="close"]').click())
  await resumed('nyx manual')
  await start('orison')
  m.defense.hull=6;await set(m)
  await page.locator('.emergency-warning').waitFor({timeout:3200})
  await wait(movie?1220:400)
  assert.equal((await state('emergency')).active,0)
  await snap('emergency')
  await tap('.emergency-warning');await wait(440)
  assert.ok(await page.locator('.sl-hull-perimeter').isVisible())
  await snap('dismissed')
  // Hull <= 10 deliberately freezes secondary animation while
  // the red perimeter persists. The map must remain present, then move.
  const quiet=await state('alert dismissed')
  assert.equal(quiet.port,'orison')
  await wait(movie?960:400)
  assert.equal((await state('alert quiet')).mini,quiet.mini)
  m.defense.hull=90;await set(m);await wait(625)
  await resumed('orison recovered')
  assert.ok(!await page.locator('.sl-hull-perimeter').isVisible())
 }
 if(movie)await require('./record-display.cjs')(page,'mission-mobile-resume-'+tag,run)
 else await run()
 await start('hathor')
 await pref({phoneBriefings:false})
 await resumed('hathor disable')
 await pref({phoneBriefings:true});await start('onyx')
 await page.evaluate(()=>visibleMovie().jump(visibleMovie().duration-240,false))
 await page.waitForFunction(()=>visibleMovie()?.root.dataset.flight==='hold',null,{timeout:2400})
 const f=await state('final hold')
 await wait(710)
 const g=await state('final hold +710ms')
 assert.equal(g.phase,'hold');assert.equal(f.mini,g.mini);assert.equal(g.t,f.t)
 await resumed('onyx end')
 await start('tsg');await page.evaluate(()=>{window.StrikeBrief.clear()});await resumed('tsg clear')
 await cd.detach()
 console.log('PASS',tag,log.length,'points, five phone films, off/on, coverage, close, emergency, natural hold, immediate clear')
}
require('./test-live-display.cjs')
