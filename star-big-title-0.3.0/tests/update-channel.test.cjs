'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {feed,get,project,verify,newer,api,signedName}=require('../src/update-feed.cjs')
const {stateStore,identity}=require('../src/update-manager.cjs')
const notes=require('../src/update-notes.json')
const version=notes.version
const pair=crypto.generateKeyPairSync('ed25519')
const local='8'.repeat(40),sha='f'.repeat(40)
const file=Buffer.from('synthetic package for offline test')
const incoming='1.2.10',tag='v'+incoming
const payload={schema:1,channel:'stable',project,version:incoming,commit:sha,asset:'Star-Latitude-'+incoming+'-win-x64.zip',bytes:file.length,tag,
 sha256:crypto.createHash('sha256').update(file).digest('hex'),date:'2026-12-23',changes:[['fix','updates','已更正','Correction']]}
function signed(o=payload){
 const b=Buffer.from(JSON.stringify(o))
 return JSON.stringify({payload:b.toString('base64'),signature:crypto.sign(null,b,pair.privateKey).toString('base64')})
}
function temp(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sl-feed-test-'))
 t.after(()=>{for(const f of fs.readdirSync(root))fs.unlinkSync(path.join(root,f));fs.rmdirSync(root)})
 return root
}
const {repo,relay,assetUrl}=require('../src/update-feed.cjs')
const start=repo+'/releases/latest/download/'+signedName
const cdn=relay+'https://release-assets.githubusercontent.com/github-production-release-asset/1506487170/2e804375-9cbe-471e-b12b-03d3ba930b95?test=1'
function fixture({allow=true,custom=false,route=cdn,raw=signed(),network=false,cache={},primary='fail',download=file}={}){
 const calls=[]
 const fetcher=async(url,opt)=>{
  calls.push(url);assert.equal(opt.method,'GET');assert.equal(opt.credentials,'omit');assert.equal(opt.redirect,'manual');assert.equal(opt.headers.authorization,undefined)
  if(url.startsWith(api)&&custom){
   if(url.endsWith('/latest'))return Response.json({tag_name:tag,draft:false,prerelease:false})
   return new Response(sha)
  }
  if(url.startsWith(relay)){
   if(network)throw Error('unreachable')
   if(url.endsWith(payload.asset))return new Response(download)
   if(url===cdn)return new Response(raw)
   return Response.redirect(route)
  }
  if(url.includes('/releases/download/')&&primary!=='fail')return new Response(primary)
  throw Error('direct unavailable')
 }
 const engine=feed({version,revision:local,cache,fetcher,publicKey:pair.publicKey,allowMirror:allow})
 return {engine,calls}
}
test('Direct service outage can fall back to a signed repository release. Partial checks never infer source identity',async t=>{
 const {engine,calls}=fixture(),d=temp(t),out=path.join(d,'update.zip')
 const v=await engine.check();assert.equal(v.state,'available');assert.equal(v.source,'unknown');assert.ok(v.viaRelay);assert.equal(v.manifest.tag,tag)
 assert.ok(calls.includes(relay+start));assert.ok(calls.includes(cdn))
 const progress=[];await engine.download(v.manifest,out,(p,m)=>progress.push([p,m]));assert.deepEqual(progress.at(-1),[100,true]);assert.deepEqual(fs.readFileSync(out),file)
 assert.ok(calls.includes(relay+assetUrl(tag,payload.asset)))
})
test('Direct-only mode sends no fallback requests, fallback cannot downgrade, and a stale known tag cannot override GitHub',async()=>{
 const no=fixture({allow:false});assert.equal((await no.engine.check()).state,'offline');assert.ok(!no.calls.some(x=>x.startsWith(relay)))
 const old=fixture({cache:{confirmedRelease:'3.0.0'}});assert.equal((await old.engine.check()).state,'stale')
 const different=signed({...payload,tag:'v1.2.9',version:'1.2.9',asset:'Star-Latitude-1.2.9-win-x64.zip'})
 const h=fixture({custom:true,raw:different});assert.equal((await h.engine.check()).state,'invalid');assert.ok(h.calls.includes(relay+assetUrl(tag,signedName)))
 const bad=fixture({custom:true,primary:'{}'});assert.equal((await bad.engine.check()).state,'invalid');assert.ok(!bad.calls.some(x=>x.startsWith(relay)))
 const down=fixture({network:true});assert.equal((await down.engine.check()).state,'offline')
})
test('Block untrusted redirects, broken signatures and package mismatches on both routes',async t=>{
 for(const route of ['http://gh-proxy.com/'+start,relay+'https://github.com/wrong/private',cdn.replace('/1506487170/','/1000/'),'https://example.com/a']){
  const bad=fixture({route});assert.equal((await bad.engine.check()).state,'invalid');assert.ok(!bad.calls.includes(route))
 }
 for(const raw of ['{}',signed({...payload,project:'other/repo'}),signed({...payload,asset:'foo.exe'}),signed().replace('signature','invalid')]){
  const h=fixture({raw});assert.equal((await h.engine.check()).state,'invalid')
 }
 const dest=path.join(temp(t),'download.zip')
 const bad=fixture({download:Buffer.alloc(file.length)})
 await assert.rejects(bad.engine.download(payload,dest),{reason:'invalid'});assert.ok(!fs.existsSync(dest))
 const direct=fixture({primary:Buffer.alloc(file.length)})
 await assert.rejects(direct.engine.download(payload,dest),{reason:'invalid'});assert.ok(!direct.calls.some(x=>x.startsWith(relay)))
})
const {cnb}=require('../src/update-feed.cjs')
function domestic({alt='https://asset.cnb.cool/assets/t/unit_fixture',body=signed(),pkg=file,allow=true,cache={},doc={},
  primary=null,miss=false,installed=version,revision=local}={}){
 const calls=[]
 const fetcher=async(url,o)=>{
  calls.push(url)
  assert.equal(o.method,'GET');assert.equal(o.redirect,'manual');assert.equal(o.credentials,'omit')
  if(url===cnb+'/latest'){
   assert.equal(o.headers.accept,'application/json')
   return Response.json({is_latest:true,tag_name:tag,draft:false,prerelease:false,assets:[{name:signedName,size:body.length},{name:payload.asset,size:file.length}],...doc})
  }
  if(url===cnb+'/download/'+tag+'/'+signedName)return miss?new Response(null,{status:404}):Response.redirect(alt)
  if(url===alt)return new Response(body)
  if(url===cnb+'/download/'+tag+'/'+payload.asset)return new Response(pkg)
  if(url===relay+start)return new Response(signed())
  if(primary&&url.startsWith(api))return url.endsWith('/latest')?Response.json({tag_name:tag,draft:false,prerelease:false}):new Response(sha)
  if(primary&&url===assetUrl(tag,signedName))return new Response(signed())
  if(primary&&url===assetUrl(tag,payload.asset))return primary()
  throw Error('offline')
 }
 return {calls,e:feed({version:installed,revision,cache,fetcher,publicKey:pair.publicKey,allowMirror:allow})}
}
test('CNB latest only selects signed app assets. Download uses the same verified origin when GitHub is offline',async t=>{
 const {e,calls}=domestic(),r=await e.check(),d=path.join(temp(t),'ok.zip')
 assert.equal(r.state,'available');assert.equal(r.mirror,'CNB');assert.equal(r.manifest.tag,tag)
 assert.ok(!calls.some(x=>x.startsWith(relay)))
 calls.length=0
 await e.download(r.manifest,d)
 assert.deepEqual(calls,[cnb+'/download/'+tag+'/'+payload.asset]);assert.deepEqual(fs.readFileSync(d),file)
 const no=domestic({allow:false});assert.equal((await no.e.check()).state,'offline');assert.ok(!no.calls.some(x=>x.startsWith(cnb)))
 const old=domestic({cache:{confirmedRelease:'2.1.0'}});assert.equal((await old.e.check()).state,'stale')
 const miss=domestic({miss:true});assert.equal((await miss.e.check()).mirror,'GH-Proxy')
})
test('CNB only: compare local ID with the signed same-version release even when main is unavailable',async()=>{
 for(const [revision,state] of [[local,'different-build'],[sha,'matched'],['','build-unknown']]){
  const {e,calls}=domestic({installed:incoming,revision}),r=await e.check()
  assert.equal(r.state,state);assert.equal(r.mirror,'CNB')
  assert.equal(r.source,'unknown');assert.equal(r.releaseCommit,sha)
  assert.equal(r.manifest,undefined);assert.ok(!calls.some(u=>u.endsWith('.zip')))
 }
})
test('Reject invalid CNB hosts, stale/bad metadata, wrong signed manifests or corrupt packages without retrying another mirror',async t=>{
 for(const alt of ['https://example.com/assets/t/test0000','http://asset.cnb.cool/assets/t/mockmock','https://user@asset.cnb.cool/assets/t/mockmock','https://asset.cnb.cool/files/redirect','https://asset.cnb.cool.evil.invalid/assets/t/mockmock']){
  const {e,calls}=domestic({alt});assert.equal((await e.check()).state,'invalid')
  assert.ok(!calls.includes(alt));assert.ok(!calls.some(x=>x.startsWith(relay)))
 }
 for(const x of [{doc:{prerelease:true}},{doc:{draft:true}},{doc:{tag_name:'v0.0.5/../x'}},{doc:{assets:[{name:signedName},{name:payload.asset,size:10}]}},{body:signed({...payload,tag:'v2.0.0'})},{body:'{}'}]){
  const {e,calls}=domestic(x);assert.equal((await e.check()).state,'invalid');assert.ok(!calls.some(x=>x.startsWith(relay)))
 }
 const corrupt=domestic({pkg:Buffer.alloc(file.length)}),r=await corrupt.e.check(),d=path.join(temp(t),'bad.zip')
 await assert.rejects(corrupt.e.download(r.manifest,d),{reason:'invalid'});assert.ok(!fs.existsSync(d));assert.ok(!corrupt.calls.some(x=>x.startsWith(relay)))
})
test('Network drop mid-ZIP discards partial GitHub bytes, but a local write failure or cancellation never triggers a mirror',async t=>{
 const {e,calls}=domestic({primary:()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([1,2,3]))},pull(c){c.error(new Error('reset'))}}))})
 const r=await e.check(),d=path.join(temp(t),'network.zip')
 assert.equal(r.viaRelay,false)
 await e.download(r.manifest,d);assert.deepEqual(fs.readFileSync(d),file)
 calls.length=0
 await assert.rejects(e.download(r.manifest,d),{code:'EEXIST'})
 await assert.rejects(e.download(r.manifest,d,()=>{},AbortSignal.abort()),{reason:'cancelled'})
 assert.ok(!calls.some(x=>x.startsWith(cnb)))
})

test('An explicit download route stays on that channel even after a failed transfer',async t=>{
 const d=temp(t)
 const {e,calls}=domestic({primary:()=>new Response(file)})
 const m=(await e.check()).manifest
 for(const channel of ['CNB','GitHub']){
  calls.length=0
  const out=path.join(d,channel+'.zip')
  await e.download(m,out,undefined,undefined,channel)
  assert.deepEqual(calls,[channel==='CNB'?cnb+'/download/'+tag+'/'+payload.asset:assetUrl(tag,payload.asset)])
  assert.deepEqual(fs.readFileSync(out),file)
 }
 calls.length=0
 await assert.rejects(e.download(m,path.join(d,'bad.zip'),undefined,undefined,'unknown'))
 assert.deepEqual(calls,[])
 const off=domestic(),via=(await off.e.check()).manifest
 off.calls.length=0
 await assert.rejects(off.e.download(via,path.join(d,'rejected.zip'),undefined,undefined,'GitHub'))
 assert.ok(off.calls.length);assert.ok(off.calls.every(url=>url.startsWith('https://github.com/')))
 assert.equal(fs.existsSync(path.join(d,'rejected.zip')),false)
})
