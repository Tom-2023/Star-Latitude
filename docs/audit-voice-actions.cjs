'use strict'
// Offline only. Load the specified source snapshot and substitute a recorder for all game requests.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]||'.')
const location=path.resolve(process.argv[3]||'out/qa053/compliance063/commands.md')
const p=path.join(root,'MERIDIAN-1.2/app/src')
const vocab=require(path.join(root,'star-big-title-0.3.0/src/voice-library.cjs'))
const guard=require(path.join(p,'voice-guard.cjs')),extra=require(path.join(p,'voice-actions.cjs')).table
const {commandMap}=require(path.join(p,'telemetry/commands.cjs'))
const ids=[...Object.keys(guard.actions),...Object.keys(extra)]
const sample=(lang,desk)=>{
 const map=new Map()
 for(const x of vocab.build(lang,desk).byName.values()){
  if(['wake','cancel'].includes(x.id))continue
  if(!map.has(x.id)||['切到舰桥','switch to Bridge','第一层','第1层','一层','level one','level 1','deck one','打开实体控制台','警报音量调到五十','伊森音量调到五十','跳到三十秒','seek to thirty seconds','切到驾驶舱','pilot seat'].includes(x.text))map.set(x.id,x)
 }
 return map
}
const zh=new Map([...sample('zh',false),...sample('zh',true)]),en=new Map([...sample('en',false),...sample('en',true)])
for(const desk of [false,true]){
 for(const row of vocab.build('en',desk).byName.values()){
  const cn=zh.get(row.id)
  if(cn&&cn.value!==undefined&&cn.value===row.value&&en.get(row.id)?.value!==row.value)en.set(row.id,row)
 }
}
const types=k=>[...zh.values()].filter(x=>x.kind===k).map(x=>x.id)
assert.deepEqual([...zh.keys()].sort(),[...en.keys()].sort())
assert.deepEqual([...types('base'),...types('control')].sort(),ids.slice().sort())
assert.deepEqual([ids.length,types('view').length,types('desk').length],[55,32,12])
const gun={fcstagger:'staggeredFire',fcgimbal:'gimbalsLocked',fclag:'useLagPips',fclight:'lightAmplification',fcline:'precisionLines',fcsingle:'useSinglePips',fcfade:'useFadingPips'}
function fixture(id){
 const [key,target]=guard.actions[id]||[extra[id].key,extra[id].target]
 const m={flags:{hasVehicle:true},ship:{className:'offline',role:'Mining Salvage'},context:{role:'PILOT',game:'IN_GAME',motion:'SEATED',seatName:'audit',menuOpen:false,op:'FLIGHT',gear:'DEPLOYED',vtol:'DEPLOYED',lights:false,door:'CLOSED',doorLock:'UNLOCKED',hud:false,transformation:'DEPLOYED',power:{engine:true,shield:true,weapon:true,main:true}},control:{token:'1-2-3',keys:[key]},flight:{masterMode:'SCM',ifcs:{coupled:false,gSafe:true,esp:true,proximity:true}},weapons:{available:true}}
 const c=m.context
 if(gun[key]){c.turret=true;c.role='GUNNER';c.op='TURRET';m.weapons[gun[key]]=!target}
 if(key==='gear'||key==='vtol')c[key]=target?'RETRACTED':'DEPLOYED'
 if(key==='dooropen'||key==='doorclose')c.door=target?'CLOSED':'OPENED'
 if(key==='lock')c.doorLock=target?'UNLOCKED':'LOCKED'
 if(['hud','lights'].includes(key))c[key]=!target
 if(['engine','power','weapon','shield'].includes(key))c.power[key==='power'?'main':key]=!target
 if(['gsafe','coupled','esp','assist'].includes(key))m.flight.ifcs[({gsafe:'gSafe',assist:'proximity'})[key]||key]=!target
 if(key==='scm')m.flight.masterMode='NAV'
 if(key==='flymode')c.op='QUANTUM_NAVIGATION'
 if(key==='wingout')c.transformation='RETRACTED'
 return {m,key}
}
async function run(){
 const out=[]
 for(const [title,list] of [['游戏动作 · 驾驶与空管',Object.keys(guard.actions)],['游戏动作 · 供电、模式、辅助与炮手设置',Object.keys(extra)],['星纬的仪表、回放与查询',types('view')],['星纬的桌面操作',types('desk')]]){
  out.push('### '+title+'（'+list.length+'）','','| 中文示例 | English example | 指令 ID | '+(ids.includes(list[0])?'模拟席位下的一种游戏动作':'处理位置')+' |','|---|---|---|---|')
  for(const id of list){
   let effect='仅星纬'
   if(ids.includes(id)){
    const {m,key}=fixture(id)
    const permitted=commandMap(m,{has:()=>true})
    assert.ok(permitted[key],id+' not mapped as '+key)
    effect=permitted[key]
    assert.equal(commandMap(m,new Set())[key],undefined,id)
    assert.equal(commandMap(m,new Set([effect]))[key],effect,id)
    let calls=[]
    const api=guard.create({frame:()=>m,pilot:()=>true,allowVoice:s=>s===signal,manual:(k,token,how)=>{calls.push([k,token,how]);return 'OK'}})
    const seat=api.voiceSeat(),signal=new AbortController().signal
    if(guard.create.toString().includes('allowVoice')){
     assert.equal(await api.voice(id,seat),'blocked',id)
     assert.equal(await api.voice(id,seat,new AbortController().signal),'blocked',id)
     assert.equal(calls.length,0,id)
    }
    assert.equal(await api.voice(id,seat,signal),'sent',id)
    assert.deepEqual(calls,[[key,m.control.token,'voice']],id)
    m.control.keys=[]
    await api.voice(id,seat,signal)
    assert.equal(calls.length,1,id)
    effect='<code>'+effect+'</code>'
   }
   const clean=s=>s.replaceAll('|','&#124;')
   out.push('| '+clean(zh.get(id).text)+' | '+clean(en.get(id).text)+' | <code>'+id+'</code> | '+effect+' |')
  }
  out.push('')
 }
 fs.mkdirSync(path.dirname(location),{recursive:true});fs.writeFileSync(location,out.join('\n'))
 console.log('PASS',zh.size,'distinct bilingual command families;',ids.length,'offline game actions each mapped once and blocked with empty action lists. No game connection.')
}
run().catch(e=>{console.error(e);process.exitCode=1})
