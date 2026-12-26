'use strict'
// Controlled loopback only. No real pairing codes in pictures or logs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const out=process.env.SL_QA_CAPTURE||path.resolve(__dirname,'../out/qa1226')
const uaApple='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function main(){
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 const errors=[],hosts=[],views=[[320,568],[390,844],[440,956],[844,390],[926,428],[1024,768],[768,1024],[638,638]]
 function host(unit){
  let h=new MobileHost({permitted:()=>false,press:()=>{throw Error('unexpected action')},change:()=>{},state:()=>({unit,demo:false,steady:true,tour:false,kind:'connected',displayPrefs:{language:'zh'}})})
  h.assignLayout=next=>{unit=next;h.send('mode',{demo:false,swapTo:next})}
  hosts.push(h);return h
 }
 const phone=host('phone'),desktop=host('desktop')
 try{
  for(const h of hosts)await h.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  const client=async(opts={},standalone=false)=>{
   const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',userAgent:uaApple,hasTouch:true,isMobile:true,...opts})
   page.setDefaultTimeout(6500)
   if(standalone)await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
   page.on('pageerror',e=>errors.push(String(e).slice(0,108)))
   return page
  }
  async function verify(page,unit){
   await page.waitForFunction(u=>window.latitudeUnit===u&&!!window.SLStories,unit)
   assert.equal(await page.evaluate(()=>location.hash.includes('pair=')),false)
   assert.equal(await page.evaluate(()=>document.querySelector('#sl-role').hidden),true)
  }
  let count=0
  for(let locale of ['zh-CN','en-US']){
   let p=await client({locale})
   await p.goto(phone.invite().url)
   for(const [w,h] of views) {
    await p.setViewportSize({width:w,height:h});await wait(80)
    for(const mode of ['phone','panel']){
     const but=p.locator('#sl-as-'+mode)
     await but.tap()
     assert.equal(await but.getAttribute('aria-pressed'),'true')
     const layout=await p.evaluate(()=>{
      const roles=[...document.querySelectorAll('#sl-role button,#sl-role-connect')]
      return roles.every(r=>r.clientWidth>=90&&r.scrollWidth<=r.clientWidth+1&&r.getBoundingClientRect().x>=0&&r.getBoundingClientRect().right<=innerWidth)&&document.querySelector('#sl-role-connect').getBoundingClientRect().bottom<=innerHeight
     })
     assert.ok(layout,locale+' '+w+'x'+h+' '+mode);count++
     if(locale==='zh-CN'&&((w===390&&mode==='phone')||(w===844&&mode==='panel'))){
      await wait(250)
      await p.screenshot({path:path.join(out,'iphone-role-'+mode+'.png')})
     }
    }
   }
   await p.close()
  }
  const p=await client()
  await p.goto(phone.invite().url)
  assert.equal(await p.locator('#sl-as-phone').getAttribute('aria-pressed'),'true')
  assert.ok(!phone.active&&!phone.approval)
  await p.locator('#sl-as-panel').tap();await p.locator('#sl-role-connect').tap()
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('不一致'))
  assert.ok(phone.ticket()&&!phone.active&&!phone.approval)
  await p.locator('#sl-as-phone').tap()
  await p.locator('#sl-role-connect').tap()
  await verify(p,'phone')
  const hp=await client({},true)
  await hp.goto(desktop.invite().url)
  await hp.locator('#sl-as-panel').tap();await hp.locator('#sl-role-connect').tap()
  await verify(hp,'desktop')
  assert.ok(phone.active&&desktop.active)
  await hp.reload();await verify(hp,'desktop')
  phone.assignLayout('desktop');desktop.assignLayout('phone')
  await verify(hp,'phone');await verify(p,'desktop')
  await hp.reload();await verify(hp,'phone')
  phone.assignLayout('phone');desktop.assignLayout('desktop')
  await verify(hp,'desktop');await verify(p,'phone')
  await hp.close();await p.close()
  for(const [name,h,unit] of [['phone',phone,'phone'],['display',desktop,'desktop']]){
   let and=await client({userAgent:'Android 15 StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/28'})
   await and.goto(h.invite().url+'&sl-device='+unit)
   await verify(and,unit)
   const other=unit==='phone'?'desktop':'phone'
   h.assignLayout(other);await verify(and,other)
   h.assignLayout(unit);await verify(and,unit)
   await and.close()
   let hm=await client({userAgent:'Mozilla/5.0 (OpenHarmony 6) ArkWeb'})
   h.invite()
   await hm.goto(h.origin+'/#sl-device='+unit)
   await hm.waitForFunction(()=>/\d{6}/.test(document.querySelector('#link').innerText.replace(/\s+/g,'')))
   assert.ok(h.approval&&!h.active)
   assert.ok(h.decision(true,h.approval.code))
   await verify(hm,unit)
   await hm.close()
   console.log('PASS native QR + native PC confirm',name)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',count,'layout x language x modes; QR preservation, mismatch, two slots, standalone resume, no actions')
 }finally{hosts.forEach(h=>h.stop());await browser.close()}
}
main().catch(e=>{console.error(String(e.stack||e).replace(/pair=[^\s]+/g,'pair=(hidden)'));process.exitCode=1})
