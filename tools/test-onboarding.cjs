'use strict'
// Run after npm run build:ui. Only the renderer's host bridge is simulated.
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const out=process.env.SL_QA_CAPTURE
if(out)fs.mkdirSync(out,{recursive:true})
const base=path.resolve(__dirname,'..')
// Read the desktop release metadata separately from the Android package.
// Compare the QR service's version to the independent app manifest, not to
// a mock that happens to repeat the same hard-coded label.
const {version}=require('../star-big-title-0.3.0/build/windows.cjs').extraMetadata
assert.match(version,/^\d+\.\d+\.\d+$/)
const notes=require('../star-big-title-0.3.0/src/update-notes.json')
const companion=require('../MERIDIAN-1.2/app/src/companion-download.cjs')
const android=fs.readFileSync(path.join(base,'Android-Star-Latitude/AndroidManifest.xml'),'utf8')
const versionName=android.match(/\bandroid:versionName="([^"]+)"/)?.[1]
const versionCode=Number(android.match(/\bandroid:versionCode="(\d+)"/)?.[1])
assert.match(versionName,/^\d+\.\d+\.\d+(-beta\.\d+)?$/)
assert.ok(Number.isSafeInteger(versionCode)&&versionCode>0)
assert.equal(companion.versionName,versionName)
assert.equal(companion.versionCode,versionCode)
const [major,minor,patch]=version.split('.').map(Number)
const offers=[1,2,3].map(i=>'v'+major+'.'+minor+'.'+(patch+i))
async function inspect(browser){
 const page=await browser.newPage({viewport:{width:1280,height:826},deviceScaleFactor:1})
 // Source-only preflight before packaging. Do not overwrite bundle.js
 // while another isolated test or the real builder reads the artifact.
 if(process.env.SL_QA_SOURCE==='1'){
  const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
  const {outputFiles:[{text}]}=await build({entryPoints:[path.join(base,'star-big-title-0.3.0/src/settings/view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
  await page.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
 }
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,240))})
 page.setDefaultTimeout(4250)
 const wait=ms=>page.waitForTimeout(ms)
 const snap=async k=>{if(out){await wait(280);await page.screenshot({path:path.join(out,k+'.png')})}}
 const open=k=>page.goto(pathToFileURL(path.join(base,k)).href)
 try{
 const announcer=process.env.SL_QA_VOICES?await require('./qa-announcements.cjs')(page):null
 await page.addInitScript(({version,apk,offers,history})=>{
  if(location.pathname.endsWith('/pair.html')){
   window.actions=[];window.pairing={listen:f=>window.refreshPair=f,act:(...args)=>actions.push(args)}
   return
  }
  let rows=[]
  let next, data={phase:'idle',error:'',version,ui:'zh',titleX:20,titleY:64,titleWidth:85,detailScale:100,mode:'both',sound:false,volume:50,titleStyle:'engineering',titleTiming:'short',titleSide:'left',desktopPage:'auto',accepted:false,first:true,display:{w:1920,h:1080,dpr:1},pixelShift:true,boot:-1,language:'zh',custom:[],hasContact:true};
  window.settings={state:async()=>({...data}),listen:f=>next=f,change:(k,v)=>{if(k==='language')data.ui=v;data[k]=v;next({...data})},previewSound(){},adjustVolume(){},licenses:async()=>''};
  window.latitude={accountHistory:async()=>({state:'ready',sessions:rows}),clearAccountHistory:async()=>{rows=[];return true},outputs:async()=>({devices:2,paired:true,phone:true,live:false,link:'off'}),panels:async which=>{window.launch=which;return true},download:async(k)=>{if(k==='stop'){window.stopped=true;return true}return {network:'127.0.0.1',versionName:apk,modules:Array(33).fill(0).map((_,i)=>Array.from({length:33},(_,j)=>((i*43+j*59+i*j)%7)>3)),choices:[{address:'127.0.0.1',name:'Loopback'}],expires:Date.now()+600000}},showConnect(){},proceed:async k=>{if(k!=='本软件完全免费')return false;data.first=false;data.accepted=true;next({...data});return true}};
  const msg={version,history,head:'0000000',current:'1111111',source:'same',read:[],events:[],state:'no-release',enabled:true}
  // Only test the UI contract. No shell, network profile, firewall or
  // application settings from this computer are available in the test page.
  window.lanCalls=[]
  window.latitude.lan=async action=>{
   window.lanCalls.push(action)
   if(window.lanReply==='pending')return new Promise(resolve=>window.finishRule=resolve)
   return window.lanReply
  }
  window.events=[]
  window.compareBuild=(state,extra={})=>sendState({...msg,state,latest:'v'+version,checked:Date.now(),
    current:'1111111',releaseCommit:state==='matched'?'1111111':'2222222',source:'different',...extra})
  if(window.readAlerts)Object.assign(window.settings,{alertClips:window.readAlerts,setAlertClip:window.writeAlert,tryAlert:window.audition})
  Object.assign(window.latitude,{onUpdate:f=>window.sendState=x=>{window.lastUpdate=x;f(x)},onUpdateReopen:f=>window.reopenUpdates=f,updateState:async()=>msg,ready:async()=>true,
   updateSeen:async k=>true,external:async k=>{events.push(k);return true},updateInstall:async(...x)=>{events.push(x);return window.decline?'later':true},
   updateSource:async channel=>{msg.channel=channel;return {...(window.lastUpdate||msg),channel}},updatePolicy:async allowMirror=>({...msg,allowMirror}),updateCheck:async()=>msg})
  window.offer=(tag=offers[0],state='available',other={})=>sendState({...msg,state,latest:tag,
    manifest:{tag,version:tag.slice(1),date:'本地演示',changes:[['new','fly','从导航面板查看舱图和武备','Open decks and loadout'],['fix','balance','账单示例与剪贴板说明','Statement examples']]},...other})
 },{version,apk:companion.versionName,offers,history:notes.history})
 await open('star-big-title-0.3.0/src/settings/index.html')
 const tap=async k=>{
  if(k==='pair')await page.evaluate(()=>window.launch=null)
  await page.click('[data-walk="'+k+'"]')
  if(k==='pair')assert.equal(await page.evaluate(()=>window.launch),'phone')
 }
 assert.ok(await page.locator('#intro [data-open=featureVideo]').isVisible()||await page.waitForSelector('#intro [data-open=featureVideo]'))
 const versionLabels=async v=>{
  await page.waitForFunction(expected=>document.querySelector('#revision small').textContent==='v'+expected,v)
  assert.equal((await page.textContent('.release-code')).replace(/\s+/g,' '),'SL '+v+' / PILOT 06')
 }
 const checkHistory=async lang=>{
  const index=lang==='en'?3:2
  const first=page.locator('#update-notes section').first()
  const current=notes.history[0]
  assert.equal((await first.locator('header b').textContent()).trim().split(/\s+/)[0],'v'+version)
  assert.equal(await first.locator('time').textContent(),current.date)
  const rows=await first.locator(':scope > div').evaluateAll(entries=>entries.map(row=>[row.querySelector('button')?.dataset.topic,row.lastElementChild.textContent]))
  assert.deepEqual(rows,current.changes.map(r=>[r[0]==='baseline'?undefined:r[1],r[index]]))
  const beta=notes.history.filter(h=>h.changes.some(r=>/^【[^】]*测试版.*?】/.test(r[2])))
  if(version==='0.5.0'){
   assert.equal(current.changes.length,17)
   assert.equal(await first.locator('.sl-beta-warning > span').first().textContent(),lang==='zh'?'注意':'Notice')
   assert.equal(await first.locator('.sl-beta-feature').count(),2)
  }
  for(const record of beta){
   const section=page.locator('#update-notes section').nth(notes.history.indexOf(record))
   assert.equal(await section.locator('.sl-beta-warning').count(),1,'Missing caution label on '+record.version)
  }
 }
 await versionLabels(version)
 // Simulate switching to the next installed build without editing the
 // template. A release arriving from the network is not the installed one.
 await page.evaluate(tag=>compareBuild('local-newer',{version:tag.slice(1)}),offers[0])
 await versionLabels(offers[0].slice(1))
 await page.evaluate(()=>compareBuild('no-release'))
 await versionLabels(version)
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
 const settings=await page.locator('.game-options .game-option').allTextContents()
 assert.equal(settings.length,5)
 assert.match(settings[0],/本地服务访问.*Local Services Access.*仅本机.*Local Only/)
 assert.match(settings[1],/游戏遥测.*Game Telemetry.*是.*Yes/)
 assert.match(settings[2],/游戏遥测操作.*Game Telemetry Actions.*是.*Yes/)
 assert.match(settings[3],/游戏遥测调试信息.*Game Telemetry Debug Info.*是.*Yes/)
 assert.match(settings[4],/游戏遥测访问口令.*Game Telemetry Passphrase/)
 await snap('guide-telemetry')
 await tap('0');await tap('android');await tap('apk');await page.waitForSelector('[data-apk-version]');assert.equal((await page.textContent('[data-apk-version]')).replace(/\s+/g,' '),'Android · '+versionName);await tap('next');await tap('pair')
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
 if(announcer){await announcer();assert.deepEqual(errors,[]);return}
 await page.click('#alerts [data-edit-sound=missile]')
 await page.waitForSelector('[data-cue=missile] [data-import]:visible')
 await page.click('#alerts .aw-help')
 assert.match(await text('#topic'),/0\.9 秒/)
 await page.click('#topic .guide-audio')
 await page.click('#top-guide')
 assert.equal(await page.getAttribute('#topics [aria-current=true]','data-topic'),'audio')
 const sidebar=async key=>{
 const parent=key==='setup'?'help':'preferences'
 const b=page.locator('#pages > [data-page='+parent+']')
 if(await b.getAttribute('aria-expanded')!=='true')await b.click()
 await page.click('#section-tabs [data-page='+key+']')
}
 await sidebar('setup');await tap('5');await tap('home')
 await sidebar('setup');await tap('0');await tap('ios');await tap('pair')
 await tap('next');await tap('next');await tap('next')
 await page.waitForSelector('.statement-demo')
 for(const [choice,welcome,details] of [
  ['harmony',/鸿蒙先用系统浏览器/,/网页配对码.*系统相机扫码.*安卓 APK 不是鸿蒙安装包/s],
  ['laptop',/把另一台电脑当副屏/,/副屏布局.*Windows 或 Mac.*连接并全屏/s]
 ]){
  await tap('0');await tap(choice)
  assert.match(await text('#setup'),welcome)
  assert.match(await text('#setup'),details)
  assert.equal(await page.locator('#setup [data-walk=apk]').count(),0)
  await tap('pair')
  assert.equal(await page.evaluate(()=>window.launch),'phone')
  await tap('next')
  assert.match(await text('#setup'),/切勿在副屏输入游戏口令/)
  await tap('next')
  assert.match(await text('#setup'),/始终允许/)
  assert.match(await text('#setup'),/游戏遥测操作/)
 }
 // The lean distribution offers Android web pairing without an APK.
 await page.evaluate(()=>settings.change('companion',false))
 await tap('0');await tap('android')
 assert.match(await text('#setup'),/这一版不含 APK/)
 assert.equal(await page.locator('#setup [data-walk=apk]').count(),0)
 await tap('pair')
 const lan='#setup .lan-help'
 await page.click(lan+' summary')
 const networkCopy=await text(lan)
 for(const item of ['同一网段','本地网络','Win10 / 11','专用','TCP 42880–42889','不会关闭防火墙','USB'])assert.ok(networkCopy.includes(item),item)
 assert.deepEqual(await page.evaluate(()=>window.lanCalls),[])
 for(const release of ['releases','domestic'])assert.ok(await page.locator(lan+' [data-open='+release+']').isVisible())
 const networkAction=async(k,state,pattern)=>{
  await page.evaluate(s=>window.lanReply=s,state)
  await page.click(lan+' [data-lan='+k+']')
  if(state==='pending'){
   assert.equal(await page.locator(lan+' [data-lan]:disabled').count(),4)
   assert.equal(await page.getAttribute(lan,'aria-busy'),'true')
   await page.evaluate(()=>window.finishRule('off'))
  }
  await page.waitForSelector(lan+':not([aria-busy])')
  assert.equal(await page.locator(lan+' [data-lan]:disabled').count(),0)
  assert.match(await text(lan+' output'),pattern)
 }
 await networkAction('allow','pending',/已关闭，未改动/)
 await snap('guide-lan-off')
 await networkAction('settings','opened',/系统设置/)
 await networkAction('network','opened',/系统设置/)
 await networkAction('allow','public',/未检测到专用网络，未放行/)
 await networkAction('allow','managed',/未覆盖/)
 await networkAction('allow','cancelled',/已取消，未改动/)
 await networkAction('allow','changed',/写入并回读/)
 await networkAction('undo','changed',/已撤销/)
 assert.deepEqual(await page.evaluate(()=>window.lanCalls),['allow','settings','network','allow','allow','allow','allow','undo'])
 await page.evaluate(()=>settings.change('companion',true))
 await tap('0');await tap('pc');await tap('back');await page.waitForSelector('[data-walk=ios]')
 await tap('back');await page.waitForSelector('.game-options')
 await sidebar('displays')
 for(const [target,key,other] of [['screenPage','desktopPage','phonePage'],['phonePage','phonePage','desktopPage']]){
  const prior=await page.evaluate(async id=>(await settings.state())[id],other)
  for(const pin of ['auto','combat','quantum','map','cargo','mining','salvage','cruise','auto']){
   const button='#'+target+' [data-pin='+pin+']'
   await page.click(button);await page.waitForSelector(button+'[aria-pressed=true]')
   const state=await page.evaluate(()=>settings.state())
   assert.equal(state[key]||'auto',pin)
   assert.equal(state[other],prior)
   assert.equal(await page.locator('#'+target+' [aria-pressed=true]').count(),1)
   if(target==='screenPage'&&pin==='map'){await page.locator(button).evaluate(n=>n.scrollIntoView({block:'center'}));await snap('pin-display')}
  }
 }
 for(const mode of ['contract','off','arrival']){
  await page.selectOption('#qvTrigger',mode)
  assert.equal(await page.evaluate(async()=>(await settings.state()).qvTrigger),mode)
 }
 await page.click('#pages [data-page=connect]')
 await page.evaluate(tag=>{offer(tag,'invalid');offer(tag,'unsigned');offer(tag,'no-release')},offers[0])
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.evaluate(()=>compareBuild('different-build'))
 assert.ok(!await page.locator('#update-sheet').isVisible())
 await page.click('#revision')
 await page.waitForSelector('#update-notes section header')
 await checkHistory('zh')
 await snap('release-notes-installed')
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
 for(const [problem,reason] of [
  ['install',/二级目录/],['install-name',/Star Latitude\.exe/],['install-parent',/实例/],
  ['install-path',/独立目录/],['install-backup',/旧|备份/],['install-worker',/校验|验证|安全|工具/]
 ]){
  await page.evaluate(p=>offer(undefined,'available',{problem:p}),problem)
  const note=await text('#up-msg')
  assert.match(note,reason)
  assert.match(note,/请勿合并临时目录或单独运行 runner\.exe/)
 }
 await page.evaluate(()=>offer())
 assert.match(await text('#up-msg'),/下次打开/)
 assert.equal(await page.locator('#update-sheet footer .ref:visible').count(),0)
 await versionLabels(version)
 assert.match(await text('#up-label'),new RegExp(offers[0].replace(/\./g,'\\.')))
 await snap('update-offer')
 await page.evaluate(()=>offer(undefined,'available',{channel:'auto',busy:true,switchable:true,progress:{channel:'GitHub',step:'downloading',percent:45,speed:124000,received:190117957,bytes:422484349}}))
 await page.click('.update-routes [data-channel="CNB"]')
 assert.equal(await page.locator('.update-routes [data-channel="CNB"]').getAttribute('aria-pressed'),'true')
 await page.evaluate(()=>offer(undefined,'available',{channel:'CNB',busy:true,switchable:true,progress:{channel:'CNB',step:'cnb-download',percent:48,speed:7515000,received:202700000,bytes:422484349,resumed:true}}))
 assert.match(await text('#up-bytes'),/CNB.*续传/)
 await snap('update-transfer')
 await page.evaluate(()=>offer(undefined,'available',{channel:'auto',integrity:{state:'damaged',missing:1,changed:1,unreadable:0,canRepair:true,examples:[{name:'resources/app.asar',kind:'changed'}]}}))
 assert.ok(await page.locator('#up-repair').isVisible())
 await page.locator('#up-issues summary').click()
 await snap('update-repair')
 await page.evaluate(()=>offer())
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
  await page.click('.update-routes [data-channel="'+value+'"]');await page.click('#up-install')
  assert.deepEqual(await page.evaluate(()=>events.at(-1)),[value,offers[0]])
 }
 await page.click('#up-close')
 await page.evaluate(tag=>offer(tag),offers[1]);await page.waitForSelector('#update-sheet[open]');await page.click('#up-later')
 await sidebar('setup')
 await page.evaluate(tag=>offer(tag),offers[2]);await wait(100)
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
   await checkHistory(lang)
   assert.match(await text('#update-summary'),lang==='zh'?/构建不同/:/Different build/)
   assert.match(await text('#up-checked'),/CNB/)
   assert.match(await text('#up-remote'),lang==='zh'?/限流/:/rate limit/)
   assert.ok(!await page.locator('#up-install').isVisible())
   assert.equal(await page.locator('#update-sheet').evaluate(e=>e.scrollWidth>e.clientWidth+2),false)
   await page.click('#up-close')
   await sidebar('setup')
   for(const key of ['-1','0','android','ios','laptop','harmony','2','3','4','5']){
    if(['ios','laptop','harmony'].includes(key))await tap('0')
    await tap(key);await wait(75)
    await versionLabels(version)
    if(key==='-1'){
     const values=await page.locator('.game-options .game-option strong').allTextContents()
     assert.match(values[0],/Local Only/);if(lang==='zh')assert.match(values[0],/仅本机/);else assert.doesNotMatch(values[0],/[\u4e00-\u9fff]/)
     for(const i of [1,2,3])assert.match(values[i],/Yes/)
     const warning=await text('.game-warning')
     assert.match(warning,lang==='zh'?/帧率.*延迟/:/FPS and ping/)
     assert.match(warning,lang==='zh'?/只响应/:/only/)
     if(key==='-1'&&out)await snap('telemetry-'+lang+'-'+page.viewportSize().width)
    }
    if(key==='harmony'||key==='laptop'){
     const body=await text('#setup')
     assert.match(body,key==='harmony'?/(?:鸿蒙先用系统浏览器|HarmonyOS web setup)/:/Windows (?:或|PC or) Mac/)
     if(width===920)await snap('small-'+key+'-'+lang)
    }
    if(width===920&&key==='4')await snap('small-guidance-'+lang)
    const overlap=await page.evaluate(()=>[...document.querySelectorAll('#setup, #setup .walk-stage, #setup .walk-step, #setup .walk-choice, #setup button, #setup .statement-example')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className+' '+el.scrollWidth+'/'+el.clientWidth))
    assert.deepEqual(overlap,[],[width,lang,key,overlap].join(' '))
   }
  }
 }
 console.log('PASS first launch, Android full/web, iOS, HarmonyOS, Win/Mac receiver, PC only, mock LAN controls, statements, both pin sets, QV, verified same-version comparison, signed offers and CNB, 3 sizes x 2 languages')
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
 assert.equal(notes.version,version,'Installed release notes and Windows version must agree')
 assert.equal(notes.history[0].version,version,'First history entry and Windows version must agree')
 console.log('PASS release metadata',version,'Android',versionName,'code',versionCode)
})().catch(e=>{console.error(e);process.exitCode=1})
