// Local-only, deterministic briefing player. Units are design points and seconds.
// Scenes share the same projection, symbols, controls, language, time and reduced-motion policy.
// Drawings explain relative positions; no attempt is made to track players or targets.
(() => {
'use strict'
const chapters=new Map(), tau=2*Math.PI, C=Math.cos, S=Math.sin
const limit=(a,l=0,u=1)=>Math.min(u,Math.max(l,a))
const ease=x=>(x=limit(x),x*x*(3-2*x)), mix=(x,y,t)=>x+(y-x)*t
const ramp=(t,a,b)=>ease((t-a)/(b-a)), fade=(t,a,b,h=.53)=>ramp(t,a,a+h)*ramp(t,b,b-h)
const interp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
function rng(seed=1){let k=seed|0;return ()=>((k=Math.imul(k^k>>>15,2246822519)+15731|0)>>>0)/4294967296}
const palette={text:'#eff9ff',sub:'#acceeb',light:'#94efff',dim:'#66abba',hot:'#ffbf7f',warm:'#ffdfac',
 green:'#60f4a8',red:'#ff6665',pink:'#ffa596',blue:'#75bdff',dark:'#061926',deep:'#030b13',slate:'#1d4356'}
function color(c,a){return c+Math.round(limit(a)*255).toString(16).padStart(2,'0')}
function plane(w,h){
 const p=document.createElement('canvas');p.width=w;p.height=h;return p
}
function turbulence(seed){
 const R=rng(seed),n=256,f=Float32Array.from({length:n*n},R)
 return (x,y)=>{
  let u=Math.floor(x),v=Math.floor(y)
  x=ease(x-u);y=ease(y-v)
  const a=u&255,b=(u+1)&255,m=(v&255)<<8,k=((v+1)&255)<<8
  return mix(mix(f[m+a],f[m+b],x),mix(f[k+a],f[k+b],x),y)
 }
}
// Generate atmospheric light once. The slow parallax, grid and projection remain live.
function *haze(seed,warm){
 const w=624,h=352,p=plane(w,h),g=p.getContext('2d'),im=g.createImageData(w,h),v=im.data
 const f=turbulence(seed),R=rng(seed+109)
 for(let y=0,i=0;y<h;y++){
  if(y&&(y%16===0))yield
  for(let x=0;x<w;x++,i+=4){
  const u=x/w-.53,z=y/h-.54,bank=z+.225*u-.22*u*u
  const q=f(x*.007,y*.008),a=f(x*.012+q*3,bank*18+q*2)
  const ft=.51*a+.27*f(x*.027,bank*48+a*3)+.15*f(x*.052,bank*112+a*4)+.07*f(x*.106,bank*218+a*7)
  const rim=Math.exp(-Math.abs(bank-.14)*7.1)*(.25+q*.4+ft*.42)*(1+.5*u)
  const sun=warm*rim*(.9+ft*.25),light=(.15+ft*.9)*(.27+.92*rim)*Math.max(0,1-1.2*u*u-1.5*z*z)
  const dust=(R()-.5)*3
  v[i]=4+12*light+sun*79+dust;v[i+1]=13+41*light+sun*22+dust;v[i+2]=23+63*light+sun*10+dust;v[i+3]=255
 }
 }
 g.putImageData(im,0,0); return p
}
// Preparing an atlas entry is optional. Never spend idle time on unselected
// missions, on an opted-out phone, or when a higher-priority screen took over.
const skyCache=new Map(),warmups=new Map()
const skyKey=id=>id==='orison'||id==='nyx'?id:'neutral'
const newSky=key=>haze(key==='orison'?188:key==='nyx'?67:24,key==='orison'?1.25:key==='nyx'? .16:0)
function fillSky(key,all){
 if(skyCache.has(key))return skyCache.get(key)
 let parts=warmups.get(key)
 if(!parts){
   parts=newSky(key)
   warmups.set(key,parts)
 }
 let result
 do{result=parts.next()}while(all&&!result.done)
 if(!result.done)return null
 warmups.delete(key);skyCache.set(key,result.value);return result.value
}
function backdrop(id){return fillSky(skyKey(id),true)}
// One selected plate at most. A detached canvas is transferred to the real
// player only when the size, variant, language and motion preference all match.
// Neither this pass nor the reveal starts a clock, creates media, or runs cues.
let firstPlate=null,queuedPlate=null
function filmOptions(id,en,steady){
 const small=Math.min(innerWidth,innerHeight)<615||navigator.maxTouchPoints>0&&navigator.hardwareConcurrency<6
 const handheld=window.latitudeUnit==='phone'||!window.latitudeUnit&&window.document?.body?.dataset.device==='mobile'
 // Keep the original camera and text coordinates. Limit only the backing
 // store of small, high-DPI handsets; desktop renders retain their old sizes.
 const budget=small?(handheld?Math.min(1152000,Math.ceil(innerWidth*innerHeight*1.44*1.44)):1152000):2359296
 const pixels=window.latitudePrefs?.lowMemory===true?Math.min(budget,small?648000:1080000):budget
 return {id,en,steady,pixels,handheld,ui:{bottom:0,right:0},small}
}
function plateKey(film,o){
 return [o.id,film.route||'',film.task?.[1]||'',o.en,o.steady,o.pixels,innerWidth,innerHeight,devicePixelRatio].join('/')
}
function prepare(id,{en=!!window.StarDisplay?.en,route,contract}={}){
 if(!canShow()||!window.requestIdleCallback||document.hidden||active||window.StrikeBrief?.current)return
 if(id==='qv'||id==='tsg')return window.StrikeBrief?.prepare?.({en})
 if(!chapters.has(id))return
 const film=resolve(id,route,contract),o=filmOptions(id,en,!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
 const sig=plateKey(film,o),key=skyKey(id)
 if(firstPlate?.sig===sig||queuedPlate===sig)return
 queuedPlate=sig;firstPlate=null
 const step=deadline=>{
   if(queuedPlate!==sig)return
   if(document.hidden||!canShow()||active||window.StrikeBrief?.current||sig!==plateKey(film,o)){
     queuedPlate=null;warmups.delete(key);return
   }
   try{
     // Spend at most one small slice of a busy frame, and use surplus idle
     // time to finish a little earlier than a one-chunk-per-refresh loop.
     const start=performance.now()
     while(!skyCache.has(key)){
       if(fillSky(key,false))break
       if(performance.now()-start>4||deadline.timeRemaining()<4){
         window.requestIdleCallback(step,{timeout:180});return
       }
     }
     // Optional chapter work obeys the same selection and cancellation as the sky.
     while(film.warm&&!film.warm(kit,o)){
       if(performance.now()-start>4||deadline.timeRemaining()<4){
         window.requestIdleCallback(step,{timeout:180});return
       }
     }
     if(!deadline.didTimeout&&deadline.timeRemaining()<9){
       window.requestIdleCallback(step,{timeout:180});return
     }
     const canvas=document.createElement('canvas')
     const scene=stage(canvas,o),draw=film.paint(scene,kit)
     draw(0,scene.begin(0))
     firstPlate={sig,canvas,scene,draw,o}
   }catch{firstPlate=null}
   queuedPlate=null
 }
 window.requestIdleCallback(step,{timeout:180})
}
function stage(canvas,opts){
 let g=canvas.getContext('2d',{alpha:false})
 const P=palette
 const {en,steady,id}=opts,word=(a,b)=>en?b:a
 let W,H,w,h,portrait,SZ,clock=0,at=0,sizes={}
 const sky=backdrop(id),rand=rng(1821)
 const dust=Array.from({length:290},()=>[rand(),rand(),rand()**2,rand()*7])
 let pendingResize=true
 const invalidate=()=>{pendingResize=true}
 function resize(){
   pendingResize=false
   const w0=Math.max(1,canvas.isConnected?canvas.clientWidth:innerWidth),h0=Math.max(1,canvas.isConnected?canvas.clientHeight:innerHeight)
   const r=w0/h0
   const d=Math.min(window.devicePixelRatio||1,2.25,Math.sqrt(opts.pixels/(w0*h0)))
   w=Math.round(w0*d);h=Math.round(h0*d)
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   // Preserve the whole route and all labels on narrow / tall displays.
   portrait=r<1.04
   W=portrait?940:Math.max(1210,900*r);H=W/r
   SZ=w/W
   sizes={W,H,r,portrait,short:r>2.06,squeeze:limit((1.6-r)/.58),w,h}
 }
 const screen=(x,y)=>[x*W,y*H]
 function alpha(a,fn){
   if(a<.001)return
   const v=g.globalAlpha;g.globalAlpha=v*limit(a);fn();g.globalAlpha=v
 }
 // Extend the ground-plane reticle behind the subject, not the text.
 // The arcs share one scene clock so pausing and seeking stay deterministic.
 function foldReticle(){
   if(!opts.handheld||sizes.r>1.25)return
   const x=W*.5,y=H*.497,tall=sizes.r<.69
   const a=W*(tall?.65:.585),b=H*(tall?.337:.375),tilt=.045
   const start=clock*.123
   g.save()
   g.setLineDash([1.5,9])
   ring(x,y,a,'#8cc8d840',1.2,0,tau,b,tilt)
   ring(x,y,a*.97,'#a7dced23',1.1,0,tau,b*.97,tilt)
   g.setLineDash([])
   for(const axis of [-1,1]){
     const origin=axis<0?-Math.PI/2:Math.PI/2
     ring(x,y,a,'#9ddbf532',1.3,origin-.29,origin+.29,b,tilt)
     const u=origin+.53*S(start+.72*axis)
     const px=x+a*C(u)*C(tilt)-b*S(u)*S(tilt),py=y+a*C(u)*S(tilt)+b*S(u)*C(tilt)
     dot(px,py,2.6,'#9deafa8b')
     ring(px,py,6.5,'#84c4d667',1.05)
     ring(x,y,a,'#a7e9fff0',1.25,u-.025,u+.025,b,tilt)
     const xx=axis<0?W*.03:W*.97
     const startY=H*.178,m=H*.64
     const n=tall?75:46
     g.beginPath()
     for(let i=0;i<=n;i++){
       const yy=startY+m*i/n
       if(Math.abs(yy-H*.5)<101)continue
       g.moveTo(xx,yy);g.lineTo(xx-axis*(i%5===0?10:4),yy)
     }
     g.strokeStyle='#86c4d64e';g.lineWidth=1.16;g.stroke()
     if(tall){
       const yy=axis<0?H*.229:H*.764,xx=axis<0?W*.035:W*.965
       const dir=-axis
       path([[xx,yy],[xx+dir*46,yy],[xx+dir*71,yy-dir*25],[xx+dir*149,yy-dir*25]],'#a7d5ec53',1.42)
       chevrons(xx+dir*84-(axis>0?39:0),yy-dir*25,6,'#9dd5e64a',9,5,8)
     }
   }
   g.restore()
 }
 function begin(t){
   if(pendingResize)resize()
   clock=steady?0:t;at=t
   g.setTransform(SZ,0,0,SZ,0,0)
   g.lineCap='butt';g.lineJoin='round';g.globalAlpha=1
   g.fillStyle=P.deep;g.fillRect(0,0,W,H)
   const f=Math.max(W/sky.width,H/sky.height)*1.11,ww=sky.width*f,hh=sky.height*f
   g.drawImage(sky,(W-ww)*.5+24*C(clock*.061),(H-hh)*.5-18*S(clock*.083),ww,hh)
   for(const [u,v,a,b] of dust){
     const x=(u*W+clock*(a+.3)*1.65)%W,y=v*H+S(b+clock*.11)*6-3
     g.fillStyle=color('#cfedff',(.09+.46*a)*(.77+.23*S(b+clock*.74)))
     const r=.71+1.73*a;g.fillRect(x,y,r,r)
   }
   const pitch=portrait?67:78, dx=W*.49%pitch,dy=H*.47%pitch
   g.beginPath()
   for(let x=dx;x<W;x+=pitch){g.moveTo(x,0);g.lineTo(x,H)}
   for(let y=dy;y<H;y+=pitch){g.moveTo(0,y);g.lineTo(W,y)}
   g.strokeStyle='#b0ecff0a';g.lineWidth=1;g.stroke()
   g.fillStyle='#ceffff31'
   for(let x=dx;x<W;x+=pitch)for(let y=dy;y<H;y+=pitch)g.fillRect(x-.95,y-.95,1.9,1.9)
   foldReticle()
   return sizes
 }
 function path(pts,stroke,weight=1,fill='',closed=false,dash){
   if(!pts?.length)return
   g.beginPath();g.moveTo(pts[0][0],pts[0][1])
   for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1])
   if(closed)g.closePath()
   if(fill){g.fillStyle=fill;g.fill()}
   if(stroke&&weight>0){
     if(dash)g.setLineDash(dash)
     g.strokeStyle=stroke;g.lineWidth=weight;g.stroke()
     if(dash)g.setLineDash([])
   }
 }
 const line=(x,y,X,Y,c,w=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 function ring(x,y,r,c,l=1,a=0,b=tau,h=r,angle=0){
   if(r<0||h<0)return
   g.beginPath();g.ellipse(x,y,r,h,angle,a,b);g.strokeStyle=c;g.lineWidth=l;g.stroke()
 }
 function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()}
 function glow(x,y,r,c,p=.46,ry=r){
   g.save();g.translate(x,y);g.scale(1,ry/r)
   const a=g.createRadialGradient(0,0,0,0,0,r)
   a.addColorStop(0,color(c,p));a.addColorStop(.32,color(c,p*.4));a.addColorStop(1,color(c,0))
   rect(-r,-r,r*2,2*r,a);g.restore()
 }
 function text(str,x,y,s=18,ink=P.text,align='left',max=0,weight=600,mono=false,shadow=true){
   if(!str)return
   g.textAlign=align;g.textBaseline='middle'
   g.font=weight+' '+s+'px '+(mono?'"Cascadia Mono",Consolas,monospace':'"Segoe UI","Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif')
   g.fillStyle=ink
   if(shadow){g.shadowColor='#000d16';g.shadowBlur=4*SZ;g.shadowOffsetY=1.5*SZ}
   if(max>0)g.fillText(str,x,y,max);else g.fillText(str,x,y)
   if(shadow){g.shadowOffsetY=0;g.shadowBlur=0}
 }
 function ticks(x,y,r,n,span,a,c,short=5,long=12,dotted=0){
   g.beginPath()
   for(let j=0;j<n;j++){
     const t=a+span*j/n,u=C(t),v=S(t)
     const l=j%5?short:long
     if(dotted&&j%dotted===0)continue
     g.moveTo(x+u*r,y+v*r);g.lineTo(x+u*(r+l),y+v*(r+l))
   }
   g.strokeStyle=c;g.lineWidth=1.2;g.stroke()
 }
 function brackets(x,y,w,h,n=15,col='#b7eeff75',lw=1.45){
   g.beginPath()
   for(const i of [1,-1])for(const j of [1,-1]){
     const a=x+(i===1?0:w),b=y+(j===1?0:h)
     g.moveTo(a+i*n,b);g.lineTo(a,b);g.lineTo(a,b+j*n)
   }
   g.strokeStyle=col;g.lineWidth=lw;g.stroke()
 }
 function chevrons(x,y,n,c,l=6,d=5,step=8){
   g.beginPath()
   for(let i=0;i<n;i++){g.moveTo(x+i*step,y);g.lineTo(x+i*step+d,y-l)}
   g.strokeStyle=c;g.lineWidth=2;g.stroke()
 }
 function hud(amount=1){
   const m=Math.max(31,W*.029),a=H*.05
   alpha(amount,()=>{
     brackets(m,a,W-2*m,H-2*a,20,'#aad7e387',1.35)
     const l=W*.46,r=W-l
     line(l,a,r,a,'#c8eaff77')
     g.beginPath()
     for(let k=-12;k<=12;k++){
       const x=W/2+W*(k/300)
       g.moveTo(x,a);g.lineTo(x,a+(k%3?3:8))
     }
     g.lineWidth=1;g.strokeStyle='#d0f5ff99';g.stroke()
     path([[W/2-4,a-6],[W/2,a-1],[W/2+4,a-6]],'',0,P.hot,true)
     for(const side of [-1,1]){
       const x=side<0?m:W-m,y=H*.5
       for(let k=-8;k<=8;k++){
         const c=k===0?P.light:'#c9f8ff60'
         line(x,y+k*11,x-(k%4?4:12)*side,y+k*11,c,k?1:2)
       }
     }
     chevrons(m+33,a+3,7,'#addbe861',7,5,8)
     chevrons(W-m-84,H-a+3,7,'#addbe861',7,5,8)
   })
 }
 function vignette(t=1){
   const x=W*.5,y=H*.5
   const b=g.createRadialGradient(x,y,Math.min(x,y)*.52,x,y,Math.hypot(x,y))
   b.addColorStop(0,'#02081000');b.addColorStop(.72,'#0208104c');b.addColorStop(1,color('#020810',.78*t))
   rect(0,0,W,H,b)
 }
 // Perspective view of the tabletop. x is to starboard, y is depth on deck,
 // z is above the underside. Projected depth sorts isolated structures.
 function camera(pivot,scale,yaw,pitch,focus=[0,0,0],focal=2.6){
   const c=C(yaw),s=S(yaw),h=C(pitch),l=S(pitch),dist=Math.max(W,H)*focal/scale
   return ([x,y,z=0])=>{
     x-=focus[0];y-=focus[1];z-=focus[2]
     const i=c*x-s*y, j=y*c+x*s, depth=j*h+z*l,k=scale*dist/Math.max(dist*.35,dist-depth)
     return [pivot[0]+k*i,pivot[1]+k*(j*l-z*h),depth,k]
   }
 }
 function grid(pr,x=0,y=0,z=0,span=1000,step=80,c='#8edaff29'){
   const m=Math.floor(span/step)
   g.beginPath()
   for(let i=-m;i<=m;i++){
     const d=i*step,D=span*Math.sqrt(Math.max(0,1-(d/span)**2))
     for(const [a,b] of [[[x+d,y-D,z],[x+d,y+D,z]],[[x-D,y+d,z],[x+D,y+d,z]]]){
       const p=pr(a),q=pr(b);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])
     }
   }
   g.strokeStyle=c;g.lineWidth=.9;g.stroke()
   for(let n=0;n<3;n++){
     const r=span*(.52+.2*n)
     const a=Array.from({length:85},(_,i)=>pr([x+r*C(tau*i/84),y+r*S(tau*i/84),z]))
     path(a,c,n===2?1.6:.9,'',false,n===1?[4,10]:null)
   }
 }
 function gradient(x,y,x1,y1,colors){const a=g.createLinearGradient(x,y,x1,y1);colors.forEach(([s,c])=>a.addColorStop(s,c));return a}
 const panel=(x,y,w,h,d=Math.min(8,w*.24,h*.24))=>[[x+d,y],[x+w-d,y],[x+w,y+d],[x+w,y+h-d],[x+w-d,y+h],[x+d,y+h],[x,y+h-d],[x,y+d]]
 // Opaque panels on the city platforms share a material. Submit their
 // visible wall faces together, retaining edges, slab order and roof strokes.
 // Transparent walls and complex / concave outlines keep separate passes.
 function opaqueWalls(top,low,wall,edge,weight,detail){
   g.beginPath()
   let n=0
   for(let j=0;j<top.length;j++){
     const k=(j+1)%top.length,a=top[j],b=top[k],c=low[j],d=low[k]
     if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue
     g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(d[0],d[1]);g.lineTo(c[0],c[1]);g.closePath()
     n++
   }
   if(!n)return
   g.fillStyle=wall;g.fill()
   g.strokeStyle=edge;g.lineWidth=weight*.51;g.stroke()
   if(!detail)return
   g.beginPath()
   let count=0
   for(let j=0;j<top.length;j++){
     const k=(j+1)%top.length,a=top[j],b=top[k],c=low[j],d=low[k]
     if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue
     const n=Math.min(detail,Math.floor(Math.hypot(a[0]-b[0],a[1]-b[1])/7))
     count+=n
     for(let i=0;i<n;i++){
       const t=(i+.5)/n
       g.moveTo(mix(a[0],b[0],t),mix(a[1],b[1],t));g.lineTo(mix(c[0],d[0],t),mix(c[1],d[1],t))
     }
   }
   if(count){g.lineWidth=weight*.55;g.stroke()}
 }
 function extrude(pr,points,bottom,top,options={}){
   const {edge='#7ac1d9ab',face='#194057',wall='#0a2032',weight=1,detail=0,roof=''}=options
   const upper=points.map(([x,y])=>pr([x,y,top])),lower=points.map(([x,y])=>pr([x,y,bottom]))
   // Draw only exposed walls for a clockwise contour in screen space.
   if(opts.handheld&&id==='orison'&&upper.length<=16&&wall.length===7&&edge.length===7)
     opaqueWalls(upper,lower,wall,edge,weight,detail)
   else for(let j=0;j<upper.length;j++){
     const k=(j+1)%upper.length,a=upper[j],b=upper[k],c=lower[j],d=lower[k]
     if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue
     const n=detail?Math.min(detail,Math.floor(Math.hypot(a[0]-b[0],a[1]-b[1])/7)):0
     path([a,b,d,c],edge,weight*.51,wall,true)
     if(n>0){
       g.beginPath()
       for(let i=0;i<n;i++){
         const t=(i+.5)/n
         g.moveTo(mix(a[0],b[0],t),mix(a[1],b[1],t));g.lineTo(mix(c[0],d[0],t),mix(c[1],d[1],t))
       }
       g.lineWidth=weight*.55;g.strokeStyle=edge;g.stroke()
     }
   }
   path(upper,edge,weight,face,true)
   if(roof){
     const mid=upper.reduce(([x,y],[X,Y])=>[x+X/upper.length,y+Y/upper.length],[0,0])
     path(upper.map(a=>interp(mid,a,.81)),roof,weight*.68,'',true)
   }
   return upper
 }
 function runner(pts,p){
   const lengths=pts.slice(1).map((b,i)=>Math.hypot(b[0]-pts[i][0],b[1]-pts[i][1]))
   let d=limit(p)*lengths.reduce((a,b)=>a+b,0)
   for(let i=0;i<lengths.length;i++){
     if(d<=lengths[i]||i===lengths.length-1)return {...{xy:interp(pts[i],pts[i+1],d/(lengths[i]||1))},heading:Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]),i}
     d-=lengths[i]
   }
   return {xy:pts[0],heading:0,i:0}
 }
 function vector(pts,t,ink=P.green,w=2.4){
   const p=runner(pts,t)
   path(pts,color(ink,.58),w*.63,'',false,[8,8])
   const placed=pts.slice(0,p.i+1).concat([p.xy])
   path(placed,color(ink,.1),w*4);path(placed,color(ink,.24),w*2.2)
   path(placed,ink,w)
   return p
 }
 function actor(a,angle,friendly=true,k=1,pulse=0,ink){
   const [x,y]=a,r=k*(portrait?9.8:8.6),t=clock*2.1+pulse
   const col=ink||(friendly?P.green:P.red)
   g.save();g.translate(x,y);g.rotate(angle)
   const d=r*(friendly?5:3.2),h=r*(friendly?2.08:1.45)
   path([[0,0],[d,-h],[d,h]],color(col,.28),.88,gradient(0,0,d,0,[[0,color(col,.49)],[1,color(col,.08)]]),true)
   path([[d*.78,-h*.79],[d,-h],[d,-h*.48]],col,1.32)
   path([[d*.78,h*.79],[d,h],[d,h*.48]],col,1.32)
   glow(0,0,2.5*r,col,.4+.1*S(t))
   dot(0,0,r+1.15,P.deep);dot(0,0,r*.76,col)
   if(friendly)ring(0,0,r*1.05,color(col,.82),1.5)
   g.restore()
 }
 function tag(a,text0,secondary,dx,dy,ink=P.hot,show=1,opts={}){
   if(show<.01)return
   const [x,y]=a,ss=opts.size??(portrait?27:23),short=secondary?ss*1.8:ss
   g.font='650 '+ss+'px "Segoe UI","Microsoft YaHei UI",sans-serif'
   const primaryWidth=g.measureText(text0).width
   g.font='600 '+(ss*.66)+'px Consolas,monospace'
   const maxWidth=Math.min(W*(portrait?.41:.32),Math.max(primaryWidth,g.measureText(secondary||'').width)+32)
   const s=dx<0?-1:1
   const X=limit(x+dx,W*.052+(s<0?maxWidth:0),W*.948-(s>0?maxWidth:0)),Y=limit(y+dy,H*.127+short*.5,H*.841-short*.5)
   const u=X+s*maxWidth
   alpha(show,()=>{
     const k=limit(show*1.64)
     const bend=[x+(X>x?1:-1)*Math.min(Math.abs(X-x)*.73,Math.abs(Y-y)),Y]
     path([[x,y],interp([x,y],bend,k),interp(bend,[X,Y],k)],color(ink,.92),1.56)
     dot(x,y,3.45,ink);ring(x,y,6.8,color(ink,.72),1.25)
     const y0=Y-short/2-7,box=gradient(X,Y,u,Y,[[0,'#041422f7'],[.84,'#081528e0'],[1,'#07182905']])
     rect(X,y0,u-X,short+14,box);rect(X-1,y0,3,short+14,ink)
     const anchor=s>0?'left':'right'
     text(text0,X+s*12,Y-(secondary?ss*.34:0),ss,ink,anchor,maxWidth-21,650)
     if(secondary)text(secondary,X+s*12,Y+ss*.52,ss*.64,P.text,anchor,maxWidth-21,550,true)
   })
   return [Math.min(X,u),Y-short/2-7,Math.max(X,u),Y+short/2+7]
 }
 function target(a,r,ink=P.hot,k=0){
   const [x,y]=a,loop=clock*1.4+k
   glow(x,y,r*1.64,ink,.18)
   for(let j=0;j<4;j++){
     const t=tau*j/4+loop*.39
     ring(x,y,r,ink,2,t,t+.8)
     ring(x,y,r*1.38,color(ink,.6),1,-t,-t+.5)
   }
   path([[x-r*.47,y],[x,y-r*.47],[x+r*.47,y],[x,y+r*.47]],ink,1.4,color(ink,.19),true)
 }
 function heading(index,title,enTitle,eyebrow,amt=1){
   const x=W*.052,y=H*.083,s=portrait?36:33
   alpha(amt,()=>{
     rect(x,y-3,28,5,P.hot)
     text(index+'    /    '+eyebrow.toUpperCase(),x+42,y,portrait?19:17,P.hot,'left',W*.74,600,true)
     text(word(title,enTitle),x,y+s*1.19,s,P.text,'left',W*.68,700)
   })
 }
 function caption(zh,enText,amt=1,ink=P.green,speaker,guide){
   if(!zh)return
   const s=portrait?29:24
   alpha(amt,()=>{
     const words=enText.split(' '),lines=guide?guide.en:[]
     const zhName=speaker?.[0]?speaker[0]+'　':'',enName=speaker?.[1]?speaker[1]+':  ':''
     g.font='500 '+s+'px "Segoe UI","Microsoft YaHei UI",sans-serif'
     const room=W*.88
     const prefixWidth=g.measureText(enName).width
     if(!guide&&words.length>3&&g.measureText(enText).width+prefixWidth>room*1.09){
       // A balanced second line is easier to read than squeezing a whole
       // sentence into a narrow or folded display.
       let gap=Infinity,best=1
       for(let j=1;j<words.length;j++){
         const d=Math.abs(g.measureText(words.slice(0,j).join(' ')).width-g.measureText(words.slice(j).join(' ')).width)
         if(d<gap){gap=d;best=j}
       }
       lines.push(words.slice(0,best).join(' '),words.slice(best).join(' '))
     }else if(!guide)lines.push(enText)
     // The controls may occupy over a tenth of a landscape phone. Place
     // both rows above them, even when playback is paused on a long line.
     const margin=(opts.ui?.bottom||0)*H
     const y=Math.min(H*.906,H-margin-s*(lines.length===2?1.95:1.51))
     let base=y-s*(lines.length===2?1.43:.55)
     if(guide){
       const n=guide.zh.length+guide.en.length
       const span=s*(1.23+1.16*(n-2))
       const low=guide.floor+s*.82,high=H-margin-span-s*.84
       base=Math.min(high,Math.max(low,n===2?base:(low+high)/2))
     }
     const shade=gradient(0,base-s*2.43,0,y+s*1.96,[[0,'#040d1b00'],[.45,'#030e19dd'],[1,'#020b13ef']])
     rect(0,base-s*2.43,W,H-base+s*2.43,shade)
     function attributed(name,body,yy,col,width,weight){
       if(!name){text(body,W*.5,yy,s,col,'center',width,weight);return}
       const font=' '+s+'px "Segoe UI","Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
       g.font='680'+font
       const left=g.measureText(name).width
       g.font=weight+font
       const right=g.measureText(body).width
       const span=Math.min(width,left+right),x=.5*(W-span),prefix=span*left/(left+right)
       text(name,x,yy,s,speaker[2]||P.hot,'left',prefix,680)
       text(body,x+prefix,yy,s,col,'left',span-prefix,weight)
     }
     if(guide){
       // The language selected for the UI goes first. Attribution and colour
       // belong to the language, including when a station name wraps.
       let yy=base
       for(const isEn of (guide.englishFirst?[true,false]:[false,true])){
         const parts=isEn?guide.en:guide.zh
         for(const [i,body] of parts.entries()){
           attributed(i?'':isEn?enName:zhName,body,yy,isEn?ink:P.text,isEn?room:W*.87,isEn?500:630)
           yy+=s*(i===parts.length-1?1.23:1.16)
         }
       }
       return
     }
     attributed(zhName,zh,base,P.text,W*.87,630)
     lines.forEach((l,j)=>attributed(j?'':enName,l,base+s*(1.23+1.16*j),ink,room,500))
   })
 }
 // One optional transparent plate per scene and size. Only cache frames
 // whose complete projection is constant and fully opaque. Animated water,
 // weather, highlights and point labels are composited live on top.
 let fixed=null,lock=''
 function stableLayer(key,draw){
   if(!opts.handheld||!key||g.globalAlpha!==1)return draw()
   const sig=w+'x'+h+':'+key
   if(lock!==sig){
     if(!fixed)fixed=document.createElement('canvas')
     fixed.width=w;fixed.height=h
     const into=fixed.getContext('2d')
     if(!into)return draw()
     const screen=g
     try{
       g=into;g.setTransform(SZ,0,0,SZ,0,0);draw();lock=sig
     }finally{g=screen}
   }
   g.drawImage(fixed,0,0,w/SZ,h/SZ)
 }
 function destroy(){if(fixed)fixed.width=fixed.height=1;canvas.width=canvas.height=1}
 return {g,get context(){return g},handheld:opts.handheld,stableLayer,begin,resize,invalidate,screen,alpha,path,line,rect,ring,dot,glow,text,ticks,brackets,chevrons,hud,vignette,
   camera,grid,gradient,panel,extrude,runner,vector,actor,tag,target,heading,caption,destroy,
   word,en,steady,get rightGap(){return (opts.ui?.right||0)*W},get bottomGap(){return (opts.ui?.bottom||0)*H},get clock(){return clock},get time(){return at},get sizes(){return sizes},P}
}
const kit={limit,ease,mix,ramp,fade,interp,rng,stage,color,palette,tau,C,S}
// Full-viewport player envelope. Use the live mount as the plate throughout so
// the camera underneath can keep updating. Uniform scale preserves round orbits,
// interpolating a crop rather than stretching the canvas to the slot's aspect.
function visibleDock(el){
 if(!el?.isConnected||!el.getBoundingClientRect||el===document.body||el===document.documentElement||el.closest('[hidden]'))return null
 if(el.checkVisibility&&!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return null
 const s=getComputedStyle(el)
 if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0)return null
 const b=el.getBoundingClientRect()
 let x=Math.max(0,b.left),y=Math.max(0,b.top),r=Math.min(innerWidth,b.right),d=Math.min(innerHeight,b.bottom)
 for(let n=el.parentElement;n&&n!==document.body;n=n.parentElement){
   const cs=getComputedStyle(n)
   if(cs.display==='none'||Number(cs.opacity)===0)return null
   if(cs.overflowX==='visible'&&cs.overflowY==='visible')continue
   const q=n.getBoundingClientRect()
   if(cs.overflowX!=='visible'){x=Math.max(x,q.left);r=Math.min(r,q.right)}
   if(cs.overflowY!=='visible'){y=Math.max(y,q.top);d=Math.min(d,q.bottom)}
 }
 return r-x>=48&&d-y>=32?{el,x,y,w:r-x,h:d-y,radius:Math.min(26,parseFloat(s.borderTopLeftRadius)||0)}:null
}
function findDock(target){
 const direct=visibleDock(target)
 if(direct)return direct
 for(const query of ['.sl-field[open] .sf-viewport','.map-detail:not([hidden]) .map-space','.nav-large:not([hidden]) .nav-map','.nav-map#phone-map','.sl-space-camera','.sf-viewport']){
   for(const el of document.querySelectorAll(query)){const b=visibleDock(el);if(b)return b}
 }
 return null
}
// A tracked contract can begin on foot, while the flight map is hidden.
// Resolve the real chart afresh when folding back (walking can change decks).
function walkOrigin(){
 for(const query of ['.foot-plan','.walk-chart','.walk-main','.walk-frame','']){
  const base=document.querySelector('.ground-nav:not([hidden])'+(query?' '+query:''))
  const bounds=visibleDock(base)
  if(bounds)return bounds
 }
 return null
}
function walkFrames(box,out){
 const w=innerWidth,h=innerHeight
 const dx=box?box.x+box.w*.5-w*.5:0,dy=box?box.y+box.h*.5-h*.5:0
 const start=box?limit(box.w/w*.46,.22,.45):.32
 // The centreline opens first. Both axes always have the same scale.
 // One native easing curve drives this path in both directions.
 const frames=[]
 for(let i=0;i<=16;i++){
  const u=i/16,k=1-u,k2=k*k
  const v=49.4*k2,b=5.6*k2,r=41*k2
  frames.push({transform:'translate3d('+(dx*k)+'px,'+(dy*k-h*.048*u*k)+'px,0) scale('+(start+(1-start)*u)+')',
    clipPath:'inset('+v+'% '+b+'% round '+r+'% / '+(r*.31)+'%)'})
 }
 return out?frames.reverse():frames
}
function walkLight(root,out,duration){
 const glow=document.createElement('div')
 glow.className='sl-walk-transmission'
 glow.setAttribute('aria-hidden','true')
 // Only a low-intensity phosphor band, never a white flash or a sampled frame.
 glow.style.cssText='position:absolute;inset:0;z-index:18;pointer-events:none;background:'+
  'radial-gradient(ellipse 58% 1.12% at 50% 50%,#84dfe5ae 0%,#398f9c7a 49%,transparent 86%),'+
  'radial-gradient(ellipse 68% 27% at 50% 50%,#28789287,transparent 80%),'+
  'repeating-linear-gradient(0deg,#06101d46 0 1px,transparent 1px 5px),'+
  'radial-gradient(ellipse 69% 59% at center,transparent 36%,#041323bb)'
 root.append(glow)
 try{
  const fx=glow.animate([{opacity:.93},{opacity:.67,offset:.23},{opacity:.24,offset:.41},{opacity:0,offset:.8},{opacity:0}],
   {duration,direction:out?'reverse':'normal',fill:'both'})
  return {reverse(){fx.reverse()},cancel(){fx.cancel();glow.remove()}}
 }catch{glow.remove();return null}
}
function createTransit(root,anchor,skip,ground=false,station=false){
 let raf=0,animation=null,feather=null,disposed=false,finish=null,guard=0
 let light=null
 const quiet=skip||!root.animate,origin=ground?walkOrigin():findDock(anchor)
 if(ground)root.dataset.ground='true'
 root.style.transformOrigin='50% 50%'
 // Use the captain console's pacing. The camera travels along a single native
 // cubic, for both axes and scale. No quantized lookup table or halfway switch.
 const maker=(origin?.el.closest('[data-maker]')?.dataset.maker||document.body.dataset.maker||'rsi').toUpperCase()
 const [reveal,recede]=({DRAK:[1880,1730],DRAKE:[1880,1730],RSI:[1680,1570],ORIG:[1810,1630],
   AEGS:[1450,1360],CRUS:[1720,1540],ANVL:[1560,1460],MISC:[1670,1540]})[maker]||[1680,1570]
 const ease='cubic-bezier(.39, 0, .61, 1)'
 function frames(box,out){
   const w=innerWidth,h=innerHeight
   const ratio=box?Math.max(box.w/w,box.h/h):.927
   const dx=box?box.x+box.w/2-w/2:0,dy=box?box.y+box.h/2-h/2:0
   const hor=box?Math.max(0,(w-box.w/ratio)/2):0,ver=box?Math.max(0,(h-box.h/ratio)/2):0
   const r=box?box.radius/ratio:0
   const tile={transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+ratio+')',
     clipPath:'inset('+ver+'px '+hor+'px round '+r+'px)'}
   const whole={transform:'translate3d(0px,0px,0) scale(1)',clipPath:'inset(0px 0px round 0px)'}
   return out?[whole,tile]:[tile,whole]
 }
 function release(){
   cancelAnimationFrame(raf);raf=0;clearTimeout(guard);guard=0
   if(animation){animation.onfinish=animation.oncancel=null;animation.cancel();animation=null}
   if(feather){feather.cancel();feather=null}
   if(light){light.cancel();light=null}
   root.style.willChange=''
 }
 function complete(){
   if(disposed||!finish)return
   const callback=finish;finish=null
   const out=root.dataset.flight==='leave'
   root.style.opacity=out?'0':''
   if(!out)root.dataset.flight='play'
   release();callback()
 }
 function move(out,done){
   if(disposed)return
   const box=ground?(out?walkOrigin():origin):out?findDock(anchor)||visibleDock(origin?.el):origin
   const phase=root.dataset.flight
   root.dataset.flight=out?'leave':'enter'
   finish=done
   if(quiet||!root.isConnected||document.hidden){complete();return}
   if(out&&phase==='enter'){
     // Closing while the tile is moving reverses at its current reading.
     if(!animation||!animation.currentTime){complete();return}
     try{animation.reverse();feather?.reverse();light?.reverse();return}catch{complete();return}
   }
   root.style.willChange='transform,opacity,clip-path'
   if(!out)root.style.opacity='0'
   const start=()=>{
     if(disposed||!finish)return
     if(!root.isConnected||document.hidden){complete();return}
     const duration=ground?(out?1190:1370):box?(out?recede:reveal):(out?280:330)
     try{
       animation=root.animate(ground?walkFrames(box,out):frames(box,out),{duration,fill:'both',easing:ease})
       const slice=ground ? .19 : box ? .29 : 1
       const ink=[{offset:0,opacity:0,easing:ease},{offset:slice,opacity:1}]
       if(slice<1)ink.push({offset:1,opacity:1})
       feather=root.animate(ink,{duration,fill:'both',direction:out?'reverse':'normal'})
       if(ground)light=walkLight(root,out,duration)
       animation.onfinish=animation.oncancel=complete
       guard=setTimeout(complete,duration*2+400)
     }catch{complete()}
   }
   if(out)start()
   else raf=requestAnimationFrame(()=>{raf=requestAnimationFrame(start)})
 }
 function resume(){
   if(root.dataset.flight!=='hold')return
   release();root.dataset.flight='play'
 }
 function hold(done){
   if(disposed||root.dataset.flight==='hold')return
   if(document.hidden||!root.isConnected)return done()
   root.dataset.flight='hold'
   // A separate wall-clock hold keeps the final image without advancing or
   // retriggering the media. It is cancellable even before the first repaint.
   raf=requestAnimationFrame(()=>{guard=setTimeout(()=>{
     if(!disposed&&root.dataset.flight==='hold')done()
   },station?1500:1000)})
 }
 return {enter:done=>move(false,done),exit:done=>{resume();move(true,done)},hold,resume,
  cancel(){disposed=true;finish=null;release()}}
}
// Chapter positions come from the same finite cue clock as seeking and voice.
// Use the spare margins on near-square or tall phones. No independent timer,
// map telemetry, synthetic contacts or alternate source image is involved.
function rail(root,beats,en,details){
 const narrow=window.matchMedia('(max-aspect-ratio:5/4)')
 const plate=document.createElement('div')
 const label=document.createElement('span'),time=document.createElement('span')
 const line=document.createElement('div'),fill=document.createElement('i')
 const count=beats.length-1,end=beats[count],qv=Array.isArray(details)
 plate.className='sfm-rail';plate.setAttribute('aria-hidden','true')
 root.classList.add('sfm-elastic')
 line.append(fill);plate.append(label,line,time)
 const gates=beats.map(ms=>{
   const pin=document.createElement('i')
   pin.style.left=(100*ms/end)+'%';line.append(pin);return pin
 })
 let goal,following
 if(qv){
   const scene=root.querySelector('.sb-plot')
   scene.after(plate)
   const top=document.createElement('div'),bottom=document.createElement('div')
   top.className='sb-track-above';bottom.className='sb-track-below'
   for(const v of [top,bottom])v.setAttribute('aria-hidden','true')
   top.innerHTML='<svg viewBox="0 0 380 100"><g fill="none" stroke="currentColor"><path opacity=".38" d="M6 59H89L120 28H260L291 59H374M6 65H92L113 44M374 65H288L267 44"/><path opacity=".27" d="M24 91Q190 -45 356 91M40 95Q190 -29 340 95" stroke-dasharray="2 5"/><path opacity=".6" d="M6 81V95H20M374 81V95H360"/><path d="M85 54L90 59L85 64L80 59ZM295 54L300 59L295 64L290 59Z"/><circle cx="190" cy="28" r="14" stroke-dasharray="2 4"/><circle cx="190" cy="28" r="8"/><path d="M184 28H196M190 22V34"/></g></svg><small></small>'
   top.querySelector('small').textContent=en?'NYX  /  QV EXTRACTION':'尼克斯   /   QV 提取站'
   bottom.innerHTML='<span><small></small><b></b></span><i></i><span><small></small><b></b></span>'
   goal=bottom.firstElementChild.lastElementChild;following=bottom.lastElementChild.lastElementChild
   goal.previousElementSibling.textContent=en?'CURRENT':'当前   /   NOW'
   following.previousElementSibling.textContent=en?'UP NEXT':'接续   /   NEXT'
   scene.append(top,bottom)
 }else root.append(plate)
 const num=v=>String(v).padStart(2,'0')
 const fmt=s=>Math.floor(s/60)+':'+num(s%60)
 let current=-1,stamp=-1,latest=0
 function update(t){
   latest=t
   if(!narrow.matches)return
   const ix=Math.min(count-1,Math.max(0,beats.findLastIndex(v=>v<=t)))
   if(ix!==current){
     current=ix;label.textContent=(en?'STEP ':'节点 ')+num(ix+1)+' / '+num(count)
     gates.forEach((e,j)=>e.dataset.state=j===ix?'now':j<ix?'past':'next')
     if(qv){
       goal.textContent=details[ix][en?2:1]
       following.textContent=details[ix+1]?.[en?2:1]||(en?'End of briefing':'简报结束')
     }
   }
   const sec=Math.floor(t/1000)
   if(sec!==stamp){stamp=sec;time.textContent=fmt(sec)+' / '+fmt(Math.floor(end/1000))}
   fill.style.transform='scaleX('+limit(t/end)+')'
 }
 // A paused film can be rotated without a new cue. The next layout pass
 // must restore the same chapter while leaving the audio position intact.
 const changed=()=>update(latest)
 narrow.addEventListener?.('change',changed)
 update(0)
 return {update,close:()=>narrow.removeEventListener?.('change',changed)}
}
window.SLMissionTransit={create:createTransit,dock:findDock,rail}
function canShow(){
 if(window.latitudeUnit==='desktop')return true
 const mobile=window.latitudeUnit==='phone'||!!window.mobileMode||!!window.document?.getElementById?.('phone-dashboard')
 return !mobile||window.latitudePrefs?.phoneBriefings===true
}
let active=null
function register(id,scene){
 const arrival=typeof id==='string'&&/^arrival-(?:stanton|pyro|nyx|(?!46|61|71)(?:0[1-9]|[1-7][0-9]))$/.test(id)
 if(!arrival&&!['orison','nyx','onyx','hathor'].includes(id)||chapters.has(id)||!Array.isArray(scene.beats)||scene.beats[0]!==0||!scene.beats.every((n,i,a)=>Number.isFinite(n)&&(i===0||n>a[i-1]))||typeof scene.paint!=='function')return false
 const hostOnly={'arrival-stanton':'arrival-01','arrival-pyro':'arrival-06','arrival-nyx':'arrival-09'}[id]
 if(arrival&&scene.voice!==undefined){
   const radio16=/^arrival-(?:01|02|04|05|1[0-3]|2[2-9]|3[0-9]|4[0178])$/.test(id)&&scene.voice==='v5/'+id+'-radio16.mp3'
   const full=radio16||scene.voice==='v5/'+id+'-full.mp3'
   if(full){
    if(!Number.isFinite(scene.voiceEnd)||Math.abs(scene.voiceEnd-scene.beats[scene.beats.length-1])>.001)return false
   }else if(scene.voice!=='v5/'+(hostOnly||id)+'.mp3')return false
   if(!full&&hostOnly&&!(Number.isFinite(scene.voiceEnd)&&scene.voiceEnd>=1&&scene.voiceEnd<3))return false
 }
 const cues=scene.cues||[]
 if(!Array.isArray(cues)||!cues.every(([a,b,zh,en],i)=>Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>a&&b<=scene.beats.at(-1)&&(!i||a>=cues[i-1][1])&&typeof zh==='string'&&typeof en==='string'))return false
 chapters.set(id,{...scene,cues});return true
}
function resolve(id,route,contract){
 const film=chapters.get(id)
 return film?.variant?.(route,contract)||film
}
// Station and spaceport calls only. Two edge traces settle into a quiet carrier.
// Keep the center, spoken text, controls and channel handoff entirely clear.
function receivedSignal(canvas,ms){
 if(ms<=0||ms>=890)return
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const unit=Math.min(w,h)/920,k=ramp(ms,0,144)*(1-ramp(ms,455,890))
 const lock=ramp(ms,48,482)
 g.save();g.setTransform(1,0,0,1,0,0)
 for(const left of [true,false]){
  g.save()
  if(!left){g.translate(w,0);g.scale(-1,1)}
  const cy=h/2
  const shade=g.createLinearGradient(0,0,unit*88,0)
  shade.addColorStop(0,color('#84defc',k*.15))
  shade.addColorStop(1,'#84defc00')
  g.fillStyle=shade;g.fillRect(0,0,unit*88,h)
  g.translate(0,cy);g.scale(unit,unit)
  const spread=(h/unit*.48-75)*(1-lock)+75
  for(const side of [-1,1]){
   g.save();g.scale(1,side)
   g.strokeStyle=color('#b4ecff',k*.89);g.lineWidth=1.8
   g.beginPath();g.moveTo(7,1);g.lineTo(7,spread-8);g.lineTo(14,spread)
   g.lineTo(22,spread);g.stroke()
   g.restore()
  }
  for(let i=0;i<5;i++){
   const d=ramp(ms,58+i*39,172+i*39),pulse=ramp(ms,90+i*31,164+i*31)*(1-ramp(ms,168+i*31,376+i*31))
   const height=(16-i*2+11*pulse)*d
   g.fillStyle=color('#b9f4ff',k*d*(.6+.36*pulse))
   g.fillRect(12+i*3.4,-height,1.84,2*height)
  }
  g.restore()
 }
 g.restore()
}
// Narrated location films use a single timeline. A blocked or missing voice
// must never stall the diagram or take away closed captions.
function narration(root,src,state,end,word,paintIcon,voiceEnd,voiceStart,station){
 const btn=root.querySelector('[data-cmd=voice]')
 if(!src||!btn||typeof Audio!=='function')return null
 const pref='sl.brief.voice.1',make=()=>window.SLNarration?.track('briefing')||new Audio()
 let signal=station?make():null,track=make()
 let greeted=false,waitingUntil=0,signalTimer=0
 const signalSrc='v5/arrival-signal-b.mp3'
 function prepareSignal(){
  if(!signal)return
  signal.preload=admitted()&&on?'auto':'none'
  signal.src=new URL(signalSrc,document.baseURI).href
 }
 function stopSignal(){
  clearTimeout(signalTimer)
  if(signal&&!signal.paused)signal.pause()
 }
 function pulse(){
  if(!signal||!admitted()||!on||failed||document.hidden||state.closed||state.closing||state.paused||done)return
  try{
   signal.currentTime=0
   // A failed cue must not silence or stall the actual pilot/host recording.
   signal.play().catch(()=>{})
   signalTimer=setTimeout(stopSignal,450)
  }catch{}
 }
 const admitted=()=>window.latitudePrefs?.audioEnabled!==false&&window.latitudePrefs?.briefingVoice!==false&&window.latitudePrefs?.briefingOutput!=='off'
 let on=true,failed=false,token=0,done=false,started=false,cutoff=0,waitingForBody=false
 const head=Number.isFinite(voiceEnd)&&voiceEnd>0&&voiceEnd*1000<end
 const length=head?Math.round(voiceEnd*1000):end
 const start=Number.isFinite(voiceStart)&&voiceStart>0&&voiceStart*1000<length?Math.round(voiceStart*1000):0
 const url=()=>new URL(src,document.baseURI).href+((head||start)&&(!track.slOutput||track.slOutput==='follow')?'#t='+start/1000+(head?','+voiceEnd:''):'')
 try{const choice=localStorage.getItem(pref);if(choice==='on'||choice==='off')on=choice==='on'}catch{}
 function label(){
  const yes=admitted()&&on&&!failed
  btn.disabled=!admitted()
  btn.innerHTML=paintIcon(yes)
  btn.title=!admitted()?word('请在音频设置开启声音总开关和任务简报旁白','Enable master audio and mission narration in Audio settings'):failed?word('声音加载失败，点击重试','Audio unavailable. Retry'):yes?word('关闭旁白','Mute narration'):word('打开旁白','Play narration')
  btn.setAttribute('aria-label',btn.title)
  btn.setAttribute('aria-pressed',String(yes))
 }
 function unavailable(){
  if(done)return
  failed=true;started=false;track.pause();label()
 }
 track.addEventListener('error',unavailable)
 label()
 prepareSignal()
 track.preload=admitted()&&on?'auto':'none'
 track.src=url()
 const live=()=>admitted()&&!done&&on&&!failed&&!state.closed&&!state.closing&&!state.entering&&!state.paused&&!document.hidden&&state.at<length
 function sync(completed=false){
  clearTimeout(cutoff);stopSignal()
  const seq=++token
  started=false;waitingForBody=false
  if(!live()){
   track.pause()
   if(completed) pulse()
   return
  }
  // A relay owns one track at a time. The approved radio masters start with
  // 340 ms of silence. Use only the first 276 ms for B and preserve every word.
  // Legacy guides already defer their original announcement to voiceStart.
  const ring=station&&!greeted&&state.at<1
  greeted=true
  waitingUntil=Math.max(start,ring?276:0)
  if(state.at<waitingUntil){
   track.pause()
   if(ring)pulse()
   waitingForBody=true
   cutoff=setTimeout(()=>{
    if(seq!==token||!live())return
    state.at=waitingUntil;state.base=performance.now()-waitingUntil
    sync()
   },Math.max(0,waitingUntil-state.at))
   return
  }
  const requested=state.at
  const seek=()=>{
   if(seq!==token||!live())return
   const now=(start||station?Math.max(requested,start):state.at)/1000
   try{if(track.currentTime<start/1000||Math.abs(track.currentTime-now)>.065)track.currentTime=now}catch{}
  }
  const loaded=track.readyState>=1
  if(loaded||start||station)seek()
  track.play().then(()=>{
   if(seq!==token||!live())return
   if(!loaded)seek()
   started=true
   if(head)cutoff=setTimeout(()=>{
    if(seq!==token||done)return
    started=false;track.pause()
   },Math.max(0,length-track.currentTime*1000))
  }).catch(err=>{
   if(seq!==token||done)return
   if(err?.name==='NotAllowedError'){on=false;label()}else if(err?.name!=='AbortError')unavailable()
  })
 }
 function toggle(){
  if(!admitted())return
  if(failed){on=true;failed=false;track.load()}else on=!on
  try{localStorage.setItem(pref,on?'on':'off')}catch{}
  label();sync()
 }
 function position(now){
  if(waitingForBody&&live())return Math.min(waitingUntil,Math.max(0,now-state.base))
  if(!started||track.paused||track.ended||track.seeking||track.readyState<2||!live())return null
  const ms=track.currentTime*1000
  if(!Number.isFinite(ms)||ms<0||ms>=end-10)return null
  // Match local rendering to the sound clock, without repeated seeks on slow displays.
  state.base=now-ms
  return ms
 }
 function changed(){
  if(done)return
  if(window.SLNarration&&track.slOutput!==window.SLNarration.route('briefing')){
   ++token;track.removeEventListener('error',unavailable);track.pause();track.removeAttribute('src');track.load()
   stopSignal()
   if(signal){signal.removeAttribute('src');signal.load();signal=make();prepareSignal()}
   failed=false;track=make();track.preload=admitted()&&on?'auto':'none'
   track.addEventListener('error',unavailable);track.src=url()
  }
  label();sync()
 }
 window.addEventListener?.('sl-audio-prefs',changed)
 function dispose(){
  if(done)return
  window.removeEventListener?.('sl-audio-prefs',changed)
  done=true;token++;clearTimeout(cutoff);track.removeEventListener('error',unavailable)
  stopSignal()
  if(signal){signal.removeAttribute('src');signal.load()}
  track.pause();track.removeAttribute('src');track.load()
 }
 return {sync,toggle,position,dispose}
}
function mount(host,{id='orison',route,contract,en=!!window.StarDisplay?.en,back=()=>{},dock=null,steady=false,paused=false,initial=0,clean=false,ground=false}={}){
 if(!canShow())return null
 const film=resolve(id,route,contract)
 if(!film||!host?.isConnected||document.hidden)return null
 if(window.StrikeBrief?.current?.root?.isConnected)return null
 if(active?.root?.isConnected)return active.id===id&&active.route===film.route&&active.key===film.key?active:null
 active?.close(true)
 const prior=document.activeElement
 const root=document.createElement('dialog'),word=(a,b)=>en?b:a
 const glyph=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
 const icons={prev:'M5 4h2v16H5zm14 0L8 12l11 8Z',play:'M6 4v16l13-8Z',pause:'M5 4h5v16H5zm9 0h5v16h-5Z',next:'M17 4h2v16h-2zM5 4v16l11-8Z',close:'M5 3 3 5l7 7-7 7 2 2 7-7 7 7 2-2-7-7 7-7-2-2-7 7Z'}
 icons.voice='M2 9h4l6-5v16l-6-5H2zm13-2a7 7 0 0 1 0 10l-1.4-1.4a5 5 0 0 0 0-7.2zM18 4a11 11 0 0 1 0 16l-1.4-1.5a9 9 0 0 0 0-13z'
 icons.mute='M2 9h4l6-5v16l-6-5H2zm13-1 2.8 2.7L20.5 8 22 9.5l-2.8 2.7L22 15l-1.5 1.5-2.7-2.8-2.8 2.8-1.4-1.5 2.8-2.8-2.8-2.7z'
 const button=(cmd,label,el='')=>'<button type="button" class="sfm-ctl '+el+'" aria-label="'+label+'" data-cmd="'+cmd+'">'+glyph(icons[cmd])+'</button>'
 root.className='sl-mission-film';root.dataset.film=id
 if(film.key)root.dataset.scenario=film.key
 root.setAttribute('aria-label',word(...film.title));root.dataset.hide='yes'
 const beats=film.beats.map(x=>x*1000),end=beats.at(-1)
 root.innerHTML='<canvas aria-label="'+word(...film.title)+'"></canvas>'+button('close',word('返回','Close'),'sfm-x')+
  '<div class="sfm-bar">'+button('prev',word('上节','Previous'))+button('pause',word('暂停','Pause'))+button('next',word('下节','Next'))+
  (film.voice&&!clean?button('voice',word('旁白','Voice')):'')+
  '<input type="range" aria-label="'+word('简报进度','Briefing progress')+'" min="0" max="'+end+'" step="100" value="0"><output class="sfm-time"></output></div>'
 let canvas=root.querySelector('canvas')
 const bar=root.querySelector('input'),out=root.querySelector('output'),btn=root.querySelector('[data-cmd=pause]')
 const calm=steady||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const o=filmOptions(id,en,calm)
 const ready=initial===0&&firstPlate?.sig===plateKey(film,o)?firstPlate:null
 queuedPlate=null;firstPlate=null
 const {small,ui}=ready?.o||o
 if(ready){
   ready.canvas.setAttribute('aria-label',canvas.getAttribute('aria-label'))
   canvas.replaceWith(ready.canvas);canvas=ready.canvas
 }
 let state={closing:false,closed:false,paused,at:limit(initial,0,end),raf:0,hide:0,base:0,last:-1,indicator:null,tick:-1,entering:true}
 const fmt=t=>Math.floor(t/60000)+':'+String(Math.floor(t/1000)%60).padStart(2,'0')
 const scene=ready?.scene||stage(canvas,o),draw=ready?.draw||film.paint(scene,kit)
 if(clean){root.querySelector('.sfm-bar').hidden=true;root.querySelector('.sfm-x').hidden=true}
 document.body.appendChild(root)
 try{root.showModal()}catch{root.remove();return null}
 // The dialog, rather than a hidden control, takes initial focus.
 root.tabIndex=-1;root.focus({preventScroll:true})
 const progress=o.handheld?rail(root,beats,en):null
 // The station list excludes plain planets 14–21, the three systems and all
 // task films. Restrict the signal to the two fully synchronized master types.
 const station=/^arrival-(?:0[1-9]|1[0-3]|2[2-9]|3\d|4[0-5789]|5\d|6[02-9]|7[02-9])$/.test(id)&&
  (film.voice==='v5/'+id+'-full.mp3'||film.voice==='v5/'+id+'-radio16.mp3')
 const transit=createTransit(root,dock,calm||clean,ground,station)
 const narrator=narration(root,film.voice,state,end,word,on=>glyph(icons[on?'voice':'mute']),film.voiceEnd,film.voiceStart,station)
 function controls(){
   if(state.indicator!==state.paused){
     state.indicator=state.paused;btn.innerHTML=glyph(icons[state.paused?'play':'pause'])
     btn.setAttribute('aria-label',state.paused?word('播放','Play'):word('暂停','Pause'))
   }
   if(state.tick!==Math.floor(state.at/100)){
     state.tick=Math.floor(state.at/100);bar.value=String(state.at)
     out.value=fmt(state.at)+' / '+fmt(end)
   }
 }
 function render(){
   const t=state.at*.001
   const size=scene.begin(t)
   draw(Math.min(t,(end-1)*.001),size)
   if(station&&!calm)receivedSignal(canvas,state.at)
   const last=film.cues.at(-1)
   const cue=last&&t>=last[0]?last:film.cues.find(([a,b])=>a<=t&&t<b)
   if(cue){
     const h=Math.min(.34,(cue[1]-cue[0])*.23)
     const amount=cue===last?ramp(t,cue[0],cue[0]+h):fade(t,cue[0],cue[1],h)
     if(draw.subtitle)draw.subtitle(cue,amount,size)
     else scene.caption(cue[2],cue[3],amount,undefined,film.speaker)
   }
   progress?.update(state.at);state.last=state.at;controls()
 }
 function fitControls(){
   if(clean||(root.dataset.hide==='yes'&&!id.startsWith('arrival-'))){ui.bottom=ui.right=0;return}
   const box=bar.parentElement,quit=root.querySelector('.sfm-x')
   // A short, wide desktop window needs the same four pixels of breathing
   // room as a phone cover display. Reserve the actual visible bar height.
   const compact=root.clientHeight<490
   ui.bottom=(root.clientHeight-box.offsetTop+(compact?4:box.offsetHeight*.41))/Math.max(1,root.clientHeight)
   ui.right=Math.max(0,(root.clientWidth-quit.offsetLeft+5)/Math.max(1,root.clientWidth)-.053)
 }
 function peek(){
   if(clean||state.entering||state.closing||state.closed)return
   clearTimeout(state.hide)
   if(root.dataset.hide==='yes'){
     root.dataset.hide='no';fitControls()
     if(state.paused)render()
   }
   if(!state.paused)state.hide=setTimeout(()=>{root.dataset.hide='yes';fitControls()},2150)
 }
 let drawDue=0
 function tick(t){
   if(state.closing||state.closed)return
   if(!root.isConnected||!root.open)return close(true)
   if(!canShow())return close(true)
   state.at=narrator?.position(t)??limit(t-state.base,0,end)
   if(state.at>=end){
     state.at=end;narrator?.sync(true);clearTimeout(state.hide);root.dataset.hide='yes';fitControls();render()
     return transit.hold(finish)
   }
   if(o.handheld&&small){
     if(t+2>=drawDue){drawDue=(t-drawDue>33.34?t:drawDue)+1000/30;render()}
   }else if(state.at-state.last>=(small?31:15))render()
   state.raf=requestAnimationFrame(tick)
 }
 function jump(ms,p=false){
   if(state.closing||state.closed||!Number.isFinite(ms))return
   transit.resume();cancelAnimationFrame(state.raf)
   drawDue=0;state.paused=!!p;state.at=limit(ms,0,end)
   render();state.base=performance.now()-state.at;narrator?.sync()
   if(!state.entering){if(!state.paused)state.raf=requestAnimationFrame(tick);else peek()}
 }
 function shift(delta){
   let i=beats.findLastIndex(x=>x<=state.at)
   jump(beats[limit(i+delta,0,beats.length-2)],state.paused)
 }
 function pause(){jump(state.at>=end-1?0:state.at,!state.paused);peek()}
 function visibility(){if(document.hidden){if(root.dataset.flight==='hold')close(true);else if(!state.paused)pause()}}
 function detach(){
   if(state.closed)return
   state.closed=true;progress?.close();narrator?.dispose();transit.cancel();observer?.disconnect()
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',leave)
   if(root.open)root.close()
   root.remove();scene.destroy()
   if(active?.root===root)active=null
   if(prior?.isConnected)prior.focus({preventScroll:true})
 }
 function leave(){close(true)}
 function close(instant=false,restore=false){
   if(state.closed)return
   if(state.closing){if(instant)detach();return}
   state.closing=true;narrator?.dispose()
   cancelAnimationFrame(state.raf);clearTimeout(state.hide)
   if(instant||document.hidden||!root.isConnected||!root.open){detach();if(restore&&!instant)back();return}
   root.dataset.hide='yes'
   transit.exit(()=>{detach();if(restore)back()})
 }
 function finish(){close(false,true)}
 root.addEventListener('cancel',e=>{e.preventDefault();finish()})
 root.addEventListener('close',()=>{if(!state.closed)finish()})
 root.addEventListener('pointermove',peek,{passive:true})
 root.addEventListener('pointerdown',e=>{e.stopPropagation();peek()})
 root.addEventListener('click',e=>{
   e.stopPropagation();peek()
   const cmd=e.target.closest('button')?.dataset.cmd
   if(cmd==='close')return finish()
   if(cmd==='prev')shift(-1)
   if(cmd==='next')shift(1)
   if(cmd==='pause')pause()
   if(cmd==='voice')narrator?.toggle()
   if(e.detail&&cmd)root.focus({preventScroll:true})
 })
 root.addEventListener('keydown',e=>{
   e.stopPropagation();peek()
   if(e.key==='Escape'){e.preventDefault();return finish()}
   if(e.target===bar||e.target.closest('button'))return
   if(e.key===' '){e.preventDefault();pause()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();shift(e.key==='ArrowRight'?1:-1)}
 })
 bar.oninput=()=>jump(Number(bar.value),state.paused)
 bar.onchange=()=>root.focus({preventScroll:true})
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',leave,{once:true})
 let observedW=root.clientWidth,observedH=root.clientHeight,observedD=window.devicePixelRatio
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
   if(state.closing||state.closed)return
   if(observedW===root.clientWidth&&observedH===root.clientHeight&&observedD===window.devicePixelRatio)return
   observedW=root.clientWidth;observedH=root.clientHeight;observedD=window.devicePixelRatio
   scene.invalidate();fitControls();render()
 }):null
 observer?.observe(root)
 active={root,close,jump,render,id,key:film.key,route:film.route,get time(){return state.at},get paused(){return state.paused},duration:end}
 if(id.startsWith('arrival-')&&!clean)fitControls()
 if(ready&&!id.startsWith('arrival-')&&root.clientWidth===innerWidth&&root.clientHeight===innerHeight){state.last=0;controls()}
 else{if(ready)scene.invalidate();render()}
 transit.enter(()=>{
   if(state.closed||state.closing)return
   if(!root.isConnected||!canShow())return close(true)
   state.entering=false
   state.base=performance.now()-state.at;narrator?.sync()
   if(!state.paused)state.raf=requestAnimationFrame(tick)
   else peek()
 })
 if(!clean)window.SLStories?.remember?.(id,active.key||active.route)
 return active
}
function clear(){queuedPlate=null;firstPlate=null;active?.close(true)}
window.SLMissionFilm={register,mount,prepare,clear,stop:clear,has:id=>canShow()&&chapters.has(id),get current(){return active},
 script:(id,route,contract)=>resolve(id,route,contract)?.cues.map(row=>row.slice())||[],
 info:(id,route,contract)=>{const f=resolve(id,route,contract);return f&&{id,route:f.route,...(f.key?{key:f.key}:{}),title:f.title.slice(),beats:f.beats.slice(),duration:f.beats.at(-1),speaker:f.speaker?.slice()}},
 list:()=>!canShow()?[]:[...chapters].map(([id,v])=>({id,title:v.title.slice(),beats:v.beats.slice(),duration:v.beats.at(-1),...(v.speaker?{speaker:v.speaker.slice()}:{} )}))}
})()
