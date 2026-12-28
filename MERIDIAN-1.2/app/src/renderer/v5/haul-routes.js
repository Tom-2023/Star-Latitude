// Local delivery ordering. This is a display aid only and never sends input
// to the game. Legs are straight chords between public reference points.
'use strict'
const SLHaulRoutes=(()=>{
 const exactLimit=13,maxStops=32
 const systems={stanton:['斯坦顿','Stanton'],nyx:['尼克斯','Nyx'],pyro:['派罗','Pyro']}
 const aliases={
  'Area18':['18区','十八区','Area 18','A18'],
  'Checkmate':['死星空间站','死星站','死局站','死局','死星太空站','死局太空站','Checkmate Station'],
  'Orison':['奥利森','奥迪森'],'Seraphim Station':['炽天使','赤天使','赤天使站','炽天使站','赤天使空间站','炽天使太空站','赤天使太空站','Seraphim'],
  'Grim HEX':['六角湾','格里姆黑克斯','GrimHEX'],'Baijini Point':['拜基尼','拜基尼空间站'],
  'New Babbage':['新巴贝奇市','新巴贝奇'],'Lorville':['罗威尔','罗威尔市','洛维尔','洛维尔市','洛威尔','罗维尔','劳威尔'],'Levski':['列夫斯基'],
  'Everus Harbor':['埃弗勒斯','埃弗勒斯港'],'Port Tressler':['特雷斯勒港'],'Ruin Station':['废墟站']
 }
 const norm=k=>String(k||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
 function catalog(rows){
  const points=[],byId=new Map(),gates=new Map(),lookup=new Map()
  for(const [system,name,zh,body,x,y,z,type,place] of rows){
   if(!Object.hasOwn(systems,system)||![x,y,z].every(Number.isFinite))continue
   const id=system+'|'+norm(name),words=[...new Set([name,zh,...aliases[name]||[]].map(norm).filter(Boolean))]
   const p={id,system,name,zh,body,x,y,z,type,place,words}
   if(byId.has(id))throw Error('Duplicate delivery reference')
   points.push(p);byId.set(id,p)
   for(const w of words){
    const bucket=lookup.get(w)||[];bucket.push(p);lookup.set(w,bucket)
   }
   if(/ Gateway$/.test(name)&&Object.hasOwn(systems,name.split(' ')[0].toLowerCase()))gates.set(system+'>'+name.split(' ')[0].toLowerCase(),p)
  }
  const get=(system,name)=>byId.get(system+'|'+norm(name))||lookup.get(norm(name))?.find(p=>p.system===system)
  const find=(query,system=null,limit=32)=>{
   const w=norm(query),source=system?points.filter(p=>p.system===system):points
   const score=p=>p.words.includes(w)?0:p.words.some(a=>a.startsWith(w))?1:2
   return source.filter(p=>p.words.some(a=>a.includes(w))).sort((a,b)=>score(a)-score(b)).slice(0,limit)
  }
  function location(s){
   if(!s)return null
   const data=s.map||s,sys=s.key||data.system
   for(const name of [data.site,data.place,s.place,data.zh,...Array.isArray(data.names)?data.names:[]]){
    const p=name&&get(sys,name)
    if(p&&!['Planet','Moon','Star'].includes(p.type))return p
   }
   return null
  }
  // A gateway pair links two independent coordinate systems. Never subtract
  // coordinates across systems or charge fictitious tunnel kilometres.
  function leg(a,b){
   if(a.system===b.system)return {m:distance(a,b),gates:[]}
   const out=gates.get(a.system+'>'+b.system),arrival=gates.get(b.system+'>'+a.system)
   if(!out||!arrival)return null
   return {m:distance(a,out)+distance(arrival,b),gates:[out,arrival]}
  }
  function readCandidates(value,sys){
   const raw=String(value||'').slice(0,900).normalize('NFKC').toLowerCase(),hits=[],offset=[]
   let text=''
   for(let i=0;i<raw.length;i++)if(!/[\s\-‐–—.'’_/]/.test(raw[i])){text+=raw[i];offset.push(i)}
   for(const [w,bucket]of lookup){
    if(w.length<2||!text.includes(w))continue
    let at=-1
    while((at=text.indexOf(w,at+1))>=0){
     // Avoid confusing NT-999-XX with NT-999-XXII and similar nested names.
     const p=bucket.length===1?bucket[0]:null
     if(!p||/^(?:Moon|Planet|Star)$/.test(p.type))continue
     if(w.length===2&&/^[a-z]/.test(w))continue
     const start=offset[at],end=offset[at+w.length-1]+1
     if(/^[a-z0-9]/.test(w)&&/[a-z0-9]/.test(raw[start-1]||''))continue
     if(/[a-z0-9]$/.test(w)&&/[a-z0-9]/.test(raw[end]||''))continue
     hits.push({p,at:start,end})
    }
   }
   hits.sort((a,b)=>a.at-b.at||b.end-a.end)
   let end=0
   const candidates=[],seen=new Set()
   for(const h of hits){
    if(h.at<end)continue
    const prefix=raw.slice(end,h.at)
    const last=re=>{let where=-1;for(const m of prefix.matchAll(re))where=m.index;return where}
    const pickup=last(/\b(?:pick[ -]?up|collect|load|from|retrieve)\b|从|领取|取货|装货|提取|提货|拾取|收集/g)
    const drop=last(/\b(?:deliver|drop[ -]?off|unload|bring|to)\b|送往|交付|到|运至|运往|送至|卸货|交给|递送|交货|投递|至/g)
    const role=pickup>drop?'pickup':drop>=0?'drop':'visit'
    end=h.end
    const k=h.p.id+'|'+role
    if(seen.has(k))continue
    seen.add(k)
    candidates.push({id:h.p.id,role})
   }
   return candidates
  }
  function mission(contract,sys){
   const objective=String(contract?.objective||'').trim().slice(0,700)
   const title=String(contract?.title||'').trim().slice(0,155)
   if(!objective&&!title)return {stops:[],reliable:false}
   const primary=readCandidates(objective,sys)
   // A title by itself can suggest a site but must never add one silently.
   const stops=primary.length?primary:readCandidates(title,sys)
   const reliable=!!primary.length&&primary.every(e=>e.role!=='visit')&&
    /pick[\s-]?up|collect|deliver|drop[\s-]?off|load\b|haul|transport|retrieve|领取|交付|投递|运送|送往|送至|送到|运往|运到|运至|取货|装货|提货|提取|收集|卸货|交货/i.test(objective)
   return {stops,reliable}
  }
  return {points,get,byId,find,leg,location,mission}
 }
 const pretty=m=>!Number.isFinite(m)?'—':m>=1e9?(m/1e9).toFixed(3)+' Gm':m>=1000?Number((m/1000).toFixed(m<1e5?1:0)).toLocaleString('en-US')+' km':Math.round(m)+' m'
 // The fixed endpoints are outside the permutation. Only destinations with
 // the same freight group depend on their pickups, so independent deliveries
 // can be interleaved. Prefer fewer gate crossings, then known distance.
 function solve(index,request){
  const {stops=[],mode='short'}=request
  const start=index.byId.get(request.start),end=request.end?index.byId.get(request.end):null
  if(!start||request.end&&!end)return {error:'endpoint'}
  if(!Array.isArray(stops)||stops.length>maxStops)return {error:'size'}
  const n=stops.length,pts=stops.map(s=>index.byId.get(s?.id))
  if(pts.some(v=>!v))return {error:'point'}
  const all=[...pts,start,end]
  const legs=all.map(a=>all.map(b=>a&&b?index.leg(a,b):{m:0,gates:[]}))
  if(legs.some(row=>row.includes(null)))return {error:'gateway'}
  const jump=(n+2)*(1+Math.max(...legs.flat().map(l=>l.m)))
  const cost=legs.map(row=>row.map(l=>l.m+(l.gates.length?jump:0)))
  // A manifest visit can unload several batches and collect others in the same call.
  // Only earlier visits can be dependencies, keeping the input acyclic.
  if(stops.some((b,i)=>b.deps!=null&&(!Array.isArray(b.deps)||b.deps.some(j=>!Number.isInteger(j)||j<0||j>=i))))return {error:'order'}
  const after=stops.map(b=>b.deps||(!b.group||b.role!=='drop'?[]:stops.flatMap((a,i)=>a.role==='pickup'&&a.group===b.group?[i]:[])))
  const original=pts.map((p,i)=>i),target=n+1
  const score=list=>{
   let last=n,sum=0
   for(const i of list){sum+=cost[last][i];last=i}
   return sum+cost[last][target]
  }
  const valid=list=>{
   const pos=new Int16Array(n)
   list.forEach((v,i)=>pos[v]=i)
   return after.every((deps,i)=>deps.every(dep=>pos[dep]<pos[i]))
  }
  function greedy(){
   const used=new Set(),order=[]
   for(let k=0;k<n;k++){
    const head=k===0?n:order[k-1]
    let best=Infinity,which=-1
    for(let j=0;j<n;j++)if(!used.has(j)&&after[j].every(i=>used.has(i))&&cost[head][j]<best){
     best=cost[head][j];which=j
    }
    used.add(which);order.push(which)
   }
   return order
  }
  function shortest(){
   if(!n)return []
   const states=1<<n,full=states-1,size=n*states
   const dp=new Float64Array(size).fill(Infinity),prev=new Int8Array(size).fill(-1)
   const deps=after.map(list=>list.reduce((mask,i)=>mask|(1<<i),0))
   for(let i=0;i<n;i++)if(!deps[i])dp[(1<<i)*n+i]=cost[n][i]
   for(let mask=1;mask<full;mask++){
    for(let i=0;i<n;i++){
     const d=dp[mask*n+i]
     if(!Number.isFinite(d))continue
     for(let j=0;j<n;j++)if(!(mask&(1<<j))&&(deps[j]&mask)===deps[j]){
      const pos=(mask|(1<<j))*n+j,next=d+cost[i][j]
      if(next<dp[pos]){dp[pos]=next;prev[pos]=i}
     }
    }
   }
   let node=0
   for(let i=1;i<n;i++)if(dp[full*n+i]+cost[i][target]<dp[full*n+node]+cost[node][target])node=i
   let mask=full
   const path=[]
   while(node>=0){
    path.unshift(node)
    const last=prev[mask*n+node];mask^=1<<node;node=last
   }
   return path
  }
  function improve(){
   let best=greedy()
   if(valid(original)&&score(original)<score(best))best=original
   for(let pass=0;pass<8;pass++){
    const base=best
    let current=score(base)
    for(let i=0;i<n-1;i++)for(let j=i+1;j<n;j++){
     const path=[...base.slice(0,i),...base.slice(i,j+1).reverse(),...base.slice(j+1)]
     const value=score(path)
     if(value+.001<current&&valid(path)){best=path;current=value}
    }
    if(best===base)break
   }
   return best
  }
  const path=mode==='original'?original:mode==='near'?greedy():n<=exactLimit?shortest():improve()
  if(!valid(path)||path.length!==n)return {error:'order'}
  const result=[],tot=ids=>{
   let m=0,jumps=0,here=n
   for(const i of ids){const l=legs[here][i];m+=l.m;jumps+=l.gates.length?1:0;here=i}
   if(end){const l=legs[here][target];m+=l.m;jumps+=l.gates.length?1:0}
   return {m,jumps}
  }
  let last=n
  for(const i of [...path,...(end?[target]:[])]){
   const leg=legs[last][i]
   result.push({from:all[last],to:all[i],at:i===target?-1:i,...leg})
   last=i
  }
  return {path,legs:result,exact:mode==='short'&&n<=exactLimit,original:valid(original)?tot(original):null,...tot(path)}
 }
 return {catalog,norm,pretty,solve,systems,exactLimit,maxStops}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=SLHaulRoutes
