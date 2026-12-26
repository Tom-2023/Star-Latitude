'use strict'
// Read-only loopback model. No user device, real microphone, LAN advertisements,
// game data or control forwarding. Chrome emulates the reported iOS rectangles.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const out=process.env.SL_QA_CAPTURE=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/continuation/apple-vendors')
fs.mkdirSync(out,{recursive:true})
const {launch}=require('./test-replay-platform.cjs'),{install,issues}=require('./test-idle.cjs')
const rows=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
const src=fs.readFileSync(path.join(__dirname,'qa-android-live.cjs'),'utf8')
const pure=src.match(/function flight\(\)[\s\S]*?(?=\nfunction walk)/)[0]+'\n'+src.match(/const cycle=\[[^\n]+/)[0]+'\n'+src.match(/function telemetry\(pos,frac\)[\s\S]*?(?=\nconst host)/)[0]
const simulate=vm.runInNewContext(pure+'\n(name=>telemetry(cycle.indexOf(name),0.41))',{}, {timeout:400})
const ships=Object.values(rows.reduce((a,x)=>{
 if(!a[x.code]||a[x.code].name.length<x.name.length)a[x.code]={...x,nameEn:x.name,makerKey:x.code,className:x.code.toUpperCase()+'_'+x.name.replace(/\W+/g,'_')}
 return a
},{})).map(s=>s.code==='drak'?{...s,...rows.find(x=>x.name==='Ironclad'),nameEn:'Ironclad',className:'DRAK_Ironclad'}:s)
ships.unshift({code:'default',makerKey:'default',manufacturer:'Independent',name:'Research Vessel',nameZh:'探索舰',nameEn:'Research Vessel',className:'Independent_Test',cargoScu:10,role:'Exploration'})
assert.equal(ships.length,20)
const views=[
 {name:'left',width:956,height:440,angle:90,scale:1.16,sides:[0,62,20,62]},
 {name:'right',width:956,height:440,angle:-90,scale:1.16,sides:[0,62,20,62]},
 ...[764,894,956].map(height=>({name:'portrait'+height,width:440,height,angle:0,scale:1,sides:[62,0,34,0]}))
]
const modes=['time','distance','cruise','combat']
const selected=(name,all)=>process.env[name]?process.env[name].split(','):all
const picked=selected('SL_APPLE_MAKERS',ships.map(s=>s.code))
const languages=selected('SL_APPLE_LANGS',['zh','en'])
const trials=[],errors=[],badges=new Set(),start=Date.now()
const write=(file,data)=>fs.writeFileSync(path.join(out,file),JSON.stringify(data,null,2))
async function connect(browser,language){
 let count=0
 const env=await install(browser,true,{dpr:1,prefs:{language,boot:-1,desktopPage:'auto',phonePage:'auto',phoneBriefings:false,nyxBriefing:false,missionBriefings:false,pilotTour:false},
  onConnect:async(page,go)=>{
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.route(/\.css(?:\?|$)/,async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace(/env\(\s*safe-area-inset-(top|right|bottom|left)(?:\s*,\s*[^)]*)?\)/g,(_,k)=>{
     count++;return 'var(--ios-sim-'+k+',0px)'
    })
    await route.fulfill({response,body})
   })
   await page.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{configurable:true,value:true})
   })
   await go()
  }})
 const {page,host}=env
 assert.ok(count>=4)
 await page.evaluate(()=>{
  // Pair before overriding the mobile UA. Never invoke Apple's home-install flow.
  Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'})
  for(const [key,value] of Object.entries({width:440,height:956}))Object.defineProperty(screen,key,{configurable:true,value})
 })
 host.send('status',{kind:'connected',paired:true})
 return env
}
async function reshape(page,view){
 await page.setViewportSize({width:view.width,height:view.height})
 await page.evaluate(v=>{
  Object.defineProperty(window,'orientation',{configurable:true,value:v.angle})
  Object.defineProperty(visualViewport,'scale',{configurable:true,value:v.scale})
  const el=document.documentElement
  ;['top','right','bottom','left'].forEach((k,i)=>el.style.setProperty('--ios-sim-'+k,v.sides[i]+'px'))
  window.dispatchEvent(new Event('orientationchange'))
  visualViewport.dispatchEvent(new Event('resize'))
  window.dispatchEvent(new Event('resize'))
 },view)
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
function state(mode,ship){
 const m=simulate(mode==='time'||mode==='distance'?'quantum':'cruise')
 m.ship=ship
 if(mode==='combat'){m.context.op='COMBAT';m.flight.masterMode='SCM'}
 if(mode==='time'||mode==='distance'){
  m.quantum.etaSeconds=83.14
  m.quantum.remainingM=168.63471e9
 }
 return m
}

function inspect({view,mode,language,maker,debug}){
 const root=document.documentElement,scope=document.querySelector('#phone-dashboard')
 const one=s=>scope.querySelector(s)
 const r=n=>n.getBoundingClientRect()
 const clip=(a,b)=>[Math.max(a.left,b.left),Math.max(a.top,b.top),Math.min(a.right,b.right),Math.min(a.bottom,b.bottom)]
 const gap=(a,b,eps=1.5)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>eps&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>eps
 const compact=b=>[b.left,b.top,b.right,b.bottom].map(x=>Math.round(10*x)/10)
 const isQt=mode==='time'||mode==='distance'
 const lim=getComputedStyle(document.querySelector('#limits'))
 const offsets=['Top','Right','Bottom','Left'].map(k=>parseFloat(lim['padding'+k]))
 const faults=[],items=[],checks=[],clips=[],slant=[]
 const fail=(kind,id,info='')=>faults.push([kind,id,info])
 const name=e=>e.id||[...e.classList][0]||(e.parentElement?.id||e.parentElement?.classList[0]||'')+'/'+e.localName
 const shown=n=>n&&n.getClientRects().length&&r(n).width>0&&r(n).height>0&&getComputedStyle(n).visibility!=='hidden'
 if(scope.dataset.maker!==maker)fail('manufacturer',scope.dataset.maker)
 if(!root.lang.startsWith(language))fail('language',root.lang)
 if(root.dataset.iphone!=='home'||(root.dataset.island||'')!==(view.angle?view.name:''))fail('rotation',root.dataset.island||'-')
 if(offsets.some((v,i)=>v!==view.sides[i])|| Math.abs(visualViewport.scale-view.scale)>.001||innerWidth!==view.width||innerHeight!==view.height)fail('inset',offsets)
 if(!shown(one(isQt?'#phone-quantum':mode==='combat'?'.battle-data':'#phone-flight')))fail('mode',scope.dataset.phase)
 const cut=view.angle?{left:view.name==='left'?0:innerWidth-62,right:view.name==='left'?62:innerWidth,top:innerHeight/2-66,bottom:innerHeight/2+66}:null
 const inside=b=>b.left>=-1&&b.right<=innerWidth+1&&b.top>=offsets[0]-1&&b.bottom<=innerHeight-offsets[2]+1
 const seen=e=>{
  for(let el=e;el&&el!==scope.parentElement;el=el.parentElement){
   const style=getComputedStyle(el)
   if(style.visibility==='hidden'||style.opacity==='0'||el.hidden)return false
  }
  return true
 }
 // Range rectangles include font ascender/descender padding. Measure actual
 // ink via the loaded face before counting a collision with adjacent labels.
 const measure=document.createElement('canvas').getContext('2d')
 function ink(rect,text,n){
  const style=getComputedStyle(n)
  measure.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
  measure.textBaseline='alphabetic'
  const m=measure.measureText(text)
  const em=m.fontBoundingBoxAscent+m.fontBoundingBoxDescent
  if(!em||!m.actualBoundingBoxAscent)return rect
  const ratio=rect.height/em,base=rect.top+m.fontBoundingBoxAscent*ratio
  const top=base-m.actualBoundingBoxAscent*ratio,bottom=base+m.actualBoundingBoxDescent*ratio
  return {left:rect.left,right:rect.right,top,bottom,width:rect.width,height:bottom-top}
 }
 // A skewed panel can have intersecting axis-aligned bounding boxes while
 // both glyph runs remain separated. Compare the actual sheared text edges
 // at both ends of the shared vertical interval. Never relax rotated text.
 const edge=(item,y)=>{
  let matrix=new DOMMatrix()
  for(let n=item.node;n&&n!==scope.parentElement;n=n.parentElement){
   const t=getComputedStyle(n).transform
   if(t&&t!=='none')matrix=new DOMMatrix(t).multiply(matrix)
  }
  const b=item.raw
  if(Math.abs(matrix.b)>1e-5||matrix.a<=0||matrix.d<=0||!matrix.is2D)return [b.left,b.right]
  const k=matrix.c/matrix.d
  return [b.left+(y-(k>=0?b.top:b.bottom))*k,b.right+(y-(k>=0?b.bottom:b.top))*k]
 }
 const split=(a,b,y)=>{const [l,r]=edge(a,y),[x,u]=edge(b,y);return Math.max(x-r,l-u)}
 const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT)
 let text
 while(text=walker.nextNode()){
  const s=text.textContent.trim(),n=text.parentElement
  if(!s||!seen(n)||n.closest('svg,script,style,canvas,[aria-hidden=true],.time-sep'))continue
  const range=document.createRange();range.selectNodeContents(text)
  for(const raw of range.getClientRects()){
   const rect=ink(raw,s,n)
   if(rect.width<1||rect.height<1)continue
   let box=rect,cropped=false,overflow=false
   for(let el=n;el&&el!==scope;el=el.parentElement){
    const style=getComputedStyle(el)
    if(style.display==='inline'||style.display==='contents')continue
    if(style.overflowX==='visible'&&style.overflowY==='visible')continue
    const bounds=r(el)
    const [x,y,u,v]=clip(box,bounds)
    if(style.overflowX!=='visible'&&rect.width-(u-x)>2.1)cropped=true
    if(style.overflowY!=='visible'&&rect.height-(v-y)>4)overflow=true
    if(style.overflowX!=='visible')box={left:x,right:u,top:box.top,bottom:box.bottom}
    if(style.overflowY!=='visible')box={left:box.left,right:box.right,top:y,bottom:v}
   }
   if(box.left>=box.right||box.top>=box.bottom)continue
   const id=name(n)+':'+s.slice(0,15)
   const item={id,box,node:n,raw}
   if(cropped||overflow)clips.push([id,compact(rect),compact(box)])
   if(!inside(box))fail('outside',id,compact(box))
   if(cut&&gap(box,cut,0))fail('island',id,compact(box))
   for(const prior of items){
    if(prior.node===n||!gap(box,prior.box,2.4))continue
    const overlap=clip(box,prior.box)
    const width=overlap[2]-overlap[0],height=overlap[3]-overlap[1]
    if(height<4||width<3)continue
    const free=Math.min(split(item,prior,overlap[1]),split(item,prior,overlap[3]))
    if(free>=0){slant.push([prior.id,id,+free.toFixed(2)]);continue}
    fail('text',prior.id+' '+id,[compact(prior.box),compact(box)])
   }
   items.push(item)
  }
 }
 const atc=one('.port-actions [data-key=atc]'),atcLabel=shown(atc)?atc.innerText.trim().replace(/\s+/g,' '):null
 if(atcLabel&&(language==='en'?atcLabel!=='ATC':atcLabel!==(view.angle?'申请起降 ATC':'申请起降')))fail('atc',atcLabel)
 const nav=one('.switch-nav [data-view="nav"]'),navLabel=shown(nav)?nav.innerText.trim().replace(/\s+/g,' '):null
 if(shown(nav)&&(!navLabel||!(language==='en'?/NAV/i:/导航/).test(navLabel)))fail('visible-nav-label',mode,[navLabel,nav.outerHTML.slice(0,260)])
 const arrow=one('.flight-status svg.sl-control-arrow')
 if(!arrow||!shown(arrow)||!arrow.querySelector('path,polyline,line')||/[\u2190-\u21ff\u27a1\ufe0f]/u.test(arrow.parentElement.textContent))fail('arrow','flight-control')
 else{
  const a=r(arrow),p=r(arrow.closest('button')||arrow.parentElement)
  if(a.width<5||a.height<5||!inside(a)||a.right>p.right+1||a.bottom>p.bottom+1)fail('arrow-size','control',compact(a))
 }
 const watch=(filter,optional=false)=>{
  const n=[...scope.querySelectorAll(filter)].find(shown);if(!n){if(!optional)fail('missing',filter);return}
  const b=r(n)
  if(!inside(b))fail('outer',filter,compact(b))
  for(const prior of checks)if(gap(b,prior.box))fail('collision',prior.id+' + '+filter,[compact(prior.box),compact(b)])
  checks.push({box:b,id:filter})
 }
 const route=one('#phone-orbits canvas.sl-space-camera')
 const deckButtons=[...scope.querySelectorAll('.sl-cabin')].filter(shown)
 if(deckButtons.length!==1)fail('visible-deck-count',String(deckButtons.length))
 const value=one('#phone-qvalue').textContent,unit=one('#phone-qunit').textContent
 if(isQt){
  for(const s of ['#phone-qtitle','#phone-qenglish','#phone-qvalue','#phone-qunit','#phone-qsecondary','#phone-qswitch','#phone-progress','canvas.sl-space-camera','.sl-cabin'])watch(s,s==='#phone-qenglish'&&language==='en')
  if(!value||(mode==='distance'?!/GM/i.test(unit):!/[:：]/.test(value)))fail('quantum',value,unit)
  const canvas=route
  if(!canvas||canvas.dataset.track!=='leg')fail('route',canvas?.dataset.track)
  if(view.angle){
   const qt=r(one('#phone-quantum')),head=r(one('#phone-qtitle')),buttons=r(one('#phone-qswitch'))
   if(qt.left>=62||qt.right<=innerWidth-62)fail('qt-inset','full panel shrank')
   if(view.name==='left'&&head.left<62-.5||view.name==='right'&&buttons.right>innerWidth-62+.5)fail('qt-inset','text')
  }
 }else if(mode==='combat'){
  for(const s of ['.gauge-velocity','.gauge-height','.gauge-heading','.battle-ammo'])watch(s)
 }else{
  for(const s of ['#phone-speed','#phone-altitude','#phone-bearing'])watch(s)
 }
 return {maker,language,mode,view:view.name,phase:scope.dataset.phase,arrow:!!arrow,glyphs:items.length,
  nav:navLabel,atc:atcLabel,...(slant.length?{slant}:{}),island:root.dataset.island||'',viewportScale:visualViewport.scale,offsets,deckButton:deckButtons.length,
  ...(isQt?{progress:one('#phone-observed')?.innerText,route:route?.dataset.track,qt:compact(r(one('#phone-quantum'))),focus:compact(r(one('#phone-qtitle'))),units:compact(r(one('#phone-qunit')))}:{}),
  ...(isQt?{value,unit}:{}),...(debug?{offsets,checks:checks.map(c=>[c.id,compact(c.box)]),glyphsList:items.map(i=>[i.id,compact(i.box)])}:{}),
  ...(clips.length?{clips}:{}),faults}
}

