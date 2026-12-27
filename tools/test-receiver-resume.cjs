'use strict'
// Close the actual page (no sessionStorage) but keep one browser profile.
// Real loopback MobileHost, simulated WebViews and iOS, no game or microphone.
const assert=require('node:assert/strict')
const {chromium,webkit}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {nativeInvite}=require('../MERIDIAN-1.2/app/src/phone-mic.cjs')
const {createHash}=require('node:crypto')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const apple='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
const slot='star-latitude.021.resume',layout='star-latitude.layout.1'
const adapter={address:'127.0.0.1',netmask:'255.0.0.0'}
const useWebKit=process.env.SL_ENGINE==='webkit'
const cases=useWebKit?['Safari','Home']:['Android','Harmony','Safari','Home','AndroidBrowser']
const other=unit=>unit==='desktop'?'phone':'desktop'
let step='start'
async function until(fn,why){
 for(let i=0;i<160;i++){if(await fn())return;await delay(35)}
 throw Error('Timeout waiting for '+why)
}
async function run(browser,name,initial,check){
 const shell=name==='Android'||name==='Harmony'
 const ua=name==='Android'?'Android StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/33 StarLatitudeMic/2 StarLatitudeResume/1 StarLatitudeRemember/1':
     name==='Harmony'?'OpenHarmony 6 ArkWeb StarLatitudeResume/1'+(initial==='phone'?' StarLatitudeHarmony/1 StarLatitudeMic/2':''):
     name==='AndroidBrowser'?'Android 15 Chrome/136':name==='PC'?'Windows NT 10 Chrome/136':apple
 const ctx=await browser.newContext({userAgent:ua,locale:'zh-CN',isMobile:name!=='PC',hasTouch:name!=='PC',viewport:{width:844,height:390}})
 const events=[],signals=[],errors=[],attempts=[]
 let now=Date.now(),unit=initial
 const h=new MobileHost({clock:()=>now,change:e=>events.push(e),press:()=>errors.push('unexpected control'),permitted:()=>false,
   state:()=>({unit,kind:'connected',steady:true,demo:false,tour:false,displayPrefs:{language:'zh'}})})
 step=name+' '+unit+' init'
 await h.open(adapter,0)
 const origin=h.origin
 // A native callback can only convey the role or a reset, never the invitation.
 await ctx.route('**/.well-known/star-latitude-receiver/**',async r=>{
  const q=r.request(),action=q.url().split('/').pop()
  if(!shell||!['phone','desktop','clear'].includes(action)||q.method()!=='GET'||
     q.headers()['x-star-latitude-receiver']!=='1'||!q.url().startsWith(origin+'/'))errors.push('invalid native callback')
  signals.push(action);await r.fulfill({status:200,body:''})
 })
 async function page(home=name==='Home'){
  const p=await ctx.newPage()
  p.setDefaultTimeout(useWebKit?20000:10000)
  if(home)await p.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
  p.on('pageerror',e=>errors.push(e.name+' '+e.message.replace(/[\w-]{32,}/g,'[redacted]').slice(0,80)))
  p.on('websocket',s=>{
   let first=true
   s.on('framesent',({payload})=>{
    if(!first)return;first=false
    const auth=JSON.parse(payload)
    attempts.push([auth.resume?'resume':auth.pair?'pair':auth.requestInstall?'manual':'cookie',auth.expectedUnit])
   })
  })
  return p
 }
 async function see(p){
  try{
   await p.waitForFunction(u=>window.latitudeUnit===u&&!!window.SLStories&&!!window.mobileReady,unit)
   await p.evaluate(async()=>{await window.mobileReady})
  }catch(error){
   console.error(name,unit,events.slice(-5),errors.slice(-3),attempts.slice(-2),await p.evaluate(()=>({
    role:window.latitudeUnit,hidden:document.hidden,phase:document.getElementById('hint').textContent.slice(0,6),
    ready:!!window.mobileReady,stories:!!window.SLStories
   })).catch(()=>null))
   throw error
  }
  assert.ok(h.active&&!h.approval)
  assert.ok(await p.evaluate(()=>document.querySelector('#sl-role').hidden&&!location.hash.includes('pair=')))
  if(shell)await until(()=>signals.at(-1)===unit,'successful receiver callback')
 }
 async function scan(p){
  const code=h.invite()
  let url=code.url
  if(shell&&unit==='phone'){
   const dash=createHash('sha256').update('SL-DASHBOARD-V2\n'+code.key).digest().subarray(0,24).toString('base64url')
   assert.ok(nativeInvite(dash,code.key));url=origin+'/#pair='+dash
  }
  await p.goto(url+(shell?'&sl-device='+unit:''))
  if(!shell&&name!=='PC'){
   await p.locator('#sl-as-'+(unit==='desktop'?'panel':'phone')).tap()
   await p.locator('#sl-role-connect').tap()
  }
  await see(p)
  const stored=await p.evaluate(([slot,layout])=>{
   const v=JSON.parse(localStorage.getItem(slot))
   return {fields:v&&Object.keys(v).sort().join(),unit:v?.unit,remaining:v?.until-Date.now(),
      qr:location.hash.includes('pair=')||JSON.stringify(localStorage).includes('pair='),pref:localStorage.getItem(layout)}
  },[slot,layout])
  assert.ok(!stored.qr)
  if(name==='PC'){assert.equal(stored.fields,null);return}
  assert.equal(stored.fields,'key,unit,until')
  assert.equal(stored.unit,unit)
  assert.ok(stored.remaining>0&&stored.remaining<=43200000)
  assert.ok(await p.evaluate(([s,t])=>JSON.parse(localStorage.getItem(s)).key!==t,[slot,code.key]))
  if(!shell)assert.equal(stored.pref,unit)
 }
 async function close(p){
  await p.close()
  await until(()=>!h.active,'idle')
 }
 async function open(p,chosen=unit){
  await p.goto(origin+'/'+(shell?'#sl-device='+chosen+'&sl-resume=1':''))
 }
 try{
  await check({h,ctx,events,signals,attempts,origin,page,scan,see,open,close,shell,
    tick:time=>{now+=time},swap:()=>{unit=other(unit);h.send('mode',{swapTo:unit})}})
  assert.deepEqual(errors,[])
  console.log('PASS',name,initial,step)
 }finally{await ctx.close();h.stop()}
}
async function main(){
 const browser=useWebKit?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
  for(const name of cases)for(const unit of ['phone','desktop']){
   if(useWebKit&&process.env.SL_TRACE_RECEIVER)console.log('Start',name,unit)
   await run(browser,name,unit,async({h,signals,attempts,page,scan,see,open,close,shell,tick,swap})=>{
    step='cold launch + background + swap + leave'
    const p=await page();await scan(p)
    const session=h.session
    await p.evaluate(()=>dispatchEvent(new Event('pagehide')))
    await until(()=>!h.active,'page hidden')
    await p.evaluate(()=>dispatchEvent(new Event('pageshow')))
    await until(()=>h.active,'page visible')
    await see(p);await close(p)
    tick(11*3600000)
    const q=await page();await open(q);await see(q)
    assert.ok(h.session===session)
    assert.deepEqual(attempts.at(-1),['resume',unit])
    assert.ok(!attempts.some(([k])=>k==='manual'))
    swap();await see(q)
    await close(q)
    const r=await page();await open(r);await see(r)
    assert.deepEqual(attempts.at(-1),['resume',other(unit)])
    await r.evaluate(()=>document.getElementById('leave').click())
    await until(()=>!h.session,'sign out')
    if(shell)await until(()=>signals.at(-1)==='clear','native reset')
    assert.equal(await r.evaluate(s=>localStorage.getItem(s)===null,slot),true)
    await close(r)
    const t=await page();await open(t)
    if(!shell){
     await t.waitForSelector('#sl-role')
     assert.equal(await t.locator('#sl-as-'+(unit==='phone'?'panel':'phone')).getAttribute('aria-pressed'),'true')
    }
    assert.ok(!h.active&&!h.approval)
   })
  }
  for(const [name,scenario] of [['Android','pc-restart'],['Harmony','expired'],['Safari','replacement'],['Home','pc-restart']]){
   if(useWebKit&&!cases.includes(name))continue
   await run(browser,name,'desktop',async({h,tick,signals,page,scan,open,close,shell,attempts})=>{
    step=scenario
    const p=await page();await scan(p);await close(p)
    if(scenario==='expired')tick(43200001)
    if(scenario==='pc-restart'){const port=h.port;h.stop();await h.open(adapter,port)}
    let current
    if(scenario==='replacement'){
     const fresh=await browser.newPage()
     await fresh.goto(h.invite().url+'&sl-device=desktop')
     await until(()=>h.active,'replacement');current=h.peer
    }
    h.invite()
    const q=await page();await open(q)
    if(shell)await until(()=>signals.at(-1)==='clear','host rejected saved session')
    else await q.waitForSelector('#sl-role')
    assert.ok((current?h.peer===current:!h.active)&&!h.approval&&h.ticket())
    assert.equal(attempts.at(-1)[0],'resume')
    assert.ok(await q.evaluate(s=>!localStorage.getItem(s),slot))
    if(shell){
     await q.locator('#recover').click()
     await until(()=>h.approval,'user-requested confirmation')
     assert.ok(!h.active)
     assert.ok(h.decision(true,h.approval.code))
     await until(()=>h.active&&signals.at(-1)==='desktop','manual reconnect')
    }
   })
  }
  await run(browser,'Safari','desktop',async({h,ctx,page,scan,see,open,close,attempts})=>{
   step='iOS first Home Screen launch (one-use cookie, no storage)'
   const p=await page();await scan(p)
   await p.evaluate(()=>localStorage.clear());await close(p)
   const home=await page(true);await open(home);await see(home)
   assert.equal(attempts.at(-1)[0],'cookie')
   assert.ok(!h.session.install)
   await close(home)
   const again=await page(true);await open(again);await see(again)
   assert.deepEqual(attempts.at(-1),['resume','desktop'])
  })
  if(!useWebKit)await run(browser,'Android','phone',async({h,signals,origin,page,scan,open,close,attempts})=>{
   step='wrong slot, corrupt record, expired record, manual approval only on request'
   const p=await page();await scan(p);await close(p)
   h.invite()
   const kept=h.session
   for(const variant of ['wrong','corrupt','expired','future','blocked']){
    const count=signals.length,q=await page()
    if(variant==='blocked')await q.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('denied')}}))
    else if(variant!=='wrong')await q.addInitScript(([s,mode])=>{
     localStorage.setItem(s,mode==='corrupt'?'{':JSON.stringify({unit:'phone',key:'a'.repeat(32),until:Date.now()+(mode==='future'?90000000:-1)}))
    },[slot,variant])
    await open(q,variant==='wrong'?'desktop':'phone')
    await until(()=>signals.length>count,'reset')
    assert.equal(signals.at(-1),'clear')
    assert.ok(h.session===kept&&!h.active&&!h.approval&&h.ticket())
    await close(q)
   }
   assert.equal(attempts.length,1)
   const manual=await page();await manual.goto(origin+'/#sl-device=phone')
   // The host may see approval before Chromium reports the outgoing frame.
   await until(()=>h.approval&&attempts.length>1,'manual compare and observed request')
   assert.equal(attempts.at(-1)[0],'manual')
  })
  await run(browser,'Safari','phone',async({h,page,scan,see,open,attempts})=>{
   step='new tab and fresh QR precedence'
   const p=await page();await scan(p)
   const old=h.session
   const q=await page();await open(q);await see(q)
   await p.waitForSelector('#sl-role')
   assert.ok(h.session===old&&await q.evaluate(s=>!!localStorage.getItem(s),slot))
   const r=await page();await scan(r)
   assert.equal(attempts.at(-1)[0],'pair')
   assert.ok(h.session!==old)
   await q.waitForSelector('#sl-role')
   assert.ok(await r.evaluate(s=>!!localStorage.getItem(s),slot))
  })
  await run(browser,'PC','desktop',async({page,scan})=>{
   step='ordinary desktop tabs keep no durable credential'
   await scan(await page())
  })
 }finally{await browser.close()}
}
main().catch(e=>{console.error('FAIL',step,String(e.stack||e).replace(/pair=[^ &\n]+/g,'[redacted]').slice(0,650));process.exitCode=1})
