// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// A short, interruptible brand identification on entry. It does not report a power-on event.
const ShipBoot=(()=>{
 const overlay=document.createElement('div');overlay.className='ship-boot';overlay.hidden=true;document.body.append(overlay);
 const el=(parent,tag,cls,txt='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=txt;parent.append(x);return x};
 const face=el(overlay,'div','boot-face');
 const axis=el(face,'div','boot-axis');
 const mark=el(face,'div','boot-emblem');
 const icon=el(mark,'img','boot-logo');icon.alt='';
 const fallback=el(mark,'div','boot-fallback');
 const line=el(face,'div','boot-divider');
 const words=el(face,'div','boot-words');
 const label=el(words,'div','boot-source','载具识别   /   VEHICLE ID');
 const name=el(words,'div','boot-name'),brand=el(words,'div','boot-brand');
 const rails=el(face,'div','boot-rails');
 for(let i=0;i<16;i++)el(rails,'i','');
 const footer=el(face,'div','boot-footer','仪表联机  /  TELEMETRY LINK');
 let shutter=null,flare=null,sequence=0,fastForwarded=false;
 let current='',candidate='',candidateAt=0,until=0;
 const stop=()=>{if(until)shutter?.stop();overlay.hidden=true;until=0};
 function finishRead(){
  if(!until||overlay.hidden||fastForwarded)return;
  fastForwarded=true;
  const now=performance.now(),mx=overlay.dataset.mx==='true',at=sequence*(mx?.691:.845);
  if(sequence-(until-now)>=at)return;
  for(const a of overlay.getAnimations?.({subtree:true})||[]){
   if(a.playState==='finished'||a.playState==='idle')continue;
   const span=a.effect?.getComputedTiming?.().endTime;
   a.currentTime=Math.max(a.currentTime||0,Math.min(at,Number.isFinite(span)?span:at));
  }
  if(mx)shutter?.seek(now,at);
  until=now+sequence-at;
 }
 overlay.addEventListener?.('pointerdown',e=>{if(!overlay.hidden){e.stopPropagation();overlay.setPointerCapture?.(e.pointerId)}});
 overlay.addEventListener?.('click',e=>{if(!overlay.hidden){e.preventDefault();e.stopPropagation();finishRead()}});
 document.addEventListener?.('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden){e.stopPropagation();e.preventDefault();finishRead()}});
 function launch(ship,now,ms=BootTiming.duration(ship)){
  const pref=window.StarDisplay?.boot;if(pref===0){stop();return}if(pref>0)ms=pref*1000;
  const k=Cockpit.code(ship),logo=Cockpit.logo(k);
  if(until)stop();
  overlay.dataset.maker=k;
  const mx=k==='mrai'&&/guardian[\s_-]*mx|守护者\s*MX/i.test([ship.name,ship.nameEn,ship.className].join(' '));
  overlay.dataset.mx=String(mx);
  if(mx&&!flare){flare=el(mark,'img','mx-flare');flare.alt='';if(logo)flare.src=logo}
  overlay.dataset.gatac=k==='gama'?(/railen/i.test(ship.nameEn||ship.name)?'railen':'syulen'):'';
  if(k==='gama'){
   const hex=overlay.dataset.gatac==='railen'?'M150 12H250L307 80L250 148H150L93 80Z':'M178 17Q200 4 222 17L292 132Q291 147 272 147H128Q109 147 108 132Z';
   axis.innerHTML='<svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid meet" fill="none" stroke="var(--accent)"><path d="'+hex+'" stroke-width=".7" class="xian-halo"/><path d="M0 79H68L98 40H132 M0 85H65L96 126H127 M400 79H332L302 40H268 M400 85H335L304 126H273" class="xian-links"/><path d="M0 82H64M336 82H400" stroke="var(--tip)" stroke-width="2.1"/></svg>';
  }else axis.textContent='';
  icon.hidden=!logo;fallback.hidden=!!logo;
  if(logo)icon.src=logo;else{icon.removeAttribute('src');fallback.textContent=Cockpit.brands[k]?.[2]||'STAR LATITUDE'}
  name.textContent=Cockpit.shipName(ship);footer.textContent=['orig','mrai'].includes(k)?name.textContent:'仪表联机  /  TELEMETRY LINK';
  const maker=Cockpit.brands[k];
  brand.textContent=[maker?.[1],ship.manufacturer||maker?.[2]].filter(Boolean).join('   /   ');
  overlay.style.setProperty('--speed',ms+'ms');
  overlay.removeAttribute?.('title');
  overlay.hidden=true;void overlay.offsetWidth;overlay.hidden=false;
  if(mx){shutter??=MiraiBoot.make(overlay);if(shutter)shutter.start(now,ms);else overlay.dataset.mx='false'}
  sequence=ms;fastForwarded=false;until=now+ms;overlay.dataset.duration=String(ms);
 }
 function update(m,stale,steady,now){
  if(!m||stale){stop();candidate='';return}
  const ship=m.flags?.hasVehicle?m.ship:null;
  if(!ship?.name){current=candidate='';stop();return}
  const key=[Cockpit.code(ship),ship.className||ship.name].join('/');
  if(key!==candidate){candidate=key;candidateAt=now}
  const blocked=window.StarDisplay?.boot===0||steady||FlightStatus.threat(m)||Number.isFinite(m.defense?.hull)&&m.defense.hull<15||m.quantum?.state==='TRAVELING';
  if(key!==current&&now-candidateAt>=180){current=key;if(!blocked&&(!m.bootAt||!m.timestamp||m.timestamp-m.bootAt<=1900))launch(ship,now,m.bootMs||BootTiming.duration(ship,m.bootRandom))}
  if(blocked||now>=until)stop();
 }
 return {update,launch,stop,get presenting(){return !!(candidate&&candidate!==current)||!overlay.hidden}};
})();
