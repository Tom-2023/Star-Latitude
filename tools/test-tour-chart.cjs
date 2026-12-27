'use strict'
// Local data validation. No game, pairing or external HTTP requests.
const assert=require('node:assert/strict')
const fs=require('fs'),path=require('path'),src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src'),v=path.join(src,'renderer/v5'),get=k=>require(path.join(v,k))
global.DeckIndex=get('ship-layouts')
global.DeckSurface=get('deck-surface')
global.SLDeckPoints=get('deck-points')
global.SLDeckPlans=get('deck-reference')
global.SLArms=get('arms-core')
const fr=get('freight-grids'),spec=get('command-tour-spec'),out=path.resolve(__dirname,'../out/qa1226')
const vm=require('vm')
global.CommandTourSpec=spec
const arm=vm.runInThisContext(fs.readFileSync(path.join(v,'arm-plot.js'),'utf8')+'\nSLArmPlot')
const inside=([x,y],pts)=>{
 let fill=false
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [a,b]=pts[i],[u,v]=pts[j]
  if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)fill=!fill
 }
 return fill
}
function report(id){
 const m=DeckIndex.profile(DeckIndex.byId.get(id)),c=SLDeckPlans.chartFor(m),b=c.beam/c.length
 const points=[],bounds=[],cross=[],hubs=[],stats=[]
 for(let i=0;i<m.decks.length;i++){
  const d=DeckSurface.sheetFor(m,i),polys=d.outline.split('M').slice(1).map(s=>s.slice(0,-1).split('L').map(pt=>pt.split(' ').map(Number)))
  for(const q of d.rooms){
   const label=i+'-'+q.k+'@'+q.x+','+q.y
   if(q.arm)hubs.push([q.k,q.arm])
   if(!polys.some(p=>inside([q.x,q.y],p)))points.push(label)
   const [w,h]=q.size
   if(q.x-w/2<0||q.y-h/2<0||q.x+w/2>d.bw||q.y+h/2>d.bh)bounds.push(label)
   else if(q.isZone&&[1,-1].some(s=>[1,-1].some(t=>!polys.some(p=>inside([q.x+s*w*.43,q.y+t*h*.43],p)))))cross.push(label)
  }
  stats.push([d.rooms.length,d.bh])
 }
 const guns=[]
 for(const p of SLArms.resolve(m)?.places||[]){
  const [x,y]=arm.project(m,p,false)
  const sc=Math.min(1000/c.length,480/c.beam)
  const inPt=[(x-500)/sc+c.length*.5,(y-240)/sc+c.beam*.5+c.minY]
  if(!c.parts.some(poly=>inside(inPt,poly)))guns.push(p.code)
 }
 return {id,points,bounds,cross,guns,hubs,stats}
}

const ids='caterpillar,hullb,retaliator,apollotriage,apollomedivac,constellationmkivandromeda,constellationmkivaquila,constellationmkivtaurus,constellationmkivphoenix,redeemer,valkyrie,valkyrieliberatoredition,mercury,corsair,railen,hermes'.split(',')
const rows=[]
for(const id of ids){
 const rec=report(id),model=DeckIndex.profile(DeckIndex.byId.get(id))
 for(const k of ['points','bounds','cross','guns'])assert.deepEqual(rec[k],[],id+' '+k)
 for(const p of SLArms.resolve(model)?.places||[])if(p.code[0]==='M'){
  assert(rec.hubs.some(r=>r[1]===p.code),id+' unlinked '+p.code)
 }
 for(const side of [false,true]){
  const stroke=arm.shape(model,side,'test'+id)
  assert(stroke.includes('<clipPath')&&!/(NaN|undefined|Infinity)/.test(stroke),id+' shape')
 }
 assert.equal(!!spec.resolve(id),id==='caterpillar'||id.startsWith('constellationmkiv'),id+' standalone tour presence')
 rows.push(rec)
}
const ship=DeckIndex.profile(DeckIndex.byId.get('mercury'))
const preset={schema:1,book:[{id:1,name:'MSR 旧预设',fits:{'P1|front|8,50,73|0|klwelaserrepeaters3|3':'klwelaserrepeaters3'}}],active:1}
let old=JSON.stringify(preset),writes=0
const storage={getItem:()=>old,setItem:(_,s)=>{writes++;old=s}}
const db=SLArms.open(ship,storage)
assert.equal(db.skipped,0)
assert.equal(db.current().name,preset.book[0].name)
assert.equal(writes,0)
assert.deepEqual(db.ref.places.map(q=>q.code),['P1','M1','M2'])
for(const p of db.ref.places)assert.deepEqual(p.guns.map((s,i)=>db.read(p,i)),['klwelaserrepeaters3','klwelaserrepeaters3'])
const candidate=Object.keys(SLArms.guns).find(k=>k!=='klwelaserrepeaters3'&&SLArms.compatible(db.ref.places[1].guns[0],k))
assert(candidate)
assert(db.update(db.ref.places[1],0,candidate,true))
const copy=SLArms.open(ship,storage)
assert.equal(copy.read(copy.ref.places[1],1),candidate)
assert.equal(copy.read(copy.ref.places[2],1),'klwelaserrepeaters3')
assert.equal(copy.read(copy.ref.places[0],0),'klwelaserrepeaters3')
assert.equal(writes,1)
const floors=rows.flatMap(r=>r.stats)
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,'tour-chart-test.json'),JSON.stringify(rows,null,2)+'\n')
console.log(ids.length,'plans,',floors.length,'layers,',floors.reduce((n,q)=>n+q[0],0),'locations,',rows.reduce((n,q)=>n+q.hubs.length,0),'linked weapon controls and 1 existing preset OK')
