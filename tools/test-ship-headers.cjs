'use strict'
// Presentation-only stress test. A role here exercises the shared renderer.
// It is not evidence the catalog ship actually has a console of that role.
const {launch,out,fixture}=require('./test-replay-platform.cjs')
const {install,issues}=require('./test-idle.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const source=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
const all=source.map(x=>({...x,nameEn:x.name,makerKey:x.code,className:x.code.toUpperCase()+'_'+x.name.replace(/\W+/g,'_')}))
const makers=Object.values(all.reduce((a,b)=>{
 if(!a[b.code]||a[b.code].name.length<b.name.length)a[b.code]=b
 return a
},{}))
const rows=[]
async function run(browser,phone){
 const env=await install(browser,phone,{prefs:{boot:-1,greeting:{mode:'seat',nickname:'星纬'}}})
 try{
  const {page}=env
  await env.sample(540)
  const logos=await page.evaluate(async picks=>{
   await document.fonts.ready
   const images=new Map()
   await Promise.all(picks.map(async s=>{
     const k=Cockpit.code(s),url=Cockpit.logo(k)
     if(!url){if(k!=='vncl')throw Error('no logo '+k);return}
     const a=new Image();a.src=url
     await a.decode()
     if(a.naturalWidth<1||a.naturalHeight<1)throw Error('empty '+k)
     images.set(k,a)
   }))
   window.loadedBrands=images
   return images.size
  },makers)
  assert.equal(logos,makers.length-1)
  const sizes=phone?[[390,844],[844,390],[320,320],[760,760]]:[[1366,768],[1080,1920],[1024,1024],[2560,720]]
  for(const [w,h] of sizes){
   await page.setViewportSize({width:w,height:h});await env.sample(100)
   const list=w===390||w===1366?all:makers
   for(const job of ['engineer','captain','gunner','torpedo']){
    for(let k=0;k<list.length;k+=16){
     const report=await page.evaluate(({ships,job,m})=>{
      const orig=document.querySelector(job==='gunner'?'.sl-fire':'.sl-crew-console')
      const clone=orig.cloneNode(false),head=orig.querySelector('header').cloneNode(true)
      head.querySelectorAll('.seat-identity,.seat-bearing').forEach(n=>n.remove())
      const jobLabel=head.querySelector('.sl-position')
      if(jobLabel)jobLabel.innerHTML=CrewStation.badge(job,false)
      if(job==='gunner')head.querySelector('.fc-id b').textContent='Manned Turret'
      const show=CrewStation.stationHeader(head)
      document.body.append(clone);clone.hidden=false;clone.append(head)
      const boot=document.querySelector('.ship-boot'),q=s=>boot.querySelector(s),b=n=>n.getBoundingClientRect()
      const overlap=(a,z)=>Math.min(a.right,z.right)-Math.max(a.left,z.left)>.6&&Math.min(a.bottom,z.bottom)-Math.max(a.top,z.top)>.6
      const results=[]
      try{
       for(const s of ships){
        const maker=Cockpit.code(s),url=Cockpit.logo(maker)
        const err=[]
        clone.dataset.maker=maker
        show(s,74,maker,false,job)
        // The actual routing gate must cover the first accepted frame.
        // Include pilots here too. Unsupported ordnance seats are layout-only.
        for(const testRole of job==='engineer'?[job,'pilot']:[job]){
          ShipBoot.update({},false,false,performance.now())
          const sample={...m,bootMs:4780,bootAt:22,timestamp:22,ship:s,context:{...m.context,op:'',role:testRole==='pilot'?'PILOT':testRole==='gunner'?'GUNNER':'CREW',specialist:testRole}}
          if(testRole==='torpedo'&&!CrewStation.tubeConsole(s))continue
          ShipBoot.update(sample,false,false,performance.now())
          if(boot.hidden||boot.dataset.maker!==maker)err.push('exposed first frame '+testRole)
          ShipBoot.stop()
        }
        ShipBoot.launch(s,performance.now(),4780,22,job)
        for(const a of boot.getAnimations({subtree:true})){a.pause();a.currentTime=1860}
        const src=q('.boot-logo'),dst=head.querySelector('[data-seat-brand]'),title=head.querySelector('[data-seat-ship]'),copy=head.querySelector('.seat-copy')
        const role=b(q('.sl-crew-banner')),greet=b(q('.sl-aboard')),icon=b(dst)
        const expected=maker==='aegs'?'board':maker==='mrai'||maker==='drak'?'panels':maker==='crus'&&job==='gunner'?'passage':'carry'
        if(url&&boot.dataset.wake!==expected)err.push('unexpected release '+boot.dataset.wake+' instead of '+expected)
        if(maker==='rsi'&&boot.dataset.release!=='classic')err.push('unexpected RSI sides')
        if(job==='captain'){
          const info=head.querySelector('.seat-yard')
          const c=Cockpit.shipSummary(s,maker,false)
          if(c.cap&&!info.textContent.includes(c.cap))err.push('no capacity')
          if(c.first&&!info.textContent.includes(c.first))err.push('no role')
          if(info.scrollWidth>info.clientWidth+1)err.push('role overflow')
          if(title.scrollWidth>title.clientWidth+1)err.push('ship name overflow')
          if(title.title!==Cockpit.shipName(s,false))err.push('wrong ship title')
        }
        if(url&&!b(q(['orig','mrai'].includes(maker)?'.boot-footer':'.boot-name')).width)err.push('missing source name')
        if(!title?.textContent||!title.offsetWidth)err.push('missing label')
        if(!boot.hidden&&(src.hidden||dst.hidden||src.src!==url||dst.src!==url||!icon.width||!icon.height)&&url)err.push('wrong brand')
        if(icon.right>innerWidth+1||icon.left<-.5||icon.top<-.5||icon.bottom>innerHeight+1)err.push('outside')
        if(overlap(icon,b(copy)))err.push('logo clips ship')
        if(!q('.sl-aboard').textContent.includes(CrewStation.jobs[job][0]))err.push('wrong job')
        for(const css of ['.boot-rails','.boot-name','.boot-footer','.boot-brand','.boot-emblem']){
          const n=q(css),r=b(n)
          if(n.offsetWidth>0&&n.offsetHeight>0&&(overlap(role,r)||overlap(greet,r)))err.push(css)
        }
        results.push([maker,s.name,job,Math.round(icon.width),Math.round(b(copy).width),err])
        ShipBoot.stop()
       }
      }finally{clone.remove();ShipBoot.stop()}
      return results
     },{ships:list.slice(k,k+16),job,m:fixture()})
     for(const row of report)rows.push([env.name,w,h,...row])
    }
   }
  }
 }finally{await env.stop()}
}
;(async()=>{
 const b=await launch()
 try{
  await run(b,true);await run(b,false)
  const errors=rows.filter(r=>r.at(-1).length)
  console.log('19 brand profiles, 18 manufacturer SVGs and 1 unmarked fallback, 4 roles',rows.length,'checks',errors.length,'failed',errors.slice(0,4))
  assert.equal(errors.length,0)
  assert.deepEqual(issues,[])
 }finally{
   fs.writeFileSync(path.join(out,'ship-handoff-matrix.json'),JSON.stringify({count:rows.length,rows,issues}))
   await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
