'use strict'
const {launch,out}=require('./test-replay-platform.cjs')
const {install,tones,issues}=require('./test-idle.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const record=require('./record-display.cjs')
const films=[]
const video=process.env.SL_RECORD_REVIEW
const groups=process.env.SL_FAST_ONLY?[tones[0],tones[1],tones.at(-1)]:tones
async function test(browser,phone,theme,tone){
 const name='idle-start-'+(phone?'phone':'desktop')+'-'+(theme==='glass'?tone:theme)
 const prefs={theme,glassTone:tone,boot:-1}
 let start
 const env=await install(browser,phone,{prefs,onConnect:async(page,connect)=>{
  const check=async()=>{
   const at=Date.now()
   await connect()
   await page.waitForSelector('.idle-entry:not([hidden])',{state:'visible',timeout:3600})
   const s=await page.evaluate(()=>{
    const el=document.querySelector('.idle-entry'),host=el.closest('.departure')
    const fx=el.querySelector('.idle-entry-symbol').getAnimations()[0]
    const stamp=Date.now()-(fx?.currentTime||0)
    const status=host.querySelector('footer').getBoundingClientRect()
    const logo=el.querySelector('.idle-entry-symbol').getBoundingClientRect()
    return {stamp,theme:host.dataset.idle,tone:host.dataset.glass,fx:!!fx,ptr:getComputedStyle(el).pointerEvents,nonOverlap:logo.bottom<=status.top}
   })
   start=Math.max(0,(s.stamp-at)/1000)
   assert.ok(s.fx&&s.ptr==='none'&&s.nonOverlap,JSON.stringify(s))
   await page.waitForTimeout(510)
   const state=await page.locator('.departure').evaluate(el=>({theme:el.dataset.idle,tone:el.dataset.glass,show:!el.querySelector('.idle-entry').hidden}))
   assert.equal(state.theme,theme,JSON.stringify(state))
   assert.equal(state.tone,tone)
   assert.ok(state.show,JSON.stringify({name,s,state}))
   if(process.env.SL_SNAPS)await page.screenshot({path:path.join(out,name+'.png')})
   await page.waitForTimeout(2010)
   assert.ok(await page.locator('.idle-entry[hidden]').count())
   assert.equal(await page.locator('.idle-mark:visible').count(),1)
   assert.ok(await page.locator('footer:visible').count()>0)
   console.log('PASS',name,start)
  }
  if(video)await record(page,name,check)
  else await check()
 }})
 try{
  assert.ok(!await env.page.locator('.idle-entry:not([hidden])').count())
  await env.page.evaluate(()=>{Departure.update(false,null);Departure.update(true,null)})
  await env.sample(180)
  assert.equal(await env.page.locator('.idle-entry:not([hidden])').count(),0,'rapid reconnect should not restart')
  return {name,start}
 }finally{await env.stop()}
}
async function main(){
 if(process.env.SL_REASSEMBLE)films.push(...JSON.parse(fs.readFileSync(path.join(out,'idle-start-timing.json'),'utf8')))
 else{
 const b=await launch()
 try{
  for(const [main,tone] of groups){
   const pair=await Promise.all([false,true].map(v=>test(b,v,main,tone)))
   films.push(pair)
  }
  assert.deepEqual(issues,[])
 }finally{await b.close()}
 }
 if(video){
  fs.writeFileSync(path.join(out,'idle-start-timing.json'),JSON.stringify(films))
  const args=['-loglevel','error','-nostdin','-y']
  const graph=[]
  films.flat().forEach(({name,start},i)=>{
   // Start each track with its actual first telemetry footer. Page load time varies with local I/O.
   const raw=execFileSync('ffmpeg',['-loglevel','error','-i',name+'.mp4','-t','2.2','-vf','crop=iw*0.25:ih*0.135:iw*0.05:ih*0.82,scale=112:52,format=gray','-f','rawvideo','pipe:1'],{cwd:out})
   let mark=start,dark=false
   for(let j=0;j<raw.length;j+=5824){
    const peak=Math.max(...raw.subarray(j,j+5824))
    if(peak<50)dark=true
    if(dark&&peak>85){mark=j/5824/30;break}
   }
   args.push('-ss',String(Math.max(0,mark+.016)),'-t','2.4','-i',name+'.mp4')
   graph.push('['+i+':v]setpts=PTS-STARTPTS,scale='+(i%2?'354:768':'1366:768')+',setsar=1[v'+i+']')
  })
  films.forEach((_,i)=>graph.push('[v'+i*2+'][v'+(i*2+1)+']hstack=shortest=1[p'+i+']'))
  graph.push(films.map((_,i)=>'[p'+i+']').join('')+'concat=n='+films.length+':v=1:a=0[all]')
  execFileSync('ffmpeg',[...args,'-filter_complex',graph.join(';'),'-map','[all]','-an','-vcodec','libx264','-threads','3','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','idle-start-both.mp4'],{cwd:out})
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
