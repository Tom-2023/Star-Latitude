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
  if(!s?.name||typeof GroundRoster!=='undefined'&&GroundRoster.lookup(s,m.context?.kind)){greeted='';notice?.remove();return}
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
 // Motion runs on the compositor independently of the telemetry cadence.
 // Avoid rebuilding a complete cockpit beneath the opaque boarding screen.
 let nextPanelAt=0,coveredSeat=''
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
  const surfacePreview=GroundNav.previewVehicle(m);
  const traveling=!!ship&&m.quantum?.state==='TRAVELING';
  setMakerPalette(ship?{makerKey:Cockpit.code(ship)}:null,!fresh);
  const edition=window.latitudePrefs?.instruments==='simple'?'simple':'plus';
  if(!window.slTryingEdition&&document.documentElement.dataset.instruments!==edition)document.documentElement.dataset.instruments=edition;
  const pin=!showcase&&window.latitudePrefs?.[window.latitudeUnit==='desktop'?'desktopPage':'phonePage'];
  const selection=['cruise','combat','map','quantum','cargo','mining','salvage'].includes(pin)?pin:'auto';
  if(root.dataset.desktopPage!==selection)root.dataset.desktopPage=selection;
  const protectedFrame=!!ship&&!steady&&!quiet&&!traveling&&!FlightStatus.threat(m)&&
    !(Number.isFinite(m.defense?.hull)&&m.defense.hull<15);
  ShipBoot.update(m,!fresh,steady||quiet,now);
  const covered=protectedFrame&&ShipBoot.covered;
  // Resolve the actual brand and role on the very first seat frame. Only
  // throttle subsequent repaints of the same concealed panel. If the user
  // immediately skips the launch there must be no old or generic cockpit.
  const seat=covered?[ship.className||ship.name,CrewStation.role(m)].join('/') : '';
  if(!covered||seat!==coveredSeat||now>=nextPanelAt){
   coveredSeat=seat;
   // Close the pilot-only layer before resizing the two on-foot maps.
   // Still process the complete sample for contracts, briefings and alerts.
   if(!ship&&!surfacePreview&&!root.hidden)root.hidden=true;
   display.update(m,!fresh,steady||quiet);
   nextPanelAt=now+460
  }
  const ground=!ship&&!!document.querySelector('.ground-nav:not([hidden])');
  const idle=Departure.update(!ship&&!surfacePreview&&!ground,m,steady||quiet);
  const hide=idle||(!ship&&!surfacePreview);
  if(root.hidden!==hide)root.hidden=hide;
  welcomeOnJoin(m);
  FlightStatus.update(m,!fresh,steady||quiet);
  EmergencyWarning.update(m,!fresh,steady||quiet);
   window.SLVoiceCatalog?.update(m,!fresh);
  // A live walking map still handles read-only local navigation and
  // briefing receipts. Only the actual clock is idle at the transport.
  const walking=ground&&fresh&&m?.flags?.onFoot===true&&m.context?.motion==='ON_FOOT'&&m.context?.game==='IN_GAME';
  window.__monitorStats={id:traveling?'quantum':ship?'cruise':walking?'walking':'clock',home:traveling?'quantum':ship?'flight':walking?'ground':'standby',stale:!fresh,mode:showcase?'demo':'live',fps:10};
  if(reported!==window.__monitorStats.id){reported=window.__monitorStats.id;mon.report({id:reported})}
 }
 function clear(){window.SLCargoPlan?.reset?.();latest=null;receivedAt=-Infinity;seq=null}
 mon.onHardware(IdleInstrument.hardware);
 mon.onIdleMedia?.(IdleInstrument.media);
 mon.onTelemetry(m=>{
  if(showcase||m?.source!=='live')return;
  const s=m.frameSeq??m.timestamp;
  if(s!=null&&seq!=null){if(s===seq)return;try{if(BigInt(s)<BigInt(seq)&&performance.now()-receivedAt<1800)return}catch{}}
  window.SLCargoPlan?.frame?.(m);seq=s;latest=GroundNav.forDisplay(m);receivedAt=performance.now();
 });
 mon.onTelemetryStatus(s=>{Departure.status(s);if(!showcase&&s?.kind!=='connected')clear()});
 let queuedRender=0
 function scheduleRender(){
  if(!visible||document.hidden||queuedRender)return
  queuedRender=requestAnimationFrame(()=>{queuedRender=0;render()})
 }
 // Move the live route card in the same paint pass as iOS's safe-area update.
 // scheduleRender coalesces the orientation, viewport and window signals.
 window.addEventListener('orientationchange',scheduleRender);
 window.addEventListener('resize',scheduleRender);
 window.visualViewport?.addEventListener('resize',scheduleRender);
 mon.onControl(e=>{
  visible=e.visible!==false;
  if(typeof e.steady==='boolean')steady=e.steady;
  root.hidden=!visible;clearInterval(timer);cancelAnimationFrame(queuedRender);queuedRender=0;
  if(visible){render();timer=setInterval(scheduleRender,100);mon.reveal()}
  else{window.SLVoiceCatalog?.close();Departure.update(false);clear();demoStart=null;display.update(null,true);EmergencyWarning.update(null,true,steady);FlightStatus.update(null,true,steady);ShipBoot.update(null,true,steady,performance.now())}
 });
 window.mobileReady=Promise.resolve();
})();
