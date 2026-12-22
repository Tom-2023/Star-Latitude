// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Original instrument graphics. Deterministic survey positions in GM. No text
// from the game enters SVG markup. A changing telemetry frame moves only the cursor.
const SectorChart=(()=>{
 const systems={
  stanton:{zh:'斯坦顿',en:'Stanton',view:[232,114,2.48,1]},
  pyro:{zh:'派罗',en:'Pyro',view:[220,97,1.81,1]},
  nyx:{zh:'尼克斯',en:'Nyx',view:[267,91,3.4,1]}
 };
 const ink='var(--ink)',accent='var(--accent)',soft='var(--soft)',base='var(--base)';
 const typ={Hurston:[9,'#d7a479',24,-2],Crusader:[13,'#88c4e9',-29,-4],ArcCorp:[9,'#d48861',22,-2],microTech:[10,'#c2e4fb',23,1],
 'Pyro I':[5,'#e5886c',22,18],Monox:[7,'#d3ad89',20,-10],Bloom:[9,'#81b794',-22,4],Terminus:[9,'#ceaa90',20,-7],
 'Pyro IV':[3,'#ebb375',28,-41],'Pyro V':[10,'#f1b47e',24,35],
 'Nyx I':[8,'#ae8f80',24,-9],'Nyx II':[7,'#e4cd9f',-20,0],'Nyx III':[9,'#749ba9',-24,2],Delamar:[7,'#88796b',-23,7]};
 for(const [key,sys] of Object.entries(systems))sys.planets=ChartPoints.filter(p=>p.system===key);
 const station=name=>/station|harbor|harbour|port tressler|baijini|orb[i]tuary|checkmate|gateway|grim hex|grimhex|空间站|太空站/i.test(name||'');
 function get(loc){
  const h=loc?.hierarchy||[],map=loc?.map||{},key=map.system||Object.keys(systems).find(k=>String(h[0]||'').toLowerCase().includes(k));
  const sys=Object.hasOwn(systems,key)?systems[key]:null;
  const body=sys?.planets.find(p=>[...h,map.body].some(x=>x&&(String(x).toLowerCase()===p.name.toLowerCase()||x===p.zh)));
  return {sys,body,place:map.place||h.at(-1)||'',key,map};
 }
 const svg=s=>'<svg viewBox="0 0 448 206" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+s+'</svg>';
 const group=(x,y,p)=>'<g transform="translate('+x+' '+y+')">'+p+'</g>';
 const line=(d,a=accent,w=1,extra='')=>'<path fill="none" d="'+d+'" stroke="'+a+'" stroke-width="'+w+'" '+extra+'/>';
 const circle=(r,fill,stroke='none',extra='')=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
 const ring=(rx,ry,opacity=1,w=1,dash='')=>'<ellipse rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+accent+'" stroke-width="'+w+'" opacity="'+opacity+'" stroke-dasharray="'+dash+'"/>';
 function labels(x,y,zh,en,anchor='start',color=ink,fs=16){
  return group(x,y,'<text class="chart-zh" text-anchor="'+anchor+'" font-size="'+fs+'" fill="'+color+'">'+zh+'</text><text class="chart-en" text-anchor="'+anchor+'" font-size="'+(fs*.76)+'" y="'+(fs*.9)+'" fill="'+color+'">'+en.toUpperCase()+'</text>');
 }
 const lock=()=>'<g class="fix-lock">'+circle(21,'none',accent,'stroke-width="1" class="fix-pulse"')+line('M-21 -12v-9h9M12 -21h9v9M21 12v9h-9M-12 21h-9v-9',accent,1.75)+ring(16,16,.9,1.2,'28 6 2 14')+'</g>';
 // Four different station silhouettes plus a neutral modular orbital outpost.
 function stationArt(name){
  const hull=(d,opacity=1)=>'<path fill="'+ink+'" opacity="'+opacity+'" d="'+d+'"/>';
  if(/seraphim|[炽赤]天使/i.test(name))return '<g transform="rotate(12)">'+line('M-54 0H55M-40 -4H32M-36 4H36',accent,1.6)+[-31,-8,14].map((x,i)=>group(x,0,ring(9,17+i*2,1,3)+line('M0 -18V18M-7 -10L8 10',soft,1.4))).join('')+hull('M-43 -3H26V3H-43ZM-51 -7H-43V7H-51ZM28 -5H36V5H28ZM49 -2H55V2H49Z')+group(35,0,ring(5,10,.9,1.8))+'</g>';
  if(/baijini|拜基尼/i.test(name))return '<g transform="rotate(15)">'+ring(33,17,1,7,'59 4 58 20')+ring(28,13,.8,1.6)+line('M-27 -11l-24 -8M-31 0h-22M-20 13l-21 5M26 8l15 2',accent,2.1)+hull('M-33 -7l7 -8 5 1-7 8ZM-20 12l11 2v6l-11 -2Z')+'</g>';
  if(/everus|埃弗勒斯|埃弗鲁斯/i.test(name))return group(-13,-1,ring(23,10,.98,4.1,'40 9')+hull('M-2 -27H3V10H-2ZM19 4l32 8-2 7-31-9ZM27 1l22 6-1 3-22-5Z')+line('M-39 -6l22 3M-4 4l60 15M2 0v23M41 14l23 7',accent,2));
  if(/tressler|特雷斯勒/i.test(name))return group(0,2,'<g transform="rotate(-13)">'+ring(26,12,1,6,'40 7 30 14')+ring(17,9,.8,1.4)+line('M0 -32V24M-10 28L0 23l12 5M0 20v12',accent,2.4)+hull('M-3 -32H3V5H-3ZM-7 -3H7V4H-7Z')+'</g>');
  return hull('M-11 -10h22l6 6v9l-8 7H-9l-8-7v-9ZM-44 -11H-23V9H-44ZM23 -11H44V9H23Z',.8)+line('M0 -27V22M-46 0H46M-7 -17H8M-7 17H9',accent,3)+line('M-34 -12V10M34 -12V10M-9 0H10',base,1.9);
 }
 function area(map){
  // Official Area18 city transit order only. The route has no street geometry.
  const pos=map.place||'',points=[[43,84,'公寓','ADIRA FALLS',/Adira/],[151,84,'广场','ARC PLAZA',/Plaza|Central/],[245,84,'车站','CITYFLIGHT',/CityFlight/],[381,84,'太空港','RIKER',/Riker/]];
  let b=line('M8 40H440M8 170H440',soft,1,'opacity=".35"')+line('M43 84H381',accent,2)+line('M245 93H381',soft,1,'stroke-dasharray="6 5"');
  b+=labels(10,21,'十八区 · 城市交通','AREA18   /   CITY TRANSIT','start',accent,14);
  b+=labels(436,21,'路线示意','SCHEMATIC','end',soft,13);
  for(const [i,[x,y,zh,en,re]] of points.entries()){
   const icon=['M-7 11V-12H7V11M-3 -6H3M-3 0H3M-3 6H3','M-12 0L0 -12 12 0 0 12ZM-4 0H4','M-9 6V-9H9V6ZM-8 0H8M-6 6l-4 6M6 6l4 6','M0 -14V12M-13 4L0 -4 13 4M-6 11L0 8 6 11'][i];
   b+=group(x,y,circle(18,base,re.test(pos)?ink:accent)+line(icon,ink,2.4)+(re.test(pos)?lock():''));
   b+=labels(x,128,zh,en,'middle',ink,16);
  }
  return svg(b+line('M56 190H391l-8-6M391 190l-8 6',accent,1.4,'class="nav-dash" stroke-dasharray="5 8"'));
 }
 function surface(map){
  const st=station(map.site||map.place),path=st?stationArt(map.place):line('M-46 19H46M-37 18V-5L-20-15-4-5V18M4 18V-24H24V18M30 18V-6H39V18M10-16H18M10-8H18M10 0H18',accent,3);
  return svg(line('M15 159H432M15 41H432',accent,1,'opacity=".32"')+group(105,99,'<g transform="scale(1.56)">'+path+'</g>')+line('M206 76V125M193 100H220',accent,1.2)+labels(240,92,st?'轨道空间站':map.site?'地表站点':'星球区域',st?'ORBITAL STATION':map.site?'SURFACE SITE':'REGION','start',ink,22)+labels(20,24,'地点索引','LOCATION INDEX','start',soft,13));
 }
  const portal=(g,mark=false)=>{
  const c=g.connected?accent:soft;
  return '<g class="jump-pair" data-station="'+g.name+'">'+(mark?circle(15,'none',c,'class="fix-pulse"'):'')+line('M-6 -10H6L12 0 6 10H-6L-12 0Z',c,1.55)+circle(6.6,base,c,'stroke-dasharray="10 3" stroke-width="2" class="portal-rot"')+line('M-2 -3l4 3-4 3',c,1.8)+line('M-8 -8l-6 -6h-7',c,1.3)+group(-24,-14,'<g transform="scale(.19)">'+stationArt('gateway')+'</g>')+'</g>';
 };
 function beacon(p,selected){
  return '<g transform="scale('+(selected?.35:.22)+')" class="port-beacon">'+stationArt(p.name)+'</g>';
 }
 // Values are label anchors in the 448 × 206 plotting frame. Celestial points
 // use one common, unmirrored XY basis. Annotations never move a waypoint.
 const anchors={
  stanton:{Hurston:[293,90],Crusader:[142,119,-1],microTech:[324,20],ArcCorp:[315,177],'Nyx Gateway':[44,22],'Terra Gateway':[442,60,-1],'Pyro Gateway':[194,181,-1]},
  pyro:{'Pyro I':[222,167],Monox:[271,63],Bloom:[144,113,-1],Terminus:[93,174,-1],'Pyro IV':[350,87],'Pyro V':[350,126],'Nyx Gateway':[324,177],'Stanton Gateway':[117,23,-1]},
  nyx:{'Nyx I':[339,98],'Nyx II':[202,58,-1],'Nyx III':[129,174,-1],Delamar:[180,121,-1],'Pyro Gateway':[263,21],'Stanton Gateway':[269,174]}
 };
 const chartpoint=(s,p)=>{
  const [cx,cy,k]=s.sys.view;
  const [x,y]=p.xyz?[p.xyz[0]/1e9,p.xyz[1]/1e9]:p.jump?[p.jump[0]/1e9,p.jump[1]/1e9]:[p.x,p.y];
  return [+(cx+x*k).toFixed(3),+(cy-y*k).toFixed(3)];
 };
 const selectable=(p,code,inside)=>'<g data-point="'+code+'" class="body-select">'+inside+'</g>';
 function draw(s,mono=false,flat=false,local=false,selection=null){
  const {sys,body,map}=s;if(!sys)return '';
  if(local)return map.site==='Area18'?area(map):surface(map);
  const [cx,cy,k]=sys.view,full=flat;
  const point=p=>chartpoint(s,p),position=anchors[s.key];
  const origin=sys.planets.find(p=>p.name===map.origin),dest=sys.planets.find(p=>p.name===map.destination);
  const from=origin||body,to=dest,route=origin&&to&&to!==origin&&Number.isFinite(map.progress);
  let dots='',paths='',names='',defs='',grid='';
  const code=(type,i)=>type+String(i);
  for(let i=0;i<58;i++)grid+=group((i*83+17)%448,(i*i*37+13*i+8)%205,circle(i%7?.6:1,soft,'none','opacity="'+(i%3*.11+.14)+'"'));
  function caption(p,id,x,y,zh,en,g=false,strong=false){
   const [tx,ty,sign=1]=position[p.name]||[Math.min(390,x+15),Math.min(180,Math.max(21,y))],side=sign<0?'end':'start',t=sign<0?-1:1;
   const color=strong?accent:g?soft:ink;
   const end=tx-5*t,oy=ty-3,scale=g?(full?13.5:15.5):(full?15.5:18);
   const length=Math.max(zh.length*scale,en.length*scale*.47)+10;
   paths+=line('M'+x+' '+y+'L'+(end-9*t)+' '+oy+'H'+end,accent,.88,'opacity=".6"');
   names+=selectable(p,id,labels(tx,ty,zh,en,side,color,scale)+
      '<rect x="'+(sign<0?tx-length:tx-3)+'" y="'+(ty-scale)+'" width="'+length+'" height="'+(scale*2.16)+'" fill="transparent"/>');
  }
  for(const [i,p] of sys.planets.entries()){
   const [x,y]=point(p),[size,tint]=typ[p.name]||[5,'#81b794'];
   const hot=from===p,goal=to===p||selection?.name===p.name,radius=Math.hypot(p.x,p.y)*k;
   const col=mono?accent:tint;
   if(p.name!=='Pyro IV')paths+=group(cx,cy,ring(radius,radius,hot?.44:.18,hot?1.3:.88,mono?'4 6':'none'));
   if(!mono)defs+='<radialGradient id="planet'+i+'" cx=".28" cy=".24" r=".78"><stop stop-color="#fff"/><stop offset=".35" stop-color="'+col+'"/><stop offset="1" stop-color="#08111b"/></radialGradient>';
   const planet=mono?circle(size,base,col,'stroke-width="1.8"')+ring(size*.48,size,.64,1)+ring(size,size*.38,.6):circle(size,'url(#planet'+i+')',col,'stroke-width=".7"');
   const id=code('p',i);
   if(p.name==='Pyro IV'){
    paths+=line('M'+x+' '+y+'l17 -20h20',accent,1);
    dots+=selectable(p,id,group(x+17,y-20,circle(3.4,col,accent)+circle(9,'transparent')));
   }else{
    const ratio=s.key==='pyro'&&['Monox','Pyro I','Bloom'].includes(p.name)?.55:.86;
    dots+=selectable(p,id,group(x,y,planet+((hot||goal)?'<g transform="scale('+ratio+')">'+lock()+'</g>':'')+circle(size+5,'transparent')));
   }
   caption(p,id,x,y,p.zh,p.name==='Delamar'?'LEVSKI':p.name,false,hot||goal);
  }
  const sun=group(cx,cy,(mono?'':circle(26,'url(#starglow)'))+line('M-12 0H12M0 -9V9',mono?accent:'#ffe3a6',1,'opacity=".65"')+circle(4,mono?accent:'#fff4c3'));
  const begin=selection?.source||from,finish=selection?.target;
  if(begin&&finish&&begin.name!==finish.name){
   const a=point(begin),b=point(finish);
   if(Math.hypot(a[0]-b[0],a[1]-b[1])>4){
    const dx=b[0]-a[0],dy=b[1]-a[1],mx=a[0]+dx*.5,my=a[1]+dy*.5;
    const d='M'+a+'L'+b;
    paths+=line(d,base,5)+line(d,accent,2.6,'class="nav-dash plotted" stroke-dasharray="7 4"');
    dots+=group(mx,my,'<path transform="rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')" d="M-5 -5L7 0-5 5-2 0Z" fill="'+ink+'" stroke="'+base+'" stroke-width=".8"/>')+group(b[0],b[1],circle(12,'none',accent,'class="fix-pulse"'));
   }
  }
  if(route){
   const a=point(origin),b=point(to);
   paths+=line('M'+a+'L'+b,accent,2,'class="nav-dash" stroke-dasharray="7 6"');
   dots+='<g class="flight-cursor" data-from="'+a+'" data-to="'+b+'">'+circle(8,base,accent,'stroke-width="1.5"')+'<path fill="'+ink+'" d="M0 -5L5 0 0 5-5 0Z"/></g>';
  }
  const gates=GatewayPoints.filter(g=>g.system===s.key);
  for(const [i,g] of gates.entries()){
   const [x,y]=point(g),id=code('g',i);
   const active=g.name===selection?.name||g.name===s.place||map.destName===g.name;
   dots+=selectable(g,id,group(x,y,'<g transform="scale(.83)">'+portal(g,active)+'</g>'+circle(13,'transparent')));
   caption(g,id,x,y,g.zh+'星门站',g.dest+(g.connected?' JP':' N/A'),true,active);
  }
  for(const p of StationPoints.filter(p=>p.system===s.key)){
   const [x,y]=point(p),sel=p.name===selection?.name;
   if(y<0||y>206||x<0||x>448)continue;
   const nearby=sys.planets.find(a=>Math.hypot(a.x-p.x,a.y-p.y)<.045);
   if(nearby&&(sel||p.name===s.place||full)){
    const off=({'Crusader':[-20,-21],'Hurston':[8,19],'microTech':[-24,3],'ArcCorp':[14,-19],Bloom:[-15,-19],Terminus:[-4,-22],Delamar:[20,13]})[nearby.name]||[17,-16];
    paths+=line('M'+x+' '+y+'l'+off.join(' '),soft,.87);
    dots+=group(x+off[0],y+off[1],beacon(p,sel));
   }else if(!nearby&&(sel||full))dots+=group(x,y,sel?lock()+beacon(p,true):circle(1.65,soft,base));
  }
  return svg('<defs><radialGradient id="starglow"><stop stop-color="#ffeabb" stop-opacity=".82"/><stop offset="1" stop-color="#fdd687" stop-opacity="0"/></radialGradient>'+defs+'</defs>'+grid+paths+sun+dots+names);
 }
 function buildView(){return AtlasPanel.mount({systems,draw,move,stationArt,chartpoint})}
 function move(root,fraction){
  const pin=root.querySelector('.flight-cursor');if(!pin||!Number.isFinite(fraction))return;
  const a=pin.dataset.from.split(',').map(Number),b=pin.dataset.to.split(',').map(Number);
  pin.style.transform='translate('+a.map((n,i)=>(n+fraction*(b[i]-n)).toFixed(2)+'px').join(',')+')';
 }
 return {get,draw,move,station,buildView};
})();
