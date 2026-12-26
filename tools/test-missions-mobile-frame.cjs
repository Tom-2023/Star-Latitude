'use strict'
// In-process observation of a real paired phone page with synthetic telemetry
// from test-live-display. Do not record OS windows, audio or game data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const tag=(process.argv[2]||'trial').replace(/[^\w-]/g,'')
const rate=Math.max(1,Math.min(8,Number(process.argv[3])||1))
const quick=process.argv.includes('--quick'),hot=process.argv.includes('--hot')
const only=process.argv.find(s=>s.indexOf('--only=')===0)?.slice(7).split(',')
const base=path.resolve('out/qa1226/mission-mobile-frames-'+tag)
fs.mkdirSync(base,{recursive:true})
process.env.SL_LOCAL_SUITE='stories';process.env.SL_QA_CAPTURE=base;process.argv[2]='phone'
require('./check-stories.cjs')
const round=x=>Math.round(x*100)/100
const series=a=>{
 const items=a.slice().sort((a,b)=>a-b)
 const q=p=>round(items[Math.floor(p*(items.length-1))]||0)
 return {n:items.length,p50:q(.5),p95:q(.95),max:q(1),over50:items.filter(d=>d>50.5).length}
}
const diff=times=>times.slice(1).map((t,i)=>t-times[i])
const profilerRank=p=>{
 const id=new Map(p.nodes.map(n=>[n.id,n.callFrame])),rows=new Map()
 for(const k of p.samples){
  const n=id.get(k),key=(n.url||'').split('/').pop().split('?')[0]+':'+(n.lineNumber+1)+' '+n.functionName
  rows.set(key,(rows.get(key)||0)+1)
 }
 return [...rows].sort((a,b)=>b[1]-a[1]).slice(0,17).map(([name,n])=>[name,round(n/p.samples.length*100)])
}
require.cache[require.resolve('./check-stories.cjs')].exports=async({page,phone,host,flight,set,wait,tap})=>{
 assert.ok(phone)
 const cfg={phoneBriefings:true,boot:0,desktopPage:'auto',pilotTour:false,captainTour:false,qvTrigger:'contract',language:'zh'}
 const m=flight()
 m.context.power={main:true,engine:true}
 host.send('display-prefs',cfg)
 await set(m);await wait(1790)
 const cd=await page.context().newCDPSession(page)
 await cd.send('Performance.enable')
 if(hot)await cd.send('Profiler.enable')
 await cd.send('Emulation.setCPUThrottlingRate',{rate})
 if(process.argv.includes('--retina'))await cd.send('Emulation.setDeviceMetricsOverride',{width:926,height:428,deviceScaleFactor:2,mobile:true})
 const metrics=async()=>Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(o=>[o.name,o.value]))
 const env=await page.evaluate(()=>{
  const proto=CanvasRenderingContext2D.prototype,sample={on:false,at:0,active:null,frames:[],slow:[],jobs:[],casts:[],count:0,root:null}
  const nativeFrame=requestAnimationFrame.bind(window)
  let token=-1,lastDraw=-1
  window.requestAnimationFrame=fn=>nativeFrame(t=>{
   if(!sample.on)return fn(t)
   const start=performance.now()
   if(token!==t){sample.casts.push(start);token=t}
   const prev=sample.active
   const info=sample.active={t,start,name:fn.name,paint:false,back:false}
   try{return fn(t)}finally{
    info.dt=performance.now()-start
    if(info.paint||info.dt>.5||info.back)sample.jobs.push(info)
    sample.active=prev
   }
  })
  for(const key of ['setTransform','clearRect']){
   const original=proto[key]
   proto[key]=function(...args){
    if(sample.on){
     if(this.canvas===sample.root){
      if(sample.active)sample.active.paint=true
      if(!sample.active||lastDraw!==sample.active.t){
       lastDraw=sample.active?.t
       sample.frames.push(performance.now())
      }
     }else if(sample.active&&this.canvas.isConnected)sample.active.back=this.canvas.className||this.canvas.parentElement?.className||'canvas'
    }
    return original.apply(this,args)
   }
  }
  if(window.PerformanceObserver)try{
   new PerformanceObserver(items=>{
    for(const r of items.getEntries())if(sample.on)sample.slow.push([+r.startTime.toFixed(1),+r.duration.toFixed(1)])
   }).observe({type:'longtask'})
  }catch{}
  window.mobileProbe=sample
  window.propFilm=()=>window.StrikeBrief?.current||window.SLMissionFilm?.current
  return {w:innerWidth,h:innerHeight,dpr:devicePixelRatio,cores:navigator.hardwareConcurrency,device:document.body.dataset.device}
 })
 const results=[]
 const save=()=>fs.writeFileSync(path.join(base,'summary.json'),JSON.stringify({rate,env,results},null,2))
 const measure=async(id,sec,ms,selector)=>{
  const name=id+'-'+sec
  if(sec>0){
   await page.evaluate(pos=>propFilm().jump(pos*1000,false),sec)
   await wait(180)
  }
  if(hot)await cd.send('Profiler.start')
  const start=await metrics()
  const report=await page.evaluate(async({selector,ms})=>{
   const p=mobileProbe
   p.root=selector?document.querySelector(selector):propFilm().root.querySelector('canvas')
   if(!p.root)throw Error('Missing active canvas')
   p.casts=[];p.jobs=[];p.slow=[];p.frames=[]
   const origin=propFilm()?.time||0
   p.on=true
   const t=performance.now()
   await new Promise(r=>setTimeout(r,ms))
   p.on=false
   return {duration:performance.now()-t,from:origin,to:propFilm()?.time||0,frames:p.frames,slow:p.slow,jobs:p.jobs,casts:p.casts,w:p.root.width,h:p.root.height,connected:p.root.isConnected}
  },{selector,ms})
  const last=await metrics()
  const cpu=hot?profilerRank((await cd.send('Profiler.stop')).profile):null
  const elapsed=last.Timestamp-start.Timestamp
  const share=k=>round((last[k]-start[k])*100/elapsed)
  const photo=report.frames,frameGaps=diff(photo),jobs=report.jobs
  const result={name,from:round(report.from),to:round(report.to),w:report.w,h:report.h,seconds:round(report.duration/1000),
    fps:round((photo.length-1)*1000/(photo.at(-1)-photo[0])),gaps:series(frameGaps),appRaf:series(diff(report.casts)),
    scriptPaint:series(jobs.filter(f=>f.paint).map(f=>f.dt)),background:series(jobs.filter(f=>f.back&&!f.paint).map(f=>f.dt)),
    taskPercent:share('TaskDuration'),scriptPercent:share('ScriptDuration'),layoutPercent:share('LayoutDuration'),stylePercent:share('RecalcStyleDuration'),
    heapMiB:round(last.JSHeapUsedSize/1048576),heapChange:round((last.JSHeapUsedSize-start.JSHeapUsedSize)/1048576),
    hidden:[...new Set(jobs.map(x=>x.back).filter(Boolean))],longTasks:report.slow.length,cpu}
  results.push(result)
  console.log(name,result.fps,'fps p95',result.gaps.p95,'ms JS',result.scriptPaint.p95,'main',result.taskPercent,'%',result.background.n,'background')
  fs.writeFileSync(path.join(base,name+'.json'),JSON.stringify(report))
  save()
  assert.ok(report.connected&&photo.length>2,'No drawing '+name)
 }
 const length=quick?1450:3200
 const close=async()=>{
  await page.evaluate(()=>{window.SLMissionFilm?.clear();window.StrikeBrief?.clear()})
  await wait(480)
 }
 const sections=[['orison','Siege of Orison',[0,12,43,74]],['tsg','Seeking Tactical Strike Group',[0,8,34,73]],['nyx',null,[0,11,23,39]]]
 let briefSeq=0
 for(const [id,title,times] of sections){
  if(only&&!only.includes(id))continue
  m.contract=title?{id:String(548+briefSeq),title,briefSeq:++briefSeq,trackedMs:45100}:null
  await set(m);await wait(360)
  if(id==='nyx')host.send('brief',{key:id,full:true})
  await page.waitForFunction(()=>propFilm()?.time>120,null,{timeout:9000})
  const film=await page.evaluate(()=>propFilm()?.id||'tsg')
  assert.equal(film,id)
  for(const sec of quick?times.slice(0,2):times)await measure(id,sec,length)
  await close()
 }
 if(!only||only.includes('map')){
  m.contract=null;m.location={map:{system:'nyx',body:'Delamar',place:'Levski',level:'station'}}
  await set(m)
  const mini='#phone-orbits .sl-port-scene[data-port="levski"]:not([inert]) canvas'
  await page.locator(mini).waitFor({timeout:4500})
  await wait(1420)
  await measure('local',0,length,mini)
  await tap('#phone-orbits')
  const sel='.atlas .nav-large .sl-space-camera'
  await page.locator(sel).waitFor()
  if(await page.locator(sel).getAttribute('data-scope')!=='nyx')await page.locator('.atlas [data-region="nyx"]').click()
  await wait(800)
  await measure('system',0,length,sel)
  await page.locator('.atlas .nav-row:visible').filter({hasText:'德拉玛'}).first().click()
  await page.locator(sel+'[data-scope="Delamar"]').waitFor()
  await wait(1080)
  await measure('delamar',0,length,sel)
 }
 await cd.send('Emulation.setCPUThrottlingRate',{rate:1})
 await cd.detach()
}
require('./test-live-display.cjs')
