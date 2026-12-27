'use strict'
// One data representation for the app, the text export and every themed sheet.
// Normalize contract display titles from older telemetry without rewriting the archive.
const titleOf=v=>typeof v==='string'?v.replace(/史[坦丹]顿/g,'斯坦顿').replace(/史[坦丹]頓/g,'斯坦頓'):''
function report(rows,config,cn){
 const z=(a,b)=>cn?a:b
 const sum=k=>rows.reduce((a,b)=>a+b[k],0)
 const money=k=>rows.reduce((a,b)=>a+BigInt(b[k]),0n)
 const cash=x=>(x>0n?'+':'')+BigInt(x).toLocaleString('en-US')
 const hours=ms=>{if(!Number.isFinite(ms)||ms<0)return '—';const v=Math.round(ms/1000);return [Math.floor(v/3600),Math.floor(v/60)%60,v%60].map(n=>String(n).padStart(2,'0')).join(':')}
 const date=(n,short=false)=>{const d=new Date(n),fmt=v=>String(v).padStart(2,'0');return (short?'':d.getFullYear()+'-')+fmt(d.getMonth()+1)+'-'+fmt(d.getDate())+' '+fmt(d.getHours())+':'+fmt(d.getMinutes())}
 const speed=n=>!Number.isFinite(n)?'—':config.mach?'≈ '+(n/3.6/340.3).toLocaleString('en-US',{maximumFractionDigits:3})+' Mach':n.toLocaleString('en-US',{maximumFractionDigits:1})+' km/h'
 const km=n=>!Number.isFinite(n)?'—':n<1000?Math.round(n)+' m':(n/1000).toLocaleString('en-US',{maximumFractionDigits:n<1000000?2:0})+' km'
 const distance=n=>config.gm&&Number.isFinite(n)?(n>0&&n<1e6?'<0.001':(n/1e9).toLocaleString('en-US',{maximumFractionDigits:3}))+' GM':km(n)
 const ratio=n=>!Number.isFinite(n)?'—':(n*100).toLocaleString('en-US',{maximumFractionDigits:2})+'%'
 const known=key=>rows.some(r=>r[key])
 const complete=rows.reduce((v,r)=>v+r.contracts.filter(c=>c.status==='completed').length,0)
 const num=rows.reduce((v,r)=>v+r.contracts.length,0)
 const moneyValue=x=>typeof x==='string'&&/^-?\d{1,21}$/.test(x)?BigInt(x).toLocaleString('en-US'):'—'
 const hide=config.hideBalance===true
 const newest=rows[0]
 const wallet=hide?null:{start:moneyValue(newest.opening),last:moneyValue(newest.latest),time:newest.latestAt?date(newest.latestAt,true):'—',multiple:rows.length>1,live:newest.live===true}
 const balances=hide?[]:rows.map(r=>[date(r.start),moneyValue(r.opening),moneyValue(r.latest),r.offline!=null?cash(r.offline):'—',r.unobserved!=null?cash(r.unobserved):'—'])
 const incoming=money('earned'),outgoing=money('spent')
 const net=known('moneySeen')?cash(incoming+outgoing):'—'
 const walking=known('walkSeen')
 const averages=['health','hunger','thirst','oxygen'].map((key,i)=>{
  let weighted=0,duration=0
  for(const row of rows){
   const record=row.vitals?.[key]
   if(record?.ms>0&&Number.isFinite(record.sum)){weighted+=record.sum;duration+=record.ms}
  }
  return [z(['平均生命','平均饱食','平均水分','平均血氧'][i],['Avg health','Avg nutrition','Avg hydration','Avg oxygen'][i]),duration?ratio(weighted/duration/100):'—',duration?weighted/duration:null]
 })
 const metrics=[
  [z('游戏时长','In game'),hours(sum('play'))],
  [z('净变化','Net change'),net,'aUEC'],
  [z('常规航程','Flight distance'),known('speedSeen')?km(sum('air')):'—'],
  [z('量子航程','Quantum legs'),known('qtSeen')?distance(sum('quantum')):'—'],
  [z('跟踪合约','Tracked'),String(num)],
  [z('确认完成','Confirmed'),String(complete)],
  [z('起飞　降落','Takeoff / land'),known('groundSeen')?sum('takeoffs')+' / '+sum('landings'):'—'],
  [z('死亡','Deaths'),String(sum('deaths'))],
  [z('更换船型','Hull switches'),String(sum('changes'))]
 ]
 let qt=sum('quantum'),air=sum('air'),recorded=sum('cruise')
 const maxSpeed=rows.reduce((v,r)=>Math.max(v,r.max),0)
 const avgSpeed=[z('平均时速','Average speed'),recorded?speed(3600*air/recorded):'—']
 if(recorded)metrics.push(avgSpeed)
 const ships=new Map(),builds=new Set()
 const consumption=()=>({scu:null,unknown:null})
 const aggregate={h:consumption(),q:consumption()}
 for(const r of rows)for(const s of r.ships){
  if(!ships.has(s.key))ships.set(s.key,{label:s.label,q:consumption(),h:consumption(),ms:0,air:0,qt:0})
  const v=ships.get(s.key)
  for(const k of ['ms','air','qt'])if(s[k]!=null)v[k]+=s[k]
  // Convert *before* grouping, even for the same ship. A balance patch can resize its tanks.
  for(const k of ['h','q']){
   if(!Number.isFinite(s[k])||s[k]<0)continue
   const capacity=s.tank?.[k]
   const valid=Number.isFinite(capacity)&&capacity>0
   if(valid&&s.tank.build)builds.add(s.tank.build)
   for(const dest of [v[k],aggregate[k]]){
    if(valid)dest.scu+=s[k]*capacity
    else if(dest===v[k])dest.unknown+=s[k]
    else dest.unknown=true
   }
  }
 }
 const fleet=[...ships.values()].sort((a,b)=>b.ms-a.ms)
 const concise=n=>n>0&&n<.001?'<0.001':n.toLocaleString('en-US',{maximumFractionDigits:3})
 const volume=x=>'≈ '+concise(x)+' SCU'
 const usage=k=>{
  const {scu,unknown}=aggregate[k]
  if(scu==null)return unknown?z('见船型明细','See fleet'):'—'
  return volume(scu)+(unknown?' *':'')
 }
 const perTank=({scu,unknown})=>[scu!=null?volume(scu):'',unknown!=null?'≈ '+concise(unknown)+z(' 箱',' tanks'):''].filter(Boolean).join(' + ')||'—'
 const paid=rows.reduce((v,r)=>v+r.transactions.filter(tx=>Number.isInteger(tx.to)).reduce((w,tx)=>w+BigInt(tx.delta),0n),0n)
 const details=[
  ...averages.map(([name,pct])=>[name,pct]),
  ...(wallet?[[z('登录余额','Opening balance'),wallet.start+(wallet.start==='—'?'':' aUEC')],
   [z('最近余额','Last balance'),wallet.last+(wallet.last==='—'?'':' aUEC')],
   [z('余额核对时间','Balance checked'),wallet.time],
   [z('与上次离线前相比','Between logins'),newest.offline!=null?cash(newest.offline)+' aUEC':'—'],
   [z('掉线期间变化','While disconnected'),newest.unobserved!=null&&newest.breaks?cash(newest.unobserved)+' aUEC':'—']]:[]),
  [z('入账','Deposits'),known('moneySeen')?cash(incoming)+' aUEC':'—'],
  [z('支出','Spending'),known('moneySeen')?cash(outgoing)+' aUEC':'—'],
  [z('已核对报酬','Assigned rewards'),paid>0n?cash(paid)+' aUEC':'—'],
  [z('空中时间','Airborne'),known('groundSeen')?hours(sum('fly')):'—'],
  [z('总航程','Total distance'),known('speedSeen')||known('qtSeen')?distance(air+qt):'—'],
  avgSpeed,
  [z('最高时速','Peak speed'),known('speedSeen')?speed(maxSpeed*3.6):'—'],
  metrics[3],
  [z('步行状态时长','On foot'),walking?hours(sum('walk')):'—'],
  [z('累计氢耗','Hydrogen used'),usage('h')],
  [z('累计量子油耗','Quantum fuel used'),usage('q')],
  [z('船型数','Hull types'),String(fleet.length)]
 ]
 const labels={downed:z('人物倒地','Incapacitated'),respawn:z('人物重生','Respawn'),takeoff:z('起飞','Takeoff'),land:z('降落','Landing'),dead:z('死亡','Death'),ship:z('更换船型','Hull switch'),resume:z('数据恢复','Resumed')}
 const signalNames={misl:z('导弹','Missile'),hit:z('受击','Impact'),prox:z('接近','Proximity'),radr:z('雷达','Radar'),pwr:z('电源','Power'),thr:z('推进','Thrusters'),wpn:z('武器','Weapons'),shld:z('护盾','Shield'),qdrv:z('量子引擎','Quantum drive'),cool:z('冷却','Cooling')}
 const eventsBy=[],eventCounts={all:0,alerts:0,person:0,damage:0,systems:0,travel:0}
 function describe(e){
  const category=e.kind==='signal'||e.kind==='face'?'alerts':['thirst','hunger','respawn','downed','pilot','dead'].includes(e.kind)?'person':['shield','hull'].includes(e.kind)?'damage':['mainPower','shieldsPower','gear'].includes(e.kind)?'systems':'travel'
  eventsBy.push(category);eventCounts.all++;eventCounts[category]++
  if(e.kind==='hunger'||e.kind==='thirst'){
   return (e.kind==='hunger'?z('饱食低于 20%','Nutrition below 20%'):z('水分低于 20%','Hydration below 20%'))+z('　最低 ',' · min ')+(Math.floor(e.min*10)/10)+'%'+(e.recovered?'':z('　未见恢复',' · end unknown'))
  }
  if(e.kind==='signal'){
   const noun=signalNames[e.signal]||z('仪表','System')
   if(e.level===0)return noun+z('告警解除',' warning clear')
   const note=e.prior===null?z('　首次观测',' · active on first sample'):e.prior?z('　级别变化',' · changed'):''
   const severity=e.level===2?z('严重','Major'):z('注意','Minor')
   if(e.signal==='misl')return z('导弹来袭','Incoming missile')+note+'  /  '+severity
   return noun+z('告警',' warning')+note+'  /  '+severity
  }
  if(['pilot','shield','hull'].includes(e.kind)){
   const field=e.kind==='pilot'?z('人物生命','Health'):e.kind==='shield'?z('护盾','Shields'):z('船体','Hull')
   return field+(e.to===0?z('归零',' depleted'):e.to<e.from?z('下降',' loss'):z('恢复',' recovery'))+'  '+e.from+'% → '+e.to+'%'+(e.power==='off'?z('　断电',' · offline'):'')
  }
  if(e.kind==='face')return z('盾面归零','Shield face depleted')+'  #'+e.index
  if(e.kind==='jump')return e.initial?z('连接时已在量子航行','Quantum travel already active'):e.value?z('进入量子航行','Quantum jump started'):z('退出量子航行','Quantum jump ended')
  if(e.kind==='gear')return e.value?z('起落架已放下','Gear down'):z('起落架已收起','Gear up')
  if(e.kind==='mainPower'||e.kind==='shieldsPower')return (e.kind==='mainPower'?z('主电源','Power'):z('护盾','Shields'))+(e.value?z('开启',' on'):z('关闭',' off'))
  if(e.kind==='exit')return z('离座步行','On foot')
  if(e.kind==='board')return z('进入舰船','Boarded')
  return labels[e.kind]||'—'
 }
 const notes=[
  ...(wallet?[z('余额按所选记录中最近一次连接显示　登录差额和掉线期间的变化不计作本次收支','Balances show the latest selected session. Changes between logins or across gaps are excluded from income.')]:[]),
  z('合约按跟踪段统计　完成与报酬由玩家核对　余额变动包含转账和消费','Each tracked interval counts once. Rewards and completion are user-confirmed. Balance changes include transfers.'),
  z('航程为观测估算　均速和峰值不含量子航行　换船型不代表炸船','Distances are estimates. Speeds exclude quantum travel. Hull changes do not indicate destruction.'),
  z('油耗估算按各船油表下降量乘以当时的油箱容量　仅计连续采样　加油不抵扣','Fuel estimates use each recorded tank size and consecutive gauge drops. Refills do not offset use.'),
  ...(builds.size?[z('油箱资料　','Tank reference   ')+'Star Citizen Wiki  '+[...builds].join(' / ')]:[]),
  ...((aggregate.q.unknown||aggregate.h.unknown)?[z('缺容量的记录按船型单列箱数　带 * 的总量仅含容量已知的部分','Unknown capacities appear as tank fractions per hull. * Totals cover known capacities only.')]:[]),
  ...(config.mach?[z('参考马赫按地球标准海平面音速 340.3 m/s 换算　未测当地音速','Reference Mach uses Earth sea-level sound speed 340.3 m/s, independent of local atmosphere.')]:[]),
  z('仅统计收到数据的时段　缺少数据用横线表示','Only observed intervals count. Dashes indicate unavailable data.')
 ]
 if(averages.some(row=>row[2]!=null))notes.push(z('人物均值按有效观测时长加权　生命下降无法判断伤级或部位　食物和水分低于 20% 记为红区','Time-weighted vitals. Health loss does not identify injury tier or location. Food and water below 20% are marked low.'))
 if(eventCounts.alerts)notes.push(z('导弹事件取自来袭告警灯　不代表精确锁定时刻　雷达状态单独记录','Missile warnings are incoming alerts, not timestamps of target lock. Radar is logged separately.'))
 if(rows.some(r=>r.truncated))notes.unshift(z('部分明细超出单次记录上限','Some itemized events exceeded the per-session limit.'))
 if(sum('breaks'))notes.unshift(z('共 '+sum('breaks')+' 处数据中断　间隔未计入',sum('breaks')+' gaps excluded.'))
 const missions=[],credits=[],events=[],vessels=[],sessions=[]
 for(const r of rows){
  const d=v=>date(v,true)
  const funds=new Map()
  for(const tx of r.transactions)if(Number.isInteger(tx.to))funds.set(tx.to,(funds.get(tx.to)||0n)+BigInt(tx.delta))
  const desc=(id)=>titleOf(r.contracts[id]?.title)||z('未命名合约','Untitled')
  sessions.push([date(r.start),hours(r.play),r.moneySeen?cash(BigInt(r.earned)+BigInt(r.spent))+' aUEC':'—',r.live?z('进行中','Live'):d(r.end)])
  for(const [i,c]of r.contracts.entries()){
   const status=c.status==='completed'?z('已完成','Completed'):c.status==='failed'?z('未完成','Incomplete'):c.ongoing&&r.live?z('跟踪中','Tracking'):z('待核对','Unverified')
   missions.push([d(c.at),desc(i),hours(c.ms),c.total?c.completed+'/'+c.total:'—',funds.has(i)?cash(funds.get(i)):'—',status])
  }
  for(const tx of r.transactions)credits.push([d(tx.at),cash(BigInt(tx.delta))+' aUEC',tx.to!=null?desc(tx.to):BigInt(tx.delta)>0n?z('未归类','Unassigned'):z('支出','Spent')])
  const stamp=t=>d(t)+':'+String(new Date(t).getSeconds()).padStart(2,'0')
  for(const e of [...r.events].sort((a,b)=>a.at-b.at)){
   const until=e.end>=e.at+1000?' – '+(new Date(e.end).toDateString()===new Date(e.at).toDateString()?stamp(e.end).slice(-8):stamp(e.end)):''
   events.push([stamp(e.at)+until,describe(e),e.label||'—'])
  }
 }
 for(const v of fleet)vessels.push([v.label,hours(v.ms),distance(v.air+v.qt),perTank(v.h),perTank(v.q)])
 const groups=[
  [z('航行与收支','Flight & balance'),details],
  [z('合约　时间　任务　跟踪时长　目标　报酬　结果','Contracts   Time / name / tracked / objectives / reward / status'),missions],
  [z('账目　时间　余额变动　归属','Ledger   Time / balance change / assignment'),credits],
  [z('舰船　船型　使用时长　航程　氢耗　量子油耗','Fleet   Hull / duration / distance / H₂ / Q fuel'),vessels],
  [z('航行事件','Flight events'),events]
 ]
 if(balances.length>1)groups.push([z('账户　连接日期　登录余额　最近余额　登录差额　断线变化','Account   Start / opening / latest / login gap / offline'),balances])
 if(rows.length>1)groups.push([z('各次连接','Connections'),sessions])
 const span=date(rows.at(-1).start)+'   —   '+date(rows[0].end)
 return {cn,nickname:config.nickname||'',span,averages,wallet,balances,eventsBy,eventCounts,metrics,details,missions,credits,events,vessels,sessions,groups,notes,complete,num,
 title:z('飞行报告','Flight report'),summary:rows.length+' '+z('次连接',rows.length===1?'session':'sessions'),hull:fleet.length?fleet.slice(0,2).map(s=>s.label).join('   /   ')+(fleet.length>2?z('　等 '+fleet.length+' 型','   +'+(fleet.length-2)):''):z('未检测到舰船','No ships observed')}
}
function lines(r,full){
 const out=['STAR LATITUDE　/　'+r.title+'　 '+r.summary,r.span,r.hull,...(r.wallet?[r.cn?'最近一次连接　登录余额 '+r.wallet.start+'　最近余额 '+r.wallet.last+' aUEC　核对于 '+r.wallet.time:'Latest session   Opening '+r.wallet.start+'   Last '+r.wallet.last+' aUEC   Checked '+r.wallet.time]:[]),'',...r.metrics.map(row=>row.join('　')),...(!full?r.averages.map(([k,v])=>k+'　'+v):[])]
 if(r.fortune)out.splice(1,0,[r.cn?'今日航签':'Daily draw',r.fortune.day,r.fortune.rank,r.fortune.title,r.fortune.line].join('   '))
 if(r.nickname)out.splice(1,0,(r.cn?'飞行员　':'Pilot   ')+r.nickname)
 if(full)for(const [head,parts] of r.groups)if(parts.length)out.push('',head,...parts.map(row=>row.join('　')))
 out.push('',...(full?r.notes:r.notes.filter(n=>!n.includes('km/h')&&!/油耗|油箱|步行|Fuel|walking|pace/i.test(n))))
 return out.join('\r\n')
}
module.exports={report,lines,titleOf}
