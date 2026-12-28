import {emitWave} from './glass-light.js'
// The wave responds to assistant states. No microphone or offscreen capture.
const tau=Math.PI*2
const colors={
 mist:['#6199d5','#47b8cb','#ad99ce','#e09396','#eeb679'],
 violet:['#9e9ef5','#b8bcfa','#ddcbff','#dbb9ef','#9fcfef'],
 graphite:['#505f74','#7e93a1','#d2d6db','#9c9ba8','#747b8a'],
 planet:['#76baff','#c5f4ff','#ffdabd','#ff9967','#fcd6aa'],
 orbit:['#1aa789','#6fe1f9','#d0fbff','#4cb5d4','#30e6c8'],
 briefing:['#468ac1','#95d3ee','#ffac56','#ffdc88','#8ccbee']
}
export function resonance(el,signal){
 const ctx=el.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if(!ctx)return ()=>{}
 const bar=el.closest('#sl-eason')
 let settleUntil=0,awake=false,last=0,time=0,heat=0,frame=0,idle=0,watching=false,w,h,dpr,dirty=true,turn=0,target=0
 const skin=()=>{const d=document.documentElement.dataset
  if(d.skin!=='glass')return d.skin||'orbit'
  return d.glassChoice==='auto'?(d.tone==='graphite'?'graphite':'mist'):d.glassChoice||'mist'}
 // Seed once so changes of size, color and response level never teleport motes.
 const field=Array.from({length:88},(_,i)=>({
  seed:(i*.6180339887+.081)%1,side:i%2?-1:1,depth:((i+12)*.41421356)%1,
  rate:.054+.045*((i*.75488)%1),phase:i*1.77,center:(i*.347621%1)*1.68-.84
 }))
 const slide=e=>{
  if(reduced.matches)return
  const r=el.getBoundingClientRect()
  target=Math.min(1,Math.max(-1,(e.clientX-r.left)/r.width*2-1))
 }
 el.parentElement.addEventListener('pointermove',slide)
 el.parentElement.addEventListener('pointerleave',()=>target=0)
 function animate(ms){
  frame=0
  if(document.hidden||!watching)return
  const on=bar?.dataset.phase!=='idle'
  if(on!==awake){awake=on;settleUntil=ms+840}
  if(!awake&&ms>settleUntil){last=0;heat=0;emitWave(el,0,0,null);return}
  const mode=skin(),isDark=document.documentElement.dataset.tone==='graphite'||mode==='orbit'||mode==='briefing'
  const dt=Math.min(.056,(ms-(last||ms))/1000);last=ms
  const level=awake?signal():0
  heat=reduced.matches?level:heat+(level-heat)*(1-Math.exp(-7*dt))
  turn=reduced.matches?0:turn+(target-turn)*(1-Math.exp(-5*dt))
  if(!reduced.matches)time+=dt*(.69+.91*heat)
  if(dirty||dpr!==devicePixelRatio){
   dpr=devicePixelRatio
   w=el.clientWidth;h=el.clientHeight
   if(!w||!h)return
   el.width=Math.ceil(w*dpr);el.height=Math.ceil(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)
   dirty=false
  }
  const t=time,cx=w/2,cy=h/2,C=colors[mode]||colors.orbit
  // The glints follow the crest's spectrum. A light core stays visible
  // against the mist background without introducing a dark star.
  const glow=mode==='mist'?['#87d7ff','#84f8ff','#f0d7ff','#ffd1d2','#ffe0a1']:
   mode==='graphite'?['#b4d4fa','#ceecff','#f9fdff','#e7ddff','#c6d7ed']:C
  ctx.clearRect(0,0,w,h)
  ctx.save();ctx.translate(cx,cy)
  function haze(x,y,rx,ry,color,a){
   ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
   const gradient=ctx.createRadialGradient(0,0,0,0,0,1)
   gradient.addColorStop(0,color);gradient.addColorStop(.49,color+'70');gradient.addColorStop(1,color+'00')
   ctx.globalAlpha=a;ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  const idlePulse=Math.sin(t*1.7+turn)*.06
  const A=(.58+.31*heat+idlePulse)*cy
  const shift=.14*turn
  const length=.91*cx
  const angle=mode==='briefing'?1.92:1.28
  const sign=mode==='planet'?-.93:1
  ctx.globalCompositeOperation=isDark?'screen':'source-over'
  // Independent layers of haze follow the folds, not a rectangular backdrop.
  for(let i=0;i<3;i++){
   const u=(i-1)*.42+Math.sin(t*1.5+i*1.6)*.1+shift
   haze(u*length,Math.sin(i*3.1+t)*A*.17,cx*.46,cy*(.58+heat*.23),C[2*i],.19+.08*heat)
  }
  // Low contrast shadow under the glow floats the wave above a bright plate.
  if(!isDark){
   ctx.globalCompositeOperation='multiply'
   haze(0,cy*.31,cx*.75,cy*.53,'#435574',.1+.044*heat)
  }
  ctx.globalCompositeOperation=isDark?'screen':'source-over'
  const motes=front=>{
   const count=mode==='briefing'?38:field.length
   for(let i=0;i<count;i++){
    const p=field[i]
    if((p.depth>.66)!==front)continue
    const age=(p.seed+t*p.rate)%1,fade=Math.sin(Math.PI*age)
    const lateral=p.center+Math.sin(p.phase+t*.5)*.065+shift*.34
    const x=length*lateral*(.78+.28*age)
    const curl=Math.sin(lateral*4+sign*t*1.03+p.depth*.7)
    const y=(curl*.37*(1-age)+p.side*(.12+.78*age))*(1-.53*lateral*lateral)*cy
    const size=(.32+.9*p.depth)*(.89+.32*heat)*(.7+.3*fade)
    const shine=.68+.29*Math.sin(t*1.9+p.phase)
    const point=glow[Math.min(4,Math.max(0,Math.floor((lateral-shift*.6+1)*2.5)))]
    const tint=i%4===1?'#fcffff':point
    const opacity=fade*shine*(front?.96:.69)*(.96+.28*heat)
    if(front&&i%3===0)haze(x,y,size*5.6,size*5.6,point,opacity*.48)
    ctx.globalAlpha=Math.min(1,opacity)
    ctx.fillStyle=tint
    if(mode==='briefing'){ctx.fillRect(x-1.3,y-.5,2.6,1);continue}
    ctx.beginPath();ctx.arc(x,y,size,0,tau);ctx.fill()
    if(front&&i%5===0){
     const r=(2.9+3.2*heat)*size*shine
     haze(x,y,r*1.7,size*.89,point,opacity*.9)
     haze(x,y,size*.89,r*1.7,point,opacity*.9)
     haze(x,y,size*1.14,size*1.14,'#ffffff',opacity)
    }
   }
  }
  motes(false)
  const sections=Math.ceil(w/2.7)
  const gradient=(i,edge)=>{
   const g=ctx.createLinearGradient(-length,0,length,0)
   g.addColorStop(0,C[0]+'00')
   g.addColorStop(.18,C[i===0?0:1]+'c8')
   g.addColorStop(.38+shift*.7+.051*Math.sin(t+i),edge&&(isDark||mode==='mist')?'#f4feff':C[i===2?2:1])
   g.addColorStop(.62+shift*.7+.043*Math.cos(t+i),edge&&i===1?'#fff1ef':C[i===1?2:3])
   g.addColorStop(.82,C[4]+'c7')
   g.addColorStop(1,C[4]+'00')
   return g
  }
  function wave(i){
   const offset=(i-1)*2.04,phase=sign*t*(1.21+i*.15)+offset
   const rib=[],bloom=gradient(i,false),glass=gradient(i,true)
   for(let j=0;j<=sections;j++){
    const u=2*j/sections-1,weight=Math.pow(Math.max(0,1-u*u),2.15)
    const theta=angle*Math.PI*(u-shift)+phase
    const s=Math.sin(theta+.52*Math.sin(3*u+t*.75)+.36*u)
    const f=Math.cos(theta+.48*Math.sin(4*u-t)+.7)
    const y=A*weight*(.74*s+.22*Math.cos(theta*1.9+offset-t*.4)+u*.36)
    const z=A*weight*(f*.57+.19*Math.cos(theta*2.1+t))
    rib.push([u*length,y,z])
   }
   const path=(lo,hi)=>{
    ctx.beginPath()
    for(const [x,y,z] of rib)ctx.lineTo(x,y+lo*z)
    if(hi!==undefined){
     for(let j=rib.length-1;j>=0;j--){const [x,y,z]=rib[j];ctx.lineTo(x,y+hi*z)}
     ctx.closePath()
    }
   }
   // Folds are translucent in the middle, with narrow caustics along their rims.
   ctx.fillStyle=bloom
   for(const [lo,hi,a] of [[-.82,1.3,.052],[-.48,1.11,.083],[-.28,.94,.145],[-.12,.73,.17],[-.02,.39,.21],[.01,.18,.26]]){
    ctx.globalAlpha=a*(isDark?.95:1.15);path(lo,hi);ctx.fill()
   }
   ctx.strokeStyle=glass;ctx.lineJoin='round'
   for(const [edge,px,a] of [[.91,.78,.41],[.01,5,.11],[.01,2.1,.34],[.01,1.03,.86]]){
    ctx.globalAlpha=a;ctx.lineWidth=px;path(edge);ctx.stroke()
   }
   const k=Math.round(sections*(.5+.28*Math.sin(phase*.69)))
   const [x,y]=rib[k]
   haze(x,y,15,6,isDark?'#fffaff':C[i+1],.52)
  }
  wave(2);wave(0);wave(1)
  if(mode==='mist'){
   ctx.globalCompositeOperation='screen'
   for(let i=-1;i<=1;i++){
    const x=length*(i*.36+.075*Math.sin(t*2.1+i*1.1)+shift)
    const y=A*.23*Math.cos(x/cx*4.2+t*1.12)
    haze(x,y,length*.34,A*.99,i===1?'#ffceae':i===0?'#fff4fe':'#a9eaff',.18+heat*.27)
   }
   ctx.globalCompositeOperation='source-over'
  }
  if(mode==='briefing'){
   for(let i=-18;i<=18;i++){
    const y=cy*.37*(.6+.32*Math.sin(i*.65+t*4)+.1*Math.cos(i*.32-t*2))
    ctx.fillStyle=i%5===0?C[3]:C[1];ctx.globalAlpha=.3+.38*heat
    ctx.fillRect(i*length/20-1,-y,2,y*2)
   }
  }else if(mode==='orbit'){
   ctx.lineWidth=.8;ctx.strokeStyle=C[1];ctx.globalAlpha=.56
   const a=Math.sin(t*.55)*.078
   ctx.beginPath();ctx.ellipse(0,0,cx*.81,cy*.22,a,0,tau);ctx.stroke()
   const x=cx*.81*Math.cos(t*.84)
   haze(x,cy*.22*Math.sin(t*.84)+x*a,5,5,'#fc9b52',1)
  }else if(mode==='planet'){
   for(let i=0;i<22;i++){
    const x=Math.sin(i*83.2)*cx*.93,y=Math.cos(i*63.7)*cy*.72
    ctx.globalAlpha=.47+.31*Math.cos(t*2+i)
    ctx.fillStyle=i%2?'#ffd4af':'#c5ecff';ctx.beginPath();ctx.arc(x,y,i%4?.6:.96,0,tau);ctx.fill()
   }
  }
  motes(true)
  ctx.restore()
  emitWave(el,shift+.04*Math.sin(t*1.8),heat,glow)
  if(!reduced.matches){
   if(ms<settleUntil||level>.12||Math.abs(heat-level)>.01)frame=requestAnimationFrame(animate)
   else idle=setTimeout(kick,38)
  }
 }
 function kick(){
  clearTimeout(idle)
  if(!frame&&watching&&!document.hidden)frame=requestAnimationFrame(animate)
 }
 new ResizeObserver(()=>{dirty=true;kick()}).observe(el)
 new IntersectionObserver(([e])=>{watching=e.isIntersecting;if(!watching)emitWave(el,0,0,null);kick()}).observe(el)
 document.addEventListener('visibilitychange',kick)
 reduced.addEventListener('change',kick)
 return kick
}
