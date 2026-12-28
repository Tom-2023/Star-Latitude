import destinations from '../arrival-keys.json'

// Use the catalogue exactly as shipped. Destination IDs are not contiguous.
// The original Nyx I film is "nyx", not the "arrival-nyx" system tour.
const systems=destinations.filter(r=>r.tier==='system')
const locations=destinations.filter(r=>r.tier!=='system')
const bySystem=new Map(systems.map(r=>[r.system,r]))
const ports={
 'arrival-10':['十八区 · 里克纪念空港','Area18 · Riker Memorial Spaceport'],
 'arrival-11':['奥里森 · 奥古斯特顿洛空港','Orison · August Dunlow Spaceport'],
 'arrival-12':['洛维尔 · 特萨空港','Lorville · Teasa Spaceport'],
 'arrival-13':['新巴贝奇 · 星际空港','New Babbage Interstellar Spaceport · NBIS']
}
const make=(t,s)=>{const el=document.createElement(t);if(s)el.textContent=s;return el}
const button=s=>{const b=make('button',s);b.type='button';return b}
const norm=s=>s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'')
function choices(root,group,rows,z,change){
 const tools=make('div')
 tools.className='sl-arrival-tools'
 const reset=button(z('全选本组','Select all in group'))
 reset.onclick=()=>{
  for(const el of group.querySelectorAll('input[type=checkbox]'))el.checked=true
  save()
 }
 function save(){
  // Include unchecked items from every region, even with a search in progress.
  change('arrivalMuted',Array.from(root.querySelectorAll('input[type=checkbox]:not(:checked)'),el=>el.value))
 }
 const isSite=rows===locations
 const fields=new Map()
 for(const row of rows){
  const region=bySystem.get(row.system),key=isSite?row.system:'all'
  if(!fields.has(key)){
   const field=make('fieldset'),grid=make('div')
   if(isSite)field.append(make('legend',region?z(region.name_zh,region.name_en):row.system))
   field.append(grid);fields.set(key,{field,grid,items:[]})
  }
  const {grid,items}=fields.get(key)
  const label=make('label'),control=make('input'),name=make('span',z(row.name_zh,row.name_en))
  control.type='checkbox';control.value=row.key;control.dataset.scope=isSite?'arrivalAuto':'systemAuto'
  control.onchange=save
  const port=ports[row.key]
  if(port)name.append(make('small',z(...port)))
  label.append(control,name);grid.append(label)
  items.push({label,text:norm([row.name_zh,row.name_en,region?.name_zh,region?.name_en,...(port||[])].join(' '))})
 }
 if(isSite){
  const filter=make('input'),found=make('span')
  filter.type='search';filter.maxLength=80
  filter.ariaLabel=filter.placeholder=z('搜索地点或星系名称','Find a destination or system')
  found.setAttribute('role','status')
  filter.oninput=()=>{
   const term=norm(filter.value)
   let count=0
   for(const {field,items} of fields.values()){
    const before=count
    for(const {label,text} of items){
     label.hidden=!text.includes(term)
     if(!label.hidden)count++
    }
    field.hidden=count===before
   }
   found.textContent=!term?'':count?z(count+' 项',count+' found'):z('未找到地点','No matches')
   reset.hidden=!!term
  }
  tools.append(filter,found)
 }
 tools.append(reset)
 group.append(tools)
 for(const {field} of fields.values())group.append(field)
}
function build(root,z,change){
 const top=make('div'),title=make('h2',z('到达介绍自动播放','Arrival autoplay'))
 title.id='sl-arrival-title'
 root.setAttribute('aria-labelledby',title.id)
 top.className='sl-arrival-head'
 const phone=button();phone.id='sl-arrival-phone';phone.dataset.arrivalJump='phoneBriefings'
 top.append(title,phone)
 root.append(top,make('p',z('点组名查看清单。关闭一组会保留勾选，不影响其他组和手动重播。','Select a group to see its list. Switching it off keeps your choices and leaves other groups and manual replay available.')))
 root.append(make('p',z('副屏布局直接显示。用手机仪表盘看影片，请先开启手机自动播放。只有影片开始后，电脑才会播放旁白。','Panel layout shows films directly. The phone dashboard needs Mobile autoplay. The PC narrates only when a film starts.')))
 for(const [key,name,note,rows] of [
  ['systemAuto',z('三大星系','Star systems'),z('穿过星门时，播放对应星系的一分钟星图导览。','Play a one-minute map tour when you enter a new system.'),systems],
  ['arrivalAuto',z('空间站、空港与其他地点','Stations, spaceports and other destinations'),z('进入对应区域后，从星纬呼叫空管就会播放进场介绍，无需等待许可。只播放下方勾选的地点。四座主城的空港随所在行星一起设置。','Once in the area, contact ATC through Star Latitude to play the approach briefing. You don’t need to wait for clearance. Only selected destinations play automatically. Each city spaceport shares its planet’s setting.'),locations],
  ['nyxBriefing',z('尼克斯 I 行星','Nyx I · Planet'),z('仅在量子抵达尼克斯 I 时播放原版介绍。尼克斯星系导览在第一组单独设置。','The original film plays on quantum arrival at Nyx I. The Nyx system tour is in the first group.'),null]
 ]){
  const block=make('div'),control=make('md-switch'),details=make('details'),summary=make('summary')
  block.className='sl-arrival-group'
  control.id=key;control.ariaLabel=name
  control.addEventListener('change',()=>change(key,control.selected))
  summary.append(make('b',name),make('span'))
  details.append(summary,make('p',note))
  if(rows)choices(root,details,rows,z,change)
  block.append(details,control);root.append(block)
 }
}
export function arrivalPanel(state,z,change){
 const mount=document.querySelector('#alerts .aw-global')
 if(!mount)return
 let root=document.getElementById('sl-arrivals')
 if(!root){
  root=make('section');root.id='sl-arrivals'
  build(root,z,change);mount.after(root)
 }
 const muted=new Set(state.arrivalMuted||[]),status=[]
 for(const block of root.querySelectorAll('.sl-arrival-group')){
  const control=block.querySelector('md-switch'),on=state[control.id]!==false
  control.selected=on
  const labels=block.querySelectorAll('input[type=checkbox]')
  let count=0
  for(const el of labels){el.checked=!muted.has(el.value);if(el.checked)count++}
  const detail=labels.length?z('已选 ','Selected ')+count+' / '+labels.length:z('原版介绍','Original film')
  const value=on?z('开启','On'):z('关闭','Off')
  block.querySelector('summary span').textContent=detail+' · '+value
  status.push(control.ariaLabel+' '+value)
 }
 document.getElementById('sl-arrival-phone').textContent=z('手机自动播放','Mobile autoplay')+' · '+(state.phoneBriefings===true?z('开启','On'):z('关闭','Off'))+' ↗'
 document.getElementById('sl-arrival-status').textContent=status.join('　·　')

}
// Shared by the connection page and the local diagnostics. This maps fixed
// status codes only. Never interpolate location labels, device IDs or logs.
export function arrivalHint(state,r,z){
 const dashboard=r.units?.includes('phone'),panel=r.right||r.units?.includes('desktop')
 if(r.link==='demo')return [z('演示中','Demo'),z('退出演示后再测试到达介绍。','Leave the demo to test arrival films.')]
 if(!panel&&!dashboard)return [z('等待画面','No display'),z('接入副屏，或连接手机仪表盘并允许手机播放。没有画面时电脑也不播放旁白。','Connect a panel or enable films on a paired phone dashboard. No picture means no narration.')]
 if(!panel&&!state.phoneBriefings)return [z('手机影片未开启','Mobile films off'),z('在「副屏与动画」允许手机播放，或改用副屏布局。','Allow mobile films under Displays or use the panel layout.'),'phoneBriefings']
 if(r.arrival==='off')return [z('自动播放已关','Autoplay off'),z('检查对应分组和逐条勾选。仍可手动重播。','Check the group and its individual selections. Manual replay is still available.')]
 if(r.filmReady===false||r.arrival==='screen')return [z('等待画面','Waiting for display'),z('请将已配对的画面切回前台，确认仪表已有游戏数据。','Bring the paired display to the foreground and check that it shows live data.')]
 if(state.arrivalAuto===false&&state.systemAuto===false&&state.nyxBriefing===false)return [z('自动播放已关','Autoplay off'),z('请在音频设置中挑选要自动播放的组。','Choose an autoplay group in Audio settings.')]
 if(state.speechVolume===0)return [z('旁白已静音','Narration muted'),z('画面照常播放。请在音频设置调高语音播报总音量。','Video continues. Raise Master voice volume in Audio settings.')]
 if(state.audioEnabled===false||state.briefingVoice===false||state.briefingOutput==='off')return [z('旁白已静音','Narration muted'),z('可正常看画面。如需声音，请检查总开关和任务与地点旁白。','Video is still available. Check master audio and mission and arrival narration.')]
 if(state.briefingOutput==='phone'&&!dashboard)return [z('等待手机声源','No phone audio'),z('旁白设为手机。请接入手机仪表盘，或将声音改为游戏电脑。','Phone audio needs the dashboard layout. Connect one or choose Game PC.')]
 if(!r.live)return [z('等待遥测','No live data'),z('进入游戏后再检查显示状态。','Check display status again in the game.')]
 if(r.arrival==='atc-request')return [z('等待呼叫空管','Waiting for ATC request'),z('进入对应区域后，从星纬呼叫空管就会播放进场介绍，无需等待许可。','Once in the area, contact ATC through Star Latitude to play the approach briefing. You don’t need to wait for clearance.'),'arrivalAuto']
 if(r.arrival==='delay')return [z('等待开场','Starting soon'),z('地点标题结束约三秒后播放。','The film starts about three seconds after the title.')]
 if(r.arrival==='sent')return [z('已发送影片','Film requested'),z('有告警、正在播放其他影片或画面进入后台时可能跳过。可手动重播。','Alerts, another film or a hidden display can interrupt playback. You can replay manually.')]
 if(r.arrival==='recent')return [z('近期已发送','Recently sent'),z('同一地点短时间内不重复自动播放。','Repeated arrivals are temporarily suppressed.')]
 if(r.arrival==='unknown')return [z('未识别地点','No matching place'),z('正在等待可匹配的地点。选中星图目标不会触发播放。','Waiting for a recognized location. Selecting a map target does not start a film.')]
 return [z('等待抵达','Awaiting arrival'),z('抵达后自动播放。也可以说「伊森，打开当前地点介绍」。','After arrival, try “Eason, open the location introduction”.')]
}
