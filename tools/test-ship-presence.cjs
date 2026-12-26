'use strict'
const {launch,out,fixture}=require('./test-replay-platform.cjs')
const {install,issues}=require('./test-idle.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const rows=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
const catalog=rows.map(r=>({...r,makerKey:r.code,nameEn:r.name,className:r.code.toUpperCase()+'_'+r.name.replace(/[^a-zA-Z0-9]+/g,'_')}))
const picks=Object.values(catalog.reduce((acc,ship)=>{
 if(!acc[ship.code]||acc[ship.code].name.length<ship.name.length)acc[ship.code]=ship
 return acc
},{}))
for(const name of ['Syulen','Guardian MX','Polaris','890 Jump','Idris-M','Ironclad Assault']){
 const row=catalog.find(s=>s.name===name)
 if(row)picks.push(row)
}
const results=[]
async function measure(env,ships,mode){
 const {page}=env
 const data=await page.evaluate(({ships,mode})=>{
  const errors=[],rows=[]
  const host=document.querySelector('.ship-boot'),q=n=>host.querySelector(n)
  const rect=n=>n.getBoundingClientRect()
  const lap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.65&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.65
  const outside=r=>r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1
  const modeSelection={seat:{mode:'seat',nickname:'星纬'},long:{mode:'custom',nickname:'Test',lines:['Welcome aboard, {role}.  Ready for departure, {nickname}?  Telemetry is linked and your console is online.']},zh:{mode:'custom',nickname:'星纬',lines:['欢迎登舰，{昵称}。这里是测试演示，当前席位是{席位}。'.repeat(4)]}}
  const before=window.latitudePrefs
  window.latitudePrefs={...before,greeting:modeSelection[mode]}
  try{
   for(const s of ships){
    const bad=[]
    const job=mode==='seat'?'gunner':mode==='long'?'engineer':'captain'
    const aliases=[{manufacturer:s.manufacturer},{name:s.className},{className:s.className},{makerKey:s.code.toUpperCase()}]
    if(!aliases.every(p=>Cockpit.code(p)===s.code)||!ShipPresence.recognised(s.code))bad.push('unknown marker')
    ShipBoot.launch(s,performance.now(),4500,123,job)
    for(const a of host.getAnimations({subtree:true})){a.pause();a.currentTime=1270}
    const badge=q('.sl-crew-banner'),greet=q('.sl-aboard')
    if(host.hidden||greet.hidden||badge.hidden||!greet.textContent||host.dataset.maker!==s.code)bad.push('not shown')
    if(!q('.sl-ribs').hidden&&q('.sl-ribs').childElementCount!==2)bad.push('missing decoration')
    const greeting=rect(greet),role=rect(badge)
    if(outside(greeting)||outside(role)||lap(greeting,role))bad.push('greeting bounds')
    const positions={}
    for(const selector of ['.boot-name','.boot-brand','.boot-rails','.boot-footer','.boot-emblem']){
     const el=q(selector)
     if(!el.offsetWidth||!el.offsetHeight)continue
     const r=rect(el)
     positions[selector]=[r.x,r.y,r.width,r.height].map(Math.round)
     if(lap(r,greeting)||lap(r,role))bad.push('overlap with '+selector)
     if(selector!=='.boot-emblem'&&outside(r))bad.push('outside '+selector)
     // CRT ghost pseudo-elements deliberately extend past their labels. Verify
     // the rendered glyphs and every wrap instead of testing the ghost's width.
     if(el.textContent){
      const range=document.createRange();range.selectNodeContents(el)
      const text=range.getBoundingClientRect()
      if(text.width>r.width+2||outside(text))bad.push('overflow '+selector)
      if(lap(text,greeting)||lap(text,role))bad.push('text overlap '+selector)
     }
    }
    if(bad.length)errors.push([s.name,bad,Math.round(role.bottom),Math.round(greeting.y),positions])
    rows.push([s.name,s.code,Math.round(greeting.y),Math.round(greeting.height),q('.boot-face').style.scale||1])
    ShipBoot.stop()
   }
   if(Cockpit.code({name:'A picture of RSI_Polaris'})!=='default'||Cockpit.code(null)!=='default')throw Error('ambiguous hull')
  }finally{window.latitudePrefs=before;ShipBoot.stop()}
  return {rows,errors}
 },{ships,mode})
 const size=page.viewportSize()
 results.push({device:env.name,...size,mode,...data})
 if(data.errors.length)console.log(env.name,size,mode,'fail',data.errors.length,JSON.stringify(data.errors.slice(0,1)))
}
async function test(browser,phone){
 const env=await install(browser,phone,{prefs:{boot:-1}})
 try{
  await env.sample(800)
  await env.page.evaluate(()=>document.fonts.ready)
  const matrix=phone?[[390,844],[926,428],[320,320],[344,882],[760,760],[1112,834]]:[[1366,768],[1080,1920],[1024,1024],[1920,820],[2560,720],[720,1280]]
  if(process.env.SL_FAST_ONLY)matrix.splice(3)
  for(const [width,height] of matrix){
   await env.page.setViewportSize({width,height})
   await env.sample(55)
   const all=(phone?width===390:width===1366)&&!process.env.SL_FAST_ONLY
   for(const mode of process.env.SL_FAST_ONLY?['seat','zh']:['seat','long','zh']){
    const rows=all&&mode==='seat'?catalog:picks
    for(let i=0;i<rows.length;i+=12)await measure(env,rows.slice(i,i+12),mode)
   }
  }
 }finally{await env.stop()}
}
;(async()=>{
 const b=await launch()
 try{
  for(const x of [true,false])await test(b,x)
  const errors=results.flatMap(r=>r.errors),n=results.flatMap(r=>r.rows).length
  fs.writeFileSync(path.join(out,'ship-presence-checks.json'),JSON.stringify({results,n,issues}))
  console.log('layout checks',n,errors.length,'issues',issues.slice(0,3))
  assert.equal(errors.length,0)
  assert.deepEqual(issues,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
