'use strict'
// Local isolated renderer and deterministic capture. No OS capture, game connection or user profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const target=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer'),output=path.resolve(__dirname,'../out/qa1226')
const arg=(key,def)=>process.argv.find(v=>v.startsWith('--'+key+'='))?.split('=')[1]||def
const W=+arg('w',1280),H=+arg('h',720),video=process.argv.includes('--video')
const pathID=arg('ship','polaris'),suffix=arg('suffix','').replace(/[^\w.-]/g,'')
const mode=arg('mode','film'),f=+arg('fps',30),en=process.argv.includes('--en')
const base='https://star-latitude.test/'
fs.mkdirSync(output,{recursive:true})
const scripts=['flight-roster','ship-layouts','ship-atlas','map-lens','deck-points','deck-surface','cabin-briefs','command-tour-fleet','command-tour-spec','deck-reference','arms-data','arms-core','arm-plot','command-tour-lines','command-tour'].filter(n=>n!=='ship-atlas')
const css=['command-tour','ship-atlas','crew-console']
const site='<!doctype html><html lang="zh"><head><meta charset="utf-8">'+css.map(v=>'<link rel="stylesheet" href="'+v+'.css">').join('')+
 '<style>*{box-sizing:border-box}body,html{margin:0;background:#04101a;color:#d8ebf5;font-family:"Microsoft YaHei UI",sans-serif}button,select{font:inherit}.stage{margin:0;display:block;position:fixed;inset:0;width:100vw;height:100vh}</style></head><body>'+
 scripts.map(v=>'<script src="v5/'+v+'.js"></script>').join('')+
 '<canvas id="stage" class="stage" width="'+W+'" height="'+H+'"></canvas></body></html>'
const chromiumPath=process.env.SL_QA_CHROME||[
 'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(f=>fs.existsSync(f))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function setup(browser){
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.stack||e.message))
 page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('favicon'))errors.push(msg.text().slice(0,320))})
 await page.route('**/*',route=>{
  const url=route.request().url()
  if(!url.startsWith(base))return route.abort()
  const s=new URL(url).pathname.slice(1)
  if(!s)return route.fulfill({contentType:'text/html',body:site})
  if(s==='favicon.ico')return route.fulfill({status:204})
  if(/^v5\/command-tour-[a-z0-9]+(?:-pilot)?\.mp3$/.test(s)){
   const audio=path.join(target,s)
   if(!fs.existsSync(audio))return route.fulfill({status:404})
   const range=route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/)
   const body=fs.readFileSync(audio)
   if(!range)return route.fulfill({body,contentType:'audio/mpeg',headers:{'Accept-Ranges':'bytes'}})
   const start=Number(range[1]),end=range[2]?Math.min(+range[2],body.length-1):body.length-1
   if(start>end)return route.fulfill({status:416})
   return route.fulfill({body:body.subarray(start,end+1),contentType:'audio/mpeg',status:206,
    headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+body.length}})
  }
  if(!/^((v5\/[\w-]+\.js)|(logos\/[\w-]+\.svg)|([\w-]+\.css))$/.test(s))return route.abort()
  return route.fulfill({path:path.join(target,s)})
 })
 await page.goto(base,{waitUntil:'load'})
 assert.deepEqual(errors,[])
 return {page,errors}
}
async function ready(page,ship){
 return page.evaluate(async ({ship,mode})=>{
  window.model=DeckIndex.profile(DeckIndex.byId.get(ship))
  if(mode!=='film')return {cues:[]}
  window.scene=CommandTour.compile(ship)
  if(!scene)throw new Error('Unknown ship '+ship)
  const maker={RSI:'rsi',AEGS:'aegis',DRAK:'drake',ORIG:'origin',ANVL:'anvil-aerospace',MISC:'misc',CRUS:'crusader'}[scene.hull.code]
  window.icon=new Image();icon.src='logos/logo-'+maker+'.svg'
  await icon.decode()
  window.canvas=document.querySelector('canvas')
  return CommandTour.timeline(ship)
 },{ship,mode})
}
async function render(page,t,kind,fmt){
 const data=await page.evaluate(({ms,kind,en,fmt})=>{
  if(kind==='film'){
   CommandTour.draw(canvas,scene,ms,{en,logo:icon})
   return canvas.toDataURL(fmt,.94).split(',')[1]
  }
  document.getElementById('wall')?.remove()
  const box=document.createElement('div');box.id='wall';box.className='sl-atlas'
  document.body.append(box)
  if(kind==='deck'){
   box.innerHTML='<div class="ds-shell" style="position:absolute;inset:0;display:grid;grid-template-rows:auto 1fr auto">'+
    DeckSurface.render(model,ms,{en,profiles:'',act:(key,val,cls='',extra='')=>'<button data-sl="'+key+'" class="'+cls+'" '+extra+'>'+val+'</button>'})+'</div>'
   DeckSurface.mount(box,model,ms,en)
  }else if(kind==='arm'){
   box.innerHTML='<div class="sa-plot" style="position:absolute;inset:0"></div>'
   SLArmPlot.paint(box.firstElementChild,model,{en,view:['pair','top','side'][ms],places:SLArms.resolve(model).places,lens:{zoom:1,offset:[0,0]},zoom:()=>{}})
  }
 },{ms:t,en,kind,fmt})
 if(kind==='film')return Buffer.from(data,'base64')
 await page.waitForTimeout(180)
 return page.screenshot({type:'png'})
}
async function encode(page,ship,info){
 const name='tour-'+ship+(suffix?'-'+suffix:'')+'.mp4'
 const dest=path.join(output,name)
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(f),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const closed=once(ff,'close')
 const pace=+arg('speed',1)
 const total=Math.ceil(info.durationMs/pace*f/1000)
 try{
  for(let j=0;j<total;j++){
   const buf=await render(page,j*1000*pace/f,'film','image/jpeg')
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
   if(j%600===599)console.log(ship,j+1,'/',total)
  }
 }finally{ff.stdin.end()}
 const [exit]=await closed;assert.equal(exit,0)
 console.log('captured',name,W,H,total,'frames',f,'fps',pace+'x')
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const {page,errors}=await setup(browser)
  const ships=pathID==='all'?await page.evaluate(()=>CommandTourLines.ships):pathID.split(',')
  for(const ship of ships){
   const info=await ready(page,ship)
   if(video)await encode(page,ship,info)
   else{
    const frames=arg('at','').split(',').filter(Boolean).map(Number)
    const selected=frames.length?frames:mode==='film'?info.cues.map(q=>q.i??info.cues.indexOf(q)):mode==='arm'?[0,1,2]:[await page.evaluate(()=>model.open??0)]
    for(const j of selected){
     const key='tour-'+ship+'-'+mode+'-'+String(j).padStart(2,'0')+'-'+W+'x'+H+(suffix?'-'+suffix:'')+'.png'
     const ms=mode==='film'?(info.cues[j].startMs+info.cues[j].endMs)*.5:j
     const png=await render(page,ms,mode,'image/png')
     fs.writeFileSync(path.join(output,key),png)
    }
    console.log(ship,mode,W,H,selected.length,'frames')
   }
   assert.deepEqual(errors,[])
  }
 }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={setup,ready,chromiumPath}
