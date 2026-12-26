'use strict'
// Feed the real monitor and mobile transport using simulated telemetry.
// The desktop callback and phone never have authority to issue an operation.
const {launch,out,fixture}=require('./test-replay-platform.cjs')
const {install,issues}=require('./test-idle.cjs')
const {walkingArea}=require('../MERIDIAN-1.2/app/src/telemetry/flight-model.cjs')._internals
const {shipProfile}=require('../MERIDIAN-1.2/app/src/telemetry/ship-profile.cjs')
const record=require('./record-display.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const film=!!process.env.SL_RECORD_REVIEW
const checks=[]
function walk(room){
 const m=fixture()
 m.flags={hasVehicle:false,onFoot:true}
 m.context={game:'IN_GAME',motion:'ON_FOOT',op:'',role:''}
 m.ship=null;m.flight=null;m.defense={}
 m.location={map:{system:'stanton',body:'Crusader',place:'Orison',zh:'奥里森',level:'city'},hierarchy:['Orison',room],walkingArea:walkingArea({hierarchy:[{displayName:room}]})}
 return m
}
function person(id='RSI_Polaris',job='gunner',ms=3100){
 const m=fixture();m.bootMs=ms;m.bootAt=Date.now()
 const ship={className:id,name:id.replaceAll('_',' ')}
 m.ship={...ship,...shipProfile(ship)}
 if(job==='gunner'){
  Object.assign(m.context,{role:'GUNNER',op:'TURRET',turret:true,seatName:'Manned Turret'})
  m.reports=[{id:Date.now(),code:'seatOn',maker:'default'}]
  m.weapons={available:true,list:[{name:'CF-447 Rhino',preset:true,powered:true,ready:true,ammo:48},{name:'CF-447 Rhino',preset:true,powered:true,ready:true,ammo:48}]}
 }
 if(job==='engineer')Object.assign(m.context,{role:'CREW',seatName:'Engineering Station',specialist:'engineer'})
 if(job==='captain')Object.assign(m.context,{role:'CREW',seatName:'Captain Chair',specialist:'captain'})
 return m
}
async function start(browser,phone){
 // The 600i engineering handoff review is the optional seat-anchored edition.
 // Keep the normal suite on the release default, including future preference migrations.
 const prefs={boot:-1,greeting:{mode:'seat',nickname:'星纬'}}
 if(['after','final'].includes(process.env.SL_600_REVIEW))prefs.originBoot='carry'
 const env=await install(browser,phone,{prefs})
 const {page,host,name,sample}=env
 try{
  let seq=0
  if(host)host.send('status',{kind:'connected',paired:true})
  else await page.evaluate(()=>link({kind:'connected',paired:true}))
  await page.waitForTimeout(160)
  async function send(m){
   m.timestamp=Date.now();m.frameSeq=++seq
   if(host)host.frame(m)
   else await page.evaluate(e=>tm(e),m)
  }
  async function feed(m,duration){
   const start=Date.now()
   do{await send(m);await sample(79)}while(Date.now()-start<duration)
  }
  const visible=sel=>page.locator(sel+':visible').first().isVisible()
  const check=async(sel,is,why)=>{
   const result=await visible(sel)
   checks.push([name,why,result])
   if(result!==is)console.log(await page.evaluate(()=>{
    const b=document.querySelector('.ship-boot'),f=document.querySelector('.sl-fire')
    return {stats:window.__monitorStats,showing:ShipBoot.presenting,boot:b.hidden,maker:b.dataset.maker,roles:b.querySelector('.sl-crew-banner').textContent,fire:f.hidden,k:f.dataset.maker,body:document.body.dataset.maker,bootPref:StarDisplay.boot,alarms:[...document.querySelectorAll('body>section:not([hidden])')].map(e=>e.className)}
   }))
   assert.equal(result,is,name+' '+why)
  }
  const transfer='.seat-transfer',atlas='.sl-atlas[data-from-seat=true]',onFoot='.ground-nav'
  const verify=async()=>{
   if(!film){
    const early=person()
    early.flags.hasVehicle=false;early.ship=null
    // Cold mobile-service setup can spend the first frame on font and data
    // decode. Keep sending fresh packets past the seat's 300 ms threshold.
    await feed(early,700)
    await check('.sl-fire',true,'Turret-only packet gets live controls')
    await check('.ship-boot',false,'No launch without a hull')
    const missing=person()
    missing.ship={name:'Unknown turret'}
    await feed(missing,660)
    await check('.sl-fire',true,'No parent ship info yet')
    await check('.ship-boot',false,'No generic orange brand while waiting')
    assert.equal(await page.locator('.sl-fire').evaluate(n=>getComputedStyle(n).backgroundColor),'rgba(0, 0, 0, 0)')
    await feed(walk('Main Concourse'),960)
    await check(transfer,false,'Unidentified station must not cause a ship departure')
   }
   const m=person()
   // Desktop waits 300ms for a stable seat. Inspect the first *accepted*
   // gunner frame, not the preceding frame still belonging to a walking actor.
   await page.evaluate(()=>{
    const f=document.querySelector('.sl-fire'),boot=document.querySelector('.ship-boot')
    window.firstPilot=null
    const observer=new MutationObserver(()=>{
     if(boot.hidden&&f.hidden)return
     window.firstPilot=[f.dataset.maker,boot.dataset.maker,boot.hidden]
     observer.disconnect()
    })
    for(const node of [f,boot])observer.observe(node,{attributes:true,attributeFilter:['data-maker','hidden']})
   })
   await feed(m,635)
   assert.deepEqual(await page.evaluate(()=>window.firstPilot),['rsi','rsi',false])
   await check('.ship-boot[data-maker=rsi]',true,'First resolved frame identifies RSI')
   await check('.sl-crew-banner',true,'Gunner badge')
   await check('.sl-aboard',true,'Gunner greeting')
   await feed(m,3350)
   await check('.ship-boot',false,'Boot has ended')
   await check('.sl-fire[data-maker=rsi]',true,'Fire control uses RSI')
   const hangar=walk('Hangar 02'),lobby=walk('Hangar Lobby')
   assert.equal(hangar.location.walkingArea,'hangar')
   assert.equal(lobby.location.walkingArea,'public')
   await feed(hangar,1380)
   await check(transfer,false,'Standing up is not leaving a ship')
   await check(atlas,true,'Ship interior after unseating')
   if(!film){
    await send(lobby);await sample(910)
    await check(transfer,false,'Single public sample cannot trigger an announcement')
    await check(atlas,true,'Single public sample does not switch the map')
    await feed(hangar,300)
    await check(transfer,false,'Hangar cancels public candidate')
   }
   await feed(lobby,1110)
   await check(transfer+'[data-maker=rsi]',true,'Two different public samples confirm a departure')
   assert.equal(await page.locator(transfer+' strong').textContent(),'已离舰')
   await check(atlas,false,'Interior closes after confirmation')
   await check(onFoot,true,'Walk guide active underneath')
   await feed(lobby,1250)
   await check(transfer,false,'A short non-blocking departure')
   await check(onFoot,true,'Walk guide stays on screen')
   if(film){
    for(const [id,job] of [['DRAK_Ironclad_Assault','pilot'],['ORIG_600i','engineer'],['GAMA_Railen','gunner'],['AEGS_Idris_M','captain']]){
     await feed(person(id,job,3200),3640)
    }
   }else{
    const noShip=person()
    noShip.ship=null;noShip.flags.hasVehicle=false
    await feed(noShip,695)
    await check('.sl-fire[data-maker=default]',true,'Missing hull does not inherit the previous maker')
    await check('.ship-boot',false,'No stale brand')
    await feed(walk('Main Concourse'),1150)
    await check(transfer,false,'No false repeat')
   }
  }
  const handoff=process.env.SL_600_REVIEW
  if(handoff==='railen'){
    const show=async()=>{
     for(const job of ['gunner','captain']){
       const m=person('GAMA_Railen',job,4500)
       await feed(m,1810)
       const report=await page.evaluate(()=>{
         const b=document.querySelector('.ship-boot'),q=s=>b.querySelector(s)
         const greeting=q('.sl-aboard'),rails=q('.boot-rails'),f=q('.boot-footer')
         return [b.dataset.maker,b.dataset.gatac,greeting.textContent,Math.round(greeting.getBoundingClientRect().top-Math.max(rails.getBoundingClientRect().bottom,f.getBoundingClientRect().bottom))]
       })
       console.log(name,job,report)
       assert.equal(report[0],'gama');assert.equal(report[1],'railen')
       assert.ok(report[2].includes(job==='gunner'?'炮手':'舰长'));assert.ok(report[3]>=0)
       await page.evaluate(()=>{
        window.railProof={seen:0,bad:0,active:true}
        const tick=()=>{
          if(!window.railProof.active)return
          const flag=document.querySelector('.sl-carry img')
          if(flag){
            const dest=document.querySelector('.sl-crew-console:not([hidden]) [data-seat-brand],.sl-fire:not([hidden]) [data-seat-brand]')
            window.railProof.seen++
            const copy=document.querySelector('.sl-name-flight')
            if(!dest||!flag.naturalWidth||flag.src!==dest.src||!copy||copy.scrollWidth>copy.clientWidth+1)window.railProof.bad++
          }
          requestAnimationFrame(tick)
        }
        tick()
       })
       await feed(m,4980)
       const proof=await page.evaluate(()=>{window.railProof.active=false;return window.railProof})
       console.log(name,job,proof)
       assert.ok(proof.seen>0&&!proof.bad)
       await check('.ship-boot',false,'End '+job)
       const root=page.locator(job==='gunner'?'.sl-fire':'.sl-crew-console')
       const badge=await root.locator('[data-seat-brand]').evaluate(el=>[el.offsetWidth,el.naturalWidth,el.src.endsWith('logo-gatac.svg'),el.closest('section').hidden])
       console.log(name,badge)
       assert.ok(badge[0]&&badge[1]&&badge[2]&&!badge[3])
     }
    }
    if(film)await record(page,'ship-railen-direct-'+name,show)
    else await show()
  }else if(handoff){
   // Start the landing fixture after a settled connection and include the
   // undisturbed 650 ms before the first telemetry packet in the review.
   if(handoff==='final')await page.waitForTimeout(3300)
   const show=async()=>{
    if(handoff==='final')await page.waitForTimeout(650)
    await page.evaluate(()=>{
     window.brandProof={samples:0,bad:0,opening:0,early:0}
     let seen=false
     const observe=()=>{
      const boot=document.querySelector('.ship-boot:not([hidden])')
      const panel=document.querySelector('.sl-crew-console:not([hidden])')
      if(!seen&&panel&&!boot)window.brandProof.early++
      if(boot){seen=true;window.brandProof.opening++}
      const carry=document.querySelector('.sl-carry img')
      if(carry){
       window.brandProof.samples++
       const logo=document.querySelector('.sl-crew-console [data-seat-brand]')
       if(!logo||!carry.naturalWidth||!logo.naturalWidth||carry.src!==logo.src||!document.querySelector('.sl-carry .sl-name-flight'))window.brandProof.bad++
      }
      requestAnimationFrame(observe)
     }
     requestAnimationFrame(observe)
    })
    const m=person('ORIG_600i','engineer',4750)
    await feed(m,6370)
    await check('.ship-boot',false,'600i end')
    if(handoff==='after'||handoff==='final'){
      const proof=await page.evaluate(()=>window.brandProof)
      console.log(name,proof)
      assert.equal(proof.bad,0)
      assert.ok(proof.samples>=5&&proof.opening>proof.samples)
      assert.equal(proof.early,0)
      const logo=page.locator('[data-seat-brand]:visible')
      const title=page.locator('[data-seat-ship]:visible')
      assert.ok(await logo.count())
      assert.ok(await title.count())
      assert.equal(await page.locator('.sl-carry').count(),0)
      assert.ok(await logo.first().evaluate(n=>n.clientWidth>0&&getComputedStyle(n).visibility==='visible'))
    }
   }
   if(film)await record(page,'ship-600i-'+handoff+'-'+name,show)
   else await show()
  }else if(film)await record(page,'ship-transitions-'+name,verify)
  else await verify()
 }finally{await env.stop()}
}
;(async()=>{
 const b=await launch()
 try{
  for(const phone of process.env.SL_ONLY_DESKTOP?[false]:[true,false])await start(b,phone)
  assert.deepEqual(issues,[])
  console.log('PASS',checks.length,issues.length)
 }finally{
  fs.writeFileSync(path.join(out,process.env.SL_600_REVIEW?'ship-600i-'+process.env.SL_600_REVIEW+'.json':film?'ship-transition-film.json':'ship-transition-checks.json'),JSON.stringify({checks,issues}))
  await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
