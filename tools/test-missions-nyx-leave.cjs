'use strict'
// Synthetic seated -> Hangar 02 fixture over the loopback-only UI test harness.
// No access to devices, account, external networks, game, or real telemetry.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const tag=(process.argv[2]||'baseline').replace(/[^-\w]/g,'')
const rate=Math.min(8,Math.max(1,+process.argv[3]||1)),hot=process.argv.includes('--hot'),trace=process.argv.includes('--trace'),twice=process.argv.includes('--twice')
const base=path.resolve('out/qa1226/nyx-perf/leave-'+tag)
fs.mkdirSync(base,{recursive:true})
process.env.TEMP=process.env.TMP=base
process.env.SL_LOCAL_SUITE='stories';process.env.SL_QA_CAPTURE=base;process.argv[2]='phone'
const baseline=process.argv.includes('--baseline'),routes=new Set()
if(baseline){
 // Historical, unmodified browser scripts in the QA directory. Only the
 // test tab on loopback is routed. Never change product or server files.
 const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
 const launch=chromium.launch.bind(chromium)
 chromium.launch=async(...args)=>{
  const browser=await launch(...args)
  const newPage=browser.newPage.bind(browser)
  browser.newPage=async(...args)=>{
   const tab=await newPage(...args)
   await tab.route(/^http:\/\/127\.0\.0\.1:\d+\/v5\/(mobile-player|map-lens|deck-surface|ground|cockpit|flight-pages)\.js$/,route=>{
    const name=path.basename(new URL(route.request().url()).pathname)
    routes.add(name)
    return route.fulfill({path:path.resolve(base,'../leave-src-before',name),contentType:'text/javascript; charset=utf-8'})
   })
   return tab
  }
  return browser
 }
}
const round=x=>Math.round(x*100)/100
require('./check-stories.cjs')
function telemetry(flight,name){
 const m=flight()
 if(name==='cruise'||name==='quantum')m.ship={name:'Drake Ironclad',nameEn:'Ironclad',nameZh:'铁甲',className:'DRAK_Ironclad',makerKey:'drak',manufacturer:'Drake Interplanetary',cargoScu:1536}
 else if(name==='origin')m.ship={name:'Origin 600i',nameEn:'600i',nameZh:'600i',className:'ORIG_600i',makerKey:'orig',manufacturer:'Origin Jumpworks'}
 else m.ship.className='RSI_Polaris'
 m.flight.heading=149;m.flags.landed=false;m.context.power.main=true;m.context.power.engine=true;m.context.gear='RETRACTED';m.flight.speedMps=265;m.flight.altitude=2550;m.flight.radarAltitude=2330
 if(name==='quantum'){m.location.map.destination='New Babbage';m.quantum={state:'TRAVELING',dest:'microTech',etaSeconds:2,remainingM:3050000000,travelProgress:.9,leg:{seconds:5.4,progress:.9,spentPct:3.6}}}
 if(name==='origin')m.location.map={system:'nyx',body:'Nyx I',place:'Nyx I'}
 if(name==='polaris')m.location.map={system:'nyx',body:'Nyx',place:'QV Extraction Station'}
 return m
}
require.cache[require.resolve('./check-stories.cjs')].exports=async({page,phone,host,flight,walk,set,wait})=>{
 assert.ok(phone)
 if(baseline)assert.equal(routes.size,6,'Incomplete archived baseline')
 host.send('display-prefs',{boot:0,language:'zh',desktopPage:'auto',pilotTour:false,phoneBriefings:false,nyxBriefing:false,missionBriefings:false,qvTrigger:'contract'})
 const cd=await page.context().newCDPSession(page)
 await cd.send('Emulation.setDeviceMetricsOverride',{width:800,height:365,deviceScaleFactor:3.5,mobile:true})
 await cd.send('Performance.enable')
 if(hot){
  await cd.send('Profiler.enable');await cd.send('Profiler.setSamplingInterval',{interval:500})
 }
 await cd.send('Emulation.setCPUThrottlingRate',{rate})
 const metrics=async()=>Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(o=>[o.name,o.value]))
 await set(walk('Hangar 02'));await wait(420)
 const env=await page.evaluate(debug=>{
  window.leaveErrors=[]
  window.addEventListener('error',e=>window.leaveErrors.push(e.message))
  const p=window._leave={on:false,frames:[],tasks:[],calls:[],roots:[]}
  function frame(){if(p.on)p.frames.push(performance.now());requestAnimationFrame(frame)}
  requestAnimationFrame(frame)
  const observer=new PerformanceObserver(a=>{if(p.on)p.tasks.push(...a.getEntries().map(x=>[x.startTime,x.duration]))})
  observer.observe({entryTypes:['longtask']})
  const watch=new MutationObserver(rec=>{
   if(!p.on)return
   const root=document.querySelector('.sl-atlas:not([hidden])')
   if(root&&!p.roots.length){
    p.roots.push(performance.now())
    requestAnimationFrame(()=>{
     const svg=root.querySelector('.ds-plot svg')
     p.firstPaint={svg:!!svg,labels:svg?.querySelectorAll('[data-float-label]').length,positioned:svg?.querySelectorAll('[data-float-label] [transform^=matrix]').length}
    })
   }
  })
  watch.observe(document.body,{attributes:true,subtree:true,attributeFilter:['hidden'],childList:true})
  if(debug){
   function wrap(fn,k,host=false){
    return function(...args){
     if(!p.on)return fn.apply(this,args)
     const t=performance.now()
     const ret=fn.apply(this,args),dt=performance.now()-t
     if(dt>=.5){
      const parent=host?(String(this.tagName||'')+'.'+String(this.className?.baseVal||this.className||'').slice(0,45)):''
      p.calls.push([k,t,dt,parent,host?new Error().stack.split('\n').slice(2,6).map(x=>x.replace(/http:.*?\//,'').slice(0,125)):[]])
     }
     return ret
    }
   }
   for(const [obj,name,fields] of [[window.ShipAtlas,'atlas',['observe','open','close','hasInterior']],[typeof DeckSurface!=='undefined'&&DeckSurface,'deck',['render','mount']],[window.SLMapLens,'lens',['svgMap','expand']]]){
    if(!obj||Object.isFrozen(obj))continue
    for(const k of fields)if(typeof obj[k]==='function')obj[k]=wrap(obj[k],name+'.'+k)
   }
   for(const [pr,names] of [[Element.prototype,['innerHTML','clientWidth','clientHeight','scrollIntoView','getBoundingClientRect','replaceChildren']],[HTMLElement.prototype,['offsetWidth','offsetHeight','focus']]]){
    for(const k of names){
     const d=Object.getOwnPropertyDescriptor(pr,k)
     if(!d?.configurable)continue
     const f=k==='innerHTML'?'set':d.get?'get':'value';if(!d[f])continue
     Object.defineProperty(pr,k,{...d,[f]:wrap(d[f],k,true)})
    }
   }
  }
  return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio}
 },hot)
 const results=[]
 const events=[]
 cd.on('Tracing.dataCollected',x=>events.push(...x.value))
 const cases=['cruise','quantum','origin','polaris']
 for(const name of twice?[...cases,...cases]:cases){
  const m=telemetry(flight,name)
  await set(m);await wait(1220)
  if(trace){events.length=0;await cd.send('Tracing.start',{categories:'devtools.timeline,v8.execute,blink.user_timing,disabled-by-default-devtools.timeline.frame',options:'record-as-much-as-possible'})}
  if(hot)await cd.send('Profiler.start')
  const start=await metrics()
  await page.evaluate(()=>{const p=_leave;p.firstPaint=null;p.calls=[];p.tasks=[];p.frames=[];p.roots=[];p.start=performance.now();p.on=true})
  await set(walk('Hangar 02'));await wait(355)
  const last=await metrics()
  const p=await page.evaluate(()=>{
   const p=_leave;p.on=false
   const root=document.querySelector('.sl-atlas:not([hidden])')
   const plot=root?.querySelector('.ds-plot')
   return {...p,errs:window.leaveErrors.slice(),nodes:root?.querySelectorAll('*').length,total:document.querySelectorAll('*').length,svg:plot?.querySelectorAll('*').length,label:root?.innerText.slice(0,60)}
  })
  if(trace){
   const done=new Promise(r=>cd.once('Tracing.tracingComplete',r));await cd.send('Tracing.end');await done
  }
  let profile=null
  if(hot){
   const {profile:c}=await cd.send('Profiler.stop'),ids=new Map(c.nodes.map(n=>[n.id,n.callFrame])),freq=new Map()
   let stamp=c.startTime
   c.samples.forEach((id,i)=>{stamp+=c.timeDeltas[i];const n=ids.get(id),label=(n.url||'').split('/').pop().split('?')[0]+':'+(n.lineNumber+1)+' '+n.functionName
    if(stamp>=start.Timestamp*1e6&&stamp<(start.Timestamp+.28)*1e6)freq.set(label,1+(freq.get(label)||0))
   })
   profile=[...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,25)
  }
  const deltas=p.frames.slice(1).map((a,i)=>a-p.frames[i]),times={}
  for(const k of ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount','Nodes'])times[k]=round((last[k]-start[k])*(k.endsWith('Duration')?1000:1))
  const out={name,first:p.firstPaint,errs:p.errs,peak:round(Math.max(...deltas)),block:Math.max(0,...p.tasks.map(r=>r[1])),shown:round(p.roots[0]-p.start),nodes:p.nodes,svg:p.svg,total:p.total,label:p.label,times,events:events.filter(x=>x.dur>1900&&x.name!=='RunTask').map(x=>[x.name,round(x.ts/1e3-start.Timestamp*1e3),round(x.dur/1e3),x.args?.beginData?.elementCount||x.args?.data?.functionName||'']).slice(0,90),profile,calls:p.calls.map(([k,t,d,...v])=>[k,round(t-p.start),round(d),...v]),frames:p.frames.map(x=>round(x-p.start))}
  results.push(out)
  fs.writeFileSync(path.join(base,'summary.json'),JSON.stringify({env,rate,results},null,2))
  console.log(tag,name,out.peak,out.block,out.shown,out.nodes,out.svg,JSON.stringify(times))
  assert.ok(out.nodes>15,'Deck did not appear: '+name)
  if(!baseline)assert.ok(out.first?.positioned,'First frame labels missing: '+name+' '+JSON.stringify(out.first))
  if(!baseline)assert.deepEqual(out.errs,[],'Unexpected browser errors while mounting '+name)
  if(!process.argv.includes('--no-capture')){
   const shot=await cd.send('Page.captureScreenshot',{format:'png',fromSurface:true})
   fs.writeFileSync(path.join(base,name+'.png'),Buffer.from(shot.data,'base64'))
  }
 }
 if(process.argv.includes('--stories')){
  const cfg={boot:0,language:'zh',desktopPage:'auto',pilotTour:false,phoneBriefings:false,missionBriefings:true,qvTrigger:'contract'}
  const get=()=>page.evaluate(()=>({id:SLMissionFilm.current?.id||'',hidden:document.querySelector('main.cockpit')?.hidden,ground:!!document.querySelector('.ground-nav:not([hidden])'),atlas:ShipAtlas.visible}))
  const sample=walk('Hangar 02')
  const c=sample.contract={id:'982',title:'Siege of Orison',briefSeq:21,trackedMs:45000,accepted:true,active:true,tracked:true}
  host.send('display-prefs',cfg)
  await set(sample);await wait(320);assert.equal((await get()).id,'','No phone opt-in')
  c.briefSeq=22;c.trackedMs=44999;await set(sample)
  host.send('display-prefs',{...cfg,phoneBriefings:true});await wait(350)
  assert.equal((await get()).id,'','Briefing started below the threshold')
  c.trackedMs=45000;await set(sample);await wait(770)
  const fired=await get()
  assert.equal(fired.id,'orison',JSON.stringify(fired))
  assert.ok(fired.hidden&&fired.ground&&fired.atlas,JSON.stringify(fired))
  const visible=await page.evaluate(()=>{
   const film=SLMissionFilm.current?.root,canvas=film?.querySelector('canvas')
   if(!canvas)return false
   const rect=canvas.getBoundingClientRect(),top=document.elementFromPoint(innerWidth/2,innerHeight/2)
   return rect.width>innerWidth*.8&&rect.height>innerHeight*.8&&film.contains(top)
  })
  assert.ok(visible,'On-foot film is not visible on top of the deck')
  await page.evaluate(()=>SLMissionFilm.clear());await wait(550)
  assert.equal((await get()).id,'','One accepted contract must not repeat')
  const seated=telemetry(flight,'cruise')
  await set(seated);await wait(390)
  const returned=await get();assert.deepEqual(returned,{id:'',hidden:false,ground:false,atlas:false})
  assert.deepEqual(await page.evaluate(()=>window.leaveErrors),[])
  fs.writeFileSync(path.join(base,'story-state.json'),JSON.stringify({fired,visible,returned},null,2))
  console.log('PASS on-foot contract under 45s, exactly 45s, disabled, opt-in, full-screen, deduplication and return to flight')
 }
 if(process.argv.includes('--gestures')){
  const tap=async selector=>{await page.locator(selector+':visible').first().tap();await wait(140)}
  const size=async(width,height,dpr=2)=>{
   await cd.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:true})
   await wait(340)
  }
  const plans=[]
  const inspect=async label=>{
   const shape=await page.evaluate(()=>{
    const atlas=document.querySelector('.sl-atlas:not([hidden])')
    const box=atlas?.querySelector('.ds-plot'),svg=box?.querySelector('svg')
    return {w:innerWidth,h:innerHeight,labels:svg?.querySelectorAll('[data-float-label]').length,
      count:svg?.querySelectorAll('[data-float-label] [transform^=matrix]').length,
      zoom:atlas?.querySelector('.ds-reset')?.textContent,
      turn:svg?.style.transform,full:!!atlas?.hasAttribute('data-map-full'),
      tab:atlas?.querySelector('.ds-tabs button.on')?.dataset.sl,errors:window.leaveErrors.slice()}
   })
   assert.ok(shape.labels&&shape.count,'Missing positioned labels: '+JSON.stringify(shape))
   assert.deepEqual(shape.errors,[],'resize delivered late: '+label)
   plans.push({label,...shape})
   fs.writeFileSync(path.join(base,'gestures.json'),JSON.stringify(plans,null,2))
   return shape
  }
  await set(telemetry(flight,'cruise'));await wait(440);await set(walk('Hangar 02'));await wait(365)
  const first=await inspect('initial')
  await tap('.sl-atlas [data-sl="mapzoom:in"]')
  assert.notEqual((await inspect('zoom')).zoom,first.zoom)
  await tap('.sl-atlas [data-opt="cw"]')
  assert.notEqual((await inspect('rotate')).turn,first.turn)
  await tap('.sl-atlas [data-sl="mapzoom:reset"]')
  assert.equal((await inspect('reset')).zoom,'100%')
  await tap('.sl-atlas [data-expand]')
  assert.ok((await inspect('full')).full)
  await tap('.sl-atlas [data-expand]')
  assert.ok(!(await inspect('normal')).full)
  await tap('.sl-atlas .ds-tabs button:not(.on)')
  assert.notEqual((await inspect('deck')).tab,first.tab)
  for(const [width,height] of [[365,800],[902,800],[800,902],[800,365]]){
   await size(width,height)
   const state=await inspect('resize')
   assert.equal(state.w,width);assert.equal(state.h,height)
  }
  await set(walk('Main Lobby'));await set(walk('Hangar 02'))
  await inspect('transient public area')
  await set(walk('Main Lobby'));await wait(880)
  assert.equal(await page.locator('.sl-atlas:visible').count(),0)
  await tap('.ground-nav .sl-crew-show')
  await inspect('manual')
  await tap('.sl-atlas .sl-back')
  assert.equal(await page.locator('.sl-atlas:visible').count(),0)
  await tap('.ground-nav [data-lens-opt="in"]')
  assert.notEqual(await page.locator('.ground-nav [data-lens-opt=reset]').innerText(),'100%')
  await tap('.ground-nav [data-lens-opt="reset"]')
  assert.equal(await page.locator('.ground-nav [data-lens-opt=reset]').innerText(),'100%')
  const nonMap=walk('Unlisted facility')
  nonMap.location={map:{system:'pyro',body:'Pyro I',place:'Unlisted facility'}}
  await set(nonMap);await wait(330)
  assert.equal(await page.locator('.foot-plan svg:visible').count(),1)
  const single=flight();single.ship={name:'Anvil Arrow',nameEn:'Arrow',nameZh:'箭矢',makerKey:'anvl'}
  await set(single);await set(walk('Hangar 01'));await wait(520)
  assert.equal(await page.locator('.sl-atlas:visible').count(),0)
  assert.equal(await page.locator('.ground-nav:visible').count(),1)
  assert.deepEqual(await page.evaluate(()=>window.leaveErrors),[])
  console.log('PASS controls, zoom/rotate/fullscreen, tab, portrait, unfolded, transient/public, walk map, missing route, fighter')
 }
 await cd.send('Emulation.setCPUThrottlingRate',{rate:1})
 await cd.detach()
}
require('./test-live-display.cjs')
