import {dockHelp,dockHelpHTML} from './deck-help.js'
import {initPresets,followStates,validPresetName,replaceOptions} from './deck-presets.js'
import {initGallery} from './deck-gallery.js'
import layout from '../deck-model.js'
import stripArt from '../../../devices/decks/n4-strip.cjs'
import readouts from '../../../devices/decks/readouts.cjs'
import graphics from '../../../devices/decks/brand-art.cjs'

const {models,labels,descriptions,actions,turns,defaultProfile,deckModel,locked}=layout
// Same Chinese maker labels as the live cockpit. Keep the English brand
// alongside the label when matching the preview to a physical panel.
const feedback={"OK":["游戏已接收，请看回传状态","Game accepted. Check the actual state."],
 "OPENED":["已在仪表打开","Opened on the display"],
 "UNCHANGED":["已是当前状态","Already in this state"],
 "VIEW_BLOCKED":["当前画面忙或正在编辑，请先完成操作","View busy. Finish editing or close the active panel."],
 "VIEW_UNAVAILABLE":["当前没有可用画面或资料","View or data unavailable"],
 "NO_DISPLAY":["请先打开电脑副屏或连接手机仪表","Open a second display or connect a phone first"],
 "MAP_INACTIVE":["游戏当前没有启用这组操作","Action map inactive in game"],
 "FILTERED":["游戏暂时拦截了这项操作","Filtered by the game"],
 "RATE_LIMITED":["按键过快，稍后再按","Pressed too quickly. Try again shortly."],
 "UNKNOWN_ACTION":["游戏未识别此操作","Unknown action in game"],
 "HOLD_NOT_ALLOWED":["该操作不支持长按","Hold not supported"],
 "FAILED":["操作未执行，请检查游戏状态","Not executed. Check the game."],
 "UNAVAILABLE":["暂不可用，请检查遥测与当前席位","Check telemetry and seat"],
 "STALE":["遥测已过期，请等待读数刷新","Stale telemetry. Wait for fresh data."],
 "OFFLINE":["请先连接游戏遥测","Connect game telemetry first"],
 "LOCKED":["游戏操作已锁定，请检查遥测操作权限","Controls locked. Check telemetry permissions."],
 "MENU":["请先关闭游戏菜单","Close the game menu first"],
 "SEAT":["当前席位不支持此操作","Unavailable at this seat"],
 "QUANTUM":["量子中禁止使用","Unavailable during quantum travel"],
 "POWER_PENDING":["正在等待电源状态回传","Waiting for power status"],
 "STATE":["游戏状态尚未确认","Game state unconfirmed"],
 "UNSUPPORTED":["当前舰型或模式没有开放此操作","Not supported in this ship or mode"],
 "ACTIONS":["请在游戏设置里启用遥测操作","Enable telemetry actions in the game"],
 "MIC":["在伊森助手勾选「按键唤醒」，确认设置并检查麦克风","Enable Wake with a key in Eason, confirm settings and check your microphone"],
 "MUTED":["已静音，请先取消静音","Unmute alerts first"],
 "LIMIT":["已到音量边界","Volume limit reached"],
 "HOLD":["请按住约 2 秒后松开，操作已取消","Canceled. Hold for about 2 s then release."],
 "BUSY":["上一次操作尚未完成，未发送本次指令","Busy. This input was not sent."],
 "CHANGED":["布局已切换，请核对当前按键","Layout changed. Check the current key."],
 "DISABLED":["当前不可用","Unavailable right now"]}
