'use strict'
// Built from tools/arrival-053/city-*.js by city-build.cjs
;(()=>{
// Original, procedural city diagrams. Coordinates are local to each illustrated
// district. The flight network uses sign order, not navigable world coordinates.
function cityStage(c,t,a,opt){
 const {W,H,top,area,edge,en,steady}=a
 const tall=W/H<1.08, u=Math.max(.45,Math.min(W/1540,H/810)),pad=Math.max(10*u,edge)
 const sky=top+Math.min(area*.108,44*u),bt=top+area-Math.min(area*.064,24*u)
 const ww=W-pad*2,hh=bt-sky
 const clip=x=>Math.min(1,Math.max(0,x)),ease=x=>(x=clip(x),x*x*(3-2*x))
 const mix=(x,y,s)=>x+(y-x)*s,pi=Math.PI,tau=pi*2
 const str=(z,e)=>en?e:z, acc=opt.tint, light='#edfaff',muted='#aed0e0',amber='#ffcd89'
 const theme=opt.sky||'#66aaa6'
 const drawText=(txt,x,y,sz,cl=light,al='left',wid=ww,bold=550)=>{
  c.font=bold+' '+Math.max(7,sz)+'px "Segoe UI","Microsoft YaHei UI","Microsoft YaHei",sans-serif'
  c.textAlign=al;c.textBaseline='middle';c.fillStyle=cl;c.fillText(txt,x,y,Math.max(3,wid))
 }
 const blend=(x,y,d,v,A,B)=>{const g=c.createLinearGradient(x,y,d,v);g.addColorStop(0,A);g.addColorStop(1,B);return g}
 const stroke=(vs,col,w=1,fill,closed=false)=>{
  c.beginPath();for(let i=0;i<vs.length;i++)c[i?'lineTo':'moveTo'](...vs[i])
  if(closed)c.closePath()
  if(fill){c.fillStyle=fill;c.fill()}
  if(col&&w>0){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 }
 const dot=(x,y,r,cl,ol=null,w=1)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,tau);if(cl){c.fillStyle=cl;c.fill()}if(ol){c.lineWidth=w;c.strokeStyle=ol;c.stroke()}}
 const aura=(x,y,r,cl,stretch=1)=>{c.save();c.translate(x,y);c.scale(1,stretch);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,cl);g.addColorStop(1,cl.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()}
 const raw=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 c.save();c.beginPath();c.rect(pad,sky,ww,hh);c.clip()
 const b=tall?Math.min(ww/680,hh/800)*1.26:Math.min(ww/1460,hh/500)*1.035
 const tscale=Math.max(.44,b)
 const back=(offset=0)=>{
  aura(pad+ww*(.53+offset),sky+hh*.49,ww*.63,'#3760a751',hh/ww*.99)
  if(opt.cloud){
   for(let i=0;i<12;i++){
    let wx=(i*1.732+.125+(steady?0:Math.sin(t/14+i)*.035))%1
    aura(pad+ww*wx,sky+hh*(.19+Math.cos(2.8*i)*.32+.6),ww*(.13+.045*(i%4)),(i%3===0?'#6476af':'#4373ac')+'24',.12+i%4*.047)
   }
  }
 }
 let forms=[],paths=[],points=[],traces=[],marks=[],lights=[],dust=[],plates=[]
 let map=null, dark='#102a37',medium='#29596b',aqua='#8ddfdd',deep='#081b29'
 function rect(x,y,w,d,h=0){
  const l=x-w*.5,r=x+w*.5,f=y-d*.5,q=y+d*.5,cut=Math.max(0,Math.min(w*.48,d*.48,h))
  return cut?[[l+cut,f],[r-cut,f],[r,f+cut],[r,q-cut],[r-cut,q],[l+cut,q],[l,q-cut],[l,f+cut]]:[[l,f],[r,f],[r,q],[l,q]]
 }
 function ring(x,y,rx,ry=rx,n=20,r=0){return Array.from({length:n},(_,i)=>[x+rx*Math.cos(r+i*tau/n),y+ry*Math.sin(r+i*tau/n)])}
 function shape(poly,z,h,col=aqua,side=medium,line='#a3e2ed99',taper=1,drift=[0,0]){
  let xv=0,yv=0
  for(let p of poly){xv+=p[0];yv+=p[1]}xv/=poly.length;yv/=poly.length
  let low=poly.map(v=>[v[0],v[1],z]),high=poly.map(v=>[xv+(v[0]-xv)*taper+drift[0],yv+(v[1]-yv)*taper+drift[1],z+h])
  forms.push({low,high,col,side,line,xv,yv,z,h});points.push(...low,...high)
 }
 const block=(x,y,w,d,z,h,col,side,cut=0,ln,taper=1,drift)=>shape(rect(x,y,w,d,cut),z,h,col,side,ln,taper,drift)
 const disc=(x,y,r,z,h,col,side,r2=r,n=16,ln,taper=1,drift)=>shape(ring(x,y,r,r2,n),z,h,col,side,ln,taper,drift)
 const pen=(vs,col=light,w=1,z=null)=>{if(z!=null)vs=vs.map(p=>[...p.slice(0,2),z]);paths.push([vs,col,w]);points.push(...vs)}
 const halo=(p,col=acc,r=4)=>lights.push([p,col,r])
 const tag=(p,zh,eng,kind=0)=>marks.push({p,zh,eng,kind})
 const road=(vs,col=amber,k=1,wide=3)=>traces.push([vs,col,clip(k),wide])
 function girder(p,q,w,z,h,col,side,ln){
  let x=q[0]-p[0],y=q[1]-p[1],m=.5*w/Math.max(.1,Math.hypot(x,y)),u=-y*m,v=x*m
  shape([[p[0]+u,p[1]+v],[q[0]+u,q[1]+v],[q[0]-u,q[1]-v],[p[0]-u,p[1]-v]],z,h,col,side,ln)
 }
 function ellipse(x,y,z,r1,r2,color,w=1,n=42){const vs=ring(x,y,r1,r2,n);pen([...vs,vs[0]],color,w,z)}
 function taperTower(x,y,w,d,z,h,pal='#98d5df',cut=.2){
  block(x,y,w*1.15,d*1.13,z,h*.12,pal,medium,w*.14)
  block(x,y,w,d,z+h*.12,h*.82,pal,dark,w*cut,'#b1edf79c',.82)
  block(x,y,w*.84,d*.85,z+h*.94,h*.06,light,medium,w*.12)
  for(let j=1;j<=5;j++){
   const k=j/6,rad=(.5-.09*k)
   pen([[x-w*.24,y+d*rad,z+h*(.12+.82*k)],[x+w*.23,y+d*rad,z+h*(.12+.82*k)]],pal+'ac',.9)
  }
 }
 function nodes(p,r,sign,amount=94){
  // Deterministic branching, retained even when the head moves.
  let q=sign*5761+15307
  const unit=()=>{q=(1664525*q+1013904223)>>>0;return q/4294967296}
  const [x,y,z]=p
  let branch=[x+r*.15,y,z+r*1.27]
  pen([p,[x-r*.09,y,z+r*.66],branch],'#abd9f6c9',1.1)
  for(let j=0;j<5;j++){
   let angle=1.256*j+unit()*.7,m=.62+r*.002
   let q=[branch[0]+r*Math.cos(angle)*m,branch[1]+r*Math.sin(angle)*m,branch[2]+r*(.34+unit()*.31)]
   pen([[x,y,z+r*.63],[mix(x,q[0],.64),mix(y,q[1],.64),q[2]-r*.34],q],'#a4d2ecaa',.85)
   for(let i=0;i<amount/5;i++){
    let b=unit()*tau,d=r*Math.cbrt(unit())*.71,e=unit()*2-1,jr=Math.sqrt(1-e*e)
    dust.push([[q[0]+Math.cos(b)*d*jr,q[1]+Math.sin(b)*d*jr,q[2]+d*e*.82],unit()>.76?'#fff5e1b5':unit()>.4?'#e7bde6a8':'#acdcf197',.26+unit()*.88])
   }
  }
 }
 function plate(vs,shade='#7ac7ff46',line='#95e6ffbe',width=.9){points.push(...vs);plates.push([vs,shade,line,width])}
 function view(yaw,pitch,limits=null,opts={}){
  const y=yaw*pi/180,v=pitch*pi/180,co=Math.cos(y),si=Math.sin(y),pv=Math.sin(v),cv=Math.cos(v)
  const proj=([x,y,z=0])=>[x*co-y*si,(x*si+y*co)*pv-z*cv,(x*si+y*co)*cv+z*pv]
  let bounds=(limits||[...points,...traces.flatMap(q=>q[0])]).map(proj)
  if(!bounds.length)bounds=[[0,0],[100,100]]
  const xa=bounds.map(v=>v[0]),ya=bounds.map(v=>v[1]),l=Math.min(...xa),r=Math.max(...xa),d=Math.min(...ya),f=Math.max(...ya)
  const fullW=ww*(tall?.93:.945),p1=sky+hh*(tall?.255:.168),p2=sky+hh*(tall?.789:.808)
  const fac=Math.min(fullW/Math.max(.1,r-l),(p2-p1)/Math.max(.1,f-d))*(opts.zoom||1)
  const ax=pad+ww*(opts.cx||.50)-(l+r)*fac*.5, ay=(p1+p2)/2-(d+f)*fac*.5+hh*(opts.dy||0)
  map=p=>{const [x,y]=proj(p);return [x*fac+ax,y*fac+ay]}
  const strokeW=Math.max(.52,Math.min(1.44,b*.88)),fcs=[]
  // Twin datum rings sit below the lowest service gantry.
  const ix=pad+ww*.51,iy=sky+hh*.64,rx=Math.min(ww*.445,hh*.92),ry=rx*pv*.30
  if(!limits){
   c.save();c.translate(ix,iy);c.scale(1,Math.max(.12,ry/rx))
   c.strokeStyle='#73dfff43';c.lineWidth=1.4*b
   for(let j=0;j<3;j++){
    const radius=rx*(.79+.105*j)
    c.setLineDash(j===0?[4*b,14*b]:j===1?[12*b,4*b]:[])
    c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()
   }
   c.setLineDash([])
   for(let j=0;j<72;j++){
    let m=j*tau/72,y=Math.cos(m),v=Math.sin(m)
    stroke([[y*rx,v*rx],[y*(rx+(j%6?4:14)*b),v*(rx+(j%6?4:14)*b)]],j%6?'#84d2fa57':'#8de7ffa4',1.4*strokeW)
   }
   c.restore()
  }
  const fontHue=(s,op)=>{const q=parseInt(s.slice(1,7),16),br=((q>>16)*.24+((q>>8)&255)*.62+(q&255)*.14)/255;return 'rgba('+Math.round(23+126*br)+','+Math.round(106+127*br)+','+Math.round(172+83*br)+','+op+')'}
  c.save()
  c.beginPath();c.rect(pad,sky+hh*.109,ww,hh*.759);c.clip()
  c.lineJoin='round'
  let order=0
  for(let s of forms){
   const bot=s.low.map(map),deck=s.high.map(map),n=bot.length

   const front=(s.xv*si+s.yv*co)
   const faces=[]
   for(let j=0;j<n;j++){
    const k=(j+1)%n
    let vx=(s.low[k][0]-s.low[j][0])*co-(s.low[k][1]-s.low[j][1])*si
    if(vx>=0)continue
    const side=[bot[j],bot[k],deck[k],deck[j]]
    let vx2=bot[k][1]-bot[j][1], normal=Math.abs(vx2)/Math.max(1,Math.hypot(bot[k][0]-bot[j][0],vx2))
    const shade=blend(...bot[j],...deck[j],'#0a264299',fontHue(s.side,.16+normal*.24))
    faces.push({side,shade,lit:.13+((j%5)/5)*.4})
   }
   fcs.push({deck,faces,s,front,order:order++})
  }
  fcs.sort((a,b)=>a.s.z-b.s.z||a.front-b.front||a.order-b.order)
  const lerp2=(u,v,k)=>[mix(u[0],v[0],k),mix(u[1],v[1],k)]
  for(let {deck,faces,s} of fcs){
   for(let {side,shade,lit} of faces){
    stroke(side,'#8ad9ff59',strokeW*.77,shade,true)
    const h=Math.hypot(side[3][0]-side[0][0],side[3][1]-side[0][1]),width=Math.hypot(side[2][0]-side[3][0],side[2][1]-side[3][1])
    if(h>14&&width>7){
     const n=Math.min(39,Math.max(3,Math.floor(h/(3*strokeW))))
     for(let i=1;i<n;i++){
      const left=lerp2(side[0],side[3],i/n),right=lerp2(side[1],side[2],i/n)
      stroke([left,right],i%5?'#91eaff28':'#c9fcff70',strokeW*.78)
     }
     if(width>13&&h>21){
      const m=Math.min(18,Math.floor(width/(6*strokeW)))
      for(let a=1;a<m;a++)stroke([lerp2(side[0],side[1],a/m),lerp2(side[3],side[2],a/m)],a%4?'#99dbff27':'#a7edff56',strokeW*.74)
     }
     stroke([side[2],side[3]],'#cdfbff99',strokeW)
    }
   }
   const fill=blend(...deck[0],...deck[Math.floor(deck.length/2)],fontHue(s.col,.31),'#0f43659b')
   stroke(deck,'#98e7ffa3',strokeW*.85,fill,true)
   if(deck.length>=4)stroke(deck.slice(0,2),'#e5fcffab',strokeW)
  }
  for(const [vs,color,line,width] of plates)stroke(vs.map(map),line,width*strokeW,color,true)
  for(const [vs,col,w] of paths)stroke(vs.map(map),col==='transparent'?col:col.startsWith('#')?fontHue(col,(col.length>7?parseInt(col.slice(7,9),16)/255:.84)*.81):col,w*strokeW)
  if(dust.length){
   c.save();c.globalCompositeOperation='lighter'
   for(let [p,cl,r] of dust){
    let [x,y]=map(p),m=Math.max(.65,Math.min(1.8,fac*.85))*r*1.6
    raw(x-m/2,y-m/2,m,m,cl)
   }
   c.restore()
  }
  c.restore()
  for(const [p,col,sz] of lights){
   const [x,y]=map(p);aura(x,y,sz*b*3,col+'88');dot(x,y,Math.max(.65,sz*b*.37),light)
  }
  for(const [vs,col,k,w] of traces){
   const pts=vs.map(map),lens=pts.map(([x,y],i)=>i?Math.hypot(x-pts[i-1][0],y-pts[i-1][1]):0)
   const sum=lens.reduce((a,b)=>a+b,0)
   const at=r=>{let m=clip(r)*sum;for(let i=1;i<pts.length;i++){if(m<=lens[i]||i===pts.length-1){let j=m/Math.max(.1,lens[i]);return [mix(pts[i-1][0],pts[i][0],j),mix(pts[i-1][1],pts[i][1],j)]}m-=lens[i]}return pts[0]}
   c.save();c.lineCap='round';c.lineJoin='round'
   stroke(pts,'#032433b0',w*strokeW*2.6)
   c.setLineDash([5*b,5*b]);stroke(pts,col+'aa',w*strokeW*.65);c.setLineDash([])
   let left=sum*k,active=[pts[0]]
   for(let i=1;i<pts.length;i++){if(left<lens[i])break;left-=lens[i];active.push(pts[i])}active.push(at(k))
   stroke(active,col+'38',w*strokeW*3.1);stroke(active,col,w*strokeW)
   for(let r=.155;r<k-.07;r+=.27){const [x,y]=at(r), [X,Y]=at(r+.01);c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));c.scale(tscale,tscale);stroke([[-5,-5],[4,0],[-5,5]],col,2.4);c.restore()}
   const x=at(k);aura(...x,27*tscale,col+'a8');dot(...x,5*tscale,light,col,2*tscale)
   if(!steady)dot(...x,(6+((t*.67)%1)*11)*tscale,null,col+Math.floor(215*(1-(t*.67)%1)).toString(16).padStart(2,'0'),1.25*tscale)
   c.restore()
  }
  return map
 }
 function caption(head,sig,index,count,progress){
  const wb=ww,fs=Math.max(8,tscale*18),sz=tscale,boxH=Math.min(hh*.147,sz*54)
  const size=(tall?1.10:1)*sz
  raw(pad,sky,ww,boxH,blend(0,sky,0,sky+boxH,'#061321de','#07111b00'))
  drawText(String(index+1).padStart(2,'0')+'   /   '+String(count).padStart(2,'0'),pad+6*sz,sky+boxH*.42,fs*.86,acc,'left',ww*.14,650)
  const start=pad+Math.min(ww*.17,103*sz),mx=ww-(start-pad)-Math.min(ww*.32,275*sz)
  let a1=head[en?1:0],a2=head[en?0:1]
  if(tall){
   drawText(a1,start,sky+boxH*.26,23*size,light,'left',mx,650)
   drawText(a2,start,sky+boxH*.85,16*size,muted,'left',mx,500)
  }else{
   drawText(a1,start,sky+boxH*.42,24*size,light,'left',mx*.63,650)
   const add=Math.min(mx*.63,c.measureText(a1).width)+16*sz
   drawText(a2,start+add,sky+boxH*.42,18*size,muted,'left',mx-add,490)
  }
  drawText(sig[en?1:0],pad+ww-6*sz,sky+boxH*.22,fs,acc,'right',ww*.3,650)
  drawText(sig[en?0:1],pad+ww-6*sz,sky+boxH*.77,fs*.8,muted,'right',ww*.3,520)
  for(let j=0;j<count;j++){
   let x=pad+ww*j/count,k=ww/count-7*sz
   raw(x,sky+boxH*1.16,k,1.5*sz,'#99d8ee40')
   raw(x,sky+boxH*1.16,k*(j<index?1:j===index?clip(progress):0),2*sz,acc)
  }
 }
 function annotations(){
  if(!map||!marks.length)return
  const g=marks.map(m=>({...m,q:map(m.p)})).sort((a,b)=>a.q[0]-b.q[0])
  let n=g.length
  const sh=tscale*(tall?1.11:1)
  raw(pad,bt-75*sh,ww,75*sh,blend(0,bt-75*sh,0,bt-10*sh,"#06152500","#061525dd"))
  for(let j=0;j<n;j++){
   let {zh,eng,q:[x,y],kind}=g[j],col=kind===1?amber:kind===2?acc:muted
   let lane=ww/n,base=pad+lane*(.5+j),end=bt-57*sh
   let anchor=[Math.min(pad+ww-6,Math.max(pad+6,x)),Math.min(end-7,Math.max(sky+36*sh,y))]
   let target=[base,end],neck=Math.max(anchor[1]+4*sh,end-(10+(j%2)*7)*sh)
   stroke([anchor,[anchor[0],neck-12*sh],[base,neck],target],'#041423c2',3*sh)
   stroke([anchor,[anchor[0],neck-12*sh],[base,neck],target],col+'aa',1.12*sh)
   dot(...anchor,3.55*sh,col,deep,1.5*sh)
   dot(...anchor,6.9*sh,null,col+'b9',1*sh)
   stroke([[base-9*sh,end],[base+9*sh,end]],col,2*sh)
   drawText(en?eng:zh,base,end+17*sh,22.2*sh,kind?col:light,'center',lane*.935,650)
   drawText(en?zh:eng,base,end+42*sh,17.5*sh,muted,'center',lane*.938,490)
  }
 }
 const done=()=>{c.restore()}
 return {c,W,H,ww,hh,tall,b,tscale,ease,mix,rect,ring,plate,nodes,block,shape,disc,taperTower,pen,halo,tag,road,view,girder,ellipse,dark,medium,aqua,deep,light,muted,amber,acc,off:sky,bt,pad,stroke,dot,aura,raw,drawText,blend,back,caption,annotations,done}
}
function cityProgramme(tint,sky,cloud,scenes){
 const lines=[],steps=[]
 let cursor=0
 for(const [head,sig,cues,build] of scenes){
  const start=cursor
  for(const [length,zh,en] of cues){const end=Math.round((cursor+length)*100)/100;lines.push({start:cursor,end,zh,en});cursor=end}
  steps.push({start,end:cursor,head,sig,build})
 }
 return {duration:cursor,lines,draw(c,t,a){
  const index=Math.max(0,steps.reduce((n,x,i)=>t>=x.start?i:n,0)),step=steps[index],age=Math.max(0,t-step.start),progress=Math.min(1,age/(step.end-step.start))
  const g=cityStage(c,t,a,{tint,sky,cloud})
  try{
   g.back()
   // A new street, concourse or platform is a deliberate camera cut.
   // A line change within this location never interrupts its move.
   step.build(g,age,a.steady?.72:progress,t,a.steady)
   g.annotations()
   g.caption(step.head,step.sig,index,steps.length,progress)
  }finally{g.done()}
 }}
}
// Levski  •  original navigational cutaways, no game meshes or map tiles.
// Sources: starcitizen.tools/Levski (00–03, A/B), /Grand_Barter_Bazaar,
// /Teach%27s_Ship_Shop, RSI 20864, UEX Levski, Alpha 4.6 changes. Routes
// follow public level names and signs, never claim metre-scale positions.
function levskiFilm(){
 const stories=[
  ['EXT','矿井上空','The borehole','德拉玛','Delamar',
   ['看见岩石中间那口深井了吗','See that shaft in the rock?'],
   ['围着井口的就是列夫斯基','That’s Levski on the rim.']],
  ['00','外部平台','Open pads','货运电梯','Freight lift',
   ['在外面卸货就认平台边的货梯','Look for a freight lift by your pad.'],
   ['跟着栈桥走就能找到气闸','Follow the catwalk to the airlock.']],
  ['00','货运甲板','Cargo Deck','商品交易','Commodities',
   ['从中央梯到顶层出门往左看','At the top of the central lift, look left.'],
   ['交易屏就在仓储终端旁边','The trade kiosk is by the inventory screens.']],
  ['01','机库大厅','Hangar lobby','安检通道','Customs',
   ['从机库进城就坐电梯到大厅','From your hangar, ride to the lobby.'],
   ['认准安检闸机就知道到哪了','Those customs gates mark the hangar level.']],
  ['01','蒂奇船店','Teach’s Ship Shop','展厅入口','Showroom entrance',
   ['想看船就先留在这一层','Shopping for a ship? Stay on this level.'],
   ['看见蒂奇的招牌就沿台阶下去','Look for Teach’s sign and take the steps down.']],
  ['01','选船终端','Ship kiosk','蒂奇特装版','Teach’s Special',
   ['展厅摆不下的船去终端找','Check the kiosk for ships off the floor.'],
   ['看中蒂奇特装版先对一眼配置','Compare the loadout on a Teach’s Special.']],
  ['01','中央升降梯','Central Lift','循环客梯','People Mover',
   ['回中央梯先看车厢往哪走','Back at the lifts, watch the cars.'],
   ['A 梯往上  B 梯往下','A goes up. B goes down.']],
  ['02','大集市','Grand Barter','拱门入口','Market arch',
   ['下到二层找发光的拱门','Get off at 02 and look for the lit arch.'],
   ['穿过去就是大集市','That’s the way into Grand Barter.']],
  ['02','武器与护甲','Guns and armor','集市店铺','Bazaar shops',
   ['买枪补弹去良心之物','For guns and ammo, try Conscientious Objects.'],
   ['要换身护甲就去科德里','Need new armor? Head to Cordry’s.']],
  ['02','集市歇脚','Food and drinks','缪桑咖啡馆','Café Musain',
   ['饿了去面摊要碗热的','Grab a hot bowl at Feed the People.'],
   ['等队友就约在缪桑咖啡馆','Meet your crew at Café Musain.']],
  ['03','精炼区入口','Refinery access','内侧通道','Inner passage',
   ['带着原矿就坐 B 梯到三层','Bringing ore? Ride B down to 03.'],
   ['下梯往里走才看得见炉子','Follow the passage in to see the furnace.']],
  ['03','矿石精炼','Ore refinery','精炼终端','Refinery kiosk',
   ['直接卖原矿就找收矿终端','Selling raw ore? Look for Ore Sales.'],
   ['想精炼就去开一张工单','Use the refining kiosk to start a job.']],
  ['01','回机库','Back to hangars','取船终端','ASOP terminal',
   ['回去坐 A 梯到一层','Take lift A back up to 01.'],
   ['取好船记下机库号再走','Check your hangar number before you go.']]
 ]
 const beat=3.12,step=beat*2,duration=step*stories.length
 const lines=stories.flatMap((s,i)=>s.slice(5).map(([zh,en],n)=>({start:(i*2+n)*beat,end:(i*2+n+1)*beat,zh,en})))
 const pi=Math.PI,tau=2*pi,cs=Math.cos,sn=Math.sin
 const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=sat(x),x*x*(3-2*x))
 const mix=(x,y,t)=>x+(y-x)*t
 const aqua='#83e9ed',gold='#ffb06c',amber='#ffdb9d',ice='#e8fbff',coral='#ff7359',fog='#82abc3',grid='#416176'
 // Colors for horizontal surface, sunward side, shaded side and rim.
 const steel=['#30485b','#14273b','#0d2031','#6592a5']
 const tissue=['#193444','#0f263a','#0a1a29','#405e71']
 const brass=['#e99a51','#925038','#603535','#ffc48a']
 const pale=['#7196a7','#2f5869','#1c3240','#abcad3']
 const teal=['#38919e','#156377','#134252','#83eeff']
 const lacquer=['#ad553e','#84392d','#462228','#ee8362']
 const blue=['#1c476f','#132f4d','#0d1d33','#599fc7']
 const ink=['#132739','#071827','#08131e','#456176']
 const models=new Map()
 function draw(c,t,a){
  const {W,H,edge,top,floor,stacked,en,steady}=a
  const tx=(zh,us)=>en?us:zh
  const oY=top+39,w=W-2*edge,h=floor-oY-17
  if(!(w>0&&h>0))return
  const strip=stacked?h*.345:0,X=stacked?w:w*.712,Y=h-strip
  const S=Math.min(X/1050,Y/590),side=stacked?w:w-X
  const K=Math.max(S,Math.min(.58,Math.max(.475,X/641)))
  const index=Math.min(stories.length-1,Math.max(0,Math.floor(t/step)))
  const sub=steady?.51:sat(t/step-index)
  const time=steady?index*step+step*.53:t
  const font='"Segoe UI","Microsoft YaHei UI","Noto Sans CJK SC",sans-serif'
  const panel=(x,y,width,height,fill)=>{c.fillStyle=fill;c.fillRect(x,y,width,height)}
  const line=(pts,stroke,width=1,fill=null,close=false)=>{
   c.beginPath();c.moveTo(pts[0][0],pts[0][1])
   for(let n=1;n<pts.length;n++)c.lineTo(pts[n][0],pts[n][1])
   if(close)c.closePath()
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  const text=(str,x,y,size,fill,max,anchor='left',weight=550)=>{
   c.font=weight+' '+size+'px '+font
   c.textAlign=anchor;c.textBaseline='middle';c.fillStyle=fill;c.fillText(str,x,y,max)
  }
  function glow(x,y,r,col,amp=1){
   if(r<=0)return
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,col);g.addColorStop(.23,col+'82');g.addColorStop(1,col+'00')
   c.save();c.globalAlpha*=amp;panel(x-r,y-r,r*2,r*2,g);c.restore()
  }
  function point(x,y,r,col){
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()
  }
  c.save();c.translate(edge,oY);c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.rect(0,0,w,h);c.clip()
  const sky=c.createRadialGradient(X*.5,Y*.54,.01,X*.5,Y*.5,X*.62)
  sky.addColorStop(0,'#113d54bb');sky.addColorStop(.72,'#0d324881');sky.addColorStop(1,'#06182700')
  panel(0,0,X,Y,sky)
  const focus=(i,u,opacity)=>{
   if(opacity<.001)return
   const q=ease(u),move=steady?.45:time
   c.save();c.globalAlpha*=opacity;c.beginPath();c.rect(0,0,X,Y);c.clip()
   // Coordinates in metres-like local units. +y recedes, +z is up.
   // Camera is always evaluated from the same film clock as the subtitles.
   let P,scale,ca,sa,si,co,lensD
   function cam(yaw,pitch,width,target=[0,0,0],distance=2.35,anchor=.53){
    if(stacked)pitch=Math.min(.89,pitch+.15)
    ca=cs(yaw);sa=sn(yaw);si=sn(pitch);co=cs(pitch)
    lensD=width*distance;scale=Math.min(X/width,Y/(width*.57))
    P=([x,y,z])=>{
     x-=target[0];y-=target[1];z-=target[2]
     const v=x*sa+y*ca,b=x*ca-y*sa,d=v*co-z*si,r=scale/Math.max(.56,1+d/lensD)
     return [X*.5+b*r,Y*anchor+( -v*si-z*co)*r,d]
    }
   }
   const path=(v,color,width=1)=>line(v.map(P),color,Math.max(.45,width*S))
   const haloEdge='#91dae9'
   const profile=(a,b,u)=>[a[0]*(1-u)+b[0]*u,a[1]*(1-u)+b[1]*u,a[2]*(1-u)+b[2]*u]
   function quad(v,col,stroke=null,width=1){
    const pts=v.map(P)
    const goldPart=col===brass[0]||col===brass[1]||col===brass[2]||col===lacquer[0]||col===lacquer[1]||col===lacquer[2]
    const dark=col===ink[0]||col===ink[1]||col===ink[2]||col==='#030913'
    const bright=col===teal[0]||col===pale[0]||col===brass[0]
    const tint=goldPart?amber:bright?'#b5f9ff':haloEdge
    const f=dark?'#08132cad':goldPart?'#d47d412e':bright?'#3ad1e149':col+'44'
    const edgeColor=stroke?(stroke===gold||stroke===amber||stroke===aqua?stroke:(goldPart?tint+'d7':dark?'#5083a578':bright?tint+'a8':haloEdge+'75')):null
    const W=Math.max(.5,width*S)
    line(pts,edgeColor,W,f,true)
    if(v.length!==4)return
    const [a,b,d,e]=v
    const [A,B,D,E]=pts
    const w=Math.hypot(A[0]-B[0],A[1]-B[1])/S,h=Math.hypot(A[0]-E[0],A[1]-E[1])/S
    if(w<13||h<8)return
    const cap=goldPart?amber:haloEdge
    // Recessed lips, light-catching bevels and woven structural lines.
    if(w*h>1360){
     const t=Math.min(.16,6.5/w),l=Math.min(.16,6.5/h)
     const inset=(s,j)=>profile(profile(a,b,s),profile(e,d,s),j)
     path([inset(t,l),inset(1-t,l),inset(1-t,1-l),inset(t,1-l),inset(t,l)],cap+'40',.88)
     for(const at of [t,1-t]){
      path([inset(at,l),inset(at,Math.min(1-l,l*3.5))],cap+'b1',1.37)
      path([inset(at,1-l),inset(at,Math.max(l,1-l*3.5))],cap+'95',1.28)
     }
    }
    if(w>69&&h>45){
     const n=Math.min(15,Math.floor(w/19))
     for(let j=1;j<n;j++)path([profile(a,b,j/n),profile(e,d,j/n)],cap+(j%4?'18':'37'),.72)
     const m=Math.min(13,Math.floor(h/16))
     for(let j=1;j<m;j++)path([profile(a,e,j/m),profile(b,d,j/m)],cap+(j%3?'18':'35'),.72)
    }
    if(bright||goldPart){
     line([A,B],cap+'31',W*3)
     line([A,B],cap+'b8',W)
    }
   }
   function block(x,y,z,l,b,h,m=steel,theta=0){
    const C=cs(theta),D=sn(theta),dx=l/2,dy=b/2
    const A=[[-dx,-dy],[dx,-dy],[dx,dy],[-dx,dy]].map(([j,k])=>[x+C*j-D*k,y+D*j+C*k,z])
    const B=A.map(([j,k])=>[j,k,z+h])
    const base=P([x,y,z])
    for(let n=0;n<4;n++){
     const v=(n+1)%4,r=P([(A[n][0]+A[v][0])*.5,(A[n][1]+A[v][1])*.5,z])
     if(r[2]-base[2]>.02)continue
     quad([A[n],A[v],B[v],B[n]],m[1+n%2],m[3],.87)
    }
    quad(B,m[0],m[3],.92)
   }
   function trussWalk(x,y,w,z=0){
    for(const side of [-1,1]){
     const l=x+side*w*.5
     for(let j=0;j<5;j++){
      const oy=y+.45-j*.52
      path([[l,oy,z],[l,oy,z-1.67],[l-.64*side,oy,z-2.31]],'#70b7d7a9',1.1)
     }
     beam([l,y,z+.08],[l-side*.72,y,z+.08],aqua,2)
    }
    for(const r of [.02,.34])path([[x-w*.5,y,z-r],[x+w*.5,y,z-r]],'#7acabcc0',.9)
    girder([x-w*.5,y,z-1.32],[x+w*.5,y,z-1.32],1.08,'#72bdde76',26)
   }
   function gantry(x,y,w,z){
    for(const sign of [-1,1]){
     const a=x+sign*w*.5
     for(const k of [-.21,.21]){
      path([[a+k,y,0],[a+k,y,z],[a-sign*1.82,y,z+.92]],'#81c6d7a2',1.36)
      path([[a+k,y+.55,0],[a+k,y+.55,z],[a-sign*1.82,y+.55,z+.92]],'#72a9cc89',.98)
     }
     for(let j=0;j<9;j++)path([[a-.21,y,j*z/9],[a+.21,y,(1+j)*z/9],[a-.21,y,(1+j)*z/9]],'#6895b9ab',1.14)
    }
    girder([x-w*.5,y,z],[x+w*.5,y,z],.81,'#93dbefab',18)
    beam([x-w*.32,y-.03,z-.06],[x+w*.32,y-.03,z-.06],aqua,1.12)
   }
   function overhead(x,y,w,z){
    gantry(x,y,w,z)
    for(const side of [-1,1]){
     const a=x+side*w*.31
     for(let j=0;j<3;j++)path([[a+.22*j,y,z],[a+.22*j,y+4,z],[a+.22*j,y+4,.76]],'#7fdfee88',1.12)
     hanging([a,y,z],[a-side*w*.23,y-.84,z],13,1.08,aqua)
    }
   }
   function banner(x,y,z,l,b,m){
    const v=[[x-l*.5,y,z+.26],[x-l*.5+.21,y,z],[x+l*.5,y,z],[x+l*.5,y,z+b],[x-l*.5,y,z+b]]
    quad(v,m[2],m[3],1.17)
    for(const r of [.36,.59,.76])path([[x-.37*l,y,z+r*b],[x+(r-.46)*l,y,z+r*b]],m[3],1.23)
    beam([x-l*.45,y,z+.07],[x-l*.12,y,z+.07],m[3],1.69)
   }
   function spare(x,y,z,unit){
    const box=(a,b,d,l,w,h,m)=>block(x+a*unit,y+b*unit,z+d*unit,l*unit,w*unit,h*unit,m)
    box(0,0,0,1.12,.49,.94,tissue)
    box(0,0,1.04,.84,.61,.25,pale)
    for(const s of [-1,1])box(s*.66,0,.17,.16,.58,.86,brass)
    for(let i=0;i<5;i++)path([[x-unit*.39,y-unit*.29,z+unit*(.21+i*.12)],[x+unit*.39,y-unit*.29,z+unit*(.21+i*.12)]],aqua,.86)
   }
   function floorLight(x,y,z,len,col=aqua){
    for(let j=0;j<5;j++){
     const r=j*.2+.3
     const [X,Y]=P([x,y+j*.11,z+r*.04])
     glow(X,Y,scale*(.15+j*.12),col,.09)
    }
    beam([x-len*.5,y,z],[x+len*.5,y,z],col,2.14)
   }
   const ring=(x,y,z,r,n,a0=0,a1=tau)=>Array.from({length:n+1},(_,j)=>{
    const k=mix(a0,a1,j/n);return [x+r*cs(k),y+r*sn(k),z]
   })
   function cylinder(x,y,z,r,h,m=steel,n=16){
    const A=ring(x,y,z,r,n),B=ring(x,y,z+h,r,n)
    for(let j=0;j<n;j++){
     if(P(A[j])[2]>P([x,y,z])[2]+.1*r)continue
     quad([A[j],A[j+1],B[j+1],B[j]],m[1+j%2],m[3],.66)
    }
    quad(B,m[0],m[3],.98)
   }
   function flash(v,color=gold,r=.29){
    const [x,y]=P(v);glow(x,y,r*scale*3,color,.38);point(x,y,r*scale*.38,color)
   }
   function beam(A,B,color,width=2){
    path([A,B],color+'35',width*3);path([A,B],color,width)
   }
   // A readable sign has an English line even under Chinese UI.
   const labels=[]
   function board(pos,zh,us,color=amber,size=1,dy=0){
    const [x,y]=P(pos)
    labels.push({x,y:y+dy*S,zh,us,color,size})
   }
   function signs(){
    for(const {x,y,zh,us,color,size} of labels){
     const f=21.5*size*K,fw=f*.94
     c.font='600 '+f+'px '+font
     const width=Math.min(X*.42,Math.max(c.measureText(zh).width,c.measureText(us).width)+26*S)
     const hh=1.28*f,px=Math.min(X-width/2-8*S,Math.max(width/2+8*S,x)),py=Math.max(76*K+hh,Math.min(Y-hh-20*S,y))
     panel(px-width/2,py-hh,width,hh*2,'#03141af5')
     panel(px-width/2,py-hh,width,S*1.6,color)
     text(tx(zh,us),px,py-.47*f,f,color,width-14*S,'center',650)
     text(tx(us,zh),px,py+.53*f,fw,ice,width-14*S,'center',450)
    }
   }
   function route(v,col=gold,k=q){
    let z=v.map(P)
    for(let pass=0;pass<3&&v.length>2;pass++){
     const bend=[z[0]]
     for(let j=1;j<z.length-1;j++){
      const a=z[j],b=z[j-1],d=z[j+1]
      bend.push([mix(a[0],b[0],.19),mix(a[1],b[1],.19)], [mix(a[0],d[0],.19),mix(a[1],d[1],.19)])
     }
     bend.push(z[z.length-1]);z=bend
    }
    const len=z.slice(1).map(([x,y],j)=>Math.max(.001,Math.hypot(x-z[j][0],y-z[j][1])))
    const total=len.reduce((a,b)=>a+b,0)
    let h=total*sat(.07+.89*k),n=0
    while(n+1<len.length&&h>len[n])h-=len[n++]
    const ax=z[n][0],ay=z[n][1],dx=z[n+1][0]-ax,dy=z[n+1][1]-ay
    const x=ax+dx*h/len[n],y=ay+dy*h/len[n]
    line(z,'#04141f',6.6*S);line(z,col+'84',2.4*S);line([...z.slice(0,n+1),[x,y]],col,3.6*S)
    glow(x,y,30*S,col,.85);point(x,y,6.4*S,ice)
    const previous=z[Math.max(0,n-1)],next=z[Math.min(z.length-1,n+2)]
    const a=Math.atan2(dy+.24*(next[1]-previous[1]),dx+.24*(next[0]-previous[0]))
    c.save();c.translate(x,y);c.rotate(a);c.scale(S,S)
    line([[16,0],[-9,-9],[-4,0],[-9,9]],'#081928',1.8,ice,true);c.restore()
   }
   function girder(A,B,height,col=grid,count=8){
    const tip=([x,y,z])=>[x,y,z+height],points=[]
    for(let j=0;j<=count;j++){
     const v=A.map((k,i)=>mix(k,B[i],j/count));points.push(j%2?v:tip(v))
    }
    path([A,B],col,2.1);path([tip(A),tip(B)],col,2.1);path(points,col,1.38)
   }
   function rail(A,B,h=1,col=brass[0]){
    const top=q=>[q[0],q[1],q[2]+h]
    const n=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/2.15))
    for(let j=0;j<=n;j++){const p=A.map((a,k)=>mix(a,B[k],j/n));path([p,top(p)],fog,1.62)}
    path([top(A),top(B)],col,2.51)
   }
   function platform(x,y,z,l,b,m=steel){
    block(x,y,z-.62,l,b,.62,m)
    for(let i=1;i<l/2;i++)path([[x-l*.5+i*2,y-b*.5,z],[x-l*.5+i*2,y+b*.5,z]],'#87bdd437',.84)
    for(let i=1;i<b/2;i++)path([[x-l*.5,y-b*.5+i*2,z],[x+l*.5,y-b*.5+i*2,z]],'#87bdd437',.84)
   }
   function crate(x,y,z,k=1,m=brass){
    block(x,y,z,k,k,k,m)
    for(const a of [-.37,.37])path([[x+k*a,y-k*.51,z],[x+k*a,y-k*.51,z+k],[x+k*a,y+k*.49,z+k]],'#071a2c',2.42)
    path([[x-k*.3,y-k*.51,z+k*.6],[x+k*.3,y-k*.51,z+k*.6]],m[3],1.36)
   }
   function kiosk(x,y,z,m=teal){
    block(x,y,z,1.21,.84,.99,ink)
    block(x,y,z+.97,1.68,.88,.22,pale)
    block(x,y+.11,z+1.15,1.6,.41,1.09,m)
    quad([[x-.69,y-.14,z+1.26],[x+.69,y-.14,z+1.26],[x+.69,y-.14,z+2.11],[x-.69,y-.14,z+2.11]],'#132635',m[3])
    for(let n=0;n<3;n++)path([[x-.51,y-.16,z+1.42+n*.195],[x+.44-.19*n,y-.16,z+1.42+n*.195]],m[3],1.63)
    flash([x+.51,y-.24,z+1.12],m[3],.09)
   }
   function door(x,y,z,w,h,m=steel){
    const inset=(d,col)=>quad([[-.5,d],[.5,d],[.5,h*.83-d],[.35,h-d],[-.35,h-d],[-.5,h*.83-d]].map(([k,v])=>[x+(w-d*1.8)*k,y,z+v]),col,m[3],1.22)
    inset(0,m[2]);inset(.35,'#071522')
    beam([x-w*.33,y,z+h-.31],[x+w*.33,y,z+h-.31],m[3],2.2)
    for(const s of [-1,1])path([[x+.44*w*s,y,z+.31],[x+.44*w*s,y,z+.44*h]],m[3],1.76)
   }
   function tunnel(x,y,z,r,n,col){
    const arc=(y,r)=>Array.from({length:25},(_,j)=>[x+r*cs(j*pi/24),y,z+r*sn(j*pi/24)])
    for(let j=0;j<n;j++){
     const ar=arc(y-j*1.15,r),ar2=arc(y-j*1.15,r-.21)
     for(let k=0;k<24;k++)quad([ar[k],ar[k+1],ar2[k+1],ar2[k]],'#2c485d',col,.84)
     if(j%2===0)for(let k=1;k<24;k+=5)beam(ar2[k],ar2[k+1],amber,1.85)
    }
   }
   function hanging(A,B,n,fall=1.7,hue=amber){
    const pts=[]
    for(let j=0;j<=n;j++){
     const v=A.map((x,i)=>mix(x,B[i],j/n));v[2]-=fall*sn(j*pi/n)
     pts.push(v)
     if(j%2)flash(v,hue,.086)
    }
    path(pts,'#506779',1.35)
   }
   function rough(x,y,z,w,k){
    const p=Array.from({length:9},(_,j)=>{
     const a=j*tau/9,r=w*(.82+.19*sn(j*7+k*81))
     return [x+r*cs(a),y+r*sn(a),z+w*(.11*cs(j*21+k))]
    })
    const roof=[x+.15*w*sn(k),y-.16*w,z+w*(.42+.25*cs(k))]
    for(let j=0;j<9;j++)quad([p[j],p[(j+1)%9],roof],['#20394c','#192b40','#30475b','#1a3246','#172c3e'][(k+2*j)%5],'#4c708646',.7)
   }
   function liftDeck(){
    // Each truss grows out of the shaft wall, with stacked access hatches.
    cam(-.52+.36*q,.72-.15*q,57-7*q,[1,0,.4],2.85,.52)
    const rock=(layer,j)=>{
     const a=j*tau/36,r=layer===0?7.6:layer===1?13+.7*sn(j*6.4):20.4+cs(j*53)*1.9+1.4*sn(j*1.7)
     return [r*cs(a),r*sn(a),layer===0?.26:layer===1?.4+.74*cs(j*12):2.7*sn(j*4+3)]
    }
    for(let k=1;k>=0;k--)for(let j=0;j<36;j++){
     const A=rock(k,j),B=rock(k,(j+1)%36),C=rock(k+1,(j+1)%36),D=rock(k+1,j)
     quad([A,B,D],['#1d3343','#182a39','#182e42','#243e52'][j%4],'#48617788',.77)
     quad([D,B,C],['#102332','#243e50','#2f4656','#1e3646'][j%4],'#5c829052',.84)
    }
    for(let j=0;j<23;j++){
     const a=j*tau/23,r=18+1.3*sn(j*3)
     rough(r*cs(a),r*sn(a),.44,2.75+1.86*cs(j*3.5),j)
    }
    const bore=ring(0,0,.3,7.66,56)
    // The lip is deliberately brighter than the shaft behind it.
    quad(bore,'#030913','#3a6a86',2.43)
    c.save();line(bore.map(P),null,0,null,true);c.clip()
    for(let j=0;j<9;j++){
     path(ring(0,0,.25-.9*j,7.45,56),j<2?'#709cb0':'#39637b',1.56)
     for(let n=0;n<8;n++)path(ring(0,0,-j*.9,7.4,6,n*pi/4,n*pi/4+.26),j%4===0?gold:'#233e55',2.43)
    }
    for(let j=0;j<18;j++){
     const a=tau*j/18,x=cs(a)*7.51,y=sn(a)*7.51
     path([[x,y,-8],[x,y,.26]],'#55748b',1.76)
    }
    c.restore()
    path(ring(0,0,.44,8.18,56),gold,2.35)
    for(let j=0;j<32;j++){
     const a=tau*j/32
     if(j%8===0)continue
     const r=8.99+(j%4)*.43,x=r*cs(a),y=r*sn(a)
     block(x,y,.25,1.09,2.46,.45+(j%6)*.32,j%6===0?brass:steel,a+pi/2)
     if(j%4===1)flash([x,y,2.44],amber,.24)
    }
    // Four port towers, six open pad projections; utility platforms are
    // schematic and the azimuths are not docking instructions.
    for(const a of [.18,1.28,2.74,4.75]){
     const x=12.84*cs(a),y=12.84*sn(a)
     block(x,y,.36,1.3,1.27,7.4,steel)
     for(const z of [1.9,4.06,6.24]){
      block(x,y,z,2.22,1.81,.47,ink,a)
      block(x+cs(a)*2.3,y+sn(a)*2.3,z+.42,4.6,.86,.43,pale,a)
     }
     block(x,y,7.57,1.89,1.72,.65,brass,a);flash([x,y,8.36],coral,.31)
    }
    for(const a of [1.64,2.09,2.51,3.56,3.99,5.83]){
     const x=13.71*cs(a),y=13.71*sn(a)
     block(x,y,1.6,5.57,3.52,.53,steel,a)
     block(x,y,2.16,4.73,2.95,.11,ink,a)
     block(x,y,2.29,1.94,.37,.14,brass,a)
     flash([x,y,2.56],a<3?amber:aqua,.22)
    }
    // Gantry shadows, ring lights and suspended carriage. The band at the
    // bottom falls into darkness well below the level of the service rim.
    for(let j=0;j<36;j++){
     const a=j*tau/36,x=7.63*cs(a),y=7.63*sn(a)
     const z=.57+(j%8===0?1.97:.28)
     for(const r of [-.08,.08])path([[x+r,y,.17],[x+r,y,z],[x+r,y,z+.27]],aqua+'b6',.93)
     if(j%3===0)flash([x,y,z+.27],j%6?amber:aqua,.124)
     path(ring(0,0,.91,7.79,4,a,a+.111),j%3?fog:aqua,1.72)
    }
    for(const a of [.18,1.28,2.74,4.75]){
     const x=12.84*cs(a),y=12.84*sn(a)
     for(const sign of [-1,1]){
      const dx=-.81*sn(a)*sign,dy=.81*cs(a)*sign
      path([[x+dx,y+dy,1],[x+dx,y+dy,7.92]],aqua+'d3',1.47)
      for(const z of [1.94,4.11,6.27])girder([x+dx,y+dy,z],[x+dx+4.12*cs(a),y+dy+4.12*sn(a),z],.63,fog,6)
     }
     beam([x,y,7.83],[x,y,9.29],amber,1.18)
     flash([x,y,9.31],coral,.22)
    }
    for(const a of [.94,3.84]){
     const x=11*cs(a),y=11*sn(a)
     for(const d of [-.43,.43]){
      const foot=[x+d,y,.22],head=[x+d,y,5.56]
      path([foot,head,[x+d+1.3,y-.56,.54]],amber,1.04)
      girder(head,[x*.48+d,y*.48,5.56],.6,'#b4cee4ba',7)
     }
     path([[x*.48,y*.48,5.6],[x*.48,y*.48,1.74]],amber,.98)
     crate(x*.48,y*.48,1.13,.59,brass)
    }
    const n=[8.9,-3.9,3.02]
    girder(n,[-1.61,1.9,3.02],.68,brass[3],14)
    path([[-1.61,1.9,3.02],[-1.61,1.9,-1.6]],fog,1.31)
    board([-9,8,4],'旧矿井','Borehole',amber,.95)
    board([12,4,6.6],'对接塔','Docking tower',aqua,.92)
   }
   function pad(){
    cam(.42-.27*q,.47+.12*q,33-3*q,[-1,1,1.72])
    for(let n=-6;n<=6;n++)rough(n*3.11,9,0,3.82+1.67*cs(n),n+16)
    block(0,6.65,-1.25,27,3.16,5.14,tissue)
    gantry(-.33,3.91,23,5.31)
    for(const x of [-9.1,-5.1,-1.1,9.1])banner(x,5.04,.23,3.22,2.45,steel)
    girder([-13,4.38,4.01],[12,4.38,4.01],1.06,pale[3],18)
    door(4.8,4.86,0,4.12,3.5,teal)
    for(let j=-11;j<=9;j+=4)block(j,4.83,1.37,.48,.46,3.72,steel)
    platform(-7.1,-1.24,0,12.12,10.68)
    platform(4.71,-.61,0,4.21,12.11,tissue)
    platform(.76,-3.14,0,3.74,3.51)
    trussWalk(-7.1,-6.55,12.13)
    rail([-12.88,-4.36,0],[-12.88,2.67,0],.97)
    for(let j=0;j<4;j++)floorLight(-2.15+j*.83,-4.52,.18,.44,amber)
    rail([-1.18,-1.49,.1],[2.54,-1.49,.1]);rail([6.67,-4.45,.1],[6.67,4.36,.1])
    for(const y of [-5.5,3.21])for(const x of [-11,-3])flash([x,y,.27],ice,.16)
    const x=-7.12,y=-.81,z=1.1-1.32*ease((u-.09)/.61)
    block(x,y,0,7.48,5.96,.13,ink)
    for(const s of [-1,1]){
     block(x+3.52*s,y,.13,.43,5.9,.39,brass)
     beam([x+s*3.21,y-2.8,.56],[x+s*3.21,y+2.8,.56],amber,2.14)
    }
    block(x,y,z,6.1,4.8,.31,steel)
    for(let k=0;k<3;k++)for(let j=0;j<2;j++)crate(x+(k-1)*1.73,y+j*1.72-.85,z+.32,1.63,k===0?brass:pale)
    for(let j=0;j<2;j++)crate(x-1.73,y+j*1.72-.85,z+1.96,1.63,brass)
    kiosk(-2.09,.85,0)
    girder([-12.99,-6.59,-1.67],[-1.19,-6.59,-1.67],.92,fog,11)
    board([4.8,5,5.6],'气闸','Airlock',aqua)
    board([-7.12,.4,5.22],'货运电梯','Freight lift')
    route([[-2.27,-2.17,.47],[.77,-3.27,.47],[4.63,-3.27,.47],[4.63,4.19,.47]],amber,ease((u-.32)*1.76))
   }
   function freight(){
    cam(-.37+.29*q,.36-.11*q,21-4*q,[-1.17,1,1.65])
    platform(0,1,0,20,11,steel)
    block(0,6.12,0,20,1.18,6.13,tissue)
    overhead(.22,2.67,16.63,4.71)
    for(const x of [-3.41,-.03])banner(x,5.24,.14,3.31,3.83,blue)
    for(let x=-9;x<=9;x+=3){
     block(x,5.31,.24,.35,.37,5.57,steel)
     beam([x+.17,5.27,4.87],[x+1.86,5.27,4.87],aqua,1.86)
    }
    door(5.47,5.13,0,4.15,4.21,blue)
    for(const s of [-1,1])girder([-9,s*2.16,5.46],[9,s*2.16,5.46],.56,grid,19)
    for(let j=0;j<8;j++)crate(-7.87+j%2*1.28,4.33-1.27*(j>>1&1),Math.floor(j/4)*1.23,1.22,j%3?steel:brass)
    platform(-.67,2.06,.23,8.41,3.13,pale)
    kiosk(-3.27,1.61,.24,brass);kiosk(-1.29,1.6,.24,brass)
    kiosk(1.9,1.6,.24,teal)
    board([-2.36,1.6,3.72],'商品交易','Commodities',amber)
    board([2.01,1.59,3.66],'仓储','Inventory',aqua)
    for(const x of [-4.31,-2.31,-.31,1.69])floorLight(x,.37,.25,.71,x<0?amber:aqua)
    for(let j=0;j<4;j++)spare(7.2,2.91-j*1.09,.03,.92)
    for(let j=-2;j<3;j++)block(-5.68,j*.37,.02,.87,.15,.04,j%2?ink:brass,-.41)
    route([[5,-3.21,.21],[1.78,-1.43,.21],[-2.16,-1.43,.21],[-2.17,1.09,.29]])
   }
   function lobby(){
    const back=i===12
    cam(back?-.42+.17*q:.29-.24*q,back?.25:.32-.14*q,back?22-5*q:31-5*q,[back?-3.41:-.79,1.34,1.95])
    platform(0,0,0,24,13)
    block(0,7.26,0,26,2.16,7.77,tissue)
    overhead(0,2.05,17.3,5.41)
    for(const x of [-2.67,7.67])banner(x,5.21,1.86,3.17,4.15,blue)
    for(let x=-10;x<=10;x+=5){
     block(x,5.69,.12,.72,.69,7.61,steel)
     for(let j=0;j<4;j++)block(x+.48,5.52,2+j*.64,.18,.33,.45,brass)
    }
    door(-6.79,5.79,0,4.11,4.71,teal)
    door(3.21,5.79,0,5.82,4.68,brass)
    tunnel(3.21,5.5,.02,4.55,3,fog)
    for(let j=0;j<3;j++){
     block(1.21+j*2,2.61,0,.48,2.01,1.03,steel)
     beam([1.21+j*2,1.84,1.06],[1.21+j*2,3.32,1.06],aqua,2.46)
    }
    for(let j=0;j<3;j++)kiosk(-7.73+j*1.92,.43,0,j===1&&back?brass:teal)
    for(let j=0;j<6;j++){
     const y=3.71-j*1.43
     floorLight(.53,y,.05,.51,amber);floorLight(5.82,y,.05,.51,aqua)
    }
    rail([6.82,-2.95,.1],[6.82,3.1,.1])
    girder([-12,-6.11,-1.41],[11.9,-6.11,-1.41],1.3,fog,19)
    for(const x of [-10.42,8.67])block(x,-3.81,0,.69,.71,6.58,steel)
    hanging([-10.42,-3.81,6.41],[8.67,-3.81,6.41],20,1.21)
    board([-6.11,1.03,3.54],'取船终端','ASOP',back?amber:aqua)
    board([3.21,1.36,5.12],'安检','Customs',back?aqua:amber)
    route(back?[[2.21,1.57,.21],[2,-2.07,.21],[-5.92,-2.07,.21],[-5.92,-.23,.21]]:[[-8.24,-3.71,.21],[-1.84,-3.71,.21],[2.13,-1.4,.21],[2.13,4.85,.21]])
   }
   function projectShop(id,x,y,z,size,angle){
    if(typeof a.dealerHull!=='function')return false
    if(!models.has(id)){
     const mesh=a.dealerHull(id)
     if(!mesh?.faces?.length)return false
     const faces=mesh.faces.map(({points,k,ink})=>{
      const sum=[0,0,0]
      for(const p of points)for(let j=0;j<3;j++)sum[j]+=p[j]/points.length
      return {points,sum,k,ink}
     })
     models.set(id,faces)
    }
    const m=models.get(id),C=cs(angle),D=sn(angle),tint=id==='mole'?amber:aqua
    const xf=([u,v,h])=>[x+size*(C*u-D*v),y+size*(D*u+C*v),z+size*h]
    const draw=m.map(o=>({o,z:P(xf(o.sum))[2]}))
    draw.sort((a,b)=>b.z-a.z)
    const [cx,cy]=P([x,y,z])
    glow(cx,cy,scale*size*.48,tint,.16)
    for(const {o} of draw){
     const p=o.points.map(v=>P(xf(v)))
     const shade=o.ink===2?aqua:o.ink===0?tint:o.ink===1?fog:'#b4dbe8'
     line(p,shade+(o.ink===0?'dc':'83'),Math.max(.52,S*.87),'#0b2436c7',true)
     if(o.k>.49||o.ink===0)line(p,null,0,shade+(o.ink===2?'8e':o.ink===0?'58':'2d'),true)
    }
    for(let n=0;n<8;n++){
     const a=n*pi/4+move*.47
     path(ring(x,y,.83,2.18,5,a,a+.24),tint,1.85)
    }
    return true
   }
   function cutter(x,y,z,k,rot){
    // An in-universe showroom projection, not a life-size ship on the floor.
    const C=cs(rot),D=sn(rot)
    const local=([a,b,h])=>[x+k*(a*C-b*D),y+k*(b*C+a*D),z+k*h]
    const skin=(p,m)=>quad(p.map(local),m[0],m[3],1.32)
    for(const s of [-1,1]){
     skin([[-1.76,s*.24,.1],[1.71,s*2.38,.14],[2.32,s*2.16,.14],[1.48,s*.36,.1]],blue)
     skin([[.36,s*.46,.23],[2.11,s*.49,1.05],[2.41,s*.53,.23]],teal)
     path([local([.69,1.67*s,.18]),local([1.82,1.99*s,.18])],aqua,2.14)
    }
    const ringAt=(a,b,h)=>[[a,b,0],[a,b*.46,h],[a,-b*.46,h],[a,-b,0],[a,-b*.31,-h*.72],[a,b*.31,-h*.72]]
    let last
    for(const part of [[-2.72,.04,.06],[-1.39,.31,.32],[-.32,.54,.55],[1.44,.76,.49],[2.25,.57,.41]]){
     const next=ringAt(...part)
     if(last)for(let j=0;j<6;j++)skin([last[j],next[j],next[(j+1)%6],last[(j+1)%6]],j===1?pale:steel)
     last=next
    }
    skin([[-1.78,0,.28],[-.31,-.29,.51],[-.04,0,.74],[-.34,.31,.52]],teal)
    flash(local([2.3,0,.16]),aqua,.18*k)
   }
   function teach(){
    const close=i===5
    cam(close?-.49+.49*q:.39-.18*q,close?.39+.09*q:.58-.11*q,close?18.21-4.09*q:34.6-4.11*q,[close?-2.56:0,close?.7:0,close?1.65:2.1],2.48)
    platform(0,1,0,28,16,tissue)
    block(0,8.93,0,28,1.18,8.13,ink)
    gantry(0,4.91,21,6.18)
    for(let j=0;j<4;j++)banner(-7.48+j*5,7.04,1,3.57,4.34,j%2?steel:blue)
    for(let j=0;j<6;j++){
     const x=-11.9+4.77*j
     block(x,8,0,.43,.78,7.92,steel)
     for(let n=0;n<3;n++)block(x+1.74,7.9,1.14+.73*n,2.64,.64,.37,tissue)
     beam([x+.24,7.33,5.27],[x+2.52,7.33,5.27],j%2?aqua:amber,2.26)
    }
    for(let j=0;j<2;j++){
     const s=j?1:-1
     block(10.43*s,1.94,.17,5.76,11,1.13,tissue)
     for(let n=0;n<3;n++)spare(8.47*s,-1.24+n*2.32,1.33,.87)
     rail([s*7.79,.42,1.39],[s*7.79,6.38,1.39])
     for(let l=0;l<3;l++)crate(10.72*s,2.27+1.35*l,1.41,1.33,j===1?steel:brass)
     block(s*9.9,-1.27,0,.72,.79,8.36,steel)
     for(const z of [2.77,3.71,4.65])beam([s*10.52,-1.69,z],[s*9.22,-1.69,z],coral,3.2)
    }
    girder([-10,4.81,6.58],[10,4.81,6.58],.61,fog,18)
    for(let j=0;j<3;j++)hanging([-10,1.15+2.56*j,6.44],[10,4.81+j,6.34+j*.55],24,2.18,.5*j===1?aqua:amber)
    // Separate the real scaffolded showroom from the kiosk's hologram.
    for(const [x,y,r] of [[-4.88,1.37,2.61],[4.88,1.37,2.61]]){
     cylinder(x,y,.11,r,.53,steel,24)
     path(ring(x,y,.76,r*.89,36),aqua,2.39)
     cylinder(x,y,.69,r*.56,.35,blue)
     const selected=x<0?'mole':'arrow'
     // Both previews remain on their plinths throughout the side pass.
     const rot=x<0?-.67+.64*q:-.39+.67*q
     if(!projectShop(selected,x,y,x<0?2.19:1.84,x<0?5.67:5.16,rot)){
      cutter(x,y,1.99,.96,rot)
     }
    }
    kiosk(-1.01,-.33,0,brass);kiosk(1.01,-.33,0,teal)
    if(!close){
     for(let j=0;j<9;j++){
      const y=-2.17-j*.57,z=(j+1)*.29
      block(0,y,z-.14,5.91,.57,.14,steel)
      beam([-2.84,y+.24,z],[2.84,y+.24,z],'#6b97a9',1.08)
      for(const s of [-1,1])floorLight(s*2.47,y-.19,z+.025,.27,j%3?amber:aqua)
     }
     for(let s of [-1,1])rail([s*2.88,-2.03,.32],[s*2.88,-6.72,2.64])
     for(let s of [-1,1]){
      block(s*6.67,-5.8,0,.34,.44,7.55,steel)
      for(let j=0;j<3;j++){
       const h=3.72+j*.87
       banner(s*6.79,-5.82,h,1.83,.64,lacquer)
      }
      hanging([s*6.67,-5.8,7.59],[s*9.98,-1.07,8.21],9,.85)
     }
     beam([-6.72,-5.81,7.62],[6.72,-5.81,7.62],aqua,2.21)
     board([0,-5.84,8.06],'蒂奇船店','TEACH’S SHIP SHOP',aqua,1.03,-55)
     route([[0,-6.71,2.76],[0,-2.16,.44],[0,-1.62,.26],[-.98,-.83,.26]])
    }else{
     board([-4.62,.45,5.09],models.has('mole')?'鼹鼠投影':'船型投影',models.has('mole')?'MOLE preview':'Ship preview',aqua,.95)
     board([.44,-.33,3.97],'选船终端','Ship kiosk',amber,1.01)
     route([[2,-2.46,.23],[.34,-2.51,.23],[-.97,-.79,.23]])
    }
   }
   function lifts(){
    cam(-.37+.22*q,.16+.08*q,37,[0,0,0],2.98,.51)
    for(let j=-7;j<=7;j++)for(let k=-1;k<=1;k++)rough(j*2.16,5.13-3*Math.abs(j/7),k*5.62-2.17,2.97+1.15*sn(j+k),j+16+k)
    block(0,3.41,-9.14,10,1,18.52,ink)
    for(const x of [-4.24,0,4.24]){
     block(x,.23,-9.22,.5,3.9,18.77,steel)
     beam([x,-1.76,-9.22],[x,-1.76,9.12],x===0?amber:fog,1.84)
    }
    for(let j=0;j<4;j++){
     const z=6.47-j*4.31,m=j===1?brass:steel
     for(const s of [-1,1]){
      const x=9.41*s
      platform(x,.4,z,9.75,4.36,m)
      girder([x-4.77,-1.72,z-1.27],[x+4.77,-1.72,z-1.27],.64,grid,12)
      rail([x-4.77,-1.72,z+.03],[x+4.77,-1.72,z+.03],.79)
     }
     board([10.68,-1.76,z+1.41],['00  货运','01  机库','02  集市','03  精炼'][j],['Cargo','Hangars','Bazaar','Refinery'][j],j===1?amber:ice,.87)
    }
    for(const s of [-1,1]){
     const x=s*2.13,hue=s<0?aqua:gold
     for(let j=0;j<4;j++){
      const z=((31.94+j*4.31-s*move*1.01)%17.24+17.24)%17.24-8.62
      c.save();c.globalAlpha*=ease((8.62-Math.abs(z))/1.27)
      block(x,.54,z-.22,3.67,2.99,.26,s<0?teal:brass)
      for(let k of [-1,1])block(x+k*1.68,-.82,z,.14,.15,2.86,steel)
      beam([x-1.75,-.82,z+2.87],[x+1.75,-.82,z+2.87],hue,1.94)
      c.restore()
     }
     route([[x,-1.91,6.96*s],[x,-1.91,-6.96*s]],hue,q)
    }
    board([-9.97,-1.96,3.57],'A  上行','UP',aqua,1.03)
    board([-9.97,-1.96,-.94],'B  下行','DOWN',amber,1.03)
   }
   function stall(x,y,width,m,awn){
    block(x,y,0,width,1.91,3.5,ink)
    for(const s of [-1,1])block(x+(width*.5-.14)*s,y-1.7,0,.19,.2,3.42,steel)
    for(const s of [-1,1]){
     const side=x+(width*.5-.14)*s
     path([[side,y-1.51,1.45],[side,y-2.01,2.84],[side,y+.44,3.48]],m[3],1.86)
     path([[side,y-.91,2.68],[side,y-.76,3.77]],fog,1.27)
    }
    const can=[[-.5,-1.44,2.76],[-.46,-2.22,2.99],[.41,-2.22,2.99],[.5,-1.44,3.23],[.5,.86,3.42],[-.5,.86,3.42]]
    quad(can.map(([a,b,z])=>[x+a*width,y+b,z]),m[1],m[3],1.12)
    for(let j=-3;j<=3;j++)path([[x+j*width/8,y+.87,3.54],[x+j*width/8,y-2.14,2.96]],fog,.74)
    if(awn)beam([x-width*.42,y-2.16,2.91],[x+width*.42,y-2.16,2.91],m[3],2.15)
    for(let j=0;j<12;j++)path([[x-width*.39+j*width*.071,y-2.26,.14],[x-width*.39+j*width*.071,y-2.26,.78]],m[3]+'97',.94)
    block(x,y-1.84,0,width*.9,.81,.9,m)
    block(x,y-1.84,.9,width*.97,.91,.09,pale)
   }
   function market(){
    const weapon=i===8,food=i===9
    cam(weapon?-.17+.34*q:food?.18-.22*q:-.28+.32*q,weapon?.25:food?.19:.51-.27*q,weapon?18.56:food?16.37:29-4*q,[0,1,weapon||food?1.63:1.57])
    platform(0,1,0,24,13,tissue)
    block(0,7,0,24,1.33,6.31,tissue)
    for(const x of [-9,-5,5,9])block(x,5.81,.1,.71,.7,6.13,steel)
    overhead(0,3.71,17.1,5.41)
    for(const x of [-5,-1.83,1.83,5])banner(x,5.14,.2,2.59,3.57,steel)
    hanging([-10,4.12,5.92],[10,5.15,5.62],25,1.13)
    if(!weapon&&!food){
     for(let n=0;n<3;n++)for(let s of [-1,1]){
      const x=7.34*s,y=4.78-3.46*n
      stall(x,y,5.64,[brass,teal,lacquer][(n+(s===1?1:0))%3],true)
      for(let j=0;j<4;j++)crate(x-1.65+1.12*j,y-1.85,1,.55,j%2?ink:steel)
     }
     tunnel(0,-2.11,.04,5.01,2,'#cc8060')
     for(const s of [-1,1]){
      rail([s*3.57,-3.42,.05],[s*3.57,4.38,.05],.91)
      for(let j=0;j<6;j++)floorLight(s*2.91,-4+j*1.45,.08,.57,j%2?amber:aqua)
     }
     for(let j=0;j<14;j++){
      const f=(j+.6)*pi/14
      flash([4.71*cs(f),-3.42,.15+4.71*sn(f)],gold,.18)
     }
     board([0,-3.53,5.87],'大集市','GRAND BARTER',amber,1.21)
     route([[0,-5.34,.19],[0,1.12,.19],[-3.56,2.34,.19]])
    }else if(weapon){
     stall(-3.85,2.41,6.44,lacquer,true)
     stall(3.91,2.41,6.47,teal,true)
     for(let n=0;n<3;n++){
      const x=-3.84,z=1.41+n*.51
      block(x,.99,z,2.24,.31,.22,pale)
      block(x+1.44,.97,z+.05,.88,.17,.1,steel)
      block(x-.59,.97,z-.21,.32,.35,.21,brass)
      block(x-1.37,.97,z-.08,.63,.23,.29,steel)
     }
     for(let x of [2.82,4.78]){
      block(x,1.16,.98,.53,.46,.55,tissue)
      block(x,1.14,1.51,.89,.64,.78,pale)
      block(x,1.14,2.33,.54,.43,.39,steel)
      for(const s of [-1,1])block(x+s*.56,1.14,1.85,.37,.53,.39,teal)
     }
     kiosk(-6.07,.04,0,brass);kiosk(6.31,.04,0,teal)
     board([-3.88,2.41,4.19],'良心之物','Conscientious Objects',amber,.96)
     board([3.9,2.41,4.19],'科德里护甲','Cordry’s Armor',aqua,.96)
     route([[-4.87,-1.35,.11],[-1.07,-1.92,.11],[1.01,-1.92,.11],[4.09,-1.38,.11]],amber,q)
    }else{
     stall(-3.41,2.14,6.01,brass,true)
     stall(3.41,2.14,6.01,steel,true)
     for(let j=0;j<4;j++){
      const x=-5.29+j*1.21
      cylinder(x,.21,1.02,.34,.3,pale,10)
      cylinder(x,.21,1.33,.29,.03,brass,10)
      for(const s of [-1,1])path(Array.from({length:7},(_,n)=>[x+s*.084+.07*sn(n*.8+move*2+j),.22,1.4+n*.11]),'#fff6de90',1.21)
      cylinder(1.44+j*1.24,-.58,0,.113,.71,steel,8)
      cylinder(1.44+j*1.24,-.58,.74,.33,.13,brass,10)
      cylinder(1.61+j*1.09,.23,1.02,.103,.51,teal,9)
     }
     board([-3.4,2.14,4.04],'面摊','Feed the People',amber,.91)
     board([3.4,2.14,4.04],'缪桑咖啡馆','Café Musain',aqua,.91)
     hanging([-7.89,-.5,4.99],[7.83,-.5,5.42],23,.68)
     for(let j=-3;j<=3;j++)floorLight(j*1.11,-2.21,.09,.41,j>0?aqua:amber)
    }
   }
   function furnace(){
    const near=i===11
    cam(near?-.32+.4*q:.48-.33*q,near?.18+.14*q:.44-.16*q,near?22-2*q:33-6*q,[near?-1.65:0,near?.9:1,near?2.64:1.65],1.78,.58)
    for(let j=-5;j<=5;j++)rough(j*3.55,10,.01,3.9+1.03*cs(2.4*j),j+5)
    platform(0,4,0,23,12,ink)
    for(let j=0;j<5;j++)cylinder(-8.8+j*4.37,7.77,0,.61,7.23,steel,9)
    girder([-10,7.34,6.44],[10,7.34,6.44],.89,fog,18)
    for(const x of [-7,7])gantry(x,4.61,5.66,7.17)
    for(const y of [4.91,5.28,5.75])path([[-8.8,y,.9],[-8.8,y,5.99],[8.8,y,5.99],[8.8,y,1]],aqua+'89',1.35)
    for(const z of [1,1.58,2.17,3.2])beam([-9,6.7,z],[9,6.7,z],z>2.2?gold:grid,1.91)
    const x=near?.48:3.78,y=4.37
    cylinder(x,y,0,2.37,.94,steel,22)
    cylinder(x,y,1,1.94,.33,brass,22)
    cylinder(x,y,1.32,.86,4.34,lacquer,22)
    for(let j=0;j<9;j++){
     const a=j*pi/8+pi
     const a0=[x+.89*cs(a),y+.89*sn(a),1.19]
     beam(a0,[a0[0],a0[1],5.39],j%2===0?amber:gold,5.07)
    }
    for(const z of [1.77,5.44,6.31])cylinder(x,y,z,1.49+.17*z,.64,z>5?steel:brass,22)
    for(const s of [-1,1])block(x+2.16*s,y,1,.43,.44,6.48,steel)
    const [fx,fy]=P([x,y,3.95])
    glow(fx,fy,scale*(4.68+.08*sn(4*move)),gold,.47)
    glow(fx,fy,scale*2.83,amber,.41)
    for(let j=0;j<9;j++)path(ring(x,y,1.57+j*.45,1.11,23),amber+'bc',1.18)
    platform(-1.53,-1.44,.26,17.63,4.1,tissue)
    rail([-9,.48,.26],[-1.55,.48,.26])
    rail([2.72,.48,.26],[6.12,.48,.26])
    if(!near){
     platform(-4.16,-4.93,.26,6.32,5.9,tissue)
     rail([-7.21,-7.71,.26],[-7.21,-3.2,.26])
     rail([-1.11,-7.71,.26],[-1.11,-3.4,.26])
     tunnel(-4.16,-3.19,.23,3.06,2,fog)
     block(-.35,-5.32,.23,1.41,5.24,3.96,steel)
     board([-4.19,-3.01,4.67],'三层通道','03  Passage',aqua,.93)
     board([3.73,3.91,7.66],'精炼区','Refinery',amber)
     route([[-4.29,-7.43,.48],[-4.29,-1.58,.48],[.43,-1.58,.48],[.43,1.49,.48]],amber)
    }else{
     kiosk(-5.11,-1.07,.28,teal);kiosk(1.67,-1.17,.28,brass)
     board([-5.29,-1.07,3.81],'原矿出售','Ore Sales',aqua,.96)
     board([1.67,-1.07,3.81],'精炼工单','Refinery jobs',amber,.96)
     route([[-5,-2.59,.5],[-2.04,-2.59,.5],[1.76,-2.59,.5]],amber)
    }
   }
   ;[liftDeck,pad,freight,lobby,teach,teach,lifts,market,market,market,furnace,furnace,lobby][i]()
   // Projected light is clipped to the viewport. No CSS filters, persistent
   // timers, canvas reads, bitmap resampling or additional full-size buffer.
   for(let n=0;n<64;n++){
    const x=X*(.505+.493*sn(n*105.89+move*.0031)),y=Y*((n*.618+.12+.014*move)%1)
    point(x,y,(.42+.82*Math.abs(sn(n*15.17)))*S,'#99dbff78')
   }
   const haze=c.createRadialGradient(X*.5,Y*.49,1,X*.5,Y*.49,X*.57)
   haze.addColorStop(0,'#98ffff0a');haze.addColorStop(.67,'#2158770d');haze.addColorStop(1,'#0610216d')
   panel(0,0,X,Y,haze)
   const scan=(.49+.41*sn(move*.56-.4))*Y
   const curtain=c.createLinearGradient(0,scan-Y*.18,0,scan+Y*.10)
   curtain.addColorStop(0,'#7cebfc00');curtain.addColorStop(.67,'#83f0ff0a');curtain.addColorStop(1,'#7ceafb00')
   panel(0,0,X,Y,curtain)
   for(let j=0;j<95;j++)panel(0,Y*(j+.25)/95,X,.66*S,'#91ddf60a')
   for(let j=0;j<45;j++){
    const y=Y*(.15+.76*j/45)
    for(const side of [-1,1])panel(side<0?0:X-(j%5===0?13:5)*S,y,(j%5===0?13:5)*S,1.08*S,j%5===0?'#83bbce9a':'#7399b363')
   }
   signs()
   c.restore()
  }
  const delta=.067
  if(!steady&&sub<delta&&index>0){
   const k=ease((sub+delta)/(delta*2))
   focus(index-1,1,1-k);focus(index,sub,k)
  }else if(!steady&&sub>1-delta&&index<stories.length-1){
   const k=ease((sub-1+delta)/(delta*2))
   focus(index,sub,1-k);focus(index+1,0,k)
  }else focus(index,sub,1)
  const shadow=c.createLinearGradient(0,0,0,Y)
  shadow.addColorStop(0,'#06111e54');shadow.addColorStop(.16,'#06111e00');shadow.addColorStop(.82,'#06111e00');shadow.addColorStop(1,'#06111e31')
  panel(0,0,X,Y,shadow)
  const row=stories[index],code=row[0]
  const name=tx('列夫斯基   /   LEVSKI','LEVSKI   /   列夫斯基')
  text(name,19*S,35*K,23*K,ice,X*.45,'left',680)
  text(tx('路线示意   /   NOT TO SCALE','NOT TO SCALE   /   路线示意'),X-22*S,36*K,18*K,fog,X*.45,'right')
  // Permanent lift key. 00 is above the hangar level, so the sequence
  // intentionally runs down the page rather than following height numbers.
  c.save();c.translate(stacked?0:X,stacked?Y:0)
  const ww=side,hh=stacked?strip:h,tw=stacked?ww*.48:ww
  const U=Math.min(tw/(stacked?314:372),hh/(stacked?380:598)),R=U*(stacked?1.08:1.04)
  const pad=27*U,portion=tw-pad*2,current=Number(code),stop=Number.isFinite(current)?current:-1
  const label=(pair,x,y,sz,col,max,weight)=>text(pair[en?1:0],x,y,sz*U,col,max,'left',weight)
  if(!stacked)panel(0,0,1.2*U,hh,'#73acbd65')
  else panel(0,0,w,1.5*U,'#73acbd65')
  const at=stacked?.17:.08
  const deck=stop===-1?tx('外部   /   EXTERIOR','EXTERIOR   /   外部'):tx('0'+stop+' 层   /   LEVEL 0'+stop,'LEVEL 0'+stop+'   /   0'+stop+' 层')
  text(deck,pad,at*hh,20*U,aqua,portion)
  text(tx(row[1],row[2]),pad,(stacked?.39:.192)*hh,36*U,ice,portion,'left',680)
  text(tx(row[2],row[1]),pad,(stacked?.56:.267)*hh,23*U,'#b8cedc',portion)
  text(tx(row[3],row[4]),pad,(stacked?.755:.395)*hh,25*U,amber,portion,'left',650)
  text(tx(row[4],row[3]),pad,(stacked?.88:.455)*hh,19.8*U,'#b8cedc',portion)
  const floors=[['平台和货运','Pads and cargo'],['机库和船店','Hangars and ships'],['集市','Grand Barter'],['精炼区','Refinery']]
  const start=stacked?.142:.585,dz=stacked?.223:.092,x0=stacked?tw:pad
  for(let j=0;j<4;j++){
   const y=hh*(start+j*dz),color=j===stop?amber:'#8fadbf'
   if(j===stop)panel(x0-9*U,y-(stacked?29:26)*U,ww-x0-pad*.54,(stacked?58:52)*U,'#e78d3820')
   if(j<3)line([[x0+17*U,y+12*U],[x0+17*U,y+hh*dz-12*U]],'#65839a',1.2*U)
   text('0'+j,x0+16*U,y,21*U,color,45*U,'center',700)
   label(floors[j],x0+56*U,y-10.7*R,20.2,j===stop?ice:color,ww-x0-1.9*pad-30*U,600)
   text(floors[j][en?0:1],x0+56*U,y+12*R,18.8*U,color,ww-x0-1.9*pad-30*U)
  }
  if(!stacked){
   panel(pad,hh*.935,portion,1.21*U,grid)
   panel(pad,hh*.935,portion*(index+sub)/stories.length,2.87*U,gold)
   text((index+1<10?'0':'')+(index+1)+'   /   '+stories.length,pad,hh*.974,17.1*U,fog,portion)
  }
  c.restore();c.restore()
 }
 return {duration,lines,draw}
}
// Area18. Original cutaways, landmark relationships and wayfinding, not a scale map.
// The same plaza datum is used in shots 2, 3, 5 and 10. North is negative Y.
// Route: RSI / Now Leaving Area18. Establishments: RSI / IO-North Tower, Area18.
// The unfolded shop interiors have their own entrance-relative coordinates.
function area18Film(){
 const ice='#96f6ff',milk='#e1fbff',pink='#ff73a4',violet='#b29eff',sun='#ffca85',lime='#85f5cb'
 const tau=Math.PI*2,cos=Math.cos,sin=Math.sin
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
 const metal=(g,x,y,w,d,z,h,cut=2,taper=1)=>g.block(x,y,w,d,z,h,'#72b6db','#274c78',cut,undefined,taper)
 const neon=(g,pts,col=ice,w=1.6)=>g.pen(pts,'rgb('+[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)).join(',')+')',w)
 const route=(g,pts,k)=>g.road(pts,sun,g.ease(.16+k*1.25),3.3)
 const loop=(g,vs,z,col,w)=>neon(g,[...vs,vs[0]].map(([x,y])=>[x,y,z]),col,w)
 const pane=(g,x,y,z,w,h,col=ice,alpha='45')=>g.plate([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],col+alpha,col+'c2',1)
 const field=(x,y,w,d,z,h)=>[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]].flatMap(p=>[[...p,z],[...p,z+h]])
 // The distant city is deliberately kept much fainter than the navigation model.
 function night(g,t,still,qty=1){
  const {ww,hh,off,pad,c}=g,clock=still?0:t
  c.save();c.beginPath();c.rect(pad,off+hh*.115,ww,hh*.74);c.clip()
  g.aura(pad+ww*.30,off+.37*hh,ww*.36,'#bf407721',.63*hh/ww)
  g.aura(pad+ww*.69,off+.52*hh,ww*.45,'#5844e435',.69*hh/ww)
  c.globalAlpha*=qty
  for(let k=0;k<2;k++)for(let i=0;i<22;i++){
   const seed=13*i+k*7,v=.5+.5*sin(seed*4.829),u=.5+.5*cos(seed*2.343)
   const x=pad+(i-.4+u*.35+.18*k+.31*sin(clock*.06))*.048*ww,w=ww*(.019+.018*u)
   const y=off+(.61-.42*v+.068*k)*hh
   g.raw(x,y,w,hh*.52,g.blend(x,y,x,y+hh*.32,k?'#0a1c3fa6':'#3b52863a','#061b2a02'))
   g.raw(x,y,w,.72*g.tscale,'#77bfff44')
   g.raw(x+w*.68,y,w*.045,hh*.12,(i%3===0?pink:ice)+'32')
   if(v>.55)g.raw(x+w*.25,y-hh*.06,.7*g.tscale,hh*.06,ice+'48')
   for(let h=0;h<11;h++)g.raw(x+w*(h%3)*.29,y+hh*(.022+h*.026),w*.35,1.1*g.tscale,h%4===2?sun+'2b':ice+'20')
  }
  for(let j=0;j<7;j++){
   const x=pad+ww*((j*.379+clock*(j%2?.021:.028))%1)
   const y=off+hh*(.31+.072*j+.054*sin(j+x/ww*3))
   g.raw(x,y,ww*.022,.82*g.tscale,(j%2?ice:sun)+'33')
   g.dot(x+ww*.022,y,1.06*g.tscale,j%2?ice+'9a':sun+'9a')
  }
  c.restore()
 }
 function present(g,yaw,tilt,box,zoom,labels=[]){
  const map=g.view(yaw,tilt,box,{zoom}),{c,ww,hh,off,pad,tscale:b}=g
  c.save();c.beginPath();c.rect(pad,off+hh*.11,ww,hh*.738);c.clip()
  for(const [at,title,col,w,h=13] of labels){
   const [x,y]=map(at),[x2,y2]=map([at[0]+w,at[1],at[2]])
   const width=Math.max(title.length*5.9*b,Math.hypot(x2-x,y2-y)),height=Math.min(28*b,Math.max(12*b,width*h/w))
   c.save();c.translate(x,y);c.rotate(Math.atan2(y2-y,x2-x)*.87)
   g.aura(0,0,.92*width,col+'3d',.45)
   g.raw(-width*.5,-height*.5,width,height,'#051427ef')
   g.raw(-width*.5,-height*.52,width,1.05*b,col)
   g.raw(-width*.5,height*.43,width,.7*b,col+'be')
   g.drawText(title,0,0,height*.73,col,'center',width*.935,740)
   c.restore()
  }
  c.restore();return map
 }
 // The locator always faces north, even when the model turns. Its short
 // branches indicate the district, not a promise of a direct walking path.
 function locator(g,index){
  const {c,ww,hh,pad,off,tall}=g
  const stations=[[42,0,'1'],[44,-32,'2'],[27,-65,'3'],[-17,-64,'N'],[-58,-32,'TDD'],[-17,3,'IO'],[13,-32,'+']]
  const points=[[-17,-32],...stations.map(v=>v.slice(0,2))]
  const selected=[0,0,5,5,6,1,2,2,3,4,4][index]
  const scale=tall?Math.min(ww/331,hh/661):Math.min(ww/1030,hh/465)
  if((!tall&&ww/hh<1.74)||(tall&&hh/ww<1.42))return
  c.save()
  c.translate(pad+ww*(tall?.50:.915),off+hh*(tall?.277:.338));c.scale(scale,scale)
  g.aura(-2,-30,99,'#041429cc',.73)
  const stroke=(pts,col,width)=>g.stroke(pts,col,width)
  for(const [n,v] of points.entries()){
   if(!n)continue
   let bend=n<4?[[6,-18],[14,-32],[0,-50]][n-1]:null
   stroke([points[0],...(bend?[bend]:[]),v],selected===n?sun:'#9ed6f880',selected===n?2.1:1.4)
  }
  g.dot(-17,-32,8,'#10263e',milk,1.2)
  g.dot(-17,-32,4.6,selected?ice:sun)
  for(let i=0;i<stations.length;i++){
   const [x,y,label]=stations[i],hot=selected===i+1,col=hot?sun:ice
   if(hot)g.dot(x,y,14.2,null,sun+'90',1.2)
   if(i===3){
    stroke([[x-4,y+3],[x,y-5],[x+4,y+3],[x,y]],col,1.45)
    g.drawText('N',x,y-12,11,col,'center',10)
   }else{
    const size=label.length===3?13:9
    g.dot(x,y,size,hot?'#482f21':'#0a2036',col,1.2)
    g.drawText(label,x,y+.5,label.length===3?9:12,hot?milk:ice,'center',size*1.7)
   }
  }
  c.restore()
 }
 function rail(g,x1,y1,x2,y2,z,h=6,col=ice){
  const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/13)
  g.plate([[x1,y1,z],[x2,y2,z],[x2,y2,z+h],[x1,y1,z+h]],col+'20',col+'54',.8)
  neon(g,[[x1,y1,z+h],[x2,y2,z+h]],col,1.24)
  for(let i=0;i<=n;i++){
   const x=g.mix(x1,x2,i/n),y=g.mix(y1,y2,i/n);g.pen([[x,y,z],[x,y,z+h]],'#cefcff95',1)
  }
 }
 function stairs(g,x,y,z,w,dy,dz,n=9,col=ice){
  for(let i=0;i<n;i++){
   const v=y+dy*(i+.5)/n,u=z+dz*(i+1)/n
   metal(g,x,v,w,Math.abs(dy/n)+.16,u-2,2,0)
   neon(g,[[x-w/2,v,u],[x+w/2,v,u]],i%3===0?col:'#83bdde',1.2)
  }
  for(const s of [-1,1]){
   const l=x+s*w/2;neon(g,[[l,y,z],[l,y,z+6],[l,y+dy,z+dz+6],[l,y+dy,z+dz]],col,1.65)
  }
 }
 function tower(g,x,y,w,d,h,col=ice){
  metal(g,x,y,w,d,-6,h,3,.93)
  metal(g,x,y,w*.86,d*.88,h-6,5,4)
  metal(g,x-w*.17,y,w*.31,d*.42,h-1,6,2)
  const a=x-w*.32,b=y+d*.49
  neon(g,[[a,b,8],[a,b,h-12],[x+w*.24,b,h-12]],col,1.9)
  for(let i=1;i<=4;i++)pane(g,x+w*.20,b,4+(h-16)*i/5,.28*w,1.6,col,'6e')
  g.pen([[x-w*.17,y,h+5],[x-w*.17,y,h+14]],'#a3eaefbd',1)
  g.halo([x-w*.17,y,h+14],col,2.1)
 }
 function shop(g,x,y,w,h,col){
  const front=y+14
  metal(g,x,y,w,28,-2,h,4)
  metal(g,x,y+5,w+6,27,h-3,4,2.5)
  for(let d of [-1,1]){
   pane(g,x+d*w*.314,front+.15,1,w*.238,h*.55,col,'42')
   metal(g,x+d*w*.45,front,w*.038,6,0,h-3,.4)
   neon(g,[[x+d*w*.43,front+3,1],[x+d*w*.43,front+3,h-4]],col,1.4)
  }
  pane(g,x,front+.25,0,w*.235,h*.5,'#15314f','e7')
  neon(g,[[x-w*.45,front+4,h-4],[x+w*.45,front+4,h-4]],col,2)
  metal(g,x,front+3,w*.39,6,0,1.65,1)
 }
 function kiosk(g,x,y,col=ice){
  metal(g,x,y,8,6,.2,2,.7);metal(g,x,y,3,3,2,8,0)
  const quad=[[-5,2,7],[5,2,7],[5,-1.5,15],[-5,-1.5,15]].map(([l,m,h])=>[x+l,y+m,h])
  g.plate(quad,'#08294af0',col,1.55)
  for(let i=0;i<3;i++)neon(g,[[x-3,y+.8-i*.8,9+i*1.83],[x+3-i,y+.8-i*.8,9+i*1.83]],col,.85)
  neon(g,[[x-3,y+3,2],[x+3,y+3,2]],col,1.24)
 }

 // Memphis Avery landmark. Keep the sphere free of the deck, with a visible
 // gap, an elliptical light pool underneath and two offset ribbon surfaces.
 function globe(g,x,y,z,r,t,still,alpha=1){
  const phase=still?.43:t*.14
  g.ellipse(x,y,z-r-4,r*.85,r*.85,ice+'ba',2.2)
  g.ellipse(x,y,z-r-4,r*.62,r*.62,ice+'a8',1.1)
  for(let j=-4;j<=4;j++){
   let v=j/5,l=r*Math.sqrt(1-v*v)
   g.ellipse(x,y,z+r*v,l,l,'#b5f6ff9c',.88,28)
  }
  for(let j=0;j<10;j++){
   const a=phase+j*tau/20
   g.pen(seq(33,i=>[x+r*cos(a)*cos(i*tau/32),y+r*sin(a)*cos(i*tau/32),z+r*sin(i*tau/32)]),'#cdefffb6',.91)
  }
  for(let j=0;j<2;j++){
   const rot=j*1.31+phase,tilt=j?.68:-.58
   const point=(a,d)=>{
    const b=cos(a)*1.06,e=sin(a)*cos(tilt),f=sin(a)*sin(tilt)
    return [x+r*(b*cos(rot)-e*sin(rot)),y+r*(b*sin(rot)+e*cos(rot)),z+r*(f+d)]
   }
   const ring=seq(31,i=>point(i*tau/30+phase,0))
   for(let i=0;i<30;i+=1){
    let m=i*tau/30+phase,n=(i+1)*tau/30+phase
    if(i%7)g.plate([point(m,-.054),point(n,-.054),point(n,.054),point(m,.054)],j?'#7afaff96':'#caecffb3',milk+'86',.5)
   }
   neon(g,ring,j?ice:milk,1.62)
  }
  g.halo([x,y,z],ice,19*alpha)
 }
 function plazaBase(g,t,s){
  const oct=(r,z,h)=>g.shape(g.ring(0,0,r,r,8,tau/16),z,h,'#82c3e6','#2d649f','#94f7ff96')
  metal(g,0,0,272,167,-8,7,19)
  for(const d of [-1,1]){
   metal(g,0,d*97,67,32,-6,5,6)
   for(const dx of [-1,1]){
    const a=d===1&&dx===-1?-1:1
    neon(g,[[dx*29,d*101,.3],[dx*29,d*60,.3],[dx*53,d*38,.3],[dx*136,d*38,.3]],a<0?violet:ice,1)
    metal(g,dx*52,d*55,11,11,0,33,1)
    pane(g,dx*52,d*55+6,9,8,22,d===1?pink:violet,'82')
   }
  }
  for(let j=0;j<6;j++){
   oct(47-j*1.7,-1+j*1.15,1.2)
   if(j%2===0)loop(g,g.ring(0,0,47-j*1.7,47-j*1.7,8,tau/16),j*1.15+.25,j===4?milk:ice,.78)
  }
  const rim=g.ring(0,0,37,37,8,Math.PI/8)
  for(let j=0;j<8;j++)rail(g,...rim[j],...rim[(j+1)%8],6,4.5,j%2?ice:violet)
  for(const sz of [28,20])g.disc(0,0,sz,5+(28-sz)*.28,2.8,'#96e0ff','#5f99d7',sz,16)
  globe(g,0,0,36,19,t,s,1.20)
 }
 function shuttle(g,x,y,z,dir=1){
  const hull=[[-29,-4],[-20,-7],[21,-7],[29,-3],[29,3],[21,7],[-20,7],[-29,4]].map(([dx,dy])=>[x+dir*dx,y+dy])
  g.shape(hull,z,8,'#ccfbff','#488fcc',undefined,.84)
  for(let i=-3;i<=3;i++)pane(g,x+i*6,y+6.5,z+2.4,5,3.7,ice,'a8')
  metal(g,x-dir*3,y,28,8,z+8,1.6,2)
  for(let side of [-1,1]){
   g.halo([x-dir*26,y+4*side,z+3.5],ice,3.7)
   g.pen([[x-dir*26,y+4*side,z+3.5],[x-dir*51,y+4*side,z+3.5]],ice+'80',1.9)
  }
 }
 function skyline(g,age,p,t,s){
  night(g,t,s)
  for(let i=-5;i<=5;i++){
   tower(g,i*38,-52-8*cos(i),29,32,41+32*(sin(i*3.6)+1),i%2?pink:violet)
   tower(g,i*34,2,27,29,17+19*(cos(i*2.12)+1),i%2?violet:ice)
  }
  metal(g,-151,49,105,58,-2,11,8)
  metal(g,-154,31,98,19,12,7,6)
  metal(g,-156,32,67,15,19,7,3)
  for(let i=0;i<6;i++)neon(g,[[-193+i*13,53,11],[-184+i*13,62,11]],sun,1)
  g.disc(139,48,46,-4,16,'#67bbe0','#3677a1',34,8)
  globe(g,139,48,40,17,t,s)
  const path=seq(38,i=>{const f=i/37;return [-142+238*f,58-24*sin(f*3.14),24+47*sin(f*3.14)+8*f]})
  const u=g.ease(.1+.87*p)
  g.pen(path,ice+'8d',1.4)
  route(g,path,p*.72)
  shuttle(g,-142+238*u,58-24*sin(u*3.14),24+47*sin(u*3.14)+8*u)
  g.tag([-177,46,14],'里克纪念空港','Riker Memorial',0)
  g.tag([139,48,20],'弧光广场','ArcCorp Plaza',1)
  present(g,-9+9*g.ease(p),17,field(0,0,420,148,-4,119),1.02,[ [[-153,45,27],'RIKER',sun,62],[[142,-22,88],'AREA 18',pink,64] ])
 }
 function plaza(g,age,p,t,s,shot){
  night(g,t,s,.78)
  plazaBase(g,t,s)
  shop(g,-104,-10,61,35,lime);shop(g,104,-10,61,35,pink)
  shop(g,0,-92,67,35,ice)
  for(const d of [-1,1])tower(g,d*106,-62,43,31,47,d===-1?lime:violet)
  // Show just the IO-North footprint in the overhead view so the plaza
  // stays legible. The next shot tilts out to reveal the full spire.
  const mapMode=shot===0,west=shot===1,south=shot===2
  const signs=[ [[-104,7,24],'TDD',lime,47],[[104,7,24],'+   EMPIRE',pink,54],[[0,-74,25],'CITYFLIGHT',ice,63] ]
  if(!south){
   shop(g,0,81,62,21,violet);signs.push([[0,88,29],'IO-NORTH',violet,57])
  }else{
   metal(g,0,86,66,47,-3,12,9)
   metal(g,0,86,49,31,9,91,6,.66)
   metal(g,0,86,28,24,100,33,5,.65)
   for(let i=-1;i<=1;i++){
    const x=i*9,z=140-10*Math.abs(i)
    neon(g,[[x*2,101,12],[x,97,101],[x,94,127],[x,94,z]],i?violet:milk,1.4)
    g.halo([x,94,z],violet,4.4)
   }
   signs.push([[0,105,67],'CENTERMASS',milk,64])
  }
  if(mapMode){
   route(g,[[0,-63,3],[0,-47,4],[20,-40,7],[33,-30,9]],p)
   g.tag([-104,11,3],'西侧  贸易发展部','West  /  TDD',1)
   g.tag([0,0,14],'广场雕塑','Plaza sculpture',2)
   g.tag([104,11,3],'东侧  医院','East  /  Hospital')
  }else if(west){
   route(g,[[-29,38,4],[-58,23,4],[-99,23,4],[-104,10,4]],p)
   g.tag([-104,10,3],'贸易发展部','Jobwell  /  TDD',1)
   g.tag([-18,12,17],'中央广场','Central plaza',2)
  }else{
   route(g,[[96,10,3],[63,26,3],[40,51,3],[0,61,3],[0,69,4]],p)
   g.tag([98,8,4],'帝国医疗','Empire Health',0)
   g.tag([0,85,13],'弧光塔','IO-North Tower',1)
  }
  if(mapMode)present(g,-3+3*g.ease(p),46+13*g.ease(p),field(0,0,306,225,-10,49),1.055,signs)
  else if(west)present(g,-21+13*g.ease(p),24+9*g.ease(p),field(-17,0,260,164,-8,68),1.02,signs.slice(0,2))
  else present(g,8+12*g.ease(p),21,field(0,0,288,171,-6,112),1.15,signs.filter(q=>q[1]!=='CITYFLIGHT'&&q[1]!=='TDD'))
  locator(g,mapMode?1:west?2:4)
 }

 function tdd(g,age,p,t,s){
  night(g,t,s,.49)
  metal(g,0,0,272,139,-9,9,12)
  metal(g,0,-52,257,22,0,81,6)
  for(let i=-5;i<=5;i++){
   let x=i*21-4;g.pen([[x,-43,0],[x,-43,81],[x,-34,89]],ice+'80',1.4)
   if(Math.abs(i)>3)metal(g,x,-44,9,19,2,77,1.5)
  }
  const booth=-19
  metal(g,booth,-34,83,18,0,28,5)
  metal(g,booth,-26,91,11,25,5,2)
  for(let i=-1;i<=1;i++){
   const x=booth+i*25
   pane(g,x,-24,7,22,16,'#08283f','c9')
   metal(g,x,-20,22,8,5,3,1)
   neon(g,[[x-10,-15,8],[x+10,-15,8]],lime,1.45)
  }
  for(let i=0;i<4;i++){
   const radius=17.9-1.42*i
   const mark=seq(45,j=>[booth+radius*cos(j*tau/44),-38,59+radius*sin(j*tau/44)])
   if(i===0)g.plate(mark,'#083b58ab',lime,1.6)
   else neon(g,mark,i===1?lime:ice,.96)
  }
  // Two tall exchange boards and a flight of stairs to the right.
  for(const side of [-1,1]){
   const x=booth+side*56
   metal(g,x,-35,24,13,0,70,2)
   pane(g,x,-27,4,21,63,'#061929','e9')
   pane(g,x,-26,60,18,5,lime,'96')
   for(let j=0;j<12;j++){
    const z=8+j*4.2,w=2+Math.abs(sin(j+side))*7
    neon(g,[[x-8,-26,z],[x-8+w,-26,z]],milk,.83)
    neon(g,[[x+4,-26,z],[x+8,-26,z]],j%4?lime:pink,1.15)
   }
  }
  stairs(g,93,33,0,40,-60,25,12,lime)
  metal(g,93,-42,51,29,20,5,3)
  for(let x of [-97,-73,-49,8,32,56])kiosk(g,x,27,lime)
  for(let x of [-116,116])rail(g,x,42,x,-25,0,6,lime)
  const q=g.ease(p)
  route(g,[[0,59,1],[-28,48,1],[-49,36,1],[-49,30,9]],p)
  g.tag([-49,28,13],'交易终端','Trade terminal',1)
  g.tag([booth,-23,14],'客服窗口','Service desk')
  g.tag([93,6,12],'右侧楼梯','Stairs',2)
  present(g,-13+20*q,22-6*q,field(-2,0,265,139,-6,89),1.03+.11*q,[ [[booth,-37,59],'TDD',lime,24,11],[[booth,-21,31],'JOBWELL',ice,66,8] ])
 }
 function zoneOne(g,age,p,t,s){
  night(g,t,s)
  metal(g,0,0,319,143,-9,8,15)
  metal(g,0,65,62,41,-6,5,2)
  for(const side of [-1,1]){
   for(let j=0;j<3;j++)tower(g,side*(70+j*31),-53,28,22,43+33*(1+sin(j*1.6+side))*.56,side===-1?pink:ice)
   for(let i=0;i<4;i++)neon(g,[[side*(20+i*2),76,0],[side*(50+i*2),47,0],[side*(134+i*2),47,0]],side<0?pink:ice,.83)
  }
  const h=96
  metal(g,0,-27,65,69,-2,h,8,.89)
  metal(g,0,-28,59,64,h-2,5,4)
  for(let i=-1;i<=1;i++)metal(g,i*19,-23,13,33,99,3.8,3)
  for(let i=0;i<6;i++){
   metal(g,0,5,56,7,26+i*11,2,1)
   for(let j=-2;j<=2;j++)pane(g,j*10,7,28+i*11,6,4,(i+j)%3?ice:sun,'6d')
  }
  shop(g,0,5,63,27,violet)
  shop(g,-98,0,81,36,pink);shop(g,98,0,81,36,ice)
  // Scaffold alley, lit canopy ribs and vending machines by the hab exit.
  for(let d of [-1,1]){
   for(let i=0;i<4;i++){
    const x=d*(40+i*21)
    neon(g,[[x,27,0],[x,27,20],[x,18,27]],d<0?pink:ice,1.1)
    g.pen([[x,27,20],[x+19*d,27,20],[x,27,0]],'#b8f2ff90',1.2)
   }
   metal(g,d*35,22,8,8,0,17,.65)
   pane(g,d*35,26.1,4,6,11,d>0?sun:ice,'bd')
  }
  route(g,[[0,25,2],[-15,37,2],[-85,37,2],[-98,21,2]],p*1.65)
  if(p>.39)route(g,[[-83,37,2],[81,37,2],[98,23,2]],(p-.39)*1.65)
  g.tag([-98,18,5],'枪械与护甲','Cubby Blast',1)
  g.tag([0,19,5],'阿迪拉公寓','Adira Falls',2)
  g.tag([98,18,5],'服装店','Casaba Outlet',1)
  present(g,12-24*g.ease(p),17+4*sin(Math.PI*p),field(0,0,322,120,-9,103),1.05,[
   [[0,12,60],'ADIRA',violet,51], [[-98,19,26],'CUBBY BLAST',pink,73],[[98,19,26],'CASABA',ice,68]
  ])
  locator(g,5)
 }
 function zoneTwo(g,age,p,t,s){
  night(g,t,s)
  for(const side of [-1,1]){
   metal(g,side*112,0,122,142,-52,51,13)
   for(let i=-2;i<=2;i++){
    const y=i*27
    metal(g,side*55,y,20,14,-55,55,2)
    neon(g,[[side*44,y,-50],[side*44,y,-4]],i%2?ice:violet,1.3)
   }
   rail(g,side*50,-18,side*50,26,0)
   tower(g,side*156,-48,23,27,83,side<0?sun:ice)
  }
  for(let y of [-40,40]){
   metal(g,0,y,138,23,-5,6,1)
   for(let d of [-1,1]){
    const v=y+d*11
    rail(g,-61,v,61,v,1,5,ice)
    for(let x=-60;x<60;x+=12)g.pen([[x,v,-6],[x+6,v,.4],[x+12,v,-6]],'#a8e6ffb5',1)
   }
  }
  shop(g,-111,-15,90,35,sun);shop(g,111,-15,90,41,ice)
  for(let i=0;i<3;i++)metal(g,-151+i*10,23,9,9,0,i===0?16:8,.6)
  for(let i=0;i<4;i++)neon(g,[[80+i*17,48,1],[92+i*17,48,1]],ice,1.5)
  // A passing shuttle is below the walkways and aligned with the canyon.
  const y=-78+142*g.ease(.06+.87*p)
  metal(g,0,y,16,46,-32,8,5,.88)
  for(let i=-2;i<=2;i++)pane(g,i*2.7,y+23,-29,2,3,ice,'ce')
  for(let d of [-1,1])neon(g,[[d*6,y+14,-24],[d*6,y-22,-24],[d*6,y-35,-29]],ice,1.22)
  route(g,[[-111,9,3],[-90,40,3],[0,40,3],[90,40,3],[111,8,3]],p)
  g.tag([-111,4,5],'船用配件','Dumper’s Depot',2)
  g.tag([14,40,2],'跨谷步桥','Footbridge')
  g.tag([111,4,5],'天文舰队船行','Astro Armada',1)
  present(g,-18+31*g.ease(p),25+13*sin(Math.PI*p),field(0,0,352,149,-54,95),1.02,[
    [[-111,4,25],'DUMPER’S DEPOT',sun,84],[[111,4,29],'ASTRO ARMADA',ice,85]
  ])
  locator(g,6)
 }
 function dealer(g,age,p,t,s){
  night(g,t,s,.44)
  metal(g,0,0,309,153,-7,7,14)
  metal(g,0,-65,297,17,0,72,8)
  metal(g,-19,-41,244,43,28,6,3)
  rail(g,-135,-19,96,-19,34,9)
  for(let i=-4;i<=4;i++){
   let x=-15+28*i
   metal(g,x,-49,5,17,0,76,1)
   neon(g,[[x,-39,39],[x,-39,66],[x,-50,74]],ice,1.3)
  }
  for(let d of [-1,1])metal(g,d*144,0,11,121,0,50,2)
  stairs(g,113,-40,34,34,84,-34,15,milk)
  rail(g,94,-47,94,-19,34,9)
  // Crimson purchase aisle, four distinct consoles; the white lower plinth
  // carries an original abstract display ship, not a stock or price promise.
  const rug=[[-126,-11,.5],[-30,-11,.5],[-30,67,.5],[-120,67,.5],[-126,61,.5]]
  g.plate(rug,'#f3365158','#ff91aaeb',1.8)
  for(let x of [-113,-91,-69,-47])kiosk(g,x,11,pink)
  for(let x of [-120,-36])neon(g,[[x,-6,1],[x,61,1]],pink,1.4)
  g.disc(38,21,51,0,4,milk,'#b6e7ff',40,32)
  g.plate(g.ring(38,21,48,37,32).map(p=>[...p,4.2]),'#edfaff6b',milk,1.35)
  for(let [r,v] of [[50,4.2],[46,4.4],[38,4.4]])g.ellipse(38,21,v,r,r*.76,milk,1.6)
  const rot=-.42+(s?.20:.51*g.ease(p))
  const project=(x,y,z)=>[38+x*cos(rot)-y*sin(rot),21+x*sin(rot)+y*cos(rot),18+z]
  const plate=(pts,shade,line)=>g.plate(pts.map(v=>project(...v)),shade,line,1.25)
  for(let d of [-1,1]){
   plate([[-40,0,0],[-8,7*d,5],[25,8*d,7],[38,5*d,0],[7,0,-3]],'#479de598',milk)
   plate([[-17,d*5,1],[13,d*31,3],[25,d*32,5],[18,d*5,2]],'#70baf3ab',milk)
   plate([[10,d*8,1],[22,d*17,14],[27,d*18,13],[27,d*8,0]],'#5382b6d9',ice)
   plate([[2,d*7,-3],[12,d*12,6],[27,d*13,6],[30,d*9,-4]],'#056293ce',milk)
   neon(g,[project(24,10*d,0),project(31,10*d,0)],ice,3.8)
   g.halo(project(29,d*10,1),ice,2.8)
   plate([[-24,0,2],[-9,0,9],[0,d*4,7],[-8,d*6,4]],'#193957d0',lime)
  }
  route(g,[[71,-42,36],[113,-40,36],[113,45,2],[79,55,2],[1,58,2],[-45,34,2],[-47,19,5]],p)
  g.tag([-90,12,10],'四台购船终端','Purchase kiosks',1)
  g.tag([36,42,4.5],'下层展台','Display floor',0)
  g.tag([114,12,14],'右侧楼梯','Stairs down',2)
  present(g,12-23*g.ease(p),20+11*g.ease(p),field(0,0,309,157,-9,71),1.04+.04*g.ease(p),[
   [[-21,-45,58],'ASTRO ARMADA',milk,114,15]
  ])
  locator(g,7)
 }

 function breakTime(g,age,p,t,s){
  night(g,t,s)
  metal(g,0,0,295,141,-10,9,15)
  tower(g,125,-46,35,27,82,pink)
  tower(g,-133,-48,27,27,71,ice)
  // Two wayfinding vignettes, with no implied placement of a specific vendor.
  for(let j=0;j<2;j++){
   const x=-107+j*59,y=24-j*27
   metal(g,x,y,52,26,0,13,3)
   for(let d of [-1,1])metal(g,x+d*21,y,2,2,12,22,.4)
   metal(g,x,y,56,35,33,4,4)
   for(let i=-3;i<=3;i++){
    let u=x+i*7
    g.plate([[u-3,y-12,37],[u+3,y-12,37],[u+3,y+18,33],[u-3,y+18,33]],i%2?sun+'9a':milk+'42',sun+'ab',.53)
    if(i%2)g.disc(u,y+7,2.6,13,3,ice,'#236383',2.6,8)
   }
   neon(g,[[x-24,y+14,12],[x+24,y+14,12]],sun,2.2)
   for(let i=0;i<3;i++){
    let v=x+(i-1)*9
    g.pen(seq(12,j=>[v+sin(j*.7+(s?0:t*1.45)+i)*1.4,y+5,16+j*1.42]),'#bcf9ff82',.92)
   }
  }
  metal(g,68,-28,105,25,0,66,7)
  for(let j=0;j<3;j++){
   const z=8+j*12
   metal(g,68,-11,87,7,z,1,1)
   for(let i=0;i<11;i++){
    let x=31+7.4*i
    g.disc(x,-11,1.85,z+1,4+2*cos(i+j),i%2?pink:lime,'#347391',1.85,6)
    g.disc(x,-11,.7,z+5+2*cos(i+j),1.6,ice,'#3598b4',.7,6)
   }
  }
  g.disc(68,16,51,0,12,'#50619d','#162c54',20,20)
  g.ellipse(68,16,12.5,50,20,pink,1.75)
  for(let i=0;i<6;i++){
   const a=.23+i*.53,x=68+cos(a)*58,y=16+sin(a)*29
   g.disc(x,y,1.4,0,8,milk,'#344366',1.5,8)
   g.disc(x,y,5,8,2,pink,'#4890ae',5,12)
  }
  for(let d of [-1,1])neon(g,[[68+d*54,4,0],[68+d*54,4,62],[68+d*43,4,70],[68+d*4,4,70]],pink,1.8)
  g.tag([-78,27,12],'路边小吃','Food stalls',0)
  g.tag([63,34,12],'三区酒吧','G-Loc Bar',1)
  present(g,18-25*g.ease(p),23,field(0,0,303,151,-10,77),1.05,[
   [[-107,43,28],'FOOD',sun,43,10],[[68,-5,54],'G-LOC',pink,68,16]
  ])
  locator(g,8)
 }
 function cityflight(g,age,p,t,s){
  night(g,t,s)
  // Unfold the right-hand corridor. The boarding gate stays on the traveller’s left.
  metal(g,-89,42,110,75,13,6,6)
  metal(g,-40,-46,194,54,-10,8,5)
  metal(g,83,-21,76,103,-10,8,7)
  metal(g,142,0,58,134,-9,7,4)
  metal(g,-134,28,15,79,19,60,2)
  stairs(g,-96,12,19,36,-42,-21,11,ice)
  for(let i=-1;i<=1;i++){
   const y=25+i*11
   neon(g,[[-66,y,19],[-66,y,67],[-34,y,67],[-34,y,19]],pink,1.3)
  }
  for(let i=0;i<21;i++){
   const x=-62+(i%7)*4,y=15+Math.floor(i/7)*9,z=60-((i*17+(s?1:t*12))%34)
   neon(g,[[x,y,z],[x,y,z-3]],i%2?pink:ice,.98)
  }
  for(let x of [-117,-75])metal(g,x,8,3,6,19,38,.7)
  metal(g,-96,7,50,12,56,3,1)
  for(let y of [-73,-21])rail(g,-40,y,44,y,-2,6,ice)
  metal(g,72,-61,6,6,-2,26,.6)
  for(let i=0;i<4;i++){
   metal(g,99+i*17,-39,5,12,-2,30,1)
   pane(g,99+i*17,-31,0,3,23,ice)
  }
  for(let y of [-5,18])metal(g,110,y,4,4,-2,23,.4)
  neon(g,[[110,-5,-2],[110,-5,21],[110,18,21],[110,18,-2]],sun,2.25)
  for(let i=0;i<3;i++)metal(g,67+i*9,3,6,22,0,4,1)
  route(g,[[-51,63,21],[-51,29,21],[-96,17,21],[-96,-31,1],[-88,-46,1],[81,-46,1],[87,-40,1],[87,6,1],[110,6,1]],p*.97)
  g.tag([-96,0,17],'下楼','Downstairs',2)
  g.tag([12,-46,2],'右岔  空港方向','Right  /  Spaceport',1)
  g.tag([110,6,5],'左手边上车','Gate on the left',1)
  present(g,8-13*g.ease(p),35+9*g.ease(p),field(0,0,345,164,-11,57),1.11,[
   [[-47,41,52],'FIZZ',pink,33,12],[[-96,11,52],'CITYFLIGHT',ice,51,9],[[25,-44,26],'SPACEPORT   →',sun,74,11]
  ])
  locator(g,9)
 }
 function riker(g,age,p,t,s){
  night(g,t,s,.49)
  metal(g,0,0,337,128,-10,9,13)
  for(let j=0;j<8;j++){
   const x=-142+j*40
   metal(g,x,-50,7,11,0,53,1)
   g.pen([[x,22,0],[x,17,34],[x,0,51],[x,-50,53]],'#cdfaff8b',1)
   neon(g,[[x,-44,47],[x,-15,47]],ice,1.35)
   if(j<7)pane(g,x+20,-45,8,37,38,ice,'19')
  }
  for(let i=0;i<3;i++)metal(g,-135+i*11,-21,8,35,0,7,1)
  for(let j=0;j<3;j++){
   let x=-95+j*19
   metal(g,x,-5,4,17,0,30,.8);neon(g,[[x,-1,0],[x,-1,28]],pink,1.4)
  }
  metal(g,-76,-6,52,22,29,5,2)
  for(let j=-2;j<=2;j++)kiosk(g,17+j*13,-8,sun)
  metal(g,113,-15,81,39,0,45,4)
  for(let i=0;i<3;i++){
   const x=91+i*22
   pane(g,x,5,1,18,27,'#0c3151','f9')
   neon(g,[[x-9,6,0],[x-9,6,28],[x+9,6,28],[x+9,6,0]],ice,1.4)
   g.pen([[x,6,1],[x,6,27]],milk,1.1)
   neon(g,[[x-3,6,23],[x,6,26],[x+3,6,23]],ice,1.26)
  }
  route(g,[[-118,45,1],[-86,27,1],[-86,-20,1],[-70,-30,1],[-40,-30,1],[-25,-23,1],[-25,12,1],[18,12,1],[63,23,1],[113,23,1],[113,9,1]],p)
  g.tag([-86,-3,3],'海关','Customs')
  g.tag([17,-6,10],'取船终端','ASOP',1)
  g.tag([113,5,9],'机库电梯','Hangar lifts',2)
  present(g,19-32*g.ease(p),27,field(0,0,352,130,-10,53),1.03,[
   [[-76,6,29],'CUSTOMS',pink,49,9],[[17,-18,30],'ASOP',sun,49,11],[[113,5,36],'HANGARS',ice,73,12]
  ])
 }

 return cityProgramme('#93edff','#6774db',true,[
  [['里克纪念空港','Riker Memorial'],['市内穿梭车','CityFlight'],[
   [3.6,'出了空港 跟着 CityFlight 的牌子走','At Riker Memorial, follow the CityFlight signs.'],
   [3.45,'坐往十八区那班车 下车就是弧光广场','Take the Area Eighteen shuttle to ArcCorp Plaza.']
  ],skyline],
  [['弧光广场','ArcCorp Plaza'],['上北下南','North up'],[
   [3.3,'抬头看 广场中间悬着个发光的球','See that glowing sphere above the plaza?'],
   [3.75,'记住它 北边是车站 西边能卖货','Transit’s north of it. The trade office is west.']
  ],(g,a,p,t,s)=>plaza(g,a,p,t,s,0)],
  [['贸易发展部','Trade office'],['广场西侧','West plaza'],[
   [3.4,'想卖货 绕过球下面的八角围栏','Selling cargo? Walk around the octagonal railing.'],
   [3.35,'找楼上的 TDD 招牌 从下面进去','Look for the TDD sign above the entrance.']
  ],(g,a,p,t,s)=>plaza(g,a,p,t,s,1)],
  [['货物交易','Selling cargo'],['贸易大厅','Jobwell'],[
   [3.45,'大圆标下边是客服 交易用旁边的终端','The round emblem marks the desk. Use a kiosk.'],
   [3.75,'在终端选货源 先看报价和收购量','Select your cargo source, then check price and demand.']
  ],tdd],
  [['弧光塔','IO-North Tower'],['广场南侧','South plaza'],[
   [3.3,'回到广场 东边是帝国医疗','Back on the plaza, Empire Health is east.'],
   [3.85,'想给船换炮 进南边的弧光塔找 CenterMass','For ship guns, try CenterMass in the southern tower.']
  ],(g,a,p,t,s)=>plaza(g,a,p,t,s,2)],
  [['阿迪拉公寓','Adira Falls'],['东南  一区','Southeast  /  Zone 1'],[
   [3.35,'往东南走 一区就是阿迪拉公寓那边','Head southeast to Adira Falls in Zone One.'],
   [3.95,'买枪和护甲找 Cubby Blast 衣服去 Casaba','Cubby Blast sells guns and armor. Casaba sells clothes.']
  ],zoneOne],
  [['跨谷步桥','The footbridges'],['东侧  二区','East  /  Zone 2'],[
   [3.6,'绕到公寓背后 看到横跨深谷的桥就到了二区','The bridges behind Adira Falls mark Zone Two.'],
   [3.85,'买配件去 Dumper 买船找 Astro Armada','Try Dumper’s Depot for parts, Astro Armada for ships.']
  ],zoneTwo],
  [['天文舰队船行','Astro Armada'],['购船','Ship sales'],[
   [3.7,'进门往右下楼 白色展台上能看样船','Take the right stairs down to the white display.'],
   [3.9,'想看全店的船 去左边红毯上的四台终端','Four kiosks on the red carpet list every ship.']
  ],dealer],
  [['街边小吃','Street food'],['东北  三区','Northeast  /  Zone 3'],[
   [3.3,'饿了就到路边摊买点吃的','Hungry? Grab a bite from a street stall.'],
   [3.65,'想和队友喝一杯 去东北边三区的酒吧','Northeast in Zone Three, meet your crew at G-Loc.']
  ],breakTime],
  [['返回空港','Back to Riker'],['广场北侧','North plaza'],[
   [3.85,'回到广场 找 FIZZ 光幕 左转进站下楼','At the Fizz hologram, turn left and head downstairs.'],
   [3.9,'走右边去空港的岔路 上车门在左边','Take the right fork for the spaceport. Board on the left.']
  ],cityflight],
  [['取船回机库','Retrieving your ship'],['里克纪念空港','Riker Memorial'],[
   [3.85,'过候车区右转 穿过海关 找取船终端','Turn right past the waiting area. ASOP’s through customs.'],
   [3.95,'记下分到的机库号 去右手边坐电梯','Check your hangar number. Take the lifts on your right.']
  ],riker]
 ])
}
function orisonFilm(){
 const ice='#e7f8f1',mint='#97efce',shade='#2c6567',glass='#347b7b',marble='#a3c9c0',pink='#ffb7c6',sky='#97d9fa',blue='#1495bf',green='#a3ef91',rust='#ef9165'
 // Dunlow has both a low octagonal hangar belt and higher garden arms.
 function port(g){
  const {block,shape,ring,disc,rect,pen,ellipse,halo,girder,deep}=g
  shape(ring(0,0,82,82,8,Math.PI/8),-37,12,glass,deep,'#a2dac990',1.22)
  shape(ring(0,0,101,101,8,Math.PI/8),-25,20,marble,shade)
  shape(ring(0,0,103,103,8,Math.PI/8),-5,3,ice,glass)
  disc(0,0,55,-2,22,marble,shade,55,8)
  for(let i=0;i<8;i++){
   let m=i*Math.PI/4,u=Math.cos(m),v=Math.sin(m),a=[u*94+v*21,v*94-u*21],b=[u*94-v*21,v*94+u*21]
   girder(a,b,5,-23,16,ice,deep)
   girder([u*97+v*18,v*97-u*18],[u*97-v*18,v*97+u*18],2,-21,12,ice,marble)
   halo([u*97,v*97,-6],mint,4)
  }
  for(let i=0;i<4;i++){
   const step=([x,y])=>[[x,y],[-y,x],[-x,-y],[y,-x]][i]
   const arm=[[22,-45],[145,-45],[168,-35],[176,-12],[176,28],[151,47],[22,47]]
   shape(arm.map(step),13,22,marble,shade,'#aee8e4b0',1.05)
   shape(arm.map(step),35,4,ice,glass)
   shape(rect(105,1,122,70,12).map(step),39,2,'#79be93','#255948')
   for(let q of [-1,1]){
    let m=41*q
    girder(step([80,m]),step([139,m]),13,16,17,ice,deep)
    girder(step([85,49*q]),step([134,49*q]),3,18,12,marble,shade)
    pen([step([52,q*12]),step([137,q*12]),step([157,q*22])],ice,1,42)
    for(let j=0;j<7;j++){const [x,y]=step([65+j*13,26*q]);disc(x,y,1.5,41,7,green,shade,1.6,5)}
   }
   let [x,y]=step([146,0]);disc(x,y,13,41,5,ice,glass,13,12)
   const f=step([65,23]);block(f[0],f[1],5,6,-66,78,shade,deep)
   girder(step([170,10]),step([244,10]),15,33,5,marble,glass)
   girder(step([244,10]),step([275,-21]),15,33,5,ice,glass)
  }
  shape(ring(0,0,78,69,8,Math.PI/8),41,10,ice,shade)
  shape(ring(0,0,75,67,8,Math.PI/8),51,13,glass,deep,'#b4eff68c',.94)
  shape(ring(0,0,73,65,8,Math.PI/8),64,5,ice,glass)
  block(0,0,103,36,69,7,ice,shade,15)
  block(6,-4,81,17,76,2,marble,deep,5)
  disc(34,-28,9,68,18,ice,shade)
  ellipse(0,0,72,62,49,mint,2)
 }
 function skyway(g,k,leg){
  const {block,disc,girder,pen,tag,road,ease,view,shape,rect,halo,deep}=g
  const aa=[805,219],cc=[211,356],pp=[297,64]
  for(let r of [[785,215,109,26],[805,219,27,121]])block(...r,2,6,ice,shade,9)
  disc(...aa,30,-17,13,marble,shade,30,8);disc(...aa,29,9,11,ice,glass,29,8)
  for(let i=0;i<5;i++)block(146+i*33,351-i*4,28,16,0,7,mint,shade,4)
  girder([125,388],[270,318],25,10,5,ice,shade)
  girder([118,349],[249,293],22,0,9,marble,shade)
  for(let j=0;j<3;j++)block(146+j*43,348-j*18,10,13,10,19+j*8,ice,shade,4)
  girder([200,109],[366,-57],54,0,15,marble,shade)
  girder([200,109],[366,-57],39,15,4,glass,deep)
  for(let i=0;i<8;i++)girder([208+18*i,70-18*i],[239+18*i,101-18*i],5,19,5,ice,shade)
  const legs=[[[805,219],[864,278],[864,376],[734,506],[236,506],[163,433],[163,404],[211,356]],[[211,356],[285,282],[285,85],[297,64]],[[297,64],[378,-17],[499,-17],[735,219],[805,219]]]
  for(let i=0;i<legs.length;i++){
   const r=legs[i].map(([x,y])=>[x,y,25])
   if(leg===i)road(r,green,ease(k*1.34),4)
   else pen(r,'#72be8eab',2)
  }
  for(const [i,[x,y]] of [aa,cc,pp].entries()){disc(x,y,11,20,4,i===leg?ice:green,shade);halo([x,y,25],green,8)}
  tag([...cc,25],'云景中心','Cloudview Center',leg===0?1:2);tag([...pp,25],'普罗维登斯工业平台','Providence Platform',leg===1?1:0);tag([...aa,25],'奥古斯特顿洛空港','August Dunlow',leg===2?1:0)
  view(-5+7*k,54+7*k,null,{zoom:.94})
 }
 function cloud(g,k,where){
  const {shape,rect,disc,block,ring,pen,ellipse,girder,halo,road,tag,ease,view,acc,deep}=g
  const greens='#499579'
  const platform=(vs,bed=greens)=>{
   shape(vs,-54,29,marble,deep,'#427785bd',1.012)
   shape(vs,-25,15,ice,shade,'#cbeee1bf',1.018)
   shape(vs,-10,10,bed,glass,'#bcefd7ea')
  }
  const line=(ps,w)=>{for(let j=1;j<ps.length;j++)girder(ps[j-1],ps[j],w,0,3,marble,glass,'#abcfcfb5')}
  const garden=(x,y,r)=>g.nodes([x,y,3],r*.85,x+191*y,where?90:39)
  function tower(x,y,w,d,z,h,type=0){
   const floor=(U,V,F,L,Z,M,col=marble,m=3)=>block(x+U,y+V,F,L,z+Z,M,col,shade,m,'#adefffac')
   const path=(vs,col=ice,n=1)=>pen(vs.map(([u,v,l])=>[x+u,y+v,z+l]),col,n)
   const front=d/2,side=w/2
   const curb=rect(x,y,w*1.38,d*1.23,Math.min(w,d)*.27)
   shape(curb,z,7,ice,shade)
   for(let i=0;i<3;i++)floor(0,0,w*(1.25-i*.08),d*(1.1-i*.038),7+i*4,4,i===0?marble:ice,9)
   floor(0,0,w,d,19,h-24,'#448a92',Math.min(w,d)*.15)
   for(let s of [-1,1]){
    floor(s*w*.399,0,w*.108,d*1.02,16,h-16,ice,2)
    floor(s*w*.297,front,w*.089,7,15,h-27,marble,2)
    path([[w*s*.38,front+1,5],[w*s*.39,front+2,h-3]],ice,2.3)
    path([[w*s*.255,front+2,20],[w*s*.255,front+2,h-13]],mint,.9)
   }
   if(type===0){
    // Long overhanging roof blades, with a slot between the two glass walls.
    floor(0,0,w*1.04,d*.96,h-7,10,marble,8)
    floor(w*.16,0,w*1.33,d*.79,h+3,6,ice,5)
    floor(w*.42,0,w*.96,d*.58,h+9,6,mint,3)
    floor(w*.70,0,w*.67,d*.46,h+15,3,ice,2)
    path([[w*.12,front*.56,h+18],[w*.99,front*.56,h+18]],ice,2.7)
    for(let j=0;j<5;j++)path([[w*(-.2+j*.10),front+3,22],[w*(-.2+j*.10),front+3,h-17]],mint,.88)
   }else if(type===1){
    floor(0,0,w*.86,d*.84,h-12,9,ice,5)
    for(let s of [-1,1])path([[s*side*.71,front+4,h-13],[s*side*.47,front+4,h+6],[0,front+4,h+6]],ice,2.5)
    floor(0,0,w*.47,d*.8,h+4,4,marble,3)
    for(let j=0;j<5;j++)path([[w*(-.17+j*.085),front+2,h*.33],[w*(-.17+j*.085),front+2,h*.92]],ice,.7)
   }else{
    floor(0,0,w*1.13,d*1.06,h-8,8,ice,6)
    floor(-w*.09,0,w*.76,d*.97,h,9,glass,3)
    floor(-w*.18,0,w*.55,d*.81,h+9,5,marble,3)
   }
  }
  function greenCircle(x,y){
   const q=(u,v,w,d,z,h,cl=ice,cut=2)=>block(x+u,y+v,w,d,z,h,cl,shade,cut)
   const line=(vs,cl=ice,w=1)=>pen(vs.map(([u,v,h])=>[x+u,y+v,h]),cl,w)
   q(0,0,118,102,2,12,marble,18)
   q(0,0,96,91,14,7,ice,14)
   q(0,0,80,69,21,179,glass,11)
   for(let j=0;j<12;j++)q(1,0,83,74,26+j*7.4,1.85,marble,9)
   q(0,0,86,78,117,4,mint,9)
   q(0,0,82,76,121,81,marble,10)
   q(-24,0,25,75,198,30,ice,5)
   q(-15,0,16,59,218,128,glass,3)
   q(14,0,38,54,123,220,glass,4)
   q(17,0,29,53,342,42,marble,3)
   q(20,0,16,48,381,14,marble,4)
   q(22,0,13,49,395,1.5,ice,2)
   q(30,1,2,42,225,153,mint,0)
   for(let s of [-1,1]){
    q(s*34,0,9,77,8,190,ice,2)
    line([[s*43,54,6],[s*29,39,22],[s*29,39,105],[s*36,40,116],[s*36,40,197]],ice,2.65)
   }
   for(let j=0;j<12;j++)line([[-25,38,31+j*7.45],[26,38,31+j*7.45]],ice,1.45)
   line([[-40,28,200],[-20,29,221],[-11,30,229],[-11,30,335]],ice,2.1)
   line([[1,31,117],[24,31,143],[24,31,349],[26,21,385]],ice,2.3)
   for(let z of [232,235,313,320])line([[-5,30,z],[31,30,z]],mint,1.65)
   line([[16,28,342],[16,28,383],[26,28,393]],ice)
   line([[22,0,396],[22,0,404]],ice,1.1)
   for(let j=0;j<11;j++)line([[10,30,247+j*5],[15,30,247+j*5]],ice,1.2)
  }
  function stabilizer(x,y,w,drop){
   const core=(r,z,h,taper=1,col=marble)=>disc(x,y,w*r,z,h,col,shade,w*r*.92,12,'#9beffff0',taper)
   core(.8,-71,27,1.24,ice);core(.65,-84,14,1.14);core(.45,-102,18,1.38,glass)
   core(.28,-drop,drop-102,1.41,marble)
   for(let i=0;i<6;i++){
    let a=i*Math.PI/3,xr=x+Math.cos(a)*w*.48,yr=y+Math.sin(a)*w*.48
    let h=(drop-85)*(.59+.21*(i%3))
    block(xr,yr,4,5,-88-h,h,ice,shade,1)
    pen([[xr,yr,-91-h*1.45],[xr,yr,-86]],mint,1)
   }
   for(let z of [-78,-88,-107])ellipse(x,y,z,.58*w,.58*w,mint,1.1)
   halo([x,y,-drop],sky,7)
  }
  const dock=(x,y,rx,ry,z,h,top=ice,side=shade)=>{
   block(x,y,rx,ry,z,h,top,side,Math.min(rx,ry)*.26)
   block(x,y,rx*.90,ry*.89,z+h,4,glass,deep,Math.min(rx,ry)*.22)
  }
  platform([[80,199],[106,184],[178,184],[206,170],[354,170],[382,157],[931,157],[958,184],[958,259],[928,284],[881,291],[855,319],[745,319],[717,351],[655,351],[627,355],[550,355],[496,325],[431,324],[398,287],[367,280],[191,274],[167,260],[107,260],[80,237]])
  platform([[550,414],[583,385],[761,385],[796,417],[1010,417],[1039,427],[1221,427],[1260,438],[1260,498],[1173,513],[1052,513],[1033,536],[791,536],[758,513],[726,514],[711,588],[690,628],[663,628],[643,587],[641,645],[618,675],[618,717],[573,717],[573,676],[555,644]])
  platform([[272,325],[307,305],[411,305],[440,291],[496,297],[506,326],[477,354],[369,354],[330,339],[298,337]],'#76ae98')
  platform([[390,402],[409,382],[499,382],[542,407],[497,437],[415,431],[390,420]],marble)
  platform([[741,317],[776,319],[826,364],[938,366],[945,379],[916,388],[881,413],[803,412],[781,389]],shade)
  for(let x of [449,478])girder([x,334],[x,392],12,-6,8,ice,shade)
  girder([525,408],[591,408],13,-5,7,ice,shade)
  girder([497,324],[554,324],13,-4,6,ice,shade)
  stabilizer(606,254,82,196);stabilizer(689,466,68,182);stabilizer(453,307,35,133)
  for(let [x,y] of [[135,222],[892,226],[1061,480],[596,617]]){
   disc(x,y,23,-81,31,glass,deep,22,10,'#bce3e5aa',1.33)
   pen([[x,y,-122],[x,y,-79]],mint,1.55)
   halo([x,y,-85],sky,4)
  }
  for(let [x,y,X,Y] of [[101,215,0,215],[1231,465,1330,465],[595,695,595,780],[1000,507,1117,624]]){
   girder([x,y],[X,Y],10,-6,7,ice,shade)
   pen([[x,y,3],[X,Y,3]],ice,1)
  }
  line([[112,222],[285,222],[331,196],[546,196],[601,244],[771,244],[802,224],[898,224]],18)
  line([[610,259],[605,308],[542,311],[505,283],[453,312],[363,326]],16)
  line([[567,406],[594,406],[595,635]],18)
  line([[596,468],[837,468],[895,451],[1169,451],[1190,481]],17)
  for(const [x,y] of [[99,225],[128,222],[210,217],[1217,472],[600,661],[590,612]])dock(x,y,41,42,1,6)
  tower(884,221,64,85,0,275)
  tower(997,479,89,75,0,247)
  greenCircle(614,251)
  // Stepped showroom tower and two long side stair rails
  dock(456,302,86,77,1,18)
  tower(454,290,52,50,23,120,1)
  for(let j=0;j<9;j++)block(389-j*6,323,6,28,0,19-j*1.9,marble,shade)
  for(let s of [-1,1])pen([[329,323+s*16,4],[392,323+s*16,24],[415,314+s*16,24]],ice,1.7)
  dock(463,405,106,48,0,14);dock(457,405,85,43,18,21)
  tower(436,405,46,32,43,60,2)
  dock(675,478,93,105,1,46)
  dock(683,562,77,83,0,39)
  disc(683,562,34,42,5,ice,marble,34,8)
  ellipse(683,562,48,26,26,'#26758b',1.7)
  pen([[667,562],[699,562]],'#efb591',3,49)
  pen([[683,546],[683,578]],'#efb591',3,49)
  dock(662,407,144,51,0,30,mint)
  dock(660,408,92,41,34,15,mint)
  for(let j=0;j<7;j++)pen([[628+j*9,423,12],[628+j*9,423,30]],mint,.85)
  dock(835,494,154,53,0,28)
  tower(818,493,96,40,32,102,2)
  dock(845,386,103,39,1,24,marble)
  for(let [x,y] of [[204,196],[235,247],[265,197],[304,206],[366,247],[419,201],[534,272],[676,196],[704,271],[779,255],[789,193],[816,266],[542,335],[524,337],[385,329],[589,450],[611,505],[579,556],[577,615],[757,445],[763,470],[842,442],[896,477],[1138,491],[1092,454],[1161,448]])garden(x,y,8+((x+y)%8))
  for(let i=0;i<8;i++)halo([295+i*31,339,9],mint,2)
  const cloudtag=()=>tag([637,251,396],'绿环公寓','Green Circle')
  if(where===0){
   cloudtag();tag([439,405,112],'层云商场','Stratus',2);tag([680,562,48],'奥里森综合医院','Orison General')
   tag([659,404,52],'贸易发展部','TDD',1)
   view(-26+36*k,19+33*k,null,{zoom:1.04})
  }else{
   const isShop=where===2
   const walk=[[581,325,7],[522,325,7],[476,337,8],[476,383,8],[498,406,8],[523,406,10],[562,406,10],[588,405,13],[632,407,35],[658,407,55]]
   road(isShop?walk.slice(0,5):walk,g.amber,ease(k*1.5),3)
   if(!isShop){
    tag([436,405,112],'层云商场','Stratus')
    tag([550,408,8],'连接桥','Footbridge',2)
    tag([660,407,54],'卖货终端','TDD',1)
    tag([681,563,53],'综合医院','Hospital')
   }else{
    tag([579,327,7],'绿环一侧','Green Circle side')
    tag([454,405,150],'旅行者酒吧','Voyager Bar',1)
    tag([510,406,13],'层云商场','Stratus',2)
   }
   view(isShop?(-35+26*k):(-2.5+3.2*k),isShop?31+12*k:88-6*k,null,{zoom:1.015})
  }
 }
 function works(g,k){
  const {block,disc,pen,halo,shape,view,tag,road,ease,girder,deep}=g
  for(let x=25;x<650;x+=53)for(let s of [1,-1]){
   block(x,94*s,9,9,-75,78,ice,shade,2)
   block(x+7,94*s,22,9,-75,6,marble,shade,2)
   block(x,81*s,18,37,-29,29,marble,shade,4)
   pen([[x-8,s*96,-14],[x-5,s*96,-52],[x+4,s*96,-52],[x+7,s*96,-14]],mint,.7)
  }
  block(330,0,682,186,-12,22,marble,shade,24)
  block(331,0,656,152,10,16,glass,deep,12)
  for(let i=0;i<17;i++)block(26+38*i,0,35,110,26,6,'#316074',deep,3,'#84baca60')
  for(let s of [-1,1]){
   for(let i=0;i<4;i++)block(100+154*i,s*80,142,35,10,12,ice,glass,4)
   block(746,56*s,200,28,-3,17,marble,shade,3)
   block(-64,56*s,134,23,-4,16,glass,shade,4)
   for(let i=0;i<9;i++)disc(705+i*14,s*57,6,14,9,ice,marble,10,7)
  }
  for(let x of [122,505]){
   for(let u of [0,56]){
    for(let s of [-1,1]){
     block(x+u,75*s,9,9,23,48,blue,shade)
     pen([[x+u,89*s,24],[x+u,55*s,73],[x+u,0,73]],blue,4)
     pen([[x+u,91*s,24],[x+u,54*s,73]],mint,1)
    }
    block(x+u,0,10,121,69,5,blue,deep)
   }
   for(let s of [-1,1])block(x+29,55*s,68,8,69,5,blue,shade)
   pen([[x,-48,74],[x+56,48,74],[x,-48,74],[x,48,74],[x+56,-48,74]],sky,1)
  }
  block(53,-48,28,39,34,115,ice,shade,6,'#afede5aa',.67,[-10,0])
  for(let x=32;x<54;x+=7)pen([[x,-48,149],[x,-48,163+x*.25]],ice,.8)
  for(let x=0;x<672;x+=35)halo([x,87,24],mint,2.9)
  tag([327,0,34],'工业平台','Providence Platform',2)
  view(25-20*k,36-20*k)
 }
 function tradingFloor(g,k){
  const {plate,view,tag,disc,ellipse,road,block,pen,halo,nodes,light,acc,amber,deep,ease}=g
  block(0,-5,416,251,-12,11,marble,shade,29)
  block(0,-11,364,222,-1,3,glass,shade,22)
  for(let j=-6;j<=6;j++)pen([[j*26,-110,3],[j*26,86,3]],mint,.61)
  for(let s of [1,-1]){
   // A cutaway removes the foreground side of the counters.
   block(s*136,-45,24,103,3,13,ice,glass,6)
   for(let i=0;i<4;i++)nodes([s*136,-88+i*22,16],7,201*s+i,45)
   for(let i=0;i<2;i++)block(s*(139+i*14),-45,1,113,0,17,marble,shade)
   block(s*78,-80,81,14,2,12,glass,shade,6)
   for(let j=0;j<2;j++)block(s*(59+j*51),-80,2,5,15,9,marble,shade)
   for(let j=0;j<2;j++){
    const x=s*(90+30*j),y=58+j*7
    block(x,y,17,17,3,17,marble,shade,4)
    block(x,y,21,6,20,17,ice,deep,1,'#bfefff',1,[0,-3])
    plate([[x-9,y+4,21],[x+9,y+4,21],[x+9,y+1,36],[x-9,y+1,36]],'#53c9f49d','#d3fcfe',.9)
    for(let v=0;v<3;v++)pen([[x-6,y+4.2-v,24+4*v],[x+(v===1?2:6),y+4.2-v,24+4*v]],ice,.93)
   }
   block(s*165,-54,5,112,3,110,marble,shade)
   for(let i=0;i<4;i++){
    const y=-91+i*29
    block(s*159,y,6,3,2,102,ice,shade)
    pen([[s*159,y,78],[s*128,y,122]],mint,2)
   }
   block(s*67,10,48,20,3,8,glass,shade,4)
  }
  block(0,-113,320,5,0,63,glass,shade)
  block(0,-113,324,7,54,9,mint,glass)
  for(let i=-4;i<=4;i++)pen([[i*36,-110,7],[i*36-13,-110,55]],ice,1.4)
  const board=(x,y,r,v,w)=>{
   const o=(d,z)=>[x+d*r,y+d*v,z]
   plate([o(-w,61),o(w,61),o(w,121),o(-w,121)],'#0b324cec','#abf3ff',1.67)
   for(let i=0;i<10;i++){
    pen([o(-w+4,65+i*5.65),o(w-6,65+i*5.65)],i%4===0?ice:glass,1)
    for(let j=0;j<5;j++){
     const u=-w+6+j*(2*w-10)/5
     pen([o(u,67+i*5.65),o(u+(1+((i*3+j*7)%5))*(2*w-10)/31,67+i*5.65)],j===0?mint:marble,1.2)
    }
   }
  }
  board(-113,-46,.85,-.53,59);board(113,-46,.85,.53,59)
  block(0,-67,104,35,2,16,ice,shade,14)
  block(0,-67,120,35,18,6,mint,shade,15)
  disc(0,0,30,3,1,glass,shade)
  ellipse(0,0,5,26,26,ice,1)
  for(let j=-6;j<=6;j++){
   const z=j*4.5,r=Math.sqrt(31*31-z*z)
   ellipse(0,-16,84+z,r,r,j%3?sky:ice,1)
  }
  for(let j=0;j<5;j++){
   const q=Math.PI*j/5+k*.92
   pen(Array.from({length:37},(_,v)=>{const m=v*Math.PI/18;return [31*Math.cos(m)*Math.cos(q),-16+31*Math.cos(m)*Math.sin(q),84+31*Math.sin(m)]}),marble,.71)
  }
  halo([0,-16,82],sky,17)
  road([[34,114,4],[34,83,4],[58,70,4],[91,69,4],[91,62,30]],amber,ease(k*2.3))
  tag([-112,-47,96],'市场行情','Market prices')
  tag([0,-17,85],'悬浮星球','Planet display',2)
  tag([90,59,33],'交易终端','Trade terminal',1)
  view(19-37*k,39-23*k)
 }
 function showroom(g,k){
  const {block,disc,shape,pen,tag,road,ease,view,plate,halo,nodes}=g
  // The entrance landmarks are the high central pavilion, bilateral curved
  // overhead tracks, the broad staircase and the sales level above it.
  shape([[-182,-98],[182,-98],[194,-36],[146,92],[85,156],[-85,156],[-146,92],[-194,-36]],-19,19,marble,shade)
  block(0,-57,317,94,0,32,ice,glass,31);block(0,-63,246,89,32,8,mint,shade,20)
  block(0,-77,103,58,40,128,glass,shade,17)
  block(0,-77,118,70,55,46,marble,shade,13)
  block(0,-77,102,68,100,75,glass,shade,8)
  block(0,-77,95,63,175,7,ice,glass,10)
  block(0,-35,127,13,42,21,glass,shade,2)
  block(0,-29,116,8,63,9,mint,shade)
  for(let j=0;j<13;j++)pen([[-26,-40,108+j*4.7],[26,-40,108+j*4.7]],mint,.95)
  for(let s of [1,-1]){
   block(s*43,-40,9,10,64,109,ice,shade,4)
   pen([[s*39,-46,170],[s*25,-46,190],[0,-46,190]],ice,2.8)
   let near=[],far=[]
   for(let i=0;i<26;i++){
    const m=i/25,u=m*Math.PI/2,q=70+109*Math.sin(u),z=59+2*m
    near.push([s*q,-12+154*(1-Math.cos(u)),z]);far.push([s*(q+11),-26+165*(1-Math.cos(u)),z])
   }
   for(let j=0;j<25;j++){
    plate([near[j],near[j+1],far[j+1],far[j]],'#55c8ff36','#9cdbff64',.5)
    if(j%5===0)pen([near[j],[near[j][0],near[j][1],near[j][2]-5]],ice,1)
   }
   pen(near,ice,2);pen(far,mint,1.25);pen(near.map(v=>[v[0],v[1],v[2]-5]),ice,1)
   block(112*s,8,71,42,3,22,marble,glass,9)
   for(let i=0;i<3;i++)nodes([s*(83+i*25),6,26],12,i+7*s,146)
   for(let v of [0,1]){
    block(s*(72+v*7),19,5,64,0,4,ice,shade)
    pen([[s*(72+v*7),65,5],[s*(72+v*7),-9,42]],mint,1.8)
   }
   for(let j=0;j<5;j++){block(s*(83-j*7),68+j*18,2,2,1,33,marble,shade);halo([s*(83-j*7),68+j*18,34],mint,3)}
  }
  for(let j=0;j<18;j++)block(0,61-j*4.14,142-j*.53,4.25,0,2.19*(j+1),ice,glass)
  for(let j=-2;j<=2;j++)pen([[j*22,62,1],[j*22,148,1]],mint,1)
  disc(0,79,15,0,6,marble,shade)
  block(0,79,16,17,6,19,marble,shade,4)
  disc(0,79,11,24,3,mint,glass)
  for(let s of [1,-1])plate([[0,66,43],[s*6,70,38],[s*24,92,36],[s*19,94,37],[s*4,85,39],[0,90,46]],'#85edff6e','#a6eeff',1.12)
  pen([[0,62,41],[0,90,41],[0,98,48]],ice,2)
  road([[0,146,2],[29,104,3],[29,65,4],[29,-9,42],[1,-12,44]],g.amber,ease(k*1.55))
  tag([0,79,41],'楼前陈列','Forecourt',2)
  tag([25,-33,55],'展厅入口','Showroom entrance',1)
  tag([44,-46,114],'二楼购船终端','Ship sales  ·  Level 2')
  view(-28+20*k,19+7*k)
 }
 function industrial(g,k){
  const {block,disc,shape,pen,tag,road,ease,view,plate,halo,girder,ellipse}=g
  const S=[-122,83],C=[152,-92]
  // Directory landmarks, connectivity only. The industrial floor is a loop
  // around the two service rows and Covalex storage, not the hotel layout.
  block(0,0,440,250,-16,14,glass,shade,22)
  for(let i=-4;i<=4;i++)pen([[-206,i*24,-1],[206,i*24,-1]],sky,.55)
  for(let s of [-1,1]){
   block(0,113*s,433,14,-12,31,marble,shade,5)
   for(let j=-5;j<=5;j++)block(38*j,113*s,4,18,12,14,ice,shade)
   for(let j=-5;j<=5;j++)block(s*209,j*19,9,16,0,17,marble,glass)
  }
  block(-54,-62,182,61,1,34,marble,glass,6)
  block(-54,-62,192,63,35,5,ice,shade)
  for(let i=0;i<7;i++)block(-129+i*25,-28,19,3,3,24,glass,shade)
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)block(-182+20*i,-69+23*j,18,20,1,17+i*7,marble,shade)
  block(-99,76,94,49,0,43,marble,shade,10)
  block(-99,76,108,53,43,7,ice,glass,7)
  block(-102,48,65,7,2,26,glass,shade)
  for(let i=-1;i<=1;i++)block(-99+26*i,46,4,5,2,40,ice,shade)
  block(129,-56,136,83,0,47,marble,shade,18)
  block(129,-56,141,87,47,4,ice,glass,12)
  for(let x of [94,162]){disc(x,-58,28,52,7,marble,glass);ellipse(x,-58,60,17,17,ice);disc(x,-58,11,58,6,ice,glass)}
  for(let i=0;i<6;i++)block(79+i*20,-12,15,6,5,33,marble,shade)
  block(40,60,81,56,0,42,glass,shade,9)
  block(38,60,89,64,42,7,ice,shade,12)
  for(let j=0;j<6;j++)pen([[j*11+6,88,4],[j*11+6,88,40]],mint,2)
  for(let s of [-1,1])pen([[-199,20*s,6],[168,20*s,6],[187,5,6]],sky,.94)
  const line=[[-182,34,4],[-158,26,4],[-112,26,4],[-112,45,9],[-112,26,4],[70,26,4],[106,1,4],[112,-9,11]]
  road(line,g.amber,k<.5?.26*ease(k*2.45):.26+.74*ease((k-.5)*2.45))
  tag([-107,47,33],'工业防具','Providence Surplus',k<.5?1:2)
  tag([-45,-33,38],'货运寄存','Covalex')
  tag([49,71,47],'市政服务','Municipal Services')
  tag([141,-26,48],'舰船组件','Cousin Crow’s',k<.5?2:1)
  view(-12+19*k,58-15*k)
 }
 return cityProgramme('#a0efd6','#51bcb3','#eaa5ab',[
  [['奥古斯特顿洛空港','August Dunlow Spaceport'],['到达层','Arrivals'],[
   [3.8,'想把这船货卖了　下船先去坐电梯','Selling your haul? Take the elevator out of the hangar.'],
   [3.8,'穿过安检　跟着空中接驳的牌子走','Go through security and follow the Skyway signs.']
  ],(g,s,k)=>{port(g);g.tag([-127,48,24],'机库','Hangars');g.tag([0,0,77],'空港大厅','Terminal',2);g.tag([233,10,38],'空中接驳','Skyway',1);g.view(-27+24*k,16+18*k)}],
  [['空中接驳绿线','Skyway  ·  Green Line'],['线路示意','Route diagram'],[
   [3.3,'看站牌　咱们去云景中心','Check the sign for Cloudview Center.'],
   [3.4,'到了这站就下车　再坐就去工业区了','Get off here. The next stop is the industrial platform.']
  ],(g,s,k)=>skyway(g,k,0)],
  [['云景中心','Cloudview Center'],['空中花园','Garden platforms'],[
   [3.6,'先认一下绿环公寓　住的地方就在这儿','That’s Green Circle. Your hab is in that building.'],
   [3.9,'商场和综合医院之间　就是卖货的地方','The trade office is between Stratus and Orison General.']
  ],(g,s,k)=>cloud(g,k,0)],
  [['从公寓去卖货','Green Circle to the TDD'],['步行示意','Walking route'],[
   [3.4,'从绿环出来　沿连桥去层云商场','Leave Green Circle and follow the footbridges to Stratus.'],
   [3.6,'往医院方向看　认准 TDD 这三个字母','Look for the TDD sign on the hospital side.']
  ],(g,s,k)=>cloud(g,k,1)],
  [['贸易发展部','Trade & Development Division'],['操作示意','Terminal guide'],[
   [3.4,'看见悬着的星球了吧　旁边就是交易终端','See the floating planet? The trade terminals are nearby.'],
   [3.9,'自营货选卖出　先看报价和收购量','Selling your own haul? Select Sell and check the price and demand.'],
   [3.4,'要是替人送货　按合约上的地点交','For hauling jobs, deliver where your contract says.']
  ],(g,s,k)=>tradingFloor(g,k)],
  [['层云商场','Stratus at Cloudview'],['餐饮休息','Food & drinks'],[
   [3.6,'饿了就在商场里买个汉堡　找 Whammer’s','Hungry? Grab a burger at Whammer’s inside Stratus.'],
   [3.6,'等朋友的话　回商场找旅行者酒吧','Meeting friends? Head back to Voyager Bar at Stratus.'],
   [3.6,'补给去 Kel-To　买衣服去 Makau','Try Kel-To for supplies and Makau for clothes.']
  ],(g,s,k)=>cloud(g,k,2)],
  [['十字军工业展厅','Crusader Industries Showroom'],['云景中心','Cloudview Center'],[
   [3.8,'要看船　先别坐车　展厅也在云景中心','Shopping for a ship? Stay at Cloudview. The showroom’s here.'],
   [3.6,'沿着两侧高架中间的宽台阶上去','Take the wide stairs between the two overhead walkways.'],
   [3.6,'想知道卖哪些船　上二楼翻翻购船终端','Head upstairs and browse the ship sales terminals.']
  ],(g,s,k)=>showroom(g,k)],
  [['空中接驳绿线','Skyway  ·  Green Line'],['换乘指引','Next stop'],[
   [3.7,'想换船上的零件　回去坐绿线','Need ship parts? Head back to the Green Line.'],
   [3.4,'从云景中心坐一站　到普罗维登斯下','Ride one stop from Cloudview and get off at Providence.']
  ],(g,s,k)=>skyway(g,k,1)],
  [['普罗维登斯工业平台','Providence Platform'],['工业区','Industrial district'],[
   [3.5,'看见那两道蓝色的钢架没　就是这儿','See those two blue gantries? This is your stop.'],
   [3.4,'下车先看导视牌　两家店别走混了','Check the directory when you get off. There are two shops here.']
  ],(g,s,k)=>works(g,k)],
  [['工业区采购','Shopping at Providence'],['店铺示意','Shop guide'],[
   [3.9,'下矿前补身护具　找普罗维登斯军品店','Need gear for a mining run? Try Providence Surplus.'],
   [3.8,'给船换件　认准乌鸦表亲那块招牌','For ship parts, look for the Cousin Crow’s sign.']
  ],(g,s,k)=>industrial(g,k)],
  [['返回空港','Back to the spaceport'],['空中接驳绿线','Skyway  ·  Green Line'],[
   [3.2,'采购完了　回到刚才下车的站台','All set? Head back to the shuttle stop.'],
   [3.6,'下一站就是空港　咱们船上见','The spaceport’s the next stop. See you on board.']
  ],(g,s,k)=>skyway(g,k,2)]
 ])
}
// Lorville • local perspective studies, not navigable world coordinates.
// The two stations in the Workers' District are distinct. The pedestrian
// link and the orientation of the two branches in the hall are deliberate.
function lorvilleFilm(){
 const gold='#ffc974',ice='#c9f5ff',green='#66f5a3',blue='#5bacff',steel='#a0bdda'
 const warm='rgba(255,194,92,.91)',brass='rgba(255,177,57,.23)',pale='rgba(204,247,255,.74)'
 const both=[-1,1],range=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
 const glow=(g,p,q,col=warm,w=1.6)=>{g.pen([p,q],col,w)}
 function slab(g,x,y,w,d,z=0,ch=.8){
  g.block(x,y,w,d,z-.48,.48,g.medium,g.deep,ch)
  const r=g.rect(x,y,w-.48,d-.48,ch*.8)
  g.pen([...r,r[0]],'#b8e7ff9d',.9,z+.02)
  for(let j=-w/2+2;j<w/2-.5;j+=2)glow(g,[x+j,y-d/2+.6,z],[x+j,y+d/2-.6,z],'#8fdff85f',.65)
 }
 function steps(g,x,y,w,z,h,d,n){
  const rise=h/n,run=d/n
  range(n,i=>{
   const yy=y-(i+.5)*run,zz=z+(i+1)*rise
   g.block(x,yy,w,run+.005,zz-.22,.22,g.aqua,g.deep,.04)
   if(!(i%2))glow(g,[x-w*.44,yy+run/2,zz],[x+w*.44,yy+run/2,zz],warm,.85)
  })
  for(const u of both){
   const xx=x+u*w*.49
   g.pen([[xx,y,z],[xx,y,z+.69],[xx,y-d,z+h+.69],[xx,y-d,z+h]],ice,1.5)
   glow(g,[xx,y,z+.26],[xx,y-d,z+h+.26],pale)
  }
 }
 function wall(g,x,y,z,w,h,panes,lit=false){
  g.block(x,y,w,.26,z,.25,g.medium,g.deep,.04)
  const dx=w/panes
  range(panes,i=>{
   let a=x-w/2+dx*i,b=a+dx
   g.plate([[a,y,z+.26],[b,y,z+.26],[b,y,z+h],[a,y,z+h]],(i%2?'#5bc8ff15':'#71caf128'),'#c1edff85',.7)
   if(!(i%2))g.pen([[a+.2,y,z+h*.52],[Math.min(b,a+dx*.54),y,z+h*.97]],'#b4f0ff45',1.2)
   if(i)g.block(a,y,.1,.13,z,h,g.aqua,g.dark)
  })
  glow(g,[x-w/2,y,z+h],[x+w/2,y,z+h],lit?warm:ice,1.4)
 }
 function kiosk(g,x,y,z,w,sel){
  g.block(x,y,w*1.04,w*.68,z,.09,ice,g.medium,.1)
  g.block(x,y,w*.74,w*.44,z+.09,.86,g.medium,g.deep,.09,undefined,.76,[0,-.1])
  g.block(x,y-.12,w*.87,.26,z+.96,.85,g.aqua,g.dark,.07,undefined,1,[0,-.19])
  g.plate([[x-w*.44,y+.06,z+1],[x+w*.44,y+.06,z+1],[x+w*.44,y-.13,z+1.77],[x-w*.44,y-.13,z+1.77]],sel?brass:'#17578dcc',sel?warm:ice,1.4)
  range(4,i=>glow(g,[x-.32*w,y+.05-i*.035,z+1.15+.14*i],[x+(i===1?.03:.29)*w,y+.05-i*.035,z+1.15+.14*i],sel?warm:pale,1))
  if(sel)g.halo([x,y+.04,z+1.35],gold,4.3)
 }
 function truss(g,x,y,z,h,w,off=0){
  for(const s of both)glow(g,[x+s*w/2,y,z],[x+off+s*w/2,y,z+h],pale,1.3)
  range(7,i=>{let u=(i%2?1:-1)*w/2;glow(g,[x+u+off*i/7,y,z+i*h/7],[x-u+off*(i+1)/7,y,z+(i+1)*h/7],'#81defc99',.88)})
 }
 function tower(g,x,y,z,k){
  for(const s of both){
   const xx=x+4.3*s*k
   g.block(xx,y,7.8*k,8*k,z,12*k,g.medium,g.dark,k*.5,ice,.48,[-1.38*k*s,0])
   g.block(xx-1.38*k*s,y,3.69*k,3.8*k,z+12*k,k,g.aqua,g.medium,k*.2)
   g.block(xx+1.75*s*k,y+.92*k,2.3*k,5.8*k,z,9.6*k,g.aqua,g.dark,k*.3,ice,.45,[-1.96*k*s,0])
   range(5,i=>{
    let a=i*.69,b=xx+(1.4-a)*k*s
    glow(g,[b,y+4.04*k,z+.4*k],[b-(2.6-a*.48)*s*k,y+2.03*k,z+11.75*k],i===0?warm:'#9ad9ff88',i?.71:1.49)
   })
   range(3,i=>{const r=xx-s*(1.38+(i-1)*1.04)*k;glow(g,[r,y,z+13*k],[r,y,z+(13.55+i*.39)*k],pale,.88)})
   g.halo([xx-1.38*k*s,y,z+13*k],gold,2.8)
  }
  g.block(x,y,5.6*k,4.85*k,z+5.6*k,2.66*k,ice,g.medium,.2*k)
  range(4,i=>glow(g,[x-1.31*k,y+2.46*k,z+(6+i*.58)*k],[x+1.31*k,y+2.46*k,z+(6+i*.58)*k],warm,.93))
 }
 function district(g,x,y,n,ht){
  range(n,i=>{
   const xx=x+3.4*i,yy=y+Math.sin(4.8*i)*1.5,h=ht*(.32+(i*1.671%1)*.65)
   g.block(xx,yy,2.78,2.49,0,h,g.medium,g.dark,.22,undefined,.91)
   if(i%2)g.block(xx,yy,1.94,1.84,h,.61,g.aqua,g.deep,.27)
   if(i%3===0){
    for(const u of both){
     const px=xx+u*.51
     g.disc(px,yy,.27,h,ht*.61,g.light,g.dark,.27,8,ice,.6)
     glow(g,[px,yy,h+ht*.61],[px,yy,h+ht*.77],pale,.9);g.halo([px,yy,h+ht*.61],gold,2.6)
    }
   }
   range(3,j=>glow(g,[xx-.86,yy+1.22,h*(.4+j*.21)],[xx+.84,yy+1.22,h*(.4+j*.21)],i%3?ice:warm,.75))
  })
 }
 function airfield(g,k){
  const a=g.ease(k)
  slab(g,0,1,47,21,0,2)
  tower(g,5,-7,0,1.16);district(g,-21,-6,6,6);district(g,15,-6,3,5)
  for(const s of both){
   const x=s*10.1
   g.block(x,4.9,14.5,8.65,0,1.55,g.aqua,g.medium,.69)
   for(let i=0;i<6;i++){
    const xx=x+4.56*((i%3)-1),yy=4.85+(i<3?-1.94:1.94)
    g.block(xx,yy,4.05,3.49,1.55,.19,g.medium,g.deep,.25)
    const e=g.rect(xx,yy,3.87,3.27,.27);g.pen([...e,e[0]],i%3===1?warm:ice,1.1,1.8)
    glow(g,[xx,yy-1.32,1.83],[xx,yy+1.32,1.83],pale,.95)
    for(const h of both)g.halo([xx+1.69*h,yy+1.46,1.85],gold,2.1)
   }
   truss(g,17*s,2,0,6,.65,.26*s)
   g.block(17*s,2,4.85,.63,5.75,1.14,g.aqua,g.dark,.15)
   glow(g,[17*s-2.26,2.4,6.53],[17*s+2.26,2.4,6.53],warm,2.5)
  }
  g.block(0,3.65,5,7.29,0,3.15,g.light,g.medium,.6,ice,.8)
  g.block(0,3.65,5.44,4.71,3.15,.66,ice,g.dark,.45)
  wall(g,0,6.88,1.11,4.57,1.67,7,true)
  g.road([[-19,10.75,1.12],[-8,10.75,1.12],[0,10.75,1.12],[0,7,2.56]],gold,g.ease(k*1.3),2.4)
  g.tag([-9.9,6.8,1.8],'特萨空港','Teasa Spaceport',1)
  g.tag([5,-7,9.4],'赫斯顿动力总部','Hurston Dynamics HQ')
  g.view(-28+31*a,27-8*a)
 }
 function lobby(g,k){
  const a=g.ease(k)
  slab(g,0,-1.35,27,8.2,1.6);slab(g,0,6.1,26,6.82,0)
  wall(g,-1,-5,1.61,23,4.26,14)
  for(const s of both){
   truss(g,s*12.46,-4.71,1.61,4.89,.75)
   g.block(s*11.32,1.24,3.73,2.94,1.63,3.74,g.aqua,g.dark,.36)
   for(const h of both)g.block(11.32*s+.6*h,2.76,1.16,.18,1.64,2.84,g.medium,g.dark,.04)
   glow(g,[s*11.32-1.27,2.88,4.74],[s*11.32+1.27,2.88,4.74],pale,2.4)
   for(const h of both)g.block(6*s,6.3+h*.67,4.3,.74,.01,.42,g.aqua,g.medium,.19)
  }
  steps(g,0,6.22,7.17,0,1.61,3.65,10)
  range(7,i=>kiosk(g,(i-3)*1.65,-2.69,1.61,1.08,i===4))
  g.tag([0,6.23,.15],'安检出口','From security')
  g.tag([1.65,-2.61,2.93],'取船终端','ASOP',1)
  g.tag([11.32,2.83,4.53],'机库电梯','Hangar lifts')
  g.road([[0,8.81,.13],[0,6.3,.14],[0,2.55,1.74],[1.65,-1.42,1.74],[7,.21,1.74],[10.9,2.81,1.74]],gold,g.ease(k*1.24))
  g.view(22-35*a,30-10*a)
 }
 // Compact lettering belongs to the environment. The translated callouts
 // remain outside the model even in portrait orientation.
 function letters(g,word,x,y,z,w,h,col=warm){
  const glyphs={
   A:'040110304144 0242',B:'04003041422303 23434404',C:'40000444',D:'04002041432404',
   E:'40000444 0232',F:'400004 0232',H:'0004 4044 0242',K:'0004 400244',
   L:'000444',M:'0400224044',N:'04004440',O:'104044040010',P:'0400404202',
   R:'0400404202 2244',S:'400002424404',T:'0040 2024',U:'00044440',V:'002440',
   W:'0004224440',Y:'002240 2224','-':'0242','&':'4431213020010444 2341'
  }
  const dx=w/(word.length-.28)
  for(const [i,s] of Array.from(word).entries()){
   if(!glyphs[s])continue
   for(const line of glyphs[s].split(' ')){
    const pts=[]
    for(let j=0;j<line.length;j+=2)pts.push([x-w/2+(i+.18*Number(line[j]))*dx,y,z+(2-Number(line[j+1]))*h*.25])
    g.pen(pts,col,1.32)
   }
  }
 }
 function route(g,k){
  const p=g.ease(k)
  slab(g,-.1,.12,29.47,13.29)
  wall(g,0,-6.43,.01,26.8,5.94,13)
  g.block(-9,5.29,7.19,2.22,0,4.06,g.medium,g.deep,.28)
  for(const s of both)g.block(-9+s*.97,4.11,1.93,.21,0,3.18,g.aqua,g.medium)
  glow(g,[-11.15,4,3.67],[-6.85,4,3.67],pale,2.12)
  for(const x of [-11.54,-9.69,-7.84,-5.99])kiosk(g,x,-4.34,0,1.42,x===-9.69)
  letters(g,'RENTALS',-8.69,-5.28,3.49,6.15,.92,pale)
  const x=7.97
  g.block(x,-4.48,11.42,2.74,0,5.67,g.medium,g.deep,.27)
  g.plate([[x-5.36,-3.02,3.76],[x+5.36,-3.02,3.76],[x+5.36,-3.02,5.28],[x-5.36,-3.02,5.28]],'#189b7b75',green,.7)
  letters(g,'KEL-TO',x,-2.94,4.48,6.34,1.03,pale)
  for(const s of both){
   g.block(x+s*2.33,-2.57,4.18,1.23,.03,1.56,g.aqua,g.dark,.11)
   range(4,i=>{
    const xx=x+s*2.33+(i-1.5)*.78
    g.disc(xx,-2.54,.24,1.58,.74,ice,g.medium,.24,8)
    g.disc(xx,-2.54,.24,2.32,.32,ice,g.medium,.24,7,ice,.41)
   })
  }
  g.pen([[2.71,6.27,.08],[2.71,6.27,4.1],[11.62,6.27,4.1],[11.62,6.27,.08]],warm,1.74)
  letters(g,'NEW DEAL',7.18,6.21,3.36,6.67,.83,warm)
  g.road([[-9,4.07,.19],[-9,-.64,.19],[7.23,-.64,.19],[7.23,6.23,.19]],gold,g.ease(k*1.18),3.11)
  g.tag([-9.69,-4.33,1.69],'租船终端','Vantage Rentals')
  g.tag([7.92,-2.99,4.52],'便利店','Kel-To',2)
  g.tag([7.16,6.21,3.38],'新交易船展','New Deal',1)
  g.view(20+14*p,37-14*p)
 }
 let craft
 function showroom(g,k){
  const a=g.ease(k),yaw=21-36*a,pitch=14+11*a
  slab(g,0,0,29,12.4)
  wall(g,1,-5.65,.01,24,5.81,12,true)
  for(const s of both){
   g.pen([[11.8*s,4.9,.06],[11.8*s,-4.68,.06],[11.8*s,-4.68,5.99],[9.6*s,-4.68,7.07],[5.37*s,-4.68,7.07]],pale,2.1)
   g.pen([[11.3*s,4.9,.06],[11.3*s,-4.42,.06],[11.3*s,-4.42,5.64],[9.56*s,-4.42,6.64],[5.37*s,-4.42,6.64]],warm,1)
   truss(g,s*12.92,-4,0,7,.52)
  }
  g.block(-6.92,-1.25,6.66,1.66,0,1.22,g.medium,g.dark,.35)
  g.block(-6.92,-1.25,6.85,1.78,1.22,.15,ice,g.medium,.28)
  g.block(-6.92,-2.22,7.08,.36,4.61,1.18,ice,g.dark,.1)
  for(const s of both){
   const x=-6.92+s*3.42
   glow(g,[x,-2.22,5.79],[x,-2.22,7.31],pale,1.25)
   g.block(x,1.42,1.46,.39,.1,3.67,g.aqua,g.dark,.09)
   g.plate([[x-.62,1.66,.37],[x+.62,1.66,.37],[x+.62,1.66,3.51],[x-.62,1.66,3.51]],brass,warm,.73)
  }
  letters(g,'NEW DEAL',-6.92,-2,5.2,5.86,.73)
  kiosk(g,-4.45,3.38,0,1.49,true)
  g.disc(4.69,.4,5.8,0,.31,g.medium,g.deep,3.9,28)
  g.ellipse(4.69,.4,.39,5.05,3.51,warm,1.3)
  g.ellipse(4.69,.4,.46,4.77,3.28,'#9bdfffbc',1.2)
  if(craft){
   const r=(-19+36*a)*Math.PI/180,sy=Math.sin(r),cy=Math.cos(r),v=pitch*Math.PI/180,h=yaw*Math.PI/180
   const depth=([x,y,z])=>(x*Math.sin(h)+y*Math.cos(h))*Math.cos(v)+z*Math.sin(v)
   const model=craft.faces.map(({points,k,ink})=>{
    const vs=points.map(([x,y,z])=>[4.69+9.1*(x*cy-y*sy),.4+9.1*(x*sy+y*cy),3.27+9.1*z])
    return {vs,k,ink,depth:vs.reduce((d,v)=>d+depth(v),0)/vs.length}
   })
   model.sort((x,y)=>x.depth-y.depth)
   for(const m of model)g.plate(m.vs,m.ink?brass:'rgba(36,142,215,'+(.36+m.k*.68)+')',m.ink?warm:'rgba(181,243,255,'+(.35+m.k*.55)+')',.58)
   g.tag([4.69,.4,3.27],'勘探者示意','Prospector example',2)
  }else{
   g.disc(4.69,.4,4,1.55,.19,g.aqua,g.dark,2.7,28)
   g.ellipse(4.69,.4,2.76,4.24,2.9,warm,1.3)
   g.tag([4.69,.4,2.7],'展区','Display floor')
  }
  g.tag([-6.92,-2,5.28],'新交易船展','New Deal')
  g.tag([-4.45,3.46,1.4],'购船终端','Sales terminal',1)
  g.road([[-10,5.51,.16],[-6.77,5.51,.16],[-4.45,4.24,.16]],gold,g.ease(k*1.5))
  g.view(yaw,pitch)
 }
 function car(g,x,y,z,l,colour){
  g.block(x,y,l,2.08,z,.53,g.medium,g.deep,.31)
  g.block(x,y,l-.14,2.22,z+.53,1.73,g.aqua,g.medium,.34,ice,.92)
  g.block(x,y,l-.47,2.13,z+2.26,.25,ice,g.dark,.3)
  for(const u of both){
   let yy=y+u*1.13
   const dx=(l-1.1)/7
   range(7,i=>{
    const xx=x-l/2+.55+i*dx
    g.plate([[xx,yy,z+.97],[xx+dx-.12,yy,z+.97],[xx+dx-.12,yy,z+1.91],[xx,yy,z+1.91]],'#102f4cb0','#c4f0ff91',.6)
   })
   g.plate([[x-l/2+.37,yy,z+.56],[x+l/2-.37,yy,z+.56],[x+l/2-.37,yy,z+.9],[x-l/2+.37,yy,z+.9]],colour+'be',colour,.78)
   for(const v of both)g.halo([x+l/2*u,y+.66*v,z+.64],colour,2.9)
  }
 }
 function rail(g,k,trip){
  const a=g.ease(k),colour=[green,steel,blue][trip]
  const [src,dest]=[
   [['特萨空港','Teasa Spaceport'],['中央车站','Central Station']],
   [['中央车站','Central Station'],['利夫斯登站','Leavsden Station']],
   [['地铁中心','Metro Center'],['特萨空港','Teasa Spaceport']]
  ][trip]
  const hub=x=>tower(g,x,-4.92,0,.94)
  const port=x=>{
   g.block(x,-4.72,13.9,6.28,0,2.85,g.aqua,g.dark,.51)
   for(const s of both){
    const xx=x+s*3.54
    wall(g,xx,-1.43,.67,5.9,1.69,5,true)
    const r=g.rect(xx,-4.72,4.62,4.51,.34)
    g.pen([...r,r[0]],pale,1,2.9)
    truss(g,x+s*5.8,-5.76,2.91,3.19,.5)
   }
   g.block(x,-5.76,11.94,.49,5.63,.83,ice,g.dark,.11)
  }
  if(trip===0){port(-16);hub(16);district(g,-7.4,-6.51,5,4)}
  if(trip===1){hub(-16);district(g,-7,-4.67,9,6.8)}
  if(trip===2){district(g,-21,-4.02,9,5.24);port(16)}
  for(const s of both){
   const x=s*16
   slab(g,x,2.84,13.98,7.92,3,.53)
   wall(g,x,.24,3,13.25,2.69,7)
   g.block(x,.24,13.37,1.98,5.72,.31,g.light,g.medium,.17)
   for(const h of both)truss(g,x+h*5,1.21,0,3,.69)
  }
  for(const y of [2.33,4.01]){
   g.block(0,y,47.7,.45,2.57,.49,g.medium,g.dark,.04)
   glow(g,[-23.69,y,3.11],[23.69,y,3.11],ice,1.11)
  }
  range(36,i=>glow(g,[i*1.3-22.8,2.02,3.04],[i*1.3-22.8,4.28,3.04],'#91dfff99',1.21))
  range(5,i=>{truss(g,4.36*i-8.72,3.11,0,2.62,.84);g.block(i*4.36-8.72,3.1,1.23,2.8,2.21,.38,g.aqua,g.deep,.06)})
  const p=g.ease((k-.11)/.83),lead=-14+30*p
  car(g,lead,3.18,3.14,6.54,colour)
  car(g,lead-6.88,3.18,3.14,6.54,colour)
  g.road([[-16,6.05,3.18],[16,6.05,3.18]],colour,p,3.64)
  g.tag([-16,6.02,3.11],...src)
  g.tag([16,6.02,3.11],...dest,trip===0?2:1)
  g.view((trip===1?21:-13)+(trip===1?-29:24)*a,trip===2?29-16*a:13+9*a)
 }
 function customs(g,k){
  const a=g.ease(k)
  slab(g,0,-3.18,26,6.82,1.91)
  slab(g,0,4.2,26,8.15)
  for(const s of both){
   steps(g,6.7*s,4.98,5.1,.02,1.9,4.87,11)
   let x=s*6.7,col=s<0?green:blue
   g.block(x,.35,5.81,.44,4.89,.97,g.aqua,g.medium,.09)
   g.plate([[x-2.7,.61,5],[x+2.7,.61,5],[x+2.7,.61,5.72],[x-2.7,.61,5.72]],col+'91',col,1)
   for(const u of both)truss(g,x+u*2.78,.31,1.86,3.11,.34)
   for(let i=-1;i<=1;i++)g.pen([[x+i*.83-.26,5.73,.07],[x+i*.83,5.35,.07],[x+i*.83+.26,5.73,.07]],s<0?'rgba(127,255,164,.96)':'rgba(94,176,255,.89)',1.3)
  }
  range(6,i=>{
   const xx=(i-2.5)*1.74
   g.block(xx,-3.17,.51,2.2,1.91,1.26,g.medium,g.deep,.16)
   g.halo([xx,-2.28,3.2],i%2===0?green:gold,2)
  })
  g.tag([0,-3.17,3.24],'安检通道','Security')
  g.tag([-6.7,.61,5.34],'绿线去商务区','Commerce Line',2)
  g.tag([6.7,.61,5.34],'蓝线去工人区','Spaceport Line')
  g.road([[0,-5.61,2.07],[0,-1.42,2.07],[-6.7,-1.42,2.07],[-6.7,0,2.07],[-6.7,4.98,.16],[-6.7,7.25,.16]],green,g.ease(k*1.27))
  g.view(-8-12*a,27+12*a)
 }
 function arch(g,x,y,z,w,h){
  for(const s of both){
   const at=d=>x+s*d*w
   g.plate([[at(.5),y,z],[at(.51),y,z+h*.58],[at(.34),y,z+h],[at(.27),y,z+h],[at(.439),y,z+h*.54],[at(.43),y,z]],'#5297b742','#b7f1ffa7',1.03)
   g.pen([[at(.447),y,z+.15],[at(.453),y,z+h*.54],[at(.283),y,z+h*.96]],warm,1.26)
   g.block(at(.46),y,w*.111,.84,z,h*.22,g.aqua,g.dark,.15,ice,.88)
  }
  g.block(x,y,w*.68,.76,z+h-.36,.38,g.aqua,g.medium,.08)
 }
 // Schematic gold monument. The recess, plinth and converging ribs mark
 // the point from which the left and right directions are read.
 function memorial(g,k){
  let a=g.ease(k)
  slab(g,0,0,33.2,17.25,0,1.6)
  range(4,i=>arch(g,0,-7.41+3.85*i,0,27.73+i,11.66-i*.58))
  for(const s of both){
   for(let r=0;r<3;r++){
    const xx=s*(4.25+r*.64)
    g.pen([[xx,8,.07],[xx,5.04,.07],[s*(8.48+r*.64),1.7,.07],[s*12.5,1.7,.07]],r===1?warm:'#b4efffa6',1.03)
   }
   g.block(s*11.41,-3.69,5.2,.53,0,4.92,g.medium,g.deep,.19)
   g.pen([[s*13.62,-3.41,.18],[s*13.62,-3.41,4.46],[s*9.31,-3.41,4.46],[s*9.31,-3.41,.18]],ice,1.54)
   glow(g,[s*13.01,-3.36,3.75],[s*10.06,-3.36,3.75],warm,2.3)
  }
  steps(g,0,1.74,7.19,0,1.25,2.71,7)
  g.block(0,-3.53,7.16,5.28,0,1.29,g.aqua,g.medium,.86)
  g.block(0,-3.58,4.91,3.62,1.29,1.01,g.medium,g.deep,.4,ice,.79)
  const r=g.rect(0,-3.58,4.52,3.3,.29);g.pen([...r,r[0]],warm,1.81,1.83)
  const layers=[[2.29,1.13,.79],[4.55,.97,.59],[5.31,.74,.54],[7.35,1.41,.86],[7.79,.47,.51],[8.42,.62,.54],[9.16,.49,.48],[9.39,.33,.36]]
  let prev
  layers.forEach(([z,rx,ry])=>{
    const row=g.ring(0,-3.59,rx,ry,8,.38).map(v=>[...v,z])
    if(prev)range(8,i=>{
     let j=(i+1)%8
     g.plate([prev[i],prev[j],row[j],row[i]],i%3===0?'#ffe3a959':'#e6983467','#ffd796c0',.83)
    })
    prev=row
  })
  for(const s of both){
   g.plate([[s*1.41,-3.59,7.31],[s*1.91,-3.44,5.26],[s*1.47,-3.27,4.16],[s*.9,-3.58,5.44]],brass,warm,1.04)
   glow(g,[s*.94,-2.99,7.11],[s*.37,-3.01,4.96],warm,.87)
  }
  g.halo([0,-3.59,8.22],gold,9)
  g.road([[0,8.44,.11],[0,2.9,.11],[-4.82,2.9,.11],[-11.49,-.19,.11],[-11.49,-3.21,.11]],gold,g.ease(k*2.09),2.42)
  if(k>.42)g.road([[0,2.9,.11],[4.82,2.9,.11],[11.49,-.19,.11],[11.49,-3.21,.11]],blue,g.ease((k-.42)*2.1),2.42)
  g.tag([-11.48,-3.15,3.72],'商品交易所','Transfers',1)
  g.tag([0,-3.39,5.27],'纪念堂雕像','Hall monument')
  g.tag([11.48,-3.15,3.72],'赫斯顿动力展厅','HD Showcase',2)
  g.view(-8+11*a,9+18*a)
 }
 function exchange(g,k){
  let p=g.ease(k)
  slab(g,0,0,26.4,14,0,1.61)
  for(const s of both){
   const x=s*10.03
   slab(g,x,-1.5,5.61,10.65,3.39,.29)
   steps(g,s*10,6.84,4.55,0,3.38,5.37,14)
   wall(g,x,-6.45,3.4,5.37,3.03,4)
   for(let i=0;i<4;i++){
    const y=-5.37+i*2.86
    truss(g,x,y,.08,3.06,.67)
    g.block(s*7.42,y,.09,.1,3.38,.78,g.light,g.medium)
   }
   glow(g,[s*7.42,-6.31,4.15],[s*7.42,3.66,4.15],pale,1.41)
   for(let i=0;i<3;i++)kiosk(g,s*(2.42+i*1.59),1.75,.01,1.39,s===-1&&i===1)
  }
  g.block(0,-4.98,14.21,1.29,.03,6.79,g.medium,g.dark,.08)
  for(let i=-3;i<=3;i++){
   const x=i*1.89
   g.plate([[x-.83,-4.19,2.6],[x+.83,-4.19,2.6],[x+.83,-4.19,6.41],[x-.83,-4.19,6.41]],'#10436bb8','#abeafdba',.65)
   range(10,j=>glow(g,[x-.69,-4.11,3+j*.31],[x-.61+1.32*(.32+.53*Math.abs(Math.cos(2.09*i+j))),-4.11,3+j*.31],(i+j)%3===0?warm:ice,.93))
  }
  letters(g,'TRANSFERS',0,-4.09,1.65,9.13,.75)
  g.block(0,-1.73,11.2,2.3,0,.91,g.aqua,g.dark,.34)
  range(4,i=>kiosk(g,(i-1.5)*2.85,-1.85,.96,1.44,false))
  g.tag([-4.01,1.79,1.45],'交易终端','Trade terminal',1)
  g.tag([.3,-4.1,5],'交易大厅','Trading floor')
  g.road([[-9.91,6.78,.17],[-6.65,4.61,.17],[-4.01,3.15,.17]],gold,g.ease(k*1.7))
  g.view(28-15*p,35-15*p)
 }
 function showcase(g,k){
  let p=g.ease(k)
  slab(g,0,-2.46,25,8.72,1.45)
  slab(g,0,4.62,25.1,5.49,.01)
  steps(g,0,6.25,7.37,.01,1.45,4.51,10)
  arch(g,0,-5.88,1.47,24.6,6.81)
  for(const s of both){
   const x=s*5.55,cy=-1.67
   g.block(x,cy,9.27,4.26,1.45,.47,g.light,g.medium,.51)
   g.block(x,cy,8.39,3.78,1.92,.19,g.medium,g.deep,.49)
   wall(g,x,-3.54,2.12,8.26,3.1,1,true)
   for(const u of both){
    g.pen([[x+3.98*u,-3.54,5.17],[x+3.98*u,.14,5.17],[x+3.98*u,.14,2.12]],'#abf2ffc0',1)
    glow(g,[x+u*1.91,cy,2.12],[x+u*1.91,cy,3.21],warm,1.2)
   }
   glow(g,[x-3.98,.14,5.17],[x+3.98,.14,5.17],ice,.92)
   g.block(x-s*.94,cy,3.21,1.35,3.06,1.12,g.aqua,g.dark,.25,ice,.84)
   g.block(x-s*2.79,cy,1.2,1.61,2.84,1.63,g.medium,g.dark,.29,ice,.75)
   range(6,i=>{
    let xx=x+s*(-1.98+i*.43)
    g.block(xx,cy,.18,1.47,3.01,1.33,g.aqua,g.medium,.04)
    glow(g,[xx,cy+.78,3.07],[xx,cy+.78,4.29],warm,.92)
   })
   for(const v of both){
    g.block(x+1.92*s,cy+.37*v,3.45,.39,3.38,.37,g.medium,g.deep,.07)
    g.block(x+3.22*s,cy+.37*v,.52,.51,3.29,.55,ice,g.medium,.04)
   }
  }
  letters(g,'HD',0,-5.76,6.4,2.53,1.21)
  g.tag([-5.5,-1.66,4.01],'舰载武器','Ship weapons',1)
  g.tag([5.5,-1.7,3.9],'展柜','Display cases')
  g.road([[0,7.11,.14],[0,6.3,.14],[0,1.79,1.58],[-4.72,.94,1.58]],gold,g.ease(k*1.31))
  g.view(-24+35*p,13+9*p)
 }
 function pipe(g,x,y,z,len,rad,col){
  const panel=(dx)=>g.ring(0,0,rad,rad,10).map(([u,v])=>[x+dx,y+u,z+v])
  const a=panel(-len/2),b=panel(len/2)
  range(10,i=>g.plate([a[i],b[i],b[(i+1)%10],a[(i+1)%10]],i%2?'#699fb318':'#829fcb2c',col,.51))
  range(5,i=>{let r=panel(len*(i-2)/4);g.pen([...r,r[0]],ice,.98)})
 }
 function walkway(g,k){
  const p=g.ease(k)
  slab(g,0,0,34.92,14.6)
  slab(g,-11.3,3.77,10.8,6.1,3.23)
  steps(g,-4.21,3.56,3.89,0,3.21,5.71,15)
  slab(g,-7.32,-1.75,6.47,1.78,3.23,.13)
  slab(g,-10.51,.23,2.18,3.73,3.23,.11)
  for(const s of both){
   truss(g,-11.29+s*4.91,5.21,0,3.21,.69)
   const x=s*14.82
   g.block(x,-5.47,4.54,2.99,0,6.71,g.medium,g.dark,.34)
   range(6,j=>glow(g,[x-1.98,-3.89,.59+j*.91],[x+1.94,-3.89,.59+j*.91],j%2?'#b6e6ff8a':warm,.86))
   truss(g,11.64*s,-6.33,0,7.32,.77)
  }
  slab(g,-2.84,5.77,7.26,2.17,3.24,.28)
  range(5,i=>{glow(g,[-6.1+i*1.66,6.77,3.26],[-6.1+i*1.66,6.77,4.11],pale,.93)})
  glow(g,[-6.13,6.77,4.11],[.55,6.77,4.11],ice,1.29)
  pipe(g,0,-5.56,7.22,31,.29,'#92d6fd89')
  pipe(g,0,-5.41,6.46,31,.23,'#b9995e8b')
  const x=5.25
  g.block(x,-5.19,12.01,2.49,.01,5.68,g.aqua,g.dark,.41)
  for(const s of both){
   g.block(x+1.04*s,-3.79,2,.36,.01,3.46,g.medium,g.dark,.07)
   wall(g,x+3.78*s,-3.78,.42,2.41,2.66,3,true)
   g.block(x+s*2.24,-3.66,.33,.53,0,3.72,ice,g.dark)
  }
  g.pen([[x-2.17,-3.34,.14],[x-2.17,-3.34,3.68],[x+2.17,-3.34,3.68],[x+2.17,-3.34,.14]],warm,1.95)
  const logo=g.ring(0,0,.96,.88,6,Math.PI/6).map(([u,v])=>[x-3.81+u,-3.42,4.78+v])
  g.pen([...logo,logo[0]],warm,2.15)
  letters(g,'TAMMANY',x+1.01,-3.52,4.97,6.79,.67,pale)
  glow(g,[x-2.28,-3.52,4.45],[x+1.31,-3.52,4.45],warm,1.12)
  g.road([[-13,4.53,3.44],[-10.51,4.53,3.44],[-10.51,-1.86,3.44],[-4.21,-1.86,3.44],[-4.21,3.68,.18],[2.04,3.68,.18],[x,-1.28,.18],[x,-3.18,.18]],gold,g.ease(k*1.32))
  g.tag([-11.38,4.16,3.28],'工人区连廊','Workers’ District')
  g.tag([x,-3.42,4.83],'塔曼尼父子店','Tammany and Sons',1)
  g.view(18-31*p,24-8*p)
 }
 function gear(g,k){
  const p=g.ease(k)
  slab(g,0,0,24.2,10.08)
  wall(g,0,-4.68,.01,23.47,5.79,12)
  pipe(g,.1,-4.31,6.39,23.77,.24,'#a8e0ff99')
  for(const y of [1.49,3.28]){
   g.block(-6.75,-3.24,9.44,2.11,y-.13,.16,g.aqua,g.dark,.06)
   range(4,i=>{
    const x=-10.01+i*2.17
    g.disc(x,-3.07,.58,y,.34,g.medium,g.dark,.53,8,ice,1.19)
    g.disc(x,-3.07,.73,y+.34,.74,ice,g.medium,.61,8,ice,.68)
    g.plate([[x-.48,-2.45,y+.34],[x+.48,-2.45,y+.34],[x+.42,-2.53,y+.83],[x-.42,-2.53,y+.83]],'#09426cb4',i===1?warm:pale,1)
   })
  }
  for(let i=0;i<3;i++){
   const x=1.02+3.88*i
   g.block(x,-3.57,.19,1.32,0,4.45,ice,g.medium)
   g.block(x,-2.62,1.44,1.04,1.52,.48,g.medium,g.deep,.15)
   g.block(x,-2.62,1.48,1.19,2.03,1.75,g.aqua,g.dark,.21,ice,1.49)
   for(const s of both){
    g.block(x+1.14*s,-2.62,.91,1.42,2.97,.91,g.medium,g.dark,.23,ice,.8)
    g.pen([[x+1.05*s,-1.88,3.59],[x+.66*s,-1.79,3.26],[x,-1.77,2.83]],warm,1.3)
   }
  }
  kiosk(g,8,2.97,0,1.69,true)
  g.block(-2.22,2.37,8.28,2.41,0,1.32,g.medium,g.dark,.39)
  g.block(-2.22,2.37,8.59,2.62,1.32,.16,ice,g.medium,.33)
  range(3,i=>{
   let x=-5+i*2.63
   g.block(x,2.3,1.47,.67,1.48,.67,g.aqua,g.dark,.13)
   g.block(x-.37,2.3,.44,1.52,1.49,.42,g.medium,g.deep,.05)
   glow(g,[x+.25,2.66,1.81],[x+.84,2.66,1.81],warm,1.14)
  })
  g.tag([-8.12,-2.68,3.56],'头盔','Helmets')
  g.tag([-2.21,2.34,1.72],'多功能工具','Multi-tools',1)
  g.tag([5.23,-2.47,3.62],'护甲','Armour')
  g.view(-17+30*p,10+8*p)
 }
 function supplies(g,k){
  const p=g.ease(k)
  slab(g,0,0,21.8,9.78)
  g.block(-4.12,-1.35,11.19,3.59,0,1.91,g.medium,g.deep,.25)
  g.block(-4.12,-1.35,11.56,3.81,1.91,.25,ice,g.dark,.25)
  for(const h of both)truss(g,-4.12+h*5.52,-2.7,0,6.35,.52)
  g.block(-4.12,-2.17,11.91,1.56,6.07,.29,g.aqua,g.medium,.1)
  glow(g,[-9.86,-1.36,6.1],[1.57,-1.36,6.1],warm,2.14)
  kiosk(g,-7.72,-.73,2.16,1.27,false)
  for(let i=0;i<4;i++){
   const x=-5.61+i*.91
   g.disc(x,-.66,.31,2.16,.89,g.aqua,g.medium,.31,9)
   g.disc(x,-.66,.31,3.05,.25,ice,g.medium,.31,9,ice,.46)
   g.disc(x,-.66,.139,3.3,.19,ice,g.medium,.14,8)
   g.ellipse(x,-.66,2.65,.32,.32,warm,1,10)
  }
  range(3,i=>g.block(-.59,-.98,2.19,.78,2.17+i*.26,.23,g.aqua,g.medium,.1,ice,.96))
  for(const s of both){
   const x=5.83,y=2.23*s
   g.disc(x,y,.31,0,1.31,g.aqua,g.medium,.31,10)
   g.disc(x,y,1.79,1.31,.19,g.aqua,g.dark,1.51,18)
   for(const u of both){
    g.disc(x+2.21*u,y,.19,0,.77,g.medium,g.deep,.19,8)
    g.disc(x+2.21*u,y,.62,.77,.26,g.aqua,g.dark,.59,10)
   }
  }
  g.tag([-4.31,-.69,3.09],'看看柜台','Check the counter',1)
  g.tag([5.83,2.23,1.39],'店外餐桌','Tables outside')
  g.road([[6.44,4.33,.16],[2.84,3.66,.16],[-2.24,3.66,.16],[-4.35,1.42,.16]],gold,g.ease(k*1.13))
  g.view(22-29*p,21-5*p)
 }
 function bar(g,k){
  const a=g.ease(k)
  slab(g,0,0,23.1,11.8)
  wall(g,.01,-5.36,.08,22.09,5.41,10)
  pipe(g,.08,-4.82,6.81,21.88,.16,'#92d6fd96')
  for(const s of both)truss(g,s*10.17,-4.59,0,6.91,.71)
  const bar=g.rect(1.8,-.56,14.37,4.8,1.57)
  g.shape(bar,.02,1.53,g.medium,g.dark)
  g.shape(g.rect(1.8,-.56,14.69,5.32,1.88),1.56,.23,ice,g.dark)
  g.pen([...bar,bar[0]],'rgba(236,104,188,.92)',2.3,1.6)
  range(8,i=>{
   const x=-3.3+1.44*i
   g.disc(x,3.41,.15,0,.9,g.aqua,g.medium,.15,7)
   g.disc(x,3.41,.54,.9,.21,g.light,g.dark,.54,10)
   g.disc(x,3.41,.43,.03,.11,g.medium,g.deep,.43,9)
  })
  for(const z of [2.59,3.97]){
   g.block(2.67,-4.49,12.89,1.11,z,.13,ice,g.medium,.06)
   range(14,i=>{const x=-3.18+i*.86;g.disc(x,-4.38,.18,z+.14,.58+i%3*.1,g.aqua,g.deep,.18,6,ice,.81)})
   glow(g,[-3.56,-3.87,z+.07],[8.98,-3.87,z+.07],'rgba(236,126,180,.9)',1.71)
  }
  for(const r of [1.8,2.14]){
   const pts=g.ring(0,0,r,r,32).map(([x,z])=>[x-7.12,-4.15,z+3.96])
   g.pen([...pts,pts[0]],'rgba(255,96,136,.96)',2.15)
  }
  letters(g,'M&V',-7.12,-4.11,3.96,2.66,.98,pale)
  g.halo([-7.15,-4.15,4],'#ff5286',8.34)
  g.tag([-7.15,-4.15,4],'霓虹招牌','Neon sign',1)
  g.tag([2.38,1.16,1.78],'吧台','Bar counter')
  g.view(-22+19*a,12+12*a)
 }
 function plaza(g,k){
  const p=g.ease(k)
  slab(g,0,-.21,34,13.97)
  for(const s of both){
   const x=12.6*s
   g.block(x,-3.45,7.63,5.32,0,4.36,g.medium,g.dark,.31)
   arch(g,x,-.65,.03,6.95,4.23)
   wall(g,x,-6.31,.1,7.23,4.19,5)
   const colour=s<0?steel:blue
   g.plate([[x-2.39,-.19,3.23],[x+2.39,-.19,3.23],[x+2.39,-.19,3.97],[x-2.39,-.19,3.97]],colour+'7d',colour,1.24)
  }
  g.block(1,-4.94,8.82,3.77,0,7.92,g.medium,g.deep,.23)
  range(4,i=>{
   g.block(1,-2.87,9.02,.73,i*1.7+1.03,.15,g.aqua,g.medium,.08)
   range(6,j=>glow(g,[j*1.42-2.92,-2.97,i*1.7+1.44],[j*1.42-2.12,-2.97,i*1.7+1.44],j%3===1?warm:'#9ae2ffd2',1.25))
  })
  pipe(g,.01,-1.32,5.71,29.32,.23,'#92d6fd9c')
  pipe(g,.01,-1.63,6.28,29.32,.18,'#92d6fd92')
  for(const x of [-5,6.8])truss(g,x,-1.51,.01,6.5,.59)
  for(const y of [1.68,5.4]){
   for(let j=0;j<3;j++)g.block((j-1)*5.42,y,4.81,.86,.02,.47,g.medium,g.dark,.16)
  }
  g.road([[-12.6,-.51,.21],[-12.6,2.11,.21],[-9.27,3.58,.21],[9.24,3.58,.21],[12.6,2.11,.21],[12.6,-.51,.21]],gold,g.ease(k*1.25))
  g.tag([-12.6,-.19,3.63],'利夫斯登站','Leavsden Station')
  g.tag([1,-2.76,4.21],'十九号公寓','L19 Residences',1)
  g.tag([12.6,-.19,3.63],'地铁中心','Metro Center',2)
  g.view(-17+25*p,35-13*p)
 }
 const tour=cityProgramme(gold,'#4e91b0',false,[
  [['特萨空港','Teasa Spaceport'],['洛维尔','Lorville'],[
   [3.1,'看见城里那栋大楼了吗','See that tower over the city?'],
   [3.4,'那是赫斯顿总部　咱们先逛空港','That’s Hurston HQ. Let’s start at the port.']
  ],(g,s,k)=>airfield(g,k)],
  [['机库到展厅','Hangars to showroom'],['空港大厅','Terminal hall'],[
   [3.1,'出机库电梯　看到租船终端右转','Leave the hangar lift. Turn right at Rentals.'],
   [3.3,'到便利店再右转　就是新交易','Right again by Kel-To. There’s New Deal.']
  ],(g,s,k)=>route(g,k)],
  [['新交易船展','New Deal'],['购船示意','Example purchase'],[
   [3.1,'中意哪艘　去终端上搜一搜','Pick a ship and look it up at the kiosk.'],
   [3.3,'展厅里没摆的也能在这儿查','It doesn’t have to be out on the floor.']
  ],(g,s,k)=>showroom(g,k)],
  [['安检到站台','Security to platforms'],['按线路选车','Choose a line'],[
   [3.2,'要去卖货　过了安检找绿线','Selling cargo? Look for green past security.'],
   [3.2,'看准商务线　蓝线去的是工人区','Take Commerce. Blue goes to the Workers’ District.']
  ],(g,s,k)=>customs(g,k)],
  [['商务线','Commerce Line'],['中央商务区','Central Business District'],[
   [3.1,'刚才那栋大楼越来越近了','There’s that tower again. Closer now.'],
   [3.3,'到中央车站下车　往纪念堂走','Get off at Central Station and head to Memorial Hall.']
  ],(g,s,k)=>rail(g,k,0)],
  [['赫斯顿纪念堂','Hurston Memorial Hall'],['面对雕像','Facing the statue'],[
   [3.2,'面对雕像　左边是商品交易所','Face the statue. Transfers is on your left.'],
   [3.2,'右边那条路通往武器展厅','The path on your right leads to the weapons showroom.']
  ],(g,s,k)=>memorial(g,k)],
  [['商品交易所','Transfers Commodity Exchange'],['交易大厅','Trading floor'],[
   [3.2,'卖货就认准交易所的英文招牌','Follow the sign that says Transfers.'],
   [3.4,'点开终端　先看清货存在哪儿','At the kiosk, check where your cargo is stored.']
  ],(g,s,k)=>exchange(g,k)],
  [['赫斯顿动力展厅','Hurston Dynamics Showcase'],['舰船装备','Ship equipment'],[
   [3.3,'回到雕像前　这次往右走','Back at the statue, take the right-hand branch.'],
   [3.2,'给船挑炮　先对一下挂点尺寸','Check your hardpoint size before you buy a gun.']
  ],(g,s,k)=>showcase(g,k)],
  [['中央线','Central Line'],['前往工人区','To the Workers’ District'],[
   [3.2,'回中央车站　这趟换乘中央线','Back at Central Station, take the Central Line.'],
   [3.4,'到利夫斯登站下　咱们去挑护甲','Get off at Leavsden Station. Let’s find some armour.']
  ],(g,s,k)=>rail(g,k,1)],
  [['工人区步行段','Walk through the district'],['两站之间','Between stations'],[
   [3.2,'出站走进广场　找十九号公寓','Walk into the square and look for L19.'],
   [3.4,'记住地铁中心　回空港去那儿坐车','Remember Metro Center. That’s your ride back.']
  ],(g,s,k)=>plaza(g,k)],
  [['塔曼尼父子店','Tammany and Sons'],['工人区连廊','Workers’ walkways'],[
   [3.2,'站在连廊上　往下看一眼','Take a look down from the walkway.'],
   [3.1,'六角招牌下面就是店门','The shop’s under that hexagonal sign.']
  ],(g,s,k)=>walkway(g,k)],
  [['随身装备','Personal gear'],['店内陈列','Shop displays'],[
   [3.3,'头盔和护甲都能在这儿挑','You can pick up a helmet and armour here.'],
   [3.1,'缺把多功能工具也顺手看看','Need a multi-tool? Check here too.']
  ],(g,s,k)=>gear(g,k)],
  [['补给','Supplies'],['柜台和餐桌','Counter and tables'],[
   [3.2,'肚子饿了　先看看店里柜台','Hungry? Check the shop counter first.'],
   [3.3,'没找到　空港还有家便利店','Nothing there? Try Kel-To at the spaceport.']
  ],(g,s,k)=>supplies(g,k)],
  [['工人区酒吧','MacIntyre & Victor’s Bar'],['生产区','Production Quad'],[
   [3.3,'跟朋友碰头　去生产区找酒吧','Meeting friends? Head to the Production Quad.'],
   [3.1,'认准那圈霓虹灯　里面见','Look for the neon ring at M&V. Meet you inside.']
  ],(g,s,k)=>bar(g,k)],
  [['空港线','Spaceport Line'],['返回特萨','Back to Teasa'],[
   [3.4,'回程走到地铁中心　别去利夫斯登','Walk to Metro Center this time, not Leavsden.'],
   [3.1,'跟着蓝线走　直达特萨空港','Follow the blue line straight to Teasa.']
  ],(g,s,k)=>rail(g,k,2)],
  [['取船回机库','Back to the hangars'],['特萨空港','Teasa Spaceport'],[
   [3.3,'过了安检上台阶　终端就在窗前','Go up the steps past security to the kiosks by the windows.'],
   [3.2,'取好船　记下机库号再进电梯','Call your ship and check the hangar number before the lift.']
  ],(g,s,k)=>lobby(g,k)]
 ])
 return {...tour,draw(c,t,a){
  if(!craft&&a.dealerHull&&t>=12.8&&t<20)craft=a.dealerHull('prospector')
  tour.draw(c,t,a)
 }}
}
// microTech • New Babbage. Procedural guide, no copied meshes, map art or textures.
// The shore, linked domes and signposted paths are landmarks, not world geometry.
// References: starcitizen.tools/New_Babbage and /MT_Metroloop, RSI 360048403193,
// Star Docs /topics/ships/loading-ground-vehicles, RSI community CrTihWXGczQvW.
function babbageFilm(){
 const pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin
 const ice='#98e9ff',blue='#5caafd',snow='#edfcff',sage='#73ffe0',ink='#15345a',slate='#285c83'
 const lit='rgba(203,248,255,.88)',milk='rgba(189,232,255,.40)',lime='rgba(124,255,213,.92)',honey='rgba(255,206,137,.98)'
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
 const arc=(x,y,r,z,a=0,b=tau,n=44)=>seq(n+1,i=>[x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n),z])
 const polar=(x,y,r,d,z)=>[x+r*cos(d),y+r*sin(d),z]
 const bounds=(g,x,y,w,d,z,h)=>[...g.rect(x,y,w,d).map(a=>[...a,z]),...g.rect(x,y,w,d).map(a=>[...a,z+h])]
 const stamp=(g,map,p,word,hue=ice,width=144)=>{
  const [x,y]=map(p),k=g.tscale*(g.tall?1.2:1),w=width*k
  if(y<g.off+g.hh*.125||y>g.off+g.hh*.79)return
  const {c}=g
  c.save()
  g.raw(x-w*.5,y-10*k,w,20*k,g.blend(x,y-10*k,x,y+10*k,'#07192be0','#06142aec'))
  g.stroke([[x-w*.5,y+10*k],[x+w*.5,y+10*k]],hue+'bf',k)
  g.drawText(word,x,y,14.5*k,hue,'center',w-7*k,680)
  c.restore()
 }
 // Fixed seeds and a slow drift avoid popping at the cut. Only exteriors get flurries.
 function sky(g,t,steady,flakes=true){
  const {ww,hh,off,pad,tscale:k}=g
  const d=steady?0:t
  for(let j=0;j<9;j++){
   let h=off+hh*(.215+j*.008),y=h+hh*.045*cos(d*.21)
   const line=seq(48,i=>[pad+i/47*ww,y+hh*(.059*cos(.12*i+.17*d)-.04*sin(.32*i-.14*d+j*.11))])
   g.stroke(line,j%3?'#85dfff0a':'#84ecdb11',3*k)
  }
  if(flakes)for(let j=1;j<123;j++){
   const y=off+hh*(.132+((j*.58831+d*(.024+j%7*.0039))%1)*.676)
   const x=pad+ww*((j*.38196+d*.012+.01*sin(d*.3+j)+1)%1)
   g.raw(x,y,(1+(j%4)*.39)*k,1.32*k,j%7?'#cceafd64':'#eeffffac')
  }
 }
 // A cutaway of the oculus and meridians leaves the concourse readable below.
 function vault(g,x,y,r,z,h,open=false,count=24,finish=1){
  const seg=open?5:6,point=(d,k)=>{
   const angle=k*1.40
   return [x+cos(d)*r*cos(angle),y+sin(d)*r*cos(angle),z+h*sin(angle)]
  }
  for(let j=0;j<count;j++){
   const a=tau*j/count,b=tau*(j+1)/count
   const far=sin((a+b)*.5)<0
   if(open&&!far)continue
   for(let k=0;k<seg;k++){
    const l=k/seg,m=(k+1)/seg
    const pts=[point(a,l),point(b,l),point(b,m),point(a,m)]
    g.plate(pts,far?(j%4?'#6baed70a':'#c4ecff11'):'#72beef08',far?'#87dcfa4d':'#b2eaff32',.68)
    if((j+k)%2===0)g.pen([pts[1],pts[3]],far?'#b8ebff63':'#d0edff34',.64)
   }
   const edge=seq(seg+1,k=>point(a,k/seg))
   g.pen(edge,j%3?milk:far?lit:'rgba(193,233,255,.63)',(j%3?.94:2.18)*finish)
   if(j%3===0){
    g.pen(seq(seg+1,k=>point(a+.021,k/seg)),milk,finish)
    g.halo(edge[0],ice,2.7*finish)
   }
  }
  g.pen(arc(x,y,r,z,open?pi:0,tau),milk,2.4)
  g.ellipse(x,y,z+h*.985,r*.169,r*.169,lit,2.1*finish)
  g.ellipse(x,y,z+h*.958,r*.182,r*.182,milk,1.8*finish)
 }
 function base(g,x,y,r,z=0){
  g.disc(x,y,r*.965,z-r*.143,r*.086,blue,slate,r*.965,34,null,1.04)
  g.disc(x,y,r,z-r*.04,r*.045,snow,blue,r,42)
  for(const [f,b,w] of [[.974,lit,1.6],[.816,milk,1.4],[.646,milk,.9]])
   g.ellipse(x,y,z+.12,r*f,r*f,b,w)
  for(let i=0;i<36;i++){
   let a=i*tau/36
   g.pen([polar(x,y,r*.83,a,z+.22),polar(x,y,r*.952,a,z+.22)],i%3?milk:lit,i%3?.54:1.4)
  }
 }
 function gallery(g,x,y,r,a,b,z,h,glow=lit,w=9){
  const frames=Math.max(4,Math.floor((b-a)*r/6))
  const p=(j,rad,k)=>polar(x,y,rad,a+(b-a)*j/frames,k)
  for(let j=0;j<frames;j++){
   const back=[p(j,r,z),p(j+1,r,z),p(j+1,r,z+h),p(j,r,z+h)]
   g.plate(back,j%3?'#75bcec25':'#91eeff32','#a6e9ff58',.75)
   g.plate([back[2],back[3],p(j,r-w,z+h),p(j+1,r-w,z+h)],'#96ddff2e','#96ddff57',.7)
   if(j%2===0)g.pen([p(j,r-w,z),p(j,r-w,z+h)],milk,1.2)
  }
  for(const [height,c,sw] of [[.03,glow,1.9],[.82,milk,1],[1,glow,2.3]])g.pen(arc(x,y,r-w,z+height*h,a,b,frames),c,sw)
 }
 function palm(g,x,y,h,phase=0){
  const top=[x+.062*h,y,h]
  g.pen([[x,y,.1],[x-.022*h,y,.39*h],top],lit,1.95)
  for(let i=0;i<10;i++){
   const a=i*tau/10+phase,r=h*(i%2?.6:.48)
   const q=seq(8,j=>[top[0]+cos(a)*r*j/7,top[1]+sin(a)*r*j/7,h+h*(.25*sin(j*.62)-.086*j/7)])
   g.pen(q,i%3?lime:lit,1.16)
   for(let j=1;j<6;j+=2)for(const side of [-1,1])
    g.pen([q[j],[q[j+1][0]+sin(a)*side*r*.16,q[j+1][1]-cos(a)*side*r*.16,q[j+1][2]-.115*h]],'rgba(115,239,228,.55)',.8)
  }
  g.disc(x,y,.163*h,.1,.052*h,sage,ink)
 }
 function ridge(g,x,r,y,height,seed){
  const n=22,d=(r-x)/n
  const band=seq(n+1,i=>{const f=i/n,z=height*(.22+.78*sin(pi*f))*(.91+.26*cos(i*.41+seed)+.11*cos(i*1.99-seed));return [x+i*d,y+cos(i*.62+seed)*2.3,z]})
  for(let j=0;j<n;j++){
   const a=band[j],b=band[j+1],foot=[x+(j+cos(j*1.64))*d,y+15,-2]
   const tip=v=>[v[0]+.25*(foot[0]-v[0]),v[1]+.25*(foot[1]-v[1]),v[2]*.79]
   g.plate([a,b,foot],j%2?'#5193c628':'#78c6f038','#92ddff35')
   g.plate([a,b,tip(b),tip(a)],'#b4e3ff3d','#a7dfff44',.68)
   if(j)g.plate([a,foot,[x+(j-1+cos((j-1)*1.64))*d,y+15,-2]],'#3678ab2d','#84d6fa2b')
  }
  g.pen(band,milk,1.15)
 }
 function bridge(g,a,b,width,z,depth=8){
  const dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.hypot(dx,dy)
  const pt=(p,j,h)=>[a[0]+dx*p-j*width*dy/dist,a[1]+dy*p+j*width*dx/dist,z+h]
  g.girder(a,b,width*1.14,z-1.95,1.9,ice,slate)
  for(const sign of [-.5,.5]){
   g.plate([pt(0,sign,0),pt(1,sign,0),pt(1,sign,depth*.8),pt(0,sign,depth*.8)],'#82e7ff14',milk)
   g.pen([pt(0,sign,.7),pt(1,sign,.7)],lit,1.3)
   g.pen([pt(0,sign*.73,depth),pt(1,sign*.73,depth)],milk,1.6)
  }
  const n=Math.max(4,Math.ceil(dist/(width*.65)))
  for(let j=0;j<=n;j++){
   const f=j/n
   g.pen([pt(f,-.52,0),pt(f,-.52,depth*.63),pt(f,-.4,depth),pt(f,.4,depth),pt(f,.52,depth*.63),pt(f,.52,0)],j%3===0?lit:milk,1.2)
  }
 }
 function transit(g,age,p,t,still){
  if(still)p=1
  sky(g,t,still)
  // Chiselled cliffs on the spaceport shore. Far bank sits below the city skyline.
  ridge(g,-128,-65,-19,20,1)
  ridge(g,-126,-76,-11,12,4)
  for(let j=0;j<13;j++){
   const x=45+j*6.56,y=-23+cos(j*.73)*8,r=3.25+1.28*(j%3),h=13+25*(.55+.45*cos(2.34*j))
   g.taperTower(x,y,r*1.47,r*1.15,-.5,h,j%3?ice:blue,.23)
   if(j%4===2){
    g.pen([[x,y,h-2],[x,y,h+5]],lit,1.2)
    g.halo([x,y,h+5],ice,2.6)
   }
  }
  for(let j=-4;j<6;j++){
   const vs=seq(25,i=>[i*5-60,3.7*j+5*sin(i*.24+.5*j),-2])
   g.pen(vs,'#a1deff55',1)
  }
  for(const x of [-107,-85]){
   g.block(x,7,24,16,0,6,snow,slate,3,null,.83)
   g.block(x,6,19,9,6,3,ice,blue,2)
   for(let i=0;i<4;i++){
    g.block(x+i*4-6,12,3,6,7.5,1.1,snow,slate,.3)
    g.halo([x+i*4-6,15,8.6],ice,2.4)
   }
  }
  g.disc(-94,1,3.1,7.6,15,ice,ink,3.1,9,null,.72)
  g.disc(-94,1,3.5,21.8,3.5,snow,blue,3.5,9,null,1.42)
  g.pen([[-94,1,25],[-94,1,29]],lit,1.35)
  for(const [x,y,r] of [[57,1,17],[82,9,12],[114,8,10]]){
   base(g,x,y,r,4)
   vault(g,x,y,r,4,r*.77,false,15,.73)
  }
  bridge(g,[91,8],[106,8],4.7,4,3.5)
  const track=u=>[-85+u*165,11-6*sin(u*pi*1.7),5.2+1.05*sin(u*pi)]
  const route=seq(51,i=>track(i/50))
  for(const d of [-1.6,1.6]){
   g.pen(route.map(([x,y,z])=>[x,y+d,z]),lit,1.9)
   g.pen(route.map(([x,y,z])=>[x,y+d,z-1.55]),milk,1.4)
  }
  for(let i=1;i<13;i++){
   const [x,y,z]=track(i/13)
   g.block(x,y,1.4,2,-2,z,snow,slate,.3)
   g.pen([[x,y-2,z],[x,y,z-3],[x,y+2,z]],lit,1.45)
  }
  const q=g.ease(p*1.1),[x,y,z]=track(.03+.93*q)
  g.block(x,y,12.5,3,z,2.8,snow,blue,1.43,null,.9)
  g.pen([[x-5,y+1.51,z+1.2],[x+5,y+1.51,z+1.2]],honey,2.2)
  g.halo([x+5.9,y,z+1.42],snow,5)
  g.road(route.map(([x,y,z])=>[x,y,z+.08]),g.amber,q,2.75)
  g.tag([-98,9,9],'星际空港','NBIS Terminal')
  g.tag(track(.52),'环线列车','Metroloop',2)
  g.tag([82,15,9],'公共区','The Commons',1)
  const m=g.view(g.tall?-45+12*q:-7+g.ease(p)*13,g.tall?38:21+5*g.ease(p),bounds(g,0,0,260,47,-2,44),{zoom:g.tall?.99:.998})
  stamp(g,m,[-5,7,21],'MT  METROLOOP',ice,143)
 }
 function domes(g,age,p,t,still){
  if(still)p=1
  sky(g,t,still)
  for(let i=0;i<18;i++){
   const x=-81+i*9.5,y=-46-5*cos(i*3),w=4+i%3
   g.taperTower(x,y,w,w*1.2,-1,6+(.5+.5*sin(i*1.83))*15,blue)
  }
  // The Plaza shares its shell with the smaller Commons bowl. The far dome is reached by skybridge.
  for(const [x,y,r] of [[-52,-4,36],[.5,1,25],[76,1,23]]){
   base(g,x,y,r,4)
   vault(g,x,y,r,4,r*.77,false,24)
   for(let j=0;j<9;j++){
    let a=-2.99+j*.32
    const [u,v]=polar(x,y,r*.78,a,0)
    g.nodes([u,v,4],r*.079,j,16)
   }
  }
  bridge(g,[22,1],[54,1],9,3,6)
  for(const sign of [-1,1]){
   const x=33+sign*6.7
   g.block(x,11,11.52,19,-1,6,ice,slate,2.3)
   g.plate([[x-5,19,3],[x+5,19,3],[x+7,34,-3],[x-7,34,-3]],'#9ddfff23',milk)
   g.pen([[x-5,20,1],[x-5,20,4],[x+5,20,4],[x+5,20,1]],lit,1.5)
  }
  g.pen([[-26,38,1],[-9,26,1],[-7,20,1]],lit,2)
  g.road([[-9,24,2],[-9,16,4],[0,12,4],[9,8,4],[14,1,4],[33,1,4],[54,1,4],[64,1,4]],g.amber,g.ease((p-.37)*1.85),2.7)
  g.road([[-9,16,4],[-14,9,4],[-14,1,4],[-28,-2,4],[-45,-2,4]],sage,g.ease(p*1.95),2.6)
  g.tag([-49,-4,21],'商业广场','The Plaza',2)
  g.tag([0,3,14],'公共区主馆','The Commons')
  g.tag([76,1,14],'休闲长廊','The Promenade',1)
  g.view(g.tall?-37+10*g.ease(p):-5+g.ease(p)*17,g.tall?44:22+g.ease(p)*9,bounds(g,0,0,204,70,-2,30),{zoom:g.tall?1.09:1.15})
 }
 function commons(g,age,p,t,still){
  if(still)p=1
  const k=g.ease(p)
  sky(g,t,still,false)
  base(g,0,0,65)
  vault(g,0,0,65,1,38,true,30)
  gallery(g,0,0,62,pi*1.04,pi*1.43,.16,9.5)
  gallery(g,0,0,62,pi*1.57,pi*1.96,.16,9.5)
  g.block(0,0,74,37,.25,1.02,ice,slate,12)
  g.plate(g.rect(0,0,72,35,12).map(a=>[...a,1.43]),'#39f4c327',lime)
  // Yoga mats and planted seating edges make the exit from Metroloop recognisable.
  for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
   const x=i*11,y=j*9.4
   g.plate(g.rect(x,y,4.1,7,.5).map(a=>[...a,1.58]),(i+j)%2?'#67e8ea6d':'#9b9eed94',milk)
  }
  for(let s of [-1,1]){
   for(let j=0;j<4;j++){
    const x=s*(14+j*8.8),y=-35+j*2.7
    g.disc(x,y,3.7,.3,1.7,blue,ice)
    g.nodes([x,y,2],5+j*.51,294+j+153*s,66)
   }
   g.pen([[s*63,-10,.4],[s*74,-10,.4],[s*74,-10,13],[s*63,-10,13]],lit,1.5)
   bridge(g,[s*58,0],[s*82,0],14,0,11)
   for(const q of [-1,1]){
    const x=s*45,y=q*20
    palm(g,x,y,q<0?18:11,s*3)
    g.block(s*29,q*25,17,2,.5,1.46,snow,slate,.93)
   }
  }
  for(let j=0;j<7;j++)g.block(0,36+j*2,16,2,-.6-j,.9,snow,slate,.2)
  g.road([[0,47,-5],[0,32,.5],[-31,32,.5],[-45,27,.5],[-52,15,.5],[-52,0,.5],[-73,0,.5]],g.amber,g.ease(p*1.33),3)
  g.road([[0,32,.5],[31,32,.5],[45,27,.5],[52,15,.5],[52,0,.5],[73,0,.5]],sage,g.ease((p-.37)*1.8),2.9)
  g.tag([-69,0,8],'去广场','To the Plaza',1)
  g.tag([1,2,1.5],'瑜伽草坪','Yoga lawn')
  g.tag([69,0,8],'去长廊','To the Promenade',2)
  const m=g.view(-15+19*k,21+9*k,bounds(g,0,0,171,99,-2,39),{zoom:g.tall?.96:1.11})
  stamp(g,m,[0,-35,20],'THE COMMONS',snow,135)
 }
 function plaza(g,age,p,t,still,equip=false){
  if(still)p=1
  const k=g.ease(p)
  sky(g,t,still,false)
  base(g,0,0,80)
  vault(g,0,0,80,.9,46,true,32)
  for(const [a,b] of [[pi*.91,pi*1.41],[pi*1.59,pi*2.09]]){
   gallery(g,0,0,78,a,b,.25,16.8)
   gallery(g,0,0,76,a,b,17.3,5,milk,6)
  }
  // The Factory Line occupies the central island. The illustrated
  // path passes its windows rather than crossing through the retail floor.
  g.disc(0,0,20,.23,1.1,snow,blue,20,44)
  g.disc(0,0,16,1.57,8,blue,slate,16,30,null,.88)
  g.disc(0,0,17,9.6,.8,snow,ice,17,40)
  g.ellipse(0,0,10.6,16,16,lit,2.5)
  for(let i=0;i<19;i++){
   const a=tau*i/19
   g.pen([polar(0,0,16,a,1.62),polar(0,0,14,a,9.65)],milk,1.19)
  }
  for(const j of [-1,1]){
   for(let k=0;k<4;k++){
    let x=j*(31+6*k),y=-36+7*k
    if(k%2)palm(g,x,y,13+k*2,k)
    else g.nodes([x,y,.44],6.5,51+k)
   }
   for(const i of [-1,1]){
    const x=j*(i<0?24:35),y=i*(i<0?45:23)
    g.block(x,y,13.6,3,.21,1.3,snow,ink,1)
    if(i>0)palm(g,x+3,y,11,j*4)
   }
   const b=j<0?pi:tau
   for(let u=0;u<6;u++)g.girder([j*(43+u*1.7),-11],[j*(43+u*1.7),11],1.66,.22,.41+u*.42,snow,blue)
   gallery(g,0,0,69,b-.25,b+.25,3,12.8,equip?(j<0?honey:lime):lit,14)
   g.pen([[j*55,-9,3],[j*55,-9,14],[j*55,9,14],[j*55,9,3]],equip?(j<0?honey:lime):milk,2.6)
  }
  // TDD entrance lies across the ring from the Commons link.
  for(let i=0;i<6;i++)g.block(0,-42-1.8*i,23+i*.38,1.72,.18,.5+i*.49,ice,slate)
  g.block(0,-62,40,19,.28,3.12,blue,slate,6.2)
  g.block(0,-70,38,2.7,3,12.6,ice,slate,.7)
  for(let s of [-1,1]){
   g.block(17*s,-62,1.5,15,3,12,ice,slate)
   for(let i=0;i<3;i++){
    const x=s*(5+i*4.2)
    g.block(x,-61,2,2,3.5,3.5,ice,slate,.3)
    g.plate([[x-1.5,-59.9,5.1],[x+1.5,-59.9,5.1],[x+1.5,-60.5,7.7],[x-1.5,-60.5,7.7]],'#9aeaffaa',lit)
   }
  }
  g.pen([[-16,-54,3],[-16,-54,16],[16,-54,16],[16,-54,3]],equip?milk:honey,2.45)
  g.ellipse(0,0,.65,34,34,milk,2.2)
  if(equip){
   for(let j=0;j<3;j++){
    const x=-61.5+j*2.83
    g.pen([[x,-5.75,5],[x,-3,7],[x,2.5,7],[x,8.1,7]],lit,2)
    g.block(x,0,2,5,5.8,1.6,snow,blue,.4)
   }
   for(let j=0;j<3;j++)g.disc(60,j*5-5,1.76,4,3.2,sage,blue)
   const path=sign=>[[0,61,.8],[0,34,.8],...arc(0,0,34,.8,pi*.5,sign<0?pi:0,13),[41*sign,0,.7],[54*sign,0,3.7],[58*sign,0,3.7]]
   g.road(path(1),sage,g.ease(p*2.18),3.25)
   g.road(path(-1),g.amber,g.ease((p-.4)*2.1),3.25)
   g.tag([-58,1,9],'舰船武器','CenterMass',1)
   g.tag([0,0,7],'微科直营店','The Factory Line')
   g.tag([58,1,9],'舰船配件','Omega Pro',2)
  }else{
   g.road([[0,62,.5],[0,34,.5],...arc(0,0,34,.5,pi*.5,pi*1.5,25),[0,-42,.5],[0,-53,3.7],[-5,-60,4]],g.amber,g.ease(p*1.55),3.1)
   g.tag([-8,-60,3],'贸易终端','TDD kiosks',1)
   g.tag([0,0,9],'微科直营店','The Factory Line',2)
   g.tag([0,58,.5],'公共区入口','From the Commons')
  }
  const yaw=equip?-14+17*k:20+13*k
  const camera=equip?bounds(g,0,-8,143,108,0,30):bounds(g,0,-7,120,108,0,28)
  const m=g.view(yaw,equip?24+9*k:30+8*k,camera,{zoom:equip?(g.tall?.92:1.02):(g.tall?.93:1.04)+k*.08,dy:-.014})
  if(equip){
   stamp(g,m,[-57,0,21],'CENTERMASS',g.amber,112)
   stamp(g,m,[57,0,21],'OMEGA PRO',sage,108)
  }else stamp(g,m,[0,-53,27],'TDD',g.amber,68)
 }
 function leisure(g,age,p,t,still){
  if(still)p=1
  const k=g.ease(p),spin=still?0:t*.134
  sky(g,t,still,false)
  base(g,0,0,62)
  vault(g,0,0,62,1,42,true,28)
  // From the Commons side of the bridge the bar is straight ahead.
  // On the plan the bridge meets Whammer's and Aparelli on the near side.
  bridge(g,[0,85],[0,52],10,1,7)
  for(const j of [-1,1]){
   let a=j<0?pi:tau,b=a-j*.81
   gallery(g,0,0,61,a-.69,a+.69,.22,10.6,'rgba(156,196,255,.82)',6)
   gallery(g,0,0,60,b-.35,b+.35,.47,9.2,j<0?lime:honey,13)
   for(let j=0;j<6;j++){
    const p0=polar(0,0,47,b-.25+j*.1,1.1)
    const p1=polar(0,0,52,b-.25+j*.1,1.1)
    g.pen([p0,p1,[p1[0],p1[1],8],[p0[0],p0[1],8],p0],milk,.91)
   }
   for(let i=0;i<4;i++){
    const [x,y]=polar(0,0,42,a+j*(i*.36-.4),0)
    palm(g,x,y,11.2+2*i,i+j)
   }
   for(let i=0;i<4;i++){
    const [x,y]=polar(0,0,27,a+j*(i*.5-.73),0)
    g.disc(x,y,3.8,.16,1.4,ice,blue)
    g.ellipse(x,y,1.65,3.42,3.42,'rgba(188,148,255,.80)',1.6)
   }
  }
  for(let i=0;i<5;i++){
   const x=sin(i*1.2)*15,y=-35-cos(i*2.4)*4,h=13+5*cos(i*3.6)
   g.shape(g.ring(x,y,5,5,6),0,h,snow,blue,null,.31,[i%2?4:-3,1.2])
   for(let a=0;a<4;a++){
    let z=h*(1-((still?.44:t*.45)+a*.239+i*.397)%1)
    g.pen([[x+a-1,y+4,z],[x+a-1,y+4,z+2]],milk,1.3)
   }
  }
  for(let i=0;i<3;i++){
   g.disc(0,0,18-i*3.2,.15+i*1.26,1.23,ice,blue,18-i*3.2,38)
   g.ellipse(0,0,1.5+i*1.26,17.92-i*3.2,17.92-i*3.2,i===1?'rgba(225,147,246,1)':lime,2.2)
  }
  for(let i=0;i<18;i++){
   const [x,y]=polar(0,0,13.63,tau*i/18,1)
   g.disc(x,y,.85,1.9,1.35,snow,blue)
  }
  for(let i=0;i<10;i++){
   const a=spin+i*pi/10
   const line=seq(37,j=>[12*cos(a)*cos(j*tau/36),12*sin(a)*cos(j*tau/36),20+12*sin(j*tau/36)])
   g.pen(line,i%3?'rgba(139,235,255,.46)':'rgba(218,155,255,.89)',1.15)
  }
  for(let j=-3;j<=3;j++)g.ellipse(0,0,20+3*j,Math.sqrt(144-9*j*j),Math.sqrt(144-9*j*j),j%2?milk:lit,1)
  g.halo([0,0,20],'#ad78ff',22)
  const a=[0,80,1.55],b=[0,53,1.55],d=[0,44,1.55]
  g.road([a,b,d,[-20,40,1],[-30,36,1]],sage,g.ease(p*1.8),2.8)
  g.road([d,[20,40,1],[30,36,1]],g.amber,g.ease((p-.35)*1.93),2.8)
  g.tag([-34,39,7],'服装店','Aparelli',2)
  g.tag([0,0,12],'沃利酒吧',"Wally’s")
  g.tag([34,39,7],'汉堡店',"Whammer’s",1)
  const m=g.view(-14+24*k,21+8*k,bounds(g,0,5,140,131,0,37),{zoom:g.tall?.94:1.09})
  stamp(g,m,[0,0,20],"WALLY’S",'#f6d0ff',88)
 }
 function station(g,age,p,t,still){
  if(still)p=1
  const k=g.ease(p)
  sky(g,t,still,false)
  // A low cutaway exposes the boarding side through the platform’s light gates.
  g.block(0,0,183,76,-5,5,ice,slate,9)
  g.block(0,-19,182,22,-4,4.4,ink,slate,4)
  for(const y of [-26,-20,-14,-8])g.pen([[-87,y,.9],[87,y,.9]],y===-8?honey:lit,1.5)
  for(let j=-8;j<=8;j++)g.pen([[10*j,-6,.1],[10*j,32,.1]],milk,.8)
  // Curving power feeds and parallel light bars above the platform.
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const x=s*(32+20*j)
    const arch=(w)=>seq(17,i=>[x+w,-2+26*cos(i*pi/16),2+31*sin(i*pi/16)])
    g.pen(arch(0),lit,1.45)
    g.pen(arch(2.7),milk,1.2)
    g.plate([...arch(0),...arch(2.7).reverse()],'#b4eeff23',milk)
    g.block(x,23,3,5,0,4,snow,slate,1)
   }
   for(let j=0;j<2;j++){
    g.pen([[s*29,-8+j*7,32],[s*76,-8+j*7,32]],lit,1.9)
   }
   g.block(51*s,17,28,7,.1,2.4,snow,blue,3)
   for(let i=-2;i<=2;i++)g.nodes([s*51+5*i,17,2.7],3.4+i*.4,251+13*s+i,28)
   g.block(64*s,30,12,3,.3,2.7,ice,slate,1.4)
  }
  const x=still?0:-51*(1-g.ease(p*2.1)),open=still?1:g.ease((p-.51)*3.2)
  g.block(x,-20,65,11,1.4,11.5,ice,blue,4.6,null,.9,[1,0])
  g.block(x,-20,59,9,13,1.5,snow,slate,3.2)
  for(const sign of [-1,1]){
   for(let i=1;i<=4;i++){
    const u=x+sign*(3.5+i*5.52)
    g.plate([[u-2,-13.91,6],[u+2,-13.91,6],[u+2,-14.46,11],[u-2,-14.46,11]],'#09253fda',lit)
    g.pen([[u-1.5,-13.8,7],[u+1.5,-13.8,7]],milk,1)
   }
   const d=x+sign*(1.75+3.61*open)
   g.block(d,-13.7,3.4,.75,1.7,10.5,snow,ink,.2)
   g.pen([[d-sign*1.55,-13,1.7],[d-sign*1.55,-13,12]],lit,1.5)
   g.pen([[x+sign*7,-14,4],[x+sign*28,-14,4]],lime,2)
   g.halo([x+sign*30,-15,5],ice,2.7)
  }
  for(let i=-3;i<=3;i++){
   const x=6.2+i*12.4
   g.block(x,11.4,2.8,10,.17,6.3,snow,slate,1.3,null,.83)
   g.plate([[x-1.16,16,5.3],[x+1.16,16,5.3],[x+1.16,14,7.1],[x-1.16,14,7.1]],'#66ffe1c4',lit)
   g.halo([x,14.2,7],sage,1.8)
  }
  g.block(0,-9,48,2.3,19.5,8,ink,slate,.6)
  for(const x of [-21,21])g.pen([[x,-9,20],[x,-9,3]],lit,1.5)
  g.road([[0,32,.4],[0,1,.4],[0,-10,1.25],[0,-18,2]],g.amber,g.ease((p-.21)*1.58),3)
  g.tag([-51,18,6],'航站楼','NBIS Terminal')
  g.tag([0,10,3],'乘车入口','Boarding',1)
  g.tag([25,-14,7],'公共区方向','To the Commons',2)
  const map=g.view(g.tall?-31+14*k:-20+12*k,g.tall?34-8*k:23-8*k,bounds(g,0,0,190,70,0,33),{zoom:g.tall?1.01:1.03})
  stamp(g,map,[0,-9,23.5],'THE COMMONS',sage,137)
 }
 function skywalk(g,age,p,t,still){
  if(still)p=1
  const k=g.ease(p),step=still?0:t
  sky(g,t,still,false)
  for(let j=0;j<18;j++){
   const x=j*10.4-85,y=-38+cos(j*2.86)*12,w=2.2+1.08*(j%5)
   g.taperTower(x,y,w,1.3*w,-17,18+12*(.5+.5*cos(1.8*j-.92)),blue)
  }
  for(const x of [-63,63]){
   g.disc(x,0,20,-3,4,ice,slate,20,28)
   vault(g,x,0,20,1,19,true,18)
   for(const j of [-1,1]){
    g.disc(x+4,j*10,3.6,1,2.2,ice,blue)
    g.nodes([x+4,j*10,3.1],4.9,71+x+j,41)
   }
  }
  bridge(g,[-49,0],[49,0],16,1,13)
  for(const j of [-1,1]){
   g.pen([[-48,j*5.5,1.3],[48,j*5.5,1.3]],lime,1.7)
   for(let i=-3;i<=3;i++){
    const d=i*13
    g.pen([[d-6.5,j*7.8,-1.7],[d,j*7.8,-5],[d+6.5,j*7.8,-1.7]],lit,1.15)
    g.halo([d,j*7.8,-2],ice,1.85)
   }
  }
  for(let i=0;i<13;i++){
   const x=-61+4*cos(i*1.37+step*.9),y=8+4*sin(i*2.91+step*.65),z=9+3.5*sin(.91*i+step*.77)
   g.pen([[x-.68,y,z+.37],[x,y,z],[x+.68,y,z+.48]],lime,1.17)
  }
  g.road([[-64,0,1.4],[-44,0,1.4],[43,0,1.4],[63,0,1.4]],g.amber,g.ease((p-.1)*1.27),3.1)
  g.tag([-64,0,4],'公共区','The Commons')
  g.tag([0,-3,11],'玻璃连桥','Skybridge',2)
  g.tag([64,0,5],'休闲长廊','Promenade',1)
  g.view(g.tall?-38+10*k:-17+26*k,g.tall?35:20+7*k,bounds(g,0,0,196,83,-16,37),{zoom:g.tall?1.01:1.05})
 }
 function kiosk(g,age,p,t,still){
  if(still)p=1
  const k=g.ease(p),q=still?0:.22*t
  sky(g,t,still,false)
  g.block(0,0,182,117,-4,4,ice,slate,12)
  g.block(0,-48,162,6,0,31,ice,slate,3)
  for(let j=-7;j<=7;j++)g.pen([[10*j,-44,.3],[10*j,53,.3]],milk,.7)
  for(let j=-5;j<=5;j++)g.pen([[-81,j*8,.3],[81,j*8,.3]],milk,.7)
  const panel=(u,v,glow)=>{
   g.plate([u(-1,0),u(1,0),u(1,1),u(-1,1)],'#09223bee',glow,1.8)
   for(let i=0;i<v;i++){
    const r=(i+.5)/v
    g.pen([u(-.92,r),u(-.57,r)],glow,1.4)
    for(let j=0;j<3;j++){
     const x=-.39+j*.46
     g.pen([u(x,r),u(x+.12+.21*(.5+.5*cos(i*4.83+j*2.18)),r)],j===1?milk:lit,1)
    }
   }
  }
  for(const s of [-1,1]){
   g.block(81*s,-12,4,78,0,42,blue,slate,1.6)
   g.block(71*s,-18,12,49,.1,4.2,snow,blue,2)
   for(let j=0;j<4;j++){
    g.nodes([s*71,-34+j*11.5,4.3],5.6,j*16+s*19,42)
    g.pen([[s*77,-41+j*19,0],[s*77,-41+j*19,39],[s*59,-41+j*19,54]],lit,1.5)
   }
   panel((u,v)=>[s*45+u*16,-32+u*s*6,11+v*31],11,lit)
   g.block(s*58,20,20,7,.5,3.5,ice,slate,2)
  }
  g.block(0,-22,48,18,.5,6.3,snow,slate,7)
  g.block(0,-22,50,20,6.8,1.8,ice,blue,7)
  g.ellipse(0,-21,8.6,11,8,lit,1.7)
  // Fine latitude bands and the polar meridians rotate together over reception.
  for(let j=-5;j<=5;j++){
   const z=j*2.6,r=Math.sqrt(225-z*z)
   g.ellipse(0,-21,29+z,r,r,j===0?lit:milk,1)
  }
  for(let j=0;j<10;j++){
   const a=q+pi*j/10
   g.pen(seq(41,i=>[15*cos(a)*cos(i*tau/40),-21+15*sin(a)*cos(i*tau/40),29+15*sin(i*tau/40)]),milk,1)
  }
  g.halo([0,-21,29],ice,12.4)
  for(let j=0;j<4;j++){
   const x=(j-1.5)*17.6,y=26+4*Number(j%3===0)
   g.block(x,y,10,9,.4,1.5,snow,slate,2)
   g.block(x,y,7,6,1.9,9,ice,blue,1.1,null,.73,[0,-1])
   g.block(x,y-1,13,4,10.9,12,ice,slate,.92,null,1,[0,-2])
   panel((u,v)=>[x+u*5.85,y+1.3-2*v,11.51+10.63*v],6,j===2?honey:lit)
   if(j===2)g.halo([x,y,18],g.amber,2.9)
  }
  g.road([[-9,54,1],[8.8,47,1],[8.8,34,1],[8.8,28,12],[8.8,26,17]],g.amber,g.ease(p*1.83),2.8)
  g.tag([-48,-29,26],'行情屏','Market board')
  g.tag([0,-21,22],'接待台','Reception',2)
  g.tag([8.8,26,15],'交易终端','Trade terminal',1)
  const map=g.view(-11+9*k,28-14*k,bounds(g,0,-1,181,103,0,48),{zoom:g.tall?.99:1.13})
  stamp(g,map,[0,-10,11],'TDD',ice,63)
 }
 function shore(g,age,p,t,still){
  if(still)p=1
  const k=g.ease(p)
  sky(g,t,still)
  ridge(g,-94,90,-18,11,2)
  for(const [x,y,r] of [[-35,-31,37],[19,-20,25],[80,-19,21]]){
   base(g,x,y,r,4)
   vault(g,x,y,r,4,r*.64,false,16,.78)
  }
  bridge(g,[40,-18],[60,-18],6,4,4)
  for(const sign of [-1,1]){
   const x=sign*19
   g.block(x,12,25,34,0,9.8,ice,slate,4,null,.85)
   g.block(x,27,22,6,.45,7.7,snow,ink,1)
   g.plate([[x-8,30.3,.4],[x+8,30.3,.4],[x+8,30.3,7],[x-8,30.3,7]],'#051c32d0',lit)
   g.plate([[x-8,30.3,1],[x+8,30.3,1],[x+13,57,-6],[x-13,57,-6]],'#407eaf75',lit)
   for(let j=0;j<=12;j++){
    const w=8+j/12*5,y=30+j*2.23,z=1-j/12*7
    g.pen([[x-w,y,z],[x+w,y,z]],milk,.79)
   }
   for(const s of [-1,1]){
    g.pen([[x+s*8,30,7],[x+s*8,30,1],[x+s*13,57,-6]],lit,1.56)
    g.halo([x+s*8,30,7],ice,3.5)
   }
   for(let i=0;i<10;i++){
    const px=sign*(44+i*4),py=8+13*sin(i*1.36)
    for(let j=0;j<3;j++)g.disc(px,py,3-j*.62,j*2.1,4.6,ice,ink,3-j*.62,5,null,.05)
   }
  }
  for(let i=0;i<4;i++)g.pen(seq(38,j=>[j*5-95,58+i*2+1.23*cos(j*.88+i),-6]),milk,.75)
  g.block(0,9,12,28,.34,8.1,ice,slate,1.6)
  g.block(0,21,6,5,.32,5.1,blue,ink,.43)
  g.pen([[-2,23,.4],[-2,23,4.7],[2,23,4.7],[2,23,.4]],honey,2.13)
  g.road([[1,54,-5],[0,24,.45],[0,12,1.3],[0,1,3.1],[12,-10,4]],g.amber,g.ease(p*1.62),2.95)
  g.road([[0,12,1.3],[-19,14,1.3],[-19,30,1.3],[-19,54,-5]],sage,g.ease((p-.42)*1.86),2.8)
  g.tag([-19,30,5.5],'地面车库','Garages',2)
  g.tag([0,21,4.2],'地面入口','Surface Entrance',1)
  g.tag([24,-22,12],'公共区','The Commons')
  const m=g.view(-28+g.ease(p)*17,19+6*k,bounds(g,0,3,146,110,-6,24),{zoom:(g.tall?.95:1.06)+k*.06})
  stamp(g,m,[0,24,13],'SURFACE',g.amber,90)
 }
 return cityProgramme(ice,'#85c8ff',true,[
  [['空港站台','NBIS platform'],['新巴贝奇','New Babbage'],[
   [3.3,'下船进航站楼 先找环线列车的牌子','Follow the Metroloop signs at the spaceport.'],
   [3.6,'看站台指示 去公共区选 The Commons','Look for The Commons on the platform signs.']
  ],station],
  [['跨湖环线','Metroloop'],['冰湖','Frozen lake'],[
   [3.35,'往窗外看 咱们正在过冰湖','Look outside. We’re crossing the frozen lake.'],
   [3.45,'到公共区就下车 跟我去穹顶下面','Get off at the Commons for the domes.']
  ],transit],
  [['穹顶区','Dome district'],['冰湖岸边','Lakeside'],[
   [3.4,'连在一起的双穹顶 是广场和公共区','The Plaza and the Commons share those twin domes.'],
   [3.1,'隔着玻璃连桥的才是休闲长廊','The Promenade is across the glass bridge.']
  ],domes],
  [['公共区主馆','The Commons'],['环线出口','Metro exit'],[
   [3.25,'进了大厅 先找中间那片瑜伽草坪','Look for the yoga lawn in the hall.'],
   [3.15,'来卖货的 顺着广场的牌子走','Selling cargo? Follow the signs for the Plaza.']
  ],commons],
  [['贸易与发展部','Trade terminal'],['商业广场','The Plaza'],[
   [3.4,'看到正中间的微科直营店了吗','See the Factory Line in the middle?'],
   [3.45,'绕到对面就是贸易发展部 认准 TDD','Walk around it. The TDD is straight ahead.']
  ],(g,a,p,t,s)=>plaza(g,a,p,t,s)],
  [['交易终端','Trade kiosks'],['操作示意','Terminal guide'],[
   [3.4,'卖自家的货 先看报价和收购量','Selling your own haul? Check the price and demand.'],
   [3.45,'替人送的货 按合约上的地点交','Hauling for someone? Check your contract’s delivery point.']
  ],kiosk],
  [['船用装备','Ship outfitting'],['广场入口','Plaza entry'],[
   [3.35,'进广场往右 Omega Pro 卖配件','On your right, Omega Pro sells ship parts.'],
   [3.2,'想换舰炮 看左边的 CenterMass','For ship guns, look left for CenterMass.']
  ],(g,a,p,t,s)=>plaza(g,a,p,t,s,true)],
  [['玻璃连桥','Skybridge'],['前往长廊','To the Promenade'],[
   [3.35,'逛完广场 原路回到公共区','Done shopping? Head back to the Commons.'],
   [3.35,'这回走另一头的玻璃桥 去长廊','Cross the glass bridge to the Promenade.']
  ],skywalk],
  [['休闲长廊','The Promenade'],['沃利酒吧',"Wally’s"],[
   [3.6,'看见中间的光球了吗 下边是沃利酒吧','See that glowing sphere? Wally’s is right below it.'],
   [3.75,'衣服去 Aparelli 挑 旁边就有汉堡卖','Try Aparelli for clothes or Whammer’s for a burger.']
  ],leisure],
  [['湖边入口','Lakeside entrance'],['地面车库','Garages'],[
   [3.3,'从冰湖过来 走坡道边的地面入口','By the lake? Take the surface entrance.'],
   [3.35,'想取车 进门找地面载具终端','You’ll find the vehicle terminals inside.']
  ],shore]
 ])
}
const guides={"arrival-09":levskiFilm(),"arrival-10":area18Film(),"arrival-11":orisonFilm(),"arrival-12":lorvilleFilm(),"arrival-13":babbageFilm()}
window.SLCityArrivals=Object.freeze({get:key=>guides[key]})
})()
