'use strict'
// Only microphone preferences, the shortcut, language and desktop duration persist.
// Authorization, seat epochs, commands and the live deadline stay in memory.
const fs=require('node:fs'),path=require('node:path')
const {windowsEngine,validInput}=require('./voice-engine.cjs')
const voiceKeys=require('./voice-keycodes.cjs')
const {isIntent,build}=require('./voice-library.cjs')
const WINDOW=6000, DESKTOP_SECONDS=10, RETURN_DELAY=800
const START_LIMIT=8000,CHECK_LIMIT=7000
const validSeconds=n=>Number.isInteger(n)&&n>=6&&n<=20
const desktopDuration=v=>validSeconds(v?.desktopSeconds)&&v.desktopSeconds!==DESKTOP_SECONDS?{desktopSeconds:v.desktopSeconds}:{}
const modes=['interface','system','zh','en']
const languagePrefs=v=>({...modes.includes(v.langMode)&&{langMode:v.langMode},...typeof v.wakeBoost==='boolean'&&{wakeBoost:v.wakeBoost}})
const defaults=()=>({manual:false,continuous:false,remote:false,lang:'zh'})
function config(v){
 if(!v||typeof v!=='object'||!['en','zh'].includes(v.lang)||
    ['manual','continuous'].some(k=>typeof v[k]!=='boolean')||
    v.remote!==undefined&&typeof v.remote!=='boolean'||v.shortcut!==undefined&&!voiceKeys.valid(v.shortcut))return null
 if(v.input!==undefined&&!validInput(v.input))return null
 if(v.langMode!==undefined&&!modes.includes(v.langMode)||v.wakeBoost!==undefined&&typeof v.wakeBoost!=='boolean')return null
 return {lang:v.lang,manual:v.manual,continuous:v.continuous,remote:false,
  ...desktopDuration(v),...languagePrefs(v),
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
 assistantEnabled=true,interfaceLanguage=null,systemLanguage='zh',engine=windowsEngine(packaged),now=Date.now,store=storage(dir),schedule=setTimeout,unschedule=clearTimeout}){
 let powered=assistantEnabled!==false
 let confirmUsage
 let prefs=config(store.read())||defaults(),closed=false,started=false,suspended=false,probed=false,probing=null,languages={}
 let kws='',ui=interfaceLanguage,preparingWake=false
 // Explicit false is permanent. Existing consent can use an already
 // installed detector, never initiate a download on startup.
 if(prefs.continuous&&prefs.wakeBoost===undefined&&engine.wakeInstalled?.())prefs.wakeBoost=true
 let wakeRequest,wakeReload=false
 function prepareWake(confirmed){
  if(confirmed!==true||closed||!powered)return
  if(preparingWake||!prefs.continuous||!prefs.wakeBoost||!engine.installWake||engine.wakeInstalled?.())return
  preparingWake=true;notify(true)
  const request=wakeRequest=new AbortController()
  void engine.installWake({confirmed,signal:request.signal}).then(ok=>{
   if(request.signal.aborted)return
   if(!ok||closed||!prefs.continuous||!prefs.wakeBoost||!permitted())return
   // If installation finishes mid-sentence, reload on the next idle tick.
   // An existing live turn or a pending response must never be cancelled.
   if(listener&&kws!=='ready'){
    wakeReload=true
    if(!busy&&!armedUntil&&phase==='standby')checkLater(45)
   }
  }).catch(()=>{}).finally(()=>{wakeRequest=undefined;preparingWake=false;if(!closed)notify(true)})
 }
 let wakeMiss,missed=false,missVisibleAfter=0
 function clearMiss(){
  if(wakeMiss!==undefined)unschedule(wakeMiss)
  wakeMiss=undefined;missed=false
 }
 function signalMiss(){
  // Local settings feedback only. Never display or log what was heard.
  if(!prefs.continuous||phase!=='standby'||seat!==HOME||missed||now()<missVisibleAfter||seat!==pilot())return
  missed=true;missVisibleAfter=now()+4000
  wakeMiss=schedule(()=>{clearMiss();if(!closed&&phase==='standby')notify(true)},1800)
  wakeMiss?.unref?.()
  notify(true)
 }
 function scope(){
  const f=foreground()
  return f==='game'?'game':f==='desk'&&assistant?.active()?'desk':'away'
 }
 const mode=v=>v.langMode||(ui?'interface':v.lang)
 const requested=v=>({interface:ui||v.lang,system:systemLanguage==='zh'?'zh':'en'})[mode(v)]||mode(v)
 const supported=(v,lang)=>!!languages[lang]&&(!v.input||!engine.selected||engine.selected(v.input,lang))
 function effective(v){
  const want=requested(v),other=want==='zh'?'en':'zh'
  if(!['interface','system'].includes(mode(v))||!probed||supported(v,want)||!supported(v,other))return want
  return other
 }
 prefs.lang=requested(prefs)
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
  if(closed||!started||!powered)return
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

 let followup='',awaitNext=false
 const validSession=()=>origin!=='phone'||remoteAllowed?.()===true
 let busy=false,batch=0,acknowledged=0,rejected=0
 let desktopQueue=false,sequence=0
 const permitted=()=>powered&&started&&enabled()&&!suspended&&!closed&&!meter?.running&&any(prefs)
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
 const summary=()=>({...visible(),desktop:onDesktop(),sequence,queued:desktopQueue||phase==='starting'&&armAfterStart&&origin==='console',followup:seat===HOME&&armedUntil?followup:'',keyState,kws,preparingWake,wakeInstalled:engine.wakeInstalled?.()===true,scope:scope(),cue:missed?'miss':'',systemLanguage,interfaceLanguage:ui,requestedLanguage:requested(prefs),meter:meter?{...meter}:null,phone:mobile()?.status?.()||null,prefs:{...prefs},languages:{...languages},probed,probeError,acknowledged,rejected})
 function notify(localOnly=false){
  if(closed)return
  ++sequence
  bindKey()
  if(canWake())win.slVoiceWake=()=>wake('deck')
  else delete win.slVoiceWake
  win.slVoiceListening=active()&&!!armedUntil
  if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('voice-changed',summary())
  if(!localOnly)panels()?.voiceState?.(forPanel())
 }
 function status(next,why='',result='',action=''){
  if(next!=='standby')clearMiss()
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
  clearMiss();missVisibleAfter=0
  clearReturn()
  ++revision
  const old=listener
  listener=null;wakeReload=false
  armedUntil=0;armAfterStart=false;desktopQueue=false;awaitNext=false;followup=''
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
 // Window activation can lag a pointer press. Only observe focus, never steal
 // it. A queued click is tied to this window and cannot follow focus to a game.
 function refocus(){
  if(permitted()&&phase==='waiting'&&!listener)checkLater(50)
 }
 function blur(){
  if(desktopQueue){desktopQueue=false;notify(true)}
  if(!permitted()||seat!==HOME||!listener)return
  if(phase==='starting'&&armAfterStart&&origin==='console'){
   end();status('waiting');checkLater();return
  }
  checkLater(50)
 }
 win.on?.('focus',refocus)
 win.on?.('blur',blur)
 function fail(why){
  end()
  status('error',why)
 }
 function arm(step=''){
  if(!listener||!permitted()||busy||armedUntil)return false
  awaitNext=false;followup=step
  // Snapshot the duration now. A slider change never extends a live mic.
  const windowMs=seat===HOME?(prefs.desktopSeconds??DESKTOP_SECONDS)*1000:WINDOW
  armedUntil=now()+windowMs
  const id=revision
  expiry=schedule(()=>{if(id===revision&&armedUntil)finish('timeout','')},windowMs)
  expiry?.unref?.()
  status('listening')
  clearReturn()
  if(!followup)try{announce('wake',seat===HOME)}catch{}
  return true
 }
 function finish(result,action){
  // A successful turn was already acknowledged. Let its optional
  // continuation expire quietly, without a second timeout cue.
  const quiet=result==='timeout'&&followup==='next'
  followup='';awaitNext=false
  if(result==='cancel')clearReturn()
  if(quiet&&listener&&prefs.continuous){
   clearReturn();busy=false;remoteAllowed=null;armedUntil=0
   unschedule(expiry);expiry=undefined;origin='';readyAfter=0;delay=0
   status('standby');checkLater(270);return
  }
  if(result==='timeout'&&seat===HOME&&seat===pilot()&&armedUntil&&canUse()&&validSession()){
   try{announce('timeout',true)}catch{}
  }
  busy=false
  remoteAllowed=null
  if(prefs.continuous&&listener){
   armedUntil=0;unschedule(expiry);expiry=undefined
  }else endProcess()
  awaitNext=!!(listener&&prefs.continuous&&seat===HOME&&origin!=='phone'&&
   (result==='opened'||result==='unchanged')&&permitted()&&validSession()&&seat===pilot())
  delay=now()+(awaitNext?1050:1650);readyAfter=now()+(awaitNext?280:980)
  status('result','',result,action)
  checkLater(250)
 }
 async function accepted(word){
  const ms=now()
  // Only a focused desktop may keep the same confirmed conversation.
  // A foreground/seat change discards the turn, including pending answers.
  if(!permitted()||!listener||busy)return
  const nextTurn=phase==='result'&&seat===HOME&&prefs.continuous&&(word.id==='wake'||word.prompt===true)
  const early=phase==='result'&&awaitNext&&seat===HOME&&(word.id==='cancel'||ms>=readyAfter)
  if(!nextTurn&&!early&&(!['listening','standby'].includes(phase)||ms<readyAfter&&word.id!=='cancel'))return
  if(!validSession()||seat!==pilot()){end();status('waiting');checkLater();return}
  if(armedUntil&&ms>=armedUntil){finish('timeout','');return}
  if(word.id==='cancel'&&(armedUntil||early)){finish('cancel','');return}
  if(word.id==='wake'&&prefs.continuous){
   if(armedUntil&&followup==='next'&&seat===HOME){
    // A quiet follow-up has no prompt. Give one audible acknowledgment
    // if the user asks for Eason again, without extending the mic timer.
    followup='';origin='wake';clearReturn();status('listening')
    try{announce('wake',true)}catch{}
   }else if(!armedUntil){
    if(nextTurn){clearReturn();readyAfter=0;delay=0}
    origin='wake';arm()
   }
   return
  }
  const route=isIntent(word,prefs.lang)
  if(!route||(seat===HOME)!==(route==='desk'))return
  if(!armedUntil&&!early&&!(prefs.continuous&&word.prompt===true))return
  // A brief device label is an answer, not a request for help. A complete
  // "connect HarmonyOS" or "how do I pair my Huawei phone?" is still direct.
  const name=String(word.text||'').replace(/\s+/g,'').toLowerCase()
  if(route==='desk'&&word.id==='desk.learn'&&word.value==='harmony'&&followup!=='device'&&
    !/(?:连|配对|接入|绑定|安装|下载|教程|扫码|怎么|如何|使用|添加|设置|connect|pair|setup|install|guide|tutorial|how|use|scan|add)/.test(name))return
  // Some microphones return only 石墨 for a clipped 实体控制台.
  // Limit the ambiguous two-syllable reply to the explicit theme picker.
  const deckPage=route==='desk'&&word.id==='desk.page'&&word.value==='decks'
  if(route==='desk'&&word.id==='desk.skin'&&word.value==='glassTone/graphite'&&
     followup!=='theme'&&/^(?:石墨|石墨色)(?:啊|吧)?$/.test(name))return
  if(!deckPage&&followup==='theme'&&armedUntil){
   if(route!=='desk')return
   if(word.id==='desk.find'&&word.value==='nyxBriefing'&&require('./voice-assistant.cjs').isNyxAnswer(word.text)){
    word=require('./voice-library.cjs').resolve(prefs.lang==='zh'?'尼克斯一皮肤':'Nyx theme',prefs.lang,true)
   }
   if(word?.id!=='desk.skin'||!/^(?:theme|glassTone)\//.test(word.value))return
  }
  if(!armedUntil&&word.prompt===true)origin='wake'
  const turn=revision
  if(followup==='device'&&armedUntil&&(route!=='desk'||word.id!=='desk.learn'||!['ios','android','harmony','laptop'].includes(word.value)))return
  const askDevice=route==='desk'&&word.id==='desk.learn'&&word.value==='choose'
  const askTheme=route==='desk'&&word.id==='desk.find'&&word.value==='appearance'
  busy=true;clearReturn();awaitNext=false;followup=''
  if(!prefs.continuous&&!askDevice&&!askTheme){listener.close();listener=null;cutSource()}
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
  if((askDevice||askTheme)&&reply==='opened'&&listener&&validSession()&&seat===HOME&&seat===pilot()&&permitted()){
   busy=false;readyAfter=now()+190;arm(askTheme?'theme':'device');return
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
   kws=prefs.wakeBoost&&prefs.continuous?'loading':''
   listener=engine.listen({wakeBoost:prefs.wakeBoost===true,desktop:key===HOME,input:current(),lang:prefs.lang,locale:languages[prefs.lang],continuous:prefs.continuous,
    emit(kind,data){
     if(token!==revision||!permitted())return
     if(kind==='kws'){kws=data?'ready':'unavailable';notify(true);return}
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
     if(kind==='reject'&&!armedUntil){signalMiss();return}
     if(kind==='reject'&&armedUntil){
      rejected++;status('listening','confidence')
      return
     }
     if(kind==='match'){
      if(data?.id!=='wake'&&!data?.prompt&&!armedUntil)signalMiss()
      void accepted(data)
     }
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
  if(listener&&phase==='starting'&&now()-waitSince>=START_LIMIT){fail('start-timeout');return}
  if(phase==='result'&&output==='sent'&&now()<delay&&panels()?.deck?.confirmed?.(last,seat)){
   try{confirmUsage?.()}catch{}
   confirmUsage=null;status('result','','confirmed',last)
  }
  if(phase==='result'&&now()>=delay){
   if(awaitNext&&prefs.continuous&&listener&&key===HOME&&seat===key&&validSession()){
    readyAfter=0
    if(arm('next')){checkLater(270);return}
   }
   awaitNext=false;origin=''
   status(listener?'standby':key?'ready':'waiting')
  }
  if(wakeReload&&phase==='standby'&&listener&&!armedUntil){
   wakeReload=false
   if(prefs.continuous&&prefs.wakeBoost&&kws!=='ready'){
    end();status('waiting');checkLater(45);return
   }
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
    phase==='error'||armedUntil||busy||now()<readyAfter&&source!=='console')return false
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
  if(source==='console'){
   if(target!=='desk'||key!==HOME)return false
   clearReturn();readyAfter=0
  }
  if(listener&&phase==='starting'){
   if(armAfterStart&&origin==='console'&&source==='console')return true
   if(armAfterStart||!['deck','key','console'].includes(source))return false
   origin=source;armAfterStart=true;notify(true);return true
  }
  origin=source
  remoteAllowed=source==='phone'?authorized:null
  if(listener)return arm()
  armAfterStart=true
  return startProcess(key)
 }
 // Checking speech packs and waiting for the panel are separate from opening
 // the mic. Never leave an unresolved check (or a click) pending indefinitely.
 async function bounded(work){
  let limit
  try{
   return await Promise.race([work,new Promise((_,reject)=>{
    limit=schedule(()=>reject(new Error('check-timeout')),CHECK_LIMIT)
    limit?.unref?.()
   })])
  }finally{unschedule(limit)}
 }
 async function probe(force=false){
  if(probing)return probing
  if(probed&&!force)return
  probing=(async()=>{
   try{languages=await bounded(engine.probe());probeError=''}
   catch(err){languages={};probeError=err?.message==='check-timeout'?'check-timeout':'runtime'}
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
  prefs.lang=effective(prefs)
  if(!supported(prefs,prefs.lang)){
   fail(probeError||'language')
   try{await bounded(receive(false))}catch{}
   return
  }
  try{await bounded(receive(true))}
  catch(err){if(id===batch&&permitted())fail(err?.message==='check-timeout'?'check-timeout':'runtime');return}
  if(id!==batch||!permitted())return
  if(!assistant&&!panels()?.deck?.voiceSeat){fail('runtime');return}
  if(desktopQueue){
   desktopQueue=false
   if(assistant?.active()&&foreground()==='desk'&&canUse()&&wake('console'))return
   if(phase==='error')return
  }
  tick()
 }
 async function run(action,arg){
  if(!enabled()||closed)return {ok:false,reason:'denied'}
  if(!powered&&!['off','read'].includes(action))return {ok:false,reason:'off'}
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
  if(action==='languageMode'){
   // Changing a language or an engine can never grant mic access.
   if(!modes.includes(arg)||any(prefs)||selecting||meter?.running)return result(false,'denied')
   const next={...prefs,langMode:arg}
   next.lang=effective(next)
   if(!store.save(next))return result(false,'storage')
   prefs=next;notify(true);return result()
  }
  if(action==='desktopSeconds'){
   if(!validSeconds(arg))return result(false,'duration')
   if((prefs.desktopSeconds??DESKTOP_SECONDS)===arg)return result()
   const next=config({...prefs,desktopSeconds:arg})
   if(!next||!store.save(next))return result(false,'storage')
   prefs=next;notify(true)
   return result()
  }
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
  if(action==='probe'){
   await probe(true)
   if(permitted()&&prefs.lang!==effective(prefs)&&!busy&&!armedUntil)await sync()
   notify();return result(!probeError,probeError)
  }
  if(action==='wakeDesk'){
   if(!permitted())return result(false,reason||(meter?.running?'testing':'off'))
   if(!assistant?.active()||foreground()!=='desk')return result(false,'focus')
   if(!canUse()||reason==='paused')return result(false,'offline')
   if(phase==='checking'){
    if(!desktopQueue){desktopQueue=true;notify(true)}
    return result()
   }
   if(listener&&phase==='starting'&&now()-waitSince>=START_LIMIT)fail('start-timeout')
   if(phase==='error'&&['stopped','runtime','language','start-timeout','check-timeout'].includes(reason)){
    if(reason==='language'||reason==='runtime'||reason==='check-timeout')probed=false
    const restart=sync(),turn=batch
    desktopQueue=true;notify(true)
    void restart.catch(()=>{if(turn===batch&&permitted())fail('runtime')})
    return result()
   }
   if(!permitted()||phase==='error')return result(false,reason||(meter?.running?'testing':'off'))
   if(armedUntil&&seat===HOME)return result(true)
   const ok=wake('console')
   return result(ok,ok?'':busy?'busy':'waiting')
  }
  if(action==='wake'){const ok=wake('test');return result(ok,ok?'':'waiting')}
  if(action==='cancel'){
   if(desktopQueue){desktopQueue=false;notify(true);return result()}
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
   if(arg==='continuous')wakeRequest?.abort()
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
   wakeRequest?.abort()
   batch++;stopTest();end();disconnect();suspended=false
   prefs={...defaults(),lang:prefs.lang,...languagePrefs(prefs),...desktopDuration(prefs),...(prefs.shortcut?{shortcut:prefs.shortcut}:{})}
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
   next.lang=effective(next)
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
   // Mic consent may have been awaiting a device probe while the slider changed.
   delete next.desktopSeconds
   Object.assign(next,desktopDuration(prefs))
   if(!store.save(next)){
    if(claim)disconnect()
    return result(false,'storage')
   }
   end();if(next.input!=='phone')disconnect()
   if(!next.continuous||!next.wakeBoost)wakeRequest?.abort()
   prefs=next;suspended=false
   await sync()
   if(arg.wakeBoost===true&&prefs===next)prepareWake(arg.confirm)
   return result(true)
  }finally{selecting=false}
 }
 function start(){
  if(!started&&!closed&&enabled()){
   started=true
   if(!powered){prefs={...prefs,manual:false,continuous:false,remote:false};return}
   attachPhone()
   if(any(prefs))void sync().catch(()=>fail('runtime'))
  }
 }
 function suspend(){
  if(closed)return
  stopTest();disconnect(true);++batch
  if(!any(prefs)){end();status('off');return}
  wakeRequest?.abort()
  suspended=true;end()
  void sync().catch(()=>fail('runtime'))
 }
 function close(){
  if(stopping)return
  wakeRequest?.abort()
  win.removeListener?.('focus',refocus)
  win.removeListener?.('blur',blur)
  stopping=true;closed=true;releaseKey();++batch;unwatch?.();unwatch=null;stopTest();end();disconnect(true);observed=null
  delete win.slVoiceWake;delete win.slVoiceListening
  Promise.resolve(receive(false)).catch(()=>{})
 }
 // A master-off is a revocation, not merely a hidden widget. A later
 // power-on never grants a microphone or restores an old wake shortcut.
 function power(v){
  if(closed||powered===v)return true
  powered=v===true
  if(!powered){
   wakeRequest?.abort()
   ++batch;stopTest();end();disconnect(true);suspended=false
   unwatch?.();unwatch=null;observed=null
   prefs={...prefs,manual:false,continuous:false,remote:false}
   const saved=store.save(prefs)
   releaseKey();status('off',saved?'':'storage')
   Promise.resolve(receive(false)).catch(()=>{})
   return saved
  }
  attachPhone();notify(true)
  return true
 }
 async function setInterface(lang){
  if(closed||!['zh','en'].includes(lang)||lang===ui)return
  ui=lang
  if(mode(prefs)!=='interface'){notify(true);return}
  const previous=prefs.lang
  prefs.lang=effective(prefs)
  if(!permitted()||previous===prefs.lang||phase==='error'&&reason!=='language'){
   notify(true);return
  }
  // Invalidate old-language matches before starting a recognizer. Never
  // restore a manual one-shot or an off / suspended microphone.
  await sync()
 }
 return {start,close,suspend,wake,run,visible,forPanel,summary,attachPhone,power,setInterface}
}
module.exports={create,config,storage,WINDOW}
