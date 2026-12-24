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
 function lookup(guns){
  const aliases=new Map();
  for(const [id,g] of Object.entries(guns)){
   for(const n of [id,g.name,g.zh]){
    const token=fold(n);
    if(!token)continue;
    aliases.set(token,!aliases.has(token)||aliases.get(token)===g?g:null)
   }
  }
  return name=>aliases.get(fold(name))||null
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
    if(!press||!press.stamp||press.key!==key||!canChange(last,key)||press.seat!==seatSig||press.before!==last?.weapons?.[field]||document.hidden||pending)return;
    const q=pending={key,field,before:press.before,until:performance.now()+3900};
    receipt=0;showOptions();let answer;
    try{answer=await window.monitor.press(key,press.stamp)}catch{answer='FAILED'}
    if(pending!==q)return;
    if(answer!=='OK'){pending=null;brief(lang('操作未执行，请在游戏内核对','No change · check in game'))}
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
   if(pending)put(link,lang('等待设置回传…','Awaiting telemetry…'));
   for(const [key,field,zh,us] of toggles){
    const button=buttons.get(key),v=data?.[field],known=typeof v==='boolean',ok=known&&canChange(last,key),busy=pending?.key===key;
    const flag=known?(key==='fclag'?(v?lang('后导','LAG'):lang('前导','LEAD')):v?lang('开','ON'):lang('关','OFF')):'—';
    put(button.firstChild,lang(zh,us));put(button.lastChild,busy?'…':flag+(ok?' ↗':''));
    const state=known?(v?'on':'off'):'na';
    if(button.dataset.value!==state)button.dataset.value=state;
    const enabled=ok&&!pending;
    if(button.disabled===enabled)button.disabled=!enabled;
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
   put(name,w?(g&&!en()&&g.zh?g.zh:label(w)):lang('等候武器遥测','Waiting for weapons'));
   put(type,g?'S'+g.size+'    '+SLArms.desc(g,en()):w?lang('武器库无唯一匹配','No unique reference match'):'');
   metric(0,lang('峰值秒伤','PEAK DPS'),g?.dps);
   metric(1,lang('射速 RPM','RPM'),g?.rpm);
   metric(2,lang('弹速 m/s','m/s'),g?.speed);
   put(powerStatus,status(w)+(w?.preset===true?lang('   /   当前编组','   /   ACTIVE GROUP'):w?.preset===false?lang('   /   组外','   /   OUT OF GROUP'):''));
   powerStatus.dataset.state=band(w);
   showOptions();
   put(caption,lang('单炮参数来自本地武器库','Reference data')+'   /   '+SLArms.data.build)
  }
  rail.addEventListener('click',e=>{
   const btn=e.target.closest('[data-barrel]');if(!btn||!last)return;
   const i=Number(btn.dataset.barrel);if(i===sel)return;
   sel=i;detail();
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)aside.animate([{opacity:.69,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:166,easing:'ease-out'})
  });
  function update(m,k,quiet){
   if(!active(m)){
    pending=armed=null;receipt=0;
    if(!box.hidden){
     box.hidden=true;host.inert=false;rail.replaceChildren();sig=seatSig='';last=null
    }
    return false
   }
   const opened=box.hidden;last=m;
   if(opened){
    host.inert=true;box.hidden=false;
    if(!quiet&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
     [top,main,aside,foot].forEach((n,i)=>n.animate([{transform:'translateY(5px)',opacity:.76},{transform:'none',opacity:1}],{duration:178,delay:24*i,fill:'backwards',easing:'cubic-bezier(.16,.8,.26,1)'}))
   }
   if(box.dataset.maker!==k)box.dataset.maker=k;
   const {context:x,weapons}=m;
   const group=weapons?.available===false?null:weapons;
   const ws=Array.isArray(group?.list)?group.list.slice(0,96):[];
   const seatId=[text(x.seatName),text(m.ship?.name),x.role,x.op].join('|');
   if(seatSig!==seatId){pending=armed=null;receipt=0}
   showOptions();
   const tag=JSON.stringify([seatId,!!x.turret,group?.groupIndex,group?.preset,group?.staggeredFire,group?.countermeasures,ws,x.lamps?.wpn,x.lamps?.cool,en()]);
   if(sig===tag)return true;sig=tag;
   find??=lookup(SLArms.guns);
   const count=ws.filter(w=>w.preset===true&&w.powered!==false&&w.ready===true).length,activeCount=ws.filter(w=>w.preset===true).length;
   if(seatSig!==seatId||sel>=ws.length){sel=Math.max(0,ws.findIndex(w=>w.preset===true));rail.scrollTop=0;seatSig=seatId}
   put(source,(demo?lang('演示 · ','DEMO · '):'')+lang('炮位火控   /   FIRE CONTROL','FIRE CONTROL'));
   put(seat,text(x.seatName,80)||lang('未回传座位名','Seat not reported'));seat.title=seat.textContent;
   put(cfgTitle,lang('当前编组','ACTIVE GROUP'));
   put(preset,text(group?.preset,72)||(Number.isInteger(group?.groupIndex)?'#'+(group.groupIndex+1):'—'));preset.title=preset.textContent;
   put(total,activeCount?count+' / '+activeCount:'—');
   put(readyLabel,lang('组内就绪','GROUP READY'));
   defense.replaceChildren();
   for(const [kind,cn]of [['DECOY','干扰弹'],['NOISE','造声场']]){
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
     put(row.children[1],label(w));put(row.children[2],gun?'S'+gun.size:'—');put(row.children[3],status(w));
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
 return {active,mount,lookup}
})();
if(typeof module!=='undefined')module.exports=FireControl;
