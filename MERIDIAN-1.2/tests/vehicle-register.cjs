// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const base='../app/src/renderer/v5/';
const d=global.DeckIndex=require(base+'ship-layouts');
global.DeckSurface=require(base+'deck-surface');
global.SLDeckPoints=require(base+'deck-points');
global.SLDeckPlans=require(base+'deck-reference');
global.SLArms=require(base+'arms-core');
const reg=require(base+'roster-audit'),v=reg.entries(d,SLArms);

test('all roster models can open a map with a declared level of detail',()=>{
 assert.equal(v.length,308);
 assert.equal(new Set(v.map(s=>s.id)).size,v.length);
 for(const row of v){
  assert.ok(row.levels>=1&&row.name&&row.cn&&reg.byKind[row.kind],row.id);
  if(row.alias)assert.ok(d.byId.get(row.alias),row.id);
  if(row.fit!=='none')assert.ok(row.slots>0,row.id);
  assert.equal(row.unknown,0,row.id)
 }
 assert.equal(v.filter(s=>s.yr).length,reg.dates.size);
 assert.equal(v.filter(s=>s.yr).length,30);
 assert.equal(v.filter(s=>s.core).length,reg.reviewed.length);
 assert.deepEqual(['plan','cabin','seat','surface'].map(k=>v.filter(s=>s.kind===k).length),[124,52,80,52]);
 assert.equal(v.filter(s=>s.fit==='rated').length,191);
});
test('gun rooms link to a current, colour-matched weapons station',t=>{
 let count=0;
 for(const id of Object.keys(d.plans)){
  const m=d.profile(id);if(!m)continue;
  const a=SLArms.resolve(m);if(!a)continue;
  for(let i=0;i<m.decks.length;i++){
   const f=DeckSurface.sheetFor(m,i);if(!f)continue;
   for(const room of f.rooms)if(room.cls==='amber'||room.arm){
    const tag=id+' / '+i+' / '+room.k;
    assert.ok(room.arm&&a.places.some(p=>p.code===room.arm),tag);
    assert.equal(room.tint,SLArms.tone(room.arm),tag);count++
   }
  }
 }
 assert.ok(count>=94);t.diagnostic(count+' linked rooms')
});
