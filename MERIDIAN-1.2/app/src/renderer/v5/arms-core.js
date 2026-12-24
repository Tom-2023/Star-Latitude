// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// No command or game bridge. Each device keeps its own per-ship hangar.
const SLArms=(()=>{
 const data=typeof SLArmData!=='undefined'?SLArmData:require('./arms-data.js');
 const {guns,ships}=data;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 // Editions without an independent factory record explicitly show the base fit.
 const baseFits={argomolecarbonedition:'mole',argomoletalusedition:'mole',carrackwc8x:'carrack',carrackexpeditionwc8x:'carrackexpedition',f8clightningexecutiveedition:'f8clightning',mustangalphavindicator:'mustangalpha',noxkue:'nox'};
 const resolve=m=>{
  const key=m?.ship?.id||m?.id;
  if(own(ships,key))return ships[key];
  const base=m?.base||m?.ship?.base;
  return own(ships,base)?ships[base]:own(baseFits,key)&&own(ships,baseFits[key])?ships[baseFits[key]]:null
 };
 const standard=Object.keys(guns);
 const fold=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const names={energy:['能量 激光','Energy'],physical:['动能 实弹','Ballistic'],distortion:['畸变 失真','Distortion']};
 const types={gatling:['加特林','Gatling'],rail:['磁轨炮','Mass driver'],cannon:['加农炮','Cannon'],plasma:['等离子炮','Plasma'],tachyon:['快子炮','Tachyon'],scatter:['霰弹炮','Scattergun'],flak:['高爆炮','Flak'],repeater:['速射炮','Repeater'],beam:['光束炮','Beam']};
 const desc=(g,en)=>{
  const d=names[g?.damage],t=types[g?.type];if(!d||!t)return '';
  return en?d[1]+' '+t[1]:(g.damage==='physical'?'实弹':g.damage==='energy'?(g.type==='plasma'||g.type==='tachyon'?'':'激光'):'畸变')+t[0]
 };
 const index=new Map(standard.map(k=>{
  const g=guns[k],initials=g.name.split(/[^a-z0-9]+/i).filter(Boolean).map(s=>s[0]).join('');
  return [k,fold([g.name,g.zh,desc(g,false),g.key,initials,k,...(names[g.damage]||[]),...(types[g.type]||[]),'S'+g.size].join(' '))]
 }));
 const compatible=(slot,key)=>{
  if(!slot||typeof key!=='string'||!own(guns,key)||(guns[key].size!==slot.size&&guns[key].size!==slot.maxSize))return false;
  if(key===slot.stock)return true;
  if(slot.pool==='locked')return false;
  if(slot.pool==='idrisNose')return slot.size===10&&(key==='klwemassdrivers10'||key==='hrstexodus10idris');
  if(slot.pool==='idris7')return false; // T-kit turret is an assembly, not a direct swap.
  return slot.pool===guns[key].pool
 };
 const list=(slot,term='',order='name',damage='')=>{
  const query=slot?.pool==='idrisNose'?String(term).replace(/\b([mk])\s*(炮|套件)/ig,'$1$2').replace(/^\s*([mk])\s*$/i,'$1炮'):term;
  const t=String(query).trim().split(/\s+/).map(fold).filter(Boolean);
  return standard.filter(id=>compatible(slot,id)&&(!damage||guns[id].damage===damage)&&t.every(token=>index.get(id).includes(token))).sort((a,b)=>{
   if(order==='dps'&&guns[b].dps!==guns[a].dps)return (guns[b].dps??-1)-(guns[a].dps??-1);
   return guns[a].name.localeCompare(guns[b].name,'en',{numeric:true,ignorePunctuation:true})
  })
 };
 // Use the same ID and colour in the deck, profile, plan and individual barrel inspector.
 const tone=code=>{
  const base={M:0,R:2,P:4,D:6}[code[0]]||0;
  const n=parseInt(code.slice(1),10)-1;
  const fixed=['#ffbd67','#87e8ff','#b9a0ff','#78f1c1','#ff91a4','#e3eb8e','#9eaed3','#bddded'];
  if(n<2)return fixed[base+n]||fixed[0];
  const seed={M:6,R:198,P:325,D:152}[code[0]]||50;
  return 'hsl('+((seed+137*n)%360)+' 84% 75%)'
 };
 const where={left:['左舷','Port'],right:['右舷','Stbd'],upper:['上','Upper'],lower:['下','Lower'],nose:['机首','Nose'],wing:['翼','Wing'],center:['中央','Centre'],top:['上','Upper'],bottom:['下','Lower'],front:['前','Fore'],rear:['后','Aft'],aft:['后','Aft'],tail:['尾','Tail'],side:['侧','Side'],back:['后','Aft'],mid:['中段','Mid'],assault:['突击','Assault'],inner:['内','Inner'],outer:['外','Outer'],spinal:['背部','Dorsal'],body:['机身','Body'],tip:['尖','Tip'],chin:['颏部','Chin'],sponson:['舷侧','Sponson'],engine:['引擎','Engine'],interior:['舱内','Internal']};
 const calls={M:['有人炮塔','Manned'],R:['遥控炮塔','Remote'],P:['机炮','Guns'],D:['点防御','PDC']};
 function station(t,en=false,short=false){
  let parts=t.where.split('_').filter(k=>where[k]);
  if(!en)parts=[...parts.filter(w=>w==='left'||w==='right'),...parts.filter(w=>w!=='left'&&w!=='right')];
  const name=parts.map(k=>where[k][+en]).join(en?' ':'');
  const role=calls[t.code[0]][+en];
  if(short&&name)return name;
  if(!en&&t.code[0]==='M'&&t.guns.some(b=>b.size===8))return t.where==='top'?'上层主炮塔':'下层主炮塔';
  if(!en)return name?role+' · '+name:role;
  return name+(name?' ':'')+role
 }
 function link(m,i,room,d){
  const arm=resolve(m);if(!arm)return '';
  const kind=room.kind||room.k;
  const y=d.pois?.[room.k]?.[1]||0,x=room.depth||0,port=y>0,side=port?'left':'right';
  const pick=(type,desc)=>arm.places.find(p=>p.code[0]===type&&p.where===desc)?.code||'';
  if(m.base==='perseus')return ({mUp:pick('M','top'),mDown:pick('M','bottom'),copilot:pick('R','top'),seatG:pick('R','bottom')})[kind]||'';
  if(m.base==='galaxy')return ({controlP:pick('R','left'),controlS:pick('R','right'),control:i===0?pick('R','front'):''})[kind]||'';
  if(m.base==='polaris'){
   if(kind==='turret'&&i===2)return pick('M','lower_front');
   if(kind==='gunLift'&&i===3)return pick('M','top_'+side)
  }
  if(['railen','tyilui'].includes(m.base)&&kind==='turret')return pick('M',side);
  if(m.base.startsWith('ironclad')&&i===1&&kind==='turret')return pick('M',side);
  if(['idrism','idrisp'].includes(m.base)&&kind==='turret'){
   if(i===1&&y)return pick('M',side+'_lower');
   if(i===5&&x<160)return pick('M','front');
   if(i===5&&x>890)return pick('M','rear_tail');
   if(i===5&&Math.abs(x-309)<25&&y)return pick('R','front_'+side);
   if(i===6&&y&&x>=500&&x<610)return pick('M',side);
   if(i===6&&y&&x>655&&x<735)return pick('M','rear_upper_'+side)
  }
  if(m.base==='hammerhead'&&kind==='turret'){
   if(Math.abs(y)>140)return pick('M','side_'+(x<300?'front':'back')+'_'+side);
   if(!y&&x>830)return pick('M','rear');
   if(!y&&x>445&&x<530)return pick('M','top')
  }
  // A portal or hall is not an additional gun position.
  if(kind==='turret'&&m.base==='890jump')return pick('M',i===0?'lower':'upper');
  if(kind==='turret'&&m.base.startsWith('carrack'))return pick('M',i===1?'back_rear':side);
  if(kind==='station'&&m.base.startsWith('valkyrie'))return pick('R','wing_'+side);
  if(kind==='turret'&&m.base.startsWith('starfarer'))return pick('M',x<500?'front':'rear_'+side);
  if(kind==='turret'&&m.base==='caterpillar')return pick('M','bottom');
  if(kind==='turret'&&m.base==='corsair')return pick('M',y>105?'left':'right');
  if(kind==='turret'&&m.base==='cutlasssteel')return pick('M','');
  if(kind==='turret'&&m.base==='liberator')return pick('M','');
  if(kind==='turret'&&m.base==='starlancertac')return pick('M',side);
  if(kind==='station'&&m.base==='reclaimer')return pick('M','');
  if(kind==='turret'&&m.base==='retaliator'){
   const sidePos=port?-1:1;
   const point=arm.places.find(t=>t.code[0]==='M'&&t.pos&&(Math.abs(y)>25?Math.sign(t.pos[1]-50)===sidePos:t.pos[1]===50&&Math.abs(t.pos[0]-x/10)<6));
   return point?.code||''
  }
  if(kind==='turret'&&m.base==='redeemer'){
   if(!i)return pick('R','front');
   return x>425?pick('R','rear'):pick('M',x<275?'front':'rear')
  }
  if(kind==='turret'&&m.base==='ironcladassault'&&i===0)return pick('M','bottom');
  if(kind==='gunLift'&&m.base==='hammerhead')return pick('M',x>800?'rear':'top');
  if(['turret','station','gunLift','control','remote'].includes(kind)){
   const pool=arm.places.filter(t=>/[MR]/.test(t.code[0]));
   if(pool.length===1)return pool[0].code
  }
  return ''
 }
 function decorate(m,i,d){
  if(!d||!resolve(m))return d;
  for(const r of d.rooms){
   if(r.cls!=='amber'&&r.kind!=='gunLift'&&r.kind!=='copilot')continue;
   const code=link(m,i,r,d);
   if(!code)continue;
   r.arm=code;r.tint=tone(code);
   if(!r.kind)continue;
   r.zh=code+' '+r.zh;r.en=code+' '+r.en;
   if(r.rank<91)r.rank=91
  }
  return d
 }
 const signature=(p,n)=>[p.code,p.where,p.pos?.join(','),n,p.guns[n].stock||'',p.guns[n].size].join('|');
 const keyFor=id=>'sl.armory.v1.'+id;
 const clean=s=>Array.from(String(s||'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()).slice(0,34).join('');
 function open(model,storage){
  const ref=resolve(model),id=model?.ship?.id||model?.id;
  if(!ref||!id)return null;
  const valid=new Map();
  for(const p of ref.places)p.guns.forEach((slot,i)=>valid.set(signature(p,i),slot));
  const key=keyFor(id);
  let serial=0,ok=true,skipped=0,active=1,book=[];
  try{
   if(storage===undefined)storage=globalThis.localStorage;
   const saved=JSON.parse(storage?.getItem(key)||'null');
   if(Array.isArray(saved?.book)){
    for(const r of saved.book.slice(0,100)){
     if(!Number.isSafeInteger(r?.id)||r.id<1||r.id>99999999||book.some(e=>e.id===r.id))continue;
     const fits={};
     if(r.fits&&typeof r.fits==='object'){
      for(const [sig,k] of Object.entries(r.fits)){
       if(valid.has(sig)&&compatible(valid.get(sig),k))fits[sig]=k;
       else skipped++
      }
     }
     book.push({id:r.id,name:clean(r.name),fits});serial=Math.max(serial,r.id)
    }
    active=book.some(p=>p.id===saved.active)?saved.active:book[0]?.id||1
   }
  }catch{ok=false}
  if(!book.length){book=[{id:1,name:'',fits:{}}];serial=1}
  const current=()=>book.find(p=>p.id===active);
  const save=()=>{
   try{storage.setItem(key,JSON.stringify({schema:1,build:data.build,active,book}));ok=true}catch{ok=false}
   return true
  };
  const read=(p,i)=>current().fits[signature(p,i)]||p.guns[i].stock||null;
  const update=(p,i,k,all=false)=>{
   if(!ref.places.includes(p)||!Number.isInteger(i)||!p.guns[i]||k!==null&&!compatible(p.guns[i],k))return false;
   const a=p.guns[i],dst=current().fits;
   p.guns.forEach((b,j)=>{
    if(j!==i&&!(all&&a.size===b.size&&a.maxSize===b.maxSize&&a.pool===b.pool&&a.stock===b.stock))return;
    const sig=signature(p,j);
    if(k===null||k===b.stock)delete dst[sig];
    else if(compatible(b,k))dst[sig]=k
   });
   return save()
  };
  const choose=n=>{if(!book.some(p=>p.id===n))return false;active=n;return save()};
  const write=(value,clone)=>{
   const name=clean(value);
   if(!name||book.some(p=>(clone||p.id!==active)&&p.name.toLowerCase()===name.toLowerCase()))return false;
   if(clone){
    if(book.length>=100)return false;
    book.push({id:++serial,name,fits:{...current().fits}});active=serial
   }else current().name=name;
   return save()
  };
  return {ref,read,update,choose,write,current,get book(){return book},get saved(){return ok},get skipped(){return skipped},
   reset(){current().fits={};return save()},
   drop(confirmedLast=false){
    if(book.length===1&&(!confirmedLast||(!current().name&&!Object.keys(current().fits).length)))return false;
    const next=book.filter(b=>b.id!==active);
    // The empty slot is a local editing canvas, not another persisted preset.
    try{
     const fresh=storage.getItem(key);
     if(!fresh)return false;
     {
      const entry=JSON.parse(fresh);
      if(entry.active!==active||JSON.stringify(entry.book)!==JSON.stringify(book))return false;
     }
     const serialized=next.length?JSON.stringify({schema:1,build:data.build,active:next[0].id,book:next}):null;
     if(serialized===null&&storage.removeItem){
      storage.removeItem(key);
      if(storage.getItem(key)!=null)return false
     }else{
      const value=serialized||JSON.stringify({schema:1,build:data.build,book:[]});
      storage.setItem(key,value);
      if(storage.getItem(key)!==value)return false
     }
    }catch{ok=false;return false}
    book=next.length?next:[{id:1,name:'',fits:{}}];active=book[0].id;ok=true;return true
   }}
 }
 return {data,guns,compatible,list,tone,resolve,station,desc,decorate,open,keyFor}
})();
if(typeof module!=='undefined')module.exports=SLArms;
