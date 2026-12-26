// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// No command or game bridge. Each device keeps its own per-ship hangar.
const SLArms=(()=>{
 // Always keep the shipped equipment and player choices separate from the
 // numerical overlay. Existing lookup closures hold these per-renderer copies.
 const original=typeof SLArmData!=='undefined'?SLArmData:require('./arms-data.js');
 const data={...original,guns:Object.fromEntries(Object.entries(original.guns).map(([k,g])=>[k,{...g}]))};
 const {guns,ships}=data;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const buildNo=b=>typeof b==='string'&&/^\d{1,2}\.\d{1,2}\.\d{1,3}-LIVE\.[1-9]\d{6,9}$/.test(b)?Number(b.split('.').pop()):0;
 let state={build:data.build,cached:false,stamp:'',comparison:'unknown',updatedAt:0,gameBuild:0,error:false};
 let synced=null,pending=null;
 function apply(snapshot){
  if(!snapshot?.guns||!snapshot?.armor||typeof snapshot.stamp!=='string'||!/^\d{1,16}$/.test(snapshot.stamp))return false;
  const build=buildNo(snapshot.build);
  if(!build||build<buildNo(state.build)||Number(snapshot.stamp)<Number(state.stamp))return false;
  const game=Number.isSafeInteger(snapshot.gameBuild)&&snapshot.gameBuild>0?snapshot.gameBuild:0;
  const comp=game?(build<game?'older':build>game?'ahead':'match'):'unknown';
  const numeric=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>x===null||Number.isFinite(x)&&x>=0&&x<=1e8);
  const items=Object.keys(guns);
  if(items.some(k=>!own(snapshot.guns,k)||!numeric(snapshot.guns[k],5)||!(snapshot.guns[k][0]>0)))return false;
  if(Object.keys(original.armor||{}).some(k=>!own(snapshot.armor,k))||
    Object.values(snapshot.armor).some(a=>!numeric(a,8)||a.includes(null)))return false;
  const use=!game||comp==='match';
  for(const k of items){
   const g=guns[k],b=original.guns[k],q=snapshot.guns[k];
   g.dps=use?q[0]:b.dps;g.rpm=use?q[1]:b.rpm;g.speed=use?q[2]:b.speed
  }
  data.build=use?snapshot.build:original.build;
  synced=snapshot;
  state={build:snapshot.build,cached:!!snapshot.cached,stamp:snapshot.stamp,comparison:comp,gameBuild:game,
   updatedAt:Number.isSafeInteger(snapshot.updatedAt)&&snapshot.updatedAt>0&&snapshot.updatedAt<8640000000000000?snapshot.updatedAt:0,error:!!snapshot.error};
  return true
 }
 function refresh(){
  const api=typeof window!=='undefined'&&window.monitor;
  if(pending)return pending;
  if(!api?.armsCatalog)return Promise.resolve(false);
  pending=Promise.resolve().then(()=>api.armsCatalog(state.stamp)).then(view=>view?apply(view):false)
   .catch(()=>false).finally(()=>{pending=null});
  return pending
 }
 function armor(m){
  const id=m?.ship?.id||m?.id||'',base=m?.ship?.base||original.referenceBase?.[id]||m?.base;
  const table=synced?.armor||original.armor||{},key=own(table,id)?id:base;
  if(!own(table,key))return null;
  const [physical,energy,hp,critical,total,shield,physicalScale,energyScale]=table[key];
  return {id:key,base:key!==id,physical,energy,hp,critical,total,shield,physicalScale,energyScale}
 }
 const IDs=new WeakMap(Object.entries(guns).map(([key,g])=>[g,key]));
 function stats(key){
  if(key&&typeof key==='object')key=IDs.get(key);
  if(!key||!own(guns,key))return null;
  const b=original.guns[key];
  const [dps,rpm,speed,sustained,power]=synced?.guns?.[key]||[b.dps,b.rpm,b.speed,...(original.ballistics?.[key]||[])];
  return {dps,rpm,speed,sustained,power}
 }
 function reference(en=false,short=false){
  const tr=(z,e)=>en?e:z;
  const warn=state.comparison==='older'?tr('网页早于游戏','Older than game'):state.comparison==='ahead'?tr('网页新于游戏','Newer than game'):'';
  if(short)return 'CSG '+state.build.split('.').pop()+' · '+(state.error?tr('沿用旧值','Saved data'):warn||tr('参考','Reference'));
  const sync=state.cached?tr('已核对','Checked'):tr('本地快照','Bundled');
  const stamp=state.updatedAt?' · '+new Date(state.updatedAt).toLocaleDateString(en?'en-US':'zh-CN'):'';
  return 'CSG · Loadout Builder  /  '+state.build+'  /  '+sync+stamp+
   (state.gameBuild?'  /  '+tr('游戏 ','Game ')+state.gameBuild:'')+
   (state.error?' · '+tr('刷新失败，已保留上次资料','Refresh failed. Previous data retained.'):'')+
   (warn?' · '+warn+tr('，仅供比较。实机以游戏为准。',' · Compare only. Verify in game.'):
    state.gameBuild?tr(' · 游戏版号相符，仍以实机为准。',' · Build matches. Verify in game.'):tr(' · 未核对游戏版号，数据仅供参考。',' · Game build unknown. Reference only.'))
 }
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
 // Names are presentation only. Never change the stored mount key or the
 // exported coordinates when a component is renamed or a label is localized.
 function mountPlace(where,en){
  const bits=String(where||'').split('_').filter(Boolean);
  const port=bits.includes('left'),stbd=bits.includes('right');
  const side=port?(en?'Port':'左舷'):stbd?(en?'Stbd':'右舷'):'';
  const loc=bits.filter(w=>w!=='left'&&w!=='right').join('_');
  if(en){
   const locs={nose:'Nose',wing:'Wing',bottom:'Lower',top:'Upper',upper:'Upper',lower:'Lower',
    rear:'Aft',front:'Fore',wing_top:'Upper wing',wing_upper:'Upper wing',wing_upper_outer:'Upper outer wing',
    wing_lower:'Lower wing',wing_bottom:'Lower wing',wing_tip:'Wingtip',wing_outer:'Outer wing',
    spinal:'Dorsal',back_rear:'Aft',body:'Hull',tail:'Tail',chin:'Chin',center:'Centre',side:'Side',
    side_front:'Fore',side_back:'Aft',front_top:'Fore upper',rear_top:'Aft upper',rear_upper:'Aft upper',
    rear_tail:'Tail',interior:'Interior',assault:'Assault',inner:'Inner',outer:'Outer',rear_bottom:'Aft lower',
    lower_front:'Fore lower',mid:'Midships'};
   return [side,loc==='side'&&side?'':locs[loc]].filter(Boolean).join(' ')
  }
  const wing=port?'左翼':stbd?'右翼':'机翼';
  if(loc.startsWith('wing'))return wing+({wing_top:'上方',wing_upper:'上方',wing_upper_outer:'外上方',wing_lower:'下方',wing_bottom:'下方',wing_tip:'尖',wing_outer:'外侧'}[loc]||'');
  if(loc==='nose'&&side)return '机首'+(port?'左侧':'右侧');
  if(loc==='chin'&&side)return '机首'+(port?'左下方':'右下方');
  if((loc==='body'||loc==='side')&&side)return side;
  const rest={nose:'机首',bottom:'下方',lower:'下层',top:'上方',upper:'上层',rear:'后部',front:'前部',
   spinal:'舰背',back_rear:'尾部',body:'机身',tail:'尾部',chin:'机首下方',center:'中央',side:'侧面',
   side_front:'前部',side_back:'后部',front_top:'前上方',rear_top:'后上方',rear_upper:'后上方',rear_tail:'尾部',
   interior:'舱内',assault:'突击',inner:'内侧',outer:'外侧',rear_bottom:'后下方',lower_front:'前下方',mid:'中段'};
  return side+(rest[loc]||'')
 }
 const calls={M:['有人炮塔','Manned'],R:['遥控炮塔','Remote'],P:['机炮','Guns'],D:['点防御','PDC']};
 function station(t,en=false,short=false){
  const name=mountPlace(t.where,en),role=calls[t.code[0]][+en];
  if(!en&&t.code[0]==='M'&&t.guns.some(b=>b.size===8)&&['top','bottom'].includes(t.where))return t.where==='top'?'上层主炮塔':'下层主炮塔';
  if(short&&name)return name;
  if(!en)return name?role+' · '+name:role;
  return name+(name?' ':'')+role
 }
 function link(m,i,room,d){
  const arm=resolve(m);if(!arm)return '';
  const kind=room.kind||room.k;
  const y=d.pois?.[room.k]?.[1]||0,x=room.depth||0,port=y>0,side=port?'left':'right';
  const pick=(type,desc)=>arm.places.find(p=>p.code[0]===type&&p.where===desc)?.code||'';
  if(kind==='mUp'||kind==='mDown'){
   if(m.base==='mercury'||m.base.startsWith('valkyrie'))return pick('M',kind==='mUp'?'top':'bottom');
   if(m.base.startsWith('constellationmkiv'))return pick('M',kind==='mUp'?'upper':'lower')
  }
  // Resolve named access points by station, not by order in the deck list.
  if(m.base==='perseus'&&kind==='turret'&&room.k==='lower')return pick('M','bottom');
  if(m.base==='perseus'&&kind==='gunLift'&&room.k==='nose')return pick('M','top');
  if(m.base==='tiburon'){
   const where={foreP:'front_left',foreS:'front_right',sideP:'mid_left',sideS:'mid_right'}[room.k];
   if(where&&kind==='station')return pick('R',where);
   if(room.k==='tail'&&kind==='turret')return pick('M','rear');
   if(room.k==='beam'&&kind==='station')return pick('P','')
  }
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
  if((kind==='turret'||kind==='gunLift')&&m.base.startsWith('carrack'))return pick('M',i===1?'back_rear':side);
  if(kind==='station'&&m.base.startsWith('valkyrie'))return pick('R','wing_'+side);
  if(kind==='turret'&&m.base.startsWith('starfarer'))return pick('M',x<500?'front':'rear_'+side);
  if(m.base==='caterpillar')return kind==='mUp'?pick('M','top'):kind==='turret'?pick('M','bottom'):'';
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
       else {
        // Preserve the old, merged Centaurus S3 pair when an existing preset
        // is re-saved. Its two slots cannot identify one of eight real guns.
        if(id==='constellationmkvcentaurus'&&/^P5\|\|\|[01]\|klwelaserrepeaters3\|3$/.test(sig)&&compatible({size:3,pool:'standard'},k))fits[sig]=k
        skipped++
       }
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
 return {data,guns,armor,stats,reference,refresh,apply,get status(){return {...state}},compatible,list,tone,resolve,station,desc,decorate,open,keyFor}
})();
if(typeof module!=='undefined')module.exports=SLArms;
