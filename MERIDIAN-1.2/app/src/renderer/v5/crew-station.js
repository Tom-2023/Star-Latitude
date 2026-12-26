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
 function hint(x){
  if(x?.motion!=='SEATED')return '';
  if(terminal(x))return 'engineer';
  if(x.role!=='CREW')return '';
  if(hints.some(([id])=>id===x.specialist))return x.specialist;
  const n=String(x.seatName||'').slice(0,80).replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
  if(/(?:^|\W|_)(?:passenger|bunk|ladder|toilet|bed|co[\W_]?pilot)(?=[^a-z]|$)|乘客|床位|副驾/.test(n))return '';
  const hits=hints.filter(([,rule])=>rule.test(n));return hits.length===1?hits[0][0]:''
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
  if(x.op==='TURRET'||x.role==='GUNNER'||(x.turret===true&&x.role!=='PILOT'&&x.motion==='SEATED'))return 'gunner';
  if(!m.flags?.hasVehicle||!m.ship)return '';
  const seat=hint(x);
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
 return {jobs,hint,terminal,role,seated,badge,welcome,tubeConsole,stationHeader}
})();
if(typeof module!=='undefined')module.exports=CrewStation;
