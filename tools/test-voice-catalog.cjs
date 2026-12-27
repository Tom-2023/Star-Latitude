'use strict'
// Closed local fixtures, shipped CSS/data and real Chromium. No external
// requests, persisted profiles, live audio, pairing, or game communication.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const renderer=path.resolve('MERIDIAN-1.2/app/src/renderer')
const lex=require(path.join(renderer,'v5/voice-catalog-data.cjs'))
const dir=path.resolve(process.env.SL_CATALOG_TEST||'out/qa1226/continuation/voice-catalog')
const terms=lex.terms()
assert.equal(lex.terms(),terms)
assert.ok(Object.isFrozen(terms))
for(const {id,value,zh,en,aliases} of terms){
 assert.equal(lex.valid(id,value),true)
 for(const s of [value,zh,en,...aliases])assert.equal(lex.resolve(id,s),value,s)
}
assert.equal(lex.resolve('ship.price',' 快帆 '),'clipper')
assert.equal(lex.resolve('ship.price','快帆 维科洛战争版'),'clipperwikelowarspecial')
assert.equal(lex.resolve('ship.weapons','激光鲨'),'tiburon')
assert.equal(lex.resolve('ship.weapons','北极星 维科洛战争版'),'')
assert.equal(lex.resolve('ship.weapons','快帆更多'),'')
assert.equal(lex.resolve('mineral.find','Quantanium'),'quantainium')
assert.equal(lex.resolve('mineral.find','刚玉'),'corundum')
assert.equal(lex.resolve('drive.shop','Ｓ２'),'s2')
assert.ok(!lex.valid('drive.shop','s5')&&!lex.valid('other','__proto__'))
const shots=[
 ['site.ships','stanton/Orison','crus',820,360,'zh','orison-ships'],
 ['site.parts','stanton/Seraphim Station','rsi',390,852,'zh','seraphim-parts'],
 ['site.parts','pyro/Checkmate','drak',1366,768,'en','checkmate-parts'],
 ['site.ships','stanton/New Babbage','orig',393,852,'en','babbage-no-sales'],
 ['ship.price','clipper','drak',820,360,'zh','drake-price'],
 ['ship.weapons','polaris','rsi',1366,768,'zh','rsi-weapons'],
 ['ship.weapons','tiburon','aegs',393,852,'zh','aegis-tiburon'],
 ['drive.shop','s2','orig',396,872,'zh','origin-s2'],
 ['mineral.find','quantainium','misc',902,800,'zh','misc-ore'],
 ['mineral.list','all','rsi',820,360,'zh','rsi-mineral-index'],
 ['mineral.list','all','aegs',390,852,'en','aegs-mineral-index-en'],
 ['drive.shop','s4','anvl',820,360,'zh','anvil-unverified'],
 ['drive.shop','s1','crus',1280,720,'en','crusader-s1-en']
]
const makers='rsi crus misc drak orig anvl aegs argo cnou mrai tmbl grin krig xnaa banu gama espr vncl grey default'.split(' ')
const devices=[[820,360],[360,820],[902,800],[800,902],[320,568],[1280,720],[360,360]]
const requests=[],failures=[]

