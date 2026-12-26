'use strict'
// This worker loads only bundled, version-locked resources. No network or remote
// HTML. One batch of public headlines per lifetime; dispose on flight/idle exit.
const {parentPort,workerData}=require('node:worker_threads')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.join(__dirname,'../assets/news-engine')
const pin=require('./news-translation.json').files
function read(name){
 const file=path.join(root,name),lock=pin[name]
 if(!lock||fs.statSync(file).size!==lock.size)throw new Error('Language data unavailable')
 const bytes=fs.readFileSync(file)
 if(crypto.createHash('sha256').update(bytes).digest('hex')!==lock.sha256)throw new Error('Unexpected language data')
 return bytes
}
async function run(){
 const {jobs}=workerData
 const Service=require(path.join(root,'translator-worker.js'))
 const engine=new Service()
 await engine.initialize({cacheSize:0,useNativeIntGemm:false})
 const route={from:'en',to:'zh'}
 const get=prefix=>{
  const key=Object.keys(pin).find(label=>label.startsWith(prefix+'.'))
  const bytes=read(key)
  return !bytes.byteOffset&&bytes.byteLength===bytes.buffer.byteLength?bytes.buffer:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
 }
 engine.loadTranslationModel(route,{model:get('model'),shortlist:get('lex'),vocabs:[get('srcvocab'),get('trgvocab')],qualityModel:null,config:{}})
 const line=raw=>{
  if(!raw||!/[a-z]/i.test(raw))return raw||''
  const [{target}]=engine.translate({models:[route],texts:[{text:raw,html:false,qualityScores:false}]})
  return target.text.trim()
 }
 for(const {id,title,summary} of jobs.slice(0,12)){
  // Translate complete sentences. The public description may end in a
  // truncated fragment and release numbers such as 5.0 contain dots.
  const parts=(summary.match(/.*?(?:[.!?]+(?=\s|$)|$)/gu)||[]).map(s=>s.trim()).filter(Boolean)
  if(summary.length>=318&&parts.length>1&&!/[.!?]$/.test(parts.at(-1)))parts.pop()
  const syn=parts.map(s=>line(s)).join(' ')
  parentPort.postMessage({id,title:line(title),summary:syn})
  await new Promise(done=>setTimeout(done,23))
 }
 engine.freeTranslationModel(route)
}
run().catch(()=>{process.exitCode=1;parentPort.postMessage({failed:true})})