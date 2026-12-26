// Star Latitude · fire-control instrument. Live seat settings only. No firing or targeting.
'use strict';
const FireControl=(()=>{
 const fold=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\b(laser|ballistic|energy)\b/g,'').replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const active=m=>{
  const x=m?.context;
  if(!x||m.flags?.onFoot||x.motion==='ON_FOOT'||x.motion==='EVA')return false;
  // Remote gunners may still report CREW, and static turrets have no vehicle frame.
  return x.op==='TURRET'||x.role==='GUNNER'||(x.turret===true&&x.role!=='PILOT'&&x.motion==='SEATED')
 };

 function lookup(guns) {
  const exact=new Map();
  const trim=s=>fold(String(s||'').replace(/^@?item[_-]?name[_-]?/i,'').replace(/(?:_short|_itemname)$/i,''));
  const add=(key,g)=>{
   if(key)exact.set(key,!exact.has(key)||exact.get(key)===g?g:null)
  };
  for(const [id,g] of Object.entries(guns)){
   for(const n of [id,g.name,g.zh,...(Array.isArray(g.aliases)?g.aliases:[])]){
    const token=trim(n);
    add(token,g);
    if(token.length>3)add(token.replace(/(?:repeater|cannon|gatling|scattergun|autocannon)$/,''),g)
   }
  }
  return name=>{
   const candidates=new Set();
   for(let row of String(name||'').slice(0,240).split(/\\n|\r?\n|[|/]/)){
    row=row.replace(/<[^>]{1,64}>/g,' ').trim();
    const token=trim(row);
    if(!token||token==='unnamedweapon')continue;
    if(exact.has(token)){const v=exact.get(token);if(v)candidates.add(v);continue}
    const core=trim(row.replace(/^S[1-9]\s+/i,'').replace(/^(?:Klaus\s*&\s*Werner|Klaus\s*Werner|Behring|K&W|Kastak Arms)\s+/i,'')
     .replace(/(?:\s+(?:[Ll]aser|[Bb]allistic|[Ee]nergy|[Pp]lasma))?\s*(?:[Rr]epeater|[Cc]annon|[Gg]atling|[Ss]cattergun|[Aa]utocannon|激光速射炮|激光加农炮|加农炮|实弹加特林|速射炮)$/,'')
     .replace(/^[A-Za-z]{1,4}[- ]?\d{2,4}\s*(?=[\u3400-\u9fff])/,''));
    if(core&&exact.get(core))candidates.add(exact.get(core))
   }
   return candidates.size===1?[...candidates][0]:null
  }
 }
 // Translate only known seat terms. Unknown named seats and custom presets
 // keep the string supplied by the game, including a unique mount number.
 const seatLabels={
  turret:'炮塔',gunner:'炮手席',gunnerseat:'炮手席',turretgunner:'炮手席',turretgunnerseat:'炮手席',
  turretseat:'炮手席',mannedturret:'有人炮塔',mannedturretseat:'有人炮塔席',remoteturret:'遥控炮塔',
  remoteturretseat:'遥控炮塔席',remotegunner:'遥控炮手',remotegunnerseat:'遥控炮手席',remoteoperator:'遥控操作席',
  remoteturretoperator:'遥控炮塔操作席',mannedgunner:'有人炮手席',turretoperator:'炮塔操作席',
  turretemplacement:'固定炮位',gunneryseat:'炮手席',ballturret:'球形炮塔',mannedturretgunner:'有人炮手席',
  remoteturretgunner:'遥控炮手席',remote:'遥控席',manned:'有人席'
 };
 const directions={fore:'前',front:'前',forward:'前',rear:'后',back:'后',aft:'后',port:'左舷',left:'左舷',
  starboard:'右舷',stbd:'右舷',right:'右舷',upper:'上方',top:'上方',lower:'下方',bottom:'下方',nose:'机首',tail:'机尾',dorsal:'背部',ventral:'腹部'};
 function seatTitle(raw,en=false){
  if(en||!raw||typeof raw!=='string')return raw;
  const s=raw.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[_()\[\]-]/g,' ').trim();
  const index=s.match(/\s*#?(\d{1,3})$/);
  const words=(index?s.slice(0,index.index):s).trim().split(/\s+/);
  const pos=words.filter(x=>Object.prototype.hasOwnProperty.call(directions,x));
  const key=words.filter(x=>!Object.prototype.hasOwnProperty.call(directions,x)).join('');
  if(!Object.prototype.hasOwnProperty.call(seatLabels,key))return raw;
  const suffix=pos.map(x=>directions[x]).join('');
  return seatLabels[key]+(index?' '+index[1]:'')+(suffix?' · '+suffix:'')
 }
 function presetTitle(raw,en=false){
  if(en||!raw||typeof raw!=='string')return raw;
  const words=raw.trim().replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ');
  const m=/^(?:weapons?\s+)?(group|preset)\s*#?(\d{1,3})$/i.exec(words);
  if(m)return (/group/i.test(m[1])?'武器组 ':'预设 ')+m[2];
  const p={default:'默认',allweapons:'全部武器',allguns:'全部机炮',primary:'主武器',secondary:'副武器',mainbattery:'主炮组',primaryweapons:'主武器',secondaryweapons:'副武器'};
  const key=words.toLowerCase().replace(/\s+/g,'');
  return Object.prototype.hasOwnProperty.call(p,key)?p[key]:raw
 }
 function damageSummary(group,find,hp){
  const active=Array.isArray(group)?group.filter(w=>w.preset===true):[];
  let peak=0,known=0;
  for(const w of active){
   const value=find(w.name)?.dps;
   if(Number.isFinite(value)&&value>0){peak+=value;known++}
  }
  const complete=active.length>0&&known===active.length;
  return {known,count:active.length,peak:complete?peak:null,time:complete&&Number.isFinite(hp)&&hp>0?hp/peak:null}
 }
 const warn=v=>/^(?:MINOR|MAJOR)_(?:ON|FLASHING)$/.test(v);
 const showNumber=n=>Number.isFinite(n)?String(Math.round(n*10)/10):'—';
 function mount(host,{demo=false}={}){
  const box=document.createElement('section');
  box.setAttribute('aria-label','炮位火控 / Fire control');box.hidden=true;
  box.className='brand-surface sl-fire';
  const deck=(tag,cls,parent,copy)=>{
   const el=document.createElement(tag);if(cls)el.className=cls;if(copy)el.textContent=copy;parent.append(el);return el
  };
  const put=(e,v)=>{if(e.textContent!==v)e.textContent=v};
  const top=deck('header','fc-top',box),head=deck('div','fc-id',top);
  const renderShip=CrewStation.stationHeader(top);
  const source=deck('small','',head),seat=deck('b','',head);
  const cfg=deck('div','fc-config',top),cfgTitle=deck('small','',cfg),preset=deck('b','',cfg);
  const ready=deck('div','fc-ready',top),total=deck('strong','',ready),readyLabel=deck('span','',ready);
  const area=deck('div','fc-main',box),main=deck('div','fc-stack',area);
  const listHead=deck('div','fc-caption',main),rail=deck('div','fc-rail',main);
  const aside=deck('article','fc-info',area),specTitle=deck('div','fc-caption',aside);
  const name=deck('h2','',aside),type=deck('p','',aside),metrics=deck('div','fc-metrics',aside);
  const nums=[],labels=[];
  for(let i=0;i<3;i++){
   const row=deck('div','',metrics);labels.push(deck('small','',row));nums.push(deck('b','',row))
  }
  const powerStatus=deck('div','fc-condition',aside),link=deck('div','fc-missing',aside);
  const defense=deck('div','fc-aux',aside);
  const foot=deck('footer','fc-bottom',box),lamp=deck('span','',foot),caption=deck('span','',foot);
  document.body.append(box);

  const compare=deck('button','fc-compare',aside);compare.type='button';
  const compareLabel=deck('small','',compare),compareValue=deck('b','',compare);
  const library=deck('button','fc-library',aside);library.type='button';
  const drawer=deck('section','fc-drawer',box);drawer.hidden=true;
  drawer.setAttribute('aria-label','武器详情 / Weapon details');
  const drawerHead=deck('header','',drawer),drawerTitle=deck('b','',drawerHead),dismiss=deck('button','',drawerHead);
  dismiss.type='button';
  const groupList=deck('div','fc-sets',drawer),cards=deck('div','fc-list',drawer),drawerNote=deck('p','',drawer);
  let hp=10000,profile=null,station='live',drawerToken='',focus=null,nextFigures=0;
  function closeDrawer(refocus=true){
   if(drawer.hidden)return;drawer.hidden=true;drawerToken='';area.inert=false;
   if(refocus)focus?.focus?.({preventScroll:true})
  }
  function pageProfile(){
   if(profile)return profile;
   const row=typeof DeckIndex!=='undefined'&&last.ship&&DeckIndex.identify(last.ship);
   profile=row?SLArms.open(DeckIndex.profile(row)):null;
   return profile
  }
  function timeLabel(time){
   return Number.isFinite(time)?(time<.1?'<0.1':time.toFixed(1))+' s':'—'
  }
  function updateCompare(){
   const ws=last?.weapons?.available===false?[]:last?.weapons?.list||[];
   const a=damageSummary(ws,find,hp);
   put(compareLabel,lang('本组峰值 · 模拟 ','Group peak · test ')+hp.toLocaleString('en-US')+' HP ↗');
   put(compareValue,a.peak===null?(a.count?lang('已核对 ','Matched ')+a.known+' / '+a.count:lang('编组未回传','No group')):showNumber(a.peak)+' DPS   ·   TTK '+timeLabel(a.time));
   put(library,lang('武器详情与炮位配置  ↗','Weapons & mounts  ↗'))
  }
  function drawDrawer(){
   if(drawer.hidden||!last)return;
   const ws=last.weapons?.available===false?[]:last.weapons?.list||[];
   const db=pageProfile(),sets=db?.ref?.places?.filter(s=>/^[MRP]/.test(s.code))||[];
   const tag=JSON.stringify([station,ws,hp,en(),sel,SLArms.status?.stamp]);if(tag===drawerToken)return;drawerToken=tag;
   const pos=sets.find(x=>x.code===station);
   const live=!pos,showAll=live&&!ws.some(w=>w.preset===true);
   put(drawerTitle,lang('炮位资料','WEAPON DATA')+'  /  '+(live?lang('本席回传','REPORTED'):lang('本地配装','LOCAL FIT')));
   put(dismiss,lang('返回 ×','Back ×'));
   const oldX=groupList.scrollLeft,oldY=cards.scrollTop,rackY=cards.querySelector('.fc-rack')?.scrollTop||0;
   groupList.replaceChildren();cards.replaceChildren();
   const change=(key,label)=>{
    const b=deck('button','',groupList,label);b.type='button';b.dataset.group=key;b.setAttribute('aria-pressed',String(key===station));b.onclick=()=>{
     station=key;drawDrawer();cards.scrollTop=0;
     cards.querySelector('.fc-rack').scrollTop=0;
     groupList.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
   };
   change('live',lang('本席','Current'));
   for(const slot of sets)change(slot.code,slot.code+'  '+SLArms.station(slot,en(),true));
   const list=live?ws.map((w,i)=>({g:find(w.name),w,i})):pos.guns.map((slot,i)=>({g:SLArms.guns[db.read(pos,i)],slot,i}));
   const rack=deck('div','fc-rack',cards);
   rack.dataset.count=String(Math.min(4,list.length));
   let total=0,matched=0,n=0;
   for(const {w,slot,g,i} of list){
    const used=!live||showAll||w.preset===true;
    const card=deck('article','',rack);card.dataset.used=String(used);
    deck('small','',card,String(i+1).padStart(2,'0')+'   /   '+(live?status(w):lang('配装参考','REFERENCE'))+(live&&w.preset===false?lang(' · 组外',' · OUT'):''));
    deck('b','',card,[g?.size?'S'+g.size:slot?.size?'S'+slot.size:'',!en()&&g?.zh||g?.name||text(w?.name)||lang('空挂点','Empty')].filter(Boolean).join('  '));
    if(g){
     const detail=SLArms.desc(g,en());
     deck('span','',card,!en()&&g.zh&&g.name!==g.zh?g.name+' · '+detail:detail);
     deck('strong','',card,showNumber(g.dps)+' DPS');
     deck('small','fc-rate',card,showNumber(g.rpm)+' RPM    /    '+showNumber(g.speed)+' m/s');
     const extra=SLArms.stats?.(g);
     if(extra&&SLArms.status?.build===SLArms.data.build){
      const figures=deck('div','fc-fields',card);
      deck('small','',figures,lang('持续 ','Sustained ')+showNumber(extra.sustained)+' DPS');
      deck('small','',figures,lang('功耗参考 ','Power draw ')+showNumber(extra.power))
     }
    }else deck('span','',card,lang('未匹配唯一型号 · 不计秒伤','Unmatched model · no DPS'));
    if(used){n++;if(Number.isFinite(g?.dps)&&g.dps>0){matched++;total+=g.dps}}
   }
   if(!list.length)deck('p','fc-absent',rack,lang('本席没有武器回传。可点上方炮位查看本地配装。','No seat weapons reported. Select a mount above for its local fit.'));
   const complete=!!n&&n===matched&&!showAll;
   const stat=deck('section','fc-total',cards);
   const metrics=deck('div','fc-vitals',stat);
   const peak=deck('div','',metrics);
   deck('small','',peak,lang('编组总秒伤','GROUP PEAK'));
   const dps=deck('strong','',peak,complete?showNumber(total):'—');
   deck('span','',dps,' DPS');
   const estimate=deck('div','',metrics);
   deck('small','',estimate,lang('预计击毁时间  ·  TTK','TIME TO KILL  ·  TTK'));
   deck('strong','',estimate,complete?timeLabel(hp/total):'—');
   const hint=showAll?lang('分组未回传 · 不合并计算','Group unknown · no estimate'):
     !n?lang('没有编组武器','No weapons in group'):
     !complete?lang('已匹配 ','Matched ')+matched+' / '+n+lang(' · 无法估算',' · incomplete'):
     lang('参与计算  ','Weapons  ')+n+lang(' 门  /  理论峰值','  /  Ideal peak');
   deck('small','fc-contribution',stat,hint);
   const under=deck('section','fc-sim',cards);
   const labels=deck('div','fc-sim-title',under);
   deck('small','',labels,lang('模拟目标耐久','SIMULATED TARGET'));
   deck('b','',labels,hp.toLocaleString('en-US')+' HP');
   const d=deck('div','fc-target',under);d.setAttribute('role','group');d.setAttribute('aria-label',labels.firstChild.textContent);
   for(const h of [5000,10000,25000,50000,100000]){
    const b=deck('button','',d);b.type='button';b.setAttribute('aria-pressed',String(h===hp));
    deck('b','',b,(h/1000)+'k HP');
    deck('span','',b,complete?timeLabel(h/total):'—');
    b.onclick=()=>{
     if(h===hp)return;
     const refocus=document.activeElement===b;
     hp=h;updateCompare();drawDrawer();
     if(refocus)cards.querySelector('.fc-target [aria-pressed=true]')?.focus({preventScroll:true})
    }
   }
   const row=typeof DeckIndex!=='undefined'&&last.ship&&DeckIndex.identify(last.ship);
   const hull=row&&SLArms.armor?.(row);
   if(SLArms.reference){
    const ref=deck('div','fc-ref',under);
    if(hull){
     const prefix=hull.base?lang('基础型装甲参考','Base armour'):lang('本舰装甲参考','Ship armour');
     deck('b','',ref,prefix+'   /   '+lang('实弹阈值 ','Ballistic threshold ')+showNumber(hull.physical)+
      '   ·   '+lang('能量阈值 ','Energy threshold ')+showNumber(hull.energy)+'   ·   '+showNumber(hull.hp)+' HP');
    }
    const label=deck('span','',ref,SLArms.reference(en()));
    label.dataset.state=SLArms.status.error?'error':SLArms.status.comparison
   }
   put(drawerNote,(live?lang('本席编组','Seat group'):pos.code+' · '+(db.current()?.name||lang('出厂配置','Stock')))+'   /   '+lang('理论峰值按全部命中计算，不含护盾、装甲、散热和换弹。','Ideal damage only. Excludes shields, armour, heat and reloads.')+'   ·   '+SLArms.data.build);
   groupList.scrollLeft=oldX;cards.scrollTop=oldY;rack.scrollTop=rackY
  }
  function openDrawer(key){
   focus=document.activeElement;station=key;drawer.hidden=false;area.inert=true;drawDrawer();
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)drawer.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:174,easing:'ease-out'});
   dismiss.focus({preventScroll:true})
  }
  library.onclick=()=>openDrawer(last.weapons?.available!==false&&last.weapons?.list?.length?'live':(pageProfile()?.ref?.places?.find(p=>/^[MR]/.test(p.code))?.code||'live'));
  compare.onclick=()=>openDrawer('live');
  dismiss.onclick=()=>closeDrawer();
  drawer.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeDrawer()}};

  let sel=0,sig='',seatSig='',last=null,find;
  const en=()=>!!window.StarDisplay?.en;
  const lang=(cn,us)=>en()?us:cn;
  const text=(s,max=100)=>String(s||'').trim().slice(0,max);
  const toggles=[
 [
  "fcstagger",
  "staggeredFire",
  "交替射击",
  "STAGGER"
 ],
 [
  "fclight",
  "lightAmplification",
  "微光增强",
  "LIGHT AMP"
 ],
 [
  "fcgimbal",
  "gimbalsLocked",
  "万向节锁定",
  "GIMBAL LOCK"
 ],
 [
  "fclag",
  "useLagPips",
  "预瞄方向",
  "PIP TYPE"
 ],
 [
  "fcsingle",
  "useSinglePips",
  "单一预瞄点",
  "SINGLE PIP"
 ],
 [
  "fcline",
  "precisionLines",
  "精确线",
  "PREC. LINE"
 ],
 [
  "fcfade",
  "useFadingPips",
  "预瞄点渐隐",
  "PIP FADE"
 ],
 [
  "fcmag",
  "magnifiedUi",
  "瞄准放大",
  "MAGNIFIED"
 ],
 [
  "fcconv",
  "fallbackConvergenceDistance",
  "备用交汇",
  "CONV. FALLBACK"
 ]
];
  const consoleBar=deck('div','fc-telemetry',main);
  const buttons=new Map();
  let pending=null,receipt=0,armed=null;
  for(const [key,field]of toggles){
   const button=deck('button','fc-toggle',consoleBar);
   button.type='button';button.dataset.fc=key;
   deck('small','',button);deck('strong','',button);
   buttons.set(key,button);
   const arm=()=>{armed={key,seat:seatSig,before:last?.weapons?.[field],stamp:last?.control?.token}};
   button.onpointerdown=arm;
   button.onpointercancel=()=>{armed=null};
   button.onkeydown=e=>{if(!e.repeat&&(e.key===' '||e.key==='Enter'))arm()};
   button.onclick=async e=>{
    const press=armed||(!e.detail?{key,seat:seatSig,before:last?.weapons?.[field],stamp:last?.control?.token}:null);armed=null;
    if(document.hidden||!last||box.hidden)return;
    const why=key==='fcmag'||key==='fcconv'?lang('此项只读 · 请在游戏内调整','Read only · adjust in game'):
     last.control?.locked?lang('请在电脑配对页允许操作','Allow controls on the host'):
     demo?lang('演示模式 · 不下发指令','Demo · no commands sent'):
     typeof last.weapons?.[field]!=='boolean'?lang('本席未回传该设置','No signal for this option'):lang('此席位暂时不可操作','Not available on this seat');
    if(pending){brief(lang('等待上一项回传','Waiting for previous request'));return}
    if(!canChange(last,key)||!press?.stamp){brief(why);return}
    if(press.key!==key||press.seat!==seatSig||press.before!==last.weapons?.[field]){brief(lang('席位或状态已变化 · 请重按','State changed · press again'));return}
    const q=pending={key,field,before:press.before,until:performance.now()+3900};
    receipt=0;showOptions();let answer;
    try{answer=await window.monitor.press(key,press.stamp)}catch{answer='FAILED'}
    if(pending!==q)return;
    if(answer!=='OK'){
     pending=null;
     const reason={RATE_LIMITED:['操作过快 · 请稍等','Rate limited · wait briefly'],STALE:['状态已变 · 请重按','State changed · press again'],DENIED:['请在主机允许控制','Enable control on host'],MAP_INACTIVE:['当前模式不支持此操作','Not available in this mode'],FILTERED:['游戏暂时不允许此操作','Declined by game']};
     brief(lang(...(reason[answer]||['未执行 · 请检查游戏遥测操作','Not applied · check actions'])))
    }else q.received=true;
    showOptions()
   }
  }
  function canChange(m,k){
   return !demo&&!!m&&active(m)&&!!window.monitor?.press&&!!m.control?.token&&!m.control?.locked&&m.control?.keys?.includes(k)===true
  }
  function brief(msg){put(link,msg);receipt=performance.now()+2960}
  function showOptions(){
   if(!last||box.hidden)return;
   const data=last.weapons?.available===false?null:last.weapons;
   if(pending){
    const val=data?.[pending.field];
    if(typeof val==='boolean'&&val!==pending.before){pending=null;brief(lang('设置已回传','Update confirmed'))}
    else if(performance.now()>pending.until){pending=null;brief(lang('未收到新状态，请核对','No confirmation'))}
   }
   const activeButtons=!!data&&toggles.some(([key])=>canChange(last,key));
   if(!pending&&performance.now()>=receipt)put(link,activeButtons?lang('带箭头可调 · 其余仅显示','Arrow = adjustable · others read only'):lang('当前席位只读 · — 表示未回传','Read only · — not reported'));
   if(pending)put(link,pending.received?lang('已发送 · 等待回传','Sent · awaiting telemetry'):lang('正在发送…','Sending…'));
   for(const [key,field,zh,us] of toggles){
    const button=buttons.get(key),v=data?.[field],known=typeof v==='boolean',ok=known&&canChange(last,key),busy=pending?.key===key;
    const flag=known?(key==='fclag'?(v?lang('后导','LAG'):lang('前导','LEAD')):v?lang('开','ON'):lang('关','OFF')):'—';
    put(button.firstChild,lang(zh,us));put(button.lastChild,busy?'…':flag+(ok?' ↗':' ⓘ'));
    const state=known?(v?'on':'off'):'na';
    if(button.dataset.value!==state)button.dataset.value=state;
    const enabled=ok&&!pending;
    button.setAttribute('aria-disabled',String(!!pending));
    button.setAttribute('aria-label',lang(zh,us)+' · '+flag+(ok?'':lang(' · 查看只读说明',' · Why read only')));
    button.dataset.control=ok?'action':'read';
    button.title=ok?lang('点击切换','Press to switch'):lang('点击查看不可调原因','Press for details');
    if(button.getAttribute('aria-busy')!==String(busy))button.setAttribute('aria-busy',String(busy));
    if(button.getAttribute('aria-pressed')!==String(v))known?button.setAttribute('aria-pressed',String(v)):button.removeAttribute('aria-pressed')
   }
  }
  const label=w=>w?.name&&w.name!=='UNNAMED WEAPON'?text(w.name):lang('未识别武器','Unidentified weapon');
  const status=w=>!w?lang('无当前数据','No current data'):w.powered===false?lang('未供电','OFFLINE'):w.ready===true?lang('就绪','READY'):w.ready===false?lang('未就绪','NOT READY'):lang('未回传','UNREPORTED');
  const band=w=>w?.powered===false?'off':w?.ready===true?'ready':'wait';
  const metric=(i,field,value)=>{put(labels[i],field);put(nums[i],showNumber(value))};
  function detail(){
   if(!last)return;
   const w=last.weapons?.available===false?null:last.weapons?.list?.[sel];const g=w&&find(w.name);
   for(const btn of rail.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.barrel)===sel));
   put(specTitle,lang('单炮资料','WEAPON PROFILE')+'   /   '+(w?String(sel+1).padStart(2,'0'):'—'));
   put(name,w?(!en()&&g?.zh||g?.name||label(w)):lang('等候武器遥测','Waiting for weapons'));
   name.title=w?label(w):'';
   put(type,g?'S'+g.size+'    '+SLArms.desc(g,en()):w?lang('武器库无唯一匹配','No unique reference match'):'');
   metric(0,lang('峰值秒伤','PEAK DPS'),g?.dps);
   metric(1,lang('射速 RPM','RPM'),g?.rpm);
   metric(2,lang('弹速 m/s','m/s'),g?.speed);
   updateCompare();drawDrawer();
   put(powerStatus,status(w)+(w?.preset===true?lang('   /   当前编组','   /   ACTIVE GROUP'):w?.preset===false?lang('   /   组外','   /   OUT OF GROUP'):''));
   powerStatus.dataset.state=band(w);
   showOptions();
   put(caption,SLArms.reference?.(en(),true)||lang('单炮参数来自本地武器库','Reference data')+'   /   '+SLArms.data.build);
   if(SLArms.reference)caption.title=SLArms.reference(en())
  }
  rail.addEventListener('click',e=>{
   const btn=e.target.closest('[data-barrel]');if(!btn||!last)return;
   const i=Number(btn.dataset.barrel);if(i===sel){openDrawer('live');return}
   sel=i;detail();
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)aside.animate([{opacity:.69,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:166,easing:'ease-out'})
  });
  function update(m,k,quiet){
   if(!active(m)){
    closeDrawer(false);profile=null;pending=armed=null;receipt=0;
    if(!box.hidden){
     box.hidden=true;host.inert=false;rail.replaceChildren();sig=seatSig='';last=null
    }
    return false
   }
   const opened=box.hidden;last=m;
   if((opened||performance.now()>=nextFigures)&&SLArms.refresh){
    nextFigures=performance.now()+60000;
    void SLArms.refresh().then(changed=>{
     if(changed&&last&&!box.hidden&&find){sig='';drawerToken='';detail()}
    })
   }
   if(opened){
    host.inert=true;box.hidden=false;
    if(!quiet&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
     [top,main,aside,foot].forEach((n,i)=>n.animate([{transform:'translateY(5px)',opacity:.76},{transform:'none',opacity:1}],{duration:178,delay:24*i,fill:'backwards',easing:'cubic-bezier(.16,.8,.26,1)'}))
   }
   if(box.dataset.maker!==k)box.dataset.maker=k;
   const {context:x,weapons}=m;
   renderShip(m.ship,m.flight?.heading,k,en());
   const group=weapons?.available===false?null:weapons;
   const ws=Array.isArray(group?.list)?group.list.slice(0,96):[];
   const seatId=[text(x.seatName),text(m.ship?.className||m.ship?.name),x.role].join('|');
   if(seatSig!==seatId){closeDrawer(false);profile=null;pending=armed=null;receipt=0}
   showOptions();
   const tag=JSON.stringify([seatId,!!x.turret,group?.groupIndex,group?.preset,group?.staggeredFire,group?.countermeasures,ws,x.lamps?.wpn,x.lamps?.cool,en(),SLArms.status?.stamp]);
   if(sig===tag)return true;sig=tag;
   find??=lookup(SLArms.guns);
   const count=ws.filter(w=>w.preset===true&&w.powered!==false&&w.ready===true).length,activeCount=ws.filter(w=>w.preset===true).length;
   if(seatSig!==seatId||sel>=ws.length){sel=Math.max(0,ws.findIndex(w=>w.preset===true));rail.scrollTop=0;seatSig=seatId}
   put(source,(demo?lang('演示 · ','DEMO · '):'')+lang('炮位火控   /   FIRE CONTROL','FIRE CONTROL'));
   const rawSeat=text(x.seatName,80),rawPreset=text(group?.preset,72);
   put(seat,seatTitle(rawSeat,en())||lang('未回传座位名','Seat not reported'));seat.title=rawSeat||seat.textContent;
   put(cfgTitle,lang('当前编组','ACTIVE GROUP'));
   put(preset,presetTitle(rawPreset,en())||(Number.isInteger(group?.groupIndex)?'#'+(group.groupIndex+1):'—'));preset.title=rawPreset||preset.textContent;
   put(total,activeCount?count+' / '+activeCount:'—');
   put(readyLabel,lang('组内就绪','GROUP READY'));
   defense.replaceChildren();
   for(const [kind,cn]of [['DECOY','热诱弹'],['NOISE','噪声场']]){
    const cells=(group?.countermeasures||[]).filter(d=>d.type===kind&&Number.isFinite(d.amount)&&d.amount>=0);
    if(!cells.length)continue;
    const badge=deck('span','',defense);deck('small','',badge,lang(cn,kind)+'  ');deck('b','',badge,String(cells.reduce((n,d)=>n+d.amount,0)))
   }
   defense.hidden=!defense.childElementCount;
   put(listHead,lang('本席武器   /   WEAPONS','SEAT WEAPONS')+'   ·   '+String(ws.length).padStart(2,'0'));
   if(!ws.length){rail.replaceChildren();deck('p','fc-empty',rail,lang('等待当前座位的武器列表','Waiting for the seat weapon list'))}
   else{
    rail.querySelector('.fc-empty')?.remove();while(rail.childElementCount>ws.length)rail.lastElementChild.remove();
    ws.forEach((w,i)=>{
     let row=rail.children[i];
     if(!row){
      row=deck('button','',rail);row.type='button';row.dataset.barrel=i;
      deck('small','',row,String(i+1).padStart(2,'0'));deck('b','',row);deck('span','',row);deck('em','',row)
     }
     const gun=find(w.name);row.dataset.state=band(w);row.title=label(w);
     put(row.children[1],!en()&&gun?.zh||gun?.name||label(w));put(row.children[2],gun?'S'+gun.size:'—');put(row.children[3],status(w));
     row.classList.toggle('in-group',w.preset===true)
    })
   }
   const fault=[warn(x.lamps?.wpn)?lang('武器系统告警','WEAPONS CAUTION'):'',warn(x.lamps?.cool)?lang('冷却系统告警','COOLING CAUTION'):''].filter(Boolean);
   lamp.dataset.warn=String(!!fault.length);
   put(lamp,fault.join('  ·  ')||lang('◆   火控遥测','◆   FIRE CONTROL LINK'));
   detail();return true
  }
  return {update}
 }
 return {active,mount,lookup,damageSummary,seatTitle,presetTitle}
})();
if(typeof module!=='undefined')module.exports=FireControl;
