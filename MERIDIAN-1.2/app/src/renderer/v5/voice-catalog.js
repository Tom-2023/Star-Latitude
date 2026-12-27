// Local reference only. Receives canonical IDs from the closed voice grammar.
// No microphone, free-form text, actions, loadout writes, refreshes or external URLs.
'use strict';
window.SLVoiceCatalog = (() => {
  const english = () => !!window.StarDisplay?.en || document.documentElement.lang === 'en' ||
    window.latitudePrefs?.language === 'en';
  const loc = (zh, en) => english() ? en : zh;
  const both = (zh, en) => !zh || english() || zh === en ? en : zh+' / '+en;
  const amount = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
  const systems = {stanton:['斯坦顿','Stanton'], nyx:['尼克斯','Nyx'], pyro:['派罗','Pyro']};
  const methods = {ship:['船采','Ship'], roc:['车采','ROC'], hand:['手采','Hand']};
  const regions = {'Aaron Halo':'亚伦光环','Yela Asteroid Belt':'耶拉小行星带',
    'Akiro Cluster':'阿基罗星团','Hathor Caves':'哈索尔洞穴','Glaciem Ring':'冰环',
    'Keeger Belt':'基格带','Breaker Stations Interior':'破碎站内部','Breaker Stations Large Geode':'破碎站大型晶洞'};
  const pages = new Map([
    ['site.ships',['舰船在售记录','Ship listings']], ['site.parts',['配件在售记录','Parts listings']],
    ['ship.price',['舰船售价','Ship prices']], ['ship.weapons',['出厂武器','Stock weapons']],
    ['drive.shop',['量子引擎','Quantum drives']], ['mineral.find',['矿物分布','Ore locations']],
    ['mineral.list',['矿表','Ore index']]
  ]);
  // Size cross-check for UEX category 22, 44 distinct products in this snapshot.
  // https://everark-sc.com/en/components?category=quantum and https://www.wikelo.com/components?type=quantum_drive
  // Additional S3 IDs: api.star-citizen.wiki/items/{ranger,vesta,wanderer} and starcitizen.tools/Tyche.
  // No generic part sizes, component grades or shop prices are used to infer drive sizes.
  const driveModels = new Map([
    ['s1','Atlas Burst Colossus Drift Eos Expedition Flood FoxFire Goliath Hyperion LightFire Rush Voyage Vulcan Wayfare Zephyr'],
    ['s2','Aither Bolon Bolt Cascade Flash Hemera Huracan Khaos Nova Odyssey Quest Sojourn SparkFire SunFire Torrent Yaluk'],
    ['s3','Agni Drifter Echo Erebos Fissure Impulse Kama Metis Ranger Tyche Vesta Wanderer'],
    ['s4','']
  ].map(([k, names]) => [k, new Set(names.split(' ').filter(Boolean))]));
  const fold = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
  const labelSystem = s => systems[s] ? loc(...systems[s]) : s;
  const isPrice = n => Number.isFinite(n) && n > 0 && n < 1e11;
  const dayText = day => Number.isInteger(day) && day > 0 && day < 100000
    ? new Date(day*86400000).toISOString().slice(0,10) : '';
  const fleet = () => typeof FlightRoster !== 'undefined' ? FlightRoster : [];
  const atlas = () => typeof AtlasData !== 'undefined' ? AtlasData : null;
  const stock = () => typeof SLStationStock !== 'undefined' ? SLStationStock : null;
  function siteLabel(system, name) {
    if (english()) return name;
    const point = atlas()?.points?.find(p => p.system === system &&
      (p.name === name || (/^[A-Z]+-L\d+$/.test(name) && p.name.startsWith(name+' '))));
    return point?.zh || regions[name] ||
      (typeof SiteGuide5 !== 'undefined' && SiteGuide5.find(system,name)?.zh) || name;
  }
  let index;
  function shopIndex() {
    const db = stock(), ships = fleet();
    if (index && index.db === db && index.ships === ships) return index.list;
    const names = new Map(), list = new Map();
    for (const s of ships) {
      for (const name of [s.name, ...(s.aliases || [])]) {
        if (!name || /[\u3400-\u9fff]/.test(name) || s.classLabel?.name === name) continue;
        const key = fold(name);
        if (key) names.set(key, names.has(key) && names.get(key)!==s.id ? '' : s.id);
      }
    }
    for (const [where, shop] of Object.entries(db?.sites || {})) {
      const [system, site] = where.split('/');
      if (!system || !site) continue;
      for (const group of ['ships','parts']) {
        for (const [item, store, price, day] of shop[group] || []) {
          const product = db.products?.[item]?.[0], counter = db.shops?.[store];
          if (!product || !counter || !isPrice(price)) continue;
          const model = group==='ships' ? names.get(fold(product)) :
            [...driveModels].find(([,set])=>set.has(product))?.[0];
          if (!model) continue;
          const key = group+'/'+model;
          if (!list.has(key)) list.set(key, []);
          list.get(key).push({system,site,product,counter,price,day});
        }
      }
    }
    index = {db, ships, list};
    return list;
  }
  function catalogPrice(value, ship) {
    const offers = shopIndex().get((ship?'ships/':'parts/')+value) || [];
    const entries = offers.slice().sort((a,b) =>
      a.price-b.price || a.product.localeCompare(b.product) || a.site.localeCompare(b.site))
      .map(row => {
        const place = siteLabel(row.system, row.site);
        const shop = (!english() && window.SLStationZh?.shop(row.counter)) || row.counter;
        const store = shop.split(/ · | - /).filter(word =>
          fold(word)!==fold(row.site) && word!==place && word!==row.site).join(' · ') || shop;
        const name = ship ? both(place, row.site) :
          both(window.SLStationZh?.product(row.product,''), row.product);
        return {
          title:name, detail:[labelSystem(row.system), ship?'':place, store].filter(Boolean).join(' · '),
          stat:amount(row.price), meta:['aUEC',dayText(row.day)].filter(Boolean).join('  ·  '),
          group:labelSystem(row.system)
        };
      });
    return {
      title:ship ? both(ship.zh,ship.name) : value.toUpperCase()+' '+loc('量子引擎','Quantum drives'),
      stat:entries[0]?.stat || '—', unit:loc('最低记录价 · aUEC','Lowest listed · aUEC'),
      entries,
      empty:!stock() ? loc('商店资料未载入','Shop index unavailable') :
        loc('暂无该型号的购买记录，无法确认是否在售。','No verified purchase listing. Availability unknown.'),
      note:loc('按价格升序，实际库存和价格以店内为准。','Sorted by price. Confirm availability and price in store.'),
      source:ship?'UEX · '+loc('购买价，不含租赁','Purchases only'):'UEX · EverArk / Wikelo'
    };
  }
  function catalogGuns(ship) {
    const arms = typeof SLArmData !== 'undefined' && SLArmData;
    const core = typeof SLArms !== 'undefined' && SLArms;
    // Use only the exact model's factory record. Never resolve a base fit or user presets here.
    const places = arms?.ships?.[ship.id]?.places || [], entries = [];
    const roles = {P:['机炮','Guns'],M:['有人炮塔','Manned'],R:['遥控炮塔','Remote'],
      D:['点防御','Point defence']};
    let known = 0;
    for (const place of places) {
      const group = loc(...(roles[place.code[0]] || ['其他挂点','Other']));
      const description = core && roles[place.code[0]] && core.station(place,english());
      const slots = new Map();
      for (const slot of place.guns || []) {
        const key = (slot.stock || '')+'|'+slot.size;
        if (!slots.has(key)) slots.set(key,{slot,n:0});
        slots.get(key).n++;
      }
      for (const {slot,n} of slots.values()) {
        const g = arms.guns?.[slot.stock];
        if (g) known += n;
        const short = g && core && core.desc(g,english());
        const size = g?.size || slot.size;
        entries.push({
          title:g ? both(g.zh,g.name) : loc('未核实出厂型号','Stock weapon unknown'),
          detail:[place.code, description || group].join('  ·  '),
          stat:(size?'S'+size:'—')+'  ×  '+n,
          meta:short || (g?loc('出厂配置','Stock'):loc('仅挂点尺寸','Mount size only')), group
        });
      }
    }
    return {
      title:both(ship.zh,ship.name), stat:known ? String(known) : '—', unit:loc('已知装炮数','Known guns'),
      entries,empty:loc('该型号暂无独立武器表，未套用其他版本。','No dedicated gun record for this variant.'),
      note:loc('仅列出厂火炮，不含改装、导弹和鱼雷。','Factory guns only. Excludes upgrades, missiles and torpedoes.'),
      source:arms?.build || loc('武器表未载入','Weapon index unavailable')
    };
  }
  function mineralList() {
    const db=atlas(), ores=new Map();
    for (const [where,p] of Object.entries(db?.locations || {})) {
      for (const method of Object.keys(methods)) {
        for (const name of p[method] || []) {
          if (!ores.has(name)) ores.set(name,new Map());
          const byMethod=ores.get(name);
          if (!byMethod.has(method)) byMethod.set(method,new Set());
          byMethod.get(method).add(where);
        }
      }
    }
    const entries=[...ores].sort(([a],[b])=>a.localeCompare(b,'en')).map(([name,sources])=>{
      const labels=Object.keys(methods).filter(key=>sources.has(key)).map(key=>loc(...methods[key]));
      const counts=[...sources.values()].map(set=>set.size);
      const sites=new Set([...sources.values()].flatMap(set=>[...set]));
      return {
        title:both(db.language?.[name],name), groups:labels,
        detail:labels.join('  ·  '), ore:name.toLowerCase(),
        stat:String(sites.size), meta:loc('处矿区','areas')+'  ›',
        byMethod:new Map([...sources.keys()].map((key,i)=>[loc(...methods[key]),counts[i]]))
      };
    });
    return {
      title:loc('按矿种查分布','Browse ore locations'),entries,stat:String(entries.length),
      unit:loc('已收录矿种','Indexed ores'),empty:loc('本地矿表未载入','Local ore index unavailable'),
      note:loc('点选矿种查看地点和采集方式。','Select an ore to see locations and methods.'),
      source:loc('本地矿表 · 5.0','Local ore index · 5.0')
    };
  }
  function catalogOre(value) {
    const db = atlas(), entries = [], sites = new Set();
    let mineral;
    for (const [site, p] of Object.entries(db?.locations || {})) {
      for (const [method, labels] of Object.entries(methods)) {
        const ores = p[method], i = ores?.findIndex(name => name.toLowerCase()===value) ?? -1;
        if (i < 0) continue;
        mineral = ores[i];
        sites.add(site);
        const group = loc(...labels);
        entries.push({
          title:both(siteLabel(p.system,site),site),
          detail:labelSystem(p.system),
          stat:group, meta:'', group, site, method, i
        });
      }
    }
    if (!mineral) return null;
    return {
      title:both(db.language?.[mineral],mineral), mineral, entries,
      stat:String(sites.size), unit:loc('已知矿区','Known areas'),
      note:loc('暂未同步丰度，显示已知矿区和采集方式。','Abundance unavailable. Showing locations and mining methods.'),
      source:loc('本地矿表 · 5.0','Local ore index · 5.0')
    };
  }
  // Same offline observations as the station map. A site ID must be a
  // complete key, including the system, and a rental is never a sale.
  function siteInventory(id, value) {
    const db=stock();
    if (!db?.sites || !Object.hasOwn(db.sites,value)) return null;
    const [system,name]=value.split('/'), parts=id==='site.parts';
    const entries=[], shops=new Map(), labels=new Map(), lang=english();
    for (const row of db.sites[value][parts?'parts':'ships'] || []) {
      const [product,counter,price,day]=row;
      const raw=db.products[product], shop=db.shops[counter];
      if (!raw?.[0] || !shop || !isPrice(price)) continue;
      if (!shops.has(counter)) {
        const label=(!lang && window.SLStationZh?.shop(shop)) || shop;
        const short=label.split(/ · | - /)[0] || label;
        shops.set(counter,{label,short});
        labels.set(short,(labels.get(short)||0)+1);
      }
      const [en,zh]=raw;
      entries.push({
        title:both(!lang && (window.SLStationZh?.product(en,zh)||zh),en),
        detail:shops.get(counter).label, group:String(counter),
        stat:amount(price), meta:['aUEC',dayText(day)].filter(Boolean).join('  ·  ')
      });
    }
    entries.sort((a,b)=>a.detail.localeCompare(b.detail,lang?'en':'zh')||a.title.localeCompare(b.title,lang?'en':'zh',{numeric:true}));
    const shopLabels=new Map();
    for (const [key,{label,short}] of shops) {
      shopLabels.set(String(key), labels.get(short)===1 ? short : label);
    }
    return {
      title:siteLabel(system,name),stat:String(shops.size),unit:loc('商店','Shops'),entries,shopLabels,
      empty:parts?loc('本站暂无配件售价记录。','No parts sales recorded here.'):
        loc('本站暂无购船记录。租赁不计入售价。','No ship sales recorded here. Rentals are excluded.'),
      note:loc('报价按采集日期显示，库存以店内为准。','Dated prices. Check availability in store.'),
      source:labelSystem(system)+'  ·  UEX Corp'
    };
  }
  function pageFor(id, value) {
    if (!pages.has(id) || typeof value!=='string' || !value || value.length>64) return null;
    if (id==='site.ships' || id==='site.parts') return siteInventory(id,value);
    if (id==='drive.shop') return driveModels.has(value) ? catalogPrice(value,null) : null;
    if (id==='mineral.list') return value==='all' ? mineralList() : null;
    if (id==='mineral.find') return catalogOre(value);
    const ship = fleet().find(s => s.kind==='ship' && s.id===value);
    if (!ship) return null;
    return id==='ship.price' ? catalogPrice(value,ship) : catalogGuns(ship);
  }

  const el = (tag, name, text) => {
    const node=document.createElement(tag);
    node.className='vc-'+name;
    if (text!==undefined) node.textContent=text;
    return node;
  };
  function renderList(session, reset) {
    const {list, data, filter, count, bar} = session;
    const rows = filter ? data.entries.filter(x=>x.groups?.includes(filter) || x.group===filter) : data.entries;
    count.textContent = loc(rows.length+' 条',rows.length+' '+(rows.length===1?'record':'records'));
    for (const button of bar.children) button.setAttribute('aria-pressed',String(button.value===filter));
    const fragment = document.createDocumentFragment();
    for (const item of rows) {
      const row=el('li','row'), main=el('div','name'), right=el('div','fact');
      const count=item.byMethod?.get(filter);
      main.append(el('strong','row-title',item.title),el('small','row-label',count?filter:item.detail));
      right.append(el('b','value',count || item.stat),el('small','row-label',item.meta));
      row.append(main,right);
      if (item.ore) {
        const pick=el('button','pick');
        pick.type='button'; pick.value=item.ore;
        pick.setAttribute('aria-label',[item.title,filter||item.detail,count||item.stat,loc('处矿区','areas')].join(' '));
        pick.onclick=()=>{
          if (current!==session) return;
          const source={filter,offset:list.scrollTop,ore:item.ore};
          if (open('mineral.find',item.ore)!=='opened') return;
          current.source=source;
          current.exit.textContent=loc('矿表','Ore index');
          if (filter && current.data.entries.some(x=>x.group===filter)) {
            current.filter=filter;
            renderList(current,true);
          }
          current.exit.focus({preventScroll:true});
        };
        row.append(pick);
      }
      fragment.append(row);
    }
    if (!rows.length) fragment.append(el('li','empty',data.empty));
    list.replaceChildren(fragment);
    if (reset) list.scrollTop=0;
  }
  function draw(id,value,data) {
    const area=el('section','area');
    area.id='sl-voice-catalog';
    area.classList.add('brand-surface');
    area.dataset.maker=document.body.dataset.maker || 'rsi';
    area.dataset.page=id.split('.')[0];
    area.dataset.still=String(!!window.latitudePrefs?.steady ||
      document.querySelector('.cockpit')?.dataset.steady==='true');
    area.setAttribute('role','region');
    area.setAttribute('aria-labelledby','sl-vc-title');
    const head=el('header','head'), tag=el('div','tag'), exit=el('button','exit',loc('返回','Back'));
    tag.append(el('i','beacon'),el('span','byline',loc('伊森','EASON')),el('b','type',loc(...pages.get(id))));
    exit.type='button';
    exit.addEventListener('click',back);
    head.append(tag,exit);
    const intro=el('div','intro'), title=el('h2','title',data.title), metric=el('div','metric');
    title.id='sl-vc-title';
    metric.append(el('span','unit',data.unit),el('b','figure',data.stat));
    intro.append(title,metric);
    const tools=el('nav','tools'),bar=el('div','bar'),count=el('span','count');
    tools.setAttribute('aria-label',loc('筛选结果','Filter results'));
    count.setAttribute('aria-live','polite');
    tools.append(bar,count);
    const list=el('ul','list'), foot=el('footer','foot');
    list.tabIndex=0;
    list.setAttribute('aria-label',loc(...pages.get(id)));
    foot.append(el('span','note',data.note),el('span','source',data.source));
    const session={area,id,value,data,bar,list,count,filter:'',exit,language:english()};
    const groups=new Set(id==='mineral.list' ? Object.values(methods).map(labels=>loc(...labels)) : data.entries.map(x=>x.group));
    for (const group of ['',...groups]) {
      const chip=el('button','chip',data.shopLabels?.get(group)||group||loc('全部','All'));
      chip.type='button';
      chip.value=group;
      chip.onclick=()=>{
        if (session!==current || session.filter===group) return;
        session.filter=group;
        renderList(session,true);
      };
      bar.append(chip);
    }
    tools.hidden=groups.size<2;
    // Keep native touch swipes and trackpad scrolling. A mouse wheel over
    // the shop strip also reaches counters outside a narrow display.
    if (data.shopLabels && groups.size>1) bar.addEventListener('wheel',event=>{
      if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY || bar.scrollWidth<=bar.clientWidth) return;
      const before=bar.scrollLeft;
      const scale=event.deltaMode===1?20:event.deltaMode===2?bar.clientWidth:1;
      bar.scrollLeft+=event.deltaY*scale;
      if (bar.scrollLeft!==before) event.preventDefault();
    },{passive:false});
    area.append(head,intro,tools,list,foot);
    renderList(session,true);
    return session;
  }
  // Only read the host's local cached snapshot. A late answer must never reopen
  // a dismissed query, repaint a different ship, or request a network refresh.
  async function enrich(session) {
    if (!session.data.mineral || !window.monitor?.miningData) return;
    const db=await window.monitor.miningData(false);
    if (session!==current || !db?.ore || db.version!=='5.0' || blocked()) return;
    let quantified=0;
    for (const item of session.data.entries) {
      const values=db.ore[item.site]?.[item.method];
      if (!Array.isArray(values) || values.length!==atlas()?.locations?.[item.site]?.[item.method]?.length) continue;
      const n=values[item.i];
      if (Number.isFinite(n) && n>=0 && n<=100) {
        item.stat=n.toFixed(1)+'%';
        item.meta=item.group;quantified++;
      } else {
        item.meta=loc('丰度未记录','No abundance data');
      }
      if (item.method==='ship' && typeof MiningCore!=='undefined') {
        const hosts=MiningCore.rockTarget(db,item.site,session.data.mineral);
        if (hosts?.secondary) {
          const names=hosts.rocks.map(r=>english()?r.name:atlas().language[r.name]||r.name);
          item.detail+=' · '+loc('伴生于 ','Host ')+names.join(' / ');
        }
      }
    }
    if (quantified) {
      session.area.querySelector('.vc-note').textContent=loc('丰度为矿表参考值，同一区域可能有多种采集方式。','Reference abundance. A site may support multiple mining methods.');
    }
    renderList(session,false);
  }

  // The alert layers are outside this panel. Never claim a warning, mute it,
  // or stop event propagation from an emergency button or its perimeter.
  const alerts='.emergency-warning,.sl-hull-perimeter,.missile-warning,.exit-advisory,.sl-captain-tour,.sb-cinema,.sl-mission-film';
  const activeAlerts=alerts.split(',').map(s=>s+':not([hidden])').join(',')+',#link:not(.ready)';
  let current=null, owner='', danger=false, evacuation=false;
  function blocked() {
    return danger || evacuation || document.hidden || !!document.querySelector(activeAlerts);
  }
  function close() {
    if (!current) return;
    const prior=current;
    current=null;
    prior.observer?.disconnect();
    prior.area.remove();
    document.removeEventListener('visibilitychange',check);
    document.removeEventListener('keydown',escape);
    window.removeEventListener('pagehide',close);
  }
  function check() {
    if (current && (blocked() || !current.area.isConnected)) close();
  }
  function back() {
    // A manual return preserves the mineral and filter. Involuntary closure
    // (e.g., a warning, disconnect or switching ships) always drops the stack.
    const source=current?.source;
    if (!source) return close();
    if (open('mineral.list','all')!=='opened') return;
    current.filter=source.filter;
    renderList(current,false);
    current.list.scrollTop=source.offset;
    const pick=[...current.list.querySelectorAll('.vc-pick')].find(el=>el.value===source.ore);
    pick?.focus({preventScroll:true});
  }
  function escape(event) {
    if (event.key==='Escape' && !event.defaultPrevented && !event.repeat) back();
  }
  function watch(session) {
    const observer=new MutationObserver(check);
    session.observer=observer;
    observer.observe(document.body,{childList:true});
    for (const node of document.querySelectorAll(alerts+',#link')) {
      observer.observe(node,{attributes:true,attributeFilter:['hidden','class']});
    }
    document.addEventListener('visibilitychange',check);
    document.addEventListener('keydown',escape);
    window.addEventListener('pagehide',close);
  }
  window.monitor?.onEvacuation?.(id=>{
    evacuation=Number.isSafeInteger(id) && id>0;
    if (evacuation) close();
  });
  function update(model, stale=false) {
    const ship=model?.ship;
    const next=ship && model?.flags?.hasVehicle!==false ?
      ship.className || ship.id || ship.nameEn || ship.name || '' : '';
    const eta=model?.quantum?.etaSeconds, hull=model?.defense?.hull;
    const eject=typeof EmergencyWarning!=='undefined' && EmergencyWarning.nextActive ?
      EmergencyWarning.nextActive(model,stale) : Number.isFinite(hull) && hull>=0 && hull<=10;
    const incoming=typeof FlightStatus!=='undefined' && FlightStatus.threat ?
      FlightStatus.threat(model) : /^(MINOR|MAJOR)_(ON|FLASHING)$/.test(model?.context?.lamps?.misl || '');
    danger=!!(eject || incoming || (model?.quantum?.state==='TRAVELING' &&
      Number.isFinite(eta) && eta>=0 && eta<=3));
    if (current && (owner!==next || danger || stale || !model)) close();
    owner=next;
  }
  function open(id,value) {
    if (blocked()) { close();return 'blocked'; }
    if (current?.area.isConnected && current.id===id && current.value===value &&
        current.language===english()) return 'unchanged';
    const data=pageFor(id,value);
    if (!data) return 'unavailable';
    const next=draw(id,value,data);
    close();
    current=next;
    document.body.append(next.area);
    watch(next);
    enrich(next).catch(()=>{ /* Static distribution stays usable offline. */ });
    return 'opened';
  }
  return Object.freeze({open,close,update});
})();
