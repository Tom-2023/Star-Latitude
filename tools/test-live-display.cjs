'use strict'
// Isolated UI regression. The desktop receives simulated preload events.
// The phone uses a real local MobileHost on loopback. Never contact the game.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../MERIDIAN-1.2/app'),'src')
const {MobileHost}=require(path.join(root,'mobile-host.cjs'))
const {walkingArea}=require(path.join(root,'telemetry/flight-model.cjs'))._internals
const Statements=require(path.join(root,'renderer/v5/statement.js'))
const out=process.env.SL_QA_CAPTURE
if(out)fs.mkdirSync(out,{recursive:true})
function flight(){
 let model={source:'live',flags:{hasVehicle:true,landed:false},ship:{name:'RSI Constellation Andromeda',manufacturer:'Roberts Space Industries',makerKey:'rsi',role:'Medium Freight / Gun Ship',cargoScu:96},flight:{speedMps:268,altitude:1480,radarAltitude:1240,masterMode:'NAV',heading:75},context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'}},resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},location:{map:{system:'stanton',body:'Crusader',place:'Orison'}},weapons:{countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},telemetry:{serverFps:24,ping:42}};
 model.flags={hasVehicle:true,landed:true,onFoot:false}
 const c=model.context={...model.context,role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'FLIGHT',menuOpen:false,
 lights:false,vtol:'RETRACTED',gear:'DEPLOYED',door:'CLOSED',doorLock:'UNLOCKED',power:{main:false,engine:false,shield:true,weapon:true},armistice:false}
 model.flight.speedMps=0;model.flight.altitude=0;model.flight.radarAltitude=0;model.flight.ifcs={coupled:true,gSafe:true}
 model.ship={name:'RSI Polaris',makerKey:'rsi',nameZh:'北极星',nameEn:'Polaris',manufacturer:'Roberts Space Industries',role:'Corvette',cargoScu:576}
 const time=m=>new Date(2026,11,20,19,m).getTime()
 model.wallet={start:time(0),at:time(30),total:'128500',rowCount:2,rows:[[time(22),'-3500','128500'],[time(8),'12000','132000']]}
 return model
}
function walk(area){
 const f=flight()
 f.flags={hasVehicle:false,onFoot:true}
 f.context={game:'IN_GAME',motion:'ON_FOOT',op:'',role:''}
 f.ship=null;f.flight=null;f.defense={};f.location={map:{system:'nyx',stationId:'AsteroidClusterBase_Nyx_Social_Keeger_001',body:'Keeger Cluster',place:area,zh:'人民服务空间站 阿尔法'},walkingArea:walkingArea({hierarchy:[{displayName:area}]})}
 return f
}
async function check(browser,phone){
 let model=flight(),seq=0,timer,host
 const mini=process.env.SL_LOCAL_SUITE==='mini7'
 const page=await browser.newPage(mini?{viewport:{width:1133,height:744},deviceScaleFactor:2,isMobile:true,hasTouch:true,
  userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',locale:'zh-CN'}:{viewport:phone?{width:926,height:428}:{width:1366,height:768},deviceScaleFactor:process.env.SL_LOCAL_SUITE==='redmi'?3:1,hasTouch:phone})
 if(mini)await page.addInitScript(()=>{
  Object.defineProperty(navigator,'platform',{value:'MacIntel'})
  Object.defineProperty(navigator,'maxTouchPoints',{value:5})
  Object.defineProperty(navigator,'standalone',{value:true})
 })
 const errors=[],events=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,270))})
 page.on('console',e=>{if(e.type()==='error'&&/STAR LATITUDE/i.test(e.text())){errors.push(e.text().slice(0,180));console.log(errors.at(-1))}})
 page.setDefaultTimeout(4500)
 const wait=t=>page.waitForTimeout(t)
 const snap=async k=>{if(out){await wait(280);await page.screenshot({path:path.join(out,k+'.png')})}}
 const visible=sel=>page.locator(sel+':visible').first()
 const tap=sel=>phone?visible(sel).tap():visible(sel).click()
 const set=async m=>{
  model=m
  if(!phone)await page.evaluate(v=>{window.model=v;sendFrame()},model)
  await wait(340)
 }
 const pin=async p=>{
  await page.evaluate(d=>pref({desktopPage:d}),p);await wait(330)
 }
 const get=sel=>visible(sel).innerText()
 const layout=async selector=>{
  const bad=await page.evaluate(sel=>[...document.querySelectorAll(sel)].filter(b=>b.offsetWidth&&b.checkVisibility()).flatMap(b=>{
   const t=b.getBoundingClientRect(),e=document.elementFromPoint(t.left+t.width/2,t.top+t.height/2)
   // The touch target is intentionally taller than the visible button.
   // Measure actual glyphs and icons as well as the complete hit area.
   const after=getComputedStyle(b,'::after')
   const target=b.matches('#phone-quantum .qt-controls button')&&after.position==='absolute'&&after.content==='""'&&parseFloat(after.bottom)<0
   const r=document.createRange();r.selectNodeContents(b)
   const clipping=target&&([...r.getClientRects()].filter(g=>g.width&&g.height).some(g=>g.left<t.left-1||g.top<t.top-1||g.bottom>t.bottom+1||g.right>t.right+1)||
     t.bottom-parseFloat(after.bottom)>innerHeight+1||t.top+parseFloat(after.top)<-1||
     b.scrollHeight>b.clientHeight-parseFloat(after.bottom)+1)
   return (t.left<0||t.right>innerWidth+.1||t.top<0||t.bottom>innerHeight+.1||!b.contains(e)||b.scrollWidth>b.clientWidth+2||clipping||(!target&&b.scrollHeight>b.clientHeight+2))?[[b.className,t.x,t.y,t.width,t.height,b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight,e?.className,innerWidth,innerHeight,getComputedStyle(b).lineHeight]]:[]
  }),selector)
  if(out&&bad.length)await page.screenshot({path:path.join(out,(phone?'phone':'desktop')+'-layout-issue.png')})
  assert.deepEqual(bad,[],selector+' '+JSON.stringify(bad))
 }
 try{
  await page.addInitScript(phone=>{
   window.testCopies=[]
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>testCopies.push(s)}})
   window.act=[]
   if(!phone){
    window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,report(){},manualControl:(...x)=>act.push(x)}
    const listeners=[];window.displaySettings={listen:cb=>listeners.push(cb)};window.pref=v=>listeners.forEach(cb=>cb(v))
    let seq=0
    window.sendFrame=()=>{if(window.tm&&window.model)tm({...model,frameSeq:model.frameSeq??String(++seq),timestamp:Date.now()})}
   }
  },phone)
  if(phone){
   host=new MobileHost({permitted:()=>false,press:async k=>{events.push(k);return 'DENIED'},state:()=>({unit:process.env.SL_REMOTE_DESKTOP?'desktop':'phone',demo:false,kind:'connected',tour:false,displayPrefs:{boot:0,language:process.env.SL_QA_LANGUAGE||'zh',desktopPage:process.env.SL_REMOTE_DESKTOP?'auto':'combat'}})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   timer=setInterval(()=>host.frame({...model,frameSeq:model.frameSeq??String(++seq),timestamp:Date.now()}),65)
   const invite=host.invite()
   if(process.env.SL_LOCAL_SUITE==='devices'){
    await page.goto(host.origin)
    await visible('#pair-screen').waitFor()
    await tap('#pair-screen')
    await page.waitForFunction(()=>/\d{6}/.test(document.querySelector('#link').innerText.replace(/\s+/g,'')))
    assert.ok(host.approval,'no approval request')
    assert.ok(await page.evaluate(()=>!!document.fullscreenElement),'not full screen')
    assert.ok(!host.decision(true,host.approval.code==='000000'?'000001':'000000'))
    assert.ok(host.decision(true,host.approval.code))
   }else{
    await page.goto(invite.url)
    if(mini){
     await tap(process.env.SL_REMOTE_DESKTOP?'#sl-as-panel':'#sl-as-phone')
     await tap('#sl-role-connect')
    }
   }
   await page.waitForSelector('#link.ready',{state:'attached',timeout:8200})
  }else{
   await page.goto(pathToFileURL(path.join(root,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
   await page.evaluate(m=>{window.model=m;control({visible:true,steady:false,displayPrefs:{desktopPage:'auto'}});link({kind:'connected'});sendFrame();window.interval=setInterval(sendFrame,61)},model)
  }
  await visible('.cockpit').waitFor()
  await wait(450)
  const extra=process.env.SL_LOCAL_SUITE
  if(extra){
   const suites={makerqa:'check-maker-contrast',voiceviews:'check-voice-views',foldcrew:'check-fold-crew',mini7:'check-redmi',redmi:'check-redmi',fold3:'check-fold3',prices:'check-prices',stories:'check-stories',matrix:'check-qt-matrix',ejection:'check-ejection',quantum:'check-quantum',devices:'check-devices',crew:'check-crew',boot:'check-boot',map:'check-map',missions:'check-pv',contracts:'check-contracts',freight:'check-freight',cargo:'check-cargo',news:'check-news',route:'check-route'}
   assert.ok(Object.hasOwn(suites,extra))
   await require('./'+suites[extra]+'.cjs')({page,phone,host,flight,walk,set,wait,tap,visible,snap,events,pin})
   assert.deepEqual(errors,[]);assert.deepEqual(events,[]);assert.deepEqual(await page.evaluate(()=>act),[])
   return
  }
  if(process.env.SL_CHECK_INSTRUMENTS==='1'){
   await require('./check-instruments.cjs')({page,phone,host,flight,set,wait,tap,visible,snap})
   assert.deepEqual(errors,[])
   assert.deepEqual(events,[])
   assert.deepEqual(await page.evaluate(()=>act),[])
   console.log('PASS',phone?'phone':'desktop','3D orbit, landmarks, freight, turret, routing')
   return
  }
  if(phone){
   assert.equal(await page.locator('.cockpit').getAttribute('data-pin'),'auto')
   if(out)await wait(2000)
   await snap('phone-decks')
   // These transparent layers once inherited the mobile renderer's solid
   // background, blacking out the entire dashboard while still accepting taps.
   const backgrounds=await page.evaluate(()=>['sl-phosphor-field','sl-scan','sl-facets'].map(token=>{
    const n=document.createElement('canvas');n.className=token
    ;(token==='sl-phosphor-field'?document.querySelector('.cockpit'):document.body).append(n)
    const css=getComputedStyle(n).backgroundColor
    n.remove();return css
   }))
   assert.deepEqual(backgrounds,Array(3).fill('rgba(0, 0, 0, 0)'))
   for(const [makerKey,name] of [['drak','Ironclad Assault'],['cnou','Nomad'],['argo','MOLE']]){
    const test=flight();test.ship={name,makerKey,nameEn:name}
    await set(test);await visible('.sl-phosphor-field').waitFor()
    assert.equal(await visible('.sl-phosphor-field').evaluate(c=>getComputedStyle(c).backgroundColor),'rgba(0, 0, 0, 0)')
    await tap('.sl-cabin');await visible('.sl-atlas').waitFor();await tap('.sl-back')
    await visible('.sl-phosphor-field').waitFor()
    assert.equal(await visible('.sl-phosphor-field').evaluate(c=>getComputedStyle(c).pointerEvents),'none')
   }
   await set(flight())

   for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[926,428],[1024,768],[1194,834],[926,428]]){
    await page.setViewportSize({width,height});await wait(250)
    await layout('.switch-nav button')
    assert.equal(await page.locator('.sl-cabin:visible').count(),1)
   }
   await page.evaluate(()=>{window.motionIds=[];const fn=Element.prototype.animate;Element.prototype.animate=function(f,t){motionIds.push(t?.id);return fn.call(this,f,t)}})
   await tap('.sl-cabin');await visible('.sl-atlas[data-from-helm=true]').waitFor()
   assert.ok((await get('.sl-picker')).includes('北极星'))
   await snap('phone-plan')
   assert.equal(await page.locator('.sl-arm-go:visible').count(),1)
   await tap('.fr-go');await visible('.fr-root').waitFor()
   assert.equal(await page.locator('.sa-root:visible').count(),0)
   await tap('.sl-back');await visible('.sl-arm-go').waitFor()
   await tap('.sl-arm-go');await visible('.sa-root').waitFor();await snap('phone-guns')
   await tap('.sl-back');await tap('.sl-back')
   await page.waitForSelector('.sl-atlas',{state:'hidden'})
   const ids=await page.evaluate(()=>motionIds)
   assert.ok(ids.includes('sl-press')&&ids.some(s=>s?.startsWith('sl-page-rsi')),JSON.stringify(ids))
   const counts=await page.evaluate(()=>{
    const r={catalog:DeckIndex.rows.length,opened:0,loadouts:0,sheets:0,otherClasses:0}
    for(const ship of DeckIndex.rows){
     // Rows sharing a deck plan can have distinct in-game names. In
     // particular ANVL_Lightning_F8 is the F8A, not the default F8C.
     const alt=ship.classLabel
     const primary=ship.classes?.find(c=>!alt||c.toLowerCase()!==alt.cls.toLowerCase())
     if(alt){
      if(!primary||!ship.classes.some(c=>c.toLowerCase()===alt.cls.toLowerCase()))throw Error('Missing distinct classes '+ship.id)
      ShipAtlas.open({name:ship.name,nameEn:ship.name,className:alt.cls,makerKey:ship.code},{fromHelm:true})
      const labels=document.querySelector('.sl-atlas[data-view=plan]:not([hidden]) .sl-picker')?.textContent
      if(!labels?.includes(alt.name)||!labels.includes(alt.zh))throw Error('Wrong alternate label '+alt.cls+' '+labels)
      r.otherClasses++
     }
     ShipAtlas.open({name:ship.name,nameEn:ship.name,className:primary,makerKey:ship.code},{fromHelm:true})
     const a=document.querySelector('.sl-atlas:not([hidden])')
     if(a?.dataset.view!=='plan'||!a.querySelector('.sl-picker').textContent.includes(ship.name))throw Error('Unmatched '+ship.id+' '+a?.textContent.slice(0,85))
     r.opened++
     if(a.dataset.sheet==='true')r.sheets++
     if(a.querySelector('.sl-arm-go')){
      a.querySelector('.sl-arm-go').click()
      if(!a.querySelector('.sa-root')?.textContent.trim())throw Error('No loadout '+ship.id)
      r.loadouts++
     }
    }
    ShipAtlas.open({name:'Uncatalogued fixture'})
    if(!document.querySelector('.sl-atlas[data-view=pick]'))throw Error('Unrecognized ship reused the previous hull')
    ShipAtlas.close()
    return r
   })
   assert.equal(counts.catalog,counts.opened)
   assert.ok(counts.otherClasses>=3,'F8A, Polaris and Zeus share layouts with other hulls')
   console.log('Mobile',counts)
  }else{
   await snap('screen-base')
   await pin('quantum');await visible('#phone-quantum').waitFor()
   assert.match(await get('#phone-qtitle'),/待命/)
   await snap('screen-quantum')
   const qt=flight();qt.flags.landed=false;qt.context.gear="RETRACTED";qt.quantum={state:'TRAVELING',dest:'Seraphim Station',etaSeconds:72,remainingM:325000000}
   await set(qt);assert.doesNotMatch(await get('#phone-qtitle'),/待命/)
   await pin('cruise');await visible('#phone-flight').waitFor()
   await pin('combat');await visible('.battle-data').waitFor()
   await set(flight());await visible('.battle-data').waitFor()
   await snap('screen-combat')
   await pin('map');await visible('.map-detail').waitFor()
   await snap('screen-map')
   await tap('.nav-back');await page.waitForSelector('.map-detail',{state:'hidden'})
   await wait(460);assert.equal(await visible('.map-detail').count(),0)
   await tap('#phone-mode');await tap('.resume-page');await visible('.map-detail').waitFor()
   const alarm=flight();alarm.context.lamps.misl='MAJOR_ON'
   await set(alarm);assert.equal(await visible('.map-detail').count(),0)
   await set(flight());await visible('.map-detail').waitFor()
   await pin('auto');await page.waitForSelector('.map-detail',{state:'hidden'})
  }
  await tap('.network');await tap('.cash-value');await tap('.network');await tap('.cash-open')
  await visible('.cash-panel .copy-full').waitFor()
  await tap('.copy-full');await tap('.copy-sum')
  const copied=await page.evaluate(()=>testCopies)
  const view=Statements.select([model.wallet],{key:'session'})
  assert.deepEqual(copied,[true,false].map(d=>Statements.exportText(view,d,false,false)))
  await snap(phone?'phone-copy':'screen-copy')
  await tap('.cash-panel header button')
  await tap('.cash-value')
  if(phone){
   const jump=flight();jump.flags.landed=false;jump.context.gear="RETRACTED";jump.quantum={state:'TRAVELING',dest:'Seraphim Station',etaSeconds:72,remainingM:325000000}
   await set(jump)
   await visible('#phone-quantum').waitFor()
   assert.equal(await page.locator('.sl-cabin:visible').count(),1)
   await layout('.qt-controls button')
   await snap('phone-qt')
   await tap('.qt-controls .sl-cabin');await wait(400);await visible('.sl-atlas').waitFor()
   jump.quantum.etaSeconds=2;await set(jump);await page.waitForSelector('.sl-atlas',{state:'hidden'})
   await set(flight())
  }else await pin('map')
  await set(walk('Hangar 02'));await wait(1780);await visible('.sl-atlas[data-from-seat=true]').waitFor()
  assert.equal(await visible('.map-detail').count(),0)
  await snap(phone?'phone-offseat':'screen-offseat')
  const single=walk('Main Lobby');single.frameSeq='test-unchanged'
  await set(single);await wait(650)
  assert.equal(await visible('.sl-atlas').count(),1,'A repeated cached sample closed the ship map')
  await set(walk('Hangar 02'))
  assert.equal(await visible('.sl-atlas').count(),1,'Link hold lost the walkable ship')
  await set(walk('Main Lobby'));await set(walk('Hangar 02'));assert.equal(await visible('.sl-atlas').count(),1)
  await set(walk('Main Lobby'));await page.waitForSelector('.sl-atlas',{state:'hidden'})
  await visible('.ground-nav').waitFor()
  assert.match(await get('.route-city'),/人民服务/)
  await snap(phone?'phone-lobby':'screen-lobby')
  await tap('.ground-nav .sl-crew-show');await wait(800);await visible('.sl-atlas').waitFor()
  await tap('.sl-back');await wait(350);assert.equal(await visible('.sl-atlas').count(),0)
  await tap('.walk-net');await tap('.ground-nav .cash-open');await tap('.ground-nav .copy-full')
  assert.equal((await page.evaluate(()=>testCopies)).length,3)
  await set(flight())
  if(!phone)await visible('.map-detail').waitFor()
  await set(walk('Outpost Interior'));await wait(1840)
  assert.equal(await visible('.sl-atlas').count(),0)
  const missing=walk('Unlisted facility')
  missing.location={map:{system:'pyro',body:'Pyro I',place:'Unlisted facility'}}
  await set(missing);await visible('.foot-plan svg').waitFor()
  await snap(phone?'phone-region':'screen-region')
  const fighter=flight();fighter.ship={name:'Anvil Arrow',nameEn:'Arrow',nameZh:'箭矢',makerKey:'anvl'}
  await set(fighter);await set(walk('Hangar 01'));await wait(1800)
  assert.equal(await visible('.sl-atlas').count(),0)
  assert.equal(await visible('.ground-nav').count(),1)
  // A genuine disconnect, unlike a short hold, must retire the last
  // ship. A later walk at the same station may belong to a new session.
  await set(flight());await set(walk('Hangar 02'));await visible('.sl-atlas[data-from-seat=true]').waitFor()
  if(phone)clearInterval(timer)
  else await page.evaluate(()=>clearInterval(window.interval))
  await page.waitForSelector('.sl-atlas',{state:'hidden',timeout:4800})
  await page.waitForSelector('.ground-nav',{state:'hidden',timeout:3000})
  model=walk('Hangar 02')
  if(phone)timer=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),65)
  else await page.evaluate(m=>{window.model=m;sendFrame();window.interval=setInterval(sendFrame,61)},model)
  await visible('.ground-nav').waitFor()
  assert.equal(await visible('.sl-atlas').count(),0,'Lost connection reused a stale ship')
  assert.deepEqual(events,[]);assert.deepEqual(await page.evaluate(()=>act),[])
  assert.deepEqual(errors,[])
  console.log('PASS '+(phone?'phone':'desktop')+' cockpit, clipboard, departure, transient and stable lobby, manual maps, ground, unknown route, fighter, held frame, fresh connection')
 }catch(e){await snap(phone?'phone-error':'screen-error');throw e}finally{clearInterval(timer);host?.stop();await page.close()}
}
;(async()=>{
 const browser=process.env.SL_ENGINE==='webkit'?await require('../star-big-title-0.3.0/node_modules/playwright-core').webkit.launch({headless:true}):await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 let failures=0
 try{for(const phone of [true,false]){
  if(process.argv[2]&&process.argv[2]!== (phone?'phone':'desktop'))continue
  try{await check(browser,phone)}catch(e){console.error(e.stack?.slice(0,680));failures++}
 }}finally{await browser.close()}
 if(failures)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
