// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Send only inputs read by the instrument. Never forward raw game, account, host or profile objects.
const CrewStation=require('./renderer/v5/crew-station.js');
const GroundRoster=require('./renderer/v5/ground-roster.js');
const {active:gunner,seatTitle}=require('./renderer/v5/fire-control.js');
// Send only a role token or a standard fire-control label. A named passenger
// must clear a previous captain view, but their arbitrary label stays local.
function projectSeat(m){
 const x=m.context,detail={};
 if(CrewStation.terminal(x))detail.engineeringTerminal=true;
 const hint=CrewStation.hint(x,m.ship);
 if(hint)detail.specialist=hint;
 else if(x?.seatName){
  // A seat can arrive before the role and vehicle channels. Retain a
  // display-only classification for that gap. Do not forward the label,
  // change the actual role, or authorize an operation.
  const tag=x.motion==='SEATED'&&x.game==='IN_GAME'?GroundRoster.seatTag(x.seatName):'';
  detail.stationKind=CrewStation.stationKind(x,m.ship)==='passenger'?'passenger':tag||'other';
 }
 if(gunner(m)||hint==='gunner'){
  const label=CrewStation.gunLabel(m)||String(x?.seatName||'').trim().slice(0,80);
  // seatTitle changes only recognised English names and known directions.
  if(label&&(seatTitle(label,false)!==label||/^(?:前|后|左舷?|右舷?|上方?|下方?|背部|腹部|遥控|远程|有人){0,4}(?:炮塔|炮手席|炮位)(?: ?#?[0-9]{1,3})?$/.test(label)))detail.seatName=label;
 }
 return detail
}
const pick=(o,names)=>Object.fromEntries(names.split(' ').flatMap(key=>{
 const v=o?.[key];
 if(typeof v==='boolean'||Number.isFinite(v))return [[key,v]];
 if(typeof v==='string')return [[key,v.slice(0,180)]];
 return [];
}));
const legData=leg=>leg?pick(leg,'progress partial seconds km kmps spentPct projectedPct completed held'):undefined;
const array=(v,n=96)=>Array.isArray(v)?v.slice(0,n):[];
// Only a matched local table for the currently displayed contract. The
// reference index, source keys, installation path and account never leave
// the host. Refresh an unchanged table at a low rate after a reconnect.
function projectContractReference(){
 let previous,lastId,lastTitle,refRevision=0,sentAt=0,payload
 const names=new Set(['category','region','hostile','loadout','investigator','risk','system'])
 const states=new Set(['loading','unavailable','marked','pool','related','ambiguous','facts'])
 const takeRows=rows=>array(rows,84).filter(x=>typeof x==='string'&&x.length<=111)
 function copy(r){
  if(!states.has(r?.state))return
  const d={state:r.state}
  if(Number.isSafeInteger(r.stamp)&&r.stamp>0)d.stamp=r.stamp
  if(r.credit===true)d.credit=true
  if(Number.isSafeInteger(r.rep)&&r.rep>=0&&r.rep<=999999)d.rep=r.rep
  if(r.fields)d.fields=array(r.fields,5).filter(p=>Array.isArray(p)&&p.length===2&&names.has(p[0])&&typeof p[1]==='string'&&p[1].length<=48).map(p=>p.slice())
  if(r.rows)d.rows=takeRows(r.rows)
  if(r.variants)d.variants=array(r.variants,6).filter(x=>typeof x?.where==='string'&&x.where.length<=40).map(x=>({where:x.where,rows:takeRows(x.rows)}))
  return JSON.stringify(d).length<=14000?d:{state:'unavailable'}
 }
 return c=>{
  if(c.reference!==previous||lastId!==c.id||lastTitle!==c.title){
   refRevision++;sentAt=0
   previous=c.reference;lastId=c.id;lastTitle=c.title
   payload=previous&&lastTitle?copy(previous):undefined
  }
  if(!payload)return
  const now=Date.now()
  if(sentAt&&now>=sentAt&&now-sentAt<3500)return {refRevision}
  sentAt=now
  return {refRevision,reference:payload}
 }
}
function gauges(){
 const reference=projectContractReference();
 let last=null,revision=0;
 return m=>{
  const c=m.contract||{};
  if(last!==c.id){revision++;last=c.id}
  const pods=m.weapons?.countermeasures;
  const values=array(m.defense?.faces,8);
  const seat=projectSeat(m),x=m.context,liveGunner=gunner(m);
  // A turret seat may precede gunner control. Project the current weapon
  // names only while a real seat and this frame's list are present. Keep
  // turret settings and all permission checks tied to actual control.
  const awaiting=!liveGunner&&seat.specialist==='gunner'&&m.flags?.hasVehicle===true&&
   x?.game==='IN_GAME'&&x.menuOpen===false&&x.motion==='SEATED'&&!m.flags?.onFoot&&
   ['CREW','UNSPECIFIED'].includes(x.role)&&['INACTIVE','UNSPECIFIED'].includes(x.op)&&
   m.weapons?.available===true&&!!m.ship;
  const named=(liveGunner||awaiting)&&m.weapons?.available!==false;
  return {
   source:'live',...pick(m,'frameSeq timestamp bootMs bootAt'),
   ship:m.ship?pick(m.ship,'name nameZh nameEn manufacturer makerKey role cargoScu size padType lengthM deckKit'):null,
   miningHeads:array(m.miningHeads,8).filter(n=>Number.isInteger(n)&&n>=0&&n<14),
   flags:pick(m.flags,'hasVehicle landed shieldPowered onFoot spooled'),
   reports:array(m.reports,14).map(z=>pick(z,'id code maker t')),
   context:{...seat,power:pick(m.context?.power,'main engine shield weapon cooling life gravity sensors shieldGen emitters'),...pick(m.context,'lastTool pcHour hud lights vtol game role motion op turret kind gear door doorLock armistice landedKnown menuOpen missileKnown'),
    lamps:pick(m.context?.lamps,'misl prox pwr thr shld cool qdrv wpn radr hit')},
   flight:{...pick(m.flight,'speedMps heading masterMode altitude radarAltitude vsi gForce gPeak'),
    boost:pick(m.flight?.boost,'engaged critical output reserves'),ifcs:pick(m.flight?.ifcs,'coupled canCouple gSafe cruise esp proximity')},
   resources:pick(m.resources,'h2 qf boost'),
   quantum:{...pick(m.quantum,'dest state etaSeconds remainingM calibration spool travelProgress'),leg:legData(m.quantum?.leg),lastLeg:legData(m.quantum?.lastLeg)},
   vitals:pick(m.vitals,'health oxygen hunger thirst heartRate bodyTemp gravity pressure envTemp breathable'),
   defense:{...pick(m.defense,'shield hull'),faces:values.every(Number.isFinite)?values:[]},
   systems:array(m.systems).map(z=>pick(z,'online')),
   location:{walkingArea:['public','hangar'].includes(m.location?.walkingArea)?m.location.walkingArea:undefined,port:m.location?.port?pick(m.location.port,'name zh stationId source'):undefined,localService:!!m.location?.localService,service:m.location?.service?{...pick(m.location.service,'name nameZh distanceM quality docking refuel berth checkPad referenceOnly'),pads:array(m.location.service.pads,6).filter(v=>['XS','S','M','L','XL'].includes(v))}:null,hierarchy:[m.location?.map?.system,m.location?.map?.body,m.location?.map?.region,m.location?.map?.site,m.location?.map?.place].filter(z=>typeof z==='string').map(z=>z.slice(0,70)),map:m.location?.map?pick(m.location.map,'system body place zh level region city site stationId time timeBasis phase gate entryGate origin originName originZh destination destName destZh progress'):null,...pick(m.location,'jurisdiction')},
   weapons:{...pick(m.weapons,'available groupIndex preset staggeredFire'),...(liveGunner?pick(m.weapons,'lightAmplification gimbalsLocked useLagPips useSinglePips precisionLines useFadingPips magnifiedUi fallbackConvergenceDistance'):{}),list:array(m.weapons?.list).map(z=>pick(z,named?'name powered ready preset':'powered ready preset')),
    countermeasures:array(pods).map(z=>pick(z,'type amount'))},
   ...(m.cargoBrief?{cargoBrief:pick(m.cargoBrief,'scope v current active visit due reason')}:{ }),
   contract:{id:c.id?String(revision):'',...pick(c,'title giver completed total objective'),
    // A negative state must survive ID redaction. Never forward the original ID or status text.
    ...(c.active===false||c.tracked===false||c.accepted===false||c.finished===true||c.completed===true||
     c.id&&/^[0-]*$/.test(String(c.id).trim())||/^(?:cancelled|canceled|failed|abandoned|completed|offered|expired|untracked)$/i.test(c.status||'')?{active:false}:{}),
    ...(Number.isSafeInteger(c.briefSeq)&&c.briefSeq>0&&Number.isSafeInteger(c.trackedMs)&&c.trackedMs>=0&&c.trackedMs<=60000?{briefSeq:c.briefSeq,trackedMs:c.trackedMs}:{}),...(Number.isSafeInteger(c.endsAt)?{endsAt:c.endsAt}:{}),...reference(c)},
   wallet:m.wallet&&/^-?\d{1,20}$/.test(m.wallet.total)?{...pick(m.wallet,'total at start rowCount'),rows:array(m.wallet.rows,100).filter(a=>Array.isArray(a)&&a.length===3&&Number.isFinite(a[0])&&a.slice(1).every(v=>/^-?\d{1,21}$/.test(v)))}:undefined,
   telemetry:pick(m.telemetry,'fps ping serverFps packetLoss frameTime debugAvailable')
  }
 }
}
function hardware(data){
 return pick(data,'cpuLoadPct gpuLoadPct mem cpuTempC gpuTempC gpuPowerW cpuPowerW memUsedGB memTotalGB gpuMemoryUsedMB gpuMemoryTotalMB gpuFanPct')
}
module.exports={gauges,hardware};
