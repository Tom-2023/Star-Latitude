'use strict'
// Real bundled settings and a private loopback host, fake pilot model, synthetic
// keypad and dummy bridge. Never opens a vendor installer or a game.
const {launch,out}=require('../../tools/test-replay-platform.cjs')
const {duty}=require('../../tools/test-replay-ui.cjs')
const {build}=require('../../star-big-title-0.3.0/node_modules/esbuild')
const {desk,clientFor,sample,press,dial,n4,alternate}=require('./test-desk.cjs')
const {models}=require('../../star-big-title-0.3.0/src/deck-model.js')
const record=require('../../tools/record-display.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'../../star-big-title-0.3.0/src/settings')
const brands=process.argv.includes('--brands')
const film=process.argv.includes('--film')
const themes=[['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]
const checks=[],errors=[]
async function main(){
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(root,'view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 const browser=await launch()
 const page=await browser.newPage({viewport:{width:1380,height:890}})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,200))})
 page.setDefaultTimeout(4800)
 const shot=name=>page.screenshot({path:path.join(out,'deck-'+name+'.png')})
 const click=s=>page.locator(s).click()
 const choose=(s,id)=>page.locator(s).selectOption(id)
 const button=k=>'#decks button[data-dk="'+k+'"]'
 const key=(index,type='key')=>'#decks button[data-kind="'+type+'"][data-index="'+index+'"]'
 const active=async k=>page.evaluate(k=>document.querySelector('#dk-press').value===k,k)
 const wait=ms=>page.waitForTimeout(ms)
 const animation=async(theme,glassTone)=>page.evaluate(([theme,glassTone])=>{window.settings.change('glassTone',glassTone);window.settings.change('theme',theme)},[theme,glassTone])
 const setup=async()=>{
  await page.route('**/settings/bundle.js',route=>route.fulfill({contentType:'text/javascript',body:text}))
  await page.addInitScript(duty)
  await page.exposeFunction('reviewHost',()=>null)
  await page.exposeFunction('executeDeckQA',async(cmd,arg)=>{
   const result=await d.instance.run(cmd,arg)
   if(result.invite){
    ticket={port:result.state.port,code:result.invite.code}
    result.invite.code='420 512' // never put an active PIN in the review footage
   }
   return result
  })
  await page.addInitScript(()=>{
   const install=()=>{
    window.latitude.deck=(action,arg)=>window.executeDeckQA(action,arg)
    window.latitude.onDeck=fn=>window.deliverDeck=fn
   }
   if(window.latitude)install()
   else document.addEventListener('readystatechange',install,{once:true})
  })
  await page.goto(pathToFileURL(path.join(root,'index.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.keyboard.press('Escape')
  await click('#pages > [data-page=decks]')
  await page.locator('#dk-keys .dk-cap').first().waitFor({state:'visible'})
  await wait(330)
 }
 let ticket=null,client=null
 const d=desk({mock:state=>page.evaluate(data=>window.deliverDeck?.(data),state).catch(()=>{})})
 d.win.slVoiceWake=()=>{d.log.push(['voice']);return true}
 async function connect(device){
  if(client)client.reset()
  client=clientFor(device,ticket.port)
  assert.equal(await client.pair(ticket.code),true)
  ticket=null
  await client.refresh()
  await page.locator(button('revoke')).waitFor({state:'visible'})
 }
 async function preview(){
  await animation('orbit','mist')
  await choose('#dk-model','n4pro')
  await wait(365)
  await click(button('pair'))
  await page.locator('#dk-invite').waitFor({state:'visible'})
  await wait(810)
  await connect(n4)
  const prime=async()=>{
   d.update({...sample(),control:{keys:['gear','dooropen','doorclose','lock','lights','atc','vtol','coupled'],token:'1-2-3'}})
   await client.refresh()
  }
  await prime()
  await wait(460)
  await prime()
  assert.equal(await press(client,0),true)
  await wait(610)
  await prime()
  assert.equal(await press(client,1),true)
  await wait(520)
  await prime();await shot('live-n4')
  // Send only synthetic telemetry to the throwaway observer. There is no
  // dashboard command, alarm audio, host inspector or real hardware here.
  const readouts=async(seq,warning=false)=>{
   d.instance.observe({
    header:{sequence:seq},game:{state:'GAME_STATE_IN_GAME',menuOpen:false},
    actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}},
    vehicle:{state:{type:'VEHICLE_TYPE_SPACESHIP',className:'DRAK_Ironclad',health:.86,flight:{instruments:{boost:{reserves:seq===1?.74:.29,output:.13}}},
     shields:{level:seq>=3?.47:.61},annunciators:warning?{misl:'ANNUNCIATOR_STATE_MAJOR_ON'}:{}}}
   })
   await prime()
  }
  const third=key(2,'dial')
  const sees=async(target,txt)=>page.waitForFunction(([selector,word])=>document.querySelector(selector)?.textContent?.includes(word),[target,txt])
  const liveShot=async name=>page.locator('.dk-stage').screenshot({path:path.join(out,'deck-strip-'+name+'.png')})
  await sees(third,'—')
  await readouts(1);await sees(third,'74%');await liveShot('boost')
  assert.ok((await page.locator(third).textContent()).includes('加力余量'))
  await readouts(2,true);await sees(third,'导弹来袭');await liveShot('missile')
  await readouts(3);await sees(third,'29%')
  await click(third)
  await readouts(4)
  await page.locator('.dk-work').screenshot({path:path.join(out,'deck-third-control.png')})
  assert.equal(await page.locator('#dk-third-mode').inputValue(),'boost')
  await choose('#dk-third-mode','health')
  await sees(third,'船体')
  assert.equal(client.state.strip.mode,'boost') // preview does not change hardware
  await click(button('save'));await wait(170)
  await readouts(5);await sees(third,'47%');await sees(third,'86%');await liveShot('ship')
  assert.equal(client.state.strip.mode,'health')
  await choose('#dk-press','voice.wake')
  assert.ok(await page.locator('#dk-third-mode').isHidden())
  await sees(third,'伊森');await liveShot('custom')
  assert.ok(!(await page.locator(third).textContent()).includes('船体'))
  await click(button('undo'));await readouts(6);await sees(third,'47%')
  await click(third);await choose('#dk-third-mode','boost')
  await click(button('save'));await wait(170)
  await readouts(7);await sees(third,'29%')
  assert.equal(client.state.strip.mode,'boost')
  d.instance.observe(null);await prime();await sees(third,'—')
  await prime()
  assert.equal(await dial(client,3,1),true)
  await wait(650)
  await click(key(1))
  assert(await active('door.close'))
  await choose('#dk-press','lights.toggle')
  await wait(535)
  await click(button('save'))
  await wait(530)
  await prime()
  assert.equal(client.state.keys[1].action,'lights.toggle')
  await animation('glass','mist');await wait(430)
  await click(key(3,'dial'))
  assert(await page.locator('#dk-turn').isDisabled())
  await wait(380);await shot('live-mist')
  await prime()
  assert.equal(await dial(client,3,1),true)
  await wait(620)
  await prime();assert.equal(await dial(client,0,-1),true)
  await wait(450)
  await animation('glass','graphite')
  await click(button('revoke'))
  await page.locator(button('revoke')).waitFor({state:'hidden'})
  await choose('#dk-model','mini')
  await wait(680)
  await click(button('next'))
  await wait(580)
  await choose('#dk-model','standard')
  await wait(500)
  await animation('briefing','mist')
  await wait(680)
  await shot('mini-and-keys')
  await choose('#dk-model','plus')
  await wait(620)
 }
 async function demos(){
  await animation('orbit','mist')
  await choose('#dk-model','n4pro')
  await page.locator('.dk-face').evaluate(el=>el.scrollIntoView({block:'center'}))
  const screenshots=new Set()
  for(const brand of require('./brand-list.cjs').ids){
   await choose('#dk-maker',brand)
   await wait(180)
   assert.equal(await page.locator('#decks').getAttribute('data-maker'),brand)
   assert.equal(await page.locator('#dk-keys>button:nth-child(6) b').textContent(),'上页')
   assert.equal(await page.locator('#dk-keys>button:last-child b').textContent(),'下页')
   const image=await page.locator('.dk-stage').screenshot({path:path.join(out,'deck-stage-'+brand+'.png')})
   screenshots.add(image.toString('base64'))
  }
  assert.equal(screenshots.size,20)
  await choose('#dk-maker','rsi')
  await page.mouse.move(15,780)
  await page.locator('.dk-face').evaluate(el=>el.scrollIntoView({block:'center'}))
  await wait(250)
  await record(page,'deck-brands',async()=>{
   await wait(990)
   await click(key(9));await wait(670)
   await click(key(5));await wait(580)
   for(const maker of ['drak','orig','anvl','aegs','crus','gama','argo','misc','mrai']){
    await choose('#dk-maker',maker);await wait(1050)
   }
   await choose('#dk-maker','rsi')
   await choose('#dk-model','mini')
   await wait(1060)
   await click(key(5));await wait(760)
  })
  await choose('#dk-model','n4pro')
  await choose('#dk-maker','rsi')
 }
 async function sweep(){
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const lang of ['zh','en']){
   await page.evaluate(lang=>window.settings.change('language',lang),lang)
   await page.waitForFunction(zh=>{
    const makers=[...document.querySelectorAll('#dk-maker option')]
    return makers.length===20&&makers.every(x=>/\p{Script=Han}/u.test(x.innerText)===zh)
   },lang==='zh')
   const labels=await page.evaluate(()=>['intro-lang','helloMode','qvTrigger'].map(k=>document.getElementById(k).ariaLabel)
    .concat(document.querySelector('#intro-lang option[value=system]').textContent))
   assert.ok(labels.every(x=>x&&/\p{Script=Han}/u.test(x)===(lang==='zh')))
   for(const [w,h] of [[860,575],[1280,820]]){
    await page.setViewportSize({width:w,height:h})
    for(const [theme,tone] of themes){
     await animation(theme,tone)
     for(const model of models){
      await choose('#dk-model',model.id)
      if(model.id==='n4pro'){
       await click(key(2,'dial'))
       const picker=page.locator('#dk-third-mode')
       assert.ok(await picker.isVisible())
       assert.deepEqual(await picker.locator('option').allTextContents(),lang==='zh'?['加力余量','护盾和船体']:['Boost reserve','Hull and shields'])
       await picker.selectOption('health')
       // The editor's local template has labelled sample values. The
       // live disconnected receiver is separately required to show a dash.
       const health=await page.locator(key(2,'dial')).textContent()
       assert.ok(health.includes('96%')&&health.includes('76%'),health)
       assert.match(await page.locator('#dk-strip-note').textContent(),lang==='zh'?/示例数值/:/Sample values/)
       await picker.selectOption('boost')
       assert.ok((await page.locator(key(2,'dial')).textContent()).includes('94%'))
       await click(button('undo'))
       await click(key(2,'dial'))
      }else assert.ok(await page.locator('#dk-third-mode').isHidden())
      const report=await page.evaluate(()=>{
       const root=document.querySelector('#decks')
       const rect=el=>el.getBoundingClientRect()
       const port=root.querySelector('.dk-scroll')
       port.scrollLeft=0
       const first=port.querySelector('button')
       const last=root.querySelector('#dk-keys button:last-child')
       const start=rect(first).left-rect(port).left
       port.scrollLeft=port.scrollWidth
       const end=rect(port).right-rect(last).right
       port.scrollLeft=0
       const bad=Array.from(root.querySelectorAll('button,select,b,small,summary')).filter(x=>x.getClientRects().length&&x.scrollWidth>x.clientWidth+2&&x.clientWidth>0).map(x=>x.id||x.dataset.dk||x.textContent)
       return {count:root.querySelectorAll('#dk-keys .dk-cap').length,dials:root.querySelectorAll('#dk-knobs .dk-cap').length,
        overflow:document.querySelector('#workspace').scrollWidth-document.querySelector('#workspace').clientWidth,
        lang:window.settings&&document.querySelector('#headline').textContent,
        svg:root.querySelectorAll('.dk-cap > svg').length,bad,access:start>=-1&&end>=-1}
      })
      checks.push({lang,w,theme,tone,model:model.id,...report})
      assert.equal(report.count,model.rows*model.cols)
      assert.equal(report.dials,model.dials)
      assert.equal(report.svg,model.dials+model.rows*model.cols)
      assert.equal(report.lang,lang==='zh'?'实体控制台':'Keypads')
      if(report.overflow>1||report.bad.length||!report.access)console.warn('grid',w,lang,theme,tone,model.id,JSON.stringify(report))
      if(w===1280&&lang==='zh'&&model.id==='n4pro')await shot('sample-'+theme+'-'+tone)
     }
    }
   }
  }
 }
 try{
  await setup()
  if(brands)await demos()
  if(film)await record(page,'deck-editor',preview)
  else await preview()
  assert.deepEqual(d.log,[['voice'],['gear','1-2-3','deck'],['alertVolume',56]])
  await sweep()
  await choose('#dk-model','xl')
  const filter=page.locator('#dk-search')
  await click(key(12))
  assert(await active('qt.toggle'))
  await filter.fill('简报')
  assert.equal(await page.locator('#dk-press option[value^="film.play."]').count(),6)
  assert(await active('qt.toggle'))
  await filter.fill('wings')
  assert.equal(await page.locator('#dk-press option[value^="wings."]').count(),2)
  await choose('#dk-press','wings.close')
  assert.equal(await filter.inputValue(),'')
  await filter.fill('not-an-action')
  assert.equal(await page.locator('#dk-press option').count(),1)
  assert(await active('wings.close'))
  await click(button('undo'))
  await choose('#dk-model','mini')
  await click(key(3))
  assert(await page.locator('#dk-press').isDisabled())
  await click(key(5))
  assert(await page.locator('#dk-press').isDisabled())
  await click(button('add'))
  await click(button('remove'))
  await click(button('undo'))
  await click(button('pair'))
  await page.locator('#dk-invite').waitFor({state:'visible'})
  await connect(alternate)
  await choose('#dk-model','xl')
  await click(button('save'))
  await wait(200)
  await client.refresh()
  assert.equal(client.state.keys.length,32)
  await click(button('stop'))
  await page.locator(button('stop')).waitFor({state:'hidden'})
  assert.equal((await d.instance.run('read')).state.running,false)
  fs.writeFileSync(path.join(out,'deck-editor-checks.json'),JSON.stringify({errors,checks},null,2))
  assert.deepEqual(errors,[])
  assert.deepEqual(checks.filter(x=>x.overflow>1||x.bad.length||!x.access),[])
  console.log('PASS',checks.length,'physical editor layouts + on-device events, edits and unpair')
 }finally{client?.reset();await d.instance.close();await browser.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,890));process.exitCode=1})
