'use strict'
const assert=require('node:assert/strict')
module.exports=async({page,phone,set,flight,tap,wait,snap})=>{
 const unit=phone?'mobile':'desktop'
 for(const [name,makerKey,id,w,h]of [
 ['Drake Ironclad','drak','ironclad',844,390],['RSI Galaxy','rsi','galaxy',390,844],
 ['MISC Hull C','misc','hullc',568,320],['Crusader C2 Hercules','crus','c2hercules',720,720],
 ['Drake Ironclad Assault','drak','ironcladassault',1440,900]]){
   await page.setViewportSize({width:w,height:h})
   let m=flight();m.ship={...m.ship,name,makerKey,nameEn:name,manufacturer:name.split(' ')[0]}
   await set(m);await wait(180)
   await page.evaluate(ship=>ShipAtlas.open(ship,{manual:true}),id)
   await tap('.fr-go');await wait(210)
   const q='[data-f="choose"]', opener=page.locator(q)
   assert.equal(await page.locator('.fr-select select').count(),0)
   await tap('.fr-select [data-f=mix]');await wait(180)
   const amt=page.locator('.fr-root [data-amt="1"]')
   await amt.fill('7')
   const test=async()=>{
    await tap(q);await wait(285);await snap(unit+'-picker-'+id)
    const items=page.locator('.fr-choices [data-grid]')
    assert.ok(await items.count()>=2)
    const clipping=await page.evaluate(()=>{
     const pick=document.querySelector('.fr-picker'),box=pick.getBoundingClientRect()
     const hidden=[...pick.querySelectorAll('button')].filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+1)
     return [box.x>=0,box.y>=0,box.right<=innerWidth+.1,box.bottom<=innerHeight+.1,hidden.length]
    })
    assert.deepEqual(clipping,[true,true,true,true,0])
    await wait(350)
    await tap('.fr-choices [data-grid="0"]');await wait(450)
    assert.equal(await page.locator('dialog.fr-picker').count(),0)
    assert.equal(await opener.getAttribute('aria-expanded'),'false')
    assert.equal(await amt.count(),0)
    await tap(q);await wait(260);await page.keyboard.press('Escape');await wait(260)
    assert.equal(await page.locator('dialog.fr-picker').count(),0)
    assert.equal(await opener.count(),1)
    await tap(q);await wait(290);await tap('.fr-choices [data-grid="-1"]');await wait(270)
    assert.equal(await amt.inputValue(),'7')
   }
   if(process.env.SL_QA_VIDEO==='1'&&id==='ironclad')await require('./record-display.cjs')(page,unit+'-cargo-picker',test)
   else await test()
   await page.evaluate(()=>ShipAtlas.close());await wait(190)
   console.log('PASS',unit,id,w,h)
 }
}