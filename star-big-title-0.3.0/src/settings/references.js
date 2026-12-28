// Reference updates never include recorded flights, user files, presets or sound packs.
export function referenceControls({api,z,flash}){
 const root=document.getElementById('references')
 if(!root||!api.referenceSync)return ()=>{}
 const groups={
  arms:['武器与舰船防护','Weapons & hull protection'],mining:['采矿与矿脉','Mining & ore'],
  prices:['矿物与商店货价','Mineral & shop prices'],clocks:['天体与当地时间','Planetary clocks'],
  fuel:['舰船油箱容量','Fuel capacities'],sites:['地名补充表','Extra place names'],contracts:['本机合约说明','Local contract text']
 }
 const options=[[-1,'推荐频率','Recommended'],[0,'仅手动','Manual only'],[30,'30 分钟','30 minutes'],[60,'1 小时','1 hour'],[360,'6 小时','6 hours'],[1440,'每天','Daily'],[4320,'每 3 天','Every 3 days'],[10080,'每周','Weekly']]
 let state,active=false,language='',writing=false,reading=false
 const el=(tag,content,cls)=>{
  const item=document.createElement(tag)
  if(content)item.textContent=content
  if(cls)item.className=cls
  return item
 }
 const refs={}
 let dropdown,sites,trigger,helper,details
 const time=at=>new Date(at).toLocaleString(z('zh-CN','en-GB'),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
 function init(){
  const top=el('div',null,'ref-heading'),intro=el('div')
  intro.append(el('h2',z('资料同步','Reference updates')),el('p',z('只更新查询资料。校验失败时继续用上次可用的数据。','Invalid updates are discarded. Your presets and recordings stay as they are.')))
  trigger=el('button',z('立即检查','Check now'),'hot')
  trigger.type='button';trigger.onclick=()=>void invoke('now','all')
  top.append(intro,trigger)
  const bar=el('div',null,'ref-options'),label=el('label',z('自动检查','Automatic checks'))
  dropdown=el('select')
  for(const [n,cn,en] of options)dropdown.add(new Option(z(cn,en),String(n)))
  label.append(dropdown)
  const opt=el('label')
  sites=el('input');sites.type='checkbox'
  opt.append(sites,document.createTextNode(z('包含社区地名补充表','Include community place names')))
  const save=()=>void invoke('set',{minutes:Number(dropdown.value),sites:sites.checked})
  sites.onchange=save;dropdown.onchange=save
  bar.append(label,opt)
  helper=el('p',null,'ref-detail')
  details=el('details');details.append(el('summary',z('查看来源与更新时间','Check sources and update times')))
  const list=el('div',null,'ref-list')
  for(const [id,title] of Object.entries(groups)){
   const line=el('div',null,'ref-source'),text=el('div'),status=el('span'),note=el('small'),button=el('button')
   button.type='button';button.onclick=()=>void invoke('now',id)
   button.setAttribute('aria-label',z('检查','Check ')+z(...title))
   text.append(el('b',z(...title)),status,note)
   line.append(text,button);list.append(line);refs[id]={line,status,note,button}
  }
  details.append(list,el('p',z('合约说明只从电脑的汉化包读取。货价来自 UEX 玩家上报，按来源限制更新，实际库存以游戏为准。','Contracts use the PC language pack. UEX prices are player reports subject to source limits. Check stock in game.')))
  root.replaceChildren(top,bar,helper,details)
 }
 function cadence(n){
  if(!n)return z('手动','Manual')
  if(n%1440===0)return n/1440+z(' 天',' d')
  return n%60===0?n/60+z(' 小时',' h'):n+z(' 分钟',' min')
 }
 function paint(){
  if(!active||!state?.source)return
  const changed=language!==z('zh','en')
  if(changed||!trigger){const expanded=details?.open;language=z('zh','en');init();if(expanded)details.open=true}
  root.hidden=false;dropdown.value=String(state.minutes);sites.checked=!!state.sites
  const busy=state.busy||writing
  dropdown.disabled=sites.disabled=writing
  trigger.disabled=busy
  trigger.textContent=state.current?z('检查中…','Checking…'):z('立即检查','Check now')
  const note=state.minutes<0?z('仪表使用中每天检查一次货价。采矿和武备按推荐频率更新。油箱资料每日查版本，每周复核同版修订。天体每 3 天校对一次。','Checks cargo prices daily while a display is active. Mining and weapons use recommended intervals. Fuel versions are checked daily and fully refreshed weekly. Clocks refresh every 3 days.'):
   state.minutes===0?z('已关闭在线资料定时检查。本机合约仍按需读取。','Scheduled online checks are off. Local contracts remain available on demand.'):
   z('在线资料每 ','Online checks every ')+cadence(state.minutes)+z(' 检查一次。','.')
  helper.textContent=state.saveFailed?z('设置未能保存。请检查本机目录权限。','Could not save. Check the local folder permissions.'):note
  for(const [id,row] of Object.entries(refs)){
   const x=state.source[id];if(!x)continue
   row.line.dataset.failed=String(!!(x.failed||x.unavailable))
   const isLocal=id==='contracts'
   const last=x.at?time(x.at):isLocal?(x.available?z('已读取','Loaded'):z('尚未读取','Not loaded')):z('内置资料','Bundled')
   const primary=state.current===id?z('检查中…','Checking…'):x.unavailable?z('暂不可用','Unavailable'):x.failed?z('保留原资料','Last valid copy'):last
   row.status.textContent=primary
   const parts=[isLocal?z('本机按需读取','Local only'):cadence(x.every)]
   if(id==='fuel'){
    parts.push('Star Citizen Wiki', x.build||'—', (x.count||0)+z(' 种船型',' hulls'))
    if(x.checkedAt&&!x.failed)parts.push(z('已检查 ','Checked ')+time(x.checkedAt))
   }else if(id==='arms'){
    if(x.count)parts.push(x.count+z(' 款武器',' weapons'))
    if(x.ships)parts.push(x.ships+z(' 款舰船',' ships'))
    const text={match:['与游戏同版','Build matches'],older:['低于游戏版本','Older than the game'],ahead:['高于游戏版本','Newer than the game'],unknown:['未比对游戏版本','Game build unknown']}
    if(text[x.comparison])parts.push(z(...text[x.comparison]))
   }else if(x.count)parts.push(x.count+z(' 条',' entries'))
   if(x.failed&&x.at)parts.push(last)
   row.note.textContent=parts.join(' · ')
   row.button.textContent=z('检查','Check')
   row.button.disabled=busy||!!x.unavailable
  }
 }
 let revision=0
 api.onReference?.(v=>{if(active&&v){revision++;state=v;paint()}})
 async function invoke(action,arg){
  if(!active||writing||action==='read'&&reading)return
  const rev=revision,read=action==='read'
  if(read)reading=true
  else{writing=true;paint()}
  try{
   const out=await api.referenceSync(action,arg)
   if(out&&active&&(!read||revision===rev)){state=out;revision++}
   if(active&&!read){
    if(!out||out.saveFailed)flash(z('资料设置未保存','Reference settings were not saved'))
    else if(action==='now'){
     const rows=arg==='all'?Object.entries(out.source).filter(([k])=>k!=='sites'||out.sites).map(([,v])=>v):[out.source[arg]]
     if(rows.some(q=>q?.failed||q?.unavailable)){details.open=true;flash(z('部分资料未更新，已保留可用版本。','Some sources failed. Valid copies were kept.'))}
     else flash(z('资料检查完毕','Reference check complete'))
    }
   }
  }catch{if(active&&!read)flash(z('暂时无法读取同步状态','Reference status unavailable'))}
  finally{if(read)reading=false;else writing=false;paint()}
 }
 return accepted=>{
  const changed=active!==!!accepted;active=!!accepted
  if(!active){root.hidden=true;return}
  if(changed||!state)void invoke('read')
  paint()
 }
}
