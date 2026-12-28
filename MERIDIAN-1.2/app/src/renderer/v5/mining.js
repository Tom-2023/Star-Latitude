// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const MinePanel=(()=>{
 const {heads,patches,headCN,patchCN,modules,record,preset}=MiningCore;
 const {points,locations}=AtlasData,sites=Object.keys(locations);
 const cities={'Aaron Halo':'亚伦光环','Yela Asteroid Belt':'耶拉小行星带','Akiro Cluster':'阿基罗星团','Hathor Caves':'哈索尔洞穴','Glaciem Ring':'冰环','Keeger Belt':'基格带','Breaker Stations Interior':'破碎站内部','Breaker Stations Large Geode':'破碎站大型晶洞'};
 const family=k=>k==='Yela Asteroid Belt'?'Crusader':locations[k]?.kind==='Planet'?k:locations[k]?.body||'';
 const groupLabel=k=>k.endsWith(' Star')?'独立矿带与特殊区域 / '+k:display(k);
 const labels={ship:'船采 SHIP',roc:'车采 ROC',hand:'手采 HAND'};
 const regional={pyro:'派罗',nyx:'尼克斯',stanton:'斯坦顿'};
 const display=k=>{
  const station=/^[A-Z]+-L\d+$/.test(k)&&points.find(p=>p.name.startsWith(k+' '));
  if(station)return window.StarDisplay?.en?station.name:station.zh+' / '+k;
  return [points.find(p=>p.name===k)?.zh||cities[k],k].filter(Boolean).join(' / ');
 };
 const number=(x,places=0)=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:places}):'—';
 const signed=x=>x>0?'+'+x:String(x);
 const pct=n=>Number.isFinite(n)?number(n,1)+'%':'超限';
 const hint=['未记录','未开电涌','灰区停滞','临近绿区','已进绿区'];
 const outcome={ok:'成功',boom:'炸矿',stall:'打不动'};
 const el=(tag,cl='',text='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n};
 const option=(s,v,t)=>{const o=el('option','',t);o.value=v;s.append(o)};
 const table=(names,rows)=>{
  const t=el('table'),r=t.createTHead().insertRow();for(const a of names)r.append(el('th','',a));
  const body=t.createTBody();
  for(const z of rows){const tr=body.insertRow();for(const a of z)tr.append(el('td','',a))}
  return t;
 };
 function mount(host, snapshot=typeof MiningSnapshot==='undefined'?null:MiningSnapshot){
  // Public source ships without a cached third-party mining table.
  if(!snapshot?.heads){
   let inner=null,last=[],loading=false;
   const status=Utility.popup(host,'mine-calc','采矿助手','MINING');
   const retry=document.createElement('button');
   retry.type='button';retry.textContent='同步资料 / Update';
   status.foot.append(retry);
   async function open(n=0){
    if(inner)return inner.open(n);
    if(loading)return;
    loading=true;retry.disabled=true;status.panel.hidden=false;
    status.body.textContent='正在核对采矿资料 / Checking reference data';
    try{
     const cached=await window.monitor?.miningData?.();
     const d=cached?.extraPower&&cached?.partResistance?cached:await window.monitor?.miningData?.(true);
     if(!d?.heads||!d.extraPower||!d.partResistance||!d.passive||!d.ore||d.version!=='5.0')throw Error('unavailable');
     const visible=!status.panel.hidden;status.panel.remove();
     inner=mount(host,d);if(last.length)inner.context(...last);if(visible)await inner.open(n);
    }catch{status.body.textContent='暂无可验证的资料。联网后请点同步资料。 / No verified mining reference available.'}
    finally{loading=false;retry.disabled=false}
   }
   retry.onclick=()=>open();
   return {open,context:(...args)=>{last=args;inner?.context(...args)},close:()=>inner?inner.close():status.close(),reference:()=>inner?.reference()};
  }
  const pop=Utility.popup(host,'mine-calc','采矿助手','MINING  /  5.0'),{panel,body,foot}=pop;
  const header=panel.querySelector('header');header.querySelector('button').textContent='返回 ×';
  const nav=el('nav','mc-tabs');body.before(nav);
  const pages=[],tabs=[];
  for(const [i,v] of ['矿石扫描','矿头配置','矿区丰度','实采记录'].entries()){
   const btn=el('button','',v);btn.dataset.tool=String(i);btn.onclick=()=>tab(i);tabs.push(btn);nav.append(btn);
   const p=el('section','mc-page');p.hidden=true;body.append(p);pages.push(p);
  }
  const [calc,fit,map,log]=pages;
  calc.classList.add('mc-screen-scan');fit.classList.add('mc-screen-fit');
  const form=(title,key,init,more='')=>'<label>'+title+'<input inputmode="decimal" autocomplete="off" maxlength="11" data-f="'+key+'" value="'+init+'" placeholder="'+more+'"></label>';
  const sel=(title,key)=>'<label>'+title+'<select data-f="'+key+'"></select></label>';
  const q=s=>panel.querySelector(s),input=k=>q('[data-f="'+k+'"]');
  const laserNames=heads.map((n,i)=>headCN[i]+' / '+n);
  const patchNames=patches.map((n,i)=>patchCN[i]+' / '+(i?n:'None'));
  calc.innerHTML='<div class="mc-logbar mc-identity"></div><div class="mc-fields">'+form('质量 MASS · kg','mass','','扫描值')+form('抗性 RES · %','res','','0–100')+form('不稳定 INST','inst','','扫描值')+sel('扫描时已生效','scan')+sel('贴片 GADGET','patch')+sel('矿头 LASER','head')+'</div><div class="mc-limit-scan"></div><div class="mc-tip"></div><details class="mc-details"><summary>对比贴片方案 / GADGETS</summary><div class="mc-chart"></div></details>';
  fit.innerHTML='<div class="mc-config"><div class="mc-plan">'+sel('配装船型　SHIP','fitShip')+'<span></span></div><div class="mc-presets">'+sel('船型预设 PRESET','id')+
   '<label>预设名称 NAME<input type="text" data-f="presetName" placeholder="输入名称" maxlength="24" autocomplete="off"></label>'+
   '<button class="mc-copy">另存为</button><button class="mc-store">保存预设</button><button class="mc-drop" type="button" disabled>删除</button></div>'+
   '<div class="mc-mounts" role="group" aria-label="矿位" hidden></div>'+sel('选择矿头 LASER','fithead')+
   '</div><div class="mc-fittings"></div><div class="mc-res-tools">'+form('扫描抗性 RES · %','simres','','0–100')+sel('扫描时已生效','simscan')+'</div><div class="mc-explain"></div><details class="mc-details"><summary>手调功率与矿头表 / SPECS</summary><div class="mc-fields">'+form('矿头满功率 W','w','')+form('矿头抗性 ±%','mod','')+form('制作功率 ±%','buff','0')+'</div><div class="mc-specs"></div></details>';
  const scanLine=el('span'),scanMounts=el('div','mc-mounts');
  scanMounts.setAttribute('role','group');scanMounts.setAttribute('aria-label','矿位');
  q('.mc-identity').append(scanLine,scanMounts);
    map.innerHTML='<div class="mc-filters">'+sel('星系 SYSTEM','system')+sel('行星 BODY','body')+sel('矿点 SITE','region')+sel('采集方式 METHOD','method')+sel('按矿找地点 ORE','find')+'</div><div class="mc-map"></div>';
  log.innerHTML='<div class="mc-logbar"></div><div class="mc-fields">'+sel('主矿 ORE','ore')+form('单块含量 %','grade','','选填')+'<div class="mc-person">'+sel('操作人数 CREW','people')+form('自定义人数','custom','','1–999')+'</div>'+sel('本矿头开电涌数','boost')+form('实测最高激光 %','peak','','选填')+sel('启用时机','stage')+'</div><div class="mc-save"><button data-result="ok">碎矿成功</button><button data-result="boom">炸矿</button><button data-result="stall">打不动</button><button class="mc-undo">撤销</button></div><div role="status" class="mc-feedback"></div><div class="mc-stats"></div><details class="mc-details"><summary>实采明细 / LOG</summary><div class="mc-records"></div></details>';
  const tip=q('.mc-tip'),chart=q('.mc-chart'),explain=q('.mc-explain'),specs=q('.mc-specs'),where=q('.mc-map'),feedback=q('.mc-feedback'),stats=q('.mc-stats');
  const status=el('span'),action=el('button','mc-action'),update=el('button','mc-refresh','更新资料');
  status.setAttribute('role','status');
  foot.append(status,update,action);
  const mineral=s=>Operations.mineral(s);
  for(const k of ['head','fithead'])laserNames.forEach((n,i)=>option(input(k),i,n));
  patchNames.forEach((n,i)=>option(input('patch'),i,n));
  for(const [n,v] of [[0,'都未生效'],[2,'仅矿头'],[3,'仅贴片'],[1,'矿头和贴片'],[4,'最终抗性']])for(const k of ['scan','simscan'])option(input(k),n,v);
  option(input('system'),'','全部星系 / ALL');
  for(const k of ['stanton','pyro','nyx'])option(input('system'),k,regional[k]+' / '+k.toUpperCase());
  function scoped(){return sites.filter(k=>(!input('system').value||input('system').value===locations[k].system)&&(!input('body').value||input('body').value===family(k)))}
  function scope(k='',reset=false){
   if(k)input('system').value=locations[k].system;
   const sys=input('system').value,prior=reset?'':input('body').value;
   input('body').replaceChildren();option(input('body'),'','全部行星 / ALL');
   const groups=[...new Set(sites.filter(a=>!sys||locations[a].system===sys).map(family))].sort();
   for(const group of groups)option(input('body'),group,groupLabel(group));
   input('body').value=k?family(k):groups.includes(prior)?prior:'';
   input('region').replaceChildren();option(input('region'),'','全部矿点 / ALL');
   for(const name of scoped())option(input('region'),name,display(name));
   input('region').value=k;
   if(input('method').value)oreMenus()
  }
  scope();
  for(const [k,v] of Object.entries(labels))option(input('method'),k,v);
  function oreMenus(){
   const method=input('method').value,site=input('region').value;
   const scopedNames=site?MiningCore.oresFor(locations,method,[site]):MiningCore.oresFor(locations,method,scoped());
   let cleared=false;
   for(const key of ['find','ore']){
    const names=scopedNames;
    const s=input(key),old=s.value;
    const signature=[method,...names].join('/');
    if(s.dataset.oreScope===signature)continue;
    s.dataset.oreScope=signature;
    s.replaceChildren();option(s,'',!names.length?'无匹配矿种':key==='find'?'全部矿种':'未指定');
    for(const name of names)option(s,name,mineral(name));
    s.disabled=names.length===0;
    if(old&&names.includes(old))s.value=old;
    else if(old){cleared=true;if(key==='ore')input('grade').value=''}
   }
   if(cleared)stamp='已清除不适用矿种';
   return cleared;
  }
  oreMenus();
  hint.forEach((v,i)=>option(input('stage'),i,v));
  for(let i=1;i<=6;i++)option(input('people'),i,i+' 人');
  let db=snapshot,page=0,rows=[],demo=false,source='',region='',pinned=false,search='',saving=false,refreshing=false,stamp='',calcResult=null;
  const value=k=>input(k).value;
  const num=k=>{const s=value(k).trim().replaceAll(',','').replace(/[%％]$/,'');return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)?Number(s):NaN};

  option(input('people'),-1,'自定义…');input('custom').parentElement.hidden=true;
  let hull='',origin='待确认',configs=[],manual=false,changedGear=false,matched=[],restored=false;
  const plans=MiningCore.plannedHulls(),shipChoice=input('fitShip')
  let planned=null,actual='',lastModel=null,lastRegion='',observing=false,draftBank=new Map()
  const bankKey=()=> (demo?'demo:':'live:')+hull
  const saveDraft=()=>{
   if(!changedGear||!hull||saving)return
   const current=configKey()
   if(current)draftBank.set(bankKey(),current)
  }
  function setChoices(m,live){
   actual=live;planned=null
   shipChoice.replaceChildren()
   const name=m.ship?.nameZh||m.ship?.nameEn||m.ship?.name||live||'—'
   option(shipChoice,'',loc('本船 · ','Current · ')+name)
   for(const x of plans)if(x.key!==live)option(shipChoice,x.key,x.zh+' / '+x.name)
   if(!demo&&!plans.some(x=>x.key===live)&&live){
    let prev
    try{prev=localStorage.getItem('sl-miner-for-'+live)}catch{}
    planned=plans.find(x=>x.key===prev)||null
   }
   shipChoice.value=planned?.key||''
  }
  shipChoice.addEventListener('change',()=>{
   if(saving||!lastModel){shipChoice.value=planned?.key||'';return}
   const next=plans.find(x=>x.key===shipChoice.value)||null
   if(next===planned)return
   saveDraft();planned=next
   if(!demo&&actual)try{localStorage.setItem('sl-miner-for-'+actual,planned?.key||'')}catch{}
   context(lastModel,lastRegion)
  })
  let rig=[],selected=0,nextId=1,defaultHead=2,revision=0,epoch=0;
  // Slot selection edits one fit. Beam selection is independent, including
  // simultaneous port and starboard operation without the central laser.
  let team=false,beams=7;
  const simulators=[fit,calc].map((owner,index)=>{
   const bar=el('div','mc-pilot-mode'),mode=el('div','mc-pilot-switch');
   mode.setAttribute('role','group');mode.setAttribute('aria-label',locate('操控模式','Crew mode'));
   for(const [k,label] of [[false,locate('单人操控','Solo')],[true,locate('多人操控','Crew')]]){
    const b=el('button','',label);b.type='button';b.dataset.crew=String(k);
    b.onclick=()=>{
     if(saving||team===k)return;
     team=k;changedGear=true;stamp='';origin=loc('未保存','Unsaved');render()
    };mode.append(b)
   }
   const grid=el('div','mc-beams');
   for(const j of [1,0,2]){
    const b=el('button');b.type='button';b.dataset.beam=String(j);
    b.onclick=()=>{
     if(saving||!team)return;
     const next=beams^(1<<j);
     if(!next){stamp=loc('请至少保留一束激光','Select at least one beam');note();return}
     beams=next;changedGear=true;stamp='';origin=loc('未保存','Unsaved');render()
    };
    grid.append(b)
   }
   bar.append(mode,grid);bar.hidden=true;
   const slots=index?scanMounts:q('.mc-config .mc-mounts');
   slots.before(bar);return {bar,mode,grid,owner}
  });
  function locate(a,b){return window.StarDisplay?.en?b:a}
  const maskNames=bits=>[1,0,2].filter(n=>bits&(1<<n)).map(mountName).join(' + ');
  function modeUI(idx){
   const {bar,mode,grid,owner}=simulators[idx];
   bar.hidden=rig.length!==3;grid.hidden=!team;
   owner.dataset.crew=String(team);
   if(bar.hidden)return;
   for(const button of mode.children)button.setAttribute('aria-pressed',String(button.dataset.crew===String(team)));
   for(const button of grid.children){
    const n=Number(button.dataset.beam),on=!!(beams&(1<<n));
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',loc('参与合采 · ','Include beam · ')+mountName(n));
    button.textContent=(on?'✓ ':'＋ ')+mountName(n)
   }
  }
  function rigNow(){return rig.map((slot,n)=>n===selected?slotDraft():slot)}
  function restoreSwitches(item){
   for(const [n,slot] of rig.entries()){
    slot.enabled=slot.parts.map((p,k)=>MiningCore.active(p)&&!!(item?.simSlots?.[n]&(1<<k)));
    const [w,r,len]=db.heads[slot.head];
    if(!slot.custom){slot.w=w;slot.mod=r}
    slot.parts=Array.from({length:len},(_,k)=>slot.parts[k]||0)
   }
   team=rig.length===3&&item?.crew===true;beams=rig.length===3?item?.beams||7:1
  }
  const mountName=n=>loc(['中央','左舷','右舷'][n],['Centre','Port','Starboard'][n]);
  const partList=()=>[...q('.mc-fittings').querySelectorAll('select')].map(e=>Number(e.value));
  const partsFor=()=>db.heads[num('head')][2];
  function boostNumbers(){
   const before=num('boost')||0,s=input('boost'),n=partList().filter(j=>j===1).length;s.replaceChildren();
   for(let j=0;j<=n;j++)option(s,j,n?j+' 枚':'未装电涌');
   s.value=Math.min(n,before);
  }
  function presets(id){
   const s=input('id');s.replaceChildren();
   for(const item of configs){
    option(s,item.id,String(item.id).padStart(2,'0')+' · '+(item.name||heads[item.head])+(item.crew?loc(' · 多人',' · Crew'):''));
    s.lastElementChild.translate=false
   }
   nextId=Array.from({length:99},(_,i)=>i+1).find(i=>!configs.some(c=>c.id===i));
   if(nextId)option(s,nextId,'＋ 新建预设 '+nextId);
   s.value=id||configs[0]?.id||nextId
  }
  function loadHead(id,config=null){
   input('fithead').value=input('head').value=id;
   const [w,r,n]=db.heads[id];manual=!!config?.custom;
   input('w').value=manual?config.w:w;input('mod').value=manual?config.mod:r;input('buff').value=config?.buff||0;
   const list=q('.mc-fittings');list.replaceChildren();
   for(let i=0;i<n;i++){
    const label=el('label','','附件 '+(i+1)+' / SLOT '+(i+1)),s=el('select');s.dataset.component=i;
    modules.forEach((z,j)=>option(s,j,z));s.value=config?.parts?.[i]||0;
    const line=el('div'),toggle=el('label','mc-check'),sim=el('input');
    sim.type='checkbox';sim.dataset.sim=String(i);sim.checked=config?.enabled?.[i]===true;toggle.hidden=!MiningCore.active(Number(s.value));
    toggle.append(sim,'模拟激活 / TEST');label.append(s);line.append(label,toggle);list.append(line);
   }
   if(n===0)list.append(el('span','','此矿头无附件槽 / NO SLOTS'));
   input('boost').value=0;boostNumbers()
  }
  const slotDraft=()=>({head:num('head'),parts:partList(),w:num('w'),mod:num('mod'),buff:num('buff'),custom:manual,enabled:sim()});
  function blankSlot(head){
   const [w,mod,n]=db.heads[head];return {head,parts:Array(n).fill(0),w,mod,buff:0,custom:false}
  }
  function showRig(item){
   // No mount identifiers in the weapons feed. Never assign differing heads by array order.
   const multi=MiningCore.stationCount(hull)===3;
   const detected=matched.length&&matched.every(a=>a===matched[0])&&(!multi||matched.length===3);
   const initial=detected?matched[0]:defaultHead;
   rig=[item?MiningCore.mount(item):blankSlot(initial)];
   if(multi)rig.push(...(item?.wings?.map(MiningCore.mount)||[blankSlot(initial),blankSlot(initial)]));
   restoreSwitches(item);
   selected=multi?item?.selected||0:0;
   revision=item?.rev||0;
   input('presetName').value=item?.name||'';
   loadHead(rig[selected].head,rig[selected]);
   if(item)origin=multi&&!item.wings?loc('原预设在中央，两侧请核对','Legacy fit at centre · check both sides'):'预设 '+item.id;
   else origin=detected?'接口矿头 · 配件待填':multi?loc('三矿位 · 请按实船配置','Three lasers · set each mount'):'待核对 · 手选矿头'
  }
  function switchMount(n){
   if(saving||selected===n||!rig[n])return;
   const current=slotDraft();
   if(!MiningCore.mount(current)){stamp=loc('请先检查当前矿头数值','Check current laser settings');note();return}
   rig[selected]=current;selected=n;changedGear=true;origin=loc('未保存','Unsaved');
   loadHead(rig[n].head,rig[n]);stamp='';render()
  }
  function drawMounts(group){
   group.hidden=rig.length!==3;
   if(group.hidden)return;
   if(!group.childElementCount)for(const n of [1,0,2]){
    const b=el('button');b.dataset.mount=n;b.type='button';b.onclick=()=>switchMount(n);
    b.append(el('strong'),el('small'));group.append(b)
   }
   for(const b of group.children){
    const n=Number(b.dataset.mount),i=n===selected?slotDraft():rig[n];
    const w=MiningCore.fitted(db,i,i.parts)?.nominal;
    b.firstChild.textContent=mountName(n)+' · '+loc(headCN[i.head],heads[i.head]);
    b.lastChild.textContent=team?(!((1<<n)&beams)?loc('不参与','Standby'):watts(w)):watts(w);
    b.dataset.firing=team?(beams&(1<<n)?'yes':'no'):'solo'
    b.title=laserNames[i.head]+' · '+watts(w);
    b.setAttribute('aria-label',loc('编辑','Edit ')+mountName(n)+' · '+b.title+' · '+b.lastChild.textContent);
    b.setAttribute('aria-pressed',String(n===selected));b.disabled=saving
   }
  }
  function read(){
   const result={hull,fit:partList().join(','),slots:partsFor()};
   for(const k of ['mass','res','inst','scan','head','patch','w','mod','buff','people','boost','stage'])result[k]=num(k);
   if(result.people===-1)result.people=num('custom');
   for(const k of ['grade','peak'])result[k]=value(k).trim()?num(k):null;
   result.method=value('method');result.ore=value('ore');result.site=value('region');return result
  }
  function tab(n){
   page=n;body.scrollTop=0;stamp='';
   pages.forEach((p,i)=>{p.hidden=i!==n;tabs[i].setAttribute('aria-pressed',String(i===n))});render()
  }
  function note(){
   const updated=new Date(db.at).toLocaleString('sv-SE').slice(0,16);
   shipChoice.disabled=saving
   panel.dataset.planning=String(!!planned)
   q('.mc-plan span').textContent=planned?loc('仅配装规划','Planning only'):loc('本船配装','Current ship')
   status.textContent=stamp||[origin+' · 手输扫描值',source+' · '+origin,'SCMINER '+db.version+' · '+updated+(db.hosts?'':loc(' · 待更新',' · Update needed')),demo?'预览 · 记录仅本次有效':'记录保存在电脑上'][page];
   update.hidden=demo||![1,2].includes(page)||!window.monitor?.miningData;
   action.textContent=['实采记录 ↗︎','返回扫描','返回扫描','下一块'][page];
    action.onclick=()=>{if(page===3){for(const k of ['mass','res','simres','inst','grade','peak'])input(k).value='';input('stage').value='0';input('boost').value=0;input('scan').value=input('simscan').value='0';for(const item of panel.querySelectorAll('[data-sim]'))item.checked=false;for(const slot of rig)delete slot.enabled;feedback.textContent=''}tab(page===0?3:0)};
  }
  const sim=()=>[...q('.mc-fittings').querySelectorAll('input[data-sim]')].map(b=>b.checked);
  const calcW=i=>MiningCore.fitted(db,i,partList(),sim());
  const watts=v=>Number.isFinite(v)?number(v,2)+' W':'—';
  const line=i=>laserNames[i.head]+' · '+watts(calcW(i)?.nominal)+' · '+i.slots+' 槽';
  const loc=(zh,en)=>window.StarDisplay?.en?en:zh;
  function groupLimits(i){
   const ore=value('res').trim()?i:{...i,res:0},rows=rigNow();
   const trial=MiningCore.combined(db,ore,rows,beams),wrap=el('div','mc-limit mc-team');
   const h=el('div','mc-limit-head',loc('合采估算　','Group estimate　')+maskNames(beams));
   wrap.append(h);
   if(!trial?.active){wrap.append(el('p','',loc('请核对所选矿头、配件和抗性（0–100%）','Check selected lasers, modules and resistance (0–100%)')));return wrap}
   const totals=el('div','mc-mass-values');
   for(const [label,tag,w,lim] of [[loc('常驻','Fitted'),'fitted',trial.nominalW,trial.nominal],[loc('激活后','Active'),'active',trial.activeW,trial.checked&&trial.active]]){
    if(!lim)continue;
    const cell=el('div'),value=el('b','',watts(w)),mass=el('b','','≈ '+number(lim.kg)+' kg');
    value.dataset.watts=tag;mass.dataset.limit=tag;mass.dataset.kg=lim.kg;
    cell.append(el('small','',label+' · '+loc('抗性 ','RES ')+number(lim.resistance,2)+'%'),value,mass);totals.append(cell)
   }
   wrap.append(totals);
   if(!value('res').trim())wrap.append(el('p','',loc('未填抗性，仅显示零抗性理论上限。','Enter a resistance. Showing ideal zero-resistance limits.')));
   else if(i.mass>0&&i.mass<=1e8){
    const delta=trial.active.kg-i.mass,viable=delta>=0;
    const left=el('div','mc-outcome',(viable?loc('估算余量 ','Headroom '):loc('超出估算 ','Over limit '))+number(Math.abs(delta),2)+' kg');
    left.dataset.over=String(!viable);wrap.append(left);
    const best=MiningCore.smallestSet(db,i,rows,beams);
    if(best)wrap.append(el('p','mc-crew-est',loc('所选矿位至少 ','Minimum ')+best.count+loc(' 席　',' seats · ')+maskNames(best.mask)))
   }
   if([1,2,4].includes(i.scan))wrap.append(el('p','',loc('扫描值已含激光效果。切换矿位组合后请重填抗性。','This scan includes beam effects. Rescan after changing beams.')));
   const summary=el('div','mc-beam-list');
   for(const n of [1,0,2]){
    if(!(beams&(1<<n)))continue;
    const a=rows[n],z=MiningCore.fitted(db,a,a.parts,a.enabled);
    const details=a.parts.map((p,k)=>p&&(!MiningCore.active(p)||a.enabled?.[k])?modules[p].split(' / ')[window.StarDisplay?.en?1:0]||modules[p]:'').filter(Boolean);
    const row=el('div');row.append(el('span','',mountName(n)+' · '+loc(headCN[a.head],heads[a.head])),el('b','',watts(z?.withActive)));
    if(details.length)row.append(el('small','',details.join(' + ')));
    summary.append(row)
   }
   wrap.append(summary);
   const why=el('details','mc-why');why.open=showRule;
   why.ontoggle=()=>{if(why.isConnected)showRule=why.open};
   why.append(el('summary','',loc('计算条件与来源','Assumptions & sources')),
    el('p','',loc('同一矿石、满功率同时命中。各矿头按自己的配件与模拟激活状态计算后相加，修正抗性逐束乘算，贴片只计一次。质量 ≈ 合计功率 × 5 × (1 − 有效抗性)。','All selected lasers on one rock at full power. Sum fitted watts, multiply resistance modifiers per beam, apply one gadget. Mass ≈ power × 5 × (1 − effective resistance).')),
    el('p','',loc('仅作配装推算。未测实际功率、距离或激活时长。已包含矿头的扫描值不推算最少矿位。','Estimate only. No live power, range or uptime. A scan including lasers cannot predict other combinations.')),
    el('p','','SCMINER 5.0 · Citadel SC · ryden54'));
   wrap.append(why);return wrap
  }
  function limits(i){
   if(team)return groupLimits(i);
   const empty=value('res').trim()==='';
   // Empty input is only a theoretical zero-resistance ceiling. A wrong value has no output.
   const trial=MiningCore.fracture(db,empty?{...i,res:0}:i,partList(),sim());
   const summary=el('div','mc-limit');
   const heading=el('div','mc-limit-head',loc('单矿头可碎质量估算','Single-head fracture estimate'));
   summary.append(heading);
   if(!trial||!trial.active){
    summary.append(el('p','',loc('核对抗性（0–100%）、功率和附件资料。','Check resistance (0–100%), power and module data.')));return summary
   }
   const cells=el('div','mc-mass-values');
   function show(v,tag,title){
    if(!v)return;
    const slot=el('div'),caption=el('small','',title+' · '+loc('抗性 ','RES ')+number(v.resistance,2)+'%');
    const mass=el('b','','≈ '+number(v.kg)+' kg');mass.dataset.limit=tag;
    slot.append(caption,mass);cells.append(slot)
   }
   show(trial.nominal,'fitted',loc('常驻','Fitted'));
   if(trial.checked)show(trial.active,'active',loc('激活后','Active'));
   summary.append(cells);
   const message=empty?loc('未填抗性，仅显示零抗性理论上限。','No scan yet. Ideal ceiling at 0% resistance.'):
    i.scan===4?loc('已填最终抗性，不重复减抗。','Using the final resistance as entered.'):
    loc('已按扫描状态计入未生效的修正。','Only modifiers missing from the scan are applied.');
   summary.append(el('p','',message));
   if(!empty&&i.mass>0&&Number.isFinite(i.mass)&&i.mass<=1e8){
    const names=[loc('常驻','Fitted'),loc('激活后','Active')];
    const entries=[trial.nominal,trial.checked?trial.active:null].map((x,j)=>{
     const seats=MiningCore.stations(i.mass,x);
     return seats?names[j]+' ≈ '+number(seats)+loc(' 席',' seats'):null
    }).filter(Boolean);
    if(entries.length){
     const needed=el('div','mc-crew-est',loc('同配矿位估算','Equivalent stations')+'　'+entries.join('　/　'));
     needed.dataset.crewEstimate='';summary.append(needed)
    }
    const rem=Math.trunc(trial.active.kg-i.mass);
    const text=rem<0?loc('超过估算上限 ','Above estimate by '):loc('低于估算上限 ','Estimated headroom ');
    summary.append(el('span','mc-cap-note',text+number(Math.abs(rem))+' kg'))
   }
   const why=el('details','mc-why');why.open=showRule;
   why.ontoggle=()=>{if(why.isConnected)showRule=why.open};
   why.append(el('summary','',loc('计算条件与来源','Assumptions & sources')),
    el('p','',loc('社区经验式　满档功率 × 5 ×（1 − 有效抗性）。按勾选附件同时生效、逐项乘算估计。扫描值已包含激活效果时选「最终抗性」。','Community rule　Full power × 5 × (1 − effective resistance). Selected modifiers multiply during their overlap. For a fully active scan choose Final resistance.')),
    el('p','',loc('仅供船采裂解参考。距离、激光命中、不稳定性和电涌持续时间均会影响实操。不能保证成功。','Ship mining only. Range, instability, hit accuracy and burst duration can change the outcome.')),
    el('p','',loc('矿位按相同装配、相同有效抗性、每人一束满功率激光折算。质量除以单头可碎质量，向上取整。未计多束减抗叠加、驾驶员或船上实际席位。','Same fit and effective resistance per full-power beam. Divide mass by one beam’s ceiling and round up. No extra resistance stacking, pilot or seat capacity assumed.')),
    el('p','','SCMINER 5.0 · Citadel SC · ryden54'));
   summary.append(why);return summary
  }
  let showRule=false;
  function scanning(i){
   modeUI(1);
   q('.mc-limit-scan').replaceChildren(limits(i));
   scanLine.textContent=source+'　'+(team?loc('合采 · 点下方矿位调整矿头','Select a station to edit its laser'):line(i));drawMounts(scanMounts);
   const p=db.patches[i.patch-1];
   tip.textContent=p?patchNames[i.patch]+'　抗性 '+signed(p[0])+'%　不稳定 '+signed(p[1])+'%　绿区宽度 '+signed(p[2])+'%':'按扫描当时的状态填写。游戏未公开精确碎矿公式，请按游戏充能条操作。';
   chart.replaceChildren(table(['贴片方案 / GADGET','抗性','不稳定','绿区宽度'],db.patches.map(([m,j,g],k)=>[patchNames[k+1],signed(m)+'%',signed(j)+'%',signed(g)+'%'])));
  }
  function equipmentPage(i){
   modeUI(0);
   drawMounts(q('.mc-config .mc-mounts'));
   input('fithead').parentElement.firstChild.nodeValue=rig.length===3?loc('正在编辑 · ','Editing · ')+mountName(selected):loc('选择矿头 LASER','Laser');
   const [b,r,j,t,c]=db.surge,parts=partList();
   const z=calcW(i),active=parts.some(MiningCore.active),recalc=sim();
   const preview=el('div','mc-wattage');
   for(const [caption,n,tag] of [['配置基准 / BASE',z?.base,'base'],['装配额定 / FITTED',z?.nominal,'fitted'],...(active?[['激活后 / ACTIVE',z?.withActive,'burst']]:[])]){
    const box=el('span'),value=el('b','',watts(n));value.dataset.watts=tag;
    box.append(el('small','',caption),value);preview.append(box)
   }
   if(team)explain.replaceChildren(limits(i));else explain.replaceChildren(preview,limits(i));
   const details=[];
   for(const [k,id] of parts.entries()){
    const s=q('[data-sim="'+k+'"]');
    s.parentElement.hidden=!MiningCore.active(id);
    if(!id)continue;
    const mod=z?.mods[k],pct=Number.isFinite(mod)?signed(mod)+'%':'等待资料';
    const applied=!MiningCore.active(id)||recalc[k];
    const green=id>=2&&id<=19?db.passive[id-2][1]:null;
    details.push(modules[id]+'　'+pct+(green?'　绿区 '+signed(green)+'%':'')+(applied?'':'　· OFF'))
   }
   if(!team)explain.append(el('p','',details.length?details.join('　 /　 '):'按实船选择附件，无自动配件清单。中文名含用途译名。'));
   if(parts.includes(1))explain.append(el('p','','电涌 / Surge × '+parts.filter(a=>a===1).length+'　抗性 '+r+'%　不稳定 +'+j+'%　'+t+' 秒 · '+c+' 次/枚'));
   if(!team)explain.append(el('p','mc-basis',window.StarDisplay?.en?'SCMINER · Rated power at full throttle. Active modules use the checked slots only. No live beam reading.':'SCMINER · 按满档配置计算，非实测。主动附件仅计入勾选的模拟效果。'));
   specs.replaceChildren(table(['矿头 / HEAD','功率 W','抗性','槽位','绿区'],db.heads.map(([w,r,n,g],j)=>[laserNames[j],w,signed(r)+'%',n,signed(g)+'%'])));
   q('.mc-store').disabled=saving||!hull;
   q('.mc-drop').disabled=saving||!hull||!configs.some(c=>c.id===num('id')&&(c.rev||0)===revision);
   q('.mc-drop').textContent=loc('删除','Delete');
   q('.mc-copy').disabled=saving||!hull||!nextId||num('id')===nextId;
  }
  function area(i){
   const m=value('method'),find=value('find');
   where.replaceChildren();
   const controls=el('div','mc-rock-scope');
   const change=(label,fn)=>{
    const b=el('button','',label);b.onclick=()=>{stamp='';fn();body.scrollTop=0;render()};controls.append(b);
   };
   if(region&&i.site!==region)change(loc('当前位置','Current site'),()=>{pinned=false;scope(region)});
   if(i.site&&value('body'))change(loc('查周边','Nearby'),()=>{pinned=true;scope()});
   if(value('system')||value('body')||i.site)change(loc('全部矿区','All regions'),()=>{pinned=true;input('system').value='';scope('',true)});
   if(find)change(loc('全部矿种','All ores'),()=>{input('find').value=''});
   if(controls.childElementCount)where.append(controls);
   const data=[];
   const selected=i.site?[i.site]:scoped();
   for(const k of selected){
    if(!k)continue;
    const minerals=locations[k]?.[m]||[];
    minerals.forEach((name,j)=>{if(!find||name===find)data.push({name,k,a:db.ore?.[k]?.[m]?.[j],target:m==='ship'?MiningCore.rockTarget(db,k,name):null})})
   }
   data.sort((a,b)=>(b.a??-1)-(a.a??-1));
   if(!data.length){where.append(el('p','','未收录对应矿种，请切换采集方式或区域。'));return}
   if(!i.site&&!find){
    const names=[...new Set(data.map(z=>z.name))],count=new Set(data.map(z=>z.k)).size;
    const title=el('div','mc-subhead',[regional[value('system')]||'全部星系',value('body')?groupLabel(value('body')):'',count+' 个矿点',names.length+' 种矿'].filter(Boolean).join(' · '));
    const entries=names.map(n=>{
     const hits=data.filter(z=>z.name===n),a=hits.map(z=>z.a).filter(Number.isFinite);
     const range=a.length?(Math.min(...a)===Math.max(...a)?pct(a[0]):number(Math.min(...a),1)+'–'+pct(Math.max(...a))):'依地形';
     return [mineral(n),hits.length+' / '+count,range,loc('看分布','View')+' ↗︎']
    });
    const t=table(['矿种 / ORE','覆盖点','丰度区间',loc('所在区域','Locations')],entries);
    Array.from(t.tBodies[0].rows).forEach((row,j)=>{const cell=row.cells[3];const b=el('button','',cell.textContent);cell.replaceChildren(b);b.onclick=()=>{pinned=true;input('find').value=names[j];stamp='';body.scrollTop=0;render()}});
    where.append(title,t,el('p','mc-muted','仅统计该方式有资料的矿点。覆盖点为出现该矿的地点数，区间取已公布数值，不把百分比相加。'));return
   }
   const title=el('div','mc-subhead',find?mineral(find)+'　/　'+labels[m]:display(i.site)+'　/　'+labels[m]);
   where.append(title);
   if(m==='ship'&&!db.hosts)where.append(el('p','mc-muted',loc('旧矿表未记录伴生矿。请点下方更新。','Update for host rock information.')));
   const types=m==='ship'&&db.hosts?[false,true]:[null];
   for(const secondary of types){
    const items=data.filter(d=>secondary===null||d.target?.secondary===secondary);
    if(!items.length)continue;
    if(secondary!==null)where.append(el('div','mc-rock-type',secondary?loc('伴生矿 · 扫描下方标注的主矿岩','Byproducts · scan the host rock'):loc('独立矿岩','Primary rocks')));
    const grid=el('div','mc-oregrid');
    for(const {name,k,a,target} of items){
    const item=el('button','mc-rock'),meter=el('meter');meter.max=100;meter.low=0;meter.high=100;
    item.dataset.site=k;item.dataset.ore=name;
    meter.value=a||0;meter.hidden=!Number.isFinite(a);
    item.append(el('span','',find?display(k):mineral(name)),el('b','',Number.isFinite(a)?pct(a):'依地形'));
    if(target){
     const row=target.rocks.map(({name:rock,rs})=>{
      const label=secondary||find?loc((AtlasData.language[rock]||rock)+'矿岩',rock):'';
      return [label,rs?'RS '+rs:loc('信号待同步','RS pending')].filter(Boolean).join(' · ');
     }).join(' / ');
     item.append(el('small','mc-host-rock',row));
    }
    item.append(meter);
    item.setAttribute('aria-pressed',String(i.site===k&&i.ore===name));
    item.onclick=()=>{scope(k);input('ore').value=name;input('find').value=name;pinned=true;stamp='已选 '+mineral(name)+' · '+k;body.scrollTop=0;render()};
    grid.append(item);
    }
    where.append(grid);
   }
   where.append(el('p','mc-muted',loc('百分比表示区域丰度，伴生矿沿用主矿岩的丰度。单块含量须扫描确认。点矿种可带入记录。','Regional abundance includes the host rock for byproducts. Scan for actual composition. Tap to log.')));
   if(m==='ship'&&db.signaturesAt&&db.signaturesAt!==db.at)where.append(el('p','mc-muted',loc('信号缓存 ','Cached RS ')+new Date(db.signaturesAt).toLocaleString('sv-SE').slice(0,16)));
   const samples=rows.filter(r=>r.site===i.site&&r.grade!=null&&r.ore&&(!r.method||r.method===m)&&locations[i.site]?.[m]?.includes(r.ore));
   const names=[...new Set(samples.map(r=>r.ore))];
   if(names.length&&!find)where.append(table(['本地实采','记录数','已填单块均值'],names.map(n=>{
    const a=samples.filter(r=>r.ore===n);return [mineral(n),a.length,pct(a.reduce((s,r)=>s+r.grade,0)/a.length)]
   })));
  }

  function journal(i){
   const ok=MiningCore.valid(i),surges=partList().filter(a=>a===1).length;
   log.querySelector('.mc-logbar').textContent=labels[i.method]+'　'+(i.site?display(i.site):'未选地点')+'　'+(ok?number(i.mass,2)+' kg · '+heads[i.head]+' · 已选电涌 '+surges+' 枚':'请先在矿石扫描页填质量、抗性、不稳定性');
   const readOnly=!!planned||!observing&&!demo
   if(readOnly)log.querySelector('.mc-logbar').textContent=loc('仅查阅 · 请切回本船并进入采矿模式后记录','Read only · return to the active ship in mining mode to log a rock')
   q('.mc-undo').disabled=readOnly||!rows.length||saving;
   for(const b of q('.mc-save').querySelectorAll('[data-result]'))b.disabled=readOnly||!ok||saving;
   const same=rows.filter(r=>(!r.method||r.method===i.method)&&r.hull===hull&&r.head===i.head&&r.fit===i.fit&&r.patch===i.patch);
   stats.textContent='同船型、矿头、附件与贴片　'+Object.entries(outcome).map(([k,v])=>v+' '+same.filter(a=>a.result===k).length).join('　');
   if(i.boost>surges)stats.textContent='所开电涌超过已选数量。请先去矿头配置调整附件。';
   const data=q('.mc-records');data.replaceChildren();
   if(rows.length)data.append(table(['时间','矿区 / 矿种','质量','人 / 电涌','峰值','结果'],rows.map(r=>[new Date(r.at).toLocaleTimeString('en-GB'),(r.site||'—')+(r.ore?' · '+mineral(r.ore):''),number(r.mass),r.people+' / '+r.boost,r.peak===null?'—':pct(r.peak),outcome[r.result]])));
  }
  function render(){[scanning,equipmentPage,area,journal][page](read());note()}
  function applySaved(){
   const saved=(restored&&configs.find(c=>c.id===num('id')))||configs[0];
   presets(saved?.id);
   showRig(saved);
   restored=true
  }
  function configKey(copy=false){
   rig[selected]=slotDraft();
   const id=copy?nextId:num('id');
   let name=value('presetName').trim();
   if(copy&&name&&configs.some(c=>c.name===name))name=name.slice(0,20).trimEnd()+' '+id;
   const simSlots=rig.map(a=>a.parts.reduce((out,p,k)=>a.enabled?.[k]&&MiningCore.active(p)?out|(1<<k):out,0));
   return preset({id,name,rev:copy?0:revision,...rig[0],simSlots,...(rig.length===3?{selected,wings:rig.slice(1),crew:team,beams}:{})})
  }
  async function sync(row=null){
   if(saving||planned&&row&&!row.preset&&!row.removePreset)return;
   const token=epoch,key='mining-demo-'+hull;
   saving=true;
   if(row?.preset)stamp=loc('正在保存预设…','Saving preset…');
   else if(row?.removePreset)stamp=loc('正在删除预设…','Removing preset…');
   else if(row)feedback.textContent='正在记录…';
   if(row?.preset||row?.removePreset)fit.inert=calc.inert=true;
   render();
   try{
    let reply;
    if(demo){
     if(row?.preset){
      const next=[row.preset,...configs.filter(a=>a.id!==row.preset.id)];
      try{localStorage.setItem(key,JSON.stringify(next))}catch{throw Error('disk')}
      configs=JSON.parse(localStorage.getItem(key)||'[]').map(preset).filter(Boolean)
     }
     else if(row?.removePreset){
      const items=JSON.parse(localStorage.getItem(key)||'[]').map(preset).filter(Boolean);
      if(!items.some(c=>c.id===row.removePreset.id&&c.name===row.removePreset.name&&(c.rev||0)===row.removePreset.rev))throw Error('conflict');
      const next=items.filter(a=>a.id!==row.removePreset.id);
      localStorage.setItem(key,JSON.stringify(next));configs=JSON.parse(localStorage.getItem(key)).map(preset).filter(Boolean)
     }
     else if(row?.undo===rows[0]?.at&&row?.undo)rows.shift();
     else if(row){const a=record(row,locations,Date.now());if(!a)throw Error('invalid');rows.unshift(a)}
     else try{configs=(JSON.parse(localStorage.getItem(key)||'[]')).map(preset).filter(Boolean)}catch{throw Error('disk')}
     reply={rows:rows.slice(0,100),configs}
    }else{
     const data=planned?{...row,plan:planned.key}:row
     reply=await window.monitor?.mineLog?.(data)
     if(!row&&reply?.error==='fast'&&token===epoch){
      await new Promise(resolve=>setTimeout(resolve,382))
      if(token===epoch)reply=await window.monitor?.mineLog?.(data)
     }
    }
    if(token!==epoch)return;
    if(reply?.error==='conflict'){configs=reply.configs;presets(num('id'))}
    if(reply?.error||!reply?.rows)throw Error(reply?.error||'offline');
    rows=planned?[]:reply.rows;configs=reply.configs||[];
    if(row?.removePreset){
     if(configs.some(c=>c.id===row.removePreset.id))throw Error('disk');
     draftBank.delete(bankKey());changedGear=false;restored=false;applySaved();
     stamp=loc('已删除 · ','Removed · ')+(row.removePreset.name||('#'+row.removePreset.id));
     feedback.textContent=stamp;
    }
    else if(row?.preset){
     const p=configs.find(c=>c.id===row.preset.id);
     if(!p||JSON.stringify(preset({...p,rev:0}))!==JSON.stringify(preset({...row.preset,rev:0})))throw Error('disk');
     presets(p.id);revision=p.rev||0;input('presetName').value=p.name||'';
     origin='已保存预设 '+p.id;stamp=(demo?loc('演示 · ','Demo · '):'')+origin+' · '+(p.name||source)+(p.crew?' · '+maskNames(p.beams):loc(' · 单人',' · Solo'));
     draftBank.delete(bankKey());changedGear=false;feedback.textContent='';restored=true;
     if(page===1)body.scrollTop=0
    }
    else if(row)feedback.textContent=row.undo?'已撤销最近一条':(demo?'演示 · ':'本机已记 · ')+outcome[row.result]+'　'+new Date(rows[0].at).toLocaleTimeString('en-GB');
    else if(!changedGear){
     const draft=draftBank.get(bankKey())
     if(draft){presets(draft.id);showRig(draft);changedGear=true;origin=loc('未保存草稿','Unsaved draft')}
     else applySaved()
    }
    else presets(num('id'));
   }catch(e){
    if(token!==epoch)return;
    stamp=({fast:loc('操作太快，请稍后重试','Too fast · try again'),invalid:loc('请核对当前船型、矿头和附件','Check ship, heads and modules'),
     conflict:loc('另一屏已改动，请另存为或重选预设','Edited on another screen · save as or reselect'),
     full:loc('预设存储已满','Preset storage full'),mode:loc('请先在游戏切换到采矿模式再记实采','Switch to mining mode to log a rock'),
     disk:loc('本地存储失败，请检查磁盘权限','Check local storage access')})[e.message]||loc('未同步，请检查遥测和当前船型','Check telemetry and current ship');
    feedback.textContent=stamp
   }finally{
    saving=false;fit.inert=calc.inert=false;
    if(!panel.hidden){if(token!==epoch)void sync();else render()}
   }
  }
  function savePreset(copy){
   const p=configKey(copy);if(!p){stamp=loc('请检查预设名称和各矿头数值','Check preset name and laser values');note();return}
   sync({hull,preset:p})
  }
  q('.mc-store').onclick=()=>savePreset(false);
  q('.mc-copy').onclick=()=>savePreset(true);
  const confirmDrop=el('dialog','mc-confirm');
  panel.append(confirmDrop);
  const dismissDrop=()=>{if(confirmDrop.open)confirmDrop.close()};
  q('.mc-drop').onclick=()=>{
   const match=configs.find(c=>c.id===num('id'));if(!match||saving||confirmDrop.open)return;
   const token=epoch,key=hull,removePreset={id:match.id,rev:match.rev||0,name:match.name||''};
   const name=removePreset.name||heads[match.head]||('#'+match.id);
   const title=el('strong','',loc('删除矿头预设？','Delete this mining preset?'));
   const target=el('p','',(planned?.zh||source||hull)+'   /   '+name);target.translate=false;
   const detail=el('p','',loc('只删除这一份预设。其他船的配置和实采记录会保留。','Other ships, presets and mining logs will be kept.'));
   const cancel=el('button','',loc('取消','Cancel')),apply=el('button','mc-confirm-drop',loc('确认删除','Delete preset'));
   cancel.type=apply.type='button';cancel.onclick=dismissDrop;
   apply.onclick=()=>{
    if(!confirmDrop.open)return;
    dismissDrop();
    if(token!==epoch||key!==hull||saving||panel.hidden||page!==1||num('id')!==match.id)return;
    void sync({hull:key,removePreset})
   };
   confirmDrop.replaceChildren(title,target,detail,cancel,apply);
   confirmDrop.showModal();cancel.focus({preventScroll:true})
  };
  new MutationObserver(()=>{if(panel.hidden)dismissDrop()}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  q('.mc-undo').onclick=()=>{if(rows.length)sync({undo:rows[0].at})};
  for(const btn of q('.mc-save').querySelectorAll('[data-result]'))btn.onclick=()=>{
   const draft={...read(),result:btn.dataset.result};
   if(draft.boost>partList().filter(a=>a===1).length){feedback.textContent='所填电涌数与配置不符，先核实附件。';return}
   if(!record(draft,locations,Date.now())){feedback.textContent='检查人数和矿种，含量、功率需为 0–100%。';return}
   sync(draft)
  };
  body.addEventListener('input',e=>{
   const k=e.target.dataset.f;
   if(k==='fitShip')return
   if(k==='res'||k==='scan')input('sim'+k).value=value(k);
   if(k==='simres'||k==='simscan')input(k.slice(3)).value=value(k);
   stamp='';feedback.textContent='';
   if(k==='id'){
    const p=configs.find(a=>a.id===num('id'));showRig(p);
    changedGear=!p;if(!p)origin='新预设 · 待保存';
   }
   if(e.target.hasAttribute('data-sim')){changedGear=true;origin=loc('模拟激活 · 未保存','Simulation · unsaved')}
   if(k==='presetName'){changedGear=true;origin='未保存';note();return}
   if(['head','fithead','w','mod','buff'].includes(k)||e.target.hasAttribute('data-component')){
    changedGear=true;origin='手动装配 · 未保存';
    if(k==='head'||k==='fithead')loadHead(num(k));else if(k)manual=true;
   }
   if(e.target.hasAttribute('data-component')){
    q('[data-sim="'+e.target.dataset.component+'"]').checked=false;
    boostNumbers()
   }
   if(k==='method'||k==='region'){pinned=true;oreMenus()}
   if(k==='people'){input('custom').parentElement.hidden=num('people')!==-1;if(num('people')===-1)input('custom').focus()}
   if(k==='find')pinned=true;
   if(k==='system'||k==='body'||k==='region'){pinned=true;if(k!=='region')scope('',k==='system')}
   render()
  });
  update.onclick=async()=>{
   if(refreshing)return;update.disabled=refreshing=true;stamp='正在核实 SCMINER 5.0 …';note();
   try{
    const fresh=await window.monitor.miningData(true);
    if(!fresh?.ore||!fresh.passive)throw Error('No update');
     refreshRig(fresh);stamp='更新成功 · '+new Date(db.at).toLocaleString('sv-SE');
   }catch{stamp='更新未完成，保留本机数据 · 稍后重试'}
   finally{update.disabled=refreshing=false;render()}
  };
  function refreshRig(fresh){
   rig[selected]=slotDraft();db=fresh;
   rig=rig.map(s=>{
    const base=blankSlot(s.head);
    if(!s.custom){s.w=base.w;s.mod=base.mod}
    s.parts=base.parts.map((_,k)=>s.parts[k]||0);return s
   });
   loadHead(rig[selected].head,rig[selected])
  }
  presets();showRig();
  async function open(n=0){
   if(!pinned&&region)scope(region);
   feedback.textContent='';panel.hidden=false;tab(n);void sync();
   try{
    const cached=await window.monitor?.miningData?.();
    if(cached?.version==='5.0'&&cached.at>db.at&&cached.partResistance&&cached.extraPower&&cached.passive&&cached.ore){
     refreshRig(cached);stamp='已同步最新资料';render()
    }
   }catch{}
  }
  function context(m,k){
   const sample=m.source==='demo',live=MiningCore.shipKey(m.ship)
   lastModel=m;lastRegion=k
   const mining=m.context?.op==='MINING'
   if(observing!==mining){observing=mining;if(page===3&&!panel.hidden)render()}
   if(sample!==demo||live!==actual||!shipChoice.options.length){
    saveDraft()
    rows=[];demo=sample;pinned=false;feedback.textContent='';source=''
    setChoices(m,live)
   }
   const id=planned?.name||m.ship?.nameEn||m.ship?.name||m.ship?.className||''
   const target=planned?.key||live
   const ids=planned?[]:m.miningHeads||MiningCore.match(m.weapons?.list)
   if(id!==source||hull!==target){
    dismissDrop();rows=[];epoch++;source=id;hull=target;
    matched=ids;changedGear=false;restored=false;configs=[];presets();pinned=false;stamp='';
    defaultHead=/prospector/i.test(id)?0:MiningCore.stationCount(hull)===3?1:/golem/i.test(id)&&!/golem[\s_]*ox/i.test(id)?12:/hy[uū]n/i.test(id)?13:2;
    showRig();
    if(!panel.hidden){render();void sync()}
   }else if(ids.length&&ids.join()!==matched.join()){
    matched=ids;
    if(!changedGear&&!configs.length&&!saving){showRig();if(!panel.hidden)render()}
   }
   if(k!==region){region=k||'';if(!pinned)scope(region)}
  }
  return {open,close:pop.close,context,reference:()=>db};
 }
 return {mount}
})();
