// Window-only art. No bridge to the game, no real or invented numeric readouts.
const tau = 2*Math.PI
const css = name=>document.getElementById(name)
const easing = 'cubic-bezier(.21,.75,.18,1)'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const reduce = matchMedia('(prefers-reduced-transparency: reduce)')
const contrast = matchMedia('(forced-colors: active)')
const raster = (w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})

// A grazing ray bends inwards at the rounded bevel. Use Snell's law for a
// shallow acrylic/ice profile. Middle texels have no displacement and the
// filter is confined to the backdrop, never the contents of a control.
function lensMap(w,h,r,edge){
 const map=raster(w,h),ctx=map.getContext('2d'),p=ctx.createImageData(w,h)
 const tx=Math.min(w/2,r),ty=Math.min(h/2,r)
 const bend=new Float32Array(257)
 for(let i=0;i<bend.length;i++){
  const a=1-i/256
  const slope=Math.atan2(a,Math.sqrt(1-a*a))
  const delta=slope-Math.asin(Math.sin(slope)/1.33)
  bend[i]=Math.min(1,2.65*Math.tan(delta))*Math.min(1,i/17)
 }
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=4){
  const dx=x+.5-Math.min(w-tx,Math.max(tx,x+.5))
  const dy=y+.5-Math.min(h-ty,Math.max(ty,y+.5))
  const d=Math.sqrt(dx*dx+dy*dy),z=(Math.min(tx,ty)-d)/edge
  const f=d&&z>0&&z<1?bend[Math.round(z*256)]*116/d:0
  p.data[j]=128-dx*f;p.data[j+1]=128-dy*f;p.data[j+2]=128;p.data[j+3]=255
 }
 ctx.putImageData(p,0,0);return map.toDataURL()
}
// One retained sheet of coloured glass behind the app. The two colours share
// the same curves so a theme change never moves a reflection across the text.
function landscape(){
 const canvas=raster(1,1);canvas.className='sl-glacier';canvas.setAttribute('aria-hidden','true')
 document.body.prepend(canvas)
 const ctx=canvas.getContext('2d',{alpha:false})
 let key=''
 return dark=>{
  const scale=Math.min(1.35,devicePixelRatio,1920/innerWidth)
  const w=Math.round(scale*innerWidth),h=Math.round(scale*innerHeight),sig=[w,h,dark].join('/')
  if(!w||!h||sig===key)return
  key=sig;canvas.width=w;canvas.height=h
  ctx.setTransform(w/1440,0,0,h/920,0,0)
  const g=(stops,x,y,a,b)=>{
   const fill=ctx.createLinearGradient(x,y,a,b)
   stops.forEach(([offset,c])=>fill.addColorStop(offset,c));return fill
  }
  const mist=['#b1c2d4','#bfcfdd','#92b1c5','#a9c4cf','#bcbccc']
  const ink=['#16181c','#33383e','#202328','#0f1113','#24262a']
  const cols=dark?ink:mist
  ctx.fillStyle=g(cols.map((c,i)=>[i/4,c]),268,-70,1075,1000)
  ctx.fillRect(0,0,1440,920)
  const light=(x,y,sx,sy,rgb,alpha)=>{
   ctx.save();ctx.translate(x,y);ctx.scale(sx,sy)
   const b=ctx.createRadialGradient(0,0,0,0,0,1)
   b.addColorStop(0,'rgba('+rgb+','+alpha+')');b.addColorStop(1,'rgba('+rgb+',0)')
   ctx.fillStyle=b;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  light(880,130,870,490,dark?'78,80,83':'155,214,221',.68)
  light(1240,900,970,514,dark?'72,73,76':'231,197,198',.53)
  light(98,166,628,592,dark?'77,78,80':'217,224,226',.53)
  const facets=[
   ['M-310 362 Q120 71 515 365 T1780 188 L1580 896 Q710 1210 -180 547 Z',527,198,638,659],
   ['M-230 749 C87 295 510 807 939 327 S1582 108 1672 -125 L1760 547 Q641 410 -116 1170 Z',710,201,1025,763],
   ['M-377 810 Q56 569 395 745 C915 1003 1236 200 1695 346 L1663 1000 H-170 Z',1128,491,1280,937],
   ['M-246 1081 C240 414 870 1337 1549 544 L1612 1056 Z',984,707,1100,1032]
  ]
  const layers=dark?[['#090b0f76','#61707c37','#30333801'],['#25282c0d','#a6afb535','#0b0e126a'],['#08090ba6','#090b0d48','#8a8f9630'],['#08080b99','#666c764d','#0000004f']]:
   [['#c7d0ee6b','#a9cdda73','#a4c2d000'],['#a8c9dc18','#d4edfa77','#5383a46d'],['#7897c373','#939ab946','#ffe3d45a'],['#8cabcd77','#f3d3c564','#dccfdb2e']]
  for(let i=0;i<facets.length;i++){
   const [d,x,y,a,b]=facets[i],path=new Path2D(d)
   ctx.save()
   ctx.shadowBlur=26*scale;ctx.shadowOffsetY=9*scale
   ctx.shadowColor=dark?'#05070950':'#42566626'
   ctx.fillStyle=g(layers[i].map((c,j)=>[j/2,c]),x,y,a,b);ctx.fill(path)
   ctx.shadowColor='transparent';ctx.clip(path)
   const caustic=g([[0,'#ffffff00'],[.3,dark?'#858d9c15':'#d1eff428'],[.62,dark?'#93969e49':'#f1ffffa2'],[1,'#ffffff00']],0,0,1470,236)
   ctx.strokeStyle=caustic
   for(const [opacity,width,blur] of [[.48,48,14],[.56,13,6],[.66,4,2]]){
    ctx.globalAlpha=opacity;ctx.lineWidth=width;ctx.filter='blur('+Math.min(25,scale*blur)+'px)';ctx.stroke(path)
   }
   ctx.restore()
  }
 }
}
function optics(plate){
 const paint=landscape()
 const defs=document.createElementNS('http://www.w3.org/2000/svg','svg')
 defs.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
 defs.setAttribute('aria-hidden','true')
 document.body.append(defs)
 const glass=()=>document.documentElement.dataset.skin==='glass'&&!reduce.matches&&!contrast.matches
 let task=0,defer=0,id=0
 const table=new Map()
 const invalidate=()=>{cancelAnimationFrame(task);task=requestAnimationFrame(update)}
 const observer=new ResizeObserver(()=>{clearTimeout(defer);defer=setTimeout(invalidate,60)})
 const update=()=>{
  if(!glass())return
  const dark=document.documentElement.dataset.tone==='graphite'
  paint(dark)
  const boxes=[plate,...document.querySelectorAll('#rail,#workspace .scene:not([hidden]) :is(#hero,section,.aw-list,.aw-desc,.author,.walk-stage)')]
  for(const el of boxes){
   const w=el.offsetWidth,h=el.offsetHeight
   if(w<38||h<29||el.closest('.aw-list section,.walk-stage section,.screen-bed,.title-preview')||el.matches('section section'))continue
   const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||22)
   const key=[w,h,r].join(':')
   let state=table.get(el)
   if(!state){
    const name=el===plate?'rail':el.id==='hero'?'pane':String(++id)
    const title='sl-optic-'+name
    const filter=document.createElementNS(defs.namespaceURI,'filter')
    for(const [k,v] of Object.entries({id:title,x:'0',y:'0',width:'100%',height:'100%','color-interpolation-filters':'sRGB'}))filter.setAttribute(k,v)
    const image=document.createElementNS(defs.namespaceURI,'feImage')
    image.setAttribute('preserveAspectRatio','none');image.setAttribute('result','normal')
    const map=document.createElementNS(defs.namespaceURI,'feDisplacementMap')
    for(const [k,v] of Object.entries({in:'SourceGraphic',in2:'normal',xChannelSelector:'R',yChannelSelector:'G',scale:el===plate?'30':name==='pane'?'66':'48'}))map.setAttribute(k,v)
    filter.append(image,map);defs.append(filter)
    state={image,filter,key:null};table.set(el,state)
    el.style.setProperty('--sl-lens','url(#'+title+')');observer.observe(el)
   }
   if(state.key===key)continue
   const ratio=Math.min(1,690/Math.max(h,w))
   state.image.setAttribute('href',lensMap(Math.round(w*ratio),Math.round(h*ratio),Math.round(r*ratio),Math.max(3,Math.round(Math.min(21,r*.86)*ratio))))
   state.key=key
  }
  for(const [el,entry] of table)if(!el.isConnected){entry.filter.remove();observer.unobserve(el);table.delete(el)}
 }
 window.addEventListener('resize',()=>{clearTimeout(defer);defer=setTimeout(invalidate,100)})
 const change=new MutationObserver(invalidate)
 change.observe(css('workspace'),{subtree:true,attributes:true,attributeFilter:['hidden']})
 let pending=false,px=0,py=0,prev=null
 document.addEventListener('pointermove',e=>{
  if(!glass()||motion.matches||document.hidden)return
  px=e.clientX;py=e.clientY
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{
   pending=false
   const el=document.elementFromPoint(px,py)?.closest('#rail, #hero, #workspace .scene section')
   if(prev&&prev!==el){prev.style.removeProperty('--ice-x');prev.style.removeProperty('--ice-y')}
   prev=el
   if(!el||el.matches('section section')||el.closest('.aw-list,.walk-stage'))return
   const rect=el.getBoundingClientRect()
   el.style.setProperty('--ice-x',(16+(px-rect.left)/rect.width*68).toFixed(1)+'%')
   el.style.setProperty('--ice-y',((py-rect.top)/rect.height*14-9).toFixed(1)+'%')
  })
 },{passive:true})
 return invalidate
}

