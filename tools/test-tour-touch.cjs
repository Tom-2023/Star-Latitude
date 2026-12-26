'use strict'
// Isolated handset controller coverage. Loopback only. No real control driver.
// All permissions, confirmations and vehicle samples belong to this fixture.
const {launch,fixture}=require('./test-replay-platform.cjs')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {shipProfile}=require('../MERIDIAN-1.2/app/src/telemetry/ship-profile.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out=path.resolve(__dirname,'../out/qa1226/tour-touch')
fs.mkdirSync(out,{recursive:true})
const scenarios=[
 ['redmi-land',820,360,3],['redmi-port',360,820,3],
 ['fold-land',902,800,2],['fold-port',800,902,2]
]
const actions=['dooropen','doorclose','lock','coupled']
const controls={
 dooropen:'#phone-strip [data-door-action="dooropen"]',
 doorclose:'#phone-strip [data-door-action="doorclose"]',
 lock:'#phone-strip [data-key="lock"]',coupled:'#phone-strip [data-key="coupled"]'
}
const report=[],errors=[],gallery=[]
const args=new Set(process.argv.slice(2))
function galleryLabels(){
 const rows=JSON.parse(fs.readFileSync(path.join(out,'../fold-gallery-zh/stats.json')))
 const D=require('../MERIDIAN-1.2/app/src/renderer/v5/ship-layouts.js')
 for(const r of rows){
  const [zh,name]=r.ship.split(' / '),ref=D.identify(name)
  if(ref?.zh!==zh||ref?.code!==r.key)gallery.push({file:r.file,wanted:ref?.zh,found:zh})
 }
 return {makers:new Set(rows.map(q=>q.maker)).size,records:rows.length,stale:gallery}
}
async function measure(page){
 return page.evaluate(sels=>{
  const boxes={}
  for(const [k,sel] of Object.entries(sels)){
   const n=document.querySelector(sel)
   if(!n)return {missing:sel}
   const {x,y,width:w,height:h}=n.getBoundingClientRect()
   const hit=(u,v)=>n.contains(document.elementFromPoint(x+u*w,y+v*h))
   let passed=0,core=0
   for(let i=0;i<11;i++)for(let j=0;j<11;j++)if(hit((i+.5)/11,(j+.5)/11)){
    passed++
    if(i>0&&i<10&&j>0&&j<10)core++
   }
   const scale=devicePixelRatio
   boxes[k]={x,y,w,h,px:[Math.round(w*scale),Math.round(h*scale)],hit:passed,core,
    onScreen:x>=-.5&&y>=-.5&&x+w<=innerWidth+.5&&y+h<=innerHeight+.5,
    ready:n.getAttribute('aria-disabled')==='false',text:n.innerText.replace(/\s+/g,' ').trim().slice(0,38),
    middle:[Math.round(x+w/2),Math.round(y+h/2)]}
  }
  const root=document.querySelector('#phone-dashboard')
  return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
   edition:document.documentElement.dataset.instruments,locale:document.documentElement.lang,
   page:root.dataset.page,maker:root.dataset.maker,boxes}
 },controls)
}
async function sample(browser,lang,edition,scale){
 const page=await browser.newPage({viewport:{width:scale===3?820:902,height:scale===3?360:800},deviceScaleFactor:scale,isMobile:true,hasTouch:true,locale:lang==='zh'?'zh-CN':'en-US'})
 const prefs={boot:0,language:lang,instruments:edition,phoneBriefings:false,phonePage:'auto',pixelShift:false}
 const m=fixture()
 const craft=cl=>{const seed={name:cl,className:cl};m.ship={...seed,...shipProfile(seed)}}
 craft('DRAK_Clipper')
 m.context.doorLock='UNLOCKED'
 m.flight.ifcs.canCouple=true
 let permitted=true,seq=0,clock=null
 const sent=[]
 const host=new MobileHost({permitted:()=>permitted,press:async k=>{sent.push(k);return 'OK'},
  state:()=>({unit:'phone',kind:'connected',demo:false,tour:false,displayPrefs:prefs})})
 const tick=()=>{
  m.timestamp=Date.now();m.frameSeq=++seq
  m.control={keys:actions,token:'9-50-'+m.timestamp}
  if(host.active)host.frame(m)
 }
 const wait=ms=>page.waitForTimeout(ms)
 page.setDefaultTimeout(4500)
 page.on('pageerror',e=>errors.push(String(e.message).split('#')[0].slice(0,128)))
 page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().split('#')[0].slice(0,150))})
 const ready=key=>page.waitForFunction(s=>{const n=document.querySelector(s);return n&&n.offsetHeight>0&&!n.disabled&&n.getAttribute('aria-disabled')==='false'&&n.getAttribute('aria-busy')!=='true'},controls[key])
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  clock=setInterval(tick,65)
  await page.goto(host.invite().url)
  await page.waitForSelector('#link.ready',{state:'attached',timeout:8200})
  host.send('status',{kind:'connected',paired:true})
  await page.locator('.cockpit:visible').first().waitFor()
  await wait(600)
  for(const [device,w,h,dpr] of scenarios){
   if(scale!==dpr)continue
   await page.setViewportSize({width:w,height:h})
   await wait(480)
   for(const mode of args.has('--quick')?['cruise']:['cruise','combat']){
    const identity=[device,lang,edition,mode].join('-')
    Object.assign(prefs,{phonePage:mode==='cruise'?'auto':'combat'})
    Object.assign(m.context,{door:'CLOSED',doorLock:'UNLOCKED'})
    m.flight.masterMode=mode==='cruise'?'NAV':'SCM'
    m.flight.ifcs.coupled=true
    host.send('display-prefs',prefs)
    tick()
    await wait(400)
    const start=sent.length
    const info=await measure(page)
    const record={identity,...info,received:[],checks:[],errors:[]}
    report.push(record)
    const bad=(yes,reason)=>{if(!yes)record.errors.push(reason)}
    const b=info.boxes
    bad(info.dpr===dpr&&Math.abs(info.width-w)<1&&Math.abs(info.height-h)<1,'viewport')
    bad(info.edition===edition&&info.locale.startsWith(lang),'style/locale')
    bad(info.page===(mode==='cruise'?'home':'combat'),'page '+info.page)
    if(!b){bad(false,'missing control');continue}
    for(const k of actions){
     bad(b[k].onScreen&&b[k].core===81&&b[k].hit>=106,k+' hit '+b[k].core+'/'+b[k].hit)
     bad(b[k].w>=24&&b[k].h>=24,k+' under 24 CSS px')
    }
    if(device.startsWith('fold'))bad(b.dooropen.y+b.dooropen.h<=b.doorclose.y+.5&&Math.abs(b.dooropen.x-b.doorclose.x)<1,'opening must be above closing')
    bad(b.dooropen.text.includes(lang==='zh'?'全开':'OPEN')&&b.doorclose.text.includes(lang==='zh'?'全关':'SHUT'),'action captions')
    await page.screenshot({path:path.join(out,identity+'.png'),scale:'css'})
    if(args.has('--probe'))continue
    const tryTap=async(k,change,denied=false)=>{
     const count=sent.length
     if(!denied)await ready(k)
     await page.touchscreen.tap(...b[k].middle)
     if(denied){
      await wait(160)
      assert.equal(sent.length,count,'must block '+k)
      record.checks.push('blocked '+k);return
     }
     for(let i=0;i<35&&sent.length<=count;i++)await wait(25)
     assert.deepEqual(sent.slice(count),[k],identity+' tap '+k)
     const button=page.locator(controls[k])
     assert.equal(await button.getAttribute('aria-busy'),'true',k+' pending')
     await wait(105)
     change()
     tick()
     await page.waitForFunction(s=>document.querySelector(s)?.getAttribute('aria-busy')==='false',controls[k])
     assert.equal(sent.length,count+1,k+' no duplicate command')
     record.checks.push('confirmed '+k)
    }
    try{
     await tryTap('dooropen',()=>m.context.door='OPENED')
     await tryTap('lock',null,true)
     await tryTap('doorclose',()=>m.context.door='CLOSED')
     await tryTap('lock',()=>m.context.doorLock='LOCKED')
     // The same-key hold is 950 ms. Wait it out so that the lock guard,
     // and not a duplicate-click guard, must reject this second open.
     await wait(1050)
     assert.equal(await page.locator(controls.dooropen).getAttribute('aria-disabled'),'true')
     await tryTap('dooropen',null,true)
     await tryTap('coupled',()=>m.flight.ifcs.coupled=false)
     await tryTap('lock',()=>m.context.doorLock='UNLOCKED')
     await tryTap('coupled',()=>m.flight.ifcs.coupled=true)
     if(args.has('--strict')){
      await wait(1020)
      permitted=false;tick()
      await page.waitForFunction(s=>document.querySelector(s)?.getAttribute('aria-disabled')==='true',controls.coupled)
      for(const k of actions)await tryTap(k,null,true)
      permitted=true;tick();await ready('dooropen')
     }
     record.received=sent.slice(start)
     assert.deepEqual(record.received,['dooropen','doorclose','lock','coupled','lock','coupled'])
    }catch(e){permitted=true;tick();record.received=sent.slice(start);bad(false,e.message.slice(0,165));console.log('tap failure',identity,e.message.slice(0,165))}
    console.log(identity,'door',b.dooropen.w.toFixed(1),b.dooropen.h.toFixed(1),record.received.join(' '),record.errors)
   }
  }
 }finally{
  clearInterval(clock);permitted=false;host.stop();await page.close()
 }
}
async function test(){
 const browser=await launch()
 try{
  for(const scale of [3,2])for(const lang of args.has('--quick')?['zh']:['zh','en'])for(const style of args.has('--quick')?['plus']:['plus','simple'])await sample(browser,lang,style,scale)
 }finally{
  await browser.close()
  const stats=galleryLabels()
  if(stats.makers!==19||stats.stale.length)errors.push('gallery labels differ')
  const bad=report.filter(q=>q.errors.length)
  const file=args.has('--quick')?'quick':args.has('--probe')?'probe':args.has('--strict')?'strict':'all'
  fs.writeFileSync(path.join(out,file+'.json'),JSON.stringify({report,errors,gallery:stats},null,2))
  console.log('layouts',report.length,'issues',bad.length,errors,'gallery',stats)
 }
 assert.equal(report.length,args.has('--quick')?4:32)
 assert.deepEqual(errors,[])
 assert.deepEqual(report.filter(r=>r.errors.length).map(r=>[r.identity,r.errors]),[])
}
test().catch(e=>{console.error(String(e.message).split('#')[0].slice(0,360));process.exitCode=1})
