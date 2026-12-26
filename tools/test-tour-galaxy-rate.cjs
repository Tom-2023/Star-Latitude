'use strict'
// Exercise the real tour controller in an isolated Chromium window. Every
// production asset is loaded through test-tour-media's local file allowlist.
// --clock runs against actual display callbacks and a muted local audio sink.
const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const V=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5'),base=path.resolve(__dirname,'../out/qa1226/galaxy-review')
const before=process.argv.includes('--before'),dest=path.join(base,before?'before':process.argv.includes('--r3')?'r3':'after')
fs.mkdirSync(dest,{recursive:true})
const rates=[60,90,120]
function simulate(){
 const ctx={module:{exports:{}},require:id=>require(path.join(V,id))}
 const src=fs.readFileSync(path.join(V,'command-tour.js'),'utf8')
 vm.runInNewContext(src.replace('const api=Object.freeze({available','const api=Object.freeze({galaxyCadence,available'),ctx)
 const {galaxyCadence,compile}=ctx.module.exports
 const checks=[]
 for(const hz of rates)for(const role of ['captain','pilot'])for(const mode of ['steady','jitter','load','recovery','dropped']){
  const scene=compile('galaxy',undefined,role),gate=galaxyCadence(scene),step=1000/hz
  const s={elapsedMs:0,index:-1,last:-Infinity}
  const stamps=[]
  for(let frame=0;frame<Math.ceil(scene.durationMs/step);frame++){
   const now=frame*step+(mode==='jitter'?Math.sin(frame*.57)*.26:0)
   if(mode==='dropped'&&frame%450===0&&frame>0)continue
   if(!gate.due(s,now))continue
   s.index=scene.cues.findLastIndex(q=>now>=q.startMs)
   s.last=s.elapsedMs=now
   const cost=mode==='load'||mode==='recovery'&&now<3600?29:1.8
   gate.cost(cost,now)
   stamps.push({now,frame})
  }
  const phase=(a,b)=>{
   const rows=stamps.filter(q=>q.now>=a&&q.now<b)
   const intervals=rows.slice(1).map((q,i)=>q.frame-rows[i].frame)
   return [...new Set(intervals)]
  }
  const motion=phase(314,1950),eng=phase(31900,32900),bay=phase(43050,44050),rest=phase(34500,37000),ending=phase(56600,58000)
  if(mode==='steady'||mode==='jitter'){
   for(const p of [motion,eng,bay,ending])assert.deepEqual(p,[hz===120?2:1],JSON.stringify([hz,mode,p]))
   assert.deepEqual(rest,[hz/30])
  }
  if(mode==='load')assert.deepEqual(eng,[hz/30])
  if(mode==='recovery')assert.deepEqual(ending,[hz===120?2:1])
  const lag=Math.max(...stamps.slice(1).map((d,i)=>d.now-stamps[i].now))
  assert.ok(lag<53)
  checks.push({hz,role,mode,motion,eng,bay,rest,ending,lag:+lag.toFixed(2)})
 }
 fs.writeFileSync(path.join(dest,'cadence-matrix.json'),JSON.stringify(checks,null,1))
 console.log('PASS',checks.length,'full-length simulations')
}
async function init(browser){
 const {page,errors}=await setup(browser)
 if(before){
  await page.route(/\/v5\/(command-tour|command-tour-spec|command-tour-fleet|deck-surface)\.js$/,r=>r.fulfill({path:path.join(base,'before',path.basename(r.request().url()))}))
  await page.reload()
 }
 await ready(page,'galaxy')
 return {page,errors}
}
async function run(browser){
 const {page,errors}=await init(browser)
 const matrix=await page.evaluate(rates=>{
  let now=1000,handle=0,callbacks=new Map()
  performance.now=()=>now
  window.requestAnimationFrame=fn=>{callbacks.set(++handle,fn);return handle}
  window.cancelAnimationFrame=h=>callbacks.delete(h)
  const cases=[]
  const fail=t=>{throw Error(t)}
  for(const ship of ['galaxy','890jump'])for(const hz of rates){
   const step=1000/hz,offset=31390
   const ctl=CommandTour
   if(!ctl.play({ship,role:'captain',startMs:offset,voice:false,motion:false}))fail('start')
   const start=now,list=[]
   function next(n=1){
    now+=n*step
    if(callbacks.size!==1)fail('parallel rAF chains')
    const [id,cb]=callbacks.entries().next().value
    callbacks.delete(id)
    const prev=ctl.state().elapsedMs
    cb(now)
    const ms=ctl.state().elapsedMs
    if(ms!==prev)list.push({i:Math.round((now-start)/step),ms})
   }
   for(let i=0;i<hz*2.85;i++)next()
   function span(a,b){
    const ticks=list.filter(x=>x.ms>a&&x.ms<b)
    if(ticks.length<9)fail('insufficient samples')
    return [...new Set(ticks.slice(1).map((t,i)=>t.i-ticks[i].i))]
   }
   const moving=span(31850,32880),still=span(33200,34175)
   const drift=Math.max(...list.map(d=>Math.abs(d.ms-(offset+d.i*step))))
   ctl.pause(true);next()
   const hold=ctl.state().elapsedMs
   for(let j=0;j<hz/4;j++)next()
   if(hold!==ctl.state().elapsedMs)fail('pause drift')
   ctl.seek(42870);next()
   if(ctl.state().elapsedMs!==42870)fail('paused seek')
   ctl.pause(false);next(2)
   for(let i=0;i<hz*1.35;i++)next()
   const bay=span(43095,44045)
   ctl.stop('test')
   if(callbacks.size!==0||ctl.state().active)fail('rAF leak')
   cases.push({ship,hz,moving,still,bay,drift})
  }
  return cases
 },rates)
 assert.deepEqual(errors,[])
 fs.writeFileSync(path.join(dest,'cadence-browser.json'),JSON.stringify(matrix,null,2))
 for(const x of matrix){
  const fast=!before&&x.ship==='galaxy'
  const expected=fast?(x.hz===120?2:1):Math.ceil((1000/36-1)*x.hz/1000)
  assert.deepEqual(x.moving,[expected])
  assert.deepEqual(x.bay,[expected])
  assert.deepEqual(x.still,[fast?x.hz/30:expected])
  assert.ok(x.drift<.001)
 }
 console.log('PASS full controller, fixed refresh ratios, hold, seek, cleanup',matrix.length)
 await page.close()
}

