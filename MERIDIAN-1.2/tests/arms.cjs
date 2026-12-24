// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../app/src/renderer/v5/arms-core.js');
const I=require('../app/src/renderer/v5/ship-layouts.js');
const memory=(items=new Map())=>({setItem:(k,v)=>items.set(k,v),getItem:k=>items.get(k)});
const main=()=>I.profile(I.byId.get('perseus'));
test('station identifiers match across decks and layouts',()=>{
 const checks={perseus:[2,2,6,18],polaris:[5,1,7,29],galaxy:[0,3,0,6],idrism:[7,4,11,34],hullc:[0,2,0,6],railen:[2,0,0,8]};
 for(const [id,a] of Object.entries(checks)){
  const t=A.open(I.profile(I.byId.get(id)),memory());
  const panels=t.ref.places;
  assert.deepEqual(['M','R','D'].map(c=>panels.filter(p=>p.code.startsWith(c)).length).concat(panels.flatMap(p=>p.guns).length),a);
  for(const p of panels)assert.equal(p.pos?.length,3,id+' '+p.code)
 }
 const {places}=A.resolve(main());
 assert.deepEqual(places.slice(0,4).map(t=>[t.code,t.where]),[['M1','top'],['M2','bottom'],['R1','bottom'],['R2','top']]);
 assert.equal((new Set(places.map(t=>A.tone(t.code)))).size,places.length);
 const d={rooms:['mDown','mUp','copilot','seatG'].map(kind=>({kind,k:kind,cls:'amber'}))};
 A.decorate(main(),0,d);assert.deepEqual(d.rooms.map(r=>r.arm),['M2','M1','R2','R1']);
});
test('all gun positions have bounded choices, independently switch and reload',t=>{
 let n=0,variants=0;
 for(const [id,m] of Object.entries(A.data.ships)){
  const s=memory(),record=A.open({id},s);assert.ok(I.byId.has(id));
  const seen=new Set();
  for(const p of m.places){
   assert.ok(!seen.has(p.code),id);seen.add(p.code);
   if(p.pos)assert.ok(p.pos.every(v=>Number.isInteger(v)&&v>=0&&v<=100));
   for(const [i,slot] of p.guns.entries()){
    n++;const candidates=A.list(slot);
    assert.equal(record.read(p,i),slot.stock);
    if(slot.stock)assert.ok(candidates.includes(slot.stock));
    if(slot.pool==='locked')assert.ok(candidates.length<=1);
    const imposter=Object.keys(A.guns).find(k=>A.guns[k].size!==slot.size&&A.guns[k].size!==slot.maxSize);
    assert.equal(record.update(p,i,imposter),false);
    assert.equal(record.update(p,i,'__proto__'),false);
    for(const k of candidates){
     assert.ok(A.guns[k].size===slot.size||A.guns[k].size===slot.maxSize);
     if(k!==slot.stock)assert.ok(slot.pool===A.guns[k].pool);
     assert.equal(record.update(p,i,k),true);assert.equal(record.read(p,i),k);
     variants++;
    }
    assert.equal(A.open({id},s).read(p,i),record.read(p,i));
    assert.ok(record.update(p,i,null))
   }
  }
 }
 t.diagnostic(JSON.stringify({shipRecords:Object.keys(A.data.ships).length,slots:n,fitChecks:variants}));
 assert.ok(n>950&&variants>9000)
});
test('size, type, shorthand, transliteration, ordering and dedicated parts',()=>{
 const [t]=A.resolve(main()).places;
 assert.deepEqual(t.guns.map(g=>g.size),[8,8,3,3]);
 const [large,,small]=t.guns;
 assert.equal(A.list(large).length,1);assert.equal(A.guns[large.stock].dps,9720);
 assert.equal(A.guns[small.stock].dps,1094.4);
 const hits=A.list(small,'CF-337 黑豹');
 for(const x of ['Panther','hb','hei bao','黑豹','cf337','CF-337'])assert.deepEqual(A.list(small,x),hits);
 assert.ok(hits.length>0);assert.equal(A.list(small,'螳螂')[0],small.stock);
 assert.deepEqual(A.list(small,'tl 220'),[small.stock]);
 const all=A.list(small,'','dps','physical');assert.ok(all.length>=5);
 for(const [i,k]of all.entries()){const g=A.guns[k];assert.equal(g.damage,'physical');if(i)assert.ok(g.dps<=A.guns[all[i-1]].dps)}
 const pd=A.resolve(main()).places.find(t=>t.code==='D1');assert.equal(pd.mount,2);
 assert.equal(pd.guns[0].size,1);assert.equal(A.list(pd.guns[0]).length,2);
 assert.ok(!A.list({size:2,pool:'standard'}).some(k=>/vng/.test(k)));
 assert.equal(A.list({size:2,pool:'vanguard'}).length,6)
});
test('saved copies, per barrel changes, paired guns, rename, erase and reload are scoped to the hull',()=>{
 const s=memory();let r=A.open(main(),s);
 const [a,b]=r.ref.places,w=A.list(a.guns[2],'黑豹')[0],g=a.guns[2].stock;
 assert.ok(r.write(' A舰  ',false));assert.equal(r.current().name,'A舰');
 assert.ok(r.write('B舰',true));assert.ok(!r.write('A舰',true));
 assert.ok(r.update(a,2,w));assert.equal(r.read(a,3),g);
 assert.ok(r.update(a,2,w,true));assert.equal(r.read(a,3),w);
 assert.equal(r.read(a,0),a.guns[0].stock);assert.equal(r.read(b,2),g);
 r=A.open(main(),s);assert.equal(r.current().name,'B舰');assert.equal(r.read(a,2),w);
 r.choose(1);assert.equal(r.read(a,2),g);
 assert.ok(!r.choose(99));assert.equal(r.current().id,1);
 const peer=A.open({id:'galaxy'},s);assert.equal(peer.book.length,1);
 r.choose(2);assert.ok(r.reset());assert.equal(r.read(a,2),g);
 assert.ok(r.drop());assert.ok(!r.drop());assert.equal(r.current().name,'A舰')
});
test('only the confirmed UI path may delete the last named copy; stale tabs and read-only stores fail safely',()=>{
 for(const nativeRemove of [false,true]){
  const data=new Map(),s=memory(data);
  if(nativeRemove)s.removeItem=k=>data.delete(k);
  const a=A.open(main(),s);
  assert.equal(a.drop(true),false);assert.ok(a.write('Watch',false));
  const stale=A.open(main(),s);
  assert.equal(a.drop(),false);assert.ok(a.drop(true));
  assert.equal(A.open(main(),s).current().name,'');
  assert.equal(stale.drop(true),false);assert.equal(stale.current().name,'Watch');
  assert.ok(a.write('Second watch',false));
  s.removeItem=()=>{};
  assert.equal(a.drop(true),false);assert.equal(a.current().name,'Second watch')
 }
});
test('tampered, invalid and unavailable storage do not prevent local inspection',()=>{
 const s=memory();s.setItem(A.keyFor('perseus'),JSON.stringify({active:4,book:[{id:4,name:'test',fits:{invalid:'xx'}}]}));
 const r=A.open(main(),s);assert.equal(r.skipped,1);
 const t=A.open(main(),{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}});
 assert.equal(t.saved,false);assert.ok(t.write('offline',true));assert.equal(t.saved,false);
 assert.equal(A.open({id:'not-present'},s),null)
});
test('stock gun exceptions, empty mounts and selectable size range',()=>{
 const ship=k=>A.data.ships[k].places;
 const gun=(k,i)=>ship(k).find(p=>p.code==='P'+i).guns[0];
 const gunCount=k=>ship(k).flatMap(p=>p.guns).filter(g=>g.stock).length;
 assert.equal(gunCount('hyun'),4);assert.equal(gunCount('reliantkore'),4);
 assert.equal(ship('hyun').find(p=>p.code==='P4').pos,null);
 assert.equal(A.guns[gun('f7cmsuperhornetheartseekermki',2).stock].name,'M6A Cannon');
 assert.equal(gunCount('p52merlin'),3);
 for(const k of ['auroramkies','auroramkimr','auroramkicl','auroramkilx','mustangalpha','mustangbeta','raft']){
  const slots=ship(k).flatMap(p=>p.guns);
  assert.equal(slots.filter(g=>g.empty).length,2);
  for(const s of slots.filter(g=>g.empty))assert.ok(!s.stock&&s.size===1&&A.list(s).length>1)
 }
 const bare=gun('idrisp',1);assert.ok(bare.empty&&!bare.stock);assert.deepEqual(A.list(bare),[]);
 const alt=gun('avengertitanrenegade',1);assert.match(A.guns[alt.stock].name,/Broadsword/);
 assert.match(A.guns[gun('avengertitanrenegade',2).stock].name,/Omnisky/);
 assert.deepEqual(new Set(A.list(alt).map(k=>A.guns[k].size)),new Set([3,4]));
 const storage=memory(),r=A.open({id:'avengertitanrenegade'},storage),p=r.ref.places.find(p=>p.code==='P1');
 const big=A.list(alt).find(k=>A.guns[k].size===4);
 assert.ok(r.update(p,0,big));assert.equal(A.open({id:'avengertitanrenegade'},storage).read(p,0),big);
 assert.ok(r.update(p,0,null));assert.equal(r.read(p,0),alt.stock);
});
