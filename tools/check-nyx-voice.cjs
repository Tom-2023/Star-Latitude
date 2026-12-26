'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'), fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const app=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const {MobileHost}=require(path.join(app,'mobile-host.cjs'))
const pass=async()=>{
 const output=path.resolve(__dirname,'../out/qa1226')
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']})
 const host=new MobileHost({permitted:()=>false,press:async()=> 'DENIED',change:()=>{},state:()=>({unit:'desktop',demo:false,kind:'connected',tour:false,displayPrefs:{language:'zh'}})})
 let errors=[]
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>errors.push(String(err)))
  await page.goto(pathToFileURL(path.join(output,'../本轮逐项交付.html')).href)
  await page.locator('[data-items]').first().click()
  assert.ok(await page.locator('article:visible').count()>=3)
  await page.locator('nav button').first().click()
  assert.ok(await page.locator('article:visible').count()>=97)
  const prepare=async page=>{
   await page.addInitScript(()=>{
    let Base=window.Audio
    window.Audio=class extends Base{constructor(){super();window.lastVoice=this}}
   })
  }
  const test=async(page,src,suffix)=>{
   await page.evaluate(()=>{
    window.F=window.SLMissionFilm.mount(document.body,{id:'nyx',steady:true})
   })
   const cmd=type=>page.locator('.sl-mission-film [data-cmd='+type+']')
   const read=()=>page.evaluate(()=>[F.time,window.lastVoice?.currentTime,lastVoice.paused,lastVoice.error?.code])
   await page.waitForFunction(()=>window.lastVoice?.currentTime>.32,null,{timeout:8000})
   let a=await read();assert.ok(Math.abs(a[0]-a[1]*1000)<180,JSON.stringify(a))
   await cmd('pause').evaluate(el=>el.click())
   const held=await read()
   assert.ok(held[2])
   await page.waitForTimeout(220)
   assert.deepEqual(held,await read())
   await page.evaluate(()=>F.jump(19600,false))
   await page.waitForFunction(()=>lastVoice.currentTime>19.78&&!lastVoice.paused)
   let b=await read();assert.ok(Math.abs(b[0]-b[1]*1000)<200,JSON.stringify(b))
   await cmd('voice').evaluate(el=>el.click())
   assert.equal((await read())[2],true)
   await cmd('voice').evaluate(el=>el.click())
   await page.waitForFunction(()=>lastVoice.currentTime>20&&!lastVoice.paused)
   await page.evaluate(()=>F.jump(34250,true))
   await page.waitForTimeout(100)
   let x=await page.evaluate(()=>[...document.querySelectorAll('.sfm-bar button,.sfm-bar input,.sfm-time')].map(el=>{let r=el.getBoundingClientRect();return [r.x,r.right,r.width]}))
   assert.ok(x.every((r,i)=>r[0]>=0&&r[1]<=page.viewportSize().width&&r[2]>=22&&(!i||r[0]>=x[i-1][1]-1)),JSON.stringify(x))
   await page.screenshot({path:path.join(output,'nyx-voice-controls-'+suffix+'.png')})
   await page.evaluate(()=>F.close(true))
   assert.ok(await page.evaluate(()=>lastVoice.paused&&!lastVoice.hasAttribute('src')))
   console.log('PASS',suffix,'voice, pause/resume, jump, mute, unmount, clock error ms',Math.round(Math.abs(a[0]-a[1]*1000)),Math.round(Math.abs(b[0]-b[1]*1000)))
  }
  await prepare(page)
  const folder=path.join(app,'renderer')
  const stub=path.join(output,'nyx-voice-local-test.html')
  fs.writeFileSync(stub,'<!doctype html><meta charset="utf-8"><base href="'+pathToFileURL(folder+path.sep).href+'"><link rel="stylesheet" href="v5/mission-film.css"><body><script src="v5/mission-film.js"></script><script src="v5/mission-film-nyx.js"></script></body>')
  await page.goto(pathToFileURL(stub).href)
  await test(page,folder,'local')
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  const api=host.origin+'/v5/nyx-mira.mp3'
  assert.notEqual((await fetch(api)).status,200)
  const mobile=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
  await prepare(mobile)
  await mobile.goto(host.invite().url)
  await mobile.waitForFunction(()=>window.SLMissionFilm)
  let res=await fetch(api,{headers:{Range:'bytes=101-157'}})
  assert.equal(res.status,206)
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),fs.readFileSync(path.join(folder,'v5/nyx-mira.mp3')).subarray(101,158))
  assert.equal((await fetch(api,{headers:{Range:'bytes=99999999-'}})).status,416)
  await test(mobile,host.origin,'remote')
  if(errors.length)throw errors[0]
 }finally{host.stop();await browser.close()}
}
pass().catch(e=>{console.error(e);process.exitCode=1})
