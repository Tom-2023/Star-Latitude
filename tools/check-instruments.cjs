'use strict'
// Exercises the actual mobile server and desktop renderer with the isolated
// telemetry fixture from test-live-display. No credentials or game input.
const assert=require('node:assert/strict')
module.exports=async function check({page,phone,host,flight,set,wait,tap,visible,snap}){
 const unit=phone?'mobile':'desktop'
 const model=flight()
 model.ship={...model.ship,name:'MOLE',manufacturer:'Argo Astronautics',makerKey:'argo'}
 await set(model)
 await page.evaluate(()=>{
  const init=SystemSpace.mount,animate=Element.prototype.animate
  window.presses=[]
  SystemSpace.mount=(...args)=>{
   const view=init(...args)
   window.chartState=view.camera
   return view
  }
  Element.prototype.animate=function(frames,opts){
   if(opts?.id==='sl-press')window.presses.push(this.className)
   return animate.call(this,frames,opts)
  }
 })
 await page.mouse.click(16,98)
 await wait(100)
 assert.deepEqual(await page.evaluate(()=>window.presses),[],'empty MOLE area flashed')
 await tap('#phone-map')
 const cam=visible('.sl-space-camera')
 await cam.waitFor()
 await wait(950)
 const r=await cam.boundingBox(),x=r.x+r.width*.45,y=r.y+r.height*.46
 const pose=()=>page.evaluate(()=>window.chartState())
 const start=await pose()
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x+r.width*.26,y-r.height*.16,{steps:15})
 await page.mouse.up()
 await wait(260)
 const moved=await pose()
 assert.ok(Math.abs(moved.yaw-start.yaw)>.1&&Math.abs(moved.pitch-start.pitch)>.05,'drag did not orbit')
 if(phone){
  const c=await page.context().newCDPSession(page)
  const fingers=(type,d=0)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]})
  try{
   await fingers('touchStart',32)
   for(const step of [36,42,50,59,69])await fingers('touchMove',step)
   await fingers('touchEnd')
  }finally{await c.detach()}
 }else await page.mouse.wheel(0,-250)
 await wait(370)
 assert.ok((await pose()).zoom>1.1,'pinch or wheel did not zoom')
 await snap(unit+'-orbit')
 await page.locator('.space-key').last().click()
 await wait(520)
 const restored=await pose()
 assert.equal(restored.auto,true);assert.equal(restored.zoom,1)
 assert.equal(restored.x,0);assert.equal(restored.y,0)
 assert.ok(Math.abs(restored.yaw-start.yaw)<.22&&Math.abs(restored.pitch-start.pitch)<.09,'recentered on auto course')
 await tap('.nav-back')
 await wait(365)
 await set(flight())
 await tap('#phone-map')
 await wait(420)
 const ports=[['stanton','','Lorville'],['stanton','','New Babbage'],['nyx','Nyx I','Levski'],
  ['pyro','Pyro V','Checkmate'],['stanton','Crusader','Orison'],['stanton','ArcCorp','Area18']]
 for(const [system,body,name] of ports){
  if(body){
   const q=flight()
   q.location={map:{system,body,place:body,level:'planet'}}
   await set(q)
  }
  // Hold the actual image on both the HTTP phone and the file:// display.
  // With slow decoding, keep the chart active until the first complete frame.
  if(name==='Orison')await page.evaluate(()=>{
   const native=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
   Object.defineProperty(HTMLImageElement.prototype,'src',{...native,set(s){
    if(!s.includes('landmarks/orison.png'))return native.set.call(this,s)
    Object.defineProperty(HTMLImageElement.prototype,'src',native)
    window.releasePortImage=()=>native.set.call(this,s)
   }})
  })
  if(name==='Area18')await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('.atlas-search:visible').fill(name)
  await page.locator('.map-detail .nav-row:visible').filter({hasText:name}).first().click()
  if(name==='Orison'){
   await wait(640)
   assert.deepEqual(await page.evaluate(()=>{
    const p=document.querySelector('.sl-port-scene:not([data-mini])'),c=document.querySelector('.sl-space-camera')
    const state=[p.inert,getComputedStyle(p).opacity,c.inert,getComputedStyle(c).visibility]
    window.releasePortImage()
    delete window.releasePortImage
    return state
   }),[true,'0',false,'visible'])
  }
  await wait(510)
  const panel=visible('.sl-port-scene:not([inert]):not([data-mini])')
  await panel.waitFor()
  assert.match(await panel.innerText(),/地标示意/)
  assert.ok(await page.locator('.sl-space-camera').evaluate(c=>c.inert))
  if(name==='Area18')assert.equal(await panel.evaluate(p=>p.getAnimations().length),0)
  assert.ok(await panel.locator('canvas').evaluate(e=>e.width>160&&e.height>70))
  await snap(unit+'-landmark-'+name)
  await tap('.sl-port-return')
  await wait(305)
  assert.ok(await page.locator('.sl-space-camera').evaluate(c=>!c.inert))
  if(name==='Area18')await page.emulateMedia({reducedMotion:'no-preference'})
  await page.locator('.atlas-action:visible').filter({hasText:'地标'}).first().click()
  await wait(115)
  await tap('.atlas-root')
  await wait(300)
 }
 await tap('.nav-back')
 await wait(300)
 await set(flight())
 for(const id of ['hullb','hullc','c2hercules','ironclad','ironcladassault']){
  await page.evaluate(ship=>ShipAtlas.open(ship,{manual:true}),id)
  await tap('.fr-go')
  if(id.startsWith('hull')){
   assert.equal(await page.locator('.fr-cross [data-f-area]').count(),16)
   const bad=await page.evaluate(()=>[...document.querySelectorAll('.fr-cross [data-f-area]')].filter(g=>{
    const r=g.querySelector('text').getBoundingClientRect()
    return document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)?.closest('[data-f-area]')!==g
   }).length)
   assert.equal(bad,0,'occluded rack label')
  }
  if(!id.startsWith('ironclad')){
   await tap('[data-f=mapping]')
   assert.ok(await visible('.fr-block').isVisible())
  }
  await tap('[data-f=mix]')
  await tap('[data-f=fill]')
  await snap(unit+'-mix-'+id)
  if(id.startsWith('ironclad')){
   const plan=page.locator('.fr-root')
   assert.equal(await plan.getAttribute('data-state'),'ok')
   await tap('[data-f=more-32]')
   assert.equal(await plan.getAttribute('data-state'),'over')
  }
  await page.evaluate(()=>ShipAtlas.close())
  await wait(140)
 }
 const gunner=flight();Object.assign(gunner.context,{role:'GUNNER',op:'TURRET',motion:'SEATED',turret:true,seatName:'上层左舷炮塔 / Upper port turret'});
 gunner.weapons={available:true,preset:'第一武器组 · ALL WEAPONS',groupIndex:0,list:['CF-227 Badger Laser Repeater','CF-227 Badger Laser Repeater','M7A Cannon','Attrition-3 Repeater','<test>'].map((name,j)=>({name,powered:j!==2,ready:j<2,preset:j<4}))};
 await set(gunner);await wait(240);await snap(unit+'-fire');
 const fc=visible('.sl-fire'),metrics=fc.locator('.fc-metrics');
 assert(await fc.isVisible());assert.match(await metrics.innerText(),/884\.1/);assert.match(await fc.innerText(),/上层左舷炮塔/);
 await tap('.sl-fire [data-barrel="2"]');assert.match(await metrics.innerText(),/3763\.9/);
 gunner.context.lamps.cool='MAJOR_FLASHING';gunner.weapons.list[2].powered=true;await set(gunner);
 assert.match(await fc.innerText(),/冷却系统告警/);assert(await fc.locator('[data-barrel="2"][aria-pressed="true"]').count()===1);
 await tap('.sl-fire [data-barrel="4"]');assert.equal(await fc.locator('test').count(),0);assert.doesNotMatch(await metrics.innerText(),/3763|884/);
 if(phone){await page.setViewportSize({width:390,height:844});await wait(320);await snap('mobile-fire-tall');await page.setViewportSize({width:926,height:428})}
 const remote=structuredClone(gunner);remote.context.role='CREW';remote.context.turret=false;remote.context.seatName='Remote station';await set(remote);
 assert.match(await fc.innerText(),/Remote station/);
 const empty=structuredClone(remote);empty.weapons={available:false,list:[]};await set(empty);assert.doesNotMatch(await fc.innerText(),/CF-227/);
 const land=structuredClone(remote);land.ship=null;land.flags.hasVehicle=false;await set(land);assert(await fc.isVisible());
 await set(flight());await wait(360);assert.equal(await visible('.sl-fire').count(),0);assert(await visible('#phone-map').isVisible());
 if(phone){
  await page.evaluate(()=>{window.chimes=0;const original=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){chimes++;return original.apply(this,a)}});
  const pushSound=()=>host.send('flight-alert',{key:'missile',volume:55});
  pushSound();await wait(175);assert.equal(await page.evaluate(()=>chimes),0);
  host.send('display-prefs',{boot:0,phoneSound:true,language:'zh'});await visible('#sl-enable-alerts').waitFor();pushSound();await wait(170);assert.equal(await page.evaluate(()=>chimes),0);
  await tap('#sl-enable-alerts');await wait(300);pushSound();await wait(210);assert.equal(await page.evaluate(()=>chimes),1);
  host.send('display-prefs',{boot:0,phoneSound:false,language:'zh'});await wait(150);pushSound();await wait(120);assert.equal(await page.evaluate(()=>chimes),1);
 }
}