function instruments(hero){
 const layer=raster(1080,560)
 layer.className='sl-kinetic';layer.setAttribute('aria-hidden','true')
 hero.append(layer)
 const c=layer.getContext('2d')
 c.scale(2,2);c.lineCap='round'
 const line=(x,y,a,b,col,width=1)=>{
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
 }
 function dot(x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function point(x,y,r,col){
  const g=c.createRadialGradient(x,y,.1,x,y,r*5)
  g.addColorStop(0,col);g.addColorStop(1,col+'00')
  dot(x,y,r*5,g);dot(x,y,r,col)
 }
 function sweep(x,y,r,t,color){
  c.save();c.translate(x,y);c.rotate(t)
  c.beginPath();c.arc(0,0,r,-.62,0);c.lineWidth=1.3;c.strokeStyle=color;c.stroke()
  dot(r,0,1.8,color);c.restore()
 }
 // Sparse geographic contour, projected on a rotating sphere. Back points
 // are culled. All samples are calculated once, not allocated on every frame.
 const shell=[]
 for(let j=0;j<5600;j++){
  const y=(2*j+1)/5600-1,a=j*2.3999632,x=Math.sqrt(1-y*y)*Math.cos(a),z=Math.sqrt(1-y*y)*Math.sin(a)
  const ridge=Math.sin(x*9+z*3+Math.sin(y*11))+Math.cos(y*7-x*3)+Math.sin(z*16+y*9)*.48+Math.sin(x*30-z*12)*.32
  if(ridge>-.05||j%11===0)shell.push([x*97,y*97,z*97,ridge])
 }
 function map(t){
  c.save();c.translate(271,140);c.rotate(-.293)
  const u=Math.cos(t*.223),v=Math.sin(t*.223),b=110-220*((.13*t+.4)%1)
  c.save();c.beginPath();c.arc(0,0,98,0,tau);c.clip()
  const band=c.createLinearGradient(b-34,0,b+34,0)
  band.addColorStop(0,'#a0def100');band.addColorStop(.49,'#c5f3ff2c');band.addColorStop(.51,'#c5f3ff07');band.addColorStop(1,'#a0def100')
  c.fillStyle=band;c.fillRect(b-34,-100,68,200)
  c.fillStyle='#b1e7f5'
  for(const p of shell){
   const z=p[2]*u-p[0]*v
   if(z<0)continue
   const x=p[0]*u+p[2]*v,y=p[1],l=Math.max(0,1-Math.abs(x-b)/12)
   c.globalAlpha=Math.min(.93,(.21+z*.004+l*.4)*(p[3]<0?.4:1))
   const size=p[3]>1.6?1.62:1.11
   c.fillRect(x,y,size,size)
  }
  c.globalAlpha=1
  line(b,-100,b,100,'#defbff88',1)
  c.restore()
  sweep(0,0,106,t*.34,'#f8b258')
  sweep(0,0,115,3.5-t*.19,'#cedce8')
  c.restore()
  const h=(t*.136+.41)%1,g=1-h
  const x=271-187*g*g*g-378*g*g*h+84*g*h*h+150*h*h*h
  const y=140+69*g*g*g+252*g*g*h+51*g*h*h-69*h*h*h
  point(x,y,2.1,'#ffbf67')
  c.save();c.translate(352,113);c.strokeStyle='#ffce80';c.lineWidth=1.25
  c.globalAlpha=1-(t*.6%1)
  c.beginPath();c.arc(0,0,11+18*(t*.6%1),0,tau);c.stroke();c.restore()
  // Index strips sit outside the viewing cone.
  for(let j=0;j<21;j++){
   const h=j%5===0?8:2
   line(28,76+6*j,28+h,76+6*j,'#9cc2cf82',.8)
   line(506-h,76+6*j,506,76+6*j,'#9cc2cf82',.8)
  }
  for(let j=0;j<11;j++){
   const x=412+j*5
   line(x,204,x,200-14*(1+Math.sin(j*.91+t*1.3))*.5,j%4?'#8ac7dd81':'#efb167bf',2.2)
  }
  c.fillStyle='#b5ccdb';c.font='11px Consolas,monospace';c.fillText('ORBIT / 01',410,220)
 }

 function orbit(t,glass){
  c.save();c.translate(glass?278:270,148);c.rotate(glass?-.3665:-.3316)
  const radius=glass?110:103
  for(let i=0;i<2;i++){
   const p=i?2.54-t*.21:-.58+t*.38
   if(i&&!glass)c.rotate(.7505)
   const rx=i?(glass?199:183):glass?217:220
   const ry=i?(glass?51:63):glass?60:56
   const x=rx*Math.cos(p),y=ry*Math.sin(p)
   if(y<0&&x*x+y*y<radius*radius)continue
   for(let j=1;j<22;j++){
    const q=p-j*(i?-.016:.016),a=rx*Math.cos(q),b=ry*Math.sin(q)
    if(b<0&&a*a+b*b<radius*radius)break
    c.globalAlpha=.54-j*.024;dot(a,b,i?.95:1.1,glass?'#fbffff':'#98e9f1')
   }
   c.globalAlpha=1;point(x,y,glass?3.6:2.3,i?'#ffc783':glass?'#fbffff':'#94fffb')
  }
  c.restore()
  if(glass){
   const x=278+67*Math.cos(.4*t+3.63),y=148+62*Math.sin(.4*t+3.63)
   const g=c.createRadialGradient(x,y,.2,x,y,40)
   g.addColorStop(0,'#ffffffc8');g.addColorStop(.4,'#e2f4fa48');g.addColorStop(1,'#e6ffff00')
   dot(x,y,40,g)
   sweep(278,148,107,.41*t+Math.PI,'#ffffffb0')
   c.save();c.translate(278,148);c.rotate(-.36)
   for(let j=0;j<8;j++){
    c.strokeStyle='#ffffff1f';c.lineWidth=2;c.beginPath()
    const height=Math.cos(.52*t+j*.3)*22-21+j*6
    c.ellipse(0,height,109-Math.abs(height)*.25,25+j,0,.22,2.93);c.stroke()
   }
   c.restore()
  }else sweep(270,148,127,-t*.19,'#81dbd7ac')
 }
 let stamp=-100,clock=0,raf=0,on=false,kind='orbit',phase=0,visible=false
 const run=now=>{
  raf=0
  if(!visible||document.hidden||contrast.matches)return
  if(now-stamp>=40||!on){
   if(on)clock+=Math.min(80,now-stamp)
   stamp=now
   const t=clock*.001
   c.clearRect(0,0,540,280)
   if(kind==='briefing')map(t)
   else orbit(t,kind==='glass')
  }
  if(on)raf=requestAnimationFrame(run)
 }
 const schedule=()=>{
  cancelAnimationFrame(raf)
  stamp=-100;on=!motion.matches;raf=requestAnimationFrame(run)
 }
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(hero)
 document.addEventListener('visibilitychange',schedule)
 for(const target of [motion,contrast])target.addEventListener('change',schedule)
 return k=>{if(phase&&kind===k)return;phase++;kind=k;clock=0;schedule()}
}
function startup(){
 const stage=Object.assign(document.createElement('div'),{className:'sl-start',hidden:true})
 stage.setAttribute('aria-hidden','true')
 const paths=[
  'M-50 130Q102 130 135 54A35 35 0 0 1 205 54',
  'M390 -22Q238 -22 205 54A35 35 0 0 1 135 54',
  'M170 19C141 35 141 74 170 89',
  'M170 89C199 74 199 35 170 19',
  'M106 54H233','M144 32Q170 45 196 32','M196 76Q170 63 144 76',
  'M131 79C141 95 226 42 212 28S119 61 131 79Z',
  'M180 16L181 39 198 48 178 52 170 74 169 53 150 44 172 38Z'
 ]
 // The two lead strokes arrive on the globe from opposite sides.
 const startSvg='<svg class="sl-trace" viewBox="0 -36 340 180" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
  '<defs><linearGradient id="sl-wet" x1="0%" y1="0%" x2="80%" y2="80%"><stop stop-color="var(--trace-alt)"/><stop offset=".58" stop-color="var(--trace)"/><stop offset="1" stop-color="var(--trace-lit)"/></linearGradient></defs>'+
  '<g class="sl-graticule" stroke="currentColor" stroke-width=".45"><path d="M5 54H126M214 54H335M170 0V11M170 97V108"/>'+
  Array.from({length:48},(_,i)=>'<path d="M170 10v'+(i%4?1.6:4.6)+'" transform="rotate('+i*7.5+' 170 54)"/>').join('')+'</g>'+
  '<g class="sl-wires" stroke="url(#sl-wet)">'+paths.map((d,i)=>'<path d="'+d+'" pathLength="1" stroke-width="'+(i<2?1.5:i>6?1.9:.94)+'" />').join('')+'</g>'+
  '<circle class="sl-trace-dot" cx="138" cy="79" r="3.35" fill="var(--trace-pin)"/></svg>'
 stage.innerHTML='<div class="sl-start-sky"></div>'+startSvg+'<div class="sl-signal"><b>星 纬</b><small>STAR LATITUDE</small></div>'
 document.body.append(stage)
 const sky=stage.firstChild,disc=stage.children[1],type=stage.children[2],wires=disc.querySelector('.sl-wires')
 const grid=disc.querySelector('.sl-graticule'),star=disc.querySelector('.sl-trace-dot')
 let take=0,records=[]
 const reset=()=>{
  take++;for(const a of records)a.cancel()
  records=[];stage.hidden=true
 }
 const skip=()=>{if(!stage.hidden){reset();document.dispatchEvent(new Event('sl-skip-start'))}}
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,skip,{passive:true,capture:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)skip()})
 motion.addEventListener('change',skip)
 return mode=>{
  reset()
  if(motion.matches||contrast.matches||document.hidden||document.querySelector('dialog[open]'))return 0
  const turn=take
  const glass=mode==='glass',tac=mode==='briefing'
  const length=glass?2070:tac?1830:1900,mid=length-590
  stage.hidden=false
  const play=(el,frames,ms,delay=0,curve=easing)=>{
   const a=el.animate(frames,{duration:ms,delay,fill:'both',easing:curve})
   records.push(a);return a
  }
  const seed=glass?'.066':tac?'.105':'.073'
  const sweep=tac?'6px':glass?'46%':'28px'
  const midY=glass?42:43
  const windowAt=(x,y,round)=>'inset('+Math.max(0,midY-y)+'% '+(50-x)+'% '+Math.max(0,100-midY-y)+'% '+(50-x)+'% round '+round+')'
  // Reveal the surface from the drawn meridians, then let the UI take its place.
  const r=100*Number(seed)
  play(sky,[{clipPath:windowAt(r*.22,r*.32,sweep),opacity:0},
   {clipPath:windowAt(r,r*1.52,sweep),opacity:1,offset:.2},
   {clipPath:windowAt(11,19,glass?'39%':sweep),opacity:1,offset:.46},
   {clipPath:windowAt(49,54,glass?'14%':sweep),opacity:1,offset:.87},
   {clipPath:windowAt(50,60,'0px'),opacity:1}],mid-90,0,'cubic-bezier(.4,.08,.18,1)')
  const run=glass?830:tac?551:729
  Array.from(wires.children).forEach((path,i)=>{
   const pair=i<2,odd=i%2
   const start=pair?(odd?44:0):i===7?168:i===8?535:256+(i-2)*43
   // Store a short continuous stroke on the globe after the entrance.
   if(pair){
    const arc=35*Math.PI/path.getTotalLength()
    play(path,[{strokeDasharray:'0 1',strokeDashoffset:'0',opacity:0},
     {strokeDasharray:'.5 1',strokeDashoffset:'-.11',opacity:.9,offset:.45},
     {strokeDasharray:(arc+.001)+' 1',strokeDashoffset:String(-(1-arc)),opacity:1}],run, start,'cubic-bezier(.41,.05,.18,1)')
   }else{
    play(path,[{strokeDasharray:'1 1',strokeDashoffset:'1',opacity:0},
     {strokeDasharray:'1 1',strokeDashoffset:'0',opacity:i===2||i===3 ? .5 : 1}],i===7?run+160:i===8?420:450,start,'cubic-bezier(.19,.38,.12,1)')
   }
   if(i===8)play(path,[{fill:'transparent'},{fill:getComputedStyle(stage).getPropertyValue('--trace-lit').trim()}],304,750)
  })
  play(disc,[{transform:glass?'scale(.36,.33)':'scale(.48)'},{transform:glass?'scale(.99,1.04)':'scale(1.0)',offset:.37},{transform:'none',offset:.63},{transform:'scale(1.11)'}],mid+335,0,'ease-in-out')
  play(disc,[{opacity:1,scale:1},{opacity:0,scale:glass?1.64:1.23}],410,mid-92,'cubic-bezier(.35,0,.65,1)')
  play(star,[{opacity:0,transform:'translate(70px,-49px)'},{opacity:1,transform:'translate(43px,-15px)',offset:.45},{opacity:1,transform:'none'}],535,486,'cubic-bezier(.3,.65,.34,1)')
  play(grid,[{opacity:0},{opacity:tac ? .73 : glass ? .13 : .24,offset:.58},{opacity:tac ? .52 : .09}],run,105)
  if(tac)play(grid,[{transform:'rotate(-15deg)'},{transform:'rotate(0deg)'}],798,10)
  play(type,[{opacity:0,transform:'translateY(6px)',letterSpacing:'.23em'},
    {opacity:1,transform:'none',letterSpacing:'.08em',offset:.38},
    {opacity:1,transform:'none',letterSpacing:'.08em',offset:.74},
    {opacity:0,transform:'translateY(-3px)',letterSpacing:'.14em'}],mid-210,430,'linear')
  const base=css('console')
  if(base)play(base,[{opacity:0,transform:'scale(.966)'},{opacity:0,offset:.65},{opacity:1,transform:'none'}],length,0,'linear')
  const done=play(sky,[{opacity:1},{opacity:0}],590,mid,'cubic-bezier(.6,.06,.25,1)')
  done.finished.then(()=>{if(take===turn)reset()},()=>{})
  return mid+85
 }
}

export function signature(plate){
 const update=optics(plate),show=instruments(css('hero')),begin=startup()
 const adaptive=()=>{if(document.documentElement.dataset.skin==='glass')update()}
 reduce.addEventListener('change',adaptive)
 const refreshClock=()=>{
  const d=document.documentElement.dataset
  if(d.skin!=='glass'||d.glassChoice!=='auto'||document.hidden)return
  const h=new Date().getHours(),tone=(h<7||h>=19)?'graphite':'mist'
  if(d.tone!==tone){d.tone=tone;adaptive()}
 }
 setInterval(refreshClock,60000)
 document.addEventListener('visibilitychange',refreshClock)
 return {set(mode,tone,zh){
  const root=document.documentElement
  root.dataset.glassChoice=tone
  const hour=new Date().getHours()
  root.dataset.tone=(tone==='graphite'||tone==='planet'||tone==='auto'&&(hour<7||hour>=19))?'graphite':'mist'
  const choice=css('sl-colors')
  choice.hidden=mode!=='glass'
  choice.setAttribute('aria-label',zh?'玻璃配色':'Glass tint')
  for(const b of choice.children)b.setAttribute('aria-pressed',String(b.dataset.tone===tone))
  show(mode);adaptive()
 },begin}
}
