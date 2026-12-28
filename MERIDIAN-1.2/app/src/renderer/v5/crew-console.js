// Star Latitude · role instruments. The view selector never changes a seat or sends a command.
'use strict';
const CrewConsole=(()=>{
 let scanSerial=0;
 const en=()=>!!window.StarDisplay?.en;
 const t=(a,b)=>en()?b:a;
 const txt=(e,x)=>{if(e&&e.textContent!==String(x))e.textContent=String(x)};
 const safe=n=>Number.isFinite(n)?String(Math.round(n*10)/10):'—';
 const pct=n=>Number.isFinite(n)?Math.round(n)+'%':'—';
 const el=(p,tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;p.append(e);return e};
 const normal=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const title={home:['总览','Overview'],combat:['战斗','Combat'],supply:['后勤','Logistics'],systems:['工程','Systems']};
 const group={captain:'home',gunner:'combat',torpedo:'supply',engineer:'systems'};
 // Localisation checked against SC Chinese Box 5.0. The generic alien display
 // keeps its proper name. Performance and fit are never parsed from display text.
 const names={
  "MISL_S01_CS_FSKI_Spark": "火花 I 导弹",
  "MISL_S01_EM_BEHR_Pioneer": "先锋 I 导弹",
  "MISL_S01_EM_THCN_TaskForce": "特遣 I 导弹",
  "MISL_S01_IR_BEHR_Marksman": "神射手 I 导弹",
  "MISL_S01_IR_VNCL_Arrow": "箭头 I 导弹",
  "MISL_S02_CS_FSKI_Tempest_CitCon": "暴风雨 II 导弹",
  "MISL_S02_CS_FSKI_Tempest": "暴风雨 II 导弹",
  "MISL_S02_CS_THCN_StrikeForce": "致命打击 II 导弹",
  "MISL_S02_EM_TALN_Dominator": "统治者 II 导弹",
  "MISL_S02_IR_FSKI_Ignite": "点火 II 导弹",
  "MISL_S02_IR_NOVP_Rattler": "响尾蛇 II 导弹",
  "MISL_S02_IR_VNCL_Bullet": "子弹 II 导弹",
  "BOMB_S03_FSKI_Thunderball": "雷霆万钧 炸弹",
  "MISL_S03_CS_FSKI_Arrester": "逮捕者 III 导弹",
  "MISL_S03_EM_FSKI_Thunderbolt": "霹雳 III 导弹",
  "MISL_S03_IR_NOVP_Viper": "毒蛇 III 导弹",
  "MISL_S03_IR_VNCL_Chaos": "混乱 III 导弹",
  "MISL_S04_CS_TALN_Assailant": "攻击者 IV 导弹",
  "MISL_S04_EM_TALN_Raptor": "猛禽 IV 导弹",
  "MISL_S04_IR_BEHR_Pathfinder": "寻路者 IV 导弹",
  "MISL_S04_IR_VNCL_Dragon": "飞龙 IV 导弹",
  "BOMB_S05_FSKI": "风爆 炸弹",
  "MISL_S05_CS_TALN_Stalker": "追猎者 V 导弹",
  "MISL_S05_EM_TALN_Reaper": "死神 V 导弹",
  "MISL_S05_EM_TALN_Scimitar": "弯刀 V 导弹",
  "MISL_S05_IR_TALN_Valkyrie": "瓦尔基里 V 导弹",
  "MISL_S07_IR_TALN_Hellion": "恶棍 VII 导弹",
  "MISL_S09_CS_TALN_Argos": "阿尔格斯 IX 鱼雷",
  "MISL_S09_EM_TALN_Seeker": "追踪者 IX 鱼雷",
  "MISL_S09_IR_TALN_Typhoon": "台风 IX 鱼雷",
  "MISL_S10_CS_BEHR_Executor": "EX-T10-CS “执行者” 鱼雷",
  "MISL_S10_CS_TALN_Vanquisher": "征服者 X-CS 鱼雷",
  "MISL_S10_EM_BEHR_Executor": "EX-T10-EM “执行者” 鱼雷",
  "MISL_S10_EM_TALN_Vanquisher": "征服者 X-EM 鱼雷",
  "MISL_S10_IR_BEHR_Executor": "EX-T10-IR “执行者” 鱼雷",
  "MISL_S10_IR_BEHR_Torpedo": "VT-T10 “真理” 鱼雷",
  "MISL_S10_IR_TALN_Vanquisher": "征服者 X-IR 鱼雷",
  "MISL_S10_IR_VNCL_Cleaver": "剜度 · Cleaver",
  "BOMB_S10_FSKI_Colossus": "巨像 炸弹",
  "MISL_S12_CS_BEHR_Executor": "EX-T12-CS “执行者” 鱼雷",
  "MISL_S12_CS_TALN_Calamity": "灾星 XII-CS 鱼雷",
  "MISL_S12_EM_BEHR_Executor": "EX-T12-EM “执行者” 鱼雷",
  "MISL_S12_EM_TALN_Calamity": "灾星 XII-EM 鱼雷",
  "MISL_S12_IR_BEHR_Executor": "EX-T12-IR “执行者” 鱼雷",
  "MISL_S12_IR_TALN_Calamity": "灾星 XII-IR 鱼雷"
};
 const ammoTitle=(k,item,full=false)=>en()||!names[k]?item[0]:full&&names[k]!==item[0]?names[k]+' / '+item[0]:names[k];
 const seeker={IR:'红外',EM:'电磁',CS:'截面',Missile:'导弹',Bomb:'炸弹'};
 function stock(row,ship){
  if(typeof SLOrdnance==='undefined')return null;
  const base=SLOrdnance.ships;
  for(const x of [ship?.nameEn,row?.name,row?.id,ship?.name,row?.base]){
   const id=normal(x);
   for(const k of [id,'rsi'+id,'origin'+id,'drake'+id,'aegis'+id,'anvil'+id,'argo'+id]){
    if(id&&Object.hasOwn(base,k))return base[k]
   }
  }
  return null
 }
 function mount(host,pages,draw){
  const choice=el(pages.tabs,'label','sl-panel-lock sl-crew-choice');
  el(choice,'span','',t('席位视图','Seat view'));
  const select=el(choice,'select');select.ariaLabel=t('仪表视图，不切换游戏席位','Preview a seat');
  function seatMenu(ship){
   const value=select.value;select.replaceChildren();
   for(const k of ['',...Object.keys(group)]){
    if(k==='torpedo'&&!CrewStation.tubeConsole(ship))continue;
    select.add(new Option(k?t(...CrewStation.jobs[k]):t('自动识别','Automatic'),k))
   }
   select.value=[...select.options].some(o=>o.value===value)?value:''
  }
  seatMenu(null);
  const root=el(document.body,'section','sl-crew-console brand-surface');
  root.hidden=true;root.ariaLabel=t('舰员仪表','Crew station');
  const header=el(root,'header','sl-station-head'),badge=el(header,'div','sl-position');
  let shipSummary=null;
  const renderShip=CrewStation.stationHeader(header),hint=el(header,'small');
  const exit=el(header,'button','sl-exit',t('仪表 ↗︎','Panel ↗︎'));
  const tabs=el(root,'nav','sl-station-tabs'),body=el(root,'div','sl-station-main');
  const footer=el(root,'footer'),info=el(footer,'span'),plan=el(footer,'button','',t('甲板与武备 ↗︎','Deck plan ↗︎'));
  const order=el(footer,'button','sl-crew-contract',t('任务简报 ↗︎','Briefing ↗︎'))
  order.type='button';order.hidden=true;order.setAttribute('aria-haspopup','dialog')
  footer.insertBefore(order,plan)
  let task
  order.onclick=()=>{
   if(root.hidden||order.hidden||!last?.contract||!window.SLContractCard||FlightStatus.threat(last))return
   if(!task){
    task=Utility.popup(root,'sl-crew-task','任务详情','CONTRACT')
    task.panel.addEventListener('keydown',e=>{
     if(e.key==='Escape'){e.preventDefault();e.stopPropagation();task.close();order.focus({preventScroll:true})}
    })
   }
   task.panel.hidden=false;window.SLContractCard.update(task,last)
   task.panel.querySelector('header button').focus({preventScroll:true})
  }
  let manual='',shipKey='',actual='',dismissed='',job='',last,sub='',model,db,stockInfo,chosen='',cache='',quiet=false,displayKey='',pickRack=0;
  const tabsByKey={};
  for(const k of Object.keys(title)){
   const b=el(tabs,'button','',t(...title[k]));tabsByKey[k]=b;
   b.onclick=()=>{if(!root.hidden&&sub!==k){sub=k;cache='';build();paint()}}
  }
  function back(){
   if(root.hidden)return;
   if(actual&&group[actual])dismissed=actual;
   task?.close();root.hidden=true;host.inert=false;manual=select.value='';job='';cache='';draw()
  }
  exit.onclick=back;
  select.onchange=()=>{
   if(select.value==='torpedo'&&!CrewStation.tubeConsole(last?.ship)){select.value='';return}
   manual=select.value;dismissed='';pages.hideMenu();
   if(manual&&last&&!quiet&&window.StarDisplay?.boot!==0&&!FlightStatus.threat(last)){
    ShipBoot.launch(last.ship,performance.now(),BootTiming.duration(last.ship),Date.now(),manual)
   }
   draw()
  };
  plan.onclick=()=>{if(last?.ship&&window.ShipAtlas)window.ShipAtlas.open(last.ship,{map:last?.location?.map,fromHelm:true})};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden&&!document.querySelector('dialog[open]')&&!ShipBoot.presenting)back()});
  function stat(p,id,cn,us){
   const tile=el(p,'div','sl-st');el(tile,'small','',t(cn,us));const v=el(tile,'b');v.dataset.read=id;return v
  }
  function fact(parent,label,value){
   const h=el(parent,'div','sl-crew-fact');el(h,'small','',label);el(h,'b','',value)
  }
  // 600i engineering view. Both deck variants share the rounded canopy and
  // swept nacelles. Derive the moving sweep's clipping path from the same skin.
  function originSixGauge(uid){
   const skin=(typeof SLArmPlot!=='undefined'&&SLArmPlot.compactHull?.(model))||'M78 240C78 216 106 185 159 166C275 124 380 91 468 69C526 55 528 13 591 7C634 3 698 22 758 43C819 65 850 85 872 122C898 167 922 210 922 240C922 270 898 313 872 358C850 395 819 415 758 437C698 458 634 477 591 473C528 467 526 425 468 411C380 389 275 356 159 314C106 295 78 264 78 240Z';
   const roof='M177 240C177 209 371 144 522 143C655 142 744 166 744 240C744 314 655 338 522 337C371 336 177 271 177 240Z';
   const lens='M472 240C472 199 519 185 583 185C645 185 685 194 685 240C685 286 645 295 583 295C519 295 472 281 472 240Z';
   const rim='M91 240C104 192 210 163 348 132C500 98 656 82 762 171C785 190 796 211 798 240';
   const shoulder='M264 138C425 92 508 105 636 87C693 79 759 78 810 100C859 122 880 174 884 201C830 163 797 139 713 137';
   const jet='M473 68C536 56 556 30 612 30C688 30 765 55 823 82C741 59 682 65 603 79C565 86 517 88 477 88';
   const visor='M94 240C115 208 171 192 239 180C196 193 146 220 140 240';
   const half=
    '<path d="'+shoulder+'" fill="currentColor" fill-opacity=".065" stroke-width="4.6"/>'+
    '<path d="'+jet+'" fill="currentColor" fill-opacity=".11" stroke-opacity=".76" stroke-width="3.6"/>'+
    '<path d="'+rim+'" stroke-width="5"/>'+
    '<path d="'+visor+'" fill="currentColor" fill-opacity=".35" stroke-width="3.6"/>'+
    '<path d="M309 203C430 158 625 128 697 192M675 139C750 157 770 201 770 240M782 170C815 188 829 217 829 240" stroke-width="3.7" stroke-opacity=".48"/>'+
    '<path d="M756 93Q808 104 824 134M837 181Q883 216 880 240" stroke-width="5.8" stroke-linecap="round" stroke-opacity=".7"/>';
   return '<defs><clipPath id="'+uid+'"><path d="'+skin+'"/></clipPath>'+
    '<linearGradient id="'+uid+'Skin" x1="0" y1="0" x2="0" y2="1">'+
    '<stop stop-color="currentColor" stop-opacity=".16"/><stop offset=".32" stop-color="currentColor" stop-opacity=".03"/>'+
    '<stop offset=".53" stop-color="currentColor" stop-opacity=".09"/><stop offset=".72" stop-color="currentColor" stop-opacity=".02"/>'+
    '<stop offset="1" stop-color="currentColor" stop-opacity=".13"/></linearGradient></defs>'+
    '<g class="sl-origin-six" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="currentColor">'+
    '<path class="sl-six-skin" d="'+skin+'" fill="url(#'+uid+'Skin)" stroke-width="6.1"/>'+
    '<g>'+half+'</g><g transform="translate(0 480) scale(1 -1)">'+half+'</g>'+
    '<path d="'+roof+'" class="sl-six-roof" fill="url(#'+uid+'Pearl)" stroke-width="4.5" stroke-opacity=".82"/>'+
    '<path d="'+lens+'" class="sl-six-window" fill="var(--base)" fill-opacity=".76" stroke-width="5.5"/>'+
    '<path d="M495 240C495 213 526 205 582 205C641 205 669 213 669 240C669 267 641 275 582 275C526 275 495 267 495 240Z" stroke-width="3.4" opacity=".54"/>'+
    (model?.base==='600itouring'?'<path d="M234 240C237 179 425 161 437 240C425 319 237 301 234 240Z" fill="currentColor" fill-opacity=".15" stroke-width="3.4"/>':
    '<path d="M220 240C246 239 282 219 319 219C354 219 360 227 360 240C360 253 354 261 319 261C282 261 246 241 220 240Z" fill="currentColor" fill-opacity=".18" stroke-width="3.4"/>')+
    '</g>'
  }
  function diagram(parent,stations=true){
   const plot=el(parent,'div','sl-command-plot');
   // Engineering only. Keep weapon seats projected onto the deck plan.
   if(!stations&&[model?.base,last?.ship?.className,last?.ship?.nameEn,last?.ship?.name].some(n=>/^(?:orig(?:in(?:jumpworks)?)?)?600i/.test(normal(n))))plot.classList.add('sl-clean-600');
   const marks=stations&&db?.ref?.places||[],parts=marks.filter(x=>x.pos&&/^[MR]/.test(x.code));
   // Use a per-plot fragment id: outgoing and incoming panels can overlap.
   // The clip must stay in hull coordinates. Moving the clipped element itself
   // would move the clip with the sweep and light up empty space outside.
   const mask='slCommandOutline'+(++scanSerial),beam=mask+'Beam';
   const plotter=model&&typeof SLArmPlot!=='undefined'?SLArmPlot:null;
   // Only the captain's shield plot uses the same projection as the gunner.
   // Always place the existing interactive stations in that projection.
   const upright=!!plotter?.vertical?.(model),order=upright?[3,2,0,1]:[0,1,2,3];
   if(upright)plot.dataset.bow='up';
   const guard=stations&&plotter?.guardShape?.(model,mask);
   const locate=guard&&plotter.guardProject||plotter?.project;
   const figure=plot.classList.contains('sl-clean-600')?originSixGauge(mask):guard||plotter?.shape(model,false,mask)||'';
   const wave=figure?'<defs><linearGradient id="'+beam+'" x1="0" y1="0" x2="1" y2="0">'+
    '<stop stop-color="currentColor" stop-opacity="0"/><stop offset=".62" stop-color="currentColor" stop-opacity=".07"/>'+
    '<stop offset=".88" stop-color="currentColor" stop-opacity=".215"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>'+
    '</linearGradient></defs><g class="sl-hull-mask" clip-path="url(#'+mask+')" pointer-events="none" aria-hidden="true">'+
    '<g class="sl-pass"><path d="M-92 -2Q-58 240 -92 482H23Q55 240 23 -2Z" fill="url(#'+beam+')"/>'+
    '<path d="M15 -2Q47 240 15 482" stroke="currentColor" stroke-width="1.6" stroke-opacity=".48" fill="none"/></g></g>':'';
   plot.innerHTML='<svg viewBox="-130 -111 1260 702" aria-hidden="true">'+
    '<defs><pattern id="sl-cm-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="currentColor" opacity=".34"/></pattern></defs>'+
    '<g fill="none" stroke="currentColor" opacity=".21"><path d="M-100 240H1100M500 -90V570" stroke-dasharray="8 11" stroke-width="2"/><ellipse cx="500" cy="240" rx="568" ry="289" stroke-dasharray="3 6"/><ellipse class="sl-ping" cx="500" cy="240" rx="534" ry="270" stroke-width="2"/></g>'+
    '<g class="sl-sectors">'+['M-72 341Q-134 240 -72 139','M1072 341Q1134 240 1072 139','M-16 401Q500 688 1016 401','M-16 79Q500 -208 1016 79'].map((d,i)=>'<path d="'+d+'" data-face="'+order.indexOf(i)+'"/>').join('')+'</g>'+
    (figure||'')+wave+
    parts.map(x=>{const [px,py]=locate?locate(model,x):[x.pos[0]*10,(100-x.pos[1])*4.8];
     return '<circle class="sl-post-dot" fill="currentColor" data-point="'+x.code+'" cx="'+px+'" cy="'+py+'" r="12"/>'}).join('')+'</svg>';
   const svg=plot.querySelector('svg');
   if(parts.length){
    svg.removeAttribute('aria-hidden');
    svg.setAttribute('role','group');svg.setAttribute('aria-label',t('点选炮位','Select a turret'));
    for(const point of svg.querySelectorAll('[data-point]')){
     const code=point.dataset.point,part=parts.find(p=>p.code===code);
     const pick=document.createElementNS(svg.namespaceURI,'g');
     const a=point.cloneNode(false);
     a.removeAttribute('data-point');a.removeAttribute('class');a.setAttribute('r','34');a.setAttribute('fill','transparent');
     pick.setAttribute('role','button');pick.setAttribute('tabindex','0');pick.setAttribute('class','sl-pick-post');
     pick.setAttribute('aria-label',code+' · '+SLArms.station(part,en()));
     const focus=()=>{
      chosen=code;
      if(sub!=='combat'){sub='combat';cache='';build();paint()}
      else gunDetail();
      const key=Array.from(body.querySelectorAll('[data-gun]')).find(b=>b.dataset.gun===code);
      if(key){key.focus({preventScroll:true});key.scrollIntoView({block:'nearest',inline:'nearest'})}
     };
     pick.onclick=focus;
     pick.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focus()}};
     point.replaceWith(pick);pick.append(a,point)
    }
   }
   const labels=[['前','FWD'],['后','AFT'],['左','PORT'],['右','STBD']];
   labels.forEach(([cn,us],i)=>{
    const node=el(plot,'span','sl-sector-num');node.dataset.index=order[i];node.dataset.protocol=i;
    el(node,'small','',t(cn,us));el(node,'b').dataset.read='quad'+i
   });
   // Keep the hull gauge out of the shield and turret hit area, at every aspect ratio.
   const hull=el(parent,'div','sl-hull');
   el(hull,'small','',t('船体完整度','HULL'));
   const rail=el(hull,'progress','sl-hull-track');rail.max=100;rail.value=0;rail.setAttribute('aria-hidden','true');
   el(hull,'b').dataset.read='hull';
   const ttl=el(plot,'em','sl-ship-scan',upright?t('△ 舰艏向上','△ BOW UP'):parts.length?t('点选炮位','TURRETS ↗︎'):model?t('轮廓示意','HULL PROFILE'):t('仅显示护盾分区','SHIELD SECTORS'));
   if(model)ttl.title=t('请以实际舰船为准','Illustrative position only');
   return plot
  }
  function gunDetail(){
   const pane=body.querySelector('.sl-crew-readout');if(!pane)return;
   pane.replaceChildren();
   const a=db?.ref.places?.find(x=>x.code===chosen);
   for(const x of body.querySelectorAll('[data-gun]'))x.setAttribute('aria-pressed',String(x.dataset.gun===chosen));
   for(const x of body.querySelectorAll('[data-point]'))x.classList.toggle('sl-selected',x.dataset.point===chosen);
   if(!a){el(pane,'small','',t('暂无对应武备表','No weapon data'));return}
   el(pane,'h3','',a.code+'   /   '+SLArms.station(a,en()));
   let total=0,known=0;
   a.guns.forEach((slot,i)=>{
    const gun=SLArms.guns[db.read(a,i)];
    if(Number.isFinite(gun?.dps)){total+=gun.dps;known++}
    fact(pane,'S'+(gun?.size||slot.size)+'   '+(gun?t(gun.zh||gun.name,gun.name):t('空挂点','Empty')),gun?safe(gun.dps)+' DPS':'—');
    if(gun)el(pane,'small','',SLArms.desc(gun,en())+'   ·   '+safe(gun.rpm)+' RPM')
   });
   if(known&&known===a.guns.length)fact(pane,t('合计峰值','Peak total'),safe(total)+' DPS');
   el(pane,'small','sl-muted',t('预设','Local')+' · '+(db.current()?.name||t('出厂配置','Stock'))+'   /   '+t('在位情况未回传','Occupancy unavailable'))
  }
  function racksForJob(){
   const all=stockInfo?.[4]||[];
   if(job!=='torpedo')return all;
   const vessel=CrewStation.tubeConsole(last?.ship);
   return all.filter(([mount,rack])=>/torpedo/i.test(mount+' '+rack)||vessel==='idrism'&&/^IFR-810/.test(rack))
  }
  function rackDetail(){
   const row=racksForJob()[pickRack],pane=body.querySelector('.sl-reload');
   if(!row||!pane)return;
   const [mount,rack,size,key,count]=row,base=SLOrdnance.items[key];pane.replaceChildren();
   const tube=/torpedo/i.test(mount+' '+rack)||/^IFR-810/i.test(rack);
   const labelRack=tube?t('鱼雷发射架','Torpedo rack'):base[4]==='Bomb'?t('挂弹架','Bomb rack'):t('导弹架','Missile rack');
   const spot=mount.toLowerCase();
   const side=/(?:left|_l$)/.test(spot)?t('左舷','Port'):/right|_r$/.test(spot)?t('右舷','Starboard'):'';
   const deck=/upper|top/.test(spot)?t('上层','Upper'):/lower/.test(spot)?t('下层','Lower'):'';
   el(pane,'h3','',[side,deck,labelRack+' '+(pickRack+1),size?'S'+size:''].filter(Boolean).join(' · '));
   const desc=el(pane,'small','',t('出厂弹药','Stock')+'  /  S'+base[1]+'  '+ammoTitle(key,base)+' × '+count);
   desc.title=labelRack+' '+(pickRack+1)+' · '+ammoTitle(key,base,true);
   const label=el(pane,'label','sl-station-choice',t('本机规划 · 同规格参考','Local plan · same size'));
   const s=el(label,'select');s.ariaLabel=t('弹药型号','Ordnance');
   for(const [id,it]of Object.entries(SLOrdnance.items)){
    if(id===key||base[1]&&it[1]===base[1]&&it[4]===base[4])s.add(new Option((id===key?'● ':'')+ammoTitle(id,it,true),id))
   }
   const loc='sl-ordnance-v1:'+normal(stockInfo[0])+':'+mount+':'+key;
   let choice=key;
   try{const saved=localStorage.getItem(loc);if([...s.options].some(x=>x.value===saved))choice=saved}catch{}
   const details=el(pane,'div'),flag=el(pane,'small','sl-muted');s.value=choice;
   function fill(){
    const q=SLOrdnance.items[s.value];details.replaceChildren();
    if(job==='torpedo')rangePlot(q,count);
    const mode=q[3]||q[4];
    fact(details,t('制导','Guidance')+'   /   S'+q[1]+' × '+count,en()||!seeker[mode]?mode:seeker[mode]+' '+mode);
    if(!en())el(details,'small','sl-muted',q[0]);
    fact(details,t('单发伤害','Damage'),safe(q[2]));
    fact(details,t('速度','Velocity'),safe(q[5])+' m/s');
    if(Number.isFinite(q[6])&&Number.isFinite(q[7]))fact(details,t('锁定距离','Lock range'),safe(q[6])+' – '+safe(q[7])+' m');
    flag.textContent=t('● 出厂型号。仅作规划，特殊弹架兼容性需另核对。','● Stock. Check bespoke rack compatibility in game.')
   }
   s.onchange=()=>{fill();try{localStorage.setItem(loc,s.value);flag.textContent=t('已保存到本机 · 未修改游戏','Saved locally · game unchanged')}catch{flag.textContent=t('保存失败','Save failed')}};
   fill()
  }
  // A local range ruler for the selected loadout. Never a live target, lock
  // or time-to-hit. Use only stock data; no extrapolation from the ship speed.
  let testMetres=null;
  function rangePlot(q,count){
   let band=body.querySelector('.sl-lock-range');
   const [,size,,,,speed,min,max]=q;
   if(!Number.isFinite(min)||!Number.isFinite(max)||min<0||max<=min){band?.remove();return}
   if(!band)band=el(body,'div','sl-lock-range');
   band.replaceChildren();
   const top=el(band,'div','sl-range-head');
   const name=el(top,'strong','',t('锁定距离参考','Lock envelope'));
   el(name,'small','',t('本机试算','Local estimate'));
   el(top,'b','sl-range-rack','#'+String(pickRack+1).padStart(2,'0')+'   /   S'+size+'  ×  '+count);
   const row=el(band,'div','sl-range-row'),read=el(row,'div','sl-range-current');
   el(read,'small','',t('参考距离','Test distance'));
   const value=el(read,'b'),unit=el(read,'span','','km');
   const rule=el(row,'div','sl-range-dial'),leg=el(rule,'div','sl-range-axis');
   const end=Math.ceil(max*1.12/1000)*1000;
   const pos=n=>(n/end*100)+'%';
   const zone=el(leg,'div','sl-range-zone');
   zone.style.left=pos(min);zone.style.right=pos(end-max);
   const format=m=>Number((m/1000).toFixed(2)).toString();
   const near=el(leg,'small','sl-range-min',format(min)+' km'),far=el(leg,'small','sl-range-max',format(max)+' km');
   near.style.left=pos(min);far.style.right=pos(end-max);
   const input=el(rule,'input','sl-distance-pick');
   input.type='range';input.min='0';input.max=String(end);input.step=[50,10,1].find(step=>min%step===0&&max%step===0)||1;
   input.setAttribute('aria-label',t('选择参考距离，单位米','Test distance in metres'));
   input.value=String(Math.min(end,testMetres??min));
   const summary=el(row,'div','sl-range-current sl-plan-marker');
   const note=el(summary,'small'),result=el(summary,'b');
   const live=()=>{
    const distance=Number(input.value),inside=distance>=min&&distance<=max;
    const km=format(distance);
    value.textContent=km;unit.textContent='km';
    input.setAttribute('aria-valuetext',km+' km');
    band.dataset.zone=inside?'inside':'outside';
    note.textContent=inside?t('在参考区间内','Within range'):distance<min?t('低于下限','Below minimum'):t('高于上限','Above maximum');
    result.textContent=inside&&speed>0?t('约 ','≈ ')+(distance/speed).toFixed(1)+' s':inside?'—':t('区间外','Out of range');
   };
   input.oninput=()=>{testMetres=Number(input.value);live()};
   live();
   el(band,'small','sl-range-key',t('拖动标尺试算等速飞行时间　未接入实战目标','Drag to estimate travel time at constant speed. No live target.'));
  }
  // The same log follows the free column when a device folds. Moving it,
  // instead of rebuilding the station, keeps filters and scroll state intact.
  function placeHistory(){
   if(job!=='engineer'||root.hidden)return;
   const log=body.querySelector('.sl-state-history'),ship=body.querySelector('.sl-condition');
   if(!log||!ship)return;
   const side=body.querySelector(getComputedStyle(ship).display==='none'?'.sl-cm-right':'.sl-cm-left');
   if(side&&log.parentNode!==side)side.append(log)
  }
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(placeHistory).observe(root);
  function build(){
   const role=job==='captain',weapons=db?.ref?.places?.filter(x=>/^[MR]/.test(x.code))||[];
   body.replaceChildren();body.dataset.tab=sub;root.dataset.seat=job;
   for(const [k,b]of Object.entries(tabsByKey)){b.hidden=!role&&k!==sub;b.setAttribute('aria-pressed',String(k===sub))}
   tabs.hidden=!role;
   const left=el(body,'section','sl-cm-left'),right=el(body,'section','sl-cm-right');
   if(role)diagram(left);
   if(sub==='home'){
    const a=el(left,'div','sl-cm-sum');stat(a,'shield','护盾','Shield');stat(a,'speed','速度','Velocity');stat(a,'course','航向','Heading');
    const h=el(right,'div','sl-overview-list');
    stat(h,'place','所在区域','Area');stat(h,'dest','航行目标','Destination');
    stat(h,'crew','人工 / 遥控炮位','Crew / Remote');stat(h,'faults','系统告警','Faults');
    const c=el(right,'div','sl-command-ship');
    fact(c,t('装甲阈值 · 实弹','Physical threshold'),safe(stockInfo?.[1]));
    fact(c,t('装甲阈值 · 能量','Energy threshold'),safe(stockInfo?.[2]));
    const action=el(right,'button','sl-scope',t('展开星图 ↗︎','Star map ↗︎'));
    action.onclick=()=>{
     const map=host.querySelector('#phone-map,.phone-map');
     if(!map)return;
     back();requestAnimationFrame(()=>{if(!map.hidden)map.click()})
    }
   }else if(sub==='combat'){
    const list=el(left,'div','sl-gun-rails');if(!weapons.some(x=>x.code===chosen))chosen=weapons[0]?.code||'';
    for(const p of weapons){const b=el(list,'button','',p.code);b.dataset.gun=p.code;b.title=SLArms.station(p,en());b.onclick=()=>{chosen=p.code;gunDetail()}}
    if(!role)el(left,'p','sl-muted',t('炮位预览。检测到炮手席后切入实时火控。','Station preview. Live fire control follows a gunner signal.'));
    el(right,'div','sl-crew-readout');gunDetail()
   }else if(sub==='supply'){
    if(role){const a=el(left,'div','sl-cm-sum');stat(a,'fuel','氢燃料','Hydrogen');stat(a,'qf','量子燃料','Quantum');stat(a,'hold','额定货舱','Cargo');}else el(left,'h3','',t('发射架布局   /   出厂配置','RACK LAYOUT   /   STOCK'));
    const racks=racksForJob();
    if(racks.length){
     const p=el(role?right:left,'div','sl-rack-list'+(role?'':' sl-tube-grid'));p.dataset.racks=String(racks.length);if(pickRack>=racks.length)pickRack=0;
     racks.forEach(([mount,rack,size,key,n],i)=>{
      const btn=el(p,'button','','#'+(i+1)+'  ·  S'+SLOrdnance.items[key][1]+' × '+n);
      if(!role){
       const side=/left|_l$/i.test(mount)?t('左舷','PORT'):/right|_r$/i.test(mount)?t('右舷','STBD'):'';
       const level=/upper/i.test(mount)?t('上层','UPPER'):/lower/i.test(mount)?t('下层','LOWER'):'';
       btn.replaceChildren();
       const face=[side,level].filter(Boolean).join(' ')||t('发射架','Rack');
       el(btn,'span','','#'+String(i+1).padStart(2,'0')+'  /  '+face);
       if(racks.length===2&&side)btn.style.gridColumn=/left|_l$/i.test(mount)?'1':'2';
       if(racks.length===2&&side)btn.style.gridRow='1';
       el(btn,'b','',ammoTitle(key,SLOrdnance.items[key])+'  × '+n);
       const cells=el(btn,'div','sl-tube-cells');cells.setAttribute('aria-hidden','true');for(let j=0;j<n;j++)el(cells,'i');
       if(racks.length===4&&side&&level){btn.style.gridColumn=mount.includes('left')?'1':'2';btn.style.gridRow=mount.includes('upper')?'1':'2'}
      }
      btn.title=t('出厂弹架 ','Stock rack ')+(i+1)+' · '+ammoTitle(key,SLOrdnance.items[key],true);btn.setAttribute('aria-pressed',String(i===pickRack));btn.onclick=()=>{
       pickRack=i;Array.from(p.children).forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)));rackDetail()
      }
     });el(right,'div','sl-reload');rackDetail()
    }else el(right,'p','sl-muted',t('无已核对的出厂弹架记录','No verified rack data'));
    if(!role){
     const inv=el(left,'div','sl-factory-loads');
     const sizes=new Map();
     for(const [,,sz,key,n] of racks){
      const size=SLOrdnance.items[key]?.[1]||sz;if(size)sizes.set(size,(sizes.get(size)||0)+n)
     }
     for(const [sz,n] of [...sizes].sort((a,b)=>b[0]-a[0])){
      const pair=el(inv,'div','sl-factory-size');el(pair,'strong','','S'+sz);
      const track=el(pair,'div');track.style.gridTemplateColumns='repeat('+Math.max(1,...sizes.values())+',minmax(0,1fr))';for(let i=0;i<n;i++)el(track,'i');
      el(pair,'b','','× '+n)
     }
     fact(left,t('出厂弹架记录','Factory racks'),safe(racks.length));el(left,'p','sl-muted',t('接口未提供当前余弹。仅查看本地出厂资料与计划。','No live magazine feed. Reference loadout and local planning only.'))}
   }else{
    const surface=role?right:left;
    if(!role)el(surface,'h3','',t('供电与故障','Power and faults'));
    const ledger=el(surface,'div','sl-cm-ledger');
    for(const row of Engineering.inspect(last)){
     const item=el(ledger,'div');item.dataset.system=row.id;
     item.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="'+row.path+'"/></svg>';
     el(item,'span','',t(row.zh,row.en));el(item,'b')
    }
     if(!role){
      const logPane=el(left,'div','sl-state-history');
      el(logPane,'h3','',t('状态变化','Status changes'));
      el(logPane,'div','sl-engine-log');
      const canvas=el(right,'div','sl-condition');diagram(canvas,false);
      const metrics=el(right,'div','sl-overview-list');
      for(const [id,cn,us] of [['hull','船体','Hull'],['shield','护盾','Shield'],['fuel','氢燃料','Hydrogen'],['qf','量子燃料','Quantum']]){
       const value=stat(metrics,id,cn,us),bar=el(value.parentNode,'progress','sl-hull-track');
       bar.max=100;bar.dataset.capacity=id;bar.setAttribute('aria-hidden','true')
      }
      const legend=el(right,'div','sl-state-key');
      el(legend,'span','',t('— 无回传','— No data'));el(legend,'span','',t('一般故障','Minor'));el(legend,'span','',t('严重故障','Major'));
     }
   }
   if(job==='engineer')placeHistory();
   if(!quiet&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&['orig','rsi','mrai'].includes(root.dataset.maker))
    for(const [i,v]of [left,right].entries())v.animate([{opacity:.28,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,delay:36*i,easing:'cubic-bezier(.2,.74,.22,1)',fill:'backwards'})
  }
  function paint(){
   const m=last,a=Engineering.inspect(m),map=m?.location?.map||{},p=db?.ref?.places||[],w=m?.weapons;
   const fields={
    hull:pct(m.defense?.hull),shield:pct(m.defense?.shield),speed:safe(m.flight?.speedMps)+' m/s',
    course:FlightStatus.heading(m.flight?.heading),fuel:pct(m.resources?.hydrogen??m.resources?.h2),qf:pct(m.resources?.qf),
    place:Utility.shortPlace(map.system,map.place||map.body||map.system,map.zh),
    dest:Utility.shortPlace(map.system,map.destination||m.quantum?.destinationName||m.quantum?.dest,map.destinationZh),
    crew:db?p.filter(x=>x.code[0]==='M').length+' / '+p.filter(x=>x.code[0]==='R').length:'—',
    faults:a.every(x=>x.state==='unknown')?'—':String(a.filter(x=>x.level>1).length),
    hold:shipSummary?.cap||'—'
   };
   const quads=m.defense?.faces||[];
   for(const n of body.querySelectorAll('.sl-sector-num')){
    const i=Number(n.dataset.protocol??n.dataset.index),val=quads[i];
    n.hidden=!((quads.length===2||quads.length===4)&&i<quads.length);
    n.classList.toggle('sl-weak',Number.isFinite(val)&&val<=15);
    fields['quad'+i]=pct(val)
   }
   const changes=pages.engineering?.snapshot?.log||[];
   const key=JSON.stringify([fields,m.defense?.faces,a.map(r=>r.raw+':'+r.state),changes.length,changes[0]?.at]);
   if(cache===key)return;cache=key;
   for(const n of body.querySelectorAll('[data-read]'))txt(n,fields[n.dataset.read]);
   for(const bar of body.querySelectorAll('[data-capacity]')){
    const value=parseFloat(fields[bar.dataset.capacity]);bar.value=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
    bar.parentElement.classList.toggle('sl-weak',Number.isFinite(value)&&value<=15)
   }
   const rail=body.querySelector('.sl-hull>.sl-hull-track');
   if(rail){
    const value=m.defense?.hull;
    rail.value=Number.isFinite(value)?Math.round(Math.min(100,Math.max(0,value))):0;
    rail.parentElement.classList.toggle('sl-weak',Number.isFinite(value)&&value<=15)
   }
   for(const n of body.querySelectorAll('[data-face]')){
    const list=m.defense?.faces||[],v=list.length===4||list.length===2&&n.dataset.face<2?list[n.dataset.face]:list.length===2?null:m.defense?.shield;
    n.style.stroke=Number.isFinite(v)&&v<=15?'#ff8069':'currentColor';
    n.style.opacity=Number.isFinite(v)?String(.29+Math.max(0,Math.min(100,v))*.007):'.16'
   }
   const label=k=>({major:t('严重故障','Major'),minor:t('轻微故障','Minor'),off:t('关闭','Off'),normal:t('正常','OK'),on:t('供电','On'),unknown:'—'}[k]||'—');
   for(const n of body.querySelectorAll('[data-system]')){
    const r=a.find(x=>x.id===n.dataset.system);if(!r)continue;
    n.dataset.status=r.state;n.dataset.flash=String(!!r.flashing);txt(n.lastChild,label(r.state))
   }
   const log=body.querySelector('.sl-engine-log');
   if(log){
    const stamp=changes.length+'-'+(changes[0]?.at||0);
    if(log.dataset.stamp===stamp)return;
    log.dataset.stamp=stamp;log.replaceChildren();
    for(const row of changes){
     const line=el(log,'div','sl-event-row');line.dataset.level=row.state;
     el(line,'time','',new Date(row.at).toLocaleTimeString('en-GB'));
     el(line,'span','',t(row.zh,row.en)||row.id||'—');
     el(line,'b','',label(row.from)+' → '+label(row.state))
    }
    if(!changes.length)el(log,'small','',t('本次连接暂无变化','No changes this session'))
   }
  }
  let seatLabel='',pilotAt=null,missingAt=null;
  function update(m,k,still){
   quiet=!!still;last=m;
   const ctx=m?.context;
   const identity=m?.ship&&m?.flags?.hasVehicle&&CrewStation.seated(m)?[k,m.ship.className||m.ship.class_name||m.ship.nameEn||m.ship.name||m.ship.nameZh||m.ship.id].join('/'):'';
   let next=CrewStation.role(m);
   const label=String(ctx?.seatName||ctx?.stationKind||ctx?.specialist||'').trim().toLowerCase(),same=!!identity&&identity===shipKey;
   // A change of flight mode can send a sparse CREW packet. Keep the confirmed
   // station and selected tab. Never infer captain from the ship or a preview.
   if(same&&actual==='captain'&&(!label||label===seatLabel)&&(!ctx.motion||ctx.motion==='SEATED'||ctx.motion==='UNSPECIFIED')){
    if(!next&&!label&&(!ctx.role||ctx.role==='CREW'||ctx.role==='UNSPECIFIED')){
     // A missing label can bridge a mode transition, never a new tour.
     missingAt??=performance.now();
     if(performance.now()-missingAt<1100)next=actual;
    }else missingAt=null;
    if(next==='pilot'&&!label){
     pilotAt??=performance.now();
     if(performance.now()-pilotAt<480)next=actual;
    }else pilotAt=null;
   }else pilotAt=missingAt=null;
   if(!same||label)seatLabel=label;
   if(shipKey!==identity||actual!==next){
    seatMenu(identity?m.ship:null);if(shipKey!==identity)testMetres=null;
    shipKey=identity;actual=next;manual=dismissed=select.value='';displayKey='';chosen='';pickRack=0
   }
   choice.hidden=!identity||next==='gunner';
   // Alerts layer over the current work station; do not drop rank, seat or tab.
   if(manual==='torpedo'&&!CrewStation.tubeConsole(m?.ship)){manual=select.value='';displayKey=''}
   let target=identity&&next!=='gunner'&&(manual||(next!==dismissed&&group[next]&&next));
   if(!target){
    if(!root.hidden){task?.close();root.hidden=true;if(next!=='gunner')host.inert=false}
    displayKey='';return false
   }
   const id=[identity,target,en(),manual].join('/');
   if(displayKey!==id){
    task?.close();displayKey=id;job=target;sub=group[job];cache='';
    pages.hideMenu();host.inert=true;root.hidden=false;root.dataset.maker=k;root.dataset.quiet=String(quiet);
    const row=DeckIndex.identify(m.ship)||DeckIndex.byId?.get(m.ship.id);model=row?DeckIndex.profile(row):null;db=SLArms.open(model);stockInfo=stock(row,m.ship);
    badge.innerHTML=CrewStation.badge(job,en());
    txt(hint,manual?t('席位预览','PREVIEW'):t('席位识别','DETECTED'));
    txt(info,job==='engineer'?t('本机时间  ·  状态以回传为准','Local time  ·  Reported status'):job==='torpedo'?t('本机配装参考','Local loadout')+(stockInfo?'  /  CSG 5.0':''):t('未返回在位人数  ·  武备为本地预设','Occupancy unavailable  ·  Reference loadouts')+(stockInfo?'  /  CSG 5.0':''));
    plan.hidden=!row;build()
   }
   const tracked=!!(m.contract?.title||m.contract?.objective)
   order.hidden=!tracked||!window.SLContractCard
   if(!order.hidden){
    txt(order,t('任务简报 ↗︎','Briefing ↗︎'))
    order.disabled=FlightStatus.threat(m)
   }
   if(task&&!task.panel.hidden){
    if(order.hidden||order.disabled)task.close()
    else window.SLContractCard.update(task,m)
   }
   shipSummary=renderShip(m.ship,m.flight?.heading,k,en(),job);paint();return true
  }
  // Open only the existing read-only preview. A change of the live seat or
  // ship still clears it in update(), and actual gunner input stays untouched.
  function preview(id){
   if(!root.hidden){
    if(manual!=='gunner'||job!=='gunner')return 'blocked';
    if(id==='gunner.open')return 'unchanged';
    if(id!=='view.back')return 'blocked';
    back();return 'opened'
   }
   if(id!=='gunner.open'||manual||actual!=='pilot'||!last?.ship||!shipKey||choice.hidden)return 'unavailable';
   const row=DeckIndex.identify(last.ship);
   const ref=row&&SLArms.resolve(DeckIndex.profile(row));
   if(!ref?.places?.some(p=>/^[MR]/.test(p.code)))return 'unavailable';
   manual=select.value='gunner';draw();
   if(!root.hidden&&job==='gunner')return 'opened';
   manual=select.value='';return 'unavailable'
  }
  return {update,preview,get previewGuns(){return !root.hidden&&manual==='gunner'&&job==='gunner'},get station(){return manual||dismissed?'':actual}}
 }
 return {mount,stock}
})();
