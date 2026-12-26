// Star Latitude · Pilot 04c · adapted for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const {shipProfile}=require('./ship-profile.cjs');
const {solarReading}=require('./solar-time.cjs');
const clockTable=require('./clock-table.cjs');
const {starMap}=require('./star-map.cjs');
const {serviceNavigation}=require('./service-navigation.cjs');
// Extend the incoming telemetry frame with the controls and states needed for automatic routing.
// Keep missing values distinct from known zeros. Never synthesize a time, position or arrival.
function withContext(model,raw){
 const detected=require('../renderer/v5/mining-core.js').match(raw.weapons?.weapons);
 const state=raw.vehicle?.state, actor=raw.actor?.state, inst=state?.flight?.instruments;
 const shorten=(s,prefix)=>typeof s==='string'?s.replace(prefix,''):undefined;
 const lamps={};
 for(const [key,val] of Object.entries(state?.annunciators||{}))
   lamps[key]=shorten(val,'ANNUNCIATOR_STATE_');
 const mode=shorten(state?.masterMode?.mode,'VEHICLE_MASTER_MODE_');
 const f=model.flight, nav=mode==='NAVIGATION';
 f.masterMode=nav?'NAV':mode==='SCM'||mode==='STEALTH'?mode:undefined;
 if(!Number.isFinite(inst?.heading))f.heading=undefined;
 for(const [name,prop] of [['coupled','ifcsCoupled'],['gSafe','ifcsGSafe'],['esp','ifcsEsp'],['proximity','ifcsProximityAssist']]){
   const setting=state?.flight?.settings?.[prop];
   if(!setting||typeof setting.active!=='boolean')f.ifcs[name]=undefined;
   if(name==='coupled'&&typeof setting?.enabled==='boolean')f.ifcs.canCouple=setting.enabled;
 }
 if(!state?.power)for(const s of model.systems)s.online=null;
 if(!raw.actor?.environment)model.vitals.breathable=undefined;
 if(!inst?.boost)f.boost.output=0;
 // Some parked/uninitialized frames emit FLT_MAX (3.4028235e38) for radar altitude.
 // It is finite but not a distance; treating it as metres breaks the bottom readout.
 if(!Number.isFinite(inst?.radarAltitude)||inst.radarAltitude<0||inst.radarAltitude>=1e9)f.radarAltitude=undefined;
 if(!Number.isFinite(inst?.altitude)||Math.abs(inst.altitude)>=1e9)f.altitude=undefined;
 if(model.quantum.remainingM<0)model.quantum.remainingM=null;
 if(state?.quantumTravel?.etaSeconds<0)model.quantum.etaSeconds=null;
 if(!state?.quantumTravel)model.quantum.state=undefined;
 model.contract.id=actor?._contract?.contractId||'';
 // Optional Unix milliseconds. Empty and sentinel values have no countdown.
 const expires=Number(actor?._contract?.endsAtUnixMs)
 const endsAt=Number.isSafeInteger(expires)&&expires>=1000000000000&&expires<=8640000000000000?expires:undefined
 model.telemetry.frameTime=raw.game?.debug?.frameTimeMs;
 model.weapons.available=!!raw.weapons;
 // Return only the information used on the display.
 const {flight,defense,flags,location,resources,systems,quantum,weapons,vitals,telemetry,source,timestamp}=model;
 const title=String(state?.name||'').trim()||String(state?.className||'').replace(/_/g,' ').trim();
 const ship=state?{name:title.slice(0,180),manufacturer:String(state.manufacturer||'').trim().slice(0,100),makerKey:model.ship?.makerKey||'',className:String(state.className||'').slice(0,180)}:null;
 if(ship)Object.assign(ship,shipProfile(ship));
 location.map=starMap(raw.actor?.state?.location?.hierarchy);
 if(location.map)Object.assign(location.map,solarReading(clockTable,location.map.place,location.map.region||location.map.body,model.timestamp||Date.now()));
 location.service=serviceNavigation(ship,location.map,quantum);
 return {miningHeads:detected,flight,defense,flags,location,resources,systems,quantum,weapons,vitals,telemetry,source,timestamp,ship,
   contract:{id:model.contract.id,title:model.contract.title,giver:model.contract.giver,completed:model.contract.completed,total:model.contract.total,objective:model.contract.objective,...(endsAt?{endsAt}:{})},
   frameSeq:raw.header?.sequence==null?undefined:String(raw.header.sequence),
   context:{
    pcHour:new Date(model.timestamp||Date.now()).getHours(),
    menuOpen:raw.game?.menuOpen,
    hud:nav?state?.flight?.settings?.advancedHudEnabledNav:mode==='SCM'?state?.flight?.settings?.advancedHudEnabledScm:undefined,
    lights:state?.lightsEnabled,vtol:shorten(state?.flight?.state?.vtol,'VEHICLE_COMPONENT_DEPLOYMENT_STATE_'),
    power:state?.power?{cooling:state.power.coolers,life:state.power.lifeSupport,gravity:state.power.gravityGenerators,sensors:state.power.sensors,shieldGen:state.power.shieldGenerators,emitters:state.power.shieldEmitters,main:state.power.powerplants,engine:state.power.engines,weapon:state.power.weapons,
     shield:typeof state.power.shieldGenerators==='boolean'&&typeof state.power.shieldEmitters==='boolean'?state.power.shieldGenerators&&state.power.shieldEmitters:undefined}:undefined,
    missileKnown:!!lamps.misl&&lamps.misl!=='UNSPECIFIED',
    game:shorten(raw.game?.state,'GAME_STATE_'),
    motion:shorten(actor?.locomotion,'ACTOR_LOCOMOTION_STATE_'),
    role:shorten(actor?.crewRole,'ACTOR_CREW_ROLE_'),
    op:shorten(actor?.operatorMode,'ACTOR_OPERATOR_MODE_'),
    turret:!!raw.turret,
    seatName:typeof actor?.seatName==='string'?actor.seatName.trim().slice(0,80):undefined,
    kind:shorten(state?.type,'VEHICLE_TYPE_'),
    transformation:shorten(state?.flight?.state?.transformation,'VEHICLE_COMPONENT_DEPLOYMENT_STATE_'),
    gear:shorten(state?.flight?.state?.gear,'VEHICLE_COMPONENT_DEPLOYMENT_STATE_'),
    door:shorten(state?.doors?.openState,'DOOR_OPEN_STATE_'),doorLock:shorten(state?.doors?.lockState,'DOOR_LOCK_STATE_'),
    armistice:actor?.location?.armisticeZone,landedKnown:!!state?.flight?.state,lamps
   }}
}
module.exports={withContext};
