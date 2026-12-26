'use strict'
const assert=require('node:assert/strict')
module.exports=async ({page,phone,host,flight,walk,set,tap,wait,snap,visible})=>{
 const paired=!!process.env.SL_REMOTE_DESKTOP,hand=phone&&!paired
 const prefix=hand?'phone':phone?'remote':'desktop'
 const state=()=>page.evaluate(()=>({tour:CommandTour.state(),film:SLMissionFilm.current?.id||null,route:SLMissionFilm.current?.route||null,qv:!!StrikeBrief.current,crew:!!document.querySelector('.sl-crew-console:not([hidden])'),can:StarDisplay.boot,showing:ShipBoot.presenting}))
 const conf={boot:0,desktopPage:'auto',captainTour:true,language:'zh'}
 const pref=async values=>{
  Object.assign(conf,values)
  if(phone)host.send('display-prefs',conf)
  else await page.evaluate(v=>control({displayPrefs:v}),conf)
  await wait(220)
 }
 const queue=async key=>{
  if(phone)host.send('brief',{key,full:true})
  else await page.evaluate(k=>control({brief:k}),key)
 }
 const finish=async()=>{await page.evaluate(()=>{SLMissionFilm.clear();StrikeBrief.clear()});await wait(300)}
 const m=flight()
 await pref({})
 m.context.power={main:false,engine:true}
 await set(m)
 await wait(3010);assert.equal((await state()).tour.active,false,'engine without power')
 m.context.power={main:true,engine:false}
 await set(m)
 await wait(1950);assert.equal((await state()).tour.active,false,'not before 3 s')
 await wait(1250)
 if(hand)assert.equal((await state()).tour.active,false)
 else {
  assert.equal((await state()).tour.role,'pilot',JSON.stringify(await state()))
  await wait(1300);await snap(prefix+'-tour-pilot-live')
  await tap('.sl-captain-skip');await wait(1670)
  assert.equal((await state()).tour.active,false,'skip')
 }
 Object.assign(m.context,{role:'CREW',op:'FLIGHT',seatName:'Captain'})
 await set(m);await wait(420)
 assert.equal((await state()).crew,true)
 await tap('.sl-station-tabs button:nth-child(3)')
 const view=()=>page.locator('.sl-station-tabs button').evaluateAll(nodes=>nodes.map(b=>[b.className,b.getAttribute('aria-pressed')]))
 const shown=await view()
 m.context.seatName='';m.context.op='COMBAT'
 await set(m);await wait(420)
 assert.equal((await state()).crew,true,'sparse captain')
 assert.deepEqual(await view(),shown,'keeps tab')
 m.context.seatName='Captain';await set(m)
 await wait(1880)
 if(hand)assert.equal((await state()).tour.active,false)
 else {
  assert.equal((await state()).tour.role,'captain',JSON.stringify(await state()))
  await wait(1230);await snap(prefix+'-tour-captain-live')
 }
 m.defense.hull=6
 await set(m)
 assert.equal((await state()).tour.active,false,'yield to emergency')
 m.defense.hull=95;await set(m);await wait(650)
 assert.equal((await state()).crew,true)
 await pref({pilotTour:false,captainTour:false})
 m.context.role='PILOT';m.context.seatName='Pilot';await set(m)
 await page.waitForFunction(()=>!document.querySelector('.sl-crew-console:not([hidden])'),null,{timeout:1900});assert.equal((await state()).crew,false,'verified seat change')
 assert.deepEqual(await page.evaluate(()=>[
   SLStories.eligible('onyx',{contract:{id:'X',title:'Jorrit Dossier: Onyx Personnel Files',completed:1,total:1}}),
   SLStories.eligible('orison',{contract:{id:'X',title:'Something on Orison'}}),
   SLStories.eligible('orison',{contract:{id:'X',title:'Siege of Orison'}}),
   SLStories.eligible('hathor',{contract:{id:'X',title:'需要研究资源'}}),SLStories.eligible('nyx',{}),
   SLStories.eligible('onyx',{contract:{id:'X',title:'Jorrit Dossier: Onyx Personnel Files'}})
 ]),[false,false,!hand,!hand,!hand,!hand])
 if(hand){
  await queue('nyx');await wait(570);assert.equal((await state()).film,null,'no phone fallback')
  await pref({phoneBriefings:true})
 }
 await queue('nyx');await wait(1350)
 assert.equal((await state()).film,'nyx',JSON.stringify(await state()))
 await snap(prefix+'-arrival-nyx')
 if(hand){
   await pref({phoneBriefings:false});await wait(250);assert.equal((await state()).film,null)
   await pref({phoneBriefings:true})
 }
 await finish()
 m.contract={id:'456',title:'Jorrit Dossier: Onyx Personnel Files',completed:0,total:2,briefSeq:1,trackedMs:41800}
 await set(m);await queue('onyx');await wait(450);assert.equal((await state()).film,null,'arrival must not bypass timer')
 m.contract.trackedMs=45100;await set(m);await wait(980)
 assert.equal((await state()).route,'personnel',JSON.stringify(await state()))
 m.defense.hull=4;await set(m);assert.equal((await state()).film,null,'emergency priority')
 m.defense.hull=93;m.contract={id:'982',title:'奥里森平台遭到袭击\\n[奥里森之围]',briefSeq:2,trackedMs:45100};await set(m);await wait(780)
 await wait(1200);assert.equal((await state()).film,'orison',JSON.stringify(await state()))
 await finish()
 m.contract={id:'983',title:'研究需要关键资源',briefSeq:3,trackedMs:45100};await set(m);await wait(1190);assert.equal((await state()).film,'hathor')
 await finish()
 await pref({qvTrigger:'contract'})
 const q=()=>page.evaluate(()=>['Intersec_TSG_Group_Title_001','Seeking Tactical Strike Group','Enemy Patrol'].map(title=>SLStories.eligible('tsg',{contract:{id:'554',title}})))
 assert.deepEqual(await q(),[true,true,false])
 m.contract={id:'778',title:'Seeking Tactical Strike Group',briefSeq:4,trackedMs:45000}
 await set(m);await wait(1200);assert.ok((await state()).qv,JSON.stringify(await state()))
 await finish()
 await pref({qvTrigger:'arrival'})
 m.contract={};await set(m)
 assert.deepEqual(await q(),[true,true,true])
 await pref({qvTrigger:'off'})
 assert.deepEqual(await q(),[false,false,false])
 assert.equal((await state()).tour.active,false)
 console.log('PASS',prefix,'3 s power, role persistence, captain, pilot, emergency, five mission triggers, phone opt-in, QV modes')
}