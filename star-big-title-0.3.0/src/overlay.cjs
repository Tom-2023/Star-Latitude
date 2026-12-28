const path = require('node:path')
const { BrowserWindow, screen, ipcMain } = require('electron')
const { gameRect } = require('./game-window.cjs')
const { titleText } = require('./titles.cjs')
const { locationContext } = require('./location-context.cjs')
const { RAMP_MS, FADE_MS } = require('./quantum-zoom.cjs')
const {schedule}=require('./title-motion.js')
const idleSize = { width:64, height:64 }

function createOverlay(mark=()=>{},afterArrival=()=>{}) {
  const {traceId,label}=require('./site-rules.cjs')
  const {missionCards,profile,arrivalFilm,destinationFilm}=require('./mission-cards.cjs')
  let shown='',shownAt=0,currentId='other'
  let wasBlocked=false, desk,shownLocally=true
  function outputVisible(){
    const local=desk?.local?.()!==false
    if(local!==shownLocally&&!window.isDestroyed()){window.setOpacity?.(local?1:0);shownLocally=local}
  }
  const window = new BrowserWindow({
    show:false, ...idleSize, transparent:true, frame:false, backgroundColor:'#00000000',
    focusable:false, skipTaskbar:true, hasShadow:false, resizable:false, movable:false,
    fullscreenable:false, minimizable:false, maximizable:false,
    webPreferences: { preload:path.join(__dirname,'overlay-preload.cjs'), partition:'overlay',
      contextIsolation:true, sandbox:true, nodeIntegration:false, backgroundThrottling:false,
      autoplayPolicy:'no-user-gesture-required' },
  })
  window.webContents.on('render-process-gone',()=>mark('title-failed','renderer'))
  window.webContents.on('did-fail-load',()=>mark('title-failed','load'))
  window.setIgnoreMouseEvents(true)
  window.setAlwaysOnTop(true, 'screen-saver')
  window.webContents.setWindowOpenHandler(() => ({ action:'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())
  // Windows fades in a newly shown native window. Keep it mapped and switch
  // only the text, with a tiny empty surface between titles.
  const loaded = window.loadFile(path.join(__dirname, 'overlay.html')).then(() => {
    if (!window.isDestroyed()) window.showInactive()
  })
  let id = 0, checking, timeout, live = false, replaying = false, zooming = false, contextFrame = null, duration = 3000

  function hide(finishSound = false) {
    if (!live && !timeout && !pending) return
    const done=finishSound&&live&&!replaying&&!pending&&brief
    brief=null
    ++id
    clearInterval(checking);checking=null
    clearTimeout(timeout)
    live = false
    replaying = false
    zooming = false
    timeout = pending = null
    if (!window.isDestroyed()) {
      desk?.publish('clear-title',finishSound)
      window.webContents.send('clear-title',finishSound)
      window.setBounds({ ...window.getBounds(), ...idleSize })
    }
    if(done)afterArrival(done)
  }

  function follow() {
    const bounds = gameRect()
    if (!bounds) {
      hide()
      return false
    }
    outputVisible()
    const target = screen.screenToDipRect(null, bounds)
    const last = window.getBounds()
    if (Object.keys(target).some(k => last[k] !== target[k])) window.setBounds(target)
    return true
  }

  let pending,brief=null
  function ready(event, token, more) {
    if (window.isDestroyed() || event.sender !== window.webContents || pending !== token) return
    mark('title-ready',currentId)
    pending = more ? token : null
    if (live && !follow()) return
    if (live && !zooming && !checking) checking = setInterval(follow, 100)
    clearTimeout(timeout)
    timeout = setTimeout(() => hide(true), more?duration*2+2000:duration)
  }
  ipcMain.on('title-ready', ready)

  function show(place, mode, previewBounds, zoomMs, exit) {
    hide()
    if (mode === 'off') return false
    live = !previewBounds
    if (previewBounds) window.setBounds(previewBounds)
    else if (!follow()) {
      if(!wasBlocked)mark('title-no-focus',traceId(place))
      wasBlocked=true
      return false
    }
    wasBlocked=false
    currentId=traceId(place)
    mark('title-request',currentId)
    const snapshot=contextFrame||{}
    const parts = require('./gate-arrival.cjs').gateCards(exit,snapshot,mode)
    const token = ++id
    pending = token
    if (zoomMs !== undefined) {
      zooming = true
      checking = setInterval(follow, 100)
      // A frozen game can outlast the ramp. The stream watchdog clears
      // the overlay on disconnect, and ready() starts the hold timer.
    }
    loaded.then(() => {
      if (token === id && !window.isDestroyed()) {
        const header=titleText(place,mode)
        const lastBody=shown===profile(place,snapshot)?.body.en&&Date.now()-shownAt<15000
        const mission=exit?null:missionCards(place,snapshot,mode,header,Date.now(),lastBody)
        brief=replaying?null:(destinationFilm||arrivalFilm)(place,snapshot,exit)
        shown=label(place);shownAt=Date.now()
        const message={ ...header, ...locationContext(place,snapshot), ...mission, ...parts, id:token,
          zoomMs, zoomDurationMs:RAMP_MS, zoomFadeMs:FADE_MS }
        outputVisible()
        window.webContents.send('title',message)
        desk?.publish('title',message)
      }
    })
    return true
  }

  function destroy() {
    hide()
    ipcMain.removeListener('title-ready', ready)
    if (!window.isDestroyed()) window.destroy()
  }
  function send(channel, value) {
    loaded.then(() => {
      if (!window.isDestroyed()) window.webContents.send(channel,value)
    })
  }
  return { show, hide, destroy,
    attachDesk(value) { desk=value },
    setContext(frame) { contextFrame = frame },
    startZoom(place, mode, ms) { return !replaying && show(place,mode,null,ms) },
    syncZoom(ms) {
      if (zooming && pending) {window.webContents.send('zoom-time',pending,ms);desk?.publish('zoom-time',[pending,ms])}
      return zooming
    },
    replay(place, mode) { replaying = show(place, mode);return replaying },
    hideAutomatic() { if (!replaying) hide() },
    setAppearance: appearance => {desk?.publish('appearance',appearance);duration=schedule(appearance).total*1000;send('appearance',appearance)},
    setVolume: volume => send('sound-volume',volume),
    setTitleMix: mix => send('title-mix',mix),
    previewSound: style => send('preview-sound',style),
  }
}
module.exports = { createOverlay }
