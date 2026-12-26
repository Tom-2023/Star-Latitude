'use strict'
// One isolated replay of the production instrument pages, including native MP3 decode.
// A synthetic gesture enables the test document, never the real device speaker or mic.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/audio-master')
fs.mkdirSync(out,{recursive:true})
process.env.SL_LOCAL_SUITE='stories'
process.env.SL_QA_CAPTURE=out
process.env.TEMP=process.env.TMP=out
require('./check-stories.cjs')
require.cache[require.resolve('./check-stories.cjs')].exports=async({page,phone,host,wait})=>{
 const id=phone?process.env.SL_REMOTE_DESKTOP?'remote':'phone':'desktop',hand=id==='phone'
 const settings={phoneBriefings:true,desktopPage:'auto',language:'zh',boot:0,tourVoice:true,briefingVoice:true,audioEnabled:true,tourVolume:41}
 const apply=async part=>{
  Object.assign(settings,part)
  if(phone)host.send('display-prefs',settings)
  else await page.evaluate(v=>control({displayPrefs:v}),settings)
  await wait(220)
  assert.deepEqual(await page.evaluate(()=>window.latitudePrefs.audioEnabled),settings.audioEnabled,id+' effective master')
 }
 await apply({})
 await page.evaluate(()=>{
  const Native=window.Audio
  window.sounds=[]
  window.Audio=function(...args){const a=new Native(...args);window.sounds.push(a);return a}
  localStorage.removeItem('sl.brief.voice.1')
 })
 const read=()=>page.evaluate(()=>{
  const el=window.sounds.at(-1),btn=document.querySelector('[data-cmd=voice]')
  return {n:sounds.length,paused:!el||el.paused,src:el?.src?.split('/').pop(),t:el?.currentTime,blocked:btn?.disabled,on:btn?.getAttribute('aria-pressed'),saved:localStorage.getItem('sl.brief.voice.1')}
 })
 const playing=async reason=>{
  for(let i=0;i<35;i++){
   const a=await read()
   if(!a.paused&&a.t>.03)return a
   await wait(85)
  }
  throw Error(reason+': '+id+' '+JSON.stringify(await read()))
 }
 const stop=async()=>{
  await page.evaluate(()=>{SLMissionFilm.clear();StrikeBrief.clear();CommandTour.stop('test')})
  await wait(210)
  assert((await read()).paused)
 }
 const mount=async key=>{
  const ok=await page.evaluate(k=>k==='tsg'?!!StrikeBrief.mount(document.body,{small:window.latitudeUnit==='phone',steady:true}):k==='tour'?!!CommandTour.play({ship:'polaris',role:'captain',device:'desktop',motion:false}):!!SLMissionFilm.mount(document.body,{id:k,steady:true}),key)
  assert.ok(ok,'mount '+key+' '+id)
 }
 for(const kind of ['nyx','tsg',...(hand?[]:['tour'])]){
  const key=kind==='tour'?'tourVoice':'briefingVoice'
  await mount(kind)
  const before=await playing(kind+' new installation')
  await apply({audioEnabled:false})
  let status=await read()
  assert(status.paused,JSON.stringify(status))
  if(kind!=='tour')assert(status.blocked&&status.on==='false')
  assert.equal(status.saved,null)
  await wait(465)
  assert((await read()).paused)
  await apply({audioEnabled:true})
  const resumed=await playing(kind+' master restore')
  assert(resumed.t>before.t+.3,JSON.stringify({before,resumed}))
  await apply({[key]:false})
  assert((await read()).paused,kind+' should pause after category mute')
  await apply({audioEnabled:false})
  await apply({audioEnabled:true})
  assert((await read()).paused,kind+' should remain muted after master toggle')
  await apply({[key]:true})
  await playing(kind+' category restore')
  await stop()
  console.log(id,kind,'PASS mute/restore, source',resumed.src)
 }
 await page.evaluate(()=>localStorage.setItem('sl.brief.voice.1','off'))
 await mount('tsg')
 await wait(550)
 await apply({audioEnabled:false})
 await apply({audioEnabled:true})
 const silent=await read()
 assert(silent.paused&&silent.saved==='off'&&silent.on==='false'&&!silent.blocked,JSON.stringify(silent))
 await stop()
 await page.evaluate(()=>localStorage.removeItem('sl.brief.voice.1'))
 await apply({audioEnabled:false})
 await mount('nyx')
 await wait(720)
 assert((await read()).paused)
 await apply({audioEnabled:true})
 await playing('started while muted')
 await stop()
 assert(await page.evaluate(()=>sounds.every(a=>a.paused&&!a.hasAttribute('src'))))
 console.log('PASS',id,'no local override, no detached audio')
}
require('./test-live-display.cjs')
