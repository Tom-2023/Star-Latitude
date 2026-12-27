'use strict'
// node --test tools/test-quantum-music.cjs
// Real host policy and JSON persistence. No Electron, game, media decoder,
// microphone, network, timers or existing user files are touched.
const {test,after}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {music,inspect,extensions}=require('../star-big-title-0.3.0/src/quantum-music.cjs')

const base=path.resolve(__dirname,'../out/isolated-test/quantum-music')
fs.mkdirSync(base,{recursive:true})
const scratch=fs.mkdtempSync(path.join(base,'run-'))
after(()=>{
 // The unique child is created by this process. Never clean the shared test root.
 const parent=fs.realpathSync.native(base),run=fs.realpathSync.native(scratch)
 assert.equal(path.dirname(run),parent)
 assert.ok(/^run-[0-9a-zA-Z]{6}$/.test(path.basename(run)))
 fs.rmSync(run,{recursive:true,force:false})
})
const visible=['available','busy','enabled','error','fadeIn','fadeOut','name','previewing','volume']
const empty={enabled:false,name:'',available:false,previewing:false,busy:false,volume:28,fadeIn:1,fadeOut:2}
const tick0=1800000000000,travel='QUANTUM_TRAVEL_STATE_TRAVELING'
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.001,'expected '+expected+', got '+actual)

function silent(){
 const a=Buffer.alloc(44+320)
 a.write('RIFF');a.writeUInt32LE(a.length-8,4);a.write('WAVEfmt ',8);a.writeUInt32LE(16,16)
 a.writeUInt16LE(1,20);a.writeUInt16LE(1,22);a.writeUInt32LE(16000,24);a.writeUInt32LE(32000,28)
 a.writeUInt16LE(2,32);a.writeUInt16LE(16,34);a.write('data',36);a.writeUInt32LE(a.length-44,40)
 return a
}
function manualClock(refreshable=true){
 let now=tick0
 const queue=new Set()
 function schedule(fn,ms){
  assert.ok(Number.isFinite(ms)&&ms>=0)
  const timer={fn,at:now+ms,unref(){}}
  if(refreshable)timer.refresh=()=>{timer.at=now+ms;queue.add(timer)}
  queue.add(timer)
  return timer
 }
 function advance(ms){
  const end=now+ms
  assert.ok(ms>=0)
  for(let guard=0;;guard++){
   if(guard>=10000)throw Error('unexpected repeating timer')
   const next=Array.from(queue).sort((a,b)=>a.at-b.at)[0]
   if(!next||next.at>end)break
   queue.delete(next);now=next.at;next.fn()
  }
  now=end
 }
 return {clock:()=>now,schedule,cancel:id=>queue.delete(id),advance,countTimers:()=>queue.size}
}
function rig(t,opts={}){
 const dir=fs.mkdtempSync(path.join(scratch,'case-'))
 const file=path.join(dir,'quantum-music.json')
 const create=(name,data=silent())=>{
  const target=path.resolve(dir,name)
  assert.equal(path.dirname(target),dir)
  fs.writeFileSync(target,data,{flag:'wx'})
  return target
 }
 const first=create('路线 #1 空白样本.wav')
 const second=create('测试%+& 02.WAV')
 const policy={audioEnabled:true,alertVolume:55,alerts:{qtDisconnect:'computer',qtTicks:'computer'}}
 const log=[],states=[],timers=manualClock(opts.refreshable)
 const flags={allow:true,danger:false,output:true,pick:()=>first,picks:0}
 function privateView(state){
  assert.ok(state&&typeof state==='object')
  for(const key of Object.keys(state))assert.ok(visible.includes(key),'private field '+key)
  for(const key of Object.keys(empty))assert.equal(typeof state[key],typeof empty[key],key)
  assert.equal(state.name,path.basename(state.name))
  assert.ok(!/[\\/\u202a-\u202e\u2066-\u2069]/.test(state.name))
  assert.equal(JSON.stringify(state).includes(path.basename(dir)),false)
  return state
 }
 const createInstance=()=>music({dir,...timers,allow:()=>flags.allow,danger:()=>flags.danger,
  settings:()=>policy,pick:async exts=>{
   assert.deepEqual(exts,['mp3','wav','ogg','flac','m4a','aac'])
   flags.picks++;return flags.pick()
  },status:value=>states.push(privateView(value)),send:packet=>{
   log.push({...packet})
   return flags.output
  }})
 let app=createInstance(),seq=0
 const action=async(...a)=>privateView(await app.action(...a))
 async function pick(target=first){
  flags.pick=()=>target
  return action('pick')
 }
 async function setup(values={}){
  const q=await pick()
  assert.equal(q.enabled,true);assert.equal(q.available,true)
  if(Object.keys(values).length)assert.equal((await action('set',values)).error,undefined)
 }
 function frame({n=++seq,eta=40,mode=travel,ship='RSI_Polaris',missing=false,...other}={}){
  return {header:{sequence:n},game:{state:'GAME_STATE_IN_GAME',menuOpen:false},
   actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'},vitals:{health:95}},
   vehicle:{state:{className:ship,name:'example hull',type:'VEHICLE_TYPE_SPACESHIP',health:98,
    ...missing?{}:{quantumTravel:{state:mode,etaSeconds:eta}}}},...other}
 }
 const feed=opts=>app.observe(frame(opts))
 const begin=opts=>{feed(opts);timers.advance(50);feed(opts)}
 const exit=()=>{feed({mode:'QUANTUM_TRAVEL_STATE_COOLDOWN'});timers.advance(610);assert.equal(app.state().busy,false)}
 const ops=()=>log.map(x=>x.op)
 const last=()=>log.at(-1)
 const count=op=>log.filter(x=>x.op===op).length
 const reopen=()=>{app.close();assert.equal(timers.countTimers(),0);app=createInstance()}
 t.after(()=>{app.close();assert.equal(timers.countTimers(),0,'timer leaked')})
 return {dir,file,first,second,create,flags,policy,log,states,action,pick,setup,frame,feed,begin,exit,ops,last,count,reopen,
  get app(){return app},read:()=>JSON.parse(fs.readFileSync(file,'utf8')),...timers}
}

