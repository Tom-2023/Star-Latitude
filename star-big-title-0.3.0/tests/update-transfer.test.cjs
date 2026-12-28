'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {feed,project,assetUrl,cnb,signedName}=require('../src/update-feed.cjs')
const {inspect}=require('../src/update-integrity.cjs')
const file=Buffer.alloc(85023,42),version='1.1.0',tag='v'+version,commit='3'.repeat(40)
const sha256=b=>crypto.createHash('sha256').update(b).digest('hex')
const m={version,tag,project,asset:'Star-Latitude-'+version+'-win-x64.zip',commit,bytes:file.length,sha256:sha256(file),schema:1,channel:'stable',date:'2026-12-28',changes:[['fix','downloads','断点续传','Resume downloads']]}
const pair=crypto.generateKeyPairSync('ed25519')
function signed(o=m){const b=Buffer.from(JSON.stringify(o));return JSON.stringify({payload:b.toString('base64'),signature:crypto.sign(null,b,pair.privateKey).toString('base64')})}
function setup(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'星纬-断点-'))
 t.after(()=>fs.rmSync(root,{force:true,recursive:true}))
 const folder=path.join(root,'cache'),target=path.join(root,'new.zip'),part=path.join(folder,m.sha256+'.part')
 const engine=(fetcher,options)=>feed({version:'1.0.0',revision:commit,partialDir:folder,allowMirror:true,fetcher,publicKey:pair.publicKey,...options})
 return {folder,root,target,part,engine}
}
const range=(pos,extra={})=>new Response(file.subarray(pos),{status:206,headers:{'content-range':'bytes '+pos+'-'+(file.length-1)+'/'+file.length,...extra}})
function body(parts,fail=false){
 return {status:200,headers:new Headers(),body:{async *[Symbol.asyncIterator](){for(const x of parts)yield typeof x==='function'?x():x;if(fail)throw Error('closed')}}}
}
test('Broken GitHub body resumes with a verified byte range through the CNB redirect',async t=>{
 const {target,engine,part}=setup(t),calls=[]
 const e=engine(async(url,init)=>{
  calls.push([url,init.headers.range])
  if(url===assetUrl(tag,m.asset))return body([file.subarray(0,4102)],true)
  if(url.startsWith(cnb))return new Response(null,{status:302,headers:{location:'https://asset.cnb.cool/assets/t/resumetesting'}})
  return range(4102)
 })
 await e.download(m,target)
 assert.equal(calls.length,3);assert.deepEqual(calls.map(x=>x[1]),[undefined,'bytes=4102-','bytes=4102-'])
 assert.deepEqual(fs.readFileSync(target),file);assert.ok(!fs.existsSync(part))
})
test('Slow drip switches with partial bytes. The manual source never switches itself',async t=>{
 const {target,engine}=setup(t),calls=[],reports=[];let now=10
 const e=engine(async(url,init)=>{
  calls.push(url)
  if(url.startsWith(cnb))return range(5)
  return body([()=>{now+=18000;return file.subarray(0,5)},file.subarray(5)])
 },{limits:{clock:()=>now,minRate:1000,windowMs:15000}})
 await e.download(m,target,(p,b,c,d)=>reports.push([p,c,d.cause]))
 assert.equal(calls.length,2);assert.ok(reports.some(x=>x[2]==='slow'));assert.equal(reports.at(-1)[0],100)
 calls.length=0
 await e.download(m,target+'.manual',undefined,undefined,'GitHub')
 assert.equal(calls.length,1)
})
test('Pause, relaunch, re-hash the local prefix and resume only the same asset',async t=>{
 const {target,part,engine}=setup(t),ac=new AbortController()
 const e=engine(async()=>body([file.subarray(0,20),()=>{ac.abort();return file.subarray(20)}]))
 await assert.rejects(e.download(m,target,undefined,ac.signal),{reason:'cancelled'})
 assert.equal(fs.statSync(part).size,20);assert.equal(fs.existsSync(target),false)
 let req
 const resumed=engine(async(url,init)=>{req=init.headers.range;return range(20)})
 await resumed.download(m,target)
 assert.equal(req,'bytes=20-');assert.deepEqual(fs.readFileSync(target),file)
})
test('Manual mid-stream switch does not redownload the prefix or install twice',async t=>{
 const {target,part,engine}=setup(t),control={},calls=[]
 const e=engine(async(url,init)=>{
  calls.push([url,init.headers.range])
  if(url.startsWith(cnb))return range(1024)
  return body([file.subarray(0,1024),()=>{assert.equal(control.route('CNB'),true);return file.subarray(1024)}])
 })
 await e.download(m,target,undefined,undefined,'GitHub',control)
 assert.equal(calls.length,2);assert.equal(calls[1][1],'bytes=1024-');assert.equal(control.route,null)
 assert.ok(!fs.existsSync(part));assert.deepEqual(fs.readFileSync(target),file)
})
test('No range support restarts cleanly. Wrong offset, encoding, total or digest must stop',async t=>{
 const {target,part,engine,folder}=setup(t);fs.mkdirSync(folder)
 for(const response of [range(3),range(2,{'content-range':'bytes 2-85022/99999'}),range(2,{'content-encoding':'gzip'}),new Response(Buffer.alloc(file.length))]){
  fs.writeFileSync(part,file.subarray(0,2))
  let n=0
  await assert.rejects(engine(async()=>{n++;return response}).download(m,target),{reason:'invalid'})
  assert.equal(n,1);assert.ok(!fs.existsSync(part)&&!fs.existsSync(target))
 }
 fs.writeFileSync(part,file.subarray(0,7))
 await engine(async()=>new Response(file)).download(m,target)
 assert.deepEqual(fs.readFileSync(target),file)
})
test('A 416 response discards stale range once. Header stalls trigger automatic failover',async t=>{
 const {target,part,engine,folder}=setup(t);fs.mkdirSync(folder)
 fs.writeFileSync(part,file.subarray(0,7));let n=0
 const e=engine(async(url,opts)=>{
   if(++n===1)return new Response(null,{status:416})
   assert.ok(!opts.headers.range)
   if(n===2)return new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('aborted'))))
   return new Response(file)
 },{limits:{idleMs:30}})
 const live=setTimeout(()=>{},2000);try{await e.download(m,target)}finally{clearTimeout(live)}
 assert.equal(n,3);assert.deepEqual(fs.readFileSync(target),file)
})
test('Same-version repair requires exact signed build and does not allow a normal downgrade',async t=>{
 const {target,engine}=setup(t)
 const e=engine(async url=>url.endsWith(signedName)?new Response(signed()):new Response(file),{version})
 await assert.rejects(e.download(m,target),{reason:'invalid'})
 const allowed=await e.repairManifest('CNB')
 await assert.rejects(e.download({...allowed},target),{reason:'invalid'})
 await e.download(allowed,target)
 assert.deepEqual(fs.readFileSync(target),file)
 await assert.rejects(engine(async()=>new Response(signed({...m,commit:'a'.repeat(40)})),{version}).repairManifest(),{reason:'build-mismatch'})
 await assert.rejects(engine(async()=>new Response('{}'),{version}).repairManifest(),{reason:'invalid'})
})
test('Explicit CNB checks bypass GitHub. Explicit GitHub checks never contact CNB',async t=>{
 const {engine}=setup(t),calls=[]
 const e=engine(async url=>{
  calls.push(url)
  if(url===cnb+'/latest')return Response.json({draft:false,prerelease:false,is_latest:true,tag_name:tag,assets:[{name:signedName},{name:m.asset,size:file.length}]})
  if(url.startsWith(cnb))return new Response(signed())
  throw Error('unreachable')
 })
 assert.equal((await e.check('CNB')).state,'available')
 assert.ok(calls.every(x=>x.startsWith(cnb)));calls.length=0
 assert.equal((await e.check('GitHub')).state,'offline');assert.ok(calls.every(x=>!x.startsWith(cnb)))
})
test('Offline inventory also reports unlisted items and flags damaged, missing, unsafe or duplicate names',async t=>{
 const {root}=setup(t)
 const names=['Star Latitude.exe','StarLatitude.release','resources/app.asar','resources/StarLatitude.Update.exe','Instruments/runtime/resources/app/src/panel-session.cjs','资源/标识.png']
 for(const n of names){const f=path.join(root,n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,n)}
 const list=path.join(root,'SHA256.txt'),data=names.map(x=>sha256(x)+'  '+x+'\n').join('')
 fs.writeFileSync(list,data)
 assert.equal((await inspect(root)).state,'intact')
 fs.writeFileSync(path.join(root,'player.txt'),'keep')
 const extra=await inspect(root)
 assert.equal(extra.state,'damaged')
 assert.equal(extra.blocker,'install-extra')
 assert.equal(extra.extraFiles,1)
 assert.deepEqual(extra.examples,[{kind:'extraFiles',name:'player.txt'}])
 fs.unlinkSync(path.join(root,names[3]));fs.writeFileSync(path.join(root,names[5]),'changed')
 const r=await inspect(root);assert.deepEqual([r.state,r.missing,r.changed,r.checked],['damaged',1,1,6])
 for(const n of ['../x','files\\y','c:sys','CON.exe','a//b','resources/App.asar']){
  fs.writeFileSync(list,data+sha256(n)+'  '+n+'\n')
  assert.equal((await inspect(root)).state,'inventory')
 }
 assert.equal(fs.readFileSync(path.join(root,'player.txt'),'utf8'),'keep')
})
