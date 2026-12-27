'use strict'
// N4 Pro Knob Mode. Stateless, no device I/O. Both the plugin and the
// desktop editor draw these four separate images on one physical strip.
const art=require('./brand-art.cjs')
const {press,turn}=require('./actions.cjs')
const captions={...require('./strip-labels.cjs'),
 'audio.turn':['告警音量','Alert vol.'],'view.turn':['仪表视图','Display'],'page.turn':['翻页','Pages']}
const views={auto:['自动','Auto'],cruise:['巡航','Cruise'],quantum:['量子','Quantum'],combat:['战斗','Combat'],
 map:['地图','Map'],cargo:['货运','Cargo'],mining:['采矿','Mining'],salvage:['打捞','Salvage']}
const warnings={mamba:['严重损毁','Critical'],eject:['紧急弹射','Eject'],pull:['立即拉起','Pull up'],
 missile:['导弹来袭','Missile'],terrain:['近地警告','Terrain'],sink:['下降过快','Sink rate'],traffic:['接近警告','Proximity'],
 powerAlarm:['电源故障','Power'],weaponAlarm:['武器故障','Weapons'],engineAlarm:['引擎故障','Engines'],
 shieldAlarm:['护盾故障','Shields'],coolAlarm:['散热故障','Cooling'],driveAlarm:['量驱故障','QT drive'],
 radarAlarm:['雷达故障','Radar']}
