const container = document.querySelector('#titles')
const title = document.querySelector('#title')
const subtitle = document.querySelector('#subtitle')
const arrival = document.querySelector('#arrival')
let active, firstCard, cardTimer
const originalWidth = 85
let appearance = { titleStyle:'original', titleWidth:originalWidth, detailScale:100, titleX:50, titleY:50 }

// Only tactical card C uses the reviewed keyboard cuts. Each timing has its own
// pre-edited real-time cues so changes of cadence never alter the keyboard pitch.
const cues = {}
for (const speed of ['short','long']) {
  const clip = new Audio('tactical-02-'+speed+'.wav')
  clip.preload = 'none'
  cues[speed] = clip
}
const voices = [arrival,...Object.values(cues)]
for (const voice of voices) voice.volume = 0
window.titles.onVolume(volume => {
  for (const voice of voices) {
    voice.volume = volume
    if (!volume) voice.pause()
  }
})
function playSound() {
  if (!arrival.volume) return
  if (appearance.titleStyle==='military' ? arrival.dataset?.localTactical : arrival.dataset?.localAudio) return
  const voice = appearance.titleStyle==='military' ? cues[appearance.titleTiming==='long'?'long':'short'] : arrival
  for (const other of voices) if (other!==voice&&!other.paused) other.pause()
  voice.currentTime = 0
  voice.play().catch(error => {
    if (error.name !== 'AbortError') console.warn('Unable to play arrival sound',error.name)
  })
}
window.titles.onPreview(playSound)

const initialZoomScale = .01523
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
    const eased = progress ** 7 * (8 - 7 * progress)
    const scale = initialZoomScale + (1 - initialZoomScale) * eased
    const fade = Math.min(1,progress * value.zoomDurationMs / value.zoomFadeMs)
    container.style.transform = 'scale('+scale+')'
    container.style.opacity = fade * fade * (3 - 2*fade)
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
  appearance = value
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
  if (!finishSound) for (const voice of voices) voice.pause()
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