test('empty install, no auto song, unsupported actions, no writes before a choice',async t=>{
 const h=rig(t)
 assert.deepEqual(await h.action('get'),empty)
 assert.equal((await h.action('preview')).error,'missing')
 assert.equal((await h.action('set',{enabled:true})).error,'missing')
 assert.equal((await h.action('other')).error,'format')
 h.begin();h.exit()
 assert.deepEqual(h.log,[])
 assert.equal(fs.existsSync(h.file),false)
 assert.equal(h.flags.picks,0)
})
test('only supported local paths and bounded file headers, invalid paths never reach the filesystem',t=>{
 const h=rig(t)
 assert.deepEqual(extensions,['mp3','wav','ogg','flac','m4a','aac'])
 const signatures={mp3:'ID3',wav:'RF64xxxxWAVE',ogg:'OggS',flac:'fLaC',m4a:'xxxxftyp',aac:'\xff\xf1'}
 for(const [ext,head] of Object.entries(signatures)){
  const file=h.create('fixture.'+ext,Buffer.from(head.padEnd(20,'\0'),'latin1'))
  assert.equal(inspect(file),'',ext)
 }
 assert.equal(inspect(h.first),'')
 assert.equal(inspect(h.create('broken.wav','RIFF')),'format')
 assert.equal(inspect(h.create('bad.wav',Buffer.alloc(32))),'format')
 assert.equal(inspect(h.create('bad-header.mp3','RIFFxxxxNOTWAVE!')),'format')
 assert.equal(inspect(path.join(h.dir,'gone.mp3')),'missing')
 const fakeDir=path.join(h.dir,'folder.wav')
 fs.mkdirSync(fakeDir)
 assert.equal(inspect(fakeDir),'format')
 const access=t.mock.method(fs,'lstatSync',()=>{throw Error('untrusted path reached stat')})
 try{
  for(const invalid of ['','../outside.wav','song.mp3',null,1,{},'https://invalid.test/no.ogg','file:///no.wav',
   '//invalid.test/share/no.wav','\\\\invalid.test\\share\\no.mp3','\\\\?\\C:\\no.wav','C:relative.wav',
   h.first+':hidden.mp3',h.first+'.exe',h.first+'\0.wav',h.first+'\n.wav',h.first+'x'.repeat(32768)+'.wav'])
   assert.equal(inspect(invalid),'format')
  assert.equal(access.mock.callCount(),0)
 }finally{access.mock.restore()}
})
test('256 MiB limit is inclusive, no oversized allocation or actual read beyond header',async t=>{
 const h=rig(t);await h.setup()
 let size=256*1024*1024
 const stat=fs.lstatSync
 const hook=t.mock.method(fs,'lstatSync',function(file,...args){
  const result=stat.call(fs,file,...args)
  if(file===h.second)result.size=size
  return result
 })
 try{
  assert.equal(inspect(h.second),'')
  size++
  assert.equal((await h.pick(h.second)).error,'size')
  assert.equal(h.read().file,h.first)
 }finally{hook.mock.restore()}
})
test('cancel, picker exceptions, non-media and missing files do not replace the current track',async t=>{
 const h=rig(t)
 assert.deepEqual(await h.pick(''),empty)
 await h.setup({volume:65})
 const original=h.read()
 assert.equal((await h.pick(null)).name,path.basename(h.first))
 assert.equal((await h.pick(h.create('clip.flac',Buffer.alloc(64)))).error,'format')
 assert.equal((await h.pick(path.join(h.dir,'moved.ogg'))).error,'missing')
 h.flags.pick=()=>{throw Error('intentionally hidden picker detail '+h.dir)}
 assert.equal((await h.action('pick')).error,'read')
 assert.deepEqual(h.read(),original)
 assert.equal((await h.action('get')).error,undefined)
 assert.equal((await h.pick(h.second)).name,path.basename(h.second))
 assert.equal(h.read().volume,65)
})
test('public state discloses no path, invalid edits are rejected, revoke only unlinks',async t=>{
 const h=rig(t)
 const song=h.create('样本\u202e\u2066.wav')
 assert.equal((await h.pick(song)).name,'样本.wav')
 assert.equal((await h.action('get')).name,'样本.wav')
 const chosen=h.read()
 for(const value of [null,undefined,'file',{},[],{enabled:1},{file:h.first},{src:'file://x'},{name:'x'},
  {volume:-1},{volume:101},{volume:80.5},{volume:'40'},{fadeIn:-1},{fadeOut:4},{fadeOut:null},
  {fadeIn:1,fadeOut:Infinity},{volume:90,other:1},JSON.parse('{"__proto__":1}')]){
  assert.equal((await h.action('set',value)).error,'format')
  assert.deepEqual(h.read(),chosen)
 }
 await h.action('set',{enabled:false,volume:100,fadeIn:0,fadeOut:3})
 h.reopen()
 const q=await h.action('get')
 assert.deepEqual(q,{...empty,name:'样本.wav',available:true,volume:100,fadeIn:0,fadeOut:3})
 h.flags.allow=false
 assert.equal((await h.action('get')).name,'')
 assert.equal((await h.pick(h.second)).available,false)
 assert.equal(h.read().file,song)
 h.flags.allow=true
 await h.action('preview')
 assert.equal(h.last().src,pathToFileURL(song).href)
 assert.deepEqual(await h.action('remove'),{...empty,volume:100,fadeIn:0,fadeOut:3})
 assert.equal(h.read().file,'')
 assert.deepEqual(fs.readFileSync(song),silent())
 h.reopen()
 assert.equal((await h.action('get')).available,false)
 assert.ok(h.states.length)
})
test('invalid and oversized preferences do not preload tracks or remote paths',async t=>{
 const h=rig(t)
 for(const text of ['{','null','x'.repeat(65537),JSON.stringify({file:'https://invalid.test/x.mp3',enabled:true}),
   JSON.stringify({file:h.first,enabled:true})+' '.repeat(65537)]){
  fs.writeFileSync(h.file,text)
  h.reopen()
  assert.deepEqual(await h.action('get'),empty)
  assert.equal(h.log.length,0)
 }
 fs.writeFileSync(h.file,JSON.stringify({file:h.first,enabled:'yes',volume:-1,fadeIn:7,fadeOut:1.4}))
 h.reopen()
 assert.deepEqual(await h.action('get'),{...empty,name:path.basename(h.first),available:true})
})
test('atomic save failure keeps last valid choice and levels without temporary-file residue',async t=>{
 const h=rig(t);await h.setup()
 const old=h.read(),original=fs.renameSync
 const fail=t.mock.method(fs,'renameSync',function(from,to){
  if(to===h.file)throw Error('mocked save error')
  return original.call(fs,from,to)
 })
 try{
  for(const action of [()=>h.pick(h.second),()=>h.action('remove'),()=>h.action('set',{volume:48})]){
   const result=await action()
   assert.equal(result.error,'save')
   assert.equal(result.name,path.basename(h.first))
   assert.deepEqual(h.read(),old)
  }
  assert.deepEqual(fs.readdirSync(h.dir).filter(s=>s.endsWith('.tmp')),[])
 }finally{fail.mock.restore()}
 assert.equal((await h.action('set',{volume:18})).volume,18)
})
test('unavailable file on next launch and read error disable preview and leave configuration recoverable',async t=>{
 const h=rig(t);await h.setup()
 const missing=path.join(h.dir,'offline.wav')
 fs.writeFileSync(h.file,JSON.stringify({...h.read(),file:missing}))
 h.reopen()
 assert.equal((await h.action('get')).available,false)
 assert.equal((await h.action('preview')).error,'missing')
 h.begin();assert.deepEqual(h.log,[]);h.exit()
 h.create('offline.wav')
 assert.equal((await h.action('get')).available,true)
 const unsupported=t.mock.method(fs,'readSync',()=>{throw Error('access denied')})
 try{assert.equal((await h.action('preview')).error,'read')}finally{unsupported.mock.restore()}
 assert.equal((await h.action('preview')).previewing,true)
})

