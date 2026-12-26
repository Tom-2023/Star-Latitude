"""Star Latitude · place index. Keep source datasets and unconfirmed IDs outside the application."""
from pathlib import Path
import json,re,collections,unicodedata,subprocess
D=Path(__file__).resolve().parent.parent
source=D/'local-inputs/sites'
render=D/'MERIDIAN-1.2/app/src/renderer/v5'
title=D/'star-big-title-0.3.0/src/data'
get=lambda k:json.loads((source/(k+'.json')).read_text('utf-8'))
dump=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
old=json.loads((title/'locations.json').read_text(encoding='utf8'))
def plain(x):return re.sub(r'\s+',' ',str(x or '').strip())
def key(x):return re.sub('[^a-z0-9一-龥]','',unicodedata.normalize('NFKD',plain(x)).lower().replace('’',"'"))
def fix(x):
 x=plain(x).replace('’',"'")
 x={'Gateway Station Pyro':'Pyro Gateway','Nyx Gateway (Magnus)':'Nyx Gateway'}.get(x,x)
 x=re.sub(r'^(ARC|CRU|HUR|MIC)(-L[1-5])-A (?=.*Station$)',r'\1\2 ',x)
 x=re.sub(r'^(Rupture)(?= (?:OLP|PAF))','Ruptura',x,flags=re.I)
 x=re.sub(r'^(?:Orison ?- ?)?(Solanki|Brushwood|Hartmoore|Admin(?:istration)?) Platform$',lambda m:m[1]+' Platform',x,flags=re.I)
 x=re.sub('((?:.* )?Gateway) \\((Nyx|Stanton|Pyro)\\)$',r'\1',x)
 x=re.sub(r' PAF[- ]+([IV]+)$',r' PAF-\1',x)
 return {'grimhex':'Grim HEX','greenimperialhousingexchange':'Grim HEX','checkmatestation':'Checkmate','area18':'Area18','microtech':'microTech','porttresslerstation':'Port Tressler','seraphim':'Seraphim Station','securitypostkareah':'Security Post Kareah'}.get(key(x),x)
known=collections.defaultdict(set)
byID={}
for i,d in old.items():
 known[key(fix(d['en']))].add(i)
 byID[key(i)]=i if key(i)not in byID else None
bodies={}
bodyCodes={}
alias={}
for k,v in old.items():
 if not re.fullmatch(r'(Stanton|Nyx|Pyro)\d[a-f]?',k,re.I):continue
 s=re.match(r'[A-Za-z]+',k)[0].lower()
 n=v['en'];p=old[k[:-1]]['en'] if k[-1].isalpha()else ''
 bodies[n]=[s,p,v['zh'],k]
 for ref in [k,n,v['zh']]:alias[key(ref)]=n
bodies['Delamar']=['nyx','','德拉玛','Delamar'];alias['delamar']='Delamar'
for al,n in {'pyroone':'Pyro I','pyrofour':'Pyro IV','pyrofive':'Pyro V','microtech':'microTech','mycroTech':'microTech','delamar':'Delamar','代码尔':'Daymar'}.items():alias[key(al)]=n
def parent(n,s):
 t=alias.get(key(n),'')
 return t if t and bodies[t][0]==s else ''
