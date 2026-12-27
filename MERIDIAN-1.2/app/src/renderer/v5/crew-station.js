// Star Latitude · local role selection. Does not request or send commands.
'use strict';
const CrewStation=(()=>{
 const jobs={
  captain:['舰长','COMMAND','M3 7l5 4 4-7 4 7 5-4-2 10H5zM6 20h12M12 11v4'],
  gunner:['炮手','GUNNER','M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 11v2'],
  torpedo:['鱼雷操控员','ORDNANCE','M12 2l3 5v8l3 5-6-2-6 2 3-5V7zM9 9h6m-3 11v3'],
  engineer:['工程师','ENGINEERING','M3 8l9-6 9 6v9l-9 5-9-5zM12 6v6l5 3m-10 0 5-3M6 9l6-3 6 3'],
  pilot:['驾驶员','PILOT','M3 20L12 3l9 17-9-4zM12 10v5']
 };
 // A missile operator mode is also available to the pilot. Neither a missile
 // selection nor a ship class alone identifies a specialist seat.
 const hints=[
  ['captain',/(?:^|[^a-z])captain(?:s)?(?=[^a-z]|$)|(?:舰|船)长(?:座|席|椅|位)/],
  ['torpedo',/(?:^|[^a-z])(?:torpedo(?:es)?|torp)(?=[^a-z]|$)|鱼雷(?:座|席|椅|位|操作|控制|操控)/],
  ['engineer',/(?:^|[^a-z])engineer(?:ing)?(?=[^a-z]|$)|工程(?:座|席|椅|位|操作|控制|师)/]
 ];
 const seated=m=>!!(m?.context&&!m.flags?.onFoot&&!['EVA','ON_FOOT'].includes(m.context.motion)&&(!m.context.game||m.context.game==='IN_GAME'));
 // Use the local actor's station only. An engineering room, a ship name
 // or a nearby object's spawn/error message is not a panel interaction.
 function terminal(x){
  if(!x||x.turret||!['ON_FOOT','SEATED'].includes(x.motion)||
     (x.role&&!['CREW','UNSPECIFIED'].includes(x.role)))return false;
  if(x.engineeringTerminal===true)return true;
  const label=String(x.seatName||'').slice(0,80).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').trim();
  if(/passenger|pilot|bunk|bed|turret|乘客|驾驶|炮塔/i.test(label))return false;
  return /\b(?:engineering|engine room) (?:control )?(?:screen|terminal|console|panel|station)\b|(?:工程|引擎舱)(?:控制)?(?:终端|面板|屏幕|屏|台)/i.test(label)
 }
 // seat_name is an opaque SDK label, not a position. Use a ship-specific
 // rule only when the label actually distinguishes that seat. No role or
 // hardware command is changed here. The same classifier feeds both displays.
 const compact=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const edition=/(?:collectormilitary|collectorindustrial|wikelowarspecial|wikeloworkspecial|fw25|维科洛战争版|维科洛工作版|维克罗战斗|维克罗作业)$/;
 const hullNames=ship=>[ship?.className,ship?.nameEn,ship?.nameZh,ship?.name].filter(Boolean).map(s=>compact(s).replace(edition,''));
 // An independent bridge chair is different from a captain's cabin or flair.
 // See docs/CREW-SEATS-1227.md for the matching hardpoint_seat_captain records.
 const separateChair=/^(?:(?:rsi|robertsspaceindustries)?(?:polaris|北极星|galaxy|银河)(?:tempcargo|tempmedical|cargo|medical|refinery|货运|医疗|精炼)?|(?:aegs|aegis|aegisdynamics)?(?:(?:idris|伊德里斯)[mpk]?|javelin|标枪)|(?:misc|musashiindustrialstarflightconcern)?(?:hullc|货轮c|货运船c|(?:starfarer|星际远航者)(?:gemini|双子座|teach|teachsspecial|蒂奇特装)?))$/;
 const ironclad=/^(?:drak|drake|drakeinterplanetary)?(?:ironclad(?:assault)?|铁甲(?:突袭|突击|货运)?)(?:型|版)?$/;
 const commandPod=/^(?:drak|drake|drakeinterplanetary)?(?:commandmodule|commandpod|指挥模块)$/;
 const passenger=/(?:^| )(?:passenger|passengers|jumpseat|jump seat|escape pod|bunk|ladder|toilet|bed|quarters|bedroom|cabin|lounge|sofa|guest|bathroom|mess|flair)(?: |$|\d)|乘客|乘员座|乘员席|旅客|客座|折叠椅|逃生舱|床位|卧铺|宿舍|卧室|舰长室|船长室|客房|卫生间|休息室/;
 const coPilot=/(?:^| )(?:co ?pilot)(?= |$|\d)|副驾/;
 const combatSeat=x=>x?.op==='TURRET'||x?.role==='GUNNER'||(x?.turret===true&&x?.role!=='PILOT'&&x?.motion==='SEATED');
 const views=Object.freeze({captain:'captain',copilot:'captain',engineer:'engineer',torpedo:'torpedo',gunner:'gunner',
   'ops-front':'captain','ops-rear':'gunner','command-pod':'pilot',pilot:'pilot'});
 function stationKind(x,ship){
  if(!x||x.motion!=='SEATED')return '';
  if(combatSeat(x))return 'gunner';
  if(!['PILOT','CREW','UNSPECIFIED'].includes(x.role))return '';
  const raw=String(x.seatName||'').slice(0,80);
  const n=raw.normalize('NFKC').replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g,' ').trim();
  if(passenger.test(n)||/\bcaptain(?:s| s)? room\b/.test(n)||n.replaceAll(' ','')==='orig400iscitemseatcaptain')return 'passenger';
  if(terminal(x))return 'engineer';
  // Host-derived, finite labels survive projection without the original string.
  if(['captain','engineer','torpedo','gunner','pilot'].includes(x.specialist))return x.specialist;
  if(x.stationKind==='other'||x.stationKind==='passenger')return x.stationKind;
  if(!n)return '';
  // Do not match the ship name itself (e.g. "Ironclad...Pilot") or any
  // passenger/technical console using the generic port_NameSeatCoPilot tag.
  const hits=hints.filter(([,rule])=>rule.test(n));
  if(/\bseat ?access\b/.test(n)||hits.length>1)return 'other';
  if(hits.length===1)return hits[0][0];
  if(/\b(?:tractor(?:beam)?|drone|support|bomb|cargo|crane|security|comms|science|controller)\b|牵引|无人机|吊机|安保|通讯|投弹/.test(n))return 'other';
  const code=n.replaceAll(' ','');
  if(/^orig400iseatbridge(?:left|right)$/.test(code)&&hullNames(ship).some(s=>/^(?:orig|origin|起源)?400i$/.test(s)))return 'copilot';
  const copilot=coPilot.test(n)||/^(?:hardpoint)?(?:seat)?copilot(?:seat|chair|position)?(?:left|right|[lr]|\d+)?$/.test(code);
  if(/(?:ironclad|command ?(?:pod|module)|operations|ops|deck|level|floor|\bd ?0?3|hardpoint|port name seat|\b(?:rear|aft|back)\b|指挥|楼|层|甲板|后排|后座|左后|右后)/.test(n)||copilot){
   const names=hullNames(ship);
   const iron=names.some(s=>ironclad.test(s)),pod=names.some(s=>commandPod.test(s));
   if(iron||pod){
    // Exact class and port pairs identify the two rows in the operations
    // room. Never infer a deck from a generic Pilot/Operations or ordinal.
    if(iron&&/^(?:drakironcladscitemseatdashboardoperationsassaultrear|hardpointseatassaultremoteturret(?:left|right))$/.test(code))return 'ops-rear';
    if(iron&&/^(?:drakironcladscitemseatdashboard(?:pilot|operations)|hardpointseatremoteturret(?:left|right))$/.test(code))return 'ops-front';
    if(/\b(?:turret|gunner)\b|炮塔|炮手/.test(n))return /\b(?:rear|aft|back)\b|后排|后座|左后|右后/.test(n)?'ops-rear':'other';
    if(pod||/command(?:pod|module)|指挥模块/.test(code)){
     if(/\bconsole\b|控制台|终端/.test(n)&&!/(?:\b(?:pilot|copilot|helm)\b|驾驶|副驾)/.test(n))return 'other';
     if(/(?:^| )(?:pilot|copilot|co pilot|helm|seat)(?: |$|\d)|驾驶|副驾|座椅|座位|席位/.test(n))return 'command-pod';
     return 'other'
    }
    const ops=/\b(?:ops|operations)(?: deck| room| bridge)?\b|指挥舱|指挥室|作战室|操作室/.test(n);
    const third=/(?:deck|level|floor|d) ?0?3(?!\d)|3rd ?(?:deck|floor)|(?:三|3)(?:楼|层|甲板)/.test(n);
    const front=/\b(?:front|forward|fore|fwd)\b|前排|前座|左前|右前/.test(n);
    const rear=/\b(?:rear|aft|back)\b|后排|后座|左后|右后/.test(n);
    const side=/\b(?:left|right|port|starboard|pilot|copilot)\b|左|右|驾驶|副驾/.test(n);
    if((third||ops)&&front&&!rear&&(side||ops))return 'ops-front';
    if((third||ops)&&rear&&!front&&/\b(?:gun|gunnery)\b|炮位/.test(n))return 'ops-rear';
    // The generic port name is also used by the Ironclad security console.
    return 'other'
   }
   if(copilot){
    if(!names.length||/\b(?:turret|gunner)\b|炮塔|炮手/.test(n)||/^(?:GROUND|GRAVLEV|HOVER|BOAT|WHEELED|TRACKED)$/.test(x.kind||''))return 'other';
    // Some mounted drone/tractor stations share this *port display label*.
    // An actual CoPilot name or the seat hardpoint is still unambiguous.
    if(code==='portnameseatcopilot'&&names.some(s=>/^(?:(?:aegs|aegis)?(?:reclaimer|回收者)|(?:anvl|anvil)?(?:carrack|卡拉克)(?:expedition|远征)?)$/.test(s)))return 'other';
    return names.some(s=>separateChair.test(s))?'separate-chair':'copilot'
   }
  }
  if(/\b(?:gunner|turret) (?:left |right )?seat\b|\bseat (?:gunner|turret)\b|^(?:manned |remote )?(?:turret|gunner)(?: \d+)?$|炮手席|炮塔座/.test(n))return 'gunner';
  return 'other'
 }
 // Send a fixed name only when an Ironclad port actually identifies the
 // position. Both rear seats can share one class, so the class gives no side.
 function gunLabel(m){
  const raw=m?.context?.seatName;
  if(!raw)return '';
  const code=compact(raw);
  const port=/^hardpointseat(assault)?remoteturret(left|right)$/.exec(code);
  const rear=code==='drakironcladscitemseatdashboardoperationsassaultrear';
  if(!(port||rear)||!hullNames(m.ship).some(s=>ironclad.test(s)))return '';
  if(rear)return 'Rear Remote Turret';
  return (port[1]?'Rear ':'')+(port[2]==='left'?'Left':'Right')+' Remote Turret'
 }
 function hint(x,ship){
  const kind=stationKind(x,ship);
  return Object.hasOwn(views,kind)?views[kind]:''
 }
 // The presence of a missile rack, missile mode or payload alone is not a seat.
 function tubeConsole(ship){
  const names=[ship?.className,ship?.nameEn,ship?.name,ship?.nameZh].filter(Boolean);
  for(const raw of names){
   const n=String(raw).toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
   if(/^(?:rsi|robertsspaceindustries)?(?:polaris|北极星)$/.test(n))return 'polaris';
   if(/^(?:rsi|robertsspaceindustries)?(?:perseus|英仙座)$/.test(n))return 'perseus';
   if(/^(?:aegs|aegis|aegisdynamics)?(?:idris|伊德里斯)m$/.test(n))return 'idrism'
  }
  return ''
 }
 function role(m){
  if(!seated(m))return '';
  const x=m.context;
  if(combatSeat(x))return 'gunner';
  if(!m.flags?.hasVehicle||!m.ship)return '';
  const kind=stationKind(x,m.ship);
  if(kind==='passenger')return '';
  const seat=views[kind]||'';
  if(seat==='torpedo'&&!tubeConsole(m.ship))return '';
  return seat||(x.role==='PILOT'?'pilot':'')
 }
 function badge(job,english=false){
  const [,label,d]=jobs[job]||jobs.pilot;
  return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="16" cy="16" r="15" opacity=".48" stroke-dasharray="14 9.56"/><path transform="translate(4 4)" d="'+d+'"/></svg><span>'+(english?label:jobs[job][0]+'  /  '+label)+'</span>'
 }
 function welcome(pref,job,en,seed=0){
  if(!pref||pref.mode==='off')return '';
  const nick=String(pref.nickname||'').trim(),seat=jobs[job]?.[0]||'';
  const title=en?({pilot:'Pilot',gunner:'Gunner',captain:'Captain',torpedo:'Torpedo Officer',engineer:'Engineer'}[job]||''):seat;
  const lines=Array.isArray(pref.lines)?pref.lines.filter(Boolean):[];
  if(pref.mode==='custom'&&lines.length){
   const n=seed?Math.imul(((+seed>>>0)^((+seed>>>0)>>>16)),0x9e3779b1)>>>0:Math.floor(Math.random()*4294967296);
   return String(lines[Math.floor(n/4294967296*lines.length)]).replace(/\{(昵称|nickname|席位|role)\}/gi,(_,v)=>/^(昵称|nickname)$/i.test(v)?nick:title).trim().slice(0,100)
  }
  if(pref.mode!=='seat')return '';
  const label=[title,nick].filter(Boolean).join(' ');
  return en?'Welcome aboard'+(label?', '+label:''):'欢迎'+(nick?' '+nick:'')+seat+'登舰'
 }

 // The seat header and the pilot use the very same manufacturer marks. Preserve
 // the image nodes on telemetry updates, so the arrival animation has a target.
 function stationHeader(parent) {
  const tag=(p,kind,cls)=>{const node=document.createElement(kind);node.className=cls;p.append(node);return node};
  const wrap=tag(parent,'div','seat-identity'),mark=tag(wrap,'img','seat-maker'),copy=tag(wrap,'div','seat-copy');
  const maker=tag(copy,'small','seat-yard'),name=tag(copy,'b','seat-name');
  mark.setAttribute('data-seat-brand','');name.setAttribute('data-seat-ship','');mark.hidden=true;
  const course=tag(parent,'div','seat-bearing'),label=tag(course,'small',''),number=tag(course,'strong','');
  let last='';
  const text=(e,s)=>{if(e.textContent!==s)e.textContent=s};
  let labels=null,names=null;
  function fit(){
   if(!labels||!wrap.isConnected||!wrap.clientWidth)return;
   // Captain and pilot share exact model and edition labels, even at a
   // narrow aspect ratio. Measure after the manufacturer emblem is placed.
   name.style.removeProperty('font-size');
   for(const str of new Set([name.title,...names.names])){
    text(name,str);
    if(name.scrollWidth<=name.clientWidth+1)break
   }
   if(name.scrollWidth>name.clientWidth+1){
    text(name,names.last);
    if(name.scrollWidth>name.clientWidth)name.style.fontSize=Math.max(9,parseFloat(getComputedStyle(name).fontSize)*.98*name.clientWidth/name.scrollWidth)+'px'
   }
   maker.style.removeProperty('font-size');
   for(const row of labels.compact){
    text(maker,row);
    if(maker.scrollWidth<=maker.clientWidth+1)return
   }
   text(maker,[labels.first,labels.cap].filter(Boolean).join(' · ')||labels.maker);
   if(maker.scrollWidth>maker.clientWidth)maker.style.fontSize=Math.max(9,parseFloat(getComputedStyle(maker).fontSize)*.98*maker.clientWidth/maker.scrollWidth)+'px'
  }
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(fit).observe(wrap);
  document.fonts?.ready?.then(fit);
  return (ship,angle,k,english,seat)=>{
   const id=[k,ship?.id,ship?.className,ship?.class_name,ship?.nameZh,ship?.zh,ship?.nameEn,ship?.name,ship?.manufacturer,ship?.role,ship?.roleZh,ship?.cargoScu,english,seat].join('/');
   if(last!==id){
    last=id;
    const url=Cockpit.logo(k),brand=Cockpit.brands[k];
    const englishName=brand?.[2]||ship?.manufacturer||'';
    text(maker,!english&&brand?.[1]?[brand[1],englishName].filter(Boolean).join('  /  '):englishName);
    name.style.removeProperty('font-size');text(name,Cockpit.shipName(ship,english));name.title=name.textContent;name.setAttribute('aria-label',name.title);
    name.dataset.long=String(name.textContent.length>25);
    mark.hidden=!url;mark.alt=englishName;wrap.hidden=!ship;
    if(url&&mark.src!==url)mark.src=url;
    if(!url)mark.removeAttribute('src');
    labels=seat==='captain'&&ship&&Cockpit.shipSummary?Cockpit.shipSummary(ship,k,english):null;
    wrap.classList.toggle('seat-captain',!!labels);
    if(labels){
     names=Cockpit.labelChoices(Cockpit.shortNames(ship),english);
     maker.title=labels.compact[0];maker.setAttribute('aria-label',maker.title);fit();
    }else{maker.removeAttribute('title');maker.removeAttribute('aria-label');maker.style.removeProperty('font-size')}
    text(label,english?'SHIP HDG':'舰艏 HDG');
    course.title=english?'Ship heading · not turret azimuth':'整船航向角';
   }
   text(number,FlightStatus.heading(angle));return labels
  }
 }
 return {jobs,hint,stationKind,gunLabel,terminal,role,seated,badge,welcome,tubeConsole,stationHeader}
})();
if(typeof module!=='undefined')module.exports=CrewStation;
