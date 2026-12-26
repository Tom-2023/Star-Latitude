// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Only four fixed, public HTML pages. No game state, credentials, redirects, cookies
// or untrusted code. Keep the previously checked data on every kind of failure.
const fs=require('node:fs'),path=require('node:path');
const ore=require('./ore-reference.cjs');
const heads=['arbor-mh1','arbor-mh2','helix-1','helix-2','hofstede-s1','hofstede-s2','impact-1','impact-2','klein-s1','klein-s2','lancet-mh1','lancet-mh2','pitman','hyun-laser'];
const passives=['rieger','rieger-c2','rieger-c3','focus-i','focus-ii','focus-iii','torrent-i','torrent-ii','torrent-iii','vaux-c1','vaux-c2','vaux-c3','fltr','fltr-l','fltr-xl','xtr','xtr-l','xtr-xl'];
const more=['brandt','clearcut','forel','lifeline','optimum','rime','stampede','torpid','deluge','overrun'];
const patches=['sabir','boremax','stalwart','waveshift','optimax','okunis'];
let file,current=null,pending,next=0;
const interval=8*3600000;
function valid(x){
 const ranges=(a,ks)=>Array.isArray(a)&&a.length===ks.length&&ks.every(([lo,hi],i)=>Number.isFinite(a[i])&&a[i]>=lo&&a[i]<=hi);
 const check=(a,n,k)=>Array.isArray(a)&&a.length===n&&a.every(r=>ranges(r,k));
 return ore.valid(x?.ore)&&x?.version==='5.0'&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=Date.now()+86400000&&
  (x.hosts===undefined||ore.validHosts(x.hosts))&&
  (x.signatures===undefined?x.signaturesAt===undefined:ore.validSignals(x.signatures)&&Number.isSafeInteger(x.signaturesAt)&&x.signaturesAt>0&&x.signaturesAt<=x.at)&&
  check(x.heads,heads.length,[[50,25000],[-99,99],[0,4],[-99,200]])&&x.heads.every(h=>Number.isInteger(h[2]))&&
  (x.partResistance===undefined||ranges(x.partResistance,Array.from({length:30},()=>[-99,200])))&&
  (x.extraPower===undefined||ranges(x.extraPower,more.map(()=>[-99,200])))&&
  check(x.passive,passives.length,[[-99,200],[-99,300]])&&check(x.patches,patches.length,[[-99,99],[-99,200],[-99,300]])&&ranges(x.surge,[[1,200],[-99,0],[0,200],[1,180],[1,25]]);
}
function clean(x){if(!valid(x))return null;return {version:x.version,at:x.at,ore:x.ore,hosts:x.hosts,signatures:x.signatures,signaturesAt:x.signaturesAt,passive:x.passive,heads:x.heads,extraPower:x.extraPower,partResistance:x.partResistance,patches:x.patches,surge:x.surge}}
function parse(headPage,modPage,orePage){
 function cards(src,kind,banner){
  const flat=t=>t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  if(!flat(src.split('</main>')[0]).includes(banner+' PATCH 5.0 '))throw Error('Version mismatch');
  const out={};
  for(const section of src.split('</a>')){
   const a=section.slice(section.lastIndexOf('<a ')),id=/href="\/data\/([a-z-]+)\/([a-z0-9-]+)"/.exec(a);
   if(id&&id[1]===kind)out[id[2]]=flat(a);
  }
  return out;
 }
 const a=cards(headPage,'mining-heads','HARDWARE DATABASE'),b=cards(modPage,'gadgets','CONSUMABLE TELEMETRY');
 const read=(line,re)=>{const hit=re.exec(line);if(!hit)throw Error('Missing stat');return Number(hit[1].replaceAll(',',''))};
 const field=(line,label,required=false)=>required||line.includes(label)?read(line,new RegExp(label+' ([+-]?[0-9.]+)\\s*%')):0;
 const stat=(l,stat)=>field(l,stat,true);
 const hosts={};
 const z={version:'5.0',at:Date.now(),ore:ore.parse(orePage,hosts),hosts,
  heads:heads.map(id=>{const l=a[id];return [read(l,/MAX POWER ([0-9,]+) W/),stat(l,'RESISTANCE'),read(l,/MODULE SLOTS (\d+) Slot/),stat(l,'GREEN ZONE')]}),
  passive:passives.map(id=>{if(!b[id])throw Error('Missing module');return [field(b[id],'POWER BOOST'),field(b[id],'GREEN ZONE')]}),
  partResistance:[0,stat(b.surge,'RESISTANCE'),...[...passives,...more].map(id=>field(b[id],'RESISTANCE',['brandt','forel','lifeline','rime','deluge','overrun'].includes(id)))],
  extraPower:more.map((id,k)=>{
   const l=b[id];if(!l||!l.includes(k<8?'Active Consumable':'Passive Sub-Item'))throw Error('Module type changed');
   return field(l,'POWER BOOST',![2,3,7].includes(k))
  }),
  patches:patches.map(id=>{const l=b[id];if(!l?.includes('Reusable'))throw Error('Missing gadget');return [field(l,'RESISTANCE'),field(l,'INSTABILITY'),field(l,'GREEN ZONE')]}),
  surge:[stat(b.surge,'POWER BOOST'),stat(b.surge,'RESISTANCE'),stat(b.surge,'INSTABILITY'),read(b.surge,/(\d+) seconds/),read(b.surge,/(\d+) charges/)]};
 if(!valid(z)||z.patches.some(a=>a.every(n=>n===0)))throw Error('Stat limits');
 return z;
}
function init(profile){
 if(file===path.join(profile,'mining-50.json'))return
 file=path.join(profile,'mining-50.json');
 current=null;next=0;
 try{if(fs.statSync(file).size<24576)current=clean(JSON.parse(fs.readFileSync(file,'utf8')))}catch{}
}
async function get(page){
 const r=await fetch('https://scminer.rocks/data/'+page,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
  headers:{'user-agent':'Star-Latitude (+https://github.com/Tom-2023/Star-Latitude)','accept':'text/html'},signal:AbortSignal.timeout(22000)});
 if(!r.ok||!r.headers.get('content-type')?.includes('text/html'))throw Error('Reference offline');
 let bytes=0,parts=[];
 for await(const c of r.body){bytes+=c.length;if(bytes>1800000)throw Error('Response oversized');parts.push(c)}
 return Buffer.concat(parts).toString('utf8')
}
async function update(){
 if(pending)return pending;
 if(!file||Date.now()<next)return null;
 next=Date.now()+8500;
 pending=(async()=>{
  try{
   const [pages,signals]=await Promise.all([
    Promise.all(['mining-heads','gadgets','ore-by-location'].map(get)),
    get('mineral-directory').then(ore.parseSignals).catch(()=>null)
   ]);
   const z=parse(...pages);
   if(signals){z.signatures=signals;z.signaturesAt=z.at}
   else if(current?.signatures){z.signatures=current.signatures;z.signaturesAt=current.signaturesAt}
   if(!valid(z))throw Error('Invalid reference data');
   fs.writeFileSync(file+'.tmp',JSON.stringify(z));fs.renameSync(file+'.tmp',file);current=z;return z;
  }catch{return null}finally{pending=null}
 })();
 return pending;
}
function nextCheck(now=Date.now()){
 return current&&(!current.extraPower||!current.partResistance||!current.hosts)?0:Math.max(0,(current?.at||0)+interval-now)
}
function duringSession(report=()=>{}){
 let timer=null,done=false;
 function schedule(ms){
  if(!done){timer=setTimeout(check,ms);timer.unref?.()}
 }
 async function check(){
  if(nextCheck()>0){schedule(nextCheck());return}
  const result=await update();
  report(!!result);
  schedule(result?nextCheck():interval)
 }
 schedule(Math.max(4500,nextCheck()));
 return ()=>{done=true;clearTimeout(timer)}
}
module.exports={init,duringSession,nextCheck,read:()=>current,update,parse,valid};
