'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {launch,viewer,panelSrc,out,folder}=require('./test-replay-platform.cjs')
const {scenario}=require('./test-replay-edit.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const {save}=require('../star-big-title-0.3.0/src/replay-edit.cjs')
const record=require('./record-display.cjs')

async function exercise(browser,file){
 const original=fs.readFileSync(file),archive=await store.open(file,panelSrc)
 const ids=[]
 try{
  await viewer(browser,file,async page=>{
   // Ship the same bounded ranges to replay-edit as the native preload test. No OS input or image capture.
   await page.exposeBinding('fakeEditor',async({frame},ranges,mode)=>{
    assert.ok(frame===page.mainFrame())
    const result=await save({folder,archive,ranges,mode})
    if(result.ok)ids.push(...result.saved)
    return result
   })
   await page.evaluate(()=>{window.SLClips={save:window.fakeEditor}})
   const snap=async name=>{if(process.env.SL_SNAPS)await page.screenshot({path:path.join(out,'replay-edit-'+name+'.png')})}
   const seek=n=>page.locator('#time').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'))},n)
   const timeline=async n=>page.waitForFunction(t=>Math.abs(Number(document.querySelector('#time').value)-t)<4,n)
   const wait=n=>page.waitForTimeout(n)
   const click=s=>page.click(s)
   const filter=cat=>page.selectOption('#category',cat)
   const find=label=>page.locator('#indices .event',{hasText:label}).first().click()
   await page.waitForFunction(()=>Number(document.getElementById('event-count').textContent)>=40)
   await click('#play')
   await seek(2150);await wait(890)
   await snap('start')
   const review=async()=>{
    const delay=ms=>wait(process.env.SL_RECORD_REVIEW?ms:145)
    await delay(550)
    await click('#journal');await delay(950)
    await filter('qt');await delay(780)
    await find('进入量子')
    await timeline(6200)
    await click('#in');await delay(680)
    await click('#play');await delay(1350)
    await click('#play')
    await click('#next');await delay(600)
    await click('#out');await delay(500)
    assert.equal(await page.isEnabled('#add'),true)
    await click('#add');await delay(860)
    await click('#events-tab')
    await filter('missile');await delay(770)
    await find('亮起');await timeline(17960);await delay(750)
    await click('#in');await delay(590)
    await click('#play');await delay(1450);await click('#play')
    await click('#next');await timeline(21800);await delay(590)
    await click('#out');await delay(520)
    await click('#add');await delay(880)
    assert.equal(await page.textContent('#clip-count'),'2')
    await snap('two')
    await click('#export');await delay(850)
    await page.waitForFunction(()=>document.querySelector('#save-note').textContent.endsWith('.slrec'))
    await delay(1350)
    assert.equal(ids.length,1)
    await click('#events-tab')
    await filter('shield');await delay(610)
    await find('归零');await timeline(20800);await delay(1110)
    await snap('shields')
    await filter('fault')
    await delay(550)
    await find('推进器告警亮起');await timeline(22100);await delay(930)
    await snap('faults')
    await filter('nav');await delay(700)
    await find('位置更新');await timeline(14100);await delay(970)
   }
   if(process.env.SL_RECORD_REVIEW)await record(page,'replay-editor',review)
   else await review()
   await filter('seat')
   await page.fill('#filter','离座')
   await find('离座');await timeline(29200)
   await page.fill('#filter','')
   await click('#timer');await page.fill('#go','00:07.430');await page.press('#go','Enter');await timeline(7430)
   await filter('qt');await click('#prev');await timeline(6200)
   await click('#next');await timeline(8200)
   await filter('');await click('#clips-tab');await page.selectOption('#save-mode','split')
   await click('#export')
   await page.waitForFunction(()=>document.querySelector('#save-note').textContent.includes('等'))
   assert.equal(ids.length,3)
   await click('#in');await seek(10850);await timeline(10850);await click('#out')
   for(const [width,height]of [[640,410],[760,500],[820,485],[970,740],[1100,530],[1366,768],[1600,880]]){
    await page.setViewportSize({width,height});await wait(120)
    const violations=await page.evaluate(()=>{
     const broken=[]
     for(const el of document.querySelectorAll('header,.tools,#log,#segments,#save-mode,#export,#timer,#entry,#entry button,#log-view')){
      if(el.closest('[hidden]')||!el.clientWidth)continue
      const r=el.getBoundingClientRect()
      if(r.left<-2||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1)broken.push([el.id||el.className,r.left,r.right,r.bottom,el.scrollWidth-el.clientWidth])
     }
     return broken
    })
    await snap(width)
    assert.deepEqual(violations,[],String(width)+' '+JSON.stringify(violations))
   }
  })
  for(const part of ids){
   const output=await store.open(path.join(folder,part.name),panelSrc)
   assert.equal(output.info.length,part.length)
   for(let i=0;i<output.info.starts.length;i++)await output.get(i)
   await output.close()
  }
  assert.ok(fs.readFileSync(file).equals(original))
  if(process.env.SL_RECORD_REVIEW){
   fs.copyFileSync(file,path.join(out,'replay-untrimmed.slrec'))
   fs.copyFileSync(path.join(folder,ids[0].name),path.join(out,'replay-trimmed.slrec'))
  }
  console.log('PASS events, inputs, selections, telemetry changes, replayed exported durations',ids.map(x=>x.length))
 }finally{await archive.close()}
}
;(async()=>{const browser=await launch();try{await exercise(browser,await scenario())}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
