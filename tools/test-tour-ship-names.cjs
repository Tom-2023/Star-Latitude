'use strict'
// No service beyond the local test MobileHost. No manual control or game connection.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const v=path.join(src,'renderer/v5')
const read=k=>fs.readFileSync(path.join(v,k+'.js'),'utf8')
const D=require(path.join(v,'ship-layouts')),C=require(path.join(src,'telemetry/ship-catalog.cjs'))
const {shipProfile}=require(path.join(src,'telemetry/ship-profile.cjs'))
global.DeckIndex=D
const tour=require(path.join(v,'command-tour-spec'))
const cockpit=vm.runInNewContext(read('cockpit')+'\n;Cockpit',{window:{StarDisplay:{en:false}},document:{currentScript:{src:'file:///v5/cockpit.js'}},URL,DeckIndex:D})
const stock=vm.runInNewContext(read('station-stock')+'\n;SLStationStock')
const base=path.resolve(__dirname,'../out/qa1226/tour-ship-names')
fs.mkdirSync(base,{recursive:true})
const cases=[
 ['铁甲突击型','ironcladassault','铁甲突袭'],['狂鲨','tiburon','激光鲨'],['鲨鱼','tiburon','激光鲨'],
 ['鲨鱼 维克罗 战斗','tiburonwikelowarspecial','激光鲨 维科洛战争版'],
 ['墨丘利','mercury','水星快递'],['毛毛虫','caterpillar','毛虫'],['海恩','hyun','混元'],
 ['财富号','fortune','财运'],['救赎','salvation','拯救'],['救赎者','redeemer','救赎者'],['匕首','shiv','锈刃'],
 ['快帆','clipper','快帆'],['快帆 维科洛战争版','clipperwikelowarspecial','快帆 维科洛战争版'],
 ['短剑 海盗','gladiuspirateedition','短剑 海盗版'],
 ['铁甲 突袭 维科洛战争版','ironcladassaultwikelowarspecial','铁甲突袭 维科洛战争版'],
 ['锐轮','railen','锐伦'],['星座 Mk V 半人马座','constellationmkvcentaurus','星座 半人马座'],
 ['P-72','p72archimedes','P-72 阿基米德'],['焰火联合','meteorpyamexec','流星 焰火联合']
]
function verify(){
 const report={models:0,classes:0,aliases:0,lookups:0,catalog:0,vehicleProducts:0,slots:0,variants:0}
 const seen=new Set()
 for(const r of D.rows){
  report.models++
  assert(!seen.has(D.clean(r.zh)),r.id+' duplicate display name');seen.add(D.clean(r.zh))
  assert(!/飞剪|维克罗|战斗 版|版 版|铁甲突击型/.test(r.zh),r.id+' leaked old name')
  const linked=C.find(o=>o.name===r.name)
  if(linked){assert.equal(linked.nameZh,r.zh);report.catalog++}
  for(const name of [r.id,r.name,r.zh,...r.aliases||[],...r.classes||[]]){
   const expected=D.classLabel(name,r)||r
   assert.equal(D.identify(name)?.id,r.id,name)
   assert.equal(D.identify({nameZh:name})?.id,r.id,name)
   const profile=shipProfile({name})
   assert.equal(profile.nameZh,expected.zh,name)
   assert.equal(profile.nameEn,expected.name,name)
   assert.equal(cockpit.shipName({name}),expected.zh+'  /  '+expected.name,name)
   assert.equal(cockpit.shipName({nameZh:name}),expected.zh+'  /  '+expected.name,name)
   const spec=tour.resolve(r.id)
   if(spec)assert.equal(tour.resolve(name)?.id,spec.id,name)
   report.lookups++
  }
  if(r.aliases)report.aliases+=r.aliases.length
  if(r.classes)report.classes+=r.classes.length
  if(r.classLabel){
   const s=r.classLabel
   assert(r.classes.map(n=>n.toLowerCase()).includes(s.cls))
   const a=shipProfile({className:s.cls}), b=shipProfile({name:r.name})
   assert.equal(a.nameZh,s.zh)
   assert.equal(a.nameEn,s.name)
   for(const k of ['cargoScu','size','padType','lengthM','makerKey'])assert.equal(a[k],b[k],s.name+' '+k)
   assert.equal(cockpit.shipName({className:s.cls,nameZh:r.zh}),s.zh+'  /  '+s.name)
   assert.equal(cockpit.shipName({nameEn:a.nameEn,nameZh:a.nameZh}),s.zh+'  /  '+s.name)
   report.variants++
  }
  if(/wikelo/i.test(r.name)){
   const short=cockpit.shortNames(r)
   assert(!/维[克科]/.test(short.cn)&&!short.model.toLowerCase().includes('wikelo'),r.id)
   assert.equal(short.tag,r.zh.split(' ').at(-1),r.id)
  }
 }
 for(const [term,id,zh] of cases){
  assert.equal(D.byId.get(id)?.zh,zh,id)
  if(term==='焰火联合')continue
  assert.equal(D.identify(term)?.id,id,term)
  assert.equal(shipProfile({nameZh:term}).nameZh,zh,term)
 }
 for(const bad of ['飞剪船','飞剪','飞剪船 战斗','飞剪 维科洛战争版','未知型号'])assert.equal(D.identify(bad),null)
 const vehicles=new Set()
 for(const site of Object.values(stock.sites))for(const type of ['ships','rent'])for(const [n] of site[type]||[]){
  vehicles.add(n);report.slots++
  const [en,zh]=stock.products[n]
  assert.equal(D.identify(zh)?.zh,zh,zh)
  const byEn=D.identify(en)
  if(byEn)assert.equal(byEn.zh,zh,en)
 }
 report.vehicleProducts=vehicles.size
 const shiv=stock.products.map(([en,cn],i)=>[i,en,cn]).filter(([,en])=>en==='Shiv')
 assert.equal(shiv.length,2)
 for(const [index,,cn] of shiv)assert.equal(cn,vehicles.has(index)?'锈刃':'')
 assert.equal(report.models,308)
 assert.equal(report.classes,331)
 assert.equal(report.catalog,228)
 assert.equal(report.variants,3)
 assert.equal(report.vehicleProducts,181)
 const file=path.join(base,'ship-names.json')
 if(fs.existsSync(file)){
  const a=JSON.parse(fs.readFileSync(file))
  assert.deepEqual(a.review,[])
  assert.equal(a.names.length,D.rows.length)
  for(const reviewed of [...a.names,...a.additional]){
   if(reviewed.localLabel)assert.equal(D.identify(reviewed.localLabel)?.id,reviewed.id,reviewed.localLabel)
   if(reviewed.old&&reviewed.old!=='短剑 海盗版 版')assert.equal(D.identify(reviewed.old)?.id,reviewed.id)
  }
 }
 return report
}