test('reject isolated traveling samples separated by a confirmed non-travel frame',async t=>{
 const h=rig(t);await h.setup()
 h.feed();h.advance(80);h.feed({mode:'QUANTUM_TRAVEL_STATE_SPOOLING'})
 h.advance(80);h.feed()
 assert.equal(h.count('start'),0,'disjoint travel frames must not count as two consecutive confirmations')
})
test('null transport sample fails closed without throwing',async t=>{
 const h=rig(t);await h.setup()
 h.begin()
 h.app.observe(null)
 assert.deepEqual(h.ops(),['start','stop'])
 assert.equal(h.app.state().busy,false)
})
test('manual preview is independent of automatic enable and never lasts beyond the 12s fade endpoint',async t=>{
 const h=rig(t);await h.setup({enabled:false})
 for(let fadeOut=0;fadeOut<=3;fadeOut++){
  await h.action('set',{fadeOut})
  const start=h.clock(),offset=h.log.length
  const q=await h.action('preview')
  assert.equal(q.previewing,true)
  const id=h.last().id
  assert.deepEqual(h.last(),{op:'start',id,at:start,volume:28,fadeIn:1,fadeOut,src:pathToFileURL(h.first).href})
  h.advance(12000-1000*fadeOut-1)
  assert.equal(h.last().op,'start')
  h.advance(1)
  if(fadeOut){
   assert.deepEqual(h.last(),{op:'fade',id,when:start+12000,ms:1000*fadeOut})
   h.advance(1000*fadeOut+12) // Host fallback disposal follows gain=0 by 12ms.
  }
  assert.deepEqual(h.last(),{op:'stop',id})
  assert.deepEqual(h.ops().slice(offset),fadeOut?['start','fade','stop']:['start','stop'])
  assert.equal(h.app.state().previewing,false)
  assert.equal(h.countTimers(),0)
 }
 h.begin();assert.equal(h.ops().at(-1),'stop')
})
test('preview changes, stale ended reports, live volume and early stops cancel old timers',async t=>{
 const h=rig(t);await h.setup()
 await h.action('preview');const one=h.last().id
 h.advance(200)
 await h.action('preview');const two=h.last().id
 assert.notEqual(two,one)
 assert.equal(h.app.finished(one,'format'),false)
 assert.equal(h.app.state().previewing,true)
 await h.action('set',{volume:70})
 assert.deepEqual(h.last(),{op:'volume',id:two,volume:70})
 await h.pick(h.second)
 assert.equal(h.app.state().previewing,false)
 await h.action('preview')
 assert.equal(h.last().src,pathToFileURL(h.second).href)
 h.app.stopPreview()
 await h.action('preview')
 await h.action('stop')
 h.advance(15000)
 assert.deepEqual(h.ops(),['start','stop','start','volume','stop','start','stop','start','stop'])
 assert.equal(h.countTimers(),0)
})
test('failed player and unsupported codec do not spin or latch playback',async t=>{
 const h=rig(t);await h.setup()
 h.flags.output=false
 assert.equal((await h.action('preview')).error,'read')
 assert.equal(h.app.state().previewing,false)
 h.flags.output=true
 for(const error of ['format','read']){
  await h.action('preview')
  assert.equal(h.app.finished(h.last().id,error),true)
  assert.equal(h.app.state().error,error)
  assert.equal(h.app.state().available,false)
  assert.equal((await h.pick(h.second)).available,true)
 }
 h.begin();const id=h.last().id
 assert.equal(h.app.finished(id),true)
 h.feed();h.feed()
 assert.deepEqual(h.last(),{op:'stop',id})
 h.exit();h.begin();assert.equal(h.last().op,'start')
})
test('music may be silent without muting alerts, master mute cancels sound without auto-restarting mid-leg',async t=>{
 const h=rig(t);await h.setup({volume:0})
 assert.equal((await h.action('preview')).error,'muted')
 h.begin();h.exit();assert.equal(h.log.length,0)
 await h.action('set',{volume:70})
 h.policy.alertVolume=0
 await h.action('preview')
 h.policy.audioEnabled=false;h.app.sync()
 assert.equal(h.last().op,'stop')
 assert.equal((await h.action('preview')).error,'muted')
 h.policy.audioEnabled=true;h.app.sync()
 h.begin()
 h.policy.audioEnabled=false;h.app.sync()
 assert.deepEqual(h.ops(),['start','stop','start','stop'])
 h.policy.audioEnabled=true;h.app.sync();h.feed();h.feed()
 assert.equal(h.count('start'),2)
 assert.equal(h.read().volume,70)
 assert.equal(h.read().enabled,true)
 h.exit();h.begin();assert.equal(h.count('start'),3)
 await h.action('set',{enabled:false});await h.action('set',{enabled:true})
 h.feed();h.feed();assert.equal(h.last().op,'stop')
 h.exit();h.begin();assert.equal(h.count('start'),4)
 await h.action('set',{volume:0})
 assert.equal(h.last().op,'stop')
})
test('pending picker cannot override busy state, an active jump or a revoked session',async t=>{
 const h=rig(t);await h.setup()
 let select
 h.flags.pick=()=>new Promise(resolve=>{select=resolve})
 const pending=h.action('pick')
 for(const op of ['pick','preview','remove','set'])assert.equal((await h.action(op)).error,'busy')
 h.begin()
 select(h.second)
 assert.equal((await pending).error,'busy')
 assert.equal(h.read().file,h.first)
 h.exit()
 const later=h.action('pick')
 h.flags.allow=false
 select(h.second);await later
 assert.equal(h.read().file,h.first)
 assert.equal((await h.action('get')).available,false)
})
test('starting travel stops auditions; leaving the settings screen does not stop real travel',async t=>{
 const h=rig(t);await h.setup()
 await h.action('preview')
 h.feed()
 assert.deepEqual(h.ops(),['start','stop'])
 assert.equal((await h.action('preview')).error,'busy')
 assert.equal((await h.pick(h.second)).error,'busy')
 assert.equal(h.flags.picks,1)
 h.feed()
 h.app.stopPreview();await h.action('stop')
 assert.deepEqual(h.ops(),['start','stop','start'])
 assert.equal(h.app.state().busy,true)
 h.exit()
 assert.equal((await h.action('preview')).previewing,true)
})
test('nonflight, dead, on foot, menus, ground vehicles and revoked contexts do not start travel playback',async t=>{
 const h=rig(t);await h.setup()
 const invalid=[
  r=>{r.game.state='GAME_STATE_MENU'},r=>{r.game.menuOpen=true},r=>{delete r.game},
  r=>{r.actor.state.locomotion='ACTOR_LOCOMOTION_STATE_ON_FOOT'},r=>{r.actor.state.dead=true},
  r=>{r.actor.state.incapacitated=true},r=>{r.actor.vitals.health=0},r=>{delete r.actor},
  r=>{r.vehicle.state.health=0},r=>{r.vehicle.state.type='VEHICLE_TYPE_GROUND'},r=>{delete r.vehicle},
  r=>{r.vehicle.state.quantumTravel.state='QUANTUM_TRAVEL_STATE_CALIBRATING'},r=>{delete r.vehicle.state.quantumTravel}
 ]
 for(const mutate of invalid){
  for(let i=0;i<3;i++){const r=h.frame();mutate(r);h.app.observe(r)}
  h.app.reset()
 }
 h.flags.allow=false;h.begin();assert.deepEqual(h.log,[])
 h.flags.allow=true
 for(const mutate of invalid.slice(0,11)){
  h.begin();const live=h.last()
  assert.equal(live.op,'start')
  const r=h.frame();mutate(r);h.app.observe(r)
  assert.deepEqual(h.last(),{op:'stop',id:live.id})
  h.app.reset()
 }
 h.begin();h.flags.allow=false;h.feed();assert.equal(h.last().op,'stop')
})

