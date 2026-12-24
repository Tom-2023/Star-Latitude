// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
(()=>{
 c.hidden=true;quiet=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const root=document.getElementById('phone-dashboard'),display=Cockpit.mount(root,{demo:showcase,desktop:window.latitudeUnit==='desktop'});
 let latest=null,receivedAt=-Infinity,visible=false,steady=false,timer=null,demoStart=null,reported='',seq=null;
 // A phone paired after the boot window should not replay a full-screen startup.
 let greeted='',notice=null;
 function welcomeOnJoin(m){
  if(window.latitudeUnit!=='phone'||showcase||!m)return;
  const s=m.flags?.hasVehicle&&m.ship;
  if(!s?.name){greeted='';notice?.remove();return}
  const role=CrewStation.role(m),id=[Cockpit.code(s),s.className||s.name,role].join('/');
  const pref=window.latitudePrefs?.greeting;
  const unsafe=FlightStatus.threat(m)||m.quantum?.state==='TRAVELING'||(Number.isFinite(m.defense?.hull)&&m.defense.hull<15);
  if(unsafe||!pref||pref.mode==='off'||window.StarDisplay?.boot===0||greeted!==id)notice?.remove();
  if(greeted===id||ShipBoot.presenting)return;
  greeted=id;
  if(unsafe||window.StarDisplay?.boot===0||(!steady&&!quiet&&!(m.bootAt&&m.timestamp-m.bootAt>1900)))return;
  const text=CrewStation.welcome(pref,role,!!window.StarDisplay?.en,m.bootAt);
  if(!text)return;
  const line=document.createElement('div');notice=line;
  line.className='sl-phone-welcome';line.textContent=text;line.setAttribute('role','status');
  const label=root.querySelector('.ship-ident');
  if(!label)return;
  label.append(line);
  const fit=Math.min(1,label.clientWidth/Math.max(1,line.scrollWidth));
  if(fit<1)line.style.fontSize=Math.max(10,parseFloat(getComputedStyle(line).fontSize)*fit)+'px';
  setTimeout(()=>line.remove(),3200)
 }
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
  welcomeOnJoin(m);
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