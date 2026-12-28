// These are the soundtracks of the visual briefings only. Boarding, alarm and mic routing are independent.
import '../../../MERIDIAN-1.2/app/src/renderer/v5/narration-route.js'
const choices=[['follow','随画面','Follow display'],['computer','游戏电脑','Game PC'],['phone','手机仪表盘','Phone'],['off','关闭','Off']]
const rows=[['briefingOutput','任务与地点旁白','Missions & arrivals','briefingVoice'],['captainOutput','舰长导览','Captain’s tour','tourVoice'],['pilotOutput','驾驶员导览','Pilot’s tour','tourVoice']]
export function voicePlayback(prefs,z,flash,onLevel){
 const player=window.SLNarration.sink({resolve:({src})=>src?.startsWith('file:')?src:null})
 prefs.onNarration?.(packet=>player.receive(packet))
 const button=(label,action)=>{
  const b=document.createElement('button')
  b.type='button';b.className='secondary';b.textContent=label
  b.onclick=e=>{e.stopPropagation();action()}
  return b
 }
 let prior={},queued,writing,timer,applied
 const sections=()=>[document.getElementById('vc-routing'),document.getElementById('aw-routing')].filter(Boolean)
 const levels=section=>section.id==='aw-routing'?document.getElementById('aw-master')||section:section
 const valid=v=>Number.isInteger(v)&&v>=0&&v<=100?v:100
 function paint(value){
  const percent=valid(value)
  if(applied!==percent){
   player.setSpeechVolume(percent)
   onLevel?.(percent)
   applied=percent
  }
  for(const section of sections().map(levels)){
   const slider=section.querySelector('[data-speech-volume]')
   if(!slider)continue
   const label=percent+'%'
   if(slider.value!==String(percent))slider.value=String(percent)
   if(slider.getAttribute('aria-valuetext')!==label)slider.setAttribute('aria-valuetext',label)
   if(slider.nextElementSibling.value!==label)slider.nextElementSibling.value=label
   const note=section.querySelector('.so-master-note')
   const hint=percent===0?z('语音已静音，画面和字幕照常显示。','Speech is muted. Video and captions continue.'):
    z('旁白、伊森和舰内语音按原比例调节，不影响音乐和提示铃。','Scales narration, Eason and ship voices together. Music and chimes stay at their own levels.')
   if(note.textContent!==hint)note.textContent=hint
  }
 }
 // Apply local gain on every movement. Serialize disk writes and skip
 // superseded positions during a drag, flushing the last value on release.
 async function flush(){
  clearTimeout(timer);timer=undefined
  if(writing!==undefined||queued===undefined)return
  const next=writing=queued;queued=undefined
  try{
   if(await prefs.change('speechVolume',next)===false)throw Error()
  }catch{
   if(queued===undefined){paint(prior.speechVolume);flash(z('语音音量未保存','Voice level was not saved'))}
  }finally{
   writing=undefined
   if(queued!==undefined&&!timer)void flush()
  }
 }
 function master(section){
  const box=document.createElement('div')
  const id=section.id+'-speech-volume'
  box.className='so-master'
  box.innerHTML='<label for="'+id+'">'+z('语音播报总音量','Master voice volume')+'</label>'+
   '<input id="'+id+'" aria-describedby="'+id+'-note" data-speech-volume type="range" min="0" max="100" step="1" value="100">'+
   '<output for="'+id+'">100%</output><p id="'+id+'-note" class="so-master-note"></p>'
  const slider=box.querySelector('input')
  slider.oninput=()=>{
   const next=Number(slider.value)
   if(next===applied)return
   queued=next
   paint(next)
   if(!timer)timer=setTimeout(flush,60)
  }
  slider.onchange=()=>{slider.oninput();void flush()}
  return box
 }
 function mount(section){
  section.hidden=false
  section.classList.add('sound-destinations')
  const heading=document.createElement('h3'),intro=document.createElement('p'),foot=document.createElement('p')
  heading.textContent=z('旁白从哪里播放','Where narration plays')
  intro.textContent=z('任务简报和地点介绍的旁白默认从游戏电脑的系统输出播放，画面和字幕留在原屏。已有声音选择会保留。','Mission and arrival narration defaults to the PC’s system output. Picture and subtitles stay on screen. Saved audio choices are kept.')
  foot.textContent=z('选「手机仪表盘」需连接该布局。手机选了副屏布局，想在这台手机听请选择「随画面」。未接入对应设备时保持静音。','Phone needs a paired phone dashboard. To listen on a phone using panel layout, select Follow display. An unavailable output stays silent.')
  const slot=levels(section)
  section.replaceChildren(heading,intro)
  if(slot===section)section.prepend(master(section))
  else slot.replaceChildren(master(slot))
  for(const [key,zh,en] of rows){
   const group=document.createElement('div'),name=document.createElement('strong'),bar=document.createElement('div')
   group.dataset.sound=key;group.className='so-row';name.textContent=z(zh,en)
   bar.setAttribute('role','group');bar.setAttribute('aria-label',name.textContent)
   for(const [id,a,b] of choices){
    const item=button(z(a,b),async()=>{
     if(prior[key]===id)return
     try{if(await prefs.change(key,id)===false)throw Error()}catch{flash(z('声音去向未保存','Audio setting was not saved'))}
    })
    item.dataset.dest=id;bar.append(item)
   }
   group.append(name,bar);section.append(group)
  }
  const muted=document.createElement('div')
  muted.className='so-muted'
  section.append(foot,muted)
 }
 return view=>{
  const targets=sections()
  const locale=z('zh','en')
  if(view.audioEnabled===false)player.stop()
  prior=view
  for(const section of targets){
   if(section.dataset.lang!==locale||!section.firstElementChild){mount(section);section.dataset.lang=locale}
   for(const b of section.querySelectorAll('[data-dest]')){
    const key=b.closest('[data-sound]').dataset.sound
    const selected=String((view[key]||(key==='briefingOutput'?'computer':'follow'))===b.dataset.dest)
    if(b.getAttribute('aria-pressed')!==selected)b.setAttribute('aria-pressed',selected)
   }
   const note=section.querySelector('.so-muted')
   const paused=view.audioEnabled===false?['audioEnabled']:[...new Set(rows.filter(([key,,,gate])=>view[gate]===false&&view[key]!=='off').map(r=>r[3]))]
   if(view.alertVolume===0&&view.tourVoice!==false&&view.audioEnabled!==false&&[view.captainOutput,view.pilotOutput].some(v=>v!=='off'))paused.push('alertVolume')
   const sig=locale+paused.join('-')
   if(note.dataset.paused!==sig){
    note.dataset.paused=sig;note.hidden=!paused.length;note.replaceChildren()
    const resume={audioEnabled:z('总开关已静音　开启声音','Master muted   Enable sound'),tourVoice:z('导览已静音　开启导览','Tours muted   Enable'),briefingVoice:z('任务与地点已静音　开启旁白','Narration muted   Enable'),alertVolume:z('导览音量为零　恢复至 55%','Tour level is zero   Restore to 55%')}
    for(const gate of paused)note.append(button(resume[gate],()=>prefs.change(gate,gate==='alertVolume'?55:true)))
   }
  }
  paint(queued??writing??view.speechVolume)
 }
}
