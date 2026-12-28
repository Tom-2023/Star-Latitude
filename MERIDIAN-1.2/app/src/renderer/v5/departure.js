// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// The quiet screen is local. Only connection state and local time are shown.
const Departure=(()=>{
 const host=document.createElement('section'),phone=document.body.dataset.device==='mobile';
 host.className='departure';host.hidden=true;
 const ink='<svg viewBox="0 0 320 300" fill="none" aria-hidden="true"><defs><radialGradient id="latHalo" cx=".32" cy=".24" r=".74"><stop stop-color="#386377"/><stop offset=".7" stop-color="#102d3d"/><stop offset="1" stop-color="#09212f"/></radialGradient></defs><g stroke="currentColor"><circle cx="162" cy="150" r="126" stroke-dasharray="1 6"/><circle cx="162" cy="150" r="107" opacity=".35"/><path d="M27 150H297M162 14V286" stroke-dasharray="1 4"/><g transform="rotate(-22 162 150)"><circle cx="162" cy="150" r="83" fill="url(#latHalo)"/><g opacity=".37"><ellipse cx="162" cy="150" rx="48" ry="83"/><ellipse cx="162" cy="150" rx="20" ry="83"/><ellipse cx="162" cy="150" rx="83" ry="22"/><path d="M89 111Q162 138 235 111M89 189Q162 216 235 189"/></g><path d="M82 130C-46 153 29 200 162 182S367 130 244 129" stroke-width="1.7"/><path d="m150 192 39-27-11 20-6 17-6-13Z" fill="#ebf8f6" stroke="none"/></g><path d="M162 9V26M162 274V291M19 150H35M289 150H305" stroke-width="2"/><circle cx="256" cy="67" r="5" fill="#ffa97a" stroke="#092331" stroke-width="2"/></g></svg>';
 host.innerHTML='<div class="depart-grid"><header><b>✦　STAR LATITUDE</b><span></span></header><article><small></small><div class="depart-time"></div><div class="depart-date"></div></article><aside>'+ink+'</aside><footer><div><small></small><b></b></div><div><small></small><b></b></div></footer></div>';
 document.body.append(host);
 const launch=document.createElement('div');
 launch.className='sl-launch';launch.hidden=true;
 launch.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" class="sl-launch-icon" viewBox="0 0 100 100">

<g fill="none" stroke="#85e4e2"><circle cx="50" cy="50" r="35" stroke-width="3"/><path d="M16 50H84M25 28Q50 40 75 28M25 72Q50 60 75 72" stroke-width="2.5" opacity=".8"/>
<ellipse cx="50" cy="50" rx="45" ry="15" transform="rotate(-32 50 50)" stroke-width="3.5"/></g>
<path d="M60 12L61 35L78 44L58 48L50 70L49 49L30 40L52 34Z" fill="#f4f8ee"/><circle cx="18" cy="75" r="6" fill="#ff9d62"/></svg><b>STAR LATITUDE</b><small>星　纬</small>`;
 host.append(launch);
 const standby=typeof IdleInstrument!=='undefined'?IdleInstrument.mount(host):null;
 function show(node,value){
  if(node.textContent!==value)node.textContent=value;
 }
 let first=true;
 const q=k=>host.querySelector(k),cells=[...host.querySelectorAll('footer>div')];
 let link='idle',paired=false,signature='';
 const name={waiting_auth:['请在电脑首页连接','Connect on desktop'],waiting_game:['等待游戏启动','Waiting for game'],auth_error:['请检查游戏口令','Check passphrase'],connecting:['正在连接','Connecting'],connected:['等待角色数据','Waiting for character'],idle:['正在建立连接','Starting connection'],unsupported:['版本不匹配','Unsupported version']};
 function status(s){link=s?.kind||'idle';if(typeof s?.paired==='boolean')paired=s.paired}
 function update(visible,model,steady=false){
  const time=visible?new Date():null;
  standby?.(visible,model,steady,time);
  if(host.hidden===!!visible)host.hidden=!visible;
  if(first){
   first=false;
   if(!standby&&visible&&!window.SLReview&&!steady&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&window.StarDisplay?.boot!==0){
    launch.hidden=false;
    setTimeout(()=>{launch.hidden=true},1910)
   }
  }
  if(!visible){launch.hidden=true;return false}
  const en=window.StarDisplay?.en,fmt=(a,b)=>en?b:a;
  // The optical field above runs continuously. Only refresh the displayed
  // minute when that minute or the actual connection information changes.
  const waiting=link==='connected'&&typeof GroundNav!=='undefined'&&GroundNav.waitingForVehicle?.(model);
  const key=[Math.floor(time.getTime()/60000),time.getTimezoneOffset(),link,paired,en,!!model,model?.context?.game,phone&&window.latitudeUnit,waiting].join('/');
  if(key===signature)return true;signature=key;
  const live=link==='connected',present=!!model&&live;
  const values=[present?(model?.context?.game==='IN_GAME'?fmt('已接收遥测','Receiving data'):fmt('等待进入宇宙','Waiting for universe')):(name[link]||name.idle)[en?1:0],phone||paired?fmt('已配对','Paired'):fmt('未配对','Not paired')];
  if(waiting)values[0]=fmt('等待载具信息','Waiting for vehicle data');
  show(q('header span'),phone?window.latitudeUnit==='desktop'?fmt('移动副屏　/　PANEL','PANEL'):fmt('移动仪表　/　MOBILE','MOBILE'):fmt('出航准备　/　PREFLIGHT','PREFLIGHT'));
  show(q('article small'),fmt('本地时间　 /　LOCAL TIME','LOCAL TIME'));
  const pad=n=>String(n).padStart(2,'0');
  show(q('.depart-time'),pad(time.getHours())+':'+pad(time.getMinutes()));
  show(q('.depart-date'),time.toLocaleDateString(en?'en-US':'zh-CN',{year:'numeric',month:'short',day:'numeric',weekday:'short'})+'　 /　UTC '+time.toISOString().slice(11,16));
  cells.forEach((el,i)=>{
   const ok=String(i?phone||paired:present);
   if(el.dataset.ok!==ok)el.dataset.ok=ok;
   show(el.querySelector('small'),i?fmt('手机连接 / MOBILE','MOBILE'):fmt('游戏数据 / TELEMETRY','TELEMETRY'));
   show(el.querySelector('b'),values[i]);
  });
  return true
 }
 return {update,status}
})();
