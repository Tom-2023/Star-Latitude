// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// Inputs are typed by the miner. This reference table never interacts with the game.
const MiningCore=(()=>{
 const heads=['Arbor MH1','Arbor MH2','Helix I','Helix II','Hofstede S1','Hofstede S2','Impact I','Impact II','Klein S1','Klein S2','Lancet MH1','Lancet MH2','Pitman','Hyūn'];
 const patches=['无贴片','Sabir','BoreMax','Stalwart','Waveshift','OptiMax','Okunis'];
 const between=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,integer=(v,a,b)=>Number.isInteger(v)&&between(v,a,b);
 function valid(i){
  return !!i&&between(i.mass,.01,1e8)&&between(i.res,0,100)&&between(i.inst,0,1e6)
   &&integer(i.head,0,heads.length-1)&&integer(i.patch,0,patches.length-1)&&integer(i.scan,0,3)
   &&between(i.w,1,1e5)&&between(i.buff,-90,500)&&between(i.mod,-99,99)&&integer(i.slots,0,4);
 }
 const headCN=['乔木 I','乔木 II','螺旋 I','螺旋 II','霍夫斯泰德 I','霍夫斯泰德 II','冲击 I','冲击 II','克莱因 I','克莱因 II','柳叶刀 I','柳叶刀 II','矿工','海云'];
 const patchCN=['无贴片','减抗扩窗','抑制波动','稳定矿石','稳定扩窗','减抗聚矿','扩展绿区'];
 const modules=['空槽 / Empty','电涌 / Surge','增功 / Rieger','增功 / Rieger C2','增功 / Rieger C3','聚焦 / Focus I','聚焦 / Focus II','聚焦 / Focus III','激流 / Torrent I','激流 / Torrent II','激流 / Torrent III','稳定 / Vaux C1','稳定 / Vaux C2','稳定 / Vaux C3','过滤 / FLTR','过滤 / FLTR-L','过滤 / FLTR-XL','提取 / XTR','提取 / XTR-L','提取 / XTR-XL','布兰特 / Brandt','清切 / Clearcut','福雷尔 / Forel','生命线 / Lifeline','优化 / Optimum','霜冻 / Rime','奔涌 / Stampede','迟滞 / Torpid','洪流 / Deluge','超限 / Overrun'];
 function preset(item){
  if(!item||!integer(item.id,1,99)||!integer(item.head,0,heads.length-1)||!between(item.w,1,1e5)||!between(item.mod,-99,99)||!between(item.buff,-90,500)||!Array.isArray(item.parts)||item.parts.length>4||!item.parts.every(n=>integer(n,0,modules.length-1)))return null;
  return {id:item.id,head:item.head,w:item.w,mod:item.mod,buff:item.buff,parts:item.parts.slice(),custom:item.custom===true}
 }
 function record(row,layout,at){
  if(!valid(row)||!integer(row.people,1,999)||!integer(row.boost,0,row.slots)||!['ok','boom','stall'].includes(row.result)
    ||!(row.peak===null||between(row.peak,0,100))||!(row.grade===null||between(row.grade,0,100))
    ||!integer(row.stage,0,4)||!Number.isSafeInteger(at)
    ||typeof row.site!=='string'||typeof row.ore!=='string'||(!row.ore&&row.grade!==null))return null;
  if(row.site&&!Object.hasOwn(layout,row.site))return null;
  if(row.ore&&!Object.values(layout).some(site=>['ship','roc','hand'].some(k=>site[k]?.includes(row.ore))))return null;
  const clean={at,version:'5.0',fit:typeof row.fit==='string'&&/^[0-9,]{0,14}$/.test(row.fit)?row.fit:'',hull:typeof row.hull==='string'&&/^[a-z0-9]{1,45}$/.test(row.hull)?row.hull:''};
  for(const k of ['mass','res','inst','head','patch','scan','w','buff','mod','slots','site','ore','grade','people','boost','peak','stage','result'])clean[k]=row[k];
  return clean;
 }
 function match(list){
  const patterns=[/arbor (?:mh ?)?(?:1|i)\b/i,/arbor (?:mh ?)?(?:2|ii)\b/i,/helix (?:1|i)\b/i,/helix (?:2|ii)\b/i,/hofstede s?1\b/i,/hofstede s?2\b/i,/impact (?:1|i)\b/i,/impact (?:2|ii)\b/i,/klein s?1\b/i,/klein s?2\b/i,/lancet (?:mh ?)?1\b/i,/lancet (?:mh ?)?2\b/i,/\bpitman\b/i,/\bhy[uū]n (?:mining|laser)/i];
  const all=new Set();
  for(const z of list||[]){
   const text=String(z?.name||'').replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();
   const id=patterns.findIndex(re=>re.test(text));if(id>=0)all.add(id)
  }
  return [...all]
 }
 return {match,heads,headCN,patches,patchCN,modules,preset,valid,record,integer};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MiningCore;
