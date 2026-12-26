'use strict'
// Local loopback, public render data, no access to the user’s hardware.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {launch,fixture}=require('./test-replay-platform.cjs')
const out=path.resolve('out/qa1226/continuation/hmreal/port-checks')
fs.mkdirSync(out,{recursive:true})
const report=[]
async function check(browser,tag,ua,mode='local'){
 const page=await browser.newPage({viewport:{width:946,height:400},deviceScaleFactor:2.84,hasTouch:true,isMobile:true,locale:'zh-CN',userAgent:'Mozilla/5.0 '+ua})
 const prefs={theme:'glass',glassTone:'mist',boot:-1,language:'zh',desktopPage:'auto',phonePage:'auto',pilotTour:false,phoneBriefings:false,nyxBriefing:false,phoneSound:false}
 const host=new MobileHost({permitted:()=>false,press:()=>{throw Error('unexpected action')},state:()=>({unit:'phone',demo:false,tour:false,kind:'connected',displayPrefs:prefs})})
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message.slice(0,130)))
 page.on('response',r=>{if(/\/landmarks\/\w+\.png/.test(r.url()))requests.push([new URL(r.url()).pathname,r.status()])})
 page.setDefaultTimeout(7000)
 await page.route('**/*',r=>/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(r.request().url())?r.continue():r.abort())
 await page.addInitScript(tag=>{
  const original=CanvasRenderingContext2D.prototype.drawImage
  const probe=window.__probe={images:0,layers:0,transfer:0,failures:0}
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
   if(this.canvas.closest?.('.sl-port-scene')){
    if(src instanceof ImageBitmap){
     probe.transfer++
     if(tag==='lost'&&probe.transfer===4){
      probe.failures++
      src.close()
     }
    }else if(src instanceof HTMLCanvasElement)probe.layers++
    else if(src instanceof HTMLImageElement)probe.images++
   }
   return original.call(this,src,...args)
  }
 },tag)
 const model=fixture()
 let timer
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  await page.goto(host.invite().url+'&sl-device=phone')
  await page.waitForSelector('#link.ready',{state:'attached'})
  timer=setInterval(()=>{model.frameSeq++;model.timestamp=Date.now();host.frame(model)},95)
  for(const [key,place,body] of [['orison','Orison','Crusader'],['area18','Area18','ArcCorp'],['nbis','New Babbage','microTech']]){
   model.location={map:{system:'stanton',body,place,level:'city'}}
   const target=page.locator('#phone-orbits .sl-port-scene[data-port="'+key+'"][data-layers="'+mode+'"]:not([inert])')
   await target.waitFor()
   await page.waitForTimeout(key==='orison'?1790:1240)
   const foreground=await target.evaluate(el=>{
    const canvas=el.querySelector('canvas'),g=canvas.getContext('2d')
    const w=canvas.width,h=canvas.height,p=g.getImageData(0,0,w,h).data
    let edges=0,bright=0
    for(let y=3;y<h-3;y++)for(let x=Math.ceil(w*.44);x<w-3;x++){
     const i=(w*y+x)*4
     if(Math.abs(p[i+1]-p[i+5])>28)edges++
     if(p[i+1]>172)bright++
    }
    return {w,h,mode:el.dataset.layers,bright,edges,...window.__probe}
   })
   report.push({tag,key,...foreground})
   await page.screenshot({path:path.join(out,tag+'-'+key+'.png')})
   console.log(tag,key,foreground.mode,'edges',foreground.edges,'draw failures recovered',foreground.failures)
   assert.ok(foreground.edges>110&&foreground.bright>10)
   if(mode==='local'&&key==='orison')assert.ok(foreground.images>=3&&foreground.layers>=6)
   if(tag==='lost')assert.equal(foreground.failures,1)
   if(tag==='harmony')assert.equal(foreground.transfer,0)
  }
  assert.deepEqual(requests,[['/landmarks/orison.png',200],['/landmarks/area18.png',200]])
  assert.deepEqual(errors,[])
 }finally{clearInterval(timer);await page.close();host.stop()}
}
;(async()=>{
 const browser=await launch()
 try{
  for(const params of [['harmony','(OpenHarmony) ArkWeb/5.0.0 StarLatitudeHarmony/1'],['lost','Android'],['android','Android','worker']])await check(browser,...params)
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
