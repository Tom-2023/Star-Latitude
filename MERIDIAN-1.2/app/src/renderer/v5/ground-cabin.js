'use strict'
// Shared surface instrument. The emblem, name and projection stay mounted
// while the same scene hands off to the piloting or dispatch view.
const GroundCabin=(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t
 const at=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*t*(10-15*t+6*t*t)}
 const txt=(e,t)=>{if(e.textContent!==String(t))e.textContent=t}
 const loc=(e,x,y)=>{e.style.left=x+'px';e.style.top=y+'px'}
 const size=(e,w,h)=>{e.style.width=w+'px';e.style.height=h+'px'}
 const tr=(el,x,y,s=1,o=1,angle=0)=>{el.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+s+') rotate('+angle+'deg)';el.style.opacity=String(o)}
 const z=(a,b)=>window.StarDisplay?.en?b:a
 const dragonfly=id=>['dragonflyblack','dragonflyyellowjacket','dragonflystarkitten'].includes(id)
 const brands={rsi:'Roberts Space Industries',tmbl:'Tumbril Land Systems',drak:'Drake Interplanetary',grin:'Greycat Industrial',anvl:'Anvil Aerospace',argo:'Argo Astronautics',cnou:'Consolidated Outland',orig:'Origin Jumpworks',misc:'MISC',mrai:'Mirai',xnaa:'Aopoa'}
 let active=false
 function mat(c,tint,style){
  const g=c.getContext('2d'),tau=Math.PI*2
  const line=(pts,rgba,w=1)=>{g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.strokeStyle=tint+rgba;g.lineWidth=w;g.stroke()}
  const arc=(r,h,rgba,w=1,a=0,b=tau)=>{g.beginPath();g.ellipse(512,396,r,h,0,a,b);g.strokeStyle=tint+rgba;g.lineWidth=w;g.stroke()}
  const glow=(x,y,w,h,k)=>{g.save();g.translate(x,y);g.scale(w,h);const a=g.createRadialGradient(0,0,.03,0,0,1);a.addColorStop(0,tint+k);a.addColorStop(1,tint+'00');g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()}
  g.clearRect(0,0,c.width,c.height);g.save();g.scale(c.width/1024,c.height/554)
  glow(512,320,500,223,'24');glow(512,396,513,153,'37')
  const orbital=['orbit','arc','band'].includes(style)
  for(let k=0;k<(orbital?9:6);k++)arc(481-k*51,123-k*13,k?'2c':'6d',k?1:2)
  for(let k=0;k<(orbital?16:58);k++){
   const a=k*tau/(orbital?16:58),C=Math.cos(a),S=Math.sin(a)
   line([[512+C*80,396+S*21],[512+C*479,396+S*122]],'1e')
  }
  for(let k=0;k<140;k++){
   const a=k*tau/140,d=k%5?6:15,C=Math.cos(a),S=Math.sin(a)
   line([[512+C*486,396+S*125],[512+C*(486+d),396+S*(125+d/3)]],k%5?'69':'c5',1.42)
  }
  for(const a of [.32,1.67,3.46,4.87])arc(471,118,'93',1.8,a,a+.54)
  for(let k=0;k<264;k++){
   const x=Math.sin(k*633.2)*436,y=Math.sin(k*522.86)*199
   g.fillStyle=tint+(k%6?'5b':'ba');g.fillRect(512+x,277+y,k%5?1.34:2,1.35)
  }
  for(const x of [22,1002])for(const y of [75,482]){
   if(['range','rig','dash','works'].includes(style))line([[x+(x<500?25:-25),y],[x,y],[x,y+(y<200?27:-27)]],'93',2)
   else if(!orbital){line([[x,y-8],[x,y+8]],'8a');line([[x-8,y],[x+8,y]],'8a')}
  }
  g.restore()
 }
 // Manufacturer marks use a low-resolution optical layer during boarding.
 // Each path follows the moving logo. There is no texture capture or full
 // cockpit reprojection, and the overlay is released when the ride starts.
 function marque(stage){
  const g=stage.getContext('2d')
  let clean=true
  const tau=Math.PI*2
  function clear(){
   if(clean)return
   g.setTransform(1,0,0,1,0,0)
   g.clearRect(0,0,stage.width,stage.height);stage.hidden=true;clean=true
  }
  function draw(layout,maker,t,x,y,k,primary,secondary){
   if(!g||t>=.947){clear();return}
   const {W,H}=layout
   const S=Math.min(1280/Math.max(W,H),.876)
   const w=Math.round(W*S),h=Math.round(H*S)
   if(stage.width!==w||stage.height!==h){stage.width=w;stage.height=h}
   stage.hidden=false;clean=false
   g.setTransform(w/W,0,0,h/H,0,0)
   g.clearRect(0,0,W,H)
   function line(points,color,alpha,size=1){
    if(alpha<=.001)return
    g.beginPath()
    for(const [a,b] of points)g.lineTo(a,b)
    g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=size;g.stroke()
   }
   function arc(R,Y0,begin,end,alpha,size,color=primary){
    if(alpha<=.001)return
    g.beginPath();g.ellipse(x,y,R,Y0,-.18,begin,end)
    g.strokeStyle=color;g.globalAlpha=alpha;g.lineWidth=size;g.stroke()
   }
   function bloom(x0,y0,r,b,color,alpha){
    if(alpha<=.001)return
    g.save();g.translate(x0,y0);g.scale(r,b)
    const p=g.createRadialGradient(0,0,0,0,0,1)
    p.addColorStop(0,color);p.addColorStop(.34,color+'60');p.addColorStop(1,color+'00')
    g.fillStyle=p;g.globalAlpha=alpha;g.fillRect(-1,-1,2,2);g.restore()
   }
   const travel=at(t,.01,.346),life=at(t,0,.044)*(1-at(t,.141,.392)),R=k*98
   const peak=Math.sin(Math.PI*travel)
   const industrial=['argo','grin','drak','tmbl'].includes(maker)
   if(life>.001){
    bloom(x,y,1.94*R,R,primary,.124*life)
    if(maker==='drak'){
     // A pair of bowed CRT fields rolling across the face. No blackout.
     for(let i=-1;i<=1;i+=2){
      const y0=y+i*(.397+.11*travel)*R
      line([[x-R*1.18,y0],[x-.683*R,y0],[x-.642*R,y0+i*.048*R],[x+1.34*R,y0+i*.048*R]],primary,life*.64,1.6)
      for(let j=0;j<8;j++){
       const a=x+i*R*(.91+.04*j)
       line([[a,y0],[a+7,y0-11]],secondary,.79*life,3)
      }
     }
    }else if(maker==='anvl'){
     for(const d of [-1,1]){
      const X=x+d*R*(1.78-.852*at(t,.013,.095)+1.44*travel)
      const a=R*(.242+.284*travel)
      line([[X+d*R*.38,y-a],[X,y-a],[X-d*R*.16,y-a*.59],[X-d*R*.16,y+a*.59],[X,y+a],[X+d*R*.38,y+a]],primary,.82*life,2)
      line([[X+d*R*.69,y],[X+d*R*.10,y]],secondary,.9*life,2.6)
      for(let j=-4;j<=4;j++)line([[X+d*R*.17,y+j*11],[X+d*R*(j?.23:.3),y+j*11]],primary,.62*life,1.3)
      bloom(X-d*R*.16,y,18,R*.44,primary,.52*life)
     }
    }else if(maker==='grin'||maker==='argo'||maker==='tmbl'){
     const machine=maker==='tmbl'?0:maker==='argo'?1:2
     const length=R*(.71+travel*.6)
     for(const d of [-1,1]){
      const v=d*R*(.43+.17*peak)
      const transfer=a=>machine===0?[x+a,y+v]:machine===1?[x+d*R*.98,y+a*.76]:[x+a*.9,y+v]
      line([transfer(-length*1.39),transfer(length*1.39)],primary,.44*life,1.56)
      if(machine===2)arc(.96*R,.96*R,d>0?0:Math.PI,(d>0?0:Math.PI)+1.052*travel+.55,.64*life,1.65)
      const Y=y+v
      for(let j=0;j<23;j++){
       const q=d*(j/22-.5)*length*2.75
       const [u,c]=transfer(q)
       const a=.22+.68*Math.exp(-((j-22*at(t,.009,.192))**2)/38)
       line([[u,c],[u+(machine===1?14*d:8),c+(machine===1?-4:-13)]],secondary,a*life,3.25)
      }
      bloom(x,Y,1.12*R,19,primary,.28*life)
     }
    }else if(maker==='misc'||maker==='cnou'){
     for(let d=-1;d<=1;d+=2){
      const X=x+d*(1.13+.5*travel)*R
      line([[X+d*.68*R,y],[X,y],[X-.08*d*R,y-14]],secondary,.73*life,2.15)
      if(maker==='misc')arc(R*.963,R*.603,Math.PI*(d>0?.174:1.174),Math.PI*(d>0?.856:1.856),life*.76,1.4)
      else line([[X,y],[X-.21*d*R,y+29],[X-.295*d*R,y+29]],primary,.6*life,2)
     }
    }else{
     const count=maker==='xnaa'?3:maker==='mrai'?4:2
     for(let j=0;j<count;j++){
      const a=tau*(j/count+.19*travel),w0=maker==='rsi'?.59:maker==='orig'?.35:.8
      const rx=(maker==='orig'?1.58:1.17)*R
      const ry=R*w0
      arc(rx,ry,a,a+tau*(.88*at(t,.002,.128)+.05)/count,.47*life,1.55)
      if(maker!=='rsi')arc(rx+11,ry+11,a+.62,a+1.26,life*.86,2.02,secondary)
     }
     for(const d of [-1,1]){
      const width=R*(.91+travel*.66)
      line([[x+d*width,y],[x+d*R*2.49,y]],primary,life*.27,1.34)
      bloom(x+d*width,y,105,5,secondary,.91*life)
     }
    }
   }
   if(industrial){
    // Manufacturers use different rake, timing and direction; effects stay
    // above the instruments in the same manner as the original flight boot.
    const drake=maker==='drak',rise=maker==='argo',cross=maker==='grin'
    const envelope=at(t,.001,.048)*(1-at(t,.677,.944))
    const speed=drake?1.84:rise?1.39:cross?1.18:1.52
    const f=t*speed+(drake?.36:rise?.15:.11)
    const vertical=cross||rise,span=vertical?H:W,depth=vertical?W:H
    const map=(a,d)=>vertical?[rise?depth-d:d,a]:[a,d]
    for(let band=-1;band<=0;band++){
     const progress=f%1+band
     const spot=progress*1.43-.11
     if(spot<-.12||spot>1.13)continue
     const wave=spot*depth
     const warp=drake?.035:rise?.014:.02
     for(let j=-15;j<=16;j++){
      const d=j/16,q=wave+d*depth*.111
      const stroke=[]
      for(let i=0;i<=22;i++){
       const u=i/22
       const a=(u-.5)**2*4
       stroke.push(map(u*span,q+depth*warp*a*(.53+spot)+Math.sin(u*8+t*12)*1.5))
      }
      const val=j===0?.37:.116*(1-Math.abs(d))**1.4
      line(stroke,j===0?secondary:primary,val*envelope,j===0?1.76:Math.max(1,depth/410))
     }
     const m=map(span*.66,wave)
     bloom(...m,vertical?72:W*.43,vertical?H*.43:51,primary,.122*envelope)
    }
   }
   g.globalAlpha=1
  }
  return {clear,draw}
 }

