// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// A short, interruptible brand identification on entry. It does not report a power-on event.
const ShipBoot=(()=>{
 const overlay=document.createElement('div');overlay.className='ship-boot';overlay.hidden=true;document.body.append(overlay);
 const el=(parent,tag,cls,txt='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=txt;parent.append(x);return x};
 const face=el(overlay,'div','boot-face');
 const axis=el(face,'div','boot-axis');
 const mark=el(face,'div','boot-emblem');
 const icon=el(mark,'img','boot-logo');icon.alt='';
 const fallback=el(mark,'div','boot-fallback');
 const line=el(face,'div','boot-divider');
 const words=el(face,'div','boot-words');
 const label=el(words,'div','boot-source','载具识别   /   VEHICLE ID');
 const name=el(words,'div','boot-name'),brand=el(words,'div','boot-brand');
 const rails=el(face,'div','boot-rails');
 for(let i=0;i<16;i++)el(rails,'i','');
 const footer=el(face,'div','boot-footer','仪表联机  /  TELEMETRY LINK');
 const jobMark=el(overlay,'div','sl-crew-banner');jobMark.hidden=true;
 const greeting=el(overlay,'div','sl-aboard');greeting.hidden=true;
 const presence=typeof ShipPresence!=='undefined'?ShipPresence.mount(overlay,face,jobMark,greeting,rails,footer):null;
 let afterImage=null;
 let shutter=null,flare=null,sequence=0,fastForwarded=false;
 let current='',candidate='',candidateAt=0,until=0,handedOff=false;
 // The phone polls data at 10 Hz. Drive the last, short reveal on the display
 // clock so the graphics do not step at the telemetry refresh rate.
 const scans={rsi:106,aegs:90,anvl:0,argo:156,misc:76,crus:114,cnou:148,xnaa:62,krig:110,espr:148,grin:0,tmbl:128,grey:180,vncl:71};
 let revealFrame=0;
 // The same long facets as the gear and door keys. The original boot surface
 // recedes in individual shards; reflections are on a non-interactive plane.
 let lattice=null;
 const clamp01=v=>Math.max(0,Math.min(1,v));
 function clearGlass(){if(lattice){lattice.canvas?.remove();lattice=null}}
 function railen(t){
  const w=overlay.clientWidth,h=overlay.clientHeight;
  if(!w||!h)return;
  if(!lattice||lattice.w!==w||lattice.h!==h){
   clearGlass();
   const a=Math.max(42,Math.sqrt(w*h/37)),b=a*.379;
   const canvas=el(document.body,'canvas','sl-facets');
   canvas.setAttribute('aria-hidden','true');
   const r=overlay.getBoundingClientRect();
   const dpr=Math.min(2,window.devicePixelRatio||1,2100/Math.max(w,h));
   canvas.style.cssText='position:fixed;z-index:7;pointer-events:none;top:'+r.top+'px;left:'+r.left+'px;width:'+r.width+'px;height:'+r.height+'px';
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   let state=boardSeed>>>0;
   const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   const tiles=[];
   for(let i=-1;i<=Math.ceil(w/(a*.89));i++)for(let j=-1;j<=Math.ceil(h/b);j++){
    const x=(i*.89+.33)*a,y=(j+.48+(i&1)*.5)*b;
    if(x+a*.5<0||x>w+a*.5||y+b*.5<0||y>h+b*.5)continue;
    const theta=Math.atan2(y-h*.5,x-w*.5)+(rnd()-.5)*1.56;
    const noise=rnd(),length=.315+.10*rnd(),depth=rnd();
    const radius=Math.min(1,Math.hypot((x/w-.5)*1.86,(y/h-.5)*1.45)/1.17);
    const start=.47*radius+.12*noise;
    tiles.push({x,y,start,length,depth,radius,theta,vx:Math.cos(theta),vy:Math.sin(theta),roll:(rnd()-.5)*1.96,twist:(rnd()-.5)*1.6,
     dust:Array.from({length:4},()=>[rnd(),rnd(),rnd(),rnd()])})
   }
   lattice={w,h,a,b,tiles,canvas,ctx:canvas.getContext('2d'),dpr}
  }
  const {a,b,tiles,ctx,dpr}=lattice;
  if(ctx){
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   ctx.save();ctx.translate(w/2,h/2);ctx.scale(w*.63,h*.807);
   for(const [d,amp] of [[0,.56],[.067,.19]]){
    const front=(t-d)/.59;
    if(front<=.01||front>1.22)continue;
    const light=ctx.createRadialGradient(0,0,0,0,0,front+.12);
    light.addColorStop(0,'#a5aaff00');light.addColorStop(Math.max(0,front-.18)/(front+.12),'#8860ff00');
    light.addColorStop(front/(front+.12),'#7ae6ffae');light.addColorStop(1,'#a786ff00');
    ctx.globalAlpha=amp*Math.sin(front/1.22*Math.PI);ctx.fillStyle=light;ctx.fillRect(-1,-1,2,2)
   }
   ctx.restore()
  }
  const facet=[[-.39,-.5],[.39,-.5],[.5,-.03],[.39,.5],[-.39,.5],[-.5,-.03]];
  let path='';
  for(const tile of tiles){
   const {x,y,start,length,depth,vx,vy,roll,twist}=tile;
   const u=clamp01((t-start)/length),q=smooth(u);
   // Propagate a soft pressure front out of the centre. Neighbours share
   // the crest, while each facet reflects, pitches and breaks at its own time.
   const lag=t-(tile.radius*.56+.015);
   const crest=Math.exp(-((lag-.035)**2)/.0095);
   const back=Math.exp(-((lag-.155)**2)/.0057);
   const wave=crest-.48*back;
   const push=wave*a*.129*(1-q)+q*q*a*(.38+.55*depth);
   const X=x+vx*push,Y=y+vy*push;
   const alpha=Math.max(Math.sin(Math.PI*u),crest*.79)*smooth(t/.091)*(1-smooth((t-.84)/.16));
   const spin=roll*q*q+.083*wave*(depth-.5);
   const c=Math.cos(spin),s=Math.sin(spin),dx=(a+1.2)*(1-q**1.5)*(1-.036*wave),dy=(b+1)*(1-q*.97)*Math.cos(twist*q+.51*wave);
   if(u<1){
    const verts=facet.map(([px,py])=>[X+c*px*dx-s*py*dy,Y+s*px*dx+c*py*dy]);
    path+='M'+verts.map(([px,py])=>px.toFixed(1)+' '+py.toFixed(1)).join('L')+'Z';
    if(ctx&&(u>0||crest>.08)&&t>.007){
     ctx.beginPath();for(const [px,py]of verts)ctx.lineTo(px,py);ctx.closePath();
     const shine=ctx.createLinearGradient(X-dx*.57,Y-dy*.24,X+dx*.6,Y+dy*.28);
     const mid=.1+.8*u;
     shine.addColorStop(0,'rgba(68,58,166,.28)');shine.addColorStop(mid-.09,'rgba(160,127,252,.25)');
     shine.addColorStop(mid,'rgba(208,249,255,.97)');shine.addColorStop(mid+.067,'rgba(152,130,255,.6)');shine.addColorStop(1,'rgba(66,61,196,.32)');
     ctx.globalAlpha=alpha*(.33+.41*depth);ctx.fillStyle=shine;ctx.fill();
     ctx.strokeStyle='#c8bcff';ctx.lineWidth=.8+depth*.65;ctx.stroke();
     ctx.globalAlpha=alpha*.91;ctx.beginPath();ctx.moveTo(...verts[0]);ctx.lineTo(...verts[1]);
     ctx.strokeStyle='#bff6ff';ctx.lineWidth=.8;ctx.stroke()
    }
   }
   const f=clamp01((t-start-length*.32)/(length*.89));
   if(ctx&&f>0&&f<1){
    const fog=Math.sin(f*Math.PI);
    for(const [r,g,k,v]of tile.dust){
     const ix=x+(r-.5)*a+vx*f*a*(.32+.88*k),iy=y+(g-.5)*b+vy*f*a*(.27+.81*v);
     ctx.globalAlpha=fog*(.48+.51*g);ctx.fillStyle=k>.43?'#b4f7ff':'#bd9aff';
     const len=(.014+.042*v)*a*fog;ctx.beginPath();ctx.moveTo(ix,iy);ctx.lineTo(ix+len*vx+1,iy+len*vy);ctx.lineTo(ix+len*vx-vy*1.6,iy+len*vy+vx*1.6);ctx.fill();
     if(k>.83){ctx.fillRect(ix-2.6,iy,5.2,.7);ctx.fillRect(ix,iy-2.6,.7,5.2)}
    }
   }
  }
  overlay.style.clipPath=path?'path("'+path+'")':'inset(100%)';
  if(ctx)ctx.globalAlpha=1
 }
 // Low duty-cycle interlaced fields. Each cell owns its own edge and noise.
 // It does not perturb any real text, collapse a row, or signal a data error.
 let strip=null,irisMask=null;
 function softField(w,h,pitch,shape){
  if(!irisMask){
   const ns='http://www.w3.org/2000/svg';
   irisMask=document.createElementNS(ns,'svg');
   irisMask.setAttribute('aria-hidden','true');
   irisMask.style.cssText='position:absolute;pointer-events:none;top:0;left:0;width:0;height:0';
   irisMask.innerHTML='<defs><filter id="sl-raster-blur" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur/></filter><mask id="sl-boot-raster" x="0" y="0" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="white" filter="url(#sl-raster-blur)"/></mask></defs>';
   document.body.append(irisMask);
   overlay.style.setProperty('-webkit-mask-image','url("#sl-boot-raster")');
   overlay.style.setProperty('mask-image','url("#sl-boot-raster")')
  }
  const mask=irisMask.querySelector('mask');
  mask.setAttribute('width',w+2);mask.setAttribute('height',h+2);
  irisMask.querySelector('feGaussianBlur').setAttribute('stdDeviation',Math.max(1.75,pitch*.21).toFixed(1));
  irisMask.querySelector('path').setAttribute('d',shape||'M0 0')
 }
 function sweep(t,horizontal){
  const {left,top,width:w,height:h}=overlay.getBoundingClientRect();
  if(!w||!h||t>=1){
   overlay.style.clipPath='inset(100%)';face.style.removeProperty('filter');strip?.remove();strip=null;return
  }
  const d=Math.min(2,devicePixelRatio||1,1840/Math.max(w,h));
  if(!strip){
   strip=el(document.body,'canvas','sl-scan');strip.setAttribute('aria-hidden','true');
   strip.style.cssText='position:fixed;pointer-events:none;z-index:7';
   strip.setAttribute('data-direction',horizontal?'x':'y')
  }
  const W=Math.ceil(w*d),H=Math.ceil(h*d);
  if(strip.width!==W||strip.height!==H||strip.style.left!==left+'px'||strip.style.top!==top+'px'){
   strip.width=W;strip.height=H;
   Object.assign(strip.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'})
  }
  // One curved raster cell per strip, not one screen-height wipe. The
  // deflection curve is shared by both borders of neighbouring cells.
  const a=horizontal?h:w,b=horizontal?w:h;
  const c=strip.getContext('2d');if(!c)return;
  c.resetTransform();c.clearRect(0,0,W,H);
  if(horizontal)c.setTransform(0,d,d,0,0,0);else c.scale(d,d);
  const color=getComputedStyle(overlay).getPropertyValue('--accent').trim();
  const wrap=(x,y)=>horizontal?y.toFixed(2)+' '+x.toFixed(2):x.toFixed(2)+' '+y.toFixed(2);
  const bend=y=>(y-b*.5)*.124;
  const random=n=>{const f=Math.sin(n*124.31+11.17)*41371;return f-Math.floor(f)};
  const count=Math.max(14,Math.min(41,Math.round(b/Math.max(18,Math.min(w,h)*.052)))),pitch=b/count;
  const tick=Math.floor(t*30),flicker=Math.sin(t*3.14159265);
  const lines=new Path2D(),ghost=new Path2D();let path='';
  for(let i=-1;i<count+1;i++){
   const u0=random(i+67),lead=(i&1?.072:0)+u0*.208;
   const duration=.59+.12*random(i+4);
   const p=smooth((t-lead)/duration);
   const slip=(random(i+tick*137)-.5)*pitch*.089*Math.sin(p*Math.PI);
   const top=i*pitch,bottom=(i+1)*pitch,tip=top+pitch*p+slip;
   if(p<.999){
    const y=tip-.36,z=bottom+.39;
    path+='M'+wrap(-1,y)+'Q'+wrap(a*.5,y+bend(y))+' '+wrap(a+1,y)+'L'+wrap(a+1,z)+'Q'+wrap(a*.5,z+bend(z))+' '+wrap(-1,z)+'Z'
   }
   if(p<=0||p>=1)continue;
   lines.moveTo(0,tip);lines.quadraticCurveTo(a*.5,tip+bend(tip),a,tip);
   ghost.moveTo(0,tip-2);ghost.quadraticCurveTo(a*.5,tip+bend(tip)-2,a,tip-2);
   // A broken afterglow and crosstalk, attenuated before the text settles.
   const gate=(1-Math.abs(p-.5)*1.65)*flicker*.65,k=tick*199+i*57;
   for(let n=0;n<12;n++){
    const x=random(k+n)*a,u=x/a,y=tip+2*u*(1-u)*bend(tip);
    c.fillStyle=n%4?color:'#fff9dc';c.globalAlpha=gate*(.28+random(k+43+n)*.58);
    c.fillRect(x,y+random(k+n+13)*4-2,1+random(k+n+21)**4*(n%3?7:a*.092),.38+random(i+n)*1.39)
   }
   if(random(k+11)>.81){
    c.globalAlpha=gate*.33;c.strokeStyle='#f5be6f';c.lineWidth=2.2;
    c.beginPath();const width=.08+.34*random(i),start=random(k+8)*(1-width);
    for(let j=0;j<=6;j++){const q=start+width*j/6;c.lineTo(a*q,tip+2*q*(1-q)*bend(tip)+1.4)}
    c.stroke()
   }
  }
  // Only illuminate what is already there. A narrow alternating raster
  // modulates the existing luminance while a wider field releases the mask.
  // This keeps dark areas dark, with no bright stripes painted across gaps.
  const exposure=4*t*(1-t),beat=Math.min(1,exposure*1.47);
  strip.style.mixBlendMode='overlay';
  c.lineCap='round';
  c.globalAlpha=.34*exposure;c.strokeStyle='#120f0e';c.lineWidth=pitch*.32;c.stroke(ghost);
  for(const [width,alpha] of [[.82,.107],[.53,.141],[.32,.165],[.18,.073]]){
   c.strokeStyle='#ffedcf';c.globalAlpha=exposure*alpha;c.lineWidth=width*pitch;c.stroke(lines)
  }
  // Interlaced phosphor rows. The two fields are shifted, with a small
  // amount of the previous field retained during the beam's return.
  const drum=new Path2D(),phosphor=new Path2D();
  const dy=Math.min(4.8,Math.max(2.55,b/248)),phase=(tick%2)*dy*.27;
  for(let j=-3;j<b/dy+3;j++){
   const y=j*dy+phase,u=y+bend(y);
   drum.moveTo(0,y);drum.quadraticCurveTo(a*.5,u,a,y);
   if((j+tick)%2===0){
    phosphor.moveTo(0,y+dy*.51);phosphor.quadraticCurveTo(a*.5,u+dy*.51,a,y+dy*.51)
   }
  }
  c.strokeStyle='#040501';c.lineWidth=.96;c.globalAlpha=.33*beat;c.stroke(drum);
  c.strokeStyle='#fff5e6';c.globalAlpha=.155*beat;c.lineWidth=1.31;c.stroke(phosphor);
  let state=(tick+13)*15485863&0x7fffffff;
  const rnd=()=>((state=(state*16807)%2147483647)/2147483647);
  c.lineWidth=1;
  for(let i=0;i<Math.min(2700,a*b/326);i++){
   const x=rnd()*a,y=rnd()*b;
   c.globalAlpha=beat*(.086+rnd()*.314);c.fillStyle=(i&1)?'#080605':'#fff5d6';
   c.fillRect(x,y,.54+rnd()**2*5.41,rnd()*1.5+.46)
  }
  // Brief loss of line lock within a handful of fields, never black.
  const burst=Math.exp(-((t-.27)**2)/.0036)+.56*Math.exp(-((t-.654)**2)/.00157);
  if(burst>.01){
   for(let j=0;j<5;j++){
    const v=(.127+.157*j+.033*rnd())*b;
    for(let i=0;i<58;i++){
     c.fillStyle=i%3?'#fffcdf':'#110b08';c.globalAlpha=rnd()*.77*burst;
     c.fillRect(rnd()*a,v+(rnd()-.5)**3*pitch*2.78,1+rnd()**4*21,1.08)
    }
   }
  }
  // The glow is emitted by the outgoing image, with a short displaced trace.
  face.style.filter='blur('+(.22*beat).toFixed(2)+'px) drop-shadow('+(burst*3+.58).toFixed(2)+'px 0 1px rgba(255,175,98,'+(.24*beat).toFixed(2)+')) drop-shadow(0 0 5px rgba(255,204,102,'+(.23*exposure).toFixed(2)+'))';
  overlay.style.opacity=String(1-smooth((t-.34)/.64)*.85);
  softField(w,h,pitch,path);
  c.globalAlpha=1
 }
 let tears=[];
 function drake(t){
  // Interlaced fields of slightly different widths at fixed scan positions.
  // Only a few thin signal streaks slip sideways. The hull and HUD never move.
  const q=t*t*(3-2*t),h=overlay.clientHeight,pitch=Math.max(4,Math.round(h/89));
  const edge=q*pitch;
  // Tearing is confined to two shallow horizontal fields. No flashing blackout.
  if(!tears.length)for(let i=0;i<2;i++){
   const field=el(overlay,'div','sl-tear');field.setAttribute('aria-hidden','true');
   field.style.cssText='position:absolute;inset:0;display:grid;place-items:center;pointer-events:none';
   const cut=face.cloneNode(true);
   for(const child of cut.querySelectorAll('*'))child.style.animation='none';
   field.append(cut);tears.push(field)
  }
  tears.forEach((field,i)=>{
   const sig=Math.sin((t*2.7+.21*i)*Math.PI*2)+.26*Math.sin((t*4.8+.13)*Math.PI*2),beat=i?Math.exp(-((t-.455)**2)/.0036):Math.exp(-((t-.207)**2)/.0025);
   const y=(i?49:43)+2.1*sig;
   field.style.clipPath='inset('+y+'% 0 '+(100-y-(i?1.5:.9))+'% 0)';
   field.style.transform='translateX('+(beat*(4.5+3.5*sig)*(i?-1:1))+'px)';
   field.style.opacity=String(.85*beat)
  });
  const mask='repeating-linear-gradient(180deg,transparent 0 '+edge+'px,#000 '+Math.min(pitch,edge+.58)+'px '+pitch+'px)';
  overlay.style.setProperty('-webkit-mask-image',mask);overlay.style.setProperty('mask-image',mask);
  overlay.style.opacity=String(1-q*.74);
  const y=29+7*Math.sin(2*Math.PI*t*2.3);
  overlay.style.setProperty('--wake-band','linear-gradient(0deg,transparent '+y+'%,#ffc077 '+(y+.16)+'%,transparent '+(y+.65)+'%,transparent 63%,#ffc67a 63.2%,transparent 64%),repeating-linear-gradient(180deg,transparent 0 '+(pitch-1)+'px,#ffc583 '+pitch+'px)');
  overlay.style.setProperty('--wake-strength',String(.31*Math.sin(t*Math.PI)));
 }
 // Anchor the handoff to the live title and logo, not to a nominal device size.
 // These layers are decorative. All controls remain the original DOM nodes.
 let transfer=null,kind='',spanMs=0,tailMs=0,startedRows=false;
 const smooth=v=>{const q=clamp01(v);return q*q*(3-2*q)};
 const lerp=(a,b,u)=>a+(b-a)*u;
 // Dedicated seats paint over the pilot cockpit. Only carry the original
 // marque and ship title to the header of that very seat. Hide the live
 // text while it moves to avoid two names crossing over one another.
 function routeToStation(){
  const root=document.querySelector('.sl-crew-console:not([hidden]),.sl-fire:not([hidden])');
  if(!root||root.dataset.maker!==overlay.dataset.maker||icon.hidden||!icon.naturalWidth)return null;
  const dst=root.querySelector('[data-seat-brand]'),ship=root.querySelector('[data-seat-ship]');
  if(!dst||!ship||!ship.textContent||!ship.getClientRects().length||!dst.getClientRects().length)return null;
  const head=dst.closest('header');
  if(!head||!head.contains(ship))return null;
  // Use the ink rectangle of the contained image, not the wide CSS slot.
  const bounds=node=>{
   const b=node.getBoundingClientRect(),ar=icon.naturalWidth/icon.naturalHeight;
   const w=Math.min(b.width,b.height*ar);
   return [b.left+b.width/2,b.top+b.height/2,w,w/ar]
  };
  const start=bounds(icon),end=bounds(dst);
  if(start[2]<1||end[2]<1)return null;
  const source=['orig','mrai'].includes(overlay.dataset.maker)?footer:name;
  const prev=[icon.style.visibility,dst.style.visibility,head.style.opacity,face.style.opacity,jobMark.style.opacity,source.style.visibility,ship.style.visibility];
  const textBounds=node=>{
    const range=document.createRange();range.selectNodeContents(node);
    const text=range.getBoundingClientRect(),box=node.getBoundingClientRect(),c=getComputedStyle(node);
    return {x:Math.max(text.left,box.left),y:text.top+text.height/2,w:Math.min(box.width,text.width),h:text.height,
     em:parseFloat(c.fontSize),weight:c.fontWeight,family:c.fontFamily,color:c.color,ls:parseFloat(c.letterSpacing)||0}
  };
  const from=textBounds(source),to=textBounds(ship);
  if(from.w<1||to.w<1)return null;
  const stage=el(document.body,'div','sl-carry');stage.setAttribute('aria-hidden','true');
  stage.style.cssText='position:fixed;inset:0;z-index:7;overflow:hidden;pointer-events:none';
  const width=innerWidth,height=innerHeight,rect=stage.getBoundingClientRect(),flag=el(stage,'img','sl-carrier');
  flag.alt='';flag.src=icon.currentSrc||icon.src;
  flag.style.cssText='position:absolute;display:block;object-fit:contain;top:0;left:0;pointer-events:none;transform-origin:0 0;will-change:transform';
  const [x,y,w,h]=start;
  flag.style.width=w+'px';flag.style.height=h+'px';
  flag.style.filter=getComputedStyle(icon).filter;
  const goalFilter=getComputedStyle(dst).filter;
  const title=el(stage,'div','sl-name-flight',source.textContent);
  title.style.cssText='position:absolute;display:block;left:0;top:0;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;will-change:transform;text-align:left';
  title.style.fontFamily=from.family;title.style.fontWeight=from.weight;title.style.color=from.color;
  const wrap=from.h>from.em*1.57,finalText=ship.textContent;
  let settled=false;
  const dx=end[0]-x,dy=end[1]-y,arc=Math.min(w*.57,Math.abs(dy)*.28),goal=end[2]/w;
  let closed=false;
  icon.style.visibility=dst.style.visibility=ship.style.visibility='hidden';
  if(afterImage)afterImage.style.visibility='hidden';
  if(!wrap)source.style.visibility='hidden';
  function done(){
    if(closed)return;closed=true;stage.remove();
    icon.style.visibility=prev[0];dst.style.visibility=prev[1];head.style.opacity=prev[2];
    face.style.opacity=prev[3];jobMark.style.opacity=prev[4];source.style.visibility=prev[5];ship.style.visibility=prev[6]
  }
  return {
   paint(t){
    if(closed)return;
    if(root.hidden||!dst.isConnected||innerWidth!==width||innerHeight!==height){
      done();overlay.style.opacity='0';return
    }
    const p=smooth((t-.034)/.765),q=smooth((t-.035)/.741);
    const size=lerp(1,goal,q),xx=x+p*dx-rect.left-w*size*.5;
    const yy=y+p*dy-rect.top-h*size*.5-arc*Math.sin(Math.PI*p)*(1-p);
    flag.style.transform='translate3d('+xx+'px,'+yy+'px,0) scale('+size+')';
    // The title follows after the badge. Wrapped originals disappear in
    // place, then the one-line header moves to its measured final width.
    const step=smooth((t-.139)/.802);
    const tx=lerp(from.x,to.x,step)-rect.left+Math.sin(step*Math.PI)*rect.width*.027;
    const ty=lerp(from.y,to.y,step)-rect.top;
    const sizeY=lerp(Math.min(from.h,from.em*1.27),to.h,step);
    title.style.fontSize=lerp(from.em,to.em,step)+'px';
    title.style.letterSpacing=lerp(from.ls,to.ls,step)+'px';
    title.style.height=title.style.lineHeight=sizeY+'px';
    // Font substitutions, letter spacing and the gate's animated parent can
    // make a measured source narrower than the same lettering in this layer.
    // Keep its intrinsic width while airborne. Only apply the destination's
    // real crop after the face and size have reached their final values.
    title.style.width='max-content';
    title.style.maxWidth=Math.max(1,Math.min(rect.width-tx-3,
      lerp(rect.width,to.w+7,smooth((t-.8)/.143))))+'px';
    title.style.transform='translate3d('+tx+'px,'+(ty-sizeY*.5)+'px,0)';
    if(t>.68&&!settled){
      settled=true;
      if(finalText!==title.textContent)title.textContent=finalText;
      title.style.fontFamily=to.family;title.style.fontWeight=to.weight;title.style.color=to.color
    }
    title.style.opacity=String((wrap?smooth((t-.165)/.156):1)*(1-smooth((t-.95)/.05)));
    face.style.opacity=String(1-smooth(t/.29));
    jobMark.style.opacity=String(1-smooth(t/.25));
    // Reveal the rows only once the lettering has cleared the instruments.
    overlay.style.opacity=String(1-smooth((t-.703)/.286));
    head.style.opacity=String(smooth((t-.743)/.19));
    if(t>=.952)ship.style.visibility=prev[6];
    if(t>=.827){
      dst.style.visibility=prev[1];
      if(goalFilter&&goalFilter!=='none')flag.style.filter=goalFilter;
      flag.style.opacity=String(1-smooth((t-.827)/.12))
    }
    if(t>=1){done();overlay.style.opacity='0'}
   },done
  }
 }
 function routeToHeader(){
  const station=document.querySelector('.sl-crew-console:not([hidden]),.sl-fire:not([hidden])');
  if(!jobMark.hidden||station){
   // Origin Classic and RSI keep the original paired glide. Land at the *visible*
   // seat header, even when a different cockpit also exists underneath it.
   if(!['orig','rsi'].includes(overlay.dataset.maker)||overlay.dataset.release!=='classic')return routeToStation();
   if(!station)return null;
  }
  const root=station||document.querySelector('.cockpit:not([hidden])');
  if(!root||root.dataset.maker!==overlay.dataset.maker)return null;
  const logoTarget=station?root.querySelector('[data-seat-brand]'):root.querySelector('#phone-logo:not([hidden])')||root.querySelector('.brand-mark');
  const titleTarget=root.querySelector(station?'[data-seat-ship]':'#phone-ship'),from=overlay.dataset.maker==='orig'?footer:name;
  const logoSrc=icon.hidden?fallback:icon;
  if(!logoTarget||!titleTarget||!titleTarget.textContent)return null;
  const textBox=node=>{
   const range=document.createRange();range.selectNodeContents(node);
   const r=range.getBoundingClientRect();return r.width?r:node.getBoundingClientRect()
  };
  const box=(node,text)=>text?textBox(node):node.getBoundingClientRect();
  const pairs=[[logoSrc,logoTarget,false],[from,titleTarget,true]].map(([a,z,text])=>({a,z,text,start:box(a,text),end:box(z,text)}));
  if(pairs.some(p=>!p.start.width||!p.end.width))return null;
  const stage=el(document.body,'div','sl-carry');stage.setAttribute('aria-hidden','true');
  stage.style.cssText='position:fixed;inset:0;z-index:7;overflow:hidden;pointer-events:none';
  const pos=stage.getBoundingClientRect(),maker=overlay.dataset.maker,badgeOpacity=jobMark.style.opacity;
  const elements=pairs.map(({a,z,text,start,end})=>{
   const k=el(stage,a===icon?'img':'span','sl-carrier');
   const src=getComputedStyle(a),dst=getComputedStyle(z);
   k.style.cssText='position:absolute;display:block;margin:0;padding:0;top:0;left:0;transform-origin:0 0;object-fit:contain;white-space:nowrap;will-change:transform;pointer-events:none';
   if(a===icon){k.alt='';k.src=icon.src;k.style.filter='brightness(0) invert(1)'}
   else{
    k.textContent=a.textContent;k.style.fontFamily=src.fontFamily;k.style.fontWeight=src.fontWeight;
    k.style.color=src.color;k.style.textAlign='left'
   }
   const em=parseFloat(src.fontSize),to=parseFloat(dst.fontSize),ls=parseFloat(src.letterSpacing)||0,lt=parseFloat(dst.letterSpacing)||0;
   const natural=!!text&&start.height>em*1.55;
   const targetText=z.textContent;
   const base=[a.style.visibility,z.style.visibility];a.style.visibility=z.style.visibility='hidden';
   return {
    paint(t){
     const p=clamp01((t-(text?.045:0))/(text?.885:.86)),u=smooth(p);
     const path=Math.sin(Math.PI*u);
     const bend=maker==='orig'?.105:maker==='aegs'?.04:.145;
     const x=lerp(start.left,end.left,u)-pos.left+(text?1.1:-.3)*path*pos.width*bend*.27;
     const y=lerp(start.top,end.top,u)-pos.top-path*pos.height*bend*(1-u*.8);
     const w=lerp(start.width,end.width,u),h=lerp(start.height,end.height,u);
     k.style.width=w+'px';k.style.height=h+'px';
     if(a!==icon){
      k.style.lineHeight=h+'px';k.style.fontSize=lerp(em,to,u)+'px';
      k.style.letterSpacing=lerp(ls,lt,u)+'px';
      if(!text)k.style.textAlign='center';
      if(natural){k.style.maxWidth=(pos.width-x-6)+'px';k.style.overflow='hidden';k.style.textOverflow='ellipsis'}
      if(text&&k.textContent!==targetText&&u>.81)k.textContent=targetText;
     }
     k.style.transform='translate3d('+x+'px,'+y+'px,0)';
     if(p===1){k.style.visibility='hidden';z.style.visibility=base[1]}
    },
    done(){a.style.visibility=base[0];z.style.visibility=base[1]}
   }
  });
  return {
   paint(t){
    // Keep the original Origin flight path clear of the wide role brackets.
    if(station)jobMark.style.setProperty('opacity',String(1-smooth(t/.28)),'important');
    elements.forEach(k=>k.paint(t));
    overlay.style.opacity=String(1-smooth((t-.1)/.69));
    face.style.opacity=String(1-smooth(t/.47))
   },
   done(){stage.remove();if(station)jobMark.style.opacity=badgeOpacity;face.style.removeProperty('opacity');elements.forEach(k=>k.done())}
  }
 }
 let boardSize=0,boardSeed=0;
 // Original bridge bulkhead motion. A short rotary release at the window,
 // a single rounded sliding leaf, then a pass through the fixed outer frame.
 function passage(){
  const plane=el(overlay,'canvas','sl-corridor');
  plane.style.cssText='position:absolute;pointer-events:none;inset:0;z-index:1;width:100%;height:100%';
  plane.setAttribute('aria-hidden','true');plane.dataset.type='passage';
  const c=plane.getContext('2d'),pi=Math.PI,TAU=2*pi;
  if(!c){plane.remove();return null}
  overlay.dataset.cabin='wall';
  const arc=(r,ink,l=1,a=0,b=TAU)=>{
   c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=l;c.strokeStyle=ink;c.stroke()
  };
  const disk=(r,ink)=>{c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=ink;c.fill()};
  const graded=(x,y,stops)=>{
   const v=c.createLinearGradient(-x,-y,x,y);
   stops.forEach((color,i)=>v.addColorStop(i/(stops.length-1),color));return v
  };
  let lastStart='';
  const windowPane=el(overlay,'div','sl-cabin-window');
  windowPane.style.cssText='position:absolute;inset:0;z-index:1;pointer-events:none';
  const badge=icon.hidden?el(windowPane,'span','sl-pass-type','CRUSADER'):icon.cloneNode();
  if(!icon.hidden){badge.className='sl-plate-logo';windowPane.append(badge)}
  badge.style.cssText='position:absolute;left:0;top:0;object-fit:contain;filter:brightness(0) invert(1);color:white;display:grid;place-items:center;font:600 11px sans-serif';
  return {
   paint(t){
    const {width:w,height:h,left,top}=overlay.getBoundingClientRect();if(!w||!h)return;
    const d=Math.min(devicePixelRatio||1,2,1920/Math.max(w,h));
    if(plane.width!==Math.ceil(w*d)||plane.height!==Math.ceil(h*d)){
     plane.width=Math.ceil(w*d);plane.height=Math.ceil(h*d)
    }
    const startKey=[w,h,left,top,icon.complete,icon.naturalWidth,icon.src].join('/');
    if(t<=0&&lastStart===startKey)return;
    lastStart=startKey;
    // The extra gunner tag retires before the centre opens on the live HUD.
    if(!jobMark.hidden&&t>0)jobMark.style.setProperty('opacity',String(1-smooth(t/.29)),'important');
    const vertical=w/h<=1.39;
    const r=Math.min(w,h),open=smooth((t-.426)/.385),travel=.26*smooth(t)+.74*smooth((t-.13)/.87);
    const nx=w*(vertical?.5:.68),ny=h*(vertical?.279:.5);
    const turn=smooth((t-.297)/.207),seat=smooth((t-.072)/.421);
    c.resetTransform();c.clearRect(0,0,plane.width,plane.height);
    // No cross-dissolve. The physical wall travels beyond the viewport.
    if(t>=1){windowPane.hidden=true;return}
    const near=(vertical?Math.min(.365*w,.209*h):Math.min(.189*w,.424*h))/326,far=Math.hypot(w,h)/457;
    const zoom=near+(far-near)*(.58*travel+.42*travel*travel);
    const x=nx+(w*.5-nx)*seat,y=ny+(h*.5-ny)*seat-Math.sin(seat*pi)*r*.036;
    const wallScale=zoom/near,tx=x+((vertical?.125:.081)*w-nx)*wallScale,ty=y+((vertical?.677:.445)*h-ny)*wallScale;
    face.style.transform='translate3d('+tx.toFixed(2)+'px,'+ty.toFixed(2)+'px,0) translateY(-50%) scale('+wallScale.toFixed(5)+')';
    c.setTransform(zoom*d,0,0,zoom*d,x*d,y*d);
    // Remap the material of the original bevelled plate into concentric
    // moving courses. Every point on the silhouette travels continuously.
    const fold=smooth(t/.328),drawRings=fold;
    const plaqueW=vertical?Math.min(w*.55,h*.48):Math.min(w*.264,h*.686);
    const plaqueH=vertical?Math.min(w*.255,h*.185):Math.min(w*.165,h*.26);
    const thumb=plaqueH*.85;
    if(t<.328){
     c.fillStyle=graded(0,485,['#bdd2e0','#d7e6ee','#eef5fa','#d4e0eb','#adc8dc']);
     c.fillRect(-5500,-5500,11000,11000);
     const A=plaqueW/(2*zoom),B=plaqueH/(2*zoom);
     function morph(r,a){
      const dx=Math.cos(a),dy=Math.sin(a);
      const radius=Math.min(A/Math.abs(dx),B/Math.abs(dy),dx>0&&dy>0?(A+B-B*.31)/(dx+dy):1e5);
      const start=r<=109?B*r/109*.95:B*.95+(radius-B*.95)*(r-109)/217;
      const d=start+(r-start)*fold;
      return [d*dx,d*dy]
     }
     const course=(r,from=0,to=TAU)=>{
      const q=new Path2D();
      for(let i=0;i<=256;i++)q.lineTo(...morph(r,from+(to-from)*i/256));
      q.closePath();return q
     };
     // A single expanding boundary contains everything, including the
     // recessed carriage. No separate disc is visible behind the plaque.
     c.save();c.clip(course(326));
     c.fillStyle='#183b5c';c.fillRect(-600,-600,1200,1200);
     const shell=graded(45,280,['#adcbde','#f2f8fc','#a6c3d5','#e6f1f8','#89aabe']);
     for(const [r,col]of [[326,shell],[300,'#577d9c'],[290,'#244965'],[279,'#e6fbff'],[271,'#93b5cd'],[258,shell],[243,'#315272'],[232,'#d3e7f1'],[220,shell],[192,'#a2c0d0'],[169,shell],[151,'#496985'],[146,'#b0dcf7'],[139,shell],[113,'#183b5c']]){
      c.fillStyle=col;c.globalAlpha=r===113?1:Math.min(1,fold*1.31);c.fill(course(r))
     }
     c.globalAlpha=1;
     for(let i=0;i<8;i++){
      const a=i*pi/4+.38*(1-fold);
      c.beginPath();c.moveTo(...morph(247,a));c.lineTo(...morph(326,a));c.strokeStyle='#3e6586';c.lineWidth=1.5*fold+.05;c.stroke()
     }
     c.clip(course(326*fold**2.85))
    }
    const shade=graded(330,155,['#a7becf','#f8fcff','#d2e1ef','#eff6fb','#a0b6cb']);
    const steel=graded(112,299,['#7a97ad','#e8f5fa','#aac0cd','#ffffff','#88a2b6']);
    const blue=graded(207,302,['#f4ffff','#3787a9','#175384','#061d38']);
    const ink='#486784',sky='#e6fcff';
    const back=1;
    c.save();
    c.globalAlpha=back;
    const wall=graded(0,485,['#7593ac','#c9dbe5','#eef5fa','#aec4d2','#7a9db2']);
    c.beginPath();c.rect(-4000,-4000,8000,8000);c.arc(0,0,244,0,TAU);c.fillStyle=wall;c.fill('evenodd');
    c.clip('evenodd');
    for(let i=0;i<8;i++){
     c.rotate(pi/4);
     if(i===3||vertical&&i===1)continue;
     c.fillStyle=i%2?'#1a426413':'#1a426407';c.fillRect(310,-69,2700,138);
     c.fillStyle='#32557667';c.fillRect(328,-.8,1800,1.75);
     c.fillStyle='#f8ffff';c.fillRect(328,1,1800,1);
     c.fillStyle='#244865';c.fillRect(352,12,49,2);c.fillRect(352,18,26,1.2)
    }
    c.restore();

    c.globalAlpha=.71+.22*seat;
    arc(299,steel,65);arc(326,'#7594ae',1.54);arc(318,'#d5e8f2',2);
    arc(294,'#7394ac',12);arc(294,'#bed5de',2);
    arc(267,'#7893a8',37);arc(267,steel,27);arc(247,'#304f6e',10);
    for(let i=0;i<8;i++){
     const a=i*pi/4;
     arc(282,i%2?'#437499':'#2b5476',17,a+.008,a+pi/4-.008);
     arc(282,sky,3.8,a+.045,a+pi/4-.045);
     arc(252,'#c2dce7',3,a+.09,a+.665);
     arc(306,ink,8,a-.015,a+.015)
    }
    // Recessed moving leaf. Front upper and lower guides stay horizontal
    // until the pin has disengaged, then sink along the return rail.
    c.globalAlpha=1;c.save();c.beginPath();c.arc(0,0,243,0,TAU);c.clip();
    const dx=(open**1.33)*529,dy=138*(1-(1-open)**2.5),P=252;
    c.translate(dx,dy);
    const leaf=(rad)=>{
     c.beginPath();c.moveTo(755,-rad);c.lineTo(0,-rad);c.arc(0,0,rad,-pi/2,pi/2,true);c.lineTo(755,rad);c.closePath()
    };
    leaf(P);c.fillStyle=shade;c.fill();c.strokeStyle=ink;c.lineWidth=13;c.stroke();
    leaf(P-10);c.strokeStyle='#9eb6c1';c.lineWidth=3;c.stroke();
    leaf(P-17);c.strokeStyle='#ffffff';c.lineWidth=4;c.stroke();
    for(const u of [-1,1]){
     c.fillStyle='#446580';c.fillRect(31,u*214,212,3);c.fillStyle='#fafcff';c.fillRect(31,u*214+3,212,2);
     c.fillStyle='#365875';c.fillRect(83,u*193,224,5)
    }
    arc(208,'#afc2cf',1.3,1.1,5.16);
    arc(185,steel,34);arc(169,'#8ba5bc',1.5);arc(152,ink,6);arc(145,sky,2.5);
    arc(153,blue,8,-.7,1.03);
    disk(134,steel);arc(126,'#6c8795',1.4);disk(115,'#22415e');
    disk(108,graded(83,128,['#397aa1','#164467','#0b2e50','#183b55']));
    arc(102,'#83b5cf',1);arc(78,'#80aedb99',1.5);
    for(let i=0;i<12;i++){
     const a=i*TAU/12;
     arc(179,'#456477',5,a-.016,a+.016);arc(123,ink,4,a-.012,a+.012);
     arc(99,sky,2.1,a-.016,a+.016)
    }
    c.save();c.rotate(-.41+turn*1.19);
    arc(158,'#264664',34,-.141,.141);arc(156,steel,22,-.119,.119);
    c.fillStyle=turn>.7?'#36e4ff':'#f1a849';c.fillRect(146,-4,27,8);
    for(let i=0;i<3;i++){
     c.rotate(TAU/3);arc(88,'#6dbcd6',3,-.1,.44);
     arc(88,sky,4,.37,.45)
    }
    c.restore();
    c.restore();
    // The live badge is independent of a one-off Canvas draw and an
    // asynchronously decoded SVG. The frame occludes it like the real leaf.
    if(t<.328)c.restore();
    const sz=(1-fold)*thumb+fold*zoom*(166-38*seat);
    windowPane.style.clipPath='circle('+(243*zoom)+'px at '+x+'px '+y+'px)';
    badge.style.width=badge.style.height=sz+'px';
    badge.style.transform='translate3d('+(x+dx*zoom-sz/2)+'px,'+(y+dy*zoom-sz/2)+'px,0)'
   },
   done(){if(!jobMark.hidden)jobMark.style.removeProperty('opacity');plane.remove();windowPane.remove();delete overlay.dataset.cabin;mark.style.removeProperty('visibility');face.style.removeProperty('transform');overlay.style.removeProperty('opacity')}
  }
 }
 function boardClass(ship){
  const n=[ship?.name,ship?.nameEn,ship?.nameZh,ship?.className].join(' ');
  if(/idris|javelin|伊德里斯|标枪/i.test(n))return 3;
  const len=Number(ship?.lengthM||ship?.length);
  if(len>0&&len<3000)return len>=130?3:len>=70?2:len>=33?1:0;
  return ({XL:3,L:2,M:1})[ship?.padType]??({capital:3,large:2,medium:1})[String(ship?.size).toLowerCase()]??0
 }
 function board(){
  const w=overlay.clientWidth,h=overlay.clientHeight;
  if(!w||!h)return null;
  const area=[32,60,105,215][boardSize];
  const cols=Math.max(3,Math.round(Math.sqrt(area*w/h/1.35))),rows=Math.max(3,Math.round(area/cols));
  const tiles=[],order=Array.from({length:cols*rows},(_,i)=>i);
  // Shared per-flight seed keeps a phone and a side display in the same sequence.
  let seed=boardSeed>>>0;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[j],order[i]]=[order[i],order[j]]}
  const stage=el(overlay,'div','sl-flaps');
  stage.setAttribute('aria-hidden','true');
  stage.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none';
  const skin=getComputedStyle(overlay).background;
  const still=el(stage,'div','sl-plate');
  still.style.cssText='position:absolute;inset:0;display:grid;place-items:center;background:'+skin;
  const copy=face.cloneNode(true);
  still.append(copy);
  for(const child of copy.querySelectorAll('*'))child.style.animation='none';
  const cover=el(stage,'canvas','sl-shading');
  const ratio=Math.min(2,devicePixelRatio||1,2100/Math.max(w,h));
  cover.width=Math.round(w*ratio);cover.height=Math.round(h*ratio);
  cover.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:2';
  const ctx=cover.getContext('2d');
  if(!ctx){stage.remove();return null}
  ctx.scale(ratio,ratio);
  const slotLen=[.48,.425,.375,.328][boardSize];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const l=Math.round(i*w/cols),r=Math.round((i+1)*w/cols);
   const a=Math.round(j*h/rows),b=Math.round((j+1)*h/rows),m=Math.round((a+b)*.5);
   const rank=order[j*cols+i]/order.length;
   tiles.push({l,r,a,b,m,begin:(1-slotLen)*rank,span:slotLen*(.86+.14*rnd()),blade:null})
  }
  function lift(piece){
   const {l,a,r,m}=piece;
   const blade=el(stage,'div','sl-fold');
   blade.style.cssText='position:absolute;overflow:hidden;left:'+l+'px;top:'+a+'px;width:'+(r-l)+'px;height:'+(m-a)+'px;transform-origin:50% 100%;backface-visibility:hidden';
   // Only the currently moving upper leaves need a duplicate of the static art.
   const art=el(blade,'div','sl-fold-art');
   art.style.cssText='position:absolute;display:grid;place-items:center;left:'+(-l)+'px;top:'+(-a)+'px;width:'+w+'px;height:'+h+'px;background:'+skin;
   if(r>=face.offsetLeft-64&&l<=face.offsetLeft+face.offsetWidth+64&&m>=face.offsetTop-100&&a<=face.offsetTop+face.offsetHeight+100)art.append(copy.cloneNode(true));
   stage.insertBefore(blade,cover);return blade
  }
  face.style.visibility='hidden';overlay.style.background='transparent';overlay.dataset.flaps='true';
  stage.dataset.tiles=String(tiles.length);stage.dataset.size=String(boardSize);
  return {
   paint(t){
    if(t>=1){stage.style.visibility='hidden';return}
    ctx.clearRect(0,0,w,h);
    let path='';
    for(const tile of tiles){
     const {a,b,l,r,m,begin,span}=tile;
     const u=clamp01((t-begin)/span);
     const first=u*2,last=clamp01(first-1);
     // Top half folds down, then the new lower half settles into the open slot.
     const top=u===0?a:m+Math.round((b-m)*Math.sin(last*Math.PI*.5));
     if(top<b)path+='M'+l+' '+top+'H'+r+'V'+b+'H'+l+'Z';
     if(u>0&&u<.5){
      tile.blade??=lift(tile);
      const angle=first*first*(1.7-.7*first);
      tile.blade.style.transform='perspective('+Math.round((r-l)*4)+'px) rotateX('+(-90*angle)+'deg)';
      const dh=(m-a)*Math.cos(angle*Math.PI/2);
      ctx.fillStyle='rgba(2,10,19,'+(.36*angle)+')';ctx.fillRect(l,m-dh,r-l,dh);
      ctx.fillStyle='rgba(184,222,253,'+(.44*first)+')';ctx.fillRect(l,m-dh,r-l,1);
     }else if(tile.blade){tile.blade.remove();tile.blade=null}
     if(u>.5&&u<1){
      ctx.fillStyle='rgba(3,13,26,'+(.55*(1-last))+')';
      ctx.fillRect(l,m,r-l,top-m);
      ctx.fillStyle='rgba(155,203,236,'+(.7*(1-last))+')';
      ctx.fillRect(l,top-.9,r-l,.95)
     }
     if(u>0&&u<1){
      ctx.strokeStyle='rgba(0,4,12,'+(.68*Math.sin(u*Math.PI))+')';ctx.lineWidth=1;
      ctx.strokeRect(l+.5,a+.5,r-l-1,b-a-1);
      ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(l,m-1,r-l,1.5)
     }
    }
    still.style.clipPath=path?'path("'+path+'")':'inset(100%)'
   },
   done(){stage.remove();face.style.removeProperty('visibility');overlay.style.removeProperty('background');delete overlay.dataset.flaps}
  }
 }
 // Foldable receivers can swap their visible viewport halfway through
 // the carry. Re-project from the live source and destination at the same
 // progress. Do not restart the boot, its voice, or any status operation.
 function responsiveRelease(make){
  let child=make();
  if(!child||typeof addEventListener!=='function')return child;
  const spread=()=>getComputedStyle(overlay).getPropertyValue('--sl-spread').trim()==='1';
  let folded=spread(),width=innerWidth,height=innerHeight,step=0,closed=false;
  function resize(){
   if(closed||width===innerWidth&&height===innerHeight)return;
   const was=folded;
   folded=spread();width=innerWidth;height=innerHeight;
   if(!was&&!folded)return;
   child?.done();child=null;
   if(step>=.95){overlay.style.opacity='0';return}
   overlay.style.removeProperty('opacity');
   presence?.fit?.();
   child=make();
   if(child)child.paint(step);
   else overlay.style.opacity='0'
  }
  function remove(){removeEventListener('resize',resize)}
  addEventListener('resize',resize,{passive:true});
  return {
   paint(t){step=t;child?.paint(t);if(t>=1)remove()},
   done(){closed=true;remove();child?.done();child=null}
  }
 }
 function reveal(){
  revealFrame=0;
  if(!until||overlay.hidden||overlay.dataset.mx==='true')return;
  const k=overlay.dataset.maker;
  const facets=overlay.dataset.gatac==='railen';
  const span=spanMs;
  const t=clamp01((performance.now()-(until-tailMs))/span);
  if(t>0&&kind&&!transfer){
   transfer=kind==='passage'?passage():responsiveRelease(kind==='board'?board:routeToHeader);
   if(!transfer)kind=''
  }
  if(t>0&&!startedRows){
   startedRows=true;
   Cockpit.motion?.enter(k,Math.max(1,until-performance.now()-32))
  }
  if(transfer)transfer.paint(t);
  else if(t>0&&facets)railen(t);
  else if(t>0&&k==='drak')drake(t);
  else if(t>0&&['argo','cnou','grin','tmbl'].includes(k))sweep(t,k==='cnou'||k==='tmbl');
  else if(t>0){
   const p=t*t*(3-2*t),bloom=['orig','banu','mrai','gama'].includes(k);
   const dual=['aegs','anvl','misc','crus','xnaa','krig'].includes(k);
   const b=k==='orig'?39:bloom?25:dual?12:21;
   const edge=p*(100+b);
   const axis=bloom?'radial-gradient(ellipse farthest-corner at 50% 50%,':'linear-gradient('+(scans[k]??108)+'deg,';
   const r=p*(50+b),feather=Math.min(b,r);
   const mask=dual?axis+'#000 '+(50-r)+'%, transparent '+(50-r+feather)+'%, transparent '+(50+r-feather)+'%, #000 '+(50+r)+'%)':
    axis+'transparent '+(edge-b)+'%, #000 '+edge+'%)';
   overlay.style.setProperty('-webkit-mask-image',mask);
   overlay.style.setProperty('mask-image',mask);
   // A very light edge belongs to the departing layer only.
   const a=dual?50-r+feather*.32:edge-b*.29;
   const glint='transparent '+(a-2.8)+'%, var(--accent) '+a+'%, transparent '+(a+2.8)+'%';
   overlay.style.setProperty('--wake-band',axis+glint+(dual&&a<=47?', transparent '+(97.2-a)+'%, var(--accent) '+(100-a)+'%, transparent '+(102.8-a)+'%':'')+')');
   overlay.style.setProperty('--wake-strength',String(.145*Math.sin(t*Math.PI)));
  }
  if(t<1)revealFrame=requestAnimationFrame(reveal);
  else overlay.style.pointerEvents='none'
 }
 const stop=()=>{
  if(!until&&overlay.hidden&&!revealFrame)return;
  if(revealFrame)cancelAnimationFrame(revealFrame);
  revealFrame=0;
  presence?.stop();afterImage?.remove();afterImage=null;
  delete name.dataset.signal;delete brand.dataset.signal;
  strip?.remove();strip=null;irisMask?.remove();irisMask=null;face.style.removeProperty('filter');
  for(const field of tears)field.remove();tears=[];
  transfer?.done();transfer=null;kind='';startedRows=false;
  if(until)shutter?.stop();
  overlay.hidden=true;until=0;clearGlass();overlay.style.removeProperty('pointer-events');overlay.style.removeProperty('clip-path');overlay.style.removeProperty('opacity');
  for(const key of ['-webkit-mask-image','mask-image','--wake-band','--wake-strength'])overlay.style.removeProperty(key)
 };
 function finishRead(){
  if(!until||overlay.hidden||fastForwarded)return;
  fastForwarded=true;
  const now=performance.now(),mx=overlay.dataset.mx==='true',at=mx?sequence*.691:sequence-tailMs-55;
  if(sequence-(until-now)>=at)return;
  for(const a of overlay.getAnimations?.({subtree:true})||[]){
   if(a.playState==='finished'||a.playState==='idle')continue;
   const span=a.effect?.getComputedTiming?.().endTime;
   a.currentTime=Math.max(a.currentTime||0,Math.min(at,Number.isFinite(span)?span:at));
  }
  if(mx)shutter?.seek(now,at);
  until=now+sequence-at;
 }
 overlay.addEventListener?.('pointerdown',e=>{if(!overlay.hidden){e.stopPropagation();overlay.setPointerCapture?.(e.pointerId)}});
 overlay.addEventListener?.('click',e=>{if(!overlay.hidden){e.preventDefault();e.stopPropagation();finishRead()}});
 document.addEventListener?.('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden){e.stopPropagation();e.preventDefault();finishRead()}});
 function launch(ship,now,ms=BootTiming.duration(ship),timeToken=0,job=''){
  const pref=window.StarDisplay?.boot;if(pref===0){stop();return}if(pref>0)ms=pref*1000;
  const k=Cockpit.code(ship),logo=Cockpit.logo(k);
  if(until)stop();
  overlay.dataset.maker=k;
  jobMark.hidden=!job||job==='pilot';jobMark.innerHTML=jobMark.hidden?'':CrewStation.badge(job,!!window.StarDisplay?.en);
  const greetingText=typeof CrewStation!=='undefined'?CrewStation.welcome(window.latitudePrefs?.greeting,job,!!window.StarDisplay?.en,timeToken):'';
  greeting.hidden=!greetingText;greeting.textContent=greetingText;
  greeting.dataset.length=greetingText.length>25?'long':'short';
  greeting.style.setProperty('--sl-read',Math.max(1400,Math.round(ms*.53))+'ms');
  const calm=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches;
  const tube=!calm&&Cockpit.industrial?.(k);
  overlay.dataset.tube=tube?'on':'off';
  // These makers retain their original release on every job. Resolve the
  // preference once per boarding so a live settings edit cannot swap mid-glide.
  const classic=k==='rsi'||k==='aegs'||k==='mrai'||k==='drak'||(k==='orig'&&window.latitudePrefs?.originBoot!=='carry');
  overlay.dataset.release=classic?'classic':'standard';
  overlay.dataset.crusGunner=String(k==='crus'&&job==='gunner');
  // A Crusader gunner takes the same moving bulkhead passage as the pilot.
  const station=!classic&&overlay.dataset.crusGunner!=='true'&&!jobMark.hidden&&!!logo;
  kind=calm?'':station?'carry':k==='aegs'?'board':k==='crus'?'passage':['rsi','orig'].includes(k)?'carry':'';
  overlay.dataset.wake=calm?'still':kind||'panels';
  const mx=!station&&k==='mrai'&&/guardian[\s_-]*mx|守护者\s*MX/i.test([ship.name,ship.nameEn,ship.className].join(' '));
  overlay.dataset.mx=String(mx);
  if(mx&&!flare){flare=el(mark,'img','mx-flare');flare.alt='';if(logo)flare.src=logo}
  overlay.dataset.gatac=k==='gama'?(/railen/i.test(ship.nameEn||ship.name)?'railen':'syulen'):'';
  boardSize=boardClass(ship);
  boardSeed=Number(timeToken)||Math.floor(Math.random()*4294967296);
  spanMs=kind==='passage'?Math.min(1640,ms*.428):Math.min(ms*.23,kind==='board'?[368,485,630,935][boardSize]:kind==='carry'?(k==='orig'?784:713):overlay.dataset.gatac==='railen'?1050:k==='drak'?502:({crus:627,anvl:548,misc:562,argo:629,cnou:662,krig:575,banu:695,xnaa:637,espr:538,grey:483,vncl:536,tmbl:533,grin:474}[k]||434));
  if(kind==='carry'&&station)spanMs=Math.min(ms*.31,k==='orig'?1030:930);
  // The advertised duration is the entire boot, including the final reveal.
  if(tube&&k!=='drak')spanMs=Math.min(ms*.277,k==='cnou'?948:894);
  tailMs=kind==='carry'?Math.min(ms*.47,k==='orig'?1950:1810):k==='gama'?Math.min(ms*.46,1740):kind==='passage'?Math.min(ms*.498,2110):!calm&&!mx&&k!=='drak'?Math.min(ms*.44,1480):spanMs;
  overlay.dataset.read=String(Math.round(ms-tailMs-95));
  overlay.dataset.tail=String(Math.round(tailMs));
  if(!mx){
   // Inline timing wins over manufacturer-specific shorthand. The last
   // segment finishes before the first fragment or the first data row moves.
   rails.style.animationDuration=Math.max(1,(ms-tailMs-95)/.84)+'ms';
   rails.style.animationDelay='0ms'
  }else{rails.style.removeProperty('animation-duration');rails.style.removeProperty('animation-delay')}
  if(k==='gama'){
   const hex=overlay.dataset.gatac==='railen'?'M150 12H250L307 80L250 148H150L93 80Z':'M178 17Q200 4 222 17L292 132Q291 147 272 147H128Q109 147 108 132Z';
   axis.innerHTML='<svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid meet" fill="none" stroke="var(--accent)"><path d="'+hex+'" stroke-width=".7" class="xian-halo"/><path d="M0 79H68L98 40H132 M0 85H65L96 126H127 M400 79H332L302 40H268 M400 85H335L304 126H273" class="xian-links"/><path d="M0 82H64M336 82H400" stroke="var(--tip)" stroke-width="2.1"/></svg>';
  }else axis.textContent='';
  icon.hidden=!logo;fallback.hidden=!!logo;
  if(logo)icon.src=logo;else{icon.removeAttribute('src');fallback.innerHTML=Cockpit.unmarked}
  const englishLabels=!!window.StarDisplay?.en;
  name.textContent=Cockpit.shipName(ship,englishLabels);footer.textContent=['orig','mrai'].includes(k)?name.textContent:englishLabels?'TELEMETRY LINK':'仪表联机  /  TELEMETRY LINK';
  const maker=Cockpit.brands[k];
  const makerEn=ship.manufacturer&&ship.manufacturer!==maker?.[1]?ship.manufacturer:maker?.[2];
  brand.textContent=[!englishLabels&&maker?.[1],makerEn].filter(Boolean).join('   /   ');
  if(tube){
   name.dataset.signal=name.textContent;
   brand.dataset.signal=brand.textContent;
   if(logo){
    afterImage=icon.cloneNode(false);afterImage.classList.add('sl-phosphor');
    afterImage.setAttribute('aria-hidden','true');mark.append(afterImage)
   }
  }
  overlay.style.setProperty('--speed',ms+'ms');
  overlay.removeAttribute?.('title');
  if(!overlay.hidden){overlay.hidden=true;void overlay.offsetWidth}overlay.hidden=false;
  if(mx){shutter??=MiraiBoot.make(overlay);if(shutter)shutter.start(now,ms);else overlay.dataset.mx='false'}
  sequence=ms;fastForwarded=false;handedOff=false;until=now+ms;overlay.dataset.duration=String(ms);
  if(kind==='passage'){
   transfer=passage();
   if(transfer){
    transfer.paint(0);
    // The badge is a DOM layer, so it can finish loading at any point.
   }
   else kind=''
  }
  presence?.begin(k,ms-tailMs-95);
 }
 function update(m,stale,steady,now){
  if(!m||stale){stop();candidate='';return}
  const ship=m.flags?.hasVehicle?m.ship:null;
  if(!ship?.name){current=candidate='';stop();return}
  if(typeof GroundRoster!=='undefined'&&GroundRoster.lookup(ship,m.context?.kind)){
   if(current||candidate||!overlay.hidden)stop()
   current=candidate='';return
  }
  const job=typeof CrewStation==='undefined'?'':CrewStation.role(m);
  const maker=Cockpit.code(ship);
  // A role-only turret packet is not a new manufacturer's boot sequence.
  // Show its live controls immediately and wait for a verified manufacturer.
  if(job==='gunner'&&maker==='default'){candidate='';stop();return}
  const key=[maker,ship.className||ship.name,job==='pilot'?'':job].join('/');
  if(key!==candidate){candidate=key;candidateAt=now}
  const blocked=window.StarDisplay?.boot===0||steady||FlightStatus.threat(m)||Number.isFinite(m.defense?.hull)&&m.defense.hull<15||m.quantum?.state==='TRAVELING';
  // A known ship and seat have already passed the display's routing gate.
  // Waiting again here exposed the live panel for a few frames at startup.
  if(key!==current&&((maker!=='default'&&!!job)||now-candidateAt>=180)){
   const changedJob=current&&current.slice(0,current.lastIndexOf('/'))===key.slice(0,key.lastIndexOf('/'))&&!!job;
   current=key;
   if(!blocked&&(changedJob||!m.bootAt||!m.timestamp||m.timestamp-m.bootAt<=1900))launch(ship,now,m.bootMs||BootTiming.duration(ship,m.bootRandom),m.bootAt,job)
  }
  // Let the data settle as the existing last frames open. A user skip keeps
  // this endpoint; cancellation, a different ship or a warning must never cue it.
  if(blocked||now>=until){stop();return}
  const mx=overlay.dataset.mx==='true';
  const lead=mx?sequence*.275:tailMs+130;
  if(kind==='passage'&&!handedOff)transfer?.paint(0);
  if(!handedOff&&until-now<=lead){
   handedOff=true;
   if(mx){if(current===key)Cockpit.motion?.enter(overlay.dataset.maker,Math.max(1,until-now-32))}
   else if(overlay.dataset.wake!=='still')reveal()
  }
 }
 // Progressive preparation on web receivers. The last 600 ms of reading
 // time are kept free for the real seat header, even on a short custom intro.
 return {update,launch,stop,get covered(){
  return !overlay.hidden&&!handedOff&&!fastForwarded&&until-performance.now()>Math.max(tailMs+600,sequence*.275+600)
 },get presenting(){return (typeof GroundCabin!=='undefined'&&GroundCabin.presenting)||!!(candidate&&candidate!==current)||!overlay.hidden}};
})();
