// Local music belongs to the PC. Only the native picker ever sees a path.
// This panel is reattached after the translated alert rows are rebuilt.
export function quantumMusic(root,prefs,z){
 if(typeof prefs.quantumMusic!=='function')return
 const box=document.createElement('section')
 box.id='quantum-music'
 box.setAttribute('aria-labelledby','qm-title')
 const $=selector=>box.querySelector(selector)
 const button=key=>$('[data-qm="'+key+'"]')
 const defaults={enabled:false,name:'',available:false,previewing:false,busy:false,volume:28,fadeIn:1,fadeOut:2}
 let state=defaults,lang='',active=false,muted=false,confirming=false,pending='',serial=0,events=0
 function mount(){
  const choices=[0,1,2,3].map(n=>'<option value="'+n+'">'+(n?n+z(' 秒',' s'):z('关闭','Off'))+'</option>').join('')
  // Translated constant strings only. Filenames and errors go through textContent.
  box.innerHTML='<header>'+
   '<svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 16v4m5-9v14m6-19v24m6-18v12m6-15v18m5-12v6"/></svg>'+
   '<div><h3 id="qm-title">'+z('量子音乐','Quantum music')+'</h3><bdi id="qm-track"></bdi></div>'+
   '<div class="qm-actions">'+
    '<button type="button" data-qm="preview"></button>'+
    '<button type="button" data-qm="pick"></button>'+
    '<button type="button" data-qm="remove">'+z('移除','Remove')+'</button>'+
    '<button type="button" role="switch" data-qm="toggle" aria-label="'+z('量子音乐','Quantum music')+'"><span></span><i aria-hidden="true"></i></button>'+
   '</div></header>'+
   '<div class="qm-confirm" hidden><span>'+z('仅取消关联，保留电脑上的原文件。','Unlink this track? The original file stays on this PC.')+'</span>'+
    '<button type="button" data-qm="cancel">'+z('取消','Cancel')+'</button>'+
    '<button type="button" data-qm="confirm">'+z('确认移除','Unlink')+'</button></div>'+
   '<div class="qm-levels" hidden>'+
    '<label>'+z('音乐音量','Volume')+'<input type="range" min="0" max="100" step="1" id="qm-volume" aria-label="'+z('量子音乐音量','Quantum music volume')+'"><output for="qm-volume"></output></label>'+
    '<label>'+z('淡入','Fade in')+'<select id="qm-in">'+choices+'</select></label>'+
    '<label>'+z('淡出','Fade out')+'<select id="qm-out">'+choices+'</select></label></div>'+
   '<p id="qm-hint"></p><p id="qm-status" role="status" hidden></p>'
  button('pick').onclick=()=>run('pick')
  button('toggle').onclick=()=>run('set',{enabled:!state.enabled})
  button('preview').onclick=()=>run(state.previewing?'stop':'preview')
  button('remove').onclick=()=>{confirming=true;paint();button('cancel').focus()}
  button('cancel').onclick=()=>{confirming=false;paint();button('remove').focus()}
  button('confirm').onclick=()=>run('remove')
  const level=$('#qm-volume')
  level.oninput=()=>$('output').textContent=level.value+'%'
  level.onchange=()=>run('set',{volume:Number(level.value)})
  $('#qm-in').onchange=e=>run('set',{fadeIn:Number(e.target.value)})
  $('#qm-out').onchange=e=>run('set',{fadeOut:Number(e.target.value)})
 }
 function paint(){
  if(!lang)return
  const {available,enabled,previewing,busy,volume,fadeIn,fadeOut,name,error}=state
  const has=!!name,ready=has&&available,waiting=!!pending
  const track=$('#qm-track')
  track.textContent=name||z('未选曲目 · 仅在电脑播放','No track selected · PC only')
  track.title=name||''
  box.dataset.selected=String(has)
  const toggle=button('toggle')
  toggle.disabled=waiting||!ready
  toggle.setAttribute('aria-checked',String(!!(ready&&enabled)))
  toggle.firstChild.textContent=ready&&enabled?z('开启','On'):z('关闭','Off')
  const pick=button('pick')
  pick.textContent=has?z('换曲','Change'):z('选择本机音乐','Choose local track')
  pick.disabled=waiting||busy||previewing
  pick.title='MP3 / WAV / OGG / FLAC / M4A / AAC  ·  ≤ 256 MiB'
  const audition=button('preview')
  audition.hidden=!ready
  audition.disabled=waiting||!previewing&&(busy||muted||!volume)
  audition.textContent=previewing?z('停止试听','Stop'):z('试听','Preview')
  if(!has||busy||previewing)confirming=false
  button('remove').hidden=!has||confirming
  button('remove').disabled=waiting||busy||previewing
  $('.qm-confirm').hidden=!confirming
  button('confirm').disabled=waiting
  $('.qm-levels').hidden=!ready
  const level=$('#qm-volume')
  if(document.activeElement!==level||pending!=='set')level.value=volume
  $('output').textContent=level.value+'%'
  $('#qm-in').value=String(fadeIn);$('#qm-out').value=String(fadeOut)
  for(const control of box.querySelectorAll('input,select'))control.disabled=waiting
  $('#qm-hint').textContent=has?
    (ready&&!enabled?z('已保留曲目，开启后才会在量子航行时播放。','Track saved. Turn it on to play during quantum travel.'):
     z('只在本机播放，不上传。量子航行时开始，退出提示前停下。','Local playback only. Music starts in quantum travel and stops before the exit cue.')):
    z('量子航行时播放，退出提示前停止。支持 ','Stops before the exit cue. Choose ')+pick.title
  const errors={
   format:z('无法播放这个格式，请换一个音频文件。','Unsupported audio. Choose another file.'),
   missing:z('找不到原文件，请重新选择。','File not found. Select the track again.'),
   size:z('文件太大，请选择不超过 256 MiB 的音频。','Choose an audio file no larger than 256 MiB.'),
   read:z('无法读取音频，请检查文件或重新选择。','Cannot read the track. Check the file or choose another.'),
   muted:z('暂时无法试听，请检查告警状态、声音总开关和音乐音量。','Preview is unavailable. Check active alerts, master audio and the music volume.'),
   busy:z('量子航行结束后可试听或换曲。','Preview or change tracks after quantum travel.'),
   save:z('未能保存，已保留原设置。','Not saved. Your previous settings are intact.')
  }
  const note=$('#qm-status')
  note.textContent=(Object.hasOwn(errors,error)?errors[error]:'')||
    (has&&!ready?errors.missing:has&&muted?z('声音总开关已静音。','Master audio is off.'):
      busy&&!previewing&&pending!=='pick'?errors.busy:ready&&!volume?z('音乐音量为零。','Music volume is zero.'):'')
  note.hidden=!note.textContent
 }
 async function run(action,value){
  if(pending&&action!=='stop')return
  const ticket=++serial,revision=events
  pending=action
  if(!['get','set'].includes(action))confirming=false
  paint()
  try{
   const next=await prefs.quantumMusic(action,value)
   if(ticket!==serial||action==='get'&&revision!==events)return
   if(!next||typeof next!=='object')throw Error('read')
   state={...defaults,...next}
   if(next.error==='missing'&&action!=='pick')state.available=false
  }catch{
   if(ticket===serial)state={...state,error:['set','remove'].includes(action)?'save':'read'}
  }finally{
   if(ticket===serial){pending='';paint()}
  }
 }
 function stop(){
  if(pending!=='stop'&&(pending==='preview'||state.previewing))void run('stop')
 }
 prefs.onQuantumStatus?.(next=>{
  if(!next||typeof next!=='object')return
  events++
  state={...defaults,...next}
  if(state.previewing&&(!active||document.hidden||muted))stop()
  paint()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',stop)
 root.addEventListener('click',ev=>{
  if(ev.target.closest('[data-audition],[data-mix-play]'))stop()
 },true)
 return {
  enter(){if(!active){active=true;void run('get')}},
  leave(){active=false;confirming=false;stop();paint()},
  render(view){
   const locale=z('zh','en'),redraw=lang!==locale||!box.isConnected
   const master=view.audioEnabled===false
   if(!redraw&&muted===master)return
   muted=master
   if(muted)stop()
   if(lang!==locale){lang=locale;confirming=false;mount()}
   if(!box.isConnected)root.querySelector('.aw-global')?.after(box)
   paint()
  }
 }
}
