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
 return {tris,rocks}
};
const mesh=stationMesh();
function director(canvas,en,small,mono,ownClass="light"){
 const g=canvas.getContext('2d',{alpha:true}),ratio=small?1.25:2;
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
  const points={
   heavy:[[-38,-10],[-18,-11],[-13,-7],[23,-7],[40,0],[23,7],[-13,7],[-18,11],[-38,10],[-30,0]],
   medium:[[-22,-8],[-12,-10],[13,-6],[24,0],[13,6],[-12,10],[-22,8],[-17,0]],
   light:[[-12,-11],[15,0],[-12,11],[-6,0]],
   self:[[-11,-10],[16,0],[-11,10],[-5,0]],
   hostile:[[11,0],[-8,8],[-8,-8]]
  }[type];
  if(type==='hostile')glow(0,0,21,red+'36');
  path(points,col,1.8,type==='self'?green:type==='hostile'?'#471f2b':black);
  if(type==='heavy'){path([[-23,-4],[12,-4],[27,0],[12,4],[-23,4]],col,1.1,col+'62');for(let xx=-24;xx<13;xx+=7)block(xx,-3,2,6,col)}
  if(type==='medium')path([[-12,-6],[-12,6],[9,3],[9,-3]],col,1.2,col+'79');
  if(type==='self'){ring(0,0,20,green,1.3,20,.9,5.5);block(0,-1,6,2,black)}
  if(type==='hostile')block(-2,-1.5,3,3,col);
  g.restore()
 }
 const edge=(a,b,q)=>a.map((v,i)=>mix(v,b[i],q));
 function bez(a,b,c,d,f){
  const ab=edge(a,b,f),bc=edge(b,c,f),cd=edge(c,d,f);
  return edge(edge(ab,bc,f),edge(bc,cd,f),f)
 }
 function plot(i,q,t,ownClass){
  const rescue=i===1,reinforce=i===7,evac=i===9,entry=i===0;
  const angle=entry?-.63+.27*q:rescue?-.36+.25*q:reinforce?.36-.36*q:-.42+.48*q;
  const a=C(angle),b=S(angle),el=.52+.09*C(t*.46),scale=entry?.67+.34*smooth(q*1.28):1.01;
  const cam=([x,y,z])=>{const X=x*a+z*b,Z=z*a-x*b,near=1/(1-(Z*.86+y*.34)/1100);return[365+X*near*scale,211+(Z*el-y)*near*scale,near]};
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
  grid();
  const idris=[-89,36,-4],target=[165,23,-48];
  const origin=[-241,52,176],ids=cam(idris),spot=cam(target),zero=cam([0,0,0]);
  const f=entry?smooth((q-.27)/.73):rescue?1+q:2;
  const home=u=>bez([158,23,-49],[99,34,-21],[-35,38,122],[-224,70,25],u);
  const inbound=(u,k)=>bez([283+49*k,79+k*21,-190+13*k],[126+k*22,9,-219],[-226,51,-119],[-141+k*27,67,63],u);
  const arrival=u=>u<1?bez(origin,[-258,82,84],[-280,78,-137],[-168,48,-121],u):bez([-168,48,-121],[44,97,-120],[89,28,127],[40,36,82],u-1);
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
  function bearing(pos,txt,sub,dx,dy,c){
   const end=[pos[0]+dx,pos[1]+dy],w=dx<0?105:102;
   const tx=Math.min(588,Math.max(24,end[0]-(dx<0?w:0)));
   path([pos,end,[tx+(dx>0?w:0),end[1]]],c,1);
   shadowText(txt,tx,end[1]-7,c,small?21:16);
   if(sub&&!small)str(sub,tx,end[1]+17,c,12)
  }
  // Same spatial datum for the contact plot and the transition to the relay pass.
  const push=rescue?smooth((q-.76)/.24):0;
  const rx=mix(spot[0],494,push),ry=mix(spot[1],206,push);
  const mag=mix(58*scale,109,push);
  station(rx,ry,mag,mix(-1.17+angle,-1.43,push),-.29,t,-1,0,false,false);
  g.save();g.globalAlpha*=1-push;
  ring(spot[0],spot[1],mag+26,gold+'77',.94,(mag+26)*.56);
  bearing(spot,cn('QV 采掘站','QV STATION'),'SHATTERED BLADE',38,-70,gold);
  const protectedQ=evac?smooth(q/.54):0;
  if(evac){
   const p=home(protectedQ);
   route(home,0,1,gold+'99');
   if(q<.58){unit(p,'medium',face(home,protectedQ),gold,.96);reticle(...cam(p).slice(0,2),28,gold,t*.22);bearing(cam(p),cn('获救飞行员','ESCORT'),'FREELANCER',-22,-59,gold)}
   jump(home(1),gold,(q-.495)/.14)
  }
  unit(idris,'heavy',-.13+angle*.35,blue,1.17);reticle(ids[0],ids[1],53,ally+'b3',t*.26);
  bearing(ids,cn('宁静号 · 伊德里斯','TRANQUILITY'),'IDRIS    /    REPAIR  +  REARM',-64,-74,ally);
  const redPts=[];
  const qty=reinforce?11:evac?5:8;
  for(let j=0;j<qty;j++){
   if(rescue&&q>.19+j*.073)continue;
   if(evac&&q>.28+j*.076)continue;
   const flank=j%2===0?1:-1,a=t*(.39+(.051*(j%4)))+j*tau/qty,
    pre=reinforce?sat(q*1.35-j*.049):1;
   if(pre<=0)continue;
   const orbit=u=>[idris[0]+(82+12*(j%3))*C(u),27+28*S(u*.67+j),idris[2]+(75+12*(j%4))*S(u)];
   const fn=reinforce?(u=>bez([210-j*33,33+j*2,-171-21*flank],[270-j*14,78,-93],[80-22*j,4,42],orbit(a),u)):
    evac?(u=>plus(home(Math.max(.02,protectedQ-.105)),[101*C(u),44*S(u),89*S(u)],1)):orbit;
   const u=reinforce?pre:a;
   const p=fn(u);redPts.push(p);
   if(reinforce){jump(fn(0),red,pre*5);route(fn,Math.max(0,u-.17),u,red+'98',false)}
   else route(fn,u-.25,u,red+'88',false);
   const type=j%7===2?'heavy':j%4===1?'medium':'hostile';
   unit(p,type,face(fn,u),red,type==='heavy'?.58:type==='medium'?.67:.73);
   if((j%2===0||j===3)&&(!reinforce||pre>.35))volley(p,evac?home(protectedQ):idris,(t*1.24+j*.43)%1,red);
   if(rescue)jump(p,gold,(q-.15-j*.073)/.067)
  }
  for(let j=0;j<4;j++){
    const e=evac?smooth((q-.08-j*.025)/.58):0;
    const arc=a=>[idris[0]+119*C(a),33+29*C(a*2),idris[2]+(115+j*7)*S(a)],u=t*.6+j*tau/4;
    const fly=evac?(n=>plus(home(n),[29*C(u*2),12*(j-1),57*S(u)],1)):arc;
    const p=fly(evac?e:u);
    if(evac&&q>.72+j*.045){jump(p,ally,(q-.72-j*.045)/.1);continue}
    route(fly,evac?Math.max(0,e-.11):u-.44,evac?e:u,ally+'93',false);
    unit(p,j===1?'medium':'light',face(fly,evac?e:u),ally,j===1?.64:.75);
    if((!entry||q>.55)&&redPts.length>0&&j%2===0)volley(p,redPts[j%redPts.length],(t*1.42+j*.24)%1,ally)
  }
  let player=arrival(f),heading=face(arrival,f);
  if(evac){
   const u=smooth((q-.27)/.56);player=plus(home(u),[0,4,39],1);heading=face(home,u);jump(player,green,(q-.802)/.116);
  }else if(reinforce){
   player=[-32+81*C(t*.94),20+14*S(t),114*S(t*.94)];heading=t*.94+1.57
  }else{
   route(arrival,f,2,green+'8b');route(arrival,Math.max(0,f-.29),f,green+'be',false);
   if(rescue&&redPts.length)volley(player,redPts.at(-1),(t*1.56)%1,green)
  }
  if(!evac||q<.84){
    unit(player,ownClass,heading,green,ownClass==='heavy'?.94:1);
    const [xx,yy]=cam(player);reticle(xx,yy,ownClass==='heavy'?40:26,green,.15*t);
    if(entry||reinforce)shadowText(cn('本舰','YOU'),xx-18,yy+32,green,16)
  }
  if(!small){
   block(14,356,698,38,'#081420de');
   for(const [k,ship,c,label] of [[0,'heavy',blue,cn('大型舰','CAPITAL')],[1,'medium',ally,cn('中型舰','MEDIUM')],[2,'light',ally,cn('战机','FIGHTER')],[3,ownClass,green,cn('本舰','YOU')],[4,'hostile',red,cn('敌方','HOSTILE')],[5,'medium',gold,cn('护送目标','ESCORT')]]){
    const xx=43+113*k;marker(xx,375,ship,0,c,ship==='heavy'?.49:ship==='medium'?.63:.74);str(label,xx+25,380,c,en?12:14)
   }
  }
  if(reinforce)shadowText(cn('敌方增援  /  外圈拦截','HOSTILES   /   INTERCEPT'),26,40,red,17);
  if(evac&&q>.59)shadowText(cn('目标已脱离　/　编队返航','VIP CLEAR  /  RTB'),23,40,green,17);
  if(entry)shadowText(cn('尼克斯　/　接敌前态势','NYX   /   CONTACT PLOT'),21,39,ink,16);
  g.restore()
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
  function gate(k){
   const [a,b]=gates[k],f=vec(a,b),X=[C(a),0,-S(a)],Y=vec(a,b+pi/2);
   const loc=(r,x=0,y=0)=>plus(plus(f.map(q=>q*r),X,x),Y,y);
   const p=(...args)=>proj(loc(...args)),lip=p(1.31),color=k===selected?'#ffd474':'#d6ad59';
   const cross=(r,w)=>loop(loc(r),f,X,Y,w,24);
   const near=lip[2]>0,spoke=near?1:-1;
   g.save();if(k!==selected&&selected>=0)g.globalAlpha*=.72;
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
    glow(lip[0],lip[1],13,ink+'66')
   }
   g.restore();
  }
  const ch=gates.map(([a,b],k)=>({k,pt:proj(vec(a,b).map(q=>q*1.35))})).sort((a,b)=>a.pt[2]-b.pt[2]);
  for(const {pt,k}of ch)if(pt[2]<0)gate(k);
  const tris=[];
  for(const face of mesh.tris){
   const d=proj(face.mid)[2];
   if(d<-.13)continue;
   tris.push([d,face])
  }
  tris.sort((a,b)=>a[0]-b[0]);
  g.save();g.lineJoin='round';
  for(const [d,{tri,lum,mid}]of tris){
   const x=mid[0],y=mid[1],z=mid[2],v=Math.round(lum*(.64+.31*d)),surface=mono?'rgb('+v*1.65+','+v*1.3+','+(.75*v)+')':'rgb('+v*.68+','+(v*1.35+6)+','+(v*1.52+13)+')';
   if(cut>.01&&Math.abs(y)<cut*.5&&d>0)continue;
   const coords=tri.map(proj);path(coords,ink+'32',.8,surface);
   if(lum>43){const [a,b,c]=coords;path([a,[b[0]*.62+a[0]*.38,b[1]*.62+a[1]*.38],c],ink+'59',.52,ink+'0c')}
  }
  g.restore();
  if(cut>.08){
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
  for(let j=0;j<6;j++){
   const a=tau*j/6,pt=proj(polar(a,.45,-.84)),tt=proj(polar(a,.25,-.9));
   path([pt,tt],gold,3);block(pt[0]-4,pt[1]-4,8,8,showRelays?gold:dim);
   if(showRelays){ring(pt[0],pt[1],9+2*S(ts*4+j),gold,1.5);glow(pt[0],pt[1],14,gold+'7a')}
  }
  line([0,-.81,0],[0,-1.15,0],dim,6);line([0,-.96,0],[0,-1.28,0],ink,1.1);
  for(const {pt,k}of ch)if(pt[2]>=0)gate(k);
  if(showRelays){
   const tx=Math.min(637,Math.max(18,roof[0]+56));path([[roof[0],roof[1]],[tx,47],[tx+79,47]],gold,1.5);
   shadowText(cn('供电中继','PWR RELAY'),tx,39,gold,17)
  }
  if(showName){path([[cx+8,cy-15],[cx+76,64],[cx+149,64]],gold,1.45);shadowText(cn('QV 采掘站','QV STATION'),cx+58,56,gold,17)}
  return ch
 }
 function tunnel(q,ts,j,alpha){
  const dir=j===1?-1:1;
  g.save();g.globalAlpha*=alpha;
  const fx=365+dir*38*S(3.1*q+.7*j),fy=202+22*C(3.4*q+j);
  const rect=g.createRadialGradient(fx,fy,3,fx,fy,460);
  rect.addColorStop(0,'#5996b4');rect.addColorStop(.3,'#183750');rect.addColorStop(1,'#060f17');
  block(0,0,730,410,rect);
  g.translate(fx,fy);g.rotate(.046*S(q*4+j*.71));
  const portal=(r,z)=>oct(r,24).map(([x,y])=>[x,y*.9]);
  const depth=z=>342/(1+z*.62);
  const ray=(angle,z,p=1)=>[p*depth(z)*C(angle),.9*p*depth(z)*S(angle)];
  const travel=q*6.25,run=travel%1;
  // Receding pressure rings, maintenance tracks and long pipes share one vanishing point.
  for(let n=0;n<24;n++){
    const a=n*tau/24;
    path([ray(a,0,1.52),ray(a,14),ray(a+tau/24,14),ray(a+tau/24,0,1.52)],ink+'20',1,n%2?'#152937':'#101c2b')
  }
  for(let n=16;n>=0;n--){
   const z=n-run;if(z<-.57)continue;
   const r=depth(z);path(portal(r),ink+'45',.75);
   if(n%2||n===0){ring(0,0,r,black,.068*r,.9*r);ring(0,0,r,ink+'7d',1,.91*r)}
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
  for(let k=5;k>=0;k--){
   const z=k*1.38+.7-travel;if(z<-.4)continue;
   const a=[.12,pi-.39,-.1,pi+.32,-.4,pi-.13][k],p=ray(a,z,.79),r=depth(z)*.17;
   g.save();g.translate(p[0],p[1]);g.rotate(a-.1);
   glow(0,0,r*2.15,'#ff645778');block(-r*.65,-r*1.04,1.6*r,2.08*r,'#8d3941');
   ring(0,0,r*.68,ink,2,r*1.04);ring(0,0,r*.59,'#ff9683',r*.23,r*.92);
   block(-r*.45,-r*.45,r*.93,r*.9,'#cf6061');ring(0,0,r*.46,white,1.3,r*.63,-1.95,-.6);
   g.restore();reticle(...p,r*1.36,gold,ts*.6+k);
  }
  const open=smooth((q-.67)/.33),r=depth(12)*(1+open*2.65);
  for(let k=0;k<3;k++){
   g.save();g.rotate(k*tau/3);g.translate(0,r*.56+open*53);
   path([[-r*.885,0],[r*.885,0],[0,-r*.53]],gold,2,'#0a1d29');
   for(let i=-2;i<3;i++)path([[r*.26*i,0],[r*.23*i+.085*r,-r*.1]],gold,3);
   g.restore()
  }
  glow(0,0,64+open*86,open>.6?'#ff815fa8':'#97e5ff96');
  g.restore()
 }
 function core(q,t){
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
  ball(0,0,50,53);
  for(let u of [-1,1])for(let j=0;j<3;j++)ring(0,u*(27+j*15),74+j*4,j===1?ink:gold,j===1?2.4:1,16);
  for(let j=0;j<12;j++){
   const a=j*tau/12+turn,b=C(a)*70;
   if(S(a)>0)path([[b,-55],[b*.91,-30],[b*.91,30],[b,55]],ink+'aa',j%3?1:5)
  }
  glow(0,0,84+5*S(t*2),'#ff746847');reticle(0,0,67,red,t*.32);
  for(const p of pylons.slice(2))component(...p);
  g.restore();path([[x+42,y-41],[x+134,y-143],[x+288,y-143]],gold,1.5);shadowText(cn('主能源核心','POWER CORE'),x+140,y-155,gold,18);
  shadowText(cn('内部稳定器 × 4','STABILIZERS  × 4'),18,348,ink,17);
  const p=pylons[0];path([[110,317],[122,294],[x+p[0]*z,y+p[1]*z]],ink,.96)
 }
 function ground(q,t){
  const pass=smooth(q*1.27);g.save();g.translate(329,220);g.transform(1,.17,-.38,.71,0,0);
  for(let i=-4;i<5;i++)path([[-258,i*50],[311,i*50]],dim,.8);
  const slab=(x,y,w,h,title)=>{
   for(let j=16;j>=0;j-=4)path([[x,y+j],[x+w,y+j],[x+w,y+h+j],[x,y+h+j]],j?dim:ink,1.6,j?'#0c1722':'#173445');
   str(title,x+16,y+28,white,18);
  };
  slab(-242,-11,211,186,cn('冒烟平台','LANDING PAD'));slab(-51,-131,138,52,cn('通风道','VENT'));slab(90,-183,177,131,cn('安保室','SECURITY'));
  for(let i=0;i<24;i++)glow(-147+23*S(i*18+t),75-((i*13+t*29)%145),46,'#df915230');
  marker(-159,100,'medium',-.75,ally,1.25);
  path([[-24,49],[-24,-92]],gold,2);path([[-2,49],[-2,-92]],gold,2);
  for(let i=0;i<10;i++)path([[-24,48-14*i],[-2,48-14*i]],gold,2);
  str(cn('爬梯','LADDER'),8,14,gold,18);
  block(189,-138,49,44,black);block(194,-131,37,23,green+'b5');
  let pts=[[-129,93],[-12,77],[-12,-105],[100,-105],[202,-112]];
  dash(pts,green,2.6,-25*t);const idx=Math.min(3,Math.floor(pass*4)),a=pts[idx],b=pts[idx+1];marker(mix(a[0],b[0],pass*4-idx),mix(a[1],b[1],pass*4-idx),'self',Math.atan2(b[1]-a[1],b[0]-a[0]),green,.83);
  g.restore();shadowText(cn('终端授权  /  解除封锁','TERMINAL  /  OVERRIDE'),426,68,green,17)
 }
 function pin(k,p,on,t,hidden=false){
  const [x,y]=p,c=on?gold:ink;
  if(x<15||x>728||y<9||y>403)return;
  if(hidden)dash([[x-15,y],[x+15,y]],c,1,-t*4);
  reticle(x,y,on?32:17,c,t*.6);
  const dir=x<367?-1:1,h=y<180?1:-1;
  const tx=Math.max(17,Math.min(637,x+dir*62-35)),ty=Math.max(65,Math.min(335,y+h*(on?84:53)));
  path([[x,y],[tx+37,ty+(h===1?-15:3)]],c,1);
  shadowText((small?'':'GATE  ')+'ABC'[k],tx,ty,c,on?22:17)
 }
 return (i,u,s)=>{
  g.clearRect(0,0,730,410);g.save();
  for(const [x,y,r,a]of mesh.rocks){
   const px=x+C(a+s*.078)*13,py=y+S(a+s*.16)*6;
   if(r<1)block(px,py,r,r,ink+'a0');
   else path([[px-r,py],[px-r*.6,py-r*.64],[px+r*.74,py-r],[px+r,py+r*.38],[px,py+r*.65]],ink+'32',.6,dim+'88')
  }
  const stage=i;
  if(i===0||i===1||i===7||i===9){
   plot(i,u,s,ownClass)
  }else{
  i=i===8?6:i-1;
  const target=i>=2&&i<=4?i-2:-1;
  if(i===1){
   const k=smooth(u*1.65),yaw=mix(-1.43,-.29,k);
   const ch=station(494-k*145,206+42*k,109+43*k,yaw,mix(-.29,-.75,k),s,-1,0,true,false);
   for(const {pt,k}of ch)pin(k,pt,false,s,pt[2]<0);
   shadowText(cn('压制外防  /  实弹 · 导弹','BREACH  /  BALLISTIC'),19,368,white,17)
  }else if(target!==-1){
   const [a,b]=gates[target],from=target===0?[-.29,-.75]:gates[target-1];
   const move=smooth((u-.025)/.31),zoom=smooth((u-.28)/.24),yaw=mix(from[0],a,move),pitch=mix(from[1],b,move);
   if(u<.56){
    const section=smooth(u/.067)*(1-smooth((u-.22)/.13));
    const ch=station(350,212,143+115*zoom,yaw,pitch,s,target,section,false,false);
    for(const {k,pt}of ch)if(k===target||u<.24)pin(k,pt,k===target,s,pt[2]<0);
    if(section>.1)shadowText(cn('纵剖   /   三路独立进入','SECTION  /  3 APPROACHES'),20,368,ink,17)
   }
   const inward=smooth((u-.418)/.13);
   if(inward>0)tunnel(sat((u-.428)/.55),s,target,inward);
   if(u>.54){
    shadowText(['A','B','C'][target]+cn('   /   冷却装置 × 6','   /   COOLING × 6'),21,42,gold,18);
    shadowText(target===2?cn('三角内门 · 核心入口','INNER GATE   /   CORE'):cn('检查两壁 · 留意畸变','BOTH WALLS  /  DISTORTION'),20,369,ink,17)
   }
  }else if(i===5){
   const slide=smooth(u/.24);
   g.save();g.globalAlpha*=slide;core(u,s);g.restore();
   if(slide<1)tunnel(1,s,3,1-slide)
  }else if(i===6)ground(u,s);
  }
  // Thin scan and corner ticks define the image gate, not a flash.
  for(const [x,y,h,v] of [[7,8,1,1],[722,8,-1,1],[7,401,1,-1],[722,401,-1,-1]]){
   path([[x,y+17*v],[x,y],[x+20*h,y]],ink+'a1',1.65)
  }
  g.restore()
 }
}
window.SLStrikeDirector={director};
})();
