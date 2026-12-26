'use strict'
const {launch,out}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=path.join(out,'continuation','pickers')
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const app=path.resolve('star-big-title-0.3.0/src/settings')
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(app,'view.js')],bundle:true,format:'esm',minify:true,write:false,target:'chrome140'})
 const b=await launch(),p=await b.newPage({viewport:{width:1280,height:810},deviceScaleFactor:1.6,reducedMotion:'reduce'})
 const results=[],errors=[]
 try{
  p.setDefaultTimeout(4000)
  p.on('pageerror',err=>errors.push(err.message))
  await p.exposeFunction('reviewHost',async()=>null)
  await p.addInitScript(duty)
  await p.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
  await p.goto(pathToFileURL(path.join(app,'index.html')).href)
  await p.waitForSelector('#sl-skin')
  await p.waitForTimeout(480)
  for(const [w,h,lang] of [[1280,810,'zh'],[862,580,'en'],[862,580,'zh']]){
   await p.setViewportSize({width:w,height:h})
   for(const [name,tone] of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
    await p.evaluate(([lang,name,tone])=>{window.settings.change('language',lang);window.settings.change('theme',name);window.settings.change('glassTone',tone)},[lang,name,tone])
    await p.waitForTimeout(75)
    for(const id of ['sl-skin','lang']){
     const el=p.locator('#'+id)
     const pathBase=lang+'-'+w+'-'+name+'-'+tone+'-'+id
     await el.click()
     await p.waitForTimeout(160)
     const info=await el.evaluate(select=>{
      const bb=select.getBoundingClientRect()
      const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height}}
      const style=getComputedStyle(select,'::picker(select)')
      return {app:getComputedStyle(select).appearance,mode:style.appearance,menu:style.backgroundColor,border:style.borderRadius,
       open:select.matches(':open'),selected:select.value,box:box(select),opts:Array.from(select.options,e=>({label:e.textContent,...box(e),align:getComputedStyle(e).textAlign,fg:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor})),occluded:bb.right>innerWidth+.5||bb.bottom>innerHeight+.5}
     })
     if(w===1280){
      const clip={x:0,y:h-390,width:243,height:390}
      await p.screenshot({path:path.join(dir,pathBase+'.png'),clip})
     }
     results.push({pathBase,...info})
     assert.equal(info.app,'base-select')
     assert.equal(info.open,true,pathBase+': closed')
     assert(!info.occluded&&info.opts.length===3&&info.opts.every(o=>o.width>50&&o.x>=0&&o.y>=0&&o.y+o.height<h+.01&&o.align==='center'),JSON.stringify(results.at(-1)))
     await p.keyboard.press('Escape')
     assert.equal(await el.inputValue(),info.selected)
    }
   }
  }
  const skin=p.locator('#sl-skin')
  await skin.click();await p.keyboard.press('Home');await p.keyboard.press('Enter')
  await p.waitForFunction(()=>document.documentElement.dataset.skin==='orbit')
  assert.deepEqual(errors,[])
  console.log('pass',results.length,'keyboard enter, escape, and palette')
 }finally{
  fs.writeFileSync(path.join(dir,'bounds.json'),JSON.stringify({results,errors},null,2))
  await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
