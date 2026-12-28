'use strict'
// Isolated IPC integration. The real release entry, both preloads, simulator
// adapter, recorder, OBS source and recognition state machine are in use.
// No OS capture, mic, native window, real key, game or external account.
const {test}=require('node:test')
const {setTimeout:delay}=require('node:timers/promises')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {mainFixture}=require('./test-workshop-release.cjs')
const {launch,fixture,panelSrc,out}=require('./test-replay-platform.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const edit=require('../star-big-title-0.3.0/src/replay-edit.cjs')
const captions=require('../star-big-title-0.3.0/src/ship-caption.cjs')
const jobs=()=>({
 actions:[],jobs:[],
 get engine(){
  return {probe:async()=>({zh:'zh-Hans-CN'}),listen:options=>{
   const entry={...options,closed:false,close(){entry.closed=true}}
   this.jobs.push(entry)
   return entry
  }}
 }
})
async function boot(t){
 const rig=jobs(),qa=mainFixture(t,rig)
 await qa.start()
 const {settings,latitude}=qa.settings
 await latitude.proceed('本软件完全免费')
 await settings.change('alertVolume',0)
 await settings.change('titlesEnabled',false)
 return {rig,qa,settings,latitude}
}
test('pilot, consent, timeout, physical key and single fake command + complete recording and clip export',async t=>{
 const {rig,qa,settings,latitude}=await boot(t)
 assert.equal(await latitude.panels('right'),true,qa.errs.join(' / '))
 const statuses=[],seen=[]
 qa.tools.onVoice(m=>statuses.push(m))
 qa.tools.watchReplay(on=>seen.push(on))
 qa.tools.report({id:'cruise'})
 await settings.connect('fake-local-qa')
 const m=fixture(),frames=()=>qa.stream.instrumentFrame({qa:true,model:{...m,timestamp:Date.now(),frameSeq:String(++m.frameSeq),
  control:{keys:['gear','lights','coupled'],token:'1-2-'+Date.now()},profile:{nickname:'not-a-real-pilot'}}},{})
 const input=latitude.voiceInput,read=async()=> (await input('read')).state
 const recording=latitude.replay
 assert.equal((await read()).phase,'off')
 assert.equal((await recording('start','both')).ok,true)
 let file
 const timer=setInterval(frames,120)
 try{
  frames()
  qa.tools.replayState({form:'desktop',page:'home',w:1366,h:768,pin:'auto',edition:'plus',lang:'zh',boot:0})
  assert.ok(seen.includes(true))
  assert.equal(rig.jobs.length,0)
  const cfg={lang:'zh',manual:true,continuous:false,remote:false}
  assert.equal((await input('apply',cfg)).reason,'confirm')
  assert.equal((await input('apply',{...cfg,confirm:true})).ok,true)
  frames()
  // Local wake uses the settings voice bridge. The display is status only.
  assert.equal(typeof qa.tools.voiceWake,'undefined')
  assert.equal((await input('wake')).ok,true,(await read()).phase)
  assert.equal(rig.jobs.length,1)
  const first=rig.jobs.at(-1)
  first.emit('ready')
  assert.equal((await read()).phase,'listening')
  const wait=Date.now()
  await delay(6120)
  assert.equal((await read()).status,'timeout')
  assert.equal(first.closed,true)
  assert.equal(rig.actions.length,0)
  const span=Date.now()-wait
  await delay(1010)
  frames()
  assert.equal(qa.windows[0].slVoiceWake(),true)
  assert.equal(rig.jobs.length,2)
  const second=rig.jobs.at(-1)
  second.emit('ready')
  second.emit('match',{id:'gear.down'})
  await delay(35)
  assert.equal((await read()).status,'sent',JSON.stringify(await read()))
  assert.equal(second.closed,true)
  assert.deepEqual(rig.actions,['gear'])
  second.emit('match',{id:'gear.down'})
  m.context.gear='DEPLOYED';frames()
  await delay(330)
  assert.equal((await read()).status,'confirmed')
  assert.ok(statuses.some(v=>v.phase==='listening'&&v.source==='test'))
  assert.ok(statuses.some(v=>v.status==='confirmed'&&v.source==='deck'))
  assert.equal((await input('off')).ok,true)
  assert.equal((await read()).phase,'off')
  assert.equal(qa.windows[0].slVoiceWake,undefined)
  assert.deepEqual(rig.actions,['gear'])
  const status=(await recording('read')).recording
  assert.equal(status.mode,'both')
  assert.equal(status.active,true)
  assert.equal(status.seen,2)
  assert.ok(status.length>7200&&status.frames>20)
  t.diagnostic(JSON.stringify({timeoutSample:span,frames:status.frames,duration:status.length,commands:rig.actions.length,devices:status.seen}))
 }finally{
  clearInterval(timer)
  await recording('stop')
  file=await rig.desk.tracks.latest()
 }
 assert.equal(seen.at(-1),false)
 assert.equal(typeof file,'string')
 const original=fs.readFileSync(file)
 assert.doesNotMatch(original.toString('utf8'),/fake-local-qa|not-a-real-pilot|1-2-\d{11}|gear\.down|voice-input/)
 const archive=await store.open(file,panelSrc)
 try{
  assert.equal(archive.info.complete,true)
  const folder=path.join(qa.dir,'cuts')
  for(const mode of ['join','split']){
   const result=await edit.save({archive,folder,ranges:[[100,1200],[5400,6500]],mode})
   assert.ok(result.ok)
   assert.equal(result.saved.length,mode==='join'?1:2)
   for (const row of result.saved){
    const clip=await store.open(path.join(folder,row.name),panelSrc)
    try{
     assert.equal(clip.info.length,mode==='join'?2200:1100)
     assert.equal(clip.info.complete,true)
    }finally{await clip.close()}
   }
   assert.deepEqual(fs.readFileSync(file),original)
  }
 }finally{await archive.close()}
 assert.ok(!qa.errs.length,qa.errs.join(' / '))
})

test('loopback browser receives ship subtitles, can clear and revoke with isolated clipboard',async t=>{
 const {rig,latitude}=await boot(t)
 const replay=latitude.replay
 assert.equal((await replay('route','both')).ok,true)
 assert.equal((await replay('copy')).ok,true)
 const url=new URL(rig.address)
 assert.ok(url.protocol==='http:'&&url.hostname==='127.0.0.1')
 const browser=await launch()
 const cap=captions.create({desk:rig.desk,screen:{},gameRect:()=>null})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  await page.route('**/*',route=>new URL(route.request().url()).origin===url.origin?route.continue():route.abort())
  const ok=await page.goto(rig.address).then(r=>r.ok(),()=>false)
  assert.equal(ok,true)
  for(let i=0;i<28&&!(await replay('read')).output.clients;i++)await delay(100)
  assert.equal((await replay('read')).output.clients,1)
  cap.show([{at:0,until:3800,zh:'欢迎登舰 舰长',en:'Welcome aboard, Captain.'}])
  const sub=page.locator('#obs-sub')
  await sub.waitFor({state:'visible',timeout:2800})
  assert.match(await sub.textContent(),/欢迎登舰/)
  assert.match(await sub.textContent(),/Welcome aboard, Captain/)
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgba(0, 0, 0, 0)')
  await page.screenshot({path:path.join(out,'replay-bridge-caption.png'),omitBackground:true})
  cap.close()
  await sub.waitFor({state:'hidden',timeout:2400})
  assert.equal((await replay('rotate')).ok,true)
  // The fragment never reaches the server. Only /events is private.
  const invalid=await fetch(url.origin+'/events',{headers:{Authorization:'Bearer '+url.hash.slice(1)},redirect:'error'})
  assert.equal(invalid.status,403)
  await invalid.body?.cancel()
  assert.equal((await replay('read')).output.clients,0)
  assert.equal((await replay('route','local')).ok,true)
  assert.equal(rig.desk.local(),true)
  assert.equal(rig.jobs.length,0)
 }finally{cap.close();await browser.close();await rig.desk.close()}
})
