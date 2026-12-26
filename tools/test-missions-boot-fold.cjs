'use strict'
// Folded and unfolded windows use the production launch and disembark events.
// Local Chromium only. No live account, host permissions, game, audio or device.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const rev=process.argv[2]||'r1',mode=process.argv[3]||'pose',form=process.argv[4]||'phone'
const folder='mission-boot-fold-'+rev
process.env.SL_QA_CAPTURE=path.resolve('out/qa1226',folder)
const {launch,out,fixture,panelSrc}=require('./test-replay-platform.cjs')
const {install,issues}=require('./test-idle.cjs'),record=require('./record-display.cjs')
const catalog=require(path.join(panelSrc,'telemetry/ship-catalog.cjs')).map(r=>({...r,makerKey:r.code,nameEn:r.name,className:r.code.toUpperCase()+'_'+r.name.replace(/[^a-zA-Z0-9]+/g,'_')}))
const {shipProfile}=require(path.join(panelSrc,'telemetry/ship-profile.cjs'))
const {walkingArea}=require(path.join(panelSrc,'telemetry/flight-model.cjs'))._internals
const extras=require(path.join(panelSrc,'renderer/v5/flight-roster.js')).filter(s=>!catalog.some(o=>o.code===s.code&&o.name===s.name)).map(s=>({...s,makerKey:s.code,nameEn:s.name,nameZh:s.zh,className:s.classes?.[0]||s.code.toUpperCase()+'_'+s.name.replace(/[^a-zA-Z0-9]+/g,'_')}))
const units=['Polaris','Ironclad Assault','Idris-M','600i','890 Jump','Railen','Guardian MX','C1 Spirit','Syulen'].map(n=>catalog.find(a=>a.name===n)).filter(Boolean)
const brand=Object.values(catalog.reduce((acc,o)=>{if(!acc[o.code]||acc[o.code].name.length<o.name.length)acc[o.code]=o;return acc},{}))
const sizes=[[902,800],[800,902],[999,426],[426,999]]
const tests=[]
function walk(room){
 const m=fixture()
 m.flags={hasVehicle:false,onFoot:true}
 m.context={game:'IN_GAME',motion:'ON_FOOT',op:'',role:''}
 m.ship=null;m.flight=null;m.defense={}
 m.location={map:{system:'stanton',body:'Crusader',place:'Orison',zh:'奥里森',level:'city'},hierarchy:['Orison',room],walkingArea:walkingArea({hierarchy:[{displayName:room}]})}
 return m
}
function person(id,job,ms=3770){
 const m=fixture();m.bootMs=ms;m.bootAt=Date.now()
 const ship={className:id,name:id.replaceAll('_',' ')}
 m.ship={...ship,...shipProfile(ship)}
 if(job==='gunner'){
  Object.assign(m.context,{role:'GUNNER',op:'TURRET',turret:true,seatName:'Manned Turret'})
  m.weapons={available:true,list:[{name:'CF-447 Rhino',powered:true,ready:true,ammo:48},{name:'CF-447 Rhino',powered:true,ready:true,ammo:48}]}
 }
 if(job==='engineer')Object.assign(m.context,{role:'CREW',seatName:'Engineering Station',specialist:'engineer'})
 if(job==='captain')Object.assign(m.context,{role:'CREW',seatName:'Captain Chair',specialist:'captain'})
 if(job==='torpedo')Object.assign(m.context,{role:'CREW',seatName:'Torpedo Station',specialist:'torpedo'})
 return m
}
async function pose(env){
 const {page,name}=env
 const probe=async(ships,key,originBoot)=>{
  const batch=await page.evaluate(({ships,key,originBoot})=>{
   const before=window.latitudePrefs,rows=[]
   const cfg=key==='long'?{mode:'custom',nickname:'星纬',lines:['欢迎登舰，{昵称}。所有系统已经连接。当前席位是{席位}。'.repeat(4)]}:{mode:'seat',nickname:'星纬'}
   window.latitudePrefs={...before,greeting:cfg,originBoot}
   const find=s=>document.querySelector('.ship-boot '+s)
   try{
    for(const s of ships){
     const bad=[],rects={}
     ShipBoot.launch(s,performance.now(),4500,31,key==='long'?'engineer':key)
     for(const a of document.querySelector('.ship-boot').getAnimations({subtree:true})){a.pause();a.currentTime=1670}
     const root=document.querySelector('.ship-boot')
     const names=['.sl-crew-banner','.sl-aboard','.boot-logo','.boot-brand','.boot-name','.boot-source','.boot-rails','.boot-footer']
     for(const id of names){
      const el=find(id);if(!el||el.hidden||!el.offsetWidth||!el.offsetHeight)continue
      const range=document.createRange();range.selectNodeContents(el)
      const txt=el.textContent&&id!=='.sl-crew-banner'&&id!=='.boot-rails'
      let r=txt?range.getBoundingClientRect():el.getBoundingClientRect()
      if(id==='.boot-logo'&&root.dataset.mx==='true'){
       // The split animated glyph is clipped to the central 34% of its square file.
       r=new DOMRect(r.x,r.y+r.height*.33,r.width,r.height*.34)
      }
      if(!r.width||!r.height)continue
      const k=id.slice(1)
      if(r.x<-.8||r.y<-.8||r.right>innerWidth+.8||r.bottom>innerHeight+.8)bad.push('overflow '+k)
      for(const [p,[l,t,rgt,btm]] of Object.entries(rects)){
       if(Math.min(r.right,rgt)-Math.max(r.left,l)>1.1&&Math.min(r.bottom,btm)-Math.max(r.top,t)>1.1)bad.push(k+' touches '+p)
      }
      rects[k]=[r.left,r.top,r.right,r.bottom].map(Math.round)
     }
     if(!rects['sl-aboard']||(!(key==='pilot')&&!rects['sl-crew-banner']))bad.push('no greeting')
     if(root.dataset.maker!==s.code)bad.push('wrong manufacturer')
     const release=root.dataset.release,wake=root.dataset.wake,mx=root.dataset.mx==='true'
     if(s.code==='rsi'&&(release!=='classic'||wake!=='carry'))bad.push('rsi-classic')
     if(s.code==='aegs'&&wake!=='board')bad.push('board')
     if(s.code==='mrai'&&(wake!=='panels'||mx!==/guardian[ _-]*mx/i.test(s.name)))bad.push('mirai')
     if(s.code==='drak'&&(wake!=='panels'||root.dataset.tube!=='on'))bad.push('tube')
     if(s.code==='orig'&&(wake!=='carry'||release!==(originBoot==='carry'?'standard':'classic')))bad.push('origin')
     if(s.code==='crus'&&(root.dataset.crusGunner==='true')!==(key==='gunner'))bad.push('plaque')
     if(s.code==='crus'&&key==='gunner'){
      if(wake!=='passage'||!find('.sl-corridor')||!find('.sl-plate-logo'))bad.push('Crusader passage')
      for(const item of [getComputedStyle(find('.sl-crew-banner'))]){
       if(item.backgroundColor!=='rgb(24, 59, 92)'||!item.clipPath.startsWith('polygon('))bad.push('Crusader bevel')
      }
     }
     rows.push({ship:s.name,maker:s.code,role:key,release,wake,mx,bad,rects,spread:getComputedStyle(root).getPropertyValue("--sl-spread")==="1"})
     haltBoot()
    }
   }finally{window.latitudePrefs=before;haltBoot()}
   return rows
  },{ships,key,originBoot})
  for(const q of batch)tests.push({name,...page.viewportSize(),...q})
 }
 // Freeze only the idle-loop invalidation for static poses. Live films use the untouched telemetry path.
 await page.evaluate(()=>{window.haltBoot=ShipBoot.stop;ShipBoot.update=()=>{};ShipBoot.stop=()=>{};return document.fonts.ready})
 await page.evaluate(()=>Promise.all(Object.keys(Cockpit.brands).map(k=>Cockpit.logo(k)).filter(Boolean).map(src=>{const image=new Image();image.src=src;return image.decode()})))
 await page.evaluate(()=>document.querySelector('.departure').style.display='none')
 for(const [width,height] of (mode==='restored'?[...sizes,[1366,768],[1920,1080],[1080,1920],[320,568],[3440,1440],[926,428]]:mode==='matrix'?[...sizes,[640,800],[624,480],[1024,1024],[1366,768],[390,844]]:sizes)){
  await page.setViewportSize({width,height});await env.sample(62)
  if(mode==='restored'){
   const subset=(process.env.SL_EXTRA_ROSTER==='1'?extras:catalog).filter(s=>['rsi','aegs','orig','drak','mrai','crus'].includes(s.code))
   for(const key of ['pilot','gunner','captain','engineer','torpedo','long']){
    await probe(subset,key)
    await probe(subset.filter(s=>s.code==='orig'),key,'carry')
   }
  }else if(mode==='matrix')for(const key of ['pilot','gunner','captain','engineer','torpedo','long'])await probe([...brand,...units],key)
  else {
   await probe(units,'torpedo')
   const picks=mode==='all'?[...brand]:units
   for(const ship of picks){
    if((width===426||height===426)&&!['rsi','drak','orig'].includes(ship.code))continue
    const job=mode==='all'?'pilot':ship.code==='rsi'?'torpedo':ship.code==='orig'?'engineer':ship.code==='mrai'?'pilot':'gunner'
    await page.evaluate(async({s,job})=>{
     ShipBoot.launch(s,performance.now(),4500,31,job)
     const b=document.querySelector('.ship-boot')
     for(const a of b.getAnimations({subtree:true})){a.pause();a.currentTime=1600}
     await b.querySelector('.boot-logo').decode().catch(()=>{})
    },{s:ship,job})
    await env.sample(48)
    await page.screenshot({path:path.join(out,name+'-'+width+'-'+ship.className+'.png')})
    await page.evaluate(()=>haltBoot())
   }
  }
 }
}

