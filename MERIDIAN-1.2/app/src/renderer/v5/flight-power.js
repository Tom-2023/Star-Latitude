// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Shared by the SDK command binder, diagnostics and both displays. Preserve raw
// switch readings. A reactor and life support can stay on in a parked ship.
const FlightPower=(()=>{
 function standby(m){
  const x=m?.context,p=x?.power;
  if(!p||p.main!==true||typeof p.engine!=='boolean'||x.landedKnown!==true||m.flags?.landed!==true)return false;
  if(m.quantum?.state==='TRAVELING'||['MINING','SALVAGE'].includes(x.op))return false;
  // A thruster switch alone can latch while all flight buses remain cold.
  // Require the complete parked signature. Missing fields are not "off".
  return p.sensors===false&&p.gravity===false&&p.weapon===false&&
   p.shieldGen===false&&p.emitters===false&&p.shield!==true&&x.lamps?.qdrv==='OFF';
 }
 function supply(m){
  const main=m?.context?.power?.main;
  return typeof main!=='boolean'?undefined:main&&!standby(m);
 }
 function running(m){
  const active=supply(m),engine=m?.context?.power?.engine;
  return typeof active==='boolean'&&typeof engine==='boolean'?active&&engine:undefined;
 }
 function launch(m){
  const p=m?.context?.power;
  if(!p||typeof p.engine!=='boolean')return '';
  if(standby(m)||p.main===false&&p.engine===false)return 'ready';
  if(p.main===true&&!p.engine)return 'engine';
  return p.main===true&&p.engine&&m.flags?.landed===true&&m.context.landedKnown===true?'power':'';
 }
 return {standby,supply,running,launch};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FlightPower;
