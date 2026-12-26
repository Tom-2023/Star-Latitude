'use strict'
// SL_LOCAL_SUITE=prices node tools/test-live-display.cjs [phone|desktop]. Offline reports only.
const assert=require('node:assert/strict')
const {samples}=require('./test-missions-prices.cjs')
const {create}=require('../MERIDIAN-1.2/app/src/station-quotes.cjs')
module.exports=async({page,phone,host,flight,set,tap,visible,wait,snap})=>{
 const kind=phone?'phone':'desktop',raw=samples()
 let now=Math.max(Date.UTC(2026,11,26),Date.now()),offline=false,count=0
 const store=create({file:null,clock:()=>now,get:async n=>{count++;if(offline)throw Error('offline');return raw[n]}})
 const read=(site,update)=>store.site(site,update)
 if(phone)host.stationQuotes=read
 else{
  await page.exposeFunction('localQuotes',read)
  await page.evaluate(()=>{monitor.stationQuotes=window.localQuotes})
 }
 const m=flight()
 await set(m);await wait(760)
 const carry=structuredClone(m)
 carry.flags.landed=false;carry.context.gear='RETRACTED';carry.flight.speedMps=310
 const jump=async(from,to,progress,mode)=>{
  carry.quantum={state:'TRAVELING',dest:to,travelProgress:progress,remainingM:Math.round((1-progress)*9.3e5),etaSeconds:9}
  carry.location={map:{system:'stanton',origin:'Crusader',originName:from,originZh:'奥里森',destination:'Crusader',destName:to,destZh:to==='Seraphim Station'?'炽天使空间站':'自定义站',progress}}
  await set(carry)
  const local=page.locator('#phone-orbits .sl-space-camera[data-route="'+mode+'"]')
  try{await local.waitFor()}catch(e){await snap(kind+'-route-failure');console.error(await page.locator('#phone-orbits').evaluate(el=>el.innerHTML.slice(0,500)));throw e}
  if(mode==='system'){
   // At less than 115 px the unlocated phone inset intentionally suppresses
   // the range ribbon. A previous leg must not remain drawn or look current.
   assert.ok(await local.evaluate(el=>el.clientHeight<115))
   assert.equal(await local.getAttribute('data-track'),'unknown')
   assert.equal(await local.getAttribute('data-to'),'')
   assert.equal(await local.getAttribute('data-fraction'),null)
   assert.equal(await local.getAttribute('data-inset'),null)
   await snap(kind+'-local-route-unresolved')
   return
  }
  assert.equal(await local.getAttribute('data-to'),to)
  assert.equal(await local.getAttribute('data-track'),'leg')
  assert.ok(Math.abs(+(await local.getAttribute('data-fraction'))-progress)<.0001)
  if(progress===.51)await snap(kind+'-local-route-'+mode)
 }
 if(phone)await page.setViewportSize({width:390,height:844})
 await jump('Orison','Seraphim Station',.51,'local-3d')
 await jump('Orison','Seraphim Station',.98,'local-3d')
 if(phone){
  await jump('Orison','Uncatalogued site',.51,'system')
  await page.setViewportSize({width:600,height:1140});await wait(480)
 }
 await jump('Orison','Uncatalogued site',.51,'range')
 if(phone){
  await page.setViewportSize({width:926,height:428});await wait(800)
  await tap('#phone-destination')
  await visible('.map-detail .sl-space-camera[data-route="range"]').waitFor()
  await wait(820);await snap('phone-route-expanded')
  await tap('.map-detail .nav-back');await wait(480)
 }
 await set(m);await wait(620)
 await tap('#phone-orbits');await visible('.map-detail').waitFor()
 const market='.atlas .stock-sheet:visible'
 const label=page.locator(market+' .stock-refresh .atlas-fine')
 const refresh=page.locator(market+' .stock-refresh button')
 const choice=page.locator(market+' select')
 const pick=async where=>{
  const field=page.locator('.atlas .atlas-search:visible')
  await field.fill(where);await wait(330)
  await page.locator('.atlas .nav-row:visible').filter({hasText:where}).first().click()
  await refresh.waitFor();await wait(300)
 }
 const rows=page.locator(market+' .stock-items .atlas-quote')
 const fit=async sizes=>{
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});await wait(230)
   const bounds=await page.locator(market).evaluate(el=>{
    const n=el.closest('.nav-choices')
    return [n.scrollWidth-n.clientWidth,el.scrollWidth-el.clientWidth,...[...el.querySelectorAll('button,.stock-description,.atlas-quote b,.atlas-quote small')].filter(v=>v.offsetWidth>0).map(v=>v.scrollWidth-v.clientWidth)]
   })
   assert.ok(Math.max(...bounds)<3,'overflow '+width+'x'+height+' by '+Math.max(...bounds))
  }
 }
 await pick('六角湾')
 assert.equal(count,0,'view should not fetch')
 assert.ok(await label.innerText())
 await refresh.click()
 await label.filter({hasText:/上次更新|Last sync/}).waitFor({timeout:5100})
 assert.equal(count,2)
 await choice.selectOption('sell')
 await wait(310);assert.ok(await rows.count())
 await snap(kind+'-uex-hex')
 await fit(phone?[[390,844],[720,720],[926,428]]:[[1050,1680],[1024,768],[1920,1080],[1366,768]])
 await page.locator(market+' .stock-about summary').click()
 await page.locator(market+' .stock-about button').first().click()
 await wait(100)
 assert.ok(await rows.count())
 const marked=await page.locator(market+' input').inputValue()
 await page.locator('.atlas .sl-port-return').click()
 const other=structuredClone(m);other.location.map={system:'stanton',body:'Crusader',place:'Seraphim Station'}
 await set(other);await wait(620)
 assert.equal(await page.locator(market+' input').inputValue(),marked)
 assert.equal(await page.locator('.atlas .sl-port-return:visible').count(),0,'telemetry reopened dismissed station')
 await page.locator(market+' input').fill('')
 await page.locator('.atlas [data-region="nyx"]').click()
 await wait(500)
 await pick('列夫斯基')
 await choice.selectOption('buy');await wait(210)
 assert.ok(await rows.count())
 await snap(kind+'-uex-levski')
 const before=await rows.first().innerText()
 now+=1800001;offline=true
 await refresh.click()
 await label.filter({hasText:/更新失败|Sync failed/}).waitFor({timeout:3000})
 assert.equal(await rows.first().innerText(),before)
 assert.equal(count,3)
 const result=await page.evaluate(async()=>{
  const read=monitor.stationQuotes
  const first=read('stanton/Area18'),second=read('stanton/Seraphim Station',true)
  const both=await Promise.all([first,second])
  return both.map(v=>v?.key||null)
 })
 assert.ok(result[0]===null||result[0]==='stanton/Area18')
 assert.ok(result[1]===null||result[1]==='stanton/Seraphim Station')
 await snap(kind+'-uex-expired')
 console.log('PASS',kind,'station prices. Shop, quote, private read, disconnected recovery, resize, fast changes.')
}
