// Star Latitude • QV strike briefing. Original schematic, never a flight path or a live target counter.
// Mission references and version limits are recorded in SOURCES.md.
(() => {
'use strict';
const beats=[0,7000,13000,18000,24000,30000,36000,41000,46800,52500,60400];
const cuts=[
 ['01  /  NYX','营救失踪飞行员','Rescue the pilot','InterSec 委托。碎刃帮占据废弃的 QV 采掘站，人民联盟飞行员 Gabe Windell 被困站中。','InterSec reports Shattered Blade has captured Gabe Windell at an abandoned QV mining station.','尼克斯　·　2956　·　尼克斯','NYX   /   2956 ERA'],
 ['02  /  ESCORT','护卫宁静号','Cover Tranquility','与人民联盟的伊德里斯会合，留一队掩护。突击队用实弹或导弹打穿顶部装甲门，摧毁供电中继。','Meet the People’s Alliance Idris. Leave cover. Break the upper doors and power relays with ballistics or missiles.','外圈掩护　／　顶部中继','COVER   /   POWER RELAYS'],
 ...['A','B','C'].map((k,i)=>['03  /  GATE '+k,k+' 口 · '+['分队切入','扫清两壁','核查漏点'][i],k+'  /  '+['Split teams','Sweep both walls','Check every tank'][i],[
 '中继断电，三门同时开放。分队各选一门，轻型战机沿通道穿入，用能量炮打圆形冷却罐。',
 '从 B 口独立进入，交替检查两壁高低处。边飞边打，久留会积累畸变，导致飞船停机。',
 '由 C 口进入并核对六个冷却罐。三组并行，各报清除数。全站 18 个清空后，三角内门才打开。'][i],
 ['When relays fall, split across all three gates. Fly a light fighter through A. Engage round tanks with energy guns.',
 'Enter B independently. Check both walls at different heights. Keep moving to limit distortion buildup.',
 'Sweep C and count six tanks. All three teams can fly in parallel. Clear all 18 tanks to open the inner gates.'][i],
 '每路 6 罐　／　三路并行','6 PER LANE   /   18 TOTAL']),
 ['04  /  CORE','集火中央核心','Focus on the core','穿过三角门，优先击毁核心周围的四个稳定器。也可集火核心本体。辐射强，完成后立即脱离。','Enter through the triangular gates. Target four stabilizers or focus on the core. Exit the radiation zone immediately.','高辐射　／　强畸变','RADIATION   /   DISTORTION'],
 ['05  /  BOARD','登站解锁','Override security','在中央罐旁冒烟的停机坪降落。爬梯进入通风道，在右侧安保室操作终端，解除囚禁。','Land on the smoking pad by the central tank. Climb into the vent. Use the terminal in the security room on the right.','停机坪　›　爬梯　›　安保室','PAD   ›   LADDER   ›   SECURITY'],
 ['06  /  EXFIL','护送撤离','Cover the escape','保护飞行员的自由枪骑兵，拦截追兵，直到目标跃迁脱离。以本次合约的目标更新为准。','Keep close to the pilot’s Freelancer and intercept attackers until it jumps. Follow live contract objectives.','护航至跃迁脱离','ESCORT UNTIL JUMP']
];
cuts.splice(1,0,['02  /  CAP','解围宁静号','Clear the flanks','沿侧翼绕入，分出一队掩护宁静号，肃清外围敌舰。','Swing around the flank and cover Tranquility. Clear the perimeter.','人民联盟  ·  伊德里斯','PEOPLE’S ALLIANCE  ·  IDRIS']);
cuts[2][0]='03  /  RELAYS';cuts[2][1]='摧毁供电中继';cuts[2][2]='Break the relays';
cuts.splice(7,0,['06  /  QRF','拦截增援','Intercept hostiles','警戒组留在宁静号外围，拦下新到的敌舰，为突击队留出退路。','Keep the guard near Tranquility. Intercept reinforcements and keep an exit open.','示意  ·  外围警戒','DEFENSIVE SCREEN']);
for(const [n,b] of [[3,'04'],[4,'04'],[5,'04'],[6,'05'],[8,'07'],[9,'08']])cuts[n][0]=b+cuts[n][0].slice(2);
let shipClass='light';
function shipMark(s){const z=[s.className,s.role,s.name,s.nameEn,s.padType,s.size,s.id,s.model].join(' ');return /polaris|idris|perseus|hammerhead|ironclad|galaxy|600i|890|carrack|reclaimer|hercules|large|capital|大型|主力|北极星|伊德里斯/i.test(z)||Number(s.size)>=5?'heavy':/medium|400i|freelancer|cutlass|zeus|vanguard|中型/i.test(z)||Number(s.size)>=3?'medium':'light'}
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
 const short=[
  ['碎刃帮占领 QV。受 InterSec 委托，营救人民联盟飞行员。','InterSec · Rescue the People’s Alliance pilot held by Shattered Blade.'],
  ['掩护宁静号。用实弹或导弹摧毁顶部装甲门后的中继。','Cover Tranquility. Use ballistics on upper doors and relays.'],
  ['断电后三路并进。A 口穿入，能量炮打 6 个冷却罐。','Split across three gates. Enter A. Hit 6 tanks with energy weapons.'],
  ['B 口检查两壁高低处的 6 罐。别悬停，防畸变停机。','Check both walls for 6 tanks. Stay mobile to limit distortion.'],
  ['C 口 6 罐。三路共 18 罐清空，三角内门才会打开。','6 tanks at C. Clear all 18 to open the triangular gates.'],
  ['攻击四个稳定器或核心本体，打完立即撤出辐射区。','Fire energy weapons together. Exit the radiation zone quickly.'],
  ['冒烟的停机坪降落，爬梯进通风道，到右侧安保室解锁。','Land by the smoke. Climb into the vent. Unlock security on the right.'],
  ['掩护自由枪骑兵，直到获救飞行员跃迁脱离。','Cover the rescued pilot’s Freelancer until it jumps.']
 ];
 short.splice(1,0,['沿侧翼绕入，掩护宁静号。','Sweep the flank. Defend Tranquility.']);
 short.splice(7,0,['警戒组拦截来袭敌舰。','Guard team, intercept hostiles.']);
 let last=-1,gateButtons=[...node.querySelectorAll('.sb-abc button')];
 return t=>{
  const stage=Math.max(0,beats.findLastIndex(v=>t>=v)),i=Math.min(cuts.length-1,stage),dt=t-beats[i],u=clamp(dt/(beats[i+1]-beats[i])),s=t*.001,active=i-3;
  if(i!==last){
    let a=cuts[i];index.textContent=a[0];name.textContent=a[en?2:1];desc.textContent=small?short[i][+!!en]:a[en?4:3];line.textContent=a[en?6:5];
    for(const [n,b] of gateButtons.entries())b.setAttribute('aria-pressed',String(active===n));
    for(const el of [name,desc,line])el.animate?.([{opacity:.18,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
    last=i
  }
  prog.style.transform='scaleX('+clamp(t/end)+')';
  scene(i,u,s);
 }
}
function mount(host,{small=false,en=!!window.StarDisplay?.en,back=()=>{},start=0,dock=null,steady=false}={}){
 const root=document.createElement('section');root.className='sl-brief'+(small?' sb-small':'');
 const lang=(a,b)=>en?b:a;
 const auto=small||!!dock;
 const calm=steady||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(dock){
   root.classList.add('sb-cinema');
   root.style.setProperty('--accent',getComputedStyle(dock).getPropertyValue('--accent'));
   root.dataset.maker=dock.closest('[data-maker]')?.dataset.maker||'rsi'
 }
 root.setAttribute('aria-label',lang('战术打击群简报','Strike group briefing'));
 root.innerHTML=`<div class="sb-head"><strong>TSG　/　${lang('战术打击群','TACTICAL STRIKE GROUP')}</strong><span>NYX　·　QV</span><button type="button" data-cmd="close">${auto?lang('跳过','SKIP'):lang('返回地图','MAP')}　×</button></div>
 <div class="sb-medium"><div class="sb-plot"><canvas></canvas></div><div class="sb-copy"><div class="sb-index"></div><b class="sb-name"></b><div class="sb-line"></div><div class="sb-desc"></div></div></div>
 <div class="sb-progress"><b></b></div><div class="sb-foot"><button data-cmd="prev" aria-label="${lang('上节','Previous')}">‹</button><button data-cmd="pause"></button><button data-cmd="next" aria-label="${lang('下节','Next')}">›</button>
 <span class="sb-abc">${['A','B','C'].map((k,i)=>'<button data-cmd="'+(i+3)+'">'+k+'</button>').join('')}</span>
 <small>${lang('示意 · 非实测','SCHEMATIC')}</small><button data-cmd="again" aria-label="${lang('重播','Replay')}">↺</button></div>`;
 host.appendChild(root);
 const pause=root.querySelector('[data-cmd=pause]'),paint=build(root,en,small);
 let now=beats[start]||0,base=performance.now()-now,frame=0,closed=false,held=false,last=-100;
 function voyage(out){
   if(!dock||calm)return null;
   const {left,top,width,height}=dock.getBoundingClientRect(),w=window.innerWidth,h=window.innerHeight;
   const source=width>64&&height>30?{transform:'translate3d('+left+'px,'+top+'px,0) scale('+width/w+','+height/h+')',borderRadius:'26px',opacity:.22}:{transform:'translate3d('+(w*.65)+'px,'+(h*.14)+'px,0) scale(.23,.24)',borderRadius:'20px',opacity:0};
   return root.animate([source,{opacity:1,offset:.26},{transform:'translate3d(0,0,0) scale(1)',borderRadius:'0px',opacity:1}],{duration:out?710:890,easing:out?'cubic-bezier(.18,.66,.36,1)':'cubic-bezier(.19,.75,.21,1)',direction:out?'reverse':'normal',fill:'both'})
 }
 const arrival=voyage(false);
 function close(instant=false){
   if(closed)return;closed=true;cancelAnimationFrame(frame);
   if(instant||!root.isConnected){arrival?.cancel();root.remove();return}
   if(dock){
    arrival?.cancel();root.style.pointerEvents='none';
    const closing=voyage(true);
    if(closing)closing.finished.then(()=>root.remove(),()=>root.remove());else root.remove();
    return
   }
   root.classList.add('sb-exit');root.style.pointerEvents='none';
   setTimeout(()=>root.remove(),470)
 }
 function finish(){close(!auto);back()}
 function display(){
   if(closed)return;
   if(!root.isConnected){close(true);return}
   if(!held)now=performance.now()-base;
   if(auto&&document.hidden){finish();return}
   if(now>=end&&auto){finish();return}
   if(now>=end){now=end-1;held=true}
   if(now-last>=(small?32:22)||held||now<last){paint(now);last=now}
   if(pause.dataset.held!==String(held)){pause.dataset.held=String(held);pause.textContent=held?'▶':'Ⅱ';pause.setAttribute('aria-label',lang(held?'播放':'暂停',held?'Play':'Pause'));}
   if(!held)frame=requestAnimationFrame(display);
 }
 function jump(t,p=false){cancelAnimationFrame(frame);now=Math.max(0,t);held=p;base=performance.now()-now;last=-100;display()}
 root.addEventListener('click',e=>{
   e.stopPropagation();const cmd=e.target.closest('button')?.dataset.cmd;if(!cmd||closed)return;
   const i=beats.findLastIndex(x=>x<=now);
   if(cmd==='close')return finish();
   if(cmd==='again')jump(0);
   else if(cmd==='pause')jump(now>=end-2?0:now,!held);
   else if(cmd==='prev'||cmd==='next')jump(beats[Math.min(cuts.length-1,Math.max(0,i+(cmd==='prev'?-1:1)))]);
   else jump(beats[+cmd]);
 });
 for(const ev of ['pointerdown','pointerup','dblclick','keydown'])root.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();finish()}});
 if(!auto)root.querySelector('[data-cmd=close]').focus({preventScroll:true});
 display();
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
window.StrikeBrief={mount,tick,clear,queue(key,full=false){
 if(key!=='tsg'||current||pending||document.hidden||document.querySelector('dialog[open]'))return;
 pending={at:performance.now(),full}
}};
window.addEventListener('pagehide',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
})();
