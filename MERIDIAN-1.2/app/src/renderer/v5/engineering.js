// Star Latitude · advisory annunciators. No controls, fabricated wear or live crew data.
'use strict';
const Engineering=(()=>{
 const groups=[
  ['main','pwr','主电源','PWR','M14 2 4 14h7l-1 8 10-13h-7z'],
  ['engine','thr','推进','ENG','M8 4h8l3 11H5zM9 8h6M8 18l-1 3m5-3v4m4-4 1 3'],
  ['shield','shld','护盾','SHD','M12 2 3 6v5c0 5 6 10 9 11 3-1 9-6 9-11V6zM12 6v11'],
  ['weapon','wpn','武器','WPN','M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6M11 12h2'],
  ['cooling','cool','散热','COOL','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4m12-14-1 4 4 1'],
  ['sensors','radr','传感','SNS','M12 12 20 4M6.5 6.5a8 8 0 1 0 11 11M3 3c-5 8 2 19 10 19M12 12h.1M4 20l4-3'],
  ['quantum','qdrv','量子引擎','QDRV','M3 12h12M6 8l10-4 5 8-5 8-10-4m7-9 4 5-4 5'],
  ['life','','生命维持','LIFE','M3 13h5l3-7 3 12 2-5h6M4 9a9 9 0 0 1 16 0M5 17c3 5 11 5 14 0'],
  ['gravity','','重力','GRAV','M4 4h16M12 7v10m-5-5 5 5 5-5M4 20h16']
 ];
 const z=(a,b)=>typeof window!=='undefined'&&window.StarDisplay?.en?b:a;
 const severity={unknown:-1,normal:0,on:0,off:1,minor:2,major:3};
 const label=k=>({major:z('严重警告','MAJOR'),minor:z('一般警告','MINOR'),off:z('已关闭','OFF'),normal:z('正常','OK'),on:z('已供电','ON'),unknown:z('无回传','N/A')})[k];
 const name=r=>z(r.zh,r.en);
 function inspect(m){
  const x=m?.context,p=x?.power||{};
  return groups.map(([id,key,zh,en,path])=>{
   const v=p[id],raw=x?.lamps?.[key],flashing=typeof raw==='string'&&raw.endsWith('_FLASHING');
   const fault=/^(MINOR|MAJOR)_(ON|FLASHING)$/.test(raw||'');
   // An OFF annunciator does not mean destroyed. Shield pool depletion
   // is separate from the shield generator and emitter power states.
   const powered=v===true||id==='shield'&&(p.shieldGen===true||p.emitters===true);
   const reportedOff=raw==='OFF',nominal=raw==='NOMINAL';
   // Power switches, warning lamps, and an empty shield pool are three distinct signals.
   // A powered generator with a dormant emitter in NAV is not a failed shield.
   // An ordinary OFF belongs in the engineering sheet. The pilot rail has
   // only two non-fault advisories: a confirmed powerplant or engine switch.
   // A disconnected power group must not synthesize a shutdown on the rail.
   const switchedOff=v===false&&!powered;
   const state=fault?raw.split('_')[0].toLowerCase():switchedOff?'off':nominal?'normal':
    powered?'on':reportedOff?'off':'unknown';
   return {id,key,zh,en,path,state,flashing:flashing&&fault,level:severity[state],switchOn:v,raw,
    flag:fault||switchedOff&&(id==='main'||id==='engine')}
  })
 }
 const keyOf=m=>m?.flags?.hasVehicle&&m?.ship&&!m.flags?.onFoot&&m.context?.motion!=='ON_FOOT'&&
  m.context?.motion!=='EVA'&&(!m.context?.game||m.context.game==='IN_GAME')?
  [m.source,m.ship.className,m.ship.nameEn||m.ship.name,m.demoRun].join('|'):'';
 function tracker(){
  let ship='',prev=null,log=[],continuous=false;
  return (m,now=Date.now())=>{
   const key=keyOf(m),current=key?inspect(m):[];
   if(!key||key!==ship){ship=key;prev=null;log=[];continuous=false}
   const changed=[],ready=key&&!m.context?.menuOpen;
   if(prev&&ready&&continuous)for(const [i,row] of current.entries()){
    const a=prev[i];
    if(a.level===row.level||a.level<0||row.level<0)continue;
    if(row.level>a.level)changed.push(row);
    log.unshift({...row,at:now,from:a.state})
   }
   continuous=!!ready;prev=current;log.length=Math.min(12,log.length);
   return {current,changed,log,key}
  }
 }
 function mount(host,combat,tabs,onOpen){
  const top=combat.querySelector('.battle-top'),watch=tracker();
  const tray=document.createElement('button');tray.type='button';tray.className='sl-faults';tray.hidden=true;
  tray.setAttribute('aria-haspopup','dialog');
  const toast=document.createElement('span');toast.className='sl-system-note';toast.hidden=true;toast.setAttribute('role','status');
  const link=document.createElement('button');link.className='sl-engineering-key';link.type='button';link.innerHTML=z('工程 <small>ENG</small>','ENGINEERING');
  top.append(toast,tray);tabs.append(link);
  const sheet=Utility.popup(host,'sl-maint',z('工程监控','Engineering'),'SYSTEMS  /  09');
  const board=document.createElement('div'),history=document.createElement('div');
  board.className='sl-bus-grid';history.className='sl-bus-record';
  const intro=document.createElement('div');intro.className='sl-bus-head';
  const caption=document.createElement('b'),totals=document.createElement('small');
  intro.append(caption,totals);sheet.body.append(intro,board,history);
  sheet.foot.textContent=z('故障灯与供电开关分开显示。— 表示暂无回传。','Annunciators and power switches are separate. — means unavailable.');
  if(window.StarDisplay?.en)sheet.panel.querySelector('header button').textContent='Back ×';
  const glyph=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const tiles=groups.map(([id,key,zh,en,path])=>{
   const tile=document.createElement('div');tile.dataset.bus=id;
   tile.innerHTML=glyph(path)+'<b>'+z(zh,'')+' <small>'+en+'</small></b><strong></strong><span></span>';
   board.append(tile);return tile
  });
  const lamps=groups.map(([id,key,zh,en,path])=>{
   const icon=document.createElement('span');icon.dataset.bus=id;icon.innerHTML=glyph(path)+'<i></i>';tray.append(icon);return icon
  });
  let before='',prevVisible=false,last='',lastHist='',expire=0,watched=null;
  const write=(e,s)=>{if(e.textContent!==s)e.textContent=s};
  function paint(){
   if(!watched?.key||sheet.panel.hidden)return;
   const {current,log,identity}=watched;
   write(caption,identity);
   const issue=current.filter(r=>r.level>=2).length,down=current.filter(r=>r.level===1).length;
   write(totals,z('故障 ','FAULT ')+issue+'    /    '+z('已关闭 ','OFF ')+down);
   for(const [i,r] of current.entries()){
    const tile=tiles[i];tile.dataset.level=r.state;tile.dataset.flash=String(r.flashing);
    const on=v=>typeof v==='boolean'?(v?'ON':'OFF'):'—';
    const power=on(r.switchOn);
    write(tile.querySelector('strong'),r.state==='on'?z('已供电','ON'):label(r.state));
    write(tile.querySelector('span'),r.id==='shield'&&typeof watched.pwr?.shieldGen==='boolean'?z('发生 ','GEN ')+on(watched.pwr.shieldGen)+' · '+z('发射 ','EMT ')+on(watched.pwr.emitters):z('开关 ','SW ')+power+(r.raw==='OFF'&&r.switchOn?'  ·  '+z('灯显 OFF','LAMP OFF'):''))
   }
   const sig=watched.key+':'+log.length+':'+log[0]?.at;
   if(lastHist===sig)return;
   lastHist=sig;
   const h=document.createElement('b');h.textContent=z('最近变化   /   本机时间','RECENT CHANGES   /   LOCAL');history.replaceChildren(h);
   if(!log.length)history.append(z('尚无变化','No changes'));
   for(const r of log){
    const line=document.createElement('div');line.dataset.level=r.state;
    const time=document.createElement('time');time.textContent=new Date(r.at).toLocaleTimeString('en-GB');
    const change=document.createElement('span');change.textContent=name(r)+'　'+label(r.from)+' → '+label(r.state);
    line.append(time,change);history.append(line)
   }
  }
  const open=()=>{
   if(!watched?.key||link.disabled)return;
   onOpen();sheet.panel.hidden=false;paint();
   if(/^(orig|rsi|mrai)$/.test(host.dataset.maker||''))Cockpit.motion?.page(sheet.body)
  };
  let announcing=null;
  const silence=()=>{
   if(!announcing)return;
   announcing=null;clearTimeout(expire);toast.hidden=true;toast.textContent='';
   delete toast.dataset.level;delete top.dataset.notice
  };
  link.onclick=tray.onclick=open;
  function update(m,visible,urgent,still){
   const next=watch(m);next.pwr=m?.context?.power;next.identity=m?.ship?.nameZh||m?.ship?.nameEn||m?.ship?.name||'';
   if(before!==next.key){before=next.key;prevVisible=false;silence();sheet.close();last='';lastHist=''}
   watched=next;
   const blocked=!!(!next.key||urgent||host.inert||m?.context?.menuOpen);
   link.hidden=!next.key;link.disabled=tray.disabled=blocked;
   if(blocked)sheet.close();
   const flags=next.current.filter(r=>r.flag),active=visible&&!blocked;
   const sig=next.key+':'+active+':'+flags.map(r=>r.id+r.state+r.flashing).join('|');
   if(last!==sig){
    last=sig;tray.hidden=!active||!flags.length;
    if(tray.hidden)delete top.dataset.alerts;else top.dataset.alerts=String(flags.length);
    for(const [i,lamp] of lamps.entries()){
     const r=next.current[i];lamp.hidden=tray.hidden||!r?.flag;
     if(lamp.hidden){
      delete lamp.dataset.level;delete lamp.dataset.flash;lamp.removeAttribute('title');
      write(lamp.lastElementChild,'');continue
     }
     lamp.dataset.level=r.state;lamp.dataset.flash=String(r.flashing);
     lamp.title=name(r)+' · '+label(r.state);
     write(lamp.lastElementChild,r.state==='off'?'−':'!');
    }
    tray.title=flags.map(r=>name(r)+' '+label(r.state)).join(' · ');
    tray.setAttribute('aria-label',tray.title+z('，查看工程监控',', open engineering'))
   }
   if(!active||!flags.length||announcing&&!flags.some(r=>r.id===announcing.id&&r.state===announcing.state))silence();
   const updates=next.changed.filter(r=>r.flag&&r.level>1);
   if(active&&prevVisible&&updates.length){
    const fresh=updates.sort((a,b)=>b.level-a.level),r=fresh[0];
    silence();announcing=r;toast.hidden=false;toast.dataset.level=r.state;top.dataset.notice='yes';
    expire=setTimeout(silence,2350)
   }
   if(announcing){
    // Reconcile the count during the current toast. A second subsystem
    // can recover before the original 2.35 s notice has finished.
    const additional=flags.filter(r=>r.level>1).length-1;
    write(toast,name(announcing)+' '+label(announcing.state)+(additional>0?'  +'+additional:''))
   }
   prevVisible=active;tray.dataset.steady=sheet.panel.dataset.steady=String(!!still);
   paint()
  }
  function voice(id){
   if(!sheet.panel.hidden&&id==='view.back'){sheet.close();return 'opened'}
   if(id!=='engineering.open'||!watched?.key||!watched.current.some(row=>row.state!=='unknown'))return 'unavailable';
   if(link.disabled)return 'blocked';
   if(!sheet.panel.hidden)return 'unchanged';
   open();return sheet.panel.hidden?'unavailable':'opened'
  }
  return {update,voice,open,close:sheet.close,get snapshot(){return watched}}
 }
 // Separate from cockpit alarms. Never keep a last ship's readings on foot.
 function walkPanel(host,button,onOpen){
  const sheet=Utility.popup(host,'sl-walk-monitor',z('工程监控','Engineering'),z('只读','READ ONLY'));
  const make=(tag,cls,parent)=>{
   const e=document.createElement(tag);e.className=cls;parent.append(e);return e
  };
  const info=make('div','sl-walk-source',sheet.body),board=make('div','sl-bus-grid',sheet.body);
  const tiles=groups.map(([id,key,zh,en,path])=>{
   const tile=make('div','',board);tile.dataset.bus=id;
   tile.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><b>'+z(zh,en)+'</b><strong></strong>';
   return {tile,value:tile.lastElementChild}
  });
  const vitals=make('div','sl-walk-readings',sheet.body);
  const metrics=[['health','健康','HP','%'],['oxygen','血氧','O₂','%'],['heartRate','心率','BPM',''],['envTemp','环境温度','ENV','°C']];
  const readings=metrics.map(()=>make('span','',vitals));
  const put=(node,v)=>{if(node.textContent!==v)node.textContent=v};
  const back=sheet.panel.querySelector('header button');
  if(window.StarDisplay?.en)back.textContent='Back ×';
  let current=null,edge=null,shown=false,automatic=false;
  function paint(){
   // Vehicle switches are meaningful only on an explicitly linked frame.
   const linked=current.flags?.hasVehicle&&current.ship;
   const rows=inspect(linked?current:null);
   const any=rows.some(r=>r.state!=='unknown');
   put(info,any?(linked.nameZh||linked.name||z('舰船系统','Ship systems')):
    z('步行中，游戏暂未回传舰船系统数据','On foot. Ship telemetry unavailable.'));
   rows.forEach((row,i)=>{
    const {tile,value}=tiles[i];
    if(tile.dataset.level!==row.state)tile.dataset.level=row.state;
    put(value,label(row.state))
   });
   metrics.forEach(([key,zh,en,unit],i)=>{
    const n=current.vitals?.[key],span=readings[i];
    span.hidden=!Number.isFinite(n);
    if(!span.hidden)put(span,z(zh,en)+'  '+(key==='envTemp'?n.toFixed(1):Math.round(n))+unit)
   });
   put(sheet.foot,any?z('仅显示当前回传的供电与故障状态','Live power and faults only'):
    z('无回传不代表停机。进入可回传数据的席位后可查看系统状态。','Missing data does not mean OFF. Use a linked seat for system readings.'))
  }
  function open(auto){
   if(!current)return;
   onOpen();automatic=auto;sheet.panel.hidden=false;paint();
   if(typeof Cockpit!=='undefined')Cockpit.motion?.page(sheet.body)
  }
  button.onclick=()=>open(false);
  function update(m,signal){
   current=m;
   if(!m){edge=null;shown=automatic=false;sheet.close();return}
   const now=performance.now(),sample=m.frameSeq??m.timestamp??m;
   if(edge?.signal!==signal)edge={signal,sample,at:now};
   if(edge.sample!==sample&&now-edge.at>=(signal?180:650)){
    if(!signal){
     if(automatic)sheet.close();
     shown=automatic=false
    }else if(!shown&&!m.context?.menuOpen&&!document.hidden){
     // Never reopen a dismissed panel on every telemetry tick.
     shown=true;
     if(sheet.panel.hidden&&!host.querySelector('.util-popup:not([hidden])'))open(true)
    }
   }
   if(!sheet.panel.hidden)paint()
  }
  function voice(id){
   if(!sheet.panel.hidden&&id==='view.back'){sheet.close();return 'opened'}
   if(id!=='engineering.open'||!current?.flags?.hasVehicle||!current.ship||!inspect(current).some(row=>row.state!=='unknown'))return 'unavailable';
   if(!sheet.panel.hidden)return 'unchanged';
   open(false);return sheet.panel.hidden?'unavailable':'opened'
  }
  return {update,voice}
 }
 return {groups,inspect,tracker,mount,walkPanel}
})();
if(typeof module!=='undefined')module.exports=Engineering;
