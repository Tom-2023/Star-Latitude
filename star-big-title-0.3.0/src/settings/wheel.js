// Only shape discrete vertical wheel notches on the desktop. Leave precise
// streams, horizontal scroll, pinch/zoom, form controls, and accessibility
// navigation to Chromium. No per-scroll measurements outside the event path.
export function installWheel(){
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let active=null,frame=0,nativeUntil=0
 function cancel(){
  if(frame)cancelAnimationFrame(frame)
  frame=0;active=null
 }
 function tick(now){
  frame=0
  if(!active)return
  const a=active,el=a.el
  // A focus jump, a link to a section, a page change or a native scroll wins.
  if(!el.isConnected||Math.abs(el.scrollTop-a.last)>1)return cancel()
  const dt=Math.min(45,Math.max(1,now-a.t))
  a.t=now
  const left=a.to-a.pos
  a.pos=Math.abs(left)<.7?a.to:a.pos+left*(-Math.expm1(-dt/58))
  el.scrollTop=a.pos
  a.last=el.scrollTop
  if(a.pos!==a.to)frame=requestAnimationFrame(tick)
  else active=null
 }
 function wheel(e){
  if(e.defaultPrevented||!e.cancelable||reduce.matches||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return cancel()
  const now=performance.now(),mode=e.deltaMode,y=e.deltaY
  const notch=mode===1&&Number.isInteger(y)||mode===0&&Number.isInteger(y)&&(y%120===0||y%100===0)
  if(!notch||!y||e.deltaX||e.deltaZ){
   nativeUntil=now+280
   return cancel()
  }
  if(now<nativeUntil||e.target.closest?.('select:focus,select[multiple],select[size],option,textarea,input[type=number]:focus,[contenteditable=true],video,audio'))return cancel()
  const dy=mode===1?y*18:y
  for(const el of e.composedPath()){
   if(!(el instanceof HTMLElement))continue
   const style=getComputedStyle(el)
   if(!/^(auto|scroll)$/.test(style.overflowY))continue
   const max=el.scrollHeight-el.clientHeight
   if(max<=0)continue
   const pos=el.scrollTop
   if(active&&(active.el!==el||Math.abs(active.last-pos)>1))cancel()
   if((dy<0&&pos<=0)||(dy>0&&pos>=max)){
    cancel()
    if(style.overscrollBehaviorY!=='auto')return
    continue
   }
   if(active&&(active.to-active.pos)*dy<0)cancel()
   e.preventDefault()
   if(!active)active={el,t:now,pos,to:pos,last:pos}
   active.to=Math.max(0,Math.min(max,active.to+dy))
   if(!frame)frame=requestAnimationFrame(tick)
   return
  }
  cancel()
 }
 for(const root of document.querySelectorAll('#console,body>dialog')){
  root.addEventListener('wheel',wheel,{passive:false})
 }
 for(const type of ['pointerdown','keydown','focusin','visibilitychange'])document.addEventListener(type,cancel,true)
 for(const type of ['blur','resize'])window.addEventListener(type,cancel)
 reduce.addEventListener('change',cancel)
}
