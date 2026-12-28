'use strict';
// Star Latitude. All dimensions are logical pixels of the target content area.
// Placement is stored as a percentage of free travel, never the last monitor's pixels.
const LatitudeLayout=(()=>{
 const expandedD=opts=>opts.titleStyle==='engineering'&&opts.titleWidth>98;
 const maxCard=(style,opts,width)=>width*Math.min(opts.titleWidth/100,style==='original'?1:style==='cinematic'?.48:style==='military'?.46:expandedD(opts)?Math.min(.94,.49+(opts.titleWidth-98)/400):.49);
 const horizontal=(opts,width,dx)=>{
  if(opts.customPlacement||opts.titleStyle==='original')return clamp(dx*opts.titleX/100,0,dx);
  const gutter=width*.065;
  return clamp(opts.titleSide==='right'?dx-gutter:gutter,0,dx);
 };
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 // Reserve the same two columns for both cuts. Measure both strings in the
 // real font, including the Chinese/English prefix and the time caption.
 function pairLayout(box,opts,width,height,partner){
  const peer=box.cloneNode(true)
  peer.removeAttribute('id')
  peer.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
  peer.classList.remove('entering')
  peer.setAttribute('aria-hidden','true')
  Object.assign(peer.style,{position:'absolute',left:'0',top:'0',visibility:'hidden',pointerEvents:'none',translate:'0 0',width:'max-content'})
  peer.querySelector('.location-main').textContent=partner.title
  peer.querySelector('.location-sub').textContent=partner.subtitle||''
  TitleFace.apply(peer,partner,opts)
  const cards=[box,peer]
  box.parentElement.append(peer)
  try{
   let font=Math.min(height/50,width/84)*opts.titleWidth/85
   const maxWidth=maxCard('engineering',opts,width)
   const wide=expandedD(opts)
   let w=0,h=0
   for(let i=0;i<5;i++){
    for(const item of cards){
     item.style.setProperty('font-size',font+'px','important')
     item.style.removeProperty('--film-indent')
     item.style.gridTemplateColumns=wide?'':'max-content max-content'
     item.querySelector('.clock-caption').style.minWidth=''
    }
    const measures=cards.map(item=>{
     const a=item.querySelector(item.dataset.bilingual==='true'?'.location-sub':'.location-main')
     const b=item.querySelector('.clock-caption'),c=item.querySelector('.clock-digits')
     return [a.offsetWidth,b.offsetWidth,c.offsetWidth]
    })
    const cap=Math.max(...measures.map(m=>m[1]))+1
    const col=Math.max(cap,...measures.map(m=>m[0]+1))
    const digits=Math.max(...measures.map(m=>m[2]))+1
    for(const item of cards){
     item.querySelector('.clock-caption').style.minWidth=cap+'px'
     if(!wide)item.style.gridTemplateColumns=[col,digits].map(n=>n+'px').join(' ')
     TitleFace.align(item)
    }
    w=Math.max(...cards.map(c=>Math.max(c.scrollWidth,c.offsetWidth)))
    h=Math.max(...cards.map(c=>Math.max(c.scrollHeight,c.offsetHeight)))
    const scale=Math.min(1,maxWidth/w,height*.94/h)
    if(scale>=.999)break
    font*=scale*.99
   }
   const dx=Math.max(0,width-w),dy=Math.max(0,height-h)
   const x=horizontal(opts,width,dx)
   const y=clamp(dy*opts.titleY/100,0,dy)
   Object.assign(box.style,{translate:'0 0',left:x+'px',top:y+'px'})
   return {x,y,w,h,dx,dy,width,height}
  }finally{peer.remove()}
 }
 // Keep the large place name at its old size and position. Grow only the
 // two identity rows, backing off for a long slogan or a narrow display.
 function fitRoster(box,available){
  if(!box.querySelector('.intel-row:not(.ship-sales)'))return;
  const width=box.getBoundingClientRect().width;
  if(!width)return;
  let scale=1.62;
  for(let n=0;n<5;n++){
    box.style.setProperty('--b-roster',scale+'em');
    const next=box.getBoundingClientRect();
    if(next.width<=width+.05&&next.height<=available)return;
    scale*=Math.min(.987,width/next.width,available/next.height);
    if(scale<=1)break;
  }
  box.style.removeProperty('--b-roster');
 }
 function place(box,opts,width,height,partner=null){
  if(width<1||height<1||box.hidden)return
  const title=box.querySelector('.location-main'),sub=box.querySelector('.location-sub')
  const ratio=opts.titleWidth/85, detail=opts.detailScale/100
  const style=opts.titleStyle, original=style==='original',cinematic=style==='cinematic'
  const compact=cinematic&&box.hasAttribute('data-compact-b')
  if(cinematic){
    box.style.removeProperty('--b-roster')
    // A previous glyph's bearing must not enter scrollWidth when dragging,
    // resizing or changing sides. Realign after measuring the new type.
    for(const n of box.querySelectorAll('.location-main,.location-sub,.intel-label,.task-label'))n.style.removeProperty('--ink-align')
  }
  const maxWidth=maxCard(style,opts,width)
  box.toggleAttribute('data-wide-d',expandedD(opts))
  box.style.removeProperty('--edge-start');box.style.removeProperty('--edge-end')
  box.dataset.long=String(!original&&(Array.from(title.textContent).length>17||Array.from(sub.textContent).length>10))
  box.style.maxWidth='none'
  box.style.gridTemplateColumns=''
  box.style.removeProperty('--film-indent')
  const cap=box.querySelector('.clock-caption');if(cap)cap.style.minWidth=''
  box.style.setProperty('--details',String(detail))
  function base(px){box.style.setProperty('font-size',px+'px','important')}
  function fit(el,w,h){
   if(!el.textContent)return
   el.style.fontSize='100px'
   const size=100*Math.min(w/Math.max(1,el.offsetWidth),h/Math.max(1,el.offsetHeight))
   el.style.fontSize=size+'px'
   if(el.offsetWidth>w)el.style.fontSize=size*w/el.offsetWidth+'px'
  }
  let font=Math.min(height/50,width/84)*ratio
  base(font)
  if(original){
    fit(title,maxWidth,height*.35*ratio)
    fit(sub,Math.min(maxWidth,width*.78*ratio*detail),height*.055*ratio*detail)
    sub.style.marginTop=(height*.0185*ratio)+'px'
  }else{
    title.style.fontSize=sub.style.fontSize=sub.style.marginTop=''
  }
  if(style==='engineering'&&partner)return pairLayout(box,opts,width,height,partner)
  for(let j=0;j<3;j++){
    TitleFace.align(box)
    const f=Math.min(1,maxWidth/Math.max(1,box.scrollWidth,box.offsetWidth),height*.94/Math.max(1,box.scrollHeight,box.offsetHeight))
    if(f>=.999)break
    font*=f*.996;base(font)
    if(original)for(const el of [title,sub])if(el.textContent)el.style.fontSize=(parseFloat(el.style.fontSize)*f*.996)+'px'
  }
  TitleFace.align(box)
  if(compact&&box.offsetWidth>width*.443){
    base(font*width*.442/box.offsetWidth)
  }
  const originalHeight=box.offsetHeight
  if(cinematic&&!compact)fitRoster(box,height*.94)
  const w=box.offsetWidth,h=box.offsetHeight
  const dx=Math.max(0,width-w),dy=Math.max(0,height-h),pinned=style==='military'
  // Preserve the upstream style anchors with custom movement over the whole available frame.
  const custom=opts.customPlacement
  const x=horizontal(opts,width,dx)
  if(cinematic){
   box.style.setProperty('--edge-start',x+'px')
   box.style.setProperty('--edge-end',Math.max(0,dx-x)+'px')
   TitleFace.alignInk(box)
  }
  const y=clamp(!custom&&pinned?height*opts.titleY/100:!custom&&style==='cinematic'?height*opts.titleY/100-originalHeight/2:dy*opts.titleY/100,0,dy)
  box.style.translate='0 0'
  box.style.left=x+'px';box.style.top=y+'px'
  return {x,y,w,h,dx,dy,width,height}
 }
 return {place,clamp}
})();
