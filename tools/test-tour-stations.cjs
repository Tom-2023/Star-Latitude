'use strict'
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {dashboard,dir,chromiumPath,cases}=require('./test-tour-portal.cjs')
const path=require('node:path'),assert=require('node:assert/strict')
const option=(key,value)=>process.argv.find(q=>q.startsWith('--'+key+'='))?.split('=')[1]||value
const rev=option('rev','00'),only=option('only','all'),capture=option('capture','yes')!=='no'
const sizeList=option('sizes','1440x900').split(',').map(p=>p.split('x').map(Number))
const sample=[
 ['grim','GrimHEX','stanton','Skutters'],['lev','Levski','nyx','Café Musain'],['seraph','Seraphim Station','stanton','ASOP'],
 ['check','Checkmate','pyro','Contested Zone'],['ruin','Ruin Station','pyro','Contested Zone'],['orbit','Orbituary','pyro','Contested Zone']
]
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const {page,errors}=await dashboard(browser,cases[1])
  await page.evaluate(()=>{
   CommandTour.stop('seat')
   clearInterval(window.send)
   const p=window.testPayload
   p.ship=null;p.context.motion='ON_FOOT';p.context.role='ON_FOOT';p.context.seatName='';p.context.turret=false
   p.flags={onFoot:true,hasVehicle:false,landed:true};p.location={walkingArea:'public',map:{}}
   window.send=setInterval(window.testFeed,80)
  })
  const snap=async name=>{
   if(!capture)return
   const {width,height}=page.viewportSize()
   await page.screenshot({path:path.join(dir,'tour-way-'+name+'-'+width+'x'+height+'-'+rev+'.png')})
  }
  for(const [width,height] of sizeList){
   await page.setViewportSize({width,height})
   for(const [id,place,system,site] of sample){
    if(only!=='all'&&!only.includes(id))continue
    await page.evaluate(({place,system,site})=>{
     window.FieldAtlas?.close()
     window.testPayload.location={walkingArea:'public',map:{place,system,site}}
     window.testFeed()
    },{place,system,site})
    await page.waitForTimeout(id==='grim'?3400:260)
    const details=await page.evaluate(()=>{
     const m=document.querySelector('.ground-nav:not([hidden])'),q=s=>m?.querySelector(s)
     return [q('.route-city b')?.innerText,q('.route-from')?.innerText,q('.route-to')?.innerText,q('.foot-plan svg')?.className.baseVal||'none',q('.foot-plan svg')?.querySelectorAll('[data-stop]').length]
    })
    console.log(id,...details)
    await snap(id)
    if(id==='lev'){
     await page.evaluate(()=>document.querySelector('.ground-nav:not([hidden]) [data-level="1"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true})))
     await snap('lev-l1')
    }
    if(!['check','ruin','orbit'].includes(id))continue
    const count=await page.evaluate(id=>{
     FieldAtlas.open(id,{standalone:false})
     return FieldPlans[id]?.levels?.length||0
    },id)
    for(let i=0;i<count;i++){
     await page.evaluate(i=>document.querySelector('.sf-floors [data-layer="'+i+':0"]')?.click(),i)
     await page.waitForTimeout(80)
     await snap(id+'-'+(i+1))
    }
   }
  }
  assert.deepEqual(errors,[])
  await page.close()
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
