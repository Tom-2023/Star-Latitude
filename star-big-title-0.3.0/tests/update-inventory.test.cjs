'use strict'
// No network, native runner, installed app, model download, Electron profile or game.
const {test}=require('node:test')
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const crypto=require('node:crypto'),vm=require('node:vm'),{createRequire}=require('node:module')
const {inspect,parse}=require('../src/update-integrity.cjs')
const notes=require('../src/update-notes.json')
const sha=data=>crypto.createHash('sha256').update(data).digest('hex'),commit='c'.repeat(40)
const helper=Buffer.from('simulated runner bytes, not an executable')
function fixture(t){
 const own=fs.mkdtempSync(path.join(os.tmpdir(),'sl-inventory-'))
 t.after(()=>fs.rmSync(own,{recursive:true,force:true}))
 const root=path.join(own,'Star Latitude','Windows')
 const file=n=>path.join(root,n)
 const write=(n,data='user file')=>{
  const f=file(n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data);return f
 }
 const items=[
  ['Star Latitude.exe','sample exe'],['StarLatitude.release',[notes.project,notes.version,commit].join('\r\n')+'\r\n'],
  ['resources/app.asar','sample archive'],['resources/StarLatitude.Update.exe',helper],
  ['Instruments/runtime/resources/app/src/panel-session.cjs','sample panel'],['资料/示例.txt','sample text']
 ]
 const list=items.map(([n,data])=>{write(n,data);return sha(data)+'  '+n+'\r\n'}).join('')
 write('SHA256.txt',list)
 return {root,own,file,write,list}
}
function fakeManager(setup,methods={}){
 const {own,root}=setup
 const events=[],native=[],attempts=[]
 const manifest={tag:'v9.9.9',version:'9.9.9',commit:'d'.repeat(40),sha256:sha('signed package')}
 const credentials={sha256:sha(helper),repairRunner:helper.toString('base64')}
 const engine={
  check:async()=>({state:'available',manifest}),
  repairManifest:async()=>{attempts.push('repair-manifest');methods.manifest?.();return {...manifest,tag:'v'+notes.version,version:notes.version,commit}},
  download:async(m,f)=>{attempts.push('download');fs.writeFileSync(f,'local fake archive');methods.download?.()}
 }
 const mod={exports:{}},entry=require.resolve('../src/update-manager.cjs'),req=createRequire(entry)
 function load(name){
  if(name==='node:child_process')return {spawn(file,args,options){
   assert.equal(path.dirname(options.cwd),path.dirname(root))
   assert.equal(path.dirname(file),options.cwd)
   native.push(args)
   fs.writeFileSync(path.join(options.cwd,'status'),'ready')
   return {on(){},unref(){},exitCode:null}
  }}
  if(name==='./update-feed.cjs')return {feed:()=>engine,systemFetch:()=>{},sha:id=>/^[0-9a-f]{40}$/.test(id)}
  if(name==='../build/generated/runner.json')return credentials
  return req(name)
 }
 const process={env:{},pid:24,execPath:path.join(root,'Star Latitude.exe')}
 vm.runInNewContext(fs.readFileSync(entry,'utf8'),{module:mod,require:load,process,Buffer,AbortController,AbortSignal,setTimeout},{filename:entry})
 const m=mod.exports.manager({
  app:{isPackaged:true,getPath:k=>{assert.equal(k,'userData');return path.join(own,'profile')},quit(){attempts.push('quit')}},
  session:{fromPartition(){return {}}},dialog:{async showMessageBox(){attempts.push('confirm');methods.confirm?.();return {response:1}}},
  window:{isDestroyed:()=>false,webContents:{isDestroyed:()=>false,send:(_,data)=>events.push(data)}},
  log(){},busy:()=>false,enabled:()=>true
 })
 const install=async()=>{await m.check();return m.install(true,'auto',manifest.tag)}
 return {m,events,native,attempts,install}
}
test('Inventory catches an extra empty directory or nested file, and reports relative items only',async t=>{
 const x=fixture(t)
 const empty=x.file('resources/empty folder')
 fs.mkdirSync(empty)
 x.write('资料/玩家资料.txt')
 const result=await inspect(x.root)
 assert.equal(result.state,'damaged');assert.equal(result.blocker,'install-extra')
 assert.deepEqual([result.checked,result.extraFiles,result.extraFolders],[6,1,1])
 assert.deepEqual(result.examples.map(x=>x.name).sort(),['resources/empty folder','资料/玩家资料.txt'])
 assert.ok(!JSON.stringify(result).includes(path.basename(x.own)))
 assert.ok(fs.existsSync(empty));assert.equal(fs.readFileSync(x.file('资料/玩家资料.txt'),'utf8'),'user file')
 const app=fakeManager(x)
 assert.equal(await app.install(),false);assert.equal(app.m.read().problem,'install-extra')
 assert.equal(await app.m.repair(true),false);assert.deepEqual(app.attempts,[])
 assert.equal(app.m.read().integrity.canRepair,false)
})
test('Unexpected subtrees are opaque, examples are bounded, path text is safe, and no user file is deleted',async t=>{
 const x=fixture(t)
 for(let i=0;i<9;i++)x.write('资料/'+i+'\u202e/x.txt')
 const h=await inspect(x.root)
 assert.equal(h.extraFolders,9);assert.equal(h.extraFiles,0);assert.equal(h.examples.length,5)
 assert.ok(h.examples.every(v=>!v.name.includes('\u202e')&&!v.name.includes('x.txt')))
 for(let i=0;i<9;i++)assert.ok(fs.existsSync(x.file('资料/'+i+'\u202e/x.txt')))
})
test('Reject a junction or hard link instead of following it, including a linked wake folder',async t=>{
 const x=fixture(t),other=path.join(x.own,'private')
 fs.mkdirSync(other)
 fs.writeFileSync(path.join(other,'untouched'),'private')
 fs.symlinkSync(other,x.file('resources/wake-kws'),process.platform==='win32'?'junction':'dir')
 fs.linkSync(path.join(other,'untouched'),x.file('resources/test.bin'))
 const app=fakeManager(x),r=(await app.m.scan()).integrity
 assert.equal(r.blocker,'install-link');assert.equal(r.links,2);assert.equal(r.legacyWake,'')
 assert.equal(r.canRepair,false);assert.equal(await app.install(),false)
 assert.deepEqual(app.attempts,[]);assert.equal(fs.readFileSync(path.join(other,'untouched'),'utf8'),'private')
})
test('A junk wake folder is not trusted. A verified legacy model needs the separate helper, never an allow-list',async t=>{
 const x=fixture(t),folder=x.file('resources/wake-kws')
 x.write('resources/wake-kws/foreign.bin')
 const h=await inspect(x.root)
 assert.equal(h.blocker,'wake-invalid');assert.equal(h.legacyWake,'invalid')
 // The voice module has its own six-file fixture tests. Stub only its successful signature here.
 const wake=require('../src/voice-wake-model.cjs')
 t.mock.method(wake,'verifyFolder',async dir=>assert.equal(dir,folder))
 const app=fakeManager(x)
 const model=(await app.m.scan()).integrity
 assert.equal(model.legacyWake,'valid');assert.equal(model.blocker,'wake-migrate')
 assert.equal(model.canRepair,false);assert.equal(await app.install(),false)
 assert.equal(app.m.read().problem,'wake-migrate');assert.deepEqual(app.attempts,[])
 assert.ok(fs.existsSync(x.file('resources/wake-kws/foreign.bin')))
})
test('Both interrupted model staging formats block updates, unrelated .wake-* remains an unlisted item',async t=>{
 for(const [item,reason] of [['.wake-stage-xY82ab','wake-temp'],['.wake-import-'+'0'.repeat(32),'wake-temp'],['.wake-stage-other-folder','install-extra']]){
  const x=fixture(t)
  fs.mkdirSync(x.file('resources/'+item))
  const app=fakeManager(x)
  assert.equal(await app.install(),false);assert.equal(app.m.read().problem,reason);assert.deepEqual(app.attempts,[])
  assert.ok(fs.existsSync(x.file('resources/'+item)))
 }
})
test('Fresh structural preflight runs even after an intact scan; no download on new extra content',async t=>{
 const x=fixture(t),app=fakeManager(x)
 assert.equal((await app.m.scan()).integrity.state,'intact')
 x.write('local-only.ini')
 assert.equal(await app.m.repair(false),false)
 assert.equal(app.m.read().problem,'install-extra');assert.deepEqual(app.attempts,[])
 assert.ok(!JSON.stringify(app.events).includes(path.basename(x.own)))
})
test('Review again between confirmation and transfer, and between download and native handoff',async t=>{
 for(const when of ['confirm','download'])for(const repair of [false,true]){
  const x=fixture(t),app=fakeManager(x,{[when]:()=>x.write('user-notes.txt')})
  await app.m.scan()
  assert.equal(await (repair?app.m.repair(true):app.install()),false)
  assert.equal(app.m.read().problem,'install-extra')
  assert.equal(app.attempts.includes('download'),when==='download')
  assert.equal(app.native.length,0);assert.ok(!app.attempts.includes('quit'))
  assert.equal(fs.readFileSync(x.file('user-notes.txt'),'utf8'),'user file')
 }
})
test('Normal update declines a broken list before transfer, while same-build repair still delegates to the signed archive',async t=>{
 for(const kind of ['missing','malformed','listed-missing']){
  const x=fixture(t),app=fakeManager(x)
  if(kind==='missing')fs.unlinkSync(x.file('SHA256.txt'))
  if(kind==='malformed')x.write('SHA256.txt','wrong')
  if(kind==='listed-missing')fs.unlinkSync(x.file('resources/app.asar'))
  assert.equal(await app.install(),false);assert.deepEqual(app.attempts,[])
  assert.equal(app.m.read().problem,kind==='listed-missing'?'install-missing':'install-inventory')
  assert.equal(app.m.read().integrity.canRepair,true)
  assert.equal(await app.m.repair(false),true)
  assert.deepEqual(app.attempts,['confirm','repair-manifest','download','quit'])
  assert.equal(app.native.length,1);assert.equal(app.native[0][5],'repair')
 }
})
test('No local list does not bypass exact wake folder checks; declared files cannot disguise a parent collision',async t=>{
 const x=fixture(t)
 fs.unlinkSync(x.file('SHA256.txt'));x.write('resources/wake-kws/junk')
 const h=await inspect(x.root)
 assert.equal(h.state,'inventory');assert.equal(h.blocker,'wake-invalid')
 assert.throws(()=>parse(Buffer.from(x.list+sha('x')+'  resources\n')),/inventory/)
})
test('A healthy package reaches the native verifier exactly once, and a changed inventory cancels the handoff',async t=>{
 const x=fixture(t),normal=fakeManager(x)
 assert.equal(await normal.install(),true)
 assert.deepEqual(normal.attempts,['confirm','download','quit'])
 assert.equal(normal.native.length,1);assert.equal(normal.native[0].length,5)
 const changed=fakeManager(x,{download:()=>x.write('SHA256.txt',x.list.replace(/\r\n/g,'\n'))})
 assert.equal(await changed.install(),false)
 assert.equal(changed.m.read().problem,'install-change');assert.equal(changed.native.length,0)
})

