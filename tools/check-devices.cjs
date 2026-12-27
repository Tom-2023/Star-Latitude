'use strict'
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const sizes=[[365,800],[800,365],[956,440],[440,764],[440,894],[440,956],[1133,744],[744,1133],[902,800],[800,902],[820,360],[360,820],[426,999],[999,426],[1280,800],[1440,900],[1512,982],[1728,1117],[1366,768],[1536,864],[1920,1080],[1024,768],[1280,1024],[2560,1080],[1920,1200],[1600,1066],[1024,600],[320,568],[360,640],[390,844],[393,852],[430,932],[412,915],[480,1040],[344,882],[673,841],[820,820],[884,784],[1024,1024],[1360,980],[1075,828],[904,390],[932,430],[667,375],[740,360],[812,375],[844,390],[896,414],[980,400],[960,340],[568,320]]
module.exports=async function run({page,phone,flight,set,tap,snap,wait,visible,host}){
 const unit=phone?'mobile':'desktop',errors=[],rows=[]
 if(phone){
  assert.equal(await page.evaluate(()=>!!document.fullscreenElement),true)
  await page.evaluate(()=>document.exitFullscreen())
  await page.keyboard.press('f')
  await page.waitForFunction(()=>!!document.fullscreenElement)
  await page.evaluate(()=>document.exitFullscreen())
  await page.evaluate(()=>{
   window.fx=[]
   const a=Element.prototype.animate
   Element.prototype.animate=function(k,o){if(o?.id==='sl-reflow')fx.push(1);return a.call(this,k,o)}
  })
 }
 const m=flight()
 m.flags.landed=false;m.context.landed=false;m.context.gear='RETRACTED'
 m.flight.radarAltitude=3788;m.flight.altitude=7155;m.flight.speedMps=984
 m.context.power={main:true,engine:true,shield:true,weapon:true}
 await set(m);await wait(520)
 async function sample(name,width,height){
  await page.setViewportSize({width,height});await wait(180)
  const check=await page.evaluate(()=>{
   const el=id=>document.querySelector(id),box=x=>x.getBoundingClientRect()
   const shape=document.documentElement.dataset.shape
   const live=el('.cockpit'),bad=[],nums=[]
   const main=box(live),fence=el('#limits')?getComputedStyle(el('#limits')):null
   const gate={l:Math.max(parseFloat(fence?.paddingLeft)||0,main.left),t:Math.max(parseFloat(fence?.paddingTop)||0,main.top),r:Math.min(innerWidth-(parseFloat(fence?.paddingRight)||0),main.right),b:Math.min(innerHeight-(parseFloat(fence?.paddingBottom)||0),main.bottom)}
   for(const id of ['#phone-speed','#phone-altitude','#phone-heading','#phone-mode','#phone-strip']){
    const e=el(id);if(!e||!e.offsetWidth){bad.push(id+' missing');continue}
    const q=box(e)
    if(q.left<gate.l-1||q.right>gate.r+1||q.top<gate.t-1||q.bottom>gate.b+1)bad.push(id+' unsafe '+[q.left,q.top,q.right,q.bottom].map(Math.round))
    if(id.includes('speed')||id.includes('altitude')||id.includes('heading'))nums.push(q)
   }
   nums.forEach((a,i)=>nums.slice(i+1).forEach(b=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push('instruments overlap')}))
   const buttons=[...document.querySelectorAll('#phone-strip button')].filter(n=>n.offsetWidth>0)
   for(const e of buttons){const q=box(e);if(q.bottom>gate.b+1||q.left<gate.l-1||q.right>gate.r+1)bad.push('controls out of bounds')}
   const ink=[]
   for(const button of document.querySelectorAll('.cockpit :is(button,[role=button],.flight-status>[data-key],.port-actions button,.map-area,.flight-network>.network)')){
    if(!button.offsetWidth||button.matches('.nav-map,[hidden]')||getComputedStyle(button).visibility==='hidden')continue
    const rect=box(button),id=button.id||button.dataset.key||button.classList[0]||button.nodeName
    const walker=document.createTreeWalker(button,NodeFilter.SHOW_TEXT)
    while(walker.nextNode()){
     const t=walker.currentNode;if(!t.textContent.trim())continue
     if(t.parentElement.closest('button,[role=button]')!==button&&t.parentElement.closest('button,[role=button]')&&!t.parentElement.closest('.nav-map'))continue
     if(!t.parentElement.checkVisibility()||t.parentElement.closest('svg'))continue
     const line=document.createRange();line.selectNodeContents(t)
     for(const z of line.getClientRects()){
      if(!z.width||!z.height)continue
      const edge=Math.max(rect.x-z.x,z.right-rect.right,rect.y-z.y,z.bottom-rect.bottom)
      if(edge>1.2&&getComputedStyle(t.parentElement).textOverflow!=='ellipsis')bad.push(id+' ink '+t.textContent.trim().slice(0,14)+' +'+edge.toFixed(1))
      ink.push(t.textContent)
     }
    }
   }
   return {shape,bad,checked:ink.length,controls:buttons.length,rect:[main.x,main.y,main.width,main.height].map(Math.round),motions:window.fx?.length||0}
  })
  if(check.bad.length)errors.push({name,...check})
  rows.push({name,...check})
  if((check.bad.length&&errors.length<4)||[344,884,1512,960].includes(width)||name.startsWith('hinge'))await snap(unit+'-'+name)
  return check
 }
 for(const [w,h] of sizes)await sample(w+'x'+h,w,h)
 if(phone){
  await page.evaluate(()=>document.getElementById('limits').style.setProperty('padding','18px 36px 15px 48px','important'))
  await sample('cutout',915,412)
  const before=await page.evaluate(()=>window.fx.length)
  await page.evaluate(()=>{
   document.getElementById('limits').style.setProperty('padding','0px','important')
   Object.defineProperty(window,'viewport',{value:{segments:[{left:0,top:0,width:540,height:872},{left:563,top:0,width:540,height:872}]},configurable:true})
  })
  const folded=await sample('hinge-book',1103,872)
  assert.deepEqual(folded.rect,[0,0,540,872])
  assert.ok(folded.motions>before,'missing reflow animation')
  await page.evaluate(()=>window.viewport.segments=[{left:0,top:0,width:900,height:536},{left:0,top:562,width:900,height:536}])
  const table=await sample('hinge-table',900,1098)
  assert.deepEqual(table.rect,[0,0,900,536])
  await page.evaluate(()=>window.viewport.segments=[])
  await page.emulateMedia({reducedMotion:'reduce'})
  const flat=await sample('unfolded',1248,892)
  assert.deepEqual(flat.rect,[0,0,1248,892]);assert.equal(flat.motions,table.motions)
 }
 if(process.env.SL_QA_CAPTURE)fs.writeFileSync(path.join(process.env.SL_QA_CAPTURE,'devices-'+unit+'.json'),JSON.stringify(rows,null,2))
 console.log(unit,rows.length,'layouts',errors.length,'failures',JSON.stringify(errors.slice(0,2)))
 assert.equal(errors.length,0)
}
