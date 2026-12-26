'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process')
const {pathToFileURL}=require('node:url'),{once}=require('node:events')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),dest=path.join(root,'out/qa1226'),url=pathToFileURL(path.join(root,'MERIDIAN-1.2/app/src/renderer')+path.sep).href
const args=process.argv.slice(2)
const id=args[0]||'orison',qv=['qv','baseline'].includes(id),stamp=args[1]||'0.4,1.3,2.6,4.1',clip=stamp.includes(':'),width=+args[2]||1280,height=+args[3]||720,lang=args.includes('en')?'en':'zh',fps=+args[4]||30
const suffix=args.find(a=>/^--r[0-9]+$/.test(a))||''
const route=args.find(a=>/^--route=[a-zA-Z0-9_-]+$/.test(a))?.slice(8)
const slug='mission-'+id+(route?'-'+route:'')+(suffix?suffix.slice(1):'')+'-'+lang+'-'+width+'x'+height
async function run(){
 fs.mkdirSync(dest,{recursive:true})
 if(id==='baseline'){
   const base=path.join(dest,'mission-baseline')
   fs.mkdirSync(path.join(base,'v5'),{recursive:true})
   for(const p of ['crew-console.css',...['strike-scene','strike-hulls','strike-lines','strike-brief'].map(a=>'v5/'+a+'.js'),'v5/strike-voice.mp3']){
    if(p.endsWith('.mp3')){fs.copyFileSync(path.join(root,'MERIDIAN-1.2/app/src/renderer',p),path.join(base,p));continue}
    const blob=require('node:child_process').execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show','HEAD:MERIDIAN-1.2/app/src/renderer/'+p],{maxBuffer:8<<20,cwd:root})
    fs.writeFileSync(path.join(base,p),blob)
   }
   fs.writeFileSync(path.join(base,'v5/mission-film.js'),'')
   fs.writeFileSync(path.join(base,'v5/mission-film.css'),'')
 }
 const file=path.join(dest,slug+'.html')
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><base href="'+(id==='baseline'?pathToFileURL(path.join(dest,'mission-baseline')+path.sep).href:url)+'"><link rel="stylesheet" href="crew-console.css"><link rel="stylesheet" href="v5/mission-film.css"><style>*{box-sizing:border-box}body{background:#071723;color:white;margin:0;font-family:system-ui}#f{width:100vw;height:100vh;position:relative;--accent:#9AE6FF} .sl-brief {animation:none!important} .sl-brief button,.sl-brief .sb-abc {opacity:0!important}</style><div id="f"></div>'+['strike-hulls','strike-lines','strike-scene','strike-brief','mission-film',...(qv?[]:[...(id==='orison'?['command-tour-spec','command-tour-lines','command-tour']:[]),'mission-film-'+id])].map(f=>'<script src="v5/'+f+'.js"></script>').join(''))
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const page=await b.newPage({viewport:{width,height}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto(pathToFileURL(file).href)
  const [initial,final]=stamp.split(':').map(Number)
  const meta=await page.evaluate(({id,qv,route,en})=>{
   window.latitudePrefs={qvTrigger:'off'}
   if(qv)StrikeBrief.tick(null,{ship:{name:'Polaris',length:181}},false,false)
   if(qv)window.F=StrikeBrief.mount(document.getElementById('f'),{en,steady:true})
   else window.F=SLMissionFilm.mount(document.body,{id,route,en,clean:true,paused:true})
   window.F.jump(0,true);document.activeElement.blur()
   return {id:qv?id:F.root.dataset.film,duration:F.duration,box:F.root.getBoundingClientRect().toJSON()}
  },{id,qv,route,en:lang==='en'})
  assert.equal(meta.id,id);assert.equal(meta.box.width,width);assert.equal(meta.box.height,height)
  const times=clip?Array.from({length:Math.round((final-initial)*fps)},(_,i)=>initial+i/fps):stamp.split(',').map(Number)
  const output=path.join(dest,slug+'-'+stamp.replaceAll(':','-')+'.mp4')
  const video=clip?spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-vcodec','libx264','-threads','3','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit'],windowsHide:true}):null
  const start=Date.now()
  for(let i=0;i<times.length;i++){
   const t=times[i]
   const jpeg=await page.evaluate(({t,canvas})=>{F.jump(t*1000,true);return canvas?F.root.querySelector('canvas').toDataURL('image/jpeg',.951).split(',')[1]:null},{t,canvas:!qv&&clip})
   const shot=jpeg?Buffer.from(jpeg,'base64'):await page.screenshot(clip?{type:'jpeg',quality:96}:{path:path.join(dest,slug+'-'+(Math.round(t*1000))+'.png')})
   if(clip&&!video.stdin.write(shot))await once(video.stdin,'drain')
   if(i%360===359)console.log(slug,i+1,Math.round((Date.now()-start)/1000)+'s')
  }
  if(clip){video.stdin.end();const [status]=await once(video,'exit');assert.equal(status,0)}
  assert.deepEqual(errors,[])
  console.log('rendered',slug,stamp,times.length,'frames',Date.now()-start,'ms')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
