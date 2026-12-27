'use strict'
// Isolated browser only. The phone simulation goes to IPv4 loopback and
// controls are denied by the test-idle host, never a paired installation.
const assert=require('node:assert/strict')
const {launch}=require('./test-replay-platform.cjs')
const {install,issues}=require('./test-idle.cjs')
const almost=(a,b,tol=1e-10)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,JSON.stringify({actual:a,wanted:b}))
function smooth(t){return t*t*(3-2*t)}
async function verify(browser,phone){
 const {page,set,idle,stop}=await install(browser,phone,{prefs:{displayTune:{
   desktop:{text:80,back:32,tint:90},phone:{text:80,back:32,tint:90}
 }}})
 try{
  await page.evaluate(()=>{
   const Real=Date
   window.fixed=s=>{window.moment=new Real(2026,11,27,0,0,0,s).getTime()}
   fixed(7*3600000-60000)
   window.Date=class extends Real{constructor(...a){super(...(a.length?a:[window.moment]))}}
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...opts){
     const ctx=original.call(this,type,...opts)
     if(type!=='webgl2'||!this.classList.contains('sl-idle-flow')||!ctx||ctx.testHook)return ctx
     ctx.testHook=true
     let day=null
     const get=ctx.getUniformLocation.bind(ctx),send=ctx.uniform1f.bind(ctx)
     ctx.getUniformLocation=(program,key)=>{
      const loc=get(program,key)
      if(key==='day')day=loc
      return loc
     }
     ctx.uniform1f=(loc,val)=>{
      if(loc===day)window.fieldDay=val
      send(loc,val)
     }
     return ctx
   }
  })
  await set('glass','auto','zh','graphite')
  await page.waitForSelector('.departure[data-idle-flow]')
  const hardware=await idle.evaluate(e=>{
    window.track=[e.querySelector('.idle-orb'),e.querySelector('.idle-turn'),e.querySelector('.sl-idle-flow')]
    window.fixedLabels=['header b','header span','article small','footer small','footer b'].map(sel=>[sel,e.querySelector(sel).firstChild])
    return e.dataset.idleFlow
  })
  assert.ok(['on','fallback'].includes(hardware))
  await page.waitForTimeout(650) // allow the initial orbit-to-glass transition
  let samples=0
  for(const h of [7,19]){
   let before=null
   for(const offset of [-60001,-60000,-59999,-500,-1,0,1,500,59999,60000,60001]){
    const target=(h===7?1:-1)*offset/7200000
    const d=smooth(.5+target)
    await page.evaluate(ms=>window.fixed(ms),h*3600000+offset)
    await page.waitForFunction(expected=>document.querySelector('.departure:not([hidden]) .depart-time').textContent===new Date().toTimeString().slice(0,5)&&Math.abs(+document.querySelector('.departure:not([hidden])').style.getPropertyValue('--sl-sky-amount')-expected)<1e-10,d)
    const state=await idle.evaluate(el=>{
     const style=getComputedStyle(el)
     const clock=el.querySelector('.depart-time').textContent,reference=new Date().toTimeString().slice(0,5)
     const color=sel=>getComputedStyle(el.querySelector(sel)).color
     const bed=getComputedStyle(el.querySelector('.idle-bed'),'::before')
     return {clock,reference,labels:window.fixedLabels.every(([sel,txt])=>el.querySelector(sel).firstChild===txt),label:el.dataset.glass,day:+style.getPropertyValue('--sl-sky-amount'),
      same:['.idle-orb','.idle-turn','.sl-idle-flow'].every((sel,i)=>el.querySelector(sel)===window.track[i]),
      shader:window.fieldDay,white:['header b','.depart-time','.depart-date','article small','footer b','footer small'].every(sel=>color(sel)==='rgb(255, 255, 255)'),
      calibrated:document.documentElement.hasAttribute('data-sl-back'),wash:bed.boxShadow,dim:style.backgroundColor,background:bed.backgroundImage}
    })
    assert.ok(state.same&&state.white,'No changed orbit, canvas, or inverted small text '+JSON.stringify({h,offset,state}))
    assert.ok(state.calibrated&&state.wash!=='none'&&state.background!=='none','Calibration remains active')
    assert.equal(state.label,((h===7)===(offset>=0))?'mist':'graphite')
    almost(state.day,d)
    if(hardware==='on')almost(state.shader,d)
    assert.equal(state.clock,state.reference)
    assert.equal(state.labels,true,'Unchanged labels must retain their text nodes')
    if(before){
      const dt=offset-before.offset
      almost(state.day-before.day,(h===7?1:-1)*dt/4800000,Math.max(1e-10,dt*1e-10))
      if(dt<=1){
        const rgba=x=>[...x.matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0]))
        for(const key of ['dim','wash']){
         const a=rgba(before[key]),b=rgba(state[key])
         assert.equal(a.length,b.length,key)
         assert.ok(a.every((x,i)=>Math.abs(x-b[i])<=.001),key+' discontinuity '+JSON.stringify({h,offset,before:before[key],after:state[key]}))
        }
      }
    }
    before={...state,offset};samples++
   }
  }
  await set('glass','planet')
  assert.equal(await idle.locator('.sl-idle-flow').count(),0)
  assert.equal(await idle.evaluate(h=>h.style.getPropertyValue('--sl-sky-amount')),'')
  console.log('PASS',phone?'phone':'desktop',hardware,samples,'solar samples, exact 1 ms / minute / hour boundaries and reset')
 }finally{await stop()}
}
;(async()=>{
 const b=await launch()
 try{await verify(b,false);await verify(b,true);assert.deepEqual(issues,[])}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
