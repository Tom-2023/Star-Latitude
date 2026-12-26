'use strict'
// Narrow visual check of the actual settings component with no desktop, game
// or external services. Fake clock statuses are supplied at the IPC boundary.
const {test}=require('node:test')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {launch}=require('./test-replay-platform.cjs')
const {transform}=require('../star-big-title-0.3.0/node_modules/esbuild')
test('record status reflects both language limits, elapsed hours and interrupted writes',async()=>{
 const js=fs.readFileSync(path.resolve(__dirname,'../star-big-title-0.3.0/src/settings/replay.js'),'utf8')
 const {code}=await transform(js,{format:'iife',globalName:'Recorder',target:'chrome140'})
 const browser=await launch()
 try{
  const page=await browser.newPage({viewport:{width:640,height:560}})
  await page.setContent('<main id="hero"></main>')
  await page.addScriptTag({content:code})
  await page.evaluate(()=>{
   window.qa={recording:{},output:{}}
   window.lang='en'
   Recorder.replayControls({api:{replay:async action=>{
    if(action!=='read')throw Error('Unexpected action')
    return window.qa
   }},z:(zh,en)=>window.lang==='en'?en:zh,flash:()=>{}})
  })
  const status=page.locator('#sl-rec [data-state]'),info=page.locator('#sl-rec [data-file]')
  const change=async(lang,recording)=>page.evaluate(([lang,r])=>{
   window.lang=lang;window.qa.recording=r
   window.dispatchEvent(new Event('focus'))
  },[lang,recording])
  assert.match(await info.textContent(),/24 h or 512 MiB/)
  await change('zh',{})
  assert.match(await info.textContent(),/24 小时或 512 MiB/)
  const base={active:true,current:3,mode:'both',kb:1024}
  for(const [ms,clock] of [[3599999,'00:59:59'],[3600000,'01:00:00'],[86399999,'23:59:59'],[86400000,'24:00:00']]){
   await change('en',{...base,length:ms})
   assert.equal(await status.textContent(),clock+' · Both · 1.0 MiB')
  }
  for(const lang of ['zh','en'])for(const issue of ['disk','slow']){
   await change(lang,{last:'truncated.slrec',active:false,issue})
   assert.match(await status.textContent(),lang==='zh'?/记录已中断/:/Stopped/)
   assert.doesNotMatch(await status.textContent(),/已保存|Saved/)
  }
 }finally{await browser.close()}
})
