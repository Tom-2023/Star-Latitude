'use strict';
// A source commit is informational. Only a pinned, signed stable Release is
// installable. Branch files, repository URLs and REST response text are never run.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const project='Tom-2023/Star-Latitude'
const api='https://api.github.com/repos/'+project
const repo='https://github.com/'+project
const key=fs.readFileSync(path.join(__dirname,'update-public.pem'),'utf8')
const signedName='Star-Latitude.update.json'
const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s)
const sem=s=>typeof s==='string'&&/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(s)
const validTag=s=>typeof s==='string'&&s.startsWith('v')&&sem(s.slice(1))
function newer(a,b){
 if(!sem(a)||!sem(b))return false
 const x=a.split('.').map(Number),y=b.split('.').map(Number)
 const at=x.findIndex((v,i)=>v!==y[i])
 return at>=0&&x[at]>y[at]
}
const maxBytes=768*1024*1024
function reject(code='invalid'){throw Object.assign(new Error(code),{reason:code})}
function verify(text,tag,publicKey=key){
 try{
  if(!validTag(tag)||typeof text!=='string'||Buffer.byteLength(text)>65536)reject()
  const box=JSON.parse(text)
  if(typeof box.payload!=='string'||typeof box.signature!=='string')reject()
  const body=Buffer.from(box.payload,'base64'),sig=Buffer.from(box.signature,'base64')
  if(box.payload!==body.toString('base64')||box.signature!==sig.toString('base64')||sig.length!==64||!crypto.verify(null,body,publicKey,sig))reject()
  const m=JSON.parse(body.toString('utf8'))
  if(m.schema!==1||m.project!==project||m.channel!=='stable'||!sem(m.version)||m.tag!==tag||m.tag!=='v'+m.version||!sha(m.commit)||
    m.asset!=='Star-Latitude-'+m.version+'-win-x64.zip'||!Number.isSafeInteger(m.bytes)||m.bytes<1||m.bytes>maxBytes||
    typeof m.sha256!=='string'||!/^[a-f0-9]{64}$/.test(m.sha256)||! /^\d{4}-\d\d-\d\d$/.test(m.date)||
    !Array.isArray(m.changes)||!m.changes.length||m.changes.length>60||!m.changes.every(row=>Array.isArray(row)&&row.length===4&&
    ['fix','new','change'].includes(row[0])&&/^[a-z-]{1,32}$/.test(row[1])&&row.every(x=>typeof x==='string'&&x.length>0&&x.length<=680)))reject()
  return m
 }catch{reject()}
}
function assetUrl(tag,name){
 if(!validTag(tag)||![signedName,'Star-Latitude-'+tag.slice(1)+'-win-x64.zip'].includes(name))reject()
 return repo+'/releases/download/'+tag+'/'+name
}
const trusted=new Set(['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com'])
async function get(url,{fetcher=globalThis.fetch,headers={},signal,redirect}={}){
 for(let i=0;i<5;i++){
  const target=new URL(url)
  if(target.protocol!=='https:'||target.port||target.username||target.password||!trusted.has(target.hostname))reject()
  const r=await fetcher(target.href,{method:'GET',redirect:'manual',credentials:'omit',cache:'no-store',signal,
    headers:{'user-agent':'Star-Latitude-Update','accept':'application/octet-stream',...headers}})
  if([301,302,303,307,308].includes(r.status)){
   const next=r.headers.get('location')
   await r.body?.cancel()
   if(!next)reject()
   url=new URL(next,target).href
   redirect?.(target.href,url)
   continue
  }
  return r
 }
 reject()
}
async function read(r,limit,accept){
 if(r.status!==200||!r.body){await r.body?.cancel();reject(r.status===404?'absent':r.status===403||r.status===429?'rate':'offline')}
 const size=Number(r.headers.get('content-length'))
 if(size>limit){await r.body.cancel();reject()}
 let length=0
 for await(const block of r.body){
  length+=block.length
  if(length>limit)reject()
  await accept(block,length)
 }
 return length
}
async function small(r,limit){
 const a=[]
 await read(r,limit,b=>{a.push(b)})
 return Buffer.concat(a).toString('utf8')
}
// Cache only validated IDs, ETags and REST retry time. A cached tag still requires a new signed manifest.
function feed({version,revision,cache={},fetcher=globalThis.fetch,publicKey=key}){
 if(!sem(version))reject()
 const headers={'accept':'application/vnd.github+json','x-github-api-version':'2022-11-28'}
 // Only REST observes this cooldown. The documented latest release link is
 // public and is verified independently of the source API and its cache.
 const resumeAt=()=>Number.isSafeInteger(cache.apiResume)&&cache.apiResume>Date.now()&&cache.apiResume<=Date.now()+86401000?cache.apiResume:0
 function observe(r){
  if(r.status!==403&&r.status!==429)return
  const now=Date.now(),retry=r.headers.get('retry-after')
  const reset=r.headers.get('x-ratelimit-remaining')==='0'?Number(r.headers.get('x-ratelimit-reset'))*1000:0
  const at=retry&&/^\d+$/.test(retry)?now+Number(retry)*1000:Date.parse(retry||'')
  const times=[reset,at].filter(t=>Number.isSafeInteger(t)&&t>now)
  const until=times.length?Math.max(...times)+1000:now+60000
  cache.apiResume=Math.max(resumeAt(),Math.min(now+86400000,until))
 }
 async function releaseLink(data,reason){
  // Bind the signature to the exact repository tag GitHub selected. A
  // redirect to another release, repository or file must never select a build.
  let tag=''
  try{
   const start=repo+'/releases/latest/download/'+signedName
   const response=await get(start,{fetcher,signal:AbortSignal.timeout(24000),redirect:(from,to)=>{
    if(from===start){
     const candidate=new URL(to).pathname.split('/').at(-2)
     if(!validTag(candidate)||assetUrl(candidate,signedName)!==to)reject()
     tag=candidate
    }
   }})
   const signed=await small(response,65536)
   const m=verify(signed,tag,publicKey)
   const details={...data,latest:m.tag,viaRelease:true}
   if(!newer(m.version,version))return {...details,state:data.source==='unknown'?'partial':'current'}
   return {...details,state:'available',manifest:m}
  }catch(e){
   return {...data,state:e.reason==='invalid'?'invalid':e.reason==='absent'?'unsigned':reason==='rate'?'rate':'offline'}
  }
 }
 async function apiField(id,path,asSha,signal){
  if(resumeAt())reject('rate')
  delete cache.apiResume
  const prev=Object.hasOwn(cache,id)&&cache[id]
  const ok=asSha?sha:validTag
  const extra={...headers}
  if(asSha)extra.accept='application/vnd.github.sha'
  if(prev&&ok(prev.value)&&typeof prev.etag==='string'&&/^(W\/)?"[\w\-:.]{1,140}"$/.test(prev.etag))extra['if-none-match']=prev.etag
  const r=await get(api+path,{fetcher,signal,headers:extra})
  observe(r)
  if(r.status===304&&extra['if-none-match'])return prev.value
  const body=await small(r,asSha?256:512*1024)
  let v
  if(asSha)v=body.trim()
  else{
   const o=JSON.parse(body)
   if(o.draft!==false||o.prerelease!==false)reject()
   v=o.tag_name
  }
  if(!ok(v))reject()
  cache[id]={value:v,etag:r.headers.get('etag')||''}
  return v
 }
 async function check(){
  const signal=AbortSignal.timeout(26000)
  const field=async(...args)=>{
   try{return {value:await apiField(...args,signal)}}
   catch(e){return {reason:e.reason||'offline'}}
  }
  // Serial requests let us stop immediately on a rate limit.
  const head=await field('main','/commits/main',true)
  const current=sha(revision)?{value:revision}:await field('v'+version,'/commits/v'+version,true)
  const latest=await field('tag','/releases/latest',false)
  const data={checked:Date.now(),head:head.value||'',current:current.value||'',latest:latest.value||'',resumeAt:resumeAt(),
   source:!head.value||!current.value?'unknown':head.value===current.value?'same':'different'}
  if(!latest.value){
   if(latest.reason==='rate'||latest.reason==='offline')return releaseLink(data,latest.reason)
   return {...data,state:latest.reason==='absent'&&head.value?'no-release':latest.reason==='invalid'?'invalid':'offline'}
  }
  const tag=latest.value
  if(!newer(tag.slice(1),version))return {...data,state:data.source==='unknown'?'partial':'current'}
  try{
   const signed=await small(await get(assetUrl(tag,signedName),{fetcher,signal:AbortSignal.timeout(24000)}),65536)
   const m=verify(signed,tag,publicKey)
   return {...data,state:'available',manifest:m}
  }catch(e){return {...data,state:e.reason==='invalid'?'invalid':e.reason==='absent'?'unsigned':'offline'}}
 }
 async function download(m,destination,progress=()=>{},signal=AbortSignal.timeout(20*60*1000)){
  if(!m||!newer(m.version,version)||m.bytes>maxBytes)reject()
  const r=await get(assetUrl(m.tag,m.asset),{fetcher,signal})
  const digest=crypto.createHash('sha256')
  const file=await fs.promises.open(destination,'wx',0o600)
  try{
   let last=-1
   const n=await read(r,m.bytes,async(b,total)=>{
    digest.update(b)
    await file.writeFile(b)
    const pct=Math.floor(total*100/m.bytes)
    if(last!==pct){progress(pct);last=pct}
   })
   if(n!==m.bytes||digest.digest('hex')!==m.sha256)reject()
   await file.sync()
  }catch(e){
   await file.close();await fs.promises.unlink(destination).catch(()=>{});throw e
  }
  await file.close()
 }
 return {check,download}
}

