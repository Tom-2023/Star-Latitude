// The renderer receives validated display data. It cannot specify a URL, an archive or an executable.
export function updates({api,z,flash,ready=()=>true,orient=()=>false}){
 const $=id=>document.getElementById(id), sheet=$('update-sheet')
 const add=(parent,tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 let data,seen=new Set(),knows=new Set(),snapshot='',active='',expanded=''
 const offered=new Set()
 // document.activeElement is the Material host while typing in its shadow input.
 const field='input,textarea,select,[contenteditable]:not([contenteditable="false"]),md-outlined-text-field,md-filled-text-field,md-outlined-select,md-filled-select'
 function offer(){
  return data?.state==='available'&&data.enabled&&data.manifest?.tag&&data.manifest.changes?.length?data.manifest:null
 }
 function installationIssue(h){
  return h?.blocker||(h?.state==='inventory'?'install-inventory':h?.missing>0?'install-missing':'')
 }
 function consider(){
  if(data?.tourPending&&!seen.has('orientation')&&orient()){
   read('orientation')
   return
  }
  const release=offer()
  if(!release||offered.has(release.tag)||!ready()||data.busy||data.problem||installationIssue(data.integrity))return
  if(sheet.open){offered.add(release.tag);return}
  // Never interrupt the first-run screens, another dialog, typing or a game on the other monitor.
  if(document.hidden||!document.hasFocus()||document.querySelector('dialog[open]')||
    document.activeElement?.matches(field))return
  sheet.showModal()
  $('update-scroll').scrollTop=0
  offered.add(release.tag)
  $('up-later').focus({preventScroll:true})
 }
 const messages={
  'repair-check':['核对原版签名','Checking the original signature'],'repair-start':['开始修复','Repair started'],
  'scan-intact':['本地清单核对一致','Local files match the inventory'],'scan-damaged':['发现缺失或损坏的文件','Missing or damaged files found'],
  'scan-inventory':['本机校验清单不可用','Local inventory unavailable'],
  'paused':['下载已暂停，可再次开始续传','Paused · start again to resume'],
  'build-mismatch':['构建编号不同，已停止修复','Repair blocked · different build'],
  'absent':['该站暂无此安装包，请切换下载源','File unavailable · choose another source'],
  'slow':['下载过慢，请切换下载源','Slow download · choose another source'],
  'disk-full':['磁盘空间不足，释放空间后可重试','Not enough free space. Free up space and try again.'],
  'cnb-download':['从腾讯 CNB 下载','Downloading from CNB'],'cnb-zip':['从腾讯 CNB 取回安装包','Package via CNB'],
  'cnb-feed':['腾讯 CNB 的清单已验签','CNB manifest verified'],
  'relay-download':['备用加速下载','Downloading via fallback'],'relay-zip':['安装包改走备用加速','Package switched to fallback'],
  'relay-feed':['备用通道已验证清单','Verified manifest via fallback'],'relay-failed':['备用通道不可用','Fallback unavailable'],
  'policy-error':['本次设置未能保存','Preference not saved'],'auto-channel':['自动选择更新通道','Automatic fallback enabled'],
  'direct-channel':['仅走 GitHub','Use GitHub only'],stale:['备用清单较旧，未更新','Stale fallback manifest'],
  'idle':['等待检查','Not checked'],checking:['正在核对 GitHub','Checking GitHub'],
  // Older history entries compared version numbers only.
  current:['未发现更高版本','No higher version found'],partial:['已核对发布版本号','Release number checked'],
  matched:['与发布版一致','Release matches'],'different-build':['同版本，构建不同','Different build'],
  'build-unknown':['本机构建待核对','Build unknown'],'local-newer':['本机版本较高','Local version is newer'],
  'no-release':['尚无正式发布包','No stable release yet'],offline:['检查失败，请检查网络','Offline · retry'],
  invalid:['校验失败，已阻止安装','Verification failed · blocked'],unsigned:['发布文件不完整','Incomplete release'],
  available:['新版可用','Update available'],rate:['GitHub 请求受限，稍后再试','GitHub rate limit · retry later'],
  'download':['开始下载','Download started'],handover:['准备重启','Preparing restart'],booted:['新版启动成功','New build started'],
  'game':['请先退出游戏，再更新','Exit the game before installing'],
  'preparing':['正在核对安装目录','Checking the app folder'],
  'folder':['无法准备更新目录','Cannot prepare the update folder'],
  'install-inventory':['需要修复本机清单','Local inventory needs repair'],
  'install-missing':['安装文件不完整','App files are missing'],
  'install-extra':['发现清单外的项目','Unexpected items in the app folder'],
  'install-link':['安装目录含链接或重解析点','Links or reparse points found'],
  'install-access':['无法安全读取安装目录','Cannot safely inspect the app folder'],
  'install-change':['安装目录已变化','The app folder changed'],
  'wake-migrate':['请先迁移旧版唤醒组件','Move the legacy wake model first'],
  'wake-invalid':['旧版唤醒组件未通过检查','Legacy wake model did not pass verification'],
  'wake-temp':['发现唤醒组件临时目录','Wake model staging folder found'],
  'helper':['更新工具缺失或无效','Updater missing or invalid'],
  'failed':['下载或写入未完成，原版本已保留。','Download or write failed. Your current version is intact.'],
  'package':['安装包检查失败','Package validation failed'],
  'restored':['新版未正常启动，已回退','Startup failed · previous build restored'],
  'install':['更新准备未完成，仍在使用原版','Update preparation failed. Previous version retained.'],
  'install-name':['主程序文件名已改变','Unexpected application filename'],
  'install-parent':['无法核对正在运行的星纬','Could not verify the running app'],
  'install-path':['更新目录与当前程序位置不一致','Update and app locations do not match'],
  'install-worker':['更新工具校验未通过','Update tool verification failed'],
  'install-backup':['无法准备旧版备份目录','Could not prepare the backup folder'],
  'downloading':['正在下载','Downloading'],verifying:['校验与解压','Validating files'],installing:['即将重启','Restarting']
 }
 const label=k=>z(...(messages[k]||['记录','Event']))
 // Short status in the header, one recovery instruction, then relative paths.
 const recovery={
  'install-extra':['在下方查看异常项目。退出后只移走自己确认的额外文件或文件夹，再检查完整性。不确定时，请将完整包解压到新的空目录。','See the affected items below. Quit the app and move only extras you recognize, then verify files again. If unsure, extract the full ZIP to a new, empty folder.'],
  'install-link':['请保留原目录。退出后把完整包解压到新的空目录，不要复制链接、联接点或云端占位文件。','Keep the old folder. Quit the app and extract the full ZIP to a new, empty folder without copying links, junctions or cloud placeholders.'],
  'install-access':['请退出占用文件的程序并检查读取权限，再检查完整性。仍有问题时，请将完整包解压到新的空目录。','Close apps using these files, check read access and verify again. If that fails, extract the full ZIP to a new, empty folder.'],
  'wake-migrate':['从托盘退出星纬，运行发布页的「星纬升级助手」(Star-Latitude-Upgrade-Helper.exe) 迁移唤醒组件。重新打开后再检查完整性。','Quit Star Latitude from the tray. Use Star-Latitude-Upgrade-Helper.exe from the release page to migrate the wake model. Reopen the app and verify files again.'],
  'wake-invalid':['请保留旧目录。将完整包解压到新的空目录，按需在伊森助手里重新下载增强唤醒组件。','Keep the old folder. Extract the full ZIP to a new, empty folder. You can download the enhanced wake model again in Eason.'],
  'wake-temp':['若正在下载唤醒组件，请等下载结束再检查完整性。若下载已中断，请保留原目录，将完整包解压到新的空目录。','Wait for the wake model download to finish and verify again. If it was interrupted, keep the original folder and extract the full ZIP to a new, empty folder.'],
  'install-inventory':['请先选择「修复并重启」。修复会下载同一构建的签名包核对目录。','Choose Repair and restart first. The app will download the signed ZIP for this exact build to check the folder.'],
  'install-missing':['请先选择「修复并重启」补齐缺失文件，再尝试更新。','Choose Repair and restart to restore the missing files before updating.'],
  'install-change':['请重新检查完整性。若构建编号有变化，请重启星纬后再试。','Verify files again. If the build ID changed, restart Star Latitude and try again.'],
  'folder':['请检查程序所在的上级目录能否写入。若在原目录混入其他文件，请保留原目录，将完整包解压到新的空目录。','Check write access to the parent folder. If there are unrelated files, keep the original folder and extract the full ZIP to a new, empty folder.'],
  'package':['已保留原版。请重新检查更新，仍有问题时从发布页下载完整包。','The current version is intact. Check for updates again or download the full ZIP from the release page.'],
  'helper':['请从项目发布页下载完整包，解压到新的空目录。','Download the complete ZIP from the release page and extract it to a new, empty folder.']
 }
 function guidance(reason){return Object.hasOwn(recovery,reason)?z(...recovery[reason]):''}
 function marks(){
  for(const b of document.querySelectorAll('#pages [data-page=help],#section-tabs [data-page=guide],#topics [data-topic]')){
   const topic=b.dataset.topic||'guide',unread=knows.has(topic)&&!seen.has(topic)
   const help=b.dataset.page==='help'
   b.classList.toggle('feature-unread',unread&&!help)
   if(help){
    let badge=b.querySelector('svg .sl-release-dot')
    if(unread&&!badge){
     badge=document.createElementNS('http://www.w3.org/2000/svg','circle')
     badge.classList.add('sl-release-dot')
     for(const [k,v] of Object.entries({cx:20,cy:4,r:3.6,fill:'#ff4757',stroke:'#fff','stroke-width':1.1}))badge.setAttribute(k,v)
     b.querySelector('svg')?.append(badge)
    }
    if(!unread)badge?.remove()
    if(unread)b.setAttribute('aria-description',z('本版本有新内容','New in this version'))
    else b.removeAttribute('aria-description')
   }
   if(unread)b.title=z('有更新，点击查看','View changes')
   else b.removeAttribute('title')
  }
 }
 function read(k){
  if(!knows.has(k)||seen.has(k))return
  seen.add(k);marks()
  const failed=()=>flash(z('已读标记只能保留到本次退出。','Read status lasts for this session only.'))
  api.updateSeen?.(k)?.then?.(ok=>{if(!ok)failed()},failed)
 }
 function topic(id){
  active=id
  const entry=data?.history?.find(h=>h.changes.some(row=>row[0]!=='baseline'&&row[1]===id))
  const rows=entry?.changes.filter(row=>row[0]!=='baseline'&&row[1]===id)||[]
  document.querySelector('#topic .feature-notes')?.remove()
  if(!rows.length)return
  const note=document.createElement('section');note.className='feature-notes'
  add(note,'small','v'+entry.version+'    /    '+z('功能更新','FEATURE UPDATE'))
  for(const item of rows)add(note,'p',z(item[2],item[3]))
  $('topic').querySelector('.condition')?.after(note)
 }
 function list(){
  const host=$('update-notes'),latest=data.manifest
  const sign=[data.version,latest?.version,z('中','en')].join('-')
  if(snapshot===sign)return
  snapshot=sign;host.replaceChildren();$('up-highlights').replaceChildren()
  const device=add(latest?$('up-highlights'):host,'p',z('iPhone / iPad　伊森收音请选电脑麦克风。告警可以在「手机仪表盘」播放，点「•••」查看启用状态。','iPhone / iPad　Use the PC microphone for Eason. Phone dashboard can play alerts. Check the ••• menu for audio status.'))
  device.className='sl-device-note'
  for(const entry of [...(latest?[latest]:[]),...data.history]){
   const sec=add(entry===latest?$('up-highlights'):host,'section',''),header=add(sec,'header','')
   add(header,'b','v'+entry.version+'   '+(latest===entry?z('可更新','Available'):entry===data.history[0]?z('本机版本','Installed'):z('历史记录','Earlier')))
   add(header,'time',entry.date)
   for(const [kind,key,zh,en] of entry.changes){
    const line=add(sec,'div',''),item=add(line,'span',kind==='new'?z('新增','New'):kind==='fix'?z('修复','Fix'):z('改进','Update'))
    item.className='change-'+kind
    if(/^【(?:v?\d+\.\d+\.\d+\s*|Beta\s*\d*\s*)?测试版(?:】|[·\s])/i.test(zh)){line.classList.add('sl-beta-warning');item.textContent=z('注意','Notice')}
    if(zh.startsWith('【实验')){item.textContent=z('实验','Beta');line.classList.add('sl-beta-feature')}
    if(entry!==latest&&kind!=='baseline'){
     const b=add(line,'button',z(zh,en));b.dataset.topic=key;b.onclick=()=>sheet.close()
    }else add(line,'p',z(zh,en))
   }
  }
 }
 function draw(){
  if(!data)return
  // Both labels describe this installation. The feed's latest tag and
  // manifest are only the offered release, even during a download.
  const version=data.version||data.history?.[0]?.version
  for(const el of document.querySelectorAll('[data-installed-version]')){
   const text=version?el.dataset.installedVersion+version:'—'
   if(el.textContent!==text)el.textContent=text
  }
  marks()
  const progress=data.progress,available=data.state==='available',head=data.head?.slice(0,7)||'—'
  const isNew=data.source==='different',restored=data.boot==='restored'
  const same=data.source==='same',diff=data.state==='different-build'
  const block=data.integrity?.blocker,issue=data.problem||installationIssue(data.integrity)
  const header=progress?label(progress.step)+(progress.step==='preparing'?'':' '+progress.percent+'%'):issue?label(issue):
      restored?label('restored'):available?label('available')+'  '+data.manifest.version:label(data.state)
  $('revision-label').textContent=header
  $('revision').classList.toggle('update-alert',available||diff||restored||!!issue)
  $('revision').classList.toggle('update-failed',!!issue||['invalid','offline','rate','stale'].includes(data.state))
  $('revision').title=header
  $('update-summary').textContent=header
  // Compare local and signed release IDs independently from the moving main branch.
  const main=same?z('主分支一致','Main matches'):isNew?z('主分支有改动','Main differs'):z('主分支未核对','Main not checked')
  const short=id=>id?.slice(0,7)||'—'
  const build=diff||data.state==='matched'
  const refs=build?[z('本机 ','Local ')+short(data.current),z('发布版 ','Release ')+short(data.releaseCommit)]:
   [z('本机 ','Local ')+short(data.current)]
  if(data.resumeAt>Date.now()){
   const retry=new Date(data.resumeAt).toLocaleString(z('zh-CN','en-GB'),{hour12:false})
   refs.push(z('GitHub 限流，','GitHub rate limit, ')+retry+z(' 后可重查源码',' · retry source after this time'))
  }else refs.push(main+(data.head?' '+head:''))
  $('up-remote').textContent=refs.join('  ·  ')
  $('up-remote').title=[data.current,data.releaseCommit,data.head].filter(Boolean).join(' / ')
  const checked=[data.latest||label(data.state)]
  if(data.checked)checked.push(new Date(data.checked).toLocaleString(z('zh-CN','en-GB'),{hour12:false}))
  if(data.viaRelay)checked.push(data.mirror==='CNB'?'CNB':'GH-Proxy')
  else if(data.releaseCommit)checked.push('GitHub')
  if(data.relayFailed)checked.push(label('relay-failed'))
  $('up-checked').textContent=checked.join('  ·  ')
  let note=z('每次启动对照 GitHub 主分支和正式发布版。只有通过验证的 Windows 版本才能在这里安装。','Startup checks main and stable releases. Only verified Windows releases can be installed here.')
  if(available){
   note=data.enabled?z('选择「本次不更新」，下次打开星纬还会提醒。确认更新后，星纬会下载并校验安装包，在原位置更新、重启，旧版保留在旁边。','Choose “Not this time” to be reminded when you reopen the app. On confirmation, Star Latitude downloads, verifies, updates in place and restarts. A backup stays next to the app.'):z('当前为源码运行或非完整安装目录，请在发布页下载完整包。','Install the complete release to enable in-app updates.')
  }else if(diff){
   note=z('本机与公开版的构建编号不同，当前无需操作。有更高版本时，可直接在星纬内更新并重启。','Same version, different build. No action needed. When a higher version is available, update and restart here.')
  }else if(data.state==='matched'){
   note=isNew?z('签名清单与本机构建一致。主分支有变化，暂未发布更高版本的安装包。','Your build matches the signed release. Main has changed, but no newer installer has been published.'):
    z('已核对签名清单，本机与公开版的构建编号一致。','The local build ID matches the signed release manifest.')
  }else if(data.state==='build-unknown'){
   note=z('已核验发布清单，但本机缺少构建编号，无法确认两个版本是否一致。','The release is verified, but the local build ID is unavailable for comparison.')
  }else if(data.state==='local-newer'){
   note=z('当前发布版本号较低，已保留本机版本。','The published version is older. Your current version has been kept.')
  }else if(data.state==='stale'){
   note=z('备用站返回的版本早于已核验版本，已阻止安装。','The fallback returned an older release. Installation blocked.')
  }
  if(!progress && issue){
   const reason=issue
   const tip=(['install-inventory','install-missing'].includes(reason)&&data.integrity?.canRepair===false?guidance('helper'):guidance(reason))||({
    'install-name':z('从托盘退出。请从完整解压目录启动原名 Star Latitude.exe，别给主程序改名。','Quit from the tray and launch the original Star Latitude.exe from a complete extraction.'),
    'install-parent':z('请从托盘退出所有星纬窗口，再以普通用户启动一个实例。','Exit all instances from the tray, then start one instance as a standard user.'),
    'install-path':z('从托盘退出，直接从本机独立目录运行主程序。','Quit from the tray and run the app from its own local folder.'),
    'install-backup':z('核对安装目录的上一级可写且有足够空间。请保留已有备份。','Check the parent folder for write access and available space. Keep existing backups.'),
    'install-worker':guidance('helper'),
    'install':z('请从托盘退出，把整个程序文件夹移至本机可写的二级目录再试。','Quit from the tray and retry from a writable folder one level below a local drive root.'),
   })[reason]
   if(typeof tip==='string')note=tip
  }
  if(progress?.channel)note=z('下载完成后会核对签名对应的大小和 SHA-256，确认无误再安装。','The app will verify the size and SHA-256 against the signed release before installing.')
  else if(data.problem==='paused')note=z('已保留下载进度。再次选择更新或修复即可继续，切换下载源也能接着下。','Progress saved. Start the update or repair again to resume, even from another source.')
  else if(data.problem==='invalid')note=z('文件与签名清单不符，已阻止安装。请重新检查更新。','The file does not match the signed manifest. Installation was blocked. Check again.')
  else if(data.problem==='offline'||data.problem==='absent')note=z('下载未完成。选另一个下载源再试，已有进度会保留。','Download incomplete. Select another source and retry. Your progress has been saved.')
  $('up-msg').textContent=note
  // In offer mode the footer hides both release links. Keep them available
  // whenever the remedy is the separate helper or a fresh full ZIP.
  const needsFiles=!!installationIssue(data.integrity)||['folder','helper','install-name','install-worker','package'].includes(issue)
  const notice=!!offer()&&!needsFiles,channel=data.channel||(data.allowMirror===false?'GitHub':'auto')
  sheet.dataset.offer=String(notice)
  $('up-later').hidden=!notice||!!data.busy
  sheet.classList.toggle('update-in-progress',!!progress&&notice)
  $('up-check').disabled=!!data.busy
  sheet.querySelectorAll('.update-routes button').forEach(button=>{
   button.disabled=!!data.busy&&!data.switchable
   button.setAttribute('aria-pressed',String(button.dataset.channel===channel))
  })
  const transferring=!!progress?.channel
  $('up-transfer').hidden=!transferring
  $('up-pause').disabled=!data.switchable
  if(transferring){
   const mb=v=>(v/1048576).toFixed(1),bps=progress.speed||0
   const speed=bps<1048576?Math.round(bps/1024)+' KiB/s':mb(bps)+' MiB/s'
   $('up-bytes').textContent=progress.channel+'  ·  '+mb(progress.received)+' / '+mb(progress.bytes)+' MiB  ·  '+speed+
    (progress.resumed?z('  ·  续传','  ·  Resuming'):'')
  }
  const hints={slow:z('持续低速，已切换下载源。','Switched sources because the download was slow.'),offline:z('连接中断，正在重新连接。','Connection lost. Reconnecting.'),restart:z('此站不支持续传，已从头下载。','This server cannot resume. Restarting the download.'),switch:z('已按你的选择切换下载源。','Switched to your selected source.')}
  $('up-route-note').textContent=hints[progress?.cause]||(channel==='auto'?
   z('连续低速或连接中断会尝试备用站。下载时也可手动切换。','Switches after a slowdown or disconnect. You can also change sources mid-download.'):
   z('只使用 '+channel+'。选择「自动」可恢复自动换源。','Using '+channel+' only. Select Auto to allow other sources.'))
  const h=data.integrity,canInspect=data.packaged??data.enabled
  $('up-scan').disabled=!!data.busy||!canInspect
  $('up-repair').hidden=!!block||!h?.canRepair||!['inventory','damaged','intact'].includes(h?.state)
  $('up-repair').disabled=!!data.busy
  const health={
   scanning:()=>z('正在核对本机文件','Checking local files')+(h.total?'  '+h.checked+' / '+h.total:'…'),
   inventory:()=>z('无法读取有效的 SHA256.txt。','SHA256.txt is missing or invalid.'),
   damaged:()=>z('缺失 '+h.missing+'，不一致 '+h.changed+'，无法读取 '+h.unreadable+'。',h.missing+' missing, '+h.changed+' changed, '+h.unreadable+' unreadable.'),
   intact:()=>z('已核对 '+h.total+' 个文件，与本机清单一致。',h.total+' files match the local inventory.')
  }
  const {extraFiles=0,extraFolders=0,links=0,unreadable=0}=h||{}
  const details=block?z('额外文件 '+extraFiles+'，额外目录 '+extraFolders+'，链接 '+links+'，无法读取 '+unreadable+'。未移动或删除任何文件。','Extra files: '+extraFiles+' · Extra folders: '+extraFolders+' · Links: '+links+' · Unreadable: '+unreadable+'. No files moved or deleted.'):''
  $('up-health').textContent=details||(health[h?.state]?.()||(canInspect?
   z('本地核对安装文件，不上传日志。','Checks installed files locally. No logs are uploaded.'):
   z('请在完整安装目录中检查。','Open the installed app to verify files.')))+
   (h?.canRepair===false?z(' 无法确认版本，请重新解压完整包。',' Build unknown. Extract a fresh copy of the full ZIP.'):'')
  const expansion=issue&&h?.examples?.length?issue:''
  if(expansion!==expanded){
   expanded=expansion;$('up-issues').open=!!expansion
  }
  $('up-issues').hidden=!h?.examples?.length
  if(h?.examples?.length){
   const paths=$('up-paths');paths.replaceChildren()
   for(const item of h.examples)add(paths,'li',item.name)
  }
  $('up-label').textContent=notice?z('发现新版本 ','New release ')+data.manifest.tag:z('版本与更新','Releases')
  $('up-install').hidden=!notice||!!progress
  $('up-install').textContent=data.problem==='paused'?z('继续更新','Resume update'):z('更新并重启','Update and restart')
  $('up-install').disabled=!!data.busy||!!installationIssue(h)
  $('up-progress').hidden=!progress
  if(progress)$('up-progress').value=progress.percent
  if(transferring||h?.state==='scanning')return
  if(active)topic(active)
  list()
  $('update-events').replaceChildren()
  for(const entry of (data.events||[]).slice().reverse())add($('update-events'),'div',new Date(entry.when).toLocaleString(z('zh-CN','en-GB'),{hour12:false})+'    '+label(entry.code))
 }
 function receive(next){
  if(!next||!Array.isArray(next.history))return
  data=next
  for(const entry of next.read||[])seen.add(entry)
  knows=new Set(['orientation','guide',...next.history.flatMap(h=>h.changes.filter(v=>v[0]!=='baseline').map(v=>v[1]))])
  draw();consider()
 }
 const reconsider=()=>requestAnimationFrame(consider)
 window.addEventListener('focus',reconsider)
 document.addEventListener('visibilitychange',reconsider)
 document.addEventListener('close',reconsider,true)
 document.addEventListener('focusout',e=>{if(e.target.matches?.(field))reconsider()})
 $('revision').onclick=()=>{
  if(!sheet.open)sheet.showModal()
  if(offer())offered.add(data.manifest.tag)
  $('update-scroll').scrollTop=0;draw()
 }
 for(const b of sheet.querySelectorAll('.update-routes button'))b.onclick=async()=>{
  try{receive(await api.updateSource(b.dataset.channel))}
  catch{draw();flash(label('policy-error'))}
 }
 $('up-scan').onclick=async()=>{try{receive(await api.updateScan())}catch{flash(label('failed'))}}
 $('up-repair').onclick=async()=>{try{await api.updateRepair()}catch{flash(label('failed'))}}
 $('up-pause').onclick=()=>api.updatePause()
 $('up-check').onclick=async()=>receive(await api.updateCheck())
 $('up-later').onclick=()=>sheet.close()
 $('up-install').onclick=async()=>{
  const tag=offer()?.tag
  if(!tag||data.busy||installationIssue(data.integrity))return
  const answer=await api.updateInstall(data.channel||(data.allowMirror===false?'GitHub':'auto'),tag)
  if(answer==='later'&&offer()?.tag===tag&&sheet.open)sheet.close()
 }
 $('up-close').onclick=()=>sheet.close()
 api.onUpdateReopen?.(()=>{
  offered.clear()
  reconsider()
 })
 api.onUpdate?.(receive)
 api.updateState?.().then(receive)
 return {marks,topic,read,draw,consider}
}
