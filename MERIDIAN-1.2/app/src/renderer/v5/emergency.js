// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// The game exposes overall hull health as a percentage, but not an ejection event.
const EmergencyWarning=(()=>{
 const root=document.createElement('div');
 root.className='emergency-warning';root.hidden=true;
 root.setAttribute('role','alert');
 const upper=document.createElement('div');upper.className='tape';
 const lower=document.createElement('div');lower.className='tape bottom';
 const message=document.createElement('div');message.className='message';
 const heading=document.createElement('strong');
 const symbol=document.createElement('span');symbol.textContent='⚠︎';
 heading.append(symbol,'WARNING');
 const instruction=document.createElement('div');instruction.className='instruction';instruction.textContent='紧急弹射';
 const percent=document.createElement('div');percent.className='percent';
 message.append(heading,instruction,percent);root.append(upper,message,lower);document.body.append(root);
 let active=false;
 function nextActive(model,stale){
  const hull=model?.defense?.hull;
  const valid=!stale&&model?.flags?.hasVehicle===true&&Number.isFinite(hull)&&hull>=0&&hull<=100;
  return valid&&(active?hull<15:hull<=10)
 }
 function update(model,stale,steady){
  const hull=model?.defense?.hull;
  active=nextActive(model,stale);
  root.hidden=!active;
  root.dataset.steady=String(!!steady);
  if(active){const text='船体完整度 / HULL  '+Math.round(hull)+'%';if(percent.textContent!==text)percent.textContent=text}
  return active
 }
 return {update,nextActive}
})();
