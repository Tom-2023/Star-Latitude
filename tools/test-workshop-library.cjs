'use strict'
// Temporary directories, disposable credentials and loopback peers only.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {create}=require('../star-big-title-0.3.0/src/workshop-library.cjs')
const {validate}=require('../star-big-title-0.3.0/src/workshop-format.cjs')
const service=require('./community/server.cjs')
const story=validate(require('./community/example-story.json'))
const {scenes,...base}=story
const sound={...base,id:'a'.repeat(32),kind:'sound',audio:{alert:'gearUp',pcm:Buffer.alloc(1600).toString('base64')}}
const root=path.resolve(__dirname,'../out/isolated-test')
function sandbox(t){
 fs.mkdirSync(root,{recursive:true})
 const dir=fs.mkdtempSync(path.join(root,'workshop-local-'))
 t.after(()=>{
  const here=fs.realpathSync(dir)
  assert.equal(path.dirname(here),fs.realpathSync(root))
  assert.match(path.basename(here),/^workshop-local-[a-zA-Z0-9]+$/)
  assert.ok(fs.lstatSync(dir).isDirectory())
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
 })
 return dir
}
async function fake(t,fn){
 const server=http.createServer(fn)
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections()}))
 return 'http://127.0.0.1:'+server.address().port
}
const secret='local-test-credential-only'
test('private by default; enabled ledger and favorite changes persist without credentials',async t=>{
 const dir=sandbox(t)
 const lib=create({dir,validate}),{call,enabled}=lib
 assert.deepEqual(enabled(),[])
 assert.deepEqual(await call('list'),{items:[],revision:0,connected:false})
 assert.deepEqual(fs.readdirSync(dir),[])
 const saved=await call('save',{work:story})
 saved.work.title='changed'
 assert.deepEqual(await call('get',{id:story.id}),{work:story})
 assert.deepEqual(enabled(),[])
 await call('flag',{id:story.id,enabled:true,favorite:true})
 assert.deepEqual(enabled(),[story])
 assert.throws(()=>enabled().pop())
 assert.throws(()=>{enabled()[0].title='mutation'})
 await call('save',{work:sound})
 assert.equal((await call('list')).items[0].kind,'sound')
 assert.deepEqual(create({dir,validate}).enabled(),[story])
 await call('save',{work:{...story,title:'新版'}})
 assert.deepEqual(enabled(),[])
 const item=(await call('list')).items[0]
 assert.equal(item.favorite,true)
 assert.equal(item.title,'新版')
 assert.equal(item.enabled,false)
 const copy=await call('save',{work:story,asCopy:true})
 assert.notEqual(copy.work.id,story.id)
 assert.equal((await call('list')).items.length,3)
 await call('remove',{id:story.id})
 assert.equal((await call('list')).items.length,2)
 await assert.rejects(call('get',{id:story.id}),/missing/)
 await assert.rejects(call('publish',{id:sound.id}),/offline/)
 lib.close()
})
test('corrupt files and links fail closed without touching unrelated files',async t=>{
 const dir=sandbox(t),folder=path.join(dir,'Workshop'),file=path.join(folder,'private-v1.json')
 fs.mkdirSync(folder)
 const target=path.join(dir,'user-note.txt')
 fs.writeFileSync(target,'private text')
 // The Windows sandbox blocks creation of physical links. Exercise both
 // file types via isolated stat results and check that nothing gets written.
 const snapshot=JSON.stringify({version:1,revision:0,items:[]})
 fs.writeFileSync(file,snapshot)
 const original=fs.lstatSync
 const fake=t.mock.method(fs,'lstatSync',function(name,...args){
  const result=original.call(fs,name,...args)
  if(name===file&&result)result.nlink=2
  return result
 })
 for(const corrupt of [false,true]){
  if(corrupt){fake.mock.restore();fs.unlinkSync(file);fs.writeFileSync(file,'{"version":1')}
  const lib=create({dir,validate})
  assert.deepEqual(lib.enabled(),[])
  await assert.rejects(lib.call('save',{work:story}),/storage/)
  assert.equal(fs.readFileSync(target,'utf8'),'private text')
  assert.equal(fs.readFileSync(file,'utf8'),corrupt?'{"version":1':snapshot)
  lib.close()
 }
 const linked=sandbox(t)
 const alias=path.join(linked,'Workshop')
 fs.mkdirSync(alias)
 const link=t.mock.method(fs,'lstatSync',function(name,...args){
  const result=original.call(fs,name,...args)
  if(name===alias&&result)result.isSymbolicLink=()=>true
  return result
 })
 try{
  const lib=create({dir:linked,validate})
  await assert.rejects(lib.call('save',{work:story}),/storage/)
  assert.ok(!fs.existsSync(path.join(alias,'private-v1.json')))
 }finally{link.mock.restore()}
})
test('stale writer, polluted paths and unexpected data cannot replace the good library',async t=>{
 const dir=sandbox(t)
 const a=create({dir,validate}),b=create({dir,validate})
 a.enabled();b.enabled()
 await a.call('save',{work:story})
 await assert.rejects(b.call('save',{work:sound}),/changed/)
 const file=path.join(dir,'Workshop','private-v1.json'),prior=fs.readFileSync(file)
 for(const bad of [{...story,id:'../../x'},{...story,token:secret},{...story,sponsor:'http://not-a-sponsor.invalid'},{...story,scenes:[]}]){
  await assert.rejects(a.call('save',{work:bad}),/format/)
 }
 await assert.rejects(a.call('flag',{id:story.id,enabled:1}),/format/)
 await assert.rejects(a.call('get',{id:'../'+story.id}),/id/)
 assert.deepEqual(fs.readFileSync(file),prior)
 assert.deepEqual((await create({dir,validate}).call('list')).items.map(x=>x.id),[story.id])
})
test('explicit two-account loopback posting, no auto-upload, fetch stays unsaved, likes and withdrawal',async t=>{
 const [a,b]=[1,2].map(()=>create({dir:sandbox(t),validate}))
 const remote=service.create({dir:sandbox(t),auth:new Map([[secret,'person-a'],['another-key','person-b']]),validate})
 const url=await remote.start()
 t.after(async()=>{a.close();b.close();await remote.close()})
 await assert.rejects(a.call('connect',{url,token:'wrong'}),/auth/)
 await a.call('connect',{url,token:secret})
 await b.call('connect',{url,token:'another-key'})
 await a.call('save',{work:story})
 await a.call('save',{work:sound})
 assert.equal((await b.call('browse')).items.length,0)
 for(const work of [story,sound]){
  const id=work.id
  assert.deepEqual(await a.call('publish',{id}),{work})
  await assert.rejects(a.call('publish',{id}),/duplicate/)
  const preview=await b.call('fetch',{id})
  assert.deepEqual(preview,{work})
  assert.equal((await b.call('list')).items.length,0)
  assert.deepEqual(await b.call('like',{id,liked:true}),{likes:1,liked:true})
  await assert.rejects(b.call('unpublish',{id}),/forbidden/)
 }
 const entries=(await a.call('browse')).items
 assert.deepEqual(entries.map(x=>[x.mine,x.liked,x.likes]),[[true,false,1],[true,false,1]])
 await a.call('unpublish',{id:story.id})
 assert.equal((await b.call('browse')).items.length,1)
 assert.equal((await a.call('list')).items.length,2)
 assert.deepEqual(await a.call('disconnect'),{ok:true,connected:false})
 await assert.rejects(a.call('browse'),/offline/)
})
test('invalid endpoints and redirects never forward credentials; failures contain only short codes',async t=>{
 const dir=sandbox(t),lib=create({dir,validate}),{call}=lib
 for(const url of ['file:///C:/notes','http://example.invalid','http://127.0.0.1.example.invalid','http://a:b@127.0.0.1',
  'https://example.invalid/info','https://example.invalid/?token=test','ftp://example.invalid']){
  await assert.rejects(call('connect',{url,token:secret}),e=>['connection','https'].includes(e.message))
 }
 let visits=0
 const sink=await fake(t,(_req,res)=>{visits++;res.end('should not be reached')})
 const redir=await fake(t,(_req,res)=>{res.writeHead(302,{Location:sink});res.end(secret)})
 await assert.rejects(call('connect',{url:redir,token:secret}),e=>e.message==='network')
 assert.equal(visits,0)
 const broken=await fake(t,(_,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({secret,revision:0,items:[{}]}))})
 await assert.rejects(call('connect',{url:broken,token:secret}),e=>e.message==='format')
 await call('save',{work:story})
 assert.ok(!fs.readFileSync(path.join(dir,'Workshop','private-v1.json'),'utf8').includes(secret))
 lib.close()
})
test('disconnect cancels outstanding checks without restoring the session',async t=>{
 const lib=create({dir:sandbox(t),validate})
 let notify
 const started=new Promise(resolve=>{notify=resolve})
 const url=await fake(t,()=>notify())
 const result=assert.rejects(lib.call('connect',{url,token:secret}),/offline/)
 await started
 await lib.call('disconnect')
 await result
 assert.equal((await lib.call('list')).connected,false)
})

