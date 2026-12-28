// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// In LIVE the only producer of flight data is preload.onTelemetry. No fixture is loaded in index.html.
quiet=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
c.hidden=true;c.setAttribute('aria-hidden','true');
let engine=new Motion(),cursor=-1,timebase=null,visible=true,frameAt=-Infinity,count=0,measured=0,reportAt=0,lastPage='',errorAt=-Infinity;
const splash=document.getElementById('loading');
const instrumentRoot=document.getElementById('desktop-dashboard');
const displayPanel=Cockpit.mount(instrumentRoot,{desktop:true,demo:showcase});
let lastPanel=-Infinity;
function applyDisplay(prefs){
 if(!prefs)return;
 const oldAudio=window.latitudePrefs;
 window.latitudePrefs=prefs;
 window.SLNarration?.setSpeechVolume?.(prefs.speechVolume)
 if(['briefingOutput','captainOutput','pilotOutput'].some(k=>prefs[k]!==oldAudio?.[k])||(oldAudio?.audioEnabled!==false)!==(prefs.audioEnabled!==false)||(oldAudio?.briefingVoice!==false)!==(prefs.briefingVoice!==false))window.dispatchEvent?.(new Event('sl-audio-prefs'));
 if(!showcase||!window.slTryingEdition)document.documentElement.dataset.instruments=prefs.instruments==='simple'?'simple':'plus';
 if(showcase)return;
 const next=['cruise','combat','map','quantum','cargo','mining','salvage'].includes(prefs.desktopPage)?prefs.desktopPage:'auto';
 if(instrumentRoot.dataset.desktopPage!==next){instrumentRoot.dataset.desktopPage=next;lastPanel=-Infinity}
}
window.displaySettings?.listen(applyDisplay);
window.monitor?.onMarketUpdated?.(()=>window.dispatchEvent(new Event('sl-market-updated')));
function instruments(view,ms){
 const {model:m,stale}=view.v;
 const active=!!(!stale&&m?.ship&&(m.flags?.hasVehicle||GroundNav.previewVehicle(m)));
 // Flush the cockpit at the boundary, including open work panels. Never
 // show the old canvas in the gap between losing the seat and walking.
 if(instrumentRoot.hidden===active||ms-lastPanel>=(window.latitudePrefs?.lowMemory===true?78:50)){
   displayPanel.update(m,stale,noFlash||quiet);lastPanel=ms;
 }
 instrumentRoot.hidden=!active;
 const walking=!active&&!stale&&!!document.querySelector('.ground-nav:not([hidden])');
 Departure.update(!walking&&!active,stale?null:m,noFlash||quiet);
}
function displayError(e){
 const now=performance.now();
 if(now-errorAt>3000){mon?.report({error:e?.name||'draw'});console.error('STAR LATITUDE:',e?.name,e?.stack);errorAt=now}
 splash.textContent='STAR LATITUDE  /  DISPLAY ERROR';splash.hidden=false
}
function modelEvent(m){
 if(showcase||!m||m.source!=='live')return;
 // A walking frame may have no vehicle instruments. Keep it eligible for the
 // transition immediately, with no stale values supplied by the last craft.
 if(!m.flight)m={...m,flight:{}};
 const now=performance.now();
 try{
   window.SLCargoPlan?.frame?.(m);
   m=GroundNav.forDisplay(m);
   engine.step(m,now);
   if(engine.router.last===now)frameSample(m,now)
 }catch(err){displayError(err)}
}
function statusEvent(s){
 if(showcase||!s)return;
 if(s.kind!=='connecting')signals.previous=s.kind;
 signals.status=s.kind;Departure.status(s);
 if(s.kind!=='connected'){
   window.SLCargoPlan?.reset?.();
   if(engine.router.page||engine.router.seq!=null){engine.router.reset();engine.step(null,performance.now())}
   signals.phase='';signals.frames.length=0;signals.last=-Infinity;
 }
}
function drive(ms){
 if(showcase&&window.SLDemo){
  const model=SLDemo.frame(ms);
  return [{current:{key:SLDemo.chapter,v:{model,stale:false,home:'demo'}},p:1},ms/1000]
 }
 if(showcase){
  const short=window.location.hash==='#highlights',tour=window.location.hash==='#tour';
  const local=(ms-timebase)%((tour?64:short?60:DURATION)*1000),index=floor(local/50);
  if(index<cursor){engine=new Motion();cursor=-1;signals.frames.length=0}
  while(cursor<index){
   const sample=tour?mobileTour(++cursor):short?flightCheck(++cursor):sampleFrame(++cursor);
   engine.step(sample,cursor*50);if(sample)frameSample(sample,cursor*50)
  }
  engine.step(null,local);return [engine.sample(local),local/1000]
 }
 // Advancing an empty tick only expires effects and stale data. It never refreshes the last valid sample.
 engine.step(null,ms);
 return [engine.sample(ms),ms/1000]
}
let animation=0,loaded=false;
function schedule(){if(visible&&loaded&&!animation)animation=requestAnimationFrame(draw)}
function draw(){
 animation=0;
 if(!visible)return;
 schedule();
 const ms=performance.now();
 const resting=engine.active==='clock'&&ms-engine.started>1000&&!showcase;
 const compact=window.latitudePrefs?.lowMemory===true;
 const interval=resting?1000/10:compact?1000/24:1000/60;
 if(ms-frameAt<interval-1.1)return;
 frameAt=ms;timebase??=ms;
 try{
   localClock();
   const [history,t]=drive(ms);signals.demoLocal=t;
   const view=history.current,scene=view.overlay?.kind||view.extra?.layer?.id||view.key;
   setMakerPalette(view.v.model?.flags?.hasVehicle?{makerKey:Cockpit.code(view.v.model.ship)}:null,view.v.stale);
   instruments(view,ms);
   ShipBoot.update(view.v.model,view.v.stale,noFlash||quiet,ms);
   FlightStatus.update(view.v.model,view.v.stale,noFlash);
   EmergencyWarning.update(view.v.model,view.v.stale,noFlash);
   window.SLVoiceCatalog?.update(view.v.model,view.v.stale);
   // The clock, on-foot guide and ship dashboard own the complete surface.
   splash.hidden=true;
   count++;
   if(ms-reportAt>=1000){measured=round(1000*count/(ms-reportAt));count=0;reportAt=ms}
   if(scene!==lastPage){mon?.report({id:scene});lastPage=scene}
   window.__monitorStats={id:scene,home:view.v.home,stale:view.v.stale,mode:showcase?'demo':'live',
     link:signals.status,fps:measured,transition:history.p<1};
 }catch(err){displayError(err)}
}
if(mon){
 mon.onHardware(s=>{sampleHardware(s);IdleInstrument.hardware(s)});
 mon.onIdleMedia?.(IdleInstrument.media);
 mon.onControl(e=>{
  if(!showcase&&e.boarding)window.SLStories?.speech?.(e.boarding)
  if(e.visible===false){IdleInstrument.pause();window.SLVoiceCatalog?.close();window.SLStories?.leave()}
  if('news' in e){window.slNewsSnapshot=e.news;window.SLIdleNews?.set(e.news)}if(!showcase&&e.brief)window.SLStories?.queue(e.brief);if(e.displayPrefs){applyDisplay(e.displayPrefs);window.StarDisplay?.apply(e.displayPrefs)}if(e.visible==null&&e.steady==null)return;visible=e.visible!==false;if(!visible){cancelAnimationFrame(animation);animation=0}else schedule();if(typeof e.steady==="boolean")noFlash=e.steady});
 if(!showcase){
  mon.onTelemetryStatus(statusEvent);
  mon.onTelemetry(modelEvent)
 }
}
Promise.allSettled(['500 30px B','600 30px B','400 50px M','400 88px I','600 64px C'].map(s=>document.fonts.load(s)))
.then(()=>{loaded=true;schedule()});
