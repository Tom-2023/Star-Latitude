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
const flightWarnings=alertPolicy.driver(soundEvent)
let alarmSettings,alertBank,activeRoutes,desktopClip
function soundEvent(packet){
 if(!packet||packet.live!=='stop'&&(!alarmSettings?.alertVolume||quitting||!approved))return false
 const volume=packet.live==='stop'?0:alertBank.adjust(packet.key,alarmSettings.alertVolume)
 if(packet.live!=='stop'&&volume<=0)return false
 const pcm=volume>0&&alertBank.clip(packet.key)
 const cue={key:packet.key,volume,variant:packet.variant,...(pcm?{pcm}:{}),...(packet.step!=null?{step:packet.step}:{}),...(packet.live?{live:packet.live,id:packet.id}:{})}
 if(packet.output==='phone')return !!instruments?.alertPhone?.(cue)
 if(packet.output!=='computer'||!win||win.isDestroyed()||win.webContents.isDestroyed())return false
 if(pcm&&cue.live==='keep'){
  if(desktopClip?.id===cue.id&&desktopClip.pcm===pcm)cue.pcm=true
  else desktopClip={id:cue.id,pcm}
 }else desktopClip=null
 win.webContents.send('flight-alert',cue)
 return true
}
function watchWarnings(raw){
 if(!alarmSettings?.alertVolume)return
 try{flightWarnings.tick(raw,activeRoutes)}
 catch{flightWarnings.clear();support.mark('warning-unavailable')}
}
const product = 'Star Latitude'
const support=require('./support.cjs').session()
const places=require('./site-rules.cjs')
let trace=()=>{},queued=null
support.mark('startup')
const latitude=require('./latitude.cjs')
const { screen,shell }=require('electron')
let suite,approved=false,downloads,siteLibrary,clocks
const flight=require('./flight-session.cjs').flightSession()
let instruments,opening,cashBook,lastTravel=-Infinity
function openConnection(){
 show()
 win.webContents.send('show-connect')
}
async function display(mode){
 const args=latitude.panelArgs(mode)
 if(!args)return false
 if(mode==='configure'){openConnection();return true}
 try{
  if(!instruments){
   if(mode.startsWith('stop')&&!opening)return true
   if(!opening){
    const mod=latitude.panelModule(app.isPackaged)
    opening=mod.start({args,cashBook,pinView:(unit,key)=>{
     if(!approved||!['phone','desktop'].includes(unit)||!suite?.change(unit==='desktop'?'desktopPage':'phonePage',key))return false
     refresh()
     return true
    },siteCatalog:stamp=>siteLibrary?.snapshot(stamp),attach:flight.attach,configure:openConnection,gameFront:()=>!!require('./game-window.cjs').gameRect(),clipPanel:w=>require('./game-window.cjs').clipPanel(w),coverPanel:w=>require('./game-window.cjs').coverPanel(w)})
    try{instruments=await opening}finally{opening=null}
    return !!instruments
   }
   instruments=await opening
  }
  instruments.handle(args)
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
const icon = path.join(__dirname,'settings','app.ico')
let win, tray, overlay, prefs, cache, quitting = false
let unsubscribe, stopKey, detector, zoom, lastPlace, generation = 0
let phase = 'idle', error = '', trayLabel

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
  if(theme==='glass')return (glassTone==='graphite'||glassTone==='planet'||(glassTone==='auto'&&(new Date().getHours()<7||new Date().getHours()>=19)))?{color:'#242526',symbolColor:'#f4f4f4',height:44}:{color:'#e2f0f2',symbolColor:'#203949',height:44}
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
      { label:zh?'重播当前地点（返回游戏后显示）':'Replay location when back in game',enabled:phase==='connected',click:()=>repeat('tray') },
      { label:zh ? '退出' : 'Quit', click:() => app.quit() },
    ]))
  }
  win.webContents.send('state', state())
}

function clearFlight() {
  cashBook?.reset()
  flightWarnings.clear()
  queued=null
  stopKey?.()
  stopKey = lastPlace = detector = zoom = null
  overlay?.hide()
}

