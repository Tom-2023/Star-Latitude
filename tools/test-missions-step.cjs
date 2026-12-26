'use strict'
// Offline review at a fixed 20ms step. Chromium paints the real two players
// and their WAAPI effects; only the clock is stepped. This is not an fps test.
// For real (and unrecorded) timing see test-missions-profile.cjs.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {init}=require('./test-missions-transition.cjs')
const dir=path.resolve(__dirname,'../out/qa1226')
const arg=(name,def)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.split('=')[1]||def
const tag=arg('take','r4').replace(/[^\w-]/g,''),quick=process.argv.includes('--quick')
const w=+arg('w',1600),h=+arg('h',900),fps=50,dt=1000/fps
const end=9560,start=1380,skip=6400,tail=process.argv.includes('--tail')
const which=arg('film','orison,qv').split(',')
const areas={orison:['stanton','Crusader','Orison'],qv:['nyx','Nyx','QV Extraction Station'],onyx:['stanton','Hurston','Onyx Facility'],hathor:['stanton','Daymar','Lamina'],nyx:['nyx','Nyx I','Nyx I']}
async function take(browser,id){
 const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const cd=await p.context().newCDPSession(p)
 await p.clock.install()
 await init(p)
 await p.evaluate(([system,body,place])=>{model.location={map:{system,body,place}};localStorage.setItem('sl.brief.voice.1','off')},areas[id])
 await p.evaluate(id=>SLMissionFilm.prepare(id),id)
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(1200)
 await p.clock.pauseAt(await p.evaluate(()=>Date.now()+400))
 await p.evaluate(({id,start,skip,tail})=>{
  let opened=false,dismissed=false
  const ticks=new WeakMap()
  const base=performance.now()
  const animations=Element.prototype.animate
  Element.prototype.animate=function(...args){
    const a=animations.apply(this,args)
    if(this.matches('.sl-mission-film,.sb-cinema')){
      a.pause()
      a.currentTime=0
      ticks.set(a,[performance.now()-base,0,true])
    }
    return a
  }
  window.flyAt=n=>{
    if(n>=start&&!opened){
      const d=id==='qv'?StrikeBrief.duration:SLMissionFilm.info(id).duration*1000
      const initial=tail?d-2190:0
      const handle=openM(id,undefined,{initial})
      if(!handle)throw Error('no player')
      if(id==='qv'&&tail)handle.jump(initial)
      opened=true
    }
    if(!tail&&n>=skip&&!dismissed){
      player().root.querySelector('[data-cmd=close]').click()
      dismissed=true
    }
    for(const a of document.getAnimations()){
      if(!ticks.has(a)){
        const now=a.currentTime||0
        a.pause();ticks.set(a,[n,now,false])
      }
      const [epoch,lead,camera]=ticks.get(a)
      const t=Math.max(0,n-epoch+lead)
      const done=a.effect.getComputedTiming().endTime
      if(t>=done&&camera){
        if(!a.effect.target.isConnected||a.playState==='idle')continue
        a.currentTime=done
        if(a.onfinish)a.onfinish()
      }else if(a.playState!=='idle')a.currentTime=Math.min(t,done)
    }
    const s=sample()
    if(!s)return {n,phase:opened?'returned':'map'}
    const {phase,width,height,opacity,at}=s
    const pos=player().root.getBoundingClientRect()
    return {n,phase,width,height,opacity,at,x:pos.x,y:pos.y}
  }
 },{id,start,skip,tail})
 const rows=[],slug='mission-step-'+id+'-'+tag+(tail?'-end':'')
 const save=path.join(dir,slug)
 let proc,exited
 if(!quick){
   proc=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',save+'.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
   exited=once(proc,'exit')
 }
 try{
  for(let n=0;n<end;n+=dt){
    if(n)await p.clock.runFor(dt)
    const shot=await p.evaluate(n=>flyAt(n),n)
    rows.push(shot)
    if(!quick||[1320,1780,2220,2560,2920,4420,6900,7720,8960].includes(n)){
     const img=await cd.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,optimizeForSpeed:true})
     const buf=Buffer.from(img.data,'base64')
     if(quick)fs.writeFileSync(save+'-'+n+'.jpg',buf)
     else if(!proc.stdin.write(buf))await once(proc.stdin,'drain')
    }
  }
 }finally{
   if(proc){proc.stdin.end();assert.equal((await exited)[0],0)}
   await p.close()
 }
 fs.writeFileSync(save+'.json',JSON.stringify({id,step:dt,w,h,rows}))
 const phases=[...new Set(rows.map(s=>s.phase))]
 console.log(slug,rows.length,phases.map(k=>[k,rows.find(r=>r.phase===k).n]))
 assert.deepEqual(phases,tail?['map','enter','play','hold','leave','returned']:['map','enter','play','leave','returned'])
 for(const phase of ['enter','leave']){
   const rows1=rows.filter(r=>r.phase===phase&&r.opacity>.001)
   let max=0,frozen=0,reverse=0
   for(let j=1;j<rows1.length;j++){
     const a=rows1[j-1],b=rows1[j],z=(b.width-a.width)*(phase==='enter'?1:-1)
     assert.ok(Math.abs(b.width-b.height)<1e-5,'non-uniform zoom')
     if(z===0)frozen++
     if(z<0)reverse++
     max=Math.max(z,max)
   }
   console.log('camera',phase,rows1.length,'peak normalized/frame',max.toFixed(5),'frozen/reversed',frozen,reverse)
   assert.equal(frozen+reverse,0)
 }
 assert.deepEqual(errors,[])
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 try{for(const id of which)await take(browser,id)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
