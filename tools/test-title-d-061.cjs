'use strict'
// Run the real settings and overlay pages with a private fixture. No game or microphone.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {duty}=require('./test-replay-ui.cjs')
const dir=path.resolve(__dirname,'../star-big-title-0.3.0/src')
const {preferences}=require(path.join(dir,'preferences.cjs'))
const {settings}=require(path.join(dir,'latitude.cjs'))
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa053/title-d061')
process.env.SL_QA_CAPTURE=out
const {run}=require('./test-title-choices-060.cjs')
fs.mkdirSync(out,{recursive:true})
const style='engineering',base={titleWidth:83,titleX:98,titleY:54,detailScale:100}
const reference={title:'SERAPHIM STATION',subtitle:'炽天使空间站',time:'17:42',timeBasis:'reference'}
function profile(legacy,lang='zh'){
 const at=fs.mkdtempSync(path.join(out,'prefs-'))
 if(legacy){
  fs.writeFileSync(path.join(at,'settings.json'),JSON.stringify({titleStyle:style,...legacy}))
  fs.writeFileSync(path.join(at,'latitude.json'),JSON.stringify({first:1,custom:{engineering:legacy},sides:{engineering:'left'}}))
 }
 let prefs,suite
 const reload=()=>{prefs=preferences(at,lang);suite=settings(at,lang,prefs)}
 reload()
 const read=()=>({...suite.read(),...prefs.value})
 const change=(k,v)=>{assert.ok(suite.change(k,v),k+':'+v);return read()}
 return {read,change,reload,reject:(k,v)=>assert.equal(suite.change(k,v),false)}
}
function saved(){
 const fresh=profile()
 fresh.change('titleStyle',style)
 assert.equal(fresh.read().titleWidth,83)
 fresh.change('titleWidth',300)
 fresh.reload()
 assert.equal(fresh.read().titleWidth,300)
 assert.equal(fresh.read().custom.includes(style),false)
 fresh.change('titleWidth','previous')
 assert.equal(fresh.read().titleWidth,83)
 for(const width of [20,83,98]){
  const old={...base,titleX:13,titleY:79,titleWidth:width,detailScale:120}
  const a=profile(old)
  const check=l=>{for(const [k,v]of Object.entries(l))assert.equal(a.read()[k],v,k)}
  check(old)
  a.change('titleWidth',300)
  check({...old,titleWidth:300})
  a.reject('titleWidth',301);a.reject('titleWidth',99.5)
  for(const name of ['original','cinematic','military']){
   a.change('titleStyle',name);a.reject('titleWidth',99)
   a.reject('layout',{...old,titleWidth:300})
   a.change('titleWidth',90);a.reload();assert.equal(a.read().titleWidth,90)
  }
  a.change('titleStyle',style);a.reload()
  check({...old,titleWidth:300})
  a.change('layout',{...old,titleX:89,titleY:27,titleWidth:300})
  a.change('titleWidth',211);a.reload();a.change('titleWidth','previous')
  check({...old,titleX:89,titleY:27})
  a.change('titleWidth',300);a.change('titleWidth',83);a.reload()
  check({...old,titleX:89,titleY:27,titleWidth:83})
 }
}
async function onlyLocal(page,bundle){
 await page.route('**/*',r=>{
  const url=r.request().url()
  if(url.endsWith('/settings/bundle.js'))return r.fulfill({contentType:'text/javascript',body:bundle})
  return /^(file:|blob:|data:)/.test(url)?r.continue():r.abort()
 })
}
function inspect(box){
 const bilingual=box.dataset.bilingual==='true'
 const hit=el=>{const {x,y,width:w,height:h}=el.getBoundingClientRect();return {x,y,w,h,text:el.textContent}}
 const title=hit(box.querySelector(bilingual?'.location-sub':'.location-main'))
 const caption=hit(box.querySelector('.clock-caption')),digits=hit(box.querySelector('.clock-digits'))
 const rects=[title,caption,digits]
 if(bilingual)rects.push(hit(box.querySelector('.location-main')),hit(box.querySelector('.clock-gloss')))
 const boundary=hit(box.parentElement)
 if(box.id==='titles')Object.assign(boundary,{x:0,y:0,w:innerWidth,h:innerHeight})
 const failures=[]
 for(const [i,r]of rects.entries()){
  if(r.w<=0||r.h<=0||r.x<boundary.x-1||r.x+r.w>boundary.x+boundary.w+1||r.y<boundary.y-1||r.y+r.h>boundary.y+boundary.h+1)failures.push('viewport: '+i)
  for(const [j,q]of rects.entries())if(j<i&&Math.min(q.x+q.w,r.x+r.w)-Math.max(q.x,r.x)>1&&Math.min(q.y+q.h,r.y+r.h)-Math.max(q.y,r.y)>1)failures.push('overlap: '+i+','+j)
 }
 const el=box.querySelector(bilingual?'.location-sub':'.location-main')
 const font=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d')
 ctx.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily
 const ink=ctx.measureText((el.dataset.prefix||'')+el.textContent)
 return {boundary,box:hit(box),rects,failures,ink:ink.actualBoundingBoxAscent+ink.actualBoundingBoxDescent,ratio:title.w/boundary.w,duplicate:box.querySelectorAll('.clock-digits').length!==1||box.parentElement.querySelectorAll('.location-group').length!==1}
}
async function overlay(browser,errors,rows){
 const p=await browser.newPage({viewport:{width:1244,height:694},reducedMotion:'reduce'})
 await onlyLocal(p)
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{window.titles={silent:true,onVolume(){},onAppearance:f=>window.setFace=f,onClear(){},onPreview(){},onZoomTime(){},ready(){},listen:f=>window.show=f}})
 await p.goto(pathToFileURL(path.join(dir,'overlay.html')).href)
 await p.evaluate(()=>{document.body.style.background='radial-gradient(ellipse at 82% 45%, #16394c, #091928 55%, #07131f)'})
 for(const [w,h] of [[1244,694],[1920,1080],[3840,2160],[2560,1080],[854,480],[430,932],[360,220]]){
  await p.setViewportSize({width:w,height:h})
  for(const [tag,mode,card]of [
   ['reference','both',reference],['zh','zh',{...reference,title:'炽天使空间站',subtitle:''}],
   ['en','en',{...reference,subtitle:''}],['short','zh',{...reference,title:'地球',subtitle:''}],
   ['long','both',{...reference,title:'HURSTON LAGRANGE POINT 4 • MELON FIELDS STATION',subtitle:'赫斯顿第四拉格朗日点瓜田空间站'}],
   ['gate','both',{...reference,gateStep:'system',nextCard:{...reference,gateStep:'station',title:'STANTON / NYX GATEWAY',subtitle:'斯坦顿至尼克斯跃迁点'}}],
   ['mission','both',{...reference,missionStep:'site',mission:{kind:'tracked',zh:'进入货运甲板',en:'Enter the cargo deck',objective:'RETRIEVE THE CONSIGNMENT FROM THE FREIGHT ELEVATOR'}}]
  ]){
   for(const [size,x,y,details] of [[300,18,30,100],[300,0,100,160],[300,100,0,50],[99,100,100,100],[98,18,30,100]]){
    const prefs={...base,titleStyle:style,mode,titleWidth:size,titleX:x,titleY:y,detailScale:details,customPlacement:true}
    await p.evaluate(async({prefs,card})=>{setFace(prefs);await show(card);document.querySelector('#titles').classList.remove('entering')},{prefs,card})
    const view=await p.locator('#titles').evaluate(inspect)
    if((w===1244||w===854||w===430)&&x===18&&[300,98].includes(size))await p.screenshot({path:path.join(out,tag+'-'+w+'-'+size+'.png')})
    rows.push({w,h,tag,size,x,y,details,...view})
   }
  }
 }
 const labels=[]
 for(const [w,h] of [[1244,694],[854,480],[1920,1080]]){
  await p.setViewportSize({width:w,height:h})
  for(const mode of ['zh','both','en'])for(const side of ['left','right']){
   const prefs={...base,titleStyle:'military',mode,titleWidth:85,titleX:7,titleSide:side,customPlacement:false}
   const card={...reference,title:mode==='zh'?'罗威尔':'LORVILLE',subtitle:mode==='both'?'罗威尔':'',body:mode==='en'?'Hurston':'赫斯顿',owner:'Hurston Dynamics',maker:'RSI'}
   await p.evaluate(async({prefs,card})=>{
    setFace(prefs);await show(card)
    document.querySelector('#titles').classList.remove('entering')
    await Promise.all([...document.querySelectorAll('.intel-row img')].map(el=>el.decode()))
   },{prefs,card})
   const details=await p.locator('#titles .intel-label').evaluateAll(items=>items.map(el=>{
    const mark=el.nextElementSibling.getBoundingClientRect(),box=el.getBoundingClientRect()
    const range=document.createRange();range.selectNodeContents(el);const ink=range.getBoundingClientRect()
    const edge=el.closest('.location-group').dataset.side==='right'?mark.right:mark.left
    return {label:el.textContent,overflow:ink.width-box.width,edge,space:Math.max(mark.left-ink.right,ink.left-mark.right)}
   }))
   if(side==='left'&&w===1244)await p.screenshot({path:path.join(out,'C-'+mode+'.png')})
   assert.deepEqual(details.map(t=>t.label),mode==='both'?['属地企业 / OPERATOR','舰船制造商 / SHIPBUILDER']:mode==='en'?['OPERATOR','SHIPBUILDER']:['属地企业','舰船制造商'])
   assert.ok(details.every(r=>r.space>0&&r.overflow<=1)&&Math.abs(details[0].edge-details[1].edge)<1,JSON.stringify(details))
   labels.push({w,h,mode,side,details})
  }
 }
 fs.writeFileSync(path.join(out,'C-measurements.json'),JSON.stringify(labels,null,2))
 await p.close()
}
async function controls(browser,bundle,errors,rows,lang,width,height,theme){
 const a=profile({...base,titleX:18,titleY:30,titleWidth:76},lang)
 if(lang==='en')a.change('mode','en')
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 p.setDefaultTimeout(4600);p.on('pageerror',e=>errors.push(e.message))
 await onlyLocal(p,bundle)
 await p.exposeFunction('fixtureRead',()=>a.read())
 await p.exposeFunction('fixtureWrite',a.change)
 await p.addInitScript({content:'('+String(duty)+')()'})
 await p.addInitScript(({lang,reference,theme})=>{
  const s=window.settings,h=window.latitude,basic=s.state
  const update=h.updateState
  h.updateState=async()=>({...await update(),version:'0.6.1'})
  let notify
  s.state=async()=>({...await basic(),...await window.fixtureRead(),accepted:true,first:false,theme,glassTone:'mist',version:'0.6.1',display:{w:1244,h:694,dpr:1}})
  s.listen=f=>notify=f
  s.change=async(k,v)=>{await window.fixtureWrite(k,v);notify(await s.state());return true}
  h.titlePreview=async()=>({...reference,subtitle:lang==='en'?'':reference.subtitle})
  h.flightReports=async()=>({ok:true,options:{enabled:true,months:18},rows:[]})
  h.deck=async()=>({ok:true,state:{devices:[]}})
  h.voiceInput=async()=>({ok:true,devices:[],phrases:[],state:{phase:'off',prefs:{manual:false,continuous:false,lang,input:'default'},languages:{zh:true,en:true},probed:true}})
  window.reviewHost=async()=>null
 },{lang,reference,theme})
 const name=lang+'-'+theme+'-'+width
 const screenshot=s=>p.screenshot({path:path.join(out,name+'-'+s+'.png')})
 const card=p.locator('#sampleTitle')
 const awaitWidth=width=>p.waitForFunction(v=>document.querySelector('#titleWidth').value===v&&document.querySelector('#layout-size').textContent.startsWith(v+'%'),width)
 try{
  await p.goto(pathToFileURL(path.join(dir,'settings/index.html')).href)
  await p.click('#pages > [data-page=preferences]')
  await p.click('#section-tabs [data-jump=titles]')
  await card.locator('.clock-digits').waitFor()
  await p.click('#d-enlarge')
  await awaitWidth(300)
  await p.waitForTimeout(240)
  await screenshot('xl')
  const v=await card.evaluate(inspect)
  rows.push({tag:name,ui:true,...v})
  assert.equal(await p.locator('#titleWidth').evaluate(e=>e.max),300)
  await p.click('#d-previous');await awaitWidth(76)
  await p.click('#d-enlarge');await awaitWidth(300)
  await p.locator('#grip').press('ArrowLeft')
  await awaitWidth(299)
  await p.click('#d-default');await awaitWidth(83)
  assert.equal(a.read().titleX,18);assert.equal(a.read().titleY,30)
  for(const tab of ['original','cinematic','military']){
   await p.evaluate(tab=>settings.change('titleStyle',tab),tab)
   assert.equal(await p.locator('#d-size').isVisible(),false)
   assert.equal(await p.locator('#titleWidth').evaluate(e=>e.max),98)
  }
  await p.evaluate(()=>settings.change('titleStyle','engineering'));await awaitWidth(83)
  await p.click('#d-enlarge');await awaitWidth(300)
  const before=await card.boundingBox()
  const x=before.x+before.width*.3,y=before.y+before.height*.4
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x+22,y+16,{steps:5});await p.mouse.up()
  await p.waitForFunction(()=>!document.querySelector('#layout-size').textContent.includes('X 18'))
  await p.click('#d-previous');await awaitWidth(83)
  assert.notEqual(a.read().titleX,18);assert.notEqual(a.read().titleY,30)
 }catch(e){await screenshot('error');throw e}finally{await p.close()}
}
saved()
run(async(browser,bundle)=>{
 const errors=[],rows=[]
 try{
  await overlay(browser,errors,rows)
  for(const [lang,w,h,theme] of [['zh',1244,694,'glass'],['en',900,680,'orbit'],['zh',860,590,'briefing']])await controls(browser,bundle,errors,rows,lang,w,h,theme)
 }finally{
  const bad=rows.filter(v=>v.failures.length||v.duplicate)
  fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify({errors,rows,bad},null,2))
  console.log(JSON.stringify({cases:rows.length,bad:bad.length,errors,regressions:bad.slice(0,1),first:rows[0]}))
 }
 assert.deepEqual(errors,[])
 assert.ok(rows[0].rects[0].w>=856&&rows[0].rects[0].w<=882)
 assert.ok(rows.every(v=>!v.duplicate&&!v.failures.length))
 for(const ui of rows.filter(v=>v.ui)){
  const actual=rows.find(v=>v.tag===(ui.tag.startsWith('en-')?'en':'reference')&&v.w===1244&&v.size===300)
  assert.ok(Math.abs(actual.ratio-ui.ratio)<.012,'Preview width differs from the overlay')
 }
}).catch(e=>{console.error(e);process.exitCode=1})
