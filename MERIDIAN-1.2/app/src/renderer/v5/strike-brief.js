// Star Latitude • QV strike briefing. Original schematic, never a flight path or a live target counter.
// Mission references and version limits are recorded in SOURCES.md.
(() => {
'use strict';
const beats=[0,6600,13500,20300,26400,32500,38600,42600,48900,57900,64600,71200,78600,83400];
const narration=window.SLBriefLines||[];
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
function build(node,en,small){
 const drake=/drak|argo|cnou/i.test(node.closest('[data-maker]')?.dataset.maker||document.body.dataset.maker||'');
 const theme=getComputedStyle(node).getPropertyValue('--accent').trim();
 const ink=drake?'#ffcd74':/^#[0-9a-f]{6}$/i.test(theme)?theme:'#99edeb', hot=drake?'#fff2c0':'#ffbd70';
 node.style.setProperty('--bs',ink);node.style.setProperty('--bh',hot);
 const canvas=node.querySelector('canvas'),g=canvas.getContext('2d',{alpha:true});
 const name=node.querySelector('.sb-name'),desc=node.querySelector('.sb-desc'),index=node.querySelector('.sb-index'),line=node.querySelector('.sb-line'),prog=node.querySelector('.sb-progress b');
 const text=(a,b)=>en?b:a;
 const scene=SLStrikeDirector.director(canvas,en,small,drake,shipClass);

 const sub=node.querySelector('.sb-captions'),subZh=sub.firstElementChild,subEn=sub.lastElementChild;
 const lineSvg=node.querySelector('.sb-lead'),lead=lineSvg.firstElementChild,spot=lineSvg.lastElementChild;
 const info=name.parentElement,buttons=[...node.querySelectorAll('.sb-abc button')];
 let last=-1,captionIndex=-1,track=[405,205],prior=-1;
 return t=>{
  const i=Math.min(cuts.length-1,Math.max(0,beats.findLastIndex(v=>t>=v))),dt=t-beats[i],duration=beats[i+1]-beats[i],u=clamp(dt/duration),s=t*.001;
  const a=cuts[i],stamp=narration.findLastIndex(x=>t>=x[0]),cue=narration[stamp],
    secs=cue?cue[1]-cue[0]:0,clock=cue?t-cue[0]:-1;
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
  const fade=clamp(Math.min(clock/105,(secs-clock)/96)),appear=clamp(Math.min(dt/425,(duration-dt)/195));
  sub.style.opacity=String(fade);
  sub.style.transform='translateY('+(1-fade)*3+'px)';
  info.style.opacity=String(.18+.82*appear);
  info.style.transform='translateX('+((1-appear)**2)*9+'px)';
  prog.style.transform='scaleX('+clamp(t/end)+')';
  const pointer=scene(i,u,s);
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
function mount(host,{small=false,en=!!window.StarDisplay?.en,back=()=>{},start=0,dock=null,steady=false}={}){
 const root=document.createElement('section');root.className='sl-brief sb-v2'+(small?' sb-small':'');
 const lang=(a,b)=>en?b:a;
 const auto=small||!!dock;
 const calm=steady||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(dock){
   root.classList.add('sb-cinema');
   root.style.setProperty('--accent',getComputedStyle(dock).getPropertyValue('--accent'));
   root.dataset.maker=dock.closest('[data-maker]')?.dataset.maker||'rsi'
 }
 root.setAttribute('aria-label',lang('战术打击群简报','Strike group briefing'));
 root.innerHTML=`<div class="sb-head"><strong>TSG　/　${lang('战术打击群','TACTICAL STRIKE GROUP')}</strong><span>NYX　·　QV</span><button type="button" data-cmd="voice"></button><button type="button" data-cmd="close">${auto?lang('跳过','SKIP'):lang('返回地图','MAP')}　×</button></div>
 <div class="sb-medium"><div class="sb-plot"><canvas></canvas><svg class="sb-lead" viewBox="0 0 730 410" aria-hidden="true"><path></path><circle r="2.4"></circle></svg></div><div class="sb-copy"><div class="sb-index"></div><b class="sb-name"></b><div class="sb-line"></div><div class="sb-desc"></div></div></div>
 <div class="sb-captions"><span lang="zh-Hans"></span><span lang="en"></span></div><div class="sb-progress"><b></b></div><div class="sb-foot"><button data-cmd="prev" aria-label="${lang('上节','Previous')}">‹</button><button data-cmd="pause"></button><button data-cmd="next" aria-label="${lang('下节','Next')}">›</button>
 <span class="sb-abc">${['A','B','C'].map((k,i)=>'<button data-cmd="'+(i+3)+'">'+k+'</button>').join('')}</span>
 <small>${lang('战术示意','SCHEMATIC')}</small><button data-cmd="again" aria-label="${lang('重播','Replay')}">↺</button></div>`;
 host.appendChild(root);
 const pause=root.querySelector('[data-cmd=pause]'),paint=build(root,en,small);
 let now=beats[start]||0,base=performance.now()-now,frame=0,closed=false,held=false,last=-100;
  const sound=root.querySelector('[data-cmd=voice]')
  const voice=new Audio()
  let enabled=!small,failed=false,playId=0,running=false
  try{const choice=localStorage.getItem('sl.brief.voice.1');if(choice==='on'||choice==='off')enabled=choice==='on'}catch{}
  const voiceState=()=>{
   sound.setAttribute('aria-pressed',String(enabled&&!failed));sound.textContent=failed?lang('仅字幕','CC'):enabled?lang('旁白 开','VO ON'):lang('旁白 关','VO OFF')
   sound.title=failed?lang('音频暂不可用 点击重试','Voice unavailable. Retry'):lang('旁白与小队应答','Briefing and squad audio')
  }
  voice.preload=enabled?'auto':'none';voice.src=new URL('v5/strike-voice.mp3',document.baseURI).href
  voiceState()
  function syncVoice(){
   const token=++playId
   if(closed||!running||held||!enabled||failed||document.hidden){voice.pause();return}
   const seek=()=>{if(token===playId&&!closed&&Math.abs(voice.currentTime-now/1000)>.075)voice.currentTime=now/1000}
   if(voice.readyState>=1)seek();else voice.addEventListener('loadedmetadata',seek,{once:true})
   voice.play().then(seek).catch(e=>{
    if(token!==playId||closed)return
    if(e.name==='NotAllowedError')enabled=false;else failed=true
    voiceState()
   })
  }
  function stopVoice(){playId++;voice.pause();voice.removeAttribute('src');voice.load()}
  function changeVoice(){
    if(failed){failed=false;voice.load();enabled=true}else enabled=!enabled
    try{localStorage.setItem('sl.brief.voice.1',enabled?'on':'off')}catch{}
    voiceState();syncVoice()
  }
  // Prepaint the mission once inside the real navigation tile. A cold GPU may
 // take several hundred milliseconds to upload the canvas and its typefaces.
 // Only start the expansion after that paint, never halfway along its curve.
 let envelope=null;
 function voyage(out,onDone){
   if(!dock||calm){onDone?.();return null}
   const b=dock.getBoundingClientRect(),w=innerWidth,h=innerHeight;
   const rect=b.width>64&&b.height>30?b:{x:w*.54,y:h*.17,width:w*.4,height:h*.29};
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
   const move=(dx,dy,k)=>'translate3d('+dx+'px,'+dy+'px,0) scale('+k+')';
   const r=Math.min(1,Math.max(rect.width/w,rect.height/h));
   const crop=(h,v,rad)=>'inset('+h+'% '+v+'% round '+rad+'px)';
   const start={transform:move(x-w/2,y-h/2,r),clipPath:crop(Math.max(0,50-50*rect.height/h/r),Math.max(0,50-50*rect.width/w/r),15),opacity:0};
   const finish={transform:move(0,0,1),clipPath:crop(0,0,0),opacity:1};
   root.style.transformOrigin='50% 50%';
   const coords=[0,.08,.215,.40,.59,.80,1].map(u=>{
     const p=u*u*(3-2*u),a=1-p,k=1-a*(1-r);
     return {offset:u,transform:move((x-w/2)*a,(y-h/2)*a,k),
      clipPath:crop(a*Math.max(0,50-50*rect.height/h/r),a*Math.max(0,50-50*rect.width/w/r),a*12),
      opacity:clamp(u/.278)}
   });
   coords[0]=start;coords[coords.length-1]=finish;
   const duration=out?1240:1410;
   const anim=root.animate(coords,{duration,direction:out?'reverse':'normal',fill:'both'});
   anim.pause();anim.currentTime=0;
   let raf=0,prev=0,elapsed=0,cancelled=false;
   const finishUp=()=>{if(!cancelled)onDone?.()};
   const step=t=>{
     if(cancelled)return;
     if(!root.isConnected||document.hidden)return finishUp();
     if(prev)elapsed+=Math.min(46,Math.max(0,t-prev));
     prev=t;anim.currentTime=Math.min(duration,elapsed);
     if(elapsed<duration)raf=requestAnimationFrame(step);
     else finishUp()
   };
   raf=requestAnimationFrame(()=>{raf=requestAnimationFrame(step)});
   return {cancel(){cancelled=true;cancelAnimationFrame(raf);anim.cancel()},progress:()=>Math.min(1,elapsed/duration)}
 }
 let removeTimer=0;
 function remove(){clearTimeout(removeTimer);envelope?.cancel();root.remove()}
 function close(instant=false){
   if(closed){if(instant)remove();return}
   closed=true;stopVoice();cancelAnimationFrame(frame);
   if(instant||!root.isConnected||document.hidden)return remove();
   if(dock){
    root.style.pointerEvents='none';
    if(envelope&&envelope.progress()<1){
      const current=getComputedStyle(root).transform,alpha=getComputedStyle(root).opacity;
      envelope.cancel();root.style.transform=current;root.style.opacity=alpha;
      root.animate([{opacity:alpha},{opacity:0}],{duration:240,fill:'both'});
      removeTimer=setTimeout(remove,255);return
    }
    envelope?.cancel();envelope=voyage(true,remove);
    removeTimer=setTimeout(remove,2500);return
   }
   root.classList.add('sb-exit');root.style.pointerEvents='none';
   removeTimer=setTimeout(remove,470)
 }
 function finish(){close(!auto);back()}
 function display(){
   if(closed)return;
   if(!root.isConnected){close(true);return}
   if(!held)now=Math.max(0,performance.now()-base);
   if(auto&&document.hidden){finish();return}
   if(now>=end&&auto){finish();return}
   if(now>=end){now=end-1;held=true;voice.pause()}
   if(!voice.paused&&voice.readyState>=2&&Math.abs(now/1000-voice.currentTime)>.22&&!voice.seeking)voice.currentTime=now/1000
   if(now-last>=(small?31:15)||held||now<last){paint(now);last=now}
   if(pause.dataset.held!==String(held)){pause.dataset.held=String(held);pause.textContent=held?'▶':'Ⅱ';pause.setAttribute('aria-label',lang(held?'播放':'暂停',held?'Play':'Pause'));}
   if(!held)frame=requestAnimationFrame(display);
 }
 function jump(t,p=false){cancelAnimationFrame(frame);now=Math.max(0,t);held=p;base=performance.now()-now;last=-100;running=true;syncVoice();display()}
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
 if(!auto)root.querySelector('[data-cmd=close]').focus({preventScroll:true});
 if(dock&&!calm){
   paint(now);last=now;
   envelope=voyage(false);
   let going=true;
   const warm=()=>{
    if(closed||!root.isConnected)return;
    if(document.hidden){finish();return}
    if(going&&envelope.progress()<.568){frame=requestAnimationFrame(warm);return}
    going=false;running=true;base=performance.now()-now;syncVoice();display()
   };
   frame=requestAnimationFrame(warm)
 }else {running=true;syncVoice();display()}
 return {close,jump,root}
}
let pending=null,current=null;
function clear(){pending=null;current?.close(true);current=null}
function tick(host,m,blocked,still){
 if(m?.ship)shipClass=shipMark(m.ship);
 if(!pending&&!current)return;
 if(blocked||!host||!m?.ship||document.hidden||document.querySelector('dialog[open]'))return clear();
 if(current&&!current.root.isConnected)return clear();
 if(!pending||current)return;
 if(performance.now()-pending.at>6400)return clear();
 const rect=host.getBoundingClientRect(),hasMap=rect.width>=180&&rect.height>=60&&getComputedStyle(host).visibility!=='hidden'&&host.getClientRects().length&&!host.closest('.qt');
 if(!hasMap&&(!pending.full||performance.now()-pending.at<1900))return;
 const full=pending.full;pending=null;
 current=mount(full?document.body:host,{small:!full,dock:full?host:null,steady:still,back:()=>{current=null}})
}
window.StrikeBrief={mount,tick,clear,duration:end,beats:[...beats],queue(key,full=false){
 if(key!=='tsg'||current||pending||document.hidden||document.querySelector('dialog[open]'))return;
 pending={at:performance.now(),full}
}};
window.addEventListener('pagehide',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
})();
