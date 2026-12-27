'use strict'
// node tools/test-panel-display-tune.cjs [--capture]
// Real renderer + loopback MobileHost (phone and remote desktop). The local
// index.html consumes synthetic IPC callbacks. No game, real receivers or audio.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const r=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer'),v=path.join(r,'v5')
const {chromium}=require(path.resolve(__dirname,'../star-big-title-0.3.0/node_modules/playwright-core'))
const {MobileHost}=require(path.resolve(r,'../mobile-host.cjs'))
const out=process.argv.includes('--capture')?path.resolve(__dirname,'../out/qa1226/continuation/remember-1227/display-tune/regression'):null
if(out)fs.mkdirSync(out,{recursive:true})
const write=(name,record)=>{if(out)fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(record,null,1))}
function model(){
 const ship={name:'Aegis Idris-P',nameEn:'Idris-P',nameZh:'伊德里斯-P',makerKey:'aegs',className:'AEGS_Idris_P',manufacturer:'Aegis Dynamics'}
 return {source:'live',flags:{hasVehicle:true,landed:false,onFoot:false},ship,
 flight:{speedMps:224,altitude:1100,radarAltitude:980,masterMode:'NAV',heading:247,ifcs:{coupled:true,gSafe:true}},
 context:{kind:'SHIP',role:'GUNNER',motion:'SEATED',game:'IN_GAME',op:'TURRET',landedKnown:true,menuOpen:false,turret:true,seatName:'Front Manned Turret',lights:false,vtol:'RETRACTED',gear:'RETRACTED',door:'CLOSED',doorLock:'UNLOCKED',power:{main:true,engine:true,shield:true,weapon:true},armistice:false,lamps:{misl:'NOMINAL'}},
 resources:{h2:76,qf:54},defense:{hull:86,shield:73,faces:[70,74,82,81]},quantum:{state:'TRAVELING',dest:'Seraphim Station',etaSeconds:42,remainingM:2500000},location:{map:{system:'stanton',body:'Crusader',place:'Orison',city:'Orison',zh:'奥里森',destName:'Seraphim Station',destination:'Seraphim Station',destZh:'炽天使空间站'}},
 contract:{id:'101',title:'需要战术打击群',giver:'InterSec Defense Solutions',objective:'前往 QV 提取站支援宁静号',completed:1,total:6},
 weapons:{available:true,preset:'Primary',list:[0,1].map(()=>({name:'UNNAMED WEAPON',preset:true,powered:true,ready:true})),
 staggeredFire:true,lightAmplification:false,gimbalsLocked:true,useLagPips:true,useSinglePips:true,precisionLines:true,useFadingPips:false,magnifiedUi:false,fallbackConvergenceDistance:true,countermeasures:[{type:'DECOY',amount:32},{type:'NOISE',amount:6}]},telemetry:{serverFps:24,ping:42},
 control:{locked:false,keys:['fcstagger','fclight','fcgimbal'],token:'synthetic-local'}}
}
const report={errors:[],requests:0,checks:[],screens:[]}
async function run(browser,unit){
 const local=unit==='local',target=unit==='phone'?'phone':'desktop'
 const zero={text:0,back:0,tint:0}
 const tuneBase=()=>({phone:{text:78,back:-32,tint:-56},desktop:{text:91,back:33,tint:74},home:{text:12,back:27,tint:-77}})
 const prefs={boot:0,greeting:{mode:'off'},language:'zh',pixelShift:false,phoneSound:false,audioEnabled:false,theme:'glass',glassTone:'mist',phoneBriefings:true,qvTrigger:'contract',displayTune:tuneBase()}
 const host=local?null:new MobileHost({permitted:()=>true,press:()=>{report.requests++;throw Error('No host action allowed')},state:()=>({unit,demo:false,steady:true,kind:'connected',displayPrefs:prefs})})
 const page=await browser.newPage({viewport:{width:unit==='phone'?820:1440,height:unit==='phone'?360:810},isMobile:!local,hasTouch:!local,locale:'zh-CN',userAgent:local?undefined:'Mozilla/5.0 (iPad; CPU OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1',reducedMotion:'reduce'})
 page.setDefaultTimeout(5200)
 page.on('pageerror',e=>{report.errors.push(String(e.stack||e.message).slice(0,450));console.error((e.stack||e.message).slice(0,450))})
 page.on('console',msg=>{if(msg.type()==='error')report.errors.push((msg.location().url||'').split('/').at(-1).split('?')[0]+':'+msg.location().lineNumber+' '+msg.text().split('?')[0].slice(0,180))})
 let timer
 const m=model()
 let seq=0
 const send=()=>{const frame={...m,frameSeq:String(++seq),timestamp:Date.now()};if(!host)return page.evaluate(x=>window.tuneIn.onTelemetry(x),frame);host.frame(frame)}
 const wait=t=>page.waitForTimeout(t)
 const prefsSet=async p=>{Object.assign(prefs,p);if(local)await page.evaluate(x=>window.tunePrefs.forEach(fn=>fn(x)),prefs);else host.send('display-prefs',prefs);await wait(170)}
 const shot=async label=>{if(!out)return;const file=unit+'-'+label+'.png';await page.screenshot({path:path.join(out,file),animations:'disabled'});report.screens.push(file)}
 const tap=async sel=>local?page.locator(sel).first().click():page.locator(sel).first().tap()
 try{
  await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('blocked at '+(e.sourceFile||'').split('/').pop().split('?')[0]+' '+e.lineNumber+':'+e.columnNumber+' '+e.violatedDirective)))
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{get:()=>false}))
  await page.route('**/*',async route=>{
   const uri=new URL(route.request().url())
   if(uri.hostname!=='127.0.0.1'||uri.protocol!=='http:')return route.abort()
   if(!local)return route.continue()
   const asset=path.resolve(r,'.'+decodeURIComponent(uri.pathname))
   if(!asset.startsWith(r+path.sep)||!fs.existsSync(asset)||!fs.statSync(asset).isFile())return route.fulfill({status:404,body:''})
   return route.fulfill({path:asset})
  })
  if(local){
   await page.addInitScript(()=>{
     window.tuneIn={};window.tunePrefs=[]
     window.displaySettings={listen:cb=>window.tunePrefs.push(cb)}
     window.monitor={onHardware(){},report(){},onControl(cb){tuneIn.control=cb},onTelemetry(cb){tuneIn.onTelemetry=cb},onTelemetryStatus(cb){tuneIn.status=cb}}
   })
   await page.goto('http://127.0.0.1/index.html')
   await page.waitForFunction(()=>window.tuneIn?.onTelemetry)
   await page.evaluate(x=>{tuneIn.control({visible:true,steady:true,displayPrefs:x});tuneIn.status({kind:'connected'})},prefs)
  }else{
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   await page.goto(host.invite().url)
   await tap(unit==='phone'?'#sl-as-phone':'#sl-as-panel')
   await tap('#sl-role-connect')
   await page.waitForSelector('#link.ready',{state:'attached'})
  }
  timer=setInterval(()=>Promise.resolve(send()).catch(()=>{}),100)
  await page.waitForSelector('.sl-fire:not([hidden])')
  await page.evaluate(()=>document.fonts.ready)
  await wait(680)
  await scenes({page,unit,m,send,wait,shot,tap,prefsSet,target,tuneBase,zero})
  await axes({page,unit,target})
 }catch(e){await shot('failed');console.error(JSON.stringify(report.errors.slice(0,4)));throw e}
 finally{clearInterval(timer);await page.close();host?.stop()}
}

