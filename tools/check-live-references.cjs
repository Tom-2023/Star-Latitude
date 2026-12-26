'use strict'
// Manual integration probe. Only fixed public endpoints. Never updates the user's profile.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const main=name=>require('../star-big-title-0.3.0/src/'+name+'.cjs')
const ui=name=>require('../MERIDIAN-1.2/app/src/'+name+'.cjs')
async function check(){
 const tmp=path.resolve('out/isolated-test')
 fs.mkdirSync(tmp,{recursive:true})
 const dir=fs.mkdtempSync(path.join(tmp,'online-'))
 const appData=process.env.APPDATA,clocks=main('clock-library').create({dir})
 const sites=main('site-library').create({dir,fetcher:global.fetch,apply:()=>{}})
 const contracts=main('contract-reference').create({appData})
  const source=global.fetch
 global.fetch=async (url,options)=>{
  const st=Date.now(),host=new URL(url).hostname
  try{const response=await source(url,options)
   console.log(host,response.status,Date.now()-st,'ms')
   return response
  }catch(e){console.log(host,e.name,e.cause?.code||e.message,Date.now()-st,'ms');throw e}
 }
 const panel={arms:ui('arms-sync').create(),prices:ui('station-quotes').create({file:path.join(dir,'quotes.json')}),mining:ui('mining-reference')}
 panel.arms.init(dir);panel.mining.init(dir)
 const flags=main('reference-sync').create({dir,clocks,sites,contracts,appData,panel:()=>panel})
 const kept=setInterval(()=>{},1000)
 try{
  flags.start()
  flags.change({minutes:0,sites:true})
  const state=await flags.handle('now','all')
  const r={}
  for(const [key,s] of Object.entries(state.source)){
   r[key]={error:key==="arms"?panel.arms.status().error:undefined,valid:!s.unavailable&&!s.failed&&!!s.at,items:s.count,build:s.build,comparison:s.comparison}
   console.log(key,JSON.stringify(r[key]))
  }
  const loaded=ui('arms-sync').create()
  loaded.init(dir)
  assert.equal(loaded.status().gunCount,panel.arms.status().gunCount)
  const rebuilt=ui('station-quotes').create({file:path.join(dir,'quotes.json')})
  await rebuilt.ready()
  assert.equal(rebuilt.status().updated,panel.prices.status().updated)
  fs.writeFileSync(path.resolve('out/qa1226/reference-data-evidence.json'),JSON.stringify({stamp:new Date().toISOString(),r},null,2))
  if(Object.values(r).some(v=>!v.valid))process.exitCode=2
 }finally{flags.close();clocks.close();clearInterval(kept)}
}
check().catch(e=>{console.error(e);process.exitCode=1})
