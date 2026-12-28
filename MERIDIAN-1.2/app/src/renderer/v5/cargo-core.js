// Local freight manifest shared by the host and read-only preview. The manifest
// contains no commands, RPC names or inventory. Only a tally changes occupancy.
'use strict'
const SLCargo=(()=>{
 const node=typeof module!=='undefined'&&module.exports
 const F=node?require('./freight-core.js'):SLFreight
 const H=node?require('./haul-routes.js'):SLHaulRoutes
 const rows=node?require('./haul-index.js'):SLHaulPlaces
 let db
 const catalog=()=>db||(db=H.catalog(rows))
 const check=(ok,code='invalid')=>{if(!ok)throw new Error(code)}
 const int=(v,max=4096,min=0)=>{check(Number.isInteger(v)&&v>=min&&v<=max);return v}
 const text=(v,len=100)=>typeof v==='string'?v.replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,len):''
 const sqm=boxes=>boxes.reduce((n,b)=>n+b.s,0)
 const total=line=>F.total(line.qty)||line.scu||0
 const count=line=>F.sizes.reduce((n,s)=>n+(line.qty[s]||0),0)
 const remaining=line=>Math.max(0,count(line)-line.loaded.length-line.done.length)
 const outstanding=line=>!line.abandoned&&(!count(line)||line.done.length<count(line))
 const active=trip=>trip.lines.some(l=>outstanding(l)||l.loaded.length)
 const profile=trip=>F.profile(trip.ship,trip.kit,{manualThree:trip.manualThree})
 const cargoLike=c=>/red\s*wind|linehaul|courier|deliver|shipment|hauling|freight|cargo|boxes|crates|\bscu\b|红[风枫]|物流|运输|货物|货运|货箱|运送|交付|装货|提货|卸货|配送|送货|送往/i.test([c?.title,c?.giver,c?.objective].join(' '))
 // Cargo mass, volume and the size of one crate are different quantities.
 // A title is never added to an objective. Limits and completed fractions
 // are removed before looking for a unique shipment volume.
 function measured(src,title='',cargo=false){
  let max=null,uncertain=false,unitAlias=false,remaining=null,whole=null
  const sizes=new Set(),values=new Set(),limits=new Set()
  function inspect(text,onlyLimit){
   let t=text.normalize('NFKC').toLowerCase().replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
   if(cargo)t=t.replace(/(\d)\s*icu(?![a-z])/g,(_,d)=>{unitAlias=true;return d+' scu'})
   const limit=(_,s)=>{limits.add(+s);return ' '}
   t=t.replace(/(?:max(?:imum)?\.?|largest|up to|no larger than|no more than|最大(?:单)?|单箱(?:最大|不超(?:过)?|上限)|不超过|每箱最多|至多)\s*(?:(?:box|crate|container|package|货箱|集装箱|箱)[\s-]*)?(?:size|规格|尺寸|箱规|容量|体积)?\s*(?:of|is|为|每箱)?\s*[:=]?\s*(\d{1,2})[\s-]*scu(?![a-z])/g,limit)
      .replace(/(?<![\d./])(\d{1,2})[\s-]*scu\s*(?:的\s*)?(?:(?:containers?|crates?|boxes|箱子|货箱|箱)\s*)?(?:or smaller|or less|maximum|max\b|以下|以内|及以下|封顶)/g,limit)
   if(onlyLimit)return
   t=t.replace(/(?<![\d.,/])(\d{1,5})\s*(?:scu)?\s*(?:\/|out of|of)\s*(\d{1,5})\s*scu(?![a-z])/g,(_,x,y)=>{
    if(+x>+y||whole!=null&&(whole!==+y||remaining!==y-x))uncertain=true
    remaining=y-x;whole=+y
    return ' '
   })
   // "16 SCU containers" describes a container, not sixteen SCU to deliver.
   t=t.replace(/(?<![\d.,/])(\d{1,2})[\s-]*scu\s*(?:的)?(?:箱子|货箱|箱|containers?\b|crates?\b|box(?:es)?\b)/g,(_,s)=>{sizes.add(+s);return ' '})
   for(const m of t.matchAll(/(?<![\d.,/×*x-])(\d{1,5})\s*scu(?![a-z])/g))values.add(+m[1])
  }
  inspect(title,true);inspect(src,false)
  if(limits.size===1)max=[...limits][0]
  else if(!limits.size&&sizes.size===1)max=[...sizes][0]
  if(limits.size>1||max!=null&&!F.sizes.includes(max)||values.size>1||sizes.size>1)uncertain=true
  if(remaining!=null&&values.size&&!values.has(whole))uncertain=true
  return {scu:uncertain?0:remaining??[...values][0]??0,whole,max,unitAlias,uncertain}
 }
 // Guess only the composition of *unconfirmed* cargo, never mutate a trip.
 // Use exact SCU denominations and, when known, keep the stated crate count.
 function estimate(scu,{max=32,trip,zone=null,line,boxes=null}={}){
  if(!Number.isInteger(scu)||scu<1||scu>99999||!F.sizes.includes(max))return null
  const available=trip&&profile(trip)?.rows
  const fits=([,x,y,z],i,s)=>{
   const cfg=trip.zones[i]||{}
   if(cfg.off||zone!=null&&zone!==i)return false
   const [a,b,h]=F.dims[s]
   if(cfg.aisleSide==='x')x-=cfg.aisle||0
   else y-=cfg.aisle||0
   return h<=z&&(!cfg.height||cfg.height>=h)&&[[a,b],[b,a]].some(([l,w])=>
    l<=x&&w<=y&&(!cfg.width||(cfg.edge?.[0]==='x'?w:l)<=cfg.width))
  }
  const allowed=F.sizes.filter(s=>s<=max&&(!available||available.some((g,i)=>fits(g,i,s))))
  const qty={}
  if(line)for(const id of [...line.done,...line.loaded.map(b=>b.id)]){
   const [,s,n]=id.split('-')
   qty[s]=Math.max(qty[s]||0,+n)
  }
  let left=scu-F.total(qty),fixed=count({qty})
  const bound=4096-(trip?.lines||[]).reduce((a,l)=>a+(l.id===line?.id?0:count(l)),0)-fixed
  if(left<0||bound<0||left&&(!allowed.length||left>allowed[0]*bound))return null
  if(boxes!=null&&(!Number.isInteger(boxes)||boxes<fixed||boxes-fixed>bound))return null
  // For SCU denominations 1,2,4,8,16,24,32 the greedy minimum is exact.
  // Splitting a crate into two smaller ones can realize each larger count.
  let room=boxes==null?bound:boxes-fixed
  if(boxes!=null&&left<room)return null
  for(const s of allowed){
   const n=boxes==null?Math.floor(left/s):s===1?left:Math.min(Math.floor(left/s),Math.floor((left-room)/(s-1)))
   if(n<0||n>room)return null
   if(n)qty[s]=(qty[s]||0)+n
   left-=s*n;room-=n
   if(!left)break
  }
  if(left||boxes!=null&&room)return null
  return {qty,max:allowed[0]||max,count:count({qty}),scu}
 }
 function suggest(c){
  const src=text(c?.objective,700).normalize('NFKC'),qty={}
  // A fraction alone is objective progress. A naked SCU amount isn't a box.
  const n='(?<![\\d.,/])(\\d{1,4})',unit='\\s*(?:个\\s*)?(?:箱|盒|件货物|件货箱|containers?\\b|box(?:es)?\\b|crates?\\b)'
  const read=(pattern)=>[...src.matchAll(new RegExp(pattern,'ig'))]
  const single=items=>new Set(items).size===1?items[0]:null
  const each='\\s*(?:[，,:、(]\\s*)?(?:每箱|每个|各|each|of|at|x|×|\\*)\\s*(?:of |at )?(\\d{1,2})\\s*scu'
  // A count and a size need a separator. Never split "32 SCU crates" into
  // three 2-SCU crates. A progress fraction may carry its own per-box size.
  const specs=read(n+unit+each)
   .concat(read(n+'\\s*[x×*]\\s*(\\d{1,2})\\s*scu'),read(n+'(?:\\s+|\\s*个\\s*)(\\d{1,2})\\s*scu(?:\\s*的)?'+unit),
    read(n+'\\s*/\\s*(\\d{1,4})'+unit+each).filter(m=>+m[2]>=+m[1]).map(m=>[m[0],m[2],m[3]]))
  const unique=single(specs.map(m=>m[1]+'x'+m[2]))
  const pair=unique&&F.sizes.includes(+unique.split('x')[1])?unique:null
  const fractions=read(n+'\\s*/\\s*(\\d{1,4})'+unit).filter(m=>+m[2]>=+m[1]&&+m[2]>0)
  const part=single(fractions.map(m=>m[1]+'/'+m[2]))
  const done=part?+part.split('/')[0]:0
  const boxes=part?+part.split('/')[1]:pair?+pair.split('x')[0]:single(read(n+unit).map(m=>+m[1]))
  const left=boxes==null?null:boxes-done
  const measure=measured(src,text(c?.title),cargoLike(c))
  if(pair&&left>0&&left<=4096&&+pair.split('x')[0]===boxes)qty[+pair.split('x')[1]]=left
  const targets=catalog().mission({objective:src})
  const stop=role=>targets.reliable?single(targets.stops.filter(s=>s.role===role).map(s=>s.id))||'':''
  return {...measure,boxes,done,left,qty,scu:F.total(qty)||(specs.length?0:measure.scu),pick:stop('pickup'),drop:stop('drop')}
 }
 const blank=(ship='',kit='',manualThree=false)=>({ship,kit,manualThree:!!manualThree,serial:0,orders:[],lines:[],stops:[],zones:{},draft:false})
 const by=(rows,id)=>rows.find(row=>id===row.id)
 const loaded=trip=>trip.lines.flatMap(row=>row.loaded)
 const xy=(a,b)=>a.x<b.x+b.a&&a.y<b.y+b.b&&a.x+a.a>b.x&&a.y+a.b>b.y
 const onTop=(pile,b)=>pile.find(a=>a.g===b.g&&a.z===b.z+b.h&&xy(a,b))
 const cells=(b,fn)=>{
  for(let j=b.y;j<b.y+b.b;j++)for(let i=b.x;i<b.x+b.a;i++)if(!fn(i,j))return false
  return true
 }
 function valid(b,g){
  const d=F.dims[b.s]
  return g&&d&&[b.x,b.y,b.z].every(v=>Number.isInteger(v)&&v>=0)&&
   b.x+b.a<=g[1]&&b.y+b.b<=g[2]&&b.z+b.h<=g[3]&&b.s<=(g[4]??32)&&b.h===d[2]&&
   ((b.a===d[0]&&b.b===d[1])||(b.a===d[1]&&b.b===d[0]))
 }
 // Model only the selected, straight passage in one grid. No guessed ship doors.
 function access(trip,pile,b){
  const top=onTop(pile,b)
  if(top)return {code:'above',by:top.id}
  const cfg=trip.zones[b.g]
  if(!cfg?.edge||!cfg.width||!cfg.height)return {code:'unknown'}
  const g=profile(trip)?.rows[b.g]
  if(!g)return {code:'unknown'}
  const along=cfg.edge[0]==='x',near=cfg.edge[1]==='0'
  const p=along?b.y:b.x,w=along?b.b:b.a,start=cfg.offset||0
  if(w>cfg.width||b.z+b.h>cfg.height)return {code:'narrow'}
  if(p<start||p+w>start+cfg.width)return {code:'offset'}
  const swept={...b}
  if(along){swept.x=near?0:b.x;swept.a=near?b.x+b.a:g[1]-b.x}
  else{swept.y=near?0:b.y;swept.b=near?b.y+b.b:g[2]-b.y}
  const hit=pile.find(a=>a.g===b.g&&a.id!==b.id&&a.z<b.z+b.h&&b.z<a.z+a.h&&xy(a,swept))
  return hit?{code:'obstructed',by:hit.id}:{code:'ok'}
 }
 function removeOrder(trip,pile,items){
  const left=pile.slice(),pending=items.slice().sort((a,b)=>b.z-a.z||b.seq-a.seq),rows=[]
  // A removal cannot make an opening wider. Keep a failed test until its
  // specific blocking crate leaves, instead of rescanning the whole grid
  // for every failed door on each pass through a large load.
  const cache=new Map(),present=new Set(pile.map(b=>b.id))
  while(pending.length){
   let k=0,first=-1,acc
   for(let i=0;i<pending.length;i++){
    const item=pending[i],prev=cache.get(item)
    const detail=prev&&(!prev.by||present.has(prev.by))?prev:access(trip,left,item)
    if(detail.code==='ok'||detail.code==='unknown'){k=i;acc=detail;break}
    if(detail!==prev)cache.set(item,detail)
    if(detail.code!=='above'&&first===-1)first=i
   }
   if(!acc)k=first<0?0:first
   const [b]=pending.splice(k,1),route=acc||cache.get(b)
   rows.push({box:b,...route})
   if(route.code!=='above'){
    present.delete(b.id)
    left.splice(left.indexOf(b),1)
   }
  }
  return {rows,left}
 }
 function bay(g,index,rule={}){
  const [,l,w,h]=g,top=new Uint16Array(l*w)
  const usable=(b,fixed=false)=>{
   if(!valid(b,g))return false
   if(!fixed&&(rule.off||rule.aisle>0&&(rule.aisleSide==='x'?b.x<rule.aisle:b.y<rule.aisle)))return false
   return cells(b,(x,y)=>top[y*l+x]===b.z)
  }
  return {g,index,rule,usable,capacity:rule.off?0:(l-(rule.aisleSide==='x'?rule.aisle||0:0))*(w-(rule.aisleSide!=='x'?rule.aisle||0:0))*h,
   put:b=>cells(b,(x,y)=>{top[y*l+x]=b.z+b.h;return true})}
 }
 function boards(trip,pile){
  const bays=(profile(trip)?.rows||[]).map((g,i)=>bay(g,i,trip.zones[i]))
  for(const b of pile.slice().sort((a,b)=>a.z-b.z)){
   const area=bays[b.g];check(area?.usable(b,true),'unsupported');area.put(b)
  }
  return bays
 }
 function *slots(area,s,reverse=false){
  const {g,index,rule}=area,[,w,d,h]=g,[x,y,z]=F.dims[s],layout=F.uniform(g,s)
  if(!layout.n||rule.off)return
  const flipX=rule.edge==='x0'||(!rule.edge&&reverse),flipY=rule.edge==='y0'
  const make=(u,v,l,a,b)=>({s,g:index,x:flipX?w-u-a:u,y:flipY?d-v-b:v,z:l,a,b,h:z})
  for(let l=0;l+z<=h;l++){
   // Preserve the original single-size solver's optimized layers, then try
   // both upright rotations in gaps left by earlier or non-uniform cargo.
   if(!reverse||F.uniform(g,s).per>1)for(const r of layout.rows)for(let i=0;i<r.n;i++)
    yield make(r.x+(r.across?0:r.dx*i),r.y+(r.across?r.dy*i:0),l,r.dx,r.dy)
   for(const [a,b]of x===y?[[x,y]]:reverse?[[y,x],[x,y]]:[[x,y],[y,x]])
    for(let j=0;j+b<=d;j++)for(let i=0;i+a<=w;i++)yield make(i,j,l,a,b)
  }
 }
 function boxes(line,trip){
  const existing=new Set([...line.loaded.map(b=>b.id),...line.done])
  const list=[],rank=trip.stops.findIndex(s=>s.id===line.drop)
  for(const s of F.sizes)for(let i=1;i<=line.qty[s];i++){
   const id=line.id+'-'+s+'-'+i
   if(!existing.has(id))list.push({id,line:line.id,order:line.order,s,rank:rank<0?999:rank,g:line.zone})
  }
  return list
 }
 function layout(trip,current,lines,mode=0){
  const bays=boards(trip,current),added=[],pending=[],cache=new Map(),pile=current.slice()
  const pendingLines=lines.filter(l=>!l.abandoned&&remaining(l)>0)
  const jobs=pendingLines.flatMap(l=>boxes(l,trip))
  jobs.sort((a,b)=>(mode===1?b.s-a.s:0)||b.rank-a.rank||b.s-a.s||a.line-b.line)
  let seq=current.reduce((v,b)=>Math.max(v,b.seq||0),0),effort=0
  for(const job of jobs){
   const {s}=job
   let placed=false
   for(const area of bays){
    if(area.rule.off||job.g!=null&&job.g!==area.index)continue
    const k=area.index+'/'+s
    // Identical crates visit the same slots only once. An intervening change
    // of size can create a new flat support, so restart that grid's iterator.
    if(!cache.has(k))cache.set(k,slots(area,s,mode===2))
    const iter=cache.get(k)
    for(let r=iter.next();!r.done;r=iter.next()){
     if(!area.usable(r.value))continue
     const b={...job,...r.value,seq:++seq,lock:false}
     const route=access(trip,pile,b)
     if(route.code!=='ok'&&route.code!=='unknown')effort++
     area.put(b);placed=true;added.push(b);pile.push(b)
     for(const size of F.sizes)if(size!==s)cache.delete(area.index+'/'+size)
     break
    }
    if(placed)break
   }
   if(!placed)pending.push(job)
  }
  const capacity=bays.reduce((n,a)=>n+a.capacity,0)
  const missing=lines.filter(l=>!l.abandoned&&!count(l))
  const need=sqm(current)+sqm(jobs)+missing.reduce((v,l)=>v+l.scu,0)
  const geometry=pending.some(j=>!bays.some(a=>!a.rule.off&&(j.g==null||j.g===a.index)&&F.uniform(a.g,j.s).n))
  const split=pendingLines.reduce((v,l)=>v+Math.max(0,new Set(added.filter(b=>b.line===l.id).map(b=>b.g)).size-1),0)
  const lift=added.reduce((v,b)=>v+b.z+(bays[b.g].rule.edge==='y1'?bays[b.g].g[2]-b.y:bays[b.g].rule.edge==='x1'?bays[b.g].g[1]-b.x:bays[b.g].rule.edge==='y0'?b.y:b.x),0)
  // This is a heuristic ranking, not a proof of globally optimal placement.
  return {added,pile,pending,missing,capacity,need,geometry,effort,split,lift}
 }
 function arrange(trip,current,lines){
  const best=layout(trip,current,lines)
  if(!best.added.length||best.added.length>600||(!best.effort&&!best.pending.length&&lines.length<2))return best
  const options=[best,layout(trip,current,lines,1),layout(trip,current,lines,2)]
  for(const a of options){
   const added=a.added.slice().sort((x,y)=>x.rank-y.rank||y.seq-x.seq),pile=a.pile.slice()
   for(const b of added){
    const test=access(trip,pile,b)
    if(test.code!=='ok'&&test.code!=='unknown')a.effort++
    pile.splice(pile.indexOf(b),1)
   }
  }
  return options.sort((a,b)=>a.pending.length-b.pending.length||sqm(a.pending)-sqm(b.pending)||a.effort-b.effort||a.split-b.split||a.lift-b.lift)[0]
 }
 function simulate(trip){
  const fixed=loaded(trip),all=arrange(trip,fixed,trip.lines)
  const segments=[],unassigned=trip.lines.filter(l=>!l.own&&!l.abandoned&&(!l.drop||(!l.pick&&remaining(l)>0)))
  let peak=sqm(fixed),carry=fixed.slice(),pending=0,blocked=0,requested=sqm(fixed)
  for(const stop of trip.stops){
   const dropping=trip.lines.filter(l=>!l.abandoned&&l.drop===stop.id)
   const unloading=carry.filter(b=>dropping.some(l=>l.id===b.line))
   const {rows,left}=removeOrder(trip,carry,unloading)
   const picking=trip.lines.filter(l=>!l.abandoned&&l.pick===stop.id)
   const stage=arrange(trip,left,picking)
   requested-=dropping.reduce((v,l)=>v+total(l)-l.done.reduce((sum,id)=>sum+Number(id.split('-')[1]),0),0)
   requested=Math.max(sqm(left),requested)+picking.reduce((v,l)=>v+(count(l)?sqm(boxes(l,trip)):l.scu),0)
   blocked+=rows.filter(row=>row.code!=='ok'&&row.code!=='unknown').length
   peak=Math.max(peak,requested,stage.need);pending+=stage.pending.length
   segments.push({stop,before:carry,unload:rows,stage,requested})
   carry=stage.pile
  }
  return {fixed,all,segments,peak,pending,unassigned,blocked}
 }
 function ordered(trip){
  return trip.lines.every(l=>!l.pick||!l.drop||trip.stops.findIndex(s=>s.id===l.pick)<trip.stops.findIndex(s=>s.id===l.drop))
 }
 function prune(trip){
  trip.stops=trip.stops.filter(s=>trip.lines.some(l=>l.pick===s.id||l.drop===s.id))
  check(trip.stops.length<=H.maxStops,'tooMany')
  check(ordered(trip),'order')
 }
 function assign(trip,key,after=0,again=false){
  if(!key)return 0
  const min=after?trip.stops.findIndex(s=>s.id===after):-1
  if(typeof key==='number'){
   const existing=trip.stops.findIndex(s=>s.id===key)
   check(existing>min,'order')
   return key
  }
  const ref=text(key,140)
  check(catalog().byId.has(ref)||(/^#[^#]/.test(ref)&&ref.length<=49),'station')
  const entry=!again&&trip.stops.find((s,i)=>i>min&&s.key===ref)
  if(entry)return entry.id
  const id=++trip.serial
  trip.stops.push({id,key:ref})
  return id
 }
 function declaration(input){
  check(input.qty==null||typeof input.qty==='object'&&!Array.isArray(input.qty))
  const qty={}
  for(const [k,v]of Object.entries(input.qty||{})){
   check(F.sizes.some(s=>String(s)===k))
   const n=int(v);if(n)qty[k]=n
  }
  return {qty,scu:F.total(qty)||int(input.scu??0,99999)}
 }
 function saveLine(trip,msg){
  const update=msg.type==='change',row=update?by(trip.lines,msg.line):null
  check(!update||row&&!row.abandoned,'line')
  let order=by(trip.orders,row?.order??msg.order)
  if(!order){
   check(!update&&!msg.order,'line')
   check(text(msg.title,85),'title')
   order={id:++trip.serial,title:text(msg.title,85),giver:text(msg.giver,50),source:''}
   trip.orders.push(order)
  }else if(update&&msg.title&&text(msg.title,85)){
   order.title=text(msg.title,85);order.giver=text(msg.giver,50)
  }
  if(msg.candidate)order.source=text(msg.candidate,40)
  const line=row||{id:++trip.serial,order:order.id,loaded:[],done:[]}
  if(!row)trip.lines.push(line)
  const {qty,scu}=declaration(msg)
  for(const id of [...line.loaded.map(b=>b.id),...line.done]){
   const [,s,n]=id.split('-')
   check(qty[s]>=+n,'count')
  }
  const zone=msg.zone==null?null:int(msg.zone)
  check(zone==null||profile(trip)?.rows[zone],'zone')
  const pick=assign(trip,msg.pick,0,msg.newPick===true)
  const drop=assign(trip,msg.drop,pick,msg.newDrop===true)
  Object.assign(line,{item:text(msg.item,50),pick,drop,qty,scu,zone,estimated:msg.estimated===true&&F.total(qty)>0,source:text(msg.candidate,40)||line.source||''})
  check(trip.lines.length<=96&&trip.lines.reduce((v,l)=>v+count(l),0)<=4096,'batchLimit')
  prune(trip)
  return line.id
 }
 function view(trip,line,action,zone=null){
  if(action==='load'){
   const live=arrange(trip,loaded(trip),trip.lines.filter(l=>l.pick===line.pick&&!l.abandoned))
   const pile=loaded(trip),rows=[]
   for(const box of live.added){
    if(box.line===line.id&&(zone==null||box.g===zone))rows.push({box,...access(trip,pile,box)})
    pile.push(box)
   }
   return {rows,pile:live.pile,pending:live.pending.filter(b=>b.line===line.id)}
  }
  const pile=loaded(trip)
  const {rows}=removeOrder(trip,pile,line.loaded.filter(b=>zone==null||b.g===zone))
  return {rows,pile,pending:[]}
 }
 function selection(trip,msg){
  const line=by(trip.lines,msg.line)
  check(!!line,'line')
  const {rows}=view(trip,line,msg.type,msg.zone)
  if(msg.box){
   const row=rows.find(r=>r.box.id===msg.box)
   check(row,'changed')
   return [row]
  }
  return rows.slice(0,int(msg.number,rows.length,1))
 }
 function tally(trip,msg){
  const line=by(trip.lines,msg.line)
  check(line&&['load','unload','dispose'].includes(msg.type),'line')
  check(msg.type!=='load'||!line.abandoned,'abandoned')
  check(msg.type!=='dispose'||line.abandoned||line.own,'line')
  check(!line.own||msg.type==='dispose','line')
  check(msg.type!=='unload'||!line.abandoned&&!!line.drop,'station')
  const rows=selection(trip,msg)
  check(rows.length,'empty')
  if(msg.type==='load'){
   for(const row of rows)line.loaded.push({...row.box,lock:!!msg.lock})
  }else{
   const ids=new Set(rows.map(d=>d.box.id))
   check(!rows.some(d=>d.box.lock),'locked')
   line.loaded=line.loaded.filter(b=>!ids.has(b.id))
   for(const id of ids)line.done.push(id)
  }
  boards(trip,loaded(trip))
  return line.id
 }
 function configure(trip,msg){
  const i=int(msg.zone),g=profile(trip)?.rows[i]
  check(g,'zone')
  const edge=text(msg.edge,2)
  check(['x0','x1','y0','y1',''].includes(edge))
  const across=edge.startsWith('x')?g[2]:g[1],width=int(msg.width??0,across)
  const aisleSide=msg.aisleSide==='x'?'x':'y'
  const item={edge,off:!!msg.off,width,height:int(msg.height??0,g[3]),offset:int(msg.offset??0,across-width),aisleSide,aisle:int(msg.aisle??0,g[aisleSide==='x'?1:2]-1)}
  const existing=loaded(trip).filter(b=>b.g===i)
  check(!existing.some(b=>item.off||(aisleSide==='x'?b.x:b.y)<item.aisle),'occupied')
  trip.zones[i]=item
 }
 function imported(trip,msg){
  const p=profile(trip)
  check(p,'profile');check(!trip.draft,'duplicate')
  const id=saveLine(trip,{title:'Own cargo',item:'',qty:msg.qty,zone:msg.zone})
  const l=by(trip.lines,id)
  check(count(l)>0,'empty')
  const placed=arrange(trip,loaded(trip),[l])
  check(!placed.pending.length,'noRoom')
  l.loaded=placed.added.map(b=>({...b,lock:true}))
  l.own=true;trip.draft=true
  return id
 }
 function route(trip,mode='short'){
  if(trip.stops.length<2)return {error:'empty'}
  const [first,...rest]=trip.stops
  const entries=rest.map(stop=>({id:stop.key,deps:trip.lines.filter(l=>l.drop===stop.id&&!l.abandoned).map(l=>rest.findIndex(s=>s.id===l.pick)).filter(x=>x>=0)}))
  if(!trip.stops.every(s=>catalog().byId.has(s.key)))return {error:'station'}
  const out=H.solve(catalog(),{start:first.key,stops:entries,mode})
  if(out.error)return out
  const stops=[first,...out.path.map(i=>rest[i])]
  return ordered({...trip,stops})?{...out,stops}:{error:'order'}
 }
 function apply(trip,msg){
  check(msg&&typeof msg==='object'&&!Array.isArray(msg))
  switch(msg.type){
   case 'add':case 'change':return saveLine(trip,msg)
   case 'import':return imported(trip,msg)
   case 'zone':return configure(trip,msg)
   case 'load':case 'unload':case 'dispose':return tally(trip,msg)
   case 'lock':{
    const b=loaded(trip).find(b=>b.id===msg.box)
    check(b,'changed');b.lock=msg.lock===true;return b.line
   }
   case 'moveBox':{
    const b=loaded(trip).find(b=>b.id===msg.box)
    check(b,'changed');check(!b.lock,'locked')
    const [x,y]=F.dims[b.s]
    Object.assign(b,{x:int(msg.x),y:int(msg.y),z:int(msg.z),a:msg.turn?y:x,b:msg.turn?x:y,g:int(msg.zone)})
    const board=boards(trip,loaded(trip).filter(a=>a.id!==b.id))[b.g]
    check(board?.usable(b),'unsupported')
    return b.line
   }
   case 'abandon':{
    const batch=trip.lines.filter(l=>msg.order?l.order===msg.order:l.id===msg.line)
    check(batch.length,'line')
    for(const l of batch)l.abandoned=true
    return batch[0].id
   }
   case 'keep':{
    const l=by(trip.lines,msg.line)
    check(l?.abandoned&&l.loaded.length,'line');l.own=true;return l.id
   }
   case 'shift':{
    const i=trip.stops.findIndex(s=>s.id===msg.stop),j=i+(msg.dir===-1?-1:1)
    check(i!==-1&&trip.stops[j],'station')
    ;[trip.stops[i],trip.stops[j]]=[trip.stops[j],trip.stops[i]];check(ordered(trip),'order');return
   }
   case 'route':{
    const next=route(trip,msg.mode==='near'?'near':'short')
    check(!next.error,next.error);trip.stops=next.stops;return
   }
   default:check(false)
  }
 }
 function tripAfter(trip,msg){
  const next=JSON.parse(JSON.stringify(trip))
  const focus=apply(next,msg)
  return {next,focus}
 }
 // A clock uses only a verified transition or a fresh successful report.
 // It is owned by the host. A timestamp from the browser never arms it.
 function arrivals(){
  let before,seq=0,due,visit,reason,landedAt,wasHere,scope='',last=0,reports=new Set()
  function reset(){
   before=undefined;due=visit=reason=landedAt=wasHere=null;scope='';reports.clear();last=0
  }
  function arm(at,why){
   if(!visit)visit=++seq
   if(!due||at+60000<due){due=at+60000;reason=why}
  }
  function read(){return due?{visit,due,reason}:null}
  function tick(frame,key,settings,now=Date.now()){
   const x=frame?.context,f=frame?.flags
   if(!key||!x||x.game!=='IN_GAME'||x.role!=='PILOT'||x.motion!=='SEATED'||!f?.hasVehicle||
    !['SHIP','SPACESHIP'].includes(x.kind)||frame.replay||frame.demo||frame.quantum?.state==='TRAVELING'){
    reset();return null
   }
   if(scope!==key||now-last>3000||now<last)reset()
   const initial=!scope;scope=key;last=now
   const here=x.landedKnown&&typeof f.landed==='boolean'?f.landed:undefined
   if(here===true&&before===false)landedAt=now
   if(here===true&&landedAt!=null&&now-landedAt>=1200&&settings.land&&settings.enabled)arm(landedAt,'land')
   if(here===false&&wasHere===true){due=visit=reason=null}
   if(here!==true)landedAt=null
   before=here
   if(here!=null)wasHere=here
   for(const r of frame.reports||[]){
    if(!r.id||r.code!=='cmdcargo'||reports.has(r.id))continue
    reports.add(r.id)
    if(!initial&&settings.enabled&&settings.request&&Number.isFinite(r.t)&&r.t<=now&&now-r.t<2500)arm(r.t,'request')
   }
   if(reports.size>128)reports=new Set([...reports].slice(-64))
   if(reason&&reason!=='manual'&&(!settings.enabled||reason==='land'&&!settings.land||reason==='request'&&!settings.request))due=null
   return read()
  }
  return {tick,read,reset,manual(now=Date.now()){check(scope&&now-last<2600,'offline');arm(now,'manual');return read()}}
 }
 return {F,H,catalog,text,check,by,suggest,estimate,cargoLike,profile,active,blank,count,total,sqm,remaining,outstanding,loaded,boxes,boards,access,removeOrder,arrange,simulate,view,selection,tripAfter,route,arrivals}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=SLCargo
