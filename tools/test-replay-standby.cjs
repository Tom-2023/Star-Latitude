'use strict'
const assert=require('node:assert/strict'),path=require('node:path')
const {viewer,launch,panelSrc,folder,fixture,out}=require('./test-replay-platform.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
;(async()=>{
 let ts=0
 const r=store.recorder({folder,panelSrc,clock:()=>ts})
 r.start('both')
 const a={form:'phone',w:390,h:844,lang:'zh',boot:0,skin:'glass',tone:'planet',idle:true}
 const b={form:'desktop',w:1366,h:768,lang:'zh',boot:0,skin:'briefing',idle:true}
 const m=fixture()
 r.signal(3,{kind:'waiting_game',paired:true})
 r.event('phone',a);r.event('desktop',b)
 ts=10000;r.tick()
 ts=11000;r.signal(3,{kind:'connected',paired:true})
 r.event('phone',{...a,w:844,h:390,page:'home',idle:false})
 r.event('desktop',{...b,page:'home',idle:false})
 r.frame(m,3)
 ts=12100;r.signal(3,{kind:'waiting_game',paired:true})
 r.event('phone',{...a,tone:'mist'});r.event('desktop',b)
 ts=13400;r.signal(2,{kind:'waiting_game',paired:false})
 ts=14200;await r.stop()
 const browser=await launch()
 try{
  await viewer(browser,await r.latest(),async(page,info)=>{
   assert.equal(info.available,3)
   await page.waitForTimeout(500)
   await page.click('#play')
   for(const t of [500,10200,11500,12800,13800,350]){
    await page.locator('#time').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},t)
    await page.waitForTimeout(700)
    const snap=await page.evaluate(()=>[...document.querySelectorAll('iframe')].map(el=>{
     const q=s=>el.contentDocument.querySelector(s)
     const dep=q('.departure:not([hidden])')
     return [dep?.dataset.idle||'',dep?.dataset.glass||'',q('.cockpit:not([hidden])')?.dataset.page||'',el.closest('[data-track]').querySelector('.gap').hidden,q('.departure')?.className,q('.departure')?.hidden]
    }))
    if(process.env.SL_SNAPS)await page.screenshot({path:path.join(out,'replay-standby-'+t+'.png')})
    console.log(t,snap)
    if(t===11500){assert.equal(snap[0][2],'home');assert.equal(snap[1][2],'home')}
    else{
     assert.equal(snap[0][3],t!==13800)
     assert.equal(snap[0][0],'glass');assert.equal(snap[1][0],'briefing')
     assert.equal(snap[0][1],t>=12800?'mist':'planet')
    }
   }
  })
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
