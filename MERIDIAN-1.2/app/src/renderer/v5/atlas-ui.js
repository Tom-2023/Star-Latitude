// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Navigation is a local briefing. Only named survey points go on the diagram.
// Route selection never sends game input and never represents a live XYZ fix.
const AtlasPanel=(()=>{
 const bilingual=(zh,en)=>window.StarDisplay?.en?en:zh&&zh!==en?zh+' / '+en:en||zh;
 const item=(tag,parent,cls='',text='')=>{
  const n=document.createElement(tag);if(cls)n.className=cls;
  if(text)n.textContent=text;if(parent)parent.append(n);return n
 };
 const button=(parent,cls,label,on,active)=>{
  const n=item('button',parent,cls,label);n.type='button';n.onclick=on;
  if(active!==undefined)n.setAttribute('aria-pressed',String(active));return n;
 };
 const code=v=>String(v||'').toLowerCase().replace(/[\s./_-]/g,'');
 const gateLabel=g=>bilingual(g.zh+'星门站',g.dest+' Gateway');
 const pname=p=>p?.gateway?gateLabel(p):bilingual(p?.name==='Seraphim Station'?'炽天使空间站':p?.zh,p?.name)||'—';
 const plotted=p=>p?.name==='Grim HEX'?{...p,body:'Yela'}:p;
 // Keep Delamar in the body directory. The historical survey only locates
 // Levski on its surface so the coarse host proxy is never a second station.
 const minor=ChartPoints.filter(p=>p.type==='Asteroid');
 const point=(system,name)=>plotted(AtlasData.points.find(x=>x.system===system&&x.name===name)||minor.find(x=>x.system===system&&x.name===name));
 const match=(p,q)=>[p.name,p.zh,p.name==='Grim HEX'?'六角湾 格里姆黑克斯':p.name==='Seraphim Station'?'赤天使空间站':p.name==='Delamar'?'德拉马':'',p.dest,p.body,...(p.port||[]),p.gateway?gateLabel(p):''].some(n=>n&&code(n).includes(q));
 const motion=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches;
 const ease='cubic-bezier(.17,.81,.24,1)';
 function mount({systems,draw,move,stationArt,chartpoint,unfold,stopPass,palettes,unsurveyed}){
  const el=item('section',document.body,'brand-surface map-detail atlas');el.hidden=true;
  el.setAttribute('role','dialog');el.setAttribute('aria-label','星系导航 / System map');
  const header=item('header',el),heading=item('b',header),crumb=item('small',header);
  const reset=button(header,'atlas-root','全星系 / System',()=>select(null));
  const zh=(a,b)=>window.StarDisplay?.en?b:a
  let planHost=null,planOrigin=null,planBlocked=true
  const haul=typeof SLHaulUI==='undefined'?null:SLHaulUI.create({
   core:SLHaulRoutes,rows:SLHaulPlaces,parent:el,z:zh,inspect:p=>{
    const target=point(p.system,p.name),site=target?null:db?.find(p.system,p.name)
    if(!target&&!site)return false
    if(el.hidden&&planHost){
     if(planHost.hidden||!s?.sys)return false
     open(planOrigin||planHost.querySelector('.sg-act button:last-child'))
    }
    if(s?.key!==p.system)chooseSystem(p.system)
    if(target)select(target);else localSite(site)
    return true
   }
  })
  let currentTask=null
  const plan=haul&&button(header,'atlas-action hr-launch',zh('航线规划','Plan'),()=>launchPlan())
  function launchPlan(origin=null){
   if(!haul||haul.visible||planBlocked)return
   // Direct shortcuts mount in their live surface. Keeping the atlas hidden
   // also keeps the current page, map camera and manual cargo mix intact.
   const vehicle=document.querySelector('.cockpit[data-ground=true]>.sg-ground[data-phase=live]:not([hidden])')
   planOrigin=el.hidden?origin:null
   planHost=el.hidden?(origin?.closest('.cockpit,.sl-atlas')||vehicle):null
   if(el.hidden&&(!planHost||planHost.hidden||planOrigin?.closest('[hidden],[inert]')))return
   haul.open(actual,currentTask,planHost,vehicle)
  }
  const back=button(header,'nav-back','返回 / Close',close);
  const body=item('div',el,'map-full'),left=item('div',body,'atlas-left'),large=item('div',left,'nav-large');
  const panel=item('div',left,'nav-inspect'),right=item('div',body,'atlas-right');
  const input=item('input',right,'atlas-search');
  input.type='search';input.maxLength=70;input.setAttribute('autocomplete','off');
  input.placeholder='搜地名、空港或星门 / Find a place';input.setAttribute('aria-label',input.placeholder);
  const choices=item('div',right,'nav-choices');
  const foot=item('footer',el),routeText=item('b',foot),note=item('span',foot);
  let plate=null,space=null,s=null,source=null,selection=null,local=false,signature='',mode='index',submode='',maker='',previous=null;
  let dismissed='',language=null,animated=null,underlay=null,closing=false,closeFrame=0;
  const children=[header,right,panel,foot];
  function homePose(r){
   const t=large.getBoundingClientRect(),k=Math.min(r.width/t.width,r.height/t.height);
   return 'translate('+(r.left+r.width/2-t.left-t.width/2)+'px,'+(r.top+r.height/2-t.top-t.height/2)+'px) scale('+Math.min(1,k)+')';
  }
  function settle(){
   cancelAnimationFrame(closeFrame);closeFrame=0;
   underlay?.cancel();underlay=null;
   for(const n of [el,large,...children])for(const a of n.getAnimations())a.cancel();
   plate?.close(true);plate=null;space?.close();space=null;el.hidden=true;closing=false;stopPass?.(large);selection=null;signature='';mode='index';submode='';
   browsing='';s=actual;input.value='';el.removeAttribute('inert');
   const node=previous;previous=null;
   if(node?.isConnected&&node.getBoundingClientRect().width&&!node.hasAttribute('data-pointer-open'))node.focus?.({preventScroll:true});
   else if(node===document.activeElement)node.blur();
   node?.removeAttribute('data-pointer-open');
  }
  function gates(){return GatewayPoints.filter(g=>g.system===s.key)}
  let actual=null,browsing='';
  const systemsBar=item('div',right,'nav-galaxies');
  right.insertBefore(systemsBar,input);
  systemsBar.setAttribute('role','group');
  const tabs=Object.entries(systems).filter(([key])=>['stanton','pyro','nyx'].includes(key)).map(([key,sys])=>{
   const tab=button(systemsBar,'nav-region','',()=>chooseSystem(key));tab.dataset.region=key;return tab
  });
  function refreshSystems(){
   for(const tab of tabs){
    const k=tab.dataset.region,x=systems[k];
    const showEnglish=!!window.StarDisplay?.en;
    if(tab.dataset.lang!==(showEnglish?'en':'zh')){
     tab.dataset.lang=showEnglish?'en':'zh';tab.textContent=showEnglish?x.en:x.zh;
     if(!showEnglish)item('small',tab,'sl-region-en',x.en)
    }
    tab.setAttribute('aria-pressed',String(k===s.key));
    tab.title=bilingual(x.zh,x.en);tab.dataset.here=String(k===actual?.key);
   }
  }
  const preview=k=>({sys:systems[k],key:k,body:null,place:'',map:{system:k}});
  function chooseSystem(k){
   if(!Object.hasOwn(systems,k)||!actual)return;
   browsing=k===actual.key?'':k;
   s=browsing?preview(k):actual;
   signature='';selection=null;submode='';mode='index';local=false;
   select(null);
  }
  let pinned=false,releasePin=null;
  function close(immediate=false){
   haul?.close()
   if(el.hidden)return;
   if(pinned&&immediate!==true){
    pinned=false;releasePin?.();
   }
   if(immediate===true||!motion()||!previous?.offsetWidth){settle();return}
   if(closing)return;
   closing=true;el.setAttribute('inert','');
   const pose=homePose(previous.getBoundingClientRect());
   const from=getComputedStyle(large).transform,alpha=getComputedStyle(el).opacity;
   for(const n of [el,large])for(const a of n.getAnimations())a.cancel();
   const duration=365,start=performance.now();
   if(underlay){
    const opacity=getComputedStyle(previous).opacity;
    underlay.cancel();
    underlay=previous.animate([{opacity},{opacity:1}],{delay:104,duration:244,easing:ease,fill:'backwards'});
   }
   const glide={duration,easing:'cubic-bezier(.36,.03,.22,1)',fill:'forwards'};
   animated=large.animate([{transform:from},{transform:pose}],glide);
   el.animate([{opacity:alpha},{opacity:.92,offset:.23},{opacity:0}],glide);
   for(const n of children)n.animate([{opacity:getComputedStyle(n).opacity},{opacity:0,transform:'translateY(5px)'}],{duration:165,easing:ease,fill:'forwards'});
   function finish(){if(!closing)return;if(performance.now()-start>=duration)settle();else closeFrame=requestAnimationFrame(finish)}
   closeFrame=requestAnimationFrame(finish);
  }
  document.addEventListener('keydown',e=>{
   if(el.hidden)return;
   if(haul?.visible)return;
   if(e.key==='Escape'){e.preventDefault();if(input.value){input.value='';renderList()}else close()}
  });
  function labelled(parent,text,fn,p,detail){
   const b=button(parent,'nav-row','',fn,p?selection?.name===p.name:false);
   item('span',b,'',text);if(detail)item('small',b,'',detail);
   return b;
  }
  function select(p,view='index'){
   dismissed='';input.value='';selection=p;local=view==='site';mode=view;submode='';
   if(['Planet','Moon','Asteroid'].includes(p?.type))mode='body';
   if(p&&mode!=='body'&&!p.gateway){
    if(p.port||p.shop||window.SLStationMarket?.has(s.key,p.name)||plateFor(p.name))mode='market';
    else if(p.type!=='Moon'&&AtlasData.locations[p.name])mode='ores';
   }
   choices.scrollTop=0;render(true)
  }
  function backToBody(p){
   const parent=point(s.key,p?.body);
   select(parent&&parent!==p?parent:null)
  }
  function animateMap(){
   if(!motion())return;
   large.firstElementChild?.animate([{transform:'scale(.985)',opacity:.82},{transform:'scale(1)',opacity:1}],{duration:305,easing:ease})
  }
  function labelInfo(head,description,svg=''){
   panel.replaceChildren();
   if(svg){const art=item('div',panel,'atlas-art');
    const relief=selection?.name||source?.name;
    const key=plateFor(relief)?.[0];const stamp=key&&typeof LandmarkRelief!=='undefined'&&LandmarkRelief.icon(key,maker==='drak');
    if(stamp){const c=item('canvas',art);c.width=280;c.height=154;c.getContext('2d').drawImage(stamp,0,0,280,154);c.setAttribute('aria-hidden','true')}
    else art.innerHTML='<svg viewBox="-68 -35 136 70" aria-hidden="true">'+svg+'</svg>'
   }
   const text=item('div',panel,'atlas-caption');
   item('strong',text,'',head);item('span',text,'',description);
  }
  function plateFor(name){
   return typeof PortScenes!=='undefined'&&PortScenes.site(name)
  }
  function portToggle(p){
   if(p&&plateFor(p.name)&&!plate)button(panel,'atlas-action',bilingual('查看地标','Landmark'),()=>showPlate(p.name))
  }
  function showPlate(name){
   if(!plateFor(name)||!space)return;
   plate?.close(true);
   dismissed='';
   const scene=PortScenes.mount(large,name,maker,()=>{
    if(scene!==plate)return;
    dismissed=name;scene.close();plate=null;inspect()
   });
   plate=scene;
   inspect()
  }
  function inspect(){
   const place=mode==='localSite'&&db?.rows[Number(submode)];
   if(place&&plateFor(place.name)){
    labelInfo(bilingual(place.zh,place.name),bodyLabel(place)+' · '+siteKind(place));
    portToggle(place);return
   }
   const p=selection;
   if(p?.gateway){
    const d=Math.hypot(...p.jump.map((v,i)=>v-p.gateway[i]))/1000;
    const text=p.connected?bilingual('星门站至星门','Station to jump point')+'  '+d.toFixed(1)+' km':bilingual('未确认通航','Passage unconfirmed');
    labelInfo(gateLabel(p),text,'<g transform="translate(-40,0) scale(.42)">'+stationArt('gateway')+'</g><path class="nav-dash" d="M-12 0H16" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/><circle cx="41" cy="0" r="20" stroke="var(--accent)" fill="none" stroke-dasharray="12 3" stroke-width="4"/><path d="M37 -7L45 0 37 7" stroke="var(--ink)" fill="none" stroke-width="2.5"/>');
    return
   }
   if(!p){
    const here=s.map.place||s.body?.name||s.sys.en;
    const n=source||s.body;
    labelInfo(n?pname(n):bilingual(s.map.zh||s.sys.zh,here),(browsing?bilingual('浏览星系','Browsing'):bilingual('所在区域','Current area')),n&&/station|harbor|harbour|port tressler|baijini|checkmate|orbituary|grim hex|levski/i.test(n.name)?stationArt(n.name):'');
    if(n)portToggle(n);
    return
   }
   const isOrbital=!['Planet','Moon','Asteroid','LandingZone'].includes(p.type);
   const desc=[];
   if(plateFor(p.name)&&p.body&&point(s.key,p.body))desc.push(pname(point(s.key,p.body)));
   if(p.port)desc.push(bilingual(...p.port));
   else if(unsurveyed?.(p.name))desc.push(bilingual('实机颜色待核对','Colour unconfirmed'));
   else if(p.type==='Planet')desc.push(bilingual('卫星与站点','Moons and sites'));
   else if(p.type==='Asteroid')desc.push(bilingual('小行星 · 位置示意','Asteroid · approximate position'));
   else if(p.type==='Moon')desc.push(bilingual('卫星','Moon'));
   else if(p.body&&!desc.length)desc.push(p.body);
   if(p.repair)desc.push(bilingual('维修','Repair'));
   if(p.dock)desc.push(bilingual('对接','Dock'));
   if(p.refuel)desc.push(bilingual('加油','Refuel'));
   labelInfo(pname(p),desc.join(' · ')||bilingual('站点','Site'),isOrbital?stationArt(p.name):'');
   portToggle(p);
   if(p.type!=='Planet'&&p.body&&['Moon','Planet','Asteroid'].includes(point(s.key,p.body)?.type))button(panel,'atlas-action',bilingual('上一级','Parent'),()=>backToBody(p));
  }
  function listings(p){
   if(window.SLStationMarket?.mount(choices,s.key,p.name,{item,button,bilingual}))return;
   const m=p.shop&&AtlasData.places[p.shop];
   if(!m){item('p',choices,'',bilingual('暂无此站报价','No listings available here'));return}
   const tabs=item('div',choices,'atlas-tabs');
   const modes=[['ships','舰船','Ships'],['buy','购入','Buy'],['sell','卖出','Sell']];
   if(!submode)submode=modes.find(([k])=>m[k]?.length)?.[0]||'ships';
   for(const [k,zh,en] of modes){
    const n=button(tabs,'',bilingual(zh,en),()=>{submode=k;choices.scrollTop=0;renderList()},k===submode);
    n.disabled=!m[k]?.length;
   }
   const rows=m[submode]||[];
   const ships=submode==='ships';
   const date=Math.max(...rows.map(r=>Number(r.at(-1))||0));
   item('small',choices,'atlas-fine','UEX · '+bilingual('站点参考价','Site quotes')+' · aUEC'+(date>0?' · '+new Date(date*1000).toISOString().slice(0,10):''));
   if(!rows.length)item('p',choices,'',bilingual('暂无报价','No quotes'));
   for(const r of rows){
    const b=item('div',choices,'atlas-quote');
    const label=ships?bilingual(r[1],r[0]):bilingual(AtlasData.language[r[0]],r[0]);
    item('b',b,'',label);item('strong',b,'',Number(r[ships?2:1]).toLocaleString('en-US'));
    item('small',b,'',ships?[r[3],r[4]].filter(Boolean).join(' · '):r[2])
   }
  }
  function minerals(p){
   const z=AtlasData.locations[p.name];let total=0;
   for(const [key,zh,en] of [['ship','舰采','Ship'],['roc','车采','ROC'],['hand','手采','Hand']]){
    const list=z?.[key]||[];if(!list.length)continue;
    item('small',choices,'atlas-fine',bilingual(zh,en));
    for(const mineral of list){total++;item('div',choices,'atlas-ore',bilingual(AtlasData.language[mineral],mineral))}
   }
   if(!total)item('p',choices,'',bilingual('暂无矿区资料','No mineral data'));
  }
  const db=typeof SiteGuide5==='undefined'?null:SiteGuide5;
  const bodyAt=n=>n&&db?.bodyName(n);
  const atBody=q=>point(s.key,q.body)||point(s.key,q.planet);
  const siteKind=x=>bilingual(db.types[x.type]||'',x.type);
  const bodyLabel=q=>bilingual(db.bodies[q.body]?.[2],q.body||systems[q.system]?.en||q.system);
  // Only exact catalogue entries can be selected. Server additions never
  // change the meaning of a bundled numeric ID.
  const initialSites=db?.rows.map(q=>[q.system,q.name])||[];
  function localSite(q){
   dismissed='';input.value='';local=false;selection=atBody(q)||null;mode='localSite';
   submode=String(q.id);choices.scrollTop=0;render(true)
  }
  function localRows(rows,limit=24){
   const expand=(start=0)=>{
    for(const q of rows.slice(start,start+limit)){
     const page=labelled(choices,bilingual(q.zh,q.name),()=>{
      if(q.system!==s.key)chooseSystem(q.system);
      localSite(q);
     },null,bodyLabel(q)+' · '+siteKind(q));
     page.dataset.site=String(q.id)
    }
    if(start+limit<rows.length){
     const more=button(choices,'nav-row atlas-more',bilingual('继续查看','More')+'  '+(start+limit)+' / '+rows.length,()=>{more.remove();expand(start+limit)});
    }
   };
   expand();
  }
  function bodySites(p){
   const name=bodyAt(p?.name);if(!name)return false;
   const list=db.search(s.key,name,'','surface',true);
   if(!list.length)return false;
   const open=mode==='sites';
   button(choices,'nav-row atlas-sites',bilingual('地表站点','Surface sites')+'  ·  '+list.length+(open?'  −':'  +'),()=>{
    mode=open?'body':'sites';choices.scrollTop=0;renderList()
   },open);
   if(open){localRows(list);return true}
   return false;
  }
  function siteDetails(){
   const q=db.rows[Number(submode)];
   if(!q||q.system!==s.key)return;
   const head=item('div',choices,'atlas-place-header');
   item('small',head,'',bodyLabel(q));item('strong',head,'',bilingual(q.zh,q.name));
   item('span',head,'',siteKind(q));
   if(q.area==='surface'&&Number.isFinite(q.lat)&&Number.isFinite(q.lon)){
    item('span',head,'',bilingual('纬度','Lat')+' '+q.lat.toFixed(3)+'°');
    item('span',head,'',bilingual('经度','Lon')+' '+q.lon.toFixed(3)+'°');
   }
   if(q.status==='external')item('small',head,'','StarMap.space · v4')
    item('small',head,'',bilingual('资料索引 · 非实时坐标','Local index · no live coordinates'));
   if(q.body)button(choices,'nav-row',bilingual('浏览同一天体','Browse this body'),()=>{
    const body=point(s.key,q.body);if(body){select(body);mode='sites';renderList()}
    else{selection=null;mode='index';submode='';input.value='';choices.replaceChildren();localRows(db.search(s.key,q.body,'','',true))}
   });
   button(choices,'nav-row',bilingual('返回星图','System map'),()=>select(null));
   window.SLStationMarket?.mount(choices,s.key,q.name,{item,button,bilingual});
  }
  function renderList(){
   const q=code(input.value),p=selection,all=[...AtlasData.points,...minor].filter(v=>v.system===s.key&&!/ Gateway$/.test(v.name)).map(plotted);
   choices.replaceChildren();
   const show=z=>labelled(choices,pname(z),()=>select(z),z,z.port?bilingual(...z.port):'');
   const group=(zh,en)=>item('small',choices,'atlas-fine',bilingual(zh,en));
   if(q){
    for(const [key,sys] of Object.entries(systems)){
     if(!match({name:sys.en,zh:sys.zh},q))continue;
     labelled(choices,bilingual(sys.zh,sys.en),()=>chooseSystem(key));
    }
    const hits=[...gates(),...all].filter(v=>match(v,q));for(const x of hits)show(x);
    if(db){
     const seen=new Set(hits.map(v=>db.norm(v.name)));
     const filtered=db.search(s.key,'',q,'',true).filter(v=>!seen.has(db.norm(v.name)));
     if(filtered.length){group('站点资料 · '+filtered.length,'Site index · '+filtered.length);localRows(filtered)}
     // The location can be in another system. Search the same names and
     // aliases as local results, but change systems only on selection.
     if(db.norm(q).length>=2)for(const [key,sys]of Object.entries(systems)){
      if(key===s.key)continue;
      const extra=db.search(key,'',q,'',true);
      if(extra.length){group(sys.zh+' · '+extra.length,sys.en+' · '+extra.length);localRows(extra,8)}
     }
    }
    if(!choices.firstChild)item('p',choices,'',bilingual('没有匹配的地点','No matching locations'));
    return;
   }
   if(mode==='localSite'&&db){siteDetails();return}
   if(mode==='sites'&&p&&bodySites(p))return;
   if(p?.gateway){
    const site=point(s.key,p.name);
    if(site?.shop||site&&window.SLStationMarket?.has(s.key,site.name)){
     button(choices,'nav-row',bilingual('空间站交易','Station market'),()=>{mode=mode==='gateMarket'?'index':'gateMarket';submode='';renderList()},mode==='gateMarket');
     if(mode==='gateMarket'){listings(site);return}
    }
   }else if(mode==='market'&&p){listings(p);return}
   else if(mode==='ores'&&p){button(choices,'nav-row',bilingual('返回地点','Sites'),()=>select(p));minerals(p);return}
   else if(mode==='body'&&p){
    const nearby=all.filter(z=>z.body===p.name&&z.name!==p.name);
    const moons=nearby.filter(z=>z.type==='Moon'),rest=nearby.filter(z=>z.type!=='Moon').sort((a,b)=>Number(!!b.port)-Number(!!a.port));
    if(AtlasData.locations[p.name])labelled(choices,bilingual('本星矿物','Minerals'),()=>{mode='ores';renderList()});
    bodySites(p);
    if(p.type==='Moon')labelled(choices,bilingual('返回行星','Parent planet'),()=>backToBody(p));
    if(moons.length){group('卫星','Moons');moons.forEach(show)}
    if(rest.length){group('空港与站点','Ports and sites');rest.forEach(show)}
    if(!choices.firstChild)item('p',choices,'',bilingual('暂无下级站点','No mapped sites'));
    return;
   }
   if(s.map.site)labelled(choices,bilingual('所在站点','Local view'),()=>select(null,'site'));
   group('星门与星门站','Jump points & stations');gates().forEach(show);
   group('行星','Planets');all.filter(z=>z.type==='Planet').forEach(show);
   const rocks=all.filter(z=>z.type==='Asteroid');
   if(rocks.length){group('小行星','Asteroids');rocks.forEach(show)}
   group('空间站与城市','Stations and cities');all.filter(z=>!['Planet','Moon','Asteroid'].includes(z.type)).forEach(show);
  }
  const identity=()=>[s.key,maker,s.place,s.map.site,s.map.body,s.map.gate,s.map.entryGate,s.map.origin,s.map.originName,s.map.destination,s.map.destName,!!window.StarDisplay?.en].join('/');
  function render(animate,telemetryOnly=false){
   const keep=telemetryOnly&&selection&&language===!!window.StarDisplay?.en&&['market','gateMarket','localSite'].includes(mode)&&!input.value;
   signature=identity();language=!!window.StarDisplay?.en;
   source=point(s.key,s.place)||point(s.key,s.map.site)||point(s.key,s.body?.name)||s.body;
   refreshSystems();el.dataset.maker=maker;heading.textContent=bilingual(s.sys.zh,s.sys.en.toUpperCase());
   if(plan)plan.textContent=zh('航线规划','Plan');
   crumb.textContent=browsing?bilingual('异地浏览','Browsing'):bilingual('星系导航','System map');
   const dest=selection,near=dest?.body&&s.sys.planets.find(a=>a.name===dest.body);
   const plot=dest&&{name:dest.name,source,target:dest};
   if(dest&&near&&source&&source.name!==dest.name&&Math.hypot(chartpoint(s,source)[0]-chartpoint(s,dest)[0],chartpoint(s,source)[1]-chartpoint(s,dest)[1])<=4){
    plot.target=null;
   }
   const plateName=mode==='localSite'?db?.rows[Number(submode)]?.name:dest?.name;
   if(plate&&(plate.name!==plateName||plate.maker!==maker)){plate.close();plate=null}
   stopPass?.(large);
   if(!(local&&s.map.site)&&typeof SystemSpace!=='undefined'){
    if(!space)space=SystemSpace.mount(large,{pick:p=>select(p),home:()=>select(null),point,palettes,unsurveyed});
    space?.update(s,selection,source,maker,AtlasData.points.filter(p=>p.system===s.key).map(plotted),gates());
   }else{space?.close();space=null}
   if(!space)large.innerHTML=draw(s,maker==='drak',true,local&&s.map.site,plot,true);
   move(large,s.map.progress);
   if(plateName&&plateName!==dismissed&&plateFor(plateName)&&!plate)showPlate(plateName);
   inspect();if(!keep)renderList();
   const from=source?pname(source):bilingual(s.map.zh||s.sys.zh,s.map.place||s.sys.en);
   routeText.textContent=dest&&dest.name!==source?.name?from+'  →  '+pname(dest):from;
   note.textContent=mode==='localSite'?bilingual('天体范围','Body only'):dest?bilingual('参考航向','Reference only'):space?bilingual('天体放大显示','Bodies enlarged'):bilingual('星系示意','System view');
   if(animate&&!space)animateMap();
  }
  input.addEventListener('input',()=>{choices.scrollTop=0;renderList()});
  input.addEventListener('keydown',e=>{if(!e.isComposing&&e.key==='Enter')choices.querySelector('button')?.click()});
  large.addEventListener('click',e=>{
   const id=e.target.closest('[data-point]')?.dataset.point;if(!id)return;
   const idx=Number(id.slice(1));
   const p=id[0]==='g'?gates()[idx]:point(s.key,s.sys.planets[idx]?.name);
   if(p)select(p)
  });
  function update(data,k,blocked,pinOrigin=null,onRelease=null,contract=null){
   currentTask=contract
   planBlocked=!!blocked||!data?.sys
   if(planBlocked||planHost?.hidden||planHost?.isConnected===false||planOrigin?.isConnected===false)haul?.close()
   if(!haul?.visible)planHost=planOrigin=null
   haul?.observe(data,contract)
   actual=data;
   if(el.hidden||blocked||browsing===data?.key)browsing='';
   if(browsing&&data?.sys)data=preview(browsing);
   if(!data?.sys||blocked){s=data;pinned=false;close(true);return}
   if(pinned&&!pinOrigin){pinned=false;close(true)}
   releasePin=onRelease;
   if(closing)return;
   if(s?.key!==data.key){selection=null;local=false;mode='index';submode='';input.value=''}
   s=data;maker=k;
   if(pinOrigin&&!pinOrigin.closest('[hidden]')&&pinOrigin.offsetWidth){
    pinned=true;
    if(el.hidden){pinOrigin.setAttribute('data-pointer-open','');open(pinOrigin)}
   }
   if(el.hidden)return;
   if(identity()!==signature)render(true,true);
   if(space)space.progress(s);else move(large,s.map.progress)
  }
  async function loadLocalSites(){
   if(!db?.update||!window.monitor?.siteCatalog)return
   try{
    const snapshot=await window.monitor.siteCatalog(db.stamp)
    if(!snapshot)return
    const old=mode==='localSite'?db.rows[Number(submode)]:null
    if(!db.update(snapshot)||el.hidden||!s?.sys)return
    if(old){
     const now=db.find(old.system,old.name)
     if(now)submode=String(now.id)
     else{mode='index';submode=''}
    }
    if(mode==='sites'||old||input.value.trim()||mode==='body')renderList()
   }catch{/* The bundled index always works offline. */}
  }
  function open(origin){
   if(!s?.sys||!el.hidden)return;
   const r=origin?.getBoundingClientRect();previous=origin;el.hidden=false;local=false;
   selection=null;submode='';mode='index';input.value='';signature='';
   dismissed='';render(false);
   void loadLocalSites();
   if(r?.width&&motion()){
    const pose=homePose(r);
    underlay=origin.animate([{opacity:1},{opacity:0}],{duration:122,easing:'ease-out',fill:'forwards'});
    const smooth='cubic-bezier(.23,.7,.19,1)';
    el.animate([{opacity:0},{opacity:1}],{duration:404,easing:'cubic-bezier(.25,.12,.24,1)'});
    animated=large.animate([{transform:pose},{transform:'none'}],{duration:576,easing:smooth});
    children.forEach((child,i)=>child.animate([{opacity:0,transform:'translateY('+(i===0?-7:7)+'px)'},{opacity:1,transform:'none'}],{delay:96+i*52,duration:322,fill:'backwards',easing:ease}));
    if(!space&&maker!=='drak')unfold?.(large,s,80,1380,maker);
   }
  }
  // A hardware shortcut may switch a clean map. Never discard a route
  // draft or search, even when focus moved to a different control.
  function maySwitch(){
   return !closing&&!haul?.visible&&!input.value&&!el.querySelector('input:not(.atlas-search):focus,textarea:focus')
  }
  function voice(id,value,origin,fromDeck=false){
   if(closing)return 'blocked';
   if(id==='map.open'&&!el.hidden)return 'unchanged';
   if(!el.hidden&&(!maySwitch()||pinned&&!(fromDeck&&(id==='view.back'||id==='map.close'))))return 'blocked';
   if(id==='map.close'||id==='view.back'){
    if(el.hidden)return 'unchanged';
    if(id==='view.back'&&(selection||mode!=='index'))select(null);
    else close();
    return 'opened'
   }
   if(!actual?.sys)return 'unavailable';
   let site,p,system;
   if(id==='map.place'){
    const key=typeof value==='string'||Number.isSafeInteger(value)?String(value):'';
    if(/^(?:0|[1-9][0-9]{0,3})$/.test(key)){
     const item=initialSites[Number(key)];
     if(!item)return 'unavailable';
     site=db.find(...item);system=item[0];
     if(site?.name!==item[1])return 'unavailable';
     p=point(system,site.name)
    }else{
     const match=/^(stanton|nyx|pyro)\|([^|\r\n]{1,160})$/.exec(key);
     if(!match)return 'unavailable';
     system=match[1];
     if(match[2]==='@system'){
      if(!Object.hasOwn(systems,system))return 'unavailable';
      if(!el.hidden&&s?.key===system&&!selection&&mode==='index')return 'unchanged';
      if(el.hidden)open(origin);
      if(el.hidden)return 'unavailable';
      chooseSystem(system);
      return 'opened'
     }
     p=point(system,match[2]);
     if(!p){site=db?.find(system,match[2]);if(site?.name!==match[2])return 'unavailable'}
    }
    if(!Object.hasOwn(systems,system))return 'unavailable';
    if(!el.hidden&&s?.key===system&&(p?selection?.name===p.name&&mode!=='localSite':mode==='localSite'&&String(site.id)===submode))return 'unchanged'
   }else if(id!=='map.open')return 'unavailable';
   if(el.hidden)open(origin);
   if(el.hidden)return 'unavailable';
   if(id==='map.place'){
    if(s.key!==system)chooseSystem(system);
    if(p)select(p);else localSite(site)
   }
   return 'opened'
  }
  return {open,close,update,voice,maySwitch,launchPlan,nextStop:()=>haul?.next()||null,get visible(){return !el.hidden}};
 }
 return {mount};
})();