const groups=[['飞行控制','Flight'],['舱门导航','Doors / nav'],['仪表切换','Displays'],['舰内与任务','Ship / jobs'],['星纬工具','Tools']]
const pct=n=>Number.isInteger(n)&&n>=0&&n<=100?n:null
const percent=n=>pct(n)===null?'—':n+'%'
const two=n=>String(n).padStart(2,'0')
function clean(raw,state,device){
 if(device.family!=='streamdock'||state.model!=='MiraBox N4 Pro'||state.rows!==2||state.cols!==5||state.dials!==4||
   !(device.model==='MiraBox N4 Pro'||state.modelId==='n4pro'&&['Stream Dock','MiraBox Stream Dock'].includes(device.model))||
   raw?.v!==1)return
 const k=state.knobs[2],free=k?.turn==='none'&&k?.press==='none'
 return Object.freeze({v:1,group:Number.isInteger(raw.group)&&groups[raw.group]?raw.group:-1,
  volume:state.knobs.some(k=>k.turn==='audio.turn')?pct(raw.volume):null,
  view:state.knobs.some(k=>k.turn==='view.turn')&&typeof raw.view==='string'&&Object.hasOwn(views,raw.view)?raw.view:null,
  mode:raw.mode==='health'?'health':'boost',boost:free?pct(raw.boost):null,
  hull:free?pct(raw.hull):null,shield:free?pct(raw.shield):null,
  warning:free&&typeof raw.warning==='string'&&Object.hasOwn(warnings,raw.warning)?raw.warning:null})
}
function supported(p){
 const w=p?.width,h=p?.height
 return p?.controller==='Knob'&&Number.isInteger(w)&&Number.isInteger(h)&&
  w>=132&&w<=704&&h>=84&&h<=448&&w/h>=1.30&&w/h<=2.15
}
// Only enum labels and bounded numbers may reach the SVG. In particular,
// never render the label or a title, path or color supplied by a remote peer.
function cell(data,j,expanded=false){
 const k=data?.knobs?.[j],s=data?.strip
 if(!k||!s||!turn.includes(k.turn)||!press.includes(k.press)||j<0||j>3)return
 const en=data.lang==='en'?1:0,z=(a,b)=>en?b:a
 const base={id:art.get(data.maker).id,j,en,up:!!expanded}
 const key=k.turn==='none'?k.press:k.turn
 if(key==='none'){
  if(j!==2)return {...base,type:'empty',title:captions.none[en],value:'—',foot:'',key}
  if(typeof s.warning==='string'&&Object.hasOwn(warnings,s.warning))return {...base,type:'alarm',value:warnings[s.warning][en]}
  if(s.mode!=='health')return {...base,type:'boost',level:pct(s.boost),title:z('加力余量','Boost reserve'),value:percent(s.boost)}
  return {...base,type:'health',hull:pct(s.hull),shield:pct(s.shield),hullText:z('船体','Hull'),shieldText:z('护盾','Shield')}
 }
 const unavailable=z('暂不可用','Unavailable')
 const onPress=k.press==='none'?'':k.pressEnabled===false?z('按下不可用','Press offline'):
  z('按下','Press · ')+captions[k.press][en]
 const nav=k.turn==='page.turn'
 let title=captions[key][en],value='—',foot=onPress,type='function',level
 if(k.turn==='none'){
  title=z('按下功能','Press')
  value=captions[k.press][en]
  foot=k.pressEnabled===false?unavailable:k.press==='voice.wake'?z('按下唤起','Press to talk'):z('按下执行','Press to run')
 }else if(k.turn==='audio.turn'){
  type='volume'
  level=pct(s.volume)
  value=level===0?z('静音','Muted'):percent(level)
  if(level===0&&k.press==='audio.mute'&&k.pressEnabled!==false)foot=z('按下恢复','Restore')
 }else if(k.turn==='view.turn'){
  if(k.turnEnabled!==false&&Object.hasOwn(views,s.view))value=views[s.view][en]
  if(k.press==='map.show'){
   if(k.pressEnabled===false)foot=z('暂未连接','Offline')
   else foot=s.view==='map'?z('旋转换视图','Turn to cycle'):z('按下看地图','Press · Map')
  }
 }else if(nav){
  type='page'
  if(base.up&&Number.isInteger(s.group)&&groups[s.group])title=groups[s.group][en]
  if(Number.isInteger(data.page)&&data.page>=0&&Number.isInteger(data.pages)&&data.pages>data.page&&data.pages<=72){
   value=two(data.page+1)+' / '+two(data.pages)
   level=[data.page,data.pages]
  }
 }
 if(!foot&&k.turnEnabled===false&&k.turn!=='none')foot=unavailable
 return {...base,type,key,title,value,foot,level}
}
function alt(c){
 if(c.type==='health')return c.hullText+' '+percent(c.hull)+' · '+c.shieldText+' '+percent(c.shield)
 return [c.title,c.value,c.foot].filter(Boolean).join(' · ')
}
function svg(c,width=176,height=112){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>704||height>448)throw Error('Shape')
 const b=art.get(c.id),drake=b.id==='drak',white=b.id==='orig',a=b.accent,f=b.ink
 const alarm=c.type==='alarm',j=c.j,hi=alarm?'#ff956d':a,id='sl-n4-'+j
 const top=alarm?'#681d26':white?'#F6FAFD':b.surface,end=alarm?'#290e13':white?'#BDD9E7':b.base
 const line=(path,color,w=2,opacity=1)=>'<path d="'+path+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" opacity="'+opacity+'"/>'
 const shape=(path,color,opacity=1)=>'<path d="'+path+'" fill="'+color+'" opacity="'+opacity+'"/>'
 const rect=(x,y,w,h,color,r=0,opacity=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'" opacity="'+opacity+'"/>'
 const text=(s,x,y,size,col,align='middle',weight=650)=>{
  if(!s)return ''
  const safe=String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  return '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+col+'">'+safe+'</text>'
 }
 const bar=(x,y,w,h,n)=>{
  const r=b.light?h/2:0
  let v=rect(x,y,w,h,a,r,.2)
  if(n!=null&&n>0)v+=rect(x,y,+(w*n/100).toFixed(2),h,a,r)
  if(drake)for(let i=1;i<16;i++)v+=rect(x+i*w/16-1.5,y,3,h,b.surface)
  return v
 }
 let pic='<defs><linearGradient id="'+id+'" x2="1" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient></defs>'
 pic+=rect(0,0,380,242,'url(#'+id+')')
 if(b.id==='rsi'){
  pic+=shape('M0 0H380V8H342L329 19H280L267 8H24L0 32Z',hi,.53)+
    shape('M374 114L378 110V219L356 241H258L262 237H351L374 214Z',hi,.58)+rect(17,221,16,4,hi)
  for(let x=297;x<337;x+=15)pic+=shape('M'+x+' 6h6l-5 8h-6Z',hi)
 }else if(drake){
  pic+=rect(0,0,380,7,hi,0,.76)+rect(0,234,380,8,hi,0,.42)+rect(0,0,7,40,hi)+rect(373,202,7,40,hi)
  for(let x=292;x<351;x+=17)pic+=shape('M'+x+' 16h8l9 15h-8Z',hi,.76)
 }else if(white&&!alarm){
  pic+=rect(10,8,360,226,'#FFFFFF',27,.18)+line('M175 242Q180 65 380 52M149 242Q164 34 380 26','#FFFFFF',3,.34)
 }else{
  pic+='<g transform="scale(3.95 .80)">'+line(b.rail,hi,3.8,.66)+'</g>'
  pic+=rect(19,222,41,4,hi,b.radius/5,.75)
  if(b.cut)pic+=shape('M380 211V242H349Z',hi,.35)
 }
 if(c.up&&!alarm)pic+=rect(0,0,380,242,a,0,.075)+rect(34,234,312,5,a,b.light?2:0)
 if(alarm){
  pic+=line('M4 4H376V238H4Z',hi,7)+line('M161 82L190 28L219 82ZM190 46V65M190 69V75','#ffdfbe',6)
  pic+=text(c.value,190,164,c.en?50:61,'#fff4e7')
  for(let k=0;k<9;k++)pic+=rect(43+k*33,197,28,11,hi,1)
 }else if(c.type==='boost'){
  pic+=line('M38 40L53 54L38 68M57 40L72 54L57 68',a,6)+text(c.title,94,65,c.en?32:36,a,'start')
  pic+=text(c.value,190,155,84,f,'middle',700)+bar(36,178,308,21,c.level)
  if(!drake)for(let k=1;k<4;k++)pic+=rect(35+k*77,201,2,7,a,0,.7)
 }else if(c.type==='health'){
  for(const [i,name]of [c.hullText,c.shieldText].entries()){
   const y=61+i*97,val=i?c.shield:c.hull
   pic+=text(name,35,y+12,36,a,'start')+text(percent(val),346,y+17,54,f,'end',700)+bar(36,y+35,308,10,val)
  }
 }else{
  pic+='<g transform="translate(39 20) scale(.61)">'+art.glyph(c.key,b.id,a)+'</g>'
  pic+=text(c.title,107,62,c.en?33:36,a,'start')
  const boost=c.up?10:0
  const size=(c.type==='page'?60:c.type==='volume'?71:c.en&&c.value.length>6?55:c.value.length>3?57:63)+boost
  pic+=text(c.value,190,119+Math.round(size*.35),size,f,'middle',700)
  if(c.type==='volume')pic+=bar(39,164,302,7,c.level)
  if(c.type==='page'&&!c.foot&&c.level){
   const [at,total]=c.level
   if(total>10)pic+=bar(36,193,308,13,(at+1)/total*100)
   else for(let k=0;k<total;k++)pic+=rect(36+k*318/total,193,318/total-10,13,a,b.light?7:0,k===at?1:.22)
  }else pic+=text(c.foot,190,211,c.en?30:31,a)
 }
 if(drake){
  let scan=''
  for(let y=4;y<242;y+=7)scan+='M0 '+y+'h380'
  pic+=line(scan,'#050408',1.35,.21)
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="'+width+'" height="'+height+'" viewBox="0 0 380 242" preserveAspectRatio="xMidYMid meet" font-family="Bahnschrift, Segoe UI, Microsoft YaHei UI, Microsoft YaHei, sans-serif">'+pic+'</svg>'
}
module.exports={clean,supported,cell,svg,alt,views,warnings}
