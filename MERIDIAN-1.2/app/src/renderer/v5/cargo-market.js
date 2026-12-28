// Read-only trade comparison shared by phone and secondary display.
// Keep the bundled market and one complete host cache separate. A missing record
// in the current market must not silently fall back to an older local price.
'use strict'
;(function install(w){
 const systems={stanton:['斯坦顿','Stanton'],pyro:['派罗','Pyro'],nyx:['尼克斯','Nyx']}
 const systemNames={
  'Area18':['A18','18区','18區','弧光星','ArcCorp'],'Orison':['奥迪森','奥利森','十字军','Crusader'],
  'Lorville':['罗威尔市','洛维尔','洛维尔市','洛威尔','罗维尔','劳威尔','赫斯顿','Hurston'],'Ruin Station':['废墟站'],'Checkmate':['死局站','死星站','死星空间站'],
  'Levski':['列夫斯基站'],'New Babbage':['NB','微科','microTech'],'Baijini Point':['拜基尼站','白金尼'],
  'Port Tressler':['特港','特雷斯勒'],'Everus Harbor':['埃弗勒斯港'],
  'Seraphim Station':['赤天使','赤天使站','赤天使空间站','炽天使站','炽天使','Seraphim'],'Grim HEX':['格里姆海克斯','格里姆黑克斯','六角湾站']
 }
 const lookup=s=>s.trim().toLowerCase()
 function fromStock(stock,sites=null){
  const lex=w.SLStationZh
  const products=[],shops=[],places=[],rows=[],productIds=new Map(),shopIds=new Map(),bases=new Map(),terminals=new Map()
  const known=w.StationGuide?.records||[]
  const chart=typeof SLHaulRoutes!=='undefined'&&typeof SLHaulPlaces!=='undefined'?SLHaulRoutes.catalog(SLHaulPlaces):null
  for(const [key,entry]of Object.entries(stock.sites)){
   for(const kind of ['sell','buy']){
    for(const [i,j] of entry[kind]||[]){
     const [name,zh]=stock.products[i]
     bases.set(lookup(name),[i,zh])
     terminals.set(key+'|'+stock.shops[j],j)
    }
   }
  }
  const valid=s=>typeof s==='string'&&s.trim()&&s.length<=160&&!/[\u0000-\u001f\u007f]/.test(s)
  const entries=Object.entries(sites||stock.sites)
  if(entries.length>1000)return null
  for(const [key,entry]of entries){
   const [system,name,...extra]=key.split('/')
   if(!Object.hasOwn(systems,system)||!valid(name)||extra.length)return null
   const raw=sites?entry:['sell','buy'].flatMap(mode=>(entry[mode]||[]).map(([i,j,price,day,qty])=>
    [mode,stock.products[i][0],stock.shops[j],price,day*86400,qty??null]))
   if(!Array.isArray(raw)||raw.length>800)return null
   if(!raw.length)continue
   const pin=chart?.get(system,name),station=known.find(t=>t.system===system&&t.en===name)
   const zh=pin?.zh&&pin.zh!==name?pin.zh:station?.zh||lex?.shop(name)||name
   const i=places.push([system,name,zh,[...new Set([...(station?.terms||[]),...(pin?.words||[]),...(systemNames[name]||[])])]])-1
   const unique=new Set()
   for(const tuple of raw){
    if(!Array.isArray(tuple)||tuple.length!==6)return null
    const [mode,en,shop,price,time,qty]=tuple
    if(!['sell','buy'].includes(mode)||!valid(en)||!valid(shop)||!Number.isFinite(price)||price<=0||price>=1e11||
       !Number.isSafeInteger(time)||time<=0||time>8640000000000||qty!==null&&!(Number.isFinite(qty)&&qty>=0&&qty<1e8))return null
    const k=lookup(en),p=key+'|'+shop,which=mode+'|'+p+'|'+k
    if(unique.has(which))return null
    unique.add(which)
    if(!productIds.has(k)){
     const [pid,cn]=bases.get(k)||[stock.products.length+products.length,'']
     productIds.set(k,pid)
     products.push([pid,en,lex?.product(en,cn)||cn||en])
    }
    if(!shopIds.has(p)){
     // A terminal name can be reused in a second star system.
     const sid=terminals.get(p)??(stock.shops.length+shops.length)
     shopIds.set(p,sid)
     shops.push([sid,shop,lex?.shop(shop)||shop])
    }
    rows.push([productIds.get(k),i,shopIds.get(p),mode==='buy'?1:0,price,Math.floor(time/86400),qty])
    if(rows.length>50000)return null
   }
  }
  if(!rows.length)return null
  return marketSnapshot({products,shops,places,rows})
 }
function marketSnapshot(source){
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 const trimName=s=>s.trim().replace(/[\u201c\u201d]/g,'')
 const terminalTerms={'^admin':'管理处 行政 管理局','^tdd':'贸易发展部 贸易与发展部 贸易发展司 贸易与发展司 TDD','^cbd':'中央商务区 商务中心 CBD','^maintenance':'维修','^locker':'衣帽间','^microtech':'微科行星服务'}
 const terminalAliases=en=>Object.entries(terminalTerms).flatMap(([rx,words])=>new RegExp(rx,'i').test(en)?words.split(' '):[])
 const aliases=Object.assign(Object.create(null),{
  'aluminum':['Aluminium','Al','铝锭','铝制品','鋁'],'gold':['金','黄金','黃金','Au','金锭','金条','黄金锭'],
  'quantainium':['量子矿','量子金属','量子晶体','Quantanium','Quantainum','Quantinium','Quantanium refined','精炼量子矿','精炼量子'],
  'borase (ore)':['波射矿石','波射原矿','波射石原矿','波射石矿石','波射矿','Borase raw','raw borase','unrefined borase','原矿','Ore','Raw ore'],
  'borase':['波射','精炼波射石','精炼波射矿','Borase refined'],'laranite':['拉兰石','兰兰石'],'hephaestanite':['火神石商品'],
  'titanium':['钛金属','Ti'],'iron':['Fe','铁锭'],'copper':['Cu','铜锭'],'tungsten':['W','钨金属'],'diamond':['钻','鑽石'],
  'recycled material composite':['RMC','回收复合物','再生复合材料'],'construction materials':['CM','建材','建筑物资'],'medical supplies':['药品','医疗用品','医用物资'],
  'hydrogen':['Hydrogen gas','氢气','H2'],'hydrogen fuel':['氢油','氢燃料商品','Hydrogen propellant','Hydrogen Fuel cargo'],
  'quantum fuel':['QF','量子油','量子燃油','Quantum fuel cargo'],'hadanite':['哈达石','哈丹石'],'waste':['垃圾','废物']
 })
 const products=source.products.map(([id,en,zh])=>{
  const ore=/(?:\bore\)?$|^raw\b|\bunrefined\b)/i.test(en),fuel=/\bFuel$/i.test(en)
  const extra=ore?['原矿','Raw ore','Ore','矿石',zh.replace(/矿石$/,'原矿'),en.replace(/\s*\(Ore\)$/i,'')+' raw']:[]
  const keys=[zh,en,...(aliases[lookup(en)]||[]),...extra].map(norm),name=trimName(zh)
  return {id,en,zh:name,ore,fuel,keys,quotes:[]}
 })
 const places=source.places.map(([system,en,zh,terms],id)=>{
  return {system,id,en,zh,path:system+'/'+en,keys:[en,zh,...terms,...systems[system]].map(norm)}
 })
 const shops=source.shops.map(([id,en,zh])=>({id,en,zh,keys:[zh,en,...terminalAliases(en)].map(norm),quotes:[]}))
 const byId=list=>new Map(list.map(a=>[a.id,a]))
 const goods=byId(products),terminals=byId(shops)
 const rows=source.rows.map(([pid,i,sid,side,price,day,qty])=>{
  const product=goods.get(pid),shop=terminals.get(sid),place=places[i]
  if(!shop||!place||!product||shop.place&&shop.place!==place)throw Error('Malformed snapshot')
  if(!shop.place){shop.place=place;shop.keys.push(...place.keys);shop.keys.push(norm(shop.en.replace(/ - /g,' ')))}
  const row={product,shop,place,side,price,day,qty}
  product.quotes.push(row);shop.quotes.push(row);return row
 })
 const hasOreTerm=s=>/(原矿|原礦|矿石|礦石|未精炼|未提炼|ore$|^ore|^raw|raw$|unrefined)/i.test(s)||(/(?:黄金|金|铝|钛|钨|铁|铜|波射|波射石)矿$/.test(s)&&s!=='量子矿')
 function find(mode,query,system=''){
  const isShop=mode==='shop',q=norm(query),ore=!isShop&&hasOreTerm(q)
  const tokens=query.trim().split(/\s+/g).map(norm).filter(Boolean)
  let list=isShop?shops:products
  if(isShop&&system)list=list.filter(t=>t.place.system===system)
  if(ore)list=list.filter(t=>t.ore)
  const rank=entry=>{
   if(!q)return 6
   if(entry.keys.some(x=>x===q))return 0
   if(entry.keys.some(x=>x.startsWith(q)))return 1
   if(entry.keys.some(x=>x.includes(q)))return 2
   if(tokens.length>1&&tokens.every(t=>entry.keys.some(x=>x.includes(t))))return 3
   if(isShop){
    const text=entry.keys.join('|')
    for(const v of ['tdd','admin','cbd','管理处','管理部门','贸易发展司','贸易发展部']){
     if(q.includes(v)&&text.includes(v)&&text.includes(q.replace(v,'')))return 4
    }
   }
   return null
  }
  return {ore,list:list.map(t=>[rank(t),t]).filter(([n])=>n!=null).sort(([a,x],[b,y])=>a-b||x.en.localeCompare(y.en,'en')).map(([,t])=>t)}
 }
 const date=n=>new Date(n*86400000).toISOString().slice(0,10)
 const qtyValue=s=>{
  if(!/^\d{1,6}(?:[\.,]\d{1,3})?$/.test(String(s).trim()))return null
  const n=Number(String(s).replace(',','.'));return n>0&&n<=999999?n:null
 }
 function estimate(r,n){
  if(n===null||!(Number.isFinite(n)&&n>0)||r.side===1&&r.qty===0)return null
  const quantity=r.side===1&&r.qty!=null?Math.min(r.qty,n):n
  // Quantity is at most three decimal places. Keep multiplication integral.
  return {quantity,total:Math.round(quantity*1000)*r.price/1000,partial:quantity<n}
 }
 function select(target,side,system='',sort='price',availability=false,n=null){
  if(!target)return []
  const arr=target.quotes.filter(r=>r.side===side&&(!system||r.place.system===system)&&(!availability||side!==1||r.qty!=null&&r.qty>0&&r.qty>=(n||0)))
  const sign=side===1?1:-1
  return arr.sort((x,y)=>(sort==='latest'?y.day-x.day:sort==='quantity'?(y.qty??-1)-(x.qty??-1):0)
   ||sign*(x.price-y.price)*(sort==='reverse'?-1:1)||y.day-x.day||x.place.id-y.place.id||x.shop.id-y.shop.id||x.product.id-y.product.id)
 }
 return {systems,places,products,shops,goods,terminals,rows,norm,find,qtyValue,estimate,date,select}
}

 const template=`<svg aria-hidden="true" focusable="false" class="defs" xmlns="http://www.w3.org/2000/svg">
<symbol id="cm-i-box" viewBox="0 0 24 24"><path d="m3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v3"/></symbol>
<symbol id="cm-i-shop" viewBox="0 0 24 24"><path d="M3 10h18l-2-7H5ZM4.5 10v11h15V10M9 21v-7h6v7M7 10l1-7m9 7-1-7"/></symbol>
<symbol id="cm-i-planet" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M4.6 11C.8 14 .5 17 2 18s6.4.4 11-2S24 9 22 7c-1-1-3-.8-5-.2"/></symbol>
<symbol id="cm-i-search" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></symbol>
<symbol id="cm-i-arrow" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></symbol>
<symbol id="cm-i-close" viewBox="0 0 24 24"><path d="m6 6 12 12m0-12L6 18"/></symbol>
<symbol id="cm-i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.1v.4"/></symbol>
<symbol id="cm-i-back" viewBox="0 0 24 24"><path d="M21 12H3m7-7-7 7 7 7"/></symbol>
<symbol id="cm-i-sort" viewBox="0 0 24 24"><path d="M3 6h11M3 12h7m-7 6h4M18 5v14l-4-4m4 4 4-4"/></symbol>
</svg>
<div translate="no" class="shell">
 <div translate="no" class="top">
  <button translate="no" type="button" class="cm-back" id="cm-back"><svg class="icon"><use href="#cm-i-back"/></svg><span translate="no"></span></button>
  <strong translate="no" id="cm-heading"></strong>
  <button translate="no" type="button" id="cm-about"><svg class="icon"><use href="#cm-i-help"/></svg><span translate="no" id="cm-source-badge"></span></button>
  <select translate="no" id="cm-language" aria-label="界面语言 / Language"><option translate="no" value="zh">中文</option><option translate="no" value="en">EN</option><option translate="no" value="bi">双语</option></select>
  <button translate="no" type="button" id="cm-refresh"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4v6h-6m-10 10v-6h6M4 10a8 8 0 0 1 15-2M20 14a8 8 0 0 1-15 2"/></svg><span translate="no"></span></button>
 </div>
 <div translate="no" id="cm-update" role="status" hidden></div>
 <div translate="no" class="cm-main">
  <div translate="no" class="browse glass" id="cm-browser">
   <div translate="no" class="browse-head">
    <div translate="no" class="switch modes" id="cm-mode" role="group"><button translate="no" data-mode="product"></button><button translate="no" data-mode="shop"></button></div>
    <div translate="no" class="search"><svg class="icon"><use href="#cm-i-search"/></svg><span translate="no" id="cm-hint" aria-hidden="true"></span><input translate="no" enterkeyhint="search" type="search" autocomplete="off" spellcheck="false" id="cm-query" role="combobox" aria-controls="cm-options" aria-autocomplete="list"><button translate="no" id="cm-clear" hidden><svg class="icon"><use href="#cm-i-close"/></svg></button></div>
    <div translate="no" id="cm-samples"></div>
   </div>
   <div translate="no" id="cm-picker">
    <div translate="no" class="picker-bar"><b translate="no" id="cm-catalog"></b><span translate="no" id="cm-count"></span><button translate="no" id="cm-dismiss"><svg class="icon"><use href="#cm-i-close"/></svg></button></div>
    <div translate="no" id="cm-options" role="listbox"></div>
   </div>
  </div>
  <div translate="no" class="results">
   <div translate="no" class="glass summary">
    <div translate="no" class="toolbar">
      <div translate="no" class="switch sides" id="cm-side" role="group"><button translate="no" data-side="0"></button><button translate="no" data-side="1"></button></div>
      <label translate="no" class="quantity"><span translate="no" id="cm-qty-label"></span><input translate="no" id="cm-qty" type="text" inputmode="decimal" value="32" autocomplete="off" maxlength="12" aria-describedby="cm-notice"><b translate="no">SCU</b></label>
    </div>
    <div translate="no" id="cm-siblings" role="group" hidden></div>
    <div translate="no" id="cm-summary"></div>
    <div translate="no" id="cm-notice"></div>
   </div>
   <div translate="no" class="glass body">
    <div translate="no" class="filters">
     <b translate="no" id="cm-match" role="status" aria-live="polite"></b>
     <div translate="no" class="filters-controls">
      <label translate="no" class="selector"><svg class="icon"><use href="#cm-i-planet"/></svg><select translate="no" id="cm-system"></select></label>
      <label translate="no" class="selector"><svg class="icon"><use href="#cm-i-sort"/></svg><select translate="no" id="cm-order"></select></label>
     </div>
    </div>
    <div translate="no" id="cm-enough" hidden><label translate="no"><input translate="no" type="checkbox" id="cm-available"><span translate="no" id="cm-availability"></span></label></div>
    <div translate="no" id="cm-table" role="table">
     <div translate="no" id="cm-columns" class="line" role="row"></div>
     <div translate="no" id="cm-rows" role="rowgroup"></div>
    </div>
   </div>
  </div>
 </div>
 <div translate="no" class="cm-source"><span translate="no" id="cm-source"></span><span translate="no" id="cm-scope"></span></div>
</div>
<div translate="no" id="cm-receipt" role="status" aria-live="polite" hidden></div>
<div translate="no" id="cm-help" role="region" hidden>
 <div translate="no" class="help-title"><h2 translate="no" id="cm-help-title"></h2><button translate="no" id="cm-close"><svg class="icon"><use href="#cm-i-close"/></svg></button></div>
 <div translate="no" id="cm-help-copy"></div>
</div>`
 let active=null,local=null
 function close(){
  const old=active
  if(!old)return false
  active=null
  old.dispose()
  if(old.el.open)old.el.close()
  old.el.remove()
  if(old.trigger?.isConnected)old.trigger.focus?.({preventScroll:true})
  return true
 }
 function open({host,trigger,model,language}={}){
  if(active)return true
  if(typeof SLStationStock==='undefined'||!document.body)return false
  const bundled=local||(local=fromStock(SLStationStock))
  if(!bundled)return false
  const panel=document.createElement('dialog')
  panel.className='cm-market'
  panel.setAttribute('translate','no')
  panel.setAttribute('aria-labelledby','cm-heading')
  const owner=host?.nodeType===1?host:trigger?.parentElement
  const theme=owner?.closest('.cockpit,.sl-atlas,.hr-sheet,[data-maker]')||owner
  const maker=model?.code||model?.makerKey||theme?.dataset.maker||document.body.dataset.maker
  panel.dataset.maker=typeof maker==='string'?maker.toLowerCase():'default'
  if(theme){
   const css=getComputedStyle(theme)
   for(const name of theme.matches('.sl-atlas')?['--sl','--accent']:['--accent','--sl','--hc']){
    const value=css.getPropertyValue(name).trim()
    if(value&&CSS.supports('color',value)){panel.style.setProperty('--cm-native',value);break}
   }
  }
  panel.innerHTML=template
  document.body.append(panel)
  const pref=language||(window.StarDisplay?.en?'en':window.latitudePrefs?.language)
  const $=id=>panel.querySelector('#cm-'+id),qa=sel=>Array.from(panel.querySelectorAll(sel))
  const compact=matchMedia('(max-width:680px)')
  let db=bundled,stamp=0,busy=false,queued=false,reread=false,manual=false,failed=false,stale=false,autoMinutes=null,validUntil=0,retryAt=0,demo=!!window.mobileMode?.demo||document.body.dataset.mode==='demo'||model?.demo===true
  let choices=[],memory={product:'',shop:''},dates=''
  const bridge=typeof window.monitor?.stationQuotes==='function'
  const state={mode:'product',product:db.products.find(x=>x.en==='Gold')?.id,shop:db.shops.find(x=>x.en.startsWith('TDD'))?.id,lang:pref==='both'?'bi':pref==='en'?'en':'zh',side:0,order:'price',system:'',quantity:32,available:false,query:'',cursor:0}
 const icon=k=>'<svg aria-hidden="true" class="icon"><use href="#cm-i-'+k+'"/></svg>'
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:4}),num=n=>fmt.format(n)
 const L=(z,e)=>state.lang==='zh'?z:state.lang==='en'?e:z+' / '+e
 const B=(z,e)=>state.lang==='bi'?'<span translate="no">'+esc(z)+'</span><small translate="no" lang="en">'+esc(e)+'</small>':esc(L(z,e))
 const count=(n,z,e)=>L(n+' '+z,n+' '+e+(n===1?'':'s'))
 const label=x=>x.zh===x.en?x.en:L(x.zh,x.en)
 const names=x=>x.zh===x.en?esc(x.zh):B(x.zh,x.en)
 const kind=x=>x.ore?L('原矿','Raw ore'):x.fuel?L('燃料商品','Fuel cargo'):L('商品','Commodity')
 const target=()=>state.mode==='product'?db.goods.get(state.product):db.terminals.get(state.shop)
 const sys=place=>L(...db.systems[place.system])
 const query=()=>state.mode==='shop'
 const bySystem=(place,html=true)=>'<span translate="no" class="system '+place.system+'">'+(html?B(...db.systems[place.system]):esc(sys(place)))+'</span>'
 const shopShort=t=>{
  const en=t.en.replace(/\s+-\s+[^-]+(\s+\([^)]+\))?$/,'').replace('TDD - Trade and Development Division','TDD').replace('CBD - Central Business District','CBD')
  const zh=t.zh.split(' · ').slice(0,-1).join(' · ').replace('贸易 & 发展司','TDD 贸易发展司')
  if(t.en===t.place.en)return {zh:'当地交易终端',en:'Local terminal'}
  return {zh:zh||t.zh,en:/^Admin - /.test(t.en)?'Admin':/^(Maintenance Room|Locker Room) - /.test(t.en)?t.en.split(' - ')[0]:en}
 }
 const amount=(value,unit='')=>'<span translate="no" class="number'+(num(value).length>11?' big-number':'')+'">'+num(value).replace(/,/g,',<wbr>')+'</span>'+(unit?'<small translate="no" class="unit">'+unit+'</small>':'')
 const btn=(tag,k)=>'<button translate="no" type="button" data-act="'+k+'">'+esc(tag)+'</button>'
 const set=(id,content)=>{$(id).textContent=content}
 const aria=(id,txt)=>$(id).setAttribute('aria-label',txt)
 const pickerOpen=flag=>{$('browser').classList.toggle('open',flag);$('query').setAttribute('aria-expanded',String(flag||!compact.matches));if(flag&&compact.matches&&state.cursor>=0){const el=$('opt-'+state.cursor);if(el)$('options').scrollTop=Math.max(0,el.offsetTop)}}
 const issue=(s)=>'<span translate="no" class="caution">'+esc(s)+'</span>'
 const dateLabel=d=>'<time translate="no" datetime="'+db.date(d)+'">'+db.date(d)+'</time>'

 const timeLabel=value=>new Date(value).toLocaleString(state.lang==='en'?'en-GB':'zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
 const interval=()=>autoMinutes===0?L('仅手动更新','Manual updates'):autoMinutes===1440?L('每天自动更新','Daily updates'):
  autoMinutes>0?L('每 '+autoMinutes+' 分钟更新','Every '+autoMinutes+' min'):L('按电脑设置更新','Updates follow PC settings')
 let receiptTimer=0
 function receipt(text=''){
  clearTimeout(receiptTimer)
  set('receipt',text);$('receipt').hidden=!text
  if(text)receiptTimer=setTimeout(()=>{$('receipt').hidden=true},2300)
 }
 function sourceInfo(){
  const source=db===bundled?L('内置报价','Bundled'):L('社区报价','Reports')
  const last=stamp?timeLabel(stamp):''
  const warning=failed?L('更新失败 · 已保留报价','Update failed · quotes retained'):demo?L('演示 · 内置报价','Demo · bundled prices'):stale&&stamp?L('上次同步已超过 30 分钟','Last sync over 30 min ago'):''
  const details=warning
  $('refresh').disabled=(busy&&manual)||demo||!bridge
  $('refresh').setAttribute('aria-busy',String(busy&&manual))
  $('refresh').hidden=!bridge||demo
  $('refresh').querySelector('span').textContent=manual?L('更新中','Updating'):L('刷新','Refresh')
  aria('refresh',L('手动更新货物报价','Refresh market quotes'))
  set('source-badge',last||source)
  $('about').title=L('报价说明','About reports')+' · '+interval()
  set('update',details);$('update').hidden=!details
  $('update').classList.toggle('pending',busy)
  set('source','UEX Corp · '+source+' · '+(last||dates))
  set('scope',L('以游戏终端为准','Verify prices and stock in game'))
  set('help-title',L('报价说明','About these quotes'))
  const help=[
    [db===bundled?'UEX Corp 社区报价 · 星纬内置快照':'UEX Corp 社区报价 · 电脑缓存','UEX Corp community reports · '+(db===bundled?'Star Latitude snapshot':'Host cache')],
    [db.places.length+' 处站点，'+db.shops.length+' 个终端，'+db.products.length+' 项货品，'+num(db.rows.length)+' 条报价。',db.places.length+' locations, '+db.shops.length+' terminals, '+db.products.length+' goods, '+num(db.rows.length)+' quotes.'],
    ['报送日期 '+dates+'，逐条标注。','Reported dates '+dates+' on individual rows.'],
    ['我想卖看终端收购价，我想买看终端售价。未报库存与零库存分开显示。','Sell shows what a terminal pays you. Buy shows what you pay. Unknown stock is distinct from zero.'],
    ['金额按单价和货量估算。买入不超过已报库存，未计税费、燃料或运费。价格和库存以游戏终端为准。','Estimates are capped at reported stock and exclude fees, fuel and transport. Check the in-game terminal.'],
    ['只查明确标为原矿的记录。燃料按货物计价，不适用于停机坪加油。','Ore quotes only include explicit raw ore. Fuel refers to traded cargo, not refuelling.'],
    ['本页只查询，不执行交易。星纬与 UEX Corp 无隶属关系。','For reference only. This page cannot trade. Star Latitude is independent of UEX Corp.']
  ]
  if(bridge&&!demo)help.splice(2,0,
   ['桌面端按设置检查货价。手动刷新也会优先使用 30 分钟内的缓存。','The PC checks on schedule. Manual refresh also reuses quotes cached within the last 30 minutes.'])
  const sync=[bridge&&!demo?interval():L('本地查询','Local lookup'),stamp?L('上次更新 ','Last updated ')+timeLabel(stamp):'',
    retryAt>Date.now()?L('可重试 ','Retry after ')+timeLabel(retryAt):validUntil>Date.now()?L('缓存有效至 ','Cached until ')+timeLabel(validUntil):''].filter(Boolean).join(' · ')
  $('help-copy').innerHTML='<p translate="no">'+esc(sync)+'</p>'+help.map(v=>'<p translate="no">'+B(...v)+'</p>').join('')
 }
 function reloadRange(){
  let a=Infinity,b=-Infinity
  for(const {day} of db.rows){a=Math.min(a,day);b=Math.max(b,day)}
  dates=db.date(a)+(b===a?'':' – '+db.date(b))+' UTC'
 }
 // Refresh uses only the host bridge. Reading an update notification never
 // sends the current search term, station, inventory or device back to a service.
 async function load(force=false,coalesced=false){
  if(!bridge||demo||active?.el!==panel)return
  if(busy){
   if(force&&!manual)queued=true
   if(!force)reread=true
   return
  }
  const previous=stamp
  busy=true;manual=force;reread=false
  if(force){receipt();sourceInfo()}
  try{
   const result=await window.monitor.stationQuotes('@cargo',force)
   if(active?.el!==panel)return
   if(!result||typeof result!=='object')throw Error('Unavailable')
   const updated=Number.isSafeInteger(result.updated)&&result.updated>0?result.updated:0
   demo=demo||!!result.demo
   if(Number.isInteger(result.autoMinutes)&&result.autoMinutes>=0)autoMinutes=result.autoMinutes
   failed=!!result.failed
   const next=!demo&&updated>=stamp&&result.sites&&Object.keys(result.sites).length?fromStock(SLStationStock,result.sites):null
   if(next){
    const current=target()
    db=next
    if(current){
     const replacement=query()?db.shops.find(s=>s.en===current.en&&s.place.path===current.place.path):db.products.find(p=>lookup(p.en)===lookup(current.en))
     state[state.mode]=replacement?.id??null
     if(!replacement&&!state.query)state.query=memory[state.mode]=current.en
    }
    stamp=updated
    validUntil=+result.validUntil||0
    stale=!!result.stale
    reloadRange()
    const listTop=$('options').scrollTop,resultsTop=panel.querySelector('.results').scrollTop
    redraw(false,false)
    $('options').scrollTop=listTop;panel.querySelector('.results').scrollTop=resultsTop
   }else if(!demo&&(force||previous||updated))failed=true
   retryAt=+result.retryAt||0
  }catch{failed=true}
  finally{
   busy=false;manual=false
   if(active?.el===panel){
    sourceInfo()
    if(failed||demo)receipt()
    else if(force&&stamp&&!stale)receipt(previous===stamp?
     (validUntil>Date.now()?L('沿用 30 分钟内的报价','Using cached quotes · under 30 min'):L('报价未变','Quotes unchanged')):
     L('报价已更新','Quotes updated')+' · '+timeLabel(stamp))
    if(queued||reread&&!coalesced){
     const next=queued
     queued=false;reread=false
     load(next,!next)
    }
   }
  }
 }
 function paintShell(){
  const m=query(),both=state.lang==='bi'
  panel.lang=state.lang==='en'?'en':'zh-CN'
  panel.dataset.lang=state.lang
  $('language').value=state.lang
  $('back').querySelector('span').textContent=L('返回','Back')
  aria('back',L('返回货运','Back to cargo'))
  $('heading').innerHTML=B('货物报价','Trade quotes')
  aria('about',L('数据与更新说明','About data and updates'));aria('mode',L('查询方式','Look up by'));aria('side',L('我的交易方向','What I want to do'));aria('clear',L('清空搜索','Clear search'));aria('close',L('关闭','Close'));aria('dismiss',L('收起列表','Close list'))
  aria('query',m?L('搜索站点或商店','Search stations or shops'):L('搜索商品或原矿','Search commodities or raw ore'))
  set('hint',both?(m?'站点 / Shop':'货名 / Goods'):m?L('站点或店名','Station or shop'):L('货名或别名','Name or alias'))
  aria('options',$('query').getAttribute('aria-label'))
  aria('system',L('筛选星系','Filter by system'));aria('order',L('排序','Sort by'));aria('table',m?L('终端报价','Terminal quotes'):L('跨站比价','Compare quotes'))
  set('qty-label',L('货量','Cargo'));aria('qty',L('货量（SCU）','Cargo quantity in SCU'))
  qa('[data-mode]').forEach(b=>{
   const q=b.dataset.mode==='shop'
   b.innerHTML=icon(q?'shop':'box')+'<span translate="no">'+ (q?B('查商店','Shops'):B('商品比价','Compare'))+'</span>'
   b.setAttribute('aria-pressed',String(q===m))
  })
  set('availability',L('只看已报库存够买的终端','Only reported stock covering my quantity'))
  // The host translates text nodes by looking at their direct parent. Even
  // menu options need an opt-out when the panel language differs from the HUD.
  const options=(a,id,val)=>$(id).replaceChildren(...a.map(([v,label])=>{
   const o=new Option(label,v,false,v===val)
   o.setAttribute('translate','no')
   return o
  }))
  options([['',L('全部星系','All systems')],...Object.keys(db.systems).map(k=>[k,L(...db.systems[k])])],'system',state.system)
  const low=L('低价优先','Lowest first'),high=L('高价优先','Highest first')
  options([['price',state.side?low:high],['reverse',state.side?high:low],['latest',L('日期最新','Most recent')],...(state.side?[['quantity',L('库存最多','Most stock')]]:[])],'order',state.order)
  const samples=m?[['TDD','TDD'],['奥里森','Orison'],['六角湾','Grim HEX']]:[['黄金','Gold'],['量子矿','Quantainium'],['铝','Aluminium'],['原矿','Raw ore']]
  $('samples').innerHTML=samples.map(([zh,en])=>'<button translate="no" data-sample="'+esc(state.lang==='en'?en:zh)+'">'+esc(state.lang==='en'?en:zh)+'</button>').join('')
  sourceInfo()
 }
 function loadPicker(reset=false,reveal=false){
  const found=db.find(state.mode,state.query,state.system)
  choices=found.list
  let idx=choices.findIndex(x=>x.id===state[state.mode])
  if(reset||idx<0){
   idx=choices.length?0:-1
   // When a station has multiple terminals, prefer one trading in this direction.
   if(query()&&idx===0){
    const primary=choices[0]
    if(primary.place.keys.includes(db.norm(state.query))){
     const preferred=choices.find(s=>s.place===primary.place&&s.quotes.some(q=>q.side===state.side))
     if(preferred)idx=choices.indexOf(preferred)
    }
   }
  }
  state[state.mode]=choices[idx]?.id??null
  state.cursor=idx
  $('clear').hidden=!state.query;$('hint').hidden=!!state.query
  $('query').value=state.query
  set('catalog',query()?L('交易终端','Terminals'):L('货品目录','Goods'))
  set('count',choices.length+' / '+(query()?db.shops.length:db.products.length))
  $('options').innerHTML=choices.map((x,i)=>{
   const main=query()?x.place:x,desc=query()?names(shopShort(x)):state.lang==='bi'?esc(kind(x)):esc(state.lang==='en'?kind(x):x.en)
   const tag=query()?sys(x.place):x.ore||x.fuel?kind(x):''
   return '<button translate="no" id="cm-opt-'+i+'" data-id="'+x.id+'" role="option" tabindex="-1" aria-selected="'+(i===idx)+'"><i class="glyph '+(x.place?.system||(x.ore?'ore':'goods'))+'">'+icon(query()?'shop':'box')+'</i><span translate="no" class="option-label"><b translate="no">'+names(main)+'</b><small translate="no">'+desc+'</small></span>'+(tag&&(!x.ore&&!x.fuel||state.lang!=='bi')?'<span translate="no" class="minor">'+esc(tag)+'</span>':'')+'</button>'
  }).join('')||'<div translate="no" class="none">'+esc(found.ore?L('未收录该原矿报价','No quotes for this raw ore'):L('没有匹配项','No matches'))+'</div>'
  if(idx<0)$('query').removeAttribute('aria-activedescendant')
  else $('query').setAttribute('aria-activedescendant','cm-opt-'+idx)
  if(reveal&&idx>=0){const el=$('opt-'+idx);$('options').scrollTop=el.offsetTop}
  else $('options').scrollTop=0
 }
 function details(){
  const n=state.quantity,buy=!!state.side,m=query(),t=target(),bi=state.lang==='bi'
  const tab=x=>{const {zh,en}=shopShort(x);return {zh:zh.split(' · ')[0],en:en.split(' - ')[0]}}
  const related=m&&t?db.shops.filter(s=>s.place===t.place):[]
  $('siblings').hidden=related.length<2
  aria('siblings',L('同一地点的交易终端','Terminals at this location'))
  $('siblings').innerHTML=related.length>1?related.map(x=>'<button translate="no" type="button" data-terminal="'+x.id+'" aria-pressed="'+(x.id===t.id)+'" title="'+esc(label(x))+'">'+names(tab(x))+'</button>').join(''):''
  qa('#cm-side [data-side]').forEach(button=>{
   const side=Number(button.dataset.side)
   button.innerHTML='<span translate="no">'+(side?B('我想买','Buy'):B('我想卖','Sell'))+'</span><em translate="no">'+db.select(t,side,state.system).length+'</em>'
   button.setAttribute('aria-pressed',String(side===state.side))
  })
  $('qty').setAttribute('aria-invalid',String(n===null))
  $('qty').parentElement.classList.toggle('wide',$('qty').value.trim().length>6)
  $('enough').hidden=!buy;$('available').checked=state.available
  const all=db.select(t,state.side,state.system,'price',state.available,n)
  const shown=db.select(t,state.side,state.system,state.order,state.available,n)
  const best=all.find(r=>!buy||r.qty!==0)
  const notices=[]
  if(n===null)notices.push(issue(L('请输入 0.001 至 999999 SCU，最多三位小数','Enter 0.001 to 999999 SCU, up to three decimals')))
  if(!t){
   const ore=!m&&db.find('product',state.query).ore
   $('summary').innerHTML='<div translate="no" class="missing"><b translate="no">'+esc(ore?L('未收录这类原矿报价','No quote for this raw ore'):L('未找到匹配记录','No matching entry'))+'</b><p translate="no">'+esc(ore?L('只列明确标注的原矿，不套用精炼商品价。','Only explicit raw-ore quotes are shown. Refined commodities are separate.'):L('可换用中英文名称、缩写或切回全部星系。','Try a different name, abbreviation or system.'))+'</p>'+btn(L('清除筛选','Clear filters'),'reset')+'</div>'
  }else{
   if(t.fuel)notices.push(issue(L('燃料按货物计价，不适用于停机坪加油。','Fuel is priced as cargo, not refuelling service.')))
   else if(t.en==='Quantainium')notices.push(issue(L('量子矿按商品报价，查原矿请另搜量子原矿。','Quantainium is a commodity. Search for Quantainium ore separately.')))
   else if(t.ore)notices.push(issue(L('仅列原矿报价，精炼商品单独查询。','Raw ore only. Look up the refined commodity separately.')))
   const title=m?t.place:t
   const sub=m?names(shopShort(t)):''
   let hero='<div translate="no" class="hero">'+icon(m?'shop':'box')+'<div translate="no" class="identity"><span translate="no" class="kind">'+(m?esc(sys(t.place)):esc(kind(t)))+'</span><h2 translate="no">'+names(title)+'</h2>'+(sub?'<span translate="no" class="alt">'+sub+'</span>':'')+'</div>'
   if(!m&&best){
    const e=db.estimate(best,n)
    hero+='<div translate="no" class="metric"><span translate="no">'+B(...(buy?['最低报价','Lowest quote']:['最高收购价','Highest offer']))+'</span><strong translate="no">'+amount(best.price)+'</strong><span translate="no">aUEC / SCU</span></div>'+
     '<div translate="no" class="metric"><span translate="no">'+B(...(buy?['预计支出','Est. cost']:['预计收入','Est. proceeds']))+'</span><strong translate="no">'+(e?amount(e.total):'—')+'</strong><span translate="no">'+(e?('aUEC · '+num(e.quantity)+' SCU'):'aUEC')+'</span></div>'
    if(buy&&best.qty==null)notices.push(issue(L('最低报价未报库存，金额按输入货量估算。','Stock at this price is unknown. Estimate uses your quantity.')))
    if(buy&&e?.partial)notices.push(issue(L('最低售价仅报 '+num(e.quantity)+' SCU，按已报库存估算。','Only '+num(e.quantity)+' SCU reported at the lowest price. Cost capped at that quantity.')))
   }else if(m&&shown.length){
    hero+='<div translate="no" class="metric"><span translate="no">'+B(...(buy?['可查在售','For sale']:['可查收购','Accepted']))+'</span><strong translate="no">'+shown.length+'</strong><span translate="no">'+esc(L('种商品','goods'))+'</span></div><div translate="no" class="metric date"><span translate="no">'+B('最近报价','Latest quote')+'</span><strong translate="no">'+db.date(Math.max(...shown.map(x=>x.day)))+'</strong><span translate="no">UTC</span></div>'
   }else hero+='<div translate="no" class="no-offer">'+esc(buy&&shown.length?L('已报库存均为零','All reported stocks are zero'):L('当前条件下暂无报价','No matching quotes'))+'</div>'
   $('summary').innerHTML=hero+'</div>'
   if(shown.length){
    const text=buy?L('买入金额按已报库存上限估算。','Cost is capped at reported stock.'):L('卖给终端 · 金额未扣费用。','You sell to the terminal. Estimates exclude costs.')
    if(!notices.length)notices.push(esc(text))
   }
  }
  $('notice').innerHTML=notices.join(' · ');$('notice').hidden=!notices.length
  set('match',m?count(shown.length,'项报价','quote'):count(shown.length,'个终端','terminal'))
  const unit=buy?['售价 / SCU','Ask / SCU']:['收购价 / SCU','Offer / SCU']
  const total=buy?['预计支出','Est. cost']:['预计收入','Est. proceeds']
  const stock=buy?['库存','Stock']:['收购量','Demand']
  $('columns').innerHTML=[m?['货品','Goods']:['站点与交易终端','Station and terminal'],unit,total,stock,['日期 UTC','Date UTC']].map(v=>'<div translate="no" role="columnheader">'+B(...v)+'</div>').join('')
  $('columns').hidden=!t||!shown.length
  const small=(z,e)=>'<span translate="no" class="mobile-key">'+esc(L(z,e))+'</span>'
  $('rows').innerHTML=shown.map((r,i)=>{
   const q=db.estimate(r,n),rowitem=m?r.product:r.shop,missing=r.qty==null,out=r.qty===0
   const quantity=out?'<span translate="no" class="out">'+'0 SCU'+(buy?' · '+esc(L('缺货','Out')):'')+'</span>':missing?'<span translate="no" class="unknown">'+esc(L('未报','Unknown'))+'</span>':amount(r.qty,'SCU')
   const heading=m?'<b translate="no">'+names(rowitem)+'</b><small translate="no" class="'+(rowitem.fuel?'caution':'')+'">'+esc(rowitem.fuel?L('货物 · 非加油价','Cargo only · not refuelling'):kind(rowitem))+'</small>':'<b translate="no">'+names(r.place)+'</b><small translate="no">'+names(shopShort(r.shop))+'</small>'
   const desc=m?L('查看跨站价格','Compare across stations'):L('查看这个终端','Browse this terminal')
   return '<div translate="no" class="line item '+(out?'is-out':'')+'" role="row" data-pid="'+r.product.id+'" data-shop="'+r.shop.id+'" data-unit="'+r.price+'" data-total="'+(q?.total??'')+'" data-day="'+r.day+'" data-stock="'+(missing?'unknown':r.qty)+'">'+
    '<div translate="no" role="cell" class="label"><button translate="no" class="jump" data-jump="'+rowitem.id+'" aria-label="'+esc(desc+' · '+label(rowitem))+'" title="'+esc(desc+' · '+label(rowitem))+'"><div translate="no" class="desc">'+heading+'</div>'+icon('arrow')+'</button>'+(m?'':bySystem(r.place))+'</div>'+
    '<div translate="no" role="cell" class="unit-price">'+small(...unit)+amount(r.price,'aUEC')+'</div>'+
    '<div translate="no" role="cell" class="total">'+small(...total)+(q?amount(q.total,'aUEC'):'—')+(q?.partial?'<small translate="no" class="partial">'+esc(L('按 '+num(q.quantity)+' SCU','For '+num(q.quantity)+' SCU'))+'</small>':'')+'</div>'+
    '<div translate="no" role="cell" class="stock">'+small(...stock)+quantity+'</div><div translate="no" role="cell" class="date">'+small('日期 UTC','Date UTC')+dateLabel(r.day)+'</div></div>'
  }).join('')
  if(t&&!shown.length){
   const other=db.select(t,1-state.side,state.system)
   const allSystem=db.select(t,state.side)
   const buttons=(buy&&state.available?btn(L('不限库存','Any stock'),'stock'):'')+(state.system&&allSystem.length?btn(L('看全部星系','All systems'),'system'):'')+(other.length?btn(buy?L('改为我想卖','Show sell prices'):L('改为我想买','Show buy prices'),'opposite'):'')
   $('rows').innerHTML='<div translate="no" class="missing"><b translate="no">'+esc(buy&&state.available?L('没有符合货量的报价','No reported stock covers this quantity'):buy?L('没查到终端在售报价','No sale price from a terminal'):L('没查到终端收购报价','No purchase offer from a terminal'))+'</b><p translate="no">'+esc(L('缺少记录不代表游戏中不能交易。','Missing data does not rule out trading in the game.'))+'</p>'+buttons+'</div>'
  }
 }
 function resetRows(){ panel.querySelector('.results').scrollTop=0 }
 function redraw(reset=false,reveal=true){
  panel.dataset.marketSide=state.side
  paintShell();loadPicker(reset,reveal);details();resetRows()
 }
 const search=(s)=>{
  state.query=memory[state.mode]=s
  loadPicker(true);details();resetRows()
 }
 function changeMode(mode){
  if(mode===state.mode)return
  state.mode=mode;state.query=memory[mode]||'';state.available=false
  redraw();pickerOpen(false)
 }
 function changeSide(side){
  if(side===state.side)return
  state.side=side;state.order='price';state.available=false
  redraw();pickerOpen(false)
 }
 function choose(id,mode=state.mode,clear=false){
  state.mode=mode;state[mode]=id
  if(clear){state.query=memory[mode]='';state.available=false;state.order='price'}
  redraw();pickerOpen(false)
  if(compact.matches)$('query').blur()
 }
 $('query').onfocus=()=>pickerOpen(true)
 $('query').onclick=()=>pickerOpen(true)
 $('query').oninput=e=>{if(!e.isComposing)search(e.target.value)}
 $('query').oncompositionend=e=>search(e.target.value)
 $('query').onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'&&compact.matches&&$('browser').classList.contains('open')){e.preventDefault();e.stopPropagation();pickerOpen(false);e.target.blur();return}
  if(!choices.length){if(e.key==='Enter'){pickerOpen(false);e.target.blur()}return}
  if(e.key==='Enter'){e.preventDefault();choose(choices[state.cursor].id);return}
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault();pickerOpen(true)
  const pos=Math.max(0,Math.min(choices.length-1,state.cursor+(e.key==='ArrowDown'?1:-1)))
  $('opt-'+state.cursor)?.setAttribute('aria-selected','false')
  state[state.mode]=choices[pos].id;state.cursor=pos
  const item=$('opt-'+pos);item.setAttribute('aria-selected','true');item.scrollIntoView({block:'nearest'})
  e.target.setAttribute('aria-activedescendant',item.id)
  details();resetRows()
 }
 $('clear').onclick=()=>{search('');$('query').focus();pickerOpen(true)}
 $('dismiss').onclick=()=>pickerOpen(false)
 $('qty').oninput=()=>{state.quantity=db.qtyValue($('qty').value);details()}
 $('system').onchange=e=>{state.system=e.target.value;redraw()}
 $('order').onchange=e=>{state.order=e.target.value;details();resetRows()}
 $('available').onchange=e=>{state.available=e.target.checked;details();resetRows()}
 function setHelp(show){
  $('help').hidden=!show
  panel.querySelector('.shell').inert=show
  ;(show?$('close'):$('about')).focus({preventScroll:true})
 }
 function leave(){
  if(!$('help').hidden)setHelp(false)
  else if(compact.matches&&$('browser').classList.contains('open')){pickerOpen(false);$('query').blur()}
  else close()
 }
 $('about').onclick=()=>{sourceInfo();setHelp(true)}
 $('back').onclick=()=>close()
 $('close').onclick=()=>setHelp(false)
 $('refresh').onclick=()=>load(true)
 $('language').onchange=e=>{state.lang=e.target.value;redraw()}
 panel.oncancel=e=>{e.preventDefault();leave()}
 panel.onclose=()=>{if(active?.el===panel)close()}
 panel.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(!e.isComposing&&e.key==='Escape'){e.preventDefault();leave()}
 })
 for(const type of ['pointerdown','pointerup','touchstart','touchmove','wheel','click','keyup'])panel.addEventListener(type,e=>e.stopPropagation(),{passive:true})
 panel.addEventListener('pointerdown',e=>{if(!e.target.closest('#cm-browser'))pickerOpen(false)})
 panel.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  const a=b.dataset
  if(a.mode)changeMode(a.mode)
  if(a.side!=null)changeSide(+a.side)
  if(a.sample){search(a.sample);pickerOpen(false)}
  if(a.id!=null)choose(+a.id)
  if(a.terminal!=null)choose(+a.terminal,'shop',true)
  if(a.jump!=null)choose(+a.jump,query()?'product':'shop',true)
  if(a.act==='reset'){state.system='';state.query=memory[state.mode]='';state.available=false;redraw(true)}
  if(a.act==='stock'){state.available=false;redraw()}
  if(a.act==='system'){state.system='';redraw()}
  if(a.act==='opposite')changeSide(1-state.side)
 })
 const resize=()=>{pickerOpen(false);if(!compact.matches)loadPicker(false,true)}
 const update=()=>load(false)
 compact.addEventListener?.('change',resize)
 window.addEventListener('sl-market-updated',update)
 active={el:panel,trigger:trigger||document.activeElement,dispose(){
   clearTimeout(receiptTimer)
   compact.removeEventListener?.('change',resize)
   window.removeEventListener('sl-market-updated',update)
 }}
 reloadRange();redraw();pickerOpen(false)
 panel.showModal()
 if(!compact.matches)loadPicker(false,true)
 load(false)
 return true
 }
 const api=Object.freeze({open,close,get visible(){return !!active?.el.open}})
 if(typeof document==='undefined'&&typeof module==='object'&&module.exports)module.exports={fromStock}
 else w.SLCargoMarket=api
})(typeof window==='undefined'?{}:window)
