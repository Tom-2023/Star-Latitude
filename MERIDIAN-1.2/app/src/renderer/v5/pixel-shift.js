// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// One physical-pixel step per axis. Keep backgrounds, alignment tools and QR codes fixed.
(()=>{
 if(window.LatitudeShift)return;
 const points=[[0,0],[1,0],[2,1],[3,2],[2,3],[1,3],[0,2],[-1,2],[-2,1],[-3,0],[-3,-1],[-2,-2],[-1,-3],[0,-2],[1,-2],[2,-1],[2,0],[1,1],[0,1],[-1,0],[-1,-1],[0,0],[1,-1],[2,-2],[2,-3],[1,-3],[0,-3],[-1,-2],[-2,-1],[-2,0],[-3,1],[-2,2],[-1,3],[0,3],[1,2],[0,1]];
 const root=document.documentElement,pointers=new Set();
 let index=0,interval=0,settleUntil=0;
 function render(){
  const dpr=Math.max(.25,window.devicePixelRatio||1),[x,y]=points[index];
  root.style.setProperty('--sl-dx',x/dpr+'px');root.style.setProperty('--sl-dy',y/dpr+'px');
 }
 function tick(){
  if(!interval||document.hidden||pointers.size||performance.now()<settleUntil||
    document.activeElement?.matches('input,textarea,select,[contenteditable=true]')||
    document.querySelector('#titles:not([hidden]).scene,.control-pad:not([hidden]),.ship-boot:not([hidden]),.exit-advisory:not([hidden]),.missile-warning:not([hidden]),.seat-transfer:not([hidden])'))return;
  index=(index+1)%points.length;render();
 }
 function enable(value){
  if(value&&!interval){interval=window.setInterval(tick,80000);root.dataset.microShift='on';render()}
  if(!value&&interval){clearInterval(interval);interval=0;index=0;render();delete root.dataset.microShift}
 }
 addEventListener('pointerdown',e=>pointers.add(e.pointerId),true);
 for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{pointers.delete(e.pointerId);settleUntil=performance.now()+2500},true);
 addEventListener('blur',()=>pointers.clear());
 addEventListener('resize',()=>{if(interval)render()},{passive:true});
 window.LatitudeShift={enable};
})();