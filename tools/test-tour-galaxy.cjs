'use strict'
// Galaxy variants share their basic ship entry. Verify each live class and
// switch tiers in the actual panel so retained quantities cannot go unnoticed.
const assert=require('node:assert/strict'),path=require('node:path')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {chromiumPath}=require('./test-tour-media.cjs')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const {shipProfile}=require(path.join(src,'telemetry/ship-profile.cjs'))
const F=require(path.join(src,'renderer/v5/freight-core.js'))
for(const [kit,cap,cl] of [['',64,'RSI_Galaxy'],['cargo',720,'RSI_Galaxy_TEMP_Cargo'],['medical',68,'RSI_Galaxy_TEMP_Medical']]){
 const info=F.profile('galaxy',kit),profile=shipProfile({className:cl})
 assert.equal(info.capacity,cap)
 assert.equal(profile.cargoScu,cap)
 assert.equal(profile.deckKit||'',kit)
 assert.equal(F.profile('galaxy',kit,true).capacity,cap)
 assert.equal(F.profile('galaxy',kit,{manualThree:true}).capacity,kit==='cargo'?792:cap)
}
const test=async()=>{
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  for(const [width,height,en]of [[1440,900,false],[390,844,false],[844,390,true],[720,720,true]]){
   const page=await browser.newPage({viewport:{width,height}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0"><div class="sl-atlas" style="position:fixed;inset:0"><div class="fr-root" style="position:fixed;inset:0"></div></div></body>')
   for(const name of ['ship-atlas','freight'])await page.addStyleTag({path:path.join(src,'renderer',name+'.css')})
   for(const name of ['freight-grids','freight-core','freight'])await page.addScriptTag({path:path.join(src,'renderer/v5',name+'.js')})
   await page.evaluate(en=>{
    window.mount=kit=>SLFreightPanel.mount(document.body,{kit,ship:{id:'galaxy'}},en)
    mount('cargo')
   },en)
   const choose=page.locator('[data-f=choose]'),amt=page.locator('[data-amt="1"]'),root=page.locator('.fr-root')
   const tier=page.locator('[data-f=height]')
   assert.match(await choose.textContent(),/720/)
   await page.locator('.fr-select [data-f="mix"]').click()
   await tier.click()
   assert.match(await choose.textContent(),/792/)
   assert.match(await page.locator('.fr-foot').textContent(),/自动装卸|Auto-handling/)
   await amt.fill('792')
   assert.equal(await root.getAttribute('data-state'),'ok')
   await tier.click()
   assert.equal(await amt.inputValue(),'792')
   assert.equal(await root.getAttribute('data-state'),'over')
   assert.match(await page.locator('.fr-load').textContent(),/72 SCU/)
   assert.match(await page.locator('.fr-foot').textContent(),/保留|retained/)
   await page.evaluate(()=>{mount('medical');mount('cargo')})
   assert.equal(await amt.inputValue(),'792')
   assert.match(await choose.textContent(),/720/)
   await tier.click()
   assert.equal(await amt.inputValue(),'792')
   assert.equal(await root.getAttribute('data-state'),'ok')
   assert.deepEqual(errors,[])
   const measure=await page.evaluate(()=>[...document.querySelectorAll('.fr-select button,.fr-foot')].map(q=>[q.textContent.slice(0,8),q.offsetWidth,q.scrollWidth,q.getBoundingClientRect().right]))
   console.log(width,height,'OK',JSON.stringify(measure))
   await page.close()
  }
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
