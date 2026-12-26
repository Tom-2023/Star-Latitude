'use strict'
// Browser fixture and standalone charts only. No installed profile or game.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {launch,out,panelSrc}=require('../test-replay-platform.cjs')
const work=require('./example-story.json')
const film=process.argv.includes('--film')
const player=path.join(panelSrc,'renderer/v5/workshop-player.js')
const proof=async(page,name)=>page.screenshot({path:path.join(out,'story-'+name+'.png')})
async function main(){
 const b=await launch(),reports=[],errors=[]
 const page=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 page.setDefaultTimeout(4300)
 page.on('pageerror',e=>{errors.push(e.message);console.warn(e.stack?.slice(0,280))})
 await page.route('**/*',r=>{errors.push(r.request().url().slice(0,30));r.abort()})
 try{
  await page.setContent('<style>body{margin:0}#preview{height:100vh}</style><div id="preview"></div>')
  await page.addScriptTag({path:player})
  await page.evaluate(doc=>{
   window.doc=doc
   window.show=(opts={},patch={})=>{
    window.run=SLWorkshopPlayer.mount(document.querySelector('#preview'),{...doc,...patch},{paused:true,...opts})
   }
   window.snap=t=>run.seek(t)
   show()
  },work)
  for(const [i,scene] of work.scenes.entries()){
   await page.evaluate(t=>snap(t),i*4+2.3)
   await proof(page,scene.asset)
  }
  console.log('Rendered all six assets')
  await page.evaluate(()=>{
   window.records=[]
   const original=CanvasRenderingContext2D.prototype.fillText
   CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...args){
    const width=this.measureText(s).width
    const matrix=this.getTransform()
    const x0=x-width*(this.textAlign==='right'?1:this.textAlign==='center'?.5:0)
    if(matrix.b===0&&matrix.c===0&&matrix.a===1&&matrix.d===1)
      records.push({s,x:x0+matrix.e,y:y+matrix.f,width,px:parseFloat(this.font.match(/([\d.]+)px/)?.[1]||0)})
    return original.call(this,s,x,y,...args)
   }
  })
  for(const theme of ['atlas','amber','pearl'])for(const en of [false,true]){
   for(const [width,height] of [[1280,720],[1366,540],[800,800],[902,800],[800,902],[806,928],[360,780],[320,720],[630,354],[476,268],[380,214],[320,180],[390,844],[272,154]]){
    await page.setViewportSize({width,height})
    const row=await page.evaluate(({theme,en})=>{
     records.length=0
     show({en},{theme});snap(9.3)
     const can=document.querySelector('canvas'),rectangle=can.getBoundingClientRect()
     const ctx=can.getContext('2d'),edges=[0,can.height-1].map(y=>ctx.getImageData(0,y,can.width,1).data)
     const cover=rectangle.width===innerWidth&&rectangle.height===innerHeight&&edges.every(edge=>edge.some((v,i)=>i%4!==3&&v>0))
     const keys=[...document.querySelectorAll('button,input')].filter(k=>k.getClientRects().length).map(el=>el.getBoundingClientRect())
     const captions=records.map(q=>q.s).join('')
     const title=doc.title.replaceAll(' ','')
     const info={theme,en,cover,width:rectangle.width,height:rectangle.height,caption:captions.replaceAll(' ','').includes(title)&&captions.includes(doc.author),
      ranges:keys.every(k=>k.left>=0&&k.top>=0&&k.right<=innerWidth+1&&k.bottom<=innerHeight+1),
      overflow:records.filter(x=>x.x<-.5||x.x+x.width>innerWidth+.5||x.y-x.px/2<0||x.y+x.px/2>innerHeight).map(x=>x.s)}
     return info
    },{theme,en})
    reports.push(row)
    if(!en&&[1280,390,320,630].includes(width)&&height!==720)await proof(page,theme+'-'+width)
    if(!en&&theme==='atlas'&&[902,800,360].includes(width))await proof(page,theme+'-'+width+'x'+height)
   }
  }
  // A resize must not restart the chapter or reconstruct the player.
  await page.evaluate(()=>{show();snap(15.8);window.originalCanvas=document.querySelector('canvas')})
  for(const [width,height] of [[390,844],[800,902],[902,800],[1280,720],[360,780]]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(({width,height})=>originalCanvas.width===width&&originalCanvas.height===height,{width,height})
   assert(await page.evaluate(()=>run.time===15.8&&originalCanvas===document.querySelector('canvas')&&run.paused))
  }
  await page.setViewportSize({width:640,height:360})
  const invalid=await page.evaluate(()=>{
   const root=document.querySelector('#preview')
   const tests=[{kind:'sound'},{theme:'__proto__'},{scenes:[]},{scenes:Array(17).fill(doc.scenes[0])},
    {scenes:[{asset:'https://example.invalid/task.svg',seconds:3,zh:'不可用'}]},
    {scenes:[{asset:'constructor',seconds:5,zh:'非法'}]},{scenes:[{asset:'squad',seconds:Infinity,zh:'过长'}]},
    {scenes:Array(9).fill({...doc.scenes[0],seconds:15})}]
   const invalid=tests.filter(patch=>SLWorkshopPlayer.mount(root,{...doc,...patch}))
   show({},{author:'<svg/onload="throw 1">',title:'<img src=x onerror=alert(2)>'})
   return {invalid:invalid.length,extra:root.querySelectorAll('svg,img,iframe,script,video,audio').length,canvases:root.querySelectorAll('canvas').length}
  })
  assert.deepEqual(invalid,{invalid:0,extra:0,canvases:1})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(()=>{window.calls=0;show({onEnd:()=>calls++})})
  await page.locator('[data-cmd=next]').click()
  assert.equal(await page.evaluate(()=>run.time),4)
  await page.locator('[data-cmd=back]').click()
  assert.equal(await page.evaluate(()=>run.time),0)
  await page.locator('[data-cmd=play]').click()
  await page.waitForTimeout(260)
  await page.locator('[data-cmd=play]').click()
  assert.equal(await page.evaluate(()=>run.paused&&run.time>0),true)
  await page.evaluate(()=>{snap(23.9);run.play()})
  await page.waitForTimeout(470)
  assert.equal(await page.evaluate(()=>run.duration===25&&run.time>24&&calls===0),true)
  await page.waitForFunction(()=>calls===1)
  await page.locator('[data-cmd=play]').click()
  assert.equal(await page.evaluate(()=>!run.paused&&run.time<1),true)
  await page.evaluate(()=>run.stop())
  assert.equal(await page.locator('canvas').count(),0)
  const bad=reports.filter(r=>!r.cover||!r.caption||!r.ranges||r.overflow.length)
  assert.deepEqual(errors,[])
  assert.deepEqual(bad.slice(0,3),[])
  if(film){
   await page.emulateMedia({reducedMotion:'no-preference'})
   await page.setViewportSize({width:1280,height:720})
   await page.evaluate(()=>show())
   const record=require('../record-display.cjs')
   await record(page,'workshop-story-demo',async()=>{
    await page.evaluate(()=>run.play())
    await page.waitForFunction(()=>run.ended,null,{timeout:32000})
   })
  }
  console.log('PASS',reports.length,'theme/language/viewport checks, playback, tail, replay and disposal')
 }finally{
  fs.writeFileSync(path.join(out,'story-player.json'),JSON.stringify({reports,errors},null,2))
  await b.close()
 }
}
main().catch(error=>{console.error(error);process.exitCode=1})
