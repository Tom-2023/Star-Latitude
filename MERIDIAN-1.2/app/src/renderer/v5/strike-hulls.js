// Original holographic recognition models. Shared Idris deck outline; no game mesh.
// The opposing heavy is an illustration of a Mauler, not a reported contact.
(() => {
 'use strict';
 const {PI:pi,cos:C,sin:S}=Math, cache={};
 const lerp=(x,y,t)=>x+(y-x)*t;
 const bend=(a,b,q)=>a.map((v,i)=>lerp(v,b[i],q));
 function geometry(kind){
  const polys=[],signals=[],jets=[];
  const face=(nodes,tone=2,detail=false,shell=false)=>polys.push([nodes,tone,detail,shell]);
  function fairing(rows,shade=0,flat=false){
   const caps=rows.map(([u,y,z,w,h])=>[[u,y+w*.68,z+h],[u,y+w,z+h*.3],[u,y+w*.97,z-h*.44],[u,y+w*.52,z-h],[u,y-w*.54,z-h],[u,y-w*.97,z-h*.44],[u,y-w,z+h*.3],[u,y-w*.68,z+h]]);
   face(caps[0],3+shade);face(caps.at(-1),2+shade);
   for(let k=1;k<caps.length;k++){
    let a=caps[k-1],b=caps[k];
    for(let j=0;j<8;j++){
     const h=(j+1)%8,z=[4,2,1,0,0,1,3,5][j]+shade;
     const panel=[a[j],b[j],b[h],a[h]];
     face(panel,z,false,true);
     if(!flat&&j===7&&b[7][0]-a[7][0]>7){
      let tile=(u,v)=>bend(bend(a[j],a[h],v),bend(b[j],b[h],v),u).map((x,i)=>i===2?x+.14:x);
      for(const s of [.07,.56])face([tile(.1,s),tile(.85,s),tile(.79,s+.34),tile(.23,s+.36)],z-1,true);
     }
    }
   }
  }
  if(kind==='idris'){
   // The deck register stores stations from bow to stern, plus the mirrored half.
   const profile=typeof SLDeckPlans==='undefined'?[]:[...SLDeckPlans.outline('idris',x=>x,y=>y).matchAll(/([0-9.]+) ([-0-9.]+)/g)].map(m=>[+m[1],+m[2]]).filter(p=>p[1]>0);
   const flank=profile.length?profile:[[0,32],[168,95],[380,142],[490,210],[690,227],[841,215],[955,165],[1000,61]];
   const half=flank.map(([x,w])=>[100-x*.198,w*.178,2.8+S(pi*x/1120)*3.6]);
   const low=half.map(([x,y,z])=>[x*.98,y*.95,-z*.97]);
   for(let s of [-1,1]){
    const sign=([x,y,z])=>[x,s*y,z];
    for(let k=1;k<half.length;k++){
     const A=sign(half[k-1]),B=sign(half[k]);
     face([A,B,sign(low[k]),sign(low[k-1])],k%4===1?3:1);
     face([A,B,[B[0],0,B[2]+1.6],[A[0],0,A[2]+1.6]],k%3===0?5:4);
    }
    fairing([[-97,s*25,0,9,7],[-90,s*27,1,11,9],[-70,s*28,2,10,8],[-64,s*26,2,7,7],[-41,s*24,3,6,4],[-24,s*20,2,2,2]]);
    fairing([[-94,s*9,-1,6,7],[-63,s*9,0,7,7],[-55,s*9,0,6,6]],-1);
    fairing([[-59,s*28,8,6,2],[-26,s*28,7,9,3],[2,s*25,5,8,2],[24,s*17,4,2,1]],0);
    fairing([[4,s*14,5,8,3],[36,s*13,6,8,3],[83,s*9,3,4,3],[92,s*6,3,2,1]],-1);
    for(let a of [-68,-37,-10,23,62]){
     const y=s*(a<0?28:a===23?17:12);
     fairing([[a-3,y,10,3,1.2],[a+2,y,10,3,1.7],[a+4,y,10,1,1]],1,true);
     signals.push([a+2,y,12,1.2]);
    }
    for(let j=0;j<5;j++)signals.push([-84+3.1*j,s*28,11.3,.58]);
    for(let Y of [9,25])jets.push([-97,s*Y,2]);
   }
   fairing([[-96,0,2,7,4],[-77,0,4,13,5],[-40,0,6,13,6],[-16,0,5,12,7],[28,0,4,9,6],[71,0,2,7,4],[101,0,0,5,2]]);
   fairing([[-43,-3,14,4,2],[-32,-3,16,7,5],[-20,-3,14,5,4],[-14,-3,14,3,1]]);
   fairing([[-37,-3,21,3,1.5],[-33,-3,21,9,2.5],[-24,-3,20,8,2],[-22,-3,20,3,1]],1);
   fairing([[13,0,-7,3,3],[94,0,-8,3,2],[112,0,-8,1,1]],1);
   for(let j=-3;j<4;j++)signals.push([-25,2.5*j-3,22.6,.76])
  }else{
   fairing([[-85,0,3,2,2],[-65,0,2,13,9],[-38,0,0,21,12],[-17,0,0,25,17],[9,0,0,26,18],[34,0,1,22,16],[59,0,1,16,11],[80,0,0,9,7],[100,0,0,.2,.2]]);
   // Paired swept armour vanes and a raised vertebral ridge.
   for(let s of [-1,1]){
    fairing([[-105,s*53,20,.28,.2],[-90,s*52,15,2,1.9],[-72,s*49,9,4.5,3.5],[-55,s*45,3,6,5],[-35,s*42,-2,8,6],[-8,s*37,-5,8,7],[17,s*30,-5,7,8],[50,s*18,0,4,5],[67,s*11,0,.6,1]],-1);
    fairing([[-77,s*28,42,.1,.1],[-69,s*29,36,1.6,2],[-49,s*31,25,4,5],[-24,s*31,16,5,7],[5,s*27,9,6,6],[31,s*19,4,4,4],[54,s*14,3,.27,.2]],0);
    fairing([[-73,s*24,-25,.22,.2],[-55,s*22,-19,3,2.5],[-39,s*20,-14,5,4],[-10,s*16,-10,7,5],[34,s*9,-10,4,2],[60,s*5,-10,.3,.2]],0);
    fairing([[14,s*20,6,5,3],[42,s*18,13,5,5],[56,s*17,20,3,3],[69,s*16,32,.3,.16]],1,true);
    for(let j=0;j<6;j++){
     const a=-48+13*j,y=s*(34-j*2.55),h=12+7*S(j*.71);
     fairing([[a-14,y+s*11,h+4,.35,.11],[a,y,h-2,2.3,1.3],[a+7,y-s*10,h-5,.35,1]],1,true);
     signals.push([a,y-s*2,h,1.1]);
    }
    for(let j=0;j<13;j++)signals.push([-67+9.5*j,s*(44-j*2.1),4.6+3*S(j*.59),.5+(j%4)*.24]);
    jets.push([-72,s*6,6]);
   }
   for(let n=0;n<9;n++){
    const u=-58+13*n,h=10+11*S(n*.37);
    fairing([[u-11,0,h+4,1,.46],[u+1,0,h,4,2.4],[u+9,0,h-3,.5,1]],0,true);
   }
   fairing([[41,0,-5,4,5],[81,0,-3,3,4],[114,0,-3,.4,.26]],1,true);
   signals.push([59,0,12,2.3],[85,0,6,1.6],[113,0,-2,1.46]);
  }
  return {polys,signals,jets}
 }
 // Reuse one projected vertex for every adjoining face, as well as one
 // ordering scratch per ship. The secondary index is the original draw
 // order, including exact depth ties. Nothing is baked into a sprite.
 function mobileMesh(body,s,cs,sn,j,zoom,cx,cy,detail){
  if(!body.scratch){
   const points=[],known=new Map(),faces=body.polys.map(([v,h,d,shell],i)=>{
    const p=v.map(a=>{
     if(!known.has(a)){
      const result=[0,0,0]
      points.push({xyz:a,result});known.set(a,result)
     }
     return known.get(a)
    })
    return {p,h,d,shell,i,z:0}
   })
   body.scratch={points,all:faces,plain:faces.filter(f=>!f.d)}
  }
  const scratch=body.scratch;
  for(let k=0;k<scratch.points.length;k++){
   const node=scratch.points[k],p=node.xyz,q=node.result
   const x=p[0]*s-p[1]*j,y=p[0]*j+p[1]*s,r=y*cs+p[2]*sn,m=zoom/(1-r/735)
   q[0]=cx+x*m;q[1]=cy+(y*sn-p[2]*cs)*m;q[2]=r
  }
  const draw=detail?scratch.all:scratch.plain;
  for(let k=0;k<draw.length;k++){
   const f=draw[k],p=f.p
   let z=0;for(let i=0;i<p.length;i++)z+=p[i][2];
   f.z=z/p.length
  }
  draw.sort((a,b)=>a.z-b.z||a.i-b.i)
  return draw
 }
 const railInk=new Map()
 function rail(rgb){
  const key=rgb.join(',')
  let row=railInk.get(key)
  if(!row){
   const base='#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('')
   row=Array.from({length:256},(_,i)=>base+i.toString(16).padStart(2,'0'))
   railInk.set(key,row)
  }
  return row
 }
 function rear(p){
   // Exterior strips around closed fairings have a known winding. Keep
   // silhouettes, cap polygons and any twisted / edge-on panels intact.
   const a=p[0],b=p[1],c=p[2],d=p[3],x=c[0]-a[0],y=c[1]-a[1]
   return (b[0]-a[0])*y-(b[1]-a[1])*x<-.005&&x*(d[1]-a[1])-y*(d[0]-a[0])<-.005
 }
 function render(g,kind,cx,cy,width,heading,pitch,time,amber=false){
  const body=cache[kind]||(cache[kind]=geometry(kind)),A=kind==='idris',
    rgb=A?(amber?[135,193,255]:[80,177,248]):[255,85,78],bright=A?'#c2f5ff':'#ffbaa1',
    zoom=width/214,s=C(heading),j=S(heading),sn=S(pitch),cs=C(pitch);
  const project=([x,y,z])=>{
   const x1=x*s-y*j,z1=x*j+y*s,r=z1*cs+z*sn,mag=zoom/(1-r/735);
   return [cx+x1*mag,cy+(z1*sn-z*cs)*mag,r]
  };
  g.save();g.lineJoin='round';g.lineCap='round';
  const fog=g.createRadialGradient(cx,cy,0,cx,cy,width*.62);fog.addColorStop(0,'rgba('+rgb+',.24)');fog.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=fog;g.fillRect(cx-width*.7,cy-width*.56,width*1.4,width*1.12);
  for(const p of body.jets){
   const a=project(p),b=project([p[0]-23-2*S(time*4),p[1],p[2]]);
   const flame=g.createLinearGradient(a[0],a[1],b[0],b[1]);flame.addColorStop(0,bright);flame.addColorStop(.23,'rgba('+rgb+',.39)');flame.addColorStop(1,'rgba('+rgb+',0)');
   g.strokeStyle=flame;g.lineWidth=3.1*zoom;g.beginPath();g.moveTo(...a.slice(0,2));g.lineTo(...b.slice(0,2));g.stroke()
  }
  const mobile=window.latitudeUnit==='phone'||!window.latitudeUnit&&window.document?.body?.dataset.device==='mobile'
  const draw=mobile?mobileMesh(body,s,cs,sn,j,zoom,cx,cy,width>119):body.polys.filter(([,h,d])=>!d||width>119).map(([v,h,d])=>{
   const p=v.map(project);return {p,h,d,z:p.reduce((s,n)=>s+n[2],0)/p.length}
  }).sort((a,b)=>a.z-b.z);
  const surf=[...Array(9)].map((_,i)=>'rgb('+rgb.map((c,j)=>Math.round(c*(.046+i*.068)+[4,12,23][j])).join(',')+')');
  const edge=width>153?.61:.49;
  g.lineWidth=width>155?.68:.54;
  const mobileInk=mobile?rail(rgb):null,solid=mobile&&g.globalAlpha>=.999
  for(const {p,h,d,z,shell} of draw){
   if(solid&&shell&&rear(p))continue
   g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let k=1;k<p.length;k++)g.lineTo(p[k][0],p[k][1]);g.closePath();
   g.fillStyle=surf[Math.max(0,h+1)];g.fill();
   const a=d?.39:edge+Math.min(.27,z*.002)
   g.strokeStyle=mobile?mobileInk[Math.round(a*255)]:'rgba('+rgb+','+a+')';g.stroke()
  }
  const pass=((time*.23)%1)*246-117;
  for(let [x,y,z,r]of body.signals){
   const [X,Y]=project([x,y,z]),w=r*zoom;
   g.fillStyle=Math.abs(pass-x)<27?bright:A?'#70e7ff':'#ff885b';
   g.beginPath();g.arc(X,Y,Math.max(.41,w),0,pi*2);g.fill()
  }
  if(width>133){
   g.save();const spot=project([pass,0,12]);
   g.beginPath();
   for(const {p}of draw){
    if(mobile){
     const left=spot[0]-24,right=spot[0]+11;
     let lo=p[0][0],hi=lo;
     for(let k=1;k<p.length;k++){if(p[k][0]<lo)lo=p[k][0];if(p[k][0]>hi)hi=p[k][0]}
     if(hi<left||lo>right)continue
    }
    g.moveTo(p[0][0],p[0][1]);for(let k=1;k<p.length;k++)g.lineTo(p[k][0],p[k][1]);g.closePath()}
   g.clip();
   const bar=g.createLinearGradient(spot[0]-23,0,spot[0]+9,0);bar.addColorStop(0,'rgba('+rgb+',0)');bar.addColorStop(.73,'rgba('+rgb+',.17)');bar.addColorStop(.78,'rgba('+rgb+',.5)');bar.addColorStop(1,'rgba('+rgb+',0)');
   g.fillStyle=bar;g.fillRect(spot[0]-23,cy-width*.48,33,width*.96);
   g.restore()
  }
  g.restore()
 }
 window.SLRecognition={render}
})();
