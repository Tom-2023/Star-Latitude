import {dailyDraw} from './flight-draw.js'
import {flightShare} from './flight-share.js'
import {signatureState} from './flight-signature.js'
import {operation,totals} from './flight-usage.js'
import {journey} from './flight-atlas.js'
import format from './flight-totals.js'
import {sheet,sheets,palette,captureLook,watchReport} from './flight-poster.js'

export function flightHistory({api,z,flash}){
 const root=document.getElementById('reports')
 if(!root||!api.flightReports)return ()=>{}
 const el=(tag,t,css)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(css)n.className=css;return n}
 const button=(t,action,css='secondary')=>{const b=el('button',t,css);b.type='button';b.onclick=action;return b}
 const select=(label,choices,v,change)=>{
  const b=el('select')
  b.ariaLabel=b.title=label
  for(const [key,t] of choices)b.add(new Option(t,String(key)))
  b.value=String(v);b.onchange=()=>change(b.value);return b
 }
 const posting=()=>root.hidden||document.hidden
 let range='last',id='',full=false,history=[],result,packet,lang,active=false,serial=0,dismiss='',working=false,tone,lastDraw=0
 const sharing=flightShare({api,z,el,button,flash})
 const signature=signatureState(),oracle=dailyDraw({z,el,button,sharing})
 const units={mach:false,gm:false}
 function toggle(unit,who){
  units[unit]=!units[unit]
  const area=document.getElementById('workspace'),top=area.scrollTop
  draw()
  area.scrollTop=top
  root.querySelector('[data-unit="'+who+'"]')?.focus({preventScroll:true})
 }
 const selected=view=>root.dispatchEvent(new CustomEvent('sl-report-selected',{detail:view}))
 let atlas,unwatch
 function exit(){selected(full?'detail':'summary');atlas?.close();atlas=null;draw();document.getElementById('workspace').scrollTop=0;void reload()}
 function openAtlas(){
  if(atlas)return
  unwatch?.()
  selected('atlas');serial++;atlas=journey({signature,oracle,sharing,root,z,el,button,select,list,date,block,flash,api,exit,initial:{range,id}})
 }
 let hideBalance=false,refreshTimer,filter='all'
 const date=t=>new Date(t).toLocaleString(z('zh-CN','en-GB'),{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
 const err=()=>flash(z('操作未完成　请检查本机存储','Could not save changes. Check local storage.'))
 async function reload(){
  const n=++serial
  const response=await api.flightReports('read',{range,id}).catch(()=>null)
  if(n!==serial||posting())return
  if(!response?.ok){unwatch?.();root.replaceChildren(el('p',z('暂无可用飞行记录　请稍后重试','Flight reports unavailable. Try again.')));return}
  packet=response;draw()
  if(pendingView){const view=pendingView;pendingView="";shortcut(view)}
 }
 async function change(action,data){
  const reply=await api.flightReports(action,data).catch(()=>null)
  if(!reply?.ok)err()
  await reload()
 }
 async function download(kind){
  if(working||!result)return
  const report={...result},detailed=full
  try{
   working=true;root.setAttribute('aria-busy','true')
   let value
   if(kind==='txt')value={text:format.lines(report,detailed)}
   else{
    const out=[],parts=sheets(report,detailed),skin=captureLook()
    if(parts.length>128){flash(z('明细太多　请缩小时间范围或导出文本','Reduce the report range or export as text.'));return}
    for(const [i,rows]of parts.entries()){
     const picture=sheet(report,rows,i+1,parts.length,skin)
     const blob=await new Promise(resolve=>picture.toBlob(resolve,'image/png'))
     out.push(new Uint8Array(await blob.arrayBuffer()))
     picture.width=1
    }
    value={sheets:out}
   }
   const reply=await api.flightReports('export',value)
   if(reply?.canceled)flash(z('已取消保存','Save canceled.'))
   else if(reply?.ok)flash(z('飞行报告已保存','Flight report saved'))
   else err()
  }catch{err()}finally{working=false;root.removeAttribute('aria-busy')}
 }
 function block(label,kind=''){
  const p=el('section',null,'fl-block '+kind)
  if(label)p.append(el('h3',label))
  return p
 }
 function controls(){
  const nav=el('div',null,'fl-actions')
  const group=el('div',null,'fl-tabs')
  for(const [n,title]of [['last',z('本次','Latest')],['1',z('近一天','24 h')],['3',z('近三天','3 days')],['7',z('近七天','7 days')],['30',z('近一月','30 days')]]){
   const b=button(title,()=>{id='';range=n;selected(full?'detail':'summary');void reload()})
   b.dataset.range=n;b.setAttribute('aria-pressed',String(range===n));group.append(b)
  }
  const hist=button(z('所有记录','History'),async()=>{
   const res=await api.flightReports('read',{range:'list'}).catch(()=>null)
   if(!res?.ok){err();return}
   if(!res.rows.length){flash(z('还没有记录','No flights yet'));return}
   history=res.rows
   if(!history.some(v=>v.id===id))id=history[0].id
   range='one';selected('history');await reload()
  })
  hist.dataset.history='';hist.dataset.range='one';hist.setAttribute('aria-pressed',String(range==='one'))
  group.append(hist)
  const lens=el('div',null,'fl-tabs')
  for(const [key,label]of [[false,z('简洁版','Summary')],[true,z('详细版','Details')]]){
   const b=button(label,()=>{full=key;selected(full?'detail':'summary');draw()})
   b.dataset.detail=String(key);b.setAttribute('aria-pressed',String(full===key));lens.append(b)
  }
  const map=button(z('航程回顾','Journey'),openAtlas);map.dataset.atlas=''
  nav.classList.add('fl-periods')
  nav.append(group,lens,map,oracle.entry(draw))
  const pick=el('div',null,'fl-pick')
  if(range==='one'){
   const chooser=select(z('选择一次连接','Choose a connection'),history.map(v=>[v.id,date(v.start)]),id,v=>{id=v;dismiss='';void reload()})
   pick.append(chooser)
   if(packet.rows.length&&!packet.rows[0].live){
    const erase=button(z('删除这一趟','Delete flight'),async()=>{
     if(dismiss!==id){dismiss=id;erase.textContent=z('再次点击永久删除','Confirm permanent deletion');return}
     const prior=id;range='last';id=dismiss='';await change('erase',{id:prior})
    });pick.append(erase)
   }
  }
  return [nav,pick,...oracle.after()]
 }
 function preferences(){
  const area=el('details',null,'fl-options')
  area.dataset.storage=''
  const config=packet.options
  const unit=z(' 年',' years')
  const period=config.months===18?z('18 个月','18 months'):config.months/12+unit
  area.append(el('summary',z('记录设置　','Settings   ')+(config.enabled?z('本机保留 ','Keep ')+period:z('已停止记录','Recording off'))))
  const record=el('input');record.type='checkbox';record.checked=config.enabled
  const label=el('label');label.append(record,z('连接后记录本次飞行','Record when connected'))
  const choices=[[18,z('18 个月　默认','18 months · default')],[60,'5'+unit],[120,'10'+unit],['custom',z('自定年数','Custom')]]
  const opt=choices.some(c=>c[0]===config.months)?config.months:'custom'
  const custom=el('input');custom.type='number';custom.min='1';custom.max='100';custom.step='1'
  custom.value=String(Math.ceil(config.months/12));custom.ariaLabel=z('年数','Years');custom.hidden=opt!=='custom'
  const dur=select(z('保存时间','Keep for'),choices,opt,v=>{custom.hidden=v!=='custom'})
  const holder=el('div',null,'fl-fields')
  const yl=el('label');yl.append(z('保留时间','Retention'),dur,custom)
  const apply=button(z('保存','Save'),async()=>{
   const months=custom.hidden?Number(dur.value):Number(custom.value)*12
   if(!custom.hidden&&!custom.reportValidity()||!months){flash(z('请填写 1 到 100 的整年数','Check years (1–100).'));return}
   if(months<config.months&&apply.dataset.confirm!=='yes'){
    apply.dataset.confirm='yes';apply.textContent=z('再次点击清理到期记录','Confirm removal of expired reports');return
   }
   await change('configure',{enabled:record.checked,months,walkSpeed:config.walkSpeed??null,shorten:apply.dataset.confirm==='yes'})
  },'hot')
  holder.onchange=()=>{apply.dataset.confirm='';apply.textContent=z('保存','Save')}
  holder.append(label,yl,apply)
  area.append(holder,el('p',z('记录保存在这台电脑，与录屏回放分开。按每次连接的开始时间筛选。导出文件可直接阅读，请留意隐私。','Reports stay on this PC, separate from replay files. Date filters use session start. Exports are readable outside the app.')))
  const reset=button(z('清除桌面语音统计','Clear desktop usage'),async()=>{
   if(reset.dataset.confirm!=='yes'){reset.dataset.confirm='yes';reset.textContent=z('再次点击清除累计次数与常问问题','Confirm clearing desktop totals and questions');return}
   await change('clearUsage',{confirm:true})
  })
  area.append(el('p',z('桌面伊森统计与单次飞行分开保留。只保存次数和问题分类，不保存语音、输入原文或设置值。关闭记录将同时暂停统计。','Desktop totals are separate. Only counts and question categories are stored, never audio, queries or setting values. Turning off reports also pauses counters.')),reset)
  return area
 }
 function homeStats(){
  const v=packet.desktop||{}
  const area=el('div',null,'fl-block fa-desk')
  area.append(el('b',z('桌面伊森','Desktop Eason')))
  const uses=el('div')
  uses.append(el('span',z('语音操控累计','Voice controls')),el('strong',String(v.count||0)),el('small',z('本次启动 ','This launch ')+(v.launch||0)))
  const q=el('div')
  q.append(el('span',z('最常问','Top question')),el('strong',v.top?operation(v.top,z):z('暂无查询','No queries')),el('small',v.top?v.times+z(' 次',' queries'):z('按问题类别统计','By category')))
  area.append(uses,q)
  if(v.memory)area.append(el('small',z('仅本次运行','Session only')))
  return area
 }
 function list(head,labels,items,tweak){
  const box=block(head),table=el('div',null,'fl-table')
  box.append(table)
  const row=(data,first=false)=>{
   const line=el('div',null,first?'fl-column-labels':'fl-data');line.style.setProperty('--cols',String(data.length))
   line.dataset.cols=String(data.length)
   for(const item of data)line.append(typeof item==='object'?item:el('span',item))
   table.append(line)
  }
  if(!items.length){box.append(el('p',z('这段时间暂无记录','No entries during this period.')));return box}
  row(labels,true)
  let start=0
  const more=button('',()=>advance())
  const advance=()=>{
   let n=0
   while(n++<25&&start<items.length){
    const values=[...items[start]];tweak?.(values,start);row(values);start++
   }
   more.textContent=z('更多　剩余 ','More · ')+(items.length-start)
   more.hidden=start===items.length
  }
  advance();box.append(more);return box
 }
 function draw(){
  unwatch?.()
  const cn=z(true,false)
  lang=cn;tone=palette();lastDraw=Date.now()
  const {rows,issue,partial,options}=packet
  root.replaceChildren(...controls())
  if(range==='last'&&rows.length===1&&!rows[0].ships.length){
   const aside=el('div',null,'fl-return')
   const msg=el('span',z('本次连接尚未记录舰船。重新登录会另起一条记录。','No ship recorded in this session. Signing back in starts a new session.'))
   const older=button(z('查看最近一次有船的记录','View last session with a ship'),async()=>{
    if(older.disabled)return
    older.disabled=true
    const token=++serial
    try{
     const res=await api.flightReports('read',{range:'lastShip'})
     if(token!==serial||range!=='last'||posting())return
     if(!res?.ok){err();return}
     if(!res.rows?.length){
      msg.textContent=res.partial||res.issue==='read'?z('部分历史记录无法读取，请在「所有记录」里检查。','Some sessions could not be read. Check History.'):z('本机还没有记录到舰船。入座并连上游戏后再查看。','No ships recorded yet. Take a seat and check the game connection.')
      return
     }
     const saved=await api.flightReports('read',{range:'list'})
     if(token!==serial||range!=='last'||posting())return
     const row=res.rows[0]
     if(!saved?.ok||!saved.rows.some(r=>r.id===row.id)){err();return}
     history=saved.rows
     id=row.id;range='one';dismiss=''
     selected('history')
     await reload()
    }catch{if(token===serial)err()}
    finally{older.disabled=false}
   })
   older.dataset.lastShip=''
   aside.append(msg,older)
   root.append(aside)
  }
  if(issue||partial)root.append(el('p',issue==='memory'?z('本机加密不可用　记录只在本次运行期间保留','Encryption unavailable. New reports are kept in memory only.'):z('有记录无法读写　请先导出本次报告并检查存储','Some records are unavailable. Export this session and check storage.'),'fl-warn'))
  if(!rows.length){
   result=null
   const empty=block(options.enabled?z('等你进入游戏','Waiting for your flight'):z('记录已暂停','Recording paused'),'fl-empty')
   empty.append(el('p',options.enabled?z('进入游戏并连接星纬后自动记录。无须打开仪表录屏。可在「所有记录」查看较早的飞行。','Connect in game to record a flight. Replay recording is optional. Select History for earlier flights.'):z('在下方记录设置里启用。','Turn on flight reports below.')))
   root.append(empty,homeStats(),preferences());return
  }
  const r=result=format.report(rows,{...options,...units,nickname:signature.name(),hideBalance},cn)
  r.fortune=oracle.pick()
  const bar=el('div',null,'fl-actions fl-export'),caption=el('div')
  caption.append(el('b',rows[0].live?z('正在记录','Live'):z('本机记录','On this PC')),el('small',r.summary+'　'+date(rows[0].end)))
  const txt=button(z('导出文本','Export text'),()=>download('txt'))
  const look=captureLook(),summary=()=>sheet(r,[],1,1,look)
  const pic=button(full?z('保存详细图','Save details'):z('保存图片','Save image'),()=>full?download('image'):sharing.save('report',summary()))
  txt.dataset.export='txt';pic.dataset.export='image'
  const privacy=button(hideBalance?z('显示余额','Show balance'):z('隐藏余额','Hide balance'),()=>{hideBalance=!hideBalance;draw();root.querySelector('[data-balance]').focus({preventScroll:true})})
  privacy.dataset.balance='';privacy.setAttribute('aria-pressed',String(hideBalance))
  privacy.title=z('同时控制文本和图片导出中的账户余额','Also controls balance visibility in exported images and text')
  const box=el('div',null,'fl-card')
  let card=summary()
  box.append(card)
  unwatch=watchReport(card,r,look)
  const share=button(z('分享报告','Share report'),()=>sharing.open({
   kind:'report',canvas:summary(),title:z('分享飞行报告','Share flight report'),
   note:z('只分享预览中的摘要，请先核对昵称和余额。'+(full?'要保留明细，请点「保存详细图」。':''),'Only this summary is shared. Check your name and balance.'+(full?' Choose Save details for the full report.':''))
  }),'hot')
  share.dataset.share='report'
  root.querySelector('.fl-periods').append(share)
  bar.append(caption,privacy,button(z('刷新','Refresh'),()=>reload()),txt,pic)
  const config=signature.field(z,()=>{
   r.nickname=signature.name()
   const fresh=summary();fresh.ariaLabel=format.lines(r,false);fresh.setAttribute('role','img')
   unwatch?.()
   card.replaceWith(fresh);card=fresh
   unwatch=watchReport(card,r,look)
  })
  const unitLabel=key=>key==='gm'?z('量子航程　切换为','Quantum distance   Switch to ')+(units.gm?'km':'GM'):z('平均和最高速度　切换为','Mean and peak speed   Switch to ')+(units.mach?'km/h':'Mach')
  for(const [key,num] of [['gm',3],['mach',9]]){
   if(!r.metrics[num]||r.metrics[num][1]==='—')continue
   const control=button('',()=>toggle(key,key),'fl-unit')
   if(r.fortune){
    control.style.top=(key==='gm'?38:59)*794/card.height+'%'
    control.style.height=(key==='gm'?17:14)*794/card.height+'%'
    control.style.bottom='auto'
   }
   control.dataset.unit=key;control.title=control.ariaLabel=unitLabel(key)
   box.append(control)
  }
  const tools=el('div',null,'fl-metadata')
  const unitsNote=el('small',z('点量子航程和速度换单位　导出沿用当前选择','Select distance or speed to change export units'))
  unitsNote.title=z('GM 为吉米　参考马赫按 340.3 m/s 换算','GM = gigametres. Reference Mach uses 340.3 m/s.')
  tools.append(config,oracle.field(draw))
  if(box.children.length>1)tools.append(unitsNote)
  card.ariaLabel=format.lines(r,false);card.setAttribute('role','img')
  const {ships,hits,questions,kinds,features}=totals(rows)
  const tally=[[z('手机仪表盘','Phone'),hits.phone||0],[z('副屏','Display'),hits.display||0],[z('实体控制台','Deck'),hits.deck||0],[z('伊森语音','Voice'),(hits.speech||0)+(hits.desk||0)]]
  if(features.length)r.groups.push([z('已受理操作','Accepted controls'),tally],[z('常用功能','Frequent actions'),features.map(([id,n])=>[operation(id,z),n])])
  root.append(box,bar,tools,homeStats())
  if(full){
   const panel=block(z('飞行统计','Breakdown'),'fl-numbers')
   const stats=el('div')
   for(const [name,v]of r.details){
    const field=el('div')
    const key=name===r.metrics[3][0]?'gm':[z('平均时速','Average speed'),z('最高时速','Peak speed')].includes(name)?'mach':null
    const amount=el('strong',v)
    field.append(el('small',name))
    if(key&&v!=='—'){
     const who='metric-'+stats.children.length
     const swap=button('',()=>toggle(key,who),'fl-swap')
     swap.dataset.unit=who;swap.title=unitLabel(key);swap.ariaLabel=v+' '+swap.title
     swap.append(amount);field.append(swap)
    }else field.append(amount)
    stats.append(field)
   }
   panel.append(stats);root.append(panel)
   const top=block(z('操作习惯','Control activity'),'fl-numbers')
   const by=el('div')
   for(const [k,n] of tally){
    const entry=el('div');entry.append(el('small',k),el('strong',String(n)));by.append(entry)
   }
   top.append(by,el('p',z('常用舰船　','Most used ship   ')+(ships[0]?.[0]||'—')+'　　'+z('常用功能　','Top control   ')+(features.length?operation(features[0][0],z):'—')))
   top.append(el('p',z('语音　已打开或完成 ','Voice   Opened or completed ')+(kinds.opened||0)+z('　已受理待确认 ','   Accepted ')+(kinds.sent||0)+z('　状态已确认 ','   Confirmed ')+(kinds.confirmed||0)))
   if(questions.length)top.append(el('p',z('常问问题　','Frequently asked   ')+operation(questions[0][0],z)))
   root.append(top)
   const source=key=>rows.flatMap(row=>row[key].map((v,i)=>[row,i]))
   const contracts=source('contracts'),transactions=source('transactions')
   root.append(el('p',z('勾选合约结果，再把核对过的入账分给对应任务。每笔入账只能归属一份合约。','Select verified outcomes and assign confirmed payments. Each deposit can belong to one contract only.'),'fl-explain'))
   root.append(list(z('任务合约','Tracked contracts'),z(['开始跟踪','合约','跟踪时长','目标','报酬','核对结果'],['Tracked','Mission','Time','Goals','Reward','Result']),r.missions,(line,j)=>{
    const [row,index]=contracts[j],c=row.contracts[index]
    line[5]=select(z('合约结果','Outcome'),[['unknown',line[5]===z('跟踪中','Tracking')?line[5]:z('待核对','Unverified')],['completed',z('已完成','Complete')],['failed',z('未完成','Incomplete')]],c.status,value=>change('amend',{index,id:row.id,type:'status',value}))
   }))
   root.append(list(z('每笔收支　aUEC','Ledger   aUEC'),z(['时间','余额变动','核对报酬'],['Time','Change','Assign reward']),r.credits,(line,j)=>{
    const [row,index]=transactions[j],tx=row.transactions[index]
    if(BigInt(tx.delta)>0n&&row.contracts.length){
     line[2]=select(z('选择合约','Assign'),[['',z('未归类','Unassigned')],...row.contracts.map((c,i)=>[i,date(c.at).slice(-8)+'  '+(format.titleOf(c.title)||z('未命名','Untitled'))])],tx.to??'',v=>change('amend',{index,id:row.id,type:'payment',value:v===''?null:Number(v)}))
    }
   }))
   if(r.vessels.length)root.append(list(z('使用过的舰船','Fleet'),z(['船型','时长','航程','累计氢耗','量子油耗'],['Hull','Duration','Distance','Hydrogen','Quantum']),r.vessels))
   if(r.events.length){
    const timeline=el('div',null,'fl-timeline'),group=el('div',null,'fl-tabs')
    const names={all:z('全部','All'),alerts:z('告警','Alerts'),damage:z('船体与护盾','Defense'),person:z('人物状态','Vitals'),systems:z('系统','Systems'),travel:z('航行','Travel')}
    const redraw=()=>{
     if(!r.eventCounts[filter])filter='all'
     for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.event===filter))
     const shown=filter==='all'?r.events:r.events.filter((v,i)=>r.eventsBy[i]===filter)
     timeline.replaceChildren(group,list(z('航行事件','Flight events'),z(['时间','事件','船型'],['Time','Event','Hull']),shown))
    }
    for(const [key,text]of Object.entries(names)){
     const b=button(text+'  '+r.eventCounts[key],()=>{filter=key;redraw();b.focus({preventScroll:true})})
     b.disabled=!r.eventCounts[key];b.dataset.event=key;group.append(b)
    }
    redraw();root.append(timeline)
   }
   if(r.balances.length>1)root.append(list(z('账户余额　aUEC','Balance · aUEC'),z(['登录时间','登录余额','最近余额','登录差额','断线变化'],['Start','Opening','Last','Login gap','Offline']),r.balances))
   if(rows.length>1)root.append(list(z('连接明细','Sessions'),z(['开始','时长','净变化','结束'],['Start','Duration','Net','End']),r.sessions))
  }
  const notes=el('details',null,'fl-options')
  notes.append(el('summary',z('这些数字怎么算','How are these figures calculated?')))
  for(const item of r.notes)notes.append(el('p',item))
  if(rows.some(r=>r.truncated)||partial)notes.open=true
  root.append(notes,preferences())
 }
 let pendingView=''
 function shortcut(view){
  if(atlas&&view!=='atlas'){atlas.close();atlas=null;draw()}
  if(!packet){pendingView=view;return}
  const ranges={latest:'last',day:'1',three:'3',week:'7',month:'30'}
  if(Object.hasOwn(ranges,view)){
   id='';range=ranges[view];selected(full?'detail':'summary');document.getElementById('workspace').scrollTop=0
   void reload();return
  }
  // Opens today's sheet only. Drawing the ticket always takes a user click.
  if(view==='draw'){if(!oracle.busy())root.querySelector('.fd-trigger')?.click();return}
  if(view==='history'){root.querySelector('[data-history]')?.click();return}
  if(view==='storage'){
   const el=root.querySelector('[data-storage]')
   if(el){el.open=true;el.scrollIntoView({block:'nearest'})}
   return
  }
  if(view==='atlas'){root.querySelector('[data-atlas]')?.click();return}
  if(view==='summary'||view==='detail'){
   full=view==='detail';draw()
   document.getElementById('workspace').scrollTop=0
   if(full)root.querySelector('.fl-numbers')?.scrollIntoView({block:'start'})
  }
 }
 root.addEventListener('sl-report-view',e=>shortcut(e.detail))
 return ready=>{
  if(!ready||posting()){
   if(!ready||root.hidden)unwatch?.()
   if(!ready||root.hidden){active=false;sharing.close();signature.reset();oracle.reset();atlas?.close();atlas=null;clearInterval(refreshTimer);refreshTimer=null;serial++}
   return
  }
  if(active){
   if(atlas){atlas.check();return}
   if(packet&&(palette()!==tone||lang!==z(true,false)))draw()
   return
  }
  active=true
  void reload()
  refreshTimer=setInterval(()=>{
   if(oracle.busy()||sharing.busy()||atlas||posting()||working||!packet||!['last','1','3','7','30'].includes(range)||root.querySelector('details[open]')||root.contains(document.activeElement)||full||Date.now()-lastDraw<9000)return
   void reload()
  },10000)
 }
}
