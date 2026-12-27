// Project the visited points from the live star chart. This is a travel
// journal: deliberately separate neighbours for legibility, never plot an
// unobserved destination or interpolate a route through missing telemetry.
import {insignia,palette,chartLook} from './flight-poster.js'
import {clockwork} from './flight-moments.js'
import {GIFEncoder,quantize,applyPalette} from 'gifenc'
const W=1180,H=684,TAU=Math.PI*2
const clamp=(n,a=0,b=1)=>Math.min(Math.max(n,a),b)
const easeOut=x=>{const t=clamp(x);return 1-(1-t)**3*(1+3*t)}
const ease=v=>(1-Math.cos(Math.PI*clamp(v)))*.5
const zh={nyx:'尼克斯',pyro:'派罗',stanton:'斯坦顿'}
const space=(height=H)=>{const a=document.createElement('canvas');a.width=W;a.height=height;return a}
function projection(track){
 const systems=[...new Set(track.map(x=>x.system))],bodies=[],spots=new Map()
 const span=(W-62)/Math.max(1,systems.length)
 for(const [i,system]of systems.entries()){
  const points=new Map()
  for(const v of track)if(v.system===system&&!points.has(v.key))points.set(v.key,v)
  const cx=31+span*(i+.5),cy=301,rx=span*.43,ry=163
  bodies.push({cx,cy,rx,ry,system})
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
     const x=clamp(p.x+1.32*offset*Math.cos(j*2.4),cx-rx,cx+rx),y=clamp(p.y+offset*Math.sin(j*2.4),130,476)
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
  if(c.measureText(text).width>limit){
   while(text.length>1&&c.measureText(text+'…').width>limit)text=text.slice(0,-1)
   text+='…'
  }
  c.fillText(text,x,y);c.restore()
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
export function routeArt(visits,mode,z,style='theme',allVisits=visits,options={}){
 const clear=style==='clear'
 const t=style==='ice'?'mist':style==='dark'||clear?'graphite':palette(),colors=chartLook(style),bright=style==='ice'||t==='light'
 const [base,deep,ink,dim,accent,fire]=colors,cn=z(true,false)
 const shades=fleetTints(allVisits,bright),fleet=style==='fleet'||style==='theme'||clear
 const hulls=new Map(allVisits.filter(v=>v.ship).map(v=>[v.ship.key,v.ship.label]))
 const {bodies,spots}=projection(visits),name=v=>cn?v.zh||v.name:v.name
 const title=v=>cn?zh[v]||v:v.slice(0,1).toUpperCase()+v.slice(1)
 const categories={city:z('城市','City'),station:z('空间站','Station'),outpost:z('地面站','Outpost'),planet:z('行星','Planet'),moon:z('卫星','Moon'),gate:z('跳跃点','Gateway'),region:z('区域','Region'),system:z('星系','System')}
 const events=options.events,journal=(events?.shown.length||events?.totals.length)?82:0
 const extra=journal+(options.fortune?76:0)
 const bg=space(H+extra),fg=space(),cv=space(H+extra),c=bg.getContext('2d')
 const {line,label,dot,glow,star}=layer(c,ink,dim,accent,bright)
 const grad=c.createLinearGradient(0,H,W,0)
 grad.addColorStop(0,base);grad.addColorStop(.65,deep);grad.addColorStop(1,base)
 if(!clear){
 c.fillStyle=grad;c.fillRect(0,0,W,H+extra)
 glow(W-170,20,506,fire,bright?.11:.085)
 glow(60,290,565,accent,.06)
 let s=142
 const rand=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
 for(let i=0;i<610;i++){
  const x=rand()*W,y=rand()*403+106
  c.globalAlpha=.07+.36*rand()
  if(i%56===0)star(x,y,3,accent);else dot(x,y,rand()*1.08,ink)
 }
 c.globalAlpha=1
 }
 if(t==='briefing'){
  for(let i=0;i<33;i++)line(30+35*i,98,30+35*i,510,accent+'12')
  for(let i=0;i<12;i++)line(30,98+35*i,1150,98+35*i,accent+'12')
 }
 insignia(c,33,20,56,accent,ink,t==='mist'&&!bright?ink:fire)
 label('STAR LATITUDE',105,42,18,ink,660);label(z('星纬  /  航程回顾','FLIGHT LOG  /  JOURNEY'),105,68,15,dim,560)
 const pad=v=>String(v).padStart(2,'0')
 const date=x=>{const d=new Date(x);return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())}
 const clock=x=>{const d=new Date(x);return pad(d.getHours())+':'+pad(d.getMinutes())}
 const first=date(visits[0].at),last=date(visits.at(-1).end)
 label(first===last?first:first+'    —    '+last,W-40,42,20,ink,600,'right')
 label(bodies.length+z(' 个星系',bodies.length===1?' system':' systems')+'     /     '+spots.size+z(' 个地点',spots.size===1?' place':' places')+'     /     '+visits.length+z(' 段记录',visits.length===1?' visit':' visits'),W-40,68,16,dim,520,'right')
 line(39,91,W-39,91,dim+'3b')
 for(const {cx,cy,rx,ry,system} of bodies){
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
  label((cn?title(system)+'  /  ':'')+system.toUpperCase(),cx,121,17,accent,650,'center')
 }
 const mc=fg.getContext('2d')
 const {font}=layer(mc,ink,dim,accent,bright)
 mc.font=font(17,600)
 const taken=[],all=[...spots.values()]
 for(const p of all.slice(0,70)){
  const w=Math.min(mc.measureText(name(p.v)).width,156),h=24
  for(const [dx,dy]of [[15,6],[-w-15,6],[-w/2,-17],[-w/2,30],[21,-18],[-w-25,32],[14,26],[-w-18,-17]]){
   const x=p.x+dx,y=p.y+dy
   if(x<24||x+w>W-24||y<150||y>496||taken.some(b=>b.x<x+w+10&&b.x+b.w>x-10&&Math.abs(b.y-y)<h+3))continue
   if(all.some(a=>a!==p&&a.x>x-11&&a.x<x+w+11&&a.y>y-h&&a.y<y+14))continue
   p.text={x,y,w};taken.push({x,y,w});break
  }
 }
 const at=i=>spots.get(visits[i]?.key)
 const color=v=>!v?.ship?dim:fleet?shades.get(v.ship.key)||accent:accent
 const arc=(a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,lev=Math.max(1,Math.hypot(dx,dy)),curv=Math.min(72,lev*.18)
  return {x:(a.x+b.x)/2-dy/lev*curv,y:clamp((a.y+b.y)/2+dx/lev*curv,134,470)}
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
  return {x:q.x-(b.y-a.y)*off/dist,y:clamp(q.y+(b.x-a.x)*off/dist,133,480)}
 })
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
  if(clear)ctx.clearRect(0,0,W,H+extra)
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
   const r=4.8+(active?2.4*Math.sin(reveal*2.15)*(1-ease((frac-.77)/.23)):0)
   if(t.category==='station')ctx.rect(-r,-r,r*2,r*2)
   else if(t.category==='outpost'){ctx.moveTo(0,-r-1);ctx.lineTo(r+2,r);ctx.lineTo(-r-2,r);ctx.closePath()}
   else ctx.arc(0,0,r,0,TAU)
   ctx.fillStyle=active?(v.ship?tint:accent):base;ctx.strokeStyle=active?ink:accent;ctx.lineWidth=2.5;ctx.fill();ctx.stroke();ctx.restore()
   if(text){
    ctx.save();ctx.font=font(17,600);ctx.strokeStyle=deep;ctx.lineWidth=4;ctx.lineJoin='round'
    const s=name(t).length>15?name(t).slice(0,14)+'…':name(t)
    ctx.strokeText(s,text.x,text.y,156);ctx.fillStyle=active?ink:dim
    ctx.fillText(s,text.x,text.y,156);ctx.restore()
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
  brush.line(39,511,W-39,511,dim+'42')
  const progress=clamp((i+frac)/visits.length)
  brush.line(39,511,39+progress*(W-78),511,accent,3)
  const route=travel?name(a.v)+'  →  '+name(v):name(v)
  brush.label(title(v.system).toUpperCase()+'     /     '+(categories[v.category]||categories.region),40,547,17,accent,600)
  brush.label(route,39,587,30,ink,670,'left',745)
  brush.label(date(v.at)+'    '+clock(v.at),W-39,548,19,ink,600,'right')
  const shipLabel=travel?v.ship?.label||z('未记录船型','Ship unknown'):i===0?z('记录起点','First stop'):z('新记录段','New segment')
  ctx.save();ctx.font=brush.font(24,650)
  brush.dot(W-56-Math.min(ctx.measureText(shipLabel).width,300),578,6.6,tint)
  ctx.restore()
  brush.label(shipLabel,W-39,586,24,tint,650,'right',300)
  const nick=options.signature?.name()
  if(nick)brush.label(z('飞行员   ','PILOT   ')+nick,565,57,22,ink,600,'center',490)
  ctx.save()
  if(journal){
   brush.line(39,608,W-39,608,dim+'44')
   const group=events.by.get(i)||[]
   const pos=clamp((frac-.81)/.19)*group.length
   const e=group[Math.min(group.length-1,Math.floor(pos))]
   if(e){
    ctx.save()
    const arrival=clamp((frac-.74)/.075)
    const glide=easeOut(arrival)
    ctx.translate(10*(1-glide),0)
    ctx.globalAlpha=glide
    brush.label(e.time+'    /    '+e.type,40,637,17,accent,570,'left',events.totals.length?520:740)
    brush.label(e.title,40,670,23,ink,620,'left',events.totals.length?500:740)
    if(e.delta)brush.label(e.delta,events.totals.length?788:W-39,670,22,e.delta.startsWith('-')?fire:accent,650,'right',events.totals.length?228:344)
    ctx.restore()
   }else brush.label(z('航程纪事','Journey log'),40,655,19,dim,580)
   if(events.totals.length)brush.line(807,625,807,672,dim+'50')
   events.totals.forEach((v,n)=>brush.label(v,W-39,events.totals.length===1?655:638+n*30,18,ink,560,'right',313))
   ctx.translate(0,journal)
  }
  if(options.fortune){
   const {rank,title,line:quip,day}=options.fortune
   brush.line(39,608,W-39,608,dim+'44')
   brush.label(z('今日航签','Daily draw')+'  /  '+rank,40,641,20,accent,620,'left',207)
   brush.label(day,40,664,16,dim,500,'left',196)
   brush.label(title,263,639,22,ink,650,'left',874)
   brush.label(quip,263,665,19,ink,510,'left',874)
   ctx.translate(0,76)
  }
  brush.line(39,608,W-39,608,dim+'44')
  const currentColor=visits[i].ship?.key
  let left=41
  const ordered=[...shades]
  if(ordered.length>4)ordered.sort(([a],[b])=>Number(b===currentColor)-Number(a===currentColor))
  for(const [id,col]of ordered.slice(0,4)){
   const label=hulls.get(id),active=id===currentColor
   brush.line(left,645,left+24,645,fleet?col:accent,active?5:3)
   brush.label(label,left+35,651,17,active?ink:dim,active?640:520,'left',143)
   left+=180
  }
  if(ordered.length>4)brush.label('+'+(ordered.length-4),left,651,16,dim)
  if(!ordered.length)brush.label(z('航程记录','Flight log'),left,651,17,dim)
  brush.label('github.com/Tom-2023/Star-Latitude',W-39,651,16,dim,540,'right')
  ctx.restore()
  return cv
 }
 return {canvas:cv,render,color,pick(x,y,after=-1){
  const p=all.reduce((n,p)=>Math.hypot(x-p.x,y-p.y)<Math.hypot(x-n.x,y-n.y)?p:n,all[0])
  const hit=all.find(v=>v.text&&x>=v.text.x&&x<v.text.x+v.text.w+4&&Math.abs(v.text.y-y-6)<13)
  const point=hit||p
  if(!hit&&Math.hypot(x-p.x,y-p.y)>24)return -1
  const index=visits.findIndex((v,i)=>i>after&&v.key===point.v.key)
  return index>=0?index:visits.findIndex(v=>v.key===point.v.key)
 }}
}
// Only export the chart. The balance, character data, microphone, and
// manually entered ship names never enter the palette or animation.
export async function animate(visits,mode,z,progress,alive,style='theme',allVisits=visits,options={}){
 const clear=style==='clear',art=routeArt(visits,mode,z,style,allVisits,options),encoder=GIFEncoder()
 const canvas=document.createElement('canvas'),width=944,height=Math.round(art.canvas.height*.8)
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
