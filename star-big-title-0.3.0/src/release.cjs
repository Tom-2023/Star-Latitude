const { app, BrowserWindow, Menu, Tray, ipcMain, safeStorage } = require('electron')
const path = require('node:path')
const { preferences } = require('./preferences.cjs')
const { subscribe, validPassphrase } = require('./stream.cjs')
const { PassphraseCache } = require('./passphrase.cjs')
const { ArrivalDetector } = require('./titles.cjs')
const { QuantumZoom } = require('./quantum-zoom.cjs')
const { createOverlay } = require('./overlay.cjs')
const { watchReplayKey } = require('./replay-key.cjs')

const alertPolicy=require('./alert-policy.cjs')
let alarmLease
let shipRadio
const flightWarnings=alertPolicy.driver(soundEvent,{
 rules:()=>alertBank?.triggerRules(),
 mode:()=>alertBank?.presentation().evacMode,
 voiceOnline:output=>output==='phone'?!!instruments?.read()?.units?.includes('phone'):!!win&&!win.isDestroyed()&&!win.webContents.isDestroyed(),
 duration:hull=>{const pcm=alertBank?.playback('ejectVoice',hull);return pcm?Buffer.byteLength(pcm,'base64')/32:0},
 changed:id=>{
  instruments?.evacuationState?.()
  if(win&&!win.isDestroyed()&&!quitting&&tray){trayLabel='';refresh()}
  if(!id){clearTimeout(alarmLease);alarmLease=null}
 }
})
let quantumMusic,alarmSettings,alertBank,activeRoutes,desktopClip,captionKey,lastBoarding
// Preserve configured output routes, mix and per-file levels while muted.
// Continue observing telemetry with empty routes so old greetings and ticks
// are not queued up for the moment the user restores audio.
const cueRoutes=()=>alarmSettings.audioEnabled===false?alertPolicy.blank():alertBank.active(alarmSettings.alerts)
let seatToken=''
const shipLine=k=>k==='cabinPA'||k?.startsWith('welcome')
function displaySpeech(packet,spoken,pcm){
 if(!packet.preview&&packet.live!=='stop')shipRadio?.onWarning(packet.key,typeof pcm==='string'?Math.ceil(Buffer.byteLength(pcm,'base64')/32):0)
 if(packet.key==='easonAck')return
 if(packet.live==='stop'){
  if(packet.key===captionKey){shipCaption?.close();captionKey=''}
  return
 }
 if(packet.preview)return
 if(shipLine(packet.key)){
  const duration=typeof pcm==='string'?Math.ceil(Buffer.byteLength(pcm,'base64')/32):0
  lastBoarding={key:packet.key,to:packet.output,hull:observedHull?.className,seatToken,ends:Date.now()+Math.max(10000,duration)}
  // Only advertise a line after it was dispatched. A muted or absent phone
  // must not suppress the greeting in the companion's tour.
  if(duration)instruments?.boardingSpeech?.(packet.key,duration)
 }
 if(!spoken){
  if(captionKey&&captionKey!=='fleet'&&!(captionKey==='ejectVoice'&&packet.key==='eject')){shipCaption?.close();captionKey=''}
  return
 }
 if(!alertBank.presentation().subtitles)return
 captionKey=packet.key
 shipCaption?.show(spoken.cues,Date.now()+(packet.key==='ejectVoice'?170:0))
}
function clearBoarding(){
 const pending=lastBoarding
 lastBoarding=null
 if(!pending||Date.now()>pending.ends)return
 instruments?.boardingSpeech?.(pending.key,0)
 const stop={key:pending.key,live:'stop',id:0,volume:0}
 if(pending.to==='phone')instruments?.alertPhone?.(stop)
 else if(win&&!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('flight-alert',stop)
 if(shipLine(captionKey)){shipCaption?.close();captionKey=''}
}
function soundEvent(packet){
 if(!packet||packet.live!=='stop'&&(!alarmSettings?.alertVolume||alarmSettings.audioEnabled===false||quitting||!approved))return false
 const volume=packet.live==='stop'?0:alertBank.adjust(packet.key,alarmSettings.alertVolume)
 if(packet.live!=='stop'&&volume<=0)return false
 const hull=packet.preview?packet.preview:observedHull
 const ui=packet.key==='easonAck'&&packet.glassCue&&alertBank.deskCue(packet.glassCue)
 if(packet.glassCue==='timeout'&&!ui)return false
 // Glass UI feedback is exclusive. A custom clip still takes priority via playback.
 const spoken=volume>0&&(packet.glassCue?ui:(packet.key==='easonAck'&&packet.replyPhase?
   alertBank.easonReply(packet.replyPhase,hull,shipRadio?.replyEffect(),packet.desktop):
   alertBank.announcement(packet.key,hull)))
 const pcm=volume>0&&(spoken?.pcm||alertBank.playback(packet.key,hull))
 const cue={key:packet.key,volume,speech:alertBank.isSpeech(packet.key,spoken),variant:packet.variant,...(pcm?{pcm}:{}),...(packet.step!=null?{step:packet.step}:{}),...(packet.live?{live:packet.live,id:packet.id}:{})}
 if(cue.key==='missile'&&pcm&&alertBank.fighter?.('missile'))cue.variant='fighter-zh'
 if(cue.key==='eject'){
  cue.evacBalance=alertBank.presentation().evacBalance
  if(cue.live==='keep'&&packet.remoteVoiceMs>0)cue.remoteVoiceMs=packet.remoteVoiceMs
 }
 if(packet.output==='phone'){
  const sent=!!instruments?.alertPhone?.(cue)
  if(sent){
   if(cue.live!=='stop'&&!packet.preview)quantumMusic?.onWarning(cue.key)
   displaySpeech(packet,spoken,pcm)
  }
  return sent
 }
 if(packet.output!=='computer'||!win||win.isDestroyed()||win.webContents.isDestroyed())return false
 if(pcm&&cue.live==='keep'){
  if(desktopClip?.id===cue.id&&desktopClip.pcm===pcm)cue.pcm=true
  else desktopClip={id:cue.id,pcm}
 }else if(cue.key!=='ejectVoice')desktopClip=null
 if(cue.live!=='stop'&&!packet.preview)quantumMusic?.onWarning(cue.key)
 win.webContents.send('flight-alert',cue)
 displaySpeech(packet,spoken,pcm)
 return true
}
function recordControl(event){
 const recorded=flightReports?.control(event)
 try{shipRadio?.control(event)}catch{}
 return recorded
}
function watchWarnings(raw){
 try{quantumMusic?.observe(raw)}catch{quantumMusic?.reset()}
 try{deckDesk?.observe?.(raw)}catch{} // Optional strip must never interrupt the alert path.
 observedHull=raw?.vehicle?.state
 const seated=raw?.actor?.state
 seatToken=[observedHull?.name,seated?.seatName,seated?.crewRole,!!raw?.turret].join('|')
 if(lastBoarding&&(lastBoarding.seatToken!==seatToken||raw?.game?.menuOpen||observedHull?.power?.powerplants!==true||observedHull.className!==lastBoarding.hull||raw?.actor?.state?.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'))clearBoarding()
 if(!alarmSettings?.alertVolume)return
 try{
  const frame=flightWarnings.frame()
  flightWarnings.tick(raw,activeRoutes)
  if(flightWarnings.snapshot()&&frame!==flightWarnings.frame()){
   if(alarmLease)alarmLease.refresh()
   else {
    alarmLease=setTimeout(()=>{alarmLease=null;flightWarnings.clear()},1250)
    alarmLease.unref()
   }
  }
 }
 catch{flightWarnings.clear();support.mark('warning-unavailable')}
 try{shipRadio?.observe(raw)}catch{shipRadio?.reset()}
}
const product = 'Star Latitude'
const support=require('./support.cjs').session()
const places=require('./site-rules.cjs')
let trace=()=>{},queued=null
support.mark('startup')
const latitude=require('./latitude.cjs')
const idleProtocol=require('electron').protocol
// Register only the local media scheme. It does not bypass the renderer CSP.
idleProtocol?.registerSchemesAsPrivileged?.([{scheme:'sl-idle',privileges:{standard:true,secure:true,stream:true,supportFetchAPI:true}}])
let standbySource
function getStandby(){
 if(selfCheck||quitting)return null
 if(!standbySource){
  try{
   const folder=path.dirname(latitude.panelEntry(app.isPackaged))
   standbySource=require(path.join(folder,'idle-media.cjs')).open(app.getPath('userData'))
  }catch{support.mark('standby-media-unavailable')}
 }
 return standbySource
}

const { screen,shell }=require('electron')
let deckDesk,deckNeeded=false,voiceDesk,voiceNeeded=false
async function controlFeed(source,on){
 if(source==='voice')voiceNeeded=on
 else deckNeeded=on
 if(on&&!instruments&&!quitting&&approved&&!selfCheck)await display('deckOnly',true)
 instruments?.useDeck?.((voiceNeeded||deckNeeded)&&approved&&!selfCheck&&!quitting)
}
let suite,approved=false,downloads,siteLibrary,clocks,referenceSync,contractReference
const flight=require('./flight-session.cjs').flightSession()
let instruments,opening,cashBook,flightReports,fuelData,lastTravel=-Infinity,replayDesk,shipCaption,observedHull
const arrivalWatch=require('./arrival-watch.cjs').create({
 preferences:()=>suite.read(),deliver:id=>instruments?.brief?.(id),
 gate:()=>shipRadio?.requestGate?.()===true,clearGate:()=>shipRadio?.leaveGate?.()
})
function openConnection(){
 show()
 win.webContents.send('show-connect')
}
async function display(mode,deckOnly=false,resumeOnly=false){
 const args=resumeOnly?['--resume-phones']:deckOnly?['--deck-only']:latitude.panelArgs(mode)
 if(!args)return false
 if(mode==='configure'){openConnection();return true}
 try{
  if(!instruments){
   if(!deckOnly&&mode.startsWith('stop')&&!opening)return true
   if(!opening){
    const mod=latitude.panelModule(app.isPackaged)
    opening=mod.start({args,idleMedia:getStandby(),profileDir:app.getPath('userData'),cashBook,control:recordControl,replay:replayDesk?.tracks,pinView:(unit,key)=>{
     if(!approved||!['phone','desktop'].includes(unit)||!suite?.change(unit==='desktop'?'desktopPage':'phonePage',key))return false
     flightReports?.control({id:'pin',value:key,source:unit==='desktop'?'display':'phone'})
     refresh()
     return true
    },atcIssued:()=>{
      if(approved&&!quitting)arrivalWatch.atcIssued(performance.now())
    },arrivalStatus:packet=>arrivalWatch.ack(packet),narration:packet=>{
        if(!approved||quitting||!win||win.isDestroyed()||win.webContents.isDestroyed())return false
        if(packet.op==='stop'){win.webContents.send('sl-narration',packet);return true}
        if(alarmSettings?.audioEnabled===false||!/^[-a-z0-9]+\.mp3$/.test(packet.name))return false
        const folder=path.join(path.dirname(latitude.panelEntry(app.isPackaged)),'renderer','v5')
        const src=require('node:url').pathToFileURL(path.join(folder,packet.name)).href
        quantumMusic?.onWarning('briefing')
        win.webContents.send('sl-narration',{...packet,src});return true
      },voice:()=>voiceDesk,evacuation:()=>flightWarnings.snapshot(),muteEvacuation:id=>flightWarnings.mute(id),siteCatalog:stamp=>siteLibrary?.snapshot(stamp),contractReference,syncReferences:true,attach:flight.attach,configure:openConnection,gameFront:()=>!!require('./game-window.cjs').gameRect(),clipPanel:w=>require('./game-window.cjs').clipPanel(w),coverPanel:w=>require('./game-window.cjs').coverPanel(w)})
    try{instruments=await opening}finally{opening=null}
    voiceDesk?.attachPhone?.()
    return !!instruments
   }
   instruments=await opening
   voiceDesk?.attachPhone?.()
  }
  if(!deckOnly)instruments.handle(args)
  return true
 }catch{support.mark('panel-start-error');return false}
}
app.setName(product)
// Documented installation check for an offline package or a staged update.
// Never reuse a player profile, accept prompts, listen for devices, or connect.
const selfCheck=process.env.STAR_LATITUDE_SELF_CHECK==='1'||app.commandLine.hasSwitch('check-installation')
if (selfCheck) {
  const dir=require('node:fs').mkdtempSync(path.join(app.getPath('temp'),'sl-check-'))
  for (const name of ['appData','userData','sessionData']) app.setPath(name,dir)
  app.disableHardwareAcceleration()
  setTimeout(()=>app.exit(23),45000).unref()
} else if (!app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', path.join(app.getPath('appData'),product))
}
// Keep high quality GPU rendering by default. Electron reads these once at startup.
// The live lightweight switch also pauses effects immediately, without a restart.
if(!selfCheck){
 try{
  const cfg=JSON.parse(require('node:fs').readFileSync(path.join(app.getPath('userData'),'latitude.json'),'utf8'))
  if(cfg?.lowMemory===true)for(const name of ['disable-gpu-rasterization','disable-zero-copy','disable-accelerated-2d-canvas'])app.commandLine.appendSwitch(name)
 }catch{} // Empty or damaged files use the normal preference fallback.
}
const icon = path.join(__dirname,'settings','app.ico')
let win, tray, overlay, prefs, cache, quitting = false
let unsubscribe, stopKey, detector, zoom, lastPlace, generation = 0
let phase = 'idle', error = '', trayLabel, routeLocation

function show() {
  if (selfCheck || !win || win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

const bundleRoot=app.isPackaged?path.dirname(process.execPath):path.resolve(__dirname,'../..')
// Both the tutorial and the home card require a valid APK. The server checks it again before serving.
let companion=false,androidUpdate
function state() {
  const d=screen.getPrimaryDisplay(), size=d.size
  return { ...prefs.value,...suite.read(),accepted:approved,companion,display:{w:size.width,h:size.height,dpr:d.scaleFactor}, phase, error, saved:cache.saved, version:app.getVersion() }
}

function windowPalette(){
  const {theme,glassTone}=suite.read()
  if(theme==='glass'&&glassTone==='violet')return {color:'#241c39',symbolColor:'#f6f1ff',height:44}
  if(theme==='glass'&&glassTone==='planet')return {color:'#14202d',symbolColor:'#f4f5ef',height:44}
  if(theme==='glass')return (glassTone==='graphite'||(glassTone==='auto'&&(new Date().getHours()<7||new Date().getHours()>=19)))?{color:'#242526',symbolColor:'#f4f4f4',height:44}:{color:'#50728c',symbolColor:'#ffffff',height:44}
  return {color:theme==='briefing'?'#0c1419':'#09151f',symbolColor:'#dce4ed',height:44}
}
function refresh() {
  if (quitting) return
  const zh = prefs.value.ui === 'zh'
  const label = {
    idle:zh ? '未连接' : 'Disconnected',
    connecting:zh ? '连接中' : 'Connecting',
    waiting:zh ? '等待游戏' : 'Waiting for game',
    connected:zh ? '已连接' : 'Connected',
  }[phase]
  if (tray && trayLabel !== label) {
    support.mark('connection',phase)
    trayLabel = label
    tray.setToolTip(product + ' · ' + label)
    tray.setContextMenu(Menu.buildFromTemplate([
      { label:product + ' · ' + label, enabled:false },
      { type:'separator' },
      { label:zh ? '打开星纬' : 'Open Star Latitude', click:show },
      ...(flightWarnings.snapshot()?[{label:zh?'静音本次撤离警报':'Silence this evacuation',click:((id)=>()=>flightWarnings.mute(id))(flightWarnings.snapshot())}]:[]),
      { label:zh?'重播当前地点（返回游戏后显示）':'Replay location when back in game',enabled:phase==='connected',click:()=>repeat('tray') },
      { label:zh ? '退出' : 'Quit', click:() => app.quit() },
    ]))
  }
  win.webContents.send('state', state())
}

function clearFlight() {
  arrivalWatch.reset()
  shipRadio?.reset()
  quantumMusic?.reset()
  routeLocation=null
  cashBook?.reset()
  flightReports?.gap()
  try{deckDesk?.observe?.(null)}catch{}
  flightWarnings.clear();clearBoarding();shipCaption?.close();observedHull=null
  queued=null
  stopKey?.()
  stopKey = lastPlace = detector = zoom = null
  overlay?.hide()
}

function disconnect(reason = '') {
  if(!reason||reason==='auth')flightReports?.close()
  ++generation
  unsubscribe?.()
  unsubscribe = null
  clearFlight()
  phase = 'idle'
  flight.status(reason==='auth'?'auth_error':'waiting_auth')
  if(reason)support.mark('disconnect',reason)
  error = reason
  refresh()
}

function blockAutomaticTitle(sample) {
  return !sample?.hierarchy?.length || sample.menu || sample.game !== 'GAME_STATE_IN_GAME' ||
    sample.quantum === 'QUANTUM_TRAVEL_STATE_TRAVELING' || !!detector?.jump
}

function repeat(reason='shortcut') {
  trace('replay-request',reason)
  if (!lastPlace||!detector){trace('replay-empty','no-place');return}
  if (!suite.read().titlesEnabled||prefs.value.mode==='off'){trace('title-skipped','disabled');return}
  queued={place:lastPlace,until:performance.now()+20000,manual:true}
}

async function connect(input) {
  if (!approved || phase !== 'idle' || typeof input !== 'string') return
  const token = ++generation
  phase = 'connecting'
  flight.status('connecting')
  error = ''
  refresh()
  const reuse = !input && cache.saved
  const secret = reuse ? await cache.read() : input
  if (token !== generation) return
  if (!validPassphrase(secret)) return disconnect(reuse ? 'read' : 'invalid')
  const group = require('./arrival-group.cjs').groupArrival()
  const near=places.proximity((...args)=>trace(...args))
  let authenticated = false
  unsubscribe = subscribe(secret, {
    instrumentFrame:(raw,transport)=>{flightReports?.observe(raw,Date.now());cashBook?.observe(raw,Date.now());flight.publish(raw,transport);watchWarnings(raw)},
    onWaiting() {
      flight.status('waiting_game')
      clearFlight()
      phase = 'waiting'
      refresh()
    },
    onError(reason) {
      if (reason === 'auth' && (reuse || authenticated)) cache.forget()
      disconnect(reason)
    },
    onFrame(sample, first) {
      if (first) {
        group(null);near.clear();queued=null
        detector = new ArrivalDetector(prefs.value.cooldownSeconds)
        zoom = new QuantumZoom(overlay)
        stopKey = watchReplayKey(repeat,trace)
        phase = 'connected'
        if (!authenticated && !reuse) {
          cache.save(secret).then(() => {
            if (token === generation && cache.warning) error = 'save'
            refresh()
          })
        }
        authenticated = true
        refresh()
      }
      sample.contract=flight.tracked()
      if(sample.game==='GAME_STATE_IN_GAME'&&sample.availability!=='NO_ACTOR'){
        const names=(sample.hierarchy||[]).slice(0,14).map(p=>String(p?.display_name||'').slice(0,150)).filter(Boolean)
        const key=['stanton','pyro','nyx'].find(k=>names[0]?.toLowerCase().includes(k))
        routeLocation={at:Date.now(),key,names:names.reverse()}
      }else routeLocation=null
      const now = performance.now()
      if(sample.game!=='GAME_STATE_IN_GAME'||sample.availability==='NO_ACTOR')lastTravel=-Infinity
      else if(sample.quantum==='QUANTUM_TRAVEL_STATE_TRAVELING')lastTravel=now
      overlay.setContext(sample)
      const ordinary=group(sample,detector.next(sample,now,!QuantumZoom.enabled(prefs.value)),now)
      const place=near.read(sample,ordinary,now)
      arrivalWatch.observe(sample,now,detector.jump)
      const playable=near.replay(detector.replayPlace(sample.hierarchy),sample.hierarchy,now)
      if(sample.game!=='GAME_STATE_IN_GAME'||sample.availability==='NO_ACTOR'||sample.game_events?.some(k=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(k))){lastPlace=null;queued=null}
      else if(place||playable)lastPlace=place||playable
      // Keep location, replay context and the independent panel feed current
      // even while overlays, zoom, automatic sounds and global replay are off.
      if(!suite.titlesEnabled()||prefs.value.mode==='off'){
       // Titles may be muted independently. Never play demos or manual replays as arrivals.
       if(place&&!blockAutomaticTitle(sample)&&!queued?.manual){
         const film=require('./mission-cards.cjs').destinationFilm(place,sample,detector.exit?.system===place)
         if(film)arrivalWatch.start(film,now)
       }
       if(!suite.titlesEnabled()||!queued?.manual){queued=null;return}
      }
      if (zoom.update(sample,place,detector,prefs.value,now)&&!queued?.manual) return
      if (blockAutomaticTitle(sample)) {
        if(sample.game!=='GAME_STATE_IN_GAME'||sample.quantum==='QUANTUM_TRAVEL_STATE_TRAVELING')queued=null
        overlay.hideAutomatic()
        return
      }
      if(place){
        const exit=detector.exit?.system===place?detector.exit:undefined
        if(exit)support.mark('gate-arrival')
        if(!queued?.manual)queued={place,exit,until:now+12000,manual:false}
      }
      if(!queued)return
      if(now>queued.until){trace('title-drop','expired');queued=null;return}
      if(now<(queued.next||0))return
      if(prefs.value.mode==='off'){trace('title-skipped','disabled');queued=null;return}
      const target=queued.place
      const success=queued.manual?overlay.replay(target,prefs.value.mode):overlay.show(target,prefs.value.mode,null,undefined,queued.exit)
      if(success)queued=null
      else {
        if(!queued.next)trace('title-queued',places.traceId(target))
        queued.next=now+250
      }
    },
  })
}

function create() {
  const dir = app.getPath('userData')
  if (!selfCheck && app.isPackaged && !require('./rollback-settings.cjs').snapshot(dir,app.getPath('appData'),require('./update-notes.json').version)) support.mark('settings-copy-skipped')
  prefs = preferences(dir, app.getPreferredSystemLanguages()[0] || app.getLocale())
  suite=latitude.settings(dir, app.getPreferredSystemLanguages()[0] || app.getLocale(),prefs)
  alarmSettings=suite.read()
  alertBank=require('./alert-clips.cjs').open(dir)
  activeRoutes=cueRoutes()
  let meta
  try{meta=latitude.panelModule(app.isPackaged).companion?.()}catch{support.mark('companion-meta-unavailable')}
  androidUpdate=require('./companion-update.cjs').companionUpdate({dir,folder:bundleRoot,meta,first:suite.read().first,log:code=>support.mark(code)})
  companion=androidUpdate.available
  cache = new PassphraseCache(dir, safeStorage)
  Menu.setApplicationMenu(null)
  const area=screen.getPrimaryDisplay().workAreaSize
  win = new BrowserWindow({
    width:Math.min(1300,area.width),height:Math.min(830,area.height),minWidth:Math.min(860,area.width),minHeight:Math.min(575,area.height),show:false,icon,
    title:product, backgroundColor:windowPalette().color, titleBarStyle:'hidden',
    titleBarOverlay:require('./chrome-watch.cjs').overlay(windowPalette()),
    webPreferences:{ preload:path.join(__dirname,'release-preload.cjs'), sandbox:true,
      nodeIntegration:false, contextIsolation:true, devTools:false, partition:'settings' },
  })
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}))
  win.webContents.on('will-navigate', e => e.preventDefault())
  require('./chrome-watch.cjs').watch(win,windowPalette)
  win.once('ready-to-show',show)
  win.on('close', event => {
    if (!quitting) {
      event.preventDefault()
      // Closing to the tray ends this visit. Minimizing and switching windows do not.
      if(win.isVisible())win.once('show',()=>{
        if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('update-reopen')
      })
      downloads?.stop();win.hide()
    }
  })
  if(!selfCheck){
    tray = new Tray(icon)
    tray.on('click',show)
    tray.on('double-click',show)
  }
  trace=require('./arrival-journal.cjs').journal(path.join(app.getPath('appData'),'Star Latitude Instruments'),support)
  replayDesk=require('./replay-desk.cjs').create({dir,win,app,enabled:()=>approved&&!selfCheck&&!quitting,panels:()=>instruments,zh:()=>prefs.value.ui==='zh'})
  handle('replay-desk',(action,value)=>replayDesk.run(action,value))
  const gameFront=()=>!!require('./game-window.cjs').gameRect()
  const deskReady=()=>{
   if(!approved||selfCheck||quitting||!win||win.isDestroyed())return false
   try{return !gameFront()}catch{return false}
  }
  const bringDesk=()=>{
   if(!deskReady())return false
   if(!win.isFocused())show()
   return win.isFocused()&&deskReady()
  }
  deckDesk=require('./deck-desk.cjs').create({
    desktopReady:deskReady,usage:recordControl,
    openPage:key=>{
     if(!bringDesk()||win.webContents.isDestroyed())return false
     win.webContents.send('desk-result',{id:'desk.page',value:key,source:'deck',ok:true})
     return true
    },
    dir,win,enabled:()=>approved&&!selfCheck&&!quitting,panels:()=>instruments,
    read:()=>({...suite.read(),ui:prefs.value.ui}),change:changePreference,
    folder:app.isPackaged?path.join(process.resourcesPath,'decks'):path.resolve(__dirname,'../../devices/decks/dist'),
    openFolder:dir=>shell.openPath(dir),revealFile:file=>shell.showItemInFolder(file),openURL:url=>shell.openExternal(url),
    receive:on=>controlFeed('deck',on)
  })
  handle('deck-desk',(action,value)=>deckDesk.run(action,value))
  const assistant=require('./voice-assistant.cjs').create({
    enabled:()=>approved&&!selfCheck&&!quitting&&!win.isDestroyed()&&!win.webContents.isDestroyed(),
    front:()=>win.isFocused()||replayDesk.focused(),
    read:state,change:changePreference,replay:replayDesk,fleet:(op,v)=>shipRadio?.action(op,v),
    send:result=>{
     if(result.ok&&!result.same&&result.source==='click')recordControl({source:'ask',id:result.id,value:result.value})
     win.webContents.send('desk-result',result)
    }
  })
  voiceDesk=require('./voice-service.cjs').create({
    assistantEnabled:suite.read().easonEnabled,assistant,usage:recordControl,
    interfaceLanguage:prefs.value.ui,systemLanguage:/^zh/i.test(app.getPreferredSystemLanguages()[0]||app.getLocale())?'zh':'en',
    gameFront,bringDesk,
    watchKey:require('./voice-shortcut.cjs').watchVoiceKey,
    dir,win,packaged:app.isPackaged,enabled:()=>approved&&!selfCheck&&!quitting,
    panels:()=>instruments,receive:on=>controlFeed('voice',on),
    announce:(cue,desktop)=>{
      const glassCue=desktop&&suite.read().theme==='glass'?cue:null
      if(cue==='timeout'&&!glassCue)return
      const output=activeRoutes?.easonAck
      if(desktop&&!glassCue&&cue==='wake'&&output==='computer'&&!flightWarnings.snapshot()&&shipRadio?.wake())return
      if((output==='computer'||output==='phone')&&!flightWarnings.snapshot())
        soundEvent({key:'easonAck',output,glassCue,replyPhase:cue,desktop,preview:desktop?{}:observedHull||instruments?.announcementHull?.()||{}})
    },
    settings:which=>shell.openExternal(({privacy:'ms-settings:privacy-microphone',language:'ms-settings:speech',sound:'ms-settings:sound'})[which])
  })
  handle('voice-input',(action,value)=>voiceDesk.run(action,value))
  if(!selfCheck){
    const pause=()=>{quantumMusic?.stopAudio();voiceDesk.suspend()},power=require('electron').powerMonitor
    power.on('suspend',pause);power.on('lock-screen',pause)
    power.on('suspend',pauseRadio);power.on('lock-screen',pauseRadio)
    function pauseRadio(){shipRadio?.suspend()}
    app.once('before-quit',()=>{power.off('suspend',pauseRadio);power.off('lock-screen',pauseRadio)})
    app.once('before-quit',()=>{power.off('suspend',pause);power.off('lock-screen',pause)})
  }
  overlay = createOverlay(trace,key=>{
    if(suite.titlesEnabled())arrivalWatch.start(key,performance.now())
  })
  overlay.attachDesk(replayDesk)
  shipCaption=require('./ship-caption.cjs').create({BrowserWindow,screen,gameRect:require('./game-window.cjs').gameRect,desk:replayDesk})
  const appearanceKeys = [...require('./title-motion.js').keys,'mode','motionB','motionC','titleTiming','titleStyle','titleWidth','detailScale','titleX','titleY']
  function applyAppearance() {
    overlay.setAppearance({...Object.fromEntries(appearanceKeys.map(key=>[key,prefs.value[key]])),titleSide:suite.read().titleSide,customPlacement:suite.read().custom.includes(prefs.value.titleStyle)})
  }
  applyAppearance()
  function applySound(volume = prefs.value.volume) {
    overlay.setVolume(alarmSettings.audioEnabled!==false&&prefs.value.sound ? volume / 100 : 0)
  }
  overlay.setTitleMix(alertBank.titleMix())
  applySound()
  function handle(channel, fn) {
    ipcMain.handle(channel, (event,...args) => {
      if (event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return
      return fn(...args)
    })
  }
  handle('sl-idle-media',async(op,value)=>{
   const fail={ok:false,error:'unavailable'}
   if(!approved||quitting||selfCheck)return fail
   const media=getStandby()
   if(!media)return fail
   try{
    return await media.act(op,value,async kind=>{
     if(!['image','video','folder'].includes(kind)||!approved||quitting||win.isDestroyed())return ''
     const images=kind==='image',zh=prefs.value.ui==='zh'
     const opts=kind==='folder'?{properties:['openDirectory']}:{
      properties:['openFile','dontAddToRecent'],
      filters:[{name:images?(zh?'待机图片':'Standby image'):(zh?'待机视频':'Standby video'),extensions:images?['jpg','jpeg','png','webp']:['mp4','webm']}]
     }
     const picked=await require('electron').dialog.showOpenDialog(win,opts)
     if(quitting||!approved||picked.canceled||picked.filePaths?.length!==1)return ''
     return picked.filePaths[0]
    })
   }catch{return fail}
  })
  let gainTimer=null,gainUntil=0,gainID=0
  function stopGainClock(){
   clearInterval(gainTimer);gainTimer=null;gainUntil=0;gainID=0
  }
  handle('sl-music-clock',(id,ms)=>{
   if(!Number.isSafeInteger(id)||id!==gainID||!id||!Number.isInteger(ms)||ms<=0||ms>3600||!approved||quitting)return false
   gainUntil=Math.max(gainUntil,performance.now()+ms)
   if(!gainTimer){
    gainTimer=setInterval(()=>{
     if(!musicEvent('sl-cruise-pulse',gainID)||performance.now()>=gainUntil){
      clearInterval(gainTimer);gainTimer=null
     }
    },28)
    gainTimer.unref()
   }
   return true
  })
  function musicEvent(channel,value){
   if(!win||win.isDestroyed()||win.webContents.isDestroyed()||quitting)return false
   win.webContents.send(channel,value);return true
  }
  shipRadio=require('./ship-radio.cjs').shipRadio({
   crew:{
    presentation:()=>alertBank.presentation(),
    hold:ms=>instruments?.boardingSpeech?.('safetyHold',ms),
    caption:line=>{
     if(line){captionKey='fleet';shipCaption?.show(line.cues,line.started??Date.now(),line.header)}
     else if(captionKey==='fleet'){shipCaption?.close();captionKey=''}
    }
   },
   dir,packaged:app.isPackaged,allow:()=>approved&&!selfCheck&&!quitting,
   settings:()=>({audioEnabled:alarmSettings.audioEnabled,alertVolume:alarmSettings.alertVolume,speechVolume:alarmSettings.speechVolume,ui:prefs.value.ui}),
   danger:()=>!!flightWarnings.snapshot(),
   pick:async extensions=>{
    const zh=prefs.value.ui==='zh'
    const reply=await require('electron').dialog.showOpenDialog(win,{
     title:zh?'选择本机广播音频':'Choose a local audio file',properties:['openFile','dontAddToRecent'],
     filters:[{name:zh?'本机音频':'Local audio',extensions}]})
    return reply.canceled?null:reply.filePaths?.[0]
   },
   onPlay:key=>{
    if(key==='hullMusic')quantumMusic?.stopAudio()
    else quantumMusic?.onWarning('system')
   },
   send:value=>musicEvent('sl-radio-audio',value),
   status:value=>musicEvent('sl-radio-status',value)
  })
  win.on('hide',()=>shipRadio.stopPreview())
  win.on('minimize',()=>shipRadio.stopPreview())
  win.webContents.on('render-process-gone',()=>shipRadio.suspend())
  handle('sl-radio',(op,value)=>shipRadio.action(op,value))
  handle('sl-radio-ended',(id,error)=>shipRadio.ended(id,error))
  quantumMusic=require('./quantum-music.cjs').music({
   dir,allow:()=>approved&&!selfCheck&&!quitting,
   phone:()=>instruments?.quantumPhone?.(),
   settings:()=>alarmSettings,danger:()=>!!flightWarnings.snapshot(),
   pick:async extensions=>{
    const zh=prefs.value.ui==='zh'
    const reply=await require('electron').dialog.showOpenDialog(win,{
     title:zh?'选择量子航行音乐（最多 16 首）':'Choose up to 16 tracks for quantum travel',
     properties:['openFile','multiSelections','dontAddToRecent'],filters:[{name:zh?'本机音频':'Local audio',extensions}]})
    return reply.canceled?null:reply.filePaths
   },
   send:value=>{
    if(value.op==='start'||value.op==='stop')stopGainClock()
    if(value.op==='start')gainID=value.id
    return musicEvent('sl-cruise-audio',value)
   },
   status:value=>musicEvent('sl-cruise-status',value)
  })
  win.on('hide',()=>quantumMusic.stopPreview())
  win.on('minimize',()=>quantumMusic.stopPreview())
  handle('sl-quantum-music',(op,value)=>quantumMusic.action(op,value))
  handle('sl-music-ended',(id,error)=>quantumMusic.finished(id,error))
  handle('sl-music-position',(id,seconds)=>quantumMusic.progress(id,seconds))
  win.webContents.on('render-process-gone',(_,d)=>{
   quantumMusic?.stopAudio();stopGainClock()
   support.mark('render-crash',d.reason)
  })
  app.on('child-process-gone',(_,d)=>support.mark('process-error',d.reason))
  const updates=require('./update-manager.cjs').manager({
    app,window:win,net:require('electron').net,session:require('electron').session,dialog:require('electron').dialog,
    log:code=>support.mark(code),enabled:()=>approved||!suite.read().first,
    busy:()=>phase==='connected'||require('./game-window.cjs').gameRunning()
  })
  if(!selfCheck){
    const stopUpdates=require('./update-manager.cjs').watchReleases({
      updates,canCheck:()=>approved&&!quitting,power:require('electron').powerMonitor
    })
    app.once('before-quit',stopUpdates)
  }
  const {net,session}=require('electron')
  siteLibrary=require('./site-library.cjs').create({
    dir,apply:places.index,
    fetcher:require('./update-feed.cjs').systemFetch(net,session.fromPartition('reference-sites'))
  })
  clocks=require('./clock-library.cjs').create({
    dir,fetcher:require('./update-feed.cjs').systemFetch(net,session.fromPartition('reference-clocks')),
    apply:table=>{try{latitude.panelModule(app.isPackaged).useClock(table)}catch{support.mark('clock-panel-unavailable')}},
    onChange:state=>{
     if(!state.busy)support.mark([state.verse,state.nyx].some(s=>s.state==='failed')?'clock-kept':'clock-synced')
     if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('clocks-changed',state)
    }
  })
  contractReference=require('./contract-reference.cjs').create({appData:app.getPath('appData')})
  referenceSync=require('./reference-sync.cjs').create({
   dir,appData:app.getPath('appData'),clocks,sites:siteLibrary,contracts:contractReference,fuel:fuelData,
   panel:()=>latitude.panelModule(app.isPackaged).referenceData(),
   enabled:()=>approved&&!quitting&&!selfCheck,
   visible:()=>{const view=instruments?.read();return !!(view?.right||view?.paired)},
   onChange:info=>{if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('reference-changed',info)}
  })
  handle('reference-sync',(a,p)=>referenceSync.handle(a,p))
  handle('clock-library',action=>approved&&!selfCheck&&action==='sync'?clocks.sync():clocks.describe())
  const preview=require('./title-preview.cjs').createPreview(()=>siteLibrary.snapshot())
  handle('title-preview',which=>preview(which,prefs.value.mode))
  handle('site-library',action=>{
    if(approved&&!selfCheck){
      if(action==='sync')return siteLibrary.sync()
      if(action==='clear'){const state=siteLibrary.clear();if(state.state==='cleared')referenceSync.cleared();return state}
    }
    return siteLibrary.describe()
  })
  handle('update-state',()=>updates.read())
  handle('update-seen',key=>updates.seen(key))
  handle('update-check',()=>updates.check())
  handle('update-policy',allow=>approved?updates.policy(allow):updates.read())
  handle('update-source',channel=>approved?updates.setRoute(channel):updates.read())
  handle('update-pause',()=>approved&&updates.pauseDownload())
  handle('update-scan',()=>approved?updates.scan():updates.read())
  handle('update-repair',()=>approved&&updates.repair(prefs.value.ui==='zh'))
  handle('update-install',(channel,tag)=>approved&&typeof tag==='string'?updates.install(prefs.value.ui==='zh',channel,tag):false)
  handle('settings-ready',()=>{
    if(cashBook)updates.shown()
    if(selfCheck){
      // Stay alive past the worker's trial interval. Missing panels are a failure.
      setTimeout(()=>app.exit(cashBook?0:21),4000)
      return
    }
    if(!suite.read().first&&updates.read().state==='idle')void updates.check()
  })
  handle('settings',state)
  handle('support',id=>approved?support.save(win,prefs.value.ui,state().display,id):'cancel')
  handle('diagnostic-preview',(which,device)=>approved?support.preview(win,prefs.value.ui,state().display,which,device):null)
  const profile=require('./device-profile.cjs')
  let pcRequest
  handle('diagnostic-device',async target=>{
    if(!approved)return null
    if(target==='pc'){
      pcRequest??=profile.desktop(app.getAppMetrics()).finally(()=>{pcRequest=null})
      return pcRequest
    }
    if(target!==0&&target!==1)return null
    const info=await instruments?.deviceInfo?.(target)
    return info&&profile.phone(target,info)
  })
  handle('diagnostic-cancel-device',()=>instruments?.cancelDevice?.())
  handle('diagnostic-issue',(id,consent)=>approved?support.issue(id,consent):false)
  handle('diagnostic-discard',()=>support.discard())
  handle('ui-error',kind=>{if(['script','resource','rejection'].includes(kind))support.mark('ui-error',kind)})
  handle('decline',()=>app.quit())
  handle('acknowledge',answer=>{
    if(selfCheck)return false
    if(approved)return true
    if(!suite.confirm(answer))return false
    approved=true
    // Start only the explicitly remembered LAN slots. Do not show a QR or a
    // display window, and never run during an offline installation check.
    try{
     if(!quitting&&latitude.panelModule(app.isPackaged).hasSavedReceivers?.())void display('',false,true)
    }catch{support.mark('panel-start-error')}
    voiceDesk.start()
    referenceSync.start()
    if(updates.read().state==='idle')void updates.check()
    refresh()
    if(cache.saved)connect('')
    if(process.argv.includes('--open-dual'))display('dual')
    return true
  })
  const lan=require('./lan-assistant.cjs').assistant({app,shell,dialog:require('electron').dialog,win})
  handle('lan-assistant',action=>approved&&!selfCheck?lan(action,prefs.value.ui==='zh'):'disabled')
  handle('source',id=>{
    if(typeof id!=='string'||!Object.hasOwn(latitude.links,id))return false
    const target=latitude.links[id]
    if(!target||!target.startsWith('https://'))return false
    return shell.openExternal(target).then(()=>true,()=>false)
  })
  handle('companion-update',()=>approved&&!selfCheck?androidUpdate.take(instruments?.read()?.androidCode):null)
  handle('companion-download',async (action,ip)=>{
    if(!approved)return {error:'closed'}
    if(action==='stop'){downloads?.stop();return true}
    if(action!=='open'||(ip!==undefined&&typeof ip!=='string'))return {error:'network'}
    try{
      downloads??=latitude.panelModule(app.isPackaged).download(bundleRoot)
      return await downloads.open(ip)
    }catch{return {error:'missing'}}
  })
  handle('flight-reports',(action,value)=>{
   if(!approved||selfCheck)return {ok:false}
   if(action==='route'){
    const active=phase==='connected'&&!!routeLocation&&Date.now()-routeLocation.at<5000
    return {ok:true,contract:active?flight.tracked():null,location:active?routeLocation:null}
   }
   if(!flightReports)return {ok:false}
   if(action==='sendPhone')return instruments?.reportPhone?.(value)??{ok:false,reason:'offline'}
   if(action==='export'){
    const {dialog,shell}=require('electron')
    return require('./flight-reports-store.cjs').writeExport({app,win,dialog,shell},value)
   }
   return flightReports.run(action,value)
  })
  handle('account-history',()=>approved&&cashBook?cashBook.history(true):{state:'unavailable',sessions:[]})
  handle('clear-account-history',()=>approved&&cashBook?.clear()===true)
  handle('panel-status',()=>approved?{...(instruments?.read()||{right:false,phone:false,paired:false,live:false,link:'off'}),arrival:arrivalWatch.status?.()}:null)
  handle('open-panels',async mode=>{
    if(!approved||typeof mode!=='string')return false
    const ok=await display(mode)
    support.mark(ok?'panel-launched':'panel-unavailable',ok?mode:'')
    return ok
  })
  handle('show-logs',()=>{
    if(!approved)return false
    const folder=path.join(app.getPath('appData'),'Star Latitude Instruments')
    if(!require('node:fs').existsSync(folder))return false
    return shell.openPath(folder).then(msg=>!msg,()=>false)
  })
  screen.on('display-metrics-changed',()=>{if(!quitting)refresh()})
  handle('licenses',() => require('node:fs/promises').readFile(path.join(__dirname,'settings','LICENSES.txt'),'utf8'))
  handle('preview-sound',style => {
    if(style!==undefined&&!require('./alert-clips.cjs').titleKeys.includes(style))return false
    if(alarmSettings.audioEnabled===false||!prefs.value.sound||!alertBank.adjust(style||prefs.value.titleStyle,prefs.value.volume))return false
    overlay.previewSound(style);return true
  })
  handle('alert-clips',()=>alertBank.list())
  function updateAlertClip(key,field,value){
    if(!approved)return false
    const next=alertBank.change(key,field,value)
    if(next){
     if(require('./alert-clips.cjs').titleKeys.includes(key))overlay.setTitleMix(alertBank.titleMix())
     activeRoutes=cueRoutes()
     if(field==='presentation'&&!value?.subtitles&&captionKey!=='fleet'){shipCaption?.close();captionKey=''}
     if((key==='missile'||key==='qtDisconnect'||key==='eject')&&(field==='clip'||field==='voice'||value===0))flightWarnings.release()
     if(key==='ejectVoice'&&(value===0||field==='clip'))flightWarnings.cancelVoice()
     if(lastBoarding?.key===key&&(value===0||field==='clip'))clearBoarding()
    }
    return next
  }
  handle('alert-clip',updateAlertClip)
  handle('try-alert',(key,variant)=>{
   if(!approved||quitting||alarmSettings.audioEnabled===false||(key!=='evacMix'&&!alertPolicy.order.includes(key)))return false
   const output=alarmSettings.alerts[key]==='phone'?'phone':'computer'
   if(key==='atcCall'){
    const size=['short','double','triple'].includes(variant)?variant:alertPolicy.chimeSize(instruments?.announcementHull?.())
    const sent=soundEvent({key,output,variant:size==='unknown'?'short':size})
    return sent?size:false
   }
   const pick=typeof variant==='string'?variant:''
   const demoShips={liner:'ORIG_890Jump',carrack:'ANVL_Carrack',galaxy:'RSI_Galaxy',combat:'AEGS_Gladius',civil:'ORIG_600i',rsi:'RSI_Polaris',drake:'DRAK_Ironclad',heavy:'AEGS_Reclaimer',hauler:'MISC_Hull_C',aegis:'AEGS_Idris_P'}
   const preview={className:Object.hasOwn(demoShips,pick)?demoShips[pick]:demoShips.combat}
   if(key==='evacMix'){
    if(flightWarnings.snapshot()||!alarmSettings.alertVolume)return false
    return alertBank.evacPreview(preview,alarmSettings.alertVolume)
   }
   return soundEvent({key,output,preview,variant:pick==='civil'?'civil':'combat'})
  })
  handle('adjust-volume',volume => {
    if (Number.isInteger(volume) && volume >= 0 && volume <= 100) applySound(volume)
  })
  function changePreference(key,value){
    if(key==='quantumZoom' && prefs.value.titleStyle!=='original')return false
    const saved=suite.change(key,value)
    if(saved&&['language','ui'].includes(key))void voiceDesk?.setInterface(prefs.value.ui).catch(()=>support.mark('voice-language'))
    if (!saved){error = 'settings';support.mark('save-error')}
    else if (error === 'settings') error = ''
    if((key==='theme'||key==='glassTone')&&win&&!win.isDestroyed()){
      const palette=windowPalette()
      win.setBackgroundColor(palette.color)
      if(process.platform==='win32')win.setTitleBarOverlay?.(require('./chrome-watch.cjs').overlay(palette))
    }
    // Gain-only changes keep in-flight lines, captions and output routing alive.
    if(saved&&key==='speechVolume'){
      alarmSettings=suite.read()
      shipRadio?.sync()
    }
    if(key==='alerts'||key==='alertVolume'||key==='audioEnabled'){
      const previous=alarmSettings
      alarmSettings=suite.read()
      shipRadio?.sync()
      quantumMusic?.sync()
      activeRoutes=cueRoutes()
      if(alarmSettings.audioEnabled===false){
        clearBoarding()
        flightWarnings.pauseAudio()
        desktopClip=null
        instruments?.alertPhone?.(null)
        win.webContents.send('flight-alert',null)
      }
      if(!alarmSettings.alertVolume||previous?.alerts?.ejectVoice!==alarmSettings.alerts.ejectVoice)flightWarnings.cancelVoice()
      if(lastBoarding&&(!alarmSettings.alertVolume||lastBoarding.to!==alarmSettings.alerts[lastBoarding.key]))clearBoarding()
      if(!alarmSettings.alertVolume||previous?.alerts?.eject!==alarmSettings.alerts.eject||previous?.alerts?.missile!==alarmSettings.alerts.missile||previous?.alerts?.qtDisconnect!==alarmSettings.alerts.qtDisconnect)flightWarnings.release()
      if(!alarmSettings.alertVolume||!Object.values(alarmSettings.alerts).includes('computer'))win.webContents.send('flight-alert',null)
    }
    if(!alarmSettings.alertVolume&&flightWarnings.snapshot())flightWarnings.clear()
    if (key === 'sound' || key === 'volume' || key === 'audioEnabled') applySound()
    if(key==='easonEnabled'&&(saved||value===false)){
     if(voiceDesk?.power?.(value)===false){error='settings';support.mark('save-error')}
    }
    if(saved&&['displayTune','lowMemory','idleStats','idleStatsLayout','idleStatsPreset','idleStatsFields','nyxBriefing','phoneBriefings','arrivalMuted','arrivalAuto','systemAuto'].includes(key))instruments?.refreshDisplay?.()
    if(saved&&['briefingOutput','captainOutput','pilotOutput','audioEnabled','briefingVoice','tourVoice','alerts','alertVolume','speechVolume'].includes(key))instruments?.refreshAudio?.()
    if (appearanceKeys.includes(key)||['layout','automatic','titleSide','language','ui','entranceChoice'].includes(key)) applyAppearance()
    if(key==='titlesEnabled'&&!suite.titlesEnabled()){queued=null;zoom?.cancel();overlay.hide()}
    if (['titleStyle','quantumZoom'].includes(key) && !QuantumZoom.enabled(prefs.value)) zoom?.cancel()
    if (key === 'cooldownSeconds' && detector) detector.cooldownSeconds = prefs.value.cooldownSeconds
    refresh()
    return saved
  }
  handle('preference',(key,value)=>changePreference(key,value))
  handle('connect',connect)
  handle('disconnect',() => disconnect())
  handle('forget',() => {
    cache.forget()
    disconnect(cache.warning ? 'forget' : '')
  })
  win.loadFile(path.join(__dirname,'settings','index.html'))
  refresh()
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance',show)
  app.on('activate',show)
  app.on('before-quit',() => {
    shipRadio?.close()
    quantumMusic?.close()
    shipCaption?.destroy();shipCaption=null
    voiceDesk?.close()
    deckDesk?.close()
    replayDesk?.close()
    referenceSync?.close();clocks?.close()
    flightReports?.close()
    cashBook?.close()
    downloads?.stop();quitting = true
    disconnect()
    overlay?.destroy()
    tray?.destroy()
  })
  app.whenReady().then(() => {
    app.setAppUserModelId('StarLatitude.Console')
    if(!selfCheck)fuelData=require('./flight-report-fuel.cjs').create({dir:app.getPath('userData')})
    if(!selfCheck)try{flightReports=require('./flight-reports-store.cjs').store({tankFor:fuelData.lookup,dir:app.getPath('userData'),os:safeStorage,packaged:app.isPackaged,before:(who,t)=>cashBook?.before?.(who,t)})}catch{support.mark('history-unavailable')}
    try{cashBook=latitude.panelModule(app.isPackaged).account()}catch{support.mark('history-unavailable')}
    create()
  })
}
