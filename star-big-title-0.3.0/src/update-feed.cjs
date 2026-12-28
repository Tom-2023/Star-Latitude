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
const cnb='https://cnb.cool/star-latitude/app/-/releases'
async function cnbRequest(url,fetcher,signal,accept='application/octet-stream',extra={}){
 try{return await fetcher(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'manual',signal,
  headers:{accept,'user-agent':'Star-Latitude-Update',...extra}})}
 catch{reject('offline')}
}
async function cnbFetch(tag,name,fetcher,signal,extra={}){
 assetUrl(tag,name) // same two fixed file names and strict vX.Y.Z grammar as GitHub
 const r=await cnbRequest(cnb+'/download/'+tag+'/'+name,fetcher,signal,undefined,extra)
 if(![301,302,303,307,308].includes(r.status))return r
 const raw=r.headers.get('location')
 await r.body?.cancel()
 let dest
 try{dest=new URL(raw)}catch{reject()}
 if(dest.origin!=='https://asset.cnb.cool'||dest.username||dest.password||dest.hash||
   !/^\/assets\/t\/[\w.~-]{8,240}$/.test(dest.pathname))reject()
 // No redirect chain. An unexpected hop will be rejected by read().
 return cnbRequest(dest.href,fetcher,signal,undefined,extra)
}
async function cnbRelease(tag,fetcher,signal,publicKey){
 let expected
 if(!tag){
  // The repository web endpoint returns JSON to an anonymous client. The
  // OpenAPI endpoint needs credentials, and the /download/latest alias is not a tag.
  const r=await cnbRequest(cnb+'/latest',fetcher,signal,'application/json')
  const body=await small(r,512*1024)
  let doc
  try{doc=JSON.parse(body)}catch{reject()}
  if(!validTag(doc?.tag_name)||doc.draft!==false||doc.prerelease!==false||doc.is_latest!==true)reject()
  tag=doc.tag_name
  if(!Array.isArray(doc.assets))reject()
  const pick=name=>doc.assets.filter(a=>a?.name===name)
  const manifests=pick(signedName),packages=pick('Star-Latitude-'+tag.slice(1)+'-win-x64.zip')
  // A tag can be visible a little earlier than its three release files.
  if(!manifests.length||!packages.length)reject('absent')
  if(manifests.length!==1||packages.length!==1||!Number.isSafeInteger(packages[0].size))reject()
  expected=packages[0].size
 }
 const signed=await small(await cnbFetch(tag,signedName,fetcher,signal),65536)
 const m=verify(signed,tag,publicKey)
 if(expected!==undefined&&expected!==m.bytes)reject()
 return m
}
const relay='https://gh-proxy.com/'
const latestFile=repo+'/releases/latest/download/'+signedName
// Allow exactly two paths: a public asset in this project, and the provider's
// HTTPS redirect for this repository's GitHub release object. No REST API,
// auth headers, arbitrary forwarding, repository credentials or user input.
function relayTarget(url,first){
 let u
 try{u=new URL(url)}catch{reject()}
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash)reject()
 if(u.href===relay+first)return true
 if(u.origin!==relay.slice(0,-1))return false
 return /^\/https:\/\/release-assets\.githubusercontent\.com\/github-production-release-asset\/1506487170\/[0-9a-fA-F-]{32,48}$/.test(u.pathname)
}
async function relayFetch(tag,name,fetcher,signal,extra={}){
 const first=tag?assetUrl(tag,name):latestFile
 let next=relay+first
 for(let i=0;i<3;i++){
  if(!relayTarget(next,first))reject()
  let r
  try{
   r=await fetcher(next,{method:'GET',redirect:'manual',credentials:'omit',cache:'no-store',signal,
    headers:{'user-agent':'Star-Latitude-Update','accept':'application/octet-stream',...extra}})
  }catch{reject('offline')}
  if(![301,302,303,307,308].includes(r.status))return r
  const to=r.headers.get('location');await r.body?.cancel()
  if(!to||!to.startsWith(relay))reject()
  next=to
 }
 reject()
}
function relayManifest(raw,tag,publicKey){
 // The global "latest" link may not expose its tag. Extract only a proposed
 // tag from the size-bounded envelope. verify() authenticates all other values.
 if(!tag)try{
  const {payload}=JSON.parse(raw)
  if(typeof payload!=='string')reject()
  tag=JSON.parse(Buffer.from(payload,'base64').toString('utf8')).tag
 }catch{reject()}
 return verify(raw,tag,publicKey)
}
const unavailable=e=>e?.reason==='offline'||e?.reason==='rate'
const trusted=new Set(['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com'])
async function get(url,{fetcher=globalThis.fetch,headers={},signal,redirect}={}){
 for(let i=0;i<5;i++){
  let target
  try{target=new URL(url)}catch{reject()}
  if(target.protocol!=='https:'||target.port||target.username||target.password||!trusted.has(target.hostname))reject()
  let r
  try{r=await fetcher(target.href,{method:'GET',redirect:'manual',credentials:'omit',cache:'no-store',signal,
    headers:{'user-agent':'Star-Latitude-Update','accept':'application/octet-stream',...headers}})}catch{reject('offline')}
  if([301,302,303,307,308].includes(r.status)){
   const next=r.headers.get('location')
   await r.body?.cancel()
   if(!next)reject()
   try{url=new URL(next,target).href}catch{reject()}
   redirect?.(target.href,url)
   continue
  }
  return r
 }
 reject()
}
async function read(r,limit,accept){
 if(r.status!==200||!r.body){await r.body?.cancel();reject(r.status===404?'absent':r.status===403||r.status===429?'rate':r.status===408||r.status>=500?'offline':'invalid')}
 const size=Number(r.headers.get('content-length'))
 if(size>limit){await r.body.cancel();reject()}
 let length=0
 let consuming=false
 try{
  for await(const block of r.body){
   length+=block.length
   if(length>limit)reject()
   consuming=true
   await accept(block,length)
   consuming=false
  }
 }catch(e){
  if(consuming||e?.reason)throw e
  reject('offline')
 }
 return length
}
async function small(r,limit){
 const a=[]
 await read(r,limit,b=>{a.push(b)})
 return Buffer.concat(a).toString('utf8')
}
// Cache only validated IDs, ETags and REST retry time. A cached tag still requires a new signed manifest.
function feed({version,revision,cache={},fetcher=globalThis.fetch,publicKey=key,allowMirror=false,partialDir,limits}){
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
 const preferred=new WeakMap()
 const backup=()=>typeof allowMirror==='function'?allowMirror()===true:allowMirror===true
 const repairs=new WeakSet()
 const highest=()=>sem(cache.confirmedRelease)?cache.confirmedRelease:version
 function choose(data,manifest,viaRelay=false){
  if(viaRelay&&newer(highest(),manifest.version))return {...data,viaRelay,state:'stale'}
  if(newer(manifest.version,highest()))cache.confirmedRelease=manifest.version
  // main may have moved since the release (e.g. a README edit). Only a
  // verified manifest identifies the build shipped under a version number.
  const details={...data,latest:manifest.tag,viaRelay,releaseCommit:manifest.commit}
  if(newer(manifest.version,version))return {...details,state:'available',manifest}
  // Never hand the installer a same-version or older manifest.
  if(newer(version,manifest.version))return {...details,state:'local-newer'}
  if(!sha(revision))return {...details,state:'build-unknown'}
  return {...details,state:revision===manifest.commit?'matched':'different-build'}
 }
 async function retry(data,reason,tag=''){
  const fallback=reason==='rate'?'rate':'offline'
  if(!backup())return {...data,state:fallback}
  try{
   const m=await cnbRelease(tag,fetcher,AbortSignal.timeout(13000),publicKey)
   const result=choose({...data,mirror:'CNB'},m,true)
   if(result.state!=='stale')preferred.set(m,'CNB')
   return result
  }catch(e){
   if(!unavailable(e)&&e.reason!=='absent')return {...data,state:'invalid',relayFailed:true}
   if(!backup())return {...data,state:fallback}
  }
  try{
   const text=await small(await relayFetch(tag,signedName,fetcher,AbortSignal.timeout(16000)),65536)
   const m=relayManifest(text,tag,publicKey)
   const result=choose({...data,mirror:'GH-Proxy'},m,true)
   if(result.state!=='stale')preferred.set(m,'GH-Proxy')
   return result
  }catch(e){
   return {...data,state:e.reason==='invalid'?'invalid':fallback,relayFailed:true}
  }
 }
 async function releaseLink(data,reason,direct=false){
  // Bind the signature to the exact repository tag GitHub selected. A
  // redirect to another release, repository or file must never select a build.
  let tag=''
  try{
   const start=latestFile
   const response=await get(start,{fetcher,signal:AbortSignal.timeout(11000),redirect:(from,to)=>{
    if(from===start){
     const candidate=new URL(to).pathname.split('/').at(-2)
     if(!validTag(candidate)||assetUrl(candidate,signedName)!==to)reject()
     tag=candidate
    }
   }})
   const signed=await small(response,65536)
   const m=verify(signed,tag,publicKey)
   return choose({...data,viaRelease:true},m)
  }catch(e){
   if(unavailable(e))return direct?{...data,state:reason}:retry(data,reason,tag)
   return {...data,state:e.reason==='absent'?'unsigned':'invalid'}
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
 async function check(choice='auto'){
  if(!['auto','GitHub','CNB'].includes(choice))reject()
  if(choice==='CNB'){
   const data={checked:Date.now(),current:sha(revision)?revision:'',head:'',latest:'',source:'unknown',mirror:'CNB'}
   try{
    const m=await cnbRelease('',fetcher,AbortSignal.timeout(13000),publicKey)
    const result=choose({...data,latest:m.tag},m,true)
    if(result.state!=='stale')preferred.set(m,'CNB')
    return result
   }catch(e){return {...data,state:unavailable(e)?'offline':e.reason==='absent'?'unsigned':'invalid'}}
  }
  const signal=AbortSignal.timeout(12000)
  const field=async(...args)=>{
   try{return {value:await apiField(...args,signal)}}
   catch(e){return {reason:e.reason||'offline'}}
  }
  // Serial requests let us stop immediately on a rate limit.
  const head=await field('main','/commits/main',true)
  // A remote tag is never a substitute for a missing local build ID.
  const current=sha(revision)?revision:''
  const latest=await field('tag','/releases/latest',false)
  const data={checked:Date.now(),head:head.value||'',current,latest:latest.value||'',resumeAt:resumeAt(),
   source:!head.value||!current?'unknown':head.value===current?'same':'different'}
  if(!latest.value){
   if(latest.reason==='rate'||latest.reason==='offline')return releaseLink(data,latest.reason,choice==='GitHub')
   return {...data,state:latest.reason==='absent'&&head.value?'no-release':latest.reason==='invalid'?'invalid':'offline'}
  }
  const tag=latest.value
  if(newer(version,tag.slice(1)))return {...data,state:'local-newer'}
  try{
   const signed=await small(await get(assetUrl(tag,signedName),{fetcher,signal:AbortSignal.timeout(11000)}),65536)
   const m=verify(signed,tag,publicKey)
   return choose(data,m)
  }catch(e){
   if(unavailable(e))return choice==='GitHub'?{...data,state:e.reason}:retry(data,e.reason,tag)
   return {...data,state:e.reason==='absent'?'unsigned':'invalid'}
  }
 }
 // Repair is restricted to the exact build ID, even when the installed version is a preview.
 async function repairManifest(choice='auto'){
  if(!sha(revision)||!['auto','GitHub','CNB'].includes(choice))reject()
  const tag='v'+version
  let error
  for(const channel of choice==='auto'?(backup()?['GitHub','CNB','GH-Proxy']:['GitHub']):[choice]){
   const signal=AbortSignal.timeout(12500)
   try{
    const m=channel==='CNB'?await cnbRelease(tag,fetcher,signal,publicKey):
     verify(await small(channel==='GitHub'?await get(assetUrl(tag,signedName),{fetcher,signal}):await relayFetch(tag,signedName,fetcher,signal),65536),tag,publicKey)
    if(m.version!==version||m.commit!==revision)reject('build-mismatch')
    repairs.add(m);preferred.set(m,channel)
    return Object.freeze(m)
   }catch(e){
    if(!unavailable(e)&&e.reason!=='absent')throw e
    error=e
   }
  }
  throw error
 }
 async function download(m,destination,progress=()=>{},signal=AbortSignal.timeout(90*60*1000),choice='auto',control={}){
  if(!m||(!newer(m.version,version)&&!repairs.has(m))||m.bytes>maxBytes||m.tag!=='v'+m.version)reject()
  const src=assetUrl(m.tag,m.asset)
  return require('./update-transfer.cjs').transfer({m,destination,progress,signal,choice,control,limits,
   defaultRoute:preferred.get(m),canMirror:backup,folder:partialDir,
   request:(channel,network,offset)=>{
    const headers=offset?{range:'bytes='+offset+'-'}:{}
    return channel==='CNB'?cnbFetch(m.tag,m.asset,fetcher,network,headers):channel==='GH-Proxy'?
     relayFetch(m.tag,m.asset,fetcher,network,headers):get(src,{fetcher,signal:network,headers})
   }})
 }
 return {check,download,repairManifest}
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
module.exports={get,systemFetch,feed,verify,newer,validTag,sha,assetUrl,project,api,repo,signedName,relay,cnb}