// Ground caption labels. Keep the location's original spelling if a translation
// is unknown. A site's name must never be borrowed from its parent planet.
function bilingual(map,place,location,shortPlace){
 const clean=x=>typeof x==='string'&&!/^(?:[-–—?]+|unknown(?: location)?|waiting(?: for location)?|未知(?:地点|区域|位置)?|等待位置数据|n\/a|null|undefined)$/i.test(x.trim())?x.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,180):''
 const han=x=>/[\u3400-\u9fff]/.test(x)
 const guide=typeof SiteGuide5!=='undefined'?SiteGuide5:null
 const norm=x=>String(x||'').trim().toLowerCase().replace(/[\s·._:'’\-]/g,'')
 const raw=clean(place),sys=clean(map?.system).toLowerCase()
 const hint=raw&&raw===map?.place?clean(map.placeZh)||clean(map.zh):
  raw&&raw===map?.city?clean(map.cityZh)||clean(map.zh):
  raw&&raw===map?.site?clean(map.siteZh)||clean(map.zh):
  raw&&raw===map?.body?clean(map.bodyZh):''
 const local=clean(location)||(raw&&typeof Utility!=='undefined'&&typeof Utility.placeName==='function'?clean(Utility.placeName(sys,raw,hint)):'')
 const key=JSON.stringify([sys,raw,hint,local,clean(shortPlace),guide?.stamp,guide?.rows?.length])
 if(bilingual.last?.key===key)return bilingual.last.pair
 const words=[...new Set([raw,local,hint,clean(shortPlace)].flatMap(s=>s.split(/\s+\/\s+/)).map(clean).filter(Boolean))]
 const en=words.find(x=>!han(x)&&/[a-z]/i.test(x))||''
 const zh=words.find(han)||''
 let exact=null
 // Most lookups are constant time, including the accepted aliases and planets.
 for(const token of words){
  const s=guide?.find?.(sys,token)
  if(s?.name){exact=s;break}
  const body=guide?.bodyName?.(token),b=body&&guide.bodies?.[body]
  if(b&&(!sys||sys===b[0])){exact={name:body,zh:b[2]};break}
 }
 if(!exact&&words.length){
  // Also handle unmarked outposts and English-only UI. Never guess between
  // conflicting bilingual pairs. Re-index only when the local data changes.
  let db=bilingual.db
  if(!db||db.guide!==guide||db.stamp!==guide?.stamp||db.count!==guide?.rows?.length){
   const byName=new Map()
   const add=(system,name,cn,...aliases)=>{
    if(!name||!han(cn))return
    for(const stem of [name,cn,...aliases])for(const group of [system,'']){
     const k=group+'|'+norm(stem),prior=byName.get(k)
     if(!byName.has(k))byName.set(k,{name,zh:cn})
     else if(prior&&(norm(prior.name)!==norm(name)||norm(prior.zh)!==norm(cn)))byName.set(k,null)
    }
   }
   for(const row of guide?.rows||[])add(row.system,row.name,row.zh)
   const alias=(system,name,cn)=>{
    const k=system+'|'+norm(name)
    if(!byName.has(k))add(system,name,cn)
    else if(byName.get(k)&&cn&&!byName.has(system+'|'+norm(cn)))byName.set(system+'|'+norm(cn),byName.get(k))
   }
   if(typeof SLHaulPlaces!=='undefined')for(const [system,name,cn] of SLHaulPlaces)alias(system,name,cn)
   if(typeof AtlasData!=='undefined')for(const {system,name,zh} of AtlasData.points||[])alias(system,name,zh)
   for(const [system,name,cn,...aliases] of [
    ['stanton','Orison','奥里森','奥利森','奥迪森'],['stanton','Area18','十八区','18区'],
    ['stanton','New Babbage','新巴贝奇'],['stanton','Lorville','罗威尔','洛维尔','洛威尔','罗维尔','劳威尔'],
    ['stanton','Grim HEX','六角湾','格里姆黑克斯'],['stanton','Seraphim Station','炽天使空间站','赤天使空间站'],
    ['nyx','Levski','列夫斯基','利夫斯基'],['stanton','Crusader','十字军'],
    ['stanton','Hurston','赫斯顿'],['stanton','ArcCorp','弧光星'],['stanton','microTech','微科星'],
    ['stanton','Stanton','斯坦顿'],['pyro','Pyro','派罗'],['nyx','Nyx','尼克斯']
   ])add(system,name,cn,...aliases)
   db=bilingual.db={byName,guide,stamp:guide?.stamp,count:guide?.rows?.length}
  }
  for(const token of words){exact=db.byName.get(sys+'|'+norm(token));if(exact)break}
 }
 const pair={zh:han(exact?.zh)?exact.zh:zh,en:clean(exact?.name)||en}
 if(!pair.zh&&!pair.en&&words.length)pair.en=words[0]
 bilingual.last={key,pair}
 return pair
}
 function mount(host,{desktop,atlas}){
  let fromFoot=false
  let optic,tint,trimColor,dispatch,quiet=false,root,els,safe,draw,monitor,snapshot,car,key='',seat='',start=0,duration=0,raf=0,t=1,layout,geometry='',lastQuery='',lastShape=''
  const nodes={},actions=new Map(),local=new Map(),instrument=host.querySelector('.instrument')
  const el=(tag,cls,parent,text)=>{
   const n=document.createElement(tag);if(cls)n.className='sg-'+cls
   if(text!=null)n.textContent=text
   if(parent)parent.append(n)
   return n
  }
  const div=(cls,p,text)=>el('div',cls,p,text)
  function init(){
   root=el('section','ground',host);root.classList.add('brand-surface');root.hidden=true
   safe=div('safe',root);els=div('face',safe)
   els.innerHTML=`<div class="sg-grid"></div><div class="sg-logo"></div>
    <div class="sg-top"></div><div class="sg-make"><b></b><small></small></div>
    <div class="sg-badge"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M4 13Q16 9 28 13M4 15C13 15 14 23 14 29M28 15C19 15 18 23 18 29"/><circle cx="16" cy="16" r="2.2"/></svg><b></b></div>
    <div class="sg-pod"><canvas width="1320" height="714" class="sg-mat"></canvas><canvas class="sg-contact" width="1024" height="554"></canvas><div class="sg-shadow"></div><div class="sg-rack"><div class="sg-spin"></div></div><canvas width="1320" height="736" class="sg-shape"></canvas></div>
    <div class="sg-name"><div class="sg-type"></div><div class="sg-cn"></div><div class="sg-en"></div><div class="sg-info"></div></div>
    <div class="sg-hello"><div><b></b><span></span></div><small>TELEMETRY LINK</small></div>
    <div class="sg-txt"><b></b><span></span></div>
    <div class="sg-live"><div class="sg-drive"></div><div class="sg-act"></div></div><canvas class="sg-signature" aria-hidden="true" hidden></canvas>`
   for(const item of els.querySelectorAll('[class^=sg-]'))nodes[item.className.slice(3)]=item
   optic=marque(nodes.signature)
   const menu=nodes.menu=el('button','menu',els)
   menu.setAttribute('data-menu','');menu.type='button'
   menu.setAttribute('aria-label',z('显示选项','Display options'))
   menu.innerHTML='<svg viewBox="0 0 48 24"><circle r="4" cx="9" cy="12"/><circle r="4" cx="24" cy="12"/><circle r="4" cx="39" cy="12"/></svg>'
   menu.hidden=!!instrument.querySelector('[data-menu]')?.hidden
   const guide=nodes.guide=div('guide',els,z('查看选项  ↗︎','Options  ↗︎'))
   guide.hidden=menu.hidden||window.__groundOptionsSeen===true
   menu.addEventListener('click',()=>{guide.hidden=true})
   guide.onanimationend=()=>{guide.hidden=true;window.__groundOptionsSeen=true}
   root.addEventListener('click',e=>{if(active){e.preventDefault();e.stopPropagation();skip()}},true)
   document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.stopPropagation();skip()}})
   monitor=new ResizeObserver(resize);monitor.observe(safe)
  }
  // One continuous travel clock for the camera, articulated mesh and road.
  // It starts and stops at zero velocity and zero acceleration. No game input.
  let groundX=0,groundZ=0,motion=null
  const scalePx=x=>x*layout.carArea+"px"
  let driving=0,trip=null,vehicleClock=0,poseZero=0,travelled=0,hasGimbal=false,wasCalm=false
  let delayTimer=0,animStarted=false,lastPose=null
  // Short ramps, nearly constant cadence through the middle of a walk.
  function pace(p){
   const a=.22,x=clamp(p)
   const ramp=z=>a*z*z*z*(1-z*.5)
   return (x<a?ramp(x/a):x>1-a?1-a-ramp((1-x)/a):x-a*.5)/(1-a)
  }
  const wakeFrame=()=>{if(!driving)driving=requestAnimationFrame(runVehicle)}
  function stopVehicle(){
   cancelAnimationFrame(driving);clearTimeout(delayTimer);delayTimer=driving=vehicleClock=0
   animStarted=false;trip=null;travelled=0;lastPose=null;groundX=groundZ=0
   nodes.pod.style.translate='';nodes.pod.style.scale=''
   nodes.contact.style.opacity=''
  }
  function road(on=true){
   if(!layout||!draw||t<.99||root.hidden||quiet||document.hidden)return
   if(!on&&animStarted)return
   const now=performance.now()
   if(!animStarted){animStarted=true;poseZero=now}
   if(on){
    // A second status change retargets the same shot; the driver's view
    // never reverses or brakes abruptly while the vehicle is moving.
    if(!trip){
     const walking=car.body==='mech'
     trip={start:now,span:walking?travelled?3660:4180:car.body==='tank'?3780:3560}
    }
   }
   if(trip||hasGimbal||car.body==='lift'){
    clearTimeout(delayTimer);delayTimer=0;wakeFrame()
   }
  }
  function runVehicle(now){
   driving=0
   if(!layout||root.hidden||!draw||!animStarted||!car)return
   const calm=document.hidden||quiet||matchMedia('(prefers-reduced-motion: reduce)').matches
   if(!calm&&now-vehicleClock<(trip?13:31)){
    wakeFrame();return
   }
   const time=(now-poseZero)*.001
   vehicleClock=now
   const walk=car.body==='mech',floating=car.body==='lift'
   let turn=0,lift=0
   if(!calm&&hasGimbal){
    const w=time%16.7
    const catchUp=at(w,3.09,3.88)*(1-at(w,4.74,7.64))
    const scan=.156*Math.sin(w*Math.PI*2/16.7)-.056*(1-Math.cos(w*Math.PI*4/16.7))
    turn=mix(scan,-.293,catchUp)*at(time,0,1.49)
    if(walk)turn*=.66
   }
   if(!calm&&floating)lift=.037*Math.sin(time*1.21)*at(time,0,1.24)
   const leg=trip?(now-trip.start)/trip.span:0
   const pose=motion.route(trip&&calm?1:walk?pace(leg):at(leg,0,1),travelled)
   pose.turn=turn
   pose.lift+=lift
   pose.distance+=travelled
   if(trip){
    nodes.pod.style.translate=scalePx(pose.dx)+' '+scalePx(pose.dy)
    nodes.pod.style.scale=String(pose.zoom)
    motion.shade(pose)
    dispatch?.track(groundX+pose.roadX,groundZ+pose.roadZ,pose.flow,layout.carArea)
    if(calm||now>=trip.start+trip.span){
     trip=null;travelled=pose.distance;groundX+=pose.roadX;groundZ+=pose.roadZ
     if(!walk)nodes.pod.style.translate=''
     nodes.pod.style.scale=''
    }
   }
   draw(pose.yaw,pose);lastPose=pose
   if(calm){wasCalm=true;return}
   if(trip||hasGimbal||floating){
    if(!trip){
     // Idle glass: redraw the articulated parts only; no whole-page ticker.
     delayTimer=setTimeout(wakeFrame,36)
    }else wakeFrame()
   }
  }
  function identify(m){
   stopVehicle()
   const {scheme:[primary,hue,base,trim,style],maker}=car
   // Read the same brand tokens used by the ship on this display once per identity.
   root.dataset.maker=maker
   const skin=getComputedStyle(root),tone=(key,d)=>{
    const value=skin.getPropertyValue('--'+key).trim()
    return /^#[0-9a-f]{6}$/i.test(value)?value:d
   }
   const c=tone('accent',primary),field=tone('hue',hue),bg=tone('base',base),warm=tone('label',trim)
   root.style.setProperty('--g-text',tone('ink','#effbff'));root.style.setProperty('--g-soft',tone('label','#b6cedb'))
   tint=c;trimColor=warm
   const en=!!window.StarDisplay?.en
   const mech=car.body==='mech',logo=Cockpit.logo(maker),brand=Cockpit.brands[maker]||[]
   root.dataset.style=style;root.dataset.vehicle=car.id
   for(const [k,v] of Object.entries({key:c,field,base:bg,warm}))root.style.setProperty('--g-'+k,v)
   nodes.logo.classList.toggle('sg-art',!!logo)
   nodes.logo.style.setProperty('--g-logo',logo?'url("'+logo+'")':'none')
   txt(nodes.logo,logo?'':brand[2]||'SL')
   txt(nodes.make.firstElementChild,en?brand[2]||'VEHICLE':brand[1]||'地面载具')
   txt(nodes.make.lastElementChild,(brands[maker]||m.ship.manufacturer||'Star Latitude').toUpperCase())
   const role=seat==='gunner'?['炮手','Gunner']:seat==='engineer'?['工程师','Engineer']:seat==='rider'?['乘员','Crew']:mech?['操作员','Operator']:['驾驶员','Driver']
   txt(nodes.badge.lastElementChild,(en?'':role[0]+' / ')+role[1].toUpperCase())
   txt(nodes.type,mech?z('动力机甲','POWERED SUIT'):z('地面载具','SURFACE VEHICLE'))
   txt(nodes.cn,en?car.en:car.label)
   const english=car.en.toUpperCase()
   txt(nodes.en,en?car.identity[1].toUpperCase():english)
   txt(nodes.info,en?(brands[maker]||''):car.identity[0])
   txt(nodes.txt.firstElementChild,en?car.en:car.label);txt(nodes.txt.lastElementChild,en?car.identity[1]:english)
   const gr=window.latitudePrefs?.greeting
   const custom=gr?.mode==='custom'?CrewStation.welcome(gr,seat||'pilot',en,m.bootAt):''
   const nick=String(gr?.nickname||'').slice(0,26)
   txt(nodes.hello.firstElementChild.firstElementChild,custom||z((mech?'欢迎就位':'欢迎登车')+'　'+(nick||role[0]),'Welcome aboard, '+(nick||role[1])+'.'))
   txt(nodes.hello.firstElementChild.lastElementChild,en||custom||nick?'':'Welcome aboard, '+role[1]+'.')
   nodes.hello.hidden=gr?.mode==='off'
   if(geometry!==car.id||!draw){
    geometry=car.id;motion=null
    draw?.dispose?.();draw=null;lastShape=''
    mat(nodes.mat,c,style)
    const mesh=GroundPlate.shape(car.body,car.id)
    if(mesh.length){
     hasGimbal=mesh.some(f=>f.joint?.[0]===2||f.joint?.[0]===4&&f.joint[2])
     motion=GroundPlate.vehicleMotion(mesh,car.body,nodes.contact,c)
     motion.shade(motion.approach(1))
     try{draw=GroundPlate.mount(nodes.shape,mesh,c,warm)}catch{draw=null}
    }
    nodes.contact.hidden=!draw;nodes.shape.hidden=!draw;nodes.shadow.hidden=!draw
   }
   root.setAttribute('aria-label',z('地面载具','Ground vehicle')+' · '+car.label)
   buildLive(mech,{key:c,field,base:bg,warm})
  }
  let taskSheet
  function openTask(){
   if(active||!snapshot?.contract||!window.SLContractCard||FlightStatus.threat(snapshot)||
      !(snapshot.contract.title||snapshot.contract.objective))return
   if(!taskSheet)taskSheet=Utility.popup(root,'sg-contract','任务详情','CONTRACT')
   taskSheet.panel.hidden=false
   window.SLContractCard.update(taskSheet,snapshot)
   taskSheet.panel.querySelector('header button').focus({preventScroll:true})
  }
  // Only Dragonfly variants get this second dial. Keep its frame, heading
  // and numbers mounted so a noisy contact sensor can't restart an animation.
  function hoverDial(dial){
   const height=el('span','agl',dial)
   const meter=el('small','meters',dial,'m')
   const force=el('span','force',dial)
   const altitude=el('small','agl-label',dial,z('离地高度\nAGL','HEIGHT\nAGL'))
   force.title=z('当前过载','Current G-load')
   nodes.heading.title=z('航向','Heading')
   const home=z('航向','HEADING')
   let current='ground',pending='',since=0,lastFrame=null,lastAt=-1
   dial.dataset.hover=current
   return function paintDial(m){
    const f=m.flight||{},r=f.radarAltitude
    // Sea-level altitude, the peak accelerometer and local gravity are NOT
    // substitutes for a missing terrain or current G sample. Zero is valid.
    const agl=Number.isFinite(r)&&r>=0&&r<1e9?r:null
    const contact=m.context?.landedKnown===true&&typeof m.flags?.landed==='boolean'?m.flags.landed:null
    const now=performance.now(),stamp=m.frameSeq??m.timestamp??m
    if(stamp!==lastFrame){
     if(lastAt<0||now-lastAt>680)pending=''
     lastAt=now;lastFrame=stamp
     // The known game flag wins. If absent, engage by terrain clearance
     // only outside the 0.3–0.8 m deadband. Confirm on fresh data only.
     const wanted=contact===true?'ground':agl===null?'blind':
       contact===false||agl>=.8?'air':agl<=.3?'ground':current==='air'?'air':'ground'
     if(wanted===current)pending=''
     else if(wanted!==pending){pending=wanted;since=now}
     else if(now-since>=(wanted==='air'?300:wanted==='blind'?220:440)){
      current=wanted;pending='';dial.dataset.hover=current
     }
    }
    const airborne=current==='air',showG=airborne||current==='blind'&&contact===false
    const value=agl==null?'—':agl<100?(Math.round(agl*10)/10).toFixed(1):String(Math.round(agl))
    const scale=value.length>6?'long':value.length>4?'medium':'normal'
    if(height.dataset.size!==scale)height.dataset.size=scale
    txt(height,value)
    const gText=FlightStatus.gLoad(f.gForce)
    txt(force,gText)
    const narrow=gText.length>6?'yes':'no'
    if(force.dataset.compact!==narrow)force.dataset.compact=narrow
    if(dial.dataset.force!==String(showG))dial.dataset.force=String(showG)
    txt(nodes.dialTitle,current==='blind'?z('航向\n离地无数据','HEADING\nNO AGL'):home)
    // Keep CSS, accessibility and the instantaneous numeric sample in sync.
    if(altitude.ariaHidden!==String(!airborne)){
     for(const n of [height,meter,altitude])n.ariaHidden=String(!airborne)
     for(const n of [nodes.dialTitle,nodes.dialUnit])n.ariaHidden=String(airborne)
    }
    if(force.ariaHidden!==String(!showG))force.ariaHidden=String(!showG)
    return airborne
   }
  }
  function buildLive(mech,theme){
   const {drive,act}=nodes
   if(dispatch){nodes.live.prepend(drive);dispatch.close();dispatch=null}
   drive.replaceChildren();act.replaceChildren();actions.clear();local.clear()
   if(desktop){
    for(const k of ['where','order','next']){
     const cell=div('log',drive)
     el('small','',cell,({where:z('当前位置   /   AREA','AREA'),order:z('追踪合约   /   MISSION','TRACKED MISSION'),next:z('下一站   /   NEXT STOP','NEXT STOP')})[k])
     if(k==='order'){
      cell.setAttribute('role','button');cell.setAttribute('aria-haspopup','dialog');cell.tabIndex=0
      cell.firstChild.textContent+='  ↗︎'
      cell.onclick=openTask
      cell.onkeydown=event=>{
       if(['Enter',' '].includes(event.key)){event.preventDefault();openTask()}
      }
     }
     nodes[k]=el('b','',cell);nodes[k+'Sub']=el('span','',cell)
    }

   }else{
    const read=div('read',drive),speed=div('speed',read),dial=div('dial',read)
    const drake=car.maker==='drak'
    if(drake)read.dataset.layout='drake'
    el('small','',speed,drake?z('速度\nVELOCITY','SPEED'):z('速度   /   km/h','SPEED   /   km/h'))
    nodes.speed=el('b','',speed)
    if(drake)el('small','unit',speed,'km/h')
    nodes.dialTitle=el('small','',dial,z('航向   /   HDG','HEADING'))
    nodes.heading=el('b','',dial)
    nodes.dialUnit=drake?el('small','unit',dial,'HDG'):null
    nodes.hover=drake&&dragonfly(car.id)?hoverDial(dial):null
    if(drake)txt(nodes.dialTitle,z('航向','HEADING'))
    nodes.ruler=div('ticks',dial)
    const cells=div('cells',drive)
    for(const k of ['hull','shield']){
     const cell=div('',cells)
     el('small','',cell,k==='hull'?mech?z('机体','FRAME'):z('车体','HULL'):z('护盾','SHIELD'))
     nodes[k]=el('b','',cell);nodes[k+'Bar']=el('em','',el('i','',cell))
    }
    const where=div('place',drive)
    nodes.zone=el('small','',where);nodes.where=el('b','',where)
    // The control feed can contain generic vehicle keys. Do not attach any
    // door gesture to an open suit or a known doorless Dragonfly. Do not
    // infer that every other ground or gravlev model shares this layout.
    const noDoors=mech||dragonfly(car.id)
    for(const [k,a,b] of [['lights','灯光','Lights'],['dooropen','开门','Open'],['doorclose','关门','Close'],['ping','探测','Ping'],['scan','扫描','Scan'],['lock','门锁','Lock']]){
     if(noDoors&&['dooropen','doorclose','lock'].includes(k))continue
     const n=el('button','',act,z(a,b));n.type='button';n.dataset.action=k
     if(typeof FlightDeck!=='undefined'){
      FlightDeck.guardGesture(n,k)
      n.onclick=()=>{if(!active&&snapshot&&!n.disabled)FlightDeck.press(k)}
     }
     actions.set(k,n)
    }
   }
   root.dataset.display=desktop?'panel':'instrument'
   dispatch=GroundRegion.create(drive,z,desktop,car,theme,road)
   for(const [k,cn,en] of [['map','星图','Map'],['plan','航线规划','Plan route']]){
    const n=el('button','',act,z(cn,en));n.type='button'
    n.onclick=()=>{if(!active&&snapshot){if(k==='map')atlas.open(n);else atlas.launchPlan()}}
    local.set(k,n)
   }
  }
  function data(m){
   // The desktop motion smoother can retain the last known heading.
   // It does not belong to a new identity awaiting vehicle telemetry.
   const map=m.location?.map||{},x=m.context||{},f=root.dataset.readonly==='true'?{}:m.flight||{}
   const place=map.place||map.city||map.site||map.body,system=map.system||''
   const location=place&&typeof Utility!=='undefined'&&Utility.placeName?Utility.placeName(system,place,map.place?(map.placeZh||map.zh):map.bodyZh):place
   const shortPlace=typeof location==='string'&&location.includes(' / ')?location.split(' / ')[window.StarDisplay?.en?1:0]:location
   const named=bilingual(map,place,location,shortPlace)
   const join=({zh,en})=>[zh,en].filter(Boolean).join(' / ')
   const label=(!desktop&&window.StarDisplay?.en&&named.en?named.en:join(named))||z('等待位置数据','Waiting for location')
   dispatch.update(m,car,named,quiet||t<.8)
   if(taskSheet&&!taskSheet.panel.hidden){
    if(active||FlightStatus.threat(m)||!(m.contract?.title||m.contract?.objective))taskSheet.close()
    else window.SLContractCard.update(taskSheet,m)
   }
   // Keep outgoing telemetry until the activity fades.
   if(desktop&&!(m.contract?.title||m.contract?.objective)){local.get('map').disabled=!system;return}
   // Keep the location and its site suffix together on the phone. Reserve
   // the second line for a long translation instead of clipping the suffix.
   if(nodes.where.textContent!==label){
    if(!desktop&&named.zh&&named.en&&label.length>26&&!window.StarDisplay?.en){
     txt(nodes.where,named.zh)
     el('span','',nodes.where,' / ').hidden=true
     el('span','translation',nodes.where,named.en)
    }else txt(nodes.where,label)
   }
   if(nodes.where.title!==label)nodes.where.title=label
   const long=label.length>33?'yes':'no'
   if(nodes.where.dataset.long!==long)nodes.where.dataset.long=long
   if(desktop){
    const step=atlas.nextStop(),p=step?.point,task=m.contract||{}
    const state=x.armistice===true?z('禁火区内','Armistice zone'):x.armistice===false?z('禁火区外','Outside armistice'):''
    const region=map.body&&map.body!==place?join(bilingual({system,body:map.body,bodyZh:map.bodyZh},map.body,'','')):''
    txt(nodes.whereSub,[region,state].filter(Boolean).join('   ·   '))
    txt(nodes.order,task.title||z('未追踪合约','No tracked mission'))
    txt(nodes.orderSub,task.objective||'')
    txt(nodes.next,p?[...new Set([p.zh,p.name].filter(Boolean))].join(' / '):z('选择目的地','Choose a destination'))
    txt(nodes.nextSub,step?step.role+'   ·   '+step.legs+z(' 段航程',' legs'):z('从航线规划添加途经点','Add a stop in the route planner'))
   }else{
    txt(nodes.speed,Number.isFinite(f.speedMps)?Math.round(Math.abs(f.speedMps)*3.6):'—')
    const angle=Number.isFinite(f.heading)&&(!nodes.dialUnit||Math.abs(f.heading)<1e9)?(Math.round(f.heading)%360+360)%360:null
    const air=nodes.hover?.(m)
    txt(nodes.heading,angle==null?'—':String(angle).padStart(3,'0')+'°')
    nodes.ruler.hidden=angle==null
    if(!air&&angle!=null)nodes.ruler.style.setProperty('--g-compass',(-angle*1.1%55)+'px')
    for(const k of ['hull','shield']){
     const val=m.defense?.[k],known=Number.isFinite(val)&&val>=0
     const num=known?Math.round(Math.min(100,val)):0
     txt(nodes[k],known?num+'%':'—')
     nodes[k+'Bar'].style.width=num+'%'
     nodes[k].parentElement.dataset.low=String(known&&num<20)
    }
    txt(nodes.zone,x.armistice===true?z('禁火区内   /   ARMISTICE','ARMISTICE ZONE'):x.armistice===false?z('禁火区外   /   OUTSIDE','OUTSIDE ARMISTICE'):z('当前位置   /   AREA','AREA'))
    let used=0
    for(const [key,n] of actions){
     const show=typeof FlightDeck!=='undefined'&&m.control?.keys?.includes(key)&&used<3
     n.hidden=!show
     if(!show)continue
     used++
     const lit=key==='lights'?x.lights:key==='lock'?x.doorLock==='LOCKED':key==='dooropen'?x.door==='OPENED':key==='doorclose'?x.door==='CLOSED':false
     const state=FlightDeck.state(key,lit)
     n.disabled=m.control?.locked||!FlightDeck.enabled(m,key)||state==='pending'
     n.dataset.active=state
    }
   }
   local.get('map').disabled=!system
  }
  function resize(){
   if(!car||root.hidden)return
   const w=safe.clientWidth,h=safe.clientHeight
   if(w<1||h<1)return
   const aspect=w/h,portrait=aspect<1.18,wide=aspect>1.95
   const W=portrait?Math.max(940,Math.round(1250*aspect)):Math.max(1600,Math.round(705*aspect)),H=W/aspect
   root.dataset.form=portrait?'portrait':wide?'wide':'std'
   size(els,W,H);els.style.transform='scale('+(w/W)+')'
   const pad=portrait?52:74,hd=portrait?43:Math.min(64,H*.065),line=hd+105
   loc(nodes.make,pad+168,hd+10);loc(nodes.badge,0,hd+13);nodes.badge.style.left='auto';nodes.badge.style.right=(pad+(nodes.menu.hidden?0:103))+'px'
   const txPad=Math.min(pad-8,Math.max(0,44*W/w-90)),tyPad=Math.min(hd-2,Math.max(0,(44*W/w-84)/2))
   nodes.menu.style.setProperty('--sg-target-y',-tyPad+'px')
   nodes.menu.style.setProperty('--sg-target-x',-Math.max(0,txPad-8)+'px')
   nodes.menu.style.setProperty('--sg-target-left',-Math.min(8,txPad)+'px')
   loc(nodes.menu,W-pad-85,hd+1);loc(nodes.guide,W-pad-145,hd+117)
   loc(nodes.top,pad,line);nodes.top.style.width=(W-2*pad)+'px'
   loc(nodes.hello,pad,H-(wide?99:139));nodes.hello.style.width=(W-2*pad)+'px'
   const endY=H-(wide?107:143)
   // Leave a full title band on folded and tall screens. A single projection
   // changes position, with no swap of the image or intermediate black frame.
   const heroY=portrait?line+250+(endY-line-256)/2:(line+endY)*.5
   const textY=portrait?line+29:heroY-140
   const maxLabel=portrait?Math.min(W-120,830):W*.309
   const length=str=>Array.from(str).reduce((n,c)=>n+(/[\u3000-\uffff]/.test(c)?1.1:.72),0)
   nodes.cn.style.fontSize=Math.min(portrait?84:104,maxLabel/Math.max(1,length(nodes.cn.textContent)))+'px'
   nodes.en.style.fontSize=Math.min(portrait?39:42,maxLabel/Math.max(1,length(nodes.en.textContent)+nodes.en.textContent.length*.16))+'px'
   nodes.info.hidden=portrait&&H<1450||nodes.info.textContent===nodes.cn.textContent
   loc(nodes.name,portrait?W/2-420:pad+10,textY)
   const top=line+19,finishY=H-(portrait?52:43),height=finishY-top
   const vp=portrait?Math.min(.48*height,640):height
   const basis=car.body==='mech'?(car.id.includes('atlsgeo')?.568:.52):.49
   const carArea=portrait?Math.min((W-pad*2)/1024,(vp-68)/554):Math.min((W*basis)/1024,(height-91)/554)
   const side=portrait?W/2:W*.709
   const level=top+vp*.5-25
   const liveTop=portrait?top+vp+10:top
   loc(nodes.live,pad,liveTop);size(nodes.live,portrait?W-pad*2:W*.428,finishY-liveTop)
   const hit=portrait?Math.min(134,Math.max(94,(finishY-liveTop)*.17)):Math.min(107,Math.max(86,height*.156))
   const fig=portrait?Math.min(148,(finishY-liveTop)*.198):Math.min(138,height*.222)
   els.style.setProperty('--g-hit',hit+'px');els.style.setProperty('--g-fig',fig+'px')
   const tx=portrait?W-2*pad:W*.46
   loc(nodes.txt,side-tx/2,level+carArea*274+3);nodes.txt.style.maxWidth=nodes.txt.style.width=tx+'px'
   nodes.txt.firstElementChild.style.whiteSpace='nowrap'
   nodes.txt.firstElementChild.style.fontSize=Math.min(35,tx*.62/Math.max(1,length(nodes.txt.firstElementChild.textContent)))+'px'
   nodes.txt.lastElementChild.hidden=length(nodes.txt.firstElementChild.textContent)*35+length(nodes.txt.lastElementChild.textContent)*22>tx-26
   layout={W,H,pad,hd,side,level,carArea,portrait}
   dispatch?.resize(layout)
   paint(t)
  }
  function paint(progress){
   if(!layout||!car)return
   t=clamp(progress)
   const {W,H,pad,hd,side,level,carArea,portrait}=layout
   const dock=at(t,.093,.365),name=at(t,.21,.431),entry=at(t,.267,.565),read=at(t,.381,.56)
   const live=at(t,.722,.985),clear=1-at(t,.635,.839)

   const k=at(t,.00,.103)
   const style=car.scheme[4],q=Math.sin(Math.PI*dock)
   const dx=style==='signal'?-W*.038:style==='dash'?W*.046:style==='split'?W*.08:0
   const dy=style==='rig'||style==='works'?-H*.06:style==='orbit'?-H*.089:-H*.033
   const x0=mix(W*.5-72,pad,dock)+q*dx,y0=mix(H*.48-44,hd,dock)+q*dy
   const zoom=mix((portrait?2.51:2.94)*(.926+.074*k),1,dock)
   tr(nodes.logo,x0,y0,zoom,.12+.88*k)
   optic.draw(layout,car.maker,t,x0+72,y0+44,zoom,tint,trimColor)
   tr(nodes.make,-12*(1-name),0,1,name);tr(nodes.badge,9*(1-name),0,1,name)
   els.style.setProperty('--sg-arrival',String(at(t,.068,.37)))
   els.style.setProperty('--sg-park','1')
   const linear=at(t,.176,.445)
   nodes.top.style.clipPath=linear>=1?'':'inset(0 '+(100-100*linear)+'% 0 0)'
   nodes.grid.style.opacity=String(.21+.71*linear)
   const closing=1-clear
   tr(nodes.name,portrait?0:mix(-42,0,name)-19*closing,17*(1-name)-closing*26,1-.039*(1-name)-.023*closing,clear*name)
   tr(nodes.en,0,9*(1-entry),1,at(t,.276,.448));tr(nodes.info,0,11*(1-entry),1,at(t,.318,.495))
   tr(nodes.hello,0,(1-read)*15+closing*11,1,read*clear)
   // Travel into the scene at physical scale. The brand mark moves first.
   // The same projected vehicle stays on the ground through the handover.
   const entryPath=car.body==='mech'?pace((t-.215)/.755):at(t,.215,.97),atRest=t===1&&animStarted
   const pose=motion&&(atRest&&lastPose?lastPose:motion.approach(entryPath))
   const cameraX=pose?-(1-entryPath)*Math.max(0,motion.approach(0).dx-(portrait?102:204)):0
   const carX=atRest?0:(pose?.dx||0)+cameraX,carY=atRest?0:pose?.dy||0
   tr(nodes.pod,side-512+carX*carArea,level-277+carY*carArea,carArea*(atRest?1:pose?.zoom||1),at(t,.214,.35))
   if(!atRest&&pose){
    if(draw&&t>.19&&lastShape!==entryPath){
     draw(pose.yaw,pose);lastShape=entryPath
     motion.shade(pose)
    }
    dispatch?.track(cameraX,0,0,carArea,1-entryPath)
   }else if(atRest&&pose){
    if(car.body==='mech')nodes.pod.style.translate=scalePx(pose.dx)+' '+scalePx(pose.dy)
    dispatch?.track(groundX+(trip?pose.roadX:0),groundZ+(trip?pose.roadZ:0),trip?pose.flow:0,carArea)
   }
   tr(nodes.txt,0,(1-live)*20,1,live)
   tr(nodes.live,(portrait?0:-24)*(1-live),portrait?28*(1-live):0,1,live)
   nodes.live.inert=t<.975
   nodes.menu.inert=t<.975;nodes.menu.style.opacity=String(live)
   if(t===1)road(false)
  }
  function tick(now){
   if(!active||!car)return
   const value=clamp((now-start)/duration)
   paint(value)
   if(value<1)raf=requestAnimationFrame(tick)
   else{active=false;root.dataset.phase='live'}
  }
  function skip(){
   if(!active)return
   start=performance.now()-t*duration
   if(t<.948){const p=t;duration=640/(1-p);start=performance.now()-duration*p}
  }
  function finish(){
   cancelAnimationFrame(raf);active=false;root.dataset.phase='live';paint(1)
  }
  function leave(reset){
   taskSheet?.close()
   if(!root||root.hidden){if(reset)key='';return}
   cancelAnimationFrame(raf);active=false;root.hidden=true;delete host.dataset.ground
   if(dispatch){nodes.live.prepend(nodes.drive);dispatch.close();dispatch=null}
   stopVehicle();optic.clear();instrument.inert=false;layout=null;snapshot=null;car=null
   if(reset)key=''
  }
  function update(m,stale,still){
   const preview=typeof GroundNav!=='undefined'&&GroundNav.previewVehicle?.(m)
   const ship=m?.flags?.hasVehicle&&m.ship
   const current=preview||ship&&GroundRoster.lookup(ship,m.context?.kind)
   if(!current||stale){
    // Only a continuous, observed walk -> driver transition can override
    // an old boot timestamp. Late joins and reconnections stay on live data.
    if(stale||!m||ship||m.context?.game!=='IN_GAME')fromFoot=false
    else if(m.context.motion==='ON_FOOT'&&m.flags?.onFoot)fromFoot=true
    else if(typeof GroundNav==='undefined'||!GroundNav.waitingForVehicle?.(m))fromFoot=false
    leave(!stale);return
   }
   const boarded=fromFoot&&!m.flags?.onFoot&&typeof GroundNav!=='undefined'&&GroundNav.driverSeat?.(m)
   fromFoot=false
   if(!root)init()
   const pilot=typeof GroundNav!=='undefined'&&GroundNav.driverSeat?.(m)
   const job=(typeof CrewStation!=='undefined'&&CrewStation.role(m))||
     (m.context?.motion==='SEATED'&&!pilot?'rider':'pilot')
   const label=current.maker+'/'+current.id+'/'+(job||'pilot')
   const ui=label+'/'+!!window.StarDisplay?.en
   const isNew=key!==label,first=root.hidden
   const blocked=still||window.StarDisplay?.boot===0||matchMedia('(prefers-reduced-motion: reduce)').matches||
      FlightStatus.threat(m)||Number.isFinite(m.defense?.hull)&&m.defense.hull<15
   snapshot=m;quiet=blocked
   if(first||isNew||lastQuery!==ui){
    taskSheet?.close()
    const replay=isNew&&!blocked&&(boarded||!m.bootAt||!m.timestamp||m.timestamp-m.bootAt<=1900)
    car=current;seat=job;key=label;lastQuery=ui
    host.dataset.ground='true';root.hidden=false;instrument.inert=true
    identify(m)
    if(first||isNew){
     cancelAnimationFrame(raf)
     active=replay;t=active?0:1
     root.dataset.phase=active?'boarding':'live'
     const seconds=window.StarDisplay?.boot
     duration=seconds>0?seconds*1000:6200
    }
    resize()
    if(active&&(first||isNew)){start=performance.now();raf=requestAnimationFrame(tick)}
   }
   if(root.dataset.readonly!==String(!!preview)){
    root.dataset.readonly=String(!!preview)
    txt(nodes.hello.lastElementChild,preview?z('等待遥测','WAITING FOR DATA'):'TELEMETRY LINK')
   }
   if(active&&blocked)finish()
   data(m)
   if(wasCalm&&!blocked&&!document.hidden){wasCalm=false;animStarted=false;road(false)}
  }
  return {update}
 }
 return {mount,get presenting(){return active}}
})()
