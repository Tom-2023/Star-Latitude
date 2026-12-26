// Original mark.svg paths, split into strokes so each part can settle into its
// final position. The last frame is always the live console (no screenshot).
const logo = `<div class="sl-open-orbit">
 <svg viewBox="-100 -100 300 300" focusable="false" aria-hidden="true">
  <g class="sl-open-guide" fill="none" stroke="currentColor" stroke-width=".65">
   <circle cx="50" cy="50" r="76" stroke-dasharray=".9 4.06"/>
   <path d="M-60 50H-30 M130 50H160 M50 -48V-30 M50 130V143 M-5 -5h14 M-5 -5v14 M105 -5H91 M105 -5V9 M-5 105H9 M-5 105V91 M105 105H91 M105 105V91"/>
   <path d="M-160 50H-88l8 -8h20 M260 50H188l-8 8h-20"/>
   <path d="M-38 45l6 5 -6 5Z M138 45l-6 5 6 5Z" fill="var(--seed-pin)" stroke="none"/>
  </g>
  <g class="sl-open-emblem">
   <rect class="sl-open-plate" width="100" height="100" rx="20" fill="url(#sl-open-shine)"/>
   <g fill="none" stroke="var(--seed-grid)" stroke-linecap="round">
    <circle pathLength="1" cx="50" cy="50" r="35" stroke-width="3" transform="rotate(-120 50 50)"/>
    <path pathLength="1" d="M16 50H84" stroke-width="2.5" opacity=".8"/>
    <path pathLength="1" d="M25 28Q50 40 75 28" stroke-width="2.5" opacity=".8"/>
    <path pathLength="1" d="M75 72Q50 60 25 72" stroke-width="2.5" opacity=".8"/>
    <ellipse pathLength="1" cx="50" cy="50" rx="45" ry="15" transform="rotate(-32 50 50)" stroke-width="3.5"/>
   </g>
   <path class="sl-open-star" d="M60 12L61 35L78 44L58 48L50 70L49 49L30 40L52 34Z" fill="var(--seed-star)"/>
   <circle class="sl-open-pin" cx="18" cy="75" r="6" fill="var(--seed-pin)"/>
  </g>
  <defs><linearGradient id="sl-open-shine" x1="0" x2=".4" y1="0" y2="1">
   <stop stop-color="var(--seed-top)"/><stop offset=".29" stop-color="var(--seed-plate)"/>
   <stop offset=".87" stop-color="var(--seed-plate)"/><stop offset="1" stop-color="var(--seed-bottom)"/>
  </linearGradient></defs>
 </svg>
 <div class="sl-open-name">STAR LATITUDE</div>
</div>`

export function startup(){
 let interrupt
 const motion=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
 return mode=>{
  interrupt?.()
  const main=document.getElementById('console')
  if(!main||motion.matches||document.hidden||document.querySelector('dialog[open]'))return 0
  const layer=document.createElement('div')
  layer.id='sl-opening'
  layer.setAttribute('aria-hidden','true')
  layer.innerHTML=logo
  document.body.append(layer)
  const q=sel=>layer.querySelector(sel)
  const glass=mode==='glass',tactical=mode==='briefing'
  const run=[],controller=new AbortController()
  const done=skip=>{
   if(interrupt!==cancel)return
   interrupt=null
   controller.abort()
   observer.disconnect()
   for(const job of run)job.cancel()
   layer.remove()
   if(skip)document.dispatchEvent(new Event('sl-skip-start'))
  }
  const cancel=()=>done(true)
  const observer=new MutationObserver(()=>{
   if(document.querySelector('dialog[open]'))cancel()
  })
  interrupt=cancel
  // Input and newly-opened authorisation dialogs always take precedence.
  observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open'],childList:true})
  for(const [el,name] of [[document,'pointerdown'],[document,'keydown'],[document,'visibilitychange'],[motion,'change']]){
   el.addEventListener(name,cancel,{signal:controller.signal,capture:true})
  }
  const play=(el,frames,duration,delay=0,easing='cubic-bezier(.21,.65,.22,1)')=>{
   const anim=el.animate(frames,{duration,delay,easing,fill:'both'})
   run.push(anim)
   return anim
  }
  const start=tactical?1210:glass?1330:1260
  const reveal=glass?929:846
  const size=q('svg').getBoundingClientRect().width/3
  const cut='inset(calc(50% - '+size/2+'px) calc(50% - '+size/2+'px) round '+size*.21+'px)'
  const whole='inset(0px 0px round 0px)'
  const soft='cubic-bezier(.49,.04,.16,1)'
  const intro=glass?[
   {opacity:0,transform:'scale(.47,.4)'},
   {opacity:1,transform:'scale(.99,1.045)',offset:.58},
   {opacity:1,transform:'scale(1.015,.98)',offset:.8},{opacity:1,transform:'none'}
  ]:[{opacity:0,transform:'scale(.52)'},{opacity:1,transform:'none'}]
  play(q('.sl-open-plate'),intro,glass?720:510)
  play(q('.sl-open-orbit'),[{transform:'scale(.62)'},{transform:'none'}],glass?830:710)
  play(q('.sl-open-guide'),[{opacity:0,transform:'scale(.45)'},{opacity:tactical?.96:glass?.23:.53,offset:.48,transform:'scale(1)'},{opacity:0,transform:'scale(1.14)'}],start+390,0,'ease-in-out')
  for(const [i,path] of [...layer.querySelectorAll('[pathLength]')].entries()){
   play(path,[{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],i===0?610:i===4?565:360,[46,212,267,318,357][i],soft)
  }
  play(q('.sl-open-star'),[{opacity:0,transform:'translate(9px,-24px) scale(.52)'},{opacity:1,transform:'none'}],435,485)
  play(q('.sl-open-pin'),[{opacity:0,transform:'scale(.15)'},{opacity:1,transform:'scale(1.2)',offset:.67},{opacity:1,transform:'none'}],257,775)
  play(q('.sl-open-name'),[{opacity:0,transform:'translateY(5px)',letterSpacing:'.47em'},{opacity:1,transform:'none',letterSpacing:'.27em'}],382,541)
  play(q('.sl-open-name'),[{opacity:1},{opacity:0}],225,start-100,'ease-in')
  play(q('.sl-open-emblem'),[{opacity:1,transform:'scale(1)'},{opacity:.95,transform:'scale(1.14)',offset:.35},{opacity:0,transform:'scale(1.72)'}],472,start-14,'ease-in')
  // Keep Chromium painting the small crop beneath the nearly opaque logo.
  // Starting at zero opacity can defer the first expensive instrument frame
  // until the emblem has already dissolved on a cold device.
  play(main,[{opacity:.012,clipPath:cut},{opacity:1,clipPath:cut,offset:.13},{opacity:1,clipPath:whole}],reveal,start,soft)
   .finished.then(()=>done(false),()=>{})
  return start+133
 }
}
