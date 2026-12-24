// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Inputs are typed by the miner. This reference table never interacts with the game.
const MiningCore=(()=>{
 const heads=['Arbor MH1','Arbor MH2','Helix I','Helix II','Hofstede S1','Hofstede S2','Impact I','Impact II','Klein S1','Klein S2','Lancet MH1','Lancet MH2','Pitman','Hyūn'];
 const patches=['无贴片','Sabir','BoreMax','Stalwart','Waveshift','OptiMax','Okunis'];
 const between=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,integer=(v,a,b)=>Number.isInteger(v)&&between(v,a,b);
 function valid(i){
  return !!i&&between(i.mass,.01,1e8)&&between(i.res,0,100)&&between(i.inst,0,1e6)
   &&integer(i.head,0,heads.length-1)&&integer(i.patch,0,patches.length-1)&&integer(i.scan,0,4)
   &&between(i.w,1,1e5)&&between(i.buff,-90,500)&&between(i.mod,-99,99)&&integer(i.slots,0,4);
 }
 const headCN=['乔木 I','乔木 II','螺旋 I','螺旋 II','霍夫斯泰德 I','霍夫斯泰德 II','冲击 I','冲击 II','克莱因 I','克莱因 II','柳叶刀 I','柳叶刀 II','矿工','海云'];
 const patchCN=['无贴片','减抗扩窗','抑制波动','稳定矿石','稳定扩窗','减抗聚矿','扩展绿区'];
 const modules=['空槽 / Empty','电涌 / Surge','里格 / Rieger','里格 C2 / Rieger C2','里格 C3 / Rieger C3','聚焦 / Focus I','聚焦 / Focus II','聚焦 / Focus III','激流 / Torrent I','激流 / Torrent II','激流 / Torrent III','稳定 / Vaux C1','稳定 / Vaux C2','稳定 / Vaux C3','过滤 / FLTR','过滤 / FLTR-L','过滤 / FLTR-XL','提取 / XTR','提取 / XTR-L','提取 / XTR-XL','布兰特 / Brandt','清切 / Clearcut','福雷尔 / Forel','生命线 / Lifeline','优化 / Optimum','霜冻 / Rime','奔涌 / Stampede','迟滞 / Torpid','洪流 / Deluge','超限 / Overrun'];
 // Retain the original per-variant storage key. Counts describe physical mounts,
 // not the number of distinct laser names returned by the current seat.
 function shipKey(ship){
  const key=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,45);
  return key(ship?.nameEn)||key(ship?.name)||key(ship?.className)
 }
 // Lazily read the roster, as its script is loaded after this module.
 function plannedHulls(){
  const list=typeof module!=='undefined'?require('./flight-roster.js'):typeof FlightRoster==='undefined'?[]:FlightRoster
  return list.filter(s=>s.kind==='ship'&&/mining/i.test(s.role)).map(s=>({
   key:shipKey(s),name:s.name,zh:s.zh||s.name,code:s.code
  })).filter(s=>s.key)
 }
 const stationCount=hull=>/^(?:argo)?mole/.test(hull)?3:1;
 function mount(item){
  if(!item||!integer(item.head,0,heads.length-1)||!between(item.w,1,1e5)||!between(item.mod,-99,99)||!between(item.buff,-90,500)||!Array.isArray(item.parts)||item.parts.length>4||!Array.from(item.parts).every(n=>integer(n,0,modules.length-1)))return null;
  return {head:item.head,w:item.w,mod:item.mod,buff:item.buff,parts:item.parts.slice(),custom:item.custom===true}
 }
 function preset(item){
  const primary=mount(item);
  if(!primary||!integer(item.id,1,99))return null;
  const clean={id:item.id,...primary};
  if(item.name!==undefined){
   if(typeof item.name!=='string'||item.name.length>24||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(item.name))return null;
   if(item.name.trim())clean.name=item.name.trim()
  }
  if(item.rev!==undefined){
   if(!integer(item.rev,0,Number.MAX_SAFE_INTEGER-1))return null;
   clean.rev=item.rev
  }
  // The original flat fields are the centre laser, wings are port then starboard.
  if(item.wings!==undefined||item.selected!==undefined){
   if(!Array.isArray(item.wings)||item.wings.length!==2||!integer(item.selected,0,2))return null;
   clean.wings=Array.from(item.wings,mount);
   if(clean.wings.some(v=>!v))return null;
   clean.selected=item.selected
   if(item.crew!==undefined||item.beams!==undefined){
    if(typeof item.crew!=='boolean'||!integer(item.beams,1,7))return null;
    clean.crew=item.crew;clean.beams=item.beams
   }
  }else if(item.crew!==undefined||item.beams!==undefined)return null;
  // Simulation switches are planning data, never live module or key state.
  if(item.simSlots!==undefined){
   const rows=[clean,...(clean.wings||[])];
   if(!Array.isArray(item.simSlots)||item.simSlots.length!==rows.length)return null;
   clean.simSlots=[];
   for(const [n,row] of rows.entries()){
    const b=item.simSlots[n];if(!integer(b,0,(1<<row.parts.length)-1))return null;
    clean.simSlots.push(row.parts.reduce((out,p,k)=>active(p)?out|(b&(1<<k)):out,0));
   }
  }
  return clean
 }
 // SCMINER 5.0 loadout arithmetic. No claim about throttle, beam contact
 // or rock fracture. Only explicitly checked active modules count.
 const active=j=>j===1||integer(j,20,27);
 function oresFor(layout,how,area=Object.keys(layout)){
  if(!['ship','roc','hand'].includes(how))return [];
  return [...new Set(area.flatMap(site=>Object.hasOwn(layout,site)?layout[site]?.[how]||[]:[]))].sort()
 }
 function fitted(db,i,parts,enabled=[]){
  if(!db||!between(i.w,1,1e5)||!between(i.buff,-90,500)||!integer(i.head,0,heads.length-1)||
   !Array.isArray(parts)||parts.length!==db.heads?.[i.head]?.[2]||parts.length>4||parts.some(j=>!integer(j,0,modules.length-1)))return null;
  const factor=v=>(100+v)/100;
  const base=i.w*factor(i.buff);
  let nominal=base,burst=1;
  const mods=parts.map((j,k)=>{
   if(j===0)return 0;
   const v=j===1?db.surge?.[0]:j<20?db.passive?.[j-2]?.[0]:db.extraPower?.[j-20];
   const pct=between(v,-99,200)?v:null;
   if(active(j)){
    if(enabled[k]===true)burst=pct===null?NaN:burst*factor(pct)
   }else nominal=pct===null?NaN:nominal*factor(pct);
   return pct
  });
  const clean=n=>Number.isFinite(n)?Math.round(n*1e8)/1e8:null;
  return {base:clean(base),nominal:clean(nominal),withActive:clean(nominal*burst),mods}
 }
 // Approximate single-beam limit, not an in-game measurement. See Citadel SC's
 // community rule (power / resistance) and the 5.0 SCMINER loadout facts.
 // Scan masks 0/2/3/1 mean none, laser, gadget or both already accounted for.
 function fracture(db,i,parts,enabled=[]){
  return combined(db,i,[{...i,parts,enabled}],1)
 }
 // Each selected station contributes its own full-throttle watts. Apply the
 // gadget once per rock. An already scanned modifier must never be counted twice.
 function combined(db,i,rig,mask){
  if(!Array.isArray(rig)||!integer(rig.length,1,3)||!integer(mask,1,(1<<rig.length)-1)||
    !between(i.res,0,100)||!integer(i.scan,0,4)||!integer(i.patch,0,patches.length-1))return null;
  const final=i.scan===4,headsKnown=final||i.scan===1||i.scan===2,gadgetKnown=final||i.scan===1||i.scan===3;
  const factor=v=>between(v,-99,200)?(100+v)/100:NaN;
  let r=i.res,activation=1,checked=false,nominalW=0,activeW=0,count=0;
  if(!gadgetKnown&&i.patch)r*=factor(db.patches?.[i.patch-1]?.[0]);
  for(let n=0;n<rig.length;n++){
   if(!(mask&(1<<n)))continue;
   const head=rig[n];if(!head)return null;
   const {parts,enabled=[]}=head,watts=fitted(db,head,parts,enabled);
   if(!watts||!Number.isFinite(watts.nominal))return null;
   count++;nominalW+=watts.nominal;
   activeW=Number.isFinite(watts.withActive)?activeW+watts.withActive:NaN;
   if(!headsKnown)r*=factor(head.mod);
   for(const [k,j] of parts.entries()){
    if(!j)continue;
    const modifier=j===1?db.surge?.[1]:db.partResistance?.[j];
    if(active(j)){
     if(enabled[k]===true){checked=true;if(!final)activation*=factor(modifier)}
    }else if(!headsKnown)r*=factor(modifier)
   }
  }
  function result(w,v){
   if(!Number.isFinite(w)||!Number.isFinite(v))return null;
   const resistance=Math.min(100,Math.max(0,v));
   const kg=w*5*(100-resistance)/100;
   return {kg:Math.floor(kg+1e-7),resistance:Math.round(resistance*1e6)/1e6}
  }
  return {nominal:final&&checked?null:result(nominalW,r),active:result(activeW,r*activation),checked,count,nominalW,activeW:Number.isFinite(activeW)?activeW:null}
 }
 function smallestSet(db,i,rig,mask){
  // A resistance observed with live beams cannot predict other combinations.
  if(![0,3].includes(i.scan)||!between(i.mass,.01,1e8)||!integer(mask,1,7))return null;
  let best;
  for(let subset=mask;subset;subset=(subset-1)&mask){
   const trial=combined(db,i,rig,subset);
   if(trial?.active&&trial.active.kg>=i.mass&&(!best||trial.count<best.count||
     (trial.count===best.count&&trial.active.kg>best.kg)))best={count:trial.count,kg:trial.active.kg,mask:subset};
  }
  return best||null
 }
 function record(row,layout,at){
  if(!valid(row)||!integer(row.people,1,999)||!integer(row.boost,0,row.slots)||!['ok','boom','stall'].includes(row.result)
    ||!(row.peak===null||between(row.peak,0,100))||!(row.grade===null||between(row.grade,0,100))
    ||!integer(row.stage,0,4)||!Number.isSafeInteger(at)
    ||typeof row.site!=='string'||typeof row.ore!=='string'||(!row.ore&&row.grade!==null))return null;
  if(row.site&&!Object.hasOwn(layout,row.site))return null;
  if(row.ore&&!Object.values(layout).some(site=>['ship','roc','hand'].some(k=>site[k]?.includes(row.ore))))return null;
  // Older journal rows have no method. Do not invent one or discard them.
  if(row.method!==undefined&&(!['ship','roc','hand'].includes(row.method)||
    (row.ore&&!oresFor(layout,row.method,row.site?[row.site]:undefined).includes(row.ore))))return null;
  const clean={at,version:'5.0',fit:typeof row.fit==='string'&&/^[0-9,]{0,14}$/.test(row.fit)?row.fit:'',hull:typeof row.hull==='string'&&/^[a-z0-9]{1,45}$/.test(row.hull)?row.hull:''};
  for(const k of ['mass','res','inst','head','patch','scan','w','buff','mod','slots','site','ore','grade','people','boost','peak','stage','result'])clean[k]=row[k];
  if(row.method!==undefined)clean.method=row.method;
  return clean;
 }
 function match(list){
  const patterns=[/arbor (?:mh ?)?(?:1|i)\b/i,/arbor (?:mh ?)?(?:2|ii)\b/i,/helix (?:1|i)\b/i,/helix (?:2|ii)\b/i,/hofstede s?1\b/i,/hofstede s?2\b/i,/impact (?:1|i)\b/i,/impact (?:2|ii)\b/i,/klein s?1\b/i,/klein s?2\b/i,/lancet (?:mh ?)?1\b/i,/lancet (?:mh ?)?2\b/i,/\bpitman\b/i,/\bhy[uū]n (?:mining|laser)/i];
  const all=[];
  for(const z of list||[]){
   const text=String(z?.name||'').replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();
   const id=patterns.findIndex(re=>re.test(text));if(id>=0)all.push(id)
  }
  return all
 }
 // Equivalent beams, with the same effective resistance throughout. Never
 // infer the player's seat count or apply more resistance bonuses per beam.
 function stations(mass,lim){
  if(!between(mass,Number.MIN_VALUE,1e8)||!Number.isFinite(lim?.kg)||lim.kg<=0)return null;
  return Math.ceil(mass/lim.kg)
 }
 function rockTarget(db,place,ore){
  const hosts=db?.hosts?.[place]?.[ore];
  if(!Array.isArray(hosts))return null;
  return {secondary:!!hosts.length,rocks:(hosts.length?hosts:[ore]).map(name=>({name,rs:db.signatures?.[name]??null}))};
 }
 return {active,oresFor,rockTarget,fitted,fracture,combined,smallestSet,stations,match,heads,headCN,patches,patchCN,modules,shipKey,plannedHulls,stationCount,mount,preset,valid,record,integer};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MiningCore;
