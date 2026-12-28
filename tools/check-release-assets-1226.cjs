'use strict'
// Independent read-only check. Run from the source tree. Never connects to the game,
// requests a real pairing, uploads, or writes source, credentials, media or packages.
// node tools/check-release-assets-1226.cjs [--dist=.../assembled] [--json]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http')
const {spawnSync}=require('node:child_process'),{Worker}=require('node:worker_threads')
const {createRequire}=require('node:module')
const base=path.resolve(__dirname,'..')
const join=path.join,src=join(base,'star-big-title-0.3.0'),home=join(src,'src'),app=join(base,'MERIDIAN-1.2/app')
const generatedRoot=process.argv.find(q=>q.startsWith('--build-root='))?.slice(13)
const staged=process.argv.find(q=>q.startsWith('--dist='))?.slice(7)
const dist=staged&&path.resolve(staged),instrument=dist?join(dist,'Instruments/runtime/resources/app'):app
const panel=join(instrument,'src'),renderer=join(panel,'renderer'),v5=join(renderer,'v5')
const req=createRequire(join(panel,'mobile-host.cjs')),read=f=>fs.readFileSync(f),txt=f=>read(f).toString('utf8')
const json=f=>JSON.parse(txt(f).replace(/^\uFEFF/,'')),sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const result={tree:dist?'assembled':'source',errors:[],notes:[],sections:{}}
const ok=(b,label)=>{if(!b)result.errors.push(label);return b}
const files=(f,re=/.*/)=>fs.readdirSync(f).filter(p=>re.test(p)).sort()
const between=async(name,fn)=>{try{result.sections[name]=await fn()}catch(e){
 // Never print request details, key material or full local paths.
 result.errors.push(name+' did not complete: '+(e.code||e.name)+(e.code==='ENOENT'&&e.path?' '+path.basename(e.path):''))
}}
const only=(actual,expect,tag)=>{
 for(const f of expect)ok(actual.includes(f),tag+' missing '+f)
 for(const f of actual)ok(expect.includes(f),tag+' unreviewed '+f)
}
const equal=(a,b,tag)=>ok(read(a).equals(read(b)),tag)
const allMedia=[]
function inventory(){
 const cfg=require(join(src,'build/windows.cjs')),sourceFiles=new Set(),panelFiles=new Set(),omissions=[]
 const scanned=folder=>fs.readdirSync(folder,{recursive:true,withFileTypes:true}).filter(p=>p.isFile()).map(p=>path.relative(folder,join(p.parentPath,p.name)).replaceAll('\\','/')).sort()
 const reports=txt(join(base,'tools/assemble.py'))
 const paused=k=>/^src\/(?:settings\/)?workshop[-.]/.test(k)
 const panelPaused=k=>/^src\/renderer\/v5\/workshop-(?:display|player)\.js$/.test(k)
 function allow(k){return cfg.files.some(g=>typeof g==='string'&&!g.startsWith('!')&&path.matchesGlob(k,g))}
 for(const rel of scanned(home)){
  const name='src/'+rel
  if(paused(name)){
   ok(!allow(name),'paused resource allowed '+name)
   omissions.push(name);continue
  }
  const expected=/\.(?:cjs|css|html|svg|json|webp|mp3|pem|ico|woff2|png)$/i.test(rel)||
   (/\.js$/.test(rel)&&!/^settings\/(?!bundle\.js)/.test(rel)&&rel!=='browser-proof.js')||
   (/\.wav$/i.test(rel)&&!/-0[23]-/.test(rel))
  if(expected)ok(allow(name),'unlisted title file '+name)
  if(allow(name))sourceFiles.add(name)
 }
 for(const name of ['LICENSE','THIRD_PARTY_NOTICES.txt','src/settings/LICENSES.txt','sdk/LICENSE','sdk/NOTICE','src/data/VERSE-TIME-LICENSE.txt','build/generated/runner.json']){
  ok(fs.existsSync(join(src,name))&&allow(name),'title notice or metadata '+name)
  sourceFiles.add(name)
 }
 for(const folder of ['src','assets','licenses']){
  for(const rel of scanned(join(app,folder))){
   const name=folder+'/'+rel
   if(panelPaused(name)){
    ok(reports.includes("'"+path.basename(name)+"'"),'paused instrument rule '+name)
    if(dist)ok(!fs.existsSync(join(instrument,name)),'paused module shipped '+name)
    omissions.push(name);continue
   }
   if(/(?:^|\/)(?:\.git|\.env.*|\.npmrc|\.cache|\.bin)(\/|$)|\.(?:log|key|keystore|p12|jks|keypass)$/.test(name))continue
   panelFiles.add(name)
   if(dist)equal(join(app,name),join(instrument,name),'panel drift '+name)
  }
 }
 const refs=new Set()
 for(const [tree,set]of [[src,sourceFiles],[instrument,panelFiles]]){
  for(const name of set){
   if(!/\.(?:html|css|cjs)$/.test(name))continue
   const body=txt(join(tree,name))
   const regex=name.endsWith('.html')?/<(?:link|script|img|audio|video)\b[^>]*?\s(?:href|src)=["']([^"']+)["']/ig:
    name.endsWith('.css')?/url\(\s*['"]?([^)'" \t\r\n]+)['"]?\s*\)/ig:/\brequire\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g
   for(const m of body.matchAll(regex)){
    let rel=m[1].split(/[?#]/)[0]
    if(!rel||/^(?:https?:|blob:|data:|file:|\/\/)/i.test(rel))continue
    if(rel==='/apple-touch-icon.png')rel='../../assets/icon.png'
    if(rel.startsWith('/'))continue
    const target=path.posix.join(path.posix.dirname(name),rel)
    const isFont=target.startsWith('node_modules/@fontsource-variable/google-sans/')
    const found=set.has(target)||set.has(target+'.cjs')||set.has(target+'.js')||isFont&&fs.existsSync(join(tree,target))
    ok(found,'reference '+name+' -> '+target)
    if(isFont)sourceFiles.add(target)
    refs.add(name+'->'+target)
   }
  }
 }
 for(const name of ['index','demo','mobile'])ok(!/workshop-(?:display|player)\.js/.test(txt(join(renderer,name+'.html'))),'paused scripts '+name)
 for(const k of ['settings/bundle.js','settings/index.html'])ok(!/SLWorkshop|workshop-host|workshop-triggers|共创工坊|['"]workshop['"]/.test(txt(join(home,k))),'paused UI '+k)
 for(const [rel,expected]of Object.entries(json(join(base,'tools/data/upstream-hashes.json'))))if(rel.endsWith('.ttf')){
  const k=rel.split('/app/')[1]
  ok(sha(read(join(instrument,k)))===expected,'upstream font '+k)
 }
 equal(join(src,'src/settings/app.ico'),join(instrument,'assets/icon.ico'),'Windows icon')
 equal(join(src,'src/settings/nyx-1.webp'),join(renderer,'idle-nyx.webp'),'Nyx wallpaper')
 const noticeBlock=reports.split("notes = dist/'Notices'")[1]?.split('shutil.copy2(BASE/filename')[0]||''
 const notes=Array.from(noticeBlock.matchAll(/'([^']+)'/g),m=>m[1])
 ok(notes.includes('SOURCES.md')&&notes.includes('NOTICE')&&notes.includes('MERIDIAN-1.2/LICENSE'),'notices allowlist')
 for(const name of notes){
  ok(fs.existsSync(join(base,name)),'notice missing '+name)
  if(dist)equal(join(base,name),join(dist,'Notices',name),'notice mismatch '+name)
 }
 if(dist){
  const archive=join(dist,'resources/app.asar'),asar=require(join(src,'node_modules/@electron/asar'))
  const packed=new Set(asar.listPackage(archive).map(k=>k.replaceAll('\\','/').replace(/^\/+/,'')))
  for(const k of sourceFiles)if(ok(packed.has(k),'archive '+k))ok(asar.extractFile(archive,path.normalize(k)).equals(read(join(generatedRoot&&['src/settings/bundle.js','build/generated/runner.json'].includes(k)?generatedRoot:src,k))),'archive differs '+k)
  for(const k of packed)ok(!paused(k),'paused feature in archive '+k)
 }
 return {version:cfg.extraMetadata.version,targets:sourceFiles.size,panels:panelFiles.size,localReferences:refs.size,notices:notes.length,paused:omissions.length}
}
function pcm(payload,key){
 if(!ok(payload.length>400&&payload.length%2===0,key+' PCM length'))return
 let peak=0
 for(let i=0;i<payload.length;i+=2)peak=Math.max(peak,Math.abs(payload.readInt16LE(i)))
 ok(peak>100,key+' unexpectedly quiet')
 return payload.length/32000
}

// The responses are pre-rendered. Comparing to the approved cuts catches a
// valid WAV accidentally copied under the wrong voice's file name.
const expectedAck={
 anchor:'4180e7ae2106935d532fb4515f4f435c0c54166d9ede307e76776e2d92df2d22',
 horizon:'ba0b826494236b4874303f5e34f8735fd9a37f5f05a3a5f7b0e56cdef812840c',
 nourish:'cf86c9171033e3e4455a4baa30a60f40177fa1172e7265a3f32cde66ee34f07c',
 precision:'6c4a6e92615614ffc69c57bca33154de4a76f5b264b766bb3bbbb31d37c14166',
 professor:'06d61f99a24ca33d836ce7496d2bf4cbc1b1b1003c1ceb433bcf78f5e576747e',
 robot:'54182caef2bc2fa0943376f52fe73e83bbb7366edd6d3d163c6ee492f45b49a2'
}
const routes=[
 'mamba','eject','ejectVoice','pull','missile','terrain','sink','traffic','proximity','gearCheck',
 'powerAlarm','weaponAlarm','engineAlarm','shieldAlarm','coolAlarm','driveAlarm','radarAlarm','system',
 'qtTicks','qtDisconnect','gearUp','gearDown','doorOpen','doorShut','lock','unlock','coupled','vtol',
 'fire','atcCall','cabinPA','welcomePilot','welcomeCaptain','welcomeGunner','welcomeEngineer','welcomeTorpedo','easonAck'
]
const freshProfile=()=>{
 const p=join(home,'.readonly-audit-'+process.pid)
 if(fs.existsSync(p))throw Error('unexpected profile')
 return p
}
function checkAudio(){
 const policy=require(join(home,'alert-policy.cjs')),dir=freshProfile()
 const {open,titleKeys}=require(join(home,'alert-clips.cjs'))
 const bank=open(dir),factory=policy.factory(),active=bank.active(factory)
 const tone=require(join(app,'src/renderer/v5/alert-tone.js'))
 const pref=require(join(home,'preferences.cjs')).preferences(dir,'zh')
 const cfg=require(join(home,'latitude.cjs')).settings(dir,'zh',pref).read()
 ok(cfg.audioEnabled===true&&cfg.tourVoice===true&&cfg.briefingVoice===true&&cfg.alertVolume>0,'fresh playback settings')
 ok(cfg.phoneBriefings===false,'phone briefings require opt-in')
 ok(cfg.titlesEnabled===true&&pref.value.sound===true&&pref.value.volume>0,'title sound defaults')
 only(titleKeys,['original','cinematic','military','engineering'],'title switches')
 const titles=bank.titleMix()
 for(const key of titleKeys)ok(titles[key]?.on===true&&titles[key].level>0&&!titles[key].pcm,'default title '+key)
 only(Object.keys(bank.list()),[...routes,...titleKeys],'settings audio rows')
 const empty=policy.blank(),off=['mamba','proximity'],samples=[]
 for(const labels of [policy.order,tone.keys,Object.keys(factory),Object.keys(active),Object.keys(cfg.alerts)]){
  ok(labels.length===routes.length,'audio key count')
  only(labels,routes,'audio keys')
 }
 for(const k of routes){
  const custom=off.includes(k),output=custom?'off':'computer'
  ok(policy.importedOnly(k)===custom&&empty[k]==='off','off fallback '+k)
  ok([factory,active,cfg.alerts].every(o=>o[k]===output),'fresh output '+k)
  const level=bank.adjust(k,cfg.alertVolume)
  ok(Number.isFinite(level)&&(custom?level===0:level>0&&level<=100),'fresh level '+k)
  const prepared=bank.playback(k,{className:'RSI_Polaris'})
  if(custom){
   // Some deprecated renderer data exists but must never become active
   // when no replacement has been supplied by the player.
   ok(!prepared&&bank.active({...factory,[k]:'phone'})[k]==='off','import-only '+k)
   continue
  }
  const alt=k==='atcCall'?['short','double','triple']:['combat','civil']
  for(const variant of alt){
   if(prepared){
    const raw=Buffer.from(prepared,'base64')
    ok(raw.toString('base64')===prepared&&raw.length<=320000&&pcm(raw,k+' '+variant)>0,'main PCM '+k)
    samples.push({key:k,source:'main',bytes:raw.length})
    break
   }
   const floats=tone.audio(k,variant)
   ok(floats?.length>200&&floats.every(Number.isFinite)&&floats.some(n=>Math.abs(n)>0.003),'panel PCM '+k+' '+variant)
   samples.push({key:k,source:'panel',variant,frames:floats?.length})
  }
 }
 ok(!fs.existsSync(dir),'read-only audio profile')
 return {routes:routes.length,defaultComputer:routes.length-off.length,importOnly:off,previewOnly:['fire','atcCall'],titleSwitches:titleKeys.length,manifest:samples}
}
async function checkVoice(){
 const name='StarLatitude.Voice.exe',sub='build/generated/'+name
 const cfg=require(join(src,'build/windows.cjs'))
 const built=dist&&generatedRoot?path.resolve(generatedRoot):src
 const expected=json(join(built,'build/generated/runner.json')).voiceSha256
 const bytes=read(join(built,sub)),actual=sha(bytes)
 ok(cfg.extraResources.some(f=>f.from===sub&&f.to===name),'voice helper resource rule')
 ok(bytes.length>=1024&&bytes.readUInt16LE(0)===0x5a4d&&bytes.readUInt32LE(bytes.readUInt32LE(60))===0x4550,'voice helper PE')
 ok(expected===actual,'stale voiceSha256 in build/generated/runner.json. Rebuild via build-updater.cjs before packaging')
 if(dist)ok(sha(read(join(dist,'resources',name)))===actual,'staged voice helper hash')
 const service=require(join(home,'voice-service.cjs')),dir=freshProfile(),attempts=[]
 const unexpected=label=>()=>{attempts.push(label);throw Error('unexpected '+label)}
 const engine=Object.fromEntries(['probe','devices','listen','meter','selected'].map(k=>[k,unexpected(k)]))
 const adapter={status:()=>null,open:unexpected('phone'),test:unexpected('test'),close:()=>{}}
 // A fake adapter and a deliberately absent directory. This check never
 // launches the native binary, enumerates devices or asks for a microphone.
 const prefs=service.storage(dir).read(),win={isDestroyed:()=>true}
 const desk=service.create({dir,win,engine,enabled:()=>true,panels:()=>({phoneMic:adapter}),
   store:{read:()=>prefs,save:unexpected('write')},receive:async on=>{if(on)attempts.push('stream')}})
 try{
  desk.start()
  const f=desk.summary()
  ok(f.phase==='off'&&!f.live&&!f.enabled&&!f.remote&&!f.manual&&!f.continuous&&!f.probed&&!f.meter&&!f.phone,'cold microphone opt-out')
  ok(!prefs.input&&prefs.manual===false&&prefs.continuous===false&&prefs.remote===false,'no input selected or listening by default')
  for(const origin of ['phone','key','test','panel'])ok(!desk.wake(origin,()=>true),'unapproved wake '+origin)
  for(const mode of [{manual:true},{continuous:true},{manual:true,remote:true,input:'phone'}]){
   const r=await desk.run('apply',{...prefs,...mode})
   ok(r.ok===false&&r.reason==='confirm','input mode without explicit confirmation')
  }
  ok(service.WINDOW===6000,'wake timeout')
 }finally{desk.close()}
 ok(!attempts.length&&!fs.existsSync(dir),'no microphone, input service or profile write')
 return {helper:actual,manifestMatches:expected===actual,staged:!!dist,input:'off',helperLaunched:false,windowMs:service.WINDOW}
}
function shippedTracks(){
 const output=require('./mission-media.cjs').approved(),names=Object.keys(output.files)
 if(['0.6.0','0.6.1','0.6.2'].includes(output.version)){
  const radio=Object.keys(require('./mission-media.cjs').supplements())
  ok(radio.length===71&&radio.filter(k=>k.endsWith('-radio16.mp3')).length===30,'arrival radio inventory')
  const signal=output.files['arrival-signal-b.mp3']
  ok(signal?.sha256==='ea4726b8a9eb1704aaf0cacfea471e4f7598cc956830e6e27e702277d408ed17'&&signal.bytes===4077&&signal.duration===0.272,'approved arrival radio cue')
 }
 ok(output.version===result.sections.inventory?.version&&names.length===({'0.6.1':168+71+1,'0.6.2':168+71+1,'0.6.0':168+71+1,'0.5.2':92,'0.5.1':78})[output.version]&&output.codec==='mp3','approved film manifest')
 only(files(v5,/\.mp3$/i),names,'film audio')
 let bytes=0,seconds=0
 for(const key of names){
  if(!ok(/^[a-z0-9-]+\.mp3$/.test(key),'invalid clip name'))continue
  const info=output.files[key],raw=read(join(v5,key))
  ok(info.channels===1&&info.sampleRate===48000&&info.duration>0&&info.bytes===raw.length&&sha(raw)===info.sha256,'approved film '+key)
  bytes+=raw.length;seconds+=info.duration
 }
 return {files:names.length,bytes,approvedSeconds:+seconds.toFixed(3)}
}
function voice(){
 const names=['cabin','mil-in','mil-out','anchor-evac','professor-pa-Captain','robot-pa-Captain',
   'evac-cabin','evac-general',...Array.from('abcde',k=>'navy-'+k)]
 const voices=['anchor','precision','horizon','nourish','professor','robot'],effects=['pa','radio']
 const fx=require(join(home,'boarding-voices.cjs')),clips=new Set()
 const master=['welcomeCaptain','welcomeGunner','welcomeTorpedo','welcomePilot','welcomeEngineer']
 only(Object.keys(fx.roles),master,'boarding role')
 for(const voice of voices){
  const id='ack-'+voice
  names.push(id)
  const raw=read(join(home,'voices',id+'.wav'))
  ok(sha(raw)===expectedAck[voice],'cue source '+id)
  for(const effect of effects){
   const out=fx.make('easonAck',{className:'RSI_Polaris'},{...fx.defaults,voice,effect})
   if(!ok(out?.clip===id&&out.voice===voice&&out.effect==='reply',id+' '+effect+' selection'))continue
   ok(Buffer.from(out.pcm,'base64').equals(raw.subarray(44)),id+' direct reply')
   const cue=out.cues[0]
   ok(out.cues.length===1&&cue?.zh==='随时待命'&&cue?.en==='Standing by.'&&cue.at===0&&cue.until===Math.round((raw.length-44)/32),id+' subtitle')
   clips.add(id)
  }
 }
 for(const voice of voices)for(const effect of effects){
  const cfg={...fx.defaults,voice,effect}
  for(const [className,deck]of [['RSI_Polaris','deck'],['RSI_Aurora_MR','light']]){
   const name=[voice,'evac',deck,effect].join('-')
   names.push(name)
   const out=fx.make('ejectVoice',{className},cfg)
   if(ok(out?.clip===name,name+' resolution')){clips.add(name);const lines=voice==='robot'?[2,3]:voice==='professor'?[3,5]:[3,4]
    const ms=Buffer.from(out.pcm,'base64').length/32
    ok(out.cues.length===lines[deck==='deck'?1:0]&&out.cues.every((q,i)=>q.zh&&q.en&&q.at<q.until&&q.until<=ms&&(!i||out.cues[i-1].until===q.at)),name+' cue timing')}
  }
  for(const role of master){
   const simple=voice==='professor'||voice==='robot'
   const key=role.slice(7),id=[voice,effect,key].join('-')
   if(!simple)names.push(id)
   const out=fx.make(role,{className:'RSI_Polaris'},cfg)
   const revised=typeof fx.easonReply==='function'
   const need=simple?(key==='Captain'?voice+'-pa-Captain':revised?voice+'-welcome-'+effect+'-'+key:'anchor-'+effect+'-'+key):id
   if(simple&&revised&&key!=='Captain')names.push(need)
   if(ok(out?.clip===need,id+' unexpected fallback')){clips.add(out.clip);ok(out.cues[0]?.zh&&out.cues[0]?.en,id+' bilingual cue')}
  }
 }
 ok(fx.make('cabinPA')?.cues.length>=3,'cabin announcement')
 for(const cue of names.filter(q=>/^(navy-|evac-)/.test(q)))ok(fx.sample(cue),'alarm '+cue)
 const selectable=['too-low-gear','fbw-too-low-gear','777-too-low-gear',
  ...['gear-check','gear-up','gear-down','radar-lock'].flatMap(k=>[k,k+'-male'])]
 for(const name of selectable){names.push(name);ok(fx.sample(name),'flight cue '+name)}
 // Glass feedback is not a selectable flight sample or a second spoken reply.
 const modern=result.sections.inventory?.version==='0.5.2'||typeof fx.deskCue==='function'
 if(modern){
  for(const [phase,name] of [['wake','glass-wake'],['timeout','glass-timeout']]){
   const embedded=fx.deskCue(phase)
   names.push(name)
   if(ok(embedded?.clip===name&&embedded.effect==='ui'&&embedded.cues.length===0,'missing '+phase+' UI sound')){
    ok(Buffer.from(embedded.pcm,'base64').equals(read(join(home,'voices',name+'.wav')).subarray(44)),phase+' UI audio')
   }
  }
  ok(fx.deskCue('return')?.pcm===fx.deskCue('wake')?.pcm,'glass return must match original UI sound')
  ok(fx.deskCue('confirmed')===null,'unexpected confirmation cue')
  if(fx.easonReply){
   const shots=new Set()
   for(const voice of voices)for(const effect of ['pa','radio','dry'])for(const phase of ['wake','return']){
    const item=fx.easonReply(phase,{className:'RSI_Polaris'},{...fx.defaults,voice},effect)
    const physical=voice==='robot'&&effect==='dry'?'anchor':voice
    const id=physical==='horizon'&&phase==='return'&&effect==='pa'?'eason-copy':['eason',physical,effect,phase].join('-')
    ok(item?.clip===id&&item?.voice===voice&&item?.effect===effect,'Eason selection '+id)
    ok(item?.cues[0].en===(phase==='wake'?'Standing by.':'Copy that.'),'Eason cue '+id)
    ok(item?.pcm===read(join(home,'voices',id+'.wav')).subarray(44).toString('base64'),'Eason audio '+id)
    shots.add(id)
   }
   ok(shots.size===34,'Eason new master count')
   names.push(...shots)
  }
  const variants=json(join(home,'fighter-zh-pcm.json')), labels=json(join(home,'fighter-zh.json'))
  const expected=['radarAlarm','missile','sink','terrain','pull','gearCheck','shieldAlarm','engineAlarm','coolAlarm','powerAlarm','ejectVoice']
  only(Object.keys(variants),expected,'Chinese alert clips')
  only(Object.keys(labels),expected,'Chinese alert names')
  const hashes=new Set()
  for(const k of expected){
   const names=labels[k],value=variants[k],data=Buffer.from(value,'base64')
   ok(Array.isArray(names)&&names.length===2&&/[\u3400-\u9fff]/.test(names[0])&&/[a-z]/i.test(names[1]),'Chinese alert labeling '+k)
   ok(data.toString('base64')===value&&data.length>1280&&data.length<=320000&&pcm(data,k)>0,'Chinese alert sample '+k)
   hashes.add(sha(data))
  }
  ok(hashes.size===11,'duplicate Chinese alert samples')
 }
 const folder=join(home,'voices')
 only(files(folder,/\.wav$/),names.map(x=>x+'.wav'),'voices')
 const manifest=[]
 for(const name of names){
  const f=join(folder,name+'.wav')
  if(!fs.existsSync(f))continue
  const b=read(f)
  ok(b.length>=684&&b.length<=321024&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,16)==='WAVEfmt '&&
   b.readUInt16LE(20)===1&&b.readUInt16LE(22)===1&&b.readUInt32LE(24)===16000&&b.readUInt16LE(34)===16&&b.toString('ascii',36,40)==='data'&&b.readUInt32LE(40)===b.length-44,'WAV '+name)
  manifest.push({name,seconds:pcm(b.subarray(44),name),sha256:sha(b)})
 }
 ok(new Set(manifest.map(o=>o.sha256)).size===names.length,'speech duplicate or missing recordings')
 return {files:manifest.length,directlyResolved:clips.size,checks:{welcome:60,evacuation:24,cabin:1,alarms:7,flightChoices:selectable.length,ui:modern?2:0,zh:modern?11:0,ack:6,ackModeChecks:fx.easonReply?48:12},manifest}
}
function embedded(){
 const specs=[['flight-audio',v5,'traffic sink pull coupled vtol doorOpen doorShut lock unlock gearUp gearDown atcCall-short atcCall-double atcCall-triple fire qtDisconnect-civil qtDisconnect qtTicks'],
 ['cabin-audio',v5,'eject-civil terrain-civil proximity-civil system-civil'],['warning-audio',v5,'eject missile proximity terrain system'],['flight-chimes',home,'warning evac chime']]
 const entries=[]
 for(const [stem,dir,list]of specs){
  const bank=require(join(dir,stem+(dir===home?'.cjs':'.js')))
  only(Object.keys(bank),list.split(' '),stem)
  for(const [name,s]of Object.entries(bank)){
   const b=Buffer.from(s,'base64')
   ok(s===b.toString('base64'),stem+'/'+name+' base64')
   entries.push({bank:stem,name,seconds:pcm(b,stem+'/'+name),sha256:sha(b)})
  }
 }
 return {files:entries.length,manifest:entries}
}
function films(){
 const titles=['arrival','cinematic-hit-04','cinematic-04-short','cinematic-04-long','cinematic-classic-04-short',
 'cinematic-classic-04-long','tactical-04-short','tactical-04-long'].map(k=>join(home,k+'.wav'))
 const clips=['strike-voice.mp3','nyx-mira.mp3'].map(k=>join(v5,k))
 for(const f of [...titles,...clips]){
  const title=path.basename(f)
  const call=spawnSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels,duration','-of','json',f],{encoding:'utf8',windowsHide:true,timeout:10000})
  if(!ok(call.status===0,'ffprobe '+title))continue
  const s=JSON.parse(call.stdout).streams[0]
  const decode=spawnSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',f,'-map','0:a:0','-f','null','-'],{encoding:'utf8',windowsHide:true,timeout:20000})
  ok(decode.status===0&&+s.duration>.1,'decode '+title)
  allMedia.push({file:title,seconds:+s.duration,rate:+s.sample_rate,channels:s.channels,sha256:sha(read(f))})
 }
 for(const f of clips)ok(txt(join(v5,path.basename(f)==='strike-voice.mp3'?'strike-brief.js':'mission-film-nyx.js')).includes('v5/'+path.basename(f)),'PV sound ref '+path.basename(f))
 return {tracks:allMedia.length,manifest:allMedia}
}

function graphics(){
 const makers=json(join(base,'tools/data/maker-hashes.json')),logoNames=Object.keys(makers).map(x=>'logo-'+x+'.svg')
 const logos=join(renderer,'logos'),head=join(home,'data')
 only(files(logos,/\.svg$/),logoNames,'panel logos')
 only(files(head,/^logo-.*\.svg$/),logoNames,'title logos')
 const images=[]
 for(const name of logoNames){
  const body=read(join(logos,name)),key=name.slice(5,-4)
  ok(sha(body)===makers[key]&&body.equals(read(join(head,name))),'maker '+key)
  const svg=body.toString('utf8')
  ok(/<svg\b/i.test(svg)&&!/<(?:script|foreignObject)\b|(?:xlink:)?href\s*=\s*["'](?:https?:|\/\/)/i.test(svg),'SVG '+key)
 }
 const local=[join(renderer,'idle-nyx.webp'),join(instrument,'assets/icon.png'),...['area18','orison'].map(x=>join(renderer,'landmarks',x+'.png'))]
 for(const item of local){
  const test=spawnSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','json',item],{encoding:'utf8',timeout:7000,windowsHide:true})
  if(!ok(test.status===0,'decode '+path.basename(item)))continue
  const {width,height}=JSON.parse(test.stdout).streams[0]
  ok(width>0&&height>0,'dimensions '+path.basename(item))
  images.push({file:path.basename(item),width,height,sha256:sha(read(item))})
 }
 const scenes=['landmark-relief','port-scenes','strike-hulls','strike-scene','strike-brief','mission-film',
   'mission-film-onyx','mission-film-orison','mission-film-hathor','mission-film-nyx','ship-presence','ship-boot','mirai-boot','boot-timing','command-tour','command-tour-spec','command-tour-fleet']
 const html=['index','demo'].map(page=>txt(join(renderer,page+'.html')))
 for(const n of scenes){
  ok(fs.statSync(join(v5,n+'.js')).size>350,'drawing code '+n)
  for(const [i,s]of html.entries())ok(s.includes('v5/'+n+'.js'),'draw include '+i+' '+n)
 }
 const video=fs.readdirSync(renderer,{recursive:true}).filter(k=>/\.(?:m4v|mp4|webm|avi|mkv|mov)$/i.test(k))
 const rows=require(join(v5,'sites-5.js')).rows
 const counters={},known={}
 for(const row of rows){
  ok(row.name&&row.system&&row.type,'site fields '+row.id)
  counters[row.system]=(counters[row.system]||0)+1
  if(/^(Grim HEX|Seraphim Station|Levski|Orison|Area18)$/i.test(row.name))known[row.name]=[row.zh,row.type]
 }
 return {pairs:logoNames.length,fonts:files(join(renderer,'fonts'),/\.ttf$/).length,images,sceneModules:scenes.length,videos:video,sites:rows.length,counters,known}
}
async function translator(){
 const engine=join(instrument,'assets/news-engine'),pin=json(join(panel,'news-translation.json'))
 const source=join(base,'out/sources/zh-news/engine.tgz'),sourceAvailable=fs.existsSync(source)
 const manifest=[]
 for(const [name,params]of Object.entries(pin.files)){
  const bin=read(join(engine,name))
  ok(bin.length===params.size&&sha(bin)===params.sha256&&new URL(params.url).hostname==='firefox-settings-attachments.cdn.mozilla.net','translation '+name)
  manifest.push({name,bytes:bin.length,sha256:sha(bin)})
 }
 ok(WebAssembly.validate(read(join(engine,'bergamot-translator-worker.wasm'))),'news wasm')
 ok(txt(join(instrument,'licenses/News-Translation.md')).includes(pin.engine.version)&&fs.statSync(join(instrument,'licenses/MPL-2.0.txt')).size>15000,'news notice')
 if(sourceAvailable){
  ok(sha(read(source))===pin.engine.sha256,'BrowserMT tgz')
  // Read upstream tar into memory. Reproduce the marked changes without running the staging command.
  const cmd=[
   'import sys,tarfile,pathlib',
   'archive,folder=sys.argv[1:3]','folder=pathlib.Path(folder)',
   'with tarfile.open(archive,"r:gz") as tar:',
   ' for f in ("bergamot-translator-worker.js","bergamot-translator-worker.wasm","translator-worker.js"):',
   '  src=tar.extractfile("package/worker/"+f).read()',
   '  if f=="translator-worker.js":',
   '   text=src.decode("utf-8")',
   '   orig="new URL("+chr(96)+"file://$"+"{__filename}"+chr(96)+")"',
   '   for before,after in [("readFile(url.pathname)","readFile(url)"),(orig,"require(\'node:url\').pathToFileURL(__filename)"),("workspace: 128","workspace: 24"),("mini-batch-words: 1024","mini-batch-words: 128"),("max-length-break: 128","max-length-break: 56")]:',
   '    if text.count(before)!=1:sys.exit(2)',
   '    text=text.replace(before,after)',
   '   src=("// BrowserMT 0.4.9 MPL-2.0. Modified by Star Latitude: local class export, Windows paths and smaller batch/workspace. See licenses.\\n"+text.split("const worker = new BergamotTranslatorWorker();")[0]+"module.exports = BergamotTranslatorWorker;\\n").encode("utf8")',
   '  if src!=(folder/f).read_bytes():sys.exit(3)'
  ].join('\n')
  const test=spawnSync('python',['-B','-X','utf8','-c',cmd,source,engine],{timeout:12000,windowsHide:true})
  ok(test.status===0,'translation worker origin or patch')
 }else result.notes.push('BrowserMT local tgz unavailable. Source comparison omitted.')
 const localized=await new Promise(resolve=>{
  const w=new Worker(join(panel,'news-worker.cjs'),{workerData:{jobs:[{id:'local',title:'New cargo missions',summary:'Pilots can now buy cargo at the station.'}]},stdout:true,stderr:true})
  const timeout=setTimeout(()=>{w.terminate();resolve(false)},30000)
  let valid=false
  w.on('message',row=>{valid=row.id==='local'&&/\p{Script=Han}/u.test(row.title)&&/\p{Script=Han}/u.test(row.summary)})
  w.on('error',()=>{valid=false})
  w.on('exit',e=>{clearTimeout(timeout);resolve(e===0&&valid)})
 })
 ok(localized,'bundled news worker did not translate')
 return {engine:pin.engine.version,sourceAvailable,localized,manifest}
}
function runtime(){
 const lock=json(join(instrument,'package-lock.json')).packages
 let packages=0
 for(const [k,v]of Object.entries(lock)){
  if(!k.startsWith('node_modules/')||v.dev)continue
  const row=join(instrument,k,'package.json')
  ok(fs.existsSync(row)&&v.version===json(row).version,'runtime '+k)
  packages++
 }
 const qr='qrcode-terminal',folder=join(instrument,'node_modules',qr)
 const all=['index','QR8bitByte','QRBitBuffer','QRErrorCorrectLevel','QRMaskPattern','QRMath','QRMode','QRPolynomial','QRRSBlock','QRUtil'].map(k=>k+'.js')
 only(files(join(folder,'vendor/QRCode'),/\.js$/),all,'QR modules')
 for(const n of [qr,'ws']){
  const path=join(instrument,'node_modules',n)
  for(const f of ['LICENSE','package.json'])ok(fs.statSync(join(path,f)).size>0,n+' '+f)
 }
 ok(txt(join(folder,'vendor/QRCode/index.js')).includes('Kazuhiko Arase')&&txt(join(folder,'vendor/QRCode/index.js')).includes('MIT license'),'vendored QR attribution')
 return {production:packages,qrModules:all.length,qr:json(join(folder,'package.json')).version,ws:json(join(instrument,'node_modules/ws/package.json')).version}
}

function evidence(){
 const d=join(base,'out/试听-1226'),original=join(base,'out/sources'),samples=join(base,'out/qa1226'),mix=join(d,'09-登舰分轨/分轨.json')
 if(!fs.existsSync(mix)){result.notes.push('Local source recordings unavailable. Packaged playback unaffected.');return {available:false}}
 const index=json(mix).clips,manifest=[],saved=new Set(),unique=new Set()
 const one=(id,folder,stem,ext='.mp3')=>{
  const all=files(folder).filter(p=>p.startsWith(stem)&&p.endsWith(ext))
  if(!ok(all.length===1,'origin '+id))return
  const f=join(folder,all[0])
  if(saved.has(f))return
  saved.add(f);manifest.push({id,sha256:sha(read(f))})
 }
 const voice=result.sections.speech?.manifest||[]
 for(const item of index){
  const row=voice.find(v=>v.name===item.key)
  ok(row&&Math.abs(row.seconds-item.duration)<1/16000,'boarding cut '+item.key)
  unique.add(item.key)
  const [n,c]=item.source.split('/')
  if(/^(07|08|10)$/.test(n))one(item.source,join(d,n+'-Artlist'),c+(n==='10'?'':'-'))
 }
 ok(unique.size===46&&saved.size===20,'boarding cut list / originals')
 for(const [title,folder,file]of [['Mira 1',samples,'nyx-mira-callie-warm.mp3'],['Mira 2',samples,'nyx-mira-callie-part2.mp3'],['siren',join(d,'11-舰内'),'12-防空警报-单周期.wav'],
  ...['anchor','precision','horizon','nourish','robot','professor'].map(v=>[v,join(d,'14-撤离'),v+'.mp3'])]){
  const sum=sha(read(join(folder,file))),program=txt(join(__dirname,title.startsWith('Mira ')?'mix-nyx-voice.py':'prepare-evacuation.py'))
  ok(program.toLowerCase().includes(sum),'unmatched source '+title)
  manifest.push({id:title,sha256:sum})
 }
 for(const key of ['newgq1','cvn78','cvn77','LPD27'])one('navy/'+key,original,'navy-'+key,'.wav')
 const radio=process.argv.find(x=>x.startsWith('--recordings='))?.slice(13)
 if(radio){
  const baseNoise=sha(read(join(radio,'32B-2-小队齐答-大羽原件.wav')))
  for(const name of ['mix-nyx-voice.py','prepare-evacuation.py'])ok(txt(join(__dirname,name)).toLowerCase().includes(baseNoise),'unmatched radio reference '+name)
  equal(join(radio,'32G-strike-voice.mp3'),join(v5,'strike-voice.mp3'),'QV user-approved mix')
  manifest.push({id:'radio',sha256:baseNoise})
 }
 const library=process.argv.find(x=>x.startsWith('--sound-library='))?.slice(16)
 if(library)one('navy/E',library,'dayu-25876-')
 return {available:true,boardingCuts:unique.size,sourceFiles:manifest.length,originalQV:!!radio,originalNavE:!!library,manifest}
}
function links(){
 const pages=txt(join(base,'SOURCES.md')).split(/\r?\n/)
 const notes=txt(join(base,'tools/assemble.py')).split("notes = dist/'Notices'")[1]?.split('shutil.copy2(BASE/filename')[0]||''
 const copied=new Set(Array.from(notes.matchAll(/'([^']+)'/g),m=>m[1]))
 const names=new Set()
 for(const row of pages){
  for(const [,ref]of row.matchAll(/\]\(([^)\s]+)\)/g)){
   const file=ref.split('#')[0]
   if(file&&!file.includes(':')&&!file.startsWith('/'))names.add(file)
  }
 }
 const repoOnly=[]
 for(const name of names){
  ok(fs.existsSync(join(base,name)),'source link '+name)
  if(!copied.has(name)&&!name.startsWith('reference/VerseTime'))repoOnly.push(name)
 }
 return {localLinks:names.size,repoOnly}
}
function request(host,key,range){
 return new Promise((resolve,reject)=>{
  if(!host.origin.startsWith('http://127.0.0.1:')||!/^\/[A-Za-z0-9_./-]*$/.test(key))return reject(Error('nonlocal path'))
  const req=http.get(host.origin+key,{headers:range?{Range:range}:{}},res=>{
   const pieces=[]
   res.on('data',b=>pieces.push(b))
   res.on('error',reject)
   res.on('end',()=>resolve({status:res.statusCode,type:res.headers['content-type'],body:Buffer.concat(pieces)}))
  })
  req.setTimeout(7500,()=>req.destroy(Error('loopback timeout')))
  req.on('error',reject)
 })
}
async function loopback(unit,demo){
 const {MobileHost}=req('./mobile-host.cjs'),{WebSocket}=req('ws')
 const host=new MobileHost({permitted:()=>false,press:async()=>{result.errors.push('unexpected control');return 'DENIED'},state:()=>({unit,demo,tour:false,kind:'connected',displayPrefs:{}})})
 let ws
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  if(!host.listening||!host.origin.startsWith('http://127.0.0.1:'))throw Error('host unavailable')
  const ticket=host.invite(),N=ticket.modules.length
  ok(N>=21&&ticket.modules.every(row=>row.length===N&&row.every(q=>typeof q==='boolean')),'QR generation')
  const scripts=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('display not ready')),6500)
   ws=new WebSocket('ws://127.0.0.1:'+host.port+'/display',{origin:host.origin})
   ws.once('open',()=>ws.send(JSON.stringify({pair:ticket.key,expectedUnit:unit})))
   ws.on('error',()=>{clearTimeout(timer);reject(Error('isolated display failed'))})
   ws.on('message',msg=>{
    let [type,payload]=JSON.parse(msg.toString())
    if(type==='hello'){clearTimeout(timer);resolve(payload.code)}
   })
  })
  const assets=new Map([['/','mobile.html'],['/apple-touch-icon.png','../../assets/icon.png'],['/idle-nyx.webp','idle-nyx.webp']])
  for(const rel of [...scripts,...[...txt(join(renderer,'mobile.html')).matchAll(/<(?:script|link)\b[^>]*?\s(?:href|src)="([^"]+)"/ig)].map(x=>x[1])]){
   if(!rel.startsWith('/'))assets.set('/'+rel,rel)
  }
  for(const [folder,re]of [['landmarks',/\.png$/],['logos',/\.svg$/],['fonts',/\.ttf$/]]){
   for(const f of files(join(renderer,folder),re))assets.set('/'+folder+'/'+f,folder+'/'+f)
  }
  let n=0,bytes=0
  for(const [url,rel]of assets){
   const live=await request(host,url)
   const local=join(renderer,rel)
   if(ok(live.status===200&&live.body.equals(read(local)),'mobile '+unit+' '+rel)){n++;bytes+=live.body.length}
  }
  let ranges=0
  for(const file of ['v5/strike-voice.mp3','v5/nyx-mira.mp3']){
   const source=read(join(renderer,file))
   const full=await request(host,'/'+file)
   ok(full.status===200&&full.type==='audio/mpeg'&&full.body.equals(source),'PV '+file)
   for(const [range,page]of [['bytes=0-2047',source.subarray(0,2048)],['bytes=-1024',source.subarray(-1024)]]){
    const r=await request(host,'/'+file,range)
    if(ok(r.status===206&&r.body.equals(page),'PV range '+file))ranges++
   }
  }
  return {unit,demo,qr:N,scripts:scripts.length,assetFiles:n,bytes,pv:2,ranges}
 }finally{ws?.terminate();host.stop()}
}
async function run(){
 await between('inventory',inventory)
 if(dist&&result.errors.length){
  result.notes.push('Package verification failed. Runtime checks skipped.')
  console.log(JSON.stringify(result,null,2));process.exitCode=1;return
 }
 await between('speech',voice)
 await between('audio',checkAudio)
 await between('voiceInput',checkVoice)
 await between('approvedTracks',shippedTracks)
 await between('embedded',embedded)
 await between('films',films)
 await between('graphics',graphics)
 await between('evidence',evidence)
 await between('links',links)
 await between('translation',translator)
 await between('dependencies',runtime)
 for(const [u,d]of [['phone',false],['desktop',false],['phone',true]])await between(u+(d?'Demo':'Live'),()=>loopback(u,d))
 const compact=Object.fromEntries(Object.entries(result.sections).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).filter(([f])=>!['manifest','images'].includes(f)))]))
 const summary=process.argv.includes('--json')?result:{...result,sections:compact}
 console.log(JSON.stringify(summary,null,2))
 if(result.errors.length)process.exitCode=1
}
run().catch(e=>{console.error(e.code||'audit failed');process.exitCode=1})
