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
 // Reveal complete grapheme clusters in the final layout. The cursor follows the
 // last struck glyph, not the leading edge of a rectangle. No interval survives replay.
 function typeLine(el,from,to){
  if(!el||!el.textContent)return;
  const value=el.textContent;
  const glyphs=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(value),g=>g.segment):Array.from(value);
  if(glyphs.length>240)return;
  const keyTime=glyphs.map((g,i)=>{
   const pause=/\s/.test(g) ? .57:/[,，、。·\-–—.：:/]/.test(g)?1.65:/[0-9]/.test(g) ? .64:/\p{Script=Han}/u.test(g)?1.26:.92;
   return pause*[1.1,.94,1.03,.86,1.13,.92][i%6]
  });
  const fragment=document.createDocumentFragment(),total=keyTime.reduce((a,b)=>a+b,0)||1;
  const unit=Math.min((to-from)/total,(to-from)*.2);let at=from;
  for(let i=0;i<glyphs.length;i++){
   const ch=document.createElement('span');ch.className='brief-key';ch.textContent=glyphs[i];
   ch.style.setProperty('--hit',Math.round(at)+'ms');ch.style.setProperty('--trace',Math.round(Math.min(95,unit*keyTime[i]+18))+'ms');
   fragment.append(ch);at+=unit*keyTime[i]
  }
  el.replaceChildren(fragment)
 }
 function prepare(group,settings,enter){
  const first=group.querySelector('.location-main'),second=group.querySelector('.location-sub');
  for(const el of [first,second])if(el?.querySelector('.brief-key'))el.textContent=el.textContent;
  if(group.dataset.motion!=='new'||settings.titleStyle!=='military')return;
  const ms=1000*enter,both=group.dataset.bilingual==='true'&&second?.textContent;
  const secondLeads=both&&second.offsetTop<=first.offsetTop&&second.offsetLeft<=first.offsetLeft;
  const [lead,tail]=secondLeads?[second,first]:[first,second];
  typeLine(lead,.09*ms,ms*(both ? .59:.82));
  if(both)typeLine(tail,.59*ms,.9*ms)
 }
 function play(group,settings){
  const {enter,hold,out,total}=schedule(settings);
  group.classList.remove('entering');
  group.dataset.motion=settings.titleStyle==='cinematic'?settings.motionB||'classic':settings.titleStyle==='military'?settings.motionC||'classic':'classic';
  if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  if(!enter)return;
  prepare(group,settings,enter);void group.offsetWidth;
  group.style.setProperty('--life',total+'s');
  group.classList.add('entering');
  // Stretch the stationary plateau only. Preserve per-layer choreography on both sides.
  const lo=.4285,hi=.7143;
  for(const animation of group.getAnimations({subtree:true})){
   if(!/^(cardEnvelope|drawTrack|drawRight|fieldSub|briefData|briefMeta|keysOff|stampLanding|softLanding|fieldReveal|briefReveal|subReveal|readoutOpen|fieldLine|missionReveal)$/.test(animation.animationName))continue;
   if(group.dataset.motion!=='new'&&animation.animationName==='drawRight')continue;
   const frames=animation.effect.getKeyframes().map(({computedOffset:p,offset,composite,...frame})=>{
    const elapsed=p<=lo?enter*p/lo:p>=hi?enter+hold+out*(p-hi)/(1-hi):enter;
    return {...frame,offset:Math.max(0,Math.min(1,elapsed/total))};
   });
   animation.effect.setKeyframes(frames);
  }
 }
 // One set of timing constants and one easing curve for the real overlay and editor.
 const RAMP_MS=110*1000/(60*5),FADE_MS=27*1000/(60*5)
 function zoom(progress,duration=RAMP_MS,fadeMs=FADE_MS){
  const p=Math.min(1,Math.max(0,progress)),eased=p**7*(8-7*p),fade=Math.min(1,p*duration/fadeMs)
  return {scale:.01523+(1-.01523)*eased,opacity:fade*fade*(3-2*fade)}
 }
 return {schedule,play,keys,valid,zoom,RAMP_MS,FADE_MS};
})();
if(typeof module!=='undefined')module.exports=TitleMotion;
