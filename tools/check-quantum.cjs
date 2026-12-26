'use strict'
const assert=require('node:assert/strict')
module.exports=async function run({page,phone,flight,set,tap,snap,visible,wait}){
 const label=phone?'phone':'desktop',m=flight()
 m.flags.landed=m.context.landed=false;m.context.gear='RETRACTED'
 m.context.power={main:true,engine:true,shield:true,weapon:true}
 m.flight.speedMps=850
 const catalog=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
 const jump=(p,k='rsi')=>{
  const row=catalog.find(c=>c.name===({rsi:'Polaris',orig:'400i',drak:'Corsair',crus:'C2 Hercules'}[k]))||catalog.find(c=>c.code===k)
  if(row)m.ship={...row,nameEn:row.name,makerKey:k}
  else m.ship={name:'Telemetry',nameZh:'未知',makerKey:'default'}
  m.quantum={state:'TRAVELING',dest:'microTech',etaSeconds:Math.ceil(300*(1-p)),remainingM:30500000000*(1-p),travelProgress:p,leg:{seconds:p*300,progress:p,kmps:101666.7,spentPct:15*p,projectedPct:15}}
  Object.assign(m.location.map,{origin:'Crusader',destination:'microTech',progress:p})
 }
 jump(.96);await set(m)
 await visible('#phone-progress').waitFor({timeout:5300})
 await wait(320)
 await snap(label+'-qt96')
 await tap('#phone-qswitch');await wait(200)
 assert.match(await visible('#phone-qsecondary').innerText(),/ETA/)
 assert.ok(await page.evaluate(()=>document.querySelector('#phone-progress').getBoundingClientRect().top>=document.querySelector('#phone-qswitch').getBoundingClientRect().bottom))
 assert.doesNotMatch(await visible('#phone-quantum').innerText(),/均速|km\/s|AVG|预计本段耗油/)
 await snap(label+'-qt-distance-new')
 console.log(label,await page.evaluate(()=>['#phone-qvalue','#phone-qswitch','#phone-quantum .sl-cabin'].map(sel=>{
   const x=document.querySelector(sel);return x?[x.offsetWidth,x.offsetHeight,getComputedStyle(x).fontSize]:[]
 })))
 const problems=[]
 for(const [i,k] of 'rsi orig drak anvl crus misc aegs cnou argo mrai gama krig espr vncl xnaa banu grey tmbl grin default'.split(' ').entries()){
  const p=[.96,.979,.988,.999,1][i%5]
  jump(p,k);await set(m)
  const diag=await page.evaluate(()=>{
   const q=s=>[...document.querySelectorAll(s)].find(x=>x.offsetWidth>0)
   const sample=['#phone-observed','#phone-qvalue','#phone-qsecondary','#phone-progress','#phone-qswitch'].map(id=>{
    const a=q(id);if(!a)return {id,hidden:true}
    const b=a.getBoundingClientRect(),parent=q('#phone-quantum').getBoundingClientRect()
    return {id,excess:a.scrollWidth-a.clientWidth,text:a.textContent,cut:b.bottom>parent.bottom+1||b.right>parent.right+1||b.x<parent.x-1||b.y<parent.y-1}
   })
   return {sample,width:q('#phone-progress i')?.clientWidth,brand:q('.cockpit').dataset.maker}
  })
  const clearance=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   return rect('#phone-qswitch').top-Math.max(rect('#phone-qvalue').bottom,rect('#phone-qunit').bottom)
  })
  if(clearance<3)problems.push([k,'qt gap',clearance])
  const bad=diag.sample.filter(x=>x.cut||x.hidden||x.excess>2)
  if(bad.length||!(diag.width>=20)||!diag.sample[0]?.text?.includes((Math.round(p*1000)/10)+'%'))problems.push([k,diag.brand,diag.width,bad])
  if(p>=.999)assert.equal(await page.locator('.exit-leg').count(),0)
  if(i===2||i===4)await snap(label+'-qt-'+k)
 }
 m.quantum={state:'COOLDOWN',lastLeg:{progress:1,kmps:101666.7,spentPct:15,completed:true}};m.location.map={system:'stanton',body:'microTech',place:'New Babbage'}
 m.ship=flight().ship;await set(m)
 await snap(label+'-cruise-clean')
 assert.equal(await page.locator('#phone-qreceipt').count(),0)
 assert.doesNotMatch(await visible('.nav-map').innerText(),/均速|km\/s|AVG|QF −/)
 delete m.quantum.lastLeg;m.defense.hull=6;await set(m)
 const warning=page.locator('.emergency-warning'),edge=page.locator('.sl-hull-perimeter')
 const full=async()=>{assert.ok(await warning.isVisible());assert.equal(await edge.isVisible(),false)}
 const edgeOnly=async()=>{assert.ok(await edge.isVisible());assert.equal(await warning.isVisible(),false);assert.equal(await edge.innerHTML(),'')}
 await wait(1950)
 await full()
 const rect=await warning.boundingBox(),view=page.viewportSize()
 assert.ok(rect.width>=view.width-1&&rect.height>=view.height-1)
 await snap(label+'-eject-full')
 const contact=async(x,y)=>phone?page.touchscreen.tap(x,y):page.mouse.click(x,y)
 const target=await visible('#phone-mode').boundingBox()
 const middle=[target.x+target.width/2,target.y+target.height/2]
 await page.evaluate(()=>{window.modeClicks=0;document.querySelector('#phone-mode').addEventListener('click',()=>window.modeClicks++)})
 await contact(...middle);await wait(320)
 await edgeOnly()
 assert.equal(await page.evaluate(()=>window.modeClicks),0)
 assert.equal(await page.locator('.emergency-warning .message').isVisible(),false)
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.sl-hull-perimeter')).pointerEvents),'none')
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.sl-hull-perimeter')).animationName),'sl-perimeter')
 await snap(label+'-eject-border')
 await contact(...middle);assert.equal(await page.evaluate(()=>window.modeClicks),1)
 await contact(...middle)
 m.defense.hull=12;await set(m);await edgeOnly()
 m.defense.hull=20;await set(m);await wait(520)
 assert.equal(await visible('.emergency-warning').count(),0);assert.equal(await edge.isVisible(),false)
 m.defense.hull=10;await set(m)
 await full()
 await contact(6,6);await edgeOnly()
 console.log(label,'20 progress renders',JSON.stringify(problems.slice(0,4)))
 assert.equal(problems.length,0,'progress geometry failed')
}
