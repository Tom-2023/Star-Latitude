// Local cargo manifest. Keep navigation, accessibility, and the tally separate
// from game buttons. Only explicit confirmations are sent to the host journal.
'use strict'
window.SLCargoPlan=(()=>{
 const C=SLCargo,F=C.F
 const available=()=>typeof window.monitor?.cargoPlan==='function'&&!window.mobileMode?.demo
 const palette=['#57dbd4','#ffc579','#a9bbff','#ff92b2','#b6df82','#ce9cff']
 const color=n=>palette[(n-1)%palette.length]
 const pad=v=>String(v).padStart(2,'0')
 let ui=null,cue=null,stamp='',suppressed='',manual=false,lastSample=0,staleTimer=0,latest=''
 let language=''
 const z=(cn,en)=>language==='both'&&cn!==en?cn+' / '+en:language==='en'?en:cn
 const label=(cn,en)=>language==='en'?en:cn
 const fmt=n=>Number(n||0).toLocaleString('en-US')
 const sku=n=>fmt(n)+' SCU'
 const countLabel=n=>fmt(n)+z(' 箱',' crates')
 const point=key=>{
  const q=C.catalog().byId.get(key)
  return q?z(q.zh||q.name,q.name):key?.startsWith('#')?key.slice(1):z('待选站','Choose stop')
 }
 const shipName=(id,kit='',manualThree=false)=>{
  const row=DeckIndex.byId.get(id)
  const name=row?z(row.zh||row.name,row.name):id||z('只记清单','Manifest only')
  return name+(kit==='cargo'?' · '+z('货运','Cargo')+(manualThree?' ×3':''):kit==='medical'?' · '+z('医疗','Med'):'')
 }
 const zoneName=(g,en=language==='en')=>SLFreightPanel.zoneName(g[0],en)
 const areaName=(g,i)=>g?pad(i+1)+' '+(language==='both'?z(zoneName(g,false),zoneName(g,true)):zoneName(g)):z('所有区域','All bays')
 function node(parent,tag,cls='',value=null){
  const el=document.createElement(tag);el.setAttribute('translate','no');if(cls)el.className='cp-'+cls
  if(value!=null)el.textContent=value
  parent?.append(el);return el
 }
 const div=(parent,cls,value)=>node(parent,'div',cls,value)
 const note=(parent,value,cls='note')=>node(parent,'p',cls,value)
 function button(p,word,fn,cls='button',id=''){
  const el=node(p,'button',cls,word);el.type='button';el.onclick=e=>{e.stopPropagation();fn(e)}
  if(id)el.dataset.cargo=id
  return el
 }
 function title(p,cn,en){return node(p,'h3','heading',z(cn,en))}
 function input(p,word,val='',max=50,number=false){
  const unit=node(p,'label','field')
  node(unit,'span','',word)
  const el=node(unit,'input');el.value=val
  if(number){el.type='number';el.min=0;el.max=max;el.inputMode='numeric'}
  else el.maxLength=max
  return el
 }
 function select(p,word,options,value,fn){
  const unit=node(p,'label','field')
  node(unit,'span','',word)
  const el=node(unit,'select')
  for(const [v,name]of options){
   const o=node(el,'option','',name);o.value=v;o.selected=String(value)===String(v)
  }
  if(fn)el.onchange=()=>fn(el.value)
  return el
 }
 function toggle(p,word,value){
  const unit=node(p,'label','toggle'),el=node(unit,'input')
  el.type='checkbox';el.checked=!!value;node(unit,'span','',word);return el
 }
 function anchor(b){try{b?.focus?.({preventScroll:true})}catch{}}
 const trip=()=>ui?.data?.trip
 const bayList=()=>C.profile(trip())?.rows||[]
 const stop=id=>point(C.by(trip().stops,id)?.key)
 const number=l=>pad(trip().orders.findIndex(o=>o.id===l.order)+1)
 const orderNo=l=>'#'+number(l)+'·'+(trip().lines.filter(k=>k.order===l.order).findIndex(k=>k.id===l.id)+1)
 const tint=l=>color(+number(l))
 const batchName=l=>l.own?z('自有货','Own cargo'):C.by(trip().orders,l.order)?.title
 const amounts=l=>F.sizes.filter(s=>l.qty[s]).map(s=>l.qty[s]+' × '+s).join(' + ')+(C.count(l)?' SCU':'')
 function feedback(key){
  const msg={
   station:['请确认站点或手动填写名称。','Choose a known stop or enter a name.'],
   title:['请填写合约名称。','Enter a contract name.'],
   line:['找不到这批货，请更新清单。','Batch changed. Refresh the manifest.'],
   order:['每批必须先取后送。重返同站请另加站次。','Collect before delivery. Add a new visit for a return stop.'],
   profile:['请先确认船型和模块。','Confirm the ship and module.'],
   choose:['请先选择航次。','Select a trip first.'],
   empty:['没有可处理的箱子。','No crates selected.'],
   count:['已确认的箱号不能改。新增货物请另建一批。','Confirmed crate IDs cannot change. Add a new batch.'],
   tooMany:['一趟最多 32 站，请拆分航次。','Up to 32 visits per trip. Split this route.'],
   batchLimit:['每趟最多 96 批、4,096 箱。请分趟。','Up to 96 batches and 4,096 crates. Split the trip.'],
   unsupported:['此操作会造成悬空、重叠或越界。请先移开上方的货。','Unsupported, overlapping or out of bounds. Move the top crates first.'],
   locked:['请先解锁要卸下的箱子。','Unlock the selected crates first.'],
   occupied:['还有已装货物。清点后再调整区域或航次。','Tally occupied positions before changing this bay or trip.'],
   zone:['货格不匹配，请重新选择。','Select a matching bay.'],
   noRoom:['现有格位不够，未导入草稿。','Not enough space. The draft was not imported.'],
   duplicate:['本航次已经导入过草稿。','This trip already includes an imported draft.'],
   conflict:['另一端刚有改动，已刷新。核对后再确认。','Changed on another display. Check the refreshed tally before confirming.'],
   changed:['航次或角色已变更，已刷新清单。','Trip or player changed. Review the refreshed manifest.'],
   offline:['请连接游戏并保持仪表在线。','Connect to the game and keep this display online.'],
   storage:['本机未能保存，操作已撤回。请检查磁盘空间。','Save failed. Change rolled back. Check disk space.'],
   damaged:['本机记录无法读取，已保留原文件。','The local file could not be read. The original has been kept.'],
   limit:['记录已满。请整理无载货的旧航次。','History full. Review past trips with no cargo on board.'],
   size:['内容较长，请缩短名称后重试。','Shorten the names and try again.'],
   fast:['操作较快，请稍后重试。','Please wait a moment, then retry.'],
   readonly:['只读设备，请在电脑端允许触控。','View only. Enable touch control on the PC to edit.'],
   invalid:['请核对输入的数量、尺寸和区域。','Check the quantities, dimensions and bay.']
  }
  return z(...(msg[key]||msg.invalid))
 }
 const routeWord=code=>z(...({
  ok:['直线通路可用','Straight path clear'],unknown:['格内可排，通路待核对','Fits grid. Check access'],
  above:['先移上层','Move the crate above'],narrow:['门洞净空不足','Door too small'],offset:['需侧移对正门洞','Shift sideways to align'],obstructed:['出口前有货','Blocked path']
 })[code||'unknown'])
 function flash(msg,bad=false){
  if(!ui)return
  const output=ui.child?ui.alert:ui.status
  output.textContent=msg;output.dataset.bad=String(bad);output.hidden=!msg
 }
 function child(word,fn){
  if(!ui)return
  if(ui.child)closeChild()
  const panel=ui.panel
  ui.focus=document.activeElement;ui.content.inert=true
  const bg=ui.child=div(panel,'overlay'),box=div(bg,'editor')
  box.setAttribute('role','dialog');box.setAttribute('aria-label',word)
  const head=div(box,'edithead');node(head,'h3','heading',word)
  const go=button(head,z('取消','Cancel'),closeChild,'quiet','cancel')
  ui.alert=note(box,'','message');ui.alert.setAttribute('role','alert');ui.alert.hidden=true
  fn(div(box,'form'));anchor(go)
 }
 function closeChild(){
  if(!ui?.child||ui.pending)return
  ui.child.remove();ui.child=null;ui.content.inert=false;anchor(ui.focus)
 }
 function confirm(word,desc,fn,danger=false){
  child(word,p=>{
   note(p,desc,'explain')
   note(p,z('仅改本机记录，不会操作游戏。','Local records only. No action is sent to the game.'))
   button(div(p,'row'),word,fn,danger?'danger':'primary','confirm')
  })
 }
 async function send(input,then){
  if(!ui||ui.pending)return
  const view=ui,write=input.type!=='read'
  if(write&&!view.data.edit)return flash(feedback('readonly'),true)
  const msg=write?{...input,v:view.data.v,scope:view.data.scope,op:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}:input
  view.pending=true;view.panel.setAttribute('aria-busy','true')
  let data
  try{data=await window.monitor.cargoPlan(msg)}catch{}
  if(ui!==view)return
  view.pending=false;view.panel.removeAttribute('aria-busy')
  if(!data?.scope){
   if(!view.data){
    view.main.replaceChildren();note(view.main,feedback(data?.error||'offline'),'explain')
    button(view.main,z('重新连接','Reconnect'),()=>send({type:'read'}),'primary','refresh')
   }
   flash(feedback(data?.error||'offline'),true);return
  }
  closeChild()
  const changed=view.data?.scope!==data.scope||view.data?.chosen!==data.chosen
  view.data=data
  if(changed){
   view.station=null;view.zone=0;view.layer=0;view.box='';view.line=0;view.showTrips=false
   const m=trip()
   if(m&&view.options.stop&&m.stops.some(s=>s.key===view.options.stop))view.station=m.stops.find(s=>s.key===view.options.stop).id
  }
  if(!data.error)then?.(data)
  if(!ui)return
  if(write&&data.focus)view.line=data.focus
  view.projection=null
  redraw()
  flash(data.error?feedback(data.error):write?z('已保存在主机','Saved on PC'):'',!!data.error)
 }
 function startTrip(){
  const sorted=[...DeckIndex.rows].filter(row=>F.profile(row.id)||F.profile(row.base)).sort((a,b)=>a.name.localeCompare(b.name))
  const picked=ui.options.ship??ui.data.detected?.ship??''
  child(z('新航次','New trip'),p=>{
   note(p,z('同型号可能是另一艘船。新建不会覆盖原航次。','A matching model may be a different ship. Your previous trip will stay intact.'))
   const choices=sorted.map(row=>[row.id,shipName(row.id)])
   if(picked&&!choices.some(([id])=>id===picked))choices.unshift([picked,shipName(picked)])
   const model=select(p,z('舰船','Ship'),[['',shipName('')],...choices],picked)
   const kits=div(p,'row')
   const kit=select(kits,z('银河模块','Galaxy module'),[['',z('标准','Standard')],['cargo',z('货运','Cargo')],['medical',z('医疗','Medical')]],ui.options.kit??ui.data.detected?.kit??'')
   const three=toggle(kits,z('手动三层货梯','Manual third lift tier'),ui.options.manualThree)
   const facts=note(p,'','explain')
   const tune=()=>{
    kits.hidden=model.value!=='galaxy'
    three.parentNode.hidden=kit.value!=='cargo'
    const row=DeckIndex.byId.get(model.value),id=F.profile(model.value)?model.value:row?.base
    const cfg=F.profile(id,kit.value,{manualThree:three.checked})
    facts.textContent=cfg?sku(cfg.capacity)+' · '+cfg.rows.length+z(' 个独立货格',' separate grids'):z('仅维护清单，暂无可靠货格。','Manifest only. Grid dimensions unavailable.')
   }
   model.onchange=kit.onchange=three.onchange=tune;tune()
   button(div(p,'row'),z('开始本航次','Start trip'),()=>send({type:'new',ship:model.value,kit:kit.value,manualThree:three.checked}),'primary','start')
  })
 }
 function showTrips(p){
  const selectBox=div(p,'journeys')
  const header=div(selectBox,'row')
  title(header,'选择货运航次','Choose a trip')
  if(ui.data.edit)button(header,z('新航次','New trip'),startTrip,'primary','new')
  if(trip())button(header,z('返回当前航次','Back to trip'),()=>{ui.showTrips=false;redraw()},'quiet')
  note(selectBox,z('无法确认是否为同一艘船。请确认后续用，或为另一艘船新建航次。','Check the ship before resuming. A matching model alone cannot identify your hull.'))
  for(const item of ui.data.trips){
   const row=div(selectBox,'journey')
   const identity=div(row,'identity')
   node(identity,'b','',shipName(item.ship,item.kit,item.manualThree))
   note(identity,new Date(item.at).toLocaleString(language==='en'?'en-GB':'zh-CN')+' · '+item.count+z(' 单',' jobs')+' · '+sku(item.onboard))
   if(ui.data.edit){
    button(row,z('确认续用','Resume'),()=>send({type:'resume',id:item.id}),'primary','resume')
    if(!item.onboard)button(row,z('移除','Remove'),()=>confirm(z('移除空载航次','Remove empty trip'),shipName(item.ship,item.kit)+' · '+item.count+z(' 单，无法撤销。',' jobs. Cannot undo.'),()=>send({type:'removeTrip',id:item.id,confirm:true}),true),'quiet','remove-trip')
   }
  }
  if(!ui.data.trips.length)note(selectBox,ui.data.edit?z('游戏只提供当前追踪目标。依次切换合约，在待确认清单收单。','The game exposes one objective at a time. Track each contract to collect it in the inbox.'):z('等待主机选定航次。','Waiting for the PC to select a trip.'),'explain')
 }
 function stationInput(parent,word,id,defaultKey=''){
  const box=div(parent,'stationfield')
  const current=C.by(trip().stops,id)
  const query=input(box,word,'',48);query.placeholder=z('搜索站名','Find a stop')
  const choice=node(box,'select');choice.setAttribute('aria-label',word)
  const again=toggle(box,z('新增站次','New visit'),false)
  function populate(){
   const search=query.value.trim(),db=C.catalog()
   choice.replaceChildren()
   function option(v,k){const op=node(choice,'option','',k);op.value=v}
   option('',z('稍后再选','Decide later'))
   for(const [i,s]of trip().stops.entries()){
    if(search&&!C.H.norm(point(s.key)).includes(C.H.norm(search)))continue
    option('v'+s.id,pad(i+1)+' · '+point(s.key))
   }
   const first=search?null:current?.key||defaultKey
   const popular=['stanton|orison','stanton|seraphimstation','stanton|area18','stanton|lorville','stanton|newbabbage','pyro|checkmate','nyx|levski']
   const keys=search?db.find(search,null,30).map(s=>s.id):[first,...popular]
   for(const key of new Set(keys)){
    const item=db.byId.get(key)
    if(item)option(key,point(key)+' · '+z(...C.H.systems[item.system]))
   }
   if(search){
    option('#'+search,z('手填','Custom')+' · '+search)
    choice.selectedIndex=1
   }else choice.value=current?'v'+current.id:defaultKey||''
  }
  query.oninput=populate;populate()
  return {get value(){
    const v=choice.value
    if(!v.startsWith('v'))return v
    const id=Number(v.slice(1))
    return again.checked?C.by(trip().stops,id)?.key:id
   },get again(){return again.checked}}
 }
 function editLine({line,order,candidate}={}){
  const m=trip(),src=C.by(m.orders,line?.order||order)
  const hint=candidate&&C.suggest(candidate)
  child(line?z('编辑批次','Edit batch'):order?z('增加一批','Add batch'):z('收一份合约','Add a contract'),p=>{
   if(candidate){
    const original=div(p,'source')
    node(original,'b','',candidate.title)
    note(original,candidate.objective||z('目标详情尚未回传','Waiting for the objective'))
    if(hint.boxes!=null)note(original,z('目标共 '+hint.boxes+' 箱，进度 '+hint.done+'，余 '+hint.left+' 箱。已装量请自行确认。',hint.boxes+' crates in objective, '+hint.done+' counted, '+hint.left+' left. Check on-board amounts separately.'))
    if(!C.F.total(hint.qty)&&!hint.scu)note(original,z('未见明确箱规，请补充。','Crate sizes are missing. Enter them below.'))
    if(m.lines.length){
     const action=select(p,z('目标归属','Assign objective'),[['',z('新增一单','New contract')],...m.lines.filter(l=>!l.abandoned&&!l.own).map(l=>[l.id,z('更新','Update')+' '+orderNo(l)+' '+batchName(l)])],line?.id||'')
     action.onchange=()=>editLine({candidate,line:C.by(m.lines,+action.value)})
    }
   }
   const head=div(p,'two')
   const name=input(head,z('合约名','Contract'),src?.title||candidate?.title||'',85)
   const issuer=input(head,z('委托方','Issuer'),src?.giver||candidate?.giver||'',50)
   name.disabled=issuer.disabled=!!order
   const details=div(p,'two')
   const item=input(details,z('货物或批次','Cargo or batch'),line?.item||'')
   const zone=select(details,z('优先货格','Bay assignment'),[['',z('自动分区','Auto')],...bayList().map((g,i)=>[i,areaName(g,i)])],line?.zone??'')
   const pair=div(p,'two')
   const pick=stationInput(pair,z('取货站','Pick up'),line?.pick,hint?.pick)
   const drop=stationInput(pair,z('卸货站','Deliver to'),line?.drop,hint?.drop)
   const auto=div(p,'source'),opts=div(auto,'two')
   const volume=input(opts,z('本批总体积（SCU）','Batch volume (SCU)'),line?.scu||hint?.scu||'',99999,true)
   volume.dataset.cargo='scu'
   const limit=select(opts,z('最大箱规','Largest crate'),[[0,z('按可用货格估算','Estimate for available bays')],...F.sizes.map(s=>[s,s+' SCU'])],hint?.max||0)
   limit.dataset.cargo='limit'
   const pickEstimate=div(auto,'row')
   const accept=button(pickEstimate,z('按体积估箱','Estimate crates'),()=>estimate(true),'button','estimate')
   const clear=button(pickEstimate,z('仅记录体积','Volume only'),()=>{
    for(const [,el] of quantities)el.value=''
    estimated=false;manual=true;preview()
   },'quiet','volume-only')
   clear.disabled=!!(line?.loaded.length||line?.done.length)
   const hintRow=note(auto,'')
   if(hint?.unitAlias)note(auto,z('发现 ICU 写法，暂按 SCU 估算，请核对原文。','Interpreting ICU as SCU. Check the objective before saving.'),'warning')
   if(hint?.whole!=null&&hint.scu)note(auto,z('目标共 '+hint.whole+' SCU，本次只计算剩余的 '+hint.scu+' SCU。','Of '+hint.whole+' SCU, this estimate covers the remaining '+hint.scu+' SCU.'))
   const sub=div(p,'row')
   title(sub,'各规格箱数','Crates by size')
   const total=node(sub,'b','scu','')
   const slots=div(p,'sizes')
   const quantities=F.sizes.slice().reverse().map(s=>[s,input(slots,s+' SCU',line?.qty?.[s]??(line?'':hint?.qty[s])??'',4096,true)])
   for(const [s,input] of quantities)input.dataset.scu=String(s)
   const delta=note(p,'','warning')
   let estimated=!!line?.estimated,manual=!!(line&&C.count(line)||hint&&F.total(hint.qty)),suggestion
   function read(){return Object.fromEntries(quantities.filter(([,el])=>el.value!=='').map(([s,el])=>[s,Number(el.value)]))}
   function preview(){
    const qty=read(),scu=F.total(qty),amount=+volume.value
    const diff=scu-amount
    total.textContent=(estimated?z('估算 · ','Estimated · '):'')+(scu?countLabel(C.count({qty}))+' · ':'')+sku(scu||amount)
    delta.hidden=!scu||!amount||!diff
    if(!delta.hidden)delta.textContent=z('与填写体积相差 '+sku(Math.abs(diff))+'，保存时以箱数为准。','Differs from entered volume by '+sku(Math.abs(diff))+'. Crate counts take priority when saved.')
    hintRow.textContent=!amount?z('输入体积可估箱，也可直接填下方箱数。','Enter a volume for an estimate, or enter crate counts below.'):
     !suggestion?z('现有条件下无法估箱。请核对箱规、货格或已清点的箱子。','Check the crate limit, bays and recorded crates. No estimate matches.'):
     z('参考组合','Suggested mix')+' · '+amounts(suggestion)+' · '+z('按实物修改后，保存即重排。','Check actual crates. Saving updates the layout.')
    accept.disabled=!suggestion
   }
   function estimate(use){
    const amount=+volume.value
    suggestion=C.estimate(amount,{max:+limit.value||32,trip:m,zone:zone.value===''?null:+zone.value,line,boxes:!line&&amount===hint?.scu&&!F.total(hint.qty)&&!hint.done?hint.left:null})
    if(use||!manual&&(estimated||!C.count({qty:read()}))){
     estimated=!!suggestion;manual=false
     for(const [s,el] of quantities)el.value=suggestion?.qty[s]||''
    }
    preview()
   }
   for(const [,el]of quantities)el.oninput=()=>{manual=true;estimated=false;preview()}
   volume.oninput=limit.onchange=zone.onchange=()=>estimate(false)
   if(line)manual=true
   estimate(false)
   if(line?.loaded.length)note(p,z('已装箱位保持固定。修改货格只影响未装的箱子。','Loaded crates stay fixed. Changes apply to outstanding crates only.'))
   note(p,z('估算按单箱上限优先用大箱，尾数补小箱。保存后按各站和分区试排，不会改动游戏里的箱子。','Estimates start with the largest allowed size and use smaller crates for the rest. Saving replans each stop and bay without moving cargo in game.'))
   const foot=div(p,'row')
   button(foot,line?z('保存修改','Save changes'):order?z('加入本单','Add batch'):z('新增一单','Add contract'),()=>{
    if(!name.value.trim()){name.focus();return flash(feedback('title'),true)}
    for(const el of [...quantities.map(q=>q[1]),volume])if(!el.disabled&&!el.checkValidity())return el.reportValidity()
    const common={type:line?'change':'add',line:line?.id,order,candidate:candidate?.id,title:name.value,giver:issuer.value,item:item.value,qty:read(),estimated,scu:Number(volume.value),
     zone:zone.value===''?null:Number(zone.value),pick:pick.value,drop:drop.value,newPick:pick.again,newDrop:drop.again}
    send(common,d=>{ui.page='manifest';ui.station=C.by(d.trip.lines,d.focus)?.pick||null;ui.zone=common.zone||0;ui.line=d.focus})
   },'primary','save-line')
  })
 }
 function inbox(p){
  const rows=ui.data.inbox||[]
  const header=div(p,'row')
  title(header,'待确认','From tracked contracts')
  if(ui.data.edit)button(header,z('手动收单','Add manually'),()=>editLine(),'primary','add')
  note(p,z('在游戏里依次追踪物流合约。每次只能读取一份，目标相同也可以另收一单。','Track hauling contracts one at a time. Identical objectives can belong to separate jobs.'))
  if(ui.data.full)note(p,z('待确认已满，请移除处理过的目标。','Inbox full. Dismiss previously handled objectives.'),'warning')
  const search=input(p,z('搜索合约、委托方或站名','Find a contract, issuer or stop'),'')
  const list=div(p,'cards')
  search.oninput=()=>{
   list.replaceChildren()
   const norm=s=>C.H.norm(s).replaceAll('红枫','红风').replaceAll('redwindlinehaul','红风物流')
   const shown=rows.filter(c=>norm([c.giver,c.title,c.objective].join(' ')).includes(norm(search.value)))
   if(!shown.length)note(list,z('暂无匹配的运输目标，可以手动填写。','No matching objective. Add a job manually.'),'explain')
   for(const c of shown){
    const card=div(list,'card')
    const claimed=trip().lines.filter(l=>l.source===c.id)
    const head=div(card,'row')
    node(head,'strong','',c.title||z('运输目标','Hauling objective'))
    node(head,'span','tag',c.id===ui.data.current?z('正在追踪','Tracked'):z('目标原文','Objective'))
    note(card,[c.giver,c.objective].filter(Boolean).join(' · ')||'—','body')
    if(claimed.length)note(card,z('已关联','Assigned')+' '+claimed.map(orderNo).join(' / '))
    if(ui.data.edit){
     const controls=div(card,'row')
     button(controls,claimed.length?z('另收一单或更新','Duplicate or update'):z('核对并收单','Review and add'),()=>editLine({candidate:c}),'primary','review')
     button(controls,z('移出待确认','Dismiss'),()=>confirm(z('移出待确认','Dismiss objective'),z('已建单和箱位不会改变。','Recorded jobs and positions will stay intact.'),()=>send({type:'dismiss',candidate:c.id})),'quiet')
    }
   }
  }
  search.oninput()
 }
 function tripControls(parent){
  const t=trip(),u=ui.data
  const wrap=div(parent,'settings')
  const head=div(wrap,'row')
  title(head,'航次与自动打开','Trip and arrival')
  button(head,z('切换航次','Switch trips'),()=>{ui.showTrips=true;redraw()},'button','trips')
  if(u.edit)button(head,z('新航次','New trip'),startTrip,'primary','new')
  if(!u.transient)note(wrap,z('主机按角色、船型、模块和航次分开保存。再次上船时请确认是否续用。','The PC keeps trips separate by character, hull and module. Resume only after checking the ship.'))
  const settings=div(wrap,'card')
  title(settings,'到站约一分钟后','After about one minute')
  const enabled=toggle(settings,z('自动打开货运','Open manifest automatically'),u.settings.enabled)
  const land=toggle(settings,z('确认着陆后','After landing'),u.settings.land)
  const request=toggle(settings,z('装卸区申请成功发出后','After sending a loading area request'),u.settings.request)
  const tune=()=>{enabled.disabled=!u.edit;land.disabled=request.disabled=!enabled.checked||!u.edit}
  enabled.onchange=tune;tune()
  note(settings,z('两种情况取较早一次。申请发出不代表获批。危险告警、手动切页或输入时，仅显示提醒。','The earlier event wins. Sent does not mean approved. Alerts, manual navigation or editing keep it to a reminder.'))
  if(u.edit){
   const foot=div(settings,'row')
   button(foot,z('保存到站设置','Save arrival settings'),()=>send({type:'settings',enabled:enabled.checked,land:land.checked,request:request.checked}),'primary','settings')
   if(C.active(t))button(foot,z('已申请，开始计时','Request sent · start timer'),()=>confirm(z('开始计时','Start timer'),z('仅开始本地倒计时，不会发出申请。','This starts a local timer. No request will be sent.'),()=>send({type:'timer'},()=>close(true))),'button','timer')
  }
 }
 function importDraft(p){
  const d=ui.options.draft,t=trip(),selection=ui.data.trips.find(row=>row.id===ui.data.chosen)
  if(!d?.scu||!selection||!ui.data.edit)return
  const ok=selection.ship===ui.options.ship&&t.kit===(ui.options.kit||'')&&!!t.manualThree===!!ui.options.manualThree
  const row=div(p,'draft')
  node(row,'span','',z('试排草稿','Draft')+' · '+(d.zone==null?z('全船','All bays'):areaName(bayList()[d.zone],d.zone))+' · '+sku(d.scu))
  if(!ok||t.draft)return note(row,ok?feedback('duplicate'):z('请先选择对应船型、模块和货梯层数。','Choose the matching hull, module and lift configuration.'))
  button(row,z('作为已占用货物导入','Import as occupied'),()=>confirm(z('确认已占用','Confirm occupied'),sku(d.scu)+' · '+z('只复制本次可排入的货物并锁定占位。本航次仅可导入一次。','Copy the fitting crates as locked cargo. One draft per trip.'),()=>send({type:'import',qty:d.qty,zone:d.zone})),'button','import')
 }
 function lineCard(p,l){
  const card=div(p,'batch'),current=l.id===ui.line
  card.style.setProperty('--job',tint(l))
  card.dataset.selected=String(current)
  const n=C.count(l),own=l.own,done=l.done.length,loaded=l.loaded.length
  const heading=div(card,'row')
  const badge=node(heading,'b','badge',orderNo(l))
  badge.style.setProperty('--dash',number(l)%2===0?'7px':'4px')
  node(heading,'strong','',l.item||batchName(l))
  node(heading,'span','tag',l.abandoned&&!own?z('已放弃','Abandoned'):own?z('自有货','Own cargo'):n===done&&n?z('已卸清','Delivered'):!n?z('待补箱规','Sizes needed'):l.source?z('已核对','Reviewed'):z('手填','Manual'))
  const route=div(card,'leg')
  node(route,'span','',l.pick?stop(l.pick):own?z('已占位','Occupied'):z('待定','TBD'))
  node(route,'span','arrow','→')
  node(route,'span','',l.drop?stop(l.drop):z('待定','TBD'))
  note(card,[l.estimated?z('估算','Estimated'):'',amounts(l),sku(C.total(l)),l.zone==null?'':areaName(bayList()[l.zone],l.zone)].filter(Boolean).join(' · '),'body')
  if(n){
   const bar=div(card,'bar')
   const progress=div(bar,'finished');progress.style.width=done/n*100+'%'
   const aboard=div(bar,'aboard');aboard.style.width=loaded/n*100+'%'
   const tally=div(card,'counts')
   for(const [name,value]of [[z('计划','Planned'),n],[z('已装','On board'),loaded],[z('已卸','Offloaded'),done]])node(tally,'span','',name+' '+value)
  }
  const row=div(card,'row')
  if(n&&(!l.abandoned||loaded))button(row,z('查看格位','Bay layout'),()=>{
   ui.line=l.id;ui.station=loaded?l.drop:l.pick;ui.page='bays';ui.phase=loaded?'live':l.pick?'after':'all';ui.box='';ui.zone=l.loaded[0]?.g??l.zone??ui.projection.all.added.find(b=>b.line===l.id)?.g??0;redraw(true)
  },'button','bays')
  if(ui.data.edit){
   if(!l.abandoned&&!own)button(row,n?z('编辑','Edit'):z('补箱规','Set sizes'),()=>editLine({line:l}),n?'quiet':'primary','edit')
   if(C.remaining(l)&&!l.abandoned)button(row,z('清点装货','Check loading'),()=>tally(l,'load'),'primary','load')
   if(loaded&&l.drop&&!l.abandoned&&!own)button(row,z('清点卸货','Check unloading'),()=>tally(l,'unload'),'primary','unload')
   if(!l.abandoned&&!own)button(row,z('放弃本批','Abandon batch'),()=>abandon(l,false),'quiet','abandon')
   if(loaded&&(l.abandoned||own)){
    if(!own)button(row,z('留作自有货','Keep as own'),()=>send({type:'keep',line:l.id}),'button','keep')
    button(row,z('已处理，移除','Tally removed'),()=>tally(l,'dispose'),'quiet','dispose')
   }
  }
  if(l.abandoned&&loaded&&!own)note(card,z('仍占用格位，可稍后处理。请先在游戏里核对。','Still on board. Check in game before releasing. You can return later.'),'warning')
 }
 function abandon(l,all){
  const lines=all?trip().lines.filter(row=>row.order===l.order):[l]
  const sum=lines.reduce((v,b)=>v+C.sqm(b.loaded),0)
  confirm(all?z('确认已在游戏里放弃整单','Confirm job abandoned in game'):z('确认已放弃本批','Confirm batch abandoned'),
   sku(sum)+z(' 仍占用格位。只取消未装计划，剩货请先在游戏里处理。',' remains on board. Only uncollected plans are cancelled. Handle any remaining cargo in game first.'),
   ()=>send(all?{type:'abandon',order:l.order}:{type:'abandon',line:l.id}),true)
 }
 function ledger(p){
  const controls=div(p,'row')
  title(controls,'本航次','This trip')
  if(ui.data.edit)button(controls,z('手动收单','Add contract'),()=>editLine(),'primary','add')
  importDraft(p)
  const wrap=div(p,'cards')
  for(const o of trip().orders){
   const lines=trip().lines.filter(l=>l.order===o.id)
   const block=div(wrap,'order')
   const head=div(block,'row')
   node(head,'b','',lines[0].own&&o.title==='Own cargo'?z('自有货','Own cargo'):o.title)
   if(o.giver)node(head,'small','',o.giver)
   for(const l of lines)lineCard(block,l)
   if(ui.data.edit&&!lines[0].own){
    const controls=div(block,'row')
    button(controls,z('本单另加一批','Add batch'),()=>editLine({order:o.id}),'quiet','batch')
    if(lines.length>1&&lines.some(l=>!l.abandoned))button(controls,z('放弃本单','Abandon job'),()=>abandon(lines[0],true),'quiet','abandon-order')
   }
  }
  if(!trip().orders.length){
   note(wrap,z('还没有收单。切换游戏追踪目标后，请在「待确认」逐份核对。','No contracts yet. Track each job in the game and review it in the inbox.'),'explain')
   button(wrap,z('查看待确认','Open inbox'),()=>{ui.page='inbox';redraw(true)},'button','to-inbox')
  }
 }
 function tally(line,type){
  const loading=type==='load',own=type==='dispose'
  const header=loading?z('确认已装','Confirm loading'):own?z('移除已处理货物','Release handled crates'):z('确认已卸','Confirm unloading')
  child(header,p=>{
   const reference=orderNo(line)+' · '+(line.item||batchName(line))
   node(p,'b','',reference)
   if(!own)note(p,(loading?z('取货','Pick up'):z('卸货','Drop off'))+' · '+stop(loading?line.pick:line.drop),'body')
   note(p,z('只勾选在游戏里实际处理的箱子。装卸清单不会自动改变游戏内货物。','Count only crates already handled in game. The manifest cannot change game inventory.'))
   const view=C.view(trip(),line,type)
   if(!view.rows.length){
    note(p,loading?z('没有可用箱位。请先卸下占位货物，或调整区域和箱规。','No available slots. Offload first, or revise bay and sizes.'):z('本批没有已装箱。','Nothing on board for this batch.'),'warning')
    return
   }
   const bays=[...new Set(view.rows.map(r=>r.box.g))],fields=div(p,'two')
   const area=select(fields,z('区域','Bay'),[['',z('全部','All')],...bays.map(i=>[i,areaName(bayList()[i],i)])],'')
   const qty=input(fields,z('按顺序清点箱数','Crates in sequence'),1,view.rows.length,true)
   qty.min=1
   const crate=select(p,z('或指定单箱','Or choose one crate'),[],'')
   const why=note(p,'','note'),description=note(p,'','explain')
   const lock=loading?toggle(p,z('同时锁定本次箱位','Lock these positions'),false):null
   const foot=div(p,'row')
   const sendBtn=button(foot,header,()=>{
    const msg={type,line:line.id,zone:area.value===''?null:Number(area.value),box:crate.value||null,number:+qty.value,lock:!!lock?.checked}
    send(msg)
   },'primary','confirm-tally')
   const firstBlocked=div(p,'row')
   let rows=[]
   function preview(){
    const selected=crate.value?rows.filter(row=>row.box.id===crate.value):rows.slice(0,+qty.value)
    qty.disabled=!!crate.value
    const blocked=selected.find(row=>row.box.lock)
    sendBtn.disabled=!!blocked||!selected.length||!qty.disabled&&!qty.checkValidity()
    const amount=C.sqm(selected.map(row=>row.box))
    const others=C.sqm(C.loaded(trip()).filter(b=>b.order!==line.order))
    description.textContent=countLabel(selected.length)+' · '+sku(amount)+' · '+z('其他合约仍占用 ','Other jobs retain ')+sku(others)
    const issues=selected.find(r=>r.code!=='ok'&&r.code!=='unknown')
    why.textContent=blocked?feedback('locked'):issues?routeWord(issues.code)+(issues.by?' · '+issues.by:''):selected.some(row=>row.code==='unknown')?routeWord('unknown'):''
    firstBlocked.replaceChildren()
    if(blocked)button(firstBlocked,z('解锁','Unlock')+' '+blocked.box.id,()=>send({type:'lock',box:blocked.box.id,lock:false}),'quiet','unlock')
   }
   function options(){
    rows=area.value===''?view.rows:C.view(trip(),line,type,+area.value).rows
    qty.max=rows.length;qty.value=rows.length
    crate.replaceChildren()
    for(const [key,label] of [['',z('按数量','Use quantity')],...rows.map(({box:b})=>[b.id,(b.lock?'◆ ':'')+b.id+' · '+sku(b.s)+' · '+areaName(bayList()[b.g],b.g)])]){
     node(crate,'option','',label).value=key
    }
    preview()
   }
   area.onchange=options;crate.onchange=qty.oninput=preview;options()
  })
 }
 function zoneSettings(i){
  const g=bayList()[i],r=trip().zones[i]||{}
  child(areaName(g,i),p=>{
   note(p,g.slice(1,4).join(' × ')+' · '+sku(F.cap(g))+' · '+z('长、宽、高均以格为单位。','Length, width and height in grid cells.'))
   const off=toggle(p,z('不使用此区域','Disable this bay'),r.off)
   const edge=select(p,z('手选出口边','Exit edge'),[['',z('待核对','Unknown')],['x0',z('左边 −X','Left −X')],['x1',z('右边 +X','Right +X')],['y0',z('上边 −Y','Top −Y')],['y1',z('下边 +Y','Bottom +Y')]],r.edge||'')
   const dims=div(p,'three')
   const width=input(dims,z('门宽','Door width'),r.width||0,128,true)
   const height=input(dims,z('门高','Height'),r.height||0,g[3],true)
   const offset=input(dims,z('起点偏移','Offset'),r.offset||0,128,true)
   note(p,z('净空不明时填 0。偏移从该边的低坐标端起算，仅检查直线搬运。','Use 0 for unknown clearance. Offset starts at the low-coordinate end. Only a straight path is tested.'))
   const opts=div(p,'two')
   const side=select(opts,z('预留通道','Keep aisle clear'),[['x',z('左边 −X','Left −X')],['y',z('上边 −Y','Top −Y')]],r.aisleSide||'y')
   const aisle=input(opts,z('通道宽度','Aisle width'),r.aisle||0,128,true)
   function adjust(){
    const w=edge.value.startsWith('x')?g[2]:g[1]
    dims.hidden=!edge.value
    width.max=w;offset.max=Math.max(0,w-Number(width.value))
    aisle.max=(side.value==='x'?g[1]:g[2])-1
   }
   edge.onchange=side.onchange=width.oninput=adjust;adjust()
   button(div(p,'row'),z('保存区域','Save bay'),()=>{
    for(const el of [aisle,...(edge.value?[width,height,offset]:[])])if(!el.checkValidity())return el.reportValidity()
    send({type:'zone',zone:i,edge:edge.value,off:off.checked,width:edge.value?+width.value:0,height:edge.value?+height.value:0,offset:edge.value?+offset.value:0,aisle:+aisle.value,aisleSide:side.value})
   },'primary','save-zone')
  })
 }
 function shiftBox(b){
  child(z('校正已装位置','Correct occupied position')+' · '+b.id,p=>{
   note(p,z('核对游戏里的位置后填写。第一格从 1 起算，只可在底面转向。','Check in game first. Count cells from 1. Rotation is on the floor only.'))
   const zone=select(p,z('货格','Bay'),bayList().map((g,i)=>[i,areaName(g,i)]),b.g)
   const dims=div(p,'three')
   const x=input(dims,'X',b.x+1,128,true),y=input(dims,'Y',b.y+1,128,true),height=input(dims,z('起始层','Base tier'),b.z+1,128,true)
   const turn=toggle(p,z('底面旋转 90°','Rotate base 90°'),F.dims[b.s][0]!==b.a)
   for(const el of [x,y,height])el.min=1
   button(div(p,'row'),z('确认位置','Save position'),()=>send({type:'moveBox',box:b.id,zone:+zone.value,x:+x.value-1,y:+y.value-1,z:+height.value-1,turn:turn.checked},()=>{ui.zone=+zone.value;ui.layer=+height.value}),'primary','save-placement')
  })
 }
 function stopChooser(p){
  const stops=trip().stops
  const first=stops.find(s=>trip().lines.some(l=>l.drop===s.id&&!l.abandoned&&l.loaded.length))||stops.find(s=>trip().lines.some(l=>l.pick===s.id&&!l.abandoned&&C.remaining(l)))||stops[0]
  if(!stops.length)return null
  if(ui.station==null||!C.by(stops,ui.station))ui.station=first.id
  const current=C.by(stops,ui.station)
  const bar=div(p,'stops')
  const choose=s=>{ui.station=s.id;ui.box='';ui.line=0;ui.zone=0;ui.layer=0;ui.phase='';redraw()}
  if(innerWidth<=660||stops.length>6||language==='both'&&stops.length>3){
   const prev=button(bar,'‹',()=>choose(stops[stops.indexOf(current)-1]),'quiet','prev-stop')
   prev.disabled=current===stops[0];prev.setAttribute('aria-label',z('前一站','Previous stop'))
   select(bar,z('站次','Visit'),stops.map((s,i)=>[s.id,pad(i+1)+' · '+point(s.key)]),current.id,id=>choose(C.by(stops,+id)))
   const next=button(bar,'›',()=>choose(stops[stops.indexOf(current)+1]),'quiet','next-stop')
   next.disabled=current===stops[stops.length-1];next.setAttribute('aria-label',z('下一站','Next stop'))
   return current
  }
  for(const [i,s]of stops.entries()){
   const b=button(bar,pad(i+1)+'  '+point(s.key),()=>{
    choose(s)
   },'stop','visit-'+s.id)
   b.setAttribute('aria-pressed',String(s===current))
   if(s===current)setTimeout(()=>{if(b.isConnected)bar.scrollLeft=Math.max(0,b.offsetLeft+b.offsetWidth-bar.clientWidth)},0)
  }
  return current
 }
 function transfer(){
  const list=[]
  for(const s of trip().stops)for(const [role,key]of [['drop','drop'],['pickup','pick']])for(const l of trip().lines){
   if(l[key]!==s.id||l.abandoned||!C.outstanding(l)||(role==='pickup'&&!C.remaining(l)&&l.loaded.length))continue
   list.push({id:s.key,group:ui.data.chosen+'-'+l.id,role})
  }
  if(!list.length)return flash(feedback('empty'),true)
  if(list.some(row=>!C.catalog().byId.has(row.id)))return flash(feedback('station'),true)
  if(!ui.options.onRoute(list))return flash(feedback('tooMany'),true)
  close()
 }
 function proposal(){
  const choices=['short','near'].map(mode=>{
   const val=C.route(trip(),mode)
   if(val.error)return null
   const forecast=C.simulate({...trip(),stops:val.stops})
   return {mode,val,forecast}
  }).filter(Boolean)
  if(!choices.length)return flash(feedback('station'),true)
  child(z('建议站序','Compare stop orders'),p=>{
   note(p,z('保留首站和每批先取后送的顺序，以参考坐标估算。只在选用后替换手动站序。','The first stop and batch dependencies are fixed. Distances are estimates. Your order stays until you apply a suggestion.'))
   for(const {mode,val,forecast}of choices){
    const card=div(p,'card')
    title(card,mode==='near'?'就近取送':'优化全程',mode==='near'?'Nearest first':'Optimize route')
    note(card,val.stops.map(s=>point(s.key)).join(' → '),'body')
    note(card,C.H.pretty(val.m)+' · '+z('峰值 ','Peak ')+sku(forecast.peak)+' · '+z('剩余 ','Unplaced ')+countLabel(forecast.pending))
    button(card,z('使用此站序','Use this order'),()=>send({type:'route',mode}),'primary','order-'+mode)
   }
  })
 }
 function byStop(p){
  const head=div(p,'row')
  title(head,'到站清点','Stop tally')
  if(ui.data.edit&&trip().stops.length>2)button(head,z('建议站序','Compare orders'),proposal,'button','route')
  if(ui.options.onRoute)button(head,z('加入航线规划','Add to planner'),transfer,'button','transfer')
  const s=stopChooser(p)
  if(!s){note(p,z('编辑批次，补上取货与卸货站后再来。','Add pickup and drop-off stops to your batches.'),'explain');return}
  const detail=div(p,'row')
  node(detail,'strong','',pad(trip().stops.indexOf(s)+1)+' · '+point(s.key))
  if(ui.data.edit)for(const dir of [-1,1]){
   const control=button(detail,dir===-1?z('提前一站','Earlier'):z('推后一站','Later'),()=>send({type:'shift',dir,stop:s.id}),'quiet','shift-'+dir)
   control.disabled=!trip().stops[trip().stops.indexOf(s)+dir]
  }
  const forecast=ui.projection.segments.find(row=>row.stop===s)
  note(p,z('按站试排','Forecast')+' · '+z('卸下 ','Offload ')+sku(C.sqm(forecast.unload.map(row=>row.box)))+' · '+z('装入 ','Load ')+sku(C.sqm(forecast.stage.added))+' · '+z('离站需求 ','Departure ')+sku(forecast.requested),'body')
  note(p,z('以下按实际清点记录显示。未确认卸货前，不会腾出箱位。','Tallies below reflect confirmed positions only. Slots stay occupied until you confirm offloading.'))
  const pair=div(p,'two')
  for(const load of [false,true]){
   const area=div(pair,'card')
   title(area,load?'02 再装':'01 先卸',load?'02 Load':'01 Offload')
   const list=trip().lines.filter(l=>!l.abandoned&&!l.own&&(load?l.pick===s.id&&C.remaining(l)>0:l.drop===s.id&&l.loaded.length>0))
   if(!list.length)note(area,load?z('暂无可清点的取货批次。','No pickup batches to count.'):z('暂无已装货物到站。','No confirmed cargo due here.'))
   for(const l of list){
    const box=div(area,'item')
    box.style.setProperty('--job',tint(l))
    node(box,'b','',orderNo(l)+' · '+(l.item||batchName(l)))
    note(box,countLabel(load?C.remaining(l):l.loaded.length)+' · '+sku(C.sqm(load?C.boxes(l,trip()):l.loaded)),'body')
    const row=div(box,'row')
    if(ui.data.edit)button(row,load?z('清点装货','Count in'):z('清点卸货','Count out'),()=>tally(l,load?'load':'unload'),'primary',load?'load':'unload')
    button(row,z('看箱位','Locate'),()=>{ui.page='bays';ui.line=l.id;ui.zone=l.loaded[0]?.g??l.zone??0;ui.phase=load?'after':'before';redraw(true)},'quiet','locate')
   }
  }
 }
 function gridPicture(p,g,shown,aim){
  const [name,l,w,h]=g,config=trip().zones[ui.zone]||{},flat=ui.layer>0
  const scale=flat?1:.93
  const at=(x,y,z)=>flat?[x,y]:[x-y*scale,x*.31+y*.47-z*.98]
  const path=(...points)=>points.map(x=>at(...x).map(v=>Number(v.toFixed(3))).join(',')).join(' ')
  const width=flat?l:l+scale*w,height=flat?w:l*.31+w*.47+h
  const gap=.045*Math.max(width,height)
  const svg=node(p,'div','diagram')
  const face=(point,color,alpha,line='#112639')=>'<polygon points="'+point+'" fill="'+color+'" fill-opacity="'+alpha+'" stroke="'+line+'" stroke-width=".025"/>'
  let image='<svg viewBox="'+[flat?-gap:-scale*w-gap,flat?-gap:-h-gap,width+gap*2,height+gap*2].join(' ')+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>'
  for(let k=0;k<palette.length;k++)image+='<pattern id="cp-pattern-'+k+'" width=".38" height=".38" patternUnits="userSpaceOnUse" patternTransform="rotate('+(k*24+30)+')"><path d="M0 0V.38" stroke="#0b2435" stroke-width=".08" opacity=".6"/></pattern>'
  image+='</defs>'+face(path([0,0,0],[l,0,0],[l,w,0],[0,w,0]),'#264e62',.54,'#77b0bd')
  const line=(a,b,c,wide=.016,dashed=false)=>'<polyline points="'+path(a,b)+'" fill="none" stroke="'+c+'" stroke-width="'+wide+'"'+(dashed?' stroke-dasharray=".14 .09"':'')+'/>'
  for(let i=1;i<l;i++)image+=line([i,0,0],[i,w,0],'#466577')
  for(let i=1;i<w;i++)image+=line([0,i,0],[l,i,0],'#466577')
  if(!flat){
   for(const [x,y]of [[0,0],[0,w],[l,0]])image+=line([x,y,0],[x,y,h],'#6796a8',.025,true)
   image+=line([0,0,h],[l,0,h],'#6796a8',.025,true)+line([0,0,h],[0,w,h],'#6796a8',.025,true)
  }
  if(config.aisle){
   const a=config.aisleSide==='x'?config.aisle:l,b=config.aisleSide==='y'?config.aisle:w
   image+=face(path([0,0,0],[a,0,0],[a,b,0],[0,b,0]),'#ffb969',.22,'#ffcb91')
  }
  if(config.edge){
   const x=config.edge[0]==='x',start=config.offset||0,end=start+(config.width||(x?w:l)),pos=config.edge[1]==='1'?(x?l:w):0
   image+=line(x?[pos,start,0]:[start,pos,0],x?[pos,end,0]:[end,pos,0],'#fff5b6',.11)
  }
  const sorted=shown.filter(b=>!flat||b.z<ui.layer&&b.z+b.h>=ui.layer).sort((a,b)=>a.z-b.z||a.x-b.x||a.y-b.y)
  const fixed=new Set(ui.projection.fixed.map(b=>b.id))
  for(const b of sorted){
   const {x,y,z}=b,a=x+b.a,d=y+b.b,k=z+b.h
   const item=C.by(trip().lines,b.line)
   const ink=tint(item),hit=ui.box===b.id
   const lit=hit||aim(item),toned=lit?ink:'#658296'
   const top=path([x,y,k],[a,y,k],[a,d,k],[x,d,k])
   image+='<g data-crate="'+b.id+'" opacity="'+(lit?1:.4)+'">'
   if(!flat)image+=face(path([a,y,z],[a,d,z],[a,d,k],[a,y,k]),toned,.4)+face(path([x,d,z],[a,d,z],[a,d,k],[x,d,k]),toned,.62)
   image+=face(top,toned,.92,hit?'#fff':'#0c2130')
   if(!fixed.has(b.id))image+=face(top,'url(#cp-pattern-'+((+number(item)-1)%palette.length)+')',.83,'transparent')
   if(hit)image+='<polygon points="'+top+'" fill="none" stroke="#fff" stroke-width=".08"/>'
   if(lit&&sorted.length<=400){
    const [cx,cy]=at((x+a)/2,(y+d)/2,k)
    image+='<text x="'+cx+'" y="'+cy+'" font-size="'+Math.min(flat?.56:.48,Math.min(b.a,b.b)*.34)+'" font-weight="800" dominant-baseline="central" text-anchor="middle" fill="#082133">'+number(item)+(b.lock?'◆':'')+'</text>'
   }
   image+='</g>'
  }
  svg.innerHTML=image+'</svg>'
  svg.onclick=e=>{
   const found=e.target.closest('[data-crate]')
   if(!found)return
   ui.box=found.dataset.crate;redraw()
  }
  svg.setAttribute('role','img');svg.setAttribute('aria-label',areaName(g,ui.zone)+' · '+countLabel(sorted.length))
 }
 function selectedBox(p,b){
  const l=C.by(trip().lines,b.line),loaded=l.loaded.some(a=>a.id===b.id)
  const panel=div(p,'selected')
  node(panel,'b','',orderNo(l)+' · '+(l.item||batchName(l)))
  note(panel,b.id+' · '+sku(b.s)+' · X'+(b.x+1)+' Y'+(b.y+1)+' Z'+(b.z+1)+' · '+b.a+' × '+b.b+' × '+b.h,'body')
  const access=loaded?C.access(trip(),ui.projection.fixed,b):null
  note(panel,(loaded?z('已装','Loaded'):z('试排','Suggested'))+(b.lock?' · '+z('已锁定','Locked'):'')+(access?' · '+routeWord(access.code)+(access.by?' · '+access.by:''):''))
  if(!ui.data.edit||!loaded)return
  const actions=div(panel,'row')
  button(actions,b.lock?z('解锁','Unlock'):z('锁定位置','Lock position'),()=>send({type:'lock',box:b.id,lock:!b.lock}),'button','lock')
  if(!b.lock)button(actions,z('校正位置','Adjust position'),()=>shiftBox(b),'button','adjust')
 }
 function bays(p){
  const grid=bayList()
  if(!grid.length){note(p,z('未确认该船货格，当前航次只记清单。','No verified grid for this hull. This trip is manifest only.'),'explain');return}
  const top=div(p,'journeyhead')
  title(top,'装卸顺序','Handling order')
  const visit=stopChooser(top),data=ui.projection,leg=data.segments.find(s=>s.stop===visit)
  const modes=[['all',z('同装试排','All at once')],['live',z('已装实况','On board')]]
  if(leg)modes.push(['before',z('到站先卸','On arrival')],['after',z('补装离站','After pickup')])
  if(!modes.some(([m])=>m===ui.phase))ui.phase=leg?.unload.length?'before':leg?.stage.added.length?'after':'all'
  const controls=div(p,'row')
  const phases=div(controls,'group')
  for(const [id,word]of modes){
   const b=button(phases,word,()=>{ui.phase=id;ui.box='';ui.line=0;redraw()},'mode',id)
   b.setAttribute('aria-pressed',String(ui.phase===id))
  }
  const pile=ui.phase==='before'?leg.before:ui.phase==='after'?leg.stage.pile:ui.phase==='live'?data.fixed:data.all.pile
  const highlight=l=>ui.line?l.id===ui.line:ui.phase==='before'?l.drop===visit.id:ui.phase==='after'?l.pick===visit.id:true
  select(controls,z('分区','Bay'),grid.map((g,i)=>[i,areaName(g,i)+' · '+sku(C.sqm(pile.filter(b=>b.g===i)))+' / '+F.cap(g)]),ui.zone,i=>{ui.zone=+i;ui.layer=0;ui.box='';redraw()})
  const g=grid[ui.zone]
  if(!g){ui.zone=0;return redraw()}
  const shown=pile.filter(b=>b.g===ui.zone)
  if(ui.data.edit)button(controls,z('设置出口','Exit setup'),()=>zoneSettings(ui.zone),'quiet','zone-settings')
  const panes=div(p,'workspace')
  const diagram=div(panes,'card')
  const caption=div(diagram,'row')
  node(caption,'b','',areaName(g,ui.zone))
  const cfg=trip().zones[ui.zone]||{}
  node(caption,'span','tag',cfg.off?z('停用','Disabled'):g.slice(1,4).join(' × '))
  const switches=div(caption,'group')
  for(let i=0;i<=g[3];i++){
   const b=button(switches,i?String(i):'3D',()=>{ui.layer=i;ui.box='';redraw()},'mode','tier-'+i)
   b.setAttribute('aria-pressed',String(ui.layer===i))
  }
  gridPicture(diagram,g,shown,highlight)
  note(diagram,z('实色已装，斜纹试排，数字为单号。灰色箱仍占位。','Solid = loaded. Stripes = forecast. Numbers identify jobs. Dimmed crates still occupy space.'))
  if(!cfg.edge||!cfg.width||!cfg.height)note(diagram,z('通路待核对，尺寸仅代表货格。','Check access in game. Dimensions describe the grid only.'),'warning')
  const row=div(diagram,'row')
  for(const line of trip().lines.filter(l=>shown.some(b=>b.line===l.id))){
   const b=button(row,orderNo(line)+' · '+(line.item||batchName(line)),()=>{ui.line=ui.line===line.id?0:line.id;ui.box='';redraw()},'legend','legend-'+line.id)
   b.style.setProperty('--job',tint(line));b.setAttribute('aria-pressed',String(highlight(line)))
  }
  const roster=div(panes,'card')
  const focused=shown.find(b=>b.id===ui.box)
  if(focused)selectedBox(roster,focused)
  const loading=ui.phase==='after'||ui.phase==='all'
  title(roster,loading?'建议装箱顺序':'建议卸货顺序',loading?'Loading order':'Offloading order')
  let order
  if(loading){
   const add=(ui.phase==='after'?leg.stage:data.all).added.filter(b=>b.g===ui.zone)
   const fresh=new Set(add.map(b=>b.id))
   const held=shown.filter(b=>!fresh.has(b.id))
   order=add.map(box=>{const route=C.access(trip(),held,box);held.push(box);return {box,...route}})
  }else{
   order=ui.phase==='before'?leg.unload.filter(r=>r.box.g===ui.zone):C.removeOrder(trip(),shown,shown.filter(b=>!ui.line||b.line===ui.line)).rows
  }
  const pending=ui.phase==='after'?leg.stage.pending:ui.phase==='all'?data.all.pending:[]
  if(pending.length)note(roster,z('当前方案余 ','Unplaced ')+countLabel(pending.length)+' · '+sku(C.sqm(pending)),'warning')
  if(!order.length)note(roster,z('该格暂无本次要处理的箱子。可切换分区或站点。','No crates due in this bay. Try another bay or stop.'))
  const list=div(roster,'sequence')
  for(const [i,r]of order.entries()){
   const b=r.box,l=C.by(trip().lines,b.line)
   const row=button(list,'',()=>{ui.box=b.id;ui.layer=0;redraw()},'step','crate-'+b.id)
   row.style.setProperty('--job',tint(l));row.setAttribute('aria-pressed',String(ui.box===b.id))
   node(row,'strong','',pad(i+1))
   const col=div(row,'')
   node(col,'b','',orderNo(l)+' · '+sku(b.s)+' · '+z('层 ','Tier ')+(b.z+1))
   node(col,'small','',routeWord(r.code)+(r.by?' · '+r.by:''))
   node(row,'small','',b.id)
  }
  for(const b of shown)if(!order.some(r=>r.box.id===b.id)){
   const l=C.by(trip().lines,b.line)
   const row=button(list,orderNo(l)+' · '+b.id+' · '+sku(b.s)+(b.lock?' ◆':''),()=>{ui.box=b.id;redraw()},'quiet')
   row.setAttribute('aria-pressed',String(ui.box===b.id))
  }
 }
 function metrics(p){
  const data=ui.projection,a=data.all,m=trip()
  const cards=div(p,'metrics')
  function metric(head,value,detail,alert=false){
   const card=div(cards,'metric')
   node(card,'small','',head);node(card,'b','',value);node(card,'span','',detail)
   if(alert)card.dataset.alert='true'
  }
  const known=!!C.profile(m)
  metric(z('已装 / 可用','Loaded / capacity'),fmt(C.sqm(data.fixed))+' / '+(known?sku(a.capacity):'—'),known?z('空余 ','Free ')+sku(a.capacity-C.sqm(data.fixed)):z('未确认货格','No grid'))
  const missing=a.missing.length,unknown=!!(missing||data.unassigned.length||!known)
  metric(z('航段需求峰值','Peak by leg'),sku(data.peak),unknown?z('待补全','Incomplete'):data.blocked?z('需倒箱','Rehandling'):data.pending?z('余 ','Unplaced ')+countLabel(data.pending):z('按站先卸后装','Offload first'),!unknown&&!!(data.pending||data.blocked))
  metric(z('全部同装','All at once'),sku(a.need),!known?z('只计容积','Volume only'):a.need>a.capacity?z('超出 ','Over by ')+sku(a.need-a.capacity):a.geometry?z('箱规或分区受限','Bay or crate limit'):a.pending.length?z('本方案余 ','Unplaced ')+countLabel(a.pending.length):missing?z('待补箱规','Sizes needed'):z('格内可排','Fits grids'),known&&(a.pending.length>0||a.need>a.capacity))
  metric(z('待核对','To review'),missing+z(' 批缺箱规',' unsized'),data.unassigned.length+z(' 批缺站点',' incomplete legs'),!!(missing||data.unassigned.length))
 }
 function redraw(reset=false){
  if(!ui?.data)return
  const {data,main,nav}=ui
  const before=reset?0:main.scrollTop,scroll=main.querySelector('.cp-sequence')?.scrollTop
  main.replaceChildren();nav.replaceChildren()
  const record=trip()
  const item=data.trips.find(row=>row.id===data.chosen)
  ui.ship.textContent=item?shipName(item.ship,item.kit,item.manualThree):z('选择航次','Choose a trip')
  ui.panel.dataset.lang=language;ui.panel.dataset.page=ui.page
  ui.back.textContent=language==='both'?'‹ 返回 / Back':z('‹ 返回上页','‹ Back')
  ui.undo.textContent=z('撤销','Undo');ui.undo.hidden=!item||!data.edit||!data.undo
  ui.refresh.textContent=z('刷新','Refresh')
  if(data.transient)note(main,z('角色未回传，仅本次连接临时保存。','Player handle unavailable. Changes last only for this connection.'),'warning')
  if(!data.edit)note(main,z('只读 · 编辑请在电脑端允许触控。','View only · Enable touch control on the PC to edit.'),'warning')
  if(!record||ui.showTrips){nav.hidden=true;showTrips(main);return}
  nav.hidden=false
  if(!ui.projection)ui.projection=C.simulate(record)
  const tasks=data.inbox.filter(c=>!record.lines.some(l=>l.source===c.id)).length
  for(const [id,word]of [
   ['manifest',z('合约','Jobs')+' '+record.orders.length],
   ['inbox',z('待确认','Inbox')+' '+tasks],
   ['stops',z('按站清点','Stops')],
   ['bays',z('货格','Bays')],
   ['settings',z('航次','Trip')]]){
   const b=button(nav,language==='both'?word.replace(' / ','\n'):word,()=>{ui.page=id;ui.line=0;ui.box='';ui.phase='';redraw(true)},'tab','tab-'+id)
   b.setAttribute('aria-current',String(id===ui.page))
  }
  if(ui.page==='manifest'||ui.page==='stops')metrics(main)
  ;({manifest:ledger,inbox,settings:tripControls,bays,stops:byStop})[ui.page](main)
  main.scrollTop=before
  if(scroll&&!reset&&main.querySelector('.cp-sequence'))main.querySelector('.cp-sequence').scrollTop=scroll
 }
 function close(keepTimer=false){
  if(!ui)return
  if(!keepTimer&&ui.auto)cancelCue()
  const old=ui;ui=null
  old.panel.close();old.panel.remove()
  for(const [node,top,left]of old.positions)if(node.isConnected){node.scrollTop=top;node.scrollLeft=left}
  if(old.prior?.isConnected)anchor(old.prior)
 }
 function open(options={}){
  if(ui||!available())return
  if(!options.auto&&cue)cancelCue()
  const prior=document.activeElement,positions=[]
  for(let e=prior;e;e=e.parentElement)if(e.scrollTop||e.scrollLeft)positions.push([e,e.scrollTop,e.scrollLeft])
  language=window.StarDisplay?.en?'en':window.latitudePrefs?.language==='both'?'both':'zh'
  const panel=node(document.body,'dialog','plan'),content=div(panel,'bodywrap')
  panel.setAttribute('aria-label',z('多合约配载','Cargo manifest'))
  const head=div(content,'header')
  const back=button(head,z('‹ 返回上页','‹ Back'),()=>close(),'back','back')
  const name=div(head,'name')
  node(name,'small','',label('货运清单  /  MANIFEST','CARGO  /  MANIFEST'))
  const ship=node(name,'strong','',z('读取本机记录…','Reading manifest…'))
  const toolbar=div(head,'toolbar')
  const undo=button(toolbar,z('撤销','Undo'),()=>send({type:'undo'}),'quiet','undo');undo.hidden=true
  const refresh=button(toolbar,z('刷新','Refresh'),()=>send({type:'read'}),'quiet','refresh')
  const lang=select(toolbar,'', [['zh','中文'],['en','EN'],['both','双语']],language,v=>{language=v;redraw()})
  lang.setAttribute('aria-label','Language')
  const nav=node(content,'nav','nav')
  const status=note(content,'','message')
  status.setAttribute('role','status');status.hidden=true
  const main=div(content,'main')
  main.tabIndex=-1
  ui={content,panel,prior,positions,data:null,options,head,back,ship,nav,status,main,undo,refresh,pending:false,
   page:options.auto?'stops':options.inbox?'inbox':'manifest',auto:!!options.auto,zone:0,layer:0,station:null,line:0,phase:'',box:''}
  const onBack=()=>{if(ui?.child)closeChild();else close()}
  panel.oncancel=e=>{e.preventDefault();onBack()}
  panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();onBack()}}
  panel.onclose=()=>{if(ui?.panel===panel)close()}
  for(const type of ['pointerdown','pointerup','touchstart','touchmove','click'])panel.addEventListener(type,e=>e.stopPropagation())
  panel.showModal()
  send({type:'read'})
 }
 function cancelCue(){
  if(stamp)suppressed=stamp
  cue?.remove();cue=null
 }
 function reset(){
  if(window.SLCargoMarket?.visible)window.SLCargoMarket.close();

  cancelCue();stamp='';manual=false;latest=''
  clearTimeout(staleTimer);staleTimer=0
  if(ui)close()
 }
 function manualPage(){if(stamp)manual=true}
 function frame(m){
  if(!m||m.source!=='live'||m.replay)return reset()
  if(m.timestamp===lastSample&&m.timestamp)return
  lastSample=m.timestamp
  latest=m.cargoBrief?.current||''
  if(ui?.data&&m.cargoBrief?.scope&&m.cargoBrief.scope!==ui.data.scope)close()
  if(ui?.data&&m.cargoBrief?.v>ui.data.v&&!ui.pending&&!ui.child){
   flash(z('另一端改了清单，请刷新。','Manifest changed on another display. Refresh to review.'),true)
  }
  if((stamp||ui)&&!staleTimer){
   let previous=lastSample
   const check=()=>{
    staleTimer=0
    if(!stamp&&!ui)return
    if(previous===lastSample)return reset()
    previous=lastSample;staleTimer=setTimeout(check,3200)
   }
   staleTimer=setTimeout(check,3200)
  }
 }
 function observe(m,state={}){
  const b=m?.cargoBrief
  if(!b||!m||m.source!=='live'||m.replay||!available()){
   if(stamp){cancelCue();stamp='';manual=false}
   return
  }
  const x=m.context
  if(state.urgent||state.travel||x?.role!=='PILOT'){
   if(ui?.auto||state.urgent&&ui)close()
  }
  if(!b.active||!b.visit||!b.due){
   if(stamp){cancelCue();stamp='';manual=false}
   return
  }
  const next=b.scope+'-'+b.visit
  if(stamp!==next){cancelCue();stamp=next;manual=!!state.override}
  if(suppressed===stamp||document.hidden)return
  if(ui){cancelCue();return}
  if(!cue){
   const word=(cn,en)=>window.StarDisplay?.en?en:cn
   cue=div(document.body,'notice')
   node(cue,'span','',word('即将打开货运','Manifest soon'))
   button(cue,word('现在打开','Open now'),()=>{cancelCue();open({auto:true})},'primary','now')
   button(cue,word('本次取消','Skip stop'),cancelCue,'quiet','skip')
  }
  const seconds=Math.max(0,Math.ceil((b.due-m.timestamp)/1000)),en=!!window.StarDisplay?.en
  const msg=seconds?(en?'Manifest in ':'货运清点 ')+seconds+' s':en?'Manifest ready':'可清点货物'
  if(cue.firstChild.textContent!==msg)cue.firstChild.textContent=msg
  const guarded=state.urgent||state.travel||state.fight||state.override||state.pin!=='auto'&&state.pin!=='cargo'||state.page==='combat'||state.page==='work'||state.page==='cargo'||
   x?.menuOpen||manual||document.querySelector('dialog[open]')||state.host?.inert||document.activeElement?.matches('input,select,textarea,[contenteditable=true]')
  cue.hidden=!!state.urgent
  if(!seconds){
   // A reminder held back for a busy pilot never springs open later.
   if(guarded){manual=true;return}
   cancelCue();open({auto:true})
  }
 }
 function instance(c){
  if(!c||!latest||!C.cargoLike(c))return ''
  return latest
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 return {open,available,manualPage,observe,instance,frame,reset}
})()
