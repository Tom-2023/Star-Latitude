// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Shared by deck plans, walking maps and mission maps. Work in CSS px throughout.
// No global input hooks or pointer constraints. A drag never doubles as a tap.
(()=>{
 const cap=(n,a,b)=>Math.max(a,Math.min(b,n)),rad=deg=>deg*Math.PI/180;
 const coords=(x,y,r)=>[x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];
 function gesture(el,api){
  el.__slDispose?.();
  const scope=new AbortController(),ps=new Map();
  const listen=(type,fn,extra={})=>el.addEventListener(type,fn,{...extra,signal:scope.signal});
  const pair=()=>{const [[x,y],[u,v]]=[...ps.values()];return [(x+u)/2,(y+v)/2,Math.max(5,Math.hypot(x-u,y-v)),Math.atan2(v-y,u-x)]};
  let suppress=false,hold=false,label=null,total=0;
  const center=(x,y)=>{const r=el.getBoundingClientRect();return [x-r.left-r.width/2,y-r.top-r.height/2]};
  el.style.touchAction='none';el.style.userSelect='none';
  listen('pointerdown',e=>{
   if(e.button!==0||ps.size>=2||e.target.closest('button,a,input,select,[data-static]'))return;
   if(!ps.size){suppress=false;hold=false;total=0;label=api.hit?.(e.target)||null}
   ps.set(e.pointerId,[e.clientX,e.clientY]);
   if(ps.size>1){label=null;hold=suppress=true;for(const key of ps.keys())try{el.setPointerCapture(key)}catch{}}
  });
  listen('pointermove',e=>{
   const last=ps.get(e.pointerId);if(!last)return;
   const dx=e.clientX-last[0],dy=e.clientY-last[1];
   if(!hold&&Math.hypot(dx,dy)<5)return;
   if(!hold)try{el.setPointerCapture(e.pointerId)}catch{}
   hold=suppress=true;
   const was=ps.size>1?pair():null;
   ps.set(e.pointerId,[e.clientX,e.clientY]);
   if(e.cancelable)e.preventDefault();
   if(was){
    const p=pair(),delta=p[3]-was[3];
    total+=Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI;
    const turn=Math.abs(total)>=53?Math.sign(total)*90:0;
    if(turn)total-=turn;
    api.change(p[0]-was[0],p[1]-was[1],p[2]/was[2],turn,...center(was[0],was[1]))
   }else if(label)api.drag(label,dx,dy);
   else api.change(dx,dy,1,0,0,0);
  },{passive:false});
  const end=e=>{if(!ps.delete(e.pointerId))return;if(!ps.size){label=null;hold=false}};
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(event,end);
  listen('pointerleave',e=>{if(!el.hasPointerCapture(e.pointerId))end(e)});
  listen('click',e=>{if(!suppress||e.detail===0||e.target.closest('button'))return;e.preventDefault();e.stopImmediatePropagation();suppress=false},{capture:true});
  listen('wheel',e=>{
   if(e.target.closest('select,input,button'))return;
   e.preventDefault();api.change(0,0,Math.exp(-cap(e.deltaY,-140,140)*.002),0,...center(e.clientX,e.clientY))
  },{passive:false});
  el.__slDispose=()=>{scope.abort();ps.clear()};
 }
 function reset(o){
  Object.assign(o,{offset:[0,0],turn:0,zoom:1,labels:{}})
 }
 function change(o,dx,dy,scale,turn,x=0,y=0){
  const next=cap(o.zoom*scale,.5,8),k=next/o.zoom;
  const [ax,ay]=coords(x-o.offset[0],y-o.offset[1],rad(turn));
  o.offset=[x-k*ax+dx,y-k*ay+dy];o.zoom=next;o.turn=((o.turn||0)+turn+360)%360;
 }
 // Place labels in viewport pixels. A user offset always wins. When there is no
 // room for a caption its marker remains visible and can be selected or enlarged.
 function flow(box,items,baseBox,obstacles,state){
  const w=baseBox.width,h=baseBox.height,z=state.zoom,ang=rad(state.turn),cx=w*.5,cy=h*.5;
  const busy=obstacles.slice(),occupied=[],seen=new Map();
  const spaced=(x,y,width,height,pad=3)=>[x-width/2-pad,y-height/2-pad,x+width/2+pad,y+height/2+pad];
  const intersects=(a,b)=>a[0]<b[2]&&a[1]<b[3]&&a[2]>b[0]&&a[3]>b[1];
  const list=[];
  for(const it of items){
   const [dx,dy]=coords((it.baseX-cx)*z,(it.baseY-cy)*z,ang);
   const x=cx+dx+state.offset[0],y=cy+dy+state.offset[1];
   it.auto=null;
   if(it.static){
    busy.push(spaced(x,y,it.lw,it.lh));continue;
   }
   if(state.labels[it.id]){
    const [u,v]=state.labels[it.id];busy.push(spaced(x+u,y+v,it.lw,it.lh));it.auto=[u,v];continue;
   }
   if((x<1||x>w-1||y<1||y>h-1)&&it.rank<350)continue;
   if(it.rank<0||it.rank<36&&z<1.55&&items.length>9)continue;
   if(it.rank<51&&z<1.12&&items.length>17)continue;
   list.push({it,x,y});
   if(it.rank>74)occupied.push({id:it.id,b:spaced(x,y,12,12)})
  }
  const small=Math.min(w,h)<340;
  const budget=cap(Math.floor(w*h/(small?12500:23000)),7,35);
  let placed=0;
  list.sort((a,b)=>b.it.rank-a.it.rank);
  for(const {x,y,it} of list){
   const {lw,lh,rank,role}=it;
   if(placed>=budget&&rank<150)break;
   const old=seen.get(role)||[];
   if(old.some(a=>Math.hypot(a[0]-x,a[1]-y)<Math.max(rank>=75?86:135,lw))&&rank<325)continue;
   const signY=y>cy?1:-1,signX=x>cx?1:-1;
   const v=lh*.5+(small?10:15),u=lw*.5+14;
   const within=it.inside&&z*it.width>=lw+5&&z*it.height>=lh+3;
   const options=within?[[0,0]]:[];
   for(const dist of [1,1.85,2.8,3.7]){
    if(dist>2&&rank<69||dist>3&&rank<83)break;
    const t=v*dist*signY,b=u*dist*signX;
    options.push([0,t],[u*.73*signX,t],[-u*.73*signX,t],[b,0],[-b,0],[0,-t],[b*.86,-t],[-b*.86,-t]);
   }
   let best=null;
   for(const [u1,v1] of options){
    const u2=cap(x+u1,lw*.5+5,w-lw*.5-5)-x,v2=cap(y+v1,lh*.5+6,h-lh*.5-6)-y;
    if((u1||v1)&&Math.abs(v2)<v-3&&Math.abs(u2)<u-4)continue;
    const b=spaced(x+u2,y+v2,lw,lh,small?2:3.8);
    if(busy.some(a=>intersects(b,a))||occupied.some(e=>e.id!==it.id&&intersects(b,e.b)))continue;
    best=[u2,v2];busy.push(b);break
   }
   if(best){it.auto=best;old.push([x,y]);seen.set(role,old);placed++}
  }
  for(const it of items){
   if(it.static)continue;
   const h=it.auto?'':'none';
   if(it.block.parentNode.style.display!==h)it.block.parentNode.style.display=h;
  }
 }
 function svgMap(box,o,extra={}){
  const svg=box.querySelector('svg');if(!svg)return;
  o.labels??={};o.turn??=0;
  const ns='http://www.w3.org/2000/svg';
  const labels=[],seen=new Set();
  let boxRect,obstacles,clearways=[];
  // Reserve primary passage lines and transfer symbols only on diagrams
  // which declare them. Read the CTM on resize, never during a pointer drag.
  const net=svg.querySelector('[data-clearway]');
  const reserve=()=>{
   const transform=net?.getScreenCTM?.()
   if(!transform)return []
   const values=net.dataset.clearway.split(',').map(Number)
   const point=(x,y)=>[x*transform.a+y*transform.c+transform.e-boxRect.left,x*transform.b+y*transform.d+transform.f-boxRect.top]
   const scale=Math.hypot(transform.a,transform.b)
   const list=[]
   for(let i=0;i+4<values.length;i+=5)list.push([...point(values[i],values[i+1]),...point(values[i+2],values[i+3]),scale*values[i+4]])
   return list
  }
  const freeSpace=(width,height,turn,z)=>{
   if(!clearways.length)return obstacles
   const cx=width*.5,cy=height*.5,a=rad(turn),ox=cx+o.offset[0],oy=cy+o.offset[1]
   const placePt=(x,y)=>coords((x-cx)*z,(y-cy)*z,a)
   const blocked=obstacles.slice()
   for(const [x,y,X,Y,r] of clearways){
    const [ax,ay]=placePt(x,y),[bx,by]=placePt(X,Y),k=r*z
    blocked.push([ox+Math.min(ax,bx)-k,oy+Math.min(ay,by)-k,ox+Math.max(ax,bx)+k,oy+Math.max(ay,by)+k])
   }
   return blocked
  };
  svg.style.transform='none';svg.style.transformOrigin='50% 50%';
  // Keep both lines of a transit stop together when the view is enlarged or rotated.
  for(const stop of svg.querySelectorAll('[data-stop]')){
   const lines=Array.from(stop.children).filter(t=>t.localName==='text');
   if(lines.length!==2||lines.some(t=>t.hasAttribute('transform')))continue;
   const pair=document.createElementNS(ns,'g');pair.setAttribute('data-label-block','');
   lines[0].before(pair);pair.append(...lines);
  }
  for(const word of [...svg.querySelectorAll('text')]){
   const block=word.closest('.ds-label,[data-label-block]')||word;
   if(seen.has(block)||block.closest('[data-static],defs'))continue;
   seen.add(block);
   const group=document.createElementNS(ns,'g'),line=document.createElementNS(ns,'line');
   const id=String(labels.length);
   group.setAttribute('data-float-label',id);group.style.pointerEvents='all';group.style.cursor='move';
   const key=block.getAttribute('data-deck-label');
   if(key)group.setAttribute('data-sl','room:'+key);
   for(const el of [block,...block.querySelectorAll('text')])el.style.pointerEvents='visiblePainted';
   block.before(line,group);
   const T=block.getAttribute('transform');
   if(T){group.setAttribute('transform',T);line.setAttribute('transform',T);block.removeAttribute('transform')}
   group.append(block);
   line.setAttribute('stroke','#89d8e8');line.setAttribute('stroke-opacity','.65');
   line.setAttribute('vector-effect','non-scaling-stroke');line.setAttribute('stroke-width','1.15');
   line.setAttribute('stroke-dasharray','3 2');line.setAttribute('pointer-events','none');
   const meta=block.dataset;
   labels.push({block,group,line,id,static:!meta.rank,rank:Number(meta.rank),role:meta.role});
  }
  // The HUD reflows when the status row, device insets, fonts or map size change.
  // Measure the parent frame, never a label with the inverse zoom still applied.
  const measure=()=>{
   svg.style.transform='none';
   boxRect=box.getBoundingClientRect();
   obstacles=extra.flow?[...box.parentElement.querySelectorAll('.ds-tools,.ds-key,.ds-corner,.dg-pin-key')].filter(n=>n.offsetWidth).map(n=>{
    const b=n.getBoundingClientRect();return [b.left-boxRect.left-3,b.top-boxRect.top-3,b.right-boxRect.left+3,b.bottom-boxRect.top+3]
   }):[];
   if(net&&extra.flow)clearways=reserve()
   if(extra.flow)for(const it of labels)it.group.style.display='';
   for(const it of labels){
    const {block,group}=it,coach=group.getScreenCTM?.();
    if(!coach)continue;
    const base=new DOMMatrix([coach.a,coach.b,coach.c,coach.d,0,0]);
    const inv=base.inverse();if(!Number.isFinite(inv.a))continue;
    const bounds=block.getBBox(),meta=block.dataset;
    const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2,px=Math.hypot(coach.a,coach.b);
    Object.assign(it,{base,inv,x,y,width:Number(meta.zoneWidth)*px,height:Number(meta.zoneHeight)*px,
     inside:meta.inside==='1',baseX:x*coach.a+y*coach.c+coach.e-boxRect.left,baseY:x*coach.b+y*coach.d+coach.f-boxRect.top,
     lw:Math.abs(bounds.width*coach.a)+Math.abs(bounds.height*coach.c),
     lh:Math.abs(bounds.width*coach.b)+Math.abs(bounds.height*coach.d)});
   }
   for(const {line,x,y,base} of labels)if(base){
    line.setAttribute('x1',x);line.setAttribute('y1',y)
   }
  };
  const place=()=>{
   const z=o.zoom,a=o.turn,odd=(a%180)!==0;
   const width=box.clientWidth,height=box.clientHeight;
   const lx=width*.39+(odd?height:width)*z*.5,ly=height*.39+(odd?width:height)*z*.5;
   o.offset=[cap(o.offset[0],-lx,lx),cap(o.offset[1],-ly,ly)];
   svg.style.transform='translate('+o.offset[0]+'px,'+o.offset[1]+'px) rotate('+a+'deg) scale('+z+')';
   const invZoom=new DOMMatrix().rotate(-a).scale(1/z);
   if(extra.flow)flow(box,labels,boxRect,freeSpace(boxRect.width,boxRect.height,a,z),o);
   for(const {block,base,inv,id,x,y,line,auto,static:locked} of labels){
    if(!base||extra.flow&&!locked&&!auto){line.style.display='none';continue}
    const [u,v]=auto||o.labels[id]||[0,0];
    const counter=inv.multiply(invZoom);
    const vec=counter.transformPoint({x:u,y:v}),xo=x+vec.x,yo=y+vec.y;
    const at=new DOMMatrix().translate(xo,yo).multiply(counter).multiply(base).translate(-x,-y);
    block.setAttribute('transform','matrix('+[at.a,at.b,at.c,at.d,at.e,at.f].join(' ')+')');
    line.setAttribute('x2',xo);line.setAttribute('y2',yo);
    line.style.display=Math.hypot(u,v)>12?'':'none';
   }
   extra.onChange?.(o)
  };
  gesture(box,{
   hit:n=>n.closest('[data-float-label]')?.dataset.floatLabel,
   drag:(id,dx,dy)=>{const a=o.labels[id]||labels[+id]?.auto||[0,0];o.labels[id]=[a[0]+dx,a[1]+dy];place()},
   change:(...v)=>{change(o,...v);place()}
  });
  box.slZoom=cmd=>{
   if(cmd==='reset')reset(o);
   if(cmd==='north')change(o,0,0,1,-o.turn);
   else change(o,0,0,cmd==='in'?1.25:cmd==='out'?.8:1,cmd==='cw'?90:cmd==='ccw'?-90:0);
   place();
  };
  const resize=()=>{
   if(!box.contains(svg)||!box.isConnected)return;
   measure();place();
  };
  const watch=new ResizeObserver(resize),dispose=box.__slDispose;
  box.__slDispose=()=>{watch.disconnect();dispose()};
  // DeckSurface already rebuilds this map on any box-size change. Inside
  // that observer only watch the deeper SVG to avoid a same-depth resize loop.
  if(!extra.parentObserved)watch.observe(box);
  watch.observe(svg);
  if(document.fonts?.status==='loading')document.fonts.ready.then(()=>{if(box.contains(svg))resize()});
  // Fresh diagrams mounted during a transition already have a first
  // ResizeObserver delivery before paint. Avoid a duplicate layout read.
  if(!extra.observeFirst)resize();
 }
 function expand(host,open){
  if(!host)return;
  host.toggleAttribute('data-map-full',open);
  const en=!!window.StarDisplay?.en||document.documentElement.lang==='en';
  for(const n of host.querySelectorAll('[data-expand]')){
   n.setAttribute('aria-expanded',String(open));n.textContent=open?(en?'Back':'返回'):'⛶';
   n.title=open?(en?'Close large map':'收起地图'):(en?'Full map':'全屏地图');
   n.setAttribute('aria-label',n.title)
  }
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const el=document.querySelector('.sl-field[open][data-map-full],.sl-atlas[data-map-full]:not([hidden])')||
   document.querySelector('.ground-nav[data-map-full]:not([hidden])');
  if(el){e.preventDefault();e.stopImmediatePropagation();expand(el,false)}
 },true);
 window.SLMapLens={gesture,svgMap,change,reset,coords,rad,expand};
})();
