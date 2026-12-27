// The renderer receives validated display data. It cannot specify a URL, an archive or an executable.
export function updates({api,z,flash,ready=()=>true}){
 const $=id=>document.getElementById(id), sheet=$('update-sheet')
 const add=(parent,tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 let data,seen=new Set(),knows=new Set(),snapshot='',active=''
 const offered=new Set()
 // document.activeElement is the Material host while typing in its shadow input.
 const field='input,textarea,select,[contenteditable]:not([contenteditable="false"]),md-outlined-text-field,md-filled-text-field,md-outlined-select,md-filled-select'
 function offer(){
  return data?.state==='available'&&data.enabled&&data.manifest?.tag&&data.manifest.changes?.length?data.manifest:null
 }
 function consider(){
  const release=offer()
  if(!release||offered.has(release.tag)||!ready()||data.busy||data.problem)return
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
  'folder':['需使用独立、完整且可写的解压目录。请将自建文件移到其他目录后重试。','Extract to a separate writable folder. Keep personal files outside that directory.'],
  'helper':['更新工具缺失或校验未通过。请从官方项目页重新下载完整压缩包。','Updater missing or invalid. Download the complete project release.'],
  'failed':['下载或写入未完成，原版本已保留。','Download or write failed. Your current version is intact.'],
  'package':['安装包检查失败，原版本已保留。','Package validation failed. Current installation retained.'],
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
 function marks(){
  for(const b of document.querySelectorAll('#pages [data-page=help],#section-tabs [data-page=guide],#topics [data-topic]')){
   const topic=b.dataset.topic||'guide',unread=knows.has(topic)&&!seen.has(topic)
   b.classList.toggle('feature-unread',unread)
   if(unread)b.title=z('有更新，点击查看','View changes')
   else b.removeAttribute('title')
  }
 }
 function read(k){
  if(!knows.has(k)||seen.has(k))return
  seen.add(k);marks()
  api.updateSeen?.(k)?.then?.(ok=>{if(!ok)flash(z('已读标记只能保留到本次退出。','Read status lasts for this session only.'))})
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
  const header=progress?label(progress.step)+' '+progress.percent+'%':data.problem?label(data.problem):
      restored?label('restored'):available?label('available')+'  '+data.manifest.version:label(data.state)
  $('revision-label').textContent=header
  $('revision').classList.toggle('update-alert',available||diff||restored||!!data.problem)
  $('revision').classList.toggle('update-failed',!!data.problem||['invalid','offline','rate','stale'].includes(data.state))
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
  if(!progress && data.problem){
   const reason=data.problem
   const tip=({
    'install-name':z('从托盘退出。请从完整解压目录启动原名 Star Latitude.exe，别给主程序改名。','Quit from the tray and launch the original Star Latitude.exe from a complete extraction.'),
    'install-parent':z('请从托盘退出所有星纬窗口，再以普通用户启动一个实例。','Exit all instances from the tray, then start one instance as a standard user.'),
    'install-path':z('从托盘退出，直接从本机独立目录运行主程序。','Quit from the tray and run the app from its own local folder.'),
    'install-backup':z('核对安装目录的上一级可写且有足够空间。请保留已有备份。','Check the parent folder for write access and available space. Keep existing backups.'),
    'install-worker':label('helper'),
    'install':z('请从托盘退出，把整个程序文件夹移至本机可写的二级目录再试。','Quit from the tray and retry from a writable folder one level below a local drive root.'),
    'helper':label('helper'),'folder':label('folder'),'package':label('package')
   })[reason]
   if(typeof tip==='string')note=tip+z(' 请勿合并临时目录或单独运行 runner.exe。',' Do not merge staging folders or launch runner.exe manually.')
  }
  $('up-msg').textContent=note
  $('up-relay').checked=data.allowMirror!==false
  $('up-relay').disabled=!!data.busy
  $('up-check').disabled=!!data.busy
  const notice=!!offer()
  sheet.dataset.offer=String(notice)
  $('up-later').hidden=!notice
  $('up-source-wrap').hidden=!notice
  $('up-source').disabled=!!data.busy
  $('up-source').querySelector('option[value=auto]').disabled=data.allowMirror===false
  if(data.allowMirror===false&&$('up-source').value==='auto')$('up-source').value='GitHub'
  $('up-label').textContent=notice?z('发现新版本 ','New release ')+data.manifest.tag:z('版本与更新','Releases')
  $('up-install').hidden=!notice
  $('up-install').disabled=!!data.busy
  $('up-progress').hidden=!progress
  if(progress)$('up-progress').value=progress.percent
  if(active)topic(active)
  list()
  $('update-events').replaceChildren()
  for(const entry of (data.events||[]).slice().reverse())add($('update-events'),'div',new Date(entry.when).toLocaleString(z('zh-CN','en-GB'),{hour12:false})+'    '+label(entry.code))
 }
 function receive(next){
  if(!next||!Array.isArray(next.history))return
  data=next
  for(const entry of next.read||[])seen.add(entry)
  knows=new Set(['guide',...next.history.flatMap(h=>h.changes.filter(v=>v[0]!=='baseline').map(v=>v[1]))])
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
 $('up-relay').onchange=async()=>{
  try{receive(await api.updatePolicy($('up-relay').checked))}
  catch{draw();flash(label('policy-error'))}
 }
 $('up-check').onclick=async()=>receive(await api.updateCheck())
 $('up-later').onclick=()=>sheet.close()
 $('up-install').onclick=async()=>{
  const tag=offer()?.tag
  if(!tag||data.busy)return
  const answer=await api.updateInstall($('up-source').value,tag)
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
