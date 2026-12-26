'use strict'
// A v1 state archive has no tour event or seat-specific playback opt-in.
// Exercise the real read-only shell with simulated data, never a live panel.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {launch,viewer,fixture,panelSrc,folder,out}=require('./test-replay-platform.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')

async function session(role){
 let ms=0
 const model=fixture()
 if(role==='CAPTAIN')Object.assign(model.context,{role:'CREW',specialist:'captain',seatName:'Captain',op:'COMBAT',turret:false})
 else model.context.role=role
 const writer=store.recorder({folder,panelSrc,clock:()=>ms})
 assert.ok(writer.start('both'))
 const a={form:'phone',page:'home',w:926,h:428,pin:'auto',edition:'plus',lang:'zh',boot:0}
 const b={...a,form:'desktop',w:1366,h:768}
 if(role==='CAPTAIN')a.crew=b.crew='captain'
 writer.signal(3,{kind:'connected',paired:true})
 for(;ms<10500;ms+=100){
  if(role==='PILOT'&&ms>=2600&&ms<6600)b.fullMap=true
  else delete b.fullMap
  writer.event('phone',a);writer.event('desktop',b)
  model.timestamp+=100;model.frameSeq++
  model.flight.heading=(70+ms/750)%360
  writer.frame(model,3);writer.tick()
 }
 await writer.stop()
 return writer.latest()
}

async function check(browser,file,role){
 const before=fs.readFileSync(file)
 const records=before.toString('utf8').trim().split(/\n/).map(JSON.parse)
 assert.deepEqual(records[0].slice(0,3),['StarLatitude.Instruments',1,'both'])
 assert.ok(records.some(row=>row[1]==='v'&&row[2]===1))
 assert.ok(!records.some(row=>row[1]==='v'&&('pilotTour' in row[3]||'captainTour' in row[3])))
 await viewer(browser,file,async(page,info)=>{
  assert.ok(info.complete&&info.length>=8500)
  await page.waitForFunction(()=>[...document.querySelectorAll('iframe')].length===2&&[...document.querySelectorAll('iframe')].every(el=>el.contentWindow.SLReview?.frames>0))
  await page.evaluate(()=>{
   for(const el of document.querySelectorAll('iframe')){
    const win=el.contentWindow
    win.sawUnexpectedTour=false
    const check=()=>{if(win.CommandTour?.state?.().active||win.document.querySelector('.sl-captain-tour:not([hidden])'))win.sawUnexpectedTour=true}
    check()
    new win.MutationObserver(check).observe(win.document.body,{childList:true,subtree:true})
   }
  })
  const read=()=>page.evaluate(()=>[...document.querySelectorAll('iframe')].map(el=>{
   const w=el.contentWindow,d=el.contentDocument,p=w.latitudePrefs||{}
   return {track:w.latitudeUnit,frames:w.SLReview.frames,map:!!d.querySelector('.map-detail:not([hidden])'),
    inserted:w.sawUnexpectedTour,active:!!w.CommandTour?.state?.().active,hasEngine:!!w.CommandTour,
    pilot:p.pilotTour,captain:p.captainTour,audio:p.audioEnabled,
    seat:d.querySelector('.sl-crew-console:not([hidden])')?.dataset.seat||''}
  }))
  const assertClean=(tracks,map)=>{
   assert.deepEqual(tracks.map(r=>r.track),['phone','desktop'])
   assert.equal(tracks[1].hasEngine,true,'the test must include the actual tour engine')
   for(const row of [tracks[1],tracks[0]]){
    assert.equal(row.inserted,false,role+' inserted an unrecorded tour on '+row.track)
    assert.equal(row.active,false)
    assert.equal(row.pilot,false)
    assert.equal(row.captain,false)
    assert.equal(row.audio,false)
   }
   if(map!=null)assert.equal(tracks[1].map,map,'map visibility must follow the recorded view')
  }
  const at=async t=>{
   await page.locator('#time').evaluate((el,time)=>{el.value=time;el.dispatchEvent(new Event('input'))},t)
   await page.waitForTimeout(800)
  }
  // Mimic a user scrubbing the open map, then replaying from the start.
  await page.waitForTimeout(850)
  await page.click('#play')
  await at(3900);await at(info.length-500);await at(75)
  await page.click('#play')
  await page.waitForFunction(()=>Number(document.querySelector('#time').value)>=4220,null,{timeout:9000})
  await page.click('#play')
  await page.waitForTimeout(430)
  if(process.env.SL_SNAPS)await page.screenshot({path:path.join(out,'replay-tour-'+role+'.png')})
  const afterPower=await read()
  assertClean(afterPower,role==='PILOT')
  if(role==='CAPTAIN')for(const track of afterPower)assert.equal(track.seat,'captain',track.track+' must render the captain panel')
  await at(800)
  // The paused viewer freezes map exit animation clocks. Resume for
  // one second before asserting that the underlying panel has returned.
  assertClean(await read())
  await page.click('#play')
  await page.waitForTimeout(1000)
  await page.waitForFunction(()=>!document.querySelectorAll('iframe')[1].contentDocument.querySelector('.map-detail:not([hidden])'),null,{timeout:3000})
  assertClean(await read(),false)
  await page.click('#play')
  await at(4650)
  assertClean(await read(),role==='PILOT')
  console.log('PASS',role,'both tracks clean after boarding, rewind and seek',afterPower)
 })
 assert.deepEqual(fs.readFileSync(file),before)
}

async function main(){
 const browser=await launch()
 try{
  for(const role of ['PILOT','CAPTAIN']){
   const file=role==='PILOT'&&process.env.SL_PLAY_ONLY?path.join(out,'replay-both.slrec'):await session(role)
   await check(browser,file,role)
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})
