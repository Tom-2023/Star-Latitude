'use strict'
// Ad hoc live verification. Fetches only the public CSG homepage. Writes in
// out/qa1226 and never reads or changes a user's installed profile.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {create}=require('../MERIDIAN-1.2/app/src/arms-sync.cjs')
const out=path.resolve(__dirname,'../out/qa1226/tour-arms-live')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
if(process.argv.includes('--compare')){
 const {download,normalize,tables}=require('../MERIDIAN-1.2/app/src/arms-sync.cjs')
 const local=require('../MERIDIAN-1.2/app/src/renderer/v5/arms-data.js')
 const web=normalize(tables(await download(fetch)))
 const diff=[]
 for(const k of Object.keys(local.guns)){
  const q=local.guns[k],base=[q.dps,q.rpm,q.speed,...local.ballistics[k]],live=web.guns[k]
  if(!live||live.some((n,i)=>n!==base[i]))diff.push([k,base,live])
 }
 for(const [k,a] of Object.entries(local.armor)){
  const live=web.armor[k]
  if(!live||live.some((n,i)=>n!==a[i]))diff.push([k,a,live])
 }
 console.log('Build',web.build,'diff',diff.length,'of',Object.keys(web.guns).length,Object.keys(web.armor).length,'examples',JSON.stringify(diff.slice(0,4)))
 fs.writeFileSync(path.join(out,'differences.json'),JSON.stringify({build:web.build,diff},null,2)+'\n')
 return
}
 const sync=create();sync.init(out);
 sync.setGameBuild(process.argv[2]||'')
 const state=await sync.refresh()
 console.log(JSON.stringify(state))
 assert(!state.error,state.error)
 const response=sync.read()
 console.log('numeric bytes',Buffer.byteLength(JSON.stringify(response)))
 const samples={}
 for(const k of ['mercury','polaris','idrisp','idrism','ironclad','ironcladassault','890jump','reclaimer','tiburon','constellationmkivphoenix','galaxy','hullc','mole'])samples[k]=response.armor[k]||null
 fs.writeFileSync(path.join(out,'check.json'),JSON.stringify({state,samples},null,2)+'\n')
})().catch(e=>{console.error(e.message);process.exitCode=1})
