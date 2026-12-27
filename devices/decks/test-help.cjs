'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {summarize}=require('../../star-big-title-0.3.0/src/deck-check.cjs')
const {create,lookup}=require('../../star-big-title-0.3.0/src/voice-assistant.cjs')
const {resolve}=require('../../star-big-title-0.3.0/src/voice-library.cjs')
const {dockTopics}=require('../../star-big-title-0.3.0/src/voice-home.cjs')
const {desk}=require('./test-desk.cjs'),path=require('node:path')
test('all Eason setup phrases stay desktop-only and resolve in both languages',()=>{
 let count=0
 for(const [id,aliases]of Object.entries(dockTopics))for(const [i,lang]of ['zh','en'].entries()){
  for(const phrase of aliases[i].split('|')){
   const w=resolve(phrase,lang,true)
   assert.equal(w?.id,'desk.dock',phrase)
   assert.equal(w?.value,id,phrase)
   assert(!resolve(phrase,lang,false),phrase)
   count++
  }
 }
 assert(count>100)
 for(const q of ['不要打开插件目录','别打开星纬插件目录','先别打开插件目录','不要把插件目录打开'])assert(!lookup(q,'zh')?.word)
 assert.equal(lookup('我的妙联宝这个怎么找不到星纬按键呀','zh').word?.value,'check')
 assert.equal(lookup('伊森 请打开妙联宝插件目录','zh').word?.value,'folder')
 assert.equal(lookup('妙连宝哪个按键怎么用','zh').word?.value,'guide')
 assert.notEqual(lookup('手机连不上怎么办','zh').word?.id,'desk.dock')
})
test('speech and click trigger only when host is foreground and pass whitelisted tokens',async()=>{
 const events=[];let focused=true
 const ai=create({enabled:()=>true,front:()=>focused,send:e=>events.push(e)})
 assert((await ai.execute(resolve('星纬按键在哪','zh',true),'zh')).ok)
 assert((await ai.query({text:'打开插件目录',lang:'zh'})).ok)
 const word=resolve('妙联宝怎么连接','zh',true)
 assert.equal((await ai.execute({...word,value:'C:/anything'},'zh')).ok,false)
 focused=false
 assert.equal((await ai.execute(word,'zh')).ok,false)
 assert.deepEqual(events.map(e=>e.value),['check','folder'])
})
test('plugin selection never opens installers or accepts paths from the renderer',async t=>{
 const d=desk({});t.after(()=>d.instance.close())
 assert((await d.instance.run('revealDock',{path:'C:/any'})).ok)
 assert.deepEqual(d.log,[['folder',path.join(__dirname,'dist')]])
 const e=desk({folder:'not-here'});t.after(()=>e.instance.close())
 assert.equal((await e.instance.run('revealDock')).ok,false)
 assert(!e.log.length)
})
test('on disk, present in vendor host, paired and actually online are separate states',()=>{
 const sample={phase:'installed',ver:'3.10.206.1211',running:true,bound:true,child:true,seen:'loaded',plugin:'1.0.2'}
 const one=(data={},list=[])=>summarize({...sample,...data},true,list)
 assert.equal(one().stage,'ready')
 assert.equal(one().linked,'none')
 assert.equal(one({child:false}).loaded,false)
 assert.equal(one({seen:'closed'}).loaded,false)
 assert.equal(one({seen:'unknown'}).stage,'started')
 assert.equal(one({slow:true}).stage,'wait')
 assert.equal(one({phase:'missing'}).stage,'install')
 assert.equal(one({phase:'installing'}).stage,'wait')
 assert.equal(one({phase:'incomplete'}).stage,'incomplete')
 assert.equal(one({running:false}).stage,'start')
 assert.equal(one({old:true}).stage,'old')
 assert.equal(summarize(null,false,[]).stage,'unknown')
 assert.equal(one({phase:'missing',bound:false}).stage,'association')
 const paired={family:'streamdock',paired:true,online:false}
 assert.equal(one({},[paired]).linked,'offline')
 assert.equal(one({},[{...paired,family:'streamdeck',online:true}]).linked,'none')
 assert.equal(one({},[{...paired,online:true}]).stage,'online')
})