'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {Open}=require('../star-big-title-0.3.0/node_modules/unzipper')
const {makeProfile,pageFolder,drivers}=require('../star-big-title-0.3.0/src/deck-profile.cjs')
const {models,defaultProfile}=require('../star-big-title-0.3.0/src/deck-model.js')
const {create,packages}=require('../star-big-title-0.3.0/src/deck-desk.cjs')
test('V2 page paths agree with vendor sample and each physical slot gets its own plugin instance',async()=>{
 assert.equal(pageFolder('37aea345-7227-420a-bff0-988d1b05aeaa'),'6VNA6HBI4T10LFWGJ26HM1DEL8Z')
 assert.equal(pageFolder('75560e74-1759-4cf4-8cfb-91d738b906c4'),'ELB0ST0NB56F937RI7BJHE86OGZ')
 const all=new Set()
 for(const m of models){
  const preset=defaultProfile(m)
  for(const page of preset.pages)assert(!page.keys.some(k=>!k||k==='none'),m.id)
  if(m.family==='streamdock'){assert.throws(()=>makeProfile(m.id));continue}
  const {files}=await Open.buffer(makeProfile(m.id))
  assert.equal(files.length,3)
  const top=files.find(x=>/^[\dA-F-]{36}\.sdProfile\/manifest\.json$/.test(x.path))
  const main=JSON.parse(await top.buffer())
  assert.equal(main.Device.UUID,'');assert.deepEqual(main.Pages.Pages,[main.Pages.Current])
  assert.equal(main.Version,'2.0')
  for(const id of [main.Pages.Current,main.Pages.Default]){
   const item=files.find(x=>x.path===top.path.replace('manifest.json','Profiles/'+pageFolder(id)+'/manifest.json'))
   const {Controllers}=JSON.parse(await item.buffer())
   assert.deepEqual(Controllers.map(c=>c.Type),m.dials?['Keypad','Encoder']:['Keypad'])
   for(const {Type,Actions} of Controllers){
    const encoder=Type==='Encoder'
    if(id===main.Pages.Default){assert.deepEqual(Actions,{});continue}
    assert.equal(Object.keys(Actions).length,encoder?m.dials:m.rows*m.cols)
    for(let r=0;r<(encoder?1:m.rows);r++)for(let col=0;col<(encoder?m.dials:m.cols);col++){
     const d=Actions[col+','+r]
     assert(!all.has(d.ActionID));all.add(d.ActionID)
     assert.equal(d.UUID,'com.starlatitude.streamdeck.'+(encoder?'dial':'key'))
     assert.deepEqual(d.Settings,{})
    }
   }
  }
 }
})
test('hardware setup only opens allowlisted drivers, bundled plugins and separate fresh layout files',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'star-deck-import-')),folder=path.join(dir,'plugin')
 const paths=[],urls=[]
 fs.mkdirSync(folder)
 for(const file of packages)fs.writeFileSync(path.join(folder,file),'mock')
 const deck=create({enabled:()=>true,dir,folder,win:{isDestroyed:()=>true},read:()=>({}),panels:()=>null,receive:()=>{},port:0,
  openURL:v=>urls.push(v),openFolder:p=>{paths.push(p);return ''}})
 t.after(async()=>{await deck.close();fs.rmSync(dir,{force:true,recursive:true})})
 for(const cmd of ['plugin','profile','driver'])for(const modelId of ['../xl','__proto__','fake','https://localhost','']){
  assert.equal((await deck.run(cmd,{modelId})).ok,false)
 }
 assert.equal(paths.length+urls.length,0)
 for(const m of models){
  const input={modelId:m.id,path:'game.exe',url:'https://invalid.example.test'}
  assert.equal((await deck.run('driver',input)).ok,true)
  assert.equal(urls.pop(),drivers[m.family])
  assert.equal((await deck.run('plugin',input)).ok,true)
  assert.equal(paths.pop(),path.join(folder,packages[m.family==='streamdock'?0:1]))
  assert.equal((await deck.run('profile',input)).ok,m.family==='streamdeck')
  if(m.family==='streamdeck'){
   const file=paths.pop()
   assert.equal(path.dirname(file),path.join(dir,'DeckProfiles'))
   assert.equal(path.extname(file),'.streamDeckProfile')
   assert.equal((await Open.file(file)).files.length,3)
  }
 }
})
