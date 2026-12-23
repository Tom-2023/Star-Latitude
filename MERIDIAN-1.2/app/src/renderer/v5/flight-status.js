// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const FlightStatus=(()=>{
 const strip=document.createElement('div');strip.className='flight-status';strip.hidden=true;
 const cells={};
 for(const [id,zh,en] of [['gear','起落架','GEAR'],['door','舱门','DOORS'],['coupled','耦合','CPLD'],['vtol','垂直起降','VTOL'],['decoy','热诱弹','DECOY'],['noise','干扰场','NOISE']]){
  const cell=document.createElement('div'),value=document.createElement('b'),label=document.createElement('span'),hint=document.createElement('small');
  hint.textContent=en;label.append(zh,' ',hint);cell.append(label,value);strip.append(cell);cells[id]={cell,value};
 }
 FlightDeck.connect(strip);
 const missile=document.createElement('div');missile.className='missile-warning';missile.hidden=true;missile.setAttribute('role','alert');
 const sub=document.createElement('span');sub.textContent='导弹来袭';missile.append('⚠  MISSILE',sub);document.body.append(missile);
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
 const threat=m=>/^(MINOR|MAJOR)_(ON|FLASHING)$/.test(m?.context?.lamps?.misl||'');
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
  return FlightPower.launch(m);
 }
 function count(m,type){
  const list=(m.weapons?.countermeasures||[]).filter(p=>String(p.type).endsWith(type));
  return list.length&&list.every(p=>Number.isFinite(p.amount)&&p.amount>=0)?String(list.reduce((n,p)=>n+p.amount,0)):'—';
 }
 function update(m,stale,steady){
  const active=!stale&&m?.flags?.hasVehicle===true;
  arrivalUpdate(m,active,steady);
  strip.hidden=!active;
  missile.hidden=!(active&&threat(m));missile.dataset.steady=String(!!steady);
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
 return {update,strip,combat,threat,preflight,launchKey,altimeter};
})();
