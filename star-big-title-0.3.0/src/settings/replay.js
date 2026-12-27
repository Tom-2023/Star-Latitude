// Dual instrument recording. No browser source, clipboard access or recording on first launch.
export function replayControls({api,z,flash}){
 if(typeof api?.replay!=='function'||!document.querySelector('#hero')||document.getElementById('sl-rec'))return
 const root=document.createElement('section')
 root.id='sl-rec'
 const css=document.createElement('style')
 css.textContent=String.raw`
 #sl-rec{margin:14px 0 0;padding:11px 15px;container:recorder / inline-size;color:var(--ink);min-width:0}
 #sl-rec .rec-grid{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
 #sl-rec header{display:flex;flex:1 1 130px;align-items:center;gap:10px;min-width:0}
 #sl-rec header>svg{width:25px;height:25px;color:var(--teal);flex:none}
 #sl-rec strong{font-size:15px;display:block}
 #sl-rec small{display:block;color:var(--dim);font:500 11px/1.35 "Google Sans Variable","Microsoft YaHei UI",sans-serif;letter-spacing:.015em;min-width:0;overflow-wrap:anywhere}
 #sl-rec header small{font-variant-numeric:tabular-nums}
 #sl-rec button,#sl-rec select{padding:7px 12px;min-height:34px;line-height:1.22;font-weight:600;font-size:13px;white-space:nowrap;color:var(--ink);background:color-mix(in srgb,var(--teal) 7%,transparent);border:1px solid color-mix(in srgb,var(--dim) 37%,transparent);border-radius:6px;letter-spacing:0;min-width:0}
 #sl-rec button:enabled:is(:hover,:focus-visible),#sl-rec select:is(:hover,:focus-visible){color:var(--teal);background:color-mix(in srgb,var(--teal) 14%,transparent)}
 #sl-rec button:disabled,#sl-rec select:disabled{opacity:.58}
 #sl-rec button[data-cmd=record]{background:var(--teal);color:var(--bg);border-color:transparent}
 #sl-rec button[data-cmd=record]:enabled:hover{filter:brightness(1.09)}
 #sl-rec[data-active=true] header>svg{color:#ff8168}
 #sl-rec[data-active=true] button[data-cmd=record]{color:white;background:#b63b2b}
 #sl-rec .rec-device{display:flex;border-radius:7px;padding:3px;background:color-mix(in srgb,var(--dim) 11%,transparent)}
 #sl-rec .rec-device button{border:0;border-radius:5px;min-height:30px;padding:5px 11px;background:transparent}
 #sl-rec .rec-device button[aria-pressed=true]{background:var(--panel);color:var(--teal);box-shadow:0 1px 4px #0002}
 #sl-rec .rec-more{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:14px 23px;margin-top:12px;padding-top:11px;border-top:1px solid var(--line)}
 #sl-rec .rec-more[hidden]{display:none}
 #sl-rec .rec-more p{margin:6px 0 10px;line-height:1.65;color:var(--dim);font-size:13px}
 #sl-rec .rec-more small{margin-top:9px;font-size:12px}
 #sl-rec .rec-more label{flex:1;font-size:14px;font-weight:700}
 #sl-rec option{color:var(--ink);background:var(--panel)}
 #sl-rec .rec-more button{font-size:12px;padding:6px 10px}
 #sl-rec [data-confirm]{margin-top:9px}
 [data-skin=glass] #sl-rec{border-radius:22px}
 [data-skin=glass] #sl-rec :is(button,select,.rec-device),[data-skin=glass] #sl-rec .rec-device button{border-radius:999px}
 [data-skin=briefing] #sl-rec header>svg{transform:rotate(-14deg)}
 @container recorder (max-width:670px){
  #sl-rec header{flex-basis:130px}
  #sl-rec .rec-grid{gap:6px}
  #sl-rec button,#sl-rec .rec-device button,#sl-rec select{padding-inline:8px;font-size:12px}
  #sl-rec .rec-more{grid-template-columns:1fr}
 }
 @container recorder (max-width:480px){#sl-rec header{flex-basis:100%}}
`
 document.head.append(css)
 root.innerHTML='<div class="rec-grid"><header><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 3H4v6m18-6h6v6M4 22v7h6m12 0h6v-7"/><circle cx="16" cy="16" r="8"/><circle cx="16" cy="16" r="3.3" fill="currentColor"/></svg><div><strong data-local="仪表录屏|Instrument replay"></strong><small data-state></small></div></header>'+
  '<div class="rec-device" role="group"><button data-unit="both" data-local="双端|Both"></button><button data-unit="phone" data-local="手机|Phone"></button><button data-unit="desktop" data-local="副屏|Display"></button></div>'+
  '<button data-cmd="record"></button><button data-cmd="play" data-local="回放|Play"></button><button data-cmd="options" aria-expanded="false" aria-controls="rec-more"></button></div>'+
  '<div id="rec-more" class="rec-more" hidden><div><strong data-local="只记仪表数据|Instrument data only"></strong>'+
  '<p data-local="把已连接的实机仪表、页面和按键标记存到一个 .slrec 文件，全程记录到停止为止，回放可按事件筛选、多段另存。不会截取画面、声音、口令、余额或玩家昵称。航线会保留，请谨慎分享。|One .slrec file stores connected instruments, pages and action markers until stopped. Filter events and save selected intervals as new files. No screen pixels, sound, credentials, balances or player names. Routes are retained. Share carefully."></p>'+
  '<div class="rec-grid"><button data-cmd="open" data-local="选择文件|Open file"></button><button data-cmd="folder" data-local="记录文件夹 ↗|Recordings ↗"></button></div><small data-file></small></div>'+
  '<div><div class="rec-grid"><label for="rec-output" data-local="标题与字幕|Titles and captions"></label><select id="rec-output"><option value="local" data-local="仅本机|Local only"></option><option value="both" data-local="本机和 OBS|Local and OBS"></option><option value="obs" data-local="仅 OBS|OBS only"></option></select></div>'+
  '<p data-local="开启后复制地址，在 OBS 里添加浏览器源，放在游戏捕获上方。宽高设成画布分辨率，勾选在场景激活时刷新。地址仅供本机使用，请勿分享。|Enable OBS and paste the URL into a Browser source above Game Capture. Match the canvas size and refresh the browser when the scene becomes active. Keep this computer’s URL private."></p>'+
  '<div class="rec-grid"><button data-cmd="copy" data-local="复制源地址|Copy URL"></button><button data-cmd="test" data-local="测试字幕|Test layer"></button><button data-cmd="reset" data-local="更换地址|Rotate URL"></button></div>'+
  '<div data-confirm hidden><p data-local="原地址会立即失效，需要在 OBS 重新粘贴。|The old URL will stop working. Paste the new one into OBS."></p><div class="rec-grid"><button data-cmd="rotate" data-local="确认更换|Replace URL"></button><button data-cmd="cancel" data-local="取消|Cancel"></button></div></div>'+
  '<small data-source></small></div></div>'
 document.getElementById('hero').after(root)
 const one=q=>root.querySelector(q),group=[...root.querySelectorAll('[data-unit]')],options=one('[data-cmd=options]'),more=one('#rec-more'),select=one('#rec-output')
 let state=null,unit='both',busy=false,lang,waiting=false
 const issues={
  busy:['有操作正在进行，请稍后再试','Please wait for the current action.'],
  disk:['无法写入本机文件，请检查磁盘空间和权限','Check free space and local file permissions.'],
  input:['本段数据格式异常，记录已停止','Recording stopped because of malformed instrument data.'],
  limit:['已达到 24 小时或 512 MiB 上限，请新开一段','Limit reached (24 hours or 512 MiB). Start a new recording.'],
  slow:['磁盘写入过慢，记录已停止','Recording stopped. The disk could not keep up.'],
  port:['本机端口 42901 不可用，已保留本机显示','Port 42901 unavailable. Local overlay remains on.'],
  file:['文件无法回放，请检查版本、文件和本地权限','Check the file version, integrity and read permissions.'],
  noSource:['请先在 OBS 里添加并启用浏览器源','Add and enable the Browser source in OBS first.'],
  error:['操作失败，请稍后重试','Operation failed. Try again later.']
 }
 function draw(){
  const recording=state?.recording||{},transport=state?.output||{},active=!!recording.active
  const locale=z('zh','en')
  if(locale!==lang){
   for(const n of root.querySelectorAll('[data-local]'))n.textContent=z(...n.dataset.local.split('|'))
   lang=locale
  }
  if(active)unit=recording.mode
  root.dataset.active=String(active)
  for(const n of group){n.setAttribute('aria-pressed',String(n.dataset.unit===unit));n.disabled=active||busy}
  one('[data-cmd=record]').textContent=active?z('■ 停止保存','■ Stop & save'):z('● 开始记录','● Record')
  for(const n of root.querySelectorAll('[data-cmd]'))n.disabled=busy||(['copy','test','reset'].includes(n.dataset.cmd)&&!transport.ready)
  select.disabled=busy
  if(document.activeElement!==select||!busy)select.value=transport.mode||'local'
  const seconds=Math.floor(Math.max(0,Number(recording.length)||0)/1000)
  const timer=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  const size=recording.kb>=1024?(recording.kb/1024).toFixed(1)+' MiB':(recording.kb||0)+' KiB'
  const live=recording.current??recording.seen,outputs=recording.present||live
  const presence=(outputs===3?z('双端','Both'):outputs===1?z('手机','Phone'):outputs===2?z('副屏','Display'):z('等待仪表','Waiting'))+(outputs&&!live?z('待机',' · Standby'):'')
  one('[data-state]').textContent=active?timer+' · '+presence+' · '+size:['disk','slow'].includes(recording.issue)?z('记录已中断 · 请检查文件','Stopped · Check file'):recording.last?z('已保存 · 回放上一段','Saved · Play last'):z('轻量状态记录 · .slrec','State track · .slrec')
  one('[data-file]').textContent=recording.issue?z(...(issues[recording.issue]||issues.error)):(recording.last||z('本机保存 · 每段最多 24 小时或 512 MiB','Local only · Up to 24 h or 512 MiB per file'))
  one('[data-source]').textContent=transport.failure?z(...(issues[transport.failure]||issues.error)):transport.ready?(transport.clients?z('浏览器源已连接','Browser connected')+' × '+transport.clients:z('等待 OBS 连接','Waiting for OBS')):z('仅本机显示 · 浏览器源已关闭','Local only · Browser source off')
  options.textContent='OBS'+(transport.ready?' · '+transport.clients:'')+(more.hidden?'  ▾':'  ▴')
  options.setAttribute('aria-expanded',String(!more.hidden))
 }
 async function update(action='read',v){
  const passive=action==='read'
  if(busy||(passive&&waiting))return
  if(passive)waiting=true
  else{busy=true;draw()}
  try{
   const value=await api.replay(action,v)
   if(passive&&busy)return
   if(value)state=value
   if(!passive){
    if(!value?.ok)flash(z(...(issues[value?.problem]||issues.error)))
    else if(action==='stop')flash(value.recording.seen?z('记录已保存，可直接回放','Saved. Select Play to review.'):value.recording.available?z('已记录待机画面，回放使用本机时间','Standby saved. Playback uses local time.'):z('本段没有收到已选端的实机遥测','No live frames arrived from the selected outputs.'))
    else if(action==='copy')flash(z('已复制，粘贴到 OBS 浏览器源的网址栏','Copied. Paste into the OBS Browser URL field.'))
    else if(action==='rotate')flash(z('已更换，请重新复制源地址','URL replaced. Copy it again.'))
   }
  }catch{if(!passive)flash(z(...issues.error))}
  finally{if(passive)waiting=false;else busy=false;draw()}
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||busy)return
  e.stopPropagation()
  if(b.dataset.unit){unit=b.dataset.unit;draw();return}
  const cmd=b.dataset.cmd
  if(cmd==='options'){more.hidden=!more.hidden;one('[data-confirm]').hidden=true;draw();return}
  if(cmd==='reset'||cmd==='cancel'){one('[data-confirm]').hidden=cmd!=='reset';return}
  one('[data-confirm]').hidden=true
  if(cmd==='record')void update(state?.recording?.active?'stop':'start',unit)
  else if(cmd==='play')void update(state?.recording?.last?'latest':'open')
  else void update(cmd)
 })
 select.onchange=()=>{one('[data-confirm]').hidden=true;void update('route',select.value)}
 draw();void update()
 // The recorder also lives on hidden pages. Update its labels immediately
 // when the app language changes, without submitting a new recording action.
 new MutationObserver(()=>{if(lang!==z('zh','en'))draw()})
  .observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 setInterval(()=>{if(!document.hidden&&(!root.closest('[hidden]')||state?.recording?.active))void update()},1200)
 window.addEventListener('focus',()=>{void update()})
}
