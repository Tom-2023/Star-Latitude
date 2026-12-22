// The renderer receives validated display data. It cannot specify a URL, an archive or an executable.
export function updates({api,z,flash}){
 const $=id=>document.getElementById(id), sheet=$('update-sheet')
 const add=(parent,tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 let data,seen=new Set(),knows=new Set(),snapshot='',active=''
 const messages={
  'idle':['等待检查','Not checked'],checking:['正在核对 GitHub','Checking GitHub'],
  'current':['已是最新发布版','Latest release'],partial:['发布版已核对，源码检查失败','Release checked, source offline'],
  'no-release':['尚无正式发布包','No stable release yet'],offline:['检查失败，请检查网络','Offline · retry'],
  invalid:['校验失败，已阻止安装','Verification failed · blocked'],unsigned:['发布文件不完整','Incomplete release'],
  available:['新版可用','Update available'],rate:['GitHub 请求受限，稍后再试','GitHub rate limit · retry later'],
  'download':['开始下载','Download started'],handover:['准备重启','Preparing restart'],booted:['新版启动成功','New build started'],
  'game':['请先退出游戏，再更新','Exit the game before installing'],
  'folder':['需使用独立、完整且可写的解压目录。请将自建文件移到其他目录后重试。','Extract to a separate writable folder. Keep personal files outside that directory.'],
  'helper':['换版程序不可用。请重新下载官方项目的完整压缩包。','Updater missing or invalid. Download the complete project release.'],
  'failed':['下载或写入未完成，原版本已保留。','Download or write failed. Your current version is intact.'],
  'package':['安装包检查失败，原版本已保留。','Package validation failed. Current installation retained.'],
  'restored':['新版未正常启动，已回退','Startup failed · previous build restored'],
  'install':['更新程序未能启动','Unable to start the installer'],
  'downloading':['正在下载','Downloading'],verifying:['校验与解压','Validating files'],installing:['即将重启','Restarting']
 }
 const label=k=>z(...(messages[k]||['记录','Event']))
 function marks(){
  for(const b of document.querySelectorAll('#pages [data-page=guide],#topics [data-topic]')){
   const topic=b.dataset.topic||'guide',unread=knows.has(topic)&&!seen.has(topic)
   b.classList.toggle('feature-unread',unread)
   if(unread)b.title=z('本版有更新，点击查看','Updated in this release')
   else b.removeAttribute('title')
  }
 }
 function read(k){
  if(!knows.has(k)||seen.has(k))return
  seen.add(k);marks()
  api.updateSeen?.(k)?.then?.(ok=>{if(!ok)flash(z('已读标记只能保留到本次退出。','Read status lasts for this session only.'))})
 }
 function topic(id){
  active=id;const rows=data?.history?.[0]?.changes?.filter(x=>x[1]===id)||[]
  document.querySelector('#topic .feature-notes')?.remove()
  if(!rows.length)return
  const note=document.createElement('section');note.className='feature-notes'
  add(note,'small',data.edition+'    /    '+z('本版变化','IN THIS RELEASE'))
  for(const item of rows)add(note,'p',z(item[2],item[3]))
  $('topic').querySelector('.condition')?.after(note)
 }
 function list(){
  const host=$('update-notes'),latest=data.manifest
  const sign=[data.version,latest?.version,z('中','en')].join('-')
  if(snapshot===sign)return
  snapshot=sign;host.replaceChildren()
  for(const entry of [...(latest?[latest]:[]),...data.history]){
   const sec=add(host,'section',''),header=add(sec,'header','')
   add(header,'b','v'+entry.version+'   '+(latest===entry?z('可更新','Available'):entry===data.history[0]?z('本机版本','Installed'):z('历史记录','Earlier')))
   add(header,'time',entry.date)
   for(const [kind,key,zh,en] of entry.changes){
    const line=add(sec,'div',''),item=add(line,'span',kind==='new'?z('新增','New'):kind==='fix'?z('修复','Fix'):z('改进','Update'))
    item.className='change-'+kind
    if(entry===data.history[0]){
     const b=add(line,'button',z(zh,en));b.dataset.topic=key;b.onclick=()=>sheet.close()
    }else add(line,'p',z(zh,en))
   }
  }
 }
 function draw(){
  if(!data)return
  marks()
  const progress=data.progress,available=data.state==='available',head=data.head?.slice(0,7)||'—'
  const isNew=data.source==='different',restored=data.boot==='restored'
  const same=data.source==='same'
  const header=progress?label(progress.step)+' '+progress.percent+'%':data.problem?label(data.problem):
      restored?label('restored'):available?label('available')+'  '+data.manifest.version:isNew?z('源码已变更','Source changed'):label(data.state)
  $('revision-label').textContent=header
  $('revision').classList.toggle('update-alert',available||isNew||restored||!!data.problem)
  $('revision').classList.toggle('update-failed',!!data.problem||['invalid','offline','rate'].includes(data.state))
  $('revision').title=header
  $('update-summary').textContent=header
  $('up-remote').textContent=(same?z('源码一致','Source matches'):isNew?z('源码有变化','Source changed'):z('源码未核对','Source unknown'))+'  ·  main '+head+'   /   '+z('本机 ','Local ')+(data.current?.slice(0,7)||'—')
  $('up-checked').textContent=(data.latest||label(data.state))+(data.checked?'    ·    '+new Date(data.checked).toLocaleString(z('zh-CN','en-GB'),{hour12:false}):'')
  $('up-msg').textContent=available?(data.enabled?z('已验证更新清单签名。重启前会核对下载包和全部文件，并在同一目录旁保留旧版本。','Manifest verified. The package and its files are checked before restart. The preceding build is kept alongside the application.'):z('当前为源码运行或非完整安装目录，请在发布页下载完整包。','Install the complete release to enable in-app updates.')):z('每次启动对照 GitHub 主分支和正式发布版。只有通过验证的 Windows 版本才能在这里安装。','Startup checks main and stable releases. Only verified Windows releases can be installed here.')
  $('up-check').disabled=!!data.busy
  $('up-install').hidden=!available||!data.enabled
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
  knows=new Set(['guide',...next.history[0].changes.map(v=>v[1])])
  draw()
 }
 $('revision').onclick=()=>{sheet.showModal();$('update-scroll').scrollTop=0;draw()}
 $('up-check').onclick=async()=>receive(await api.updateCheck())
 $('up-install').onclick=async()=>{await api.updateInstall()}
 $('up-close').onclick=()=>sheet.close()
 api.onUpdate?.(receive)
 api.updateState?.().then(receive)
 return {marks,topic,read,draw}
}
