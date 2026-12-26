'use strict'
// The shipped dashboard with loopback-free test telemetry. This does not record the host desktop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),{pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {chromiumPath}=require('./test-tour-media.cjs')
const arg=(name,value)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.split('=')[1]||value
const dir=path.resolve(__dirname,'../out/qa1226')
const w=+arg('w',1536),h=+arg('h',864),fps=+arg('fps',40),suffix=arg('rev','01').replace(/[^\w-]/g,'')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer')
const cases=[
 ['ironclad','drak','Drake Ironclad','DRAK_Ironclad','铁甲',2200],
 ['polaris','rsi','RSI Polaris','RSI_Polaris','北极星',576]
]
const snapshot=process.argv.includes('--stills')
const which=arg('ship','all')
const start=1380,stop=6400,duration=9560
const realtime=process.argv.includes('--realtime')
const sample=arg('ship','all')
const slug='tour-portal-'+(sample==='all'?'':sample+'-')+suffix
async function dashboard(browser,row){
 const [ship,maker,name,className,zh,cargoScu]=row
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error'&&/tour|security policy/i.test(e.text()))errors.push(e.text().slice(0,120))})
 const base='https://sl-aperture.test/'
 await page.route('**/*',r=>{
  const url=r.request().url()
  if(!url.startsWith(base))return r.abort()
  const rel=decodeURIComponent(new URL(url).pathname).slice(1),file=path.resolve(src,rel)
  if(!file.startsWith(src+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404})
  return r.fulfill({path:file})
 })
 await page.addInitScript(()=>{
  window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,report(){},manualControl:()=>{throw Error('manualControl requested')}}
  window.displaySettings={listen:cb=>window.pref=cb}
 })
 await page.goto(base+'index.html?boot=0&lang=zh&shift=off')
 const mounted=await page.evaluate(row=>{
  const [ship,makerKey,name,className,nameZh,cargoScu]=row
  const sample={source:'live',flags:{hasVehicle:true,landed:true,onFoot:false},ship:{className,makerKey,name,nameEn:name.split(' ').slice(1).join(' '),nameZh,cargoScu},
   context:{role:'CREW',op:'COMBAT',seatName:'Captain',turret:false,motion:'SEATED',game:'IN_GAME',menuOpen:false,
    gear:'DEPLOYED',door:'CLOSED',doorLock:'LOCKED',landedKnown:true,power:{main:true,engine:true,shield:true,weapon:true}},
   flight:{speedMps:0,heading:247,radarAltitude:0,altitude:0,masterMode:'NAV'},resources:{h2:83,qf:67},defense:{hull:93,shield:91,faces:[100,82,84,98]},quantum:{state:'IDLE'},
   location:{map:{system:'stanton',body:'Crusader',place:'Orison'}},telemetry:{serverFps:26,ping:42},weapons:{}}
  control({visible:true,steady:false,displayPrefs:{desktopPage:'auto',captainTour:false,tourEnabled:false,commandTour:false}})
  link({kind:'connected'})
  let seq=0
  const send=()=>tm({...sample,frameSeq:String(++seq),timestamp:Date.now()})
  send();window.send=setInterval(send,68);window.testPayload=sample;window.testFeed=send
  return typeof CommandTour==='object'
 },row)
 if(!mounted)for(const f of ['command-tour-fleet','command-tour-spec','command-tour-lines','command-tour'])
  await page.addScriptTag({url:base+'v5/'+f+'.js'})
 await page.locator('.sl-command-plot').first().waitFor({timeout:6000})
 await page.waitForTimeout(2000)
 return {page,errors}
}
async function scene(browser,row,ff){
 const [ship,maker]=row
 const {page,errors}=await dashboard(browser,row)
 if(realtime){
  const perf=await page.evaluate(async ({ship,maker,stop,start})=>{
   const dock=document.querySelector('.sl-command-plot')
   CommandTour.stop('seat')
   const delay=t=>new Promise(r=>setTimeout(r,t))
   await delay(start)
   const begin=performance.now(),rows=[],cues=[],roll=[]
   let resolve,closing,prev=0
   const end=new Promise(r=>resolve=r)
   const started=CommandTour.play({ship,maker,role:'captain',device:'desktop',dock,
    onCue:q=>cues.push([q.id,performance.now()-begin]),onEnd:r=>resolve([r,performance.now()-begin])})
   if(!started)throw Error('Tour already running')
   const tick=now=>{
    const s=CommandTour.state()
    if(!s.active)return
    if(prev&&s.phase==='opening'||prev&&s.phase==='closing')roll.push(now-prev)
    if(rows.at(-1)?.[0]!==s.phase)rows.push([s.phase,now-begin,s.elapsedMs])
    prev=now;requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
   setTimeout(()=>{closing=performance.now()-begin;CommandTour.stop('dismissed')},stop-start)
   const [reason,finish]=await end
   const sorted=roll.sort((a,b)=>a-b)
   return {reason,finish,closing,rows,cues,frames:roll.length,p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1)}
  },{ship,maker,stop,start})
  console.log('actual',ship,JSON.stringify(perf))
  fs.writeFileSync(path.join(dir,'tour-portal-'+ship+'-realtime-'+suffix+'.json'),JSON.stringify(perf,null,2))
  assert.deepEqual(perf.rows.map(x=>x[0]),['opening','playing','closing'])
  assert.ok(perf.cues[0][1]>= (maker==='drak'?1880:1680)-3)
  assert.equal(perf.reason,'dismissed')
  assert.deepEqual(errors,[])
  await page.close();return
 }
 const spec=await page.evaluate(async ({ship,maker,start,stop})=>{

  CommandTour.stop('seat')
  const dock=document.querySelector('.sl-command-plot')
  const r=dock.getBoundingClientRect()
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  await document.fonts.ready
  const origin=performance.now(),native=window.requestAnimationFrame.bind(window)
  const side=document.createElement('canvas')
  side.width=232;side.height=130
  const ctx=side.getContext('2d',{willReadFrequently:true})
  const curve=[]
  window.profile=curve
  let now=origin+start,fn=null
  const queue=f=>{
   if(/Tour transition/.test(String(f))){fn=f;return -1}
   return native(f)
  }
  const cues=[]
  window.run=n=>{
   now=origin+n
   if(n>=start&&!window.begun){
    window.begun=true
    Object.defineProperty(performance,'now',{value:()=>now,configurable:true})
    window.requestAnimationFrame=queue
    if(!CommandTour.play({ship,maker,role:'captain',device:'desktop',dock,onCue:q=>cues.push(q.id)}))throw Error('Tour did not start')
   }
   if(n>=stop&&!window.closedTour){window.closedTour=true;CommandTour.stop('dismissed')}
   const cb=fn
   if(cb){fn=null;cb(now)}
   const {phase}=CommandTour.state(),portal=document.querySelector('.sl-tour-portal')
   if(portal&&['opening','closing'].includes(phase)){
    ctx.clearRect(0,0,side.width,side.height);ctx.drawImage(portal,0,0,side.width,side.height)
    const px=ctx.getImageData(0,0,side.width,side.height).data
    let peak=0,total=0,l=232,r=-1,t=130,b=-1
    for(let k=3;k<px.length;k+=4){
     const a=px[k]
     peak=Math.max(peak,a);total+=a
     if(a>12){
      const row=Math.floor((k>>2)/232),col=(k>>2)%232
      l=Math.min(l,col);r=Math.max(r,col);t=Math.min(t,row);b=Math.max(b,row)
     }
    }
    curve.push({n,phase,mean:+(total/(232*130*255)).toFixed(5),peak,w:Math.max(0,r-l+1),h:Math.max(0,b-t+1)})
   }
   return {...CommandTour.state(),cues:[...cues]}
  }
  return {x:r.x,y:r.y,width:r.width,height:r.height,ship}
 },{ship,maker,start,stop})
 console.log('dock',JSON.stringify(spec))
 assert.ok(spec.width>0&&spec.height>0)
 const seen=new Set(),legend=[0,1380,1580,1730,1900,2120,2320,2550,2800,3620,6430,6790,7090,7410,7650,7840,7920,8260,9300]
 for(const ms of snapshot?legend:Array.from({length:Math.ceil(fps*duration/1000)},(_,i)=>i*1000/fps)){
  const s=await page.evaluate(t=>run(t),ms)
  if(s.phase)seen.add(s.phase)
  if(s.phase==='opening')assert.equal(s.cues.length,0)
  if(s.phase==='playing')assert.equal(s.cues[0],'welcome.captain')
  if(ms>8250)assert.equal(s.active,false)
  const buf=await page.screenshot(snapshot?{type:'png'}:{type:'jpeg',quality:95})
  if(snapshot)fs.writeFileSync(path.join(dir,'tour-portal-'+ship+'-'+suffix+'-'+ms+'.png'),buf)
  else if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
 }
 const samples=await page.evaluate(()=>profile)
 if(!snapshot){
  const first=samples[0],last=samples.at(-1)
  const maxDelta=Math.max(...samples.slice(1).map((r,i)=>Math.abs(r.mean-samples[i].mean)))
  assert.ok(first.mean<.0005&&last.mean<.0005&&maxDelta<.1)
  console.log('frames',samples.length,'first,last',first.mean,last.mean,'max Δ coverage',maxDelta)
  fs.writeFileSync(path.join(dir,'tour-portal-'+ship+'-alpha-'+suffix+'.json'),JSON.stringify(samples))
 }
 console.log(ship,[...seen].join(' '),errors)
 assert.deepEqual([...seen],['opening','playing','closing'])
 assert.deepEqual(errors,[])
 await page.close()
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 const dest=path.join(dir,slug+'.mp4')
 const ff=!snapshot&&!realtime&&spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const closed=ff&&once(ff,'close')
 try{for(const row of cases.filter(k=>sample==='all'||sample===k[0]))await scene(browser,row,ff)}
 finally{
  if(ff)ff.stdin.end()
  await browser.close()
  if(ff)assert.equal((await closed)[0],0)
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={dashboard,dir,chromiumPath,cases}