zhExtra={
 'Daymar':'戴玛尔','Delamar':'德拉玛','Seraphim Station':'炽天使空间站','Levski':'列夫斯基','Grim HEX':'六角湾','QV Extraction Station':'QV 提取站','QV Logistics Station':'QV 物流站','QV Breaker Station':'QV 破碎站','Ruin Station':'废墟空间站','Area18':'十八区','Orison':'奥里森','Checkmate':'死局空间站',
 'Orbituary':'轨道讣闻站','Solanki Platform':'索兰奇平台','Brushwood Platform':'布拉什伍德平台','Hartmoore Platform':'哈特莫尔平台','Admin Platform':'行政平台','Administration Platform':'行政平台','New Babbage':'新巴贝奇','Lorville':'洛维尔','Port Tressler':'特雷斯勒港','Security Post Kareah':'卡利亚安保站','Baijini Point':'拜基尼站','Everus Harbor':'埃弗勒斯港','Covalex Shipping Hub Gundo':'科瓦莱克冈多货运中心',
 "Shubin Complex FOE-759":"舒宾设施 FOE-759","Nam's Hub":'纳姆枢纽',"Dohm's Complex":'多姆综合设施',"Burchard's Main Site":'伯查德主基地','Covalex Complex U3QN17':'科瓦莱克设施 U3QN17',
}
for n,z in [('Lamina','拉米纳'),('Attritus','阿特里图斯'),('Ruptura','鲁普图拉'),('Vivere','维韦雷')]:
 zhExtra[n+' OLP']=z+'轨道激光平台'
 for i in ['I','II','III']:zhExtra[n+' PAF-'+i]=z+'校准站 '+i
for n,z in [('Pyro','派罗'),('Nyx','尼克斯'),('Stanton','斯坦顿'),('Terra','泰拉'),('Castra','卡斯特拉')]:zhExtra[n+' Gateway']=z+'星门空间站'
for i,z in [('Alpha','阿尔法'),('Delta','德尔塔'),('Theta','西塔'),('Lambda','拉姆达')]:zhExtra["People's Service Station "+i]='人民服务站 '+z
manual={key(n):z for n,z in zhExtra.items()}
prefixes={'Covalex':'科瓦莱克','Shubin':'舒宾','Rayari':'莱亚里','ArcCorp':'弧光工业','HDMS':'赫斯顿采矿站','HDSF':'赫斯顿安保设施','HDRSO':'赫斯顿安保哨站','HDSH':'赫斯顿避难所','MT':'微科','Kudre':'库德雷','Onyx':'玛瑙','Moraine':'莫雷恩','Hurston':'赫斯顿','Liberated':'解放者'}
terms={'Quarters':'驻地','Center':'中心','Centre':'中心','Hub':'枢纽','Habs':'居住区','Base':'基地','Facility':'设施','Operations':'作业区','Farm':'农场','Dig Site':'挖掘点','Mine':'矿井','Rig':'钻井平台','Mill':'加工厂','Quarry':'采石场','Stronghold':'要塞','Fort':'堡垒','Camp':'营地','Settlement':'定居点','Outpost':'前哨站','Laboratory':'实验室','Lab':'实验室','Research Facility':'研究设施','Research Outpost':'研究站','Complex':'综合设施','Mining Area':'采矿区','Mining Facility':'采矿设施','Mining Outpost':'采矿站','Mining Centre':'采矿中心','Mining Center':'采矿中心','Processing Facility':'处理设施','Extraction Facility':'开采设施','OpCenter':'作业中心','DataCenter':'数据中心','SecurityCenter':'安保中心','Storage':'仓库','Construction Site':'工地'}
def chinese(n,id):
 if key(n)in manual:return manual[key(n)]
 if n.startswith('QV Breaker Station BRK-'):return n.replace('QV Breaker Station','QV 破碎站')
 if id and old[id]['zh']and key(old[id]['zh'])!=key(n):
  z=old[id]['zh']
  if re.search('[一-鿿]',z):return z.replace('门站','星门站') if'星门站'not in z else z
 for k,v in prefixes.items():
  if not n.startswith(k+' ')and not n.startswith(k+'-'):continue
  z=n[len(k)+1:]
  if re.match(r'^HD',k):return v+' '+z
  for k2,z2 in terms.items():
   if z==k2 or z.startswith(k2+' '):return v+z2+z[len(k2):]
 for k,z in terms.items():
  if n.endswith(' '+k):return n[:-len(k)]+z
 return ''
