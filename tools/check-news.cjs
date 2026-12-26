'use strict'
const assert=require('node:assert/strict')
// Send only a local fixture through the actual device news channel. Never open its URL.
module.exports=async ({page,phone,host,flight,set,wait,tap,snap})=>{
 const kind=phone?'phone':'desktop'
 const send=async snap=>{
  if(phone)host.send('official-news',snap)
  else await page.evaluate(news=>control({news}),snap)
  await wait(200)
 }
 const data={items:[1,2].map(id=>({id:String(id),title:'Fixture '+id,titleZh:'本地样例 '+id,kind:'dev',date:'2026-12-26',url:'https://robertsspaceindustries.com/comm-link/test-'+id})),receivedAt:Date.now(),stale:false}
 const box=page.locator('.idle-news')
 await send(data);assert.ok(!await box.isVisible(),'news must not cover cockpit')
 await set({source:'live',context:{game:'FRONT_END'},ship:null,flags:{hasVehicle:false,onFoot:false},flight:{},location:{}})
 await box.waitFor()
 assert.match(await box.locator('.news-headline').textContent(),/本地样例 1|Fixture 1/)
 await tap('.news-cover');await tap('[data-news=next]')
 assert.match(await page.locator('#news-title').textContent(),/本地样例 2|Fixture 2/)
 await snap(kind+'-news-dialog')
 await tap('[data-news=close]');await send(null)
 assert.ok(!await box.isVisible(),'removed news did not clear')
 await send(data);await box.waitFor()
 await set(flight());await page.locator('.cockpit:visible').waitFor()
 assert.ok(!await box.isVisible(),'stale news overlaps flight')
 console.log('PASS',kind,'receive, open, next, clear and standby/flight isolation')
}
