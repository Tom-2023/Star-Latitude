'use strict'
// Isolated approval export from the production renderer and original-speed role track.
const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const arg=(key,def)=>process.argv.find(v=>v.startsWith('--'+key+'='))?.split('=')[1]||def
const ship=arg('ship','polaris'),role=arg('role','captain'),fps=Number(arg('fps',25))
const file=ship+'.'+role,pre=process.argv.includes('--draft'),base=path.resolve(__dirname,'../out/qa1226/tour-voice-all')
assert(/^[a-z0-9]+$/.test(ship)&&['captain','pilot'].includes(role)&&fps>=12&&fps<=60)
const preview=path.join(base,'preview',file),record=pre?JSON.parse(fs.readFileSync(preview+'.json')):JSON.parse(fs.readFileSync(path.join(base,'audio-build.json'))).files[file]
const audio=pre?preview+'.wav':path.join(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5/',record.file)
const dest=path.join(base,'tour-'+ship+'-'+role+(pre?'-audition-'+arg('cut','02').replace(/[^A-Za-z0-9_-]/g,''):'-final')+'.mp4')
assert(fs.existsSync(audio))
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const {page,errors}=await setup(browser)
  await ready(page,ship)
  const ms=await page.evaluate(({ship,role,cues,pre})=>{
   window.scene=CommandTour.compile(ship,pre?cues:undefined,role)
   if(scene.cues.some((q,i)=>q.id!==cues[i].id||q.startMs!==cues[i].startMs||q.endMs!==cues[i].endMs))throw Error('voice timing mismatch')
   return scene.durationMs
  },{ship,role,cues:record.cues,pre})
  const frames=Math.ceil(ms/1000*fps)
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-i',audio,'-map','0:v','-map','1:a','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-ar','48000','-b:a','144k','-af','apad','-t',String(frames/fps),'-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const closed=once(ff,'close')
  try{
   for(let j=0;j<frames;j++){
    const data=await page.evaluate(at=>{CommandTour.draw(canvas,scene,at,{en:false,logo:icon});return canvas.toDataURL('image/jpeg',.95).split(',')[1]},j*1000/fps)
    if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain')
    if(j%400===0)console.log(file,j,'/',frames)
   }
  }finally{ff.stdin.end()}
  assert.equal((await closed)[0],0);assert.deepEqual(errors,[])
  console.log('Source timing',ms,'ms',frames,'frames',dest)
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
