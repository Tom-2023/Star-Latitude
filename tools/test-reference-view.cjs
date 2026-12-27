'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {pathToFileURL}=require('node:url')
const {launch,out}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {provider}=require('./test-reference-sync.cjs')
const ui=path.resolve('star-big-title-0.3.0/src/settings')
async function main(){
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(ui,'view.js')],bundle:true,format:'esm',minify:true,write:false,target:'chrome140'})
 const b=await launch(),errors=[]
 const page=await b.newPage({viewport:{width:1300,height:800}})
 const p=provider({fuel:{status:()=>({at:p.cache.fuel||0,build:'5.0.0-LIVE.14000001',count:288}),sync:async()=>{p.cache.fuel=p.time;return true},close(){}},onChange:v=>page.evaluate(s=>window.repaint?.(s),v).catch(()=>{})})
 p.time=Date.now()-2*60000
 const sync=p.make()
 sync.start()
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5500)
 const ref=page.locator('#references')
 try{
  await page.route('**/settings/bundle.js',route=>route.fulfill({contentType:'text/javascript',body:text}))
  await page.exposeFunction('reviewHost',()=>null)
  await page.exposeFunction('qaRef',(a,p)=>sync.handle(a,p))
  await page.addInitScript(duty)
  await page.addInitScript(()=>{
   function mount(){
    window.latitude.referenceSync=window.qaRef
    window.latitude.onReference=cb=>window.repaint=cb
   }
   if(window.latitude)mount();else document.addEventListener('readystatechange',mount,{once:true})
  })
  await page.goto(pathToFileURL(path.join(ui,'index.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.keyboard.press('Escape')
  await page.locator('#pages > [data-page=preferences]').click()
  await ref.waitFor()
  await ref.locator('summary').click()
  assert.match(await ref.innerText(),/Star Citizen Wiki/)
  await ref.locator('select').selectOption('60')
  await page.waitForFunction(()=>!document.querySelector('#references select').disabled)
  assert.equal(sync.describe().minutes,60)
  await ref.locator('input').click()
  await page.waitForFunction(()=>!document.querySelector('#references select').disabled)
  assert.equal(sync.describe().sites,true)
  p.bad.add('mining')
  await ref.locator('.hot').click()
  await page.waitForSelector('#references [data-failed=true]')
  assert.ok((await ref.innerText()).includes('保留原资料'))
  p.bad.clear();await ref.locator('[data-failed=true] button').click()
  await page.waitForSelector('#references [data-failed=true]',{state:'detached'})
  assert.equal(sync.describe().source.mining.count,14)
  assert.equal(sync.describe().source.fuel.at,p.time)
  await page.emulateMedia({reducedMotion:'reduce'})
  let checks=0
  for(const lang of ['zh','en'])for(const [theme,tone] of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
   await page.evaluate(([l,t,c])=>{window.settings.change('language',l);window.settings.change('glassTone',c);window.settings.change('theme',t)},[lang,theme,tone])
   for(const [width,height] of [[860,580],[1050,674],[1240,775],[1530,910]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(90)
    await ref.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    const fault=await ref.evaluate(el=>{
     const dom=Array.from(el.querySelectorAll('summary,h2,small,div,p,label,span,b,button,select'))
     const r=el.getBoundingClientRect()
     return {visible:el.querySelectorAll('.ref-list .ref-source').length,scroll:el.scrollWidth-el.clientWidth,
       bad:dom.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+3||e.getBoundingClientRect().right>r.right+1).map(e=>[e.tagName,e.className,e.textContent.slice(0,40)])}
    })
    if(fault.visible!==7||fault.scroll>2||fault.bad.length)errors.push({lang,theme,tone,width,fault})
    if(width===1240&&lang==='zh')await page.screenshot({path:path.join(out,'sync-'+theme+'-'+tone+'.png')})
    checks++
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS',checks,'layouts. Persistence, opt-in, refresh, retry and language change.')
 }finally{sync.close();await b.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,645));process.exitCode=1})
