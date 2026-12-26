// Local, synthetic pages only. No game data or calls to the public website.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const src=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../app'),'src');
const ore=require(path.join(src,'ore-reference.cjs')),db=require(path.join(src,'mining-reference.cjs'));
const core=require(path.join(src,'renderer/v5/mining-core.js'));
const headings={ship:'Ship Laser Ores',roc:'ROC Vehicle Gems',hand:'FPS Hand Gems'};
const names=[...new Set(Object.values(ore.layout).flatMap(row=>row.ship||[]))];
const directory='MINERAL MARKET INTELLIGENCE PATCH 5.0 '+names.map((name,j)=>
 name+' Server Base 1,000 aUEC/SCU Radar Sig (⊙) Base (1×) '+(3000+j).toLocaleString('en-US')+' RS').join(' ');
function fakeLocations(){
 return 'LOCATION FINDER PATCH 5.0 Showing '+Object.keys(ore.layout).length+' celestial bodies '+
 Object.entries(ore.layout).map(([place,row])=>place+' Orbit: TEST '+Object.entries(row).map(([m,list])=>
  headings[m]+' ('+list.length+') '+list.map(name=>{
   const title=place==='Hurston'&&name==='Corundum'?'Inside Aluminium rocks':'View '+name+' details';
   return '<a title="'+title+'" href="/data/mineral-directory/'+name.toLowerCase()+'"><span>'+name+'</span></a> 10 %'
  }).join(' ')).join(' ')+' Optimal Refinery').join(' Scan Log ');
}
test('one ore can be a byproduct at one body and a primary rock elsewhere',()=>{
 const hosts={},signatures=ore.parseSignals(directory),data=ore.parse(fakeLocations(),hosts);
 assert(ore.valid(data));assert(ore.validHosts(hosts));assert(ore.validSignals(signatures));
 assert.deepEqual(core.rockTarget({hosts,signatures},'Hurston','Corundum'),{secondary:true,rocks:[{name:'Aluminium',rs:signatures.Aluminium}]});
 assert.deepEqual(core.rockTarget({hosts,signatures},'Aberdeen','Corundum'),{secondary:false,rocks:[{name:'Corundum',rs:signatures.Corundum}]});
 assert.equal(core.rockTarget({ore:data},'Hurston','Corundum'),null);
 assert.equal(core.rockTarget({hosts},'Hurston','Corundum').rocks[0].rs,null);
});
test('unrelated, incomplete or malformed references cannot change a target',()=>{
 const fake=fakeLocations();
 for(const bad of ['Inside Corundum rocks','Inside Ice rocks','Inside unexpected rocks','Other data'])
  assert.throws(()=>ore.parse(fake.replace('Inside Aluminium rocks',bad),{}));
 assert.throws(()=>ore.parse(fake.replace('title=','unknown='),{}));
 assert.throws(()=>ore.parse(fake.replace('5.0','6.0'),{}));
 for(const bad of [directory.replace('PATCH 5.0','PATCH 5.1'),directory.replace('Aluminium','Other'),directory.replace('Base (1×)','Missing'),directory+directory])
  assert.throws(()=>ore.parseSignals(bad));
});
test('old cache refreshes immediately, an offline request preserves it byte for byte',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-ore-')),file=path.join(dir,'mining-50.json');
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const cached={at:Date.now(),version:'5.0',ore:ore.parse(fakeLocations()),heads:Array(14).fill([3000,0,2,0]),
  passive:Array(18).fill([0,0]),extraPower:Array(10).fill(0),partResistance:Array(30).fill(0),
  patches:Array(6).fill([5,0,0]),surge:[20,0,1,4,3]};
 const old=JSON.stringify(cached);fs.writeFileSync(file,old);db.init(dir);assert.deepEqual(JSON.parse(JSON.stringify(db.read())),cached);
 assert.equal(db.nextCheck(),0);
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{requests.push(url);assert.equal(options.credentials,'omit');throw Error('offline')});
 assert.equal(await db.update(),null);assert.equal(fs.readFileSync(file,'utf8'),old);
 assert.deepEqual(requests.sort(),['gadgets','mineral-directory','mining-heads','ore-by-location'].map(s=>'https://scminer.rocks/data/'+s));
 const hosts={};ore.parse(fakeLocations(),hosts);
 // init() is idempotent per profile. Opening a second, complete cache
 // is distinct from asking an already started session to read it again.
 const complete=path.join(dir,'complete');fs.mkdirSync(complete);
 fs.writeFileSync(path.join(complete,'mining-50.json'),JSON.stringify({...cached,hosts,signatures:ore.parseSignals(directory),signaturesAt:cached.at}));
 db.init(dir);assert.equal(db.nextCheck(cached.at),0);
 db.init(complete);assert.deepEqual(db.read().hosts,JSON.parse(JSON.stringify(hosts)));assert.equal(db.nextCheck(cached.at),8*3600000);assert.equal(db.nextCheck(cached.at+8*3600000),0)
});