// Electron's network service honors the Windows proxy. It cancels manual
// redirects in net.fetch, so expose each hop to get() using net.request.
function systemFetch(net,session){
 return function request(url,{headers,signal}={}){
  return new Promise((resolve,fail)=>{
   if(signal?.aborted)return fail(Error('aborted'))
   const q=net.request({url,method:'GET',session,redirect:'manual',credentials:'omit',useSessionCookies:false})
   let body=null,done=false
   const abort=()=>{if(body)body.destroy(new Error('aborted'));q.abort();fail(Error('aborted'))}
   const finish=()=>{done=true;signal?.removeEventListener('abort',abort)}
   signal?.addEventListener('abort',abort,{once:true})
   q.on('error',e=>{if(done)return;finish();fail(e)})
   q.on('login',(_auth,reply)=>reply())
   q.on('redirect',(status,_method,location)=>{
    finish()
    resolve({status,headers:new Headers({location})})
    q.abort()
   })
   q.on('response',r=>{
    if(done){r.destroy();return}
    body=r
    r.once('error',finish);r.once('end',finish);r.once('close',finish)
    const headers=new Headers()
    for(const [name,value] of Object.entries(r.headers))headers.set(name,Array.isArray(value)?value.join(', '):String(value))
    resolve({status:r.statusCode,headers,body:{cancel:()=>{r.destroy();finish()},[Symbol.asyncIterator]:()=>r[Symbol.asyncIterator]()}})
   })
   for(const [name,v] of Object.entries(headers||{}))q.setHeader(name,v)
   q.setHeader('cache-control','no-cache')
   q.end()
  })
 }
}
module.exports={get,systemFetch,feed,verify,newer,validTag,sha,assetUrl,project,api,repo,signedName}
