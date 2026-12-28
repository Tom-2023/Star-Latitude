'use strict'
// Synthetic devices, inert 29-square pattern and synthetic meter only. No
// microphone, real pairing data, game controls, user settings or outbound I/O.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=process.env.SL_QA_CAPTURE||path.resolve('out/qa1226/eason-hud-050/mic/preview')
process.env.SL_QA_CAPTURE=out
const {launch}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const ui=path.resolve('star-big-title-0.3.0/src/settings')
const film=process.argv.includes('--film'),record=require('./record-display.cjs')
const errors=[],checks=[],calls=[]
const matrix=Array.from({length:29},(_,y)=>Array.from({length:29},(_,x)=>{
 for(const [a,b] of [[0,0],[22,0],[0,22]]){
  const d=Math.max(Math.abs(x-a-3),Math.abs(y-b-3))
  if(d<=4)return d===3||d<2
 }
 return (x*17+y*7*x+y*y*3)%19<8
}))
const off={manual:false,remote:false,continuous:false,lang:'zh',input:'default'}
const status={prefs:{...off},enabled:false,manual:false,phase:'off',languages:{zh:'zh-Hans-CN',en:'en-US'},probed:true,acknowledged:0,rejected:0,meter:null,phone:{available:true,phase:'off'}}
let devices=[{id:'a',name:'星纬工作室 · USB 麦克风',default:true},{id:'b',name:'USB-C Headset · Digital 48 kHz'},{id:'c',name:'Monitor Microphone Array • HD Audio & External Capture / 48,000 Hz – Channel A – Test Device (Sample)'.repeat(2)}]
let fail='',ttl=60000,starting=0
async function dispatch(cmd,arg){
 calls.push(cmd)
 const reply=(reason='')=>({ok:!reason,reason,state:structuredClone(status)})
 switch(cmd){
 case 'phrases':return {ok:true,groups:{},desktop:{}}
 case 'read':return reply()
 case 'devices':return {...reply(),devices}
 case 'testMic':
  if(fail)return reply(fail)
  assert.ok(devices.some(i=>i.id===arg)||['default','phone'].includes(arg))
  if(arg==='phone'&&status.phone.phase!=='ready')return reply('offline')
  if(arg==='phone')status.phone.phase='test'
  status.phase='testing'
  status.meter={input:arg,running:true,level:62,peak:79,remaining:9260}
  if(starting)await new Promise(r=>setTimeout(r,starting))
  return reply()
 case 'stopTest':
  status.meter=null;status.phase=status.prefs.manual?'ready':'off'
  if(status.phone.phase==='test')status.phone.phase='ready'
  return reply()
 case 'phoneLink':
  if(fail)return reply(fail)
  status.phone={phase:'pairing',available:true,modules:matrix,until:Date.now()+ttl}
  return reply()
 case 'phoneClose':
  if(status.meter?.input==='phone'){status.meter=null;status.phase=status.prefs.manual?'ready':'off'}
  status.phone={phase:'off',available:true};return reply()
 case 'apply':
  assert.ok(arg.confirm)
  status.prefs={manual:arg.manual,remote:arg.remote,continuous:arg.continuous,lang:arg.lang,input:arg.input}
  status.enabled=status.manual=true;status.phase='ready'
  if(arg.input!=='phone')status.phone={phase:'off',available:true}
  return reply()
 case 'off':Object.assign(status,{prefs:{...off},enabled:false,manual:false,phase:'off',meter:null,phone:{available:true,phase:'off'}});return reply()
 default:errors.push('unexpected action '+cmd);return reply('blocked')
 }
}
async function run(){
 const browser=await launch()
 const p=await browser.newPage({viewport:{width:1280,height:900}})
 const cmd=k=>p.locator('#voice [data-vc="'+k+'"]'),tap=k=>cmd(k).click()
 const by=k=>p.locator('#vc-'+k)
 const change=k=>by('device').selectOption(k)
 const wait=ms=>p.waitForTimeout(ms)
 const snap=n=>p.screenshot({path:path.join(out,n+'.png')})
 const event=()=>p.evaluate(v=>window.onVoice(v),status)
 const skin=async(tone,lang='zh',theme='glass')=>p.evaluate(([t,l,g])=>{settings.change('language',l);settings.change('glassTone',t);settings.change('theme',g)},[tone,lang,theme])
 const top=()=>p.locator('.vc-console').evaluate(e=>e.scrollIntoView({block:'start'}))
 const meter=async(ms)=>{
  const start=Date.now()
  while(Date.now()-start<ms){
   const elapsed=Date.now()-start
   if(!status.meter)break
   Object.assign(status.meter,{level:Math.round(25+32*Math.abs(Math.sin(elapsed/337))+23*Math.cos(elapsed/49)),peak:81,remaining:9260-elapsed})
   await event();await wait(79)
  }
 }
 p.setDefaultTimeout(4800)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))errors.push(r.url().split('?')[0])})
 try{
  const {outputFiles:[{text}]}=await build({entryPoints:[path.join(ui,'view.js')],bundle:true,format:'esm',minify:true,write:false,target:'chrome140'})
  await p.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
  await p.addInitScript(duty)
  await p.exposeFunction('reviewHost',()=>null)
  await p.exposeFunction('voiceCall',dispatch)
  await p.addInitScript(()=>{
   const attach=()=>{window.latitude.voiceInput=(cmd,arg)=>window.voiceCall(cmd,arg);window.latitude.onVoiceInput=cb=>window.onVoice=cb}
   if(window.latitude)attach();else document.addEventListener('readystatechange',attach,{once:true})
  })
  await p.goto(pathToFileURL(path.join(ui,'index.html')).href)
  await p.evaluate(()=>document.fonts.ready);await p.keyboard.press('Escape')
  await p.locator('#pages [data-page=voice]').click()
  await p.waitForFunction(()=>document.querySelector('#vc-device')?.options.length===5)
  await wait(350);await top();await skin('mist')
  assert.equal(await by('device').inputValue(),'default');assert.ok(calls.every(k=>k==='read'||k==='devices'||k==='phrases'))
  async function show(){
   await wait(film?710:170);await snap('01-default')
   await change('a');await tap('testMic');await wait(140)
   assert.equal(status.prefs.manual,false);assert.equal(status.phase,'testing')
   await meter(film?2110:225);await snap('02-test')
   assert.equal(await by('level').getAttribute('aria-valuenow'),String(status.meter.level))
   await change('b');await wait(120);assert.equal(status.meter,null);assert.equal(await by('device').inputValue(),'b')
   await tap('testMic');await meter(film?1140:224);await tap('testMic');await wait(105)
   assert.equal(status.meter,null)
   await change('phone');await wait(film?560:140)
   assert.ok(await cmd('testMic').isDisabled())
   await tap('phoneLink');await by('qr').waitFor({state:'visible'});await wait(film?1600:180)
   await snap('03-phone-demo')
   assert.ok(await by('qr').locator('canvas').evaluate(c=>c.width>300))
   status.phone={phase:'ready',available:true};await event()
   assert.ok(await by('qr').isHidden());assert.equal(await by('qr').locator('canvas').evaluate(c=>c.width),1)
   await tap('testMic');await meter(film?1700:227);await snap('04-phone-test')
   assert.equal(status.meter.input,'phone');await tap('testMic');await wait(130)
   await tap('phoneClose');await wait(film?760:150)
  }
  if(film)await record(p,'mic-preview',show);else await show()
  assert.equal(status.phone.phase,'off')
  // A native dashboard advertises readiness without opening a legacy QR,
  // invoking the microphone or saving the draft. Rotation revokes input.
  const beforeReady=calls.length
  status.phone={phase:'ready',auto:true,available:true,native:'android',bound:false}
  await event();await top();await wait(150)
  assert.ok(await by('qr').isHidden()&&await cmd('phoneLink').isHidden())
  assert.ok(await cmd('testMic').isEnabled())
  assert.match(await by('phone-status').innerText(),/未收音/)
  assert.ok(!calls.slice(beforeReady).some(s=>['apply','testMic','phoneLink'].includes(s)))
  await snap('10-android-ready')
  status.phone.paused=true;await event()
  assert.ok(await cmd('testMic').isDisabled()&&await cmd('phoneLink').isHidden())
  assert.match(await by('phone-status').innerText(),/暂停/)
  status.phone={phase:'ready',auto:true,available:true,native:'harmony',bound:false}
  await event()
  assert.match(await by('phone-title').innerText(),/HarmonyOS/)
  await tap('testMic');await meter(210);await snap('11-native-levels')
  assert.equal(status.meter.input,'phone')
  await tap('testMic');await wait(110)
  assert.equal(status.prefs.manual,false)
  await tap('phoneClose');await wait(80)
  fail='offline';await tap('phoneLink');await wait(130)
  assert.equal(await by('device').inputValue(),'phone');assert.match(await by('phone-status').innerText(),/手机/)
  await snap('05-offline')
  for(const reason of ['no-device','app-update','touch','identity','expired','network','disconnected']){
   fail=reason;await tap('phoneLink');await wait(80)
   assert.doesNotMatch(await by('phone-status').innerText(),/测试未完成/)
   assert.equal(await by('device').inputValue(),'phone')
  }
  fail='';ttl=380;await tap('phoneLink');await wait(600);assert.ok(await by('qr').isHidden());await tap('phoneClose')
  await change('a')
  for(const reason of ['device','permission','runtime','busy']){
   fail=reason;await tap('testMic');await wait(85)
   assert.equal(await by('meter-tip').getAttribute('data-warning'),'true')
   assert.equal(await by('device').inputValue(),'a')
  }
  fail='';await tap('testMic');await wait(120)
  status.meter=null;status.phase='off';await event()
  assert.equal(await by('level').getAttribute('aria-valuenow'),'0')
  await tap('testMic');await wait(125)
  await p.locator('#pages [data-page=connect]').click();await wait(130);assert.equal(status.meter,null)
  await p.locator('#pages [data-page=voice]').click();await wait(215)
  // Leaving and immediately returning during an in-flight start must not
  // leave the test recording after the old device answered.
  starting=500
  await tap('testMic')
  await p.evaluate(()=>{const root=document.querySelector('#voice');root.hidden=true;setTimeout(()=>root.hidden=false,50)})
  await wait(740);assert.equal(status.meter,null);starting=0
  await change('b');await p.locator('#voice [data-toggle=manual]').click()
  await tap('review');assert.match(await by('consent').innerText(),/Headset/)
  await tap('apply');await wait(190)
  assert.equal(status.prefs.input,'b')
  await tap('testMic');await wait(120);await tap('testMic');await wait(150)
  assert.equal(status.phase,'ready');assert.equal(status.prefs.input,'b')
  await tap('testMic');await wait(120);await tap('off');await wait(200)
  assert.equal(status.meter,null);assert.equal(status.phase,'off');assert.equal(status.prefs.manual,false)
  await change('c');devices=devices.slice(0,2);await tap('devices');await wait(140)
  assert.equal(await by('device').inputValue(),'c');assert.ok(await cmd('testMic').isDisabled())
  await change('phone');ttl=120000;await tap('phoneLink');await by('qr').waitFor({state:'visible'})
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const lang of ['zh','en'])for(const [theme,tone] of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
   await skin(tone,lang,theme)
   for(const [width,height] of [[860,580],[1050,674],[1240,775],[1530,910]]){
    await p.setViewportSize({width,height});await wait(60)
    const res=await p.evaluate(()=>{
     const root=document.querySelector('#voice')
     const bad=[...root.querySelectorAll('button,b,select,label,span,p,small,#vc-phone-box,.vc-input,.vc-check,.vc-source,.vc-pair,.vc-monitor')].filter(e=>e.clientWidth>0&&e.scrollWidth-e.clientWidth>2).map(e=>e.className||e.id||e.textContent.slice(0,15))
     const ws=document.querySelector('#workspace')
     return {bad,overflow:ws.scrollWidth-ws.clientWidth}
    })
    checks.push({width,lang,theme,tone,...res})
    if(width===1530){await top();await wait(150);await snap('skin-'+theme+'-'+tone+'-'+lang)}
   }
  }
  await tap('phoneClose');assert.deepEqual(errors,[])
  assert.deepEqual(checks.filter(x=>x.bad.length||x.overflow>1),[])
  console.log('PASS settings',checks.length,'checks',calls.length,'events')
 }finally{
  fs.writeFileSync(path.join(out,'mic-checks.json'),JSON.stringify({calls,errors,checks},null,2));await p.close();await browser.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