function disconnect(reason = '') {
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
    instrumentFrame:(raw,transport)=>{cashBook?.observe(raw,Date.now());flight.publish(raw,transport);watchWarnings(raw)},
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
      const now = performance.now()
      if(sample.game!=='GAME_STATE_IN_GAME'||sample.availability==='NO_ACTOR')lastTravel=-Infinity
      else if(sample.quantum==='QUANTUM_TRAVEL_STATE_TRAVELING')lastTravel=now
      overlay.setContext(sample)
      const ordinary=group(sample,detector.next(sample,now,!prefs.value.quantumZoom||prefs.value.titleStyle==='engineering'),now)
      const place=near.read(sample,ordinary,now)
      const playable=near.replay(detector.replayPlace(sample.hierarchy),sample.hierarchy,now)
      if(sample.game!=='GAME_STATE_IN_GAME'||sample.availability==='NO_ACTOR'||sample.game_events?.some(k=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(k))){lastPlace=null;queued=null}
      else if(place||playable)lastPlace=place||playable
      // Keep location, replay context and the independent panel feed current
      // even while overlays, zoom, automatic sounds and global replay are off.
      if(!suite.titlesEnabled()){queued=null;return}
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
  activeRoutes=alertBank.active(alarmSettings.alerts)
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
    titleBarOverlay:windowPalette(),
    webPreferences:{ preload:path.join(__dirname,'release-preload.cjs'), sandbox:true,
      nodeIntegration:false, contextIsolation:true, devTools:false, partition:'settings' },
  })
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}))
  win.webContents.on('will-navigate', e => e.preventDefault())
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
  overlay = createOverlay(trace,key=>{
    if(performance.now()-lastTravel<50000&&suite.titlesEnabled()){
      lastTravel=-Infinity
      instruments?.brief?.(key)
    }
  })
  const appearanceKeys = [...require('./title-motion.js').keys,'mode','motionB','motionC','titleTiming','titleStyle','titleWidth','detailScale','titleX','titleY']
  function applyAppearance() {
    overlay.setAppearance({...Object.fromEntries(appearanceKeys.map(key=>[key,prefs.value[key]])),titleSide:suite.read().titleSide,customPlacement:suite.read().custom.includes(prefs.value.titleStyle)})
  }
  applyAppearance()
  function applySound(volume = prefs.value.volume) {
    overlay.setVolume(prefs.value.sound ? volume / 100 : 0)
  }
  overlay.setTitleMix(alertBank.titleMix())
  applySound()
  function handle(channel, fn) {
    ipcMain.handle(channel, (event,...args) => {
      if (event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return
      return fn(...args)
    })
  }
  win.webContents.on('render-process-gone',(_,d)=>support.mark('render-crash',d.reason))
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
  handle('clock-library',action=>approved&&!selfCheck&&action==='sync'?clocks.sync():clocks.describe())
  const preview=require('./title-preview.cjs').createPreview(()=>siteLibrary.snapshot())
  handle('title-preview',which=>preview(which,prefs.value.mode))
  handle('site-library',action=>{
    if(approved&&!selfCheck){
      if(action==='sync')return siteLibrary.sync()
      if(action==='clear')return siteLibrary.clear()
    }
    return siteLibrary.describe()
  })
  handle('update-state',()=>updates.read())
  handle('update-seen',key=>updates.seen(key))
  handle('update-check',()=>updates.check())
  handle('update-policy',allow=>approved?updates.policy(allow):updates.read())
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
    clocks.start()
    if(updates.read().state==='idle')void updates.check()
    refresh()
    if(cache.saved)connect('')
    if(process.argv.includes('--open-dual'))display('dual')
    return true
  })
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
  handle('account-history',()=>approved&&cashBook?cashBook.history(true):{state:'unavailable',sessions:[]})
  handle('clear-account-history',()=>approved&&cashBook?.clear()===true)
  handle('panel-status',()=>approved?(instruments?.read()||{right:false,phone:false,paired:false,live:false,link:'off'}):null)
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
    if(!prefs.value.sound||!alertBank.adjust(style||prefs.value.titleStyle,prefs.value.volume))return false
    overlay.previewSound(style);return true
  })
  handle('alert-clips',()=>alertBank.list())
  handle('alert-clip',(key,field,value)=>{
    if(!approved)return false
    const next=alertBank.change(key,field,value)
    if(next){
     if(require('./alert-clips.cjs').titleKeys.includes(key))overlay.setTitleMix(alertBank.titleMix())
     activeRoutes=alertBank.active(alarmSettings.alerts)
     if((key==='missile'||key==='qtDisconnect')&&(field==='clip'||value===0))flightWarnings.release()
    }
    return next
  })
  handle('try-alert',(key,variant)=>{
   if(!approved||!alertPolicy.order.includes(key))return false
   const output=alarmSettings.alerts[key]==='phone'?'phone':'computer'
   if(key==='atcCall'){
    const size=['short','double','triple'].includes(variant)?variant:alertPolicy.chimeSize(instruments?.announcementHull?.())
    const sent=soundEvent({key,output,variant:size==='unknown'?'short':size})
    return sent?size:false
   }
   return soundEvent({key,output,variant:variant==='civil'?'civil':'combat'})
  })
  handle('adjust-volume',volume => {
    if (Number.isInteger(volume) && volume >= 0 && volume <= 100) applySound(volume)
  })
  handle('preference',(key,value) => {
    if (!suite.change(key,value)){error = 'settings';support.mark('save-error')}
    else if (error === 'settings') error = ''
    if((key==='theme'||key==='glassTone')&&win&&!win.isDestroyed()){
      const palette=windowPalette()
      win.setBackgroundColor(palette.color)
      if(process.platform==='win32')win.setTitleBarOverlay?.(palette)
    }
    if(key==='alerts'||key==='alertVolume'){
      const previous=alarmSettings
      alarmSettings=suite.read()
      activeRoutes=alertBank.active(alarmSettings.alerts)
      if(!alarmSettings.alertVolume||previous?.alerts?.missile!==alarmSettings.alerts.missile||previous?.alerts?.qtDisconnect!==alarmSettings.alerts.qtDisconnect)flightWarnings.release()
      if(!alarmSettings.alertVolume||!Object.values(alarmSettings.alerts).includes('computer'))win.webContents.send('flight-alert',null)
    }
    if (key === 'sound' || key === 'volume') applySound()
    if (appearanceKeys.includes(key)||['layout','automatic','titleSide','language','ui','entranceChoice'].includes(key)) applyAppearance()
    if(key==='titlesEnabled'&&!suite.titlesEnabled()){queued=null;zoom?.cancel();overlay.hide()}
    if (key === 'quantumZoom' && !prefs.value.quantumZoom) zoom?.cancel()
    if (key === 'cooldownSeconds' && detector) detector.cooldownSeconds = prefs.value.cooldownSeconds
    refresh()
  })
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
    clocks?.close()
    cashBook?.close()
    downloads?.stop();quitting = true
    disconnect()
    overlay?.destroy()
    tray?.destroy()
  })
  app.whenReady().then(() => {
    app.setAppUserModelId('StarLatitude.Console')
    try{cashBook=latitude.panelModule(app.isPackaged).account()}catch{support.mark('history-unavailable')}
    create()
  })
}
