// Star Latitude · Pilot 04b · adapted for the integrated build, 2026-12-22. See NOTICE.
'use strict';
(()=>{
 const $=id=>document.getElementById(id),t=(zh,en)=>window.StarDisplay?.en?en:zh;
 let last={},interval,scale=1;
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
   scan:['MOBILE DISPLAY',t('连接这个屏幕','Connect your phone'),t('让手机和电脑连到同一个局域网。\n安卓可以用星纬扫码，也可以用系统相机。\niPhone 在 Safari 里打开，再添加到主屏幕。','Use the same private network on both devices.\nAndroid · Scan with Star Latitude or Camera.\niPhone · Open in Safari, then Add to Home Screen.')],
   online:['LINK ESTABLISHED',t('设备已连接','Device connected'),t('当前设备正在接收仪表画面。\n不需要重新扫码。关闭窗口后连接会保留。','Your display is connected. No need to scan again.\nClosing this window keeps the display running.')],
   hold:['SAVED SESSION',t('已保留配对','Pairing saved'),t('回到手机上的星纬，连接会自动恢复。\n需要连接其他手机时，再选择「更换设备」。','Reopen the display on your phone to resume.\nSelect “Change device” to pair another phone.')],
   compare:['VERIFY CONNECTION',t('核对手机上的数字','Check both screens'),t('只有两端数字一致时才允许连接。\n批准后，只替换此位置原有的设备。\n如果不是你发起的请求，请拒绝。','Only approve if the numbers match.\nOnly this slot is replaced.\nReject any request you did not make.')],
   replace:['CHANGE DEVICE',t('更换此设备','Change device'),t('用新设备扫描右侧二维码。\n新设备连上前，原设备仍然有效。','Scan this code with another device.\nThe current device stays paired until then.')],
   error:['NETWORK',t('检查网络','Check network'),v.error],
   wait:['LOCAL NETWORK',t('等待配对','Ready to pair'),t('请刷新配对码，或检查电脑的网络连接。','Refresh the code or check the PC network.')]
  };
  const [type,title,detail]=words[phase];
  $('brand').hidden=window.StarDisplay?.en;$('mode').textContent=v.demo?'MOBILE   /   DEMO':'MOBILE   /   LIVE';
  $('headline').textContent=title;$('eyebrow').textContent=type;$('sub').textContent=detail;
  $('touch').hidden=!(on&&v.canTouch);
  $('touch').setAttribute('aria-checked',String(!!v.touch));
  $('touch').querySelector('span').textContent=v.touch?t('本次手机触控已开启','Touch enabled for this pairing'):t('允许本次手机触控','Allow touch for this pairing');
  $('remember').hidden=!(on&&v.canTouch&&v.verified);
  $('remember').setAttribute('aria-checked',String(!!v.remembered));
  $('remember').querySelector('span').textContent=v.remembered?t('已记住 · 下次自动授权','Remembered · Auto-allow touch'):t('记住这台手机并允许触控 30 天','Allow touch on this phone for 30 days');
  if(on&&v.verified)$('sub').textContent=v.remembered?t('这台手机已通过验证。关闭下方开关可撤销授权。','Device verified. Turn off the switch to revoke access.'):v.savedTouch?t('记住本机后，将替换之前保存的设备。','Remembering this phone replaces the previous one.'):t('可仅允许这次配对，也可以记住这台安卓手机。','Allow this pairing once or remember this Android phone.');
  const list=v.choices||[];
  $('network').replaceChildren(...(list.length?list:[{name:t('等待网络','Waiting for network'),address:''}]).map(n=>new Option(n.name+'   '+n.address,n.address)));
  $('network').value=v.current||'';$('network').disabled=list.length<2||!!v.known||!!check;
  $('net-title').textContent=t('电脑网络','Network');
  $('detail').textContent=v.touchIssue?t('无法保存授权设置，请检查本机数据目录。','Unable to save. Check your local data folder.'):on&&v.canTouch&&!v.verified?t('此连接只支持本次授权。未加密，仅限可信局域网。','Session only. Use a trusted private network. Data is not encrypted.'):t('局域网传输未加密，仅限你信任的私人网络。','Unencrypted connection. Use a trusted private network.');
  const btn=(id,show,zh,en)=>{$(id).hidden=!show;$(id).textContent=t(zh,en)};
  btn('reload',on,'刷新手机页面','Reload phone');
  btn('stop',true,'关闭此设备','Stop this device');
  btn('cancel',v.replacing&&!check,'取消更换','Cancel');
  btn('done',!check&&!valid,'完成','Done');
  btn('refresh',!check,v.known&&!valid?'更换设备':'刷新配对码',v.known&&!valid?'Change device':'Refresh code');
  btn('reject',!!check,'拒绝','Reject');btn('approve',!!check,'确认连接','Approve');
  $('compare').hidden=!check;$('digits').textContent=check?v.compare:'';
  $('dial').hidden=!valid||!!check;$('connected').toggleAttribute('hidden',!!valid);
  if(!$('dial').hidden)stamp(v.modules);else $('dial').width=1;
  const tick=()=>{
   const left=Math.max(0,(check?v.compareUntil:v.expires)-Date.now());
   if(valid&&left<=0){render(check?{...v,compare:null}:{...v,modules:null});return}
   const sec=Math.ceil(left/1000);
   $('time').textContent=valid?(check?t('确认剩余　','Confirm in  '):t('配对码有效期　','Code expires in  '))+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):on?t('已连接　/　ONLINE','ONLINE'):v.known?t('等待恢复　/　RESUME','PAUSED'):'STAR LATITUDE';
   $('fill').style.transform='scaleX('+(valid?Math.min(1,left/(check?45000:120000)):on?1:0)+')';
  };
  tick();if(valid)interval=setInterval(tick,500);
 }
 const act=(key,value)=>window.pairing.act(key,value,last.selected??0);
 for(const i of [0,1])$('role'+i).onclick=()=>act('slot',i);
 $('swap').onclick=()=>act('swap');
 for(const id of ['stop','cancel','reject','approve','done'])$(id).onclick=()=>act(id==='done'?'close':id,last.compare);
 $('touch').onclick=()=>{if(!last.canTouch||!last.active||last.demo)return;act('touch',{enable:!last.touch,sequence:last.sequence})};
 $('remember').onclick=()=>{if(!last.verified||!last.active||!last.canTouch||last.demo)return;act('remember',{enable:!last.remembered,sequence:last.sequence})};
 $('reload').onclick=()=>{if(last.active)act('reload',last.sequence)};
 $('refresh').onclick=()=>act(last.known?'replace':'refresh');
 $('network').onchange=()=>act('select',$('network').value);
 function size(){scale=Math.min(innerWidth/856,innerHeight/526);$('panel').style.transform='translate('+((innerWidth-856*scale)/2)+'px,'+((innerHeight-526*scale)/2)+'px) scale('+scale+')';if(!$('dial').hidden&&last.modules)stamp(last.modules)}
 addEventListener('resize',size);addEventListener('keydown',e=>{if(e.key==='Escape')act('close')});
 size();render({});window.pairing.listen(render);window.displaySettings?.listen(()=>render(last))
})();