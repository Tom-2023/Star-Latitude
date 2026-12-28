// The preview and PNG are drawn by the same renderer. No OS or game captures.
import {daylight} from './flow-field.js'
// Take one civil-time reading per export. Each page and every animation frame
// uses the same colour sample even if rendering continues past sunrise.
export function captureLook(now=new Date()){
 const {skin,glassChoice}=document.documentElement.dataset
 if(skin!=='glass'||glassChoice!=='auto')return palette()
 const day=daylight(now)
 return day<=0?'graphite':day>=1?'mist':{day}
}
const chartMist=['#386383','#5781a1','#ffffff','#f4fbff','#dbf9ff','#acdffd']
export function chartLook(style){
 if(style==='ice')return modes.mist
 if(style==='clear'||style==='dark')return modes.graphite
 const look=captureLook()
 if(typeof look==='string')return look==='mist'?chartMist:modes[look]||modes.orbit
 const weight=look.day,dusk=4*weight*(1-weight)
 return modes.graphite.map((a,i)=>{
  const b=chartMist[i],tint=i>1?[0,0,0]:i===0?[25,11,8]:[5,9,15]
  return '#'+[0,1,2].map(k=>{
   const value=s=>parseInt(s.slice(1+2*k,3+2*k),16)
   return Math.min(255,Math.round(value(a)*(1-weight)+value(b)*weight+tint[k]*dusk)).toString(16).padStart(2,'0')
  }).join('')
 })
}
const modes={
 orbit:['#07141d','#0b2734','#e3f7fa','#a8c2ce','#72e2d2','#ffb47a'],
 briefing:['#061825','#102c3b','#e4f6ff','#a1c0cd','#ffc270','#96d4ed'],
 mist:['#ebf8ff','#b5d8e6','#0b2a42','#254761','#075a77','#2382a2'],
 violet:['#181327','#413466','#faf6ff','#dfd4f1','#d5c3ff','#bfa4ff'],
 graphite:['#12151b','#282e38','#f1f6ff','#c4cedf','#dbe8ff','#9dbace'],
 planet:['#101b2b','#3b4959','#fff9ed','#dae2ed','#ffe1b3','#f9a77c'],
 light:['#f3f7fc','#c4d3e6','#0c263b','#395065','#005667','#227b90'],
 dark:['#0e1626','#243047','#eaf2ff','#b3c4d9','#91d9ea','#f8ce98']
}
function palette(){
 const {skin,glassChoice,tone}=document.documentElement.dataset
 return skin==='glass'?(glassChoice==='auto'?(tone==='graphite'?'graphite':'mist'):glassChoice||'mist'):skin||'orbit'
}
// Match the bundled mark.svg paths, without its rectangular app-icon plate.
export function insignia(c,x,y,size,accent,ink,dot){
 c.save();c.translate(x,y);c.scale(size/100,size/100)
 c.strokeStyle=accent;c.lineWidth=3;c.beginPath();c.arc(50,50,35,0,2*Math.PI);c.stroke()
 c.lineWidth=2.5;c.globalAlpha=.8;c.stroke(new Path2D('M16 50H84M25 28Q50 40 75 28M25 72Q50 60 75 72'))
 c.globalAlpha=1;c.lineWidth=3.5;c.beginPath();c.ellipse(50,50,45,15,-32*Math.PI/180,0,2*Math.PI);c.stroke()
 c.fillStyle=ink;c.fill(new Path2D('M60 12L61 35L78 44L58 48L50 70L49 49L30 40L52 34Z'))
 c.fillStyle=dot;c.beginPath();c.arc(18,75,6,0,2*Math.PI);c.fill();c.restore()
}
function sheet(report,rows=[],number=1,total=1,style=captureLook(),display){
 const W=1440,H=794+(report.fortune?86:0)+rows.length*59+(rows.length?32:0)
 if(typeof style==='object'&&Number.isFinite(style?.day)){
  const night=sheet(report,rows,number,total,'graphite',display)
  const sun=sheet(report,rows,number,total,'mist',display&&{...display,canvas:null})
  const c=night.getContext('2d'),mix=style.day
  c.save();c.resetTransform();c.globalAlpha=mix;c.drawImage(sun,0,0);c.restore()
  sun.width=1
  // The quiet copper rim in the sky follows the home screen at twilight.
  const light=c.createRadialGradient(1130,256,2,1130,256,420)
  light.addColorStop(0,'#ffb57e');light.addColorStop(1,'#ffb57e00')
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.115*4*mix*(1-mix)
  c.fillStyle=light;c.fillRect(698,0,742,696);c.restore()
  return night
 }
 const mode=modes[style]?style:'orbit'
 // The dawn tint belongs to paper and in-app reports only. The journey
 // canvas has its own approved star and ship colours.
 const dawn=mode==='mist'
 const [base,deep,ink,dim,accent,fire]=dawn?['#a4ddf3','#87badf','#ffffff','#f2faff','#e8fcff','#3184ac']:modes[mode]
 const bright=['mist','light'].includes(mode),tac=mode==='briefing',glass=mode!=='orbit'&&!tac
 const canvas=display?.canvas||document.createElement('canvas')
 canvas.width=display?.width||W;canvas.height=display?.height||H
 const c=canvas.getContext('2d'),cn=report.cn
 if(display)c.scale(canvas.width/W,canvas.height/H)
 const z=(a,b)=>cn?a:b
 const brush=(x,y,size,col,fade=0)=>{
  const f=c.createRadialGradient(x,y,fade,x,y,size)
  f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=f;c.fillRect(x-size,y-size,2*size,2*size)
 }
 const line=(x,y,u,v,color,sz=1)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=sz;c.strokeStyle=color;c.stroke()
 }
 const text=(v,x,y,size,color=ink,bold=550,width=W-x-36,align='left',mono=false)=>{
  c.font=bold+' '+size+'px '+(mono?'"Cascadia Mono",Consolas,monospace':'"Google Sans Variable","Segoe UI","Microsoft YaHei UI",sans-serif')
  c.textAlign=align;c.fillStyle=color
  const m=c.measureText(v).width
  if(m>width){
   c.font=bold+' '+Math.max(18,size*width/m)+'px "Segoe UI","Microsoft YaHei UI",sans-serif'
   if(c.measureText(v).width>width*1.17){
    const chars=Array.from(v);while(chars.length>1&&c.measureText(chars.join('')+'…').width>width)chars.pop();v=chars.join('')+'…'
   }
  }
  if(dawn){c.save();c.shadowColor='#15486fe0';c.shadowBlur=size<25?2.65:4;c.shadowOffsetY=1.2}
  c.fillText(v,x,y,width)
  if(dawn)c.restore()
 }
 const back=c.createLinearGradient(0,0,W,704)
 back.addColorStop(0,base)
 if(dawn){
  back.addColorStop(.31,'#8acfe9')
  back.addColorStop(.68,'#8ebce0')
 }
 back.addColorStop(1,deep)
 c.fillStyle=back;c.fillRect(0,0,W,H)
 c.save()
 c.beginPath();c.rect(0,0,W,704);c.clip()
 if(dawn){
  brush(45,15,630,'#c9edfb5d')
  brush(260,683,510,'#918edb8a')
  brush(661,574,488,'#86dfd99e')
  brush(1352,632,380,'#f2c4ae9c')
 }
 brush(1070,200,656,fire+(dawn?'24':bright?'38':'45'))
 brush(725,30,462,accent+'19')
 if(!glass){
  for(let j=0;j<W;j+=48)line(j,0,j,603,accent+'0b')
  for(let j=0;j<704;j+=48)line(0,j,W,j,accent+'09')
 }
 // A horizon, latitude contours and a small craft drawn consistently across all themes.
 let seed=584
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<172;i++){
  const x=650+rand()*830,y=rand()*335,R=rand()*1.8+.3
  c.fillStyle=bright?'#ffffffac':ink+'8f'
  c.fillRect(x,y,R,R)
 }
 const r=506,x=1170,y=580
 brush(x-85,y-r,167,fire+'83')
 const g=c.createRadialGradient(x,y,r-245,x,y,r+16)
 g.addColorStop(0,base+'10');g.addColorStop(.82,deep+'8e');g.addColorStop(.967,fire+'86');g.addColorStop(.972,dawn?'#dcf8ff':ink+'de');g.addColorStop(.985,accent+'36');g.addColorStop(1,base+'00')
 c.fillStyle=g;c.fillRect(568,0,900,dawn?704:342)
 c.save();c.translate(1106,172);c.rotate(-.194)
 for(let i=0;i<4;i++){
  c.beginPath();c.ellipse(0,0,283+39*i,35+12*i,0,0,Math.PI*2)
  c.strokeStyle=accent+(i===2?'9c':'37');c.lineWidth=i===2?1.8:1;c.stroke()
 }
 c.translate(-205,-48);brush(0,0,44,fire+'83')
 c.beginPath();c.moveTo(15,-5);c.lineTo(-9,-12);c.lineTo(-3,-2);c.lineTo(-6,10);c.closePath();c.fillStyle=ink;c.fill();c.restore()
 // Keep values readable against the artwork, even in very light themes.
 if(dawn){
  // Refracted daylight across the glass. Only draw once with the poster.
  const soft=c.createLinearGradient(0,302,0,704)
  soft.addColorStop(0,'#a7c9e300');soft.addColorStop(1,'#a7c9e394')
  c.fillStyle=soft;c.fillRect(0,302,W,402)
  brush(1188,726,396,'#ecc9d48e')
  const ray=c.createLinearGradient(24,44,464,897)
  for(const [t,color] of [[0,'#e5f4ff00'],[.38,'#d6f8ff35'],[.58,'#d3edfb00'],[.83,'#77a5ce34'],[1,'#90b9d100']])ray.addColorStop(t,color)
  c.fillStyle=ray;c.beginPath();c.moveTo(0,520);c.bezierCurveTo(310,536,910,79,1440,221)
  c.lineTo(W,704);c.lineTo(0,704);c.closePath();c.fill()
 }else{
 const veil=c.createLinearGradient(0,216,0,350)
 veil.addColorStop(0,base+'00');veil.addColorStop(1,base+'e9')
 c.fillStyle=veil;c.fillRect(0,216,W,488)
 }
 if(dawn){
  // Carry the daylight ink treatment onto the shared PNG. Keep the sky visible.
  const glass=c.createLinearGradient(0,0,W,40)
  glass.addColorStop(0,'#2f84b44d');glass.addColorStop(1,'#2f86b522')
  c.fillStyle=glass;c.fillRect(0,0,W,87)
  const veil=c.createLinearGradient(0,0,958,0)
  veil.addColorStop(0,'#287eb755');veil.addColorStop(.82,'#2a789b29');veil.addColorStop(1,'#6da3cb00')
  c.save();c.fillStyle=veil;c.fillRect(0,87,958,174)
  for(let n=0;n<38;n++){
   const a=n/38;c.globalAlpha=1-a*a*(3-2*a);c.fillRect(0,261+n,958,1)
  }
  c.restore()
 }
 insignia(c,46,16,70,accent,ink,dawn?ink:fire)
 text('STAR LATITUDE',127,59,26,ink,690,312,'left',true)
 line(365,39,365,62,accent+'a0',1.8)
 text('FLIGHT LOG',389,58,21,accent,560,426,'left',true)
 if(report.nickname)text((cn?'飞行员　':'Pilot    ')+report.nickname,638,58,24,ink,590,300)
 if(tac)for(let i=0;i<5;i++)line(570+i*13,40,562+i*13,58,accent,5)
 text(report.summary+'     '+String(number).padStart(2,'0')+' / '+String(total).padStart(2,'0'),1384,56,22,ink,550,437,'right')
 text(report.title,51,145,66,ink,620,720)
 text(report.span,55,198,28,dim,500,727)
 text(report.hull,55,247,26,accent,610,660)
 const panel=(x,y,w,h)=>{
  if(dawn){
   const g=c.createLinearGradient(x,y,x+w,y+h)
   if(y<200){
    g.addColorStop(0,'#267ca664');g.addColorStop(.58,'#1d81a764');g.addColorStop(1,'#4297c05a')
   }else{
    g.addColorStop(0,'#297aac59');g.addColorStop(.42,'#277db44d');g.addColorStop(1,'#2783b545')
   }
   c.save();c.beginPath();c.roundRect(x,y,w,h,y<200?25:27)
   c.shadowColor='#1f567723';c.shadowBlur=5;c.shadowOffsetY=2;c.fillStyle=g;c.fill()
   c.shadowColor='transparent'
   const edge=c.createLinearGradient(x,y,x+w*.24,y+h*1.6)
   edge.addColorStop(0,'#eeffffaa');edge.addColorStop(.44,'#e2faff63');edge.addColorStop(1,'#497da23b')
   c.strokeStyle=edge;c.lineWidth=1.6;c.stroke();c.restore()
   return
  }
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,bright?'#ffffff8a':'#ffffff0f');g.addColorStop(1,bright?'#ffffff51':'#ffffff06')
  c.fillStyle=g;c.beginPath()
  if(tac){c.moveTo(x,y);c.lineTo(x+w-20,y);c.lineTo(x+w,y+20);c.lineTo(x+w,y+h);c.lineTo(x+20,y+h);c.lineTo(x,y+h-20);c.closePath()}
  else c.roundRect(x,y,w,h,glass?27:9)
  c.fill();c.strokeStyle=bright?'#ffffffe6':ink+'26';c.lineWidth=1;c.stroke()
 }
 if(report.wallet){
  const v=report.wallet
  if(dawn)panel(817,108,580,154)
  else{c.fillStyle=bright?'#f5fcffea':base+'d6';c.beginPath();c.roundRect(817,108,580,154,tac?2:22);c.fill()}
  text(z(v.multiple?'最近一场余额':'最近余额',v.multiple?'Last session':'Balance')+'    /    aUEC',842,147,22,dim,530,300)
  text(v.time,1370,147,20,dim,540,232,'right',true)
  text(v.last,842,204,38,ink,570,530)
  text(z('登录时　','Opening   ')+v.start,842,244,22,accent,580,530)
 }
 panel(40,292,1360,153)
 if(dawn)panel(40,460,1360,118)
 const coords=[66,364,747,1047,1375]
 report.metrics.forEach(([title,stat,unit],i)=>{
  if(i<4){
   const x=coords[i],w=coords[i+1]-x-30
   text(title+(unit?'  /  '+unit:''),x,345,25,dim,560,w)
   text(stat,x,410,43,i===1?accent:ink,620,w)
   if(i)line(x-17,332,x-17,407,ink+'32')
  }else{
   const step=1330/(report.metrics.length-4),x=64+(i-4)*step
   text(title,x,503,23,dim,500,step-18)
   text(stat,x,553,34,ink,530,step-14)
  }
 })
 c.restore()
 if(dawn){
  const sky=c.createLinearGradient(0,704,W,755);sky.addColorStop(0,'#2c88ad68');sky.addColorStop(.6,'#2a8fb462');sky.addColorStop(1,'#308dae67');c.fillStyle=sky;c.fillRect(0,704,W,H-704)
 }
 const layout={2:[.58,.42],3:[.18,.29,.53],4:[.25,.21,.28,.26],5:[.31,.15,.23,.16,.15],6:[.16,.32,.125,.09,.16,.145]}
 panel(40,595,1360,91)
 report.averages.forEach(([name,percent,value],i)=>{
  const x=67+335*i
  if(i)line(x-21,615,x-21,666,ink+'25')
  text(name,x,650,23,dim,590,171)
  const color=value!==null&&value<20?(dawn?'#ffe2c2':bright?'#a43d2a':'#ffa894'):accent
  text(percent,x+283,652,32,color,640,112,'right')
  if(value!==null){line(x,668,x+283,668,ink+'29',3);if(value>0)line(x,668,x+283*value/100,668,color,3)}
 })
 let y0=704
 for(const row of rows){
  if(row.heading){
   c.fillStyle=dawn?'#e5f7ff1b':bright?'#ffffff6b':accent+'12';c.fillRect(35,y0-2,1370,54)
   if(row.columns){
    let left=54
    row.columns.forEach((v,i)=>{const w=(row.flight?[.332,.432,.236]:layout[row.columns.length])[i]*1340;text(v,left,y0+34,22,accent,650,w-17);left+=w})
   }else text(row.heading,54,y0+34,24,accent,660,1330)
  }else if(row.note)text(row.note,54,y0+34,21,dim,470,1330)
  else{
   const widths=row.flight?[.332,.432,.236]:layout[row.length]
   let left=54
   row.forEach((v,i)=>{const width=widths[i]*1340;text(v,left,y0+35,23,ink,510,width-17);left+=width})
   line(54,y0+51,1386,y0+51,dim+'26')
  }
  y0+=59
 }
 if(report.fortune){
  const {rank,title,line:quip,day}=report.fortune
  line(54,H-170,1386,H-170,ink+'29')
  text(z('今日航签','Daily draw')+'  /  '+rank,54,H-130,24,accent,630,242)
  text(day,54,H-102,18,dim,510,225)
  text(title,315,H-131,27,ink,660,1050)
  text(quip,315,H-99,23,ink,485,1060)
 }
 line(54,H-84,1386,H-84,ink+'39')
 text(z('星纬 SC 仪表盘','Star Latitude Instruments'),54,H-31,27,ink,650,343)
 text(z('航程为估算　合约与报酬由玩家核对','Estimated distance  ·  Rewards verified by player'),405,H-33,20,dim,520,448)
 text('https://github.com/Tom-2023/Star-Latitude',1383,H-32,21,accent,580,512,'right',true)
 return canvas
}
export function sheets(r,full){
 if(!full)return [[]]
 const pages=[[]]
 for(const [heading,entries] of [...r.groups,[r.cn?'统计说明':'How to read this report',r.notes.map(note=>({note}))]]){
  if(!entries.length)continue
  let page=pages.at(-1)
  if(page.length>91){page=[];pages.push(page)}
  const columnSets=r.cn?[
   ['合约跟踪起点','任务','跟踪时长','目标','报酬','结果'],['记账时间','账户变动','归属'],['船型','使用时长','航程','氢耗','量子油耗'],
   ['事件时间','航行事件','舰船'],['连接时间','游戏时长','净变化','结束时间'],['连接时间','登录余额','最近余额','登录差额','断线变化']]:[
   ['Tracked from','Contract','Duration','Goals','Reward','Status'],['Ledger time','Balance change','Assignment'],['Ship','Duration','Distance','Hydrogen','Q fuel'],
   ['Event time','Flight event','Ship'],['Connected','Play time','Net change','Ended'],['Connected','Opening','Last balance','Login gap','Offline']]
  const columns=columnSets[[r.missions,r.credits,r.vessels,r.events,r.sessions,r.balances].indexOf(entries)]
  const flight=entries===r.events
  page.push({heading,columns,flight})
  for(const entry of entries){
   if(page.length>=94){page=[{heading,columns,flight}];pages.push(page)}
   page.push(flight?Object.assign(entry.slice(),{flight:true}):entry)
  }
 }
 return pages
}
export {sheet,palette,modes}