async function screens(){
 const {launch,fixture}=require('./test-replay-platform.cjs')
 const {install,issues}=require('./test-idle.cjs')
 const browser=await launch()
 const results=[]
 try{
  for(const phone of [false,true]){
   const env=await install(browser,phone,{prefs:{boot:-1,language:'zh',greeting:{mode:'seat',nickname:'星纬'}}})
   const {page,host,sample}=env
   try{
    const m=fixture()
    m.ship={name:'Polaris',makerKey:'rsi',nameEn:'Polaris',nameZh:'北极星'}
    const connected={kind:'connected',paired:true}
    if(host)host.send('status',connected)
    else await page.evaluate(k=>link(k),connected)
    for(let i=1;i<=12;i++){
     m.frameSeq=i;m.timestamp=Date.now()
     if(host)host.frame(m)
     else await page.evaluate(k=>tm(k),m)
     await sample(84)
    }
    await page.locator('.cockpit:visible').first().waitFor()
    await page.setViewportSize(phone?{width:390,height:844}:{width:1366,height:768})
    await page.evaluate(()=>ShipAtlas.open({name:'Polaris'},{manual:true,persistent:true}))
    await page.locator('.sl-atlas [data-sl=pick]').click()
    const input=page.locator('.sl-atlas .sl-query')
    for(const [word,id,title] of cases){
     await input.fill(word)
     const result=page.locator('.sl-atlas [data-sl="choose:'+id+'"] b')
     assert.equal(await result.textContent(),title,(phone?'phone':'desktop')+' '+word)
    }
    await input.fill('维科洛')
    await sample(180)
    const expected=D.rows.filter(r=>r.zh.includes('维科洛')||r.classLabel?.zh?.includes('维科洛')).length
    assert.equal(await page.locator('.sl-atlas .sl-results [data-sl^="choose:"]').count(),expected)
    await page.screenshot({path:path.join(base,(phone?'phone':'display')+'-fleet.png')})
    for(const x of D.rows.filter(r=>r.classLabel)){
     await input.fill(x.classLabel.zh)
     const tab=page.locator('.sl-atlas [data-sl="choose:'+x.id+'"]')
     assert.equal(await tab.locator('b').textContent(),x.classLabel.zh)
     assert((await tab.locator('span').textContent()).includes('共用基础图'))
     if(x.id==='polaris')await page.screenshot({path:path.join(base,(phone?'phone':'display')+'-polaris-edition.png')})
     await tab.click()
     assert((await page.locator('.sl-atlas [data-sl=pick]').textContent()).includes(x.classLabel.zh))
     await page.locator('.sl-atlas [data-sl=pick]').click()
    }
    for(const x of D.rows.filter(r=>r.classLabel)){
     await page.evaluate(cls=>ShipAtlas.open({className:cls},{manual:true,persistent:true}),x.classLabel.cls)
     await sample(100)
     const label=await page.locator('.sl-atlas [data-sl=pick]').textContent()
     assert(label.includes(x.classLabel.zh),label)
    }
    await page.evaluate(()=>ShipAtlas.close())
    results.push({device:phone?'phone':'desktop',cards:cases.length,editionResults:expected,distinctHeaders:3})
   }finally{await env.stop()}
  }
 }finally{await browser.close()}
 assert.deepEqual(issues,[])
 return results
}
async function main(){
 const report=verify()
 if(process.argv.includes('--screens'))report.screens=await screens()
 fs.writeFileSync(path.join(base,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
