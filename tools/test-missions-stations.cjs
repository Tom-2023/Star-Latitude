'use strict'
// Records only an isolated local renderer. No video on the host screen, game
// connection or real commands. The public inventory responses are local fixtures.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {init}=require('./test-missions-transition.cjs')
const base=path.resolve('out/qa1226'),name='mission-stations-'+(process.env.SL_SHAKE||'r4')
const fast=process.argv.includes('--fast'),capture=process.argv.includes('--record')
const report=[]
const shot=(page,id)=>page.screenshot({path:path.join(base,name+'-'+id+'.png')})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 page.setDefaultTimeout(7500)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,250))})
 const wait=ms=>page.waitForTimeout(fast?Math.min(380,ms):ms)
 const picture=async k=>{if(!fast)await shot(page,k)}
 const area='#phone-orbits',map='.atlas .nav-large .sl-space-camera',pictureBox='.atlas .nav-large .sl-port-scene'
 const pick=async text=>page.locator('.atlas .nav-row:visible').filter({hasText:text}).first().click()
 const via=async key=>{
  await page.waitForFunction(key=>{const hit=window.icons?.[key];return hit&&performance.now()-hit.time<310&&hit.el===document.querySelector('.atlas .nav-large .sl-space-camera')},key)
  const point=await page.evaluate(k=>{const {x,y,w,h}=window.icons[k];return {x,y,w,h}},key)
  assert.ok(point.w>=27&&point.h>=14)
  await page.mouse.click(point.x,point.y)
  const art=page.locator(pictureBox+'[data-port="'+key+'"]')
  await art.waitFor()
  await wait(1280);await picture(key)
  assert.ok(await page.locator('.atlas .stock-pick').isVisible())
  const b=await art.boundingBox()
  if(!fast){
   await page.mouse.move(b.x+b.width*.68,b.y+b.height*.62,{steps:15})
   await page.mouse.move(b.x+b.width*.23,b.y+b.height*.37,{steps:25})
   await page.mouse.move(b.x+b.width*.79,b.y+b.height*.75,{steps:34})
   await wait(810)
  }
  const summary=page.locator('.atlas .stock-about summary')
  const category=page.locator('.atlas .stock-pick select')
  await category.selectOption(key==='hex'?'arms':'ships')
  const prices=page.locator('.atlas .stock-items .atlas-quote')
  await prices.first().waitFor()
  const firstQuote=await prices.first().innerText()
  assert.match(firstQuote,/[\u4e00-\u9fff]/)
  assert.match(firstQuote,/[A-Za-z]/)
  if(!fast){
   await summary.click();await wait(1120);await picture(key+'-shops')
   await summary.click();await wait(430)
   await prices.first().evaluate(p=>p.scrollIntoView({behavior:'smooth',block:'center'}))
   await wait(1420);await picture(key+'-list');await wait(920)
   await category.evaluate(p=>p.scrollIntoView({behavior:'smooth',block:'start'}));await wait(560)
  }
  report.push({key,hit:point,opened:true,firstQuote})
 }
 const locate=async(key,place,body,system,amber=false)=>{
  await page.evaluate(({place,body,system,amber})=>{
   model.ship=amber?{name:'Drake Ironclad Assault',makerKey:'drak',nameEn:'Ironclad Assault',nameZh:'铁甲突袭',manufacturer:'Drake Interplanetary',role:'Heavy Drop Ship'}:window.originalShip
   model.location={map:{place,body,system,level:'station'}}
  },{place,body,system,amber})
  const art=page.locator(area+' .sl-port-scene[data-mini][data-port="'+key+'"]:not([inert])')
  await art.waitFor()
  await wait(1480)
  assert.equal(await art.getAttribute('data-print'),amber?'amber':'relief')
  await picture(key+'-'+(amber?'amber':'rsi'))
 }
 const play=async()=>{
  await locate('seraphim','Seraphim Station','Crusader','stanton')
  await locate('hex','Grim HEX','Crusader','stanton')
  await page.locator(area).click()
  await page.locator(map).waitFor();await wait(1280)
  assert.doesNotMatch(await page.locator(map).getAttribute('data-orbitals'),/Grim HEX/)
  assert.match(await page.locator(map).getAttribute('data-orbitals'),/Seraphim Station/)
  await pick('十字军')
  await page.locator(map+'[data-scope="Crusader"]').waitFor()
  await wait(1450);await picture('crusader');await via('hex')
  await page.locator('.atlas .sl-port-return').click()
  await wait(860)
  await page.locator('.atlas [data-region="nyx"]').click()
  await page.locator(map+'[data-scope="nyx"]').waitFor()
  await wait(1450)
  assert.doesNotMatch(await page.locator('.atlas .sl-space-status').innerText(),/undefined|null|NaN/)
  await picture('nyx')
  await pick('德拉玛')
  await page.locator(map+'[data-scope="Delamar"]').waitFor()
  await wait(1590);await picture('delamar');await via('levski')
  await page.locator('.atlas .nav-back').click()
  await wait(780)
  await locate('levski','Levski','Delamar','nyx')
  await locate('levski','Levski','Delamar','nyx',true)
  await locate('hex','Grim HEX','Crusader','stanton',true)
  await wait(860)
 }
 try{
  await init(page)
  const samples=require('./test-missions-prices.cjs').samples()
  const quotes=require('../MERIDIAN-1.2/app/src/station-quotes.cjs').create({file:null,get:async k=>samples[k]})
  await page.exposeFunction('fixtureMarket',(s,r)=>quotes.site(s,r))
  await page.evaluate(()=>{
   window.originalShip=model.ship
   monitor.stationQuotes=window.fixtureMarket
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
   window.icons={}
   const keys=new Map(['hex','seraphim','levski'].flatMap(id=>[true,false].map(m=>[LandmarkRelief.marker(id,m),id])))
   proto.drawImage=function(img,...a){
    const key=keys.get(img)
    if(key&&this.globalAlpha>.68&&this.canvas.matches('.atlas .nav-large .sl-space-camera')){
     const [x,y,w,h]=a,c=this.canvas.getBoundingClientRect(),p=this.getTransform().transformPoint({x:x+w/2,y:y+h/2})
     window.icons[key]={x:c.x+p.x*c.width/this.canvas.width,y:c.y+p.y*c.height/this.canvas.height,w,h,el:this.canvas,time:performance.now()}
    }
    return draw.call(this,img,...a)
   }
  })
  if(capture)await require('./record-display.cjs')(page,name,play)
  else await play()
  assert.deepEqual(errors,[])
  assert.deepEqual(await page.evaluate(()=>act),[])
  fs.writeFileSync(path.join(base,name+'.json'),JSON.stringify(report,null,2))
  console.log('PASS station art and center hits, both palettes',report)
 }catch(e){
  console.error(e.stack.slice(0,720))
  await shot(page,'failed')
  process.exitCode=1
 }finally{await browser.close()}
})()
