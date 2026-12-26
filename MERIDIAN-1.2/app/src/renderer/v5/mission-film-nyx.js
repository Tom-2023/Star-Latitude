// Nyx I arrival. This is a field illustration, built entirely from local
// procedural geometry. Markers never represent detected ships or safe landings.
(() => {
'use strict'
const title=['尼克斯一','Nyx I']
const beats=[0,10.62,19.56,27.26,34.39,45.2]
const cues=[
 [0.42,5.12,"哎  到啦  尼克斯一  快看那片海","Oh, there she is! Nyx One. Look at that ocean!"],
 [5.12,10.62,"你敢信吗  2954 年创世纪才开始净化这儿的大气","Can you believe Genesis only started clearing the air here in 2954?"],
 [10.62,13.82,"这才多久  列夫斯基那边都有人搬过来了","And folks from Levski are already moving in!"],
 [13.82,16.57,"要是赶上起雾  就等一会儿","If it gets foggy, give it a minute."],
 [16.57,19.56,"信我  雾一散你就知道值了","Trust me, the view’s worth it."],
 [19.56,23.01,"瞧见那些日落浆果没  它们就喜欢冷点儿的地方","See those sunset berries? They love the cold."],
 [23.01,27.26,"我都想摘几个带回去  瞧不出来有毒吧","I’d take a few home. You’d never guess they’re poisonous, would you?"],
 [27.26,31.76,"对了  差点忘了  第一军团也盯上这儿了","Oh, one more thing. The First Legion’s got its eye on this place."],
 [31.76,34.39,"那帮人还想让梅塞尔王朝回来呢","They still want the Messers back in power."],
 [34.39,36.54,"还有海盗  也得当心","And watch for pirates, too."],
 [36.54,39.76,"从地面到轨道  哪儿都可能碰上","From the ground to orbit, they could be anywhere."],
 [39.76,42.28,"真碰上了  能跑就跑","If you run into any, just get out of there."],
 [42.28,45.2,"我还想再见着你呢","I’d like to see you again!"]
]
// Keep the approved shot timings in their original time domain. Match the
// radio tape continuously through the shot boundaries, without resampling speech.
const syncPoints=[[0,0],[5.12,3.65],[10.62,8.10],[19.56,14.50],[27.26,20.70],[34.39,26.60],[39.76,30.4],[42.28,31.82],[43.73,32.63],[45.2,33.8]]
const delta=syncPoints.slice(1).map(([x,y],i)=>(y-syncPoints[i][1])/(x-syncPoints[i][0]))
const slope=syncPoints.map((_,i)=>!i?delta[0]:i===delta.length?delta[i-1]:2/(1/delta[i-1]+1/delta[i]))
function shotTime(seconds){
 if(seconds<=0)return 0
 let i=0
 while(i<delta.length-1&&seconds>=syncPoints[i+1][0])i++
 const [x0,y0]=syncPoints[i],[x1,y1]=syncPoints[i+1],h=x1-x0
 const u=Math.min(1,(seconds-x0)/h),v=1-u
 return y0+(y1-y0)*u*u*(3-2*u)+h*u*v*(slope[i]*v-slope[i+1]*u)
}
// Orthographic sphere with slowly rolling weather and pole caps. Sampling
// tables are fixed at mount, avoiding per-frame trig or a WebGL dependency.
// Only one size of selected-phone globe is retained. No worker, timer,
// device gesture or clock is created by the preloader. Its caller owns the
// idle slices and can stop immediately if another chapter takes priority.
let cachedGlobe
function globe(k,small,handheld,oneStep=false){
 if(!handheld||cachedGlobe?.small!==small){
   const job=buildGlobe(k,small)
   if(!handheld)return job.finish()
   cachedGlobe={small,job}
 }
 return oneStep?cachedGlobe.job.step():cachedGlobe.job.finish()
}
function warm(k,o){
 if(!o.handheld)return true
 const scale=Math.min(devicePixelRatio||1,2.25,Math.sqrt(o.pixels/(innerWidth*innerHeight)))
 if(!globe(k,Math.round(Math.min(innerWidth,innerHeight)*scale)<655,true,true))return false
 // Start compiling during selection. The first upload and shader-link check
 // are delayed until the map is prepared for the active scene.
 if(!sharedLayer)try{terrainGPU()}catch{sharedLayer=null}
 return true
}
function buildGlobe(k,small){
 const {C,S,tau,mix,ease,limit,rng}=k,R=rng(58721)
 const n=small?344:568,m=small?576:1024,h=m/2,canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),frame=ctx.createImageData(n,n),out=frame.data
 const a=new Float32Array(m*h*4),field=new Float32Array(65536)
 for(let i=0;i<field.length;i++)field[i]=R()
 function f(x,y,w){
   x*=w;y*=w
   const i=Math.floor(x),j=Math.floor(y),dx=x-i,dy=y-j
   const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy)
   const l=i&(w-1),r=(i+1)&(w-1),s=(j&255)<<8,t=((j+1)&255)<<8
   const top=field[s+l]+(field[s+r]-field[s+l])*u,bottom=field[t+l]+(field[t+r]-field[t+l])*u
   return top+(bottom-top)*v
 }
 function bakeTexture(start,end){
 for(let y=start,i=start*m*4;y<end;y++)for(let x=0;x<m;x++,i+=4){
   const u=x/m,v=y/h,lat=Math.abs(v-.50)*2
   const d=f(u,v,8),z=f(u,v,16)
   const j=u+.044*d+.011*z,l=.59*v+.023*z
   const x128=f(j,l,128),x256=f(j,l,256)
   const q=f(j,l,4)*.41+f(j,l,8)*.23+f(j,l,16)*.14+f(j,l,32)*.089+
    f(j,l,64)*.059+x128*.043+x256*.029
   const land=ease((q-.485)*65),hill=ease((q-.53)*7.1),shore=ease((q-.42)*14)
   const snow=ease((lat+z*.063+d*.079-.788+hill*.15)*14)
   const flora=(x128+.64*x256-.82)*.33+hill
   const r=mix(12+shore*9,79+flora*83,land)
   const g=mix(56+shore*71,130+flora*38,land)
   const b=mix(100+shore*64,99+flora*57,land)
   a[i]=mix(r,212,snow);a[i+1]=mix(g,236,snow);a[i+2]=mix(b,244,snow)
   const A=u+.042*d+.027*S(v*38+z*.29),B=v*.68+.039*d
   const cl=f(A,B,8)*.42+f(A,B,16)*.21+f(A,B,32)*.13+f(A,B,64)*.1+f(A,B,128)*.083+f(A,B,256)*.057
   a[i+3]=ease((cl-.46)*3.65)*.85
 }
 }
 const map=new Float32Array(n*n*4)
 function bakeProjection(start,end){
 for(let i=start,p=start*n*4;i<end;i++)for(let j=0;j<n;j++,p+=4){
   const y=(i+.5)*2/n-1,x=(j+.5)*2/n-1,z2=1-(x*x+y*y)
   if(z2<=0){map[p]=-1;continue}
   const z=Math.sqrt(z2),u=.959*x-.283*y,v=.283*x+.959*y
   const lat=Math.asin(limit(.98*v-.198*z,-1,1))/Math.PI+.5
   map[p]=Math.min(h-1,Math.max(0,Math.floor(lat*h)))*m
   map[p+1]=m*(.5+Math.atan2(u,.198*v+.98*z)/tau)
   const sun=.79*x-.51*y+.36*z
   map[p+2]=.07+Math.pow(Math.max(0,sun),.65)*.98
   map[p+3]=Math.pow(1-z,2.35)*(.28+.72*ease((sun+.55)*1.18))
   out[p+3]=Math.min(255,Math.round(z2*n*80))
 }
 }
 let row=0,band=0
 function step(){
   if(row<h){const start=row;row=Math.min(h,row+4);bakeTexture(start,row);return false}
   if(band<n){const start=band;band=Math.min(n,band+10);bakeProjection(start,band)}
   return band===n
 }
 function finish(){
   if(row<h){bakeTexture(row,h);row=h}
   if(band<n){bakeProjection(band,n);band=n}
   return draw
 }
 let last=-1
 const draw=t=>{
  if(t===last)return canvas
  last=t
  const scroll=((.501+t*.00478)%1)*m,wind=((.502+t*.00628)%1)*m
  for(let p=0;p<map.length;p+=4){
    const h=map[p]
    if(h<0)continue
    const u=map[p+1]
    let v=u+scroll,w=u+wind
    if(v>=m)v-=m
    if(w>=m)w-=m
    const ix=v|0,x=v-ix,j=(h+ix)*4,l=(ix===m-1?h:h+ix+1)*4
    const wx=w|0,w0=(h+wx)*4+3,w1=(wx===m-1?h:h+wx+1)*4+3
    const cloud=mix(a[w0],a[w1],w-wx),sun=map[p+2],edge=map[p+3]
    const f=sun*(1-cloud),ice=sun*cloud
    out[p]=mix(a[j],a[l],x)*f+230*ice+70*edge+3
    out[p+1]=mix(a[j+1],a[l+1],x)*f+242*ice+145*edge+7
    out[p+2]=mix(a[j+2],a[l+2],x)*f+251*ice+186*edge+13
  }
  ctx.putImageData(frame,0,0)
  return canvas
 }
 return {step,finish}
}
// Batch the moving map's original facets, in draw order. Use device pixels
// for edge coverage. Alpha applies to each face and stroke individually, as
// in the 2D renderer. A single transparent surface is shared by both passes.
let sharedLayer
function terrainGPU(){
 if(sharedLayer&&!sharedLayer.lost())return sharedLayer
 const surface=document.createElement('canvas')
 const gl=surface.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,stencil:false})
 if(!gl)return null
 const program=gl.createProgram()
 function shader(kind,source){
   const s=gl.createShader(kind)
   gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 c;
layout(location=3) in vec4 d;
layout(location=4) in vec4 fill;
layout(location=5) in vec4 pen;
layout(location=6) in vec2 m;
uniform vec4 rot,cam;
uniform vec3 look;
uniform vec2 base,dims;
uniform float opacity;
flat out vec4 ab,cd,f,s;
flat out vec3 mode;
vec2 proj(vec4 p){vec3 v=p.xyz-look;
 float j=dot(v.xy,rot.yx);
 float depth=j*rot.z+v.z*rot.w;
float k=cam.x*cam.y/max(cam.y*0.35,cam.y-depth);return (base+k*vec2(v.x*rot.x-v.y*rot.y,j*rot.w-v.z*rot.z)+vec2(cam.x*p.w,0.))*cam.z;
}
void main(){
 vec2 A=proj(a),B=proj(b),C=proj(c),D=proj(d);ab=vec4(A,B);cd=vec4(C,D);
vec2 lo=min(min(A,B),min(C,D)),hi=max(max(A,B),max(C,D));
float w=cam.z*m.x*0.5;
 int i=gl_VertexID;
vec2 pos=mix(lo-w-1.,hi+w+1.,vec2((i==1||i==2||i==4)?1.:0.,(i==2||i>=4)?1.:0.));
gl_Position=vec4(2.*pos.x/dims.x-1.,1.-2.*pos.y/dims.y,0.,1.);
vec2 e=B-A,h=C-A;mode=vec3(w,m.y,sign(e.x*h.y-e.y*h.x));f=fill;s=pen;f.a*=opacity;s.a*=opacity;
}\n`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
flat in vec4 ab,cd,f,s;
flat in vec3 mode;
uniform vec2 dims;out vec4 color;
float dist(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return dot(p-a,vec2(-v.y,v.x))*inversesqrt(max(1.e-5,dot(v,v)));
}
void main(){
 vec2 p=vec2(gl_FragCoord.x,dims.y-gl_FragCoord.y),A=ab.xy,B=ab.zw,C=cd.xy,D=cd.zw;
float r=mode.x,sd=dist(p,A,B),ink,mat=0.;
if(mode.y<2.5){vec2 v=B-A;
 float l=length(v);
 float q=dot(v,p-A)/max(.001,l);
ink=clamp(r+.5-abs(sd),0.,1.)-clamp(.5-r-abs(sd),0.,1.);ink*=clamp(min(q,l-q)+.5,0.,1.);
}
else{float dir=mode.z;
 float z=min(dir*sd,dir*dist(p,B,C));
if(mode.y<3.5)z=min(z,dir*dist(p,C,A));else z=min(z,min(dir*dist(p,C,D),dir*dist(p,D,A)));
mat=clamp(z+.5,0.,1.);ink=clamp(z+r+.5,0.,1.)-clamp(z-r+.5,0.,1.);
}
float u=s.a*ink,v=f.a*mat*(1.-u);color=vec4(s.rgb*u+f.rgb*v,u+v);
}\n`)
 gl.linkProgram(program)
 const loc={}
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 const stride=26*4
 for(let i=0;i<7;i++){
   gl.vertexAttribPointer(i,i===6?2:4,gl.FLOAT,false,stride,16*i)
   gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)
 }
 let count=0,mode
 return sharedLayer={
   lost(){return gl.isContextLost()},
   load(watch,build){
     if(mode===watch)return
     if(mode===undefined){
       if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw new Error('Nyx map shader unavailable')}
       gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
       for(const name of ['base','dims','cam','rot','look','opacity'])loc[name]=gl.getUniformLocation(program,name)
     }
     const data=build(watch)
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
     count=data.length/26;mode=watch
   },
   draw(ctx,size,base,zoom,yaw,pitch,view){
     if(gl.isContextLost()||!count)return false
     const {W,H,w,h}=size,k=w/W
     if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,w,h)}
     gl.clear(gl.COLOR_BUFFER_BIT)
     gl.uniform2f(loc.dims,w,h);gl.uniform2fv(loc.base,base);gl.uniform3fv(loc.look,view)
     gl.uniform4f(loc.cam,zoom,Math.max(W,H)*2.6/zoom,k,0)
     gl.uniform4f(loc.rot,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
     gl.uniform1f(loc.opacity,ctx.globalAlpha)
     gl.drawArraysInstanced(gl.TRIANGLES,0,6,count)
     const alpha=ctx.globalAlpha
     ctx.globalAlpha=1;ctx.drawImage(surface,0,0,w/k,h/k);ctx.globalAlpha=alpha
     return true
   }
 }
}
function paint(d,k){
 const {g,alpha,path,line,rect,ring,dot,glow,text,ticks,brackets,chevrons,hud,vignette,camera,grid,
    gradient,extrude,vector,actor,tag,target,heading,word,P}=d
 const {S,C,rng,limit,ease,mix,ramp,fade,interp,color,tau}=k
 const sun='#ffd18b',mint='#9aecc1',aqua='#9ee2fe',scarlet='#ff8279'
 let paintPlanet
 let W,H,portrait,clock
 function orbit(t,last){
   const enter=last?ramp(t,25.83,27.93):ramp(t,0,1.78)
   const near=last?0:ramp(t,6.15,9.35)
   const r=Math.min(W*(portrait?.325:.292),H*.329)*mix(1.27,1,enter)*(1+near*2.04)
   const x=W*(portrait?.51:.559)-near*W*.12,y=H*.477-near*H*.05
   const roll=-.18+.029*S(clock*.23)
   paintPlanet??=globe(k,Math.min(d.sizes.w,d.sizes.h)<655,d.handheld)
   const anim=paintPlanet(clock)
   const ray=(R,a,b=.29)=>[x+R*(C(a)*C(roll)-S(a)*S(roll)*b),y+R*(C(a)*S(roll)+S(a)*C(roll)*b)]
   glow(x,y,r*1.77,'#3fa5dc',.22)
   const pathInk='#99dafe86'
   ring(x,y,r*1.56,pathInk,1.5,Math.PI,tau,r*.46,roll)
   ticks(x,y,r*1.09,144,tau,-clock*.033,'#b1daec69',4,14,3)
   for(let j=0;j<3;j++){
     const a=clock*.036+j*tau/3
     ring(x,y,r*1.071,'#addef59e',1.46,a,a+1.46)
   }
   g.drawImage(anim,x-r,y-r,2*r,2*r)
   g.save()
   g.beginPath();g.arc(x,y,r,0,tau);g.clip()
   for(let j=0;j<4;j++){
     const v=clock*.038+j*.392
     ring(x,y,r,'#a3e6fd1e',1.25,0,tau,r*.82*Math.abs(S(v)),Math.PI*.56)
   }
   g.restore()
   for(const [z,col,size] of [[.98,'#9ddbeb41',1.96],[1,'#a1eaffad',2],[1.015,'#78dcff45',1.45]])ring(x,y,r*z,col,size,-1.6,.64)
   ring(x,y,r*1.56,pathInk,1.7,0,Math.PI,r*.46,roll)
   if(last){outbound(t,x,y,r);return}
   alpha(1-near,()=>{
     const left=portrait?W*.087:W*.091,base=portrait?Math.max(H*.17,y-r-81):y+r*.34
     const head=word('尼克斯一','NYX I'),under=word('NYX   /   01','INNER ORBIT')
     const sz=portrait?61:69
     const cover=gradient(left-30,0,left+W*.29,0,[[0,'#050e1de6'],[1,'#06101c00']])
     rect(left-30,base-sz,W*.31,sz*1.94,cover)
     text(head.slice(0,Math.ceil(ramp(t,.12,.98)*head.length)),left,base,sz,P.text,'left',W*.369,680)
     text(under,left,base+sz*.72,portrait?21:18,mint,'left',W*.313,650,true)
     const a=ray(1.56*r,2.95-.12*clock,.295)
     ring(a[0],a[1],9,sun,1.57);dot(a[0],a[1],3.5,sun)
     const b=[x+.44*r,y-r*.39]
     tag(b,word('地球化工程','Terraforming'),word('2954   /   创世纪','2954   /   GENESIS'),portrait?47:122,portrait?-87:-86,sun,ramp(t,3.52,4.35))
     const p=[x+.29*r,y+.555*r]
     target(p,39*limit(t/2),aqua)
     tag(p,word('新生海洋','New oceans'),'H₂O',portrait?-59:135,portrait?93:61,aqua,fade(t,1.21,5.36))
   })
 }

 // Height field with an inlet, wooded slopes and contour slices. Both the
 // field camp and the patrol view are illustrations, not named POIs.
 const nx=60,ny=44,pitch=14,rand=rng(6106)
 const ridge=(x,y)=>{
   const ry=y+S(x*.017+y*.011)*22-11*C(x*.031-y*.035)
   const rx=x+21*S(y*.017+3.14)-14*C(x*.029+y*.013)
   const shore=rx-.27*ry-81*S(.015*ry)-42*S(.039*ry+2.1)-26*C(.031*rx+.026*ry)-56
   const valley=ry+73-39*C(rx*.014)
   const u=ease((-shore-32)/253)
   const relief=12*S(rx*.026+ry*.011)+18*C(rx*.017-ry*.012)+4*S(rx*.092)*C(ry*.077)+
      3*C(ry*.127+rx*.041)+4*S(ry*.046-rx*.036)+5*S(ry*.069+rx*.044)
   const land=22*u-20*Math.exp(-Math.abs(valley)*.03)+relief*(.46+u*.78)-shore*.16
   const camp=ease((93-Math.hypot(x+242,y+77))/49)
   return mix(land,48,camp)
 }
 const mobile=!!d.handheld
 let renderTerrain
 function initTerrain(){
 if(renderTerrain)return
 const relief=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
   const x=(i-nx*.5)*pitch,y=(j-ny*.5)*pitch,z=ridge(x,y)
   return [x,y,Math.max(-3,z),z]
 }))
 const facets=[],forest=[],waves=[]
 function contour(q){
   const line=[]
   const lo=Math.min(...q.map(v=>v[3])),hi=Math.max(...q.map(v=>v[3]))
   for(let z=Math.max(0,Math.ceil(lo/20)*20);z<hi;z+=20){
     const pts=[]
     for(let l=0;l<q.length;l++){
       const a=q[l],b=q[(l+1)%q.length]
       if((a[3]<z)!==(b[3]<z))pts.push(interp(a,b,(z-a[3])/(b[3]-a[3])))
     }
     if(pts.length>=2)line.push([pts,z])
   }
   return line
 }
 function tone(u){
   const h=u.reduce((x,v)=>x+v[3],0)/3
   const dx=u[0][2]-u[1][2],dy=u[0][2]-u[2][2]
   const light=limit(.49+(dx*.037+dy*.022),.05,.995)
   const rgb=h<0?[24,74,108]:[39,99,92]
   const snow=ease((h-32)/103)
   return 'rgb('+rgb.map((v,i)=>Math.round(mix(v,[122,179,179][i],snow)*(.56+light*.61))).join(',')+')'
 }
 for(let j=0;j<ny;j++){
   const trees=[],row=[]
   for(let i=0;i<nx;i++){
     const a=relief[j][i],b=relief[j][i+1],c=relief[j+1][i+1],e=relief[j+1][i]
     for(const q of [[a,b,e],[b,c,e]])row.push({q,ink:tone(q),lines:contour(q)})
     const [x,y,z]=a
     if(z>9&&z<78&&Math.hypot(x+242,y+77)>48&&rand()<.385)trees.push([x,y,z,8+rand()*16])
     if(z<0&&rand()<.32)waves.push([x,y,rand()*4+11,rand()*6])
   }
   forest.push(trees);facets.push(row)
 }
 const fog=Array.from({length:51},()=>[rand(),rand(),rand(),rand()*tau])
 function cloud(layer){
   for(const [x,y,z,a] of fog){
     const i=x*W+W*(z+.3)*.23*S(clock*.19+a)
     const j=H*(.26+.45*y)+H*.06*C(clock*.18+a)
     const s=W*(.097+.23*z)
     glow(i,j,s,layer?'#bcdae3':'#84afb4',.25,H*(.05+.12*y))
   }
 }
 // Project one copy of each shared vertex. Coplanar, identically shaded
 // underwater facets can be filled together; coastlines, relief, contours,
 // forest, moving breakers and the camp retain their original geometry.
 const vertexMap=mobile?new Map():null
 if(mobile){
  let idx=0
  for(const row of relief)for(const p of row)vertexMap.set(p,idx++)
 }
 const vertices=mobile?new Array(vertexMap.size):null
 const terrain=mobile?facets.map((row,j)=>{
  const layers=[]
  for(let i=0;i<row.length;i++){
   const f=row[i],pair=i%2===0&&row[i+1]
   const water=a=>a.ink===f.ink&&!a.lines.length&&a.q.every(v=>v[3]<-3)
   if(pair&&water(f)&&water(pair)){
    const last=layers.at(-1)
    if(last?.sea&&last.ink===f.ink){
     last.v[1]=vertexMap.get(pair.q[0])
     last.v[2]=vertexMap.get(pair.q[1])
    }else layers.push({sea:true,v:[f.q[0],f.q[1],pair.q[1],f.q[2]].map(a=>vertexMap.get(a)),ink:f.ink,lines:[]})
    i++
   }else layers.push({v:f.q.map(a=>vertexMap.get(a)),ink:f.ink,lines:f.lines,line:f.q[0][3]>0&&j%4===1})
  }
  return layers
 }):null
 let layer
 function mesh(watch){
   const points=Array.from(vertexMap.keys())
   let count=0
   for(let j=0;j<ny;j++){
     for(const f of terrain[j])count+=1+(f.line?1:0)+f.lines.length
     if(!watch)count+=forest[j].length*2
   }
   const data=new Float32Array(26*count)
   const colors=new Map()
   const rgba=ink=>{
     let v=colors.get(ink)
     if(!v){
       v=ink.startsWith('#')?ink.slice(1).match(/../g).map(x=>parseInt(x,16)/255):ink.match(/\d+/g).map(x=>+x/255)
       if(v.length===3)v.push(1)
       colors.set(ink,v)
     }
     return v
   }
   let i=0
   function shape(pts,ink,pen,width){
     for(let j=0;j<4;j++){
       const p=pts[Math.min(j,pts.length-1)]
       data[i++]=p[0];data[i++]=p[1];data[i++]=p[2];data[i++]=p[4]||0
     }
     data.set(rgba(ink),i);i+=4;data.set(rgba(pen),i);i+=4
     data[i++]=width;data[i++]=pts.length
   }
   for(let j=0;j<ny;j++){
     for(const f of terrain[j]){
       const pts=f.v.map(i=>points[i])
       shape(pts,f.ink,f.ink,.98)
       if(f.line)shape(pts.slice(0,2),'#00000000','#e2f4f120',.92)
       for(const [p,z] of f.lines)shape(p,'#00000000',z?'#c1eecc74':'#a4f4ffdc',z?.73:1.93)
     }
     if(!watch)for(const [x,y,z,h] of forest[j]){
        const top=[x,y,z+h],w=h*.24
        shape([[x,y,z,0,-w],top,[x,y,z,0,w]],'#0e433d','#7fbc9cbb',.75)
        shape([[x,y,z],top],'#00000000','#609d82',1.12)
     }
   }
   return data
 }
 function prepareMap(){
   if(layer!==undefined)return
   try{
     layer=terrainGPU()
     if(layer)layer.load(false,mesh)
   }catch{sharedLayer=layer=null}
 }
 function drawTerrain(watch,base,zoom,yaw,pitch,view){
   if(layer===undefined)prepareMap()
   if(!layer)return false
   try{
     layer.load(watch,mesh)
     return layer.draw(d.context,d.sizes,base,zoom,yaw,pitch,view)
   }catch{
     // Driver/context failures must never blank the route or block narration.
     sharedLayer=layer=null
     return false
   }
 }
 function terrainTile(ctx,p,v,ink){
   const a=p[v[0]],b=p[v[1]],c=p[v[2]]
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1])
   if(v.length===4){const n=p[v[3]];ctx.lineTo(n[0],n[1])}
   ctx.closePath();ctx.fillStyle=ink;ctx.fill();ctx.lineWidth=.98;ctx.strokeStyle=ink;ctx.stroke()
 }
 function mobileSurface(pr,zoom,watch){
   let m=0
   for(const r of relief)for(const p of r)vertices[m++]=pr(p)
   const ctx=d.context
   for(let j=0;j<ny;j++){
     const row=terrain[j]
     for(let i=0;i<row.length;i++){
       const f=row[i]
       terrainTile(ctx,vertices,f.v,f.ink)
       if(f.line)path([vertices[f.v[0]],vertices[f.v[1]]],'#e2f4f120',.92)
       for(const [p,z] of f.lines)path(p.map(pr),z?'#c1eecc74':'#a4f4ffdc',z?.73:1.93)
     }
     if(!watch)trees(j,pr,zoom)
   }
 }
 function trees(j,pr,zoom){
   for(const [x,y,z,h] of forest[j]){
     const a=pr([x,y,z]),b=pr([x,y,z+h]),w=zoom*h*.24
     path([[a[0]-w,a[1]],b,[a[0]+w,a[1]]],'#7fbc9cbb',.75,'#0e433d',true)
     line(a[0],a[1],b[0],b[1],'#609d82',1.12)
   }
 }
 function forestMap(t,watch=false){
   const p=watch?ramp(t,19.95,22.37):ramp(t,7.22,9.7)
   const out=watch?ramp(t,24.45,27.76):ramp(t,13.2,15.14)
   const q=watch?.752+.025*p-.102*out:.907+.14*(1-p)+.32*out
   const zoom=Math.min(W/(portrait?855:1070),H/725)*q
   const view=watch?[-46,6,19]:[-28-(111*out),19+23*out,33]
   const yaw=watch?.35-.41*p+.18*out:-.26+.29*p+.26*out
   const pitch=watch?1.22-.32*out:.91-.28*p+.13*out
   const base=[W*.47,H*.505],pr=camera(base,zoom,yaw,pitch,view)
   grid(pr,0,0,-117,870,54,'#b3dcea3e')
   const rim=[...relief[ny],...relief.slice().reverse().map(r=>r[nx])]
   for(let j=0;j<rim.length-1;j++){
     const a=rim[j],b=rim[j+1]
     const u=pr(a),v=pr(b)
     const bg=a[3]>0?'#143036':'#0a3851'
     path([u,v,pr([b[0],b[1],-67]),pr([a[0],a[1],-67])],'#579db552',.73,bg,true)
   }
   if(mobile){
    // The still plate must be captured from the same renderer as the moving
    // facets. Switching back to thousands of 2D strokes stalls the handoff.
    d.stableLayer(p===1&&out===0?(watch?'patrol':'forest'):'',()=>{
      const batch=drawTerrain(watch,base,zoom,yaw,pitch,view)
      const backend=batch?'webgl2':'canvas2d'
      if(g.canvas.dataset&&g.canvas.dataset.nyxTerrain!==backend)g.canvas.dataset.nyxTerrain=backend
      if(!batch)mobileSurface(pr,zoom,watch)
    })
   }else{
   const vertices=new Map()
   for(const r of relief)for(const q of r)vertices.set(q,pr(q))
   for(let j=0;j<ny;j++){
     for(const {q,ink,lines} of facets[j]){
       path(q.map(a=>vertices.get(a)),ink,.98,ink,true)
       if(q[0][3]>0&&j%4===1)path([vertices.get(q[0]),vertices.get(q[1])],'#e2f4f120',.92)
       for(const [p,z] of lines)path(p.map(pr),z?'#c1eecc74':'#a4f4ffdc',z?.73:1.93)
     }
     if(!watch)trees(j,pr,zoom)
   }
   }
   for(const [x,y,l,a] of waves){
     const f=S(clock*.89+a)
     path([pr([x+f*4,y,1]),pr([x+l+f*4,y,1])],color('#a6efff',.25+.17*f),1.13)
   }
   const town=pr([-242,-77,73])
   for(const [dx,dy,dx0,dy0,h] of [[-31,-32,59,62,2],[-30,-18,21,7,14],[-30,-7,21,7,10],[8,-9,13,24,11],[-9,3,10,17,24]]){
     const x=-242+dx,y=-77+dy
     const shape=[[x,y],[x+dx0,y],[x+dx0,y+dy0],[x,y+dy0]]
     extrude(pr,shape,48,48+h,{face:h===2?'#244858':'#a1c4c9',wall:'#163944',edge:'#a2ddd4',weight:.88})
   }
   const beacon=pr([-246,-66,77])
   glow(beacon[0],beacon[1],21,mint,.75);dot(beacon[0],beacon[1],2.91,mint)
   if(!watch){
     const bump=1-ramp(t,11.3,12.49)
     alpha(bump*.69+(.5+.18*S(clock))*(1-bump),()=>cloud(true))
     const air=pr([145,173,14])
     const top=pr([-179,30,ridge(-179,30)+21])
     tag(town,word('列夫斯基移民','Settlers from Levski'),word('地表示意','ILLUSTRATIVE'),portrait?68:-71,portrait?-198:-111,mint,fade(t,8.2,11.49))
     tag(air,word('近岸湿地','Coastal wetlands'),word('局地有雾','LOCAL FOG'),portrait?-53:86,portrait?123:-82,aqua,fade(t,10.78,13.95))
     alpha(ramp(t,12.53,13.46),()=>target(top,38,sun))
     heading('02','沿海湿地','Water’s edge','SURFACE  /  WEATHER',fade(t,7.89,14.61))
   }else{
     const A=pr([-152,-91,41]),B=pr([-111,153,66])
     const turn=ramp(t,21.72,24.83)
     const rr=75*zoom*(1.37-.36*turn)
     for(let i=0;i<2;i++){
       const r=rr*(.52+.46*i)
       ring(A[0],A[1],r,color(scarlet,.53),1.65,0,tau,r*.79,-.16)
     }
     for(let i=0;i<7;i++){
       const a=clock*.16+i*2.399
       const u=rr*(.42+.099*i)
       const pos=[A[0]+u*C(a),A[1]+.87*u*S(a)]
       actor(pos,Math.atan2(B[1]-pos[1],B[0]-pos[0]),false,.72,i,scarlet)
     }
     target(B,26,mint)
     tag(A,word('第一军团','First Legion'),word('主张复辟梅塞尔王朝','MESSER LOYALISTS'),portrait?154:155,portrait?-163:-57,scarlet,fade(t,21.01,26.61))
     tag(B,word('地表示意','Schematic'),word('并非实时敌情','NOT LIVE CONTACTS'),portrait?-92:-81,portrait?141:54,aqua,fade(t,21.67,26.55))
     const beam=[B,pr([-48,194,48]),pr([61,176,43]),pr([195,112,82]),pr([331,24,141])]
     const route=vector(beam,ramp(t,24.27,26.29),mint,2)
     actor(route.xy,route.heading,true,.85,0,mint)
     heading('04','留意地面动静','Eyes on the ground','FIELD NOTES  /  SECURITY',fade(t,20.61,26.87))
   }
 }

 renderTerrain=forestMap
 if(mobile&&typeof window.requestIdleCallback==='function')window.requestIdleCallback(()=>{
   if(g.canvas.isConnected&&!document.hidden)prepareMap()
 },{timeout:1500})
 }
 let queued=false
 function prepareSurface(){
   if(!mobile||queued||renderTerrain||!g.canvas.isConnected||typeof window.requestIdleCallback!=='function')return
   queued=true
   window.requestIdleCallback(()=>{
     if(!g.canvas.isConnected||document.hidden){queued=false;return}
     initTerrain()
   },{timeout:1200})
 }
 function forests(t,watch){
    if(!renderTerrain)initTerrain()
    renderTerrain(t,watch)
 }
 // A botanical pictogram, not a rendered collectible or plant locator.
 function sample(t){
   const f=ramp(t,14.02,15.35),zoom=Math.min(W*.31,H*.296)
   const x=W*.49,y=H*.472
   const scale=zoom/244*(1.22-.22*f)
   const p=camera([x,y],scale,.32-.47*f-.08*S(clock*.48),.33+.09*S(clock*.8),[0,-8,176])
   glow(x,y,zoom*1.34,'#1e7392',.18)
   for(const c of [1,-1]){
     const phi=clock*.23*c+c
     ring(x,y,zoom*1.02,'#76d3ec57',1.52,phi,phi+1.56)
     ring(x,y,zoom*.98,'#8fdaed6a',1.25,-phi,-phi+.92)
   }
   ticks(x,y,zoom*1.12,124,tau,-clock*.012,'#94d2ed93',4,10,6)
   brackets(x-zoom,y-zoom,zoom*2,zoom*2,26,'#e3f7eeb7')
   const origin=p([-85,0,-24]),stem=[origin]
   for(let i=1;i<=33;i++){
     const q=i/33
     stem.push(p([-85+q*133-34*S(q*Math.PI*2.35),-5+21*S(q*3.1),q*347-24]))
   }
   path(stem,'#64b28e',5);path(stem,'#a3ecb975',2)
   function leaf(i,dir,z){
     const b=stem[i],len=(94+i*1.13)*scale,run=dir*len*(1+.21*S(i))
     const arr=[],base=[]
     for(let j=0;j<=18;j++){
       const u=j/18,h=Math.pow(S(u*Math.PI),.9)
       const a=[b[0]+run*u,b[1]-(z*u+25*S(u*Math.PI))*scale],tip=[-dir*9*scale*h,22*scale*h]
       arr.push([a[0]-tip[0],a[1]-tip[1]])
       base.push([a[0]+tip[0],a[1]+tip[1]])
     }
     path(arr.concat(base.slice().reverse()),'#84d5ad',1.15,'#0c373c',true)
     const spine=arr.map((a,j)=>interp(a,base[j],.5));path(spine,'#7cd8a8',1.34)
     for(let j=2;j<17;j+=2)path([arr[j],spine[Math.max(j-3,0)],base[j]],'#74c9b480',.94)
   }
   for(const [i,dir,z] of [[7,1,-32],[11,-1,11],[14,1,28],[19,-1,39],[24,1,6],[30,-1,46],[33,1,81]])leaf(i,dir,z)
   const bunch=[]
   for(const [index,dir] of [[14,-1],[21,1],[26,-1],[30,1]]){
     const base=stem[index]
     for(let i=0;i<5;i++){
       const angle=i*2.4+index,r=(14+3*S(i+index))*scale
       const px=base[0]+dir*(61+C(angle)*28)*scale
       const py=base[1]+(26+S(angle)*26)*scale
       path([base,[(base[0]+px)*.5,base[1]-9*scale],[px,py]],'#91c3a8',1.79)
       bunch.push([px,py,r])
     }
   }
   for(const [x,y,r] of bunch){
     const c=g.createRadialGradient(x+r*.24,y-r*.45,.1,x,y,r)
     c.addColorStop(0,'#ffdd95');c.addColorStop(.44,'#e8884d');c.addColorStop(1,'#672b32')
     dot(x,y,r,c);ring(x,y,r,sun,1.35)
     ring(x,y,r*.57,'#ffe9c596',1.24,-2.3,-.38)
   }
   const z=y+zoom*(2*((.27*clock+.7)%1)-1)
   rect(x-zoom,z,zoom*2,1.25,'#affaff6e')
   const show=ramp(t,17.73,18.46)
   tag(bunch[17],word('日落浆果','Sunset berries'),word('喜冷  /  采集物','COOL CLIMATES'),portrait?48:132,portrait?-188:-84,sun,f)
   tag(bunch[4],word('有毒  请勿食用','Poisonous'),word('误食会引起痉挛','UNSAFE FOR HUMANS'),portrait?-44:-129,portrait?155:72,scarlet,show)
   heading('03','当地采集物','Local harvest','FLORA  /  SPECIMEN',f)
 }
 const spread=rng(771310)
 const raiders=Array.from({length:4},(_,i)=>{
   const n=2+(i%3),phase=spread()*tau
   return Array.from({length:n},(_,j)=>{
     const a=phase+tau*j/n+spread()*.14,z=.50+.51*spread()
     return [z*C(a),z*S(a),spread()*tau]
   })
 })
 function outbound(t,x,y,r){
   const hold=32.31,launch=32.54
   const p=ramp(t,27.92,hold)
   const coast=[x-.43*r,y+.77*r],end=[W*(portrait?.81:.805),H*.344]
   const track=Array.from({length:69},(_,j)=>{
     const v=j/68,q=interp(coast,end,v)
     return [q[0]+.069*W*S(Math.PI*v),q[1]+.158*H*S(Math.PI*v)]
   })
   const bloom=ramp(t,31.97,32.55),charge=ramp(t,31.82,32.63)
   const warp=limit((t-launch)/.52),flash=fade(t,32.53,33.32,.177)
   const still=d.steady
   const shift=still?0:warp*warp*W*.53
   const bearing=portrait?-.644:-.468
   const flight=d.runner(track,p)
   // Preserve the curve tangent right up to the bank. The relight, exit
   // vector and the final streak all use the same local ship coordinates.
   alpha(1-ramp(t,launch,33.02),()=>vector(track,p,mint,2.19))
   const a=mix(flight.heading,bearing,ramp(t,31.86,32.41))
   const X=flight.xy[0]+C(a)*shift,Y=flight.xy[1]+S(a)*shift
   if(!still)alpha(bloom*(1-ramp(t,32.81,33.27)),()=>{
     g.save();g.translate(...end);g.rotate(bearing)
     const v=1-ramp(t,32.73,33.31),q=shift+.94
     if(warp>0){
       for(let i=-4;i<=4;i++){
         const h=i*2.13+.4*S(2*i)
         line(q*.21*(1-v)-8,h,q,h*.61,color(i%2?mint:aqua,.67),1.7)
       }
       glow(q*.54,0,q*.63+18,aqua,.62*v,21)
       line(-12,0,q,0,'#f4feff',3.29*v)
     }
     glow(0,0,141,aqua,.53*flash)
     const radius=9+26*(1-bloom)+92*warp
     for(let i=0;i<10;i++){
       const angle=i*.628+clock
       ring(0,0,radius*.4,color(aqua,.87*v),1.5,angle,angle+.42,radius)
     }
     glow(0,0,4+151*flash,'#d3f8ff',flash*.85,12+flash*14)
     line(0,-84*flash,0,84*flash,color('#f3fdff',.63*flash),.78)
     g.restore()
   })
   alpha(1-ramp(t,still?launch:32.94,33.17),()=>{
     g.save();g.translate(X,Y);g.rotate(a)
     glow(0,0,36,mint,.26)
     path([[24,0],[-7,8],[-13,15],[-18,15],[-15,-15],[-13,-15],[-7,-8]],mint,1.9,'#143847',true)
     line(11,0,-18,0,mint,2.5)
     line(-42,0,-19,0,mint,1.29)
     glow(-14,0,7+charge*38,aqua,.83*charge,12)
     for(const i of [-1,1])line(-13,i*6,-13-charge*25,i*6,color('#f3fdff',charge),1.87)
     g.restore()
   })
   // Published briefings are diagrams. Scatter is sampled once, never from
   // game events, and never per draw: replay and scrubbing stay frame-stable.
   const sum=fade(t,26.77,32.96,.66)
   alpha(sum,()=>{
     const tall=portrait&&H>W*1.86
     const labels=[word('地表','Surface'),word('低空','Low altitude'),word('大气层外','Exosphere'),word('轨道外','Beyond orbit')]
     const radius=portrait?25:26
     const sites=[[-.392,.269],[-.673,-.152],[-.928,-.636],tall?[-.163,-1.437]:portrait?[.254,-1.09]:[-.828,-1.018]]
     const left=.065*W,ht=portrait?28:23,off=tall?.186*H:portrait?.508*H:.275*H
     const area=portrait?.272*W:Math.max(260,Math.min(365,W*.21))
     const edge=left+area
     const gap=ht*1.47
     const start=off+2.92*ht
     const h=start+gap*3+ht-off
     rect(left-21,off-ht,area+49,h+ht,gradient(left-21,off,edge+31,off,[[0,'#071121df'],[.68,'#071121cc'],[1,'#030e1b00']]))
     rect(left-11,off-ht*.55,3,ht*1.13,scarlet)
     text(word('海盗风险','Piracy risk'),left+4,off,ht*1.11,scarlet,'left',area-20,640)
     text(word('分布示意  /  非实时','ILLUSTRATION ONLY'),left+4,off+ht*1.17,.68*ht,P.text,'left',area-8,600,true)
     for(let i=0;i<4;i++){
       const n=i,anchor=27.09+i*.975
       const on=ramp(t,anchor,anchor+.38)
       const aim=fade(t,anchor,anchor+(i===3?1.94:1.22),.32)
       const [u,v]=sites[i]
       const j=[x+(u+.015*C(i+clock*.54))*r,y+(v+.016*S(clock*.31+i))*r]
       const ly=start+n*gap
       const col=color(scarlet,.29+on*.445+aim*.26)
       rect(left+3,ly-2,9+10*aim,4,col)
       text(labels[i],left+36,ly,ht*.86,on>.01?col:'#81939e','left',area-52,580)
       if(on<.01)continue
       alpha(aim,()=>{
         const q=[edge-8,ly],b=[(portrait?edge+16:Math.min(edge+92,j[0]-9)),ly]
         const k=interp(b,j,ramp(t,anchor,anchor+.46))
         path([q,b,k],color(scarlet,.56),1.58)
         dot(...q,2.7,scarlet)
         ring(...j,radius*1.62,scarlet,1.5,-.84,.45)
         ring(...j,radius*1.62,scarlet,1.5,2.3,3.59)
       })
       alpha((.71+.29*aim)*on,()=>{
         const pack=raiders[i]
         for(const [h,v,n] of pack){
           const a=j[0]+h*radius+C(n+clock*.46)*4,b=j[1]+v*radius+S(n+clock*.6)*4
           actor([a,b],Math.atan2(Y-b,X-a)+.18*S(n+clock*.24),false,.64+.14*aim,n,scarlet)
         }
       })
     }
   })
   const b=fade(t,30.15,32.77,.51)
   tag(end,word('量子跃迁','Quantum jump'),word('脱离接触','BREAK CONTACT'),portrait?-54:-77,-67,mint,b)
   heading('05','回程留个心眼','On your way out','DEPARTURE  /  CAUTION',ramp(t,26.43,27.21))
 }
 return (seconds,size)=>{
   const t=shotTime(seconds)
   ;({W,H,portrait}=size);clock=d.clock
   if(seconds<7)prepareSurface()
   alpha(ramp(t,9.04,7.42),()=>orbit(t,false))
   alpha(fade(t,7.42,15.36,1.54),()=>forests(t))
   alpha(fade(t,13.81,21.24,1.49),()=>sample(t))
   alpha(fade(t,19.81,27.48,1.41),()=>forests(t,true))
   alpha(ramp(t,26.07,27.56),()=>orbit(t,true))
   vignette(.68)
   hud()
   const a=W*.947-d.rightGap,b=H*.083
   text(word('到达简报  /  示意','SCHEMATIC'),a,b,portrait?19:17,'#a1c8cf','right',W*.283,570)
   chevrons(a-38,b+20,4,'#9bc9d69c',6,6,10)
 }
}
// Original narrator, a freight pilot on the Levski run. Display credit only.
const speaker=['米拉·凯德','Mira Kade','#ffd18b']
window.SLMissionFilm?.register('nyx',{title,beats,cues,speaker,paint,warm,voice:"v5/nyx-mira.mp3"})
})()
