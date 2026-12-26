'use strict'
const assert=require('node:assert/strict')
module.exports=async function test({page,phone,flight,wait,tap,set,visible,snap}){
 const m=flight(),label=phone?'phone':'desktop'
 m.ship=flight().ship;m.flags.landed=m.context.landed=false;m.context.gear='RETRACTED';m.context.power={main:true,engine:true,shield:true,weapon:true}
 m.flight.speedMps=216;m.flight.radarAltitude=1890;m.flight.altitude=2120
 m.location={map:{body:'Hurston',place:'Hurston',system:'stanton',level:'planet',zh:'赫斯顿'}}
 m.defense.hull=21
 await set(m);await wait(1460)
 const root=page.locator('.emergency-warning'),edge=page.locator('.sl-hull-perimeter')
 const getPage=()=>page.locator('.cockpit').getAttribute('data-page')
 const prior=await getPage()
 await require('./record-display.cjs')(page,label+'-ejection-0412',async()=>{
  await wait(960);m.defense.hull=8;await set(m);await wait(900)
  assert.ok(await root.isVisible());assert.ok(!await edge.isVisible())
  assert.equal(await page.locator('.sl-evac-mute').isVisible(),false,'No session id must keep the cross-device silence key hidden')
  await snap(label+'-eject-full');await wait(620)
  if(phone)await page.touchscreen.tap(300,205);else await page.mouse.click(400,300)
  await wait(500);assert.ok(!(await root.isVisible())&&await edge.isVisible())
  assert.equal(await getPage(),prior)
  assert.equal(await edge.innerHTML(),'')
  assert.equal(await edge.evaluate(e=>getComputedStyle(e).pointerEvents),'none')
  assert.equal(await page.locator('.sl-evac-mute').isVisible(),false)
  await wait(690);await snap(label+'-eject-border');await wait(1650)
  m.defense.hull=16;await set(m);await wait(640)
  assert.ok(!await root.isVisible()&&!await edge.isVisible())
 })
}
