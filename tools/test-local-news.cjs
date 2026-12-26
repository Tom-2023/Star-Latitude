'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const root=path.join(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-news-'))
const serve=require('../MERIDIAN-1.2/app/src/official-news.cjs')
const tr=require('../MERIDIAN-1.2/app/src/news-translator.cjs')
const dict=require('../MERIDIAN-1.2/app/src/news-local.cjs')
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const generated=['New missions are now available','Ship weapons and shields'].map((title,i)=>({title,summary:i?'Star Citizen Alpha 5.0 includes new cargo missions.':'You can now buy and sell cargo at the space station.',url:'https://robertsspaceindustries.com/comm-link/engineering/192'+i,kind:'news',author:'',date:'2026-12-26'}))
const d=path.join(root,'out/sources')
const real=process.argv.includes('--real')
if(real)for(const section of ['comm','dev'])generated.push(...serve.parse(fs.readFileSync(path.join(d,section+'-26.html'),'utf8'),section).filter(i=>!dict.translated(i).translatedBy))
const now=Date.now()
const start=process.memoryUsage().rss
let high=start
const sample=setInterval(()=>{high=Math.max(high,process.memoryUsage().rss)},15)
async function run(){
 const packet={items:generated.slice(0,12)}
 let done=0
 const translator=tr.create({dir,delay:10,onDone:()=>done++})
 translator.sync(packet)
 for(let i=0;!done&&i<300;i++)await wait(100)
 assert.equal(done,1)
 const cooked=dict.bilingual(packet,translator.bank)
 const out=cooked.items
 assert.equal(out[0].translatedBy,'local')
 assert.match(out[0].titleZh,/任务/)
 assert.match(out[1].titleZh,/护盾/)
 assert.match(out[1].summaryZh,/星际公民/)
 assert.ok(!out.some(i=>/动画风扇短裤|尼克斯一世|星际迷航|纽约的未来/.test(i.titleZh+i.summaryZh)))
 assert.equal(out.every(i=>i.titleZh&&i.translatedBy==='local'),true)
 assert.ok(dict.digest({...out[0],summary:'a'})!==dict.digest(out[0]))
 assert.equal(dict.translated({...out[0],title:'new',titleZh:null},translator.bank).titleZh,null)
 if(real){
  for(const i of out)console.log(i.titleZh, ' | ',i.summaryZh.slice(0,32))
  fs.writeFileSync(path.join(root,'out/qa1226/idle-news-model-proof.json'),JSON.stringify({...cooked,items:out.slice(2)},null,2))
 }
 let invoked=false
 const cache=tr.create({dir,delay:10,onDone(){},make:()=>{invoked=true}})
 cache.sync(packet)
 await wait(60)
 assert.ok(!invoked&&dict.bilingual(packet,cache.bank).items[0].titleZh)
 const reduced=tr.create({dir,delay:5,free:()=>800*1024*1024,make:()=>{invoked=true}})
 reduced.sync({items:[{title:'One more change',summary:''}]})
 await wait(40)
 assert.equal(invoked,false)
 const saved={comm:{items:packet.items.slice(0,2),time:now}}
 fs.writeFileSync(path.join(dir,'official-news-v1.json'),JSON.stringify(saved))
 const feed=serve.create({dir,send(){},now:()=>now,request:()=>{throw Error('no network in QA')}})
 feed.set(true,true,'zh')
 assert.match(feed.snapshot().items[0].titleZh,/任务/)
 feed.set(true,true,'en')
 assert.ok(!feed.snapshot().items[0].titleZh)
 feed.set(false,false,'en')
 assert.equal(feed.snapshot(),null)
 feed.close()
 console.log('PASS news offline',out.length,Date.now()-now,'ms',Math.round((high-start)/1048576),'MiB peak',Math.round((process.memoryUsage().rss-start)/1048576),'MiB after')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearInterval(sample))