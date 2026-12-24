// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const Operations=(()=>{
 const {locations,language,signatures}=AtlasData;
 const el=(tag,cl,text)=>{const e=document.createElement(tag);e.className=cl||'';if(text)e.textContent=text;return e};
 const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 const mineral=s=>language[s]?language[s]+' '+s:s;
 let signals=Object.entries(signatures||{});
 function identify(raw){
  if(!/^[1-9]\d{2,6}$/.test(raw))return [];
  return signals.filter(([,value])=>+raw%value===0&&raw/value<=20).map(([key,value])=>[mineral(key),raw/value]);
 }
 const settings={minfract:['碎裂','FRACTURE'],minextract:['提取','EXTRACTION'],salboth:['刮皮 · 双头','BOTH HEADS'],salfrac:['碎裂','FRACTURE'],saldiss:['分解','DISINTEGRATE'],salleft:['左打捞头','LEFT'],salcycle:['切换模块','MODULE'],salright:['右打捞头','RIGHT'],salminus:['间距 −','NARROW'],salreset:['云台复位','RESET'],salplus:['间距 +','WIDEN']};
 function mount(host,back){
  const root=el('section','ops-unit');root.hidden=true;
  root.innerHTML='<div class="ops-head"><b></b><div class="ops-modes"><button data-key="minemode">采矿 <small>MINE</small></button><button data-key="salvmode">打捞 <small>SALV</small></button><button data-key="flymode">返回飞行 <small>FLT</small></button></div><button class="ops-close">收起面板 ×</button></div><main class="ops-work"><div class="ops-local"><div class="ops-location"></div><div class="ops-body"></div></div><div class="ops-right"><section class="ops-manual"><label>手输雷达信号 <small>RS LOOKUP</small><input inputmode="numeric" maxlength="7" placeholder="RS" autocomplete="off" aria-label="输入雷达信号"></label><output></output></section><div class="ops-keys"></div></div></main><div class="ops-bottom"><b></b><span class="ops-note"></span></div>';
  const tape=FlightStatus.ribbon(root.querySelector('.ops-bottom b'));
  host.querySelector('.main-instruments').append(root);
  const q=s=>root.querySelector(s),input=q('input'),info=q('.ops-body'),keys=q('.ops-keys'),man=q('.ops-manual');
  const reference=Utility.popup(host,'rs-sheet','矿石信号参考','SHIP · RS');
  const calc=MinePanel.mount(host),launch=el('button','mc-launch','采矿助手 ↗');
  launch.onclick=()=>calc.open(0);q('.ops-modes').before(launch);
  const regions=el('button','mc-regions','矿区丰度 ↗');
  regions.onclick=()=>calc.open(2);q('.ops-location').after(regions);
  const btn=el('button','rs-list','信号表 ↗');man.append(btn);
  const loc=(zh,en)=>window.StarDisplay?.en?en:zh;
  let cache=null,checking=false,checkAfter=0,localSite='';
  btn.onclick=()=>{reference.panel.hidden=false;void readLocal()};
  reference.body.classList.add('rs-grid');
  function sheet(){
   reference.body.replaceChildren();
   if(!signals.length)reference.body.append(el('p','rs-empty',loc('信号表未同步。请在矿区丰度中点「更新资料」。','No signal table. Update the reference in Deposits.')));
   for(const [key,r] of signals.sort((a,b)=>a[1]-b[1])){
    const t=el('button');t.append(el('b','',String(r)),el('span','',mineral(key)));reference.body.append(t);
    t.onclick=()=>{input.value=String(r);lookup();reference.close()};
   }
   const at=cache?.signaturesAt;
   reference.foot.textContent='SCMINER 5.0'+(at?' · '+new Date(at).toLocaleString('sv-SE').slice(0,16):'')+loc(' · 单矿岩信号及其倍数仅供参考',' · Single rock signatures and multiples only');
  }
  function useCache(d){
   if(!d?.ore||d.version!=='5.0'||(cache&&d.at<=cache.at))return;
   cache=d;signals=Object.entries(d.signatures||signatures||{});
   sheet();lookup();
  }
  async function readLocal(){
   if(checking||!window.monitor?.miningData)return;
   checking=true;
   try{useCache(await window.monitor.miningData())}
   catch{}finally{checking=false;checkAfter=Date.now()+(cache?.signatures?300000:30000)}
  }
  const lookup=()=>{
   const a=input.value=input.value.replace(/\D/g,'').slice(0,7),result=identify(a);
   const candidates=result.map(([n,count])=>n+' × '+count).join(' · ');
   const rocks=cache?.hosts?.[localSite];
   const related=Object.entries(rocks||{}).filter(([,hosts])=>hosts.some(name=>result.some(([key])=>key===mineral(name)))).map(([name])=>mineral(name));
   const hint=related.length?loc(' · 可能伴生 ',' · May contain ')+related.join(' / '):'';
   put(q('output'),!a?'查询单一矿石或同种矿簇 / SINGLE TYPE':!signals.length?loc('信号表待更新','Update signal table'):result.length?candidates+loc(' / 候选',' / Candidate')+hint:'未匹配单一矿种 · 需游戏内复扫');
  };
  input.oninput=lookup;sheet();lookup();
  let mode='',state='',marking=false;
  q('.ops-close').onclick=()=>back();
  function update(m,active,native,height,{planning=false,urgent=false}={}){
   if(urgent){calc.close();reference.close()}
   const op=native||m?.context?.op,industry=['SALVAGE','MINING'].includes(op);
   if(!active||!industry){
    root.hidden=true;reference.close();calc.close();marking=false;state='';if(!industry){mode='';input.value='';lookup()}return
   }
   root.dataset.planning=String(planning)
   const armed=!planning&&m?.context?.op===op,mining=op==='MINING',map=m.location?.map||{};
   const place=[map.place,map.region,map.body].map(z=>typeof z==='string'?z.replace(/^([A-Z]+-L\d+) .+$/,'$1'):'').find(z=>z&&Object.hasOwn(locations,z)),local=locations[place];
   const point=map.zh||map.place||map.region||map.body;
   root.hidden=false;root.dataset.op=op;man.hidden=!mining;launch.hidden=regions.hidden=!mining;if(mining)calc.context(m,place);else{calc.close();reference.close()}
   if(mining){
    if(localSite!==place){localSite=place;lookup()}
    useCache(calc.reference());
    if(Date.now()>=checkAfter)void readLocal();
   }
   const last=planning?'':m.context.lastTool||'';
   const direct=armed&&mining&&!last&&FlightDeck.enabled(m,'minetype');
   const calibrate=armed&&mining&&!last&&FlightDeck.enabled(m,'markfrac');
   if(!calibrate)marking=false;
   const available=!armed?[]:mining?(direct&&!marking?['minetype']:calibrate||FlightDeck.enabled(m,'minclear')?['minfract','minextract']:[]):Object.keys(settings).filter(k=>k.startsWith('sal')&&FlightDeck.enabled(m,k));
   const sig=[op,armed,planning,last,point,place,cache?.at,m.ship?.name,available.join(','),marking,m.control?.locked,m.control?.keys?.join(','),m.contract?.objective].join('/');
   if(sig!==state){
    state=sig;mode=op;
    q('.ops-modes').hidden=planning
    put(q('.ops-head b'),planning?(mining?'采矿规划':'打捞参考'):!armed?'作业待命':mining?'采矿 / MINE':'打捞 / SALV');
    for(const b of root.querySelectorAll('.ops-modes button')){
     const k=b.dataset.key,sel=armed&&k===(mining?'minemode':'salvmode');
     b.hidden=k===(mining?'salvmode':'minemode');
     b.disabled=sel||k==='flymode'&&!armed||!FlightDeck.enabled(m,k);b.setAttribute('aria-pressed',String(sel));b.onclick=()=>FlightDeck.press(k)
    }
    put(q('.ops-location'),point?'◇  '+[point,map.place!==point&&map.place].filter(Boolean).join(' / '):'作业区域待定位 / LOCATION PENDING');
    info.replaceChildren();keys.replaceChildren();keys.hidden=!available.length;
    const add=(label,val)=>{const r=el('div');r.append(el('small','',label),el('span','',val));info.append(r)};
    if(mining&&local){
     for(const [k,t] of [['ship','舰采 / SHIP'],['roc','车采 / ROC'],['hand','手采 / HAND']])if(local[k]?.length)add(t,local[k].map((a,j)=>{
      const p=cache?.ore?.[place]?.[k]?.[j],rocks=cache?.hosts?.[place]?.[a];
      if(rocks?.length)return mineral(a)+' · '+loc('伴生于 ','in ')+rocks.map(n=>loc(language[n]||n,n)).join('/');
      return mineral(a)+(Number.isFinite(p)?' '+p+'%':'')
     }).join('  ·  '));
    }else if(mining)add('矿产资料 / SURVEY','本地点暂无已核实矿表');
    else{
     const yard=m?.location?.service;
     if(Number.isFinite(m?.ship?.cargoScu))add('额定货舱 / CAPACITY',String(m.ship.cargoScu)+' SCU');
     if(m.contract?.objective)add('任务目标 / OBJECTIVE',m.contract.objective);
     if(yard?.name)add('维修 / SERVICE',yard.name);
     if(!info.children.length)add('打捞模式 / MODE',armed?'已进入作业席 / SALVAGE':'等待作业数据 / STANDBY');
    }
    for(const k of available){
     const b=el('button');b.dataset.key=k;
     if(k==='minetype')b.append(el('b','','碎裂 ⇄ 提取'),el('small','','SWITCH LASER'));
     else b.append(el('b','',(mining&&!last?'当前为':'')+settings[k][0]),el('small','',settings[k][1]));
     b.onclick=()=>FlightDeck.press(mining&&!last&&k!=='minetype'?(k==='minfract'?'markfrac':'markextr'):k);
     keys.append(b);
    }
    if(mining&&available.length){
     if(last){const reset=el('button','laser-reset','清除标记 ↺');reset.onclick=()=>FlightDeck.press('minclear');keys.append(reset)}
     else{
      keys.prepend(el('small','laser-help',direct&&!marking?'点击切换一次 · 以游戏档位为准':'只标记当前档位 · 不触发切换'));
      if(direct&&calibrate){
       const mark=el('button','laser-mark',marking?'返回':'标记当前');
       mark.onclick=()=>{marking=!marking;state=''};keys.append(mark)
      }
     }
    }
    if(planning){keys.hidden=false;keys.append(el('span','ops-caption',mining?loc('查看矿区或配置其他矿船，当前飞船不受影响。','Plan a loadout or browse deposits. Flight mode is unchanged.'):loc('打捞资料 · 未进入打捞模式','Reference only · Salvage mode inactive')))}
    else if(!armed){keys.hidden=false;keys.append(el("span","ops-caption","查看作业页 · 点击上方"+(mining?"采矿":"打捞")+"请求进入模式"))}
    else if(mining&&!available.length){keys.hidden=false;keys.append(el('span','ops-caption',m.control?.locked?'本次手机触控未授权 / READ ONLY':'当前席位未提供矿头切换 / NO LASER SWITCH'))}
    else if(!mining&&!available.length){
     keys.hidden=false;keys.append(el('span','ops-caption',m.control?.locked?'本次手机触控未授权 / READ ONLY':'当前席位无可用打捞操作 / READ ONLY'));
    }
   }
   for(const b of keys.querySelectorAll('button')){
    if(!b.dataset.key)continue;
    const chosen=last&&last===b.dataset.key;
    const t=chosen?'chosen':FlightDeck.state(b.dataset.key);b.dataset.state=t;b.disabled=!!chosen||t==='pending'||t==='sent';b.setAttribute('aria-pressed',String(!!chosen));
   }
   tape(m.flight,height);
   put(q('.ops-note'),last&&settings[last]?(mining?'按键推算 · ':'上次选择 · ')+settings[last][0]:mining?'区域丰度 · 非单块含量':'选择工具 · 不自动开火');
  }
  return {root,update}
 }
 return {mount,identify,mineral};
})();
