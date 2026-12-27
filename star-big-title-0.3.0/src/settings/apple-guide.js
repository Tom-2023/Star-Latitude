// Muted local recording. Circles are positioned relative to the 448×960
// phone view. The iPad share menu moves, so keep its instructions separate.
export function showAppleGuide(aside,z){
 const slides=[
  [0,.4,'扫配对码','Scan the pairing QR',60,56.7],
  [1.78,2.31,'Safari 共享','Share in Safari',62.2,94.4],
  [3.39,4.04,'添加到主屏幕','Add to Home Screen',12.1,72.9],
  [4.94,5.31,'打开网页 App　添加','Web app · Add',88.1,11],
  [6.17,6.82,'主屏幕点星纬','Open Star Latitude',61.6,58.7],
  [9.94,10.46,'关闭竖排锁定','Unlock rotation',18.4,38.3],
  [11.38,13.94,'横放设备','Turn sideways']
 ]
 aside.classList.add('sl-ios')
 aside.innerHTML='<div class="ios-steps"><div class="ios-holder"><div class="ios-screen"><video src="ios-steps.webm" muted playsinline preload="auto" disablepictureinpicture></video><i aria-hidden="true"></i></div></div><div class="ios-choices"></div></div><div class="ios-transport"><button type="button"></button><strong data-live></strong></div>'
 const player=aside.querySelector('video'),toggle=aside.querySelector('.ios-transport button'),spot=aside.querySelector('i')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let step=-1,disposed=false,frame,automatic=!reduced,stuck=false
 const rows=slides.map(([,at,title,name],index)=>{
  const b=document.createElement('button');b.type='button'
  b.textContent=z(title,name);b.dataset.num='0'+(index+1)
  b.onclick=()=>{
   automatic=false;player.pause();player.currentTime=at;update(index)
  }
  aside.querySelector('.ios-choices').append(b);return b
 })
 player.ariaLabel=z('iPhone 从扫码到横屏操作演示','Scan, add to Home Screen and rotate on iPhone')
 player.muted=true;player.playbackRate=.7
 function label(){
  toggle.textContent=player.ended||player.currentTime>=14.98?z('↻ 重播','↻ Replay'):player.paused?z('▷ 继续','▷ Play'):z('Ⅱ 暂停','Ⅱ Pause')
 }
 function update(index){
  if(disposed||step===index)return
  step=index
  rows.forEach((b,k)=>b.setAttribute('aria-current',k===index?'step':'false'))
  const [,,,,x,y]=slides[index]
  spot.hidden=!x
  if(x){spot.style.left=x+'%';spot.style.top=y+'%'}
  aside.classList.toggle('turn',index===6)
  label()
 }
 function tick(){
  if(disposed)return
  const t=player.currentTime
  update(Math.max(0,slides.findLastIndex(line=>line[0]<=t)))
  spot.hidden=!slides[step][4]||(step===0&&t>1.17)||(step===4&&t>7.45)||(step===5&&t>10.7)
 }
 function follow(){
  cancelAnimationFrame(frame)
  tick()
  if(!disposed&&!player.paused&&!player.ended)frame=requestAnimationFrame(follow)
 }
 function run(){if(!disposed&&!document.hidden&&!stuck)player.play().catch(()=>{if(!disposed)label()})}
 player.onloadedmetadata=()=>{if(!disposed){if(automatic)run();else if(!player.currentTime)player.currentTime=.4}}
 player.onplay=()=>{label();follow()}
 player.onpause=()=>{cancelAnimationFrame(frame);label()}
 player.onended=()=>{automatic=false;tick();label()}
 player.onseeked=tick
 player.onerror=()=>{if(!disposed){stuck=true;toggle.textContent=z('演示不可用','Video unavailable');toggle.disabled=true;spot.hidden=true}}
 toggle.onclick=()=>{
  automatic=player.paused||player.ended
  if(!automatic)player.pause()
  else{if(player.currentTime>=14.98)player.currentTime=0;run()}
 }
 function visibility(){if(document.hidden)player.pause();else if(automatic&&!player.ended)run()}
 document.addEventListener('visibilitychange',visibility)
 update(0)
 return ()=>{
  disposed=true;cancelAnimationFrame(frame);player.pause()
  document.removeEventListener('visibilitychange',visibility)
 }
}