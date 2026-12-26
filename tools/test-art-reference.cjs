// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Offline handoff verification. No request is permitted outside local files.
'use strict'
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {chromiumPath}=require('./test-tour-media.cjs')
const {file}=require('./art-reference.cjs')
const dir=path.dirname(file)
async function run(){
 const browser=await chromium.launch({executablePath:chromiumPath,headless:true})
 try{
  const issues=[],logos=new Set(),views=['makers','story','trailer','handoff']
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1360,height:970}})
  page.on('pageerror',e=>issues.push(e.message))
  page.on('request',req=>{
   if(/^https?:/.test(req.url()))issues.push('network')
   if(req.url().includes('logo-'))logos.add(req.url())
  })
  await page.route(/^https?:/,r=>r.abort())
  await page.goto(pathToFileURL(file).href)
  await page.waitForSelector('#insignia img',{timeout:2500})
  for(const [w,h] of [[1360,970],[1920,1080],[960,720],[768,1024],[420,916],[360,740],[320,568]]){
   await page.setViewportSize({width:w,height:h})
   for(const view of views){
    await page.evaluate(v=>document.querySelector('[data-view="'+v+'"]').click(),view)
    const result=await page.evaluate(async ({view,w})=>{
     const issues=[],s=document.getElementById(view)
     const check=()=>{
      if(document.documentElement.scrollWidth>innerWidth+1)issues.push('body')
      for(const item of s.querySelectorAll('h1,h2,b,.status,.subject,.maker,.step,.info,.pallet,code,small,.brand'))if(item.scrollWidth>item.clientWidth+2&&item.clientWidth)issues.push(item.className||item.tagName)
     }
     if(view==='makers'){
      for(const item of document.querySelectorAll('.maker')){
       item.click()
       const target=document.querySelector('#demo').dataset.maker
       if(target!=='vncl'){
        for(let i=0;i<15&&!document.querySelector('#insignia img');i++)await new Promise(r=>setTimeout(r,12))
        if(!document.querySelector('#insignia img')?.naturalWidth)issues.push('logo '+target)
       }
       if(document.querySelectorAll('.ribs svg').length!==2)issues.push('ribs '+target)
       check()
      }
      document.querySelectorAll('.maker')[w===420?3:0].click()
     }else if(view==='story'){
      for(const item of document.querySelectorAll('.step')){
       item.click();await document.getElementById('still').decode()
       if(!document.getElementById('still').naturalHeight)issues.push('QV '+item.innerText)
       check()
      }
      document.querySelectorAll('.step')[7].click()
     }else check()
     return [...new Set(issues)]
    },{view,w})
    if(result.length)issues.push({w,view,result})
    if(w===1360||w===420)await page.screenshot({path:path.join(dir,'art-'+view+'-'+w+'.png'),fullPage:true})
   }
  }
  assert.equal(logos.size,18)
  const result={logos:logos.size,frames:13,makers:19,viewports:7,issues}
  fs.writeFileSync(path.join(dir,'art-qa.json'),JSON.stringify(result,null,2)+'\n')
  console.log(result)
  assert.deepEqual(issues,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
