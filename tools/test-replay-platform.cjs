'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const panelSrc=path.resolve('MERIDIAN-1.2/app/src'),out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226')
const {serve}=require('../star-big-title-0.3.0/src/replay-player.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const profile=require(path.join(panelSrc,'telemetry/ship-profile.cjs')).shipProfile
const folder=path.join(out,'replay-fixture')
fs.mkdirSync(folder,{recursive:true})
function fixture(){
 const vessel={className:'RSI_Polaris',name:'RSI Polaris'}
 const ship={...vessel,...profile(vessel)}
 return {source:'live',flags:{hasVehicle:true,landed:false,onFoot:false},ship,frameSeq:1,timestamp:Date.now(),bootAt:Date.now()-40000,
  flight:{speedMps:242,altitude:1640,radarAltitude:1278,masterMode:'NAV',heading:74,gForce:1.3,ifcs:{coupled:true,gSafe:true}},
  context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'},role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'FLIGHT',menuOpen:false,
  lights:false,vtol:'RETRACTED',power:{main:true,engine:true,shield:true,weapon:true}},resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},
  location:{map:{system:'stanton',body:'Crusader',place:'Orison',zh:'奥里森',level:'city'}},weapons:{list:[{powered:true,ready:true}],countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},telemetry:{serverFps:24,ping:42}}
}
async function simulated(mode='both'){
 const m=fixture()
 let t=0
 const r=store.recorder({folder,panelSrc,clock:()=>t})
 r.start(mode)
 const phone={form:'phone',page:'home',w:926,h:428,pin:'auto',edition:'plus',lang:'zh',boot:0}
 const desk={...phone,form:'desktop',w:1366,h:768}
 for(;t<12000;t+=100){
  if(t===1200){phone.page='combat';r.event('phone',{action:{key:'panel',x:630,y:155}})}
  if(t===2300){desk.page='cargo';r.event('desktop',{action:{key:'panel',x:824,y:155}})}
  if(t===4100){phone.page='home';phone.atlas='plan';phone.deck=1}
  if(t===5100)phone.atlas='arms'
  if(t===6100)phone.atlas='cargo'
  if(t===7100){delete phone.atlas;delete phone.deck;desk.page='home';desk.fullMap=true}
  if(t===9300){delete desk.fullMap;desk.pin='mining';desk.page='work'}
  r.event('phone',phone);r.event('desktop',desk)
  m.timestamp+=100;m.flight.speedMps=235+t/65;m.flight.heading=(70+t/55)%360
  r.frame(m,3);r.tick()
 }
 await r.stop();return r.latest()
}
async function viewer(browser,file,run){
 const archive=await store.open(file,panelSrc)
 const project=serve({archive,panelSrc,zh:true})
 const server=http.createServer(async(req,res)=>{
  try{
   const {body,status,headers}=await project(req.url)
   res.writeHead(status,headers);res.end(body)
  }catch{res.writeHead(500);res.end()}
 })
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)})
 const host='http://127.0.0.1:'+server.address().port,errors=[],requests=[],websockets=[]
 const page=await browser.newPage({viewport:{width:1600,height:740},deviceScaleFactor:1})
 page.setDefaultTimeout(5200)
 page.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,210));errors.push(e.message)})
 page.on('request',r=>{requests.push(r.url());if(!r.url().startsWith(host+'/'))errors.push('External request')})
 page.on('websocket',()=>websockets.push(1))
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){console.log(m.text().slice(0,170));errors.push(m.text().slice(0,88))}})
 page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('favicon.ico'))errors.push('asset '+r.status()+' '+new URL(r.url()).pathname)})
 try{
  await page.goto(host)
  await page.locator('#opening').waitFor({state:'hidden'})
  await run(page,archive.info)
  assert.deepEqual(websockets,[])
  assert.ok(!requests.some(x=>/\.(?:mp3|wav|ogg)(?:$|[?#])/i.test(x)),'state replay never fetches audio')
  for(const frame of page.frames().slice(1)){
   const muted=await frame.evaluate(()=>!window.SLReview||
    ['audioEnabled','briefingVoice','tourVoice','phoneSound'].every(k=>window.latitudePrefs?.[k]===false))
   assert.ok(muted,'live audio defaults must never leak into replay')
  }
  assert.ok(!requests.some(x=>x.includes('mobile.js')||x.includes('replay-probe.js')))
  assert.deepEqual([...new Set(errors)],[])
 }finally{await page.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await archive.close()}
}
async function launch(){
 return chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
}
module.exports={launch,viewer,simulated,fixture,panelSrc,out,folder}
if(require.main===module)(async()=>{
 const browser=await launch()
 try{
  const file=await simulated()
  await viewer(browser,file,async(page,info)=>{
   const act=async t=>{
    await page.locator('#time').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))},t)
    await page.waitForFunction(()=>[...document.querySelectorAll('iframe')].every(n=>n.contentWindow?.SLReview?.frames&&n.contentDocument.querySelector('.cockpit')?.dataset.page),null,{timeout:4500})
    await page.waitForTimeout(850)
    if(process.env.SL_SNAPS)await page.screenshot({path:path.join(out,'replay-'+t+'.png')})
    return page.evaluate(()=>[...document.querySelectorAll('iframe')].map(n=>{
     const q=s=>n.contentDocument.querySelector(s),hud=q('.cockpit')
     return [hud?.dataset.page,q('.sl-atlas:not([hidden])')?.dataset.view||'',!!q('.map-detail:not([hidden])'),hud?.dataset.pin,hud?.dataset.desktopPage,n.contentWindow.latitudePrefs?.desktopPage,!!q('#phone-map'),n.contentWindow.__monitorStats?.id,n.contentWindow.__monitorStats?.stale,n.contentWindow.SLReview?.frames]
    }))
   }
   await page.waitForTimeout(440)
   await page.click('#play')
   for(const [t,phone,deck,desktop,map] of [[650,'home','','home'],[1640,'combat','','home'],[3300,'combat','','cargo'],[4500,'home','plan','cargo'],[5500,'home','arms','cargo'],[6500,'home','cargo','cargo'],[7500,'home','','home',true],[9900,'home','','work'],[11700,'home','','work']]){
    const [a,b]=await act(t)
    assert.deepEqual([a[0],a[1],b[0],b[2]],[phone,deck,desktop,!!map],'display at '+t)
    assert.ok(!a[8]&&!b[8]&&a[9]&&b[9])
    if(t>=9900)assert.equal(b[3],'mining')
   }
   console.log('timeline',info.mode,info.length)
  })
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