test('a missing travel sample also resets the two-frame confirmation',async t=>{
 const h=rig(t);await h.setup()
 h.feed();h.advance(85);h.feed({missing:true});h.advance(105);h.feed()
 assert.equal(h.log.length,0)
 h.feed();assert.equal(h.last().op,'start')
})
test('sequence numbers remain exact above Number limits; stale or corrupted packets neither start nor stop audio',async t=>{
 const h=rig(t);await h.setup()
 const low='9007199254740992001',high='9007199254740992002'
 h.feed({n:low})
 for(const n of ['0','42','-1','invalid',low,NaN,'9'.repeat(21),1.2]){
  h.feed({n});h.advance(10)
 }
 assert.equal(h.log.length,0)
 h.feed({n:high})
 assert.equal(h.last().op,'start')
 h.feed({n:low,vehicle:null})
 h.feed({n:high,eta:1})
 h.advance(1249);h.feed({n:high})
 assert.deepEqual(h.ops(),['start'])
 h.advance(1)
 assert.deepEqual(h.ops(),['start','stop'])
 assert.equal(h.app.state().busy,false)
 h.feed({n:'9007199254740992003'});h.feed({n:'9007199254740992004'})
 assert.equal(h.count('start'),1)
 h.app.reset();h.begin()
 assert.equal(h.count('start'),2)
})
for(const refreshable of [false,true])test('1.25s watchdog resets only for fresh samples, refresh='+refreshable,async t=>{
 const h=rig(t,{refreshable});await h.setup()
 h.begin()
 for(let i=0;i<4;i++){
  h.advance(1200);h.feed()
  assert.deepEqual(h.ops(),['start'])
  assert.equal(h.countTimers(),1)
 }
 h.advance(1249);assert.equal(h.count('stop'),0)
 h.advance(1);assert.equal(h.app.state().busy,false)
 assert.equal(h.countTimers(),0)
 h.begin();h.feed()
 assert.deepEqual(h.ops(),['start','stop'])
 h.exit();h.begin()
 assert.deepEqual(h.ops(),['start','stop','start'])
})
test('short telemetry gaps preserve audio, 400ms without travel state stops, interrupted leg does not replay',async t=>{
 const h=rig(t);await h.setup()
 h.begin()
 h.advance(399);h.feed({missing:true});h.feed()
 h.advance(399);h.feed({missing:true})
 assert.deepEqual(h.ops(),['start'])
 h.advance(1);h.feed({missing:true})
 assert.equal(h.app.state().busy,false)
 assert.equal(h.last().op,'stop')
 h.feed({missing:true});h.begin()
 assert.equal(h.count('start'),1)
 h.exit();h.begin()
 assert.equal(h.count('start'),2)
})
test('phase changes stop promptly, reject bounce into the same jump and require two frames on another ship',async t=>{
 const h=rig(t);await h.setup()
 h.begin();h.advance(50)
 h.feed({mode:'QUANTUM_TRAVEL_STATE_COOLDOWN'})
 assert.deepEqual(h.ops(),['start','stop'])
 h.advance(325);h.feed();h.advance(250);h.feed()
 assert.equal(h.app.state().busy,true)
 assert.equal(h.count('start'),1)
 h.feed({mode:'QUANTUM_TRAVEL_STATE_CALIBRATING'})
 h.advance(429);assert.equal(h.app.state().busy,true)
 h.advance(1);assert.equal(h.app.state().busy,false)
 h.begin();const active=h.last().id
 h.feed({ship:'ORIG_600i'})
 assert.deepEqual(h.last(),{op:'stop',id:active})
 h.feed({ship:'ORIG_600i'})
 assert.equal(h.count('start'),3)
 assert.notEqual(h.last().id,active)
 h.advance(610);h.feed({mode:'QUANTUM_TRAVEL_STATE_IDLE'})
 assert.equal(h.app.state().busy,false)
})
for(let fadeIn=0;fadeIn<=3;fadeIn++)for(let fadeOut=0;fadeOut<=3;fadeOut++){
 test('travel with independent '+fadeIn+'s fade-in and '+fadeOut+'s fade-out',async t=>{
  const h=rig(t);await h.setup({fadeIn,fadeOut})
  h.reopen();h.begin()
  const start=h.last(),id=start.id
  assert.equal(start.op,'start')
  assert.equal(start.fadeIn,fadeIn);assert.equal(start.fadeOut,fadeOut)
  assert.equal(start.at,h.clock())
  h.feed({eta:7.05+fadeOut+.04})
  assert.deepEqual(h.ops(),['start'])
  if(fadeOut){
   h.feed({eta:7.05+fadeOut-.03})
   const fade=h.last()
   assert.equal(fade.op,'fade');assert.equal(fade.id,id)
   near(fade.ms,fadeOut*1000-30)
   near(fade.when,h.clock()+fade.ms)
   // Continued samples keep the watchdog alive but must not move the endpoint.
   for(let i=1;i<fadeOut;i++){
    h.advance(1000)
    h.feed({eta:7.05+fadeOut-.03-i})
   }
   h.advance(970)
   assert.equal(h.count('fade'),1)
  }
  h.feed({eta:7.05})
  assert.deepEqual(h.last(),{op:'stop',id})
  h.feed({eta:30});h.feed({eta:31});h.exit()
  assert.deepEqual(h.ops(),fadeOut?['start','fade','stop']:['start','stop'])
 })
}
test('7.05 / 3.32 / 0.32 second safety windows honor local, phone, disabled and zero-volume alerts',async t=>{
 const h=rig(t);await h.setup({fadeOut:0})
 for(const [qtDisconnect,qtTicks,alertVolume,lead] of [
  ['computer','phone',1,7.05],['phone','off',99,7.05],['off','computer',90,3.32],
  ['off','phone',100,3.32],['off','off',100,.32],['phone','computer',0,.32],[null,null,90,.32]
 ]){
  h.policy.alerts={qtDisconnect,qtTicks};h.policy.alertVolume=alertVolume
  const before=h.log.length
  h.begin();h.feed({eta:lead+.01})
  assert.deepEqual(h.ops().slice(before),['start'])
  h.feed({eta:lead})
  assert.deepEqual(h.ops().slice(before),['start','stop'])
  h.exit()
 }
})
test('too little time for playback skips the entire leg, even if the next ETA jumps up',async t=>{
 const h=rig(t);await h.setup({fadeOut:2})
 for(const [eta1,eta2] of [[1,90],[40,6.5],[40,9.39],[9.39,9.39]]){
  h.feed({eta:eta1});h.feed({eta:eta2})
  h.feed({eta:33});h.feed({eta:38})
  h.exit();assert.equal(h.log.length,0)
 }
 h.begin({eta:9.41});assert.equal(h.last().op,'start')
})

