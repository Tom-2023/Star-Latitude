'use strict'
const assert=require('node:assert/strict')
module.exports=async function check({page,phone,flight,wait,tap,set,visible,snap}){
 const m=flight(),kind=phone?'mobile':'desktop',box='#phone-orbits',cards=box+' .sl-port-scene[data-mini]'
 const show=async(name,key,body='Crusader',system='stanton',type='station',maker='rsi')=>{
   if(maker==='drak')m.ship={name:'Drake Ironclad Assault',makerKey:'drak',nameEn:'Ironclad Assault',nameZh:'铁甲突袭',manufacturer:'Drake Interplanetary',role:'Heavy Drop Ship'}
   else m.ship=flight().ship
   m.location={map:{system,place:name,body,level:type}}
   await set(m)
   try{ await page.locator(cards+'[data-port="'+key+'"]:not([inert])').waitFor({timeout:2500}) }
   catch(e){console.log('missing',name,await page.locator(box).evaluate(el=>el.innerHTML.slice(0,230)));throw e}
   const el=page.locator(cards)
   assert.equal(await el.count(),1)
   assert.equal(await el.locator('button').count(),0)
   assert.equal(await el.getAttribute('data-print'),maker==='drak'?'amber':'relief')
 }
 const check=async(key)=>{
   await wait(935)
   let state=await page.locator(cards).evaluate(el=>{
     const r=el.getBoundingClientRect()
     return [...el.querySelectorAll('small,b,span')].flatMap(t=>{
       const a=t.getBoundingClientRect()
       return a.width>0&&(a.x<r.x||a.right>r.right||a.y<r.y-1||a.bottom>r.bottom+1||t.scrollHeight>t.clientHeight+2)?[[t.textContent,a.y-r.y,a.bottom-r.y,r.height,t.scrollHeight,t.clientHeight]]:[]
     })
   })
   if(state.length)console.log('card text',key,state)
   await snap(kind+'-local-'+key)
   assert.deepEqual(state,[])
 }
 await set(m);await wait(780)
 await require('./record-display.cjs')(page,kind+'-location-cards',async()=>{
   await page.locator(cards+'[data-port="orison"]').waitFor()
   await page.evaluate(()=>SectorChart.unfoldMini(document.querySelector('#phone-orbits'),'rsi',0,1280))
   await check('orison')
   await wait(780)
   await show('Seraphim Station','seraphim');await check('seraphim');await wait(500)
   await show('Grim HEX','hex','Crusader','stanton','station','drak');await check('hex');await wait(600)
   await show('Levski','levski','Delamar','nyx','station','drak');await check('levski');await wait(800)
 })
 await show('New Babbage','nbis','microTech','stanton','city');await check('nbis')
 await show('Lorville','teasa','Hurston','stanton','city');await check('teasa')
 await show('Area18','area18','ArcCorp','stanton','city');await check('area18')
 await show('Checkmate','checkmate','','pyro');await check('checkmate')
 await show('Grim HEX','hex','Crusader');await check('hex-color')
 m.defense.hull=7;await set(m);await tap('.emergency-warning');await wait(400)
 assert.equal(await visible('.emergency-warning').count(),0)
 assert.equal(await visible('.sl-hull-perimeter').count(),1)
 assert.equal(await page.locator(cards).getAttribute('data-port'),'hex')
 await tap(box);await visible('.map-detail').waitFor()
 m.defense.hull=70;await set(m)
 console.log(kind,'9 location renders OK, activation and emergency resume OK')
}
