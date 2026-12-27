// These are the soundtracks of the visual briefings only. Boarding, alarm and mic routing are independent.
import '../../../MERIDIAN-1.2/app/src/renderer/v5/narration-route.js'
const choices=[['follow','随画面','Follow display'],['computer','游戏电脑','Game PC'],['phone','手机仪表盘','Phone'],['off','关闭','Off']]
const rows=[['briefingOutput','任务 PV 旁白','Mission briefing','briefingVoice'],['captainOutput','舰长导览','Captain’s tour','tourVoice'],['pilotOutput','驾驶员导览','Pilot’s tour','tourVoice']]
export function voicePlayback(prefs,z,flash){
 const player=window.SLNarration.sink({resolve:({src})=>src?.startsWith('file:')?src:null})
 prefs.onNarration?.(packet=>player.receive(packet))
 const button=(label,action)=>{
  const b=document.createElement('button')
  b.type='button';b.className='secondary';b.textContent=label
  b.onclick=e=>{e.stopPropagation();action()}
  return b
 }
 let prior={}
 function mount(section){
  section.hidden=false
  section.classList.add('sound-destinations')
  const heading=document.createElement('h3'),intro=document.createElement('p'),foot=document.createElement('p')
  heading.textContent=z('旁白从哪里播放','Where narration plays')
  intro.textContent=z('只切换声音，画面和字幕留在原来的屏幕。','Changes audio only. Picture and subtitles stay on the original display.')
  foot.textContent=z('随画面由播放动画的设备出声。选手机需先连上手机仪表盘，断开后保持静音。此处不改登舰欢迎语和麦克风。','Follow display plays narration on the device showing the video. Phone plays only while the phone dashboard is connected. Boarding greetings and the microphone have separate settings.')
  section.replaceChildren(heading,intro)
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
  const targets=[document.getElementById('vc-routing'),document.getElementById('aw-routing')].filter(Boolean)
  const locale=z('zh','en')
  if(view.audioEnabled===false)player.stop()
  prior=view
  for(const section of targets){
   if(section.dataset.lang!==locale||!section.firstElementChild){mount(section);section.dataset.lang=locale}
   for(const b of section.querySelectorAll('[data-dest]')){
    const key=b.closest('[data-sound]').dataset.sound
    const selected=String((view[key]||'follow')===b.dataset.dest)
    if(b.getAttribute('aria-pressed')!==selected)b.setAttribute('aria-pressed',selected)
   }
   const note=section.querySelector('.so-muted')
   const paused=view.audioEnabled===false?['audioEnabled']:[...new Set(rows.filter(([key,,,gate])=>view[gate]===false&&view[key]!=='off').map(r=>r[3]))]
   if(view.alertVolume===0&&view.tourVoice!==false&&view.audioEnabled!==false&&[view.captainOutput,view.pilotOutput].some(v=>v!=='off'))paused.push('alertVolume')
   const sig=locale+paused.join('-')
   if(note.dataset.paused!==sig){
    note.dataset.paused=sig;note.hidden=!paused.length;note.replaceChildren()
    const resume={audioEnabled:z('总开关已静音　开启声音','Master muted   Enable sound'),tourVoice:z('导览已静音　开启导览','Tours muted   Enable'),briefingVoice:z('任务已静音　开启旁白','Missions muted   Enable'),alertVolume:z('导览音量为零　恢复至 55%','Tour level is zero   Restore to 55%')}
    for(const gate of paused)note.append(button(resume[gate],()=>prefs.change(gate,gate==='alertVolume'?55:true)))
   }
  }
 }
}
