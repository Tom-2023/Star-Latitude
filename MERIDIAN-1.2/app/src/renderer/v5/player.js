// Star Latitude · Pilot 04b · adapted for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// In LIVE the only producer of flight data is preload.onTelemetry. No fixture is loaded in index.html.
quiet=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
c.setAttribute('aria-label',showcase?'STAR LATITUDE DEMO':'STAR LATITUDE LIVE');
let engine=new Motion(),cursor=-1,timebase=null,visible=true,frameAt=-Infinity,count=0,measured=0,reportAt=0,lastPage='',errorAt=-Infinity;
const splash=document.getElementById('loading');
const instrumentRoot=document.getElementById('desktop-dashboard');
const displayPanel=Cockpit.mount(instrumentRoot,{desktop:true,demo:showcase});
const stageCaption=document.getElementById('stage-caption');
const captions={park:'已着陆 / LANDED',landing:'进近 / APPROACH',align:'量子校准 / CALIBRATION',foot:'步行 / ON FOOT',pulse:'生命体征 / VITALS',eva:'舱外活动 / EVA',surface:'地面行驶 / SURFACE',gunner:'炮塔 / TURRET',crew:'乘员 / CREW',welcome:'飞行准备 / PREFLIGHT',hull:'船体受损 / HULL DAMAGE',health:'生命警告 / VITALS',contact:'接地 / TOUCHDOWN',planet:'已到达 / ARRIVAL',ended:'航程结束 / END',hit:'受击 / HIT',weapons:'武器 / WEAPONS',mission:'任务 / MISSION',missile:'导弹来袭 / MISSILE',tunnel:'量子旅行 / QUANTUM'};
let lastPanel=-Infinity;
function instruments(view,scene,ms){
 const v=view.v,m=v.model;
 // Keep switches available on approach and while parked. Retain crew and turret views.
 const flight=['MINING','SALVAGE'].includes(m?.context?.op)||!m?.context?.turret&&(m?.context?.role==='PILOT'||['pilot','quantum','park','landing','surface'].includes(v.home));
 const walking=(!m?.flags?.hasVehicle||v.stale)?displayPanel.feet.update(m,v.stale):false;
 const active=!!(flight&&m?.flags?.hasVehicle&&!v.stale);
 if(active&&(instrumentRoot.hidden||ms-lastPanel>=50)){displayPanel.update(m,false,noFlash||quiet);lastPanel=ms}
 instrumentRoot.hidden=!active;
 if(m?.flags?.hasVehicle&&!active)displayPanel.feet.update(null,true);
 stageCaption.hidden=walking||active||!captions[scene];
 if(!stageCaption.hidden&&stageCaption.textContent!==captions[scene])stageCaption.textContent=captions[scene];
 const idle=Departure.update(!walking&&!active&&(scene==='clock'||!m||v.stale),v.stale?null:m);
 if(idle)stageCaption.hidden=true;
 return active||walking||idle;
}
function displayError(e){
 const now=performance.now();
 if(now-errorAt>3000){mon?.report({error:e?.name||'draw'});console.error('STAR LATITUDE:',e?.name,e?.stack);errorAt=now}
 splash.textContent='STAR LATITUDE  /  DISPLAY ERROR';splash.hidden=false
}
function modelEvent(m){
 if(showcase||!m||m.source!=='live')return;
 if(m.context?.game==='IN_GAME')startedInClock=false;
 const now=performance.now();
 try{
   engine.step(m,now);
   if(engine.router.last===now)frameSample(m,now)
 }catch(err){displayError(err)}
}
function statusEvent(s){
 if(showcase||!s)return;
 if(s.kind!=='connecting')signals.previous=s.kind;
 signals.status=s.kind;Departure.status(s);
 if(s.kind!=='connected'){
   if(engine.router.page||engine.router.seq!=null){engine.router.reset();engine.step(null,performance.now())}
   signals.phase='';signals.frames.length=0;signals.last=-Infinity;
 }
}
function drive(ms){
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
let startedInClock=false;
let animation=0,loaded=false;
function schedule(){if(visible&&loaded&&!animation)animation=requestAnimationFrame(draw)}
function draw(){
 animation=0;
 if(!visible)return;
 schedule();
 const ms=performance.now();
 const resting=engine.active==='clock'&&ms-engine.started>1000&&!showcase;
 const interval=resting?1000/10:1000/60;
 if(ms-frameAt<interval-1.1)return;
 frameAt=ms;timebase??=ms;
 try{
   localClock();
   const [history,t]=drive(ms);signals.demoLocal=t;
   const view=history.current,scene=view.overlay?.kind||view.extra?.layer?.id||view.key;
   setMakerPalette(view.v.model?.flags?.hasVehicle?{makerKey:Cockpit.code(view.v.model.ship)}:null,view.v.stale);
   const usingPanel=instruments(view,scene,ms);
   ShipBoot.update(view.v.model,view.v.stale,noFlash||quiet,ms);
   FlightStatus.update(view.v.model,view.v.stale,noFlash);
   EmergencyWarning.update(view.v.model,view.v.stale,noFlash);
   advanceRoad(view,ms);
   ctx.save();
   try{
    if(!usingPanel)stage(history,t);

    if(showcase&&!startedInClock){
     // Keep the demo mark outside the name and arc of the active dial.
     const x=scene==='quad'?65:926;
     rect(x-34,614,68,26,BG);type('DEMO',x,632,16,SIGNAL,'center',1.6,600,'B',62)
    }
   }finally{ctx.restore()}
   splash.hidden=true;
   count++;
   if(ms-reportAt>=1000){measured=round(1000*count/(ms-reportAt));count=0;reportAt=ms}
   if(scene!==lastPage){mon?.report({id:scene});lastPage=scene}
   window.__monitorStats={id:scene,home:view.v.home,stale:view.v.stale,mode:showcase?'demo':'live',
     link:signals.status,fps:measured,transition:history.p<1};
 }catch(err){displayError(err)}
}
if(mon){
 mon.onHardware(sampleHardware);
 mon.onControl(e=>{visible=e.visible!==false;if(!visible){cancelAnimationFrame(animation);animation=0}else schedule();if(typeof e.steady==="boolean")noFlash=e.steady});
 if(!showcase){
  mon.onTelemetryStatus(statusEvent);
  mon.onTelemetry(modelEvent)
 }
}
Promise.allSettled(['500 30px B','600 30px B','400 50px M','400 88px I','600 64px C'].map(s=>document.fonts.load(s)))
.then(()=>{loaded=true;schedule()});
