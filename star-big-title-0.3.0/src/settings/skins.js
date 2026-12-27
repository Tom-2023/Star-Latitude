// Star Latitude · desktop only. No changes to screen telemetry, HUD or title geometry.
import {signature} from './signature.js'
const $=id=>document.getElementById(id)
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
const easing='cubic-bezier(.16,.82,.27,1)'
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')

function atmosphere(){
 const stars=row(91,i=>'<circle cx="'+((i*89.321+15)%518)+'" cy="'+((i*i*7.83+11*i+31)%284)+'" r="'+(i%9===0?1.06:.46)+'" opacity="'+(.33+i%7*.09)+'"/>')
 return `<svg class="sl-sphere" aria-hidden="true" viewBox="0 0 540 280" fill="none">
 <defs>
  <radialGradient id="slAtmos"><stop stop-color="#65cbd6" stop-opacity=".64"/><stop offset=".67" stop-color="#79daff" stop-opacity=".24"/><stop offset="1" stop-color="#67ccef" stop-opacity="0"/></radialGradient>
  <radialGradient id="slDawn" cx=".25" cy=".23" r=".83"><stop stop-color="#cbf5ff"/><stop offset=".21" stop-color="#6eccc9"/><stop offset=".56" stop-color="#1a839c"/><stop offset=".83" stop-color="#14375d"/><stop offset=".965" stop-color="#142447"/><stop offset="1" stop-color="#9ab4ec"/></radialGradient>
  <linearGradient id="slRing" x1="0%" y1="0%" x2="100%" y2="35%"><stop stop-color="#6afaff" stop-opacity=".32"/><stop offset=".27" stop-color="#fff"/><stop offset=".62" stop-color="#a1e4ea" stop-opacity=".42"/><stop offset="1" stop-color="#d7f5ff"/></linearGradient>
  <linearGradient id="slOcean" x2="0" y2="1"><stop stop-color="white" stop-opacity=".34"/><stop offset=".6" stop-color="#82ceee" stop-opacity=".15"/><stop offset="1" stop-color="#1f3469" stop-opacity=".06"/></linearGradient>
  <clipPath id="slBody"><circle r="110"/></clipPath>
 </defs>
 <g fill="#f3fcff">${stars}</g><g class="sl-world" transform="translate(278 148)"><circle r="191" fill="url(#slAtmos)"/>
 <g transform="rotate(-21)" stroke="url(#slRing)">
 <ellipse rx="217" ry="60" stroke-width="1.3"/><ellipse rx="199" ry="51" stroke-width=".8"/><ellipse rx="185" ry="45" stroke-width=".7" opacity=".6"/>
 <circle r="110" fill="url(#slDawn)" stroke-width="1.7"/>
 <g clip-path="url(#slBody)" stroke="none"><path d="M-130 -40 Q-110 10 1 -2 T145 -25 L140 -11 Q-18 44 -130 -5Z M-123 20 Q-42 93 141 18 L137 48 Q-22 106 -130 36Z" fill="url(#slOcean)"/>
 ${row(46,i=>'<path d="M-130 '+(-116+i*5)+' q51 '+(43+9*Math.sin(i/8))+' 147 28 t115 -13" stroke="#d5f8fe" stroke-width="'+(i%4?.6:2.4)+'" opacity="'+(.035+.066*Math.sin(i*.4)**2)+'"/>')}
 <path d="M-107 10 A106 106 0 0 1 12 -106" stroke="#e7fcff" stroke-width="1.7" opacity=".74"/>
 </g>
 <g class="sl-rings"><path d="M-217 0 a217 60 0 0 0 434 0" stroke-width="2"/><path d="M-199 0 a199 51 0 0 0 398 0" stroke-width="1.2"/><path d="M-185 0 a185 45 0 0 0 370 0" opacity=".9"/>
 <path d="M-203 0 a203 54 0 0 0 406 0" opacity=".2" stroke-width="6"/></g>
 <g transform="translate(-161 40)"><circle r="18" fill="url(#slAtmos)" stroke="none"/><circle r="4.8" fill="white" stroke="none"/></g>
 <circle cx="178" cy="-34" r="5.8" fill="#ffcf98" stroke="#ffeedd"/></g>
 </g></svg>`
}
function tactical(){
 const ticks=row(84,i=>'<path stroke-width="'+(i%7?1:2.5)+'" d="M0 -122v'+(i%7?4:10)+'" transform="rotate('+i*360/84+')"/>')
 const ellipses=row(15,i=>'<ellipse rx="'+(4+i*6.2)+'" ry="99"/>')
 const pass=row(17,i=>{let y=(i-8)*11.2,s=Math.sqrt(99**2-y*y);return '<path d="M'+(-s)+' '+y+'q'+s+' '+(10+.14*y)+' '+(2*s)+' 0"/>'})
 return `<svg class="sl-tac" viewBox="0 0 540 280" aria-hidden="true" fill="none">
 <defs><pattern id="slDot" width="9" height="9" patternUnits="userSpaceOnUse"><circle r=".8" fill="#93defc"/></pattern>
 <radialGradient id="slShadow" cx=".25" cy=".45" r=".89"><stop stop-color="#29647c"/><stop offset=".55" stop-color="#17364b"/><stop offset="1" stop-color="#081724"/></radialGradient></defs>
 <path d="M24 140 H523 M271 13V266" stroke="#9bdcf1" stroke-opacity=".52" stroke-dasharray="9 4 1 4"/>
 <g transform="translate(271 140)">
 <g class="sl-lens" stroke="#a7e7fe" opacity=".68">${ticks}</g>
 <circle r="110" stroke="#9fe9ff" stroke-opacity=".5"/>
 <circle r="99" fill="url(#slShadow)" stroke="#b3e2f4" stroke-width="1.3"/><circle r="98" fill="url(#slDot)" fill-opacity=".56"/>
 <g transform="rotate(-17)" stroke="#8dc9e6" stroke-opacity=".52" stroke-width=".62">${ellipses}${pass}</g>
 <path d="M-165 42 Q-46 -30 83 -30T167 -52" stroke="#ffc66f" stroke-dasharray="4 3"/>
 <path class="sl-track" d="M-187 69C-126 84 28 17 81 -27S122 -59 150 -69" stroke="#f5b862" stroke-width="2"/>
 <g stroke="#ffbc59" stroke-width="2.6"><path d="M-109 -43v-16h16M109 -43v-16H93M-109 43v16h16M109 43v16H93"/></g>
 <g class="sl-ping" transform="translate(81 -27)"><circle r="12" stroke="#ffbd51"/><path d="M0 -7l6 11H-6Z" fill="#ffd393"/></g>
 </g>
 <path d="M353 113l33 -37h89M191 195l-33 32H48M66 68h49m-29 -10v21" stroke="#c0e2f6" stroke-width="1"/>
 <g font-family="Consolas,monospace" font-size="11.3" letter-spacing="1.4">
 <text x="396" y="68" fill="#ffd27b">SL / NAV</text><text x="49" y="221" fill="#ceecff">STANTON</text></g>
 <path d="M401 86h14m4 0h8m5 0h3M49 237h30m4 0h8" stroke="#fabb62" stroke-width="4"/>
 </svg>`
}
export function appearance(prefs){
 const sel=$('sl-skin'),root=document.documentElement,btn=$('sl-reveal'),nav=$('pages')
 const plate=document.createElement('i');plate.className='sl-plate sl-nav-lens';plate.ariaHidden='true'
 nav.before(plate)
 $('hero').insertAdjacentHTML('beforeend',atmosphere()+tactical())
 const mark=signature(plate)
 let started=false,last='',current,frame,active=[],travel
 const animate=(e,keys,duration,delay=0)=>{
  if(!e||reduced()||!e.getClientRects().length)return
  active.push(e.animate(keys,{duration,delay:delay+shift,easing,fill:'backwards'}))
 }
 function move(next){
  const b=Array.from(nav.children).find(e=>e.dataset.page===next)
  if(!b||!b.offsetWidth)return
  const y=nav.offsetTop+b.offsetTop,old=plate.offsetTop+(new DOMMatrixReadOnly(getComputedStyle(plate).transform==='none'?'':getComputedStyle(plate).transform)).m42;plate.style.top=y+'px';plate.style.height=b.offsetHeight+'px'
  plate.style.width=b.offsetWidth+'px';plate.style.left=(nav.offsetLeft+b.offsetLeft)+'px'
  if(current&&current!==next&&last==='glass'&&old&&!reduced()){
   plate.getAnimations().forEach(a=>a.cancel())
   const d=old-y,stretch=Math.min(.33,Math.abs(d)/450+.06)
   const pose=(y,sx,sy,t)=>({transform:'translate3d(0,'+y+'px,0) scale('+sx+','+sy+')',offset:t})
   nav.classList.add('sl-moving')
   travel=plate.animate([pose(d,1,1,0),pose(d*.80,.955,1+stretch,.19),pose(d*.22,.974,1+stretch*.56,.44),
    pose(-Math.sign(d)*3.2,1.032,.93,.67),pose(Math.sign(d)*.72,.989,1.04,.84),pose(0,1,1,1)],
    {duration:455,easing:'linear'})
   travel.onfinish=travel.oncancel=event=>{
    if(event.target===travel){nav.classList.remove('sl-moving');travel=null}
   }
  }
  current=next
 }
 const sync=()=>move(nav.querySelector(':scope > [aria-current=true]')?.dataset.page)
 const resizer=new ResizeObserver(sync);resizer.observe(nav);resizer.observe($('rail'))
 let shift=0
 document.addEventListener('sl-skip-start',()=>{shift=0;cancelAnimationFrame(frame);for(const a of active)a.cancel();active=[];sync()})
 function reveal(splash=false){
  shift=splash?mark.begin(last):0
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   active.forEach(a=>a.cancel());active=[]
   sync()
   if(reduced())return
   const q=s=>document.querySelector(s)
   const glass=last==='glass',tac=last==='briefing'
   animate(q('#edition'),{opacity:[.3,1],letterSpacing:['4px','2px']},310)
   if(glass){
    animate(q('.sl-sphere'),{transform:['translate3d(25px,18px,0) scale(1.16)','none'],opacity:[.18,1]},940)
    animate(q('.sl-rings'),{transform:['translate(0,19px) scaleY(.69)','none']},1020)
    animate(q('#hero>.sl-sheen'),{transform:['translateX(-128%) skewX(-19deg)','translateX(155%) skewX(-19deg)']},1250,36)
    animate(plate,{transform:['scale(.86,.7)','scale(1.025,1.045)','none'],opacity:[.3,1,1]},525,44)
   }else if(tac){
    animate(q('.sl-lens'),{transform:['rotate(-48deg) scale(.65)','rotate(4deg)','none'],opacity:[.2,1,.68]},860)
    animate(q('.sl-track'),{strokeDasharray:['0 520','508 520']},820,155)
    animate(q('.sl-ping'),{opacity:[0,.84,.34,1]},490,362)
    animate(q('#hero>.sl-sheen'),{transform:['translateX(-108%)','translateX(110%)']},810,30)
   }else animate(q('#hero>.planet'),{opacity:[.3,1],transform:['scale(.94)','none']},450)
   let i=0;for(const el of document.querySelectorAll('.scene:not([hidden]) .home-grid>*,.scene:not([hidden])>section,.scene:not([hidden]) .display-grid>section')){
    animate(el,tac?{clipPath:['inset(0 75% 0 0)','inset(0)']}:{transform:['translateY(8px)','none'],opacity:[.56,1]},tac?305:384,76+52*(i++))
   }
  })
 }
 const sheen=document.createElement('i');sheen.ariaHidden='true';sheen.className='sl-sheen';$('hero').append(sheen)
 sel.onchange=()=>{if(sel.value!==last)prefs.change('theme',sel.value)}
 btn.onclick=()=>reveal(true)
 $('sl-colors').addEventListener('click',ev=>{
  const tone=ev.target.closest('[data-tone]')?.dataset.tone
  if(tone&&tone!==root.dataset.glassChoice)prefs.change('glassTone',tone)
 })
 return {move,apply(next){
  const theme=['glass','briefing'].includes(next.theme)?next.theme:'orbit'
  const changed=last!==theme
  if(changed){last=theme;root.dataset.skin=theme}
  if(sel.value!==theme)sel.value=theme
  const tone=['graphite','planet','violet','auto'].includes(next.glassTone)?next.glassTone:'mist'
  mark.set(theme,tone,next.ui==='zh')
  btn.title=next.ui==='zh'?'重播当前风格入场动效':'Replay the current entrance'
  if(changed||(!started&&next.accepted)){const first=!started&&next.accepted;started=!!next.accepted;reveal(first)}
 }}
}