test('unknown ETA neither starts a countdown nor guesses arrival; a real exit still stops audio',async t=>{
 const h=rig(t);await h.setup()
 for(let i=0;i<2;i++){
  const raw=h.frame();delete raw.vehicle.state.quantumTravel.etaSeconds
  h.app.observe(raw);h.advance(40)
 }
 for(const eta of [null,0,-1,NaN,Infinity,'3.12',70,0]){
  h.advance(250);h.feed({eta})
 }
 assert.deepEqual(h.ops(),['start'])
 h.exit();assert.deepEqual(h.ops(),['start','stop'])
 h.begin({eta:null});h.feed({eta:9.75});h.feed({eta:0})
 assert.deepEqual(h.ops(),['start','stop','start','stop'])
 h.feed({eta:100});assert.equal(h.count('start'),2)
})
test('ETA jitter can only move a fade earlier, with 30ms hysteresis and a single final stop',async t=>{
 const h=rig(t);await h.setup({fadeOut:2})
 h.begin()
 const start=h.clock(),id=h.last().id
 h.feed({eta:9.02})
 const first=h.last()
 assert.equal(first.op,'fade');near(first.ms,1970);near(first.when,start+1970)
 h.advance(100)
 for(const eta of [12,8.95,8.90,null,NaN])h.feed({eta})
 assert.equal(h.count('fade'),1)
 h.feed({eta:8.04})
 const shorter=h.last()
 assert.equal(shorter.op,'fade');near(shorter.ms,990)
 assert.equal(shorter.id,id)
 near(shorter.when,h.clock()+990)
 assert.ok(shorter.when<first.when)
 h.advance(120);h.feed({eta:9});h.feed({eta:12})
 assert.equal(h.count('fade'),2)
 h.advance(865);assert.equal(h.count('stop'),0)
 h.advance(20)
 assert.deepEqual(h.last(),{op:'stop',id})
 h.feed({eta:20});h.feed({eta:30});h.advance(1000)
 assert.deepEqual(h.ops(),['start','fade','fade','stop'])
})
test('all priority messages request a duck, arrival and evacuation signals stop for the remaining leg',async t=>{
 const h=rig(t);await h.setup()
 h.app.onWarning('pull')
 h.begin()
 const id=h.last().id
 h.app.onWarning('not-a-warning')
 assert.deepEqual(h.ops(),['start'])
 for(const key of ['pull','missile','sink','terrain','radarAlarm','cabinPA','briefing','tour',
  'traffic','proximity','gearCheck','fire','system','easonAck']){
  const before=h.log.length
  h.app.onWarning(key)
  assert.equal(h.log.length,before+1,key)
  assert.deepEqual(h.last(),{op:'duck',id},key)
 }
 for(const key of ['qtDisconnect','qtTicks','eject','mamba','ejectVoice','evacMix']){
  const old=h.last().id,before=h.log.length
  h.app.onWarning(key);h.app.onWarning(key);h.app.onWarning('pull')
  h.feed();h.feed()
  assert.equal(h.log.length,before+1,key)
  assert.deepEqual(h.last(),{op:'stop',id:old},key)
  h.exit();h.begin();assert.equal(h.last().op,'start')
 }
})
test('critical danger and stopAudio interrupt both preview and flight without retry until the next leg',async t=>{
 const h=rig(t);await h.setup()
 await h.action('preview')
 h.flags.danger=true;h.app.sync()
 assert.equal(h.last().op,'stop')
 assert.equal((await h.action('preview')).error,'muted')
 h.begin();h.flags.danger=false;h.feed()
 assert.equal(h.count('start'),1)
 h.exit();h.begin();h.flags.danger=true;h.feed()
 assert.equal(h.last().op,'stop')
 h.flags.danger=false;h.app.sync();h.feed();h.feed()
 assert.equal(h.count('start'),2)
 h.exit();h.begin();h.app.stopAudio();h.app.stopAudio();h.feed()
 assert.deepEqual(h.ops(),['start','stop','start','stop','start','stop'])
 await h.action('remove');h.exit();h.begin()
 assert.equal(h.count('start'),3)
})
test('removing a track or closing while fading cannot leave active timers or stop a later playback',async t=>{
 const h=rig(t);await h.setup()
 h.begin();h.feed({eta:8.05})
 assert.equal(h.last().op,'fade')
 await h.action('remove')
 assert.equal(h.last().op,'stop')
 assert.deepEqual(fs.readFileSync(h.first),silent())
 h.exit();await h.setup()
 await h.action('preview');h.advance(10005)
 assert.equal(h.last().op,'fade')
 assert.equal(h.app.state().previewing,true)
 h.reopen()
 assert.equal(h.last().op,'stop')
 h.begin();h.feed({eta:8.8})
 const id=h.last().id
 assert.equal(h.last().op,'fade')
 h.app.close();h.app.close()
 assert.equal(h.app.state().busy,false)
 assert.equal(h.app.state().previewing,false)
 assert.deepEqual(h.last(),{op:'stop',id})
 assert.equal(h.countTimers(),0)
 const before=h.log.length
 h.advance(30000)
 assert.equal(h.app.finished(id,'format'),false)
 assert.equal(h.log.length,before)
})
test('default callbacks support local playback without extra configuration or a sequence field',async t=>{
 const h=rig(t)
 const log=[]
 const app=music({dir:h.dir,clock:h.clock,schedule:h.schedule,cancel:h.cancel,
  pick:async()=>h.first,send:q=>log.push(q)})
 try{
  await app.action('pick')
  app.observe(h.frame({header:null}));h.advance(50);app.observe(h.frame({header:null}))
  assert.equal(log.at(-1).op,'start')
  app.observe(h.frame({eta:.32}))
  assert.equal(log.at(-1).op,'stop')
 }finally{app.close()}
})
test('canonical network paths and truncated reads are rejected before output, with no filesystem access outside fixtures',async t=>{
 const h=rig(t);await h.setup()
 const real=t.mock.method(fs.realpathSync,'native',()=>'\\\\invalid.test\\media\\x.wav')
 try{
  assert.equal((await h.pick(h.second)).error,'format')
  assert.equal(real.mock.callCount(),1)
  assert.equal(h.read().file,h.first)
 }finally{real.mock.restore()}
 const read=t.mock.method(fs,'readSync',()=>7)
 try{assert.equal((await h.pick(h.second)).error,'read')}finally{read.mock.restore()}
 assert.equal(h.read().file,h.first)
 assert.deepEqual(h.log,[])
})
test('access denied, close failure and failed initial write do not lose the last selection',async t=>{
 const h=rig(t);await h.setup()
 const current=h.read()
 const inaccessible=t.mock.method(fs,'openSync',()=>{const e=Error('mock busy');e.code='EACCES';throw e})
 try{assert.equal(inspect(h.second),'read')}finally{inaccessible.mock.restore()}
 const close=fs.closeSync,closed=t.mock.method(fs,'closeSync',function(fd){
  close.call(fs,fd);throw Error('after close')
 })
 try{assert.equal(inspect(h.first),'')}finally{closed.mock.restore()}
 const write=t.mock.method(fs,'writeFileSync',()=>{throw Error('read only')})
 try{assert.equal((await h.action('set',{volume:81})).error,'save')}finally{write.mock.restore()}
 assert.deepEqual(h.read(),current)
 assert.equal(h.app.state().volume,current.volume)
})
