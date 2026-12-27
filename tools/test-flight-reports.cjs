'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {flightRecorder}=require('../star-big-title-0.3.0/src/flight-report.cjs')
const {store,cutoff,writeExport}=require('../star-big-title-0.3.0/src/flight-reports-store.cjs')
const {report,lines}=require('../star-big-title-0.3.0/src/settings/flight-totals.js')
const base=Date.parse('2026-12-26T23:59:40+08:00')
function sample(i,{ship='RSI_Polaris',name='RSI Polaris',who='test.private',seated=true,pay=500000,speed=100,down=false,h=.85,q=.56,travel,mission,rev=1,events=[],vehicleType='SPACESHIP',dummy}={}){
 const actor={playerName:who,uecBalance:String(pay),locomotion:seated?'ACTOR_LOCOMOTION_STATE_SEATED':'ACTOR_LOCOMOTION_STATE_ON_FOOT'}
 if(mission)actor.trackedContract={revision:rev,details:mission===true?undefined:{contractId:mission.id||'p',title:mission.title||'运输合约',objectivesTotal:4,objectivesCompleted:mission.done||0}}
 return {header:{sequence:String(i+1)},game:{state:'GAME_STATE_IN_GAME'},events:{events:events.map(type=>({type:'GAME_EVENT_TYPE_ACTOR_'+type}))},actor:{state:actor},
  vehicle:seated?{state:{type:'VEHICLE_TYPE_'+vehicleType,className:ship,name,health:dummy||0,
   flight:{state:{isLanded:down},instruments:{speed,hydrogenFuel:h,quantumFuel:q}},
   quantumTravel:travel==null?{}:{state:'QUANTUM_TRAVEL_STATE_TRAVELING',remainingDistanceM:travel,destination:{id:'d'}}}}:null}
}
function flight(d,n=base){
 for(let i=0;i<51;i++){
  const packet=sample(i,{speed:100,down:i<3||i>=31&&i<37,seated:i<37||i>=41,
   ship:i<41?'RSI_Polaris':'DRAK_Ironclad_Assault',name:i<41?'RSI Polaris':'Drake Ironclad Assault',
   pay:i<18?500000:i<28?612000:600000,events:i===40?['DEAD']:i===41?['RESPAWN']:[],
   h:i<14?.85:i<31?.75:.975,q:i<16?.56:.46,travel:i>=9&&i<=16?(16-i)*1e6:undefined,
   mission:i===0?{done:0}:i>0&&i<18?true:i===18?{done:4}:i<20?true:i===25?{title:'前线补给',id:'x',done:1}:i>25&&i<35?true:null,
   rev:i<18?1:i<20?2:3})
  d.observe(packet,n+1000*i)
  if(i===40)d.observe(packet,n+1000*i+100)
 }
}
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'sl-flight-tests-'))
const safe={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(Buffer.from(s).toString('base64')),decryptString:b=>Buffer.from(b.toString(),'base64').toString()}
if(require.main===module){
test('Weighted vital signs exclude gaps, first low health, red-zone intervals and respawns',()=>{
 const d=flightRecorder()
 function v(t,food,drink,hp=100,events=[]){
  const packet=sample(t,{events})
  const val=current=>({current,max:100})
  packet.actor.vitals={health:val(hp),thirst:val(drink),hunger:val(food),oxygen:val(99)}
  d.observe(packet,base+t)
 }
 v(0,20,10);v(1000,18,9);v(1500,10,55,60,['DOWNED']);v(3000,8,40,0,['DEAD'])
 v(3500,100,100,100,['RESPAWN']);d.gap();v(22000,100,100)
 const r=d.current(),f=report([r],{},true)
 assert.equal(r.vitals.hunger.ms,3000)
 assert.equal(r.vitals.hunger.sum,19000+7000+13500)
 assert.equal(f.averages[3][1],'99%')
 assert.equal(r.events.find(a=>a.kind==='hunger').at,base+1000)
 assert.equal(r.events.find(a=>a.kind==='thirst').end,base+1500)
 assert.equal(r.events.find(a=>a.kind==='hunger').min,8)
 assert.equal(r.events.filter(e=>e.kind==='pilot').length,1)
 assert.match(lines(f,true),/人物倒地/);assert.match(lines(f,false),/平均饱食/)
})
test('Combat log de-duplicates lamps, separates radar, merges short damage bursts and drops gap transitions',()=>{
 const d=flightRecorder()
 const frame=(i,light,health,shield,hp=100,off=false)=>{
  const a=sample(i),v=a.vehicle.state
  v.annunciators={misl:'ANNUNCIATOR_STATE_'+light,radr:'ANNUNCIATOR_STATE_MINOR_ON',wpn:'ANNUNCIATOR_STATE_OFF',shld:off?'ANNUNCIATOR_STATE_MAJOR_ON':'ANNUNCIATOR_STATE_NOMINAL'}
  a.actor.vitals={health:{current:hp,max:100}}
  v.health=health;v.shields={level:shield,faces:[shield,.5]};v.power={shieldGenerators:!off,shieldEmitters:!off}
  d.observe(a,base+i*500)
 }
 frame(0,'NOMINAL',1,1)
 frame(1,'MAJOR_ON',.95,.6,98)
 frame(2,'MAJOR_FLASHING',.93,.4,94)
 frame(3,'MAJOR_ON',.84,0,90)
 frame(4,'UNSPECIFIED',.84,0,90)
 frame(5,'NOMINAL',.84,.1,90)
 frame(6,'NOMINAL',.84,0,90,true)
 d.gap();frame(11,'NOMINAL',.45,1,100)
 const r=d.current(),shots=r.events.filter(x=>x.signal==='misl')
 assert.equal(shots.length,2);assert.deepEqual(shots.map(x=>x.level),[2,0])
 assert.equal(r.events.filter(x=>x.kind==='hull').length,1)
 assert.equal(r.events.filter(x=>x.kind==='pilot').length,1)
 assert.equal(r.events.filter(x=>x.signal==='shld'||x.signal==='wpn').length,0)
 const msg=report([r],{},true),out=lines(msg,true)
 assert.equal(msg.events.length,msg.eventsBy.length)
 for(const phrase of ['导弹来袭','雷达告警','导弹告警解除','船体下降  100% → 84%','护盾归零','人物生命下降','护盾关闭','护盾恢复'])assert.ok(out.includes(phrase),phrase)
 assert.ok(!out.includes('100% → 45%'))
})

test('One opening sample, delayed delivery, reconnect gap, safe large values, privacy and relogin',()=>{
 const known=[]
 const d=flightRecorder({before:(who,t)=>{known.push(who);return {total:'300',at:t-20}}})
 d.observe(sample(0,{pay:'invalid'}),base);assert.equal(d.current().latest,null)
 d.observe(sample(1,{pay:0}),base+1000);assert.equal(d.current().opening,'0')
 d.observe(sample(2,{pay:100}),base+2000);d.gap()
 d.observe(sample(4,{pay:'9007199254740993'}),base+8000)
 const a=d.current()
 assert.equal(a.latest,'9007199254740993');assert.equal(a.unobserved,'9007199254740893')
 assert.equal(a.earned,'100');assert.equal(a.offline,'-300')
 assert.deepEqual(known,['test.private'])
 const doc=report([a],{},true)
 assert.match(lines(doc,true),/9,007,199,254,740,993/)
 const hidden=report([a],{hideBalance:true},true)
 assert.equal(hidden.wallet,null);assert.doesNotMatch(lines(hidden,true),/9,007,199,254|test.private/)
 d.observe(sample(5,{who:'Second',pay:910}),base+9000)
 assert.equal(d.current().opening,'910');assert.equal(d.current().earned,'0')
 d.observe({game:{state:'GAME_STATE_FRONT_END'}},base+10000)
 d.observe(sample(0,{who:'Second',pay:400}),base+12000)
 assert.equal(d.current().opening,'400');assert.equal(d.current().offline,'100')
 assert.equal(d.current().spent,'0');assert.deepEqual(known,['test.private','Second','Second'])
})
test('Balance check consults only the same character in existing encrypted ledger',()=>{
 const {create}=require('../MERIDIAN-1.2/app/src/telemetry/ledger.cjs')
 const dir=tmp()
 try{
  const ledger=create(dir,safe)
  ledger.observe(sample(0,{pay:99}),base);ledger.reset()
  ledger.observe(sample(0,{pay:200,who:'Other'}),base+1000);ledger.close()
  const next=create(dir,safe)
  assert.equal(next.before('New',base+2000),null)
  assert.equal(next.before('test.private',base),null)
  assert.deepEqual(next.before('test.private',base+2000),{total:'99',at:base})
  next.close()
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})

test('Measured time, revisions, fuel, total distance, duplicate frames and distinct hulls',()=>{
 const d=flightRecorder(); flight(d)
 const r=d.current()
 assert.equal(r.play,50000);assert.equal(r.walk,3000)
 assert.equal(r.qtTime,7000);assert.equal(r.quantum,7e6);assert.equal(r.air,2700)
 assert.equal(r.ships.length,2);assert.equal(r.changes,1);assert.equal(r.deaths,1)
 assert.equal(r.takeoffs,1);assert.equal(r.landings,1)
 assert.ok(Math.abs(r.ships[0].h-.10)<.0001);assert.ok(Math.abs(r.ships[0].q-.10)<.0001)
 assert.equal(r.contracts.length,2);assert.equal(r.contracts[0].ms,19000)
 assert.equal(r.contracts[0].completed,4);assert.equal(r.contracts[0].status,'unknown')
 assert.equal(r.transactions[0].to,null);assert.equal(r.earned,'112000');assert.equal(r.spent,'-12000')
 assert.equal(r.transactions.length,2);assert.ok(!JSON.stringify(r).includes('test.private'))
 const totals=report([r],{walkSpeed:3.6},true)
 assert.equal(totals.details.find(([name])=>name==='平均时速')[1],'360 km/h')
 assert.ok(!totals.details.some(([name])=>name==='步行估算'))
 assert.ok(!lines(totals,true).includes('步行估算'))
 r.contracts[0].title='史'+'坦顿 · 大宗货运'
 assert.match(lines(report([r],{},true),true),/斯坦顿 · 大宗货运/)
 assert.ok(lines(totals,true).includes('运输合约'));assert.ok(!lines(totals,false).includes('前线补给'))
})
test('No income across data gaps, no losses counted as explosions, menu and actor switches separate sessions',()=>{
 const d=flightRecorder();d.observe(sample(1),base);d.gap();d.observe(sample(2,{pay:990000}),base+59000)
 assert.equal(d.current().earned,'0');assert.equal(d.current().air,0);assert.equal(d.current().changes,0)
 d.observe(sample(3,{who:'other'}),base+60000);assert.equal(d.current().start,base+60000)
 d.observe(sample(4,{vehicleType:'GROUND'}),base+61000);assert.equal(d.current().ships.length,0)
 d.observe({game:{state:'GAME_STATE_FRONT_END'}},base+62000);assert(!d.current())
 d.observe(sample(22),base+63000);d.observe(sample(1),base+64000);assert.equal(d.current().start,base+64000)
 d.observe(sample(2),base+199000);assert.equal(d.current().start,base+199000)
})
test('Retention, opt-out, local confirmation, 1/3/7-day history, no cross-session payments',async()=>{
 let now=base,dir=tmp()
 const prefs={enabled:true,months:120,walkSpeed:4.6}
 const open=()=>store({dir,os:safe,clock:()=>now})
 let d=open()
 assert.equal((await d.run('read')).options.months,18)
 assert.ok((await d.run('configure',prefs)).ok)
 for(const q of [0,5,7]){flight(d,base+q*86400000);d.close()}
 now=base+7*86400000+60000
 const query=range=>d.run('read',{range})
 assert.equal((await query('1')).rows.length,1);assert.equal((await query('3')).rows.length,2);assert.equal((await query('7')).rows.length,2)
 const id=(await query('last')).rows[0].id
 const edit=(type,value,index=0)=>d.run('amend',{id,index,type,value})
 assert.ok((await edit('status','completed')).ok)
 assert.ok(!(await edit('payment',3)).ok);assert.ok(!(await edit('payment',0,1)).ok)
 assert.ok((await edit('payment',0)).ok);assert.ok((await edit('payment',1)).ok)
 d=open();const t=report((await query('last')).rows,prefs,false)
 assert.equal(t.complete,1);assert.equal(t.missions[0][4],'—');assert.equal(t.missions[1][4],'+112,000')
 assert.ok(!(await d.run('configure',{...prefs,months:18})).ok)
 assert.ok((await d.run('configure',{...prefs,enabled:false})).ok)
 d.observe(sample(1),now);assert.equal((await query('list')).rows.length,3)
 now=Date.parse('2032-04-01T00:00:00Z')
 assert.equal((await query('list')).rows.length,3)
 assert.ok((await d.run('configure',{...prefs,months:18,shorten:true})).ok)
 assert.equal((await query('list')).rows.length,0);assert.ok(!(await d.run('erase',{id:'../'})).ok)
 assert.equal(new Date(cutoff(new Date(2025,7,31).getTime(),18)).getDate(),29)
})
test('Unavailable encryption keeps memory only. Report exports are user-chosen and validate extension.',async()=>{
 const dir=tmp(),d=store({dir,os:{isEncryptionAvailable:()=>false},clock:()=>base+73000})
 flight(d);d.close()
 assert.deepEqual(fs.readdirSync(path.join(dir,'FlightReports')),[])
 const result=await d.run('read');assert.equal(result.issue,'memory');assert.equal(result.rows.length,1)
 const api={app:{getPath:()=>dir},shell:{showItemInFolder(){}},dialog:{showSaveDialog:async()=>({filePath:path.join(dir,'demo.exe')})}}
 assert.equal((await writeExport(api,{text:'ok'})).ok,false)
 api.dialog.showSaveDialog=async()=>({filePath:path.join(dir,'demo.txt')})
 assert.ok((await writeExport(api,{text:'ok'})).ok)
 assert.equal(fs.readFileSync(path.join(dir,'demo.txt'),'utf8'),'\ufeffok')
})
}
module.exports={sample,flight,base,safe,tmp}
