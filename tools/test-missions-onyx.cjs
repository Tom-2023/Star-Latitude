// node tools/test-missions-onyx.cjs [--voice]
// Offline route selection tests. Optional local titles are never transmitted.
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
global.window={}
const base=path.join(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
require(path.join(base,'mission-film.js'))
require(path.join(base,'mission-film-onyx.js'))
const {SLOnyx:O,SLMissionFilm:M}=window
const tasks={
  P1M1:'personnel',P1M2:'engineering',P1M3:'research',
  P2M1:'engineering',P2M2:'research',P2M3:'research',P2M4:'engineering',
  P2M1_Repeat:'engineering',P2M2_Repeat:'research',P2M3_Repeat:'research',P2M4_Repeat:'engineering',
  P3M1:'dual',P3Repeat:'dual',ItemGathering_ASD:'research',RAIN_CollectResources_YormandiEyes:'yormandi',
  bhg_bounty_title_ASD_Engineering_001:'engineering',bhg_bounty_title_ASD_Research_001:'research'
}
const source=process.env.MISSION_ONYX_SOURCE||path.join(__dirname,'../out/qa1226/mission-onyx-source.txt')
const dump=new Map(fs.existsSync(source)?fs.readFileSync(source,'utf8').replace(/^\ufeff/,'').split(/\r?\n/).map(x=>[x.split('=')[0].toLowerCase().replace(/,p$/,''),x.slice(x.indexOf('=')+1)]):[])
const active={id:'test',total:3,completed:1}
const check=(c,expected)=>assert.equal(O.match(c),expected,JSON.stringify(c))
let live=0
for(const [key,to] of Object.entries(tasks)){
 const k=key.startsWith('P')?'Hockrow_FacilityDelve_'+key+'_title':key.startsWith('bhg_')?key:key+(key.endsWith('Eyes')?'_Title_001':'_Title')
 for(const field of ['title','template','templateId','titleKey','contractTemplate'])check({...active,[field]:'@'+k},to)
 if(dump.size){
  const title=dump.get(k.toLowerCase())
  assert.ok(title,k)
  check({...active,title},to)
  check({tracked:true,title:title.replace(/\\n/g,'\n')},to)
  live++
 }
}
const dual='约里特卷宗：海伯利安项目<EM4>[蓝图]</EM4>'
for(const [title,to] of Object.entries({
 'Jorrit Dossier: Project Hyperion':'dual','Jorrit Dossier: Updated Power Usage Data':'engineering',
 'Jorrit Files: Onyx Personnel Files':'personnel','Jorrit Dossier: Lab Sample':'research',
 'Obtain Yormandi Eyes':'yormandi','已验证赏金：守卫\n[玛瑙设施赏金 - 研究翼楼]':'research',
 '约里特卷宗：实验复现':'dual','@Hockrow_FacilityDelve_P3M1_title,P':'dual'
}))check({...active,title},to)
check({id:'ff1673f2-fa07-47b8-8d3f-2a1435dc9279'},'dual')
for(const c of [
 null,{}, {title:dual}, {id:'00000000-0000',title:dual}, {id:0,title:dual},
 ...['active','tracked','accepted'].map(field=>({...active,title:dual,[field]:false})),
 ...['failed','expired','offered','abandoned','cancelled','completed'].map(status=>({...active,title:dual,status})),
 {...active,title:dual,completed:3}, {...active,title:dual,template:'RAIN_CollectResources_YormandiEyes'},
 ...['778k','Yormandi','大蛇','海伯利安','玛瑙设施','Need More Research Data','TheCollector_Recipes_Title_SlimyLMG','bhg_bounty_title_FPS_intro','from '+dual,'constructor','__proto__','[玛瑙设施赏金 - 工程翼楼]'].map(title=>({...active,title,description:dual,reward:778000}))
])check(c,'')
const dumpFile=path.join(__dirname,'../out/qa1226/mission-onyx-voice')
const speakers=O.spoken()
assert.equal(speakers.R6[1],'九层中庭有部直梯  坐回一层才能进站点 B')
assert.equal(speakers.O2[1],'走对了翼楼  你能省下半趟路')
const used=new Set()
assert.ok(M.has('onyx'))
assert.equal(O.scenarios().length,20)
for(const {id,route} of O.scenarios()){
 const info=M.info('onyx',id),sheet=O.sheet(id)
 assert.equal(info.route,route)
 assert.equal(info.speaker[1],'Nora Reed')
 assert.ok(sheet.length>2)
 let last=0
 for(const {id:key,zh,en,start,end} of sheet){
  assert.ok(start>=last&&end>start&&end<=info.duration,id)
  assert.ok(Math.abs(speakers[key][0]-(end-start))<.001)
  assert.deepEqual(speakers[key].slice(1),[zh,en])
  used.add(key);last=end
 }
 assert.ok(!sheet.some(c=>c.id.startsWith(route==='yormandi'?'D':'Y')))
 const cues=M.script('onyx',id)
 for(const row of sheet){
  const text=cues.filter(c=>c[0]>=row.start&&c[1]<=row.end)
  assert.ok(text.length>=1&&text.length<=2)
  assert.equal(text[0][0],row.start)
  assert.equal(text.at(-1)[1],row.end)
  assert.equal(text.map(c=>c[2]).join(''),row.zh.slice(0,text[0][2].length)+row.zh.slice(text[0][2].length).trimStart())
  assert.equal(text.map(c=>c[3]).join(' '),row.en)
  assert.ok(text.every(c=>c[1]-c[0]>1.789))
 }
}
assert.equal(used.size,Object.keys(speakers).length)
for(const mode of ['phone','desktop']){
 window.latitudeUnit=mode
 for(const phoneBriefings of [false,undefined,true,1,'true']){
  window.latitudePrefs={phoneBriefings}
  const ok=mode==='desktop'||phoneBriefings===true
  assert.equal(M.has('onyx'),ok)
  assert.equal(M.list().length,Number(ok))
  if(!ok)assert.equal(M.mount({isConnected:true},{id:'onyx'}),null)
 }
}
delete window.latitudeUnit
delete window.latitudePrefs
console.log('Onyx OK:',Object.keys(tasks).length,'templates;',live,'local names;',O.scenarios().length,'routes;',used.size,'reusable lines; phone opt-in')
if(process.argv.includes('--voice')){
 fs.mkdirSync(path.dirname(dumpFile),{recursive:true})

const file=path.resolve(__dirname,'../out/qa1226/mission-onyx-voice')
const rows=window.SLOnyx.spoken(),routes=window.SLOnyx.scenarios()
const voice='Nora Reed / 诺拉·里德'
const ids=Object.entries(rows)
const entry=ids.map(([id,[duration,zh,en]])=>({id,duration,zh,en}))
const routesById=Object.fromEntries(routes.map(({id})=>[id,window.SLOnyx.sheet(id)]))
const table=['id\tslot_sec\tEnglish\t中文\tused_in',...entry.map(({id,duration,zh,en})=>[id,duration,en,zh,Object.keys(routesById).filter(k=>routesById[k].some(r=>r.id===id)).join(' ')].join('\t'))]
fs.writeFileSync(file+'.tsv','\ufeff'+table.join('\r\n')+'\r\n')
fs.writeFileSync(file+'.json',JSON.stringify({voice,entry,routesById},null,2)+'\n')
fs.writeFileSync(file+'-en.txt',entry.map(e=>e.en).join('\r\n\r\n')+'\r\n')
console.log(ids.length,entry.reduce((sum,e)=>sum+e.en.length,0),'characters',entry.reduce((sum,e)=>sum+e.en.split(/\s+/).length,0),'words')
for(const [id,track] of Object.entries(routesById)) console.log(id,track.at(-1).end+.54,track.map(c=>c.id).join(' '))

}
