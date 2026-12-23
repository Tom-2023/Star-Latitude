const test=require('node:test'),assert=require('node:assert/strict');
const {groupArrival}=require('../src/arrival-group.cjs'),{proximity}=require('../src/site-rules.cjs');
const {ArrivalDetector}=require('../src/titles.cjs');
const root={id:'NyxSolarSystem',display_name:'Nyx'},dest={id:'Nyx1',display_name:'Nyx I'};
const m=(qt,path=[root])=>({ship:'DRAK_Ironclad_Assault',game:'GAME_STATE_IN_GAME',availability:'OK',quantum:'QUANTUM_TRAVEL_STATE_'+qt,hierarchy:path});
test('normal planet drop, hierarchy arrives late: present once and merge the delayed echo',()=>{
 const near=proximity();near.read({...m('TRAVELING'),destination:dest,eta_s:.1},undefined,100);
 assert.equal(near.read(m('COOLDOWN'),undefined,200),undefined);
 const title=near.read(m('IDLE'),undefined,380);
 assert.equal(title?.id,dest.id);
 assert.equal(near.read(m('IDLE',[root,dest]),dest,3150),undefined);
});
test('no guessed planet from an aborted jump or unconfirmed ETA',()=>{
 for(const eta of [0.8,null,undefined]){
  const near=proximity();near.read({...m('TRAVELING'),destination:dest,eta_s:eta},undefined,100);
  near.read(m('IDLE'),undefined,140);assert.equal(near.read(m('IDLE'),undefined,550),undefined)
 }
});
test('no name in drive plan: confirm a stable world promptly, retain child priority',()=>{
 const detector=new ArrivalDetector(),g=groupArrival();
 function step(qt,path,at){const f=m(qt,path);return g(f,detector.next(f,at,true),at)}
 step('TRAVELING',[root],100);step('COOLDOWN',[root],160);
 const h=[root,dest];assert.equal(step('IDLE',h,2840),undefined);assert.equal(step('IDLE',h,3000),undefined);
 assert.equal(step('IDLE',h,3130)?.id,dest.id);assert.equal(step('IDLE',h,3450),undefined)
});
