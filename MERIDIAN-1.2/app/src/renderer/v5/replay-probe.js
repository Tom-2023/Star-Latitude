'use strict'
// Starts only after the user opts into this specific track. Read semantic panel state only.
// No text, user entries, DOM serialisation, media, frame buffers or screen capture.
;(()=>{
 const link=window.monitor
 if(!link?.watchReplay||!link?.replayState)return
 const $=s=>document.querySelector(s),shown=s=>$(s+':not([hidden])')
 const selected=(parent,selector)=>{
  if(!parent)return
  const i=[...parent.querySelectorAll(selector)].findIndex(n=>n.getAttribute('aria-pressed')==='true')
  return i>=0?i:undefined
 }
 let observing=false,refresh,queued,last='',lastEmit=0,previousStamp=0
 function sample(){
  if(!observing||document.hidden)return
  const hud=$('.cockpit'),prefs=window.latitudePrefs||{},mobile=!!$('#phone-dashboard')
  const crew=shown('.sl-crew-console'),deck=shown('.sl-atlas'),map=shown('.map-detail'),mine=shown('.mine-calc')
  const d=hud?.dataset||{},ship=!!hud&&!hud.hidden
  const o={form:mobile?'phone':'desktop',w:Math.min(8192,innerWidth),h:Math.min(8192,innerHeight),
   lang:window.StarDisplay?.en?'en':'zh',skin:prefs.theme,tone:prefs.glassTone==='auto'?(shown('.departure')?.dataset.glass||'auto'):prefs.glassTone,edition:prefs.instruments==='simple'?'simple':'plus',
   boot:prefs.boot,quiet:(matchMedia('(prefers-reduced-motion:reduce)').matches||shown('.departure')?.dataset.idleQuiet==='true')||undefined,
   page:ship?d.page:undefined,side:ship?d.view:undefined,pin:ship?d.pin:undefined,openMenu:shown('.flight-pages')?true:undefined,
   idle:!ship&&!deck&&!shown('.ground-nav')||undefined,walking:shown('.ground-nav')?true:undefined,
   powerPopup:shown('.combat-power')?true:undefined,launch:(typeof ShipBoot!=='undefined'&&ShipBoot.presenting)||undefined,
   dismissed:shown('.sl-hull-perimeter')?true:undefined}
  if(crew){
   o.crew=crew.dataset.seat
   o.manual=$('.sl-crew-choice select')?.value||undefined
   o.job=crew.querySelector('.sl-station-main')?.dataset.tab
   o.stationTab=selected(crew,'.sl-station-tabs button')
   o.gun=selected(crew,'[data-gun]')
  }
  if(deck){
   o.atlas=deck.dataset.view
   const level=deck.querySelector('[data-sl^="deck:"][aria-pressed=true]')?.dataset.sl.split(':')[1]??deck.querySelector('[data-level]')?.value
   if(level!=null)o.deck=+level
   o.zone=deck.querySelector('[data-sl^="filter:"][aria-pressed=true]')?.dataset.sl.split(':')[1]
  }
  if(hud?.classList.contains('qt'))o.which=$('#phone-qswitch')?.textContent.includes('ETA')?'distance':'time'
  if(map){
   o.fullMap=true
   o.mapSystem=map.querySelector('[data-region][aria-pressed=true]')?.dataset.region
   o.mapItem=selected(map,'.nav-row')
  }
  if(mine){
   o.mine=true;o.tool=selected(mine,'.mc-tabs button')
  }
  const encoded=JSON.stringify(o)
  if(encoded===last||performance.now()-lastEmit<32)return
  last=encoded;lastEmit=performance.now();link.replayState(o)
 }
 function later(){if(!observing)return;clearTimeout(queued);queued=setTimeout(sample,82)}
 function mark(e){
  if(!observing||document.hidden||!e.isTrusted)return
  later()
  const el=e.target.closest?.('button,[role=button],[data-key],[data-circuit],[data-sl],.emergency-warning')
  if(!el||!el.closest('.cockpit,.sl-crew-console,.map-detail,.sl-atlas,.ground-nav,.emergency-warning,.sl-fire-control'))return
  if(performance.now()-previousStamp<70)return
  previousStamp=performance.now()
  const id=el.dataset.key||el.dataset.circuit
  const key=id&&/^[a-z]{2,16}$/.test(id)?id:el.matches('#phone-map,.nav-row')?'map':el.id==='phone-qswitch'?'measure':
    el.id==='phone-mode'?'menu':el.hasAttribute('data-sl')||el.classList.contains('sl-phone-deck')?'cabin':'panel'
  const x=Math.round(e.clientX/innerWidth*1000),y=Math.round(e.clientY/innerHeight*1000)
  if(x>=0&&y>=0&&x<=1000&&y<=1000)link.replayState({action:{key,x,y}})
 }
 function set(active){
  if(active===observing)return
  observing=active===true
  clearInterval(refresh);clearTimeout(queued);last='';lastEmit=-100
  const method=observing?'addEventListener':'removeEventListener'
  window[method]('click',mark,true)
  window[method]('change',later,true)
  window[method]('resize',later)
  window[method]('orientationchange',later)
  if(observing){sample();refresh=setInterval(sample,380)}
 }
 link.watchReplay(set)
 window.addEventListener('pagehide',()=>set(false))
})()
