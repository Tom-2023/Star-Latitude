'use strict'
// Exercise the production FieldAtlas buttons, fitted map and modal stack in a
// disconnected Chromium fixture. No game, credentials or live profile needed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),renderer=path.join(root,'MERIDIAN-1.2/app/src/renderer'),out=process.env.SL_MISSIONS_OUT||path.join(root,'out/qa1226')
fs.mkdirSync(out,{recursive:true})
const candidates=[['siege','orison'],['nyx1','nyx'],['onyx','onyx'],['olp','hathor']]
const items=candidates.filter(([,id])=>fs.existsSync(path.join(renderer,'v5','mission-film-'+id+'.js')))
const dims=[[320,568],[390,844],[844,390],[640,640],[1024,768],[1280,720],[3440,1440]]
const compact=process.argv.includes('--quick')
const live=process.argv.includes('--manifest')
async function test(){
 const manifest=fs.readFileSync(path.join(renderer,'demo.html'),'utf8')
 const scripts=[...manifest.matchAll(/<script src="v5\/([a-zA-Z0-9-]+)\.js"/g)].map(a=>a[1])
 if(live){
   assert.equal(items.length,candidates.length,'all four atlas films must ship')
   for(const stem of ['demo','index']){
     const text=fs.readFileSync(path.join(renderer,stem+'.html'),'utf8')
     for(const [,film] of items)assert.ok(text.includes('v5/mission-film-'+film+'.js'),stem+': missing '+film)
     assert.ok(text.includes('v5/mission-film.css'))
   }
 }
 const js=['locale','map-lens','field-index','field-plans','field-guides','field-tours','field-atlas','mission-film',...items.map(([,id])=>'mission-film-'+id)]
 for(const name of js.filter(n=>live||!n.startsWith('mission-film-')))assert.ok(scripts.includes(name),'not in demo.html: '+name)
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const p=await browser.newPage({reducedMotion:'reduce'}),errors=[],passed=[]
 p.setDefaultTimeout(3800)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push('external request: '+r.url())})
 await p.route(/^https?:\/\//,r=>r.abort())
 try{
   // Use a real local document origin so Mira's approved voice resolves as
   // it does in the desktop panel. Reject all HTTP requests in this fixture.
   const fixture=path.join(out,'offline-field-atlas.html')
   fs.writeFileSync(fixture,'<!doctype html><meta charset="utf-8"><base href="'+pathToFileURL(renderer+path.sep).href+'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#091321;color:white;font:16px "Microsoft YaHei UI",sans-serif}*{box-sizing:border-box}</style><button id="base">Atlas</button>')
   await p.goto(pathToFileURL(fixture).href)
   for(const f of ['field-atlas.css','v5/mission-film.css'])await p.addStyleTag({path:path.join(renderer,f)})
   for(const f of js)await p.addScriptTag({path:path.join(renderer,'v5',f+'.js')})
   assert.equal(await p.evaluate(()=>SLMissionFilm.list().length),items.length)
   for(const [id,film] of items)for(const [width,height] of compact?dims.slice(0,3):dims)for(const en of compact?[false]:[false,true]){
     await p.setViewportSize({width,height})
     await p.evaluate(({id,en})=>{document.querySelector('#base').focus();FieldAtlas.open(id,{en})},{id,en})
     const button=p.locator('.sl-field .sf-film')
     const key=film+'-'+width+'x'+height+'-'+(en?'en':'zh')
     if(!await button.count())throw Error(key+' missing briefing button')
     const bounds=await button.evaluate(b=>{
       const rect=b.getBoundingClientRect(),host=b.closest('nav').getBoundingClientRect()
       return {x:rect.x,y:rect.y,w:rect.width,overflow:Math.round(rect.right-host.right),hit:!!document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('.sf-film')}
     })
     if(bounds.overflow>1||!bounds.hit||bounds.w<22)throw Error(key+' inaccessible '+JSON.stringify(bounds))
     if(!en&&(width===320||width===1280))await p.screenshot({path:path.join(out,'mission-atlas-'+key+'.png')})
     await button.click()
     const dialog=p.locator('.sl-mission-film[open]'),canvas=dialog.locator('canvas')
     await canvas.waitFor({state:'visible'})
     const first=await dialog.evaluate(b=>({id:b.dataset.film,w:b.clientWidth,h:b.clientHeight,playing:!SLMissionFilm.current.paused}))
     assert.deepEqual(first,{id:film,w:width,h:height,playing:true},JSON.stringify({key,first}))
     await p.keyboard.press('Space')
     assert.equal(await p.evaluate(()=>SLMissionFilm.current.paused),true,'Pause '+key)
     await dialog.locator('[data-cmd=next]').click()
     const moved=await p.evaluate(()=>SLMissionFilm.current.time)
     assert.ok(moved>0&&moved<120000,key+' chapter jump')
     await p.keyboard.press('ArrowLeft')
     assert.equal(await p.evaluate(()=>SLMissionFilm.current.time),0,key)
     const seek=await dialog.evaluate((b)=>{
       const player=SLMissionFilm.current,input=b.querySelector('input')
       input.value=String(Math.round(player.duration*.62))
       input.dispatchEvent(new Event('input',{bubbles:true}))
       return [player.time,player.duration,player.paused]
     })
     assert.ok(Math.abs(seek[0]-seek[1]*.62)<100&&seek[2],key+' seek')
     if(!en&&(width===390||width===844))await p.screenshot({path:path.join(out,'mission-controls-'+key+'.png')})
     await p.keyboard.press('Escape')
     assert.deepEqual(await p.evaluate(()=>[document.querySelectorAll('.sl-mission-film').length,!!SLMissionFilm.current,document.querySelector('.sl-field').open,document.activeElement.classList.contains('sf-film')]),[0,false,true,true],key+' exit')
     await p.evaluate(()=>FieldAtlas.close())
     passed.push(key)
   }
   for(const [width,height] of [[320,568],[844,390],[1280,720]]){
     await p.setViewportSize({width,height})
     await p.evaluate(()=>FieldAtlas.open('onyx',{contract:{id:'test',title:'获得约曼迪之眼'}}))
     await p.locator('.sl-field .sf-film').click()
     assert.equal(await p.evaluate(()=>SLMissionFilm.current.route),'yormandi')
     await p.keyboard.press('Escape')
     const menu=p.locator('.sl-field select[data-pick="filmroute"]')
     assert.ok(await menu.evaluate(el=>{
      const rect=el.getBoundingClientRect(),parent=el.closest('.sf-nav').getBoundingClientRect()
      return rect.width>=18&&rect.height>=18&&rect.right<=parent.right+.5&&document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)===el
     }),'route chooser hit-test '+width)
     for(const route of ['overview','personnel','engineering','research','dual','yormandi']){
       await menu.selectOption(route)
       assert.equal(await p.evaluate(()=>SLMissionFilm.current.route),route)
       await p.keyboard.press('Escape')
     }
     await p.evaluate(()=>FieldAtlas.close())
   }
   await p.evaluate(()=>{window.latitudeUnit='phone';window.latitudePrefs={phoneBriefings:false};FieldAtlas.open('onyx')})
   assert.equal(await p.locator('.sl-field .sf-film').count(),0,'phone opt-out')
   await p.evaluate(()=>{FieldAtlas.close();window.latitudePrefs.phoneBriefings=true;FieldAtlas.open('onyx')})
   await p.locator('.sl-field .sf-film').click()
   await p.evaluate(()=>{window.latitudePrefs.phoneBriefings=false})
   await p.locator('.sl-mission-film').waitFor({state:'detached'})
   await p.evaluate(()=>{FieldAtlas.close();delete window.latitudeUnit;delete window.latitudePrefs})
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.setViewportSize({width:1050,height:670})
   await p.evaluate(()=>FieldAtlas.open('siege'))
   await p.locator('.sl-field .sf-film').click()
   await p.waitForFunction(()=>SLMissionFilm.current?.root.dataset.flight==='play')
   await p.waitForTimeout(325)
   assert.ok(await p.evaluate(()=>SLMissionFilm.current.time>200))
   await p.evaluate(()=>SLMissionFilm.current.jump(SLMissionFilm.current.duration-60))
   await p.locator('.sl-mission-film').waitFor({state:'detached'})
   await p.evaluate(()=>FieldAtlas.close())
   assert.deepEqual(errors,[])
   fs.writeFileSync(path.join(out,'mission-atlas-check.json'),JSON.stringify({live,passed,autofinish:true},null,2))
   console.log('PASS '+passed.length+' atlas/size/language cases. Chapters, seek, pause, Esc, focus and natural finish. No game or network.')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
