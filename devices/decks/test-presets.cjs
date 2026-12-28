'use strict'
// Real renderer bundle + private loopback desktop service, disposable Chromium
// profile and synthetic plugins only. No actual peripherals, game or mic.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {launch}=require('../../tools/test-replay-platform.cjs')
const {duty}=require('../../tools/test-replay-ui.cjs')
const {build}=require('../../star-big-title-0.3.0/node_modules/esbuild')
const {desk,clientFor,n4,alternate}=require('./test-desk.cjs')
const {identify}=require('./devices.cjs')
const layout=require('../../star-big-title-0.3.0/src/deck-model.js')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/continuation/remember-1227','presets')
const root=path.resolve(__dirname,'../../star-big-title-0.3.0/src/settings')
const source=pathToFileURL(path.join(root,'index.html')).href
const themes=[['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]
async function main(){
 fs.mkdirSync(out,{recursive:true})
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(root,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 const chrome=await launch(),page=await chrome.newPage({viewport:{width:1280,height:840}})
 const d=desk({dir:fs.mkdtempSync(path.join(out,'desk-')),mock:state=>page.evaluate(s=>window.deliverDeck?.(s),state).catch(()=>{})})
 let ticket,client,second
 const errors=[],ops=[],checks=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,300))})
 page.setDefaultTimeout(4100)
 const el=s=>page.locator(s),click=s=>el(s).click(),choose=(s,id)=>el(s).selectOption(id)
 const wait=n=>page.waitForTimeout(n),ph=k=>'#dk-presets [data-preset="'+k+'"]',cmd=k=>'#decks [data-dk="'+k+'"]'
 const slot=(i,type='key')=>'#decks button[data-kind="'+type+'"][data-index="'+i+'"]'
 const preset=k=>click(ph(k)),ok=()=>preset('ok'),cancel=()=>preset('cancel')
 const name=txt=>el('#dk-preset-name').fill(txt)
 const dataKey=m=>'sl.deck-presets.v1.'+m.family+'.'+m.id
 const current=()=>el('#dk-preset').evaluate(s=>s.selectedOptions[0].textContent)
 const saved=m=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),dataKey(m))
 const raw=m=>page.evaluate(k=>localStorage.getItem(k),dataKey(m))
 const edit=async(i,a)=>{await click(slot(i));await choose('#dk-press',a)}
 const fresh=async txt=>{
  const paired=await el(ph('apply')).isVisible()
  await preset('new');await name(txt);await ok()
  await el('#dk-presets .dk-stash-confirm:visible').waitFor({state:'hidden'})
  if(paired)assert.equal(await current(),txt)
  else assert.ok((await current()).startsWith(txt+' · '))
 }
 const hasAlert=async()=>assert.ok((await el('#dk-presets [role=alert]').innerText()).length>0)
 const show=async()=>{
  await page.goto(source);await page.evaluate(()=>document.fonts.ready);await page.keyboard.press('Escape')
  await click('#pages > [data-page=decks]');await el(ph('new')).waitFor({state:'visible'});await wait(185)
 }
 const pair=async(model)=>{
  await click(cmd('pair'));await el('#dk-invite').waitFor({state:'visible'})
  client=clientFor(model,ticket.port)
  assert.equal(await client.pair(ticket.code),true);ticket=null
  await client.refresh();await el(cmd('revoke')).waitFor({state:'visible'});await wait(100)
 }
 const snap=async n=>{
  await el('#dk-presets').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}))
  await wait(100)
  await page.screenshot({path:path.join(out,n+'.png')})
 }
 try{
  await page.route('**/*',route=>{
   const url=route.request().url()
   if(url.endsWith('/settings/bundle.js'))return route.fulfill({contentType:'text/javascript',body:text})
   return /^(file|blob|data):/.test(url)?route.continue():route.abort()
  })
  await page.addInitScript(duty)
  await page.exposeFunction('reviewHost',()=>null)
  await page.exposeFunction('executeDeckQA',async(op,arg)=>{
   ops.push(op)
   assert(['read','pair','save','revoke','stop','page','importPresets','savePreset','previewPreset','deletePreset','loadPreset','renameDevice'].includes(op),op)
   const response=await d.instance.run(op,arg)
   if(response.invite){
    ticket={port:response.state.port,code:response.invite.code}
    response.invite.code='--- ---'
   }
   return response
  })
  await page.addInitScript(()=>{
   const install=()=>{window.latitude.deck=(a,b)=>window.executeDeckQA(a,b);window.latitude.onDeck=fn=>window.deliverDeck=fn}
   if(window.latitude)install()
   else document.addEventListener('readystatechange',install,{once:true})
  })
  await show()
  const first=layout.models[0]
  for(const m of layout.models){
   await choose('#dk-model',m.id)
   assert(await el(ph('load')).isDisabled(),m.id)
   await fresh('通用')
   const box=await saved(m)
   assert.equal(box.model,m.id)
   assert.deepEqual(box.items[0].pages,layout.defaultProfile(m).pages)
   assert.deepEqual(Object.keys(box),['version','model','items'])
  }
  console.log('models',layout.models.length)
  await choose('#dk-model',first.id)
  const follow='#dk-page-follow'
  assert.deepEqual((await el(follow).evaluate(s=>Array.from(s.options,v=>v.value))).sort(),['',...layout.followModes].sort())
  for(const k of layout.followModes){await choose(follow,k);assert.equal(await el(follow).inputValue(),k)}
  await choose(follow,'scan')
  await click(slot(2,'dial'));assert.equal(await el('#dk-third-mode').inputValue(),'boost')
  await choose('#dk-third-mode','health')
  assert.ok((await el(slot(2,'dial')).textContent()).includes('护盾'))
  await edit(1,'lights.toggle')
  assert.ok(await el('#dk-third-mode').isHidden())
  await click(slot(0,'dial'));await choose('#dk-press','gear.toggle');await choose('#dk-turn','view.turn')
  await click(cmd('add'))
  await choose(follow,'scan')
  await click(cmd('next'));assert.equal(await el(follow).inputValue(),'')
  await choose(follow,'quantum')
  await click(cmd('prev'));assert.equal(await el(follow).inputValue(),'scan')
  await edit(2,'map.show');await fresh('夜航')
  const night=await saved(first),pages=night.items[1].pages
  assert.equal(pages.length,night.items[0].pages.length+1)
  assert.equal(pages.at(-1).keys[2],'map.show')
  assert.equal(pages[0].stripMode,'health')
  assert.equal(pages.at(-1).stripMode,undefined)
  assert.ok(!/boost|hull|shield":|volume":|warning/i.test(JSON.stringify(pages)))
  assert.equal(pages[0].follow,'quantum');assert.equal(pages.at(-1).follow,'scan')
  assert.equal(pages.filter(p=>p.follow==='scan').length,1)
  assert.deepEqual(pages[0].knobs[0],{press:'gear.toggle',turn:'view.turn'})
  await preset('new');await name('   ');await ok();await hasAlert()
  await name(' 夜航 ');await ok();await hasAlert();await cancel()
  await preset('rename');await name('通用');await ok();await hasAlert();await cancel()
  await preset('rename');await name('夜航巡逻');await ok()
  assert.equal((await saved(first)).items[1].name,'夜航巡逻')
  await preset('delete');await cancel();await preset('update');await cancel()
  assert.equal((await saved(first)).items.length,2)
  await edit(1,'cargo.open')
  await preset('load');await cancel()
  assert.equal(await el('#dk-press').inputValue(),'cargo.open')
  await preset('load');await ok()
  await click(slot(1));assert.equal(await el('#dk-press').inputValue(),'lights.toggle')
  await edit(1,'door.close');await preset('update');await ok()
  assert.equal((await saved(first)).items[1].pages[0].keys[1],'door.close')
  await preset('new');await name('货运');await el('#dk-preset-name').press('Enter')
  await preset('delete');await ok();assert.equal((await saved(first)).items.length,2)
  assert(!ops.some(k=>k!=='read'))
  await show()
  console.log('cold reload and CRUD')
  await choose('#dk-preset','1')
  await preset('load')
  await click(slot(1));assert.equal(await el('#dk-press').inputValue(),'door.close')
  for(const [theme,tone] of themes)for(const lang of ['zh','en']){
   await page.evaluate(([theme,tone,lang])=>{settings.change('theme',theme);settings.change('glassTone',tone);settings.change('language',lang)},[theme,tone,lang])
   for(const width of [920,1280]){
    await page.setViewportSize({width,height:820});await wait(103)
    if(width===920)await preset('rename')
    const result=await el('#dk-presets').evaluate(e=>{
     const r=e.getBoundingClientRect()
     return {bad:[...e.querySelectorAll('button,input,select,span')].filter(x=>x.offsetWidth).flatMap(x=>{
      const rect=x.getBoundingClientRect()
      return rect.x<r.x-1||rect.right>r.right+1||x.matches('button')&&x.scrollWidth>x.clientWidth+1?[x.textContent||x.id]:[]
     }),text:e.querySelector('[data-preset=load]').textContent}
    })
    assert.deepEqual(result.bad,[],JSON.stringify({theme,tone,lang,width,result}))
    assert.equal(result.text,lang==='en'?'Load':'载入')
    if(width===920&&theme==='glass'&&tone==='mist'&&lang==='en')await snap('compact-en')
    if(width===1280&&theme==='glass'&&tone==='graphite'&&lang==='zh')await snap('n4pro-zh')
    checks.push({theme,tone,lang,width})
    if(width===920)await cancel()
   }
  }
  console.log('visual checks',checks.length)
  await page.evaluate(()=>settings.change('language','zh'))
  await pair(n4)
  assert.equal(ops.filter(k=>k==='importPresets').length,1)
  assert.deepEqual((await d.instance.run('read')).state.devices[0].presets,['通用','夜航巡逻'])
  assert.equal((await saved(first)).items.length,2)
  await choose('#dk-preset','1')
  await preset('load');await wait(130)
  assert.equal(ops.filter(k=>k==='save').length,0)
  await client.refresh()
  assert.equal(client.state.keys[1].action,layout.defaultProfile(first).pages[0].keys[1])
  await click(cmd('undo'))
  await preset('load');await click(cmd('save'));await wait(115);await client.refresh()
  assert.equal(client.state.keys[1].action,'door.close')
  assert.equal(client.state.strip.mode,'health')
  assert.equal(client.state.knobs[0].press,'gear.toggle')
  assert.equal(client.state.knobs[0].turn,'view.turn')
  assert.equal(client.state.pages,pages.length)
  const state=await d.instance.run('read')
  assert.deepEqual(state.state.devices[0].profile.pages,(await saved(first)).items[1].pages)
  assert.equal(await el(follow).inputValue(),'quantum')
  assert(!/token|sessionId|device|anonymous|authorization|credential|nickname|serial|pairCode|accessCode/i.test(await raw(first)))
  await preset('delete');await ok();await client.refresh()
  assert.deepEqual((await d.instance.run('read')).state.devices[0].presets,['通用'])
  assert.equal((await saved(first)).items.length,2)
  assert.equal(client.state.keys[1].action,'door.close')
  await preset('example');await cancel()
  assert.equal(await el(slot(5)).getAttribute('data-mark'),'page')
  await preset('example');await ok();await wait(100)
  assert.notEqual(await el(slot(5)).getAttribute('data-mark'),'page')
  assert.equal(ops.filter(k=>k==='save').length,1)
  await fresh('双页飞行')
  await click(cmd('undo'))
  await preset('load')
  await click(cmd('save'));await wait(110);await client.refresh()
  assert.deepEqual(client.state.keys.map(k=>k.action),['tool.fcstagger','tool.fcgimbal','atc.request','tool.door','coupled.toggle','tool.shield','tool.engine','tool.weapon','tool.ready','gear.toggle'])
  assert.equal(client.state.knobs[3].turn,'page.turn')
  const liveSnapshot=(await d.instance.run('read')).state
  const n4Device=liveSnapshot.devices[0]
  assert.equal(n4Device.profile.dialOnly,true)
  assert.equal(n4Device.profile.pages.length,2)
  n4Device.state.keys.forEach((k,i)=>{k.status=['on','off','unknown','pending','on','on','off','on','unknown','off'][i];k.enabled=true})
  const drawState=()=>page.evaluate(s=>window.deliverDeck(s),liveSnapshot)
  await drawState()
  assert.equal(await el(slot(3)).getAttribute('data-status'),'pending')
  assert.equal(await el(slot(6)).getAttribute('data-status'),'off')
  await wait(1400)
  await drawState()
  const colors=await el(slot(0)).evaluate(btn=>[getComputedStyle(btn.querySelector('small')).color,getComputedStyle(btn).backgroundColor])
  assert.notEqual(...colors)
  await snap('n4pro-live')
  n4Device.state.keys[6].status='on';await drawState()
  assert.equal(await el(slot(6)).getAttribute('data-status'),'on')
  n4Device.state.keys[6].action='lights.toggle';await drawState()
  assert.equal(await el(slot(6)).getAttribute('data-status'),'unknown')
  n4Device.state.page=1;await drawState()
  assert.equal(await el(slot(3)).getAttribute('data-status'),'unknown')
  n4Device.state.page=0;n4Device.online=false;await drawState()
  assert.equal(await el(slot(0)).getAttribute('data-status'),'unknown')
  n4Device.online=true;await drawState()
  await edit(1,'lights.toggle')
  assert.equal(await el(slot(0)).getAttribute('data-status'),'unknown')
  await click(cmd('undo'))
  console.log('N4 example and live states')
  client.reset();await click(cmd('revoke'));await wait(165)
  await pair(alternate)
  assert.equal(await el('#dk-device').evaluate(s=>s.options.length),2)
  assert.equal(await el('#dk-device').inputValue(),alternate.id)
  assert.equal(ops.filter(k=>k==='importPresets').length,2)
  await edit(1,'map.show');await choose(follow,'flight')
  await fresh('短途运输');await click(cmd('undo'))
  await preset('load')
  await snap('elgato-zh')
  await click(cmd('save'));await wait(130);await client.refresh()
  assert.equal(client.state.keys[1].action,'map.show')
  assert.equal((await d.instance.run('read')).state.devices[0].profile.pages[0].follow,'flight')
  assert.equal(ops.filter(k=>k==='save').length,3)
  assert.equal(d.log.length,0)
  console.log('loopback',ops.join(' '))
  assert(await el(ph('example')).isHidden())
  const mini=layout.models.find(m=>m.id==='mini')
  // Quota and corrupt-data protection apply to unpaired local templates.
  // Paired devices now write to their independent host store instead.
  assert.deepEqual((await d.instance.run('read')).state.devices[0].presets,['通用','短途运输'])
  // A second Mini can use the same preset name but must not take over the
  // first device's pages. Reset only the test client, never vendor profiles.
  const side=identify('streamdeck','other-mini-for-test',{type:1,name:'Mini'}).device
  const join=await d.instance.run('pair')
  second=clientFor(side,join.state.port)
  assert.equal(await second.pair(join.invite.code),true)
  await second.refresh()
  await page.waitForFunction(()=>document.querySelector('#dk-device').options.length===3)
  assert.equal(await el('#dk-device').inputValue(),alternate.id)
  await choose('#dk-device',side.id)
  await page.waitForFunction(()=>document.querySelector('#dk-preset option')?.textContent==='通用')
  await click(cmd('alias'));await el('#dk-alias').fill('副控台');await click(cmd('name-save'))
  await edit(1,'gear.toggle');await fresh('短途运输');await click(cmd('undo'))
  await preset('apply');await wait(150);await second.refresh();await client.refresh()
  assert.equal(second.state.keys[1].action,'gear.toggle')
  assert.equal(client.state.keys[1].action,'map.show')
  const dual=(await d.instance.run('read')).state.devices
  assert.equal(dual.find(x=>x.id===side.id).alias,'副控台')
  assert.equal(dual.find(x=>x.id===side.id).activePreset,'短途运输')
  assert.equal(dual.find(x=>x.id===alternate.id).alias,'')
  assert.equal(ops.filter(k=>k==='importPresets').length,3)
  assert.equal(d.log.length,0)
  await choose('#dk-device','')
  await choose('#dk-model',mini.id)
  assert.deepEqual((await saved(mini)).items.map(item=>item.name),['通用'])
  const savedMini=await raw(mini)
  await page.evaluate(()=>{window.nativeWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('quota')}})
  await preset('rename');await name('模拟限额');await ok();await hasAlert()
  assert.equal(await raw(mini),savedMini);await cancel()
  await page.evaluate(()=>{Storage.prototype.setItem=window.nativeWrite})
  await preset('delete')
  const invalid=JSON.parse(savedMini);invalid.items[0].pages[0].keys[0]='bogus.command'
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[dataKey(mini),JSON.stringify(invalid)])
  await ok()
  assert.equal(await raw(mini),JSON.stringify(invalid))
  assert(await el(ph('new')).isDisabled());assert(await el(ph('load')).isDisabled())
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({checks,followModes:layout.followModes,models:layout.models.map(x=>x.id),ops,gameCalls:d.log.length,exampleAndLive:true,quotaProtected:true,damagedProtected:true},null,2))
  console.log('PASS')
 }catch(e){
  await page.screenshot({path:path.join(out,'problem.png')}).catch(()=>{})
  console.log('stage',ops,await el('#dk-presets').innerText({timeout:450}).catch(()=>''));throw e
 }finally{client?.reset();second?.reset();await d.instance.close();await chrome.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,1200));process.exitCode=1})
