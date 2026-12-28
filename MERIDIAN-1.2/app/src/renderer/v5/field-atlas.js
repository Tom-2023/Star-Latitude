// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// STAR LATITUDE. Offline reference viewer. No player position is inferred.
(function(){
 const {areas,links,zones,names}=window.FieldIndex;
 const plans={...(window.FieldPlans||{}),...(window.FieldTours?.plans||{})};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const text={
  'Access Control':'门禁控制','Administration':'管理区','Analytics':'分析室','Animal Testing':'动物实验室','Antechamber':'前室','Bar':'酒吧','Cargo Deck':'货运甲板','Central':'中央区','Central Atrium':'中庭','Central Square':'中央广场','Chief Scientist Office':'首席科学家室','Clinic Floor 04':'诊所 04 层','Commercial Deck':'商业层','Control Center':'控制中心','Data Processing':'数据处理室','Drug Lab':'制毒室','Elevator':'电梯','Engineering Wing':'工程翼','Equipment':'装备间','Express Lift':'快速电梯','Food Court':'餐饮区','Fuel Reactor':'燃料反应堆','Galleria':'商业长廊','Hangar Transit':'机库中转','Internal Transit':'站内中转','Lab':'实验室','Lobby':'大厅','Lobby Elevator':'大厅电梯','Airlock':'气闸','Maintenance & Engineering':'维护与工程','Material Processing':'材料处理','Med Station':'医疗站','Medical Clinic':'诊所','Medical Lab':'医疗实验室','Noodle Shop':'面馆','Observation Deck':'观景层','Operations':'操作区','Power Core':'动力核心','Private Hangar 04':'私人机库 04','Refinery Deck':'精炼层','Research Wing':'研究翼','Security':'安保','Security Checkpoint':'安检','Staging':'集结区','Storage & Disposal':'仓储处理','Supervisor Deck':'主管层','THE CRYPT':'密室','THE LAST RESORT':'最后避难所','THE WASTELAND':'荒原','Test Chamber':'测试室','Thermal Condenser':'热冷凝器','Thermal Venting':'散热区','Habitation':'居住舱','Vault':'金库','Ventilation Filtration':'通风过滤','Viewing Gallery':'观景廊','Worker Habitation':'工人宿舍','Xenotechnology Lab':'异星科技实验室','Engineering':'工程区','Excavation':'采掘区','Main Bridge':'主桥','Research':'研究区','Site-B':'B 区','Storage':'仓储区',
  'Ladder':'爬梯','Access from outside':'外部入口','Station Access':'进站口','Door · blue card':'蓝卡门','Door · red card':'红卡门','Fuse (location)':'保险丝','Fuse door':'保险丝门','Grating door with relay':'继电器门','Door with control panel':'开关门','Keycard printer · blue card':'蓝卡机','Keycard printer · red card':'红卡机','Maintenance hatch':'检修口','Maintenance transit · Service Entrance':'检修中转','Relay':'继电器','Service Entrance · side entrance':'检修侧门','Service Entrance':'检修入口','Terminal':'终端','Timer door':'计时门','Airlock · access/exit':'出入气闸','Freight elevator · exfil only':'撤离货梯','Checkpoint':'检查站','Exit A':'出口 A',
  'Access':'入口','Exfil':'撤离','Ghost Arena Gate':'竞技场门','Contested Access':'争夺区入口','Sub-Level':'地下层','Floor':'楼层',
  'lift':'电梯','hall':'走廊','gate':'舱门','hab':'居住间','med':'医务室','lobby':'大厅','vent':'通风道','area':'大区','annex':'侧室','shop':'商铺','room':'房间','door':'门','ladder':'爬梯','pass':'通道'
 };
 Object.assign(text,window.FieldTours?.labels||{});
 const guides=window.FieldGuides?.plans||{};
 let useGuide=false;
 const zh=s=>{
  if(plan?.guide&&Object.hasOwn(window.FieldGuides.labels,s))return window.FieldGuides.labels[s];
  if(text[s])return text[s];
  const key=s.match(/^(Keycard printer|Vault door) · (Crypt|Last Resort|Wasteland) Keycard$/);
  if(key)return ({Crypt:'密室','Last Resort':'避难所',Wasteland:'荒原'})[key[2]]+(key[1]==='Vault door'?'门':'卡机');
  const n=s.match(/^(.*) ([A-Z]|\d+)( · express lift)?$/);return n&&text[n[1]]?text[n[1]]+' '+n[2]+(n[3]?' 快梯':''):s
 };
 const objective={tram:['穿梭与轨道','Transit','#84dcff','⇌'],core:['核心','Core','#f9b680','◎'],med:['医疗','Medical','#ff978b','✚'],power:['设备','Hardware','#e7d18f','ϟ'],print:['制卡机','Printer','#ffcb75','▤'],in:['入口','Access','#7fe9db','▸'],exit:['撤离','Exfil','#95efb3','↗︎'],lift:['电梯','Lift','#cab4ff','↕'],ladder:['爬梯','Ladder','#cab4ff','≡'],fuse:['保险丝','Fuse','#e7ce9c','ϟ'],door:['门禁','Door','#ff9785','‖'],air:['气闸','Airlock','#8bd8ff','◫'],terminal:['终端','Terminal','#ffcf89','▰'],relay:['继电器','Relay','#ffc98f','◇'],hatch:['检修口','Hatch','#9ddcea','⊡'],room:['房间','Room','#b6d6e5','·']};
 const floor=i=>plan?.guide||plan?.tour?plan.sections[i].code:'E'+String(i+1).padStart(2,'0');
 // A path is the ordered list of supported room adjacencies. Door state,
 // travel time, distances and the user's current room are deliberately absent.
 function route(d,a,b){
  if(d?.tour||a==null||b==null||!d?.rooms[a]||!d.rooms[b])return null;
  const adj=d.rooms.map(()=>[]);
  for(const e of d.edges){const [x,y]=e;if(x!==y&&adj[x]&&adj[y]){adj[x].push([y,e]);if(e[2]!=='oneway')adj[y].push([x,e])}}
  const q=[a],prev=new Map([[a,null]]);
  for(let i=0;i<q.length;i++){
   const x=q[i];if(x===b)break;
   for(const [y,e] of adj[x])if(!prev.has(y)){q.push(y);prev.set(y,[x,e])}
  }
  if(!prev.has(b))return [];
  const path=[{id:b}];
  while(path[0].id!==a){const [id,edge]=prev.get(path[0].id);path.unshift({id,edge})}
  return path;
 }
 const dataFor=s=>areas.find(a=>a.id===s)||areas[0];
 const groups=[['onyx',/onyx|玛瑙|(?:^|[^a-z])asd/i],['siege',/siege|solanki|hartmoore|围攻|奥里森之围|索兰奇|哈特莫尔/i],['olp',/hathor|lamina|vivere|ruptura|attritus|OLP|PAF|轨道激光/i],['super',/supvisr|supervisor|主管站|AsteroidClusterBase_Pyro_Dungeon_P3_L[45]/i],['exec',/exhang|executive hangar|执行机库/i],['check',/checkmate|死局|将死|P2_L4/i],['orbit',/orbituary|讣闻|轨道墓|P3_LEO/i],['ruin',/ruin station|ghost arena|废墟|P6_LEO/i],['tsg',/tactical strike|战术打击|战术小队/i],['qv',/breaker|碎石者|碎岩者|破碎站/i],['qvx',/extraction station|qv|提取站/i],['nyx1',/nyx ?(?:i|1)\b|尼克斯一/i]];
 const match=s=>window.FieldIndex.siteBrief?.(s)||groups.find(([,r])=>r.test(s))?.[0]||'';
 let fieldPlate=null,missionFilm=null,atlasContract=null;
 const filmId=()=>{
  const id=({siege:'orison',onyx:'onyx',nyx1:'nyx',olp:'hathor'})[area?.id]
  return id&&window.SLMissionFilm?.has(id)?id:''
 }
 function filmButton(){
  const id=filmId()
  if(!id){if(area?.id==='tsg')window.StrikeBrief?.prepare?.({en});return ''}
  window.SLMissionFilm?.prepare?.(id,{en,contract:atlasContract})
  const main=btn('film',t('▶ 简报','▶ Brief'),'class="sf-film"')
  if(id!=='onyx'||!window.SLOnyx)return main
  const title=t('选择简报路线','Choose briefing route')
  const opts=window.SLOnyx.routes().map(r=>'<option value="'+r.id+'">'+esc(t(r.zh,r.en))+'</option>').join('')
  return '<div class="sf-film-group">'+main+'<label class="sf-film-select" title="'+title+'"><select data-pick="filmroute" aria-label="'+title+'"><option value="" disabled selected>'+title+'</option>'+opts+'</select></label></div>'
 }
 function showFilm(route){
  const id=filmId()
  if(!id||missionFilm?.root.isConnected)return
  const btn=node('[data-tool="film"]'),screen=node('.sf-viewport')
  missionFilm=window.SLMissionFilm.mount(document.body,{id,en,route,contract:atlasContract,dock:screen,back:()=>{
   missionFilm=null;if(btn?.isConnected)btn.focus({preventScroll:true})
  }})
 }
 const sceneIds={onyx:'Onyx Facility S2B1',siege:'Siege of Orison',olp:'Lamina OLP',check:'Checkmate',orbit:'Orbituary',ruin:'Ruin Station',super:'PYAM-SUPVISR-3-4',exec:'PYAM-EXHANG-0-1',qv:'QV Breaker Station',qvx:'QV Extraction Station',tsg:'Tactical Strike Group'};
 function plateName(){
  if(area.id==='tsg'&&window.StrikeBrief)return StrikeBrief.canShow?.()===false?null:'tsg';
  const name=sceneIds[area.id]||(/^far-/.test(area.id)?'PYAM-FARSTAT-'+area.id.slice(4):null);
  return name&&typeof PortScenes!=='undefined'&&PortScenes.site(name)?name:null
 }
 function closePlate(){
  missionFilm?.close(true);missionFilm=null;
  fieldPlate?.close(true);fieldPlate=null;
  const screen=node('.sf-viewport');if(screen)screen.classList.remove('sf-show-landmark')
 }
 function showPlate(){
  if(fieldPlate?.root&&!fieldPlate.root.isConnected)fieldPlate=null;
  if(fieldPlate||!plateName())return;
  const screen=node('.sf-viewport');
  if(area.id==='tsg'&&window.StrikeBrief){
   fieldPlate=StrikeBrief.mount(document.body,{dock:screen,en,back:()=>{closePlate();node('.sf-plate')?.focus({preventScroll:true})}});return;
  }
  fieldPlate=PortScenes.mount(screen,plateName(),document.body.dataset.maker||'rsi',closePlate);
  if(!fieldPlate)return;
  screen.classList.add('sf-show-landmark');
  const back=screen.querySelector('.sl-port-return');
  back.textContent=t('↶  任务地图','↶  Mission map');back.focus({preventScroll:true})
 }
 let classicGuide=false
 let mounted,previous,resize,area,sys,root,en=false,mode,level,focus,a,b,plan,path,selected,view={turn:0,labels:{},zoom:1,offset:[0,0]},selectKind='',query='',standalone=false;
 const t=(cn,us)=>en?us:cn;
 const node=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const place=(id)=>plan.pins.find(x=>x[0]===id&&['in','print','exit','lift'].includes(x[1]))||plan.pins.find(x=>x[0]===id);
 const loc=id=>id==null?'':(place(id)?.[2]||plan.rooms[id][1]);
 const rn=id=>codeFor(id)+' · '+(en?loc(id):zh(loc(id)))+' #'+(id+1);
 const blank=()=>{a=b=focus=null;mode='from';path=null;selectKind=query='';selected=null;resetView()};
 const btn=(name,title,extra='')=>'<button type="button" data-tool="'+name+'" '+extra+'>'+title+'</button>';
 function resetView(){window.SLMapLens.reset(view)}
 function open(id,opts={}){
  if(!mounted){
   root=document.createElement('dialog');root.className='sl-field';document.body.append(root);
   root.addEventListener('click',handle);
   root.addEventListener('cancel',e=>{if(fieldPlate){closePlate();e.preventDefault();return}if(standalone)e.preventDefault()});
   root.addEventListener('close',()=>{closePlate();resize?.disconnect();previous?.focus?.({preventScroll:true})});
   root.addEventListener('change',e=>{
    const key=e.target.dataset.pick;if(key==='zone'){sys=+e.target.value;choose(areas.find(z=>z.sys===sys).id)}
    if(key==='filmroute'){const route=e.target.value;e.target.selectedIndex=0;return showFilm(route)}
    if(key==='area')choose(e.target.value);
    if(key==='floor')go(...e.target.value.split(':').map(Number));
    if(key==='sort'){selectKind=e.target.value;catalog();paint()}
   });
   root.addEventListener('input',e=>{if(e.target.matches('[data-find]')){query=e.target.value;catalog()}});
   resize=new ResizeObserver(()=>{if(root.open&&plan)paint()});mounted=true;
  }
  atlasContract=opts.contract||null;
  useGuide=!!opts.guide;
  en=opts.en??!!window.StarDisplay?.en;standalone=!!opts.standalone;
  if(!root.open){root.removeAttribute('data-map-full');previous=document.activeElement;root.showModal()}
  root.setAttribute('aria-label',t('任务地图','Operation maps'));
  choose(id||'onyx');if(opts.brief&&area.id==='tsg')showPlate();else if(opts.brief&&filmId())showFilm(opts.route);
 }
 // A single ASD level can contain wings more than a kilometre apart.
 // Fit each disconnected cluster separately so empty space cannot hide rooms.
 let region=0,regionMaps=[],membership=[];
 function partition(){
  regionMaps=[];membership=[];
  for(const [z] of plan.levels){
   const groups=[];
   function split(ids){
    let cut=0,gap=85,by=null;
    for(const dim of [2,3]){
     const sorted=[...ids].sort((a,b)=>plan.rooms[a][dim]-plan.rooms[b][dim]);
     for(let i=1;i<sorted.length;i++){
      const g=plan.rooms[sorted[i]][dim]-plan.rooms[sorted[i-1]][dim];
      if(g>gap){gap=g;cut=i;by=sorted}
     }
    }
    if(by&&area.id==='onyx'){split(by.slice(0,cut));split(by.slice(cut))}else groups.push(ids)
   }
   split(plan.rooms.map((r,id)=>r[0]===z?id:null).filter(n=>n!=null));
   groups.sort((a,b)=>b.length-a.length);
   groups.forEach((arr,i)=>arr.forEach(id=>membership[id]=i));regionMaps[z]=groups;
  }
 }
 const part=(z,i)=>floor(z)+(regionMaps[z]?.length>1?i<0?' · '+t('合览','All'):' · '+(i+1):'');
 const codeFor=id=>part(plan.rooms[id][0],membership[id]);
 function choose(id){
  area=dataFor(id);sys=area.sys;plan=useGuide&&guides[area.id]||plans[area.id];blank();
  if(plan){
   partition();region=0;const counts=plan.levels.map(([i])=>[i,plan.rooms.filter(x=>x[0]===i).length]);
   level=counts.sort((a,b)=>b[1]-a[1])[0][0];
   const print=plan.pins.find(x=>x[1]==='print');
   if(print&&sys===1)level=plan.rooms[print[0]][0];
   if(plan.tour||plan.guide)level=0;
   if(regionMaps[level].length>1)region=-1;
  }
  if(standalone)history.replaceState(null,'','#'+area.id);
  layout()
 }
 function go(i,r=0){if(!plan?.levels.some(x=>x[0]===i))return;level=i;region=r;if(plan.tour)focus=selected=null;resetView();refresh()}
 function layout(){
  closePlate();
  resize.disconnect();root.dataset.guide=plan?.guide?'yes':'no';root.dataset.plan=plan?'yes':'no';root.dataset.tour=plan?.tour?'yes':'no';if(!plan)root.removeAttribute('data-map-full');
  root.innerHTML=`<div class="sf-app"><header><div class="sf-flag"><i>✦</i><div><b>${t('任务地图','Operation maps')}</b><small>STAR LATITUDE</small></div></div>
  <select aria-label="${t('星系','System')}" data-pick="zone">${names.map((n,i)=>'<option value="'+i+'" '+(i===sys?'selected':'')+'>'+t(zones[i]+' · '+n,n)+'</option>').join('')}</select>
  <select aria-label="${t('任务地图','Mission')}" data-pick="area">${areas.filter(x=>x.sys===sys).map(n=>'<option value="'+n.id+'" '+(n.id===area.id?'selected':'')+'>'+esc(t(n.zh+' · '+n.en,n.en))+'</option>').join('')}</select>
  ${standalone?btn('lang',t('EN','中文')):btn('close','×','aria-label="'+t('关闭','Close')+'"')}</header>
  <div class="sf-grid"><section class="sf-viewport">
  <nav class="sf-nav">${plan?'<select aria-label="'+(plan.tour?t('任务阶段','Phase'):t('剖面层','Floor'))+'" data-pick="floor"></select><div class="sf-floors"></div>':''}
  ${guides[area.id]&&!plans[area.id].guide?btn('swap',plan.guide?t('看楼层','Rooms'):t('看路线','Route'),'class="sf-swap"'):''}
  ${plateName()?btn('landmark',area.id==='tsg'?t('行动简报','Briefing'):t('地标','Site'),'class="sf-plate"'):''}${filmButton()}${plan?.sections?.[level]?.diagram?btn('scheme',classicGuide?t('分区','District'):t('原图','Original'),'class="sf-scheme"'):'<span class="sf-ver">'+(plan?.guide?t('分区示意','GUIDE'):plan&&!plan.tour?'OMC　/　':'')+(plan?.guide?'':esc(area.ver))+'</span>'}</nav>
  <div class="sf-stage">${plan?'<svg class="sf-map" aria-label="'+(plan.tour?t('任务流程图','Objective sequence'):t('房间与通道示意','Room connections'))+'"></svg><div class="sf-zoom">'+btn('left','↶','aria-label="Rotate left"')+btn('north','↑','aria-label="Original orientation"')+btn('right','↷','aria-label="Rotate right"')+btn('min','−','aria-label="Zoom out"')+btn('fit','⌖','aria-label="Fit"')+btn('plus','+','aria-label="Zoom in"')+btn('expand','⛶','data-expand')+'</div>':''}</div>
  <div class="sf-status" aria-live="polite"></div></section>
  <aside>${plan?`<div class="sf-picks">${plan.tour?btn('prev','‹','aria-label="'+t('上一张','Previous sheet')+'"')+'<b data-chapter></b>'+btn('next','›','aria-label="'+t('下一张','Next sheet')+'"'):btn('from','')+btn('to','')+btn('reset',t('清除','Reset'))}</div>
  <div class="sf-filters"><input data-find aria-label="${t('搜索本图','Search this map')}" placeholder="${plan.tour?t('搜地标或环节','Landmark or step…'):t('搜房间、卡机或层号','Room, printer, level…')}"><select aria-label="${t('分类','Filter')}" data-pick="sort"><option value="">${t('全部','All')}</option>${Object.keys(objective).filter(k=>plan.pins.some(p=>p[1]===k)).map(k=>'<option value="'+k+'">'+objective[k][en?1:0]+'</option>').join('')}</select></div><div class="sf-pins"></div>`:''}
  <section class="sf-info"><b>${t('地图来源','Map sources')}</b><span>${esc(en?area.desc:area.caption)}</span><div class="sf-sources">${area.keys.map(k=>'<a href="'+esc(links[k][1])+'" target="_blank" rel="noreferrer noopener" data-source="'+k+'">'+esc(en&&links[k][2]||links[k][0])+' ↗︎</a>').join('')}</div></section></aside></div>
  <footer><strong>${plan?.guide?t('地标分区','Landmarks'):plan?.tour?t('任务流程图','Objective sequence'):plan?t('房间连接示意','Room connections'):t('资料索引','Reference index')}</strong><span>${plan?.guide?t('连线表示途经地标，箭头标出单向段。按场内标牌核对方向，图中距离无比例。','Schematic links. Arrows show one-way segments. Follow signs in game.'):plan?.tour?t('箭头表示任务先后与分支，非实测距离。请按本局标记确认。','Arrows show tasks and branches, not physical distances. Check mission markers.'):plan?t('手选起终点 · 门禁与方向须现场确认 · 未经 5.0 实飞复核','Set endpoints manually · Verify locks and direction in game · Not confirmed on 5.0'):t('无已核实的室内平面图 · 点击来源查证','No verified floor plan · See sources')}</span></footer></div>`;
  if(plan){
   const map=node('.sf-map');bindMap(map);window.SLMapLens.expand(root,root.hasAttribute('data-map-full'));resize.observe(node('.sf-stage'));refresh();
  }else{
   if(area.brief){
    node('.sf-stage').innerHTML='<section class="sf-reference sf-facts"><small>'+esc(t(zones[sys]+'　/　'+area.en,names[sys]+'　/　Station record'))+'</small><h2>'+esc(t(area.zh,area.en))+'</h2><dl>'+area.brief.map(([k,l,v,w])=>'<dt>'+esc(t(k,l))+'</dt><dd>'+esc(t(v,w))+'</dd>').join('')+'</dl></section>';
    if(area.id==='far-3-5')node('.sf-facts').insertAdjacentHTML('beforeend',btn('super',t('查看主管站分层图 ↗︎','Open SUPVISR floors ↗︎'),'class="sf-lookup"'));
    node('.sf-status').textContent=t('仅站点资料 · 未核实室内布局','Station record only · Floor plan unavailable');
    return
   }
   const item=area.marks.split('|');
   node('.sf-stage').innerHTML='<section class="sf-reference"><small>'+names[sys].toUpperCase()+'　/　'+esc(area.ver)+'</small><h2>'+esc(t(area.zh,area.en))+'</h2><p>'+esc(t(area.en,area.desc))+'</p><ul>'+item.map(s=>'<li>'+esc(zh(s)!==s&&!en?zh(s)+' · '+s:s)+'</li>').join('')+'</ul></section>';
   node('.sf-status').textContent=t('区域索引 · 各项目按游戏任务提示核对','Area index · Check contract objectives in game');
  }
 }
 function catalog(){
  const ids=plan.pins.map((n,i)=>i).filter(i=>{
   const [j,k,label]=plan.pins[i];
   return (!selectKind||k===selectKind)&&(label+zh(label)+objective[k].join('')+' '+codeFor(j)+' #'+(j+1)).toLowerCase().includes(query.trim().toLowerCase())
  });
  const pri=k=>['print','in','exit','terminal','lift','door','room','fuse','ladder'].indexOf(k);
  ids.sort((i,j)=>{
   const p=plan.pins[i],q=plan.pins[j],h=plan.rooms[p[0]][0],g=plan.rooms[q[0]][0];
   if(plan.tour)return Number(g===level)-Number(h===level)||i-j;
   return Number(g===level&&membership[q[0]]===region)-Number(h===level&&membership[p[0]]===region)||Number(g===level)-Number(h===level)||h-g||(pri(p[1])<0?15:pri(p[1]))-(pri(q[1])<0?15:pri(q[1]))
  });
  const pins=node('.sf-pins');
  pins.innerHTML=ids.map(i=>{
   const [j,k,label]=plan.pins[i],tag=objective[k],h=plan.rooms[j][0];
   return '<button type="button" data-pin="'+i+'" data-selected="'+(i===selected)+'" data-here="'+(h===level)+'"><i>'+tag[3]+'</i><span><b>'+esc(en?label:zh(label))+'</b><small>'+esc(en?tag[1]+' · #'+(j+1):label+' · #'+(j+1))+'</small></span><em>'+codeFor(j)+'</em></button>'
  }).join('')||'<p>'+t('没有匹配的标记','No matching markers')+'</p>';
  // CSP blocks inline style attributes on the paired display. Keep the
  // existing objective palette, set one DOM property per rendered marker.
  ids.forEach((i,n)=>{pins.children[n].firstElementChild.style.color=objective[plan.pins[i][1]][2]});
  pins.scrollTop=0;
 }
 function mark(id,pin=null){
  if(!plan.rooms[id])return;
  selected=pin;focus=id;
  if(plan.tour){
   if(plan.rooms[id][0]!==level||pin!=null)resetView();
   selected=id;level=plan.rooms[id][0];region=0;refresh()
   node('.sf-pins [data-pin="'+id+'"]')?.scrollIntoView({block:'nearest'});return
  }
  if(mode==='from'){a=id;mode='to'}else b=id;
  path=route(plan,a,b);
  if(plan.rooms[id][0]!==level||pin!=null){resetView();level=plan.rooms[id][0];region=membership[id]}
  refresh();
  if(pin!=null&&node('.sf-pins [data-pin="'+pin+'"]'))node('.sf-pins [data-pin="'+pin+'"]').scrollIntoView({block:'nearest'});
 }
 function refresh(){
  const pick=node('[data-pick=floor]');
  const seq=path?.map(p=>[plan.rooms[p.id][0],membership[p.id]].join(':')).filter((v,i,s)=>s[i-1]!==v)||[];
  const levels=plan.levels.flatMap(([h,z])=>[...(regionMaps[h].length>1?[[h,z,-1,h+':-1']]:[]),...regionMaps[h].map((_,r)=>[h,z,r,h+':'+r])]);
  pick.innerHTML=levels.map(([h,z,r,code])=>'<option value="'+code+'" '+(level===h&&region===r?'selected':'')+'>'+part(h,r)+'　'+(plan.guide?esc(t(plan.sections[h].zh,plan.sections[h].en)):plan.tour?esc(t(plan.sections[h].name,plan.sections[h].en)):z+' m')+'</option>').join('');
  node('.sf-floors').innerHTML=levels.map(([h,z,r,code])=>'<button data-layer="'+code+'" aria-pressed="'+(h===level&&region===r)+'" class="'+(seq.includes(code)?'visited':'')+'">'+part(h,r)+'</button>').join('');
  const active=node('.sf-floors [aria-pressed=true]');if(active)node('.sf-floors').scrollLeft=active.offsetLeft-node('.sf-floors').offsetLeft-34;
  if(plan.tour){
   const sheet=plan.sections[level],count=plan.sections.length
   const title=t(sheet.name,sheet.en)
   node('[data-chapter]').textContent=title
   node('[data-tool=prev]').disabled=!level
   node('[data-tool=next]').disabled=level+1===count
   node('.sf-status').innerHTML='<b>'+esc(sheet.code)+' / '+esc(title)+'</b><span>'+esc(t(sheet.brief,sheet.info))+'</span>'
   catalog();paint();return
  }
  for(const [m,x,l]of[['from',a,t('起点','From')],['to',b,t('终点','To')]]){
   const n=node('[data-tool='+m+']');n.setAttribute('aria-pressed',String(mode===m));
   n.innerHTML='<small>'+l+'</small><b>'+esc(x==null?t('点选','Select'):rn(x))+'</b>';n.title=n.textContent;
  }
  const msg=node('.sf-status');msg.dataset.unlinked=path&&!path.length?'yes':'no';
  msg.innerHTML=path?(path.length===0?t('连接资料不全，无法连通。请查看原图核对。','Incomplete connections. Check the source map.'):path.length===1?t('两个标记在同一房间','Both points are in one room'):seq.map(h=>'<button data-layer="'+h+'">'+part(...h.split(':').map(Number))+'</button>').join(' › ')+' <b>'+path.length+t(' 个房间',' rooms')+'</b>'):(a==null?t('先点地图或列表选择起点','Select a room or marker to start'):t('再点一个房间作为终点','Pick a second room as the destination'));
  if(plan.guide){
   const section=plan.sections[level]
   if(!path||path.length<2){
    const tip=path?.length===0?t('没有已核实的可通路线，留意单向通道。','No verified route in this direction. Check one-way links.'):path?t('当前已在同一地标','Same landmark'):a==null?t('选起点','Pick start'):t('选终点','Pick end')
    msg.innerHTML='<span><b>'+esc(tip)+'</b> · '+esc(t(section.brief,section.info))+'</span>'
   }else{
    msg.innerHTML=path.map(({id})=>'<button data-step="'+id+'" aria-pressed="'+(focus===id)+'"><b>'+codeFor(id)+'</b> '+esc(t(zh(loc(id)),loc(id)))+'</button>').join(' › ')
    const active=msg.querySelector('[aria-pressed=true]')
    msg.scrollLeft=active&&focus!==b?active.offsetLeft-(msg.clientWidth-active.offsetWidth)/2:0
   }
  }
  if(!path&&regionMaps[level].length>1)msg.textContent+=region<0?t('　·　分区并排显示，分区间距已压缩','　·　Separated areas, gaps compressed'):t('　·　同层分区 ','　·　Level sector ')+(region+1)+' / '+regionMaps[level].length;
  catalog();paint();
 }
 // Route sheets describe mission dependencies. Their symbols are schematic.
 // World coordinates are projected once. Icons, line weights and text stay in screen pixels.
 function drawTour(z,project,p,list,current){
  const sheet=plan.sections[z],ids=list.map(x=>x.id)
  const at=(x,y)=>project(sheet.base,x,-y)
  const xy=(x,y)=>at(x,y).join(',')
  const accents=['#7bd6fa','#92ecdf','#c9baff'],ink=accents[sys]
  const c=at(50,29),unit=Math.hypot(...at(60,29).map((n,i)=>n-c[i]))/10
  const field=(pts,opacity,fill='none',dash='')=>p.push('<path d="M'+pts.map(pt=>xy(...pt)).join(' L')+(fill==='none'?'':' Z')+'" fill="'+fill+'" stroke="'+ink+'" opacity="'+opacity+'" stroke-width="1" stroke-dasharray="'+dash+'" vector-effect="non-scaling-stroke"/>')
  const ring=(x,y,r,op,dash='')=>{const [cx,cy]=at(x,y);p.push('<circle cx="'+cx+'" cy="'+cy+'" r="'+Math.max(1,r*unit)+'" fill="none" stroke="'+ink+'" opacity="'+op+'" stroke-dasharray="'+dash+'"/>')}
  const back={
   ship:[[30,0],[66,0],[78,7],[78,20],[65,25],[30,25],[26,20],[26,6]],
   twin:[[3,2],[33,2],[46,10],[54,10],[67,2],[97,2],[97,27],[77,33],[64,52],[55,56],[45,56],[36,52],[23,33],[3,27]],
   city:[[0,27],[20,27],[32,3],[63,3],[77,29],[100,29],[100,48],[69,48],[55,21],[41,21],[31,48],[0,48]],
   airlock:[[4,14],[26,14],[36,4],[64,4],[96,20],[96,46],[89,53],[30,53],[4,33]],
   platform:[[3,26],[18,26],[30,3],[55,3],[70,21],[93,21],[99,28],[99,41],[83,51],[14,51],[3,42]],
   dock:[[4,18],[22,18],[30,10],[63,10],[73,3],[97,3],[97,54],[72,54],[64,45],[28,45],[21,36],[4,36]],
   court:[[4,34],[34,34],[44,3],[66,3],[66,11],[97,11],[97,26],[65,26],[55,52],[4,52]]
  }[sheet.theme]
  p.push('<g pointer-events="none">')
  if(back){
   field(back,.14,ink)
   field(back.map(([x,y])=>[50+(x-50)*.915,29+(y-29)*.91]),.38,'none','3 4')
   for(let i=0;i<back.length;i+=2)ring(...back[i],.85,.56)
  }
  if(['ring','dish','core','orbit'].includes(sheet.theme)){
   const x=sheet.theme==='core'?69:sheet.theme==='dish'?60:50,y=29
   ring(x,y,26,.32);ring(x,y,22,.44,'1 5');ring(x,y,18,.32)
   ring(x,y,8,.34);ring(x,y,6,.65,'5 3')
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=[Math.cos(a),Math.sin(a)]
    field([17,21].map(n=>[x+n*b[0],y+n*b[1]]),.4)
   }
   if(sheet.theme==='core')for(let k=-1;k<2;k++)field([[6,29+19*k],[19,29+19*k],[36,29+5*k],[56,29+5*k]],.3,'none','7 4')
  }
  for (const [i,j] of plan.edges){
   if(!ids.includes(i))continue
   const a=plan.rooms[i],b=plan.rooms[j],from=at(a[2],-a[3]),to=at(b[2],-b[3])
   const dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)
   const strong=current===i||current===j
   const colour=strong?'#ffdb93':ink
   p.push('<g transform="translate('+from.join(' ')+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')"><path d="M0 0H'+len+'" stroke="#0a1b29" opacity=".76" stroke-width="7"/><path d="M0 0H'+len+'" stroke="'+colour+'" opacity="'+(strong?1:.74)+'" stroke-width="'+(strong?2.4:1.4)+'" '+(strong?'class="sf-travel"':'')+'/>')
   if(len>36)p.push('<path d="M-3 -4L2 0L-3 4" transform="translate('+len*.53+' 0)" fill="none" stroke="'+colour+'" stroke-width="2"/>')
   p.push('</g>')
  }
  p.push('</g>')
 }
 // Topological guides use the available panel in both axes. A physical
 // room map and the original reference view always keep equal scale.
 function drawDistrict({diagram,plan,level,project,center,inView,path,a,b,p,w,h}) {
  const {chart,main}=diagram
  const nominal=Math.min(1.6,Math.max(.68,Math.min(w/820,h/510)*Math.sqrt(view.zoom)))
  const active=new Set((path||[]).map(n=>n.edge).filter(Boolean))
  const named=(i,j)=>main.some(([u,v])=>u===i&&v===j||u===j&&v===i)
  const gates=new Map()
  // Slot a route between its markers. No geometry in this drawing is an
  // additional path. The same directed graph controls labels and routing.
  const lines=[],heads=[]
  for(const edge of plan.edges){
   const [i,j,k]=edge
   if(!inView(i)&&!inView(j))continue
   if(!inView(i)||!inView(j)){
    const here=inView(i)?i:j,other=here===i?j:i
    if(k!=='oneway'||here===i){
     if(!gates.has(here))gates.set(here,[])
     gates.get(here).push(other)
    }
    continue
   }
   const [x,y]=center(i),[u,v]=center(j)
   const selected=active.has(edge),trunk=named(i,j),single=k==='oneway'
   const weight=(trunk?13:8)*nominal,base=selected?'#77f7d9':trunk?'#599cb3':'#476e80'
   const d='M'+x+' '+y+'L'+u+' '+v
   const tx=(x+u)/2,ty=(y+v)/2,turn=Math.atan2(v-y,u-x)*180/Math.PI
   p.push('<g data-link="'+i+':'+j+'" pointer-events="none" fill="none"><path d="'+d+'" stroke="'+base+'" stroke-opacity=".83" stroke-width="'+weight+'"/><path d="'+d+'" stroke="#0a2333" stroke-width="'+Math.max(1,weight-2.4)+'"/></g>')
   const travel=selected?' class="sf-travel" stroke="#86ffe4" stroke-width="2.8"':' stroke="'+base+'" stroke-dasharray="'+(trunk?'9 3':'4 4')+'" stroke-width="1.4" opacity=".78"'
   lines.push('<path d="'+d+'" fill="none" pointer-events="none"'+travel+'/>')
   if(single||selected){
    const rev=selected&&path.findIndex(n=>n.id===i)>path.findIndex(n=>n.id===j)
    const arrow=rev?turn+180:turn
    heads.push('<path d="M-5 -4L-1 0L-5 4 M1 -4L5 0L1 4" fill="none" stroke="'+(selected?'#ddffef':'#ffcd85')+'" stroke-width="2" transform="translate('+tx+' '+ty+') rotate('+arrow+')" pointer-events="none"/>')
   }
  }
  for(const key of Object.keys(chart)){
   const id=Number(key),{kind,key:name}=chart[id]
   if(!inView(id))continue
   const r=plan.rooms[id],[x,y]=center(id)
   const [x0,y0]=project(id,r[4],r[5]),[x1,y1]=project(id,r[6],r[7])
   const u=Math.abs(x1-x0)/2,v=Math.abs(y1-y0)/2,corner=Math.min(10*nominal,u*.25,v*.33)
   const major=path?.some(n=>n.id===id)||id===a||id===b
   const hue=id===a?'#8bfbeb':id===b?'#ffce82':major?'#82ebce':kind==='lift'?'#8f9ebf':kind==='terminal'||kind==='print'?'#8ca8aa':'#689bb2'
   const clipped=(u,v,k)=>'M'+(-u+k)+' '+(-v)+'H'+(u-k)+'l'+k+' '+k+'V'+(v-k)+'l-'+k+' '+k+'H'+(-u+k)+'l-'+k+' -'+k+'V'+(-v+k)+'Z'
   const border=clipped(u,v,corner)
   const big=u>39&&v>27, hangar=['hang','hangar'].includes(name), shaft=kind==='lift'||kind==='hatch'||kind==='ladder',arena=['hub','con','core','rings'].includes(name)
   let detail=''
   if(arena||hangar){
    if(hangar){
      const wide=view.turn%180
      const inner=wide?v:u,long=wide?u:v
      detail+='<g transform="rotate('+(wide?90:0)+')"><path d="'+clipped(inner*.75,long*.81,corner*.8)+'" stroke-dasharray="2 4"/><path d="M'+(-inner*.54)+' '+(-long*.7)+'v'+(long*1.4)+'M'+(inner*.54)+' '+(-long*.7)+'v'+(long*1.4)+'" stroke-width="3" stroke-dasharray="6 8"/></g>'
    }else{
     const radius=Math.min(u,v)*.86
     detail+='<circle r="'+radius+'" stroke-opacity=".82"/><circle r="'+(radius*.82)+'" stroke-dasharray="2 4"/>'
    }
   }else if(shaft){
    detail+='<path d="'+clipped(u*.82,v*.8,corner*.8)+'" stroke-dasharray="6 3"/>'
   }else if(big){
    const by=v-5,bx=u-5
    detail+='<path d="M'+(-bx+corner)+' -'+by+'h'+Math.min(u*.58,32)+'M'+(bx-corner)+' '+by+'h-'+Math.min(u*.58,32)+'" stroke-width="2"/>'
   }
   p.push('<g transform="translate('+x+' '+y+')"><path data-room="'+id+'" d="'+border+'" fill="#102a3e" stroke="'+hue+'" stroke-width="'+(major?2:1.1)+'"><title>'+esc(rn(id))+'</title></path><g stroke="'+hue+'" fill="none" pointer-events="none" opacity=".63"><path d="'+border+'" stroke="none" fill="'+hue+'" fill-opacity="'+(major?.33:.1)+'"/>'+detail+'</g></g>')
  }
  p.push(...lines,...heads)
  for(const [id,exits] of gates){
   const [x,y]=center(id),other=exits[0]
   p.push('<circle cx="'+x+'" cy="'+y+'" r="14.5" fill="none" stroke="#a2b5f4" stroke-dasharray="2 3" stroke-width="1.8" pointer-events="none"/>')
   if(exits.length!==1)continue
   const r=plan.rooms[id],[lo,top]=project(id,r[4],r[5]),[hi,btm]=project(id,r[6],r[7])
   const u=Math.abs(hi-lo)/2,v=Math.abs(btm-top)/2
   if(u<55||v<41)continue
   const dest=plan.sections[plan.rooms[other][0]],tag=esc(dest.code)+' ↗︎'
   p.push('<g data-layer="'+plan.rooms[other][0]+':0" transform="translate('+(x+u-45)+' '+(y+v-22)+')" class="sf-district-step"><rect width="39" height="17" rx="3" fill="#203c58"/><text x="19" y="12" font-size="11" fill="#bfd3f4" text-anchor="middle">'+tag+'</text><title>'+esc(t(dest.zh,dest.en))+'</title></g>')
  }
 }
 function paint(){
  const map=node('.sf-map');if(!map||!root.open)return;
  const w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;
  view.offset=view.offset.map((p,i)=>{const limit=(i?h:w)*(.37+view.zoom/2);return Math.min(limit,Math.max(-limit,p))});
  const overview=region<0&&regionMaps[level].length>1;
  const inView=id=>plan.rooms[id]?.[0]===level&&(overview||membership[id]===Math.max(0,region));
  const rs=plan.rooms.map((r,id)=>({r,id})).filter(n=>inView(n.id));
  const markerPins=plan.pins.map(([id,k,name,x,y],i)=>({id,k,name,x,y,i})).filter(p=>inView(p.id));
  const p=[],tiles=new Map(),count=overview?regionMaps[level].length:1;
  const cols=count===1?1:w/h>1.44&&count<=3?count:w/h<.9&&count<=3?1:Math.ceil(Math.sqrt(count));
  const rows=Math.ceil(count/cols),cw=w/cols,ch=h/rows;
  const rot=({0:([u,v])=>[u,-v],90:([u,v])=>[v,u],180:([u,v])=>[-u,v],270:([u,v])=>[-v,-u]})[view.turn];
  const screen=(u,v)=>[Math.round((u-w/2)*view.zoom+w/2+view.offset[0]),Math.round((v-h/2)*view.zoom+h/2+view.offset[1])];
  for(let f=0;f<count;f++){
   const sector=overview?f:Math.max(0,region);
   const group=regionMaps[level][sector];
   const points=group.flatMap(id=>{
    const r=plan.rooms[id];return [[r[4],r[5]],[r[6],r[7]]]
   }).concat(markerPins.filter(n=>membership[n.id]===sector).map(n=>[n.x,n.y])).map(rot);
   if(plan.tour)points.push(rot([0,0]),rot([100,-58]));
   if(!points.length)continue;
   const xs=points.map(q=>q[0]),ys=points.map(q=>q[1]),l=Math.min(...xs),r=Math.max(...xs),top=Math.min(...ys),btm=Math.max(...ys);
   const safeH=plan.tour||plan.guide?Math.max(28,ch-42):ch;
   const k=Math.min(cw*(plan.tour?.96:.91)/Math.max(1,r-l),safeH*(plan.tour?.94:.84)/Math.max(1,btm-top)),cx=(f%cols+.5)*cw,cy=(Math.floor(f/cols)+.5)*safeH;
   tiles.set(sector,[cx,cy,(l+r)/2,(top+btm)/2,k]);
   if(overview){
    const [left,up]=screen(cx-cw/2,cy-ch/2);
    p.push('<rect x="'+(left+4)+'" y="'+(up+5)+'" width="'+(cw*view.zoom-8)+'" height="'+(ch*view.zoom-10)+'" rx="5" fill="none" stroke="#548195" stroke-opacity=".55" stroke-dasharray="5 5" pointer-events="none"/><g data-layer="'+level+':'+sector+'" cursor="pointer"><rect x="'+(left+12)+'" y="'+(up+13)+'" width="91" height="23" fill="#193746"/><text x="'+(left+20)+'" y="'+(up+29)+'" fill="#96ded9" font-size="13">'+floor(level)+' / '+t('分区','Area')+' '+(sector+1)+' ↗︎</text></g>');
   }
  }
  const diagram=!classicGuide&&plan.guide&&plan.sections[level].diagram
  const project=(id,u,v)=>{
    if(diagram&&diagram.chart[id]){
     const [x,y,width,height]=diagram.chart[id].box,r=plan.rooms[id]
     const [dx,dy]=rot([x-50+(u-r[2])*width/(r[6]-r[4]),50-y+(v-r[3])*height/(r[7]-r[5])])
     const roomH=Math.max(30,h-42)
     return screen(w/2+dx*(w-12)/100,roomH/2+dy*(roomH-8)/100)
    }
    const [x,y]=rot([u,v]),[cx,cy,mx,my,k]=tiles.get(membership[id]);return screen(cx+(x-mx)*k,cy+(y-my)*k)
  };
  const center=id=>project(id,plan.rooms[id][2],plan.rooms[id][3]),way=inView,which=new Set(path?.map(n=>n.id)||[]);
  for(const m of markerPins)[m.sx,m.sy]=project(m.id,m.x,m.y);
  node('[data-tool=north]').textContent=['↑','→','↓','←'][view.turn/90]+' '+view.turn+'°';
  node('[data-tool=fit]').textContent=Math.round(view.zoom*100)+'%';
  const tone=['#8bfbeb','#ffce82'];
  if(plan.tour)drawTour(level,project,p,rs,focus);
  else if(diagram)drawDistrict({diagram,plan,level,project,center,inView,path,a,b,p,w,h})
  else {
   if(plan.guide){
    const weight=Math.min(12,Math.max(4,Math.round(h/38)))
    for(const [i,j] of plan.edges)if(way(i)&&way(j)){
     const q='M'+center(i).join(' ')+'L'+center(j).join(' ')
     p.push('<path d="'+q+'" stroke="#32637a" stroke-width="'+weight+'" fill="none" stroke-linecap="round" opacity=".67" pointer-events="none"/><path d="'+q+'" stroke="#112e3f" stroke-width="'+(weight-2)+'" fill="none" pointer-events="none"/>')
    }
   }
   for(const {r,id} of rs.sort((a,b)=>(b.r[6]-b.r[4])*(b.r[7]-b.r[5])-(a.r[6]-a.r[4])*(a.r[7]-a.r[5]))){
   const [xa,ya]=project(id,r[4],r[5]),[xb,yb]=project(id,r[6],r[7]),l=Math.min(xa,xb),t=Math.min(ya,yb),u=Math.max(3,Math.abs(xb-xa)),v=Math.max(3,Math.abs(yb-ya)),c=id===a?tone[0]:id===b?tone[1]:which.has(id)?'#79f2e7':r[1]==='lift'?'#c3adfd':r[1]==='vent'?'#4b6d89':['hall','gate'].includes(r[1])?'#71aec3':'#79abc3';
   if(l>w||l+u<0||t>h||t+v<0)continue;
   const corner=Math.min(6,.17*Math.min(u,v)),op=which.has(id)||id===a||id===b?.37:r[1]==='area'?.055:r[1]==='vent'?.07:.19;
   p.push('<path data-room="'+id+'" d="M'+l+' '+(t+corner)+'l'+corner+' -'+corner+'H'+(l+u)+'V'+(t+v-corner)+'l-'+corner+' '+corner+'H'+l+'Z" stroke="'+c+'" stroke-opacity="'+(op>.2?.94:.68)+'" fill="'+c+'" fill-opacity="'+op+'" stroke-width="'+(op>.2?1.8:.85)+'"><title>'+esc(rn(id))+'</title></path>');
  }
  const connect=([i,j,kind,cx,cy],active=false)=>{
   if(!way(i)&&!way(j))return;
   const color=active?'#83fbe6':'#aad0df';
   if(!way(i)||!way(j)||membership[i]!==membership[j]){
    if(plan.guide&&!active){
     if(way(i)&&way(j)||kind==='oneway'&&!way(i))return
     const [x,y]=center(way(i)?i:j)
     p.push('<circle cx="'+x+'" cy="'+y+'" r="14" fill="none" stroke="#b9c9fe" stroke-width="1.5" stroke-dasharray="2 3" pointer-events="none"/>')
     return
    }
    if(!active)return;
    const [px,py]=center(way(i)?i:j);
    p.push('<circle cx="'+px+'" cy="'+py+'" r="11" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/>');
    return;
   }
   const [sx,sy]=center(i),[tx,ty]=center(j);
   if(!active&&(kind==='lift'||kind==='ladder'))return;
   const [ex,ey]=Number.isFinite(cx)&&Number.isFinite(cy)?project(i,cx,cy):[];
   const elbow=ex!=null?' L'+ex+' '+ey:'';
   const d='M'+sx+' '+sy+elbow+' L'+tx+' '+ty;
   p.push('<path d="'+d+'" fill="none" stroke="'+color+'" opacity="'+(active?1:.3)+'" stroke-width="'+(active?2.8:.85)+'" stroke-linejoin="round" class="'+(active?'sf-travel':'')+'" pointer-events="none"/>');
   if(plan.guide&&(kind==='oneway'||active)){
    const angle=Math.atan2(ty-sy,tx-sx)*180/Math.PI
    const forward=!active||path.findIndex(q=>q.id===i)<path.findIndex(q=>q.id===j)
    p.push('<path d="M-6 -4L1 0L-6 4" transform="translate('+((sx+tx)/2)+' '+((sy+ty)/2)+') rotate('+(angle+(forward?0:180))+')" fill="none" stroke="'+(active?'#f5fffc':'#ffca87')+'" stroke-width="2.5" pointer-events="none"/>')
   }
   if(kind==='door'&&elbow)p.push('<circle cx="'+ex+'" cy="'+ey+'" r="1.7" fill="'+color+'" pointer-events="none"/>');
  };
  plan.edges.forEach(e=>connect(e));path?.forEach(n=>{if(n.edge)connect(n.edge,true)});
  }
  const bounds=map.getBoundingClientRect(),tools=node('.sf-zoom').getBoundingClientRect();
  const tx=tools.left-bounds.left,ty=tools.top-bounds.top;
  let tags=[],allocated=[],spots=[];
  // On compact views keep the full legend in the searchable list.
  const briefTags={
   '01 · East entry':'01 East','02 · North entry':'02 North','Entry junction':'Junction',
   'West · 2 fuse doors':'W · Fuse ×2','West · blue cards':'Blue printer','Central fuse door':'C · Fuse','South · 2 blue doors':'S · Blue ×2','South lift ↑':'S lift ↑',
   'Central crossing':'Crossing','Inside red door':'Red gate','Branch point':'Fork','North fuse gate':'N · Fuse','West fuse gate':'W · Fuse',
   'Engineering access':'A Entry','Ring walkways':'Rings','Reactor storage':'Storage','Control room':'Controls','Fuel reactor':'Reactor',
   'Main building':'Entry','Storage & disposal':'Disposal','Lab controls':'Controls','Left ladder':'Ladder','Right lift':'Lift',
   'Ghost Arena':'Arena','North timer gate':'Timer','Last Resort printer':'L. Resort','Wasteland printer':'Wasteland','Crypt printer':'Crypt',
   'Freight elevator':'Lift','High · board 06':'06 ↑','Vault junction':'Fork','Second room':'Room 2','Vault entry':'Entry'
  }
  const caption=n=>!en?zh(n.name):plan.guide&&w<455?briefTags[n.name]||n.name:n.name;
  const ordered=plan.tour||plan.guide?[...markerPins].sort((a,b)=>caption(b).length-caption(a).length):markerPins.sort((p,q)=>Number(q.i===selected)-Number(p.i===selected)||Object.keys(objective).indexOf(p.k)-Object.keys(objective).indexOf(q.k));
  // Keep task names off the path arrows. Lay out the longest captions first
  // and reserve every marker, including those drawn later in the same pass.
  const arrows=plan.tour?plan.edges.flatMap(([a,b])=>{
   const m=ordered.find(n=>n.id===a),n=ordered.find(n=>n.id===b)
   return m&&n?[[m.sx*.47+n.sx*.53,m.sy*.47+n.sy*.53]]:[]
  }):[]
  function labelSpot(px,py,width,height){
   let best=Infinity,spot=null
   const maxX=w-width-4,maxY=h-height-4
   const test=(x,y)=>{
    const left=Math.min(maxX,Math.max(x,4)),top=Math.min(maxY,Math.max(y,4)),right=left+width,bottom=top+height
    const u=Math.min(right,Math.max(left,px)),v=Math.min(bottom,Math.max(top,py))
    const score=Math.hypot(u-px,v-py)+.16*Math.abs((right+left)/2-px)
    if(score>=best||bottom>ty-3&&right>tx-3)return
    if(markerPins.some(m=>m.sx>=left-13&&m.sx<=right+13&&m.sy>=top-13&&m.sy<=bottom+13))return
    if(allocated.some(([x,y,X,Y])=>left<X+3&&right>x-3&&top<Y+3&&bottom>y-3))return
    const distancePenalty=plan.guide ? Math.max(0,Math.hypot(left+width/2-px,top+height/2-py)-38)*2 : 0
    const weight=score+distancePenalty+(arrows.some(([x,y])=>x>=left-4&&x<=right+4&&y>=top-4&&y<=bottom+4)?26:0)
    if(weight<best){spot=[left,top];best=weight}
   }
   const ydir=py<(h-38)/2?-1:1
   for(const d of [17,39,61,83,105]){
    for(const dir of [ydir,-ydir])for(const shift of [0,.28,-.28,.55,-.55,.9,-.9]){
     test(px-width*(.5+shift),py+(dir<0?-d-height:d))
    }
    for(const dir of [1,-1])for(const shift of [0,-1.16,1.16,-2.3,2.3])test(px+(dir<0?-d-width:d),py+height*(shift-.5))
    if(best<d+12)break
   }
   if(!spot||plan.guide&&best>36)for(let y=4;y<=maxY;y+=4)for(let x=4;x<=maxX;x+=4)test(x,y)
   if(spot)allocated.push([...spot,spot[0]+width,spot[1]+height])
   return spot
  }
  // Lay out all captions together. Give constrained edge markers first choice,
  // so a long label cannot force a neighbour's leader across the entire panel.
  const fontPx=Math.max(11,Math.min(w/55,h/28,16)),labelH=fontPx*1.68
  const labelWidth=s=>Math.min(w*.61,Array.from(s).reduce((n,v)=>n+(/[^\x00-\xff]/.test(v)?1:.57)*fontPx,14))
  const pinName=m=>(m.id===a?'A · ':m.id===b?'B · ':'')+caption(m)
  function arrangeGuide(){
   if(!plan.guide||Object.keys(view.labels).length)return null
   const markers=ordered.filter(m=>m.sx>=0&&m.sy>=0&&m.sx<=w&&m.sy<=h)
   const collide=(q,r)=>q[0]<r[2]+3&&q[2]>r[0]-3&&q[1]<r[3]+3&&q[3]>r[1]-3
   const candidates=markers.map(item=>{
    const {sx:x,sy:y}=item,wide=labelWidth(pinName(item))
    const options=[]
    const add=(u,v)=>{
     u=Math.min(Math.max(u,4),w-wide-4)
     v=Math.min(Math.max(v,4),h-labelH-4)
     const r=u+wide,b=v+labelH,cx=u+wide/2,cy=v+labelH/2
     if(r>tx-3&&b>ty-3)return
     if(markers.some(m=>m.sx>=u-13&&m.sx<=r+13&&m.sy>=v-13&&m.sy<=b+13))return
     if(options.some(q=>Math.abs(q[0]-u)<2&&Math.abs(q[1]-v)<2))return
     const gap=Math.hypot(cx-x,cy-y)
     const penalty=markers.some(m=>m!==item&&Math.hypot(cx-m.sx,cy-m.sy)<gap-1)?80:0
     options.push([u,v,r,b,gap+.3*Math.abs(cx-x)+penalty])
    }
    for(const side of [-1,1]){
     for(const offset of [0,.12,-.12,.23,-.23,.38,-.38,.52,-.52]){
      add(x-wide*(.5+offset),y+(side<0?-labelH-17:17))
      add(x-wide*(.5+offset),y+(side<0?-labelH-14:14))
     }
     for(const dy of [0,-.58,.58,-1,1,-1.6,1.6])add(x+(side<0?-wide-15:15),y+labelH*(dy-.5))
    }
    return {item,options:options.sort((l,r)=>l[4]-r[4])}
   })
   const result=new Map()
   let budget=300
   function place(rest){
    if(!rest.length)return true
    if(--budget<0)return false
    rest.sort((a,b)=>a.options.length-b.options.length)
    const [{item,options},...remaining]=rest
    for(const box of options){
     if(!budget||budget<0)break
     const next=remaining.map(({item,options})=>({item,options:options.filter(b=>!collide(b,box))}))
     if(next.some(n=>n.options.length===0))continue
     if(place(next)){result.set(item.id,box);return true}
    }
    return false
   }
   for(const limit of [54,Infinity]){
    budget=180
    if(place(candidates.map(({item,options})=>({item,options:options.filter(b=>b[4]<limit)}))))return result
   }
   return null
  }
  const placed=arrangeGuide()
  function pin(px,py,label,k,color,attr,force,markerId){
   if(px<0||py<0||px>w||py>h)return;
   const sz=fontPx,width=labelWidth(label),height=labelH;
   const offKey=area.id+'-'+attr.replace(/[^a-z0-9]/gi,''),manual=view.labels[offKey];
   const nearby=spots.some(([u,v])=>Math.hypot(u-px,v-py)<12);
   if(nearby&&!force&&!manual)return;
   spots.push([px,py]);
   let anchor=placed?.get(markerId);
   if(manual){
    const left=px+manual[0],top=py+manual[1];
    anchor=[left,top,left>px?1:-1];allocated.push([left,top,left+width,top+height])
   }
   if(!anchor&&(plan.tour||plan.guide))anchor=labelSpot(px,py,width,height)
   const admit=!plan.tour&&!plan.guide&&(force||selectKind||view.zoom>=2||((!['fuse','relay','ladder','door','air','hatch'].includes(k)||view.zoom>1.4)&&allocated.length<Math.max(5,Math.floor(w*h/33600))));
   const side0=px>w*.5?-1:1;
   attempt:if(admit&&!anchor)for(const gap of [14,34,62,88])for(const side of [side0,-side0])for(const oy of [0,-1.2,1.2,-2.3,2.3]){
    const left=px+(side>0?gap:-gap-width),top=py-height*.5+oy*height;
    if(!force&&view.zoom<1.5&&markerPins.some(m=>m.sx>=left-5&&m.sx<=left+width+5&&m.sy>=top-5&&m.sy<=top+height+5))continue;
    if(left<4||left+width>w-4||top<4||top+height>h-4||top+height>ty-3&&left+width>tx-3)continue;
    if(allocated.some(([u,v,U,V])=>left<U+5&&left+width>u-5&&top<V+4&&top+height>v-4))continue;
    anchor=[left,top,side];allocated.push([left,top,left+width,top+height]);break attempt
   }
   let extra='';
   if(anchor){
    const [u,v]=anchor,leadX=Math.max(u,Math.min(px,u+width)),leadY=Math.max(v,Math.min(py,v+height));
    extra='<path d="M'+px+' '+py+'L'+leadX+' '+leadY+'" stroke="'+color+'" opacity=".68" pointer-events="none"/><g data-offset="'+offKey+'" data-ux="'+(u-px)+'" data-uy="'+(v-py)+'" cursor="move"><rect x="'+u+'" y="'+v+'" width="'+width+'" height="'+height+'" rx="2" fill="#081924" fill-opacity=".96" stroke="'+color+'" stroke-opacity=".48"/><text x="'+(u+width/2)+'" y="'+(v+height*.53)+'" font-size="'+sz+'" fill="'+color+'" text-anchor="middle" dominant-baseline="middle" textLength="'+(width-12)+'" lengthAdjust="spacingAndGlyphs">'+esc(label)+'</text></g>'
   }
   if(plan.tour||plan.guide){
    const sign=objective[k]?.[3]||'◇',ink=force?'#ffdc8c':color
    tags.push('<g '+attr+'><circle cx="'+px+'" cy="'+py+'" r="17" fill="transparent"/><g transform="translate('+px+' '+py+')" pointer-events="none"><path d="M-11 -6L-6 -11H11V6L6 11H-11Z" stroke="'+ink+'" stroke-width="'+(force?2.2:1.2)+'" fill="'+(force?'#614b25':'#0c2333')+'"/><text fill="'+ink+'" dominant-baseline="central" text-anchor="middle" font-size="13">'+esc(sign)+'</text></g>'+extra+'<title>'+esc(label)+'</title></g>')
    return
   }
   tags.push('<g '+attr+'><circle cx="'+px+'" cy="'+py+'" r="11" fill="transparent"/><circle cx="'+px+'" cy="'+py+'" r="'+(force?7:4.4)+'" stroke="#0a2028" stroke-width="1.2" fill="'+color+'"/>'+extra+'<title>'+esc(label)+'</title></g>');
  }
  for(const [id,l,c] of [[a,'A',tone[0]],[b,'B',tone[1]]])if(id!=null&&way(id)){
   const mark=plan.guide&&ordered.find(n=>n.id===id)
   pin(...center(id),mark?pinName(mark):l+' · '+(en?loc(id):zh(loc(id))),mark?.k||'',c,'data-room="'+id+'"',true,id)
  }
  for(const u of ordered){
   if(plan.guide&&(u.id===a||u.id===b))continue;
   if(selectKind&&u.k!==selectKind&&u.i!==selected)continue;
   const type=objective[u.k],cc=u.name.includes('red card')?'#ff8276':u.name.includes('blue card')?'#87ceff':type[2];
   pin(u.sx,u.sy,caption(u),u.k,cc,'data-pin="'+u.i+'"',u.i===selected,u.id)
  }
  map.setAttribute('viewBox','0 0 '+w+' '+h);
  map.innerHTML=p.join('')+tags.reverse().join('');
  node('[data-tool=fit]').title=Math.round(view.zoom*100)+'%';
 }
 function bindMap(map){
  window.SLMapLens.gesture(map,{
   hit:n=>n.closest('[data-offset]')?.dataset.offset,
   drag:(id,dx,dy)=>{
    const element=map.querySelector('[data-offset="'+id+'"]');
    const p=view.labels[id]||[Number(element?.dataset.ux)||0,Number(element?.dataset.uy)||0];
    view.labels[id]=[p[0]+dx,p[1]+dy];paint()
   },change:(...args)=>{window.SLMapLens.change(view,...args);paint()}
  });
 }
 function magnify(f,turn=0){window.SLMapLens.change(view,0,0,f,turn);paint()}
 function handle(e){
  const u=e.target.closest('[data-source],[data-pin],[data-tool],[data-layer],[data-room],[data-step]');if(!u){if(e.target.closest('.sf-map'))window.SLMapLens.expand(root,!root.hasAttribute('data-map-full'));return}
  const {tool,source,layer,pin,room}=u.dataset;
  if(tool==='scheme'&&plan?.guide){
    classicGuide=!classicGuide
    resetView()
    layout()
    node('[data-tool=scheme]')?.focus({preventScroll:true})
    return
  }
  if(tool==='landmark')return showPlate();
  if(tool==='film')return showFilm();
  if(tool==='swap'){useGuide=!plan.guide;return choose(area.id)}
  if(u.dataset.step!=null&&plan?.guide){
    focus=selected=+u.dataset.step;return go(plan.rooms[focus][0])
  }
  if(tool==='super')return choose('super');
  if(source){if(window.monitor?.openMapSource){e.preventDefault();window.monitor.openMapSource(source)}return}
  if(layer!=null)return go(...layer.split(':').map(Number));
  if(pin!=null)return mark(plan.pins[+pin][0],+pin);
  if(room!=null)return mark(+room);
  if(plan?.tour&&['prev','next'].includes(tool))return go(level+(tool==='prev'?-1:1));
  if(tool==='lang'){en=!en;query=selectKind='';layout()}
  else if(tool==='close')root.close();
  else if(tool==='reset'){blank();node('[data-find]').value='';node('[data-pick=sort]').value='';refresh()}
  else if(tool==='from'||tool==='to'){mode=tool;refresh()}
  else if(tool==='fit'){resetView();paint()}
  else if(tool==='expand')window.SLMapLens.expand(root,!root.hasAttribute('data-map-full'));
  else if(tool==='north'){view.turn=0;paint()}
  else if(tool==='left'||tool==='right')magnify(1,tool==='right'?90:-90);
  else if(tool==='min'||tool==='plus')magnify(tool==='min'?.8:1.25);
 }
 function voice(id,value){
  if(!root?.open)return 'unavailable';
  if(standalone||fieldPlate||missionFilm||query||selectKind||a!=null||b!=null||selected!=null||root.hasAttribute('data-map-full'))return 'blocked';
  if(id==='view.back'){root.close();return 'opened'}
  if(!id.startsWith('deck.'))return 'blocked';
  if(!plan?.levels||plan.levels.length<2)return 'unavailable';
  const levels=plan.levels.map(([index,height])=>{
   const row=plan.sections?.[index],code=floor(index);
   const basement=/^B(\d{1,2})$/.exec(code);
   // Numbered stops in a tour (for instance 02 in a four-step
   // mission) do not denote floors. Only explicit level codes count.
   const deck=/^[DL](\d{1,2})$/.exec(code);
   return {index,height,n:basement?-Number(basement[1]):deck?Number(deck[1]):null,
    names:[row?.zh,row?.name,row?.en,row?.code].filter(Boolean).map(s=>s.toLowerCase())}
  });
  const i=levels.findIndex(r=>r.index===level),current=levels[i];
  let next;
  if(id==='deck.level'||id==='deck.name'){
   const hits=levels.filter(r=>id==='deck.level'?r.n===value:r.names.includes(value));
   if(hits.length!==1)return 'unavailable';
   next=hits[0]
  }else if(id==='deck.next'||id==='deck.previous')next=levels[i+(id==='deck.next'?1:-1)];
  else if(id==='deck.up'||id==='deck.down'){
   const dir=id==='deck.up'?1:-1;
   const field=Number.isFinite(current?.height)?'height':current?.n<0?'n':null;
   if(!field)return 'unavailable';
   next=levels.filter(r=>Number.isFinite(r[field])&&(r[field]-current[field])*dir>0).sort((a,b)=>(a[field]-b[field])*dir)[0]
  }
  if(!next)return 'unavailable';
  if(next.index===level)return 'unchanged';
  go(next.index,regionMaps[next.index].length>1?-1:0);return 'opened'
 }
 window.FieldAtlas={open,match,route,voice,close(){if(root?.open)root.close()}};
})();
