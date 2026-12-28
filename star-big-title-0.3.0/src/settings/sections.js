// One list for the rail and for local search. Entries identify a section,
// an actual page or a named target on that page, never an arbitrary selector.
const anchors={
 reports:[
  ['summary','报告概览','Overview','概况 简洁版 余额 钱包 饱食 首次登录 金额 保存图片 分享报告 航签 今日航签 本地 转到手机 summary wallet share report save image daily draw send to phone'],
  ['detail','详细记录','Flight details','合约 奖励 收支 事件 血量 饮水 导弹 人物 受伤 明细 统计 health contracts'],
  ['atlas','航程回顾','Journey','舰船 星图 航图 分享航图 保存航图 横版 竖版 横屏 竖屏 中英双语 跟随界面 航线 途经 地图 站点统计 取船 足迹 出港 操作习惯 动图 语音次数 map route chart share chart save chart gif portrait landscape bilingual match app'],
  ['history','所有记录','History','上次 选择日期 过去 年 history sessions'],
  ['storage','记录设置','Retention','存放 保留 删除 保存 期限 retention']
 ],
 connect:[
  ['game','游戏连接','Game link','口令 访问 连接 遥测 密码 断开 游戏遥测 调试信息 帧率 延迟 Game Telemetry Actions Debug Info FPS ping Local Only secret','.connect-card'],
  ['pair','设备配对','Pair devices','平板 手机扫码 副屏 电脑 连接 二维码 安卓 手机 仪表盘 pairing QR phone','.outputs'],
  ['recorder','录屏与回放','Record & replay','录制 回看 事件 切点 回放 关键帧 记录 obs clip','#sl-rec'],
  ['run','启动选项','Startup','随开机 自启动 启动时间 热键 运行 boot','.boot-quick'],
  ['ledger','账户与日志','Wallet & logs','auec 钱包 余额 提交日志 日志 记录 导出 wallet log','.footnote']
 ],
 decks:[
  ['model','设备与型号','Device model','识别 设备型号 选择 手动 键盘 连接 预设 别名 多台 改名 本台 presets aliases multiple keypads 妙联宝 streamdeck stream dock elgato','.dk-pickers'],
  ['layout','按键布局','Layout','布局 页数 预览 控制台 页数 旋钮 面板','.dk-stage'],
  ['assign','功能分配','Assign keys','功能 图标 自定义 映射 快捷键 绑定 按键','.dk-assign'],
  ['dials','旋钮与条屏','Dials & strip','转动 旋转 条状屏 旋钮 音量 N4 Pro','#dk-knobs'],
  ['install','连接教程','Get connected','下载 安装 配对 导入 插件 教程 插入 驱动','.dk-bind details']
 ],
 voice:[
  ['ask','问伊森','Ask Eason','问题 提问 查找 查询 询问 帮我 帮助 口语 ask Eason 伊森 医生','#vc-ask'],
  ['input','麦克风与试麦','Microphone','手机收音 音频输入 试麦 麦克风测试 麦格 mic input record','.vc-input'],
  ['wake','唤醒与快捷键','Activation','唤醒词 等待时长 待机时间 等待时间 键盘 组合键 语音控制 开启 关闭 说话 key shortcut listening time duration timeout','.vc-methods'],
  ['speech','语音播放','Voice output','PV 配音 声音 语音 播放 驾驶员 舰长 讲解 导览 任务简报 phone output','#vc-routing'],
  ['phrases','口令查询','Commands','语音 匹配 支持 关键词 口令 试匹配 命令 示例 模糊 指令 交替射击 开关起落架 commands','.vc-examples']
 ]
}
const aliases={
 calibration:'显示校准 屏幕 颜色 文字 小字 对比度 明暗 亮度 冷暖 色温 背景 色调 手机仪表 副屏 主程序 display calibration text contrast brightness temperature tint background',
 alerts:'到达介绍自动播放 地点自动播放 地点介绍 地点PV 空间站自动播放 空港自动播放 星系介绍 星系自动播放 三大星系 尼克斯一 尼克斯 I 斯坦顿 派罗 地点清单 空管进场介绍 空管申请 呼叫空管 atc approach briefings arrival autoplay station introductions spaceports locations system introductions star systems nyx i nyx one stanton pyro 警报 音量 预警 低高度 拉起 故障 导弹 雷达 告警 提示音 配音 音效 撤离 播放 自选广播 到账 aUEC 护盾 船体 低血 受损 开船 铜铃 伊森声线 量子音乐 volume audio music shields hull receipt voice',
 titles:'到达 大字 提醒 地名 字幕 地点 title',
 displays:'驾驶员快捷键 独立引擎 主电源 巡航 引擎模式 NAV SCM engines power 仪表 副屏 导览 动画任务 作战简报 PV 动效 显示 影片 出场 欢迎语 登舰 手机动画',
 decks:'妙联宝 实体键盘 导台 旋钮 控制台 硬件 stream deck keypad',
 guide:'操作 使用说明 功能 教程 help feature',
 setup:'苹果 安卓 苹果手机 ipad iphone android ios 鸿蒙 harmony mac windows 教程 操作 连接指南 扫码 首次',
 diagnose:'黑屏 防火墙 故障 解决 修复 掉线 无法 wifi 诊断 排查 troubleshooting',
 compatibility:'系统 机型 尺寸 比例 折叠屏 手机 兼容 支持 devices compatibility',
 credits:'开源 数据来源 署名 名单 许可 credits'
}
const compact=s=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'')
export function railNavigation({sections,nav,z,getScene,go,move}){
 const rail=document.getElementById('rail'),root=document.getElementById('pages')
 const tabs=document.getElementById('section-tabs'),workspace=document.getElementById('workspace')
 const trigger=document.getElementById('sl-find'),field=document.getElementById('sl-query')
 const parents={preferences:['titles','displays','calibration','alerts'],help:['guide','setup','diagnose','compatibility','credits']}
 const last={preferences:'displays',help:'guide'}
 const parentOf=id=>Object.keys(parents).find(x=>parents[x].includes(id))||id
 const ask=id=>last[id]||id
 const name=row=>z(row[1],row[2])
 let current='',expanded='',rows=[],jump='',layout='',animation,activeTimer
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
 function translate(){
  root.replaceChildren()
  rows=[];layout=''
  for(const [k,cn,en,tag,path]of sections){
   const b=document.createElement('button');b.type='button';b.dataset.page=k
   b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg><span></span><i aria-hidden="true"></i>'
   b.querySelector('span').textContent=z(cn,en)
   b.setAttribute('aria-expanded','false')
   root.append(b)
   const targets=anchors[k]||parents[k].map(key=>{
    const n=nav.find(a=>a[0]===key)
    return [key,n[1],n[2],aliases[key]||'']
   })
   for(const [key,c,e,a,sel] of targets)rows.push({parent:k,page:anchors[k]?k:key,key,sel,title:z(c,e),find:compact([cn,en,c,e,a].join('|'))})
  }
  trigger.title=trigger.ariaLabel=z('搜索设置与功能　Ctrl + F','Find a setting or feature   Ctrl + F')
  field.placeholder=z('搜索功能','Search')
  field.ariaLabel=trigger.ariaLabel
  if(!field.hidden)search()
 }
 const buttonFor=key=>root.querySelector(':scope > [data-page="'+key+'"]')
 const create=(row,found=false)=>{
  const b=document.createElement('button')
  b.type='button';b.dataset.jump=row.key
  if(row.key===row.page)b.dataset.page=row.key
  if(found){
   const d=document.createElement('small')
   d.textContent=name(sections.find(r=>r[0]===row.parent));b.append(d)
  }
  const t=document.createElement('span');t.textContent=row.title;b.append(t);return b
 }
 function render(id,animate=false){
  const parent=parentOf(id)
  current=parent
  if(parents[parent])last[parent]=id
  if(expanded&&parent!==expanded)expanded=parent
  const open=expanded===parent
  const btn=buttonFor(parent)
  if(!btn)return 0
  for(const b of root.querySelectorAll(':scope > [data-page]')){
   const on=parent===b.dataset.page
   b.setAttribute('aria-current',String(on))
   b.setAttribute('aria-expanded',String(on&&open))
   if(on)b.setAttribute('aria-controls','section-tabs');else b.removeAttribute('aria-controls')
  }
  if(layout!==parent){
   animation?.cancel();layout=parent;btn.after(tabs)
   tabs.ariaLabel=name(sections.find(r=>r[0]===parent))
   tabs.replaceChildren(...rows.filter(v=>v.parent===parent).map(v=>create(v)))
   if(parent==='help'){
    const replay=document.createElement('button')
    replay.type='button';replay.dataset.tourReplay='yes'
    replay.setAttribute('aria-haspopup','dialog')
    const label=document.createElement('span')
    label.textContent=z('回放操作演示','Replay tour')
    replay.append(label);tabs.insertBefore(replay,tabs.children[1]||null)
   }
  }
  if(parent==='decks'){
   const dials=tabs.querySelector('[data-jump=dials]')
   if(dials)dials.hidden=!document.querySelector('#dk-knobs button')
  }
  for(const b of tabs.children)b.setAttribute('aria-current',String(b.dataset.jump===(id===parent?(jump||anchors[id]?.[0][0]):id)))
  animation?.cancel()
  if(animate&&!reduced()&&(!tabs.hidden||open)){
   tabs.hidden=false
   const h=tabs.scrollHeight,from={height:'0px',opacity:0,transform:'translateY(-5px)'},to={height:h+'px',opacity:1,transform:'none'}
   animation=tabs.animate(open?[from,to]:[to,from],{duration:open?310:205,easing:'cubic-bezier(.21,.76,.19,1)'})
   animation.onfinish=()=>{tabs.hidden=!open;move(parent)}
  }else tabs.hidden=!open
  move(parent)
  if(open&&animate)requestAnimationFrame(()=>{
   const a=btn.getBoundingClientRect(),b=rail.getBoundingClientRect()
   if(a.top<b.top+4||a.bottom+tabs.scrollHeight>b.bottom-4)rail.scrollTo({top:rail.scrollTop+a.top-b.top-14,behavior:reduced()?'instant':'smooth'})
  })
  return sections.findIndex(r=>r[0]===parent)
 }
 function reveal(row){
  showSearch(false);jump=row.key;expanded=row.parent
  const changed=getScene()!==row.page
  if(changed)go(row.page)
  else render(row.page)
  if(row.page==='reports'){
   document.getElementById('reports').dispatchEvent(new CustomEvent('sl-report-view',{detail:row.key}))
   return
  }
  if(!row.sel){workspace.scrollTop=0;return}
  const slot=document.querySelector('#'+row.page+' '+row.sel)
  if(!slot)return
  const anchor=slot.closest('details')
  if(anchor)anchor.open=true
  clearTimeout(activeTimer)
  activeTimer=setTimeout(()=>{
   if(!slot.isConnected||getScene()!==row.page)return
   const box=slot.getBoundingClientRect(),host=workspace.getBoundingClientRect()
   workspace.scrollTo({top:workspace.scrollTop+box.top-host.top-20,behavior:reduced()?'instant':'smooth'})
   if(!reduced())slot.animate([{outline:'2px solid transparent'},{outline:'2px solid var(--teal)',offset:.34},{outline:'2px solid transparent'}],{duration:920})
   if(row.key==='ask')slot.querySelector('input')?.focus({preventScroll:true})
  },changed?185:0)
 }
 function pick(b){
  if(b.dataset.jump){
   if(b.dataset.jump==='standby'){reveal({key:'displays',parent:'preferences',page:'displays',sel:'#sl-standby'});return true}
   const row=rows.find(v=>v.key===b.dataset.jump);if(row)reveal(row)
   return true
  }
  if(b.parentElement!==root||!b.dataset.page)return false
  showSearch(false)
  const key=b.dataset.page,was=current===key
  expanded=was&&expanded===key?'':key
  if(!was){jump='';go(ask(key))}
  render(getScene(),true)
  return true
 }
 document.getElementById('reports')?.addEventListener('sl-report-selected',e=>{
  if(getScene()!=='reports'||!anchors.reports.some(v=>v[0]===e.detail))return
  jump=e.detail
  for(const b of tabs.children)b.setAttribute('aria-current',String(b.dataset.jump===jump))
 })
 const knobs=document.getElementById('dk-knobs')
 if(knobs)new MutationObserver(()=>{
   const item=tabs.querySelector('[data-jump=dials]')
   if(item)item.hidden=!knobs.querySelector('button')
 }).observe(knobs,{childList:true})
 const results=document.getElementById('sl-results')
 function search(){
  const standby={key:'standby',parent:'preferences',page:'displays',sel:'#sl-standby',title:z('待机画面','Standby screen'),find:compact('待机画面 性能监测 硬件监控 内存 显存 功耗 电脑性能 GPU CPU 待机背景 待机视频 壁纸 图片轮播 待机简讯 standby screen background slideshow wallpapers video hardware monitor PC performance RAM VRAM power')}
  const term=compact(field.value),list=term?[standby,...rows].filter(it=>it.find.includes(term)).sort((a,b)=>Number(compact(b.title).includes(term))-Number(compact(a.title).includes(term))):[]
  results.replaceChildren(...list.map(v=>create(v,true)))
  if(term&&!list.length)results.textContent=z('未找到相关选项','No matches')
  rail.classList.toggle("sl-finding",!!term)
  results.hidden=!term;root.hidden=!!term
  if(!term)move(current)
 }
 function showSearch(open){
  if(!open){field.value='';search()}
  if(open){rail.scrollTop=0;field.focus();field.select()}
  else move(current)
 }
 field.addEventListener('input',search)
 field.onkeydown=e=>{
  if(e.key==='Enter')results.querySelector('button')?.click()
  if(e.key==='ArrowDown')results.querySelector('button')?.focus()
 }
 trigger.onclick=()=>showSearch(true)
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();showSearch(true)}
  if(e.key==='Escape'&&(field.value||document.activeElement===field||results.contains(document.activeElement))){showSearch(false);field.blur()}
 })
 // Voice navigation uses the exact rail rows and existing report shortcuts.
 // Do not construct DOM selectors from speech or imitate clicks on controls.
 function visit(key){
  const extras=['latest','day','three','week','month','draw']
  if(extras.includes(key)){
   const selected=tabs.querySelector('[aria-current=true]')?.dataset.jump
   expanded='reports';jump=selected==='detail'?'detail':'summary'
   if(getScene()!=='reports')go('reports')
   else render('reports')
   document.getElementById('reports').dispatchEvent(new CustomEvent('sl-report-view',{detail:key}))
   return true
  }
  const target=rows.find(v=>v.key===key)
  if(target){
   if(key==='dials'&&!document.querySelector('#dk-knobs button')){
    reveal(rows.find(v=>v.key==='model'));return false
   }
   reveal(target)
  }else{
   if(!sections.some(r=>r[0]===key))return false
   showSearch(false);expanded=key;jump=''
   go(ask(key))
  }
  return true
 }
 // Read-only, localised route titles for the no-action orientation preview.
 const outline=()=>rows.map(({parent,key,title})=>({parent,key,title}))
 return {render,pick,translate,ask,visit,outline}
}
