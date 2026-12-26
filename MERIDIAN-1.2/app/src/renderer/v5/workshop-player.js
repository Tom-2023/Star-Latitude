// Star Latitude · Local community storyboard. Procedural charts, no downloaded assets.
// The only imported values used here are bounded labels, durations, a theme and six scene IDs.
;(()=>{
'use strict'
const tau=2*Math.PI,C=Math.cos,S=Math.sin,cap=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>(x=cap(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t
const blend=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t))
const color=(hex,a)=>hex+Math.round(cap(a)*255).toString(16).padStart(2,'0')
const assets={
 system:['星系航线','ROUTE'],arrival:['抵达坐标','APPROACH'],squad:['小队推进','FORMATION'],
 target:['敌情标记','CONTACTS'],station:['任务区域','STATION'],return:['撤离航线','EXTRACTION']
}
const themes={
 atlas:{bg:'#04121f',mist:'#143b51',plate:'#0a2334',wall:'#1f4e66',ink:'#ecf9ff',muted:'#a5c5d9',line:'#5493b6',a:'#78e2ff',b:'#ffd490',friend:'#75ebad',enemy:'#ff806b'},
 amber:{bg:'#180f0c',mist:'#43281a',plate:'#2d1b12',wall:'#694129',ink:'#fff3df',muted:'#e7c7aa',line:'#ad7950',a:'#ffc06b',b:'#fff2b6',friend:'#86ecd4',enemy:'#ff715f'},
 pearl:{bg:'#f0f4f5',mist:'#ccdce4',plate:'#d2e1e9',wall:'#abbfcd',ink:'#122b40',muted:'#3d5c73',line:'#567e97',a:'#005a87',b:'#855520',friend:'#006947',enemy:'#a32742'}
}
const handles=new WeakMap()
const short=(text,limit)=>typeof text==='string'?Array.from(text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/g,' ').trim()).slice(0,limit).join(''):''
function script(doc){
 if(doc?.kind!=='story'||doc.schema!==1||!Object.hasOwn(themes,doc.theme)||!Array.isArray(doc.scenes)||doc.scenes.length<1||doc.scenes.length>16)return null
 const title=short(doc.title,128),author=short(doc.author,80),steps=[]
 if(!title||!author)return null
 let end=0
 for(const row of doc.scenes){
  if(typeof row?.asset!=='string'||!Object.hasOwn(assets,row.asset)||!Number.isFinite(row.seconds)||row.seconds<2||row.seconds>15)return null
  const zh=short(row.zh,42),en=short(row.en,110)
  if(!zh&&!en)return null
  const at=end
  end+=row.seconds
  if(end>120.00001)return null
  steps.push({at,end,asset:row.asset,zh,en})
 }
 return {title,author,steps,end,p:themes[doc.theme]}
}
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const orbit=(r,a)=>[C(a)*r,S(a)*r]
const flight=(a,b,c,d,t)=>blend(blend(blend(a,b,t),blend(b,c,t),t),blend(blend(b,c,t),blend(c,d,t),t),t)
function list(n,draw){return Array.from({length:n},(_,i)=>draw(i))}
function globeModel(){
 // Equal-area sample bands; rotate in model space, then clip the far hemisphere.
 const points=[]
 for(let i=0;i<76;i++){
  const y=(i+.5)/38-1,r=Math.sqrt(1-y*y),n=Math.floor(147*r)
  for(let j=0;j<n;j++){
   const a=tau*(j+(i%2)/2)/n,x=r*S(a),z=r*C(a)
   const f=.74*S(5*x+2*z-4*y)+.6*C(5*y+3*z-2*x)+.42*S(11*z+6*x)+.26*S(17*x-15*y+6*z)+.16*C(40*y+34*z)+.08*S(116*x)
   if(f>.15)points.push([x,y,z,f<.34])
  }
 }
 return points
}
let ground
const font=(px,weight=500,fixed=false)=>weight+' '+px+'px '+(fixed?'Consolas, "SFMono-Regular", monospace':'"Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif')
function canvasArt(g,p){
 function stroke(pts,c=p.line,w=1,closed=false,fill){
  if(!pts.length)return
  g.beginPath();g.moveTo(...pts[0])
  for(let i=1;i<pts.length;i++)g.lineTo(...pts[i])
  if(closed)g.closePath()
  if(fill){g.fillStyle=fill;g.fill()}
  if(w>0){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 }
 const line=(a,b,c,w)=>stroke([a,b],c,w)
 function ring(x,y,r,c,w=1,a=0,b=tau,fill){
  g.beginPath();g.arc(x,y,r,a,b)
  if(fill){g.fillStyle=fill;g.fill()}
  if(w>0){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 }
 const dot=(x,y,r,c)=>ring(x,y,r,c,0,0,tau,c)
 function glint(x,y,r,c,opacity=.25){
  const h=g.createRadialGradient(x,y,0,x,y,r)
  h.addColorStop(0,color(c,opacity));h.addColorStop(1,color(c,0));dot(x,y,r,h)
 }
 function label(s,x,y,px,c=p.ink,align='left',w=600,mono=false){
  g.font=font(px,w,mono);g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)
 }
 function isolated(x,y,angle,draw){
  g.save();g.translate(x,y);g.rotate(angle);draw();g.restore()
 }
 function dashed(arr,c,w=1,pair=[3,5]){
  g.setLineDash(pair);stroke(arr,c,w);g.setLineDash([])
 }
 function aim(x,y,r,c,angle=0){
  isolated(x,y,angle,()=>{
   for(let j=0;j<4;j++){
    stroke([[r*.46,-r],[r,-r],[r,-r*.46]],c,1.7)
    g.rotate(tau*.25)
   }
  })
 }
 function compass(x,y,r,c,count=64,angle=0,major=8){
  isolated(x,y,angle,()=>{
   g.beginPath()
   for(let i=0;i<count;i++){
    const a=i*tau/count
    g.moveTo(...orbit(r,a));g.lineTo(...orbit(r+(i%major?3:8),a))
   }
   g.strokeStyle=c;g.lineWidth=1;g.stroke()
  })
 }
 function contact(pt,angle,c,size=1,cone=false){
  isolated(...pt,angle,()=>{
   g.scale(size,size)
   if(cone)stroke([[0,0],...list(10,i=>orbit(34,-.38+.76*i/9))],color(c,.68),.8,true,color(c,.14))
   stroke([[10,0],[-4,-5],[-1,0],[-4,5]],c,1.2,true,c)
   dot(-5,0,2.2,c)
  })
 }
 function route(fn,progress,c,head=true){
  const points=list(53,i=>fn(i/52))
  dashed(points,color(c,.65),1.3,[4,4])
  const current=fn(progress),prev=fn(Math.max(0,progress-.025))
  const n=Math.ceil(progress*52)
  stroke([...points.slice(0,n),current],c,2)
  if(head){glint(...current,22,c,.38);contact(current,Math.atan2(current[1]-prev[1],current[0]-prev[0]),c,1.12)}
 }
 function planet(x,y,r,phase,tilt,c=p.a){
  isolated(x,y,tilt,()=>{
   const u=C(phase),v=S(phase)
   const project=(x,y,z)=>[x*u+z*v,.95*y-.31*(z*u-x*v),.31*y+.95*(z*u-x*v)]
   glint(-.35*r,-.35*r,1.18*r,c,.12)
   ring(0,0,r+4,color(c,.36),1.5)
   ring(0,0,r+6,color(c,.6),2.3,3.35,4.7)
   const sphere=g.createRadialGradient(-.52*r,-.56*r,r*.09,-.28*r,-.32*r,r*1.34)
   sphere.addColorStop(0,p.wall);sphere.addColorStop(.56,p.plate);sphere.addColorStop(1,p.bg)
   ring(0,0,r,c,1,0,tau,sphere)
   g.save();g.clip()
   for(let a=-1.2;a<=1.3;a+=.4){
    const points=list(47,i=>{const b=(i/46-0.5)*Math.PI;return [r*C(a)*S(b),r*(S(a)*.95-C(a)*C(b)*.31)]})
    stroke(points,color(c,.23),.9)
   }
   for(let i=0;i<12;i++){
    const a=i*tau/12+phase
    if(C(a)<0)continue
    stroke(list(51,j=>{const b=(j/50-.5)*Math.PI;return [r*C(b)*S(a),r*(S(b)*.95-C(b)*C(a)*.31)]}),color(c,.24),.95)
   }
   if(r>40){
    ground??=globeModel()
    const pale=color(c,.33),shore=color(c,.8),dark=color(c,.14),s=r*.014
    for(const [px,py,pz,rim] of ground){
     const [X,Y,Z]=project(px,py,pz)
     if(Z<0)continue
     g.fillStyle=X+Y>.43?dark:rim?shore:pale
     const q=rim?1.35*s:s
     g.fillRect(r*X-q/2,r*Y-q/2,q,q)
    }
   }
   g.restore()
  })
 }
 function projection(angle,pitch){
  const ca=C(angle),sa=S(angle),sh=S(pitch),ch=C(pitch)
  return (x,y,z=0)=>[x*ca-y*sa,(x*sa+y*ca)*sh-z*ch]
 }
 function block(pr,x,y,w,h,z,c=p.line,fill=p.wall,bottom=0){
  const vertices=e=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(q=>pr(...q,e))
  const low=vertices(bottom),top=vertices(z)
  stroke(low,c,.8,true,color(p.plate,.93))
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   stroke([low[i],low[j],top[j],top[i]],color(c,.7),.6,true,i%2?p.plate:p.bg)
  }
  stroke(top,c,1,true,fill)
 }
 function field(pr,offset=0){
  for(let i=-10;i<=10;i++){
   const c=color(p.line,i%4?.19:.37),w=i%4?.8:1.1
   line(pr(i*36,-350),pr(i*36,350),c,w)
   line(pr(-360,i*36+offset),pr(360,i*36+offset),c,w)
  }
 }
 return {stroke,line,ring,dot,glint,label,isolated,dashed,aim,compass,contact,route,planet,projection,block,field}
}

function sequences(g,p,d){
 const {stroke,line,ring,dot,glint,label,isolated,dashed,aim,compass,contact,route,planet,projection,block,field}=d
 function orbitPath(pr,r,z=0,a=0,b=tau,n=84){
  return list(n+1,i=>pr(...orbit(r,mix(a,b,i/n)),z))
 }
 function cross(x,y,c=p.line,size=5){
  line([x-size,y],[x+size,y],c);line([x,y-size],[x,y+size],c)
 }
 function wave(q,t,c){
  const u=t%1
  ring(...q,9+u*26,color(c,.68*(1-u)),1.25)
  ring(...q,7,c,1.5)
  dot(...q,2.5,c)
 }
 // Each view is framed against a short-axis design height. Change framing,
 // not the aspect ratio of planets or ships, on a portrait receiver.
 function system(t,pt,vertical){
  const a=vertical?[-41,90]:[-136,24],b=vertical?[77,-134]:[190,-63]
  const r=vertical?102:121
  isolated(...a,-.53,()=>{
   const tracks=projection(0,.36)
   for(const ringRadius of [r+54,r+126,r+205])stroke(orbitPath(tracks,ringRadius),color(p.a,.22),1.1)
  })
  planet(...a,r,t*.091+.76,-.28)
  planet(...b,vertical?40:52,t*.09-1,.33,p.b)
  isolated(...a,-.53,()=>{
   const tracks=projection(0,.36)
   stroke(orbitPath(tracks,r+54,0,.23,3.12),color(p.a,.62),1.5)
   const sat=tracks(...orbit(r+54,1.05+t*.15))
   dot(...sat,3,p.b);aim(...sat,7,p.b,.78)
  })
  const start=[a[0]+r*.56,a[1]+r*.16],end=[b[0]-(vertical?27:38),b[1]+15]
  const fn=x=>flight(start,vertical?[194,40]:[40,125],vertical?[-103,-60]:[53,-160],end,x)
  route(fn,.04+.92*pt,p.friend)
  wave(end,t*.56,p.b);ring(...b,vertical?52:66,color(p.b,.59),1)
  compass(...b,vertical?54:68,color(p.b,.58),48,t*.04)
  aim(...start,10,p.friend,.78)
  cross(...start,p.friend)
  for(let j=1;j<=3;j++)dot(...fn(j*.25),2,p.friend)
 }
 function arrival(t,pt,vertical){
  const pr=projection(-.54+.09*S(.32*t),vertical?.96:.69)
  field(pr)
  for(let j=0;j<3;j++){
   const [x,y,u]=[[-192,-20,56],[156,-155,52],[139,183,46]][j]
   for(let l=0;l<7;l++){
    const radius=u+l*7
    const pts=list(99,i=>{
     const a=i*tau/98
     const r=radius*(1+.19*S(3*a+j)+.115*C(5*a)+.05*C(9*a+l*.19))
     return pr(x+C(a)*r,y+S(a)*r*.71,24-l*4)
    })
    stroke(pts,color(p.a,.16+l*.025),1)
   }
  }
  for(let j=0;j<3;j++){
   const radius=42+j*18
   const row=orbitPath(pr,radius,0,0,tau,8)
   stroke(row,j===0?p.a:color(p.a,.45),1.8,true,j===0?p.plate:null)
  }
  stroke(orbitPath(pr,31,0,t*.42,t*.42+4.12),p.a,3)
  for(let i=0;i<4;i++){
   const a=tau*i/4
   line(pr(...orbit(42,a)),pr(...orbit(67,a)),p.a,1.8)
   cross(...pr(...orbit(115,a)),p.line)
  }
  const landing=pr(0,0)
  const start=vertical?pr(-103,140,19):pr(-206,14,12)
  const ship=q=>flight(start,pr(-42,127,25),pr(0,0,138),pr(0,0,4),q)
  dashed([landing,pr(0,0,171)],color(p.a,.7))
  route(ship,.04+pt*.94,p.friend)
  const z=mix(138,2,pt)
  const box=orbitPath(pr,46,z,0,tau,8)
  stroke(box,color(p.friend,.55),1.5)
  for(let i=0;i<8;i+=2)line(box[i],pr(...orbit(46,i*tau/8)),color(p.friend,.23),1)
  aim(...landing,62,p.a,.2)
  const pulse=(t*.42%1)
  stroke(orbitPath(pr,87+29*pulse),color(p.a,.6-pulse*.56),1.1)
 }
 function squad(t,pt,vertical){
  const pr=projection(vertical?-.1:-.29+.045*S(.38*t),vertical?1.28:.93)
  field(pr)
  const blocks=[[-194,-165,91,110],[-80,-166,36,60],[36,-169,64,57],[133,-163,64,86],
   [-223,-29,69,79],[-134,-22,77,38],[-196,90,92,53],[-86,86,32,69],
   [74,-39,101,36],[64,58,32,94],[123,52,90,74]]
  for(const [i,[x,y,w,h]] of blocks.entries()){
   const z=9+i%3*6
   block(pr,x,y,w,h,z,p.line,p.plate)
   if(w>58){
    stroke([[x+5,y+9],[x+w-8,y+9],[x+w-8,y+16],[x+5,y+16]].map(q=>pr(...q,z)),color(p.a,.53),1,true)
    for(let j=0;j<4;j++)line(pr(x+6+j*6,y+22,z),pr(x+9+j*6,y+26,z),color(p.a,.6),1)
   }
  }
  const path=q=>flight(pr(-24,148),pr(-26,46),pr(37,35),pr(4,-117),q)
  dashed(list(44,i=>path(i/43)),color(p.friend,.74),1.5)
  const goal=path(1)
  aim(...goal,14,p.b,Math.PI/4)
  wave(goal,t*.42,p.b)
  const dots=list(4,i=>{
   const u=.2+.73*pt-i*.065
   const [x,y]=path(u)
   return [x+(i%2?-1:1)*(16+i*2),y+i*9]
  })
  stroke(dots,color(p.friend,.54),1.1,true,color(p.friend,.07))
  dots.forEach((q,i)=>{
   const angle=-1.57+(i%2?-.52:.52)+.12*S(t*1.08+i)
   ring(...q,8.5,color(p.friend,.59),1)
   contact(q,angle,p.friend,1.08,true)
   label('0'+(i+1),q[0]+(i%2?-17:17),q[1]+2,12,p.friend,i%2?'right':'left',600,true)
  })
 }
 function target(t,pt,vertical){
  const r=vertical?137:144
  const a=t*.87-2.45
  for(let i=1;i<=4;i++)ring(0,0,r*i/4,color(p.a,i===4?.58:.21),1.1)
  compass(0,0,r+5,color(p.a,.7),96,-Math.PI/2)
  for(let j=0;j<8;j++)line([0,0],orbit(r,j*tau/8),color(p.line,.44),1)
  // Fill each radar sector from the centre, avoiding a large blur filter.
  for(let i=0;i<25;i++){
   const u=a-i*.031
   stroke([[0,0],orbit(r-2,u),orbit(r-2,u-.033)],p.a,0,true,color(p.a,.14*(1-i/25)))
  }
  line([0,0],orbit(r-1,a),p.a,1.4)
  contact([0,0],-.91,p.friend,1.3,true)
  for(const [i,[x,y,vx,vy]] of [[-97,-28,28,-17],[47,-103,17,36],[91,-39,-12,27],[57,81,-24,-12]].entries()){
   const q=[x+vx*pt,y+vy*pt],angle=Math.atan2(vy,vx)
   const c=i===3?p.b:p.enemy
   dashed([[q[0]-vx*1.1,q[1]-vy*1.1],q],color(c,.67))
   const k=(a-Math.atan2(q[1],q[0])+tau*2)%tau
   glint(...q,25,c,.19+.38*Math.exp(-k))
   contact(q,angle,c,1.12,true)
   label('0'+(i+1),q[0]+12,q[1]-10,12,c,'left',600,true)
   if(i===1)aim(...q,17,c)
  }
 }
 function station(t,pt,vertical){
  const yaw=.21*t+.08
  const pr=projection(yaw,vertical?.68:.58)
  stroke(orbitPath(pr,211,-9),color(p.a,.29),1.4)
  dashed(orbitPath(pr,188,11),color(p.a,.46))
  const wheel=(a,b,w,height)=>{
   const row=(r,h)=>orbitPath(pr,r,h,a,b,9)
   const outer=row(w,height),base=row(w,-height),inner=row(w-18,height)
   stroke([...base,...outer.slice().reverse()],p.line,1,true,p.plate)
   stroke([...outer,...inner.reverse()],p.a,1,true,p.wall)
   stroke(row(w-7,height),color(p.b,.6),1)
   line(outer[0],base[0],p.a)
  }
  for(const front of [false,true]){
   for(let j=0;j<12;j++){
    const a=tau*j/12
    if((S(a+yaw)>0)!==front)continue
    const local=(x,y,h)=>pr(x*C(a)-y*S(a),x*S(a)+y*C(a),h)
    if(j%2===0){
     block(local,26,-5,105,10,5,p.line,p.plate,-6)
     line(local(49,0,5),local(112,0,5),p.a,1.6)
    }
    wheel(a-.22,a+.22,145,8)
    block(local,142,-8,14,16,14,p.a,p.plate,-12)
    dot(...local(156,0,15),2.3,j%3===0?p.b:p.a)
   }
   if(front)break
   for(let i=0;i<7;i++){
    const z=i*23-67,r=[23,29,36,56,40,31,19][i]
    const top=orbitPath(pr,r,z,0,tau,8),low=orbitPath(pr,r,z-17,0,tau,8)
    stroke(low,p.line,1,true,p.plate)
    for(let j=0;j<8;j++){
     stroke([low[j],low[j+1],top[j+1],top[j]],p.line,1,true,j%2?p.plate:p.wall)
    }
    stroke(top,p.a,1.15,true,p.plate)
    if(i%2===0)stroke(orbitPath(pr,r-5,z,0,tau,8),p.b,1.5)
   }
   line(pr(0,0,71),pr(0,0,130),p.a,1.5)
   wave(pr(0,0,131),t*.63,p.b)
  }
  const probe=pr(...orbit(187,-yaw+2.88-.98*pt),9)
  contact(probe,.35,p.friend,1.1)
  const target=pr(...orbit(148,0),18)
  aim(...target,17,p.b,.78)
  line(target,[target[0]+13,target[1]-23],p.b)
 }
 function exit(t,pt,vertical){
  const pr=projection(vertical?-.22:-.39,.49)
  field(pr)
  const gate=vertical?[2,-90]:[139,-29],h=vertical?68:98
  isolated(...gate,vertical?-.16:.23,()=>{
   for(let j=3;j>=0;j--){
    const x=j*12
    const pts=list(97,i=>[x+C(tau*i/96)*h*.47,S(tau*i/96)*h])
    stroke(pts,color(p.a,j?.41:.9),j?1:2)
    if(j>0)continue
    for(let i=0;i<8;i++){
     const a=tau*i/8+t*.2
     line([C(a)*h*.47,S(a)*h],[C(a)*h*.47+36,S(a)*h],color(p.a,.57),1.25)
    }
    glint(0,0,85,p.a,.2)
   }
  })
  const origin=vertical?[-54,134]:[-216,81]
  const fn=q=>flight(origin,vertical?[38,126]:[-145,21],vertical?[-80,16]:[8,83],gate,q)
  const u=.23+.77*pt
  const ship=fn(u),future=fn(u+.02)
  const angle=Math.atan2(future[1]-ship[1],future[0]-ship[0])
  route(fn,u,p.friend,false)
  isolated(...ship,angle,()=>{
   const scale=1.15-.43*pt
   g.scale(scale,scale)
   for(const side of [-1,1]){
    g.save();g.scale(1,side)
    stroke([[-36,4],[-44,33],[-21,25],[12,7]],p.friend,1.4,true,p.plate)
    stroke([[-36,8],[-44,17],[-26,16],[2,5]],p.friend,1,true,p.wall)
    stroke([[-29,0],[-23,9],[16,6],[44,0]],p.friend,1.6,true,p.plate)
    line([-32,6],[-56,6],color(p.friend,.66),2.5);dot(-31,6,2.5,p.friend)
    g.restore()
   }
   stroke([[11,0],[4,-4],[-9,0],[4,4]],p.a,1.4,true,color(p.a,.5))
   line([14,0],[40,0],p.friend)
  })
  for(let i=0;i<4;i++){
   const [x,y]=fn(u-.13-.084*(i>>1)),side=i%2?1:-1
   contact([x-side*S(angle)*(34+i*6),y+side*C(angle)*(34+i*6)],angle,p.friend,.86)
  }
 }
 return {system,arrival,squad,target,station,return:exit}
}

function mount(root,doc,{en=false,still=false,paused=false,onEnd=()=>{},onScene}={}){
 const spec=script(doc)
 if(!root?.ownerDocument||!spec)return null
 handles.get(root)?.stop()
 const page=root.ownerDocument,win=page.defaultView
 if(!win)return null
 const {title,author,p,end,steps}=spec,duration=end+1
 const wrap=page.createElement('div')
 Object.assign(wrap.style,{position:'relative',display:'block',aspectRatio:'16/9',width:'100%',height:'100%',
  minWidth:0,minHeight:0,overflow:'hidden',isolation:'isolate',userSelect:'none',borderRadius:'inherit',backgroundColor:p.bg})
 wrap.setAttribute('role','group')
 wrap.setAttribute('aria-label',title+' · '+author)
 wrap.className='sl-workshop-player'
 const canvas=page.createElement('canvas'),g=canvas.getContext('2d',{alpha:false})
 if(!g)return null
 Object.assign(canvas.style,{position:'absolute',display:'block',inset:0,width:'100%',height:'100%',pointerEvents:'none'})
 canvas.setAttribute('role','img')
 wrap.append(canvas)
 const ui=(zh,english)=>en?english:zh
 const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)')
 const minimal=()=>still||!!motion?.matches
 const timer=()=>win.performance.now()
 const f=canvasArt(g,p),draw=sequences(g,p,f)
 const {stroke,line,ring,dot,label}=f
 const pad=n=>('0'+n).slice(-2)
 const clock=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60))
 let raf=0,closed=false,playing=false,offset=0,at=0,base=0,frameAt=-Infinity,notified=false
 let W=0,H=0,r=1,layout=null,index=-1,cache=null,hover='',focus='',resume=false
 function place(node,left,top,width,height){
  Object.assign(node.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
 }
 // All artwork, controls and focus feedback are drawn on canvas. Transparent
 // native controls preserve touch, Tab, arrow key and screen-reader support.
 function control(type,cmd,name){
  const node=page.createElement(type)
  node.dataset.cmd=cmd
  node.type=type==='input'?'range':'button'
  node.setAttribute('aria-label',name)
  Object.assign(node.style,{position:'absolute',display:'block',zIndex:1,margin:0,padding:0,border:0,
   minWidth:0,minHeight:0,maxWidth:'none',maxHeight:'none',appearance:'auto',boxSizing:'border-box',
   cursor:'pointer',touchAction:type==='button'?'manipulation':'pan-y',opacity:0,background:'transparent',transform:'none'})
  node.addEventListener('focus',()=>{focus=cmd;paint()})
  node.addEventListener('blur',()=>{focus='';paint()})
  node.addEventListener('pointerenter',()=>{hover=cmd;paint()})
  node.addEventListener('pointerleave',()=>{hover='';paint()})
  wrap.append(node);return node
 }
 const toggle=control('button','play',ui('播放','Play'))
 const bar=control('input','seek',ui('时间轴','Timeline'))
 bar.min='0';bar.max=String(duration);bar.step='0.01';bar.value='0'
 const back=control('button','back',ui('上一段','Previous scene'))
 const next=control('button','next',ui('下一段','Next scene'))
 function fit(text,width,size,weight=600,two=false){
  if(!text)return {lines:[],size}
  const parts=/\p{Script=Han}/u.test(text)?Array.from(text):text.split(/(?<=\s)/)
  const max=Math.max(1,width)
  // Prefer word boundaries, then break only an exceptionally long token.
  for(let px=size;px>=3;px-=.5){
   g.font=font(px,weight)
   if(g.measureText(text).width<=max)return {lines:[text],size:px}
   if(!two)continue
   let chunk='',i=0
   for(;i<parts.length&&g.measureText(chunk+parts[i]).width<=max;i++)chunk+=parts[i]
   if(!chunk||i===parts.length||g.measureText(parts[i]).width>max){
    if(parts.length!==Array.from(text).length){parts.splice(0,parts.length,...Array.from(text));px+=.5}
    continue
   }
   const last=parts.slice(i).join('').trim()
   if(last&&g.measureText(last).width<=max)return {lines:[chunk.trim(),last],size:px}
  }
  return {lines:[text],size:Math.min(size,3)}
 }
 function resize(){
  if(closed)return
  const w=wrap.clientWidth,h=wrap.clientHeight
  if(!w||!h)return
  const scale=Math.min(win.devicePixelRatio||1,2,Math.sqrt(2488320/(w*h)))
  if(w===W&&h===H&&scale===r)return
  W=w;H=h;r=scale
  canvas.width=Math.max(1,Math.round(W*r));canvas.height=Math.max(1,Math.round(H*r))
  const small=H<310||W<350,narrow=W<490,tiny=W<315||H<164
  const ratio=W/H
  const z=cap(Math.min(W/mix(475,970,smooth((ratio-.58)/.95)),H/550),.54,1.95)
  const margin=Math.max(7,Math.min(W*.055,z*32))
  const footer=Math.min(H*.18,cap(47*z,28,68)),top=Math.min(H*.21,cap(85*z,small?31:54,152))
  const controlSize=Math.min(footer,W*.127)
  const showSides=W>=405||(W>=300&&H>280)
  const left=margin+(showSides?controlSize*3:controlSize)+3
  const stamp=cap(13*z,9,20),right=W-margin-stamp*(tiny?3.3:8.25)
  const fy=H-footer*.5
  place(toggle,margin+(showSides?controlSize:0),fy-controlSize/2,controlSize,controlSize)
  for(const [b,n] of [[back,0],[next,2]]){
   b.hidden=!showSides
   b.style.display=showSides?'block':'none'
   if(showSides)place(b,margin+n*controlSize,fy-controlSize/2,controlSize,controlSize)
  }
  place(bar,left,fy-controlSize/2,Math.max(1,right-left),controlSize)
  const spans=steps.map(scene=>{
   const primary=en?scene.en||scene.zh:scene.zh||scene.en,secondary=!en&&scene.zh?scene.en:''
   const space=W-margin*2
   const size=cap(Math.min(21*z,H*.051),tiny?7:10,38)
   return [fit(primary,space,size,620,true),fit(secondary,space,size*.92,500,true)]
  })
  const lineH=(a,b)=>a.lines.length*a.size*1.25+b.lines.length*b.size*1.29
  const lowest=H-footer-6,block=Math.max(...spans.map(([a,b])=>lineH(a,b)))
  const plotTop=top+2,plotEnd=lowest-block-6
  const contentHeight=Math.max(20,plotEnd-plotTop)
  const compactAuthor=W<400||H<190
  const nameW=Math.floor((W-margin*2)*.29)
  const heading=fit(title,W-margin*2-nameW-(compactAuthor?5:43*z),cap(23*z,11,39),640,compactAuthor)
  const credit=fit(author,nameW,cap(15*z,9,24),600,compactAuthor)
  layout={z,small,narrow,tiny,compactAuthor,controlSize,margin,top,footer,showSides,left,right,stamp,fy,spans,
    lineH,lowest,block,plotTop,plotEnd,contentHeight,heading,credit}
  cache=null
  paint()
 }
 function backdrop(){
  // Static labels, star field and reference grid are rasterized once per size.
  if(cache){g.drawImage(cache,0,0,W,H);return}
  const {margin,top,z,small,plotTop,plotEnd,contentHeight,heading,credit}=layout
  const gradient=g.createRadialGradient(W*.5,(plotTop+plotEnd)*.5,0,W*.5,H*.5,Math.max(W*.62,H*.75))
  gradient.addColorStop(0,p.mist);gradient.addColorStop(1,p.bg)
  g.fillStyle=gradient;g.fillRect(0,0,W,H)
  g.save();g.beginPath();g.rect(0,plotTop,W,contentHeight);g.clip()
  const cx=W*.5,cy=(plotTop+plotEnd)*.5,step=cap(49*z,19,96),gen=random(7009)
  for(let i=0;i<Math.min(460,W*H/740);i++){
   const bright=gen(),size=bright>.944?1.35:.84
   g.fillStyle=color(p.ink,.11+bright*.43)
   g.fillRect(gen()*W,plotTop+gen()*contentHeight,size,size)
  }
  g.lineWidth=1;g.strokeStyle=color(p.line,.115)
  g.beginPath()
  for(let x=cx%step;x<W;x+=step){g.moveTo(x,plotTop);g.lineTo(x,plotEnd)}
  for(let y=cy%step;y<plotEnd;y+=step){g.moveTo(0,y);g.lineTo(W,y)}
  g.stroke()
  for(let x=cx%(2*step);x<W;x+=step*2)for(let y=cy%(step*2);y<plotEnd;y+=step*2){
   line([x-2,y],[x+2,y],color(p.a,.28))
   line([x,y-2],[x,y+2],color(p.a,.28))
  }
  const accent=color(p.a,.55)
  for(const sign of [-1,1])for(let i=-9;i<=9;i++){
   const y=cy+i*step*.34,x=sign===1?W-margin*.54:margin*.54
   line([x,y],[x-sign*z*(i%4===0?9:3),y],accent)
  }
  g.restore()
  const ty=small?top*.5:top*.66
  const make=(info,x,c,align,w)=>{
   info.lines.forEach((s,i)=>label(s,x,ty+(i-(info.lines.length-1)*.5)*info.size*1.1,info.size,c,align,w))
  }
  if(!small){
   label(ui('星纬共创   /   MISSION BRIEF','STAR LATITUDE   /   COMMUNITY'),margin,top*.27,cap(11*z,9,18),p.a,'left',650,true)
   label(ui('作者   /   BY','AUTHOR'),W-margin,top*.27,cap(11*z,9,18),p.a,'right',650,true)
  }
  make(heading,margin,p.ink,'left',640)
  make(credit,W-margin,p.muted,'right',600)
  line([margin,top],[W-margin,top],color(p.line,.5))
  line([margin,top],[margin+Math.min(W*.105,70*z),top],p.a,2)
  cache=page.createElement('canvas')
  cache.width=canvas.width;cache.height=canvas.height
  cache.getContext('2d').drawImage(canvas,0,0)
 }
 function controls(){
  const {z,left,right,fy,stamp,controlSize,margin,showSides,tiny}=layout
  const extra=k=>focus===k||hover===k
  const x=margin+(showSides?1.5:.5)*controlSize,s=controlSize*.147
  const action=at>=duration?ui('重播','Replay'):playing?ui('暂停','Pause'):ui('播放','Play')
  if(toggle.title!==action){toggle.title=action;toggle.setAttribute('aria-label',action)}
  const c=extra('play')?p.ink:p.a
  if(extra('play'))ring(x,fy,s*2.6,color(c,.8),1,0,tau,color(c,.12))
  if(at>=duration){
   ring(x,fy,s,c,1.8,-1.35,3.6)
   stroke([[x+s*.1,fy-s*1.52],[x+s*.8,fy-s*.91],[x+s*.1,fy-s*.36]],c,1.35)
  }else if(playing){
   for(const u of [-.49,.49])line([x+s*u,fy-s],[x+s*u,fy+s],c,s*.55)
  }else stroke([[x-s*.62,fy-s],[x+s,fy],[x-s*.62,fy+s]],c,1,true,c)
  if(showSides)for(const n of [-1,1]){
   const a=x+controlSize*n,c=extra(n===1?'next':'back')?p.a:p.muted
   stroke([[a-n*s*.67,fy-s*.75],[a+n*s*.23,fy],[a-n*s*.67,fy+s*.75]],c,1.7)
   line([a+n*s*.61,fy-s*.8],[a+n*s*.61,fy+s*.8],c,1.5)
  }
  const a=left+5,b=right-5,q=mix(a,b,at/duration)
  const strokeWidth=cap(2.6*z,2,5.2)
  const gap=W<450?1.2:3*z
  for(const [i,row] of steps.entries()){
   const x=mix(a,b,row.at/duration),y=i===steps.length-1?b:mix(a,b,row.end/duration)-gap
   if(y<=x)continue
   line([x,fy],[y,fy],color(p.line,.65),strokeWidth)
   if(q>x)line([x,fy],[Math.min(y,q),fy],p.a,strokeWidth)
  }
  dot(q,fy,extra('seek')?5:3.6,p.a)
  if(extra('seek'))ring(q,fy,7,color(p.a,.68),1)
  label(clock(at)+(tiny?'':' / '+clock(duration)),W-margin,fy,stamp,p.muted,'right',600,true)
  if(Math.abs(Number(bar.value)-at)>.004)bar.value=String(at)
 }

 // Reflow into spare space, keeping all measurements tied to the active chapter.
 // No simulated vessel numbers stand in for live data.
 function chapterFrame(t,row,scale,size,steady){
  const {z,margin,plotTop,plotEnd,contentHeight}=layout
  if(W<270||contentHeight<105)return
  const unit=cap(z,.64,1.5),range=cap((t-row.at)/(row.end-row.at)),accent=p.a,ink=p.muted
  const tick=color(accent,.43),faint=color(p.line,.53),mark=color(accent,.88)
  const cx=W*.5,cy=(plotTop+plotEnd)*.5
  const gapX=(W-size[0]*scale)*.5,gapY=(contentHeight-size[1]*scale)*.5
  const cross=(x,y,r,c=tick)=>{
   line([x-r,y],[x+r,y],c,1);line([x,y-r],[x,y+r],c,1)
  }
  const pixel=cap(11.5*unit,9,17)
  // A narrow border and registration crosses remain visible on square displays.
  const edge=margin*.74
  for(const sign of [1,-1]){
   const x=cx+sign*(cx-edge),y=plotEnd-10*unit
   stroke([[x-sign*28*unit,y],[x,y],[x,y-13*unit]],tick,1.25)
   line([x-sign*8*unit,y-4*unit],[x-sign*4*unit,y-4*unit],mark,1)
   for(const k of [-1,1]){
    const yy=cy+k*contentHeight*.28
    cross(x,yy,4.2*unit)
    line([x,yy+k*9*unit],[x,yy+k*16*unit],faint,1)
   }
  }
  const scan=steady?.5:.5+.49*S(t*.77)
  for(const sign of [1,-1]){
   const x=cx+sign*(cx-edge),s=3.4*unit
   const y=cy+sign*(scan-.5)*contentHeight*.46
   stroke([[x,y],[x+sign*s,y-s],[x+sign*s,y+s]],mark,1,true,color(p.a,.42))
  }
  if(gapY>68*unit){
   // Tall and folded portrait displays have room for a time ruler above the artwork
   // and a separate chapter bar above the captions.
   const m=Math.max(margin,edge+9*unit)
   const y=plotTop+gapY*.66
   const radius=Math.min((W-2*m)*.31,145*unit)
   const left=cx-radius,right=cx+radius
   line([left,y],[right,y],faint)
   for(let i=0;i<=32;i++){
    const x=mix(left,right,i/32),height=i%8===0?7*unit:i%4===0?4.4*unit:2*unit
    line([x,y-height],[x,y+height],i/32<=range?tick:faint)
   }
   const x=mix(left,right,range)
   stroke([[x-4*unit,y-10*unit],[x,y-6*unit],[x+4*unit,y-10*unit]],accent,1,true,p.a)
   line([x,y-6*unit],[x,y+6*unit],accent,1.4)
   label(clock(row.at),m,y,pixel,ink,'left',600,true)
   label(clock(row.end),W-m,y,pixel,ink,'right',600,true)
   const q=plotEnd-gapY*.47
   label(ui('分镜进度','SHOT'),m,q,pixel,p.muted,'left',600,en)
   label(Math.floor(100*range)+'%',W-m,q,pixel,accent,'right',650,true)
   const count=Math.max(8,Math.min(42,Math.floor((right-left)/(7*unit))))
   for(let i=0;i<count;i++){
    const x=mix(left,right,i/count),h=(i%5===0?5:3)*unit
    line([x-h*.28,q+h],[x+h*.28,q-h],i/count<range?mark:faint,1.5*unit)
   }
   if(gapY>108*unit){
    for(const side of [-1,1])for(let k=0;k<3;k++){
     const y=cy+side*(contentHeight*.5-gapY*.9)
     cross(mix(m+9*unit,W-m-9*unit,k/2),y,3.8*unit,faint)
    }
    const a=Math.max(65*unit,radius*.82)
    for(const side of [-1,1]){
     const y=q+18*unit
     stroke([[cx+side*(a+10*unit),y-6*unit],[cx+side*a,y],[cx+side*16*unit,y]],faint)
     dot(cx+side*12*unit,y,1.4*unit,tick)
    }
   }
  }else if(gapX>90*unit&&contentHeight>154*unit){
   // Landscape gutters use a mirrored vertical rail. The center stays clear.
   for(const side of [-1,1]){
    const x=side===1?W-gapX*.54:gapX*.54,radius=contentHeight*.275
    const y=cy+radius
    for(let i=0;i<=24;i++){
     const yy=y-2*radius*i/24,dx=(i%4===0?7:3)*unit
     line([x,yy],[x+side*dx,yy],i/24<=range?tick:faint)
    }
    const yy=y-radius*2*range
    stroke([[x-side*3*unit,yy],[x-side*9*unit,yy-3*unit],[x-side*9*unit,yy+3*unit]],mark,1,true,mark)
    label(side===1?Math.floor(range*100)+'%':clock(row.at),x,y+15*unit,pixel,ink,'center',600,true)
    cross(x,y-2*radius-12*unit,3.5*unit)
   }
  }else if(W>=420&&contentHeight>160){
   const width=Math.min(W*.16,148*unit),y=plotEnd-10*unit
   line([cx-width*.5,y],[cx+width*.5,y],faint)
   if(range>0)line([cx-width*.5,y],[cx+width*(range-.5),y],mark,1.6)
   for(const side of [-1,1])cross(cx+side*(width*.5+10*unit),y,3*unit)
  }
 }
 function paint(){
  if(closed||!layout)return
  g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  g.lineCap='butt';g.lineJoin='round';g.globalAlpha=1
  const {z,small,margin,plotTop,plotEnd,contentHeight,spans,lowest,lineH}=layout
  const n=steps.findLastIndex(row=>at>=row.at)
  const row=steps[n]
  if(n!==index){
   index=n
   canvas.setAttribute('aria-label',ui(row.zh||row.en,row.en||row.zh))
   if(typeof onScene==='function')onScene(n)
  }
  backdrop()
  const t=Math.min(at,end),steady=minimal()
  const vertical=W/contentHeight<1.33
  const intro=steady||!n?1:smooth((t-row.at)/.49)
  const size=vertical?[510,506]:[680,368]
  const scale=Math.min((W-margin*1.28)/size[0],contentHeight/size[1])
  g.save()
  g.beginPath();g.rect(0,plotTop,W,contentHeight);g.clip()
  function render(i,opacity){
   if(opacity<.005)return
   const step=steps[i]
   const x=steady?.59:cap((t-step.at)/(step.end-step.at))
   const clock=steady?3.9:Math.min(t-step.at,step.end-step.at)
   const k=scale*(.965+.06*smooth(x))
   g.save()
   g.globalAlpha=opacity
   g.translate(W*.5,(plotTop+plotEnd)*.5)
   g.scale(k,k)
   draw[step.asset](clock,smooth(x),vertical)
   g.restore()
  }
  if(n>0&&intro<1)render(n-1,1-intro)
  render(n,intro)
  chapterFrame(t,row,scale,size,steady)
  const h=cap(12*z,8,20),segment=assets[row.asset]
  const stage=pad(n+1)+' / '+pad(steps.length)
  const kind=ui(segment[0]+(W>=425?'   '+segment[1]:''),segment[1])
  const ty=plotTop+h*1.37
  const width=Math.max(stage.length*.65*h,kind.length*.8*h)
  const strip=g.createLinearGradient(0,0,width+margin*2,0)
  strip.addColorStop(0,color(p.bg,.95));strip.addColorStop(.76,color(p.bg,.69));strip.addColorStop(1,color(p.bg,0))
  g.fillStyle=strip;g.fillRect(0,plotTop,width+margin*2,h*3.65)
  label(stage,margin,ty,h,p.muted,'left',600,true)
  label(kind,margin,ty+h*1.39,h,p.a,'left',650)
  if(!small){
   const stamps=ui('场景示意   /   SIM','SIMULATION'),x=W-margin
   label(stamps,x,ty,h*.93,p.muted,'right',500,true)
   for(let i=0;i<6;i++){
    const active=steady?0:Math.floor(t*1.33)%6
    const a=x-3-i*7*z
    line([a,ty+h*.9],[a-3*z,ty+h*1.55],i<=active?p.a:color(p.line,.68),1.75*z)
   }
  }
  g.restore()
  const [one,two]=spans[n],height=lineH(one,two)
  const fade=steady?1:.53+.47*smooth((at-row.at)/.19)
  g.globalAlpha=fade
  let y=lowest-height
  for(const [i,row] of spans[n].entries()){
   const lineHeight=row.size*(i?1.29:1.25)
   for(const text of row.lines){
    label(text,W*.5,y+lineHeight*.5,row.size,i?p.muted:p.ink,'center',i?500:620)
    y+=lineHeight
   }
  }
  g.globalAlpha=1
  controls()
 }
 function queue(){
  if(!closed&&playing&&!page.hidden&&!raf)raf=win.requestAnimationFrame(tick)
 }
 const updateTime=()=>{if(playing)at=cap(offset+(timer()-base)/1000,0,duration)}
 function tick(){
  raf=0
  if(closed||!playing)return
  if(!wrap.isConnected){stop();return}
  if(page.hidden)return
  const now=timer()
  if(now-frameAt>=(minimal()?120:W<650?40:32)){
   frameAt=now;updateTime()
   if(at>=duration){
    playing=false;paint()
    if(!notified){notified=true;onEnd()}
    return
   }
   paint()
  }
  queue()
 }
 function pause(){
  if(closed)return
  resume=false
  updateTime();playing=false;win.cancelAnimationFrame(raf);raf=0;paint()
 }
 function play(){
  if(closed||playing)return
  if(at>=duration)at=0
  resume=!!page.hidden
  if(resume)return
  base=timer();offset=at;playing=true;notified=false;frameAt=-Infinity;paint();queue()
 }
 function seek(seconds){
  if(closed||!Number.isFinite(seconds))return
  offset=at=cap(seconds,0,duration);base=timer()
  if(at<duration)notified=false
  if(at>=duration)playing=false
  paint();queue()
 }
 function visibility(){
  if(page.hidden&&playing){pause();resume=true}
  else if(!page.hidden&&resume){resume=false;play()}
 }
 function stop(){
  if(closed)return
  closed=true;playing=false;resume=false;win.cancelAnimationFrame(raf);raf=0
  watch?.disconnect()
  win.removeEventListener('resize',resize);win.removeEventListener('pagehide',stop)
  page.removeEventListener('visibilitychange',visibility)
  motion?.removeEventListener?.('change',paint)
  wrap.remove();handles.delete(root)
  canvas.width=canvas.height=0
  cache=null
 }
 toggle.onclick=()=>playing?pause():play()
 bar.oninput=()=>seek(Number(bar.value))
 back.onclick=()=>seek(steps[Math.max(0,index-1)].at)
 next.onclick=()=>seek(steps[Math.min(steps.length-1,index+1)].at)
 wrap.addEventListener('keydown',e=>{
  if(e.key==='Escape')return
  e.stopPropagation()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();seek(at+(e.key==='ArrowLeft'?-1:1))
  }else if(e.key===' '&&e.target===bar){e.preventDefault();toggle.onclick()}
 })
 for(const key of ['click','pointerdown'])wrap.addEventListener(key,e=>e.stopPropagation())
 const watch=typeof win.ResizeObserver==='function'?new win.ResizeObserver(resize):null
 page.addEventListener('visibilitychange',visibility)
 win.addEventListener('pagehide',stop)
 win.addEventListener('resize',resize)
 motion?.addEventListener?.('change',paint)
 root.append(wrap);watch?.observe(wrap)
 const player={stop,pause,play,seek,duration,get time(){return at},get paused(){return !playing},get ended(){return at>=duration}}
 handles.set(root,player)
 resize()
 if(!paused)play()
 return player
}
window.SLWorkshopPlayer=Object.freeze({mount})
})()
