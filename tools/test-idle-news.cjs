'use strict'
// Browser-only fixture. The isolated test stubs the clipboard before any copy action.
const {install,tones,sizes,issues}=require('./test-idle.cjs')
const {launch,out}=require('./test-replay-platform.cjs')
const record=require('./record-display.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const rows=[]
const sample={
 receivedAt:Date.now(),stale:false,
 items:[
  {title:'测试动态 · 联调样例   •   A temporary sample headline for wrapping and truncation checks',author:'TEST',date:'2026-12-26',summary:'Sample body text. '.repeat(16),url:'https://robertsspaceindustries.com/comm-link/test/1'},
  {title:'Telemetry and communications',author:'TEST',date:'2026-12-25',summary:'Example text.',url:'https://robertsspaceindustries.com/spectrum/community/SC/forum/TEST/2'},
  {title:'Test',date:'',summary:'',url:'https://robertsspaceindustries.com/comm-link/test/3'}
 ]
}
async function view(browser,phone,film){
 const env=await install(browser,phone)
 try{
  const {page,name,sample:delay,set,snap,idle}=env
  const put=value=>page.evaluate(s=>window.SLIdleNews.set(s),value)
  const box=page.locator('.idle-news')
  const open=()=>page.click('.news-cover')
  const close=()=>page.click('[data-news="close"]')
  const packet=process.env.SL_NEWS_SAMPLE?JSON.parse(fs.readFileSync(process.env.SL_NEWS_SAMPLE,'utf8').replace(/^\ufeff/,'')):sample
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async str=>window.testCopy=str}}))
  const assetErrors=[]
  page.on('request',r=>{if(!['127.0.0.1',''].includes(new URL(r.url()).hostname))assetErrors.push(new URL(r.url()).hostname)})
  if(film){
   assert.notEqual(packet,sample,'Use genuine data for review')
   await put(packet)
   await box.waitFor({state:'visible'})
   await page.mouse.move(7,7)
   await delay(8850)
   await record(page,'idle-news-'+name,async()=>{
    await delay(4030)
    assert.equal(await box.locator('.news-headline').textContent(),packet.items[1].titleZh||packet.items[1].title)
    await open();await delay(1900)
    await page.click('[data-news="next"]');await delay(1450)
    await page.click('[data-news="copy"]');await delay(1050)
    await close();await delay(500)
    for(const [theme,tone]of tones.slice(1)){
     await set(theme,tone);await delay(1400)
     if(tone==='mist'&&theme==='glass'||theme==='briefing'){
      await open();await delay(1310);await close();await delay(650)
     }
    }
   })
   assert.deepEqual(assetErrors,[])
   return
  }
  await put(null)
  assert.ok(!await box.isVisible())
  const invalid=['http://robertsspaceindustries.com/comm-link/test','https://robertsspaceindustries.com.invalid/comm-link/x','https://evil@robertsspaceindustries.com/comm-link/42','https://robertsspaceindustries.com/comm-link/../account','https://robertsspaceindustries.com/spectrum/community/NOTSC/forum/42','javascript:alert(1)']
  await put({items:invalid.map(url=>({title:'bad',url}))})
  assert.ok(!await box.isVisible())
  const evil='<img src="bad"><script>foo()</script>'
  await put({...sample,items:[{...sample.items[0],title:evil,summary:evil},...sample.items]})
  assert.equal(await box.locator('.news-headline').textContent(),evil)
  assert.equal(await box.locator('img,script').count(),0)
  await open()
  assert.equal(await page.locator('#idle-press img,#idle-press script').count(),0)
  assert.equal(await page.locator('#idle-press p').textContent(),evil)
  await page.click('[data-news="copy"]')
  assert.equal(await page.evaluate(()=>window.testCopy),sample.items[0].url)
  if(phone)assert.ok(!await page.locator('#actions').isVisible())
  await page.click('[data-news="next"]')
  assert.equal(await page.locator('#news-title').textContent(),sample.items[1].title)
  await page.click('[data-news="prev"]')
  assert.equal(await page.locator('#news-title').textContent(),evil)
  await page.keyboard.press('Escape')
  assert.ok(!await page.locator('#idle-press').isVisible())
  await put({items:[]});assert.ok(!await box.isVisible())
  await put({...packet,stale:true})
  await box.waitFor({state:'visible'})
  assert.ok((await box.locator('.news-date').textContent()).includes('已缓存'))
  await put(packet)
  for(const [theme,tone]of tones){
   await set(theme,tone);await delay(380)
   await snap('news-'+(theme==='glass'?tone:theme))
   await open()
   await snap('reader-'+(theme==='glass'?tone:theme))
   const matrix=process.env.SL_FAST_ONLY?(phone?[[320,320],[390,844],[926,428]]:[[1366,768],[1024,1024],[1080,1920]]):sizes[name]
   for(const lang of ['zh','en']){
    await set(theme,tone,lang)
    for(const [width,height]of matrix){
     await env.box(width,height)
     const problems=await idle.evaluate(root=>{
      const errors=[],r=s=>root.querySelector(s).getBoundingClientRect()
      const outside=x=>x.left<-.6||x.top<-.6||x.right>innerWidth+.6||x.bottom>innerHeight+.6
      const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
      for(const s of ['.news-cover','.news-station','.news-headline','#idle-press','.news-tools','.news-tools button[data-news=copy]','footer>div']){
       const row=root.querySelector(s)
       if(!row.offsetWidth||outside(r(s))||s!=='.news-headline'&&row.scrollWidth>row.clientWidth+2)errors.push([s,'outside',row.scrollWidth,row.clientWidth])
      }
      for(const s of ['.news-cover','footer>div','header'])if(overlap(r(s),r('#idle-press')))errors.push([s,'read overlap'])
      const active=[...root.querySelectorAll('footer>div,footer .idle-news')].map(n=>n.getBoundingClientRect())
      if(active.some((a,i)=>active.slice(i+1).some(b=>overlap(a,b))))errors.push(['footer overlap'])
      return errors
     })
     rows.push([name,width,height,theme,tone,lang,problems])
     if(problems.length&&issues.length<5)console.log('Layout',rows.at(-1))
    }
   }
   await close()
   await page.setViewportSize(phone?{width:390,height:844}:{width:1366,height:768})
  }
  await put(null);assert.ok(!await box.isVisible())
  assert.deepEqual(assetErrors,[])
 }finally{await env.stop()}
}
;(async()=>{
 const b=await launch()
 try{
  const film=!!process.env.SL_RECORD_REVIEW
  await Promise.all([true,false].map(v=>view(b,v,film)))
  if(rows.length){
   fs.writeFileSync(path.join(out,'idle-news-checks.json'),JSON.stringify({rows,issues},null,1))
   assert.deepEqual(rows.filter(x=>x[6].length).slice(0,6),[])
  }
  assert.deepEqual(issues.slice(0,4),[])
  console.log('PASS idle news',rows.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
