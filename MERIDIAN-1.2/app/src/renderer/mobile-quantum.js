'use strict'
// The PC requests permission over the existing authenticated socket. Playback
// keys, the user gesture and the audio context all expire with this connection.
;(()=>{
 const z=(zh,en)=>window.StarDisplay?.en?en:zh
 let session,track,sheet
 function ask(title,text,yes,no,accept,decline){
  sheet?.remove()
  const node=sheet=document.createElement('div')
  node.id='sl-qm-consent';node.setAttribute('role','dialog');node.setAttribute('aria-modal','true')
  node.setAttribute('aria-labelledby','sl-qm-dialog-title')
  const card=document.createElement('section'),buttons=document.createElement('footer')
  const make=(parent,tag,label)=>{const e=document.createElement(tag);e.textContent=label;parent.append(e);return e}
  make(card,'h2',title).id='sl-qm-dialog-title';make(card,'p',text)
  const cancel=make(buttons,'button',no),ok=make(buttons,'button',yes)
  const reply=fn=>()=>{if(sheet!==node)return;node.remove();sheet=null;fn()}
  cancel.onclick=reply(decline);ok.onclick=reply(accept)
  node.onkeydown=e=>{
   if(e.key==='Escape')cancel.click()
   if(e.key==='Tab'){e.preventDefault();(document.activeElement===ok?cancel:ok).focus()}
   e.stopPropagation()
  }
  for(const name of ['pointerdown','pointerup','click'])node.addEventListener(name,e=>e.stopPropagation())
  card.append(buttons);node.append(card);document.body.append(node);cancel.focus({preventScroll:true})
 }
 function stop(){
  if(!track)return
  const t=track;track=null
  clearTimeout(t.timer);cancelAnimationFrame(t.frame)
  const el=t.audio
  el.onended=el.onerror=el.ontimeupdate=el.onloadedmetadata=null
  el.pause();el.removeAttribute('src');el.load()
  t.source.disconnect();t.gain.disconnect()
  sheet?.remove();sheet=null
 }
 function reset(message='close'){
  sheet?.remove();sheet=null;stop()
  const old=session;session=null
  if(old&&message)old.reply({op:message})
  old?.context?.close().catch(()=>{})
 }
 function current(){
  return !document.hidden&&window.latitudeUnit==='phone'&&!window.mobileMode?.demo&&window.latitudePrefs?.audioEnabled!==false
 }
 function request(key,send){
  if(!/^[\w-]{32}$/.test(key))return
  reset()
  const s=session={key,reply:p=>send({...p,key}),accepted:false}
  if(!current()){reset('deny');return}
  ask(z('用这台手机播放量子音乐？','Play quantum music here?'),
   z('电脑将在试听或量子航行时，向这台手机发送你选的音乐。仅限本次连接，断开即停止。','This PC will stream your chosen tracks to this phone for previews and quantum travel. Permission ends on disconnect.'),
   z('允许本次','Allow this time'),z('拒绝','Decline'),async()=>{
    try{
     const context=s.context=new (window.AudioContext||window.webkitAudioContext)()
     await context.resume()
     if(session!==s||!current())return
     s.accepted=true;s.reply({op:'allow'})
    }catch{if(session===s)reset('deny')}
   },()=>reset('deny'))
 }
 const clamp=v=>Math.max(0,Math.min(1,v))
 function refresh(t){
  if(track!==t)return
  const e=t.audio,a=e.currentTime,d=Number.isFinite(e.duration)?e.duration:Infinity
  const start=Math.min(t.fadeIn,d*.48),end=Math.min(t.fadeOut,d*.48)
  const now=performance.now(),r=t.restore
  const duck=!r?1:now<r.until?1-.83*clamp((now-r.at)/65):.17+.83*clamp((now-r.until)/700)
  const fade=t.exit?t.exit.gain*clamp((t.exit.by-now)/t.exit.ms):1
  const value=t.level*duck*(start>0?clamp((a-t.offset)/start):1)*Math.min(fade,end>0?clamp((d-a)/end):1)
  if(Number.isFinite(value))t.gain.gain.setTargetAtTime(clamp(value),t.gain.context.currentTime,.012)
  // Animate the brief ramps only. The media clock covers normal playback.
  if(!t.frame&&!e.paused&&(a<t.offset+start||d-a<end+.4||t.exit||r&&now<r.until+700)){
   t.frame=requestAnimationFrame(()=>{t.frame=0;refresh(t)})
  }
 }
 function finish(t,error=''){
  if(track!==t)return
  stop();session?.reply({op:'ended',id:t.id,error})
 }
 async function run(t,prompt){
  try{
   await Promise.all([session.context.resume(),t.audio.play()])
   if(track!==t)return
   if(!Number.isFinite(t.audio.duration)||t.audio.duration<=0){finish(t,'format');return}
   refresh(t)
  }catch(e){
   if(track!==t)return
   if(prompt&&e.name==='NotAllowedError'){
    ask(z('轻点开始播放','Tap to play'),z('浏览器需要再次确认声音权限。','Your browser needs a tap to allow sound.'),
     z('播放','Play'),z('停止','Stop'),()=>run(t,false),()=>reset())
   }else finish(t,e.name==='NotSupportedError'?'format':'read')
  }
 }
 function begin(p){
  if(!Number.isSafeInteger(p.id)||!/^\/sl-quantum\/[\w-]{32}$/.test(p.url))return
  stop()
  const context=session.context,audio=new Audio()
  try{
   const source=context.createMediaElementSource(audio),gain=context.createGain()
   source.connect(gain);gain.connect(context.destination);gain.gain.value=0
   const t=track={audio,source,gain,id:p.id,offset:0,level:clamp(p.volume/100),
    fadeIn:p.fadeIn,fadeOut:p.fadeOut,frame:0,last:-Infinity}
   audio.onerror=()=>finish(t,audio.error?.code===2?'read':'format')
   audio.onended=()=>finish(t)
   audio.onloadedmetadata=()=>{
    if(p.resume&&p.offset>0&&p.offset<audio.duration-.18){
     try{audio.currentTime=p.offset;t.offset=p.offset}catch{}
    }
   }
   audio.ontimeupdate=()=>{
    refresh(t)
    const now=performance.now()
    if(track===t&&p.resume&&now-t.last>=210&&Number.isFinite(audio.currentTime)){
     session.reply({op:'position',id:t.id,seconds:audio.currentTime});t.last=now
    }
   }
   audio.preload='auto';audio.src=p.url;void run(t,true)
  }catch{stop();session.reply({op:'ended',id:p.id,error:'read'})}
 }
 function receive(p,send){
  if(p?.op==='revoke'){reset('');return}
  if(p?.op==='request'){request(p.key,send);return}
  if(!session?.accepted)return
  if(!current()){reset();return}
  if(p?.op==='start'){begin(p);return}
  const t=track
  if(!t||p?.id!==t.id)return
  const now=performance.now()
  if(p.op==='stop'){stop();return}
  if(p.op==='duck')t.restore={at:now,until:now+2400}
  if(p.op==='volume')t.level=clamp(p.volume/100)
  if(p.op==='fade'){
   clearTimeout(t.timer)
   const ms=Math.max(1,Math.min(3000,p.ms))
   const old=t.exit,gain=old?old.gain*clamp((old.by-now)/old.ms):1
   t.exit={by:now+ms,ms,gain};t.timer=setTimeout(()=>{if(t===track)stop()},ms+15)
  }
  refresh(t)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 window.addEventListener('pagehide',()=>reset())
 window.SLQuantumMobile={receive,reset:()=>reset()}
})()
