// Names are matched against the same local, public ship catalogue as the instrument.
// Preserve unknown names and the player's chosen signature as entered.
import ships from '../../../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs'
const normalize=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 .replace(/mk(iv|iii|ii|i|v)(?=[a-z]|$)/g,(_,n)=>'mk'+({iv:4,iii:3,ii:2,i:1,v:5})[n])
let index
export function hullName(ship,z){
 if(!index){
  index=new Map()
  // Match the telemetry profile's variant spellings. Only use a shortened
  // name when the local catalogue identifies a single model.
  const aliases={c2hercules:['starlifterc2','herculesc2','c2'],m2hercules:['starlifterm2','herculesm2','m2'],a2hercules:['starliftera2','herculesa2','a2'],
   mercury:['mercurystarrunner','msr'],'890jump':['890j'],auroramk2:['aurora2'],cutlassblack:['cutlass'],gladius:['gladiusbase'],guardian:['guardianbase'],constellationmk4andromeda:['constellation']}
  const add=(key,row)=>{if(key)index.set(key,index.has(key)&&index.get(key)!==row?null:row)}
  for(const row of ships){
   const n=normalize(row.name)
   for(const name of [n,normalize(row.nameZh),n.replace(/mk[1-5]/g,''),...(aliases[n]||[])]){
    if(!name)continue
    for(const prefix of ['',row.code,normalize(row.manufacturer)])add(prefix+name,row)
   }
  }
 }
 const label=ship?.label||''
 const item=index.get(normalize(ship?.key))||index.get(normalize(label))||index.get(normalize(label.replace(/^(?:Drake|Aegis|RSI|Anvil|Origin|Crusader|MISC|Argo)\s+/i,'')))
 return item?z(item.nameZh||item.name,item.name):label
}
export function chartLocale(z,dual){
 return dual?(a,b)=>typeof a==='string'&&typeof b==='string'&&a!==b?a+'  /  '+b:z(a,b):z
}
const pad=v=>String(v).padStart(2,'0')
const date=x=>{const d=new Date(x);return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())}
const clock=x=>{const d=new Date(x);return pad(d.getHours())+':'+pad(d.getMinutes())}
export function chartLayout({portrait,dual,journal,fortune}){
 const head=portrait?229:91,footer=portrait?1920:684+(dual?44:0)+(journal?dual?100:82:0)+(fortune?dual?104:76:0)
 // Give the orbital plot all space not occupied by optional journal and draw.
 const mapEnd=portrait?footer-532-(journal?178:0)-(fortune?211:0):511
 return {portrait,dual,journal,fortune,head,mapEnd,width:portrait?1080:1180,height:footer}
}
export function header(brush,layout,z,visits,systems,spots,[ink,dim,accent]){
 const {portrait:p,dual,width:w,head}=layout,{label,line}=brush
 const first=date(visits[0].at),last=date(visits.at(-1).end),end=last===first?first:first+'  —  '+last
 const counts=z(systems+' 个星系    /    '+spots+' 个地点    /    '+visits.length+' 段记录',
  systems+(systems===1?' system':' systems')+'    /    '+spots+(spots===1?' place':' places')+'    /    '+visits.length+(visits.length===1?' visit':' visits'))
 const brand=z('星纬','STAR LATITUDE'),title=z('航程回顾','Journey')
 if(p){
  label(brand,151,81,31,accent,675,'left',470)
  label(title,150,136,dual?35:42,ink,660,'left',462)
  label(end,w-54,82,28,ink,620,'right',389)
  label(counts,54,202,dual?23:27,dim,545,'left',w-108)
 }else{
  label(brand,105,42,18,ink,660,'left',242)
  label(title,105,68,16,dim,560)
  label(end,w-40,42,20,ink,600,'right')
  label(counts,w-40,68,16,dim,520,'right',dual?646:415)
 }
 line(p?54:39,head,w-(p?54:39),head,dim+'3b')
}
export function footer(ctx,brush,layout,z,visits,v,from,i,frac,options,info){
 const {portrait:p,dual,width:w,height:h,mapEnd:y,journal,fortune}=layout
 const {line,label,dot}=brush
 const {ink,dim,accent,fire,shades,hulls,tint,fleet,category,system}=info
 const margin=p?54:39,end=w-margin,span=end-margin
 const now=date(v.at)+'   '+clock(v.at),nick=options.signature?.name()
 const id=v.ship?.key
 const ship=from?hulls.get(id)||z('未记录船型','Ship unknown'):i===0?z('记录起点','First stop'):z('新记录段','New segment')
 const where=(a,cn)=>cn?(a.zh||a.name):a.name
 const route=cn=>from?where(from,cn)+'   →   '+where(v,cn):where(v,cn)
 const main=dual||z(true,false)
 line(margin,y,end,y,dim+'42')
 line(margin,y,margin+Math.min(1,(i+frac)/visits.length)*span,y,accent,p?5:3)
 if(nick)label(z('飞行员  ','Pilot  ')+nick,p?end:334,p?135:42,p?26:20,ink,600,p?'right':'left',p?385:480)
 label(system+'   /   '+category,margin,y+(p?58:36),p?27:17,accent,600,'left',p?610:757)
 label(now,end,y+(p?58:37),p?26:19,ink,600,'right')
 label(route(main),margin,y+(p?137:76),p?(dual?46:51):30,ink,670,'left',p?span:750)
 if(dual)label(route(false),margin,y+(p?185:108),p?33:23,dim,565,'left',p?span:750)
 if(p){
  label(z('航程进度','Journey progress'),margin,y+254,26,dim,530)
  label((i+1)+'  /  '+visits.length,end,y+254,29,ink,660,'right')
  line(margin,y+301,margin+43,y+301,tint,6)
  label(ship,margin+65,y+311,34,tint,645,'left',span-65)
 }else{
  ctx.save();ctx.font=brush.font(dual?21:24,650)
  dot(end-17-Math.min(ctx.measureText(ship).width,293),y+67,6.6,tint)
  ctx.restore()
  label(ship,end,y+75,dual?21:24,tint,650,'right',293)
 }
 let offset=y+(p?351:dual?136:97)
 const events=options.events
 if(journal){
  line(margin,offset,end,offset,dim+'44')
  const group=events.by.get(i)||[]
  const pos=Math.max(0,Math.min(1,(frac-.81)/.19))*group.length
  const e=group[Math.min(group.length-1,Math.floor(pos))]
  const hasTotals=!!events.totals.length
  if(e){
   ctx.save()
   const time=Math.min(1,Math.max(0,(frac-.74)/.075)),glide=1-(1-time)**3*(1+3*time)
   ctx.translate(10*(1-glide),0);ctx.globalAlpha=glide
   label(e.time+'    /    '+e.type,margin,offset+(p?50:dual?35:29),p?25:17,accent,570,'left',p?span:hasTotals?710:span)
   label(e.title,margin,offset+(p?103:dual?76:62),p?31:22,ink,615,'left',p?(e.delta?580:span):hasTotals?498:e.delta?735:span)
   if(e.delta)label(e.delta,p||!hasTotals?end:769,offset+(p?103:dual?76:62),p?29:22,e.delta.startsWith('-')?fire:accent,650,'right',p?371:hasTotals?220:338)
   ctx.restore()
  }else{
   const count=events.shown.length
   const summary=z('已选 '+count+' 条事件',count+(count===1?' selected event':' selected events'))
   if(count){
    label(z('航程纪事','Journey log'),margin,offset+(p?50:dual?35:29),p?25:17,accent,590)
    label(summary,margin,offset+(p?103:dual?76:62),p?31:22,ink,615,'left',p?span:700)
   }else label(z('区间汇总','Trip summary'),margin,offset+(p?76:51),p?31:20,dim,580)
  }
  if(hasTotals&&!p)line(786,offset+15,786,offset+(dual?82:64),dim+'50')
  events.totals.forEach((v,n)=>label(v,p&&n===0?margin:end,offset+(p?148:events.totals.length===1?49:33+n*30),p?22:17,ink,560,p&&n===0?'left':'right',p?469:345))
  offset+=p?178:dual?100:82
 }
 if(fortune){
  line(margin,offset,end,offset,dim+'44')
  const {rank,title,line:quip,day}=fortune,other=options.fortuneEn
  if(p){
   label(z('今日航签','Daily draw')+'    /    '+rank+(dual&&other?'  '+other.rank:''),margin,offset+46,25,accent,625,'left',706)
   label(day,end,offset+46,25,dim,530,'right')
   label(dual&&other?title+'    /    '+other.title:title,margin,offset+97,33,ink,670,'left',span)
   label(quip,margin,offset+(dual?141:157),dual?25:30,ink,535,'left',span)
   if(dual&&other)label(other.line,margin,offset+181,24,dim,520,'left',span)
  }else{
   label(z('今日航签','Daily draw'),margin,offset+30,18,accent,620,'left',202)
   label(rank+(dual&&other?' / '+other.rank:''),margin,offset+56,18,ink,620,'left',202)
   if(dual)label(day,margin,offset+85,16,dim,500,'left',193)
   label(dual&&other?title+'  /  '+other.title:title,260,offset+30,21,ink,650,'left',881)
   label(quip,260,offset+58,19,ink,510,'left',881)
   if(dual&&other)label(other.line,260,offset+86,18,dim,500,'left',881)
  }
 }
 const base=h-(p?181:76)
 line(margin,base,end,base,dim+'44')
 const ordered=[...shades]
 if(ordered.length>4)ordered.sort(([a],[b])=>Number(b===id)-Number(a===id))
 // A single route colour is already named with the current leg. Reserve
 // the key for the map symbols instead of repeating the ship immediately.
 const symbols=ordered.length<=1&&(!ordered.length||from)
 if(symbols){
  const legend=['□ '+z('空间站','Station'),'△ '+z('地面站','Outpost'),'○ '+z('城市或天体','City or body')].join('     ')
  label(legend,margin,base+(p?57:43),p?26:17,dim,560,'left',p?span:742)
 }
 if(!symbols)for(const [n,[key,col]]of ordered.slice(0,4).entries()){
  const active=key===id,x=p?margin+n%2*480:margin+n*180,top=p?base+42+Math.floor(n/2)*41:base+43
  line(x,top-6,x+24,top-6,fleet?col:accent,active?5:3)
  label(hulls.get(key),x+35,top,p?25:17,active?ink:dim,active?640:520,'left',p?418:139)
 }
 if(ordered.length>4)label('+'+(ordered.length-4),p?end:765,base+(p?44:43),p?22:16,dim,540,p?'right':'left',p?44:58)

 if(p)label(z('星纬','STAR LATITUDE'),margin,h-47,23,accent,630)
 label('github.com/Tom-2023/Star-Latitude',end,h-(p?47:33),p?24:16,dim,540,'right')
}
