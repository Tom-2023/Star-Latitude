// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const Utility=(()=>{
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n};
 const put=(n,text)=>{if(n.textContent!==text)n.textContent=text};
 const fmt=n=>BigInt(n).toLocaleString('en-US');
 const sign=n=>(BigInt(n)>0n?'+':'')+fmt(n);
 const stamp=ms=>new Date(ms).toLocaleTimeString('en-GB',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const range=w=>(w.rows.length===100?'最近 100 条 · ':'')+stamp(w.rows.length===100?w.rows.at(-1)[0]:w.start)+' – '+stamp(w.at);
 function popup(host,cls,title,sub){
  const panel=el('aside','util-popup '+cls);panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label',title);
  panel.innerHTML='<section><header><strong></strong><small></small><button aria-label="关闭">返回　×</button></header><main></main><footer></footer></section>';
  panel.querySelector('strong').textContent=title;panel.querySelector('small').textContent=sub;
  const close=()=>{panel.hidden=true};
  panel.querySelector('button').onclick=close;panel.onclick=e=>{if(e.target===panel)close()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  host.append(panel);return {panel,close,body:panel.querySelector('main'),foot:panel.querySelector('footer')};
 }
 function sums(w){
  let plus=0n,minus=0n;
  for(const [,d] of w.rows){const delta=BigInt(d);if(delta>0n)plus+=delta;else minus+=delta}
  return {plus,minus,net:plus+minus};
 }
 function bill(w,details,demo){
  const {plus,minus,net}=sums(w);
  return [(demo?'【演示】':'')+'星际公民 · aUEC 变动汇总',new Date(w.at).toLocaleDateString('sv-SE')+'  '+range(w),
   '增加 '+sign(plus)+'　减少 '+fmt(-minus),'净变化 '+sign(net)+' aUEC　共 '+w.rows.length+' 条',
   ...(details?w.rows.slice().reverse().map(([t,d])=>stamp(t)+'   '+sign(d)):[]),
   '按连接时的余额差额统计，可能合并多笔交易。'].join('\n');
 }
 function wallet(host,targets,before,ground=false){
  const inline=el('div','cash-strip');inline.hidden=true;
  inline.innerHTML='<button class="cash-value" title="点按切回网络统计"><span>余额 aUEC</span><b></b></button><button class="cash-open">明细 <small>↗</small></button>';
  before.before(inline);
  const dialog=popup(host,'cash-panel','余额明细','aUEC · SESSION'),body=dialog.body;
  body.innerHTML='<div class="cash-sum"></div><div class="cash-hint"></div><div class="cash-list"></div><textarea aria-label="可复制账单" hidden readonly></textarea>';
  dialog.foot.innerHTML='<span role="status"></span><button class="copy-sum">复制汇总</button><button class="copy-full">复制明细</button>';
  const input=body.querySelector('textarea'),status=dialog.foot.querySelector('span'),list=body.querySelector('.cash-list');
  const picker=el('div','cash-picker'),history=el('button','cash-history','历史记录 / HISTORY'),period=el('select','cash-period');
  period.setAttribute('aria-label','账单时段 / Statement period');period.disabled=true;
  picker.append(history,period);body.prepend(picker);
  const local=(a,b)=>window.StarDisplay?.en?b:a;
  const date=t=>new Date(t).toLocaleDateString('sv-SE');
  let showing=false,data=null,record='',isDemo=false,older=[],pending=0,historyHint='';
  const selected=()=>older[Number(period.value)-1]||data;
  function resetHistory(){
   pending++;older=[];historyHint='';history.disabled=false;
   period.replaceChildren(new Option(local('当前连接','Current session'),'0'));period.disabled=true;period.value='0'
  }
  history.onclick=async()=>{
   if(!data||isDemo)return;
   const work=++pending;
   history.disabled=true;
   const reply=await Promise.resolve().then(()=>window.monitor?.walletHistory?.()).catch(()=>null);
   if(work!==pending)return;
   history.disabled=false;
   if(!reply||reply.state!=='ready'){
    historyHint=reply?.state==='offline'?local('当前角色未确认，暂时不能读取历史','No confirmed character'):local('本机加密记录暂不可用，未覆盖旧文件。','Encrypted history is unavailable. Existing files are unchanged.')
   }else{
    older=reply.sessions||[];
    period.replaceChildren(new Option(local('当前连接','Current session'),'0'));
    older.forEach((s,i)=>period.add(new Option(date(s.start)+'  '+stamp(s.start)+' · '+s.rows.length+local(' 笔',' entries'),String(i+1))));
    period.disabled=!older.length;
    period.value=older.length?'1':'0';
    historyHint=older.length?'':local('暂时没有往期记录。','No earlier sessions.')
   }
   record='';render()
  };
  period.onchange=()=>{record='';list.scrollTop=0;render()};
  resetHistory();
  function render(){
   const show=showing&&!!data;
   inline.hidden=!show;
   for(const t of targets)t.hidden=show;
   if(!show){dialog.close();return}
   put(inline.querySelector('b'),fmt(data.total));
   inline.classList.toggle('large',data.total.length>10);
   const current=selected();
   if(dialog.panel.hidden||record===current.at)return;
   record=current.at;
   const {plus,minus,net}=sums(current),summary=body.querySelector('.cash-sum');summary.replaceChildren();
   for(const [l,v] of [['余额 / BAL',fmt(current.total)],['增加 / IN',sign(plus)],['减少 / OUT',fmt(-minus)],['净变化 / NET',sign(net)]]){
    const box=el('div');box.append(el('small','',l),el('b','',v));summary.append(box)
   }
   put(body.querySelector('.cash-hint'),historyHint||((isDemo?local('演示　','DEMO  '):'')+date(current.start)+'  '+range(current)+local('　·　仅记录连接期间余额差额，无物品信息。','  ·  Balance changes only. No item names.')));
   list.replaceChildren();
   if(!current.rows.length)list.append(el('p','','本次连接尚无余额变动 / NO CHANGES'));
   for(const [t,d,end] of current.rows){
    const line=el('div',BigInt(d)>0n?'income':'expense');
    line.append(el('time','',stamp(t)),el('span','',BigInt(d)>0n?'增加 / IN':'减少 / OUT'),el('b','',sign(d)),el('span','',local('余额 ','Balance ')+fmt(end)));
    list.append(line);
   }
   input.hidden=true;input.value='';status.textContent='复制不含账号名和余额';
  }
  for(const a of targets){
   a.title='点按查看余额 / aUEC';a.setAttribute('role','button');a.tabIndex=0;
   a.onclick=()=>{if(data){showing=true;render()}};
   a.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();a.click()}};
  }
  inline.firstChild.onclick=()=>{showing=false;render()};
  inline.lastChild.onclick=()=>{dialog.panel.hidden=false;record='';resetHistory();history.hidden=isDemo;render()};
  async function copy(detailed){
   if(!data)return;
   const s=bill(selected(),detailed,isDemo);let ok=false;
   try{await navigator.clipboard.writeText(s);ok=true}catch{
    input.hidden=false;input.value=s;input.focus();input.select();input.setSelectionRange(0,s.length);
    try{ok=document.execCommand('copy')}catch{}
    if(ok)input.hidden=true;
   }
   put(status,ok?'账单已复制 / COPIED':'请长按复制所选文字');
  }
  dialog.foot.querySelector('.copy-sum').onclick=()=>copy(false);
  dialog.foot.querySelector('.copy-full').onclick=()=>copy(true);
  function update(m,blocked){
   const a=m?.wallet;
   if(blocked||!a){
    if(data||showing){resetHistory();showing=false;data=null;record='';list.replaceChildren();body.querySelector('.cash-sum').replaceChildren();input.value='';render()}
    return;
   }
   if(data&&data.start!==a.start){resetHistory();dialog.close();record=''}
   isDemo=m.source==='demo';data=a;render();
  }
  return {update};
 }
 function placeName(system,name,zh){
  const ref=typeof SiteGuide5!=='undefined'&&name?SiteGuide5.find(system,name):null;
  const hasCJK=s=>/[\u3400-\u9fff]/.test(s||'');
  const left=hasCJK(zh)?zh:ref?.zh||zh;
  const right=hasCJK(name)?ref?.name||name:name||ref?.name;
  if(window.StarDisplay?.en)return right||left||'';
  return [...new Set([left,right].filter(Boolean))].join(' / ');
 }
 function services(host,n){
  const tools=el('div','port-actions');n.service.append(tools);
  const hot=el('button','ready-button');hot.hidden=true;hot.type='button';
  let startAction='',pressed='',lastStart=-Infinity;
  hot.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v10M7 5a9 9 0 1 0 10 0"/></svg><b></b><small></small>';
  const symbol=hot.querySelector('path'),icons={
   ready:'M6 4l13 8-13 8z',power:'M12 2v10M7 5a9 9 0 1 0 10 0',engine:'M3 5l7 7-7 7M12 5l7 7-7 7',
   pending:'M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
  };
  hot.onpointerdown=()=>{pressed=startAction};
  hot.onpointercancel=()=>{pressed=''};
  hot.onclick=e=>{
   const changed=e.detail>0&&pressed!==startAction;pressed='';
   if(changed)return;
   if(!startAction||hot.disabled||performance.now()-lastStart<1450)return;
   if(FlightDeck.launch(startAction))lastStart=performance.now();
  };n.mode.before(hot);
  const buttons={};
  for(const [k,zh,en] of [['atc','申请起降','ATC'],['cargo','申请装卸区','CARGO'],['dock','申请对接','DOCK']]){
   const b=buttons[k]=el('button');b.dataset.key=k;b.append(el('b','',zh),el('small','',en));b.onclick=()=>FlightDeck.press(k);tools.append(b)
  }
  const guide=el('button','service-guide','地勤 ↗');guide.hidden=true;tools.append(guide);
  const sheet=popup(host,'service-sheet','着陆服务','LANDING SERVICES');
  const en=()=>!!window.StarDisplay?.en;
  const serviceInfo=[
   ['补充燃油','Refuel','选氢燃料或量子燃料，调整数量并核对费用。','Select hydrogen or quantum fuel, set the amount and review the price.'],
   ['修复船体','Repair','选择维修，核对损伤和报价，再确认服务。','Select Repair and check the damage and quote before confirming.'],
   ['补充弹药','Restock','选择重新补给，核对弹药和反制措施的补充费用。','Select Restock and review the cost for ammunition and countermeasures.']
  ];
  sheet.body.innerHTML='<div class="svc-site"><h3></h3><span></span></div><div class="ground-options"></div><section class="svc-how" aria-live="polite"><b></b><p></p></section>';
  const choices=sheet.body.querySelector('.ground-options');
  const how=sheet.body.querySelector('.svc-how');
  const serviceIcons=['M3 20h12M5 20V4h9v16M5 11h9m0 2h1a2 2 0 0 1 2 2v2.5a1.5 1.5 0 0 0 3 0V9l-4-4m4 5h-2v-3','M13 6a5 5 0 0 0-1 5l-8 7a1.7 1.7 0 0 0 2.4 2.4l7-8a5 5 0 0 0 6.5-6l-3.8 3.3-2-2 3.4-3.9A5 5 0 0 0 13 6Z','M4 19h16M5 16V8l2.5-4L10 8v8Zm9 0V8l2.5-4L19 8v8ZM5 11h5m4 0h5'];
  function explain(index){
   const info=serviceInfo[index];
   const english=en();
   [...choices.children].forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i===index));
    put(button.querySelector('b'),serviceInfo[i][english?1:0]);
    put(button.querySelector('small'),english?'':serviceInfo[i][1].toUpperCase());
   });
   const label=info?(english?info[1]:info[0]+' / '+info[1]):(english?'Select a topic':'选择一项查看步骤');
   put(how.querySelector('b'),label);
   put(how.querySelector('p'),info?info[english?3:2]:(english?'Stay in the pilot seat. Open mobiGlas and choose Landing Services.':'停稳后留在驾驶位，打开手环，进入「着陆服务」。'));
   if(info&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    how.getAnimations?.().forEach(a=>a.cancel());
    how.animate?.([{opacity:.65,transform:'translateY(.2em)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
   }
  }
  serviceInfo.forEach((_,i)=>{
   const b=el('button');b.type='button';b.setAttribute('aria-pressed','false');
   b.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+serviceIcons[i]+'"/></svg><b></b><small></small>';
   b.onclick=()=>explain(i);choices.append(b);
  });
  guide.onclick=()=>{
   if(guide.hidden)return;
   const english=en();
   const title=english?'Landing guide':'地勤指引';
   put(sheet.panel.querySelector('header strong'),title);
   sheet.panel.setAttribute('aria-label',title);
   put(sheet.panel.querySelector('header small'),english?'MOBIGLAS':'LANDING SERVICES');
   put(sheet.panel.querySelector('header button'),english?'Back　×':'返回　×');
   put(sheet.body.querySelector('.svc-site span'),english?'F1  ›  mobiGlas  ›  Landing Services':'F1  ›  手环  ›  着陆服务');
   put(sheet.foot,english?'Guide only. Review the quote and confirm in game.':'此处只显示步骤，不会下单。请在游戏手环中核价并确认。');
   sheet.panel.hidden=false;explain(-1);
  };
  document.addEventListener('sl-ground-guide',()=>{if(!guide.hidden)guide.click()});
  function update(m,travel,combat){
   const x=m?.context||{},ship=!!m?.flags?.hasVehicle,map=m?.location?.map||{};
   const site=map.site||map.place||'';
   const parked=!!(ship&&m.flags.landed===true&&x.landedKnown===true),prep=FlightStatus.preflight(m);
   const here=!!(ship&&!travel&&!combat&&(x.armistice===true||parked)&&(/station|gateway|spaceport|harbor|port tressler|baijini|orbituary|checkmate|grim ?hex|area ?18|orison|lorville|levski|new babbage|patch city|rat.s nest|refueling|fuel .n supplies|endgame|dudley/i.test(site)||m.location?.localService));
   const command=FlightStatus.launchKey(m);
   const on=command==='power',off=command==='ready',engine=command==='engine';
   const visible=!!(ship&&x.role==='PILOT'&&!travel&&!combat&&command&&host.dataset.page!=='combat'&&host.dataset.page!=='work'&&(prep||off||engine));
   startAction=visible?command:'';
   hot.hidden=!visible;host.classList.toggle('cold',visible);
   if(visible){
    const phase=FlightDeck.state(command);
    const pending=phase==='pending'||phase==='sent'||performance.now()-lastStart<1450;
    const can=FlightDeck.enabled(m,command);
    hot.dataset.state=pending?'pending':can?'available':m.control?.locked?'locked':'missing';
    const icon=pending?'pending':!can?'lock':command;
    if(hot.dataset.icon!==icon){
     hot.dataset.icon=icon;symbol.setAttribute('d',icons[icon]);symbol.setAttribute('fill',icon==='ready'?'currentColor':'none');
    }
    hot.dataset.command=command;hot.disabled=pending||(!can&&!m.control?.locked);
    const name=on?['一键关闭','POWER OFF']:off?['一键启动','START']:['启动引擎','ENGINE ON'];
    put(hot.querySelector('b'),pending?(en()?'WAIT':'等待回传'):name[en()?1:0]);
    put(hot.querySelector('small'),pending||en()?'':hot.dataset.state==='locked'?'LOCK':can?name[1]:'N/A');
    hot.title=m.control?.locked?(en()?'Allow touch on your PC first':'请先在电脑授权触控'):!can?(en()?'Action unavailable':'游戏未提供此操作'):name.join(' / ');hot.setAttribute('aria-label',name[en()?1:0]);
   }
   tools.hidden=!here;n.service.classList.toggle('local-service',here);
   if(!here){guide.hidden=true;sheet.close();return}
   put(n['service-label'],'本站服务 / LOCAL');
   const place=placeName(map.system,map.place||map.site,map.zh);
   put(n.facility,place);
   put(sheet.body.querySelector('h3'),place);
   for(const [k,b] of Object.entries(buttons)){
    b.hidden=!FlightDeck.enabled(m,k);
    const phase=FlightDeck.state(k);
    b.dataset.state=phase;b.disabled=phase==='pending'||phase==='sent';
    put(b.firstChild,phase==='sent'?'已发送':phase==='pending'?'发送中':k==='atc'?'申请起降':k==='dock'?'申请对接':'申请装卸区');
   }
   guide.hidden=!parked;put(guide,en()?'GUIDE ↗':'地勤指引 ↗');
   if(guide.hidden)sheet.close();
  }
  return {update};
 }
 return {wallet,popup,services,bill,placeName};
})();
