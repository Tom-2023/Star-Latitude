// Project the visited points from the live star chart. This is a travel
// journal: deliberately separate neighbours for legibility, never plot an
// unobserved destination or interpolate a route through missing telemetry.
import {insignia,palette,chartLook} from './flight-poster.js'
import {clockwork} from './flight-moments.js'
import {GIFEncoder,quantize,applyPalette} from 'gifenc'
import {chartLayout,chartLocale,header,footer,hullName} from './flight-chart-layout.js'
const TAU=Math.PI*2
const clamp=(n,a=0,b=1)=>Math.min(Math.max(n,a),b)
const easeOut=x=>{const t=clamp(x);return 1-(1-t)**3*(1+3*t)}
const ease=v=>(1-Math.cos(Math.PI*clamp(v)))*.5
const zh={nyx:'尼克斯',pyro:'派罗',stanton:'斯坦顿'}
const space=({width,height})=>{const a=document.createElement('canvas');a.width=width;a.height=height;return a}
function projection(track,{portrait,width:W,head,mapEnd}){
 const systems=[...new Set(track.map(x=>x.system))],bodies=[],spots=new Map()
 const span=(W-62)/Math.max(1,systems.length),row=(mapEnd-head-20)/Math.max(1,systems.length)
 for(const [i,system]of systems.entries()){
  const points=new Map()
  for(const v of track)if(v.system===system&&!points.has(v.key))points.set(v.key,v)
  const top=portrait?head+10+row*i:head
  const cx=portrait?W*.5:31+span*(i+.5),cy=portrait?top+row*.5+21:301
  const rx=portrait?401:span*.43,ry=portrait?Math.min(444,row*.42-21):163
  bodies.push({cx,cy,rx,ry,system,top})
  const distance=v=>v.xy?Math.hypot(...v.xy):0
  const far=Math.max(1,...Array.from(points.values(),distance))
  const group=[]
  for(const v of points.values()){
   const d=distance(v),a=d?Math.atan2(-v.xy[1],v.xy[0]):2.39996*(group.length+1)
   const r=v.category==='system'?0:d?.39+.57*(d/far)**.48:.6
   const p={v,x:cx+r*Math.cos(a)*rx,y:cy+r*Math.sin(a)*ry}
   // Fan out sites sharing a planet's coordinate. Distance is not to scale.
   if(r>0&&group.length<260){
    let best=Infinity,tx=p.x,ty=p.y
    for(let j=0;j<72;j++){
     const offset=18*Math.sqrt(j)
     const x=clamp(p.x+1.32*offset*Math.cos(j*2.4),cx-rx,cx+rx),y=clamp(p.y+offset*Math.sin(j*2.4),portrait?cy-ry:130,portrait?cy+ry:476)
     let cost=offset+Math.max(0,34-Math.hypot(x-cx,y-cy))*8
     for(const q of group)cost+=Math.max(0,51-Math.hypot((x-q.x)*.54,y-q.y))*14
     if(cost<best){best=cost;tx=x;ty=y}
     if(!best)break
    }
    p.x=tx;p.y=ty
   }
   group.push(p);spots.set(v.key,p)
  }
 }
 return {bodies,spots}
}
function layer(c,ink,dim,accent,light){
 const font=(px,weight)=>weight+' '+px+'px "Segoe UI","Microsoft YaHei UI","Microsoft YaHei",sans-serif'
 function label(text,x,y,px,col=ink,weight=500,align='left',limit=1200){
  c.save();c.textAlign=align;c.fillStyle=col;c.font=font(px,weight)
  const length=c.measureText(text).width
  if(length>limit)c.font=font(Math.max(Math.floor(px*.74),Math.floor(px*limit/length)),weight)
  c.fillText(text,x,y,limit);c.restore()
 }
 function line(x,y,u,v,col,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
 }
 function dot(x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
 }
 function glow(x,y,r,col,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col+'00')
  c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 function star(x,y,r,color){
  c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-r*1.24);c.quadraticCurveTo(x,y,x+r,y)
  c.quadraticCurveTo(x,y,x,y+r*1.24);c.quadraticCurveTo(x,y,x-r,y);c.fillStyle=color;c.fill()
 }
 return {line,label,dot,glow,star,font}
}
function fleetTints(track,bright){
 const colors=bright?['#006396','#af4c27','#127a69','#914891','#475fc2','#897021','#a73557','#317a92','#763fbe']:['#66e4ff','#ffb37b','#76ebbf','#e3a4ff','#a2b7ff','#f7db77','#ff94b2','#68eccb','#bdadff']
 const ids=new Map()
 for(const v of track){
  const k=v.ship?.key
  if(k&&!ids.has(k)){
   const i=ids.size
   // Generate further colours at golden-angle intervals, never reuse a
   // palette entry for two hull classes in the selected period.
   let value=colors[i]
   if(!value){
    const c=document.createElement('canvas').getContext('2d')
    c.fillStyle='hsl('+((i*137.50776)%360)+' 64% '+(bright?35:74)+'%)'
    value=c.fillStyle
   }
   ids.set(k,value)
  }
 }
 return ids
}
export function routeArt(visits,mode,locale,style='theme',allVisits=visits,options={}){
 const portrait=options.orientation==='portrait',dual=options.bilingual===true
 const z=chartLocale(locale,dual)
 const clear=style==='clear'
 const t=style==='ice'?'mist':style==='dark'||clear?'graphite':palette(),colors=chartLook(style),bright=style==='ice'||t==='light'
 const [base,deep,ink,dim,accent,fire]=colors,cn=z(true,false)
 const shades=fleetTints(allVisits,bright),fleet=style==='fleet'||style==='theme'||clear
 const hulls=new Map(allVisits.filter(v=>v.ship).map(v=>[v.ship.key,hullName(v.ship,z)]))
 const title=v=>z(zh[v]||v,v.slice(0,1).toUpperCase()+v.slice(1))
 const categories={city:z('城市','City'),station:z('空间站','Station'),outpost:z('地面站','Outpost'),planet:z('行星','Planet'),moon:z('卫星','Moon'),gate:z('跳跃点','Gateway'),region:z('区域','Region'),system:z('星系','System')}
 const events=options.events,journal=!!(events?.shown.length||events?.totals.length)
 const layout=chartLayout({portrait,dual,journal,fortune:options.fortune})
 const {width:W,height:H,head,mapEnd}=layout
 const {bodies,spots}=projection(visits,layout)
 const bg=space(layout),fg=space(layout),cv=space(layout),c=bg.getContext('2d')
 const background=layer(c,ink,dim,accent,bright)
 const {line,label,dot,glow,star}=background
 const grad=c.createLinearGradient(0,H,W,0)
 grad.addColorStop(0,base);grad.addColorStop(.65,deep);grad.addColorStop(1,base)
 if(!clear){
 c.fillStyle=grad;c.fillRect(0,0,W,H)
 glow(W-170,20,506,fire,bright?.11:.085)
 glow(60,portrait?1050:290,portrait?930:565,accent,.06)
 let s=142
 const rand=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
 for(let i=0;i<(portrait?1180:610);i++){
  const x=rand()*W,y=rand()*(mapEnd-head-8)+head+4
  c.globalAlpha=.07+.36*rand()
  if(i%56===0)star(x,y,3,accent);else dot(x,y,rand()*1.08,ink)
 }
 c.globalAlpha=1
 }
 if(t==='briefing'){
  for(let x=30;x<=W-30;x+=35)line(x,head,x,mapEnd,accent+'12')
  for(let y=head;y<mapEnd;y+=35)line(30,y,W-30,y,accent+'12')
 }
 if(portrait)insignia(c,47,53,84,accent,ink,t==='mist'&&!bright?ink:fire)
 else insignia(c,33,20,56,accent,ink,t==='mist'&&!bright?ink:fire)
 header(background,layout,z,visits,bodies.length,spots.size,[ink,dim,accent])
 for(const {cx,cy,rx,ry,system,top} of bodies){
  if(!clear){glow(cx,cy,178,accent,.105);glow(cx,cy,44,fire,.23)}
  for(let j=1;j<=5;j++){
   c.beginPath();c.ellipse(cx,cy,j*rx/5,j*ry/5,-.038,0,TAU);c.lineWidth=j===5?1.4:.95
   c.strokeStyle=accent+(j===5?'40':'29');c.stroke()
   if(j!==5)continue
   for(let k=0;k<120;k++){
    const a=k*TAU/120,x=rx*Math.cos(a),y=ry*Math.sin(a),w=k%10?.015:.045
    line(cx+x+.038*y,cy+y-.038*x,cx+x+.038*y+rx*w*Math.cos(a),cy+y-.038*x+ry*w*Math.sin(a),dim+'55',1)
   }
  }
  star(cx,cy,15,fire);dot(cx,cy,4,bright?accent:'#ffffff')
  label(title(system),cx,top+(portrait?38:30),portrait?26:17,accent,650,'center')
 }
 const mc=fg.getContext('2d')
 const {font}=layer(mc,ink,dim,accent,bright)
 const at=i=>spots.get(visits[i]?.key)
 const color=v=>!v?.ship?dim:fleet?shades.get(v.ship.key)||accent:accent
 const arc=(a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,lev=Math.max(1,Math.hypot(dx,dy)),curv=Math.min(72,lev*.18)
  return {x:(a.x+b.x)/2-dy/lev*curv,y:clamp((a.y+b.y)/2+dx/lev*curv,head+43,mapEnd-41)}
 }
 const seg=(g,a,b,t,w,col,q=arc(a,b))=>{
  const u=1-t,x=a.x*u*u+2*u*t*q.x+t*t*b.x,y=a.y*u*u+2*u*t*q.y+t*t*b.y
  g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(u*a.x+t*q.x,u*a.y+t*q.y,x,y);g.stroke()
  return {x,y,theta:Math.atan2((q.y-a.y)*u+(b.y-q.y)*t,(q.x-a.x)*u+(b.x-q.x)*t)}
 }
 // For a route flown with several hulls keep the trails side by side.
 const lanes=new Map()
 const controls=visits.map((v,i)=>{
  const a=at(i-1),b=at(i)
  if(!a||a===b||v.cut)return
  const id=a.v.key+'|'+b.v.key
  if(!lanes.has(id))lanes.set(id,new Map())
  const ships=lanes.get(id),k=v.ship?.key||'-'
  if(!ships.has(k))ships.set(k,ships.size)
  const q=arc(a,b),dist=Math.max(1,Math.hypot(b.y-a.y,b.x-a.x)),off=Math.min(72,ships.get(k)*18)
  return {x:q.x-(b.y-a.y)*off/dist,y:clamp(q.y+(b.x-a.x)*off/dist,head+42,mapEnd-31)}
 })
 const taken=[],all=[...spots.values()]
 if(portrait)for(const b of bodies)taken.push({x:b.cx-155,y:b.top+11,w:310,h:31})
 // Avoid writing a site name over its route, neighbouring markers or the
 // centre star. Sampling is bounded even when showing an entire year.
 const samples=[]
 for(const [j,q]of controls.entries()){
  if(!q||samples.length>=2304)continue
  const a=at(j-1),b=at(j)
  for(let n=1;n<16;n++){
   const t=n/16,u=1-t
   samples.push([a.x*u*u+2*u*t*q.x+t*t*b.x,a.y*u*u+2*u*t*q.y+t*t*b.y])
  }
 }
 for(const b of bodies)taken.push({x:b.cx-15,y:b.cy-19,w:30,h:38})
 const size=portrait?27:17
 for(const p of all.slice(0,70)){
  const {name,zh}=p.v,names=dual&&zh&&zh!==name?[zh,name]:[cn?zh||name:name]
  const lines=names.map((t,i)=>{
   const px=i?size-2:size
   mc.font=font(px,600)
   return {t,px,width:mc.measureText(t).width}
  })
  const w=Math.min(Math.max(...lines.map(s=>s.width)),portrait?372:229),h=lines.length*(size+5)
  let best=Infinity
  const gaps=portrait?[37,21,14]:[32,18,13]
  for(const d of gaps){
   const k=Math.round(d*.8)
   const minLeft=25,maxLeft=W-w-25
   const candidates=[[d,-h/2],[-w-d,-h/2],[-w/2,-h-d],[-w/2,d],[k,-h-k],[-w-k,k],[k,k],[-w-k,-h-k],
    [clamp(p.x-w*.5,minLeft,maxLeft)-p.x,-h-d],[clamp(p.x-w*.5,minLeft,maxLeft)-p.x,d],
    [d,-h-6],[-w-d,-h-6],[d,6],[-w-d,6]]
   for(const [dx,dy] of candidates){
    const x=p.x+dx,y=p.y+dy
    if(x<24||x+w>W-24||y<head+(portrait?7:38)||y+h>mapEnd-5||taken.some(b=>b.x<x+w+10&&b.x+b.w>x-10&&b.y<y+h+2&&b.y+b.h>y-2))continue
    if(all.some(a=>a!==p&&a.x>x-11&&a.x<x+w+11&&a.y>y-11&&a.y<y+h+11))continue
    let score=gaps[0]-d
    for(const [a,b]of samples)if(a>x-7&&a<x+w+7&&b>y-7&&b<y+h+7)score+=29
    if(score<best){p.text={x,y,w,h,lines};best=score}
    if(!best)break
   }
   if(!best)break
  }
  if(p.text)taken.push(p.text)
 }
 let saved=-1,seen=new Set(),paths=new Set()
 function through(i){
  if(i<saved){mc.clearRect(0,0,W,H);saved=-1;seen.clear();paths.clear()}
  for(let j=saved+1;j<=i;j++){
   const b=at(j),a=at(j-1);seen.add(b)
   if(!a||visits[j].cut||a===b)continue
   const edge=a.v.key+'|'+b.v.key+'|'+visits[j].ship?.key
   if(paths.has(edge))continue
   paths.add(edge)
   if(a.v.system!==b.v.system)mc.setLineDash([6,7])
   seg(mc,a,b,1,2.1,color(visits[j])+(mode==='hop'?'a5':'c5'),controls[j]);mc.setLineDash([])
  }
  saved=i
 }
 const ctx=cv.getContext('2d',{alpha:clear,willReadFrequently:true})
 const brush=layer(ctx,ink,dim,accent,bright)
 const ticks=clockwork(visits.length,events)
 function render(frame,elapsed=0){
  const i=clamp(Math.floor(frame),0,visits.length-1),frac=clamp(frame-i),b=at(i),a=at(i-1)
  const v=visits[i],travel=a&&!v.cut&&a!==b,hopping=mode==='hop',tint=color(v)
  // A soft launch, a long deceleration into the destination, then a fading
  // pulse which overlaps the next leg. No new path is painted in one frame.
  const lead=travel?(hopping?.78:.70):0
  const dt=travel?easeOut(frac/lead):1
  const contact=travel?lead*.58:.02
  const reveal=clamp((frac-contact)/.31)
  through(dt<1?i-1:i)
  if(clear)ctx.clearRect(0,0,W,H)
  ctx.drawImage(bg,0,0);ctx.drawImage(fg,0,0)
  let ship=b
  if(travel){
   if(a.v.system!==b.v.system)ctx.setLineDash([6,7])
   const q=controls[i],alpha=clamp(1-Math.max(0,frac-.74)/.26)
   ctx.save();ctx.globalAlpha=alpha
   if(!clear)seg(ctx,a,b,dt,7,tint+'20',q)
   ship=seg(ctx,a,b,dt,2.75,tint,q);ctx.restore();ctx.setLineDash([])
  }
  for(let j=Math.max(0,i-1);j<=i;j++){
   const d=visits[j],pos=at(j),age=frame-j-(d.cut?.02:(hopping?.49:.36))
   if(age<=0||age>1.25)continue
   const unit=age/1.25,wave=1-Math.pow(1-unit,2.5)
   ctx.save();ctx.globalAlpha=clamp(age*8)*Math.pow(1-unit,1.48)
   const tint=d.ship?color(d):accent
   const halo=14+wave*(hopping?29:61)
   if(!clear)brush.glow(pos.x,pos.y,halo,tint,.48)
   ctx.strokeStyle=tint;ctx.lineWidth=2.35-wave;ctx.beginPath();ctx.arc(pos.x,pos.y,halo,0,TAU);ctx.stroke()
   if(!hopping){
    ctx.globalAlpha*=.52;ctx.beginPath();ctx.arc(pos.x,pos.y,halo*.76,0,TAU);ctx.stroke()
   }
   ctx.restore()
  }
  // Oscillate in wall time while the route pauses for a contract. Overlap
  // rings and fade the departing pulse rather than restarting at each cue.
  for(let j=Math.max(0,i-1);j<=i;j++){
   const duration=elapsed-ticks.arrive(j)
   if(duration<0)continue
   const pos=at(j),v=visits[j],col=v.ship?color(v):accent
   const tail=j===i?1:clamp(1-(elapsed-ticks.leave(j))/600)
   if(!tail)continue
   for(let k=0;k<3;k++){
    const age=duration-k*510
    if(age<0)continue
    const phase=(age%1530)/1530
    const rad=6+(1-(1-phase)**1.9)*(hopping?44:72)
    ctx.save()
    ctx.globalAlpha=tail*clamp(phase*7)*(1-phase)**1.62
    if(!clear)brush.glow(pos.x,pos.y,rad,col,.18)
    ctx.lineWidth=2.15-1.1*phase;ctx.strokeStyle=col;ctx.beginPath()
    ctx.arc(pos.x,pos.y,rad,0,TAU);ctx.stroke();ctx.restore()
   }
  }
  for(const point of all){
   const {x,y,text,v:t}=point,lit=seen.has(point)||point===b
   if(!lit){brush.dot(x,y,3,dim+'80');continue}
   const active=point===b
   ctx.save();if(active&&!seen.has(point))ctx.globalAlpha=ease(reveal)
   ctx.save();ctx.translate(x,y);ctx.beginPath()
   const r=(portrait?7.5:4.8)+(active?2.4*Math.sin(reveal*2.15)*(1-ease((frac-.77)/.23)):0)
   if(t.category==='station')ctx.rect(-r,-r,r*2,r*2)
   else if(t.category==='outpost'){ctx.moveTo(0,-r-1);ctx.lineTo(r+2,r);ctx.lineTo(-r-2,r);ctx.closePath()}
   else ctx.arc(0,0,r,0,TAU)
   ctx.fillStyle=active?(v.ship?tint:accent):base;ctx.strokeStyle=active?ink:accent;ctx.lineWidth=2.5;ctx.fill();ctx.stroke();ctx.restore()
   if(text){
    ctx.save();ctx.strokeStyle=deep;ctx.lineWidth=portrait?6:4;ctx.lineJoin='round'
    for(const [n,{t,px}] of text.lines.entries()){
     ctx.font=font(px,n?535:615)
     const y=text.y+size+n*(size+5)
     ctx.strokeText(t,text.x,y,text.w);ctx.fillStyle=active?ink:dim
     ctx.fillText(t,text.x,y,text.w)
    }
    ctx.restore()
   }
   ctx.restore()
  }
  if(travel&&dt<1){
   ctx.save();ctx.globalAlpha=ease(frac/.13)*(1-ease((dt-.86)/.14))
   if(!clear)brush.glow(ship.x,ship.y,30,tint,.62)
   if(hopping){
    ctx.translate(ship.x,ship.y);ctx.rotate(ship.theta);ctx.fillStyle=ink;ctx.fill(new Path2D('M11 0 L-8 -6 L-5 0 L-8 6Z'))
   }else brush.dot(ship.x,ship.y,4.2,ink)
   ctx.restore()
  }
  footer(ctx,brush,layout,z,visits,v,travel?a.v:null,i,frac,options,
   {ink,dim,accent,fire,shades,hulls,tint,fleet,category:categories[v.category]||categories.region,system:title(v.system)})
  return cv
 }
 return {canvas:cv,render,color,pick(x,y,after=-1){
  const p=all.reduce((n,p)=>Math.hypot(x-p.x,y-p.y)<Math.hypot(x-n.x,y-n.y)?p:n,all[0])
  const hit=all.find(v=>v.text&&x>=v.text.x&&x<v.text.x+v.text.w+4&&y>=v.text.y&&y<=v.text.y+v.text.h)
  const point=hit||p
  if(!hit&&Math.hypot(x-p.x,y-p.y)>24)return -1
  const index=visits.findIndex((v,i)=>i>after&&v.key===point.v.key)
  return index>=0?index:visits.findIndex(v=>v.key===point.v.key)
 }}
}
// Only export the chart. Signature, daily draw and account totals are opt-in.
export async function animate(visits,mode,z,progress,alive,style='theme',allVisits=visits,options={}){
 const clear=style==='clear',art=routeArt(visits,mode,z,style,allVisits,options),encoder=GIFEncoder()
 const portrait=options.orientation==='portrait'
 const canvas=document.createElement('canvas'),width=portrait?720:944,height=portrait?1280:Math.round(art.canvas.height*.8)
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:clear})
 const n=visits.length,clock=clockwork(n,options.events),frames=clock.frames
 const pixels=(f,t)=>{if(clear)ctx.clearRect(0,0,width,height);ctx.drawImage(art.render(f,t),0,0,width,height);return ctx.getImageData(0,0,width,height).data}
 const pal=quantize(pixels(n-.6),255,{format:'rgb565'})
 const table=[...pal]
 while(table.length<256)table.push([0,0,0])
 const previous=new Uint8Array(width*height)
 for(let i=0;i<frames;i++){
  if(!alive())return
  const rgba=pixels(clock.at(i*40),i*40)
  const p=applyPalette(rgba,pal,'rgb565')
  // An unchanged pixel keeps the prior frame. This avoids re-encoding
  // the same 465k pixels on every frame of a long multi-system chart.
  if(clear){for(let j=0;j<p.length;j++)if(rgba[4*j+3]<55)p[j]=255}
  else if(i===0)previous.set(p)
  else for(let j=0;j<p.length;j++){
   if(p[j]===previous[j])p[j]=255
   else previous[j]=p[j]
  }
  encoder.writeFrame(p,width,height,{palette:i===0?table:undefined,dispose:clear?2:1,transparent:clear||i>0,transparentIndex:255,delay:40,repeat:0})
  if(i%3===0){progress((i+1)/frames);await new Promise(r=>setTimeout(r,0))}
 }
 encoder.finish()
 return encoder.bytes()
}
