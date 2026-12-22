// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// Derive notices from confirmed SDK frames. No raw logs, key state or screen capture.
const mask=(key,a,b)=>a===b||a==null||b==null?'':key+(b?'On':'Off');
const state=(value,on,off)=>value===on?true:value===off?false:undefined;
const alarm=value=>/^(MAJOR|MINOR)_(FLASHING|ON)$/.test(value||'');
function snapshot(m){
 const x=m.context||{}, p=x.power||{};
 return {
  seated:x.motion==='SEATED'?true:['ON_FOOT','EVA'].includes(x.motion)?false:undefined,
  ship:m.flags?.hasVehicle?(m.ship?.className||m.ship?.name):null,
  maker:m.ship?.makerKey,gear:state(x.gear,'DEPLOYED','RETRACTED'),vtol:state(x.vtol,'DEPLOYED','RETRACTED'),
  door:state(x.door,'OPENED','CLOSED'),lock:state(x.doorLock,'LOCKED','UNLOCKED'),
  zone:x.armistice,land:x.landedKnown?m.flags?.landed:undefined,
  lights:x.lights,power:p.main,engine:p.engine,shield:p.shield,weapon:p.weapon,
  esp:m.flight?.ifcs?.esp,assist:m.flight?.ifcs?.proximity,hud:x.hud,coupled:m.flight?.ifcs?.coupled,gsafe:m.flight?.ifcs?.gSafe,mode:m.flight?.masterMode,lamps:x.lamps||{},
  qt:m.quantum?.state
 };
}
function reports(){
 let prev=null,lastAt=0,uid=0,stamp=0,tail=[],recent=new Map(),seq;
 function reset(){prev=null;lastAt=0;tail=[];recent.clear();seq=undefined}
 function push(code,maker,t=Date.now()){
  if(!code||t-(recent.get(code)??-Infinity)<1300)return;
  recent.set(code,t);stamp=Math.max(t,stamp);tail.push({id:stamp+'-'+(++uid),code,maker,t});
 }
 function read(m,raw,now=Date.now()){
  if(now-lastAt>1800||m.context?.game==='FRONT_END'||m.context?.game==='LOADING')reset();
  lastAt=now;
  if(seq!=null&&m.frameSeq===seq)return tail.filter(e=>now-e.t<1450);
  seq=m.frameSeq;
  const next=snapshot(m), emit=code=>push(code,next.maker||prev?.maker,now);
  const events=(raw?.events?.events||[]).map(e=>String(e.type).replace(/^GAME_EVENT_TYPE_ACTOR_/,''));
  if(events.includes('ENTER_SEAT')||(prev?.seated===false&&next.seated===true))emit('seatOn');
  if(events.includes('LEAVE_SEAT')||(prev?.seated===true&&next.seated===false))emit('seatOff');
  if(next.ship&&next.ship===prev?.ship){
    for(const key of ['gear','vtol','door','lock','land','zone','power','engine','shield','weapon','lights','coupled','gsafe','esp','assist','hud']){
      if(next[key]==null&&['gear','vtol'].includes(key)&&['DEPLOYING','RETRACTING'].includes(m.context?.[key]))next[key]=prev[key];
      const value=mask(key,prev[key],next[key]);
      if(value)emit(value);
    }
    if(next.mode&&prev.mode&&next.mode!==prev.mode)emit('mode'+next.mode);
    if(next.qt==='TRAVELING'&&prev.qt&&prev.qt!=='TRAVELING')emit('qtOn');
    if(next.qt==='COOLDOWN'&&prev.qt==='TRAVELING')emit('qtOff');
    for(const key of ['pwr','thr','shld','wpn','cool','radr','qdrv','prox']){
      if(prev.lamps[key]&&prev.lamps[key]!=='UNSPECIFIED'&&!alarm(prev.lamps[key])&&alarm(next.lamps[key]))emit('warning'+key);
    }
  }
  if(prev?.ship&&prev.ship!==next.ship)tail=tail.filter(e=>e.code.startsWith('seat'));
  prev=next;tail=tail.filter(e=>now-e.t<1450).slice(-14);
  return tail.slice();
 }
 return {read,push,reset};
}
module.exports={reports};
