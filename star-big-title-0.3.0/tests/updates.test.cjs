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
function harness({wrong=false,build=tag,manifest=signed(),offline=false,partial=false,tagless=false,packageData=file,revision=local}={}){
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
 const client=feed({version,revision,cache,publicKey:pair.publicKey,fetcher})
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
function sameVersion(commit){
 return signed({...payload,version,tag:'v'+version,commit,asset:'Star-Latitude-'+version+'-win-x64.zip'})
}
test('a new commit alone cannot install anything. ETag still checks main at each launch',async()=>{
 const {client,calls}=harness({build:'v'+version,manifest:sameVersion(local)})
 for(let i=0;i<2;i++){
  const r=await client.check()
  assert.equal(r.source,'different');assert.equal(r.state,'matched');assert.equal(r.manifest,undefined)
  assert.equal(r.releaseCommit,local)
 }
 assert.equal(calls.length,6);assert.equal(calls[3][1].headers['if-none-match'],'"abc"')
 assert.equal((await harness({build:'v0.1.2'}).client.check()).state,'local-newer')
 assert.equal((await harness({tagless:true}).client.check()).state,'no-release')
 assert.equal((await harness({offline:true}).client.check()).state,'offline')
 assert.equal((await harness({partial:true,build:'v'+version,manifest:sameVersion(local)}).client.check()).state,'matched')
 assert.equal((await harness({manifest:'{}'}).client.check()).state,'invalid')
})
test('same version with another signed revision is explained, never offered or downloaded',async()=>{
 for(const partial of [false,true]){
  const {client,calls}=harness({build:'v'+version,partial,manifest:sameVersion(sha)})
  const v=await client.check()
  assert.equal(v.current,local);assert.equal(v.releaseCommit,sha)
  assert.equal(v.state,'different-build');assert.equal(v.manifest,undefined)
  assert.equal(v.source,partial?'unknown':'different')
  assert.ok(!calls.some(([url])=>url.endsWith('.zip')))
 }
 // Even when main matches this PC, the tag may contain a different build.
 const fromMain=await harness({build:'v'+version,revision:sha,manifest:sameVersion(local)}).client.check()
 assert.equal(fromMain.source,'same');assert.equal(fromMain.state,'different-build')
})
test('no local ID or invalid same-version signature cannot imply a match',async()=>{
 const {client,calls}=harness({revision:'',build:'v'+version,manifest:sameVersion(sha)})
 const result=await client.check()
 assert.equal(result.state,'build-unknown');assert.equal(result.source,'unknown')
 assert.equal(result.current,'');assert.equal(result.manifest,undefined)
 assert.ok(!calls.some(([u])=>u===api+'/commits/v'+version))
 for(const manifest of ['{}',signed(),sameVersion('not-a-commit')]){
  const invalid=await harness({build:'v'+version,manifest}).client.check()
  assert.equal(invalid.state,'invalid');assert.equal(invalid.manifest,undefined)
 }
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
function limited({status=403,headers={},cache={},redirect,manifest=signed(),installed=version,apiDown=false,linkDown=false}={}){
 const calls=[]
 const start='https://github.com/'+project+'/releases/latest/download/'+signedName
 const dest=start.replace('/latest/download/','/download/'+tag+'/')
 const client=feed({version:installed,revision:local,cache,publicKey:pair.publicKey,fetcher:async(url,opt)=>{
  calls.push(url)
  assert.equal(opt.credentials,'omit');assert.equal(opt.method,'GET')
  if(url.startsWith(api+'/')){
   if(apiDown)throw Error('unreachable')
   if(status!==200)return new Response(null,{status,headers})
   if(url===api+'/commits/main')return new Response(local)
   return Response.json({tag_name:tag,draft:false,prerelease:false})
  }
  if(linkDown)throw Error('link offline')
  if(url===start)return Response.redirect(redirect||dest)
  if(url===dest)return new Response(manifest)
  throw Error('unexpected request')
 }})
 return {client,calls,cache,start,dest}
}
test('respect the REST reset across launches and check the stable signature separately',async t=>{
 const dir=temp(t),a=stateStore(dir)
 const reset=Math.floor(Date.now()/1000)+360
 const h=limited({cache:a.cache,headers:{'x-ratelimit-remaining':'0','x-ratelimit-reset':String(reset)}})
 const r=await h.client.check()
 assert.equal(r.state,'available');assert.equal(r.manifest.version,incoming)
 assert.equal(r.source,'unknown');assert.equal(r.viaRelease,true)
 assert.equal(r.resumeAt,reset*1000+1000)
 assert.deepEqual(h.calls,[api+'/commits/main',h.start,h.dest])
 a.log(r.state)
 const cache=stateStore(dir).cache
 const next=limited({cache,status:200,installed:incoming,manifest:signed({...payload,commit:local})})
 const same=await next.client.check()
 assert.equal(same.state,'matched');assert.equal(same.latest,tag);assert.equal(same.source,'unknown')
 assert.equal(same.manifest,undefined);assert.deepEqual(next.calls,[h.start,h.dest])
 cache.apiResume=Date.now()-1000
 const ok=await next.client.check()
 assert.equal(ok.state,'matched');assert.equal(ok.source,'same')
 assert.equal(ok.resumeAt,0);assert.equal(cache.apiResume,undefined)
 assert.deepEqual(next.calls.slice(2),[api+'/commits/main',api+'/releases/latest',next.dest])
 const alt=await limited({installed:incoming}).client.check()
 assert.equal(alt.state,'different-build');assert.equal(alt.releaseCommit,sha);assert.equal(alt.manifest,undefined)
})
test('429 retry-after, unavailable API and failure of the public release link',async()=>{
 for(const [value,minimum] of [['90',90000],[new Date(Date.now()+125000).toUTCString(),123000],['invalid',60000]]){
  const h=limited({status:429,headers:{'retry-after':value}}),start=Date.now()
  const info=await h.client.check()
  assert.ok(info.resumeAt>=start+minimum);assert.equal(info.state,'available')
 }
 assert.equal((await limited({apiDown:true}).client.check()).state,'available')
 assert.equal((await limited({apiDown:true,linkDown:true}).client.check()).state,'offline')
 assert.equal((await limited({linkDown:true}).client.check()).state,'rate')
})
test('require a stable tag, same project and authentic signature on the release link',async()=>{
 const h=limited()
 for(const redirect of [h.dest.replace(project,'other/project'),h.dest.replace(tag,'v4.0.0-rc'),h.dest+'?debug',h.dest.replace('https:','http:')]){
  const trial=limited({redirect})
  const r=await trial.client.check()
  assert.equal(r.state,'invalid');assert.equal(r.manifest,undefined)
  assert.deepEqual(trial.calls,[api+'/commits/main',h.start])
 }
 const damaged=JSON.parse(signed());damaged.signature=Buffer.alloc(64).toString('base64')
 for(const manifest of ['{}',' '.repeat(65537),JSON.stringify(damaged),signed({...payload,tag:'v2.0.0'}),signed({...payload,project:'other/project'})]){
  const r=await limited({manifest}).client.check()
  assert.equal(r.state,'invalid');assert.equal(r.manifest,undefined)
 }
 const older=await limited({installed:'9.0.0'}).client.check()
 assert.equal(older.state,'local-newer');assert.equal(older.manifest,undefined)
})
test('unread markers survive an upgrade until the specific topic changes',t=>{
 const dir=temp(t),f=path.join(dir,'updates.json')
 fs.writeFileSync(f,JSON.stringify({version:1,viewed:{'0.4.11':['guide','updates','armory','foot','chart','geodb','unknown','clocks','title']}}))
 const a=stateStore(dir)
 // 0.5.2 also changes the foot/ground, armory and chart topics. Clock was not touched.
 assert.deepEqual([...a.read],['clocks']);assert.ok(!a.read.has('foot'));assert.ok(!a.read.has('chart'))
 assert.ok(!a.read.has('title'))
 assert.ok(!a.read.has('armory'));assert.ok(!a.read.has('geodb'))
 assert.equal(a.seen('fly'),true)
 const again=stateStore(dir)
 assert.ok(again.read.has('fly'));assert.ok(!again.read.has('geodb'));assert.ok(!again.read.has('chart'));assert.ok(!again.read.has('foot'));assert.ok(!again.read.has('armory'))
 assert.ok(!again.read.has('updates'));assert.ok(again.seen('updates'))
 assert.ok(stateStore(dir).read.has('updates'))
 // From 0.5.0 account for the hotfix AND the new feature release.
 fs.writeFileSync(f,JSON.stringify({version:1,viewed:{'0.5.0':['updates','title','interiors','feedback','geodb','audio','chart','armory','foot','clocks']}}))
 const hotfix=stateStore(dir)
 assert.deepEqual([...hotfix.read],['clocks'])
 assert.ok(hotfix.seen('title'))
 assert.ok(stateStore(dir).read.has('title'))
 // 0.6.1 introduced a new title style. Reading it in 0.5.1 no longer covers the change.
 assert.ok(notes.history.find(h=>h.version==='0.6.1').changes.some(row=>row[0]!=='baseline'&&row[1]==='title'))
 fs.writeFileSync(f,JSON.stringify({version:1,viewed:{'0.5.1':['foot','title','armory','chart','clocks','updates','decks','interiors','fly']}}))
 assert.deepEqual([...stateStore(dir).read],['clocks'])
 // Crossing intervening releases resets foot, even if a later release doesn't cover it.
 fs.writeFileSync(f,JSON.stringify({version:1,viewed:{'0.4.3':['foot','geodb','chart']}}))
 assert.deepEqual([...stateStore(dir).read],[])
})

test('A running client checks on schedule or resume only when idle and permitted and stops on close',()=>{
 const {watchReleases}=require('../src/update-manager.cjs'),power=new (require('node:events').EventEmitter)()
 const period=30*60*1000
 let now=period*10,callback,cleared=false,enabled=false,calls=0,busy=false,checked=0
 const updates={read:()=>({busy,checked}),check:()=>{calls++;checked=now}}
 const stop=watchReleases({updates,canCheck:()=>enabled,clock:()=>now,power,
  set:(f,delay)=>{assert.equal(delay,60000);callback=f;return 13},clear:id=>{assert.equal(id,13);cleared=true}})
 now+=period;callback();assert.equal(calls,0)
 enabled=true;busy=true;power.emit('resume');assert.equal(calls,0)
 busy=false;power.emit('resume');callback();assert.equal(calls,1)
 now+=period-1;callback();assert.equal(calls,1)
 now+=1;callback();assert.equal(calls,2)
 now+=period*5;power.emit('resume');callback();assert.equal(calls,3)
 // A manual check also postpones polling.
 now+=period-1;checked=now;now+=10;callback();assert.equal(calls,3)
 now+=period;callback();assert.equal(calls,4)
 now-=period*3;callback();callback();assert.equal(calls,5)
 stop();assert.ok(cleared);assert.equal(power.listenerCount('resume'),0)
 now+=period;power.emit('resume');callback();assert.equal(calls,5)
})

test('orientation is shown once per installed release and separate from the help indicator',t=>{
 const dir=temp(t),file=path.join(dir,'updates.json')
 fs.writeFileSync(file,JSON.stringify({version:1,viewed:{'0.4.11':['guide','orientation']}}))
 const current=stateStore(dir)
 assert.ok(!current.read.has('orientation')&&!current.read.has('guide'))
 assert.ok(current.seen('orientation'))
 const again=stateStore(dir)
 assert.ok(again.read.has('orientation')&&!again.read.has('guide'))
 assert.ok(again.seen('guide'))
 assert.ok(stateStore(dir).read.has('guide'))
})
