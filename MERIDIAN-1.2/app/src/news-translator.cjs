'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {Worker}=require('node:worker_threads')
const {heading,translated,digest}=require('./news-local.cjs')
// The English source and link remain untouched, including text inside quotes.
// Only post-edit a generated term if the English original contains that term.
const terms=[
 [/\bstar citizen\b/i,/Star Citizen|星际(?:公民|迷航|居民|市民)|明星公民/gi,'星际公民'],
 [/\bsquadron 42\b/i,/(?:第\s*)?42\s*(?:中队|小队|大队)|(?:中队|小队|大队)\s*42/g,'42 中队'],
 [/\bNyx I\b/i,/尼克斯一世|尼克斯第一|纽约一世|尼克斯\s*I\b|Nyx\s+I\b/gi,'尼克斯一'],
 [/\bNyx\b/i,/纽约(?:市)?|纽克斯|尼克丝|\bNyx\b/gi,'尼克斯'],
 [/\bLuminalia\b/i,/\bLuminalia\b|发光节|光明节/gi,'光明节'],
 [/\bStarDeck\b/i,/星戴克|星际甲板|星形甲板|星际甲板系统/g,'StarDeck'],
 [/\bAnimated Fan Short\b/i,/动画风扇短裤|粉丝动画短裤|动画风扇短片/g,'玩家动画短片'],
 [/\bJump Point Now Available/i,/^立即启动[!！]|^跳点现在可用[!！]?/g,'《Jump Point》新刊上线'],
 [/\bISSUE:?\s*[0-9]/i,/问题[:：]/g,'期号 '],
 [/\b(?:spaceship|planet)\b/i,/该地球|这个地球/g,'这颗星球'],
 [/\b(?:Star Citizen Alpha|Alpha [0-9])\b/i,/阿尔法(?=\s*\d)/g,' Alpha '],
 [/\bshields?\b/i,/盾牌|防护罩|保护罩/g,'护盾'],
 [/\bcrusader\b/i,/十字军战士/g,'十字军'],
 [/\bquantum travel\b/i,/量子旅行|量子行进/g,'量子航行'],
 [/\bpatch notes\b/i,/补丁说明|补丁笔记|修补说明/g,'更新说明'],
 [/\bfree fly\b/i,/自由飞行|免费飞行/g,'免费试玩']
]
function edit(dst,src,n){
 if(!src)return ''
 let s=String(dst||'').normalize('NFC').replace(/[\p{Cc}\p{Cf}]+/gu,' ').trim()
 if(!s||s.length>n||/[<>]/.test(s)||/(.{4,24})\1{3,}/u.test(s))return ''
 for(const [is,re,name] of terms)if(is.test(src))s=s.replace(re,name)
 return s.replace(/([一-龥，。！？])\s+(?=[一-龥])/g,'$1').replace(/([一-龥]),/g,'$1，').replace(/([一-龥])\.$/g,'$1。')
}
function cache(dir){
 const file=path.join(dir,'news-zh-2.2-v2.json')
 const bank=Object.create(null)
 try{
  if(fs.statSync(file).size<=360000){
   for(const [key,val] of Object.entries(JSON.parse(fs.readFileSync(file,'utf8'))).slice(-140)){
    if(/^[a-f0-9]{64}$/.test(key)&&Array.isArray(val)&&val.length===2&&val.every((s,i)=>typeof s==='string'&&s.length<=(i?400:155)&&!/[<>\p{Cc}\p{Cf}]/u.test(s)))bank[key]=val
   }
  }
 }catch{}
 return {bank,store(rows){
   Object.assign(bank,rows)
   const keys=Object.keys(bank)
   for(const key of keys.slice(0,Math.max(0,keys.length-140)))delete bank[key]
   const tmp=file+'.'+process.pid+'.tmp'
   try{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(tmp,JSON.stringify(bank),{encoding:'utf8',mode:0o600});fs.renameSync(tmp,file)}
   catch{try{fs.unlinkSync(tmp)}catch{}}
 }}
}
function create({dir,onDone,free=os.freemem,delay=1800,make=jobs=>new Worker(path.join(__dirname,'news-worker.cjs'),{workerData:{jobs}})}){
 const {bank,store}=cache(dir)
 let live=null,timer=null,expiry=null,signature='',blocked=0
 function stop(){
  clearTimeout(timer);clearTimeout(expiry);signature=''
  const worker=live;live=null
  if(worker)void worker.terminate()
 }
 function sync(packet){
  const jobs=[]
  for(const raw of packet?.items||[]){
   const item=translated(raw,bank)
   if(item.translatedBy==='editor'||item.translatedBy==='local')continue
   if(item.titleZh&&!item.summary)continue
   jobs.push({id:digest(item),title:item.title,summary:item.summary||''})
  }
  const sig=jobs.map(r=>r.id).join('/')
  if(sig===signature)return
  stop()
  if(!jobs.length||Date.now()<blocked)return
  signature=sig
  timer=setTimeout(()=>{
   if(free()<1800*1048576){signature='';return}
   const rows=Object.create(null)
   let worker
   try{worker=live=make(jobs)}catch{signature='';blocked=Date.now()+900000;return}
   const finish=failed=>{
    if(worker!==live)return
    if(failed)blocked=Date.now()+900000
    stop()
    if(Object.keys(rows).length){store(rows);onDone()}
   }
   expiry=setTimeout(()=>finish(true),30000);expiry.unref?.()
   worker.once('error',()=>finish(true))
   worker.once('exit',code=>finish(code!==0))
   worker.on('message',result=>{
    if(live!==worker)return
    if(result?.failed)return finish(true)
    const src=jobs.find(x=>x.id===result?.id)
    if(!src)return
    const title=heading(src.title)||edit(result.title,src.title,155)
    const summary=edit(result.summary,src.summary,400)
    if(title)rows[result.id]=[title,summary]
    if(Object.keys(rows).length===jobs.length)finish(false)
   })
  },delay);timer.unref?.()
 }
 return {bank,sync,stop}
}
module.exports={create,edit}
