import layout from '../deck-model.js'
import desk from '../voice-home.cjs'
import command from '../voice-commands.cjs'
const names={'desk.dock':desk.dockTopics,'desk.topic':desk.topics,'desk.learn':desk.platforms,'desk.find':desk.switches,'desk.page':desk.pages,'desk.switch':desk.switches,'desk.event':desk.events}
const titles={'tour.play':['登舰导览','Boarding tour'],'film.play':['简报回放','Briefing replay'],'site.ships':['站点售船','Ships by location'],'site.parts':['站点配件','Parts by location'],'map.place':['星图定位','Star map lookup'],'ship.price':['船价与售点','Ship prices'],'ship.weapons':['出厂武器','Stock weapons'],'desk.seek':['回放定位','Seek replay'],'desk.skin':['切换主题','Theme'],'desk.number':['调整数值','Level'],'desk.event':['航行事件','Events'],'desk.record':['录制','Recording'],'desk.replay':['回放','Replay'],'desk.switch':['更改设置','Settings'],'map.open':['打开星图','Open map'],'map.close':['关闭星图','Close map'],'panel':['切换面板','Panel'],'panel.cargo':['货运总览','Cargo'],'panel.mining':['采矿','Mining'],'cargo.open':['配载舱图','Stowage'],'medical.open':['医疗舱','Medical'],'medical.range':['医疗范围','Medical range'],'panel.salvage':['打捞','Salvage'],'ship.open':['舱位图','Deck plan'],'ship.floor':['舰内换层','Deck selection'],'replay':['重播简报','Replay film']}
export function operation(key,z){
 const [id,arg]=String(key).split(':'),lang=z(0,1)
 const topic=names[id]?.[arg]?.[lang]?.split('|')[0]
 if(topic)return id==='desk.learn'||id==='desk.topic'?topic+z('教程',' guide'):id==='desk.find'?topic+z('在哪里',' location'):topic
 return titles[id]?.[lang]||layout.labels[id]?.[z('zh','en')]||command.vocabulary[id]?.[lang]?.split('|')[0]||z('其他已受理操作','Other accepted actions')
}
const rank=m=>[...m].sort((a,b)=>b[1]-a[1])
export function totals(rows){
 const ships=new Map(),hits=new Map(),features=new Map(),questions=new Map(),kinds=new Map()
 const inc=(m,k,n=1)=>m.set(k,(m.get(k)||0)+n)
 for(const row of rows){
  for(const ship of row.fleet||row.ships||[])if(ship.ms>0)inc(ships,ship.label,ship.ms)
  for(const u of row.usage||[]){
   if(u.question)inc(questions,u.key)
   if(u.source==='ask')continue
   inc(hits,u.source);inc(features,u.key)
   if(u.source==='speech'||u.source==='desk')inc(kinds,u.state)
  }
 }
 return {ships:rank(ships),features:rank(features),questions:rank(questions),hits:Object.fromEntries(hits),kinds:Object.fromEntries(kinds)}
}
export function usageSummary({z,rows,root,list,block,el}){
 const {ships,hits,questions,kinds,features}=totals(rows)
 const group=block(z('操作来源','Controls'),'fl-numbers'),grid=el('div')
 const unit=z(' 次','')
 for(const [t,n]of [[z('手机仪表盘','Phone'),hits.phone],[z('副屏','Display'),hits.display],[z('实体控制台','Deck'),hits.deck],[z('伊森语音','Voice'),(hits.speech||0)+(hits.desk||0)]]){
  const item=el('div');item.append(el('span',t),el('b',String(n||0)+unit));grid.append(item)
 }
 group.append(grid,el('p',z('语音操作中　页面与本机操作 ','Voice · Views and desktop ')+(kinds.opened||0)+z('　游戏已受理待确认 ','   Accepted ')+(kinds.sent||0)+z('　状态已确认 ','   State confirmed ')+(kinds.confirmed||0)))
 root.append(group)
 const count=items=>items.map(([k,v])=>[operation(k,z),v+unit])
 const cols=el('div',null,'fa-columns')
 cols.append(list(z('常用功能','Frequent actions'),[z('功能','Action'),z('已受理','Accepted')],count(features)),list(z('常用舰船','Ships used'),[z('舰船','Model'),z('在舰时长','Aboard')],ships.map(([ship,n])=>[ship,[Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(i=>String(i).padStart(2,'0')).join(':')])))
 root.append(cols)
 if(questions.length)root.append(list(z('常问的问题','Frequent questions'),[z('主题','Topic'),z('查询次数','Queries')],count(questions)))
 root.append(el('p',z('仅统计连接期间已受理的操作。同一条语音从受理到状态确认只计一次。仅唤醒、重复或失败不计。旧版未记录的操作无法补算。','Only accepted controls during the session count. Acknowledged commands count once, excluding wake words, duplicates and failed requests. Older reports have no usage data.'),'fa-caption'))
}
