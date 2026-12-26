// Star Latitude · offline-first station lookup. UEX Corp prices and dates are community observations.
'use strict';
window.SLStationMarket=(()=>{
 const types=[['ships','购船','Ships'],['rent','租船','Rental'],['arms','武器','Weapons'],['ammo','弹药','Ammo'],['parts','配件','Parts'],['buy','买货','Buy goods'],['sell','卖货','Sell goods'],['more','其他','Other']];
 // Only explicitly reported exterior elevators. A generic freight terminal is not sufficient.
 const lifts=new Map([
  ...['Seraphim Station','Everus Harbor','Baijini Point','Port Tressler'].map(n=>['stanton/'+n,true]),
  ...['Ruin Station','Checkmate','Orbituary','Stanton Gateway','Nyx Gateway','Gaslight'].map(n=>['pyro/'+n,true]),
  ...['Starlight Service Station','Dudley & Daughters','Patch City','Endgame',"Rod's Fuel 'N Supplies"].map(n=>['pyro/'+n,false])
 ]);
 const has=(s,n)=>typeof SLStationStock!=='undefined'&&Object.hasOwn(SLStationStock.sites,s+'/'+n);
// The bundled index stays immutable. Online cargo rows are scoped to this system/site.
// Source https://uexcorp.space/api/documentation/ . Service flags and shop dates are independent.
 const intro={
  'stanton/Grim HEX':['耶拉环带里的旧矿工居所，现为法外之地。','An old miners’ habitat in Yela’s ring, now an outlaw haven.'],
  'nyx/Levski':['列夫斯基建在德拉玛小行星的旧矿井里，深井是进站时的地标。','Built into Delamar, Levski sits around a deep former mine.'],
  'stanton/Seraphim Station':['十字军上空的轨道站，往返奥里森时可在这里中转。','Crusader’s orbital station, a stop on the way to Orison.'],
  'stanton/Orison':['十字军云层中的浮空城，轨道站是炽天使。','A city in the clouds of Crusader, below Seraphim Station.'],
  'stanton/Area18':['弧光星的城市着陆区，近轨可转拜基尼空间站。','ArcCorp’s urban landing zone, below Baijini Point.'],
  'stanton/Lorville':['赫斯顿的工业城市，轨道中转站是埃弗勒斯空间站。','Hurston’s industrial city, below Everus Harbor.'],
  'stanton/New Babbage':['微科星的地表城市，轨道中转站是特雷斯勒空间站。','A city on microTech, below Port Tressler.']
 };
 function information(key,stock,shops,z){
  const locations=new Set(),summary=[]
  for(const [k,cn,en] of types){
   const rows=stock[k]
   if(!rows?.length)continue
   for(const r of rows)if(shops[r[1]])locations.add(shops[r[1]])
   if(!['more','sell','buy'].includes(k))summary.push(z(cn,en))
  }
  return {description:intro[key]?z(...intro[key]):'',locations,summary}
 }
 function cargo(site,key){
  if(!site||site.key!==key||!Array.isArray(site.rows)||!site.rows.length)return null;
  const items={buy:[],sell:[]}
  for(const row of site.rows){
   if(!Array.isArray(row)||row.length!==6)return null
   const [mode,name,shop,price,time,qty]=row;
   if(!['buy','sell'].includes(mode)||typeof name!=='string'||typeof shop!=='string'||!Number.isFinite(price)||!(price>0)||!Number.isSafeInteger(time)||time<=0||time>8640000000000)return null
   items[mode].push({en:name,cn:'',shop,price,day:Math.floor(time/86400),qty})
  }
  for(const group of Object.values(items))group.sort((a,b)=>a.en.localeCompare(b.en,'en')||a.shop.localeCompare(b.shop,'en'))
  return items;
 }
 function mount(root,s,n,{item,button,bilingual:z}){
  if(!has(s,n))return false;
  const key=s+'/'+n,{sites,shops,products}=SLStationStock,stock=sites[key],english=!!window.StarDisplay?.en;
  const copy=(zh,en)=>english?en:z(zh,en)
  // Only enrich the presentation. IDs, source shop paths and quote rows stay unchanged.
  const lexicon=window.SLStationZh,shopNames=new Map(),searchNames=new Map(),labels=new Map()
  function shopName(shop){
   if(!shopNames.has(shop)){
    const cn=lexicon?.shop(shop)
    shopNames.set(shop,z(cn,shop))
    searchNames.set(shop,[cn,shop].filter(Boolean).join(' / ').toLowerCase())
   }
   return shopNames.get(shop)
  }
  function matchesShop(shop,q){
   if(!searchNames.has(shop))shopName(shop)
   return searchNames.get(shop).includes(q)
  }
  function productName({en,cn}){return lexicon?.product(en,cn||labels.get(en))||cn||labels.get(en)}
  const lift=lifts.get(key),box=item('div',root,'stock-sheet');
  const {description,locations,summary}=information(key,stock,shops,copy)
  if(description)item('p',box,'stock-description',description);
  const about=item('details',box,'stock-about')
  item('summary',about,'',copy('商店','Shops')+' × '+locations.size+' · '+(lift===undefined?copy('外部货梯待核','Ext. lift unknown'):lift?copy('有外部货梯','Ext. lift available'):copy('无外部货梯','No ext. lift')))
  if(summary.length)item('small',about,'atlas-fine',summary.join(' · '))
  for(const shop of locations)button(about,'nav-row',shopName(shop),()=>{
   const selected=types.find(([k])=>rows(k).some(r=>r.shop===shop))
   if(!selected)return
   type.value=selected[0];input.value=shopName(shop);about.open=false;show()
  })
  item('small',about,'atlas-fine',z('商店与报价来自 UEX Corp · 货梯为玩家记录','Shops and quotes from UEX Corp · lifts reported by players'))
  const fields=item('div',box,'stock-pick'),type=item('select',fields),input=item('input',fields);
  type.setAttribute('aria-label',z('商品类别','Category'));
  input.type='search';input.maxLength=256;input.placeholder=copy('搜索','Search');input.setAttribute('aria-label',copy('商品或店名','Item or shop'));input.title=input.getAttribute('aria-label');
  const toolbar=item('div',box,'stock-refresh'),stamp=item('small',toolbar,'atlas-fine')
  stamp.setAttribute('aria-live','polite')
  const refresh=typeof window.monitor?.stationQuotes==='function'?button(toolbar,'atlas-action','↻ '+copy('更新货价','Refresh'),()=>load(true)):null
  const note=item('small',box,'atlas-fine'),list=item('div',box,'stock-items');
  const local={}
  for(const [k] of types)local[k]=(stock[k]||[]).map(([id,j,price,day,qty])=>{
   const [en,cn]=products[id]
   if((k==='buy'||k==='sell')&&cn)labels.set(en,cn)
   // A ship and a handheld item may have identical UEX names. Index aliases
   // strictly within the ship and rental categories, never parts or weapons.
   const vessel=(k==='ships'||k==='rent')&&typeof DeckIndex!=='undefined'&&DeckIndex.identify(cn)
   const terms=vessel?[vessel.name,cn,...(vessel.aliases||[])].map(DeckIndex.clean):null
   return {en,cn,price,day,qty,shop:shops[j],terms}
  })
  let active=null,revision=0
  function rows(k){return active?.[k]??local[k]??[]}
  function options(){
   const previous=type.value
   type.replaceChildren()
   for(const [k,cn,en] of types){
    const count=rows(k).length,option=item('option',type,'',copy(cn,english?en:({buy:'Buy',sell:'Sell'}[k]||en))+' ('+count+')');
    option.value=k;option.disabled=!count;
   }
   type.value=rows(previous).length?previous:types.find(([k])=>rows(k).length)?.[0]||'';
  }
  function show(){
   const k=type.value,q=input.value.trim().toLowerCase(),bulk=k==='buy'||k==='sell';
   const term=q&&(k==='ships'||k==='rent')&&typeof DeckIndex!=='undefined'&&DeckIndex.clean(q)
   const data=rows(k).filter(row=>!q||row.en.toLowerCase().includes(q)||productName(row)?.toLowerCase().includes(q)||matchesShop(row.shop,q)||
    (term&&row.terms?.some(name=>name.includes(term))));
   list.replaceChildren();
   note.textContent='UEX Corp · '+(active&&bulk?copy('社区报价','Reports'):copy('内置报价','Bundled'))+' · '+copy('单价','Unit')+' aUEC'+(bulk?' / SCU':'')+' · '+data.length;
   if(!data.length)item('p',list,'',z('没有匹配的记录','No matching reports'));
   let i=0;
   function batch(){
    for(const end=Math.min(i+18,data.length);i<end;i++){
     const {en,shop,price,day,qty}=data[i],tile=item('div',list,'atlas-quote');
     item('b',tile,'',z(productName(data[i]),en));item('strong',tile,'',price.toLocaleString('en-US',{maximumFractionDigits:4}));
     item('small',tile,'',[shopName(shop),day>0?new Date(day*86400000).toISOString().slice(0,10):'',qty>0?copy('记录库存','Reported stock')+' '+qty+' SCU':''].filter(Boolean).join(' · '));
    }
    if(i<data.length){const more=button(list,'nav-row',z('更多记录','More')+' · '+i+' / '+data.length,()=>{more.remove();batch()})}
   }
   batch();
  }
  const localStamp=t=>new Date(t).toLocaleString(english?'en-GB':'zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  async function load(force){
   const call=++revision
   if(force){refresh.disabled=true;stamp.textContent=copy('正在更新货价…','Updating cargo…')}
   let value
   try{value=await window.monitor.stationQuotes(key,force)}catch{}
   if(call!==revision||!root.contains(box))return
   refresh.disabled=false
   if(value?.key!==key){
    if(force)stamp.textContent=copy('暂时无法更新 · 保留原报价','Unavailable · prices retained')
    return
   }
   const data=cargo(value,key)
   if(data){
    const previous=type.value
    active=data
    options()
    if(type.value!==previous||type.value==='buy'||type.value==='sell')show()
   }
   if(value.demo){
    refresh.disabled=true
    stamp.textContent=copy('演示模式 · 仅查本地','Demo · local data')
    return
   }
   const status=value.failed?copy('更新失败','Sync failed'):value.stale?copy('已过期','Expired'):copy('上次更新','Last sync')
   stamp.textContent=data?status+' '+localStamp(value.updated):value.failed?copy('更新失败 · 内置报价','Sync failed · bundled'):value.updated?copy('本站暂无货价 · 内置报价','No cargo reports · bundled'):copy('内置 · 非实时库存','Past reports')
   stamp.title=copy('每 30 分钟可更新一次货物报价。商品下方为实际报送日期，库存可能已变动。舰船和配件查询使用内置记录。','Cargo refreshes at most every 30 minutes. Each row shows its report date. Stock may change. Ships and equipment use bundled data.')
   stamp.classList.toggle('is-old',!!(value.failed||data&&value.stale))
  }
  type.onchange=input.oninput=show
  options();show()
  if(refresh)load(false)
  else toolbar.remove()
  return true;
 }
 return {has,mount};
})();
