// Star Latitude · navigation camera. See NOTICE. The underlying catalogue is never mutated.
'use strict';
const SystemSpace=(()=>{
 const tau=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const smooth=t=>t*t*(3-2*t);
 const lang=(cn,en)=>window.StarDisplay?.en?en:cn;
 const cache=new Map();
 // Orthographic sphere intersection for the object-space albedo map. This is
 // deliberately an illustration; coastlines are not a surface-navigation layer.
 function skin(name,colors){
  const key=name+colors.join('');if(cache.has(key))return cache.get(key);
  const n=192, a=document.createElement('canvas');a.width=n;a.height=n;
  const g=a.getContext('2d');if(!g)return;
  const out=g.createImageData(n,n),rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const [white,base,dark,land]=colors.map(rgb);
  const seed=Array.from(name).reduce((n,c)=>((n*31+c.charCodeAt(0))>>>0),19);
  const rng=(x,y)=>{let h=Math.imul(x+seed,374761393)+Math.imul(y-23,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
  const mix=(a,b,k)=>a+(b-a)*k;
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y),f=smooth(x-i),h=smooth(y-j);
   return mix(mix(rng(i,j),rng(i+1,j),f),mix(rng(i,j+1),rng(i+1,j+1),f),h);
  }
  function field(x,y){return noise(x,y)*.51+noise(x*2,y*2)*.25+noise(x*4,y*4)*.14+noise(x*8,y*8)*.07+noise(x*20,y*20)*.03}
  const bands=/^(?:Crusader|Nyx III|Pyro V|Terminus)$/.test(name);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1,z2=1-x*x-y*y;if(z2<=0)continue;
   const z=Math.sqrt(z2),u=Math.atan2(x,z),v=Math.asin(y);
   const f=field(3*u+1,3*v-1),t=field(9*u+f,9*v-f);
   const b=bands?field(2*u,18*v+f*2+u*.13):f;
   const surface=land?smooth(clamp((f+t*.22-.59)*28,0,1)):0;
   const cloud=land?smooth(clamp((field(3*u+v+t*.4,10*v+f+u*.6)-.54)*7,0,1)):0;
   const tint=bands?clamp((b-.30)*2.1,0,1):smooth(clamp((b+t*.11-.38)*4,0,1));
   const k=4*(j*n+i);
   for(let l=0;l<3;l++){
    let val=mix(base[l],white[l],tint*(land?.12:1));
    if(land)val=mix(mix(val,land[l]*(.68+.65*t),surface),white[l],Math.max(cloud,Math.pow(Math.abs(y),17)*.89));
    else val=mix(dark[l],val,clamp(.45+b*.98,0,1));
    out.data[k+l]=val*(.89+.21*t)+8*Math.pow(1-z,3);
   }
   out.data[k+3]=Math.min(1,z2*n/3)*255;
  }
  g.putImageData(out,0,0);
  if(cache.size>=16)cache.delete(cache.keys().next().value);
  cache.set(key,a);return a
 }
 // The view plane uses a true perspective divide. Planet centres, ring samples,
 // route vertices and hit tests share the same camera, in metres before projection.
 function project(pos,cam){
  const [x,y,z]=pos, ax=x*cam.cos-y*cam.sin, ay=x*cam.sin+y*cam.cos;
  const depth=cam.cp*ay+cam.sp*z, up=cam.sp*ay-cam.cp*z;
  const k=cam.scale*cam.eye/Math.max(cam.eye*.05,cam.eye+depth);
  return {x:cam.x+k*ax,y:cam.y-k*up,depth,k}
 }
 const vector=p=>p?.jump||p?.xyz||(Number.isFinite(p?.x)&&Number.isFinite(p?.y)?[p.x*1e9,p.y*1e9,0]:null);
 const minus=(a,b)=>a.map((v,i)=>v-b[i]);
 const dist=a=>Math.hypot(...a);
 // “At the bottom” is a camera convention. No ship position or bearing is
 // inferred from yaw. Route position is the distance fraction on a known leg.
 const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function course(entries,map,source,group,phase){
  const at=name=>name&&entries.find(o=>o.p.name===name);
  const stop=at(map.gate)||at(map.entryGate)||at(map.site)||at(map.place)||at(map.region)||at(source?.name)||at(source?.body)||at(map.body);
  const from=at(map.origin),to=at(map.destination);
  const down=p=>-Math.PI/2-Math.atan2(p[1],p[0]);
  if(from&&to&&from!==to&&Number.isFinite(map.progress)){
   const u=clamp(map.progress,0,1),d=minus(to.pos,from.pos);
   if(Math.hypot(d[0],d[1])>1){
    const bearing=Math.PI/2-Math.atan2(d[1],d[0]);
    const wave=Math.sin(u*Math.PI),bend=delta(down(from.pos),bearing);
    const yaw=down(from.pos)+bend*smooth(clamp(u*4,0,1))+.115*wave;
    return {mode:'route',yaw,pitch:.53+.23*wave,progress:u,from:from.p.name,to:to.p.name}
   }
  }
  if(stop&&stop.rho>1){
   // At a gateway keep the entry side stable. Over a planet, survey a wider arc.
   const arc=stop.gate ? .063 : .245;
   return {mode:stop.gate?'gate':'body',yaw:down(stop.pos)+arc*Math.sin(.88*phase),pitch:.54+.054*Math.sin(.64*phase),anchor:stop.p.name}
  }
  return {mode:'orbit',yaw:-.16+.52*phase,pitch:.49+.059*Math.sin(.42*phase)}
 }
 function mount(root,api){
  const {pick,home,point,palettes,unsurveyed}=api;
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:true});if(!g)return null;
  canvas.className='sl-space-camera';canvas.tabIndex=0;
  const rail=document.createElement('div');rail.className='sl-space-controls';
  const hud=document.createElement('div');hud.className='sl-space-status';
  const info=document.createElement('span'),sub=document.createElement('small');
  hud.append(info,sub);root.replaceChildren(canvas,hud,rail);
  const lifetime=new AbortController(),pointers=new Map();
  const on=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:lifetime.signal});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let alive=true,maker,data,selected,source,group,hot,mono,origin,entries=[],maxDist,points=[],hits=[],stamp='',drag=false,lastPair;
  let width=1,height=1,dpr=1,frame=0,time=0,moving=0,vy=0,vx=0,started=0,old=null;
  let yaw=-.16,pitch=.46,zoom=1,target=1,px=0,py=0,panning=false,rotating=false,focus=null,lift=0;
  let tint='#86e1da',ink='#deeffb',faint='#99b2c6';
  const button=(txt,desc,fn)=>{
   const b=document.createElement('button');b.className='space-key';b.textContent=txt;b.type='button';
   b.setAttribute('aria-label',desc);b.title=desc;b.onclick=fn;rail.append(b);return b
  };
  const pan=button('✥',lang('切换平移或旋转','Switch pan and orbit'),()=>{manual();panning=!panning;pan.setAttribute('aria-pressed',String(panning));updateInfo()});
  const rotate=button('↻',lang('自动跟随航线','Follow route'),()=>{if(rotating)manual();else resume()});
  button('−',lang('缩小','Zoom out'),()=>changeZoom(.8));
  button('+',lang('放大','Zoom in'),()=>changeZoom(1.25));
  button('⌖',lang('重置视角','Recenter'),()=>reset(true));
  let autoPhase=0,lastDraw=0,firstPose=true,guide=null,fitYaw=-.16,fitPitch=.54;
  const autoAllowed=()=>!reduce.matches;
  function setAuto(enabled){
   rotating=enabled&&autoAllowed();
   rotate.setAttribute('aria-pressed',String(rotating));canvas.dataset.follow=rotating?'on':'off';
   rotate.disabled=!autoAllowed();updateInfo()
  }
  function manual(){
   if(rotating)setAuto(false)
  }
  function resume(){
   panning=false;pan.setAttribute('aria-pressed','false');
   px=py=0;vx=vy=0;target=1;focus=null;setAuto(true);request()
  }
  function reset(animated){
   if(animated&&!reduce.matches)backup();
   yaw=-.16;pitch=.49;zoom=target=1;px=py=vy=vx=0;focus=null;autoPhase=0;firstPose=true;
   panning=false;pan.setAttribute('aria-pressed','false');setAuto(true);
   request()
  }
  on(reduce,'change',()=>{setAuto(!reduce.matches);request()});
  const cover=new MutationObserver(()=>{if(!canvas.inert)request()});cover.observe(canvas,{attributes:true,attributeFilter:['inert']});
  function changeZoom(k,anchor=null){
   if(!Number.isFinite(k))return;
   manual();focus=anchor;target=clamp(target*k,.62,12);request()
  }
  function request(){if(alive&&!document.hidden&&!frame)frame=requestAnimationFrame(paint)}
  function resize(){
   width=Math.max(2,root.clientWidth);height=Math.max(2,root.clientHeight);
   dpr=Math.min(devicePixelRatio||1,2,1950/width,1340/height);
   const a=Math.ceil(width*dpr),b=Math.ceil(height*dpr);
   if(a!==canvas.width||b!==canvas.height){
    // Assigning canvas.width even to the same value clears the bitmap. Keep the
    // last complete frame on resize until the next draw (including rotation).
    if(points.length&&canvas.width&&canvas.height){
     const h=document.createElement('canvas');h.width=canvas.width;h.height=canvas.height;
     h.getContext('2d').drawImage(canvas,0,0);canvas.width=a;canvas.height=b;
     g.drawImage(h,0,0,a,b)
    }else{canvas.width=a;canvas.height=b}
    focus=null
   }
   request()
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  on(document,'visibilitychange',request);on(reduce,'change',request);
  function backup(){
   if(!canvas.width||!points.length||reduce.matches){old=null;return}
   old=document.createElement('canvas');old.width=canvas.width;old.height=canvas.height;
   old.getContext('2d').drawImage(canvas,0,0);started=performance.now()
  }
  let satellites=[];
  function update(s,sel,src,style,places,gateways){
   data=s;source=src;selected=sel;maker=style;mono=maker==='drak';
   const parent=sel?.type==='Moon'?sel.body:sel?.type==='Planet'?sel.name:null;
   const family=parent&&places.filter(p=>p.type==='Moon'&&p.body===parent);
   const center=family?.length&&point(s.key,parent);
   const id=[s.key,center?.name||'',style].join('/');
   const css=getComputedStyle(root);
   const val=(key,fallback)=>css.getPropertyValue(key).trim()||fallback;
   tint=val('--accent','#86e1da');ink=val('--ink','#deeffb');faint=val('--soft','#99b2c6');
   if(id!==stamp){backup();reset(false);recentBearings.clear();stamp=id}
   group=center||null;
   origin=vector(group)||[0,0,0];
   entries=(group?[...family,...(parent==='Pyro V'?[point(s.key,'Pyro IV')]:[])]:[
    ...s.sys.planets.map(p=>point(s.key,p.name)||p),...gateways]).filter(Boolean);
   const orbitalKeys={'Everus Harbor':'everus','Baijini Point':'baijini','Port Tressler':'tressler','Seraphim Station':'seraphim','Grim HEX':'hex','Ruin Station':'ruin','Orbituary':'orbituary'};
   const hosts=new Set([...entries,group].filter(Boolean).map(p=>p.name));
   const icons=typeof LandmarkRelief!=='undefined'&&LandmarkRelief;
   satellites=places.filter(p=>hosts.has(p.body)&&Object.hasOwn(orbitalKeys,p.name))
    .map(p=>({p,stamp:icons&&icons.icon(orbitalKeys[p.name],mono)})).filter(p=>p.stamp);
   canvas.dataset.orbitals=satellites.map(a=>a.p.name).join('|');
   // Stations at Lagrange points and in asteroid belts have independent coordinates.
   if(!group)for(const p of places){
    if(!/^(?:People's Service Station |QV Breaker Station |Checkmate$|Starlight Service Station$)/.test(p.name)||!vector(p))continue;
    if(!entries.some(b=>b.name===p.name))entries.push(p)
   }
   const realPoint=p=>p&&point(s.key,p.name)||p;
   if(sel&&!group&&!entries.some(p=>p.name===sel.name)&&vector(sel)&&!sel.body)entries.push(sel);
   const nearest=p=>!p?null:(entries.find(e=>e.name===p.name)||entries.find(e=>e.name===p.body)||group||s.body);
   hot=nearest(sel||realPoint(source));
   entries=entries.filter(p=>vector(p)?.every(Number.isFinite)).map(p=>{
    const pos=minus(vector(p),origin);
    const stampKey=/^People's Service Station /.test(p.name)?'people':/^QV Breaker Station /.test(p.name)?'breaker':p.name==='Checkmate'?'checkmate':null;
    return {p,pos,badge:stampKey&&icons&&icons.icon(stampKey,mono),r:dist(pos),rho:Math.hypot(pos[0],pos[1]),gate:!!p.jump,planet:!!palettes[p.name]}
   }).filter(o=>o.r>0);
   maxDist=Math.max(1,...entries.map(o=>o.r));
   canvas.dataset.scope=group?.name||s.key;
   canvas.setAttribute('aria-label',lang('三维星图，拖动旋转，滚轮或双指缩放，方向键旋转，0 复位','3D system. Drag or arrow keys to orbit. Pinch or scroll to zoom. 0 to reset.'));
   updateInfo();resize()
  }
  function updateInfo(){
   info.textContent=lang('三维星图','3D CHART')+'  /  '+(group?lang(group.zh,group.name):lang(data.sys.zh,data.sys.en));
   const track=guide?.mode==='route'?lang('航线跟随','Tracking'):lang('自动取景','Auto');
   sub.textContent=(rotating?track:panning?lang('拖动平移','Pan'):lang('拖动旋转','Orbit'))+' · '+lang('双指缩放','Pinch to zoom')
  }
  const coord=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height,t:performance.now()}};
  const pair=()=>{const [a,b]=pointers.values();return b&&{x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.max(3,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(a.y-b.y,a.x-b.x)}};
  const shift=(dx,dy)=>{px=clamp(px+dx/width,-zoom,zoom);py=clamp(py+dy/height,-zoom,zoom)};
  on(canvas,'pointerdown',e=>{
   if(e.button>0||pointers.size>=2)return;
   canvas.setPointerCapture(e.pointerId);const a=coord(e);if(!pointers.size){drag=false;old=focus=null;vx=vy=0}
   pointers.set(e.pointerId,{...a,sx:a.x,sy:a.y});lastPair=pair();if(lastPair){manual();drag=true}
  });
  on(canvas,'pointermove',e=>{
   const a=pointers.get(e.pointerId);if(!a)return;
   const b=coord(e);if(!drag&&Math.hypot(b.x-a.sx,b.y-a.sy)<5)return;
   const dx=b.x-a.x,dy=b.y-a.y,dt=Math.max(8,b.t-a.t);
   manual();drag=true;pointers.set(e.pointerId,{...a,...b});
   if(pointers.size===2){
    const c=pair();changeZoom(c.d/lastPair.d,c);yaw+=lastPair.a-c.a;shift(c.x-lastPair.x,c.y-lastPair.y);lastPair=c;
   }else if(e.shiftKey||panning)shift(dx,dy);
   else{
    const h=clamp(height,225,750);
    vx=clamp(dx/h*2.5/dt,-.006,.006);vy=clamp(dy/h*2/dt,-.004,.004);
    yaw+=dx/h*2.5;pitch=clamp(pitch+dy/h*2,-1.57,1.57);moving=b.t
   }
   request()
  });
  function end(e){
   const a=pointers.get(e.pointerId);if(!a)return;
   const b=coord(e);pointers.delete(e.pointerId);lastPair=pair();
   if(e.type!=='pointerup'){drag=true;vx=vy=0}
   if(!drag&&Math.hypot(a.sx-b.x,a.sy-b.y)<6){
    const hit=hits.find(h=>h.label&&b.x>=h.label[0]&&b.x<=h.label[2]&&b.y>=h.label[1]&&b.y<=h.label[3])||
     hits.filter(h=>Math.hypot(b.x-h.x,b.y-h.y)<=Math.max(h.rad+6,15)).sort((a,c)=>Math.hypot(b.x-a.x,b.y-a.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
    if(hit){if(hit.center&&group)home();else if(!hit.center)pick(hit.p)}
   }
   request()
  }
  for(const e of ['pointercancel','lostpointercapture','pointerup'])on(canvas,e,end);
  on(canvas,'wheel',e=>{e.preventDefault();changeZoom(Math.exp(clamp(-.0016*e.deltaY,-.7,.7)),coord(e))},{passive:false});
  on(canvas,'keydown',e=>{
   if(!['0','+','=','-','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='0')return reset(true);
   if(e.key.length===1)return changeZoom(e.key==='-'?.80:1.25);
   manual();yaw+=(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*.16;
   pitch=clamp(pitch+(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*.12,-1.57,1.57);request()
  });

  function disc(x,y,r,c,alpha=1){
   g.save();g.globalAlpha*=alpha;g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();g.restore()
  }
  function stroke(a,b,col,alpha=1,w=1){
   g.save();g.globalAlpha*=alpha;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.restore()
  }
  // Labels are offset for legibility; planets retain the original survey coordinates.
  // At the zoomed-out scale a station and its host can be less than a pixel apart.
  const recentBearings=new Map();
  function orbitalMarks(occupied,ordered,w,h,face){
   if(!satellites.length)return;
   const blocks=rect=>occupied.some(b=>b[0]<rect[2]&&b[1]<rect[3]&&b[2]>rect[0]&&b[3]>rect[1]);
   for(const {p,stamp} of satellites){
    const host=ordered.find(body=>body.p.name===p.body);
    if(!host)continue;
    const size=Math.max(26,Math.min(face*2.82,Math.min(w,h)*.114)),r=size/2;
    const offset=host.rad+r+6;
    const prior=recentBearings.get(p.name);
    const angles=[...new Set([prior,-1.24,-1.9,-.76,-2.38,-Math.PI/2,-.29,-2.85,0,Math.PI,.66,2.48,1.57])];
    for(const a of angles){
     if(a==null)continue;
     const c=Math.cos(a),s=Math.sin(a),x=host.x+c*offset,y=host.y+s*offset;
     const box=[x-r,y-r*.58,x+r,y+r*.58];
     if(box[0]<2||box[1]<2||box[2]>w-2||box[3]>h-2||blocks(box))continue;
     recentBearings.set(p.name,a);occupied.push(box);
     const radius=host.rad+4;
     g.save();g.globalAlpha*=.42;g.lineWidth=.9;g.strokeStyle=tint;
     g.beginPath();g.arc(host.x,host.y,radius,a-.82,a+.82);g.stroke();g.restore();
     stroke({x:host.x+c*radius,y:host.y+s*radius},{x,y},tint,.63,.85);
     g.drawImage(stamp,x-r,y-size*.272,size,size*.544);
     disc(x+size*.21,y-size*.073,1.12,mono?tint:ink,.9);
     hits.push({p,x,y,rad:r*.66,label:box});break
    }
   }
  }
  function sphere(h,frameTime){
   if(h.badge){const size=h.rad*2.72;g.drawImage(h.badge,h.x-size/2,h.y-size*.272,size,size*.544);return}
   const {x,y,rad:r,p}=h;
   const palette=palettes[p.name],star=h.center&&!group;
   const outline=mono||unsurveyed(p.name);
   const col=outline?tint:star?(data.key==='pyro'?'#ffae83':'#ffe3ae'):palette?.[1]||ink;
   const halo=g.createRadialGradient(x,y,0,x,y,r*(star?4.3:1.7));
   halo.addColorStop(0,col);halo.addColorStop(1,'transparent');
   disc(x,y,r*(star?4.3:1.7),halo,star?.33:.21);
   if(star){
    g.save();g.translate(x,y);
    if(!reduce.matches)g.rotate(.000025*frameTime);
    for(let i=0;i<12;i++){g.rotate(tau/12);stroke({x:r*1.25,y:0},{x:r*(i%3?1.72:2.5),y:0},col,.62,.8)}
    g.restore();disc(x,y,r,col);disc(x,y,r*.74,'#fff8e8');return
   }
   if(h.gate||!palette){
    const a=h.gate?Math.PI/4:0;
    g.save();g.translate(x,y);g.rotate(a);g.strokeStyle=h.p.connected===false?faint:tint;
    g.strokeRect(-r*.71,-r*.71,1.42*r,1.42*r);disc(0,0,r*.27,ink);g.restore();return
   }
   g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,tau);g.clip();
   disc(0,0,r,'#112331');
   if(outline){
    const strength=g.globalAlpha;
    for(const mult of [-.68,-.34,0,.34,.68]){
     g.beginPath();g.strokeStyle=col;g.globalAlpha=.68*strength;
     g.ellipse(0,0,r*Math.max(.04,Math.abs(mult)),r,-.29,0,tau);g.stroke();
     stroke({x:-r,y:mult*r},{x:r,y:mult*r},col,.62,.75)
    }
   }else{
    const a=skin(p.name,palette);if(a)g.drawImage(a,-r,-r,2*r,2*r);
    const ang=Math.atan2(-y+midY,-x+midX);
    g.rotate(h.center?-2.48:ang);
    const shade=g.createLinearGradient(-r,0,r*.77,0);
    shade.addColorStop(0,'#020e1efa');shade.addColorStop(.26,'#041221bb');
    shade.addColorStop(.59,'#06122629');shade.addColorStop(1,'#fff2dc12');
    g.fillStyle=shade;g.fillRect(-r,-r,2*r,2*r);
    const rim=g.createRadialGradient(0,0,.76*r,0,0,r);
    rim.addColorStop(0,'transparent');rim.addColorStop(.88,'#ccf4ff13');rim.addColorStop(1,'#cdedff79');disc(0,0,r,rim)
   }
   g.restore();
   g.save();g.strokeStyle=col;g.globalAlpha*=outline?.98:.63;
   g.lineWidth=outline?1.3:.75;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();g.restore()
  }
  let midX=0,midY=0;
  function paint(now){
   frame=0;if(!alive||document.hidden||!data||canvas.inert)return;
   // Set a stable first pose before the initial reveal. Limit idle work to 24 Hz.
   if(rotating&&!old&&lastDraw&&now-lastDraw<40&&!pointers.size&&zoom===target){request();return}
   lastDraw=now;
   const dt=clamp(now-time,0,65);time=now;
   const idle=!pointers.size;
   if(idle&&now-moving>480)vx=vy=0;
   if(firstPose||(!reduce.matches&&rotating&&idle)){
    if(!firstPose)autoPhase+=dt*.000182;
    guide=course(entries,data.map,source,group,autoPhase);
    const f=firstPose?1:1-Math.exp(-dt/282);
    yaw+=delta(yaw,guide.yaw)*f;pitch+=(guide.pitch-pitch)*f;
    firstPose=false;
    if(canvas.dataset.course!==guide.mode){canvas.dataset.course=guide.mode;updateInfo()}
   }else if(!reduce.matches&&idle){
    yaw+=vx*dt;pitch=clamp(pitch+vy*dt,-1.57,1.57);
    vx*=Math.exp(-dt/95);vy*=Math.exp(-dt/95)
   }
   const before=zoom;
   zoom+=(target-zoom)*(reduce.matches?1:1-Math.exp(-dt/57));
   if(Math.abs(zoom-target)<.0008)zoom=target;
   if(focus&&zoom!==before){
    // Keep the point under the wheel or pinch centroid stable at the focus plane.
    const mult=1-zoom/before;
    shift((focus.x-width*(.5+px))*mult,(focus.y-height*(.5+py)+lift)*mult)
   }
   if(zoom===target)focus=null;
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width,height);
   const w=width,h=height,base=Math.min(w,h),small=base<300;
   const face=clamp(base/26,small?12.7:14,18);
   const top=small?18:28,bottom=h-(small?20:30);
   // Fit the orbital envelope at the home elevation, and the actual gateway
   // positions. A gate is a waypoint, not an extra orbit with a massive radius.
   const eye=maxDist*4.4;
   if(rotating||reduce.matches&&!moving){fitYaw=yaw;fitPitch=pitch}
   const tilt=fitPitch,angle=fitYaw;
   const fit={x:0,y:0,eye,scale:1,cos:Math.cos(angle),sin:Math.sin(angle),cp:Math.cos(tilt),sp:Math.sin(tilt)};
   const ext=entries.map(p=>project(p.pos,fit));
   const outer=Math.max(1,...entries.filter(p=>!p.gate).map(p=>p.r));
   const rx=outer/Math.sqrt(1-(outer*fit.cp/eye)**2);
   const ry=outer*fit.sp/(1-(outer*fit.cp/eye)**2);
   const dy=ry*outer*fit.cp/eye;
   const ex=Math.max(rx,...ext.map(q=>Math.abs(q.x)));
   const ey=Math.max(ry,...ext.map(q=>Math.abs(q.y-dy)));
   const fitScale=Math.max(.01,Math.min((w-34)*.455/ex,(bottom-top)*.448/ey)*maxDist)/maxDist;
   const phase=old&&!reduce.matches?clamp((now-started)/475,0,1):1;
   const settle=1-smooth(phase),az=yaw-.095*settle,el=pitch+.055*settle;
   midX=w*.5+px*w;midY=(top+bottom)*.5+py*h-dy*fitScale;lift=h*.5+py*h-midY;
   const cam={x:midX,y:midY,eye,scale:zoom*fitScale*(1+.16*settle),cos:Math.cos(az),sin:Math.sin(az),cp:Math.cos(el),sp:Math.sin(el)};
   const scale=clamp(base/312,.80,1.63),mag=Math.sqrt(zoom),light=mono?ink:tint;
   const center={p:group||data.sys,pos:[0,0,0],rad:scale*(group?17:10)*mag,...project([0,0,0],cam),center:true};
   points=entries.map(o=>({...o,...project(o.pos,cam)}));
   for(const a of points){
    a.rad=clamp((a.gate?6:group?7:/^(Crusader|Pyro V|Nyx III)$/.test(a.p.name)?11:8)*scale*mag*a.k/cam.scale,3.25,42);
    if(a.badge)a.rad=clamp(a.rad*1.3,8,24);
    a.chosen=!!hot&&hot.name===a.p.name;
    a.here=a.p.name===(source?.body||source?.name)||a.p.name===source?.name;
   }
   // A child and parent can be much closer than one pixel at system scale.
   // Keep their true coordinates. The label gets a leader; never move the orbit.
   points.push(center);
   const f=smooth(Math.min(1,phase*1.55));
   if(old){
    g.globalAlpha=1-f;g.drawImage(old,0,0,w,h);g.globalAlpha=1;
    if(phase===1)old=null
   }
   g.save();g.globalAlpha=f;
   if(!mono)for(let i=0;i<112;i++){
    const u=(i*229.409+xseed(i))%1,v=(i*971.731+xseed(i+46))%1;
    disc(w*u,h*v,(i%4+2)*.16,ink,.08+.065*(i%5))
   }
   // Every curve is sampled in the orbital plane. Rotating changes the radius,
   // the short axis, the ordering and occlusion of both halves of the curve.
   for(const a of points){
    if(!a.planet||a.center||a.p.name==='Pyro IV'&&!group)continue;
    const count=a.r*cam.scale>120?144:80;
    let b;
    for(let i=0;i<=count;i++){
     const theta=i*tau/count;
     const q=project([a.rho*Math.cos(theta),a.rho*Math.sin(theta),a.pos[2]],cam);
     if(b&&(!mono||i%4!==0))stroke(b,q,a.chosen?tint:faint,(a.chosen?.66:.28)*(q.depth>0?.7:1),a.chosen?1.2:.82);
     b=q
    }
   }
   // The current leg connects catalogued points only, never a fictitious live GPS position.
   const locate=name=>points.find(x=>x.p.name===name);
   const from=locate(data.map.origin)||locate(data.map.gate)||locate(data.map.entryGate)||points.find(a=>a.here)||group&&group.name===source?.body&&center;
   const to=selected?locate(selected.name)||locate(selected.body):locate(data.map.destination);
   if(from&&to&&from!==to){
    g.setLineDash([4,4]);stroke(from,to,tint,.85,1.2);g.setLineDash([]);
    const progress=data.map.progress;
    if(!selected&&Number.isFinite(progress)){
     const m=clamp(progress,0,1);
     const loc=project(from.pos.map((v,i)=>v+m*(to.pos[i]-v)),cam);
     disc(loc.x,loc.y,3,ink)
    }
   }
   const visible=points.filter(o=>o.x>=-o.rad&&o.x<w+o.rad&&o.y>=-o.rad&&o.y<h+o.rad);
   hits=visible.sort((a,b)=>b.depth-a.depth);
   for(const o of hits)sphere(o,now);
   hits.reverse();
   for(const o of hits)if(o.here||o.chosen){
    const a=o.rad+4.5;g.save();g.strokeStyle=light;g.lineWidth=1.5;
    for(let i=0;i<4;i++){g.beginPath();g.arc(o.x,o.y,a,i*tau/4+.16,i*tau/4+1.24);g.stroke()}g.restore()
   }
   const used=hits.map(a=>[a.x-a.rad-3,a.y-a.rad-3,a.x+a.rad+3,a.y+a.rad+3]);
   used.push([0,0,Math.min(.53*w,220),Math.min(40,h*.22)],[w-rail.offsetWidth-6,h-rail.offsetHeight-5,w,h]);
   const ordered=hits.slice().sort((a,b)=>Number(!!b.chosen)-Number(!!a.chosen)||Number(!!b.here)-Number(!!a.here)||Number(!!a.gate)-Number(!!b.gate));
   orbitalMarks(used,ordered,w,h,face);
   g.textBaseline='middle';
   const textAlpha=g.globalAlpha;
   for(const a of ordered){
    g.globalAlpha=textAlpha*smooth(clamp((phase-((a.chosen||a.here) ? .22 : .37))/.57,0,1));
    if(a.center&&!group)continue;
    const name=(lang(a.p.zh,a.p.name)||a.p.name).replace(/^(?:People's Service Station|人民服务空间站) /,lang('人民站 ','PSS ')).replace(/^(?:QV Breaker Station|QV碎岩站) BRK-/,'BRK-');
    const str=a.gate&&!window.StarDisplay?.en?name.replace(/星?门(站)?$/,'')+'星门':name;
    const size=a.gate?face*.86:face;
    g.font=(a.chosen?'700 ':'540 ')+size+'px "Microsoft YaHei UI",sans-serif';
    const span=g.measureText(str).width+6;
    const side=a.x<midX?-1:1;
    const sides=[side,-side,0];
    for(let n=0;n<12&&!a.label;n++){
     for(const dir of sides){
      const gap=a.rad+7,dd=(n%2?-1:1)*Math.ceil(n/2);
      const x=a.x+(dir===0?-span/2:dir<0?-span-gap:gap);
      const y=a.y+dd*(size+3)+(dir?0:gap+size*.64);
      const rect=[x,y-size*.62,x+span,y+size*.62];
      if(rect[0]<2||rect[1]<2||rect[2]>w-2||rect[3]>h-2||used.some(t=>rect[0]<t[2]&&rect[1]<t[3]&&rect[2]>t[0]&&rect[3]>t[1]))continue;
      if(n||!dir){
       const b={x:clamp(a.x,x,x+span),y:clamp(a.y,rect[1],rect[3])};
       const m=Math.hypot(b.x-a.x,b.y-a.y)||1,t=(a.rad+1)/m;
       stroke({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},b,a.chosen?tint:faint,.62,.8)
      }
      g.fillStyle=a.chosen||a.here?tint:a.gate?faint:ink;
      g.lineWidth=Math.max(2,size*.2);g.strokeStyle='#07131dd9';g.lineJoin='round';
      g.strokeText(str,x+3,y);g.fillText(str,x+3,y);used.push(rect);a.label=rect;break
     }
    }
   }
   g.globalAlpha=textAlpha;
   // Calibrated scale at the focus plane, in Gm or Mm. Icons are deliberately enlarged.
   const unit=maxDist>1e9?1e9:1e6,unitName=unit===1e9?' Gm':' Mm';
   const length=clamp(w*.11,31,90);
   if(w>250&&h>135){
    const y=h-10;stroke({x:6,y},{x:6+length,y},faint);
    for(const x of [6,6+length])stroke({x,y:y-2},{x,y:y+2},faint);
    g.font='500 '+clamp(face*.82,9,13)+'px monospace';g.fillStyle=faint;
    g.fillText(Number((length/cam.scale/unit).toPrecision(2))+unitName,13+length,y)
   }
   g.restore();
   if(old||target!==zoom||(!reduce.matches&&idle&&(rotating||Math.abs(vx)+Math.abs(vy)>.00003))) request()
  }
  function xseed(n){const k=Math.sin(n*3.145)*5481;return k-Math.floor(k)}
  function close(){alive=false;cancelAnimationFrame(frame);observer.disconnect();cover.disconnect();lifetime.abort();pointers.clear();old=null;canvas.remove();hud.remove();rail.remove()}
  return {update,close,progress(d){
   const prev=data.map;
   if(prev.progress!==d.map.progress||prev.entryGate!==d.map.entryGate)request();
   data=d
  },camera:()=>({yaw,pitch,zoom,x:px,y:py,auto:rotating,course:rotating?guide?.mode:'manual'})}
 }
 return {mount,skin,project}
})();
