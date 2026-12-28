// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Star Latitude integration, adapted from MERIDIAN under Apache-2.0.
// In the suite the host owns the app, all authentication and the sole game subscription.
function account(){
 const {app,safeStorage}=require('electron');
 return require('./telemetry/ledger.cjs').create(require('node:path').join(app.getPath('appData'),'Star Latitude Instruments'),safeStorage)
}
function referenceData(){
 const path=require('node:path'),fs=require('node:fs')
 const dir=path.join(require('electron').app.getPath('appData'),'Star Latitude Instruments')
 fs.mkdirSync(dir,{recursive:true})
 const arms=require('./arms-sync.cjs').singleton
 const mining=require('./mining-reference.cjs')
 arms.init(dir);mining.init(dir)
 return {arms,mining,prices:require('./station-quotes.cjs').singleton}
}
const {receiverTrust}=require('./receiver-trust.cjs');
function hasSavedReceivers(){
 const path=require('node:path'),fs=require('node:fs');
 const dir=path.join(require('electron').app.getPath('appData'),'Star Latitude Instruments');
 try{if(JSON.parse(fs.readFileSync(path.join(dir,'display.json'),'utf8')).mobile!==true)return false}catch{return false}
 return [0,1].some(i=>receiverTrust(dir,i).exists())
}
function start(host=null){
const launchArgs=host?.args||process.argv;
const {app,BrowserWindow,screen,Tray,Menu,nativeImage,ipcMain,safeStorage,dialog,shell}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const {HardwareSampler}=require('./hardware.cjs');
const idleMedia=host?.idleMedia||null
const mediaProtocols=new Set()
function bindLocalMedia(w){
 const protocol=w.webContents.session?.protocol
 if(!idleMedia||!protocol?.handle||mediaProtocols.has(protocol))return
 protocol.handle('sl-idle',request=>{
  if(closing||!localVisible()||scene!=='clock'||demo)return new Response(null,{status:404})
  return idleMedia.local(request)
 })
 mediaProtocols.add(protocol)
}
function sendLocalMedia(){
 if(idleMedia&&!closing&&!demo&&scene==='clock'&&localVisible())send('idle-media',idleMedia.packet(false))
}
function refreshMedia(){
 if(closing||demo)return
 sendLocalMedia()
 eachPhone(h=>h.wallpaper())
}

const panelChrome=require('./renderer/panel-chrome.js');

const {physical,pick,layout}=require('./displays.cjs');
const name='Star Latitude Panels',root=path.resolve(__dirname,'..'),ui=path.join(__dirname,'renderer');
if(!host)app.setName(name);
if(!host)app.setAppUserModelId('StarLatitude.Panels');
const profile=path.join(app.getPath('appData'),'Star Latitude Instruments');
const consoleFile=path.join(host?.profileDir||path.join(app.getPath('appData'),'Star Latitude'),'latitude.json');
const idleMain=Object.freeze(['cpu','gpu','ram','vram','gpuPower'])
const idleFields=new Set([...idleMain,'gpuTemp','gpuFan','cpuTemp','cpuPower'])
function standbyPrefs(s={}){
 const a=Array.isArray(s.idleStatsFields)?[...new Set(s.idleStatsFields.slice(0,9).filter(k=>idleFields.has(k)))]:[]
 return {
  idleStats:s.idleStats===true,
  idleStatsLayout:['tiles','rings'].includes(s.idleStatsLayout)?s.idleStatsLayout:'strip',
  idleStatsPreset:['custom','all'].includes(s.idleStatsPreset)?s.idleStatsPreset:'main',
  idleStatsFields:a.length?a:[...idleMain]
 }
}

const readDisplay=()=>{
 let settings={};try{settings=JSON.parse(fs.readFileSync(consoleFile,'utf8'))||{}}catch{}
 const native=app.isReady()?(app.getPreferredSystemLanguages()[0]||app.getLocale()):'zh'
 const en=settings.language==='en'||(settings.language!=='zh'&&!/^zh/i.test(native))
 const n=settings.boot
 const page=k=>['quantum','cruise','combat','map','cargo','mining','salvage'].includes(k)?k:'auto';
 const normalizeWelcome=value=>{
 const clean=(t,n)=>Array.from(String(typeof t==='string'?t:'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('');
 const lines=Array.isArray(value?.lines)?[...new Set(value.lines.slice(0,8).map(x=>clean(x,40)).filter(Boolean))]:[];
 return {mode:['seat','custom'].includes(value?.mode)?value.mode:'off',nickname:clean(value?.nickname,18),lines}
};
 const greeting=normalizeWelcome(settings.greeting);
 // Independently validate the numeric profile at the receiver boundary.
 // Raw user settings (including local filenames) must stay on this PC.
 const number=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi?n:0
 const tune=({text,back,tint}={})=>({text:number(text,0,100),back:number(back,-40,40),tint:number(tint,-100,100)})
 const displayTune=Object.fromEntries(['home','phone','desktop'].map(k=>[k,tune(settings.displayTune?.[k]||{})]))
 if(greeting.mode==='off'){greeting.nickname='';greeting.lines=[]}
 if(greeting.mode==='seat')greeting.lines=[];
 // A receiver needs timing only. Never send a local path or a custom sound.
 const audioEnabled=settings.audioEnabled!==false;
 const speechVolume=Number.isInteger(settings.speechVolume)&&settings.speechVolume>=0&&settings.speechVolume<=100?settings.speechVolume:100
 const tourVolume=Number.isInteger(settings.alertVolume)?Math.max(0,Math.min(100,settings.alertVolume)):55;
 const speechTime=key=>{
  if(!audioEnabled||!tourVolume||!['computer','phone'].includes(settings.alerts?.[key]))return 0;
  try{
   const file=path.join(path.dirname(consoleFile),'AlertClips',key+'.json');
   const info=fs.lstatSync(file);
   if(!info.isFile()||info.size>427180)return true;
   const clip=JSON.parse(fs.readFileSync(file,'utf8'));
   if(clip.level===0||clip.on===false)return 0;
   if(typeof clip.pcm==='string'&&clip.pcm){
    const ms=Buffer.byteLength(clip.pcm,'base64')/32;
    if(ms>=40&&ms<=10000)return Math.ceil(ms)+(key==='cabinPA'?2200:0)
   }
  }catch{}
  return true
 };
 return {...standbyPrefs(settings),...require('./narration.cjs').preferences(settings),displayTune,lowMemory:settings.lowMemory===true,audioEnabled,speechVolume,briefingVoice:settings.briefingVoice!==false,tourSignals:!!host,tourVoice:settings.tourVoice!==false&&tourVolume>0,tourVolume,tourCaptions:settings.tourCaptions!==false,tourGreetingCaptain:speechTime('welcomeCaptain'),tourGreetingPilot:speechTime('welcomePilot'),tourCabin:speechTime('cabinPA'),pilotControls:settings.pilotControls==='independent'?'independent':'classic',originBoot:settings.originBoot==='carry'?'carry':'classic',idleNews:settings.idleNews!==false,pilotTour:settings.pilotTour!==false,phoneBriefings:settings.phoneBriefings===true,nyxBriefing:settings.nyxBriefing!==false,arrivalAuto:settings.arrivalAuto!==false,systemAuto:settings.systemAuto!==false,arrivalMuted:Array.isArray(settings.arrivalMuted)?settings.arrivalMuted:[],missionBriefings:settings.missionBriefings!==false,captainTour:settings.captainTour===true,qvTrigger:['off','arrival'].includes(settings.qvTrigger)?settings.qvTrigger:'contract',instruments:settings.instruments==='simple'?'simple':'plus',greeting,theme:['glass','briefing'].includes(settings.theme)?settings.theme:'orbit',glassTone:['graphite','auto','planet','violet'].includes(settings.glassTone)?settings.glassTone:'mist',desktopPage:page(settings.desktopPage),phonePage:page(settings.phonePage),phoneSound:audioEnabled&&Object.values(settings.alerts||{}).includes('phone')&&settings.alertVolume!==0,language:en?'en':'zh',pixelShift:settings.pixelShift!==false,boot:Number.isInteger(n)&&(n===0||n>=3&&n<=30)?n:-1}
}
let displayPrefs=readDisplay();
const tr=(cn,en)=>displayPrefs.language==='en'?en:cn;
fs.mkdirSync(profile,{recursive:true});
if(!host)app.setPath('userData',profile);
const miningReference=require('./mining-reference.cjs');miningReference.init(profile);
const armsRef=require('./arms-sync.cjs').singleton;armsRef.init(profile);
const mineJournal=require('./mining-log.cjs').miningLog(profile);
const cargoJournal=require('./cargo-journal.cjs').create(profile);
function cargoPlan(row,edit=false){
 if(demo||!needed()||!latest||Date.now()-latest.timestamp>2600)return {error:'offline'};
 return cargoJournal.request(row,edit)
}
app.once('before-quit',()=>cargoJournal.disconnect());
function mineLog(row){
 if(demo||!needed()||!latest)return {error:'offline'};
 return mineJournal.forModel(row,latest,miningReference.read()||require('./renderer/v5/mining-data.js'))
}
const diagnostics=require('./diagnostics.cjs').diagnostics(profile,Date.now,true);
const walletHistory=()=>!demo&&latest?.wallet&&Date.now()-latest.timestamp<2600?link?.ledger.history()||{state:'offline',sessions:[]}:{state:'offline',sessions:[]};
app.once('before-quit',()=>{if(!host)link?.ledger?.close();void diagnostics.close()});
const logFile=path.join(profile,'monitor.log'),cfgFile=path.join(profile,'display.json'),secretFile=path.join(profile,'telemetry-auth.bin');
function log(text){
 try{
  if(fs.existsSync(logFile)&&fs.statSync(logFile).size>1024*1024)fs.renameSync(logFile,logFile+'.old');
  fs.appendFileSync(logFile,new Date().toISOString()+'  '+text+'\n')
 }catch{}
}
const arg=(argv,k)=>argv.includes('--'+k);
// Keep clicks on the secondary surface, never pass them through to the desktop.
let protect=true,guarded=null,focusTimer;
function gameFront(){
 if(!protect||!host?.gameFront)return false;
 try{return !!host.gameFront()}catch{return false}
}
function fitted(w){
 if(!target||!host?.clipPanel)return true;
 try{if(host.clipPanel(w))return true}catch{}
 if(w.isVisible())w.hide();
 return false;
}
let checkBarAfter=0;
function coverBar(force=false){
 if(!target||!host?.coverPanel||!alive(win)||!loaded||hidden||minimized||closing||!win.isVisible())return;
 const now=Date.now();
 if(!force&&now<checkBarAfter)return;
 checkBarAfter=now+1200;
 try{host.coverPanel(win)}catch{/* keep the instrument visible even if Explorer is restarting */}
}
function syncFocus(force=false){
 if(!alive(win)||closing||!desktop||hidden||minimized)return;
 const now=gameFront();
 if(!force&&now===guarded){if(now)coverBar();return}
 guarded=now;
 if(typeof win.setFocusable==='function'&&win.isFocusable?.()===now)win.setFocusable(!now);
 if(loaded&&!win.webContents.isDestroyed()){
  win.webContents.send('panel-shield',now);
  if(target&&fitted(win))coverBar(true)
 }
}
function revealPair(w){
 if(gameFront())w.showInactive();
 else {w.show();w.focus()}
}
let preferred='auto',steady=false,desktop=true,mobile=false;
let adapter='',pairWindow,minimized=false,flipped=false;
let tour=arg(launchArgs,'tour');
const news=require('./official-news.cjs').create({dir:profile,send:items=>{
 if(closing)return;
 send('control',{news:items});
 publishBoth('official-news',items)
}});
let deck
const viewRelay=require('./voice-view-relay.cjs').create()
// Physical shortcuts can leave a pinned display. Speech keeps its stricter
// no-interruption policy. The transport, not a device message, selects this.
function deckTarget(){
 if(!deckActive||closing||demo)return null
 if(localVisible()&&loaded)return 'desktopPage'
 const displays=slots.filter(s=>s.host?.active&&!s.host.idle).map(s=>s.unit())
 return displays.includes('desktop')?'desktopPage':displays.includes('phone')?'phonePage':null
}
function viewAction(id,value,source,fromDeck=false){
 if(!source||demo||closing||!deckActive||linkKind!=='connected'||source!==deck.voiceSeat()||evacuation())return 'blocked'
 const peers=[],message=packet=>fromDeck===true?{...packet,fromDeck:true}:packet
 if(localVisible()&&loaded)peers.push({key:win.webContents,send:packet=>send('voice-view',message(packet))})
 eachPhone(h=>{if(!h.idle&&h.peer)peers.push({key:h.peer,send:packet=>h.send('voice-view',message(packet))})})
 if(fromDeck&&!peers.length)return 'no_display'
 return viewRelay.deliver(peers,id,value)
}
const voiceSnapshot=()=>{
 if(demo||closing)return null;
 const v=host?.voice?.();
 return v?.forPanel?.()||v?.visible?.()||null;
};
function voiceState(){
 const value=voiceSnapshot();
 send('voice-input-status',value);publishBoth('voice-input-status',value)
}
const evacuation=()=>!demo&&!closing&&host?.evacuation?.()||0
function evacuationState(){
 const id=evacuation()
 send('evacuation',id);eachPhone(h=>h.send('evacuation',h.permitted()?id:0))
}
const mode=()=>({evacuation:evacuation(),demo,highlights,tour,steady,kind:linkKind,displayPrefs,news:news.snapshot(),voice:voiceSnapshot()});
function persist(){try{fs.writeFileSync(cfgFile,JSON.stringify({target:preferred,steady,desktop,mobile,adapter,flipped,protect}))}catch{log('Display settings could not be saved')}}

try{const cfg=JSON.parse(fs.readFileSync(cfgFile,'utf8')),v=cfg.target;steady=cfg.steady===true;
protect=cfg.protect!==false;flipped=cfg.flipped===true;desktop=cfg.desktop!==false;mobile=cfg.mobile===true;adapter=typeof cfg.adapter==='string'?cfg.adapter:'';if(typeof v==='string')preferred=v}catch{}
function selectOutputs(argv){
 if(host&&arg(argv,'resume-phones')){desktop=false;mobile=true;return}
 if(host&&arg(argv,'deck-only')){desktop=false;mobile=false;return}
 if(arg(argv,'add-right')){preferred='right';desktop=true;mobile=false;return}
 if(arg(argv,'add-phone')){mobile=true;desktop=false;return}
 if(arg(argv,'right'))preferred='right';
 if(arg(argv,'dual')){desktop=true;mobile=true}
 else if(arg(argv,'mobile-only')){desktop=false;mobile=true}
 else if(arg(argv,'desktop-only')){desktop=true;mobile=false}
 else if(arg(argv,'demo')||arg(argv,'windowed')||arg(argv,'screen'))desktop=true;
}
selectOutputs(launchArgs);
let highlights=arg(launchArgs,'highlights');
let demo=arg(launchArgs,'demo'),windowOnly=arg(launchArgs,'windowed')||(demo&&!arg(launchArgs,'screen'));
let win,settings,tray,hardware,link,screenTimer,closing=false,hidden=false;
let target=null,scene='clock',lastSample=null,latest=null,loaded=false,restarts=0,layoutSig='';
let linkKind='idle',lastKind='',lastLine='';
const statusNames=()=>({
 idle:tr('正在初始化','Initializing'),connecting:tr('正在连接游戏','Connecting to game'),connected:tr('已连接遥测','Telemetry connected'),
 waiting_game:tr('等待游戏或遥测服务','Waiting for game or telemetry'),auth_error:tr('遥测口令被拒绝','Passphrase rejected'),waiting_auth:tr('需要遥测口令','Passphrase required'),
 error:tr('连接异常，正在重试','Connection error. Retrying'),demo:tr('离线演示 · 未连接游戏','Offline demo')
});
function alive(w){return !!w&&!w.isDestroyed()}
function send(topic,value){
 if(!desktop||((hidden||minimized)&&topic!=='control'))return;
 if(loaded&&alive(win)&&!win.webContents.isDestroyed())win.webContents.send(topic,value)
}
function publish(kind,label){
 if(!demo&&linkKind!==kind)diagnostics.link(kind,label);
 linkKind=kind;
 replaySignal();
 if(kind!=='connected'){latest=null;cargoJournal.disconnect()}
 send('telemetry-status',{kind,paired:connected()});publishBoth('status',{kind});
 if(!['connecting','idle'].includes(kind)&&kind!==lastKind){log('link '+kind);lastKind=kind}
 updateTray()
}
function secret(){
 try{
  if(fs.existsSync(secretFile)&&safeStorage.isEncryptionAvailable())return safeStorage.decryptString(fs.readFileSync(secretFile)).trim()
 }catch{log('Cannot load local encrypted telemetry setting.')}
 return ''
}
function localVisible(){return desktop&&!hidden&&!minimized&&alive(win)}
let deckActive=false;
function needed(){return !closing&&(localVisible()||connected()||deckActive&&!demo)}
function useDeck(active){
 if(!host||closing||deckActive===(active===true))return
 deckActive=active===true
 sync()
}
let stopMineWatch=null;
function startMineWatch(){
 if(host?.syncReferences||stopMineWatch||closing)return;
 stopMineWatch=miningReference.duringSession(ok=>log('mining refresh '+(ok?'ok':'kept cached table')));
 app.once('before-quit',stopMineWatch);
}
function monitorHardware(){
 if(!hardware)return;
 if(arg(launchArgs,'deck-only')&&(localVisible()||connected()))startMineWatch();
 const useClock=(localVisible()&&scene==='clock')||slots.some(s=>s.host?.active&&s.host.idle);
 news.set(!closing&&displayPrefs.idleNews,!demo&&useClock,displayPrefs.language);
 if(!closing&&useClock&&displayPrefs.idleStats){
  hardware.start(displayPrefs.lowMemory,displayPrefs.idleStatsPreset==='custom'?displayPrefs.idleStatsFields:
   displayPrefs.idleStatsPreset==='all'?[...idleFields]:[...idleMain,'cpuTemp','gpuTemp'])
 }
 else {hardware.stop();lastSample=null}
}
// The desktop slot may be the local panel or a second laptop. Prefer the local panel if both exist.
function replayMask(){
 let mask=loaded&&localVisible()?2:0
 for(const s of slots)if(s.host?.active)mask|=s.unit()==='desktop'?2:1
 return mask
}
function replaySignal(){
 if(!host?.replay?.started())return
 host.replay.signal?.(demo||closing?0:replayMask(),{kind:demo||closing?'idle':linkKind,paired:connected()})
}
function replayWatch(){
 if(!host?.replay||closing)return
 replaySignal()
 const visible=localVisible()
 if(alive(win)&&loaded)win.webContents.send('replay-watch',!demo&&visible&&host.replay.wants('desktop'))
 for(const s of slots)if(s.host?.active){
  const id=s.unit()
  s.host.send('replay-watch',!demo&&!(id==='desktop'&&visible)&&host.replay.wants(id))
 }
}
function replayFrame(model){
 if(!host?.replay?.started()||demo||closing)return
 host.replay.frame(model,replayMask())
}
function sync(){
 replayWatch()
 if(closing)return;
 if(!needed()||demo){
  if(link){link.stop();link=null}
  latest=null;
  const state=demo?'demo':'idle';
  if(linkKind!==state)publish(state)
 }else if(!link)restartLink();
 monitorHardware();updateTray()
}
function desktopVisible(value){
 desktop=!!value;minimized=hidden=false;
 if(desktop){if(!alive(win))place(true);else show()}
 else{
  loaded=false;target=null;layoutSig='';scene='clock';
  const old=win;win=null;if(alive(old))old.destroy()
 }
 sync()
}
function visibility(){
 const show=localVisible();
 send('control',{visible:show,steady,displayPrefs});
 if(show){
  sendLocalMedia()
  send('telemetry-status',{kind:linkKind,paired:connected()});
  if(latest&&!demo&&Date.now()-latest.timestamp<500)send('telemetry',latest);
  if(lastSample&&Date.now()-lastSample.at<4500)send('hardware',lastSample)
 }
 sync()
}
const manual=async(key,token,from='desktop')=>{
 const before=latest;let action;
 const status=!demo&&link&&needed()?await link.press(key,token,name=>{action=name}):'UNAVAILABLE';
 if(!demo)diagnostics.press(from,key,status,before,action);
 if(!demo&&status==='OK'&&['phone','desktop','remote'].includes(from)){
  try{host?.control?.({source:from==='phone'?'phone':'display',id:key})}catch{}
 }
 return status
};

let selected=0;
function makeSlot(index){
 let bridge,choices=[],lanError='',epoch=0,standbyTimer,expiryTimer,closeTimer,retryTimer;
 const remembered=receiverTrust(profile,index);
 const known=()=>!!bridge?.session||remembered.exists();
 function retrySaved(){
  clearTimeout(retryTimer);
  if(!mobile||demo||closing||!remembered.exists()||bridge?.listening)return;
  retryTimer=setTimeout(()=>{if(mobile&&!demo&&!closing&&remembered.exists()&&!bridge?.listening)bindPhone(null,false,true)},5000);
  retryTimer.unref()
 }
 const unit=()=>Boolean(index)!==flipped?'desktop':'phone';
function waitForResume(){
 clearTimeout(standbyTimer);
 if(!bridge?.session||bridge.active||!Number.isFinite(bridge.session.until))return;
 standbyTimer=setTimeout(()=>{
  if(!bridge||bridge.active)return;
  if(bridge.session?.until>Date.now()){waitForResume();return}
  bridge.session=null;
  if(!bridge.ticket()&&!remembered.exists())bridge.stop();
  pushPair();sync()
 },Math.max(5,bridge.session.until-Date.now()+5));
 standbyTimer.unref()
}
const touch=require('./touch-consent.cjs').consent(profile,Date.now,index);
let pairSequence=index*100000000,touchIssue=false;
const phoneEnabled=()=>!!bridge?.active&&!demo&&touch.enabled(bridge.session);
function emitTouch(){
 if(bridge?.active)phoneMic?.offer?.(bridge)
 if(bridge?.active&&evacuation())bridge.send('evacuation',phoneEnabled()?evacuation():0);
 if(latest&&!demo&&Date.now()-latest.timestamp<500)bridge?.frame(latest);
 updateTray();pushPair();
}
function changeTouch(enable,sequence,remember=false){
 if(!bridge?.active||!bridge.session||demo||sequence!==pairSequence)return;
 const session=bridge.session;
 if(remember&&!session.verified)return;
 if(!remember&&enable&&touch.matches(session)&&!touch.remember(session,false)){
  touchIssue=true;emitTouch();return;
 }
 touchIssue=!(remember?touch.remember(session,enable===true,remember==='always'):touch.grant(session,enable===true));
 emitTouch();return !touchIssue
}
function finish(value){
 const s=bridge?.session;
 if(!s||demo||!bridge.active||bridge.ticket()?.replacement||value?.sequence!==pairSequence)return false;
 const update=typeof value.autoConnect==='boolean';
 if(update&&(!s.verified||!s.canRemember))return false;
 touchIssue=!touch.confirm(s,value.period);
 if(!touchIssue&&update){
  const on=value.autoConnect;
  touchIssue=!(on?remembered.save(bridge.net,bridge.port,s.verified,s.origin):remembered.forget());
  if(!touchIssue){
   bridge.send('remember-view',on);
   persist()
  }
 }
 emitTouch();return !touchIssue;
}
function forgetTouch(){
 touchIssue=!touch.forget();emitTouch()
}
function reloadPhone(){
 if(bridge?.active)bridge.send('mode',{demo,highlights,tour});
}
function mobileEvent(reason){
  if(!bridge?.active||bridge.idle||reason==='resumed')narrator.disconnect(bridge)
 if(!demo)diagnostics.paired(reason);
 if(['paired','leave','error'].includes(reason)){touch.reset();touchIssue=false;pairSequence++}
 if(reason==='resumed'){touch.reconnect(bridge.session);pairSequence++}
 if(reason==='verified'){touch.verified(bridge.session);emitTouch();return}
 if(closing)return;
 if(reason==='trust-error'){touchIssue=true;pushPair();return}
 if(reason==='error')retrySaved();
 if(reason==='error')lanError=tr('连接已关闭，请刷新网络。','Connection closed. Refresh the network.');
 if(reason==='idle')waitForResume();
 if(reason==='leave'&&!bridge.ticket())bridge.stop();
 if(reason==='paired'||reason==='resumed'){
  clearTimeout(standbyTimer);replayWatch();
  // A brief background pause or a change of display mode must not turn a
  // known device into a replacement invitation.
  if(reason==='paired'||!bridge.ticket()?.replacement){
   bridge.dismissRequest();bridge.pin=null;clearTimeout(expiryTimer);
  }
  clearTimeout(closeTimer); // Keep the explicit PC consent control available until Done.
  if(latest&&!demo&&Date.now()-latest.timestamp<500)bridge.frame(latest);
  if(lastSample&&Date.now()-lastSample.at<4500)bridge.sample(lastSample)
 }
 if(reason==='scene'){monitorHardware();return}
 send('telemetry-status',{kind:linkKind,paired:connected()});
 sync();pushPair()
}
function issueCode(replacement=false){
 clearTimeout(closeTimer);clearTimeout(expiryTimer);
 const pin=bridge?.invite();
 if(!pin)return;
 pin.replacement=!!replacement;
 expiryTimer=setTimeout(()=>{
  if(bridge?.pin!==pin)return;
  bridge.dismissRequest();bridge.pin=null;
  if(!known())bridge.stop();
  pushPair();updateTray()
 },Math.max(0,pin.until-Date.now())+20);expiryTimer.unref()
}
async function bindPhone(value,force=false,silent=false){
 const {MobileHost,networks}=require('./mobile-host.cjs');
 clearTimeout(retryTimer);
 const id=++epoch;lanError='';
 choices=networks();
 const saved=remembered.network(choices);
 const current=saved||choices.find(x=>x.address===value)||choices.find(x=>x.name===adapter)||choices[0];
 clearTimeout(expiryTimer);clearTimeout(standbyTimer);clearTimeout(closeTimer);
 if(!bridge)bridge=new MobileHost({idleMedia,receiverTrust:remembered,webProfile:profile,phoneMic,voiceViewReceipt:viewRelay.receipt,narrate:v=>{if(!demo&&!closing&&bridge?.active)receiveNarration(bridge,v)},mineLog,cargoPlan,walletHistory,silenceAlarm:id=>!closing&&!demo&&host?.muteEvacuation?.(id),voiceWake:valid=>host?.voice?.()?.wake('phone',valid)===true,replayState:packet=>{
   if(!demo&&!closing&&(unit()!=='desktop'||!localVisible()))host?.replay?.event(unit(),packet)
  },pinView:key=>host?.pinView?.(unit(),key),siteCatalog:host?.siteCatalog,armsCatalog:armsRef.read,stationQuotes:(site,update)=>require('./station-quotes.cjs').singleton.site(site,update),change:mobileEvent,state:()=>({...mode(),unit:unit()}),press:(a,b)=>manual(a,b,unit()==='desktop'?'remote':'phone'),permitted:phoneEnabled});
 if(remembered.exists()&&!saved&&!force&&!bridge.active){
  lanError=tr('原网络或电脑地址已变。正在等待原网络，也可更换设备重新配对。','Waiting for the original PC address. Use Change device to pair again.');
  bridge.stop();retrySaved();sync();pushPair();return
 }
 if(!current){bridge.stop();lanError=tr('没有可用的局域网地址，请连接 Wi-Fi 或有线网络。','Connect to Wi-Fi or Ethernet.');sync();pushPair();return}
 if(!bridge.listening||bridge.net.address!==current.address||bridge.net.netmask!==current.netmask){
  const exact=!!saved&&!force;
  const promise=bridge.open(current,exact?remembered.port():index===0?42880:42883,exact);sync();
  try{if(!await promise||id!==epoch)return}
  catch{if(id===epoch){retrySaved();lanError=tr('无法启动，请检查网卡和专用网络权限。','Check your adapter and private network permissions.');sync();pushPair()}return}
 }
 if(!mobile||id!==epoch||closing)return;
 if(!force&&remembered.secure?.()&&!remembered.available(bridge.secureOrigin)){
  lanError=tr('安全网页地址已变或证书不可用。请检查原证书和端口，或更换设备重新配对。','Saved HTTPS address unavailable. Check the certificate and port, or pair again.');
  bridge.stop();retrySaved();sync();pushPair();return
 }
 if(!silent&&(force||!known()))issueCode(force&&known());
 else{bridge.dismissRequest();bridge.pin=null}
 waitForResume();
 pushPair();updateTray()
}

 function cancelInvite(){
  epoch++;clearTimeout(expiryTimer);clearTimeout(closeTimer);
  if(!bridge)return;
  bridge.dismissRequest();bridge.pin=null;
  if(!known())bridge.stop();
  else if(remembered.exists()&&!bridge.session&&!remembered.available(bridge.origin)&&!remembered.available(bridge.secureOrigin)){
   bridge.stop();retrySaved()
  }
 }
 function stop(forget=false){
  if(forget&&remembered.exists()){
   if((remembered.controls(touch)&&!touch.forget())||!remembered.forget()){
    touchIssue=true;pushPair();return false
   }
  }
  clearTimeout(retryTimer);
  cancelInvite();clearTimeout(standbyTimer);touch.reset();pairSequence++;
  if(bridge)bridge.stop();
  bridge=undefined;lanError='';touchIssue=false;clearTimeout(retryTimer);return true
 }
 function info(){
  const ticket=bridge?.ticket();
  return {
  choices:choices.map(({address,name})=>({address,name})),current:bridge?.net?.address,
  secureAddress:bridge?.secureOrigin||'',secureModules:ticket?.secure?.modules,
  secureConnection:!!bridge?.secureOrigin&&bridge?.session?.origin===bridge.secureOrigin,secureProblem:bridge?.secureProblem||'',
  address:bridge?.origin||'',active:!!bridge?.active,known:known(),autoConnect:remembered.exists(),
  canRemember:!!bridge?.session?.canRemember&&!!bridge.session.verified&&!demo,
  canTouch:!!bridge?.active&&!demo,touch:!!phoneEnabled()&&!demo,sequence:pairSequence,
  declined:touch.declined(bridge?.session),verified:!!bridge?.session?.verified,remembered:touch.matches(bridge?.session),permanent:touch.matches(bridge?.session)&&touch.permanent(),savedTouch:touch.exists(),revokePending:touch.revokePending,touchIssue:touchIssue||touch.revokePending,
  compare:bridge?.approval?.code,compareUntil:bridge?.approval?.until,replacing:!!ticket?.replacement,expires:ticket?.until,modules:ticket?.modules,error:lanError,steady,demo
  }
 }
 function act(action,value){
   if(action==='touch'){if(typeof value?.enable==='boolean')changeTouch(value.enable,value.sequence);return}
   if(action==='remember'||action==='always'){if(typeof value?.enable==='boolean')changeTouch(value.enable,value.sequence,action==='always'?'always':true);return}
   if(action==='reload'){if(value===pairSequence)reloadPhone();return}
   if(action==='forget'){if(value===pairSequence)forgetTouch();return}
   if(action==='approve'||action==='reject'){bridge?.decision(action==='approve',value);pushPair();return}
   if(action==='refresh')bindPhone(bridge?.net?.address,!bridge?.session);
   if(action==='replace'&&known())bindPhone(bridge?.net?.address,true);
   if(action==='cancel'&&known())bindPhone(bridge?.net?.address,false);
   if(action==='select'&&!bridge?.session){
    const network=choices.find(n=>n.address===value);
    if(network){adapter=network.name;persist();bindPhone(value,true)}
   }
 }
 return {known,autoConnect:remembered.exists,restore(){if(remembered.exists()&&!bridge?.listening&&!demo)return bindPhone(null,false,true)},get host(){return bridge},get enabled(){return phoneEnabled()},unit,info,act,stop,touch,cancelInvite,finish,
   open:()=>bindPhone(bridge?.net?.address),reloadPhone,forgetTouch,grant:changeTouch};
}
const slots=[makeSlot(0),makeSlot(1)];
function receiveNarration(source,v){
 if(v?.op==='arrival'){
  if(!closing&&!demo&&/^arrival-\d\d$/.test(v.key)&&['start','end','hold'].includes(v.phase))host?.arrivalStatus?.({key:v.key,phase:v.phase})
  return
 }
 narrator.receive(source,v)
}
const narrator=require('./narration.cjs').makeRelay({
 prefs:()=>displayPrefs,
 deliver:(to,packet)=>{
  if(!host||((closing||demo)&&packet.op!=='stop'))return false
  if(to==='computer')return !!host.narration?.(packet)
  if(to!=='phone')return false
  const target=slots.find(s=>s.unit()==='phone'&&s.host?.active)?.host
  if(target)target.send('narration',packet)
  return !!target
 }
})
const phoneMic=require('./phone-mic.cjs').createPhoneMic({
 read:()=>!closing&&mobile&&!demo?slots.find(s=>s.unit()==='phone'&&s.host?.active)?.host:null
});
function currentSlot(){return slots[selected]}
function connected(){return slots.some(s=>s.host?.active)}
function eachPhone(cb){for(const s of slots)if(s.host?.active)cb(s.host)}
function publishBoth(topic,body){eachPhone(h=>h.send(topic,body))}
function closeAllInvites(){slots.forEach(s=>s.cancelInvite())}
function clearPair(){
 for(const s of slots)s.stop();
 selected=0;send('telemetry-status',{kind:linkKind,paired:false});
 if(alive(pairWindow))pairWindow.destroy();pairWindow=null;sync()
}
function pushPair(){
 if(!alive(pairWindow)||pairWindow.webContents.isDestroyed())return;
 pairWindow.webContents.send('pair-state',{...currentSlot().info(),selected,
  slots:slots.map(s=>({unit:s.unit(),active:!!s.host?.active,known:s.known()}))})
}
function pair(){
 if(closing||!mobile)return;
 if(alive(pairWindow)){
  if(pairWindow.isMinimized())pairWindow.restore();
  revealPair(pairWindow);
  if(!currentSlot().host?.ticket()&&!currentSlot().host?.session)currentSlot().open();
  else pushPair();
  return
 }
 const area=screen.getPrimaryDisplay().workArea;
 const w=new BrowserWindow({width:Math.min(area.width-18,856),height:Math.min(area.height-45,526),useContentSize:true,
  show:false,title:name+tr('  /  移动设备','  /  Mobile devices'),resizable:false,maximizable:false,autoHideMenuBar:true,...panelChrome.native(displayPrefs),
  icon:path.join(root,'assets','icon.ico'),webPreferences:{...webPreferences('pair-preload.cjs'),backgroundThrottling:true}});
 pairWindow=w;secureWindow(w);panelChrome.watch(w,()=>displayPrefs);
 w.on('closed',()=>{
  if(pairWindow!==w)return;
  pairWindow=null;closeAllInvites();
  sync()
 });
 w.loadFile(path.join(ui,'pair.html'),{query:panelChrome.query(displayPrefs)}).then(()=>{
  if(w!==pairWindow||!alive(w))return;
  pushPair();revealPair(w);currentSlot().open()
 }).catch(()=>{if(w===pairWindow){w.destroy();dialog.showErrorBox(name,tr('无法打开配对页，请完整解压运行包。','Unpack the entire folder before pairing.'))}})
}
function setPhone(value){
 mobile=value;
 if(mobile){
  if(!currentSlot().known()&&slots[1-selected].known())selected=1-selected;
  for(const slot of slots)slot.restore();
  pair()
 }else clearPair();
 updateTray()
}
function restartLink(){
 if(link){link.stop();link=null}
 latest=null;
 if(demo||!needed()){publish(demo?'demo':'idle');return}
 publish('idle');
 const {LiveService}=require('./telemetry/live-service.cjs');
 const session=new LiveService({
   address:'127.0.0.1:2942',protoDir:path.join(__dirname,'telemetry','proto'),password:host?'':secret(),attach:host?.attach,
   cashBook:host?.cashBook,makeStore:host?null:()=>require('./telemetry/ledger.cjs').historyStore(profile,safeStorage),
   onCapabilities:diagnostics.capabilities,
   atcIssued:()=>{
    if(!demo&&!closing&&link===session&&linkKind==='connected'&&needed())host?.atcIssued?.()
   },
   onFrame:(model,debug,actorName)=>{
     if(model.contract&&host?.contractReference){
      try{
       const reference=host.contractReference(model.contract);
       if(reference)model.contract={...model.contract,reference};
      }catch{} // A missing localization must never interrupt telemetry.
     }
     model.cargoBrief=cargoJournal.observe(model,actorName);
     latest=model;diagnostics.frame(model,debug);send('telemetry',model);eachPhone(b=>b.frame(model));replayFrame(model)
   },
   onStatus:s=>publish(s.kind,s.label),
   log:{error:msg=>{if(String(msg).startsWith('Telemetry model mapping'))diagnostics.error();const code=String(msg).split(':')[0];if(code!==lastLine){log('service '+code.slice(0,70));lastLine=code}}}
 });
 link=session;link.start()
}
function setTarget(value){
 windowOnly=false;preferred=value;
 persist();
 hidden=minimized=false;place(true);sync()
}
function show(){
 if(!desktop){
  if(mobile)pair();else{desktopVisible(true);persist()}
  return
 }
 hidden=minimized=false;
 if(!alive(win)){place(true);sync();return}
 syncFocus(true);if(target||guarded){if(fitted(win)){win.showInactive();coverBar(true)}}else{if(win.isMinimized())win.restore();win.show();win.focus()}
 visibility()
}
function chooseMode(isDemo,asWindow,short=false,quick=false){
 tour=isDemo&&quick;
 highlights=isDemo&&short;
 const changed=demo!==isDemo;
 if(changed)narrator.close()
 demo=isDemo;windowOnly=asWindow;hidden=false;minimized=false;
 if(changed){latest=null;scene='clock';loaded=false}
 if(desktop)place(true);else if(alive(win))desktopVisible(false);
 publishBoth('mode',{demo,highlights,tour});
 if(changed)restartLink();
 sync();pushPair()
}
// Display-only status, no pair ticket, URL, gameplay or passphrase.
function outputStatus(){
 const android=slots.filter(s=>s.host?.active).map(s=>s.host.session?.androidCode).filter(Boolean);
 return {right:!closing&&desktop,phone:!closing&&mobile,paired:!closing&&connected(),autoConnect:!closing&&mobile&&slots.some(s=>s.autoConnect()),devices:slots.filter(s=>s.host?.active).length,units:slots.filter(s=>s.host?.active).map(s=>s.unit()),
  filmReady:!closing&&!demo&&((localVisible()&&loaded&&scene!=='clock')||slots.some(s=>s.host?.active&&!s.host.idle&&(s.unit()==='desktop'||displayPrefs.phoneBriefings===true))),
  androidCode:!closing&&android.length?Math.min(...android):0,
  touch:!closing&&slots.some(s=>s.enabled),verified:!closing&&slots.some(s=>s.host?.active&&!!s.host.session?.verified),remembered:!closing&&slots.some(s=>s.host?.active&&s.touch.matches(s.host.session)),
  link:closing?'off':demo?'demo':linkKind,live:!closing&&!!latest&&!demo&&Date.now()-latest.timestamp<2600}
}
const stopTargets=argv=>['right','phone','dual'].find(k=>arg(argv,'stop-'+k));
function switchDisplay(request){
 if(request==='phone'||request==='dual')setPhone(false);
 if(request==='right'||request==='dual')desktopVisible(false);
 persist();sync();
}
function addOutput(request){
 if(demo)chooseMode(false,false);
 if(request==='right'){
   preferred='right';windowOnly=false;
   if(desktop&&alive(win))setTarget('right');else desktopVisible(true)
 }else if(request==='phone'){setPhone(true)}
 persist();sync();
}
function updateTray(){;
 if(!tray||closing)return;
 const primary=screen.getPrimaryDisplay();
 const opts=screen.getAllDisplays().filter(d=>d.id!==primary.id);
 const mode=!needed()?'PAUSED':demo?'DEMO':(localVisible()?scene==='clock':slots.every(s=>!s.host?.active||s.host.idle))?'STANDBY':'LIVE';
 const subtitle=needed()?statusNames()[linkKind]||tr('请查看连接状态','Check connection status'):mobile?tr('等候手机连接 · 采样已暂停','Waiting for phone · paused'):tr('输出已暂停','Outputs paused');
 const where=!desktop?tr('副屏已关','Desktop disabled'):target?physical(target).join(' × '):tr('窗口','Window');
 const entries=[
  {label:'STAR LATITUDE   /   '+mode+'   ·   '+where,enabled:false},
  {label:subtitle,enabled:false},
  {type:'separator'},
  {label:tr('游戏在前台时防止副屏抢鼠标','Lock panel clicks while playing'),type:'checkbox',checked:protect,enabled:!!host?.gameFront,click:()=>{protect=!protect;persist();syncFocus(true);updateTray()}},
  {label:tr('桌面副屏','Desktop display'),type:'checkbox',checked:desktop,click:()=>{desktopVisible(!desktop);persist()}},
  {label:tr('手机与平板','Phone and tablet')+(connected()?tr(' · 已连接',' · connected'):''),type:'checkbox',checked:mobile,click:()=>{setPhone(!mobile);persist()}},
  ...slots.filter(s=>s.host?.active||s.touch.exists()).map((s)=>({
   label:(s.unit()==='desktop'?tr('移动副屏','Remote panel'):tr('手机布局','Phone'))+' / '+tr('触控','Touch'),
   submenu:[{label:tr('允许本次触控','Allow touch'),type:'checkbox',enabled:!!s.host?.active&&!demo,checked:s.enabled,click:(seq=>()=>s.grant(!s.enabled,seq))(s.info().sequence)},
    {label:tr('始终允许这台设备','Always allow this device'),type:'checkbox',enabled:!!s.host?.active&&s.info().verified&&!demo,checked:s.info().permanent,click:(seq=>()=>s.grant(!s.info().permanent,seq,'always'))(s.info().sequence)},
    {label:tr('刷新页面','Reload'),enabled:!!s.host?.active,click:s.reloadPhone},
    {label:tr('撤销记住的授权','Forget device'),enabled:s.touch.exists(),click:s.forgetTouch}]
  })),
  {label:connected()?tr('管理移动设备…','Manage device…'):tr('连接移动设备…','Pair phone…'),click:()=>{setPhone(true);persist()}},
  {type:'separator'},
  {label:hidden?tr('显示仪表','Show instruments'):tr('显示或定位仪表','Show or locate instruments'),enabled:desktop,click:show},
  {label:tr('隐藏到托盘','Hide to tray'),enabled:desktop&&!hidden,click:()=>{if(alive(win)){hidden=true;win.hide();visibility()}}},
  {label:tr('显示位置','Display position'),enabled:desktop,submenu:[
    {label:tr('右侧副屏（自动定位）','Right display (auto)'),type:'radio',checked:!windowOnly&&preferred==='right',click:()=>setTarget('right')},
    {label:tr('自动识别 960 × 640 副屏','Auto-detect 960 × 640 display'),type:'radio',checked:!windowOnly&&preferred==='auto',click:()=>setTarget('auto')},
    {label:tr('普通窗口','Windowed'),type:'radio',checked:windowOnly||preferred==='window',click:()=>setTarget('window')},
    ...opts.map((d,i)=>({label:tr('副屏 ','Display ')+(i+1)+'    '+physical(d).join(' × ')+'    '+String(d.label||'').slice(0,40),
       type:'radio',checked:!windowOnly&&preferred===String(d.id),click:()=>setTarget(String(d.id))}))
  ]},
  {type:'separator'},
  {label:tr('警示灯常亮（关闭闪烁提醒）','Steady alerts (disable flashing)'),type:'checkbox',checked:steady,click:()=>{steady=!steady;persist();send('control',{visible:localVisible(),steady});publishBoth('steady',steady);pushPair();updateTray()}},
  {label:tr('设置遥测口令…','Set passphrase…'),enabled:!demo,click:configure},
  {label:tr('重新连接','Reconnect'),enabled:!demo&&needed(),click:restartLink},
  {label:tr('预览起飞、量子与四面盾 · 64 秒','Takeoff, QT and shields · 64 s'),click:()=>chooseMode(true,windowOnly,false,true)},
  {label:tr('预览起降与战斗 · 60 秒','Takeoff and combat · 60 s'),click:()=>chooseMode(true,windowOnly,true)},
  {label:demo?tr('返回实时监控','Return to live'):tr('播放离线演示','Run offline demo'),click:()=>chooseMode(!demo,demo?false:windowOnly)},
  {label:tr('打开本地日志目录','Open log folder'),click:()=>shell.openPath(profile)},
  {type:'separator'},
  {label:tr('退出星纬仪表','Quit Star Latitude Panels'),click:()=>host?switchDisplay('dual'):app.quit()}
 ];
 tray.setToolTip(name+'  /  '+mode+'  ·  '+subtitle);
 tray.setContextMenu(Menu.buildFromTemplate(entries))
}
function secureWindow(w){
 w.setMenu(null);
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 w.webContents.on('will-navigate',e=>e.preventDefault());
 w.webContents.on('preload-error',()=>{diagnostics.fault('boot');log('preload failed')});
}
function webPreferences(preload){
 return {preload:path.join(__dirname,preload),contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:false,backgroundThrottling:false,devTools:false};
}
function place(force=false){
 if(closing||!desktop)return;
 const primary=screen.getPrimaryDisplay();
 const next=pick(screen.getAllDisplays(),primary,windowOnly?'window':preferred);
 const bounds=layout(next,primary);
 const signature=JSON.stringify([demo,next?.id,primary.id,bounds,next?.scaleFactor,next?.rotation,primary.scaleFactor,primary.bounds]);
 if(!force&&layoutSig===signature&&alive(win)){if(!hidden&&!minimized&&!win.isVisible()&&fitted(win))win.showInactive();updateTray();return}
 layoutSig=signature;target=next;loaded=false;
 const old=win;win=null;if(alive(old))old.destroy();
 const normal=!target;
 scene='clock';monitorHardware();
 const w=new BrowserWindow({...bounds,useContentSize:normal,thickFrame:normal,hasShadow:normal,show:false,backgroundColor:'#090B0D',
   frame:normal,focusable:!gameFront(),skipTaskbar:!normal,fullscreenable:false,autoHideMenuBar:true,
   maximizable:normal,minimizable:normal,resizable:normal,movable:normal,
   icon:path.join(root,'assets','icon.ico'),title:name+(demo?' DEMO':' LIVE'),
   webPreferences:webPreferences('preload.cjs')});
 win=w;minimized=false;guarded=null;secureWindow(w);bindLocalMedia(w);
 w.on('minimize',()=>{if(w===win){minimized=true;visibility()}});
 w.on('restore',()=>{if(w===win){minimized=false;visibility()}});
 w.on('closed',()=>{if(w===win){win=null;loaded=false;if(!closing){if(mobile||host){desktopVisible(false);persist()}else app.quit()}}});
 w.webContents.on('render-process-gone',(_e,detail)=>{
   if(closing||w!==win||detail.reason==='clean-exit')return;
   log('renderer stopped '+detail.reason);
   if(restarts++<2)setTimeout(()=>{if(w===win)place(true)},750);
   else {dialog.showErrorBox(name,tr('仪表绘制进程未能启动，请重新解压完整文件夹并查看本地日志。','Renderer unavailable. Check installation and local logs.'));if(host)switchDisplay('dual');else app.quit()}
 });
 w.loadFile(path.join(ui,demo?'demo.html':'index.html'),{query:{lang:displayPrefs.language,boot:String(displayPrefs.boot),shift:displayPrefs.pixelShift?'on':'off'},hash:demo&&tour?'tour':demo&&highlights?'highlights':''}).then(()=>{
   if(w!==win||!alive(w))return;
   loaded=true;syncFocus(true);replayWatch();voiceState();evacuationState();sendLocalMedia();
   send('telemetry-status',{kind:linkKind});
   if(lastSample&&Date.now()-lastSample.at<4500)send('hardware',lastSample);
   if(latest&&!demo&&Date.now()-latest.timestamp<500)send('telemetry',latest);
   if(target){
     w.setBounds(bounds);w.setAlwaysOnTop(true,'pop-up-menu');
     if(!hidden&&fitted(w)){w.showInactive();coverBar(true)}
     const clamp=()=>{if(w===win&&alive(w)&&target&&!closing&&!w.isMinimized())fitted(w)};
     w.on('resized',clamp);w.on('moved',clamp);
   }else if(!hidden)w.showInactive();
   send('control',{visible:localVisible(),steady,displayPrefs,news:news.snapshot()});sync();
   log('display '+(normal?'window':physical(target).join('x'))+' / '+(demo?'demo':'monitor'));updateTray()
 }).catch(()=>{if(w===win){dialog.showErrorBox(name,tr('找不到仪表文件。请先完整解压，再运行启动脚本。','Panel files missing. Extract the complete package.'));if(host)switchDisplay('dual');else app.quit()}})
}
function configure(){
 if(host){host.configure();return}
 if(alive(settings)){settings.show();settings.focus();return}
 const w=new BrowserWindow({width:546,height:457,useContentSize:true,resizable:false,maximizable:false,show:false,
  title:name+tr(' / 遥测设置',' / Telemetry'),...panelChrome.native(displayPrefs),icon:path.join(root,'assets','icon.ico'),webPreferences:webPreferences('settings-preload.cjs')});
 settings=w;secureWindow(w);panelChrome.watch(w,()=>displayPrefs);
 w.on('closed',()=>{if(settings===w)settings=null});
 w.loadFile(path.join(ui,'settings.html'),{query:panelChrome.query(displayPrefs)}).then(()=>{if(alive(w)){w.show();w.focus()}}).catch(()=>log('settings unavailable'));
}
function handleSecond(args){
 const stop=stopTargets(args);if(stop){switchDisplay(stop);return}
 if(arg(args,'add-right')||arg(args,'add-phone')){addOutput(arg(args,'add-right')?'right':'phone');return}
 if(arg(args,'configure')){if(demo)chooseMode(false,false);configure();return}
 const keepPhone=mobile&&slots.some(s=>s.known())&&arg(args,'demo')&&arg(args,'desktop-only');
 selectOutputs(args);
 if(keepPhone)mobile=true;
 if(!mobile&&(slots.some(s=>s.host)||pairWindow))clearPair();
 if(arg(args,'demo'))chooseMode(true,!arg(args,'screen'),arg(args,'highlights'),arg(args,'tour'));
 else if(arg(args,'live')||arg(args,'windowed'))chooseMode(false,arg(args,'windowed'));
 else show();
 if(mobile&&(!connected()||arg(args,'mobile-only')))pair()
}
if(!host&&(!app.requestSingleInstanceLock()||stopTargets(launchArgs)))app.quit();
else{
 if(!host)app.on('second-instance',(_e,args)=>{app.whenReady().then(()=>handleSecond(args))});
 app.on('before-quit',()=>{closing=true;narrator.close();phoneMic.close(true);news.close();clearInterval(focusTimer);clearTimeout(screenTimer);clearPair();link?.stop();hardware?.stop();tray?.destroy()});
 app.on('window-all-closed',()=>{}); // Both outputs can be off while the tray is alive.
 return app.whenReady().then(()=>{
  displayPrefs=readDisplay()
  const unsubscribeMedia=idleMedia?.subscribe(refreshMedia)
  app.once('before-quit',()=>{
   unsubscribeMedia?.()
   for(const proto of mediaProtocols)proto.unhandle('sl-idle')
   mediaProtocols.clear()
  })
  const checkPrefs=()=>{
   const next=readDisplay();if(JSON.stringify(next)===JSON.stringify(displayPrefs))return
   const tuningOnly=JSON.stringify({...displayPrefs,displayTune:next.displayTune,lowMemory:next.lowMemory,speechVolume:next.speechVolume})===JSON.stringify(next)
   const perfChanged=JSON.stringify(standbyPrefs(displayPrefs))!==JSON.stringify(standbyPrefs(next))
   if(perfChanged)lastSample=null
   displayPrefs=next
   if(!tuningOnly){narrator.refresh();updateTray()}
   for(const w of [win,settings,pairWindow])if(alive(w))w.webContents.send('display-prefs',displayPrefs)
   if(!tuningOnly)for(const w of [settings,pairWindow])if(alive(w))panelChrome.paint(w,displayPrefs)
   publishBoth('display-prefs',displayPrefs)
   monitorHardware()
  }
  fs.watchFile(consoleFile,{interval:800,persistent:false},checkPrefs)
  app.once('before-quit',()=>fs.unwatchFile(consoleFile,checkPrefs))
  app.on('child-process-gone',()=>diagnostics.fault('process'))
  ipcMain.on('pair-action',(e,action,value,slot)=>{
   if(!mobile||!alive(pairWindow)||e.sender!==pairWindow.webContents||!e.senderFrame||e.senderFrame.parent!==null)return;
   if(slot!==selected)return;
   if(action==='close'){pairWindow.close();return}
   if(action==='finish'){
    if(currentSlot().finish(value))pairWindow.close();else pushPair();
    return;
   }
   if(action==='slot'){
    if((value!==0&&value!==1)||value===selected)return;
    currentSlot().cancelInvite();selected=value;pushPair();currentSlot().open();return
   }
   if(action==='swap'){
    if(!connected()||slots.some(s=>s.host?.approval))return;
    flipped=!flipped;persist();pushPair();updateTray();
    for(const slot of slots)if(slot.host?.active){
      slot.host.reports.revoke()
      slot.host.send('mode',{demo,highlights,tour,swapTo:slot.unit()})
     }
     return
   }
   if(action==='stop'){
    if(!currentSlot().stop(true))return;
    if(!slots.some(s=>s.known()))setPhone(false);
    else{selected=1-selected;pushPair();sync()}
    persist();return
   }
   currentSlot().act(action,value);
  });
  ipcMain.handle('open-map-source',async(e,key)=>{
   if(!alive(win)||!localVisible()||gameFront()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return false;
   const sources=require('./renderer/v5/field-index.js').links;
   if(typeof key!=='string'||!Object.hasOwn(sources,key))return false;
   const url=sources[key][1];
   if(!url.startsWith('https://'))return false;
   try{await shell.openExternal(url);return true}catch{return false}
  });
  ipcMain.handle('panel-history',e=>{
   if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return {state:'offline',sessions:[]};
   return walletHistory()
  });
  ipcMain.handle('pin-view',(e,key)=>{
   if(demo||!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return false;
   return host?.pinView?.('desktop',key)===true
  });
  ipcMain.handle('cargo-plan',(e,row)=>{
   if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return {error:'offline'};
   return cargoPlan(row,true)
  });
  ipcMain.handle('mine-log',(e,row)=>{
   if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return {error:'offline'};
   return mineLog(row)
  });
  ipcMain.handle('arms-index',(e,stamp)=>{
   if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return null;
   return armsRef.read(stamp)
  });
  ipcMain.handle('site-index',(e,stamp)=>{
   if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return null;
   return typeof stamp==='string'&&/^\d{0,16}$/.test(stamp)?host?.siteCatalog?.(stamp)||null:null
  });
  // A single host refreshes the quotes. Connected displays receive just a
  // notification and read the cached index only while the market is open.
  const offMarket=require('./station-quotes.cjs').singleton.subscribe(()=>{
   if(closing||demo)return
   if(localVisible()&&loaded)send('market-updated',true)
   publishBoth('market-updated',true)
  })
  app.once('before-quit',offMarket)
  ipcMain.handle('station-quotes',(e,site,refresh)=>{
   if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return null;
   return require('./station-quotes.cjs').singleton.site(site,refresh===true&&!demo).then(r=>r&&{...r,demo:!!demo})
  });
  ipcMain.handle('mining-data',(e,refresh)=>{
    if(!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return null;
    return refresh===true?miningReference.update():miningReference.read();
  });
  ipcMain.on('replay-state',(e,msg)=>{
   if(demo||closing||!host?.replay?.wants('desktop')||!alive(win)||!localVisible()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)return
   host.replay.event('desktop',msg)
  })
  ipcMain.handle('evac-current',event=>{
    if(!alive(win)||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return 0
    return evacuation()
  })
  ipcMain.handle('evac-mute',(event,id)=>{
    if(demo||closing||!alive(win)||!localVisible()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return false
    return !!host?.muteEvacuation?.(id)
  })
  ipcMain.on('panel-narrate',(event,packet)=>{
   if(!closing&&!demo&&alive(win)&&(localVisible()||packet?.op==='stop')&&event.sender===win.webContents&&event.senderFrame===win.webContents.mainFrame)
    receiveNarration(event.sender,packet)
  })
  ipcMain.on('panel-voice-view-reply',(event,sequence,status)=>{
   if(!demo&&!closing&&alive(win)&&localVisible()&&event.sender===win.webContents&&event.senderFrame===win.webContents.mainFrame)
    viewRelay.receipt(sequence,event.sender,status)
  })
  ipcMain.handle('manual-control',(event,key,token)=>{
    if(!alive(win)||!localVisible()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return 'DENIED';
    if(gameFront())return 'DENIED';
    return manual(key,token);
  });
  ipcMain.on('renderer-status',(e,s)=>{
    if(!alive(win)||e.sender!==win.webContents)return;
    if(s?.error){diagnostics.fault('renderer');log('renderer error / '+String(s.error).replace(/[^A-Za-z0-9_.-]/g,'').slice(0,32));return}
    if(typeof s?.id==='string'&&/^[a-z]{2,16}$/.test(s.id)&&scene!==s.id){scene=s.id;monitorHardware();sendLocalMedia();updateTray()}
  });
  ipcMain.handle('v5-setting',(e,action,key)=>{
   if(host)return 'denied';
    if(!alive(settings)||e.sender!==settings.webContents||!e.senderFrame||e.senderFrame.parent!==null)return 'denied';
    try{
      if(action==='clear'){if(fs.existsSync(secretFile))fs.unlinkSync(secretFile)}
      else if(action==='save'){
        if(typeof key!=='string'||!key.trim()||key.trim().length>128||/[^\x20-\x7e]/.test(key.trim()))return 'invalid';
        if(!safeStorage.isEncryptionAvailable())return 'storage';
        const temp=secretFile+'.tmp';
        fs.writeFileSync(temp,safeStorage.encryptString(key.trim()),{mode:0o600});fs.renameSync(temp,secretFile)
      }else return 'denied';
      restartLink();return 'ok'
    }catch{log('local setting failed');return 'storage'}
  });
  if((!demo||host)&&!arg(launchArgs,'deck-only'))startMineWatch();
  const icon=nativeImage.createFromPath(path.join(root,'assets','icon.png'));
  tray=new Tray(icon.isEmpty()?nativeImage.createFromPath(path.join(root,'assets','icon.ico')):icon.resize({width:32,height:32}));
  tray.on('click',show);
  if(host?.gameFront){focusTimer=setInterval(syncFocus,100);focusTimer.unref?.()}
  for(const ev of ['display-added','display-removed','display-metrics-changed']){
   screen.on(ev,()=>{
     if(!desktop)return;
     if(target&&alive(win))win.hide();
     clearTimeout(screenTimer);screenTimer=setTimeout(()=>place(),380);
   })
  }
  hardware=new HardwareSampler(s=>{
   if(closing||!displayPrefs.idleStats||!needed())return
   lastSample=s
   if(scene==='clock'&&localVisible())send('hardware',s)
   eachPhone(b=>b.sample(s))
  });
  if(desktop)place(true);
  if(mobile){
   if(!demo)for(const slot of slots)slot.restore();
   if(!arg(launchArgs,'resume-phones')&&(host||!slots.some(s=>s.known())||arg(launchArgs,'mobile-only')||arg(launchArgs,'dual')))pair()
  }
  sync();
  if(!host&&!desktop&&!mobile&&!arg(launchArgs,'configure'))tray.displayBalloon?.({title:name,content:tr('两路输出已关闭。右键托盘图标可选择副屏或手机。','Outputs are off. Right-click the tray icon to choose displays.'),noSound:true});
  if(arg(launchArgs,'configure'))configure()
  deck=require('./deck-control.cjs').createDeckControl({
   read:()=>deckActive&&host&&!demo&&!closing&&link&&linkKind==='connected'?latest:null,manual,viewAction:(id,value,source)=>viewAction(id,value,source,true)
  });
  return {handle:handleSecond,refreshAudio:checkPrefs,refreshDisplay:checkPrefs,read:outputStatus,phoneMic,replayWatch,useDeck,deck,deckTarget,voiceState,viewAction,evacuationState,
   boardingSpeech:(key,ms)=>{
    if(closing||demo||!['welcomeCaptain','welcomePilot','cabinPA','safetyHold'].includes(key)||!Number.isInteger(ms)||ms<0||ms>15000)return
    // No audio, hull identifiers or custom file names on the control channel.
    if(localVisible())send('control',{boarding:{key,ms}})
    for(const slot of slots)if(slot.host?.active&&(slot.unit()==='desktop'||displayPrefs.phoneBriefings===true))slot.host.send('tour-speech',{key,ms})
   },
   brief:key=>{
    const stop=key==='arrival-stop'
    const location=/^arrival-(?:\d\d|stanton|nyx|pyro)$/.test(key)
    if(closing||demo||!stop&&!location&&!['tsg','hathor','onyx','orison','nyx'].includes(key))return false
    if(location){
     if(displayPrefs.arrivalMuted?.includes(key)||(/^arrival-\d/.test(key)?displayPrefs.arrivalAuto:displayPrefs.systemAuto)===false)return false
    }else if(!stop&&(key==='tsg'?displayPrefs.qvTrigger==='off':key==='nyx'?!displayPrefs.nyxBriefing:!displayPrefs.missionBriefings))return false
    let offered=false
    if(localVisible()&&(stop||scene!=='clock')){send('control',{brief:key});offered=true}
    for(const s of slots){
     if(!s.host?.active||s.host.idle&&!stop)continue
     if(stop||s.unit()==='desktop'||displayPrefs.phoneBriefings){s.host.send('brief',{key,full:true});offered=true}
    }
    return offered
   },
   announcementHull:()=>!closing&&!demo&&latest?.ship&&Date.now()-latest.timestamp<2600?
    {className:latest.ship.className,size:latest.ship.size,padType:latest.ship.padType}:undefined,
   reportPhone:value=>{
    const target=!closing&&mobile&&!demo&&slots.find(s=>s.unit()==='phone'&&s.host?.active)?.host
    return target?target.reports.offer(value):{ok:false,reason:'offline'}
   },
   quantumPhone:()=>!closing&&mobile&&!demo&&displayPrefs.audioEnabled!==false?
    slots.find(s=>s.unit()==='phone'&&s.host?.active)?.host.music:null,
   alertPhone:cue=>{
    if(closing||demo||(!displayPrefs.audioEnabled&&cue&&cue.live!=='stop'))return false;
    const b=slots.find(s=>s.unit()==='phone'&&s.host?.active)?.host;
    if(!b)return false;
    b.send('flight-alert',cue);return true
   },
   deviceInfo:index=>!closing&&!demo&&(index===0||index===1)?slots[index].host?.requestDevice():null,
   cancelDevice:()=>{for(const s of slots)s.host?.cancelDevice()}}
 }).catch(err=>{log('startup '+err.name+' '+String(err.code||''));dialog.showErrorBox(name,tr('启动失败，请完整解压文件夹并查看本地日志。\n','Startup failed. Check the extracted folder and local logs.\n')+String(err.message).slice(0,200));if(host)throw err;app.exit(1)})
}
}
// Shared in the desktop main process. Existing and newly paired devices use
// the same verified table on the next telemetry sample, without reconnecting.
function useClock(table){Object.assign(require('./telemetry/clock-table.cjs'),table)}
module.exports={start,hasSavedReceivers,account,useClock,referenceData,companion:()=>require('./companion-download.cjs'),download:dir=>require('./companion-download.cjs').createDownload(dir)};
