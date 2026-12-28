'use strict'
// Offline only. Feed recognized phrases into the production service; the
// receiver, clock, foreground, settings and game controls are test doubles.
const assert=require('node:assert/strict')
const {test}=require('node:test')
const {build,resolve,isIntent,norm}=require('../star-big-title-0.3.0/src/voice-library.cjs')
const {winRTWords}=require('../star-big-title-0.3.0/src/voice-engine.cjs')
const {create,lookup}=require('../star-big-title-0.3.0/src/voice-assistant.cjs')
const {device,active}=require('./test-voice-input.cjs')
const {check}=require('../MERIDIAN-1.2/app/src/voice-actions.cjs')
const dest=r=>r.id+'/'+r.value
const command=r=>!['wake','cancel'].includes(r.id)
test('Mandarin | spoken Nyx numerals are distinct, typed variants still work',()=>{
 for(const desktop of [true,false]){
  const lib=build('zh',desktop),full=lib.pcmItems||lib.items,spoken=new Set(full.map(row=>norm(row.text)))
  assert.equal(spoken.size,full.length)
  for(const row of lib.items)assert.ok(spoken.has(norm(row.text)))
  assert.ok(!lib.items.some(row=>/尼克斯\s*(?:I+|1|壹)/i.test(row.text)))
  for(const row of lib.byName.values()){
   if(spoken.has(norm(row.text)))continue
   const n=row.text.replace(/尼克斯\s*(III|II|I|1|壹)/i,(_,num)=>'尼克斯'+({III:'三',II:'二'}[num]||'一'))
   assert.ok(spoken.has(norm(n)),row.text)
   assert.equal(dest(lib.byName.get(norm(n))),dest(row),row.text)
  }
  if(desktop){
   for(const n of ['一','I','1','壹'])assert.equal(resolve('尼克斯'+n+'怎么开','zh',true)?.value,'nyxBriefing')
   continue
  }
  assert.equal(resolve('伊森尼克斯在哪儿','zh')?.value,'nyx|@system')
  for(const [roman,label] of [['I','一'],['II','二'],['III','三']]){
   for(const form of [roman,label,label+'号'])assert.equal(resolve('尼克斯'+form+'在哪儿','zh')?.value,'nyx|Nyx '+roman)
   assert.equal(resolve('where is Nyx '+roman,'en')?.value,'nyx|Nyx '+roman)
  }
 }
})
test('WinRT | addressed quick queries survive the fixed list limit',()=>{
 for(const [lang,desktop,examples] of [
  ['zh',true,'打开详细记录/详细记录/飞行报告/报告概览/航程回顾/今日航签/记录设置/声音设置/音频设置/尼克斯一怎么开/尼克斯一PV怎么开/如何连接苹果手机/如何连接安卓手机/连接手机'],
  ['zh',false,'查奥迪森/奥迪森卖什么船/奥迪森卖什么配件/赤天使空间站有什么服务/死星空间站怎么走/英仙座的价格/北极星多少钱/尼克斯在哪儿/打开派罗/打开斯坦顿'],
  ['en',true,'flight details/daily draw/open audio settings/record settings/journey/overview/how do I pair my iPhone/how do I pair my android/connect my phone'],
  ['en',false,'ships at Orison/parts at Orison/services at Seraphim Station/how do I get to Checkmate/price of Perseus/price of Polaris/where is Nyx']
 ]){
  const rows=winRTWords(lang,true,build(lang,desktop))
  const prompts=new Map(rows.filter(r=>r.prompt).map(r=>[norm(r.text),r]))
  for(const text of examples.split('/')){
   const address=(lang==='zh'?'伊森':'Eason ')+text
   const row=prompts.get(norm(address))
   assert.ok(row,address)
   assert.equal(dest(resolve(address,lang,desktop)),dest(row),address)
   assert.equal(dest(resolve(text,lang,desktop)),dest(row),text)
  }
 }
})
test('game | movie, current mission, location and seat-specific voice routing',()=>{
 for(const [lang,examples,negative] of [
  ['zh',[
   ['伊森重播舰长欢迎语','tour.play/captain'],['伊森播放船长导演','tour.play/captain'],
   ['伊森打开驾驶员的引导','tour.play/pilot'],['伊森重播飞行员导引','tour.play/pilot'],
   ['伊森打开导览','tour.play/current'],['伊森再放一次导览','tour.play/current'],['伊森打开导揽','tour.play/current'],['伊森打开欢迎语','tour.play/current'],['你好伊森打开舰长导览','tour.play/captain'],
   ['伊森重播任务','film.play/tracked'],['伊森播放当前任务','film.play/tracked'],
   ['伊森重播地点','film.play/location'],['伊森重播任务PV','film.play/tracked'],['伊森打开当前任务简报','film.play/tracked'],
   ['在吗伊森重播简报','film.play/recent'],['伊森打开当前地点介绍','film.play/location'],
   ['伊森打开尼克斯一导览','film.play/nyx'],['伊森打开围攻奥里森的PV','film.play/orison']
  ],['欢迎','舰长导览','驾驶员欢迎语','不要播放舰长欢迎语','关掉驾驶员导览','重播所有岗位导览']],
  ['en',[
   ['Hey Eason open the captain’s tour','tour.play/captain'],['Eason play the pilot’s welcome','tour.play/pilot'],
   ['Eason show me around','tour.play/current'],['Eason replay the ship tour','tour.play/current'],['Hey Eson open the mission briefing','film.play/tracked'],
   ['Eason open the Nyx I introduction','film.play/nyx'],['Eason replay the current location briefing','film.play/location'],
   ['Eason replay the mission','film.play/tracked'],['Eason replay the location','film.play/location'],
   ['Eason replay the briefing','film.play/recent']
  ],['welcome','pilot welcome','captain tour','do not play the captain tour','stop the pilot tour','open every tour']]
 ]){
  const flat=new Set(winRTWords(lang,true,build(lang)).map(row=>norm(row.text)))
  for(const [text,target] of examples){
   const result=resolve(text,lang)
   assert.ok(result,text)
   assert.equal(dest(result),target,text)
   assert.equal(isIntent(result,lang),'view')
   assert.equal(result.prompt,true,text)
   assert.ok(flat.has(norm(text)),text)
  }
  for(const text of negative)assert.equal(resolve(text,lang),undefined,text)
 }
 for(const [ship,id] of [['英仙座','perseus'],['音仙座','perseus'],['天蝎座','scorpius']]){
  for(const suffix of ['的价格','多少钱','卖的地点']){
   const phrase=ship+suffix
   assert.equal(dest(resolve(phrase,'zh')),'ship.price/'+id,phrase)
   assert.equal(build('zh').byName.get(norm(phrase))?.value,id,phrase)
  }
 }
 assert.equal(resolve('打开尼克斯一','zh')?.id,'map.place')
 assert.equal(resolve('show Nyx I','en')?.id,'map.place')
})
for(const desk of [false,true])test((desk?'desktop':'game')+' | bilingual actions, bounded Windows lists and one-shot destinations',t=>{
 const zh=build('zh',desk),en=build('en',desk)
 const ids=l=>[...new Set(l.items.map(r=>r.id))].sort()
 assert.deepEqual(ids(en),ids(zh))
 // Deck names are localized labels rather than shared numeric identifiers.
 const targets=new Set(en.items.map(dest))
 for(const r of zh.items)if(r.id!=='deck.name')assert.ok(targets.has(dest(r)),dest(r))
 for(const [lang,l] of [['en',en],['zh',zh]]){
  const flat=winRTWords(lang,true,l)
  const uncued=new Set(l.items.filter(command).map(dest))
  const words=new Set(flat.map(r=>norm(r.text)))
  assert.equal(words.size,flat.length)
  assert.ok(flat.length<=16384)
  for(const r of l.items)assert.ok(words.has(norm(r.text)),r.text)
  for(const row of flat){
   assert.ok(row.text.length<=88)
   const decoded=resolve(row.text,lang,desk)
   assert.ok(decoded,row.text)
   assert.equal(dest(decoded),dest(row),row.text)
   assert.equal(Boolean(decoded.prompt),Boolean(row.prompt),row.text)
   assert.ok(isIntent(decoded,lang),row.text)
   if(row.prompt)uncued.delete(dest(row))
  }
  assert.equal(uncued.size,0)
  t.diagnostic([lang,ids(l).length+' IDs',l.items.length+' direct',flat.length+' WinRT'].join(' '))
 }
})
test('English | everyday cockpit phrases and bounded lookup slots',()=>{
 for(const [phrase,id,value] of [
  ['deploy the landing gear','gear.down'],['raise gear','gear.up'],['unlock the ship doors','lock.off'],
  ['contact air traffic control','atc.request'],['turn on the power','power.on'],['turn off the power','power.off'],
  ['start the engines','engine.on'],['shut down the engines','engine.off'],['raise the shields','shield.on'],
  ['power down weapons','weapon.off'],['enable stagger fire','stagger.on'],['switch to simultaneous fire','stagger.off'],
  ['use lag pips','lag.on'],['use lead pips','lag.off'],['unlock the gimbals','gimbal.off'],
  ['turn on quantum','mode.quantum'],['exit quantum navigation','mode.exitqt'],['switch to mining','mode.mining'],
  ['show me the star map','map.open'],['close the map','map.close'],['open the cargo grid','cargo.open'],
  ['how long until arrival','qt.time'],['show remaining distance','qt.distance'],['change quantum units','qt.toggle'],
  ['open the med bay','medical.open'],['show the respawn range','medical.range'],['show my contracts','contract.open'],
  ['go to deck 3','deck.level',3],['go to the second floor','deck.level',2],['switch to S1','deck.name','S1'],
  ['replay the last briefing','film.play','recent'],['replay Siege of Orison PV','film.play','orison'],
  ['show size 2 quantum drive','drive.shop','s2'],['where can I buy a Polaris','ship.price','polaris'],
  ['show the Polaris loadout','ship.weapons','polaris'],['how much is the eight ninety Jump','ship.price','890jump'],
  ['show me Crusader','map.place','stanton|Crusader']
 ]){
  const row=resolve('Hey Eason, could you '+phrase+'?','en')
  assert.equal(row?.id,id,phrase);assert.equal(row.value,value,phrase)
  assert.equal(row.prompt,true);assert.ok(isIntent(row,'en'))
 }
 for(const phrase of ['hey','hello','are you there','hey open the map','hello gear down','do not power down the ship','Eason do not turn off the engines','Eason open the map and lower gear','Eason gear','Eason switch to deck 102']){
  assert.equal(resolve(phrase,'en'),undefined,phrase)
 }
})
test('English | desktop help and replay destinations; ambiguous or invalid values never execute',async()=>{
 for(const [text,id,value] of [
  ['How do I connect my iPad?','learn','ios'],['How do I connect my Stream Dock?','dock','guide'],
  ['I cannot find the Star Latitude key','dock','check'],['where is the star map tutorial','topic','chart'],
  ['How do I turn off arrival titles?','find','titlesEnabled'],['Show my flight log','page','reports'],
  ['switch to the graphite theme','skin','glassTone/graphite'],['record both screens','record','both'],
  ['go back to the last missile lock','event','missile/last'],['go to 1:01','seek','time/61'],
  ['Hey Eson, jump to 03:08','seek','time/188'],['skip forward 1 second','seek','forward/1'],
  ['rewind 45 seconds','seek','back/45'],['set the alert volume to 32%','number','alertVolume/32']
 ]){
  const row=lookup(text,'en').word
  assert.equal(row?.id,'desk.'+id,text);assert.equal(row.value,value,text)
 }
 const events=[],writes=[],settings={titleStyle:'original',alertVolume:12}
 const assistant=create({enabled:()=>true,front:()=>true,send:r=>events.push(r),read:()=>settings,
  change:(k,v)=>{writes.push([k,v]);settings[k]=v;return true},replay:{locate:async()=>({ok:true})}})
 for(const text of ['go to 3:92','jump to 60:01','turn off the engines','set alert volume to 101%','set alert volume to -7%','set alert volume to 2.5%','do not turn off all sounds','show my flight repot']){
  assert.equal((await assistant.query({text,lang:'en'})).ok,false,text)
 }
 assert.deepEqual(events,[]);assert.deepEqual(writes,[])
 assert.equal((await assistant.query({text:'Eason, set alert volume to 70%',lang:'en'})).ok,true)
 assert.deepEqual(writes,[['alertVolume',70]])
})
test('English | same foreground, seat and authorization checks as Chinese',async()=>{
 const d=device()
 try{
  await d.service.run('apply',{...active,lang:'en'});await d.indicate('ready')
  const send=async text=>{const w=resolve(text,'en');d.listeners.at(-1).emit(w?'match':'reject',w);await new Promise(r=>setImmediate(r))}
  await send('hey');await send('deploy the landing gear');assert.equal(d.logs.length,0)
  await send('Eason deploy the landing gear');assert.deepEqual(d.logs.map(x=>x[0]),['gear'])
  const m=d.model;m.control.keys.push('power','engine');m.context.power={main:true,engine:true}
  assert.equal(check(m,resolve('shut down the engines','en').id).key,'engine')
  m.control.keys=['power'];assert.equal(check(m,'engine.off').status,'blocked')
 }finally{d.service.close()}
 const events=[]
 const assistant=create({enabled:()=>true,front:()=>true,send:r=>events.push(r)})
 const home=device({assistant,gameFront:()=>false})
 try{
  await home.service.run('apply',{...active,lang:'en'});await home.indicate('ready')
  const listen=home.listeners.at(-1)
  assert.equal(listen.desktop,true)
  listen.emit('match',resolve('Eason gear down','en'));await new Promise(r=>setImmediate(r))
  listen.emit('match',resolve('Hey Eason show my flight report','en',true));await new Promise(r=>setImmediate(r))
  assert.deepEqual(home.logs,[]);assert.deepEqual(events.map(x=>[x.id,x.value]),[['desk.page','reports']])
 }finally{home.service.close()}
})

