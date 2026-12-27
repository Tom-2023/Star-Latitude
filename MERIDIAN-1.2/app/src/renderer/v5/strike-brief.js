// Star Latitude • QV strike briefing. Original schematic, never a flight path or a live target counter.
// Mission references and version limits are recorded in SOURCES.md.
(() => {
'use strict';
const beats=[0,6600,13500,20300,26400,32500,38600,42600,48900,57900,64600,71200,78600,83400];
// A translated group name also occurs on six unrelated solo contracts.
// Only the principal title/key of the actively tracked, unfinished contract is evidence.
function activeGroup(c){
 const id=String(c?.id||'').trim()
 if(!id||/^[0-]+$/.test(id)||c.total>0&&c.completed>=c.total||c.completed===true||c.finished===true||c.active===false||c.tracked===false||c.accepted===false||
    /^(cancelled|canceled|failed|abandoned|completed|offered|expired|untracked)$/i.test(c.status||'')||Number.isSafeInteger(c.endsAt)&&c.endsAt<=Date.now())return false
 const heading=String(c.title||'').normalize('NFKC').replace(/<[^>]{0,64}>/g,' ').split(/\\n|[\r\n\[【]/,1)[0].trim().replace(/\s+/g,' ')
 return /^@?Intersec_TSG_Group_Title_001(?:,P)?$/i.test(heading)||/^(?:需要战术打击群|征集战术打击群|Seeking (?:a )?Tactical Strike Group)$/i.test(heading)
}
function canShow(){
 if(window.latitudeUnit==='desktop')return true
 const mobile=window.latitudeUnit==='phone'||!!window.mobileMode||!!window.document?.getElementById?.('phone-dashboard')
 return !mobile||window.latitudePrefs?.phoneBriefings===true
}
function allowed(m){
 if(!canShow())return false
 const mode=window.latitudePrefs?.qvTrigger
 if(mode==='off')return false
 if(mode==null||mode==='contract')return activeGroup(m?.contract)
 return mode==='arrival'
}
const cuts=[
["01  /  NYX","会合宁静号","Rendezvous","尼克斯 · 2956","NYX   /   2956","互安防务委托","InterSec Defense"],
["02  /  COVER","解除包围","Lift the siege","人民联盟 · 伊德里斯","P.A.   /   IDRIS","留下外围警戒组","Keep a guard on station"],
["03  /  POWER","切断供电","Cut power","实弹或导弹","BALLISTICS  /  MISSILES","能源中继器","Power relays"],
["04  /  GATE A","进入 A 口","Enter A","能量武器","ENERGY WEAPONS","冷却单元 × 6","6 cooling units"],
["04  /  GATE B","进入 B 口","Enter B","保持移动","KEEP MOVING","冷却单元 × 6","6 cooling units"],
["04  /  GATE C","进入 C 口","Enter C","三路同步","PARALLEL SWEEP","冷却单元 × 6","6 cooling units"],
["05  /  SEAL","开启内门","Inner gate","冷却系统离线","COOLING OFFLINE","总计 18 个","18 units total"],
["06  /  CORE","摧毁核心","Destroy core","高辐射区","RADIATION ZONE","稳定器 × 4","4 stabilizers"],
["07  /  HOLD","守住外圈","Hold the line","碎刃帮反击","COUNTERATTACK","优先拦截轰炸机","Intercept bombers first"],
["08  /  BOARD","解锁机库","Free the pilot","突击组 · 徒步","BOARDING TEAM","安保终端","Security terminal"],
["09  /  ESCORT","护送加布","Escort Gabe","保护黄标","PROTECT GOLD","自由枪骑兵","Freelancer"],
["10  /  CONTACT","剜度重拳","Mauler","可选接战","OPTIONAL CONTACT","剜度主力舰","Vanduul capital ship"],
["11  /  EXFIL","编队撤离","Jump clear","救援完成","PILOT SAFE","确认友军已脱离","Verify escorts are clear"]];
let shipClass='light';
function shipMark(s){const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g,'');
 const keys=[s.id,s.name,s.nameEn,s.className,s.nameZh].map(norm).filter(Boolean);
 const row=typeof FlightRoster!=='undefined'?FlightRoster.find(r=>[r.id,r.name,r.zh,...(r.classes||[]),...(r.aliases||[])].some(v=>keys.includes(norm(v)))):null;
 const length=Number(row?.length||s.length);
 if(length>0)return length>=90?'heavy':length>=32?'medium':'light';
 const z=[s.className,s.role,s.name,s.nameEn,s.padType,s.size,s.id,s.model].join(' ');return /polaris|idris|perseus|hammerhead|ironclad|galaxy|600i|890|carrack|reclaimer|hercules|large|capital|大型|主力|北极星|伊德里斯/i.test(z)||Number(s.size)>=5?'heavy':/medium|400i|freelancer|cutlass|zeus|vanguard|中型/i.test(z)||Number(s.size)>=3?'medium':'light'}
const end=beats.at(-1);
const clamp=x=>Math.max(0,Math.min(1,x));
let staged=null,requested=null
const plateInk=name=>/drak|argo|cnou/i.test(name||'')
function prepare({en=!!window.StarDisplay?.en,maker=document.querySelector('#phone-map')?.closest('[data-maker]')?.dataset.maker||document.body.dataset.maker}={}){
 if(!canShow()||!window.requestIdleCallback||document.hidden||mounted||window.SLMissionFilm?.current)return
 const mono=plateInk(maker),sig=[en,mono,shipClass].join('/')
 if(requested===sig||staged?.sig===sig)return
 requested=sig;staged=null
 window.requestIdleCallback(()=>{
   if(requested!==sig)return
   requested=null
   if(document.hidden||!canShow()||mounted||window.SLMissionFilm?.current)return
   try{
     const canvas=document.createElement('canvas')
     const scene=SLStrikeDirector.director(canvas,en,false,mono,shipClass)
     staged={canvas,scene,sig,pointer:scene(0,0,0)}
   }catch{staged=null}
 },{timeout:220})
}
function build(node,en,small){
 const narration=window.SLBriefLines||[];
 const drake=/drak|argo|cnou/i.test(node.closest('[data-maker]')?.dataset.maker||document.body.dataset.maker||'');
 const theme=getComputedStyle(node).getPropertyValue('--accent').trim();
 const ink=drake?'#ffcd74':/^#[0-9a-f]{6}$/i.test(theme)?theme:'#99edeb', hot=drake?'#fff2c0':'#ffbd70';
 node.style.setProperty('--bs',ink);node.style.setProperty('--bh',hot);
 const ready=!small&&staged?.sig===[en,drake,shipClass].join('/')?staged:null
 requested=staged=null
 let canvas=node.querySelector('canvas')
 if(ready){canvas.replaceWith(ready.canvas);canvas=ready.canvas}
 const name=node.querySelector('.sb-name'),desc=node.querySelector('.sb-desc'),index=node.querySelector('.sb-index'),line=node.querySelector('.sb-line'),prog=node.querySelector('.sb-progress b');
 const text=(a,b)=>en?b:a;
 const scene=ready?.scene||SLStrikeDirector.director(canvas,en,small,drake,shipClass);
 let prepared=!!ready

 // Keep the original audio clock; type the dossier over chapter one.
 const meta=document.createElement('div');meta.className='sb-brief-meta'
 const brief=[
   [text('年份','YEAR'),'2956  SET',160,690],
   [text('地点','SITE'),text('尼克斯 · QV 提取站','NYX   /   QV EXTRACTION'),930,1050],
   [text('任务','TASK'),text('守住宁静号  救出加布','DEFEND TRANQUILITY · EXTRACT GABE'),2110,1150]
 ].map(([label,value,when,span])=>{
   const row=document.createElement('div'),cap=document.createElement('span'),line=document.createElement('b')
   cap.textContent=label;row.append(cap,line);meta.append(row)
   return {row,line,value,when,span,last:-1}
 })
 name.parentNode.append(meta)
 const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 function typeIntro(time){
  for(const r of brief){
   const f=calm?1:clamp((time-r.when)/r.span),n=Math.floor(f*r.value.length)
   if(r.last!==n){
    r.last=n;r.line.textContent=r.value.slice(0,n)
    r.row.dataset.typing=n===r.value.length?'done':n?'now':'next'
   }
  }
 }
 const sub=node.querySelector('.sb-captions'),subZh=sub.firstElementChild,subEn=sub.lastElementChild;
 const lineSvg=node.querySelector('.sb-lead'),lead=lineSvg.firstElementChild,spot=lineSvg.lastElementChild;
 const info=name.parentElement,buttons=[...node.querySelectorAll('.sb-abc button')];
 let last=-1,captionIndex=-1,track=[405,205],prior=-1;
 return t=>{
  const i=Math.min(cuts.length-1,Math.max(0,beats.findLastIndex(v=>t>=v))),dt=t-beats[i],duration=beats[i+1]-beats[i],u=clamp(dt/duration),s=t*.001;
  const a=cuts[i],stamp=narration.findLastIndex(x=>t>=x[0]),cue=narration[stamp],
    secs=cue?cue[1]-cue[0]:0,clock=cue?t-cue[0]:-1;
  if(i===0)typeIntro(t)
  if(i!==last){
    index.textContent=a[0];name.textContent=a[en?2:1];desc.textContent=a[en?6:5];line.textContent=a[en?4:3];
    for(const [n,b] of buttons.entries())b.setAttribute('aria-pressed',String(i-3===n));
    node.dataset.chapter=String(i);last=i
  }
  if(captionIndex!==stamp){
   const render=(host,title,value)=>{
    const b=document.createElement('b');b.textContent=title;host.replaceChildren(b,document.createTextNode(value))
   }
   if(cue){
     const general=cue[2]==='M',first=stamp===0
     sub.dataset.who=cue[2]
     render(subZh,general?(first?'伊莱 默瑟将军':'默瑟将军'):'士兵们',cue[4])
     render(subEn,general?(first?'General Eli Mercer:':'Gen. Mercer:'):'Squad:',cue[3])
     sub.style.removeProperty('font-size')
     subZh.style.removeProperty('font-size');subEn.style.removeProperty('font-size')
     const nominal=parseFloat(getComputedStyle(subEn).fontSize)
     for(let i=0;i<7&&sub.scrollHeight>sub.clientHeight+1;i++){
       const size=nominal*(.945-i*.05)+'px';subZh.style.fontSize=size;subEn.style.fontSize=size
     }
   }
   captionIndex=stamp
  }
  const keep=cue&&stamp===narration.length-1
  const fade=keep?clamp(clock/105):clamp(Math.min(clock/105,(secs-clock)/96))
  const appear=i===cuts.length-1?clamp(dt/425):clamp(Math.min(dt/425,(duration-dt)/195))
  sub.style.opacity=String(fade);
  sub.style.transform='translateY('+(1-fade)*3+'px)';
  info.style.opacity=String(.18+.82*appear);
  info.style.transform='translateX('+((1-appear)**2)*9+'px)';
  prog.style.transform='scaleX('+clamp(t/end)+')';
  const pointer=prepared&&t===0?ready.pointer:scene(i,u,s);
  prepared=false
  if(!small&&!pointer)lineSvg.style.opacity='0';
  if(!small&&pointer){
   const v=prior<0||t-prior>300||t<=prior?1:1-Math.exp(-(t-prior)/122);prior=t;
   track=track.map((n,j)=>n+v*(pointer[j]-n));
   const X=Math.round(Math.min(646,Math.max(65,track[0]))),Y=Math.round(Math.min(354,Math.max(56,track[1])));
   lead.setAttribute('d','M'+X+' '+Y+' L'+(X+Math.min(40,699-X))+' '+(Y>205?Y-26:Y+26)+' H692 L738 205 H784');
   spot.setAttribute('cx',X);spot.setAttribute('cy',Y);
   lineSvg.style.color=pointer[2];lineSvg.style.opacity=String(.61*appear);
   lead.style.strokeDashoffset=String((1-clamp(dt/650))*832)
  }
 }
}
function mount(host,{small=false,en=!!window.StarDisplay?.en,back=()=>{},start=0,dock=null,steady=false,ground=false}={}){
 if(!canShow()||!host?.isConnected||document.hidden)return null
 if(window.SLMissionFilm?.current?.root?.isConnected)return null
 if(mounted?.root?.isConnected)return mounted
 mounted?.close(true)
 const full=ground||!!dock||host===document.body||host.matches('.sf-viewport,.nav-map')
 if(full){dock=ground?null:window.SLMissionTransit?.dock(dock||host)?.el||null;small=false}
 const modal=full&&!!document.querySelector('dialog[open]')
 const root=document.createElement(modal?'dialog':'section')
 root.className='sl-brief sb-v2'+(small?' sb-small':'')+(full?' sb-cinema':'')
 const lang=(a,b)=>en?b:a;
 const auto=full||small;
 const mobileCanvas=window.latitudeUnit==='phone'||!window.latitudeUnit&&window.document?.body?.dataset.device==='mobile';
 let drawDue=0;
 const calm=steady||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(dock){
   root.style.setProperty('--accent',getComputedStyle(dock).getPropertyValue('--accent'));
   root.dataset.maker=dock.closest('[data-maker]')?.dataset.maker||'rsi'
 }
 root.setAttribute('aria-label',lang('战术打击群简报','Strike group briefing'));
 root.innerHTML=`<div class="sb-head"><strong>TSG　/　${lang('战术打击群','TACTICAL STRIKE GROUP')}</strong><span>NYX　·　QV</span><button type="button" data-cmd="voice"></button><button type="button" data-cmd="close">${auto?lang('跳过','SKIP'):lang('返回地图','MAP')}　×</button></div>
 <div class="sb-medium"><div class="sb-plot"><canvas></canvas><svg class="sb-lead" viewBox="0 0 730 410" aria-hidden="true"><path></path><circle r="2.4"></circle></svg></div><div class="sb-copy"><div class="sb-index"></div><b class="sb-name"></b><div class="sb-line"></div><div class="sb-desc"></div></div></div>
 <div class="sb-captions"><span lang="zh-Hans"></span><span lang="en"></span></div><div class="sb-progress"><b></b></div><div class="sb-foot"><button data-cmd="prev" aria-label="${lang('上节','Previous')}">‹</button><button data-cmd="pause"></button><button data-cmd="next" aria-label="${lang('下节','Next')}">›</button>
 <span class="sb-abc">${['A','B','C'].map((k,i)=>'<button data-cmd="'+(i+3)+'">'+k+'</button>').join('')}</span>
 <small>${lang('战术示意','SCHEMATIC')}</small><button data-cmd="again" aria-label="${lang('重播','Replay')}">↺</button></div>`;
 const parent=full?document.body:host
 parent.appendChild(root)
 if(modal){try{root.showModal();root.tabIndex=-1;root.focus({preventScroll:true})}catch{root.remove();return null}}
 const pause=root.querySelector('[data-cmd=pause]'),draw=build(root,en,small);
 const progress=mobileCanvas&&full?window.SLMissionTransit?.rail?.(root,beats,en,cuts):null;
 const paint=t=>{draw(t);progress?.update(t)};
 let now=beats[start]||0,base=performance.now()-now,frame=0,closed=false,held=false,last=-100;
  const sound=root.querySelector('[data-cmd=voice]')
  const makeVoice=()=>window.SLNarration?.track('briefing')||new Audio()
 let voice=makeVoice()
  const admitted=()=>window.latitudePrefs?.audioEnabled!==false&&window.latitudePrefs?.briefingVoice!==false&&window.latitudePrefs?.briefingOutput!=='off'
  let enabled=true,failed=false,playId=0,running=false
  try{const choice=localStorage.getItem('sl.brief.voice.1');if(choice==='on'||choice==='off')enabled=choice==='on'}catch{}
  const voiceState=()=>{
   sound.disabled=!admitted()
   sound.setAttribute('aria-pressed',String(admitted()&&enabled&&!failed));sound.textContent=failed?lang('仅字幕','CC'):admitted()&&enabled?lang('旁白 开','VO ON'):lang('旁白 关','VO OFF')
   sound.title=!admitted()?lang('请在音频设置开启声音总开关和任务简报旁白','Enable master audio and mission narration in Audio settings'):failed?lang('音频暂不可用 点击重试','Voice unavailable. Retry'):lang('旁白与小队应答','Briefing and squad audio')
  }
  voice.preload=admitted()&&enabled?'auto':'none';voice.src=new URL('v5/strike-voice.mp3',document.baseURI).href
  voiceState()
  function syncVoice(){
   const token=++playId
   if(!admitted()||closed||!running||held||!enabled||failed||document.hidden||root.dataset.flight==='hold'){voice.pause();return}
   const seek=()=>{if(token===playId&&!closed&&Math.abs(voice.currentTime-now/1000)>.075)voice.currentTime=now/1000}
   if(voice.readyState>=1)seek();else voice.addEventListener('loadedmetadata',seek,{once:true})
   voice.play().then(seek).catch(e=>{
    if(token!==playId||closed)return
    if(e.name==='NotAllowedError')enabled=false;else failed=true
    voiceState()
   })
  }
  function changed(){
  if(closed)return
  if(window.SLNarration&&voice.slOutput!==window.SLNarration.route('briefing')){
   ++playId;voice.pause();voice.removeAttribute('src');voice.load()
   voice=makeVoice();failed=false;voice.preload=admitted()&&enabled?'auto':'none'
   voice.src=new URL('v5/strike-voice.mp3',document.baseURI).href
  }
  voiceState();syncVoice()
 }
  window.addEventListener?.('sl-audio-prefs',changed)
  function stopVoice(){window.removeEventListener?.('sl-audio-prefs',changed);playId++;voice.pause();voice.removeAttribute('src');voice.load()}
  function changeVoice(){
    if(!admitted())return
    if(failed){failed=false;voice.load();enabled=true}else enabled=!enabled
    try{localStorage.setItem('sl.brief.voice.1',enabled?'on':'off')}catch{}
    voiceState();syncVoice()
  }
 // Freeze the exact first/last image during the shared camera move. No
 // outgoing atlas redraw or spoken line can race the return animation.
 const transit=full?window.SLMissionTransit?.create(root,dock,calm,ground):null
 let detached=false
 function remove(){
   progress?.close()
   if(detached)return
   detached=true;transit?.cancel()
   if(modal&&root.open)root.close()
   root.remove()
   if(mounted?.root===root)mounted=null
   if(current?.root===root)current=null
 }
 function close(instant=false,restore=false){
   if(closed){if(instant)remove();return}
   closed=true;stopVoice();cancelAnimationFrame(frame)
   if(instant){remove();return}
   const done=()=>{remove();if(restore)back()}
   if(!transit||!root.isConnected||document.hidden)return done()
   transit.exit(done)
 }
 function finish(){close(false,true)}
 function display(stamp=performance.now()){
   if(closed)return;
   if(!root.isConnected){close(true);return}
   if(!held)now=Math.max(0,performance.now()-base);
   if(!canShow()||auto&&document.hidden){finish();return}
   if(now>=end&&auto){
      now=end;playId++;voice.pause()
      paint(end-1);last=end
      if(transit)transit.hold(finish)
      else finish()
      return
   }
   if(now>=end){now=end-1;held=true;voice.pause()}
   if(!voice.paused&&voice.readyState>=2&&Math.abs(now/1000-voice.currentTime)>.22&&!voice.seeking)voice.currentTime=now/1000
   // Phase-lock the mobile frame budget to rAF. Keep the dialogue on its
   // existing wall clock even when one GPU frame takes longer than 33 ms.
   if(held||now<last||(mobileCanvas?stamp+2>=drawDue:now-last>=(small?31:15))){
     if(mobileCanvas)drawDue=(stamp-drawDue>33.34?stamp:drawDue)+1000/30
     paint(now);last=now
   }
   if(pause.dataset.held!==String(held)){pause.dataset.held=String(held);pause.textContent=held?'▶':'Ⅱ';pause.setAttribute('aria-label',lang(held?'播放':'暂停',held?'Play':'Pause'));}
   if(!held)frame=requestAnimationFrame(display);
 }
 function jump(t,p=false){
   if(closed||!Number.isFinite(t))return
   transit?.resume()
   cancelAnimationFrame(frame);now=Math.min(end,Math.max(0,t));held=p
   if(!running){paint(now);last=now;return}
   base=performance.now()-now;last=-100;drawDue=0;syncVoice();display()
 }
 root.addEventListener('click',e=>{
   e.stopPropagation();const cmd=e.target.closest('button')?.dataset.cmd;if(!cmd||closed)return;
   const i=beats.findLastIndex(x=>x<=now);
   if(cmd==='voice')return changeVoice();
   if(cmd==='close')return finish();
   if(cmd==='again')jump(0);
   else if(cmd==='pause')jump(now>=end-2?0:now,!held);
   else if(cmd==='prev'||cmd==='next')jump(beats[Math.min(cuts.length-1,Math.max(0,i+(cmd==='prev'?-1:1)))]);
   else jump(beats[+cmd]);
 });
 for(const ev of ['pointerdown','pointerup','dblclick','keydown'])root.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();finish()}});
 if(modal){
   root.addEventListener('cancel',ev=>{ev.preventDefault();finish()})
   root.addEventListener('close',()=>{if(!closed)close(true)})
 }
 if(!auto)root.querySelector('[data-cmd=close]').focus({preventScroll:true})
 const handle={close,jump,root,get time(){return now},get paused(){return held},duration:end}
 mounted=handle
 if(!small)window.SLStories?.remember?.('tsg')
 pause.dataset.held='false';pause.textContent='Ⅱ';pause.setAttribute('aria-label',lang('暂停','Pause'))
 paint(now);last=now
 const begin=()=>{
   if(closed)return
   if(!root.isConnected||document.hidden||!canShow())return close(true)
   running=true;base=performance.now()-now;syncVoice();display()
 }
 if(transit)transit.enter(begin)
 else begin()
 return handle
}
let pending=null,current=null,mounted=null
function clear(){requested=staged=null;pending=null;mounted?.close(true);current=null;mounted=null}
function tick(host,m,blocked,still){
 if(m?.ship)shipClass=shipMark(m.ship);
 if(!pending&&!current)return;
 if(!canShow()||blocked||!host||!m?.ship||document.hidden||document.querySelector('dialog[open]'))return clear();
 if(current&&!current.root.isConnected)return clear();
 if(!pending||current)return;
 if(performance.now()-pending.at>6400||!allowed(m))return clear();
 const rect=host.getBoundingClientRect(),hasMap=rect.width>=180&&rect.height>=60&&getComputedStyle(host).visibility!=='hidden'&&host.getClientRects().length&&!host.closest('.qt');
 if(!hasMap&&(!pending.full||performance.now()-pending.at<1900))return;
 const full=pending.full;pending=null;
 current=mount(full?document.body:host,{small:!full,dock:full?host:null,steady:still,back:()=>{current=null}})
}
window.StrikeBrief={mount,tick,prepare,clear,stop:clear,get current(){return mounted},allowed,canShow,activeGroup,duration:end,beats:[...beats],queue(key,full=false){
 if(!canShow()||key!=='tsg'||mounted||pending||window.SLMissionFilm?.current||document.hidden||document.querySelector('dialog[open]'))return;
 prepare()
 pending={at:performance.now(),full:full||window.latitudePrefs?.phoneBriefings===true};return true
}};
window.addEventListener('pagehide',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
})();
