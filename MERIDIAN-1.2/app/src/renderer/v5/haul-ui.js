// Shared route sheet for Flight Log, phone and second display.
// Content is local and ephemeral. Never writes waypoints to the game.
'use strict'
const SLHaulUI=(()=>{
 const popular=['Orison','Seraphim Station','Grim HEX','Area18','Baijini Point','Lorville','Everus Harbor','New Babbage','Port Tressler','Ruin Station','Levski']
 function create({core,rows,parent,z,snapshot,inspect}){
  let catalog,view,previous,updateId,timer,query,entry='start',filter='',selected='plan'
  let start='',end='',round=false,mode='short',stops=[],auto=false,last='',here,live=null,base=null
  const imported=new Set(),groups=new Map()
  const name=p=>p?z(p.zh,p.name):'—'
  const system=p=>z(...core.systems[p.system])
  const role=k=>k==='pickup'?z('取货','Load'):k==='drop'?z('送达','Deliver'):z('途经','Via')
  const point=id=>catalog.byId.get(id)
  const createEl=(p,tag,cls='',text=null)=>{
   const n=document.createElement(tag)
   if(cls)n.className=cls
   if(text!==null)n.textContent=text
   if(p)p.append(n)
   return n
  }
  const box=(p,c,t)=>createEl(p,'div',c,t)
  const btn=(p,c,t,on,checked)=>{
   const el=createEl(p,'button',c,t);el.type='button';el.onclick=on
   if(checked!==undefined)el.setAttribute('aria-pressed',String(checked))
   return el
  }
  function announce(text){
   if(!view)return
   view.status.textContent=text
  }
  function label(node,v){node.title=v;node.setAttribute('aria-label',v);return node}
  function page(which){
   selected=which
   if(!view)return
   view.panel.dataset.tab=which
   for(const b of view.tabs.children)b.setAttribute('aria-pressed',String(b.dataset.tab===which))
   view.tabs.lastChild.textContent=z('路线','Route')+' · '+(stops.length+Number(!!end||round))
  }
  function apply({id,role='visit',group=''}){
   if(!point(id))return false
   if(stops.length>=core.maxStops){announce(z('最多可添加 32 个途经点','Up to 32 intermediate stops'));return false}
   if(!group&&role==='visit'&&stops.some(s=>s.id===id&&!s.group&&s.role==='visit')){
    announce(name(point(id))+z(' 已在途经点中',' is already on this route'));return false
   }
   stops.push({id,role,group});return true
  }
  function choose(id){
   if(entry==='start'){start=id;target('via')}
   else if(entry==='end'){end=id;round=false;target('via')}
   else if(!apply({id}))return
   query.value=''
   announce(name(point(id))+z(' 已加入航线',' added'))
   draw();search()
  }
  function target(key){
   entry=key
   if(!view)return
   for(const b of view.kinds.children)b.setAttribute('aria-pressed',String(b.dataset.key===key))
   query.placeholder={start:z('搜索出发地','Find departure'),end:z('搜索最终送达地','Find destination'),via:z('搜索站点或空港','Find a stop')}[key]
   query.setAttribute('aria-label',query.placeholder)
  }
  function search(){
   const {matches}=view
   matches.replaceChildren()
   const list=filter||query.value.trim()?catalog.find(query.value,filter||null,55):popular.map(k=>catalog.get(k==='Levski'?'nyx':k==='Ruin Station'?'pyro':'stanton',k)).filter(Boolean)
   for(const p of list){
    const b=btn(matches,'hr-match','',()=>choose(p.id))
    b.dataset.hrId=p.id
    const t=box(b,'hr-pair')
    createEl(t,'strong','',name(p))
    createEl(t,'small','',system(p)+(p.name!==name(p)?'  /  '+p.name:p.body&&p.body!==p.name?'  /  '+p.body:''))
    createEl(b,'span','hr-plus',start===p.id||end===p.id||stops.some(s=>s.id===p.id)?'✓':'+')
   }
   if(!list.length)box(matches,'hr-caption',z('没有匹配的参考坐标　换个名称或星系试试','No reference coordinates. Try a different name or system.'))
   matches.scrollTop=0
  }
  function importStops(manual){
   if(!base?.stops.length||!manual&&!base.reliable)return
   const signature=window.SLCargoPlan?.instance(live)||[live.id,live.title,live.giver,live.endsAt,live.objective].join('|')
   let count=0
   for(const row of base.stops){
    const key=signature+'|'+row.id+'|'+row.role
    if(imported.has(key))continue
    if(!groups.has(signature))groups.set(signature,groups.size+1)
    const group=groups.get(signature)
    if(apply({...row,group})){imported.add(key);count++}
   }
   if(count){announce(z('已添加 '+count+' 个合约点','Added '+count+' contract stops'));if(view){draw();search()}}
   else if(manual&&stops.length<core.maxStops)announce(z('这些任务点已添加','Already added'))
  }
  function renderSource(){
   if(!view)return
   const {location,link,tracked}=view
   location.disabled=!here
   location.textContent=here?z('从','Start at ')+name(here)+z('出发',''):z('暂无当前站点','Current stop unknown')
   tracked.textContent=base?.stops.length?base.stops.map(t=>role(t.role)+' '+name(point(t.id))).join('  →  '):live?z('当前目标未匹配到站点　可手动搜索','No matching location. Add it manually.'):z('在游戏里追踪送货合约　可逐份加入','Track a delivery contract in game to add its stops.')
   tracked.title=live?.objective||live?.title||''
   link.disabled=!base?.stops.length
  }
  function observe(data,contract){
   if(!catalog||!view&&!auto)return
   const site=catalog.location(data)
   const key=JSON.stringify([site?.id,data?.key,window.SLCargoPlan?.instance(contract),contract?.title,contract?.objective,contract?.endsAt])
   if(key===last)return
   last=key;here=site;live=contract||null;base=catalog.mission(live,data?.key)
   if(auto)importStops(false)
   renderSource()
  }
  function watch(){
   clearInterval(timer);timer=null
   if(!snapshot||!view&&!auto)return
   const tick=async()=>{
    if(updateId)return
    try{
     updateId=true
     const data=await snapshot()
     observe(data?.ok?data.location:null,data?.ok?data.contract:null)
    }catch{observe(null,null)}
    finally{updateId=false}
   }
   void tick()
   timer=setInterval(tick,1500)
  }
  function clear(){
   start=end='';round=false;stops=[];imported.clear();groups.clear()
   last='';auto=false;view.auto.checked=false;watch();target('start')
   query.value='';filter=''
   for(const b of view.filter.children)b.setAttribute('aria-pressed',String(!b.dataset.sys))
   page('plan');search();draw();announce(z('航线已清空','Route cleared'))
  }
  function remove(i){
   const row=stops[i]
   for(const [sig,g] of groups)if(g===row.group)imported.delete(sig+'|'+row.id+'|'+row.role)
   stops.splice(i,1)
   search();draw()
  }
  function draw(){
   if(!view)return
   const {meter,summary,route,returnBtn,nav,foot,advance}=view
   const dest=round?start:end
   const plan=core.solve(catalog,{start,end:dest,stops,mode})
   const order=plan.path||stops.map((_,i)=>i)
   const reached=!plan.error&&plan.legs.length>0
   const before=route.scrollTop
   page(selected)
   for(const b of nav.children){
    b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
    if(b.dataset.mode==='short')b.textContent=stops.length<=core.exactLimit?z('全程最短','Shortest'):z('优化全程','Optimize')
   }
   returnBtn.setAttribute('aria-pressed',String(round))
   const first=plan.legs?.[0]
   advance.disabled=!first
   advance.textContent=first?z('已到 ','Arrived at ')+name(first.to):z('标记到达','Mark arrived')
   advance.onclick=()=>{
    if(!first)return
    if(round){end=start;round=false}
    start=first.to.id
    if(first.at>=0)stops.splice(first.at,1)
    else end=''
    entry='via';target(entry);search();draw();route.scrollTop=0
    announce(z('已到达 ','At ')+name(first.to))
   }
   meter.textContent=reached?core.pretty(plan.m):'—'
   let delta=''
   if(plan.original&&plan.jumps===plan.original.jumps&&plan.original.m-plan.m>1)
    delta=z('少走 ','Save ')+core.pretty(plan.original.m-plan.m)
   else if(plan.original&&plan.jumps<plan.original.jumps)delta=z('少过 '+(plan.original.jumps-plan.jumps)+' 次星门',(plan.original.jumps-plan.jumps)+' fewer jumps')
   summary.replaceChildren()
   if(reached)createEl(summary,'span','',plan.legs.length+z(' 段',' legs')+(plan.jumps?'   /   '+plan.jumps+z(' 次过门',' jumps'):''))
   if(delta)createEl(summary,'b','',delta)
   if(!start)summary.textContent=z('先选起点','Choose a start')
   else if(!reached)summary.textContent=z('等待规划','Not ready')
   route.replaceChildren()
   function node(p,kind,i,leg,k){
    const fixed=kind!=='via',item=box(route,'hr-stop')
    const labelText=kind==='start'?z('起点','Start'):kind==='end'?z('终点','End'):role(stops[i].role)+(stops[i].group?' '+String(stops[i].group).padStart(2,'0'):'')
    const bullet=createEl(item,'span','hr-num',kind==='start'?'A':kind==='end'?'B':String(k))
    if(fixed)item.classList.add('hr-pin')
    if(kind==='via'&&stops[i].role!=='visit')item.dataset.role=stops[i].role
    const tx=box(item,'hr-pair')
    const title=box(tx,'hr-loc')
    createEl(title,'small','',labelText)
    const nm=p?name(p):kind==='start'?z('请选择出发站','Choose start'):z('最后一站结束','Finish at last stop')
    const choosePoint=()=>{target(kind);page('plan');query.focus()}
    if(p&&inspect){
     label(btn(title,'hr-jump',nm+' ↗︎',()=>{if(inspect(p)!==false)close();else announce(z('这个站点还没有星图详情','No atlas details here'))}),z('在星图查看 ','Show on map ')+nm)
    }else if(!p)btn(title,'hr-jump',nm,choosePoint)
    else createEl(title,'strong','',nm)
    if(p)createEl(tx,'small','',system(p)+(p.name!==name(p)?'  /  '+p.name:p.body&&p.body!==p.name?'  /  '+p.body:''))
    if(leg?.gates.length)createEl(tx,'small','hr-cross',name(leg.gates[0])+' → '+name(leg.gates[1]))
    if(leg)createEl(item,'b','hr-leg',core.pretty(leg.m))
    else box(item,'hr-leg')
    const actions=box(item,'hr-edit')
    if(fixed){
     if(p)btn(actions,'',z('改','Edit'),choosePoint)
     if(kind==='end'&&p)label(btn(actions,'','×',()=>{round=false;end='';draw();search()}),z('清除终点','Clear destination'))
    }else{
     if(mode==='original'){
      for(const v of [-1,1]){
       const change=()=>{[stops[i],stops[i+v]]=[stops[i+v],stops[i]];draw()}
       label(btn(actions,'',v===1?'↓':'↑',change),v===1?z('下移','Move down'):z('上移','Move up')).disabled=i+v<0||i+v>=stops.length
      }
     }
     label(btn(actions,'','×',()=>remove(i)),z('移除 ','Remove ')+nm)
    }
   }
   node(point(start),'start')
   order.forEach((i,k)=>node(point(stops[i].id),'via',i,plan.legs?.[k],k+1))
   if(dest||!stops.length)node(point(dest),'end',-1,dest?plan.legs?.[order.length]:null)
   if(!stops.length&&!end)box(route,'hr-caption',z('选好出发地，再点左边的站名添加送货点。终点可留空，也能选返回起点。','Choose your start, then add stops. Leave the destination open or return to your start.'))
   route.scrollTop=before
   const message=plan.error==='order'?z('同一任务要先取再送　请调整顺序','Pick up before delivery. Change order.'):plan.error==='gateway'?z('缺少可用星门数据　无法计算','No known jump pair'):mode==='short'&&stops.length>core.exactLimit?z('超过 13 个途经点　显示近似解','Approximate above 13 stops'):mode==='near'?z('每段先去最近的可达任务点','Nearest eligible stop at each step'):mode==='original'?z('用上下箭头调整途经点','Reorder via stops with the arrows'):z('同一任务先取后送　跨星系优先少过门','Load before delivery. Fewer jumps first.')
   foot.textContent=message
  }
  function close(){
   if(!view)return
   const el=view.panel
   view.vehicleWatch?.disconnect()
   view=null
   if(el.open)el.close()
   el.remove();watch()
   if(previous?.isConnected)previous.focus?.({preventScroll:true})
  }
  function open(data,contract,groundHost=null,vehicle=null){
   if(view)return
   const warning=vehicle&&document.querySelector('.emergency-warning')
   if(warning&&!warning.hidden)return
   catalog??=core.catalog(rows)
   previous=document.activeElement
   const panel=createEl(groundHost||parent,'dialog','hr-sheet')
   // Only a driver's explicit dismissal can animate. Telemetry loss and
   // emergency calls still close the modal immediately via close().
   const dismiss=()=>{
    if(!groundHost||!panel.animate||matchMedia('(prefers-reduced-motion:reduce)').matches){close();return}
    if(panel.inert)return
    const style=getComputedStyle(panel)
    panel.inert=true
    const out=panel.animate([{opacity:style.opacity,transform:style.transform},{opacity:0,transform:'translateY(.45em) scale(.991)'}],
     {duration:178,easing:'cubic-bezier(.32,0,.44,1)',fill:'forwards'})
    const finish=()=>{if(view?.panel===panel)close()}
    out.finished.then(finish,finish)
   }
   panel.setAttribute('aria-label',z('送货航线规划','Delivery route planner'))
   const bar=box(panel,'hr-bar')
   const icon=createEl(bar,'span','hr-symbol','◇')
   icon.setAttribute('aria-hidden','true')
   const title=createEl(bar,'strong','',z('航线规划','Route planner'))
   createEl(bar,'small','',z('送货   /   DELIVERY','DELIVERY'))
   const tabs=box(bar,'hr-tabs')
   for(const tag of ['plan','go']){
    const b=btn(tabs,'',tag==='plan'?z('选站','Stops'):z('路线','Route'),()=>page(tag))
    b.dataset.tab=tag
   }
   label(btn(bar,'hr-close','×',dismiss),z('关闭航线规划','Close route planner')).autofocus=true
   const body=box(panel,'hr-body'),west=box(body,'hr-west'),east=box(body,'hr-east')
   const kinds=box(west,'hr-toggle')
   for(const [key,text] of [['start',z('起点','Start')],['via',z('途经点','Via')],['end',z('终点','Finish')]]){
    const b=btn(kinds,'',text,()=>{target(key);query.focus();query.select()});b.dataset.key=key
   }
   query=createEl(west,'input','hr-find')
   query.type='search';query.maxLength=80;query.autocomplete='off';query.spellcheck=false
   query.oninput=search
   const sys=box(west,'hr-filter')
   for(const [key,t] of [['',[z('全部','All'),'All']],...Object.entries(core.systems)]){
    const b=btn(sys,'',z(...t),()=>{filter=key;search();for(const v of sys.children)v.setAttribute('aria-pressed',String(v.dataset.sys===key))},key===filter)
    b.dataset.sys=key
   }
   const matches=box(west,'hr-matches')
   query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)matches.firstChild?.click?.()}
   const location=btn(west,'hr-location','',()=>{if(here){target('start');choose(here.id)}})
   const request=box(west,'hr-source'),r=box(request,'hr-row')
   const tick=createEl(r,'label','')
   const toggle=createEl(tick,'input');toggle.type='checkbox';toggle.checked=auto
   toggle.onchange=()=>{auto=toggle.checked;if(auto)importStops(false);watch()}
   createEl(tick,'span','',z('跟踪时自动加点','Auto-add tracked stops'))
   const link=btn(r,'hr-add',z('加入','Add'),()=>importStops(true))
   const tracked=box(request,'hr-brief')
   const hero=box(east,'hr-hero'),metric=box(hero,'hr-metric')
   createEl(metric,'small','',z('预计航程','Estimated distance'))
   const meter=createEl(metric,'b','hr-val')
   const summary=box(hero,'hr-summary')
   const nav=box(east,'hr-toggle')
   for(const [key,t] of [['original',z('手动排序','Manual')],['near',z('由近到远','Nearest')],['short',z('全程最短','Shortest')]]){
    const b=btn(nav,'',t,()=>{mode=key;draw()});b.dataset.mode=key
   }
   const foot=box(east,'hr-caption')
   const route=box(east,'hr-list')
   const tools=box(east,'hr-tools')
   const returnBtn=btn(tools,'hr-loop',z('返回起点','Round trip'),()=>{round=!round;draw()})
   const advance=btn(tools,'hr-arrive','',null)
   btn(tools,'hr-clear',z('清空','Reset'),()=>{
    if(!stops.length&&!end){clear();return}
    const row=box(tools,'hr-confirm')
    btn(row,'',z('取消','Cancel'),()=>row.remove()).focus()
    btn(row,'hr-add',z('确认清空','Clear route'),()=>{row.remove();clear()})
   })
   const info=box(panel,'hr-info')
   if(window.SLCargoPlan?.available())btn(info,'sl-cargo-link',z('按合约配载','Manifest'),()=>{
    window.SLCargoPlan.open({onRoute:entries=>{
     if(!view)return false
     const fresh=entries.filter(row=>!imported.has(row.group+'|'+row.id+'|'+row.role))
     if(stops.length+fresh.length>core.maxStops||fresh.some(row=>!point(row.id)))return false
     for(const row of fresh){
      const signature=row.group
      if(!groups.has(signature))groups.set(signature,groups.size+1)
      if(apply({...row,group:groups.get(signature)}))imported.add(signature+'|'+row.id+'|'+row.role)
     }
     page('go');draw();search()
     announce(z('已加入 '+fresh.length+' 个批次站点','Added '+fresh.length+' batch stops'))
     return true
    }})
   })
   const status=createEl(info,'span','',z('仅本机规划','Local plan'))
   status.setAttribute('role','status')
   createEl(info,'small','',z('按参考坐标估算直线距离　未计绕行与星门通道','Reference straight lines only. Excludes detours and jump tunnels.'))
   view={panel,location,link,tracked,kinds,meter,summary,matches,route,nav,returnBtn,foot,advance,auto:toggle,status,tabs,filter:sys}
   target(start?entry:'start');page(selected)
   search();draw();last=''
   if(data)observe(data,contract)
   renderSource()
   panel.oncancel=e=>{e.preventDefault();dismiss()}
   panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();dismiss()}}
   panel.onclose=()=>{if(view?.panel===panel)close()}
   panel.addEventListener('pointerdown',e=>{if(e.target!==panel)return;const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dismiss()})
   panel.showModal();watch()
   if(vehicle){
    // A native modal sits above every z-index. Even when instrument updates
    // are throttled, release it before a ground warning gets its first paint.
    const car=vehicle.dataset.vehicle,host=vehicle.parentElement
    const guard=view.vehicleWatch=new MutationObserver(()=>{
     if(view?.panel!==panel)return
     if(warning&&!warning.hidden||!vehicle.isConnected||vehicle.hidden||
      vehicle.dataset.vehicle!==car||host.hidden||host.dataset.ground!=='true')close()
    })
    if(warning)guard.observe(warning,{attributeFilter:['hidden']})
    guard.observe(vehicle,{attributeFilter:['hidden','data-vehicle']})
    guard.observe(host,{attributeFilter:['hidden','data-ground']})
   }
  }
  let headStamp='',headPlan=null
  function next(){
   if(!catalog||!start)return null
   const stamp=JSON.stringify([start,end,round,stops,mode])
   if(stamp!==headStamp){
    headPlan=core.solve(catalog,{start,end:round?start:end,stops,mode})
    headStamp=stamp
   }
   const plan=headPlan
   if(!plan.legs?.length)return null
   const a=plan.legs[0]
   return {point:a.to,m:a.m,legs:plan.legs.length,role:a.at<0?z('终点','Finish'):role(stops[a.at].role)}
  }
  return {open,close,observe,next,get visible(){return !!view}}
 }
 return {create}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=SLHaulUI
