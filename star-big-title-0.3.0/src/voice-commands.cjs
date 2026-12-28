'use strict'
// Every accepted phrase maps to an explicit destination, never to an
// arbitrary command string or a toggle. Do not match partial transcripts.
const vocabulary=Object.freeze({
 'gear.up':['收起起落架|收起落架|把起落架收起来|起落架收起|收轮','gear up|landing gear up|raise the landing gear|retract the gear|retract landing gear'],
 'gear.down':['放下起落架|放起落架|把起落架放下来|起落架放下|放轮','gear down|landing gear down|lower the landing gear|deploy the gear|extend landing gear'],
 'coupled.on':['开启耦合|打开耦合|切回耦合模式|耦合开启|开启耦合模式','coupled mode on|enable coupled flight|couple the ship|switch to coupled mode'],
 'coupled.off':['关闭耦合|解除耦合|切换解耦模式|切到解耦|关闭耦合模式','coupled mode off|disable coupled flight|decouple the ship|switch to decoupled mode'],
 'lights.on':['打开灯光|开启灯光|开灯|开大灯|把灯打开','lights on|turn on the lights|switch on the headlights|headlights on'],
 'lights.off':['关闭灯光|关灯|关大灯|把灯关掉','lights off|turn off the lights|switch off the headlights|headlights off'],
 'vtol.on':['开启垂直起降|切到垂直起降模式|打开垂直起降','vertical mode on|switch to vertical mode|enable vertical takeoff|enable VTOL'],
 'vtol.off':['关闭垂直起降|退出垂直起降模式|收起垂直起降','vertical mode off|exit vertical mode|disable vertical takeoff|disable VTOL'],
 'lock.on':['锁定舱门|舱门上锁|锁上舱门|锁门','lock the doors|lock all doors|secure the doors'],
 'lock.off':['解锁舱门|舱门解锁|解除门锁|解除舱门锁','unlock the doors|unlock all doors|release the door locks'],
 'door.open':['打开舱门|开启舱门|打开所有舱门|把舱门打开','open the doors|open all doors|open the ship doors'],
 'door.close':['关闭舱门|关上舱门|关闭所有舱门|把舱门关上','close the doors|close all doors|close the ship doors'],
 'atc.request':['呼叫塔台|联系塔台|申请起降|请求起飞|请求降落|联系空管','contact ATC|call the tower|request clearance|request landing|request takeoff'],
 'cargo.request':['申请装卸区','request a loading area|request cargo loading|request a cargo loading area']
})
// Calls must address the assistant by name. Ordinary greetings must never
// start a session or turn an otherwise unarmed command into a one-shot.
const latin=['Eason','Eson']
const calls=latin.flatMap(n=>[n,'hi '+n,'hey '+n,'hello '+n,'are you there '+n,n+' are you there'])
const zhCalls=['伊森','依森',...latin].flatMap(n=>['你好'+n,'你好'+n+'啊','嗨'+n,'嗨'+n+'啊','哈喽'+n,n+'啊','嘿'+n,'嘿'+n+'啊','在吗'+n,'你在吗'+n,n+'你好',n+'在吗',n+'你在吗'])
const fixed={
 zh:{wake:['伊森','依森',...calls,...zhCalls],prefix:['伊森','依森','你好伊森','在吗伊森','你在吗伊森','嘿伊森','嘿依森','嗨伊森','嗨Eason','Eason','Eson','hey Eason','hey Eson'],please:['','请','帮我'],cancel:['取消','算了','退出','不用了','停止监听','拜拜','白白','拜拜了','再见','退下','退下吧','先退下','先退下吧','拜拜伊森','白白伊森','伊森拜拜','伊森白白','先这样','不用听了','结束对话']},
 en:{wake:calls,prefix:calls.map(n=>n+' '),please:['','please ','can you '],cancel:['cancel','never mind','stand down','stop listening','bye','bye bye','goodbye','bye Eason','Eason bye','that is all','end conversation']}
}
const clean=t=>t.toLowerCase().replace(/[\s,.?!，。！？]/g,'')
function phrases(lang,continuous){
 const list=[],seen=new Set()
 const {wake,prefix,please,cancel}=fixed[lang]
 function add(text,id,prompt=false){
  const key=clean(text)
  if(seen.has(key))throw new Error('Duplicate voice phrase')
  seen.add(key)
  list.push({text,id,prompt})
 }
 for(const text of wake)add(text,'wake')
 for(const text of cancel)add(text,'cancel')
 for(const [id,variants] of Object.entries(vocabulary)){
  const words=variants[lang==='en'?1:0].split('|')
  for(const word of words){
   for(const p of please)add(p+word,id)
   if(continuous)for(const lead of prefix)add(lead+word,id,true)
  }
 }
 return list
}
const encode=list=>list.map(row=>row.text).join('\n')+'\n.\n'
module.exports={vocabulary,phrases,encode}
