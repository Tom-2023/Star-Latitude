'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const copy={
    waiting:['等待厂商软件连接','Waiting for device software'],
    unpaired:['在星纬主程序里生成一次性配对码。','Request a pairing code in Star Latitude.'],
    connected:['已连接。按键分配请在星纬主程序中修改。','Connected. Edit assignments in Star Latitude.'],
    pairing:['正在核对配对码…','Checking the code…'],
    expired:['授权已结束。请重新配对。','Session ended. Pair again.'],
    denied:['操作未生效。请检查配对码或星纬中的控制权限。','Not accepted. Check your code or control permissions.'],
    offline:['请确认本机星纬已开启实体控制台。','Enable the hardware console in Star Latitude on this computer.'],
    limited:['操作太快，请稍后再试。','Please wait before trying again.'],
    invalid:['设备布局不一致，请重新选择型号。','Layout mismatch. Check your device model.'],
    missing:['不能确认按键位置。请核对设备布局。','Unknown key position. Check the device layout.'],
    layout:['布局','Layout'], auto:['跟随设备','Automatic'], manual:['手动指定','Manual'],
    stripe:['N4 Pro · 首行是触摸条','N4 Pro · row 0 is the touch bar'],
    rows:['行','Rows'], cols:['列','Columns'], dials:['旋钮','Dials'],
    pin:['星纬主程序显示的六位配对码','Six digits from Star Latitude'],
    pair:['配对','Pair'], forget:['断开本机插件','Disconnect this plugin'],
    hint:['将星纬按键或旋钮拖到需要的位置。同一台设备共用授权，重启或满 12 小时请重新配对。功能在星纬主程序中调整。','Drag Star Latitude keys or dials to your controls. Pair once per device session, for up to 12 hours. Assign actions in Star Latitude.'],
    icons:['本次用图标和标题','Use icons this session'],
    dynamic:['本次恢复旋钮读数','Restore dial values'],
    key:['按键','Key'], dial:['旋钮','Dial'], page:['页','Page']
  };
  let wire, action, uuid, lang=0, paired=false, pending=false, detected=false;
  const t=k=>copy[k]?.[lang] || '';
  function update() {
    $('size').hidden=$('profile').value!=='manual';
    $('submit').disabled=paired || pending || wire?.readyState!==WebSocket.OPEN || !/^\d{6}$/.test($('pin').value);
  }
  function send(payload) {
    if(wire?.readyState===WebSocket.OPEN) wire.send(JSON.stringify({action,context:uuid,event:'sendToPlugin',payload}));
  }
  function status(s) {
    if (!s || s.type!=='status') return;
    paired=s.paired===true;
    pending=s.status==='pairing';
    const missing=s.status==='layout' || s.index<0;
    $('model').textContent=s.model || t('manual');
    $('family').textContent=s.family==='streamdock'?'MiraBox':'Elgato';
    const parts=[];
    if (s.rows && s.cols) parts.push(s.rows+' × '+s.cols+' + '+s.dials);
    if (!detected && s.rows && s.cols) {
      detected=true;
      $('rows').value=s.rows;
      $('cols').value=s.cols;
      $('dials').value=s.dials;
    }
    if (s.index>=0) parts.push(t(s.kind)+' '+(s.index+1));
    if (s.pages) parts.push(t('page')+' '+s.page+'/'+s.pages);
    $('key').textContent=parts.join(' · ');
    $('status').textContent=missing?t('missing'):t(s.status)||t('waiting');
    $('status').parentElement.dataset.ok=String(s.status==='connected' && !missing);
    $('status').parentElement.dataset.error=String(missing || ['invalid','denied','offline','expired','limited'].includes(s.status));
    $('pair').hidden=paired;
    $('forget').hidden=!paired;
    const showMode=paired&&s.family==='streamdock'&&s.model==='MiraBox N4 Pro'&&
      (s.stripMode==='icons'||s.stripMode==='dynamic');
    $('stripmode').hidden=!showMode;
    if(showMode){
      const next=s.stripMode==='icons'?'dynamic':'icons';
      $('stripmode').dataset.mode=next;
      $('stripmode').textContent=t(next);
    }
    if (paired) $('pin').value='';
    update();
  }
  function connect(port,id,event,appInfo,actionInfo) {
    if (!/^\d{1,5}$/.test(port) || Number(port)<1 || Number(port)>65535 || typeof id!=='string' ||
        typeof event!=='string' || wire) return;
    try {
      const app=JSON.parse(appInfo);
      const details=JSON.parse(actionInfo);
      if (!/^com\.starlatitude\.(streamdeck|streamdock)\.(key|dial)$/.test(details.action)) return;
      action=details.action;
      uuid=id;
      lang=/^zh/i.test(app.application?.language||navigator.language)?0:1;
    } catch {return;}
    document.documentElement.lang=lang?'en':'zh-Hans';
    for (const n of document.querySelectorAll('[data-i]')) n.textContent=t(n.dataset.i);
    if (!action.includes('.streamdock.')) {
      for(const n of document.querySelectorAll('option[value^="n4"]')) n.remove();
    }
    wire=new WebSocket('ws://127.0.0.1:'+Number(port));
    wire.onopen=()=>{
      wire.send(JSON.stringify({event,uuid}));
      send({type:'status'});
      update();
    };
    wire.onmessage=e=>{
      try {
        const m=JSON.parse(e.data);
        if (m.event==='sendToPropertyInspector' && (!m.action || m.action===action) &&
            (!m.context || m.context===uuid)) status(m.payload);
      } catch {}
    };
    wire.onclose=()=>{
      $('pin').value='';
      pending=false;
      $('stripmode').hidden=true;
      $('status').textContent=t('waiting');
      update();
    };
  }
  $('profile').addEventListener('change',update);
  $('pin').addEventListener('input',()=>{
    $('pin').value=$('pin').value.replace(/\D/g,'').slice(0,6);
    update();
  });
  $('pair').addEventListener('submit',e=>{
    e.preventDefault();
    if ($('submit').disabled) return;
    const code=$('pin').value;
    $('pin').value='';
    pending=true;
    update();
    send({type:'pair',code,profile:$('profile').value,rows:$('rows').valueAsNumber,
      cols:$('cols').valueAsNumber,dials:$('dials').valueAsNumber});
  });
  $('stripmode').addEventListener('click',()=>{
    if(paired&&!$('stripmode').hidden)send({type:'stripMode',mode:$('stripmode').dataset.mode});
  });
  $('forget').addEventListener('click',()=>send({type:'forget'}));
  window.addEventListener('pagehide',()=>{$('pin').value='';wire?.close();});
  window.connectElgatoStreamDeckSocket=connect;
  window.connectSocket=connect;
})();