async function scenes({page,unit,m,send,wait,shot,tap,prefsSet,target,tuneBase,zero}){
 const checks={}
 const set=async value=>prefsSet({displayTune:{...tuneBase(),[target]:value}})
 const raw=async sel=>page.evaluate(sel=>{
  const sample=document.querySelector(sel),html=document.documentElement,cs=getComputedStyle(sample)
  const vars=['--ink','--soft','--label','--base','--shade','--hue','--danger','--accent','--amber','--g-soft','--g-base','--idle-muted','--idle-ink','--sl-tune-edge','--sl-tune-copy','--sl-tune-tone']
  const geometry=[...sample.querySelectorAll('button,input,[role=button]')].filter(e=>e.offsetWidth>0).map(e=>[e.className,...['x','y','width','height'].map(k=>e.getBoundingClientRect()[k])])
  const texts=[...sample.querySelectorAll('small,span,label,button,.sg-where,footer')].filter(e=>e.offsetWidth&&e.textContent.trim()).map(e=>[e.tagName+'.'+e.className,getComputedStyle(e).color,getComputedStyle(e).textShadow])
  return {page:[window.latitudeUnit,html.dataset.slText,html.dataset.slBack],maker:sample.dataset.maker,vars:Object.fromEntries(vars.map(k=>[k,cs.getPropertyValue(k).trim()])),texts,geometry}
 },sel)
 const eq=(a,b,id)=>{assert.deepEqual(a,b,id+' '+JSON.stringify(a).slice(0,200));report.checks.push(unit+' '+id)}
 const initial=await raw('.sl-fire')
  eq(initial.vars['--sl-tune-copy'],target==='phone'?'63.96%':'74.62%','first preferences selected by device role')
  eq(initial.vars['--sl-tune-tone'],target==='phone'?'#185eac':'#af571c','first connection temperature')
 const inspect=async (id,sel,light=false,take=true)=>{
   await page.waitForSelector(sel)
   if(['light','ground','mist','graphite'].includes(id)){
    const live=await raw(sel)
    eq(live.vars['--sl-tune-edge'],light?'#030d16':'#fff',id+' adapts while tuned')
   }
   await set(zero);await wait(260)
   const a=await raw(sel)
   if(take)await shot(id+'-base')
   checks[id]={original:a}
   for(const tag of ['--sl-tune-copy','--sl-tune-tone'])eq(a.vars[tag],'',id+' zero '+tag)
   await set({text:100,back:light?27:-27,tint:light?65:-65});await wait(210)
   const b=await raw(sel)
   checks[id].tuned=b
   if(take)await shot(id+'-tuned')
   eq(b.vars['--sl-tune-edge'],light?'#030d16':'#fff',id+' mode')
   for(const k of ['--danger','--amber','--accent'])eq(b.vars[k],a.vars[k],id+' untouched '+k)
   eq(a.geometry,b.geometry,id+' control bounds')
   // White glass retains its approved glyph color. The contrast control
   // strengthens the blue halo immediately behind that text instead.
   const glass=['mist','graphite'].includes(id)
   if(glass){
    eq(a.texts.every(e=>e[1]==='rgb(255, 255, 255)'),true,id+' idle white')
    eq(b.texts.every(e=>e[1]==='rgb(255, 255, 255)'),true,id+' idle tuned white')
    eq(a.texts.length,b.texts.length,id+' all glass labels remain')
   }
   const amount=a.texts.filter((e,i)=>glass?e[2]!==b.texts[i]?.[2]:e[1]!==b.texts[i]?.[1]).length
   checks[id].copy=amount
   console.log(unit,id,'labels '+amount+'/'+a.texts.length)
   eq(amount>0,true,id+' body copy')
   await set(zero);await wait(260)
   const reset=await raw(sel)
   eq(a.vars,reset.vars,id+' reset palette')
   eq(glass?a.texts:a.texts.map(e=>e.slice(0,2)),glass?reset.texts:reset.texts.map(e=>e.slice(0,2)),id+' reset text')
   if(id==='gunner')await shot(id+'-reset')
   await set({text:72,back:-10,tint:-30})
 }
 try{
  m.quantum={state:'IDLE'};m.defense={hull:86,shield:50,faces:[92,54,16,38]};await send();await wait(1100)
  await inspect('gunner','.sl-fire:not([hidden])')
  await tap('.fc-brief');await wait(420)
  await inspect('brief','.fc-job:not([hidden])')
  await tap('.fc-job header button');await wait(260)
  m.context={...m.context,role:'PILOT',op:'FLIGHT',seatName:'Pilot',turret:false};await send();await wait(780)
  await inspect('pilot','.cockpit:not([hidden]) .instrument')
  m.quantum={state:'TRAVELING',dest:'Seraphim Station',etaSeconds:42,remainingM:2500000,travelProgress:.758};await send();await wait(780)
  await inspect('quantum','#phone-quantum:not([hidden])')
  m.quantum={state:'IDLE'}
  m.ship={name:'Crusader C2 Hercules',className:'CRUS_Starlifter_C2',nameZh:'C2 大力神',makerKey:'crus'};await send();await wait(690)
  await inspect('light','.cockpit:not([hidden]) .instrument',true)
  const u=require(path.join(v,'flight-roster.js')).find(x=>x.id==='ursa')
  m.ship={name:u.name,nameEn:u.name,nameZh:u.zh,className:u.classes[0],makerKey:u.code,type:'GROUND-CLASS'};m.context.kind='GROUND';m.flags.landed=true;m.flight.speedMps=13.5;await send();await wait(1100)
  await inspect('ground','.sg-ground:not([hidden]) .sg-safe')
  m.ship=null;m.context={game:'IN_MENU',motion:'INACTIVE',role:'NONE'};m.flags={hasVehicle:false,onFoot:false};await send();await wait(1080)
  await inspect('mist','.departure[data-idle=glass][data-glass=mist]',true)
  await prefsSet({glassTone:'graphite'});await wait(2060)
  await inspect('graphite','.departure[data-idle=glass][data-glass=graphite]')
 }finally{write('swatches-'+unit,checks)}
}

