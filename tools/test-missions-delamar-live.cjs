'use strict'
// Capture the real local desktop map with a synthetic touch gesture.
// The small contact ring is a test overlay, never shipped to the renderer.
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {init}=require('./test-missions-transition.cjs')
const base=path.resolve('out/qa1226'),maker=process.argv[2]||'rsi',tag=process.argv[3]||'r7'
const name='mission-delamar-'+tag+'-'+maker
const capture=process.argv.includes('--record'),quick=process.argv.includes('--quick')
const catalog=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
const ships={
 default:['Test display','Test display','基础仪表','Unknown','Transport'],
 drak:['Drake Ironclad Assault','Ironclad Assault','铁甲突袭','Drake Interplanetary','Heavy Drop Ship'],
 orig:['Origin 890 Jump','890 Jump','890 跃迁','Origin Jumpworks','Luxury Touring'],
 aegs:['Aegis Idris-P','Idris-P','伊德里斯 P','Aegis Dynamics','Frigate']
}
for(const item of catalog)if(!ships[item.code])ships[item.code]=[item.manufacturer+' '+item.name,item.name,item.nameZh,item.manufacturer,item.role]
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 const page=await browser.newPage({viewport:{width:1920,height:1080},hasTouch:true})
 const long=process.argv.includes('--long')
 const wait=ms=>page.waitForTimeout(quick?Math.min(500,ms):ms)
 const snap=key=>page.screenshot({path:path.join(base,name+'-'+key+'.png')})
 const map=page.locator('.atlas .nav-large .sl-space-camera')
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(7500)
 try{
  await init(page)
  const sample=require('./test-missions-prices.cjs').samples()
  const market=require('../MERIDIAN-1.2/app/src/station-quotes.cjs').create({file:null,get:async k=>sample[k]})
  await page.exposeFunction('localMarket',(s,r)=>market.site(s,r))
  await page.evaluate(({maker,row})=>{
   monitor.stationQuotes=window.localMarket
   if(row)model.ship={name:row[0],makerKey:maker,nameEn:row[1],nameZh:row[2],manufacturer:row[3],role:row[4]}
   model.location={map:{system:'nyx',place:'Levski',body:'Delamar',level:'station'}}
   const c=CanvasRenderingContext2D.prototype,draw=c.drawImage
   const icons=[LandmarkRelief.marker('levski',false),LandmarkRelief.marker('levski',true)]
   c.drawImage=function(img,...v){
    if(icons.includes(img)&&this.globalAlpha>.77&&this.canvas.matches('.atlas .nav-large .sl-space-camera')){
     const r=this.canvas.getBoundingClientRect()
     const [x,y,w,h]=v,d=this.getTransform().transformPoint({x:x+w/2,y:y+h/2})
     window.hit={x:r.x+d.x*r.width/this.canvas.width,y:r.y+d.y*r.height/this.canvas.height,amber:img===icons[1],t:performance.now(),el:this.canvas}
    }
    return draw.call(this,img,...v)
   }
   window.gesture=[]
  },{maker,row:ships[maker]})
  await page.locator('#phone-orbits .sl-port-scene[data-port="levski"]:not([inert])').waitFor()
  await page.locator('#phone-orbits').click()
  await map.waitFor()
  if(await map.getAttribute('data-scope')!=='nyx')await page.locator('.atlas [data-region="nyx"]').click()
  await page.locator('.atlas .nav-row:visible').filter({hasText:'德拉玛'}).first().click()
  await page.locator('.atlas .sl-space-camera[data-scope="Delamar"]').waitFor()
  await map.evaluate(el=>{
   const ring=document.createElement('div')
   ring.style.cssText='position:fixed;z-index:19999;width:52px;height:52px;left:0;top:0;border-radius:50%;box-shadow:0 0 0 2px rgba(235,254,255,.7) inset,0 0 11px #8adff533;background:rgba(181,230,255,.15);opacity:0;transition:opacity 120ms;pointer-events:none'
   document.body.append(ring)
   for(const event of ['pointerdown','pointermove','pointerup','pointercancel'])el.addEventListener(event,e=>{
    if(e.pointerType!=='touch')return
    ring.style.transform='translate3d('+(e.clientX-26)+'px,'+(e.clientY-26)+'px,0)'
    ring.style.opacity=event==='pointerup'||event==='pointercancel'?'0':'1'
    gesture.push([event,e.clientX,e.clientY,performance.now(),el.dataset.follow])
   })
  })
  const palette=await map.evaluate(el=>{
   const css=getComputedStyle(el),read=k=>css.getPropertyValue(k).trim()
   return {maker:el.closest('.atlas').dataset.maker,accent:read('--accent'),ink:read('--ink'),soft:read('--soft')}
  })
  assert.equal(palette.maker,maker)
  assert.ok(palette.accent)
  const cd=await page.context().newCDPSession(page)
  const send=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,radiusX:10,radiusY:10,force:.62}]})
  const slide=async(a,b,c,d,ms)=>{
   const box=await map.boundingBox(),point=u=>[box.x+box.width*(a+(c-a)*u),box.y+box.height*(b+(d-b)*u)]
   await send('touchStart',...point(0))
   let t=Date.now(),u=0,mid=false
   do{
    u=Math.min(1,(Date.now()-t)/(quick?460:ms))
    await send('touchMove',...point(u*u*(3-2*u)))
    if(!mid&&u>.52){mid=true;if(!capture)await snap('drag')}
    await page.waitForTimeout(9)
   }while(u<1)
   assert.equal(await map.getAttribute('data-follow'),'off')
   await send('touchEnd',...point(1))
  }
  await page.waitForTimeout(930)
  let picked=null
  const exercise=async()=>{
   await wait(1030);await snap('auto')
   if(long){await wait(8300);await snap('orbit');await wait(630)}else await wait(1760)
   await slide(.695,.47,.329,.587,long?2160:1750)
   await wait(1360);await snap('settle')
   assert.equal(await map.getAttribute('data-follow'),'on')
   if(!quick){
    await wait(540);await slide(.342,.57,.601,.486,1390);await wait(1920)
   }
   await page.waitForFunction(()=>!!window.hit&&performance.now()-hit.t<380&&hit.el===document.querySelector('.atlas .sl-space-camera'))
   const target=await page.evaluate(()=>({x:hit.x,y:hit.y,amber:hit.amber}))
   assert.equal(target.amber,maker==='drak');picked=target
   await page.touchscreen.tap(target.x,target.y)
   await page.locator('.atlas .nav-large .sl-port-scene[data-port="levski"]:not([inert])').waitFor()
   await wait(1430);await snap('levski')
   await wait(1010)
  }
  if(capture)await require('./record-display.cjs')(page,name,exercise);else await exercise()
  const gesture=await page.evaluate(()=>window.gesture)
  assert.ok(gesture.length>7)
  assert.deepEqual(errors,[])
  assert.deepEqual(await page.evaluate(()=>act),[])
  fs.writeFileSync(path.join(base,name+'.json'),JSON.stringify({maker,gesture,picked,palette},null,2))
  console.log('PASS',maker,gesture.length,'real touch events, selection and automatic return OK')
 }catch(e){await snap('failed');throw e}finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
