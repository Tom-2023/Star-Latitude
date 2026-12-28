// Star Latitude · original bridge-role tour. See docs/TOUR-EVIDENCE.md.
// The renderer consumes guide data only. It never requests controls or game access.
'use strict'
;(function(root){
 const node=typeof module==='object'&&module.exports
 const spec=node?require('./command-tour-spec.js'):root.CommandTourSpec
 const words=node?require('./command-tour-lines.js'):root.CommandTourLines
 const PI=Math.PI,TAU=PI*2,rad=PI/180,sin=Math.sin,cos=Math.cos
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
 const ease=u=>(u=clamp(u))*u*(3-2*u)
 const mix=(a,b,t)=>a+(b-a)*t
 const norm=(v,a,b)=>ease((v-a)/(b-a))
 const two=i=>String(i).padStart(2,'0')
 const white='#e6f5fa',amber='#ffcd81',dark='#07131d'
 const brandZh={RSI:'罗伯茨太空工业',DRAK:'德雷克星际',ORIG:'起源跃动',AEGS:'圣盾动力',ANVL:'铁砧航天',MISC:'武藏工业',CRUS:'十字军工业'}
 const brand={RSI:'ROBERTS SPACE INDUSTRIES',DRAK:'DRAKE INTERPLANETARY',ORIG:'ORIGIN JUMPWORKS',AEGS:'AEGIS DYNAMICS',ANVL:'ANVIL AEROSPACE',MISC:'MISC',CRUS:'CRUSADER INDUSTRIES'}
 const names={RSI:'rsi',DRAK:'drake',ORIG:'origin',AEGS:'aegis',ANVL:'anvil-aerospace',MISC:'misc',CRUS:'crusader'}
 const linked={...spec?.fleet?.links,
  'pol.pods':['bridge'],'pol.capt':['arms','forelift'],'pol.crew':['dorsal'],'pol.mess':['bunks'],'pol.hangar':['podsAft'],
  'pol.med':['brig'],'pol.engine':['shaft'],'pol.cargo':['ramp'],'pol.guns':['flank'],
  'id.bridge':['shaft'],'id.pods':['podsAft'],'id.capt':['xo'],'id.mess':['mess','hold'],
  'id.stern':['brig','range'],'id.console':['brief'],'id.battery':['upperRear'],
  'id.flight':['training'],'id.hangar':['bow','stern'],'id.plant':['plant'],'id.mguns':['nose'],
  'ic.collar':['shaft','collar'],'ic.cabin':['shaft'],'ic.living':['ops'],'ic.safe':['tow'],
  'cat.bridge':['link'],'cat.access':['entry'],'cat.crew':['access'],'cat.pods':['nose'],'cat.guns':['lowerGun'],
  'ic.bays':['lowerWell','shaft'],'ic.driver':['ops'],'ic.racks':['inside'],'ic.engine':['power'],'ic.guns':['lower'],'ic.quad':['lower'],
  'oj.bridge':['gallery','stairs'],'oj.title':['guests'],'oj.dine':['bar'],'oj.dock':['hall'],
  'oj.pool':['spa'],'oj.crew':['bunks'],'oj.cmd':['escape'],'oj.hangar':['platform'],
  'oj.engine':['platform'],'oj.guns':['lower','remotes'],
  'rc.terminal':['bridge'],'rc.capt':['bunks'],'rc.pods':['mess'],'rc.dock':['airlock'],
  'rc.engine':['power'],'rc.line':['fore','aft'],'rc.storage':['freight'],'rc.guns':['nose','aft','upper','ventral']
 }
 const type=(a,key)=>a.id===key||a.group===key
 const finite=n=>Number.isFinite(n)&&n>=0
 function compile(ship,timings,role='captain'){
  let hull=spec?.resolve(ship)
  if(!hull||!words)return null
  if(hull.variant){
   const row=ship?.ship||ship
   const key=String(row?.className||row?.name||row).toLowerCase().replace(/[^a-z0-9]/g,'')
   hull=hull.variant(({rsigalaxytempcargo:'cargo',rsigalaxytempmedical:'medical'})[key]||ship?.kit||row?.deckKit)
  }
  const script=words.script(hull.id,role)
  const recording=timings==null?words.recording?.(hull.id,role):null
  const recorded=!!recording&&recording.length===script.length
  if(recorded)timings=recording
  let at=0,last=-1
  const cues=script.map((q,i)=>{
   const dt=Array.isArray(timings)?timings.find(p=>p?.id===q.id)||(timings[i]?.id?null:timings[i]):timings?.[q.id]
   // An editor-supplied in-point already includes its pause.
   const startMs=finite(dt?.startMs)&&dt.startMs>last&&dt.startMs>=0?dt.startMs:at
   last=startMs
   const endMs=finite(dt?.endMs)&&dt.endMs>startMs?dt.endMs:
    startMs+(finite(dt?.durationMs)&&dt.durationMs>0?dt.durationMs:
     Math.max(1750,Math.round(335*q.en.split(/\s+/).length+140*(q.en.match(/[,.;]/g)||[]).length+325)))
   at=endMs+Math.round(q.pause*1000)
   const layer=hull.decks.findIndex(f=>f.id===q.deck)
   const list=layer>=0?hull.decks[layer].rooms:q.deck==='weapons'?hull.stations:hull.decks.flatMap(f=>f.rooms.map(a=>({...a,z:f.z})))
   let targets=list.filter(p=>type(p,q.target))
   if(q.deck==='hull'&&q.target==='bridge')targets=targets.slice(0,1)
   if(q.id==='id.pguns')targets=list.filter(p=>p.kind==='turret')
   const context=(q.context||linked[q.id]||[]).map(key=>list.filter(a=>type(a,key))).filter(g=>g.length>0)
   const focus=[...targets,...context.flat()]
   const center=key=>focus.length?focus.reduce((sum,p)=>sum+p[key],0)/focus.length:key==='x'?hull.length*.5:0
   return {...q,i,layer,startMs,endMs,targets,context,focus,x:center('x'),y:center('y')}
  })
  if(!cues.length)return null
  const durationMs=Math.max(at+660,cues.at(-1).endMs+1260)
  cues.forEach((q,i)=>{q.until=cues[i+1]?.startMs??durationMs;q.endMs=Math.min(q.until,q.endMs)})
  return {hull,role,cues,recorded,durationMs,body:spec.skin(hull),galaxy:galaxySheets(hull)}
 }
 function moment(scene,ms){
  const list=scene.cues
  const i=Math.max(0,list.findLastIndex(q=>ms>=q.startMs))
  const q=list[i],prev=list[Math.max(0,i-1)]
  const age=Math.max(0,ms-q.startMs),span=q.until-q.startMs
  const floor=q.layer>=0||prev.layer>=0||q.deck==='stack'||prev.deck==='stack'
  // Keep both ends at rest, including transitions to a cutaway.
  const change=floor&&q.deck!==prev.deck&&!['890jump','galaxy'].includes(scene.hull.id)
  const blend=i?norm(age,0,Math.min(change?1540:1150,span*(change?.61:.43))):1
  return {q,prev,i,age,u:clamp(age/span),blend}
 }

 // Polygon helpers. All points stay in ship axes until projection. A turret and
 // the corresponding compartment share a station even when the camera rolls.
 function loop(c,pts,closed=true){
  c.beginPath()
  for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i])
  if(closed)c.closePath()
 }
 function line(c,p,color,k=.7,weight=1,dash=null){
  if(k<=.002||p.length<2)return
  const old=c.globalAlpha
  loop(c,p,false)
  c.strokeStyle=color;c.lineWidth=weight;c.globalAlpha=old*clamp(k)
  if(dash)c.setLineDash(dash)
  c.stroke()
  if(dash)c.setLineDash([])
  c.globalAlpha=old
 }
 function poly(c,p,color,k,stroke=color,opacity=0,width=1){
  if((k<=.002&&opacity<=.002)||p.length<3)return
  const old=c.globalAlpha
  loop(c,p)
  if(k>.002){c.globalAlpha=old*clamp(k);c.fillStyle=color;c.fill()}
  if(opacity>.002){c.globalAlpha=old*clamp(opacity);c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  c.globalAlpha=old
 }
 function ring(c,x,y,r,color,k=1,width=1,start=0,end=TAU,fill=false){
  if(r<=0||k<.002)return
  const old=c.globalAlpha
  c.beginPath();c.arc(x,y,r,start,end)
  c.globalAlpha=old*clamp(k)
  if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  c.globalAlpha=old
 }
 function halo(c,x,y,r,color,opacity){
  if(r<=0||opacity<.002)return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  const old=c.globalAlpha;c.globalAlpha*=clamp(opacity)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=old
 }
 function label(c,text,x,y,size,color=white,weight=500,align='left',alpha=1,max=Infinity,mono=false){
  if(!text||alpha<.002||max<2)return 0
  const old=c.globalAlpha
  c.font=weight+' '+size+'px '+(mono?'Consolas, "SFMono-Regular", "Courier New", monospace':'"Bahnschrift", "Segoe UI", "Microsoft YaHei UI", "PingFang SC", sans-serif')
  c.fillStyle=color;c.globalAlpha*=clamp(alpha);c.textAlign=align;c.textBaseline='middle'
  if(isFinite(max))c.fillText(text,x,y,max)
  else c.fillText(text,x,y)
  c.globalAlpha=old
 }
 function corner(c,x,y,w,b,n,tone,k=.8,weight=1.3){
  for(const i of [-1,1])for(const j of [-1,1]){
   const u=x+i*w/2,v=y+j*b/2
   line(c,[[u-i*n,v],[u,v],[u,v-j*n]],tone,k,weight)
  }
 }
 function chevs(c,x,y,color,n,t,k=.75,gap=7){
  for(let i=0;i<n;i++){
   const a=x+i*gap
   line(c,[[a,y+4],[a+4,y-4]],color,k*(.54+.35*sin(i*.45-t*2.4)),2.25)
  }
 }
 function textDash(c,x,y,a,b,color,k,t){
  line(c,[[x,y+2],[x+a,y+2],[x+a+6,y-4],[x+b,y-4]],color,k*.38,1)
  line(c,[[x,y+2],[x+a,y+2]],color,k*.95,2)
  chevs(c,x+b+8,y-4,color,4,t,k)
 }

 // Cross-sections are lofted from independently authored top and side profiles.
 // Polygon lists are compiled once for the current ship, never every frame.
 const {oval,plate,plane,height}=spec
 function bounds(w,h){
  const portrait=w/h<.88,compact=w/h<1.36
  const scale=Math.min(portrait?w/810:w/1310,h/(portrait?1180:900))
  const W=w/scale,H=h/scale,fat=W>1940
  const left=portrait?32:54,rail=portrait?0:compact?214:252
  const top=portrait?174:134
  const foot=H-(portrait?288:158)
  const span=W-2*left-rail,stageH=foot-top
  const cx=left+span*.5,cy=top+stageH*.51
  return {W,H,cx,cy,scale,left,top,foot,rail,width:span,height:stageH,portrait,compact,fat}
 }
 function camera(scene,stage,at,t){
  const h=scene.hull,{cx,cy,width:w,height:b,portrait:vertical}=stage
  const high=h.decks.at(-1).z
  const galaxy=h.id==='galaxy',carrier=h.id==='liberator'
  const approach=carrier?norm(t,0,9.4):0
  const revised=h.family==='starfarer'||h.family==='600i'||h.id==='400i'||h.id==='asgard'
  function pose(q,u){
   const depth=q.layer>=0
   const intro=q.i===0,end=q.id.startsWith('common.end'),dim=q.id.endsWith('.dim')||q.id==='oi.size'||q.id==='ag.size'||podGuide(q.id)||couplingGuide(q.id)
   const stack=q.deck==='stack',guns=q.deck==='weapons'
   const yaw=(vertical?90:0)+(stack?(galaxy?-6:-12):dim?0:depth&&galaxy?0:depth?-4.5:guns?6+3*sin(t*.22):
    carrier?(end?-19+ease(u)*6:-33+approach*17):revised?(end?24-10*ease(u):intro?-29+6*ease(u):-23+7*ease(u)):end?9+u*5:intro?-23+u*5:q.i===1?-14+u*4:-8+u*3)
   // Keep the exterior at real L:B. For the cabin close-up the pitch
   // projects the working aspect of the approved deck sheet exactly.
   const pitch=stack?vertical?35:18:dim?90:depth&&galaxy?Math.asin(h.datum.sx/h.datum.sy)/rad:depth?(vertical?74:67):
    guns?galaxy?-29-8*ease(u):50+4*cos(t*.35):carrier?(end?36-9*ease(u):21+14*approach):revised?
      (h.family==='starfarer'?(end?-18-5*ease(u):intro?5+6*ease(u):11+4*ease(u)):(end?21+3*ease(u):intro?18+4*ease(u):22+5*ease(u))):
      end?galaxy?22+7*u:41-8*u:intro?22+8*u:q.i===1?33+4*u:41+4*u
   const spread=stack?Math.min(h.length*.47/(h.decks.length-1),h.beam*.26):0
   const focus=h.decks[q.layer]
   const weight=0
   const zoom=depth?1.085:stack?.98:dim?.95:guns?1.05:carrier?(end?1.01-.032*ease(u):.91+.097*approach):intro?.87+.11*ease(u):end?1.02-.035*u:1.01
   return {yaw,pitch,spread,zoom,weight,X:mix(h.length*.5,q.x,weight),Y:mix(h.minY+h.beam*.5,q.y,weight*.58),
    Z:focus?focus.z:stack?.5*(h.decks[0].z+high):h.height*.47,deck:depth?1:0,stack:stack?1:0,
    hull:depth?0:stack?0:guns?.49:1,dim:dim?1:0,guns:guns?1:0}
  }
  const a=pose(at.prev,1),last=pose(at.q,at.u),m={...last}
  for(const k of Object.keys(m))m[k]=mix(a[k],m[k],at.blend)
  function projection(m,fit){
   const az=m.yaw*rad,el=m.pitch*rad,sa=sin(az),ca=cos(az),se=sin(el),ce=cos(el)
   const zstep=i=>h.decks[i].z+m.spread*(i-(h.decks.length-1)*.5)
   const floor=mix(0,zstep(0),m.stack),roof=mix(h.height,zstep(h.decks.length-1),m.stack)
   const perspective=galaxy?0:(1-m.dim)*(.09-.055*m.deck)/h.length
   const depth=([x,y,z])=>(sa*(x-m.X)+ca*(y-m.Y))*ce+(z-m.Z)*se
   const raw=(x,y,z)=>{
    x-=m.X;y-=m.Y;z-=m.Z
    const f=x*sa+y*ca,d=1/clamp(1-(f*ce+z*se)*perspective,.79,1.3)
    return [(x*ca-y*sa)*d,(f*se-z*ce)*d]
   }
   if(!fit)return {raw,depth,zstep}
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
   // Fit the physical silhouette in a protected aperture, not in a stretched box.
   // Identical framing once a yacht deck is in view. Floors differ in Z,
   // but moving the active floor must not change the lens or viewport.
   const planes=m.deck===1?[m.Z-3,m.Z+3]:[floor,roof]
   for(const p of h.parts)for(const [x,y] of p){
    for(const z of planes){
     const [a,b]=raw(x,y,z)
     x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)
    }
   }
   const aperture=vertical?.845:.872
   const halfX=w*(mix(.473,.469,m.dim)),halfY=b*(.436+.035*m.stack)
   // Reserve room for the lowest floor during an ultrawide descent.
   const clearance=!vertical?1-(.11*m.deck+.13*m.stack)*norm(w/b,2.08,2.37):1
   const desired=clearance*Math.min(w*aperture/(x1-x0),b*(.79+.12*m.stack)/(y1-y0))*m.zoom
   const s=Math.min(desired,2*halfX/(x1-x0),2*halfY/(y1-y0))
   const px=clamp(cx-(x0+x1)*.5*s*(1-m.weight*2.15),cx-halfX-s*x0,cx+halfX-s*x1)
   const py=clamp(cy-(y0+y1)*.5*s*(1-m.weight*1.3),cy-halfY-s*y0,cy+halfY-s*y1)
   return {raw,depth,zstep,s,px,py}
  }
  // Re-fitting a rotating exploded view every frame used to hit the aperture
  // limit mid-flight, reverse the pan and then coast sideways. Fit only the
  // endpoints, dolly once, and carry a fixed physical point (the middle of the
  // entering deck) along the same interpolation as the camera's 3D rotation.
  const moving=at.blend>0&&at.blend<1&&(revised||galaxy||carrier||a.stack||last.stack||a.deck||last.deck)
  const lens=projection(m,!moving)
  const {raw,depth,zstep}=lens
  let {s,px,py}=lens
  if(moving){
   const A=projection(a,true),B=projection(last,true)
   const x=h.length*.5,y=h.minY+h.beam*.5
   const floor=at.q.layer>=0?at.q.layer:at.prev.layer
   const project=z=>z.raw(x,y,floor>=0?z.zstep(floor):h.height*.47)
   const p=project(A),q=project(B),r=project(lens)
   s=mix(A.s,B.s,at.blend)
   px=mix(A.px+A.s*p[0],B.px+B.s*q[0],at.blend)-s*r[0]
   py=mix(A.py+A.s*p[1],B.py+B.s*q[1],at.blend)-s*r[1]
  }
  const P=(x,y,z)=>{const a=raw(x,y,z);return [px+s*a[0],py+s*a[1]]}
  return {...m,s,P,depth,zstep,point:p=>P(p[0],p[1],p[2])}
 }

 function sky(c,h,stage,t){
  const {W,H,cx,cy,width:w,height:b,left,foot,top,portrait}=stage
  const [ink,soft]=h.colors,industrial=h.code==='DRAK'
  const palette=({DRAK:['#21180e','#0e0d0c','#070908'],AEGS:['#0d2423','#071418','#020b0d'],
    ORIG:['#192d42','#101929','#060e1b']})[h.code]||['#102e45','#071928','#030b13']
  const g=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.78)
  palette.forEach((v,i)=>g.addColorStop(i*.5,v));c.fillStyle=g;c.fillRect(0,0,W,H)
  c.save()
  const dx=64,dy=64
  c.beginPath()
  for(let i=Math.floor(-cx/dx);i<=(W-cx)/dx;i++){
   c.moveTo(cx+i*dx,0);c.lineTo(cx+i*dx,H)
  }
  for(let i=Math.floor(-cy/dy);i<=(H-cy)/dy;i++){
   c.moveTo(0,cy+i*dy);c.lineTo(W,cy+i*dy)
  }
  c.globalAlpha=.035;c.strokeStyle=ink;c.lineWidth=.87;c.stroke()
  c.fillStyle=ink;c.globalAlpha=.2
  for(let y=cy%dy;y<H;y+=dy)for(let x=cx%dx;x<W;x+=dx)c.fillRect(x-.9,y-.9,1.8,1.8)
  c.globalAlpha=1
  const fract=x=>x-Math.floor(x)
  for(let i=1;i<171;i++){
   const n=fract(8731.36*sin(i*826.5)),j=fract(3323.87*sin(i*121.22))
   const x=n*W+3*sin(t*.23+i),y=j*H+1.2*sin(i*.74+t*.14)
   const r=i%11===0?2:1.23
   c.fillStyle=i%7?white:soft;c.globalAlpha=.18+.13*sin(i+t*.83);c.fillRect(x,y,r,r)
  }
  c.globalAlpha=1
  if(!industrial&&!portrait){
   halo(c,cx+w*.32,cy-b*.41,b*.61,soft,.054)
   halo(c,cx-w*.37,cy+b*.43,b*.38,ink,.052)
  }
  c.beginPath();c.rect(left,top,w,b);c.clip()
  const r=Math.min(w*.49,b*.61)
  for(const k of [.66,.97,.99,1.32])ring(c,cx,cy,r*k,ink,.069,.85)
  for(let j=0;j<9;j++){
   const u=t*(j%2?.032:-.026)+TAU*j/9
   ring(c,cx,cy,r*(j%2?.661:.995),ink,.18,1.12,u,u+.23)
   ring(c,cx,cy,r*.956,soft,.3,2,u+.31,u+.332)
  }
  for(let i=0;i<96;i++){
   const angle=TAU*i/96,tx=cos(angle),ty=sin(angle),a=r*.99,b=r*.99+(i%8?3:10)
   line(c,[[cx+tx*a,cy+ty*a],[cx+tx*b,cy+ty*b]],ink,i%8?.27:.51,.85)
  }
  for(const [x,y] of [[cx,cy],[cx-w*.36,cy-b*.31],[cx+w*.32,cy+b*.31]]){
   line(c,[[x-9,y],[x+9,y]],ink,.37);line(c,[[x,y-9],[x,y+9]],ink,.37)
  }
  c.restore()
  line(c,[[left,cy],[left+w,cy]],ink,.19,1,[9,13,2,13])
  line(c,[[cx,top],[cx,foot]],ink,.16,1,[10,11,2,11])
 }
 function stageGrid(c,h,s,C,t){
  const [ink,soft]=h.colors,{P}=C
  const z=C.zstep(0)-h.length*.048
  const pitch=h.length/8
  const origin=h.length*.5,lo=-pitch*3.1,hi=h.length+pitch*3.1
  for(let i=-7;i<=7;i++){
   const y=i*pitch
   line(c,[P(lo,y,z),P(hi,y,z)],ink,(i?.053:.15)*(1-C.deck*.72),1,[5,5])
   line(c,[P(origin+y,lo,z),P(origin+y,-lo,z)],ink,(i?.051:.13)*(1-C.deck*.72),1,[5,5])
  }
  for(let i=0;i<3;i++){
   const r=h.length*(.38+i*.057),n=86
   const path=[]
   for(let j=0;j<=n;j++)path.push(P(origin+r*cos(TAU*j/n),r*sin(TAU*j/n),z))
   line(c,path,i%2?soft:ink,.14*(1-C.deck*.8),1,i===1?[7,6]:null)
  }
  for(const side of [-1,1]){
   const y=(h.beam*.54+4)*side
   for(let i=0;i<=h.length;i+=5){
    const pt=P(i,y,z),q=P(i,y+side*(i%25?.6:1.7),z)
    line(c,[pt,q],ink,.24,.9)
   }
  }
 }
 function drawSkin(c,scene,C,t){
  const h=scene.hull,[ink,soft]=h.colors,{P,point}=C
  const palette=[ink,soft,h.colors[2],'#031320']
  const strength=C.hull
  // Keep a stable faint outer contour while layers separate.
  if(h.id!=='galaxy'&&h.id!=='400i'&&h.id!=='asgard')for(const p of h.parts)poly(c,p.map(([x,y])=>P(x,y,h.height*.415)),dark,.08,ink,.075+.11*strength,1.2)
  if(strength<.005)return
  c.save();c.globalAlpha*=strength
  const first=norm(t,.06,1.67),scan=t<1.68?1.37*first-.17:((t-1.68)*.137)%1.24-.12
  // A translucent Galaxy changes elevation through a full 90 degrees.
  // Sorting every face by depth flips whole fore/aft panels in one frame.
  function drawFaces(ordered,opacity){
   if(opacity<=0)return
   const a=c.globalAlpha;c.globalAlpha*=opacity
   for(const [,f] of ordered){
    const shape=f.points.map(point),tone=palette[f.ink]
    const flare=Math.max(0,1-Math.abs(f.mid[0]/h.length-scan)*11.5)
    // Blend progressively brighter surfaces; the outline remains legible
    // at shallow angles without turning each triangle into a white wire cage.
    const reveal=first===1?1:.11+.89*(1-norm(f.mid[0]/h.length,scan-.23,scan+.08))
    poly(c,shape,dark,(h.id==='galaxy'?.69:.67)*reveal)
    poly(c,shape,tone,f.k*.84*reveal+flare*.19,tone,f.shine*(.46+.41*reveal)+flare*.18,f.weight+.13)
   }
   c.globalAlpha=a
  }
  if(h.id==='galaxy'){
   // Hold the sort order for each hemisphere; blend as the camera
   // traverses the beam. A separate elevation is used by the locator.
   const orders=scene.galaxyOrders??={}
   const order=i=>orders[i]??=scene.body.faces.map(face=>[face.mid[1]*(i===0?1:.23)+face.mid[2]*(i||.018),face]).sort((a,b)=>a[0]-b[0])
   if(C.pitch===0&&C.dim===1)drawFaces(order(0),1)
   else{
    const top=ease(norm(C.pitch,-12,12))
    if(top<1)drawFaces(order(-1),1-top)
    if(top>0)drawFaces(order(1),top)
   }
  }else drawFaces(scene.body.faces.map(face=>[C.depth(face.mid),face]).sort((a,b)=>a[0]-b[0]),1)
  if(h.id==='galaxy'||h.id==='liberator'||h.family==='600i'||h.id==='400i'){
   const overhead=norm(Math.abs(C.pitch),3,34),above=norm(C.pitch,-10,14)
   for(const rib of scene.body.edges){
    const side=rib.side<0?.23+.77*overhead:1
    const face=rib.aspect==='side'?1-.53*overhead:rib.aspect==='belly'?1-above:above
    if(face*side>.02)line(c,rib.map(point),ink,(.12+.39*first)*face*side,rib.weight??.93)
   }
  }else for(const rib of scene.body.edges)line(c,rib.map(point),ink,.13+.38*first,1.08)
  if(h.id==='galaxy'){
   const stripe='#4eacfb',weight=clamp(.23*C.s,1.1,3)
   const path=(coords,tone,a,k=1)=>line(c,coords.map(point),tone,first*a,weight*k)
   for(const side of [-1,1]){
    const lift=side>0?1:norm(Math.abs(C.pitch),5,58)
    path([[.1,2*side,12.32],[10,7.95*side,12.69],[18,8.59*side,12.83],[34.12,15.56*side,12.93],[36.6,16.2*side,13.16],[43.2,17.14*side,13.18],[61.6,21.93*side,13.31]],stripe,.85*lift)
    path([[61.6,21.93*side,13.31],[68.4,25.39*side,13.46],[75,24.71*side,13.4],[90.7,15.9*side,13.85]],stripe,.71*lift,.88)
    const top=C.pitch===0&&C.dim===1?1:norm(C.pitch,-8,8)
    if(top>0){
     path([[31.8,0,15.85],[33.4,3*side,16.04],[35.2,3*side,16.3],[35.3,0,16.36]],h.colors[2],.97*top*lift,.89)
     path([[36.7,7.4*side,15.52],[38.1,10.7*side,15.4],[39.7,11.4*side,15.81],[46,8*side,16.72]],h.colors[2],.68*top*lift,.54)
     path([[49.2,13.8*side,16.2],[56.8,15.5*side,16.9],[62,16.1*side,17.2],[69.8,9.3*side,18.55]],h.colors[2],.63*top*lift,.61)
    }
    if(top<1){
     path([[31,3.4*side,8.42],[41.4,4.41*side,7.12],[43.8,5.16*side,6.73],[54.1,7.29*side,6.48]],stripe,.89*(1-top))
    }
    for(const up of [-1,1]){
     const z=12.5+up*6.22
     path([[86.7,25.74*side,12.5+up*1.8],[92.84,18*side,12.5+up*5.1],[98.35,18*side,z]],stripe,.83*lift*(mix(.22,1,norm(up*C.pitch,-16,2))))
     for(const offset of [-.3,.31])path([[104.8,16*side,z+offset],[109.93,15*side,z+offset],[109.93,13.1*side,z+offset]],'#92e7ff',.88*lift,.85)
    }
   }
  }
  else if(h.id==='asgard'||h.id==='400i'){
   // Recessed exhausts. Never paint the far nozzles over the opposite
   // cheek when the camera crosses the bow.
   const facing=norm(C.depth([1,0,0])-C.depth([0,0,0]),.02,.44)
   if(facing>0)for(const [x,y,d,z] of h.engines)for(const side of [-1,1]){
    const k=P(x,y*side,z),gain=first*facing
    const a=h.id==='400i'?.39:.42,b=h.id==='400i'?.21:.48
    const nozzle=[[-a,-b*.7],[-a*.81,-b],[a*.81,-b],[a,-b*.7],[a,b*.7],[a*.81,b],[-a*.81,b],[-a,b*.7],[-a,-b*.7]]
    line(c,nozzle.map(([u,v])=>P(x,(y+u*d)*side,z+v*d)),ink,.57*gain,1.36)
    halo(c,k[0],k[1],C.s*d*.91,ink,gain*(.19+.045*cos(t*1.64+x)))
    for(const j of [-1,0,1])line(c,[P(x,(y-a*d*.8)*side,z+b*d*j*.63),P(x,(y+a*d*.8)*side,z+b*d*j*.63)],white,.69*gain,1.35)
   }
  }
  else for(const [x,y,d,zc] of h.engines)for(const side of y?[-1,1]:[1]){
   const z=zc!=null?zc:h.style==='polaris'&&y>20?26.6:h.style==='idris'?y>50?26:18:h.style==='reclaimer'?y>45?21:19:h.style==='yacht'?18:spec.heightPair(h,x).reduce((a,b)=>a+b)*.5
   const k=P(x,y*side,z)
   const nozzle=Array.from({length:17},(_,i)=>P(x,y*side+.44*d*cos(TAU*i/16),z+d*.41*sin(TAU*i/16)))
   line(c,nozzle,ink,.15+.64*first,1.4)
   halo(c,k[0],k[1],C.s*d*1.19,ink,first*(.24+.06*cos(t*1.64+x)))
   line(c,[k,P(x+1.1,y*side,z)],white,.79,1.7)
  }
  // Transverse scanner follows the changing bevel and remains clipped to the
  // active longitudinal station. No imported image or planar texture warp.
  const cut=scan*h.length
  if(cut>0&&cut<h.length&&(!C.dim||h.id==='galaxy'&&C.dim<.999)){
   const gain=h.id==='galaxy'?(1-C.dim)*norm(scan,0,.046)*(1-norm(scan,.947,1)):1
   for(let i=1;i<h.edge.length;i++){
    const a=h.edge[i-1],b=h.edge[i]
    if(a[0]>cut||b[0]<cut||b[0]<=a[0])continue
    const hw=mix(a[1],b[1],(cut-a[0])/(b[0]-a[0])),z=spec.heightPair(h,cut)
    const p=[P(cut,-hw,z[1]),...Array.from({length:19},(_,j)=>{const y=hw*(j/9-1);return P(cut,y,height(h,cut,y)+.8)}),P(cut,hw,z[1])]
    line(c,p,ink,.34*gain,2.1)
    const mid=p[10];halo(c,...mid,16,ink,.26*gain)
    break
   }
  }
  c.restore()
 }

 // Keep the six-digit format expected by the scanner's alpha suffixes.
 function tint(a,b,t){
  if(t<=0||a===b)return a
  if(t>=1)return b
  const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16)
  const ch=n=>Math.round(mix((x>>n)&255,(y>>n)&255,t))
  return '#'+((ch(16)<<16)|(ch(8)<<8)|ch(0)).toString(16).padStart(6,'0')
 }
 // Galaxy plan data comes straight from the two authored DeckSurface sheets.
 // Build paths once. No screenshot, network requests, synthesized cabin grid,
 // foreign markup or text from a user profile enters the canvas.
 const galaxyPlans=new WeakMap()
 function galaxySheets(h){
  if(galaxyPlans.has(h))return galaxyPlans.get(h)
  if(h.id!=='galaxy'||typeof DeckSurface==='undefined'||typeof Path2D==='undefined'||
     typeof DOMMatrix==='undefined'||typeof DOMParser==='undefined')return null
  const roomKey={engineering:'eng',outer:'lift',dock:'lock',recreation:'mess',captain:'capt',crew:'bunks',
   controlS:'fireS',controlP:'fireP',baydoor:'gate',gridS:'rackS',gridP:'rackP',hold:'loadS',holdA:'loadP',loadlift:'center',lifeLift:'medlift'}
  function symbols(parts){
   const grouped=new Map()
   // parseFromString receives only inert, procedural shapes from deck-surface.
   const doc=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+parts+'</svg>','image/svg+xml')
   if(doc.querySelector('parsererror'))throw Error('Galaxy plan path')
   function parse(node,parent){
    let m=parent
    if(node.hasAttribute('transform')){
     const a=node.transform.baseVal.consolidate()?.matrix
     if(a)m=parent.multiply(new DOMMatrix([a.a,a.b,a.c,a.d,a.e,a.f]))
    }
    if(node.localName==='g'){
     for(const child of node.children)parse(child,m)
     return
    }
    const k=node.getAttribute('class')
    if(!k||k==='ds-call')return
    const val=a=>Number(node.getAttribute(a))
    let shape=new Path2D()
    if(node.localName==='path')shape=new Path2D(node.getAttribute('d'))
    else if(node.localName==='rect'){
     const x=val('x'),y=val('y'),w=val('width'),h=val('height'),r=val('rx')
     if(r&&shape.roundRect)shape.roundRect(x,y,w,h,r)
     else shape.rect(x,y,w,h)
    }else if(node.localName==='circle')shape.arc(val('cx'),val('cy'),val('r'),0,TAU)
    else return
    if(!grouped.has(k))grouped.set(k,new Path2D())
    grouped.get(k).addPath(shape,m)
   }
   for(const child of doc.documentElement.children)parse(child,new DOMMatrix())
   return [...grouped]
  }
  const plans=h.decks.map((row,i)=>{
   // Tour D1 is service. In the original navigation panel D2 was the first tab.
   const sheet=DeckSurface.matrices.galaxy({kit:h.kit,portTier:0},1-i)
   const outline=new Path2D(sheet.outline)
   const rooms=sheet.rooms.map(({k,d,cls})=>{
    const key=roomKey[k]||k
    return {key,k,cls,path:new Path2D(d),targets:row.rooms.filter(a=>type(a,key))}
   })
   return {outline,rooms,geometry:symbols(sheet.geometry+sheet.surface),
    furniture:symbols(sheet.furniture),doors:symbols(sheet.doors)}
  })
  galaxyPlans.set(h,plans)
  return plans
 }
 const deckTrace={
  'gal.dock':[[455,249],[509,249],[526,262],[526,347]],
  'gal.hab':[[503,249],[529,223],[529,172],[694,172],[741,192],[741,348]],
  'gal.capt':[[529,205],[529,172],[694,172],[734,151],[783,138],[810,138],[810,178]],
  'gal.eng':[[526,249],[329,249],[295,218],[295,205],[234,205]],
  'gal.module':[[526,249],[697,249]],
  'gal.hangar':[[698,249],[940,249],[1079,249]]
 }
 function drawGalaxyDecks(c,scene,C,at,t){
  const {hull:h}=scene,{x0,y0,sx,sy}=h.datum,[ink,soft,flag]=h.colors
  const {q,prev,blend}=at
  const palette={helm:'#a2e8ff',exit:'#8cffdc',bed:'#9ee5f1',hab:'#85d5db',amber:'#e4be90',
   command:'#ffe3ac',passage:'#63c5cf',bay:'#7bd4fa',med:'#ffaaa1',lift:'#b6aeff',sanitary:'#98c9ca'}
  const paintCue=(id,i)=>blend*+(q.layer===i&&q.id===id)+(1-blend)*+(prev.layer===i&&prev.id===id)
  const zshaft=C.stack
  // The lift and two aft ladders remain on their actual vertical references.
  if(zshaft>.001)for(const [u,v] of [[534,249],[1069,138],[1069,360]]){
   const p=z=>C.P((u-x0)*sx,(v-y0)*sy,C.zstep(z))
   line(c,[p(0),p(1)],'#aaffed',zshaft*.65,1.14,[3,5])
  }
  // Draw bottom to top throughout the transition, even at equal opacities.
  for(const [i,sheet] of scene.galaxy.entries()){
   const weight=(prev.layer===i?1-blend:0)+(q.layer===i?blend:0)
   const strength=weight+.87*C.stack
   if(strength<.001)continue
   const z=C.zstep(i),p=C.P(0,0,z),a=C.P(sx,0,z),b=C.P(0,sy,z)
   const m=[a[0]-p[0],a[1]-p[1],b[0]-p[0],b[1]-p[1]]
   c.save()
   c.transform(...m,p[0]-x0*m[0]-y0*m[2],p[1]-x0*m[1]-y0*m[3])
   const pixel=1/Math.max(.32,Math.hypot(m[0],m[1]))
   function paint(path,color,opacity,width=0){
    if(opacity<=.001)return
    c.globalAlpha=clamp(strength*opacity)
    if(width){
     c.lineWidth=width*pixel;c.strokeStyle=color;c.stroke(path)
    }else{c.fillStyle=color;c.fill(path)}
   }
   paint(sheet.outline,'#051925',.91-.41*C.stack)
   paint(sheet.outline,ink,.076)
   paint(sheet.outline,ink,.81,1.64)
   c.save();c.clip(sheet.outline)
   for(const [key,path]of sheet.geometry){
    if(key==='ds-void')paint(path,'#041520',.8)
    if(key==='ds-armor')paint(path,ink,.089)
    paint(path,ink,key==='ds-plate'?.28:.37,1.12)
   }
   const lights=(cue,targets,field)=>+(cue.layer===i&&targets.some(r=>cue[field].includes(r)))
   for(const {cls,k,path,targets} of sheet.rooms){
    const active=mix(lights(prev,targets,'targets'),lights(q,targets,'targets'),blend)
    const related=mix(lights(prev,targets,'focus'),lights(q,targets,'focus'),blend)
    const accent=tint(tint(palette[cls]||ink,white,.76*related),flag,active)
    paint(path,'#092433',.67)
    paint(path,accent,.126+active*.26+related*.12)
    if(active>.001)paint(path,accent,active*.128,7)
    paint(path,accent,.78+active*.22+related*.09,1.45+active*1.23)
    // Four independent seats in the upper bridge. Keep their silhouettes
    // visible instead of merging all stations into one large rectangle.
    if(k==='commandSeat')paint(path,flag,.69,1.72)
   }
   for(const [cls,path]of sheet.furniture){
    const color=cls==='ds-hospital'||cls==='ds-warn'?flag:cls==='ds-bunk'||cls==='ds-bed'?'#adffe8':white
    if(cls==='ds-head'||cls==='ds-rack'||cls==='ds-crate'||cls==='ds-bed'||cls==='ds-bunk')paint(path,color,.19)
    paint(path,color,cls==='ds-stitch'?.35:cls==='ds-wayline'?.36:.73,cls==='ds-seat'||cls==='ds-hospital'?1.63:1.1)
   }
   for(const [cls,path]of sheet.doors){
    if(cls==='ds-gap')paint(path,'#092434',.96,3.8)
    else {paint(path,'#bffff8',.73);paint(path,white,.86,1.05)}
   }
   // Pulse along the actual hallways, never across a crew cabin.
   for(const id of new Set([prev.id,q.id])){
    const path=deckTrace[id],alpha=paintCue(id,i)
    if(!path||alpha<.002)continue
    c.save();c.lineJoin='round';c.lineCap='round'
    const track=new Path2D()
    for(const [j,[u,v]]of path.entries())if(j)track.lineTo(u,v);else track.moveTo(u,v)
    paint(track,'#071d29',.73*alpha,4)
    c.setLineDash([7,8]);c.lineDashOffset=-t*21
    paint(track,'#a0ffe6',alpha*.93,1.65)
    c.restore()
   }
   // Repeating swept light. Its reset lies entirely outside the hull.
   const beam=(t*110)%1580-142
   if(beam>-68&&beam<1301){
    const stripe=c.createLinearGradient(beam-100,0,beam+100,0)
    stripe.addColorStop(0,ink+'00');stripe.addColorStop(.5,ink+'19');stripe.addColorStop(1,ink+'00')
    c.globalAlpha=clamp(strength*.85);c.fillStyle=stripe;c.fillRect(beam-100,0,200,500)
   }
   c.restore();c.restore()
  }
 }
 function drawDecks(c,scene,C,at,t){
  const {hull:h}=scene
  const [ink,soft,flag]=h.colors,{q,prev,blend}=at
  const {P,point}=C
  if(C.deck+C.stack<.004)return
  if(scene.galaxy)return drawGalaxyDecks(c,scene,C,at,t)
  // The yacht's superimposed decks used to flip draw order as soon as
  // their opacities crossed. Keep the physical order through the whole shot.
  const ordered=h.decks.map((d,i)=>({
   d,i,weight:(prev.layer===i?1-blend:0)+(q.layer===i?blend:0)
  }))
  // Keep physical draw order even when two deck weights cross.
  if(C.stack>.002){
   for(const f of [.2,.5,.82]){
    const x=f*h.length
    line(c,[P(x,0,C.zstep(0)),P(x,0,C.zstep(h.decks.length-1))],ink,.48*C.stack,.97,[4,5])
   }
  }
  for(const {d,i,weight} of ordered){
   const layer=weight+.78*C.stack
   if(layer<.003)continue
   c.save()
   const z=C.zstep(i),guide=weight*norm(weight,0,.34),glow=guide>.002
   const deckPoint=p=>P(p[0],p[1],z)
   const wayfinding=h.style==='idris',strip=wayfinding?'#9bbcce':tone(d.id,ink,soft)
   const ix=sin(i*.76+t*1.45)
   for(let j=0;j<h.parts.length;j++){
    const shape=h.parts[j].map(deckPoint)
    poly(c,shape,dark,.81*weight+.23*C.stack)
    poly(c,shape,strip,layer*(.051+.013*ix),strip,layer*(j===0?.68:.32),j===0?1.31:.92)
   }
   for(const p of h.panelLines)poly(c,p.map(deckPoint),ink,.016*layer,ink,(wayfinding?.044:.15)*weight,.7)
   // About-face markers are bound to ship space; the left-hand ribbon
   // advances in five-metre intervals and follows the camera under roll.
   if(glow){
    for(const side of [-1,1]){
     const y=(h.beam*.515+2)*side+h.minY+h.beam*.5
     for(let j=0;j<=h.length;j+=5){
      const m=j%25===0,x1=P(j,y,z),x2=P(j,y+(m?2:.74)*side,z)
      const t1=t*.11+h.length*.0001
      const wave=1-clamp(Math.abs(j/h.length-(t1%1))*10)
      line(c,[x1,x2],ink,guide*(.19+.09*m+.4*wave),m?1.2:.86)
     }
    }
   }
   if(glow&&d.rooms.length<=9){
    // A sparse service level keeps a very faint, dashed projection of its
    // neighbours. Continuous edges are reserved for this level alone.
    for(const index of [i-1,i+1]){
     const neighbour=h.decks[index]
     if(!neighbour)continue
     for(const room of neighbour.rooms){
      if(room.pin||room.rank<68)continue
      const path=spec.compartment(room).map(deckPoint)
      line(c,path.concat([path[0]]),ink,.24*guide,1,[3,5])
     }
    }
   }
   if(glow&&wayfinding){
    c.save()
    c.lineCap='round';c.lineJoin='round'
    const main='#69e5d3',spur='#a5c5d6',gold='#ffd291'
    const scale=clamp(C.s,1.4,5)
    // The selected compartment lights its nearest approaches. Segment
    // strengths interpolate in the same interval as the camera, no hard cut.
    const distance=(cue,x,y,X,Y)=>{
     if(cue.layer!==i)return 0
     let result=0
     for(const a of cue.focus){
      const dx=X-x,dy=Y-y
      const u=clamp(((a.x-x)*dx+(a.y-y)*dy)/(dx*dx+dy*dy||1))
      const gap=Math.hypot(Math.max(0,Math.abs(a.x-x-u*dx)-a.l*.5),Math.max(0,Math.abs(a.y-y-u*dy)-a.w*.5))
      result=Math.max(result,1-norm(gap,2.2,14))
     }
     return result
    }
    const light=(x,y,X=x,Y=y)=>mix(distance(prev,x,y,X,Y),distance(q,x,y,X,Y),blend)
    const segments=[]
    for(const f of d.lanes){
     const terminal=f.role==='spur'
     for(let j=2;j<f.xy.length;j+=2){
      const x=f.xy[j-2],y=f.xy[j-1],X=f.xy[j],Y=f.xy[j+1]
      segments.push({terminal,alpha:weight*mix(terminal?.45:.48,1,light(x,y,X,Y)),path:[P(x,y,z+.08),P(X,Y,z+.08)]})
     }
    }
    for(const phase of [0,1,2])for(const segment of segments){
     const {terminal,alpha,path}=segment
     if((phase===1)!==terminal)continue
     const width=phase===0?scale*2.18:terminal?Math.max(1.1,scale*.49):scale*1.1
     line(c,path,phase===0?'#051c27':terminal?spur:main,alpha,width)
    }
    for(const [x,y] of d.nodes){
     const pos=P(x,y,z+.08),alpha=weight*mix(.54,1,light(x,y))
     ring(c,...pos,scale,'#091c29',alpha,1,0,TAU,true)
     ring(c,...pos,scale,'#bdfff4',alpha,1.5)
    }
    c.restore()
   }
   if(glow&&!wayfinding)for(const f of d.lanes){
    const path=[]
    for(let j=0;j<f.xy.length;j+=2)path.push(P(f.xy[j],f.xy[j+1],z+.16))
    line(c,path,ink,guide*.18,Math.max(2,f.width*C.s*.85));line(c,path,white,guide*.41,1.1,[4.2,5.6])
   }
   const order=d.rooms.filter(a=>!a.stairLink).map(a=>{
    const active=(q.layer===i&&q.targets.includes(a)?blend:0)+(prev.layer===i&&prev.targets.includes(a)?1-blend:0)
    const related=(q.layer===i&&q.focus.includes(a)?blend:0)+(prev.layer===i&&prev.focus.includes(a)?1-blend:0)
    return {a,active,related}
   }).sort((a,b)=>+!!a.a.pin-+!!b.a.pin)
   for(const {a,active,related} of order){
    const depth=.36+active*1.65+related*.64
    const polyline=spec.compartment(a)
    const face=polyline.map(([x,y])=>P(x,y,z+depth))
    const base=polyline.map(deckPoint)
    const neutral=wayfinding?strip:a.kind==='med'?'#77f6c2':a.kind==='pod'||a.kind==='dock'?'#8fe1d5':strip
    const hue=tint(tint(neutral,white,norm(related,.02,.68)),flag,norm(active,.04,.83))
    const a0=(.29*weight+.14*C.stack)
    const extrusion=a.rank>83?1:norm(Math.max(active,related),0,.31)
    if(extrusion>.002){
     for(let j=0;j<base.length;j++){
      const k=(j+1)%face.length
      poly(c,[base[j],base[k],face[k],face[j]],hue,(a0*.42+active*.08)*extrusion,hue,a0*.46*extrusion,.82)
     }
    }
    poly(c,face,dark,.74*layer)
    poly(c,face,hue,layer*((wayfinding?.078:.16)+(wayfinding?.045:.07)*sin(a.x*.21)+.12*C.stack)+active*.26+related*.093,
     hue,layer*(.61+.22*C.stack)+active*.39,1+active*.9)
    if(weight<.002)continue
    c.save();c.globalAlpha*=norm(weight,0,.34)
    const k=weight*((wayfinding?.21:.32)+.39*related),pt=(x,y)=>P(x,y,z+depth+.03)
    const segment=(x,b,v,w,strength=.8)=>line(c,[pt(x,b),pt(v,w)],hue,strength*k,.92)
    const x=a.x,y=a.y,l=a.l,b=a.w
    for(const [cx,cy,n,m] of spec.grids(a)){
     const pitch=1.25*(a.gridScale||1),u=cx-n*pitch*.5,v=cy-m*pitch*.5
     for(let j=0;j<=n;j++)segment(u+j*pitch,v,u+j*pitch,v+m*pitch)
     for(let j=0;j<=m;j++)segment(u,v+j*pitch,u+n*pitch,v+j*pitch)
    }
    if(a.fittings){
     // Furniture symbols indicate use, not a count of beds or assigned seats.
     for(const [u,v,len,wid,detail] of spec.fittings(a)){
      poly(c,plate(u,v,len,wid).map(p=>pt(...p)),hue,.19*weight,hue,.84*k,.95)
      if(detail==='berth')segment(u-len*.24,v-wid*.5,u-len*.24,v+wid*.5)
      if(detail==='table')segment(u,v-wid*.5,u,v+wid*.5)
      if(detail==='seat'){
       segment(u+len*.25,v-wid*.4,u+len*.25,v+wid*.4,1.19)
       segment(u-len*.7,v-wid*.62,u-len*.7,v+wid*.62,1.25)
      }
      if(detail==='map'){
       const r=Math.min(len,wid)*.42
       line(c,oval(u,v,r,r,30).concat([[u+r,v]]).map(p=>pt(...p)),hue,k*1.3,1.18)
       segment(u-r,v,u+r,v);segment(u,v-r,u,v+r)
      }
     }
    }
    if(a.cells){
     for(let j=0;j<a.cells;j++){
      const dx=x-l/2+(j+.5)*l/a.cells
      poly(c,plate(dx,y,l/a.cells*.76,b*.7).map(p=>pt(...p)),hue,.22*weight,hue,.6*weight,.79)
     }
    }
    if(a.beds){
     for(const [tier,count] of a.beds)for(let j=0;j<count;j++){
      const u=x+(j-(count-1)*.5)*(l*.8/count),v=y+(a.beds.length>1?(tier===2?.24:-.24)*b:0)
      poly(c,plate(u,v,Math.min(3.6,l*.59/count),b*(a.beds.length===1?.55:.3)).map(p=>pt(...p)),hue,k*.37,hue,k,.84)
     }
     const sign=Math.min(l*.1,b*.23);segment(x-sign,y,x+sign,y,1);segment(x,y-sign,x,y+sign,1)
    }
    if(a.group==='sideBays'){
     for(const d of [-1,1]){
      segment(x-l*.42,y+b*.32*d,x+l*.36,y+b*.32*d,1)
      segment(x+l*.36,y+b*.32*d,x+l*.36,y+b*.19*d,1)
     }
     for(const u of [-.32,-.10,.12])segment(x+l*u,y-b*.16,x+l*(u+.09),y),segment(x+l*u,y+b*.16,x+l*(u+.09),y)
    }else if(h.id==='asgard'&&a.id==='cargo'){
     // The two walkways remain clear of the load grid. No landing circle.
     for(const s of [-1,1]){
      const axis=y+s*b*.39
      segment(x-l*.42,axis,x+l*.44,axis,1.11)
      for(const m of [.26,.32,.38]){
       const a=x+l*m
       segment(a,axis-.27,a-.32,axis,1.29)
       segment(a,axis+.27,a-.32,axis,1.29)
      }
     }
    }else if(h.id==='400i'&&a.id==='garage'){
     for(const s of [-1,1])segment(x-l*.39,y+s*b*.26,x+l*.39,y+s*b*.26,1)
     for(const m of [-1,1])segment(x+l*m*.33,y-b*.26,x+l*m*.33,y+b*.26,1)
    }else if(a.kind==='bay'||a.kind==='garage'||a.kind==='tender'){
     const r=Math.min(l,b)*.32
     line(c,oval(x,y,r,r,40).concat([[x+r,y]]).map(p=>pt(...p)),hue,k,.96)
     segment(x-l*.45,y,x+l*.45,y,.9)
     for(const j of [-1,1])segment(x-r*.58,y+j*r*.42,x+r*.58,y+j*r*.42)
     segment(x,y-r*.42,x,y+r*.42)
     if(a.shape==='runway'){
      for(let j=0;j<8;j++)for(const s of [-1,1])segment(x-l*.46+l*.123*j,y+b*.42*s,x-l*.42+l*.123*j,y+b*.42*s)
     }
    }
    if(['lift','shaft','power','eng','air','shield','dock','lock','station','turret','gunLift','entry','console'].includes(a.kind)){
     const g=Math.min(b,l)*.29
     if(['lift','shaft','entry'].includes(a.kind)){
      for(const s of [-1,1])line(c,[pt(x-g*.8,y+.4*g*s),pt(x,y+g*s),pt(x+g*.8,y+.4*g*s)],hue,.75*weight,.88)
     }else{
      poly(c,oval(x,y,g,g,12).map(p=>pt(...p)),hue,k*.25,hue,k,.85)
      line(c,[pt(x-g*.65,y),pt(x+g*.65,y)],hue,k,.86)
     }
    }
    if(['power','eng','engine','mech','shield','cool'].includes(a.kind)&&l>9){
     const span=Math.max(3,Math.min(7,Math.round(l*.23)))
     for(let j=0;j<span;j++){
      const u=x+l*.82*((j+.5)/span-.5)
      poly(c,plate(u,y,l*.64/span,b*.68).map(m=>pt(...m)),hue,k*.16,hue,k,.95)
      for(let side of [-1,1])segment(u-l*.24/span,y+b*side*.21,u+l*.24/span,y+b*side*.21,.98)
     }
    }
    if(a.kind==='ramp'||a.kind==='stairs'||a.kind==='ladder'||a.kind==='dock'){
     const n=Math.max(3,Math.min(10,Math.round(l*.46)))
     for(let j=1;j<=n;j++){const u=x-l*.43+j*.86*l/(n+1);segment(u,y-.32*b,u,y+.32*b)}
    }
    if((a.kind==='hab'||a.kind==='mess'||a.kind==='capt'||a.kind==='arms')&&a.l>7&&!Array.isArray(a.fittings)){
     for(const s of [-1,1])for(let j=0;j<3;j++){
      const u=x+l*((j-1)*.26),v=y+b*.31*s
      poly(c,plate(u,v,l*.21,b*.16).map(p=>pt(...p)),hue,k*.32,hue,k,.91)
     }
    }
    if(active>.002){
     const [px,py]=pt(x,y)
     const r=clamp(Math.sqrt(l*b)*C.s*.81,14,105)
     halo(c,px,py,r*1.4,hue,.14*active)
     const ripple=(t*.58+x*.097)%1
     const scan=r*(.57+.47*ripple)
     if(q.targets.length<=4){
      const path=oval(x,y,scan/C.s,scan/C.s,30)
      line(c,path.concat([path[0]]).map(p=>pt(...p)),hue,.65*(1-ripple)*active,1.3)
     }
    }
    c.restore()
   }
   if(wayfinding&&glow){
    const color='#ffd695'
    for(const a of d.transfers){
     const [x,y]=P(a.x,a.y,z+.95),r=clamp(C.s*2.1,5,14)
     const vertex=(u,v)=>[x+u*r,y+v*r]
     const icon=[vertex(-1,-1),vertex(1,-1),vertex(1,1),vertex(-1,1)]
     poly(c,icon,'#1d2931',weight,color,weight*.96,1.25)
     if(a.kind==='stairs'||a.kind==='ladder'){
      line(c,[vertex(-.64,.45),vertex(-.22,.45),vertex(-.22,0),vertex(.22,0),vertex(.22,-.45),vertex(.64,-.45)],color,weight,1.58)
     }else for(const side of [-1,1])line(c,[vertex(-.5,.16*side),vertex(0,.56*side),vertex(.5,.16*side)],color,weight,1.6)
    }
   }
   c.restore()
  }
  // A transfer spans both levels. Draw it once so it neither vanishes nor
  // doubles in brightness during the handoff between the two views.
  if(h.style==='polaris'){
   const from=h.decks.findIndex(d=>d.id==='utility'),to=h.decks.findIndex(d=>d.id==='hab')
   const relevance=cue=>cue.layer===from||cue.layer===to?1:0
   const seen=mix(relevance(prev),relevance(q),blend)
   const collar=mix(+(prev.id==='common.collars'),+(q.id==='common.collars'),blend)
   if(seen>.001)for(const stair of h.decks[from].rooms){
    if(!stair.stairLink)continue
    const {x,y,l,w}=stair,low=C.zstep(from)+.46,high=C.zstep(to)+.46
    const point=(u,v,height=u)=>P(x+l*(u-.5),y+v*w, mix(low,high,height))
    const color=tint(ink,flag,collar),shine=seen*(.52+.48*collar)
    // Simplified treads read in a small viewport; their count is symbolic.
    const count=6
    for(let j=0;j<count;j++){
     const a=j/count,b=(j+1)/count
     poly(c,[point(a,-.5,a),point(a,.5,a),point(a,.5,b),point(a,-.5,b)],dark,shine*.87)
     poly(c,[point(a,-.5,b),point(a,.5,b),point(b,.5,b),point(b,-.5,b)],color,shine*(.15+.24*b),color,shine*.84,.74)
    }
    for(const side of [-.54,.54]){
     line(c,[point(0,side),point(1,side)],color,shine,1.45)
     line(c,[point(1,side),P(90,y+side*w,high)],color,shine*.85,1)
    }
    const progress=(t*.82)%1,tip=point(progress,0)
    line(c,[point(progress-.1,-.23),tip,point(progress-.1,.23)],white,collar*sin(progress*PI),1.52)
   }
  }
  function tone(key,a,b){
   return ['main','hab','bridge','capt','atrium'].includes(key)?a:['cargo','salvage','hold','tender','lower'].includes(key)?'#70c8c6':a
  }
 }
 function drawWeapons(c,scene,C,at,t){
  const h=scene.hull,[ink,soft,flag]=h.colors,{P}=C,{q,prev,blend}=at
  if(C.hull<.003&&C.guns<.003||h.hardware&&C.guns<.003)return
  const gun=C.guns
  for(const a of h.stations){
   const x=a.x,y=a.y,z=spec.mountZ(h,a),pdc=a.group==='pdc'
   const w=(q.deck==='weapons'&&q.targets.includes(a)?blend:0)+(prev.deck==='weapons'&&prev.targets.includes(a)?1-blend:0)
   const rel=(q.deck==='weapons'&&q.focus.includes(a)?blend:0)+(prev.deck==='weapons'&&prev.focus.includes(a)?1-blend:0)
   const tone=tint(tint(ink,white,rel),flag,w)
   const base=gun?clamp(.43*gun+.28*C.hull+.37*rel+.24*w):C.hull*.56
   const intensity=mix(C.hull*.56,base,norm(gun,0,.45))
   const under=(h.id==='galaxy'&&a.id==='R1'&&C.pitch>=0)||z<h.height*.38
   if((under||a.id==='inside')&&gun<.004)continue
   const [u,v]=P(x,y,z),scale=clamp(C.s*a.w*.4,4,28)
   const pad=(px,py)=>P(px,py,z+.22)
   c.save()
   c.globalAlpha*=intensity*norm(t-x/h.length*.97,.16,.55)*(under||a.id==='inside'?norm(gun,0,.32):1)
   if(gun&&!pdc){
    line(c,[P(x,y,h.height*.5),[u,v]],tone,gun*.68,1,[3,4])
   }
   if(a.kind==='launcher'){
    const outline=plate(x,y,a.l,a.w).map(pt=>pad(...pt))
    poly(c,outline,dark,.82,tone,.9,1)
    for(let k=0;k<a.cells;k++){
     const dx=((k+.5)/a.cells-.5)*a.l
     poly(c,oval(x+dx,y,a.l/a.cells*.345,a.w*.28,8).map(pt=>pad(...pt)),tone,.28,tone,.87,.91)
    }
   }else if(a.id==='rail'){
    poly(c,plane(plate(x-a.l*.4,y,a.l*1.52,a.w*.52),z).map(C.point),tone,.34,tone,.9,1.2)
   }else if(!pdc){
    const edge=oval(x,y,a.l*.45,a.w*.43,12).map(pt=>pad(...pt))
    poly(c,edge,dark,.94,tone,.97,1.26)
    const dx=x>h.length*.61?1:-1
    for(const s of a.size?.startsWith('4 ×')?[-1.75,-.56,.56,1.75]:[-1,1]){
     const j=s*a.w*.137
     line(c,[pad(x+dx*a.l*.1,y+j),pad(x+dx*a.l*1.05,y+j)],tone,.92,1.34)
    }
    poly(c,oval(x,y,a.l*.23,a.w*.23,8).map(pt=>pad(...pt)),tone,.81,tone,.49,1.31)
   }else{
    ring(c,u,v,4.8+2*w,tone,.97,1.2)
    ring(c,u,v,2.1,tone,.9,1,0,TAU,true)
   }
   if(w>.005||rel>.005){
    const q=(t*.72+.3*x)%1
    ring(c,u,v,scale+3+13*q,tone,w*(1-q),1.4)
    halo(c,u,v,Math.min(40,scale*1.53+13),tone,w*.4)
    if(!pdc)corner(c,u,v,scale*2.35,scale*2.35,Math.min(8,scale*.51),tone,.91*w,1.3)
   }
   c.restore()
  }
 }
 function dimensions(c,scene,s,C){
  if(C.dim<.005)return
  const h=scene.hull,tone=h.colors[2],{P}=C,n=s.portrait,z=h.height/2
  const a=P(0,0,z),b=P(h.length,0,z)
  const hi=P(h.length*.5,h.minY,z),lo=P(h.length*.5,h.minY+h.beam,z)
  function rule(start,end,named,vertical){
   const x=(start[0]+end[0])*.5,y=(start[1]+end[1])*.5
   const total=Math.hypot(start[0]-end[0],start[1]-end[1]),half=Math.min(total*.34,48)
   c.save();c.translate(x,y);if(vertical)c.rotate(-PI*.5)
   for(const sign of [-1,1]){
    const u=sign*total*.5
    line(c,[[u,-7],[u,7]],tone,C.dim*.84,1.5)
    line(c,[[u,0],[sign*half,0]],tone,C.dim*.65,1)
    poly(c,[[u,0],[u-sign*9,3],[u-sign*9,-3]],tone,.95*C.dim)
   }
   label(c,named,0,0,19,tone,700,'center',C.dim,2*half-8,true)
   c.restore()
  }
  if(n){
   const x=lo[0]-22,y=b[1]+22
   rule([x,a[1]],[x,b[1]],h.length+' M',true);rule([lo[0],y],[hi[0],y],h.beam+' M',false)
  }else{
   const x=b[0]+24,y=lo[1]+22
   rule([a[0],y],[b[0],y],h.length+' M',false);rule([x,hi[1]],[x,lo[1]],h.beam+' M',true)
  }
 }

 // Keep one continuous overhead view through each set of short captions.
 const podGuide=id=>id==='sfr.pods'||id==='sfr.size'||id==='sfr.total'
 const couplingGuide=id=>id==='sfr.nozzle'||id==='sfr.collar'
 // The displayed capacity is an example loadout, never a telemetry reading.
 function transferGuide(c,s,C,at,en){
  const id=at.q.id,showPorts=couplingGuide(id)
  if(!podGuide(id)&&!showPorts)return
  const k=(id==='sfr.nozzle'?norm(at.blend,.52,1):id==='sfr.pods'?norm(at.age,0,230):1)*
   ((id==='sfr.total'||id==='sfr.collar')?1-norm(at.u,.91,1):1)
  if(k<.005)return
  const {P}=C,v=s.portrait,tone='#ffbb7d',light='#fff2d8',dark='#081b24'
  c.save();c.globalAlpha*=k
  const tag=(x,y,w,zh,eng,target,steer=1)=>{
   const z=46
   const start=[clamp(target[0],x+8,x+w-8),y+(steer===1?z:0)]
   line(c,[start,[start[0],start[1]+steer*8],target],tone,.84,1.48)
   ring(c,...target,5.3,tone,1,1.72)
   ring(c,...target,2.1,light,1,1,0,TAU,true)
   poly(c,[[x,y+6],[x+6,y],[x+w,y],[x+w,y+z-6],[x+w-6,y+z],[x,y+z]],dark,.91,tone,.49,.98)
   label(c,en?eng:zh,x+10,y+(en?23:15.4),en?17:18,light,650,'left',1,w-20)
   if(!en)label(c,eng,x+10,y+33.6,14.3,tone,530,'left',.96,w-20)
  }
  if(!showPorts)for(const side of [-1,1])for(const x of [57,69,81]){
   const y=side*10.25
   const project=(u,v)=>P(x+u,y+v,5.2)
   const frame=[[-5.4,-1.93],[-4.21,-3.64],[-3.13,-4.19],[3.13,-4.19],[4.21,-3.64],[5.4,-1.93],[5.4,1.93],[4.21,3.64],[3.13,4.19],[-3.13,4.19],[-4.21,3.64],[-5.4,1.93]]
   poly(c,frame.map(([a,b])=>project(a,b)),dark,.85,tone,.99,1.64)
   poly(c,frame.map(([a,b])=>project(a*.85,b*.85)),tone,.18,tone,.42,.89)
   for(const n of [-3.13,3.13])line(c,[project(n,-4),project(n,4)],tone,.81,1.38)
   label(c,'12',...project(0,0),clamp(C.s*2.24,13.4,20),light,700,'center',1,C.s*5,true)
  }
  const aft=P(101.6,0,6.8),forward=P(10.7,0,4.27)
  const W=Math.min(s.width*.52,379),w=Math.min(s.width*.42,272)
  if(showPorts){
   line(c,[[81,0,8.7],[91,0,6.9],[101.6,0,6.8]].map(C.point),tone,.99,3.3)
   tag(s.left+s.width-w-15,v?s.foot-59:s.top+11,w,'舰尾加油臂　受油船对接处','Fuel connection at boom tip',aft,v?-1:1)
   tag(s.left+15,s.top+11,w,'舰艏下方　人员对接口','Crew collar under the bow',forward)
   const active=id==='sfr.nozzle'?aft:forward
   ring(c,...active,10.5+1.3*Math.sin(at.age*.004),light,.88,1.72)
  }else{
   tag(v?s.left+17:s.cx-W*.42,s.top+11,W,'CR-60 油罐示例　6 × 12 SCU 共 72 SCU','CR-60 example   6 × 12 SCU = 72 SCU',P(v?51.65:69,v?10.25:-14.44,5.2))
  }
  c.restore()
 }

 function notes(c,scene,s,C,at,t,en){
  const h=scene.hull,[ink,,flag]=h.colors,{P}=C,{q}=at
  if(q.deck==='stack'){
   const k=norm(at.blend,.4,1)*(1-norm(at.u,.89,1))
   if(!s.portrait)for(const [i,d] of h.decks.entries()){
    const [x,y]=P(h.length*.93,0,C.zstep(i)),dx=x+28+i*3
    line(c,[[x,y],[dx,y]],ink,k*.54,1)
    label(c,two(i+1),dx+5,y,16,ink,600,'left',k*.88,30,true)
   }
   return
  }
  if(q.i<2||q.id.startsWith('common.end')||q.deck==='hull'&&q.target==='hull')return
  const k=norm(at.blend,.32,.9)*(1-norm(at.u,.91,1))
  if(k<.004)return
  const groups=[q.targets,...q.context].filter(a=>a.length)
  const points=[]
  for(const [i,g] of groups.entries()){
   let picks=g
   if(g.length>2||groups.length>1)picks=[g[0]]
   for(const a of picks){
    const z=q.layer>=0?C.zstep(q.layer)+(h.id==='galaxy'?0:1.8):q.deck==='weapons'?spec.mountZ(h,a):a.z??h.height*.55
    const [x,y]=P(a.x,a.y,z)
    if(x<s.left-2||x>s.left+s.width+2||y<s.top-2||y>s.foot+2)continue
    let zh=a.zh,eng=a.en.toUpperCase()
    if(g.length>1&&picks.length===1){
     zh=zh.replace(/^[左右]/,'')
     eng=eng.replace(/^(PORT|STBD) /,'')
     if(a.group==='pdc'){zh='自动近防';eng='POINT DEFENSE'}
     if(a.group==='grid'&&g.length>7){zh='两侧货网';eng='HANGAR GRIDS'}
     if(a.group==='frontguns'){zh='前遥控炮';eng='FWD REMOTES'}
     if(a.group==='nose'&&h.style==='ironclad'&&g.length===2){zh='舰艏炮位';eng='BOW GUNS'}
     if(a.size&&g.every(item=>item.size===a.size))eng=g.length+' MOUNTS  /  '+a.size
     else eng+=' ×'+g.length
    }
    if(q.id==='oi.cargo'&&a.group==='pods'){zh='两侧逃生舱';eng='ESCAPE PODS ON BOTH SIDES'}
    if(q.id==='oi.rec'&&a.id==='mess'){zh='尾部休闲区　星图台';eng='AFT LOUNGE  /  CHART TABLE'}
    if(q.id==='oi.crew'&&a.id==='capt'){zh='左舷舰长室';eng='PORT  /  CAPTAIN’S CABIN'}
    if(q.id==='oi.crew'&&a.id==='crew'){zh='右舷舰员舱';eng='STARBOARD  /  CREW QUARTERS'}
    if(q.id==='ag.bay'&&a.group==='entry'){zh='两侧舱门';eng='SIDE DOORS'}
    if(q.id==='ag.hab'&&a.id==='crew'){zh='右舷双人铺位';eng='STARBOARD  /  TWO BUNKS'}
    if(q.id==='ag.hab'&&a.id==='wash'){zh='左舷卫浴';eng='PORT  /  WASHROOM'}
    if(q.id==='gal.module'&&h.kit==='medical'){zh='医疗模块';eng='MEDICAL MODULE'}
    if(q.id==='gal.module'&&h.kit==='cargo'){zh='货运模块';eng='CARGO MODULE'}
    if(q.id==='id.pguns'){zh='有人炮塔';eng='8 MOUNTS  /  2 × S5'}
    if(q.id==='common.collars'&&h.style==='polaris'){
     zh+=' · 楼梯通机库';eng=(a.y>0?'PORT':'STBD')+' COLLAR  /  STAIRS UP'
    }
    if(q.id==='pol.tubes')eng='4 × S10  /  TUBES'
    if(q.id==='a2.release'&&a.id==='bridge'){zh='驾驶舱 · 主驾驶席投弹';eng='COCKPIT  /  PILOT RELEASE'}
    if(q.id==='a2.bombs'&&a.group==='bombs'){zh+=' · S10 巨像 × 2';eng=(a.y>0?'PORT':'STBD')+'  /  2 × S10 COLOSSUS'}
     if(q.id==='sfr.console'&&a.id==='bridge'){zh='驾驶席后方　加油控制台';eng='REFUELING CONSOLE BEHIND PILOT'}
    if(q.id==='sfr.deploy'&&a.id==='bridge'){zh='加油控制台　展开加油臂';eng='DEPLOY BOOM FROM HERE'}
    if(q.id==='id.med')eng='1 × T2   •   4 × T3'
    if(q.id==='pol.med'&&i===0)eng='4 × T2   /   MEDICAL'
    if(a.group==='sideBays'){zh='左舷小车库 × 2';eng='PORT BAYS  /  02'}
    if(a.group==='rack'){zh='两组五联装发射井';eng='2 × 5   /   S5'}
    if(q.id==='ic.collar'&&a.id==='command'){zh='左舷指挥舱';eng='PORT COMMAND POD'}
    if(a.size&&q.deck==='weapons'&&!eng.includes('×')&&!eng.includes(a.size))eng=a.size+'   /   '+eng
    points.push({a,x,y,zh,eng,primary:i===0,i:points.length})
    if(points.length>=3)break
   }
   if(points.length>=3)break
  }
  // Two dedicated label tracks keep links out of the subtitles. Assignment is
  // based on vessel axes, not on changing projected locations. No mid-pan flips.
  const vertical=s.portrait
  const topRows=[],bottomRows=[]
  for(const p of points){
   if(Math.abs(p.a.y)<.01)continue
   ;((p.a.y<0)!==vertical?topRows:bottomRows).push(p)
  }
  for(const p of points)if(Math.abs(p.a.y)<.01){
   ;(topRows.length<=bottomRows.length?topRows:bottomRows).push(p)
  }
  for(const [row,above] of [[topRows,true],[bottomRows,false]]){
   row.sort((a,b)=>a.a.x-b.a.x)
   for(let ix=0;ix<row.length;ix++){
    const p=row[ix],tone=p.primary?flag:ink
    const dim=p.primary?1:.87,k1=k*dim
    const x=p.x,y=p.y
    let edge,anchor,ty,flip,reach,width
    if(vertical){
     flip=above
     const tx=flip?s.left+12:s.left+s.width-12
     width=Math.min(s.width*.44,265)
     const span=s.height/row.length
     ty=clamp(y+(h.id==='890jump'?162*clamp((y-s.cy)/76,-1,1):y<s.cy?-162:162),s.top+46+ix*span,s.top+(ix+1)*span-46)
     anchor=tx;edge=flip?tx+12:tx-12
     const bendX=flip?s.left+Math.min(145,s.width*.2):s.left+s.width-Math.min(145,s.width*.2)
     line(c,[[x,y],[bendX,y],[edge,ty+6]],tone,k1*.59,1.23)
    }else{
     const lane=s.width/row.length
     const half=Math.min(134,lane*.36)
     const target=x+(h.id==='890jump'?112*clamp((x-s.cx)/93,-1,1):x<s.cx?-112:112)
     anchor=clamp(target,s.left+lane*ix+half+18,s.left+lane*(ix+1)-half-18)
     ty=above?s.top+42:s.foot-46
     edge=clamp(x,anchor-32,anchor+32)
     const ry=above?ty+20:ty-20,sign=above?1:-1
     const bend=x+(edge-x)*.58
     const step=ry+sign*clamp(Math.abs(y-ry)*.45,8,62)
     line(c,[[x,y],[bend,step],[edge,ry]],tone,k1*.75,1.1)
     line(c,[[edge-11,ry],[edge+11,ry]],tone,k1,2.3)
     width=half*2
    }
    const r=p.primary?7.4:5.2
    ring(c,x,y,r+2,dark,k,1,0,TAU,true)
    ring(c,x,y,r,tone,k1,1.1)
    ring(c,x,y,r*.43,tone,k1,1,0,TAU,true)
    const v=(t*.72+p.i*.26)%1
    ring(c,x,y,r+v*15,tone,k1*.68*(1-v),1)
    const align=vertical?(flip?'left':'right'):'center'
    const tx=anchor,blockX=vertical?(flip?anchor+width*.48:anchor-width*.48):anchor
    if(p.primary)for(const dir of [-1,1]){
     const off=dir*(r+6+1.8*sin(t*3))
     poly(c,[[x+off,y],[x+off+6*dir,y-3.2],[x+off+6*dir,y+3.2]],tone,k1*.9)
    }
    c.save();c.globalAlpha*=k*.7;c.translate(blockX,ty-3);c.scale(width*.68,43)
    const a=c.createRadialGradient(0,0,0,0,0,1)
    a.addColorStop(0,'#020c15f9');a.addColorStop(.49,'#020c15ca');a.addColorStop(1,'#020c1500')
    c.fillStyle=a;c.fillRect(-1,-1,2,2);c.restore()
    if(en)label(c,p.eng,tx,ty-3,20,tone,700,align,k1,width)
    else{
     label(c,p.zh,tx,ty-12,vertical?22:20,tone,700,align,k1,width)
     label(c,p.eng,tx,ty+7,vertical?15.6:14,white,500,align,k1*.89,width,true)
    }
   }
  }
 }
 // Orthographic locators come from the exact mesh, including the open
 // struts. Rasterize once for this tour, then reuse while markers move.
 function galaxyLocator(c,scene,top,x,y,a){
  const slot=top?'galaxyTop':'galaxySide'
  const span=top?60:25
  if(!scene[slot]){
   const surface=document.createElement('canvas')
   surface.width=660;surface.height=span*6
   const g=surface.getContext('2d')
   const P=(x,y,z)=>[x*6,top?(30+y)*6:(25-z)*6]
   const pose={P,point:p=>P(...p),s:6,hull:1,dim:1,pitch:top?90:0,guns:0}
   drawSkin(g,{hull:scene.hull,body:scene.body},pose,6)
   scene[slot]=surface
  }
  c.drawImage(scene[slot],x,y,110*a,span*a)
 }
 function rail(c,scene,s,C,at,t,en){
  const h=scene.hull,[ink,soft,flag]=h.colors
  const {left,top,foot,rail,width,W,H,portrait}=s
  const x=left+width+19,x1=W-left,n=h.decks.length,{q}=at
  const active=q.layer
  const prior=at.prev,blend=at.blend
  const level=j=>mix(+(prior.layer===j),+(active===j),blend)
  const fill=j=>mix(+(prior.deck==='stack'||prior.layer===j),active===j?1:q.deck==='stack'?norm(at.u*n*1.57-j,0,.45):0,blend)
  if(portrait){
   const y=foot+102,step=width/n
   for(let i=0;i<n;i++){
    const k=x1-width+i*step
    const tone=tint(ink,flag,level(i)),opacity=fill(i)
    line(c,[[k,y],[k+step-6,y]],tone,mix(.25,1,opacity),3.2)
    label(c,two(i+1),k+step*.5-3,y+18,17,tone,700,'center',mix(.62,1,opacity),step-8,true)
   }
   return
  }
  const topY=top+32,botY=foot-18,avail=botY-topY
  const mini=Math.min(136,avail*.27)
  const pitch=Math.min(67,(avail-mini-55)/n)
  const first=topY+62
  label(c,en?'DECK INDEX':'分层索引',x,topY,18,white,650)
  label(c,'/  '+two(n),x1,topY,16,ink,500,'right',.95,54,true)
  textDash(c,x,topY+20,36,Math.max(90,rail-66),ink,.66,t)
  for(let i=0;i<n;i++){
   const j=n-i-1,d=h.decks[j],y=first+i*pitch
   const intensity=level(j),accent=tint(ink,flag,intensity)
   const p=fill(j)
   const row=c.createLinearGradient(x,y,x1,y)
   row.addColorStop(0,accent+'2c');row.addColorStop(1,accent+'00')
   c.save();c.globalAlpha*=p;c.fillStyle=row;c.fillRect(x-3,y-pitch*.43,rail-17,pitch*.87);c.restore()
   line(c,[[x-4,y-pitch*.38],[x-4,y+pitch*.38]],accent,.21+.79*p,1+intensity*1.7)
   label(c,two(j+1),x+7,y,16,accent,650,'left',.55+p*.45,26,true)
   if(en)label(c,d.en.toUpperCase(),x+40,y,16,tint(ink,white,intensity),h.id==='galaxy'?600:Math.round(mix(510,680,intensity)),'left',.83+p*.17,rail-64)
   else{
    label(c,d.zh,x+40,y-7,17.5,tint(white,flag,intensity),h.id==='galaxy'?600:Math.round(mix(500,670,intensity)),'left',.74+.26*p,rail-64)
    label(c,d.en.toUpperCase(),x+40,y+10.5,13.4,ink,500,'left',.61+.36*p,rail-64,true)
   }
  }
  // Side-on lift index; the highlighted elevation is only the zone datum.
  const sw=rail-31,sz=sw/h.length
  const sy=botY-13,fx=x+3
  const pt=([u,z])=>[fx+u*sz,sy-z*sz]
  const previous=prior.layer>=0?h.decks[prior.layer].z:null,next=active>=0?h.decks[active].z:null
  const hot=previous!=null&&next!=null?mix(previous,next,blend):next??previous
  const visible=mix(+(previous!=null),+(next!=null),blend)
  function eachPicked(draw){
   if(blend<1)draw(prior,1-blend)
   if(blend>0)draw(q,blend)
  }
  const k=h.height*sz
  const available=sy-k-47-(first+(n-.5)*pitch)
  if(available>83){
   // A fixed bow-left mini plan keeps port and starboard readable during orbit.
   const a=Math.min(sz,(available-29)/h.beam)
   const left=x+(sw-h.length*a)*.5
   const y=sy-k-47-(available-17)*.5
   const at=([u,v])=>[left+u*a,y+(v-h.minY-h.beam*.5)*a]
   const oy=at([0,h.minY])[1]-9,by=at([0,h.minY+h.beam])[1]+9
   line(c,[[x,y],[x+sw,y]],ink,.22,1,[6,3])
   if(h.id==='galaxy')galaxyLocator(c,scene,true,left,y-h.beam*a*.5,a)
   else{
    for(const p of h.parts)poly(c,p.map(at),ink,.074,ink,.67,.76)
    for(const p of h.panelLines)poly(c,p.map(at),ink,.055,ink,.35,.56)
   }
   const marked=cue=>cue.layer>=0||cue.deck==='weapons'
   eachPicked((cue,opacity)=>{
    if(marked(cue))for(const room of cue.targets)poly(c,spec.compartment(room).map(at),flag,.63*opacity,flag,.99*opacity,1)
   })
   const column=cue=>marked(cue)?cue.x:h.length*(.5+.47*sin(t*.58))
   const tx=left+a*mix(column(prior),column(q),blend)
   const cursor=tint(ink,flag,mix(+marked(prior),+marked(q),blend))
   line(c,[[tx,oy+1],[tx,by-1]],cursor,.68,1,[5,3])
   poly(c,[[tx,oy+4],[tx-3.7,oy-1],[tx+3.7,oy-1]],cursor,.96)
   poly(c,[[tx,by-4],[tx-3.7,by+1],[tx+3.7,by+1]],cursor,.96)
   label(c,en?'STBD':'右舷  STBD',x,oy-3,13,ink,540,'left',.76,sw*.42,true)
   label(c,en?'PORT':'左舷  PORT',x+sw,by+1,13,ink,540,'right',.76,sw*.42,true)
  }
  label(c,en?'SIDE PROFILE':'侧视定位',x,sy-k-19,14.2,ink,600,'left',.82,rail-60)
  if(h.id==='galaxy')galaxyLocator(c,scene,false,fx,sy-k,sz)
  else{
   for(const p of h.sideParts)poly(c,p.map(pt),ink,.11,ink,.61,.87)
   for(const p of h.drawing.sidePanels)poly(c,p.map(pt),ink,.07,ink,.32,.67)
  }
  if(hot!==null&&visible>.002){
   const y=sy-hot*sz
   line(c,[[fx-4,y],[fx+sw+3,y]],flag,.96*visible,1.54)
   poly(c,[[fx-2,y],[fx-10,y-4],[fx-10,y+4]],flag,.95*visible)
   eachPicked((cue,opacity)=>{
    if(cue.layer>=0)for(const a of cue.targets)ring(c,fx+a.x*sz,y,2.65,white,opacity,1,0,TAU,true)
   })
  }
  for(let i=0;i<=13;i++){
   const tx=x+sw*i/13
   line(c,[[tx,botY],[tx,botY+(i%3===0?6:3)]],ink,.56,.87)
  }
 }
 // Ship logos are the same local SVGs used by the startup panel. Retint
 // their alpha only, once per source, to keep dark wordmarks legible.
 const marks=new WeakMap()
 function wordmark(icon,tone){
  if(!root.document||!icon?.naturalWidth)return icon
  const cached=marks.get(icon)
  if(cached?.src===icon.src&&cached.tone===tone)return cached.surface
  const surface=root.document.createElement('canvas')
  surface.width=surface.height=288
  const g=surface.getContext('2d')
  if(!g)return icon
  g.drawImage(icon,0,0,288,288)
  g.globalCompositeOperation='source-in'
  g.fillStyle=tone;g.fillRect(0,0,288,288)
  marks.set(icon,{src:icon.src,tone,surface})
  return surface
 }
 function strip(c,scene,s,C,at,t,en,icon){
  const h=scene.hull,[ink,soft,flag]=h.colors
  const {W,H,cx,cy,left,top,foot,width,height,portrait,compact}=s
  const right=W-left
  const q=at.q
  const code=h.code
  const y=portrait?65:64
  const fade=norm(t,0,.64)
  c.save();c.globalAlpha*=.24+fade*.76
  let x=left+2
  if(icon?.complete&&icon.naturalWidth){
   const size=portrait?83:92
   c.save();c.globalAlpha*=.97
   c.drawImage(wordmark(icon,ink),x,y-size*.5,size,size)
   c.restore()
   x+=size+16
   line(c,[[x-3,y-31],[x-3,y+31]],ink,.36)
   x+=18
  }
  const rowWidth=portrait?W-2*left-207:compact?420:536
  label(c,en?brand[code]:brandZh[code]+'   /   '+brand[code],x,y-24,portrait?17:16,ink,600,'left',.91,rowWidth,true)
  const shipName=en?h.name.toUpperCase():h.zh
  const w=portrait?36:39
  label(c,shipName,x,y+12,w,white,740,'left',1,rowWidth)
  const span=Math.min(rowWidth,c.measureText(shipName).width)
  const alt=en?h.kind.toUpperCase():h.name.toUpperCase()
  if(rowWidth-span>112)label(c,'/  '+alt,x+span+18,y+17,19,ink,600,'left',.86,rowWidth-span-18,true)
  const stats=[
   [en?'LENGTH':'全长',h.length,'M'],[en?'BEAM':'舰宽',h.beam,'M'],
   [en?'CREW':'编制',h.crew,''],[en?'CARGO':'标称货容',h.cargo.toLocaleString('en-US'),'SCU']
  ]
  const end=right-(portrait?0:172),step=portrait?width/4:clamp((end-(x+rowWidth+16))/4,119,167)
  const baseline=portrait?top-31:y
  for(let i=0;i<4;i++){
   const [key,value,unit]=stats[i],x=end-step*(4-i)
   line(c,[[x,baseline-(portrait?9:26)],[x,baseline+(portrait?14:25)]],ink,.27)
   if(portrait){
    label(c,key,x+13,baseline,15,ink,600)
    label(c,value+(unit?' '+unit:''),x+step-12,baseline,18,white,700,'right',.96,step-(i===3?82:60),true)
   }else{
    label(c,key,x+18,baseline-17,15,ink,500)
    label(c,value,x+18,baseline+11,25,white,650,'left',.96,step-54,true)
    const n=c.measureText(String(value)).width
    label(c,unit,x+22+Math.min(step-54,n),baseline+12,14.5,ink,600,'left',.9,32,true)
   }
  }
  const hy=top-10
  line(c,[[left,hy],[right,hy]],ink,.31)
  line(c,[[left,hy],[left+52,hy],[left+60,hy-4],[left+190,hy-4]],ink,.82,1.7)
  chevs(c,right-60,hy-3,ink,8,t)
  c.restore()
  const m=portrait?14:18
  corner(c,cx,top+height*.5,width,height,m,ink,.39,1.34)
  if(!portrait){
   for(const j of [-1,1])for(let i=0;i<17;i++){
    const x=cx+j*(width*.5-2),y=top+(i+2)*height/20
    line(c,[[x,y],[x-j*(i%4?3:10),y]],ink,i%4?.23:.54,.88)
   }
  }
  const group=q.layer>=0?h.decks[q.layer]:q.deck==='weapons'?{zh:'武备与火控',en:'BATTERIES'}:q.deck==='stack'?{zh:'全舰分层',en:'DECK STACK'}:{zh:'舰体总览',en:'OVERALL'}
  const align=left+14
  const count=two(at.i+1)+' / '+two(scene.cues.length)
  const value=en?group.en.toUpperCase():group.zh
  const k=portrait?foot+36:foot+27
  label(c,count,align,k,portrait?19:18,ink,640,'left',.88,96,true)
  const tx=align+109
  label(c,value,tx,k,portrait?25:24,white,680,'left',.96,portrait?width*.48:350)
  const used=c.measureText(value).width
  if(!en&&!portrait)label(c,group.en.toUpperCase(),tx+used+15,k+2,16.3,ink,550,'left',.77,width*.33,true)
  const status=en?'REFERENCE SCHEMATIC':portrait?'分区示意':'分区示意   /   REFERENCE'
  label(c,status,portrait?right-10:left+width-14,k,portrait?17.6:14.5,ink,540,'right',.71,portrait?152:214)
  if(!portrait){
   label(c,scene.role==='pilot'?(en?'PILOT':'驾驶员导览'):(en?'COMMAND':'舰长导览'),left+width+19,k,16,white,620,'left',.91,125)
   const sec=Math.max(0,Math.ceil(scene.cues.at(-1).endMs/1000-t))
   label(c,two(Math.floor(sec/60))+':'+two(sec%60),right,k,17,ink,550,'right',.88,68,true)
  }
  const ey=k+(portrait?34:24),pl=left+10,pr=right-10
  for(const [i,q] of scene.cues.entries()){
   const a=pl+(pr-pl)*i/scene.cues.length,b=pl+(pr-pl)*(i+1)/scene.cues.length-4
   line(c,[[a,ey],[b,ey]],ink,.22,2.3)
   if(i<=at.i)line(c,[[a,ey],[mix(a,b,i===at.i?at.u:1),ey]],i===at.i?flag:ink,.88,2.65)
  }
 }

 // Measured pauses in Precision and Nourish. Keep one camera move and one
 // audio cue through each pair of captions; no extra seek or timer on replay.
 const cabinBreaks={
  'ag.size':2170,'ag.bay':2280,'ag.grid':4570,'ag.hab':2890,'ag.guns':2440,
  'oi.home':2130,'oi.size':2070,'oi.crew':3380,'oi.lift':2100,
  'oi.cargo':2880,'oi.bike':2080,'oi.guns':1870
 }
 function cabinCaption(q,age){
  const split=cabinBreaks[q.id]
  if(!split)return q
  const cut=q.en.indexOf(/^(?:oi\.(?:home|bike))$/.test(q.id)?', ':'. ')+1
  const zh=q.zh.indexOf('　')
  if(!cut||zh<1)return q
  // Normalize only the visible model name; retain the original VO script.
  const en=(age<split?q.en.slice(0,cut):q.en.slice(cut+1)).replace('X one bike','X1 bike')
  return {en,zh:age<split?q.zh.slice(0,zh):q.zh.slice(zh+1)}
 }
 function captions(c,s,scene,at,t,on,en){
  const q=at.q,[ink,soft,flag]=scene.hull.colors
  const middle=s.W/2,room=s.W-2*s.left
  const y=s.H-(s.portrait?82:53)
  const k=norm(at.age,0,152)*(at.i===scene.cues.length-1?1:1-norm(t*1000,q.until-205,q.until))
  if(!on){
   const terms={MAN:'有人炮塔',REMOTE:'遥控炮塔',PDC:'点防御',PADS:scene.hull.id==='hullc'?'外挂货架':'停机坪',SEATS:'座位',MODULE:'模块',CABINS:'客舱',GRIDS:'货网','FUEL PODS':'燃料罐'}
   const info=en?scene.hull.summary.replace(/\bMAN\b/g,'MANNED'):scene.hull.summary
    .replace(/\b(\d+)\s+(FUEL PODS|MAN|REMOTE|PDC|PADS|SEATS|MODULE|CABINS|GRIDS)\b/g,(_,n,key)=>terms[key]+' × '+n)
    .replace(/\bEXPLORER\b/g,'探索型').replace(/\bTOURING\b/g,'旅行型').replace(/(\d+\s*×\s*S\d+)\s+EACH/g,'每座 $1').replace(/\bEACH\b/g,'每座')
   label(c,'//  '+info,middle,y-4,18,ink,600,'center',.9,room,true)
   label(c,en?'REFERENCE FIT   •   CHECK CURRENT LOADOUT':'按标准配置示意   ·   请以本舰实际配置为准',middle,y+21,15.5,white,500,'center',.66,room)
   return
  }
  const p=s.portrait?24.2:23.8
  const field=(speaker,value,dy)=>{
   label(c,' ',0,0,p,white,600,'left',.1)
   const n=speaker?c.measureText(speaker).width:-18,m=c.measureText(value).width
   const a=Math.min(1,room/(m+n+18)),x=middle-(m+n+18)*a*.5
   label(c,speaker,x,y+dy,p,flag,670,'left',k,n*a)
   label(c,value,x+(n+18)*a,y+dy,p,white,600,'left',k,m*a)
  }
  label(c,' ',0,0,p,white,600,'left',.1)
  const rows=[]
  const caption=cabinCaption(q,at.age)
  for(const [speaker,value,english] of [['伊森',caption.zh,false],['Eason',caption.en,true]]){
   const n=c.measureText(value).width
   if(n+c.measureText(speaker).width+18>room*1.076&&s.portrait){
    const cuts=[]
    for(let i=1;i<value.length;i++)if(english?value[i]===' ':true){
     const first=value.slice(0,i).trim(),last=value.slice(i).trim()
     let d=Math.abs(n*.51-c.measureText(first).width)
     if(/[。！？，.,!?;]$/.test(first)||(!english&&value[i]===' '))d-=70
     cuts.push({d,first,last})
    }
    const best=cuts.sort((a,b)=>a.d-b.d)[0]
    if(best){rows.push([speaker,best.first],['',best.last]);continue}
   }
   rows.push([speaker,value])
  }
  for(const [i,[speaker,value]] of rows.entries())field(speaker,value,(i-(rows.length-1)/2)*32.5)
 }
 function draw(canvas,scene,ms=0,options={}){
  if(!canvas||!scene||!canvas.width||!canvas.height)return null
  const c=canvas.getContext('2d',{alpha:false})
  if(!c)return null
  ms=clamp(Number(ms)||0,0,scene.durationMs)
  // Hold the last spoken frame through natural completion. Skip and urgent
  // events still interrupt immediately, and this does not add a new cue.
  if(options.live)ms=Math.min(ms,scene.cues.at(-1).endMs)
  const s=bounds(canvas.width,canvas.height),t=ms*.001,at=moment(scene,ms),C=camera(scene,s,at,t)
  const h=scene.hull,[ink]=h.colors,en=!!options.en
  c.save();c.setTransform(s.scale,0,0,s.scale,0,0)
  c.lineJoin='round';c.lineCap='butt'
  sky(c,h,s,t)
  c.save();c.beginPath();c.rect(s.left-1,s.top,s.width+2,s.height);c.clip()
  stageGrid(c,h,s,C,t)
  drawSkin(c,scene,C,t)
  drawDecks(c,scene,C,at,t)
  drawWeapons(c,scene,C,at,t)
  dimensions(c,scene,s,C)
  notes(c,scene,s,C,at,t,en)
  if(h.family==='starfarer')transferGuide(c,s,C,at,en)
  c.restore()
  rail(c,scene,s,C,at,t,en)
  strip(c,scene,s,C,at,t,en,options.logo)
  captions(c,s,scene,at,t,options.captions!==false,en)
  if(h.code==='DRAK'){
   c.globalAlpha=.065+.015*sin(t*5.45)
   c.fillStyle='#070401'
   for(let y=1;y<s.H;y+=4)c.fillRect(0,y,s.W,1.4)
   c.globalAlpha=1
  }
  const fade=options.live?0:norm(ms,scene.durationMs-455,scene.durationMs)
  if(fade>0){c.fillStyle=dark;c.globalAlpha=fade*.86;c.fillRect(0,0,s.W,s.H)}
  c.restore()
  return {index:at.i,cue:at.q,progress:ms/scene.durationMs,elapsedMs:ms}
 }

 // The host must explicitly choose a confirmed bridge role. Passing a ship alone,
 // matching a manufacturer or opening a pilot panel must never start playback.
 let live=null
 function available(ship){return !!words?.ships.includes(spec?.resolve(ship)?.id)}
 function timeline(ship,timings,role='captain'){
  const s=compile(ship,timings,role)
  return s?{ship:s.hull.id,durationMs:s.durationMs,cues:s.cues.map(({id,en,zh,pause,deck,target,startMs,endMs,until})=>
   ({id,en,zh,pause,deck,target,startMs,endMs,until}))}:null
 }
 function state(){
  if(!live)return {active:false}
  const s=live
  return {active:true,ship:s.scene.hull.id,role:s.scene.role,index:s.index,cue:s.scene.cues[s.index]?.id,
   durationMs:s.scene.durationMs,elapsedMs:s.elapsedMs,phase:s.phase,maker:s.ap.maker,paused:s.paused,audio:s.audio.status(),volume:s.audio.gain(),captions:s.captions}
 }

 // Keep the real console mounted under the opening. Only the aperture is drawn
 // during travel. The large ship renderer runs again after the reveal, not per scanline.
 const makers={rsi:'RSI',robertsspaceindustries:'RSI',drake:'DRAK',drak:'DRAK',drakeinterplanetary:'DRAK',aegs:'AEGS',aegis:'AEGS',aegisdynamics:'AEGS',orig:'ORIG',origin:'ORIG',originjumpworks:'ORIG',anvil:'ANVL',anvl:'ANVL',misc:'MISC',crus:'CRUS',crusader:'CRUS'}
 function makeAperture(opt,h){
  const name=String(opt.maker||'').trim().toLowerCase().replace(/[^a-z]/g,'')
  const maker=makers[name]||h.code
  const reduced=root.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches||opt.motion===false
  const [open,close]=({DRAK:[1880,1730],RSI:[1680,1570],ORIG:[1810,1630],AEGS:[1450,1360],CRUS:[1720,1540],ANVL:[1560,1460],MISC:[1670,1540]})[maker]||[880,685]
  const a={maker,ink:h.colors[0],open:reduced?0:open,close:reduced?0:close}
  if(!reduced&&maker==='DRAK'){
   // Fixed, low-contrast phosphor texture with a gently rolling offset. Colours
   // never invert. The low duty cycle preserves the underlying dark cockpit.
   const tile=document.createElement('canvas')
   tile.width=360;tile.height=90
   const c=tile.getContext('2d'),data=c.createImageData(tile.width,tile.height)
   let seed=47109
   for(let i=0;i<data.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const n=seed>>>24
    data.data[i]=255;data.data[i+1]=182+(n>>3);data.data[i+2]=79+(n>>2)
    data.data[i+3]=Math.round(14+n*n*.0033)
   }
   c.putImageData(data,0,0);a.tile=tile
  }
  return a
 }
 function apertureDock(s){
  let {dock}=s.opts
  try{if(typeof dock==='function')dock=dock()}catch{dock=null}
  const rect=dock?.getBoundingClientRect?.(),w=s.node.clientWidth,h=s.node.clientHeight
  if(rect&&w>0&&h>0){
   const l=clamp(rect.left/w),r=clamp(rect.right/w),t=clamp(rect.top/h),b=clamp(rect.bottom/h)
   if(r-l>.024&&b-t>.026&&(r-l)*(b-t)<.92){
    return [(l+r)*.5,(t+b)*.5,r-l,b-t]
   }
  }
  if(s.ap.dock)return s.ap.dock
  return w<h?[.5,.315,.71,.26]:s.ap.maker==='DRAK'?[.742,.446,.32,.416]:[.748,.419,.334,.39]
 }
 function crtPath(c,x,y,w,h,curve,beat){
  const dx=w*.5,dy=h*.5,k=curve*.145,side=curve*Math.min(w*.02,h*.07)
  const bow=dy*k,rim=dy-bow
  const drift=beat*Math.min(h*.12,w*.003)
  const r=Math.min(dx*.062,dy*.19)*curve
  const p=new Path2D()
  p.moveTo(x-dx+r+side,y-rim)
  p.bezierCurveTo(x-w*.235,y-dy-bow*.31+drift,x+w*.225,y-dy-bow*.36-drift,x+dx-r-side,y-rim)
  p.quadraticCurveTo(x+dx-side,y-rim,x+dx-side*.76,y-rim+r)
  p.quadraticCurveTo(x+dx+side*.76,y,x+dx-side*.76,y+rim-r)
  p.quadraticCurveTo(x+dx-side,y+rim,x+dx-r-side,y+rim)
  p.bezierCurveTo(x+w*.235,y+dy+bow*.31-drift,x-w*.225,y+dy+bow*.36+drift,x-dx+r+side,y+rim)
  p.quadraticCurveTo(x-dx+side,y+rim,x-dx+side*.76,y+rim-r)
  p.quadraticCurveTo(x-dx-side*.76,y,x-dx+side*.76,y-rim+r)
  p.quadraticCurveTo(x-dx+side,y-rim,x-dx+r+side,y-rim)
  p.closePath()
  return p
 }
 function apertureFrame(s,u,now){
  const {canvas,overlay,ap}=s,c=overlay.getContext('2d')
  const W=overlay.width,H=overlay.height,scale=Math.min(W/1200,H/700)
  const [ax,ay,aw,ah]=ap.dock,maker=ap.maker,drake=maker==='DRAK',glass=maker==='ORIG'
  c.clearRect(0,0,W,H)
  if(u<=0)return
  // A fifth-order ease leaves the source still at both ends, including the
  // last nearly transparent frames on retraction. Start inside the graphic,
  // not at the bounds of the entire console section.
  const hermite=(a,b)=>{const k=clamp((u-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
  const e=hermite(.095,1),z=1-e,flare=hermite(.046,.50)*(1-hermite(.61,1))
  const x=(ax+(.5-ax)*e)*W,y=(ay+(.5-ay)*e)*H
  const minW=Math.min(.061,aw*.116),minH=drake?Math.min(.0062,ah*.024):Math.min(.043,ah*.096)
  const grow=hermite(0,1),ignition=hermite(0,.59)
  const w=W*mix(minW,1,(drake?.245*ignition+.755*grow:.106*ignition+.894*grow))
  const h=H*mix(minH,1,drake?.027*ignition+.973*hermite(.267,1):.077*ignition+.923*hermite(.055,1))
  const dx=w*.5,dy=h*.5,x0=x-dx,x1=x+dx,y0=y-dy,y1=y+dy
  const beat=sin(now*.014)*.68+sin(now*.023)*.32,curve=1-hermite(.57,1)
  const ink=ap.ink
  let path
  if(drake)path=crtPath(c,x,y,w,h,curve,beat)
  else{
   path=new Path2D()
   if(glass)path.roundRect(x0,y0,w,h,Math.min(w*.18,h*.235,96*scale)*curve)
   else{
    const d=Math.min(dx*.26,dy*.35,(maker==='RSI'?45:26)*scale)*curve
    const a=maker==='RSI'?d*.18:d
    path.moveTo(x0+d,y0);path.lineTo(x1-a,y0);path.lineTo(x1,y0+a)
    path.lineTo(x1,y1-d);path.lineTo(x1-d,y1);path.lineTo(x0+a,y1);path.lineTo(x0,y1-a);path.lineTo(x0,y0+d);path.closePath()
   }
  }
  c.save()
  const alpha=hermite(.015,drake?.44:.49)
  c.clip(path)
  c.globalAlpha=alpha;c.fillStyle=drake?'#261b0e':'#061421';c.fillRect(x0,y0,w,h)
  // Aspect-preserving crop keeps the ship in proportion on tall and square displays.
  const mag=Math.max(w/W,h/H)*(1+.09*z),iw=W*mag,ih=H*mag
  const sx=x-iw*.5,sy=y-ih*.5
  c.globalAlpha=alpha*(drake?hermite(.263,.68):hermite(.096,.45))
  if(drake&&u<.89){
   // The central roll of a CRT settles horizontally before vertical lock.
   const bands=Math.ceil(h/Math.max(5,12*scale))
   for(let i=0;i<bands;i++){
    const f=i/bands,sh=h/bands
    const offset=curve*(1-norm(u,.31,.83))*(sin(i*.61+now*.026)+sin(i*.17-now*.012))*.006*w
    const sY=((y0+f*h-sy)/ih)*H
    c.drawImage(canvas,0,sY,W,(sh+.9)*H/ih,sx+offset,y0+f*h,iw,sh+.9)
   }
  }else c.drawImage(canvas,sx,sy,iw,ih)
  if(drake){
   const residual=alpha*(1-hermite(.295,.85)),shine=hermite(.012,.315)*(1-hermite(.297,.688))
   c.fillStyle=ap.pattern||(ap.pattern=c.createPattern(ap.tile,'repeat'))
   c.save()
   c.translate(-Math.floor((now*.22)%360),-Math.floor((now*.15)%90));c.scale(1.5,1.17)
   c.globalAlpha=residual*.48;c.fillRect(0,0,W+420,H+115)
   c.restore()
   const st=Math.max(2.8,4*scale)
   c.globalAlpha=residual*.215;c.fillStyle='#221303'
   for(let j=y0+now*.03%st;j<y1;j+=st)c.fillRect(x0,j,w,st*.42)
   const sweep=mix(y0,y1,norm(u,.1,.74)),band=Math.max(2,Math.min(h*.48,H*.065))
   const bar=c.createLinearGradient(0,sweep-band,0,sweep+band)
   bar.addColorStop(0,'#ffd17200');bar.addColorStop(.49,'#ffd1729c')
   bar.addColorStop(1,'#ffd17200')
   c.fillStyle=bar;c.globalAlpha=flare*.31;c.fillRect(x0,y0,w,h)
   for(let j=0;j<8;j++){
    const k=j/7-.5,phase=j*.67+now*.011
    c.beginPath()
    for(let i=0;i<=50;i++){
     const f=i/50,p=f-.5
     const yy=y+k*h*(.892-.43*p*p)+Math.min(h*.069,H*.006)*(sin(phase+f*10)+.51*sin(phase*2+f*27)+.34*sin(f*105+phase))
     if(i)c.lineTo(x0+w*f,yy)
     else c.moveTo(x0,yy)
    }
    c.globalAlpha=shine*(.077+.095*(.5+.5*sin(phase*.4)))
    c.strokeStyle=ink;c.lineWidth=scale*(1.5+j%3);c.stroke()
   }
  }else{
   const sweep=x0+w*norm(u,.06,.892),stroke=w*(glass?.31:.14)
   const band=c.createLinearGradient(sweep-stroke,y0,sweep+stroke,y0+stroke*.52)
   band.addColorStop(0,ink+'00');band.addColorStop(.51,ink+'3a');band.addColorStop(1,ink+'00')
   c.globalAlpha=.60*flare;c.fillStyle=band;c.fillRect(x0,y0,w,h)
  }
  c.restore()
  if(!flare)return
  c.save()
  c.strokeStyle=ink;c.fillStyle=ink
  for(const [n,opacity] of drake?[[16,.025],[8,.065],[4,.115],[1.85,.675]]:[[5,.072],[1.4,.70]]){
   c.globalAlpha=flare*opacity;c.lineWidth=Math.max(.65,n*scale);c.stroke(path)
  }
  if(!drake&&!glass){
   const d=Math.min(51*scale,dx*.24,dy*.36)*curve
   c.lineWidth=Math.max(1.5,2.4*scale)
   for(const sign of [-1,1]){
    c.save();c.translate(x+dx*sign,y+dy*sign);c.scale(-sign,-sign)
    c.globalAlpha=flare*.92;c.beginPath()
    c.moveTo(d*1.91,-4);c.lineTo(d,-4);c.lineTo(-4,d);c.lineTo(-4,d*1.91);c.stroke()
    const step=maker==='ANVL'?8:5
    for(let i=0;i<(maker==='MISC'?3:maker==='AEGS'?8:5);i++){
     const l=(2.1*d+i*step*scale)
     c.globalAlpha=flare*(.24+.57*hermite(.15+i*.05,.29+i*.05))
     if(maker==='RSI'){
      c.beginPath();c.moveTo(l,-4);c.lineTo(l+5*scale,-12);c.stroke()
     }else c.fillRect(l,-11*scale,scale*2,(i%2?4:8)*scale)
    }
    c.restore()
   }
  }
  c.restore()
 }

 // A single locally packaged recording drives both captions and the moving
 // diagram. An editor time sheet has no recording associated with it.
 function narration(s){
  const {opts,scene}=s
  const prefs=()=>root.latitudePrefs||{}
  const role=scene.role
  const file='v5/command-tour-'+scene.hull.id+(role==='pilot'?'-pilot':'')+'.mp3'
  const supported=scene.recorded&&typeof root.Audio==='function'
  const start=performance.now()
  const duration=(v,builtIn)=>v===true?builtIn:finite(v)?clamp(v,0,15000):0
  const auto=opts.automatic===true,estimate=auto&&!prefs().tourSignals
  const welcome=estimate?duration(prefs()[role==='pilot'?'tourGreetingPilot':'tourGreetingCaptain'],scene.cues[0].endMs):0
  const cabin=estimate&&['400i','600iexplorer','600itouring','890jump'].includes(scene.hull.id)?duration(prefs().tourCabin,9980):0
  const power=Number(opts.powerElapsedMs)||0,seat=Number(opts.seatElapsedMs)||0
  const cabinIn=Math.max(30000-seat,3000+(welcome?8500:0)-power)
  let cabinAt=start+cabinIn,cabinEnd=cabin?cabinAt+cabin:0
  let holdUntil=0,skip=false,failed=false,muted=false,track=null,serial=0,disposed=false
  let waiting=0,prior=0,gainAt=0,started=false,enabled=false
  const volume=()=>clamp((finite(opts.volume)?opts.volume:finite(prefs().tourVolume)?prefs().tourVolume:55)/100)
  const allowed=()=>supported&&opts.voice!==false&&prefs().audioEnabled!==false&&prefs().tourVoice!==false&&prefs()[role+'Output']!=='off'&&volume()>0
  function external(ms){
   cabinAt=performance.now()
   cabinEnd=ms>0?cabinAt+ms:0
  }
  function greeted(ms){
   if(!auto||s.index>0||s.phase==='closing')return
   skip=true
   holdUntil=performance.now()+Math.max(0,ms)+120
   if(s.phase==='playing')sync()
  }
  function adjust(now){
   if(!track)return
   const target=volume()*(now>=cabinAt&&now<cabinEnd ? .24 : 1)
   // Ramp the unscaled mix. The receiver owns the final speech level.
   const current=root.SLNarration?.gain?.(track)??track.volume
   const step=gainAt?1-Math.exp(-Math.max(0,now-gainAt)/(target<current?60:210)):1
   const next=clamp(mix(current,target,step))
   if(root.SLNarration?.setGain)root.SLNarration.setGain(track,next)
   else track.volume=next
   gainAt=now
  }
  function drop(){
   ++serial;started=false;waiting=0;gainAt=0
   if(!track)return
   track.onerror=null
   track.pause()
   track.removeAttribute('src')
   track.load()
   track=null
  }
  function unavailable(){
   if(disposed)return
   failed=true
   drop()
   s.start=performance.now()-s.elapsedMs
   s.last=-Infinity
   s.label?.()
  }
  function load(){
   if(track||disposed||failed||!allowed()||muted)return
   try{
    track=root.SLNarration?.track(role)||new root.Audio()
    track.preload='auto'
    track.onerror=unavailable
    track.src=new URL(file,document.baseURI).href
    adjust(performance.now())
   }catch{unavailable()}
  }
  // Deliberately set currentTime before play, also when a receiver is still
  // waiting for metadata. Never start from zero on a chapter jump.
  function sync(){
   const token=++serial,now=performance.now()
   started=false;waiting=0
   s.start=now-s.elapsedMs
   if(disposed||s.paused||s.phase!=='playing'||skip||!allowed()||muted||failed||s.elapsedMs>=scene.cues.at(-1).endMs){
    track?.pause();return
   }
   load()
   if(!track)return
   try{
    const ms=s.elapsedMs
    // Some WebViews forget a pre-metadata seek. Keep that first buffer
    // silent until the decoder confirms the requested in-point.
    const seeking=track.readyState===0||Math.abs(track.currentTime*1000-ms)>35
    track.muted=seeking&&ms>35
    if(seeking)track.currentTime=ms/1000
    adjust(now)
    waiting=now
    prior=ms
    Promise.resolve(track.play()).then(()=>{
     if(token!==serial||disposed)return
     if(track.muted){
      if(Math.abs(track.currentTime*1000-ms)>250)track.currentTime=ms/1000
      if(Math.abs(track.currentTime*1000-ms)>250){unavailable();return}
      track.muted=false;track.emit?.()
     }
     started=true
     s.label?.()
    },()=>{if(token===serial&&!disposed)unavailable()})
   }catch{unavailable()}
  }
  function clock(now){
   if(enabled!==allowed()||track&&root.SLNarration&&track.slOutput!==root.SLNarration.route(role)){
    if(track)drop()
    enabled=allowed()
    if(!enabled)drop()
    sync();s.label?.()
   }
   if(s.paused)return s.elapsedMs
   if(skip){
    if(now<holdUntil)return s.elapsedMs
    skip=false
    s.elapsedMs=s.offset=scene.cues[1]?.startMs||0
    s.last=-Infinity
    sync()
    return s.elapsedMs
   }
   if(track&&!muted&&!failed&&enabled){
    adjust(now)
    if(track.ended){
     if(s.elapsedMs<scene.cues.at(-1).endMs-350){unavailable();return s.elapsedMs}
     if(started){
      started=false;waiting=0
      s.start=now-Math.max(s.elapsedMs,scene.cues.at(-1).endMs)
     }
    }else if(started||waiting){
     if(started&&!track.seeking&&track.readyState>=2&&!track.paused){
      const ms=1000*track.currentTime
      if(finite(ms)&&ms>=prior-20){
       if(ms>prior+1){prior=ms;waiting=now}
       if(now-waiting<1800)return Math.max(ms,s.elapsedMs)
      }
     }
     // Bounded wait for an offline peer. Continue in text mode without
     // allowing a late play() resolution to reintroduce detached audio.
     if(now-waiting<1800)return s.elapsedMs
     unavailable()
    }
   }
   return Math.max(s.elapsedMs,now-s.start)
  }
  function toggle(){
   if(!allowed())return
   if(failed){failed=false;muted=false}else muted=!muted
   sync()
   s.label?.()
  }
  if(auto&&(opts.greeted||welcome)){
   const left=opts.greeted?duration(opts.greetingRemainingMs,0):Math.max(0,3000+welcome-power)
   greeted(left)
  }
  if(auto&&opts.cabinRemainingMs>0)external(opts.cabinRemainingMs)
  enabled=allowed()
  if(enabled)load()
  return {clock,sync,greeted,external,toggle,allowed,
   status:()=>failed?'unavailable':!enabled?'off':muted?'muted':skip?'greeting':started?'playing':waiting?'loading':'idle',
   gain:()=>track?.volume||0,
   jump(){skip=false;sync()},
   dispose(){disposed=true;drop()}}
 }
 function pause(value){
  const s=live
  if(!s||s.phase!=='playing')return false
  s.paused=value===undefined?!s.paused:!!value
  s.audio.sync();s.last=-Infinity;s.label()
  return true
 }
 function chapter(step){
  if(!live||live.phase!=='playing'||!Number.isInteger(step))return false
  const {scene,index}=live
  return seek(scene.cues[clamp(index+step,0,scene.cues.length-1)].startMs)
 }
 function controls(s,en){
  const bar=document.createElement('div')
  bar.className='sl-tour-tools'
  bar.setAttribute('role','group')
  bar.setAttribute('aria-label',en?'Tour controls':'导览控制')
  function add(key,mark,zh,english,fn){
   const b=document.createElement('button')
   b.type='button';b.dataset.action=key
   b.textContent=mark;b.title=en?english:zh
   b.setAttribute('aria-label',b.title)
   b.addEventListener('click',e=>{e.stopPropagation();fn();reveal()})
   bar.append(b)
   return b
  }
  add('prev','◀','上一段','Previous section',()=>chapter(-1))
  const hold=add('pause','Ⅱ','暂停','Pause',()=>pause())
  add('next','▶','下一段','Next section',()=>chapter(1))
  const mic=add('voice','','旁白','Voice',()=>s.audio.toggle())
  function reveal(){
   clearTimeout(s.toolTimer)
   bar.classList.add('show')
   s.toolTimer=setTimeout(()=>bar.classList.remove('show'),2500)
  }
  s.label=()=>{
   const status=s.audio.status()
   hold.textContent=s.paused?'▷':'Ⅱ'
   hold.title=s.paused?(en?'Resume':'继续'):(en?'Pause':'暂停')
   hold.setAttribute('aria-label',hold.title)
   mic.hidden=!s.audio.allowed()
   mic.textContent=status==='unavailable'?(en?'Retry':'重试'):status==='muted'?(en?'Muted':'静音'):(en?'Voice':'旁白')
   mic.title=status==='unavailable'?(en?'Try narration again':'重新播放旁白'):status==='muted'?(en?'Unmute':'打开旁白'):(en?'Mute':'关闭旁白')
   mic.setAttribute('aria-label',mic.title)
   mic.setAttribute('aria-pressed',String(!['unavailable','muted','off'].includes(status)))
   bar.classList.toggle('keep',s.paused||status==='unavailable')
  }
  s.node.append(bar)
  s.node.addEventListener('pointermove',reveal)
  s.node.addEventListener('pointerdown',reveal)
  s.keys=e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish();return}
   if(s.phase!=='playing'||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   if(e.key==='ArrowRight')chapter(1)
   else if(e.key==='ArrowLeft')chapter(-1)
   else if(e.key===' '&&e.target?.tagName!=='BUTTON')pause()
   else return
   e.preventDefault();e.stopImmediatePropagation();reveal()
  }
  s.label()
 }
 function finish(reason='dismissed'){
  if(!live)return false
  const s=live
  s.audio.dispose()
  clearTimeout(s.toolTimer)
  if((reason==='dismissed'||reason==='ended')&&s.ap.close&&s.node.isConnected){
   if(s.phase==='closing')return true
   if(s.phase==='playing'){s.overlay.width=s.canvas.width;s.overlay.height=s.canvas.height}
   s.closeReason=reason
   s.from=s.phase==='opening'?s.amount:1
   s.phase=s.node.dataset.aperture='closing'
   s.ap.dock=apertureDock(s)
   s.phaseAt=performance.now()
   s.exit.disabled=true
   s.exit.style.opacity='0'
   try{s.opts.onClosing?.(reason)}catch(e){console.error('Tour closing handler',e)}
   if(live!==s)return true
   if(s.from>.015){
    apertureFrame(s,s.from,s.phaseAt)
    cancelAnimationFrame(s.raf)
    s.raf=requestAnimationFrame(s.tick)
    return true
   }
  }
  return release(s,reason)
 }
 function release(s,reason){
  if(s!==live)return false
  live=null
  clearTimeout(s.toolTimer);s.audio.dispose()
  document.removeEventListener('visibilitychange',s.visibility)
  cancelAnimationFrame(s.raf)
  s.node.remove()
  root.removeEventListener('keydown',s.keys,true)
  root.removeEventListener('pagehide',s.hide)
  root.removeEventListener('resize',s.resize)
  try{s.opts.onEnd?.(reason)}catch(e){console.error('Captain tour end handler',e)}
  return true
 }
 function seek(ms){
  if(!live||!finite(ms))return false
  const s=live
  if(s.phase==='closing')return false
  s.offset=clamp(ms,0,s.scene.durationMs)
  s.elapsedMs=s.offset
  s.audio.jump()
  s.last=-Infinity
  s.index=-1
  return true
 }
 // Align Galaxy movement to the panel's refresh rather than requesting
 // uneven 1/2-vsync intervals. This gate never advances the film or audio.
 // It has no timer of its own: preview, pause, seek and the closing wipe
 // continue to use the existing single requestAnimationFrame callback.
 function galaxyCadence(scene){
  const history=[]
  let previous=NaN,period=1000/60,sample=0,moving=false,step=1,rest=2
  let pressure=0,over=0,recover=0,hold=0,miss=0
  function due(s,now){
   const dt=now-previous
   previous=now
   if(dt>=3&&dt<60){
    if(history.length===24)history.shift()
    history.push(dt)
    // The lower quartile ignores occasional missed refreshes. Round to a
    // stable panel rate so minor timestamp jitter cannot toggle the divisor.
    if(history.length<=3||++sample%8===0){
     const sorted=history.slice().sort((a,b)=>a-b)
     const hz=clamp(5*Math.round(200/sorted[Math.floor((sorted.length-1)*.25)]),60,240)
     if(Math.abs(period-1000/hz)>1.5)miss=over=0
     period=1000/hz
     step=Math.max(1,Math.floor(hz/50))
     rest=Math.round(hz/30)
    }
    miss=clamp(miss+(dt>period*1.55?2:-1),0,18)
   }
   const q=scene.cues[s.index]
   const since=now-s.last
   // Predict only the cadence at the next cue. The frame itself is always
   // sampled at the live narration clock, even after a dropped callback.
   const t=s.elapsedMs+since
   moving=!q||t+period*rest>=q.until||t-q.startMs<Math.min(1150,(q.until-q.startMs)*.43)+100||
    (q.layer<0&&q.deck!=='stack'&&q.id!=='gal.dim')
   const divisor=moving?Math.min(rest,step+pressure):rest
   return !Number.isFinite(s.last)||since>=period*(divisor-.36)
  }
  function cost(ms,now){
   if(!moving)return
   const budget=period*(step+pressure)
   over=clamp(over+(ms>budget*.86||miss>=7?2:-1),0,14)
   if(over>=10&&step+pressure<rest){
    pressure++;over=miss=recover=0;hold=now+2400
   }else if(pressure&&now>=hold){
    if(ms<period*(step+pressure-1)*.62&&miss<2)recover++
    else recover=0
    if(recover>=36){pressure--;over=recover=0;hold=now+2400}
   }
  }
  return {due,cost}
 }
 function play(opt={}){
  if(live||!opt||root.document?.hidden||!['captain','pilot'].includes(opt.role)||!root.document?.body||!available(opt.ship))return false
  // The paired computer receiver reuses mobile.html. Its negotiated screen
  // role outranks the transport's body attribute. Any phone requires opt-in.
  const bodyDevice=document.body.dataset.device
  const receiver=root.latitudeUnit==='desktop'&&bodyDevice==='mobile'
  const handset=[root.latitudeUnit,receiver?'desktop':bodyDevice,opt.device].some(d=>/^(phone|mobile|tablet|android|iphone|ipad)$/i.test(d||''))
  if(handset&&(root.latitudePrefs?.phoneBriefings!==true||root.mobileMode?.demo||
     (opt.role==='captain'?root.latitudePrefs.captainTour!==true:root.latitudePrefs.pilotTour===false)))return false
  const scene=compile(opt.ship,opt.timings,opt.role)
  if(!scene)return false
  const section=document.createElement('section'),canvas=document.createElement('canvas'),exit=document.createElement('button')
  const en=!!opt.en
  section.className='sl-captain-tour'
  section.setAttribute('role','region')
  section.dataset.role=scene.role
  section.setAttribute('aria-label',scene.role==='pilot'?(en?'Pilot’s tour':'驾驶员全舰导览'):(en?'Captain’s tour':'舰长全舰导览'))
  section.style.setProperty('--tour-accent',scene.hull.colors[0])
  exit.type='button'
  exit.className='sl-captain-skip'
  exit.textContent=en?'Skip  ››':'跳过  ››'
  exit.setAttribute('aria-label',en?'Exit tour':scene.role==='pilot'?'结束驾驶员导览':'结束舰长导览')
  exit.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();finish()})
  for(const event of ['click','pointerdown','pointerup','touchend'])section.addEventListener(event,e=>e.stopPropagation())
  const overlay=document.createElement('canvas')
  overlay.className='sl-tour-portal'
  overlay.setAttribute('aria-hidden','true')
  canvas.className='sl-tour-main'
  section.append(canvas,overlay,exit)
  document.body.append(section)
  const logo=new Image()
  const base=typeof Cockpit!=='undefined'?Cockpit.logo?.(scene.hull.code.toLowerCase()):''
  logo.src=base||'logos/logo-'+names[scene.hull.code]+'.svg'
  const startMs=finite(opt.startMs)?clamp(opt.startMs,0,scene.durationMs-1):0
  const ap=makeAperture(opt,scene.hull)
  const cadence=scene.hull.id==='galaxy'?galaxyCadence(scene):null
  const s=live={scene,node:section,canvas,index:-1,opts:opt,last:-Infinity,start:0,elapsedMs:startMs,raf:0,
   paused:false,overlay,exit,ap,amount:0,offset:startMs,phase:ap.open?'opening':'playing',phaseAt:0}
  section.dataset.maker=ap.maker
  if(ap.open)section.dataset.aperture='opening'
  const showCaptions=()=>opt.captions!==false&&root.latitudePrefs?.tourCaptions!==false
  const options={logo,en,captions:showCaptions(),live:true}
  s.captions=options.captions
  s.audio=narration(s)
  controls(s,en)
  s.visibility=()=>{if(document.hidden&&live===s)finish('hidden')}
  document.addEventListener('visibilitychange',s.visibility)
  s.hide=()=>finish('pagehide')
  s.resize=()=>{
   const width=section.clientWidth||root.innerWidth,height=section.clientHeight||root.innerHeight
   const pixelRatio=Math.min(root.devicePixelRatio||1,Math.sqrt((root.latitudePrefs?.lowMemory===true?786432:2359296)/(width*height)))
   canvas.width=Math.max(1,Math.round(width*pixelRatio))
   canvas.height=Math.max(1,Math.round(height*pixelRatio))
   if(s.phase!=='playing'){
    overlay.width=canvas.width;overlay.height=canvas.height
    ap.dock=apertureDock(s)
    draw(canvas,scene,s.elapsedMs,options)
   }
   s.last=-Infinity
  }
  s.resize()
  root.addEventListener('resize',s.resize)
  root.addEventListener('pagehide',s.hide)
  root.addEventListener('keydown',s.keys,true)
  function tick(now){
   if(live!==s)return
   if(!section.isConnected){finish('removed');return}
   if(s.phase!=='playing'){
    const opening=s.phase==='opening',phaseTime=Math.max(0,now-s.phaseAt)
    const duration=opening?ap.open:ap.close*s.from
    const progress=clamp(phaseTime/Math.max(1,duration))
    s.amount=opening?progress:s.from*(1-progress)
    if(progress<1){
     if(!opening&&s.amount>.65&&s.closeReason!=='ended'){
      // Keep the model moving at first, then ease the last part of its orbit
      // almost to a standstill as the panel rolls shut. No additional cues.
      const extra=195*(1-Math.exp(-phaseTime/195))
      draw(canvas,scene,Math.min(scene.durationMs,s.elapsedMs+extra),options)
     }
     apertureFrame(s,s.amount,now)
     if(live===s)s.raf=requestAnimationFrame(s.tick)
     return
    }
    if(!opening){release(s,s.closeReason);return}
    s.phase='playing'
    delete section.dataset.aperture
    overlay.width=overlay.height=1
    s.start=now-s.offset
    s.audio.sync()
    s.last=-Infinity
   }
   if(root.latitudePrefs?.lowMemory===true?now-s.last>=1000/18-1:(cadence?cadence.due(s,now):now-s.last>=1000/36-1)){
    const ms=s.audio.clock(now)
    if(options.captions!==showCaptions()){s.captions=options.captions=showCaptions();s.last=-Infinity}
    if(s.paused&&s.last!==-Infinity){s.raf=requestAnimationFrame(s.tick);return}
    if(ms>=scene.durationMs){finish('ended');return}
    const done=scene.cues.at(-1).endMs
    if(ms>=done&&s.elapsedMs>=done&&s.last!==-Infinity&&s.index===scene.cues.length-1){
     s.elapsedMs=ms;s.last=now
     s.raf=requestAnimationFrame(s.tick)
     return
    }
    s.elapsedMs=ms;s.last=now
    let rendered
    const stamp=cadence?performance.now():0
    try{rendered=draw(canvas,scene,ms,options)}
    catch(e){console.error('Captain tour rendering',e);finish('error');return}
    if(!rendered){finish('unsupported');return}
    if(cadence)cadence.cost(performance.now()-stamp,now)
    if(rendered.index!==s.index){
     s.index=rendered.index
     const {id,zh,en,deck,target,startMs,endMs,until,pause}=rendered.cue
     canvas.setAttribute('aria-label',options.en?en:zh)
     try{opt.onCue?.({id,zh,en,deck,target,startMs,endMs,until,pause},s.index,ms)}
     catch(e){console.error('Captain tour cue handler',e);finish('error');return}
    }
   }
   if(s===live&&s.phase==='playing')s.raf=requestAnimationFrame(s.tick)
  }
  s.phaseAt=performance.now()
  s.start=s.phaseAt-startMs
  s.tick=now=>{try{tick(now)}catch(error){console.error('Tour transition',error);finish('error')}}
  if(s.phase==='playing')s.audio.sync()
  s.tick(s.phaseAt)
  return live===s
 }
 const api=Object.freeze({available,timeline,play,stop:finish,seek,state,compile,draw,pause,chapter,
  cabin:ms=>live?.audio.external(ms),greeted:ms=>live?.audio.greeted(ms)})
 if(node)module.exports=api
 else root.CommandTour=api
})(globalThis)
