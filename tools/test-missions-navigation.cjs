'use strict'
const path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {init}=require('./test-missions-transition.cjs')
const out=path.resolve('out/qa1226')
const capture=process.argv.includes('--record'),fast=process.argv.includes('--fast')
const name='mission-navigation-'+(process.env.SL_SHAKE||'r1')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const wait=ms=>page.waitForTimeout(fast?Math.min(ms,285):ms)
 const local='#phone-orbits',full='.atlas .nav-large .sl-space-camera'
 const snap=k=>fast?undefined:page.screenshot({path:path.join(out,name+'-'+k+'.png')})
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const pick=async text=>page.locator('.atlas .nav-row:visible').filter({hasText:text}).first().click()
 const search=async text=>{await page.locator('.atlas .atlas-search').fill(text);await wait(360);await pick(text)}
 // Hit-test the actual station art. Altitude, focus and camera movement
 // are intentionally left to the same renderer as the user's desktop.
 const openIcon=async key=>{
   await page.waitForFunction(key=>!!window.drawnStations?.[key]&&performance.now()-window.drawnStations[key].t<480,key)
   const stamp=await page.evaluate(key=>window.drawnStations[key],key)
   assert.ok(stamp.w>21&&stamp.h>11,'Station stamp too small')
   await page.mouse.click(stamp.x,stamp.y)
 }
 const shot=async key=>{
   await page.locator('.atlas .sl-port-scene[data-port="'+key+'"]').waitFor()
   await wait(1180);await snap(key)
 }
 async function run(){
  await wait(950)
  await page.evaluate(fast=>{
   const start=performance.now()
   window.journey=setInterval(()=>{
    const progress=Math.min(1,(performance.now()-start)/(fast?1440:4300))
    model.quantum={state:'TRAVELING',dest:'Seraphim Station',travelProgress:progress,remainingM:Math.round((1-progress)*840000),etaSeconds:4.3+4.5*(1-progress)}
    model.location={map:{system:'stanton',origin:'Crusader',originName:'Orison',originZh:'奥里森',destination:'Crusader',destName:'Seraphim Station',destZh:'炽天使空间站',progress}}
    if(progress===1)clearInterval(window.journey)
   },40)
  },fast)
  await page.locator(local+' .sl-space-camera[data-route="local-3d"]').waitFor()
  await page.waitForFunction(()=>Number(document.querySelector('#phone-orbits .sl-space-camera')?.dataset.fraction)>.41)
  await snap('intra')
  await page.waitForFunction(()=>Number(document.querySelector('#phone-orbits .sl-space-camera')?.dataset.fraction)>.985)
  await page.evaluate(()=>{clearInterval(window.journey);model.quantum={state:'IDLE'};model.location={map:{system:'stanton',place:'Seraphim Station',zh:'炽天使空间站',body:'Crusader',level:'station'}}})
  await page.locator(local+' .sl-port-scene[data-port="seraphim"]').waitFor()
  await wait(1650);await snap('arrival')
  await page.evaluate(()=>{model.location={map:{system:'stanton',place:'Hurston',body:'Hurston',level:'body',zh:'赫斯顿'}}})
  await wait(1250)
  await page.evaluate(fast=>{
    const start=performance.now()
    window.scenario=setInterval(()=>{
     const progress=Math.min(1,(performance.now()-start)/(fast?1660:5340))
     model.quantum={state:'TRAVELING',dest:'Area18',travelProgress:progress,remainingM:Math.round((1-progress)*3.2e10),etaSeconds:4.9+4.8*(1-progress)}
     model.location={map:{system:'stanton',origin:'Hurston',originName:'Hurston',originZh:'赫斯顿',destination:'ArcCorp',destName:'Area18',destZh:'十八区',progress}}
     if(progress===1)clearInterval(window.scenario)
    },40)
  },fast)
  const loc=page.locator(local+' .sl-space-camera')
  await page.locator(local+' .sl-space-camera[data-track="leg"]').waitFor()
  assert.equal(await loc.getAttribute('data-to'),'Area18')
  await page.waitForFunction(()=>Number(document.querySelector('#phone-orbits .sl-space-camera')?.dataset.fraction)>.41)
  await snap('leg')
  await page.waitForFunction(()=>Number(document.querySelector('#phone-orbits .sl-space-camera')?.dataset.fraction)>.976)
  await page.evaluate(()=>{clearInterval(window.scenario);model.quantum={state:'IDLE'};model.location={map:{system:'stanton',place:'Area18',zh:'十八区',body:'ArcCorp',level:'city'}}})
  await page.locator(local+' .sl-port-scene[data-port="area18"]').waitFor()
  await wait(1380);await snap('area18')
  await page.locator(local).click()
  await page.locator(full).waitFor()
  await wait(1250);await snap('system')
  assert.doesNotMatch(await page.locator(full).getAttribute('data-orbitals'),/Grim HEX/)
  assert.match(await page.locator(full).getAttribute('data-orbitals'),/Seraphim Station/)
  assert.ok(await page.evaluate(()=>Boolean(window.drawnStations?.seraphim&&!window.drawnStations?.hex)))
  await pick('十字军')
  await page.locator(full+'[data-scope="Crusader"]').waitFor()
  assert.match(await page.locator(full).getAttribute('data-orbitals'),/Grim HEX/)
  await wait(1180);await snap('crusader')
  await pick('耶拉')
  await wait(810)
  await openIcon('hex')
  await shot('hex')
  assert.ok(await page.locator('.atlas .stock-pick').isVisible())
  await page.locator('.atlas .stock-pick select').selectOption('sell')
  await page.locator('.atlas .stock-refresh button').click()
  await wait(1200);await snap('hex-sell')
  await page.locator('.atlas .stock-pick select').selectOption('arms')
  await wait(800)
  if(!fast){
   await page.locator('.stock-items .atlas-quote').first().evaluate(p=>p.scrollIntoView({behavior:'smooth',block:'center'}))
   await wait(1370);await snap('hex-arms')
  }
  await page.locator('.atlas .sl-port-return').click()
  await wait(780)
  await page.locator('.atlas [data-region="nyx"]').click()
  await page.locator(full+'[data-scope="nyx"]').waitFor()
  assert.match(await page.locator(full).getAttribute('data-orbitals'),/Levski/)
  await wait(1190);await snap('nyx')
  await pick('德拉玛')
  await page.locator(full+'[data-scope="Delamar"]').waitFor()
  await wait(1590);await snap('delamar');await wait(1010)
  await openIcon('levski')
  await shot('levski')
  await page.locator('.atlas .stock-pick select').selectOption('buy')
  await wait(1260);await snap('levski-buy')
  await page.locator('.atlas .stock-pick select').selectOption('ships')
  await wait(1080)
  if(!fast){
   await page.locator('.stock-items .atlas-quote').first().evaluate(p=>p.scrollIntoView({behavior:'smooth',block:'center'}))
   await wait(1450);await snap('levski-ships')
  }
  await page.locator('.atlas .nav-back').click()
  await wait(820)
 }
 try{
  page.setDefaultTimeout(5900)
  await init(page)
  const raw=require('./test-missions-prices.cjs').samples()
  const stock=require('../MERIDIAN-1.2/app/src/station-quotes.cjs').create({file:null,get:async name=>raw[name]})
  await page.exposeFunction('offlineSite',(key,refresh)=>stock.site(key,refresh))
  await page.evaluate(()=>{
   monitor.stationQuotes=window.offlineSite
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
   window.drawnStations={};
   const ids=new Map(['hex','seraphim','levski'].flatMap(key=>[false,true].map(mono=>[LandmarkRelief.marker(key,mono),key])))
   proto.drawImage=function(src,...args){
    const key=ids.get(src);
    if(key&&this.canvas.matches('.atlas .nav-large .sl-space-camera')&&this.globalAlpha>.75){
     const [x,y,w,h]=args,rect=this.canvas.getBoundingClientRect()
     const p=this.getTransform().transformPoint({x:x+w/2,y:y+h/2})
     window.drawnStations[key]={x:rect.left+p.x*rect.width/this.canvas.width,y:rect.top+p.y*rect.height/this.canvas.height,w,h,t:performance.now()}
    }
    return draw.call(this,src,...args)
   }
  })
  if(capture)await require('./record-display.cjs')(page,name,run)
  else await run()
  assert.deepEqual(errors,[])
  assert.deepEqual(await page.evaluate(()=>act),[])
  console.log('PASS route and arrival, parent selection, Nyx and Stanton, Grim HEX and Levski stock. No game commands.')
 }catch(e){
  await page.screenshot({path:path.join(out,name+'-failed.png')})
  console.error(e.stack.slice(0,680))
  console.error(await page.locator('.atlas .nav-choices').first().textContent().then(x=>x.slice(0,274)).catch(()=>'-'))
  process.exitCode=1
 }finally{await browser.close()}
})()