async function realtime(browser){
 const {page,errors}=await init(browser)
 const rows=await page.evaluate(async profile=>{
  const samples=[]
  const owners={}
  if(profile)for(const key of ['drawImage','stroke','fill','clip','setTransform','fillRect','fillText','transform','save','restore','measureText','setLineDash','beginPath','arc','lineTo','moveTo']){
   const original=CanvasRenderingContext2D.prototype[key]
   CanvasRenderingContext2D.prototype[key]=function(...args){
    const t=performance.now(),ret=original.apply(this,args),dt=performance.now()-t
    if(dt>.7)(owners[key]??=[]).push([+dt.toFixed(2),this.canvas.width,this.canvas.className,new Error().stack.split('\n').slice(2,5).join('').slice(0,240)])
    return ret
   }
  }
  const raf=window.requestAnimationFrame.bind(window)
  let current=null
  window.requestAnimationFrame=cb=>raf(now=>{
   const before=CommandTour.state()
   const t=performance.now()
   cb(now)
   const cost=performance.now()-t
   const after=CommandTour.state()
   if(current&&before.active&&after.active)current.push({ts:now,age:after.elapsedMs,cost,advance:after.elapsedMs-before.elapsedMs,audio:after.audio})
  })
  const all=[]
  for(const role of profile?['captain']:['captain','pilot'])for(const startMs of profile?[30550]:[500,30550,41800]){
   current=[]
   if(!CommandTour.play({ship:'galaxy',role,voice:true,motion:false,startMs}))throw Error('Unable to launch Galaxy')
   const start=performance.now()
   while(CommandTour.state().elapsedMs<startMs+3120&&performance.now()-start<4550)await new Promise(r=>raf(r))
   const status=CommandTour.state()
   if(!status.active||status.elapsedMs<startMs+2550)throw Error('Playback did not progress')
   CommandTour.stop('test')
   all.push({role,startMs,rows:current,owners})
   current=null
  }
  return all
 },process.argv.includes('--profile'))
 assert.deepEqual(errors,[])
 const q=(items,p)=>+items.slice().sort((a,b)=>a-b)[Math.floor((items.length-1)*p)].toFixed(3)
 const report=[]
 for(const {role,startMs,rows:log} of rows){
  const start=({500:1060,30550:31767,41800:42954})[startMs]+(role==='pilot'?15:0)
  const active=log.filter(x=>x.audio==='playing'&&x.advance>0&&x.age>=start-12&&x.age<=start+1150)
  assert.ok(active.length>=12,JSON.stringify(log.slice(-4)))
  const offsets=active.slice(1).map((v,i)=>v.ts-active[i].ts)
  const summary={role,startMs,frames:active.length,hz:+((active.length-1)*1000/(active.at(-1).ts-active[0].ts)).toFixed(1),
     drawP50:q(active.map(x=>x.cost),.5),drawP95:q(active.map(x=>x.cost),.95),gapP50:q(offsets,.5),gapP95:q(offsets,.95),gapMax:Math.max(...offsets).toFixed(2),over50:offsets.filter(t=>t>50.4).length}
  report.push(summary)
 }
 fs.writeFileSync(path.join(dest,process.argv.includes('--profile')?'profile.json':'realtime.json'),JSON.stringify({report,rows},null,1))
 console.table(report)
 await page.close()
}
async function main(){
 if(!before)simulate()
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']})
 try{if(process.argv.includes('--clock'))await realtime(browser);else await run(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