async function axes({page,unit,target}){
 const list=[...new Set(require(path.join(v,'flight-roster.js')).map(r=>r.code))]
 const checks=[]
 const fail=(x,m)=>{if(!x)throw Error(unit+' '+m)}
 const result=await page.evaluate(({list,target})=>{
  const charts=[]
  for(const code of [...list,'default']){
    for(const root of ['cockpit','sl-fire brand-surface','sl-crew-console brand-surface','sg-ground brand-surface']){
      charts.push({code,root,lit:code==='crus'})
    }
  }
  charts.push({code:'misc',root:'cockpit',mx:'true',lit:false},{code:null,root:'ground-nav brand-surface',light:'night',lit:false},{code:null,root:'ground-nav brand-surface',light:'day',lit:true},{code:'crus',root:'ground-nav brand-surface',light:'night',lit:false},{code:'aegs',root:'ground-nav brand-surface',light:'day',lit:true})
  const sand=document.createElement('aside')
  sand.hidden=true
  const ctx=document.createElement('canvas').getContext('2d')
  const rgb=x=>{ctx.fillStyle='magenta';ctx.fillStyle=x;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data.slice(0,3)]}
  for(const f of charts){
   const el=document.createElement('section')
   el.className=f.root;if(f.code)el.dataset.maker=f.code
   if(f.mx)el.dataset.mx=f.mx
   if(f.light)el.dataset.light=f.light
   const inside=f.root.startsWith('sg-ground')
   let src=el
   if(inside){
     el.style.setProperty('--g-base','var(--base)');el.style.setProperty('--g-soft','var(--label)')
     el.style.setProperty('--g-text','var(--ink)')
     src=document.createElement('div');src.className='sg-safe';el.append(src)
   }
   const vars=inside?['--g-base','--g-soft','--g-text']:['--base','--soft','--ink']
   const chips=[...vars,'--amber','--danger','--accent'].map(v=>{let q=document.createElement('i');q.style.color='var('+v+')';src.append(q);return q})
   f.get=()=>chips.map(c=>rgb(getComputedStyle(c).color))
   sand.append(el)
  }
  const exclude=['ship-boot','flight-notice brand-surface','seat-transfer brand-surface','sl-ct-movie','ship-pv','sl-warning','sl-tour','sl-emergency','sl-link-brand','sl-role-connect'].map(cls=>{
   const el=document.createElement('div');el.className=cls;el.dataset.maker='aegs';sand.append(el);return el})
  document.body.append(sand)
  const snapshot=tune=>{
   window.StarDisplay.apply({...window.latitudePrefs,displayTune:tune})
   const root=document.documentElement
   return {swatches:charts.map(c=>c.get()),root:[root.dataset.slText||'',root.dataset.slBack||'',[...root.style].filter(k=>k.startsWith('--sl-tune-')).map(k=>[k,root.style.getPropertyValue(k)])],
   excluded:exclude.map(z=>[getComputedStyle(z).color,getComputedStyle(z).backgroundColor,getComputedStyle(z).filter])}
  }
  const single=opts=>snapshot({[target]:opts})
  const full={text:100,back:40,tint:100}
  const data={base:single({}),text:single({text:100}),bright:single({back:40}),dim:single({back:-40}),warm:single({tint:100}),cool:single({tint:-100}),max:single(full),bound:single({text:900,back:900,tint:900}),bad:single({text:'100',back:3.5,tint:{foo:true}}),other:snapshot({home:full,[target==='phone'?'desktop':'phone']:full}),reset:snapshot(null)}
  sand.remove()
  return {list,charts:charts.map(({get,...x})=>x),data}
 },{list,target})
 write('axes-'+unit,result)
 const {data,charts}=result
 assert.equal(list.length,19)
 for(const k of ['bad','other','reset'])assert.deepEqual(data[k],data.base,unit+' invalid/other/reset '+k)
 assert.deepEqual(data.bound,data.max,unit+' clamp')
 for(const k in data)assert.deepEqual(data[k].excluded,data.base.excluded,unit+' changed excluded '+k)
 const luminance=rgb=>rgb.reduce((v,n,j)=>v+[.2126,.7152,.0722][j]*(n<10.314?n/3294.6:Math.pow((n/255+.055)/1.055,2.4)),0)
 const contrast=(i,j)=>(Math.max(i,j)+.05)/(Math.min(i,j)+.05)
 const score=v=>contrast(luminance(v[0]),luminance(v[1]))
 for(const [idx,f] of charts.entries()){
  const tag=f.root+' '+f.code+' '+(f.mx||f.light||''),at=k=>data[k].swatches[idx]
  const base=at('base'),txt=at('text'),warm=at('warm'),cool=at('cool')
  for(const k in data)assert.deepEqual(at(k).slice(3),base.slice(3),tag+' status '+k)
  assert.deepEqual(txt[0],base[0],tag+' text touched backdrop')
  for(const k of ['bright','dim','warm','cool'])assert.deepEqual(at(k).slice(1),base.slice(1),tag+' backdrop touched text')
  fail(score(txt)>score(base),tag+' low contrast old '+score(base)+' new '+score(txt))
  fail(luminance(at('bright')[0])>luminance(base[0])&&luminance(base[0])>luminance(at('dim')[0]),tag+' backdrop polarity')
  fail(warm[0][0]>cool[0][0]&&warm[0][2]<cool[0][2],tag+' temp polarity')
  checks.push([tag,score(base),score(txt),score(at('max'))])
 }
 write('ratios-'+unit,checks)
 for(const c of checks)report.checks.push(unit+' '+c[0]+' axes verified')
 console.log(unit,checks.length,'styles; min of high contrast',Math.min(...checks.map(t=>t[2])).toFixed(2))
}

;(async()=>{
 const exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',chromium.executablePath()].find(x=>x&&fs.existsSync(x))
 assert.ok(exe,'Set CHROME_PATH to an installed Chromium browser.')
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-gpu']})
 try{for(const unit of ['phone','desktop','local'])await run(browser,unit)}
 finally{await browser.close();write('summary',report)}
 assert.equal(report.requests,0,'unexpected control invocation')
 assert.deepEqual(report.errors,[])
 console.log(JSON.stringify({checks:report.checks.length,errors:report.errors.length,actions:report.requests,images:report.screens.length}))
})().catch(e=>{console.error(e.stack);process.exitCode=1})
