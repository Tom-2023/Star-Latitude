'use strict'
// Offline rendering of the published panel and a genuine MobileHost connection.
// Only simulated grammar signals and telemetry. No microphone or external I/O.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=process.env.SL_QA_CAPTURE||path.resolve('out/qa1226/eason-hud-050/preview')
process.env.SL_QA_CAPTURE=out
const {launch,panelSrc}=require('./test-replay-platform.cjs')
const {device,active}=require('./test-voice-input.cjs')
const {MobileHost}=require(path.join(panelSrc,'mobile-host.cjs'))
const {shipProfile}=require(path.join(panelSrc,'telemetry/ship-profile.cjs'))
const record=require('./record-display.cjs')
const film=process.argv.includes('--film'),audit=[],errors=[]
const sel='#sl-voice-receipt'
const ships={rsi:'RSI_Polaris',drak:'DRAK_Ironclad_Assault',orig:'ORIG_600i',crus:'CRUS_Star_Runner',gama:'GAMA_Railen',mrai:'MRAI_Guardian_MX'}
function assign(m,k){
 const v={className:ships[k]||k.toUpperCase()+'_Test',name:ships[k]?.replaceAll('_',' ')||k}
 m.ship={...v,...shipProfile(v),makerKey:k}
}
async function check(page,name,phase,save=true){
 if(phase==='hidden')return page.locator(sel).waitFor({state:'hidden',timeout:1900})
 await page.locator(sel+'[data-signal="'+phase+'"]:visible').waitFor({timeout:3000})
 const shape=await page.locator(sel).evaluate(t=>{
  const r=el=>el.getBoundingClientRect(),b=r(t),s=getComputedStyle(t)
  const collision=[]
  const targets=['#phone-speed','#phone-altitude','#phone-heading','#phone-qvalue','#phone-qswitch','#phone-strip button','.control-pad button','#phone-menu','#phone-mode','.map-head button']
  for(const a of document.querySelectorAll(targets.join(','))){
   const q=r(a)
   if(q.width&&q.height&&Math.min(q.right,b.right)-Math.max(q.left,b.left)>2&&Math.min(q.bottom,b.bottom)-Math.max(q.top,b.top)>2)collision.push(a.id||a.className||a.textContent.slice(0,12))
  }
  return {maker:t.dataset.maker,signal:t.dataset.signal,dock:t.dataset.dock,visible:t.innerText,area:[innerWidth,innerHeight,b.left,b.top,b.width,b.height],
   inside:b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1,overflow:t.scrollWidth-t.clientWidth,
   collision,taps:s.pointerEvents,steady:t.dataset.still,svg:t.querySelectorAll('svg').length}
 })
 audit.push({name,...shape})
 if(save)await page.screenshot({path:path.join(out,name+'.png')})
 assert.equal(shape.taps,'none');assert.equal(shape.svg,1)
 return shape
}
async function connect(browser,phone,d){
 const p=await browser.newPage({viewport:phone?{width:800,height:365}:{width:1440,height:810},hasTouch:phone,deviceScaleFactor:phone?1.5:1})
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!/^(file:|data:|blob:|http:\/\/127\.0\.0\.1:)/.test(r.url()))errors.push(r.url().split('?')[0])})
 p.setDefaultTimeout(6200)
 let timer,host,n=0
 const latest=()=>({...d.model,frameSeq:String(++n),timestamp:Date.now()})
 if(phone){
  host=new MobileHost({permitted:()=>true,voiceWake:valid=>d.service.wake('phone',valid),press:async()=>{throw Error('unexpected manual action')},
   state:()=>({unit:'phone',voice:d.service.visible(),kind:'connected',demo:false,tour:false,displayPrefs:{boot:0,language:'zh',phonePage:'auto'}})})
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  timer=setInterval(()=>host.frame(latest()),100)
  await p.goto(host.invite().url)
  await p.waitForSelector('#link.ready',{state:'attached',timeout:9300})
 }else{
  await p.addInitScript(()=>{window.monitor={onHardware(){},onControl:cb=>window.testControl=cb,onTelemetry:cb=>window.testFrame=cb,onVoice:cb=>window.testVoice=cb,onTelemetryStatus:cb=>window.testLink=cb,report(){}}
   window.displaySettings={listen:cb=>window.testPrefs=cb}})
  await p.goto(pathToFileURL(path.join(panelSrc,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
  await p.evaluate(([m,state])=>{testControl({visible:true,steady:false,displayPrefs:{desktopPage:'auto',pilotTour:false}});testLink({kind:'connected'});testFrame(m);testVoice(state)},[latest(),d.service.visible()])
  timer=setInterval(()=>p.evaluate(m=>window.testFrame(m),latest()).catch(()=>{}),115)
 }
 await p.waitForSelector('.cockpit:visible')
 return {p,signal:s=>phone?host.send('voice-input-status',s):p.evaluate(v=>window.testVoice(v),s).catch(()=>{}),
  close:async()=>{clearInterval(timer);await p.close();host?.stop()}}
}
async function matrix(p){
 const makers=await p.evaluate(()=>['default',...Object.keys(Cockpit.brands)])
 assert.equal(makers.length,20)
 const list=await p.evaluate((keys)=>{
  const target=document.querySelector('#sl-voice-receipt')
  const sheet=document.createElement('main');sheet.id='receiver-qa'
  Object.assign(sheet.style,{position:'fixed',inset:'0',display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gridTemplateRows:'repeat(5,1fr)',padding:'16px',background:'#071018',gap:'10px',zIndex:3900})
  document.body.append(sheet)
  for(const k of keys){
   const frame=document.createElement('section')
   const caption=document.createElement('div')
   const name=Cockpit.brands[k]
   caption.textContent=name?name[1]+'   /   '+name[2]:'通用   /   DEFAULT'
   caption.style.cssText='font:600 17px B,Microsoft YaHei UI,sans-serif;letter-spacing:.03em;color:#afc9d3'
   const clone=target.cloneNode(true)
   clone.dataset.maker=k;clone.dataset.still='true';clone.style.cssText='inset:auto;position:relative;font-size:24px;animation:none'
   clone.querySelector('.ear-stamp').innerHTML=SLVoice.mark(k)
   clone.querySelector('.ear-meter>i').style.transform='scaleX(.83)';clone.querySelector('small').textContent='5 s'
   frame.style.cssText='display:grid;align-content:center;justify-items:center;gap:15px;background:#0c1a25;border-radius:10px'
   frame.append(caption,clone);sheet.append(frame)
  }
  return keys.map((k,i)=>{const el=sheet.children[i].lastElementChild;return {key:k,accent:getComputedStyle(el).getPropertyValue('--accent'),shell:el.querySelector('.ear-shell').getAttribute('d'),width:el.offsetWidth}})
 },makers)
 assert.equal(new Set(list.map(e=>e.shell)).size,20)
 assert.ok(list.every(e=>e.accent))
 fs.writeFileSync(path.join(out,'marks.json'),JSON.stringify(list,null,2))
 await p.screenshot({path:path.join(out,'Eason-20.png')})
 await p.evaluate(()=>document.querySelector('#receiver-qa').remove())
 return makers
}
async function run(){
 const browser=await launch(),panels=[]
 const d=device({frame:state=>panels.forEach(x=>x.signal(state))})
 try{
  await d.service.run('apply',{...active})
  await d.indicate('ready');assert.equal(d.service.summary().phase,'standby')
  for(const phone of [false,true])panels.push(await connect(browser,phone,d))
  const [desk,phone]=panels.map(a=>a.p)
  const wait=ms=>desk.waitForTimeout(ms)
  const views=async(name,s,save)=>Promise.all(panels.map(({p},i)=>check(p,(i?'phone-':'desk-')+name,s,save)))
  const switchTo=async k=>{assign(d.model,k);d.advance(900)
   if(d.service.summary().phase==='starting')await d.indicate('ready')
   assert.equal(d.service.summary().phase,'standby')
   await Promise.all(panels.map(({p})=>p.waitForFunction(key=>document.body.dataset.maker===key,k)));await wait(film?650:140)}
  await wait(1430);await views('silent','hidden')
  for(const value of [{enabled:false,phase:'off'},{enabled:true,phase:'testing'},{enabled:true,continuous:true,phase:'starting',source:''}]){
   for(const c of panels)await c.signal(value)
   await wait(90);await views('no-receipt','hidden')
  }
  for(const c of panels)await c.signal(d.service.visible())
  await wait(210)
  for(const c of panels){
   await c.p.locator('[data-key=ctrl]:visible,.native-keys:visible').first().click()
   await c.p.locator('.control-pad [data-close]:visible').waitFor({state:'visible'})
   assert.equal(await c.p.locator('[data-voice-wake]').count(),0,'No panel wake control')
   assert.equal(await c.p.getByRole('button',{name:/唤醒伊森|wake eason/i}).count(),0)
  }
  await wait(400);await d.indicate('伊森');await wait(375);await views('panel-control','listening')
  await d.indicate('取消');d.advance(2200);await views('hidden','hidden')
  for(const c of panels)await c.p.locator('.control-pad [data-close]:visible').click()
  await wait(385)
  await d.indicate('伊森');await wait(355);await views('wake','listening')
  await d.indicate('reject');await wait(260);await views('repeat','retry')
  d.advance(6001);await wait(320);await views('timeout','reject');d.advance(2100);await views('none','hidden')
  await d.indicate('伊森');await wait(340)
  await desk.setViewportSize({width:1600,height:1040})
  const keys=await matrix(desk)
  await d.indicate('取消');d.advance(2020);await views('none','hidden')
  if(!process.argv.includes('--fast')){
   for(const [w,h] of [[800,365],[926,428],[902,800],[800,902],[426,999],[999,426],[360,740],[568,320],[384,852],[768,1024],[1366,768],[1920,1080],[1080,1920]]){
    const client=w>=1060?desk:phone
    await client.setViewportSize({width:w,height:h})
    await switchTo(w%2?'crus':h%2?'drak':'rsi')
    await d.indicate('伊森');await wait(305)
    await check(client,'ratio-'+w+'-'+h,'listening')
    await d.indicate('reject');await wait(80)
    await check(client,'reject-'+w+'-'+h,'retry',false)
    await d.indicate('取消');d.advance(2200);await wait(170)
   }
   await phone.setViewportSize({width:926,height:428})
   await phone.emulateMedia({reducedMotion:'reduce'})
   await d.indicate('伊森');await wait(200)
   const still=await check(phone,'motion-off','listening')
   assert.equal(still.steady,'true')
   await d.indicate('取消');d.advance(2100);await wait(185)
   await phone.emulateMedia({reducedMotion:'no-preference'})
  }
  await phone.setViewportSize({width:926,height:428})
  await desk.setViewportSize({width:1440,height:810})
  async function sequence(){
   for(const [i,k] of ['drak','orig','rsi','gama'].entries()){
    d.model.context.gear='RETRACTED'
    await switchTo(k)
    await d.indicate('伊森');await wait(film?1420:310);await views(k,'listening')
    if(i===1){
     await d.indicate('reject');await wait(film?850:140)
     d.advance(6100);await wait(film?950:150);await views(k+'-timeout','reject')
    }else{
     await d.indicate('放下起落架');await wait(film?530:140);await views(k+'-sent','sent',i===0)
     d.model.context.gear='DEPLOYED';d.advance(450);await wait(film?940:300);await views(k+'-confirmed','ok',i===0)
    }
    d.advance(2200);await views('end','hidden')
   }
  }
  if(film){
   // Capture both real renderers over the same synthetic command flow.
   let begin,complete,abort
   const armed=new Promise(fn=>begin=fn)
   const signal=new Promise((fn,fail)=>{complete=fn;abort=fail})
   const deskFilm=record(desk,'Eason-panel',async()=>{begin();await signal})
   await armed
   try{await record(phone,'Eason-phone',async()=>{try{await sequence();complete()}catch(e){abort(e);throw e}})}finally{await deskFilm}
  }
  else await sequence()
  await desk.evaluate(()=>{document.documentElement.lang='en';window.testVoice({enabled:true,phase:'listening',until:Date.now()+2220})})
  await wait(320);const es=await check(desk,'english-clock','listening')
  assert.match(es.visible,/Eason/);assert.match(es.visible,/2 s/)
  await desk.evaluate(()=>{window.testVoice({enabled:true,phase:'listening',until:Date.now()+1000,reason:'confidence'})})
  await wait(205)
  assert.match(await desk.locator(sel).innerText(),/Try again/)
  await wait(1050)
  await desk.locator(sel).waitFor({state:'hidden'})
  await desk.evaluate(()=>window.testVoice(null))
  assert.equal(keys.length,20)
  assert.ok(d.logs.length===3)
  const bad=audit.filter(x=>!x.inside||x.overflow>1||x.collision.length)
  console.log('tested',audit.length,'bad',bad.length,'errors',errors.length)
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[])
 }finally{
  fs.writeFileSync(path.join(out,'hud.json'),JSON.stringify({audit,errors},null,2))
  d.service.close();for(const p of panels)await p.close();await browser.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
