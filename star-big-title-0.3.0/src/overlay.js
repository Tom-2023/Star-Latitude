const container = document.querySelector('#titles')
const title = document.querySelector('#title')
const subtitle = document.querySelector('#subtitle')
const arrival = document.querySelector('#arrival')
let active, firstCard, cardTimer
const originalWidth = 85
let appearance = { titleStyle:'original', titleWidth:originalWidth, detailScale:100, titleX:50, titleY:50 }

// A/D keep one original impact across a paired gate. B keeps that recording
// attack intact and lets its tail settle before the letter bed. C follows visible glyphs.
const cues = Object.create(null)
for (const speed of ['short','long']) for (const part of ['cinematic','cinematic-classic','tactical']) {
  const key = part+'-04-'+speed
  const clip = window.titles.silent ? new Audio() : new Audio(key+'.wav')
  clip.preload = 'auto'
  cues[key] = clip
}
const impact = window.titles.silent ? new Audio() : new Audio('cinematic-hit-04.wav')
impact.preload = 'auto'
const voices = [arrival,impact,...Object.values(cues)]
for (const voice of voices) voice.volume = 0
let audio, bus, grains, hits = new Set()
function stopGrains() {
  for (const node of hits) { try { node.stop() } catch {} }
  hits.clear()
}
function stopAll() {
  stopGrains()
  for (const voice of voices) if (!voice.paused) voice.pause()
}
function prepareGrains() {
  if (grains || typeof AudioContext !== 'function' || typeof SLGRAINS !== 'string') return
  try {
    audio ||= new AudioContext({latencyHint:'interactive'})
    const pcm = atob(SLGRAINS)
    const buffer = audio.createBuffer(1,pcm.length/2,24000)
    const data = buffer.getChannelData(0)
    for (let i=0; i<data.length; i++) data[i] = ((pcm.charCodeAt(i*2) | pcm.charCodeAt(i*2+1)<<8)<<16>>16) / 32768
    if(!bus){bus=audio.createGain();bus.connect(audio.destination)}
    bus.gain.value = arrival.volume
    grains = buffer
    if (audio.state==='suspended') audio.resume().catch(()=>{})
  } catch { grains = null }
}
let masterVolume=0,mix={},playingStyle=null
function refreshVolume(){
  const key=playingStyle||appearance.titleStyle
  const slot=mix[key]
  const volume=slot?.on===false?0:masterVolume*(slot?.level??100)/100
  for (const voice of voices) voice.volume=volume
  if (!volume) stopAll()
  else if (key==='military'&&!slot?.pcm) prepareGrains()
  if (bus) bus.gain.value=volume
}
window.titles.onVolume(volume=>{masterVolume=volume;refreshVolume()})
window.titles.onTitleMix?.(next=>{
  if(playingStyle&&mix[playingStyle]?.pcm!==next[playingStyle]?.pcm)stopAll()
  mix=next;refreshVolume()
})
function imported(pcm){
  try{
    audio ||= new AudioContext({latencyHint:'interactive'})
    if(!bus){bus=audio.createGain();bus.connect(audio.destination)}
    bus.gain.value=arrival.volume
    const src=atob(pcm),buffer=audio.createBuffer(1,src.length/2,16000),data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=((src.charCodeAt(i*2)|src.charCodeAt(i*2+1)<<8)<<16>>16)/32768
    const node=audio.createBufferSource()
    node.buffer=buffer;node.connect(bus)
    node.onended=()=>{hits.delete(node);node.disconnect()}
    hits.add(node)
    if(audio.state==='suspended')audio.resume().catch(()=>{})
    node.start()
  }catch{console.warn('Unable to play custom title sound')}
}
function playKeys() {
  const keys = [...(container.querySelectorAll?.('.brief-key') || [])]
    .filter(k=>k.textContent.trim()).map(k=>parseInt(k.style.getPropertyValue('--hit'),10))
    .filter(Number.isFinite).sort((a,b)=>a-b)
  if (!keys.length || typeof SLREGIONS==='undefined') return false
  prepareGrains()
  if (!grains || audio.state!=='running') return false
  const start = audio.currentTime,scale = appearance.titleTiming==='long'?2:1
  const latency = Math.min(.055, (audio.outputLatency||0)+(audio.baseLatency||0))
  // A few accents anchored to visible letters, never a metronome on every glyph.
  // The original field between clicks is cut separately from the same recording.
  function put(t,i) {
    const node = audio.createBufferSource(), [offset,count] = SLREGIONS[i]
    node.buffer = grains
    node.connect(bus)
    node.onended = ()=>{hits.delete(node);node.disconnect()}
    hits.add(node)
    node.start(Math.max(start,start+t-latency),offset/24000,count/24000)
  }
  let previous = -Infinity
  for(const [at,lead,id] of [[135,.022,0],[381,.026,1],[748,.037,2]]) {
    const target=at*scale
    const time=keys.reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b)
    if(time-previous<174*scale || time>880*scale) continue
    put(time/1000-lead,id)
    previous=time
  }
  const rows = [...container.querySelectorAll('.title-intel > *')].filter(e=>e.getClientRects().length>0)
  if (rows.length) put(1.044*scale-.021,3)
  if (rows.length>1) put(1.323*scale-.028,4)
  const tails=[[.145,7],[.344,8],[.524,9],[.965,10],[1.164,11],[1.318,7]]
  if(scale===2)tails.push([.193,9],[.457,10],[.658,7],[.782,9],[1.074,11],[1.253,8])
  for(const [t,i] of tails) if(rows.length || t<.96)put(t*scale,i)
  return true
}
function trigger(voice) {
  voice.currentTime = 0
  voice.play().catch(error => {
    if (error.name !== 'AbortError') console.warn('Unable to play arrival sound',error.name)
  })
}
function playSound(preview=false,style=appearance.titleStyle) {
  stopAll()
  playingStyle=style
  refreshVolume()
  if (!arrival.volume) return
  if (mix[style]?.pcm) return imported(mix[style].pcm)
  const speed = appearance.titleTiming==='long'?'long':'short'
  if (style==='military') {
    if (preview || appearance.motionC!=='new' || !playKeys()) trigger(cues['tactical-04-'+speed])
    return
  }
  if (style!=='cinematic') return trigger(arrival)
  trigger(impact)
  {
    const stem = appearance.motionB==='new'?'cinematic':'cinematic-classic'
    trigger(cues[stem+'-04-'+speed])
  }
}
window.titles.onPreview(style=>playSound(true,style))

