'use strict'
// Only microphone intent, shortcut, device selection and language are persistent. Authorization,
// seat epoch, command results and the six-second window never go on disk.
const fs=require('node:fs'),path=require('node:path')
const {windowsEngine,validInput}=require('./voice-engine.cjs')
const voiceKeys=require('./voice-keycodes.cjs')
const {isIntent,build}=require('./voice-library.cjs')
const WINDOW=6000, RETURN_DELAY=800
const defaults=()=>({manual:false,continuous:false,remote:false,lang:'zh'})
function config(v){
 if(!v||typeof v!=='object'||!['en','zh'].includes(v.lang)||
    ['manual','continuous'].some(k=>typeof v[k]!=='boolean')||
    v.remote!==undefined&&typeof v.remote!=='boolean'||v.shortcut!==undefined&&!voiceKeys.valid(v.shortcut))return null
 if(v.input!==undefined&&!validInput(v.input))return null
 return {lang:v.lang,manual:v.manual,continuous:v.continuous,remote:false,
  ...(v.shortcut&&v.shortcut!==voiceKeys.presets[0]?{shortcut:v.shortcut}:{}),
  ...(v.input&&v.input!=='default'?{input:v.input}:{})}
}
const any=v=>v.manual||v.continuous
function storage(dir){
 const file=path.join(dir,'voice-input-v1.json')
 function read(){
  try{
   if(fs.statSync(file).size>768)return defaults()
   const v=JSON.parse(fs.readFileSync(file,'utf8'))
   return v.version===1&&config(v)||defaults()
  }catch{return defaults()}
 }
 function save(v){
  try{
   fs.writeFileSync(file+'.tmp',JSON.stringify({version:1,...config(v)}),{mode:0o600})
   fs.renameSync(file+'.tmp',file)
   return true
  }catch{return false}
 }
 return {read,save}
}
function create({dir,win,packaged,panels,enabled,receive,settings,announce=()=>{},watchKey=null,usage=null,assistant=null,gameFront=null,bringDesk=null,
 engine=windowsEngine(packaged),now=Date.now,store=storage(dir),schedule=setTimeout,unschedule=clearTimeout}){
 let confirmUsage
 let prefs=config(store.read())||defaults(),closed=false,started=false,suspended=false,probed=false,probing=null,languages={}
 let listener=null,revision=0,seat='',armedUntil=0,phase='off',reason='',output='',last='',origin=''
 let timer,expiry,returnCue,probeError='',delay=0,readyAfter=0,waitSince=0,selecting=false,stopping=false,armAfterStart=false
 let remoteAllowed=null,streaming=null
 let meter=null,tester=null,testEnd,testing=0,deadline=0,phoneRun=0,link=null,linking=false
 const current=()=>prefs.input||'default'
 let observed=null,unwatch=null
 const mobile=()=>link||panels()?.phoneMic
 const readyPhone=()=>{
  const state=link?.status()
  return !!state&&state.available!==false&&!state.paused&&!state.testOnly&&
    (!state.auto||state.bound)&&['ready','streaming'].includes(state.phase)
 }
 const canUse=()=>current()!=='phone'||readyPhone()
 function disconnect(hard=false){
  ++phoneRun
  const was=link||hard&&observed
  link=null
  if(was)was.close(hard)
 }
 // The panel may be created after the settings window. Watching the native
 // handshake changes the UI only: never claim the stream on a ready event.
 function attachPhone(){
  if(closed||!started)return
  const adapter=panels()?.phoneMic||null
  if(adapter===observed)return
  unwatch?.();unwatch=null
  const changed=!!observed
  if(link&&link!==adapter){
   disconnect(true)
   if(meter?.running&&meter.input==='phone')stopTest('offline',true)
   else if(current()==='phone'&&any(prefs))fail('offline')
  }
  observed=adapter
  unwatch=adapter?.watch?.(()=>{
   if(!closed&&observed===adapter&&link!==adapter)notify(true)
  })
  if(changed||adapter?.status?.()?.auto)notify(true)
 }
 function reportLevel(value){
  if(!meter?.running||!Number.isFinite(value))return
  const level=Math.max(0,Math.min(100,Math.round((20*Math.log10(Math.max(.000001,Math.min(1,value)))+46)*100/43)))
  meter.level=level;meter.peak=Math.max(level,meter.peak)
  meter.remaining=Math.max(0,deadline-now());notify(true)
 }
 function stopTest(reason='',resume=false){
  if(!meter?.running)return
  ++testing
  unschedule(testEnd);testEnd=undefined
  const old=tester;tester=null
  meter={...meter,reason,level:0,remaining:0,running:false}
  old?.close()
  if(meter.input==='phone'){
   if(link?.status()?.testOnly)disconnect()
   else link?.test(false)
  }
  if(resume&&!closed)void sync().catch(()=>fail('runtime'))
 }
 async function test(input){
  if(!validInput(input))return 'offline'
  if(busy||selecting||linking||meter?.running)return 'busy'
  if(input==='phone'&&!readyPhone()){
   const why=await connect('test')
   if(why)return why
   if(!link||closed||!enabled()){disconnect();return 'offline'}
  }
  ++batch
  end()
  const id=++testing
  deadline=now()+10000
  meter={input,running:true,level:0,peak:0,remaining:10000,reason:''}
  status('testing')
  testEnd=schedule(()=>{if(id===testing)stopTest('',true)},10000)
  testEnd?.unref?.()
  try{
   if(input==='phone'){
    if(!link?.test(true)){stopTest('offline',true);return 'offline'}
   }else{
    tester=engine.meter(input,(what,value)=>{
     if(id!==testing||closed)return
     if(what==='level')reportLevel(value)
     if(what==='end')stopTest(value,true)
    })
   }
  }catch{stopTest('device',true);return 'device'}
  return ''
 }
 async function connect(intent='legacy'){
  const automatic=intent!=='legacy',levels=intent==='test'
  if(linking||selecting&&intent!=='apply'||meter?.running||busy)return 'busy'
  const adapter=panels()?.phoneMic
  if(!adapter)return 'offline'
  const initial=adapter.status()
  if(automatic){
   // No implicit QR fallback. A direct handoff is possible only on a
   // verified, inactive, foreground native connection already in ready.
   if(!initial?.auto||initial.phase!=='ready'||initial.available!==true||
      initial.paused||initial.bound)return 'offline'
  }else if(['pairing','starting','streaming','test','ready'].includes(initial?.phase))return 'busy'
  linking=true
  const id=++phoneRun
  link=adapter
  const authorized=()=>id===phoneRun&&started&&enabled()&&!closed&&link===adapter&&adapter===panels()?.phoneMic
  let resumeManual=false
  try{
   const report=await adapter.open({authorized,legacy:!automatic,test:levels,onPcm:levels?null:chunk=>{
    if(!authorized()||current()!=='phone'||!permitted()||!listener||seat!==pilot()||!validSession()||!['standby','listening','result','sending'].includes(phase))return
    if(!listener.feed?.(chunk))fail('device')
   },onState:next=>{
    if(!authorized())return
    if(next.phase==='test'&&meter?.running&&meter.input==='phone'){reportLevel(next.level);return}
    if(next.phase==='off'||next.paused){
     const muted=next.phase==='off'
     if(muted){++phoneRun;link=null}
     if(meter?.running&&meter.input==='phone'){stopTest(muted?next.reason||'offline':'paused',true);return}
     if(current()==='phone'&&any(prefs)&&!meter?.running){
      // Native rotation keeps an authenticated session only while available.
      // Re-arm manual standby after the idle ACK. Continuous input requires consent again.
      resumeManual=!muted&&!levels&&prefs.manual&&!prefs.continuous&&!suspended
      if(resumeManual){end();status('checking','paused');return}
      fail(muted?'offline':'paused');return
     }
    }
    if(resumeManual&&next.phase==='ready'&&!next.paused&&current()==='phone'&&
       prefs.manual&&!prefs.continuous&&!meter?.running&&!suspended&&!selecting){
     resumeManual=false
     void sync().catch(()=>fail('runtime'));return
    }
    notify(true)
   }})
   if(!authorized()||!report?.phase||report.phase==='off'||automatic&&
      (!report.auto||!report.bound||report.paused||!!report.testOnly!==levels)){
    if(id===phoneRun)disconnect()
    return report?.reason||'offline'
   }
   return ''
  }catch{if(id===phoneRun)disconnect();return 'offline'}
  finally{linking=false}
 }

 const validSession=()=>origin!=='phone'||remoteAllowed?.()===true
 let busy=false,batch=0,acknowledged=0,rejected=0
 const permitted=()=>started&&enabled()&&!suspended&&!closed&&!meter?.running&&any(prefs)
 const HOME='@console'
 // Foreground is re-read at wake, at recognition and before the completion
 // cue. A running game in the background does not own the microphone.
 function foreground(){
  if(!gameFront)return assistant?.active()?'desk':'game'
  try{const v=gameFront();return v===true?'game':v===false?'desk':''}catch{return ''}
 }
 const pilot=()=>{
  if(!permitted())return ''
  const where=foreground()
  if(where==='desk')return assistant?.active()?HOME:''
  return where==='game'?panels()?.deck?.voiceSeat?.()||'':''
 }
 const onDesktop=()=>seat===HOME||(!seat&&!!assistant?.active()&&foreground()==='desk')
 const forPanel=()=>onDesktop()?{phase:'off',enabled:false,manual:false,live:false,until:0}:visible()
 const active=()=>!!listener&&phase!=='starting'
 const canWake=()=>permitted()&&prefs.manual&&!['error','checking','off'].includes(phase)
 const visible=()=>({
  phase,reason,action:last,status:output,until:armedUntil,source:origin,
  manual:canWake(),remote:false,
  live:active(),enabled:permitted(),continuous:prefs.continuous&&permitted()
 })
 let stopKey=null,registered='',keyState='off'
 const releaseKey=()=>{
  const stop=stopKey
  registered='';stopKey=null;keyState='off'
  stop?.()
 }
 const bindKey=()=>{
  const key=watchKey&&canWake()?(prefs.shortcut||voiceKeys.presets[0]):''
  if(registered===key)return
  releaseKey()
  if(!key)return
  registered=key
  try{
   stopKey=watchKey({key,wake:()=>wake('key'),live:()=>canWake()&&registered===key,report:next=>{
    if(registered!==key||keyState===next)return
    keyState=next
    queueMicrotask(()=>{if(!closed&&registered===key&&keyState===next)notify(true)})
   }})
  }catch{keyState='conflict'}
 }
 const summary=()=>({...visible(),desktop:onDesktop(),keyState,meter:meter?{...meter}:null,phone:mobile()?.status?.()||null,prefs:{...prefs},languages:{...languages},probed,probeError,acknowledged,rejected})
 function notify(localOnly=false){
  if(closed)return
  bindKey()
  if(canWake())win.slVoiceWake=()=>wake('deck')
  else delete win.slVoiceWake
  win.slVoiceListening=active()&&!!armedUntil
  if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('voice-changed',summary())
  if(!localOnly)panels()?.voiceState?.(forPanel())
 }
 function status(next,why='',result='',action=''){
  phase=next;reason=why;output=result;last=action
  notify()
 }
 function cutSource(){
  const hub=streaming;streaming=null
  hub?.listen(false)
 }
 function clearReturn(){
  unschedule(returnCue);returnCue=undefined
 }
 function replyAfterCommand(action,since){
  // Acknowledges an accepted instruction. Only telemetry may set 'confirmed'.
  // An individual wake and a one-shot voice command take different paths.
  clearReturn()
  const turn=revision,atSeat=seat
  const due=since+RETURN_DELAY
  if(now()-since>1000)return
  returnCue=schedule(()=>{
   returnCue=undefined
   if(turn!==revision||closed||!permitted()||!canUse()||!atSeat||atSeat!==pilot()||
      phase!=='result'||action!==last||!['sent','confirmed','unchanged','opened'].includes(output)||now()-since>1050)return
   try{announce('return',atSeat===HOME)}catch{}
  },Math.max(0,due-now()))
  returnCue?.unref?.()
 }
 function endProcess(){
  clearReturn()
  ++revision
  const old=listener
  listener=null
  armedUntil=0;armAfterStart=false
  unschedule(expiry);expiry=undefined
  old?.close();cutSource()
 }
 function end(){
  unschedule(timer);timer=undefined
  endProcess();seat='';busy=false;origin='';delay=0;remoteAllowed=null
 }
 function checkLater(ms=340){
  unschedule(timer)
  if(!permitted())return
  timer=schedule(tick,ms)
  timer?.unref?.()
 }
 function fail(why){
  end()
  status('error',why)
 }
 let deviceFollowup=false
 function arm(followup=false){
  if(!listener||!permitted()||busy||armedUntil)return false
  deviceFollowup=followup
  armedUntil=now()+WINDOW
  const id=revision
  expiry=schedule(()=>{if(id===revision&&armedUntil)finish('timeout','')},WINDOW)
  expiry?.unref?.()
  status('listening')
  clearReturn()
  if(!followup)try{announce('wake',seat===HOME)}catch{}
  return true
 }
 function finish(result,action){
  if(result==='timeout'&&seat===HOME&&seat===pilot()&&armedUntil&&canUse()&&validSession()){
   try{announce('timeout',true)}catch{}
  }
  busy=false
  remoteAllowed=null
  if(prefs.continuous&&listener){
   armedUntil=0;unschedule(expiry);expiry=undefined
  }else endProcess()
  delay=now()+1650;readyAfter=now()+980
  status('result','',result,action)
  checkLater(250)
 }
 async function accepted(word){
  const ms=now()
  if(!permitted()||!listener||!['listening','standby'].includes(phase)||busy||ms<readyAfter)return
  if(!validSession()||seat!==pilot()){end();status('waiting');checkLater();return}
  if(!armedUntil&&word.id==='wake'&&prefs.continuous){origin='wake';arm();return}
  if(armedUntil&&ms>=armedUntil){finish('timeout','');return}
  if(word.id==='cancel'&&armedUntil){finish('cancel','');return}
  const route=isIntent(word,prefs.lang)
  if(!route||(seat===HOME)!==(route==='desk'))return
  if(!armedUntil&&!(prefs.continuous&&word.prompt===true))return
  if(!armedUntil)origin='wake'
  const turn=revision
  if(deviceFollowup&&armedUntil&&(route!=='desk'||word.id!=='desk.learn'||!['ios','android','harmony','laptop'].includes(word.value)))return
  const askDevice=route==='desk'&&word.id==='desk.learn'&&word.value==='choose'
  busy=true
  if(!prefs.continuous&&!askDevice){listener.close();listener=null;cutSource()}
  unschedule(expiry);armedUntil=0
  status('sending','','',word.id)
  let reply='blocked'
  if(route==='desk'){
   try{
    const local=await assistant.execute(word,prefs.lang)
    if(local.ok)reply=local.same?'unchanged':'opened'
    else if(['file','noevent','bounds','closed'].includes(local.reason))reply='unavailable'
   }catch{}
  }else try{reply=route==='view'?await panels()?.viewAction?.(word.id,word.value,seat):await panels()?.deck?.voice?.(word.id,seat)}catch{}
  if(turn!==revision||closed)return
  const allowed=route==='view'||route==='desk'?['opened','unchanged','blocked','unavailable']:['unchanged','blocked','seat','unknown','stale','sent','busy']
  if(!allowed.includes(reply))reply='blocked'
  if(reply==='sent'||reply==='opened'||reply==='unchanged'&&route==='desk')acknowledged++;else rejected++
  confirmUsage=null
  if(reply==='sent'||reply==='opened')try{
   confirmUsage=usage?.({source:route==='desk'?'desk':'speech',id:word.id,value:word.value,state:reply})
  }catch{}
  // Continue the same visible desktop request for a single clarification.
  // Do not start another listener or extend access into the game.
  if(askDevice&&reply==='opened'&&listener&&validSession()&&seat===HOME&&seat===pilot()&&permitted()){
   busy=false;readyAfter=now()+190;arm(true);return
  }
  finish(reply,word.id)
  if(['sent','unchanged','opened'].includes(reply))replyAfterCommand(word.id,ms)
 }
 function startProcess(key){
  if(!key||!permitted()||listener||!languages[prefs.lang])return false
  const token=++revision
  seat=key
  waitSince=now()
  try{
   listener=engine.listen({desktop:key===HOME,input:current(),lang:prefs.lang,locale:languages[prefs.lang],continuous:prefs.continuous,
    emit(kind,data){
     if(token!==revision||!permitted())return
     if(kind==='ready'){
      if(!seat||!validSession()||seat!==pilot()){end();status('waiting');checkLater();return}
      if(current()==='phone'){
       if(!readyPhone()||!link.listen(true)){fail('offline');return}
       streaming=link
      }
      if(armAfterStart){armAfterStart=false;arm()}else status('standby')
      return
     }
     if(kind==='timeout'){
      if(!prefs.continuous){finish('timeout','');return}
      if(now()-waitSince<5000){fail('stopped');return}
      end();status('waiting');checkLater();return
     }
     if(kind==='error'){fail(data);return}
     if(kind==='reject'&&armedUntil){
      rejected++;status('listening','confidence')
      return
     }
     if(kind==='match')void accepted(data)
    }})
   status('starting');checkLater(200)
   return true
  }catch{fail('runtime');return false}
 }
 function tick(){
  if(!permitted()){end();return}
  if(busy){checkLater(240);return}
  if(!canUse()){fail('offline');return}
  const key=pilot()
  if(listener&&(seat!==key||phase!=='result'&&!validSession())){end();status('waiting');checkLater();return}
  if(listener&&phase==='starting'&&now()-waitSince>8000){fail('runtime');return}
  if(phase==='result'&&output==='sent'&&now()<delay&&panels()?.deck?.confirmed?.(last,seat)){
   try{confirmUsage?.()}catch{}
   confirmUsage=null;status('result','','confirmed',last)
  }
  if(phase==='result'&&now()>=delay){
   origin=''
   status(listener?'standby':key?'ready':'waiting')
  }
  if(!listener&&phase!=='result'){
   seat=''
   if(key&&prefs.continuous){startProcess(key);return}
   const next=key?'ready':'waiting'
   if(phase!==next)status(next)
  }
  checkLater(listener?270:690)
 }
 function wake(source,authorized){
  if((source==='console'?(!permitted()||!assistant?.active()||!languages[prefs.lang]||!canUse()):(!canWake()||!['key','test','deck'].includes(source)))||
    phase==='error'||armedUntil||busy||now()<readyAfter)return false
  const target=foreground()
  if(!target)return false
  // Only a deliberate hardware input may restore Star Latitude. Never grab
  // focus on passive wake, hot mic, a timer, or an unavailable in-game seat.
  if(source==='deck'&&target==='desk'&&!assistant?.active()&&bringDesk){
   if(!bringDesk()||target!==foreground())return false
  }
  const key=pilot()
  if(!key||listener&&key!==seat){end();status('waiting');checkLater();if(!key)return false}
  if(target!==foreground()||(key===HOME)!==(target==='desk'))return false
  if(listener&&phase==='starting'){
   if(armAfterStart||source!=='deck'&&source!=='key')return false
   origin=source;armAfterStart=true;return true
  }
  origin=source
  remoteAllowed=source==='phone'?authorized:null
  if(listener)return arm()
  armAfterStart=true
  return startProcess(key)
 }
 async function probe(force=false){
  if(probing)return probing
  if(probed&&!force)return
  probing=(async()=>{
   try{languages=await engine.probe();probeError=''}
   catch{languages={};probeError='runtime'}
   finally{probed=true;probing=null}
  })()
  await probing
 }
 async function sync(){
  const id=++batch
  end()
  if(!permitted()){
   if(id===batch)status(suspended&&any(prefs)?'error':'off',suspended&&any(prefs)?'suspended':'')
   await receive(false)
   return
  }
  status('checking')
  await probe()
  if(id!==batch||!permitted())return
  if(!languages[prefs.lang]){await receive(false);if(id===batch)fail(probeError||'language');return}
  await receive(true)
  if(id!==batch||!permitted())return
  if(!assistant&&!panels()?.deck?.voiceSeat){fail('runtime');return}
  tick()
 }
 async function run(action,arg){
  if(!enabled()||closed)return {ok:false,reason:'denied'}
  // Read only the same offline vocabulary the selected recognizer uses.
  // Do not attach a phone, probe a device or send an audio event for a lookup.
  if(action==='assist'){
   if(!assistant||busy||armedUntil||phase==='starting'||!arg||typeof arg!=='object')return {ok:false,reason:'busy'}
   return assistant.query(arg)
  }
  if(action==='checkPhrase'){
   if(!['zh','en'].includes(arg?.lang)||typeof arg?.text!=='string'||!arg.text.trim()||arg.text.length>100)return {ok:false}
   // Dry run. No microphone, send, playback, settings write or press is reachable here.
   const {resolve}=require('./voice-library.cjs'),{lookup}=require('./voice-assistant.cjs')
   const game=resolve(arg.text,arg.lang),desk=lookup(arg.text,arg.lang)
   const results=[game,desk.word].filter(Boolean).map(v=>({id:v.id,text:v.text,place:v.kind==='desk'?'desk':'game'}))
   return {ok:true,results,closest:results.length?'':desk.alternatives?.[0]||''}
  }
  if(action==='phrases'){
   if(arg!=='zh'&&arg!=='en')return {ok:false,reason:'language'}
   const groups=Object.create(null)
   for(const {text,id} of build(arg).items)(groups[id]??=[]).push(text)
   const desktop=Object.create(null)
   for(const {text,id,kind} of build(arg,true).items)if(kind==='desk')(desktop[id]??=[]).push(text)
   return {ok:true,groups,desktop}
  }
  attachPhone()
  const result=(ok=true,reason='')=>({ok,reason,state:summary()})
  if(action==='read')return result()
  if(action==='devices'){
   try{return {...result(),devices:await engine.devices()}}catch{return result(false,'device')}
  }
  if(action==='phoneLink'){const why=await connect();return result(!why,why)}
  if(action==='phoneClose'){
   const stop=!!meter?.running&&meter.input==='phone'
   if(stop)stopTest('offline')
   disconnect(true)
   if(stop||current()==='phone'&&!meter?.running)await sync()
   else notify(true)
   return result()
  }
  if(action==='testMic'){
   if(!validInput(arg))return result(false,'device')
   const why=await test(arg);return result(!why,why)
  }
  if(action==='stopTest'){stopTest('',true);return result()}
  if(action==='probe'){await probe(true);notify();return result(!probeError,probeError)}
  if(action==='wakeDesk'){const ok=wake('console');return result(ok,ok?'':'waiting')}
  if(action==='wake'){const ok=wake('test');return result(ok,ok?'':'waiting')}
  if(action==='cancel'){
   if(!listener||busy)return result(false,'inactive')
   if(phase==='starting'){end();status('waiting');checkLater()}
   else finish('cancel','')
   return result()
  }
  if(action==='privacy'||action==='language'||action==='sound'){
   try{await settings(action);return result()}catch{return result(false,'settings')}
  }
  if(action==='restrict'){
   // A revocation may never add a permission, change the selected language
   // or resume a failed microphone. Invalidate an in-flight consent check.
   if(!['manual','continuous'].includes(arg)||!prefs[arg])return result(false,'denied')
   ++batch
   const wasTesting=meter?.running
   if(wasTesting)stopTest()
   const revokeSession=wasTesting||arg==='continuous'||origin==='phone'||
    (arg==='manual'&&['key','panel','test'].includes(origin))
   prefs={...prefs,[arg]:false}
   if(!prefs.manual)prefs.remote=false
   if(!any(prefs)||revokeSession)end()
   const ok=store.save(prefs)
   if(!any(prefs)){suspended=false;disconnect();await sync()}
   else if(phase==='error')notify()
   else if(revokeSession||phase==='checking')await sync()
   else notify()
   return result(ok,ok?'':'storage')
  }
  if(action==='off'){
   batch++;stopTest();end();disconnect();suspended=false
   prefs={...defaults(),lang:prefs.lang,...(prefs.shortcut?{shortcut:prefs.shortcut}:{})}
   const ok=store.save(prefs)
   await sync()
   return result(ok,ok?'':'storage')
  }
  if(action!=='apply'||selecting||linking||meter?.running)return result(false,'denied')
  if(arg?.shortcut!==undefined&&!voiceKeys.valid(arg.shortcut))return result(false,'shortcut')
  const next=config(arg)
  if(!next||!any(next)||arg.confirm!==true)return result(false,'confirm')
  const id=batch
  selecting=true
  try{
   await probe(true)
   if(id!==batch||!enabled()||closed)return result(false,'denied')
   if(!languages[next.lang])return result(false,probeError||'language')
   if(next.input&&engine.selected&&!engine.selected(next.input,next.lang))return result(false,'language')
   if(next.input&&next.input!=='phone'){
    try{if(!(await engine.devices()).some(x=>x.id===next.input))return result(false,'device')}
    catch{return result(false,'device')}
   }
   if(batch!==id||!enabled()||closed)return result(false,'denied')
   const claim=next.input==='phone'&&!readyPhone()
   if(claim){
    const why=await connect('apply')
    if(why)return result(false,why)
    if(batch!==id||!enabled()||closed||!readyPhone()){
     disconnect();return result(false,'offline')
    }
   }
   if(!store.save(next)){
    if(claim)disconnect()
    return result(false,'storage')
   }
   end();if(next.input!=='phone')disconnect()
   prefs=next;suspended=false
   await sync()
   return result(true)
  }finally{selecting=false}
 }
 function start(){
  if(!started&&!closed&&enabled()){
   started=true
   attachPhone()
   if(any(prefs))void sync().catch(()=>fail('runtime'))
  }
 }
 function suspend(){
  if(closed)return
  stopTest();disconnect(true);++batch
  if(!any(prefs)){end();status('off');return}
  suspended=true;end()
  void sync().catch(()=>fail('runtime'))
 }
 function close(){
  if(stopping)return
  stopping=true;closed=true;releaseKey();++batch;unwatch?.();unwatch=null;stopTest();end();disconnect(true);observed=null
  delete win.slVoiceWake;delete win.slVoiceListening
  Promise.resolve(receive(false)).catch(()=>{})
 }
 return {start,close,suspend,wake,run,visible,forPanel,summary,attachPhone}
}
module.exports={create,config,storage,WINDOW}