types={
'Outpost':'前哨站','Security Outpost':'安保哨站','Mining Base':'矿区','Campsite':'营地','Cave':'洞穴','Unoccupied Territory':'未占领区域','Meteorite':'陨石','Probe':'探测器','Wreck':'残骸','AsteroidBase':'小行星基地','Underground Facility':'地下设施','Onyx Facility':'玛瑙设施','Survey Site':'勘察点','Outlaw Supply Cache':'补给藏点','Forward Operating Base':'前线基地','Colonial Bunker':'殖民地堡','River':'河流','Comm Array':'通信阵列','Misc':'其他','Mission Area':'任务区域','Drug Lab':'制毒点','Derelict Settlement':'废弃聚落','Distribution Center':'配送中心','Planetary Alignment Facility':'校准站','Scrapyard':'废料场','Animal Area':'动物分布区','Racetrack':'赛道','Racetrack (Community)':'社区赛道','Easteregg':'彩蛋','Landing Zone':'着陆区','Orbital Station':'轨道站','Orbital Laser Platform':'轨道激光平台','Spaceport':'空港','Prison':'监狱','Abandoned Outpost':'废弃前哨站','Ground Activation Platform':'地面激活平台','RestStop':'服务站','Unknown':'其他点位','Station':'空间站','Gateway':'星门空间站','Landmark':'地标','Location':'地点','Asteroid Field':'小行星区','Asteroid Belt':'小行星带','Asteroid':'小行星','Manmade':'人工设施','Manmade_VisibleOnInteraction':'交互设施','NavPoint':'航标','Event':'活动地点','Object Container':'区域标记','Platform':'平台','Multiple':'多用途地点','City':'城市','Colonial Outpost':'殖民前哨站','Derelict Outpost':'废弃哨站'}
gnd={'Colonial Outpost','Derelict Outpost','Outpost','Security Outpost','Mining Base','Campsite','Underground Facility','Onyx Facility','Survey Site','Outlaw Supply Cache','Forward Operating Base','Colonial Bunker','Drug Lab','Derelict Settlement','Distribution Center','Planetary Alignment Facility','Scrapyard','Prison','Abandoned Outpost','Landing Zone','Ground Activation Platform','Spaceport','City','Platform','Cave','Racetrack'}
orbit={'Orbital Station','Orbital Laser Platform','Gateway','Station','RestStop','AsteroidBase','Comm Array'}
other={'Asteroid Field','Asteroid Belt','Asteroid','Mission Area','Racetrack (Community)','Easteregg','NavPoint','Event','Object Container','Unknown','Probe','Unoccupied Territory','Meteorite','Animal Area','Wreck','River'}
special={'levski':'Delamar','seraphimstation':'Crusader','baijinipoint':'ArcCorp','everusharbor':'Hurston','porttressler':'microTech','area18':'ArcCorp','orbituary':'Bloom','ruinstation':'Terminus','grimhex':'Yela','securitypostkareah':'Cellin','orison':'Crusader','lorville':'Hurston','newbabbage':'microTech','covalexshippinghubgundo':'Daymar'}
def physical(x):
 try:return float(x)
 except:return None
def valid(name):
 return bool(name and len(name)<=90 and not re.search(r'[_{}?<>\[\]#]|(?:^\s*[-.\d]+\s*$)|(?:^location[- ])|(?:^jumppoint)|(?:^objectcontainer)|(?:^unknown\b)|(?:^.+(?:test|container)[- ]?\d+$)',name,flags=re.I))
def basekind(n,t,s,b):
 k=key(n)
 if k in ('grimhex','levski','securitypostkareah','covalexshippinghubgundo') or n.startswith(('QV Breaker Station','QV Extraction Station','QV Logistics Station',"People's Service Station",'PYAM-')):return 'orbital'
 if re.search(r'\b(?:Gateway|Orbital|OLP|Space Station|Port Tressler|Everus Harbor|Baijini Point)\b',n,re.I):return 'orbital'
 if t in orbit:return 'orbital'
 if t in gnd and b:return 'surface'
 if b and t not in other and t not in ('Manmade','Manmade_VisibleOnInteraction'):return 'surface'
 return 'other'