test('copy attribution survives saves and second generation; restricted works play but cannot republish',async t=>{
 const peers=[1,2].map(()=>create({dir:sandbox(t),validate}))
 const [a,b]=peers,remote=service.create({dir:sandbox(t),auth:new Map([[secret,'person-a'],['another-key','person-b']]),validate})
 const url=await remote.start()
 t.after(async()=>{a.close();b.close();await remote.close()})
 await a.call('connect',{url,token:secret})
 await b.call('connect',{url,token:'another-key'})
 const original={...story,allowRemix:false}
 await a.call('save',{work:original})
 await a.call('publish',{id:original.id})
 const {work}=await b.call('fetch',{id:original.id})
 const restricted=(await b.call('save',{work,asCopy:true})).work
 const id=restricted.id
 assert.equal((await b.call('list')).items[0].readOnly,true)
 assert.equal(restricted.sourceAuthor,work.author)
 await b.call('flag',{id,enabled:true,favorite:true})
 assert.deepEqual(b.enabled(),[restricted])
 await assert.rejects(b.call('save',{work:{...restricted,allowRemix:true}}),/readonly/)
 await assert.rejects(b.call('publish',{id}),/readonly/)
 const forged={...restricted,id:'0'.repeat(32),author:'Other'}
 await b.call('save',{work:forged})
 await assert.rejects(b.call('publish',{id:forged.id}),/forbidden/)
 await a.call('save',{work:sound})
 await a.call('publish',{id:sound.id})
 const copy=(await b.call('save',{work:sound,asCopy:true})).work
 await assert.rejects(b.call('flag',{id:copy.id,enabled:true}),/manual/)
 const edited={...copy,author:'第二版',sourceAuthor:'changed'}
 const editedCopy=await b.call('save',{work:edited})
 assert.equal(editedCopy.work.sourceAuthor,sound.author)
 const another=await b.call('save',{work:editedCopy.work,asCopy:true})
 assert.equal(another.work.sourceId,sound.id)
 assert.equal(another.work.sourceAuthor,sound.author)
 assert.deepEqual(await b.call('publish',{id:another.work.id}),another)
})

test('unreadable workshop does not retry at frame rate and a user list refresh recovers',async t=>{
 const dir=sandbox(t)
 const lib=create({dir,validate})
 await lib.call('save',{work:story})
 await lib.call('flag',{id:story.id,enabled:true})
 const file=path.join(dir,'Workshop','private-v1.json')
 const data=fs.readFileSync(file)
 fs.writeFileSync(file,'{"incomplete":')
 const second=create({dir,validate})
 const peek=t.mock.method(fs,'lstatSync')
 const empty=second.enabled()
 const count=peek.mock.callCount()
 assert.ok(count>0)
 for(let i=0;i<4200;i++)assert.equal(second.enabled(),empty)
 assert.equal(peek.mock.callCount(),count)
 peek.mock.restore()
 fs.writeFileSync(file,data)
 assert.equal((await second.call('list')).items.length,1)
 assert.deepEqual(second.enabled(),[story])
})
