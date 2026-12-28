// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const Utility=(()=>{
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n};
 const put=(n,text)=>{if(n.textContent!==text)n.textContent=text};
 function popup(host,cls,title,sub){
  const panel=el('aside','util-popup '+cls);panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label',title);
  panel.innerHTML='<section><header><strong></strong><small></small><button aria-label="关闭">返回　×</button></header><main></main><footer></footer></section>';
  panel.querySelector('strong').textContent=title;panel.querySelector('small').textContent=sub;
  const close=()=>{panel.hidden=true};
  panel.querySelector('button').onclick=close;panel.onclick=e=>{if(e.target===panel)close()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  host.append(panel);return {panel,close,body:panel.querySelector('main'),foot:panel.querySelector('footer')};
 }
 function bill(w,details,demo){
  const S=window.StarStatements
  return S.exportText(S.select([w],{key:'session'}),details,demo,!!window.StarDisplay?.en)
 }
 // Server metrics sit in the same two slots as the balance switch. Keep a
 // valid reading usable when the other one has not arrived yet.
 function netStatus(m){
  const a=m?.telemetry
  const server=Number.isFinite(a?.serverFps)&&a.serverFps>=0,ping=Number.isFinite(a?.ping)&&a.ping>=0
  if(server&&ping)return ''
  if(server)return 'ping'
  if(ping)return 'server'
  return a?.debugAvailable===false?'debug':'waiting'
 }
 function netHint(m){
  const en=window.StarDisplay?.en
  switch(netStatus(m)){
   case 'debug':return en?'No debug data · Tap FPS':'未收到调试数据 · 点 FPS'
   case 'server':return en?'Waiting for server FPS':'等待服务器帧率'
   case 'ping':return en?'Waiting for ping':'等待游戏延迟'
   case 'waiting':return en?'Waiting for game stats · Tap FPS':'等待网络统计 · 点 FPS'
   default:return ''
  }
 }
 function wallet(host,targets,before,ground=false){
  const local=(a,b)=>window.StarDisplay?.en?b:a,S=window.StarStatements
  const inline=el('div','cash-strip');inline.hidden=true
  inline.innerHTML='<button class="cash-value" title="点按切回网络统计"><span>余额 aUEC</span><b></b></button><button class="cash-open">明细 <small>↗︎</small></button>'
  before.before(inline)
  const dialog=popup(host,'cash-panel',local('余额明细','Balance history'),'aUEC'),body=dialog.body
  body.innerHTML='<div class="cash-picker"></div><div class="cash-sum"></div><div class="cash-hint"></div><div class="cash-list"></div><textarea aria-label="可复制账单" hidden readonly></textarea>'
  dialog.foot.innerHTML='<span role="status"></span><button class="copy-sum">'+local('复制变动汇总','Copy summary')+'</button><button class="copy-full">'+local('复制明细','Copy details')+'</button>'
  const input=body.querySelector('textarea'),status=dialog.foot.querySelector('span'),list=body.querySelector('.cash-list')
  const picker=body.querySelector('.cash-picker'),history=el('button','cash-history',local('历史记录','History')),period=el('select','cash-period')
  const range=S.controls(picker,local,'cash')
  picker.prepend(history);picker.insertBefore(period,range.wrap)
  period.setAttribute('aria-label',local('连接时段','Session'))
  let showing=false,data=null,record='',isDemo=false,older=[],pending=0,historyHint='',complete=null,view=null,loaded=false,fetching=false
  function resetHistory(){
   pending++;older=[];historyHint='';history.disabled=false;view=null;loaded=fetching=false;complete=null
   period.replaceChildren(new Option(local('当前连接','Current session'),'0'));period.disabled=true;period.value='0';period.hidden=false
   range.reset()
  }
  async function loadHistory(previous=false){
   if(!data||isDemo||fetching)return
   const work=++pending
   history.disabled=fetching=true;record='';render()
   const reply=await Promise.resolve().then(()=>window.monitor?.walletHistory?.()).catch(()=>null)
   if(work!==pending)return
   history.disabled=fetching=false
   if(!reply||reply.state!=='ready'){
    historyHint=reply?.state==='offline'?local('尚未确认当前角色，请稍后重试。','Character unavailable. Retry shortly.'):local('加密历史暂不可用，旧文件已保留。','Encrypted history unavailable. Existing files are unchanged.')
    loaded=false;older=[];complete=null;period.value='0';period.disabled=true
   }else{
    loaded=true;older=reply.sessions||[];complete=reply.active?.start===data.start?reply.active:null
    period.replaceChildren(new Option(local('当前连接','Current session'),'0'))
    older.forEach((s,i)=>period.add(new Option(S.stamp(s.start)+' · '+s.rows.length+local(' 笔',' entries'),String(i+1))))
    period.disabled=!older.length
    if(previous){range.picker.value='session';range.display();period.value=older.length?'1':'0'}
    historyHint=!older.length&&previous?local('暂无其他连接记录。','No earlier sessions.'):''
   }
   record='';list.scrollTop=0;render()
  }
  history.onclick=()=>loadHistory(range.picker.value==='session'&&!loaded)
  const changed=()=>{
   record='';list.scrollTop=0
   if(range.picker.value!=='session'&&!isDemo&&!loaded&&!fetching)void loadHistory()
   else render()
  }
  period.onchange=changed;range.listen(changed);resetHistory()
  function active(){
   if(!(data.rowCount>data.rows.length))return data
   if(!complete||complete.start!==data.start)return null
   if(complete.at===data.at&&complete.total===data.total)return complete
   const i=data.rows.findIndex(r=>r[0]===complete.at&&r[2]===complete.total)
   if(i<0)return null
   complete={...data,rows:[...data.rows.slice(0,i),...complete.rows].slice(0,S.limit)}
   return complete
  }
  function render(){
   const show=showing&&!!data
   inline.hidden=!show
   for(const t of targets)t.hidden=show
   if(!show){dialog.close();return}
   put(inline.querySelector('b'),S.fmt(data.total))
   inline.classList.toggle('large',data.total.length>10)
   if(dialog.panel.hidden||record===data.at)return
   record=data.at
   const q=range.q(),index=Number(period.value)||0,live=active(),session=q.key==='session'
   period.hidden=!session
   const missing=!isDemo&&(!session&&!loaded||!live&&(!session||!index))
   view=missing||fetching?null:S.select([live||data,...older],{...q,index})
   for(const b of dialog.foot.querySelectorAll('button'))b.disabled=!view?.rows.length
   const summary=body.querySelector('.cash-sum'),hint=body.querySelector('.cash-hint')
   summary.replaceChildren();list.replaceChildren();input.hidden=true;input.value=''
   put(status,local('复制不含账号和余额','No name or balance copied'))
   if(!view){
    put(hint,fetching?local('正在读取历史…','Loading history…'):missing?historyHint||local('请点历史记录，读取完整时段。','Tap History for the full period.'):local('请选择有效的起止时间。','Choose a valid date range.'))
    return
   }
   const {rows,total,plus,minus,net}=view
   for(const [l,v] of [[session?local('余额','Balance'):local('末笔余额','Last balance'),total==null?'—':S.fmt(total)],[local('增加','In'),S.sign(plus)],[local('减少','Out'),S.fmt(-minus)],[local('净变化','Net'),S.sign(net)]]){
    const box=el('div');box.append(el('small','',l),el('b','',v));summary.append(box)
   }
   put(hint,(isDemo?local('演示 · ','DEMO · '):'')+rows.length+local(' 笔 · ',' entries · ')+(view.limited?local('最近 1,000 笔以内 · ','Latest 1,000 · '):'')+(historyHint||local('在线余额差额，按本地时间筛选。','Observed changes in local time.')))
   const batch=document.createDocumentFragment()
   if(!rows.length)batch.append(el('p','',local('选定时段暂无变动。','No recorded changes in this period.')))
   for(const [t,d,end] of rows){
    const line=el('div',BigInt(d)>0n?'income':'expense')
    line.append(el('time','',S.stamp(t)),el('span','',BigInt(d)>0n?local('增加','In'):local('减少','Out')),el('b','',S.sign(d)),el('span','',local('余额 ','Balance ')+S.fmt(end)))
    batch.append(line)
   }
   list.append(batch)
  }
  let netState='',netLanguage,netHelp
  function showStatsHelp(){
   if(!netHelp){
    netHelp=popup(host,'sl-net-help',local('游戏网络统计','Game network stats'),'FPS  /  PING')
    const balance=el('button','sl-net-balance')
    balance.onclick=()=>{if(data){netHelp.close();showing=true;render()}}
    netHelp.foot.append(balance)
   }
   const text=netState==='debug'?local(
    '游戏还没有发来调试数据。请在游戏设置中检查下列选项。',
    'The game has not sent debug data. Check these settings in Star Citizen.'):
    netState==='server'?local(
     '已收到游戏延迟。服务器上报帧率后，FPS 会自动显示。',
     'Ping is live. FPS will appear when the server reports it.'):
    netState==='ping'?local(
     '已收到服务器帧率。游戏上报网络往返时间后，延迟会自动显示。',
     'Server FPS is live. Ping will appear once the game reports a round trip.'):
    local('等待游戏服务器连接和统计数据。进入游戏后，读数会自动更新。',
     'Waiting for the game server connection and its statistics. Readings update automatically in game.')
   const {panel,body,foot}=netHelp
   const title=local('游戏网络统计','Game network stats')
   panel.setAttribute('aria-label',title);put(panel.querySelector('strong'),title)
   put(panel.querySelector('header button'),local('返回 ×','Back ×'))
   body.replaceChildren(el('p','',text))
   if(netState==='debug'){
    body.append(el('p','',local('游戏设置 → 通讯、FOIP、VR 与头部追踪','Options → Comms, FOIP, VR & Head Tracking')),
     el('b','',local('游戏遥测调试信息 · Game Telemetry Debug Info → 是','Game Telemetry Debug Info → Yes')))
   }
   body.append(el('p','',local('这里显示游戏服务器帧率和游戏往返延迟。无需打开远程遥测。',
    'These are server FPS and in-game ping. Remote telemetry is not required.')))
   foot.firstChild.hidden=!data;put(foot.firstChild,local('查看余额','Show balance'))
   panel.hidden=false
   panel.querySelector('header button').focus({preventScroll:true})
  }
  function updateStats(m){
   const state=m?netStatus(m):'',en=!!window.StarDisplay?.en
   if(netLanguage===en&&state===netState)return
   netLanguage=en;netState=state
   netHelp?.close()
   targets.forEach((a,i)=>{
    const missing=!!state&&state!==(i===0?'ping':'server')
    a.toggleAttribute('data-net-help',missing)
    a.title=missing?local('点按查看游戏网络统计说明','Tap for game network help'):local('点按查看余额 / aUEC','Tap for balance / aUEC')
   })
  }
  for(const a of targets){
   a.setAttribute('role','button');a.tabIndex=0
   a.onclick=()=>{if(a.hasAttribute('data-net-help'))showStatsHelp();else if(data){showing=true;render()}}
   a.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();a.click()}}
  }
  inline.firstChild.onclick=()=>{showing=false;render()}
  inline.lastChild.onclick=()=>{
   dialog.panel.hidden=false;record='';resetHistory();history.hidden=isDemo
   if(data.rowCount>data.rows.length&&!isDemo)void loadHistory()
   else render()
  }
  async function copy(detailed){
   const v=view,s=S.exportText(v,detailed,isDemo,!!window.StarDisplay?.en)
   if(!s||!data)return
   let ok=false
   try{await navigator.clipboard.writeText(s);ok=true}catch{
    if(v!==view||dialog.panel.hidden)return
    input.hidden=false;input.value=s;input.focus();input.select();input.setSelectionRange(0,s.length)
    try{ok=document.execCommand('copy')}catch{}
    if(ok)input.hidden=true
   }
   if(v===view)put(status,ok?local('已复制到剪贴板，去聊天框粘贴','Copied. Paste into chat'):local('请长按复制所选文字','Long press to copy'))
  }
  dialog.foot.querySelector('.copy-sum').onclick=()=>copy(false)
  dialog.foot.querySelector('.copy-full').onclick=()=>copy(true)
  function update(m,blocked,statsAllowed=true){
   updateStats(statsAllowed?m:null)
   if(netHelp&&!netHelp.panel.hidden)netHelp.foot.firstChild.hidden=blocked||!m?.wallet
   const a=m?.wallet
   if(blocked||!a||data&&(data.start!==a.start||isDemo!==(m.source==='demo'))){
    if(data||showing){resetHistory();showing=false;data=null;record='';list.replaceChildren();body.querySelector('.cash-sum').replaceChildren();input.value='';render()}
    if(blocked||!a)return
   }
   isDemo=m.source==='demo';data=a;render()
  }
  return {update}
 }
 function shortPlace(system,name,zh){
  const str=typeof name==='string'?name.trim():'';
  const ref=typeof SiteGuide5!=='undefined'&&str?SiteGuide5.find(system,str):null;
  const cn=typeof zh==='string'&&/[\u3400-\u9fff]/.test(zh)?zh:'';
  if(window.StarDisplay?.en)return ref?.name||str||cn||'—';
  const body=typeof SiteGuide5!=='undefined'?SiteGuide5.bodies?.[SiteGuide5.bodyName(str)]?.[2]:'';
  const builtins={stanton:'斯坦顿',pyro:'派罗',nyx:'尼克斯',crusader:'十字军',arccorp:'弧光星',microtech:'微科星',hurston:'赫斯顿',orison:'奥里森','area18':'十八区','new babbage':'新巴贝奇',lorville:'罗威尔',levski:'列夫斯基','grim hex':'六角湾','grimhex':'六角湾','seraphim station':'炽天使空间站'};
  const local=cn||ref?.zh||body||builtins[str.toLowerCase()];
  if(local)return local;
  if(typeof SiteGuide5!=='undefined'&&str&&str.length<=96){const extra=SiteGuide5.rows.find(row=>row.system===String(system).toLowerCase()&&row.name===str);if(extra?.zh)return extra.zh}
  return str||'—';
 }
 function placeName(system,name,zh){
  const ref=typeof SiteGuide5!=='undefined'&&name?SiteGuide5.find(system,name):null;
  const hasCJK=s=>/[\u3400-\u9fff]/.test(s||'');
  const left=hasCJK(zh)?zh:ref?.zh||(name?shortPlace(system,name,zh):zh);
  const right=hasCJK(name)?ref?.name||name:name||ref?.name;
  if(window.StarDisplay?.en)return right||left||'';
  return [...new Set([left,right].filter(Boolean))].join(' / ');
 }
 function services(host,n){
  const tools=el('div','port-actions');n.service.append(tools);
  const hot=el('button','ready-button');hot.hidden=true;hot.type='button';
  let startAction='',pressed='',startDirection='';
  hot.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v10M7 5a9 9 0 1 0 10 0"/></svg><b></b><small></small>';
  const symbol=hot.querySelector('path'),icons={
   ready:'M6 4l13 8-13 8z',power:'M12 2v10M7 5a9 9 0 1 0 10 0',engine:'M3 5l7 7-7 7M12 5l7 7-7 7',engineOff:'M12 5l-7 7 7 7M21 5l-7 7 7 7',
   pending:'M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
  };
  FlightDeck.guardGesture(hot,'ready');
  hot.onpointerdown=()=>{pressed=startAction;startDirection=hot.dataset.intent};
  hot.onpointercancel=()=>{pressed=''};
  hot.onclick=e=>{
   const changed=e.detail>0&&(pressed!==startAction||startDirection!==hot.dataset.intent);pressed='';
   if(changed)return;
   if(!startAction||hot.disabled)return;
   FlightDeck.launch(startAction);
  };n.mode.before(hot);
  const buttons={};
  const actions=[['atc','申请起降','ATC'],['cargo','申请装卸区','CARGO'],['dock','申请对接','DOCK']];
  for(const [k,zh,en] of actions){
   const b=buttons[k]=el('button');b.dataset.key=k;b.append(el('b','',zh),el('small','',en));FlightDeck.guardGesture(b,k);b.onclick=()=>FlightDeck.press(k);tools.append(b)
  }
  const guide=el('button','service-guide','地勤服务');guide.hidden=true;tools.append(guide);
  const sheet=popup(host,'service-sheet','着陆服务','LANDING SERVICES');
  const en=()=>!!window.StarDisplay?.en;
  let onPad=false;
  const serviceInfo=[['补充燃油','Refuel'],['修复船体','Repair'],['补充弹药','Restock']];
  sheet.body.innerHTML='<div class="svc-site"><h3></h3><span></span></div><div class="ground-options"></div>';
  const choices=sheet.body.querySelector('.ground-options');
  sheet.foot.setAttribute('role','status');
  const local=(zh,english)=>en()?english:zh;
  // The game exposes a toggle, not the current wrist state. Consume the
  // first deliberate choice only. Switching topics must never send it twice.
  let wristState='',owner='',epoch=0,used=false,cooling=false,note=0;
  function resetWrist(fresh=false){
   epoch++;if(fresh)used=false;clearTimeout(note);note=0;
  }
  function wristUI(){
   if(sheet.panel.hidden||note)return;
   const line=!onPad?local('请先着陆，留在驾驶席。','Land and stay in the pilot seat.'):
    wristState==='locked'?local('只读模式。请在游戏里按 F1 打开手环。','Read only. Press F1 in game.'):
    wristState!=='live'?local('请在游戏里按 F1，选择「着陆服务」。','Press F1 and select Landing Services in game.'):
    used||cooling?local('请在手环里选择「着陆服务」，核对费用。','Select Landing Services and review the quote in game.'):
    local('点一项切换手环。手环已打开时请直接在游戏中操作。','Tap once for mobiGlas. Already open? Continue in game.');
   put(sheet.foot,line);
  }
  function flash(line){
   clearTimeout(note);put(sheet.foot,line);
   note=setTimeout(()=>{note=0;wristUI()},2200);
  }
  async function sendWrist(e){
   if(!e.isTrusted||sheet.panel.hidden||document.hidden||wristState!=='live'||used||cooling)return;
   used=true;const id=epoch;
   flash(local('正在请求手环…','Requesting mobiGlas…'));
   const code=await FlightDeck.press('mobiglas').catch(()=>null);
   if(id!==epoch||sheet.panel.hidden)return;
   flash(code==='OK'?local('手环请求已发送，请在游戏里继续。','mobiGlas request sent. Continue in game.'):
    code==='FILTERED'||code==='MAP_INACTIVE'?local('游戏暂不允许，请在游戏里按 F1。','Unavailable in this mode. Try F1 in game.'):
    code==='RATE_LIMITED'?local('刚操作过，请先查看手环。','Recent request. Check your wrist first.'):
    local('未确认请求，请在游戏中查看手环。','Not confirmed. Check mobiGlas in game.'));
  }
  const serviceIcons=['M3 20h12M5 20V4h9v16M5 11h9m0 2h1a2 2 0 0 1 2 2v2.5a1.5 1.5 0 0 0 3 0V9l-4-4m4 5h-2v-3','M13 6a5 5 0 0 0-1 5l-8 7a1.7 1.7 0 0 0 2.4 2.4l7-8a5 5 0 0 0 6.5-6l-3.8 3.3-2-2 3.4-3.9A5 5 0 0 0 13 6Z','M4 19h16M5 16V8l2.5-4L10 8v8Zm9 0V8l2.5-4L19 8v8ZM5 11h5m4 0h5'];
  function explain(index){
   const english=en();
   [...choices.children].forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i===index));
    put(button.querySelector('b'),serviceInfo[i][english?1:0]);
    put(button.querySelector('small'),english?'':serviceInfo[i][1].toUpperCase());
   });
   wristUI();
  }
  serviceInfo.forEach((_,i)=>{
   const b=el('button');b.type='button';b.setAttribute('aria-pressed','false');
   b.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+serviceIcons[i]+'"/></svg><b></b><small></small>';
   FlightDeck.guardGesture(b,'mobiglas');
   b.onclick=e=>{explain(i);sendWrist(e)};choices.append(b);
  });
  guide.onclick=()=>{
   if(guide.hidden)return;
   const english=en();
   const title=english?'Landing Services':'地勤服务';
   put(sheet.panel.querySelector('header strong'),title);
   sheet.panel.setAttribute('aria-label',title);
   put(sheet.panel.querySelector('header small'),'MOBIGLAS');
   put(sheet.panel.querySelector('header button'),english?'Back　×':'返回　×');
   put(sheet.body.querySelector('.svc-site span'),english?'F1  ›  mobiGlas  ›  Landing Services':'F1  ›  手环  ›  着陆服务');
   resetWrist(true);sheet.panel.hidden=false;explain(-1);
  };
  document.addEventListener('sl-ground-guide',()=>{if(!guide.hidden)guide.click()});
  function update(m,travel,combat){
   const x=m?.context||{},ship=!!m?.flags?.hasVehicle,map=m?.location?.map||{};
   const site=map.site||map.place||'';
   const parked=!!(ship&&m.flags.landed===true&&x.landedKnown===true),prep=FlightStatus.preflight(m);
   const port=m?.location?.port,facility=m?.location?.service;
   const named=port||facility?.quality==='onsite'&&{name:facility.name,zh:facility.nameZh}||
    (/station|gateway|spaceport|harbor|port tressler|baijini|orbituary|checkmate|grim ?hex|area ?18|orison|lorville|levski|new babbage|patch city|rat.s nest|refueling|fuel .n supplies|endgame|dudley/i.test(site)?{name:site,zh:map.zh}:null);
   // The SDK lists callable actions even beyond approach range. Keep a manual
   // request available in SCM as well as NAV, with no promise of authorization.
   const airport=!!(named||m?.location?.localService||x.armistice===true||parked||x.gear==='DEPLOYED');
   // A transient threat must not resize the entire pilot panel. Keep the
   // service controls registered and suspend input until the alert clears.
   const pilot=ship&&x.role==='PILOT'&&!travel;
   const quiet=!!FlightStatus.threat(m);
   if(tools.inert!==quiet){tools.inert=quiet;if(quiet)sheet.close()}
   n.service.dataset.quiet=String(quiet);
   // Undefined as DOMTokenList.toggle's optional force inverts the class once per frame.
   const here=pilot&&(airport||m?.control?.keys?.includes('atc')===true);
   onPad=parked;
   const a=m?.control,ok=here&&!quiet&&onPad&&!a?.locked&&a?.keys?.includes('mobiglas')&&a.token;
   const next=ok?'live':a?.locked?'locked':'manual';
   const who=ok?[String(a.token).split('-')[0],m.ship?.className,x.seatName].join('|'):'';
   const held=ok&&['pending','sent'].includes(FlightDeck.state('mobiglas'))||false;
   if(cooling!==held){cooling=held;wristUI()}
   if(next!==wristState||who!==owner){
    wristState=next;owner=who;resetWrist();wristUI();
   }
   const command=FlightStatus.launchKey(m);
   const on=command==='power',off=command==='ready',engine=command==='engine';
   const visible=!!(ship&&x.role==='PILOT'&&!travel&&!combat&&command&&host.dataset.page!=='combat'&&host.dataset.page!=='work'&&(prep||off||engine));
   startAction=visible?command:'';
   hot.hidden=!visible;host.classList.toggle('cold',visible);
   if(visible){
    const phase=FlightDeck.state(command);
    const pending=phase==='pending'||phase==='sent';
    const mainOnly=pending&&FlightPower.supply(m)===true&&x.power?.engine===false;
    const can=FlightDeck.enabled(m,command);
    hot.dataset.state=pending?'pending':can?'available':m.control?.locked?'locked':'missing';
    const stopEngine=engine&&x.power?.engine===true;
    hot.dataset.intent=stopEngine?'engineOff':command;
    const icon=pending?'pending':!can?'lock':stopEngine?'engineOff':command;
    if(hot.dataset.icon!==icon){
     hot.dataset.icon=icon;symbol.setAttribute('d',icons[icon]);symbol.setAttribute('fill',icon==='ready'?'currentColor':'none');
    }
    hot.dataset.command=command;hot.disabled=pending||(!can&&!m.control?.locked);
    const name=on?['一键关闭','POWER OFF']:off?['一键启动','START']:stopEngine?['关引擎','ENG OFF']:window.latitudePrefs?.pilotControls==='independent'?['开引擎','ENG ON']:['启动引擎','ENGINE ON'];
    const title=pending?(mainOnly&&!stopEngine?(en()?'POWER ON':'主电已开'):(en()?'WAIT':'等待回传')):name[en()?1:0];
    put(hot.querySelector('b'),title);
    put(hot.querySelector('small'),mainOnly&&!stopEngine?(en()?'WAIT ENG':'引擎待确认'):pending||en()?'':hot.dataset.state==='locked'?'LOCK':can?name[1]:'N/A');
    hot.title=m.control?.locked?(en()?'Allow touch on your PC first':'请先在电脑授权触控'):!can?(en()?'Action unavailable':'游戏未提供此操作'):name.join(' / ');hot.setAttribute('aria-busy',String(pending));hot.setAttribute('aria-label',title);
   }
   tools.hidden=!here;n.service.classList.toggle('local-service',here);
   if(!here){guide.hidden=true;sheet.close();return}
   const recent=port?.source==='recent',manual=!named&&!airport;
   const place=named?placeName(map.system,named.name,named.zh):en()?'Station pending':'等待站点定位';
   const caption=recent?['最近定位','LAST SEEN']:named?['本站服务','LOCAL']:['空管服务','ATC'];
   const ruin=FlightDeck.cargoAtRuin(m);
   if(!manual||!facility?.name){
    put(n['service-label'],ruin?(en()?'F11 · Cargo':'F11 · 货运'):en()?caption[1]:caption.join(' / '));
    put(n.facility,place);
    n.facility.title=place;
   }else n.facility.title=n.facility.textContent;
   n.service.dataset.port=recent?'recent':named?'current':manual?'manual':'locating';
   put(sheet.body.querySelector('h3'),place);
   for(const [k,zh,english] of actions){
    const b=buttons[k],enabled=FlightDeck.enabled(m,k);
    b.hidden=k!=='atc'&&(!enabled||manual);
    b.title=k==='atc'?(en()?'Request ATC. Wait for in-game clearance.':'呼叫空管，以游戏内实际许可为准'):k==='cargo'&&ruin?FlightDeck.cargoHint(en()):'';
    b.setAttribute('aria-disabled',String(!enabled));
    const phase=FlightDeck.state(k);
    if(b.dataset.state!==phase)b.dataset.state=phase;
    const pending=phase==='pending'||phase==='sent';
    b.disabled=pending;
    if(b.getAttribute('aria-busy')!==String(pending))b.setAttribute('aria-busy',String(pending));
    b.dataset.hold=String(FlightDeck.holdStill());
    put(b.firstChild,phase==='sent'?local('已发送','Sent'):phase==='pending'?local('发送中','Sending'):local(zh,english));
    put(b.lastChild,en()&&!pending?'':english);
   }
   guide.hidden=false;put(guide,en()?'SERVICE':'地勤服务');
   if(!sheet.panel.hidden&&sheet.panel.dataset.parked!==String(parked)){
    sheet.panel.dataset.parked=String(parked);explain([...choices.children].findIndex(b=>b.getAttribute('aria-pressed')==='true'));
   }
  }
  return {update};
 }
 return {wallet,popup,services,bill,placeName,shortPlace,netHint};
})();