async function live(env){
 const {page,host,name,sample}=env
 let seq=0
 if(host)host.send('status',{kind:'connected',paired:true})
 else await page.evaluate(()=>link({kind:'connected',paired:true}))
 const feed=async(m,duration)=>{
  const start=Date.now()
  do{
   m.timestamp=Date.now();m.frameSeq=++seq
   if(host)host.frame(m)
   else await page.evaluate(e=>tm(e),m)
   await sample(70)
  }while(Date.now()-start<duration)
 }
 const verified=async(sel)=>page.locator(sel+':visible').count()
 const watch=async()=>{
  await page.evaluate(modeRotate=>{
   const q=s=>document.querySelector(s)
   const b=q('.ship-boot'),job=q('.sl-crew-banner'),g=q('.sl-aboard'),leave=q('.seat-transfer')
   const hidden=e=>!e||e.hidden||!e.offsetHeight||getComputedStyle(e).visibility==='hidden'||parseFloat(getComputedStyle(e).opacity)<.1
   const box=(el,ink=false)=>{
    if(hidden(el))return null
    const t=document.createRange();t.selectNodeContents(el)
    let r=ink?t.getBoundingClientRect():el.getBoundingClientRect()
    if(el.nodeName==='IMG'&&el.naturalWidth){
     const aspect=el.naturalWidth/el.naturalHeight,w=Math.min(r.width,r.height*aspect),h=w/aspect
     r=new DOMRect(r.x+(r.width-w)/2,r.y+(r.height-h)/2,w,h)
    }
    return [r.left,r.top,r.right,r.bottom].map(Math.round)
   }
   const overlap=(p,k)=>!!p&&!!k&&Math.min(p[2],k[2])-Math.max(p[0],k[0])>1.5&&Math.min(p[3],k[3])-Math.max(p[1],k[1])>1.5
   window.bootSample={frames:[],start:performance.now(),done:false,bad:[]}
   const r=window.bootSample
   function probe(){
    if(r.done)return
    const frame={t:Math.round(performance.now()-r.start)}
    if(!hidden(b)){
     frame.maker=b.dataset.maker;frame.wake=b.dataset.wake;frame.spread=getComputedStyle(b).getPropertyValue('--sl-spread')==='1'
     frame.role=job.hidden?'pilot':job.textContent;frame.hello=g.hidden?'':g.textContent
     frame.flap=b.querySelector('.sl-flaps')?.dataset.size
     frame.release=b.dataset.release
     frame.mx=b.dataset.mx==='true'
     const crt=q('.sl-crt:not([hidden])')
     if(crt){const glass=getComputedStyle(crt);frame.crt=+glass.zIndex>+getComputedStyle(b).zIndex&&+glass.zIndex<8&&glass.pointerEvents==='none'}
     frame.tear=!!b.querySelector('.sl-tear')
    }
    const a=box(q('.sl-carry img')),c=box(q('.sl-carry .sl-name-flight,.sl-carry span'),true)
    if(a||c){
     const j=hidden(b)?null:box(job)
     frame.mark=a;frame.title=c;frame.job=j;frame.view=[innerWidth,innerHeight]
     if(modeRotate&&[a,c].some(r=>r&&(r[0]<-2||r[1]<-2||r[2]>innerWidth+2||r[3]>innerHeight+2)))r.bad.push([frame.t,'outside',frame.view,a,c])
     if(overlap(a,j)||overlap(j,c))r.bad.push([frame.t,'seat'])
     if(overlap(a,c))r.bad.push([frame.t,'ship',a,c])
    }
    if(!hidden(leave)){
     const plate=leave.querySelector('.transfer-band')
     const mk=box(leave.querySelector('.transfer-shaft img')),msg=box(leave.querySelector('strong'),true)
     frame.exit=leave.dataset.maker;frame.text=leave.querySelector('strong').textContent
     if(!hidden(plate)&&(overlap(mk,msg)||[mk,msg,box(plate)].some(d=>d&&(d[0]<0||d[1]<0||d[2]>innerWidth||d[3]>innerHeight))))r.bad.push([frame.t,'exit'])
    }
    r.frames.push(frame);requestAnimationFrame(probe)
   }
   requestAnimationFrame(probe)
  },mode==='rotate')
 }
 const walkAway=async(tag,keep)=>{
  const interior=walk('Hangar 02'),lobby=walk('Hangar Lobby')
  await feed(interior,1160)
  if(await verified('.seat-transfer'))throw Error('Reported disembark while still inside')
  if(keep)await page.screenshot({path:path.join(out,tag+'-inside.png')})
  await feed(lobby,1090)
  if(keep)await page.screenshot({path:path.join(out,tag+'-exit.png')})
  await feed(lobby,1160)
  if(await verified('.seat-transfer'))throw Error('Reported disembark past expected end')
 }
 const shoot=async(width,height,id,job,leave,keep,ms=3770)=>{
  await page.setViewportSize({width,height})
  const ship=id.toLowerCase().split('_')[0],tag=name+'-'+width+'-'+id+'-'+job
  await watch()
  const m=person(id,job,ms)
  await feed(m,1370)
  if(keep)await page.screenshot({path:path.join(out,tag+'-boot.png')})
  // The desktop can retain a confirmed previous specialist while a ship
  // changes. Account for that gate *before* timing the actual animation.
  await feed(m,mode==='live-factory'?ms+350:ms-550)
  if(keep)await page.screenshot({path:path.join(out,tag+'-seat.png')})
  if(leave)await walkAway(tag,keep)
  const result=await page.evaluate(()=>{window.bootSample.done=true;return window.bootSample})
  const {frames,bad}=result
  if(!frames.some(a=>a.maker===ship))bad.push('no launch')
  if(mode==='live-factory'){
   if(!frames.some(a=>a.hello?.includes('星纬')))bad.push('welcome')
   const actual=frames.filter(a=>a.maker===ship)
   if(!actual.length||actual.at(-1).t-actual[0].t>ms+300)bad.push('duration')
   if(ship==='aegs'&&!frames.some(a=>a.flap==='3'))bad.push('capital board')
   if(ship==='drak'&&!frames.some(a=>a.crt&&a.tear))bad.push('topmost CRT')
   if(ship==='mrai'&&id.endsWith('MX')&&!frames.some(a=>a.mx))bad.push('MX glass')
   if(ship==='orig'&&!frames.some(a=>a.mark))bad.push('Origin badge')
   if(ship==='crus'&&!frames.some(a=>a.wake==='passage'))bad.push('Crusader passage')
  }
  if(leave&&!frames.some(a=>a.exit===ship&&a.text==='已离舰'))bad.push('no disembark')
  if(await verified('.sl-carry')||await verified('.ship-boot'))bad.push('no return')
  fs.writeFileSync(path.join(out,tag+'-trajectory.json'),JSON.stringify(frames))
  tests.push({name,width,height,id,job,leave,bad,launch:frames.filter(a=>a.maker).length,travel:frames.filter(a=>a.mark).length,exit:frames.filter(a=>a.exit).length})
  console.log(tag,tests.at(-1).launch,tests.at(-1).travel,tests.at(-1).exit,'suspect',bad.length)
 }



 if(mode==='live-factory'){
  for(const [ship,role,width,height] of [
   ['AEGS_Idris_M','captain',902,800],['AEGS_Idris_P','gunner',800,902],['AEGS_Javelin','torpedo',1366,768],
   ['MRAI_Guardian_MX','gunner',999,426],['MRAI_Guardian','pilot',426,999],['DRAK_Ironclad_Assault','engineer',800,902],
   ['ORIG_600i','engineer',390,844],['ORIG_890Jump','captain',902,800],['ORIG_400i','gunner',926,428],
   ['CRUS_Spirit_C1','gunner',800,902]
  ])await shoot(width,height,ship,role,false,true,3100)
  return
 }
 if(mode==='step'){
  const {spawn}=require('node:child_process'),{once}=require('node:events')
  const cdp=await page.context().newCDPSession(page)
  const fps=50,dt=1000/fps,ship='DRAK_Ironclad_Assault',w=902,h=800
  await page.setViewportSize({width:w,height:h})
  const first=person(ship,'pilot',3400);first.bootAt-=40000
  await feed(first,1750)
  await page.evaluate(()=>document.fonts.ready)
  await page.clock.pauseAt(new Date(2026,11,26,16,44,22))
  // The clock jump can age the last telemetry beyond the normal timeout.
  // Restore the underlying verified seat before sampling the launch itself.
  for(let i=0;i<14;i++){
   first.timestamp=Date.now();first.frameSeq=++seq;host.frame(first)
   await page.clock.runFor(80);await sample(40)
  }
  const real=person(ship,'pilot',3400)
  await page.evaluate(async m=>{
   await new Promise((done,fail)=>{const img=new Image();img.onload=done;img.onerror=fail;img.src=Cockpit.logo('drak')})
   const ticks=new WeakMap(),body=document.querySelector('.ship-boot')
   const motion=Element.prototype.animate
   const base=performance.now()
   Element.prototype.animate=function(...args){
    const a=motion.apply(this,args)
    a.pause();a.currentTime=0;ticks.set(a,performance.now()-base);return a
   }
   window.foldDrakeAt=n=>{
    if(!n)ShipBoot.launch(m.ship,performance.now(),3400,m.bootAt,'pilot')
    for(const a of document.getAnimations()){
     if(!ticks.has(a)){const initial=n-(a.currentTime||0);a.pause();ticks.set(a,initial)}
     if(a.playState!=='idle')a.currentTime=Math.max(0,Math.min(n-ticks.get(a),a.effect.getComputedTiming().endTime))
    }
    const nodes=body.querySelector('.boot-rails')
    return {n,boot:!body.hidden,ms:performance.now()-base,clip:getComputedStyle(nodes).clipPath,crt:!!document.querySelector('.sl-crt:not([hidden])'),dashboard:!!document.querySelector('.cockpit[data-maker=drak]:not([hidden])')}
   }
  },real)
  const file=path.join(out,folder+'-'+name+'-drake-step.mp4')
  const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const exit=once(ff,'exit')
  try{
   for(let n=0;n<4540;n+=dt){
    if(n%80===0){
     real.timestamp=real.bootAt+n;real.frameSeq=++seq
     host.frame(real)
    }
    if(n)await page.clock.runFor(dt)
    const state=await page.evaluate(n=>foldDrakeAt(n),n)
    tests.push(state)
    const img=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,optimizeForSpeed:true})
    const buf=Buffer.from(img.data,'base64')
    if([0,160,360,620,1300,2300,2960,3180,3440,4110].includes(n))fs.writeFileSync(path.join(out,'drake-'+n+'.jpg'),buf)
    if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
   }
  }finally{ff.stdin.end();assert.equal((await exit)[0],0)}
  const stop=tests.find(x=>!x.boot)
  console.log('Offline frames',tests.length,'end',stop?.n,'dashboard',tests.at(-1).dashboard)
  assert.ok(stop?.n>=3380&&stop?.n<=3560&&tests.at(-1).dashboard&&tests.at(-1).crt)
  await cdp.detach()
  return
 }
 if(['trace','drake','norec','perfcap','skip','danger','tracegpu'].includes(mode)){
  const cdp=await page.context().newCDPSession(page)
  const width=+process.env.FOLD_W||902,height=+process.env.FOLD_H||800
  await page.setViewportSize({width,height})
  const id=process.env.SL_COLD_SHIP||'DRAK_Ironclad_Assault'
  const shipName=id.toLowerCase().split('_')[0]
  await cdp.send('Performance.enable')
  if(mode==='trace')await cdp.send('Profiler.enable')
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(r=>[r.name,r.value]))
  if(mode==='drake'&&process.env.SL_BOOT_HOT==='1'){
   const settled=person(id,'pilot',3400)
   settled.bootAt-=40000;await feed(settled,1650)
  }
  for(const phase of (mode==='drake'?['live']:['tracegpu'].includes(mode)?['cold']:['cold','warm'])){
   await feed(walk('Hangar Lobby'),phase==='cold'?1150:2230)
   let report
   const shot=async()=>{
    await feed(walk('Hangar Lobby'),420)
    const before=await metrics()
    if(mode==='trace')await cdp.send('Profiler.start')
    if(mode==='tracegpu'){
     const events=[]
     cdp.on('Tracing.dataCollected',e=>events.push(...e.value))
     cdp.once('Tracing.tracingComplete',()=>fs.writeFileSync(path.join(out,'diagnostics.json'),JSON.stringify(events.filter(e=>e.ph==='M'||e.name==='drake-start'||e.dur>3500))))
     await cdp.send('Tracing.start',{categories:'devtools.timeline,v8,blink,loading,blink.user_timing,renderer.scheduler,disabled-by-default-devtools.timeline,cc,gpu,disabled-by-default-devtools.timeline.frame',transferMode:'ReportEvents'})
    }
    await page.evaluate(()=>performance.mark('drake-start'))
    await page.evaluate(()=>{
     const q=document.querySelector('.ship-boot')
     const r=window.perfBoot={start:performance.now(),events:[],raf:[],long:[],over:false}
     const ops=new MutationObserver(()=>{
      r.events.push([Math.round(performance.now()-r.start),q.hidden?'hidden':q.dataset.maker])
     })
     ops.observe(q,{attributes:true,attributeFilter:['hidden']})
     let obs
     if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
      obs=new PerformanceObserver(list=>{
       for(const l of list.getEntries())r.long.push({t:Math.round(l.startTime-r.start),ms:Math.round(l.duration),block:Math.round(l.blockingDuration),style:Math.round(l.startTime+l.duration-l.styleAndLayoutStart),script:l.scripts.map(s=>[s.sourceURL?.split('/').pop(),s.sourceFunctionName,s.invoker,Math.round(s.duration),Math.round(s.forcedStyleAndLayoutDuration)])})
      })
      obs.observe({type:'long-animation-frame'})
     }
     function read(t){
      r.raf.push(Math.round((t-r.start)*100)/100)
      if(!r.over)requestAnimationFrame(read)
      else{ops.disconnect();obs?.disconnect()}
     }
     requestAnimationFrame(read)
    })
    const m=person(id,'pilot',3400)
    if(mode==='danger'){
      await feed(m,700)
      m.defense={hull:8};await feed(m,235)
      assert.equal(await verified('.ship-boot'),0)
      assert.equal(await verified('.cockpit[data-maker='+shipName+']'),1)
      m.defense={hull:99};await feed(m,635)
      assert.equal(await verified('.ship-boot'),0)
    }else if(mode==='skip'){
      await feed(m,700)
      await page.locator('.ship-boot').click()
      await feed(m,700)
      assert.equal(await verified('.ship-boot'),0)
      assert.equal(await verified('.cockpit[data-maker='+shipName+']'),1)
    }else await feed(m,4540)
    report=await page.evaluate(()=>{window.perfBoot.over=true;return window.perfBoot})
    const after=await metrics()
    if(mode==='tracegpu'){
      const ss=await page.evaluate(()=>{
       const out=new Map()
       for(const n of document.querySelectorAll('.cockpit,.cockpit *')){
        if(!n.offsetWidth||!n.offsetHeight)continue
        for(const pseudo of ['','::after','::before']){
         const s=getComputedStyle(n,pseudo||null)
         if(pseudo&&s.content==='none')continue
         for(const prop of ['backgroundImage','maskImage','filter','backdropFilter']){
          if(s[prop]==='none')continue
          if(!out.has(s[prop]))out.set(s[prop],[])
          out.get(s[prop]).push([n.className?.baseVal||n.className,pseudo,n.offsetWidth,n.offsetHeight,prop])
         }
        }
       }
       return [...out.entries()]
      })
      fs.writeFileSync(path.join(out,'surfaces.json'),JSON.stringify(ss))
    }
    report.duration=(after.Timestamp-before.Timestamp)*1000
    report.cpu={}
    for(const k of ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount']){
      report.cpu[k]=Math.round((after[k]-before[k])*(k.endsWith('Count')?1:1000))
    }
    const a=report.raf.slice(1).map((val,i)=>[report.raf[i],Math.round((val-report.raf[i])*10)/10]),dt=a.map(row=>row[1]).sort((i,j)=>i-j)
    report.timing={frames:dt.length,p50:dt[dt.length>>1],p95:dt[Math.floor(.95*dt.length)],max:dt.at(-1),over50:a.filter(d=>d[1]>50.5)}
    if(mode==='tracegpu')await cdp.send('Tracing.end')
    if(mode==='trace'){
     const {profile:p}=await cdp.send('Profiler.stop')
     fs.writeFileSync(path.join(out,name+'-'+phase+'.cpuprofile'),JSON.stringify(p))
    }
    tests.push({name,id,phase,...report})
    console.log(name,mode,phase,JSON.stringify(report.timing),JSON.stringify(report.cpu),JSON.stringify(report.events))
    if(mode==='drake')fs.writeFileSync(path.join(out,name+'-'+width+'-'+id+'-pilot-trajectory.json'),JSON.stringify(report.raf.map(t=>({t,maker:report.events.filter(row=>row[0]<=t&&row[1]===shipName).length&&t<(report.events.find(row=>row[1]==='hidden')?.[0]??Infinity)?shipName:''}))))
   }
   if(mode==='drake'||mode==='perfcap')await record(page,folder+'-'+name+'-'+(mode==='drake'?'drake':phase),shot)
   else await shot()
  }
  if(mode==='tracegpu')await sample(1150)
  await cdp.detach()
  return
 }
 if(mode==='rotate'){
  for(const [job,start,middle,end] of [
   ['pilot',3,0,3],['pilot',1,2,1],['torpedo',3,1,0],['gunner',2,0,1],['engineer',0,3,0]
  ]){
   const viewport=async n=>{const [width,height]=sizes[n];await page.setViewportSize({width,height});await sample(40)}
   await viewport(start);await feed(walk('Hangar Lobby'),530)
   await watch()
   const id=job==='engineer'?'ORIG_600i':'RSI_Polaris'
   const m=person(id,job,3910)
   await feed(m,910);await viewport(middle);await feed(m,500)
   const middleView=await page.evaluate(()=>{const b=document.querySelector('.ship-boot');return [!b.hidden,getComputedStyle(b).getPropertyValue('--sl-spread')==='1']})
   await Promise.all([feed(m,2240),(async()=>{
    await page.waitForFunction(()=>!!document.querySelector('.sl-carry img'),null,{polling:'raf',timeout:2700})
    await sample(135);await viewport(end)
   })()])
   await feed(m,1020)
   const {frames,bad}=await page.evaluate(()=>{window.bootSample.done=true;return window.bootSample})
   fs.writeFileSync(path.join(out,name+'-rotate-'+job+'-'+start+'.json'),JSON.stringify(frames))
   if(!middleView[0]||middleView[1]!==[0,1].includes(middle))bad.push(['rotation CSS',middleView])
   if(!frames.some(d=>d.mark)||await verified('.sl-carry')||await verified('.ship-boot'))bad.push('carry not cleaned')
   if(!await page.evaluate(()=>{
    const root=document.querySelector('.sl-crew-console:not([hidden]),.sl-fire:not([hidden])')||document.querySelector('.cockpit:not([hidden])')
    const label=root?.querySelector('[data-seat-ship], #phone-ship')
    return !!label?.textContent&&getComputedStyle(label).visibility==='visible'
   }))bad.push('missing destination')
   tests.push({name,job,start,middle,end,middleView,bad,frames:frames.length})
   console.log(name,job,start,middle,end,'issues',bad.length)
  }
  return
 }
 const set=mode==='multi'?[sizes[0]]:mode==='sweep'?[sizes[0],sizes[1],sizes[2],sizes[3]]:mode==='wide'?[sizes[0]]:mode==='tall'?[sizes[1]]:sizes.slice(0,2)
 for(const [w,h] of set){
  await page.setViewportSize({width:w,height:h});await feed(walk('Hangar Lobby'),1150)
  const sequence=async()=>{
   await feed(walk('Hangar Lobby'),420)
   if(mode==='multi'){
    for(const [id,role] of [['DRAK_Ironclad_Assault','pilot'],['ORIG_600i','engineer'],['AEGS_Idris_M','captain'],['GAMA_Railen','gunner'],['RSI_Polaris','torpedo']])await shoot(w,h,id,role,false,true,3400)
    await walkAway('multi',true)
   }else if(mode==='sweep'){
    for(const [id,role] of [['DRAK_Ironclad_Assault','pilot'],['ORIG_600i','engineer'],['AEGS_Idris_M','captain'],['GAMA_Railen','gunner'],['RSI_Polaris','torpedo'],['RSI_Polaris','pilot'],['CRUS_C1_Spirit','pilot']])await shoot(w,h,id,role,role==='torpedo',false,2800)
   }else await shoot(w,h,'RSI_Polaris','gunner',true,true)
  }
  if(['clip','multi','wide','tall'].includes(mode))await record(page,folder+'-'+name+'-'+(mode==='multi'?mode:w),sequence)
  else await sequence()
 }
}

;(async()=>{
 const b=await launch()
 try{
  for(const phone of form==='both'?[true,false]:[form==='phone']){
   const env=await install(b,phone,{onConnect:mode==='step'?async(p,connect)=>{await p.clock.install({time:new Date(2026,11,26,16,44)});await connect()}:undefined,prefs:{boot:-1,greeting:{mode:'seat',nickname:'星纬'}}})
   try{
    env.page.on('requestfailed',r=>{if(!/ABORTED/.test(r.failure()?.errorText))console.error(r.failure()?.errorText,new URL(r.url()).pathname)})
    await env.sample(390)
    if(['matrix','pose','all','restored'].includes(mode))await pose(env)
    else await live(env)
   }finally{await env.page.close();env.host?.stop()}
  }
  const bad=tests.filter(t=>t.bad?.length)
  console.log('Samples',tests.length,'Errors',bad.length,JSON.stringify(bad.slice(0,1)),issues)
  assert.equal(issues.length,0)
  if(rev!=='before')assert.equal(bad.length,0)
 }finally{
  fs.writeFileSync(path.join(out,mode+'-'+form+'.json'),JSON.stringify({tests,issues}))
  await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
