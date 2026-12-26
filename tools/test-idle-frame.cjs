'use strict'
// Render budget probe in an isolated headless browser. These are frame callback intervals,
// not measured display latency on an actual phone or any claim about physical-device FPS.
const {launch,out}=require('./test-replay-platform.cjs')
const {install,tones,issues}=require('./test-idle.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
async function run(browser,theme,glassTone,dpr){
 const env=await install(browser,true,{prefs:{theme,glassTone,boot:-1},dpr,onConnect:async(page,connect)=>{
  await page.addInitScript(()=>{
   let start
   const series=window.intervals=[],long=window.long=[]
   if(PerformanceObserver.supportedEntryTypes?.includes('longtask'))new PerformanceObserver(batch=>{
    for(const row of batch.getEntries())if(start&&row.startTime-start<2200)long.push(Math.round(row.duration))
   }).observe({type:'longtask'})
   requestAnimationFrame(function frame(t){
    if(!start&&document.querySelector('.idle-entry:not([hidden])'))start=t
    if(start){
     series.push(t)
     if(t-start>2200)return
    }
    requestAnimationFrame(frame)
   })
  })
  await connect()
  await page.waitForFunction(()=>window.intervals.length>1&&window.intervals.at(-1)-window.intervals[0]>=2200)
 }})
 try{
  const result=await env.page.evaluate(()=>{
   const dt=window.intervals.slice(1).map((t,i)=>t-window.intervals[i]).sort((a,b)=>a-b)
   const quant=q=>Math.round(dt[Math.floor((dt.length-1)*q)]*100)/100
   const n=dt.length,duration=window.intervals.at(-1)-window.intervals[0]
   return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,samples:n,avgCallbackHz:+(1000*n/duration).toFixed(1),
    spikes:window.intervals.slice(1).flatMap((x,i)=>x-window.intervals[i]>=40?[[Math.round(x-window.intervals[0]),Math.round(x-window.intervals[i])]]:[]),p50:quant(.5),p95:quant(.95),max:quant(1),moreThan50:dt.filter(t=>t>50.05).length,longTaskMs:window.long}
  })
  assert.equal(result.dpr,dpr)
  return {theme,glassTone,...result}
 }finally{await env.stop()}
}
;(async()=>{
 const b=await launch(),metrics=[]
 try{
  const dpr=Number(process.env.SL_DPR)||2
  for(const [theme,tone] of process.env.SL_PERF_REVERSE?[...tones].reverse():tones){
   const row=await run(b,theme,tone,dpr)
   console.log(row.theme,row.glassTone,row.avgCallbackHz,row.p95,row.max,row.moreThan50,row.longTaskMs,row.spikes.slice(0,6))
   metrics.push(row)
  }
  assert.deepEqual(issues,[])
  fs.writeFileSync(path.join(out,'idle-frame-'+dpr+(process.env.SL_PERF_REVERSE?'-reversed':'')+'.json'),JSON.stringify({browser:b.version(),device:'phone emulation, real MobileHost, no game',metrics},null,1))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
