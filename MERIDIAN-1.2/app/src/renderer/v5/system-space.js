// Star Latitude · navigation camera. See NOTICE. The underlying catalogue is never mutated.
'use strict';
const SystemSpace=(()=>{
 const tau=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const smooth=t=>t*t*(3-2*t);
 const lang=(cn,en)=>window.StarDisplay?.en?en:cn;
 const dualName=(cn,en)=>window.StarDisplay?.en||!cn||cn===en?en||cn:en?cn+' / '+en:cn;
 // The camera and vessel share one measured leg. Interpolate only the visual
 // fraction between samples. No extrapolation, no change to telemetry or ETA.
 function visualTrack(){
  let id,point=null,goal=null,rate=0,at=-1,moving=false;
  return {
   get moving(){return moving},
   read(leg,key,now,instant){
    const raw=leg.progress,next=Number.isFinite(raw)?clamp(raw,0,1):null;
    const identity=[key,leg.origin,leg.originName,leg.entryGate,leg.gate,leg.destination,leg.destName].join('|');
    // Reset on a different trip, a seek/correction or a suspended tab.
    if(instant||id!==identity||point===null||next===null||next<goal-.012||Math.abs(next-goal)>.21||at<0||now-at>720){
     point=next;rate=0;
    }else if(point!==next){
     const h=clamp(now-at,0,90),omega=1/58;
     const off=point-next,linear=rate+omega*off,decay=Math.exp(-omega*h);
     const p=next+(off+linear*h)*decay;
     point=clamp(p,Math.min(point,next),Math.max(point,next));
     rate=(rate-omega*linear*h)*decay;
     if(Math.abs(point-next)<.000025||point===next){point=next;rate=0}
    }
    id=identity;at=now;goal=next;moving=point!==goal;
    return point
   }
  }
 }
 function title(cn,en,gate,mini){
  let ch=(cn||'').replace(/^人民服务空间站 /,'人民站 ').replace(/^QV碎岩站 BRK-.+/,'碎岩站');
  let roman=(en||'').replace(/^People's Service Station /,'PSS ').replace(/^QV Breaker Station BRK-/,'BRK-');
  if(gate){
   ch=ch.replace(/星?门(站)?$/,'')+'星门';
   roman=roman.replace(/ Gateway$/,' Gate')
  }
  if(mini&&!window.StarDisplay?.en){
   roman=roman.replace(/ (?:Gate|Station|Harbor|Point)$/,'').replace(/^Port /,'');
   ch=ch.replace(/空间站$/,'站')
  }
  return dualName(ch,roman)
 }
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
  const {pick,home,point,palettes,unsurveyed,mini=false,still=false}=api;
  let noClickUntil=0,manualUntil=0;
  const labels=new Map();
  let pendingLayout=false;
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:true});if(!g)return null;
  canvas.className='sl-space-camera';canvas.tabIndex=0;
  const rail=document.createElement('div');rail.className='sl-space-controls';
  const hud=document.createElement('div');hud.className='sl-space-status';
  const info=document.createElement('span'),sub=document.createElement('small');
  hud.append(info,sub);
  if(mini){canvas.dataset.mini='';canvas.tabIndex=-1;root.replaceChildren(canvas)}
  else root.replaceChildren(canvas,hud,rail);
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
  const autoAllowed=()=>!reduce.matches&&!still;
  function setAuto(enabled){
   rotating=enabled&&autoAllowed();
   rotate.setAttribute('aria-pressed',String(rotating));canvas.dataset.follow=rotating?'on':'off';
   rotate.disabled=!autoAllowed();updateInfo()
  }
  function manual(){
   if(mini)manualUntil=performance.now()+6000;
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
  const obstruction=typeof PortScenes==='undefined'?null:PortScenes?.coverSensor?.(mini,request);
  function request(){if(alive&&!document.hidden&&!frame&&!obstruction?.paused)frame=requestAnimationFrame(paint)}
  function resize(){
   width=Math.max(2,root.clientWidth);height=Math.max(2,root.clientHeight);
   dpr=Math.min(devicePixelRatio||1,mini?1.65:2,1950/width,1340/height);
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
  const flightMotion=visualTrack();
  let satellites=[],nearestPair=null,localStart=0
  const observed=s=>mini&&s.phoneQuantum? s.phoneQuantum.travelProgress??s.map.progress:s.map.progress;
  const flightLeg=()=>nearestPair?{...data.map,origin:nearestPair[0].name,destination:nearestPair[1].name,progress:observed(data)}:data.map;
  // A 55 px high handset chart cannot hold a whole system. Keep a surveyed
  // pair in the same 3D camera as a local approach, even on interplanetary
  // legs. A countdown or unrecognised site alone never fixes the ship.
  function phoneLeg(s,sel,gateways){
   if(!mini||sel||!s.phoneQuantum)return null;
   const m=s.map;
   const lookup=name=>{
    if(!name)return null;
    const gate=gateways.find(p=>p.name===name&&p.jump);
    return gate?{...gate,xyz:gate.jump}:point(s.key,name)
   };
   const start=lookup(m.originName||m.origin||m.gate||m.entryGate||s.body?.name||m.place);
   const end=lookup(m.destName||s.phoneQuantum.dest||m.destination);
   if(!start||!end||start.name===end.name)return null;
   const surveyed=p=>!p.approx&&p.xyz?.length===3&&p.xyz.every(Number.isFinite);
   return surveyed(start)&&surveyed(end)&&dist(minus(start.xyz,end.xyz))>1?[start,end]:null
  }
  function shortLeg(s,sel){
   const m=s.map
   if(!mini||sel||!m.origin||m.origin!==m.destination||!m.destName||m.originName===m.destName)return null
   const stops=[point(s.key,m.originName||m.origin),point(s.key,m.destName)]
   if(!stops.every(p=>p&&!p.approx&&p.xyz?.length===3&&p.xyz.every(Number.isFinite)))return null
   return dist(minus(stops[0].xyz,stops[1].xyz))>1?stops:null
  }
  function update(s,sel,src,style,places,gateways){
   data=s;source=src;selected=sel;maker=style;mono=maker==='drak';
   nearestPair=phoneLeg(s,sel,gateways)||shortLeg(s,sel)
   const parent=sel?.type==='Moon'?sel.body:['Planet','Asteroid'].includes(sel?.type)?sel.name:null;
   const family=parent&&places.filter(p=>p.type==='Moon'&&p.body===parent);
   const center=parent&&point(s.key,parent);
   const id=[s.key,center?.name||'',style,...(nearestPair||[]).map(p=>p.name)].join('/');
   const css=getComputedStyle(root);
   const val=(key,fallback)=>css.getPropertyValue(key).trim()||fallback;
   tint=val('--accent','#86e1da');ink=val('--ink','#deeffb');faint=val('--soft','#99b2c6');
   if(id!==stamp){backup();reset(false);recentBearings.clear();labels.clear();stamp=id}
   group=center||null;
   if(group?.name!=='Delamar'){belt=null;returnToBelt=false}
   origin=vector(group)||[0,0,0];
   entries=(group?[...family,...(parent==='Pyro V'?[point(s.key,'Pyro IV')]:[])]:[
    ...s.sys.planets.map(p=>point(s.key,p.name)||p),...gateways]).filter(Boolean);
   // Same-body ports can occupy the same pixel at system scale. A local
   // camera uses their surveyed 3D midpoint only when both positions exist.
   if(nearestPair){
    origin=nearestPair[0].xyz.map((v,i)=>(v+nearestPair[1].xyz[i])*.5)
    entries=nearestPair
   }
   const orbitalKeys={'Levski':'levski','Everus Harbor':'everus','Baijini Point':'baijini','Port Tressler':'tressler','Seraphim Station':'seraphim','Grim HEX':'hex','Ruin Station':'ruin','Orbituary':'orbituary'};
   const hosts=new Set([...entries,group].filter(Boolean).map(p=>p.name));
   const icons=typeof LandmarkRelief!=='undefined'&&LandmarkRelief;
   // The system view contains only stations of visible bodies. Grim HEX
   // belongs to Yela, never a second station of Crusader in this view.
   const emblem=(id)=>icons&&(icons.marker||icons.icon)(id,mono);
   satellites=nearestPair?[]:places.flatMap(p=>{
    if(!Object.hasOwn(orbitalKeys,p.name))return [];
    const body=p.name==='Grim HEX'?'Yela':p.body;
    if(!hosts.has(body))return [];
    const stamp=emblem(orbitalKeys[p.name]);
    return stamp?[{p,body,stamp}]:[]
   });
   canvas.dataset.orbitals=satellites.map(a=>a.p.name).join('|');
   // Stations at Lagrange points and in asteroid belts have independent coordinates.
   if(!group&&!nearestPair)for(const p of places){
    if(!/^(?:People's Service Station |QV Breaker Station |Checkmate$|Starlight Service Station$)/.test(p.name)||!vector(p))continue;
    if(!entries.some(b=>b.name===p.name))entries.push(p)
   }
   const realPoint=p=>p&&point(s.key,p.name)||p;
   if(sel&&!group&&!entries.some(p=>p.name===sel.name)&&vector(sel)&&!sel.body)entries.push(sel);
   const nearest=p=>!p?null:(entries.find(e=>e.name===p.name)||entries.find(e=>e.name===p.body)||group||s.body);
   hot=nearest(sel||realPoint(source));
   entries=entries.filter(p=>vector(p)?.every(Number.isFinite)).map(p=>{
    const pos=minus(vector(p),origin);
    const stampKey=nearestPair&&orbitalKeys[p.name]||(/^People's Service Station /.test(p.name)?'people':/^QV Breaker Station /.test(p.name)?'breaker':p.name==='Checkmate'?'checkmate':null);
    return {p,pos,badge:stampKey&&emblem(stampKey),r:dist(pos),rho:Math.hypot(pos[0],pos[1]),gate:!!p.jump,planet:!!palettes[p.name]}
   }).filter(o=>o.r>0);
   maxDist=Math.max(1,...entries.map(o=>o.r));
   canvas.dataset.scope=nearestPair?(s.map.origin||s.body?.name||s.key):group?.name||s.key;
   canvas.setAttribute('aria-label',lang('三维星图，拖动旋转，滚轮或双指缩放，方向键旋转，0 复位','3D system. Drag or arrow keys to orbit. Pinch or scroll to zoom. 0 to reset.'));
   updateInfo();resize()
  }
  function updateInfo(){
   info.textContent=lang('三维星图 3D','3D CHART')+' · '+(group?dualName(group.zh,group.name):dualName(data.sys.zh,data.sys.en));
   const track=guide?.mode==='route'?dualName('跟随航线','Track'):dualName('自动取景','Auto');
   sub.textContent=(rotating?track:panning?dualName('拖动平移','Pan'):dualName('拖动旋转','Orbit'))+' · '+dualName('缩放','Pinch')
  }
  const coord=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height,t:performance.now()}};
  const pair=()=>{const [a,b]=pointers.values();return b&&{x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.max(3,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(a.y-b.y,a.x-b.x)}};
  const shift=(dx,dy)=>{px=clamp(px+dx/width,-zoom,zoom);py=clamp(py+dy/height,-zoom,zoom)};
  on(canvas,'pointerdown',e=>{
   if(e.button>0||pointers.size>=2)return;
   canvas.setPointerCapture(e.pointerId);const a=coord(e);if(!pointers.size){drag=false;old=focus=null;vx=vy=0}
   returnToBelt=!!(belt&&rotating&&!mini&&!e.shiftKey&&!panning&&!pointers.size);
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
   if(!drag||e.type!=='pointerup')returnToBelt=false;
   if(mini&&drag)noClickUntil=performance.now()+390;
   if(!mini&&!drag&&Math.hypot(a.sx-b.x,a.sy-b.y)<6){
    const hit=hits.find(h=>h.label&&b.x>=h.label[0]&&b.x<=h.label[2]&&b.y>=h.label[1]&&b.y<=h.label[3])||
     hits.filter(h=>Math.hypot(b.x-h.x,b.y-h.y)<=Math.max(h.rad+6,15)).sort((a,c)=>Math.hypot(b.x-a.x,b.y-a.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
    if(hit){if(hit.center&&group)pick(group);else if(!hit.center)pick(hit.p)}
   }
   request()
  }
  for(const e of ['pointercancel','lostpointercapture','pointerup'])on(canvas,e,end);
  if(mini)on(canvas,'click',e=>{if(performance.now()<noClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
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
  function orbitalMarks(occupied,ordered,w,h,face,now){
   if(!satellites.length||w<65||h<42)return;
   const blocks=(rect,pad)=>occupied.some(b=>b[0]<rect[2]+pad&&b[1]<rect[3]+pad&&b[2]>rect[0]-pad&&b[3]>rect[1]-pad);
   for(const {p,stamp,body} of satellites){
    const host=ordered.find(hit=>hit.p.name===body);
    if(!host)continue;
    const quarry=p.name==='Levski',wide=!!group&&!mini,
     size=mini?clamp(Math.min(w,h)*.165,14,35):wide?clamp(Math.min(w,h)*.164,34,100):clamp(Math.min(w,h)*.109,30,69),r=size/2;
    const seraph=p.name==='Seraphim Station'&&!group;
    const offset=host.rad+r+(seraph?(mini?11:36):mini?4:wide?14:7);
    // Projected callouts preserve the body location. Do not draw a fictitious
    // satellite orbit around the surface mine on Delamar.
    const prior=recentBearings.get(p.name);
    // Keep a callout attached to its host. The ship pointer crosses a
    // reserved rectangle for just a few frames as a route starts. Moving
    // the station to the opposite side in that instant looks like a jump.
    const preference=quarry?-.81:seraph?-.738:-1.24;
    const rectAt=a=>{
     const x=host.x+Math.cos(a)*offset,y=host.y+Math.sin(a)*offset;
     return [x-r,y-r*.58,x+r,y+r*.58]
    };
    const clear=(a,pad)=>{
     const b=rectAt(a);
     return b[0]>=2&&b[1]>=2&&b[2]<=w-2&&b[3]<=h-2&&!blocks(b,pad)
    };
    const desired=prior?.aim??preference;
    const ok=clear(desired,prior?0:2);
    const since=ok?null:prior?.since??now;
    let aim=desired;
    if(!ok&&(!prior||reduce.matches||now-since>=180)){
     const candidates=[preference,-1.9,-.76,-2.38,-Math.PI/2,-.29,-2.85,0,Math.PI,.66,2.48,1.57];
     aim=candidates.filter(a=>clear(a,3)).sort((a,b)=>Math.abs(delta(desired,a))-Math.abs(delta(desired,b)))[0]??desired
    }else if(!ok)pendingLayout=true;
    const dt=prior?clamp(now-prior.time,0,48):0;
    const moving=prior&&!reduce.matches;
    const travel=moving?delta(prior.a,aim):0;
    const step=Math.min(Math.abs(travel)*(1-Math.exp(-dt/132)),dt*.0022);
    const a=Math.abs(travel)<.002?aim:prior.a+Math.sign(travel)*step;
    const target=clear(a,0)?1:0;
    const alpha=moving?prior.alpha+clamp(target-prior.alpha,-dt/165,dt/190):target;
    if(alpha!==target||a!==aim)pendingLayout=true;
    recentBearings.set(p.name,{a,aim,alpha,time:now,since:desired===aim?since:null});
    if(alpha<=0)continue;
    const box=rectAt(a),c=Math.cos(a),s=Math.sin(a),x=host.x+c*offset,y=host.y+s*offset;
    if(alpha>.12)occupied.push(box);
    {
     const radius=host.rad+4;
     g.save();g.globalAlpha*=alpha;
     if(!quarry){
      g.save();g.globalAlpha*=.42;g.lineWidth=.9;g.strokeStyle=tint;
      g.beginPath();g.arc(host.x,host.y,radius,a-.82,a+.82);g.stroke();g.restore()
     }
     const mount=quarry?host.rad*.74:radius;
     const pin=quarry&&host.surfacePin;
     if(pin){
      // The callout remains outside the silhouette. Its inner endpoint is
      // projected from a fixed surface vertex. Occlusion fades the solid pin.
      const dot={x:host.x+pin.x*host.rad,y:host.y+pin.y*host.rad};
      const cover=smooth(pin.cover);
      if(cover>0){
       g.setLineDash([2,3.8]);stroke(dot,{x,y},tint,.46*cover,.94);g.setLineDash([])
      }
      if(cover<1){
       stroke(dot,{x,y},tint,.74*(1-cover),1.1);
       disc(dot.x,dot.y,4.9,tint,.28*(1-cover));disc(dot.x,dot.y,2.05,ink,1-cover)
      }
     }else{
      stroke({x:host.x+c*mount,y:host.y+s*mount},{x,y},tint,.68,1)
     }
     g.drawImage(stamp,x-r,y-size*.272,size,size*.544);
     disc(x+size*.21,y-size*.073,1.12,mono?tint:ink,.9);g.restore();
     if(alpha>.48){
      const mark={p,x,y,rad:r*.73,badge:stamp,label:box,orbital:true};
      hits.push(mark);
      if(wide&&w>270&&h>150&&alpha>.98)ordered.push(mark)
     }
    }
   }
  }
  // Seeded local scenery, never a source of waypoints or live traffic. Each
  // piece belongs to a physical depth layer. The far side passes behind
  // Delamar, the near side in front. Keep projection state only on this view.
  let belt=null,returnToBelt=false;
  function dustCloud(amber){
   const tracks=[.108,.092,.077].map(speed=>({speed,points:[]}));
   const ice=amber?'#ffce78':'#c4e6f9',haze=amber?'#ca904a':'#77a2bf';
   const silver=amber?'#f8ab53':'#8ebad6',shade=amber?'#775133':'#374e67',dark=amber?'#3d2a17':'#162f44';
   const chips=[];
   for(let n=0;n<5;n++){
    const chip=document.createElement('canvas');chip.width=chip.height=48;
    const c=chip.getContext('2d');c.translate(24,24);c.rotate(n*.214-.54);c.scale(19,19);
    c.fillStyle=dark;c.beginPath();c.moveTo(-1,.14);c.lineTo(-.79,-.51);c.lineTo(.18,-.82);c.lineTo(.83,-.3);c.lineTo(1,.22);c.lineTo(.2,.78);c.lineTo(-.66,.62);c.fill();
    c.fillStyle=shade;c.beginPath();c.moveTo(-.58,-.05);c.lineTo(.38,-.25);c.lineTo(.76,.44);c.lineTo(-.18,.61);c.fill();
    c.fillStyle=silver;c.beginPath();c.moveTo(-.79,-.51);c.lineTo(.18,-.82);c.lineTo(.83,-.3);c.lineTo(.05,-.26);c.fill();
    c.strokeStyle=ice;c.lineWidth=.12;c.beginPath();c.moveTo(-.58,-.55);c.lineTo(.18,-.82);c.lineTo(.83,-.3);c.stroke();
    chips.push(chip)
   }
   for(const front of [false,true]){
    let seed=front?9189:7602;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let j=0;j<2110;j++){
     const t=rand()*Math.PI*(front?1:-1),u=rand(),big=j<44;
     const cluster=.7+.24*Math.sin(t*9+.7)+.12*Math.sin(t*19+2.3);
     if(rand()>cluster)continue;
     const s=2.29+(rand()+rand()+rand()-1.5)*.73+.09*Math.cos(3*t);
     const f=(rand()+rand()+rand()-1.5)*(j%8===0?.47:.19);
     const high=.051*Math.cos(t*3)+f*(.68+Math.sin(t));
     const track=tracks[s<2.08?0:s>2.51?2:1];
     const chip=big?chips[Math.floor(rand()*chips.length)]:null;
     track.points.push({x:s*Math.cos(t),z:s*Math.sin(t),high,chip,ink:u>.76?ice:haze,
       glint:u>.979,opacity:big?1:.18+.76*rand(),size:big?1.4+u*u*5.5:.54+u**5*1.72,
       dx:0,dy:0,depth:0,gain:1,alpha:0})
    }
   }
   return {amber,tracks,parts:[[],[],[]],last:0,age:0}
  }
  function debris(x,y,r,now,front,amber){
   if(!belt||belt.amber!==amber)belt=dustCloud(amber);
   const {tracks,parts}=belt;
   if(!front){
    if(belt.last&&autoAllowed()&&(rotating||returnToBelt))belt.age+=clamp(now-belt.last,0,72)*.001;
    belt.last=now;
    const slant=-.306+.036*Math.sin(yaw+.5),sn=Math.sin(slant),cs=Math.cos(slant);
    const tilt=.215+.56*(pitch-.49),sp=Math.sin(tilt),cp=Math.cos(tilt);
    for(const list of parts)list.length=0;
    for(const track of tracks){
     const angle=track.speed*belt.age+.58*(yaw+.16);
     const sa=Math.sin(angle),ca=Math.cos(angle);
     for(const p of track.points){
      const xx=p.x*ca-p.z*sa,zz=p.x*sa+p.z*ca;
      const depth=zz*cp-p.high*sp,yy=zz*sp+p.high*cp;
      // Perspective is shared by all three bands. An identical pan moves
      // a close rock farther than a distant one; no screen-space shaking.
      const k=8.8/(8.8-depth);
      const nx=(xx*cs-yy*sn)*k,ny=(xx*sn+yy*cs)*k;
      const d2=nx*nx+ny*ny;
      const body=depth<0?1:.115+.885*smooth(clamp((d2-.61)/1.06,0,1));
      const label=nx>.91?.1+.9*smooth(clamp((Math.abs(ny)-.07)/.29,0,1)):1;
      const edge=smooth(clamp((3.48-Math.abs(nx))/.60,0,1))*smooth(clamp((1.96-Math.abs(ny))/.45,0,1));
      p.alpha=body*label*edge*(.80+.051*depth)*p.opacity;
      if(p.alpha<.014)continue;
      p.dx=nx*r;p.dy=ny*r;p.gain=k*r/126;p.depth=depth;
      parts[depth<-.92?0:depth<0?1:2].push(p)
     }
    }
   }
   g.save();g.translate(x,y);
   const alpha=g.globalAlpha;
   for(let n=front?2:0;n<(front?3:2);n++){
    for(const p of parts[n]){
     g.globalAlpha=alpha*p.alpha;
     if(p.chip){
      const rad=p.size*p.gain*1.16;
      g.drawImage(p.chip,p.dx-rad,p.dy-rad,rad*2,rad*2)
     }else{
      const size=Math.max(.45,p.size*p.gain);
      g.fillStyle=p.ink;
      g.fillRect(p.dx,p.dy,size,size*.83);
      if(p.glint){g.globalAlpha=alpha*p.alpha*.4;g.fillRect(p.dx-size,p.dy+.42*size,size*3,.64)}
     }
    }
   }
   g.restore()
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
   if(p.name==='Delamar'&&typeof LandmarkRelief!=='undefined'&&LandmarkRelief.asteroid){
    const closeView=group?.name==='Delamar'&&h.center&&r>19;
    if(closeView)debris(x,y,r,frameTime,false,outline);
    if(closeView&&LandmarkRelief.delamarSurface){
     // Illustration rate of 2.1°/s, independent of the faster belt orbits.
     // Integrate elapsed time, never advance by a fixed amount per frame.
     if(!belt.body){
      belt.body=LandmarkRelief.delamarSurface(outline,width<640||window.latitudeUnit==='phone');
      belt.heading=0;belt.poseYaw=yaw;belt.poseTime=frameTime
     }
     const elapsed=clamp(frameTime-belt.poseTime,0,250)*.001;
     if(rotating&&autoAllowed())belt.heading+=elapsed*tau*2.1/360;
     else if(!rotating)belt.heading+=delta(belt.poseYaw,yaw)*.58;
     belt.poseTime=frameTime;belt.poseYaw=yaw;
     h.surfacePin=belt.body.render(belt.heading,.56*(pitch-.49));
     g.drawImage(belt.body.canvas,x-r,y-r,r*2,r*2)
    }else g.drawImage(LandmarkRelief.asteroid(outline),x-r,y-r,r*2,r*2);
    if(closeView)debris(x,y,r,frameTime,true,outline);
    return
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
   frame=0;if(!alive||document.hidden||!data||canvas.inert||width<=2||height<=2||obstruction?.blocked())return;
   if(manualUntil&&mini&&!pointers.size&&now>manualUntil){manualUntil=0;resume()}
   pendingLayout=false;
   // Hand rotation stops the idle camera. The route must still animate
   // between telemetry packets, including when auto tracking is off.
   const leg=flightLeg(),rawFraction=leg.progress;
   const progress=flightMotion.read(leg,stamp,now,reduce.matches||still||!!selected);
   const tracking=flightMotion.moving;
   // The idle limit still applies whenever the vessel is at rest.
   if(rotating&&!tracking&&!old&&lastDraw&&now-lastDraw<(mini?48:belt?30:40)&&!pointers.size&&zoom===target){request();return}
   lastDraw=now;
   const dt=clamp(now-time,0,65);time=now;
   const idle=!pointers.size;
   if(idle&&now-moving>480)vx=vy=0;
   if(returnToBelt&&idle&&!rotating&&now-moving>310){
    // Continue at the yaw chosen by this gesture. A manual pause, zoom,
    // reduced-motion setting or another body never opts into auto rotation.
    returnToBelt=false;autoPhase=(yaw+.16)/.52;vx=vy=0;setAuto(true)
   }
   if(firstPose||(!reduce.matches&&rotating&&idle)){
    if(!firstPose)autoPhase+=dt*.000182;
    guide=course(entries,tracking?{...leg,progress}:leg,source,group,autoPhase);
    if(nearestPair){
     // One upward reveal, pivoted on the departure port. The two endpoints
     // remain their actual 3-D coordinates; solve yaw for an on-screen slope
     // under perspective. A corrected distance or ETA never rewinds the camera.
     if(firstPose)localStart=now;
     const [a,b]=nearestPair,d=minus(b.xyz,a.xyz),rho=Math.hypot(d[0],d[1]);
     const rise=reduce.matches||still?1:smooth(clamp((now-localStart)/1730,0,1));
     const slope=rise*Math.min(.23,.18*height/(.68*width));
     guide.pitch=Math.max(.92,Math.atan2(Math.abs(d[2]),rho*.46));
     const sp=Math.sin(guide.pitch),cp=Math.cos(guide.pitch);
     const offset=rho?Math.asin(clamp(d[2]*cp/(rho*Math.hypot(sp,slope)),-1,1)):0;
     guide.yaw=-Math.atan2(d[1],d[0])+Math.atan2(slope,sp)+offset;
    }
    const f=firstPose||nearestPair&&now-localStart<2000?1:1-Math.exp(-dt/282);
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
   // Narrow phone surface with no verified pair. Never substitute the solar
   // system centre for an unknown departure or overlay a dozen unrelated sites.
   if(mini&&data.phoneQuantum&&!nearestPair&&h<115&&!manualUntil){
    const size=clamp(Math.min(.19*h,.052*w),9,15);
    g.save();g.fillStyle=faint;g.font='580 '+size+'px "Microsoft YaHei UI",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillText(lang('航段未定位 / NO FIX','ROUTE UNRESOLVED'),w*.5,h*.5,w*.91);g.restore();
    canvas.dataset.track='unknown';canvas.dataset.route='system';canvas.dataset.to='';
    delete canvas.dataset.fraction;delete canvas.dataset.inset;
    return
   }
   const pocket=!!(mini&&nearestPair&&data.phoneQuantum&&w<610&&h<255);
   const narrow=pocket&&h<109;
   const face=mini?clamp(base/12,9,15):clamp(base/26,small?12.7:14,18);
   const top=mini?4:small?18:28,bottom=h-(mini?4:small?20:30);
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
   const settle=nearestPair?0:1-smooth(phase),az=yaw-.095*settle,el=pitch+.055*settle;
   midX=w*.5+px*w;midY=(top+bottom)*.5+py*h-dy*fitScale;lift=h*.5+py*h-midY;
   const cam={x:midX,y:midY,eye,scale:zoom*fitScale*(1+.16*settle),cos:Math.cos(az),sin:Math.sin(az),cp:Math.cos(el),sp:Math.sin(el)};
   // Ease in on the destination while following an observed continuous leg.
   // Unknown surface coordinates stay on the host body, never an invented fix.

   const dest=entries.find(a=>a.p.name===leg.destination);
   const closing=!nearestPair&&!selected&&dest&&progress!==null&&rotating?smooth(clamp((progress-.70)/.29,0,1)):0;
   if(closing){
    const q=project(dest.pos,cam),gain=1+closing*(mini?1.75:.74);
    cam.x=q.x+(cam.x-q.x)*gain+(w*.51-q.x)*closing;
    cam.y=q.y+(cam.y-q.y)*gain+(h*.54-q.y)*closing;
    cam.scale*=gain;
   }
   const autoTrack=rotating||(!autoAllowed()&&!moving);
   if(nearestPair&&(rotating||pocket&&autoTrack)){
    const aa=project(entries[0].pos,cam),bb=project(entries[1].pos,cam)
    const gain=Math.min(.68*w/Math.max(1,Math.abs(aa.x-bb.x)),.59*h/Math.max(1,Math.abs(aa.y-bb.y)));
    cam.x=w*.16+(cam.x-aa.x)*gain;cam.y=h*(pocket?.47:.57)+(cam.y-aa.y)*gain;cam.scale*=gain
   }
   const scale=mini?clamp(base/214,.38,1.02):clamp(base/312,.80,1.63),mag=Math.sqrt(zoom)*(1+closing*.45),light=mono?ink:tint;
   const center={p:group||data.sys,pos:[0,0,0],rad:group&&!entries.length?base*.227*mag:scale*(group?17:10)*mag,...project([0,0,0],cam),center:true};
   points=entries.map((o,index)=>({...o,index,...project(o.pos,cam)}));
   for(const a of points){
    a.rad=clamp((a.gate?6:group?7:/^(Crusader|Pyro V|Nyx III)$/.test(a.p.name)?11:8)*scale*mag*a.k/cam.scale,3.25,42);
    if(a.badge)a.rad=nearestPair?clamp(base*.172,12,43):clamp(a.rad*1.3,8,24);
    if(pocket)a.rad=clamp(base*(a.badge?.181:a.planet?.146:.107),3,Math.min(29,w*.079));
    a.chosen=(!!hot&&hot.name===a.p.name)||(!selected&&a.p.name===leg.destination);
    a.here=leg.origin?a.p.name===leg.origin:a.p.name===(source?.body||source?.name)||a.p.name===source?.name;
   }
   // A child and parent can be much closer than one pixel at system scale.
   // Keep their true coordinates. The label gets a leader; never move the orbit.
   if(!nearestPair)points.push(center);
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
    if(nearestPair||!a.planet||a.center||a.p.name==='Pyro IV'&&!group)continue;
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
   // A system centre has no name. A missing route field must never resolve to the sun.
   const locate=name=>name?points.find(x=>x.p.name===name):null;
   const from=locate(leg.origin)||locate(leg.gate)||locate(leg.entryGate)||(!leg.destName||selected?points.find(a=>a.here)||group&&group.name===source?.body&&center:null);
   const to=selected?locate(selected.name)||locate(selected.body):locate(leg.destination);
   let vessel=null;
   const short=!selected&&from&&from===to&&leg.origin&&leg.origin===leg.destination&&leg.destName&&(leg.originName||leg.origin)!==leg.destName;
   // A name without a unique position only gets a range ribbon. Keep this
   // strip separate from the map so nobody confuses it with a surface fix.
   const lane=short&&w>116&&h>60?{
    x:mini?12:w*.22,y:h-(mini?10:32),end:mini?w-12:Math.max(w*.535,w-Math.min(w*.34,rail.offsetWidth+20))
   }:null;
   if(lane){
    if(progress!==null)vessel={x:lane.x+(lane.end-lane.x)*progress,y:lane.y}
   }else if(from&&to&&from!==to){
    if(nearestPair){
     for(const end of [from,to]){
      const radius=pocket?end.rad+(narrow?5:10):Math.max(end.rad+12,base*.18),a=end===from?Math.PI*.21:-Math.PI*.79
      g.save();g.translate(end.x,end.y)
      if(!reduce.matches)g.rotate((end===from?.000105:-.000115)*now)
      g.strokeStyle=end===from?faint:tint;g.lineWidth=.72;g.globalAlpha*=.39
      for(let i=0;i<(narrow?2:3);i++){
       g.beginPath();g.arc(0,0,radius+i*3.3,a+i*.29,a+1.6-i*.42);g.stroke()
      }
      for(let n=0;n<11;n++){
       const angle=a+n*.053+Math.PI,r=radius-2.7
       const x=Math.cos(angle),y=Math.sin(angle),d=n%5?2.5:5.1
       stroke({x:x*r,y:y*r},{x:x*(r+d),y:y*(r+d)},tint)
      }
      g.restore()
     }
     const len=Math.hypot(to.x-from.x,to.y-from.y)
     g.save();g.translate(from.x,from.y);g.rotate(Math.atan2(to.y-from.y,to.x-from.x))
     for(let i=1;i<12;i++){
      const x=len*i/12,tick=i%3?2.2:4.2
      stroke({x,y:-tick},{x,y:tick},tint,i%3?.35:.69,.75)
     }
     g.restore()
    }
    g.setLineDash([4,4]);stroke(from,to,tint,.78,1.25);g.setLineDash([]);
    if(!selected&&progress!==null){
     vessel=project(from.pos.map((v,i)=>v+progress*(to.pos[i]-v)),cam);
     stroke(from,vessel,tint,.26,mini?3:5);
     stroke(from,vessel,tint,.96,mini?1.35:2)
    }
   }
   const here=selected?from:vessel||(!leg.destName&&from);
   const status=vessel?'leg':here?'local':to?'target':'unknown';
   if(canvas.dataset.track!==status)canvas.dataset.track=status;
   const reference=nearestPair?'local-3d':lane?'range':'system'
   if(canvas.dataset.route!==reference)canvas.dataset.route=reference
   const routeName=to?(selected?.name||leg.destName||to.p.name):'';
   if(canvas.dataset.to!==routeName)canvas.dataset.to=routeName;
   if(pocket)canvas.dataset.inset=nearestPair.map(p=>p.name).join('|');else if(canvas.dataset.inset)delete canvas.dataset.inset;
   if(vessel)canvas.dataset.fraction=clamp(rawFraction,0,1).toFixed(4);
   else if(canvas.dataset.fraction)delete canvas.dataset.fraction;
   const visible=points.filter(o=>o.x>=-o.rad&&o.x<w+o.rad&&o.y>=-o.rad&&o.y<h+o.rad);
   hits=visible.sort((a,b)=>b.depth-a.depth);
   for(const o of hits)sphere(o,now);
   hits.reverse();
   for(const o of hits)if(o.here||o.chosen){
    const a=o.rad+(narrow?2.3:4.5);g.save();g.strokeStyle=light;g.lineWidth=narrow?.92:1.5;
    for(let i=0;i<4;i++){g.beginPath();g.arc(o.x,o.y,a,i*tau/4+.16,i*tau/4+1.24);g.stroke()}g.restore()
   }
   const used=hits.map(a=>{const x=a.badge?a.rad*1.37:a.rad;return [a.x-x-3,a.y-a.rad-3,a.x+x+3,a.y+a.rad+3]});
   if(!mini)used.push([0,0,Math.min(.71*w,Math.max(180,hud.offsetWidth+7)),Math.max(28,hud.offsetHeight+6)],[w-rail.offsetWidth-6,h-rail.offsetHeight-5,w,h]);
   if(nearestPair&&from&&to){
    for(let step=1;step<20;step++){
     const x=from.x+(to.x-from.x)*step/20,y=from.y+(to.y-from.y)*step/20
     used.push([x-4,y-4,x+4,y+4])
    }
   }
   if(lane){
    const {x,y,end}=lane,size=clamp(face*.92,8,15)
    used.push([x-5,y-size*2.3,end+5,y+7])
    g.save()
    const name=(cn,en)=>title(cn,en,false,mini)
    const imprint=(text,align,at)=>{
     const limit=(end-x)*.482
     g.textAlign=align
     g.strokeText(text,at,y-size*.83,limit)
     g.fillText(text,at,y-size*.83,limit)
    }
    g.font='580 '+size+'px "Microsoft YaHei UI",sans-serif';g.textBaseline='bottom'
    g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#06101d';g.fillStyle=ink
    imprint(name(leg.originZh,leg.originName||leg.origin),'left',x)
    g.fillStyle=tint
    imprint(name(leg.destZh,leg.destName),'right',end)
    g.setLineDash([4,4]);stroke({x,y},{x:end,y},tint,.74,1.12);g.setLineDash([])
    if(vessel)stroke({x,y},vessel,tint,.95,1.5)
    disc(x,y,2.5,ink);disc(end,y,2.5,tint);g.restore()
   }
   if(here){
    const dir=lane?0:vessel?Math.atan2(to.y-from.y,to.x-from.x):-Math.PI/2;
    const x=here.x+(vessel?0:(here.rad+6)*.86),y=here.y-(vessel?0:(here.rad+6)*.52);
    used.push([x-7,y-7,x+7,y+7]);g.save();g.translate(x,y);g.rotate(dir);
    const d=mini?5:7;
    g.fillStyle=mono?tint:'#75ffcc';g.strokeStyle='#061219';g.lineWidth=1.3;
    g.beginPath();g.moveTo(1.42*d,0);g.lineTo(-d,.82*d);g.lineTo(-.54*d,0);g.lineTo(-d,-.82*d);g.closePath();g.stroke();g.fill();
    g.globalAlpha*=.5;g.strokeStyle=mono?tint:'#88ffd5';g.lineWidth=.83;
    g.beginPath();g.arc(0,0,d*(1.64+(rotating?.26*Math.sin(now/239):0)),.67,tau-.67);g.stroke();g.restore()
   }
   // Reserve one gutter per endpoint. Follow the actual projected route,
   // with fixed label baselines so neither the ship nor the text jumps.
   if(pocket&&from&&to&&autoTrack&&w>=118&&h>=39){
    const size=clamp(Math.min(h*.169,w*.047),8.6,16);
    g.save();g.font='620 '+size+'px "Microsoft YaHei UI",sans-serif';
    g.textBaseline='bottom';g.lineJoin='round';g.lineWidth=2.8;g.strokeStyle='#07131df2';
    const pad=3,limit=w*.485-pad;
    for(const a of [from,to]){
     const text=title(a.p.zh,a.p.name,a.gate,true);
     const label=g.measureText(text).width<=limit?text:lang(a.p.zh,a.p.name)||text;
     const span=Math.min(limit,g.measureText(label).width);
     const x=clamp(a.x-span*.5,a===from?pad:w*.515,a===from?w*.485-span:w-pad-span);
     g.fillStyle=a===from?ink:tint;
     g.strokeText(label,x,h-1,limit);g.fillText(label,x,h-1,limit)
    }
    g.restore()
   }
   const ordered=hits.slice().sort((a,b)=>Number(!!b.chosen)-Number(!!a.chosen)||Number(!!b.here)-Number(!!a.here)||Number(!!a.gate)-Number(!!b.gate)||(a.index??-1)-(b.index??-1));
   if(!mini&&w>250&&h>135)used.push([0,h-22,Math.min(w*.11+106,204),h]);
   if(pocket&&autoTrack)ordered.length=0;
   orbitalMarks(used,ordered,w,h,face,now);
   g.textBaseline='middle';
   const textAlpha=g.globalAlpha,dynamic=rotating&&idle&&!reduce.matches;
   // Keep last frame's still-legible labels reserved until they drift or fade.
   // A neighbour cannot steal that position because it was sorted first.
   const occupiedBefore=dynamic?[...labels].filter(([,v])=>v.opacity>.008&&v.rect&&now-v.seen<180):[];
   for(const a of ordered){
    g.globalAlpha=textAlpha*smooth(clamp((phase-((a.chosen||a.here) ? .22 : .37))/.57,0,1));
    if(a.center&&!group)continue;
    if(mini&&h<97&&!(a.chosen||a.here||a===to))continue;
    const picked=!lane&&a===to&&!selected&&leg.destName,port=!lane&&a===from&&leg.originName;
    const [zh,en]=picked?[leg.destZh,leg.destName]:port?[leg.originZh,leg.originName]:[a.p.zh,a.p.name];
    const str=title(zh,en,a.gate,mini);
    let size=(a.gate?face*.86:a.orbital?face*.94:face)*(window.StarDisplay?.en?1:mini?.92:.94);
    const font=px=>(a.chosen?'700 ':'540 ')+px+'px "Microsoft YaHei UI",sans-serif';
    g.font=font(size);
    const maxLabel=w*(mini?.52:w<520?.52:.34);
    let measured=g.measureText(str).width;
    if(measured>maxLabel){
     size=Math.max(mini?8:10,size*maxLabel/measured);
     g.font=font(size);measured=g.measureText(str).width
    }
    const span=Math.min(measured,maxLabel)+6;
    // Assignment order is independent of depth. Track the old cell when a
    // neighbour touches its margin. A newly free cell must remain available
    // for 175 ms before it can fade in. Occluded labels cannot take turns
    // grabbing the same cell on two successive frames.
    const side=a.x<midX?-1:1,tag=a.p.name;
    let cache=labels.get(tag);
    if(cache&&(cache.text!==str||now-cache.seen>680||Math.abs(cache.span-span)>1.25))cache=null;
    const fits=(rect,pad=0)=>rect[0]>1+pad&&rect[1]>1+pad&&rect[2]<w-1-pad&&rect[3]<h-1-pad&&
      !used.some(t=>overlap(rect,t,pad))&&!occupiedBefore.some(([k,v])=>tag!==k&&overlap(rect,v.rect,pad));
    function overlap(r,t,pad){return r[0]-pad<t[2]&&r[1]-pad<t[3]&&r[2]+pad>t[0]&&r[3]+pad>t[1]}
    function cell(x,y,dir,n){return {x,y,n,dir,rect:[x,y-size*.62,x+span,y+size*.62]}}
    function candidate(dir,n){
     const gap=a.rad*(a.badge?1.37:1)+(mini?6:8),dd=(n%2?-1:1)*Math.ceil(n/2);
     const x=a.x+(dir===0?-span/2:dir<0?-span-gap:gap);
     const y=a.y+dd*(size+3)+(dir?0:gap+size*.64);
     return cell(x,y,dir,n)
    }
    let spot=null,leader=false,born=cache?.born,retire=dynamic&&cache?.retire,alpha=cache?.startAlpha;
    if(cache?.rect&&!retire){
     const wanted=candidate(cache.dir,cache.n),dx=wanted.x-cache.x,dy=wanted.y-cache.y;
     if(dynamic&&Math.hypot(dx,dy)<size*2.1){
      const follow=Math.min(1-Math.exp(-Math.max(1,dt)/59),size*.38/Math.max(1,Math.hypot(dx,dy)));
      const drift=cell(cache.x+dx*follow,cache.y+dy*follow,cache.dir,cache.n);
      if(fits(drift.rect))spot=drift;
      else if(fits(cache.rect)){spot=cache;leader=true}
      else if(Math.hypot(dx,dy)<size*.54&&fits(wanted.rect))spot=wanted;
      if(Math.abs(dx)+Math.abs(dy)>size*.55)leader=true
     }else if(!dynamic&&fits(wanted.rect))spot=wanted
    }
    if(dynamic&&!spot&&cache?.rect&&cache.opacity>.008){
     if(!retire){retire=now;alpha=cache.opacity}
     spot=cache
    }
    if(!spot){
     retire=alpha=undefined;
     for(let n=0;n<(mini?7:12)&&!spot;n++)for(const dir of (nearestPair?[0,side,-side]:[side,-side,0])){
      const next=candidate(dir,n);
      if(fits(next.rect,mini?1.8:3)){spot=next;break}
     }
     if(!spot){labels.set(tag,{text:str,span,seen:now});continue}
     born=!dynamic||!cache?now-230:now+175
    }
    const opacity=retire?alpha*smooth(clamp(1-(now-retire)/205,0,1)):dynamic?smooth(clamp((now-born)/215,0,1)):1;
    labels.set(tag,{...spot,born,seen:now,span,text:str,retire,startAlpha:alpha,opacity});
    if(opacity<1)pendingLayout=true;
    used.push(spot.rect);
    if(opacity<.008)continue;
    g.globalAlpha*=opacity;
    const {x,y,rect,n,dir}=spot;
    if(n||!dir||leader){
     const b={x:clamp(a.x,x,x+span),y:clamp(a.y,rect[1],rect[3])};
     const m=Math.hypot(b.x-a.x,b.y-a.y)||1,t=(a.rad+1)/m;
     stroke({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},b,a.chosen?tint:faint,.62,.8)
    }
    g.fillStyle=a.chosen||a.here||a.orbital?tint:a.gate?faint:ink;
    g.lineWidth=Math.max(2,size*.2);g.strokeStyle='#07131dd9';g.lineJoin='round';
    g.strokeText(str,x+3,y,maxLabel);g.fillText(str,x+3,y,maxLabel);if(opacity>.15&&!retire){if(a.orbital)hits.push({p:a.p,x:a.x,y:a.y,rad:0,label:rect});else a.label=rect}
   }
   g.globalAlpha=textAlpha;
   // Calibrated scale at the focus plane, in Gm or Mm. Icons are deliberately enlarged.
   const unit=maxDist>1e9?1e9:1e6,unitName=unit===1e9?' Gm':' Mm';
   const length=clamp(w*.11,31,90);
   if(!mini&&entries.length&&w>250&&h>135){
    const y=h-10;stroke({x:6,y},{x:6+length,y},faint);
    for(const x of [6,6+length])stroke({x,y:y-2},{x,y:y+2},faint);
    g.font='500 '+clamp(face*.82,9,13)+'px monospace';g.fillStyle=faint;
    g.fillText(Number((length/cam.scale/unit).toPrecision(2))+unitName,13+length,y)
   }
   g.restore();
   if((tracking&&vessel)||old||returnToBelt||manualUntil||pendingLayout||target!==zoom||(!reduce.matches&&idle&&(rotating||Math.abs(vx)+Math.abs(vy)>.00003))) request()
  }
  function xseed(n){const k=Math.sin(n*3.145)*5481;return k-Math.floor(k)}
  function close(){alive=false;cancelAnimationFrame(frame);observer.disconnect();obstruction?.close?.();cover.disconnect();lifetime.abort();pointers.clear();old=belt=null;canvas.remove();hud.remove();rail.remove()}
  return {update,close,progress(d){
   const prev=data.map;
   if(observed(data)!==observed(d)||prev.entryGate!==d.map.entryGate)request();
   data=d
  },camera:()=>({yaw,pitch,zoom,x:px,y:py,auto:rotating,course:rotating?guide?.mode:'manual'})}
 }
 return {mount,skin,project}
})();
