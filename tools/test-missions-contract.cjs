'use strict'
// Offline verification. No credentials, no network and no edits to live game files.
// node tools/test-missions-contract.cjs [--live] [--global=<path to a local LIVE global.ini>]
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const contract=require('../star-big-title-0.3.0/src/contract-reference.cjs')
const meridian=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const {gauges}=require(path.join(meridian,'mobile-model.cjs'))
const rawTitle='特种任务：验证任务 <EM3>100 REP</EM3><EM4>[蓝图]</EM4>'
const note=String.raw`任务说明\n行动区域：十字军\n敌对势力：九尾\n装备规格：轻装\n内部文本 NEVER_FORWARD\n************ <EM4>[任务蓝图奖励]</EM4> *****\n*数据来自：scmdb.net，反馈群 123456789\n\n<EM4>包含多个蓝图池<EM4>\n任务地点位于斯坦顿时\n- 开普勒 Kepler 93\n任务地点位于派罗时\n- 救生艇 Neptune`
const simple=title=>title+'<EM4>[蓝图]</EM4>'
const title=rawTitle.replace(/<\/?EM\d+>/g,'')
const fixture=['Mock_A_Title='+rawTitle,'Mock_A_Desc='+note,
 'Mock_B_Name='+simple('协助 ~mission(Site) [阵营 A]'),'Mock_B_desc='+note,
 'Mock_C_Title='+simple('协助 ~mission(Site) [阵营 B]'),'Mock_C_desc='+note.replace('Neptune','Moon'),
 'Mock_D_Title='+simple('只有标签'),'Mock_D_Desc=没有可核对来源',
 'Mock_E_Title='+simple('恶意数据'),'Mock_E_Desc='+note.replace('Neptune','<img src=x onerror=alert()>'),
 'Mock_F_Title='+simple('多组条件'),'Mock_F_Desc='+note.replace('派罗时','派罗时 <script>'),
 'Mock_G_Title='+simple('同名称'),'Mock_G_Desc='+note,
 'Mock_H_Title=同名称','Mock_H_Desc=未标注合约',
 'Mock_I_Title='+simple('隐藏段落'),'Mock_I_Desc='+note.replace('任务地点位于派罗时','误入未识别条件')].join('\r\n')
