// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict'
// Same local-time cutoffs and integer arithmetic in the console, panel and phone.
;((root)=>{
 const limit=1000,oneDay=86400000
 const fmt=n=>BigInt(n).toLocaleString('en-US')
 const sign=n=>(BigInt(n)>0n?'+':'')+fmt(n)
 const two=n=>String(n).padStart(2,'0')
 function date(ms){const x=new Date(ms);return [x.getFullYear(),two(x.getMonth()+1),two(x.getDate())].join('-')}
 function time(ms){const x=new Date(ms);return [x.getHours(),x.getMinutes(),x.getSeconds()].map(two).join(':')}
 const stamp=ms=>date(ms)+' '+time(ms)
 const input=ms=>date(ms)+'T'+time(ms).slice(0,5)
 function parse(s){
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s))return NaN
  const ms=new Date(s).valueOf()
  return Number.isFinite(ms)&&input(ms)===s?ms:NaN
 }
 function bounds(k,from,to,now){
  if(k==='custom'){
   const lo=parse(from),end=parse(to)
   if(!Number.isFinite(lo)||!Number.isFinite(end)||lo>end)return null
   // The end picker is minute-precision, so include all 60 seconds.
   return [lo,end+59999]
  }
  if(k==='today')return [new Date(now).setHours(0,0,0,0),now]
  if(['1','2','3','7'].includes(k))return [now-Number(k)*oneDay,now]
  return k==='all'||k==='session'?[0,Infinity]:null
 }
 function select(sessions,{key='all',index=0,from='',to='',now=Date.now()}={}){
  const one=key==='session',set=one?sessions.slice(index,index+1):sessions
  const range=bounds(key,from,to,now)
  if(!range)return null
  let a=Infinity,b=0,count=0
  const rows=[]
  for(const s of set){
   if(!s)continue
   a=Math.min(a,s.start);b=Math.max(b,s.at)
   for(const r of s.rows)rows.push(r)
  }
  rows.sort((x,y)=>y[0]-x[0])
  const chosen=[]
  let plus=0n,minus=0n,added=0,spent=0
  for(const r of rows){
   if(++count>limit)break
   if(r[0]<range[0]||r[0]>range[1])continue
   const n=BigInt(r[1])
   if(n>0n){plus+=n;added++}else if(n<0n){minus+=n;spent++}
   chosen.push(r)
  }
  const limited=rows.length>=limit||set.some(s=>s?.cut)
  const start=Number.isFinite(range[1])?range[0]:limited&&chosen.length?chosen.at(-1)[0]:Number.isFinite(a)?a:now
  const at=Number.isFinite(range[1])?range[1]:b||now
  const total=one?set[0]?.total:chosen[0]?.[2]
  return {rows:chosen,plus,minus,net:plus+minus,added,spent,total,start,at,limited,key}
 }
 function exportText(view,details,demo,en=false){
  if(!view?.rows.length)return ''
  const {rows,plus,minus,net,added,spent,limited}=view
  const z=(a,b)=>en?b:a
  return [
   (demo?z('【演示】','[DEMO] '):'')+'星纬 / STAR LATITUDE  ·  aUEC  '+(details?z('账单明细','Statement'):z('变动汇总','Summary')),
   stamp(view.start)+' → '+stamp(view.at)+z('  本地时间','  Local time'),
   z('共 '+rows.length+' 笔',rows.length+' entries')+'   '+z('增加 ','In ')+sign(plus)+' ('+added+')   '+z('减少 ','Out ')+fmt(-minus)+' ('+spent+')',
   z('净变化 ','Net ')+sign(net)+' aUEC',
   ...(details?rows.slice().reverse().map(([t,d])=>stamp(t)+'    '+sign(d)):[]),
   ...(limited?[z('仅含本机保留的最近 1,000 笔之内的记录。','Limited to the latest 1,000 retained changes.')]:[]),
   z('仅统计连接期间观察到的余额变化，可能合并多笔交易。','Connected balance changes only. One change may cover multiple transactions.')
  ].join('\n')
 }
 function controls(host,z,ns){
  const el=(name,cls)=>{const a=document.createElement(name);a.className=cls;return a}
  const picker=el('select',ns+'-range'),wrap=el('div',ns+'-dates')
  picker.id=ns==='account'?'account-range':''
  picker.setAttribute('aria-label',z('筛选时间范围','Filter by time'))
  const options=[['session','按连接','Session'],['all','全部记录','All records'],['today','当日','Today'],
   ['1','最近 1 天','Last 24 hours'],['2','最近 2 天','Last 2 days'],['3','最近 3 天','Last 3 days'],['7','最近 7 天','Last 7 days'],['custom','自定义时间','Custom range']]
  for(const [k,a,b] of options)picker.add(new Option(z(a,b),k))
  const make=(key,label)=>{
   const field=el('label',''),tag=el('span',''),item=el('input',ns+'-'+key)
   item.type='datetime-local';item.setAttribute('aria-label',label);item.step=60
   if(ns==='account')item.id=ns+'-'+key
   tag.textContent=label;field.append(tag,item);wrap.append(field);return item
  }
  const from=make('from',z('起始','From')),to=make('to',z('截止','Through'))
  const q=()=>({key:picker.value,from:from.value,to:to.value})
  function display(){wrap.hidden=picker.value!=='custom'}
  function reset(){
   const now=Date.now()
   picker.value='session';from.value=input(new Date(now).setHours(0,0,0,0));to.value=input(now);display()
  }
  host.append(picker,wrap);reset()
  return {picker,from,to,wrap,display,reset,q,listen(fn){
   picker.onchange=()=>{display();fn()}
   from.oninput=to.oninput=fn
   from.onchange=to.onchange=fn
  }}
 }
 const api={select,bounds,fmt,sign,time,date,input,stamp,exportText,controls,limit}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 else root.StarStatements=api
})(globalThis)
