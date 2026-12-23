// Star Latitude · local aerodrome plates. Original vertical profiles and perspective
// layers. The subject images are directional illustrations, NOT landing charts.
'use strict';
const PortScenes=(()=>{
 const sites={
  Orison:['orison','奥古斯特·邓洛太空港','August Dunlow Spaceport','CRUSADER','sky','#dbab9e',.32,.5],
  Area18:['area18','莱克纪念太空港','Riker Memorial Spaceport','ARCCORP','city','#d4867b',.445,.52],
  Lorville:['teasa','泰莎太空港','Teasa Spaceport','HURSTON','industrial','#ffc477'],
  'New Babbage':['nbis','新巴贝奇星际太空港','New Babbage Interstellar Spaceport','MICROTECH','snow','#9ce5ff'],
  Levski:['levski','列夫斯基','Levski','DELAMAR','rock','#83c9e9'],
  Checkmate:['checkmate','死局空间站','Checkmate','PYRO','station','#ff7532']
 };
 function site(name){
  if(Object.hasOwn(sites,name))return sites[name];
  if(typeof SiteGuide5==='undefined'||!name||!/(?: OLP$|^Onyx Facility )/i.test(name))return null;
  const q=SiteGuide5.find('stanton',name);
  if(!q||q.status==='external')return null;
  if(q.type==='Orbital Laser Platform')return ['olp',q.zh,q.name,q.body,'platform','#d6daab'];
  if(q.type==='Onyx Facility')return ['onyx',q.zh,q.name,q.body,'rock','#99d6ed'];
  return null
 }
 const tau=Math.PI*2,cl=v=>Math.max(0,Math.min(1,v)),smooth=v=>cl(v)**2*(3-2*cl(v));
 const rnd=n=>{let x=Math.sin(21.987*n+7.578)*1784.49;return x-Math.floor(x)};
 // Build distant landmarks on their own planes. No photo background is ever installed.
 function backdrop(theme,ink,dim,tint,depth,mono){
  const c=document.createElement('canvas');c.width=1632;c.height=720;
  const g=c.getContext('2d');g.scale(1.5,1.5);
  const poly=(arr,col,fill,sw=.7)=>{
   g.beginPath();for(const a of arr)g.lineTo(...a);if(fill){g.fillStyle=fill;g.fill()}
   if(col){g.strokeStyle=col;g.lineWidth=sw;g.stroke()}
  };
  function tower(x,y,w,h,n,antenna=false){
   const x1=x+w*.48,x2=x+w*.88,y1=y-h,p=w*.13;
   const col=depth===1?dim:'#0a1a27',st=mono?ink:'#8099a7';
   poly([[x,y],[x,y1],[x1,y1+p],[x1,y+p]],st,col);
   poly([[x1,y+p],[x1,y1+p],[x2,y1],[x2,y]],st,'#0b202c');
   poly([[x,y1],[x+w*.41,y1-p],[x2,y1],[x1,y1+p],[x,y1]],ink,st);
   const ledge=(dy,s)=>poly([[x+w*.06,y1+dy],[x1,y1+dy+p],[x2,y1+dy]],s,null,.75);
   if(antenna){
    poly([[x1-3,y1],[x1-3,y1-h*.13],[x1+2,y1-h*.16],[x1+2,y1]],st,col);
    poly([[x1,y1],[x1,y1-h*.28]],ink,null,1.25);
    ledge(p+1,tint);ledge(p+4,tint)
   }
   for(let j=0;j<Math.floor(h/7);j++)if(rnd(j*n+depth)>.75)ledge(7*j+2,j%4===0?tint:st)
  }
  if(theme==='sky'){
   // Cloudview's garden towers sit on suspended platforms with tapered pylons.
   for(let j=0;j<5;j++){
    const x=j*252+(depth===1?5:88),y=120+62*depth+rnd(j+depth)*64;
    const f=(j===0?1.27:.58+rnd(j+7)*.38)*(.6+depth*.2);
    g.save();g.translate(x,y);g.scale(f,f);
    const deck='#102c39';
    poly([[-285,18],[-35,-1],[165,-50]],ink,null,2.4);
    poly([[0,2],[75,8],[195,29]],ink);
    poly([[-16,3],[9,106],[26,-2]],dim,deck);
    poly([[-102,3],[-29,-21],[49,-19],[86,-4],[33,11],[-70,15],[-102,3]],ink,deck);
    poly([[-70,15],[-70,20],[31,17],[86,3],[86,-4],[33,11],[-70,15]],ink,dim);
    for(const [i,k] of [[0,84],[1,118],[2,46],[3,62]])tower(-44+i*23,-6-i*3,16,k,j+i+22,i===1);
    poly([[-88,1],[-34,-8],[39,-7]],tint,null,2);
    g.restore()
   }
  }else if(theme==='city'||theme==='industrial'||theme==='snow'){
   for(let k=0;k<4;k++)for(let i=0;i<53;i++){
    const a=i*497+k+depth*40;
    const x=i*22-30+rnd(a)*25,y=206+depth*33+k*48+rnd(a+2)*40;
    const h=(55+10*k+rnd(a+4)**3*126)*(theme==='snow'?.59:1);
    tower(x,y,10+46*rnd(a+5),h,a,h>129)
   }
   if(theme==='industrial'&&depth===1){
    poly([[0,310],[270,243],[515,63],[728,85],[830,211],[1100,332]],ink,'#101e26');
    poly([[515,63],[460,220],[270,243],[515,63],[728,85],[616,239],[460,220]],tint,dim);
    poly([[526,71],[484,214],[286,235],[509,81]],ink)
   }
  }else{
   for(let j=0;j<6;j++){
    const p=[[0,480]];for(let i=0;i<80;i++)p.push([i*14,168+depth*22+j*52+Math.sin(i*.42+depth)*24-rnd(i+depth*35+j)*46]);
    p.push([1100,480]);poly(p,ink,dim)
   }
  }
  return c
 }
 function mount(root,name,maker,done){
  const spec=site(name);if(!spec)return null;
  const [key,zh,en,body,theme,tone,fx,fy]=spec;
  const css=getComputedStyle(root),mono=maker==='drak',eng=!!window.StarDisplay?.en;
  const accent=css.getPropertyValue('--accent').trim()||'#9ee1ed';
  const ink=mono?accent:'#e5f5fa',signal=mono?accent:tone;
  const el=document.createElement('div');el.className='sl-port-scene';el.dataset.port=key;
  el.style.opacity='0';el.inert=true;
  const camera=root.querySelector('.sl-space-camera');
  const art=document.createElement('canvas'),g=art.getContext('2d');if(!g)return null;
  const text=(tag,txt,cls)=>{const a=document.createElement(tag);a.className=cls;a.textContent=txt;el.append(a);return a};
  el.append(art);art.setAttribute('aria-hidden','true');
  text('small',body.toUpperCase()+'    /    '+(theme==='platform'?'OLP':theme==='rock'?'SURFACE':theme==='station'?'STATION':'PORT'),'sl-port-code');
  text('b',eng?en:zh,'sl-port-name');
  if(!eng)text('span',en,'sl-port-en');
  text('small',key==='onyx'?(eng?'Shared facility design · illustrative':'同类设施示意   /   非实测地形'):eng?'Landmark   ·   illustrative':'地标示意   /   非进场航图','sl-port-hint');
  const back=text('button',eng?'↶  Map':'↶  星图','atlas-action sl-port-return');
  back.type='button';back.onclick=done;root.append(el);
  const relief=LandmarkRelief.build(key,mono,typeof SectorChart==='undefined'?null:SectorChart.palettes?.[body]);
  const img=new Image(),layer=relief?[]:[1,2].map(d=>backdrop(theme,ink,'#173746',signal,d,mono));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),signalHub=new AbortController();
  const on=(t,k,f)=>t.addEventListener(k,f,{signal:signalHub.signal});
  let started=performance.now(),frame=0,last=-1000,loaded=false,alive=true,mx=0,my=0,px=0,py=0;
  let w=1,h=1,k=1;
  function request(){if(!frame&&alive&&!document.hidden)frame=requestAnimationFrame(paint)}
  function resize(){
   w=el.clientWidth;h=el.clientHeight;
   k=Math.min(2,devicePixelRatio||1.4,1920/Math.max(1,w));
   // Resize at the start of the next draw. Clearing now would blank one frame.
   last=-1000;request()
  }
  const observer=new ResizeObserver(resize);observer.observe(el);
  on(document,'visibilitychange',request);on(reduce,'change',request);
  on(el,'pointermove',e=>{const r=art.getBoundingClientRect();mx=cl((e.clientX-r.left)/r.width)-.5;my=cl((e.clientY-r.top)/r.height)-.5;request()});
  on(el,'pointerleave',()=>{mx=my=0;request()});
  img.onload=()=>{if(alive){loaded=true;started=performance.now();last=-1000;request()}};
  img.onerror=()=>{if(alive)done()};if(relief)loaded=true;else img.src='landmarks/'+key+'.png';
  function paint(now){
   frame=0;if(!alive||!loaded||document.hidden||w<1||h<1)return;
   const still=reduce.matches;
   if(loaded&&!still)request();
   if(!still&&now-last<(now-started<1220?14:42))return;
   const dt=Math.max(1,Math.min(64,now-last));last=now;
   const t=still?1:loaded?cl((now-started)/1010):0;
   const ph=still?0:tau*((now-started)%24000)/24000;
   const ease=still?1:1-Math.exp(-dt/184);
   px+=((still?0:mx)-px)*ease;py+=((still?0:my)-py)*ease;
   const yaw=.026*Math.sin(ph)+.092*px,up=.018*Math.cos(ph)+.065*py,dolly=(1-smooth(t))*.26;
   if(art.width!==Math.ceil(w*k))art.width=Math.ceil(w*k);
   if(art.height!==Math.ceil(h*k))art.height=Math.ceil(h*k);
   g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;g.clearRect(0,0,w,h);
   let ax,ay;
   if(relief)[ax,ay]=relief.paint(g,w,h,yaw,up,dolly,t,ph);
   else {
   const base=g.createLinearGradient(0,0,0,h);base.addColorStop(0,'#06141e');
   base.addColorStop(.46,mono?'#251e14':theme==='sky'?'#58464b':theme==='snow'?'#567280':'#223246');
   base.addColorStop(1,'#081824');g.fillStyle=base;g.fillRect(0,0,w,h);
   const glow=g.createRadialGradient(w*.64,h*.41,1,w*.64,h*.41,w*.58);
   glow.addColorStop(0,signal);glow.addColorStop(1,'transparent');
   g.globalAlpha=mono?.14:.41;g.fillStyle=glow;g.fillRect(0,0,w,h);
   for(let j=0;j<2;j++){
    const z=j?2.4:4.6,s=(1-dolly/z)*Math.max(w*1.22/1088,h*1.06/480),u=w*.5-yaw*w/z,v=h*.55-up*h/z;
    g.globalAlpha=(j===1?.52:.28)*(.35+.65*smooth(t*2));
    g.drawImage(layer[j],u-544*s,v-240*s,1088*s,480*s);
    for(let i=0;i<8;i++){
     g.globalAlpha=.046+.053*rnd(i+3);
     const x=(rnd(i+43+j*9)+.09*Math.sin(ph+2*i))*w,y=h*(.3+rnd(i+j)*.68);
     g.save();g.translate(x,y);g.scale(.44*w,.085*h);
     const mist=g.createRadialGradient(0,0,0,0,0,1);
     mist.addColorStop(0,ink);mist.addColorStop(1,'transparent');g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore()
    }
   }
   // A single perspective camera looking through multiple rigid planes.
   const size=Math.max((theme==='sky'?.91:.95)*w,h*1.78)*(1-dolly*.82);
   const x=w*(theme==='sky'?.27:.22)-yaw*w,y=h*(theme==='sky'?-.058:.02)-up*h+dolly*.17*h;
   const height=size*img.naturalHeight/img.naturalWidth;
   if(loaded){
    g.globalAlpha=smooth(t*1.55);g.save();
    if(mono)g.filter='grayscale(1) sepia(.84)';
    g.drawImage(img,x,y,size,height);g.restore()
   }
   ax=x+size*fx;ay=y+height*fy;
   }
   const v=g.createLinearGradient(0,0,w*.67,0);
   v.addColorStop(0,'#07131efa');v.addColorStop(.3,'#08131ed9');v.addColorStop(.71,'#08131e17');v.addColorStop(1,'#07131e00');
   g.fillStyle=v;g.globalAlpha=1;g.fillRect(0,0,w,h);
   g.fillStyle=ink;
   for(let n=0;n<40;n++){g.globalAlpha=n%5?.23:.70;g.fillRect(w*(.025+n*.024),h-4,1,n%5?-2:-4)}
   if(!loaded)return;
   // Wait for an actual foreground frame. The 3D canvas stays below during the dissolve.
   reveal();
   const rad=Math.max(5,Math.min(w/42,18));
   const line=(pts,color,alpha)=>{g.beginPath();g.strokeStyle=color;for(const p of pts)g.lineTo(...p);g.globalAlpha=alpha;g.stroke()};
   g.lineWidth=Math.max(.8,w/990);
   const mark=smooth((t-.3)*1.7);
   for(let i=0;i<4;i++){
    const angle=tau*i/4+.12,r=rad*(1.78-.78*mark)+.9*Math.sin(ph*4);
    g.beginPath();g.arc(ax,ay,r,angle,angle+1.06);
    g.globalAlpha=.93*mark;g.strokeStyle=accent;g.stroke()
   }
   line([[ax-rad,ay],[ax-rad*2.25,ay-rad],[w*.36,ay-rad]],ink,.71*mark);
   g.fillStyle=accent;g.globalAlpha=mark;g.beginPath();g.arc(ax,ay,2,0,tau);g.fill();g.globalAlpha=1;
  }
  resize();
  function reveal(){
   if(!el.inert)return;
   if(camera)camera.inert=true;
   el.style.opacity='1';el.inert=false;
   if(reduce.matches)return;
   el.animate([{opacity:0},{opacity:1}],{duration:310,easing:'ease-out'});
   [...el.children].slice(1,4).forEach((a,i)=>a.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
    {duration:300,delay:80+i*52,easing:'cubic-bezier(.22,.78,.18,1)',fill:'backwards'}));
  }
  return {name,maker,close(immediate=false){
   alive=false;cancelAnimationFrame(frame);observer.disconnect();signalHub.abort();img.onload=img.onerror=null;back.onclick=null;
   const opacity=Number(getComputedStyle(el).opacity);
   el.inert=true;
   if(camera)camera.inert=false;
   if(immediate||reduce.matches||opacity===0)el.remove();
   else el.animate([{opacity},{opacity:0}],{duration:235,easing:'ease-out',fill:'forwards'}).finished.then(()=>el.remove(),()=>el.remove())
  }}
 }
 return {site,mount}
})();
