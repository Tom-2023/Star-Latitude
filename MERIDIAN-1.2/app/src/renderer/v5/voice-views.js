'use strict'
;(()=>{
 // Only the trusted local host sends finite intent IDs. Never evaluate selectors
 // from a transcript, synthesize a click or forward a view into monitor.press.
 const products=new Set(['ship.price','ship.weapons','mineral.find','mineral.list','drive.shop','site.ships','site.parts'])
 function apply({id,value,fromDeck}={}){
  if(typeof id!=='string'||document.hidden||window.mobileMode?.demo||
   document.querySelector('input:focus,textarea:focus,[contenteditable=true]:focus,.emergency-warning:not([hidden]),.sl-hull-perimeter:not([hidden])'))return 'blocked'
  if((id==='film.play'||id==='tour.play'||products.has(id))&&window.SLVoiceViews?.canPresent?.(id)===false)return 'blocked'
  if(products.has(id))return window.SLVoiceCatalog?.open(id,value)||'unavailable'
  if(document.querySelector('#sl-voice-catalog:not([hidden])')){
   if(id!=='view.back')return 'blocked'
   window.SLVoiceCatalog.close();return 'opened'
  }
  if(id==='film.play')return window.SLStories?.replayFilm?.(value)||'unavailable'
  if(id==='tour.play')return window.SLStories?.replayTour?.(value)||'unavailable'
  return window.SLVoiceViews?.open(id,value,fromDeck===true)||'unavailable'
 }
 window.monitor?.onVoiceView?.(apply)
})()
