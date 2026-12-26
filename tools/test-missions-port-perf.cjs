'use strict'
// Synthetic mobile browser measurements with the actual artwork and loader.
// 'raw' is the sum of RGBA bytes of the visible planes, not OS RSS/GPU memory.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const base=path.resolve('out/qa1226'),root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer')
const tag=(process.argv[2]||'test').replace(/[^\w.-]/g,''),throttle=Math.max(1,Math.min(6,Number(process.argv[3])||4))
const dir=path.join(base,'mission-port-perf-'+tag)
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']})
 const page=await browser.newPage({viewport:{width:914,height:443},deviceScaleFactor:2,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 try{
  const at='http://127.0.0.1:19328/'
  const lifetime=process.argv.includes('--lifetime'),requests={}
  const local=process.argv.includes('--local')
  const reference=process.argv.includes('--reference')
  const errorsMode=process.argv.includes('--no-thread'),stall=process.argv.includes('--timeout')
  const pathFor=f=>reference&&/landmark-relief|port-scenes/.test(f)?path.join(base,'mission-port-perf-pre',path.basename(f)):path.join(root,f)
  const expose=process.argv.includes('--show-errors')
  const csp="default-src 'none'; img-src 'self'; media-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'"
  const workers=new Set()
  page.on('worker',w=>{workers.add(w);w.on('close',()=>workers.delete(w))})
  if(expose)page.on('console',m=>{if(m.type()==='error')console.error('browser',m.text().slice(0,180))})
  if(local)await page.addInitScript(()=>Object.defineProperty(window,'OffscreenCanvas',{value:undefined}))
  if(errorsMode)await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:class{constructor(){throw new DOMException('Unavailable','SecurityError')}}}))
  if(stall)await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:class{postMessage(){} terminate(){}}}))
  await page.context().route('**/*',async route=>{
   const href=route.request().url(),f=href.slice(at.length)
   if(!href.startsWith(at))return route.abort()
   if(/^v5\/(?:sites-5|landmark-relief|port-scenes)\.js$/.test(f)){
    return route.fulfill({headers:{'Content-Security-Policy':csp},contentType:'application/javascript',path:pathFor(f)})
   }
   if(f==='')return route.fulfill({headers:{'Content-Security-Policy':csp},contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#061321}#box{position:relative;width:406px;height:123px;--accent:#89d7f9}.sl-port-scene{position:absolute;inset:0;overflow:hidden}.sl-port-scene canvas{position:absolute;width:100%;height:100%}</style><div id="box"></div>'})
   if(/^landmarks\/(orison|area18)\.png$/.test(f)){
    requests[f]=(requests[f]||0)+1
    if(lifetime)await new Promise(r=>setTimeout(r,240))
    return route.fulfill({contentType:'image/png',path:path.join(root,f)})
   }
   return route.fulfill({status:404,body:'not found'})
  })
  await page.goto(at)
  for(const f of ['sites-5','landmark-relief','port-scenes'])await page.addScriptTag({url:at+'v5/'+f+'.js'})
  const client=await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate',{rate:throttle})
  await page.evaluate(()=>{
   window.latitudeUnit='phone'
   window.probe={frames:[],tasks:[],layers:new Set(),reads:0,closed:0}
   const release=ImageBitmap.prototype.close
   ImageBitmap.prototype.close=function(){probe.closed++;return release.call(this)}
   try{new PerformanceObserver(list=>{for(const r of list.getEntries())probe.tasks.push({start:r.startTime,dt:r.duration})}).observe({type:'longtask'})}catch{}
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,clear=proto.clearRect,read=proto.getImageData
   proto.drawImage=function(src,...args){
    if(this.canvas.parentElement?.classList.contains('sl-port-scene'))probe.layers.add(src)
    return draw.call(this,src,...args)
   }
   proto.clearRect=function(...args){
    if(this.canvas.parentElement?.classList.contains('sl-port-scene'))probe.frames.push(performance.now())
    return clear.call(this,...args)
   }
   proto.getImageData=function(...args){probe.reads+=args[2]*args[3];return read.call(this,...args)}
   window.launch=async(spec,pass,animation)=>{
    const {id,maker}=spec,box=document.querySelector('#box')
    box.style.setProperty('--accent',maker==='drak'?'#ffbd62':'#8edaff')
    // Layout exists before telemetry changes the local station. Use the
    // same unprimed art and clock for the baseline and for the new renderer.
    box.getBoundingClientRect()
    await new Promise(requestAnimationFrame)
    const before=performance.now();let error=false,peakMain=0,tick=before
    probe.layers.clear();probe.reads=0;probe.frames=[]
    const scene=PortScenes.mount(box,id,maker,()=>{error=true},{mini:true,still:!animation})
    const mounted=performance.now()
    if(!scene)throw Error('No scene '+id)
    const el=box.querySelector('.sl-port-scene'),canvas=el.querySelector('canvas')
    while(el.inert&&!error&&performance.now()-before<4000){
     await new Promise(requestAnimationFrame)
     const next=performance.now()
     peakMain=Math.max(peakMain,next-tick);tick=next
    }
    const ready=performance.now()
    if(error||el.inert)throw Error('No frame '+id)
    if(animation)await new Promise(r=>setTimeout(r,1410))
    const frames=probe.frames.slice(),layers=[...probe.layers].map(o=>[o.naturalWidth||o.width,o.naturalHeight||o.height])
    const raw=layers.reduce((n,[w,h])=>n+w*h*4,0)/1048576
    const at=performance.now(),reads=probe.reads,frameGaps=frames.slice(1).map((x,i)=>x-frames[i]).sort((a,b)=>a-b)
    const data=pass===0&&!animation?canvas.toDataURL():null
    await new Promise(requestAnimationFrame)
    scene.close(true)
    const round=n=>Math.round(n*10)/10
    return {id,maker,pass,mode:el.dataset.layers,peakMain:round(peakMain),mount:round(mounted-before),first:round(ready-before),raw:+raw.toFixed(2),reads,layers,
       tasks:probe.tasks.filter(x=>x.start>=before-4&&x.start<at-2).map(x=>x.dt),
       frames:frames.length,p95:round(frameGaps[Math.floor(frameGaps.length*.95)]||0),data}
   }
  })
  if(lifetime){
   await page.evaluate(()=>{
    const stop=Worker.prototype.terminate;probe.stop=[]
    Worker.prototype.terminate=function(){probe.stop.push(performance.now());return stop.call(this)}
   })
   const exercise=await page.evaluate(async()=>{
    const box=document.querySelector('#box'),pause=ms=>new Promise(r=>setTimeout(r,ms))
    let fail=0
    const waitFor=async predicate=>{
     const t=performance.now()
     do{await new Promise(requestAnimationFrame)}while(!predicate()&&performance.now()-t<4900)
     if(!predicate())throw Error('lifetime condition timed out')
    }
    const open=(id,still=false)=>PortScenes.mount(box,id,'drak',()=>{fail++},{mini:true,still})
    // Leave before the first rasterization, and during a slow city download.
    open('Levski').close(true)
    const dropped=open('Area18')
    await pause(80);dropped.close(true)
    await pause(320)
    const orphanFrames=probe.frames.length
    probe.frames.length=0;probe.layers.clear()
    // Hidden first, then fold open while the foreground is still loading.
    box.style.width='0px';box.style.height='0px'
    const city=open('Orison')
    await pause(100)
    const hiddenFrames=probe.frames.length
    box.style.width='172px';box.style.height='68px'
    await pause(80)
    box.style.width='660px';box.style.height='254px'
    const el=box.querySelector('.sl-port-scene')
    await waitFor(()=>!el.inert&&probe.layers.size>=3)
    const cityMode=el.dataset.layers
    const sizes=[...probe.layers].map(o=>[o.width,o.height])
    const opened=el.querySelector('canvas').width
    city.close(true)
    const afterClose=probe.frames.length
    await pause(130)
    const leaked=probe.frames.length-afterClose
    probe.layers.clear()
    // Let the live viewer outlast a cache sweep. It must retain ownership.
    box.style.width='406px';box.style.height='123px'
    const last=open('Grim HEX',true)
    await waitFor(()=>probe.layers.size===3)
    const focus=box.querySelector('.sl-port-scene'),mode=focus.dataset.layers
    const layers=[...probe.layers]
    const dims=()=>layers.map(o=>o.width)
    const initial=dims(),closes=probe.closed
    window.lifetimeEnd=async()=>{
     const before=dims()
     box.style.height='131px'
     const old=probe.frames.length
     await waitFor(()=>probe.frames.length>old)
     const held=dims()
     last.close(true)
     await pause(120)
     return {before,held,after:dims(),releaseCount:probe.closed-closes,remaining:box.children.length,fail}
    }
    return {orphanFrames,hiddenFrames,leaked,cityMode,sizes,opened,mode,initial,t:performance.now()}
   })
   console.log('fold + cancel',exercise,requests)
   assert.equal(exercise.orphanFrames+exercise.hiddenFrames+exercise.leaked,0)
   assert.equal(exercise.opened,1089)
   assert.equal(exercise.cityMode,'worker')
   assert.equal(exercise.mode,'worker')
   assert.equal(requests['landmarks/orison.png'],1)
   await page.waitForTimeout(2100)
   const stops=await page.evaluate(()=>probe.stop)
   assert.ok(stops.some(at=>at>exercise.t&&at-exercise.t<2100))
   await page.waitForTimeout(13300)
   assert.equal(workers.size,0)
   const after=await page.evaluate(()=>lifetimeEnd())
   console.log('release',after)
   assert.deepEqual(after.before,exercise.initial)
   assert.deepEqual(after.held,exercise.initial)
   assert.deepEqual(after.after,[0,0,0])
   assert.ok(after.releaseCount>=3)
   assert.equal(after.remaining+after.fail,0)
   assert.deepEqual(errors,[])
   fs.writeFileSync(path.join(dir,'lifetime.json'),JSON.stringify({exercise,stops,requests,after,workers:workers.size},null,2))
   return
  }
  const list=['Orison','Area18','Seraphim Station','Grim HEX','Levski','New Babbage']
  const results=[]
  for(const maker of ['rsi','drak'])for(const id of list){
   for(const pass of [0,1]){
    const {data,...report}=await page.evaluate(args=>launch(...args),[{maker,id},pass,false])
    if(data)fs.writeFileSync(path.join(dir,maker+'-'+id+'.png'),Buffer.from(data.split(',')[1],'base64'))
    assert.ok(report.layers.length>=3)
    results.push(report)
   }
  }
  const motion=[]
  if(!process.argv.includes('--quick'))for(const maker of ['rsi','drak'])for(const id of ['Orison','Grim HEX','Levski']){
   const {data,...report}=await page.evaluate(args=>launch(...args),[{maker,id},2,true])
   assert.ok(report.frames>=5)
   motion.push(report)
  }
  if(!process.argv.includes('--quick')){await page.waitForTimeout(1930);assert.equal(workers.size,0)}
  console.log('hold',results.map(r=>r.mode).join(','))
  if(!reference){
   assert.ok(results.every(r=>r.pass===1?r.mode==='cached':r.mode===(local||errorsMode||stall?'local':'worker')))
   if(!local&&!errorsMode&&!stall){
    const closed=await page.evaluate(()=>probe.closed)
    console.log('bitmap releases',closed)
    assert.ok(closed>=27)
   }
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(dir,'profile.json'),JSON.stringify({throttle,results,motion,requests},null,2))
  for(const pass of [0,1]){
   const rows=results.filter(r=>r.pass===pass),mean=f=>+(rows.reduce((a,b)=>a+b[f],0)/rows.length).toFixed(2)
   console.log(pass?'repeat':'cold',{mount:mean('mount'),first:mean('first'),peak:Math.max(...rows.map(r=>r.peakMain)),raw:mean('raw'),reads:mean('reads'),tasks:rows.reduce((n,r)=>n+r.tasks.length,0)})
  }
  console.log('motion',motion.map(r=>[r.maker,r.id,r.frames,r.p95]))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
