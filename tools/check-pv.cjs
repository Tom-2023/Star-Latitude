'use strict'
const assert=require('node:assert/strict')
// Loopback PC/phone playback controls. The test disables sound without changing a real profile.
module.exports=async ({page,phone,host,flight,set,wait,tap,snap})=>{
 const kind=phone?'phone':'desktop'
 const prefs={boot:0,desktopPage:'auto',phoneBriefings:true,audioEnabled:false,pilotTour:false,captainTour:false,language:'zh'}
 if(phone)host.send('display-prefs',prefs)
 else await page.evaluate(displayPrefs=>{pref(displayPrefs);control({displayPrefs})},prefs)
 await wait(220)
 if(phone)host.send('brief',{key:'nyx',full:true})
 else await page.evaluate(()=>control({brief:'nyx'}))
 await page.waitForFunction(()=>SLMissionFilm.current?.id==='nyx'&&SLMissionFilm.current.time>120)
 const time=()=>page.evaluate(()=>SLMissionFilm.current.time)
 const action=async cmd=>{
   if(await page.locator('dialog[open][data-hide=yes]').count()){
     const {width,height}=page.viewportSize()
     if(phone)await page.touchscreen.tap(width/2,height/2)
     else await page.mouse.move(width/2,height/2)
     await page.locator('dialog[open][data-hide=no]').waitFor()
   }
   await tap('dialog[open] [data-cmd="'+cmd+'"]')
 }
 await action('pause');const here=await time();await wait(240);assert.equal(await time(),here)
 await action('next');assert.ok(await time()>here);await action('prev');assert.ok(await time()<=here)
 await page.locator('dialog[open] input[type=range]').evaluate(n=>{n.value='14000';n.dispatchEvent(new Event('input',{bubbles:true}))})
 assert.equal(await time(),14000)
 await page.setViewportSize({width:800,height:902});await snap(kind+'-pv-14s')
 assert.equal(await time(),14000)
 await action('pause');await wait(300);assert.ok(await time()>14000)
 await action('close')
 await page.waitForFunction(()=>SLMissionFilm.current===null||!SLMissionFilm.current)
 await page.locator('.cockpit:visible').waitFor()
 console.log('PASS',kind,'briefing pause, step, scrub, fold, resume, close')
}
