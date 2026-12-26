'use strict'
// Real settings UI with a disposable library. No real community, microphone, AI service, system dialogs or audio output.
const {launch,out}=require('./test-replay-platform.cjs')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {create}=require('../star-big-title-0.3.0/src/workshop-host.cjs')
const QRCode=require('../MERIDIAN-1.2/app/node_modules/qrcode-terminal/vendor/QRCode')
const {validate,alertKeys}=require('../star-big-title-0.3.0/src/workshop-format.cjs')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const app=path.resolve('star-big-title-0.3.0/src/settings'),dir=path.join(out,'workshop')
const story=validate(require('./community/example-story.json'))
const source={...story,id:'f'.repeat(32),allowRemix:false,title:'禁改 · 原作'}
const tinyWAV=()=>{
 const body=Buffer.alloc(44+32000)
 body.write('RIFF');body.writeUInt32LE(body.length-8,4);body.write('WAVEfmt ',8)
 body.writeUInt32LE(16,16);body.writeUInt16LE(1,20);body.writeUInt16LE(1,22)
 body.writeUInt32LE(16000,24);body.writeUInt32LE(32000,28);body.writeUInt16LE(2,32)
 body.writeUInt16LE(16,34);body.write('data',36);body.writeUInt32LE(32000,40)
 return body
}
async function main(){
 const work=path.resolve('out/isolated-test')
 fs.mkdirSync(work,{recursive:true});fs.mkdirSync(dir,{recursive:true})
 const tmp=fs.mkdtempSync(path.join(work,'work-view-')),library=create({dir:tmp,QRCode,applySound:(key,pcm)=>key==='qtTicks'&&Buffer.from(pcm,'base64').byteLength===28800})
 let html=fs.readFileSync(path.join(app,'index.html'),'utf8')
 const integrated=/id="workshop"/.test(html)&&fs.readFileSync(path.join(app,'console.js'),'utf8').includes('workshopControls(')
 assert(integrated&&html.includes('workshop.css'),'settings must include workshop module, stylesheet and route')
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(app,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 const browser=await launch(),p=await browser.newPage({viewport:{width:1320,height:900},deviceScaleFactor:1,reducedMotion:'reduce'})
 const errors=[],commands=[],checks=[],external=[];let connected=false,liked=false
 const snapshot=name=>p.screenshot({path:path.join(dir,'view-'+name+'.png')})
 const item=k=>p.locator('#workshop [data-wk="'+k+'"]').first()
 const click=async k=>{await item(k).click();await p.waitForTimeout(65)}
 const fill=async(k,v)=>item(k).fill(v)
 const tab=async k=>click('tab-'+k)
 const ok=async(allow=true)=>{await p.locator('.wk-confirm[open] button').nth(allow?1:0).click();await p.waitForTimeout(100)}
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.substring(0,400))})
 p.setDefaultTimeout(4500)
 try{
  await p.exposeFunction('reviewHost',()=>null)
  await p.exposeFunction('workshopTest',async(op,args)=>{
   commands.push(op)
   try{
    if(op==='connect'){connected=true;return {ok:true}}
    if(op==='disconnect'){connected=false;return {ok:true}}
    if(op==='list')return {...await library.call(op),connected}
    if(op==='browse')return {revision:2,items:[story,source].map((d,i)=>({id:d.id,title:d.title,author:d.author,kind:d.kind,updated:300,likes:4+Number(liked),liked,mine:!i}))}
    if(op==='like'){liked=!!args.liked;return {liked,likes:liked?5:4}}
    if(op==='fetch')return {work:args.id===story.id?story:source}
    if(op==='import')return {work:source}
    if(op==='export'){validate(args.work);return {ok:true}}
    if(['publish','unpublish'].includes(op))return {ok:true}
    if(op==='ai'){assert.equal(args.confirmed,true);return {scenes:story.scenes}}
    return await library.call(op,args)
   }catch(e){return {error:e.message}}
  })
  await p.addInitScript(duty)
  await p.addInitScript(()=>{
   const install=()=>{if(window.settings){window.settings.workshop=window.latitude.workshop=(a,b)=>window.workshopTest(a,b)}}
   install();document.addEventListener('readystatechange',install,{once:true})
  })
  await p.route(/^https?:/,route=>{external.push(route.request().method());return route.abort()})
  await p.route('**/settings/bundle.js',route=>route.fulfill({contentType:'text/javascript',body:text}))

  await p.goto(pathToFileURL(path.join(app,'index.html')).href)
  await p.evaluate(()=>document.fonts.ready)
  await p.keyboard.press('Escape')
  await p.locator('#pages [data-page=workshop]').click()
  await item('title').waitFor()
  await fill('title','归航灯 · 联合演练')
  await fill('author','星纬演示组')
  await fill('line-zh',story.scenes[0].zh)
  await fill('line-en',story.scenes[0].en)
  await click('add-shot');await fill('line-zh','完成测试');await click('earlier')
  assert.equal(await item('line-zh').inputValue(),'完成测试')
  await click('later');await click('remove-shot');assert.equal(await item('line-zh').inputValue(),story.scenes[0].zh)
  await item('event').selectOption('arrival');await fill('match','Orison')
  await p.locator('[data-wk=ai] summary').click()
  for(const [key,value] of Object.entries({'ai-url':'https://example.invalid/v1/chat/completions','ai-token':'temporary-test','ai-model':'isolated-model','ai-prompt':'test'}))await fill(key,value)
  await click('ai-send');await ok(false);assert(!commands.includes('ai'));await click('ai-send');await ok();await ok()
  assert.equal(await item('ai-token').inputValue(),'')
  assert.equal(await p.locator('.wk-scenes button').count(),6)
  await click('shot-3');await item('theme').selectOption('amber')
  await p.waitForTimeout(250)
  await p.locator('.wk-edit-stage [data-cmd=next]').click()
  assert.equal(await item('asset').inputValue(),'station')
  await p.locator('.wk-edit-stage [data-cmd=back]').click()
  assert.equal(await item('asset').inputValue(),'target')
  await p.locator('#workspace').evaluate(el=>el.scrollTop=0)
  await snapshot('editor')
  await click('preview-draft');await p.waitForTimeout(300);await snapshot('preview');await click('close')
  for(const [skin,tone] of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
   for(const lang of ['zh','en'])for(const [width,height] of [[860,575],[1440,900]]){
    await p.setViewportSize({width,height})
    await p.evaluate(([k,v,l])=>{settings.change('theme',k);settings.change('glassTone',v);settings.change('language',l)},[skin,tone,lang])
    await p.waitForTimeout(100)
    const result=await p.locator('#workshop').evaluate(el=>{
     const bad=[...el.querySelectorAll('.wk-row button,.wk-field,.wk-sheet,.wk-grid2,.wk-head')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+3&&!e.closest('.wk-stage')).map(e=>[e.className,e.scrollWidth,e.clientWidth,e.dataset.wk])
     return {bad,w:el.scrollWidth-el.clientWidth,visible:!!el.offsetWidth,text:el.querySelector('[data-wk=save]').innerText,skin:document.querySelector('[data-skin]')?.dataset.skin,glass:document.documentElement.dataset.glassChoice}
    })
    checks.push({expectedSkin:skin,tone,lang,width,...result})
    if(skin==='glass'&&tone==='mist'&&lang==='zh'&&width===1440)await snapshot('mist')
   }
  }
  await p.evaluate(()=>settings.change('language','zh'));await click('save')
  await item('enable').waitFor();await click('enable');await ok();assert.equal(library.enabled().length,1)
  await click('favorite');await p.locator('[data-wk=actions] summary').first().click();await click('export');await click('delete');await ok(false)
  await click('import');assert.equal((await library.call('list')).items.filter(x=>x.readOnly).length,1)
  await click('new-sound')
  await fill('title','静音 · 传输验证');await fill('author','测试')
  assert.deepEqual(await item('alert').evaluate(e=>Array.from(e.options,v=>v.value)),alertKeys)
  await item('alert').selectOption('qtTicks')
  await item('file').setInputFiles({name:'test.wav',mimeType:'audio/wav',buffer:tinyWAV()})
  await click('listen-draft');await snapshot('sound')
  await click('save');await click('apply-sound');await ok(false);assert(!commands.includes('applySound'))
  await click('apply-sound');await ok(true);await snapshot('library')
  assert.equal(commands.filter(x=>x==='applySound').length,1)
  assert(!commands.includes('connect'))
  await tab('community');await fill('server-token','dummy-token');await click('connect')
  await click('remote-preview');await click('close');await click('like');assert(liked)
  await click('withdraw');await ok(false);assert(!commands.includes('unpublish'));await snapshot('community')
  await click('remix-remote');assert.equal(await item('author').inputValue(),'')
  await fill('author','二创者');await click('save')
  await click('publish');await ok(false);assert(!commands.includes('publish'))
  await tab('community');await click('disconnect');assert.equal(await item('server-token').inputValue(),'')
  await tab('local');await click('edit');await click('tab-edit')
  await p.locator('[data-wk=more] summary').click()
  await fill('sponsor','https://example.invalid/');await click('qr');assert(!commands.includes('qr'))
  await fill('sponsor','https://space.bilibili.com/1');await click('qr');assert(commands.includes('qr'))
  assert((await p.locator('.wk-qr img').evaluate(el=>el.naturalWidth))>20)
  const hostText=await p.evaluate(()=>[...document.querySelectorAll('input[type=password]')].map(e=>e.value).join(''))
  assert.equal(hostText,'')
  const bad=checks.filter(e=>e.expectedSkin!==e.skin||(e.expectedSkin==='glass'&&e.glass!==e.tone)||e.bad.length||e.w>2||!e.visible||e.text!==(e.lang==='zh'?'保存到本地':'Save locally'))
  fs.writeFileSync(path.join(dir,'view-proof.json'),JSON.stringify({integrated,commands,checks,bad,errors,external},null,2))
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  console.log(JSON.stringify({integrated,layouts:checks.length,bad:bad.length,ops:commands.length,clips:'silent',launches:external.length}))
  if(bad.length)throw Error(JSON.stringify(bad.slice(0,2)))
 }catch(e){
  await snapshot('error');console.log('last operations',commands.slice(-7));throw e
 }finally{library.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