window.titles.onZoomTime((id,ms) => {
  if (active?.id !== id || !active.zoomMs) return
  active.updated = performance.now()
  active.zoomMs = ms
})
function animate(value) {
  if (value !== active) return
  if (value.zoomMs > 0) {
    // Bridge one 20 Hz sample and reserve the last millisecond for the
    // confirmed exit, which also triggers sound.
    const elapsed = Math.min(performance.now()-value.updated,50)
    const remaining = Math.max(1,value.zoomMs-elapsed)
    const progress = Math.max(value.zoomProgress,1 - remaining / value.zoomDurationMs)
    value.zoomProgress = progress
    // Fit the small starting and halfway sizes with zero slope at both ends.
    const {scale,opacity}=TitleMotion.zoom(progress,value.zoomDurationMs,value.zoomFadeMs)
    container.style.transform = 'scale('+scale+')'
    container.style.opacity = opacity
    requestAnimationFrame(() => animate(value))
    return
  }
  present(value)
}

function present(value, quiet = false) {
  container.style.transform = ''
  container.style.opacity = ''
  TitleMotion.play(container,appearance)
  if (!quiet) playSound()
  window.titles.ready(value.id,!!value.nextCard)
  if(value.nextCard){
    // A and D share one impact across the two hard-cut gate cards.
    const quietStation=((value.gateStep==='system'&&value.nextCard.gateStep==='station')||(value.missionStep==='body'&&value.nextCard.missionStep==='site'))&&['original','engineering'].includes(appearance.titleStyle)
    const next={...value,...value.nextCard,nextCard:null}
    cardTimer=setTimeout(()=>{
      if(active!==value)return
      // Keep the same native surface mapped. Both text runs, the clock and the
      // geometry are committed in one task. No CSS fade or invisible reset frame.
      active=next
      container.dataset.bilingual=String(!!next.subtitle)
      title.textContent=next.title
      subtitle.textContent=next.subtitle
      TitleFace.apply(container,next,appearance)
      layout()
      present(next,quietStation)
    },TitleMotion.schedule(appearance).total*1000)
  }
}

function layout() {
  const partner=firstCard?.nextCard?(firstCard===active?{...firstCard,...firstCard.nextCard,nextCard:null}:firstCard):null
  LatitudeLayout.place(container,appearance,innerWidth,innerHeight,partner)
}
window.addEventListener('resize', layout)
window.titles.onAppearance(value => {
  if(appearance.titleStyle!==value.titleStyle){stopAll();playingStyle=null}
  appearance = value
  refreshVolume()
  if (appearance.titleStyle==='military' && arrival.volume) prepareGrains()
  container.dataset.style = appearance.titleStyle
  if(active)TitleFace.apply(container,active,appearance)
  layout()
})
window.titles.onClear(finishSound => {
  clearTimeout(cardTimer)
  firstCard = active = null
  container.classList.remove('entering')
  container.hidden = true
  container.style.transform = ''
  container.style.opacity = ''
  if (!finishSound) stopAll()
})
window.titles.listen(async message => {
  clearTimeout(cardTimer)
  const value = firstCard = active = { ...message }
  if (value.zoomMs !== undefined) {
    value.updated = performance.now()
    value.zoomProgress = 0
  }
  container.hidden = false
  container.classList.remove('entering')
  container.style.visibility = 'hidden'
  title.textContent = value.title
  subtitle.textContent = value.subtitle
  TitleFace.apply(container,value,appearance)
  container.dataset.bilingual = String(!!value.subtitle)
  await document.fonts.ready
  if (active !== value) return
  layout()
  container.style.visibility = 'visible'
  if (value.zoomMs !== undefined) animate(value)
  else present(value)
})
