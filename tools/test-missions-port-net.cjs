'use strict'
// Stall just the two existing local images; send nothing outside the fixture.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=process.env.SL_QA_PORT_OUT||path.resolve(__dirname,'../out/qa1226/mission-port-net')
fs.mkdirSync(dir,{recursive:true})
process.env.SL_LOCAL_SUITE='map'
process.env.SL_QA_CAPTURE=dir
process.argv[2]='phone'
require('./check-map.cjs')
require.cache[require.resolve('./check-map.cjs')].exports=async({page,flight,set,snap,wait})=>{
 const m=flight(),box='#phone-orbits ',log=[],seen=[]
 const focus=async(place,body,key)=>{
  m.location={map:{system:'stanton',place,body,level:'city'}}
  await set(m)
  await page.locator(box+'.sl-port-scene[data-port="'+key+'"]').waitFor({timeout:1800})
  return page.locator(box+'.sl-port-scene[data-port="'+key+'"]')
 }
 await page.route('**/landmarks/area18.png',async route=>{
  const n=seen.push(Date.now())
  if(n===1){
   try{await page.waitForTimeout(5100)}catch{return}
   try{await route.abort()}catch{}
  }else if(n===2)await route.abort()
  else{
   await page.waitForTimeout(970)
   await route.continue()
  }
 })
 await set(m);await wait(750)
 for(const pass of ['stall','dropped','slow']){
  await focus('New Babbage','microTech','nbis');await wait(370)
  const start=Date.now()
  if(pass==='dropped'){
   m.location={map:{system:'stanton',place:'Area18',body:'ArcCorp',level:'city'}}
   await set(m)
  }else{
   const el=await focus('Area18','ArcCorp','area18')
   await wait(540)
   const cold=await el.evaluate(c=>({inert:c.inert,opacity:getComputedStyle(c).opacity,text:c.innerText}))
   console.log(cold)
   assert.ok(cold.inert&&Number(cold.opacity)>.6&&cold.text.includes('Riker Memorial Spaceport')&&cold.text.includes('莱克纪念'))
   log.push({pass,cold});await snap('weak-'+pass+'-label')
  }
  const endpoint=pass==='slow'?'.sl-port-scene[data-port="area18"]:not([inert])':'.sl-local-orbit'
  await page.locator(box+endpoint).waitFor({timeout:4800})
  await wait(290)
  await snap('weak-'+pass+'-result')
  log.push({pass,endpoint,elapsed:Date.now()-start})
 }
 console.log(log)
 assert.equal(seen.length,3)
 fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({seen,log},null,2))
}
require('./test-live-display.cjs')
