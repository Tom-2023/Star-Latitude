const { app, BrowserWindow, Menu, Tray, ipcMain, safeStorage } = require('electron')
const path = require('node:path')
const { preferences } = require('./preferences.cjs')
const { subscribe, validPassphrase } = require('./stream.cjs')
const { PassphraseCache } = require('./passphrase.cjs')
const { ArrivalDetector } = require('./titles.cjs')
const { QuantumZoom } = require('./quantum-zoom.cjs')
const { createOverlay } = require('./overlay.cjs')
const { watchReplayKey } = require('./replay-key.cjs')

const product = 'Star Latitude'
const support=require('./support.cjs').session()
const places=require('./site-rules.cjs')
let trace=()=>{},queued=null
support.mark('startup')
const latitude=require('./latitude.cjs')
const { screen,shell }=require('electron')
let suite,approved=false,downloads
const flight=require('./flight-session.cjs').flightSession()
let instruments,opening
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
    opening=mod.start({args,attach:flight.attach,configure:openConnection})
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
if (!app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', path.join(app.getPath('appData'),product))
}
const icon = path.join(__dirname,'settings','app.ico')
let win, tray, overlay, prefs, cache, quitting = false
let unsubscribe, stopKey, detector, zoom, lastPlace, generation = 0
let phase = 'idle', error = '', trayLabel

function show() {
  if (!win || win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

function state() {
  const d=screen.getPrimaryDisplay(), size=d.size
  return { ...prefs.value,...suite.read(),accepted:approved,display:{w:size.width,h:size.height,dpr:d.scaleFactor}, phase, error, saved:cache.saved, version:app.getVersion() }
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
  if (trayLabel !== label) {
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
  if (prefs.value.mode==='off'){trace('title-skipped','disabled');return}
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
    instrumentFrame:flight.publish,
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
      overlay.setContext(sample)
      const ordinary=group(sample,detector.next(sample,now),now)
      const place=near.read(sample,ordinary,now)
      const playable=near.replay(detector.replayPlace(sample.hierarchy),sample.hierarchy,now)
      if(sample.game!=='GAME_STATE_IN_GAME'||sample.availability==='NO_ACTOR'||sample.game_events?.some(k=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(k))){lastPlace=null;queued=null}
      else if(place||playable)lastPlace=place||playable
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
  prefs = preferences(dir, app.getPreferredSystemLanguages()[0] || app.getLocale())
  suite=latitude.settings(dir, app.getPreferredSystemLanguages()[0] || app.getLocale(),prefs)
  cache = new PassphraseCache(dir, safeStorage)
  Menu.setApplicationMenu(null)
  const area=screen.getPrimaryDisplay().workAreaSize
  win = new BrowserWindow({
    width:Math.min(1300,area.width),height:Math.min(830,area.height),minWidth:Math.min(860,area.width),minHeight:Math.min(575,area.height),show:false,icon,
    title:product, backgroundColor:'#09151f', titleBarStyle:'hidden',
    titleBarOverlay:{ color:'#09151f', symbolColor:'#dce4ed', height:44 },
    webPreferences:{ preload:path.join(__dirname,'release-preload.cjs'), sandbox:true,
      nodeIntegration:false, contextIsolation:true, devTools:false, partition:'settings' },
  })
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}))
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.once('ready-to-show',show)
  win.on('close', event => {
    if (!quitting) {
      event.preventDefault()
      downloads?.stop();win.hide()
    }
  })
  tray = new Tray(icon)
  tray.on('click',show)
  tray.on('double-click',show)
  trace=require('./arrival-journal.cjs').journal(path.join(app.getPath('appData'),'Star Latitude Instruments'),support)
  overlay = createOverlay(trace)
  const appearanceKeys = [...require('./title-motion.js').keys,'mode','titleTiming','titleStyle','titleWidth','detailScale','titleX','titleY']
  function applyAppearance() {
    overlay.setAppearance({...Object.fromEntries(appearanceKeys.map(key=>[key,prefs.value[key]])),customPlacement:suite.read().custom.includes(prefs.value.titleStyle)})
  }
  applyAppearance()
  function applySound(volume = prefs.value.volume) {
    overlay.setVolume(prefs.value.sound ? volume / 100 : 0)
  }
  applySound()
  function handle(channel, fn) {
    ipcMain.handle(channel, (event,...args) => {
      if (event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return
      return fn(...args)
    })
  }
  win.webContents.on('render-process-gone',(_,d)=>support.mark('render-crash',d.reason))
  app.on('child-process-gone',(_,d)=>support.mark('process-error',d.reason))
  handle('settings',state)
  handle('support',()=>approved?support.save(win,prefs.value.ui,state().display):'cancel')
  handle('ui-error',kind=>{if(['script','resource','rejection'].includes(kind))support.mark('ui-error',kind)})
  handle('decline',()=>app.quit())
  handle('acknowledge',answer=>{
    if(approved)return true
    if(!suite.confirm(answer))return false
    approved=true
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
  handle('companion-download',async (action,ip)=>{
    if(!approved)return {error:'closed'}
    if(action==='stop'){downloads?.stop();return true}
    if(action!=='open'||(ip!==undefined&&typeof ip!=='string'))return {error:'network'}
    try{
      const root=app.isPackaged?path.dirname(process.execPath):path.resolve(__dirname,'../..')
      downloads??=latitude.panelModule(app.isPackaged).download(root)
      return await downloads.open(ip)
    }catch{return {error:'missing'}}
  })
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
  handle('preview-sound',() => overlay.previewSound())
  handle('adjust-volume',volume => {
    if (Number.isInteger(volume) && volume >= 0 && volume <= 100) applySound(volume)
  })
  handle('preference',(key,value) => {
    if (!suite.change(key,value)){error = 'settings';support.mark('save-error')}
    else if (error === 'settings') error = ''
    if (key === 'sound' || key === 'volume') applySound()
    if (appearanceKeys.includes(key)||['layout','automatic','language','ui'].includes(key)) applyAppearance()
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
    downloads?.stop();quitting = true
    disconnect()
    overlay?.destroy()
    tray?.destroy()
  })
  app.whenReady().then(() => {
    app.setAppUserModelId('StarLatitude.Console')
    create()
  })
}