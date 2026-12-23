// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// One record per second, plus seat transitions and stream stalls.
// Numeric allowlist only. Do not persist a debug frame or a shard identifier.
const numeric=['clientFps','frameMs','mainMs','renderMs','gpuMs','pingMs','lossPct',
 'serverFps','serverMaxMs','serverHitches','gapMs','panelLagMs','intervalMs','samples'];
function sampler(emit){
 let prev=0,start=0,gap=0,count=0,seat=null,peak=0;
 const record=(out,key,v)=>{
  if(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<1e9)out[key]=Math.round(v*10)/10;
 };
 function frame(m,dbg,t,lag=0){
  if(m.context?.game!=='IN_GAME'||m.context.menuOpen){reset();return}
  if(prev&&t<prev)reset();
  const dt=prev?t-prev:0;
  prev=t;
  gap=Math.max(gap,dt);peak=Math.max(peak,lag);count++;
  const next=m.flags?.hasVehicle===true;
  const change=seat!=null&&seat!==next;
  if(!change&&start&&t-start<1000&&dt<500)return;
  const values={type:change?next?'seat-enter':'seat-exit':dt>=500?'stream-gap':start?'interval':'start',
    vehicle:next,debug:!!dbg,intervalMs:start?t-start:0,samples:count,gapMs:gap,panelLagMs:Math.round(peak)};
  const net=dbg?.network,srv=dbg?.server;
  for(const [k,n] of Object.entries({clientFps:dbg?.fps??m.telemetry?.fps,frameMs:dbg?.frameTimeMs,
    mainMs:dbg?.mainThreadMs,renderMs:dbg?.renderThreadMs,gpuMs:dbg?.gpuMs,pingMs:net?.pingMs??m.telemetry?.ping,
    lossPct:net?.packetLossPercent??m.telemetry?.packetLoss,serverFps:srv?.fps??m.telemetry?.serverFps,
    serverMaxMs:srv?.maxFrameTimeMs,serverHitches:srv?.hitchCount}))record(values,k,n);
  emit('performance',values);
  start=t;seat=next;count=gap=peak=0;
 }
 function reset(){prev=start=gap=count=peak=0;seat=null}
 return {frame,reset};
}
module.exports={sampler,numeric};
