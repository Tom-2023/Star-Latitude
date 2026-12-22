// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const RecoveryRange=(()=>{
 const points=typeof RecoveryCentres!=='undefined'?RecoveryCentres:require('./recovery-centres.js');
 const radii=Object.freeze({1:750000000,2:8000,3:50});
 const systems={stanton:['斯坦顿','Stanton'],pyro:['派罗','Pyro'],nyx:['尼克斯','Nyx']};
 const threshold=s=>radii[Number(s)];
 const valid=c=>c&&Object.hasOwn(systems,c.sys)&&Array.isArray(c.km)&&c.km.length===3&&c.km.every(Number.isFinite);
 const site=(sys,name)=>points.find(x=>x.sys===sys&&x.name===name);
 function coverage(center,tier){
  const radius=threshold(tier);
  if(!valid(center)||!radius)return [];
  return points.filter(p=>p.sys===center.sys&&p.type!=='star'&&valid(p)).map(p=>{
   const delta=p.km.map((v,i)=>v-center.km[i]),d=Math.hypot(...delta);
   const error=p===center?0:(center.err||0)+(p.err||0);
   const near=p.r===null?null:Math.abs(d-p.r),far=p.r===null?null:d+p.r;
   const status=near===null?'unknown':far+error<=radius?'full':near-error>radius?'out':near+error<=radius&&far-error>radius?'part':'edge';
   return {...p,delta,d,near,far,status};
  }).sort((a,b)=>(a.near??Infinity)-(b.near??Infinity));
 }
 const dist=n=>n>=1000000?+(n/1000000).toFixed(3)+' Gm':n>=10000?Math.round(n).toLocaleString('en-US')+' km':+n.toFixed(1)+' km';
 const text=(o,en)=>en||!o.zh?o.name:o.zh;
 const escape=x=>String(x||'').replace(/[&<>"']/g,n=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[n]));
 function chart(center,tier,scope,en){
  if(!valid(center)||!threshold(tier))return '';
  const r=threshold(tier),all=coverage(center,tier),sys=scope==='system';
  const celestial=all.filter(q=>['planet','moon','minor'].includes(q.type));
  const world=celestial.filter(z=>z.type!=='moon');
  const ref=sys?[0,0,0]:center.km;
  const scale=sys?Math.max(10,...world.concat([center]).map(q=>Math.max(Math.abs(q.km[0])/229,Math.abs(q.km[1])/127))):r/119;
  const project=p=>[305+(p[0]-ref[0])/scale,165-(p[1]-ref[1])/scale];
  const [cx,cy]=project(center.km),rad=r/scale;
  const atom=(s,x,y,fill='#a8c9d8',anchor='start',size=13)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'">'+escape(s)+'</text>';
  const ring=(x,y,r,c,w,a='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" '+a+'/>';
  let grid='',marks='',labels='',emphasis='';
  const placed=[];
  const label=(s,x,y,c)=>{
   let w=Math.min(174,Array.from(s).reduce((n,a)=>n+(/[\u3000-\u9fff]/.test(a)?15:8),0)+5);
   for(const off of [[10,-6],[10,18],[-w-10,-6],[-w-10,18],[8,-25],[-w-6,-25],[8,36]]){
    const a=x+off[0],b=y+off[1];
    if(a<6||a+w>605||b<26||b>297||placed.some(([u,v,t])=>u<a+w&&u+t>a&&Math.abs(v-b)<18))continue;
    placed.push([a,b,w]);
    labels+=atom(s,a,b,c,'start',14);break;
   }
  };
  for(let j=1;j<=4;j++)grid+=ring(305,165,j*36,'#344e5a',.72,'stroke-dasharray="3 5"');
  for(const a of [0,45,90,135])grid+='<path d="M-41 165H651" transform="rotate('+a+' 305 165)" stroke="#284553" stroke-width=".7"/>';
  if(sys){
   for(const body of world){
    const [x,y]=project(body.km);
    grid+=ring(305,165,Math.hypot(x-305,y-165),'#305361',.6);
   }
   marks+='<circle cx="305" cy="165" r="4" fill="#ffbf79"/>';
   label(systems[center.sys][+!!en],305,165,'#ffdba1');
  }
  if(rad>1220)emphasis+='<rect width="610" height="321" fill="#46d9a1" fill-opacity=".07"/>';
  else if(rad>=.6)emphasis+=ring(cx,cy,rad,'#6ef9cb',1.75,'fill="#3af0b4" fill-opacity=".09" stroke-dasharray="7 3"');
  if(!sys){
   // A plane through the selected point, intersecting each body's reference sphere.
   for(const q of celestial){
    if(!q.r||Math.abs(q.delta[2])>=q.r)continue;
    const cr=Math.sqrt(q.r*q.r-q.delta[2]*q.delta[2])/scale;
    const [x,y]=project(q.km);
    if(x+cr<-2||y+cr<-2||x-cr>612||y-cr>323)continue;
    marks+=ring(x,y,cr,'#81a8c8',1.35,'fill="#91bee3" fill-opacity=".12"');
    const a=Math.atan2(cy-y,cx-x);
    if(cr>8)label(text(q,en),x+(cr-12)*Math.cos(a),y+(cr-12)*Math.sin(a),'#b9d8eb')
   }
  }
  const toShow=sys?world:all.filter(q=>q.type==='port'&&q.name!==center.name&&q.d<r*1.8);
  for(const q of toShow){
   const [x,y]=project(q.km),c=({full:'#85f9ca',part:'#ffbe79',out:'#829bad',edge:'#ffcd98',unknown:'#899fac'})[q.status];
   if(x<3||x>607||y<4||y>310)continue;
   marks+='<circle cx="'+x+'" cy="'+y+'" r="'+(sys?4:3.2)+'" fill="'+c+'"/>';
   label(text(q,en),x,y,c);
  }
  marks+='<path transform="translate('+cx+' '+cy+')" d="M0-9L8 6L0 3L-8 6Z" fill="#fff" stroke="#031c28" stroke-width="1.7"/>';
  if(sys||center.type==='port')label(text(center,en),cx,cy,'#fff');
  if(sys&&rad<1.3)marks+=ring(cx,cy,9,'#67edca',1,'stroke-dasharray="2 2"');
  const disclaimer=sys?(rad>1220?(en?'RADIUS BEYOND VIEW':'半径超出视野'):rad<1.3?(en?'RADIUS < 1 PX · MARKER ONLY':'范围小于显示精度 · 仅标中心'):(en?'XY PROJECTION':'星系俯视投影')):(en?'SECTION THROUGH CENTRE':'以参考点为中心的截面');
  const bar=Math.pow(10,Math.floor(Math.log10(scale*90))),unit=bar/scale<25?bar*5:bar,n=unit/scale;
  return '<svg class="sl-orbit" viewBox="0 0 610 324" role="img" aria-label="'+escape(disclaimer)+'"><g fill="none">'+grid+emphasis+marks+'</g><g>'+labels+'</g>'+atom(disclaimer,15,20,'#a6ccda')+atom('T'+tier+'  /  '+dist(r),595,20,'#8af6d4','end',14)+'<path d="M15 303v6h'+n+'v-6" fill="none" stroke="#8fb4c3"/>'+atom(dist(unit),22+n,312)+atom(sys?'XY':'ΔZ = 0',595,312,'#8dbdce','end')+'</svg>';
 }
 return {points,radii,systems,site,coverage,dist,valid,chart};
})();
if(typeof module!=='undefined')module.exports=RecoveryRange;