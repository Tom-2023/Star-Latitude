// Read-only guide. It never drags controls or clicks a vendor button.
export const dockHelpHTML=`<div id="dk-mira" hidden>
 <div class="dk-install"><b data-dt="妙联宝　/　找到星纬按键|Stream Dock　/　Find the action"></b>
  <p data-dt="先开 Stream Dock。点「打开目录并选中插件」，双击选中的文件安装。载入后，在妙联宝软件里拖放按键。|Open Stream Dock. Double-click the plugin file, wait for import, then drag the action in Stream Dock."></p>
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
  <p data-dt="右上选「按键」，搜索「星纬」。按住带麦克风图标的「星纬按键 · Key」，拖到妙联宝软件中间的虚拟键盘空格。每个要用的键各放一次。|Select Keys at top right and search for Star Latitude. Drag the microphone row named 星纬按键 · Key to the on-screen layout, one per empty slot you need."></p>
  <p data-dt="选中放好的键，在下方填星纬生成的六位配对码。同一设备本次只填一次。重启或满 12 小时后重配。|Select the key you placed. Enter the six-digit Star Latitude code below it once per device per session. Edit its function here."></p>
  <p class="dk-dials" data-dt="旋钮请切到「旋钮模式」，另拖「星纬旋钮 · Dial」。|For dials, switch to Knob Mode and drag 星纬旋钮 · Dial."></p></div></div>
 </div><div class="dk-check"><button type="button" class="hot" data-slide="toggle"></button><button type="button" class="secondary" data-dk="diagnose" data-dt="一键自检|Check setup"></button>
 <p id="dk-progress" aria-live="polite" data-dt="仅在本机查看安装、载入记录和配对状态。不会修改键位或上传日志。|Local check of install, load and pairing status. No layout changes or uploads."></p></div>
 <div class="dk-verdict" hidden><div class="dk-results"></div><p></p></div>
</div>`
const hints={
 old:['请先更新妙联宝，最低版本是 3.10.188.226。','Update Stream Dock to 3.10.188.226 or later.'],
 start:['先打开妙联宝，等主界面出来再检查。','Start Stream Dock, wait for the main window and check again.'],
 driver:['未检测到妙联宝。请先打开 Stream Dock。未安装可点上方①。','Open Stream Dock or choose ① above if it is not installed.'],
 wait:['妙联宝正在导入或忙碌。旧版可能要一分多钟，先别重复安装，稍后再检查。','The vendor app is busy. Older plugins may take over a minute. Wait before checking again.'],
 incomplete:['插件文件不完整。正在导入请先等候。若仍缺文件，点②重新安装。','Incomplete files. Wait for import to finish, then retry ② if needed.'],
 association:['未检测到 .sdPlugin 关联。先打开妙联宝，再从插件目录右键选「打开方式」并指定 StreamDock.exe。','No .sdPlugin file association found. Open Stream Dock. From the plugin folder use Open with and choose StreamDock.exe.'],
 bundle:['星纬安装包缺少插件。请核对 resources/decks 或重新安装完整版。','Missing bundled plugin. Check resources/decks or reinstall the full package.'],
 install:['已打开妙联宝，还没找到已安装的星纬动作。点②，等待导入结束后再检查。','Stream Dock is running. Choose ② and allow time for import, then recheck.'],
 restart:['文件在，暂未确认载入。等导入完成后，在托盘退出并重开妙联宝，再搜「星纬」。','Files found. After import, quit Stream Dock from its tray icon, restart and search for Star Latitude.'],
 started:['插件已启动，未读到本次载入确认。请在右上的「按键」中搜索「星纬」。','Plugin process found. Load not confirmed. Search Keys for Star Latitude.'],
 ready:['已确认载入。搜索「星纬」，拖好第一个键后再点上面的「生成配对码」。','Plugin loaded. Search Star Latitude and place one key, then request a code above.'],
 online:['已连上星纬。想修改功能，点下方键盘图中的按键。','Connected. Use the layout below to edit each function.'],
 unknown:['未取得自检结果。仍可在妙联宝「按键」中搜索「星纬」。','Could not determine status. You can still search Keys for Star Latitude.']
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
  area.querySelector('.dk-dials').hidden=!m.dials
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
  const got=d.phase&&d.phase!=='unknown',ok=z('已找到','Found'),na=z('未确认','Unknown')
  const stages=[
   [z('星纬安装包','Bundled plugin'),typeof d.bundle!=='boolean'?na:d.bundle?ok:z('缺文件','Missing'),d.bundle],
   ['Stream Dock',d.running?d.app||z('运行中','Running'):got?z('未运行','Not running'):na,d.running&&!['old','wait'].includes(d.stage)],
   [z('插件文件','Plugin files'),d.phase==='installed'?d.plugin||ok:d.phase==='installing'?z('导入中','Importing'):d.phase==='incomplete'?z('不完整','Incomplete'):got?z('未找到','Not found'):na,d.phase==='installed'],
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
 ['双击安装','Double-click to install','双击选中的 .sdPlugin，等妙联宝响应。已经载入就跳过。不要把安装文件拖到按键上。','Double-click the selected .sdPlugin and wait. Skip this if loaded. Do not drag the installer to a key.'],
 ['右上搜索','Use the search bar','回到妙联宝，右上选「按键」，搜「星纬」，展开「星纬 · Star Latitude」。','In Stream Dock select Keys at top right, search Star Latitude and expand its category.'],
 ['拖到软件里的虚拟键盘','Drag to the on-screen grid','在妙联宝软件里，按住右侧带麦克风图标的「星纬按键 · Key」，拖到中间虚拟键盘的空格再松手。','In the Stream Dock app, drag the microphone row 星纬按键 · Key from the right to an empty key on the on-screen grid.'],
 ['填写配对码','Enter the code','在星纬生成配对码。回到妙联宝软件，点刚放的虚拟键，在下方填六位数字。配对成功后，按实体键试用。','Get a code in Star Latitude. Select the key in Stream Dock and enter the six digits below. After pairing, test the physical key.'],
 ['旋钮与功能','Dials and bindings','在妙联宝软件的「旋钮模式」里拖入「星纬旋钮 · Dial」。回星纬选位置、改功能，再保存。底行两端翻页。','Drag 星纬旋钮 · Dial in Knob Mode. After pairing, edit and save the positions in Star Latitude. The bottom corners turn pages.']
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
