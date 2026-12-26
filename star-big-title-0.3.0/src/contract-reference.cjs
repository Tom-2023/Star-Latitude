'use strict'
// Star Latitude. Reduce the user's own SC localization to a small, local
// reference index. Nothing is fetched, written to disk, or sent back to SC.
// Only the current contract's reference crosses the display boundary.
const path=require('node:path'), fs=require('node:fs/promises')
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
const marker='[任务蓝图奖励]'
const liveFile=['data','Localization','chinese_(simplified)','global.ini']
const statKey=meta=>[meta.size,Math.trunc(meta.mtimeMs),String(meta.ino)].join(':')
const labelMap=new Map([['合约类型','category'],['行动区域','region'],['敌对势力','hostile'],['装备规格','loadout'],['首席调查员','investigator'],['风险评估','risk'],['星系','system']])
const tag=/\[(?:lv[. ]?\d+\s*)?(?:蓝图|blueprints?|bp)\]/i
const dynamic=/~mission\([^)\n]{1,140}\)/ig
const plain=s=>s.replace(/\\n/gi,'\n').replace(/<\/?em\d{0,2}>/gi,'').replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'')
const compact=s=>plain(s).normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/[“”]/g,'"').replace(/[‘’]/g,"'")
const safe=s=>!/[<>{}~\\]|https?:|www\.|\.net\b|\d{8}|邀请|反馈群|QQ群|微信/i.test(s)
const keyOf=k=>k.toLowerCase().replace(/^@/,'').replace(/,p$/,'')
function caption(str){
 const original=plain(str.slice(0,512)).normalize('NFKC').trim()
 const headline=original.replace(/\s*\[(?:lv[. ]?\d+\s*)?(?:蓝图|blueprints?|bp)\]\s*$/i,'').trim()
 const rep=/(?:^|[^\d])(\d{1,6})\s*rep\s*$/i.exec(headline)?.[1]||''
 const full=compact(headline.replace(/\d{1,6}\s*rep\s*$/i,''))
 const bare=full.replace(/\[[^\[\]]{1,138}\]$/,'')
 return {full,bare,rep,marked:tag.test(original)}
}
// LIVE uses both desc/title and description/name. For families with several
// variants we only expose a pool when every named variant agrees.
function descriptionKeys(k){
 switch(k){
 case 'eckhartsecurity_multieliminateall_ve_title_001':return ['eckhartsecurity_multielminateall_ve_desc_001']
 case 'covalex_haulcargo_atob_title':
  return ['deliverall','fromlevski','fromruinstation','tolevski','toruinstation'].map(a=>'covalex_haulcargo_atob_desc_'+a)
 case 'covalex_haulcargo_singletomulti_title':return ['covalex_haulcargo_singletomulti_desc_tocfp_danger']
 case 'lingfamily_haulcargo_atob_title':return ['lingfamily_haulcargo_atob_desc_fruit_timed','lingfamily_haulcargo_atob_desc_party_timed']
 case 'lingfamily_haulcargo_multitosingle_title':return ['lingfamily_haulcargo_multitosingle_desc_cfpamenities','lingfamily_haulcargo_multitosingle_desc_party']
 case 'vaughn_eliminatespecific_fps_rockcracker_title_001':
  return ['maintenance','power','warehouse'].map(a=>'vaughn_eliminatespecific_fps_rockcracker_'+a+'_desc_001')
 case 'bhg_bounty_title_rockcracker_001':
  return ['power','zone1','zone2'].map(a=>'bhg_bounty_desc_rockcracker_'+a+'_001')
 case 'northrock_bounty_fps_title_001':return ['northrock_bounty_fps_ugf_boss_desc_001','northrock_bounty_fps_ugf_boss_nocivs_desc_001']
 default:return ['desc','description'].map(part=>k.replace(/_(?:title|name)(?=_|$)/,'_'+part))
 }
}
function factsFor(s){
 const fields=[]
 for(const row of plain(s.split(marker,1)[0]).split('\n')){
  const m=/^([\u3400-\u9fff]{2,8})\s*[:：]\s*([^\n]{1,47})$/.exec(row.trim())
  if(!m)continue
  const key=labelMap.get(m[1]),v=m[2].trim()
  if(!key||!v||!safe(v)||fields.some(x=>x[0]===key))continue
  fields.push([key,v])
  if(fields.length===5)break
 }
 return fields
}
function poolFor(s){
 const at=s.indexOf(marker)
 if(at<0)return
 const after=plain(s.slice(at+marker.length)).split('\n')
 // Skip the attribution block. Never send arbitrary preamble, print a
 // pasted URL, or treat the game description as part of the item list.
 const credit=after.slice(0,4).some(x=>/\bscmdb\.net\b/i.test(x))
 const rows=[];let n=0
 for(let i=1;i<after.length;i++){
  const row=after[i].trim()
  if(!row||row==='-'||row.startsWith('*')||row==='包含多个蓝图池')continue
  const item=/^[-•]\s+(.+)$/u.exec(row)
  const value=(item?item[1]:row).trim()
  if(value.length>110||!safe(value))return
  if(!item&&!/^(?:当任务|任务地点|任务需求|以下蓝图|仅限|其余任务|报酬为)/.test(value))return
  rows.push(item?value:'\t'+value)
  if(item)n++
  if(rows.length>84||n>72)return
 }
 return n?{credit,rows}:undefined
}
function build(text,mtime=0){
 const db=new Map(),desc=new Set(),labels=new Set()
 for(const raw of text.split(/\r?\n/)){
  const eq=raw.indexOf('=')
  if(eq<=0||eq>196||raw.length>12288)continue
  const k=keyOf(raw.slice(0,eq).replace(/^\ufeff/,'').trim())
  if(!/_(?:title|name|desc|description)(?:_|$)/.test(k))continue
  const val=raw.slice(eq+1).trim()
  if(!val)continue
  db.set(k,val)
  if(val.includes(marker))desc.add(k)
  if(/_(?:title|name)(?:_|$)/.test(k)&&tag.test(val))labels.add(k)
 }
 const used=new Set(),blocking=[],patterns=new Set(),matches=[],fingerprints=new Map()
 let poolTitles=0,listed=0
 for(const [key,title] of db){
  if(!/_(?:title|name)(?:_|$)/.test(key)||title.length>512)continue
  const c=caption(title)
  if(!c.bare)continue
  const keys=descriptionKeys(key),sources=keys.map(k=>db.get(k)).filter(Boolean)
  if(!sources.length&&!c.marked)continue
  const fields=sources.length===1?factsFor(sources[0]):[]
  const pools=sources.map(poolFor)
  const pool=pools[0]
  const consistent=pool&&pools.every(p=>p&&JSON.stringify(p)===JSON.stringify(pool))&&
    (keys.length===sources.length||keys[0].replace(/_desc(?=_|$)/,'_description')===keys[1])
  if(!c.marked&&!consistent&&!fields.length){
   if(/_title(?:_|$)/.test(key))blocking.push(c)
   continue
  }
  if(consistent){keys.forEach(k=>{if(desc.has(k))used.add(k)});poolTitles++}
  else if(c.marked)listed++
  const value={state:consistent?'pool':c.marked?'marked':'facts',stamp:Math.trunc(mtime)}
  if(consistent){value.rows=pool.rows;value.credit=pool.credit}
  if(fields.length)value.fields=fields
  if(c.rep)value.rep=Number(c.rep)
  const canonical=JSON.stringify(value)
  if(!fingerprints.has(canonical))fingerprints.set(canonical,value)
  const metadata=fingerprints.get(canonical)
  matches.push({key,full:c.full,bare:c.bare,rep:c.rep,data:metadata})
  patterns.add(c.bare)
 }
 // Keep unmarked homonyms as blockers so a shortened HUD title cannot cause
 // a reward from a different mission to be shown accidentally.
 for(const {full,bare,rep} of blocking){
  if(patterns.has(bare)||bare.includes('~mission('))matches.push({full,bare,rep,data:null})
 }
 return {matches,summary:{descriptions:desc.size,marked:labels.size,poolTitles,linked:used.size,listed}}
}
// Some Shubin orders share every HUD field, down to the reputation tag.
// Expose the distinct, attributed local variants. Never select one by the
// player's location or merge the mutually exclusive tables into a payout.
function alternatives(options){
 if(options.length<2||options.length>9||!options.every(x=>x.key?.startsWith('shubin_')&&x.data?.rows&&x.full===options[0].full))return
 const grouped=new Map(),names={pyro:'派罗',stanton:'斯坦顿',nyx:'尼克斯'}
 for(const row of options){
  const signature=JSON.stringify(row.data.rows)
  if(!grouped.has(signature))grouped.set(signature,{names:new Set(),rows:row.data.rows})
  const heading=grouped.get(signature).names
  for(const token of row.key.split('_'))if(Object.hasOwn(names,token))heading.add(names[token])
 }
 const variants=[...grouped.values()].map(({names,rows})=>({where:[...names].join(' / '),rows}))
 if(variants.length>6||variants.reduce((n,v)=>n+v.rows.length,0)>200)return
 return {state:'related',stamp:options[0].data.stamp,credit:options.every(o=>o.data.credit),variants}
}
function index(catalog){
 const byKey=new Map(),byName=new Map(),templates=[]
 for(const row of catalog.matches){
  if(row.key)byKey.set(row.key,row)
  for(const name of new Set([row.full,row.bare])){
   if(!name.includes('~mission(')){
    if(!byName.has(name))byName.set(name,[])
    byName.get(name).push(row)
    continue
   }
   const parts=name.split(dynamic)
   if(parts.length<2||parts.length>7||parts.join('').length<2)continue
   templates.push({parts,row,expanded:name!==row.bare,specific:parts.join('').length>=4})
  }
 }
 function matches(name,annotated,rep){
  const rows=(byName.get(name)||[]).slice()
  for(const {parts,row,expanded,specific} of templates){
   if(annotated!==expanded||(!specific&&(!rep||rep!==row.rep)))continue
   if(!name.startsWith(parts[0])||!name.endsWith(parts.at(-1)))continue
   let pos=parts[0].length
   for(let i=1;i<parts.length;i++){
    // ~mission(...) always occupies at least one character. No executable
    // regex from the localization file is ever constructed.
    const at=i===parts.length-1?name.length-parts[i].length:name.indexOf(parts[i],pos+1)
    if(at<=pos||at-pos>164){pos=-1;break}
    pos=at+parts[i].length
   }
   if(pos===name.length)rows.push(row)
  }
  return rows
 }
 return c=>{
  const title=typeof c?.title==='string'?c.title:''
  if(!title||title.length>512)return
  const {full,bare,rep,marked}=caption(title)
  const token=byKey.get(keyOf(full))
  if(token)return token.data
  const options=matches(full,full!==bare,rep).filter(x=>!rep||!x.rep||x.rep===rep)
  if(marked&&options.some(x=>x.data?.rows||x.data?.state==='marked')){
   for(let i=options.length-1;i>=0;i--)if(!['pool','marked'].includes(options[i].data?.state))options.splice(i,1)
  }
  // A complete REP-tagged title without the extra [discipline] line
  // outranks a prefix alias of a mission that normally has that line.
  if(rep&&marked&&options.some(x=>x.full===x.bare&&x.rep===rep)){
   for(let i=options.length-1;i>=0;i--)if(options[i].full!==options[i].bare)options.splice(i,1)
  }
  const ids=new Set(options.map(x=>x.data))
  if(ids.size>1)return alternatives(options)||{state:'ambiguous'}
  return options[0]?.data|| (marked?{state:'marked'}:undefined)
 }
}

