'use strict'
// Offline tests only. All Windows profile lookup, microphone and network
// access is replaced or unused. SL_WAKE_DIR supplies optional known fixtures.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict'),{test}=require('node:test'),vm=require('node:vm')
const {createRequire}=require('node:module')
const src=path.resolve(__dirname,'../star-big-title-0.3.0/src')
const win=process.platform==='win32'&&process.arch==='x64'
const realPaths=require(path.join(src,'voice-wake-path.cjs'))
function load(name,imports={},ctx={}){
 const file=path.join(src,name),req=createRequire(file),mod={}
 vm.runInNewContext(fs.readFileSync(file,'utf8'),{
  module:mod,__dirname:src,Buffer,AbortSignal,URL,fetch(){throw Error('network forbidden')},
  require(key){return Object.hasOwn(imports,key)?imports[key]:req(key)},...ctx
 },{filename:file})
 return mod.exports
}
function fakePaths(local){
 const calls=[]
 const koffi={load(lib){return {func(def){
  if(def.includes('GetSystemDirectoryW'))return out=>out.write('C:\\Windows\\System32','utf16le')/2
  if(def.includes('SHGetFolderPathW'))return (win,id,token,type,out)=>{
   calls.push([id,type]);out.write(local,'utf16le');return 0
  }
  if(def.includes('GetDriveTypeW'))return ()=>3
  if(def.includes('GetFileAttributesW'))return ()=>0
  throw Error(def)
 }}}}
 const api=load('voice-wake-path.cjs',{koffi},{process:{arch:'x64',platform:'win32',env:{LOCALAPPDATA:'Z:\\bad',SL_WAKE_DIR:'Z:\\bad'}}})
 return {...api,calls}
}
test('Known local folder only, fixed version, no environment or client override',()=>{
 const api=fakePaths('D:\\模拟用户\\Local')
 assert.equal(api.modelRoot(),'D:\\模拟用户\\Local\\Star Latitude\\Speech\\kws-v1')
 assert.equal(api.modelRoot('Z:\\bad'),api.modelRoot())
 assert.deepEqual(api.calls,[[28,0]])
 for(const bad of ['', 'relative', '\\\\remote\\share','D:\\x\\..\\bad'])assert.throws(()=>fakePaths(bad).modelRoot())
 const helper=fs.readFileSync(path.join(src,'../build/WakeKws.cs'),'utf8')
 assert.match(helper,/SpecialFolder\.LocalApplicationData/)
 assert.match(helper,/Path\.Combine\(local,"Star Latitude","Speech","kws-v1",Folder\)/)
 assert.doesNotMatch(helper,/GetEnvironmentVariable\(/)
})
function setup(t,fetch){
 const base=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'sl-模型-'))
 t.after(()=>{if(path.basename(base).startsWith('sl-模型-')&&path.dirname(base)===fs.realpathSync(os.tmpdir()))fs.rmSync(base,{recursive:true,force:true})})
 const profile=path.join(base,'local'),resources=path.join(base,'application','resources')
 fs.mkdirSync(profile);fs.mkdirSync(resources,{recursive:true})
 const paths={...fakePaths(profile),plain:realPaths.plain,systemDirectory:realPaths.systemDirectory}
 const processMock={platform:'win32',arch:'x64',resourcesPath:resources,env:{SystemRoot:'Z:\\wrong'}}
 const imports={'./voice-wake-path.cjs':paths}
 const net=[]
 const api=load('voice-wake-model.cjs',imports,{process:processMock,fetch:async(url,opt)=>{
  net.push(url);if(!fetch)throw Error('no requests expected')
  return fetch(url,opt,net.length-1)
 }})
 const engine=load('voice-engine.cjs',{...imports,'./voice-wake-model.cjs':api},{process:processMock}).windowsEngine(true)
 return {api,engine,net,base,resources,profile,source:path.join(resources,'wake-kws'),target:path.join(paths.modelRoot(),'wake-kws')}
}
test('Rejected consent, missing source and invalid imports never download or create a destination',{skip:!win},async t=>{
 const {api,engine,net,source,profile,resources}=setup(t)
 assert.equal(await api.installWakeModel({confirmed:'true'}),false)
 assert.equal(await engine.installWake({confirmed:false}),false)
 assert.equal(await api.installWakeModel({confirmed:true,signal:AbortSignal.abort()}),false)
 assert.equal(engine.wakeInstalled(),false)
 for(const value of [undefined,'',source,resources,profile,'relative','\\\\server\\share\\resources\\wake-kws',resources+'\\..\\resources\\wake-kws']){
  assert.equal(await api.migrateWakeModel(value),false)
 }
 fs.mkdirSync(source);fs.writeFileSync(path.join(source,'unrelated'),'keep')
 await assert.rejects(api.verifyFolder(source))
 assert.equal(await api.migrateWakeModel(source),false)
 assert.deepEqual(fs.readdirSync(profile),[])
 assert.deepEqual(fs.readdirSync(source),['unrelated'])
 assert.equal(net.length,0)
})
test('Cancelled or invalid archive leaves no staged files or install-tree changes',{skip:!win},async t=>{
 for(const cancel of [true,false]){
  const stop=new AbortController()
  const {api,net,resources,target}=setup(t,()=>{
   if(cancel){stop.abort();throw Error('cancelled')}
   return new Response(Buffer.alloc(8))
  })
  assert.equal(await api.installWakeModel({confirmed:true,signal:stop.signal}),false)
  assert.equal(net.length,1)
  assert.deepEqual(fs.readdirSync(path.dirname(target)),[])
  assert.deepEqual(fs.readdirSync(resources),[])
 }
})
const sourceFixture=process.env.SL_WAKE_DIR
test('Import preserves old copy, rejects links/extras/changed bytes and never overwrites',{skip:!win||!sourceFixture},async t=>{
 const {api,engine,source,target,base,net,profile}=setup(t)
 const local=fs.realpathSync(sourceFixture)
 await api.verifyFolder(local)
 fs.mkdirSync(source)
 for(const n of fs.readdirSync(local))fs.copyFileSync(path.join(local,n),path.join(source,n))
 await api.verifyFolder(source)
 assert.equal(engine.wakeInstalled(),false)
 const tokens=path.join(source,'tokens.txt'),saved=fs.readFileSync(tokens)
 fs.writeFileSync(tokens,Buffer.alloc(saved.length))
 assert.equal(await api.migrateWakeModel(source),false)
 fs.writeFileSync(tokens,saved)
 const extra=path.join(source,'other.dll')
 fs.writeFileSync(extra,'keep')
 assert.equal(await api.migrateWakeModel(source),false)
 fs.unlinkSync(extra)
 const hard=path.join(base,'hard')
 fs.linkSync(tokens,hard);assert.equal(await api.migrateWakeModel(source),false);fs.unlinkSync(hard)
 const alias=path.join(base,'alias')
 fs.symlinkSync(path.dirname(source),alias,'junction')
 try{await assert.rejects(api.verifyFolder(path.join(alias,'wake-kws')))}finally{fs.unlinkSync(alias)}
 const redirect=path.join(profile,'Star Latitude')
 fs.symlinkSync(path.dirname(source),redirect,'junction')
 try{assert.equal(await api.migrateWakeModel(source),false)}finally{fs.unlinkSync(redirect)}
 assert.deepEqual(fs.readdirSync(profile),[])
 assert.equal(await api.migrateWakeModel(source),true)
 await api.verifyFolder(target);await api.verifyFolder(source)
 const copy=path.join(target,'tokens.txt')
 const inode=fs.statSync(copy,{bigint:true}).ino
 assert.notEqual(inode,fs.statSync(tokens,{bigint:true}).ino)
 assert.equal(await api.migrateWakeModel(source),true)
 assert.equal(fs.statSync(copy,{bigint:true}).ino,inode)
 assert.equal(await engine.installWake({confirmed:true}),true)
 assert.equal(engine.wakeInstalled(),true)
 fs.writeFileSync(copy,'preserve')
 assert.equal(await api.migrateWakeModel(source),false)
 assert.equal(await api.installWakeModel({confirmed:true}),false)
 assert.equal(fs.readFileSync(copy,'utf8'),'preserve')
 assert.deepEqual(fs.readFileSync(tokens),saved)
 assert.equal(net.length,0)
})
const archives=[process.env.SL_WAKE_MODEL_ARCHIVE,process.env.SL_WAKE_RUNTIME_ARCHIVE]
test('Verified archives install only into known local folder after confirmation',{skip:!win||!archives.every(Boolean)},async t=>{
 const {engine,api,net,target,resources}=setup(t,(url,opt,i)=>{
  assert.equal(opt.credentials,'omit');assert.equal(opt.redirect,'manual')
  return new Response(fs.readFileSync(archives[i]))
 })
 assert.equal(engine.wakeInstalled(),false)
 assert.equal(await engine.installWake({confirmed:true}),true)
 assert.equal(engine.wakeInstalled(),true)
 assert.equal(net.length,2)
 await api.verifyFolder(target)
 assert.deepEqual(fs.readdirSync(resources),[])
})
