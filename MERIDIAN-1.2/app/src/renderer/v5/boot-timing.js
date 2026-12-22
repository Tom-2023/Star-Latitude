// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// Shared by the live host and the local preview. Size is from the public ship catalogue.
const BootTiming=(()=>{
 function range(ship){
  const n=[ship?.name,ship?.nameEn,ship?.className,ship?.nameZh].join(' ');
  for(const [re,lo,hi] of [[/guardian[\s_-]*mx|守护者\s*MX/i,4580,4580],[/\bodin\b|_odin|奥丁/i,10000,15000],[/javelin|标枪/i,8000,10000],[/idris|伊德里斯/i,6000,8000],[/polaris|北极星|corsair|海盗船/i,4000,5000],[/890\s*jump/i,6000,8000],[/600i/i,4500,5500],[/400i/i,3600,4600],[/aurora|极光/i,3000,4000]])if(re.test(n))return [lo,hi];
  // Presentation timing only. Pad class is a reference from the catalogue, not the live ATC assignment.
  const len=Number(ship?.lengthM),valid=Number.isFinite(len)&&len>0&&len<3000;
  const pad=String(ship?.padType||'').toUpperCase();
  const size=String(ship?.size||'').toLowerCase();
  const metrics={XS:[3000,300,0,14],S:[3150,450,12,33],M:[3600,550,32,70],L:[4150,950,70,130],XL:[5100,3100,128,380]};
  const byLength=len<14?'XS':len<33?'S':len<70?'M':len<130?'L':'XL';
  const grade=metrics[pad]?pad:valid?byLength:({capital:'XL',large:'L',medium:'M',snub:'XS',small:'S'}[size]||'S');
  const [base,spread,low,high]=metrics[grade];
  const ratio=valid?Math.max(0,Math.min(1,(len-low)/(high-low))):.35;
  const luxury=ship?.makerKey==='orig'||ship?.code==='orig';
  const first=Math.round((base+ratio*spread+(luxury?220:0))/50)*50;
  return [first,first+(grade==='XL'?1500:1000)];
 }
 function duration(ship,r=Math.random()){
  const [lo,hi]=range(ship);return Math.round(lo+Math.max(0,Math.min(1,Number.isFinite(r)?r:.5))*(hi-lo));
 }
 function session(){
  let who='',ms=0,at=0;const prev=new Map();
  function set(model,time){
   const key=model?.flags?.hasVehicle&&(model.ship?.className||model.ship?.name)||'';
   if(who!==key){
    who=key;at=time;ms=key?duration(model.ship):0;
    if(key){const last=prev.get(key);if(last)ms=Math.max(last-2000,Math.min(last+2000,ms));prev.set(key,ms)}
   }
   if(key){model.bootMs=ms;model.bootAt=at}
  }
  return {set,clear(){who='';at=ms=0}};
 }
 return {range,duration,session}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=BootTiming;
