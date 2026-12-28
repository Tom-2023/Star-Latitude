'use strict'
// Local-only desktop assistant. Never forward typed requests to the game.
// Settings are passed to the same schema, persistence and side effects as the UI.
const {build,resolve,norm,isIntent}=require('./voice-library.cjs')
const {switches,choices,number,helpTarget}=require('./voice-home.cjs')
const actions=['desk.dock','desk.page','desk.find','desk.topic','desk.learn']
function lookup(text,lang){
 if(typeof text!=='string'||!['zh','en'].includes(lang)||text.length>100)return {}
 text=text.normalize('NFKC').trim()
 if(/[-+−.]\s*\d|\d\s*[.]\s*\d/.test(text))return {}
 // Model numbers such as iPhone 15, and the numeral in Nyx 1, are
 // part of a name. Don't feed them into volume or playback parsing.
 // Permit numeric period labels without making bare numbers commands.
 if(lang==='zh')text=text.replace(/(近|最近|过去)(1|3|7|30|24)(?=天|日|小时|个月|月|周)/g,(_,lead,n)=>lead+number(+n,true))
 const named=/(?:尼克斯|nyx|iphone|ipad|安卓|苹果|鸿蒙|android|harmony|华为)/i.test(text)
 if(lang==='zh'&&!named){
  const clock=/^(?:跳到|定位到|回放到)?\s*(\d{1,2})[:：](\d{2})$/.exec(text)
  if(clock){
   if(+clock[1]>60||+clock[2]>59||+clock[1]>30&&+clock[2])return {}
   text='跳到'+(+clock[1]?number(+clock[1],true)+(+clock[2]?'分':'分钟'):'')+(+clock[2]||!+clock[1]?number(+clock[2],true)+'秒':'')
  }else if(/\d/.test(text)){
   const numeric=/^(.*?(?:音量调到|音量设为|跳到|快进|后退|回放到第|往回退|往后跳))(百分之)?(\d{1,3})(%|分钟|秒|分(\d{1,2})秒)?$/.exec(text)
   if(!numeric||+numeric[3]>100||numeric[5]&&+numeric[5]>59)return {}
   const [,stem,pct,n,suffix='',second]=numeric
   if((pct||suffix==='%')&&!stem.includes('音量'))return {}
   text=stem+(pct||'')+number(+n,true)+(second?+second?'分'+number(+second,true)+'秒':'分钟':suffix==='%'?'':suffix)
  }
 }
 const clean=norm(text)
 if(!clean||/(不要|别|不用|取消|不想|先不|不准|禁止|等一下|停止监听|不要再|donot|dont|nevermind|cancel)/i.test(clean))return {}
 const q=resolve(text,lang,true)
 if(q?.id==='desk.dock'&&q.value==='folder'&&/可以不|先别|只想知道/.test(text))return {}
 if(lang==='zh'&&!q&&/(?:妙联宝|妙连宝|妙莲宝|秒联宝|喵联宝|星纬按键|星纬插件|妙聯寶|星緯按鍵|mirabox|streamdock)/i.test(clean)){
  // A paraphrase can show the guide. Only a listed folder request opens Explorer.
  const words=clean.replace(/(?:妙联宝|妙连宝|妙莲宝|秒联宝|喵联宝|妙聯寶|mirabox|streamdock)/ig,'妙联宝')
  const target=/(?:搜不到|不显示|装不上|找不着|没找到|找不到|没反应|连不上|连不起来|无法连接|连接失败|没有按键|按键在哪|连接有问题|自检)/.test(words)?'妙联宝连接自检':
   /(?:怎么|如何|不会|步骤|教程|哪里|在哪|拖动|拖到)/.test(words)?'妙联宝怎么连接':''
  if(target)return {word:resolve(target,lang,true)}
 }
 if(q?.kind==='desk'&&(actions.includes(q.id)||!/[?？]|[吗么呢]$/.test(text.trim())))return {word:q}
 if(/[？?]|怎么|如何|哪|教程|不会|想学|怎么弄/.test(text)){
  const stem=clean.replace(/^(?:你好|嘿|在吗|hey)?(?:eason|eson|依森|伊森)/,'').replace(/^(?:(?:麻烦|那个|请|请问|你知道|你能|帮我|我想|找一下|教我|给我|看看|告诉我|我想知道|我想学|一下)+)/,'')
  const row=resolve(stem,lang,true)
  if(row&&actions.includes(row.id))return {word:row}
 }
 // A named help target is safe to open. Never infer settings writes.
 const help=helpTarget(clean,lang)
 if(help){
  const row=build(lang,true).items.find(r=>r.id===help[0]&&r.value===help[1])
  if(row&&actions.includes(row.id))return {word:row}
 }
 // Return choices, never auto-apply a near match, even for an on/off pair.
 const body=clean.replace(/(?:伊森|eason|eson|依森|给我|那个|能不能|帮我|麻烦|能否|我想|请问|一下|能帮忙|刚才|应该|我该|我怎么|怎样|到底|具体|在哪儿|哪个|里面|的话|有个|那个|我|看下|一下子)/gu,'')
 if(body.length<2)return {}
 const pairs=s=>{const a=new Set();for(let i=1;i<s.length;i++)a.add(s.slice(i-1,i+1));return a}
 const grams=pairs(body),byTarget=new Map()
 for(const [name,row]of build(lang,true).byName){
  if(!actions.includes(row.id))continue
  const words=pairs(name)
  let hits=0;for(const g of grams)if(words.has(g))hits++
  if(!hits)continue
  const score=2*hits/(grams.size+words.size)+(name.includes(body)||body.includes(name) ? .25 : 0)
  if(score<.31)continue
  const key=row.id+'/'+row.value
  if(score>(byTarget.get(key)?.score||0))byTarget.set(key,{score,phrase:row.text})
 }
 return {alternatives:[...byTarget.values()].sort((a,b)=>b.score-a.score).slice(0,3).map(v=>v.phrase)}
}
function create({enabled,front,send,read,change,replay,fleet}){
 let busy=false,pickerUntil=0
 const active=()=>enabled()&&front()
 async function perform(id,value){
  if(actions.includes(id))return {ok:true}
  if(['desk.seek','desk.mark','desk.event'].includes(id))return await replay.locate(id,value)
  if(id==='desk.record'){
   if(!['both','phone','desktop','stop','latest'].includes(value))return {reason:'invalid'}
   const result=await replay.run(['stop','latest'].includes(value)?value:'start',value)
   return result?.ok?{ok:true}:{reason:result?.problem||'blocked'}
  }
  const [key,v]=value.split('/')
  let target
  if(id==='desk.number'&&['volume','alertVolume'].includes(key)&&/^(100|[0-9]{1,2})$/.test(v))target=+v
  else if(id==='desk.switch'&&Object.hasOwn(switches,key)&&['1','0'].includes(v))target=v==='1'
  else if(id==='desk.skin'&&Object.hasOwn(choices,key)&&Object.hasOwn(choices[key],v))target=v
  else return {reason:'blocked'}
  if(key.startsWith('fleet')){
   if(!fleet)return {reason:'blocked'}
   const current=await fleet('get')
   if(current?.[key]===target)return {ok:true,same:true}
   const out=await fleet('set',{key:'general',field:key,value:target})
   return out?.[key]===target?{ok:true}:{reason:'storage'}
  }
  const before=read()
  if(key==='quantumZoom'&&before.titleStyle&&before.titleStyle!=='original')return {reason:'blocked'}
  if(key==='glassTone'&&before.theme!=='glass'){
   if(!change('glassTone',target))return {reason:'storage'}
   if(!change('theme','glass')){
    change('glassTone',before.glassTone)
    return {reason:'storage'}
   }
  }else if(before[key]===target)return {ok:true,same:true}
  else if(!change(key,target))return {reason:'storage'}
  return read()[key]===target?{ok:true}:{reason:'storage'}
 }
 async function execute(word,lang,source='speech'){
  if(!active()||!word||!['zh','en'].includes(lang)||isIntent(word,lang)!=='desk'||typeof word.value!=='string')return {ok:false,reason:'blocked'}
  if(busy)return {ok:false,reason:'busy'}
  busy=true
  const {id,value}=word
  let event
  try{event=await perform(id,value)}catch{event={reason:'blocked'}}
  finally{busy=false}
  const result={ok:!!event?.ok,source,id,value,reason:event?.reason||'',ms:event?.ms,same:!!event?.same}
  if(enabled())send(result)
  return result
 }
 return {active,execute,async query({text,lang}={}){
  if(!active())return {ok:false,reason:'blocked'}
  const pick=pickerUntil>Date.now()&&active()
  pickerUntil=0
  const {word,alternatives}=lookup(pick&&isNyxAnswer(text)?(lang==='zh'?'尼克斯一皮肤':'Nyx theme'):text,lang)
  if(!word)return {ok:false,reason:'unknown',alternatives:alternatives||[]}
  const reply=await execute(word,lang,'click')
  if(reply.ok&&word.id==='desk.find'&&word.value==='appearance')pickerUntil=Date.now()+10000
  return reply
 }}
}
function isNyxAnswer(text){
 return typeof text==='string'&&/^(?:尼克斯(?:一|1|i|壹)(?:号)?|nyx(?:one|1|i)?)$/.test(norm(text))
}
module.exports={create,lookup,isNyxAnswer}
