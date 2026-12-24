// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const GroundNav=(()=>{
 const {nets,lines,match,route,locate}=FootRoutes;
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
  const next=(id,why,keep=false)=>{
   if(focus!=null&&net?.levels&&!net.levels[focus]?.includes(id))focus=null;
   origin=id;how=why;aboard=false;
   if(!keep){stack=[]}
   draw();
  };
  const set=(city,orig=null,why='')=>{
   focus=null;net=city;origin=orig;target=net?.station&&orig===net.goal?0:net?.goal??null;aboard=false;stack=[];how=why;forceGoal=false;draw()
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
  function walkLens(){
   const box=q('.foot-plan'),svg=box.querySelector('svg'),lens=window.SLMapLens;
   box.__slDispose?.();box.dataset.lens=svg&&lens?'yes':'no';
   if(!svg||!lens||!net){host.removeAttribute('data-map-full');return}
   svg.setAttribute('data-interactive','');
   const id=net.id+'-'+(focus??'all');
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
   lens.svgMap(box,opts,{onChange:o=>{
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
   txt(q('.route-city b'),net?(onlyEn?net.en:net.zh)+'  ⌄':(fresh?.location?.map?.zh||fresh?.location?.map?.place||(onlyEn?'Select a place':'选择城市'))+'  ⌄');
   txt(q('.walk-mode'),net?net.station?(window.StarDisplay?.en?'WAYFINDING':'导视 / SIGNS'):net.levels?'楼层 / LEVEL':net.kind==='mission'?'任务示意 / MISSION':net.kind==='cz'?'争夺区 / CZ':aboard?'乘车中 / ABOARD':'路线图 / TRANSIT':'地点 / LOCATION');
   const pureEN=onlyEn;
   txt(q('.route-from'),pureEN?(here?here.en:'From')+' ⌄':here?how+' · '+here.zh+' ⌄':'选择起点 / FROM ⌄');
   txt(q('.route-to'),pureEN?(to?'To '+to.en:'Find')+' ⌕':to?'去 '+to.zh+'  ⌕':'目的地 / FIND　⌕');
   q('.foot-plan').innerHTML=net?diagram(net,origin,target,list,aboard,focus):'';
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
   const place=loc?.zh&&!en?loc.zh:loc?.place||loc?.region||loc?.body||loc?.system||'';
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
  q('.walk-quest').onclick=()=>{
   contract.panel.hidden=false;contract.body.replaceChildren();
   const c=fresh?.contract||{},pos=fresh?.location?.map;
   const section=(label,v)=>{if(v)contract.body.append(el('small','',label),el('p','',v))};
   section('所在地点 / REPORTED LOCATION',[pos?.zh,pos?.place].filter(Boolean).join(' / '));
   section('跟踪任务 / CONTRACT',c.title);section('委托方 / ISSUER',c.giver);section('当前目标 / OBJECTIVE',c.objective);
   if(c.total>0&&Number.isFinite(c.completed))section('已完成 / PROGRESS',c.completed+' / '+c.total);
   if(net?.station){
    section(window.StarDisplay?.en?'WAYFINDING':'站内导视 / SIGNS',window.StarDisplay?.en?'Service connections only. Use in-station directions.':'按标识找服务区，左右和距离以站内实景为准。');
    const refs=['stuex',({ps:'ps',gt:'gates',wk:'wkl',gh:'grim'})[net.station.tag]||'rrs'];
    for(const key of refs){
     const src=window.FieldIndex?.links?.[key];if(!src)continue;
     const a=el('a','st-cite',src[window.StarDisplay?.en?2:0]+' ↗');
     a.href=src[1];a.target='_blank';a.rel='noopener noreferrer';
     if(window.monitor?.openMapSource)a.onclick=e=>{e.preventDefault();window.monitor.openMapSource(key)};
     contract.body.append(a)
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
   if(stale&&m)outsideSince=null;
   else if(!m||m.context?.game!=='IN_GAME'||m.context?.motion==='EVA'||m.source==='demo'&&m.demoStop)forgetSeat();
   else if(m.flags?.hasVehicle&&m.ship){
    if(decks()?.fromSeat)decks().close();
    recentShip=m.ship;confirmedWalk=false;outsideSince=null;outside=false;
   }
   const terminal=CrewStation.terminal(m?.context);
   const walk=!!(!stale&&m&&(!m.flags?.hasVehicle||(m.flags.onFoot&&terminal))&&m.context?.game==='IN_GAME'&&m.context?.motion!=='EVA'&&(m.flags?.onFoot||m.context?.motion==='SEATED'&&!m.context?.turret&&(!recentShip||confirmedWalk||terminal)));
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
    if(!manualCity&&(!lastPlace||now!==net&&now||!now&&switched&&place))set(now||null,live??null,live!=null?'定位':'');
    if(!manualCity&&now&&now===net&&live!=null&&live!==nodeBefore){next(live,'定位');nodeBefore=live}
    if(!forceGoal&&net&&c.objective){
     const goal=locate(net,c.objective);if(goal!=null&&goal!==origin)target=goal;
    }
    lastPlace=signature;draw();
    if(!contract.panel.hidden)q('.walk-quest').click();
    if(!find.panel.hidden)choices();
   }
   const quest=q('.walk-quest');
   const progress=c.total>0&&Number.isFinite(c.completed)?'  '+c.completed+'/'+c.total:'';
   txt(quest.querySelector('small'),c.title?'任务 / CONTRACT'+progress:'所在地点 / REPORTED');
   txt(quest.querySelector('b'),c.title||[loc.zh,loc.place].filter(Boolean).join(' / ')||'位置待更新');
   txt(quest.querySelector('span'),c.objective||'点此查看路线 / ROUTE DETAILS  ↗');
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
  return {update,get instrumentShip(){
   if(host.hidden||outside||!recentShip)return null;
   return decks()?.fromSeat||!q('.sl-walk-monitor').hidden?recentShip:null
  }};
 }
 return {mount};
})();
