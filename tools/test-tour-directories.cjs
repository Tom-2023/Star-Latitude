'use strict'
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {dashboard,chromiumPath,cases}=require('./test-tour-portal.cjs')
const assert=require('node:assert/strict')
const routes=require('../MERIDIAN-1.2/app/src/renderer/v5/ground-data.js')
function firstPass(){
 const r=routes.nets.ruin
 for(const target of [3,5]){
  const east=routes.route(r,0,target)
  assert.ok(east.length,'Missing board path')
  assert.ok(east.some(edge=>edge.a===4),'Vault gate bypass for '+target)
 }
 for(const [a,b] of [[2,4],[5,4]])assert.deepEqual(routes.route(r,a,b),[],'No return via timer gate')
}
;(async()=>{
 firstPass()
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const {page,errors}=await dashboard(browser,cases[1])
  await page.evaluate(()=>{
   CommandTour.stop('seat');clearInterval(window.send);window.FieldAtlas?.close()
   window.sideApi=GroundNav.mount(true)
   const p=window.testPayload
   p.ship=null;p.context.motion='ON_FOOT';p.context.role='ON_FOOT';p.context.seatName='';p.context.turret=false
   p.flags={onFoot:true,hasVehicle:false,landed:true};p.location={walkingArea:'public',map:{}}
   p.source='demo';p.context.game='IN_GAME';p.contract=null
  })
  let casesChecked=0,issues=[]
  for(const [width,height] of [[1440,900],[390,844],[844,390],[720,720],[800,1280],[568,320]]){
   await page.setViewportSize({width,height})
   for(const lang of ['zh','en']){
    const summary=await page.evaluate(({lang,width,height})=>{
     window.StarDisplay?.apply?.({language:lang,pixelShift:false})
     const ui=document.querySelectorAll('.ground-nav'),g=ui[ui.length-1],api=window.sideApi
     const errors=[],stops=Object.values(FootRoutes.nets).filter(n=>n.station||n.kind==='cz'||n.id==='levski')
     const find=s=>g.querySelector(s),many=s=>[...g.querySelectorAll(s)]
     const send=(selector,key='')=>{
      const target=find(selector)
      if(!target)throw new Error(selector)
      target.dispatchEvent(key?new KeyboardEvent('keydown',{key,bubbles:true}):new MouseEvent('click',{bubbles:true}))
     }
     let n=0
     for(const net of stops){
      const fail=(code,detail)=>errors.push({lang,width,height,id:net.id,code,detail})
      const p=window.testPayload;p.demoStop=net.id;p.location.map={place:net.id,system:net.station?.system||''}
      api.update(p,false)
      const active=()=>find('.foot-plan .walk-directory')
      if(!active())throw Error('No directory '+net.id)
      const check=(expect,what)=>{
       const svg=active(),marks=many('.foot-plan [data-stop]')
       if(/NaN|undefined|Infinity/.test(svg.innerHTML))fail('svg',what)
       if(marks.length!==expect)fail('stopCount',[expect,marks.length,what])
       const frame=svg.getBoundingClientRect()
       const texts=[...svg.querySelectorAll('text')].map(node=>[node,node.getBoundingClientRect()])
       for(let j=0;j<texts.length;j++){
        const [node,a]=texts[j]
        if(a.left<frame.left-2||a.right>frame.right+2||a.top<frame.top-2||a.bottom>frame.bottom+2)fail('caption cropped',node.textContent)
        for(const [other,b] of texts.slice(j+1)){
         if(a.left<b.right-2&&a.right>b.left+2&&a.top<b.bottom-2&&a.bottom>b.top+2)fail('collision',[node.textContent,other.textContent,what])
        }
       }
       for(const node of many('.foot-plan [data-stop] text,.foot-plan [data-level] text')){
        const parent=node.closest('[data-stop],[data-level]'),plate=parent.querySelector('path')
        if(!plate||plate.hasAttribute('transform')||!plate.hasAttribute('fill')||plate.getAttribute('fill')==='none')continue
        const a=plate.getBoundingClientRect(),b=node.getBoundingClientRect()
        if(a.width>12&&a.height>5&&(b.left<a.left-1.5||b.right>a.right+1.5||b.bottom>a.bottom+1.5||b.top<a.top-1.5))fail('overflow',[node.textContent,Math.round(a.width),Math.round(b.width),what])
       }
       n++
      }
      check(net.nodes.length,'all')
      if(net.id==='levski'){
       for(const [i,ids] of net.levels.entries()){
        send('[data-level="'+i+'"]',i===1?'Enter':'')
        check(ids.length,'L'+i)
        send('[data-level="all"]')
       }
      }
      const q=[...active().querySelectorAll('[data-stop]')],first=q[0].dataset.stop,last=q.at(-1).dataset.stop
      send('[data-stop="'+first+'"]')
      send('[data-stop="'+last+'"]','Enter')
      const before=[find('.route-from').textContent,find('.route-to').textContent]
      if(find('.walk-style').hidden)fail('toggleHidden')
      send('.walk-style')
      if(active())fail('rollback')
      send('.walk-style')
      if(!active()||before[0]!==find('.route-from').textContent||before[1]!==find('.route-to').textContent)fail('state')
     }
     return {n,errs:errors.slice(0,10),count:stops.length}
    },{lang,width,height})
    casesChecked+=summary.n;issues.push(...summary.errs)
    if(process.argv.includes('--debug'))console.log(lang,width,height,summary.count,summary.errs.slice(0,2))
   }
  }
  console.log('Checked directory states',casesChecked,'issues',issues.length)
  if(issues.length)console.log(issues.slice(0,4))
  assert.deepEqual(errors,[])
  assert.equal(issues.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
