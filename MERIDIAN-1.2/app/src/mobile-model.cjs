// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Send only inputs read by the instrument. Never forward raw game, account, host or profile objects.
const CrewStation=require('./renderer/v5/crew-station.js');
const {active:gunner}=require('./renderer/v5/fire-control.js');
const pick=(o,names)=>Object.fromEntries(names.split(' ').flatMap(key=>{
 const v=o?.[key];
 if(typeof v==='boolean'||Number.isFinite(v))return [[key,v]];
 if(typeof v==='string')return [[key,v.slice(0,180)]];
 return [];
}));
const array=(v,n=96)=>Array.isArray(v)?v.slice(0,n):[];
function gauges(){
 let last=null,revision=0;
 return m=>{
  const c=m.contract||{};
  if(last!==c.id){revision++;last=c.id}
  const pods=m.weapons?.countermeasures;
  const values=array(m.defense?.faces,8);
  return {
   source:'live',...pick(m,'frameSeq timestamp bootMs bootAt'),
   ship:m.ship?pick(m.ship,'name nameZh nameEn manufacturer makerKey role cargoScu size padType lengthM deckKit'):null,
   miningHeads:array(m.miningHeads,8).filter(n=>Number.isInteger(n)&&n>=0&&n<14),
   flags:pick(m.flags,'hasVehicle landed shieldPowered onFoot spooled'),
   reports:array(m.reports,14).map(z=>pick(z,'id code maker t')),
   context:{...(CrewStation.terminal(m.context)?{engineeringTerminal:true}:{}),...(CrewStation.hint(m.context)?{specialist:CrewStation.hint(m.context)}:{}),...(gunner(m)?pick(m.context,'seatName'):{}),power:pick(m.context?.power,'main engine shield weapon cooling life gravity sensors shieldGen emitters'),...pick(m.context,'lastTool pcHour hud lights vtol game role motion op turret kind gear door doorLock armistice landedKnown menuOpen missileKnown'),
    lamps:pick(m.context?.lamps,'misl prox pwr thr shld cool qdrv wpn radr hit')},
   flight:{...pick(m.flight,'speedMps heading masterMode altitude radarAltitude vsi gForce gPeak'),
    boost:pick(m.flight?.boost,'engaged critical output reserves'),ifcs:pick(m.flight?.ifcs,'coupled gSafe cruise esp proximity')},
   resources:pick(m.resources,'h2 qf boost'),
   quantum:pick(m.quantum,'dest state etaSeconds remainingM calibration spool'),
   vitals:pick(m.vitals,'health oxygen hunger thirst heartRate bodyTemp gravity pressure envTemp breathable'),
   defense:{...pick(m.defense,'shield hull'),faces:values.every(Number.isFinite)?values:[]},
   systems:array(m.systems).map(z=>pick(z,'online')),
   location:{walkingArea:['public','hangar'].includes(m.location?.walkingArea)?m.location.walkingArea:undefined,port:m.location?.port?pick(m.location.port,'name zh stationId source'):undefined,localService:!!m.location?.localService,service:m.location?.service?{...pick(m.location.service,'name nameZh distanceM quality docking refuel berth checkPad referenceOnly'),pads:array(m.location.service.pads,6).filter(v=>['XS','S','M','L','XL'].includes(v))}:null,hierarchy:[m.location?.map?.system,m.location?.map?.body,m.location?.map?.region,m.location?.map?.site,m.location?.map?.place].filter(z=>typeof z==='string').map(z=>z.slice(0,70)),map:m.location?.map?pick(m.location.map,'system body place zh level region city site stationId time timeBasis phase gate entryGate origin destination destName destZh progress'):null,...pick(m.location,'jurisdiction')},
   weapons:{...pick(m.weapons,'available groupIndex preset staggeredFire'),...(gunner(m)?pick(m.weapons,'lightAmplification gimbalsLocked useLagPips useSinglePips precisionLines useFadingPips magnifiedUi fallbackConvergenceDistance'):{}),list:array(m.weapons?.list).map(z=>pick(z,gunner(m)?'name powered ready preset':'powered ready preset')),
    countermeasures:array(pods).map(z=>pick(z,'type amount'))},
   contract:{id:c.id?String(revision):'',...pick(c,'title giver completed total objective')},
   wallet:m.wallet&&/^-?\d{1,20}$/.test(m.wallet.total)?{...pick(m.wallet,'total at start rowCount'),rows:array(m.wallet.rows,100).filter(a=>Array.isArray(a)&&a.length===3&&Number.isFinite(a[0])&&a.slice(1).every(v=>/^-?\d{1,21}$/.test(v)))}:undefined,
   telemetry:pick(m.telemetry,'fps ping serverFps packetLoss frameTime')
  }
 }
}
function hardware(data){
 return pick(data,'cpuLoadPct gpuLoadPct mem cpuTempC gpuTempC gpuPowerW cpuPowerW memUsedGB memTotalGB')
}
module.exports={gauges,hardware};
