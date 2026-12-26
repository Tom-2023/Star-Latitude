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
  const baseline=process.argv.includes('--before')
  const js=baseline?path.join(out,'mission-port-perf-pre/system-space.js'):path.join(root,'system-space.js')
  for(const name of ['coordinates','atlas-data','system-space','landmark-relief','port-scenes','sector']){
   if(name==='system-space'){
    // Expose the already projected endpoints to this isolated page only.
    const code=fs.readFileSync(js,'utf8').replace('camera:()=>({yaw,pitch,zoom','camera:()=>({coords:points.map(q=>[q.x,q.y]),yaw,pitch,zoom')
    assert.match(code,/coords:points/)
    await page.addScriptTag({content:code})
   }else await page.addScriptTag({path:path.join(root,name+'.js')})
  }
  const results=await page.evaluate(()=>{
   const box=document.querySelector('#chart'),queue=new Map(),results=[]
   let seq=1,stamp=performance.now()
   window.requestAnimationFrame=cb=>{queue.set(++seq,cb);return seq}
   window.cancelAnimationFrame=id=>queue.delete(id)
   Object.defineProperty(performance,'now',{configurable:true,value:()=>stamp})
   const tick=()=>{
    stamp+=50
    const task=[...queue.values()]
    queue.clear()
    for(const fn of task)fn(stamp)
   }
   const point=(system,name)=>AtlasData.points.find(p=>p.system===system&&p.name===name)||ChartPoints.find(p=>p.system===system&&p.name===name)
   const system='stanton',positions=AtlasData.points.filter(p=>p.system===system),gates=GatewayPoints.filter(p=>p.system===system)
   for(const [w,h] of [[812,290],[406,123],[446,243],[265,146]])for(const reverse of [false,true]){
    box.style.width=w+'px';box.style.height=h+'px'
    const chart=SystemSpace.mount(box,{point,mini:true,pick(){},home(){},unsurveyed:()=>false,palettes:SectorChart.palettes})
    const first=reverse?'Seraphim Station':'Orison',last=reverse?'Orison':'Seraphim Station'
    const moving=progress=>SectorChart.get({map:{system,origin:'Crusader',originName:first,destination:'Crusader',destName:last,progress}})
    const mount=data=>chart.update(data,null,null,'rsi',positions,gates)
    mount(SectorChart.get({map:{system,body:'Crusader',place:first}}))
    for(let i=0;i<12;i++)tick()
    mount(moving(0))
    const rows=[]
    for(let i=0;i<=86;i++){
     // Simulate late telemetry corrections as well as a smooth forward leg.
     const fraction=(i-(i===23?4:i===62?8:0))/86
     chart.progress(moving(fraction));tick()
     const {coords,yaw,pitch,zoom}=chart.camera()
     if(coords.length!==2)throw Error('Expected two 3D stations, got '+coords.length)
     const [[x0,y0],[x1,y1]]=coords
     rows.push({t:i*50,fraction,x0,y0,x1,y1,yaw,pitch,zoom,angle:Math.atan2(y0-y1,x1-x0)*180/Math.PI})
    }
    const range=(key,from=0)=>Math.max(...rows.slice(from).map(r=>r[key]))-Math.min(...rows.slice(from).map(r=>r[key]))
    const ups=rows.filter((r,i)=>i&&r.y1>rows[i-1].y1+.00001).length
    const turns=rows.filter((r,i)=>i&&r.angle<rows[i-1].angle-.00001).length
    const start=rows[0],end=rows.at(-1)
    results.push({w,h,first,last,ups,turns,pivot:Math.max(range('x0'),range('y0')),targetShiftX:range('x1'),angle:[start.angle,end.angle],rise:start.y1-end.y1,settled:range('y1',36),pitch:range('pitch'),zoom:range('zoom'),rows})
    chart.close();queue.clear()
   }
   return results
  })
  fs.writeFileSync(path.join(out,'mission-camera-'+suffix+'.json'),JSON.stringify(results,null,2))
  console.log('Camera samples',results.length*results[0].rows.length)
  const {rows,...first}=results[0];console.log(first)
  if(!baseline)for(const r of results){
   assert.equal(r.ups+r.turns,0)
   assert.ok(r.pivot<.001&&r.targetShiftX<.001)
   assert.ok(r.rise>r.h*.14&&r.rise<r.h*.2)
   assert.ok(r.settled<.001&&r.zoom<.00001&&r.pitch<.00001)
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
