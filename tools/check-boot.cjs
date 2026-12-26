'use strict'
const assert=require('node:assert/strict')
// A real manufacturer must survive the walk-to-turret transition on both hosts.
module.exports=async ({page,phone,host,flight,set,walk,wait,snap})=>{
 const kind=phone?'phone':'desktop',prefs={boot:-1,desktopPage:'auto',pilotTour:false,captainTour:false,audioEnabled:false,greeting:{mode:'seat',nickname:'星纬'}}
 if(phone)host.send('display-prefs',prefs)
 else await page.evaluate(displayPrefs=>{pref(displayPrefs);control({displayPrefs})},prefs)
 await set(walk('Cargo bay'))
 await page.locator('.ground-nav:not([hidden])').waitFor()
 const m=flight()
 m.ship.className='RSI_Polaris'
 Object.assign(m.context,{role:'GUNNER',op:'TURRET',turret:true,seatName:'Manned Turret'})
 m.bootMs=2900;m.bootAt=Date.now();m.reports=[{id:m.bootAt,code:'seatOn',maker:'default'}]
 await set(m)
 const card=page.locator('.ship-boot:not([hidden])')
 await card.waitFor()
 assert.equal(await card.getAttribute('data-maker'),'rsi')
 await snap(kind+'-boot-gunner')
 await card.waitFor({state:'hidden',timeout:6200})
 const panel=page.locator('.sl-fire:not([hidden])')
 await panel.waitFor()
 assert.equal(await panel.getAttribute('data-maker'),'rsi')
 await snap(kind+'-boot-fire')
 await wait(350);assert.equal(await card.count(),0)
 console.log('PASS',kind,'walking to Polaris gunner manufacturer handoff')
}
