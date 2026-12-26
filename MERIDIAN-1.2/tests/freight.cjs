'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const F=require('../app/src/renderer/v5/freight-core.js')
const repo=require('../app/src/renderer/v5/freight-grids.js')
const atlas=require('../app/src/renderer/v5/ship-layouts.js')

function physical(result){
 let measured=0
 for(const {grid,boxes,used} of result.plans){
  const [,l,w,h,limit=32]=grid
  const occupied=new Uint8Array(l*w*h)
  const idx=(i,j,k)=>(k*w+j)*l+i
  let volume=0
  for(const {s,x,y,z,a,b,h:c} of boxes){
   assert.ok(s<=limit);assert.equal(s,a*b*c)
   assert.equal(c,F.dims[s][2])
   assert.ok(x>=0&&x+a<=l&&y>=0&&y+b<=w&&z>=0&&z+c<=h)
   for(let j=y;j<y+b;j++)for(let i=x;i<x+a;i++){
    assert.ok(z===0||occupied[idx(i,j,z-1)],'floating box in '+grid[0])
    for(let k=z;k<z+c;k++){
     const p=idx(i,j,k);assert.equal(occupied[p],0,'intersection');occupied[p]=1
    }
   }
   volume+=s
  }
  assert.equal(volume,F.total(used))
  measured+=volume
 }
 assert.equal(measured,result.loaded)
 assert.ok(result.loaded<=result.capacity)
 assert.equal(result.pending+result.loaded,result.requested)
 for(const k of F.sizes)assert.equal(result.left[k]+result.placed[k],result.want[k])
}
test('every independent bay supports all reported single-size and mixed layouts without overlaps',()=>{
 for(const id in repo){
  assert.ok(atlas.profile(id),id)
  const {rows,capacity}=F.profile(id)
  assert.ok(rows.length)
  assert.equal(new Set(rows.map(r=>r[0])).size,rows.length)
  for(const size of F.sizes){
   const n=F.limits(rows,size)
   const result=F.pack(rows,{[size]:n+1})
   physical(result);assert.equal(result.left[size],1)
   for(const grid of rows){
    const plan=F.uniform(grid,size)
    assert.equal(plan.rows.reduce((v,r)=>v+r.n,0)*plan.stacks,plan.n)
   }
  }
  const mixed=F.pack(rows,F.fill(rows))
  physical(mixed);assert.equal(mixed.loaded,capacity,id)
  for(let j=0;j<8;j++){
   const want=Object.fromEntries(F.sizes.map((s,i)=>[s,Math.floor((s+j+i*i)%7*capacity/s/10)]))
   physical(F.pack(rows,want))
  }
 }
})
test('Ironclad and Assault never share a rear parking grid or assume a passage between bays',()=>{
 const standard=F.profile('ironclad'),assault=F.profile('ironcladassault')
 assert.deepEqual(standard.rows.map(F.cap),[720,720,360,360,8,8,8,8,8])
 assert.equal(standard.capacity,2200)
 assert.deepEqual(assault.rows.map(F.cap),[720,720]);assert.equal(assault.capacity,1440)
 const g=assault.rows[0]
 assert.equal(F.uniform(g,2).n,360);assert.equal(F.uniform(g,8).n,90)
 assert.equal(F.uniform(g,32).n,18)
 assert.equal(F.uniform(g,32).stacks,3)
 assert.equal(F.uniform(standard.rows[2],32).n,9)
 assert.equal(F.uniform(standard.rows[4],8).n,0)
 assert.deepEqual(F.fill(standard.rows),{...F.counts(),32:54,24:18,2:20})
 assert.deepEqual(F.fill(assault.rows),{...F.counts(),32:36,24:12})
 const leftover=F.pack(assault.rows,{32:37})
 assert.equal(leftover.pending,32);assert.ok(leftover.requested<leftover.capacity)
 assert.equal(F.limits([['a',1,1,1],['b',1,1,1]],2),0)
})
test('Galaxy does not double count the lift, module choice and tier count are isolated',()=>{
 for(const [kit,legacy,total]of [['medical',false,68],['cargo',false,720],['cargo',true,720],['cargo',{manualThree:true},792],['empty',false,64],['refinery',false,64],['unknown',false,64]]){
  const p=F.profile('galaxy',kit,legacy);assert.equal(p.capacity,total)
  physical(F.pack(p.rows,F.fill(p.rows)))
 }
})
test('mining bags and unsecured salvage output are excluded',()=>{
 assert.equal(F.profile('mole').capacity,32);assert.equal(F.profile('vulture').capacity,12)
 for(const id of ['golem','roc','rocds','mtc','toString','unknown'])assert.equal(F.profile(id),null)
 assert.equal(F.profile('hullc').capacity,4608)
})
test('reported cargo frames are finite rigid placements in ship coordinates',()=>{
 let profiles=0,bays=0
 for(const [id,entry]of Object.entries(repo)){
  if(!entry.placement)continue
  const data=F.profile(id)
  profiles++
  assert.equal(data.placement.length,entry.rows.length,id)
  assert.ok(data.placement.length>=2)
  for(const p of data.placement){
   bays++
   assert.ok(p.length===3||p.length===12,id)
   assert.ok(p.every(Number.isInteger))
   if(p.length!==12)continue
   const axes=[p.slice(3,6),p.slice(6,9),p.slice(9,12)]
   for(const [i,a]of axes.entries()){
    assert.ok(Math.abs(Math.hypot(...a)-1000)<1.5,id)
    for(const b of axes.slice(0,i))assert.ok(Math.abs(a.reduce((s,x,j)=>s+x*b[j],0))<2100,id)
   }
  }
 }
 assert.ok(profiles>=42&&bays>=219)
 for(const id of ['hullb','hullc']){
  const data=F.profile(id),ys=data.placement.map(p=>p[1])
  const fwd=ys.filter(y=>y>(Math.min(...ys)+Math.max(...ys))/2)
  assert.equal(fwd.length,8);assert.equal(ys.length,16)
 }
})
