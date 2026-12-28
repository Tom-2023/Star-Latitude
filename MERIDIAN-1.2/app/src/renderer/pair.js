// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
(()=>{
 const $=id=>document.getElementById(id),t=(zh,en)=>window.StarDisplay?.en?en:zh;
 let last={},interval,scale=1;
 // A selection is only a proposal. Never grant access on render, on scan,
 // on a late identity event, on X/Escape or on opening the other slot.
 const picks=new Map(),savedViews=new Map(),secureSlots=new Set();
 const slot=v=>v.selected??0;
 const access=v=>v.touch?(v.permanent?'always':v.remembered?'remember':'touch'):'readOnly';
 function choice(v){
  const draft=picks.get(slot(v));
  if(draft&&draft.sequence===v.sequence){
   if(!v.verified&&['always','remember'].includes(draft.key))return 'readOnly';
   return draft.key;
  }
  return v.touch||v.autoConnect||!v.verified||v.declined||v.touchIssue?access(v):'always';
 }
 function pick(key){picks.set(slot(last),{key,sequence:last.sequence});render(last)}
 function stamp(data){
  const qr=$('dial'),g=qr.getContext('2d');
  const size=data.length,ratio=devicePixelRatio*scale,unit=Math.max(1,Math.floor(255*ratio/(size+8)));
  const w=(size+8)*unit;qr.width=qr.height=w;qr.style.width=qr.style.height=(w/ratio)+'px';
  g.fillStyle='#fff';g.fillRect(0,0,w,w);g.fillStyle='#07121c';
  data.forEach((r,y)=>r.forEach((p,x)=>{if(p)g.fillRect((x+4)*unit,(y+4)*unit,unit,unit)}));
 }
 function render(v){
  clearInterval(interval);last=v;
  const slots=v.slots||[{unit:'phone'},{unit:'desktop'}];
  for(const [i,s] of slots.entries()){
   const btn=$('role'+i);btn.textContent=(i?'02  ':'01  ')+(s.unit==='desktop'?t('副屏布局','Panel layout'):t('手机布局','Phone layout'));
   btn.setAttribute('aria-selected',String(i===(v.selected||0)));btn.dataset.active=String(!!s.active);
  }
  const n=slots.filter(s=>s.active).length;
  $('swap').textContent=t('⇄  互换布局','⇄  Swap layouts');
  $('swap').disabled=!n||!!v.compare;
  $('pair-count').textContent=n+' / 2 '+t('已连','online');
  const valid=v.expires>Date.now()&&v.modules&&(!v.known||v.replacing);
  const check=valid&&v.compare&&v.compareUntil>Date.now(),on=v.active&&!valid;
  const phase=check?'compare':valid?v.replacing?'replace':'scan':on?'online':v.error?'error':v.known?'hold':'wait';
  document.body.dataset.state=phase;
  const words={
   scan:['MOBILE DISPLAY',t('连接这个屏幕','Connect a display'),t('手机扫码。闲置电脑选「副屏布局」。用 Display 或浏览器打开副屏地址，点「连接并全屏」，核对数字。','Scan to pair. On a spare computer use Panel layout, open the address below, select Connect full screen and check both codes.')],
   online:['LINK ESTABLISHED',t('设备已连接','Device connected'),t('当前设备正在接收仪表画面。\n不需要重新扫码。关闭窗口后连接会保留。','Your display is connected. No need to scan again.\nClosing this window keeps the display running.')],
   hold:v.autoConnect?['TRUSTED DISPLAY',t('等待设备上线','Waiting for device'),t('在同一私人网络打开原设备，即可自动连接。\n换设备请点「更换设备」，取消记忆请点「忘记并断开」。','Open the original device on this network to reconnect.\nChoose Forget to remove automatic access.')]:['SAVED SESSION',t('已保留配对','Pairing saved'),t('电脑保持运行，离线最多保留 12 小时。\n重开手机端可恢复，换手机请点「更换设备」。','Keep the PC app open. Resume within 12 hours.\nTo pair a different phone, use “Change device”.')],
   compare:['VERIFY CONNECTION',t('核对设备上的数字','Check both screens'),t('只有两端数字一致时才允许连接。\n批准后，只替换此位置原有的设备。\n如果不是你发起的请求，请拒绝。','Only approve if the numbers match.\nOnly this slot is replaced.\nReject any request you did not make.')],
   replace:['CHANGE DEVICE',t('更换此设备','Change device'),t('用新设备扫描右侧二维码。\n新设备连上前，原设备仍然有效。','Scan this code with another device.\nThe current device stays paired until then.')],
   error:['NETWORK',t('检查网络','Check network'),v.error],
   wait:['LOCAL NETWORK',t('等待配对','Ready to pair'),t('请刷新配对码，或检查电脑的网络连接。','Refresh the code or check the PC network.')]
  };
  const [type,title,detail]=words[phase];
  $('brand').hidden=window.StarDisplay?.en;$('mode').textContent=v.demo?'MOBILE   /   DEMO':'MOBILE   /   LIVE';
  $('headline').textContent=title;$('eyebrow').textContent=type;$('sub').textContent=detail;
  // Display only the local origin, never the QR token, in the manual path.
  const address=$('lan-url')
  const tlsChoice=!!(valid&&!check&&v.secureModules&&/^https:\/\/[a-z0-9.-]+:\d+$/.test(v.secureAddress||''))
  const secure=tlsChoice&&secureSlots.has(slot(v))
  const toggle=$('web-code')
  toggle.hidden=!tlsChoice
  toggle.textContent=secure?t('普通扫码','Standard QR'):t('HTTPS 网页','HTTPS app')
  if(secure){
   $('eyebrow').textContent='HTTPS   /   WEB APP'
   $('sub').textContent=t('请用系统相机扫码，在 Safari 或浏览器中打开。如有证书警告，请先解决后再配对。','Scan with the system camera. Open in Safari or your browser. Resolve certificate warnings before pairing.')
  }
  address.hidden=!valid||!!check||!/^http:\/\/[\d.]+:\d+$/.test(v.address||'')
  address.querySelector('span').textContent=tlsChoice?t('地址','Address'):t('副屏地址','Display address')
  address.querySelector('code').textContent=address.hidden?'':secure?v.secureAddress:v.address
  const can=on&&v.canTouch&&!v.demo,known=can&&v.verified;
  const proposal=savedViews.get(slot(v));
  $('save-view').hidden=!known||!v.canRemember;
  $('auto-connect').checked=proposal&&proposal.sequence===v.sequence?proposal.on:!!v.autoConnect;
  $('save-label').textContent=t('记住这台设备　下次打开星纬自动连接','Remember this device and reconnect on launch');
  $('trust').hidden=!can&&!((v.savedTouch||v.revokePending)&&!v.demo&&!valid);
  $('periods').hidden=!can;
  const period=choice(v),pending=can&&period!==access(v);
  $('trustState').textContent=pending?t('触控授权 · 点完成后生效','Control · Apply with Done'):can&&v.touch?t('触控已开启','Control enabled'):t('触控 · 只读','Controls · Read only');
  $('forget').hidden=!v.savedTouch&&!v.touch&&!v.revokePending;
  $('forget').textContent=v.revokePending?t('重试撤销','Retry revoke'):v.savedTouch&&!v.remembered?t('撤销已存授权','Forget saved device'):t('撤销授权','Revoke access');
  for(const [key,text] of [
   ['readOnly',t('只读','Read only')],['touch',t('仅本次','Once')],
   ['remember',t('30 天','30 days')],['always',t('始终允许','Always')]
  ]){
   $(key).disabled=!can||(['remember','always'].includes(key)&&!known);
   $(key).setAttribute('aria-checked',String(key===period));
   $(key).tabIndex=key===period?0:-1;
   $(key).querySelector('span').textContent=text;
  }
  if(known)$('sub').textContent=v.permanent?t('身份验证通过后自动允许。可在这里撤销。','Verified reconnects are allowed until revoked.'):v.remembered?t('30 天内重新验证通过即可触控。','Verified reconnects are allowed for 30 days.'):v.savedTouch?t('记住这台设备会替换此位置的旧授权。','Remembering this device replaces the old grant.'):t('选择触控有效期。两台设备分别授权。','Choose touch access for this device only.');
  if(can&&!known)$('sub').textContent=t('验证设备后可记住授权。当前可选「仅本次」。','Only this pairing is available until device verification.');
  if(pending)$('sub').textContent=({
   always:v.savedTouch&&!v.remembered?t('点「完成」替换此位置的旧授权。此设备验证通过后可一直触控，直到撤销。','Done replaces the old device. Verified reconnects can control until revoked.'):t('点「完成」后始终允许这台设备触控。重连时验证身份，可随时撤销。','Done allows this device to control after each identity check until revoked.'),
   remember:t('点「完成」后授权这台设备 30 天。可随时撤销。','Done allows verified reconnects for 30 days. Revoke at any time.'),
   touch:t('仅本次允许触控。重新配对需再次授权。','Allow control this time. A new pairing requires approval.'),
   readOnly:t('点「完成」后只显示仪表，撤销这台设备的触控。','Done revokes control for this device. Displays stay connected.')
  })[period];
  const list=v.choices||[];
  $('network').replaceChildren(...(list.length?list:[{name:t('等待网络','Waiting for network'),address:''}]).map(n=>new Option(n.name+'   '+n.address,n.address)));
  $('network').value=v.current||'';$('network').disabled=list.length<2||!!v.known||!!check;
  $('net-title').textContent=t('电脑网络','Network');
  $('detail').textContent=v.revokePending?t('撤销未能写入磁盘，请点「重试撤销」。','Could not revoke on disk. Choose Retry revoke.'):v.touchIssue?t('无法保存授权设置，请检查本机数据目录。','Unable to save. Check your local data folder.'):t('局域网传输未加密，仅限你信任的私人网络。','Unencrypted connection. Use a trusted private network.');
  const btn=(id,show,zh,en)=>{$(id).hidden=!show;$(id).textContent=t(zh,en)};
  btn('reload',on,'刷新手机页面','Reload phone');
  if(v.autoConnect)btn('stop',true,'忘记并断开','Forget & disconnect');
  else btn('stop',true,'关闭此设备','Stop this device');
  btn('cancel',v.replacing&&!check,'取消更换','Cancel');
  btn('done',!check&&!valid,'完成','Done');
  if(pending&&period==='always')$('done').textContent=t('完成 · 始终允许','Done · Always allow');
  if(can&&!known&&period==='readOnly')$('done').textContent=t('完成 · 只读','Done · Read only');
  btn('refresh',!check,v.known&&!valid?'更换设备':'刷新配对码',v.known&&!valid?'Change device':'Refresh code');
  btn('reject',!!check,'拒绝','Reject');btn('approve',!!check,'确认连接','Approve');
  $('compare').hidden=!check;$('digits').textContent=check?v.compare:'';
  $('dial').hidden=!valid||!!check;$('connected').toggleAttribute('hidden',!!valid);
  if(!v.revokePending&&!v.touchIssue){
   if(secure||(!valid&&v.secureConnection))$('detail').textContent=t('HTTPS 局域网连接。主屏图标可在浏览器内添加。','Local HTTPS. Add the icon in your browser.')
   else if(v.secureProblem)$('detail').textContent=t('安全网页未开启，请检查证书和端口。当前为普通 HTTP。','Check the HTTPS certificate and port. This code uses HTTP.')
  }
  if(!$('dial').hidden)stamp(secure?v.secureModules:v.modules);else $('dial').width=1;
  const tick=()=>{
   const left=Math.max(0,(check?v.compareUntil:v.expires)-Date.now());
   if(valid&&left<=0){render(check?{...v,compare:null}:{...v,modules:null});return}
   const sec=Math.ceil(left/1000);
   $('time').textContent=valid?(check?t('确认剩余　','Confirm in  '):t('配对码有效期　','Code expires in  '))+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):on?t('已连接　/　ONLINE','ONLINE'):v.known?t('等待恢复　/　RESUME','PAUSED'):'STAR LATITUDE';
   $('fill').style.transform='scaleX('+(valid?Math.min(1,left/(check?45000:120000)):on?1:0)+')';
  };
  tick();if(valid)interval=setInterval(tick,500);
 }
 $('web-code').onclick=()=>{
  if(!last.secureModules)return
  const key=slot(last)
  if(secureSlots.has(key))secureSlots.delete(key);else secureSlots.add(key)
  render(last)
 }
 const act=(key,value)=>window.pairing.act(key,value,last.selected??0);
 for(const i of [0,1])$('role'+i).onclick=()=>act('slot',i);
 $('swap').onclick=()=>act('swap');
 for(const id of ['stop','cancel','reject','approve'])$(id).onclick=()=>act(id,last.compare);
 $('auto-connect').onchange=()=>{
  if(!$('save-view').hidden)savedViews.set(slot(last),{on:$('auto-connect').checked,sequence:last.sequence});
 };
 $('done').onclick=()=>{
  if(document.body.dataset.state!=='online'||!last.canTouch||last.demo)return act('close');
  act('finish',{sequence:last.sequence,period:choice(last),
   ...(!$('save-view').hidden?{autoConnect:$('auto-connect').checked}:{})});
 };
 for(const key of ['readOnly','touch','remember','always'])$(key).onclick=()=>{
  if(!last.canTouch||!last.active||last.demo||$(key).disabled)return;
  pick(key)
 };
 $('periods').onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  const options=[...$('periods').querySelectorAll('button:enabled')],i=options.indexOf(e.target);
  if(i<0)return;
  e.preventDefault();
  const b=options[(i+options.length+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))%options.length];
  b.click();b.focus();
 };
 $('forget').onclick=()=>{
  if(last.demo)return;
  // Revoke immediately. Done must not silently grant the just-revoked slot.
  picks.set(slot(last),{key:'readOnly',sequence:last.sequence});
  if(last.touch)act('touch',{enable:false,sequence:last.sequence});
  if(last.savedTouch&&!last.remembered||last.revokePending)act('forget',last.sequence);
 };
 $('reload').onclick=()=>{if(last.active)act('reload',last.sequence)};
 $('refresh').onclick=()=>act(last.known?'replace':'refresh');
 $('network').onchange=()=>act('select',$('network').value);
 function size(){scale=Math.min(innerWidth/856,innerHeight/526);$('panel').style.transform='translate('+((innerWidth-856*scale)/2)+'px,'+((innerHeight-526*scale)/2)+'px) scale('+scale+')';if(!$('dial').hidden&&last.modules)stamp(last.modules)}
 addEventListener('resize',size);addEventListener('keydown',e=>{if(e.key==='Escape')act('close')});
 size();render({});window.pairing.listen(render);window.displaySettings?.listen(()=>render(last))
})();