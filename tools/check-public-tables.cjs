'use strict'
// Read-only network diagnostics, fixed HTTPS sources. Only derived metadata is logged.
const a=require('../MERIDIAN-1.2/app/src/arms-sync.cjs')
const m=require('../MERIDIAN-1.2/app/src/mining-reference.cjs')
const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve('out/isolated-test/ref-html')
fs.mkdirSync(dir,{recursive:true})
const cached=process.argv.includes('--cached')
async function one(url,opts={}){
 const tag=url.endsWith('/')?'weapons':url.split('/').at(-1)
 const st=Date.now()
 try{
  const response=await fetch(url,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',headers:{'user-agent':'Star-Latitude (+https://github.com/Tom-2023/Star-Latitude)','accept':'text/html'},signal:AbortSignal.timeout(24000),...opts})
  if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw Error('Status '+response.status)
  const body=await response.text()
  console.log(tag,body.length,Date.now()-st,'ms',body.match(/<title>[^<>]{1,100}<\/title>/i)?.[0])
  if(body.length<(tag==='weapons'?8388608:1800000))fs.writeFileSync(path.join(dir,tag+'.txt'),body)
  return body
 }catch(e){console.log(tag,'failed after',Date.now()-st,'ms',e.name,e.message,e.cause?.code,e.cause?.message?.slice(0,100));process.exitCode=1}
}
async function go(){
 const pages=['mining-heads','gadgets','ore-by-location','mineral-directory']
 const get=key=>cached?fs.readFileSync(path.join(dir,key+'.txt'),'utf8'):one('https://scminer.rocks/data/'+key)
 const [h,g,o,signals,w]=await Promise.all([...pages.map(get),cached?get('weapons'):one('https://sc-loadout-builder.pages.dev/')])
 if(h&&g&&o)try{console.log('heads',m.parse(h,g,o).heads.length)}catch(e){console.log(e.stack.slice(0,300));process.exitCode=1}
 if(signals)try{console.log('ores',Object.keys(require('../MERIDIAN-1.2/app/src/ore-reference.cjs').parseSignals(signals)).length)}catch(e){console.log(e.message);process.exitCode=1}
 if(w)try{console.log('arms',a.extract(w).build)}catch(e){console.log(e.stack.slice(0,240));process.exitCode=1}
}
go().catch(e=>{console.error(e.message);process.exitCode=1})
