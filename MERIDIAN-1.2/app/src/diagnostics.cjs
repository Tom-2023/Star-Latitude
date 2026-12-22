// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// Local-only support log. Positive selection of typed fields, never a raw object.
const fs=require('node:fs'),path=require('node:path');
function diagnostics(profile,clock=Date.now){
 const file=path.join(profile,'flight-check.jsonl');
 let finger='',count=0,last=0,hz=0;
 const safe=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,55}$/.test(s)?s:undefined;
 function emit(event,detail){
  try{
   if(fs.existsSync(file)&&fs.statSync(file).size>4194304)fs.renameSync(file,file+'.previous');
   fs.appendFileSync(file,JSON.stringify({utc:new Date(clock()).toISOString(),event,...detail})+'\n')
  }catch{}
 }
 // Keep a trace of SDK acceptance and the two *observed* power switches.
 // It is local and passive. Never copy a token, a target or a raw frame.
 let watch=null,serial=0;
 const switches=p=>Object.fromEntries(['main','engine'].filter(k=>typeof p?.[k]==='boolean').map(k=>[k,p[k]]));
 function verdict(type,p,now=clock()){
  if(!watch)return;
  const {seq,from,key,at}=watch;
  emit('power-check',{seq,from,key,type,elapsedMs:Math.max(0,now-at),power:switches(p)});
  if(type!=='main_only')watch=null;
 }
 function observePower(m,now){
  if(!watch)return;
  const p=m.context?.power,w=watch;
  if(!m.flags?.hasVehicle||m.context?.role!=='PILOT'||m.ship?.className!==w.ship||now-w.last>1800||now<w.last){
   verdict('interrupted',null,now);return;
  }
  w.last=now;
  const k=w.key==='engine'?'engine':'main';
  const known=typeof p?.[k]==='boolean'&&typeof w.before[k]==='boolean';
  if(w.key==='ready'){
   if(p?.main===true&&p.engine===true){verdict('changed',p,now);return}
   if(p?.main===true&&p.engine===false&&!w.partial){w.partial=true;verdict('main_only',p,now)}
  }else if(known&&p[k]!==w.before[k]){verdict('changed',p,now);return}
  if(now-w.at>=5500){
   const complete=known&&(w.key!=='ready'||typeof p?.engine==='boolean');
   verdict(!complete?'unobserved':w.key==='ready'&&p.main?'partial':'unchanged',p,now)
  }
 }
 function press(from,key,reply,before,action){
  const entry={from:safe(from),key:safe(key),reply:safe(reply),local:['minclear','markextr','markfrac'].includes(key)};
  if(['ready','power','engine'].includes(key)&&before?.flags?.hasVehicle){
   entry.seq=++serial;entry.power=switches(before.context?.power);
   if(/^v_(flightready|power_(toggle(_thrusters)?|set_(thrusters_)?(on|off)))$/.test(action||''))entry.kind=action;
   if(reply==='OK'){
    verdict('superseded',null);
    const now=clock();
    watch={from:entry.from,key,seq:serial,at:now,last:now,before:entry.power,ship:before.ship?.className};
   }
  }
  emit('action',entry)
 }
 function frame(m){
  count++;
  const x=m.context||{},p=x.power||{},map=m.location?.map,now=clock();
  if(watch)observePower(m,now);
  const gear={kind:safe(x.kind),role:safe(x.role),mode:safe(x.op),locomotion:safe(x.motion),game:safe(x.game),menu:!!x.menuOpen,maker:safe(m.ship?.makerKey),
   landed:m.flags?.landed,vehicle:!!m.flags?.hasVehicle,shipClass:safe(m.ship?.className),system:safe(map?.system),level:safe(map?.level),quantum:safe(m.quantum?.state),
   gear:safe(x.gear),door:safe(x.door),lock:safe(x.doorLock),vtol:safe(x.vtol),coupled:m.flight?.ifcs?.coupled===true,
   qdrive:safe(x.lamps?.qdrv),missile:safe(x.lamps?.misl),buttons:(m.control?.keys||[]).map(safe).filter(Boolean).sort(),
   power:Object.fromEntries(['main','shield','weapon','engine','cooling','life','gravity','sensors','shieldGen','emitters'].filter(k=>typeof p[k]==='boolean').map(k=>[k,p[k]])),
   heads:(m.miningHeads||[]).filter(Number.isInteger),
   fields:['flight.speedMps','flight.radarAltitude','defense.shield','defense.hull','telemetry.serverFps','telemetry.ping','resources.qf','resources.h2','quantum.etaSeconds','quantum.remainingM','vitals.health','vitals.thirst','vitals.hunger','vitals.oxygen'].filter(k=>{const [a,b]=k.split('.');return Number.isFinite(m[a]?.[b])}),
   position:!!map?.place,wallet:!!m.wallet,tracked:!!m.contract?.objective};
  const key=JSON.stringify(gear);
  if(key!==finger||now-last>=15000){
   const ms=now-last;
   if(last&&ms>500)hz=+(count*1000/ms).toFixed(1);
   if(ms>=500||!last){count=0;last=now}
   emit(key===finger?'heartbeat':'state',{hz,...gear});finger=key;
  }
 }
 return {frame,fault(type){if(["renderer","boot","pairing","mining","settings","process"].includes(type))emit("failure",{type})},link(kind){emit('link',{kind:safe(kind)});if(kind!=='connected'){verdict('interrupted',null);finger='';last=count=hz=0}},
  press,
  paired(kind){emit('phone',{kind:safe(kind)})},
  capabilities(names){emit('supported',{listed:names?.length??null,relevant:(names||[]).filter(a=>safe(a)&&/mining|salvag|cool|power|pip|qdrv|quantum|boost|shield|atc|allocat|capacit|mode|flightready|fuel|repair|restock|resupply|service|rearm|maintenan|munition|ammo|refill|replenish|reload/i.test(a))})},
  error(){emit('mapping-error',{})}};
}
module.exports={diagnostics};