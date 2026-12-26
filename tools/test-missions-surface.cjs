'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']})
 const page=await browser.newPage()
 try{
  await page.addScriptTag({path:path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5/landmark-relief.js')})
  const cdp=await page.context().newCDPSession(page)
  const report=[]
  for(const cpu of [1,4]){
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu})
   const group=await page.evaluate(async cpu=>{
    const t=performance.now()
    const model=LandmarkRelief.delamarSurface(false,cpu===4),build=performance.now()-t
    const count=120,ms=[],cover=[],drift=[]
    let last
    for(let n=0;n<count;n++){
     const start=performance.now()
     const pin=model.render(n*2*Math.PI/count,.04)
     ms.push(performance.now()-start)
     if(!Number.isFinite(pin.cover))throw Error('pin')
     cover.push(pin.cover)
     if(last)drift.push(Math.hypot(pin.x-last.x,pin.y-last.y))
     last=pin
     if(n%12===0)await new Promise(requestAnimationFrame)
    }
    ms.sort((a,b)=>a-b)
    return {cpu,w:model.canvas.width,build,mean:ms.reduce((a,b)=>a+b)/count,peak:ms.at(-1),median:ms[count/2],p95:ms[Math.floor(count*.95)],overlap:cover.filter(v=>v>.5).length,pinStep:Math.max(...drift)}
   },cpu)
   report.push(group)
   assert.ok(group.overlap>30&&group.overlap<96&&group.pinStep<.12)
  }
  const file=path.join('out/qa1226','mission-delamar-'+(process.argv[2]||'r8')+'-surface.json')
  fs.writeFileSync(file,JSON.stringify(report,null,2));console.log(report)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
