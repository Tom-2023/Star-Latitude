'use strict'
// Desktop with simulated telemetry, phone with isolated loopback MobileHost. No remote service.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const {pathToFileURL}=require('node:url')
const {launch,fixture,out,panelSrc}=require('./test-replay-platform.cjs')
const {MobileHost}=require(path.join(panelSrc,'mobile-host.cjs'))
const renderer=path.join(panelSrc,'renderer'),dir=path.join(renderer,'v5')
const results=[],errors=[]
const read=p=>fs.readFileSync(p,'utf8')
const zh=/[\u4e00-\u9fff]/
function names(){
 const box={window:{}}
 vm.runInNewContext(read(path.join(dir,'station-stock.js'))+'\n;window.stock=SLStationStock;\n'+read(path.join(dir,'station-zh.js')),box)
 const {stock:{products,shops,sites},SLStationZh:lex}=box.window
 const before=products.filter(([_,n])=>n).length
 for(const [en,cn] of products){
  const text=lex.product(en,cn)
  assert.match(text,zh,en)
  assert.ok(!/[\r\n<>{}\\]/.test(text),en)
  assert.ok(text.length<=45,en)
 }
 for(const raw of shops)assert.match(lex.shop(raw),zh,raw)
 assert.equal(lex.product('Shiv','匕首'),'匕首') // Legacy caller-supplied translation
 assert.deepEqual(products.filter(([en])=>en==='Shiv').map(([en,cn])=>lex.product(en,cn)).sort().join(','),['锈刃','小刀'].sort().join(','))
 assert.equal(lex.product('Shiv'),'小刀')
 assert.equal(lex.product('Guardian','守护者'),'守护者')
 assert.equal(lex.product('Guardian'),'守卫')
 assert.equal(lex.product('M2C "Swarm"'),'M2C “蜂群” 点防御炮塔')
 assert.equal(lex.product('RediMake Item Fabricator'),'即成 物品制造器')
 assert.equal(lex.product('Bendix'),'奔德士')
 assert.equal(lex.product('RN-7s'),'燃料喷嘴')
 assert.equal(lex.product('Ship Ammunition - Size 1'),'飞船弹药 - 尺寸 1')
 assert.equal(lex.product('Rieger-C2 Module'),'里格-C2 模组')
 assert.equal(lex.product('Cascade'),'喷流')
 assert.equal(lex.product('nonexistent'),'')
 assert.equal(lex.shop('__proto__'),'')
 assert.equal(lex.shop('New Deal - Crusader Showroom - Orison'),'全新交易 · 十字军展厅 · 奥里森')
 assert.equal(lex.shop('Traveler Rentals - August Dunlow Spaceport - Orison'),'旅行者租赁 · 奥古斯特·顿洛空港 · 奥里森')
 const ori=sites['stanton/Orison']
 results.push({before,products:products.length,shops:shops.length,sites:Object.keys(sites).length,orisonRows:Object.values(ori).flat().length})
 for(const f of ['index.html','demo.html']){
  const scripts=read(path.join(renderer,f))
  assert.match(scripts,/station-stock\.js"><\/script>\s*<script src="v5\/station-zh\.js"><\/script>\s*<script src="v5\/station-market\.js"/)
 }
 const routes=require(path.join(dir,'ground-data.js'))
 for(const [net,id,keys] of [
  ['orison',3,['普罗维登斯','天意平台','Providence Platform']],
  ['orison',4,['邓洛太空港','奥古斯特·顿洛空港','August Dunlow Spaceport']],
  ['siege',1,['索兰基','索兰奇','Solanki']],
  ['siege',4,['哈特摩','哈特莫尔','Hartmoore']]
 ]){
  for(const key of keys){
   assert.ok(routes.match(routes.nets[net].nodes[id],key),key)
   assert.equal(routes.resolve([key])?.id,net,key)
  }
 }
}
const endpoint='stanton/Orison'
async function run(browser,phone,lang){
 const kind=(phone?'phone':'display')+'-'+lang,m=fixture()
 const page=await browser.newPage({viewport:phone?{width:926,height:428}:{width:1366,height:768},hasTouch:phone,deviceScaleFactor:1})
 let host,timer
 page.setDefaultTimeout(7000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(!/^(file:|blob:|data:|http:\/\/127\.0\.0\.1:)/.test(r.url()))errors.push('unexpected request')})
 const wait=ms=>page.waitForTimeout(ms)
 const pick=async locator=>phone?locator.tap():locator.click()
 const snap=async tag=>{await wait(250);await page.screenshot({path:path.join(out,'station-zh-'+kind+'-'+tag+'.png')})}
 const quote=(name,force)=>name===endpoint&&force?{key:endpoint,rows:[['buy','Ship Ammunition - Size 1','Covalex Shipping - Providence Platform - Orison',32101,1797937213,2]],updated:1797937213000}:null
 const frame=()=>{m.timestamp=Date.now();m.frameSeq++;return m}
 try{
  if(phone){
   host=new MobileHost({permitted:()=>false,press:()=>{throw Error('unexpected game command')},state:()=>({unit:'phone',kind:'connected',tour:false,demo:false,displayPrefs:{boot:0,language:lang,pilotTour:false,phonePage:'auto'}})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   host.stationQuotes=quote
   timer=setInterval(()=>host.frame(frame()),100)
   await page.goto(host.invite().url);await page.waitForSelector('#link.ready',{state:'attached',timeout:9500})
  }else{
   await page.exposeFunction('quotes',quote)
   await page.addInitScript(()=>{
    window.monitor={onHardware(){},onControl:f=>window.control=f,onTelemetry:f=>window.tm=f,onVoice(){},
     onTelemetryStatus:f=>window.link=f,press(){throw Error('unexpected game command')},report(){},stationQuotes:(...a)=>window.quotes(...a)}
    window.displaySettings={listen:f=>window.pref=f}
   })
   await page.goto(pathToFileURL(path.join(renderer,'index.html')).href+'?boot=0&lang='+lang+'&shift=off')
   await page.evaluate(l=>{control({visible:true,steady:true,displayPrefs:{desktopPage:'auto',language:l,pilotTour:false}});link({kind:'connected'})},lang)
   timer=setInterval(()=>page.evaluate(x=>tm(x),frame()).catch(()=>{}),110)
  }
  await page.waitForSelector('.cockpit:visible');await wait(1200)
  assert.equal(await page.evaluate(()=>typeof window.SLStationZh?.product),'function')
  await pick(page.locator('#phone-orbits:visible').first())
  const search=page.locator('.atlas .atlas-search:visible')
  await search.fill('Orison');await wait(350)
  await pick(page.locator('.atlas .nav-row:visible').filter({hasText:'Orison'}).first())
  const box=page.locator('.atlas .stock-sheet:visible'),type=box.locator('select'),input=box.locator('input'),rows=box.locator('.atlas-quote')
  await box.waitFor()
  await type.selectOption('arms')
  const check=async word=>{
   await input.fill(word);await wait(160)
   const list=await rows.allTextContents()
   assert.ok(list.length,'no match for '+word)
   return list
  }
  await type.selectOption('ships')
  assert.deepEqual(await check('墨丘利'),await check('水星快递'))
  await type.selectOption('rent')
  const fortune=await check('财富号')
  if(lang==='zh')assert.match(fortune[0],/财运/)
  else assert.doesNotMatch(fortune[0],zh)
  assert.deepEqual(await check('财运'),fortune)
  assert.deepEqual(await check('救赎'),await check('拯救'))
  await input.fill('');await type.selectOption('arms')
  const en=await check('AD4B')
  if(lang==='zh')assert.match(en[0],/实弹加特林/)
  else assert.doesNotMatch(en[0],zh)
  assert.deepEqual(await check('AD4B 实弹加特林'),en)
  await input.fill('');await type.selectOption('parts')
  assert.deepEqual(await check('林斯特龙'),await check('Lindstrom'))
  await input.fill('');await type.selectOption('ammo')
  await check('弹匣')
  await input.fill('');await type.selectOption('arms')
  await check('Cousin Crow')
  const extents=[]
  for(const [width,height] of phone?[[390,844],[720,720],[926,428]]:[[1050,1680],[1024,768],[1366,768]]){
   await page.setViewportSize({width,height});await wait(280)
   const bounds=await box.evaluate(el=>Math.max(...[el,...el.querySelectorAll('button,.atlas-quote b,.atlas-quote small')].filter(v=>v.offsetWidth>0).map(v=>v.scrollWidth-v.clientWidth)))
   assert.ok(bounds<3,'overflow '+width+' × '+height+' by '+bounds)
   extents.push([width,height,bounds])
  }
  await type.evaluate(el=>el.scrollIntoView({block:'start'}));await snap('weapons')
  await pick(box.locator('.stock-about summary'))
  const rental=box.locator('.stock-about button').filter({hasText:'Traveler Rentals'}).first()
  await rental.evaluate(el=>el.scrollIntoView({block:'center'}));await snap('shops')
  if(lang==='zh')assert.match(await rental.innerText(),/旅行者租赁/)
  else assert.doesNotMatch(await rental.innerText(),zh)
  await pick(rental)
  assert.ok((await rows.count())>0)
  assert.equal(await type.inputValue(),'rent')
  assert.deepEqual(await check('旅行者租赁'),await check('Traveler Rentals'))
  await input.fill('天意平台');await wait(160);assert.equal(await rows.count(),0)
  await input.fill('');await type.selectOption('buy')
  await pick(box.locator('.stock-refresh button'))
  await rows.filter({hasText:'32,101'}).first().waitFor()
  const cnPrice=await check('飞船弹药')
  assert.deepEqual(await check('Ship Ammunition'),cnPrice)
  assert.equal(cnPrice.length,1)
  assert.match(cnPrice[0],/32,101/)
  assert.match(cnPrice[0],/2 SCU/)
  if(lang==='zh')assert.match(cnPrice[0],/飞船弹药 - 尺寸 1/)
  await search.fill('Grim HEX');await wait(300)
  await pick(page.locator('.atlas .nav-row:visible').filter({hasText:/Grim HEX/i}).first())
  await type.waitFor()
  await type.selectOption('arms');await input.fill('')
  await type.scrollIntoViewIfNeeded()
  const stockNames=await rows.locator('b').allTextContents()
  assert.ok(stockNames.length>0)
  const shopNames=await rows.locator('small').allTextContents()
  const content=await box.locator('summary, select option, .stock-refresh button').allTextContents()
  for(const name of [...stockNames,...shopNames,...content]){
   if(lang==='zh')assert.match(name,zh,name)
   else assert.doesNotMatch(name,zh)
   assert.match(name,/[A-Za-z]/,name)
  }
  await snap('grim-hex')
  await type.evaluate(el=>el.scrollIntoView({block:'start'}))
  await snap('grim-items')
  results.push({kind,extents,grimLabels:content.length+stockNames.length+shopNames.length,onlineFixture:true})
 }catch(e){
  await snap('failure').catch(()=>{})
  throw e
 }finally{clearInterval(timer);host?.stop();await page.close()}
}
;(async()=>{
 names()
 if(!process.argv.includes('--names')){
  const browser=await launch()
  try{for(const phone of [false,true])for(const lang of ['zh','en'])await run(browser,phone,lang)}
  finally{await browser.close()}
 }
 assert.deepEqual(errors,[])
 fs.writeFileSync(path.join(out,'station-zh-test.json'),JSON.stringify({results,errors},null,2))
 console.log(JSON.stringify(results))
})().catch(e=>{console.error(e.message.slice(0,350),e.stack.split('\n').filter(x=>x.includes('test-station-zh')).slice(0,3));process.exitCode=1})