async function readLocal({appData,root,previous}){
 // The diagnostics locator already knows the install path. Its use ends at
 // resolving the directory. No game log, memory or package is parsed here.
 if(!root&&appData){
  const located=await require('./report-data.cjs').locate(appData)
  if(located)root=path.dirname(located)
 }
 if(!root||!path.isAbsolute(root)||path.basename(root).toUpperCase()!=='LIVE'||
    path.basename(path.dirname(root)).toLowerCase()!=='starcitizen'||/^[\\/]{2}/.test(root))return null
 let file=root
 for(const name of liveFile){
  file=path.join(file,name)
  if((await fs.lstat(file)).isSymbolicLink())return null
 }
 const before=await fs.lstat(file)
 if(!before.isFile()||before.size===0||before.size>48*1024*1024)return null
 const stamp=statKey(before)
 if(stamp===previous)return {unchanged:true}
 const text=await fs.readFile(file,'utf8')
 if(statKey(await fs.lstat(file))!==stamp||text.includes('\0'))return null
 const data=build(text,before.mtimeMs)
 return {stamp,data}
}
if(!isMainThread&&workerData?.sl==='local-contracts'){
 readLocal(workerData).then(result=>parentPort.postMessage(result),()=>parentPort.postMessage(null))
}
function background(job){
 return new Promise(resolve=>{
  let worker,clock,done=false
  function finish(data){
   if(done)return
   done=true;clearTimeout(clock)
   resolve(data||null)
  }
  try{
   worker=new Worker(__filename,{workerData:{...job,sl:'local-contracts'}})
   worker.once('message',finish)
   worker.once('error',()=>finish(null))
   worker.once('exit',()=>finish(null))
   clock=setTimeout(()=>{worker.terminate().catch(()=>{});finish(null)},26000)
   worker.unref();clock.unref?.()
  }catch{finish(null)}
 })
}
function create({appData,root}={}){
 let lookup,stamp='',next=0,running,summary
 let keyTitle,prevKey,last,version=0
 const pending={state:'loading'},missing={state:'unavailable'}
 async function load(){
  let reply
  try{reply=await background({appData,root,previous:stamp})}catch{}
  if(!reply?.unchanged){
   lookup=reply?.data?index(reply.data):undefined
   stamp=reply?.stamp||''
   summary=reply?.data?.summary
   version++
  }
  running=undefined
  next=Date.now()+(lookup?5*60*1000:60*1000)
  return summary
 }
 function refresh(){
  if(!running)running=load()
  return running
 }
 // No timers, parsing or filesystem work on a normal frame. A brief
 // re-check after a patch compares size, timestamp and file identity.
 function reference(contract){
  if(Date.now()>=next&&!running)refresh()
  if(typeof contract?.title!=='string'||!contract.title.trim())return
  if(keyTitle===contract.title&&prevKey===version)return last
  keyTitle=contract.title;prevKey=version
  if(lookup)last=lookup(contract)
  else last=version===0?pending:missing
  return last
 }
 reference.refresh=refresh
 reference.summary=()=>summary
 return reference
}
module.exports={create,build,index,readLocal}
