'use strict'
// Piggy-back on the existing real mobile server test. This wrapper only
// observes the browser fixture. It changes no app or shared test source.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=process.env.SL_QA_PORT_OUT||path.resolve(__dirname,'../out/qa1226/mission-port-live')
fs.mkdirSync(dir,{recursive:true})
process.env.SL_LOCAL_SUITE='map'
process.env.SL_QA_CAPTURE=dir
process.argv[2]='phone'
const check=require('./check-map.cjs')
require.cache[require.resolve('./check-map.cjs')].exports=async args=>{
 const sample=[]
 const snap=async name=>{
  const row=await args.page.locator('#phone-orbits .sl-port-scene[data-mini]').evaluate(node=>({port:node.dataset.port,mode:node.dataset.layers||'none',width:node.clientWidth,height:node.clientHeight,scale:node.querySelector('canvas').width/node.clientWidth}))
  sample.push({name,...row})
  console.log(row.port,row.mode,row.width,row.height)
  return args.snap(name)
 }
 await check({...args,snap})
 fs.writeFileSync(path.join(dir,'mobile.json'),JSON.stringify(sample,null,2))
 assert.equal(sample.length,9)
 assert.ok(sample.every(r=>r.mode==='worker'||r.mode==='cached'))
}
require('./test-live-display.cjs')
