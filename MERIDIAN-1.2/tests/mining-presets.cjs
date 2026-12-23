// Offline fitting checks use fixture data and an isolated profile.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const src=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../app'),'src');
const {miningLog}=require(path.join(src,'mining-log.cjs'));
const {shipProfile}=require(path.join(src,'telemetry/ship-profile.cjs'));
const {gauges}=require(path.join(src,'mobile-model.cjs'));
const core=require(path.join(src,'renderer/v5/mining-core.js'));
const fleet=require(path.join(src,'renderer/v5/flight-roster.js'));
const db={heads:core.heads.map((_,i)=>[1000+i*10,-10,i===3?3:2]),passive:[[10],[20],[30]]};
const setup=(t,initial)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-fit-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'mining-presets.json');
 if(initial)fs.writeFileSync(file,initial);
 const open=()=>miningLog(dir,()=>5000);
 return {open,file};
};
const beam=(head,parts=[0,0])=>({head,parts,custom:false,w:db.heads[head][0],mod:-10,buff:0});
const triple=()=>({id:1,name:'夜班 · 里格',...beam(3,[2,3,4]),selected:2,
 wings:[beam(1,[2,0]),{...beam(1,[3,4]),custom:true,w:4871,buff:12.5,mod:-21.2}]});
const frame=(nameEn,op='COMBAT')=>({timestamp:5000,ship:{nameEn},context:{op}});

test('all catalog mining ships get per-variant loadouts on both displays, including duplicate lasers',t=>{
 const {open}=setup(t),writer=open(),mobile=gauges(),keys=new Set();
 const miners=fleet.filter(r=>r.kind==='ship'&&r.role?.includes('Mining'));
 const counts=[0,0];
 for(const r of miners){
  const raw={name:r.name,className:r.classes[0]},ship={...raw,...shipProfile(raw)};
  const m={...frame(r.name,'QUANTUM_NAVIGATION'),ship,miningHeads:[]};
  const hull=core.shipKey(ship),multi=/mole/i.test(r.name);
  assert.ok(hull);assert.equal(core.shipKey(mobile(m).ship),hull);
  assert.equal(core.stationCount(hull),multi?3:1,r.name);
  assert.ok(!keys.has(hull));keys.add(hull);counts[+multi]++;
  const preset={...(multi?triple():{id:1,...beam(0)}),name:r.zh};
  const a=writer.forModel({hull,preset},m,db);
  assert.ok(a.ok,r.name);
  assert.equal(a.configs.length,1);
  assert.deepEqual(open().forModel(null,mobile(m),db).configs,[{...preset,rev:1}]);
 }
 assert.ok(counts[0]>=7&&counts[1]>=5);
 assert.deepEqual(core.match([{name:'Helix II'},{name:'Helix II'},{name:'Arbor MH2'}]),[3,3,1]);
 assert.equal(core.stationCount('golemox'),1);
 assert.ok(core.modules.slice(2,5).every(s=>s.startsWith('里格')&&s.includes('Rieger')));
});
test('legacy single centre, rename, save as, stale edit on another screen and restart',t=>{
 const hull='mole',p={id:1,...beam(1,[3,0])},m=frame('MOLE');
 const {open}=setup(t,JSON.stringify({mole:[p]})),api=open();
 const save=preset=>api.forModel({hull,preset},m,db);
 assert.deepEqual(api.forModel(null,m,db).configs,[p]);
 const first=save(triple()).configs[0];assert.equal(first.rev,1);
 const second=save({...first,name:'早班'}).configs[0];assert.equal(second.rev,2);
 assert.equal(save(first).error,'conflict');
 assert.ok(save({...second,name:'晚班',id:2,rev:0}).ok);
 const list=open().forModel(null,m,db).configs;
 assert.deepEqual(list.map(a=>a.name),['晚班','早班']);
 assert.deepEqual(list[1],second);
 assert.notEqual(core.fitted(db,second.wings[0],second.wings[0].parts).nominal,
                 core.fitted(db,second.wings[1],second.wings[1].parts).nominal);
 assert.deepEqual(api.forModel(null,frame('Prospector'),db).configs,[]);
});
test('wrong target, malformed wing, bad name, stale data and non-mining journal writes are rejected',t=>{
 const {open,file}=setup(t),api=open(),m=frame('MOLE'),p=triple(),row={hull:'mole',preset:p};
 for(const bad of [{wings:[p]},{wings:[beam(3),beam(1)]},{wings:[p,beam(1,[1,99])]},{selected:3},{name:'错\n名'},{name:'x'.repeat(25)}]){
  assert.equal(api.forModel({...row,preset:{...p,...bad}},m,db).error,'invalid')
 }
 assert.equal(api.forModel({hull:'prospector',preset:p},frame('Prospector'),db).error,'invalid');
 assert.equal(api.forModel(row,frame('Prospector'),db).error,'invalid');
 assert.equal(api.forModel(row,{...m,timestamp:2000},db).error,'offline');
 assert.equal(api.forModel(row,null,db).error,'offline');
 assert.equal(api.forModel({...row,preset:{id:1,...beam(1)}},m,db).error,'invalid');
 assert.equal(api.forModel({undo:1},m,db).error,'mode');
 const obs={...beam(1),mass:100,res:20,inst:1,scan:0,patch:0,slots:2,hull:'mole',people:1,boost:0,peak:null,grade:null,stage:0,result:'ok',site:'',ore:''};
 assert.equal(api.forModel(obs,m,db).error,'mode');
 assert.equal(fs.existsSync(file),false);
 assert.ok(api.forModel(row,m,db).ok);
 assert.ok(api.forModel(obs,frame('MOLE','MINING'),db).ok);
 assert.equal(api.forModel(obs,frame('MOLE','MINING'),db).error,'fast');
 assert.equal(open().forModel(null,m,db).rows.length,1);
});
test('a damaged preset file is never replaced with a blank library',t=>{
 const {open,file}=setup(t,'{broken');
 assert.equal(open().forModel({hull:'mole',preset:triple()},frame('MOLE'),db).error,'disk');
 assert.equal(fs.readFileSync(file,'utf8'),'{broken');
});
