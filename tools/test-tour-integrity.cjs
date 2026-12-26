'use strict'
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {dashboard,dir,chromiumPath,cases}=require('./test-tour-portal.cjs')
const path=require('node:path'),assert=require('node:assert/strict')
const v=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const rows=require(path.join(v,'flight-roster.js')).filter(r=>r.kind==='ship')
async function scene(browser,row){
 const {page,errors}=await dashboard(browser,row)
 await page.evaluate(()=>{CommandTour.stop('seat')})
 await page.waitForTimeout(370)
 await page.screenshot({path:path.join(dir,'tour-hull-'+row[0]+'-01.png')})
 assert.deepEqual(errors,[])
 const report=await page.evaluate(()=>{
  const plot=document.querySelector('.sl-command-plot').getBoundingClientRect()
  const bar=document.querySelector('.sl-cm-left>.sl-hull'),bb=bar.getBoundingClientRect()
  const p=bar.querySelector('progress')
  return {gap:bb.top-plot.bottom,vis:bb.height,width:p.clientWidth,pc:p.value,maker:document.querySelector('.sl-crew-console').dataset.maker}
 })
 console.log(row[0],report)
 assert.ok(report.gap>=0&&report.vis>0&&report.width>4&&report.pc===93)
 if(row[0]!=='ironclad'){await page.close();return}
 for(const [w,h] of [[1600,900],[390,844],[844,390],[720,720],[2560,1080],[768,1024]]){
 await page.setViewportSize({width:w,height:h})
 const results=await page.evaluate(async rows=>{
  clearInterval(window.send)
  const panelAPI=CrewConsole.mount(document.createElement('div'),{tabs:document.createElement('div'),hideMenu(){}},()=>{})
  const root=Array.from(document.querySelectorAll('.sl-crew-console')).at(-1)
  const issues=[],names=new Set(),meterValues=[100,0,15,null,73.6]
  const check=(row,i,depth)=>{
   const value=meterValues[i%meterValues.length]
   const sample=window.testPayload
   sample.defense.hull=value
   sample.ship={className:row.classes?.[0]||'',makerKey:row.code,name:row.name,nameEn:row.name,nameZh:row.zh,cargoScu:row.capacity}
   panelAPI.update(sample,row.code,false)
   if(depth>0)root.querySelectorAll('nav button')[depth]?.click()
   const plot=root.querySelector('.sl-command-plot')
   const panel=root.querySelector('.sl-cm-left>.sl-hull')
   const b=panel?.getBoundingClientRect(),m=panel?.querySelector('progress'),a=plot?.getBoundingClientRect()
   const expected=value===null?'—':Math.round(value)+'%'
   if(!panel||root.hidden||!plot||root.querySelector('.sl-command-plot .sl-hull')||!a.height||!b.height||b.top<a.bottom-.5||m.clientWidth<6||m.value!==Math.round(value||0)||panel.querySelector('b').textContent!==expected||panel.scrollWidth>panel.clientWidth+1)issues.push([row.id,depth,expected,panel?.innerText,m?.value,b?.top,a?.bottom])
   names.add(root.querySelector('header')?.innerText)
  }
  for(const [i,r] of rows.entries()){
   check(r,i,0);if(i%16===0)for(const tab of [1,2,3])check(r,i,tab)
   if(i%15===0)await new Promise(r=>setTimeout(r,5))
  }
  root.remove()
  return {issues,count:rows.length,unique:names.size}
 },rows)
 console.log(w,h,JSON.stringify({...results,issues:results.issues.slice(0,4)}))
 assert.equal(results.issues.length,0)
 assert.deepEqual(errors,[])
 }
 await page.close()
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{for(const q of cases.slice().reverse())await scene(browser,q)}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
