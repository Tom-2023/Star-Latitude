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
const routeModes=['route','systems','instruments']
const jobs=[['追踪合约','Contract'],['货运','Hauling'],['派送','Delivery'],['赏金','Bounty'],
 ['佣兵','Mercenary'],['打捞','Salvage'],['采矿','Mining'],['救援','Rescue'],['调查','Investigation'],
 ['护航','Escort'],['贸易','Trade'],['防御','Defence']]
const scenes={flight:['飞行','Flight'],combat:['战斗','Combat'],mining:['采矿','Mining'],salvage:['打捞','Salvage'],quantum:['量子','Quantum'],landing:['着陆','Landing'],crew:['船员','Crew'],foot:['步行','On foot'],idle:['待机','Idle'],scan:['扫描','Scan']}
const sites=captions.$places
const site=k=>typeof k==='string'&&k.length<=100&&sites&&Object.hasOwn(sites,k)?k:null
function cleanFlight(s){
 const number=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b?x:null
 const phase=s?.phase==='live'?'live':s?.phase==='unseated'?'unseated':'waiting'
 if(phase!=='live')return Object.freeze({phase})
 return Object.freeze({phase,master:['SCM','NAV','STEALTH'].includes(s.master)?s.master:null,
  heading:number(s.heading,0,359),speed:number(s.speed,0,1e6),altitude:number(s.altitude,-1e6,1e8),vsi:number(s.vsi,-1e5,1e5),
  place:site(s.place),region:site(s.region),task:number(s.task,0,jobs.length-1),
  done:number(s.done,0,999),total:number(s.total,1,999),h2:pct(s.h2),qf:pct(s.qf),
  scene:typeof s.scene==='string'&&Object.hasOwn(scenes,s.scene)?s.scene:null,
  decoy:number(s.decoy,0,9999),noise:number(s.noise,0,9999)})
}
function cockpit(data,j,k,base,status=0){
 const s=data.strip,mode=s.mode,en=base.en,z=(a,b)=>en?b:a
 if(!routeModes.includes(mode)||k.turn!==(j===3?'page.turn':'none'))return
 const panel={route:['master','flight','place','task'],systems:['place','flight','master','status'],
  instruments:['scene','heading','light','display']}[mode][j]
 const expected={master:'tool.mode',place:'map.show',task:'contract.open',light:'tool.fclight',scene:'none'}
 if(k.press!==(expected[panel]||'none'))return
 const f=cleanFlight(s.flight),wait=f.phase==='waiting'?z('等待游戏','Waiting'):f.phase==='unseated'?z('还未入座','No seat'):z('暂无读数','No data')
 const reading=(title,value,foot,extra)=>({...base,type:'cockpit',panel,title,value,foot,...extra})
 const rotate=z('旋转翻页','Turn · page')
 const current=data.page+1,all=data.pages
 const pageText=Number.isInteger(current)&&Number.isInteger(all)&&current>0&&current<=all&&all<=72?current+'/'+all:''
 const hint=k.pressEnabled===false?z('不可用','Unavailable'):null
 if(panel==='flight'&&typeof s.warning==='string'&&Object.hasOwn(warnings,s.warning))return {...base,type:'alarm',value:warnings[s.warning][en]}
 if(panel==='master')return reading(z('主模式','Master'),f.master||'—',hint||z('按下切换','Press · cycle'),{blank:!f.master&&!hint?wait:''})
 if(panel==='place'){
  const name=site(f.place)&&sites[f.place],parent=site(f.region)&&sites[f.region]
  return reading(z('当前位置','Location'),name?.[en]||wait,parent?.[en]||(!hint?z('按下看地图','Press · map'):''))
 }
 if(panel==='task'){
  const job=f.task!=null?jobs[f.task]?.[en]:null
  const done=job&&f.total&&f.done!=null&&f.done<=f.total?f.done+'/'+f.total:''
  return reading(z('追踪任务','Mission'),job||(f.phase==='live'?z('未追踪','No mission'):wait),rotate,{tag:pageText,done,ratio:done?f.done/f.total:null})
 }
 if(panel==='status'){
  const n=Number.isInteger(status)&&status>=0&&status<=3?status:0
  const title=[[z('总览','Overview')],[z('防御','Defence')],[z('燃料','Fuel')],[z('反制弹','Countermeasures')]][n][0]
  const rows=[
   [[z('盾','SH'),percent(s.shield)],[z('船体','HP'),percent(s.hull)],['H₂',percent(f.h2)],['QT',percent(f.qf)]],
   [[z('护盾','Shield'),percent(s.shield)],[z('船体','Hull'),percent(s.hull)]],
   [[z('氢燃料','H2'),percent(f.h2)],[z('量子油','QT'),percent(f.qf)]],
   [[z('诱饵','Decoy'),f.decoy??'—'],[z('干扰','Noise'),f.noise??'—']]
  ][n]
  return reading(title,rows.map(([a,b])=>a+' '+b).join(' · '),z('按下切换  旋转翻页','Press · next   Turn · page'),{tag:pageText,rows})
 }
 if(panel==='flight'){
  const v=(n,unit)=>n==null?'—':String(n)+unit
  const rows=[[z('航向','HDG'),v(f.heading,'°')],[z('速度','SPD'),v(f.speed,'')],[z('高度','ALT'),v(f.altitude,'')],[z('升降','V/S'),v(f.vsi,'')]]
  return reading(z('飞行数据','Flight'),rows.map(([a,b])=>a+' '+b).join(' · '),'',{rows,tag:'m · m/s'})
 }
 if(panel==='scene')return reading(z('场景','Scene'),scenes[f.scene]?.[en]||wait,pageText,{tag:'AUTO'})
 if(panel==='heading')return reading(z('航向','Heading'),f.heading==null?wait:String(f.heading).padStart(3,'0')+'°','')
 if(panel==='light')return reading(z('光线增强','Light gain'),k.status==='on'?z('已开启','On'):k.status==='off'?z('已关闭','Off'):hint||wait,hint?'':z('按下切换','Press · toggle'))
 if(panel==='display')return reading(z('面板亮度','Brightness'),z('在妙联宝调','Stream Dock'),rotate,{tag:pageText})
}
function clean(raw,state,device){
 if(device.family!=='streamdock'||state.model!=='MiraBox N4 Pro'||state.rows!==2||state.cols!==5||state.dials!==4||
   !(device.model==='MiraBox N4 Pro'||state.modelId==='n4pro'&&['Stream Dock','MiraBox Stream Dock'].includes(device.model))||
   raw?.v!==1)return
 const extra=routeModes.includes(raw.mode)
 const k=state.knobs[2],free=extra||k?.turn==='none'&&k?.press==='none'
 return Object.freeze({v:1,group:Number.isInteger(raw.group)&&groups[raw.group]?raw.group:-1,
  volume:state.knobs.some(k=>k.turn==='audio.turn')?pct(raw.volume):null,
  view:state.knobs.some(k=>k.turn==='view.turn')&&typeof raw.view==='string'&&Object.hasOwn(views,raw.view)?raw.view:null,
  mode:extra?raw.mode:raw.mode==='health'?'health':'boost',boost:free?pct(raw.boost):null,
  ...(extra?{flight:cleanFlight(raw.flight)}:{}),
  hull:free?pct(raw.hull):null,shield:free?pct(raw.shield):null,
  warning:free&&typeof raw.warning==='string'&&Object.hasOwn(warnings,raw.warning)?raw.warning:null})
}
// MiraBox N4 Pro SDK: physical key 112×112, one rotary window 176×112.
// Some Stream Dock hosts omit dimensions or repeat the square key image
// size. Only normalize that metadata after verifying the device and slot.
function geometry(p,confirmed=false){
 if(!p||p.isInMultiAction||p.isInKeyLogicAction||
   p.controller!=='Knob'&&!(confirmed&&(p.controller==null||p.controller==='')))return
 const dimension=x=>typeof x==='string'&&/^[1-9]\d{1,2}$/.test(x)?Number(x):x
 const w=dimension(p.width),h=dimension(p.height)
 if((w!=null&&(!Number.isInteger(w)||w<84||w>704))||(h!=null&&(!Number.isInteger(h)||h<84||h>448)))return
 if(confirmed&&(w==null||h==null||w===h&&[96,112,128,144,176,224,288,352,448].includes(w)))return {width:176,height:112}
 if(w>=132&&w/h>=1.30&&w/h<=2.15)return {width:w,height:h}
}
function supported(p,confirmed=false){return !!geometry(p,confirmed)}
// Only enum labels and bounded numbers may reach the SVG. In particular,
// never render the label or a title, path or color supplied by a remote peer.
function cell(data,j,expanded=false,statusTab=0){
 const k=data?.knobs?.[j],s=data?.strip
 if(!k||!s||!turn.includes(k.turn)||!press.includes(k.press)||j<0||j>3)return
 const en=data.lang==='en'?1:0,z=(a,b)=>en?b:a
 const base={id:art.get(data.maker).id,j,en,up:!!expanded}
 const overlay=cockpit(data,j,k,base,statusTab)
 if(overlay)return overlay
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
 const b=art.get(c.id),drake=b.id==='drak',white=b.id==='orig',f=b.ink
 // Light cockpits need dark accent text even at the dusk end of the gradient.
 const a=white?'#104760':b.id==='crus'?'#153F66':b.accent
 const alarm=c.type==='alarm',j=c.j,hi=alarm?'#ff956d':a
 // An inline SVG fragment is resolved against the entire host document.
 // Maker and alert state must never borrow another instrument's paint.
 const id='sl-n4-'+b.id+'-'+(alarm?'alarm':'base')+'-'+(Number.isInteger(j)&&j>=0&&j<4?j:0)
 const top=alarm?'#681d26':white?'#F6FAFD':b.surface,end=alarm?'#290e13':white?'#D4E6EE':b.base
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
 // A solid substrate also preserves contrast if a host rejects gradients.
 pic+=rect(0,0,380,242,top)+rect(0,0,380,242,'url(#'+id+')')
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
 }else if(c.type==='cockpit'){
  const fit=(s,max,w=316)=>Math.min(max,Math.floor(w/Math.max(.7,[...String(s)].reduce((n,x)=>n+(x.charCodeAt(0)>255?1.02:/[WMOQ]/.test(x)?.91:.63),0))))
  const trim=(s,n)=>[...String(s)].length>n?[...String(s)].slice(0,n-1).join('')+'…':String(s)
  const foundry=['drak','argo','grin','tmbl'].includes(b.id),wing=['aegs','anvl','crus'].includes(b.id)
  const prism=['gama','espr','vncl'].includes(b.id),arc=white||['banu','xnaa','misc'].includes(b.id)
  const centered=!c.tag&&(arc||prism||wing)
  const stamp=c.tag?Math.max(89,fit(c.tag,25,105)*c.tag.length*.62+13):0
  // The four windows share the manufacturer's physical rail, not a bitmap.
  // Reserve a different title bay and edge language for each panel family.
  if(foundry){
   pic+=shape('M14 18H253L238 63H14Z',a,.94)+line('M16 75H360M16 181H360',a,2,.46)
   pic+=text(c.title,26,52,fit(c.title,34,208),top,'start',800)
   for(let x=306;x<=351;x+=13)pic+=shape('M'+x+' 223h8l-5 8h-8Z',a,.74)
  }else if(prism){
   pic+=shape('M1 126L70 74H310L379 126L308 179H70Z',a,.055)+line('M21 104L67 69H312L359 104M21 154L48 176M359 154L332 176',a,2,.44)
   pic+=shape('M25 114L35 126L25 138L15 126ZM355 114L365 126L355 138L345 126Z',a,.63)
  }else if(arc){
   pic+=line('M14 106Q53 34 129 72M252 72Q327 34 366 106M14 146Q73 217 158 172M224 172Q316 217 366 146',a,2,.34)
   pic+=rect(18,80,344,91,a,40,.05)
  }else if(wing){
   pic+=line('M18 91L41 68H160L181 78H199L220 68H339L362 91M149 171L180 181H200L231 171',a,3,.56)
   pic+=shape('M18 100L33 110V151L18 142ZM362 100L347 110V151L362 142Z',a,.24)
  }else{
   pic+=line('M24 67H139L148 75H219M365 74V145L352 158M14 161V87L25 76',a,3,.53)
   pic+=shape('M225 72H236L241 78H230ZM241 72H252L257 78H246Z',a,.72)
  }
  if(!foundry)pic+=text(c.title,centered?190:27,54,fit(c.title,34,320-stamp),a,centered?'middle':'start')
  if(c.tag)pic+=text(c.tag,353,53,fit(c.tag,26,foundry?97:109),f,'end')
  if(c.rows){
   const pairs=c.rows.length===4,flight=c.panel==='flight'
   const left=prism||wing?39:25,right=380-left
   if(pairs){
    pic+=line('M190 90V'+(flight?206:166),a,2,.23)
    const y=flight?147:125
    pic+=line('M'+left+' '+y+'H174M206 '+y+'H'+right,a,2,.24)
    if(!foundry)pic+=shape('M181 '+y+'l9 -7l9 7l-9 7Z',a,.8)
   }
   for(const [i,[name,value]]of c.rows.entries()){
    const x=pairs&&i%2===1?201:left,rx=pairs&&i%2===0?179:right
    const y=(flight?131:116)+Math.floor(i/(pairs?2:1))*(flight?68:47)
    const maxName=pairs?47:138
    pic+=text(name,x,y-3,fit(name,pairs?24:30,maxName),a,'start')+text(String(value),rx,y,fit(value,pairs?37:43,rx-x-maxName-4),f,'end',710)
   }
  }else if(c.panel==='master'&&c.value!=='STEALTH'){
   const chosen=['SCM','NAV'].indexOf(c.value)
   for(const [i,name]of ['SCM','NAV'].entries()){
    const x=42+i*155,on=i===chosen
    const path=prism?'M'+x+' 124l24 -35h93l24 35l-24 35h-93Z':
     wing?'M'+x+' 90h137v53l-23 17H'+x+'Z':
     foundry?'M'+x+' 89h141l-10 71h-141Z':
      'M'+x+' 106l16 -16h126v55l-16 15h-126Z'
    pic+=arc?rect(x,88,141,73,a,35,on?.92:.1):shape(path,a,on?.92:.11)
    if(!arc&&!on)pic+=line(path,a,2,.5)
    pic+=text(name,x+70,139,on?46:39,on?top:f,'middle',on?800:590)
    if(on)pic+=shape('M'+(x+61)+' 166h18l-9 8Z',a,.93)
   }
  }else if(c.panel==='place'){
   const value=trim(c.value,c.en?34:20),parts=value.split(' ')
   if(fit(value,49,297)<30){
    let top='',bottom=''
    if(parts.length>1){
     for(const word of parts){
      if(!bottom&&(!top||top.length+word.length/2<value.length/2))top+=(top?' ':'')+word
      else bottom+=(bottom?' ':'')+word
     }
    }else{const at=Math.ceil(value.length/2);top=value.slice(0,at);bottom=value.slice(at)}
    pic+=text(top,190,115,fit(top,37,294),f)+text(bottom,190,157,fit(bottom,37,294),f)
   }else{
    pic+=line('M54 100L67 114L54 137L41 114ZM51 114H57',a,4,.93)
    pic+=text(value,83,139,fit(value,48,251),f,'start')
   }
  }else if(c.panel==='task'&&c.done){
   pic+=text(c.value,42,126,fit(c.value,42,191),f,'start')+text(c.done,333,126,fit(c.done,35,97),a,'end')
   pic+=bar(43,146,289,10,100*c.ratio)
  }else if(c.panel==='heading'&&c.value.endsWith('°')){
   for(let i=-4;i<=4;i++)pic+=rect(188+34*i,88,4,i===0?17:i%2?7:11,a,1,i===0?1:.52)
   pic+=shape('M180 85H200L190 99Z',a)+text(c.value,190,166,61,f)
  }else pic+=text(c.value,190,144,fit(c.value,51,290),f)
  const foot=trim(c.blank||c.foot,c.en?26:15)
  if(foot){
   if(foundry)pic+=rect(22,190,5,26,a)
   else if(!arc&&!prism&&!wing)pic+=line('M21 191H33L41 201L33 211H21',a,3,.65)
   pic+=text(foot,foundry?39:190,212,fit(foot,29,foundry?308:287),a,foundry?'start':'middle')
  }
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
module.exports={clean,geometry,supported,cell,svg,alt,views,warnings}
