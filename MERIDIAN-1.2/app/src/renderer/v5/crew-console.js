// Star Latitude · role instruments. The view selector never changes a seat or sends a command.
'use strict';
const CrewConsole=(()=>{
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
 const ammoTitle=(k,item)=>en()?item[0]:(names[k]||item[0]);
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
  const name=el(header,'b'),hint=el(header,'small');
  const exit=el(header,'button','sl-exit',t('仪表 ↗','Panel ↗'));
  const tabs=el(root,'nav','sl-station-tabs'),body=el(root,'div','sl-station-main');
  const footer=el(root,'footer'),info=el(footer,'span'),plan=el(footer,'button','',t('甲板与武备 ↗','Deck plan ↗'));
  let manual='',shipKey='',actual='',dismissed='',job='',last,sub='',model,db,stockInfo,chosen='',cache='',quiet=false,displayKey='',pickRack=0;
  const tabsByKey={};
  for(const k of Object.keys(title)){
   const b=el(tabs,'button','',t(...title[k]));tabsByKey[k]=b;
   b.onclick=()=>{if(!root.hidden&&sub!==k){sub=k;cache='';build();paint()}}
  }
  function back(){
   if(root.hidden)return;
   if(actual&&group[actual])dismissed=actual;
   root.hidden=true;host.inert=false;manual=select.value='';job='';cache='';draw()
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
  function diagram(parent){
   const plot=el(parent,'div','sl-command-plot');
   const marks=db?.ref?.places||[],parts=marks.filter(x=>x.pos&&/^[MR]/.test(x.code));
   const figure=model&&typeof SLArmPlot!=='undefined'?SLArmPlot.shape(model,false,'slCommandOutline'):'';
   plot.innerHTML='<svg viewBox="-130 -111 1260 702" aria-hidden="true">'+
    '<defs><pattern id="sl-cm-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="currentColor" opacity=".34"/></pattern></defs>'+
    '<g fill="none" stroke="currentColor" opacity=".21"><path d="M-100 240H1100M500 -90V570" stroke-dasharray="8 11" stroke-width="2"/><ellipse cx="500" cy="240" rx="568" ry="289" stroke-dasharray="3 6"/><ellipse class="sl-ping" cx="500" cy="240" rx="534" ry="270" stroke-width="2"/></g>'+
    '<g class="sl-sectors">'+['M-72 341Q-134 240 -72 139','M1072 341Q1134 240 1072 139','M-16 401Q500 688 1016 401','M-16 79Q500 -208 1016 79'].map((d,i)=>'<path d="'+d+'" data-face="'+i+'"/>').join('')+'</g>'+
    (figure||'')+(figure?'<rect class="sl-pass" clip-path="url(#slCommandOutline)" x="0" y="0" width="54" height="480" fill="currentColor" opacity=".15"/>':'')+
    parts.map(x=>'<circle class="sl-post-dot" fill="currentColor" data-point="'+x.code+'" cx="'+x.pos[0]*10+'" cy="'+(100-x.pos[1])*4.8+'" r="12"/>').join('')+'</svg>';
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
    const node=el(plot,'span','sl-sector-num');node.dataset.index=i;
    el(node,'small','',t(cn,us));el(node,'b').dataset.read='quad'+i
   });
   const hull=el(plot,'span','sl-hull');el(hull,'small','',t('船体','HULL'));el(hull,'b').dataset.read='hull';
   const ttl=el(plot,'em','sl-ship-scan',parts.length?t('点选炮位','TURRETS ↗'):model?t('轮廓示意','HULL PROFILE'):t('仅显示护盾分区','SHIELD SECTORS'));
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
    fact(pane,'S'+slot.size+'   '+(gun?t(gun.zh||gun.name,gun.name):t('空挂点','Empty')),gun?safe(gun.dps)+' DPS':'—');
    if(gun)el(pane,'small','',SLArms.desc(gun,en())+'   ·   '+safe(gun.rpm)+' RPM')
   });
   if(known===a.guns.length)fact(pane,t('合计峰值','Peak total'),safe(total)+' DPS');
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
   const tube=/torpedo/i.test(mount+' '+rack);
   const labelRack=tube?t('鱼雷发射架','Torpedo rack'):t('导弹架','Missile rack');
   const spot=mount.toLowerCase();
   const side=/(?:left|_l$)/.test(spot)?t('左舷','Port'):/right|_r$/.test(spot)?t('右舷','Starboard'):'';
   const deck=/upper|top/.test(spot)?t('上层','Upper'):/lower/.test(spot)?t('下层','Lower'):'';
   el(pane,'h3','',[side,deck,labelRack+' '+(pickRack+1),size?'S'+size:''].filter(Boolean).join(' · '));
   const desc=el(pane,'small','',t('出厂弹药','Stock')+'  /  S'+base[1]+'  '+ammoTitle(key,base)+' × '+count);
   desc.title=rack||mount;
   const label=el(pane,'label','sl-station-choice',t('本机规划 · 同规格参考','Local plan · same size'));
   const s=el(label,'select');s.ariaLabel=t('弹药型号','Ordnance');
   for(const [id,it]of Object.entries(SLOrdnance.items)){
    if(id===key||base[1]&&it[1]===base[1]&&it[4]===base[4])s.add(new Option((id===key?'● ':'')+ammoTitle(id,it),id))
   }
   const loc='sl-ordnance-v1:'+normal(stockInfo[0])+':'+mount+':'+key;
   let choice=key;
   try{const saved=localStorage.getItem(loc);if([...s.options].some(x=>x.value===saved))choice=saved}catch{}
   const details=el(pane,'div'),flag=el(pane,'small','sl-muted');s.value=choice;
   function fill(){
    const q=SLOrdnance.items[s.value];details.replaceChildren();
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
    const action=el(right,'button','sl-scope',t('展开星图 ↗','Star map ↗'));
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
     const p=el(role?right:left,'div','sl-rack-list'+(role?'':' sl-tube-grid'));if(pickRack>=racks.length)pickRack=0;
     racks.forEach(([mount,rack,size,key,n],i)=>{
      const btn=el(p,'button','','#'+(i+1)+'  ·  S'+SLOrdnance.items[key][1]+' × '+n);
      if(!role){
       const side=/left|_l$/i.test(mount)?t('左舷','PORT'):/right|_r$/i.test(mount)?t('右舷','STBD'):'';
       const level=/upper/i.test(mount)?t('上层','UPPER'):/lower/i.test(mount)?t('下层','LOWER'):'';
       btn.replaceChildren();el(btn,'span','',('#0'+(i+1)+'  /  '+side+' '+level).trim());
       el(btn,'b','',ammoTitle(key,SLOrdnance.items[key])+'  × '+n);
       const cells=el(btn,'div','sl-tube-cells');for(let j=0;j<n;j++)el(cells,'i');
       if(racks.length===4&&side&&level){btn.style.gridColumn=mount.includes('left')?'1':'2';btn.style.gridRow=mount.includes('upper')?'1':'2'}
      }
      btn.title=mount;btn.setAttribute('aria-pressed',String(i===pickRack));btn.onclick=()=>{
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
    if(!role){const metrics=el(right,'div','sl-overview-list');stat(metrics,'hull','船体','Hull');stat(metrics,'shield','护盾','Shields');stat(metrics,'fuel','氢燃料','Hydrogen');stat(metrics,'qf','量子燃料','Quantum');
     el(right,'h3','',t('告警记录','Event history'));el(right,'div','sl-engine-log')}
   }
   if(!quiet&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&['orig','rsi','mrai'].includes(root.dataset.maker))
    for(const [i,v]of [left,right].entries())v.animate([{opacity:.28,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,delay:36*i,easing:'cubic-bezier(.2,.74,.22,1)',fill:'backwards'})
  }
  function paint(){
   const m=last,a=Engineering.inspect(m),map=m?.location?.map||{},p=db?.ref?.places||[],w=m?.weapons;
   const fields={
    hull:pct(m.defense?.hull),shield:pct(m.defense?.shield),speed:safe(m.flight?.speedMps)+' m/s',
    course:FlightStatus.heading(m.flight?.heading),fuel:pct(m.resources?.hydrogen??m.resources?.h2),qf:pct(m.resources?.qf),
    place:(!en()&&map.zh)||map.place||map.body||map.system||'—',dest:map.destination||m.quantum?.destinationName||'—',
    crew:db?p.filter(x=>x.code[0]==='M').length+' / '+p.filter(x=>x.code[0]==='R').length:'—',
    faults:a.every(x=>x.state==='unknown')?'—':String(a.filter(x=>x.level>1).length),
    hold:safe(m.ship?.cargoScu)+' SCU'
   };
   const quads=m.defense?.faces||[];
   for(const n of body.querySelectorAll('.sl-sector-num')){
    const i=Number(n.dataset.index),val=quads[i];
    n.hidden=!((quads.length===2||quads.length===4)&&i<quads.length);
    n.classList.toggle('sl-weak',Number.isFinite(val)&&val<=15);
    fields['quad'+i]=pct(val)
   }
   const key=JSON.stringify([fields,m.defense?.faces,a.map(r=>r.raw+':'+r.state),pages.engineering?.snapshot?.log?.length]);
   if(cache===key)return;cache=key;
   for(const n of body.querySelectorAll('[data-read]'))txt(n,fields[n.dataset.read]);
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
    const data=pages.engineering?.snapshot?.log||[];log.replaceChildren();
    for(const row of data.slice(0,4))fact(log,t(row.zh,row.en)||row.id||'—',label(row.state));
    if(!data.length)el(log,'small','',t('本次连接暂无记录','No events this session'))
   }
  }
  function update(m,k,still){
   quiet=!!still;last=m;
   const next=CrewStation.role(m),identity=m?.ship&&m?.flags?.hasVehicle&&CrewStation.seated(m)?[k,m.ship.nameEn||m.ship.name].join('/'):'';
   if(shipKey!==identity||actual!==next){
    seatMenu(identity?m.ship:null);shipKey=identity;actual=next;manual=dismissed=select.value='';displayKey='';chosen='';pickRack=0
   }
   choice.hidden=!identity||next==='gunner';
   const danger=FlightStatus.threat(m)||Number.isFinite(m?.defense?.hull)&&m.defense.hull<=10||
    m?.quantum?.state==='TRAVELING'&&Number.isFinite(m.quantum.etaSeconds)&&m.quantum.etaSeconds<=3;
   if(manual==='torpedo'&&!CrewStation.tubeConsole(m?.ship)){manual=select.value='';displayKey=''}
   let target=identity&&next!=='gunner'&&!danger&&(manual||(next!==dismissed&&group[next]&&next));
   if(!target){
    if(!root.hidden){root.hidden=true;if(next!=='gunner')host.inert=false}
    displayKey='';return false
   }
   const id=[identity,target,en(),manual].join('/');
   if(displayKey!==id){
    displayKey=id;job=target;sub=group[job];cache='';
    pages.hideMenu();host.inert=true;root.hidden=false;root.dataset.maker=k;root.dataset.quiet=String(quiet);
    const row=DeckIndex.identify(m.ship);model=row?DeckIndex.profile(row):null;db=SLArms.open(model);stockInfo=stock(row,m.ship);
    badge.innerHTML=CrewStation.badge(job,en());
    txt(name,Cockpit.shipName(m.ship));txt(hint,manual?t('席位预览','PREVIEW'):t('席位识别','DETECTED'));
    txt(info,t('未返回在位人数  ·  武备为本地预设','Occupancy unavailable  ·  Reference loadouts')+(stockInfo?'  /  CSG 5.0':''));
    plan.hidden=!row;build()
   }
   paint();return true
  }
  return {update}
 }
 return {mount,stock}
})();
