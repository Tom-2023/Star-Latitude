// This view never receives file names or paths. Selection, validation and
// permission to serve a local background are handled by the desktop process.
const fields=[
 ['cpu','CPU 占用','CPU load'],['gpu','显卡占用','GPU load'],['ram','内存','RAM'],['vram','显存','VRAM'],
 ['gpuPower','显卡功耗','GPU power'],['gpuTemp','显卡温度','GPU temp'],['gpuFan','显卡风扇','GPU fan'],
 ['cpuTemp','CPU 温度','CPU temp'],['cpuPower','CPU 功耗','CPU power']
]
const names=fields.map(f=>f[0]),main=names.slice(0,5)
const delays=[5,10,15,30,60,120,300]
const builtins=[['theme','跟随主题','Match theme'],['nyx','尼克斯 I','Nyx I'],['dawn','晨曦','Dawn'],['veil','星纱','Nebula Veil']]
const sources=[['image','单张图片','Image'],['video','静音视频','Muted video'],['folder','图片文件夹','Image folder']]
const errors={
 unavailable:['暂时无法读取背景，请检查文件是否仍在原处。','Background unavailable. Check that the file is still there.'],
 empty:['未找到支持的图片，请检查文件夹后重新扫描。','No supported images found. Check the folder, then scan again.'],
 'bad-file':['无法读取，请换用支持的本地图片或视频。','Could not open that file. Choose a supported local image or video.'],
 busy:['另一个选择窗口仍在打开，请先完成选择。','Finish the other selection first.'],
 invalid:['此选项不可用，请重新选择。','That option is unavailable. Choose again.'],
 save:['未能保存，请检查本机存储空间。','Could not save. Check available disk space.']
}
const make=(tag,cls,txt='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
const selected=(b,on)=>b.setAttribute('aria-pressed',String(on))
export function standbySettings(root,api,prefs,z){
 const get=id=>root.querySelector('#'+id)
 const group=(id,choices,field)=>{
  const el=get(id)
  const rows=choices.map(([key,zh,en])=>{
   const b=make('button','sb-choice')
   b.type='button';b.dataset[field]=key
   if(field==='pick'){
    const drawing={image:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.1',video:'M3 6h13v13H3zM16 10l5-3v11l-5-3',folder:'M3 5h7l2 2h9v12H3zM3 10h18'}
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',drawing[key]);svg.append(path);b.append(svg)
   }
   if(field==='art'||field==='layout'){
    const swatch=make('i','sb-swatch');swatch.setAttribute('aria-hidden','true');b.append(swatch)
   }
   const label=make('span','sb-label');b.append(label)
   el.append(b)
   return {key,b,label,zh,en}
  })
  return value=>{
   for(const {key,b,label,zh,en} of rows){
    label.textContent=z(zh,en)
    selected(b,key===value)
   }
  }
 }
 const preset=group('idleStatsPreset',[['main','主要信息','Main'],['all','全部','All'],['custom','自定义','Custom']],'preset')
 const layout=group('idleStatsLayout',[['strip','横条','Strip'],['tiles','仪表卡','Tiles'],['rings','圆形表','Rings']],'layout')
 const art=group('idleArt',builtins,'art'),files=group('idleFiles',sources,'pick')
 const enable=get('idleStats'),share=get('idleShare'),interval=get('idleSeconds')
 const fieldButtons=fields.map(([key,zh,en])=>{
  const b=make('button','sb-choice')
  b.type='button';b.dataset.meter=key
  const rank=make('i','sb-rank'),label=make('span','sb-label')
  rank.setAttribute('aria-hidden','true');b.append(rank,label);get('idleStatsFields').append(b)
  return {b,key,rank,label,zh,en}
 })
 for(const seconds of delays){
  const opt=document.createElement('option');opt.value=String(seconds)
  interval.append(opt)
 }
 let current=[],snapshot='',status=null,busy=false,issue='',ready=false,low=false
 const local=()=>sources.some(([key])=>key===status?.kind)
 const groupLabels=()=>[
  ['idleStatsPreset','信息范围','Metrics'],['idleStatsLayout','监测布局','Monitor layout'],
  ['idleStatsFields','选择与排列指标','Select and order metrics'],['idleArt','内置背景','Built-in backgrounds'],
  ['idleFiles','选择本机文件','Choose local media']
 ]
 function paintMedia(){
  const folder=status?.kind==='folder',sharing=status?.shared===true
  art(local()?'':status?.key||(status?.kind==='theme'?'theme':''))
  files(status?.kind)
  share.selected=sharing;share.ariaLabel=z('允许已配对的移动设备读取此背景','Allow paired devices to access this background')
  get('idleFolder').hidden=!folder
  get('idleConsent').hidden=!local()
  get('idleConsent').querySelector('p').textContent=status?.kind==='video'?
   z('待机时静音播放。允许后会传输原视频，包含原有音轨。重新选取后需再次授权。','Playback is muted. Sharing sends the original video, including its audio track. Selecting a file again resets access.'):
   z('仅电脑副屏可见。允许后，配对设备可以读取所选图片。重新选取后需再次授权。','PC display only by default. Allow paired devices to read the selected images. Selecting media again resets access.')
  get('idleFormats').hidden=local()&&folder
  get('idleException').hidden=status?.kind!=='video'||!low
  get('idleCurrent').textContent=folder?z('共 '+status.count+' 张',status.count+' image'+(status.count===1?'':'s')):
    local()?(sharing?z('已允许移动设备读取','Paired devices allowed'):z('仅电脑副屏','PC display only')):''
  get('idleCurrent').hidden=!get('idleCurrent').textContent
  const note=get('idleIssue')
  note.textContent=issue?z(...(errors[issue]||errors.unavailable)):''
  note.hidden=!note.textContent
  for(const option of interval.options){
   const seconds=Number(option.value)
   option.textContent=seconds<60?seconds+z(' 秒',' s'):seconds/60+z(' 分钟',' min')
  }
  interval.value=String(status?.seconds||30)
  get('idleMedia').setAttribute('aria-busy',String(busy))
  for(const el of get('idleMedia').querySelectorAll('button,md-switch,select')){
   el.disabled=busy||!ready||typeof api?.idleMedia!=='function'||(el===share&&!sharing&&!status?.count)
  }
 }
 async function media(op,value){
  if(busy||!ready)return
  if(typeof api?.idleMedia!=='function'){issue='unavailable';paintMedia();return}
  busy=true;issue='';paintMedia()
  try{
   const result=await api.idleMedia(op,value)
   if(result?.ok===true){
    const {kind,key,seconds,count,shared}=result
    status={kind,key,seconds:delays.includes(seconds)?seconds:30,
     count:Number.isInteger(count)&&count>=0&&count<=250?count:0,shared:shared===true}
   }else if(result?.error!=='cancelled')issue=result?.error||'unavailable'
  }catch{issue='unavailable'}
  finally{busy=false;paintMedia()}
 }
 function render(s){
  const enabled=s.idleStats===true,style=['tiles','rings'].includes(s.idleStatsLayout)?s.idleStatsLayout:'strip'
  const mode=['custom','all'].includes(s.idleStatsPreset)?s.idleStatsPreset:'main'
  const chosen=Array.isArray(s.idleStatsFields)?[...new Set(s.idleStatsFields)].filter(id=>names.includes(id)):[]
  const signature=JSON.stringify([s.ui,s.accepted,s.lowMemory,enabled,style,mode,chosen])
  if(snapshot===signature)return
  snapshot=signature;ready=s.accepted===true;low=s.lowMemory===true;current=chosen.length?chosen:main
  for(const [id,zh,en] of groupLabels())get(id).setAttribute('aria-label',z(zh,en))
  enable.ariaLabel=z('待机时显示电脑性能','Show PC performance on standby')
  enable.selected=enabled
  get('idleOptions').hidden=!enabled
  get('idleCustom').hidden=mode!=='custom'
  get('idleSensorNote').textContent=mode==='custom'?z('按点选顺序显示，至少保留一项。取消后再选可移到末尾。','Select in display order. Keep at least one. Deselect and reselect to move an item to the end.'):
    mode==='all'?z('显示全部九项，包括显卡风扇、CPU 和显卡的温度与功耗。','All nine metrics, including GPU fan speed, CPU and GPU temperatures and power.'):
    z('CPU、显卡占用、内存、显存和显卡功耗。有温度数据时会附在占用率旁。','CPU and GPU load, RAM, VRAM and GPU power. Temperatures appear beside load when available.')
  preset(mode);layout(style)
  for(const {b,key,label,rank,zh,en} of fieldButtons){
   const n=current.indexOf(key)+1
   selected(b,!!n)
   b.disabled=!!n&&current.length===1
   rank.textContent=n?String(n):'+'
   label.textContent=z(zh,en)
   b.ariaLabel=label.textContent+(n?z('，第 '+n+' 项',', position '+n):'')
  }
  paintMedia()
 }
 enable.addEventListener('change',()=>prefs.change('idleStats',enable.selected))
 share.addEventListener('change',()=>{if(local())void media('share',share.selected)})
 interval.addEventListener('change',()=>{if(status?.kind==='folder')void media('seconds',Number(interval.value))})
 root.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b||b.disabled||!ready)return
  const {preset,layout,art,pick,meter}=b.dataset
  if(preset||layout){
   if(b.getAttribute('aria-pressed')!=='true')prefs.change(preset?'idleStatsPreset':'idleStatsLayout',preset||layout)
  }else if(meter&&names.includes(meter)){
   const chosen=current.includes(meter)?current.filter(v=>v!==meter):[...current,meter]
   if(chosen.length)prefs.change('idleStatsFields',chosen)
  }else if(art&&b.getAttribute('aria-pressed')!=='true')void media('choose',art)
  else if(pick)void media('pick',pick)
  else if(b.id==='idleRescan')void media('rescan')
 })
 return {render,enter:()=>media('get')}
}
