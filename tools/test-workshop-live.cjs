'use strict'
// Two isolated renderer contexts, real private libraries and a temporary local HTTP community.
// The settings preload is simulated. No app installation, real credentials, AI or public service.
const {launch,out}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {create}=require('../star-big-title-0.3.0/src/workshop-host.cjs')
const {validate}=require('../star-big-title-0.3.0/src/workshop-format.cjs')
const server=require('./community/server.cjs')
const {randomBytes}=require('node:crypto'),{execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const app=path.resolve('star-big-title-0.3.0/src/settings'),dir=path.join(out,'workshop')
const film=process.argv.includes('--film')
const libraryURL=pathToFileURL(path.join(app,'index.html')).href
const authKeys=[randomBytes(24).toString('hex'),randomBytes(24).toString('hex')]
const realOps=new Set(['get','list','connect','disconnect','save','browse','like','fetch','flag','publish','unpublish'])
const errors=[],calls=[],evidence={mode:'loopback-only',renderer:'settings source with simulated transport and real workshop host',accounts:2,calls}
const wait=(page,ms)=>page.waitForTimeout(film?ms:Math.min(115,ms))
async function open(browser,text,lib,tail,caption,theme){
 const page=await browser.newPage({viewport:{width:1536,height:1140},deviceScaleFactor:1})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.substring(0,370))})
 await page.exposeFunction('reviewHost',()=>null)
 await page.exposeFunction('communityCall',async(op,args)=>{
  if(!realOps.has(op)||op==='connect'&&args.url!==tail)throw Error('unexpected request')
  calls.push(op)
  try{const v=await lib.call(op,args);if(v.error)errors.push(op+' '+v.error);return v}catch(e){errors.push(op+' '+e.message);return {error:e.message}}
 })
 await page.addInitScript(duty)
 await page.addInitScript(()=>{
  const install=()=>{if(window.settings)window.settings.workshop=(op,args)=>window.communityCall(op,args)}
  install();document.addEventListener('readystatechange',install,{once:true})
 })
 await page.route(/^https?:/,route=>{errors.push('unexpected network access');return route.abort()})
 await page.route('**/settings/bundle.js',route=>route.fulfill({contentType:'text/javascript',body:text}))
 await page.goto(libraryURL)
 await page.evaluate(()=>document.fonts.ready)
 await page.keyboard.press('Escape')
 await page.waitForSelector('#pages [data-page=workshop]')
 await page.evaluate(x=>settings.change('theme',x),theme)
 await page.locator('#pages [data-page=workshop]').click()
 await page.locator('#workshop [data-wk=title]').waitFor()
 await page.evaluate(caption=>{
  // Review-only legend and pointer live outside the application. They cannot be clicked.
  const bar=document.createElement('div'),mark=document.createElement('span'),task=document.createElement('span')
  bar.style.cssText='position:fixed;left:50%;transform:translateX(-50%);height:32px;top:6px;z-index:99999999;pointer-events:none;display:flex;gap:16px;align-items:center;background:#081a28f7;color:white;font-size:14px;border-radius:5px;padding:0 18px;border:1px solid #638699'
  mark.style.cssText='font-weight:bold;color:#95ecda'
  mark.textContent='回环测试 · 未上公网   /   '+caption
  task.id='qa-step';bar.append(mark,task);document.body.append(bar)
  new MutationObserver(()=>{
   const owner=document.querySelector('dialog[open]')||document.body
   if(owner!==bar.parentNode)owner.append(bar)
  }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open'],childList:true})
  const pointer=document.createElement('span')
  pointer.style.cssText='position:fixed;display:none;pointer-events:none;width:18px;height:18px;border:2px solid white;background:#03abde8c;border-radius:100%;z-index:99999999;box-shadow:0 0 0 1px #131f27,0 2px 9px #06101280;transition:transform 150ms cubic-bezier(.35,.72,.25,1)'
  document.body.append(pointer)
  document.addEventListener('pointermove',e=>{
   const owner=document.querySelector('dialog[open]')||document.body
   if(pointer.parentNode!==owner)owner.append(pointer)
   pointer.style.display='block';pointer.style.left=(e.clientX-9)+'px';pointer.style.top=(e.clientY-9)+'px'
  },true)
  document.addEventListener('pointerdown',()=>{pointer.style.transform='scale(1.7)';setTimeout(()=>pointer.style.transform='scale(1)',190)},true)
 },caption)
 await page.waitForTimeout(650)
 return page
}
function controls(p){
 const field=key=>p.locator('#workshop [data-wk="'+key+'"]').first()
 const step=label=>p.evaluate(x=>{document.getElementById('qa-step').textContent=x},label)
 const move=async target=>{
  await target.scrollIntoViewIfNeeded()
  const pos=await target.boundingBox()
  if(film&&pos)await p.mouse.move(pos.x+pos.width*.62,pos.y+pos.height*.55,{steps:6})
 }
 const tap=async (key,pause=420)=>{
  const target=typeof key==='string'?field(key):key
  await move(target);await target.click();await wait(p,pause)
 }
 const fill=async (key,value,delay=24)=>{
  const target=field(key)
  await move(target);await target.click()
  if(!film||delay===0)await target.fill(value)
  else{
   await target.fill('')
   for(let i=0;i<value.length;i+=3){await p.keyboard.insertText(value.slice(i,i+3));await wait(p,delay)}
  }
  await wait(p,250)
 }
 const select=async (key,value)=>{await move(field(key));await field(key).selectOption(value);await wait(p,385)}
 const confirm=async()=>{await wait(p,970);await tap(p.locator('.wk-confirm[open] button').nth(1),690)}
 const shot=async file=>{await p.screenshot({path:path.join(dir,'live-'+file+'.png')})}
 return {step,tap,fill,select,confirm,shot,field}
}
async function run(browser,text,lib,tail,account){
 const first=!account,name=first?'author':'viewer',client=first?'创作者 A':'收藏者 B'
 const p=await open(browser,text,lib,tail,client,first?'orbit':'briefing')
 const {step,tap,fill,select,confirm,shot,field}=controls(p)
 async function connect(){
  await tap('tab-community')
  await fill('server-url',tail,0);await fill('server-token',authKeys[account],0)
  assert.equal(await field('server-token').getAttribute('type'),'password')
  await wait(p,400)
  await tap('connect',670)
  await field('disconnect').waitFor()
 }
 async function direct(){
  if(first){
   await step('01   创建两镜双语简报')
   await wait(p,950)
   await fill('title','归航灯 · 联合演练',53);await fill('author','星纬演示组',65)
   await select('event','arrival');await fill('match','Orison',80)
   await tap('remix')
   await fill('line-zh','看见那盏灯没  她还在给我们引路',57)
   await fill('line-en','See that beacon? She’s still guiding us in.',42)
   await wait(p,500)
   await tap('add-shot');await select('asset','station')
   await fill('line-zh','对接口亮了  等人齐了再走',57)
   await fill('line-en','The collar is lit. Wait for everyone.',43)
   await wait(p,560)
   await shot('draft')
   await step('02   先存本机，另行启用到达奥里森时播放')
   await tap('save',1090)
   assert.equal(lib.enabled().length,0)
   assert(!calls.includes('connect'))
   await tap('enable');await confirm()
   assert.equal(lib.enabled().length,1);assert.equal(lib.enabled()[0].trigger.match,'Orison')
   await shot('enabled')
   await step('03   主动连接本机测试社区')
   await connect()
   await shot('empty')
   assert.equal((await lib.call('browse')).items.length,0)
   await step('04   确认后发布，其他人才能看见')
   await tap('tab-local')
   await tap('publish')
   await shot('confirm');await confirm()
   await tap('tab-community',850)
   await field('withdraw').waitFor()
   const {items}=await lib.call('browse')
   assert.equal(items.length,1);assert.equal(items[0].mine,true)
   await shot('published');await wait(p,870)
  }else{
   await step('05   第二个客户端接入同一台回环服务')
   await wait(p,610);await connect()
   await field('remote-preview').waitFor()
   const {items}=await lib.call('browse')
   assert.equal(items.length,1);assert.equal(items[0].mine,false)
   await shot('other-client')
   await step('06   先预览，不自动下载或启用')
   await tap('remote-preview')
   if(film)await wait(p,9310)
   await tap('close')
   assert.equal((await lib.call('list')).items.length,0)
   await step('07   点赞后收藏到本机，默认未启用')
   await tap('like',805);await tap('collect',1100)
   await field('edit').waitFor()
   const {items:saved}=await lib.call('list')
   assert.equal(saved.length,1);assert.equal(saved[0].enabled,false);assert.equal(saved[0].favorite,true)
   const {work}=await lib.call('get',{id:saved[0].id})
   assert.equal(work.sourceId,items[0].id);assert.equal(work.sourceAuthor,'星纬演示组')
   assert.notEqual(work.id,work.sourceId)
   await shot('collected')
   await step('08   断开社区，保留署名与本地副本')
   await tap('tab-community');await tap('disconnect',430);await tap('tab-local')
   await tap('favorites');await tap('edit',1180)
   await shot('offline');await wait(p,560)
   assert(!((await lib.call('list')).connected))
  }
 }
 try{
  if(film)await require('./record-display.cjs')(p,'workshop-'+name,direct)
  else await direct()
 }catch(e){await shot('error-'+name);throw e}
 finally{await p.close()}
}
async function main(){
 fs.mkdirSync(dir,{recursive:true});fs.mkdirSync('out/isolated-test',{recursive:true})
 const tmp=fs.mkdtempSync(path.resolve('out/isolated-test/workshop-pair-'))
 const service=server.create({dir:path.join(tmp,'service'),port:0,validate,auth:new Map(authKeys.map((key,i)=>[key,'test-'+i]))})
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(app,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 const browser=await launch(),a=create({dir:path.join(tmp,'one')}),b=create({dir:path.join(tmp,'two')})
 try{
  const tail=await service.start()
  assert.match(tail,/^http:\/\/127\.0\.0\.1:\d+$/)
  await run(browser,text,a,tail,0)
  await run(browser,text,b,tail,1)
  const {items,revision}=await a.call('browse')
  assert.equal(items[0].likes,1);assert.equal(items[0].liked,false)
  assert.deepEqual(errors,[])
  if(film){
   const list=path.join(dir,'chapters.txt'),dst=path.join(dir,'workshop-loopback.mp4')
   fs.writeFileSync(list,"file 'workshop-author.mp4'\nfile 'workshop-viewer.mp4'\n")
   execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',dst])
   evidence.duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',dst]).toString())
  }
  evidence.authorsVisible=items.length;evidence.revision=revision;evidence.likes=items[0].likes
  evidence.disconnectedViewerRetainsFavorite=true;evidence.publicUploads=0
  fs.writeFileSync(path.join(dir,'live-proof.json'),JSON.stringify(evidence,null,2))
  console.log('PASS',calls.length,'private calls, loopback only')
 }finally{a.close();b.close();await service.close();await browser.close()}
}
process.env.SL_QA_CAPTURE=dir
main().catch(e=>{console.error(e.stack?.slice(0,650));process.exitCode=1})
