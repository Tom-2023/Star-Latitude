'use strict'
// SL_CONTRACT_REPLAY=1 SL_LOCAL_SUITE=contracts node tools/test-live-display.cjs
// Actual local UI and phone over loopback. All data and all display settings
// are synthetic and scoped to the disposable browser context.
const assert=require('node:assert/strict')
module.exports=async({page,phone,host,flight,walk,set,wait,tap,visible,snap,pin})=>{
 const unit=phone?process.env.SL_REMOTE_DESKTOP?'remote':'phone':'desktop'
 const active='.sl-ct-host:visible',play=active+' [data-tracked-film]',card=()=>visible(active),film=()=>visible(play)
 const current=()=>page.evaluate(()=>StrikeBrief.current?'tsg':SLMissionFilm.current?.id||'')
 const home=page.viewportSize()
 const conf={language:process.env.SL_QA_LANGUAGE==='en'?'en':'zh',boot:0,captainTour:false,pilotTour:false,missionBriefings:true,qvTrigger:'contract',
  phoneBriefings:false,phonePage:'cargo',desktopPage:'cargo',audioEnabled:false,briefingVoice:false}
 const prefs=async patch=>{
  Object.assign(conf,patch)
  if(phone)host.send('display-prefs',conf)
  else{await page.evaluate(displayPrefs=>control({displayPrefs}),conf);await pin(conf.desktopPage)}
  await wait(270)
 }
 const closeCard=async()=>{await tap(active+' header button');await card().waitFor({state:'hidden'})}
 const close=async id=>{
  const layer=id==='tsg'?'.sl-brief':'.sl-mission-film'
  await page.waitForFunction(()=>['play',undefined].includes((StrikeBrief.current||SLMissionFilm.current)?.root.dataset.flight))
  const overflow=await visible(layer).evaluate(el=>[el.scrollLeft,el.scrollTop])
  assert.deepEqual(overflow,[0,0])
  if(id!=='tsg')await tap('.sl-mission-film')
  await tap(layer+' [data-cmd=close]')
  await page.waitForFunction(()=>!StrikeBrief.current&&!SLMissionFilm.current)
 }
 const click=async id=>{
  await film().waitFor()
  assert.equal(await film().getAttribute('data-tracked-film'),id)
  await tap(play)
  await page.waitForFunction(want=>want==='tsg'?!!StrikeBrief.current:SLMissionFilm.current?.id===want,id)
  assert.equal(await page.locator('.sl-brief:visible,.sl-mission-film:visible').count(),1)
 }
 const checkView=async()=>{
  const details=await card().evaluate(box=>{
   const elems=box.querySelectorAll('.sl-ct-title,.sl-ct-act,.sl-ct-film-note,.sl-ct-what')
   return [...elems].filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+2).map(n=>n.className)
  })
  assert.deepEqual(details,[])
 }
 let seq=70
 const task=(title,objective,extra={})=>({id:'synthetic-'+ ++seq,title,objective,giver:'互安防务',completed:1,total:4,briefSeq:seq,trackedMs:1000,...extra})
 const m=flight();m.ship.className='RSI_Polaris'
 const seat=async role=>{
  const gun=role==='Gunner'
  Object.assign(m.context,{role:gun?'GUNNER':role==='Pilot'?'PILOT':'CREW',seatName:role,op:gun?'TURRET':'FLIGHT',motion:'SEATED',turret:gun})
  await set(m)
  await wait(320)
 }
 await prefs({})
 m.contract=task('围攻奥里森','夺回九尾控制的平台')
 await seat('Pilot')
 await tap('.cargo-job')
 await card().waitFor()
 if(unit==='phone'){
  assert.equal(await film().count(),0)
  assert.match(await card().innerText(),conf.language==='en'?/Settings → Displays.*Autoplay ship tours, mission briefings and location guides on mobile/:/副屏与动画.*允许手机自动播放舰船导览、任务简报和地点介绍/)
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
   await page.setViewportSize({width,height});await wait(220)
   if(!await card().isVisible())await tap('.cargo-job')
   await card().waitFor();await checkView()
   const tip=card().locator('.sl-ct-film-note')
   await tip.scrollIntoViewIfNeeded()
   await snap(unit+'-enable-'+width)
  }
  await page.setViewportSize(home);await wait(180)
  if(!await card().isVisible())await tap('.cargo-job')
  await prefs({phoneBriefings:true})
 }
 // A manual start before 45 s consumes only that event. The detail sheet
 // survives close and the same cut remains available for an explicit replay.
 await checkView();await snap(unit+'-pilot-start')
 await click('orison');await wait(860)
 // Force a duplicate synchronously from the still-mounted task card.
 // A browser normally intercepts this tap before dispatching it at all.
 const blocked=await card().evaluate(box=>{
  const before=SLMissionFilm.current
  box.querySelector('[data-tracked-film]').click()
  return [before===SLMissionFilm.current,box.querySelector('.sl-ct-film-note').textContent]
 })
 assert.equal(blocked[0],true)
 assert.match(blocked[1],/稍后重试|Try again/)
 assert.equal(await page.locator('.sl-brief:visible,.sl-mission-film:visible').count(),1)
 await close('orison')
 assert.equal(await film().getAttribute('data-replay'),'yes')
 await snap(unit+'-pilot-replay')
 m.contract.trackedMs=45900;await set(m);await wait(240)
 assert.equal(await current(),'')
 await click('orison');await close('orison')
 delete m.contract.briefSeq;delete m.contract.trackedMs
 await set(m);assert.equal(await film().getAttribute('data-replay'),'yes')
 await click('orison');await close('orison')
 // Ordinary contracts, keywords in descriptions and terminal contracts
 // may still have maps. They must never play the previous briefing.
 m.contract=task('普通货运合约','前往奥里森之围活动区域、哈索尔和玛瑙设施')
 await set(m);assert.equal(await film().count(),0)
 for(const invalid of [{status:'failed'},{accepted:false},{tracked:false},{active:false},{finished:true},{completed:4},{endsAt:Date.now()-200}]){
  m.contract=task('需要战术打击群','掩护宁静号',invalid)
  await set(m);assert.equal(await film().count(),0,JSON.stringify(invalid))
 }
 m.contract=task('研究需要关键资源','校准地面设施')
 await set(m)
 await prefs({missionBriefings:false})
 await click('hathor')
 m.defense.hull=6;await set(m)
 assert.equal(await current(),'')
 m.defense.hull=98;await set(m);await wait(600)
 if(await card().isVisible())await closeCard()
 await prefs({missionBriefings:true,desktopPage:'auto',phonePage:'auto',qvTrigger:'off'})
 console.log(unit,'PASS manual early, replay, no 45s duplicate, session expiry, inactive and unrelated, emergency')
 m.contract=task('需要战术打击群','保护宁静号  击退来袭炮艇')
 await seat('Captain')
 const openCrew=async role=>{
   await visible('.sl-crew-console[data-seat='+role+'] .sl-crew-contract').waitFor()
   await tap('.sl-crew-contract');await card().waitFor()
   await checkView()
 }
 await visible('.sl-crew-contract').waitFor();await snap(unit+'-captain-button')
 await openCrew('captain')
 await click('tsg');await wait(900);await snap(unit+'-captain-playing');await close('tsg')
 await snap(unit+'-captain-replay')
 await closeCard()
 for(const role of ['Engineer','Torpedo']){
  await seat(role);await openCrew(role.toLowerCase())
  await click('tsg');await wait(190);await close('tsg');await closeCard()
 }
 await seat('Gunner');await tap('.fc-brief');await card().waitFor()
 await click('tsg');await wait(260);await close('tsg');await snap(unit+'-gunner-replay');await closeCard()
 console.log(unit,'PASS Captain, gunner, torpedo officer and engineer, manual-only QV')
 await prefs({qvTrigger:'contract'})
 m.contract=task('奥里森平台遭到袭击','夺回平台',{trackedMs:45100})
 await seat('Pilot');await wait(650)
 await page.waitForFunction(()=>SLMissionFilm.current?.id==='orison')
 await close('orison')
 await prefs({desktopPage:'cargo',phonePage:'cargo'});await tap('.cargo-job')
 assert.equal(await film().getAttribute('data-replay'),'yes')
 await click('orison');await close('orison');await closeCard()
 await prefs({desktopPage:'auto',phonePage:'auto'})
 const foot=walk('Main Lobby')
 foot.contract=task('约里特卷宗：海伯利安项目','查看玛瑙设施的目标')
 await set(foot);await wait(1880)
 await page.evaluate(()=>{if(document.querySelector('.sl-atlas:not([hidden])'))window.ShipAtlas?.close?.()})
 await tap('.walk-quest');await card().waitFor()
 await click('onyx')
 const wing=await page.evaluate(()=>SLMissionFilm.current.key)
 assert.ok(wing)
 await close('onyx')
 foot.contract=task('Jorrit Dossier: Onyx Personnel Files','Check the personnel wing')
 await set(foot)
 await click('onyx')
 assert.equal(await page.evaluate(()=>SLMissionFilm.current.route),'personnel')
 assert.notEqual(await page.evaluate(()=>SLMissionFilm.current.key),wing)
 await close('onyx')
 await page.setViewportSize({width:390,height:844});await wait(220);await checkView();await snap(unit+'-walk-replay')
 await page.setViewportSize(home);await closeCard()
 console.log(unit,'PASS automatic followed by manual replay and accurate Onyx mission cuts on foot')
}
