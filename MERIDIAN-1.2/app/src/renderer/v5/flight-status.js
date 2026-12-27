// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const FlightStatus=(()=>{
 const strip=document.createElement('div');strip.className='flight-status';strip.hidden=true;
 const cells={};
 for(const [id,zh,en] of [['gear','起落架','GEAR'],['door','舱门','DOORS'],['coupled','耦合','CPLD'],['vtol','垂直起降','VTOL'],['decoy','热诱弹','DECOY'],['noise','噪声场','NOISE']]){
  const cell=document.createElement('div'),value=document.createElement('b'),label=document.createElement('span'),hint=document.createElement('small');
  hint.textContent=en;label.append(zh,' ',hint);cell.append(label,value);strip.append(cell);cells[id]={cell,value};
 }
 FlightDeck.connect(strip);
 const missile=document.createElement('div');missile.className='missile-warning';missile.hidden=true;missile.setAttribute('role','alert');
 const sub=document.createElement('span');sub.textContent='导弹来袭';missile.append('⚠  MISSILE',sub);document.body.append(missile);
 const updateCounters=StarCountermeasures.mount(missile);
 // Animate the actual, anchored label. Its box never becomes a flex sibling
 // or a second banner, and interactive controls never move with it.
 function primePaint(){
  if(typeof window.requestAnimationFrame!=='function'||!document.body||!document.body.animate||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  // Prepare small paint samples at start-up. No warning, live data or controls.
  const sheet=document.createElement('div');sheet.inert=true;sheet.setAttribute('aria-hidden','true')
  sheet.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;opacity:.004;z-index:35;contain:strict'
  const edge=document.createElement('i')
  edge.style.cssText='display:block;position:absolute;inset:0;box-shadow:inset 0 0 8vmin #ec1a1360;border:.55vmin solid #ef453d'
  sheet.append(edge)
  const layer=(element,p,style,html,keys)=>{
    const e=document.createElement(element)
    if(p)Object.assign(e,p)
    e.style.cssText=style
    e.innerHTML=html
    sheet.append(e)
    e.animate(keys,{duration:450})
    return e
  }
  for(const maker of ['rsi','drak','orig']){
  const face=layer('span',{className:'sl-skin-sample'},'position:absolute;left:25vw;top:15vh;font:600 4vh/1.16 B,sans-serif;letter-spacing:.045em;gap:.65em;padding:.15em .75em;width:22vw;height:6vh;', '',{transform:['translate3d(90px,6px,0) scale(1.61)','none'],opacity:[.91,1]})
  face.dataset.make=maker
  }
  for(const color of ['linear-gradient(113deg,#112c41,#08131b)','repeating-linear-gradient(-57deg,currentColor 0 .095em,transparent .11em .32em)']){
  const e=layer('div',null,'position:absolute;left:30vw;top:30vh;display:flex;align-items:center;gap:.5em;clip-path:polygon(0 0,96% 0,100% 24%,100% 100%,0 100%);color:white;border:1px solid #aad8e8;border-left-width:.19em;box-shadow:inset 0 0 0 1px #fff3;width:21vw;height:10vh;background:'+color,'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 11l5 -4l9 12L18 2"/></svg><b></b><strong></strong>',{opacity:[.2,1]})
  for(const x of e.children)x.animate({transform:['translateY(8px) scale(.8)','none'],opacity:[.3,1]},{duration:290})
  }
  document.body.append(sheet)
  setTimeout(()=>sheet.remove(),550)
 }
 if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(primePaint)
 const noMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let activeThreat='',stoppedAt=-Infinity,announced='',pending=0,swoop=null;
 function settle(){
  cancelAnimationFrame(pending);pending=0
  if(swoop){swoop.onfinish=null;swoop.cancel();swoop=null}
  delete missile.dataset.swoop
 }
 function announce(brand,who){
  settle()
  if(!missile.animate||noMotion?.matches||document.hidden||!missile.parentElement.classList.contains('battle-top'))return
  const rail=['drak','argo','cnou','grin','tmbl','krig','misc','grey'].includes(brand)
  const glass=brand==='orig'||brand==='mrai'
  const duration=glass?1290:brand==='rsi'?1220:rail?1090:brand==='aegs'?1050:1150
  missile.dataset.swoop='true'
  // Request layout only once. The parent and its neighbours keep the same
  // grid tracks, even if the service row or a readout updates mid-flight.
  const r=missile.getBoundingClientRect()
  if(!r.width||!r.height||r.width>innerWidth*.94)return settle()
  const wide=innerWidth>innerHeight
  const dx=innerWidth*(wide?.45:.5)-r.left-r.width*.5
  const dy=innerHeight*(wide?.194:.153)-r.top-r.height*.5
  const factor=Math.min(innerWidth*.83/r.width,Math.max(1,innerHeight*.108/r.height),
    Math.max(rail?1.56:1.63,Math.min(1.93,innerWidth*.38/r.width)))
  const arch=Math.min(r.height*.42,innerHeight*.019)*(rail?.53:1)
  const ease=x=>x*x*(3-2*x)
  const motion=Array.from({length:91},(_,i)=>{
   const t=i/90,u=Math.max(0,(t-.095)/.905),p=ease(u),q=p*p*(3-2*p)*.38+.62*p
   const d=1-q,entrance=ease(Math.min(1,t/.225))
   const scale=1+(factor-1)*d*(.76+.24*entrance)
   return {offset:t,opacity:.52+.48*entrance,
    transform:'translate3d('+(dx*d)+'px,'+(dy*d-arch*4*d*q)+'px,0) scale('+scale+')'}
  })
  swoop=missile.animate(motion,{id:'sl-threat-glide',duration,easing:'linear',fill:'backwards'})
  swoop.onfinish=settle
 }
 function warning(m,active,steady){
  const now=performance.now()
  const live=active&&threat(m)&&!m.context?.menuOpen
  const name=String(m?.ship?.className||m?.ship?.nameEn||m?.ship?.name||'ship');
  const eject=typeof EmergencyWarning!=='undefined'?EmergencyWarning.nextActive(m,!active):m?.defense?.hull<=10
  const key=live&&!eject?name:''
  const simple=document.documentElement?.dataset?.instruments==='simple';
  const make=key&&!simple?(typeof Cockpit!=='undefined'?Cockpit.code(m.ship):m.ship?.makerKey||'default'):''
  const newly=key&&key!==activeThreat&&(announced!==name||now-stoppedAt>1350)
  if(!key&&activeThreat)stoppedAt=now
  activeThreat=key
  if(!key||steady||simple){if(pending||swoop)settle()}
  missile.hidden=!key;
  if(missile.dataset.make!==make)missile.dataset.make=make
  missile.dataset.steady=String(!!steady);updateCounters(m);
  if(newly){announced=name;if(!steady&&!simple)announce(make,key)}
 }
 window.addEventListener('resize',settle);
 document.addEventListener('visibilitychange',settle);
 noMotion?.addEventListener?.('change',settle);

 const arrival=document.createElement('div');arrival.className='exit-advisory';arrival.hidden=true;arrival.setAttribute('role','status');
 arrival.innerHTML='<div class="exit-alert"><div class="exit-mark">⚠ <span>即将退出量子</span><small>QUANTUM EXIT</small></div><div class="exit-value"><b></b><span>秒 / SEC</span></div><div class="exit-line"><i></i></div><div class="exit-info"><span></span><span></span></div></div>';
 document.body.append(arrival);
 // Preserve the live instruments behind the advisory. Only the game ends travel.
 let leaving=0,armed=false;
 const cruise=()=>{
  document.querySelectorAll('.cockpit:not([hidden]) .main-instruments :is(.kinematics,.fuel-pair)').forEach((node,i)=>{
   node.animate?.([{translate:'0 5px',opacity:.68},{translate:'0 0',opacity:1}],
    {duration:405,delay:(i%2)*64,easing:'cubic-bezier(.16,.8,.24,1)'});
  });
 };
 function arrivalUpdate(m,active,steady){
  const q=m?.quantum,eta=q?.etaSeconds;
  const safe=active&&!threat(m)&&!(Number.isFinite(m.defense?.hull)&&m.defense.hull<=10);
  const traveling=q?.state==='TRAVELING';
  const still=steady||!!window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  const visible=safe&&traveling&&Number.isFinite(eta)&&eta>=0&&eta<=3;
  if(!visible){
   if(armed&&safe&&!still&&['IDLE','COOLDOWN'].includes(q?.state)){
    armed=false;
    arrival.dataset.phase='return';
    arrival.querySelector('b').textContent='00';
    arrival.querySelector('i').style.width='0%';
    cruise();
    leaving=setTimeout(()=>{arrival.hidden=true;leaving=0;delete arrival.dataset.phase},710);
    return;
   }
   if(leaving&&safe&&!traveling&&!still)return;
   armed=false;clearTimeout(leaving);leaving=0;arrival.hidden=true;delete arrival.dataset.phase;
   return;
  }
  clearTimeout(leaving);leaving=0;armed=true;
  arrival.dataset.phase='count';arrival.hidden=false;
  const value=String(Math.ceil(eta)).padStart(2,'0');
  arrival.dataset.steady=String(!!still);
  const b=arrival.querySelector('b');
  if(b.textContent!==value){b.textContent=value;b.getAnimations?.().forEach(a=>{a.cancel();a.play()})}
  arrival.querySelector('i').style.width=(eta/3*100).toFixed(1)+'%';
  const info=arrival.querySelectorAll('.exit-info span');
  const map=m.location?.map,dest=q.dest||map?.destName,zh=map?.destZh;
  info[0].textContent=dest?(!window.StarDisplay?.en&&zh&&zh!==dest&&map.destName===dest?zh+' / '+dest:dest):'航程结束 / ARRIVAL';
  info[1].textContent='量子燃料 QF  '+(Number.isFinite(m.resources?.qf)?Math.round(m.resources.qf)+'%':'—');
 }
 const gear={DEPLOYED:'放下 DOWN',DEPLOYING:'放下中 ↓',RETRACTED:'收起 UP',RETRACTING:'收起中 ↑'};
 const put=(key,text,style='')=>{const {cell,value}=cells[key];if(value.textContent!==text)value.textContent=text;if(cell.className!==style)cell.className=style};
 const threat=StarCountermeasures.threat;
 const preflight=m=>!!m?.flags?.hasVehicle&&!threat(m)&&m?.quantum?.state!=='TRAVELING'&&
   (m.flags.landed===true||m.context?.landedKnown!==true&&m.context?.gear==='DEPLOYED'&&Number.isFinite(m.flight?.speedMps)&&Math.abs(m.flight.speedMps)<.7&&m.context?.power?.engine===false);
 // SCM is the ship's master mode, not necessarily the occupied station's mode.
 const combat=m=>threat(m)||!preflight(m)&&(
  ['COMBAT','MISSILE'].includes(m?.context?.op)||
  m?.flight?.masterMode==='SCM'&&(!m?.context?.op||m.context.op==='UNSPECIFIED')
 );
 function launchKey(m){
  const x=m?.context,p=x?.power;
  if(!m?.flags?.hasVehicle||!p||x.role!=='PILOT'||x.menuOpen||threat(m)||m.quantum?.state==='TRAVELING'||['MINING','SALVAGE'].includes(x.op))return '';
  return FlightPower.launch(m,globalThis.latitudePrefs?.pilotControls==='independent');
 }
 function count(m,type){
  const list=(m.weapons?.countermeasures||[]).filter(p=>String(p.type).endsWith(type));
  return list.length&&list.every(p=>Number.isFinite(p.amount)&&p.amount>=0)?String(list.reduce((n,p)=>n+p.amount,0)):'—';
 }
 function update(m,stale,steady){
  const active=!stale&&m?.flags?.hasVehicle===true;
  arrivalUpdate(m,active,steady);
  strip.hidden=!active;
  warning(m,active,steady);
  FlightDeck.update(m,stale,steady,!arrival.hidden||!missile.hidden);
  if(!active)return;
  const x=m.context||{};
  put('gear',gear[x.gear]||'—',x.gear==='DEPLOYED'?'caution':'');
  const signal=({OPENED:['回传开','OPEN'],CLOSED:['回传关','SHUT']})[x.door]||['未知','—'];
  put('door',signal[window.StarDisplay?.en?1:0],x.door==='OPENED'?'caution':'');
  cells.door.cell.dataset.report=x.door||'UNKNOWN';
  const c=m.flight?.ifcs?.coupled;
  put('coupled',c===true?'开启 ON':c===false?'关闭 OFF':'—');
  put('vtol',({DEPLOYED:'开启 ON',RETRACTED:'关闭 OFF',DEPLOYING:'展开中 ↓',RETRACTING:'收起中 ↑'})[x.vtol]||'—');
  const fight=combat(m);
  cells.decoy.cell.hidden=cells.noise.cell.hidden=!fight;
  if(fight){put('decoy',count(m,'DECOY'),'counter');put('noise',count(m,'NOISE'),'counter')}
 }
 // Display only. Keep the raw radar field untouched for approach and landing logic.
 function altimeter(){
  let owner='',lost=false,recovered=null;
  return (flight,ship,now=performance.now())=>{
   if(owner!==ship||!ship){owner=ship;lost=false;recovered=null}
   const agl=flight?.radarAltitude,sea=flight?.altitude;
   const valid=Number.isFinite(agl)&&agl>=0&&agl<1e9;
   const hasSea=Number.isFinite(sea)&&Math.abs(sea)<1e9;
   if(!valid){lost=true;recovered=null}
   else if(lost){
    recovered??=now;
    // Suppress brief radar blips while sea-level data is available. Close
    // to the ground always prioritise a valid radar reading immediately.
    if(!hasSea||agl<=250||now-recovered>=250)lost=false
   }
   const useSea=lost&&hasSea;
   const n=useSea?sea:valid?agl:null,abs=Math.abs(n);
   const value=n===null?'—':abs>=1000?(n/1000).toFixed(abs>=1e5?0:abs>=1e4?1:2):String(Math.round(n));
   const unit=n===null?'':abs>=1000?'km':'m',key=useSea?'ALT':'AGL';
   return {key,value,unit,compact:key+' '+value+(unit?' '+unit:'')}
  }
 }
 // One format for the cruise compass, crew displays and compact work/battle instruments.
 const heading=n=>Number.isFinite(n)?String((Math.round(n)%360+360)%360).padStart(3,'0')+'°':'—';
 const gLoad=n=>{
  if(!Number.isFinite(n)||Math.abs(n)>999)return '— G';
  const read=Math.sign(n)*Math.round(Math.abs(n)*10)/10;
  return (read>0?'+':read<0?'−':'')+Math.abs(read).toFixed(1)+' G'
 };
 // Advisory UI thresholds in game G. The peak gauge is a resettable record,
 // never a limit. A small dead band prevents rapid colour changes at the edge.
 function gIndicator(el,flight,identity){
  const n=flight?.gForce,valid=Number.isFinite(n)&&Math.abs(n)<=999;
  const same=el._flightIdentity===identity,prior=same?el.dataset.gLevel:'';
  const mag=valid?Math.round(Math.abs(n)*10)/10:0;
  const lvl=!valid?'none':mag>=8||prior==='high'&&mag>=7.6?'high':
   mag>=5||['high','elevated'].includes(prior)&&mag>=4.6?'elevated':'base';
  el._flightIdentity=identity;
  if(el.dataset.gLevel!==lvl)el.dataset.gLevel=lvl;
  const txt=gLoad(n);if(el.textContent!==txt)el.textContent=txt;
  const hint=(window.StarDisplay?.en?'G-load · 5 G advisory / 8 G high · not a pilot limit':'过载提示 · 5 G 注意 / 8 G 高位 · 非角色极限')+
   (Number.isFinite(flight?.gPeak)?(window.StarDisplay?.en?' · Peak ':' · 峰值 ')+gLoad(flight.gPeak):'');
  if(el.title!==hint)el.title=hint
 }
 function ribbon(root){
  const combatScope=root.classList.contains('battle-low');
  const cells=['velocity','height','heading'].map(key=>{
   const e=document.createElement('span'),tag=document.createElement('small'),reading=document.createElement('em');
   e.className='gauge-'+key;e.append(tag,reading);root.append(e);
   const scale=document.createElement('i');if(combatScope)e.append(scale);
   return [tag,reading,scale]
  });
  const force=document.createElement('span'),vel=document.createElement('span');
  if(combatScope){
   const head=cells[0][0];head.classList.add('sl-vel-label');
   const compact=document.createElement('span');compact.className='sl-vel-short';
   force.className='sl-g-read';head.append(vel,compact,force)
  }
  root.classList.add('flight-ribbon');
  const write=(node,s)=>{if(node.textContent!==s)node.textContent=s};
  return (flight,alt,identity)=>{
   const en=!!window.StarDisplay?.en;
   const speed=flight?.speedMps;
   const mps=!Number.isFinite(speed)?'—':Math.abs(speed)>=1e5?(speed/1e3).toFixed(0)+' km/s':Math.round(speed)+' m/s';
   if(combatScope){
    const labels=[en?'VELOCITY':'速度 VEL',en?(alt.key==='ALT'?'ALTITUDE':'RADAR ALT'):(alt.key==='ALT'?'海拔 ALT':'离地 AGL'),en?'HEADING':'航向 HDG'];
    const [sp,u]=mps.split(' '),vals=[sp,alt.value,heading(flight?.heading)],units=[u||'',alt.unit||'',''];
    cells.forEach(([a,b,c],i)=>{
     if(!i){write(vel,labels[i]);write(vel.nextElementSibling,en?'VEL':'速度');gIndicator(force,flight,identity)}else write(a,labels[i]);write(b,String(vals[i]||'—'));write(c,units[i]);
     const size=String(vals[i]??'').length;if(+b.dataset.digits!==size)b.dataset.digits=size
    });
    return
   }
   const labels=en?['VEL',alt.key,'HDG']:['速度',alt.key==='ALT'?'海拔':'离地','航向'];
   const vals=[mps,en?alt.value+(alt.unit?' '+alt.unit:''):alt.compact,(en?'':'HDG ')+heading(flight?.heading)];
   cells.forEach(([a,b],i)=>{write(a,labels[i]);write(b,vals[i])})
  }
 }
 return {update,strip,combat,threat,preflight,launchKey,altimeter,heading,gLoad,gIndicator,ribbon};
})();