const makerNames={
 default:'星纬',rsi:'罗伯茨太空工业',crus:'十字军工业',misc:'武藏工业',drak:'德雷克星际',
 orig:'起源跃动',anvl:'铁砧航天',aegs:'圣盾动力',argo:'阿尔戈航天',cnou:'联合外域',
 mrai:'未来',banu:'巴努',espr:'埃斯佩里亚',gama:'盖塔克制造',grin:'灰猫工业',
 krig:'克鲁格星际',tmbl:'图姆布里尔',xnaa:'奥波阿',grey:'格雷市场',vncl:'剜度',
}
const draw=(id,brand)=>'<svg viewBox="0 0 96 96" aria-hidden="true">'+graphics.glyph(id,brand)+'</svg>'
const pad=n=>String(n).padStart(2,'0')
const choose=(el,options,value)=>{
 const key=JSON.stringify(options)
 if(el.dataset.options!==key){
  el.dataset.options=key
  replaceOptions(el,options.map(([id,title])=>new Option(title,id)))
 }
 if(el.value!==value)el.value=value
}
const errors={
 association:['已打开插件目录。请在厂商软件内安装对应文件。','Use the installer in the plugin folder from the vendor app.'],
 import:['布局文件已生成。请用 Stream Deck 导入打开的目录中的新文件。','Profile created. Import the new file from this folder in Stream Deck.'],
 denied:['请先完成首次引导','Complete onboarding first'],
 busy:['请等上一步完成','Wait for the previous operation'],
 missing:['请在新版 Star Latitude.exe 旁查找 resources/decks。缺文件请重新解压 Windows 完整包。','Look for resources/decks beside the new Star Latitude.exe. Extract the full Windows package again if files are missing.'],
 occupied:['本机 42887 端口已被占用，未开启配对。','Local port 42887 is in use. Pairing did not start.'],
 layout:['未保存。请检查型号和布局。','Check the device model and layout. Nothing was saved.'],
 storage:['保存失败。请检查本机存储或备份原布局。','Could not save. Check local storage or back up the previous file.'],
 duplicate:['这个名称已经用过了，请换一个。','That name is already in use. Choose another.'],
 limit:['每台最多保存 24 套预设，请先删掉不需要的预设。','Each device holds up to 24 presets. Remove a preset to make room.'],
 ended:['设备或预设已变化，请重新选择或配对。','The device or preset is no longer available. Select again or pair the device.'],
 failed:['操作未完成，请重试。','This action could not be completed. Try again.']
}
export function deckControls({api,z,flash}){
 const root=document.getElementById('decks')
 if(!root||!api?.deck)return ()=>{}
 root.innerHTML=`<section class="dk-bind">
  <div class="dk-head"><div><small>STREAM DOCK　/　STREAM DECK</small>
  <h2 data-dt="连接实体键盘|Connect a keypad"></h2>
  <p id="dk-status" aria-live="polite"></p></div>
  <div class="dk-tools"><button class="secondary" data-dk="plugins" data-dt="打开插件目录 ↗|Plugin folder ↗"></button>
  <button class="hot" data-dk="pair" data-dt="生成配对码|Get pairing code"></button>
  <button class="quiet" data-dk="stop" hidden data-dt="停止接收|Stop receiver"></button></div></div>
  <div id="dk-invite" hidden><output></output><span data-dt="在厂商软件的「星纬按键」里输入，勿向他人转发。|Enter in Star Latitude Key in the vendor app. Keep the code private."></span><b></b></div>
  <details><summary data-dt="如何安装、配对和绑定按键|Install, pair and assign controls"></summary>
   <ol>
    <li data-dt="在运行星纬的电脑上安装厂商软件。妙联宝用 Stream Dock 3.10.188.226 或更高版，Elgato 用 Stream Deck 7.1 或更高版。|Install the vendor app on this PC. Use Stream Dock 3.10.188.226 or later for MiraBox, or Stream Deck 7.1 or later for Elgato."></li>
    <li data-dt="选择设备型号，再点②。也可到 Star Latitude.exe 旁的 resources/decks，妙联宝双击 com.starlatitude.streamdock.sdPlugin，Elgato 双击 com.starlatitude.streamdeck.streamDeckPlugin。|Select the model and click ②. Or open resources/decks next to Star Latitude.exe. Use com.starlatitude.streamdock.sdPlugin for MiraBox or com.starlatitude.streamdeck.streamDeckPlugin for Elgato."></li>
    <li data-dt="妙联宝请导入本版 .sdPlugin 更新到 1.0.6。从托盘退出并重开妙联宝，用已有星纬键重新配对，保留原位置。|Import the MiraBox 1.0.6 .sdPlugin. Restart Stream Dock from the tray, then pair again using an existing key. Keep your layout."></li>
    <li data-dt="Elgato 可直接导入整页布局。手动添加新键时，在厂商软件右上搜「星纬」，把「星纬按键 · Key」拖到软件的虚拟键盘空格，给旋钮添加「星纬旋钮」。N4 Pro 飞行双页用最右旋钮翻页。|Elgato supports importing a full layout. To add keys by hand, search for Star Latitude in the vendor app and drag Key or Dial onto an empty on-screen slot. For N4 Pro Flight pair, turn the rightmost dial to change pages."></li>
    <li data-dt="点生成配对码，在厂商软件选中一个星纬键，输入六位数字。型号有误时手动选择。只连接本机，重启或 12 小时后需重新配对。|Get a code, select one Star Latitude Key in the vendor app and enter the six digits. Correct the model if needed. Local sessions last up to 12 hours or until restart."></li>
    <li data-dt="每台设备单独配对，选中后可以改名。「新建预设」保存全部页面，「应用到本台」只切换所选设备的布局。离线编辑区仍按型号保存。|Pair each device separately. Select a device to rename it. New preset saves all pages. Apply to device switches only the selected keypad. Offline templates are still saved by model."></li>
    <li data-dt="在下方选键位，分配功能后保存布局。只在实体键上执行操作。未连接游戏、未就座或游戏不提供该操作时，舰船按键不可用。|Choose a slot below, assign its function and save. Only physical keys send commands. Ship controls require a live pilot seat and the action reported by the game."></li>
   </ol>
   <p data-dt="妙联宝 N4 Pro 请选择「旋钮模式」，把「星纬旋钮」拖到软件中触摸条对应分区。第三格添加该动作后，把旋转和按下都设为空白，即可显示加力余量，或改看护盾和船体。告警时优先显示原因。部分固件会将触摸视为按压，怕误触可在厂商软件中关闭触控。固件没给画幅时按每格 176 × 112 显示。若上下行相反，请用本台的「上下行互换」，图标和按键会一起调整。显示异常时，也可在厂商插件属性页选「本次用图标和标题」。|On N4 Pro, use Knob Mode and drag Star Latitude Dial to each strip position. In slot 3, clear both turn and press to show boost reserve or hull and shields. Alerts take priority. Older firmware may report a tap as a press. Disable touch in the vendor app if needed. If dimensions are missing, each cell uses 176 × 112. If rows are reversed, use Swap rows on this device to move both icons and controls. If needed, choose Use icons this session in the plugin."></p>
  </details>
 </section>
 <section class="dk-face">
  <div class="dk-pickers">
   <label><span data-dt="设备|Device"></span><select id="dk-device"></select></label>
   <label><span data-dt="布局型号|Layout model"></span><select id="dk-model"></select></label>
   <div class="dk-tools" id="dk-unit-actions" hidden>
    <button data-dk="alias" class="secondary" aria-controls="dk-unit-name" aria-expanded="false" data-dt="设备改名|Rename device"></button>
    <button data-dk="swap-rows" class="secondary" hidden></button>
    <button data-dk="revoke" class="quiet" data-dt="解除配对|Unpair"></button>
   </div>
  </div>
  <div id="dk-unit-name" class="dk-stash-confirm" hidden>
   <label><span data-dt="设备别名 · 留空恢复原名|Device name · Leave blank to reset"></span>
    <input id="dk-alias" maxlength="32" autocomplete="off" spellcheck="false"></label>
   <button data-dk="name-save" class="hot" data-dt="保存名称|Save name"></button>
   <button data-dk="name-cancel" class="secondary" data-dt="取消|Cancel"></button>
   <span role="alert"></span>
  </div>
  <div id="dk-unit-info" hidden>
   <span id="dk-unit-status"></span><span id="dk-unit-model"></span><span id="dk-unit-preset"></span>
   <span id="dk-unit-draft" data-dt="有未保存的改动|Unsaved changes" hidden></span>
  </div>
  <div class="dk-connect">
<div class="dk-tools">
<button class="secondary" data-dk="driver"></button>
<button class="secondary" data-dk="plugin" data-dt="② 安装星纬插件|② Install plugin"></button>
<button class="secondary" data-dk="profile"></button>
</div>
<p id="dk-follow"></p>
${dockHelpHTML}</div>
 <div id="dk-presets"></div>
 <div class="dk-work">
   <div class="dk-stage">
    <div class="dk-page"><b id="dk-info"></b><select id="dk-maker"></select><button data-dk="prev">◀</button>
     <output id="dk-page"></output><button data-dk="next">▶</button>
    </div>
    <div class="dk-auto-row">
     <label><span data-dt="本页跟随|Follow on this page"></span><select id="dk-page-follow" aria-describedby="dk-follow-tip"></select></label>
     <span id="dk-follow-tip" data-dt="一项状态只能关联一页。没有回传时不切页。|One page per state. No switch without telemetry."></span>
    </div>
    <div class="dk-scroll"><div id="dk-keys" class="dk-grid"></div><div id="dk-knobs" class="dk-grid"></div></div>
    <p id="dk-strip-note" hidden></p>
    <p id="dk-input" role="status" aria-live="polite"></p>
   </div>
   <div class="dk-assign">
    <h3 id="dk-slot"></h3><p id="dk-desc"></p>
    <label hidden><span data-dt="本页第三格|Slot 3 on this page"></span><select id="dk-third-mode"></select></label>
    <button class="secondary" data-dk="browse" data-dt="浏览功能图标|Browse actions"></button>
<label class="dk-filter"><span><span data-dt="搜索功能|Find action"></span><output id="dk-matches" aria-live="polite"></output></span>
     <input id="dk-search" type="search" maxlength="52" spellcheck="false" autocomplete="off" aria-controls="dk-press"></label>
    <label><span data-dt="按下|Press"></span><select id="dk-press"></select></label>
    <label hidden><span data-dt="旋转|Turn"></span><select id="dk-turn"></select></label>
    <div class="dk-tools"><button data-dk="save" class="hot" data-dt="保存布局|Save layout"></button>
    <button data-dk="undo" class="secondary" data-dt="还原|Revert"></button></div>
   </div>
  </div>
  <div class="dk-note"><span id="dk-help"></span>
   <div class="dk-tools"><button data-dk="add" data-dt="＋ 加页|＋ New page"></button>
   <button data-dk="remove" data-dt="移除此页|Remove page"></button>
   <button data-dk="reset" data-dt="重置布局|Reset layout"></button></div>
  </div>
 </section>`
 const $=s=>root.querySelector(s)
 const button=k=>$('[data-dk="'+k+'"]')
 const ui=()=>z('zh','en')
 const device=$('#dk-device'),model=$('#dk-model'),ticket=$('#dk-invite'),press=$('#dk-press'),turn=$('#dk-turn')
 const maker=$('#dk-maker'),thirdMode=$('#dk-third-mode')
 let previewMaker='rsi'
 const keyGrid=$('#dk-keys'),dialGrid=$('#dk-knobs')
 let summary={devices:[]},invite=null,timer=null,id='',example='n4pro',lang='',at=0,focus={control:'key',index:0}
 let draft=null,dirty=false,applying=false,lastCaps='',lastDials='',brief=''
 // Drafts stay in memory for this window. Only a deliberate save or apply
 // writes to the chosen device. Local templates never inherit a paired id.
 const drafts=new Map()
 let selected=false,aliasTarget=''
 const aliasForm=$('#dk-unit-name'),aliasInput=$('#dk-alias'),face=$('.dk-face')
 let lastStripPage=-1,lastDialAt,lastGrid='',flashDial=-1,flashUntil=0,restore
 // Match either language without changing the current binding. The unselected
 // aliases already have a dedicated key and stay valid in saved profiles.
 const aliases=new Set(['tool.gear','tool.atc','tool.lights','tool.lock','tool.coupled','tool.vtol','tool.nav','tool.scm','tool.scan'])
 const searchable=actions.map(key=>({
  key,words:[key,labels[key].zh,labels[key].en,descriptions[key].zh,descriptions[key].en,
   layout.isMeter(key)?'仪表 只读 显示参数 gauges readouts':key==='voice.wake'?'伊森 Eason 唤醒':''].join(' ').normalize('NFKC').toLowerCase()
 }))
 const query=$('#dk-search'),matches=$('#dk-matches')
 const browse=initGallery({root,z,draw,searchable,aliases,labels,descriptions})
 const dock=dockHelp(root,api,z)
 const follow=$('#dk-page-follow')
 const followOptions=()=>{
  const owners=new Map(draft.pages.map((p,i)=>[p.follow,i]))
  const options=followStates.map(([key,zh,en])=>{
   const n=owners.get(key)
   const other=key&&n!=null&&n!==at
   return [key,z(zh,en)+(other?z(' · 第 '+(n+1)+' 页',' · Page '+(n+1)):'')]
  })
  choose(follow,options,draft.pages[at].follow||'')
 }
 follow.onchange=()=>{
  const key=follow.value
  if(!draft.pages[at]||!followStates.some(item=>item[0]===key))return
  const prior=key?draft.pages.findIndex(row=>row.follow===key):-1
  if(prior>=0&&prior!==at){
   delete draft.pages[prior].follow
   flash(z('已从第 '+(prior+1)+' 页改到第 '+(at+1)+' 页，保存布局后生效。',
    'Moved from page '+(prior+1)+' to '+(at+1)+'. Save layout to apply.'))
  }
  if(key)draft.pages[at].follow=key
  else delete draft.pages[at].follow
  dirty=true
  paint()
 }
 const presets=initPresets({
  host:$('#dk-presets'),z,flash,run,
  get:()=>({model:deckModel(current()||sample(),draft.modelId,draft.dialOnly),profile:draft,device:id,unit:current(),dirty,busy:applying}),
  load:(pages,dialOnly,modelId=draft.modelId)=>{
   // Preview only. Applying a named preset is a separate, explicit action.
   draft={modelId,pages,...(dialOnly?{dialOnly:true}:{})}
   at=0;focus={control:'key',index:0};query.value=''
   dirty=!!current()&&!sameProfile(current().profile,draft)
   if(current()&&!dirty)at=current().page
   paint()
  },
  onStored:()=>{if(!current()){dirty=false;paint()}}
 })
 let guideKey=''
 function guidedLayout(m){
  const match=models.find(d=>d.id===m.modelId&&d.family===m.family)||models.find(d=>d.model===m.model&&d.family===m.family)||
   models.find(d=>d.family===m.family&&d.rows===m.rows&&d.cols===m.cols&&d.dials===m.dials)
  const key=lang+'|'+match?.id
  if(guideKey===key)return
  guideKey=key
  const mira=m.family==='streamdock'
  for(const a of ['driver','plugin','profile']){
   button(a).dataset.model=match?.id||''
   button(a).disabled=!match
  }
  button('plugins').textContent=mira?z('定位妙联宝插件 ↗','Show .sdPlugin ↗'):z('打开插件目录 ↗','Plugin folder ↗')
  button('plugin').textContent=mira?z('② 安装或更新插件','② Install / update'):z('② 安装星纬插件','② Install plugin')
  button('driver').textContent=z('① 下载 ','① Download ')+(mira?'Stream Dock':'Stream Deck')+' ↗'
  button('profile').textContent=mira?z('③ 找按键与自检','③ Find keys & check'):z('③ 导入整页布局','③ Import all slots')
  dock.show(false)
  button('profile').setAttribute('aria-expanded','false')
  if(!mira)button('profile').removeAttribute('aria-expanded')
  const note=!match?z('请先选相符的布局型号。','Choose a matching model first.'):
   mira?z('点②更新妙联宝 .sdPlugin 至 1.0.6。重启妙联宝，用原键重配即可。点③核对版本。',
    'Use ② for MiraBox .sdPlugin 1.0.6. Restart Stream Dock, then pair with an existing key. Check the version with ③.'):
   (['studio','plusxl'].includes(match.id)?z('试验布局 · ','Experimental · '):'')+
    z('导入会添加独立配置。在新页选任一星纬键，输入上方生成的配对码。','Import adds a separate profile. Select a Star Latitude key there and enter the code from above.')
  $('#dk-follow').textContent=note
  }
 let pickerKey=''
 function showBindings(slot,action,locked){
  const term=query.value.trim().normalize('NFKC').toLowerCase()
  const next=JSON.stringify([lang,term,slot,action,locked])
  if(pickerKey===next)return
  pickerKey=next
  const tokens=term.split(/\s+/).filter(Boolean)
  const filtered=searchable.filter(r=>!(focus.control==='dial'&&layout.guardKey(r.key))&&!aliases.has(r.key)&&tokens.every(t=>r.words.includes(t))).map(r=>r.key)
  query.disabled=locked
  query.placeholder=z('搜索中英文动作','Find a command')
  matches.textContent=locked?z('固定','Fixed'):z(filtered.length+' 项',filtered.length+(filtered.length===1?' match':' matches'))
  // Never display or commit an unrelated first result after a filter change.
  const list=filtered.includes(action)?filtered:[action,...filtered]
  const name=k=>k==='voice.wake'?z('唤醒伊森','Wake Eason'):
   layout.isMeter(k)?z('显示参数 · ','Readout · ')+labels[k][lang]:layout.extras.includes(k)?descriptions[k][lang]:labels[k][lang]
  choose(press,list.map(k=>[k,name(k)]),action)
  press.disabled=locked
 }
 const sample=()=>models.find(m=>m.id===example)||models[0]
 const current=()=>summary.devices.find(d=>d.id===id)
 const sameProfile=(a,b)=>JSON.stringify(layout.normalizeProfile(current(),a))===JSON.stringify(layout.normalizeProfile(current(),b))
 const keyForDraft=()=>id||'local:'+example
 const remember=()=>{
  const key=keyForDraft()
  if(draft&&(dirty||!id))drafts.set(key,{draft,dirty,at,focus,query:query.value})
  else drafts.delete(key)
 }
 const setDraft=(resume=false)=>{
  query.value=''
  const active=current(),key=keyForDraft(),previous=drafts.get(key)
  drafts.delete(key)
  if(resume&&previous){
   ;({draft,dirty,at,focus}=previous)
   query.value=previous.query
   return
  }
  draft=active?structuredClone(active.profile):defaultProfile(sample())
  at=active?.page||0
  focus={control:'key',index:0}
  dirty=false
 }
 function closeAlias(){
  aliasTarget='';aliasInput.value='';aliasForm.hidden=true
  button('alias').setAttribute('aria-expanded','false')
  aliasForm.querySelector('[role=alert]').textContent=''
 }
 function openAlias(){
  const d=current()
  if(!d||applying)return
  if(aliasTarget===d.id){closeAlias();return}
  aliasTarget=d.id;aliasForm.hidden=false
  button('alias').setAttribute('aria-expanded','true')
  aliasInput.value=d.alias||''
  aliasInput.placeholder=d.model
  aliasInput.focus();aliasInput.select()
 }
 async function saveAlias(){
  if(!aliasTarget||aliasTarget!==id||!current()||applying)return
  const name=aliasInput.value.normalize('NFKC').trim().replace(/\s+/g,' ')
  if(name&&!validPresetName(name)){
   aliasForm.querySelector('[role=alert]').textContent=z('请输入最多 32 个可见字符，或留空。','Enter up to 32 visible characters, or leave blank.')
   aliasInput.focus();return
  }
  const target=id
  if((await run('renameDevice',{id:target,name}))?.ok&&aliasTarget===target){
   closeAlias();button('alias').focus()
   flash(name?z('已更新设备名称','Device renamed'):z('已恢复设备原名','Device name reset'))
  }
 }
 aliasInput.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Enter'||e.key==='Escape'){
   e.preventDefault();e.stopPropagation()
   if(e.key==='Enter')void saveAlias()
   else{closeAlias();button('alias').focus()}
  }
 }
 function showCode(){
  clearTimeout(timer)
  const wait=Math.max(0,Math.ceil(((invite?.expiresAt||0)-Date.now())/1000))
  ticket.hidden=!wait||!summary.pairing||summary.expiresAt!==invite?.expiresAt
  ticket.querySelector('output').textContent=ticket.hidden?'':invite.code
  ticket.querySelector('b').textContent=ticket.hidden?'':pad(Math.floor(wait/60))+':'+pad(wait%60)
  if(!ticket.hidden)timer=setTimeout(showCode,500)
  else invite=null
 }
 function applyState(next){
  const old=current()
  summary=next
  const active=current()
  if(old&&!active||!id&&!selected&&!dirty&&summary.devices.length){
   remember();closeAlias()
   id=summary.devices.at(-1)?.id||''
   setDraft(true)
  }else if(active&&!dirty){
   if(JSON.stringify(draft)!==JSON.stringify(active.profile))setDraft()
   at=active.page
  }
  if(!draft)setDraft()
  paint()
 }
 async function run(cmd,arg){
  if(applying)return
  applying=true
  const blocking=['loadPreset','previewPreset','save','revoke','stop'].includes(cmd)
  if(blocking)face.inert=true
  try{
   const res=await api.deck(cmd,arg)
   if(!res?.ok){if(cmd!=='read')flash(z(...(errors[res?.reason]||errors.failed)));return res}
   if(res.invite)invite=res.invite
   if(cmd==='plugin'&&models.find(m=>m.id===arg?.modelId)?.family==='streamdock'&&button('profile').dataset.model===arg.modelId){
    if($('#dk-mira').hidden)button('profile').click()
    flash(z('已请求妙联宝导入。等软件恢复响应后，点「一键自检」。','Import requested. Once Stream Dock responds, use Check setup.'))
   }
   if((cmd==='save'||cmd==='loadPreset')&&arg.id===id){
    dirty=false
    if(cmd==='save')flash(z('布局已保存在本机','Layout saved on this PC'))
   }
   applyState(res.state)
   return res
  }catch{if(cmd!=='read')flash(z(...errors.failed))}
  finally{
   applying=false
   if(blocking)face.inert=false
   // The initial read can discover old snapshots. Wait for the command to
   // settle before sending the per-device migration to the host.
   if(draft)presets(deckModel(current()||sample(),draft.modelId,draft.dialOnly))
  }
 }
 function text(){
  lang=ui()
  for(const el of root.querySelectorAll('[data-dt]'))el.textContent=z(...el.dataset.dt.split('|'))
  for(const [dir,cn,en] of [['prev','上一页','Previous page'],['next','下一页','Next page']])button(dir).ariaLabel=z(cn,en)
 }
 function paint(){
  if(!draft)setDraft()
  if(lang!==ui())text()
  const dev=current(),m=deckModel(dev||sample(),draft.modelId,draft.dialOnly)
  presets(m)
  followOptions()
  const live=dev?.state,online=!!dev?.online,matched=online&&!dirty&&at===dev.page&&at===live?.page&&live.model===m.model&&live.rows===m.rows&&live.cols===m.cols&&live.dials===m.dials
  const data=draft.pages[at]
  if(!data)return
  const count=summary.devices.filter(d=>d.online).length
  $('#dk-status').textContent=summary.running?
   z('本机接收中 · '+count+' 台在线 · 停止接收将结束全部配对',count+' online · Local only · Stopping ends all pairing sessions'):
   z('接收已关闭 · 下方可离线预览键位','Receiver off · Preview a keypad below')
  showCode()
  button('stop').hidden=!summary.running
  button('pair').textContent=summary.pairing?z('换一组数字','New code'):z('生成配对码','Get pairing code')
  const unitState=d=>d.online?z('在线','Online'):z('离线','Offline')
  const tail=d=>d.id.slice(-5).toUpperCase()
  const options=summary.devices.map(d=>{
   const edited=d.id===id?dirty:drafts.get(d.id)?.dirty
   return [d.id,(edited?'• ':'')+unitState(d)+' · '+tail(d)+' · '+(d.alias||d.model)]
  })
  options.push(['',((!id?dirty:drafts.get('local:'+example)?.dirty)?'• ':'')+z('本机模板 · 按型号编辑','Local templates · Edit by model')])
  choose(device,options,id)
  device.disabled=!summary.devices.length
  device.title=device.selectedOptions[0]?.text||''
  choose(model,dev?[['auto',z('自动识别','Auto')+' · '+dev.rows+' × '+dev.cols],...models.filter(x=>x.family===dev.family).map(x=>[x.id,x[lang]])]:models.map(x=>[x.id,x[lang]]),dev?draft.modelId:example)
  guidedLayout(m)
  $('#dk-unit-actions').hidden=button('revoke').hidden=$('#dk-unit-info').hidden=!dev
  if(dev){
   const rows=button('swap-rows')
   rows.hidden=!layout.n4Pro({...dev,...dev.state})
   rows.textContent=dev.state?.nativeRows?z('上下行互换 · 关','Swap rows · Off'):z('上下行互换 · 开','Swap rows · On')
   rows.setAttribute('aria-pressed',String(!dev.state?.nativeRows))
   rows.title=z('只调整本台实体按键和图标，不改预设。','Move keys and icons on this device only. Presets stay unchanged.')
   const status=$('#dk-unit-status')
   status.dataset.online=String(online);status.textContent=unitState(dev)
   $('#dk-unit-model').textContent=[dev.alias,dev.model,tail(dev)].filter(Boolean).join(' · ')
   $('#dk-unit-preset').textContent=dev.activePreset?z('当前布局 · ','Active layout · ')+dev.activePreset:z('当前布局 · 自定义','Active layout · Custom')
   $('#dk-unit-draft').hidden=!dirty
  }
  model.disabled=dirty
  const left=z(m.rows*m.cols+' 键',''+m.rows*m.cols+' keys')+(m.dials?z(' · '+m.dials+' 旋钮',' · '+m.dials+' dials'):'')
  $('#dk-info').textContent=(matched?z('实时','Live'):z('预览','Preview'))+'　'+left
  $('#dk-page').textContent=pad(at+1)+' / '+pad(draft.pages.length)
  for(const k of ['prev','next'])button(k).disabled=draft.pages.length<2
  button('add').disabled=draft.pages.length>=24
  button('remove').disabled=draft.pages.length<2
  button('save').disabled=!dev||!dirty
  button('undo').disabled=!dirty
  const last=dev?.lastInput
  const label=id=>labels[id]?.[lang]||'—'
  const loc=(type,n)=>type==='key'?z('第 '+(Math.floor(n/m.cols)+1)+' 行 · 第 '+(n%m.cols+1)+' 列','Row '+(Math.floor(n/m.cols)+1)+' · Col '+(n%m.cols+1)):z('旋钮 '+(n+1),'Dial '+(n+1))
  const reason=(action,code)=>{
   if(code==='VIEW_UNAVAILABLE'&&action==='cargo.open')return z('当前没有可用的舰船货格资料或仪表画面','No supported cargo grid or active display')
   if(code==='UNCHANGED'&&action==='view.back')return z('已在顶层仪表','Already on the main panel')
   return feedback[code]?z(...feedback[code]):''
  }
  const disabled=action=>matched?reason(action,dev?.disabled?.[action]):''
  const recent=last?z('上次输入','Last input')+' · '+pad(last.page+1)+' / '+loc(last.control,last.index)+
   (last.phase==='turn'?(last.step>0?' ↻':' ↺'):'')+' · '+label(last.action)+' · '+(reason(last.action,last.reason)||(last.ok?z('已响应','Accepted'):z('未执行','Not executed'))):''
  const tip=m.dialOnly?z('用最右旋钮翻页 · 10 键可编辑','Turn the rightmost dial · 10 editable keys'):m.dials?z('底行 ◀ ▶ 或最右旋钮翻页','Use ◀ ▶ or turn the rightmost dial'):z('底行两端固定翻页','Bottom corners are reserved for paging')
  $('#dk-input').textContent=recent||tip
  $('#dk-help').textContent=dirty?
   dev?z('更改尚未生效。保存会替换此设备的全部页面。','Pending edits. Saving replaces all pages on this device.'):z('未连接。当前改动仅用于预览。','No keypad paired. Changes are for preview only.'):
   z('点键位只编辑，不触发游戏操作。','Select a slot to edit. No game commands are sent.')
  const brand=graphics.get(online?live.maker:previewMaker)
  const makerName=t=>z(makerNames[t.id]+' / '+(t.id==='cnou'?'C.O.':t.name),t.name)
  choose(maker,Object.values(graphics.themes).map(t=>[t.id,makerName(t)]),brand.id)
  maker.title=z(makerNames[brand.id]+' / '+brand.name,brand.name)
  maker.disabled=online
  maker.ariaLabel=online?z('舰船厂商 · 自动匹配','Ship manufacturer · Automatic'):z('预览舰船厂商','Preview a ship manufacturer')
  if(root.dataset.maker!==brand.id){
   root.dataset.maker=brand.id
   const region=$('.dk-scroll')
   const d=brand.cut
   const clip=d?'polygon('+d+'px 0,100% 0,100% calc(100% - '+d+'px),calc(100% - '+d+'px) 100%,0 100%,0 '+d+'px)':'none'
   for(const [k,value] of Object.entries({base:brand.base,bg:brand.surface,glyph:brand.accent,hi:brand.accent,ink:brand.ink,
    edge:'color-mix(in srgb,'+brand.accent+' 35%,'+brand.surface+')',radius:brand.radius+'px',clip})){
    region.style.setProperty('--cap-'+k,value)
    $('.dk-catalog').style.setProperty('--cap-'+k,value)
   }
  }
  // The desktop shows the same four images as the paired Stream Dock plugin.
  // Example values live only in this renderer and never enter a saved layout.
  const stripe=layout.n4Pro(m),hint=$('#dk-strip-note')
  const metrics=dev?(matched&&live?.meters||{phase:'waiting'}):{phase:'live',heading:89,speed:135,altitude:2447,shield:76,h2:69,qf:81,boost:94,hull:96,radarAltitude:779}
  dialGrid.dataset.strip=String(stripe)
  hint.hidden=!stripe
  let picture
  if(stripe){
   const preview=!dev
   const sample=preview?{volume:55,view:'cruise',scene:'flight',boost:94,hull:96,shield:76,
    flight:{...metrics,master:'NAV',place:'RR_CRU_LEO',region:'Stanton2',vsi:2,task:1,total:3,done:1,decoy:40,noise:4}}:{}
   const strip=matched&&live?.strip?live.strip:layout.stripState(m,{v:1,...sample},data.keys,data.knobs,data.stripMode)
   picture={strip,lang,maker:brand.id,page:at,pages:draft.pages.length,knobs:matched?live.knobs:data.knobs}
   hint.textContent=preview?
    z('旋钮模式 · 示例数值，点分区可编辑','Knob mode · Sample values. Select a section to edit.'):
    !matched?z('布局预览 · 未显示实时读数','Layout preview · No live values'):
    z('旋钮模式 · 横杠表示暂无读数，设备显示取决于固件','Knob mode · A dash means unavailable. Hardware support varies.')
   if(layout.flightStrip(data.stripMode)){
    const note=data.stripMode==='systems'?z('按下最右旋钮，轮看总览、防御、燃料和反制弹。','Press the last dial for overview, defence, fuel or countermeasures.'):
     data.stripMode==='instruments'?z('上排为只读参数。面板亮度在妙联宝软件调整。','The gauge keys are read-only. Adjust brightness in Stream Dock.'):
     z('紧急离席和弹射须按住 2 秒后松开，按住过久取消。','Hold Exit or Eject for 2 seconds and release. Long holds expire.')
    hint.textContent+=' · '+note
   }
   const now=performance.now(),same=lastGrid===id+'|'+m.model
   const fresh=matched&&last?.ok&&last.control==='dial'&&last.at!==lastDialAt&&Date.now()-last.at<1500
   if(!same){flashDial=-1;flashUntil=0}
   if(same&&at!==lastStripPage||fresh){
    flashDial=same&&at!==lastStripPage?3:last.index
    flashUntil=now+(flashDial===3?1180:780)
    clearTimeout(restore)
    restore=setTimeout(()=>{flashUntil=0;if(root.isConnected)paint()},flashUntil-now+5)
   }
   lastDialAt=last?.at;lastStripPage=at;lastGrid=id+'|'+m.model
  }else{lastGrid='';clearTimeout(restore)}
  function slotImage(i){
   const flash=flashDial===i&&performance.now()<flashUntil
   const c=stripArt.cell(picture,i,flash)
   const title=(loc('dial',i)+' · '+stripArt.alt(c)).replaceAll('&','&amp;').replaceAll('"','&quot;')
   return '<button type="button" class="dk-cap" data-kind="dial" data-index="'+i+'" data-mark="'+c.type+'" data-up="'+Number(flash)+'" title="'+title+'" aria-label="'+title+'">'+stripArt.svg(c)+'<i aria-hidden="true"></i></button>'
  }
  function cell(type,i,action,extra){
   const knob=type==='dial'
   const reserved=!!locked(m,type,i,knob?'turn':'press')
   const binding=matched?(knob?live.knobs[i]:live.keys[i]):null
   // A late packet from the preceding page must never relight a new slot.
   const d=(knob?binding?.press===data.knobs[i]?.press&&binding?.turn===data.knobs[i]?.turn:binding?.action===action)?binding:null
   const indication=['on','off','pending'].includes(d?.status)?d.status:'unknown'
   const active=indication==='on'||(indication==='unknown'&&!!d?.active)
   const enabled=knob?d?.turnEnabled||d?.pressEnabled:d?.enabled
   if(!knob&&layout.isMeter(action)){
    const title=loc('key',i)+' · '+descriptions[action][lang]
    return '<button type="button" class="dk-cap" data-kind="key" data-index="'+i+'" data-mark="meter" title="'+title+'" aria-label="'+title+'">'+readouts.svg(action,metrics,brand.id,lang)+'</button>'
   }
   const state=action==='none'?'empty':reserved?'page':!d?'sample':!enabled?'off':active?'on':'ready'
   const generic={empty:'—',page:z('固定','Fixed'),sample:z('预览','Preview'),off:z('不可用','Unavailable'),on:z('已开启','Active'),ready:z('可用','Ready')}[state]
   const status=(!d||enabled)&&(action==='tool.exitseat'||action==='tool.eject')?z('长按 2 秒','Hold 2s'):indication==='pending'?z('处理中','Pending'):indication==='on'?z('已开启','On'):indication==='off'?z('已关闭','Off'):generic
   const signature=!knob&&(graphics.flightKey(action)||indication!=='unknown')
   const face=signature?'<svg class="dk-status-art" aria-hidden="true" viewBox="0 0 96 72">'+graphics.face(action,brand.id,active,!d||!!enabled,indication,{lang,shieldHealth:matched?live?.shieldHealth:null,gearKind:matched?live?.gearKind:null})+'</svg>':draw(action,brand.id)
   const why=disabled(action)
   const title=[loc(type,i),label(action),status,extra?label(extra):'',descriptions[action]?.[lang],why].filter(Boolean).join(' · ').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
   const number=knob?'D'+(i+1):(Math.floor(i/m.cols)+1)+'·'+(i%m.cols+1)
   return `<button type="button" class="dk-cap" data-kind="${type}" data-index="${i}" data-flight="${signature}" data-mark="${state}" data-status="${indication}" title="${title}" aria-label="${title}">
    <i aria-hidden="true"><svg viewBox="0 0 96 30" fill="none" stroke="currentColor" stroke-width="2" preserveAspectRatio="none"><path d="${brand.rail}"/></svg></i><span>${number}</span>${face}<b>${label(action)}</b><small>${status}</small></button>`
  }
  const output=[data.keys.map((action,i)=>cell('key',i,action)).join(''),data.knobs.map(({turn,press},i)=>stripe?slotImage(i):cell('dial',i,turn==='none'?press:turn,turn!=='none'?press:'')).join('')]
  if(lastCaps!==output[0]||lastDials!==output[1]){
   const focused=document.activeElement?.closest?.('.dk-cap')
   keyGrid.style.setProperty('--n',m.cols)
   dialGrid.style.setProperty('--n',Math.max(1,m.dials))
   if(lastCaps!==output[0])keyGrid.innerHTML=lastCaps=output[0]
   if(lastDials!==output[1])dialGrid.innerHTML=lastDials=output[1]
   dialGrid.hidden=!m.dials
   if(focused)$(`[data-kind="${focused.dataset.kind}"][data-index="${focused.dataset.index}"]`)?.focus({preventScroll:true})
  }
  for(const b of root.querySelectorAll('.dk-cap')){
   const picked=b.dataset.kind===focus.control&&Number(b.dataset.index)===focus.index
   b.setAttribute('aria-pressed',String(picked))
   if(matched&&last&&last.page===at&&last.control===b.dataset.kind&&last.index===Number(b.dataset.index)&&last.at!==brief){
    brief=last.at
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)b.animate([{outline:'3px solid currentColor',outlineOffset:'1px'},{outline:'0 solid transparent',outlineOffset:'5px'}],{duration:875})
   }
  }
  const i=focus.index,knob=focus.control==='dial'
  const action=knob?data.knobs[i]?.press:data.keys[i]
  if(!action)return
  const rotation=knob?data.knobs[i].turn:null
  $('#dk-slot').textContent=loc(focus.control,i)
  const detail=key=>descriptions[key][lang]
  const enabled=knob&&matched?z('按下','Press')+' '+(live.knobs[i].pressEnabled?'●':'○')+' · '+z('旋转','Turn')+' '+(live.knobs[i].turnEnabled?'●':'○')+'　':''
  const statusSlot=stripe&&knob&&i===2&&action==='none'&&rotation==='none'&&!layout.flightStrip(data.stripMode)
  thirdMode.parentElement.hidden=!statusSlot
  if(statusSlot)choose(thirdMode,[['boost',z('加力余量','Boost reserve')],['health',z('护盾和船体','Hull and shields')]],data.stripMode||'boost')
  $('#dk-desc').textContent=statusSlot?z('告警时优先显示原因。分配旋转或按下功能后，第三格改为显示该功能。','Alerts take priority. Assign a turn or press action to replace this readout.'):enabled+detail(action)+(rotation?' · '+detail(rotation):'')
  if(knob&&stripe&&layout.flightStrip(data.stripMode)){
   const section=stripArt.cell(picture,i)
   if(section.type==='cockpit')$('#dk-desc').textContent=section.title+' · '+(section.panel==='status'?z('按下轮换防御、燃料与反制弹，旋转翻页。','Press for defence, fuel and countermeasures. Turn to change pages.'):
    section.panel==='display'?z('亮度仅可在厂商软件调整，旋转此钮翻页。','Set brightness in Stream Dock. Turn this dial to change pages.'):
    action==='none'?z('只读仪表。分配操作后改为显示操作。','Read-only. Assign a command to replace the readout.'):detail(action))
  }
  if(disabled(action))$('#dk-desc').textContent+='　·　'+disabled(action)
  showBindings(focus.control+i,action,!!locked(m,focus.control,i))
  button('browse').disabled=press.disabled
  turn.parentElement.hidden=!knob
  if(knob){choose(turn,turns.map(k=>[k,label(k)]),rotation);turn.disabled=!!locked(m,'dial',i,'turn')}
 }
 query.oninput=()=>paint()
 maker.onchange=()=>{previewMaker=maker.value;paint()}
 device.onchange=()=>{
  if(applying||device.value===id){device.value=id;return}
  remember();closeAlias()
  id=device.value;selected=true
  setDraft(true);paint()
 }
 model.onchange=()=>{
  if(!current()){remember();example=model.value;setDraft(true)}
  else{draft=defaultProfile(current(),model.value);at=0;focus={control:'key',index:0};dirty=true}
  paint()
 }
 const edit=()=>{
  query.value=''
  const row=draft.pages[at]
  if(focus.control==='dial')row.knobs[focus.index]={press:press.value,turn:turn.value}
  else row.keys[focus.index]=press.value
  dirty=true;paint()
 }
 press.onchange=turn.onchange=edit
 thirdMode.onchange=()=>{
  const row=draft?.pages[at],dial=row?.knobs[2]
  if(applying||focus.control!=='dial'||focus.index!==2||dial?.press!=='none'||dial?.turn!=='none'||
    !layout.n4Pro(deckModel(current()||sample(),draft.modelId,draft.dialOnly)))return
  if(thirdMode.value==='health')row.stripMode='health'
  else if(thirdMode.value==='boost')delete row.stripMode
  else return
  dirty=true;paint()
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  let cmd=b.dataset.dk
  if(cmd==='alias'){openAlias();return}
  if(cmd==='name-cancel'){closeAlias();button('alias').focus();return}
  if(cmd==='name-save'){void saveAlias();return}
  if(cmd==='browse'){
   const target=draft,row=at,slot=focus,device=id
   browse({slot:$('#dk-slot').textContent,action:press.value,lang,accept:k=>slot.control!=='dial'||!layout.guardKey(k),brand:graphics.get(root.dataset.maker),apply:key=>{
    if(draft!==target||id!==device||at!==row||slot!==focus||press.disabled)return
    query.value='';paint();press.value=key
    if(press.value===key)edit()
   }})
   return
  }
  if(cmd==='profile'&&models.find(d=>d.id===b.dataset.model)?.family==='streamdock'){
   const show=$('#dk-mira').hidden
   dock.show(show,models.find(d=>d.id===b.dataset.model))
   b.setAttribute('aria-expanded',String(show))
   return
  }
  if(cmd==='revealDock'||cmd==='plugins'&&models.find(m=>m.id===button('profile').dataset.model)?.family==='streamdock'){void revealPlugin();return}
  if(cmd==='closeHelp'){dock.show(false);button('profile').setAttribute('aria-expanded','false');return}
  if(cmd==='diagnose'){void dock.check();return}
  if(['driver','plugin','profile'].includes(cmd)){void run(cmd,{modelId:b.dataset.model});return}

  if(b.dataset.kind){
   query.value=''
   focus={control:b.dataset.kind,index:Number(b.dataset.index)}
   const lock=locked(deckModel(current()||sample(),draft.modelId,draft.dialOnly),focus.control,focus.index)
   if(!lock){paint();return}
   cmd=lock==='page.prev'?'prev':'next'
  }
  if(['stop','pair','plugins'].includes(cmd)){void run(cmd);return}
  if(cmd==='swap-rows'){
   const d=current()
   if(d&&layout.n4Pro({...d,...d.state}))void run('n4Rows',{id,nativeRows:d.state?.nativeRows!==true}).then(r=>{
    if(r?.ok&&id===d.id)flash(z('已调整本台的上下行。请核对实体按键和图标。','Rows updated. Check the keys and icons on this device.'))
   })
   return
  }
  if(cmd==='revoke'){void run(cmd,{id});return}
  if(cmd==='save'){void run(cmd,{id,profile:draft,page:at});return}
  if(cmd==='prev'||cmd==='next'){
   query.value=''
   const total=draft.pages.length,page=(at+(cmd==='next'?1:-1)+total)%total
   if(current()&&!dirty)void run('page',{id,page})
   else{at=page;paint()}
   return
  }
  if(cmd==='undo'){setDraft();paint();return}
  if(cmd==='reset'){draft=defaultProfile(current()||sample(),draft.modelId);at=0}
  else if(cmd==='add'){
   const empty=layout.normalizeProfile(current()||sample(),{modelId:draft.modelId,dialOnly:draft.dialOnly,pages:[{}]})
   draft.pages.push(empty.pages[0]);at=draft.pages.length-1
  }else if(cmd==='remove'){draft.pages.splice(at,1);at=Math.min(at,draft.pages.length-1)}
  else return
  dirty=true;paint()
 })
 api.onDeck?.(applyState)
 async function revealPlugin(){
  try{
   const r=await api.deck('revealDock')
   if(r?.ok)return true
   flash(z(...(errors[r?.reason]||errors.failed)))
  }catch{flash(z(...errors.failed))}
  return false
 }
 // Do not switch a paired device, model, or a user's unsaved layout when
 // the assistant is asked about a different controller.
 let assistSeq=0
 async function support(key){
  const i=++assistSeq
  const selected=models.find(m=>m.id===button('profile').dataset.model)
  const mira=selected?.family==='streamdock'
  dock.show(true,mira?selected:models.find(m=>m.id==='n4pro'))
  if(mira)button('profile').setAttribute('aria-expanded','true')
  if(key==='guide')dock.start()
  const area=$('#dk-mira')
  requestAnimationFrame(()=>{if(root.hidden||area.hidden)return
   // Keep Eason and the request-code button in view where the guide fits.
   const scroller=document.querySelector('#workspace')
   if(!scroller)return
   const r=scroller.getBoundingClientRect(),tour=area.getBoundingClientRect()
   const delta=area.closest('.dk-connect').getBoundingClientRect().top-r.top-18
   const overflow=tour.bottom-r.bottom+94
   if(overflow>0&&delta>0)scroller.scrollBy({top:Math.min(delta,overflow+3),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  })
  if(key==='folder')return await revealPlugin()?z('双击选中的插件','Double-click the plugin'):z('请核对插件文件','Check the plugin file')
  const d=await dock.check()
  if(i!==assistSeq||root.hidden||area.hidden)return
  if(d?.stage==='install'&&d.bundle&&document.hasFocus()){
   if(await revealPlugin())return z('双击选中的插件','Double-click the plugin')
  }
  return z(...({
   update:['请更新星纬插件到 1.0.6','Update the plugin to 1.0.6'],
   wait:['正在导入　请稍候','Import in progress'],ready:['右上搜星纬　拖麦克风那行','Search Star Latitude in Keys'],
   online:['已配对　可以改键位','Paired and ready'],driver:['请先打开妙联宝','Start Stream Dock'],
   start:['请先打开妙联宝','Start Stream Dock'],old:['请更新妙联宝','Update Stream Dock']
  }[d?.stage]||['请看下方连接步骤','See connection steps']))
 }
 const render=ready=>{
  if(!ready)return
  if(!lang){paint();void run('read')}
  else if(lang!==ui())paint()
 }
 render.support=support
 return render
}
