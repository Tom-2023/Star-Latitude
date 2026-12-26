'use strict'
// The real renderer, an Electron preload with isolated IPC callbacks, and two
// actual paired loopback MobileHosts. No shell operation or game instance.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {launch,fixture:telemetry}=require('./test-replay-platform.cjs')
const {fixture,response,directory}=require('./test-arms-26.cjs')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const {MobileHost}=require(path.join(src,'mobile-host.cjs'))
const ref=require(path.join(src,'arms-sync.cjs'))
const dest=path.resolve(__dirname,'../out/qa1226')
const results=[]
async function run(browser,kind){
 const phone=kind==='phone',remote=kind!=='desktop',unit=phone?'phone':'desktop'
 const initial=phone?[390,844]:kind==='desktop'?[1366,768]:[1024,768]
 const sizes=phone?[[390,844],[926,428],[320,568],[320,320],[760,760]]:kind==='desktop'?[[1366,768],[1920,1080],[1080,1920],[2560,720]]:[[1024,768],[1440,900],[768,1024],[800,450]]
 const page=await browser.newPage({viewport:{width:initial[0],height:initial[1]},hasTouch:phone,locale:'zh-CN'})
 page.setDefaultTimeout(4400)
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.stack)})
 page.on('response',r=>{if(!r.ok()&&!r.url().includes('favicon'))errors.push('asset '+r.status()+' '+new URL(r.url()).pathname)})
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,230))})
 const prefs={boot:-1,pilotTour:false,language:'zh',theme:'orbit',pixelShift:false,displayEdition:'plus'}
 let host,ticker,payload=fixture(),calls=0
 const cache=ref.create({fetcher:async()=>response(payload)})
 cache.init(directory());cache.setGameBuild(13486822)
 assert.equal((await cache.refresh()).error,'')
 function armsCatalog(stamp){calls++;return cache.read(stamp)}
 try{
  if(remote){
   host=new MobileHost({armsCatalog,press:async()=>{throw new Error('Unexpected game command')},permitted:()=>false,
    state:()=>({unit,kind:'waiting_game',demo:false,tour:false,displayPrefs:prefs})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   await page.goto(host.invite().url)
   await page.waitForSelector('#link.ready',{state:'attached',timeout:8200})
   host.send('status',{kind:'connected',paired:true})
   assert.equal(await page.evaluate(()=>window.latitudeUnit),unit)
  }else{
   const x={}
   const electron={contextBridge:{exposeInMainWorld:(key,v)=>{x[key]=v}},ipcRenderer:{on(){},invoke:(name,data)=>{
    assert.equal(name,'arms-index');return Promise.resolve(armsCatalog(data))
   }}}
   vm.runInNewContext(fs.readFileSync(path.join(src,'preload.cjs'),'utf8'),{require:k=>{assert.equal(k,'electron');return electron},window:{addEventListener(){}}})
   await page.exposeFunction('remoteRefs',x.monitor.armsCatalog)
   await page.addInitScript(()=>{
    window.monitor={armsCatalog:x=>window.remoteRefs(x),onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onTelemetryStatus:cb=>window.link=cb,onHardware(){},report(){}}
    window.displaySettings={listen:cb=>window.prefs=cb}
   })
   await page.goto(pathToFileURL(path.join(src,'renderer/index.html')).href+'?boot=-1&lang=zh&shift=off')
   await page.evaluate(p=>{prefs(p);control({visible:true,steady:false,displayPrefs:p});link({kind:'connected',paired:true})},prefs)
  }
  const m=telemetry()
  const send=async()=>{
   m.timestamp=Date.now();m.frameSeq++
   if(host)host.frame(m)
   else await page.evaluate(e=>tm(e),m)
  }
  ticker=setInterval(()=>send().catch(()=>{}),94)
  await page.locator('.cockpit:visible').first().waitFor()
  await page.waitForTimeout(360)
  const shot=async n=>{await page.waitForTimeout(420);return page.screenshot({path:path.join(dest,'tour-arms-'+kind+'-'+n+'.png')})}
  const click=async s=>page.locator(s).first().click()
  const open=async id=>{
   await page.evaluate(k=>ShipAtlas.open(k,{persistent:true}),id)
   await click('[data-sl="arms"]')
  }
  async function dimensions(tag,w,h){
   await page.setViewportSize({width:w,height:h})
   await page.waitForTimeout(106)
   const check=await page.evaluate(tag=>{
    const list=tag==='torpedo'?'.sl-reload,.sl-station-choice,.sl-crew-fact,.sl-crew-console .seat-copy':tag==='mount'?'.sa-subhead,.sa-stock,.sa-fixed,.sa-find,.sa-match,.sa-line,.sa-details,.sa-list':tag==='fire-main'?'.fc-main,.fc-info,.fc-config,.fc-metrics,.fc-toggle,.fc-top':tag==='spec'?'.sa-refs,.sa-scroll,.sa-spec-grid>div,.sa-est':tag==='fire'?'.fc-list,.fc-ref,.fc-target,.fc-rack':'.sa-root,.sa-figures,.sa-mount-total'
    const result=[]
    for(const q of document.querySelectorAll(list)){
     const box=q.getBoundingClientRect()
     if(box.width===0)continue
     const over=q.scrollWidth-q.clientWidth
     if(over>2||box.left< -2||box.right>innerWidth+2)result.push([q.className,over,Math.round(box.left),Math.round(box.right)])
    }
    return result
   },tag)
   if(check.length)console.log('layout',kind,tag,w,h,check)
   results.push({kind,tag,w,h,overflow:check})
  }
  await open('polaris')
  await page.waitForFunction(()=>SLArms.status.comparison==='older')
  assert(calls>0)
  assert(await page.locator('.sa-reference').getAttribute('title').then(t=>t.includes('13486822')))
  const prior=await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('sl.armory.')).map(k=>localStorage.getItem(k))))
  await shot('summary')
  for(const [w,h] of sizes)await dimensions('summary',w,h)
  await page.setViewportSize({width:initial[0],height:initial[1]})
  await click('.sa-figures')
  await page.locator('.sa-prov[data-state=older]').waitFor()
  assert.match(await page.locator('.sa-prov').textContent(),/13468618.+13486822/)
  assert.match(await page.locator('.sa-refs').textContent(),/DPS/)
  assert.match(await page.locator('.sa-refs').textContent(),/TTK/)
  await shot('spec')
  for(const [w,h] of sizes)await dimensions('spec',w,h)
  const t=()=>page.locator('.sa-est strong').textContent()
  const priorTime=await t()
  await page.locator('[data-sa-health]').selectOption('50000')
  assert.notEqual(await t(),priorTime)
  await page.setViewportSize({width:initial[0],height:initial[1]})
  await click('.sa-refs [data-sa=cancel]')
  await page.waitForFunction(()=>!document.querySelector('.sa-pop:not([hidden])'))
  await click('.sa-line')
  await page.locator('.sa-stock b').waitFor()
  assert.match(await page.locator('.sa-stock').textContent(),/出厂.+[\u4e00-\u9fa5]/)
  await shot('stock')
  for(const [w,h] of sizes)await dimensions('mount',w,h)
  await page.setViewportSize({width:initial[0],height:initial[1]})
  await click('.sa-subhead [data-sa=back]')
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('sl.armory.')).map(k=>localStorage.getItem(k)))),prior)
  await page.evaluate(()=>ShipAtlas.close())
  await open('srv')
  await page.locator('.sa-prov').waitFor()
  assert.equal(await page.locator('.sa-refs .sa-est').count(),0)
  assert.equal(await page.locator('.sa-spec-grid>div').count(),3)
  await click('.sl-head .sl-back')
  assert(await page.locator('.sl-atlas[data-view=plan]').isVisible())
  await page.evaluate(()=>ShipAtlas.close())
  // Without translated profile data, mobile receives the public name only.
  // The full class key must never leave the desktop.
  m.ship=remote?{name:'RSI Polaris'}:{className:'RSI_Polaris'}
  Object.assign(m.context,{role:'CREW',op:'FLIGHT',turret:false,seatName:'Torpedo Seat'})
  await page.locator('.sl-crew-console:visible .sl-station-choice select').first().waitFor()
  assert.match(await page.locator('.sl-crew-console:visible .seat-name').first().textContent(),/北极星.*Polaris/)
  const choices=page.locator('.sl-crew-console:visible .sl-station-choice select').first()
  assert.ok(await choices.locator('option').count()>1)
  assert.ok((await choices.locator('option').allTextContents()).every(x=>/[\u3400-\u9fff]/.test(x)))
  await choices.selectOption({index:1})
  assert.match(await page.locator('.sl-reload:visible').first().textContent(),/制导/)
  await page.locator('.ship-boot:visible').first().waitFor({state:'hidden',timeout:13000})
  await shot('torpedo')
  for(const [w,h] of sizes)await dimensions('torpedo',w,h)
  await page.setViewportSize({width:initial[0],height:initial[1]})
  Object.assign(m.context,{role:'GUNNER',op:'TURRET',turret:true,seatName:'Manned Turret'})
  m.weapons={available:true,preset:'Weapon Group 3',list:[{name:'CF-447 Rhino',preset:true,powered:true,ready:true,ammo:48},{name:'CF-447 Rhino',preset:true,powered:true,ready:true,ammo:48}]}
  await page.locator('.sl-fire:visible').first().waitFor()
  await page.waitForTimeout(290)
  assert.equal(await page.locator('.fc-id b').first().textContent(),'有人炮塔')
  assert.equal(await page.locator('.fc-config b').first().textContent(),'武器组 3')
  assert.equal(await page.locator('.fc-id b').first().getAttribute('title'),'Manned Turret')
  await page.locator('.fc-library').first().click({trial:true,timeout:9200})
  await shot('fire-main')
  for(const [w,h] of sizes)await dimensions('fire-main',w,h)
  await page.setViewportSize({width:initial[0],height:initial[1]})
  await click('.fc-library')
  assert.match(await page.locator('.fc-ref').textContent(),/13468618.+13486822/)
  assert.match(await page.locator('.fc-ref').textContent(),/HP/)
  assert.ok(!/—/.test(await page.locator('.fc-total').textContent()))
  assert.match(await page.locator('.fc-rack article>span').first().textContent(),/Rhino.+[\u3400-\u9fff]/)
  await shot('fire')
  await click('.fc-target button:last-child')
  assert.match(await page.locator('.fc-sim-title').textContent(),/100,000/)
  for(const [w,h] of sizes)await dimensions('fire',w,h)
  m.weapons.list[0].name='Unknown simulated weapon'
  await page.waitForFunction(()=>/—/.test(document.querySelector('.fc-total').textContent))
  await click('.fc-drawer header button')
  await page.waitForTimeout(1030)
  payload=fixture('5.0.0-LIVE.13486822',({ships})=>{ships.find(q=>q.name==='polaris').threshold_energy+=3})
  assert.equal((await cache.refresh()).comparison,'match')
  assert.equal(await page.evaluate(()=>SLArms.refresh()),true)
  await page.waitForFunction(()=>SLArms.status.comparison==='match')
  await click('.fc-library')
  await page.locator('.fc-ref [data-state=match]').waitFor()
  assert.equal(await page.evaluate(()=>SLArms.armor({id:'polaris'}).energy),cache.read().armor.polaris[1])
  assert.ok(calls>=2)
  if(remote){
   assert.equal(await page.evaluate(()=>window.monitor.armsCatalog('foo')),null)
   assert.equal(await page.evaluate(()=>window.monitor.armsCatalog('')),null)
  }
  assert.deepEqual(errors.slice(0,3),[])
  console.log(kind,'ok',calls)
 }catch(e){
  console.log('failed',kind,errors.slice(0,3),await page.evaluate(()=>[typeof SLArms==='undefined'?null:SLArms.status,Array.from(document.querySelectorAll('body>section:not([hidden])'),n=>n.className)]).catch(()=>{}))
  await page.screenshot({path:path.join(dest,'tour-arms-'+kind+'-unexpected.png')}).catch(()=>{})
  throw e
 }finally{
  clearInterval(ticker);host?.stop();await page.close()
 }
}
;(async()=>{
 const b=await launch()
 try{for(const id of ['desktop','phone','receiver'])await run(b,id)}finally{await b.close()}
 fs.writeFileSync(path.join(dest,'tour-arms-devices.json'),JSON.stringify(results,null,2))
 assert.equal(results.filter(z=>z.overflow.length).length,0)
 console.log(results.length,'viewport checks')
})().catch(e=>{console.error(e);process.exitCode=1})
