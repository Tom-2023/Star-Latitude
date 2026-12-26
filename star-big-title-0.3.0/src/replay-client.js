'use strict'
// This file is loaded only inside the isolated playback document. It does not install
// mobile.js, a native preload, a telemetry client, a control socket or a game operator.
;(()=>{
 const $=s=>document.querySelector(s)
 const track=location.pathname.endsWith('phone.html')?'phone':'desktop'
 const mobile=!!$('#phone-dashboard')
 window.latitudeUnit=track
 if(mobile)window.mobileMode={demo:false}
 // Replays hold state only. A new live install can enable all sound by
 // default, but the read-only viewer has no media host or live preferences.
 const quietAudio={audioEnabled:false,briefingVoice:false,tourVoice:false,phoneSound:false,pilotTour:false,captainTour:false}
 window.latitudePrefs={...quietAudio,phonePage:'auto',desktopPage:'auto',boot:0,language:'zh',greeting:{mode:'off'}}
 const channels={control:[],telemetry:[],status:[],hardware:[],prefs:[]}
 const listen=k=>fn=>{channels[k].push(fn);return()=>{const at=channels[k].indexOf(fn);if(at!==-1)channels[k].splice(at,1)}}
 const emit=(k,data)=>channels[k].forEach(fn=>fn(data))
 const unavailable=async()=>null
 window.monitor=Object.freeze({
  onControl:listen('control'),onTelemetry:listen('telemetry'),onTelemetryStatus:listen('status'),onHardware:listen('hardware'),
  reveal(){},report(){},press:async()=>'UNAVAILABLE',pinView:async()=>false,mineLog:async()=>({error:'offline'}),siteCatalog:unavailable,
  openMapSource:unavailable,miningData:unavailable,walletHistory:async()=>({state:'offline',sessions:[]})
 })
 window.displaySettings=Object.freeze({listen:listen('prefs')})
 let frame=0,connected=false,profile='',latest,desired={},lastUI='',pending=0,seq=0,paused=false,origin=0,frozen=0
 const now=performance.now.bind(performance),realNow=Date.now.bind(Date)
 // Freeze stale-data clocks on pause. A paused seek must not be mistaken for a game disconnect.
 let warmup=0
 const tick=()=>(paused?frozen:now()-origin)-warmup
 try{Object.defineProperty(performance,'now',{value:tick})}catch{}
 const zero=realNow()-now()
 Date.now=()=>Math.floor(zero+tick())
 const raf=requestAnimationFrame.bind(window)
 const animated=new Set()
 function pause(on){
  if(on===paused)return
  if(on){
   frozen=tick()
   for(const a of document.getAnimations())if(a.playState==='running'){a.pause();animated.add(a)}
  }else{
   origin=now()-frozen
   for(const a of animated)if(a.playState==='paused')a.play()
   animated.clear()
  }
  paused=on
 }
 function preferences(d){
  const p={language:d.lang||'zh',theme:d.skin||'orbit',glassTone:d.tone||'mist',pixelShift:false,
   phonePage:d.pin||'auto',desktopPage:d.pin||'auto',instruments:d.edition||'plus',
   boot:d.boot??-1,greeting:{mode:'off'},...quietAudio}
  const signature=JSON.stringify(p)+'/'+!!d.quiet
  if(profile===signature)return
  profile=signature
  window.latitudePrefs=p;emit('prefs',p)
  emit('control',{visible:true,steady:!!d.quiet,displayPrefs:p})
 }
 const visible=n=>n&&!n.hidden
 const click=n=>{if(n&&!n.disabled&&!n.matches('[data-key],[data-circuit]'))n.click()}
 function select(node,value){
  if(!node||node.value===value||![...node.options].some(o=>o.value===value))return
  node.value=value
  node.dispatchEvent(new Event('change',{bubbles:true}))
 }
 function restoreUI(){
  const d=desired,hud=$('.cockpit')
  if(!connected||!hud||!latest)return
  const menu=$('.flight-pages')
  // These are specific local view controls only. A recorded press is always a visual marker,
  // never synthesised as a game action and never dispatched to the original event target.
  if(d.page&&hud.dataset.page!==d.page){
   click([...document.querySelectorAll('.flight-pages [data-page]')].find(n=>n.dataset.page===d.page))
  }
  if(d.side&&d.side!==hud.dataset.view&&d.page!=='combat')click([...hud.querySelectorAll('button[data-view]')].find(n=>n.dataset.view===d.side))
  if(d.which&&hud.classList.contains('qt')){
   const b=$('#phone-qswitch')
   if(b&&!b.disabled&&d.which!==(b.textContent.includes('ETA')?'distance':'time'))click(b)
  }
  const c=$('.sl-crew-console'),p=$('.sl-crew-choice select')
  if(p&&p.value!==(d.manual||''))select(p,d.manual||'')
  if(visible(c)){
   if(!d.crew&&d.page)click(c.querySelector('.sl-exit'))
   else{
    if(d.stationTab!=null&&d.job!==c.querySelector('.sl-station-main')?.dataset.tab)click(c.querySelectorAll('.sl-station-tabs button')[d.stationTab])
    const gun=c.querySelectorAll('[data-gun]')[d.gun]
    if(gun&&gun.getAttribute('aria-pressed')!=='true')click(gun)
   }
  }
  let deck=$('.sl-atlas')
  if(!d.atlas&&visible(deck))window.ShipAtlas?.close?.()
  if(d.atlas&&latest.ship&&window.ShipAtlas){
   if(!visible(deck)){window.ShipAtlas.open(latest.ship,{map:latest.location?.map,fromHelm:true});deck=$('.sl-atlas')}
   if(visible(deck)){
    const action=(key,value)=>[...deck.querySelectorAll('[data-sl]')].find(n=>n.dataset.sl===(value==null?key:key+':'+value))
    if(d.atlas!=='pick'&&deck.dataset.view!==d.atlas){
     if(deck.dataset.view!=='plan')click(action('close'))
     else if(d.atlas==='arms'||d.atlas==='cargo')click(action(d.atlas))
    }
    if(d.deck!=null&&d.atlas==='plan'){
     const level=action('deck',d.deck)
     if(level&&level.getAttribute('aria-pressed')!=='true')click(level)
     else if(!level)select(deck.querySelector('[data-level]'),String(d.deck))
    }
    if(d.zone&&d.atlas==='plan'){
     const zone=action('filter',d.zone)
     if(zone&&zone.getAttribute('aria-pressed')!=='true')click(zone)
    }
   }
  }
  const map=$('.map-detail')
  if(d.fullMap&&!visible(map))click($('#phone-map'))
  else if(!d.fullMap&&visible(map))click(map.querySelector('.nav-back'))
  else if(d.fullMap&&visible(map)){
   const region=[...map.querySelectorAll('[data-region]')].find(n=>n.dataset.region===d.mapSystem)
   if(region&&region.getAttribute('aria-pressed')!=='true')click(region)
   const row=map.querySelectorAll('.nav-row')[d.mapItem]
   if(row&&row.getAttribute('aria-pressed')==='false')click(row)
  }
  for(const [flag,selector,button]of [[d.mine,'.mine-calc','.mc-launch'],[d.powerPopup,'.combat-power','.combat-power-key']]){
   if(flag&&!visible($(selector)))click($(button))
   else if(!flag&&visible($(selector)))click($(selector+' header button'))
  }
  if(d.mine&&d.tool!=null){
   const tool=[...document.querySelectorAll('.mine-calc .mc-tabs [data-tool]')].find(n=>Number(n.dataset.tool)===d.tool)
   if(tool&&tool.getAttribute('aria-pressed')!=='true')click(tool)
  }
  if(menu&&menu.hidden===!!d.openMenu&&!hud.hidden)click($('#phone-mode'))
  if(d.dismissed&&visible($('.emergency-warning')))click($('.emergency-warning'))
  if(!d.launch&&typeof ShipBoot!=='undefined'&&ShipBoot.presenting&&latest.bootAt&&latest.timestamp-latest.bootAt>1900)ShipBoot.stop()
 }
 function restore(d,force){
  desired=d||{}
  const signature=JSON.stringify(desired)
  if(!force&&signature===lastUI)return
  lastUI=signature
  const id=++pending
  for(const delay of [0,115,255,460])setTimeout(()=>{if(id===pending&&connected){if(paused)frozen+=68;restoreUI()}},delay)
 }
 let standby=''
 function present(model,d,force,status){
  if(!model){
   const wasLive=connected
   if(connected){connected=false;latest=null;pending++;lastUI='';emit('status',{kind:'idle'})}
   if(status){
    const key=status.kind+'/'+status.paired
    preferences({...d,boot:0})
    if(standby!==key||force||wasLive){
     if(paused)frozen+=400
     emit('status',status)
     if(typeof Departure!=='undefined')Departure.update(true,null,d?.quiet||false)
     standby=key
    }
   }else standby=''
   return
  }
  standby=''
  const reset=!connected||force
  if(reset){
   if(connected)emit('status',{kind:'idle'})
   connected=true;lastUI='';emit('status',{kind:'connected'})
  }
  preferences(d||{})
  if(paused)frozen+=110
  const t=Date.now()
  const age=model.bootAge??(d?.launch?0:20000)
  // The live desktop requires two consistent observations at least 300 ms apart.
  // Initialise its private clock without imposing that delay on every seek.
  if(reset&&!mobile){
   warmup=350
   try{emit('telemetry',{...model,source:'live',frameSeq:++seq,timestamp:t-warmup,bootAt:t-age,reports:[]})}
   finally{warmup=0}
  }
  latest={...model,source:'live',frameSeq:++seq,timestamp:t,bootAt:t-age,reports:[]}
  emit('telemetry',latest)
  restore(d,force)
  frame++
 }
 window.SLReview=Object.freeze({present,pause,get frames(){return frame}})
 document.addEventListener('DOMContentLoaded',()=>{
  if(!paused)preferences({})
  parent.postMessage({type:'sl-review-loaded',source:track},location.origin)
 },{once:true})
})()
