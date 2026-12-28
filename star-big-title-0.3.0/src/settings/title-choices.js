// Four local, silent samples. Only the explicit Apply button writes a
// preference. Never call titlePreview(), play a sound or touch the live HUD.
const formats=[
 ['original','A','原版','Original',50,50],
 ['cinematic','B','地点大字','Cinematic',7,45],
 ['military','C','战术简报','Briefing',7,54],
 ['engineering','D','危机字卡','Countdown',2,54]
]
const places=[
 ['ORISON','奥里森','Crusader','十字军','17:42','Crusader Industries'],
 ['LORVILLE','罗威尔','Hurston','赫斯顿','08:16','Hurston Dynamics']
]
const duration=5500
const label=key=>formats.find(row=>row[0]===key)?.[1]||''
export function titleChoices(host,{z,el,read,apply,interact}){
 const profile=read(),reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const mode=['zh','en','both'].includes(profile.mode)?profile.mode:z('zh','en')
 const grid=el(host,'div','ft-tiles')
 grid.setAttribute('role','group')
 grid.setAttribute('aria-label',z('比较地点大字样式','Compare location title styles'))
 let current=label(profile.titleStyle)?profile.titleStyle:'cinematic',chosen=current
 let disposed=false,saving=false,paused=!!profile.lowMemory,shown=false,ready=false,which=0,timer=0
 const previews=formats.map(([id,key,cn,en,x,y])=>{
  const name=z(cn,en),tile=el(grid,'button','ft-tile')
  tile.dataset.format=id
  const title=el(tile,'span','ft-tile-head')
  el(title,'span','ft-letter',key)
  el(title,'span','ft-name',name)
  if(key==='B')el(title,'span','ft-best',z('推荐','Recommended'))
  const check=el(title,'span','ft-check','✓')
  check.setAttribute('aria-hidden','true')
  const frame=el(tile,'span','ft-window')
  frame.setAttribute('aria-hidden','true')
  const plane=el(frame,'span','ft-plane'),box=el(plane,'div','location-group')
  const primary=el(box,'strong','location-main'),secondary=el(box,'div','location-sub')
  el(box,'span','title-clock')
  const settings={
   mode,titleStyle:id,titleX:x,titleY:y,titleSide:'left',customPlacement:false,
   titleWidth:key==='D'?83:85,detailScale:100,titleTiming:'short',
   motionB:profile.motionB||'new',motionC:profile.motionC||'new',hold_cinematic:3,hold_military:3
  }
  tile.onclick=()=>{if(!saving){interact();chosen=id;refresh()}}
  // Use the real title renderer at its native design resolution. Then frame a
  // close-up for each tile. Scaling the virtual viewport keeps typography and
  // timing independent of small windows and device pixel ratios.
  function layout(){
   const w=frame.clientWidth,h=frame.clientHeight
   if(!w||!h||!bounds)return
   const {x,y,w:bw,h:bh}=bounds
   const scale=Math.min(w*(key==='A'?.67:.8)/Math.max(1,bw),h*.74/Math.max(1,bh))
   const left=(w-bw*scale)*(key==='A'?.5:.3)-x*scale,top=(h-bh*scale)*.5-y*scale
   plane.style.transform='translate('+left+'px,'+top+'px) scale('+scale+')'
  }
  let bounds
  function draw(index,animate){
   const [name,zh,body,bodyZh,time,owner]=places[index]
   const card={title:mode==='zh'?zh:name,subtitle:mode==='both'?zh:'',body:mode==='en'?body:bodyZh,time,owner,maker:'RSI'}
   box.classList.remove('entering')
   plane.style.transform='none'
   primary.textContent=card.title;secondary.textContent=card.subtitle
   TitleFace.apply(box,card,settings)
   bounds=LatitudeLayout.place(box,settings,1280,720)
   layout()
   for(const a of plane.getAnimations())a.cancel()
   // Stop an in-progress quantum zoom immediately on pause or motion opt-out.
   if(key==='A')for(const a of box.getAnimations())if(!a.animationName)a.cancel()
   if(!animate)return
   if(key==='B'||key==='C')TitleMotion.play(box,settings)
   else{
    // A and D are held cards in the app. Cross-fade only the *sample*
    // between locations. Preserve A's optional real quantum zoom.
    plane.animate([{opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.92},{opacity:0}],{duration,fill:'both'})
    if(key==='A'&&profile.quantumZoom){
     const ramp=Array.from({length:25},(_,i)=>TitleMotion.zoom(i/24))
     box.animate(ramp.map(({scale,opacity})=>({transform:'scale('+scale+')',opacity})),{duration:TitleMotion.RAMP_MS})
    }
   }
  }
  return {id,tile,draw,layout}
 })
 const tools=el(host,'div','ft-choices')
 const info=el(tools,'output','ft-selection')
 info.setAttribute('aria-live','polite')
 const play=el(tools,'button','quiet ft-cycle')
 const use=el(tools,'button','secondary ft-apply')
 function refresh(message){
  for(const {id,tile} of previews){
   tile.setAttribute('aria-pressed',String(id===chosen))
   tile.disabled=saving
  }
  info.textContent=message||(profile.titlesEnabled===false?
   z('地点大字已关闭，仅保存样式','Titles are off. Only the style is saved.'):
   z('当前 '+label(current)+' · 仅预览','Current '+label(current)+' · Preview only'))
  use.textContent=chosen===current?z('已选 '+label(current),'Using '+label(current)):z('应用 '+label(chosen)+' 款','Apply '+label(chosen))
  use.disabled=saving||chosen===current
 }
 use.onclick=async()=>{
  if(saving||chosen===current||disposed)return
  interact();saving=true;refresh(z('保存中…','Saving…'))
  let ok=false
  try{ok=await apply(chosen)}catch{}
  if(disposed)return
  saving=false
  if(ok){current=chosen;refresh(z('已保存 '+label(current)+' 款','Style '+label(current)+' saved'))}
  else refresh(z('未能保存，请重试','Couldn’t save. Try again.'))
 }
 function loop(){
  clearTimeout(timer)
  if(disposed||!shown||!ready||document.hidden)return
  const animate=!paused&&!reduced.matches
  grid.dataset.place=String(which)
  grid.dataset.playing=String(animate)
  for(const p of previews)p.draw(which,animate)
  play.textContent=reduced.matches?z('下个地点','Next location'):animate?z('暂停预览','Pause preview'):z('循环预览','Loop preview')
  if(animate)timer=setTimeout(()=>{which=(which+1)%places.length;loop()},duration+60)
 }
 play.onclick=()=>{
  interact()
  if(reduced.matches)which=(which+1)%places.length
  else paused=!paused
  loop()
 }
 const resize=new ResizeObserver(()=>{if(!disposed&&shown&&ready)for(const p of previews)p.layout()})
 const visible=new IntersectionObserver(([item])=>{
  if(disposed||item.isIntersecting===shown)return
  shown=item.isIntersecting;sync()
 })
 function sync(){
  if(disposed)return
  clearTimeout(timer)
  if(!shown||document.hidden){
   for(const a of grid.getAnimations({subtree:true}))a.pause()
   return
  }
  loop()
 }
 refresh()
 resize.observe(grid)
 visible.observe(grid)
 reduced.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 document.fonts.ready.then(()=>{if(!disposed){ready=true;loop()}})
 return ()=>{
  disposed=true;clearTimeout(timer)
  visible.disconnect();resize.disconnect()
  reduced.removeEventListener('change',sync)
  document.removeEventListener('visibilitychange',sync)
  for(const a of grid.getAnimations({subtree:true}))a.cancel()
 }
}
