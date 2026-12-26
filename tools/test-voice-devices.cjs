'use strict'
// Offline model. No real microphone access or game input. The Windows-only
// integration uses metadata and in-memory digital silence, never a device.
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const cp=require('node:child_process')
const {windowsEngine,validInput}=require('../star-big-title-0.3.0/src/voice-engine.cjs')
const {create,config}=require('../star-big-title-0.3.0/src/voice-service.cjs')
const grammar=require('../star-big-title-0.3.0/src/voice-commands.cjs')
const bank=require('../star-big-title-0.3.0/src/boarding-voices.cjs')
const audio=require('../star-big-title-0.3.0/src/alert-clips.cjs')
const route=require('../star-big-title-0.3.0/src/alert-policy.cjs')
const key='b'.repeat(64),pending=()=>new Promise(r=>setImmediate(r))
const off={lang:'zh',continuous:false,manual:false,remote:false}
const req={...off,continuous:true,manual:true,confirm:true}
function lab(prefs=off){
 let screen={},clock=12000,acked=0,voice=[],tests=[],h='seat-A',panel=[],mode='off',service,source,token=0
 const jobs=new Map()
 function advance(ms){const target=clock+ms
  for(let i=0;i<300;i++){
   const next=[...jobs].filter(([id,x])=>x.at<=target).sort((a,b)=>a[1].at-b[1].at)[0]
   if(!next)break
   jobs.delete(next[0]);clock=next[1].at;next[1].fn()
  }
  clock=target
 }
 const status=()=>({phase:mode,available:true,level:0})
 function setMode(newMode,data){mode=newMode;source?.onState({...status(),...data})}
 const phone={open:async args=>{source=args;setMode('pairing');return status()},close(){setMode('off')},
  listen(on){if(mode==='off'||mode==='pairing')return false;setMode(on?'streaming':'ready');return true},
  test(on){setMode(on?'test':'ready');return true},status}
 const listeners=[],engine={devices:async()=>[{id:key,name:'Mic • Desk',default:true}],probe:async()=>({zh:'zh-CN'}),
  selected:(input,lang)=>validInput(input)&&lang==='zh',meter(input,emit){
   let x={input,emit,close(){x.stopped=true}};tests.push(x);return x},
  listen(opts){const x={...opts,bytes:0,feed(p){this.bytes+=p.length;return true},close(){x.stopped=true}};listeners.push(x);return x}}
 const desk={deck:{voiceSeat:()=>h,voice:async(...args)=>{voice.push(args);return 'sent'}},phoneMic:phone,voiceState:x=>panel.push(x)}
 service=create({win:{isDestroyed:()=>false,webContents:{isDestroyed:()=>false,send:(_,s)=>screen=s}},
  panels:()=>desk,receive:()=>{},enabled:()=>true,store:{read:()=>prefs,save:p=>{prefs=p;return true}},engine,announce:()=>acked++,
  schedule:(fn,ms)=>{const k=++token;jobs.set(k,{fn,at:clock+ms});return k},unschedule:x=>jobs.delete(x),now:()=>clock})
 service.start()
 return {service,tests,listeners,advance,voice,engine,phone,panel,setMode,acked:()=>acked,get:()=>screen,source:()=>source,prefs:()=>prefs,seat:s=>h=s}
}
test('test without consent to recognition, silent timeout and selected device only',async()=>{
 const d=lab(),{run}=d.service
 assert.equal((await run('devices')).devices[0].id,key)
 for(const key of ['','any','B'.repeat(64),null,'default\n',42,'--listen']){
  assert(!(await run('testMic',key)).ok)
  assert.equal(config({...req,input:key}),null)
 }
 assert.equal((await run('testMic','phone')).reason,'offline')
 assert((await run('testMic',key)).ok)
 assert.equal(d.tests[0].input,key)
 assert(!d.service.wake('key'))
 d.tests[0].emit('level',.5)
 assert(d.get().meter.level>86)
 d.tests[0].emit('level',0)
 assert.equal(d.get().meter.level,0)
 assert.equal((await run('testMic','default')).reason,'busy')
 assert.equal(d.get().meter.peak,93)
 d.advance(9999)
 assert.equal(d.tests[0].stopped,undefined)
 d.advance(1);await pending()
 assert(d.tests[0].stopped);assert.equal(d.listeners.length,0)
 assert.equal(d.get().phase,'off');assert.deepEqual(d.prefs(),off)
 assert.deepEqual(d.voice,[])
 assert(!JSON.stringify(d.panel).includes(key))
 d.service.close()
})
test('mic change pauses existing recognizer, drops stale events, answers once and closes cleanly',async()=>{
 const d=lab(),{run}=d.service
 assert.equal((await run('apply',{...req,input:'c'.repeat(64)})).reason,'device')
 assert((await run('apply',{...req,input:key})).ok)
 const old=d.listeners[0];assert.equal(old.input,key);old.emit('ready')
 old.emit('match',{id:'wake'});old.emit('match',{id:'wake'});old.emit('reject')
 assert.equal(d.acked(),1)
 assert((await run('testMic','default')).ok)
 old.emit('match',{id:'gear.down',prompt:true});assert.deepEqual(d.voice,[])
 assert(old.stopped);assert(!d.service.wake('panel'))
 await run('stopTest');await pending()
 assert(d.tests[0].stopped)
 assert.equal(d.listeners.length,2)
 const fresh=d.listeners[1];fresh.emit('ready');assert.equal(fresh.input,key)
 fresh.emit('match',{id:'coupled.off',prompt:true});await pending()
 assert.equal(d.acked(),1);assert.equal(d.voice.length,1)
 await run('testMic',key)
 await run('off');d.advance(20000);await pending()
 assert.equal(d.get().phase,'off');assert(d.tests[1].stopped);assert.equal(d.listeners.length,2)
 await run('testMic',key);d.service.suspend()
 assert(d.tests[2].stopped);assert.equal(d.get().phase,'off')
 d.service.close()
})
test('returns to standby once at 800 ms after an accepted instruction, never after revocation or a seat change',async()=>{
 for(const variant of ['two','one','off','seat','test','manual']){
  const d=lab(),{run}=d.service
  assert((await run('apply',{...req,continuous:variant!=='manual'})).ok)
  if(variant==='manual')assert(d.service.wake('key'))
  const a=d.listeners[0];a.emit('ready')
  if(variant==='two')a.emit('match',{id:'wake'})
  const first=['two','manual'].includes(variant)?1:0
  assert.equal(d.acked(),first)
  d.advance(1500)
  a.emit('match',{id:'gear.up',prompt:!first});await pending()
  assert.equal(d.voice.length,1)
  d.advance(799);assert.equal(d.acked(),first)
  if(variant==='off')await run('off')
  if(variant==='seat')d.seat('new')
  if(variant==='test')await run('testMic','default')
  d.advance(1)
  const total=['off','test','seat'].includes(variant)?first:first+1
  assert.equal(d.acked(),total,variant)
  d.advance(8000);assert.equal(d.acked(),total)
  d.service.close()
 }
})
test('paired Android source, test level only, foreground loss, no PC fallback',async()=>{
 const d=lab(),{run}=d.service
 assert.equal((await run('apply',{...req,input:'phone'})).reason,'offline')
 assert((await run('phoneLink')).ok);d.setMode('ready')
 assert((await run('testMic','phone')).ok)
 d.setMode('test',{level:.3});assert(d.get().meter.level>0)
 d.source().onPcm(Buffer.alloc(1280));assert.equal(d.listeners.length,0)
 await run('stopTest')
 assert((await run('apply',{...req,input:'phone'})).ok)
 const f=d.listeners.at(-1);assert.equal(f.input,'phone')
 f.emit('ready');assert.equal(d.phone.status().phase,'streaming')
 d.source().onPcm(Buffer.alloc(1280));assert.equal(f.bytes,1280)
 f.emit('match',{id:'wake'});assert.equal(d.acked(),1)
 assert((await run('testMic','phone')).ok)
 d.source().onPcm(Buffer.alloc(1280));assert.equal(f.bytes,1280)
 assert.equal(d.phone.status().phase,'test')
 d.advance(10001);await pending()
 const next=d.listeners.at(-1);assert.notEqual(next,f)
 next.emit('ready');assert.equal(d.phone.status().phase,'streaming')
 d.seat('B');d.source().onPcm(Buffer.alloc(1280));assert.equal(next.bytes,0)
 d.setMode('off',{reason:'disconnected'});assert(next.stopped)
 assert.equal(d.get().phase,'error');assert(!d.service.wake('test'))
 d.advance(3000);assert(d.listeners.every(x=>x.input==='phone'))
 d.service.close();assert(!d.source().authorized())
})
test('six authentic replies, original ship choice, independent routing, volume and import',()=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ack-'))
 const clips=audio.open(dir)
 assert.equal(route.factory().easonAck,'computer')
 const hashes=new Set()
 for(const [className,voice]of Object.entries({RSI_Polaris:'anchor',ANVL_Hornet_F7C:'precision',MISC_Hull_C:'horizon',ORIG_890Jump:'nourish',DRAK_Ironclad:'professor',AEGS_Reclaimer:'robot'})){
  const ship={className,role:className.startsWith('ANVL')?'Fighter':undefined}
  const reply=clips.announcement('easonAck',ship)
  assert.equal(reply.voice,voice);assert.equal(reply.voice,bank.bank(ship).voice)
  const bytes=Buffer.from(reply.pcm,'base64')
  assert(bytes.length/32>=800&&bytes.length/32<2000)
  assert.equal(reply.cues[0].en,'Standing by.')
  hashes.add(reply.pcm.slice(0,2048))
 }
 assert.equal(hashes.size,6)
 assert(clips.change('easonAck','level',0))
 assert.equal(clips.active(route.factory()).easonAck,'off')
 const pcm=Buffer.alloc(12800,4).toString('base64')
 assert(clips.change('easonAck','clip',pcm));assert.equal(clips.playback('easonAck'),pcm)
})
test('Windows device enumeration, offline grammar and bounded silent PCM input',async t=>{
 const exe=path.resolve('star-big-title-0.3.0/build/generated/StarLatitude.Voice.exe')
 if(process.platform!=='win32'||!fs.existsSync(exe))return t.skip()
 const engine=windowsEngine(false)
 const list=await engine.devices()
 assert(list.every(x=>validInput(x.id)&&x.name));assert(list.filter(x=>x.default).length<=1)
 await engine.probe();const pcm=engine.inspect()
 t.diagnostic('endpoints '+list.length+', PCM '+JSON.stringify(pcm))
 for(const [lang,tag] of Object.entries(pcm)){
  for(const cont of [true,false]){
   const list=grammar.phrases(lang,cont)
   const x=cp.spawnSync(exe,['--check-input',tag,'phone'],{encoding:'utf8',input:grammar.encode(list),windowsHide:true,timeout:5000})
   assert.equal(x.stdout.trim(),'LIST '+list.length)
  }
  await new Promise((resolve,reject)=>{
   let task,n=0
   const timer=setTimeout(()=>{task.close();reject(Error('No ready'))},4000)
   task=engine.listen({input:'phone',lang,locale:tag,continuous:true,emit(k,v){
    if(k==='ready'){
     const pace=setInterval(()=>{
      if(!task.feed(Buffer.alloc(1280))){clearInterval(pace);reject(Error('rejected pcm'));return}
      if(++n===20){clearInterval(pace);clearTimeout(timer);task.close();resolve()}
     },40)
    }else if(k!=='reject'){clearTimeout(timer);task.close();reject(Error(String(k)+' '+v))}
   }})
  })
 }
})
