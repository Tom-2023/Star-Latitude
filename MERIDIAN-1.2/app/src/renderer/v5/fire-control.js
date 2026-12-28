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

 function lookup(guns) {
  const exact=new Map();
  const trim=s=>fold(String(s||'').replace(/^@?item[_-]?name[_-]?/i,'').replace(/(?:_short|_itemname)$/i,''));
  const add=(key,g)=>{
   if(key)exact.set(key,!exact.has(key)||exact.get(key)===g?g:null)
  };
  for(const [id,g] of Object.entries(guns)){
   for(const n of [id,g.name,g.zh,...(Array.isArray(g.aliases)?g.aliases:[])]){
    const token=trim(n);
    add(token,g);
    if(token.length>3)add(token.replace(/(?:repeater|cannon|gatling|scattergun|autocannon)$/,''),g)
   }
  }
  return name=>{
   const raw=String(name||'').slice(0,240).normalize('NFKC').replace(/\\n/g,'\n').replace(/<[^>]{1,64}>/g,' ');
   const sizes=[...raw.matchAll(/(?:^|[\s(\[|/])S(\d{1,2})(?=$|[\s)\]|/])/gi)].map(x=>Number(x[1]));
   const candidates=new Set();
   rows:for(let row of raw.split(/\r?\n|[|/]/)){
    // Exact names take priority. In particular Breakneck S4 and Tormenter
    // S3 contain a size in their catalogue name.
    row=row.trim().replace(/\s*#\d{1,2}$/,'').trim();
    if(!row||row==='UNNAMED WEAPON')continue;
    const plain=row.replace(/^S(?:[1-9]|1\d)\s+/i,'');
    const bare=plain.replace(/(?:\s+|[(\[])S\d{1,2}[)\]]?$/i,'').trim();
    for(const candidate of new Set([row,plain,bare])){
     const token=trim(candidate);
     if(exact.has(token)){const v=exact.get(token);if(v)candidates.add(v);continue rows}
    }
    row=bare;
    const core=trim(row.replace(/^(?:Klaus\s*&\s*Werner|Klaus\s*Werner|Behring|K&W|Kastak Arms)\s+/i,'')
     .replace(/(?:\s+(?:[Ll]aser|[Bb]allistic|[Ee]nergy|[Pp]lasma))?\s*(?:[Rr]epeater|[Cc]annon|[Gg]atling|[Ss]cattergun|[Aa]utocannon|激光速射炮|激光加农炮|加农炮|实弹加特林|速射炮)$/,'')
     .replace(/^[A-Za-z]{1,4}[- ]?\d{2,4}\s*(?=[\u3400-\u9fff])/,''));
    if(core&&exact.get(core))candidates.add(exact.get(core));
    // Only a full pair of names of the same record is accepted.
    const pair=row.match(/^(.*[\u3400-\u9fff])\s+([A-Za-z\d][A-Za-z\d .&'-]*)$/);
    if(pair){
     const left=trim(pair[1].replace(/(?:激光加农炮|激光速射炮|加农炮|速射炮)$/,''));
     const right=trim(pair[2]);
     if(exact.get(left)&&exact.get(left)===exact.get(right))candidates.add(exact.get(left))
    }
   }
   const match=candidates.size===1?candidates.values().next().value:null;
   return match&&sizes.every(n=>n===match.size)?match:null
  }
 }
 // Translate only known seat terms. Unknown named seats and custom presets
 // keep the string supplied by the game, including a unique mount number.
 const seatLabels={
  turret:'炮塔',gunner:'炮手席',gunnerseat:'炮手席',turretgunner:'炮手席',turretgunnerseat:'炮手席',
  turretseat:'炮手席',mannedturret:'有人炮塔',mannedturretseat:'有人炮塔席',remoteturret:'遥控炮塔',
  remoteturretseat:'遥控炮塔席',remotegunner:'遥控炮手',remotegunnerseat:'遥控炮手席',remoteoperator:'遥控操作席',
  remoteturretoperator:'遥控炮塔操作席',mannedgunner:'有人炮手席',turretoperator:'炮塔操作席',
  turretemplacement:'固定炮位',gunneryseat:'炮手席',ballturret:'球形炮塔',mannedturretgunner:'有人炮手席',
  remoteturretgunner:'遥控炮手席',remote:'遥控席',manned:'有人席'
 };
 const directions={fore:'前',front:'前',forward:'前',rear:'后',back:'后',aft:'后',port:'左舷',left:'左舷',
  starboard:'右舷',stbd:'右舷',right:'右舷',upper:'上方',top:'上方',lower:'下方',bottom:'下方',nose:'机首',tail:'机尾',dorsal:'背部',ventral:'腹部'};
 function seatTitle(raw,en=false){
  if(en||!raw||typeof raw!=='string')return raw;
  const s=raw.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[_()\[\]-]/g,' ').trim();
  const index=s.match(/\s*#?(\d{1,3})$/);
  const words=(index?s.slice(0,index.index):s).trim().split(/\s+/);
  const pos=words.filter(x=>Object.prototype.hasOwnProperty.call(directions,x));
  const key=words.filter(x=>!Object.prototype.hasOwnProperty.call(directions,x)).join('');
  // A few turrets report only a direction. Accept a single known token, never arbitrary seat names.
  if(!key&&words.length===1&&pos.length===1)return directions[pos[0]]+(index?' '+index[1]:'');
  if(!Object.prototype.hasOwnProperty.call(seatLabels,key))return raw;
  const suffix=pos.map(x=>directions[x]).join('');
  return seatLabels[key]+(index?' '+index[1]:'')+(suffix?' · '+suffix:'')
 }
 function presetTitle(raw,en=false){
  if(en||!raw||typeof raw!=='string')return raw;
  const words=raw.trim().replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ');
  const m=/^(?:weapons?\s+)?(group|preset)\s*#?(\d{1,3})$/i.exec(words);
  if(m)return (/group/i.test(m[1])?'武器组 ':'预设 ')+m[2];
  const p={default:'默认',allweapons:'全部武器',allguns:'全部机炮',primary:'主武器',secondary:'副武器',mainbattery:'主炮组',primaryweapons:'主武器',secondaryweapons:'副武器'};
  const key=words.toLowerCase().replace(/\s+/g,'');
  return Object.prototype.hasOwnProperty.call(p,key)?p[key]:raw
 }
 function damageSummary(group,find,hp){
  const active=Array.isArray(group)?group.filter(w=>w.preset===true):[];
  let peak=0,known=0;
  for(const w of active){
   const value=find(w.name)?.dps;
   if(Number.isFinite(value)&&value>0){peak+=value;known++}
  }
  const complete=active.length>0&&known===active.length;
  return {known,count:active.length,peak:complete?peak:null,time:complete&&Number.isFinite(hp)&&hp>0?hp/peak:null}
 }
 const warn=v=>/^(?:MINOR|MAJOR)_(?:ON|FLASHING)$/.test(v);
 const showNumber=n=>Number.isFinite(n)?String(Math.round(n*10)/10):'—';
 // A seat-local view of the same ship. No new game or control channel.
 const pct=n=>Number.isFinite(n)&&n>=0&&n<=100?Math.round(n):null;
 const shieldAmount=d=>pct(d?.shield)??(Array.isArray(d?.faces)&&d.faces.length===1?pct(d.faces[0]):null);
 const ratio=n=>Number.isFinite(n)&&n>=0&&n<=1?n:null;
 const tone=n=>n==null?'absent':n<25?'danger':n<50?'low':'healthy';
 const pctText=n=>n==null?'—':n+'%';
 function distance(m){
  if(!Number.isFinite(m)||m<0)return ['—',''];
  if(m>=1e8)return [(m/1e9).toFixed(2),'GM'];
  if(m>=1e3)return [(m/1e3).toFixed(m<1e5?1:0),'km'];
  return [String(Math.round(m)),'m']
 }
 let serial=0;
 function tacticalConsole(area,deck,put,order){
  const watch=deck('section','fc-watch',area),tabs=deck('nav','fc-watch-tabs',watch);
  const choices=[['shield','护盾分区','Shields','M12 2L20 5V11Q20 18 12 22Q4 18 4 11V5Z M12 6V17M7 11H17'],
    ['nav','量子航线','Quantum','M4 19L18 5M12 5H18V11M7 7C14 1 23 9 21 15M18 18C10 25 0 16 3 9']];
  const keys=choices.map(([id,cn,us,d])=>{
   const key=deck('button','',tabs);key.type='button';key.dataset.view=id;
   key.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.7" d="'+d+'"/></svg>';
   const caption=deck('span','',key);
   key.onclick=()=>switchTo(id);
   return {key,caption,cn,us}
  });
  const shield=deck('section','fc-guard',watch),grid=deck('div','fc-envelope',shield);
  const figure=deck('div','fc-holo',grid);
  // Protocol order is FWD, AFT, PORT, STBD. The approved model points left,
  // therefore starboard is above the hull and port below it.
  const quads=[['舰艏','FWD'],['舰艉','AFT'],['左舷','PORT'],['右舷','STBD']].map(([cn,us],i)=>{
   const item=deck('div','fc-sector',grid);item.dataset.direction=String(i);
   return {item,caption:deck('small','',item),number:deck('b','',item),cn,us}
  });
  const whole=deck('div','fc-single',grid),wholeLabel=deck('small','',whole),wholeValue=deck('b','',whole);
  const guardFoot=deck('div','fc-guard-foot',shield),orientation=deck('small','',guardFoot);
  const gauge=deck('progress','',guardFoot);gauge.max=100;
  const hpLabel=deck('span','',guardFoot),hp=deck('b','',guardFoot);
  const nav=deck('section','fc-course',watch),range=deck('div','fc-range',nav);
  const label=deck('small','',range),amount=deck('b','',range),unit=deck('span','',range),fraction=deck('strong','',range);
  const chart=deck('div','fc-orbits',nav);
  chart.setAttribute('role','img');
  const progress=deck('progress','fc-leg',nav);progress.max=1;
  const objective=deck('button','fc-objective',nav);objective.type='button';
  const mark=deck('i','',objective,'◇'),task=deck('span','',objective),step=deck('b','',objective);
  mark.setAttribute('aria-hidden','true');objective.onclick=()=>order.click();
  let mode='shield',previous='shield',travel=false,state=null,shipKey='',chartKey='',parts=[],bubble=null;
  let quiet=false,blocked=false,english=false,style='',lastGuard='';
  const lang=(zh,en)=>english?en:zh;
  const validShip=m=>!!m.ship&&m.flags?.hasVehicle!==false;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  function releaseMap(){
   if(!chartKey)return;
   if(typeof SectorChart!=='undefined')SectorChart.remember(chart,null,true);
   chart.replaceChildren();chart.removeAttribute('aria-label');chartKey=''
  }
  function buildHull(ship){
   const key=ship&&(ship.className||ship.class_name||ship.nameEn||ship.name||ship.nameZh||ship.id)||'';
   if(key===shipKey&&figure.firstChild)return;
   shipKey=key;lastGuard='';
   const id='fcHull'+(++serial);
   const row=ship&&typeof DeckIndex!=='undefined'&&(DeckIndex.identify(ship)||DeckIndex.byId?.get(ship.id));
   // Prefer the flight and showroom models. The shield view can use their
   // true footprint without moving any of the armoury's turret controls.
   const model=row&&(DeckIndex.profile(row)||{ship:row,base:row.base||row.id});
   const plot=model&&typeof SLArmPlot!=='undefined'&&SLArmPlot;
   const upright=!!plot?.vertical?.(model),order=upright?[3,2,0,1]:[0,1,2,3];
   shield.dataset.bow=upright?'up':'left';
   quads.forEach(({item},i)=>{item.dataset.direction=String(order[i])});
   const guard=plot&&plot.guardShape?.(model,id);
   const modeled=upright||guard||model&&((typeof CommandTourSpec!=='undefined'&&CommandTourSpec.resolve?.(model.base))||
    (typeof SLDeckPlans!=='undefined'&&SLDeckPlans.chartFor?.(model)));
   const hull=guard||(plot?plot.shape(model,false,id):'');
   const symbol='M50 240L420 135L690 135L785 40L936 40L884 165L968 198L968 282L884 315L936 440L785 440L690 345L420 345Z';
   const fallback='<defs><clipPath id="'+id+'"><path d="'+symbol+'"/></clipPath></defs>'+
    '<path d="'+symbol+'" class="sa-shell"/><path d="M150 240H880M480 150L692 240L480 330M855 189V291" class="sa-ribs"/>';
   const paths=['M-18 28Q-160 240 -18 452','M1018 28Q1160 240 1018 452',
    'M20 490Q500 648 980 490','M20 -10Q500 -168 980 -10'];
   const zone=(d,name)=>'<g class="'+name+'"><path class="fc-arc-back" d="'+d+'"/>'+
      '<path class="fc-arc-fill" pathLength="100" d="'+d+'"/></g>';
   // All SVG fragments are local paths. No user, ship or route strings are inserted.
   figure.innerHTML='<svg viewBox="-166 -128 1332 736" aria-hidden="true">'+
    '<defs><linearGradient id="'+id+'Pulse"><stop stop-color="currentColor" stop-opacity="0"/><stop offset=".82" stop-color="currentColor" stop-opacity=".36"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>'+
    '<g fill="none" stroke="currentColor" stroke-width="2" opacity=".34">'+
    '<ellipse cx="500" cy="240" rx="564" ry="304" stroke-dasharray="4 14"/><ellipse cx="500" cy="240" rx="463" ry="249" stroke-dasharray="28 17 3 10"/>'+
    '<path d="M-114 240H1120M500 -110V590" stroke-dasharray="15 9"/></g>'+
    (ship?(hull||fallback)+'<g clip-path="url(#'+id+')"><g class="fc-sweep"><rect width="180" height="480" fill="url(#'+id+'Pulse)"/><path d="M157 0V480" stroke="currentColor" stroke-width="4" stroke-opacity=".58"/></g></g>':'')+
    '<g class="fc-sectors" fill="none" stroke-linecap="round">'+order.map(i=>zone(paths[i],'fc-arc')).join('')+
      zone('M500 -90A590 330 0 1 1 499.9 -90','fc-bubble')+'</g>'+
    '<path fill="currentColor" d="'+(upright?'M500 -119L463 -83L500 -95L537 -83Z':'M-155 240L-111 200L-125 240L-111 280Z')+'"/></svg>';
   parts=Array.from(figure.querySelectorAll('.fc-arc'));
   bubble=figure.querySelector('.fc-bubble');
   shield.dataset.hull=!ship?'none':hull&&modeled?'model':'symbol'
  }
  function drawArc(group,n){
   group.dataset.tone=tone(n);
   const fill=group.lastElementChild;
   fill.setAttribute('stroke-dasharray',(n||0)+' 101');
   fill.setAttribute('stroke-dashoffset',String(-((100-(n||0))/2)))
  }
  function updateGuard(){
   const present=validShip(state),data=present&&state.defense;
   const faces=Array.isArray(data?.faces)?data.faces:[],count=[1,2,4].includes(faces.length)?faces.length:0;
   const values=quads.map((_,i)=>i<count?pct(faces[i]):null);
   const sum=shieldAmount(data);
   const hull=pct(data?.hull);
   buildHull(present?state.ship:null);
   const tag=[present,english,count,sum,hull,...values].join('|');
   if(lastGuard===tag)return;
   lastGuard=tag;
   const single=count<=1;
   grid.dataset.faces=String(count);
   whole.hidden=!single;
   put(wholeLabel,!present?lang('无本舰数据','NO SHIP DATA'):count===1?lang('全向盾','OMNI'):sum!=null?lang('仅总盾量','TOTAL ONLY'):lang('未回传护盾','NO SHIELD DATA'));
   put(wholeValue,present&&sum!=null?pctText(sum):'');
   whole.dataset.tone=tone(sum);
   drawArc(bubble,single?sum:null);
   quads.forEach(({item,caption,number,cn,us},i)=>{
    item.hidden=single||i>=count;
    const value=values[i];item.dataset.tone=tone(value);
    put(caption,lang(cn,us));put(number,pctText(value));
    drawArc(parts[i],value)
   });
   put(orientation,!present?lang('未连接本舰','NO SHIP'):shield.dataset.bow==='up'?lang('△ 舰艏','△ BOW'):shield.dataset.hull==='symbol'?lang('◁ 舰艏示意','◁ BOW · REF'):lang('◁ 舰艏','◁ BOW'));
   put(hpLabel,lang('船体','HULL'));put(hp,pctText(hull));guardFoot.dataset.tone=tone(hull);
   if(hull!=null)gauge.value=hull;
   gauge.hidden=hull==null;gauge.setAttribute('aria-label',hpLabel.textContent)
  }
  function updateChart(q,ratioValue){
   if(blocked){releaseMap();return}
   if(!validShip(state)){
    const key='no-ship-'+english;
    if(chartKey!==key){releaseMap();put(chart,lang('无本舰数据','NO SHIP DATA'));chartKey=key}
    return
   }
   const sector=typeof SectorChart!=='undefined'?SectorChart.get(state.location):null;
   const route=sector?.map||{};
   const key=[english,style,sector?.key,sector?.body?.name,sector?.place,travel,route.origin,route.originName,
    route.destination,route.destName,q.dest,quiet,ratioValue!=null].join('|');
   if(!sector?.sys){
    if(key!==chartKey){releaseMap();put(chart,lang('等待星系数据','NO SYSTEM DATA'));chartKey=key}
    return
   }
   // Work on a copy: this compact instrument must not change the pilot's chart.
   sector.map={...route,progress:travel?ratioValue:null};
   if(travel)sector.phoneQuantum={...q,travelProgress:ratioValue};
   if(key!==chartKey){
    releaseMap();chartKey=key;
    chart.setAttribute('aria-label',lang('航线星图','Route map')+' · '+lang(sector.sys.zh,sector.sys.en));
    SectorChart.remember(chart,sector,false);
    if(!SectorChart.mini3D(chart,sector,style,quiet))chart.innerHTML=SectorChart.draw(sector,style==='drak',true);
   }
   SectorChart.move(chart,ratioValue,sector)
  }
  function updateCourse(){
   const q=validShip(state)&&state.quantum||{},contract=state.contract;
   const [n,u]=distance(travel?q.remainingM:null);
   put(label,travel?lang('剩余距离','DIST LEFT'):lang('量子待命','STANDBY'));put(amount,n);put(unit,u);
   amount.dataset.compact=String(n.length>6);
   const value=travel?(ratio(q.travelProgress)??ratio(state.location?.map?.progress)):null;
   put(fraction,value==null?'—':(q.leg?.partial?'≈ ':'')+(Math.floor(value*1000+1e-7)/10).toFixed(1)+'%');
   progress.hidden=value==null;
   if(value!=null&&progress.value!==value)progress.value=value;
   progress.setAttribute('aria-label',lang('量子航程进度','Quantum progress'));
   const text=String(contract?.objective||contract?.title||'').replace(/<\/?em\d{0,2}>/gi,'').replace(/\\n|[\r\n]+/g,' ').trim().slice(0,190);
   put(task,text||lang('未追踪合约','No tracked contract'));
   if(objective.title!==text)objective.title=text;
   const count=contract?.total,done=contract?.completed;
   put(step,text&&Number.isInteger(count)&&count>0&&Number.isInteger(done)&&done>=0&&done<=count?done+' / '+count:'↗︎');
   updateChart(q,value)
  }
  function render(){
   const navOn=mode==='nav';
   const switched=watch.dataset.view!==mode;
   if(switched){
    watch.dataset.view=mode;shield.hidden=navOn;nav.hidden=!navOn;
    keys.forEach(({key})=>key.setAttribute('aria-pressed',String(key.dataset.view===mode)));
    if(!quiet&&!reduced.matches)(navOn?nav:shield).animate([{opacity:.1,transform:'translateY(3px)'},{opacity:1,transform:'none'}],
     {duration:245,easing:'cubic-bezier(.2,.82,.28,1)'})
   }
   keys.forEach(({caption,cn,us})=>put(caption,lang(cn,us)));
   if(navOn)updateCourse();
   else{releaseMap();updateGuard()}
  }
  function switchTo(id){
   if(!state||blocked||id===mode)return;
   mode=id;render()
  }
  function reset(){
   releaseMap();mode=previous='shield';state=null;travel=false;lastGuard='';
  }
  function update(model,maker,still,newSeat,covered){
   if(newSeat)reset();
   state=model;style=maker;quiet=!!still;blocked=!!covered;english=!!window.StarDisplay?.en;
   const underway=validShip(model)&&model.quantum?.state==='TRAVELING';
   if(underway!==travel){
    if(underway){previous=mode;mode='nav'}else mode=previous;
    travel=underway
   }
   render()
  }
  return {update,reset}
 }
 function mount(host,{demo=false}={}){
  const box=document.createElement('section');
  box.setAttribute('aria-label','炮位火控 / Fire control');box.hidden=true;
  box.className='brand-surface sl-fire';
  // No timers or telemetry-driven motion. Only the fine background stripe
  // animates, and only while the panel is visible and motion is permitted.
  let gatac=false,drift=false;
  const refreshDrift=()=>box.classList.toggle('fc-drift',drift&&!document.hidden&&!box.hidden);
  const deck=(tag,cls,parent,copy)=>{
   const el=document.createElement(tag);if(cls)el.className=cls;if(copy)el.textContent=copy;parent.append(el);return el
  };
  const put=(e,v)=>{if(e.textContent!==v)e.textContent=v};
  const top=deck('header','fc-top',box),head=deck('div','fc-id',top);
  const renderShip=CrewStation.stationHeader(top);
  const source=deck('small','',head),seat=deck('b','',head);
  const cfg=deck('div','fc-config',top),cfgTitle=deck('small','',cfg),preset=deck('b','',cfg);
  const ready=deck('div','fc-ready',top),total=deck('strong','',ready),readyLabel=deck('span','',ready);
  // Same-vessel readout. Do not use another contact's route, a previous leg,
  // or client-side extrapolation when a remote/static turret has no frame.
  const bandRow=deck('div','fc-vessel',box);
  const vesselField=(cls)=>{
   const cell=deck('div',cls,bandRow);
   return {cell,caption:deck('small','',cell),value:deck('b','',cell)}
  };
  const screen=vesselField('fc-screen'),body=vesselField('fc-hull'),route=vesselField('fc-route'),eta=vesselField('fc-eta');
  for(const field of [screen,body]){
   field.gauge=deck('progress','',field.cell);field.gauge.max=100;
   field.gauge.setAttribute('aria-hidden','true')
  }
  const routeEn=deck('span','',route.cell);
  const order=deck('button','fc-brief',bandRow);order.type='button';
  const orderLabel=deck('small','',order),orderName=deck('b','',order);
  const pick=deck('button','fc-pick',bandRow);pick.type='button';
  let routeKey='',fit=null,ownedMap=null,urgent=false;
  function paintDefense(field,n,label){
   const known=Number.isFinite(n)&&n>=0&&n<=100;
   put(field.caption,label);put(field.value,known?Math.round(n)+'%':'—');
   if(field.gauge.hidden===known)field.gauge.hidden=!known;
   if(known&&field.gauge.value!==n)field.gauge.value=n
  }
  function updateVessel(m){
   const ship=m.ship&&m.flags?.hasVehicle!==false,q=ship&&m.quantum||{},map=ship&&m.location?.map||{};
   paintDefense(body,ship?m.defense?.hull:null,lang('船体','HULL'));
   paintDefense(screen,ship?shieldAmount(m.defense):null,lang('本舰护盾','SHIELD'));
   const travel=q.state==='TRAVELING',isRoute=travel||q.state==='ALIGNING';
   const key=[en(),q.state,map.system,q.dest,q.destinationName,map.destination,map.destName,map.destZh].join('|');
   if(routeKey!==key){
    routeKey=key;
    const raw=text(q.dest||q.destinationName||(isRoute&&(map.destName||map.destination)));
    const has=raw&&raw!=='NO JUMP PLOT'&&q.state!=='COOLDOWN'&&q.state!=='OFF';
    const zh=!map.destName||raw===map.destName?map.destZh:'';
    const label=has?Utility.placeName(map.system,raw,zh):'—';
    const [local,english]=label.split(' / ');
    put(route.caption,lang('量子目的地','QT DEST'));
    put(route.value,local);put(routeEn,english||'');
    route.cell.title=label;route.cell.setAttribute('aria-label',route.caption.textContent+' '+label)
   }
   const t=travel&&Number.isFinite(q.etaSeconds)&&q.etaSeconds>=0?Math.ceil(q.etaSeconds):null;
   const urgency=t===null||t>10?'':t>3?'soon':'exit';
   if(eta.cell.dataset.urgency!==urgency)eta.cell.dataset.urgency=urgency;
   put(eta.caption,lang(urgency?'即将退出':'退出倒计时',urgency?'EXIT SOON':'QT EXIT'));
   put(eta.value,t===null?'—':String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
   const label=text(m.contract?.title||m.contract?.objective,144).replace(/<\/?em\d{0,2}>/gi,'').replace(/\\n|[\r\n]+/g,' ');
   put(orderLabel,lang('任务简报 ↗︎','BRIEFING ↗︎'));
   put(orderName,label||lang('未追踪合约','No contract'));
   if(order.title!==label)order.title=label;
   put(pick,fit?lang('切换模板 ↗︎','Edit fit ↗︎'):lang('手动模板 ↗︎','Manual fit ↗︎'));
   if(!job.panel.hidden)window.SLContractCard?.update(job,m)
  }
  const area=deck('div','fc-main',box),main=deck('div','fc-stack',area);
  const listHead=deck('div','fc-caption',main),rail=deck('div','fc-rail',main);
  const watch=tacticalConsole(area,deck,put,order);
  const aside=deck('article','fc-info',area),specTitle=deck('div','fc-caption',aside);
  const name=deck('h2','',aside),type=deck('p','',aside),metrics=deck('div','fc-metrics',aside);
  const nums=[],labels=[];
  for(let i=0;i<3;i++){
   const row=deck('div','',metrics);labels.push(deck('small','',row));nums.push(deck('b','',row))
  }
  const powerStatus=deck('div','fc-condition',aside),link=deck('div','fc-missing',aside);
  const defense=deck('div','fc-aux',aside);
  const foot=deck('footer','fc-bottom',box),lamp=deck('span','',foot),caption=deck('span','',foot);
  const job=Utility.popup(box,'fc-job','任务简报','MISSION');
  // FieldAtlas owns its own dialog. Release it only if this panel opened it.
  job.panel.addEventListener('click',e=>{
   if(!e.target.closest('.sl-ct-act')||!job.panel.hidden)return;
   const field=document.querySelector('dialog.sl-field[open]');
   if(!field)return;
   ownedMap=field;
   field.addEventListener('close',()=>{if(ownedMap===field)ownedMap=null},{once:true})
  });
  function releaseViews(){
   if(ownedMap?.open)ownedMap.close();
   ownedMap=null;job.close();closeDrawer(false);finishEdit(false)
  }
  const canInspect=()=>{
   if(!last||box.hidden)return false;
   if(!urgent)return true;
   brief(lang('告警结束后可查看','Available after alert'));return false
  };
  order.onclick=()=>{
   if(!canInspect()||!window.SLContractCard||!drawer.hidden||!editor.hidden)return;
   job.panel.hidden=false;window.SLContractCard.update(job,last);
   job.panel.querySelector('header button').focus({preventScroll:true})
  };
  document.body.append(box);

  const compare=deck('button','fc-compare',aside);compare.type='button';
  const compareLabel=deck('small','',compare),compareValue=deck('b','',compare);
  const library=deck('button','fc-library',aside);library.type='button';
  const drawer=deck('section','fc-drawer',box);drawer.hidden=true;
  drawer.setAttribute('aria-label','武器详情 / Weapon details');
  const drawerHead=deck('header','',drawer),drawerTitle=deck('b','',drawerHead),dismiss=deck('button','',drawerHead);
  dismiss.type='button';
  const groupList=deck('div','fc-sets',drawer),cards=deck('div','fc-list',drawer),drawerNote=deck('p','',drawer);
  let hp=10000,profile=null,station='live',drawerToken='',focus=null,nextFigures=0;
  function closeDrawer(refocus=true){
   if(drawer.hidden)return;drawer.hidden=true;drawerToken='';area.inert=false;bandRow.inert=false;
   if(refocus)focus?.focus?.({preventScroll:true})
  }
  function pageProfile(){
   if(profile)return profile;
   const row=typeof DeckIndex!=='undefined'&&last.ship&&DeckIndex.identify(last.ship);
   profile=row?SLArms.open(DeckIndex.profile(row)):null;
   return profile
  }
  function timeLabel(time){
   return Number.isFinite(time)?(time<.1?'<0.1':time.toFixed(1))+' s':'—'
  }
  // Use an explicit, local example while the Idris seat reports placeholders.
  // This is never assigned to a weapon, a gun group or a saved loadout.
  let presetDismissed=false,onIdris=false;
  function updateExample(ws){
   if(!onIdris||presetDismissed||(fit&&!fit.preset))return;
   const fallback=SLArms.guns.behrlasercannons5;
   const eligible=fallback?.size===5&&ws.length<=2&&ws.every(w=>{
    const name=text(w.name);
    return !name||/^(?:unnamed weapon|unknown(?: weapon)?|未识别武器|未知武器|—)$/i.test(name)
   });
   if(eligible&&!fit)fit={id:'behrlasercannons5',count:2,preset:true};
   if(!eligible&&fit?.preset){
    fit=null;
    if(station==='template')station='live'
   }
  }
  // A temporary what-if template for exactly this seat. Real barrels,
  // readiness, actions and the player's saved hangar never use these values.
  const editor=deck('section','fc-editor',box);editor.hidden=true;
  editor.setAttribute('role','dialog');editor.setAttribute('aria-modal','true');
  const card=deck('div','fc-sheet',editor);
  const title=deck('h2','',card),explain=deck('p','',card);
  const m7a=deck('button','fc-m7a',card);m7a.type='button';
  const fields=deck('div','fc-pickers',card);
  const selector=()=>{
   const field=deck('label','',fields),label=deck('small','',field),select=deck('select','',field);
   return {label,select}
  };
  const bore=selector(),weapon=selector(),qty=selector();
  const sample=deck('strong','',card),actions=deck('div','fc-apply',card);
  const auto=deck('button','',actions),cancel=deck('button','',actions),apply=deck('button','',actions);
  for(const b of [auto,cancel,apply])b.type='button';
  function refreshSample(){
   const gun=SLArms.guns[weapon.select.value],n=Number(qty.select.value);
   const total=n*gun?.dps;
   apply.disabled=!gun||!Number.isInteger(n)||n<1||n>8;
   put(sample,gun?gun.name+'  × '+n+'   /   '+showNumber(total)+' DPS   ·   TTK '+timeLabel(total>0?hp/total:null)+' @ '+hp+' HP':'—')
  }
  function options(id){
   const items=Object.entries(SLArms.guns).filter(([,g])=>g.size===Number(bore.select.value));
   items.sort(([,a],[,b])=>a.name.localeCompare(b.name,'en',{numeric:true}));
   weapon.select.replaceChildren();
   if(!items.some(([key])=>key===id)){
    const none=new Option(lang('选择型号','Choose weapon'),'');none.disabled=true;none.selected=true;
    weapon.select.add(none)
   }
   for(const [key,g] of items){
    const name=!en()&&g.zh&&!g.name.startsWith(g.zh)?g.zh+' · '+g.name:g.name;
    weapon.select.add(new Option(name,key,false,key===id))
   }
   refreshSample()
  }
  bore.select.onchange=()=>options('');
  weapon.select.onchange=qty.select.onchange=refreshSample;
  m7a.onclick=()=>{
   const id='behrlasercannons5';
   if(!SLArms.guns[id])return;
   bore.select.value='5';qty.select.value='2';options(id);
  };
  function edit(){
   if(!canInspect()||!drawer.hidden||!job.panel.hidden)return;
   const reported=last.weapons?.available===false?null:find(last.weapons?.list?.[sel]?.name);
   const id=fit?.id||Object.keys(SLArms.guns).find(k=>SLArms.guns[k]===reported)||(!reported&&onIdris?'behrlasercannons5':'');
   put(title,lang('手动武器模板','Manual weapon template'));
   editor.setAttribute('aria-label',title.textContent);
   put(explain,lang('仅模拟本席同型炮的参数和击毁时间。不会改动游戏或预设，换席后恢复自动识别。','Local comparison for identical guns. No game or preset changes. Switching seats restores automatic lookup.'));
   m7a.hidden=!SLArms.guns.behrlasercannons5;
   const isP=typeof DeckIndex!=='undefined'&&DeckIndex.identify(last.ship)?.id==='idrisp';
   const bow=isP&&SLArms.data.ships.idrisp?.places?.find(p=>p.where==='front'&&p.code==='M1');
   const pair=bow&&bow.guns.length===2&&bow.guns.every(g=>g.stock==='behrlasercannons5'&&g.size===5);
   put(m7a,(pair?lang('伊德里斯-P · 前炮位','Idris-P · Forward'):lang('双联模板','Twin preset'))+'   /   2 × S5 M7A');
   put(bore.label,lang('尺寸','Size'));put(weapon.label,lang('武器型号','Weapon'));put(qty.label,lang('数量','Count'));
   put(auto,lang('恢复自动','Use live'));put(cancel,lang('返回','Back'));put(apply,lang('套用模板','Apply'));
   bore.select.replaceChildren();qty.select.replaceChildren();
   const sizes=[...new Set(Object.values(SLArms.guns).map(g=>g.size).filter(Number.isInteger))].sort((a,b)=>a-b);
   for(const s of sizes)bore.select.add(new Option('S'+s,String(s),false,s===SLArms.guns[id]?.size));
   for(let i=1;i<=8;i++)qty.select.add(new Option('× '+i,String(i),false,i===(fit?.count||(!reported&&onIdris?2:1))));
   options(id);editor.hidden=false;area.inert=true;bandRow.inert=true;
   bore.select.focus({preventScroll:true})
  }
  function finishEdit(back){
   if(editor.hidden)return;editor.hidden=true;area.inert=false;bandRow.inert=false;
   if(back)pick.focus({preventScroll:true})
  }
  function setFit(value){
   if(!last||editor.hidden||box.hidden)return;
   presetDismissed=true;fit=value;finishEdit(true);sig='';update(last,box.dataset.maker,true);aside.scrollTop=0
  }
  pick.onclick=edit;
  apply.onclick=()=>{if(!apply.disabled)setFit({id:weapon.select.value,count:Number(qty.select.value)})};
  cancel.onclick=()=>finishEdit(true);
  auto.onclick=()=>setFit(null);
  editor.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finishEdit(true)}};
  function updateCompare(){
   const ws=last?.weapons?.available===false?[]:last?.weapons?.list||[];
   const dps=fit&&SLArms.guns[fit.id]?.dps*fit.count;
   const a=fit?{peak:Number.isFinite(dps)&&dps>0?dps:null,time:dps>0?hp/dps:null,count:fit.count,known:Number.isFinite(dps)?fit.count:0}:damageSummary(ws,find,hp);
   put(compareLabel,(fit?.preset?lang('预设 · 模拟 ','Preset · test '):fit?lang('模板峰值 · 模拟 ','Template · test '):lang('本组峰值 · 模拟 ','Group peak · test '))+hp.toLocaleString('en-US')+' HP ↗︎');
   put(compareValue,a.peak===null?(a.count?lang('已核对 ','Matched ')+a.known+' / '+a.count:lang('编组未回传','No group')):showNumber(a.peak)+' DPS   ·   TTK '+timeLabel(a.time));
   put(library,lang('武器详情与炮位配置  ↗︎','Weapons & mounts  ↗︎'))
  }
  function drawDrawer(){
   if(drawer.hidden||!last)return;
   const ws=last.weapons?.available===false?[]:last.weapons?.list||[];
   const db=pageProfile(),sets=db?.ref?.places?.filter(s=>/^[MRP]/.test(s.code))||[];
   const tag=JSON.stringify([station,fit,ws,hp,en(),sel,SLArms.status?.stamp]);if(tag===drawerToken)return;drawerToken=tag;
   const pos=sets.find(x=>x.code===station);
   const manual=station==='template'&&fit,live=!pos&&!manual,showAll=live&&!ws.some(w=>w.preset===true);
   put(drawerTitle,lang('炮位资料','WEAPON DATA')+'  /  '+(manual?.preset?lang('预设演算','PRESET'):manual?lang('手动模拟','SIMULATED'):live?lang('本席回传','REPORTED'):lang('本地配装','LOCAL FIT')));
   put(dismiss,lang('返回 ×','Back ×'));
   const oldX=groupList.scrollLeft,oldY=cards.scrollTop,rackY=cards.querySelector('.fc-rack')?.scrollTop||0;
   groupList.replaceChildren();cards.replaceChildren();
   const change=(key,label)=>{
    const b=deck('button','',groupList,label);b.type='button';b.dataset.group=key;b.setAttribute('aria-pressed',String(key===station));b.onclick=()=>{
     station=key;drawDrawer();cards.scrollTop=0;
     cards.querySelector('.fc-rack').scrollTop=0;
     groupList.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
   };
   change('live',lang('本席','Current'));
   if(fit)change('template',fit.preset?lang('M7A 预设','M7A preset'):lang('手动模板','Manual fit'));
   for(const slot of sets)change(slot.code,slot.code+'  '+SLArms.station(slot,en(),true));
   const list=manual?Array.from({length:fit.count},(_,i)=>({g:SLArms.guns[fit.id],i})):live?ws.map((w,i)=>({g:find(w.name),w,i})):pos.guns.map((slot,i)=>({g:SLArms.guns[db.read(pos,i)],slot,i}));
   const rack=deck('div','fc-rack',cards);
   rack.dataset.count=String(Math.min(4,list.length));
   let total=0,matched=0,n=0;
   for(const {w,slot,g,i} of list){
    const used=!live||showAll||w.preset===true;
    const card=deck('article','',rack);card.dataset.used=String(used);
    deck('small','',card,String(i+1).padStart(2,'0')+'   /   '+(live?status(w):manual?.preset?lang('M7A 预设','M7A preset'):lang('配装参考','REFERENCE'))+(live&&w.preset===false?lang(' · 组外',' · OUT'):''));
    deck('b','',card,[g?.size?'S'+g.size:slot?.size?'S'+slot.size:'',!en()&&g?.zh||g?.name||text(w?.name)||lang('空挂点','Empty')].filter(Boolean).join('  '));
    if(g){
     const detail=SLArms.desc(g,en());
     deck('span','',card,!en()&&g.zh&&g.name!==g.zh?g.name+' · '+detail:detail);
     deck('strong','',card,showNumber(g.dps)+' DPS');
     deck('small','fc-rate',card,showNumber(g.rpm)+' RPM    /    '+showNumber(g.speed)+' m/s');
     const extra=SLArms.stats?.(g);
     if(extra&&SLArms.status?.build===SLArms.data.build){
      const figures=deck('div','fc-fields',card);
      deck('small','',figures,lang('持续 ','Sustained ')+showNumber(extra.sustained)+' DPS');
      deck('small','',figures,lang('功耗参考 ','Power draw ')+showNumber(extra.power))
     }
    }else deck('span','',card,lang('未匹配唯一型号 · 不计秒伤','Unmatched model · no DPS'));
    if(used){n++;if(Number.isFinite(g?.dps)&&g.dps>0){matched++;total+=g.dps}}
   }
   if(!list.length)deck('p','fc-absent',rack,lang('本席没有武器回传。可点上方炮位查看本地配装。','No seat weapons reported. Select a mount above for its local fit.'));
   const complete=!!n&&n===matched&&!showAll;
   const stat=deck('section','fc-total',cards);
   const metrics=deck('div','fc-vitals',stat);
   const peak=deck('div','',metrics);
   deck('small','',peak,lang('编组总秒伤','GROUP PEAK'));
   const dps=deck('strong','',peak,complete?showNumber(total):'—');
   deck('span','',dps,' DPS');
   const estimate=deck('div','',metrics);
   deck('small','',estimate,lang('预计击毁时间  ·  TTK','TIME TO KILL  ·  TTK'));
   deck('strong','',estimate,complete?timeLabel(hp/total):'—');
   const hint=showAll?lang('分组未回传 · 不合并计算','Group unknown · no estimate'):
     !n?lang('没有编组武器','No weapons in group'):
     !complete?lang('已匹配 ','Matched ')+matched+' / '+n+lang(' · 无法估算',' · incomplete'):
     lang('参与计算  ','Weapons  ')+n+lang(' 门  /  理论峰值','  /  Ideal peak');
   deck('small','fc-contribution',stat,hint);
   const under=deck('section','fc-sim',cards);
   const labels=deck('div','fc-sim-title',under);
   deck('small','',labels,lang('模拟目标耐久','SIMULATED TARGET'));
   deck('b','',labels,hp.toLocaleString('en-US')+' HP');
   const d=deck('div','fc-target',under);d.setAttribute('role','group');d.setAttribute('aria-label',labels.firstChild.textContent);
   for(const h of [5000,10000,25000,50000,100000]){
    const b=deck('button','',d);b.type='button';b.setAttribute('aria-pressed',String(h===hp));
    deck('b','',b,(h/1000)+'k HP');
    deck('span','',b,complete?timeLabel(h/total):'—');
    b.onclick=()=>{
     if(h===hp)return;
     const refocus=document.activeElement===b;
     hp=h;updateCompare();drawDrawer();
     if(refocus)cards.querySelector('.fc-target [aria-pressed=true]')?.focus({preventScroll:true})
    }
   }
   const row=typeof DeckIndex!=='undefined'&&last.ship&&DeckIndex.identify(last.ship);
   const hull=row&&SLArms.armor?.(row);
   if(SLArms.reference){
    const ref=deck('div','fc-ref',under);
    if(hull){
     const prefix=hull.base?lang('基础型装甲参考','Base armour'):lang('本舰装甲参考','Ship armour');
     deck('b','',ref,prefix+'   /   '+lang('实弹阈值 ','Ballistic threshold ')+showNumber(hull.physical)+
      '   ·   '+lang('能量阈值 ','Energy threshold ')+showNumber(hull.energy)+'   ·   '+showNumber(hull.hp)+' HP');
    }
    const label=deck('span','',ref,SLArms.reference(en()));
    label.dataset.state=SLArms.status.error?'error':SLArms.status.comparison
   }
   put(drawerNote,(manual?.preset?lang('预设示例 · 不代表实装','Example preset · not live'):manual?lang('手动模拟 · 不代表实装','Simulation · not live'):live?lang('本席编组','Seat group'):pos.code+' · '+(db.current()?.name||lang('出厂配置','Stock')))+'   /   '+lang('理论峰值按全部命中计算，不含护盾、装甲、散热和换弹。','Ideal damage only. Excludes shields, armour, heat and reloads.')+'   ·   '+SLArms.data.build);
   groupList.scrollLeft=oldX;cards.scrollTop=oldY;rack.scrollTop=rackY
  }
  function openDrawer(key){
   if(!canInspect()||!editor.hidden||!job.panel.hidden)return;
   bandRow.inert=true;focus=document.activeElement;station=key;drawer.hidden=false;area.inert=true;drawDrawer();
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)drawer.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:174,easing:'ease-out'});
   dismiss.focus({preventScroll:true})
  }
  library.onclick=()=>openDrawer(fit?'template':last.weapons?.available!==false&&last.weapons?.list?.length?'live':(pageProfile()?.ref?.places?.find(p=>/^[MR]/.test(p.code))?.code||'live'));
  compare.onclick=()=>openDrawer(fit?'template':'live');
  dismiss.onclick=()=>closeDrawer();
  drawer.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeDrawer()}};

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
  "ALT CONV."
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
    if(document.hidden||!last||box.hidden)return;
    const why=key==='fcmag'||key==='fcconv'?lang('此项只读 · 请在游戏内调整','Read only · adjust in game'):
     last.control?.locked?lang('请在电脑配对页允许操作','Allow controls on the host'):
     demo?lang('演示模式 · 不下发指令','Demo · no commands sent'):
     typeof last.weapons?.[field]!=='boolean'?lang('本席未回传该设置','No signal for this option'):lang('此席位暂时不可操作','Not available on this seat');
    if(pending){brief(lang('等待上一项回传','Waiting for previous request'));return}
    if(!canChange(last,key)||!press?.stamp){brief(why);return}
    if(press.key!==key||press.seat!==seatSig||press.before!==last.weapons?.[field]){brief(lang('席位或状态已变化 · 请重按','State changed · press again'));return}
    const q=pending={key,field,before:press.before,until:performance.now()+3900};
    receipt=0;showOptions();let answer;
    try{answer=await window.monitor.press(key,press.stamp)}catch{answer='FAILED'}
    if(pending!==q)return;
    if(answer!=='OK'){
     pending=null;
     const reason={RATE_LIMITED:['操作过快 · 请稍等','Rate limited · wait briefly'],STALE:['状态已变 · 请重按','State changed · press again'],DENIED:['请在主机允许控制','Enable control on host'],MAP_INACTIVE:['当前模式不支持此操作','Not available in this mode'],FILTERED:['游戏暂时不允许此操作','Declined by game']};
     brief(lang(...(reason[answer]||['未执行 · 请检查游戏遥测操作','Not applied · check actions'])))
    }else q.received=true;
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
   if(pending)put(link,pending.received?lang('已发送 · 等待回传','Sent · awaiting telemetry'):lang('正在发送…','Sending…'));
   for(const [key,field,zh,us] of toggles){
    const button=buttons.get(key),v=data?.[field],known=typeof v==='boolean',ok=known&&canChange(last,key),busy=pending?.key===key;
    const flag=known?(key==='fclag'?(v?lang('后导','LAG'):lang('前导','LEAD')):v?lang('开','ON'):lang('关','OFF')):'—';
    put(button.firstChild,lang(zh,us));put(button.lastChild,busy?'…':flag+(ok?' ↗︎':' ⓘ'));
    const state=known?(v?'on':'off'):'na';
    if(button.dataset.value!==state)button.dataset.value=state;
    const enabled=ok&&!pending;
    button.setAttribute('aria-disabled',String(!!pending));
    button.setAttribute('aria-label',lang(zh,us)+' · '+flag+(ok?'':lang(' · 查看只读说明',' · Why read only')));
    button.dataset.control=ok?'action':'read';
    button.title=ok?lang('点击切换','Press to switch'):lang('点击查看不可调原因','Press for details');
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
   const w=last.weapons?.available===false?null:last.weapons?.list?.[sel];const g=fit?SLArms.guns[fit.id]:w&&find(w.name);
   for(const btn of rail.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.barrel)===sel));
   put(specTitle,fit?.preset?lang('预设示例 · 单炮资料','PRESET · PER GUN'):fit?lang('手动模板 · 单炮资料','MANUAL FIT · PER GUN'):lang('单炮资料','WEAPON PROFILE')+'   /   '+(w?String(sel+1).padStart(2,'0'):'—'));
   put(name,fit?fit.count+' × '+(!en()&&g.zh||g.name):w?(!en()&&g?.zh||g?.name||label(w)):lang('等候武器遥测','Waiting for weapons'));
   name.title=fit?g.name:w?label(w):'';
   put(type,g?'S'+g.size+'    '+SLArms.desc(g,en()):w?lang('武器库无唯一匹配','No unique reference match'):'');
   metric(0,lang('峰值秒伤','PEAK DPS'),g?.dps);
   metric(1,lang('射速 RPM','RPM'),g?.rpm);
   metric(2,lang('弹速 m/s','m/s'),g?.speed);
   updateCompare();drawDrawer();
   put(powerStatus,fit?.preset?lang('预设 · 等待型号回传','Preset · awaiting weapon ID'):fit?lang('模拟参考 · 未改动实装','Simulation · no loadout change'):status(w)+(w?.preset===true?lang('   /   当前编组','   /   ACTIVE GROUP'):w?.preset===false?lang('   /   组外','   /   OUT OF GROUP'):''));
   powerStatus.dataset.state=fit?'wait':band(w);
   showOptions();
   put(caption,SLArms.reference?.(en(),true)||lang('单炮参数来自本地武器库','Reference data')+'   /   '+SLArms.data.build);
   if(SLArms.reference)caption.title=SLArms.reference(en())
  }
  rail.addEventListener('click',e=>{
   const btn=e.target.closest('[data-barrel]');if(!btn||!last)return;
   const i=Number(btn.dataset.barrel);if(i===sel||fit){openDrawer(fit&&btn.classList.contains('fc-assumed')?'template':'live');return}
   sel=i;detail();
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)aside.animate([{opacity:.69,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:166,easing:'ease-out'})
  });
  function update(m,k,quiet){
   // A confirmed rear gunner label is sufficient to display the page only.
   // The live fire-control predicate in can() and the host remain unchanged.
   if(!active(m)&&CrewStation.role(m)!=='gunner'){
    if(!box.hidden){
     document.removeEventListener('visibilitychange',refreshDrift);
     drift=false;refreshDrift();box.classList.remove('fc-etch');
     releaseViews();watch.reset()
    }
    fit=null;profile=null;pending=armed=null;receipt=0;
    if(!box.hidden){
     box.hidden=true;host.inert=false;rail.replaceChildren();sig=seatSig='';last=null
    }
    return false
   }
   const opened=box.hidden;last=m;
   if((opened||performance.now()>=nextFigures)&&SLArms.refresh){
    nextFigures=performance.now()+60000;
    void SLArms.refresh().then(changed=>{
     if(changed&&last&&!box.hidden&&find){sig='';drawerToken='';detail()}
    })
   }
   if(opened){
    host.inert=true;box.hidden=false;
    document.addEventListener('visibilitychange',refreshDrift);
    if(!quiet&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
     [top,bandRow,main,aside,foot].forEach((n,i)=>n.animate([{transform:'translateY(5px)',opacity:.76},{transform:'none',opacity:1}],{duration:178,delay:24*i,fill:'backwards',easing:'cubic-bezier(.16,.8,.26,1)'}))
   }
   if(box.dataset.maker!==k)box.dataset.maker=k;
   // Match the pilot's hull styling even when telemetry only supplies a class name.
   if(k==='gama'){
    const ship=m.ship||{};
    const family=[ship.id,ship.className,ship.class_name,ship.nameEn,ship.name,ship.nameZh].some(x=>/railen|锐伦|瑞伦|锐轮/i.test(x))?'railen':'syulen';
    if(box.dataset.gatac!==family)box.dataset.gatac=family;
   }else if(box.dataset.gatac)delete box.dataset.gatac;
   const {context:x,weapons}=m;
   renderShip(m.ship,m.flight?.heading,k,en());
   const group=weapons?.available===false?null:weapons;
   const ws=Array.isArray(group?.list)?group.list.slice(0,96):[];
   const seatId=[text(x.seatName),text(m.ship?.className||m.ship?.class_name||m.ship?.name||m.ship?.nameEn),text(m.ship?.id),x.role,m.flags?.hasVehicle!==false].join('|');
   const newSeat=seatSig!==seatId;
   if(newSeat){
    releaseViews();fit=null;profile=null;pending=armed=null;receipt=0;presetDismissed=false;
    const row=typeof DeckIndex!=='undefined'&&m.ship&&m.flags?.hasVehicle!==false&&DeckIndex.identify(m.ship);
    gatac=row?.code==='gama';
    onIdris=!!row&&/^idris(?:m|p|k|pwikelowarspecial)?$/.test(row.id)
   }
   updateExample(ws);
   urgent=!!(FlightStatus.threat(m)||typeof EmergencyWarning!=='undefined'&&EmergencyWarning.nextActive(m,false)||
    m.quantum?.state==='TRAVELING'&&Number.isFinite(m.quantum.etaSeconds)&&m.quantum.etaSeconds>=0&&m.quantum.etaSeconds<=3);
   if(urgent&&(ownedMap||!drawer.hidden||!editor.hidden||!job.panel.hidden))releaseViews();
   updateVessel(m);
   const covered=urgent||ownedMap?.open||!job.panel.hidden||!editor.hidden||!drawer.hidden;
   const etched=!!k&&k!=='gama'&&!gatac;
   box.classList.toggle('fc-etch',etched);
   if(drift!==(etched&&!quiet&&!covered)){drift=etched&&!quiet&&!covered;refreshDrift()}
   watch.update(m,k,quiet,newSeat,covered);
   showOptions();
   const tag=JSON.stringify([seatId,!!x.turret,group?.groupIndex,group?.preset,group?.staggeredFire,group?.countermeasures,ws,x.lamps?.wpn,x.lamps?.cool,en(),SLArms.status?.stamp]);
   if(sig===tag)return true;sig=tag;
   find??=lookup(SLArms.guns);
   const count=ws.filter(w=>w.preset===true&&w.powered!==false&&w.ready===true).length,activeCount=ws.filter(w=>w.preset===true).length;
   if(seatSig!==seatId||sel>=ws.length){sel=Math.max(0,ws.findIndex(w=>w.preset===true));rail.scrollTop=0;seatSig=seatId}
   put(source,(demo?lang('演示 · ','DEMO · '):'')+lang('炮位火控   /   FIRE CONTROL','FIRE CONTROL'));
   const rawSeat=CrewStation.gunLabel(m)||text(x.seatName,80),rawPreset=text(group?.preset,72);
   put(seat,seatTitle(rawSeat,en())||lang('未回传座位名','Seat not reported'));seat.title=rawSeat||seat.textContent;
   put(cfgTitle,lang('当前编组','ACTIVE GROUP'));
   put(preset,presetTitle(rawPreset,en())||(Number.isInteger(group?.groupIndex)?'#'+(group.groupIndex+1):'—'));preset.title=rawPreset||preset.textContent;
   put(total,activeCount?count+' / '+activeCount:'—');
   put(readyLabel,lang('组内就绪','GROUP READY'));
   defense.replaceChildren();
   for(const [kind,cn]of [['DECOY','热诱弹'],['NOISE','噪声场']]){
    const cells=(group?.countermeasures||[]).filter(d=>d.type===kind&&Number.isFinite(d.amount)&&d.amount>=0);
    if(!cells.length)continue;
    const badge=deck('span','',defense);deck('small','',badge,lang(cn,kind)+'  ');deck('b','',badge,String(cells.reduce((n,d)=>n+d.amount,0)))
   }
   defense.hidden=!defense.childElementCount;
   // Keep reported readiness attached to the real index. Only annotate
   // unknown weapons when the selected template exactly spans this list.
   const matched=ws.map(w=>find(w.name));
   const canLabel=fit&&fit.count===ws.length&&matched.some(g=>!g)&&matched.every(g=>!g||g===SLArms.guns[fit.id]);
   put(listHead,(canLabel&&fit.preset?lang('预设型号 · 状态回传','PRESET · LIVE STATUS'):canLabel?lang('手动型号 · 状态回传','MANUAL TYPE · LIVE STATUS'):lang('本席武器   /   WEAPONS','SEAT WEAPONS'))+'   ·   '+String(ws.length).padStart(2,'0'));
   if(!ws.length){rail.replaceChildren();deck('p','fc-empty',rail,fit?.preset?lang('M7A × 2 · 预设，等待实装回传','2 × M7A preset · awaiting live data'):lang('等待当前座位的武器列表','Waiting for the seat weapon list'))}
   else{
    rail.querySelector('.fc-empty')?.remove();while(rail.childElementCount>ws.length)rail.lastElementChild.remove();
    ws.forEach((w,i)=>{
     let row=rail.children[i];
     if(!row){
      row=deck('button','',rail);row.type='button';row.dataset.barrel=i;
      deck('small','',row,String(i+1).padStart(2,'0'));deck('b','',row);deck('span','',row);deck('em','',row)
     }
     const live=matched[i],gun=live||(canLabel?SLArms.guns[fit.id]:null);
     row.dataset.state=band(w);row.title=label(w);row.classList.toggle('fc-assumed',!!gun&&!live);
     put(row.children[1],(!en()&&gun?.zh||gun?.name||label(w))+(gun&&!live?(fit.preset?lang(' · 预设',' · PRESET'):lang(' · 手动',' · MANUAL')):''));put(row.children[2],gun?'S'+gun.size:'—');put(row.children[3],status(w));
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
 return {active,mount,lookup,damageSummary,seatTitle,presetTitle}
})();
if(typeof module!=='undefined')module.exports=FireControl;