async function run(browser,language){
 const env=await connect(browser,language)
 const {page,host}=env
 let active,seq=0,now=await page.evaluate(()=>Date.now())
 const pump=()=>active&&host.frame({...active,bootAt:now-40000,frameSeq:String(++seq),timestamp:now+seq*80})
 const timer=setInterval(pump,80)
 try{
  for(const ship of ships.filter(s=>picked.includes(s.code))){
   const maker=ship.code
   for(const mode of modes){
    active=state(mode,ship);pump()
    const qt=mode==='time'||mode==='distance'
    await page.waitForFunction(({maker,mode,qt})=>{
     const scope=document.querySelector('#phone-dashboard')
     const node=scope.querySelector(qt?'#phone-quantum':mode==='combat'?'.battle-data':'#phone-flight')
     return scope.dataset.maker===maker&&node?.getClientRects().length>0
    },{maker,mode,qt},{timeout:2500,polling:25}).catch(async e=>{
      const status=await page.evaluate(()=>[document.querySelector('#phone-dashboard')?.dataset?.maker,document.querySelector('#phone-dashboard')?.dataset?.phase])
      throw Error([maker,language,mode,status.join(' '),e.message.slice(0,110)].join(' '))
    })
    if(qt){
     const current=await page.locator('#phone-qunit').textContent()
     if((mode==='distance')!==/GM/i.test(current)){
      await page.locator('#phone-qswitch').tap({timeout:1400})
      await page.waitForFunction(expectGM=>/GM/i.test(document.querySelector('#phone-qunit').textContent)===expectGM,mode==='distance',{timeout:900})
     }
    }
    for(const view of views){
     await reshape(page,view)
     const data={view,language,maker,mode,debug:!!process.env.SL_APPLE_DEBUG}
     let audit=await page.evaluate(inspect,data)
     if(audit.faults.length){
      await page.waitForTimeout(155)
      const later=await page.evaluate(inspect,data)
      if(!later.faults.length)later.transient=audit.faults
      audit=later
     }
     const id=[maker,language,mode,view.name].join('-')
     const signature=JSON.stringify(audit.faults.map(x=>x.slice(0,2)))
     const flagged=audit.faults.length&&!badges.has(signature)&&badges.size<20
     if(flagged)badges.add(signature)
     if(flagged||maker==='mrai'&&mode==='cruise'&&view.angle||maker==='drak'&&['left','right','portrait764'].includes(view.name)||maker==='default'&&mode==='cruise'&&view.name==='left'||maker==='orig'&&mode==='distance'&&view.name==='portrait956'||maker==='rsi'&&mode==='time'&&view.name==='portrait894'){
      await page.screenshot({path:path.join(out,id+'.png'),scale:'css'})
      audit.frame=id+'.png'
     }
     trials.push(audit)
    }
   }
   write('progress-'+language+'.json',trials.filter(x=>x.language===language))
   console.log(language,maker,trials.length,new Set(trials.flatMap(it=>it.faults.map(x=>x[0]))).size)
  }
 }finally{clearInterval(timer);await env.stop()}
}
;(async()=>{
 const browser=await launch()
 try{
  for(let i=0;i<languages.length;i+=2){
   const status=await Promise.allSettled(languages.slice(i,i+2).map(l=>run(browser,l)))
   for(const r of status)if(r.status==='rejected')errors.push(r.reason.stack.slice(0,400))
  }
 }finally{
  await browser.close()
  const expected=picked.length*modes.length*languages.length*views.length
  const broken=trials.filter(x=>x.faults.length),transient=trials.filter(x=>x.transient),clip=trials.filter(x=>x.clips)
  const report={engine:'Chromium headless, iPhone WebApp UA assigned only after approval; safe-area env replaced in ephemeral CSS responses; no hardware.',views,
   expected,checked:trials.length,failed:broken.length,transient:transient.length,clipped:clip.length,elapsed:Date.now()-start,
   input:ships.filter(s=>picked.includes(s.code)).map(s=>({id:s.code,name:s.name})),modes,languages,errors,issues,
   counts:Object.fromEntries([...new Set(broken.flatMap(x=>x.faults.map(f=>f[0])))].map(key=>[key,broken.filter(x=>x.faults.some(f=>f[0]===key)).length])),
   arrows:trials.filter(t=>t.arrow).length}
  write('summary.json',report);write('matrix.json',trials)
  console.log(JSON.stringify({...report,views:undefined,input:undefined,issues:issues.slice(0,2)}))
  if(errors.length||trials.length!==expected||issues.length||broken.length)process.exitCode=1
 }
})().catch(e=>{console.error(e);process.exitCode=1})
