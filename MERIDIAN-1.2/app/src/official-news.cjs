'use strict'
// Public RSI HTML only. No cookies, API keys, remote scripts, embeds or redirects.
const fs=require('node:fs'),path=require('node:path')
const origin='https://robertsspaceindustries.com'
const paths={comm:'/en/comm-link',dev:'/en/community/devtracker',patch:'/en/patch-notes'}
const max=1024*1024,life=20*60*1000,expire=7*86400000
function plain(text,n){
 const safe=String(text||'').replace(/<[^>]{0,1000}>/g,' ').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|nbsp|quot|apos|rsquo|ndash|mdash|hellip);/ig,(_,key)=>{
  if(key[0]==='#'){
   const a=key.toLowerCase().startsWith('#x')?parseInt(key.slice(2),16):Number(key.slice(1))
   return a>0&&a<0x110000&&!(a>=55296&&a<=57343)?String.fromCodePoint(a):' '
  }
  return {amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"',apos:"'",rsquo:'’',ndash:'–',mdash:'—',hellip:'…'}[key.toLowerCase()]||' '
 }).replace(/[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()
 return Array.from(safe).slice(0,n).join('')
}
function dateOf(text,now){
 const m=/^(\d+)\s*(minute|hour|day|week|month|year)s? ago$/i.exec(text)
 if(!m)return ''
 const d=new Date(now),num=Math.min(+m[1],10000),u=m[2].toLowerCase()
 if(u==='year')d.setUTCFullYear(d.getUTCFullYear()-num)
 else if(u==='month')d.setUTCMonth(d.getUTCMonth()-num)
 else d.setTime(now-num*({week:10080,day:1440,hour:60,minute:1}[u])*60000)
 return d.getUTCFullYear()>=2012?d.toISOString().slice(0,10):''
}
function checkedPath(url,dev){
 try{
  if(typeof url!=='string'||url.length>530||/[\s\\?#\x00-\x1f]|%(?:2f|5c|00|0d|0a)/i.test(url))return
  const u=new URL(url,origin)
  if(u.origin!==origin||u.username||u.password)return
  if(!(dev?/^\/spectrum\/community\/SC\/forum\/\d+\/thread\/[^/]+(?:\/\d+)?\/?$/:/^\/comm-link\/[\w-]+\/\d+[-\w%]+\/?$/).test(u.pathname))return
  return u.href
 }catch{}
}
function normalize(x,channel){
 const dev=channel==='dev',url=checkedPath(x?.url,dev),title=plain(x?.title,150)
 if(!url||!title)return
 const kind=dev?'dev':/letter from the chairman/i.test(title)?'chairman':channel==='patch'||/\/patch-notes\//i.test(url)?'version':/event|citizencon|free fly|invictus|luminalia|this week in|foundation festival|expo|festival|xenothreat|siege of|celebration|showdown/i.test(title)?'event':'news'
 return {id:url,kind,title,url,author:dev?plain(x.author,48):'',date:/^\d{4}-\d\d-\d\d$/.test(x.date)?x.date:'',summary:plain(x.summary,320)}
}
function parse(html,channel,now=Date.now()){
 if(typeof html!=='string'||html.length>max||!Object.hasOwn(paths,channel))return []
 const dev=channel==='dev',result=[],seen=new Set()
 for(const a of html.split(/<a\s+/i).slice(1)){
  const end=a.indexOf('</a>'),body=a.slice(0,Math.min(12000,end<0?0:end))
  const start=body.slice(0,body.indexOf('>')+1)
  if(!(dev?/\bdevpost\b/:/\bhub-block\b/).test(start))continue
  const url=/\bhref=["']([^"']+)["']/i.exec(start)?.[1]
  function get(field){
   const value=new RegExp('<(?:div|p|span)[^>]*?class=["\\\']'+field+'(?: [^"\\\']*)?["\\\'][^>]*>([\\s\\S]*?)</(?:div|p|span)>','i').exec(body)?.[1]
   return plain(value,500)
  }
  const item=normalize({url,title:get(dev?'thread':'title'),author:dev?get('nickname'):'',date:dateOf(get(dev?'time':'value'),now),summary:get(dev?'details':'body')},channel)
  if(!item)continue
  const key=dev?item.title.toLowerCase():item.url
  if(seen.has(key))continue
  seen.add(key);result.push(item)
  if(result.length>=14)break
 }
 return result
}
function combine(parts,now=Date.now()){
 const items=[],seen=new Set(),fresh={}
 let receivedAt=0,stale=false
 for(const k of Object.keys(paths)){
  const p=parts[k],ok=Number.isFinite(p?.time)&&p.time<=now+60000&&now-p.time<expire&&Array.isArray(p.items)
  const a=ok?p.items.slice(0,14).map(x=>normalize(x,k)).filter(Boolean):[]
  if(!a.length||now-p.time>life+90000||p.failed)stale=true
  if(a.length)receivedAt=Math.max(receivedAt,p.time)
  fresh[k]=a
 }
 function add(x){
  if(!x||seen.has(x.url)||items.length>=12)return
  seen.add(x.url);items.push(x)
 }
 const {comm,patch,dev}=fresh
 add(comm[0]);add(patch[0]);add(dev[0])
 add(comm.find(i=>i.kind==='chairman'));add(comm.find(i=>i.kind==='event'))
 for(let j=1;j<comm.length||j<dev.length;j++){add(comm[j]);if(j<=4)add(dev[j])}
 return items.length?{items,receivedAt,stale}:null
}

async function retrieve(channel,prior,signal,request){
 const opt={headers:{Accept:'text/html','Accept-Language':'en-US'},credentials:'omit',redirect:'error',signal}
 if(prior?.etag&&prior.items?.length&&/^[\w"W/.,+=-]{1,128}$/.test(prior.etag))opt.headers['If-None-Match']=prior.etag
 const rsp=await request(origin+paths[channel],opt)
 if(rsp.status===304&&prior?.items?.length)return {...prior,failed:false}
 if(!rsp.ok||!/^text\/html\b/i.test(rsp.headers.get('content-type')||'')||Number(rsp.headers.get('content-length'))>max)throw Error('unexpected response')
 let len=0,data=[]
 for await(const chunk of rsp.body){
  len+=chunk.length;if(len>max)throw Error('news response too large')
  data.push(chunk)
 }
 const items=parse(Buffer.concat(data).toString('utf8'),channel)
 if(!items.length)throw Error('news layout changed')
 return {items,etag:rsp.headers.get('etag')?.slice(0,128)}
}
function create({dir,send,request=globalThis.fetch,now=Date.now}){
 const disk=path.join(dir,'official-news-v1.json')
 let chinese=false
 const translator=require('./news-translator.cjs').create({dir,onDone:()=>{if(active&&chinese)update()}})
 let parts={},active=false,enabled=false,controller=null,timer,wait=60000,value=null
 try{if(fs.statSync(disk).size<260000){
  const a=JSON.parse(fs.readFileSync(disk,'utf8'))
  for(const key of Object.keys(paths)){
   if(!Array.isArray(a?.[key]?.items)||!Number.isFinite(a[key].time)||a[key].time>now()+60000||now()-a[key].time>=expire)continue
   const items=a[key].items.map(x=>normalize(x,key)).filter(Boolean)
   if(items.length)parts[key]={...a[key],items}
  }
 }}catch{}
 function update(){
  const data=enabled?combine(parts,now()):null
  const snapshot=chinese?require('./news-local.cjs').bilingual(data,translator.bank):data
  if(active&&chinese)translator.sync(data)
  if(JSON.stringify(value)!==JSON.stringify(snapshot)){value=snapshot;send(value)}
 }
 function schedule(delay){
  clearTimeout(timer);if(!active)return
  timer=setTimeout(refresh,Math.max(0,delay));timer.unref?.()
 }
 async function refresh(){
  if(!active||controller)return
  const keys=Object.keys(paths).filter(k=>!parts[k]||parts[k].failed||now()-parts[k].time>=life)
  const c=controller=new AbortController(),timeout=setTimeout(()=>c.abort(),10500)
  let failed=false
  try{
   const list=await Promise.allSettled(keys.map(k=>retrieve(k,parts[k],c.signal,request)))
   if(controller!==c||!active)return
   keys.forEach((k,i)=>{
    const entry=list[i]
    if(entry.status==='fulfilled')parts[k]={...entry.value,time:now()}
    else {failed=true;if(parts[k])parts[k].failed=true}
   })
   if(keys.length){
    update()
    if(keys.some(k=>parts[k])){
     try{
      const tmp=disk+'.tmp'
      fs.writeFileSync(tmp,JSON.stringify(parts),'utf8')
      fs.renameSync(tmp,disk)
     }catch{}
    }
   }
   if(failed){schedule(wait);wait=Math.min(life,wait*2)}
   else{wait=60000;schedule(Math.max(1000,life+Math.min(...Object.values(parts).map(x=>x.time))-now()))}
  }finally{clearTimeout(timeout);if(controller===c)controller=null}
 }
 function set(on,standby,language='en'){
  const cn=language==='zh',changed=cn!==chinese
  chinese=cn
  if(!cn||!on||!standby)translator.stop()
  enabled=!!on;const next=enabled&&!!standby
  if(next===active){if(changed||(!enabled&&value))update();return}
  active=next;clearTimeout(timer)
  if(!active){controller?.abort();controller=null;if(!enabled)update();return}
  update();schedule(1300)
 }
 return {set,refresh,snapshot:()=>enabled?value:null,close:()=>set(false,false)}
}
module.exports={parse,combine,create}