async function integrated(browser,device){
 process.env.SL_QA_CAPTURE=dir
 const {fixture}=require('./test-replay-platform.cjs')
 const {pathToFileURL}=require('node:url')
 const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
 const file=device==='local'
 const page=await browser.newPage({viewport:device==='phone'?{width:820,height:360}:{width:1366,height:768},hasTouch:true,reducedMotion:'reduce'})
 page.on('pageerror',error=>failures.push([device,error.message]))
 page.on('console',msg=>{if(msg.type()==='error'&&/content security policy|catalog/i.test(msg.text()))failures.push([device,msg.text().slice(0,120)])})
 await page.route('**/*',route=>{
  const url=route.request().url()
  if(/^(file:|blob:|data:|http:\/\/127\.0\.0\.1:)/.test(url))return route.continue()
  requests.push('unexpected network request')
  return route.abort()
 })
 const model=fixture()
 const displayPrefs={boot:0,pilotTour:false,language:'zh',desktopPage:'auto',phonePage:'auto'}
 let timer,host,seq=1
 try{
  if(!file){
   host=new MobileHost({permitted:()=>false,press:()=>{failures.push('unexpected game interaction');return 'DENIED'},
    state:()=>({unit:device,kind:'connected',tour:false,demo:false,displayPrefs})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   timer=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),100)
   await page.goto(host.invite().url)
   await page.waitForSelector('#link.ready',{state:'attached',timeout:9500})
  }else{
   await page.addInitScript(()=>{
    window.monitor={onHardware(){},onControl:cb=>window.control=cb,onTelemetry:cb=>window.tm=cb,onVoice(){},
      onTelemetryStatus:cb=>window.link=cb,report(){}}
    window.displaySettings={listen:()=>{}}
   })
   await page.goto(pathToFileURL(path.join(renderer,'index.html')).href+'?boot=0&lang=zh&shift=off')
   await page.evaluate(([model,displayPrefs])=>{
    window.control({visible:true,steady:true,displayPrefs})
    window.link({kind:'connected'})
    let seq=0
    window.qaFrame=model
    const send=()=>window.tm({...model,frameSeq:String(++seq),timestamp:Date.now()})
    send()
    setInterval(send,110)
   },[model,displayPrefs])
  }
  await page.waitForSelector('.cockpit:visible',{timeout:5500})
  await page.waitForTimeout(300)
  const view=page.locator('#sl-voice-catalog')
  assert.equal(await page.evaluate(()=>window.SLVoiceCatalog.open('drive.shop','s2')),'opened')
  await page.waitForTimeout(240)
  assert.ok(await view.isVisible(),device)
  assert.equal(await view.locator('.vc-row').count(),63)
  assert.equal(await view.evaluate(el=>getComputedStyle(el).position),'fixed')
  await page.screenshot({path:path.join(dir,'integrated-'+device+'.png')})

  // The phone deliberately omits className. Send a real replacement profile
  // and confirm the existing public names alone suffice to leave the panel.
  const replacement={name:'AEGS_Tiburon',className:'AEGS_Tiburon',nameEn:'Tiburon',nameZh:'激光鲨',makerKey:'aegs'}
  if(file)await page.evaluate(v=>window.qaFrame.ship=v,replacement)
  else model.ship=replacement
  await view.waitFor({state:'detached',timeout:1800})
  assert.equal(await page.evaluate(()=>window.SLVoiceCatalog.open('ship.weapons','tiburon')),'opened')
  await view.locator('.vc-exit').tap()
  assert.equal(await view.count(),0)
  console.log('PASS live resource chain / simulated frames',device)
 }finally{clearInterval(timer);host?.stop();await page.close()}
}

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  fs.mkdirSync(dir,{recursive:true})
  const page=await browser.newPage({viewport:{width:820,height:360},hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>failures.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,140))})
  const styles=['mobile.css','flight-status.css','crew-console.css','emergency.css','v5/voice-catalog.css']
  const libs=['flight-roster','station-stock','station-zh','sites-5','atlas-data','arms-data','arms-core',
    'mining-core','countermeasures','emergency','voice-catalog'].map(k=>'v5/'+k+'.js')
  const scope='http://127.0.0.1:34877'
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),file=u.pathname.slice(1)
   if(u.origin!==scope || ![...styles,...libs,''].includes(file)&&!/^fonts\/[\w-]+\.ttf$/.test(file)){
    requests.push(file);return route.abort()
   }
   if(file)return route.fulfill({path:path.join(renderer,file)})
   return route.fulfill({headers:{'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src data:"},
    contentType:'text/html',body:'<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+
    '<link rel="icon" href="data:,">'+styles.map(k=>'<link rel="stylesheet" href="/'+k+'">').join('')+
    '<body data-device="mobile" data-maker="drak"><div id="link" class="ready"></div>'+
    '<div class="missile-warning" hidden></div><div class="exit-advisory" hidden></div>'+
    libs.map(k=>'<script src="/'+k+'"></script>').join('')+'</body></html>'})
  })
  await page.addInitScript(()=>{
   window.qa={commands:0,tests:0,read:0,alarms:[],mute:[],pending:[]}
   window.monitor={
    onEvacuation:cb=>qa.alarms.push(cb),silenceAlarm:n=>qa.mute.push(n),
    press:()=>qa.commands++,mineLog:()=>qa.commands++,miningData:force=>{
     if(force!==false)qa.commands++
     qa.read++
     if(!qa.late)return Promise.resolve(null)
     return new Promise(r=>qa.pending.push(r))
    }
   }
  })
  await page.goto(scope)
  if(failures.length)throw Error(failures.join('\n'))
  const view=page.locator('#sl-voice-catalog')
  const ask=(id,value)=>page.evaluate(([i,v])=>SLVoiceCatalog.open(i,v),[id,value])
  const get=()=>view.textContent()
  const close=()=>page.evaluate(()=>SLVoiceCatalog.close())
  const report=await page.evaluate(ts=>{
   const result={terms:ts.length,prices:0,weapons:0,mineral:0,drives:{},hits:{},ships:0}
   for(const {id,value} of ts){
    const state=SLVoiceCatalog.open(id,value)
    if(state!=='opened')throw Error(id+' '+value+' '+state)
    if(SLVoiceCatalog.open(id,value)!=='unchanged')throw Error('repeat')
    const rows=document.querySelectorAll('#sl-voice-catalog .vc-row')
    if(id==='drive.shop')result.drives[value]=rows.length
    else if(id==='mineral.find')result.mineral+=rows.length
    else if(id==='ship.price'){result.prices+=rows.length;result.ships++}
    else result.weapons+=rows.length
    if(rows.length)result.hits[id]=(result.hits[id]||0)+1
    else if(!document.querySelector('#sl-voice-catalog .vc-empty'))throw Error('unlabeled missing data')
   }
   SLVoiceCatalog.close()
   return result
  },terms)
  report.stationStock=await page.evaluate(()=>{
   const totals={sites:0,ships:0,parts:0,empty:0}
   for(const [site,stock] of Object.entries(SLStationStock.sites)){
    totals.sites++
    for(const type of ['ships','parts']){
     const id='site.'+type
     if(SLVoiceCatalog.open(id,site)!=='opened'||SLVoiceCatalog.open(id,site)!=='unchanged')throw Error(site+' '+type)
     const area=document.getElementById('sl-voice-catalog')
     const rows=[...area.querySelectorAll('.vc-row')]
     const expected=stock[type]||[]
     if(rows.length!==expected.length)throw Error('wrong inventory '+site+' '+type)
     const shops=new Set(expected.map(row=>row[1]))
     if(+area.querySelector('.vc-figure').textContent!==shops.size)throw Error('shop count '+site)
     if(rows.length){
      const displayed=rows.map(row=>[row.querySelector('.vc-row-title').innerText,row.querySelector('.vc-name small').innerText,row.querySelector('.vc-value').innerText,row.querySelector('.vc-fact small').innerText])
      const exact=new Map()
      for(const [product,counter,price,day] of expected){
       const [name,zh]=SLStationStock.products[product],shop=SLStationStock.shops[counter]
       const label=SLStationZh.shop(shop)||shop
       const when=new Date(day*86400000).toISOString().slice(0,10)
       const key=[name,label,price.toLocaleString('en-US',{maximumFractionDigits:2}),when].join('|')
       exact.set(key,(exact.get(key)||0)+1)
      }
      for(const [title,shop,price,date] of displayed){
       const match=[...exact.keys()].find(k=>{const [name,s,p,d]=k.split('|');return (title===name||title.endsWith(' / '+name))&&shop===s&&price===p&&date.includes(d)})
       if(!match)throw Error('bad quote '+site+' '+[title,shop,price,date].join(' '))
       if(exact.get(match)===1)exact.delete(match);else exact.set(match,exact.get(match)-1)
      }
      if(exact.size)throw Error('missing quote '+site)
     }else{
      if(!area.querySelector('.vc-empty')?.textContent.includes('暂无'))throw Error('missing empty state '+site)
      totals.empty++
     }
     totals[type]+=rows.length
    }
   }
   SLVoiceCatalog.close()
   return totals
  })
  assert.deepEqual(report.stationStock,{sites:50,ships:308,parts:3906,empty:43})
  for(const key of ['Orison','__proto__','stanton/','pyro/Orison','stanton/Orison/..',null]){
   assert.equal(await ask('site.ships',key),'unavailable')
   assert.equal(await ask('site.parts',key),'unavailable')
  }
  await ask('site.parts','pyro/Checkmate')
  assert.equal(await view.locator('.vc-chip').count(),10)
  const shopBar=view.locator('.vc-bar')
  await shopBar.hover()
  await page.mouse.wheel(0,180)
  await page.waitForFunction(()=>document.querySelector('#sl-voice-catalog .vc-bar')?.scrollLeft>0,null,{timeout:1600})
  await view.locator('.vc-chip').nth(1).tap()
  assert.equal(new Set(await view.locator('.vc-name small').allTextContents()).size,1)
  await close()
  console.log(report)
  assert.ok(report.hits['ship.price']>=140&&report.hits['ship.weapons']>=150)
  assert.equal(report.hits['mineral.find'],37)
  assert.equal(Object.values(report.drives).reduce((n,v)=>n+v,0),188)
  assert.equal(report.drives.s4,0)
  for(const val of ['','__proto__','clip',null,'<img onerror=alert(1)>',{id:'clipper'}]){
   assert.equal(await ask('ship.price',val),'unavailable')
  }
  assert.equal(await ask('foo','clipper'),'unavailable')
  assert.equal(await ask('ship.price','clipper'),'opened')
  assert.match(await get(),/快帆/);assert.doesNotMatch(await get(),/战争版/)
  await view.locator('.vc-exit').tap()
  assert.equal(await view.count(),0)
  await ask('ship.price','clipperwikelowarspecial');assert.match(await get(),/暂无该型号/)
  await ask('ship.weapons','clipperwikelowarspecial');assert.match(await get(),/暂无独立/)
  await ask('ship.weapons','clipper');assert.match(await get(),/GT-220/)
  await ask('drive.shop','s2')
  assert.match(await get(),/Huracan/);assert.doesNotMatch(await get(),/Goliath/)
  const before=await view.locator('.vc-row').count()
  await view.locator('.vc-chip').nth(1).tap()
  assert.ok(await view.locator('.vc-row').count()<before)
  await page.keyboard.press('Escape');assert.equal(await view.count(),0)
  // Real emergency element and independent perimeter acknowledge/mute interactions.
  const model={flags:{hasVehicle:true},ship:{className:'RSI_Polaris'},defense:{hull:72}}
  const frame=m=>page.evaluate(m=>{EmergencyWarning.update(m,false,true);SLVoiceCatalog.update(m,false)},m)
  await frame(model);await ask('ship.weapons','polaris')
  await page.evaluate(()=>qa.alarms.forEach(cb=>cb(55)))
  assert.equal(await view.count(),0)
  await frame({...model,defense:{hull:7}})
  assert.equal(await ask('ship.price','polaris'),'blocked')
  assert.equal(await ask('site.parts','pyro/Checkmate'),'blocked')
  await page.locator('.sl-evac-mute').tap()
  assert.deepEqual(await page.evaluate(()=>qa.mute),[55])
  await page.locator('.emergency-warning').tap({position:{x:30,y:50}})
  assert.ok(await page.locator('.sl-hull-perimeter').isVisible())
  assert.equal(await ask('drive.shop','s2'),'blocked')
  await page.evaluate(()=>qa.alarms.forEach(cb=>cb(0)))
  await frame(model)
  assert.equal(await ask('ship.weapons','tiburon'),'opened')
  await frame({...model,ship:{className:'DRAK_Clipper'}})
  assert.equal(await view.count(),0)
  for(const m of [{...model,context:{lamps:{misl:'MAJOR_FLASHING'}}},{...model,quantum:{state:'TRAVELING',etaSeconds:2.8}}]){
   await frame(model);await ask('ship.price','clipper')
   await frame(m)
   assert.equal(await view.count(),0)
   assert.equal(await ask('ship.price','clipper'),'blocked')
  }
  await frame(model)
  for(const name of ['.missile-warning','.exit-advisory']){
   await ask('drive.shop','s1')
   await page.locator(name).evaluate(e=>e.hidden=false)
   assert.equal(await view.count(),0)
   await page.locator(name).evaluate(e=>e.hidden=true)
  }
  await page.evaluate(()=>qa.late=true)
  await ask('mineral.find','quantainium')
  await ask('drive.shop','s1')
  await page.evaluate(()=>qa.pending.shift()({version:'5.0',ore:{}}))
  assert.match(await get(),/S1/);assert.doesNotMatch(await get(),/量子矿/)
  await ask('mineral.find','quantainium')
  await page.evaluate(()=>{
   const [site,p]=Object.entries(AtlasData.locations).find(([,p])=>p.ship?.includes('Quantainium'))
   const list=p.ship.map(x=>x==='Quantainium'?3.27:null)
   qa.pending.shift()({version:'5.0',ore:{[site]:{ship:list}}})
   qa.late=false
  })
  assert.match(await get(),/3.3%/)
  assert.equal(await ask('mineral.list','quantainium'),'unavailable')
  assert.equal(await ask('mineral.list','all'),'opened')
  assert.equal(await view.locator('.vc-pick').count(),37)
  const choose=view.locator('.vc-pick[value=quantainium]')
  await view.locator('.vc-chip').filter({hasText:'船采'}).tap()
  assert.ok(await view.locator('.vc-pick').count()<37)
  await choose.scrollIntoViewIfNeeded()
  const offset=await view.locator('.vc-list').evaluate(e=>e.scrollTop)
  await choose.tap()
  assert.match(await get(),/量子矿/)
  assert.equal(await view.locator('.vc-exit').textContent(),'矿表')
  await view.locator('.vc-exit').tap()
  assert.equal(await view.locator('.vc-chip[aria-pressed=true]').textContent(),'船采')
  assert.ok(Math.abs(await view.locator('.vc-list').evaluate(e=>e.scrollTop)-offset)<2)
  await choose.tap()
  await page.keyboard.press('Escape')
  assert.equal(await choose.count(),1)
  await page.keyboard.press('Escape')
  assert.equal(await view.count(),0)
  const score=()=>page.evaluate(()=>{
   const root=document.querySelector('#sl-voice-catalog')
   const extent=root.getBoundingClientRect(),list=root.querySelector('.vc-list')
   const over=[root,...root.querySelectorAll('.vc-head,.vc-title,.vc-intro,.vc-row,.vc-row-label,.vc-foot,.vc-source,.vc-unit,.vc-figure,.vc-value,.vc-exit')]
    .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2)
    .map(e=>[e.className,e.clientWidth,e.scrollWidth]).slice(0,3)
   const exit=root.querySelector('.vc-exit'),b=exit.getBoundingClientRect()
   return {over,ok:extent.width<=innerWidth+1&&extent.height<=innerHeight+1&&
    root.scrollHeight<=root.clientHeight+1&&list.clientHeight>=56&&exit.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
    size:[list.clientWidth,list.clientHeight],palette:getComputedStyle(root).getPropertyValue('--accent')}
  })
  async function present([id,val,maker,w,h,lang,title]){
   await page.setViewportSize({width:w,height:h})
   const result=await page.evaluate(([id,val,maker,lang])=>{
    SLVoiceCatalog.close()
    document.body.dataset.maker=maker
    document.documentElement.lang=lang==='en'?'en':'zh-CN'
    return SLVoiceCatalog.open(id,val)
   },[id,val,maker,lang])
   assert.equal(result,'opened')
   const metric=await score()
   if(!metric.ok||metric.over.length)failures.push([id,val,maker,w,h,lang,metric])
   if(title)await page.screenshot({path:path.join(dir,title+'.png')})
   return metric
  }
  for(const shot of shots)await present(shot)
  const palette=new Set()
  let layouts=0
  for(const [w,h] of devices)for(const lang of ['zh','en'])for(const [i,maker] of makers.entries()){
   const [id,val]=shots[i%shots.length]
   const metric=await present([id,val,maker,w,h,lang])
   palette.add(metric.palette)
   layouts++
  }
  assert.ok(palette.size>=16)
  assert.equal(await page.evaluate(()=>qa.commands),0)
  for (const device of ['local','phone','desktop'])await integrated(browser,device)
  assert.deepEqual(requests,[])
  Object.assign(report,{layouts,palettes:palette.size,failures,commands:0})
  fs.writeFileSync(path.join(dir,'catalog-report.json'),JSON.stringify(report,null,2))
  assert.deepEqual(failures.slice(0,4),[])
  console.log('PASS',layouts,'layouts',palette.size,'distinct colors, both languages; no commands or external calls')
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
