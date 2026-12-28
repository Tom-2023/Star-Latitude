'use strict'
// Run from the project root. This check does not generate, install, or publish audio.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const v=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const script=fs.readFileSync(path.join(v,'command-tour.js'),'utf8')
const mock={module:{exports:{}},require(id){return require(path.join(v,id))}}
vm.runInNewContext(script.replace('const api=Object.freeze({available','const api=Object.freeze({camera,bounds,moment,available'),mock)
const {camera,bounds,compile,moment}=mock.module.exports
const w=require(path.join(v,'command-tour-lines.js'))
const spec=require(path.join(v,'command-tour-spec.js'))
const profiles=require(path.join(v,'../../telemetry/ship-profile.cjs'))
assert.equal(w.ships.length,34)
let voice=0,cues=0,edges=0,frames=0,worst=0,touch=0,at=''
const waiting=[],results=[]
const points=(s,q)=>q.focus.map(a=>a.id)
for(const vehicle of ['DRAK_Caterpillar','Drake Caterpillar','毛虫','drak_caterpillar_pirate','Caterpillar Best In Show Edition']){
 assert.equal(spec.resolve(vehicle).id,'caterpillar')
}
for(const name of ['DRAK_Caterpillar','drak_caterpillar_pirate']){
 const p=profiles.shipProfile({className:name})
 assert.equal(p.lengthM,111.5);assert.equal(p.cargoScu,576)
}
for(const id of w.ships)for(const role of ['captain','pilot']){
 const key=id+'.'+role,sc=compile(id,null,role),h=sc.hull
 assert(sc&&h&&sc.cues.length===w.script(id,role).length)
 if(sc.recorded)voice++;else waiting.push(key)
 const all=sc.cues
 assert.equal(all[0].id,'welcome.'+role)
 assert(sc.durationMs-all.at(-1).endMs>=1000)
 for(const n of all){
  if(role==='pilot'){
   assert(!n.focus.some(p=>/capt|owner|船长|舰长/i.test(p.id+' '+p.zh)),key+' '+n.id)
   assert(!/your cabin|your suite|您的舱室|您的套房/i.test(n.en+n.zh),key+' '+n.id)
  }
  assert(n.endMs>n.startMs&&n.until>=n.endMs,key+' cue order')
 }
 if(id.includes('ironclad')){
  const t=all.find(q=>q.id==='ic.bays');assert(t)
  assert.equal(t.targets.length,2);assert(t.targets.every(p=>p.group==='sideBays'&&p.y>0&&p.l>p.w&&!spec.grids(p).length))
  assert.equal(t.targets[0].x,t.targets[1].x)
  assert(Math.abs(t.targets[0].y-t.targets[1].y)>t.targets[0].w)
  assert.match(t.en,/side by side to port/)
  const gun=all.find(q=>['ic.guns','ic.quad'].includes(q.id))
  assert.equal(gun.focus.find(p=>p.id==='lower').size,id==='ironclad'?'2 × S5':'4 × S5')
  assert.equal(all.find(q=>q.id==='ic.racks').targets.length,2)
  assert.equal(all.some(q=>q.id==='ic.driverLook'),role==='pilot')
  if(role==='pilot')assert(all.find(q=>q.id==='ic.driver').targets.some(q=>q.zh==='舰员宿舍'))
 }
 if(id==='starfarer'||id==='starfarergemini'){
  assert.equal(all.length,20)
  for(const [stop,sequence] of [['sfr.dim',['sfr.pods','sfr.size','sfr.total']],['sfr.hold',['sfr.nozzle','sfr.collar']],['sfr.bridge',['sfr.console','sfr.deploy']]]){
   const i=all.findIndex(q=>q.id===stop)
   assert(i>0)
   assert.deepEqual(Array.from(all.slice(i+1,i+1+sequence.length),q=>q.id),sequence)
  }
  for(const id of ['sfr.console','sfr.deploy'])assert(all.find(q=>q.id===id).targets.some(a=>a.id==='bridge'))
  for(const q of all.filter(q=>/^sfr\.(?:pods|size|total|nozzle|collar|console|deploy)$/.test(q.id)))assert(!/[，。！？：；]/.test(q.zh))
 }
 if(id==='a2hercules'){
  const release=all.find(q=>q.id==='a2.release'),load=all.find(q=>q.id==='a2.bombs')
  assert(release&&load&&all.length===15)
  assert.equal(all[release.i-1].id,'common.tour');assert.equal(all[release.i+1].id,'herc.fwd')
  assert.equal(all[load.i-1].id,'a2.rack');assert.equal(all[load.i+1].id,'herc.pilot')
  assert.deepEqual(Array.from(release.targets,p=>p.id),['bridge'])
  assert.equal(release.deck,'flight');assert.match(release.en,/pilot's seat.*cockpit/);assert.match(release.zh,/驾驶舱.*主驾驶席/)
  assert.equal(load.deck,'hold');assert.equal(load.targets.length,2)
  assert(load.targets.every(a=>a.group==='bombs'&&a.x>h.decks[0].rooms.find(r=>r.id==='hold').x))
  assert(load.targets[0].y>0&&load.targets[1].y===-load.targets[0].y)
  assert.match(load.en,/standard load is four size ten Colossus bombs, two in each bay/)
  assert.match(load.zh,/标配四枚 S10 巨像航弹.*各两枚/);assert.match(h.summary,/4 × S10$/)
  assert.equal(all.some(q=>/雷球|Thunderball|S3\b/i.test(q.zh+q.en)),false)
 }else if(id==='c2hercules'||id==='m2hercules'){
  assert(!all.some(q=>q.id.startsWith('a2.')||/bomb|弹舱|航弹|投弹/i.test(q.en+q.zh)))
  assert(!h.decks.some(d=>d.rooms.some(room=>room.group==='bombs')))
 }
 if(id==='caterpillar'){
  const cells=h.decks.flatMap(d=>d.rooms.flatMap(spec.grids))
  assert.equal(cells.length,14)
  assert.equal(cells.reduce((sum,[x,y,a,b,z])=>sum+a*b*z,0),576)
  assert.equal(all.find(q=>q.id==='cat.pods').targets.length,4)
 }
 cues+=all.length
 for(const [W,H] of [[1920,1080],[800,902],[2560,1080],[902,800]]){
  const stage=bounds(W,H)
  let max=0
  const checks=[[0,0,0],[h.length,0,0],[h.length*.5,h.minY,h.height*.5],[h.length*.5,h.minY+h.beam,h.height]]
  function projected(ms){
   const at=moment(sc,ms),C=camera(sc,stage,at,ms/1000)
   const pt=checks.flatMap(p=>Array.from(C.P(...p)))
   assert(pt.every(Number.isFinite),key+' '+ms+' non-finite')
   frames++;return pt
  }
  for(const [i,q] of all.entries()){
   if(!i)continue
   const prev=all[i-1],span=q.until-q.startMs
   const change=(q.layer>=0||prev.layer>=0||q.deck==='stack'||prev.deck==='stack')&&q.deck!==prev.deck&&!['890jump','galaxy'].includes(id)
   const ms=Math.min(change?1540:1150,span*(change?.61:.43))
   let blend=-1
   for(let j=0;j<=8;j++){
    const t=q.startMs+ms*j/8
    const val=moment(sc,t).blend
    assert(val>=blend-1e-7&&val>=0&&val<=1)
    blend=val
    if(j===0||j===8){
     const left=projected(t-.1),right=projected(t+.1)
     const diff=Math.max(...left.map((n,k)=>Math.abs(n-right[k])))*stage.scale
     if(diff>worst){worst=diff;at=[key,q.id,W,H,j]}
     max=Math.max(max,diff);edges++
    }else if(W===1920)projected(t)
   }
   if(q.layer>=0){
    const left=projected(q.startMs+ms+.01),right=projected(q.until-.001)
    touch=Math.max(touch,Math.max(...left.map((n,k)=>Math.abs(n-right[k])))*stage.scale)
   }
  }
  results.push({key,W,H,max})
 }
}
console.log(JSON.stringify({voice,cues,edges,frames,worst,at,touch,waiting}))
assert.equal(cues,1050);assert(worst<.3,'abrupt camera displacement');assert(touch<.001,'drift at rest')
if(process.argv.includes('--ready'))assert.equal(voice,68)
else if(voice!==68)assert.deepEqual(waiting.sort(),['a2hercules.captain','a2hercules.pilot','constellationmkivphoenix.captain','constellationmkivphoenix.pilot','constellationmkivphoenixemerald.captain','constellationmkivphoenixemerald.pilot','constellationmkivandromeda.captain','constellationmkivandromeda.pilot','constellationmkivaquila.captain','constellationmkivaquila.pilot','constellationmkivtaurus.captain','constellationmkivtaurus.pilot','constellationmkivtauruswikelowarspecial.captain','constellationmkivtauruswikelowarspecial.pilot','890jump.captain','890jump.pilot','ironclad.captain','ironclad.pilot','ironcladassault.captain','ironcladassault.pilot','caterpillar.captain','caterpillar.pilot','carrack.pilot','carrackexpedition.pilot','reclaimer.pilot'].sort())
