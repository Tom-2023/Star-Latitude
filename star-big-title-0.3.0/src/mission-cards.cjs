'use strict'
const {entry,label,nyxPlanet}=require('./site-rules.cjs')
const {solarReading}=require('./solar-time.cjs')
const {table:clock}=require('./clock-library.cjs')
const dict=require('./data/locations.json')
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
const bodies={Daymar:entry({id:'Stanton2b'}).zh,Aberdeen:'阿伯丁',Crusader:'十字军',Nyx:'尼克斯星系'}
const row=id=>dict[id]||{}
function profile(p,frame={}){
 const en=label(p),id=entry(p)?.id||p?.id||'',text=id+' '+en
 const parent=frame.hierarchy?.findLast(n=>/^(?:Stanton[1-4][a-z]|Pyro[1-6][a-z]?)$/i.test(n.id||''))
 const moon=id.match(/Stanton[1-4][a-z](?=_)/i)?.[0]||parent?.id
 const tell=(body,zh,en,re,related=true)=>({body:{en:body,zh:bodies[body]||row(moon).zh||body},zh,en,re,related})
 if(/OLP$| PAF-[IV]+$|^Outpost_(OLP|PAF)_/i.test(text.trim())){
  const isLaser=/OLP/i.test(text)
  const body=/Lamina|Attritus/i.test(text)?'Daymar':/Ruptura|Vivere/i.test(text)?'Aberdeen':row(moon).en
  if(body)return tell(body,isLaser?'哈索尔轨道激光平台':'哈索尔地面校准站',isLaser?'Hathor · Orbital Laser':'Hathor · Alignment',/hathor|orbital laser|alignment facilit|轨道激光|校准站|哈索尔|哈托尔/i,false)
 }
 if(/_ASD_Delve_Facility_|^Onyx Facility/i.test(id)||/^Onyx Facility/i.test(en)){
  const sector=en.match(/\bS([1-4])([A-Z])\d+\b/i)
  const b=row(moon||sector&&('Stanton'+sector[1]+sector[2].toLowerCase())).en
  if(b)return tell(b,'ASD 玛瑙设施','ASD · Onyx Facility',/\bASD\b|onyx|玛瑙设施|玛瑙 设施|Hockrow/i,false)
 }
 if(/FloatingIsland_(Solanki|Hartmoore|Brushwood|AdminCenter)/i.test(id)||/^(?:Solanki|Hartmoore|Brushwood)(?: Platform)?$/i.test(en))return tell('Crusader','围攻奥里森','Siege of Orison',/siege of orison|orison platforms under attack|retake the platforms|围攻奥[里利迪]森/i)
 if(/Nyx_TSG_QVExtractionStation|QV Extraction Station/i.test(text))return tell('Nyx','战术打击群','Seeking Tactical Strike Group',/tactical strike group|战术打击群|战术小队|Gabe Windell/i)
 if(/Nyx_Rockcracker|QV Breaker Station/i.test(text))return tell('Nyx','碎岩行动','Rock Cracker',/rock ?cracker|QV breaker|碎岩|碎石行动/i)
 return null
}
const safe=v=>String(v||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,160)
function missionCards(p,frame,mode,context,now=Date.now(),skipBody=false){
 const spec=profile(p,frame)
 if(!spec||mode==='off')return null
 const title=safe(frame.contract?.title),obj=safe(frame.contract?.objective)
 const specific=[label(p),entry(p)?.zh].map(norm).filter(n=>n.length>=4)
 const linked=Boolean(title&&(spec.re.test(title)||spec.re.test(obj)||specific.some(k=>norm(obj).includes(k)||norm(title).includes(k))))
 const task={zh:spec.zh,en:spec.en,kind:linked?'tracked':spec.related?'related':'site',title:linked?title:'',objective:linked?obj:''}
 const local=spec.body.en==='Nyx'?{}:solarReading(clock,label(p),spec.body.en,now)
 const ms=Number(frame.game_time_unix_ms),game=Number.isSafeInteger(ms)&&ms>946684800000&&ms<253402300800000
 const basis=local.time?local:{time:new Date(game?ms:now).toISOString().slice(11,16),timeBasis:game?'gameUTC':'deviceUTC',timeZone:'UTC'}
 const common={...basis,timeLabel:basis.timeBasis==='reference'?'参考时间':basis.timeBasis==='local'?'当地时间':'UTC',owner:'',faction:'',maker:'',slogan:'',dealers:[],brands:[],gateStep:'',trail:[]}
 const next={...common,missionStep:'site',mission:task,trail:[spec.body],...context}
 if(spec.body.en==='Nyx')return {...next,trail:[]}
 if(skipBody)return next
 return {...common,missionStep:'body',mission:null,system:'',body:'',title:mode==='zh'?spec.body.zh:spec.body.en.toUpperCase(),subtitle:mode==='both'?spec.body.zh:'',nextCard:next}
}
// Only the reported arrival is eligible. A chart selection, a body ancestor,
// a gate exit and a similarly named QV station cannot start a briefing.
function arrivalFilm(place,frame={},exit=null){
 if(!place||exit)return null
 const name=profile(place,frame)?.en
 if(name==='Seeking Tactical Strike Group')return 'tsg'
 if(name==='Hathor · Orbital Laser'||name==='Hathor · Alignment')return 'hathor'
 if(name==='ASD · Onyx Facility')return 'onyx'
 if(name==='Siege of Orison')return 'orison'
 const p=entry(place),key=String(p?.id||place.id||''),en=label(place)
 if(nyxPlanet(place))return 'nyx'
 if(/^Orison$/i.test(en)||/^Stanton2_Orison$/i.test(key))return 'orison'
 return null
}
function destinationFilm(place,frame,exit){
 const old=arrivalFilm(place,frame,exit)
 if(old==='nyx'||old==='tsg')return old
 return require('./arrival-watch.cjs').resolve(place,frame,exit)||old
}
module.exports={missionCards,profile,arrivalFilm,destinationFilm}
