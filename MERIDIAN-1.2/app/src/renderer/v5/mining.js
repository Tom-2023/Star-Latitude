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
 const display=k=>[points.find(p=>p.name===k)?.zh||cities[k],k].filter(Boolean).join(' / ');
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
   return {open,context:(...args)=>{last=args;inner?.context(...args)},close:()=>inner?inner.close():status.close(),percent:(...args)=>inner?.percent(...args)};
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
  fit.innerHTML='<div class="mc-fields mc-config">'+sel('船型预设 PRESET','id')+sel('选择矿头 LASER','fithead')+'<button class="mc-store">保存预设</button></div><div class="mc-fittings"></div><div class="mc-res-tools">'+form('扫描抗性 RES · %','simres','','0–100')+sel('扫描时已生效','simscan')+'</div><div class="mc-explain"></div><details class="mc-details"><summary>手调功率与矿头表 / SPECS</summary><div class="mc-fields">'+form('矿头满功率 W','w','')+form('矿头抗性 ±%','mod','')+form('制作功率 ±%','buff','0')+'</div><div class="mc-specs"></div></details>';
    map.innerHTML='<div class="mc-filters">'+sel('星系 SYSTEM','system')+sel('行星 BODY','body')+sel('矿点 SITE','region')+sel('采集方式 METHOD','method')+sel('按矿找地点 ORE','find')+'</div><div class="mc-map"></div>';
  log.innerHTML='<div class="mc-logbar"></div><div class="mc-fields">'+sel('主矿 ORE','ore')+form('单块含量 %','grade','','选填')+'<div class="mc-person">'+sel('操作人数 CREW','people')+form('自定义人数','custom','','1–999')+'</div>'+sel('本矿头开电涌数','boost')+form('实测最高激光 %','peak','','选填')+sel('启用时机','stage')+'</div><div class="mc-save"><button data-result="ok">碎矿成功</button><button data-result="boom">炸矿</button><button data-result="stall">打不动</button><button class="mc-undo">撤销</button></div><div role="status" class="mc-feedback"></div><div class="mc-stats"></div><details class="mc-details"><summary>实采明细 / LOG</summary><div class="mc-records"></div></details>';
  const tip=q('.mc-tip'),chart=q('.mc-chart'),explain=q('.mc-explain'),specs=q('.mc-specs'),where=q('.mc-map'),feedback=q('.mc-feedback'),stats=q('.mc-stats');
  const status=el('span'),action=el('button','mc-action'),update=el('button','mc-refresh','更新资料');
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
   const global=MiningCore.oresFor(locations,method);
   const scopedNames=site?MiningCore.oresFor(locations,method,[site]):MiningCore.oresFor(locations,method,scoped());
   let cleared=false;
   for(const [key,names] of [['find',global],['ore',scopedNames]]){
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
   if(cleared)stamp='更换采集方式后已清除不适用矿种';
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
  const partList=()=>[...q('.mc-fittings').querySelectorAll('select')].map(e=>Number(e.value));
  const partsFor=()=>db.heads[num('head')][2];
  function boostNumbers(){
   const before=num('boost')||0,s=input('boost'),n=partList().filter(j=>j===1).length;s.replaceChildren();
   for(let j=0;j<=n;j++)option(s,j,n?j+' 枚':'未装电涌');
   s.value=Math.min(n,before);
  }
  function presets(id){
   const s=input('id');s.replaceChildren();
   for(const item of configs)option(s,item.id,'预设 '+item.id+' · '+heads[item.head]);
   const next=Array.from({length:99},(_,i)=>i+1).find(i=>!configs.some(c=>c.id===i));
   if(next)option(s,next,'＋ 新建预设 '+next);
   s.value=id||configs[0]?.id||next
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
    sim.type='checkbox';sim.dataset.sim=String(i);toggle.hidden=!MiningCore.active(Number(s.value));
    toggle.append(sim,'模拟激活 / TEST');label.append(s);line.append(label,toggle);list.append(line);
   }
   if(n===0)list.append(el('span','','此矿头无附件槽 / NO SLOTS'));
   input('boost').value=0;boostNumbers()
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
   status.textContent=stamp||[origin+' · 手输扫描值',source+' · '+origin,'SCMINER '+db.version+' · '+new Date(db.at).toLocaleDateString('sv-SE')+' · 丰度可重叠',demo?'预览 · 记录仅本次有效':'记录保存在电脑上'][page];
   update.hidden=demo||![1,2].includes(page)||!window.monitor?.miningData;
   action.textContent=['实采记录 ↗','返回扫描','返回扫描','下一块'][page];
   action.onclick=()=>{if(page===3){for(const k of ['mass','res','simres','inst','grade','peak'])input(k).value='';input('stage').value='0';input('boost').value=0;input('scan').value=input('simscan').value='0';for(const item of panel.querySelectorAll('[data-sim]'))item.checked=false;feedback.textContent=''}tab(page===0?3:0)};
  }
  const sim=()=>[...q('.mc-fittings').querySelectorAll('input[data-sim]')].map(b=>b.checked);
  const calcW=i=>MiningCore.fitted(db,i,partList(),sim());
  const watts=v=>Number.isFinite(v)?number(v,2)+' W':'—';
  const line=i=>laserNames[i.head]+' · '+watts(calcW(i)?.nominal)+' · '+i.slots+' 槽';
  const loc=(zh,en)=>window.StarDisplay?.en?en:zh;
  function limits(i){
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
   const message=empty?loc('未填抗性，仅示 0% 理想上限。','No scan yet. Ideal ceiling at 0% resistance.'):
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
   q('.mc-limit-scan').replaceChildren(limits(i));
   q('.mc-identity').textContent=source+'　'+line(i);
   const p=db.patches[i.patch-1];
   tip.textContent=p?patchNames[i.patch]+'　抗性 '+signed(p[0])+'%　不稳定 '+signed(p[1])+'%　绿区宽度 '+signed(p[2])+'%':'按扫描当时的状态填写。游戏未公开精确碎矿公式，请按游戏充能条操作。';
   chart.replaceChildren(table(['贴片方案 / GADGET','抗性','不稳定','绿区宽度'],db.patches.map(([m,j,g],k)=>[patchNames[k+1],signed(m)+'%',signed(j)+'%',signed(g)+'%'])));
  }
  function equipmentPage(i){
   const [b,r,j,t,c]=db.surge,parts=partList();
   const z=calcW(i),active=parts.some(MiningCore.active),recalc=sim();
   const preview=el('div','mc-wattage');
   for(const [caption,n,tag] of [['配置基准 / BASE',z?.base,'base'],['装配额定 / FITTED',z?.nominal,'fitted'],...(active?[['激活后 / ACTIVE',z?.withActive,'burst']]:[])]){
    const box=el('span'),value=el('b','',watts(n));value.dataset.watts=tag;
    box.append(el('small','',caption),value);preview.append(box)
   }
   explain.replaceChildren(preview,limits(i));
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
   explain.append(el('p','',details.length?details.join('　 /　 '):'按实船选择附件，无自动配件清单。中文名含用途译名。'));
   if(parts.includes(1))explain.append(el('p','','电涌 / Surge × '+parts.filter(a=>a===1).length+'　抗性 '+r+'%　不稳定 +'+j+'%　'+t+' 秒 · '+c+' 次/枚'));
   explain.append(el('p','mc-basis',window.StarDisplay?.en?'SCMINER · Rated power at full throttle. Active modules use the checked slots only. No live beam reading.':'SCMINER · 按满档配置计算，非实测。主动附件仅计入勾选的模拟效果。'));
   specs.replaceChildren(table(['矿头 / HEAD','功率 W','抗性','槽位','绿区'],db.heads.map(([w,r,n,g],j)=>[laserNames[j],w,signed(r)+'%',n,signed(g)+'%'])));
   q('.mc-store').disabled=saving||!hull;
  }
  function area(i){
   const m=value('method'),find=value('find');
   where.replaceChildren();
   const data=[];
   const selected=find?sites:i.site?[i.site]:scoped();
   for(const k of selected){
    if(!k)continue;
    const minerals=locations[k]?.[m]||[];
    minerals.forEach((name,j)=>{if(!find||name===find)data.push({name,k,a:db.ore?.[k]?.[m]?.[j]})})
   }
   data.sort((a,b)=>(b.a??-1)-(a.a??-1));
   if(!data.length){where.append(el('p','','未收录对应矿种，请切换采集方式或区域。'));return}
   if(!i.site&&!find){
    const names=[...new Set(data.map(z=>z.name))],count=new Set(data.map(z=>z.k)).size;
    const title=el('div','mc-subhead',[regional[value('system')]||'全部星系',value('body')?groupLabel(value('body')):'',count+' 个矿点',names.length+' 种矿'].filter(Boolean).join(' · '));
    const entries=names.map(n=>{
     const hits=data.filter(z=>z.name===n),a=hits.map(z=>z.a).filter(Number.isFinite);
     const range=a.length?(Math.min(...a)===Math.max(...a)?pct(a[0]):number(Math.min(...a),1)+'–'+pct(Math.max(...a))):'依地形';
     return [mineral(n),hits.length+' / '+count,range,hits[0].k]
    });
    const t=table(['矿种 / ORE','覆盖点','丰度区间','可选高值点'],entries);
    Array.from(t.tBodies[0].rows).forEach((row,j)=>{const cell=row.cells[3];const b=el('button','',cell.textContent+' ↗');cell.replaceChildren(b);b.onclick=()=>{pinned=true;scope(entries[j][3]);render()}});
    where.append(title,t,el('p','mc-muted','仅统计该方式有资料的矿点。覆盖点为出现该矿的地点数，区间取已公布数值，不把百分比相加。'));return
   }
   const title=el('div','mc-subhead',find?mineral(find)+'　/　'+labels[m]:display(i.site)+'　/　'+labels[m]);
   where.append(title);
   const grid=el('div','mc-oregrid');
   for(const {name,k,a} of data){
    const item=el('button','mc-rock'),meter=el('meter');meter.max=100;meter.low=0;meter.high=100;
    meter.value=a||0;meter.hidden=!Number.isFinite(a);
    item.append(el('span','',find?display(k):mineral(name)),el('b','',Number.isFinite(a)?pct(a):'依地形'),meter);
    item.setAttribute('aria-pressed',String(i.site===k&&i.ore===name));
    item.onclick=()=>{scope(k);input('ore').value=name;pinned=true;stamp='已选 '+mineral(name)+' · '+k;render()};
    grid.append(item);
   }
   where.append(grid,el('p','mc-muted','SCMINER 给出区域丰度，数值可能相加超过 100%。点矿种可带入记录。单块实际含量请看扫描面板，另填记录。'));
   const samples=rows.filter(r=>r.site===i.site&&r.grade!=null&&r.ore&&(!r.method||r.method===m)&&locations[i.site]?.[m]?.includes(r.ore));
   const names=[...new Set(samples.map(r=>r.ore))];
   if(names.length&&!find)where.append(table(['本地实采','记录数','已填单块均值'],names.map(n=>{
    const a=samples.filter(r=>r.ore===n);return [mineral(n),a.length,pct(a.reduce((s,r)=>s+r.grade,0)/a.length)]
   })));
  }

  function journal(i){
   const ok=MiningCore.valid(i),surges=partList().filter(a=>a===1).length;
   q('.mc-logbar').textContent=labels[i.method]+'　'+(i.site?display(i.site):'未选地点')+'　'+(ok?number(i.mass,2)+' kg · '+heads[i.head]+' · 已选电涌 '+surges+' 枚':'请先在矿石扫描页填质量、抗性、不稳定性');
   q('.mc-undo').disabled=!rows.length||saving;
   for(const b of q('.mc-save').querySelectorAll('[data-result]'))b.disabled=!ok||saving;
   const same=rows.filter(r=>(!r.method||r.method===i.method)&&r.hull===hull&&r.head===i.head&&r.fit===i.fit&&r.patch===i.patch);
   stats.textContent='同船型、矿头、附件与贴片　'+Object.entries(outcome).map(([k,v])=>v+' '+same.filter(a=>a.result===k).length).join('　');
   if(i.boost>surges)stats.textContent='所开电涌超过已选数量。请先去矿头配置调整附件。';
   const data=q('.mc-records');data.replaceChildren();
   if(rows.length)data.append(table(['时间','矿区 / 矿种','质量','人 / 电涌','峰值','结果'],rows.map(r=>[new Date(r.at).toLocaleTimeString('en-GB'),(r.site||'—')+(r.ore?' · '+mineral(r.ore):''),number(r.mass),r.people+' / '+r.boost,r.peak===null?'—':pct(r.peak),outcome[r.result]])));
  }
  function render(){[scanning,equipmentPage,area,journal][page](read());note()}
  function applySaved(){
   const detected=matched.length===1?matched[0]:null;
   const saved=detected===null?configs[0]:configs.find(c=>c.head===detected);
   presets(saved?.id);
   if(detected!==null||saved){
    loadHead(saved?.head??detected,saved);origin=detected===null?'已保存预设 '+saved.id:saved?'接口矿头 · 预设附件 '+saved.id:'接口矿头 · 配件待填'
   }else if(matched.length>1)origin='多个矿头 · 请选择';
   restored=true
  }
  const configKey=()=>({id:num('id'),head:num('head'),parts:partList(),w:num('w'),mod:num('mod'),buff:num('buff'),custom:manual});
  async function sync(row=null){
   if(saving)return;
   const mode=demo,owner=hull,key='mining-demo-'+hull;
   if(row){saving=true;feedback.textContent='正在记录…';render()}
   try{
    let reply;
    if(demo){
     if(row?.preset){configs=[row.preset,...configs.filter(a=>a.id!==row.preset.id)];try{localStorage.setItem(key,JSON.stringify(configs))}catch{}}
     else if(row?.undo===rows[0]?.at&&row?.undo)rows.shift();
     else if(row){const a=record(row,locations,Date.now());if(!a)throw Error('invalid');rows.unshift(a)}
     else try{configs=(JSON.parse(localStorage.getItem(key)||'[]')).map(preset).filter(Boolean)}catch{}
     reply={rows:rows.slice(0,100),configs}
    }else reply=await window.monitor?.mineLog?.(row);
    if(mode!==demo||owner!==hull)return;
    if(!reply?.rows)throw Error(reply?.error||'offline');
    rows=reply.rows;configs=reply.configs||[];
    if(row?.preset){presets(row.preset.id);origin='已保存预设 '+row.preset.id;stamp=origin+' · '+source;changedGear=false;feedback.textContent='';restored=true}
    else if(row)feedback.textContent=row.undo?'已撤销最近一条':(demo?'演示 · ':'本机已记 · ')+outcome[row.result]+'　'+new Date(rows[0].at).toLocaleTimeString('en-GB');
    else if(!changedGear&&!restored)applySaved();
   }catch(e){stamp=({fast:'点得太快，请稍后再记',invalid:'检查输入和配置。撤销限两分钟内。',disk:'本地记录写入失败'})[e.message]||'未同步，请检查连接与采矿模式';feedback.textContent=stamp}
   finally{saving=false;if(!panel.hidden)render()}
  }
  q('.mc-store').onclick=()=>{
   const p=preset(configKey());if(!p){stamp='请检查自定义矿头功率';note();return}
   sync({hull,preset:p})
  };
  q('.mc-undo').onclick=()=>{if(rows.length)sync({undo:rows[0].at})};
  for(const btn of q('.mc-save').querySelectorAll('[data-result]'))btn.onclick=()=>{
   const draft={...read(),result:btn.dataset.result};
   if(draft.boost>partList().filter(a=>a===1).length){feedback.textContent='所填电涌数与配置不符，先核实附件。';return}
   if(!record(draft,locations,Date.now())){feedback.textContent='检查人数和矿种，含量、功率需为 0–100%。';return}
   sync(draft)
  };
  body.addEventListener('input',e=>{
   const k=e.target.dataset.f;
   if(k==='res'||k==='scan')input('sim'+k).value=value(k);
   if(k==='simres'||k==='simscan')input(k.slice(3)).value=value(k);
   stamp='';feedback.textContent='';
   if(k==='id'){
    const p=configs.find(a=>a.id===num('id'));if(p)loadHead(p.head,p);
    origin=p?'预设 '+p.id:'新预设 · 待保存';changedGear=true;
   }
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
   if(k==='system'||k==='body'||k==='region'){pinned=true;input('find').value='';if(k!=='region')scope('',k==='system')}
   render()
  });
  update.onclick=async()=>{
   if(refreshing)return;update.disabled=refreshing=true;stamp='正在核实 SCMINER 5.0 …';note();
   try{
    const fresh=await window.monitor.miningData(true);
    if(!fresh?.ore||!fresh.passive)throw Error('No update');
    const old=configKey();db=fresh;loadHead(old.head,old);stamp='更新成功 · '+new Date(db.at).toLocaleString('sv-SE');
   }catch{stamp='更新未完成，保留本机数据 · 稍后重试'}
   finally{update.disabled=refreshing=false;render()}
  };
  presets();loadHead(2);
  async function open(n=0){
   if(!pinned&&region)scope(region);
   feedback.textContent='';panel.hidden=false;tab(n);void sync();
   try{
    const cached=await window.monitor?.miningData?.();
    if(cached?.version==='5.0'&&cached.at>db.at&&cached.partResistance&&cached.extraPower&&cached.passive&&cached.ore){
     const old=configKey();db=cached;loadHead(old.head,old);stamp='已同步最新资料';render()
    }
   }catch{}
  }
  function context(m,k){
   const sample=m.source==='demo';
   if(sample!==demo){rows=[];demo=sample;pinned=false;feedback.textContent='';source=''}
   const id=m.ship?.nameEn||m.ship?.name||'';
   const ids=m.miningHeads||MiningCore.match(m.weapons?.list);
   if(id&&id!==source){
    source=id;hull=id.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,45);
    matched=ids;changedGear=false;restored=false;configs=[];presets();pinned=false;
    const h=/prospector/i.test(id)?0:/mole/i.test(id)?1:/golem/i.test(id)?12:/hy[uū]n/i.test(id)?13:2;
    loadHead(h);origin='待核对 · 手选矿头'
   }else if(ids.length&&ids.join()!==matched.join()&&!changedGear){
    matched=ids;applySaved();if(!panel.hidden)render()
   }
   if(k!==region){region=k||'';if(!pinned)scope(region)}
  }
  return {open,close:pop.close,context,percent:(place,method,j)=>db.ore?.[place]?.[method]?.[j]};
 }
 return {mount}
})();