test('A folder added during same-build manifest resolution blocks repair before the ZIP starts',async t=>{
 const x=fixture(t),app=fakeManager(x,{manifest:()=>fs.mkdirSync(x.file('my-documents'))})
 await app.m.scan()
 assert.equal(await app.m.repair(false),false)
 assert.equal(app.m.read().problem,'install-extra')
 assert.deepEqual(app.attempts,['confirm','repair-manifest'])
 assert.equal(app.native.length,0);assert.ok(fs.existsSync(x.file('my-documents')))
})
test('Opaque Win32 reparse tags are checked before opening a file, including the local inventory',async t=>{
 const x=fixture(t)
 const entry=require.resolve('../src/update-integrity.cjs'),req=createRequire(entry)
 const code=fs.readFileSync(entry,'utf8')
 function inspectWith(attribute){
  const mod={exports:{}}
  vm.runInNewContext(code,{
   process:{versions:{},platform:'win32',arch:'x64'},TextDecoder,module:mod,
   require:name=>name!=='koffi'?req(name):{load(dll){
    assert.equal(dll,'kernel32.dll')
    return {func(signature){
     assert.match(signature,/GetFileAttributesW/)
     if(!attribute)throw Error('not installed')
     return attribute
    }}
   }}
  },{filename:entry})
  return mod.exports.inspect
 }
 for(const name of ['SHA256.txt','resources/app.asar','资料','StarLatitude.release']){
  const inspectTag=inspectWith(f=>f===path.toNamespacedPath(x.file(name))?0x400:0)
  const h=await inspectTag(x.root)
  assert.equal(h.blocker,'install-link');assert.equal(h.links,1)
  assert.equal(h.examples[0].name,name)
  if(name==='SHA256.txt')assert.equal(h.digest,'')
 }
 const denied=await inspectWith(()=>0xffffffff)(x.root)
 assert.equal(denied.blocker,'install-access')
 assert.equal((await inspectWith(null)(x.root)).state,'intact')
})
function render(lang){
 const nodes=new Map()
 const element=()=>({
  children:[],dataset:{},open:false,modalCount:0,
  classList:{toggle(){},add(){}},querySelectorAll:()=>[],setAttribute(){},removeAttribute(){},
  showModal(){this.open=true;this.modalCount++},close(){this.open=false},focus(){},
  append(n){this.children.push(n)},replaceChildren(){this.children=[]}
 })
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}
 const document={createElement:element,getElementById:get,querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},hasFocus:()=>true}
 const entry=path.resolve(__dirname,'../src/settings/updates.js')
 const code=fs.readFileSync(entry,'utf8').replace('export function updates','function updates')
 const init=vm.runInNewContext(code+'\nupdates',{document,window:{addEventListener(){}},requestAnimationFrame:f=>f()},{filename:entry})
 let receive
 const ui=init({api:{onUpdate(fn){receive=fn}},z:(zh,en)=>lang==='zh'?zh:en})
 const data={history:[],events:[],read:[],enabled:true,packaged:true,state:'available',version:notes.version,
  manifest:{version:'9.9.9',tag:'v9.9.9',changes:[['fix','updates','修复','Fix']]}}
 return {get,ui,show:(integrity,problem='')=>receive({...data,integrity,problem})}
}
test('English and Chinese show one actionable instruction, retain user collapse, and recover only on a clean rescan',()=>{
 for(const lang of ['zh','en']){
  const {get,show,ui}=render(lang),dialog=get('update-sheet')
  for(const [reason,zh,en] of [
   ['wake-migrate','星纬升级助手','Star-Latitude-Upgrade-Helper.exe'],
   ['wake-invalid','伊森助手','Eason'],
   ['wake-temp','下载结束','download to finish'],
   ['install-extra','自己确认','extras you recognize'],
   ['install-link','云端占位文件','cloud placeholders'],
   ['install-access','读取权限','read access']
  ]){
   const data={state:'damaged',blocker:reason,examples:[{name:'resources/wake-kws'}],extraFolders:1,canRepair:false}
   show(data,reason);ui.consider()
   assert.equal(dialog.modalCount,0)
   assert.equal(dialog.dataset.offer,'false');assert.equal(get('up-install').hidden,true)
   assert.equal(get('up-install').disabled,true);assert.equal(get('up-scan').disabled,false);assert.equal(get('up-repair').hidden,true)
   assert.equal(get('up-issues').hidden,false);assert.equal(get('up-issues').open,true)
   assert.equal(get('up-paths').children[0].textContent,'resources/wake-kws')
   assert.ok(get('up-msg').textContent.includes(lang==='zh'?zh:en))
   assert.ok(!get('up-msg').textContent.includes(get('update-summary').textContent))
   assert.doesNotMatch(get('up-health').textContent,/undefined|NaN|Star-Latitude-Upgrade-Helper/)
   if(lang==='en')assert.doesNotMatch(get('up-msg').textContent+get('up-health').textContent,/[\u3400-\u9fff]/u)
   get('up-issues').open=false;show(data)
   assert.equal(get('up-issues').open,false)
  }
  for(const h of [{state:'inventory',canRepair:true},{state:'damaged',missing:1,changed:0,unreadable:0,canRepair:true}]){
   show(h);ui.consider()
   assert.equal(dialog.modalCount,0);assert.equal(get('up-repair').hidden,false)
   assert.equal(get('up-install').disabled,true)
   assert.ok(get('up-msg').textContent.includes(lang==='zh'?'修复并重启':'Repair and restart'))
  }
  show({state:'intact',total:6,canRepair:true});ui.consider()
  assert.equal(dialog.dataset.offer,'true');assert.equal(get('up-install').hidden,false)
  assert.equal(get('up-install').disabled,false);assert.equal(get('up-issues').hidden,true)
  assert.equal(dialog.modalCount,1);get('up-later').onclick()
  ui.consider();assert.equal(dialog.modalCount,1);assert.equal(dialog.open,false)
 }
})
