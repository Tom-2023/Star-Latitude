// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const {records}=require('../renderer/v5/station-guide.js');
const stations=new Map(records.map(row=>[row.id,row]));
// Only the service strip may use this history. It never changes the current map,
// arrival events, destination, service compatibility or the real ATC command.
function portContext(){
 let saved=null,last=0,flown=0;
 function reset(){saved=null;last=0;flown=0}
 function update(m,now){
  const l=m.location,x=m.context||{},map=l?.map;
  if(!l)return;
  delete l.port;
  if(x.game!=='IN_GAME'||m.quantum?.state==='TRAVELING'||x.motion==='EVA'){
   reset();return
  }
  if(last&&(now<last||now-last>3000))reset();
  if(saved&&map?.system&&saved.system!==map.system)reset();
  const delta=last?now-last:0;last=now;
  const st=stations.get(map?.stationId);
  const exact=l.service?.quality==='onsite'?l.service:null;
  const place=map?.site||map?.place||'';
  const city=/^(?:area ?18|riker memorial spaceport|orison|lorville|levski|new babbage|grim ?hex|teasa spaceport|august dunlow spaceport|new babbage interstellar spaceport)$/i.test(map?.city||place);
  const named=!!place&&/\b(station|gateway|spaceport|harbor|orbituary|checkmate|grim ?hex|baijini|port tressler|refueling|patch city|rat.s nest|endgame|dudley)\b|空间站|星门站|空港/i.test(place);
  if(map?.system&&(st||exact||city||named)){
   const name=st?.en||exact?.name||map.city||place;
   saved={system:map.system,body:map.body,id:st?.id,name,zh:st?.zh||exact?.nameZh||(name===place?map.zh:''),at:now};
   flown=0;
  }else if(saved){
   // A positive new location wins over a cached station. Hangar sub-rooms and
   // elevator transitions may only report a system, even while still parked.
   if((map?.body&&saved.body&&map.body!==saved.body)||
      (map?.site&&!/hangar|pad |elevator|lobby|landing bay|机库|大厅|电梯/i.test(map.site)))return reset();
   const parked=m.flags?.landed&&x.landedKnown;
   if(m.flags?.hasVehicle&&!parked&&Number.isFinite(m.flight?.speedMps))flown+=Math.abs(m.flight.speedMps)*delta/1000;
   // These are expiry bounds for a last-seen label, never ATC range claims.
   if(flown>20000||now-saved.at>(parked?1800000:240000))return reset();
  }
  if(saved)l.port={name:saved.name,zh:saved.zh,stationId:saved.id,source:saved.at===now?'current':'recent'};
 }
 return {update,reset};
}
module.exports={portContext};
