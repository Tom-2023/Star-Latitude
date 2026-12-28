// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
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
 // Survey imagery sources and build notes are in docs/chart-observations.md.
 // A palette belongs to the body, never to the current ship or to a random index.
 const palettes={
  Hurston:['#eee3c0','#9d9981','#493d35'],Crusader:['#f2eee3','#c89ca8','#58475e'],
  ArcCorp:['#ccd1bd','#748782','#303e42'],microTech:['#f4ede8','#b1c5df','#425978'],
  'Pyro I':['#bde9ff','#209ae9','#123170'],Monox:['#dfcbd9','#ac8ea9','#48475b'],
  Bloom:['#f0e6d9','#578cc5','#254675'],'Pyro IV':['#ecd1b9','#4eabb3','#864c48'],
  'Pyro V':['#faf4b5','#ced978','#608258'],Terminus:['#decdbd','#927d70','#453837'],
  // Nyx II has concept images only in the reference set. Use a neutral grid until verified.
  'Nyx I':['#e1effe','#3c85b7','#142f59','#6f986f'],'Nyx II':['#d0dce1','#738796','#32424e'],
  'Nyx III':['#c5eafa','#78afca','#254574'],Delamar:['#9aa8ae','#586678','#212c40'],
  Adir:['#f2c796','#bf8567','#473d46'],Ignis:['#f9da9c','#d69752','#653f36'],
  Vatra:['#d9d7ba','#97a491','#4f5150'],Vuur:['#eaefe5','#c4cbc1','#636a63'],
  Fairo:['#fc9e67','#c54a42','#662e45'],Fuego:['#eac27c','#af9f84','#504d48'],
  Arial:['#ffdb78','#e68c29','#763e14'],Aberdeen:['#f2d58a','#b8944c','#65502e'],
  Ita:['#ccd3c9','#869a8a','#474747'],Magda:['#f5d6c7','#cf9182','#5b5361'],
  Wala:['#dfe7eb','#758194','#394358'],Lyria:['#eff5ff','#95b8d8','#3b5979'],
  Calliope:['#e9f7fc','#aecae1','#556179'],Euterpe:['#fcfbff','#c9cde2','#6d7787'],
  Clio:['#efe0dd','#9db4b1','#596766'],Yela:['#e0ecf5','#92aec4','#37495d'],
  Daymar:['#eac6b2','#b88570','#65433a'],Cellin:['#d8e4ec','#8a9ba8','#425160']
 };
 const diameters={Hurston:9,Crusader:13,ArcCorp:9,microTech:10,'Pyro I':5,Monox:7,Bloom:9,
  Terminus:9,'Pyro IV':3,'Pyro V':10,'Nyx I':8,'Nyx II':7,'Nyx III':9,Delamar:7};
 const typ=Object.fromEntries(Object.entries(diameters).map(([n,r])=>[n,[r,palettes[n][1]]]));
 for(const [key,sys] of Object.entries(systems))sys.planets=ChartPoints.filter(p=>p.system===key);
 const station=name=>/station|harbor|harbour|port tressler|baijini|orb[i]tuary|checkmate|人民服务站|雄心伟梦|死局|levski|列夫斯基|利夫斯基|gateway|grim[ _-]?hex|六角湾|格里姆黑克斯|空间站|太空站/i.test(name||'');
 function get(loc){
  const h=loc?.hierarchy||[],map=loc?.map||{},key=map.system||Object.keys(systems).find(k=>String(h[0]||'').toLowerCase().includes(k));
  const sys=Object.hasOwn(systems,key)?systems[key]:null;
  const body=sys?.planets.find(p=>[...h,map.body].some(x=>x&&(String(x).toLowerCase()===p.name.toLowerCase()||x===p.zh)));
  return {sys,body,place:map.place||h.at(-1)||'',key,map};
 }
 const svg=(s,box='0 0 448 206')=>'<svg viewBox="'+box+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+s+'</svg>';
 const group=(x,y,p)=>'<g transform="translate('+x+' '+y+')">'+p+'</g>';
 const line=(d,a=accent,w=1,extra='')=>'<path fill="none" d="'+d+'" stroke="'+a+'" stroke-width="'+w+'" '+extra+'/>';
 const circle=(r,fill,stroke='none',extra='')=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
 const ring=(rx,ry,opacity=1,w=1,dash='')=>'<ellipse rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+accent+'" stroke-width="'+w+'" opacity="'+opacity+'" stroke-dasharray="'+dash+'"/>';
 function labels(x,y,zh,en,anchor='start',color=ink,fs=16){
  return group(x,y,'<text class="chart-zh" text-anchor="'+anchor+'" font-size="'+fs+'" fill="'+color+'">'+zh+'</text><text class="chart-en" text-anchor="'+anchor+'" font-size="'+(fs*.76)+'" y="'+(fs*.9)+'" fill="'+color+'">'+en.toUpperCase()+'</text>');
 }
 const lock=()=>'<g class="fix-lock">'+circle(21,'none',accent,'stroke-width="1" class="fix-pulse"')+line('M-21 -12v-9h9M12 -21h9v9M21 12v9h-9M-12 21h-9v-9',accent,1.75)+ring(16,16,.9,1.2,'28 6 2 14')+'</g>';
 // Hand-drawn navigation silhouettes. Paths are local constants, never telemetry.
 // Reference list in the data credits. Use the same drawing in the SVG index
 // and live canvas. Keep the simplified Drake view monochrome.
 function stationType(name){
  const s=String(name||'');
  if(/people['’]?s service station|人民服务(?:空间)?站|social_keeger/i.test(s))return 'people';
  if(/checkmate|死局/i.test(s))return 'checkmate';
  if(/^(levski|列夫斯基|利夫斯基)$/i.test(s))return 'levski';
  if(/seraphim|[炽赤]天使/i.test(s))return 'seraphim';
  if(/CRU[\s_-]*L1\b|ambitious dream|雄心伟梦/i.test(s))return 'ambitious';
  if(/QV[ _-]*Extraction|QV.*(?:采掘|提取|萃取|开采)|Tactical Strike Group/i.test(s))return 'qvx';
  if(/QV Breaker|QV.*碎岩|QV.*破碎/i.test(s))return 'breaker';
  if(/orbituary|轨道讣闻|轨道讣告/i.test(s))return 'orbituary';
  if(/ruin station|废墟空间站/i.test(s))return 'ruin';
  if(/grim[ _-]?hex|六角湾|格里姆黑克斯/i.test(s))return 'hex';
  if(/baijini|拜基尼/i.test(s))return 'baijini';
  if(/everus|埃弗勒斯|埃弗鲁斯/i.test(s))return 'everus';
  if(/tressler|特雷斯勒/i.test(s))return 'tressler';
  return '';
 }
 function stationDesign(name){
  const type=stationType(name),paths=[],lights=[];
  const beam=(d,color='rim',w=1.35,a=1)=>paths.push([d,'',color,w,a]);
  const hull=(d,color='alloy',edge='rim',w=.86,a=1)=>paths.push([d,color,edge,w,a]);
  const lamp=(x,y,r=.94)=>lights.push([x,y,r]);
  const oval=(x,y,rx,ry,col,w,a=1)=>beam('M'+(x-rx)+' '+y+'a'+rx+' '+ry+' 0 1 1 '+(2*rx)+' 0a'+rx+' '+ry+' 0 1 1 '+(-2*rx)+' 0',col,w,a);
  const arm=(x,y,u,v,c='alloy')=>{
   beam('M'+x+' '+y+'L'+u+' '+v,c,2.5);
   beam('M'+x+' '+(y-.5)+'L'+u+' '+(v-.5),'rim',.68);
   for(const t of [.55,.72,.87]){
    const a=x+(u-x)*t,b=y+(v-y)*t;
    beam('M'+(a-1)+' '+(b-3)+'l2 6','alloy',2.7);
    beam('M'+(a-1)+' '+(b-3)+'l2 6','rim',.76)
   }
   lamp(u,v)
  };
  if(type==='levski'){
   // Levski is an excavation in Delamar. Amber access ways meet the rim of the shaft.
   hull('M-53 -13L-37 -30 -22 -25 -10 -33 16 -28 31 -33 45 -20 41 -5 55 5 47 23 28 29 8 25 -8 35 -29 30 -44 15 -38 4Z','rock','ridge');
   hull('M-48 -11L-32 -27 -26 -16 -34 -6ZM25 -22L40 -17 32 -8 21 -10ZM28 20L39 8 48 13 32 25Z','ridge','ridge');
   oval(0,0,23,17,'shadow',7);oval(0,0,24,18,'rim',1.5);oval(0,0,18,13,'alloy',1.9);
   hull('M-15 0A15 11 0 1 0 15 0A15 11 0 1 0 -15 0','shadow','ridge',.8);
   beam('M-51 23L-17 8M16 -10L41 -25M9 12L16 34','hot',2.1);lamp(-18,8);lamp(17,-11);lamp(10,14)
  }else if(type==='hex'){
   hull('M-41 0L-42 -12 -33 -21 -19 -23 -10 -31 -3 -28 9 -33 22 -30 24 -26 36 -25 43 -19 39 -12 49 -2 46 9 40 10 32 23 20 22 5 31 -8 25 -24 27 -40 12Z','rock','ridge');
   hull('M-34 -19L-24 -22 -21 -7 -29 8 -38 6 -33 -5ZM22 -26L34 -22 38 -15 33 4 27 7Z','ridge','');
   hull('M-20 -10L-15 -19 24 -18 29 -13 26 13 19 18 -14 15 -20 9Z','well','ridge',1.6);
   for(let k=0;k<3;k++)for(let n=0;n<3;n++){
    const x=-16+k*14,y=-15+n*10;
    hull('M'+x+' '+y+'h11l1 2v4l-1 2h-9l-2-2v-4Z','shadow','alloy',.85);
    beam('M'+(x+5)+' '+(y+2)+'v4','hot',1);lamp(x+5,y,.65)
   }
   for(let n=0;n<3;n++){
    const x=-42+n*14,y=9+5*n;
    hull('M'+x+' '+y+'h14l-6 6h-14Z','alloy','rim');beam('M'+(x-6)+' '+(y+7)+'h14','hot',1.56)
   }
   beam('M-52 3H-30V-8','hot',1.9);
  }else if(type==='people'){
   hull('M-41 -6L-36 -17 -27 -19 -20 -27 -7 -25 2 -31 15 -27 18 -21 30 -22 35 -16 43 -15 46 -6 41 1 44 10 35 14 28 23 17 22 6 29 -6 26 -13 28 -24 23 -26 18 -35 15 -41 6Z','rock');
   hull('M-41 -6L-27 -19 -14 -18 -7 -25 2 -31 15 -27 7 -18 11 -14 -6 -10 -28 -9Z','ridge','',0);
   hull('M-20 -27L-7 -25 -15 -16 -27 -19Z M-34 -8L-23 -15 -8 -12 -17 -5Z M18 -21L30 -22 31 -14 19 -9 10 -13Z M36 -15L46 -6 41 1 30 -5Z','lit','',0,.64);
   hull('M-37 5L-32 14 -24 23 -9 17 11 24 28 19 41 1 44 10 35 14 28 23 17 22 6 29 -6 26 -13 28 -24 23 -26 18 -35 15Z','shadow','',0);
   beam('M-26 -19L-15 -16 -11 -12M2 -29L-2 -20 7 -18M30 -21L25 -15 29 -8M37 12L24 8 20 17 10 20M-26 15L-19 18 -13 24','rim',.7,.68);
   hull('M-31 5L-26 -5 -15 -10 -1 -11 10 -6 14 1 9 12 -2 17 -21 14Z','well','ridge',2.4);
   beam('M-27 6L-23 -2 -14 -6 -3 -6 5 -3 8 2 5 9 -4 13 -18 11','alloy',2.7);
   beam('M-26 4L-21 -3 -9 -7 -1 -6 6 -2M-23 9L-16 11 -6 12','signal',1.65);
   hull('M-48 1L-24 -1 -11 1 -12 5 -29 7 -47 5Z M7 0L30 -3 48 1 48 5 31 3 10 7Z','alloy','rim',.81);
   beam('M-54 0L-31 2 -15 2M-52 6L-37 4M-44 -6L-37 3 -31 12M15 2H52M19 0L18 10M26 -5V6M35 -3V6','rim',.95);
   beam('M-44 4H-19M17 3L31 1','signal',1.35);
   for(let x=-40;x<-18;x+=5)beam('M'+x+' 1l1 4','shadow',1.9);
   lamp(-51,6);lamp(-23,3,1.32);lamp(44,3);lamp(-5,11);
  }else if(type==='seraphim'){
   // Several transverse cylindrical trusses along one long axis.
   beam('M-54 0H54 M-47 -3H28M-47 3H28','alloy',3.3);
   hull('M-49 -4L-27 -6 -17 -4 17 -4 34 -2 45 0 35 3 17 4 -18 5 -30 7 -49 4Z');
   for(const [x,r] of [[-30,12],[-11,17],[-6,17],[15,21]]){
    oval(x,0,r*.49,r,'shadow',3);oval(x,0,r*.49,r,'rim',1.75);
    beam('M'+(x-2)+' '+(-r)+'l3 '+(2*r)+'M'+(x-r*.39)+' '+(-r*.64)+'l'+(r*.76)+' '+(r*1.28),'alloy',1.26);
    lamp(x,-r,.8)
   }
   beam('M-41 -9L-25 -11 16 -18M-40 8L-18 12 16 18M-53 0H54','lit',.85);
   beam('M36 -4H42V4H36ZM49 -6V6','rim',1.45);lamp(54,0);lamp(-53,0);
  }else if(type==='ambitious'){
   // A low broad torus, narrow radial arms and a suspended central spindle.
   for(const [x,y] of [[-53,9],[52,13],[-36,29],[33,27],[-30,-16],[45,-11]])arm(0,1,x,y);
   oval(0,1,23,7.8,'shadow',5);oval(0,0,24,8.5,'alloy',4);
   oval(0,-1.7,24,8.5,'rim',1.7);oval(0,1,21,7,'lit',.98);
   hull('M-3 -17L1 -19 4 -13 3 -5 8 -1 5 5 2 7 1 19 -2 24 -4 6 -8 3 -7 -2 -3 -5Z');
   beam('M0 -26V23M-11 -1H11M-4 12H4','rim',1.5);lamp(0,-25);lamp(-21,3);lamp(22,-5);
  }else if(['checkmate','orbituary','ruin'].includes(type)){
   const check=type==='checkmate',broken=type==='ruin';
   const arms=check?[[-54,-12],[-48,-3],[-7,-32],[32,-22],[53,-12],[37,26],[21,31],[-27,22]]:broken?[[-53,12],[-47,-8],[-28,-27],[-16,27],[8,-33],[24,7],[42,23]]:[[-54,20],[-40,-14],[-8,32],[8,-31],[25,29],[52,-20],[47,12]];
   for(const [x,y] of arms)arm(0,0,x,y,'rust');
   if(check){
    hull('M-51 -10L-14 -8 -9 -23 2 -15 9 -6 42 -12 26 -4 7 2 29 24 10 15 -4 5 -31 3 -4 -4Z','rust','hot',1.36);
    hull('M-15 -7L-4 -14 6 -10 12 2 6 12 -8 10 -18 1Z','shadow','hot',1.78);
    beam('M-52 -11L-8 -5 3 -2 26 21M-29 -11L-2 4 42 -10M-20 7L-3 3 15 11','hot',1.15);
    oval(-3,0,7,5,'hot',2.5);lamp(-4,0,2);
   }else if(broken){
    hull('M-41 6L-31 -2 -15 1 -21 -15 -11 -5 -3 -9 19 -3 12 6 23 13 5 11 -5 4 -21 7Z','rust','hot',1.6);
    beam('M30 2L51 6M27 6L38 10M21 -9L38 -18M-26 -20L-29 -11','rim',1.5);
    beam('M-6 -14C-29 -12 -30 9 -4 15M2 15Q14 14 16 7','alloy',3);
   }else{
    hull('M-47 18L-15 -1 -5 -8 28 -16 5 2 -11 5Z','rust','hot',1.2);
    oval(0,1,14,10,'alloy',2.55);oval(0,1,12,7,'hot',1.14);
    beam('M-44 16L45 -17 M-4 -22L8 19','rim',1.3)
   }
  }else if(['tressler','everus','baijini'].includes(type)){
   const twin=type==='tressler';
   oval(0,0,twin?26:32,twin?12:16,'alloy',5);oval(0,-2,twin?26:32,twin?12:16,'rim',1.5);
   if(twin){oval(0,0,17,9,'lit',1.46);arm(0,-27,0,31)}
   else if(type==='everus'){arm(-41,-8,53,12);arm(0,-27,0,20)}
   else{arm(0,0,-49,-19);arm(0,0,-48,15);arm(0,0,48,15)}
   hull('M-5 -8H6V6H-5Z')
  }else return null;
  const tilt={levski:0,hex:-.096,people:-.061,checkmate:.13,seraphim:.39,ambitious:-.11,orbituary:.09,ruin:.12}[type]??-.18;
  return {type,paths,lights,tilt}
 }
 const portPaint={rock:'#405972',ridge:'#7494ad',lit:'#afc8df',alloy:'#668295',rim:'#d3edff',rust:'#873e22',hot:'#ffa065',signal:'#d1f591',well:'#020b15',shadow:'#132435'};
 function stationSVG(figure){
  const {paths,lights,tilt}=figure;
  const f=k=>portPaint[k]||'none';
  return '<g transform="rotate('+(tilt*180/Math.PI)+')" stroke-linejoin="round">'+paths.map(([d,c,e,w,a])=>'<path d="'+d+'" fill="'+f(c)+'" stroke="'+f(e)+'" stroke-width="'+w+'" opacity="'+a+'"/>').join('')+lights.map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+accent+'"/>').join('')+'</g>'
 }
 function stampOf(name){
  const key=stationType(name);return key==='ambitious'?'dream':key
 }
 function stationArt(name){
  // This path is embedded in SVG under img-src self. Detailed miniatures use a canvas.
  const figure=stationDesign(name);
  if(figure)return stationSVG(figure);
  const hull=(d,opacity=1)=>'<path fill="'+ink+'" opacity="'+opacity+'" d="'+d+'"/>';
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
 // The solar centre is offset in every survey. Frame the actual orbital extent,
 // not just the nearest text. Use one camera for both the canvas and the SVG.
 function chartFrame(s,detail){
  if(!detail)return [0,0,448,206];
  const [x,y,k]=s.sys.view;
  const r=Math.max(...s.sys.planets.map(p=>Math.hypot(p.x,p.y)*k))+15;
  const top=Math.min(-6,y-r),left=Math.min(-5,x-r);
  return [left,top,Math.max(453,x+r)-left,Math.max(213,y+r)-top];
 }
 function draw(s,mono=false,flat=false,local=false,selection=null,detail=false){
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
   const planet=mono||unsurveyed(p.name)?circle(size,base,col,'stroke-width="1.8"')+ring(size*.48,size,.64,1)+ring(size,size*.38,.6):circle(size,'url(#planet'+i+')',col,'stroke-width=".7"');
   const id=code('p',i);
   if(p.name==='Pyro IV'){
    paths+=line('M'+x+' '+y+'l17 -20h20',accent,1);
    dots+=selectable(p,id,group(x+17,y-20,circle(3.4,col,accent)+(hot||goal?'<g transform="scale(.45)">'+lock()+'</g>':'')+circle(9,'transparent')));
   }else{
    const ratio=s.key==='pyro'&&['Monox','Pyro I','Bloom'].includes(p.name)?.55:.86;
    dots+=selectable(p,id,group(x,y,planet+((hot||goal)?'<g transform="scale('+ratio+')">'+lock()+'</g>':'')+circle(size+5,'transparent')));
   }
   caption(p,id,x,y,p.zh,p.name,false,hot||goal);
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
  return svg('<defs><radialGradient id="starglow"><stop stop-color="#ffeabb" stop-opacity=".82"/><stop offset="1" stop-color="#fdd687" stop-opacity="0"/></radialGradient>'+defs+'</defs>'+grid+paths+sun+dots+names,chartFrame(s,detail).join(' '));
 }
 // Resolve a local view from the player's location only. A repair suggestion,
 // a navigation target or a quantum lock is not evidence that we arrived.
 const clusters={
  Crusader:['十字军','Orison','奥里森','Seraphim Station','炽天使空间站',/^(?:seraphim(?: station)?|[炽赤]天使(?:空间站)?|orison|奥[里利]森)$/i],
  Hurston:['赫斯顿','Lorville','罗威尔','Everus Harbor','埃弗勒斯港',/^(?:everus harbo[u]?r|埃弗[勒鲁]斯港|lorville|罗威尔|洛维尔|洛威尔|罗维尔|劳威尔)$/i],
  ArcCorp:['弧光星','Area18','十八区','Baijini Point','拜基尼角',/^(?:baijini point|拜基尼角|area ?18|十八区|18区)$/i],
  microTech:['微科星','New Babbage','新巴贝奇','Port Tressler','特雷斯勒港',/^(?:port tressler|特雷斯勒港|new babbage|新巴贝奇)$/i]
 };
 const atlas=()=>typeof AtlasData!=='undefined'&&Array.isArray(AtlasData.points)?AtlasData.points:[];
 const eqName=(a,b)=>a&&b&&String(a).trim().toLowerCase()===String(b).trim().toLowerCase();
 const moonsOf=(s,parent)=>atlas().filter(p=>p.type==='Moon'&&p.system===s.key&&p.body===parent);
 // The same catalogue drives the three systems. Never promote a distant
 // repair offer or the selected destination into the current location.
 const getSite=(key,name)=>typeof SiteGuide5==='undefined'?null:SiteGuide5.find(key,name);
 function focal(s,hierarchy=[]){
  if(!s?.sys)return null;
  const map=s.map;
  const where=[map.site,map.place,map.stationId,map.zh,map.region,map.city,...(Array.isArray(hierarchy)?hierarchy:[]).slice().reverse().flatMap(n=>typeof n==='string'?[n]:[n?.displayName,n?.display_name,n?.id])].filter(a=>typeof a==='string'&&a.length);
  const candidates=where.map(n=>getSite(s.key,n)).filter(Boolean);
  const origin=candidates[0],known=map.region||origin?.body;
  if(s.key==='nyx'&&where.some(v=>/^(?:levski|列夫斯基|利夫斯基)$/i.test(v.trim())))return {kind:'port',body:'Delamar',name:'Levski',zh:'列夫斯基',station:true};
  if(s.key==='stanton'&&where.some(v=>/^(?:grim[ _-]?hex|六角湾|格里姆黑克斯)$/i.test(v.trim())))return {kind:'moon',body:'Crusader',name:'Yela',zh:'耶拉',station:true,site:'Grim HEX',siteZh:'六角湾'};
  const moon=atlas().find(p=>p.type==='Moon'&&p.system===s.key&&(!s.body||p.body===s.body.name)&&[map.body,known,...where].some(a=>eqName(a,p.name)||a===p.zh));
  if(moon){
   const site=candidates.find(v=>v.body===moon.name&&v.area==='orbital');
   const ground=candidates.find(v=>v.body===moon.name&&v.area==='surface'&&v.name!==moon.name);
   if(!site&&ground)return {kind:'surface',name:ground.name,zh:ground.zh,body:moon.body,moon:moon.name};
   return {kind:'moon',body:moon.body,name:moon.name,zh:moon.zh,...(site?{station:true,site:site.name,siteZh:site.zh}:{})}
  }
  if(s.key==='stanton')for(const [body,info] of Object.entries(clusters)){
   if(s.body&&s.body.name!==body)continue;
   const name=where.find(v=>info[5].test(v.trim()));if(!name)continue;
   const station=where.some(v=>eqName(v,info[3])||v===info[4]||/^(?:seraphim|[炽赤]天使)(?: station|空间站)?$/i.test(v));
   return {kind:'station',body,name:station?info[3]:info[1],zh:station?info[4]:info[2],station}
  }
  const station=candidates.find(p=>p.area==='orbital'&&p.type!=='Gateway');
  if(station){
   // Standalone rest stops in deep space do not orbit a suggested planet.
   const parent=s.sys.planets.find(b=>b.name===station.body&&b.name===station.planet);
   return {kind:parent&&station.type!=='AsteroidBase'?'station':'port',body:parent?.name||'',name:station.name,zh:station.zh,station:true}
  }
  if(origin&&origin.area==='surface'&&origin.name!==origin.planet&&origin.planet&&s.sys.planets.some(b=>b.name===origin.planet))
   return {kind:'surface',body:origin.planet,name:origin.name,zh:origin.zh};
  if(s.body&&[map.place,map.region,map.zh].some(v=>eqName(v,s.body.name)||v===s.body.zh))
   return {kind:'planet',body:s.body.name,name:s.body.name,zh:s.body.zh};
  return null
 }
 function family(s,body){
  const planet=s.sys?.planets.find(x=>x.name===body);
  if(!planet)return null;
  const moons=moonsOf(s,body);
  // Pyro IV is catalogued separately and orbits Pyro V alongside its six moons.
  if(body==='Pyro V'){const companion=s.sys.planets.find(p=>p.name==='Pyro IV');if(companion)moons.unshift(companion)}
  return moons.length?{kind:'family',body,name:planet.name,zh:planet.zh,moons}:null
 }
 // A short, explicit edge detector. Landing gear, aborted spooling, menu
 // navigation and a countdown reaching zero do not imply a quantum exit.
 function flightTrack(){
  let leg=null,focus=null,prior=null,identity='',ts=0,wide=null,visible=null;
  return (s,m,now,steady=false)=>{
   const id=m?.flags?.hasVehicle&&(m.ship?.className||m.ship?.name||m.ship?.nameEn),state=m?.quantum?.state;
   if(!id||id!==identity||now-ts>2200||m?.demoRun!==prior){
    identity=id;leg=wide=focus=visible=null;prior=m?.demoRun
   }
   ts=now;
   if(!id)return {focus:null,arrived:false};
   const traveling=state==='TRAVELING',stable=state==='IDLE'||state==='COOLDOWN';
   const place=focal(s,m?.location?.hierarchy);
   if(traveling){
    if(!leg)leg={origin:focus||place,system:s.key};
    if(s.map.destination)leg.to=s.map.destination;
    wide=null;visible=null;
    return {focus:null,arrived:false}
   }
   let arrived=false;
   if(leg&&stable){
    const old=leg;leg=null;
    if(old.origin?.kind==='moon'&&(!old.to||old.to===old.origin.body)&&(!place||place.name===old.origin.name||place.kind==='planet')){
     wide={body:old.origin.body,origin:old.origin.name,system:old.system,until:now+3100}
    }
    visible={end:now+1300};focus=null
   }
   if(state&&!stable){leg=null;visible=null;wide=null}
   if(visible&&visible.end<now)visible=null;
   if(visible&&s.sys&&place){visible=null;arrived=!steady}
   if(wide&&(s.key&&s.key!==wide.system||s.body&&s.body.name!==wide.body||place&&place.body!==wide.body||place?.kind==='moon'&&place.name!==wide.origin||place&&now>wide.until))wide=null;
   focus=wide&&s.sys?family(s,wide.body):place;
   return {focus,arrived}
  }
 }
 // Navigation insets are illustrative. Only the atlas fixes chart positions.
 // A bounded, intrinsic time phase keeps the orbit moving without a jump cut.
 const scenes=new WeakMap();
 const unsurveyed=name=>name==='Nyx II';
 function orbital(box,s,focus,style,still,fallback=false){
  // Reuse the atlas artwork. Only a local fix can select a plate, never an
  // available repair service, a plotted destination or a remote selection.
  const site=focus.site||focus.name;
  if(!fallback&&typeof PortScenes!=='undefined'&&PortScenes.site(site)){
   scenes.get(box)?.close();box.replaceChildren();
   let scene;
   const failed=()=>{if(scene&&scenes.get(box)===scene){scene.close();orbital(box,s,focus,style,still,true)}};
   const card=PortScenes.mount(box,site,style,failed,{mini:true,still});
   if(card){
    scene={enter:card.enter,close(){card.close(true);scenes.delete(box)}};
    scenes.set(box,scene);return true
   }
  }
  const art=document.createElement('canvas'),g=art.getContext('2d');if(!g)return false;
  art.className='sl-local-orbit';art.dataset.focus=focus.kind;art.dataset.subject=focus.name;
  art.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  art.setAttribute('aria-hidden','true');
  const mono=style==='drak'||unsurveyed(focus.kind==='moon'?focus.name:focus.body),en=!!window.StarDisplay?.en;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const css=getComputedStyle(box),tint=css.getPropertyValue('--accent').trim()||'#9ce3fc';
  const white=mono?tint:'#edf8ff',gold=mono?tint:'#ffd099';
  const {kind,body}=focus,child=kind==='moon',family=kind==='family',deep=kind==='port';
  const planet=s.sys.planets.find(b=>b.name===body),subject=child?focus.name:body;
  const hub=kind==='station'&&[clusters[body]?.[1],clusters[body]?.[3]].includes(focus.name)?clusters[body]:null;
  const [light,mid,dark]=palettes[subject]||['#e7ebd8','#7e95a1','#243249'];
  const gaseous=/^(Crusader|Pyro V|Nyx II|Nyx III)$/.test(subject);
  const rocky=child||subject==='Delamar';
  const tau=2*Math.PI,cl=v=>Math.max(0,Math.min(1,v)),smooth=t=>cl(t)**2*(3-2*cl(t));
  const hash=n=>{const a=Math.sin(n*417.145+17)*7413.74;return a-Math.floor(a)};
  const seed=String(subject).split('').reduce((n,c)=>n+c.charCodeAt(0),0);
  const speeds={rsi:1,orig:.74,drak:.43,gama:1.34,crus:.96,argo:.55};
  let request=0,last=-1e5,extra=0,start=performance.now(),length=mono?520:1070;
  const dot=(x,y,r,c,a=1)=>{
   g.save();g.globalAlpha*=a;g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();g.restore()
  };
  function orbit(x,y,r,h,angle,a=.5,dashes=[],from=0,to=tau,c=tint,w=1){
   g.save();g.strokeStyle=c;g.globalAlpha*=a;g.lineWidth=w;g.setLineDash(dashes);
   g.beginPath();g.ellipse(x,y,r,h,angle,from,to);g.stroke();g.restore()
  }
  function stroke(pts,c,a=.7,w=1){
   g.save();g.globalAlpha*=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();
   for(const [x,y] of pts)g.lineTo(x,y);g.stroke();g.restore()
  }
  function title(x,y,zh,roman,selected,size=17,width=170,align='left'){
   g.save();g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';
   size+=Math.min(3.2,extra*.05);
   const show=(text,yy,px,c)=>{
    g.font='600 '+px+'px "Bahnschrift","Microsoft YaHei UI",sans-serif';
    g.lineWidth=3.5;g.strokeStyle='rgba(6,15,22,.76)';g.strokeText(text,x,yy,width);g.fillStyle=c;g.fillText(text,x,yy,width)
   };
   const u=String(roman||'').toUpperCase(),pair=!en&&zh&&u&&zh!==roman;
   show(en?u:stationType(roman)==='ambitious'?'CRU-L1 雄心伟梦站':zh||u,pair?y-4:y,size,selected?gold:white);
   if(pair)show(u,y+size*.85,Math.max(10,size*.7),selected?gold:tint);
   g.restore()
  }
  function reticle(x,y,k=1){
   g.save();g.translate(x,y);g.scale(k,k);
   for(const dx of [-1,1])for(const dy of [-1,1])stroke([[dx*6,dy*10],[dx*10,dy*10],[dx*10,dy*6]],gold,.95,1.5);
   g.restore()
  }
  // Draw the visible face with the meridians, bands and crater foreshortening
  // in object space. The sun and day/night terminator remain fixed in view.
  function world(x,y,r,t){
   if(subject==='Delamar'&&typeof LandmarkRelief!=='undefined'&&LandmarkRelief.asteroid){
    g.drawImage(LandmarkRelief.asteroid(mono),x-r,y-r,r*2,r*2);return
   }
   g.save();g.translate(x,y);g.rotate(-.19);
   if(!mono){
    const halo=g.createRadialGradient(0,0,r*.98,0,0,r*1.38);
    halo.addColorStop(0,mid+'62');halo.addColorStop(.34,mid+'1b');halo.addColorStop(1,mid+'00');dot(0,0,r*1.4,halo)
   }
   g.save();
   g.beginPath();g.arc(0,0,r,0,tau);g.clip();
   const under=g.createLinearGradient(.2*r,-r,-.2*r,r);
   under.addColorStop(0,light);under.addColorStop(.35,mid);under.addColorStop(.76,mid);under.addColorStop(1,dark);
   dot(0,0,r,mono?'#151613':under);
   if(gaseous&&!mono){
    for(let j=0;j<46;j++){
     const v=(j/45-.5)*1.98,l=r*Math.sqrt(1-v*v);
     const y=v*r,col=j%4===0?dark:j%3===0?light:'#fff7e5',nu=hash(j+seed);
     g.beginPath();g.lineWidth=r*(.009+nu*.048);g.strokeStyle=col;
     g.globalAlpha=.06+nu*.29;
     for(let h=-18;h<=18;h++){
      const q=h/18,sine=Math.sin(q*4+t+v*7)+.4*Math.sin(q*8-t+v*16);
      g.lineTo(q*l,y+r*Math.sqrt(1-q*q)*(.068+.019*sine))
     }
     g.stroke()
    }
    g.globalAlpha=1
   }
   if(!mono){
    const n=gaseous?16:95;
    for(let i=0;i<n;i++){
     const lat=(hash(i*2+seed)-.5)*2.7,lon=hash(i*5+seed)*tau+t,z=Math.cos(lon),q=Math.cos(lat);if(z<0)continue;
     const px=r*q*Math.sin(lon),py=r*(Math.sin(lat)+.061*z*q);
     const b=r*(.014+.13*hash(i+41)**3);
     g.save();g.translate(px,py);g.scale(Math.max(.03,z),q);
     if(rocky){
      dot(0,.23*b,b,light,.42);dot(0,-.03*b,b,dark,.42);dot(0,.1*b,b*.74,mid,.73)
     }else{
      g.scale(1.86,.47);dot(0,0,b,i%2?light:dark,gaseous?.085:.26)
     }
     g.restore()
    }
    if(typeof SystemSpace!=='undefined'&&palettes[subject]&&!gaseous){
     const tile=SystemSpace.skin(subject,palettes[subject]);
     if(tile){g.globalAlpha=rocky?.52:.92;g.drawImage(tile,-r,-r,r*2,r*2);g.globalAlpha=1}
    }
    const shade=g.createRadialGradient(-r*.56,-r*.46,r*.06,-r*.65,-r*.34,r*1.59);
    shade.addColorStop(0,'#fff8e87a');shade.addColorStop(.36,'#00000000');shade.addColorStop(.61,'#03112533');shade.addColorStop(.83,'#071022ea');shade.addColorStop(1,'#030916fa');
    dot(0,0,r,shade)
   }
   for(let i=0;i<6;i++){
    const angle=(t+i*Math.PI/6)%Math.PI-Math.PI*.5;
    g.globalAlpha=mono?.58:.15;g.beginPath();g.lineWidth=.78;g.strokeStyle=mono?tint:'#cdf5ff';
    for(let j=-12;j<=12;j++){
     const a=Math.PI*j/24;g.lineTo(r*Math.sin(angle)*Math.cos(a),r*(Math.sin(a)+.06*Math.cos(a)*Math.cos(angle)))
    }
    g.stroke()
   }
   g.globalAlpha=1;
   for(const v of [-.61,-.32,0,.32,.61])orbit(0,r*v,r*Math.sqrt(1-v*v),r*.073,0,mono?.49:.22,[],0,Math.PI);
   g.restore();
   orbit(0,0,r,r,0,.69,[],0,tau,mono?tint:light,1.12);
   if(!mono)orbit(0,0,r-.6,r-.6,0,.75,[],Math.PI*.78,Math.PI*1.57,'#fff6df',1.8);
   g.restore()
  }
  const stationName=hub?.[3]||focus.site||focus.name,design=stationDesign(stationName);
  const mission=stampOf(stationName)==='qvx';
  if(mission)art.dataset.overlay='mission-schematic';
  const stamp=typeof LandmarkRelief!=='undefined'&&LandmarkRelief.icon?.(stampOf(stationName),mono);
  // Convert once on a location change, never allocate paths in the frame loop.
  const outlines=design?.paths.map(([d,fill,edge,width,alpha])=>[new Path2D(d),fill,edge,width,alpha]);
  if(design)art.dataset.structure=design.type;
  function dock(x,y,S,t){
   if(stamp){
    g.save();g.translate(x,y);g.rotate(.037*Math.sin(t));g.scale(S,S);
    const size=deep?91:99;
    g.drawImage(stamp,-size/2,-size*.273,size,size*.546);
    const tag=stampOf(stationName);
    if(['orbituary','ruin','checkmate'].includes(tag))for(let i=0;i<18;i++){
     const a=i*2.39996+t*.12;dot((27+6*Math.sin(i))*Math.cos(a),(13+i%4*3)*Math.sin(a),.46+.21*(i%3),mono?tint:'#ff9a67',.68)
    }
    for(let j=0;j<3;j++)dot(12*(j-1),Math.sin(j*3+1.8)*2,1,mono?tint:'#ffe2ae',.56+.35*Math.sin(t*4+j));
    g.restore();return
   }
   if(design){
    g.save();g.translate(x,y);g.scale(S*.81,S*.81);g.rotate(design.tilt+(mono?0:.038*Math.sin(t)));g.lineJoin='round';g.lineCap='round';
    const init=g.globalAlpha;
    for(const [path,fill,edge,width,alpha] of outlines){
     if(fill){
      g.globalAlpha=init*(mono?.96:alpha);
      g.fillStyle=mono?'#18140c':portPaint[fill];g.fill(path)
     }
     if(edge){
      g.globalAlpha=init*alpha*(mono&&!['hot','signal','rim'].includes(edge)?.53:1);
      g.strokeStyle=mono?tint:portPaint[edge];g.lineWidth=mono?Math.min(1.6,width):width;
      g.stroke(path)
     }
    }
    g.globalAlpha=init;
    design.lights.forEach(([u,v,r],i)=>{
     const a=.81+.19*Math.sin(3*t+i*5);
     if(!mono)dot(u,v,3*r,gold,a*.12);
     dot(u,v,r,mono?tint:design.type==='people'?portPaint.signal:gold,a)
    });
    g.restore();return
   }
   g.save();g.translate(x,y);g.rotate(-.19);g.scale(S,S);
   g.fillStyle=mono?'#2c2317':'#253d50';g.strokeStyle=tint;g.lineWidth=1.1;
   const box=(a,b,w,h)=>{g.fillRect(a,b,w,h);g.strokeRect(a,b,w,h)};
   orbit(0,1,27,8,0,.88,[],0,tau,tint,2);orbit(0,4,26,8,0,.8);
   for(let i=0;i<6;i++){
    const a=t+tau*i/6,xx=Math.cos(a)*26,yy=Math.sin(a)*8;
    stroke([[0,0],[xx,yy]],tint,.64,1.6);dot(xx,yy,1.7,i===0?gold:white)
   }
   box(-2,-21,4,44);box(-6,-10,12,20);box(-11,-4,22,6);box(-4,11,8,4);
   for(const sign of [-1,1]){
    box(sign*16-3,-6,6,13);box(sign*32-5,-3,10,7);
    stroke([[sign*22,1],[sign*28,1]],white,.8,1.8)
   }
   dot(0,-21,1.9,gold);g.restore()
  }
  // A decorative mission diagram. No input, proximity data or live enemy tracks.
  function scanner(cx,cy,r,t){
   const cursor=t*5-Math.PI*.5;
   orbit(cx,cy,r,r,.0,.26,[1.4,5]);
   for(const k of [0,1,2]){
    const a=-t+k*tau/3;
    orbit(cx,cy,r+4,r+4,0,.58,[],a,a+.38,tint,1.3);
    orbit(cx,cy,r+4,r+4,0,.31,[],a+.44,a+.54,tint,1.3)
   }
   orbit(cx,cy,r-2,r-2,0,.7,[],cursor-.66,cursor,white,1.4);
   dot(cx+(r-2)*Math.cos(cursor),cy+(r-2)*Math.sin(cursor),1.8,white,.92)
  }
  function qvPatrol(t){
   const x=129,y=98,R=81,scan=t*5-Math.PI*.5,blue=mono?'#8fcbf7':'#79c7ff',red='#ff645e';
   scanner(x,y,R,t);
   orbit(x,y,R-14,R-14,0,.16,[4,5]);
   for(let i=0;i<13;i++){
    const a=scan-i*.036;
    g.save();g.beginPath();g.arc(x,y,R-3,a-.036,a+.002);g.lineTo(x,y);g.fillStyle=tint;g.globalAlpha=.125*(1-i/13)**2;g.fill();g.restore()
   }
   stroke([[x,y],[x+(R-3)*Math.cos(scan),y+(R-3)*Math.sin(scan)]],tint,.43,.92);
   dock(x,y+1.7*Math.sin(2*t),1.61,t*2);
   const tracks=[[3.95,61],[4.23,71],[5.76,70],[.29,65],[.66,74],[1.62,70]];
   for(const [i,[a,d]] of tracks.entries()){
    const b=a+.104*Math.sin(t*(2+i%2)+i),r=d+2.4*Math.sin(t*3+i);
    const u=x+r*Math.cos(b),v=y+r*Math.sin(b);
    const pulse=Math.exp(-3*((scan-b+tau*2)%tau));
    dot(u,v,6+4*pulse,red,.09+.23*pulse);dot(u,v,2.25+pulse,red,.83+.17*pulse);
    if(pulse>.12)orbit(u,v,12-7*pulse,12-7*pulse,0,pulse*.89,[],0,tau,red,1.1)
   }
   const sx=48+2*Math.sin(t*2),sy=114+3*Math.cos(t*2);
   stroke([[sx-3,sy-5],[sx-21,sy-25],[6,sy-25]],blue,.8,1.15);
   g.save();g.translate(sx,sy);g.rotate(-.32);g.strokeStyle=blue;g.fillStyle='#296cae';g.lineWidth=1.4;
   g.beginPath();for(const [u,v] of [[15,0],[4,4],[-8,4],[-12,7],[-11,-7],[-8,-4],[4,-4]])g.lineTo(u,v);
   g.closePath();g.fill();g.stroke();stroke([[-10,0],[8,0]],blue,1,1);g.restore();
   g.save();g.textAlign='left';g.fillStyle=blue;g.font='600 13px "Microsoft YaHei UI",sans-serif';g.fillText(en?'IDRIS':'宁静号',7,sy-30,46);g.restore();
   title(233,92,focus.zh,focus.name,true,19,208+extra);
   stroke([[235,132],[395+extra,132]],tint,.36);
   g.save();g.fillStyle=tint;g.globalAlpha=.91;g.font='600 12px "Microsoft YaHei UI",sans-serif';
   g.fillText(en?'TSG  /  SCHEMATIC':'战术示意  /  TSG',235,151,181+extra);g.restore()
  }
  function moonGroup(t){
   const moons=focus.moons,x=127,y=105;
   for(let j=moons.length-1;j>=0;j--)orbit(x,y,65+j*12,25+j*7,-.37,.29);
   world(x,y,43,t);scanner(x,y,50,t);
   for(let j=0;j<moons.length;j++){
    const a=j*2.39+t,rx=65+j*12,ry=25+j*7;
    const dx=rx*Math.cos(a),dy=ry*Math.sin(a);
    const xx=x+.932*dx+.362*dy,yy=y-.362*dx+.932*dy;
    const shade=mono?tint:palettes[moons[j].name]?.[1]||tint;
    dot(xx,yy,5.3,shade);dot(xx-1.2,yy-1.4,2.7,white,.65);
    const row=100+(j-(moons.length-1)/2)*(moons.length===7?28:moons.length>4?32:43);
    dot(266,row+1,3.7,shade);title(278,row,moons[j].zh,moons[j].name,false,moons.length===7?10:moons.length>4?12:16,157+extra);
    orbit(x,y,rx,ry,-.37,.29,[],0,Math.PI)
   }
  }
  function paint(now){
   request=0;
   if(!art.isConnected||!box.contains(art)){close();return}
   const stopped=still||reduced?.matches;
   if(document.hidden||!box.clientWidth||!box.clientHeight)return;
   const prog=stopped?1:smooth((now-start)/Math.max(1,length));
   if(!stopped)request=requestAnimationFrame(paint);
   if(now-last<(prog===1?47:13))return;last=now;
   const dpr=Math.min(2.45,Math.max(1.33,devicePixelRatio||1),1180/box.clientWidth);
   const w=Math.max(1,Math.round(box.clientWidth*dpr)),h=Math.max(1,Math.round(box.clientHeight*dpr));
   if(w!==art.width||h!==art.height){art.width=w;art.height=h}
   extra=Math.round(Math.max(0,Math.min(84,(w/h*206-448)*.5)));
   const ph=stopped?0:((now%36000)/36000)*tau;
   const n=1-prog,z=1+n*n*(speeds[style]||.86),k=Math.min(w/448,h/206)*z;
   g.resetTransform();g.clearRect(0,0,w,h);
   g.setTransform(k,0,0,k,w/2-(224+extra*.19)*k+(mono?0:66*n*k),h/2-103*k);
   if(!mono)for(let i=0;i<61;i++)dot(hash(i+46)*448,hash(3*i)*202,.43+hash(i)*.48,tint,.16+.26*hash(i+73));
   if(family){moonGroup(ph);return}
   if(deep&&mission){qvPatrol(ph);return}
   if(deep){
    const r=76;scanner(128,104,85,ph);
    for(const a of [-1,1])orbit(128,104,r,r*.35,a*.44,.47,[6,6]);
    orbit(128,104,84,84,0,.53,[2,9]);dock(128,104,design?1.93:2.1,ph);
    title(237,104,focus.zh,focus.name,true,18,205+extra);return
   }
   const cx=145,cy=106,r=hub?66:71;
   const theta=-.19,station=kind==='station'||!!focus.station;
   orbit(cx,cy,136,41,theta,.56,[],Math.PI,tau);
   world(cx,cy,r,ph);scanner(cx,cy,r+9,ph);
   orbit(cx,cy,136,41,theta,.75,[],0,Math.PI);
   const angle=ph*2+.67;
   dot(cx+133.5*Math.cos(angle)+7.74*Math.sin(angle),cy-25.7*Math.cos(angle)+40.3*Math.sin(angle),2.5,tint,.92);
   if(station){
    const xx=264+6*Math.sin(ph),yy=60+5*Math.cos(ph);
    stroke([[cx+99,cy-42],[xx,yy]],tint,.42);
    dock(xx,yy,design?.925:.97,ph);
    if(focus.station)reticle(xx,yy,2.58);
    title(309,yy,hub?hub[4]:focus.siteZh||focus.zh,hub?hub[3]:focus.site||focus.name,focus.station,18,145+extra);
   }
   if(hub||kind==='surface'){
    const px=cx+29,py=cy+20;
    dot(px,py,2.75,gold);reticle(px,py,.72);
    stroke([[px+9,py],[238,py],[269,153],[283,153]],gold,.85);
    title(290,153,hub?hub[2]:focus.zh,hub?hub[1]:focus.name,!focus.station,17,152+extra)
   }else{
    const label=child?focus:planet||focus;
    title(291,station?152:99,label.zh,label.name,!station,17,151);
    if(child&&!station)title(291,148,planet?.zh||body,body,false,15,151+extra)
   }
  }
  const resume=()=>{if(!request&&art.isConnected){last=-1e5;paint(performance.now())}};
  const enter=(delay=0,duration=1050)=>{start=performance.now()+delay;length=duration;resume()};
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resume);
  const close=()=>{if(request)cancelAnimationFrame(request);request=0;resize?.disconnect();document.removeEventListener('visibilitychange',resume);reduced?.removeEventListener?.('change',resume);art.remove();scenes.delete(box)};
  scenes.get(box)?.close();box.replaceChildren(art);scenes.set(box,{enter,close});
  resize?.observe(box);document.addEventListener('visibilitychange',resume);reduced?.addEventListener?.('change',resume);
  resume();return true
 }
 // Perspective fly-out. The first orbit opens nearest the star. Coordinates
 // settle into the same projection as the clickable plot at the end.
 const projections=new WeakMap(),passes=new WeakMap();
 const stopPass=box=>passes.get(box)?.();
 const remember=(node,s,site)=>{scenes.get(node)?.close();stopPass(node);if(site)projections.delete(node);else projections.set(node,s)};
 function unfoldMini(node,style,delay,duration){const scene=scenes.get(node);if(scene)scene.enter(delay,duration);else unfold(node,projections.get(node),delay,duration,style)}
 function unfold(box,s,delay=0,duration=1480,style=''){
  stopPass(box);
  if(!s?.sys||!box?.clientWidth||!box.clientHeight||globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches)return;
  const target=box.querySelector('svg');if(!target)return;
  const finish=performance.now()+delay+duration;
  const film=document.createElement('canvas');film.className='sl-system-fly';film.setAttribute('aria-hidden','true');
  film.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;mask-image:radial-gradient(ellipse 72% 71% at 50% 50%,#000 65%,transparent 100%)';
  const ctx=film.getContext('2d',{alpha:true});if(!ctx)return;
  const w=box.clientWidth,h=box.clientHeight,ratio=Math.min(2.5,devicePixelRatio||1,1900/Math.max(w,h));
  film.width=Math.round(w*ratio);film.height=Math.round(h*ratio);
  const full=box.classList.contains('nav-large');
  const [vx,vy,vw,vh]=chartFrame(s,full),k=Math.min(film.width/vw,film.height/vh);
  const [cx,cy]=s.sys.view,TAU=Math.PI*2;
  const P=s.sys.planets.map((planet,i)=>{
   let [x,y]=chartpoint(s,planet);const [r,color]=typ[planet.name]||[6,'#bbc5eb'];
   if(planet.name==='Pyro IV'){x+=17;y-=20}
   return {planet,i,x,y,r,color,angle:Math.atan2(y-cy,x-cx),R:Math.hypot(x-cx,y-cy),here:planet.name===s.body?.name}
  }).sort((a,b)=>a.R-b.R);
  const color=getComputedStyle(box).getPropertyValue('--accent').trim()||'#86d4fa';
  const warm=style==='orig'?'#fff5ca':'#ffcf87';
  const cl=n=>Math.max(0,Math.min(1,n)),ease=u=>cl(u)**2*(3-2*cl(u));
  // Each sphere is lit once. Latitudes and the rotating meridians are clipped
  // to it; planet names and telemetry targets remain fixed in the final map.
  function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill()}
  function ball(x,y,r,v,c,n){
   const grad=ctx.createRadialGradient(x-r*.37,y-r*.47,.025*r,x,y,r*1.04);
   grad.addColorStop(0,'#fff');grad.addColorStop(.43,c);grad.addColorStop(.845,'#173045');grad.addColorStop(1,'#060e1c');
   ctx.save();circle(x,y,r,grad);ctx.clip();
   ctx.translate(x,y);ctx.rotate(-.25+.08*n);ctx.strokeStyle='#efffff';ctx.lineWidth=Math.max(.35,r*.028);
   ctx.globalAlpha*=.41;
   for(let i=0;i<6;i++){
    const a=(v+i/6)%1,lon=(a-.5)*Math.PI;
    ctx.beginPath();
    for(let j=-10;j<=10;j++){
     const lat=j*Math.PI/20;
     ctx.lineTo(r*Math.cos(lat)*Math.sin(lon),r*(Math.sin(lat)*.98+.16*Math.cos(lat)*Math.cos(lon)))
    }
    ctx.stroke()
   }
   for(const f of [-.57,0,.57]){
    ctx.beginPath();ctx.ellipse(0,f*r,Math.sqrt(1-f*f)*r,r*.15,0,0,Math.PI);ctx.stroke()
   }
   ctx.restore();
   ctx.strokeStyle=c;ctx.lineWidth=.75;ctx.stroke()
  }
  const old=target.style.opacity;
  let frame=0;
  const done=()=>{cancelAnimationFrame(frame);film.remove();target.style.opacity=old;passes.delete(box)};
  box.append(film);passes.set(box,done);
  function paint(){
   const t=1-(finish-performance.now())/duration;
   if(t>=1||!film.isConnected||!target.isConnected||box.hidden||!box.clientHeight||box.clientWidth!==w||box.clientHeight!==h){done();return}
   const u=cl(t),p=ease(u/.859),f=1-p,z=1+8.3*f**2.08,tilt=1.12*f,twist=-.68*f;
   const ox=cx-13*f,oy=cy+20*f,ct=Math.cos(tilt),st=Math.sin(tilt);
   const proj=(r,a)=>{
    const x=r*Math.cos(a+twist),y=r*Math.sin(a+twist),h=y*st;
    const mag=z/(1+h/204);
    return [ox+x*mag,oy+y*ct*mag,mag,h]
   };
   const blend=ease((u-.65)/.35),intro=ease((t+.025)/.23);
   target.style.opacity=String(Math.max(1-intro,blend));film.style.opacity=String((1-blend)*intro);
   ctx.resetTransform();ctx.clearRect(0,0,film.width,film.height);
   ctx.setTransform(k,0,0,k,(film.width-vw*k)/2-vx*k,(film.height-vh*k)/2-vy*k);
   ctx.lineCap='round';
   for(let j=1;j<=122;j++){
    const x=(((137*j)%727)-363)*(1+.17*f*(j%3)),y=((29*j*j%253)-127)*(1+f*.31);
    ctx.globalAlpha=.13+(j%5)*.068;
    circle(ox+x,oy+y,.29+(j%4)*.16,'#d5fbff')
   }
   const planets=[];
   for(const [i,o]of P.entries()){
    const {planet,angle,R,r,color:c,here}=o;
    const nth=i/Math.max(1,P.length-1);
    const appear=ease((u-.028-nth*.23)/.23),sweep=ease((u-.011-nth*.22)/.39);
    if(!appear)continue;
    const a=angle+(.56+.43*(1-nth))*f, [x,y,m,depth]=proj(R,a);
    if(planet.name!=='Pyro IV'){
     ctx.strokeStyle=here?color:'#a9d9fc';ctx.lineWidth=here?1.35:.95;
     ctx.globalAlpha=appear*(here?.79:.38);ctx.beginPath();
     for(let j=0;j<=110;j++){const [x,y]=proj(R,a+(j/110-.5)*TAU*sweep);ctx.lineTo(x,y)}
     ctx.stroke();
     ctx.globalAlpha=appear*.57;ctx.lineWidth=1.8;ctx.strokeStyle=c;
     ctx.beginPath();for(let j=0;j<19;j++){const [x,y]=proj(R,a+.65+u*1.82-j/18*.26);ctx.lineTo(x,y)}ctx.stroke()
    }
    planets.push({...o,x,y,size:r*Math.min(2.47,Math.pow(m,.61))*appear,depth,appear,i})
   }
   ctx.globalAlpha=1;
   const core=4+31*f**2.12;
   const glow=ctx.createRadialGradient(ox,oy,0,ox,oy,core*3.2+14);
   glow.addColorStop(0,'#fcfffb');glow.addColorStop(.11,'#fff9bfed');glow.addColorStop(.39,'#ffbe6145');glow.addColorStop(1,'#ffa05100');
   circle(ox,oy,core*3.2+14,glow);circle(ox,oy,core,'#fffae4');
   const beam=ctx.createLinearGradient(ox-core*5,0,ox+core*5,0);
   beam.addColorStop(0,'#ffebb300');beam.addColorStop(.5,'white');beam.addColorStop(1,'#ffebb300');
   ctx.fillStyle=beam;ctx.fillRect(ox-core*5,oy-.64,core*10,1.28);
   ctx.save();ctx.globalAlpha=(1-ease((u-.23)/.17))*.84;ctx.fillStyle=warm;
   ctx.font='600 14px "Microsoft YaHei UI",sans-serif';ctx.textAlign='center';
   ctx.fillText((window.StarDisplay?.en?'':s.sys.zh+'  /  ')+s.sys.en.toUpperCase(),ox,oy+core+23);ctx.restore();
   for(const o of planets.sort((a,b)=>b.depth-a.depth)){
    const {x,y,size:r,i,appear}=o;if(r<.25)continue;
    ctx.globalAlpha=appear;
    ball(x,y,r,.45*u+i*.21,o.color,i);
    if(o.here){
     ctx.globalAlpha=ease((u-.46)/.25);ctx.strokeStyle=color;ctx.lineWidth=1.35;
     ctx.beginPath();ctx.arc(x,y,r+5+12*(1-ease((u-.5)/.31)),u*2,u*2+TAU*ease((u-.46)/.32));ctx.stroke()
    }
    const labelOn=ease((u-.23-i*.058)/.175)*(1-ease((u-.69)/.145));
    if(labelOn>.01&&x>9&&x<438&&y>6&&y<201){
     const side=x<cx?-1:1;
     ctx.globalAlpha=labelOn;ctx.textAlign=side<0?'right':'left';ctx.font='600 '+(full?12:15)+'px "Microsoft YaHei UI",sans-serif';
     const text=window.StarDisplay?.en?o.planet.name:o.planet.zh;
     const tx=x+side*(r+9),ty=y+(y<cy?-4:9);
     ctx.strokeStyle='rgba(4,15,28,.8)';ctx.lineWidth=3;ctx.strokeText(text,tx,ty);
     ctx.fillStyle=o.here?color:'#deeff9';ctx.fillText(text,tx,ty)
    }
   }
   ctx.globalAlpha=1;
   frame=requestAnimationFrame(paint)
  }
  paint()
 }
 function mini3D(box,s,style,still){
  if(!s?.sys||typeof SystemSpace==='undefined'||typeof GatewayPoints==='undefined'||!atlas().length)return false;
  const catalogue=atlas().filter(a=>a.system===s.key).map(p=>p.name==='Grim HEX'?{...p,body:'Yela'}:p);
  const point=(system,name)=>catalogue.find(a=>system===s.key&&a.name===name)||s.sys.planets.find(a=>a.name===name);
  const start=point(s.key,s.map.origin)||point(s.key,s.map.site)||point(s.key,s.place)||point(s.key,s.body?.name)||s.body;
  const camera=SystemSpace.mount(box,{point,palettes,unsurveyed,mini:true,still});
  if(!camera)return false;
  camera.update(s,null,start,style,catalogue,GatewayPoints.filter(g=>g.system===s.key));
  let pass=null;
  function enter(delay=0,duration=980){
   if(still||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   pass?.cancel();
   pass=box.firstElementChild?.animate([{opacity:.44,transform:'scale(.67) rotate(-3deg)'},{opacity:1,transform:'none'}],{duration:Math.min(1270,duration),delay,easing:'cubic-bezier(.2,.76,.27,1)',fill:'backwards'})
  }
  scenes.set(box,{enter,update:camera.progress,close(){pass?.cancel();camera.close();scenes.delete(box)}});
  return true
 }
 function capture(box){
  const src=box.querySelector('.sl-space-camera,.sl-local-orbit,.sl-port-scene canvas');
  if(!src?.width||!src?.height||!box.clientWidth||!box.clientHeight)return null;
  const el=document.createElement('canvas');el.width=src.width;el.height=src.height;
  el.className='sl-nav-snapshot';el.setAttribute('aria-hidden','true');
  el.getContext('2d')?.drawImage(src,0,0);
  return ()=>{
   box.append(el);
   const fade=el.animate([{opacity:1},{opacity:0}],{delay:48,duration:410,easing:'cubic-bezier(.37,0,.37,1)',fill:'forwards'});
   fade.finished.then(()=>el.remove(),()=>el.remove())
  }
 }
 function buildView(){return AtlasPanel.mount({systems,draw,move,stationArt,chartpoint,unfold,stopPass,palettes,unsurveyed})}
 function move(root,fraction,data){
  if(data)scenes.get(root)?.update?.(data);
  const pin=root.querySelector('.flight-cursor');if(!pin||!Number.isFinite(fraction))return;
  const a=pin.dataset.from.split(',').map(Number),b=pin.dataset.to.split(',').map(Number);
  pin.style.transform='translate('+a.map((n,i)=>(n+fraction*(b[i]-n)).toFixed(2)+'px').join(',')+')';
 }
 return {get,draw,move,station,palettes,buildView,remember,unfoldMini,orbital,focal,flightTrack,mini3D,capture};
})();
