'use strict'
// Isolated WebView protocol test against MobileHost. No real pairing or
// signing material, external traffic, device permissions, or telemetry.
const {launch}=require('../../tools/test-replay-platform.cjs')
const {MobileHost}=require('../../MERIDIAN-1.2/app/src/mobile-host.cjs')
const ua='Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/28'
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let checks=0,stage='start'
function check(value){if(!value)throw new Error(stage);checks++}
async function task(b,unit,build){
 let external=0,controls=0
 const opposite=unit==='phone'?'desktop':'phone'
 const host=new MobileHost({permitted:()=>false,press:()=>{controls++;return 'DENIED'},
  state:()=>({unit,kind:'waiting_game',demo:false,tour:false,displayPrefs:{language:'zh',boot:-1,theme:'orbit',pixelShift:false}})})
 const tabs=[]
 const newTab=async()=>{
  const page=await b.newPage({locale:'zh-CN',hasTouch:true,userAgent:ua.replace(/Build\/28$/,"Build/"+build+(build>=30?" StarLatitudeMic/2":"")+(build>=33?" StarLatitudeResume/1 StarLatitudeRemember/1":"")+(build>=34?" StarLatitudeReports/1":"")),viewport:{width:390,height:844}})
  tabs.push(page)
  page.setDefaultTimeout(4800)
  page.on('request',r=>{if(!r.url().startsWith(host.origin+'/'))external++})
  await page.route('**/*',route=>{
   const url=route.request().url()
   if(!url.startsWith(host.origin+'/'))return route.abort()
   // Android DeviceProof only lives inside a real Activity. Simulate its
   // documented unavailable result without any synthetic authentication.
   if(url.includes('/.well-known/star-latitude-proof/'))return route.fulfill({status:403,body:''})
   return route.continue()
  })
  return page
 }
 const status=async p=>{
  await p.waitForSelector('#link.ready',{state:'attached'})
  check(await p.evaluate(role=>window.latitudeUnit===role&&location.hash==='#sl-device='+role,unit))
  check(host.active&&host.session.androidCode===build)
  check(!host.session.verified&&host.session.nativeProof===false)
 }
 try{
  stage=unit+' ready'
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  const active=await newTab()
  const invitation=host.invite()
  stage=unit+' QR'
  await active.goto(invitation.url+'&sl-device='+unit)
  await status(active)
  check(!host.ticket())
  const peer=host.peer
  stage=unit+' incorrect role'
  const wrong=await newTab()
  const unused=host.invite()
  await wrong.goto(unused.url+'&sl-device='+opposite)
  await wrong.waitForFunction(()=>/需要.+地址|address needed/i.test(document.body.innerText))
  check(host.active&&host.peer===peer&&host.ticket()===unused&&!host.approval)
  check(await wrong.evaluate(()=>!location.hash.includes('pair=')))
  await wrong.close()
  stage=unit+' resume'
  await active.reload()
  await status(active)
  const kept=host.peer
  stage=unit+' manual'
  host.invite()
  const manual=await newTab()
  await manual.goto(host.origin+'/#sl-device='+unit)
  for(let i=0;i<60&&!host.approval;i++)await wait(45)
  check(host.approval&&host.active&&host.peer===kept)
  const code=host.approval.code
  check(/^\d{6}$/.test(code))
  await manual.waitForFunction(n=>document.body.innerText.replace(/\s/g,'').includes(n),code)
  check(!host.decision(true,'invalid')&&host.active&&host.peer===kept)
  check(host.decision(true,code))
  await status(manual)
  check(host.peer!==kept&&!host.approval)
  check(!external&&!controls)
 }finally{
  for(const tab of tabs)if(!tab.isClosed())await tab.close().catch(()=>{})
  host.stop()
 }
}
;(async()=>{
 const b=await launch()
 try{for(const build of [28,29,30,31,32,33,34])for(const role of ['phone','desktop'])await task(b,role,build)}
 finally{await b.close()}
 console.log('PASS',checks,'Android protocol assertions (loopback, simulated WebView)')
})().catch(()=>{console.error('FAIL',stage);process.exitCode=1})
