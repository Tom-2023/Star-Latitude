'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),qa=path.join(root,'out/qa1226'),v=path.join(root,'MERIDIAN-1.2/app/src/renderer')
const dir=path.join(qa,'mission-mobile-clarity-'+(process.argv[2]||'trial').replace(/[^\w-]/g,''))
const snapshot=path.join(qa,'mission-mobile-frames-before')
const src=['mission-film','strike-hulls','strike-lines','strike-scene','strike-brief','command-tour-spec','command-tour-lines','command-tour','mission-film-nyx','mission-film-orison']
const shotPlan={orison:[1.1,12,43,74],tsg:[1.5,8,34.1,73.6],nyx:[1.9,11.3,15.5,15.9,23.6,39.3]}
async function main(){
 fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  for(const [variant,w,h,dpr]of [['phone',926,428,2],['desktop',1600,900,1]]){
   for(const ref of [true,false]){
    const tag=variant+(ref?'-before':'-after')
    const file=path.join(dir,tag+'.html'),base=pathToFileURL(v+path.sep).href
    const script=name=>{const before=path.join(snapshot,name+'.js');return ref&&fs.existsSync(before)?pathToFileURL(before).href:'v5/'+name+'.js'}
    fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="crew-console.css"><link rel="stylesheet" href="v5/mission-film.css"><style>*{box-sizing:border-box}body{background:#071723;color:white;margin:0;font-family:system-ui}.sl-brief {animation:none!important}</style><body data-device="'+(variant==='phone'?'mobile':'desktop')+'"><script>window.latitudePrefs={qvTrigger:"off",phoneBriefings:true};window.latitudeUnit="'+variant+'"</script>'+src.map(name=>'<script src="'+script(name)+'"></script>').join(''))
    const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(file).href)
    await page.evaluate(()=>document.fonts.ready)
    for(const [id,times]of Object.entries(shotPlan)){
     await page.evaluate(id=>{
      if(id==='tsg')StrikeBrief.tick(null,{ship:{name:'Polaris',length:181}},false,false)
      window.film=id==='tsg'?StrikeBrief.mount(document.body,{en:false,steady:true}):SLMissionFilm.mount(document.body,{id,en:false,clean:true,paused:true})
      if(!film)throw Error('missing '+id)
      film.jump(0,true)
     },id)
     for(const t of times){
      if(process.argv.includes('--ops')){
       const keys=['fill','stroke','strokeText','closePath','beginPath','moveTo','lineTo','createLinearGradient','fillRect','drawImage','arc','ellipse','clip','fillText','createRadialGradient','save','restore']
      const counts=await page.evaluate(({t,keys})=>{
       const proto=CanvasRenderingContext2D.prototype,m={},data={}
       for(const k of keys){m[k]=proto[k];data[k]=0;proto[k]=function(...p){data[k]++;return m[k].apply(this,p)}}
       film.jump(Math.round(t*1000),true)
       for(const k of keys)proto[k]=m[k]
       return data
      },{t,keys})
      fs.writeFileSync(path.join(dir,tag+'-'+id+'-'+t+'.json'),JSON.stringify(counts))

      }
      const png=await page.evaluate(t=>{
       film.jump(Math.round(t*1000),true)
       const c=film.root.querySelector('canvas'),b=document.createElement('canvas')
       b.width=Math.round(c.clientWidth);b.height=Math.round(c.clientHeight)
       const g=b.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,b.width,b.height)
       return b.toDataURL().split(',')[1]
      },t)
      fs.writeFileSync(path.join(dir,tag+'-'+id+'-'+t+'.png'),Buffer.from(png,'base64'))
     }
     await page.evaluate(()=>{SLMissionFilm.clear();StrikeBrief.clear()})
    }
    console.log(tag,errors)
    assert.deepEqual(errors,[])
    await page.close()
   }
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
