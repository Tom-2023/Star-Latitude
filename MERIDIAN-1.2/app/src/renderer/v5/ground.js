// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const GroundNav=(()=>{
 const {nets,lines,match,route,locate}=FootRoutes;
 // Crew/seat data and the vehicle channel arrive independently. A confirmed
 // driver may already be seated while the location still says "Levski".
 // This is a display decision only. Never synthesize a vehicle or its inputs.
 function driverSeat(m){
  const x=m?.context;
  if(!x||x.game!=='IN_GAME'||x.motion!=='SEATED'||x.turret||x.op==='TURRET'||
     x.engineeringTerminal||CrewStation.terminal(x)||x.stationKind==='passenger')return false;
  const seat=x.seatName?GroundRoster.seatTag(x.seatName):x.stationKind;
  if(seat==='non-driver'||x.specialist&&x.specialist!=='pilot')return false;
  if(x.role==='PILOT'||x.role==='DRIVER')return true;
  if(x.role&&!['UNKNOWN','UNSPECIFIED'].includes(x.role))return false;
  return x.specialist==='pilot'||seat==='pilot'||x.op==='DRIVING';
 }
 // Both players call this on incoming samples, before page arbitration.
 // The private marker is local to this frame. Never enable hasVehicle or
 // fabricate speed, heading, shield values or a right to press a key.
 const preview=Symbol('surface identity');
 const previewVehicle=m=>m?.[preview]||null;
 const waitingForVehicle=m=>!previewVehicle(m)&&!(m?.flags?.hasVehicle&&m.ship)&&driverSeat(m);
 function forDisplay(m){
  const x=m?.context;
  if(!m?.flags||x?.game!=='IN_GAME'||typeof GroundRoster==='undefined')return m;
  if(m.flags.hasVehicle){
   // A final vehicle packet can outlive the seat. Discard only a ground
   // packet on explicit exit. Preserve the normal spacecraft deck handoff.
   const departed=(x.motion==='ON_FOOT'&&m.flags.onFoot||x.motion==='EVA')&&GroundRoster.lookup(m.ship,x.kind);
   if(!departed&&!(driverSeat(m)&&GroundRoster.anonymousDriver(m.ship,x.kind)))return m;
   return {...m,ship:null,flags:{...m.flags,hasVehicle:false},flight:{},defense:{},control:undefined};
  }
  if(!m.ship||m.flags.onFoot||!driverSeat(m))return m;
  // A known, exact current vehicle identity AND a confirmed driving seat
  // can be shown read-only before the instruments arrive. A location,
  // mission title, seat alone, or the last known craft cannot qualify.
  const car=GroundRoster.lookup(m.ship,x.kind,true);
  return car?{...m,[preview]:car,flight:{},defense:{},control:undefined,resources:{},weapons:{},systems:[],quantum:{}}:m;
 }
 const levskiDecks=[
    ['地表','Surface'],['居住与机库','Habs & hangars'],['大集市','Grand Barter'],['精炼','Refinery']
   ];
 const gestures={
  wipe:['擦拭面罩','WIPE VISOR'],salute:['敬礼','SALUTE'],wave:['挥手','WAVE'],greet:['打招呼','GREET'],point:['指向','POINT'],wait:['等待','WAIT'],come:['过来','COME'],agree:['同意','AGREE'],disagree:['不同意','DISAGREE'],attention:['立正','ATTENTION'],atease:['稍息','AT EASE'],bow:['鞠躬','BOW'],clap:['鼓掌','CLAP'],cheer:['欢呼','CHEER'],launch:['出发','LAUNCH'],whistle:['吹口哨','WHISTLE'],sit:['坐下','SIT'],sleep:['睡觉','SLEEP'],dance:['跳舞','DANCE'],laugh:['笑','LAUGH'],cry:['哭','CRY'],flex:['秀肌肉','FLEX'],gasp:['惊叹','GASP'],failure:['失落','FAILURE'],angry:['生气','ANGRY'],blah:['喋喋不休','BLAH'],bored:['无聊','BORED'],burp:['打嗝','BURP'],chicken:['胆小鬼','CHICKEN'],flirt:['调情','FLIRT'],gloat:['得意','GLOAT'],rude:['无礼','RUDE'],smell:['闻一闻','SMELL'],taunt:['嘲讽','TAUNT'],threaten:['威慑','THREATEN']
 };
 const el=(tag,c,t)=>{const n=document.createElement(tag);if(c)n.className=c;if(t)n.textContent=t;return n};
 const txt=(n,t)=>{if(n.textContent!==t)n.textContent=t};
 const ride=e=>['main','grand','city','central','trade','space','shuttle'].includes(e?.line);
 // Levski's central lift and floor membership are documented. Grids and
 // section silhouettes indicate connections only, never an indoor GPS fix.
 function levelDiagram(net,from,to,path,focus){
  const en=!!window.StarDisplay?.en,word=(cn,english)=>en?english:cn;
  const active=new Set(path.flatMap(e=>[e.a,e.b]));
  const floors=net.levels,mid=floors.map(f=>f[0]),v='var(--line)',a='var(--accent)',s='var(--soft)',r='var(--route)',g='var(--end)';
  const tone=id=>id===from?r:id===to?g:active.has(id)?a:s;
  const short={1:['外气闸','Airlock'],2:['停机坪','Pads'],3:['货运甲板','Cargo'],5:['机库安检','Hangars'],6:['医院','Mercy'],7:['家与心','H & H'],8:['联盟公寓','Alliance'],9:['蒂奇船行','Teach’s'],11:['大集市','Bazaar'],12:['武器','Weapons'],13:['护甲','Armor'],14:['咖啡','Musain'],16:['精炼厂','Refinery'],17:['补给','Supply'],18:['运营处','Control'],19:['市政','Municipal'],20:['钻井站','Borehole']};
  const icons={
   lift:'M-7 0V-11M-12 -6L-7 -11L-2 -6M5 0V11M0 6L5 11L10 6',
   gate:'M-10 10V-10H10V10M-5 9V-5H5V9M-10 10H10',
   crate:'M0 -10L10 -5V6L0 11L-10 6V-5ZM-10 -5L0 0L10 -5M0 0V11',
   meds:'M-3 -11H3V-3H11V3H3V11H-3V3H-11V-3H-3Z',
   bed:'M-11 8V-8M-11 3H11V8M-8 0V-4H-4V0M-1 0V-5H7L10 -2V3',
   ship:'M0 -11L12 9L0 5L-12 9ZM0 -4V5',
   store:'M-10 0V10H10V0M-12 -2L-9 -9H9L12 -2L9 1L5 -2L0 1L-5 -2L-9 1ZM-3 10V4H3V10',
   refinery:'M-11 10V-3L-4 1V-3L4 1V-9H9L11 10ZM-7 6H6',
   cafe:'M-9 -5H6V4L3 8H-6L-9 4ZM6 -4H11V1L6 4M-5 -11V-8M1 -11V-8',
   tools:'M-9 -9L-5 -5L-1 -9L3 -5L0 -2L10 8L7 11L-3 1L-7 4L-10 1Z',
   pads:'M-10 -10H10V10H-10ZM-4 -6V6M4 -6V6M-4 0H4'
  };
  const cat=['lift','gate','pads','crate','lift','gate','meds','bed','bed','ship','lift','store','tools','store','cafe','lift','refinery','crate','tools','store','lift'];
  const glyph=(id,x,y,k=1)=>'<path transform="translate('+x+' '+y+') scale('+k+')" d="'+icons[cat[id]]+'" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-width="2"/>';
  const label=(x,y,str,size,c,align='middle',weight=600)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+c+'" text-anchor="'+align+'">'+str+'</text>';
  function open(id){const n=net.nodes[id];return '<g tabindex="0" role="button" data-stop="'+id+'" style="color:'+tone(id)+'"><title>'+n.zh+' / '+n.en+'</title>'}
  const graphic=x=>'<svg class="lev-section" viewBox="0 0 800 352" preserveAspectRatio="xMidYMid meet" aria-label="'+word('列夫斯基楼层关系示意','Levski level diagram')+'">'+x+'</svg>';
  if(focus==null){
   let shapes='<path d="M142 50L208 44L291 57H370L381 50H632L707 62L790 61V348H188L171 300L185 244L164 191L169 136Z" fill="'+v+'" fill-opacity=".23"/>';
   shapes+='<path d="M193 72V304M215 72V304" stroke="'+s+'" opacity=".62" stroke-width="3" stroke-dasharray="7 5"/>';
   shapes+=label(205,18,word('中央梯','LIFT'),17,s);
   const ways=path.filter(e=>e.line==='lift');
   for(const e of ways){
    const y0=53+mid.indexOf(e.a)*81,y1=53+mid.indexOf(e.b)*81,down=y1>y0,x=down?215:193;
    shapes+='<path d="M'+x+' '+y0+'V'+y1+'" stroke="'+r+'" stroke-width="5"/><path transform="translate('+x+' '+((y0+y1)/2)+') scale(1 '+(down?1:-1)+')" d="M-8 -4L0 6L8 -4" fill="none" stroke="'+r+'" stroke-width="4"/>';
   }
   floors.forEach((ids,i)=>{
    const y=53+81*i,featured=ids.some(k=>active.has(k)||from===k||to===k),c=featured?a:s,d=ids.length-1;
    const title=['SURFACE','HABITATION','BAZAAR','REFINERY'][i];
    shapes+='<g data-level="'+i+'" tabindex="0" role="button"><rect x="0" y="'+(y-32)+'" width="163" height="66" rx="3" fill="'+c+'" fill-opacity="'+(featured?'.17':'.075')+'"/>'+
      label(9,y-3,'L0'+i+'  '+word(['地表','机库','集市','精炼'][i],''),21,c,'start')+label(10,y+20,title,15.5,s,'start',500)+label(149,y+8,'›',29,c)+'</g>';
    shapes+='<path transform="translate(230 '+y+')" d="M0 10V-20H22L32 -30H522L552 -9V24H18Z" fill="'+c+'" fill-opacity=".075" stroke="'+c+'" stroke-opacity=".46" stroke-width="1.3"/>';
    shapes+=open(ids[0])+'<rect x="179" y="'+(y-18)+'" width="50" height="36" rx="3" fill="var(--base)" stroke="currentColor" stroke-width="2"/>'+glyph(ids[0],204,y,1.08)+'</g>';
    ids.slice(1).forEach((id,j)=>{
     const w=531/d,x=243+w*(j+.5),indicator=from===id?'◉':to===id?'◇':'';
     shapes+=open(id)+'<rect x="'+(x-w/2)+'" y="'+(y-29)+'" width="'+w+'" height="58" fill="transparent"/>'+glyph(id,x,y-12,.86)+
      label(x,y+18,short[id][en?1:0],en?16.5:19,tone(id))+(indicator?label(x-23,y-6,indicator,19,tone(id)):'')+'</g>';
    });
   });
   shapes+=label(779,348,word('点楼层查看站点　/　示意图','Select level   /   Schematic'),15.5,s,'end',500);
   return graphic(shapes)
  }
  const ids=floors[focus],center=ids[0];
  const on=(i)=>path.some(e=>e.a===i||e.b===i);
  let chart='<g data-level="all" tabindex="0" role="button"><rect x="4" y="5" width="184" height="44" rx="3" stroke="'+a+'" fill="'+a+'" fill-opacity=".11"/>'+label(96,34,word('‹  全部楼层','‹   All levels'),21,a)+'</g>';
  chart+=label(400,34,'L0'+focus+'   /   '+net.captions[focus][en?1:0],24,'var(--ink)')+label(785,33,word('同层关系示意','Connections'),17,s,'end');
  const decks=ids.slice(1),count=Math.ceil(decks.length/2);
  const branch=(id,x,y,tx,ty)=>{
   const hit=on(id),reach=from===id||to===id,c=reach||hit?tone(id):v;
   return '<path d="M'+x+' '+y+'V'+ty+'H'+tx+'" fill="none" stroke="'+c+'" stroke-width="'+(hit?4:2)+'"/>';
  };
  const drawNode=(id,x,y,width)=>{
   const n=net.nodes[id],sel=from===id?'◉  ':to===id?'◇  ':'',c=sel||on(id)?tone(id):s;
   const zh=mid.includes(id)?'中央电梯':n.zh,eng=mid.includes(id)?'Central Lift':n.en;
   const font=Math.min(22,(width-22)/(.54*(eng.length+sel.length)));
   return open(id)+'<path transform="translate('+x+' '+y+')" d="M-'+(width/2)+' -39H'+(width/2-16)+'l16 16V39H-'+(width/2-12)+'l-12 -12Z" fill="var(--shade)" stroke="'+c+'" stroke-width="'+(sel?3:1.5)+'"/>'+
    (en?'':glyph(id,x-((zh.length+sel.length*.58)*11+16),y-11,.86))+
    label(en?x:x+13,en?y+5:y-4,sel+(en?eng:zh),en?font:22,sel?c:'var(--ink)')+
    (en?'':label(x,y+22,eng,Math.min(18,font),s,'middle',500))+'</g>'
  };
  let nodes='';
  decks.forEach((id,i)=>{
   const up=i<count,n=up?count:decks.length-count,j=up?i:i-count,x=400+(j-(n-1)/2)*252,y=up?103:299;
   chart+=branch(id,x,y,400,201);nodes+=drawNode(id,x,y,228);
  });
  chart+=nodes+drawNode(center,400,201,236);
  return graphic(chart)
 }
 function branchDiagram(net,from,to,path,aboard){
  const lor=net.id==='lor';
  const loc=lor?[[249,214],[408,214],[408,62],[563,62],[249,62],[89,62],[563,214],[89,214]]:[[249,214],[249,62],[408,62],[563,62],[563,214],[408,214],[89,62]];
  let x='<svg viewBox="0 0 650 276" aria-label="'+net.en+'" text-anchor="middle" xmlns="http://www.w3.org/2000/svg">';
  for(const e of net.edges){
   const [ax,ay]=loc[e.a],[bx,by]=loc[e.b],on=path.some(s=>s.a===e.a&&s.b===e.b||s.a===e.b&&s.b===e.a),c=e.line==='walk'?(on?'var(--route)':'var(--line)'):lines[e.line][2];
   x+='<path d="M'+ax+' '+ay+' L'+bx+' '+by+'" fill="none" stroke="'+c+'" stroke-width="'+(on?7:4)+'"/>';
   if(on)x+='<path d="M'+ax+' '+ay+' L'+bx+' '+by+'" fill="none" stroke="var(--base)" stroke-width="2.3" stroke-dasharray="5 6"/>';
   if(ay!==by&&e.line!=='walk')x+='<text x="'+ax+'" y="142" fill="var(--ink)" font-size="16">'+lines[e.line][1]+'</text>';
  }
  for(const n of net.nodes){
   const [a,b]=loc[n.id],here=from===n.id,end=to===n.id,via=path.some(s=>s.b===n.id),c=here?'var(--route)':end?'var(--end)':via?'var(--accent)':'var(--line)';
   x+='<g transform="translate('+a+' '+b+')" role="button" tabindex="0" data-stop="'+n.id+'"><rect x="-69" y="-32" width="138" height="64" rx="3" fill="var(--base)" stroke="'+c+'" stroke-width="'+(here||end?3:1.5)+'"/><text fill="'+(here||end?c:'var(--ink)')+'" y="-3" font-size="17" font-weight="650">'+(here?(aboard?'▸ ':'◉ '):end?'◇ ':'')+n.zh+'</text><text font-size="14" y="19" fill="var(--soft)">'+n.en+'</text></g>';
  }
  return x+'</svg>';
 }
 // Sign-based wayfinding. Nodes show transfer relationships, never a live indoor position.
 function stationDiagram(net,from,to,path){
  const en=!!window.StarDisplay?.en,ops=net.ops,isWK=net.station.tag==='wk';
  const points={
   hangar:[80,177],lift:[236,177],hall:[396,177],asop:[396,53],hab:[396,300],clinic:[220,300],admin:[221,53],
   hub:[552,177],shop:[552,53],cargo:[553,300],refine:[714,300],cz:[714,53],
   freight:[396,170],trade:[641,170]
  };
  if(net.station.tag==='ps')Object.assign(points,{shop:[576,176],asop:[396,53],hab:[396,300],clinic:[576,300],admin:[576,53]});
  if(isWK)points.hangar=[154,170];
  const g={
   hangar:'M-11 10V-5L0-12 11-5V10ZM-7 10V0H7V10M-6 5H6',
   lift:'M-11-4L-6-10-1-4M-6-10V8M2 4L7 10 12 4M7 10V-8',
   hall:'M-11 11V-9H11V11M-5 11V-3H5V11M0-3V11M-3-6H3',
   asop:'M-11-9H11V6H-11ZM0 6V11M-6 11H6M-5 1L0-6 5 1 0-1Z',
   hab:'M-12-8V10M-12 6H12V10M-12 0H-3V6M-3-4H10L12-1V6',
   clinic:'M-4-12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z',
   admin:'M-11-8H11V10H-11ZM-6-3H6M-6 2H3M-6 6H5',
   hub:'M-11 0H11M6-5L11 0 6 5M-6-5L-11 0-6 5M0-12V12',
   shop:'M-10-6H10V10H-10ZM-5-4V-7A5 5 0 015-7V-4M-5 2H5',
   cargo:'M0-11L11-5V6L0 12-11 6V-5ZM-11-5L0 1 11-5M0 1V12',
   refine:'M-12 9L-6-9H-2L-1 0 5-4V0L11-4V9ZM-4 5H6',
   cz:'M0-12L12 10H-12ZM0-5V3M0 6V8',trade:'M-11-5H11L5-11M11 5H-11L-5 11'
  };
  const color=k=>k==='clinic'?'var(--end)':k==='lift'||k==='hub'?'#ad93e5':k==='cz'?'#fd8665':'var(--ink)';
  const selected=new Set(path.flatMap(u=>[u.a,u.b])),current=ops[from];
  const w=isWK||ops.includes('refine')||ops.includes('cz')?800:682,ww=isWK?182:134;
  let svg='<svg viewBox="0 0 '+w+' 351" text-anchor="middle" class="walk-station" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+(en?'Station signs and services':'站内导视与换乘关系')+'">';
  const line=(d,c,b=1,a=.4,style='')=>'<path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+b+'" opacity="'+a+'" '+style+'/>';
  const lineTone='var(--soft)',routeTone='var(--route)';
  svg+=line('M8 25V8H53M'+(w-52)+' 8H'+(w-8)+'V26M8 324V343H52M'+(w-52)+' 343H'+(w-8)+'V324',lineTone,1.5,.7);
  if(!isWK){
   svg+='<path d="M15 123L34 104H145L167 125V221L146 244H31L15 228Z" fill="var(--soft)" opacity=".10"/>';
   svg+=line('M24 121H41M24 133H41M132 121H151M132 133H151M24 216H41M24 228H41M132 216H151M132 228H151',lineTone,5,.41);
   svg+=line('M70 113H110M70 233H110',lineTone,3,.56);
   svg+='<text x="88" y="73" fill="var(--soft)" font-family="Consolas,monospace" font-size="15" letter-spacing="1.3">'+({ps:'PSS',wk:'WKL',gt:'GATE',gh:'HEX'}[net.station.tag]||'STA')+' / HUB</text>';
   svg+=line('M33 89H128M24 265H129',lineTone,1.3,.24);
   svg+='<text x="82" y="288" fill="var(--soft)" font-size="15">'+(en?'SIGN GUIDE':'站内导视')+'</text>';
  }
  for(const edge of net.edges){
   const x=points[ops[edge.a]],y=points[ops[edge.b]];
   const link=path.find(n=>(n.a===edge.a&&n.b===edge.b)||(n.b===edge.a&&n.a===edge.b));
   const [a,b]=link?.a===edge.b?[y,x]:[x,y],lift=edge.line==='lift';
   const dx=b[0]-a[0],dy=b[1]-a[1];
   const d='M'+a+'L'+b,ink=link?routeTone:lift?'#b197e7':lineTone;
   svg+=line(d,ink,link?20:17,.36);
   svg+=line(d,'var(--base)',link?17:14,1);
   svg+=line(d,ink,link?15:11,link?.24:.15);
   svg+=line(d,ink,link?3:2,link?1:.64,lift&&!link?'stroke-dasharray="5 4"':'');
   if(link){
    const r=Math.atan2(dy,dx)*180/Math.PI;
    svg+='<g transform="translate('+((a[0]+b[0])/2)+' '+((a[1]+b[1])/2)+') rotate('+r+')"><path d="M-4-8L5 0-4 8" fill="none" stroke="var(--base)" stroke-width="7"/><path d="M-4-8L5 0-4 8" fill="none" stroke="'+ink+'" stroke-width="4"/></g>';
   }
  }
  const escapeLabel=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const planShape=(k,L,h)=>{
   const x=L-8,y=h-9;
   if(k==='hangar')return 'M-'+(x-5)+' -'+h+'H'+(L-22)+'l22 22v'+(2*h-44)+'l-22 22H-'+(x-5)+'l-13 -13v-'+(2*h-26)+'Z';
   if(k==='lift'||k==='hub')return 'M-'+(x-14)+' -'+h+'H'+(x-14)+'l17 12v'+(2*h-24)+'l-17 12H-'+(x-14)+'l-17 -12v-'+(2*h-24)+'Z';
   if(k==='asop')return 'M-'+(L-9)+' -'+h+'H'+(L-9)+'l9 9V'+y+'H33l-9 9H-24l-9 -9H-'+L+'V-'+(h-9)+'Z';
   if(k==='clinic')return 'M-'+(x-9)+' -'+h+'H'+(x-5)+'L'+L+' -'+(h-13)+'V'+(h-25)+'l-25 25H-'+(L-8)+'l-8 -8V-'+(h-17)+'Z';
   if(k==='hall')return 'M-36 -'+h+'H36L'+(L-2)+' -28V28L36 '+h+'H-36L-'+(L-2)+' 28V-28Z';
   if(k==='hab')return 'M-'+L+' -'+h+'H'+L+'V32H42V'+h+'H-42V32H-'+L+'Z';
   return 'M-'+(L-12)+' -'+h+'H'+(L-6)+'l6 6V'+(h-11)+'l-11 11H-'+(L-6)+'l-6 -6V-'+(h-12)+'Z'
  };
  const details=(k,L,h,c)=>{
   let out='';
   if(k==='hangar'||k==='freight'||k==='cargo'){
    for(let i=0;i<5;i++)out+=line('M-'+(L-8)+' '+(i*9-20)+'h7 M'+(L-8)+' '+(i*9-20)+'h-7',c,3,.65);
    out+=line('M-30 -39H30M-30 39H30',c,2,.55);
   }else if(k==='lift'||k==='hub'){
    out+=line('M-39 -34l-12 8V23L-39 32M39-34l12 8V23L39 32',c,2,.41);
   }else if(k==='hall'){
    out+=line('M-28 -37H-16M16 -37H28M-8 38H8',c,3,.64)
   }else if(k==='hab'){
    for(let i=-2;i<=2;i++)out+=line('M'+(i*22-7)+' -38h15',c,4,.5);
   }else if(k==='asop'||k==='admin'||k==='clinic'){
    for(const i of [-1,1])out+=line('M'+(i*(L-22))+' -35h'+(-i*14)+'m0 4h'+(i*14),c,1.7,.48);
   }
   return out;
  };
  for(const [i,k] of ops.entries()){
   const n=net.nodes[i],[x,y]=points[k],L=ww/2,h=43;
   const focus=from===i||to===i,sel=selected.has(i)||focus;
   const col=from===i?routeTone:to===i?'var(--end)':sel?routeTone:color(k);
   const a=planShape(k,L,h);
   const stamp=from===i?'A':to===i?'B':'';
   svg+='<g role="button" tabindex="0" data-stop="'+i+'" transform="translate('+x+' '+y+')" aria-label="'+(en?escapeLabel(n.en):n.zh)+'" aria-pressed="'+focus+'"><title>'+n.zh+' / '+escapeLabel(n.en)+'</title>';
   svg+='<path d="'+a+'" fill="var(--base)" stroke="'+col+'" stroke-opacity="'+(sel?1:.47)+'" stroke-width="'+(focus?3:1.5)+'"/><path d="'+a+'" fill="'+col+'" fill-opacity="'+(sel?.15:.043)+'"/>';
   svg+=details(k,L,h,col);
   svg+=line(g[k]||g.cargo,col,2.1,1,'transform="translate(0 '+(en?-13:-23)+')" stroke-linecap="round" stroke-linejoin="round"');
   if(stamp)svg+='<path fill="none" stroke="'+col+'" stroke-width="2.8" transform="translate('+(L-17)+' -26)" d="'+(stamp==='A'?'M-6 8L0-8 6 8M-4 3H4':'M-5-8H1Q10-4 1 0Q12 3 1 8H-5V-8M-5 0H2')+'"/>';
   const enSize=Math.min(en?20:17,(ww-13)/Math.max(1,n.en.length*.58));
   svg+='<g data-label-block>';
   if(!en)svg+='<text y="12" font-size="21" font-weight="650" fill="'+(sel?col:'var(--ink)')+'">'+n.zh+'</text>';
   svg+='<text y="'+(en?21:32)+'" font-size="'+enSize+'" fill="'+(sel?col:en?'var(--ink)':'var(--soft)')+'">'+escapeLabel(n.en)+'</text></g></g>';
  }
  return svg+'</svg>'
 }
 // A directory of confirmed transfers. The plate uses logical groups and
 // next stops, never projected world coordinates or automatic room tracking.
 function directoryDiagram(net,from,to,path,focus){
  const en=!!window.StarDisplay?.en,tr=(a,b)=>en?b:a;
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const c='var(--accent)',s='var(--soft)',p='var(--ink)',v='var(--line)',b='var(--base)',r='var(--route)',g='var(--end)';
  const active=new Set(path.flatMap(o=>[o.a,o.b])),marked=key=>key===from||key===to||active.has(key);
  const tint=id=>id===to?g:id===from||active.has(id)?r:p;
  const line=(d,t=v,w=1.5,a=.75,m='')=>'<path d="'+d+'" stroke="'+t+'" stroke-width="'+w+'" opacity="'+a+'" fill="none" stroke-linejoin="round" '+m+'/>';
  const label=(x,y,name,size=20,col=p,anchor='middle',weight=600)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+col+'" font-size="'+size+'" font-weight="'+weight+'">'+esc(name)+'</text>';
  const plate=(x,y,w,h,k=12)=>'M'+(x+k)+' '+y+'H'+(x+w)+'V'+(y+h-k)+'l-'+k+' '+k+'H'+x+'V'+(y+k)+'Z';
  const surface=(d,clr=c,amount=.055,alpha=.34)=>'<path d="'+d+'" stroke="'+clr+'" stroke-opacity="'+alpha+'" stroke-width="1.4" fill="'+clr+'" fill-opacity="'+amount+'"/>';
  const glyphs={
   hall:'M-11 -3L0 -11 11 -3V10H-11ZM-4 10V0H4V10',
   hub:'M-11 0L0 -11 11 0 0 11ZM-4 0L0 -4 4 0 0 4Z',
   hangar:'M-11 10V-5L0 -12 11 -5V10ZM-6 -1H6M-6 4H6',
   lift:'M-11 -4L-6 -10 -1 -4M-6 -10V8M1 4L6 10 11 4M6 10V-8',
   asop:'M-11 -9H11V6H-11ZM0 6V10M-6 10H6M-5 2L0 -4 5 2',
   hab:'M-11 -8V10M-11 3H11V10M-7 -2H-2V1H-7ZM1 -5H7L11 -2V3',
   clinic:'M-3 -11H3V-3H11V3H3V11H-3V3H-11V-3H-3Z',
   admin:'M-9 -10H9V10H-9ZM-5 -5H4M-5 0H4M-5 5H1',
   shop:'M-10 -3V10H10V-3M-12 -3L-8 -10H8L12 -3ZM-4 10V3H4V10',
   cargo:'M0 -12L11 -6V6L0 12 -11 6V-6ZM-11 -6L0 0 11 -6M0 0V12',
   cz:'M-8 -5V-10H-3M3 -10H8V-5M8 5V10H3M-3 10H-8V5M-5 0L0 -5 5 0 0 5Z',
   refine:'M-11 10V-2L-3 -7V-1L3 -4V-11H9L11 10ZM-6 4H6',
   print:'M-7 -4V-11H7V-4M-7 5H-11V-4H11V5H7M-6 1H6V11H-6Z',
   gate:'M-10 10V-10H10V10M-3 10V-10M3 10V-10',
   board:'M-7 -10H3L8 -5V10H-7ZM-3 7V3M1 7V3M5 7V3M-3 -5H1',
   timer:'M0 -10A10 10 0 1 0 .1 -10M0 -6V0L5 3',
   cafe:'M-10 -4V2Q-10 9 -2 9Q6 9 6 2V-4ZM6 -3H10Q13 2 6 4M-5 -8V-10M1 -8V-10',
   ship:'M0 -12L12 10 0 5 -12 10ZM0 -4V5',
   exit:'M-3 -10H-11V10H-3M-4 0H11M5 -6L11 0 5 6'
  }
  const glyph=(key,x,y,clr=c,k=1)=>line(glyphs[key]||glyphs.hub,clr,2,1,'transform="translate('+x+' '+y+') scale('+k+')" stroke-linecap="round"');
  const arrow=(x,y,angle,clr,scale)=>'<path d="M-7 -6L1 0 -7 6 7 0Z" fill="'+clr+'" transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')"/>';
  const sign=(x,y,w,h,clr,q)=>{
   const d=plate(x-w/2,y-h/2,w,h,Math.min(13,h*.18));
   return '<path d="'+d+'" fill="'+b+'"/>'+surface(d,clr,q?.13:.047,q?1:.52)+
    (q?line('M'+(x-w/2+8)+' '+(y+h/2-6)+'h24M'+(x+w/2-32)+' '+(y-h/2+6)+'h24',clr,3,1):'')
  };
  const stop=(i,contents)=>{
   const n=net.nodes[i];
   return '<g role="button" tabindex="0" data-stop="'+i+'" aria-label="'+esc(tr(n.zh,n.en))+'" aria-pressed="'+String(i===from||i===to)+'"><title>'+esc(n.zh+' / '+n.en)+'</title>'+contents+'</g>'
  }
  const badges=(i,x,y)=>{
   const letter=i===from?'A':i===to?'B':'';
   if(!letter)return '';
   return '<g data-static>'+surface(plate(x-12,y-11,24,22,4),tint(i),1,1)+label(x,y+6,letter,17,b)+'</g>'
  };
  const legend=(title,side)=>{
   return '<g data-static>'+line('M10 29V8H37M863 8H890V29M10 375V397H37M863 397H890V375',c,2,.6)+
    label(24,35,title,20,c,'start',650)+label(877,35,side,19,s,'end',570)+'</g>'
  }
  const render=(title,svg)=>'<svg viewBox="0 0 900 406" class="walk-station walk-directory" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+esc(title)+'">'+svg+'</svg>';
  const edge=(xa,ya,xb,yb,on,clr,one=false,dash=false,extra=[])=>{
   const route=[[xa,ya],...extra,[xb,yb]],d='M'+route.map(q=>q.join(' ')).join(' L');
   const style=dash?'stroke-dasharray="10 8"':'';
   const len=route.slice(1).map(([x,y],i)=>Math.hypot(x-route[i][0],y-route[i][1]));
   const j=len.indexOf(Math.max(...len)),[x1,y1]=route[j],[x2,y2]=route[j+1];
   const angle=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
   return line(d,clr,on?14:11,on?.22:.12,style)+line(d,clr,on?4:2.2,on?1:.56,style)+
    (one||on?arrow((x1+x2)*.5,(y1+y2)*.5,angle,clr,on?1.43:1.1):'')
  };
  const areaButton=(i,x,y,w,h,name,note,hot)=>{
   const ink=hot?r:c;
   return '<g data-level="'+i+'" role="button" tabindex="0" aria-label="'+esc(name)+'">'+sign(x,y,w,h,ink,hot)+
    '<g data-label-block>'+label(x-w/2+14,y+(note?-2:7),name,note?21:22,ink,'start')+
    (note?label(x-w/2+14,y+21,note,16,s,'start',570):'')+'</g>'+arrow(x+w/2-14,y,0,ink,1)+'</g>'
  };
  if(net.id==='levski'){
   // Four verified levels. Branching stops are directory entries rather than
   // invented doors or distances along the central lift.
   const floors=net.levels,spine=floors.map(q=>q[0]),names=levskiDecks;
   const keys=['lift','gate','hangar','cargo','lift','hangar','clinic','hab','hab','ship','lift','shop','cz','shop','cafe','lift','refine','cargo','admin','admin','lift'];
   const labels={1:['外气闸','Airlock'],2:['停机坪','Pads'],3:['货运甲板','Cargo'],5:['机库安检','Hangars'],6:['医院','Mercy'],7:['家与心','H & H'],8:['联盟公寓','Alliance'],9:['蒂奇船行','Teach’s'],11:['大集市','Bazaar'],12:['武器','Weapons'],13:['护甲','Armor'],14:['咖啡','Musain'],16:['精炼厂','Refinery'],17:['补给','Supply'],18:['运营处','Control'],19:['市政','Municipal'],20:['钻井站','Borehole']};
   const title=tr('列夫斯基  /  中央梯','LEVSKI  /  CENTRAL LIFT')
   if(focus==null){
    let svg=legend(title,tr('点楼层放大  ·  站内导视','Select a deck  ·  directory'))
    const Y=i=>88+86*i
    svg+=line('M196 66V372M216 66V372',s,2,.56)
    for(const e of path.filter(q=>q.line==='lift')){
     const u=Y(spine.indexOf(e.a)),j=Y(spine.indexOf(e.b))
     svg+=edge(206,u,206,j,true,r)
    }
    for(const [i,ids] of floors.entries()){
     const hot=ids.some(marked),y=Y(i),ink=hot?r:c,q=ids.slice(1)
     svg+=areaButton(i,92,y,154,68,'L0'+i,tr(...names[i]),hot)
     svg+=stop(ids[0],sign(206,y,46,47,hot?r:c,hot)+glyph('lift',206,y,hot?r:c,1.12))
     const width=640/q.length
     svg+=line('M230 '+y+'H255',ink,3,.63)
     for(const [j,id] of q.entries()){
      const x=244+(j+.5)*width,h=marked(id),clr=h?tint(id):c
      const txt=labels[id][en?1:0],f=Math.min(en?20.5:23,(width-10)/(txt.length*(en?.63:1)))
      svg+=stop(id,sign(x,y,width-7,68,clr,h)+glyph(keys[id],x,y-13,clr,1.06)+label(x,y+22,txt,f,tint(id))+badges(id,x-width*.5+19,y-19))
     }
    }
    return render(title,svg)
   }
   const z=Number(focus),items=floors[z].slice(1),x0=120,cy=225;
   let svg=legend(title,'L0'+z+'  /  '+tr(...names[z]));
   svg+=areaButton('all',111,92,184,53,tr('返回楼层','All decks'),'',false)
   const cnt=items.length,col=Math.ceil(cnt/2),step=625/col;
   const branch=(x,y,i)=>line('M'+x+' '+cy+'V'+y,marked(i)?r:c,marked(i)?4:2,marked(i)?1:.46);
   const shaft=spine[z];
   svg+=line('M'+x0+' '+cy+'H867',c,14,.13)+line('M'+x0+' '+cy+'H867',c,2,.56);
   const pinX=j=>246+step*(.5+j%col);
   for(const e of path){
    const id=e.a===shaft?e.b:e.b===shaft?e.a:null;
    if(id==null||!items.includes(id))continue;
    const i=items.indexOf(id),x=pinX(i),y=i>=col?320:130;
    svg+=e.b===shaft?edge(x,y,x0,cy,true,r,false,false,[[x,cy]]):edge(x0,cy,x,y,true,r,false,false,[[x,cy]])
   }
   svg+=stop(shaft,sign(x0,cy,192,91,marked(shaft)?r:c,marked(shaft))+glyph('lift',x0,cy-17,c,1.25)+label(x0,cy+24,tr('中央电梯','Central lift'),24,tint(shaft))+badges(shaft,48,202));
   for(const [i,id] of items.entries()){
    const x=pinX(i),y=i>=col?320:130,n=net.nodes[id],title=tr(n.zh,n.en),ink=marked(id)?tint(id):c,l=step-18;
    svg+=branch(x,y,id)+stop(id,sign(x,y,l,91,ink,marked(id))+glyph(keys[id],x,y-18,ink,1.21)+label(x,y+22,title,Math.min(24,(l-14)/(title.length*(en?.58:1))),tint(id))+badges(id,x-l/2+17,y-23))
   }
   svg+=areaButton((z+1)%4,116,332,192,49,'L0'+((z+1)%4)+'   '+tr('换层','Switch'),'',false)
   return render(title,svg)
  }
  const gh=net.station?.tag==='gh',wk=net.station?.tag==='wk',ps=net.station?.tag==='ps';
  const cz=net.kind==='cz',coords=[],kinds=[],short=[],extras={},conditions={};
  let title='',caption='',halo='';
  const mark=(id,x,y,k,zh,us)=>{coords[id]=[x,y];kinds[id]=k;short[id]=[zh,us]}
  if(gh){
   title=tr('六角湾  /  换乘','GRIM HEX  /  TRANSFERS')
   caption=tr('中庭与抵达层分开  ·  诊所看导视','Lounge ↕ Concourse  ·  Check clinic signs')
   const ghPos={hangar:[105,98],lift:[315,98],hall:[534,98],asop:[780,98],clinic:[775,208],hub:[535,305],shop:[782,305],hab:[309,305],admin:[107,305]}
   const tags={hub:['下层中庭','Concourse'],hall:['抵达大厅','Arrivals'],clinic:['医疗指引','Medical'],lift:['机库客梯','Lift'],shop:['武器与护甲','Skutters'],asop:['取船终端','ASOP'],admin:['交易终端','Admin']}
   for(const [i,k] of net.ops.entries())mark(i,...ghPos[k],k,...(tags[k]||[net.nodes[i].zh,net.nodes[i].en]))
   const hub=net.ops.indexOf('hub')
   extras[hub+'-'+net.ops.indexOf('admin')]=[[535,374],[107,374]]
   extras[net.ops.indexOf('hall')+'-'+net.ops.indexOf('clinic')]=[[641,98],[641,208]]
   // Services on an unconfirmed level get a dashed lookup lead only.
   halo=surface(plate(14,50,875,98,21),c,.04,.27)+surface(plate(14,255,875,135,21),c,.04,.27)+
    '<g data-static>'+glyph('lift',482,201,c,1.15)+label(456,208,tr('中央电梯','Main lifts'),21,c,'end')+
    label(38,208,tr('下层大屏  /  旧 38 酒吧','Atrium  /  Old ’38'),20,s,'start',550)+'</g>'
  }else if(cz){
   title=net.en+'   /   CZ';
   if(net.id==='check'){
    caption=tr('01 北翼   /   02 + 03 机库','01 NORTH   /   02 + 03 HANGAR')
    mark(0,794,206,'gate','东／北入口','Entry 1 / 2')
    mark(1,575,206,'print','西侧蓝卡机','Blue cards')
    mark(2,575,103,'board','主板 01','Board 01')
    mark(3,306,103,'lift','北线单向梯','North lift')
    mark(4,111,210,'hangar','主板 02 + 03','Boards 02/03')
    mark(5,306,322,'lift','南线单向梯','South lift')
    extras['0-5']=[[794,322]];extras['1-3']=[[434,206],[434,103]]
    extras['3-4']=[[111,103]];extras['5-4']=[[111,322]]
    conditions['0-5']=[578,320,'两道蓝卡门','Two blue doors'];
    conditions['1-3']=[307,208,'红卡＋蓝卡','Red + blue'];
   }else if(net.id==='orbit'){
    caption=tr('04 西翼   /   07 东北机库','04 WEST   /   07 NE HANGAR')
    mark(0,659,324,'gate','入口 A／B／C','Access A–C')
    mark(1,415,324,'hub','中央路口','Junction')
    mark(2,415,208,'gate','红卡门后','Red door')
    mark(3,136,208,'board','主板 04','Board 04')
    mark(4,415,88,'gate','北侧蓝卡门','Blue doors')
    mark(5,755,88,'hangar','主板 07','Board 07')
    conditions['2-3']=[137,132,'西翼保险丝门','West fuse door'];
    conditions['4-5']=[746,162,'两道蓝卡门','Two blue doors'];
    conditions['0-1']=[652,251,'各过一道保险丝门','Fuse at each entry']
   }else{
    caption=tr('密室 05   /   金库高处 06','05 CRYPT   /   06 VAULT')
    mark(0,112,210,'hub','幽灵竞技场','Ghost Arena')
    mark(1,112,334,'print','密室卡机','Crypt card')
    mark(2,403,250,'gate','密室卡门','Crypt gate')
    mark(3,764,250,'board','主板 05','Board 05')
    mark(4,403,94,'timer','定时门','Timer gate')
    mark(5,764,94,'board','主板 06','Board 06')
    extras['0-4']=[[112,94]]
    conditions['0-1']=[360,337,'先取卡再回中庭','Get card, return']
    conditions['2-3']=[742,337,'05 需要密室卡','05 · Crypt card']
   }
  }else{
   const freight=net.ops.includes('cargo'),refine=net.ops.includes('refine'),zone=net.ops.includes('cz')
   title=wk?tr('任务交付  /  货梯','DELIVERY  /  FREIGHT'):tr('站内换乘  /  客梯','TRANSFER  /  LIFTS')
   caption=zone?tr('争夺区  /  任务图','CZ  /  Operation map'):tr('服务导视  ·  非比例图','Directory  ·  not to scale')
   const coordsByType={
    hangar:[96,205],lift:[286,205],hall:[485,205],asop:[485,84],hub:[677,205],shop:[677,84],hab:[485,333],clinic:[286,333],admin:[286,84],
    cargo:[677,333],cz:[848,84],refine:[848,333],freight:[439,206],trade:[751,206]
   }
   if(ps)Object.assign(coordsByType,{hangar:[108,205],lift:[333,205],hall:[560,205],shop:[786,205],asop:[560,84],hab:[560,333],clinic:[786,333],admin:[786,84]})
   if(wk)coordsByType.hangar=[138,206]
   if(freight||refine||zone){
    const h={hangar:88,lift:265,hall:444,hub:626,shop:626,clinic:265,asop:444,hab:444,cargo:626,cz:807,refine:807}
    for(const [k,x] of Object.entries(h))coordsByType[k][0]=x
   }else if(!ps&&!wk){
    for(const k of ['hall','asop','hab'])coordsByType[k][0]=546
    for(const k of ['lift','clinic'])coordsByType[k][0]=326
    for(const k of ['hub','shop'])coordsByType[k][0]=776
   }
   const tags={hangar:['机库','Hangar'],hub:['换乘客梯','Transfer'],hall:['主大厅','Lobby'],shop:['商店与补给','Shops'],cargo:['货运中心','Cargo'],clinic:['诊所','Clinic'],refine:['精炼甲板','Refinery'],lift:['机库客梯','Lift'],cz:['争夺区','CZ entry'],asop:['取船终端','ASOP']}
   for(const [i,k] of net.ops.entries())mark(i,...coordsByType[k],k,...(tags[k]||[net.nodes[i].zh,net.nodes[i].en]))
   if(refine)extras[net.ops.indexOf('hub')+'-'+net.ops.indexOf('refine')]=[[807,205]]
   if(wk){
    for(const x of [230,256,282,608,634,660])halo+=surface(plate(x,140,20,26,4),c,.07,.4)
   }else halo+=surface(plate(9,146,877,118,22),c,.05,.4)
  }
  let nodes='',lanes='';
  for(const item of net.edges){
   const i=item.a,j=item.b,u=coords[i],w=coords[j],code=i+'-'+j
   const flow=path.find(e=>e.a===i&&e.b===j||e.b===i&&e.a===j)
   const on=!!flow,flip=on&&flow.a!==i;
   const clr=on?r:item.line==='lift'?c:s,ks=extras[code]||[];
   const trail=flip?[...w,...u]:[...u,...w];
   lanes+=edge(...trail,on,clr,item.one,item.line==='route',flip?ks.slice().reverse():ks)
  }
  for(const [id,pos] of coords.entries()){
   const [x,y]=pos,hot=marked(id),ink=hot?tint(id):c,wide=cz||gh||wk,W=wide?176:154,H=wide?78:82;
   const [zh,us]=short[id],q=tr(zh,us),k=kinds[id];
   const size=Math.min(en?24:22,(W-16)/Math.max(q.length*(en?.59:1),1));
   const text='<g data-label-block>'+label(x,y+(en?17:6),q,size,tint(id))+(en?'':label(x,y+30,us,Math.min(17,(W-16)/(us.length*.6)),hot?ink:s,'middle',550))+'</g>';
   nodes+=stop(id,sign(x,y,W,H,ink,hot)+glyph(k,x,y-(en?17:25),ink,en?.89:.79)+text+badges(id,x-W/2+19,y-H/2+17));
  }
  for(const [key,[x,y,cn,us]] of Object.entries(conditions)){
   const [i,j]=key.split('-').map(Number),on=path.some(e=>e.a===i&&e.b===j||e.a===j&&e.b===i),ink=on?r:s;
   const name=tr(cn,us),L=name.length*(en?11.25:20.4);
   nodes+='<g pointer-events="none"><rect x="'+(x-L*.5-10)+'" y="'+(y-15)+'" width="'+(L+20)+'" height="30" fill="'+b+'"/>'+label(x,y+6,name,19,ink)+'</g>'
  }
  return render(title,legend(title,caption)+halo+lanes+nodes)
 }
 function diagram(net,from,to,path,aboard,focus){
  if(net.station)return stationDiagram(net,from,to,path);
  if(net.levels)return levelDiagram(net,from,to,path,focus);
  if(net.id==='a18'||net.id==='lor')return branchDiagram(net,from,to,path,aboard);
  const pos=[[91,72],[320,72],[549,72],[549,199],[320,199],[91,199]];
  const pts=net.nodes.map((n,i)=>({...n,x:pos[i][0],y:pos[i][1]}));
  const point=(a,b)=>a.x+','+a.y+' '+b.x+','+b.y;
  let rail='',markers='',caps='';
  for(const edge of net.edges){
   const [a,b]=[pts[edge.a],pts[edge.b]],on=path.find(o=>o.a===a.id&&o.b===b.id||o.a===b.id&&o.b===a.id);
   const [zh,en,c]=lines[edge.line];
   const d=a.x===b.x||a.y===b.y?'M'+point(a,b):'M'+a.x+' '+a.y+'L'+(a.x+Math.sign(b.x-a.x)*80)+' '+a.y+'L'+(b.x-Math.sign(b.x-a.x)*80)+' '+b.y+'L'+b.x+' '+b.y;
   const labelX=(a.x+b.x)/2,labelY=(a.y+b.y)/2;
   const color=on?'var(--route)':c;
   const arrow=on?Math.atan2(pts[on.b].y-pts[on.a].y,pts[on.b].x-pts[on.a].x)*180/Math.PI:null;
   rail+='<g opacity="'+(on||!path.length?1:.52)+'"><path d="'+d+'" fill="none" stroke="var(--base)" stroke-width="14"/><path d="'+d+'" fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-width="'+(on?8:5)+'" '+(edge.line==='walk'?'stroke-dasharray="7 7"':'')+'/>'+(on?'<path class="foot-travel" d="'+d+'" fill="none" stroke="var(--ink)" stroke-width="3" stroke-dasharray="8 19"/>':'')+'</g>';
   if(on)rail+='<path transform="translate('+labelX+' '+labelY+') rotate('+arrow+')" d="M-8 -8L5 0-8 8" stroke="var(--ink)" stroke-width="4" fill="none"/>';
   const horiz=a.y===b.y,up=a.y<100;
   const x=horiz?labelX:a.x===b.x?labelX+(a.x>400?-58:58):labelX;
   const y=horiz?labelY+(up?29:-16):labelY+5;
   if(horiz||a.x===b.x)markers+='<text x="'+x+'" y="'+y+'" fill="'+(on?'var(--route)':'var(--soft)')+'" font-size="17" class="leg-caption">'+zh+'</text>';
  }
  for(const p of pts){
   const start=p.id===from,goal=p.id===to,stop=path.some(e=>e.b===p.id);
   const t=start?'var(--route)':goal?'var(--end)':'var(--ink)';
   const y=p.y<100?-39:42;
   caps+='<g data-stop="'+p.id+'" tabindex="0" role="button" aria-label="'+p.zh+' '+p.en+'" transform="translate('+p.x+' '+p.y+')"><rect x="-89" y="'+(p.y<100?-68:-14)+'" width="178" height="82" rx="7" fill="transparent"/>'+
    (start?'<circle r="24" class="here-ring" fill="none" stroke="'+t+'" stroke-width="2"/>':'')+
    (goal&& !start?'<path d="M0-17L17 0 0 17-17 0Z" stroke="'+t+'" fill="var(--base)" stroke-width="4"/>':'<circle r="'+(start?14:10)+'" fill="var(--base)" stroke="'+(start||stop?'var(--route)':'var(--soft)')+'" stroke-width="5"/>')+
    (start||goal?'<circle r="6" fill="'+t+'"/>':'')+
    '<text y="'+y+'" font-size="22" font-weight="bold" fill="'+t+'">'+p.zh+'</text><text y="'+(y+21)+'" font-size="16" fill="'+(start||goal?t:'var(--soft)')+'">'+p.en.toUpperCase()+'</text></g>';
  }
  return '<svg viewBox="0 0 640 276" aria-label="站点关系图" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" text-anchor="middle">'+rail+markers+caps+'</svg>';
 }
 function mount(desktop){
  const host=el('section','brand-surface ground-nav');host.hidden=true;host.dataset.screen=desktop?'right':'phone';
  host.innerHTML='<div class="walk-frame"><header class="walk-title"><button class="route-city"><span>步行导航 / ON FOOT</span><b></b></button><div class="walk-net"><span>服务器 FPS</span><b></b></div><div class="walk-net"><span>延迟 PING</span><b></b></div><button class="sl-crew-show">舱图 <small>DECK</small></button><button class="day-mode"></button><button class="gesture-show">表情动作 <small>EMOTES</small></button></header><div class="walk-main"><section class="walk-chart"><header><span class="walk-mode"></span><button class="route-from"></button><button class="route-to">目的地 / FIND　⌕</button></header><div class="foot-plan"></div><div class="walk-legend"><span>◉ 起点 / FROM</span><span>◇ 目的地 / TO</span><span class="walk-sky"></span></div></section><aside class="walk-side"><div class="walk-next"><small></small><b></b><span></span><p></p></div><div class="walk-go"><button class="back-step">上一步</button><button class="go-step"></button></div><button class="walk-quest"><small></small><b></b><span></span></button></aside></div><div class="walk-vitals"></div></div>';
  document.body.append(host);
  const q=s=>host.querySelector(s);
  const missions=el('button','sf-launch','任务图 / MAPS');
  q('.walk-legend').prepend(missions);
  missions.onclick=()=>{
   const m=fresh?.location?.map||{};
   const hit=net?.mission||window.FieldIndex?.siteBrief?.([m.stationId,m.id,m.site,m.zh,m.place,...(fresh?.location?.hierarchy||[])])||window.FieldAtlas?.match([fresh?.contract?.title,fresh?.contract?.objective,net?.en,...(fresh?.location?.hierarchy||[])].join(' '));
   const sys=fresh?.location?.map?.system||'';
   window.FieldAtlas?.open(hit||(/pyro/i.test(sys)?'check':/nyx/i.test(sys)?'qv':'onyx'));
  };
  // Only a confirmed on-foot sample enters this path. An empty vehicle
  // frame, the landing gear and the station name alone are not enough.
  let recentShip=null,confirmedWalk=false,outsideSince=null,outside=false;
  const decks=()=>window.ShipAtlas;
  const crew=q('.sl-crew-show');
  const pair=el('div','sl-walk-tools'),eng=el('button','sl-walk-eng');
  eng.type='button';eng.setAttribute('aria-haspopup','dialog');
  eng.innerHTML=window.StarDisplay?.en?'ENG':'工程 <small>ENG</small>';
  eng.title=window.StarDisplay?.en?'Engineering':'引擎舱工程监控';
  crew.before(pair);pair.append(crew,eng);
  const monitor=Engineering.walkPanel(host,eng,()=>{
   if(decks()?.fromSeat)decks().close();
   actions.close();find.close();contract.close();
  });
  crew.title='切换到舰船舱图与武备 / Decks & weapons';
  crew.onclick=()=>{
   // A deliberate choice in a confirmed public area is not undone on the next frame.
   if(fresh?.location?.walkingArea==='public')outside=true;
   decks()?.open(recentShip,{map:fresh?.location?.map,fromSeat:true,manual:true});
  };
  function forgetSeat(){
   if(decks()?.fromSeat)decks().close();
   recentShip=null;confirmedWalk=false;outsideSince=null;outside=false;
  }
  function areaGuide(m){
   const area=m.location?.walkingArea;
   if(!confirmedWalk){
    confirmedWalk=true;
    if(decks()?.fromHelm)decks().close();
    // Enter directly on the correct map, without a chooser or a one-frame
    // reveal of the ship when the first sample already identifies a lobby.
    if(area==='public')outside=true;
    if(!outside&&decks()?.hasInterior(recentShip)&&!decks()?.visible)
     decks().open(recentShip,{map:m.location?.map,fromSeat:true});
   }
   if(area==='hangar')outside=false;
   if(area!=='public'||outside){outsideSince=null;return}
   // Animating a cached frame for 650 ms is not proof of a second sample.
   const now=performance.now(),sample=m.frameSeq??m.timestamp??m;
   outsideSince??={at:now,sample};
   if(now-outsideSince.at>=650&&sample!==outsideSince.sample){
    outside=true;outsideSince=null;
    if(decks()?.fromSeat){
     decks().close();
     if(typeof Cockpit!=='undefined')Cockpit.motion?.page(q('.walk-frame'));
    }
   }
  }
  const wallet=Utility.wallet(host,[...host.querySelectorAll('.walk-net')],q('.day-mode'),true);
  const find=Utility.popup(host,'walk-find','站点搜索','SEARCH'),actions=Utility.popup(host,'gesture-panel','表情与动作','EMOTES'),contract=Utility.popup(host,'mission-panel','任务详情','TRACKED CONTRACT');
  const input=el('input');input.type='search';input.placeholder='搜中文名或英文名 / Search';input.autocomplete='off';input.setAttribute('aria-label','搜索目的地');
  const results=el('div','stop-results');find.body.append(input,results);find.foot.textContent='可选站点或切换城市路线图';
  const meter=q('.walk-vitals');
  const metrics={health:['健康','HP','%'],oxygen:['血氧','O₂','%'],hunger:['饱食','FOOD','%'],thirst:['水分','H₂O','%'],heartRate:['心率','BPM',''],bodyTemp:['体温','CORE','°C'],envTemp:['气温','ENV','°C']};
  for(const [id,[name,en]] of Object.entries(metrics)){
   const box=el('section');box.dataset.vital=id;box.append(el('small','',name+' '+en),el('b'),el('i'));meter.append(box);
  }
  let focus=null,net=null,manualCity=false,lastPlace='',origin=null,target=null,aboard=false,stack=[],how='',mode='auto',fresh=null,actionKey='',nodeBefore=null,lastHint='',source='',forceGoal=false,busy=false;
  const name=n=>n?n.zh+' / '+n.en:'';
  const next=(id,why,keep=false,paint=true)=>{
   if(focus!=null&&net?.levels&&!net.levels[focus]?.includes(id))focus=null;
   origin=id;how=why;aboard=false;
   if(!keep){stack=[]}
   if(paint)draw();
  };
  const set=(city,orig=null,why='',paint=true)=>{
   focus=null;net=city;origin=orig;target=net?.station&&orig===net.goal?0:net?.goal??null;aboard=false;stack=[];how=why;forceGoal=false;if(paint)draw()
  };
  let kind='';
  function choices(){
   results.replaceChildren();
   const filter=input.value.trim();
   if(kind==='city'){
    for(const n of Object.values(nets)){
     if(filter&&!match({aliases:[n.zh,n.en,...(n.search||[]),...(n.kind==='cz'?['争夺区','CZ']:[])]},filter))continue;
     const english=!!window.StarDisplay?.en;
     const prefix=n.region?(english?n.region[1]:n.region[0])+'　·　':'';
     const suffix=n.kind==='cz'?(english?' • CZ':' · 争夺区'):'';
     const b=el('button','',prefix+(english?n.en:name(n))+suffix);b.dataset.city=n.id;b.onclick=()=>{manualCity=true;set(n);find.close()};results.append(b)
    }
   }else if(net){
    for(const n of net.nodes){
     if(filter&&!match(n,filter))continue;
     const b=el('button','',name(n));b.dataset.node=n.id;
     b.onclick=()=>{if(kind==='from')next(n.id,'手选');else{target=n.id;forceGoal=true;aboard=false;stack=[];draw()}find.close()};results.append(b);
    }
   }
   if(!results.children.length)results.append(el('p','','没有匹配站点 / NO MATCH'));
  }
  const search=k=>{
   kind=net?k:'city';find.panel.hidden=false;input.value='';
   txt(find.panel.querySelector('strong'),({city:'城市与任务区',from:'选择起点',to:'选择目的地'})[kind]);
   choices();input.focus();
  };
  input.oninput=choices;input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&results.querySelectorAll('button').length===1)results.querySelector('button').click()};
  q('.route-city').onclick=()=>search('city');q('.route-from').onclick=()=>search('from');q('.route-to').onclick=()=>search('to');
  const mapPrefs=new Map();
  let original=false;
  const directory=()=>!!(net&&(net.station||net.id==='levski'||net.kind==='cz'));
  const mapStyle=el('button','walk-style');
  mapStyle.type='button';
  mapStyle.onclick=e=>{e.stopPropagation();original=!original;draw()};
  q('.walk-mode').after(mapStyle);

  function walkLens(){
   const box=q('.foot-plan'),svg=box.querySelector('svg'),lens=window.SLMapLens;
   box.__slDispose?.();box.dataset.lens=svg&&lens?'yes':'no';
   if(!svg||!lens||!net){host.removeAttribute('data-map-full');return}
   svg.setAttribute('data-interactive','');
   const id=net.id+'-'+(focus??'all')+'-'+(directory()&&!original?'directory':'base');
   if(!mapPrefs.has(id))mapPrefs.set(id,{zoom:1,offset:[0,0]});
   const opts=mapPrefs.get(id),bar=el('div','walk-lens');
   const en=window.StarDisplay?.en;
   const full=()=>lens.expand(host,!host.hasAttribute('data-map-full'));
   for(const [k,g,zh,enName] of [['ccw','↶','左转 90°','Rotate left'],['north','↑','原图朝向','Original orientation'],['cw','↷','右转 90°','Rotate right'],['out','−','缩小','Zoom out'],['reset','100%','复位','Reset'],['in','+','放大','Zoom in'],['expand','⛶','全屏地图','Full map']]){
    const btn=el('button','',g);btn.type='button';btn.dataset.lensOpt=k;btn.title=en?enName:zh;
    btn.setAttribute('aria-label',btn.title);
    if(k==='expand')btn.dataset.expand='';
    btn.onclick=e=>{e.stopPropagation();if(k==='expand')full();else box.slZoom?.(k)};
    bar.append(btn);
   }
   box.append(bar);
   lens.svgMap(box,opts,{observeFirst:!!decks()?.fromSeat,onChange:o=>{
    bar.querySelector('[data-lens-opt=reset]').textContent=Math.round(o.zoom*100)+'%';
    bar.querySelector('[data-lens-opt=north]').textContent=['↑','→','↓','←'][o.turn/90]+' '+o.turn+'°';
   }});
   lens.expand(host,host.hasAttribute('data-map-full'));
  }
  const click=e=>{
   if(e.target.closest('.walk-lens,button'))return;
   const level=e.target.closest('[data-level]')?.dataset.level;
   if(level!=null){focus=level==='all'?null:+level;draw();return}
   const id=e.target.closest('[data-stop]')?.dataset.stop;if(id==null){if(net&&window.SLMapLens)SLMapLens.expand(host,!host.hasAttribute('data-map-full'));return}
   if(origin==null)next(+id,'手选');else{target=+id;forceGoal=true;aboard=false;stack=[];draw()}
  };
  q('.foot-plan').onclick=click;q('.foot-plan').onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();click(e)}};
  q('.back-step').onclick=()=>{if(aboard){aboard=false;draw()}else if(stack.length)next(stack.pop(),'手动',true)};
  q('.go-step').onclick=()=>{
   if(!net||origin==null)return search('from');
   const step=route(net,origin,target)[0];if(!step)return search('to');
   if(ride(step)&&!aboard){aboard=true;draw();return}
   stack.push(origin);next(step.b,'手动',true);
  };
  function draw(){
   const list=route(net,origin,target),step=list[0],here=net?.nodes[origin],to=net?.nodes[target],stop=net?.nodes[step?.b],line=lines[step?.line];
   const onlyEn=!!window.StarDisplay?.en;
   txt(q('.route-city span'),net?(onlyEn?'ON FOOT   /   '+(net.region?.[1]||'MAP'):net.en):onlyEn?'ON FOOT':'步行导航 / ON FOOT');
   txt(q('.route-city b'),net?(onlyEn?net.en:net.zh)+'  ⌄':((fresh?.location?.map?.place||fresh?.location?.map?.zh)?Utility.shortPlace(fresh.location.map.system,fresh.location.map.place,fresh.location.map.zh):(onlyEn?'Select a place':'选择城市'))+'  ⌄');
   txt(q('.walk-mode'),net?net.station?(window.StarDisplay?.en?'WAYFINDING':'导视 / SIGNS'):net.levels?'楼层 / LEVEL':net.kind==='mission'?'任务示意 / MISSION':net.kind==='cz'?'争夺区 / CZ':aboard?'乘车中 / ABOARD':'路线图 / TRANSIT':'地点 / LOCATION');
   const pureEN=onlyEn;
   txt(q('.route-from'),pureEN?(here?here.en:'From')+' ⌄':here?how+' · '+here.zh+' ⌄':'选择起点 / FROM ⌄');
   txt(q('.route-to'),pureEN?(to?'To '+to.en:'Find')+' ⌕':to?'去 '+to.zh+'  ⌕':'目的地 / FIND　⌕');
   const show=directory();mapStyle.hidden=!show;
   if(show){
    txt(mapStyle,original?(onlyEn?'New':'新版'):(onlyEn?'Classic':'原图'));
    mapStyle.title=original?(onlyEn?'Transfer map':'分区换乘图'):(onlyEn?'Use original diagram':'查看原版示意图');
    mapStyle.setAttribute('aria-label',mapStyle.title)
   }
   q('.foot-plan').innerHTML=show&&!original?directoryDiagram(net,origin,target,list,focus):net?diagram(net,origin,target,list,aboard,focus):'';
   if(!net){
    // Without an indoor plan there is still a useful regional chart.
    // Only the compact map switch opens a picker, never an automatic transition.
    const scene=typeof SectorChart!=='undefined'&&SectorChart.get(fresh?.location);
    if(scene?.sys){
     q('.foot-plan').innerHTML=SectorChart.draw(scene,false,false,false);
     txt(q('.walk-mode'),onlyEn?'REGION':'区域星图 / REGION');
    }else{
     const wait=el('div','walk-locating');
     wait.append(el('b','',onlyEn?'Locating…':'正在确认位置'),el('small','',onlyEn?'Waiting for a location from the game':'正在等待游戏返回所在区域'));
     q('.foot-plan').append(wait);
    }
   }
   walkLens();
   const guide=step?.guide,en=!!window.StarDisplay?.en;
   const direction=guide?guide[en?1:0]:ride(step)?(en?'To '+stop.en:'往'+stop.zh):'';
   const badge=direction?(en?line[1]+'   /   '+direction:line[0]+'　·　'+direction):'';
   txt(q('.walk-next small'),!net?(fresh?.location?.map?.system?'当前区域 / REGION':'区域待确认 / LOCATION'):!here?'起点待选 / START':step?aboard?'下一站 / NEXT STOP':badge||line[0]+' / '+line[1]:origin===target?'已到达 / ARRIVED':'未收录路线 / NO ROUTE');
   const stopAt=net?.id==='orison'&&step?.a===3&&step.b===2?net.nodes[1]:stop;
   const loc=fresh?.location?.map;
   const place=loc?Utility.shortPlace(loc.system,loc.place||loc.region||loc.body||loc.system,loc.zh):'';
   if(!net){
    txt(q('.walk-next b'),place||(en?'On foot':'步行中'));
    txt(q('.walk-next span'),loc?.place&&loc.place!==place?loc.place:'ON FOOT');
    txt(q('.walk-next p'),place?(en?'No local route available. Showing the region.':'这里暂无步行路线，先显示所在区域。'):(en?'Navigation will switch when location data arrives.':'定位后自动显示当地导航。'));
   }else{
   txt(q('.walk-next b'),en?(stopAt?.en||here?.en||'Select origin'):stopAt?stopAt.zh:!here?'选择所在站点':here.zh);
   txt(q('.walk-next span'),en?(net?.station?'STATION GUIDE':'ON FOOT'):stopAt?stopAt.en.toUpperCase():here?.en?.toUpperCase()||'SELECT ORIGIN');
   txt(q('.walk-next p'),!here?net?.station?(en?'Pick your starting sign. The map shows connections, not measured distances.':'点选你看到的路牌作为起点。导视图表示换乘关系，不代表实测距离。'):'点地图上的站点设为起点。':step?aboard?(en?'Check the next stop before getting off.':'请核对车内的下一站，站名一致再下车。'):guide?guide[en?3:2]:step.hint:origin===target?'可点地图上的下一处目的地。':'单向通道无法反向规划。');
   }
   q('.route-from').hidden=q('.route-to').hidden=!net;
   q('.back-step').hidden=!net;
   txt(q('.go-step'),!net?(en?'Maps':'切换地图 / MAPS'):!here?'选起点 / SET':!step?'换目的地 / FIND':aboard?'已下车 / EXIT':ride(step)?'已上车 / BOARD':'下一步 / NEXT');
   q('.back-step').disabled=!stack.length&&!aboard;
   host.dataset.riding=String(aboard);
  }

  const preset=()=>{try{return localStorage.getItem('ground-theme')}catch{return null}};
  if(['day','night'].includes(preset()))mode=preset();
  function theme(){
   const h=Number.isFinite(fresh?.context?.pcHour)?fresh.context.pcHour:new Date().getHours(),day=mode==='auto'?h>=7&&h<19:mode==='day';
   host.dataset.light=day?'day':'night';
   txt(q('.day-mode'),(mode==='auto'?'自动 ':'')+(day?'☀ 日间':'☾ 夜间'));
   q('.day-mode').title='自动随电脑时间 07:00–19:00 / 自动 → 日间 → 夜间';
  }
  q('.day-mode').onclick=()=>{mode=mode==='auto'?'day':mode==='day'?'night':'auto';try{localStorage.setItem('ground-theme',mode)}catch{}theme()};
  const send=async key=>{
   const m=fresh,control=m?.control;if(!m||busy||!m.flags.onFoot||m.context?.menuOpen||document.hidden)return;
   if(m.source==='demo'){txt(actions.foot,'演示 · '+gestures[key][0]+' / '+gestures[key][1]);return}
   if(!control?.keys?.includes(key)||!window.monitor?.press)return;
   busy=true;
   const b=actions.body.querySelector('[data-gesture="'+key+'"]');if(b)b.disabled=true;
   try{
    const ok=await window.monitor.press(key,control.token);
    if(!actions.panel.hidden)txt(actions.foot,ok==='OK'?gestures[key][0]+' · 已发送 / SENT':ok==='RATE_LIMITED'?'请稍候再点 / WAIT':'当前动作不可用 / NOT AVAILABLE');
   }catch{txt(actions.foot,'连接已中断 / DISCONNECTED')}finally{busy=false;if(b)b.disabled=false}
  };
  const listActions=m=>{
   const permitted=m.source==='demo'?Object.keys(gestures):(m.control?.keys||[]).filter(k=>Object.hasOwn(gestures,k));
   const k=[m.control?.locked,m.flags?.onFoot,permitted.join('/')].join('|');
   q('.gesture-show').hidden=desktop||!m.flags?.onFoot||(!permitted.length&&!m.control?.locked);
   if(k===actionKey)return;actionKey=k;
   actions.body.replaceChildren();
   for(const key of Object.keys(gestures).filter(h=>permitted.includes(h))){
    const b=el('button');b.dataset.gesture=key;b.append(el('span','',gestures[key][0]),el('small','',gestures[key][1]));
    b.onclick=()=>send(key);actions.body.append(b);
   }
   txt(actions.foot,m.control?.locked?'在电脑配对页允许触控后可用。':permitted.length?'点按一次，执行一个动作 / TAP ONCE':'座位或角色状态不支持此动作');
  };
  q('.gesture-show').onclick=()=>{actions.panel.hidden=false};
  q('.walk-quest').onclick=showContract;
  function showContract(){
   contract.panel.hidden=false;
   const c=fresh?.contract||{},pos=fresh?.location?.map;
   const extra=window.SLContractCard?.update(contract,fresh),body=extra||contract.body;
   body.replaceChildren();
   const section=(label,v)=>{if(v)body.append(el('small','',label),el('p','',v))};
   section('所在地点 / REPORTED LOCATION',[pos?.zh,pos?.place].filter(Boolean).join(' / '));
   if(!extra){
    section('跟踪任务 / CONTRACT',c.title);section('委托方 / ISSUER',c.giver);section('当前目标 / OBJECTIVE',c.objective);
    if(c.total>0&&Number.isFinite(c.completed))section('已完成 / PROGRESS',c.completed+' / '+c.total);
   }
   if(net?.station){
    section(window.StarDisplay?.en?'WAYFINDING':'站内导视 / SIGNS',window.StarDisplay?.en?'Service connections only. Use in-station directions.':'按标识找服务区，左右和距离以站内实景为准。');
    const refs=['stuex',({ps:'ps',gt:'gates',wk:'wkl',gh:'grim'})[net.station.tag]||'rrs'];
    for(const key of refs){
     const src=window.FieldIndex?.links?.[key];if(!src)continue;
     const a=el('a','st-cite',src[window.StarDisplay?.en?2:0]+' ↗︎');
     a.href=src[1];a.target='_blank';a.rel='noopener noreferrer';
     if(window.monitor?.openMapSource)a.onclick=e=>{e.preventDefault();window.monitor.openMapSource(key)};
     body.append(a)
    }
   }
   if(net&&origin!=null){
    const steps=route(net,origin,target);
    section('路线 / ROUTE · '+name(net.nodes[origin]),steps.map((a,i)=>String(i+1)+'　'+lines[a.line][0]+' → '+name(net.nodes[a.b])+'\n'+(a.guide?a.guide[window.StarDisplay?.en?3:2]:a.hint)).join('\n'));
   }
  };
  function update(m,stale){
   // Short desktop holds carry a stale frame. Keep only the previous map
   // decision, hide live readings and discard any unfinished outside timer.
   const waiting=!stale&&(previewVehicle(m)||waitingForVehicle(m));
   if(waiting)forgetSeat();
   else if(stale&&m)outsideSince=null;
   else if(!m||m.context?.game!=='IN_GAME'||m.context?.motion==='EVA'||m.source==='demo'&&m.demoStop)forgetSeat();
   else if(m.flags?.hasVehicle&&m.ship){
    if(decks()?.fromSeat)decks().close();
    recentShip=m.ship;confirmedWalk=false;outsideSince=null;outside=false;
   }
   const terminal=CrewStation.terminal(m?.context);
   const walk=!!(!stale&&!waiting&&m&&(!m.flags?.hasVehicle||(m.flags.onFoot&&terminal))&&m.context?.game==='IN_GAME'&&m.context?.motion!=='EVA'&&(m.flags?.onFoot||m.context?.motion==='SEATED'&&!m.context?.turret&&(!recentShip||confirmedWalk||terminal)));
   if(!walk){
    monitor.update(null,false);
    outsideSince=null;
    if(!host.hidden){
     window.FieldAtlas?.close();host.removeAttribute('data-map-full');host.hidden=true;actions.close();find.close();contract.close();wallet.update(null,true);source='';nodeBefore=null;lastPlace='';fresh=null;manualCity=false;net=null;origin=null;target=null;
    }
    return false;
   }
   host.hidden=false;fresh=m;
   if(m.flags?.onFoot&&m.context?.motion!=='SEATED'&&!m.context?.turret)areaGuide(m);
   else outsideSince=null;
   monitor.update(m,terminal);
   const loc=m.location?.map||{},c=m.contract||{},v=m.vitals||{};
   const h=[loc.stationId,loc.id,loc.city,...(m.location?.hierarchy||[]),loc.site,loc.place,loc.zh].filter(Boolean);
   const place=h.join(' / '),signature=loc.system+'|'+place+'|'+c.title+'|'+c.objective;
   if(signature!==lastPlace){
    const detected=(m?.source==='demo'&&nets[m.demoStop])||FootRoutes.resolve(h,loc.system,c.title);
    // Keep the selected map through a lift transition without inventing an indoor fix.
    const shelter=!detected&&net?.station&&(!loc.system||loc.system===net.station.system)&&
      h.every(z=>/^(?:(?:Nyx|Stanton|Pyro)(?:SolarSystem| System)?|尼克斯|派罗|斯坦顿|基格(?:小行星带)?|Keeger (?:Belt )?Cluster|(?:Main )?(?:Hall|Concourse|Lobby)|(?:Hangar )?Elevators?|Hangars?(?:[ _-]*\d+)?|ASOP(?: Lobby| Terminal)?|机库(?:大厅)?|主?大厅|电梯)$/i.test(z));
    const now=detected||(shelter?net:null);
    const live=now?h.slice().reverse().map(z=>locate(now,z)).find(x=>x!=null):undefined;
    const switched=place!==source;
    if(switched&&place){manualCity=false;nodeBefore=null;source=place}
    // Resolve origin, destination and contract first. Do not build and
    // measure the same SVG three times on the first on-foot telemetry frame.
    if(!manualCity&&(!lastPlace||now!==net&&now||!now&&switched&&place))set(now||null,live??null,live!=null?'定位':'',false);
    if(!manualCity&&now&&now===net&&live!=null&&live!==nodeBefore){next(live,'定位',false,false);nodeBefore=live}
    if(!forceGoal&&net&&c.objective){
     const goal=locate(net,c.objective);if(goal!=null&&goal!==origin)target=goal;
    }
    lastPlace=signature;draw();
    if(!contract.panel.hidden)showContract();
    if(!find.panel.hidden)choices();
   }
   if(!contract.panel.hidden)window.SLContractCard?.update(contract,m);
   const quest=q('.walk-quest');
   const progress=c.total>0&&Number.isFinite(c.completed)?'  '+c.completed+'/'+c.total:'';
   txt(quest.querySelector('small'),c.title?'任务 / CONTRACT'+progress:'所在地点 / REPORTED');
   txt(quest.querySelector('b'),c.title||Utility.placeName(loc.system,loc.place,loc.zh)||(window.StarDisplay?.en?'Location pending':'位置待更新'));
   txt(quest.querySelector('span'),c.objective||'点此查看路线 / ROUTE DETAILS  ↗︎');
   const sky=(loc.time?(loc.timeBasis==='reference'?'参考时间 ':'当地时间 ')+loc.time+'  '+(FlightPages.phases[loc.phase]||''):'');
   if(sky!==lastHint){lastHint=sky;q('.walk-sky').replaceChildren(...sky.split(/(:)/).map(a=>a===':'?el('span','time-sep',a):a))}
   for(const box of meter.children){
    const key=box.dataset.vital,n=v[key];box.hidden=!Number.isFinite(n);if(box.hidden)continue;
    const small=['bodyTemp','envTemp'].includes(key);
    txt(box.querySelector('b'),(small?n.toFixed(1):String(Math.round(n)))+metrics[key][2]);
    box.classList.toggle('critical',metrics[key][2]==='%'&&n<25);
    const bar=box.querySelector('i');bar.hidden=metrics[key][2]!=='%';if(!bar.hidden)bar.style.setProperty('--fill',Math.max(0,Math.min(n,100))+'%');
   }
   const stats=host.querySelectorAll('.walk-net b');
   const val=(v,d=0)=>Number.isFinite(v)?v.toFixed(d):'—';
   txt(stats[0],val(m.telemetry?.serverFps,1));txt(stats[1],val(m.telemetry?.ping)+' ms');
   theme();wallet.update(m,false);listActions(m);
   return true;
  }
  function voice(id,value){
   if(host.hidden||!fresh)return 'unavailable';
   if(busy||!find.panel.hidden||!actions.panel.hidden)return 'blocked';
   if(!contract.panel.hidden){
    if(id!=='view.back')return id==='contract.open'?'unchanged':'blocked';
    contract.close();return 'opened'
   }
   if(id==='contract.open'){
    if(!fresh.contract?.title&&!fresh.contract?.objective)return 'unavailable';
    showContract();return 'opened'
   }
   if(id==='engineering.open'||id==='view.back'&&!q('.sl-walk-monitor').hidden)return monitor.voice(id);
   if(id==='walk.place'){
    if(typeof value!=='string'||!Object.hasOwn(nets,value))return 'unavailable';
    if(nets[value]===net)return 'unchanged';
    if(aboard||forceGoal||stack.length||how==='手选'||host.hasAttribute('data-map-full'))return 'blocked';
    manualCity=true;set(nets[value]);return 'opened'
   }
   if(!net)return 'unavailable';
   if(id==='walk.open')return 'unchanged';
   if(id==='view.back'){
    if(focus==null)return 'unchanged';
    focus=null;draw();return 'opened'
   }
   // L00 is surface. Here, unlike the lower-to-upper ship diagrams,
   // descending the central lift increases its labelled level number.
   if(!id.startsWith('deck.')||net.id!=='levski'||!net.levels?.length)return 'unavailable';
   let target;
   if(id==='deck.name')target=levskiDecks.findIndex(names=>names.some(s=>s.toLowerCase()===value));
   else if(id==='deck.level')target=value;
   else if(focus==null)return 'unavailable';
   else target=focus+(['deck.next','deck.down'].includes(id)?1:-1);
   if(target<0||target>=net.levels.length)return 'unavailable';
   if(focus===target)return 'unchanged';
   focus=target;draw();return 'opened'
  }
  return {update,voice,get visible(){return !host.hidden},get instrumentShip(){
   if(host.hidden||outside||!recentShip)return null;
   return decks()?.fromSeat||!q('.sl-walk-monitor').hidden?recentShip:null
  }};
 }
 return {mount,waitingForVehicle,driverSeat,previewVehicle,forDisplay};
})();
