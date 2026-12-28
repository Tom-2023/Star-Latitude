// Limit one animated excerpt to 24 readable cues. The list below the chart keeps all of them.
import format from './flight-totals.js'
const valid=x=>/^-?\d{1,22}$/.test(String(x))
const amount=(x,sign=true)=>(sign&&x>0n?'+':'')+x.toLocaleString('en-US')+' aUEC'
const batch=24
export function moments(rows,visits,all,options,z,bilingual=false){
 const locale=z
 if(bilingual)z=(a,b)=>a.trimEnd()+' / '+b
 const minute=t=>new Date(t).toLocaleString(locale('zh-CN','en-GB'),{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
 const tracks=new Map(),next=all[all.indexOf(visits.at(-1))+1]
 for(const [i,v] of visits.entries()){
  const span=tracks.get(v.id)||{lo:i,hi:i}
  span.hi=i;tracks.set(v.id,span)
 }
 const items=[]
 let net=0n,measured=false,latest
 for(const row of rows.slice().reverse()){
  const span=tracks.get(row.id)
  if(!span)continue
  const lower=all[0]===visits[0]?row.start:Math.max(row.start,visits[0].at)
  const upper=next?Math.min(row.end+1,next.at):row.end+1
  if(row.balance&&row.balance.at>=lower&&row.balance.at<upper&&valid(row.balance.value)){
   latest=row.balance;measured=true
  }
  let stop=span.lo
  for(const entry of row.log||[]){
   if(entry.at<lower||entry.at>=upper)continue
   const track=entry.kind==='track'
   const money=!track&&valid(entry.delta)
   if(money){net+=BigInt(entry.delta);measured=true}
   if(track?!options.contracts:!options.changes||!money)continue
   while(stop<span.hi&&visits[stop+1].at<=entry.at)stop++
   const label=format.titleOf(entry.title)
   const type=track?z('开始追踪','Tracking'):label?z('已核对报酬','Assigned reward'):BigInt(entry.delta)>0n?z('入账','Deposit'):z('支出','Expense')
   const title=label||(track?z('未命名合约','Untitled contract'):z('账户变动','Account change'))
   items.push({at:entry.at,time:minute(entry.at),visit:stop,type,title,delta:money?amount(BigInt(entry.delta)):''})
  }
 }
 const pages=Math.ceil(items.length/batch)
 const page=Math.max(0,Math.min(options.page||0,pages-1))
 const shown=items.slice(batch*page,batch*(page+1)),by=new Map()
 for(const e of shown){
  if(!by.has(e.visit))by.set(e.visit,[])
  by.get(e.visit).push(e)
 }
 const totals=[]
 if(options.net&&measured)totals.push(z('区间净变化  ','Net  ')+amount(net))
 if(options.balance&&latest)totals.push(z('最近余额  ','Last balance  ')+amount(BigInt(latest.value),false))
 return {items,shown,pages,page,by,totals,measured,hasBalance:!!latest}
}
export function clockwork(n,events){
 const leg=Math.min(1360,Math.max(33000/Math.max(1,n),0))
 const stops=[0],pass=leg*.81
 for(let i=0;i<n;i++)stops.push(stops[i]+leg+(events?.by.get(i)?.length||0)*860)
 const duration=stops[n]
 function at(ms){
  let lo=0,hi=n
  while(hi-lo>1){const m=(lo+hi)>>1;if(ms>=stops[m])lo=m;else hi=m}
  const d=ms-stops[lo]
  return lo+Math.min(.999,d<pass?d/leg:.81+(d-pass)*.19/(stops[lo+1]-stops[lo]-pass))
 }
 function seek(stop,num=-1){
  const a=stops[stop],b=stops[stop+1]
  if(num<0)return b-Math.min(2,(b-a)*.002)
  return a+pass+(b-a-pass)*(num+.5)/Math.max(1,events?.by.get(stop)?.length||1)
 }
 return {at,seek,duration,arrive:i=>stops[i]+leg*.53,leave:i=>stops[i+1],frames:Math.max(43,Math.round((duration+480)/40))}
}
