'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {create,table,PERIOD,parseBase,validateNyx,compactNyx}=require('../src/clock-library.cjs')
const {locationContext}=require('../src/location-context.cjs')
const {solarReading}=require('../src/solar-time.cjs')
const {starMap}=require('../../MERIDIAN-1.2/app/src/telemetry/star-map.cjs')
const panel=require('../../MERIDIAN-1.2/app/src/telemetry/solar-time.cjs')
const bundled=require('../src/data/nyx-time.json')
// The public build adds surface coordinates on first sync. Feed it known
// synthetic sites so the coordinate checks also run without a network.
const nyx=bundled.sites.length?bundled:{...bundled,sites:Array.from({length:1024},(_,i)=>{
 const a=i*Math.PI/512
 return ['Test Surface '+i,[bundled.radius*Math.cos(a),bundled.radius*Math.sin(a),0]]
})}
const base=require('../src/data/verse-time-data.json')
const now=Date.UTC(2026,11,23)
const place=(name)=>[{id:'Nyx'},{id:'Nyx1'},{id:'specific',displayName:name}]
test('Nyx I aliases and unknown surface stops get reference time, no invented time for unmeasured bodies',()=>{
 for(const label of ['Nyx1','NYX-1','nyx I','尼克斯一','尼克斯 Ⅰ','尼克斯1号星']){
  assert.equal(solarReading(table,label,'',now).timeBasis,'reference')
 }
 const h=place('Generic unnamed building'),r=locationContext(h[2],{hierarchy:h},now)
 assert.equal(r.timeBasis,'reference');assert.equal(r.phase,undefined)
 assert.equal(r.time,solarReading(table,'Nyx I','',now).time)
 for(const label of ['Nyx II','Nyx III','Delamar','Levski','Nyx'])
  assert.deepEqual(solarReading(table,label,'',now),{timeBasis:'unknown'})
})
test('All Nyx I site clocks agree between arrival, map and independent planar dot/cross solar angle',async t=>{
 const source=fixture(t).new()
 t.after(()=>source.close())
 const sync=await source.check()
 assert.equal(sync.nyx.state,'synced')
 assert.equal(sync.nyx.count,nyx.sites.length)
 const elapsed=(now-Date.UTC(2020,0,1))/3600000
 for(const [label,[x,y]] of nyx.sites){
  const h=place(label),r=locationContext(h[2],{hierarchy:h},now),map=starMap(h)
  const m=panel.solarReading(table,map.place,map.region||map.body,now)
  assert.equal(r.timeBasis,'local',label);assert.equal(r.seconds,m.seconds,label)
  const a=(nyx.angle+elapsed/nyx.period*360)*Math.PI/180
  const u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a)
  const [sx,sy]=nyx.center.map(t=>-t)
  const phi=Math.atan2(sx*v-sy*u,sx*u+sy*v)
  const value=((12+phi*12/Math.PI)*3600+86400)%86400
  assert.ok(Math.abs(r.seconds-value)<1.00001,label)
  assert.ok(m.phase,label)
  assert.equal(r.time,solarReading(table,label,'Nyx I',now+nyx.period*3600000).time,label)
 }
})
function fixture(t){
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'sl-sky-'))
 t.after(()=>{for(const f of fs.readdirSync(d))fs.unlinkSync(path.join(d,f));fs.rmdirSync(d)})
 const b=['name,type,parentStar,coordinateX,coordinateY,coordinateZ,quaternionW,quaternionX,quaternionY,quaternionZ,bodyRadius,rotationRate,rotationCorrection']
 const bodyName=k=>base.bodies[k]?.name||k
 for(const o of Object.values(base.bodies))b.push([o.name,o.star?'Planet':'Star',bodyName(o.star),...o.coordinates,...o.quaternion,o.radius,o.rate,o.correction].join(','))
 const p=['name,type,parentBody,parentStar,coordinateX,coordinateY,coordinateZ']
 for(const r of Object.values(base.places).flat())p.push([r.name,r.type,r.body,bodyName(base.bodies[r.body]?.star||'stanton'),...r.coordinates].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(','))
 const doc={channel:'LIVE',builds:{'Nyx I':{channel:'LIVE',Version:nyx.build}},bodies:{'Nyx I':{system:'Nyx',kind:'planet',internal:'nyx1',
  center:nyx.center,rotation_period_h:nyx.period,rotation_offset_deg:nyx.angle,radius_m:nyx.radius}},places:nyx.sites.map(([name,local])=>({body:'Nyx I',name,local}))}
 const cfg={dir:d,calls:[],fail:false,at:now,doc,body:b.join('\r\n'),locations:p.join('\n')}
 cfg.new=()=>create({dir:d,now:()=>cfg.at,fetcher:async(url,o)=>{
  assert.equal(o.credentials,'omit');assert.equal(o.redirect,'manual');assert.ok(!new URL(url).search)
  cfg.calls.push(url)
  if(url.endsWith('.json'))return Response.json(cfg.doc)
  if(cfg.fail)return new Response('temporarily unavailable',{status:503})
  return new Response(url.endsWith('bodies.csv')?cfg.body:cfg.locations)
 }})
 return cfg
}
test('Three-day policy, catch-up after restart, manual refresh, single-flight and independent last good cache',async t=>{
 const f=fixture(t),s=f.new()
 assert.equal(PERIOD,259200000)
 const tasks=[s.check(),s.sync(),s.sync()]
 assert.equal(tasks[0],tasks[2])
 let r=await tasks[0];assert.equal(r.verse.state,'synced');assert.equal(r.nyx.state,'synced');assert.equal(f.calls.length,3)
 f.at+=PERIOD-1;await s.check();assert.equal(f.calls.length,3)
 await s.sync();assert.equal(f.calls.length,6)
 s.close()
 const s2=f.new()
 assert.equal(s2.describe().verse.state,'cached');await s2.check();assert.equal(f.calls.length,6)
 const old=f.at
 f.at+=PERIOD;f.fail=true
 r=await s2.check();assert.equal(f.calls.length,9)
 assert.equal(r.verse.state,'failed');assert.equal(r.verse.at,old);assert.equal(r.nyx.at,f.at)
 f.at+=500;await s2.check();assert.equal(f.calls.length,9)
 f.fail=false;f.doc.bodies['Nyx I'].rotation_period_h=0
 r=await s2.sync();assert.equal(r.nyx.state,'failed');assert.equal(r.nyx.hours,nyx.period)
 assert.equal(r.nyx.at,old+PERIOD);assert.equal(r.verse.state,'synced')
 s2.close()
 fs.writeFileSync(path.join(f.dir,'sky-nyx-v1.json'),'{}')
 const again=f.new();assert.equal(again.describe().nyx.state,'invalid');assert.equal(again.describe().verse.state,'cached')
 assert.equal(table.bodies.nyxi.rate,nyx.period);again.close()
})
test('Reject a partial data feed, invalid coordinates, unknown builds and HTML',t=>{
 const f=fixture(t)
 assert.throws(()=>parseBase(f.body,f.locations.substring(0,160)))
 assert.throws(()=>parseBase('<html>oops</html>',f.locations))
 assert.throws(()=>validateNyx({...nyx,center:[0,NaN,1]}))
 assert.throws(()=>validateNyx({...nyx,sites:nyx.sites.slice(0,19)}))
 assert.throws(()=>validateNyx({...nyx,sites:[...nyx.sites,['Sun',[1,1,1]]]}))
 assert.throws(()=>compactNyx({...f.doc,channel:'PTU'}))
})
