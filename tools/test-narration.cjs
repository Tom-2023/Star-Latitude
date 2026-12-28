'use strict'
// Local QA only. Real player clocks and audio decode. No network requests, games or physical microphone.
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const base=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const {makeRelay,media,declared,voiceKey,preferences}=require(path.join(base,'narration.cjs'))
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {setup,chromiumPath}=require('./test-tour-media.cjs')
const def={audioEnabled:true,briefingVoice:true,tourVoice:true,tourVolume:53,briefingOutput:'phone',captainOutput:'computer',pilotOutput:'off'}
test('preserve all existing tracks, output choices and mute gates',()=>{
 assert.deepEqual(preferences({}),{captainOutput:'follow',pilotOutput:'follow',briefingOutput:'computer'})
 assert.equal(preferences({captainOutput:'unknown'}).captainOutput,'follow')
 const buckets={captain:0,pilot:0,briefing:0}
 for(const i of media){assert.ok(fs.existsSync(path.join(base,'renderer',i)));buckets[voiceKey(i.slice(4))]++}
 const ready=require(path.join(base,'renderer/v5/command-tour-lines.js'))
 const count=seat=>ready.ships.filter(id=>ready.recording(id,seat)).length
 assert.deepEqual(buckets,{captain:count('captain'),pilot:count('pilot'),briefing:101+Object.keys(require('./mission-media.cjs').supplements()).length})
 let ms=5;const sent=[],settings={...def}
 const broker=makeRelay({deliver:(dst,v)=>sent.push([dst,v]),prefs:()=>settings,clock:()=>ms})
 const cue={op:'sync',ms:1860,name:'nyx-mira.mp3',gain:100,id:3}
 assert.ok(broker.receive('a',cue))
 assert.equal(broker.receive('b',cue),false)
 assert.equal(broker.receive('b',{op:'stop',id:3}),false)
 assert.equal(sent.length,1);assert.equal(sent[0][0],'phone')
 for(const change of [{ms:-1},{ms:1e10},{ms:1.2},{id:'a'},{gain:101},{name:'../nyx-mira.mp3'},{name:'command-tour-polaris-pilot.mp3'},{name:'https://example.invalid/bad.mp3'}])assert.equal(broker.receive('a',{...cue,...change}),false)
 settings.briefingOutput='off';broker.refresh()
 assert.deepEqual(sent.at(-1),['phone',{op:'stop'}])
 assert.equal(broker.receive('a',cue),false)
 assert.ok(broker.receive('a',{...cue,name:'command-tour-polaris.mp3'}));assert.equal(sent.at(-1)[0],'computer');assert.equal(sent.at(-1)[1].gain,53)
 settings.audioEnabled=false;broker.refresh();assert.deepEqual(sent.at(-1),['computer',{op:'stop'}])
 assert.equal(broker.receive('a',{...cue,name:'command-tour-polaris.mp3'}),false)
 settings.audioEnabled=true;settings.briefingOutput='phone';assert.ok(broker.receive('a',cue))
 ms+=2700;assert.ok(broker.receive('b',cue));broker.disconnect('a');assert.equal(sent.at(-1)[1].op,'sync');broker.disconnect('b');assert.equal(sent.at(-1)[1].op,'stop')
})
test('34 explicitly listed hulls, 20 Onyx paths and four films; reject obsolete or missing recordings',()=>{
 const {expectations}=require('./mission-media.cjs')
 const old=require('./approved-voices-050.json').files
 const plan=expectations().routes, names=Object.values(plan).map(r=>r.name)
 const expected=[...Object.keys(old).filter(n=>!n.startsWith('command-tour-')),...names].map(n=>'/v5/'+n)
 assert.equal(expected.length,92)
 const radio=Object.keys(require('./mission-media.cjs').arrivals().files)
 assert.equal(radio.length,76)
 for(const file of radio){
  assert.equal(voiceKey(file),'briefing')
  expected.push('/v5/'+file)
 }
 assert.equal(expected.length,168)
 assert.deepEqual(Object.keys(require('./mission-media.cjs').signalFiles()),['arrival-signal-b.mp3'])
 assert.equal(voiceKey('arrival-signal-b.mp3'),'briefing')
 assert.equal(voiceKey('arrival-signal-a.mp3'),null)
 expected.push('/v5/arrival-signal-b.mp3')
 for(const file of Object.keys(require('./mission-media.cjs').supplements())){
  assert.equal(voiceKey(file),'briefing')
  expected.push('/v5/'+file)
 }
 for(const file of ['arrival-00.mp3','arrival-46.mp3','arrival-61.mp3','arrival-71.mp3','arrival-80.mp3','arrival-nyx.mp3','arrival-05.mp3.bak'])assert.equal(voiceKey(file),null)
 assert.deepEqual(declared.slice().sort(),expected.sort())
 const tours=require(path.join(base,'renderer/v5/command-tour-lines.js'))
 assert.equal(tours.ships.length,34)
 const fired=[], broker=makeRelay({prefs:()=>({...def,pilotOutput:'phone'}),deliver:(to,p)=>{fired.push([to,p]);return true}})
 for(const [id,route] of Object.entries(plan)){
  const [hull,seat]=id.split('.'), name=route.name
  const ready=!!tours.recording(hull,seat)
  const file=path.join(base,'renderer/v5',name)
  assert.equal(media.has('/v5/'+name),ready,id)
  assert.equal(voiceKey(name),ready?seat:null,id)
  if(ready)assert.ok(fs.lstatSync(file).isFile(),name)
  const before=fired.length
  assert.equal(broker.receive('panel',{op:'sync',ms:0,gain:80,id:7,name}),ready,id)
  if(ready){
   assert.equal(fired.at(-1)[0],seat==='pilot'?'phone':'computer')
   assert.equal(fired.at(-1)[1].name,name)
  }else assert.equal(fired.length,before)
 }
 for(const wrong of ['command-tour-caterpillar-extra.mp3','command-tour-../polaris.mp3','onyx-21.mp3','onyx-00.mp3','command-tour-constellationmkivprototype.mp3'])assert.equal(voiceKey(wrong),null)
})
test('all seven additions route both seats only with complete local assets',()=>{
 const source=fs.readFileSync(path.join(base,'narration.cjs'),'utf8')
 const vm=require('node:vm')
 const simulate=(bad,stale)=>{
  const mod={exports:{}}
  const mock=id=>{
   if(id==='node:fs')return {lstatSync:file=>{
    if(path.basename(file)===bad)throw Error('ENOENT')
    return {isFile:()=>true,size:100}
   }}
   if(id==='./renderer/v5/command-tour-lines.js')return {recording:(id,seat)=>id+'.'+seat!==stale}
   if(id==='node:path')return path
   throw Error(id)
  }
  vm.runInNewContext(source,{module:mod,require:mock,__dirname:base})
  return mod.exports
 }
 const all=simulate(),blocked=simulate('command-tour-caterpillar.mp3','constellationmkivphoenix.pilot')
 assert.equal(all.media.size,169)
 for(const id of ['caterpillar','constellationmkivandromeda','constellationmkivaquila','constellationmkivphoenix','constellationmkivphoenixemerald','constellationmkivtaurus','constellationmkivtauruswikelowarspecial']){
  assert.equal(all.voiceKey('command-tour-'+id+'.mp3'),'captain')
  assert.equal(all.voiceKey('command-tour-'+id+'-pilot.mp3'),'pilot')
 }
 assert.equal(blocked.media.size,167)
 assert.equal(blocked.voiceKey('command-tour-caterpillar.mp3'),null)
 assert.equal(blocked.voiceKey('command-tour-constellationmkivphoenix-pilot.mp3'),null)
 assert.equal(blocked.voiceKey('command-tour-caterpillar-pilot.mp3'),'pilot')
})
test('captain to computer then phone, pilot muted, remote clock seeks and pauses without starting another player',async()=>{
 const browser=await chromium.launch({executablePath:chromiumPath,headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']})
 try{
  const {page,errors}=await setup(browser)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addScriptTag({url:'/v5/story-player.js'})
  await page.addScriptTag({url:'/v5/narration-route.js'})
  const cfg={...def},sent=[]
  const broker=makeRelay({deliver:(to,cue)=>{sent.push([to,cue]);return true},prefs:()=>cfg})
  await page.exposeFunction('onTrack',p=>broker.receive('display',p))
  await page.evaluate(opt=>{
   window.latitudePrefs=opt
   window.sendNarration=packet=>window.onTrack(packet)
   window.assets=[]
   window.receiver=SLNarration.sink({resolve:({name})=>new URL('/v5/'+name,document.baseURI).href,audio:()=>{
    const a=new Audio();assets.push(a);return a
   }})
   if(!CommandTour.play({ship:'polaris',role:'captain',device:'desktop',motion:false}))throw Error('tour')
  },cfg)
  const last=async(device,timeout=3500)=>{
   const deadline=Date.now()+timeout
   while(Date.now()<deadline){
    if(sent.at(-1)?.[0]===device&&sent.at(-1)[1].op==='sync')return sent.at(-1)[1]
    await page.waitForTimeout(36)
   }
   throw Error('No output for '+device+' '+JSON.stringify(sent.slice(-3)))
  }
  const first=await last('computer')
  assert.equal(first.name,'command-tour-polaris.mp3')
  await page.evaluate(q=>receiver.receive(q),first)
  await page.waitForFunction(()=>window.assets.length===1&&assets[0].currentTime>.06&&!assets[0].paused,null,{timeout:4300})
  await page.evaluate(()=>CommandTour.seek(11600))
  await page.waitForTimeout(660)
  const seek=await last('computer')
  assert.ok(seek.ms>11200);await page.evaluate(v=>receiver.receive(v),seek)
  await page.waitForFunction(()=>assets.at(-1).currentTime>10.8,null,{timeout:3400})
  cfg.captainOutput='phone';broker.refresh();assert.deepEqual(sent.at(-1),['computer',{op:'stop'}])
  await page.evaluate(()=>{receiver.stop();window.latitudePrefs.captainOutput='phone'})
  const next=await last('phone')
  assert.ok(next.ms>11200&&next.gain>0);assert.equal(next.name,first.name)
  await page.evaluate(()=>CommandTour.stop('test'))
  await page.waitForTimeout(200);assert.deepEqual(sent.at(-1),['phone',{op:'stop'}])
  const count=sent.length
  await page.evaluate(()=>CommandTour.play({ship:'polaris',role:'pilot',device:'desktop',motion:false}))
  await page.waitForTimeout(790);assert.equal(sent.length,count);await page.evaluate(()=>CommandTour.stop('test'))
  const rejected=await page.evaluate(async()=>{
   let missed=0
   const a=SLNarration.sink({resolve:()=>'/v5/x.mp3',audio:()=>({paused:true,pause(){},load(){},removeAttribute(){},play:()=>Promise.reject(new DOMException('unlock','NotAllowedError'))}),unlock:()=>missed++})
   a.receive({op:'sync',name:'nyx-mira.mp3',ms:10,gain:77})
   await new Promise(r=>setTimeout(r,50))
   const result=a.blocked&&missed===1;a.stop();return result
  })
  assert.ok(rejected)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