function check(){
 const data=contract.build(fixture,12),lookup=contract.index(data)
 const card=lookup({title})
 assert.equal(card.state,'pool')
 assert.equal(card.rep,100)
 assert.deepEqual(card.fields,[['region','十字军'],['hostile','九尾'],['loadout','轻装']])
 assert.deepEqual(card.rows,['\t任务地点位于斯坦顿时','开普勒 Kepler 93','\t任务地点位于派罗时','救生艇 Neptune'])
 assert.equal(card.credit,true)
 assert.doesNotMatch(JSON.stringify(data),/NEVER_FORWARD|123456789|<img|script>/)
 for(const x of ['@Mock_A_Title','特种任务:验证任务',title,rawTitle])assert.equal(lookup({title:x}),card)
 assert.equal(lookup({title:'协助 小镇 [阵营 A]'}).rows.at(-1),'救生艇 Neptune')
 assert.equal(lookup({title:'协助 小镇 [阵营 B]'}).rows.at(-1),'救生艇 Moon')
 assert.equal(lookup({title:'协助 小镇 [阵营 C]'}),undefined)
 assert.equal(lookup({title:'同名称'}).state,'ambiguous')
 for(const key of ['恶意数据','隐藏段落','只有标签','多组条件'])assert.equal(lookup({title:key}).state,'marked')
 assert.equal(lookup({title:'只有金额',amount:778000}),undefined)
 assert.equal(lookup({title:'未知[蓝图]'}).state,'marked')
 assert.equal(lookup({title:'特种任务:验证任务 A'}),undefined)
 assert.equal(lookup({title:'__proto__'}),undefined)
 assert.equal(lookup({}),undefined)
 console.log('PASS local parser, conditional pools, conflicting names, markup and privacy.')
 const model={source:'live',contract:{title,id:'PRIVATE_IDENTIFIER',giver:'安保',objective:'查看主站',completed:2,total:5,endsAt:1900000000000,reference:{...card,secret:'PRIVATE_IDENTIFIER',path:'NEVER_FORWARD'}}}
 const project=gauges(),out=()=>JSON.parse(JSON.stringify(project(model))).contract
 const first=out(),second=out()
 assert.ok(first.refRevision&&first.reference.rows.length===4)
 assert.equal(first.endsAt,model.contract.endsAt)
 assert.equal(first.refRevision,second.refRevision)
 assert.equal(second.reference,undefined)
 assert.doesNotMatch(JSON.stringify(first),/NEVER_FORWARD|PRIVATE_IDENTIFIER|123456789/)
 model.contract.title='下一份';model.contract.reference=undefined
 assert.equal(out().refRevision,undefined)
 model.contract.reference=card
 const next=out()
 assert.notEqual(next.refRevision,first.refRevision)
 assert.equal(next.reference.rows.length,4)
 const saved=Date.now
 try{Date.now=()=>saved()+4600;assert.ok(out().reference)}finally{Date.now=saved}
 console.log('PASS phone revision boundary, narrowing, resynchronization, no raw game ID or local path.')
 const {withContext}=require(path.join(meridian,'telemetry/context.cjs'))
 const {buildLiveModel}=require(path.join(meridian,'telemetry/flight-model.cjs'))
 for(const expiry of [1900000000000,'1900000000000',0,-1,2,Number.POSITIVE_INFINITY,undefined]){
   const raw={actor:{state:{_contract:{title,contractId:'test',currentObjective:{text:'任务目标'},endsAtUnixMs:expiry}}}}
   const now=Date.now(),m=withContext(buildLiveModel(raw,now),raw)
   assert.equal(m.contract.endsAt,Number(expiry)===1900000000000?1900000000000:undefined)
   assert.equal(m.contract.objective,'任务目标')
 }
 console.log('PASS optional UTC deadline and original objective in the telemetry adapter.')
}
async function live(){
 const explicit=process.argv.find(k=>k.startsWith('--global='))?.slice(9)
 const cfg=explicit?{root:path.resolve(explicit,'../../../..')}:{appData:process.env.APPDATA}
 const reader=contract.create(cfg)
 const timer=setTimeout(()=>{throw Error('worker timed out')},32000)
 try{
  const started=performance.now(),sum=await reader.refresh()
  assert.ok(sum?.descriptions,'No accessible LIVE localization file')
  const elapsed=Math.round(performance.now()-started)
  const h={title:'需要战术打击群'},a=reader(h)
  const start=performance.now()
  for(let i=0;i<50000;i++)assert.equal(reader(h),a)
  console.log('LIVE index',sum,'worker',elapsed+'ms','50k cached lookups',Math.round((performance.now()-start)*10)/10+'ms')
  await reader.refresh();assert.equal(reader(h),a)
  if(!explicit)return
  const text=fs.readFileSync(explicit,'utf8')
  const idx=contract.index(contract.build(text))
  const stats={};let n=0,maxBytes=0
  for(const line of text.split(/\r?\n/)){
   const k=line.split('=',1)[0]
   if(!/\[(?:lv[. ]?\d+\s*)?蓝图\]/i.test(line)||! /_(title|name)(_|,|$)/i.test(k))continue
   const title=line.slice(k.length+1).replace(/~mission\([^)]+\)/gi,'Nora R.').replace(/<\/?em\d+>/ig,'').replace(/\\n/g,'\n')
   const ref=idx({title}),exact=idx({title:'@'+k})
   assert.ok(ref&&exact,k)
   stats[ref.state]=(stats[ref.state]||0)+1
   if(ref.state==='pool')assert.deepEqual(ref.rows,exact.rows,k)
   if(ref.state==='related')assert.ok(ref.variants.some(v=>JSON.stringify(v.rows)===JSON.stringify(exact.rows)),k)
   if(ref.rows)assert.ok(ref.credit)
   if(ref.rows||ref.variants)assert.doesNotMatch(JSON.stringify(ref),/反馈群|联系方式|https?:|\.exe|<EM4>|\.ini/i)
   maxBytes=Math.max(maxBytes,Buffer.byteLength(JSON.stringify(ref)));n++
  }
  assert.equal(n,sum.marked)
  console.log('PASS prepared HUD labels',n,stats,'largest reference',maxBytes,'bytes')
 }finally{clearTimeout(timer)}
}
check()
if(process.argv.includes('--live')||process.argv.some(x=>x.startsWith('--global=')))live().catch(e=>{console.error(e);process.exitCode=1})
