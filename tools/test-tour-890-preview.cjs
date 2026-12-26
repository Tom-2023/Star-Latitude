'use strict'
// Visual continuity checks only. No game connection, telemetry controls, or voice synthesis.
const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const root=path.resolve(__dirname,'../out/qa1226/tour-layers-050')
const V=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const old=false,branch='r3'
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
 const ref=JSON.parse(fs.readFileSync(path.join(root,'../tour-voice-all/audio-build.json'))).files[ship+'.'+role]
 assert.deepEqual(ids.map(q=>q.slice(0,3)),ref.cues.map(c=>[c.id,c.startMs,c.endMs]))
 return {page,errors,ids,audio:path.join(V,ref.file)}
}
async function render(b,full){
 const ship='890jump'
 const {page,errors,ids,audio}=await init(b,ship,'captain')
 const dir=path.join(root,branch)
 fs.mkdirSync(dir,{recursive:true})
 try{
  const [first,last]=ship==='polaris'?['pol.mess','pol.hangar']:['oj.bridge','oj.pods']
  const start=full?0:ids.find(x=>x[0]===first)[1],end=full?await page.evaluate(()=>scene.durationMs):start+5000
  const fps=30,count=Math.ceil((end-start)*fps*.001)
  const out=path.join(dir,full?'890-full.mp4':'890-fixed-5s.mp4')
  const dur=count/fps
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-ss',String(start/1000),'-i',audio,'-map','0:v','-map','1:a','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-ar','48000','-b:a','160k','-af','afade=t=in:st=0:d=0.004,afade=t=out:st='+(dur-.05)+':d=0.05,apad','-t',String(dur),'-movflags','+faststart',out],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const closed=once(ff,'close')
  try{
   for(let j=0;j<count;j++){
    const data=await page.evaluate(ms=>{CommandTour.draw(canvas,scene,ms,{en:false,logo:icon,live:true});return canvas.toDataURL('image/jpeg',.97).split(',')[1]},start+j*1000/fps)
    if(!ff.stdin.write(bytes(data)))await once(ff.stdin,'drain')
   }
  }finally{ff.stdin.end()}
  assert.equal((await closed)[0],0)
  assert.deepEqual(errors,[])
  console.log(ship,branch,start,end,count,dur)
  if(!full){
   for(const slow of [false,true]){
    const outfile=path.join(dir,slow?'890-check-quarter.mp4':'890-check-real.mp4')
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-t','5','-i',path.join(root,'after','890jump.mp4'),'-i',out,'-i',path.join(root,'890jump-title.png'),'-filter_complex','[0:v][1:v]hstack=inputs=2,pad=iw:ih+78:0:78[ab];[ab][2:v]overlay=0:0:format=auto,format=yuv420p'+(slow?',setpts=4*PTS,fps=30,tpad=stop=4:stop_mode=clone':'')+'[all]','-map','[all]',...(slow?['-an']:['-map','1:a','-c:a','copy']),'-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-t',slow?'20':'5','-movflags','+faststart',outfile],{stdio:['ignore','ignore','inherit'],windowsHide:true})
    assert.equal((await once(ff,'close'))[0],0)
   }
  }
 }finally{await page.close()}
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  if(!process.argv.includes('--full'))await render(browser,false)
  if(!process.argv.includes('--quick'))await render(browser,true)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