data={}
def insert(s,b,n,t,bit,uid='',lat=None,lng=None,qt=None):
 s=s.lower();n=fix(n);b=parent(b,s)
 if not n or s not in ['nyx','pyro','stanton']:return
 k=key(n)
 if not k or k==s:return
 if k in special:b=special[k]
 if k in ['solankiplatform','brushwoodplatform','hartmooreplatform','adminplatform']:b='Crusader';t='Platform'
 if n.endswith(' Gateway'):t='Gateway';b=''
 if re.search(r'^[A-Z]{3}-L[1-5]\b',n):t='Station';b=''
 if t in ('LandingZone','Landing Zone'):t='Landing Zone'
 if t=='Druglab':t='Drug Lab'
 if n.startswith(('QV Breaker Station','QV Extraction Station','QV Logistics Station',"People's Service Station")):t='Station'
 if t not in types:t='Unknown'
 # Merge a parent planet tag only when it unambiguously refers to an existing site on its moon.
 otherrows=[z for z in data if z[0]==s and z[2]==k]
 if len(otherrows)==1 and bit>1:
  e=otherrows[0][1]
  if not b or bodies.get(e,['',''])[1]==b or basekind(n,t,s,b)=='orbital'and basekind(n,data[otherrows[0]]['type'],s,e)=='orbital':b=e
 ix=(s,b,k)
 if ix not in data:data[ix]=dict(name=n,type=t,src=0,num=[0,0,0,0],keys=set(),pos=set(),qt=False)
 r=data[ix]
 r['src']|=bit
 r['num'][{1:0,2:1,4:2,8:3}[bit]]+=1
 if t in ('Gateway','Station','City')and r['type']in ('Unknown','Manmade','Misc','Outpost'):r['type']=t
 if uid:
  a=byID.get(key(uid))
  if a and key(fix(old[a]['en']))==key(n):r['keys'].add(a)
 if lat!=None and lng!=None and -90<=lat<=90 and -180<=lng<=180:r['pos'].add((round(lat,5),round(lng,5)))
 if qt==1:r['qt']=True
for p in get('star-sites'):
 if p.get('Lifecycle')!='active':continue
 insert(p['System'],p['Planet'],p['PoiName'],p['Type'],1,p.get('InternalName'),physical(p.get('Latitude')),physical(p.get('Longitude')),p.get('QTMarker'))
for table,kind in [('cities','City'),('space_stations','Station'),('outposts','Outpost'),('poi','')]:
 for u in get(table)['data']:
  if not u['is_available_live']:continue
  name=u['name']
  if name=='Port Olisar':continue
  insert(u['star_system_name'],u['moon_name']or u['planet_name'],name,kind or u['type'],2)
e=get('eucarte')
for ref,q in e['lieux'].items():
 n,t,s,p=q[:4];kind=e['types'][t]
 if kind in ['Star','Planet','Moon']or n=='Port Olisar':continue
 ps=e['lieux'].get(p);b=ps[0]if ps else ''
 if n in bodies:continue
 if n.startswith(('jumppointturrets','jumppointlocationsecurity')):continue
 insert(s,b,n,kind,4)
# Index shared facility labels as such. Never plot them as a unique coordinate.
for n in ['QV Logistics Station','QV Breaker Station','QV Extraction Station']:
 if not any(r['name']==n for r in data.values()):
  insert('nyx','',n,'Station',8)
# Consolidate only unambiguous aliases whose sources disagree on depth.
for a in list(data):
 s,b,k=a
 if b:continue
 hits=[z for z in data if z[0]==s and z[1] and z[2]==k]
 if len(hits)!=1:continue
 r=data[a];h=data[hits[0]]
 if (r['src']&h['src'])!=0:continue
 h['src']|=r['src'];h['keys']|=r['keys'];h['pos']|=r['pos'];h['qt']|=r['qt'];h['num']=[x+y for x,y in zip(h['num'],r['num'])]
 if h['type'] in ('Manmade','Unknown','Misc','Outpost')and r['type']in ('Station','Gateway','Orbital Station'):h['type']=r['type']
 del data[a]
