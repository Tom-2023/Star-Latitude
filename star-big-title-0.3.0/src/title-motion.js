'use strict';
// Shared exact duration in the main process, overlay, settings and demo.
const TitleMotion=(()=>{
 const styles=['original','cinematic','military','engineering'];
 const keys=styles.map(s=>'hold_'+s);
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=30;
 function schedule(settings){
  const style=settings?.titleStyle||'original',animated=style==='cinematic'||style==='military',long=settings?.titleTiming==='long';
  const key='hold_'+style,candidate=settings?.[key];
  const hold=valid(candidate)?candidate:animated?5:3;
  const enter=animated?(long?3:1.5):0,out=animated?(long?2:1):0;
  return {key,hold,enter,out,total:enter+hold+out};
 }
 function play(group,settings){
  const {enter,hold,out,total}=schedule(settings);
  group.classList.remove('entering');void group.offsetWidth;
  if(!enter)return;
  group.style.setProperty('--life',total+'s');
  group.classList.add('entering');
  // Stretch the stationary plateau only. Preserve per-layer choreography on both sides.
  const lo=.4285,hi=.7143;
  for(const animation of group.getAnimations({subtree:true})){
   if(!/^(cardEnvelope|drawTrack|fieldReveal|briefReveal|subReveal|readoutOpen|fieldLine|missionReveal)$/.test(animation.animationName))continue;
   const frames=animation.effect.getKeyframes().map(({computedOffset:p,offset,composite,...frame})=>{
    const elapsed=p<=lo?enter*p/lo:p>=hi?enter+hold+out*(p-hi)/(1-hi):enter;
    return {...frame,offset:Math.max(0,Math.min(1,elapsed/total))};
   });
   animation.effect.setKeyframes(frames);
  }
 }
 return {schedule,play,keys,valid};
})();
if(typeof module!=='undefined')module.exports=TitleMotion;
