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
function harness({wrong=false,build=tag,manifest=signed(),offline=false,partial=false,tagless=false,packageData=file}={}){
 const calls=[],cache={}
 async function fetcher(url,options){
  calls.push([url,options])
  if(offline)throw Error('offline')
  if(url.startsWith(api+'/commits/')){
   if(partial)throw Error('no commit')
   if(options.headers['if-none-match']==='"abc"')return new Response(null,{status:304})
   return new Response(sha,{headers:{etag:'"abc"'}})
  }
  if(url===api+'/releases/latest')return tagless?new Response(null,{status:404}):Response.json({tag_name:build,draft:false,prerelease:false})
  if(url.endsWith('/'+signedName))return new Response(manifest)
  if(url.endsWith('/'+payload.asset))return Response.redirect(wrong?'https://example.org/fake':'https://release-assets.githubusercontent.com/test')
  if(url==='https://release-assets.githubusercontent.com/test')return new Response(packageData)
  throw Error('Unexpected URL')
 }
 const client=feed({version,revision:local,cache,publicKey:pair.publicKey,fetcher})
 return {client,calls}
}
function temp(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sl-feed-test-'))
 t.after(()=>{for(const f of fs.readdirSync(root))fs.unlinkSync(path.join(root,f));fs.rmdirSync(root)})
 return root
}
test('stable versions only, no downgrade or arbitrary remote locations',()=>{
 assert.equal(newer('0.10.0','0.9.9'),true)
 for(const x of [version,'0.1.1','0.4.03','1.1.1-rc','1.1.1.0','/..','2.0.0+git'])assert.equal(newer(x,version),false)
 for(const patch of [{version:'0.4.0'},{asset:'file:///run.exe'},{commit:'abcd'},{bytes:0},{sha256:'wrong'},{channel:'preview'},{changes:[]},{project:'unknown'}])
  assert.throws(()=>verify(signed({...payload,...patch}),tag,pair.publicKey))
 assert.throws(()=>verify(signed(),tag))
 const box=JSON.parse(signed());box.payload=Buffer.from(JSON.stringify({...payload,bytes:20})).toString('base64')
 assert.throws(()=>verify(JSON.stringify(box),tag,pair.publicKey))
})
test('a new commit alone cannot install anything. ETag still checks main at each launch',async()=>{
 const {client,calls}=harness({build:'v'+version})
 for(let i=0;i<2;i++){
  const r=await client.check()
  assert.equal(r.source,'different');assert.equal(r.state,'current');assert.equal(r.manifest,undefined)
 }
 assert.equal(calls.length,4);assert.equal(calls[2][1].headers['if-none-match'],'"abc"')
 assert.equal((await harness({build:'v0.1.2'}).client.check()).state,'current')
 assert.equal((await harness({tagless:true}).client.check()).state,'no-release')
 assert.equal((await harness({offline:true}).client.check()).state,'offline')
 assert.equal((await harness({partial:true,build:'v'+version}).client.check()).state,'partial')
 assert.equal((await harness({manifest:'{}'}).client.check()).state,'invalid')
})
test('download verified bytes only. A modified, truncated or oversized file is removed',async t=>{
 const folder=temp(t),dest=path.join(folder,'candidate.zip')
 for(const packageData of [file.subarray(0,15),Buffer.alloc(file.length),Buffer.alloc(file.length+1)]){
  const {client}=harness({packageData})
  const info=await client.check();assert.equal(info.state,'available')
  await assert.rejects(client.download(info.manifest,dest));assert.ok(!fs.existsSync(dest))
 }
 const {client}=harness()
 const {manifest}=await client.check()
 const seen=[];await client.download(manifest,dest,n=>seen.push(n))
 assert.equal(seen.at(-1),100);assert.ok(fs.readFileSync(dest).equals(file))
 await assert.rejects(client.download(manifest,dest))
})
test('reject external, plaintext and credentialed redirects before a request',async t=>{
 const h=harness({wrong:true})
 await assert.rejects(h.client.download(payload,path.join(temp(t),'file')))
 assert.equal(h.calls.length,1)
 for(const u of ['https://bad.github.com','https://github.com@evil.com','http://github.com','https://api.github.com:444']){
  await assert.rejects(get(u,{fetcher:()=>assert.fail('untrusted host')}))
 }
})
test('read indicators survive relaunch, stay per-topic and reset on new releases',t=>{
 const dir=temp(t),a=stateStore(dir)
 assert.equal(a.seen('guide'),true);assert.ok(a.seen('updates'));assert.ok(!a.seen('__proto__'))
 assert.deepEqual([...stateStore(dir).read],['guide','updates'])
 const f=path.join(dir,'updates.json')
 const data=JSON.parse(fs.readFileSync(f))
 data.viewed={'0.1.2':['guide','updates']};fs.writeFileSync(f,JSON.stringify(data))
 assert.equal(stateStore(dir).read.size,0)
 fs.writeFileSync(path.join(dir,'StarLatitude.release'),[project,version,local].join('\n'))
 assert.equal(identity(dir),local)
})
