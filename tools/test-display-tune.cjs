'use strict'
// The UI writes its own configuration, never a filename or raw CSS.
// Exercise both JSON readers and the in-process + remote live update paths.
const test=require('node:test')
const a=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createRequire}=require('node:module')
const title=path.resolve(__dirname,'../star-big-title-0.3.0/src')
const panel=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/panel-session.cjs')
const {preferences}=require(path.join(title,'preferences.cjs'))
const {settings}=require(path.join(title,'latitude.cjs'))
const text=fs.readFileSync(panel,'utf8')
function part(from,to){
 const i=text.indexOf(from),j=text.indexOf(to,i+from.length)
 a(i>=0&&j>i,from+' missing')
 return text.slice(i,j)
}
const fresh=()=>({home:{text:0,back:0,tint:0},phone:{text:0,back:0,tint:0},desktop:{text:0,back:0,tint:0}})
const custom=()=>({home:{text:100,back:40,tint:-100},phone:{text:26,back:-40,tint:100},desktop:{text:30,back:1,tint:-50}})
const copy=o=>JSON.parse(JSON.stringify(o))
function fixture(t,raw={}){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'sl-display-'))
 const file=path.join(dir,'latitude.json')
 const write=value=>fs.writeFileSync(file,JSON.stringify(value))
 t.after(()=>{
  for(const name of ['latitude.json','settings.json','latitude.json.tmp'])if(fs.existsSync(path.join(dir,name)))fs.unlinkSync(path.join(dir,name))
  fs.rmdirSync(dir)
 })
 write(raw)
 const load=()=>settings(dir,'zh',preferences(dir,'zh'))
 const current=load()
 const read=vm.runInNewContext(part('const readDisplay=','let displayPrefs=')+'readDisplay',
   {fs,path,Buffer,host:true,require:createRequire(panel),consoleFile:file,app:{isReady:()=>false}})
 return {dir,file,write,load,current,read}
}
test('new and legacy profiles render the unmodified palette',t=>{
 const {read,current}=fixture(t,{theme:'glass',glassTone:'violet'})
 a.deepEqual(current.read().displayTune,fresh())
 a.deepEqual(copy(read().displayTune),fresh())
 a.equal(read().glassTone,'violet')
})
test('three screens are independent across a restart and a reset',t=>{
 const {read,current,load}=fixture(t)
 const cfg=custom()
 a(current.change('displayTune',cfg))
 cfg.phone.text=77
 const stale=current.read();stale.displayTune.home.back=-40
 a.deepEqual(current.read().displayTune,custom())
 a.deepEqual(copy(read().displayTune),custom())
 const next=load(),batch=custom()
 batch.phone=fresh().phone
 a(next.change('displayTune',batch))
 a.deepEqual(load().read().displayTune,batch)
 a.deepEqual(copy(read().displayTune),batch)
 a(next.change('displayTune',fresh()));a.deepEqual(copy(read().displayTune),fresh())
})
test('invalid changes are atomic and never stored',t=>{
 const {current,file}=fixture(t,{displayTune:custom()})
 const orig=fs.readFileSync(file)
 for(const value of [null,{},[],{...fresh(),extra:'bad'}, {...fresh(),home:null},
   ...[{tint:101},{tint:-101},{back:41},{back:-41},{text:-1},{text:101},{text:Infinity},
   {text:true},{text:'#FF0000'},{tint:5.5},{text:NaN},{url:'file:///fake'}].map(p=>({...fresh(),phone:{...fresh().phone,...p}}))]){
  a.equal(current.change('displayTune',value),false)
  a.deepEqual(fs.readFileSync(file),orig)
  a.deepEqual(current.read().displayTune,custom())
 }
})
test('corrupt profile and extra fields never propagate to a paired device',t=>{
 const {read,write,load}=fixture(t)
 const edited={...custom(),desktop:{text:'12',back:-38,tint:230,path:'local-only'},home:null}
 const clean={...custom(),home:fresh().home,desktop:{text:0,back:-38,tint:0}}
 write({displayTune:edited,quantumMusic:'local-only'})
 a.deepEqual(copy(read().displayTune),clean)
 a(!JSON.stringify(read()).includes('local-only'))
 a.deepEqual(load().read().displayTune,clean)
})
test('live edit reaches the panel and both remote roles once without touching audio or input',t=>{
 const {current,read}=fixture(t)
 const events=[],window=name=>({webContents:{send:(key,p)=>events.push([name,key,copy(p.displayTune)])}})
 const no=()=>a.fail('unexpected restart or input')
 const refresh=vm.runInNewContext('let displayPrefs=readDisplay();'+part('const checkPrefs=()=>{','fs.watchFile(consoleFile')+'checkPrefs',
  {readDisplay:read,narrator:{refresh:no},updateTray:no,monitorHardware:no,panelChrome:{paint:no},
   win:window('local'),settings:null,pairWindow:null,alive:w=>!!w,
   publishBoth:(key,p)=>['phone','desktop'].forEach(name=>window(name).webContents.send(key,p))})
 a(current.change('displayTune',custom())); refresh();refresh()
 a.deepEqual(events,['local','phone','desktop'].map(k=>[k,'display-prefs',custom()]))
})

test('reduced memory rendering defaults off, validates and persists for both display roles',t=>{
 const {current,load,read}=fixture(t,{lowMemory:'true'})
 a.equal(current.read().lowMemory,false);a.equal(read().lowMemory,false)
 for(const bad of [1,'on',null,['true'],{}])a.equal(current.change('lowMemory',bad),false)
 a.equal(current.change('lowMemory',true),true)
 a.equal(load().read().lowMemory,true);a.equal(read().lowMemory,true)
 a.equal(current.change('lowMemory',false),true)
 a.equal(load().read().lowMemory,false);a.equal(read().lowMemory,false)
})
