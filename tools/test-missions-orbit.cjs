'use strict'
// Browser frame stepping measures real projected positions, not device FPS.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const out=path.resolve(__dirname,'../out/qa1226')
const suffix=process.argv[2]||'test'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--mute-audio']})
 const page=await browser.newPage({viewport:{width:1300,height:900}})
 try{
  await page.setContent('<style>body{margin:0;background:#061320}#chart{position:relative}canvas{position:absolute;inset:0;width:100%;height:100%}.sl-space-controls{position:absolute;bottom:8px;right:8px;width:164px;height:34px}.sl-space-status,.sl-space-controls button{visibility:hidden}</style><div id="chart"></div>')
  const makers=['default',...new Set(require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs').map(m=>m.code))]
  for(const name of ['coordinates','atlas-data','system-space','landmark-relief',...(process.argv.includes('--without-ports')?[]:['port-scenes']),'sector']){
   const file=path.join(root,name+'.js')
   if(name==='system-space'){
    const content=fs.readFileSync(file,'utf8').replace('camera:()=>({yaw,pitch','camera:()=>({belt,yaw,pitch')
    assert.ok(content.includes('camera:()=>({belt,yaw,pitch'))
    await page.addScriptTag({content})
   }else await page.addScriptTag({path:file})
  }
  const reduced=process.argv.includes('--reduced')
  if(reduced)await page.emulateMedia({reducedMotion:'reduce'})
  const data=await page.evaluate(makers=>{
   const box=document.querySelector('#chart'),queue=new Map(),results=[]
   Object.assign(box.style,{width:'920px',height:'568px'})
   let seq=1,now=performance.now()
   Object.defineProperty(performance,'now',{value:()=>now})
   window.requestAnimationFrame=fn=>{queue.set(++seq,fn);return seq}
   window.cancelAnimationFrame=id=>queue.delete(id)
   const tick=()=>{
    now+=50
    const tasks=[...queue.values()]
    queue.clear()
    tasks.forEach(fn=>fn(now))
   }
   const system='nyx',sites=AtlasData.points.filter(p=>p.system===system)
   const point=(s,name)=>sites.find(p=>p.name===name)||ChartPoints.find(p=>p.system===s&&p.name===name)
   for(const maker of makers){
    const chart=SystemSpace.mount(box,{point,mini:false,pick(){},home(){},unsurveyed:()=>false,palettes:SectorChart.palettes})
    const data=SectorChart.get({map:{system,place:'Levski',body:'Delamar',level:'station'}})
    const open=body=>chart.update(data,body,null,maker,sites,GatewayPoints.filter(p=>p.system===system))
    open(point(system,'Delamar'));tick()
    const canvas=box.querySelector('canvas')
    canvas.setPointerCapture=()=>{}
    const event=(action,x)=>canvas.dispatchEvent(new PointerEvent('pointer'+action,{pointerType:'touch',button:0,pointerId:77,clientX:x,clientY:248}))
    const cloud=chart.camera().belt
    if(!cloud)throw Error('Belt not active')
    const particles=cloud.tracks.flatMap(track=>track.points)
    const sample=()=>particles.map(q=>[q.dx,q.dy,q.depth,q.alpha])
    const diff=(a,b)=>{
     const bins=[[],[],[]]
     for(let i=0;i<a.length;i++){
      const [x,y,z,alpha]=a[i]
      if(alpha<.12||b[i][3]<.12)continue
      // A point behind the opaque body is invisible. Ignore the inner
      // 74% of its silhouette when comparing visible screen displacement.
      if(z<0&&Math.hypot(x,y)<.74*.227*box.clientHeight)continue
      bins[z< -1?0:z>1?2:1].push(Math.hypot(b[i][0]-x,b[i][1]-y))
     }
     return bins.map(v=>+(v.reduce((n,z)=>n+z,0)/v.length).toFixed(3))
    }
    const a=sample(),start=cloud.heading
    for(let i=0;i<10;i++)tick()
    const b=sample(),degreesPerSecond=(cloud.heading-start)*360/Math.PI
    event('down',290);tick()
    const c=sample()
    event('move',312);tick()
    const d=sample()
    event('up',312);tick()
    const e=sample()
    tick()
    const f=sample()
    for(let i=0;i<14;i++)tick()
    const record={maker,degreesPerSecond,amber:cloud.amber,dots:particles.length,cruise:diff(a,b),drag:diff(c,d),coast:diff(e,f),restored:chart.camera().auto}
    open(null);tick()
    record.released=!chart.camera().belt
    chart.close();queue.clear()
    results.push(record)
   }
   return results
  },makers)
  fs.writeFileSync(path.join(out,'mission-delamar-'+suffix+'-all.json'),JSON.stringify(data,null,2))
  for(const r of data){
   assert.equal(r.amber,r.maker==='drak')
   assert.ok(r.dots>2300&&r.restored===!reduced&&r.released)
   assert.ok(Math.abs(r.degreesPerSecond-(reduced?0:2.1))<.00001)
   if(reduced){assert.ok(r.cruise.every(a=>a<.0001)&&r.coast.every(a=>a<.0001));assert.ok(r.drag[2]>.1)}
   else for(const step of [r.cruise,r.drag,r.coast])assert.ok(step[2]>step[0]*1.2&&step[0]>.01)
  }
  console.log('PASS',data.length,'manufacturers',data[0])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
