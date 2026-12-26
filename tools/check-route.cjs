'use strict'
const assert=require('node:assert/strict')
// Exercise both forms of the live route. An old leg must not survive arrival.
module.exports=async ({page,phone,flight,set,snap})=>{
 const m=flight(),kind=phone?'phone':'desktop'
 const card=port=>page.locator('#phone-orbits .sl-port-scene[data-port="'+port+'"][data-mini]:not([inert])')
 await card('orison').waitFor()
 m.flags.landed=false;m.context.gear='RETRACTED';m.flight.speedMps=310
 const jump=async(from,to,dest,p)=>{
   m.quantum={state:'TRAVELING',dest:to,travelProgress:p,remainingM:Math.round((1-p)*9.3e5),etaSeconds:Math.max(.1,Math.round((1-p)*26))}
   m.location.map={system:'stanton',origin:'Crusader',originName:from,destination:dest,destName:to,progress:p}
   await set(m)
   const c=page.locator('#phone-orbits .sl-space-camera[data-track="leg"]')
   await c.waitFor()
   assert.equal(await c.getAttribute('data-to'),to)
   assert.ok(Math.abs(Number(await c.getAttribute('data-fraction'))-p)<.0001)
   return c.getAttribute('data-route')
 }
 for(const p of [.1,.51,.96,.985,.999])assert.equal(await jump('Orison','Seraphim Station','Crusader',p),'local-3d')
 await snap(kind+'-leg-seraphim')
 m.quantum={state:'IDLE'};m.location.map={system:'stanton',body:'Crusader',place:'Seraphim Station',level:'station'}
 await set(m);await card('seraphim').waitFor()
 await snap(kind+'-arrival-seraphim')
 const next=await jump('Seraphim Station','Area18','ArcCorp',.3)
 // Phone maps keep a local inset even between planets. Desktop returns to the full system.
 assert.equal(next,phone?'local-3d':'system')
 m.quantum={state:'IDLE'};m.location.map={system:'stanton',body:'ArcCorp',place:'Area18',level:'city'}
 await set(m);await card('area18').waitFor()
 await snap(kind+'-arrival-area18')
 assert.equal(await page.locator('#phone-orbits .sl-space-camera[data-track="leg"]:visible').count(),0)
 console.log('PASS',kind,'Orison to Seraphim to Area18, 6 real-time fractions, two arrivals',next)
}
