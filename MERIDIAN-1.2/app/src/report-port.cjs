// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// A short-lived, read-only handoff to the paired phone. The notification
// contains metadata only. The receiver requests the bytes after a tap.
const {randomBytes}=require('node:crypto')
const TTL=120000,MB=1024*1024
const error=reason=>({ok:false,reason})
const pngHead=Buffer.from('89504e470d0a1a0a0000000d49484452','hex')
const pngEnd=Buffer.from('0000000049454e44ae426082','hex')
function valid(data,gif){
 if(gif){
  if(data.length<32||data.toString('latin1',0,6)!=='GIF89a'||data.at(-1)!==59)return false
  const w=data.readUInt16LE(6),h=data.readUInt16LE(8)
  return w>0&&h>0&&Math.max(w,h)<=1920&&Math.min(w,h)<=1200
 }
 return data.length>=57&&data.subarray(0,16).equals(pngHead)&&data.subarray(-12).equals(pngEnd)&&
  data.readUInt32BE(16)>0&&data.readUInt32BE(16)<=4096&&data.readUInt32BE(20)>0&&data.readUInt32BE(20)<=15000
}
function create(host){
 let grant=null
 const revoke=()=>{
  if(!grant)return
  clearTimeout(grant.timer)
  for(const res of grant.writes)res.destroy()
  grant=null
 }
 const paired=()=>host.listening&&host.active&&!!host.session?.origin&&!!host.peerIp&&
  host.state().unit==='phone'&&!host.state().demo
 function offer(value){
  if(!paired())return error('offline')
  if(host.peer.bufferedAmount>65536)return error('busy')
  const {kind,sheets,gif}=value||{}
  if(!['report','chart','ticket'].includes(kind))return error('unsupported')
  const animated=gif!==undefined
  if(animated&&(kind!=='chart'||sheets!==undefined))return error('format')
  const pages=animated?[gif]:sheets
  if(!Array.isArray(pages)||!pages.length)return error('format')
  if(pages.length>64)return error('size')
  const files=[]
  let total=0
  for(const page of pages){
   if(!(page instanceof Uint8Array))return error('format')
   if((total+=page.byteLength)>(animated?65:24)*MB)return error('size')
   const data=Buffer.from(page)
   if(!valid(data,animated))return error('format')
   files.push(data)
  }
  const key=randomBytes(24).toString('base64url')
  const type=animated?'image/gif':'image/png'
  const items=files.map((data,i)=>({url:'/sl-report/'+key+'/'+i,type,bytes:data.length}))
  revoke()
  const entry=grant={key,files,type,peer:host.peer,ip:host.peerIp,session:host.session,
   origin:host.session.origin,until:host.clock()+TTL,writes:new Set(),reads:files.map(()=>0)}
  entry.timer=setTimeout(()=>{if(grant===entry)revoke()},TTL)
  entry.timer.unref?.()
  try{host.send('report-inbox',{kind,items,ttlMs:TTL})}
  catch{revoke();return error('offline')}
  if(!paired()||entry!==grant||host.peer!==entry.peer){revoke();return error('offline')}
  return {ok:true}
 }
 function serve(req,res){
  const headers={'Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin',
   'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}
  const reject=()=>{res.writeHead(404,headers);res.end()}
  const g=grant
  if(!g)return reject()
  if(host.clock()>=g.until||!paired()||g.peer!==host.peer||g.session!==host.session||
     g.ip!==host.peerIp||g.origin!==host.session.origin){revoke();return reject()}
  const m=/^\/sl-report\/([a-zA-Z0-9_-]{32})\/(0|[1-9]\d?)$/.exec(req.url)
  if(!m||m[1]!==g.key||req.headers['x-sl-report']!=='1'||req.headers.range||
     !host.accept(req)||!host.sessionRequest(req))return reject()
  const i=Number(m[2]),data=g.files[i]
  if(!data||g.reads[i]>=3||g.writes.size>=3)return reject()
  g.reads[i]++
  g.writes.add(res)
  const done=()=>g.writes.delete(res)
  res.once('close',done);res.once('finish',done)
  res.writeHead(200,{...headers,'Content-Type':g.type,'Content-Length':data.length})
  res.end(data)
 }
 return {offer,revoke,serve}
}
module.exports={create}
