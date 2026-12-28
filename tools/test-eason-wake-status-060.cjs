'use strict'
// Pure status fixtures. No access to a microphone, stored profile, game, or real helper.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {createRequire}=require('node:module'),{pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {duty}=require('./test-replay-ui.cjs'),{device}=require('./test-voice-input.cjs')
const root=path.resolve(__dirname,'../star-big-title-0.3.0'),src=path.join(root,'src/settings')
function presence(){
 const file=path.join(root,'src/voice-engine.cjs'),req=createRequire(file),mod={}
 const list=fs.readFileSync(path.join(root,'build/WakeKws.cs'),'utf8').match(/string\[\] Files\s*=\s*\{([^}]+)\}/)[1]
 const expected=list.match(/"[^"\r\n]+\.(?:dll|onnx|txt)"/g).map(x=>JSON.parse(x))
 assert.equal(expected.length,6)
 assert.equal(new Set(expected).size,6)
 const sizes=req('./voice-wake-model.cjs').wakeFileSizes
 assert.deepEqual(Object.keys(sizes).sort(),expected.slice().sort())
 const names=new Set(expected),modelRoot=path.join(root,'qa-profile','Star Latitude','Speech','kws-v1')
 let now=100,reads=0
 function probe(p){
  reads++
  if(p===path.join(modelRoot,'wake-kws'))return {isDirectory:()=>true}
  if(!names.has(path.basename(p)))throw Error('missing')
  return {isFile:()=>true,size:sizes[path.basename(p)],nlink:1}
 }
 vm.runInNewContext(fs.readFileSync(file,'utf8'),{module:mod,__dirname:path.dirname(file),process:{resourcesPath:root},Date:{now:()=>now},require:n=>n==='node:fs'?{lstatSync:probe,readdirSync:()=>[...names]}:n==='./voice-wake-path.cjs'?{modelRoot:()=>modelRoot,plain(){}}:n==='node:child_process'?{}:req(n)})
 const engine=mod.exports.windowsEngine(true)
 assert.equal(engine.wakeInstalled(),true)
 for(const n of expected){
  names.delete(n);assert.equal(engine.wakeInstalled(),true)
  now+=2100;assert.equal(engine.wakeInstalled(),false,n)
  names.add(n);now+=2100;assert.equal(engine.wakeInstalled(),true)
 }
 const same=reads;for(let i=0;i<50;i++)assert.equal(engine.wakeInstalled(),true)
 assert.equal(reads,same)
}
async function ui(){
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(src,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--disable-sync','--mute-audio','--allow-file-access-from-files']})
 const errors=[],d=device({languages:{zh:'zh-CN',en:'en-US'}})
 let samples=0
 try{
  const p=await b.newPage({viewport:{width:860,height:600},reducedMotion:'reduce'})
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   const u=r.request().url()
   if(u.endsWith('/settings/bundle.js'))return r.fulfill({contentType:'text/javascript',body:text})
   return /^(file:|blob:|data:)/.test(u)?r.continue():r.abort()
  })
  await p.addInitScript(duty)
  await p.exposeFunction('reviewHost',()=>null)
  await p.exposeFunction('testCall',(cmd,arg)=>{
   assert.ok(['read','phrases','devices'].includes(cmd),cmd)
   return d.service.run(cmd,arg)
  })
  await p.addInitScript(()=>{
   window.latitude.voiceInput=(...args)=>window.testCall(...args)
   window.latitude.onVoiceInput=f=>window.showVoice=f
  })
  await p.goto(pathToFileURL(path.join(src,'index.html')).href)
  await p.evaluate(()=>document.fonts.ready)
  await p.keyboard.press('Escape')
  await p.locator('#pages>[data-page=voice]').click()
  await p.waitForSelector('#vc-live:not(:empty)')
  await p.waitForSelector('#vc-rows .vc-line',{state:'attached'})
  let seq=900
  for(const [lang,skin,width] of [['zh','glass',860],['en','glass',860],['zh','orbit',1280],['en','orbit',1280]]){
   await p.setViewportSize({width,height:730})
   await p.evaluate(([l,t])=>{window.settings.change('language',l);window.settings.change('theme',t);window.settings.change('glassTone','graphite')},[lang,skin])
   await p.waitForFunction(x=>document.querySelector('#vc-rows').dataset.tag===x,lang)
   const zh=lang==='zh'
   const show=async(phase,extras,rx,ex)=>{
    const state={...d.service.summary(),enabled:true,prefs:{manual:true,continuous:true,wakeBoost:true,lang},phase,scope:'desk',wakeInstalled:true,live:['listening','standby'].includes(phase),kws:'ready',sequence:++seq,...extras}
    const r=await p.evaluate(v=>{
     window.showVoice(v)
     const $=s=>document.querySelector('#vc-'+s)
     const overflow=[...document.querySelectorAll('#voice button,#vc-engine,#vc-hint,#vc-live,.vc-enhanced')].filter(n=>n.getClientRects().length&&n.clientWidth>0&&(n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+3)).map(n=>n.id||n.textContent.slice(0,25))
     return {live:$('live').textContent,engine:$('engine').textContent,overflow}
    },state)
    assert.match(r.live,rx)
    if(ex)assert.match(r.engine,ex)
    assert.deepEqual(r.overflow,[],lang+' '+phase+' '+r.overflow.join(','))
    samples++
   }
   await show('waiting',{scope:'away'},zh?/前台/:/Focus/)
   await show('waiting',{scope:'game'},zh?/游戏就绪/:/the game/)
   await show('starting',{kws:'loading'},zh?/准备中/:/Starting/,zh?/加载/:/Loading/)
   await show('standby',{kws:'unavailable',wakeInstalled:false},zh?/可以喊/:/Say/,/Windows/)
   await show('standby',{cue:'miss'},zh?/没听清/:/missed/i)
   await show('listening',{},zh?/直接说/:/command/)
   await show('standby',{},zh?/可以喊/:/Say/,zh?/增强正在/:/active/)
   assert.equal(await p.locator('#vc-boost').isChecked(),true)
   await p.locator('#vc-boost').uncheck()
   assert.match(await p.locator('#vc-live').innerText(),zh?/待确认/:/pending/i)
   // A fresh notification while navigating away must not grant a draft,
   // re-check the box, or render a stale helper state on return.
   await p.evaluate(()=>document.querySelector('#pages>[data-page]:not([data-page=voice])').click())
   await p.waitForSelector('#voice',{state:'hidden'})
   await p.evaluate(v=>window.showVoice(v),{...d.service.summary(),sequence:++seq,enabled:true,scope:'away',phase:'waiting',prefs:{manual:true,continuous:true,lang,wakeBoost:true},wakeInstalled:true})
   await p.locator('#pages>[data-page=voice]').click()
   await p.waitForSelector('#vc-boost')
   assert.equal(await p.locator('#vc-boost').isChecked(),false)
   assert.match(await p.locator('#vc-live').innerText(),zh?/待确认/:/pending/i)
   await p.locator('[data-vc=review]').click()
   assert.match(await p.locator('#vc-hint').textContent(),zh?/同意并开启/:/Allow and enable/)
   await p.locator('[data-vc=back]').click()
   await p.locator('#vc-boost').check()
   await show('ready',{prefs:{manual:true,lang,continuous:false}},zh?/喊名未开启/:/wake word off/i)
  }
  assert.deepEqual(errors,[])
  console.log('PASS presence 6/6 missing + cache. Voice status, approval, fit:',samples,'states, 4 profiles.')
 }finally{d.service.close();await b.close()}
}
presence()
ui().catch(e=>{console.error(e);process.exitCode=1})
