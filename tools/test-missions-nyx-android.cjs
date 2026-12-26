'use strict'
// Read only numeric telemetry from previous isolated display QA,
// never call a live device. Segment times are measured from the 'nyx'
// page switch, including the UI's opening transition and settling time.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../out/qa1226/nyx-perf')
const root=path.dirname(dir)
const windows=[[12,16],[20,24],[28,32],[34,39]]
const min=(a,key)=>Math.min(...a.map(x=>x[key]))
const max=(a,key)=>Math.max(...a.map(x=>x[key]))
function read(file){
 const entries=fs.readFileSync(file,'utf8').trim().split(/\r?\n/).filter(s=>s.endsWith('}')).map(s=>JSON.parse(s))
 const segments=[]
 let active
 for(const item of entries){
   if(item.event==='segment'){
     active=item.page==='nyx'?{at:item.sec,frames:[]}:null
     if(active)segments.push(active)
   }
   if(active&&item.event==='frame'&&item.page==='nyx'&&item.film)active.frames.push(item)
 }
 return segments.filter(v=>v.frames.length).map(({at,frames})=>{
  const f=frames[0]
  const summary={log:path.basename(file),at,width:f.w,height:f.h,dpr:f.dpr/100,windows,first:f.peak,frames:frames.length,renderer:[...new Set(frames.map(a=>a.renderer??0))],errors:max(frames,'errors'),slowSamples:frames.filter(k=>k.peak>=50).map(r=>[+(r.sec-at).toFixed(1),r.peak])}
  summary.fps=windows.map(([a,b])=>frames.filter(k=>k.sec-at>=a&&k.sec-at<=b))
  summary.worst=summary.fps.map(sample=>sample.length?min(sample,'fps'):null)
  summary.peak=summary.fps.map(sample=>sample.length?max(sample,'peak'):null)
  delete summary.fps
  return summary
 })
}
const logs=process.argv.slice(2)
assert.ok(logs.length>0,'Supply Android session log file names from out/qa1226/android-session')
const runs=logs.flatMap(n=>{assert.match(n,/^android-\d+\.jsonl$/);return read(path.join(root,'android-session',n))})
const report={meaning:'1 s page rAF count, not the film renderer refresh rate',runs}
console.table(runs.map(r=>({log:r.log,at:r.at,first:r.first,windows:r.worst.join('/'),maxMs:r.peak.join('/'),errors:r.errors,backend:r.renderer.join('/')})))
fs.writeFileSync(path.join(dir,'android-summary.json'),JSON.stringify(report,null,2)+'\n')
