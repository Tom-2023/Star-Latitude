'use strict'
// Simulated, read-only handset. No connection to a desktop app, game or controls.
const {launch,fixture}=require('./test-replay-platform.cjs')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {shipProfile}=require('../MERIDIAN-1.2/app/src/telemetry/ship-profile.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out=path.resolve(__dirname,'../out/qa1226/tour-touch')
fs.mkdirSync(out,{recursive:true})
const profiles=[[820,360],[360,820],[902,800],[800,902],[320,320],[1536,640]],reports=[],errors=[]
async function check(browser,lang,[width,height]){
 const id=[width,height,lang].join('-'),en=lang==='en',page=await browser.newPage({
  viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:en?'en-US':'zh-CN',reducedMotion:en?'reduce':'no-preference'})
 page.setDefaultTimeout(5200)
 const prefs={boot:0,language:lang,instruments:en?'simple':'plus',phonePage:'auto',pixelShift:false}
 const m=fixture(),key=en?'RSI_Polaris':'DRAK_Clipper',seed={name:key,className:key}
 m.ship={...seed,...shipProfile(seed)}
 m.context.doorLock='UNLOCKED'
 m.flight.ifcs.canCouple=true
 let seq=0,clock=null
 const host=new MobileHost({permitted:()=>false,press:async()=>{errors.push(id+' control signal');return 'DENIED'},
  state:()=>({unit:'phone',kind:'connected',demo:false,tour:false,displayPrefs:prefs})})
 const tick=()=>{m.timestamp=Date.now();m.frameSeq=++seq;if(host.active)host.frame(m)}
 page.on('pageerror',e=>errors.push(id+' '+e.message.split('#')[0].slice(0,108)))
 page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(id+' '+e.text().split('#')[0].slice(0,108))})
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  clock=setInterval(tick,65)
  await page.goto(host.invite().url)
  await page.waitForSelector('#link.ready',{state:'attached',timeout:8200})
  host.send('status',{kind:'connected',paired:true})
  await page.locator('.cockpit:visible').first().waitFor()
  await page.locator('#phone-menu[data-first-use]').waitFor()
  await page.waitForTimeout(540)
  const result=await page.evaluate(()=>{
   const tip=document.getElementById('menu-tip'),menu=document.getElementById('phone-menu')
   const css=getComputedStyle(tip),box=tip.getBoundingClientRect()
   const visual=css.clipPath==='none'&&css.display!=='none'&&css.visibility!=='hidden'&&+css.opacity>0&&box.width>0
   const overlap=visual?[...document.querySelectorAll('#phone-strip [data-key],#phone-strip [data-door-action],.system-line>span,.repair,.system-line button')].filter(n=>{
    const b=n.getBoundingClientRect()
    return b.height&&b.width&&b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top
   }).map(n=>n.id||n.className):[]
   return {cue:tip.textContent,label:tip.getAttribute('aria-label'),active:!tip.hidden&&menu.hasAttribute('data-first-use'),role:tip.role,live:tip.getAttribute('aria-live'),visual,clickThrough:css.pointerEvents==='none',box:[box.x,box.y,box.width,box.height],overlap,
    clip:css.clipPath,display:css.display,terminal:document.querySelector('.system-line').getBoundingClientRect().toJSON()}
  })
  reports.push({...result,id})
  console.log(id,result.active,result.visual,result.cue,result.label,result.overlap,result.box.map(Math.round))
  await page.screenshot({path:path.join(out,'tip-'+id+'.png')})
  // Simulate a full footer after a long translated status arrives.
  if(width===320){
   await page.evaluate(()=>{
    const line=document.querySelector('.system-line')
    line.firstElementChild.style.position='absolute'
    line.firstElementChild.style.width='100vw'
    line.firstElementChild.style.left='0'
   })
   await page.waitForTimeout(140)
   const fallback=await page.evaluate(()=>{
    const n=document.getElementById('menu-tip')
    return !n.hidden&&getComputedStyle(n).clipPath!=='none'&&n.getAttribute('aria-label')?.length>0&&
     document.getElementById('phone-menu').hasAttribute('data-first-use')
   })
   reports.at(-1).overflowFallback=fallback
   if(!fallback)errors.push(id+' no overflow fallback')
  }
  if(width===820){
   await page.touchscreen.tap(...await page.locator('#phone-menu').evaluate(n=>{const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}))
   await page.locator('#actions:visible').waitFor()
  }else if(width===902)await page.keyboard.press('Tab')
  else if(width===800)await page.setViewportSize({width:902,height:800})
  else if(width===1536)await page.waitForTimeout(2010)
  else await page.touchscreen.tap(10,Math.floor(height/3))
  await page.waitForTimeout(150)
  if(!await page.evaluate(()=>document.getElementById('menu-tip').hidden&&!document.getElementById('phone-menu').hasAttribute('data-first-use')))errors.push(id+' cue did not close')
  if(width>=820&&!result.visual)errors.push(id+' unexpectedly hidden with a wide footer')
  if(!result.active||!result.clickThrough||result.role!=='status'||result.live!=='polite'||!result.label?.includes(en?'display options':'显示选项')||result.overlap.length)errors.push(id+' cue geometry or accessibility issue')
 }catch(e){errors.push(id+' '+e.message.split('#')[0].slice(0,142))}
 finally{clearInterval(clock);host.stop();await page.close()}
}
async function main(){
 const browser=await launch()
 try{for(const lang of ['zh','en'])for(const profile of profiles)await check(browser,lang,profile)}
 finally{await browser.close();fs.writeFileSync(path.join(out,'tip.json'),JSON.stringify({reports,errors},null,2))}
 assert.deepEqual(errors,[])
 assert.equal(reports.length,profiles.length*2)
}
main().catch(e=>{console.error(String(e.message).slice(0,720));process.exitCode=1})
