'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const V=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5'), root=path.resolve(__dirname,'../out/qa1226/galaxy-review/after')
function inspect(wd=1280,ht=720,role='captain'){
 const src=fs.readFileSync(path.join(V,'command-tour.js'),'utf8')
 const mock={module:{exports:{}},require(id){return require(path.join(V,id))}}
 vm.runInNewContext(src.replace('const api=Object.freeze({available','const api=Object.freeze({camera,bounds,moment,available'),mock)
 const {compile,bounds,moment,camera}=mock.module.exports
 const sc=compile('galaxy',undefined,role)
 const stage=bounds(wd,ht)
 function project(ms){
  const at=moment(sc,ms),C=camera(sc,stage,at,ms/1000)
  const h=sc.hull,layer=Math.max(0,at.q.layer)
  const pts=[[0,0,0],[h.length,0,0],[h.length*.5,0,0],[h.length*.5,-h.beam*.5,0],[h.length*.5,h.beam*.5,0]]
  const projected=pts.flatMap(v=>C.P(v[0],v[1],C.zstep(layer))).map(x=>x*stage.scale)
  return {cam:C,stage,at,ms,id:at.q.id,zoom:C.s,az:C.yaw,el:C.pitch,projected}
 }
 return {sc,project}
}

function stats(W,H,role){
 const {sc,project}=inspect(W,H,role),results=[], clips=[]
 for(const cue of sc.cues){
  if(cue.layer<0&&cue.deck!=='stack')continue
  const samples=[]
  for(let i=0;i<=120;i++){
   const s=project(cue.startMs+1000*i/60)
   samples.push(s)
   const {cam,stage}=s,{left,top,width,height}=stage
   for(let j=0;j<sc.hull.decks.length;j++){
    const alpha=(s.at.prev.layer===j?1-s.at.blend:0)+(s.at.q.layer===j?s.at.blend:0)+.78*cam.stack
    if(alpha<.05)continue
    let min=999
    for(let part of sc.hull.parts)for(let [x,y] of part){
     const [u,v]=cam.P(x,y,cam.zstep(j))
     min=Math.min(min,u-left,v-top,left+width-u,top+height-v)
    }
    if(min<-1)clips.push({cue:cue.id,i,j,min:+min.toFixed(1),alpha:+alpha.toFixed(2)})
   }
  }
  const osc=(k)=>{const seq=samples.map(q=>q.projected[k]);return seq.slice(1).reduce((n,v,i)=>n+Math.abs(v-seq[i]),0)-Math.abs(seq.at(-1)-seq[0])}
  const shift=(k)=>{const seq=samples.slice(-45).map(q=>q.projected[k]);return Math.max(...seq)-Math.min(...seq)}
  const xs=samples.map(q=>q.projected[4]), peak=(q)=>Math.max(...q.map(Math.abs))
  const accel=peak(samples.slice(2).map((s,i)=>s.projected[0]+samples[i].projected[0]-2*samples[i+1].projected[0]))
  const r=x=>Number(x.toFixed(5))
  const sq={cue:cue.id,reverseX:r(osc(4)),reverseY:r(osc(5)),restDrift:r(Math.max(...samples[0].projected.map((_,k)=>shift(k)))),accel:r(accel),track:xs.filter((_,i)=>i%6===0&&i<=72).map(r)}
  results.push(sq)
 }
 return {role,W,H,results,clips:clips.sort((a,b)=>a.min-b.min).slice(0,3)}
}
const report=[]
const screens=[[1280,720],[1920,1080],[1920,1200],[720,1280],[1080,1080],[2560,1080],[3840,1080],[1950,930],[800,365],[365,800],[800,902],[902,800]]
const expected=['common.tour','gal.dock','gal.hab','gal.capt','gal.eng','gal.module','gal.hangar']
for(const [w,h] of screens)for(const role of ['captain','pilot']){
 const s=stats(w,h,role)
 report.push(s)
 assert.deepEqual(s.clips,[],role+' '+w+'×'+h+' clipped hull')
 assert.deepEqual(s.results.map(c=>c.cue),expected)
 for(const q of s.results){
  assert.ok(Math.max(q.reverseX,q.reverseY)<.01,q.cue+' reverses position at '+w+'×'+h)
  assert.ok(q.restDrift<.01,q.cue+' continues moving at rest')
 }
}
fs.mkdirSync(root,{recursive:true})
fs.writeFileSync(path.join(root,'projection-qa.json'),JSON.stringify(report,null,1))
console.log('PASS Galaxy',report.length,'role and viewport pairs ×',expected.length,'cues × 121 samples. No clipping, reversal or drift at rest.')
// Optional source audit requires a checkout with the original 0.4.11 tag.
if(process.argv.includes('--audit')){
 const old='v0.4.11',file='MERIDIAN-1.2/app/src/renderer/v5/deck-surface.js',repo=path.resolve(__dirname,'..')
 const source=require('node:child_process').execFileSync('git',['-c','safe.directory='+repo.replaceAll('\\','/'),'show',old+':'+file],{cwd:repo,encoding:'utf8'})
 const mock={module:{exports:{}},DeckIndex:require(path.join(V,'ship-layouts.js'))}
 vm.runInNewContext(source,mock)
 const now={module:{exports:{}},DeckIndex:mock.DeckIndex}
 vm.runInNewContext(fs.readFileSync(path.join(V,'deck-surface.js'),'utf8'),now)
 const previous=mock.module.exports,live=now.module.exports
 const geometry=sheet=>[sheet.outline,sheet.geometry,sheet.surface,sheet.rooms.map(r=>[r.k,r.d,r.x,r.y]),sheet.doors,sheet.furniture]
 const audit=[]
 for(const kit of ['','cargo','medical'])for(const i of [0,1]){
  const args=[{kit,portTier:0},i]
  const original=previous.matrices.galaxy(...args),current=live.matrices.galaxy(...args)
  const a=geometry(original),b=geometry(current)
  const keys=['outline','geometry','surface','rooms','doors','furniture']
  for(const key in a)assert.equal(JSON.stringify(a[key]),JSON.stringify(b[key]),kit+' level '+i+' '+keys[key])
  audit.push({baseline:old,kit:kit||'base',level:i?'D1':'D2',roomCount:current.rooms.length,identical:keys,
   sha256:require('node:crypto').createHash('sha256').update(JSON.stringify(a)).digest('hex')})
 }
 fs.writeFileSync(path.join(root,'audit.json'),JSON.stringify(audit,null,1))
 console.log('PASS Galaxy 0.4.11 deck geometry',audit.length,'sheets')
}
