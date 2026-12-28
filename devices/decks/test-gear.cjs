'use strict'
// Computes the same PNG atlas as both plugins, without creating a package or
// touching a vendor install. UI/bridge tests only ever receive loopback samples.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {classify}=require('../../MERIDIAN-1.2/app/src/gear-model.cjs')
const {createDeckControl}=require('../../MERIDIAN-1.2/app/src/deck-control.cjs')
const {desk,n4,alternate,clientFor,sample}=require('./test-desk.cjs')
const {Controller}=require('./adapter.cjs')
const {defaultProfile}=require('../../star-big-title-0.3.0/src/deck-model.js')
const {ids}=require('./brand-list.cjs')
const {stateAtlas}=require('./build.cjs')
const {face}=require('./brand-art.cjs')
const {artReader}=require('./plugin.cjs')
const {svg,draw}=require('./make-icons.cjs')
const live=require('./state-keys.cjs')
const {snapshot}=require('./client.cjs')
const idsGear=['gear.toggle','tool.gear']
const capture=process.env.SL_QA_CAPTURE
const staticIcon=(id,maker,enabled,status,style)=>draw(svg(144,144,face(id,maker,false,enabled,status,style)))
const bytes=uri=>Buffer.from(uri.split(',')[1],'base64')
const write=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data)}
const names=['wheel','foot','neutral']
const states=['off','pending','on','unknown']
test('model identifiers, no family guesses, nicknames or unknown variants',()=>{
 for(const name of ['DRAK_Ironclad','drak_ironclad_assault','RSI_Polaris','RSI_Polaris_Collector_Military','ANVL_Arrow','CRUS_Starlifter_A2','CRUS_Starlifter_C2','CRUS_Starlifter_M2','ARGO_RAFT','DRAK_Corsair','AEGS_Reclaimer','ORIG_400i','RSI_Constellation_Aquila_GS'])assert.equal(classify({className:name}),'foot',name)
 for(const name of ['CNOU_Mustang_Alpha','CNOU_Mustang_Omega','AEGS_Avenger_Titan','ORIG_325a','ORIG_350r','AEGS_Redeemer','KRIG_S65_Stingray'])assert.equal(classify(name),'wheel',name)
 for(const ship of [undefined,null,{},'DRAK','ORIG','RSI','AEGS_Avenger_Unknown','RSI_Polaris_unknown','400','AEGS_Vanguard','RSI_Constellation_Mk5_Centaurus','CNOU_Other','ANVL_Unknown',{},'ORIG_300i.png',{name:'Polaris'},{className:'RSI_unknown',nameEn:'Polaris'}])assert.equal(classify(ship),'neutral')
})
test('phase and shield faces remain independent of commands. SDK front,back,left,right → clockwise',()=>{
 const m=sample(),deck=createDeckControl({read:()=>m,manual:()=>assert.fail('no input allowed')})
 const check=(defense,expected)=>{
  m.defense=defense;m.timestamp=Date.now()
  assert.deepEqual(deck.state().shieldHealth,expected)
 }
 check({shield:67.7,faces:[0,21.1,33,99.7]},{total:68,faces:[0,100,21,33]})
 check({shield:0,faces:[100,50]},{total:0,faces:[100,null,50,null]})
 check({faces:[19.2]},{total:19,faces:[]})
 check({shield:75.6},{total:76,faces:[]})
 check({shield:null,faces:[null,-1,NaN,87]},{total:null,faces:[null,87,null,null]})
 check({shield:900,faces:[1,2,3]},{total:null,faces:[]})
 check(null,{total:null,faces:[]})
 assert.equal(deck.state().gearKind,'foot')
 for(const [motion,expected] of [['RETRACTED','off'],['DEPLOYED','on'],['DEPLOYING','pending'],['RETRACTING','pending'],['UNSPECIFIED','unknown']]){
  m.context.gear=motion
  for(const id of idsGear)assert.equal(deck.state().status[id],expected)
 }
 m.context.role='GUNNER'
 assert.deepEqual(deck.state().enabled,{})
 assert.equal(deck.state().gearKind,'foot')
 for(const field of [{source:'replay'},{source:'demo'},{timestamp:Date.now()-1100},{flags:{hasVehicle:false}},{context:{...m.context,motion:'ON_FOOT'}}]){
  const h=createDeckControl({read:()=>({...m,...field})}).state()
  assert.equal(h.gearKind,undefined)
  assert.equal(h.shieldHealth,undefined)
 }
})
for(const device of [n4,alternate])test(device.family+' local session: geometry only, no identity leakage, no stale shield or commands',async t=>{
 const d=desk(),pair=await d.instance.run('pair'),client=clientFor(device,pair.state.port)
 t.after(async()=>{await d.instance.close();fs.rmSync(d.dir,{recursive:true,force:true})})
 assert.equal(await client.pair(pair.invite.code),true)
 const profile=defaultProfile(device)
 profile.pages[0].keys[0]='gear.toggle'
 profile.pages[0].keys[1]='tool.shield'
 const saved=await d.instance.run('save',{id:device.id,profile})
 assert.equal(saved.ok,true)
 const m=sample()
 m.ship.name='private-alias';m.defense={shield:50,faces:[20,70,40,80],private:'not-sent'}
 const update=async()=>{
  m.timestamp=Date.now()
  d.update(m)
  assert.equal(await client.refresh(),true)
  return client.state
 }
 const one=await update()
 assert.equal(one.gearKind,'foot')
 assert.deepEqual(one.shieldHealth,{total:50,faces:[20,80,70,40]})
 assert.doesNotMatch(JSON.stringify(one),/private-alias|DRAK_Ironclad|not-sent/)
 m.ship.className='ORIG_325a'
 assert.equal((await update()).gearKind,'wheel')
 m.ship.className='DRAK_Unknown'
 assert.equal((await update()).gearKind,'neutral')
 const bad=snapshot({...client.state,gearKind:'../wheel',shieldHealth:{total:-1,faces:[100,'98',{},-4],rawData:'private'}},device)
 assert.equal(bad.gearKind,'neutral')
 assert.deepEqual(bad.shieldHealth,{total:null,faces:[100,null,null,null]})
 d.setDisplay({right:true,units:[],link:'disconnected'})
 const off=await update()
 assert.equal(off.gearKind,'neutral')
 assert.deepEqual(off.shieldHealth,{total:null,faces:[]})
 assert.deepEqual(d.log,[])
})
test('both receivers use identical art with separate wheel, foot and hinge slots; shield-only changes refresh one key',t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'sl-gear-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const rows=capture?ids:['drak','orig','rsi','default']
 const tile='tool.shield',seen=new Set()
 assert.equal(live.nativeSize,live.baseSize+24)
 assert.equal(live.rows.length,live.nativeSize+40)
 for(const family of ['streamdeck','streamdock']){
  const host=require('./manifest.cjs').manifest(family).Actions.find(x=>x.UUID.endsWith('.key')).States[0]
  assert(host.ShowTitle&&host.TitleAlignment==='bottom')
  assert.equal(+host.FontSize,10)
 }
 for(const [i,r]of live.rows.entries())assert.equal(live.index(r.id,r.enabled,r.status,r),i)
 for(const maker of rows){
  write(path.join(base,maker+'-live.bin'),stateAtlas(maker))
  for(const id of [...idsGear,tile])for(const enabled of [true,false])
   write(path.join(base,maker+(enabled?'':'-dim'),id+'.png'),staticIcon(id,maker,enabled,'unknown'))
 }
 const read=artReader(base)
 let comparisons=0
 for(const maker of rows){
  const signatures=[]
  for(const id of idsGear)for(const enabled of [true,false]){
   const unique=new Set()
   for(const gearKind of names)for(const status of states)for(const lang of ['zh','en']){
    const style={gearKind,lang}
    const uri=read(id,maker,false,enabled,status,style)
    assert.ok(bytes(uri).equals(staticIcon(id,maker,enabled,status,style)),id+' '+maker+' '+status+' '+gearKind+' '+lang)
    const label=(lang==='zh'?['收起','收放中','放下','未知']:['UP','MOVING','DOWN','UNKNOWN'])[states.indexOf(status)]
    const graphic=face(id,maker,false,enabled,status,style)
    assert.ok(graphic.includes('aria-label="'+label+'"'))
    assert(!graphic.includes('<text'))
    unique.add(uri);comparisons++
   }
   // Without an observed position every chassis uses the same question mark.
   assert.equal(unique.size,20,maker+' '+id)
   signatures.push(...unique)
  }
  seen.add(signatures[0])
  assert.equal(read('gear.toggle',maker,false,true,'on',{gearKind:'bad'}),read('gear.toggle',maker,false,true,'on'))
 }
 assert.equal(seen.size,rows.length)
 const health={total:68,faces:[19,90,65,100]}
 for(const family of ['streamdeck','streamdock']){
  const events=[]
  const adapter={family,slotControl:slot=>({index:+slot.id}),artwork:read,send:e=>events.push(e)}
  const state={keys:[{action:'gear.toggle',icon:'gear.toggle',label:'起落架',enabled:true,status:'on'},{action:tile,icon:tile,label:'护盾',enabled:true,status:'on'}],
    page:0,pages:2,lang:'zh',maker:'drak',gearKind:'wheel',shieldHealth:health}
  const ctx={client:{paired:true,state}}
  const slots=[{id:'0',ctx,kind:'key'},{id:'1',ctx,kind:'key'}]
  const show=()=>{events.length=0;for(const slot of slots)Controller.prototype.show.call(adapter,slot)}
  const image=i=>events.find(e=>e.context===String(i)&&e.event==='setImage')?.payload?.image
  show()
  const gear=image(0),shield=image(1)
  assert(gear&&shield)
  const title=()=>events.find(e=>e.event==='setTitle'&&e.context==='0')?.payload.title
  assert.equal(title(),'起落架')
  assert(shield!==read(tile,'drak',false,true,'on'))
  show();assert.equal(events.length,0)
  state.gearKind='foot'
  show();assert(image(0)&&image(0)!==gear);assert(!image(1))
  state.shieldHealth={total:68,faces:[8,90,65,100]}
  show();assert(!image(0));assert(image(1)&&image(1)!==shield)
  state.shieldHealth={total:68,faces:[8,90,65,100]}
  show();assert.equal(events.length,0)
  state.lang='en'
  state.keys[0].label='Toggle landing gear · overlong user title'
  show()
  assert.equal(title(),'GEAR')
  assert.equal(image(0),read(idsGear[0],'drak',false,true,'on',{gearKind:'foot',lang:'en'}))
  ctx.stale=true
  show()
  assert.equal(title(),'OFFLINE')
  assert.equal(image(0),read(idsGear[0],'drak',false,false,'unknown',{lang:'en'}))
  state.lang='zh'
  show()
  assert.equal(title(),'离线')
  for(const [k,action] of ['gear.toggle',tile].entries())assert(image(k)===read(action,'drak',false,false,'unknown'))
 }
 if(capture){
  const text=(x,y,s,n=23,color='#e5f6ff')=>'<text x="'+x+'" y="'+y+'" font-family="Microsoft YaHei" font-size="'+n+'" font-weight="600" fill="'+color+'">'+s+'</text>'
  const hostTitle=(x,y,s)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-family="Microsoft YaHei" font-size="20" font-weight="500" fill="white">'+s+'</text>'
  let body='<rect width="1290" height="896" fill="#09121E"/>'
  body+=text(37,55,'星纬    /    起落架与分区护盾',31)+text(824,53,'STREAM  DOCK  +  DECK',18,'#7799ac')
  for(const [i,name] of ['收起','收放中','放下','未知','护盾分区'].entries())body+=text(389+i*195-name.length*11,115,name,22,'#99b4c7')
  const examples=[['orig','wheel','起源   325a','轮式'],['drak','foot','德雷克   铁甲突袭','支撑脚'],['rsi','foot','RSI   北极星','支撑脚'],['default','neutral','未核实型号','中性折叠架']]
  for(const [i,[maker,gearKind,name,desc]]of examples.entries()){
   const y=140+i*180
   body+=text(38,y+60,name)+text(38,y+96,desc,19,'#8caac3')
   for(const [j,status]of [...states,'on'].entries()){
    const uri=read(j===4?tile:idsGear[0],maker,false,true,status,{gearKind,shieldHealth:health})
    body+='<image width="144" height="144" x="'+(317+j*195)+'" y="'+y+'" href="'+uri+'"/>'+hostTitle(389+j*195,y+133,j===4?'护盾':'起落架')
   }
  }
  write(path.join(capture,'gear-contact-r2.png'),draw(svg(1290,896,body,'0 0 1290 896')))
  write(path.join(capture,'gear-checks.json'),JSON.stringify({brands:rows.length,comparisons,states,kinds:names,labels:['zh','en'],shield:health}))
 }
})
