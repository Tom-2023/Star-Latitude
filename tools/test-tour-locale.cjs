// Star Latitude · offline localisation and optional assembled package check.
// Always execute sources from the worktree. A supplied directory is only read.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const file=x=>'renderer/v5/'+x+'.js'
const get=x=>require(path.join(root,file(x)))
const s=get('command-tour-spec'),lines=get('command-tour-lines'),arms=get('arms-core'),fc=get('fire-control')
const decks=lines.ships.flatMap(id=>s.resolve(id).decks)
const rooms=decks.flatMap(x=>x.rooms),cues=lines.ships.flatMap(id=>lines.script(id))
const chinese=/[\u3400-\u9fff]/
for(const item of [...decks,...rooms,...cues]){
 assert.match(item.zh,chinese,'Missing Chinese '+item.id)
 assert.ok(item.en&&!chinese.test(item.en),'Missing English '+item.id)
}
const guns=Object.values(arms.guns),mounts=Object.values(arms.data.ships).flatMap(x=>x.places)
const modelOnly=guns.filter(g=>!chinese.test(g.zh))
for(const g of modelOnly)assert.match(g.zh,/^(?:APAR|(?:AD|M|FL-|NN-|NDB-)\d+[AB]?)$/)
for(const g of guns){
 assert.ok(g.name)
 assert.match(arms.desc(g,false),chinese,g.name)
}
for(const slot of mounts){
 const zh=arms.station(slot,false),en=arms.station(slot,true)
 assert.match(zh,chinese)
 assert.doesNotMatch(zh,/([上前下后左右])\1|[a-zA-Z]|undefined/)
 assert.ok(en&&!chinese.test(en)&&!en.includes('undefined'))
}
const ammo=JSON.parse(read(file('ordnance')).split('SLOrdnance=')[1].replace(/;\s*$/,'')).items
const names=JSON.parse(read(file('crew-console')).match(/const names=(\{[\s\S]*?\});/)[1])
for(const key of Object.keys(ammo))assert.match(names[key],chinese,key)
assert.equal(fc.seatTitle('Manned Turret'),'有人炮塔')
assert.equal(fc.seatTitle('Lower Remote Turret #2',true),'Lower Remote Turret #2')
assert.match(fc.seatTitle('Lower Remote Turret #2'),/遥控炮塔 2 · 下/)
assert.equal(fc.seatTitle('U-2911'),'U-2911')
assert.equal(fc.presetTitle('Weapon Group 3'),'武器组 3')
assert.equal(fc.presetTitle('Alpha 3'),'Alpha 3')
const vm=require('node:vm'),roster=get('ship-layouts')
const panel=vm.runInNewContext(read(file('cockpit'))+';Cockpit',{window:{StarDisplay:{en:false}},document:{currentScript:{src:'file:///v5/cockpit.js'}},URL,DeckIndex:roster})
const sharedClasses={
 rsi_polaris_collector_military:['北极星 维科洛战争版','Polaris Wikelo War Special'],
 rsi_zeus_cl_collector_indust:['宙斯 Mk II CL 维科洛工作版','Zeus Mk II CL Wikelo Work Special'],
 anvl_lightning_f8:['F8A 闪电','F8A Lightning']
}
let classes=0
for(const record of roster.rows){
 const name=record.zh+'  /  '+record.name
 assert.match(record.zh,chinese,record.id)
 assert.equal(panel.shipName(record),name)
 assert.equal(panel.shipName({id:record.id},true),record.name)
 assert.equal(panel.shipName({name:record.name}),name)
 const role=panel.roleInfo(record)
 assert.match(role.cn,chinese,record.id)
 assert.doesNotMatch(role.cn,/[a-z]|undefined/i,record.id)
 for(const className of record.classes||[]){
  classes++
  const ship={className}
  const alt=sharedClasses[className.toLowerCase()]
  const expected=alt?{nameZh:alt[0],nameEn:alt[1]}:record
  assert.equal(panel.shipName(ship),alt?alt.join('  /  '):name)
  assert.equal(panel.shipName(ship,true),alt?alt[1]:record.name)
  assert.equal(panel.shortNames(ship).label,panel.shortNames(expected).label)
 }
}
assert.equal(panel.shipName({nameZh:'未登记'}),'未登记')
assert.equal(panel.shipName({className:'AEGS_Tiburon',nameZh:'鲨鱼'}),'激光鲨  /  Tiburon')
assert.equal(panel.shipName({name:'Unlisted tender'}),'Unlisted tender')
assert.equal(panel.shipName({nameEn:'Unlisted tender'}),'Unlisted tender')
assert.equal(panel.shipName(null),'')
assert.equal(fc.seatTitle('UpperRemoteTurret_02'),'遥控炮塔 02 · 上方')
assert.equal(fc.seatTitle('Manned Turret (Port) #1'),'有人炮塔 1 · 左舷')
assert.equal(fc.seatTitle('U-2911'), 'U-2911')
assert.equal(fc.presetTitle('WeaponPreset_3'),'预设 3')
assert.equal(fc.presetTitle('WeaponGroup_2',true),'WeaponGroup_2')
assert.equal(fc.presetTitle('Main battery'),'主炮组')
assert.equal(fc.presetTitle('My Main Battery'),'My Main Battery')
// Inspect the internal dictionary without exposing source data or new globals to production.
const orgPage={window:{}}
vm.runInNewContext(read(file('contract-card')).replace('window.SLContractCard=', 'window.fixture={organizationRows,affiliation}; window.SLContractCard='),orgPage)
const {organizationRows,affiliation}=orgPage.window.fixture
for(const [zh,en,...aliases] of organizationRows){
 assert.equal(affiliation(zh,true),en)
 assert.equal(affiliation(en,false),zh+' / '+en)
 for(const alt of aliases)if(!chinese.test(alt)){
  assert.equal(affiliation(alt,false),zh+' / '+alt)
  assert.equal(affiliation(alt,true),alt)
 }
}
assert.equal(affiliation('剜度，碎刃帮',true,true),'Vanduul, Shattered Blade')
assert.equal(affiliation('碎刃帮，剜度',false,true),'碎刃帮 / Shattered Blade，剜度 / Vanduul')
assert.equal(affiliation('People’s Alliance',false),'人民联盟 / People’s Alliance')
assert.equal(affiliation('Unknown InterSec Pilot',false),'Unknown InterSec Pilot')
assert.equal(affiliation('Words, Nine Tails',false,true),'Words, Nine Tails')
assert.equal(affiliation('Miles Eckhart',false),'Miles Eckhart')
assert.equal(affiliation('unknown',false),'unknown')
const v5=['contract-card','flight-pages','ship-boot','command-tour-fleet','command-tour-spec','command-tour-lines','command-tour','ship-layouts','deck-surface','deck-points','deck-reference','arms-data','arms-core','arm-plot','armory','ship-atlas','crew-station','story-player','fire-control','ordnance','crew-console','cockpit']
const required=[...v5.map(file),'renderer/index.html','renderer/demo.html','renderer/mobile.html','arms-sync.cjs','panel-session.cjs','preload.cjs','mobile-host.cjs','renderer/command-tour.css','renderer/fire-control.css','renderer/crew-console.css','renderer/ship-atlas.css']
for(const html of ['index','demo']){
 const contents=read('renderer/'+html+'.html')
 for(const name of v5)assert.ok(contents.includes('"v5/'+name+'.js"'),html+' missing '+name)
}
for(const name of required){
 const content=fs.readFileSync(path.join(root,name))
 assert.ok(content.length>0,name)
 if(process.argv[2]){
  const shipped=fs.readFileSync(path.resolve(process.argv[2],'Instruments/runtime/resources/app/src',name))
  assert.ok(content.equals(shipped),'Different content '+name)
 }
}
console.log({organizations:organizationRows.length,models:roster.rows.length,classes,decks:decks.length,rooms:rooms.length,lines:cues.length,mounts:mounts.length,ammo:Object.keys(ammo).length,guns:guns.length,modelOnly:modelOnly.length,checked:required.length,package:!!process.argv[2]})
