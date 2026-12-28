// Read-only guide. It never drags controls or clicks a vendor button.
export const dockHelpHTML=`<div id="dk-mira" hidden>
 <div class="dk-install"><b data-dt="妙联宝　/　找到星纬按键|Stream Dock　/　Find the action"></b>
  <p data-dt="启动妙联宝，再点下方按钮。双击选中的 .sdPlugin。另一份 .streamDeckPlugin 是 Elgato 用的。|Start Stream Dock. Use the button below and double-click the selected .sdPlugin. The .streamDeckPlugin file is for Elgato."></p>
  <button type="button" class="secondary" data-dk="revealDock" data-dt="打开目录并选中插件 ↗|Show plugin in folder ↗"></button>
  <code>com.starlatitude.streamdock.sdPlugin</code>
  <button type="button" data-dk="closeHelp" class="quiet" data-dt="收起|Hide"></button>
 </div>
 <div class="dk-lesson"><div class="dk-slides" hidden><div><small class="dk-stepno"></small><b></b></div><p></p>
  <nav class="dk-tools"><button type="button" class="quiet" data-slide="back" data-dt="上一步|Back"></button>
   <button type="button" class="secondary" data-slide="play"></button>
   <button type="button" class="quiet" data-slide="next" data-dt="下一步|Next"></button>
  </nav></div>
 <div class="dk-way"><div class="dk-screen" aria-hidden="true">
  <div class="dk-win-name" data-dt="妙联宝软件　·　虚拟键盘|Stream Dock　·　On-screen keys"></div><div class="dk-fake"><small data-window-name></small>
  <div class="dk-file"><i>▰</i> resources　›　decks<strong>com.starlatitude.streamdock.sdPlugin</strong><span>com.starlatitude.streamdeck.streamDeckPlugin</span></div>
  <div class="dk-pair"><span>星纬按键 · Key</span><b data-dt="配对码　　● ● ● ● ● ●|Pairing code　● ● ● ● ● ●"></b></div>
  <div class="dk-turn"><strong>◉　 星纬旋钮 · Dial</strong><span>◯　 ◯　 ◯　 ◯</span></div>
  </div>
  <div class="dk-draw"><b data-dt="③ 虚拟键盘空位|③ Free slot"></b><div class="dk-keys-ghost"></div></div>
  <div class="dk-slide"><svg viewBox="0 0 90 42" aria-hidden="true"><path d="M85 12C60 12 55 30 12 30L24 20M12 30L25 38" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3"/></svg><i>✦</i></div>
  <div class="dk-acts"><b data-dt="① 按键　⌕ 星纬|① Keys　⌕ Star Latitude"></b><div>⌄　星纬 · Star Latitude</div>
   <strong><svg width="17" height="19" viewBox="0 0 18 20" aria-hidden="true"><path d="M6 5a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0ZM3 8v1a6 6 0 0 0 12 0V8M9 15v3m-3 0h6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>② 星纬按键 · Key</strong>
  </div></div>
  <div class="dk-how"><b data-dt="在妙联宝 Stream Dock 里操作|In the Stream Dock app"></b>
  <p data-dt="首次安装时，点妙联宝右上的「按键」，搜「星纬」。把带麦克风图标的「星纬按键 · Key」拖到软件中间的虚拟键盘空格。已有星纬键不用重拖。|For new keys, search for Star Latitude under Keys in Stream Dock. Drag 星纬按键 · Key to an empty on-screen slot. Keep existing keys in place."></p>
  <p data-dt="重配时在星纬点「生成配对码」，在妙联宝软件点本台任一星纬键，在下方输入六位数字。每台单独配对，重启或满 12 小时后重配。|To pair again, get a new code in Star Latitude. Select an existing Star Latitude key in Stream Dock and enter the six digits below it. Pair each device again after restart or 12 hours."></p>
  <p class="dk-dials" data-dt="旋钮请切到「旋钮模式」，另拖「星纬旋钮 · Dial」。|For dials, switch to Knob Mode and drag 星纬旋钮 · Dial."></p></div></div>
 </div><div class="dk-check"><button type="button" class="hot" data-slide="toggle"></button><button type="button" class="secondary" data-dk="diagnose" data-dt="一键自检|Check setup"></button>
 <p id="dk-progress" aria-live="polite" data-dt="仅在本机查看安装、载入记录和配对状态。不会修改键位或上传日志。|Local check of install, load and pairing status. No layout changes or uploads."></p></div>
 <div class="dk-verdict" hidden><div class="dk-results"></div><p></p></div>
</div>`
const hints={
 update:['检测到旧插件。先打开妙联宝，双击本版 .sdPlugin 更新到 1.0.5。等导入结束，在托盘退出并重开妙联宝，再用原来的星纬键重配。','Older plugin detected. Open Stream Dock and double-click this release’s .sdPlugin to install 1.0.5. Once imported, quit Stream Dock from the tray, reopen it and pair an existing key.'],
 old:['请先更新妙联宝，最低版本是 3.10.188.226。','Update Stream Dock to 3.10.188.226 or later.'],
 start:['先打开妙联宝，等主界面出来再检查。','Start Stream Dock, wait for the main window and check again.'],
 driver:['未检测到妙联宝。请先打开 Stream Dock。未安装可点上方①。','Open Stream Dock or choose ① above if it is not installed.'],
 wait:['妙联宝正在导入或忙碌。旧版可能要一分多钟，先别重复安装，稍后再检查。','The vendor app is busy. Older plugins may take over a minute. Wait before checking again.'],
 incomplete:['插件文件不完整。正在导入请先等候。若仍缺文件，点②重新安装。','Incomplete files. Wait for import to finish, then retry ② if needed.'],
 association:['未检测到 .sdPlugin 关联。先打开妙联宝，再从插件目录右键选「打开方式」并指定 StreamDock.exe。','No .sdPlugin file association found. Open Stream Dock. From the plugin folder use Open with and choose StreamDock.exe.'],
 bundle:['请回到新版星纬所在文件夹，查找 resources/decks/com.starlatitude.streamdock.sdPlugin。缺文件时请重新解压完整 Windows 包。','Look for resources/decks/com.starlatitude.streamdock.sdPlugin beside the new Star Latitude executable. If missing, extract the full Windows package again.'],
 install:['已打开妙联宝，还没找到已安装的星纬动作。点②，等待导入结束后再检查。','Stream Dock is running. Choose ② and allow time for import, then recheck.'],
 restart:['文件在，暂未确认载入。等导入完成后，在托盘退出并重开妙联宝，再搜「星纬」。','Files found. After import, quit Stream Dock from its tray icon, restart and search for Star Latitude.'],
 started:['插件已启动，未读到本次载入确认。请在右上的「按键」中搜索「星纬」。','Plugin process found. Load not confirmed. Search Keys for Star Latitude.'],
 ready:['已载入。点「生成配对码」，选妙联宝里现有的星纬键填码。没放过键再搜「星纬」添加。','Plugin loaded. Get a code and enter it on an existing Star Latitude key. Search Keys to place one if needed.'],
 online:['已连上星纬。想修改功能，点下方键盘图中的按键。','Connected. Use the layout below to edit each function.'],
 unknown:['未取得自检结果。仍可在妙联宝「按键」中搜索「星纬」。','Could not determine status. You can still search Keys for Star Latitude.']
}
// A working connection can still be using the 0.5.2 plugin. Only a
// confirmed older manifest needs an update. Do not guess unknown versions.
function olderDock(plugin){
 if(!/^\d+(?:\.\d+){1,3}$/.test(plugin||''))return false
 const [a,b,c=0]=plugin.split('.').map(Number)
 return a<1||a===1&&b===0&&c<5
}
export function dockHelp(root,api,z){
 const area=root.querySelector('#dk-mira'),status=area.querySelector('#dk-progress'),run=area.querySelector('button'),
  report=area.querySelector('.dk-verdict'),cells=area.querySelector('.dk-results')
 const tour=miniGuide(area,z)
 let seq=0
 function show(on,m){
  ++seq
  tour.reset(m)
  area.hidden=!on
  run.disabled=false
  report.hidden=true
  status.textContent=z(...status.dataset.dt.split('|'))
  if(!on||!m)return
  const dials=area.querySelector('.dk-dials')
  dials.hidden=!m.dials
  dials.textContent=m.id==='n4pro'?z('N4 Pro 底部只显示方块时，先更新插件，在妙联宝「旋钮模式」确认四格都放了「星纬旋钮」。上下行反了，回星纬选中本台，点「上下行互换」。','N4 Pro showing squares? Update the plugin and check all four strip slots for Star Latitude Dial in Knob Mode. For inverted rows, select this device in Keypads and use Swap rows.'):z(...dials.dataset.dt.split('|'))
  const grid=area.querySelector('.dk-keys-ghost')
  grid.style.setProperty('--keys',m.cols)
  grid.replaceChildren(...Array.from({length:m.cols*m.rows},()=>document.createElement('i')))
  grid.children[Math.max(0,Math.ceil(m.rows/2)*m.cols-1)].className='dk-target'
 }
 async function check(){
  const i=++seq
  run.disabled=true
  report.hidden=true
  status.textContent=z('正在本机核对妙联宝与星纬插件…','Checking Stream Dock and Star Latitude…')
  let d={}
  try{const res=await api.deck('checkDock');if(res?.ok&&res.check)d=res.check}catch{}
  if(i!==seq)return
  run.disabled=false
  const older=d.phase==='installed'&&olderDock(d.plugin)
  if(older&&!['old','wait'].includes(d.stage))d={...d,stage:d.bundle===false?'bundle':'update'}
  const got=d.phase&&d.phase!=='unknown',ok=z('已找到','Found'),na=z('未确认','Unknown')
  const stages=[
   [z('星纬安装包','Bundled plugin'),typeof d.bundle!=='boolean'?na:d.bundle?'1.0.5':z('缺文件','Missing'),d.bundle],
   ['Stream Dock',d.running?d.app||z('运行中','Running'):got?z('未运行','Not running'):na,d.running&&!['old','wait'].includes(d.stage)],
   [z('插件文件','Plugin files'),d.phase==='installed'?d.plugin||ok:d.phase==='installing'?z('导入中','Importing'):d.phase==='incomplete'?z('不完整','Incomplete'):got?z('未找到','Not found'):na,d.phase==='installed'&&!older],
   [z('厂商载入','Loaded'),d.loaded?z('已载入','Yes'):na,d.loaded],
   [z('星纬配对','Paired'),d.linked==='online'?z('在线','Online'):d.linked==='offline'?z('已离线','Offline'):d.linked==='none'?z('未配对','Not paired'):na,d.linked==='online']
  ]
  cells.replaceChildren(...stages.map(([label,v,yes])=>{
   const cell=document.createElement('div'),result=document.createElement('b')
   result.textContent=v;cell.dataset.ok=String(!!yes);cell.append(label,result)
   return cell
  }))
  report.querySelector('p').textContent=z(...(hints[d.stage]||hints.unknown))
  status.textContent=got?z('本次自检完成。状态变动后可再检查。','Snapshot complete. Recheck after changes.'):z('未能确认全部状态','Status unavailable')
  report.hidden=false
  return d
 }
 return {show,check,start:tour.start}
}
const steps=[
 ['打开文件夹','Open the folder','先启动妙联宝。点「打开目录并选中插件」，也能直接说「伊森，打开插件目录」。','Start Stream Dock. Select Show plugin in folder or ask Eason to open the plugin folder.'],
 ['安装或更新','Install or update','从 0.5.2 升级也要双击 .sdPlugin，更新到 1.0.5。请等导入完成，原来的星纬键不用重拖。','Upgrading from 0.5.2? Double-click .sdPlugin to install 1.0.5. Wait for the import. Keep existing keys in place.'],
 ['右上搜索','Use the search bar','回到妙联宝，右上选「按键」，搜「星纬」，展开「星纬 · Star Latitude」。','In Stream Dock select Keys at top right, search Star Latitude and expand its category.'],
 ['拖到软件里的虚拟键盘','Drag to the on-screen grid','只在空位添加新键。把带麦克风图标的「星纬按键 · Key」拖到妙联宝软件中间的虚拟键盘上。','For new keys only, drag the microphone row 星纬按键 · Key onto an empty slot in the Stream Dock app.'],
 ['填写配对码','Enter the code','在星纬点「生成配对码」。回妙联宝软件，选本台任一星纬键，在下方填六位数字。每台单独配对。','Get a new code in Star Latitude. Select any Star Latitude key in Stream Dock and enter the six digits below. Pair each device separately.'],
 ['旋钮与功能','Dials and bindings','切到「旋钮模式」，给空白分区放上「星纬旋钮 · Dial」。回星纬选本台调整布局。N4 Pro 可用最右旋钮翻页。','In Knob Mode, add 星纬旋钮 · Dial to empty sections. Edit this device in Star Latitude. On N4 Pro, turn the rightmost dial to change pages.']
]
function miniGuide(area,z){
 const slide=area.querySelector('.dk-slides'),toggle=area.querySelector('[data-slide=toggle]'),play=slide.querySelector('[data-slide=play]'),
  next=slide.querySelector('[data-slide=next]'),back=slide.querySelector('[data-slide=back]'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let i=0,max=6,timer=0,auto=false
 const stage=area.querySelector('.dk-screen')
 // Measure in element coordinates, so a 5x2 N4 Pro and a 3x5 emulator
 // both finish on the designated cell at any zoom level.
 function lineUp(){
  if(reduced.matches||!stage.getClientRects().length)return
  const icon=stage.querySelector('.dk-acts strong'),cap=stage.querySelector('.dk-target')
  if(!cap||!icon)return
  const rect=stage.getBoundingClientRect()
  for(const [target,index] of [[icon,0],[cap,1]]){
   const t=target.getBoundingClientRect()
   const x=(t.left+t.width/2-rect.left)*stage.offsetWidth/rect.width
   const y=(t.top+t.height/2-rect.top)*stage.offsetHeight/rect.height
   stage.style.setProperty('--dx'+index,x+'px')
   stage.style.setProperty('--dy'+index,y+'px')
  }
 }
 new ResizeObserver(lineUp).observe(stage)
 function stop(){
  clearTimeout(timer);timer=0;auto=false
  play.textContent=i===max-1?z('重播','Replay'):z('播放','Play')
 }
 function hide(){
  stop();i=0;slide.hidden=true
  toggle.setAttribute('aria-expanded','false')
  toggle.textContent=z('看操作演示','Watch steps')
  area.removeAttribute('data-step')
 }
 function draw(){
  clearTimeout(timer)
  area.dataset.step=String(i)
  stage.querySelector('[data-window-name]').textContent=i<2?z('资源管理器　·　插件目录','File Explorer　·　Plugins'):i===4?z('妙联宝软件　·　按键属性','Stream Dock　·　Key settings'):z('妙联宝软件　·　旋钮模式','Stream Dock　·　Knob Mode')
  lineUp()
  if(!reduced.matches){
   const target=i<=1?stage.querySelector('.dk-file'):i===4?stage.querySelector('.dk-pair'):i===5?stage.querySelector('.dk-turn'):stage.querySelector('.dk-acts')
   if(i!==1&&i!==3)target.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
  }
  slide.querySelector('.dk-stepno').textContent='0'+(i+1)+' / 0'+max
  const [name,en,info,hint]=steps[i]
  slide.querySelector('b').textContent=z(name,en)
  slide.querySelector('p').textContent=z(info,hint)
  back.disabled=i===0;next.disabled=i===max-1
  if(i===max-1){stop();return}
  play.textContent=auto?z('暂停','Pause'):z('播放','Play')
  if(auto)timer=setTimeout(()=>{
   if(area.hidden||!area.getClientRects().length||document.hidden){stop();return}
   i++;draw()
  },3700)
 }
 const start=()=>{
  i=0;auto=!reduced.matches;slide.hidden=false
  toggle.setAttribute('aria-expanded','true')
  toggle.textContent=z('结束演示','End steps')
  draw()
 }
 toggle.onclick=()=>slide.hidden?start():hide()
 play.onclick=()=>{if(i===max-1)i=0;auto=!auto;draw()}
 back.onclick=()=>{stop();i=Math.max(i-1,0);draw()}
 next.onclick=()=>{stop();i=Math.min(i+1,max-1);draw()}
 return {reset:m=>{hide();max=m?.dials?6:5},start}
}
