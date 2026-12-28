// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const SLArmory=(()=>{
 const A=SLArms;
 const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const fmt=x=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:1}):'—';
 const arrows={prev:'‹',next:'›'};
 function mount(host,model,en,anchor){
  const root=host.querySelector('.sa-root'),library=A.open(model),{guns}=A;
  const l=(z,e)=>en?e:z;
  const q=(s,p=root)=>p.querySelector(s);
  const btn=(action,label,cn='',extra='')=>'<button type="button" data-sa="'+action+'" class="'+cn+'" '+extra+'>'+label+'</button>';
  const opt=(value,label,current)=>'<option value="'+esc(value)+'"'+(value===current?' selected':'')+'>'+esc(label)+'</option>';
  const title=(v)=>'aria-label="'+esc(v)+'" title="'+esc(v)+'"';
  const fig=(z,e,v)=>'<div><small>'+l(z,e)+'</small><b>'+v+'</b></div>';
  function protection(){
   const source=A.status,armor=A.armor(model);
   return '<div class="sa-prov" data-state="'+(source.error?'error':source.comparison)+'">'+esc(A.reference(en))+'</div>'+
    (armor?'<article><header><b>'+l('本舰装甲阈值','SHIP ARMOUR')+'</b><small>'+
     (armor.base?l('基础型号参考','Base model reference'):l('本型参考','Model reference'))+'</small></header>'+
     '<div class="sa-spec-grid">'+fig('实弹阈值','Ballistic threshold',fmt(armor.physical))+fig('能量阈值','Energy threshold',fmt(armor.energy))+
     fig('装甲 HP','Armour HP',fmt(armor.hp))+'</div></article>':'<p>'+l('本型暂无已核对的装甲参数。','No confirmed armour data for this model.')+'</p>');
  }
  // An unmatched or unarmed hull can still show verified armour. Never invent
  // an empty gun, bind an editable slot or create a preset to provide access.
  if(!library){
   let clean=false,stamp='';
   const render=()=>{
    root.innerHTML='<div class="sa-pop"><section class="sa-refs"><header><b>'+l('舰体防护','HULL PROTECTION')+'</b></header><div class="sa-scroll">'+protection()+
     '<p>'+l('本型暂无可配置的火炮资料。','No configurable gun records for this model.')+'</p></div></section></div>';
    stamp=A.status.stamp
   };
   render();
   async function check(){
    if(clean||!root.isConnected||document.hidden)return;
    await A.refresh();
    if(!clean&&root.isConnected&&stamp!==A.status.stamp)render()
   }
   const timer=setInterval(check,60000);void check();
   return {back(){return false},dispose(){clean=true;clearInterval(timer)}}
  }
  const slotName=g=>g?esc((g.pool==='idrisNose'?((g.type==='beam'?'K':'M')+l(' 炮 · ',' · ')):'')+(en?g.name:g.zh||g.name)):l('标配待核实','Unverified stock');
  const typed=g=>g&&A.desc(g,en);
  const isAlt=!A.data.ships[model.ship.id];
  const state={places:library.ref.places,view:'pair',en,filter:'',zoom:v=>{q('[data-sa="zoom:reset"]').textContent=Math.round(v.zoom*100)+'%'}};
  let selected=state.places.find(p=>p.code===anchor)||state.places[0],index=-1,term='',sort='name',damage='',all=false,action='',notice='';
  let clean=false,plotKey='';
  const reset=()=>state.lens={offset:[0,0],zoom:1,turn:0,labels:{}};
  reset();
  const mode=(a,t,chosen)=>btn(a,t,chosen?'on':'','aria-pressed="'+chosen+'"');
  const word=(a,b)=>l(a+' <small>'+b+'</small>',b);
  const profileName=p=>p.name||l('我的配置 ','Loadout ')+p.id;
  const allRoles=new Set(state.places.map(p=>p.code[0]));
  const roles=[['M','有人','Manned'],['R','遥控','Remote'],['P','机炮','Guns'],['D','点防御','PDC']].filter(r=>allRoles.has(r[0]));
  const hasPoints=state.places.some(p=>p.pos);
  const step=(d)=>{
   const items=state.places.filter(t=>!state.filter||t.code[0]===state.filter);
   choose(items[(items.indexOf(selected)+d+items.length)%items.length].code)
  };
  const profiles=()=>{q('.sa-profiles').innerHTML='<div class="sa-book"><label class="sa-code">'+l('武备预设','LOADOUT')+
    '<select data-arm-config aria-label="'+l('切换武备预设','Choose a loadout')+'">'+library.book.map(p=>opt(p.id,profileName(p),library.current().id)).join('')+'</select></label>'+
    btn('clone',l('＋ 另存为','＋ Save as'))+btn('rename',l('管理','Manage'))+(library.book.length>1||library.current().name||Object.keys(library.current().fits).length?btn('drop',l('删除','Delete'),'sa-risk'):'')+'</div>'+
    '<div class="sa-signature"><i></i><span role="status">'+esc(notice||(!library.saved?l('本机存储不可用，仅本次有效','Temporary · storage unavailable'):library.skipped?l('部分旧版挂点已变化，待复核','Check changed mounts'):l('本机自动保存','Auto-save · local')))+'</span></div>'};
  const popup=(task='')=>{
   const area=q('.sa-pop');action=task;area.hidden=!task;
   if(!task){area.innerHTML='';if(returnTo?.isConnected)returnTo.focus({preventScroll:true});returnTo=null;return}
   const item=library.current(),edit=task==='rename'||task==='clone',clone=task==='clone';
   const heading=clone?l('另存预设','Save a copy'):edit?l('管理预设','Manage loadout'):task==='drop'?l('删除预设','Remove loadout'):l('恢复出厂武备','Restore stock guns');
   area.innerHTML='<form aria-label="'+heading+'"><b>'+heading+'</b>'+
    (edit?'<label>'+l('名称','Name')+'<input data-arm-name autocomplete="off" maxlength="34" required placeholder="'+l('例如　英仙座 · 护航','e.g. Perseus · Escort')+'" value="'+(clone?'':esc(profileName(item)))+'"></label>':
    '<p>'+esc((model.ship?.id&&typeof Cockpit!=='undefined'&&Cockpit.shipName?.(model.ship,en)||model.ship?.name||model.ship?.zh||model.ship?.id||'')+' · '+profileName(item))+' · '+(task==='drop'?l('删除后无法恢复，其余预设保留','Only this preset will be removed'):l('仅重置这一份预设','Only this loadout will change'))+'</p>')+
    '<small class="sa-warning" role="alert"></small><div class="sa-row">'+(task==='rename'?btn('restore',l('恢复标配','Restore stock'))+(library.book.length>1||item.name||Object.keys(item.fits).length?btn('drop',l('删除','Delete'),'sa-risk'):''):'')+
    '<i></i>'+btn('cancel',l('取消','Cancel'))+'<button type="submit" class="sa-apply">'+(task==='drop'?l('确认删除','Delete preset'):l('确认','Confirm'))+'</button></div></form>';
   const focus=q('input',area)||q('[data-sa=cancel]',area);
   focus.focus({preventScroll:true});focus.select?.()
  };
  const options=()=>state.places.filter(t=>!state.filter||t.code[0]===state.filter);
  const compact=()=>{
   const nodes=options(),multiple=nodes.length>1;
   const stepper=(k,zh,e)=>btn(k,arrows[k],'sa-step',title(l(zh,e))+(multiple?'':' disabled'));
   return '<div class="sa-station">'+stepper('prev','上一个炮位','Previous mount')+
   '<label><i></i><select data-arm-mount aria-label="'+l('切换炮位','Select mount')+'">'+nodes.map(t=>opt(t.code,t.code+'　'+A.station(t,en),selected.code)).join('')+
   '</select></label>'+stepper('next','下一个炮位','Next mount')+'</div>'
  };
  const labelFor=(key,n)=>{
   const w=guns[key],slot=selected.guns[n];
   const label=selected.guns.length>1?String(n+1).padStart(2,'0'):'01';
   const current=key===slot.stock,changeable=A.list(slot).some(k=>k!==slot.stock);
   const kind=current&&slot.empty?l('空位','Empty'):changeable?(current?l('标配','Stock'):l('改装','Custom')):slot.stock?l('固定','Fixed'):l('未核','N/A');
   const none=slot.pool==='idrisNose'?l('空挂点 · 选择主炮','Empty · Select gun'):slot.empty?l('空挂点','Empty hardpoint'):slotName(w);
   const gun=w?'<b>'+slotName(w)+'</b>'+(en?'':'<span>'+esc(typed(w))+'</span>')+'<small>'+esc(en?typed(w):w.name)+'</small>':'<b>'+none+'</b>';
   return btn('bar:'+n,'<i>'+label+'</i><div class="sa-calibre">S'+(w?.size||slot.size)+'<small>'+kind+'</small></div><div class="sa-desc">'+gun+'</div>'+
    '<div class="sa-output"><b>'+fmt(w?.dps)+'</b><small>DPS</small></div><strong>'+(changeable?'›':'ⓘ')+'</strong>',
    'sa-line'+(current?'':' custom'),title((w?slotName(w):'')+' '+(changeable?l('查看可更换装件','Choose compatible guns'):l('查看信息','Show details'))))
  };
  const armorLine=()=>{
   const a=A.armor(model);
   return a?'<small>'+l('本舰装甲阈值','ARMOUR THRESHOLDS')+(a.base?l(' · 基础型',' · BASE'):'')+' ↗︎</small>'+
    '<b>'+l('实弹 ','BALL ')+fmt(a.physical)+'　'+l('能量 ','EN ')+fmt(a.energy)+'</b>':
    '<small>'+l('装甲资料','ARMOUR')+' ↗︎</small><b>'+l('该型号待核实','Unconfirmed')+'</b>'
  };
  let targetHP=10000,returnTo=null;
  function figures(){
   const area=q('.sa-pop');
   const entries=selected.guns.map((s,i)=>library.read(selected,i)),rows=new Map();
   for(const key of entries)if(key)rows.set(key,(rows.get(key)||0)+1);
   const peak=entries.length&&entries.every((k,i)=>k?Number.isFinite(guns[k]?.dps):selected.guns[i].empty)?
    entries.reduce((total,k)=>total+(guns[k]?.dps||0),0):null;
   const ttk=peak>0?targetHP/peak:null;
   const source=A.status,web=source.build!==A.data.build;
   const options=[5000,10000,25000,50000,100000];
   const units=[...rows].map(([key,count])=>{
    const g=guns[key],p=A.stats(key);
    if(!p||!g)return '';
    return '<article><header><b>'+slotName(g)+'</b><small>S'+g.size+' × '+count+'</small></header><div class="sa-spec-grid">'+
     fig('单炮峰值 DPS','Peak DPS',fmt(p.dps))+fig('持续 DPS','Sustained DPS',fmt(p.sustained))+
     fig('伤害类型','Damage',esc(l(({energy:'能量',physical:'实弹',distortion:'畸变'})[g.damage]||'—',g.damage)))+fig('射速 RPM','Rate · RPM',fmt(p.rpm))+
     fig('弹速 m/s','Velocity · m/s',fmt(p.speed))+fig('功率参考值','Power draw',fmt(p.power))+'</div></article>'
   }).join('');
   action='figures';area.hidden=false;
   area.innerHTML='<section class="sa-refs"><header><b>'+l('舰体与火力','HULL & FIREPOWER')+'　/　'+selected.code+'</b>'+
    btn('cancel',l('返回 ×','Back ×'))+'</header><div class="sa-scroll">'+
    protection()+
    (units||'<p>'+l('当前炮位无可核对武器。','No confirmed weapon at this station.')+'</p>')+
    '<article><header><b>'+l('当前炮位理论 TTK','Ideal mount TTK')+'</b><small>'+fmt(peak)+' DPS</small></header>'+
    '<div class="sa-est"><label>'+l('模拟目标耐久','Test target HP')+' <select data-sa-health>'+options.map(n=>opt(n,fmt(n)+' HP',targetHP)).join('')+'</select></label>'+
    '<strong>'+(ttk==null?'—':ttk<.1?'&lt; 0.1 s':ttk.toFixed(1)+' s')+'</strong></div>'+
    '<p>'+l('模拟耐久除以本炮位峰值秒伤。假设全命中，不含护盾、装甲、散热或换弹。','Simulated HP divided by mount peak DPS. All hits assumed. Excludes shielding, armour, heat and reloads.')+'</p>'+
    (web?'<p>'+l('网页与本地版号不同，TTK 仍用内置资料。','Different game build. TTK uses bundled figures.')+'</p>':'')+
    '</article><p>'+l('仅供配装估算，参数不代表游戏回传。缺项或来源冲突显示 —。','For fitting estimates only. Not live telemetry. Dashes mark missing or disputed fields.')+'</p></div></section>';
  }
  const summary=()=>{
   const entries=selected.guns.map((s,i)=>library.read(selected,i));
   const sum=entries.every((k,i)=>k?Number.isFinite(guns[k]?.dps):selected.guns[i].empty)?entries.reduce((v,k)=>v+(guns[k]?.dps||0),0):null;
   const role=selected.combined?l('同尺寸合并，左右待核','Grouped · exact mounts pending'):selected.mount?l('S'+selected.mount+' 炮座 · 以下为单炮尺寸','S'+selected.mount+' base · sizes below are per gun'):l('逐门选装　/　单炮秒伤','Select barrel · peak DPS');
   const special=model.base==='idrisp'&&selected.code==='P1'?(entries[0]===null?l('原厂空置。点上方空挂点选 M 炮或 K 炮，需相应升级件。','Stock empty. Select M or K above. Matching upgrades required.'):guns[entries[0]]?.type==='beam'?l('K 套件 · 光束炮峰值待核实。仅保存配装。','K kit · Peak DPS unverified. Saved locally.'):l('M 型轨道炮 · 需兼容的升级件。仅保存配装。','M railgun · Requires a compatible upgrade. Saved locally.')):selected.code[0]==='D'?l('点防御按整座配套更换。','PDC variants replace the whole unit.'):model.base==='perseus'&&selected.code==='R2'?l('副驾驶接管上遥控炮，空席时由驾驶员联控。','Copilot takes the upper remote. Otherwise linked to the pilot.'):model.base==='perseus'&&selected.code==='R1'?l('舰桥炮手席控制下遥控炮。','The bridge gunner controls the lower remote.'):!selected.pos?l('该组尚未核准舰体坐标。','Exact gun positions have not been verified.'):'';
   q('.sa-details').style.setProperty('--at',A.tone(selected.code));
   q('.sa-details').innerHTML=compact()+'<div class="sa-detail-note"><span>'+role+'</span><b>× '+selected.guns.length+'</b></div><div class="sa-bars">'+entries.map(labelFor).join('')+
   (special?'<small class="sa-special">'+special+'</small>':'')+'</div>'+
   '<div class="sa-total">'+btn('figures',armorLine(),'sa-figures',title(l('查看装甲、单炮资料与模拟 TTK','Armour, weapon stats and simulated TTK')))+
    '<span class="sa-mount-total"><small>'+l('本炮位合计','MOUNT TOTAL')+'</small><strong>'+fmt(sum)+' <small>DPS</small></strong></span></div>';
  };
  const table=()=>{
   const s=selected.guns[index],choice=library.read(selected,index);
   const rows=A.list(s,term,sort,damage);
   const list=q('.sa-list');
   const n=rows.length;
   q('.sa-count').textContent=n;
   list.innerHTML=(!n?'<p>'+l('未找到匹配的武器','No matching weapon')+'</p>':rows.map(k=>{
    const g=guns[k],stock=k===s.stock;
    return btn('fit:'+k,'<div><b>'+(s.maxSize?'S'+g.size+' · ':'')+slotName(g)+'</b> '+(stock?'<em>'+l('标配','Stock')+'</em>':'')+
    '<small>'+esc(en?typed(g):g.name)+(Number.isFinite(g.rpm)?' · '+fmt(g.rpm)+' RPM':'')+'</small></div>'+
    '<div class="sa-output"><b>'+fmt(g.dps)+'</b><small>'+esc(en?'DPS':typed(g))+'</small></div>',
    'sa-result'+(choice===k?' on':''),'aria-pressed="'+(choice===k)+'"')
   }).join(''));
   list.scrollTop=0;
  };
  const drawer=()=>{
   const s=selected.guns[index],choice=library.read(selected,index),stock=guns[s.stock],now=guns[choice],change=A.list(s).some(k=>k!==s.stock);
   const pairs=selected.guns.filter(t=>t.pool===s.pool&&t.size===s.size&&t.maxSize===s.maxSize&&t.stock===s.stock).length;
   let top='<div class="sa-subhead">'+btn('back','‹ '+l('炮位','Mount'))+'<b>'+selected.code+' · '+String(index+1).padStart(2,'0')+'　S'+s.size+(s.maxSize?'–S'+s.maxSize:'')+'</b><i></i>'+
    (s.stock!==choice?btn('stock',l('恢复标配','Use stock')):'')+'</div><div class="sa-stock">'+l('出厂','Stock')+'　<b title="'+esc(stock?.name)+'">'+(stock?slotName(stock):s.empty?l('空挂点','Empty hardpoint'):l('未核实','Unconfirmed'))+'</b></div>';
   if(change)top+='<div class="sa-find"><input type="search" data-arm-search maxlength="52" autocomplete="off" placeholder="'+l('搜中文、型号或首字母','Name, model or initials')+'" aria-label="'+l('搜索武器','Search weapons')+'" value="'+esc(term)+'">'+
    '<select data-arm-damage aria-label="'+l('伤害类型','Damage type')+'">'+[['',l('全部','All')],['physical',l('实弹','Ballistic')],['energy',l('能量','Energy')],['distortion',l('畸变','Distortion')]].map(([v,d])=>opt(v,d,damage)).join('')+'</select>'+
    btn('sort',sort==='name'?'A–Z':'DPS ↓','',title(l('切换字母与秒伤排序','Sort by name or DPS')))+'</div>'+
    '<div class="sa-match"><span>'+l('可选','Fits')+' <b class="sa-count"></b>　DPS</span>'+
    (pairs>1?'<label><input type="checkbox" data-arm-all '+(all?'checked':'')+'>'+l('同步本炮位同款','Match paired guns')+' × '+pairs+'</label>':'')+'</div><div class="sa-list"></div>';
   else top+='<div class="sa-fixed"><b>'+(now?slotName(now):s.empty?l('空挂点','Empty hardpoint'):l('未确认默认装件','Stock part unconfirmed'))+'</b><p>'+esc(typed(now)||'')+'</p>'+(!en&&now&&now.name!==now.zh?'<small>'+esc(now.name)+'</small>':'')+'<strong>'+fmt(now?.dps)+' DPS</strong><p>'+fmt(now?.rpm)+' RPM　/　'+fmt(now?.speed)+' m/s</p><small>'+l('该挂点没有已核实的直接替换件。','No verified direct replacement for this mount.')+'</small></div>';
   q('.sa-details').innerHTML=top;
   if(change)table()
  };
  const filters=()=>{
   q('.sa-roles').innerHTML=mode('filter:any',l('全部','All'),!state.filter)+roles.map(([k,z,e])=>mode('filter:'+k,'<i>'+k+'</i>'+l(z,e),k===state.filter)).join('')
  };
  const tabs=()=>q('.sa-switch').innerHTML=[['pair','双视图','Both'],['top','俯视','Plan'],['side','纵剖','Side']].map(([k,z,e])=>mode('view:'+k,l(z,e),state.view===k)).join('');
  const plot=()=>{
   const stage=q('.sa-plot');if(!stage.isConnected)return;
   state.chosen=selected;
   if(!hasPoints){
    stage.innerHTML='<p>'+l('出厂配置已录入，暂无可核对的挂点位置。','Stock equipment listed. Exact hardpoint locations pending.')+'</p>';return
   }
   SLArmPlot.paint(stage,model,state)
  };
  function choose(code){
   const t=state.places.find(p=>p.code===code);if(!t)return;
   if(state.filter&&state.filter!==code[0])state.filter='';
   index=-1;selected=t;filters();plot();summary()
  }
  function back(){
   if(action){popup();return true}
   if(index>=0){const i=index;index=-1;summary();q('[data-sa="bar:'+i+'"]')?.focus({preventScroll:true});return true}
   return false
  }
  const zoom=(op,txt,z,e)=>btn('zoom:'+op,txt,'',title(l(z,e)));
  root.innerHTML='<section class="sa-profiles"></section><section class="sa-work"><div class="sa-board">'+
   '<div class="sa-tools"><div class="sa-switch"></div><div class="sa-zooms">'+zoom('cw','↷','旋转 90°','Rotate 90°')+zoom('out','–','缩小','Zoom out')+zoom('reset','100%','还原','Reset')+zoom('in','+','放大','Zoom in')+btn('full','⛶','','data-expand '+title(l('全屏','Expand')))+'</div></div>'+
   '<div class="sa-plot"></div><div class="sa-roles"></div></div><aside class="sa-details"></aside></section>'+
   '<footer class="sa-caption"><span>'+l((isAlt?'参考基础型号 · ':'')+'位置示意 · 峰值 DPS · 仅作配装记录',(isAlt?'Base model · ':'')+'Schematic · peak DPS · local planner')+
   '</span><span class="sa-reference" title="'+esc(A.reference(en))+'">'+esc(A.reference(en,true))+'</span></footer><div class="sa-pop" role="dialog" hidden></div>';
  const stage=q('.sa-plot');
  const full=()=>SLMapLens.expand(host,!host.hasAttribute('data-map-full'));
  if(!hasPoints)q('.sa-tools').hidden=true;
  profiles();filters();tabs();summary();plot();
  root.onsubmit=e=>{
   e.preventDefault();
   if(!action||action==='figures')return;
   const ok=action==='restore'?library.reset():action==='drop'?library.drop(true):library.write(q('[data-arm-name]').value,action==='clone');
   if(!ok){q('.sa-warning').textContent=action==='drop'?l('存储异常或配置已改变，请重开后核对','Storage or loadout changed. Reopen to check.'):l('请使用未重复的名字，最多保留 100 份。','Choose a unique name. Limit 100 loadouts.');return}
   notice=action==='drop'?l('已删除预设','Loadout deleted'):'';popup();profiles();summary();index=-1
  };
  root.onclick=e=>{
   const el=e.target.closest('[data-sa]');
   if(!el){if(e.target.closest('.sa-plot')&&hasPoints)full();return}
   const [cmd,k]=el.dataset.sa.split(':');
   if(cmd==='full'){full();return}
   if(cmd==='zoom'){stage.slZoom?.(k);return}
   if(cmd==='prev'||cmd==='next'){step(cmd==='prev'?-1:1);return}
   if(cmd==='select'){
    if(host.hasAttribute('data-map-full'))full();
    choose(k);return
   }
   if(cmd==='filter'){
    state.filter=k==='any'||state.filter===k?'':k;
    choose((options().includes(selected)?selected:options()[0]).code);return
   }
   if(cmd==='view'){
    if(state.view!==k){state.view=k;reset();tabs();plot()}return
   }
   if(cmd==='bar'){index=Number(k);damage=term='';all=false;drawer();return}
   if(cmd==='sort'){sort=sort==='name'?'dps':'name';el.textContent=sort==='name'?'A–Z':'DPS ↓';table();return}
   if(cmd==='fit'||cmd==='stock'){
    if(index<0)return;
    if(!library.update(selected,index,cmd==='stock'?null:k,all))return;
    const n=index;index=-1;summary();profiles();
    q('[data-sa="bar:'+n+'"]')?.scrollIntoView({block:'nearest'});return
   }
   if(cmd==='back'){back();return}
   if(cmd==='figures'){
    returnTo=el;figures();q('.sa-refs button')?.focus({preventScroll:true});return
   }
   if(cmd==='cancel'){popup();return}
   if(['rename','clone','restore','drop'].includes(cmd)){popup(cmd)}
  };
  root.oninput=e=>{if(e.target.matches('[data-arm-search]')){term=e.target.value;table()}};
  root.onchange=e=>{
   if(e.target.matches('[data-sa-health]')){
    if(action!=='figures')return;
    const val=Number(e.target.value);
    if(![5000,10000,25000,50000,100000].includes(val))return;
    const y=q('.sa-scroll').scrollTop;targetHP=val;figures();q('.sa-scroll').scrollTop=y;q('[data-sa-health]')?.focus({preventScroll:true});return
   }
   const target=e.target;
   if(target.matches('[data-arm-mount]'))choose(target.value);
   if(target.matches('[data-arm-all]'))all=target.checked;
   if(target.matches('[data-arm-damage]')){damage=target.value;table()}
   if(target.matches('[data-arm-config]')){library.choose(+target.value);profiles();index=-1;summary()}
  };
  root.onkeydown=e=>{
   if(['Enter',' '].includes(e.key)&&e.target.matches('.sa-point')){e.preventDefault();if(host.hasAttribute('data-map-full'))full();choose(e.target.dataset.gunId)}
   if(e.key==='Escape'&&back()){e.preventDefault();e.stopPropagation()}
  };
  const watch=new ResizeObserver(()=>{
   const next=stage.clientWidth+':'+stage.clientHeight;
   if(clean||next===plotKey||!stage.isConnected)return;
   plotKey=next;plot()
  });
  watch.observe(stage);
  let stamp=A.status.stamp;
  async function pull(){
   if(clean||!stage.isConnected||document.hidden)return;
   await A.refresh();
   if(clean||!stage.isConnected||stamp===A.status.stamp)return;
   stamp=A.status.stamp;
   const caption=q('.sa-reference');if(caption){caption.textContent=A.reference(en,true);caption.title=A.reference(en)}
   // Keep focus, scroll and the selected mount when new figures arrive.
   if(index<0){
    const old=q('.sa-bars')?.scrollTop||0,active=document.activeElement;
    const cmd=active?.closest?.('[data-sa]')?.dataset.sa;
    const stay=q('.sa-details')?.contains(active);
    summary();q('.sa-bars').scrollTop=old;
    if(stay&&cmd)Array.from(q('.sa-details').querySelectorAll('[data-sa]')).find(el=>el.dataset.sa===cmd)?.focus({preventScroll:true})
   }else table();
   if(action==='figures'){
    const y=q('.sa-scroll').scrollTop,hp=document.activeElement?.matches?.('[data-sa-health]');
    returnTo=q('.sa-figures');figures();q('.sa-scroll').scrollTop=y;
    q(hp?'[data-sa-health]':'.sa-refs button')?.focus({preventScroll:true})
   }
  }
  const timer=setInterval(pull,60000);void pull();
  return {back,dispose(){clean=true;clearInterval(timer);watch.disconnect();stage.__slDispose?.()}}
 }
 return {mount}
})();
