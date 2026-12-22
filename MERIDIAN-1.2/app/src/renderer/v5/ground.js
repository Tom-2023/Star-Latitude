// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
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
 function diagram(net,from,to,path,aboard,focus){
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
  host.innerHTML='<div class="walk-frame"><header class="walk-title"><button class="route-city"><span>步行导航 / ON FOOT</span><b></b></button><div class="walk-net"><span>服务器 FPS</span><b></b></div><div class="walk-net"><span>延迟 PING</span><b></b></div><button class="sl-crew-show">舰内 <small>DECK</small></button><button class="day-mode"></button><button class="gesture-show">表情动作 <small>EMOTES</small></button></header><div class="walk-main"><section class="walk-chart"><header><span class="walk-mode"></span><button class="route-from"></button><button class="route-to">目的地 / FIND　⌕</button></header><div class="foot-plan"></div><div class="walk-legend"><span>◉ 起点 / FROM</span><span>◇ 目的地 / TO</span><span class="walk-sky"></span></div></section><aside class="walk-side"><div class="walk-next"><small></small><b></b><span></span><p></p></div><div class="walk-go"><button class="back-step">上一步</button><button class="go-step"></button></div><button class="walk-quest"><small></small><b></b><span></span></button></aside></div><div class="walk-vitals"></div></div>';
  document.body.append(host);
  const q=s=>host.querySelector(s);
  q('.sl-crew-show').onclick=()=>window.ShipAtlas?.open(null,{map:fresh?.location?.map});
  // The seat feed sometimes drops the ship before the player stands up.
  // Keep that gap off the ground map. Once standing, explicitly offer both guides.
  let recentShip=null,confirmedWalk=false;
  const selectMap=el('div','foot-select');
  selectMap.hidden=true;
  selectMap.innerHTML='<header><small>STAR LATITUDE　 /　 MAPS</small><strong></strong></header><div><button type="button" data-map="ship"><span></span><b></b><small></small></button><button type="button" data-map="ground"><span></span><b></b><small></small></button></div>';
  host.append(selectMap);
  const frame=q('.walk-frame'),deckBtn=selectMap.querySelector('[data-map=ship]'),footBtn=selectMap.querySelector('[data-map=ground]');
  function mapChoice(show){
   selectMap.hidden=!show;frame.hidden=show;
   if(!show)return;
   const en=!!window.StarDisplay?.en;
   const tr=(a,b)=>en?b:a;
   const at=fresh?.location?.map;
   const room=recentShip||{};
   txt(selectMap.querySelector('strong'),tr('选择导览','Choose a map'));
   txt(deckBtn.firstChild,'01   /   DECKS');
   txt(deckBtn.querySelector('b'),tr('舰内导览','Ship decks'));
   txt(deckBtn.lastChild,(en?room.nameEn:room.nameZh)||room.nameEn||room.name||tr('按船型查看','Browse ships'));
   txt(footBtn.firstChild,'02   /   TRANSIT');
   txt(footBtn.querySelector('b'),tr('步行地图','On foot'));
   txt(footBtn.lastChild,(en?at?.place:at?.zh)||at?.place||tr('选择站点','Browse locations'));
  }
  deckBtn.onclick=()=>window.ShipAtlas?.open(recentShip,{map:fresh?.location?.map});
  footBtn.onclick=()=>{confirmedWalk=true;mapChoice(false);draw()};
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
   focus=null;net=city;origin=orig;target=net?.goal??null;aboard=false;stack=[];how=why;forceGoal=false;draw()
  };
  let kind='';
  function choices(){
   results.replaceChildren();
   const filter=input.value.trim();
   if(kind==='city'){
    for(const n of Object.values(nets)){
     if(filter&&!match({aliases:[n.zh,n.en]},filter))continue;
     const b=el('button','',name(n));b.dataset.city=n.id;b.onclick=()=>{manualCity=true;set(n);find.close()};results.append(b)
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
  const click=e=>{
   const level=e.target.closest('[data-level]')?.dataset.level;
   if(level!=null){focus=level==='all'?null:+level;draw();return}
   const id=e.target.closest('[data-stop]')?.dataset.stop;if(id==null)return;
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
   txt(q('.route-city b'),net?name(net)+'  ⌄':(fresh?.location?.map?.zh||fresh?.location?.map?.place||'选择城市')+'  ⌄');
   txt(q('.walk-mode'),net?net.levels?'楼层 / LEVEL':net.kind==='mission'?'任务示意 / MISSION':net.kind==='cz'?'争夺区 / CZ':aboard?'乘车中 / ABOARD':'路线图 / TRANSIT':'地点 / LOCATION');
   txt(q('.route-from'),here?how+' · '+here.zh+' ⌄':'选择起点 / FROM ⌄');
   txt(q('.route-to'),to?'去 '+to.zh+'  ⌕':'目的地 / FIND　⌕');
   q('.foot-plan').innerHTML=net?diagram(net,origin,target,list,aboard,focus):'';
   if(!net){
    const b=el('button','pick-city','选择已收录的路线图 / SELECT MAP');b.onclick=()=>search('city');q('.foot-plan').append(b);
   }
   const guide=step?.guide,en=!!window.StarDisplay?.en;
   const direction=guide?guide[en?1:0]:ride(step)?(en?'To '+stop.en:'往'+stop.zh):'';
   const badge=direction?(en?line[1]+'   /   '+direction:line[0]+'　·　'+direction):'';
   txt(q('.walk-next small'),!net?'区域待确认 / LOCATION':!here?'起点待选 / START':step?aboard?'下一站 / NEXT STOP':badge||line[0]+' / '+line[1]:origin===target?'已到达 / ARRIVED':'未收录路线 / NO ROUTE');
   const stopAt=net?.id==='orison'&&step?.a===3&&step.b===2?net.nodes[1]:stop;
   txt(q('.walk-next b'),stopAt?stopAt.zh:!here?'选择所在站点':here.zh);
   txt(q('.walk-next span'),stopAt?stopAt.en.toUpperCase():here?.en?.toUpperCase()||'SELECT ORIGIN');
   txt(q('.walk-next p'),!net?'当前地点没有收录路线，可手动切换地图。':!here?'点地图上的站点设为起点。':step?aboard?(en?'Check the next stop before getting off.':'请核对车内的下一站，站名一致再下车。'):guide?guide[en?3:2]:step.hint:origin===target?'可点地图上的下一处目的地。':'单向通道无法反向规划。');
   txt(q('.go-step'),!here?'选起点 / SET':!step?'换目的地 / FIND':aboard?'已下车 / EXIT':ride(step)?'已上车 / BOARD':'下一步 / NEXT');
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
   txt(actions.foot,m.control?.locked?'在电脑托盘允许本次手机触控后可用。':permitted.length?'点按一次，执行一个动作 / TAP ONCE':'座位或角色状态不支持此动作');
  };
  q('.gesture-show').onclick=()=>{actions.panel.hidden=false};
  q('.walk-quest').onclick=()=>{
   contract.panel.hidden=false;contract.body.replaceChildren();
   const c=fresh?.contract||{},pos=fresh?.location?.map;
   const section=(label,v)=>{if(v)contract.body.append(el('small','',label),el('p','',v))};
   section('所在地点 / REPORTED LOCATION',[pos?.zh,pos?.place].filter(Boolean).join(' / '));
   section('跟踪任务 / CONTRACT',c.title);section('委托方 / ISSUER',c.giver);section('当前目标 / OBJECTIVE',c.objective);
   if(c.total>0&&Number.isFinite(c.completed))section('已完成 / PROGRESS',c.completed+' / '+c.total);
   if(net&&origin!=null){
    const steps=route(net,origin,target);
    section('路线 / ROUTE · '+name(net.nodes[origin]),steps.map((a,i)=>String(i+1)+'　'+lines[a.line][0]+' → '+name(net.nodes[a.b])+'\n'+(a.guide?a.guide[window.StarDisplay?.en?3:2]:a.hint)).join('\n'));
   }
  };
  function update(m,stale){
   if(stale||!m||m.context?.game!=='IN_GAME'||m.context?.motion==='EVA'){recentShip=null;confirmedWalk=false;mapChoice(false)}
   else if(m.flags?.hasVehicle&&m.ship){recentShip=m.ship;confirmedWalk=false;mapChoice(false)}
   const walk=!!(!stale&&m&&!m.flags?.hasVehicle&&m.context?.game==='IN_GAME'&&(m.flags?.onFoot||m.context?.motion==='SEATED'&&!m.context?.turret&&(!recentShip||confirmedWalk)));
   if(!walk){
    if(!selectMap.hidden)mapChoice(false);
    if(!host.hidden){
     host.hidden=true;actions.close();find.close();contract.close();wallet.update(null,true);lastPlace='';fresh=null;manualCity=false;net=null;origin=null;target=null;
    }
    return false;
   }
   host.hidden=false;fresh=m;
   if(recentShip&&!confirmedWalk&&window.ShipAtlas){
    mapChoice(true);theme();return true
   }
   if(!selectMap.hidden)mapChoice(false);
   const loc=m.location?.map||{},c=m.contract||{},v=m.vitals||{};
   const h=[loc.city,...(m.location?.hierarchy||[]),loc.site,loc.place,loc.zh].filter(Boolean);
   const place=h.join(' / '),signature=place+'|'+c.title+'|'+c.objective;
   if(signature!==lastPlace){
    const siege=nets.siege.test.test(place)||nets.siege.test.test(c.title)&&/orison|showroom|奥里森|solanki|hartmoore/i.test(place);
    const now=siege?nets.siege:Object.values(nets).find(n=>n.test.test(place));
    const live=now?h.slice().reverse().map(z=>locate(now,z)).find(x=>x!=null):undefined;
    const switched=place!==source;
    if(switched){manualCity=false;nodeBefore=null;source=place}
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
  return {update};
 }
 return {mount};
})();
