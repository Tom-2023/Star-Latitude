'use strict'
// Sample actual rAF and active geometry together. No screenshot calls in the
// clean pass. The other pass also measures CDP's outgoing timestamp cadence.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {init}=require('./test-missions-transition.cjs')
const dir=path.resolve(__dirname,'../out/qa1226')
const tag='mission-motion-'+(process.argv[2]||'new').replace(/[^\w-]/g,'')
const f=n=>Math.round(n*1000)/1000
const stats=a=>{
 if(!a.length)return null
 const x=a.slice().sort((a,b)=>a-b)
 return {count:a.length,mean:f(a.reduce((p,v)=>p+v,0)/a.length),median:f(x[x.length>>1]),p95:f(x[Math.floor(x.length*.95)]),max:f(x.at(-1)),gt25:x.filter(v=>v>25).length,gt50:x.filter(v=>v>50).length}
}
const gaps=a=>a.slice(1).map((t,i)=>t-a[i])
async function measure(p,id,capture,prewarm){
 if(prewarm)await p.evaluate(id=>id==='qv'?StrikeBrief.prepare?.():SLMissionFilm.prepare(id),id)
 await p.waitForTimeout(prewarm?420:100)
 const cd=capture?await p.context().newCDPSession(p):null,received=[]
 if(cd){
   cd.on('Page.screencastFrame',e=>{
     received.push(e.metadata.timestamp*1000)
     cd.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   })
   await cd.send('Page.startScreencast',{format:'jpeg',quality:91,maxWidth:1536,maxHeight:864,everyNthFrame:1})
   await p.waitForTimeout(320)
 }
 const data=await p.evaluate(async id=>{
  const start=performance.now()
  let samples=[],pt=0
  const angles=[],vis=()=>window.SLMissionTransit.dock(document.querySelector('#phone-map'))
  const dock=vis(),box={x:dock.x,y:dock.y,w:dock.w,h:dock.h}
  const s=performance.now(),h=openM(id),mounted=performance.now()
  const time=performance.timeOrigin+start
  const f=n=>Math.round(n*10000)/10000
  await new Promise(resolve=>{
   function tick(r){
    const el=h.root,mode=el.dataset.flight
    if(!el.isConnected)return resolve()
    const begin=performance.now()
    const style=getComputedStyle(el),m=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform)
    const anim=el.getAnimations().find(a=>a.effect.target===el)
    const prog=anim?.effect?.getComputedTiming().progress
    samples.push({phase:mode,t:f(r-start),raf:f(begin-start),x:f(m.e),y:f(m.f),z:f(m.a),opacity:f(Number(style.opacity)),u:prog==null?null:f(prog),read:f(performance.now()-begin)})
    if(mode==='play'){
      if(!pt)pt=r
      if(r-pt>210)h.close()
    }
    requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
  })
  const done=performance.now()
  return {mountMs:f(mounted-s),duration:f(done-start),time,box,samples,tasks:window.tasks.filter(([a])=>a>=start-1).map(([a,d])=>[f(a-start),d])}
 },id)
 if(cd){await cd.send('Page.stopScreencast');await cd.detach()}
 const out={id,capture,prewarm,...data,phases:{},frames:received.map(t=>f(t-data.time))}
 for(const phase of ['enter','play','leave']){
  const rows=data.samples.filter(s=>s.phase===phase)
  if(!rows[0])continue
  const center=rows.filter(s=>s.z>.57&&s.z<.89)
  let vel=0,back=0,flat=0
  for(let j=1;j<center.length;j++){
    const a=center[j-1],b=center[j],v=(b.z-a.z)/(b.t-a.t)*(phase==='leave'?-1:1)
    if(v===0)flat++
    if(v<0)back++
    vel=Math.max(vel,v)
  }
  out.phases[phase]={first:rows[0].t,last:rows.at(-1).t,raf:stats(gaps(rows.map(o=>o.t))),read:stats(rows.map(o=>o.read)),
    recorder:stats(gaps(out.frames.filter(t=>t>=rows[0].t&&t<=rows.at(-1).t))),midRaf:stats(gaps(center.map(o=>o.t))),midRecorder:stats(gaps(out.frames.filter(t=>t>=center[0]?.t&&t<=center.at(-1)?.t))),
    midSpeed:f(vel*1000),midReverse:back,midStops:flat}
 }
 assert.ok(out.phases.enter.raf&&out.phases.leave.raf)
 return out
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await init(p)
  const all=[]
  for(const [cdp,warm] of [[false,false],[false,true],[true,true]])for(const id of ['orison','qv']){
    const a=await measure(p,id,cdp,warm)
    all.push(a)
    const b=a.phases.enter
    console.log([id,cdp?'CDP':warm?'prepared':'cold','mount',a.mountMs,'p95,max',b.raf.p95,b.raf.max,'mid.max',b.midRaf?.max,'CDP',b.recorder?.max,b.midRecorder?.max,'exit',a.phases.leave.raf.max,'tasks',JSON.stringify(a.tasks)].join(' '))
    fs.writeFileSync(path.join(dir,tag+'.json'),JSON.stringify(all))
    await p.waitForTimeout(305)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
