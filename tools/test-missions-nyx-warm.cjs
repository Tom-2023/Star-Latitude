'use strict'
// Isolated actual player. Synthetic 800 x 365 handset, local JS/CSS only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const q=path.resolve(__dirname,'../out/qa1226/nyx-perf'),v=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
fs.mkdirSync(q,{recursive:true});process.env.TEMP=process.env.TMP=q
const old=process.argv.includes('--before'),failed=process.argv.includes('--no-gpu')
const tag=process.argv.slice(2).find(x=>!x.startsWith('--'))||'warm'
assert.match(tag,/^[\w-]+$/)
const read=f=>fs.readFileSync(f,'utf8')
const stage=read(old?path.join(q,'stage.js'):path.join(v,'mission-film.js')).replace('window.SLMissionFilm={register,','window.testPlate=()=>[queuedPlate,firstPlate?.sig||null];window.SLMissionFilm={register,')
const nyx=read(old?path.join(q,'before.js'):path.join(v,'mission-film-nyx.js'))
const rounds=Number(process.argv.find(v=>v.startsWith('--rounds='))?.split('=')[1]||3)
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--no-first-run','--disable-component-update','--mute-audio']})
 const output=[],errors=[]
 async function get(){
   const page=await browser.newPage({viewport:{width:800,height:365},hasTouch:true,deviceScaleFactor:3.5})
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/*',r=>r.abort())
   await page.setContent('<meta charset=utf-8><style>*{box-sizing:border-box}body{margin:0}</style><body data-device="mobile"></body>')
   await page.addStyleTag({content:read(path.join(v,'mission-film.css'))})
   await page.evaluate(failed=>{
     window.latitudeUnit='phone';window.latitudePrefs={phoneBriefings:true}
     window.idle=[];window.count=0
     const run=requestIdleCallback.bind(window)
     window.requestIdleCallback=(f,o)=>run(deadline=>{
       const start=performance.now()
       f(deadline)
       idle.push(Math.round((performance.now()-start)*10)/10)
     },o)
     const get=HTMLCanvasElement.prototype.getContext
     HTMLCanvasElement.prototype.getContext=function(type,...p){
       if(/webgl/.test(type)){
         window.count++;if(failed)return null
         window.lastGL=get.call(this,type,...p);return window.lastGL
       }
       return get.call(this,type,...p)
     }
   },failed)
   await page.addScriptTag({content:stage});await page.addScriptTag({content:nyx})
   await page.addScriptTag({content:read(path.join(v,'mission-film-hathor.js'))})
   await page.evaluate(()=>{
     window.launch=()=>{
       const started=performance.now()
       window.film=SLMissionFilm.mount(document.body,{id:'nyx',paused:true,clean:true})
       if(!film)throw Error('mount refused')
       const canvas=film.root.querySelector('canvas')
       return {ms:+(performance.now()-started).toFixed(2),backing:[canvas.width,canvas.height],before:idle.slice()}
     }
     window.reset=()=>{SLMissionFilm.clear();idle.length=0}
   })
   return page
 }
 try{
  for(let n=0;n<rounds;n++){
   for(const warm of [false,true]){
     const page=await get()
     if(warm){
       await page.evaluate(()=>{window.begin=performance.now();SLMissionFilm.prepare('nyx')})
       await page.waitForFunction(()=>testPlate()[1]?.startsWith('nyx/'),null,{timeout:6000})
     }
     const start=await page.evaluate(()=>({pre:window.begin?Math.round(performance.now()-begin):0,...launch()}))
     assert.deepEqual(start.backing,[1152,526])
     await page.evaluate(()=>film.jump(1100,true))
     await page.waitForTimeout(370)
     const data=await page.evaluate(()=>{
       const before=idle.slice()
       const ts=[10.74,19.41,28.72,34.10]
       const cases=ts.map(t=>{const s=performance.now();film.jump(t*1000,true);return [t,+(performance.now()-s).toFixed(2),film.root.querySelector('canvas').dataset.nyxTerrain||null]})
       reset()
       const again=launch().ms;reset()
       return {before,cases,count,again}
     })
     if(!old)assert.ok(data.cases.every(x=>x[2]===(failed?'canvas2d':'webgl2')),JSON.stringify(data))
     output.push({n,warm,start,data})
     await page.close()
   }
  }
  const page=await get()
  await page.evaluate(()=>{latitudePrefs.phoneBriefings=false;SLMissionFilm.prepare('nyx')})
  assert.deepEqual(await page.evaluate(()=>testPlate()),[null,null])
  await page.evaluate(()=>{latitudePrefs.phoneBriefings=true;SLMissionFilm.prepare('nyx');SLMissionFilm.clear()})
  await page.waitForTimeout(150)
  assert.deepEqual(await page.evaluate(()=>testPlate()),[null,null])
  await page.evaluate(()=>{SLMissionFilm.prepare('nyx');SLMissionFilm.prepare('hathor')})
  await page.waitForFunction(()=>testPlate()[1]?.startsWith('hathor/'),null,{timeout:6000})
  assert.equal(await page.evaluate(()=>count),0)
  await page.evaluate(()=>{reset();SLMissionFilm.prepare('nyx');latitudePrefs.phoneBriefings=false})
  await page.waitForTimeout(210)
  assert.deepEqual(await page.evaluate(()=>testPlate()),[null,null])
  assert.equal(await page.evaluate(()=>count),0)
  const replay=await page.evaluate(async()=>{
    latitudePrefs.phoneBriefings=true
    const engines=[]
    for(let i=0;i<4;i++){
      const {ms}=launch()
      for(const t of [10.3,13.5,19.5,27.9,31,33.5,42,19.5])film.jump(t*1000,true)
      engines.push([ms,film.root.querySelector('canvas').dataset.nyxTerrain||null])
      reset()
      if(document.querySelector('.sl-mission-film'))throw new Error('leftover scene')
    }
    const steady=count
    await new Promise(r=>setTimeout(r,300))
    const noPending=count===steady&&!SLMissionFilm.current&&testPlate().every(k=>!k)
    let loss=null
    const ext=window.lastGL?.getExtension('WEBGL_lose_context')
    if(ext){
      launch()
      film.jump(11300,true)
      const source=film.root.querySelector('canvas')
      ext.loseContext()
      await new Promise(r=>setTimeout(r,55))
      film.jump(19400,true)
      loss=source.dataset.nyxTerrain
      reset()
    }
    return {engines,steady,noPending,loss}
  })
  assert.ok(replay.noPending)
  if(!old&&!failed)assert.equal(replay.steady,1)
  if(replay.loss!==null)assert.equal(replay.loss,'canvas2d')
  assert.deepEqual(errors,[])
  const report={old,failed,output,replay,disabled:true,clear:true,changedChapter:true,stopOnDisable:true,errors}
  fs.writeFileSync(path.join(q,tag+'.json'),JSON.stringify(report,null,2))
  for(const warm of [false,true]){
    const group=output.filter(r=>r.warm===warm)
    console.log({warm,mount:group.map(r=>r.start.ms),prepare:group.map(r=>r.start.pre),maxPre:group.map(r=>Math.max(0,...r.start.before)),afterMount:group.map(r=>r.data.before.slice(r.start.before.length)),second:group.map(r=>r.data.again)})
  }
  await page.close()
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
