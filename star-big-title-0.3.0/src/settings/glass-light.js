// Reflect in screen coordinates. The planet and Eason publish coordinates from
// the frames already being rendered. These small transparent patches never
// read screen pixels and have no animation loop when their source is at rest.
const moving=matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active)')
const nodes='button:not(:disabled),md-switch,md-slider,select,input,summary,.ea-glint,.vc-toggle i,.sl-switch,#alerts button[role=switch] i,.fl-options'
const controls='button,md-filled-button,md-outlined-button,md-text-button,md-icon-button,md-switch,md-slider,select,input:not([type=hidden]),textarea,summary,a[href],[role=button],[role=switch],.sl-switch'
const shells='#hero,.connect-card,.outputs,.vc-section,.fl-block,#sl-rec,.deck-preview,.dk-face,#rail,.display-grid>section,.aw-global,.aw-list,.title-column,.walk-stage,dialog,.sl-plate'
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n))
// The rear orbit crosses the planetary limb over a small illuminated
// crescent. Use the same penumbra for the point, its trail and its reflection.
export function orbitLight(x,y,radius){
 if(y>=0)return 1
 const a=clamp((Math.hypot(x,y)-radius+3)/17,0,1)
 return a*a*(3-2*a)
}
let engine
export function emitWave(canvas,shift,v,tint){
 engine?.wave(canvas,shift,v,tint)
}
export function opticalLight(){
 if(engine)return engine
 const html=document.documentElement
 const eligible=()=>html.dataset.lowMemory!=='on'&&html.dataset.skin==='glass'&&!moving.matches&&!document.hidden
 const patches=[]
 function patch(key,width,height){
  const canvas=document.createElement('canvas')
  canvas.ariaHidden='true';canvas.className='sl-reflected';canvas.dataset.source=key
  const ctx=canvas.getContext('2d')
  let x0,y0,ratio=0,drawWidth,drawHeight,parent,open=false,clip,until=0
  function start(x,y,owner){
   const dialog=owner?.closest('dialog[open]')
   // The orbit and voice sources share the article's native scroll transform.
   // The pointer stays in viewport coordinates and is cleared on scroll.
   const article=!dialog&&key!=='pointer'&&owner?.closest('#workspace')
   const host=dialog||article||document.body
   if(host!==parent){
    parent=host;parent.append(canvas)
    canvas.style.removeProperty('transform')
    canvas.style.removeProperty('left');canvas.style.removeProperty('top')
   }
   const win=host===document.body?null:host.getBoundingClientRect()
   const d=Math.min(devicePixelRatio,document.documentElement.dataset.lowMemory==='on'?.80:1.5)
   const w=article?Math.min(width,article.clientWidth):width
   const h=article?Math.min(height,article.clientHeight):height
   if(ratio!==d||w!==drawWidth||h!==drawHeight){
    ratio=d;drawWidth=w;drawHeight=h;canvas.width=w*d;canvas.height=h*d
    canvas.style.width=w+'px';canvas.style.height=h+'px'
   }
   // Round once in content coordinates, even at fractional display scaling.
   const left=article?win.left+article.clientLeft-article.scrollLeft:win?.left||0
   const top=article?win.top+article.clientTop-article.scrollTop:win?.top||0
   let dx=Math.round(x-left-w*.5),dy=Math.round(y-top-h*.5)
   if(article){
    // Shift the patch inwards, never extend the workspace's scroll range.
    dx=clamp(dx,0,article.clientWidth-w)
    if(dy+h>article.clientHeight){
     const pane=owner.closest('.scene')
     const bottom=pane?Math.max(article.clientHeight,Math.floor(pane.getBoundingClientRect().bottom-top)):article.clientHeight
     dy=Math.min(dy,bottom-h)
    }
   }
   x0=left+dx;y0=top+dy
   if(article){
    // Native view timelines track layout coordinates, not translated pixels.
    // Clamp in CSS too: the viewport can shrink between two planet frames.
    canvas.style.left='clamp(0px,'+dx+'px,100% - '+w+'px)'
    canvas.style.top=dy+'px'
   }else canvas.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
   if(!open){open=true;canvas.hidden=false}
   ctx.setTransform(d,0,0,d,0,0)
   ctx.clearRect(0,0,width,height)
   ctx.translate(-x0,-y0)
   // Let the scrollport clip its own children. A painted viewport clip would
   // leave a blank strip when a previously hidden edge comes back into view.
   clip=!article&&owner?.closest('#workspace,#rail')
   if(clip){
    const b=clip.getBoundingClientRect()
    ctx.save();ctx.beginPath();ctx.rect(b.left,b.top,b.width,b.height);ctx.clip()
   }
  }
  function light(x,y,size,strength,tone,boxes,point=false){
   if(!ctx||strength<=.001)return
   const halo=(x,y,size,color,alpha)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color);g.addColorStop(.29,color+'a7');g.addColorStop(1,color+'00')
    ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2)
   }
   for(const box of boxes){
    const {left:l,top:t,right:r,bottom:b,width:w,height:h,rad}=box
    if(w<8||h<5||l>x0+width||r<x0||t>y0+height||b<y0||x>r+size||x<l-size||y>b+size||y<t-size)continue
    const nearX=clamp(x,l,r),nearY=clamp(y,t,b)
    const d=Math.hypot(x-nearX,y-nearY)
    if(d>=size)continue
    const power=strength
    if(power<.012)continue
    const inside=d===0,dx=(x-(l+r)*.5)/Math.max(w,1),dy=(y-(t+b)*.5)/Math.max(h,1)
    const widthSpot=point?34:clamp(size*.54,49,130)
    // Evaluate the same four edges on both sides of a crossing. Switching
    // normals exactly at the boundary made the other three highlights pop.
    const normals=[[l,nearY,1,0],[r,nearY,-1,0],[nearX,t,0,1],[nearX,b,0,-1]]
    ctx.save();ctx.beginPath();ctx.roundRect(l+.65,t+.65,w-1.3,h-1.3,Math.min(rad,h*.5,w*.5));ctx.clip()
    const edge=(px,py,hue,weight,thick)=>{
     const g=ctx.createRadialGradient(px,py,0,px,py,widthSpot)
     g.addColorStop(0,hue);g.addColorStop(.34,hue+'be');g.addColorStop(1,hue+'00')
     ctx.globalAlpha=Math.min(1,power*weight);ctx.lineWidth=thick;ctx.strokeStyle=g;ctx.stroke()
    }
    for(const [px,py,u,v]of normals){
     const delta=Math.hypot(px-x,py-y)
     const amp=Math.max(0,1-delta/(point?64:size))**1.27
     if(amp*power<.003)continue
     const a=px-u*2+dx*5,c=py-v*2+dy*5
     // An inner coloured return offset from the outer specular reflection.
     edge(a+u*5,c+v*5,tone,amp*.26,8)
     edge(a,c,'#ffffff',amp*.95,2.8)
     edge(a+u*1.5+8*v,c+v*1.5-8*u,tone,amp*.79,1.6)
     ctx.save();ctx.translate(px+u*6,py+v*6);ctx.scale(u?.23:1,v?.23:1)
     halo(0,0,widthSpot,tone,Math.min(.29,power*.3*amp));ctx.restore()
    }
    if(point&&inside){
     // Soft moving reflection inside the glass; no free-floating pointer halo.
     ctx.save();ctx.translate(x+dx*3,(t+b)*.5+dy*3)
     ctx.scale(1,Math.min(1,h/68))
     halo(0,-19,45,tone,.18*power)
     ctx.restore()
    }
    ctx.restore()
   }
  }
  const finish=()=>{if(clip)ctx.restore()}
  function hide(){canvas.hidden=true;open=false}
  hide()
  const api={start,light,finish,hide,clear(){if(!open)return;hide()}}
  patches.push(api)
  return api
 }
 const sphere=patch('orbit',626,492),assistant=patch('voice',616,250),cursor=patch('pointer',166,158)
 const rect=(e,b=e.getBoundingClientRect())=>{
  const style=getComputedStyle(e)
  return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height,
   rad:e.matches('md-switch,.sl-switch,md-slider,input[type=range]')?b.height*.5:parseFloat(style.borderTopLeftRadius)||0}
 }
 const sourceBox=(c,w,h)=>{
  const r=c.getBoundingClientRect(),scale=Math.min(r.width/w,r.height/h)
  return [r.x+(r.width-w*scale)/2,r.y+(r.height-h*scale)/2,scale]
 }
 let pointer,over,alpha=0,pressed=0,target=0,anim=0,stamp=0
 let glintStamp=0
 const wash=()=>html.dataset.glassChoice==='violet'?'#dbc4ff':html.dataset.glassChoice==='planet'?'#ffd9a8':html.dataset.tone==='graphite'?'#d0e5ff':'#b0f4ff'
 const edges=(scene,x,y,radius)=>{
  const rows=[]
  const article=scene.closest('#workspace')
  const roots=article?[article.querySelector(':scope>.page-head')]:[scene.closest('dialog[open]')||scene]
  const sceneBody=article?.querySelector(':scope>.scene:not([hidden])')
  if(sceneBody?.id==='connect')roots.push(sceneBody)
  // Do not paint a fixed or sticky header onto the scrolling pane.
  for(const host of roots){
   if(!host||['fixed','sticky'].includes(getComputedStyle(host).position))continue
   for(const el of host.querySelectorAll(nodes+','+shells)){
    if(el.classList.contains('ea-wake')||el.closest('[hidden]'))continue
    const r=el.getBoundingClientRect()
    if(!r.width||x-r.right>radius||r.left-x>radius||y-r.bottom>radius||r.top-y>radius)continue
    rows.push(rect(el,r))
    if(rows.length>30)break
   }
  }
  return rows
 }
 function orbit(layer,t){
  // Follow the already capped planet clock. A second, incommensurate
  // throttle used to miss every other animation frame (about 10 Hz).
  if(!eligible()||!layer.closest('#connect:not([hidden])')){sphere.clear();return}
  const [l,top,k]=sourceBox(layer,540,280)
  if(!k){sphere.clear();return}
  const a=.4*t+3.63,cx=l+278*k,cy=top+148*k
  const x=cx+67*Math.cos(a)*k,y=cy+62*Math.sin(a)*k
  // Anchor the patch to the planet rather than the moving sun; otherwise
  // either satellite can leave the patch before its highlight has faded.
  const boxes=edges(layer,cx,cy,313)
  sphere.start(cx,cy,layer)
  sphere.light(x,y,205,.98,wash(),boxes)
  // Use the same orbit, inclination and occlusion as the two satellites.
  for(let i=0;i<2;i++){
   const angle=i?2.54-t*.21:-.58+t*.38
   const u=(i?199:217)*Math.cos(angle),v=(i?51:60)*Math.sin(angle)
   const gain=orbitLight(u,v,110)
   if(!gain)continue
   const px=l+(278+u*.9336+v*.35836)*k,py=top+(148-u*.35836+v*.9336)*k
   sphere.light(px,py,105,.89*gain,i?'#ffc788':'#dbfaff',boxes)
  }
  sphere.finish()
 }
 function wave(el,shift,level,tint){
  if(!eligible()||level<=.006){assistant.clear();return}
  const now=performance.now()
  if(now-glintStamp<49)return
  glintStamp=now
  const r=el.getBoundingClientRect()
  if(!r.width){assistant.clear();return}
  const y=r.y+r.height*.52,x=r.x+r.width*.5
  const boxes=edges(el,x,y,345)
  assistant.start(x,y,el)
  for(const [i,u] of [[0,-.32],[2,0],[4,.32]])assistant.light(x+(u+shift)*r.width,y,127,(.48+level*.37)*Math.min(1,level*8),tint[i],boxes)
  assistant.finish()
 }
 function stopCursor(){
  if(anim)cancelAnimationFrame(anim)
  anim=alpha=target=pressed=stamp=0;over=pointer=null;cursor.clear()
 }
 function follow(now){
  anim=0
  if(!eligible()||!over?.isConnected||!pointer||over.closest('[inert],[hidden],[disabled],[aria-disabled=true]'))return stopCursor()
  const dt=Math.min(.041,(now-(stamp||now-16))/1000);stamp=now
  alpha+=(target-alpha)*(1-Math.exp(-dt*(target?25:22)))
  if(alpha<.018&&!target)return stopCursor()
  const {x,y}=pointer,box=rect(over)
  const {left:l,right:r,top:t,bottom:b}=box
  const radius=Math.min(box.rad,box.width*.5,box.height*.5)
  const dx=x-clamp(x,l+radius,r-radius),dy=y-clamp(y,t+radius,b-radius)
  if(dx*dx+dy*dy>radius*radius)return stopCursor()
  cursor.start(x,y,over)
  cursor.light(x,y,81,alpha*(pressed?.94:.75),wash(),[box],true)
  cursor.finish()
  if(Math.abs(alpha-target)>.014)anim=requestAnimationFrame(follow)
 }
 const next=()=>{if(!anim)anim=requestAnimationFrame(follow)}
 function leave(){if(!target)return;target=pressed=0;if(over)next()}
 function move(e){
  if(!eligible()||e.pointerType==='touch')return stopCursor()
  const hot=e.target.closest?.(controls)
  if(!hot||hot.matches('.ea-wake,:disabled,.fl-periods button')||hot.closest('[inert],[disabled],[aria-disabled=true]'))return leave()
  if(over!==hot){alpha=0;stamp=0}
  over=hot;pointer={x:e.clientX,y:e.clientY};target=1;pressed=e.buttons?1:0;next()
 }
 function clear(){stopCursor();for(const p of patches)p.clear()}
 document.addEventListener('pointermove',move,{passive:true})
 document.addEventListener('pointerdown',move,{passive:true})
 document.addEventListener('pointerup',move,{passive:true})
 document.addEventListener('pointerout',e=>{if(over&&!over.contains(e.relatedTarget))leave()},{passive:true})
 document.addEventListener('pointercancel',stopCursor,{passive:true})
 window.addEventListener('resize',stopCursor,{passive:true})
 document.documentElement.addEventListener('pointerleave',leave)
 window.addEventListener('blur',stopCursor)
 document.addEventListener('visibilitychange',clear)
 document.addEventListener('scroll',stopCursor,{passive:true,capture:true})
 moving.addEventListener('change',clear)
 // A preference refresh can reassign an unchanged data attribute. Keep
 // continuous reflections alive, and re-tint the current control in place.
 new MutationObserver(()=>{
  if(!eligible())clear()
  else if(pointer&&target)next()
 }).observe(html,{attributes:true,attributeFilter:['data-skin','data-tone','data-glass-choice','data-low-memory']})
 return engine={orbit,wave,leaveOrbit:sphere.clear}
}
