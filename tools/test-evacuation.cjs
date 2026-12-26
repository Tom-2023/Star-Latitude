'use strict'
// Simulated game state. Route the production policy and actual WAVs through
// the browser's offline audio graph. Never open a real device or change its volume.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const policy=require('../star-big-title-0.3.0/src/alert-policy.cjs')
const voices=require('../star-big-title-0.3.0/src/boarding-voices.cjs')
const {open}=require('../star-big-title-0.3.0/src/alert-clips.cjs')
const deck=require('../MERIDIAN-1.2/app/src/renderer/v5/ship-layouts.js')
const out=path.resolve('out/qa1226/evac-r3'),r=path.resolve('MERIDIAN-1.2/app/src/renderer')
fs.mkdirSync(out,{recursive:true})
const dir=fs.mkdtempSync(path.join(out,'offline-')),bank=open(dir)
const make=className=>({className,type:'VEHICLE_TYPE_SPACESHIP',health:.09})
function config(o){
 const expect={...voices.defaults,...o}
 assert(bank.change('welcomeCaptain','presentation',expect))
 assert.deepEqual(open(dir).presentation(),expect)
}
function track(className='RSI_Polaris',duration=46500,opt={},timing='normal'){
 const hull=make(className),schedule=[],state=[],paths={eject:'computer',ejectVoice:'computer'},hello=bank.announcement('ejectVoice',hull)
 let now=0,prev,mutedId=0
 const d=policy.driver(p=>{
  let pcm=p.live==='stop'?undefined:bank.playback(p.key,hull)
  if(p.live==='keep'&&p.id===prev)pcm=true
  if(p.live==='keep')prev=p.id
  schedule.push({time:now,...p,pcm,evacBalance:bank.presentation().evacBalance,volume:p.live==='stop'?0:78})
  return true
 },{duration:()=>Buffer.byteLength(hello.pcm,'base64')/32,mode:()=>bank.presentation().evacMode,changed:id=>state.push([now,id])})
 const input={vehicle:{state:hull},actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}},header:{sequence:0}}
 for(;now<duration;now+=50){
  input.header.sequence++
  if(timing==='mute'&&now===2700){mutedId=d.snapshot();assert(mutedId);assert(!d.mute(mutedId+1));assert(d.mute(mutedId))}
  if(timing==='mute'&&now===3700)hull.health=.14
  if(timing==='mute'&&now===6100)hull.health=.15
  if(timing==='mute'&&now===7100)hull.health=.10
  if(timing==='mute'&&now===7200){assert(!d.mute(mutedId));assert(d.snapshot())}
  if(timing==='lost'&&now===2450)input.vehicle=null
  if(timing==='menu'&&now===3550)input.game={menuOpen:true}
  if(timing==='walk'&&now===2200)input.actor.state.locomotion='ACTOR_LOCOMOTION_STATE_ON_FOOT'
  if(timing==='repair'&&now===4400)hull.health=.15
  if(timing==='switch'&&now===3200)input.vehicle.state=make('ANVL_Carrack')
  const conf={...paths,...opt}
  d.tick(input,conf,now);d.tick(input,conf,now+1)
 }
 d.clear()
 const count=schedule.filter(p=>p.key==='ejectVoice'&&!p.live)
 return {schedule,state,count,clip:hello.clip,cues:hello.cues,duration}
}
function verify(){
 const tested=deck.rows.filter(row=>row.kind==='ship'),stats={}
 for(const row of tested){
  const ship={nameEn:row.name,type:'VEHICLE_TYPE_SPACESHIP'}
  const b=voices.bank(ship);stats[b.voice]=(stats[b.voice]||0)+1
  for(const effect of ['pa','radio']){
   const v=voices.make('ejectVoice',ship,{...voices.defaults,effect})
   assert.equal(v.effect,effect)
   assert.equal(v.voice,b.voice)
   assert(v.cues.length>=2&&v.cues.at(-1).until<=Buffer.byteLength(v.pcm,'base64')/32+1)
   assert(Buffer.byteLength(v.pcm,'base64')<=320000)
   if(/reclaimer/i.test(row.id))assert.equal(v.voice,'robot')
  }
 }
 const known=path.resolve('out/qa1226/tour-broadcast-scope.json')
 if(fs.existsSync(known)){
  const f=JSON.parse(fs.readFileSync(known))
  for(const row of f.rows)for(const sh of [{name:row.zh},...row.classes.map(make)]){
   if(f.eligible.includes(row.id))assert(voices.bank(sh).multi,JSON.stringify(sh))
   if(f.passenger.includes(row.id))assert(voices.bank(sh).touring,JSON.stringify(sh))
  }
 }
 for(const name of ['ORIG_400i','ORIG_600i','ORIG_890Jump','RSI_Constellation_Phoenix','ARGO_MPUV_Transport','CRUS_Spirit_E1']){
  assert(voices.bank(make(name)).touring,name)
  assert.equal(bank.playback('eject',make(name)),voices.sample('evac-cabin'))
 }
 for(const name of ['DRAK_Ironclad_Assault','ORIG_325a','AEGS_RecLaimer','RSI_Polaris'])assert(!voices.bank(make(name)).touring,name)
 assert.equal(bank.playback('eject',make('RSI_Polaris')),voices.sample('navy-b'))
 assert.equal(bank.playback('eject',make('DRAK_Ironclad')),voices.sample('evac-general'))
 for(const type of ['AEGS_Reclaimer','DRAK_Ironclad'])assert(['robot','professor'].includes(voices.bank(make(type),{...voices.defaults,voice:'female'}).voice))
 assert(!bank.change('welcomeCaptain','presentation',{...voices.defaults,evacMode:'bad'}))
 const legacy=voices.options({voice:'factory',effect:'auto',subtitles:true})
 assert.equal(legacy.evacMode,'three')
 assert.equal(legacy.evacBalance,50)
 for(const b of [-1,101,30.5,'50',false,NaN,null])assert(!bank.change('welcomeCaptain','presentation',{...legacy,evacBalance:b}))
 const preview=bank.evacPreview(make('RSI_Polaris'),61)
 assert.deepEqual(preview.map(q=>[q.key,q.volume]),[['eject',61],['ejectVoice',61]])
 assert(!bank.evacPreview(make('RSI_Polaris'),0))
 for(const b of [0,50,100])config({evacBalance:b})
 config({})
 const normal=track()
 assert.equal(normal.count.length,3);assert.equal(normal.schedule.at(-2).live,'stop')
 assert(normal.schedule.filter(p=>p.live==='keep').at(-1).time>45000)
 config({evacMode:'loop'});assert(track().count.length>4)
 config({evacMode:'40s'});const timer=track();assert.equal(timer.count.length,3)
 assert.equal(timer.schedule.at(-1).time,40000)
 assert.equal(timer.state.at(-1)[1],0)
 config({})
 const a=track(undefined,9000,{},'mute')
 assert.deepEqual(a.count.map(p=>p.time),[0,7100])
 assert.equal(a.schedule.filter(p=>p.time>2700&&p.time<7100).length,0)
 for(const [k,t] of Object.entries({lost:2450,walk:2200,menu:3550,repair:4400})){
  const q=track(undefined,8000,{},k);assert.equal(q.schedule.at(-1).time,t);assert.equal(q.schedule.at(-1).live,'stop')
 }
 assert.deepEqual(track(undefined,5000,{},'switch').count.map(p=>p.time),[0,3200])
 assert(!track(undefined,15000,{ejectVoice:'off'}).count.length)
 assert(!track(undefined,15000,{eject:'off'}).schedule.some(p=>p.key==='eject'))
 assert(!track(undefined,5000,{eject:'off',ejectVoice:'off'}).schedule.length)
 return {ships:tested.length,profiles:stats,normal:normal.count.map(p=>p.time),muted:a.state,cutoff:timer.state}
}
function wav(file,samples){
 const n=samples.length,b=Buffer.alloc(44+n*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40)
 let peak=0;for(let i=0;i<n;i++){peak=Math.max(peak,Math.abs(samples[i]));b.writeInt16LE(samples[i],44+i*2)}
 assert(peak<32767&&peak>600);fs.writeFileSync(path.join(out,file+'.wav'),b)
}
async function render(page,track){
 const ev=track.schedule.map(({time,...msg})=>[time,msg])
 const base=await page.evaluate(async({ev,length})=>{
  const ctx=new OfflineAudioContext(1,Math.ceil(length*16),16000)
  window.AudioContext=function(){
   // Offline suspend is our sample clock. The client should see an unlocked device.
   return new Proxy(ctx,{get(target,key){
    if(key==='state')return 'running'
    const value=target[key]
    return typeof value==='function'?value.bind(target):value
   }})
  }
  const p=StarAlert.player()
  const jobs=new Map()
  for(const [time,data] of ev)if(time<length){
   if(!jobs.has(time))jobs.set(time,[])
   jobs.get(time).push(data)
  }
  let errors=0
  const waits=[...jobs].map(([t,list])=>ctx.suspend(t/1000).then(async()=>{
   for(const msg of list)if(await p.hear(msg,true)===false)errors++

  }))
  // OfflineAudioContext is suspended deliberately for each frame; resume() inside
  // the renderer should never advance this test clock before a packet is queued.
  const resume=ctx.resume.bind(ctx)
  const real=ctx.startRendering()
  for(const job of waits){await job;await resume()}
  const audio=await real;if(errors)throw Error('playback '+errors)
  const a=audio.getChannelData(0),pcm=new Int16Array(a.length)
  for(let i=0;i<a.length;i++){if(!Number.isFinite(a[i])||Math.abs(a[i])>=1)throw Error('peak');pcm[i]=Math.round(a[i]*32767)}
  const bytes=new Uint8Array(pcm.buffer)
  let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(s)
 },{ev,length:track.duration+450})
 return new Int16Array(Uint8Array.from(Buffer.from(base,'base64')).buffer)
}
async function run(){
 const stats=verify(),clips=[]
 console.log(stats)
 if(process.argv.includes('--quick'))return
 const browser=await chromium.launch({executablePath:process.env.SL_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  const page=await browser.newPage()
  for(const f of ['warning-audio','cabin-audio','flight-audio','alert-tone'])await page.addScriptTag({path:path.join(r,'v5',f+'.js')})
  for(const [id,hull,voice,effect] of [['nourish','ORIG_890Jump'],['anchor','RSI_Polaris'],['precision','AEGS_Idris_M','precision'],['professor','DRAK_Ironclad'],['robot','AEGS_Reclaimer'],['horizon','RSI_Galaxy'],['radio','AEGS_Gladius','anchor','radio']]){
   config({voice:voice||'factory',effect:effect||'auto'})
   const t=track(hull,11000)
   const single=track(hull,t.count[1].time-140)
   const x=await render(page,single)
   wav(id,x)
   clips.push(Buffer.from(x.buffer));console.log(id,single.clip,single.duration)
   if(id==='nourish'||id==='anchor'){
    const q=track(hull,32400)
    const live=await render(page,q)
    const level=(a,b)=>live.slice(a*16,b*16).some(n=>Math.abs(n)>140)
    assert(level(27000,32000));assert(!level(32600,32800))
    wav(id+'-3x',live)
   }
  }
  wav('all',new Int16Array(Uint8Array.from(Buffer.concat(clips)).buffer))
  const mixes=[]
  for(const balance of [0,50,100]){
   config({evacBalance:balance})
   const t=track('RSI_Polaris',10000),sample=track('RSI_Polaris',t.count[1].time-140)
   const renderMix=await render(page,sample)
   wav('balance-'+balance,renderMix);mixes.push(Buffer.from(renderMix.buffer))
   if(balance===50){
    const legacy=await render(page,{...sample,schedule:sample.schedule.map(({evacBalance,...p})=>p)})
    // OfflineAudioContext dispatches onended on the UI thread, so the first
    // release block may vary. Check *all* samples during the call, then
    // independently verify the recovered siren while the lease is still live.
    const spoken=Buffer.byteLength(sample.count[0].pcm,'base64')/2
    assert(spoken>60000)
    for(const prev of [Buffer.from(legacy.buffer),clips[1]]){
     assert.equal(mixes[1].length,prev.length)
     assert(mixes[1].subarray(0,spoken*2).equals(prev.subarray(0,spoken*2)),'legacy and centre must match during speech')
    }
   }
  }
  assert.notDeepEqual(mixes[0],mixes[1]);assert.notDeepEqual(mixes[1],mixes[2])
  const signal=(buf,from,to)=>new Int16Array(buf.buffer,buf.byteOffset+32000*from,16000*(to-from))
  const rms=(buf,a,b)=>Math.sqrt(signal(buf,a,b).reduce((s,n)=>s+n*n,0)/(16000*(b-a)))
  const probe=[]
  for(const balance of [0,50,100]){
   config({evacBalance:balance})
   const hold=track('RSI_Polaris',13000)
   hold.schedule=hold.schedule.filter(p=>p.key!=='ejectVoice'||!p.time||p.live==='stop')
   const buf=Buffer.from((await render(page,hold)).buffer)
   probe.push([rms(buf,1,6),rms(buf,10,12)])
  }
  assert(probe[0][0]<probe[1][0]&&probe[1][0]<probe[2][0],JSON.stringify(probe))
  assert(probe.every(([,r])=>r>100&&Math.abs(r-probe[1][1])<.1),JSON.stringify(probe))
  console.log('RMS speech mix / continuing alarm',probe)
  wav('balance-demo',new Int16Array(Uint8Array.from(Buffer.concat(mixes)).buffer))
  config({})
  const muted=await render(page,track('RSI_Polaris',5500,{},'mute'))
  assert(!muted.slice(3000*16).some(x=>x!==0));wav('muted',muted)
  fs.writeFileSync(path.join(out,'stats.json'),JSON.stringify(stats,null,2))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
