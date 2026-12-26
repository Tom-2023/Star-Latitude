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
 // Keep the original warning entirely intact. Acknowledgement hides that
 // element and lights a different, empty, pointer-transparent perimeter.
 const edge=document.createElement('div');
 edge.className='sl-hull-perimeter';edge.hidden=true;
 edge.setAttribute('aria-hidden','true');document.body.append(edge);
 let active=false,acknowledged=false,ship='',incident=0
 const mute=document.createElement('button')
 mute.className='sl-evac-mute'
 mute.type='button';mute.hidden=true
 mute.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.8"><path d="M11 4 6 9H3v6h3l5 5z M16 9l6 6m0-6-6 6"/></svg><span></span>'
 root.append(mute)
 function syncAlarm(){
  mute.hidden=!incident||!active||acknowledged
  if(mute.hidden)return
  const en=(window.latitudePrefs?.language==='en'||document.documentElement.lang==='en')
  const name=en?'Silence this alarm':'本次静音'
  if(mute.lastElementChild.textContent!==name)mute.lastElementChild.textContent=name
 }
 window.monitor?.onEvacuation?.(id=>{incident=Number.isSafeInteger(id)&&id>0?id:0;syncAlarm()})
 mute.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation()
  if(!mute.hidden&&incident)void window.monitor?.silenceAlarm?.(incident)
 })
 function dismiss(event){
  if(!active||acknowledged||root.hidden||mute.contains(event.target))return;
  event.preventDefault();event.stopImmediatePropagation();
  acknowledged=true;root.hidden=true;edge.hidden=false;syncAlarm()
 }
 root.addEventListener('click',dismiss,true);
 root.addEventListener('pointerdown',e=>e.stopPropagation());
 root.addEventListener('pointerup',e=>e.stopPropagation());
 document.addEventListener('keydown',e=>{
  if(!e.repeat&&['Escape','Enter',' '].includes(e.key))dismiss(e)
 },true);
 function nextActive(model,stale){
  const hull=model?.defense?.hull;
  const valid=!stale&&model?.flags?.hasVehicle===true&&Number.isFinite(hull)&&hull>=0&&hull<=100;
  return valid&&(active?hull<15:hull<=10)
 }
 function update(model,stale,steady){
  const hull=model?.defense?.hull;
  const id=[model?.ship?.className,model?.ship?.name,model?.demoRun].join('|');
  if(ship!==id){active=acknowledged=false;ship=id}
  active=nextActive(model,stale);
  if(!active)acknowledged=false;
  root.hidden=!active||acknowledged;
  edge.hidden=!active||!acknowledged;
  edge.dataset.steady=String(!!steady);
  root.dataset.steady=String(!!steady);
  if(active){const text='船体完整度 / HULL  '+Math.round(hull)+'%';if(percent.textContent!==text)percent.textContent=text}
  syncAlarm()
  return active
 }
 return {update,nextActive}
})();
