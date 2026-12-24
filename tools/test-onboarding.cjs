'use strict'
// Run after npm run build:ui. Only the renderer's host bridge is simulated.
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const out=process.env.SL_QA_CAPTURE
if(out)fs.mkdirSync(out,{recursive:true})
const base=path.resolve(__dirname,'..')
async function inspect(browser){
 const page=await browser.newPage({viewport:{width:1280,height:826},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,240))})
 page.setDefaultTimeout(4250)
 const wait=ms=>page.waitForTimeout(ms)
 const snap=async k=>{if(out){await wait(280);await page.screenshot({path:path.join(out,k+'.png')})}}
 const open=k=>page.goto(pathToFileURL(path.join(base,k)).href)
 try{
 await page.addInitScript(()=>{
  if(location.pathname.endsWith('/pair.html')){
   window.actions=[];window.pairing={listen:f=>window.refreshPair=f,act:(...args)=>actions.push(args)}
   return
  }
  let rows=[]
  let next, data={phase:'idle',error:'',version:'0.4.6',ui:'zh',titleX:20,titleY:64,titleWidth:85,detailScale:100,mode:'both',sound:false,volume:50,titleStyle:'engineering',titleTiming:'short',titleSide:'left',desktopPage:'auto',accepted:false,first:true,display:{w:1920,h:1080,dpr:1},pixelShift:true,boot:-1,language:'zh',custom:[],hasContact:true};
  window.settings={state:async()=>({...data}),listen:f=>next=f,change:(k,v)=>{if(k==='language')data.ui=v;data[k]=v;next({...data})},previewSound(){},adjustVolume(){},licenses:async()=>''};
  window.latitude={accountHistory:async()=>({state:'ready',sessions:rows}),clearAccountHistory:async()=>{rows=[];return true},outputs:async()=>({devices:2,paired:true,phone:true,live:false,link:'off'}),panels:async which=>{window.launch=which;return true},download:async(k)=>{if(k==='stop'){window.stopped=true;return true}return {network:'127.0.0.1',versionName:'0.2.1-beta.7',modules:Array(33).fill(0).map((_,i)=>Array.from({length:33},(_,j)=>((i*43+j*59+i*j)%7)>3)),choices:[{address:'127.0.0.1',name:'Loopback'}],expires:Date.now()+600000}},showConnect(){},proceed:async k=>{if(k!=='本软件完全免费')return false;data.first=false;data.accepted=true;next({...data});return true}};
  const msg={version:'0.4.6',history:[{version:'0.4.6',date:'2026-12-23',changes:[['fix','balance','查看账单','Bill sharing']]}],head:'0000000',current:'1111111',source:'same',read:[],events:[],state:'no-release',enabled:true}
  window.events=[]
  window.compareBuild=(state,extra={})=>sendState({...msg,state,latest:'v0.4.6',checked:Date.now(),
    current:'1111111',releaseCommit:state==='matched'?'1111111':'2222222',source:'different',...extra})
  Object.assign(window.latitude,{onUpdate:f=>window.sendState=f,onUpdateReopen:f=>window.reopenUpdates=f,updateState:async()=>msg,ready:async()=>true,
   updateSeen:async k=>true,external:async k=>{events.push(k);return true},updateInstall:async(...x)=>{events.push(x);return window.decline?'later':true},
   updatePolicy:async allowMirror=>({...msg,allowMirror}),updateCheck:async()=>msg})
  window.offer=(tag='v0.4.7',state='available',other={})=>sendState({...msg,state,latest:tag,
    manifest:{tag,version:tag.slice(1),date:'本地演示',changes:[['new','fly','从导航面板查看舱图和武备','Open decks and loadout'],['fix','balance','账单示例与剪贴板说明','Statement examples']]},...other})
 })
 await open('star-big-title-0.3.0/src/settings/index.html')
 const tap=async k=>page.click('[data-walk="'+k+'"]')
 assert.ok(await page.locator('#intro [data-open=featureVideo]').isVisible()||await page.waitForSelector('#intro [data-open=featureVideo]'))
 // Exercise both glass themes with the actual renderer, including scrolling
 // history headers. No live install or stored preferences are touched.
 for(const glassTone of ['mist','graphite']){
  await page.evaluate(tone=>{window.settings.change('theme','glass');window.settings.change('glassTone',tone)},glassTone)
  await page.waitForSelector('html[data-skin=glass][data-tone='+glassTone+']',{state:'attached'})
  assert.ok(await page.evaluate(()=>{
   const css=s=>getComputedStyle(document.querySelector(s))
   return css('#intro').backgroundColor==='rgba(0, 0, 0, 0)'&&parseFloat(css('#intro .author').borderRadius)>0&&
     parseFloat(css('#intro .sl-intro-video').borderRadius)>0
  }))
 }
 await page.evaluate(()=>window.settings.change('theme','orbit'))
 await page.click('#intro [data-open=featureVideo]')
 await page.click('#accept');await page.click('#accept')
 await page.fill('#answer','本软件完全免费');await page.click('#accept')
 await page.waitForSelector('#setup:visible')
 const text=sel=>page.locator(sel).innerText()
 assert.match(await text('#setup'),/127\.0\.0\.1:2942/)
 assert.match(await text('#setup'),/Game Telemetry Passphrase/)
 await snap('guide-telemetry')
 await tap('0');await tap('android');await tap('apk');await page.waitForSelector('[data-apk-version]');assert.match(await page.textContent('[data-apk-version]'),/0\.2\.1-beta\.7/);await tap('next');await tap('pair')
 assert.equal(await page.evaluate(()=>window.launch),'phone')
 assert.ok(await page.evaluate(()=>window.stopped))
 await tap('next');assert.match(await text('#setup'),/始终允许/)
 await tap('next');await tap('stmt-fps');await tap('stmt-amount');await tap('stmt-ping');await tap('stmt-open')
 const bill=await text('.statement-example')
 assert.match(bill,/19:08:00/);assert.match(bill,/19:22:00/)
 assert.doesNotMatch(bill,/128,500/)
 await snap('guide-detail')
 await tap('stmt-sum');const sum=await text('.statement-example')
 assert.match(sum,/8,500/);assert.doesNotMatch(sum,/19:22/)
 assert.match(await text('#setup'),/剪贴板/)
 await snap('guide-summary')
 await tap('next');assert.match(await text('.walk-audio'),/恢复默认音源/)
 await page.click('.walk-audio [data-page=alerts]')
 await page.click('#alerts [data-edit-sound=missile]')
 await page.waitForSelector('[data-cue=missile] [data-import]:visible')
 await page.click('#alerts .aw-help')
 assert.match(await text('#topic'),/0\.9 秒/)
 await page.click('#topic .guide-audio')
 await page.click('#top-guide')
 assert.equal(await page.getAttribute('#topics [aria-current=true]','data-topic'),'audio')
 await page.click('#pages [data-page=setup]');await tap('5');await tap('home')
 await page.click('#pages [data-page=setup]');await tap('0');await tap('ios');await tap('pair')
 await tap('next');await tap('next');await tap('next')
 await page.waitForSelector('.statement-demo')
 await tap('0');await tap('pc');await tap('back');await page.waitForSelector('[data-walk=ios]')
 await tap('back');await page.waitForSelector('.game-options')
 await page.click('#pages [data-page=displays]')
 for(const pin of ['auto','combat','quantum','map','cruise','auto']){
  await page.click('#screenPage [data-pin='+pin+']');await page.waitForSelector('#screenPage [data-pin='+pin+'][aria-pressed=true]')
  if(pin==='map'){await page.locator('#screenPage [data-pin=map]').evaluate(n=>n.scrollIntoView({block:'center'}));await snap('pin-display')}
 }
 await page.click('#pages [data-page=connect]')
 await page.evaluate(()=>{offer('v0.4.7','invalid');offer('v0.4.7','unsigned');offer('v0.4.7','no-release')})
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.evaluate(()=>compareBuild('different-build'))
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.click('#revision')
 await page.waitForSelector('#update-notes section header')
 assert.ok(await page.evaluate(()=>{
  const h=document.querySelector('#update-notes section header'),s=getComputedStyle(h)
  return s.position==='static'&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.webkitAppRegion!=='drag'
 }))
 assert.match(await text('#update-summary'),/同版本，构建不同/)
 assert.match(await text('#up-remote'),/1111111.*2222222/)
 assert.match(await text('#up-msg'),/直接在星纬内更新/)
 assert.doesNotMatch(await text('#up-msg'),/解压|发布页/)
 assert.equal(await page.locator('#update-sheet .sl-intro-video svg').evaluate(el=>getComputedStyle(el).fill),'none')
 assert.ok(!await page.locator('#up-install').isVisible())
 await page.evaluate(()=>compareBuild('matched'))
 assert.match(await text('#up-msg'),/主分支有变化/)
 assert.match(await text('#revision-label'),/与发布版一致/)
 for(const state of ['build-unknown','local-newer','stale','offline']){
  await page.evaluate(s=>compareBuild(s),state)
  assert.doesNotMatch(await text('#update-summary'),/一致|最新/)
  assert.ok(!await page.locator('#up-install').isVisible())
 }
 await page.click('#up-close')
 await page.click('#bulletin');await page.evaluate(()=>offer())
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.keyboard.press('Escape');await page.waitForSelector('#update-sheet[open]')
 assert.equal(await text('#up-later'),'本次不更新')
 assert.match(await text('#up-msg'),/下次打开/)
 assert.equal(await page.locator('#update-sheet footer .ref:visible').count(),0)
 await snap('update-offer')
 await page.click('#up-later');await page.evaluate(()=>offer())
 assert.ok(!await page.locator('#update-sheet').isVisible())
 assert.deepEqual(await page.evaluate(()=>window.events),['featureVideo'])
 await page.evaluate(()=>reopenUpdates())
 await page.waitForSelector('#update-sheet[open]')
 await page.evaluate(()=>window.decline=true)
 await page.click('#up-install')
 await page.waitForSelector('#update-sheet',{state:'hidden'})
 await page.evaluate(()=>{window.decline=false;offer()})
 await wait(80)
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.click('#revision')
 for(const value of ['CNB','GitHub','auto']){
  await page.selectOption('#up-source',value);await page.click('#up-install')
  assert.deepEqual(await page.evaluate(()=>events.at(-1)),[value,'v0.4.7'])
 }
 await page.click('#up-close')
 await page.evaluate(()=>offer('v0.4.8'));await page.waitForSelector('#update-sheet[open]');await page.click('#up-later')
 await page.click('#pages [data-page=setup]')
 await page.evaluate(()=>offer('v0.4.9'));await wait(100)
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await tap('connect');await wait(175)
 assert.equal(await page.evaluate(()=>document.activeElement.id),'secret')
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.evaluate(()=>document.activeElement.blur())
 await page.waitForSelector('#update-sheet[open]');await page.click('#up-later')
 for(const [width,height] of [[920,600],[1280,720],[1600,900]]){
  await page.setViewportSize({width,height})
  for(const lang of ['en','zh']){
   await page.selectOption('#lang',lang)
   await page.evaluate(()=>compareBuild('different-build',{viaRelay:true,mirror:'CNB',source:'unknown',resumeAt:Date.now()+300000}))
   await page.click('#revision')
   assert.match(await text('#update-summary'),lang==='zh'?/构建不同/:/Different build/)
   assert.match(await text('#up-checked'),/CNB/)
   assert.match(await text('#up-remote'),lang==='zh'?/限流/:/rate limit/)
   assert.ok(!await page.locator('#up-install').isVisible())
   assert.equal(await page.locator('#update-sheet').evaluate(e=>e.scrollWidth>e.clientWidth+2),false)
   await page.click('#up-close')
   await page.click('#pages [data-page=setup]')
   for(const key of ['-1','4','5']){
    await tap(key);await wait(75)
    if(width===920&&key==='4')await snap('small-guidance-'+lang)
    const overlap=await page.evaluate(()=>[...document.querySelectorAll('#setup, #setup .walk-stage,#setup button,#setup .statement-example')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className+' '+el.scrollWidth+'/'+el.clientWidth))
    assert.deepEqual(overlap,[],[width,lang,key,overlap].join(' '))
   }
  }
 }
 console.log('PASS first launch, Android, iOS, PC only, statements, pins, verified same-version comparison, signed offers and CNB, 3 sizes x 2 languages')
 await page.setViewportSize({width:1028,height:632})
 await open('MERIDIAN-1.2/app/src/renderer/pair.html')
 const pair=more=>page.evaluate(x=>refreshPair({active:true,current:'192.168.1.8',choices:[{name:'局域网（示例）',address:'192.168.1.8'}],known:true,verified:true,selected:0,sequence:43,canTouch:true,slots:[{active:true,unit:'phone'},{active:true,unit:'desktop'}],...x}),more)
 const selected=()=>page.locator('#periods [aria-checked=true]').getAttribute('id')
 await pair({verified:false});assert.equal(await selected(),'readOnly')
 await pair({});assert.equal(await selected(),'always')
 await snap('pair-verified')
 await page.click('#touch');await pair({});assert.equal(await selected(),'touch')
 await pair({selected:1,sequence:55});assert.equal(await selected(),'always')
 await pair({});assert.equal(await selected(),'touch')
 await page.click('#always');assert.deepEqual(await page.evaluate(()=>window.actions),[])
 await page.click('#done')
 assert.deepEqual(await page.evaluate(()=>window.actions),[['finish',{sequence:43,period:'always'},0]])
 await pair({sequence:44,declined:true});assert.equal(await selected(),'readOnly')
 await pair({sequence:45,touch:true,remembered:true});assert.equal(await selected(),'remember')
 await page.click('#forget');await pair({sequence:45,declined:true});assert.equal(await selected(),'readOnly')
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>window.actions.at(-1)[0]),'close')
 assert.deepEqual(errors,[])
 console.log('PASS unverified, two slots, draft, Done, revocation, Escape')
 }catch(e){await snap('intro-error');throw e}finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files']})
 try{await inspect(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