test('English | assistant questions only navigate to the intended page or guide', t=>{
 const expected={
  'Where can I test my mic?':'page/jump-input',
  'Where are location titles?':'find/titlesEnabled',
  'How do I connect Stream Dock?':'dock/guide',
  'Where’s the Star Latitude key?':'dock/check',
  'Where is the Star Latitude key?':'dock/check',
  'How do I pair my iPhone?':'learn/ios',
  'How do I replay a briefing?':'topic/briefings',
  'How do I wake you up?':'topic/voice',
  'What can you do?':'topic/voice',
  'How do I change quantum units?':'topic/qt',
  'Where can I buy weapons?':'topic/chart',
  'How do I reconnect?':'topic/pairing'
 }
 const home=require('../star-big-title-0.3.0/src/voice-home.cjs')
 for(const [group,kind,prefix,suffix] of [['topics','topic','Help with ',''],['platforms','learn','How do I pair my ','?'],['switches','find','Find ','']]){
  for(const [key,terms] of Object.entries(home[group])){
   const q=prefix+terms[1].split('|')[0]+suffix
   expected[q]=kind+'/'+key
  }
 }
 const ui=require('node:fs').readFileSync(require.resolve('../star-big-title-0.3.0/src/settings/assistant.js'),'utf8')
 const bag=ui.match(/const suggestions=\{[\s\S]*?\n\}/)[0]+'\n'+ui.match(/const all=\[[\s\S]*?\n\s*pool=/)[0]
 const known=q=>{
  const r=lookup(q,'en').word
  assert.ok(r,q)
  assert.ok(/^desk\.(topic|learn|find|page|dock)$/.test(r.id),q)
  return dest(r)
 }
 for(const [q,answer] of Object.entries(expected))assert.equal(known(q),'desk.'+answer,q)
 const pairs=[...bag.matchAll(/(?:\[|z\()'([^']+)','([^']+)'/g)]
 assert.ok(pairs.length>=35)
 for(const [,z,e] of pairs){
  const cn=lookup(z,'zh').word
  assert.ok(cn,z)
  assert.equal(known(e),dest(cn),e)
 }
 t.diagnostic(pairs.length+' fixed hints and '+Object.keys(expected).length+' named or generated targets')
})

test('desktop | every visible subpage has both a short and explicit navigation command',()=>{
 const root='../star-big-title-0.3.0/src/settings/'
 const fs=require('node:fs')
 const sections=fs.readFileSync(require.resolve(root+'sections.js'),'utf8').split('const aliases=')[0]
 const pages=fs.readFileSync(require.resolve(root+'console.js'),'utf8').split('const nav=[')[1].split('// Six')[0]
 const check=(word,lang,id)=>{
  const row=resolve(word,lang,true)
  assert.equal(row?.value,id,word)
  assert.equal(isIntent(row,lang),'desk',word)
  assert.equal(row.id,'desk.page',word)
  assert.equal(lookup(word,lang)?.word?.value,id,word)
 }
 for(const [isSection,source]of [[false,pages],[true,sections]]){
  let count=0
  for(const [,key,cn,en]of source.matchAll(/\['([a-zA-Z]+)','([^']+)','([^']+)'/g)){
   count++
   const dest=isSection&&key!=='recorder'?'jump-'+key:key
   for(const q of [cn,'打开'+cn])check(q,'zh',dest)
   // The bare assistant name is reserved for waking the microphone.
   if(en!=='Eason')check(en,'en',dest)
   check('open '+en,'en',dest)
  }
  assert.ok(count>10,'read the visible navigation labels')
 }
 for(const [k,cn,en] of [['latest','本次','Latest'],['day','近一天','24 h'],['three','近三天','3 days'],['week','近七天','7 days'],['month','近一月','30 days'],['draw','今日航签','Daily draw'],['detail','详细版','Details'],['summary','简洁版','Summary']]){
  check(cn,'zh','jump-'+k);check(en,'en','jump-'+k)
 }
 for(const [q,v]of [['近3天','jump-three'],['近7天','jump-week'],['打开飞行报告里面的详细记录','jump-detail'],['我想看近三天','jump-three'],['请帮我看看详细版','jump-detail'],['伊森打开详细记录','jump-detail']])
  assert.equal(lookup(q,'zh').word?.value,v,q)
 for(const q of ['不要打开详细记录','别打开记录设置','不用打开今日航签','不要打开音频设置','别替我打开起落架'])assert.ok(!lookup(q,'zh').word,q)
})
test('desktop | pairing clarification only accepts a device after a generic request',async()=>{
 for(const [lang,ask,answer,target,skip]of [
  ['zh','伊森连接手机','安卓手机','android','打开详细记录'],['zh','伊森连接手机','苹果','ios','开始录制双端'],
  ['en','Eason connect phone','iPad','ios','show my flight report']
 ]){
  const result=[]
  const assistant=create({enabled:()=>true,front:()=>true,send:e=>result.push(e)})
  const home=device({assistant,gameFront:()=>false})
  try{
   await home.service.run('apply',{...active,lang});await home.indicate('ready')
   const job=home.listeners.at(-1)
   const send=async phrase=>{
    const command=resolve(phrase,lang,true)
    assert.ok(command,phrase)
    job.emit('match',command);await new Promise(done=>setImmediate(done))
   }
   await send(ask);assert.equal(result[0]?.value,'choose',ask)
   home.advance(400);await send(skip);assert.equal(result.length,1)
   await send(answer);assert.deepEqual(result.map(x=>[x.id,x.value]),[['desk.learn','choose'],['desk.learn',target]])
   assert.deepEqual(home.logs,[])
  }finally{home.service.close()}
 }
 for(const [q,v]of [['如何连接苹果手机','ios'],['如何连接安卓手机','android'],['连接苹果','ios'],['连接苹果电脑','laptop'],['如何连接iPad','ios'],['如何连接华为手机','harmony'],['连接手机','choose']]){
  const w=resolve(q,'zh',true)
  assert.equal(w?.id,'desk.learn',q);assert.equal(w?.value,v,q)
 }
 for(const q of ['尼克斯一的星期怎么开','尼克斯一怎么开','尼克斯一PV怎么开']){
  assert.equal(resolve(q,'zh',true)?.id,'desk.find',q)
  assert.equal(resolve(q,'zh',true)?.value,'nyxBriefing',q)
 }
})
test('game | read-only queries for stations, markets, systems and ship prices stay separate from controls',()=>{
 const all=[
  ['查奥迪森','map.place',267],['奥迪森在哪儿','map.place',267],
  ['死星空间站怎么走','map.place',17],['死局空间站在哪儿','map.place',17],
  ['赤天使空间站有什么服务','map.place',269],['炽天使空间站在哪儿','map.place',269],
  ['奥迪森卖什么船','site.ships','stanton/Orison'],['查奥迪森卖什么配件','site.parts','stanton/Orison'],
  ['死星空间站卖什么船','site.ships','pyro/Checkmate'],['赤天使空间站卖什么配件','site.parts','stanton/Seraphim Station'],
  ['尼克斯在哪儿','map.place','nyx|@system'],['派罗在哪儿','map.place','pyro|@system'],['这个斯坦顿在哪儿','map.place','stanton|@system'],
  ['北极星多少钱','ship.price','polaris'],['这个北极星的价格','ship.price','polaris'],['在哪里买这个英仙座','ship.price','perseus'],
  ['英仙座卖的地点','ship.price','perseus'],['英仙座的价格','ship.price','perseus']
 ]
 for(const [q,id,value]of all){
  const row=resolve('伊森'+q,'zh')
  assert.equal(row?.id,id,q);assert.equal(row.value,value,q)
  assert.equal(isIntent(row,'zh'),'view',q);assert.equal(row.prompt,true,q)
  assert.equal(resolve('不要'+q,'zh'),undefined)
 }
 for(const lang of ['zh','en'])for(const id of ['site.ships','site.parts']){
  assert.ok(build(lang).valid.get(id).size>=50)
  assert.equal(build(lang,true).valid.has(id),false)
 }
})
