const {table}=require('./clock-library.cjs')
const {solarReading,solarKey}=require('./solar-time.cjs')
const {sites,owners} = require('./data/location-industry-data.json')
const dictionary = require('./data/locations.json')
const {entry:lookupTitle}=require('./site-rules.cjs')
const normalized = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'')
const key = place => solarKey(dictionary[place?.id]?.en || place?.display_name || place?.displayName || lookupTitle(place)?.en || place?.id)
const mod = (a,b) => ((a%b)+b)%b
const deg = value => value*180/Math.PI

function localTime(body, longitude, now) {
  const {bodies}=table
  if (!body?.rate || !bodies[body.star]) return null
  const [x,y,z] = bodies[body.star].coordinates.map((v,i)=>v-body.coordinates[i])
  const [w,qx,qy,qz] = body.quaternion
  const sunX=(1-2*qy*qy-2*qz*qz)*x+(2*qx*qy-2*qz*w)*y+(2*qx*qz+2*qy*w)*z
  const sunY=(2*qx*qy+2*qz*w)*x+(1-2*qx*qx-2*qz*qz)*y+(2*qy*qz-2*qx*w)*z
  const meridian=mod(deg(Math.atan2(sunY,sunX)-(body.frame==='bodyXYZ'?0:Math.PI/2)),360)
  const cycles=(now-Date.UTC(2020,0,1))/(body.rate*3600000)
  const hourAngle=mod(360-mod(cycles,1)*360-body.correction-mod(longitude-meridian,360),360)
  const minutes=Math.floor(mod(180-hourAngle,360)*4)
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
}

function locationContext(place, frame, now = Date.now()) {
  const {bodies,places}=table
  const id=key(place)
  const parents=(frame?.hierarchy||[]).map(key)
  const candidates=places[id] || []
  const parent=parents.slice().reverse().map(p=>bodies[p]).find(b=>b?.rate)
  const exact=candidates.find(p=>parents.includes(p.body))||(!parent&&candidates.length===1?candidates[0]:null)
  const body=bodies[id]||bodies[exact?.body]||parent
  const solar=solarReading(table,id,body?.name,now)
  // Resolve once on the computer that handles the arrival. Neither the
  // star map nor solar events should inherit a machine clock as local data.
  const when=new Date(Number(now))
  const wall=Number.isFinite(when.getTime())?when:new Date()
  const hhmm=n=>String(n).padStart(2,'0')
  const reading=solar.time?solar:{timeBasis:'deviceLocal',time:hhmm(wall.getHours())+':'+hhmm(wall.getMinutes())}
  const time=reading.time
  const timeLabel=reading.timeBasis==='deviceLocal'?'本机时间':reading.timeBasis==='local'?'当地时间':'参考时间'
  const system=parents[0]?.replace(/(?:solar)?system$/,'')
  const rows=sites.filter(s=>normalized(s.name)===id&&(!system||normalized(s.system)===system))
  const row=rows.length===1?rows[0]:rows.find(s=>parents.includes(normalized(s.planet)))
  const owner=row?.owner||owners[id]||(parents.includes(id)?parents.map(p=>owners[p]).find(Boolean):'')||''
  const maker=frame?.ship?.manufacturer||({RSI:'Roberts Space Industries',MISC:'MISC',ANVL:'Anvil Aerospace',AEGS:'Aegis Dynamics',ORIG:'Origin Jumpworks',DRAK:'Drake Interplanetary',CRUS:'Crusader Industries',MRAI:'Mirai'})[frame?.ship?.className?.split('_')[0]]||''
  const trail=(frame?.hierarchy||[]).slice(0,-1).slice(0,4).map(v=>{
    const row=lookupTitle(v)||dictionary[v.id],n=key(v).replace(/(?:solar)?system$/,'')
    return {zh:row?.zh||({stanton:'斯坦顿',pyro:'派罗',nyx:'尼克斯'})[n]||'',en:({stanton:'Stanton',pyro:'Pyro',nyx:'Nyx'})[n]||row?.en||v.display_name||''}
  }).filter(v=>v.en&&normalized(v.en)!==id)
  const slogan=/roberts|rsi/i.test(maker)?'Delivering the Stars since 2075':/misc/i.test(maker)?'Built-for Life':''
  return {...reading,trail,time,timeLabel,system:system||'',body:body?.name||'',owner,faction:row?.faction||'',brands:row?.brands||[],dealers:row?.dealers||[],maker,slogan}
}
module.exports={locationContext,localTime}