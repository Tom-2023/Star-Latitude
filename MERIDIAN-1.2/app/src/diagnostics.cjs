// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const CrewStation=require('./renderer/v5/crew-station.js');
const FlightPower=require('./renderer/v5/flight-power.js');
// Local-only support log. Positive selection of typed fields, never a raw object.
const fs=require('node:fs'),path=require('node:path');
function diagnostics(profile,clock=Date.now,batched=false){
 const file=path.join(profile,'flight-check.jsonl');
 let finger='',count=0,last=0,hz=0;
 const safe=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,55}$/.test(s)?s:undefined;
 const {sampler}=require('./frame-health.cjs');
 const perf=sampler(emit);
 // Keep live game transitions off synchronous filesystem calls. The queue is
 // bounded, single-writer and drained on quit. Test clocks can opt out.
 let pending=[],inflight=null,timer,lag=0,deadline=0,watchTimer;
 function pump(){
  clearTimeout(timer);timer=null;
  if(inflight||!pending.length)return;
  const data=pending.splice(0,128).join('');
  inflight=(async()=>{
   const st=await fs.promises.lstat(file).catch(e=>{if(e.code!=='ENOENT')throw e});
   if(st&&!st.isFile())return;
   if(st?.size>4194304)await fs.promises.rename(file,file+'.previous');
   await fs.promises.appendFile(file,data,{mode:0o600});
  })().catch(()=>{}).finally(()=>{inflight=null;if(pending.length)pump()});
 }
 async function flush(){do{pump();await inflight}while(inflight||pending.length)}
 function close(){clearInterval(watchTimer);return flush()}
 if(batched){
  deadline=clock()+250;
  watchTimer=setInterval(()=>{const t=clock();lag=Math.max(lag,t-deadline);deadline=t+250},250);
  watchTimer.unref?.();
 }
 function emit(event,detail){
  try{
   const row=JSON.stringify({utc:new Date(clock()).toISOString(),event,...detail})+'\n';
   if(batched){
    if(pending.length>1024)pending.splice(0,128);
    pending.push(row);
    if(!timer&&!inflight){timer=setTimeout(pump,180);timer.unref?.()}
    return;
   }
   if(fs.existsSync(file)&&fs.statSync(file).size>4194304)fs.renameSync(file,file+'.previous');
   fs.appendFileSync(file,row);
  }catch{}
 }
 let gate=null;
 function reportGate(type,state,now=clock()){
  if(!gate)return;
  const {key,from,seq,at,before,kind}=gate;
  const door=safe(state?.door),lock=safe(state?.doorLock);
  emit('door-check',{seq,from,key,type,kind,before,door,lock,elapsedMs:Math.max(0,now-at)});
  gate=null;
 }
 function checkGate(m,now){
  if(!gate)return;
  const x=m.context||{};
  if(!m.flags?.hasVehicle||x.role!=='PILOT'||gate.ship!==m.ship?.className||now-gate.last>1800||now<gate.last){
   reportGate('interrupted',null,now);return
  }
  gate.last=now;
  const value=gate.key==='lock'?x.doorLock:x.door;
  const final=gate.key==='lock'?['LOCKED','UNLOCKED']:['OPENED','CLOSED'];
  const target=gate.key==='doorclose'?'CLOSED':gate.key==='dooropen'?'OPENED':null;
  if(final.includes(value)&&value!==gate.before&&(!target||value===target)){reportGate('changed',x,now);return}
  if(now-gate.at>=5500)reportGate(final.includes(value)?'unchanged':'unobserved',x,now)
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
  const value=k==='main'?FlightPower.supply(m):p?.engine;
  const known=typeof value==='boolean'&&typeof w.before[k]==='boolean';
  if(w.key==='ready'){
   if(FlightPower.running(m)===true){verdict('changed',p,now);return}
   if(value===true&&p.engine===false&&!w.partial){w.partial=true;verdict('main_only',p,now)}
  }else if(known&&value!==w.before[k]){verdict('changed',p,now);return}
  if(now-w.at>=(w.key==='ready'&&value===true&&p?.engine!==true?12000:5500)){
   const complete=known&&(w.key!=='ready'||typeof p?.engine==='boolean');
   verdict(!complete?'unobserved':w.key==='ready'&&value?'partial':'unchanged',p,now)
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
    watch={from:entry.from,key,seq:serial,at:now,last:now,before:{...entry.power,main:FlightPower.supply(before)},ship:before.ship?.className};
   }
  }
  if(['door','lock','dooropen','doorclose','doortoggle'].includes(key)&&before?.flags?.hasVehicle){
   entry.seq=++serial;
   entry.before=safe(key==='lock'?before.context?.doorLock:before.context?.door);
   if(/^v_(?:toggle_all_door(?:s|locks)|(?:open|close|un)?lock_all_doors|(?:open|close)_all_doors)$/.test(action||''))entry.kind=action;
   if(reply==='OK'){
    reportGate('superseded');
    const at=clock();
    gate={...entry,at,last:at,ship:before.ship?.className};
   }
  }
  emit('action',entry)
 }
 function frame(m,debug){
  count++;
  const x=m.context||{},p=x.power||{},map=m.location?.map,now=clock();
  if(watch)observePower(m,now);
  if(gate)checkGate(m,now);
  if(batched||debug)perf.frame(m,debug,now,lag);
  if(lag>0)lag=0;
  const gear={kind:safe(x.kind),role:safe(x.role),mode:safe(x.op),locomotion:safe(x.motion),game:safe(x.game),menu:!!x.menuOpen,maker:safe(m.ship?.makerKey),
   stationNamed:!!x.seatName,stationKind:CrewStation.stationKind(x,m.ship)||'none',stationView:CrewStation.role(m)||'none',engineeringTerminal:CrewStation.terminal(x),
   landed:m.flags?.landed,vehicle:!!m.flags?.hasVehicle,shipClass:safe(m.ship?.className),system:safe(map?.system),level:safe(map?.level),quantum:safe(m.quantum?.state),
   gear:safe(x.gear),door:safe(x.door),lock:safe(x.doorLock),vtol:safe(x.vtol),coupled:m.flight?.ifcs?.coupled===true,
   standby:FlightPower.standby(m),pwr:safe(x.lamps?.pwr),thr:safe(x.lamps?.thr),radar:safe(x.lamps?.radr),qdrive:safe(x.lamps?.qdrv),missile:safe(x.lamps?.misl),buttons:(m.control?.keys||[]).map(safe).filter(Boolean).sort(),
   power:Object.fromEntries(['main','shield','weapon','engine','cooling','life','gravity','sensors','shieldGen','emitters'].filter(k=>typeof p[k]==='boolean').map(k=>[k,p[k]])),
   heads:(m.miningHeads||[]).filter(Number.isInteger),
   fields:['flight.speedMps','flight.radarAltitude','flight.altitude','defense.shield','defense.hull','telemetry.serverFps','telemetry.ping','resources.qf','resources.h2','quantum.etaSeconds','quantum.remainingM','vitals.health','vitals.thirst','vitals.hunger','vitals.oxygen'].filter(k=>{const [a,b]=k.split('.');return Number.isFinite(m[a]?.[b])}),
   walkingArea:safe(m.location?.walkingArea),portEvidence:safe(m.location?.port?.source),armistice:x.armistice===true,position:!!map?.place,wallet:!!m.wallet,tracked:!!m.contract?.objective};
  const key=JSON.stringify(gear);
  if(key!==finger||now-last>=15000){
   const ms=now-last;
   if(last&&ms>500)hz=+(count*1000/ms).toFixed(1);
   if(ms>=500||!last){count=0;last=now}
   emit(key===finger?'heartbeat':'state',{hz,...gear});finger=key;
  }
 }
 // Only fixed reason codes. Never log the raw SDK message, endpoint or account.
 const linkTypes=new Map([['LINK TIMEOUT','stream_timeout'],['STREAM ENDED','stream_ended'],
  ['GAME THROTTLING','throttled'],['WAITING FOR GAME','unavailable'],['LINK ERROR','stream_error']]);
 return {frame,flush,close,fault(type){if(["renderer","boot","pairing","mining","settings","process"].includes(type))emit("failure",{type})},link(kind,label){
  emit('link',{kind:safe(kind),type:linkTypes.get(label)});
  if(kind!=='connected'){verdict('interrupted',null);reportGate('interrupted');perf.reset();finger='';last=count=hz=0}
 },
  press,
  paired(kind){emit('phone',{kind:safe(kind)})},
  capabilities(names){emit('supported',{listed:names?.length??null,relevant:(names||[]).filter(a=>safe(a)&&/coupl|mobiglas|countermeasure|remote_turret|staggered_fire|gimbals_state|light_amplification|magnified|door|mining|salvag|cool|power|pip|qdrv|quantum|boost|shield|atc|allocat|capacit|mode|flightready|fuel|repair|restock|resupply|service|rearm|maintenan|munition|ammo|door|refill|replenish|reload/i.test(a))})},
  error(){emit('mapping-error',{})}};
}
module.exports={diagnostics};
