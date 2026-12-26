'use strict'
// Derive markers from the same whitelisted samples the viewer actually sees.
// 'read' = instrument state, 'calc' = local inference, 'tap' = UI action only, 'note' = recording metadata.
const lamps={
 pwr:['电源','Power'],thr:['推进器','Thrusters'],shld:['护盾','Shields'],cool:['冷却','Cooling'],
 qdrv:['量子引擎','Quantum drive'],wpn:['武器','Weapons'],radr:['雷达','Radar'],
 prox:['接近','Proximity'],hit:['受击','Impact'],misl:['导弹','Missile']
}
const phases={
 OFF:['未开启','Off'],IDLE:['待命','Idle'],ALIGNING:['对准中','Aligning'],TRAVELING:['进入量子','Traveling'],TRAVELLING:['进入量子','Traveling'],
 COOLDOWN:['冷却中','Cooldown'],SPOOLING:['蓄能中','Spooling'],CALIBRATING:['校准中','Calibrating'],READY:['就绪','Ready'],
 COMPLETE:['航段完成','Complete'],EXITING:['准备退出','Exiting'],EXIT:['退出','Exited'],INTERRUPTED:['中断','Interrupted'],
 CANCELED:['取消','Canceled'],CANCELLED:['取消','Canceled'],FAILED:['失败','Failed'],OBSTRUCTED:['航路受阻','Obstructed'],JAMMED:['受干扰','Jammed']
}
const roles={
 PILOT:['驾驶员','Pilot'],GUNNER:['炮手','Gunner'],CAPTAIN:['舰长','Captain'],CREW:['乘员','Crew'],PASSENGER:['乘客','Passenger'],
 ENGINEER:['工程师','Engineer'],TURRET:['炮手','Gunner'],CO_PILOT:['副驾驶','Co-pilot'],COPILOT:['副驾驶','Co-pilot']
}
const switches={
 gear:['起落架','Landing gear'],vtol:['垂直起降','VTOL'],door:['舱门','Doors'],doorLock:['舱门锁','Door lock']
}
const states={
 RETRACTING:['收起中','Retracting'],RETRACTED:['已收起','Retracted'],DEPLOYING:['放下中','Deploying'],DEPLOYED:['已放下','Deployed'],
 OPENING:['开启中','Opening'],OPENED:['已开启','Open'],CLOSING:['关闭中','Closing'],CLOSED:['已关闭','Closed'],
 LOCKED:['已锁','Locked'],UNLOCKED:['已解锁','Unlocked']
}
const parts={main:['主电','Main'],engine:['引擎','Engines'],weapon:['武器','Weapons'],shield:['护盾','Shields'],cooling:['散热','Cooling'],life:['生命维持','Life support'],gravity:['重力','Gravity'],sensors:['传感器','Sensors']}
const taps={gear:'起落架',door:'舱门',lock:'舱门锁',atc:'申请起降',dock:'对接',cargo:'货运',power:'电源',engine:'引擎',weapon:'武器',shield:'护盾',ready:'一键启动',lights:'灯光',mode:'模式',vtol:'垂直起降',coupled:'耦合',hud:'抬头显示',map:'星图',scan:'扫描',doorclose:'全关舱门',dooropen:'全开舱门',cabin:'舰内',panel:'切页',menu:'菜单',measure:'距离',decoy:'诱饵弹',noise:'噪声',salvmode:'打捞模式'}
const isKnown=x=>/^(MINOR|MAJOR)_(ON|FLASHING)$/.test(x)||x==='NOMINAL'
const inJump=q=>q==='TRAVELING'||q==='TRAVELLING'
const pct=x=>Number(x.toFixed(1))+'%'
const validPct=x=>Number.isFinite(x)&&x>=0&&x<=100
const finiteRatio=x=>Number.isFinite(x)&&x>=0&&x<=1
const seatState=c=>c.motion==='SEATED'?true:['ON_FOOT','EVA','STANDING'].includes(c.motion)?false:null
const frameKeys=['ship','flags','context','flight','defense','location','quantum']
function detector(zh,emit){
 const z=(a,b)=>zh?a:b,term=x=>x?(zh?x[0]:x[1]):''
 const label=(map,k)=>Object.hasOwn(map,k)?term(map[k]):''
 let prev={},lastSeat=null,lastRole='',aboard=false,lastSite='',lastShield,drop=-Infinity,hit=-Infinity,signals={},seenAt=0,ship='',jump='',previousQt={},progress=0,lastSeen=false
 function reset(){
  prev={};lastSeat=null;lastRole='';aboard=false;lastSite='';lastShield=undefined
  drop=hit=-Infinity;signals={};seenAt=0;ship='';jump='';previousQt={};progress=0;lastSeen=false
 }
 function observe(t,now){
  const put=(type,title,detail='',via='read')=>emit([t,type,title,detail,via])
  const c=now.context||{},old=prev.context||{}
  if(c.game&&c.game!=='IN_GAME'&&c.game!=='IN_WORLD'){reset();return}
  if(lastSeen&&t-seenAt>1800)reset()
  const f=now.flags||{},m=now.location?.map||{},at=now.location?.walkingArea
  const n=now.ship,shipName=n?(zh?n.nameZh||n.nameEn:n.nameEn):''
  const aboardNow=f.hasVehicle===true,seat=seatState(c)
  const role=label(roles,c.role)
  const place=m.place||m.site||m.city||m.region||m.body||m.system||''
  const site=[m.system,m.body,m.region,place].filter(Boolean).join('/')
  if(site&&site!==lastSite){
   const path=[...new Set([m.system?.toUpperCase(),m.body,m.region,zh?m.zh||place:place].filter(Boolean))].join('  ›  ')
   put('nav',lastSite?z('位置更新','Location changed'):z('当前位置','Location fix'),path)
   lastSite=site
  }
  if(aboardNow&&shipName&&shipName!==ship){
   if(ship){lastShield=undefined;signals={};previousQt={};progress=0;jump='';lastRole='';lastSeat=null;hit=drop=-Infinity;prev={}}
   put('seat',ship?z('切换舰船','Ship changed'):z('舰船信号','Ship detected'),shipName)
   ship=shipName
  }
  if(seat!==null&&seat!==lastSeat){
   if(seat)put('seat',lastSeat===null?z('已在座席','Already seated'):z('入座','Entered seat'),[shipName,role].filter(Boolean).join(' · '))
   else if(lastSeat)put('seat',z('离座','Left seat'),[ship,lastRole].filter(Boolean).join(' · '))
   lastSeat=seat
  }else if(seat&&lastRole&&role&&role!==lastRole)put('seat',z('席位变更','Role changed'),lastRole+' → '+role)
  if(seat&&role)lastRole=role
  if(aboardNow)aboard=true
  // Losing vehicle telemetry on standing up is normal. A public concourse or EVA gives a second cue.
  if(aboard&&f.hasVehicle===false&&seat===false&&(c.motion==='EVA'||at==='public')){
   put('seat',z('离舰迹象','Probable disembarkation'),[ship,c.motion==='EVA'?'EVA':z('进入公共区','Public area')].filter(Boolean).join(' · '),'calc')
   aboard=false;ship='';lastRole=''
  }
  if(!aboardNow){
   signals={};lastShield=undefined;hit=drop=-Infinity;previousQt={};progress=0;jump='';prev={};lastSeen=true;seenAt=t;return
  }
  for(const k in lamps){
   const v=c.lamps?.[k],was=signals[k]
   if(!isKnown(v)||v===was||(k==='misl'&&c.missileKnown===false))continue
   signals[k]=v
   const active=v!=='NOMINAL'
   if(!active&&!was)continue
   if(k==='hit'&&active)hit=t
   const category=k==='misl'?'missile':k==='hit'?'shield':'fault'
   const state=!active?z('解除','cleared'):was&&was!=='NOMINAL'?z('状态变化','changed'):was?z('亮起','on'):z('已亮','already on')
   const title=label(lamps,k)+z('告警',' warning ')+state
   const extra=(active?(v.startsWith('MAJOR')?z('主警告','Major'):z('注意','Minor'))+' · ':'')+k.toUpperCase()+' / '+v
   put(category,title,extra)
  }
  for(const k in parts){
   const a=old.power?.[k],b=c.power?.[k]
   if(prev.context&&typeof a==='boolean'&&typeof b==='boolean'&&a!==b)put('state',label(parts,k)+(b?z('供电',' powered'):z('断电',' power off')),z('电源状态','Power status'))
  }
  for(const k in switches){
   const a=label(states,old[k]),b=label(states,c[k])
   if(prev.context&&a&&b&&a!==b)put('state',label(switches,k)+' · '+b,a+' → '+b)
  }
  const d=now.defense||{},value=d.shield,prior=lastShield
  const supplied=f.shieldPowered!==false&&c.power?.shield!==false&&c.power?.main!==false
  const faces=d.faces||[],oldFaces=prev.defense?.faces||[]
  if(validPct(value)&&validPct(prior)&&value<prior){
   const delta=prior-value,depleted=value===0
   if(depleted||t-drop>=850||delta>=10){
    const likely=t-hit<500&&supplied
    const title=depleted?z('护盾归零','Shields depleted'):z('护盾下降','Shield loss')
    put('shield',title,pct(prior)+' → '+pct(value)+(supplied?'':z(' · 已断电',' · Power off')))
    if(likely&&t-drop>=850)put('shield',z('疑似护盾受击','Possible shield hit'),z('受击灯与盾值下降相邻','Impact signal near shield loss'),'calc')
    drop=t
   }
  }
  if(faces.length===oldFaces.length)for(let i=0;i<faces.length;i++){
   if(validPct(oldFaces[i])&&oldFaces[i]>0&&faces[i]===0&&value!==0)put('shield',z('盾面归零','Shield face depleted'),'#'+(i+1)+' · '+pct(oldFaces[i])+' → 0%')
  }
  if(validPct(value))lastShield=value
  else lastShield=undefined
  const q=now.quantum||{},was=previousQt
  if(q.dest&&q.dest!==jump){
   put('qt',z('量子目标','Jump target'),q.dest)
   jump=q.dest;progress=0
  }
  const phase=label(phases,q.state)
  if(phase&&q.state!==was.state){
   const ended=inJump(was.state)&&!inJump(q.state)
   if(ended)put('qt',z('退出量子','Quantum exit'),jump||'')
   if(was.state||!['OFF','IDLE'].includes(q.state))put('qt',z('量子 · ','QT · ')+phase,jump||'')
   progress=0
   if(['OFF','IDLE'].includes(q.state)&&!q.dest)jump=''
  }
  for(const k of ['spool','calibration']){
   const a=was[k],b=q[k]
   if(!finiteRatio(b)||!b||inJump(q.state))continue
   const name=k==='spool'?z('蓄能','Spool'):z('校准','Calibration')
   if(!a||b>=1&&a<1)put('qt',name+(b>=1?z('完成',' complete'):a===0?z('开始',' started'):z('中',' active')),pct(b*100))
  }
  if(inJump(q.state)&&finiteRatio(q.travelProgress)&&!q.leg?.held){
   const mark=[1,.96,.90,.75,.50,.25].find(n=>q.travelProgress>=n&&progress<n)
   if(mark){
    const distance=Number.isFinite(q.remainingM)?Math.round(q.remainingM/1000)+' km':''
    put('qt',z('量子进度 ','Jump progress ')+pct(q.travelProgress*100),[q.leg?.partial?z('部分航段','Partial leg'):jump,distance].filter(Boolean).join(' · '),'calc')
   }
   progress=Math.max(progress,q.travelProgress)
  }
  previousQt=q;prev=now;lastSeen=true;seenAt=t
 }
 function tap(t,track,p){
  const k=p.key
  emit([t,'touch',zh&&Object.hasOwn(taps,k)?taps[k]:k.toUpperCase(),track===0?z('手机','Phone'):z('副屏','External display'),'tap'])
 }
 return {reset,observe,tap}
}
// Index lazily. Every call examines a bounded number of ten-second windows and yields to the app.
function pages(archive,zh){
 let first=0,rows=[],running=false,model={},known=false
 const {info}=archive
 const keys=new Set(frameKeys)
 const append=row=>{if(rows.length<4000)rows.push(row)}
 const detect=detector(zh,append)
 async function scan(start){
  if(running||start!==first||start<0||start>=info.starts.length)throw Error('order')
  running=true
  const limit=Math.min(info.starts.length,start+25)
  rows=[]
  try{
   for(;first<limit;first++){
    const list=await archive.get(first)
    if(list.some(row=>row[1]==='j')){
     detect.reset();known=false
     append([list[0][0],'clip',zh?'片段衔接':'Clip boundary','','note'])
    }
    for(const row of list){
     const [t,kind,n]=row
     if(kind==='p'){detect.tap(t,n,row[3]);continue}
     if(kind==='z'){
      if(known)append([t,'clip',zh?'遥测中断':'Instrument gap','','note'])
      detect.reset();known=false;model={};continue
     }
     if(kind==='k'){
      model={}
      for(let j=5;j<row.length;j++)if(keys.has(info.keys[j-5]))model[info.keys[j-5]]=row[j]
     }else if(kind==='d'){
      model={...model}
      for(let j=3;j<row.length;j+=2)if(keys.has(info.keys[row[j]]))model[info.keys[row[j]]]=row[j+1]
     }else continue
     if(n){known=true;detect.observe(t,model)}
     else{known=false;detect.reset()}
    }
    if(rows.length>3000){first++;break}
    if(first%3===2)await new Promise(resolve=>setImmediate(resolve))
   }
   return {next:first<info.starts.length?first:null,rows,truncated:rows.length>=4000}
  }finally{running=false}
 }
 return scan
}
module.exports={detector,pages}
