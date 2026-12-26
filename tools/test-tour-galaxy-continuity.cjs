'use strict'
// Capture only an isolated, file-backed production renderer, with no live host,
// user account, camera, microphone or device. Baseline is a QA copy of the three
// pre-fix scripts. The existing audio is immutable, including both role offsets.
const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const root=path.resolve(__dirname,'../out/qa1226/galaxy-review')
const V=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const old=process.argv.includes('--before'),branch=old?'before':process.argv.includes('--r3')?'r3':process.argv.includes('--r2')?'r2':'after'
const role=process.argv.includes('--pilot')?'pilot':'captain'
const dest=path.join(root,branch);fs.mkdirSync(dest,{recursive:true})
const bytes=s=>Buffer.from(s,'base64')
async function init(b){
 const {page,errors}=await setup(b)
 if(old){
  await page.route(/\/v5\/(command-tour|command-tour-spec|command-tour-fleet|deck-surface)\.js$/,r=>r.fulfill({path:path.join(root,'before',path.basename(r.request().url()))}))
  await page.reload()
 }
 await ready(page,'galaxy')
 const data=await page.evaluate(role=>{
   window.scene=CommandTour.compile('galaxy',undefined,role)
   return {ms:scene.durationMs,cues:scene.cues.map(c=>[c.id,c.startMs,c.endMs,c.layer])}
 },role)
 const ref=JSON.parse(fs.readFileSync(path.join(root,'../tour-voice-all/audio-build.json'))).files['galaxy.'+role]
 assert.deepEqual(data.cues.map(q=>q.slice(0,3)),ref.cues.map(c=>[c.id,c.startMs,c.endMs]))
 return {page,errors,...data,audio:path.join(V,ref.file)}
}
async function proof(page){
 const rows=await page.evaluate(()=>{
   canvas.width=800;canvas.height=450
   const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
   const image=ms=>{
    CommandTour.draw(canvas,scene,ms,{en:false,logo:icon})
    return ctx.getImageData(29,69,612,298).data
   }
   const diff=(x,y)=>{
    let mx=0,total=0,h=0
    for(let i=0;i<x.length;i+=4){
     const a=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])
     mx=Math.max(a,mx);total+=a;if(a>50)h++
    }
    return {mae:+(4*total/(3*x.length)).toFixed(6),hot:h,peak:mx}
   }
   for(let i=0;i<4;i++)image(scene.cues[5].startMs-90+i)
   const rows=[]
   for(const item of scene.cues.slice(1)){
    const duration=Math.min(1150,(item.until-item.startMs)*.43)
    for(const weight of [0,.01,.15,.2,.3,.31,.5,.69,.7,.8,.85,.99,1]){
     let lo=0,hi=1
     for(let j=0;j<35;j++){const u=(lo+hi)*.5;if(u*u*(3-2*u)<weight)lo=u;else hi=u}
     const time=item.startMs+duration*(lo+hi)*.5
     rows.push({cue:item.id,time,weight,...diff(image(time-.1),image(time+.1))})
    }
   }
   return rows
 })
 fs.writeFileSync(path.join(dest,role+'-jumps.json'),JSON.stringify(rows,null,2))
 const peak=rows=>rows.slice().sort((a,b)=>b.mae-a.mae)[0]
 console.log(branch,role,rows.length,peak(rows),peak(rows.filter(x=>x.cue==='gal.eng'&&x.weight===.5)))
 if(!old&&fs.existsSync(path.join(root,'before',role+'-jumps.json'))){
  const before=JSON.parse(fs.readFileSync(path.join(root,'before',role+'-jumps.json')))
  const cross=arr=>arr.find(x=>x.cue==='gal.eng'&&x.weight===.5)
  assert.ok(cross(rows).mae<cross(before).mae*.14,'deck crossfade discontinuity')
 }
}
async function render(q){
 const {page,audio,ms}=q,fps=process.argv.includes('--60fps')?60:30,frames=Math.ceil(ms/1000*fps)
 const filename=path.join(dest,'rsigalaxy-'+role+(fps===60?'-60fps':'')+'.mp4')
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-i',audio,
  '-map','0:v','-map','1:a','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-profile:v','high','-level:v','4.2','-bf','0','-g',String(2*fps),'-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-ar','48000','-b:a','160k','-af','apad','-t',String(frames/fps),'-movflags','+faststart',filename],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(ff,'close')
 try{
  for(let i=0;i<frames;i++){
   const data=await page.evaluate(ms=>{CommandTour.draw(canvas,scene,ms,{logo:icon});return canvas.toDataURL('image/jpeg',.976).split(',')[1]},i*1000/fps)
   if(!ff.stdin.write(bytes(data)))await once(ff.stdin,'drain')
   if(i%450===0)console.log(role,i,frames)
  }
 }finally{ff.stdin.end()}
 assert.equal((await done)[0],0)
 console.log(filename,frames,ms,'ms')
}
async function frames(page){
 const screens=await page.evaluate(role=>{
  const photos={}
  for(const kit of ['','medical','cargo']){
   const s=CommandTour.compile({id:'galaxy',kit},undefined,role)
   for(const q of s.cues){
    if(kit&&q.id!=='gal.module'||!kit&&!['gal.home','gal.dim','common.tour','gal.dock','gal.hab','gal.capt','gal.eng','gal.module','gal.hangar','gal.guns'].includes(q.id))continue
    CommandTour.draw(canvas,s,(q.startMs+q.endMs)*.5,{logo:icon})
    photos[q.id+(kit?'-'+kit:'')]=canvas.toDataURL().split(',')[1]
   }
  }
  return photos
 },role)
 for(const [k,val] of Object.entries(screens))fs.writeFileSync(path.join(dest,role+'-'+k+'.png'),bytes(val))
}
async function regression(page){
 const digests=await page.evaluate(async()=>{
  canvas.width=854;canvas.height=480
  const result={}
  for(const id of Object.keys(CommandTourSpec.hulls)){
   if(id==='galaxy')continue
   const s=CommandTour.compile(id),a=s.cues.find(q=>q.layer>=0),f=s.cues.find(q=>q.deck==='weapons')
   for(const q of [s.cues[1],a,f||s.cues.at(-1)]){
    if(!q)continue
    CommandTour.draw(canvas,s,(q.startMs+q.endMs)*.5)
    const img=canvas.getContext('2d').getImageData(0,0,854,480)
    const hash=await crypto.subtle.digest('SHA-256',img.data)
    result[id+'/'+q.id]=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
   }
  }
  return result
 })
 fs.writeFileSync(path.join(dest,'other.json'),JSON.stringify(digests,null,2))
 const prior=path.join(root,'before','other.json')
 if(!old&&fs.existsSync(prior))assert.deepEqual(digests,JSON.parse(fs.readFileSync(prior)))
 console.log('Other ships',Object.keys(digests).length)
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath,args:['--mute-audio']})
 try{
  const q=await init(browser)
  if(process.argv.includes('--film'))await render(q)
  else{
   await frames(q.page)
   if(!process.argv.includes('--stills'))await proof(q.page)
   if(process.argv.includes('--regression'))await regression(q.page)
  }
  assert.deepEqual(q.errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
