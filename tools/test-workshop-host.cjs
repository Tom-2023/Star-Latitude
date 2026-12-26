'use strict'
// Real work validation, QR encoding, isolated files. Renderer text never controls a path.
// The only network-capable provider call is stubbed before testing, even for failures.
const {test}=require('node:test')
const {EventEmitter}=require('node:events')
const https=require('node:https')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {create}=require('../star-big-title-0.3.0/src/workshop-host.cjs')
const QRCode=require('../MERIDIAN-1.2/app/node_modules/qrcode-terminal/vendor/QRCode')
const {validate}=require('../star-big-title-0.3.0/src/workshop-format.cjs')
const story=validate(require('./community/example-story.json'))
const {scenes,...base}=story
const pcm=Buffer.alloc(3200,3).toString('base64')
const sound={...base,id:'b'.repeat(32),kind:'sound',audio:{alert:'gearUp',pcm}}
function isolated(t,options={}){
 const parent=path.resolve('out/isolated-test')
 fs.mkdirSync(parent,{recursive:true})
 const dir=fs.mkdtempSync(path.join(parent,'wk-host-'))
 const win={isDestroyed:()=>false},diag=[],responses=[]
 const dialog=Object.fromEntries(['showOpenDialog','showSaveDialog'].map(k=>[k,async(w,o)=>{
  assert.equal(w,win)
  diag.push({k,o});return responses.shift()
 }]))
 const host=create({dir,win,dialog,QRCode,...options})
 t.after(()=>host.close())
 return {host,dir,win,diag,responses,call:host.call}
}
test('native round trip, no raw paths in results, import waits for explicit local save',async t=>{
 const {dir,call,diag,responses}=isolated(t),file=path.join(dir,'我的作品.slwork')
 responses.push({filePath:file},{filePaths:[file]})
 assert.deepEqual(await call('export',{work:story,filePath:'ignored'}),{ok:true})
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),story)
 assert.deepEqual(await call('import',{filePath:'ignored'}),{work:story})
 assert.equal((await call('list')).items.length,0)
 assert.equal(diag[0].k,'showSaveDialog')
 assert.match(diag[0].o.defaultPath,/^StarLatitude-.*\.slwork$/)
 assert.equal(diag[1].k,'showOpenDialog')
 for(const {o} of diag)assert(o.properties.includes('dontAddToRecent'))
 responses.push({filePath:file},{filePaths:[file]})
 assert.deepEqual(await call('export',{work:sound}),{ok:true})
 assert.deepEqual(await call('import'),{work:sound})
 assert.deepEqual(fs.readdirSync(dir),['我的作品.slwork'])
})
test('cancel, unknown op, invalid work and extension, oversized, malformed UTF-8, shutdown',async t=>{
 const {dir,call,responses,host,diag}=isolated(t)
 const file=path.join(dir,'raw.json'),bytes=Buffer.from(JSON.stringify(story))
 assert.deepEqual(await call('unknown'),{error:'operation'})
 assert.deepEqual(await call('export',{work:{...story,code:'invalid'}}),{error:'format'})
 assert.equal(diag.length,0)
 responses.push({canceled:true},{canceled:true},{filePath:file},{filePaths:[file]},{filePaths:[file]},{filePaths:[file]},{filePaths:[file]})
 assert((await call('import')).canceled)
 assert((await call('export',{work:story})).canceled)
 assert.equal((await call('export',{work:story})).error,'file')
 assert(!fs.existsSync(file))
 fs.writeFileSync(file,Buffer.from([255,254,253]))
 assert.equal((await call('import')).error,'format')
 fs.writeFileSync(file,Buffer.alloc(3*1024*1024+1))
 assert.equal((await call('import')).error,'file')
 fs.writeFileSync(file,JSON.stringify({...story,code:'invalid'}))
 assert.equal((await call('import')).error,'format')
 fs.writeFileSync(file,Buffer.concat([Buffer.from([239,187,191]),bytes]))
 assert.deepEqual((await call('import')).work,story)
 await call('save',{work:story});await call('flag',{id:story.id,enabled:true})
 assert.deepEqual(host.enabled(),[story])
 host.close();assert.deepEqual(host.enabled(),[])
 assert.deepEqual(await call('list'),{error:'operation'})
})
test('one native picker in flight and no writes after the dialog is closed',async t=>{
 const {dir,call,host,responses}=isolated(t)
 const file=path.join(dir,'gone.slwork')
 const pending=Promise.withResolvers()
 responses.push(pending.promise)
 const saving=call('export',{work:story})
 assert.deepEqual(await call('import'),{error:'busy'})
 host.close();pending.resolve({filePath:file})
 assert.equal((await saving).canceled,true)
 assert(!fs.existsSync(file))
})
test('apply only a previously saved, validated sound. Extra alert or raw bytes rejected',async t=>{
 const used=[]
 const {call,host}=isolated(t,{applySound:(key,p)=>{used.push([key,p]);return true}})
 const {id}=sound
 await call('applySound',{id})
 await call('save',{work:story})
 assert.equal((await call('applySound',{id:story.id})).error,'audio')
 assert.equal((await call('save',{work:{...sound,audio:{alert:'gearDown',pcm:'AAAA'}}})).error,'format')
 await call('save',{work:sound})
 assert.equal((await call('applySound',{id,pcm:'other'})).error,'audio')
 assert.deepEqual(used,[]);assert.deepEqual(host.enabled(),[])
 assert.deepEqual(await call('applySound',{id}),{ok:true})
 assert.deepEqual(used,[['gearUp',pcm]])
})
test('QR is a local SVG of closed paths, no remote image or author markup',async t=>{
 const {call}=isolated(t)
 for(const url of ['http://space.bilibili.com/1','https://space.bilibili.com.invalid/','javascript:evil','https://user@ko-fi.com','file:///foo','https://example.invalid/'])assert.equal((await call('qr',{url})).error,'sponsor')
 const {svg}=await call('qr',{url:'https://space.bilibili.com/1'})
 assert.match(svg,/^data:image\/svg\+xml;base64,/)
 const doc=Buffer.from(svg.split(',')[1],'base64').toString()
 assert(!/href|script|bilibili|image/i.test(doc))
 assert.match(doc,/<path d="[M0-9 hZv-]+"/)
})
const valid={url:'https://mock.invalid/v1/chat/completions',token:'demo-test-key',model:'my-model',prompt:'仅测试航线',confirmed:true}
function provider(t,respond){
 let total=0
 t.mock.method(https,'request',(url,opts,consume)=>{
  assert.equal(url.href,valid.url);assert.equal(opts.method,'POST');assert.equal(opts.agent,false)
  assert.equal(opts.rejectUnauthorized,true)
  assert.equal(opts.headers.Authorization,'Bearer '+valid.token)
  const req=new EventEmitter()
  req.destroy=()=>{}
  req.end=bytes=>{
   total++
   const payload=JSON.parse(bytes)
   assert.deepEqual(Object.keys(payload),['model','messages'])
   assert.deepEqual(payload.messages[1],{role:'user',content:valid.prompt})
   assert.equal(payload.messages.length,2)
   assert.equal(payload.messages[0].role,'system')
   for(const x of [valid.token,story.title,story.author,story.id,pcm])assert.equal(bytes.includes(x),false)
   const reply=(data,{status=200,ct='application/json',end=true}={})=>{
    const res=new EventEmitter()
    res.statusCode=status
    res.headers={'content-type':ct,location:'https://do-not-follow.invalid'}
    res.complete=true;consume(res)
    if(data)res.emit('data',Buffer.from(data))
    if(end)res.emit('end')
   }
   process.nextTick(()=>respond(reply,req,total))
  }
  return req
 })
 return ()=>total
}
const aiText=content=>JSON.stringify({choices:[{message:{content}}]})
test('one explicit HTTPS POST with no work content, validates only scene data, never saves a key',async t=>{
 const {dir,call}=isolated(t)
 await call('save',{work:story})
 const n=provider(t,reply=>reply(aiText('```json\n'+JSON.stringify({scenes})+'\n```')))
 assert.equal((await call('ai',{...valid,confirmed:false})).error,'confirm')
 for(const url of ['http://mock.invalid/v1/chat/completions','https://user@mock.invalid/chat/completions','https://mock.invalid/?api_key=bad','https://mock.invalid/v1/chat/completions#token'])assert.equal((await call('ai',{...valid,url})).error,'ai')
 assert.equal((await call('ai',{...valid,token:'bad\r\nX-Header:'})).error,'ai')
 assert.equal((await call('ai',{...valid,prompt:'a'.repeat(1201)})).error,'ai')
 assert.equal(n(),0)
 assert.deepEqual(await call('ai',{...valid,work:story,ship:'ignored'}),{scenes})
 assert.equal(n(),1)
 assert(!fs.readFileSync(path.join(dir,'Workshop','private-v1.json'),'utf8').includes(valid.token))
})
test('AI refuses redirect, oversized and malformed replies. No request retry, provider text or credential logging',async t=>{
 const {host,call}=isolated(t)
 const n=provider(t,(reply,req,k)=>{
  if(k===1)reply('too late',{status:302})
  if(k===2)reply(valid.token,{status:401})
  if(k===3)reply('x'.repeat(128*1024+1))
  if(k===4)reply(aiText('[{"asset":"remote"}]'))
  if(k===5)req.emit('error',Error(valid.token))
  if(k===6)reply('x',{end:false})
 })
 for(const error of ['aiReply','aiAuth','size','aiReply','network'])assert.deepEqual(await call('ai',valid),{error})
 const pending=call('ai',valid)
 assert.deepEqual(await call('ai',valid),{error:'busy'})
 host.close();assert.equal((await pending).canceled,true);assert.equal(n(),6)
})