dups=collections.Counter(k for s,b,k in data)
# Use the same Chinese term rules and stale-record checks as the app.
terms_js="""const {current,translated}=require('./star-big-title-0.3.0/src/site-names.cjs')
const input=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
process.stdout.write(JSON.stringify(input.map(([en,type,zh])=>[current(en),translated(en,type,zh)])))"""
tokens=json.loads(subprocess.run(['node','-e',terms_js],cwd=D,input=dump([[r['name'],r['type'],chinese(r['name'],'')] for r in data.values()]).encode('utf8'),stdout=subprocess.PIPE,check=True).stdout)
local_terms=dict(zip(data,tokens))
catalog=[];safe=[];notes={};stats=collections.defaultdict(collections.Counter)
for (s,b,k),r in data.items():
 n,t,src=r['name'],r['type'],r['src']
 code=next(iter(r['keys']))if len(r['keys'])==1 else next(iter(known[k]))if len(known[k])==1 else ''
 current,local=local_terms[(s,b,k)]
 zh=(chinese(n,code) or local).replace('玛瑙 设施','玛瑙设施')
 scope=basekind(n,t,s,b)
 count=max(r['num'])
 if k=='levski':count=1;scope='orbital'
 reliable=valid(n) and len(k)>=4 and dups[k]==1 and count==1 and len(r['pos'])<=1 and t not in other and (scope!='other' or k in manual)
 if re.search(r'^(?:Abandoned |Wreck |Camp ?Site|Unoccupied Territory|AsteroidArena|ObjectContainer|Supply Cache|Probe |location_|Transit Point |Rock Cave |Sand Cave |Moraine Base #|Dust Devil|Crash Site|Scrapyard #|RAB-|Outpost |Base |Outpost$|Unknown|Cave |Distribution Center$|Forward Operating Base$|Settlement$|Drug Lab$)',n,re.I):reliable=False
 if k in manual and dups[k]==1 and t not in other:reliable=True
 if k in ['levski','ruinstation','checkmate','grimhex']:reliable=True
 if scope=='orbital'and t=='Comm Array':reliable=False
 if not current or (not b and scope!='orbital'):reliable=False
 # A display label never creates a fabricated game identifier.
 lat,lon=next(iter(r['pos'])) if scope=='surface' and len(r['pos'])==1 and count==1 else (None,None)
 status='known' if code else 'new' if reliable else 'reference'
 if status!='reference'and reliable:
  safe.append([n,zh,s,b,scope,t])
 if code and k in manual and manual[k]!=old[code]['zh']:notes[code]=manual[k]
 catalog.append([s,b,n,zh,t,scope,src,count,status,lat,lon,int(r['qt']),bool(reliable)])
 st=stats[s];st['labels']+=1;st[status]+=1;st[scope]+=1;st['named_surface']+=int(scope=='surface'and reliable)
for k,d in old.items():
 if key(fix(d['en']))in manual and old[k]['zh']!=manual[key(fix(d['en']))]:notes[k]=manual[key(fix(d['en']))]
# Keep the corrected label even if the upstream title dictionary is restored separately.
notes['Stanton2b']=bodies['Daymar'][2]=zhExtra['Daymar']
notes.update(GrimHEX=zhExtra['Grim HEX'],RR_CRU_LEO=zhExtra['Seraphim Station'])
catalog.sort(key=lambda r:(r[0],r[1],not r[-1],r[8]=='reference',r[2].lower()))
safe.sort(key=lambda r:r[0].lower())
print({s:dict(stats[s])for s in stats});print('total',len(catalog),'safe',len(safe),'changed translations',len(notes))
print('gaps',[b for b in bodies if not any(x[1]==b and x[5]=='surface'and x[-1]for x in catalog)])
print('sample',[(x[2],x[8])for x in catalog if re.search(r' OL[P]|Levski|Covalex Quarters J6ZZ17|FOE-759|Seraphim Station',x[2])])
(source/'merged-geo.json').write_text(dump({'bodies':bodies,'types':types,'rows':catalog,'stats':stats,'known':notes,'safe':safe}),encoding='utf8')
(title/'sites-5.json').write_text(dump({'overrides':notes,'names':safe})+'\n',encoding='utf8')
head="""'use strict';
// 5.0 local place index. See SOURCES.md. Public names and approximate local references only.
// Rows: system, body, label, zh, kind, area, sources, occurrence, status, lat, lon, qt marker, named.
const SiteGuide5=(()=>{
 const bodies="""+dump(bodies)+";\n const types="+dump(types)+";\n const raw=[\n"+',\n'.join(dump(x)for x in catalog)+"];\n"
