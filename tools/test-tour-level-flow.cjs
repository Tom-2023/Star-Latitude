'use strict'
// Visual continuity checks only. No game connection, telemetry controls, or voice synthesis.
const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const root=path.resolve(__dirname,'../out/qa1226/tour-layers-050')
const V=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const old=process.argv.includes('--before'),branch=old?'before':'after'
fs.mkdirSync(root,{recursive:true})
const bytes=(s)=>Buffer.from(s,'base64')
async function init(b,ship,role){
 const {page,errors}=await setup(b)
 if(old){
  await page.route(/\/v5\/(command-tour|command-tour-spec|deck-reference)\.js$/,r=>r.fulfill({path:path.join(root,'before',path.basename(r.request().url()))}))
  await page.reload()
 }
 await ready(page,ship)
 const ids=await page.evaluate(({ship,role})=>{
   window.scene=CommandTour.compile(ship,undefined,role)
   return scene.cues.map(c=>[c.id,c.startMs,c.endMs,c.layer])
 },{ship,role})
 const delta=path.join(root,'../continuation/remember-1227/refit/stage.json')
 const ref=(fs.existsSync(delta)&&JSON.parse(fs.readFileSync(delta))[ship+'.'+role])||JSON.parse(fs.readFileSync(path.join(root,'../tour-voice-all/audio-build.json'))).files[ship+'.'+role]
 if(ref.ready===false){
  assert.equal(await page.evaluate(()=>scene.recorded),false)
  assert.deepEqual(ids.slice(-3).map(q=>q[0]),['oj.guns','oj.pdc',role==='pilot'?'common.end.pilot':'common.end'])
  if(process.argv.includes('--video'))throw Error('PDC voice still pending, use the silent review renderer')
  return {page,errors,ids,audio:null}
 }
 assert.deepEqual(ids.map(q=>q.slice(0,3)),ref.cues.map(c=>[c.id,c.startMs,c.endMs]))
 return {page,errors,ids,audio:path.join(V,ref.file)}
}
async function measure(b,role){
 const {page,errors}=await init(b,'890jump',role)
 try{
  const rows=await page.evaluate(()=>{
   canvas.width=800;canvas.height=450
   const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
   const image=ms=>{
    CommandTour.draw(canvas,scene,ms,{en:false,logo:icon})
    return ctx.getImageData(29,69,612,298).data
   }
   // Difference in the vessel viewport across a 0.2 millisecond interval.
   // No elapsed counter, subtitle, dynamic shot counters, or sidebar in this crop.
   const diff=(x,y)=>{
    let mx=0,total=0,h=0
    for(let i=0;i<x.length;i+=4){
     const a=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])
     mx=Math.max(a,mx);total+=a;if(a>50)h++
    }
    return [+(4*total/(3*x.length)).toFixed(5),h,mx]
   }
   // The first canvas raster after page load can switch backends. Warm up
   // text and gradients before comparing the same shot on a live timeline.
   for(let i=0;i<3;i++)image(scene.cues.find(c=>c.layer>=0).startMs-90+i)
   const rows=[]
   for(const item of scene.cues){
    if(item.layer<0)continue
    const duration=Math.min(1150,(item.until-item.startMs)*.43)
    for(const y of [0,.01,.15,.2,.3,.31,.5,.69,.7,.8,.85,.99,1]){
     let lo=0,hi=1
     for(let j=0;j<25;j++){let u=(lo+hi)*.5;if(u*u*(3-2*u)<y)lo=u;else hi=u}
     const time=item.startMs+duration*(lo+hi)*.5
     const [mae,hot,peak]=diff(image(time-.1),image(time+.1))
     rows.push({cue:item.id,time,weight:y,mae,hot,peak})
    }
   }
   return rows
  })
  assert.deepEqual(errors,[])
  const file=path.join(root,'jumps-'+role+'-'+branch+'.json')
  fs.writeFileSync(file,JSON.stringify(rows,null,1))
  console.log(branch,role,rows.length,'checks',rows.slice().sort((a,b)=>b.mae-a.mae).slice(0,5))
  if(!old){
   const baseline=path.join(root,'jumps-'+role+'-before.json')
   if(fs.existsSync(baseline)){
    const prior=JSON.parse(fs.readFileSync(baseline))
    const peak=arr=>Math.max(...arr.filter(e=>e.weight===.5).map(e=>e.mae))
    console.log('Overlap at 50%',peak(prior),'->',peak(rows))
    assert.ok(peak(rows)<peak(prior)*.16)
   }
  }
 }finally{await page.close()}
}
async function render(b,ship){
 const {page,errors,ids,audio}=await init(b,ship,'captain')
 const dir=path.join(root,branch)
 fs.mkdirSync(dir,{recursive:true})
 try{
  const [first,last]=ship==='polaris'?['pol.mess','pol.hangar']:['oj.bridge','oj.pods']
  const start=ids.find(x=>x[0]===first)[1],end=ids.find(x=>x[0]===last)[2]+180
  const fps=30,count=Math.ceil((end-start)*fps*.001)
  const out=path.join(dir,ship+'.mp4')
  const dur=count/fps
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-ss',String(start/1000),'-i',audio,'-map','0:v','-map','1:a','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-ar','48000','-b:a','160k','-af','afade=t=in:st=0:d=0.004,afade=t=out:st='+(dur-.05)+':d=0.05,apad','-t',String(dur),'-movflags','+faststart',out],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const closed=once(ff,'close')
  try{
   for(let j=0;j<count;j++){
    const data=await page.evaluate(ms=>{CommandTour.draw(canvas,scene,ms,{en:false,logo:icon});return canvas.toDataURL('image/jpeg',.97).split(',')[1]},start+j*1000/fps)
    if(!ff.stdin.write(bytes(data)))await once(ff.stdin,'drain')
   }
  }finally{ff.stdin.end()}
  assert.equal((await closed)[0],0)
  assert.deepEqual(errors,[])
  console.log(ship,branch,start,end,count,dur)
  if(!old&&fs.existsSync(path.join(root,'before',ship+'.mp4'))){
   const title=await page.evaluate(ship=>{
    const header=document.createElement('canvas');header.width=2560;header.height=77
    const ctx=header.getContext('2d'),name=ship==='polaris'?'北极星　/　两舷对接梯':'890 跃动　/　甲板转场'
    ctx.fillStyle='#06131e';ctx.fillRect(0,0,2560,77)
    for(const i of [0,1]){
      ctx.fillStyle=i?'#86eadf':'#aabecf';ctx.font='600 31px "Microsoft YaHei"'
      ctx.fillText(i?'修订　/　AFTER':'原版　/　BEFORE',1280*i+44,49)
      ctx.fillStyle='#dbe8f2';ctx.font='500 27px "Microsoft YaHei"'
      ctx.fillText(name,1280*i+340,47)
    }
    return header.toDataURL().split(',')[1]
   },ship)
   const strip=path.join(root,ship+'-title.png')
   fs.writeFileSync(strip,bytes(title))
   const comp=spawn('ffmpeg',['-y','-loglevel','error','-i',path.join(root,'before',ship+'.mp4'),'-i',out,'-i',strip,'-filter_complex','[0:v][1:v]hstack=inputs=2, pad=iw:ih+78:0:78[v];[v][2:v]overlay=0:0:format=auto,format=yuv420p[all]','-map','[all]','-map','1:a','-c:a','copy','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-movflags','+faststart',path.join(root,ship+'-compare.mp4')],{stdio:['ignore','ignore','inherit'],windowsHide:true})
   assert.equal((await once(comp,'close'))[0],0)
  }
 }finally{await page.close()}
}
async function main(){
 const b=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  if(process.argv.includes('--video')){
   for(const ship of ['polaris','890jump'])await render(b,ship)
  }else{
   for(const role of ['captain','pilot'])await measure(b,role)
  }
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
