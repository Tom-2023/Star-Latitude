'use strict'
// Isolate a Nyx shot from telemetry and any live devices or profiles.
// Render the actual registered scene and captions, using the same engine on both sides.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),folder=path.join(root,'out/qa1226/nyx-perf'),v5=path.join(root,'MERIDIAN-1.2/app/src/renderer/v5')
const args=process.argv.slice(2),tag=(args[0]||'test').replace(/[^A-Za-z0-9_-]+/g,'')
const flag=n=>args.includes('--'+n)
const num=(n,d)=>Number(args.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]||d)
const count=num('n',15),rates=num('cpu',1),cold=num('cold',1)
fs.mkdirSync(folder,{recursive:true})
const dir=path.join(folder,tag)
fs.mkdirSync(dir,{recursive:true})
process.env.TEMP=process.env.TMP=folder
const override=args.find(x=>/^--source=[a-z0-9_-]+$/i.test(x))?.slice(9)
const src=override?path.join(folder,override+'.js'):flag('before')?path.join(folder,'before.js'):path.join(v5,'mission-film-nyx.js')
const engine=fs.readFileSync(flag('old-stage')?path.join(folder,'stage.js'):path.join(v5,'mission-film.js'),'utf8')
const variant=fs.readFileSync(src,'utf8')
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const stamp=[0,1.9,9.87,10.5,10.97,11.3,11.99,12.4,12.9,13.45,14.1,15.5,18.82,19.28,19.56,20.31,20.92,21.42,21.95,22.6,23.6,25.99,26.64,27.26,27.83,28.16,28.9,29.23,30.1,31.5,32.23,33.1,33.83,34.39,35.22,35.89,36.27,37.1,38,39.3,42,43.73,45.17]
const windows=[[9.75,12.81],[17.80,20.68],[26.18,29.27],[31.72,35.56],[2.1,3.85],[14.79,17.31],[23.32,24.81],[30.45,31.59],[37.32,39.6]]
function stats(x){
 const a=x.slice().sort((a,b)=>a-b)
 const pct=f=>+(a[Math.floor(f*(a.length-1))]||0).toFixed(2)
 return {mean:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2),p50:pct(.50),p95:pct(.95),max:pct(1)}
}
async function start(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run','--disable-component-update',...(flag('software')?['--disable-accelerated-2d-canvas']:[])]})
 try{
  for(const [label,width,height,dpr,phone] of [['phone',800,365,3.5,true],...(flag('sizes')?[['inner',902,800,2.5,true],['portrait',365,800,3.5,true],['desktop',1600,900,1,false]]:[])]){
   const report={version:browser.version(),file:hash(variant),engine:hash(engine),label,width,height,dpr,cold:[],windows,results:[],samples:[],counts:[]}
   let page
   const errors=[]
   for(let c=0;c<cold;c++){
    if(page)await page.close()
    page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:phone})
    page.on('pageerror',e=>errors.push(e.message))
    await page.route(/^https?:/,route=>route.abort())
    if(rates>1){const cd=await page.context().newCDPSession(page);await cd.send('Emulation.setCPUThrottlingRate',{rate:rates})}
    await page.setContent('<html><meta charset=utf-8><style>body{margin:0}canvas{width:100vw;height:100vh}</style><body><canvas></canvas></body></html>')
    await page.evaluate(({phone,fallback})=>{window.latitudePrefs={phoneBriefings:true};window.latitudeUnit=phone?'phone':'desktop';if(fallback){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...p){return /webgl/.test(type)?null:get.call(this,type,...p)}}},{phone,fallback:flag('fallback')})
    await page.addScriptTag({content:engine.replace('const kit={','const kit=window._kit={').replace('function plateKey(', 'window._ops=filmOptions;\nfunction plateKey(')})
    await page.evaluate(()=>{window.SLMissionFilm={register:(id,film)=>{window._film=film}}})
    await page.addScriptTag({content:variant})
    report.cold.push(await page.evaluate(({steady})=>{
      const canvas=document.querySelector('canvas'),opts=_ops('nyx',false,steady)
      const start=performance.now(),d=_kit.stage(canvas,opts)
      const first=performance.now(),draw=_film.paint(d,_kit),second=performance.now()
      window.renderNyx=t=>{
        const size=d.begin(t)
        draw(t,size)
        const cue=_film.cues.find(([a,b])=>a<=t&&t<b)
        if(cue){
          const h=Math.min(.34,(cue[1]-cue[0])*.23)
          d.caption(cue[2],cue[3],cue===_film.cues.at(-1)?_kit.ramp(t,cue[0],cue[0]+h):_kit.fade(t,cue[0],cue[1],h),undefined,_film.speaker)
        }
      }
      renderNyx(0)
      const end=performance.now()
      return {stage:first-start,init:second-first,globe:end-second,total:end-start,backing:[canvas.width,canvas.height]}
    },{steady:flag('still')}))
   }
   if(!flag('fast'))await page.waitForTimeout(440)
   report.gl=await page.evaluate(()=>[document.createElement('canvas').getContext('webgl2')!==null,window.devicePixelRatio])
   report.meta=await page.evaluate(()=>({beats:_film.beats,cues:_film.cues,voice:_film.voice,speaker:_film.speaker}))
   assert.equal(report.meta.beats.at(-1),45.2)
   if(!flag('frames-only')){
    for(const [i,[a,b]] of windows.entries()){
     const samples=await page.evaluate(async({a,b,count,read,pace})=>{
       const times=[],g=document.querySelector('canvas').getContext('2d')
       for(let j=0;j<count;j++){
         if(pace)await new Promise(requestAnimationFrame)
         const t=a+(j+.5)*(b-a)/count,start=performance.now()
         renderNyx(t)
         if(read)g.getImageData(20,20,4,4)
         times.push([t,performance.now()-start,start])
       }
       return times
     },{a,b,count,read:flag('read'),pace:flag('pace')})
     report.samples.push(samples)
     report.results.push({...stats(samples.map(p=>p[1])),betweenFrames:stats(samples.slice(1).map((p,j)=>p[2]-samples[j][2]))})
    }
    report.counts=await page.evaluate(ts=>{
      const proto=CanvasRenderingContext2D.prototype,keys=['fill','stroke','drawImage','lineTo','beginPath','putImageData'],old={}
      let tally
      for(const k of keys){old[k]=proto[k];proto[k]=function(...args){tally[k]++;return old[k].apply(this,args)}}
      try{return ts.map(t=>{tally=Object.fromEntries(keys.map(k=>[k,0]));renderNyx(t);return {t,...tally}})}
      finally{for(const k of keys)proto[k]=old[k]}
    },windows.map(([a,b])=>(a+b)/2))
   }
   if(!flag('speed-only')){
    for(const t of stamp){
      const png=await page.evaluate(t=>{renderNyx(t);return document.querySelector('canvas').toDataURL().split(',')[1]},t)
      fs.writeFileSync(path.join(dir,label+'-'+Math.round(t*1000)+'.png'),Buffer.from(png,'base64'))
    }
   }
   report.backend=await page.evaluate(()=>document.querySelector('canvas').dataset.nyxTerrain||'canvas2d')
   assert.deepEqual(errors,[])
   const summary={label,backend:report.backend,cold:stats(report.cold.map(r=>r.total)),backing:report.cold[0].backing,mean:report.results.map(a=>a.mean),stroke:report.counts.map(k=>k.stroke)}
   console.log(JSON.stringify(summary))
   fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify(report,null,2))
   await page.close()
  }
 }finally{await browser.close()}
}
start().catch(e=>{console.error(e);process.exitCode=1})
