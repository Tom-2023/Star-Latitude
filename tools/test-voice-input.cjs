'use strict'
// This test does not request microphone permission. The only native helper
// invocations allowed in this harness are --probe and --check.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process')
const {create,storage,config}=require('../star-big-title-0.3.0/src/voice-service.cjs')
const {phrases,vocabulary,encode}=require('../star-big-title-0.3.0/src/voice-commands.cjs')
const {parseLanguages}=require('../star-big-title-0.3.0/src/voice-engine.cjs')
const {createDeckControl}=require('../MERIDIAN-1.2/app/src/deck-control.cjs')
const {actions}=require('../MERIDIAN-1.2/app/src/voice-guard.cjs')
const {message}=require('../MERIDIAN-1.2/app/src/renderer/v5/voice-hud.js')
const {fixture}=require('./test-replay-platform.cjs')
const method={manual:true,continuous:false,remote:false,lang:'zh',confirm:true}
const active={...method,continuous:true,remote:true}
const off={...method,manual:false};delete off.confirm
function device(opts={}){
 let stamp=0
 const jobs=new Map()
 let seq=1
 const model=fixture()
 model.control={keys:['gear','lights','vtol','lock','coupled','dooropen','doorclose','atc'],token:'1-2-3'}
 const frames=[],logs=[],feed=[],diagnostic=[],results=[],listeners=[]
 let stale=false,approved=true,latest=opts.prefs||off,modelSource=model
 const win={webContents:{send:(topic,value)=>{diagnostic.push(value);opts.notify?.(value)},isDestroyed:()=>false},isDestroyed:()=>false}
 const now=()=>stamp
 function advance(ms){
  const end=stamp+ms
  let n=0
  while(n++<500){
   const [id,item]=[...jobs].filter(([id,r])=>r.at<=end).sort((a,b)=>a[1].at-b[1].at)[0]||[]
   if(!item)break
   stamp=item.at;jobs.delete(id);item.fn()
  }
  assert.ok(n<500)
  stamp=end
 }
 const schedule=(fn,ms)=>{const id=seq++;jobs.set(id,{fn,at:stamp+ms});return id}
 const engine={
  probe:async()=>opts.languages||{zh:'zh-Hans-CN',en:'en-US'},
  listen:x=>{const job={...x,closed:false,close(){job.closed=true}};listeners.push(job);return job}
 }
 const commands=createDeckControl({read:()=>{
  if(stale)return null
  modelSource.timestamp=now();return modelSource
 },now,manual:async (...args)=>{logs.push(args);return opts.receipt||'OK'}})
 const panels=()=>({deck:commands,voiceState(){const state=service.visible();frames.push(state);opts.frame?.(state)}})
 const store={read:()=>latest,save:x=>{latest=x;results.push(x);return true}}
 const service=create({win,panels,engine,store,gameFront:opts.gameFront,interfaceLanguage:opts.interfaceLanguage,systemLanguage:opts.systemLanguage,bringDesk:opts.bringDesk,assistant:opts.assistant,announce:opts.announce,enabled:()=>approved,receive:v=>{feed.push(v)},
   now,schedule,unschedule:key=>jobs.delete(key)})
 service.start()
 async function indicate(word){
  const job=listeners.at(-1)
  assert.ok(job&&!job.closed)
  if(['ready','reject','timeout'].includes(word))job.emit(word)
  else if(word.startsWith('error:'))job.emit('error',word.slice(6))
  else{
   const phrase=phrases(job.lang,job.continuous).find(x=>x.text===word)
   if(phrase)job.emit('match',phrase)
   else job.emit('reject')
  }
  await new Promise(resolve=>setImmediate(resolve))
 }
 return {service,logs,feed,win,frames,diagnostic,results,listeners,advance,indicate,commands,model,jobs,
  setStale:x=>stale=x,stop:()=>approved=false,settings:()=>latest,swap:v=>modelSource=v}
}
if(require.main===module){
test('native offline language metadata and inert grammar objects only',t=>{
 const exe=path.resolve('star-big-title-0.3.0/build/generated/StarLatitude.Voice.exe')
 if(!fs.existsSync(exe)||process.platform!=='win32')return t.skip('Windows build host only')
 function safe(args,input=''){
  assert.ok(['--probe','--check'].includes(args[0]))
  const run=cp.spawnSync(exe,args,{windowsHide:true,input,encoding:'utf8',timeout:5000})
  assert.equal(run.status,0,run.stderr||run.stdout)
  return run.stdout
 }
 const languages=parseLanguages(safe(['--probe']))
 for(const [lang,locale] of Object.entries(languages))for(const continuous of [false,true]){
  const list=phrases(lang,continuous)
  const val=safe(['--check',locale],encode(list))
  assert.equal(val.trim(),'LIST '+list.length)
  t.diagnostic(locale+' '+(continuous?'continuous':'manual')+' '+list.length)
 }
 assert.deepEqual(parseLanguages('LANG zh-Hans-CN\nLANG en-GB\nLANG en-US\nLANG zh-Hant-TW\nLANG en-../x'),{zh:'zh-Hans-CN',en:'en-US'})
})
test('grammar is finite, identical allowlist with explicit intended directions, no automatic actions',()=>{
 assert.deepEqual(Object.keys(actions).sort(),Object.keys(vocabulary).sort())
 for(const locale of ['zh','en'])for(const always of [true,false]){
  const list=phrases(locale,always)
  assert.ok(list.length>100&&list.length<1024)
  for(const p of list){
   assert.ok(['wake','cancel',...Object.keys(actions)].includes(p.id))
   assert.ok(!p.prompt||always)
   assert.ok(p.text.length<88&&!p.text.includes('\n'))
  }
 }
 assert.ok(!phrases('en',true).some(x=>/eject|fire|target|trigger|shoot/i.test(x.text)))
 assert.ok(!phrases('zh',true).some(x=>/弹射|开火|目标|武器/.test(x.text)))
})
test('disabled, missing languages, malformed settings, unapproved calls never open an input',async()=>{
 const d=device({languages:{zh:'zh-Hans-CN'}})
 assert.equal(d.listeners.length,0)
 assert.equal(d.win.slVoiceWake,undefined)
 assert.equal((await d.service.run('read')).state.phase,'off')
 assert.equal((await d.service.run('probe')).ok,true)
 for(const bad of [null,{},off,{...method,manual:'on'},{...active,confirm:false},{...method,lang:'en'},{...method,lang:'xx'}]){
  assert.equal((await d.service.run('apply',bad)).ok,false)
 }
 assert.equal(d.service.wake('phone'),false)
 assert.equal(d.service.wake('test'),false)
 d.stop()
 assert.equal((await d.service.run('apply',active)).ok,false)
 assert.deepEqual(d.logs,[])
 assert.deepEqual(d.listeners,[])
 d.service.close()
 assert.equal(d.jobs.size,0)
})
test('manual wake closes exactly at six seconds, ignores stale callbacks and accepts one command only',async()=>{
 const d=device()
 const r=await d.service.run('apply',method)
 assert.equal(r.state.phase,'ready')
 assert.equal(d.listeners.length,0)
 assert.equal(d.win.slVoiceWake(),true)
 assert.equal(d.win.slVoiceWake(),false)
 await d.indicate('ready')
 assert.equal(d.win.slVoiceListening,true)
 d.advance(4900)
 await d.indicate('不要放下起落架')
 assert.equal(d.service.summary().reason,'confidence')
 d.advance(1099)
 assert.equal(d.service.summary().phase,'listening')
 d.advance(1)
 assert.ok(d.listeners[0].closed)
 assert.equal(d.service.summary().status,'timeout')
 d.listeners[0].emit('match',{id:'gear.down'})
 assert.deepEqual(d.logs,[])
 d.advance(2050)
 assert.equal(d.win.slVoiceWake(),true)
 await d.indicate('ready')
 await d.indicate('放下起落架')
 assert.deepEqual(d.logs,[['gear','1-2-3','voice']])
 assert.equal(d.service.summary().status,'sent')
 assert.ok(d.listeners[1].closed)
 d.listeners[1].emit('match',{id:'lights.on'})
 assert.equal(d.logs.length,1)
 await d.service.run('off')
 assert.equal(d.jobs.size,0)
 assert.equal(d.win.slVoiceWake,undefined)
})
test('turning a granted switch off revokes it immediately and cannot grant another mic mode',async()=>{
 const d=device()
 await d.service.run('apply',active)
 await d.indicate('ready')
 await d.indicate('伊森')
 const mic=d.listeners.at(-1)
 assert.equal(d.service.summary().phase,'listening')
 const turnOff=d.service.run('restrict','continuous')
 assert.ok(mic.closed)
 mic.emit('match',{id:'lights.on'})
 assert.ok((await turnOff).ok)
 assert.equal(d.listeners.length,1)
 assert.equal(d.service.summary().phase,'ready')
 assert.equal(d.settings().continuous,false)
 assert.equal(d.settings().manual,true)
 assert.equal(d.settings().remote,false)
 assert.equal(d.service.wake('phone',()=>true),false)
 assert.equal(d.service.wake('panel'),false)
 assert.equal((await d.service.run('restrict','remote')).ok,false)
 assert.equal(d.settings().manual,true)
 assert.equal(d.win.slVoiceWake(),true)
 await d.indicate('ready')
 assert.ok((await d.service.run('restrict','manual')).ok)
 assert.ok(d.listeners.at(-1).closed)
 assert.equal(d.service.summary().phase,'off')
 assert.equal(d.jobs.size,0)
 assert.equal(d.logs.length,0)
 for(const key of ['remote','continuous','lang','__proto__',null,{}]){
  assert.equal((await d.service.run('restrict',key)).ok,false)
 }
 assert.deepEqual(d.settings(),off)
 d.service.close()
})
test('revocation cannot re-open a failed input or accidentally approve pending grants',async()=>{
 const d=device()
 await d.service.run('apply',active)
 await d.indicate('ready')
 await d.indicate('error:device')
 assert.equal(d.service.summary().phase,'error')
 assert.ok((await d.service.run('restrict','manual')).ok)
 assert.equal(d.service.summary().phase,'error')
 assert.equal(d.settings().manual,false)
 assert.equal(d.settings().remote,false)
 assert.equal(d.settings().continuous,true)
 d.advance(5000)
 assert.equal(d.listeners.length,1)
 assert.ok((await d.service.run('restrict','continuous')).ok)
 assert.equal(d.service.summary().phase,'off')
 d.service.close()
})
test('disabling during a simultaneous consent check wins',async()=>{
 const d=device()
 await d.service.run('apply',method)
 const pending=d.service.run('apply',active)
 const offNow=d.service.run('restrict','manual')
 assert.equal((await pending).ok,false)
 assert.ok((await offNow).ok)
 assert.deepEqual(d.settings(),off)
 assert.equal(d.listeners.length,0)
 d.service.close()
})
test('continuous wake requires a wake word, or an explicit single utterance prefix, not arbitrary speech',async()=>{
 const d=device()
 await d.service.run('apply',{...active,manual:false})
 await d.indicate('ready')
 assert.equal(d.win.slVoiceWake,undefined)
 assert.equal(d.service.summary().phase,'standby')
 await d.indicate('放下起落架')
 assert.equal(d.logs.length,0)
 for(const phrase of ['你好','在吗','你在吗','嘿','hey','你好放下起落架','在吗放下起落架','嘿打开舱门','hey开灯']){
  await d.indicate(phrase)
  assert.equal(d.service.summary().phase,'standby',phrase)
  assert.equal(d.logs.length,0)
 }
 for(const phrase of ['伊森','依森','Eason','Eson','你好伊森','在吗伊森','嘿伊森','hey Eason','hey Eson']){
  await d.indicate(phrase)
  assert.equal(d.service.summary().phase,'listening')
  await d.indicate('取消')
  d.advance(2100)
  assert.equal(d.service.summary().phase,'standby')
 }
 await d.indicate('伊森放下起落架')
 await d.indicate('伊森打开舱门')
 assert.deepEqual(d.logs,[['gear','1-2-3','voice']])
 d.advance(2200)
 await d.indicate('伊森')
 await d.indicate('帮我开灯')
 assert.equal(d.logs.at(-1)[0],'lights')
 assert.equal(d.listeners.length,1)
 assert.ok(!JSON.stringify(d.frames).includes('1-2-3'))
 assert.ok(!JSON.stringify(d.diagnostic).includes('帮我'))
 d.service.close()
 assert.ok(d.listeners[0].closed)
})
test('receipt confirmation needs actual reported state and never confirms tower requests by time alone',async()=>{
 const d=device()
 await d.service.run('apply',method)
 d.win.slVoiceWake();await d.indicate('ready');await d.indicate('放下起落架')
 d.advance(420)
 assert.equal(d.service.summary().status,'sent')
 d.model.context.gear='DEPLOYING';d.advance(410)
 assert.equal(d.service.summary().status,'sent')
 d.model.context.gear='DEPLOYED';d.advance(350)
 assert.equal(d.service.summary().status,'confirmed')
 d.advance(1000)
 d.win.slVoiceWake();await d.indicate('ready');await d.indicate('呼叫塔台')
 d.advance(900)
 assert.equal(d.service.summary().status,'sent')
 assert.equal(d.logs.length,2)
 d.service.close()
})
test('English passive grammar never toggles a state already set and does not retry failures',async()=>{
 const d=device({receipt:'FAILED'})
 await d.service.run('apply',{...active,lang:'en'})
 await d.indicate('ready')
 await d.indicate('Eason gear up')
 assert.equal(d.service.summary().status,'unchanged')
 assert.equal(d.logs.length,0)
 d.advance(3100)
 for(const phrase of ['hello','hey','are you there','hello gear down','hey gear down','are you there gear down','gear down']){
  await d.indicate(phrase)
  assert.equal(d.service.summary().phase,'standby',phrase)
  assert.equal(d.logs.length,0)
 }
 await d.indicate('hello Eson')
 assert.equal(d.service.summary().phase,'listening')
 await d.indicate('can you lower the landing gear')
 assert.equal(d.service.summary().status,'blocked')
 d.advance(9000)
 assert.equal(d.logs.length,1)
 d.service.close()
})
test('no remote or second display can wake a microphone, not even with legacy opt-in',async()=>{
 const d=device()
 await d.service.run('apply',method)
 assert.equal(d.service.wake('phone',()=>true),false)
 await d.service.run('apply',{...method,remote:true})
 assert.equal(d.service.wake('phone',()=>false),false)
 assert.equal(d.service.wake('phone'),false)
 assert.equal(d.service.wake('phone',()=>true),false)
 assert.equal(d.service.wake('panel'),false)
 assert.equal(d.service.visible().remote,false)
 assert.equal(d.listeners.length,0)
 assert.equal(d.win.slVoiceWake(),true)
 await d.indicate('ready')
 await d.indicate('开灯')
 assert.equal(d.logs.length,1)
 d.service.close()
})
test('seat, identity, stale data, suspend and microphone change block the old input',async()=>{
 for(const why of ['stale','switch','suspend','device','blocked','menu','offline','replay','demo']){
  const d=device()
  await d.service.run('apply',active)
  await d.indicate('ready')
  await d.indicate('伊森')
  if(why==='suspend')d.service.suspend()
  if(why==='switch')d.model.ship.className='DRAK_Ironclad'
  if(why==='stale')d.setStale(true)
  if(why==='menu')d.model.context.menuOpen=true
  if(why==='blocked')d.model.control.locked=true
  if(why==='offline')d.model.context.role='CARGO'
  if(why==='device')await d.indicate('error:device')
  if(['replay','demo'].includes(why))d.model.source=why
  d.listeners[0].emit('match',{id:'gear.down'})
  d.advance(1300)
  assert.deepEqual(d.logs,[],why)
  assert.ok(d.listeners[0].closed,why)
  if(['device','suspend'].includes(why)){
   assert.equal(d.service.summary().phase,'error')
   assert.equal(d.win.slVoiceWake,undefined)
   assert.equal(d.listeners.length,1)
  }
  d.service.close()
 }
})
test('all 13 intents require fresh direction, exact role and currently authorized controls',async()=>{
 const d=device()
 const seat=d.commands.voiceSeat()
 assert.ok(seat)
 const expected={
  'gear.down':'gear','vtol.on':'vtol','coupled.off':'coupled',
  'lights.on':'lights','lock.off':'lock','atc.request':'atc'
 }
 for(const [id,key] of Object.entries(expected)){
  assert.equal(await d.commands.voice(id,seat),'sent',id)
  assert.equal(d.logs.at(-1)[0],key)
 }
 assert.equal(await d.commands.voice('door.open',seat),'blocked')
 d.model.context.doorLock='UNLOCKED'
 assert.equal(await d.commands.voice('door.open',seat),'sent')
 d.model.context.gear='DEPLOYING'
 assert.equal(await d.commands.voice('gear.up',seat),'unknown')
 d.model.context.gear='DEPLOYED'
 d.model.context.vtol='DEPLOYED'
 d.model.context.lights=true
 d.model.flight.ifcs.coupled=false
 for(const id of ['gear.up','vtol.off','lights.off','lock.on','coupled.on'])assert.equal(await d.commands.voice(id,seat),'sent')
 d.model.context.door='OPENED'
 assert.equal(await d.commands.voice('door.close',seat),'sent')
 assert.equal(await d.commands.voice('lock.on',seat),'blocked')
 assert.equal(await d.commands.voice('eject',seat),'blocked')
 d.model.quantum.state='TRAVELING'
 assert.equal(await d.commands.voice('gear.up',seat),'blocked')
 d.model.control.keys=[]
 assert.equal(await d.commands.voice('lights.off',seat),'seat')
 assert.equal(d.logs.length,13)
 d.service.close()
})
test('persisted consent has no raw audio, transcription, credentials or device identity',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'voice-consent-'))
 const store=storage(dir)
 assert.deepEqual(store.read(),off)
 assert.equal(store.save({...active,transcript:'private',serial:'device',token:'secret'}),true)
 assert.deepEqual(store.read(),config(active))
 const file=path.join(dir,'voice-input-v1.json')
 assert.doesNotMatch(fs.readFileSync(file,'utf8'),/secret|private|device|token|transcript/)
 fs.writeFileSync(file,'broken')
 assert.deepEqual(store.read(),off)
 assert.equal(message({action:'gear.down',status:'sent'},true),'Gear down · Sent')
})
}
module.exports={device,active,method,off}
