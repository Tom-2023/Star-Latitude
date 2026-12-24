// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
(()=>{
 c.hidden=true;quiet=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const root=document.getElementById('phone-dashboard'),display=Cockpit.mount(root,{demo:showcase,desktop:window.latitudeUnit==='desktop'});
 let latest=null,receivedAt=-Infinity,visible=false,steady=false,timer=null,demoStart=null,reported='',seq=null;
 function render(){
  if(!visible||document.hidden)return;
  const now=performance.now();
  if(showcase&&window.SLDemo){
   latest=SLDemo.frame(now);receivedAt=now;
  }else if(showcase){
   demoStart??=now;
   const {highlights:short,tour}=window.mobileMode;
   const i=Math.floor(((now-demoStart)%((tour?64:short?60:DURATION)*1000))/50);
   latest=tour?mobileTour(i):short?flightCheck(i):sampleFrame(i);
   receivedAt=now;
  }
  const fresh=!!latest&&now-receivedAt<1800;
  const m=fresh?latest:null;
  const ship=m?.flags?.hasVehicle?m.ship:null;
  const traveling=!!ship&&m.quantum?.state==='TRAVELING';
  setMakerPalette(ship?{makerKey:Cockpit.code(ship)}:null,!fresh);
  const edition=window.latitudePrefs?.instruments==='simple'?'simple':'plus';
  if(!window.slTryingEdition&&document.documentElement.dataset.instruments!==edition)document.documentElement.dataset.instruments=edition;
  const pin=!showcase&&window.latitudePrefs?.[window.latitudeUnit==='desktop'?'desktopPage':'phonePage'];
  const selection=['cruise','combat','map','quantum','cargo','mining','salvage'].includes(pin)?pin:'auto';
  if(root.dataset.desktopPage!==selection)root.dataset.desktopPage=selection;
  display.update(m,!fresh,steady||quiet);
  const idle=Departure.update(!ship&&!document.querySelector('.ground-nav:not([hidden])'),m);
  root.hidden=idle||!ship;
  ShipBoot.update(m,!fresh,steady||quiet,now);
  FlightStatus.update(m,!fresh,steady||quiet);
  EmergencyWarning.update(m,!fresh,steady||quiet);
  window.__monitorStats={id:traveling?'quantum':ship?'cruise':'clock',home:traveling?'quantum':ship?'flight':'standby',stale:!fresh,mode:showcase?'demo':'live',fps:10};
  if(reported!==window.__monitorStats.id){reported=window.__monitorStats.id;mon.report({id:reported})}
 }
 function clear(){latest=null;receivedAt=-Infinity;seq=null}
 mon.onHardware(()=>{});
 mon.onTelemetry(m=>{
  if(showcase||m?.source!=='live')return;
  const s=m.frameSeq??m.timestamp;
  if(s!=null&&seq!=null){if(s===seq)return;try{if(BigInt(s)<BigInt(seq)&&performance.now()-receivedAt<1800)return}catch{}}
  seq=s;latest=m;receivedAt=performance.now();
 });
 mon.onTelemetryStatus(s=>{Departure.status(s);if(!showcase&&s?.kind!=='connected')clear()});
 mon.onControl(e=>{
  visible=e.visible!==false;
  if(typeof e.steady==='boolean')steady=e.steady;
  root.hidden=!visible;clearInterval(timer);
  if(visible){render();timer=setInterval(render,100);mon.reveal()}
  else{Departure.update(false);clear();demoStart=null;display.update(null,true);EmergencyWarning.update(null,true,steady);FlightStatus.update(null,true,steady);ShipBoot.update(null,true,steady,performance.now())}
 });
 window.mobileReady=Promise.resolve();
})();