'use strict'
// Browser frame stepping measures the chart's cached label/collision logic, not device FPS.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const out=path.resolve(__dirname,'../out/qa1226')
const suffix=process.argv[2]||'test'
const total=Number(process.argv[3])||1340
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--mute-audio']})
 const page=await browser.newPage({viewport:{width:1300,height:900}})
 try{
  await page.setContent('<style>body{margin:0;background:#061320}#chart{position:relative}canvas{position:absolute;inset:0;width:100%;height:100%}.sl-space-controls{position:absolute;bottom:8px;right:8px;width:164px;height:34px}.sl-space-status,.sl-space-controls button{visibility:hidden}</style><div id="chart"></div>')
  for(const name of ['coordinates','atlas-data','system-space','landmark-relief','port-scenes','sector'])await page.addScriptTag({path:path.join(root,name+'.js')})
  const results=await page.evaluate(total=>{
   const box=document.querySelector('#chart'),queue=new Map(),results=[]
   let frame=1,stamp=performance.now(),rows=[]
   window.requestAnimationFrame=cb=>{queue.set(++frame,cb);return frame}
   window.cancelAnimationFrame=id=>queue.delete(id)
   const tick=()=>{
    rows=[];stamp+=50
    const task=[...queue.values()]
    queue.clear()
    for(const fn of task)fn(stamp)
   }
   const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText
   proto.fillText=function(s,x,y,...rest){
    if(this.canvas?.parentNode===box&&!/ (?:Gm|Mm)$/.test(s)&&this.globalAlpha>.05){
     const size=parseFloat(this.font.match(/([\d.]+)px/)?.[1])||14
     rows.push({s,x,y,w:this.measureText(s).width,size,a:this.globalAlpha})
    }
    return fill.call(this,s,x,y,...rest)
   }
   const point=(system,name)=>AtlasData.points.find(p=>p.system===system&&p.name===name)||ChartPoints.find(p=>p.system===system&&p.name===name)
   for(const mini of [false,true])for(const en of [false,true])for(const system of ['stanton','pyro','nyx']){
    window.StarDisplay={en}
    box.style.width=(mini?282:806)+'px';box.style.height=(mini?137:445)+'px'
    const chart=SystemSpace.mount(box,{point,mini,pick(){},home(){},unsurveyed:()=>false,palettes:SectorChart.palettes})
    const mount=map=>chart.update(SectorChart.get({map:{system,...map}}),null,null,'rsi',AtlasData.points.filter(p=>p.system===system),GatewayPoints.filter(p=>p.system===system))
    mount({})
    const prior=new Map(),report={mini,en,system,frames:0,labels:0,overlap:0,jump:0,pop:0,flash:0,short:0,count:0,worst:0,examples:[]}
    for(let i=0;i<total;i++){
     tick()
     report.frames++
     for(const [key,item] of prior)if(item.last===i-1&&!rows.some(v=>v.s===key)){
      report.count++
      if(item.a>.9)report.pop++
      if(i-item.first<=3&&item.peak>.5){report.short++;if(report.examples.length<5)report.examples.push([key,i,item.a])}
     }
     for(let j=0;j<rows.length;j++){
      const a=rows[j],last=prior.get(a.s)
      report.labels++
      for(const b of rows.slice(0,j)){
       if(a.x<b.x+b.w&&a.x+a.w>b.x&&Math.abs(a.y-b.y)<(a.size+b.size)/2)report.overlap++
      }
      const continued=last?.last===i-1
      if(continued&&Math.min(a.a,last.a)>.32){
       const d=Math.hypot(a.x-last.x,a.y-last.y)/a.size
       if(d>report.worst)report.worst=d
       if(d>1)report.jump++
      }else if(last&&i-last.last<5&&a.a>.38&&last.a>.38)report.flash++
      prior.set(a.s,{...a,last:i,peak:continued?Math.max(last.peak,a.a):a.a,first:continued?last.first:i})
     }
    }
    report.worst=+report.worst.toFixed(3)
    results.push(report)
    chart.close()
   }
   return results
  },total)
  fs.writeFileSync(path.join(out,'mission-labels-'+suffix+'.json'),JSON.stringify(results,null,2))
  for(const r of results)console.log(r.mini?'mini':'full',r.en?'en':'zh',r.system,r.labels,'labels',r.overlap,'overlap',r.jump,'jumps',r.pop,'pops',r.flash,'flash',r.short,'short',r.count,'changes',r.worst,'worst')
  assert.ok(results.every(x=>x.frames===total&&x.labels>=total))
  assert.ok(results.every(x=>x.overlap===0&&x.flash===0&&x.jump===0&&x.short===0&&x.pop===0))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
