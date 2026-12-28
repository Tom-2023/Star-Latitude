'use strict'
// A key in readout mode has no command. Render a complete face without relying
// on the host title, which can consume the bottom third of N4 Pro keys.
const {get}=require('./brand-art.cjs')
const names=Object.freeze({
 speed:['速度','SPEED','m/s'],altitude:['高度','ALT','m'],
 shield:['护盾','SHIELD','%'],h2:['氢燃料','H₂ FUEL','%'],
 boost:['加力','BOOST','%'],heading:['航向','HDG','°'],
 qf:['量子油','QT FUEL','%'],hull:['船体','HULL','%'],
 radarAltitude:['离地','AGL','m']
})
const join=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const fixed=n=>Math.round(n*10)/10
const label=(x,y,s,txt,color,bold=650,anchor='middle')=>
 '<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'" font-size="'+s+'" font-weight="'+bold+'">'+txt+'</text>'
function path(d,color,width=2,opacity=1){
 return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>'
}
function block(x,y,w,h,r,color,opacity=1){
 return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'" opacity="'+opacity+'"/>'
}
// Values and units use the same positions across makers. The instrument below
// each reading belongs to its shipyard. No game logos or external images.
function shape(d,color,opacity=1){
 return '<path d="'+d+'" fill="'+color+'" opacity="'+opacity+'"/>'
}
function group(x,y,body,rotate=0){
 return '<g transform="translate('+x+' '+y+') rotate('+rotate+')">'+body+'</g>'
}
const jewel=(x,y,r,c)=>group(x,y,shape('M0 -'+r+' L'+r+' 0 L0 '+r+' L-'+r+' 0 Z',c))
const dot=(x,y,r,c,o=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+o+'"/>'
const ellipse=(x,y,rx,ry,angle,c,opacity,width)=>group(x,y,'<ellipse rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+c+'" opacity="'+opacity+'" stroke-width="'+width+'"/>',angle)
function shell(b){
 const a=b.accent,u=b.surface,t=b.ink
 let v=block(0,0,112,112,0,b.base)
 if(b.id==='default'){
  v+=path("M4 93Q52 59 108 57M4 97Q47 67 108 61",a,1,.12)
  v+=shape('M82 7h22v22L96 18Z',a,.09)
  v+=ellipse(92,19,11,4,-32,a,.95,1.5)+dot(92,19,4,t)+dot(102,13,1.75,a)
 }else if(b.id==='drak'){
  v+=shape('M0 0H112V96L96 112H0Z',u,.63)+shape('M0 0H10L3 10V88L0 92ZM96 112L112 96V112Z',a)
  v+=block(6,8,98,26,0,a)+join(3,i=>shape('M'+(72+9*i)+' 30l10-18h5l-10 18Z',b.base))
  v+=join(6,i=>path('M'+(12+14*i)+' 104h9',a,1.7,.48))
 }else if(b.id==='orig'){
  v+=shape('M0 49Q3 1 56 1Q111 1 112 54V76Q105 110 55 110Q2 110 0 72Z',u)
  v+=path('M10 37C11 7 45 1 71 7M101 76Q91 108 50 104',a,1.4,.43)
  v+=ellipse(56,10,7.6,1.7,-5,a,.95,1.1)
 }else if(b.id==='gama'){
  v+=shape('M56 3L107 32V84L56 109L5 84V32Z',u,.87)
  v+=path('M3 50V29L37 9M109 50V29L75 9M35 100L56 110L77 100',a,2,.86)
  v+=jewel(56,8,4,a)+jewel(12,43,2.3,a)+jewel(100,43,2.3,a)
 }else if(b.id==='misc'){
  v+=block(4,5,104,102,18,u)+block(6,7,100,30,14,b.base,.86)
  v+=join(3,i=>shape('M'+(79+6*i)+' 26l3-10h3l-3 10Z',a,.85))
  v+=block(37,102,38,2,1,a,.48)
 }else if(b.id==='rsi'){
  v+=shape('M6 27L25 8H106V81L83 104H6Z',u,.86)
  v+=path('M3 34L3 24 22 5H40M81 108L109 80V66M88 108L109 87',a,2.4)
  v+=shape('M85 13H101L85 29H77Z',a,.88)
 }else if(b.id==='aegs'||b.id==='anvl'){
  v+=shape('M4 17L17 4H95L108 17V95L95 108H17L4 95Z',u,.77)
  v+=path(b.id==='aegs'?'M6 24V17L17 6H32M106 24V17L95 6H80M46 105L56 99L66 105':'M7 30V12H16V7H29M105 30V12H96V7H83M8 89V98H18V104H32M104 89V98H94V104H80',a,2.2,.92)
  v+=join(b.id==='anvl'?3:1,i=>block(50+5*i,5,b.id==='anvl'?3:12,4,0,a))
 }else if(b.id==='argo'||b.id==='grin'){
  v+=block(7,8,98,96,2,u)+block(8,8,96,26,2,a)
  v+=join(2,i=>block(3+100*i,40,6,36,0,a,.42))+shape('M81 14H98V25H91V21H81Z',b.base)
 }else{
  v+=block(3,3,106,106,b.radius,u,.8)
  v+='<g transform="translate(0 1) scale(1.1667)">'+path(b.rail,a,1.9,.92)+'</g>'
  v+=block(38,102,36,2,1,a,.53)
 }
 return v
}
function instrument(k,b,val,accent){
 const ok=val!==null,a=accent
 const vintage=b.id==='drak'||b.id==='argo'||b.id==='grin'
 const sleek=b.id==='orig'||b.id==='crus'||b.id==='xnaa'
 const angular=b.id==='gama'||b.id==='vncl'||b.id==='espr'
 if(!ok)return ''
 let z=''
 if(k==='heading'){
  // The rotation, not the sector name, carries the precise bearing.
  const sector=['N','NE','E','SE','S','SW','W','NW'][Math.round(val/45)%8]
  z=path('M-35 0H-26M-18 0H-10M13 0H34',a,1,.43)
  z+=group(-19,0,shape('M0 -11L6 7 0 4-6 7Z',a)+path('M0 4V11',a,1,.7),val)
  return z+label(13,5,14,sector,a,700)
 }
 if(k==='altitude'||k==='radarAltitude'){
  const agl=k==='radarAltitude'
  if(agl)z+=path('M-36 7L-23 4-12 9 8 6 20 9 36 2',a,1.8)+path('M-10 -6H10M0 -6V3M-3 0L0 3 3 0',a,2)
  else z+=path('M-37 8Q0 -7 37 8 M-30 11Q0 1 30 11',a,1.7,.82)+shape('M-9 -2L0 -9 9 -2 0 -5Z',a)
  if(angular)z+=jewel(-30,-4,2.5,a)+jewel(30,-4,2.5,a)
  return z
 }
 if(k==='speed'){
  // Velocity vector. Progress is a smooth logarithmic scale in m/s.
  const dist=fixed(56*Math.min(1,Math.log1p(val)/Math.log1p(3000)))
  z+=path('M-35 5L35 -5',a,1.2,.34)
  if(val>0)z+=path('M-35 5l'+dist+' '+fixed(-dist/7),a,2.2)
  z+=group(-31+dist,fixed(4.7-dist/7),shape('M-4 -6L10 -2-4 7-1 0Z',a))
  return z+join(3,i=>path('M'+(-32+9*i)+' -4l5-1',a,1.6,.36+i*.18))
 }
 if(k==='shield'||k==='hull'){
  const a1=k==='shield'
  z+=shape('M0 -10L5 4 2 3 1 8H-1L-2 3-5 4Z',a,.9)
  return z+join(5,i=>{
   const d=7.9+i*4.4,w=val>=(i+1)*20?1:val>i*20 ? .67 : .2
   return a1?path('M-'+d+' -8q-6 8 0 16M'+d+' -8q6 8 0 16',a,2.6,w):
    path('M-'+d+' -7v14M'+d+' -7v14',a,3.25,w)
  })
 }
 const frac=val/100
 if(k==='boost'){
  return join(12,i=>{
   const h=5+i*1.48,x=-33+i*5.58
   return path('M'+fixed(x)+' 8l'+fixed(h*.26)+' -'+fixed(h),a,3.65,i<frac*12?1:.19)
  })
 }
 const quantum=k==='qf'
 if(sleek){
  z+=block(-34,-3,68,6,3,a,.21)
  if(val>0)z+=block(-34,-3,Math.max(2,fixed(frac*68)),6,3,a)
  if(quantum)z+=jewel(0,0,4,b.surface)
 }else{
  z+=join(8,i=>{
   const x=-34+i*8.65,on=frac*8>i
   if(angular||quantum)return group(fixed(x+3),0,shape('M-3.5 0L0 -7 3.5 0 0 7Z',a,on?1:.19))
   if(vintage)return shape('M'+fixed(x-1)+' 6l3-12h6l-3 12Z',a,on?1:.19)
   return block(fixed(x),-5,6,10,2,a,on?1:.18)
  })
 }
 return z
}
function svg(action,model,maker,lang='zh'){
 const k=typeof action==='string'&&action.startsWith('read.')?action.slice(5):''
 if(!Object.prototype.hasOwnProperty.call(names,k))return ''
 const en=lang==='en',b=get(maker),a=b.accent,ink=b.ink
 const [zh,eng,unit]=names[k],pct=unit==='%',h=k==='heading',speed=k==='speed',alt=unit==='m'
 const phase=model?.phase,raw=phase==='live'?model[k]:null
 // Missing or implausible samples must not look like a real zero.
 const value=Number.isFinite(raw)&&(!pct||raw>=0&&raw<=100)&&(!h||raw>=0&&raw<=360)&&(!speed||raw>=0)&&
  (k!=='radarAltitude'||raw>=0)&&Math.abs(raw)<=1e10?raw:null
 const ok=value!==null,x=ok?Math.round(value):null
 const detail=phase==='unseated'?(en?'NO SEAT':'未入座'):phase==='live'?(en?'NO DATA':'无读数'):(en?'WAITING':'等待游戏')
 const val=!ok?'—':h?String(x%360).padStart(3,'0')+'°':alt&&Math.abs(x)>=10000?String(fixed(value/1000)):speed&&x>=10000?String(fixed(value/1000)):String(x)
 const suffix=h?'':alt&&Math.abs(x)>=10000?'km':speed&&x>=10000?'km/s':unit
 const tint=pct&&ok&&x<=15&&k!=='boost'?(b.light?'#A02D20':'#FF997E'):a
 const band=['argo','grin','drak'].includes(b.id),center=!band&&!['misc','rsi','default'].includes(b.id)
 const brandX=b.id==='rsi'?20:b.id==='misc'?14:11
 const ny=b.id==='orig'||b.id==='gama'?32:27
 const name=en?eng:zh
 const sz=en?(name.length>6?12:15):name.length>3?15:16
 let s=shell(b)+label(center?56:brandX,ny,sz,name,band?b.base:a,700,center?'middle':'start')
 const alignL=['drak','argo','rsi'].includes(b.id)&&val.length>=3&&suffix!=='%'&&val.length<5
 const unitText=ok?suffix:''
 const gap=unitText==='m/s'||unitText==='km/s'?22:unitText.length?14:0
 const size=Math.min(40,Math.floor((b.id==='gama'?76:86)/(Math.max(2.04,val.length*.58+(unitText.length ? .39 : 0)))))
 const numberWidth=Math.round((val.length-(val.includes('.') ? .5 : 0))*size*.552)
 const xn=ok&&alignL?12:56-Math.round(gap/2)
 const unitSizeGuess=unitText.length>2?20:10
 const ux=alignL?100:Math.min(99-unitSizeGuess,xn+numberWidth/2+3)
 const unitSize=unitText.length>2?12:15
 const y=(band||b.id==='misc'?59:56)+Math.round(size*.32)
 s+='<g font-family="Bahnschrift, Segoe UI, sans-serif">'+label(xn,y,size,val,ink,700,ok&&alignL?'start':'middle')
 if(unitText)s+=label(ux,y-1,unitSize,unitText,tint,650,alignL?'end':'start')
 s+='</g>'
 if(ok)s+=group(56,88,instrument(k,b,value,tint))
 else s+=label(56,93,en?13:14,detail,ink,600)
 return '<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112" font-family="Microsoft YaHei, Microsoft YaHei UI, Segoe UI, sans-serif" stroke-linejoin="round">'+s+'</svg>'
}
module.exports={svg}
