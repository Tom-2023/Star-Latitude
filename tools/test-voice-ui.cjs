'use strict'
// Synthetic grammar events and a local-only MobileHost. No microphone, speech
// service, game, real keyboard, outside network or operating-system shortcuts.
const {device,method}=require('./test-voice-input.cjs')
const {launch,out}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const record=require('./record-display.cjs')
const app=path.resolve('star-big-title-0.3.0/src/settings')
const film=process.argv.includes('--film'),errors=[],checks=[]
const timed=async(page,name,run)=>film?record(page,'voice-'+name,run):run()
const snap=(page,name)=>page.screenshot({path:path.join(out,'voice-'+name+'.png')})
const setup=page=>{
 page.setDefaultTimeout(6700)
 page.on('pageerror',e=>{console.error(e.stack?.slice(0,220));errors.push(e.message)})
 page.on('request',request=>{
  if(!/^(file:|blob:|data:|http:\/\/127\.0\.0\.1:)/.test(request.url()))errors.push('external request')
 })
}
async function settings(browser){
 const page=await browser.newPage({viewport:{width:1350,height:868}})
 setup(page)
 const d=device({languages:{zh:'zh-Hans-CN'},notify:data=>page.evaluate(x=>window.onVoice?.(x),data).catch(()=>{})})
 const tap=x=>page.locator(x).click()
 const vc=k=>tap('#voice [data-vc="'+k+'"]')
 const toggle=k=>tap('#voice [data-toggle="'+k+'"]')
 const wait=ms=>page.waitForTimeout(film?ms:85)
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(app,'view.js')],bundle:true,format:'esm',minify:true,write:false,target:'chrome140'})
 try{
  await page.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
  await page.addInitScript(duty)
  await page.exposeFunction('reviewHost',()=>null)
  await page.exposeFunction('voiceCall',async(a,b)=>{
   assert.ok(['read','apply','off','cancel','wake','probe','restrict','phrases','devices'].includes(a))
   return d.service.run(a,b)
  })
  await page.addInitScript(()=>{
   const attach=()=>{
    window.latitude.voiceInput=(a,b)=>window.voiceCall(a,b)
    window.latitude.onVoiceInput=fun=>window.onVoice=fun
   }
   if(window.latitude)attach();else document.addEventListener('readystatechange',attach,{once:true})
  })
  await page.goto(pathToFileURL(path.join(app,'index.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.keyboard.press('Escape')
  await tap('#pages > [data-page=voice]')
  await page.waitForSelector('#vc-live:not(:empty)')
  await wait(480)
  await page.waitForSelector('#vc-rows .vc-line',{state:'attached'})
  const search=async term=>{
   await page.fill('#vc-search',term)
   return page.locator('#vc-rows').textContent()
  }
  assert.match(await search('电源'),/打开电源.*关闭电源/)
  assert.match(await search('量子'),/打开量子.*关闭量子/)
  assert.match(await search('炮手'),/开启交替射击.*关闭交替射击/)
  assert.match(await search('北极星'),/北极星多少钱/)
  assert.match(await search('S2量子'),/S二量子/)
  await search('')
  assert.equal(d.listeners.length,0)
  if(process.argv.includes('--review')){
   await timed(page,'switches',async()=>{
    await wait(1050);await vc('probe');await wait(650)
    await toggle('manual');await wait(660)
    await page.selectOption('#vc-shortcut','Shift+=');await wait(660)
    await vc('review');await wait(2300)
    assert.equal(d.listeners.length,0)
    await vc('apply');await wait(1140)
    assert.equal(d.listeners.length,0)
    await vc('wake');await wait(400)
    assert.equal(d.listeners.length,1)
    await d.indicate('ready')
    await snap(page,'key-live')
    const started=Date.now()
    while(Date.now()-started<6000)await page.waitForTimeout(75)
    d.advance(6000)
    assert.equal(d.listeners[0].closed,true)
    await wait(1200);await snap(page,'key-timeout')
    d.advance(1990)
    await toggle('continuous');await wait(710)
    await vc('review');await wait(3050)
    await snap(page,'resources')
    await vc('apply');await wait(410)
    await d.indicate('ready');await wait(1000)
    await d.indicate('伊森');await wait(660)
    await d.indicate('打开灯光');await wait(1100)
    assert.equal(d.logs.length,1)
    d.advance(2200)
    await toggle('continuous');await wait(820)
    assert.ok(d.listeners.every(v=>v.closed))
    assert.equal(d.settings().manual,true)
    await toggle('manual');await wait(1380)
    assert.equal(d.service.summary().phase,'off')
    assert.equal(d.jobs.size,0)
    await snap(page,'all-off')
   })
   console.log('PASS switches and resources, no live microphone, one mock command')
   return
  }
  await timed(page,'settings',async()=>{
   await wait(470);await vc('probe');await wait(520)
   await snap(page,'settings-off')
   assert.equal(d.listeners.length,0)
   assert.equal(await page.locator('[data-toggle=remote]').count(),0)
   await toggle('manual');await wait(485)
   assert.equal(await page.locator('#vc-shortcut').inputValue(),'both')
   await page.selectOption('#vc-shortcut','custom')
   await page.selectOption('#vc-modifier','Ctrl+Alt')
   await page.selectOption('#vc-key','F8')
   assert.equal(await page.locator('[data-vc=review]').isDisabled(),true)
   await page.selectOption('#vc-key','F9')
   await snap(page,'settings-keys');await wait(485)
   await toggle('continuous');await wait(490)
   await vc('review');await wait(890)
   await snap(page,'settings-consent')
   assert.equal(d.listeners.length,0)
   await vc('apply');await wait(480)
   assert.equal(d.listeners.length,1)
   await d.indicate('ready');await wait(580)
   await d.indicate('伊森');await wait(850)
   await snap(page,'settings-listening')
   await d.indicate('打开灯光');await wait(890)
   assert.equal(d.logs.length,1)
   d.advance(2050)
   await d.indicate('error:device');await wait(770)
   await snap(page,'settings-device')
   await vc('off');await wait(520)
   await page.locator('#vc-rows').evaluate(x=>x.scrollIntoView({block:'center'}))
   await wait(1000)
  })
  assert.ok(d.listeners[0].closed)
  await toggle('manual');await page.selectOption('#vc-shortcut','numadd');await vc('review');await vc('apply')
  await vc('wake');await d.indicate('ready')
  await toggle('continuous') // Unconfirmed draft, never allowed to open an input
  await toggle('manual')
  await page.waitForFunction(()=>document.querySelector('#vc-live')&&document.querySelector('#voice').dataset.power==='off')
  assert.equal(d.settings().continuous,false)
  assert.equal(d.settings().remote,false)
  assert.equal(d.listeners.length,2)
  assert.ok(d.listeners.at(-1).closed)
  await toggle('continuous')
  await toggle('manual')
  await page.locator('#vc-locale').selectOption('en')
  await vc('review');await vc('apply')
  await page.waitForFunction(()=>document.querySelector('#vc-diag').textContent.includes('安装'))
  assert.equal(d.listeners.length,2)
  await page.locator('#vc-locale').selectOption('zh')
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const lang of ['zh','en'])for(const [theme,tone] of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
   await page.evaluate(([l,t,c])=>{window.settings.change('language',l);window.settings.change('glassTone',c);window.settings.change('theme',t)},[lang,theme,tone])
   for(const [width,height] of [[860,580],[1050,674],[1240,775],[1530,910]]){
    await page.setViewportSize({width,height})
    const results=await page.evaluate(()=>{
     const root=document.querySelector('#voice')
     const bad=[...root.querySelectorAll('button,b,select,label,span,details,p,small,.vc-primary,.vc-body')].filter(el=>el.getClientRects().length&&el.scrollWidth>el.clientWidth+2&&el.clientWidth>0).map(el=>el.className||el.id||el.textContent.slice(0,28))
     const ws=document.querySelector('#workspace')
     return {bad,overflow:ws.scrollWidth-ws.clientWidth}
    })
    checks.push({width,lang,theme,tone,...results})
    if(width===1240&&lang==='zh'){
     await page.locator('.vc-console').evaluate(x=>x.scrollIntoView({block:'start'}))
     await page.waitForTimeout(210)
     await snap(page,'skin-'+theme+'-'+tone)
    }
   }
  }
 }finally{d.service.close();await page.close()}
}
async function panel(browser,phone){
 const prefix=phone?'phone':'panel'
 const page=await browser.newPage({viewport:phone?{width:926,height:428}:{width:1366,height:768},hasTouch:phone,deviceScaleFactor:1})
 setup(page)
 let host,timer,seq=0,allowed=true
 const d=device({frame:state=>{
  if(phone)host?.send('voice-input-status',state)
  else page.evaluate(x=>window.vsignal?.(x),state).catch(()=>{})
 }})
 const model=d.model
 const show=sel=>page.locator(sel).first()
 const press=sel=>phone?show(sel).tap():show(sel).click()
 const wait=ms=>page.waitForTimeout(ms)
 try{
  await d.service.run('apply',{...method,remote:true})
  if(phone){
   host=new MobileHost({permitted:()=>allowed,voiceWake:valid=>d.service.wake('phone',valid),
    press:async()=>{throw Error('Unexpected manual command')},
    state:()=>({unit:'phone',voice:d.service.visible(),kind:'connected',tour:false,demo:false,displayPrefs:{boot:0,language:'zh',phonePage:'auto'}})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   timer=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),100)
   await page.goto(host.invite().url)
   await page.waitForSelector('#link.ready',{state:'attached',timeout:9500})
  }else{
   await page.exposeFunction('desktopWake',()=>d.service.wake('panel'))
   await page.addInitScript(()=>{
    window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,
     onVoice:cb=>window.vsignal=cb,voiceWake:()=>window.desktopWake(),
     onTelemetryStatus:cb=>window.link=cb,report(){}}
    window.displaySettings={listen:cb=>window.pref=cb}
   })
   await page.goto(pathToFileURL(path.resolve('MERIDIAN-1.2/app/src/renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
   await page.evaluate(([m,state])=>{
    window.qaGear=x=>m.context.gear=x
    control({visible:true,steady:false,displayPrefs:{desktopPage:'auto',pilotTour:false}})
    link({kind:'connected'});vsignal(state)
    let number=0
    const send=()=>tm({...m,frameSeq:String(++number),timestamp:Date.now()})
    send();setInterval(send,110)
   },[model,d.service.visible()])
  }
  await page.waitForSelector('.cockpit:visible')
  await wait(1750)
  await snap(page,prefix+'-home')
  await timed(page,prefix,async()=>{
   if(film)await wait(390)
   await press('[data-key=ctrl]:visible,.native-keys:visible')
   await wait(380)
   await snap(page,prefix+'-controls')
   assert.equal(await page.locator('[data-voice-wake]:visible').count(),0)
   assert.ok(d.win.slVoiceWake())
   await wait(270)
   assert.equal(d.listeners.length,1)
   await d.indicate('ready')
   await wait(film?850:260)
   await page.waitForSelector('#sl-voice-receipt:visible')
   assert.equal(await page.locator('#sl-voice-receipt').evaluate(el=>getComputedStyle(el).pointerEvents),'none')
   await snap(page,prefix+'-listen')
   await press('.control-pad [data-close]:visible')
   await wait(film?550:330)
   await d.indicate('放下起落架')
   await wait(film?900:260)
   await snap(page,prefix+'-sent')
   model.context.gear='DEPLOYED'
   if(!phone)await page.evaluate(()=>window.qaGear('DEPLOYED'))
   d.advance(450);await wait(film?1050:300)
   await snap(page,prefix+'-confirmed')
   assert.equal(d.service.summary().status,'confirmed')
   assert.deepEqual(d.logs,[['gear','1-2-3','voice']])
   d.advance(2400)
   await wait(film?720:310)
  })
  await page.waitForSelector('#sl-voice-receipt',{state:'hidden'})
  if(phone){
   allowed=false;await wait(400)
   await press('[data-key=ctrl]:visible,.native-keys:visible')
   await wait(300)
   assert.equal(await page.locator('[data-voice-wake]:visible').count(),0)
   await press('.control-pad [data-close]:visible')
   allowed=true;await wait(390)
   const widths=[[390,844],[360,800],[720,720],[850,360],[1060,630]]
   for(const [width,height] of widths){
    await page.setViewportSize({width,height});await wait(330)
    await press('[data-key=ctrl]:visible,.native-keys:visible')
    await wait(220)
    const info=await page.evaluate(()=>{
     if(document.querySelector('.control-pad [data-voice-wake]'))throw Error('Remote wake button still exists')
     const b=document.querySelector('.control-pad [data-close]')
     const a=b.getBoundingClientRect()
     const hit=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)
     return {hit:b.contains(hit),height:a.height,inside:a.right<=innerWidth&&a.bottom<=innerHeight&&a.width>0,
       overflow:b.scrollWidth>b.clientWidth+2}
    })
    checks.push({type:'phone',width,height,...info})
    await snap(page,'phone-'+width)
    await press('.control-pad [data-close]:visible');await wait(220)
   }
  }
 }finally{clearInterval(timer);d.service.close();host?.stop();await page.close()}
}
async function main(){
 const b=await launch()
 try{
  for(const [id,fn] of [['settings',settings],['phone',b=>panel(b,true)],['panel',b=>panel(b,false)]]){
   if(process.argv.includes('--only')&&process.argv[process.argv.indexOf('--only')+1]!==id)continue
   await fn(b);console.log('PASS',id)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(checks.filter(x=>x.type==='phone'?(!x.hit||!x.inside||x.overflow):x.bad.length||x.overflow>1),[])
 }finally{
  fs.writeFileSync(path.join(out,'voice-layouts'+(process.argv.includes('--only')?'-'+process.argv[process.argv.indexOf('--only')+1]:'')+'.json'),JSON.stringify({checks,errors},null,2))
  await b.close()
 }
}
main().catch(e=>{console.error(e.stack?.slice(0,920));process.exitCode=1})
