'use strict'
// Shared with the native host. No pairing state, passwords or layout choices
// are placed in a window URL, just its visual theme and language.
;(()=>{
 function palette({theme,glassTone},hour=new Date().getHours()){
  const glass=theme==='glass'
  const dark=glass&&(glassTone==='graphite'||glassTone==='violet'||glassTone==='planet'||glassTone==='auto'&&(hour<7||hour>=19))
  return {
   tone:glass?(dark?'graphite':'mist'):theme==='briefing'?'briefing':'orbit',
   color:glass&&glassTone==='violet'?'#241c39':glass&&glassTone==='planet'?'#14202d':glass?dark?'#242526':'#e2f0f2':theme==='briefing'?'#0c1419':'#09151f',
   symbolColor:glass&&glassTone==='planet'?'#f4f5ef':glass?dark?'#f4f4f4':'#203949':'#dce4ed'
  }
 }
 function atBoundary(cb){
  const now=new Date(),next=new Date(now),hour=now.getHours()
  next.setHours(hour<7?7:hour<19?19:31,0,0,35)
  const timer=setTimeout(cb,Math.max(100,next-now))
  timer.unref?.()
  return timer
 }
 if(typeof window==='undefined'){
  const caption=prefs=>{
   const {symbolColor}=palette(prefs)
   return {color:'#00000000',symbolColor,height:34}
  }
  const watch=(win,getPrefs)=>{
   let timer
   const sync=()=>{
    clearTimeout(timer)
    if(win.isDestroyed())return
    timer=atBoundary(sync)
    paint(win,getPrefs())
   }
   win.on('focus',sync)
   win.once('closed',()=>{clearTimeout(timer);win.removeListener('focus',sync)})
   sync()
  }
  function paint(win,prefs){
   const overlay=caption(prefs)
   try{win.setBackgroundColor(palette(prefs).color);win.setTitleBarOverlay?.(overlay)}catch{}
  }
  module.exports={
   palette,paint,watch,
   native(prefs){return{backgroundColor:palette(prefs).color,titleBarStyle:'hidden',titleBarOverlay:caption(prefs)}},
   query({theme,glassTone,language}){return{lang:language,theme,glassTone}}
  }
  return
 }
 const initial=new URLSearchParams(location.search)
 let theme=initial.get('theme'),glassTone=initial.get('glassTone'),timer
 function paint(){
  const el=document.documentElement
  el.dataset.theme=palette({theme,glassTone}).tone
  el.toggleAttribute('data-violet',theme==='glass'&&glassTone==='violet')
  el.toggleAttribute('data-planet',theme==='glass'&&glassTone==='planet')
  clearTimeout(timer)
  if(glassTone==='auto')timer=atBoundary(paint)
 }
 paint()
 window.displaySettings?.listen(prefs=>{
  theme=prefs.theme
  glassTone=prefs.glassTone
  paint()
 })
 document.addEventListener('visibilitychange',paint)
 window.addEventListener('focus',paint)
})()
