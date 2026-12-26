// Original tactical illustration / QV. Angular offsets explain the approach;
// they are not measured coordinates. No game geometry, target or range feed.
(() => {
'use strict';
const tau=2*Math.PI,pi=Math.PI,C=Math.cos,S=Math.sin;
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
const mix=(a,b,x)=>a+(b-a)*x;
const polar=(a,r,y)=>[r*S(a),y,r*C(a)];
const plus=(p,d,k)=>p.map((x,j)=>x+d[j]*k);
const gates=[[-1.12,.22],[2.02,-.22],[.42,-.37]];
const vec=(a,b)=>polar(a,C(b),S(b));
const oct=(r,n=32)=>Array.from({length:n},(_,i)=>[r*C(tau*i/n),r*S(tau*i/n)]);
const stationMesh=()=>{
 let seed=414;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 let grid=[],tris=[],rocks=[];
 for(let j=0;j<=14;j++){
  let row=[];
  for(let i=0;i<28;i++){
   const b=(j+(j===0||j===14?0:(rnd()-.5)*.61))*pi/14-pi/2,a=(i+rnd()*.41)*tau/28;
   const d=vec(a,b),r=1+.079*S(4*a+b)+.05*C(7*a-4*b)+.129*(rnd()-.55);
   row.push(d.map((x,n)=>x*r*[1.14,.91,1.02][n]))
  }
  grid.push(row)
 }
 for(let j=0;j<14;j++)for(let i=0;i<28;i++){
  const k=(i+1)%28,a=grid[j][i],b=grid[j][k],c=grid[j+1][i],d=grid[j+1][k];
  for(const tri of [[a,c,b],[b,c,d]]){
   const v=tri.map((_,n)=>(tri[0][n]+tri[1][n]+tri[2][n])/3);
   tris.push({tri,mid:v,lum:Math.round(8+sat(.29-v[1]*.38-v[0]*.24+(rnd()-.5)*.64)*47)})
  }
 }
 for(let i=0;i<160;i++)rocks.push([rnd()*791-25,rnd()*423,rnd()**3*4+.36,rnd()*tau]);
 // Every polar fan meets at one vertex; the old randomized poles tore open.
 for(const j of [0,14]){
  const y=(j===0?-1:1)*.91
  for(const v of grid[j]){v[0]=v[2]=0;v[1]=y}
 }
 const vertices=grid.flat(),lookup=new Map(vertices.map((p,i)=>[p,i]))
 for(const f of tris)f.indices=f.tri.map(p=>lookup.get(p))
 return {vertices,tris,rocks}
};
const mesh=stationMesh();
function director(canvas,en,small,mono,ownClass="light"){
 // The handset still gets the complete diagram and labels. Match the
 // raster budget to its viewport, independently of the compact layout.
 const handheld=window.latitudeUnit==='phone'||!window.latitudeUnit&&window.document?.body?.dataset.device==='mobile';
 const g=canvas.getContext('2d',{alpha:true}),ratio=small?1.25:handheld?Math.min(1.7,Math.max(1.4,Math.round(Math.min(innerWidth/730,innerHeight/410)*14)/10)):2;
 canvas.width=730*ratio;canvas.height=410*ratio;g.scale(ratio,ratio);
 const ink=mono?'#ffd080':'#90e5ef',white='#e2f5f8',gold='#fdba5b',red='#ff6169',blue='#58afff',ally='#90d9ff',green='#52f3ac',dim='#31505e',black='#06111c';
 const cn=(z,e)=>en?e:z;
 const str=(txt,x,y,col=white,px=15,align='left')=>{
  g.save();g.textAlign=align;g.font='600 '+px+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
  g.lineWidth=3;g.strokeStyle='#04101dd6';g.strokeText(txt,x,y);g.fillStyle=col;g.fillText(txt,x,y);g.restore()
 };
 function path(v,c=ink,w=1,fill){
  g.beginPath();v.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(w&&c){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 }
 const dash=(pts,c,w=1,d=0)=>{g.save();g.setLineDash([5,6]);g.lineDashOffset=d;path(pts,c,w);g.restore()};
 function ring(x,y,r,c=ink,w=1,h=r,a=0,b=tau){
  g.beginPath();g.ellipse(x,y,r,h,0,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 function glow(x,y,r,col){
  const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)
 }
 function block(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function reticle(x,y,r,c,t){
  for(let i=0;i<4;i++)ring(x,y,r,c,1.9,r,i*pi/2+t,i*pi/2+t+.6)
 }
 const shadowText=(txt,x,y,col=white,l=16)=>{
  g.font='600 '+l+'px "Segoe UI","Microsoft YaHei UI",sans-serif';block(x-6,y-l-3,g.measureText(txt).width+13,l+9,'#061320d6');str(txt,x,y,col,l)
 };
 function marker(x,y,type,theta,col,scale=1){
  g.save();g.translate(x,y);g.rotate(theta);g.scale(scale,scale);
  // Compact deck silhouette for the tracked ship, distinct from the other vessels.
  if(col===green&&type==='light'){
    path([[-13,-11],[-5,-9],[2,-5],[15,0],[2,5],[-5,9],[-13,11],[-8,3],[-9,0],[-8,-3]],col,1.7,'#0d3a33')
    path([[-6,-2],[8,0],[-6,2]],col,.9,col+'b8');g.restore();return
  }
  if(col===green&&(type==='heavy'||type==='medium')){
    if(type==='medium')g.scale(.72,.72)
    const hull=[[-29,-10],[-23,-15],[-13,-15],[-9,-11],[6,-10],[21,-6],[32,0],[21,6],[6,10],[-9,11],[-13,15],[-23,15],[-29,10],[-25,5],[-26,-5]]
    path(hull,col,1.78,'#09342c')
    path([[-24,-5],[-9,-7],[7,-6],[24,0],[7,6],[-9,7],[-24,5]],col,1.09,col+'53')
    path([[-14,-2],[5,-2],[14,0],[5,2],[-14,2]],col,.85,col+'b5')
    for(const side of [-1,1]){
      path([[-22,side*12],[-14,side*12],[-7,side*8],[5,side*7]],col,1.45)
      block(-31,side*8-2,2.35,4,col);glow(-31,side*8,6,col+'60')
    }
    block(-29,-2,2.35,4,col);g.restore();return
  }
  const points={
   heavy:[[-38,-10],[-18,-11],[-13,-7],[23,-7],[40,0],[23,7],[-13,7],[-18,11],[-38,10],[-30,0]],
   medium:[[-22,-8],[-12,-10],[13,-6],[24,0],[13,6],[-12,10],[-22,8],[-17,0]],
   light:[[-12,-11],[15,0],[-12,11],[-6,0]],
   self:[[-11,-10],[16,0],[-11,10],[-5,0]],
   gunship:[[-19,-7],[-7,-7],[-4,-4],[9,-4],[18,0],[9,4],[-4,4],[-7,7],[-19,7],[-14,0]],
   bomber:[[-13,-8],[1,-4],[5,-6],[14,0],[5,6],[1,4],[-13,8],[-8,0]],
   hostile:[[11,0],[-8,8],[-8,-8]]
  }[type];
  if(type==='hostile')glow(0,0,21,red+'36');
  path(points,col,1.8,type==='self'?green:type==='hostile'?'#471f2b':black);
  if(type==='heavy'){path([[-23,-4],[12,-4],[27,0],[12,4],[-23,4]],col,1.1,col+'62');for(let xx=-24;xx<13;xx+=7)block(xx,-3,2,6,col)}
  if(type==='medium')path([[-12,-6],[-12,6],[9,3],[9,-3]],col,1.2,col+'79');
  if(type==='self'){ring(0,0,20,green,1.3,20,.9,5.5);block(0,-1,6,2,black)}
  if(type==='gunship'){block(-11,-1.1,20,2.2,col);block(-7,-4,2,8,col)}
  if(type==='bomber')ring(0,0,2.5,col,1.25);
  if(type==='hostile')block(-2,-1.5,3,3,col);
  g.restore()
 }
 const edge=(a,b,q)=>a.map((v,i)=>mix(v,b[i],q));
 function bez(a,b,c,d,f){
  const ab=edge(a,b,f),bc=edge(b,c,f),cd=edge(c,d,f);
  return edge(edge(ab,bc,f),edge(bc,cd,f),f)
 }
 function captionPointer(x,y,col=ink){
  if(!small)pointer=[sat(x/730)*730,sat(y/410)*410,col]
 }
 function tagLine(pos,label,sub,x,y,col,amount=1){
  // Keep leaders outside the plotted units. The line draws first, then the identifier.
  const f=smooth(amount);if(f<.001)return;
  const dir=pos[0]<x?1:-1, w=small?45:Math.max(68,Math.min(155,Math.max(label.length*12,sub.length*6.5)+8));
  const start=dir===1?x-7:x+w,end=[dir===1?x+w:x-4,y+5];
  const mid=[start,y+5];
  g.save();g.globalAlpha*=f;
  path([pos,edge(pos,mid,sat(f*1.6)),...(f>.625?[edge(mid,end,(f-.625)/.375)]:[])],col+'c9',1.04);
  if(f>.42){
   g.globalAlpha*=smooth((f-.42)/.55);const z=small?21:14;
   shadowText(label,x,y,col,z);
   if(sub&&!small)str(sub,x,y+19,col,10.5)
  }
  g.restore()
 }
 function spark(x,y,col,q,mag=1){
  if(q<0||q>1)return;
  g.save();g.globalAlpha*=1-smooth(q);
  glow(x,y,(19+18*q)*mag,col+'bd');
  ring(x,y,(3+q*44)*mag,col+'b0',1.24,(3+q*32)*mag);
  for(let j=0;j<12;j++){
   const a=j*2.399,r=(14+19*(.5+.5*C(j*6.54)))*mag*(.33+q*1.4);
   path([[x+r*C(a),y+r*S(a)],[x+r*.64*C(a),y+r*.64*S(a)]],j%3?col:'#fff2ca',1.25)
  }
  g.restore()
 }
 function legend(t){
  if(small)return;
  let k=0;
  for(const [ship,col,label] of [[ownClass,green,cn('本舰','YOU')],['light',ally,cn('友军','ALLY')],['hostile',red,cn('敌机','FIGHTER')],['gunship',red,cn('炮艇','GUNSHIP')],['medium',gold,cn('护送目标','ESCORT')]]){
   const x=96+k++*124;marker(x,383,ship,0,col,ship==='heavy'?.38:ship==='medium'?.58:.66);
   str(label,x+21,387,col,12)
  }
 }
 function plot(i,q,t,ownClass){
  const entry=i===0,rescue=i===1,reinforce=i===8,evac=i===10,finale=i===11,rtb=i===12;
  // All encounters use the same floor and constant world-space positions.
  // The close-ups move the camera from this chart, preserving depth and the deck orientation.
  const angle=entry?-.63+.27*smooth(q):rescue?-.36+.25*smooth(q):reinforce?.33-.46*smooth(q):evac?-.43+.36*smooth(q):finale?-.07+.28*smooth(q):.21+.38*smooth(q);
  const reveal=entry?smooth((q-.24)/.31)*(1-smooth((q-.63)/.34)):0;
  const encounter=finale?smooth((q-.11)/.26)*(1-smooth((q-.59)/.38)):0;
  const close=rtb?smooth((q-.64)/.36):0;
  // Lose contact with the opposing group as the last ship jumps.
  const contacts=rtb?1-smooth((q-.428)/.251):1;
  const carrier=rtb?1-smooth((q-.462)/.109):1;
  const escort=rtb?1-smooth((q-.61)/.069):1;
  const a=C(angle),b=S(angle),el=.485+.066*C(t*.46),scale=(entry?.68+.32*smooth(q*1.28):1)*(1-close*.38);
  const idris=[-98,36,-9],target=[166,22,-41],origin=[-230,42,154];
  const beast=[111+37*(1-smooth(q)),54,-182+q*62],boss=rtb?[111,54,-120]:beast;
  const flat=([x,y,z])=>{const X=x*a+z*b,Z=z*a-x*b,near=1/(1-(Z*.82+y*.27)/1160);return[354+X*near*scale,218+(Z*el-y)*near*scale,near]};
  const power=1+reveal*.54+encounter*.68,aim=flat(finale?boss:idris),
        panX=(351-aim[0])*(reveal+encounter),panY=(190-aim[1])*(reveal+encounter);
  const cam=p=>{let [x,y,z]=flat(p);return [x+panX+(x-aim[0])*(power-1),y+panY+(y-aim[1])*(power-1),z*power]};
  const ids=cam(idris),spot=cam(target),front=cam(boss);
  function trace(a,b,c,w=1){path([cam(a),cam(b)],c,w)}
  function grid(){
   const fog=g.createRadialGradient(362,233,18,361,212,340);fog.addColorStop(0,'#1c92a737');fog.addColorStop(1,'#06223402');block(0,0,730,410,fog);
   for(let k=-11;k<=11;k++){
    let c=k%4===0?ink+'48':ink+'1c';
    trace([-480,0,k*40],[480,0,k*40],c,.72);trace([k*40,0,-420],[k*40,0,365],c,.7)
   }
   for(let r of [80,160,240,320]){
    const points=oct(r,96).map(([x,z])=>cam([x,0,z]));points.push(points[0]);dash(points,ink+'58',.83,-t*3)
   }
   for(let j=-6;j<=6;j++)for(let k=-4;k<5;k++){
    const [x,y]=cam([j*80,0,k*80]);path([[x-2.5,y],[x+2.5,y]],ink+'67',.68);path([[x,y-2.5],[x,y+2.5]],ink+'67',.68)
   }
   const ray=(t*.19)%tau;
   for(let i=0;i<14;i++)trace([0,0,0],polar(ray-i*.017,334,0),ink+(20-i).toString(16).padStart(2,'0'),2.4);
   for(let k of [-1,1])for(let d of [-1,1])dash([cam([219*k,0,167*d]),cam([219*k,133,167*d])],ink+'42',.72)
  }
  const f=entry?smooth((q-.50)/.50):rescue?1+q:2;
  const home=u=>bez(target,[154,63,56],[-62,51,144],[-242,57,116],u);
  const arrival=u=>u<1?bez(origin,[-266,53,61],[-281,68,-112],[-178,48,-144],u):bez([-178,48,-144],[14,74,-163],[78,24,-36],[17,32,62],u-1);
  function jump(p,c,u){
   if(u<0||u>1)return;
   const [x,y]=cam(p);g.save();g.globalAlpha*=S(u*pi);glow(x,y,69,c+'80');ring(x,y,7+40*u,c,1,4+21*u);path([[x-47*u,y],[x+51*u,y]],c,2.1);g.restore()
  }
  function unit(p,type,theta,col,sz=1){
   const [x,y,k]=cam(p),r=cam([p[0],0,p[2]]);
   dash([r,[x,y]],col+'a2',1);ring(r[0],r[1],7*k,col+'a5',.9,2.8*k);
   marker(x,y,type,theta,col,sz*k)
  }
  function route(fn,lo,high,col,dotted=true){
   const pts=[];for(let j=0;j<=29;j++)pts.push(cam(fn(mix(lo,high,j/29))));
   if(dotted)dash(pts,col,1.35,-t*20);else path(pts,col,2.2)
  }
  const face=(fn,u)=>{const a=cam(fn(u-.001)),b=cam(fn(u+.001));return Math.atan2(b[1]-a[1],b[0]-a[0])};
  const volley=(a,b,u,col)=>{
   const p=cam(a),end=cam(b);
   if(u<.73){
    const j=u/.73;path([edge(p,end,Math.max(0,j-.15)),edge(p,end,j)],col,1.9);
    path([edge(p,end,Math.max(0,j-.045)),edge(p,end,j)],'#fff4d9',1.2)
   }else{glow(...end.slice(0,2),14*(1-u)*3,col+'a0');ring(end[0],end[1],2+(u-.73)*28,col+'9a',1.1)}
  };
  // One exterior per frame. The platform approach and the return from the
  // security console share the same camera as the surrounding orbital plot.
  const push=rescue?smooth((q-.73)/.27):0;
  const approach=reinforce?1-smooth(q/.17):0;
  const descent=reinforce?smooth((q-.873)/.127):0;
  const departure=evac?1-smooth(q/.211):0;
  const surface=Math.max(descent,departure),lead=Math.max(push,approach,surface);
  const rx=mix(spot[0],surface?padCamera[0]:rescue?494:351,lead);
  const ry=mix(spot[1],surface?padCamera[1]:rescue?206:204,lead);
  const mag=mix(57*scale*power,surface?padCamera[2]:rescue?109:131,lead);
  const yaw=mix(-1.17+angle,surface?padCamera[3]:rescue?-1.43:.46,lead);
  const pitch=mix(-.29,surface?padCamera[4]:-.43,Math.max(approach,surface));
  if(lead<1){g.save();g.globalAlpha*=1-lead;grid();g.restore()}
  station(rx,ry,mag,yaw,pitch,t,-1,0,false,false);
  const roof=padAnchor(rx,ry,mag,pitch);
  if(surface>0){
   g.save();g.globalAlpha*=surface;
   reticle(roof[0],roof[1],11+9*surface,gold,t*.42);
   glow(...roof,21,gold+'4a');g.restore()
  }
  if(lead===1){captionPointer(...roof,gold);return roof}
  g.save();g.globalAlpha*=1-lead;
  const quiet=1-.84*(reveal+encounter);
  g.save();g.globalAlpha*=quiet;
  ring(spot[0],spot[1],mag+24,gold+'77',.94,(mag+24)*.56);
  if(!small&&spot[0]<627&&spot[1]>70)tagLine(spot,cn('QV 提取站','QV STATION'),'SHATTERED BLADE',565,88,gold,1-smooth(lead*1.9));
  if(!small){
   if(carrier>0){g.save();g.globalAlpha*=carrier;path([cam([-98,0,-9]),cam(idris)],ally+'94',.96);g.restore()}
   path([cam([166,0,-41]),spot],gold+'bb',1.02)
  }
  const guard=u=>plus(idris,[145*C(u),-8,139*S(u)],1);
  if(carrier>0){g.save();g.globalAlpha*=carrier;route(guard,0,tau,ally+'79');g.restore()}
  if(entry&&q>.08&&q<.9)jump(origin,green,(q-.082)*7.9);
  const preserve=evac||finale||rtb;
  const escorted=evac?smooth((q-.055)/.734):0;
  if(evac){
   const p=home(escorted);
   route(home,0,1,gold+'b3');route(home,Math.max(0,escorted-.16),escorted,gold,false);
   if(q<.8){unit(p,'medium',face(home,escorted),gold,.87);reticle(...cam(p).slice(0,2),26,gold,t*.2);if(!small)tagLine(cam(p),cn('加布','GABE'),'FREELANCER',326,330,gold,Math.min(q/.13,(.8-q)/.11))}
   jump(home(1),gold,(q-.74)/.19);
  }
  const redPts=[],labels=[];
  const qty=reinforce?12:evac?6:finale||rtb?5:9;
  g.save();g.globalAlpha*=contacts;
  for(let j=0;contacts>0&&j<qty;j++){
   const side=j%2===0?1:-1,step=t*(.35+.041*(j%4))+j*tau/qty;
   let pathOf,loc,dead=-1,phase=-1,ship=j===1||j===6?'gunship':j===4?'medium':'hostile';
   const orbit=u=>[idris[0]+(100+14*(j%3))*C(u),36+19*S(u*.67+j),idris[2]+(87+12*(j%4))*S(u)];
   if(reinforce){
    const wave=Math.floor(j/4),n=j%4;
    const start=[.08,.265,.45][wave]+.018*n;
    const p=[[227,45,-200],[-229,23,-245],[163,45,175]][wave];
    const goal=[idris[0]+(75+n*8)*C(wave*2+n*.49),27+8*n,idris[2]+(82+n*5)*S(wave*2+n*.49)];
    pathOf=u=>bez(plus(p,[n*24,n*6,-n*15],1),plus(p,[-67*side,n*5,60],1),[goal[0]+76*side,51,goal[2]+47*side],goal,u);
    phase=(q-start)/.32;if(phase<0)continue;
    loc=sat(phase);
    ship=n===0?'gunship':n===1?'bomber':'hostile';
    dead=(q-(start+.30+n*.035))/.084;
    jump(pathOf(0),red,phase*5.28);
    if(n===0&&dead<0){
     const info=[[cn('英仙座','PERSEUS'),'RSI   /   GUNSHIP',479,44],[cn('锤头鲨','HAMMERHEAD'),'AEGIS   /   GUNSHIP',68,314],[cn('圣骑士','PALADIN'),'ANVIL   /   GUNSHIP',546,303]][wave];
     labels.push([pathOf(loc),...info,red,sat(phase*3.2)*sat(-dead*3)])
    }
   }else if(finale||rtb){
    phase=rtb?1:sat((q-.05-j*.019)*5);if(phase<=0)continue;
    const track=x=>plus(boss,[108*C(x),15*S(2*x),82*S(x)],1);
    pathOf=track;loc=step;ship='hostile';
    jump(track(step),red,phase*2.6)
   }else if(evac){
    pathOf=u=>plus(home(Math.max(.02,escorted-.19)),[100*C(u),24*S(u),77*S(u)],1);
    loc=step;dead=(q-.31-j*.071)/.096;
   }else{
    pathOf=orbit;loc=step;
    if(rescue)dead=(q-.095-j*.072)/.092;
    if(j===1&&dead<0&&entry&&q>.6)labels.push([pathOf(loc),cn('英仙座','PERSEUS'),'RSI   /   GUNSHIP',110,305,red,smooth((q-.69)/.22)]);
    if(j===6&&dead<0&&rescue)labels.push([pathOf(loc),cn('圣骑士','PALADIN'),'ANVIL   /   GUNSHIP',100,305,red,Math.min(q*8,-dead)])
   }
   const p=pathOf(loc),[cx,cy]=cam(p);
   if(dead>0){spark(cx,cy,gold,dead,ship==='gunship'?1:.73);continue}
   redPts.push({p,j,ship});
   route(pathOf,reinforce?Math.max(0,loc-.19):loc-.27,loc,red+'88',false);
   unit(p,ship,face(pathOf,loc),red,ship==='hostile'?.69:ship==='medium'?.68:.86);
   if(!rtb&&!finale&&(j%3===0||j===1)&&(!reinforce||phase>.39))
    volley(p,evac?home(escorted):idris,(t*1.36+j*.37)%1,red)
  }
  g.restore();
  for(let j=0;j<5;j++){
    const arc=a=>plus(idris,[134*C(a),-9+24*C(a*2),126*S(a)],1),u=t*.49+j*tau/5;
    let pathOf=arc,v=u;
    if(evac&&j>0){pathOf=n=>plus(home(n),[24*C(u*2),(j-2.4)*11,42*S(u)],1);v=smooth((q-.03-j*.026)/.82)}
    if(finale&&j>0){pathOf=n=>bez(plus(home(1),[4*j,4*j,7*j],1),[-159,18,125],[-38,45,62],[-29+18*j,31+15*j,-124+38*j],n);v=smooth(q*1.55)}
    if(rtb){
      // The fifth guard (index zero) used to keep orbiting after extraction.
      // Begin at its orbital phase and stagger all five departures.
      const first=j?[-29+18*j,31+15*j,-124+38*j]:arc((t-4.8*q)*.49)
      const launch=j?.33+.026*j:.493
      pathOf=n=>bez(first,[-53,42,71],[-85,54,89],[-217+9*j,37+j*6,171-10*j],n)
      v=smooth((q-Math.max(0,launch-.373))/Math.min(.373,launch))
      jump(pathOf(1),ally,(q-launch+.065)/.172)
      if(q>=launch)continue
    }
    const p=pathOf(v);
    route(pathOf,pathOf===arc?v-.4:Math.max(0,v-.12),v,ally+'85',false);
    unit(p,j===0?'medium':'light',face(pathOf,v),ally,j===0?.64:.69);
    if(redPts.length&&!rtb&&(!entry||q>.63)){
      const target=reinforce?(redPts.find(r=>r.ship==='bomber')||redPts[0]):redPts[j%redPts.length];
      if(j%2===0)volley(p,target.p,(t*1.59+j*.24)%1,ally)
    }
  }
  let player=arrival(f),heading=face(arrival,f);
  if(evac){
   const u=smooth((q-.14)/.8);player=plus(home(u),[0,16,55],1);heading=face(home,u);
  }else if(reinforce){
   const arc=u=>[-46+95*C(u),21+14*S(u),105*S(u)];player=arc(t*.7);heading=face(arc,t*.7);
   route(arc,t*.7-.5,t*.7,green+'9d',false);
   if(redPts.length)volley(player,redPts.find(r=>r.ship==='bomber')?.p||redPts[0].p,(t*1.09)%1,green)
  }else if(finale||rtb){
   const proc=u=>bez(plus(home(1),[0,16,55],1),[-237,34,112],[-71,29,111],[1,26,91],u);
   const leave=u=>bez(proc(1),[-50,29,88],[-99,69,145],[-166,78,177],u);
   const u=rtb?smooth((q-.079)/.575):smooth(q*1.53),fn=rtb?leave:proc;
   player=fn(u);heading=face(fn,u);
   if(escort>0){g.save();g.globalAlpha*=escort;route(fn,0,u,green+'65',false);if(rtb)route(fn,u,1,green+'a4');g.restore()}
   if(rtb)jump(player,green,(q-.584)/.238)
  }else{
   route(arrival,f,2,green+'9b');route(arrival,Math.max(0,f-.29),f,green+'c0',false);
   if(rescue&&redPts.length)volley(player,redPts.at(-1).p,(t*1.56)%1,green)
  }
  if(escort>0){
    g.save();g.globalAlpha*=escort;
    unit(player,ownClass,heading,green,ownClass==='heavy'?.85:.94);
    const [xx,yy]=cam(player);reticle(xx,yy,ownClass==='heavy'?37:25,green,.15*t);
    if(entry||reinforce){
      const below=ownClass==='heavy'?55:42
      const inside=smooth(Math.min(xx-18,709-xx,347-yy-below)/28)
      if(inside>0){
       g.save();g.globalAlpha*=inside
       shadowText(cn('本舰','YOU'),xx-17,yy+below,green,15)
       g.restore()
      }
    }
    g.restore()
  }
  g.restore();
  if(rtb)jump(idris,ally,(q-.458)/.175);
  if(carrier>0){g.save();g.globalAlpha*=carrier;
  const iw=(102+reveal*211)*scale;
  if(quiet>.47||!finale)reticle(ids[0],ids[1],iw*.49,ally+'9e',t*.19);
  SLRecognition.render(g,'idris',ids[0],ids[1],iw,-.21+angle*.37+reveal*.82,.69+.16*C(t*.65),t,mono);
  if(encounter<.37&&ids[0]>51)tagLine(ids,cn('宁静号','TRANQUILITY'),'IDRIS  /  P.A.',small?40:59,77,ally,entry?smooth((q-.012)/.2):1);
  g.restore()}
  if(finale||rtb){
   g.save();g.globalAlpha*=contacts;
   if(finale)jump(boss,red,q*5.6);
   const width=(142+encounter*169)*scale*(finale?smooth(q/.135):1);
   if(width>1&&contacts>0){
    reticle(front[0],front[1],width*.5,red+'8b',-t*.17);
    SLRecognition.render(g,'mauler',front[0],front[1],width,pi+.26+.42*encounter+.08*S(t),.59+.28*S(t*.93),t,mono);
    tagLine(front,cn('剜度 · 重拳','MAULER'),'VANDUUL',small?474:548,48,red,finale?(q-.045)*5:1);
   }
   if(finale&&q>.62)volley(boss,plus(idris,[17,-4,-52],1),(t*.64)%1,red);
   g.restore();if(contacts>0)captionPointer(front[0],front[1],red);else pointer=null
  }else if(evac){const p=cam(home(escorted));captionPointer(p[0],p[1],gold)}
  else if(reinforce){const p=cam(redPts.find(r=>r.ship==='bomber')?.p||idris);captionPointer(p[0],p[1],red)}
  else if(rescue&&q>.48){captionPointer(rx,ry,gold)}
  else captionPointer(ids[0],ids[1],ally);
  if(!small&&quiet>.32)for(const [p,...v]of labels)tagLine(cam(p),...v);
  if(!small){
   g.save();g.globalAlpha*=quiet;
   if(entry||rescue||evac)legend(t);
   if(reinforce){
    const progress=sat((q-.09)*1.34);
    for(let j=0;j<3;j++){
     const x=178+j*135,v=sat((progress-j*.241)*2.33),done=v>.98,c=done?ally:v>.001?red:dim;
     block(x,384,110,1.8,c+'5e');block(x,384,v*110,2.3,c);
     str((done?'✓  ':'')+(cn('波次 ','WAVE '))+'0'+(j+1),x,377,c,12)
    }
   }
   g.restore()
  }
  if(rtb&&q>.71){g.save();g.globalAlpha*=smooth((q-.71)/.105);shadowText(cn('编队已跃迁','FORMATION CLEAR'),290,349,green,16);g.restore()}
  if(evac&&q>.81)shadowText(cn('获救飞行员已脱离','PILOT CLEAR'),278,326,green,17);
  g.restore();return roof
 }
 // Depth-resolved, watertight faceted rock. Sorting whole triangles by centre
 // depth made neighboring ridges swap on every frame. Sample each pixel at
 // fixed screen coordinates. Clip the moving section per sample in model space.
 let tile
 function rock(proj,cx,cy,size,cut){
  const r=ratio,span=size*1.48
  const x0=Math.max(0,Math.floor((cx-span)*r)),y0=Math.max(0,Math.floor((cy-span)*r))
  const w=Math.min(canvas.width,Math.ceil((cx+span)*r))-x0,h=Math.min(canvas.height,Math.ceil((cy+span)*r))-y0
  if(w<1||h<1)return
  if(!tile||tile.width<w||tile.height<h){
   const width=Math.min(canvas.width,Math.ceil(Math.max(w,tile?.width||0)/192)*192)
   const height=Math.min(canvas.height,Math.ceil(Math.max(h,tile?.height||0)/128)*128)
   const cv=document.createElement('canvas');cv.width=width;cv.height=height
   const ctx=cv.getContext('2d'),image=ctx.createImageData(width,height)
   tile={width,height,cv,ctx,image,raw:image.data,depth:new Float32Array(width*height)}
  }
  const {width,ctx,image,cv,raw,depth}=tile
  // Only clear touched scanlines. Storage is reused across all chapters.
  for(let i=0,j=0;i<h;i++,j+=width){depth.fill(0,j,j+w);raw.fill(0,4*j,4*(j+w))}
  const projected=mesh.vertices.map(v=>{
   const [a,b,z]=proj(v),q=1/(4.3-z)
   return [a*r-x0-.5,b*r-y0-.5,q,v[1]*q,z]
  })
  const tint=mono?[255,208,128]:[144,229,239]
  const clipping=cut*.5
  for(const {indices,lum} of mesh.tris){
   const A=projected[indices[0]],B=projected[indices[1]],D=projected[indices[2]]
   const ux=B[0]-A[0],uy=B[1]-A[1],vx=D[0]-A[0],vy=D[1]-A[1]
   const area=ux*vy-uy*vx
   if(Math.abs(area)<.02||area>0&&cut<=0)continue
   const lo=Math.max(0,Math.ceil(Math.min(A[0],B[0],D[0]))),hi=Math.min(w-1,Math.floor(Math.max(A[0],B[0],D[0])))
   const ylo=Math.max(0,Math.ceil(Math.min(A[1],B[1],D[1]))),yhi=Math.min(h-1,Math.floor(Math.max(A[1],B[1],D[1])))
   if(hi<lo||yhi<ylo)continue
   const bx=vy/area,by=-vx/area,cx=-uy/area,cy=ux/area
   const dq=B[2]-A[2],eq=D[2]-A[2],dy=B[3]-A[3],ey=D[3]-A[3]
   const db=1/Math.sqrt(bx*bx+by*by),dc=1/Math.sqrt(cx*cx+cy*cy),da=1/Math.hypot(bx+cx,by+cy)
   const z=(A[4]+B[4]+D[4])/3,light=lum*(.69+.30*z)*(area>0?.64:1)
   const rr=mono?light*1.65:light*.68,gg=mono?light*1.3:light*1.35+6,bb=mono?light*.75:light*1.52+13
   const strength=Math.min(.34,size*.0017+.065)*Math.min(1,Math.abs(area)*.045)
   for(let y=ylo;y<=yhi;y++){
    let b=(lo-A[0])*bx+(y-A[1])*by,c=(lo-A[0])*cx+(y-A[1])*cy,idx=y*width+lo
    for(let x=lo;x<=hi;x++,idx++,b+=bx,c+=cx){
     if(b<-.000001||c<-.000001||b+c>1.000001)continue
     const q=A[2]+dq*b+eq*c
     if(q<=depth[idx]||clipping>0&&area<0&&Math.abs(A[3]+dy*b+ey*c)<q*clipping)continue
     depth[idx]=q
     const edge=Math.min((1-b-c)*da,b*db,c*dc)
     const l=strength*Math.max(0,1-edge/(r*.82))
     const i=idx*4
     raw[i]=rr+(tint[0]-rr)*l;raw[i+1]=gg+(tint[1]-gg)*l;raw[i+2]=bb+(tint[2]-bb)*l;raw[i+3]=255
    }
   }
  }
  ctx.putImageData(image,0,0,0,0,w,h)
  g.drawImage(cv,0,0,w,h,x0/r,y0/r,w/r,h/r)
 }
 function station(cx,cy,size,yaw,pitch,ts,selected,cut,showRelays,showName){
  const ca=C(yaw),sa=S(yaw),cp=C(pitch),sp=S(pitch);
  const proj=([x,y,z])=>{
   const zn=z*ca+x*sa,depth=zn*cp+y*sp,mag=size*4.3/(4.3-depth);
   return [cx+mag*(x*ca-z*sa),cy+mag*(y*cp-zn*sp),depth]
  };
  const line=(a,b,c,w)=>path([proj(a),proj(b)],c,w);
  const loop=(pt,dir,ux,uy,rad,n=30)=>oct(rad,n).map(([x,y])=>proj(plus(plus(pt,ux,x),uy,y)));
  // Cylindrical pressure tube, alternating bands and long hazard-painted guide fins.
  function gate(k,front=false,amount=1){
   if(amount<.001)return;
   const [a,b]=gates[k],f=vec(a,b),X=[C(a),0,-S(a)],Y=vec(a,b+pi/2);
   const loc=(r,x=0,y=0)=>plus(plus(f.map(q=>q*r),X,x),Y,y);
   const p=(...args)=>proj(loc(...args)),lip=p(1.31),color=k===selected?'#ffd474':'#d6ad59';
   const cross=(r,w)=>loop(loc(r),f,X,Y,w,24);
   const near=front;
   g.save();g.globalAlpha*=amount;if(k!==selected&&selected>=0)g.globalAlpha*=.72;
   for(let n=0;n<11;n++){
    const r=near?.88+n*.042:1.3-n*.042;
    const w=n%4===1?.184:.17;
    path(cross(r,w),n%4?color+'90':color,1.15,n%4?'#4b4428':'#212628')
   }
   for(let ang of [-2.04,.08,2.18]){
    const aux=(z,off,rad=.218)=>p(z,rad*C(ang)-off*S(ang),rad*S(ang)+off*C(ang));
    path([aux(1.01,-.045),aux(1.01,.045),aux(1.86,.045),aux(1.86,-.045)],color,1.3,'#5f512f');
    for(let j=0;j<9;j++){
     let r=1.18+j*.077;
     path([aux(r,-.044),aux(r+.035,.044),aux(r+.07,.044),aux(r+.035,-.044)],'#181b1d',.4,'#191e20')
    }
    const u=aux(1.85,0);glow(u[0],u[1],6,'#ffc776c0')
   }
   if(near){
    path(cross(1.32,.17),color,1.8,'#111d25');
    for(let j=0;j<5;j++)path(cross(1.33-j*.033,.154-j*.014),j===0?gold:ink+'84',1,'#07131c');
    path(cross(1.2,.08),ink,.8,'#061017');
    const shutter=typeof showRelays==='number'?smooth((showRelays-.732)/.24):selected>=0?1:0;
    if(shutter<1)for(let j of [1,-1]){
     const n=.132*shutter*j,h=.132*j;
     path([p(1.333,n,-.081),p(1.333,h,-.081),p(1.333,h,.081),p(1.333,n,.081)],gold,.88,'#514433')
    }
    glow(lip[0],lip[1],13,shutter>.75?green+'af':gold+'63')
   }
   g.restore();
  }
  const ch=gates.map(([a,b],k)=>({k,pt:proj(vec(a,b).map(q=>q*1.35))})).sort((a,b)=>a.pt[2]-b.pt[2]);
  for(const {pt,k}of ch)if(pt[2]<.58)gate(k,false,1-smooth((pt[2]-.25)/.33));
  rock(proj,cx,cy,size,cut);
  if(cut>0){
   g.save();g.globalAlpha*=cut;
   for(const {k,pt}of ch){
    const [a,b]=gates[k],z=proj([0,0,0]),v=k===selected?gold:ink;
    const edge=[pt,proj(vec(a,b).map(c=>c*.59)),z];
    path(edge,black,size*.154);path(edge,v+'8b',size*.12);path(edge,black,size*.085);dash(edge,v,1.2,-ts*29);
    for(let j=0;j<6;j++){const n=(j+1)/7.6;ring(mix(pt[0],z[0],n),mix(pt[1],z[1],n)+(j%2?1:-1)*size*.048,Math.max(1.7,size*.019),k===selected?gold:ink,1.75)}
   }
   glow(cx,cy,35,gold+'6b');ring(cx,cy,14,gold,2.3);reticle(cx,cy,20,red,ts*.36);g.restore()
  }
  const roof=proj([0,-.88,0]);
  for(let j=0;j<3;j++){
   const ring3=oct(.42-j*.065,42).map(([x,z])=>proj([x,-.84-j*.058,z]));
   path(ring3,ink,1.05,'#291f19')
  }
  const relay=typeof showRelays==='number'?sat(showRelays):0;
  let aimRelay=null;
  // Four armour covers on the central tank. Display the group state, not a live completion count.
  for(let j=0;j<4;j++){
   const a=tau*j/4+.6,b=polar(a,.46,-.84),pt=proj(b),tt=proj(polar(a,.25,-.9));
   const plate=(r,x,y)=>proj(plus(plus(polar(a,r,-.882),[C(a),0,-S(a)],x),[0,1,0],y));
   const release=smooth((relay-.13-.136*j)/.109),hit=(relay-.227-.136*j)/.15;
   path([pt,tt],hit<0?gold:dim,Math.max(.86,size*.027));
   path([plate(.35,-.106,0),plate(.56,-.106,0),plate(.56,.106,0),plate(.35,.106,0)],gold+'b0',1.24,hit>.09?'#102232':'#723f25');
   for(let sign of [-1,1]){
    const l=sign*(.105+release*.11),h=sign*.111*release;
    path([plate(.32,l,0),plate(.32,h,0),plate(.584,h,0),plate(.584,l,0)],'#a8b9b7',.95,'#20303a');
    for(let k=0;k<3;k++)path([plate(.35+k*.067,l,0),plate(.38+k*.067,h,0)],gold+'a5',.77)
   }
   if(showRelays&&hit<.8){
    const x=pt[0],y=pt[1];glow(x,y,20,gold+'7a');reticle(x,y,12+1.6*S(ts*4+j),gold,ts*.74);
    if(hit>-.52&&hit<=0){
     aimRelay=pt;const f=sat(1+hit/.52);
     const start=j%2?[617,346]:[74,270];
     path([edge(start,pt,Math.max(0,f-.17)),edge(start,pt,f)],'#ffdda4',2.2);
    }
    spark(x,y,gold,hit,.81)
   }
  }
  if(showRelays)captionPointer(...(aimRelay||roof).slice(0,2),gold);
  line([0,-.81,0],[0,-1.15,0],dim,6);line([0,-.96,0],[0,-1.28,0],ink,1.1);
  for(const {pt,k}of ch)if(pt[2]>.17)gate(k,true,smooth((pt[2]-.17)/.38));
  if(showRelays){
   const tx=Math.min(637,Math.max(18,roof[0]+56));path([[roof[0],roof[1]],[tx,47],[tx+79,47]],gold,1.5);
   shadowText(cn('供电中继','PWR RELAY'),tx,39,gold,17)
  }
  if(showName){path([[cx+8,cy-15],[cx+76,64],[cx+149,64]],gold,1.45);shadowText(cn('QV 提取站','QV STATION'),cx+58,56,gold,17)}
  return ch
 }
 function tunnel(q,ts,j,alpha,empty=false){
  const dir=j===1?-1:1;
  g.save();g.globalAlpha*=alpha;
  const centre=j===2?1-smooth((q-.66)/.34):1; const fx=365+dir*38*S(3.1*q+.7*j)*centre,fy=202+22*C(3.4*q+j)*centre;
  const rect=g.createRadialGradient(fx,fy,3,fx,fy,460);
  rect.addColorStop(0,'#5996b4');rect.addColorStop(.3,'#183750');rect.addColorStop(1,'#060f17');
  // Extend the gradient through the inspection aperture at every magnification.
  block(-370,-230,1470,870,rect);
  g.translate(fx,fy);g.rotate(.046*S(q*4+j*.71)*centre);
  const portal=(r,z)=>oct(r,24).map(([x,y])=>[x,y*.9]);
  const depth=z=>342/(1+z*.62);
  const ray=(angle,z,p=1)=>[p*depth(z)*C(angle),.9*p*depth(z)*S(angle)];
  const travel=q*6.39,run=travel%1;
  // Receding pressure rings, maintenance tracks and long pipes share one vanishing point.
  for(let n=0;n<24;n++){
    const a=n*tau/24;
    path([ray(a,0,1.52),ray(a,14),ray(a+tau/24,14),ray(a+tau/24,0,1.52)],ink+'20',1,n%2?'#152937':'#101c2b')
  }
  for(let n=16;n>=0;n--){
   const z=n-run;if(z<-.57)continue;
   const r=depth(z);path(portal(r),ink+'45',.75);
   if((n+Math.floor(travel))%2||n===0){ring(0,0,r,black,.068*r,.9*r);ring(0,0,r,ink+'7d',1,.91*r)}
   for(let k=0;k<8;k++){let a=tau*k/8;ring(0,0,r*.955,k%2?ink+'52':'#ddf7ff',1.05+.012*r,r*.87,a+.18,a+.29)}
  }
  for(let a of [-2.29,-.85,1.39,1.58,1.77]){
   for(let [dx,c]of [[.15,'#060f18'],[.121,'#37617a'],[.064,'#6895ab'],[.027,'#a6dfed']]){
    path([ray(a-dx/2,-.53),ray(a-dx/2,17),ray(a+dx/2,17),ray(a+dx/2,-.53)],c,.65,c)
   }
   for(let n=0;n<12;n++){
    const z=n-run;if(z>-.53){path([ray(a-.09,z),ray(a+.09,z)],'#192c39',depth(z)*.05);path([ray(a-.093,z),ray(a+.09,z)],ink+'99',1)}
   }
  }
  // The two chevrons point to different routes at the centre. No invented navigation coordinates.
  if(j===2||j===3){
   g.save();const m=.34+.6*smooth(q);g.scale(m,m);
   for(let side of [-1,1]){
    const x=side*135;
    block(x-48,-12,96,26,black);
    for(let k=-40;k<48;k+=19)path([[x+k,-12],[x+k+9*side,0],[x+k,12]],gold,5);
    block(x-20,-17,36,33,'#132d42');str(side===-1?'A':'B',x,8,white,24,'center')
   }
   g.restore()
  }
  const runLane=sat(q/.90);
  let broken=0;
  for(let k=5;k>=0;k--){
   const z=k*1.17+.74-travel;
   const when=.064+k*.153,hit=(runLane-when)/.121;
   const a=[.12,pi-.39,-.1,pi+.32,-.4,pi-.13][k],p=ray(a,Math.max(-.35,z),.79),r=Math.min(72,depth(Math.max(-.35,z))*.17);
   if(hit>=0)broken++;
   if(z<-.38||hit>1)continue;
   if(hit<.35){
    g.save();g.translate(...p);g.rotate(a-.1);g.globalAlpha*=1-smooth(hit/.32);
    glow(0,0,r*2.15,'#ff645778');block(-r*.65,-r*1.04,1.6*r,2.08*r,'#8d3941');
    ring(0,0,r*.68,ink,2,r*1.04);ring(0,0,r*.59,'#ff9683',r*.23,r*.92);
    block(-r*.45,-r*.45,r*.93,r*.9,'#cf6061');ring(0,0,r*.46,white,1.3,r*.63,-1.95,-.6);
    for(const l of [-1,1])block(-r*.32,l*.69*r,.65*r,1.3,'#ffecc9');
    g.restore();
    reticle(...p,r*1.36,gold,ts*.6+k);
    if(hit>-.89&&hit<0){
     const l=sat(1+hit/.89);const start=[-40*dir,170];
     path([edge(start,p,Math.max(0,l-.37)),edge(start,p,l)],ink,2.4);
     path([edge(start,p,Math.max(.0,l-.13)),edge(start,p,l)],white,1.6)
    }
   }
   spark(...p,'#ffc172',hit,.8)
  }
  const open=j===3?smooth((q-.12)/.67):0,r=j===3?78+smooth(q)*65:depth(12)*(1+.55*smooth(q));
  if(!empty)iris(r,open,ts);
  g.restore()
  if(j!==3&&!empty){
   g.save();g.globalAlpha*=alpha;
   const x0=516;
   for(let n=0;n<6;n++)block(x0+n*26,40,20,4,n>=broken?'#eb7872':green);
   str(String(broken)+' / 6',x0+155,32,white,16,'right');
   g.restore()
  }
 }
 function iris(r,u,t){
   // A three-leaf bulkhead: each blade rides its own radial guide. Centre marks interlock.
   glow(0,0,r*1.6,u>.5?'#ff8f7c78':'#97e5ff87');
   for(let k=0;k<3;k++){
    g.save();g.rotate(k*tau/3);
    const w=r*.87,y=r*.5;
    path([[-w*1.17,y*1.17],[0,-r*1.17],[w*1.17,y*1.17]],ink+'96',3.2);
    g.translate(0,u*r*1.02);
    path([[-w,y],[w,y],[0,0]],'#ffc06a',1.65,'#1b303f');
    path([[-w*.78,y*.885],[w*.78,y*.885],[0,.116*r]],ink+'91',1.1,'#0e1d26');
    for(let n=-3;n<=3;n++){
      const x=n*.184*r;path([[x-r*.067,y*.89],[x+r*.04,y*.89],[x+r*.107,y*1.05],[x,y*1.05]],gold,.68,n%2?gold:'#172229')
    }
    path([[-r*.216,y*.56],[r*.21,y*.56]],u>.5?green:red,Math.max(1.35,r*.038));
    g.restore()
   }
   if(u<.68){const z=r*.108;path([[0,-z],[z,0],[0,z],[-z,0]],gold,1.4,'#693433')}
 }
 function bulkhead(q,t){
  // Keep a single vanishing point from Charlie's last bay through the iris.
  // The core already exists behind it. Move through the aperture instead of
  // crossfading the closed gate into an unrelated diagram.
  const open=smooth((q-.166)/.448),thrust=smooth((q-.31)/.69);
  const push=1+.46*smooth(q/.38)+7.45*thrust*thrust;
  const x=mix(365,345,thrust),y=mix(202,208,thrust);
  g.save();g.translate(x,y);g.scale(push,push);g.translate(-365,-202);
  g.globalAlpha*=1-smooth((q-.62)/.35);
  tunnel(1,t,2,1,true);
  g.restore();
  if(open>.0001){
   const hole=1+61*open*push+351*smooth((q-.797)/.197);
   g.save();g.translate(x,y);
   g.beginPath();g.moveTo(0,-hole*1.14);g.lineTo(hole*1.06,hole*.62);g.lineTo(-hole*1.06,hole*.62);g.closePath();g.clip();
   g.clearRect(-730,-410,1460,820);
   g.save();g.translate(-x,-y);backdrop(t);g.restore();
   const grad=g.createRadialGradient(0,0,10,0,0,174*push);
   grad.addColorStop(0,'#152f41');grad.addColorStop(1,'#071421');
   g.globalAlpha*=1-smooth((q-.72)/.28);block(-570,-395,1140,800,grad);g.restore();
   g.save();g.translate(x,y);g.beginPath();
   g.moveTo(0,-hole*1.14);g.lineTo(hole*1.06,hole*.62);g.lineTo(-hole*1.06,hole*.62);g.closePath();g.clip();
   const z=.15+.85*thrust;g.scale(z,z);g.translate(-345,-208);core(0,t,true);
   g.restore()
  }
  if(q<.973){
   g.save();g.translate(x,y);g.scale(push,push);
   g.globalAlpha*=1-smooth((q-.716)/.252);
   iris(63,open,t);g.restore()
  }
  const labels=smooth(q/.12)*(1-smooth((q-.59)/.20));
  if(labels>.01){
   g.save();g.globalAlpha*=labels;
   for(let k=0;k<3;k++){
    const cx=69+k*244,cy=355;
    str('ABC'[k]+'   06 / 06',cx,cy,green,14);
    for(let j=0;j<6;j++)block(cx+j*15,cy+11,11,3,green)
   }
   shadowText(open>.68?cn('内门已开  /  突入','INNER GATE  /  GO'):cn('三路确认  /  18 · 18','CHECK  /  18 · 18'),35,43,green,15);g.restore()
  }
  captionPointer(x,y,mix(0,1,open)>.3?green:gold)
 }
 function core(q,t,beyond=false){
  g.save();const x=345,y=208;g.translate(x,y);
  const z=1+.16*smooth(q*3);g.scale(z,z);
  for(let i=0;i<13;i++){
   const r=84+i*22;
   ring(0,0,r,ink+'28',1,r*.57);
   ring(0,0,r,ink+'64',.85,r*.57,.52+t*.11,1.81+t*.11)
  }
  const turn=q*1.6-.5;
  function ball(x,y,w,h){
   g.save();g.translate(x,y);g.scale(w,h);const gr=g.createRadialGradient(-.29,-.48,0,0,0,1);gr.addColorStop(0,'#ffe7a0');gr.addColorStop(.18,'#ffb081');gr.addColorStop(.67,'#bc4144');gr.addColorStop(1,'#481c28');
   g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,tau);g.fill();g.restore()
  }
  const pylons=Array.from({length:4},(_,j)=>[C(turn+j*pi/2)*157,S(turn+j*pi/2)*48,j]).sort((a,b)=>a[1]-b[1]);
  function component(x,y,k){
   g.save();g.translate(x,y);g.scale(1+y*.004,1+y*.004);
   for(let j=-1;j<=1;j+=2){
    path([[0,j*43],[0,j*93],[-x*.52,j*122-y*.6]],dim,13);path([[0,j*43],[0,j*93],[-x*.52,j*122-y*.6]],ink+'ce',1.4)
   }
   block(-12,-48,24,96,'#181d2a');block(-6,-40,12,80,'#6d3940');
   for(let n=-4;n<=4;n++)ring(0,n*10,14,n%2?gold:ink,2.2,4);
   glow(0,0,34,'#ff49384f');reticle(0,0,24,gold,t*.57+k*.7);
   if(!small)str('0'+(k+1),18,45,gold,13);
   g.restore()
  }
  for(const p of pylons.slice(0,2))component(...p);
  for(let j of [-1,1]){
   block(-45,Math.min(j*170,j*35),90,135,'#101b27');
   for(let k=0;k<12;k++){const h=j*(49+k*11);ring(0,h,61+12*S(k*.6),k%3?dim:ink,k%3?7:2,14)}
   for(let k=-3;k<4;k++)path([[k*12,j*53],[k*12,j*155]],k%2?gold:ink,1.8)
  }
  const alive=1-smooth((q-.635)/.11);
  if(alive>0){g.save();g.globalAlpha*=alive;ball(0,0,50,53);g.restore()}
  for(let u of [-1,1])for(let j=0;j<3;j++)ring(0,u*(27+j*15),74+j*4,j===1?ink:gold,j===1?2.4:1,16);
  for(let j=0;j<12;j++){
   const a=j*tau/12+turn,b=C(a)*70;
   if(S(a)>0)path([[b,-55],[b*.91,-30],[b*.91,30],[b,55]],ink+'aa',j%3?1:5)
  }
  if(alive>0){g.save();g.globalAlpha*=alive;glow(0,0,84+5*S(t*2),'#ff746847');g.restore()}reticle(0,0,67,red,t*.32);
  for(const p of pylons.slice(2))component(...p);
  g.restore();if(beyond)return;g.save();g.globalAlpha*=smooth(q/.118)*(1-smooth((q-.76)/.076));path([[x+42,y-41],[x+134,y-143],[x+288,y-143]],gold,1.5);shadowText(cn('主能源核心','POWER CORE'),x+140,y-155,gold,18);
  shadowText(cn('内部稳定器 × 4','STABILIZERS  × 4'),18,348,ink,17);
  const p=pylons[0];path([[110,317],[122,294],[x+p[0]*z,y+p[1]*z]],ink,.96);g.restore()
 }
 function ground(q,t,labels=1){
  // Vertical relationships are intentional. Pad & ladder at the bottom,
  // a short enclosed vent directly over it and the security room at the landing.
  const rise=smooth((q-.18)/.57),pan=.22-.10*rise;
  const proj=([x,y,z])=>[327+x*.96-z*.42-16*rise,257+pan*x+z*.32-y*.98+23*rise];
  const poly=(a,c,w,f)=>path(a.map(proj),c,w,f);
  const line=(a,b,c,w=1)=>poly([a,b],c,w);
  const box=(x,z,y,w,d,h,roof,lit)=>{
    const A=[x,y,z],B=[x+w,y,z],C=[x+w,y,z+d],D=[x,y,z+d];
    const a=[x,y+h,z],b=[x+w,y+h,z],c=[x+w,y+h,z+d],e=[x,y+h,z+d];
    poly([D,C,c,e],lit,.88,'#102231');poly([B,C,c,b],lit,.88,'#0a1b28');poly([a,b,c,e],lit,1.05,roof)
  };
  const label=(pt,x,y,z,e,color)=>{
   const p=proj(pt);path([p,[p[0]+(p[0]>x?-19:19),y-5],[x,y-5]],color+'af',1.2);
   ring(...p,3,color,1.25);shadowText(cn(z,e),x,y-13,color,15);
  };
  for(let x=-300;x<330;x+=36)line([x,-35,-242],[x,-35,217],dim+'6b');
  for(let z=-204;z<208;z+=36)line([-305,-35,z],[327,-35,z],dim+'6b');
  // Broken service pad, hazard marks, wreck smoke and its recessed outer door.
  box(-256,-52,-18,206,196,16,'#173546',ink+'c4');
  for(let j=0;j<4;j++)line([-247+j*51,0,-43],[-247+j*51,0,130],dim,1.6);
  for(let k=0;k<11;k++)line([-248+k*18,1,138],[-242+k*18,1,131],gold,3);
  for(let j of [-1,1])line([-190+j*33,1,18],[-190+j*33,1,84],ink+'c9',3);
  line([-223,1,49],[-157,1,49],ink+'c9',3);marker(...proj([-184,4,52]),'medium',-.42,ally,1.08);
  for(let n=0;n<22;n++){
   const u=((n*13+t*24)%117)/117;g.save();g.globalAlpha*=1-u;
   glow(...proj([-109+15*S(n+t),14+124*u,91+24*u]),17+28*u,'#faa34c59');g.restore()
  }
  box(-60,-65,-18,111,158,17,'#102834',ink);
  box(-49,-45,0,76,8,165,'#305467',dim);
  for(let x of [-33,-4])line([x,0,5],[x,161,5],gold,3);
  for(let i=0;i<14;i++)line([-33,i*11+5,5],[-4,i*11+5,5],gold,1.7);
  // Immediately adjoining landing with ribs, short ventilation shaft and entry.
  box(4,-37,142,89,56,8,'#193e4d',ink);
  for(let x=8;x<=89;x+=13){
   line([x,150,-37],[x,180,-37],ink+'b0');line([x,180,-37],[x,180,19],ink+'b0');line([x,180,19],[x,150,19],ink+'87')
  }
  box(93,-92,138,188,162,12,'#102e42',ink);
  box(93,-92,150,188,7,51,'#20445a',dim);
  box(274,-89,150,7,146,46,'#193450',dim);
  for(const [z,w] of [[-90,52],[19,50]])box(93,z,150,7,w,44,'#2b5061',dim);
  for(let k=0;k<6;k++)line([103+k*28,151,-83],[103+k*28,151,60],dim,.7);
  for(let j=0;j<4;j++)box(139+j*24,30,151,17,17,16,'#285066',dim);
  box(223,-55,151,30,33,24,'#13504d',green);box(225,-53,175,23,5,17,green,green);
  const points=[[-165,8,49],[-15,8,23],[-15,158,7],[34,160,-7],[108,157,-7],[202,157,-17],[235,184,-44]];
  const times=[0,.22,.5,.60,.73,.88,1];let k=times.findLastIndex(v=>q>=v);k=Math.min(k,5);
  const portion=sat((q-times[k])/(times[k+1]-times[k]));
  const markerNow=proj(edge(points[k],points[k+1],mix(portion,smooth(portion),.48)));
  const way=points.map(proj);dash(way,green+'5c',1.5,-19*t);
  path([...way.slice(0,k+1),markerNow],green,2.6);glow(...markerNow,18,'#68ffc574');ring(...markerNow,5.9,green,3);
  g.save();g.globalAlpha*=labels;
  if(!small){
   label([-215,0,144],42,354,'冒烟平台','LANDING PAD',ink);
   label([-34,71,8],175,142,'爬梯','LADDER',gold);
   label([57,178,-36],281,53,'通风道','VENT',ink);
   label([252,200,-83],546,52,'安保室','SECURITY',white)
  }
  const unlock=smooth((q-.882)/.107);
  g.save();g.globalAlpha*=Math.abs(1-2*unlock);
  label([237,185,-39],486,265+(unlock<.5?-unlock:1-unlock)*9,unlock>=.5?'机库解锁':'安保终端',unlock>=.5?'HANGAR OPEN':'TERMINAL',green);
  g.restore();
  if(unlock>0){
   const [x,y]=proj([237,185,-39]);
   g.globalAlpha*=unlock;
   for(const dir of [-1,1]){const k=x+dir*(6+11*unlock);path([[k,y-10],[k+dir*5,y],[k,y+10]],green,1.5)}
  }
  g.restore();
  captionPointer(markerNow[0],markerNow[1],green)
 }
 function pin(k,p,on,t,hidden=false){
  const [x,y]=p,c=on?gold:ink;
  const edgeFade=smooth(Math.min(x-8,723-x,y-4,404-y)/28);if(!edgeFade)return;
  g.save();g.globalAlpha*=edgeFade;
  if(hidden){g.save();g.globalAlpha*=smooth(-p[2]*4);dash([[x-15,y],[x+15,y]],c,1,-t*4);g.restore()}
  reticle(x,y,on?32:17,c,t*.6);
  const dir=[-1,1,1][k],h=[-1,1,-1][k];
  const tx=Math.max(17,Math.min(637,x+dir*62-35)),ty=Math.max(65,Math.min(335,y+h*(on?84:53)));
  path([[x,y],[tx+37,ty+(h===1?-15:3)]],c,1);
  shadowText((small?'':'GATE  ')+'ABC'[k],tx,ty,c,on?22:17);g.restore()
 }
 // Render with the same clock for chapter navigation, normal playback and review captures.
 // The entrance and exit are parametrized by the live projection of the
 // roof. A single circular cut reveals the next live view. No cached frame
 // or overlapping transparent copy survives scrubbing or a slow device.
 const padCamera=[357,263,148,-1.04,-.66];
 function padAnchor(cx,cy,size,pitch){
  return [cx,cy-.88*C(pitch)*size*4.3/(4.3+.88*S(pitch))]
 }
 function sight(amount,anchor,focus,k,col,s,drawInside){
  if(amount<=0)return;
  if(amount>=1)return drawInside();
  const a=sat(amount),centre=edge(anchor.slice(0,2),[365,205],a);
  const from=edge(focus,[365,205],a);
  const scale=mix(k,1,a);
  const radius=440*a;
  g.save();g.beginPath();g.arc(...centre,radius,0,tau);g.clip();
  g.clearRect(0,0,730,410);
  g.translate(centre[0],centre[1]);g.scale(scale,scale);g.translate(-from[0],-from[1]);
  drawInside();
  g.restore();
  // Keep a leader attached to the point through the change of scale.
  if(pointer)captionPointer(centre[0]+(pointer[0]-from[0])*scale,centre[1]+(pointer[1]-from[1])*scale,pointer[2]);
  g.save();g.globalAlpha*=smooth(a/.045)*smooth((1-a)/.28);
  ring(...centre,radius,col+'bf',1.45);
  ring(...centre,radius+5,col+'70',.7,radius+5,s*.61,s*.61+2.27);
  for(let j=0;j<8;j++){
   const angle=j*pi*.25;
   const at=r=>[centre[0]+C(angle)*r,centre[1]+S(angle)*r];
   path([at(radius+2),at(radius+(j%2?6:10))],col+'bd',1.24)
  }
  g.restore()
 }
 function padChart(a,s,inward){
  // Bias the camera to the smoke on arrival and to the console on exit.
  // The same 3D ladder is visible continuously between the two movements.
  const lens=inward?smooth(a/1.12):1-smooth(a/.74);
  const reveal=inward?smooth((a-.46)/.57):1-smooth(a/.34);
  const walk=inward?sat((a-.80)/4.38):1;
  const focus=inward?[175,246]:[555,112];
  let anchor;
  if(lens===1){ground(walk,s,reveal);return}
  if(inward){
   const [x,y,r,yaw,pitch]=padCamera;
   const z=smooth(a/1.22),size=r+72*z,p=pitch-.25*z;
   const cy=y+95*z;
   station(x,cy,size,yaw+.17*z,p,s,-1,0,false,false);
   anchor=padAnchor(x,cy,size,p);
   if(lens<.12){
    g.save();g.globalAlpha*=1-smooth(lens/.12);
    reticle(...anchor,20,gold,s*.42);glow(...anchor,21,gold+'4a');g.restore()
   }
  }else{
   anchor=plot(10,a/6.6,s,ownClass)
  }
  sight(lens,anchor,focus,inward?1.14:.65,inward?gold:green,s,()=>{
   backdrop(s);
   ground(walk,s,reveal)
  })
 }
 let pointer=null;
 function backdrop(s){
  const limb=g.createRadialGradient(330,188,18,361,206,387);
  limb.addColorStop(0,mono?'#4730148a':'#0942646e');limb.addColorStop(1,'#08162701');
  block(0,0,730,410,limb);
  for(const [x,y,r,a] of mesh.rocks){
   const px=x+C(a+s*.078)*13,py=y+S(a+s*.16)*6;
   if(r<1)block(px,py,r,r,ink+'a0');
   else path([[px-r,py],[px-r*.6,py-r*.64],[px+r*.74,py-r],[px+r,py+r*.38],[px,py+r*.65]],ink+'32',.6,dim+'88')
  }
 }
 function draw(i,u,s){
  g.clearRect(0,0,730,410);g.save();backdrop(s);
  pointer=[364,204,ink];
  if(i===0||i===1||i===8||i>=10){
   if(i===10&&u*6.6<.74)padChart(u*6.6,s,false);
   else plot(i,u,s,ownClass)
  }else if(i===2){
   const k=smooth(u*1.65),yaw=mix(-1.43,-.29,k);
   const ch=station(494-k*145,206+42*k,109+43*k,yaw,mix(-.29,-.75,k),s,-1,0,u||.0001,false);
   g.save();g.globalAlpha*=smooth(u/.08);
   for(const {pt,k}of ch)pin(k,pt,false,s,pt[2]<0);
   g.globalAlpha*=1-smooth((u-.93)/.07);
   shadowText(u>.84?cn('外门已开  /  A  B  C','OUTER GATES OPEN'):cn('攻破装甲  /  实弹 · 导弹','BREACH  /  BALLISTICS'),25,370,u>.84?green:white,16);
   g.restore()
  }else if(i>=3&&i<=5){
   const target=i-3, [a,b]=gates[target],from=target===0?[-.29,-.75]:gates[target-1];
   const move=smooth((u-(target ? .051 : .005))/(target ? .246 : .278)),zoom=smooth((u-.235)/.235),yaw=mix(from[0],a,move),pitch=mix(from[1],b,move);
   const enter=smooth((u-.303)/.167);
   const settle=target?1:smooth(u/.144);
   let aperture=[365,205],previous=[365,205];
   if(enter<1){
    const section=smooth((u-(target ? .057 : 0))/.087)*(1-smooth((u-.16)/.14));
    const ch=station(349+settle,248-36*settle,152-12*settle+168*zoom,yaw,pitch,s,target,section,false,false);
    const weight=(1-smooth((u-.241)/.10))*(target?smooth((u-.038)/.067):1);
    g.save();g.globalAlpha*=weight;
    for(const {pt,k} of ch){
     if(k===target){aperture=pt;captionPointer(pt[0],pt[1],gold)}
     if(k===target-1)previous=pt;
     if(weight>0)pin(k,pt,k===target&&u>.017,s,pt[2]<0)
    }
    if(section>0){g.save();g.globalAlpha*=section;shadowText(cn('纵剖   /   三路独立进入','SECTION  /  3 APPROACHES'),20,368,ink,16);g.restore()}
    g.restore()
   }
   // On the second and third approach the prior live tunnel retracts
   // into its own opening. It never leaves a translucent frame on the rock.
   if(target&&u<.133){
    sight(1-smooth(u/.133),previous,[365,202],.68,ink,s,()=>{
      tunnel(1,s,target-1,1)
    })
   }
   if(enter>0){
    sight(enter,aperture,[365,202],.61,gold,s,()=>{
     tunnel(sat((u-.354)/.638),s,target,1)
    })
   }
   if(u>.438){
    g.save();g.globalAlpha*=smooth((u-.438)/.059)*(1-smooth((u-.92)/.08));
    shadowText(['A','B','C'][target]+cn('   /   冷却单元','   /   COOLING'),25,42,gold,17);
    shadowText(cn('三路并进  /  能量武器','PARALLEL RUNS  /  ENERGY'),25,369,ink,15);
    captionPointer(416,204,ink);g.restore()
   }
  }else if(i===6)bulkhead(u,s);
  else if(i===7){
   const leave=smooth((u-.815)/.185),sc=1-.53*leave;
   if(leave>0)station(351,204,131,.46,-.43,s,-1,0,false,false);
   sight(1-leave,[351,204],[345,208],.59,ally,s,()=>{
    if(leave>0)backdrop(s);
    g.save();g.translate(352,207);g.scale(sc,sc);g.translate(-352,-207);
    core(u,s);g.restore();
    for(let j=0;j<4;j++){
     const a=(u-.12-j*.105)/.16;
     if(a>0&&a<=1){
      const from=j%2?[647,300]:[50,307],b=[345,208];
      path([edge(from,b,Math.max(0,a-.41)),edge(from,b,a)],'#b7edff',2.35)
     }
    }
    spark(345,208,'#ffb675',(u-.60)*2.64,3.39);
    if(u>.7){g.save();g.globalAlpha*=smooth((u-.7)/.27)*.85;glow(346,208,209,'#102531fc');ring(346,208,65+56*smooth((u-.7)/.26),ally,1.3,43);g.restore()}
    if(u>.51){
     g.save();g.globalAlpha*=smooth((u-.51)/.055)*(1-smooth((u-.78)/.065));
     shadowText(cn('宁静号 遭受反击','TRANQUILITY UNDER ATTACK'),42,55,red,16);g.restore()
    }
    captionPointer(345,206,red)
   })
  }else if(i===9)padChart(u*6.7,s,true);
  for(const [x,y,h,v] of [[7,8,1,1],[722,8,-1,1],[7,401,1,-1],[722,401,-1,-1]])
   path([[x,y+17*v],[x,y],[x+20*h,y]],ink+'70',1.12);
  g.restore()
 }
 return (i,u,s)=>{
  if(i===-1){
   g.clearRect(0,0,730,410);station(353,215,143,-.42,-.42,0,-1,0,false,false);return
  }
  draw(i,u,s);
  return pointer
 }
}
function icon(mono){
 const c=document.createElement('canvas');director(c,false,true,mono,'light')(-1,.4,0);return c
}
window.SLStrikeDirector={director,icon};
})();
