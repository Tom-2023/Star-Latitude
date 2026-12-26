'use strict'
// Run with node --test tools/community/test-service.cjs. All HTTP is local.
// Each test receives an isolated temporary directory and disposable test tokens.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const {DatabaseSync}=require('node:sqlite')
const {spawnSync}=require('node:child_process')
const {create}=require('./server.cjs')
const A='test-credential-a',B='test-credential-b'
const auth=new Map([[A,'internal-alice'],[B,'internal-bob'],['test-other-device','internal-alice']])
const item=(n=1)=>({
 schema:1,id:n.toString(16).padStart(32,'0'),title:'奥里森 '+n,author:'云海舰队',
 kind:'story',description:'从空港开始',allowRemix:true,trigger:{event:'manual'},theme:'atlas',
 scenes:[{asset:'system',zh:'从空港开始',en:'Start at the spaceport.',seconds:6}]
})
const base='/v1/works'
function validate(doc){
 if(!doc||doc.schema!==1)throw Error('internal validation details should never be returned')
 const {privateNote,...out}=doc
 return out
}
function sandbox(t){
 const folder=path.resolve(__dirname,'../../out/isolated-test')
 fs.mkdirSync(folder,{recursive:true})
 const dir=fs.mkdtempSync(path.join(folder,'community-'))
 t.after(()=>{
  const real=fs.realpathSync(dir)
  assert.equal(path.dirname(real),fs.realpathSync(folder))
  assert.match(path.basename(real),/^community-[A-Za-z0-9]+$/)
  assert.equal(fs.lstatSync(dir).isSymbolicLink(),false)
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
 })
 return dir
}
function client(origin){
 assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
 return async function call(method='GET',target=base,doc=undefined,token=A,headers={},expect=200){
  const opts={method,headers:{...(token?{Authorization:'Bearer '+token}:{}),
    ...(doc!==undefined?{'Content-Type':'application/json; charset=utf-8'}:{}),...headers}}
  if(doc!==undefined)opts.body=typeof doc==='string'||Buffer.isBuffer(doc)?doc:JSON.stringify(doc)
  const res=await fetch(origin+target,{...opts,redirect:'error',signal:AbortSignal.timeout(9000)})
  const raw=await res.text()
  assert.equal(res.status,expect,method+' '+target+' '+raw.slice(0,70))
  assert.equal(res.headers.get('cache-control'),'no-store')
  assert.equal(res.headers.get('access-control-allow-origin'),null)
  assert.doesNotMatch(raw,/test-credential|internal-alice|internal-bob|internal validation details|sqlite|node_modules/i)
  const data=JSON.parse(raw)
  if(expect>=400)assert.deepEqual(Object.keys(data),['error'])
  return data
 }
}
async function fixture(t,extra={}){
 const dir=sandbox(t)
 const config={dir,port:0,auth,validate,...extra}
 const app=create(config)
 t.after(()=>app.close())
 const origin=await app.start()
 assert.equal(await app.start(),origin)
 return {dir,config,app,origin,call:client(origin)}
}
function raw(origin,{headers={},path=base,method='GET',write}={}){
 return new Promise((resolve,reject)=>{
  const req=http.request(origin+path,{method,headers:{Authorization:'Bearer '+A,...headers}},res=>{
   let data=''
   res.setEncoding('utf8')
   res.on('data',chunk=>{data+=chunk})
   res.on('end',()=>resolve([res.statusCode,JSON.parse(data)]))
   res.on('error',reject)
  })
  req.setTimeout(5000,()=>req.destroy(Error('local timeout')))
  req.on('error',reject)
  if(write)write(req)
  else req.end()
 })
}
test('all routes require an exact local host, no browser origin, one valid bearer',async t=>{
 const {call,origin}=await fixture(t)
 for(const [method,path] of [['GET',base],['GET',base+'/'+item().id],['POST',base],
  ['POST',base+'/'+item().id+'/like'],['DELETE',base+'/'+item().id]]){
  assert.equal((await call(method,path,undefined,null,{},401)).error,'auth')
 }
 await call('GET',base,undefined,'invalid',{},401)
 await call('GET',base,undefined,A,{Origin:'null'},403)
 await call('GET',base,undefined,A,{Origin:'https://example.invalid'},403)
 assert.deepEqual(await raw(origin,{headers:{Host:'example.invalid'}}),[403,{error:'source'}])
 assert.deepEqual(await raw(origin,{headers:{Authorization:['Bearer '+A,'Bearer '+B]}}),[401,{error:'auth'}])
 await call('GET',base+'?token=foo',undefined,A,{},404)
 await call('GET',base+'/'+item(15).id.toUpperCase(),undefined,A,{},404)
 await call('PATCH',base,{},A,{},405)
 assert.deepEqual(await call(),{revision:0,items:[]})
})
test('the validator controls public fields; malformed, oversized and encoded bodies are rejected',async t=>{
 const {call,origin}=await fixture(t)
 for(const [doc,code] of [[null,422],[{},422],[{work:item()},422],[{...item(),id:'../tmp'},422],
   [{...item(),id:[item().id]},422],[{...item(),title:' \n'},422],[{...item(),author:null},422],
   [{...item(),kind:'code'},422],[{...item(),owner:'no'},422],[{...item(),token:'hidden'},422],
   ['{',400],[Buffer.from([0xff,0xff]),400],['X'.repeat(3*1024*1024+1),413]]){
  await call('POST',base,doc,A,{},code)
 }
 await call('POST',base,item(),A,{'Content-Type':'text/plain'},415)
 await call('POST',base,item(),A,{'Content-Encoding':'gzip'},415)
 const chunked=await raw(origin,{method:'POST',headers:{'Content-Type':'application/json','Transfer-Encoding':'chunked'},
  write(req){req.write(Buffer.alloc(3*1024*1024,32));req.end('[]')}})
 assert.deepEqual(chunked,[413,{error:'size'}])
 assert.equal((await call()).revision,0)
 const accepted={...item(),privateNote:'do not save'}
 assert.deepEqual(await call('POST',base,accepted,A,{},201),{work:item()})
 assert.deepEqual(await call('GET',base+'/'+item().id),{work:item()})
})
test('two accounts, same public author, independent likes, revision and author-only withdrawal',async t=>{
 const {call,dir}=await fixture(t)
 const a=item(1),b={...item(2),kind:'sound',audio:{format:'sample',bytes:1}}
 const url=base+'/'+a.id,like=url+'/like'
 await call('POST',base,a,A,{},201)
 await call('POST',base,b,B,{},201)
 await call('POST',base,a,B,{},409)
 assert.deepEqual((await call()).items.map(x=>[x.title,x.mine,x.likes,x.liked]),[[b.title,false,0,false],[a.title,true,0,false]])
 await call('DELETE',url,undefined,B,{},403)
 await call('POST',like,{liked:'false'},A,{},400)
 await call('POST',like,{liked:true,as:'someone'},B,{},400)
 assert.deepEqual(await call('POST',like,{liked:true},A),{likes:1,liked:true})
 assert.deepEqual(await call('POST',like,{liked:true},'test-other-device'),{likes:1,liked:true})
 assert.equal((await call()).revision,3)
 assert.deepEqual(await call('POST',like,{liked:true},B),{likes:2,liked:true})
 assert.deepEqual(await call('POST',like,{liked:false},A),{likes:1,liked:false})
 assert.equal((await call()).items[1].liked,false)
 const result=await call('GET',base,undefined,B)
 assert.equal(result.items[1].liked,true)
 assert.equal(result.items[1].mine,false)
 assert.equal(result.items[0].mine,true)
 assert.deepEqual(Object.keys(result.items[0]).sort(),['author','id','kind','liked','likes','mine','title','updated'])
 assert.deepEqual(await call('DELETE',url),{ok:true})
 assert.equal((await call()).revision,6)
 await call('GET',url,undefined,A,{},404)
 await call('POST',like,{liked:true},A,{},404)
 await call('DELETE',url,undefined,A,{},404)
 assert.doesNotMatch(fs.readFileSync(path.join(dir,'publications-v1.sqlite')).toString('latin1'),/test-credential|internal-alice|internal-bob/)
})
test('concurrent publishers and votes cannot duplicate state',async t=>{
 const {origin,call}=await fixture(t)
 const post=()=>fetch(origin+base,{method:'POST',headers:{Authorization:'Bearer '+A,'Content-Type':'application/json'},body:JSON.stringify(item())}).then(async r=>{await r.json();return r.status})
 const results=await Promise.all(Array.from({length:7},post))
 assert.deepEqual(results.sort(),[201,409,409,409,409,409,409])
 await Promise.all(Array.from({length:8},()=>call('POST',base+'/'+item().id+'/like',{liked:true},B)))
 const state=await call()
 assert.equal(state.revision,2)
 assert.equal(state.items[0].likes,1)
})
test('bounded latest index holds 100 entries, older works remain addressable',async t=>{
 const people=new Map(['a','b','c'].map(n=>[n,'account-'+n]))
 const {call}=await fixture(t,{auth:people})
 for(let n=1;n<=103;n++)await call('POST',base,item(n),'abc'[n%3],{},201)
 const list=await call('GET',base,undefined,'a')
 assert.equal(list.revision,103)
 assert.equal(list.items.length,100)
 assert.deepEqual(list.items.map(x=>x.id),Array.from({length:100},(_,i)=>item(103-i).id))
 assert.ok(list.items.every((x,i)=>i===0||x.updated<list.items[i-1].updated))
 assert.deepEqual(await call('GET',base+'/'+item(1).id,undefined,'b'),{work:item(1)})
})
test('per-account limits and size quotas are independent; deletion frees capacity',async t=>{
 const {call}=await fixture(t,{limits:{writes:3,reads:1,bytes:Buffer.byteLength(JSON.stringify(item()))}})
 await call('POST',base,item(),A,{},201)
 assert.equal((await call('POST',base,item(2),A,{},507)).error,'quota')
 await call('DELETE',base+'/'+item().id,undefined,A)
 await call('POST',base,item(3),A,{},429)
 await call('POST',base,item(3),B,{},201)
 assert.equal((await call()).revision,3)
 await call('GET',base,undefined,A,{},429)
 assert.equal((await call('GET',base,undefined,B)).items.length,1)
})
test('publication, vote and deletion roll back together with the catalog revision on failed writes',async t=>{
 const {call,dir,app,config}=await fixture(t)
 const file=path.join(dir,'publications-v1.sqlite')
 await call('POST',base,item(),A,{},201)
 const db=new DatabaseSync(file)
 try{
  db.exec("CREATE TRIGGER fail_revision BEFORE UPDATE ON catalog BEGIN SELECT RAISE(ABORT,'test-only failure');END")
  await call('POST',base,item(2),A,{},500)
  await call('POST',base+'/'+item().id+'/like',{liked:true},A,{},500)
  await call('DELETE',base+'/'+item().id,undefined,A,{},500)
  const r=await call()
  assert.equal(r.revision,1)
  assert.equal(r.items.length,1)
  assert.equal(r.items[0].likes,0)
  db.exec('DROP TRIGGER fail_revision')
 }finally{db.close()}
 await call('POST',base+'/'+item().id+'/like',{liked:true},B)
 await app.close()
 await app.close()
 const again=create(config)
 t.after(()=>again.close())
 const second=client(await again.start())
 const r=await second('GET',base,undefined,B)
 assert.equal(r.revision,2)
 assert.equal(r.items[0].liked,true)
 assert.equal(r.items[0].mine,false)
 assert.deepEqual(await second('GET',base+'/'+item().id),{work:item()})
})
test('configuration is private, explicitly initialized, never overwritten and no tokens on stdout',async t=>{
 const dir=sandbox(t),file=path.join(dir,'config.json')
 const init=()=>spawnSync(process.execPath,[require.resolve('./server.cjs'),'--init','--config',file],{encoding:'utf8',windowsHide:true,timeout:5000})
 const first=init()
 assert.equal(first.status,0)
 const state=fs.readFileSync(file,'utf8'),data=JSON.parse(state)
 assert.equal(data.accounts.length,2)
 for(const {token} of data.accounts){
  assert.match(token,/^[0-9a-f]{64}$/)
  assert.ok(!first.stdout.includes(token)&&!first.stderr.includes(token))
 }
 assert.notEqual(init().status,0)
 assert.equal(fs.readFileSync(file,'utf8'),state)
 assert.throws(()=>create({dir,validate,auth:new Map()}))
 assert.throws(()=>create({dir,validate,auth,limits:{bytes:Infinity}}))
 assert.throws(()=>create({dir,validate,auth,port:65536}))
})
const realFormat=path.resolve(__dirname,'../../star-big-title-0.3.0/src/workshop-format.cjs')
test('production story format can publish and read back an approved local asset',{skip:!fs.existsSync(realFormat)},async t=>{
 const {validate}=require(realFormat)
 const {call}=await fixture(t,{validate})
 const sample=validate(item())
 const saved=await call('POST',base,sample,A,{},201)
 assert.deepEqual(await call('GET',base+'/'+item().id),saved)
})
