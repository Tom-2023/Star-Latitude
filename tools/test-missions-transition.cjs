'use strict'
// Offline, real players on the desktop renderer. No real session or pilot data.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {spawnSync}=require('node:child_process')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {fixture}=require('./test-replay-platform.cjs')
const app=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer')
const out=path.resolve(__dirname,'../out/qa1226')
const record=process.argv.includes('--record')
const prepare=process.argv.includes('--prepare')
const tail=process.argv.includes('--tail')
const outputName=process.env.SL_MISSION_TRANSITION_TAKE||('mission-transit-'+(tail?'end-':'')+(prepare?'r3':'r2'))
fs.mkdirSync(out,{recursive:true})
async function capture(p){
 const cd=await p.context().newCDPSession(p),frames=[]
 cd.on('Page.screencastFrame',e=>{
  cd.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
  if(e.data)frames.push({at:e.metadata.timestamp,buf:Buffer.from(e.data,'base64')})
 })
 const startTime=Date.now()/1000
 await cd.send('Page.startScreencast',{format:'jpeg',quality:91,maxWidth:1536,maxHeight:864,everyNthFrame:1})
 return async()=>{
   const stopTime=Date.now()/1000
   await cd.send('Page.stopScreencast')
   assert.ok(frames[0]?.at&&frames.length>30)
   const first=Math.min(frames[0].at,startTime),last=Math.max(stopTime,frames.at(-1).at)
   assert.ok(last-first<90,'Clock mismatch in captured timeline')
   const take=[],drops=[],gaps=[]
   let i=0
   for(let t=first;t<last;t+=1/30){
    while(i+1<frames.length&&(frames[i].at+frames[i+1].at)/2<t)i++
    take.push(frames[i].buf)
   }
   for(let j=1;j<frames.length;j++){
     const dt=Math.round((frames[j].at-frames[j-1].at)*1000)
     drops.push(dt)
     if(dt>=65)gaps.push([(frames[j-1].at-first).toFixed(3),dt])
   }
   console.log('Capture gaps over 65ms at [s,ms]',gaps.slice(0,15))
   drops.sort((a,b)=>a-b)
   const dest=path.join(out,outputName+'.mp4')
   const result=spawnSync(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',dest],{input:Buffer.concat(take),windowsHide:true,timeout:90000})
   if(result.error)throw result.error
   assert.equal(result.status,0,result.stderr?.toString().slice(0,850))
   console.log('Take',dest,frames.length,'input frames',take.length,'output frames, peak/ms',drops.at(-1),'95th/ms',drops[Math.floor(drops.length*.95)])
 }
}
async function init(p){
 const model=fixture()
 model.location={map:{system:'stanton',body:'Crusader',place:'Orison'}}
 await p.addInitScript(()=>{
   window.act=[];window.tasks=[]
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.tasks.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch{}
   window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,report(){},manualControl:(...a)=>act.push(a)}
   window.displaySettings={listen:cb=>window.pref=cb}
 })
 await p.goto(pathToFileURL(path.join(app,'index.html')).href+'?boot=0&lang=zh&shift=off')
 await p.evaluate(m=>{
   let seq=0
   window.model=m
   control({visible:true,steady:false,displayPrefs:{desktopPage:'cruise',pilotTour:false,captainTour:false}})
   link({kind:'connected'})
   const send=()=>tm({...window.model,frameSeq:String(++seq),timestamp:Date.now()})
   send();window.timer=setInterval(send,61)
   window.ready=()=>{const x=window.SLMissionTransit?.dock(null);return x&&{w:x.w,h:x.h,who:x.el.className}}
   window.player=()=>window.SLMissionFilm?.current||window.StrikeBrief?.current
   window.openM=(id,dock=document.querySelector('#phone-map'),extra={})=>{
     const api=id==='qv'?StrikeBrief:SLMissionFilm
     const ret=api.mount(document.body,{id,dock,back:()=>{window.backAt=performance.now();window.countBack++;window.connectedAtBack=ret.root.isConnected},...extra})
     window.currentApi=api
     return ret
   }
   window.countBack=0
   window.sampleCanvas=()=>{
     const cv=document.createElement('canvas');cv.width=96;cv.height=54
     const ctx=cv.getContext('2d',{willReadFrequently:true})
     ctx.drawImage(player().root.querySelector('canvas'),0,0,96,54)
     return cv.toDataURL()
   }
   window.sample=()=>{
     const item=window.player()
     if(!item)return null
     const s=getComputedStyle(item.root),m=new DOMMatrixReadOnly(s.transform==='none'?undefined:s.transform)
     return {phase:item.root.dataset.flight,at:item.time,width:m.a,height:m.d,opacity:Number(s.opacity),root:item.root.tagName}
   }
 },model)
 await p.waitForFunction(()=>!!window.ready())
 await p.waitForTimeout(750)
 console.log('origin',await p.evaluate(()=>ready()))
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7000)
  await init(p)
  const fg=(text)=>p.evaluate(()=>sample()).then(x=>{console.log(text,x);return x})
  const play=()=>p.waitForFunction(()=>sample()?.phase==='play')
  const empty=()=>p.waitForFunction(()=>!player()&&!document.querySelector('.sl-mission-film,.sb-cinema'))
  const shift=async id=>{
    const count=await p.evaluate(()=>countBack)
    const expected=await p.evaluate(({id,tail})=>{
      const d=id==='qv'?StrikeBrief.duration:SLMissionFilm.info(id).duration*1000
      const start=tail?d-2160:0
      const first=openM(id,undefined,{initial:start})
      if(id==='qv'&&start)first.jump(start)
      if(!first||first!==openM(id)||document.querySelectorAll('.sl-mission-film,.sb-cinema').length!==1)throw Error('duplicate')
      return start
    },{id,tail})
    await p.waitForTimeout(376)
    const middle=await fg(id+' enters')
    assert.equal(middle.phase,'enter')
    assert.equal(middle.at,expected)
    assert.ok(middle.width<1&&Math.abs(middle.width-middle.height)<.00001)
    await play()
    if(tail){
      await p.waitForFunction(()=>sample()?.phase==='hold')
      const time=Date.now()
      const still=await p.evaluate(()=>{
        window.endData=sampleCanvas()
        return [sample().at===player().duration,player().root.querySelector('.sb-captions')?.style.opacity||'1']
      })
      assert.deepEqual(still,[true,'1'])
      await p.waitForTimeout(650)
      assert.equal(await p.evaluate(()=>sample()?.phase==='hold'&&window.endData===sampleCanvas()),true)
      await p.waitForFunction(()=>sample()?.phase==='leave')
      const hold=Date.now()-time
      assert.ok(hold>880&&hold<1360,'unexpected hold '+hold)
      console.log(id,'end hold ms',hold)
    }else{
      await p.waitForTimeout(record?2530:245)
      assert.ok(await p.evaluate(()=>sample().at>100))
      await p.evaluate(()=>player().root.querySelector('[data-cmd="close"]').click())
    }
    await p.waitForTimeout(304)
    assert.equal((await fg(id+' leaving')).phase,'leave')
    assert.equal(await p.evaluate(()=>countBack),count)
    await empty()
    assert.deepEqual(await p.evaluate(()=>[countBack,connectedAtBack,!!ready()]),[count+1,false,true])
  }
  if(record)await p.screenshot({path:path.join(out,outputName+'-map.png')})
  if(prepare)await p.evaluate(()=>SLMissionFilm.prepare('orison'))
  const origin=await p.evaluate(()=>performance.now())
  const stop=record?await capture(p):null
  await p.waitForTimeout(record?1030:10)
  await shift('orison')
  if(record){
   await p.waitForTimeout(800)
   await p.evaluate(()=>{window.model.location={map:{system:'nyx',body:'Nyx',place:'QV Extraction Station'}}})
   await p.waitForTimeout(1660)
  }
  await shift('qv')
  if(stop){
    await p.waitForTimeout(1030)
    console.log('Long tasks',await p.evaluate(start=>window.tasks.filter(x=>x[0]>start).map(([x,d])=>[Math.round(x-start),d]),origin))
    await stop()
  }
  // Escape before the dock has opened. The return should run backwards from
  // the current transform, without a detour through a full-screen frame.
  for(const id of ['orison','qv']){
   assert.ok(await p.evaluate(id=>!!openM(id,document.createElement('div')),id))
   await p.waitForTimeout(305)
   const before=await p.evaluate(()=>sample())
   await p.evaluate(()=>player().root.querySelector('[data-cmd="close"]').click())
   await p.waitForTimeout(86)
   const after=await p.evaluate(()=>sample())
   if(after)assert.ok(after.width<=before.width+.06&&after.at===0,'Early return must reverse')
   await empty()
  }
  // Emergency removal during each phase suppresses the stale return callback.
  for(const id of ['orison','qv','nyx','onyx','hathor']){
    for(const moment of id==='orison'||id==='qv'?['enter','play','hold','leave']:['hold']){
      const count=await p.evaluate(()=>countBack)
      assert.ok(await p.evaluate(id=>!!openM(id,null),id))
      if(moment==='enter')await p.waitForTimeout(97)
      else await play()
      if(moment==='hold'){
        await p.evaluate(()=>player().jump(player().duration-45))
        await p.waitForFunction(()=>sample()?.phase==='hold')
      }
      if(moment==='leave')await p.evaluate(()=>player().root.querySelector('[data-cmd="close"]').click())
      assert.deepEqual(await p.evaluate(()=>{
        currentApi.clear()
        return [!!player(),document.querySelectorAll('.sl-mission-film,.sb-cinema').length,countBack]
      }),[false,0,count])
      await p.waitForTimeout(65)
      assert.equal(await p.evaluate(()=>countBack),count)
    }
  }
  for(const id of ['qv','orison']){
    const count=await p.evaluate(()=>countBack)
    assert.ok(await p.evaluate(id=>!!openM(id,null),id))
    await play()
    await p.evaluate(()=>player().jump(player().duration-80))
    await empty()
    assert.deepEqual(await p.evaluate(()=>[countBack,connectedAtBack,!!ready()]),[count+1,false,true])
  }
  await p.evaluate(()=>FieldAtlas.open('tsg'))
  await p.locator('.sl-field .sf-plate').click()
  await play()
  assert.equal(await p.evaluate(()=>player().root.tagName),'DIALOG')
  assert.equal(await p.evaluate(()=>document.querySelector('.sf-viewport').classList.contains('sf-show-landmark')),false)
  await p.locator('dialog.sb-cinema [data-cmd="close"]').click()
  await empty()
  assert.deepEqual(await p.evaluate(()=>[document.querySelector('.sl-field').open,document.activeElement.classList.contains('sf-plate')]),[true,true])
  await p.evaluate(()=>{FieldAtlas.close();clearInterval(window.timer)})
  assert.deepEqual(await p.evaluate(()=>act),[])
  assert.deepEqual(errors,[])
  console.log('PASS live panel, duplicate, detached dock, entry lock, interrupted reverse, normal end and every emergency phase. No game connection.')
 }finally{await browser.close()}
}
module.exports={init,capture}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
