'use strict'
// Lightweight standby art. The clock is owned by Departure, this module draws only
// decoration. SVG and CSS animations stop on hidden pages or reduced-motion settings.
// It never schedules a poll, opens a socket or requests a third-party asset.
const IdleInstrument=(()=>{
 const fmt=n=>Number(n.toFixed(2))
 function ticks(cx,cy,r,count,length){
  const path=[]
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,x=Math.cos(a),y=Math.sin(a)
   const end=r+length*(i%10?i%5?.42:.75:1.45)
   path.push('M'+fmt(cx+x*r)+' '+fmt(cy+y*r)+'L'+fmt(cx+x*end)+' '+fmt(cy+y*end))
  }
  return path.join('')
 }
 function stars(){
  let n=197,s=''
  const rnd=()=>((n=n*16807%2147483647)-1)/2147483646
  for(let i=0;i<165;i++){
   const x=fmt(rnd()*1600),y=fmt(rnd()*980),r=fmt(.45+rnd()*1.22)
   s+=' <circle cx="'+x+'" cy="'+y+'" r="'+r+'" opacity="'+fmt(.11+rnd()*.64)+'"/>'
  }
  return `<svg class="idle-stars" viewBox="0 0 1600 980" preserveAspectRatio="xMidYMid slice" fill="currentColor" aria-hidden="true">${s}</svg>`
 }
 // A common phase for the hidden and visible halves keeps a satellite behind
 // the planet on the back arc. The inverse scale keeps the craft round.
 function orbit(r,phase,seconds,tilt,ratio,key,ink,glint){
  const rr=fmt(r*ratio),inverse=fmt(1/ratio),tiltDegrees='rotate('+tilt+')'
  const upper=key==='back'
  return `<g transform="${tiltDegrees}">
   <path d="M-${r} 0A${r} ${rr} 0 0 ${upper?1:0} ${r} 0" stroke="${ink}" opacity="${upper?.49:.88}" stroke-width="1.7"/>
   <g clip-path="url(#idle-${key})"><g transform="scale(1 ${ratio})"><g class="idle-turn" data-period="${seconds}s" data-phase="-${phase}s">
    <g transform="translate(${r} 0)"><g class="idle-turn idle-reverse"><g transform="scale(1 ${inverse})">
     <circle r="23" fill="url(#idle-flare)" opacity=".83"/><circle r="5.4" fill="${glint}" stroke="${ink}" stroke-width="1.8"/>
    </g></g></g>
   </g></g></g>
  </g>`
 }
 function radial(id,stops,cx='.3',cy='.22',r='.83'){
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([p,color,a=1])=>' <stop offset="'+p+'" stop-color="'+color+'" stop-opacity="'+a+'"/>').join('')}</radialGradient>`
 }
 function globe(glass,tone){
  const spec=glass&&tone==='mist'
  const stops=glass?spec?
    [[0,'#ffffff',.95],[.22,'#f3fcff',.6],[.48,'#c7dce0',.31],[.75,'#7089a7',.55],[.87,'#98bacd',.47],[1,'#eafaff',.88]]:
    [[0,'#f5ffff',.92],[.19,'#cfe6eb',.47],[.5,'#557182',.31],[.74,'#04101b',.48],[.9,'#5e7888',.25],[1,'#dceaf2',.71]]:
    [[0,'#ade3eb'],[.24,'#489ab3'],[.48,'#215a79'],[.72,'#102c42'],[.93,'#081723'],[1,'#15334a']]
  const wire=tone==='field'?'var(--sl-halo,#c9d8e0)':glass?(spec?'#ffffff':'#c9d8e0'):'var(--idle-accent)'
  const satellite=tone==='field'?'var(--sl-star,#f4ffff)':spec?'#496a83':'#f4ffff'
  const paths=[]
  for(let i=0;i<25;i++){
   const h=fmt(Math.cos(i*Math.PI/24)*176)
   paths.push(`<ellipse cy="${h}" rx="${fmt(Math.sin(i*Math.PI/24)*176)}" ry="${fmt(Math.sin(i*Math.PI/24)*24)}"/>`)
  }
  const globeWire=`<g transform="rotate(16)" stroke="#b6f5fc" opacity=".33" stroke-width="1">
    <ellipse ry="176" rx="52"/><ellipse ry="176" rx="102"/><ellipse ry="176" rx="142"/><ellipse ry="176" rx="168"/>
    ${paths.filter((_,i)=>i%3===0).join('')}</g>`
  // Convex rim, reflected bands and a separate limb avoid a uniform white outline.
  const glassFace=`<g transform="rotate(-22)">
   <path d="M-175 -38Q-20 31 175 -51 M-176 -27Q-18 44 175 -41 M-174 -19Q-13 52 175 -34" stroke="#fff" stroke-width="1.8" opacity=".31"/>
   <path d="M-168 23Q-24 114 178 24" stroke="#bedaff" stroke-width="11" opacity=".14"/>
   <path d="M-168 36Q-20 124 174 31" stroke="#faffff" stroke-width="1.8" opacity=".52"/>
   <path d="M-156 80Q-12 140 166 58" stroke="#c9ebe6" stroke-width="5" opacity=".18"/>
   <ellipse cx="-38" cy="-115" rx="119" ry="60" fill="url(#idle-reflect)" opacity=".52"/>
   <circle r="170" stroke="url(#idle-rim)" stroke-width="5.5" opacity=".76"/>
  </g>`
  const ring=(a)=>orbit(321,6,21,-19,.25,a,wire,satellite)+orbit(262,16,29,-21,.371,a,wire,'#f8fbff')
  return `<svg viewBox="0 0 760 600" class="idle-orb" aria-hidden="true" fill="none">
   <defs>
    <clipPath id="idle-front"><rect x="-400" y="0" width="800" height="250"/></clipPath>
    <clipPath id="idle-back"><rect x="-400" y="-250" width="800" height="250"/></clipPath>
    <clipPath id="idle-sphere"><circle r="176"/></clipPath>
    ${radial('idle-world',stops)}
    ${radial('idle-flare',[[0,'#fff',.92],[.24,'#e6fdff',.56],[1,'#b5f6ff',0]],'.5','.5','.5')}
    ${radial('idle-reflect',[[0,'#fff',.62],[.6,'#fff',.36],[1,'#f7ffff',0]],'.5','.5','.5')}
    ${radial('idle-umbra',[[0,'#88eafa',.0],[.12,'#79f0ff',.51],[.46,'#69bded',.14],[1,'#63d5ff',0]],'.5','.5','.5')}
    <linearGradient id="idle-rim" x1=".11" y1=".1" x2=".84" y2=".91">
     <stop stop-color="#fff" stop-opacity=".81"/><stop offset=".41" stop-color="#d8f6ff" stop-opacity=".03"/><stop offset=".72" stop-color="#badbf0" stop-opacity=".16"/><stop offset="1" stop-color="#f9ffff" stop-opacity=".82"/>
    </linearGradient>
    <linearGradient id="idle-frost" x2=".82" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".64" stop-color="#f1fbff" stop-opacity=".27"/><stop offset="1" stop-color="#d4f6ff" stop-opacity="0"/></linearGradient>
   </defs>
   <g transform="translate(380 300)">
    ${glass?'':`<g stroke="${wire}">
     <circle r="241" opacity=".16"/><path d="${ticks(0,0,247,120,11)}" opacity=".48" stroke-width="1.7"/>
     <path d="M-361 0H361M0 -280V280" stroke-dasharray="3 10" opacity=".29"/>
     <g class="idle-turn" data-period="52s" data-phase="-9s">
     <circle r="241" stroke-width="2.2" stroke-dasharray="165 480 34 745" opacity=".73"/>
     <path d="M0 -234l8 -10 -8 -11 -8 11z" fill="#ffbd7b" stroke="#132f44" stroke-width="3"/>
     </g>
     <g class="idle-turn idle-reverse" data-period="36s" data-phase="-21s">
     <circle r="220" stroke-width="1.5" stroke-dasharray="9 10 14 51 2 18" opacity=".44"/>
     <circle cx="220" r="6.4" fill="#ddffff"/></g>
    </g>`}
    ${ring('back')}
    <circle cx="-91" cy="-113" r="183" fill="url(#idle-umbra)" opacity="${glass?.26:.7}"/>
    <circle r="176" fill="url(#idle-world)"/>
    <g clip-path="url(#idle-sphere)">${glass?glassFace:globeWire}
     <g class="idle-glint"><path d="M-191 17Q6 54 191 -12V89Q45 118 -181 54Z" fill="url(#idle-frost)"/></g>
     <circle r="175" stroke="url(#idle-rim)" stroke-width="${glass?2:3.4}"/>
    </g>
    ${ring('front')}
    <path transform="rotate(-19)" d="M-324 13C-312 94 77 118 299 38" opacity=".52" stroke="${wire}" stroke-width="1.1"/>
    ${glass?'':`<g transform="translate(-157 124) rotate(66)">
     <path d="M0 -17L12 12L0 7L-12 12Z" fill="#f8ffff" stroke="#002d3a" stroke-width="2"/>
     <circle r="25" stroke="${wire}" stroke-dasharray="2 5" opacity=".72"/>
    </g>`}
   </g></svg>`
 }
 // Decorative topographic survey. Coordinates and labels deliberately do not
 // represent targets, player positions or an authoritative route.
 function contours(){
  let d=''
  for(const [cx,cy,rx,ry,phase] of [[233,147,242,166,.1],[551,438,250,156,2.22],[554,96,144,121,1.18],[95,426,159,132,.73]]){
   for(let j=0;j<14;j++){
    const t=(1-j*.068),vertices=[]
    for(let i=0;i<68;i++){
     const a=i*Math.PI*2/68
     const k=t*(.925+.115*Math.cos(3*a+phase+t)+.053*Math.sin(5*a+phase+3*t)+.024*Math.sin(9*a+t*.76+phase))
     const x=cx+rx*k*Math.cos(a)+ry*.3*k*Math.sin(a)+(1-t)*38*Math.cos(phase)
     const y=cy+ry*k*Math.sin(a)+(1-t)*27*Math.sin(phase)
     vertices.push(fmt(x)+' '+fmt(y))
    }
    d+='M'+vertices.join('L')+'Z'
   }
  }
  return d
 }
 function tactical(){
  const route='M93 411L212 372L323 199L465 252L591 116L671 109'
  const nodes=[[93,411],[212,372],[323,199],[465,252],[591,116],[671,109]]
  const mark=(x,y,i)=>`<g transform="translate(${x} ${y})"><path d="M0 -7L7 0 0 7 -7 0Z" fill="${i===3?'#ffd18c':'#b7e3ea'}" stroke="#122533" stroke-width="3"/><path d="M-17 0L0 -17L17 0L0 17Z" stroke="currentColor" opacity=".51"/></g>`
  return `<svg viewBox="0 0 760 580" class="idle-tac" fill="none" aria-hidden="true"><defs>
    <pattern id="idle-grid" x="0" y="0" width="64" height="64" patternUnits="userSpaceOnUse">
     <path d="M0 64V0H64" stroke="currentColor" opacity=".38"/>
     <path d="M26 32H38M32 26V38" stroke="currentColor" opacity=".46"/></pattern>
    <clipPath id="idle-plot"><path d="M48 46H665L709 90V496L673 532H48Z"/></clipPath>
    <linearGradient id="idle-sweep" x1="0" y1=".46" x2=".92" y2=".65">
     <stop stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="currentColor" stop-opacity=".24"/>
    </linearGradient>
   </defs>
   <g clip-path="url(#idle-plot)">
    <rect x="45" y="44" width="670" height="490" fill="url(#idle-grid)"/>
    <path d="${contours()}" stroke="#84c4d4" stroke-opacity=".33" stroke-width="1"/>
    <path d="M0 278H760M380 37V562M169 547L560 10" stroke="#b3e3ef" stroke-dasharray="6 8" opacity=".37"/>
    <g transform="translate(380 278)" stroke="currentColor">
     <circle r="176" stroke-width="1.4" opacity=".59"/><circle r="132" stroke-dasharray="3 7" opacity=".5"/>
     <path d="${ticks(0,0,183,120,9)}" stroke-width="1.6" opacity=".68"/>
     <g class="idle-turn" data-period="13s" data-phase="-1.6s">
      <path d="M0 0L-84 -153A175 175 0 0 1 32 -172Z" fill="url(#idle-sweep)" stroke="none"/>
      <path d="M0 0L32 -172" stroke-width="2" opacity=".75"/>
      <path d="M-5 -181L0 -170L5 -181Z" fill="currentColor"/>
     </g>
    </g>
    <path d="${route}" stroke="#0e1d24" stroke-width="5"/><path d="${route}" stroke="#d2e7ed" stroke-dasharray="7 6" stroke-width="2.2"/>
    ${nodes.map(([x,y],i)=>mark(x,y,i)).join('')}
    <g transform="translate(465 252)">
      <circle class="idle-signal" r="32" stroke="currentColor" stroke-width="1.8"/>
      <path d="M14 17L86 89H168" stroke="currentColor"/>
      <path d="M-26 -10V-26H-10M26 -10V-26H10M-26 10V26H-10M26 10V26H10" stroke="currentColor" stroke-width="2"/>
     </g>
    <g fill="currentColor" font-family="B, sans-serif" font-weight="600" font-size="19" letter-spacing="2">
     <text x="559" y="333">NAV</text><text x="288" y="169">01</text><text x="550" y="98">03</text>
    </g>
    <g transform="translate(284 430)" stroke="currentColor" stroke-width="1.5" fill="#edcf9161">
      <path d="M0 -10L9 8L0 4L-9 8Z M25 16L34 34L25 30L16 34Z M50 -10L59 8L50 4L41 8Z" transform="rotate(47)"/>
     </g>
   </g>
   <g stroke="currentColor" stroke-width="2"><path d="M48 119V46H123 M643 46H665L709 90V126 M48 457V532H124M630 532H673L709 496V444"/>
    <path d="M68 60H114 M68 68H88 M584 515H660" opacity=".76"/>
   </g>
   <g stroke="currentColor" opacity=".65" stroke-width="6"><path d="M125 532H212" stroke-dasharray="4 6"/></g>
   <path d="M34 196V400M729 193V458M263 31H508" stroke="currentColor" stroke-dasharray="2 9" stroke-width="4" opacity=".67"/>
  </svg>`
 }
 // Use the original vector mark, then hand it off to its measured header position.
 // Never intercept touches. Losing the standby surface immediately releases the overlay.
 function introduction(host,mark){
  const canvas=host.querySelector('.sl-launch')
  const icon=canvas.querySelector('svg')
  icon.setAttribute('class','idle-entry-logo')
  canvas.className='idle-entry'
  canvas.setAttribute('aria-hidden','true')
  const holder=document.createElement('div'),ring=document.createElement('div')
  holder.className='idle-entry-symbol'
  ring.className='idle-entry-ring'
  const lens=document.createElement('i')
  lens.className='idle-lens'
  holder.append(lens,icon)
  const label=canvas.querySelector('b')
  canvas.replaceChildren(ring,holder,label)
  const word=host.querySelector('header b')
  // Remote receivers can turn or unfold at any point during the startup.
  // Animate the header's own cell so the logo never crosses the clock or
  // keeps a stale, screen-space destination after a viewport resize.
  const anchored=document.body.dataset.device==='mobile'
  if(anchored){
   canvas.hidden=true
   canvas.classList.add('idle-entry-anchored')
   canvas.replaceChildren(holder)
   word.prepend(canvas)
  }
  const fine='cubic-bezier(.22,.74,.16,1)'
  let visible=false,hiddenAt=0,queued=0,started=false,skin='',run=[],finishTimer=0
  function stop(){
   cancelAnimationFrame(queued);queued=0;clearTimeout(finishTimer)
   host.classList.remove('idle-gathering')
   if(!canvas.hidden)canvas.hidden=true
   for(const animation of run)animation.cancel()
   run=[]
  }
  function move(node,frames,ms,delay=0,easing=fine){
   const a=node.animate(frames,{duration:ms,delay,easing,fill:'both'})
   run.push(a)
  }
  function stage(main){
   queued=0
   if(!visible||host.hidden||document.hidden||window.SLReview){stop();return}
   if(anchored){
    canvas.hidden=false
    const glass=main==='glass',tactical=main==='briefing'
    const art=host.querySelector('.depart-grid aside')
    move(mark,[{opacity:0},{opacity:0,offset:.62},{opacity:1}],890,0,'linear')
    move(holder,[{opacity:0,transform:glass?'scale(.82)':'scale(.98)'},{opacity:1,transform:'none',offset:.38},{opacity:1,offset:.63},{opacity:0}],900,0,'linear')
    if(glass){
     move(lens,[{opacity:0,transform:'scale(.54,.79)'},{opacity:.8,transform:'scale(1.05,.99)',offset:.48},{opacity:0,transform:'scale(1.16)'}],620)
    }else{
     for(const [i,line] of [...icon.querySelectorAll('g>*')].entries()){
      const len=String(Math.ceil(line.getTotalLength())+1)
      move(line,[{strokeDasharray:len,strokeDashoffset:len},{strokeDasharray:len,strokeDashoffset:'0'}],tactical?350:480,45*i)
     }
    }
    move(art,[{opacity:.22,transform:glass?'scale(.95)':'scale(.98)'},{opacity:1,transform:'none'}],750)
    finishTimer=setTimeout(stop,935)
    return
   }
   if(!ring.childElementCount){
    ring.innerHTML='<svg viewBox="-200 -165 400 330" fill="none" stroke="currentColor"><g class="idle-fix"><path d="M-151-76V-94H-133M151-76V-94H133M-151 76V94H-133M151 76V94H133" stroke-width="1.5"/><path d="M-176 0H-71M176 0H71M0-113V-72" opacity=".58" stroke-dasharray="7 6"/><path d="M-153 0L-148-5L-143 0L-148 5ZM153 0L148-5L143 0L148 5Z" fill="currentColor"/><path d="M0-88L-5-96H5ZM-5 96H5L0 88Z" fill="currentColor"/><path d="M-92-74L-72-54M92 74L72 54M-92 74L-72 54M92-74L72-54" opacity=".74"/></g><g class="idle-scope"><circle r="74" stroke-dasharray="14 9 3 4" opacity=".5"/><circle r="86" opacity=".32"/><path d="'+ticks(0,0,79,96,6)+'" opacity=".64"/></g><g class="idle-entry-orbit" transform="rotate(-22)"><path d="M-131 10C-76 58 171 24 120-18M-88-28C-136-21-161 4-127 17" opacity=".42"/><circle cx="-127" cy="17" r="2.5" fill="currentColor"/></g></svg>'
   }
   host.classList.remove('idle-gathering')
   canvas.hidden=false
   const a=holder.getBoundingClientRect(),b=mark.getBoundingClientRect()
   const size=b.width/a.width
   if(!Number.isFinite(size)||size<.015||size>1){stop();return}
   const dx=b.left-a.left+(b.width-a.width)/2,dy=b.top-a.top+(b.height-a.height)/2
   const pose=(x,y,s)=>'translate('+fmt(x)+'px,'+fmt(y)+'px) scale('+s+')'
   const glass=main==='glass',tac=main==='briefing',hold=glass?1030:tac?1010:990,duration=glass?775:700
   const motion=glass?'cubic-bezier(.48,0,.16,1)':'cubic-bezier(.61,.02,.24,1)'
   // Only decorations and the clock make way. The actual game and paired-device labels stay visible.
   move(word,[{opacity:0},{opacity:1}],340,hold+duration-145)
   // Approximate one continuous curved descent. Sparse waypoints were leaving a
   // visible change of direction half way through the trip to the corner.
   const arc=Array.from({length:17},(_,i)=>{
    const t=i/16,u=t*(.46+.54*t),scale=1+(size-1)*u
    return {transform:pose(dx*t,dy*u,scale),offset:t,opacity:t<.87?1:Math.max(0,(1-t)/.13)}
   })
   move(holder,arc,duration,hold,motion)
   move(label,[{opacity:0,transform:'translateY(.35em)'},{opacity:1,transform:'none',offset:.34},{opacity:1,offset:.75},{opacity:0,transform:'translateY(-.3em)'}],hold+80,110,'linear')
   move(ring,[{transform:'scale(.81)',opacity:0},{transform:'none',opacity:1,offset:.34},{opacity:.86,offset:.68},{transform:'scale(1.24)',opacity:0}],hold+305,0,'linear')
   const art=host.querySelector('.depart-grid aside'),time=host.querySelector('.depart-grid article')
   move(art,[{opacity:0,transform:glass?'scale(.62) translateY(3%)':'scale(.83)'},{opacity:1,transform:glass?'scale(1.028) translateY(-.7%)':'none',offset:.77},{opacity:1,transform:'none'}],glass?980:770,hold+70)
   move(time,[{opacity:0,transform:'translateY(.8em)'},{opacity:1,transform:'none'}],680,hold+200)
   if(glass){
    move(lens,[{opacity:0,transform:'scale(.3,.42)'},{opacity:1,transform:'scale(1.065,.985)',offset:.38},{opacity:1,transform:'scale(.98,1.026)',offset:.58},{opacity:.87,transform:'scale(1)',offset:.76},{opacity:0,transform:'scale(1.24)'}],hold+370,0,'linear')
    move(icon,[{opacity:0,transform:'scale(.45)'},{opacity:1,transform:'scale(1.09,.97)',offset:.55},{transform:'scale(.98,1.023)',offset:.8},{opacity:1,transform:'none'}],810,35)
   }else{
    const lines=icon.querySelectorAll('g>*')
    for(let i=0;i<lines.length;i++){
     const line=lines[i],length=Math.ceil(line.getTotalLength())+1
     move(line,[{strokeDasharray:String(length),strokeDashoffset:String(length)},{strokeDasharray:String(length),strokeDashoffset:'0'}],tac?410:650,40+i*68)
    }
    for(const glyph of icon.querySelectorAll(':scope>path,:scope>circle'))move(glyph,[{opacity:.01,transform:'translate(-11px,12px) scale(.5)'},{opacity:1,transform:'none'}],445,287)
   }
   finishTimer=setTimeout(stop,hold+duration+255)
  }
  return (show,main,low)=>{
   if(!show){
    if(visible){hiddenAt=performance.now();visible=false;stop()}
    return
   }
   const disabled=low||window.StarDisplay?.boot===0||window.SLReview||!word.animate
   if(visible){
    if(queued)skin=main
    if((disabled||skin!==main)&&(!canvas.hidden||queued))stop()
    return
   }
   const first=!started
   visible=true;started=true;skin=main
   if(!disabled&&(first||performance.now()-hiddenAt>3100)){
    if(!anchored)host.classList.add('idle-gathering')
    // Desktop preferences may arrive just after its first paint. Hold only the art briefly.
    const deadline=performance.now()+380
    let warmed=0,readyFrames=0
    const prepare=(timestamp)=>{
     // Headless and older GPU drivers may need a long first composite. Let the
     // connection row paint first so that time is never deducted from the animation.
     if(warmed&&timestamp-warmed<60)readyFrames++
     else readyFrames=0
     if(!anchored&&readyFrames<3&&performance.now()<deadline+1700){
      warmed=timestamp||.01;queued=requestAnimationFrame(prepare);return
     }
     if(performance.now()<deadline&&(!window.latitudePrefs?.theme||window.latitudePrefs.theme!==skin)){
      queued=requestAnimationFrame(prepare);return
     }
     stage(skin)
    }
    queued=requestAnimationFrame(prepare)
   }
  }
 }
 // Only the main application fetches and caches news. The instrument accepts a bounded
 // text snapshot and never loads pictures or opens remote pages.
 let applyNews=null,latestNews
 const plain=(text,n)=>typeof text==='string'?text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):''
 function bulletin(data){
  if(!Array.isArray(data?.items))return null
  const seen=new Set(),items=[]
  for(const item of data.items.slice(0,60)){
   try{
    if(typeof item?.url!=='string'||item.url.length>650||/[\x00-\x20\\]/.test(item.url))continue
    const u=new URL(item.url),title=plain(item.title,155)
    const comm=u.pathname.startsWith('/comm-link/'),forum=u.pathname.startsWith('/spectrum/community/SC/forum/')
    if(!title||!comm&&!forum||u.protocol!=='https:'||u.host!=='robertsspaceindustries.com'||u.username||u.password||/%(?:5c|2f|00|0d|0a)/i.test(u.pathname))continue
    if(seen.has(u.href))continue
    seen.add(u.href)
    const date=plain(item.date,16)
    items.push({url:u.href,title,titleZh:plain(item.titleZh,155),summaryZh:plain(item.summaryZh,400),translatedBy:plain(item.translatedBy,12),kind:plain(item.kind,16),section:comm?'COMM-LINK':'SPECTRUM',author:plain(item.author,55),date:/^\d{4}-\d\d-\d\d$/.test(date)?date:'',summary:plain(item.summary,400)})
    if(items.length===20)break
   }catch{}
  }
  return items.length?{items,stale:data.stale===true}:null
 }
 function receive(data){
  const clean=bulletin(data)
  if(JSON.stringify(clean)===JSON.stringify(latestNews))return
  latestNews=clean
  applyNews?.(latestNews)
 }
 window.SLIdleNews=Object.freeze({set:receive})
 receive(window.slNewsSnapshot)
 function reader(host){
  const footer=host.querySelector('footer'),grid=host.querySelector('.depart-grid')
  const feed=document.createElement('section')
  feed.className='idle-news';feed.hidden=true
  feed.innerHTML='<button type="button" class="news-cover" aria-expanded="false" aria-controls="idle-press"><span class="news-top"><span class="news-station"></span><span class="news-date"></span><span class="news-index"></span></span><span class="news-headline"></span></button>'
  footer.append(feed)
  const sheet=document.createElement('div')
  sheet.id='idle-press';sheet.hidden=true
  sheet.setAttribute('role','region');sheet.setAttribute('aria-labelledby','news-title')
  sheet.innerHTML='<div class="news-tools"><span class="news-head"></span><button type="button" data-news="close">×</button></div>'+
    '<div class="news-copy"><h2 id="news-title"></h2><div class="news-by"></div><p></p><details class="news-origin" hidden><summary></summary><div lang="en"></div></details><code tabindex="0"></code></div>'+
    '<div class="news-tools"><button type="button" data-news="prev">‹</button><span class="news-count"></span><button type="button" data-news="next">›</button><button type="button" data-news="copy"></button></div>'
  grid.append(sheet)
  const trigger=feed.querySelector('button'),title=feed.querySelector('.news-headline'),f=s=>feed.querySelector(s),q=s=>sheet.querySelector(s)
  const copy=q('[data-news=copy]'),source=q('code')
  let bundle=null,current=0,hover=false,last=0,displayed=false,low=false,english=false,selected=''
  const z=(a,b)=>english?b:a
  const button=(id,cn,en)=>{const el=q('[data-news='+id+']');el.setAttribute('aria-label',z(cn,en));el.title=z(cn,en)}
  const count=n=>String(n).padStart(2,'0')
  function draw(animate,refresh=false){
   if(!bundle)return
   const item=bundle.items[current],index=count(current+1)+' / '+count(bundle.items.length)
   const kinds={chairman:['制作人来信','Chairman'],dev:['开发者回应','Developer'],version:['版本','Patch notes'],event:['活动','Events'],news:['官方动态','News']}
   const category=Object.hasOwn(kinds,item.kind)?kinds[item.kind]:kinds.news
   const section='RSI  /  '+category[english?1:0]
   const date=item.date?z('约 ','~ ')+item.date:''
   const badge=bundle.stale?z('已缓存','Cached'):''
   f('.news-index').textContent=index
   f('.news-date').textContent=[date,badge].filter(Boolean).join('  ·  ')
   f('.news-station').textContent=section
   const head=english?item.title:(item.titleZh||item.title)
   const summary=english?item.summary:(item.summaryZh||item.summary)
   title.textContent=head
   trigger.title=z('查看官网资讯','Read official update')
   selected=item.url
   if(animate&&!low&&title.animate){
    const briefing=host.dataset.idle==='briefing'
    title.animate([{opacity:0,transform:briefing?'translateX(9px)':'translateY(.68em)'},{opacity:1,transform:'none'}],{duration:briefing?350:590,easing:'cubic-bezier(.18,.8,.27,1)'})
   }
   if(!sheet.hidden){
    q('.news-head').textContent=section+'  ·  '+item.section+(badge?'   ·   '+badge:'')
    q('#news-title').textContent=head
    q('.news-by').textContent=[item.author,date,english||!item.titleZh?'':item.translatedBy==='local'?'本机翻译':item.translatedBy==='editor'?'星纬编译':''].filter(Boolean).join('  /  ')
    q('p').textContent=summary
    q('p').hidden=!summary
    q('.news-count').textContent=index
    const original=q('.news-origin')
    original.hidden=!!(english||!item.titleZh)
    if(!refresh||original.hidden)original.open=false
    q('.news-origin summary').textContent='对照英文原文'
    q('.news-origin div').textContent=[item.title,item.summary].filter(Boolean).join('\n\n')
    source.textContent=item.url
    if(!refresh)q('.news-copy').scrollTop=0
    q('[data-news=prev]').disabled=q('[data-news=next]').disabled=bundle.items.length===1
    copy.textContent=z('复制原文链接','Copy source URL')
    button('close','收起资讯','Close update');button('prev','上一条','Previous');button('next','下一条','Next')
   }
  }
  function expand(open){
   if(open&&!bundle)return
   if(host.classList.contains('news-active')!==open&&!low){
    const planet=host.querySelector('.depart-grid aside')
    if(planet&&planet.animate&&host.offsetHeight>=500&&host.offsetHeight>host.offsetWidth){
     const compact='translateY(-12%) scale(.66)'
     const frames=[{transform:'none'},{transform:compact}]
     planet.animate(open?frames:frames.reverse(),{duration:440,easing:'cubic-bezier(.2,.7,.27,1)'})
    }
   }
   sheet.hidden=!open;trigger.setAttribute('aria-expanded',String(open));host.classList.toggle('news-active',open)
   last=performance.now()
   if(open){
    draw(false)
    if(!low&&sheet.animate)sheet.animate([{opacity:.05,transform:'translateY(7px) scale(.985)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.15,.85,.24,1)'})
   }
  }
  function turn(step){
   if(!bundle)return
   const n=bundle.items.length
   current=(current+step+n)%n
   draw(true);last=performance.now()
  }
  async function copyURL(){
   const url=selected
   if(!bundle||!url||sheet.hidden)return
   let copied=false
   try{
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);copied=true}
   }catch{}
   if(url!==selected||sheet.hidden||!bundle)return
   if(!copied){
    try{
     const range=document.createRange(),selection=window.getSelection()
     range.selectNodeContents(source)
     selection.removeAllRanges();selection.addRange(range)
     copied=!!document.execCommand?.('copy')
     if(copied)selection.removeAllRanges()
     else source.scrollIntoView({block:'nearest'})
    }catch{}
   }
   copy.textContent=copied?z('已复制','Copied'):z('请选中链接复制','Select URL to copy')
  }
  feed.addEventListener('click',ev=>{ev.stopPropagation();expand(sheet.hidden)})
  feed.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true})
  feed.addEventListener('pointerleave',()=>{hover=false;last=performance.now()})
  sheet.addEventListener('click',ev=>{
   ev.stopPropagation()
   const action=ev.target.closest('[data-news]')?.dataset.news
   if(action==='close')expand(false)
   if(action==='prev'||action==='next')turn(action==='prev'?-1:1)
   if(action==='copy'&&ev.isTrusted)void copyURL()
  })
  document.addEventListener('keydown',ev=>{
   if(!sheet.hidden&&ev.key==='Escape'){ev.preventDefault();expand(false);trigger.focus({preventScroll:true})}
  })
  applyNews=data=>{
   const active=bundle&&selected
   bundle=data
   feed.hidden=!data;host.classList.toggle('has-news',!!data)
   if(!data){
    expand(false);current=0;selected='';title.textContent=source.textContent=q('p').textContent=q('#news-title').textContent=q('.news-origin div').textContent=''
    return
   }
   current=Math.max(0,data.items.findIndex(item=>item.url===active))
   last=performance.now()
   // Keep the native scroll momentum on a refresh of the same article.
   draw(false,!!active&&active===data.items[current].url)
  }
  applyNews(latestNews)
  return function tick(show,reduce){
   if(!bundle)return
   if(!show||document.hidden){
    if(!sheet.hidden)expand(false)
    displayed=false;hover=false;return
   }
   const now=performance.now(),en=!!window.StarDisplay?.en
   low=reduce
   if(!displayed||english!==en){
    displayed=true;english=en;draw(false);last=now
   }
   if(!low&&!hover&&sheet.hidden&&bundle.items.length>1&&now-last>=11500)turn(1)
  }
 }
 // Idle-only optical field. The right-hand globe is the original SVG.
 // Use the existing Departure.update heartbeat for ordinary idle frames.
 function daylight(d){
  const clock=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600+d.getMilliseconds()/3600000
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  return smooth((clock-6)/2)*(1-smooth((clock-18)/2))
 }
 // Read the actual, transformed orbit lights and screen-space glass bounds.
 // Only the pointer can request a one-shot frame. Idle light follows the
 // existing display tick, including on systems without WebGL.
 function glassOptics(host){
  const surfaces=[...host.querySelectorAll('header span,footer>div,.news-cover,#idle-press')]
  const buttons=[...host.querySelectorAll('#idle-press button')]
  const panes=new Float32Array(20),radii=new Float32Array(5)
  const nodes=surfaces.concat(buttons)
  let enabled=false,hover=null,pending=0,last=-1,px=0,py=0,globe=null,stars=[]
  const fine=n=>n.toFixed(1)+'px'
  function leave(){
   if(pending)cancelAnimationFrame(pending)
   pending=0
   if(hover){delete hover.dataset.idleShine;hover=null}
  }
  function aim(){
   pending=0
   if(!enabled||document.hidden||host.hidden){leave();return}
   // Status cards intentionally pass clicks through. Hit-test in viewport
   // space, so a moving grid and zoomed / mirrored views behave identically.
   let hit=null,r
   for(let i=nodes.length-1;i>=0;i--){
    const node=nodes[i]
    if(node.disabled)continue
    r=node.getBoundingClientRect()
    if(!r.width||px<r.left||px>r.right||py<r.top||py>r.bottom)continue
    const rad=Math.min(r.width/2,r.height/2,parseFloat(getComputedStyle(node).borderTopLeftRadius)||0)
    if(Math.hypot(Math.max(r.left+rad-px,px-r.right+rad,0),Math.max(r.top+rad-py,py-r.bottom+rad,0))<=rad){hit=node;break}
   }
   if(hit!==hover)leave()
   if(!hit)return
   hit.style.setProperty('--sl-glint-x',fine(px-r.left))
   hit.style.setProperty('--sl-glint-y',fine(py-r.top))
   if(!hover){hover=hit;hit.dataset.idleShine=''}
  }
  function move(e){
   if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return
   px=e.clientX;py=e.clientY
   if(!pending)pending=requestAnimationFrame(aim)
  }
  function toggle(on){
   if(enabled===on){
    if(on&&!globe?.isConnected){globe=host.querySelector('.idle-orb');stars=[...globe.querySelectorAll('.idle-turn circle[r="5.4"]')].slice(0,2);last=-1}
    return
   }
   enabled=on
   const op=on?'addEventListener':'removeEventListener'
   window[op]('pointermove',move,{capture:true,passive:true})
   document[op]('pointerleave',leave)
   window[op]('blur',leave)
   window[op]('resize',leave)
   if(on){
    host.dataset.idleOptics=''
    globe=host.querySelector('.idle-orb')
    // Front and rear halves use the same transform. Measure each only once.
    stars=[...globe.querySelectorAll('.idle-turn circle[r="5.4"]')].slice(0,2)
   }else{
    leave();last=-1;globe=null;stars=[]
    delete host.dataset.idleOptics
    panes.fill(0)
   }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)toggle(false)})
  function light(on,now,t){
   toggle(on&&!document.hidden&&!host.hidden)
   if(!enabled||now-last<90&&last>=0)return
   last=now
   const bounds=host.getBoundingClientRect(),orb=globe.getBoundingClientRect()
   if(!bounds.width||!orb.width)return
   const lamps=stars.map(el=>el.getBoundingClientRect())
   // The moving highlights are the two broad light lobes in standbyField.
   const skyX=bounds.left+bounds.width*(.91+.12*Math.sin(t))
   const skyY=bounds.top+bounds.height*(.19+.18*Math.cos(t))
   const lowX=bounds.left+bounds.width*(.06+.13*Math.cos(t))
   const lowY=bounds.top+bounds.height*(1.06-.13*Math.sin(t))
   const records=surfaces.map((node,i)=>{
    const r=node.getBoundingClientRect(),a=r.width/2,b=r.height/2
    if(!a||!b){panes[i*4+2]=0;return null}
    const x=r.left+a,y=r.top+b
    panes.set([x-bounds.left,y-bounds.top,a,b],i*4)
    radii[i]=Math.min(a,b,parseFloat(getComputedStyle(node).borderTopLeftRadius)||0)
    // Compress grazing angles toward the corner, leaving a narrow hot rim
    // and a dimmer internal reflection on the opposing side of the pane.
    const at=(lx,ly)=>{
     const dx=lx-x,dy=ly-y
     const nx=dx/(a+.56*Math.abs(dy)),ny=dy/(b+.32*Math.abs(dx))
     const s=Math.max(1,Math.abs(nx),Math.abs(ny))
     return fine(a*(1+nx/s))+' '+fine(b*(1+ny/s))
    }
    const ox=orb.left+orb.width*.5,oy=orb.top+orb.height*.5
    const near=Math.hypot(x-ox,y-oy)/Math.max(1,bounds.height)
    const trail=lamps.map(s=>at(s.left+s.width/2,s.top+s.height/2))
    return [node,at(ox,oy),trail[0],trail[1],at(skyX,skyY),at(lowX,lowY),(.64/(1+near*near)).toFixed(3)]
   })
   for(const row of records)if(row){
    const [node,orb,a,b,sky,low,strength]=row
    const put=(k,v)=>{if(v&&node.style.getPropertyValue(k)!==v)node.style.setProperty(k,v)}
    put('--sl-orb-ray',orb);put('--sl-orbit-a',a);put('--sl-orbit-b',b)
    put('--sl-sky-ray',sky);put('--sl-low-ray',low);put('--sl-orb-energy',strength)
   }
  }
  return {light,panes,radii,toggle}
 }
 function standbyField(host,bed,optics){
const vertex='#version 300 es\nout vec2 uv;void main(){vec2 a=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}'
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 scale;
uniform float t,day,night,iris;
uniform vec2 glassSize;
uniform vec4 panes[5];
uniform float radii[5];
float sq(float x){return x*x;}
float fog(vec2 v){return exp2(-dot(v,v));}
// Bend the existing sky along each rounded bevel in CSS pixel space. This
// changes only the underlying light ribbons, never the dial or the text.
vec2 bend(vec2 uv0){
 vec2 px=uv0*glassSize;
 for(int i=0;i<5;i++){
  vec4 box=panes[i];
  vec2 d=px-box.xy;
  vec2 edge=abs(d)-box.zw;
  if(box.z<=0.||max(edge.x,edge.y)>0.)continue;
  float radius=radii[i];
  vec2 q=max(edge+radius,0.);
  float len=length(q);
  float depth=radius-len;
  if(depth<=0.||len<.01)continue;
  float w=min(10.,radius*.7);
  float z=clamp(depth/w,0.,1.);
  vec2 slope=sign(d)*q/len;
  return uv0+slope*(w*3.6*z*sq(1.-z))/glassSize;
 }
 return uv0;
}
void main(){
 vec2 xy=bend(uv);
 // Adaptive dawn is lit by the same sweeping ice / copper rim as the trailer.
 float morning=day;
 float moon=1.-day;
 vec3 ice=mix(vec3(.59,.77,.98),vec3(.79,.65,1.),iris);
 vec3 top=mix(vec3(.42,.57,.72),vec3(.17,.10,.34),iris);
 vec3 rose=mix(vec3(.92,.72,.53),vec3(1.,.55,.78),iris);
 vec3 cold=mix(vec3(.024,.030,.042),vec3(.063,.041,.122),iris);
 vec3 bg=cold+mix(vec3(.066,.077,.094),vec3(.103,.084,.183),iris)*fog((xy-vec2(.55,.32))*vec2(1.75,1.42));
 float rim=fog((xy-vec2(.91+.12*sin(t),.19+.18*cos(t)))*vec2(2.1,2.22));
 float low=fog((xy-vec2(.06+.13*cos(t),1.06-.13*sin(t)))*vec2(1.98,2.6));
 vec3 sunset=vec3(.51,.268,.163)*night*4.*morning*moon;
 bg+=mix(vec3(.083,.094,.113),top*.35,max(iris,night))*rim+mix(vec3(.052,.070,.106),vec3(.13,.06,.18),iris)*low;
 vec3 sky=vec3(.680,.810,.903)+vec3(.113,.103,.091)*fog((xy-vec2(.13,.05))*2.55)
     +vec3(-.144,.042,.047)*rim+vec3(.135,.014,.013)*fog((xy-vec2(.83,.955))*3.88)
     +vec3(.015,-.036,.054)*low;
 bg=mix(bg,sky,morning)+sunset*fog((xy-vec2(.69,1.1))*vec2(2.3,3.13));
 for(int j=0;j<3;j++){
  float n=float(j);
  vec2 center=j==2?vec2(.275,1.387):vec2(.556+.135*n,.412+.086*n);
  vec2 p=(xy-center)*vec2(scale.x,1.);
  float phase=t+n*1.106;
  p-=vec2(.109*sin(phase)+.033*sin(t*2.+n),.061*cos(phase));
  float rot=.476+.095*n+.081*sin(t+.53*n);
  vec2 axis=vec2(cos(rot),sin(rot));
  vec2 v=vec2(dot(p,axis*vec2(1.,-1.))*(j==2?.66:.535+.111*n),dot(p,axis.yx));
  float r=length(v);
  vec2 cs=v/max(.0001,r);
  // Harmonics of the unit circle avoid a visible atan seam and keep the
  // position and the first derivative identical on either side of the loop.
  vec2 c2=vec2(cs.x*cs.x-cs.y*cs.y,2.*cs.x*cs.y);
  vec2 c3=vec2(dot(c2,cs*vec2(1.,-1.)),dot(c2,cs.yx));
  vec2 c4=vec2(c2.x*c2.x-c2.y*c2.y,2.*c2.x*c2.y);
  float u=t+n,rr=j==0?.493:j==1?.398:.84;
  float D=r-rr-.029*dot(c3,vec2(sin(u),cos(u)));
  if(abs(D)>.39)continue;
  float energy=sq(.5+.5*dot(c3,vec2(cos(t-n*2.4),sin(t-n*2.4))));
  float a=n+2.*t;
  float spot=.5+.5*dot(c4,vec2(sin(a),cos(a)));spot=sq(sq(sq(sq(spot))));
  float k=.17+.52*energy+.51*spot;
  float width=.055+.075*sq(dot(cs,vec2(sin(u),cos(u))));
  float z=D/width;
  vec3 base=mix(ice,rose,sq(dot(c2,vec2(cos(u),sin(u))))*(.27+.62*night+.51*iris));
  float vis=(.38+.62*smoothstep(0.,.76,xy.x))*(j==2?.7:1.);
  float belt=exp2(-sq(z+.24)*1.43);
  float thin=exp2(-sq(z-.044)*33.);
  float side=smoothstep(-.84,-.07,z)*(1.-smoothstep(-.04,.13,z));
  float sharp=(.08+.55*spot+.34*energy)*vis;
  float edge=exp2(-sq(D/max(.0012,scale.y)))+.28*exp2(-sq(D/.0059));
  vec3 ref=mix(base,vec3(.93,.98,1.),.12+.5*spot);
  vec3 dark=ref*(.16*belt+.142*thin)*k-bg*.55*side;
  vec3 bright=vec3(-.137,-.048,-.019)*belt*k+vec3(-.116,-.098,-.058)*side+ref*.143*thin*k;
  bg+=mix(dark,bright,morning)*vis;
  bg+=sharp*(edge*ref*.73+spot*vec3(.14,.16,.2)*exp2(-sq(D/.014)));
 }
 // One stationary half-step on either side of the 8-bit boundary.
 // Adjacent pixels cross it separately; no time-dependent film grain.
 float stable=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 color=vec4(bg+vec3(stable),1.);
}`

 const cycle=42000
 const contrast=matchMedia('(forced-colors: active)')
 const solid=matchMedia('(prefers-reduced-transparency: reduce)')
 const remote=document.body.dataset.device==='mobile'
 const small=remote||navigator.hardwareConcurrency<=4
 const budget=small?168000:490000
 const interval=1000/(small?10:20)
 let el=null,g=null,program,vars,failed=false,limited=false
 let last=-1,selected=null,old=null,ink=null,start=-1,stamp=-1,quiet=false
 function init(){
  try{
   g=el.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false})
   if(!g)return false
   program=g.createProgram()
   for(const [type,source] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
    const shader=g.createShader(type);g.shaderSource(shader,source);g.compileShader(shader)
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS)){console.warn('Background shader:',g.getShaderInfoLog(shader));return false}
    g.attachShader(program,shader);g.deleteShader(shader)
   }
   g.linkProgram(program)
   if(!g.getProgramParameter(program,g.LINK_STATUS))return false
   g.useProgram(program);vars=Object.fromEntries(['scale','day','night','iris','t'].map(k=>[k,g.getUniformLocation(program,k)]))
   vars.panes=g.getUniformLocation(program,'panes[0]')
   vars.radii=g.getUniformLocation(program,'radii[0]')
   vars.glassSize=g.getUniformLocation(program,'glassSize')
   return true
  }catch{return false}
 }

 function attach(){
  if(!el){
   el=document.createElement('canvas');el.className='sl-idle-flow'
   el.setAttribute('aria-hidden','true')
   el.addEventListener('webglcontextlost',event=>{
    event.preventDefault();failed=true;g=null;el.remove()
    if(selected)host.dataset.idleFlow='fallback'
   })
   el.addEventListener('webglcontextrestored',()=>{failed=false;g=null;last=stamp=-1})
  }
  if(!g&&!init()){failed=true;g=null;return false}
  if(el.parentNode!==bed)bed.prepend(el)
  return true
 }
 let tween=0,goal=0,iris=-1,autoLight=-1
 function setSky(d,v,a){
  // One continuous solar fraction drives both the canvas and every CSS
  // material, including the text shadows. No whole-minute palette changes.
  if(stamp===d&&iris===v&&autoLight===a)return false
  if(stamp!==d)host.style.setProperty('--sl-sky-amount',String(d))
  if(iris!==v)host.style.setProperty('--sl-sky-iris',String(v))
  if(autoLight!==a)host.style.setProperty('--sl-sky-auto',String(a))
  stamp=d;iris=v;autoLight=a
  return true
 }
 function deactivate(){
  if(!selected)return
  if(tween)cancelAnimationFrame(tween)
  tween=0;selected=null;last=start=stamp=iris=autoLight=-1;old=ink=null
  delete host.dataset.idleFlow;delete host.dataset.idleAuto
  for(const key of ['amount','iris','auto'])host.style.removeProperty('--sl-sky-'+key)
  el?.remove()
 }
 // The idle telemetry loop sleeps between 10 Hz samples. Only a live
 // palette change borrows display frames. Retarget from the last paint,
 // and leave the orbit and 42 s sky on their original clocks.
 function step(){
  tween=0
  if(start>=0&&selected&&!document.hidden&&!host.hidden)update(selected,quiet,goal)
 }
 function update(mode,low,day){
  goal=day
  if(!mode||contrast.matches||solid.matches){optics.toggle(false);deactivate();return}
  if(document.hidden)return
  const now=performance.now()
  const angle=Math.PI*2*(((low?3600:now)%cycle)/cycle)
  optics.light(!low&&(!remote||window.latitudeUnit==='desktop'),now,angle)
  if(mode==='planet'){deactivate();return}
  const save=!!navigator.connection?.saveData
  const change=selected!==mode||limited!==save
  limited=save
  if(change||quiet!==low){
   old=ink;start=old&&!low&&selected!==mode?now:-1;stamp=last=-1
   selected=mode;quiet=low
   host.dataset.idleAuto=String(mode==='auto')
  }
  const scale=Math.min(1,window.devicePixelRatio||1,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)))
  const w=Math.max(2,Math.round(innerWidth*scale)),h=Math.max(2,Math.round(innerHeight*scale))
  const resize=!!el&&!failed&&!limited&&(el.width!==w||el.height!==h)
  const passive=low||failed||limited
  if(start>=0&&!tween)tween=requestAnimationFrame(step)
  const period=start>=0?1000/(small?30:60):passive?(mode==='auto'?1000:Infinity):interval
  if(last>=0&&!resize&&now-last<period-1.5)return
  last=now
  const auto=mode==='auto'
  const wanted=[day,+auto,+(mode==='violet')]
  const p=start<0?1:Math.min(1,Math.max(0,(now-start)/1760))
  const mix=p*p*p*(10-15*p+6*p*p)
  ink=p===1?wanted:wanted.map((d,i)=>old[i]+(d-old[i])*mix)
  if(p===1)start=-1
  if(!setSky(ink[0],ink[2],ink[1])&&passive&&!resize&&start<0)return
  if(failed||limited||!attach()){
   el?.remove();if(host.dataset.idleFlow!=='fallback')host.dataset.idleFlow='fallback';return
  }
  if(el.width!==w||el.height!==h){el.width=w;el.height=h;g.viewport(0,0,w,h)}
  g.uniform1f(vars.day,ink[0]);g.uniform1f(vars.night,ink[1]);g.uniform1f(vars.iris,ink[2])
  g.uniform1f(vars.t,angle)
  g.uniform2f(vars.glassSize,innerWidth,innerHeight)
  g.uniform4fv(vars.panes,optics.panes)
  g.uniform1fv(vars.radii,optics.radii)
  g.uniform2f(vars.scale,Math.max(1.08,Math.min(2.18,w/h)),1.05/h)
  g.drawArrays(g.TRIANGLES,0,3)
  if(host.dataset.idleFlow!=='on')host.dataset.idleFlow='on'
 }
 return update
 }

 function mount(host){
  if(document.body.dataset.device==='mobile')host.dataset.menu='standby'
  const q=s=>host.querySelector(s),aside=q('aside'),grid=q('.depart-grid')
  const logo=q('.sl-launch-icon').cloneNode(true)
  logo.className.baseVal='idle-mark';logo.setAttribute('aria-hidden','true')
  q('header b').replaceChildren(logo,document.createTextNode('STAR LATITUDE'))
  const launch=introduction(host,logo),news=reader(host)
  const bed=document.createElement('div')
  bed.className='idle-bed';bed.setAttribute('aria-hidden','true')
  const foot=document.createElement('div')
  foot.className='idle-maker';foot.hidden=true
  foot.innerHTML='<span></span><img alt="">'
  foot.querySelector('img').onerror=()=>{foot.hidden=true}
  q('article').append(foot)
  host.prepend(bed)
  const optics=glassOptics(host),flow=standbyField(host,bed,optics)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let art='',palette='',last='',maker='',wasVisible=false
  function paint(main,choice,low,mode,day){
   const glass=main==='glass'&&choice!=='planet'
   const k=glass?'glass/field':main+'/'+choice
   if(host.dataset.glass!==choice)host.dataset.glass=choice
   if(k!==art){
    if(art&&wasVisible&&!low&&aside.animate){
     const timing={duration:540,easing:'cubic-bezier(.18,.78,.23,1)'}
     aside.animate([{opacity:.07,transform:'translateY(4px) scale(.98)'},{opacity:1,transform:'none'}],timing)
     bed.animate([{opacity:.18},{opacity:1}],timing)
    }
    art=k
    host.dataset.idle=main
    bed.innerHTML=main==='glass'?'':stars()
    aside.innerHTML=main==='briefing'?tactical():globe(main==='glass',glass?'field':choice)
    for(const el of aside.querySelectorAll('[data-period]')){
     el.style.setProperty('--period',el.dataset.period)
     el.style.setProperty('--phase',el.dataset.phase)
    }
   }
   flow(main==='glass'?(mode==='auto'?'auto':choice):null,low,day)
   const action=low?'true':'false'
   if(action!==host.dataset.idleQuiet)host.dataset.idleQuiet=action
  }
  function setBrand(code,en){
   const key=code+'/'+en
   if(key===palette)return
   palette=key
   const logo=code&&Cockpit.logo(code),brand=code&&Cockpit.brands[code]
   foot.hidden=!logo
   host.dataset.idleMaker=brand?code:''
   if(logo){
    foot.querySelector('span').textContent=en?'LAST SHIP':'上次登舰'
    const icon=foot.querySelector('img')
    if(icon.src!==logo)icon.src=logo
    icon.setAttribute('title',en?brand[2]:brand[1])
   }
  }
  return function update(visible,model,steady,instant){
   if(!visible){
    if(wasVisible)flow(null,true,0)
    if(model?.flags?.hasVehicle&&model?.ship&&(model.ship.makerKey||model.ship.manufacturer)!==last){
     last=model.ship.makerKey||model.ship.manufacturer
     maker=Cockpit.code(model.ship)
    }
    launch(false);news(false)
    wasVisible=false
    return
   }
   const prefs=window.latitudePrefs||{}
   const main=['glass','briefing'].includes(prefs.theme)?prefs.theme:'orbit'
   const low=!!(motion.matches||steady||navigator.connection?.saveData)
   const selected=main==='glass'?prefs.glassTone:''
   // Keep the old descriptive tone for integrations. It never selects a
   // new visual subtree or a new palette while the automatic field is active.
   const clock=selected==='auto'?(instant||new Date()):null
   const day=clock?daylight(clock):+(selected==='mist'||!selected)
   const tone=clock?(day>.5||day===.5&&clock.getHours()<12?'mist':'graphite'):
     ['graphite','violet','planet'].includes(selected)?selected:'mist'
   paint(main,tone,low,selected,day)
   launch(true,main,low);news(true,low)
   setBrand(maker,!!window.StarDisplay?.en)
   if(!wasVisible&&!low&&!host.classList.contains('idle-gathering')&&grid.animate)grid.animate([{opacity:.35},{opacity:1}],{duration:510,easing:'cubic-bezier(.18,.8,.32,1)'})
   wasVisible=true
  }
 }
 return {mount}
})()