script=r""" const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const byBody=new Map(),byName=new Map();
 const systems={stanton:'斯坦顿',pyro:'派罗',nyx:'尼克斯'};
 const aliases={daymar:['戴玛尔','代码尔','戴玛','代马尔'],levski:['利物斯基','利夫斯基','列夫斯基'],area18:['18区','十八区'],orison:['奥利森','奥迪森'],grimhex:['格里姆黑克斯'],seraphimstation:['赤天使','赤天使空间站','炽天使'],ruinStation:['废墟站'],rupturaolp:['Rupture OLP'],orbituary:['讣闻站','轨道讣告']};
 const bodiesByName=new Map();
 for(const [name,[sys,planet,zh,internal]] of Object.entries(bodies)){
  for(const value of [name,zh,internal,...aliases[norm(name)]||[]])bodiesByName.set(norm(value),name)
 }
 const bodyName=value=>bodiesByName.get(norm(value))||'';
 function unpack([system,body,name,zh,type,area,src,count,status,lat,lon,qt,named],id){
  const ref=bodies[body],planet=ref?.[1]||body;
  const row={id,system,body,name,zh,type,area,src,count,status,lat,lon,qt,named,planet};
  row.key=[name,zh,type,types[type],...(aliases[norm(name)]||[])].map(norm).join(' ');
  if(body){if(!byBody.has(body))byBody.set(body,[]);byBody.get(body).push(row)}
  if(named)for(const label of [name,zh,...aliases[norm(name)]||[]]){
   if(!label)continue;const key=system+'|'+norm(label);
   if(byName.has(key)&&byName.get(key)!==row)byName.set(key,null);else byName.set(key,row)
  }
  return row
 }
 const rows=raw.map(unpack);
 const collision=(system,name)=>system+'|'+norm(name);
 const included=new Set(raw.map(t=>collision(t[0],t[2])));
 let stamp='';
 function update(cache){
  if(!cache||!Array.isArray(cache.rows)||typeof cache.stamp!=='string'||stamp===cache.stamp)return false
  const staged=[],seen=new Set(included)
  for(const q of cache.rows){
   if(!Array.isArray(q)||q.length!==8)continue
   const [en,zh,sys,body,area,type,lat,lon]=q,ix=collision(sys,en)
   if(seen.has(ix)||!Object.hasOwn(systems,sys)||typeof en!=='string'||typeof zh!=='string'||typeof type!=='string')continue
   if(body&&bodies[body]?.[0]!==sys||!['surface','orbital'].includes(area)||!Object.hasOwn(types,type))continue
   seen.add(ix);staged.push([sys,body,en,zh,type,area,1,1,'external',lat,lon,0,true])
  }
  byBody.clear();byName.clear();rows.length=0
  for(const item of [...raw,...staged])rows.push(unpack(item,rows.length))
  stamp=cache.stamp;return true
 }
 const find=(sys,name)=>byName.get(String(sys||'').toLowerCase()+'|'+norm(name))||null;
 const search=(sys,body,q='',area='',named=false)=>{
  const k=norm(q),b=bodyName(body);
  if(body&&!b)return [];
  return ((b?byBody.get(b):rows)||[]).filter(x=>(!sys||sys===x.system)&&(!area||x.area===area)&&(!named||x.named)&&(!k||x.key.includes(k)))
 };
 return {bodies,systems,types,rows,find,search,bodyName,norm,update,get stamp(){return stamp}}
})();
if(typeof module!=='undefined')module.exports=SiteGuide5;
"""
(render/'sites-5.js').write_text(head+script.replace("ruinStation:","ruinstation:"),encoding='utf8')