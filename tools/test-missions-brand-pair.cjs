'use strict'
// Two independently served, unmodified release trees. Only loopback traffic is permitted.
// No launched game, real device, or desktop process. Independent first connection per seat.
const path=require('node:path'),fs=require('node:fs'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const folder=process.env.SL_MISSIONS_OUT||'out/qa1226/mission-brand-050'
process.env.SL_QA_CAPTURE=path.resolve(folder)
const {launch,out,fixture}=require('./test-replay-platform.cjs')
const src='Instruments/runtime/resources/app/src'
const roots=[process.env.SL_ORIGINAL_411,process.env.SL_STAGE||'out/Star-Latitude-0.5.0-rc1'].map(p=>path.resolve(p,src))
roots.push(path.resolve('MERIDIAN-1.2/app/src'),path.resolve('MERIDIAN-1.2/app/src'))
const restoring=process.env.SL_RESTORE==='1'
const which=process.argv[2]||'proof',pick=process.argv[3]||'all'
const ships=[['orig','ORIG_600i','engineer',4750],['crus','CRUS_Spirit_C1','gunner',4500],['rsi','RSI_Polaris','captain',4500],['aegs','AEGS_Idris_M','captain',6700],['gama','GAMA_Railen','gunner',4500]]
if(restoring)ships.push(['mrai','MRAI_Guardian_MX','gunner',4580],['drak','DRAK_Ironclad_Assault','engineer',4500])
const dimensions=which==='match'?[390,844]:which==='square'?[902,800]:[926,428]
const digest=b=>createHash('sha256').update(b).digest('hex')
const check=x=>digest(x.toString('utf8').replaceAll('\r\n','\n'))
for(const file of ['mobile-host.cjs','renderer/mobile.html','renderer/v5/cockpit.js','renderer/v5/mobile-player.js','renderer/v5/ship-boot.js']){
 const ref=execFileSync('git',['-c','safe.directory='+process.cwd().replaceAll('\\','/'),'show','v0.4.11:MERIDIAN-1.2/app/src/'+file])
 assert.equal(check(fs.readFileSync(path.join(roots[0],file))),check(ref),'Tag mismatch '+file)
}
const save=(name,obj)=>fs.writeFileSync(path.join(out,name),JSON.stringify(obj,null,1))
function init(){
 const t=new WeakMap(),q=s=>document.querySelector(s)
 const b=q('.ship-boot'),motion=Element.prototype.animate
 window.qaStart=null
 const watch=new MutationObserver(()=>{
  if(!b.hidden&&window.qaStart==null){window.qaStart=performance.now();watch.disconnect()}
 })
 watch.observe(b,{attributes:true,attributeFilter:['hidden']})
 Element.prototype.animate=function(...args){
  const a=motion.apply(this,args)
  a.pause();a.currentTime=0;t.set(a,performance.now());return a
 }
 window.qaCheck=()=>{
  const now=performance.now()
  for(const a of document.getAnimations()){
   const target=a.effect?.target
   if(!t.has(a)){
    let launch=(target===b||b.contains(target))&&now-window.qaStart<70
    a.pause();t.set(a,launch?window.qaStart:now)
   }
   if(a.playState!=='idle')a.currentTime=Math.max(0,Math.min(now-t.get(a),a.effect.getComputedTiming().endTime))
  }
  const rect=e=>{if(e&&e.offsetHeight){const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}return null}
  const icon=q('.boot-logo'),carrier=q('.sl-carry img'),role=q('.sl-crew-banner')
  const crt=q(".sl-crt:not([hidden])"),z=e=>e?Number(getComputedStyle(e).zIndex):-1
  return {crusGunner:b.dataset.crusGunner==='true',release:b.dataset.release,mx:b.dataset.mx==="true",slat:q(".sl-flaps")?.dataset.size,tear:!!q(".sl-tear"),crt:!!crt&&z(crt)>z(b)&&z(crt)<8&&getComputedStyle(crt).pointerEvents==="none"&&!!crt.querySelector("canvas")?.width,crtIndex:z(crt),rise:b.dataset.tube,n:now-window.qaStart,alive:!b.hidden,maker:b.dataset.maker,wake:b.dataset.wake,gatac:b.dataset.gatac,duration:b.dataset.duration,tail:b.dataset.tail,logo:icon?.src?.split('/').pop(),good:!!icon?.naturalWidth,box:rect(icon),ribs:rect(q('.sl-ribs')),title:q('.boot-name')?.textContent,role:role.hidden?'pilot':role.textContent,hello:q('.sl-aboard').textContent,transfer:!!q('.sl-carry'),banner:rect(carrier),passage:!!q('.sl-corridor'),glass:!!b.querySelector('canvas'),cabinet:!!q('.sl-fire:not([hidden]),.sl-crew-console:not([hidden])'),panel:!!q('.cockpit:not([hidden])')}
 }
}
function mock(ship,job,duration,root){
 const profile=require(path.join(root,'telemetry/ship-profile.cjs')).shipProfile
 const m=fixture()
 m.bootAt=new Date(2026,11,26,16,44,17).getTime()
 const raw={className:ship,name:ship.replaceAll('_',' ')}
 m.ship={...raw,...profile(raw)}
 m.bootMs=duration
 if(job==='gunner'){
  Object.assign(m.context,{role:'GUNNER',op:'TURRET',turret:true,seatName:'Manned Turret'})
  m.weapons={available:true,list:[{name:'CF-447 Rhino',preset:true,powered:true,ready:true,ammo:48},{name:'CF-447 Rhino',preset:true,powered:true,ready:true,ammo:48}]}
 }
 if(job==='engineer')Object.assign(m.context,{role:'CREW',seatName:'Engineering Station',specialist:'engineer'})
 if(job==='captain')Object.assign(m.context,{role:'CREW',seatName:'Captain Chair',specialist:'captain'})
 return m
}
async function run(browser,tuple,job,version){
 const root=roots[version],{MobileHost}=require(path.join(root,'mobile-host.cjs'))
 const [maker,id,special,ms]=tuple
 const [width,height]=dimensions,fps=25,dt=1000/fps
 const capture=which==='movie'||which==='match',name=[maker,job,['411','050','fixed','carry'][version],width].join('-')
 const errors=[],profile={boot:-1,language:'zh',theme:'orbit',glassTone:'mist',pixelShift:false,greeting:{mode:'seat',nickname:'星纬'},...(version===3?{originBoot:'carry'}:{})}
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,locale:'zh-CN'})
 const host=new MobileHost({permitted:()=>false,press:async()=>{errors.push('buttonpress');return 'DENIED'},state:()=>({unit:'phone',kind:'waiting_game',demo:false,tour:false,displayPrefs:profile})})
 let ff,close
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname==='127.0.0.1'||u.protocol==='blob:'||u.protocol==='data:')return route.continue();errors.push(u.origin);return route.abort()})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push([r.status(),new URL(r.url()).pathname])})
  const clock=n=>new Date(2026,11,26,16,44,n)
  await page.clock.install({time:clock(0)})
  await page.goto(host.invite().url)
  await page.waitForSelector('#link.ready',{state:'attached',timeout:18000})
  host.send('status',{kind:'connected',paired:true})
  await page.waitForTimeout(230)
  await page.evaluate(()=>document.fonts.ready)
  const cdp=await page.context().newCDPSession(page)
  await page.clock.pauseAt(clock(30))
  await page.evaluate(init)
  const m=mock(id,job,ms,root)
  let seq=0
  const send=n=>{m.timestamp=m.bootAt+n;m.frameSeq=++seq;host.frame(m)}
  for(let n=0;n<=1152;n+=16){
   if(n%80===0){send(n);await page.waitForTimeout(20)}
   await page.clock.runFor(16)
   if(await page.evaluate(()=>window.qaStart!=null))break
  }
  const start=await page.evaluate(()=>window.qaStart==null?null:performance.now()-window.qaStart)
  assert.ok(start!=null,'No first launch '+name)
  await page.evaluate(async()=>{const icon=document.querySelector('.boot-logo');if(icon.src)await icon.decode();await document.fonts.ready})
  if(capture){
   ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','13','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',path.join(out,name+'.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
   close=once(ff,'exit')
  }
  const frames=[]
  for(let n=0;n<ms+580;n+=dt){
   if(n%120===0)send(n)
   if(n)await page.clock.runFor(dt)
   const state=await page.evaluate(()=>qaCheck())
   frames.push(state)
   const tags=Object.entries({logo:1000,read:1880,move:ms-(maker==='aegs'?1120:1390),end:ms+340}).filter(([k,T])=>Math.round(T/dt)*dt===n).map(([k])=>k)
   if(capture||tags.length){
    const img=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
    const buf=Buffer.from(img.data,'base64')
    if(capture&&!ff.stdin.write(buf))await once(ff.stdin,'drain')
    for(const tag of tags)fs.writeFileSync(path.join(out,name+'-'+tag+'.jpg'),buf)
   }
  }
  const h=frames[30],s={name,release:h.release,mx:h.mx,slat:frames.find(f=>f.slat)?.slat,tear:frames.some(f=>f.tear),crt:frames.filter(f=>f.alive&&f.crt).length,crtIndex:h.crtIndex,ribs:h.ribs,ms,job,maker:h.maker,start,wake:h.wake,hello:h.hello,role:h.role,logo:h.logo,logoHash:digest(fs.readFileSync(path.join(root,'renderer/logos',h.logo))),readBox:h.box,tail:h.tail,move:frames.filter(f=>f.transfer).length,passage:frames.filter(f=>f.passage).length,glass:frames.filter(f=>f.glass).length,overlayEnd:frames.find(f=>!f.alive)?.n,errors}
  if(ff){ff.stdin.end();assert.deepEqual(await close,[0,null]);ff=null}
  save(name+'.json',{s,frames})
  console.log(name,s.wake,'carry',s.move,'passage',s.passage,s.role,s.logo,'end',s.overlayEnd,JSON.stringify(errors))
  assert.ok(h.good&&h.maker===maker&&h.alive&&!frames.at(-1).alive,name+' unexpectedly inactive '+JSON.stringify(s))
  assert.deepEqual(errors,[])
  if(restoring&&version>=2){
   assert.equal(s.release,version===3||['gama','crus'].includes(maker)?'standard':'classic')
   assert.ok(s.hello.includes('星纬'))
   if(s.release==='classic')assert.ok(!s.ribs)
   if(maker==='rsi')assert.ok(!s.ribs&&s.move>20,JSON.stringify(s))
   if(maker==='crus')assert.equal(h.crusGunner,job==='gunner')
   if(maker==='aegs')assert.ok(s.slat==='3'&&s.move===0)
   if(maker==='mrai')assert.ok(s.mx&&s.move===0)
   if(maker==='drak')assert.ok(s.tear&&s.move===0&&s.crt>90,JSON.stringify(s))
   if(maker==='orig')assert.ok((version===3||s.move>=43)&&s.move>20,JSON.stringify(s))
  }
  return s
 }finally{
  if(ff&&!ff.stdin.writableEnded)ff.stdin.end()
  await page.close().catch(()=>{});host.stop()
 }
}
;(async()=>{
 const browser=await launch(),rows=[]
 try{
  for(const ship of ships){
   if(pick!=='all'&&!pick.split(',').includes(ship[0])||which==='match'&&ship[0]!=='orig')continue
   const jobs=which==='match'?[ship[2]]:['pilot',ship[2]]
   const batch=[]
   const versions=process.env.SL_CURRENT_ONLY==='1'?[2]:restoring?(ship[0]==='orig'?[0,1,2,3]:[0,1,2]):[0,1]
   for(const job of jobs){
    const seats=await Promise.all(versions.map(i=>run(browser,ship,job,i)))
    for(const v of seats)assert.equal(v.logoHash,seats[0].logoHash)
    batch.push(...seats)
   }
   rows.push(...batch)
   save('summary-'+which+'-'+pick+'.json',rows)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
