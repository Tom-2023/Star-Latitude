'use strict'
// Exercise the actual main-process sender and both real Web Audio players.
// Only mock endpoints and OfflineAudioContext. No game, network, audio device or microphone.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const src=path.resolve(__dirname,'../star-big-title-0.3.0/src')
const base=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/faults')
fs.mkdirSync(out,{recursive:true})
const bank=require(path.join(src,'alert-clips.cjs')).open(fs.mkdtempSync(path.join(out,'mix-')))
const release=fs.readFileSync(path.join(src,'release.cjs'),'utf8')
const sender=release.slice(release.indexOf("const alertPolicy=require('./alert-policy.cjs')"),release.indexOf('function watchWarnings('))
assert(sender.includes('function soundEvent(')&&sender.includes('const flightWarnings='))
const hull={className:'RSI_Polaris',type:'VEHICLE_TYPE_SPACESHIP',health:.09}
const speech=Buffer.from(bank.playback('ejectVoice',hull),'base64').subarray(0,1600*32)
assert.equal(speech.length,1600*32)
assert(bank.change('ejectVoice','clip',speech.toString('base64')))
assert(bank.change('ejectVoice','level',67))
assert(bank.change('eject','level',84))
function schedule({alarm='computer',voice='phone',balance=50,mode='normal'}={}){
 const events={computer:[],phone:[]}
 let now=0,online=mode!=='unavailable',cached
 const win={isDestroyed:()=>false,webContents:{isDestroyed:()=>false,send:(topic,p)=>{
  assert.equal(topic,'flight-alert');events.computer.push([now,p])
 }}}
 const instruments={read:()=>({units:online?['phone']:[]}),alertPhone:p=>{
  if(!online)return false
  // MobileHost compresses a previously transmitted repeating clip to a reference.
  if(p.live==='keep'&&cached===p.id&&p.pcm)p={...p,pcm:true}
  if(p.key!=='ejectVoice')cached=p.live==='keep'?p.id:null
  events.phone.push([now,p]);return true
 }}
 const options={...bank.presentation(),evacBalance:balance}
 assert(bank.change('welcomeCaptain','presentation',options))
 const env={win,instruments,quitting:false,approved:true,observedHull:hull,Buffer,clearTimeout,tray:null,bank,
  require:id=>{assert.equal(id,'./alert-policy.cjs');return require(path.join(src,id))}}
 const driver=vm.runInNewContext(sender+'\nalertBank=bank;alarmSettings={alertVolume:55};flightWarnings',env)
 const raw={vehicle:{state:{...hull}},actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}},header:{sequence:0}}
 const routes={eject:alarm,ejectVoice:voice}
 let muted
 for(;now<2490;now+=40){
  if(mode==='stale'&&now>=440)break
  if(now===840){
   if(mode==='unplug')online=false
   if(mode==='cancel'){driver.cancelVoice();routes.ejectVoice='off'}
   if(mode==='slide')assert(bank.change('welcomeCaptain','presentation',{...options,evacBalance:100}))
   if(mode==='mute'){
    muted=driver.snapshot();assert(muted&&!driver.mute(muted+1));assert(driver.mute(muted));assert(!driver.snapshot())
    assert.equal(bank.list().eject.level,84);assert.equal(bank.list().ejectVoice.level,67)
    assert.equal(bank.presentation().evacBalance,balance)
   }
  }
  if(mode==='mute'&&now===1240)raw.vehicle.state.health=.15
  if(mode==='mute'&&now===1680)raw.vehicle.state.health=.09
  raw.header.sequence++
  driver.tick(raw,routes,now)
  const length=events.phone.length+events.computer.length
  driver.tick(raw,routes,now+1)
  assert.equal(events.phone.length+events.computer.length,length,'duplicate frame')
  if(mode==='mute'&&now===1720){assert(driver.snapshot());assert(!driver.mute(muted))}
 }
 if(mode!=='stale')driver.clear()
 const pulses=events[alarm].filter(([,p])=>p.live==='keep')
 assert(pulses.length)
 for(const [t,p] of pulses){
  assert.equal(p.key,'eject');assert.equal(p.volume,46.2)
  assert.equal(p.evacBalance,mode==='slide'&&t>840?100:balance)
  const split=voice!=='off'&&voice!==alarm&&mode!=='unavailable'
  const stopped=(mode==='cancel'||mode==='unplug')&&t>=840
  const end=mode==='mute'&&t>=1680?3280:1600
  assert.equal(p.remoteVoiceMs||0,split&&!stopped?Math.max(0,end-t):0,'wrong remote voice duration at '+t)
 }
 const calls=Object.values(events).flat().filter(([,p])=>p.key==='ejectVoice'&&p.live!=='stop')
 assert.equal(calls.length,voice==='off'||mode==='unavailable'?0:mode==='mute'?2:1)
 if(calls.length)assert.equal(calls[0][1].volume,36.85)
 if(mode==='mute'){
  for(const target of ['phone','computer']){
   assert(events[target].some(([t,p])=>t===840&&p.live==='stop'))
   assert(!events[target].some(([t])=>t>840&&t<1680))
  }
 }
 if(mode==='cancel'||mode==='unplug')assert(pulses.some(([t,p])=>t===840&&!p.remoteVoiceMs),'recovery waits for old audio')
 return events
}
async function render(page,events){
 return page.evaluate(async frames=>{
  const ctx=new OfflineAudioContext(1,2800*16,16000)
  window.AudioContext=function(){return new Proxy(ctx,{get(o,k){
   if(k==='state')return 'running'
   const v=o[k];return typeof v==='function'?v.bind(o):v
  }})}
  const player=StarAlert.player(),jobs=new Map()
  for(const [at,p] of frames){if(!jobs.has(at))jobs.set(at,[]);jobs.get(at).push(p)}
  const waits=[...jobs].map(([ms,packets])=>ctx.suspend(ms/1000).then(async()=>{
   for(const p of packets)if((await player.hear(p,true))===false)throw Error('failed '+p.key)
  }))
  const output=ctx.startRendering()
  for(const job of waits){await job;await ctx.resume()}
  const data=(await output).getChannelData(0)
  player.stop()
  const rms=(a,b)=>{
   const part=data.subarray(a*16,b*16)
   return Math.sqrt(part.reduce((acc,x)=>acc+x*x,0)/part.length)
  }
  return {speaking:rms(595,805),earlyStop:rms(1210,1440),after:rms(2070,2400),silence:rms(2660,2790)}
 },events)
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const proof={engine:'OfflineAudioContext',test:'Simulated telemetry, mocked transport, real release sender and renderer',outputs:[]}
 try{
  const page=await browser.newPage()
  for(const f of ['warning-audio','cabin-audio','flight-audio','alert-tone'])await page.addScriptTag({path:path.join(base,f+'.js')})
  const normal=await render(page,schedule({voice:'off'}).computer)
  assert(normal.speaking>0&&normal.after>0)
  const near=(value,target,tolerance=.015)=>assert.ok(Number.isFinite(value)&&Math.abs(value-target)<tolerance,String(value)+' expected '+target)
  for(const [alarm,voice] of [['computer','phone'],['phone','computer']]){
   const expected=[.08,.33,.72]
   let lastVoice
   for(const balance of [0,50,100]){
    const ev=schedule({alarm,voice,balance}),r=await render(page,ev[alarm]),v=await render(page,ev[voice])
    const during=r.speaking/normal.speaking,after=r.after/normal.after
    near(during,expected[balance/50]);near(after,1);near(r.silence,0,1e-6)
    assert(v.speaking>0);if(lastVoice)near(v.speaking/lastVoice,1,.001)
    lastVoice=v.speaking
    proof.outputs.push({alarm,voice,balance,during,after,voiceRMS:v.speaking})
   }
  }
  for(const same of ['computer','phone']){
   const frames=schedule({alarm:same,voice:same})[same]
   assert.equal(frames[0][1].key,'eject')
   assert.equal(frames[1][1].key,'ejectVoice')
   const r=await render(page,frames);near(r.after/normal.after,1,.07)
   assert(r.speaking>0)
  }
  for(const mode of ['stale','unavailable','cancel','unplug','mute','slide']){
   const ev=schedule({mode,balance:0}),r=await render(page,ev.computer)
   if(mode==='stale')near(r.after,0,1e-6)
   if(mode==='unavailable')near(r.speaking/normal.speaking,1)
   if(mode==='cancel'||mode==='unplug')near(r.earlyStop/normal.earlyStop,1)
   if(mode==='mute'){
    near(r.earlyStop,0,1e-6)
    near((await render(page,ev.phone)).earlyStop,0,1e-6)
    assert(r.after>0)
   }
   if(mode==='slide')near(r.earlyStop/normal.earlyStop,.72)
   proof[mode]=r
  }
  fs.writeFileSync(path.join(out,'evac-split.json'),JSON.stringify(proof,null,2))
  console.log('PASS',proof.outputs.map(x=>[x.alarm,x.balance,x.during.toFixed(3),x.after.toFixed(3)]))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})