// The poster has a fixed PNG size. Repaint its vectors at the physical size of
// the screen preview instead of stretching that PNG when the window moves.
export function watchReport(canvas,report,look){
 const ratio=canvas.height/canvas.width
 canvas.style.aspectRatio=canvas.width+' / '+canvas.height
 const watcher=new ResizeObserver(([entry])=>{
  if(!entry||!canvas.isConnected)return
  const pixels=entry.devicePixelContentBoxSize?.[0]
  // Chromium can expose CSS-sized devicePixelContentBoxSize when the device
  // scale is emulated. Only use its snapped values within a pixel of CSS × DPR.
  const physical=(value,actual)=>{
   const expected=Math.round(value*(window.devicePixelRatio||1))
   return Math.abs(actual-expected)<=1?actual:expected
  }
  const wide=physical(entry.contentRect.width,pixels?.inlineSize)
  const tall=physical(entry.contentRect.height,pixels?.blockSize)
  if(!wide||!tall)return
  // Bound live memory even with two canvases during the dawn transition.
  const width=Math.min(4096,wide),height=wide===width?tall:Math.round(width*ratio)
  if(width!==canvas.width||height!==canvas.height)sheet(report,[],1,1,look,{canvas,width,height})
 })
 watcher.observe(canvas,{box:'device-pixel-content-box'})
 return ()=>watcher.disconnect()
}
