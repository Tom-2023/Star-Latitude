// Inline detail view for the existing walking and freight dialogs.
// Local reference text never substitutes for the objective from telemetry.
;(()=>{
'use strict'
const views=new WeakMap()
const message={
  loading:['正在核对本机汉化资料','Reading the local reference file…'],
  ambiguous:['存在同名合约，暂时无法确定适用的奖励表。','Several contracts have this title. Their rewards differ.'],
  marked:['标题标注了蓝图，未找到能确认的候选清单。','Blueprint tag present. No matching list is available.'],
  unavailable:['未找到可用的本机汉化资料。','Local translation data unavailable.'],
  missing:['本机资料暂未匹配到这个合约。','No matching entry in your local files.'],
  none:['先在游戏里追踪一份合约。','Track a contract in the game to see its details here.']
}
const facts={
 category:['合约类型','Type'],region:['行动区域','Sector'],hostile:['敌对势力','Hostile'],
 loadout:['装备规格','Equipment'],investigator:['首席调查员','Lead investigator'],risk:['风险评估','Risk'],system:['星系','System']
}
const plain=value=>String(value??'').replace(/<\/?em\d{0,2}>/gi,'').replace(/\\n/g,'\n').trim()
const digest=value=>plain(value).normalize('NFKC').toLowerCase().replace(/\s+/g,'')
// Exact organization names only. References in docs/TOUR-D53.md. The
// original giver, mission title, objective, route and reward data stay intact.
const organizationRows=[
 ['互安防务','InterSec Defense Solutions','InterSec Defense','InterSec'],
 ['人民联盟',"People's Alliance"],['碎刃帮','Shattered Blade','The Shattered Blade'],
 ['九尾','Nine Tails','NineTails'],['异种威胁','XenoThreat','Xeno Threat'],
 ['剜度','Vanduul'],['猎头帮','Headhunters'],['繁荣公民','Citizens for Prosperity'],
 ['狂勇帮','Rough & Ready','Rough and Ready'],['切割者','Slicers'],['焰鼠教','Fire Rats'],
 ['赏金猎人公会','Bounty Hunters Guild'],['雇佣兵公会','Mercenary Guild'],
 ['星际运输公会','Interstellar Transport Guild'],['民事防御部队','Civilian Defense Force','CDF'],
 ['督导局','Advocacy','The Advocacy'],['UEE 督导局','UEE Advocacy'],
 ['UEE 海军','UEE Navy','UEE海军'],['UEE 陆战队','UEE Marines'],
 ['十字军安保','Crusader Security'],['赫斯顿安保','Hurston Security'],
 ['黑杰克安保','BlacJac Security'],['微科防卫服务','MT Protection Services','microTech Protection Services'],
 ['北境之岩服务团队','Northrock Service Group'],['北境之岩','Northrock'],
 ['十字军工业','Crusader Industries'],['赫斯顿动力','Hurston Dynamics'],['弧光集团','ArcCorp'],
 ['微科公司','microTech'],['舒宾星际','Shubin Interstellar'],['埃克哈特安保','Eckhart Security'],
 ['霍克罗事务所','Hockrow Agency','The Hockrow Agency'],['亚希多通讯','Aciedo Communications'],
 ['科瓦莱什','Covalex Shipping','Covalex'],['红风物流','Red Wind Linehaul'],
 ['玲家快递','Ling Family Hauling'],['超光速快递','FTL Courier Service'],
 ['统一配送管理公司','Unified Distribution Management','UDM']
]
const orgKey=x=>x.normalize('NFKC').trim().replace(/\s+/g,' ').replace(/[’‘]/g,"'").toLowerCase()
const organizations=new Map(organizationRows.flatMap(row=>row.map(key=>[orgKey(key),row])))
const genericThreats=new Map([['不法分子','Outlaws'],['海盗','Pirates'],['未知','Unknown']].flatMap(row=>row.map(key=>[orgKey(key),row])))
function affiliation(value,en,hostile=false){
 const original=plain(value)
 if(!original)return ''
 const names=hostile?original.split(/\s*[,，、]\s*/):[original]
 const localized=names.map(name=>{
  const key=orgKey(name)
  const row=organizations.get(key)||(hostile&&genericThreats.get(key))
  if(!row)return null
  const english=/[\u3400-\u9fff]/.test(name)?row[1]:name
  return en?english:row[0]+' / '+english
 })
 return localized.every(Boolean)?localized.join(en?', ':'，'):original
}
function node(tag,cls,copy){
 const n=document.createElement(tag)
 if(cls)n.className='sl-ct-'+cls
 if(copy!==undefined)n.textContent=copy
 return n
}
function text(n,value){if(n.textContent!==value)n.textContent=value}
function action(label,click){
 const b=node('button','act',label);b.type='button';b.onclick=click;return b
}
function labelTitle(title){
 // Strip the package's terminal decoration, not the bracketed description
 // which may distinguish two very different contracts.
 return plain(title).replace(/\s*[\[【](?:lv[. ]?\d+\s*)?(?:蓝图|blueprints?|bp)[\]】]\s*$/i,'')
  .replace(/\s*\d{1,6}\s*rep\s*$/i,'').trim()
}
function timing(deadline,now,en){
 const sec=Math.max(0,Math.ceil((deadline-now)/1000))
 if(!sec)return en?'Time elapsed':'已到时'
 const pad=x=>String(x).padStart(2,'0')
 return (sec>=3600?Math.floor(sec/3600)+':':'')+pad(Math.floor(sec/60)%60)+':'+pad(sec%60)
}
function route(c){
 const all=[c.title,c.objective,c.giver].filter(Boolean).join(' ')
 const heading=plain(c.title).normalize('NFKC').split(/[\n\[【]/,1)[0].replace(/\s*\d+\s*rep\s*$/i,'').trim()
 const task=window.SLOnyx?.match(c)
 if(task||/^(?:约里特卷宗:|Jorrit (?:Dossier|Files):|获得约曼迪之眼$|Obtain Yormandi Eyes$)/i.test(heading))return 'onyx'
 if(/^(?:需要战术打击群|征集战术打击群|Seeking (?:a )?Tactical Strike Group|@?Intersec_TSG_Group_Title_001)$/i.test(heading))return 'tsg'
 if(/^(?:从九尾手中夺回平台|奥里森平台遭到袭击|奥里森之围|retake (?:the )?platforms from nine tails|orison platforms under attack|siege of orison)$/i.test(heading))return 'siege'
 if(/战术打击群|tactical strike group|宁静号|gabe windell/i.test(all))return 'qvx'
 return window.FieldAtlas?.match(all)||''
}
function pane(popup,model,en){
 const word=(cn,us)=>en?us:cn
 const {panel,body}=popup
 const card=node('div','card'),live=node('div','live'),head=node('div','head')
 const chip=node('span','chip'),clock=node('span','clock'),deadline=node('time','deadline')
 clock.append(node('span','clock-text',word('限时','TIME LEFT')),deadline)
 head.append(chip,clock)
 const title=node('h2','title'),issuer=node('div','issuer')
 const objective=node('div','objective'),what=node('div','what'),summary=node('div','summary')
 const progress=node('span','progress'),meter=node('div','meter'),track=node('i','fill')
 meter.append(track);summary.append(node('b','label',word('当前目标','CURRENT OBJECTIVE')),progress)
 objective.append(summary,what,meter)
 const actions=node('div','actions'),extra=node('div','extra'),ref=node('div','source')
 live.append(head,title,issuer,objective,actions)
 card.append(live,ref)
 body.replaceChildren(card,extra)
 panel.classList.add('sl-ct-host')
 const h=panel.querySelector('header')
 const name=word('任务详情','Tracked contract')
 if(h){
  text(h.querySelector('strong'),name);text(h.querySelector('small'),en?'':'TRACKED CONTRACT')
  const close=h.querySelector('button')
  text(close,word('返回　×','Close ×'));close.setAttribute('aria-label',word('关闭','Close'))
 }
 panel.setAttribute('aria-label',name)
 return {panel,body,card,live,chip,clock,deadline,title,issuer,objective,progress,meter,track,actions,extra,what,ref,en}
}
const briefLabels={
 tsg:['战术打击群','Tactical Strike Group','tsg'],orison:['围攻奥里森','Siege of Orison','siege'],
 onyx:['玛瑙设施','Onyx Facility','onyx'],hathor:['哈索尔','Hathor','olp']
}
function showApplicable(ui,c,word,choice){
 const film=choice&&briefLabels[choice.id],target=film?.[2]||route(c)
 ui.actions.replaceChildren()
 ui.actions.hidden=false
 if(window.SLCargoPlan?.available()&&SLCargo.cargoLike(c))ui.actions.append(action(word('按合约配载','Cargo manifest'),()=>window.SLCargoPlan.open({inbox:true})))
 if(target&&window.FieldAtlas)ui.actions.append(action(word('任务地图  ↗︎','Open map  ↗︎'),()=>{
  ui.panel.hidden=true
  window.FieldAtlas.open(target,{en:ui.en,contract:ui.contract,brief:false})
 }))
 if(!film){ui.actions.hidden=!ui.actions.childElementCount;return}
 const name=word(film[0],film[1]),note=node('div','film-note')
 note.setAttribute('role','status')
 if(choice.ready){
  const play=action((choice.watched?word('重播简报','Replay briefing'):word('播放简报','Play briefing'))+' · '+name,()=>{
   if(ui.panel.hidden||!play.isConnected)return
   const result=window.SLStories?.playTracked?.(choice,ui.live)
   note.textContent=result==='opened'?'':result==='blocked'?
    word('当前状态不便播放，请稍后重试。','Playback is busy. Try again when clear.'):
    word('当前合约或播放权限已变更。','The contract or playback permission changed.')
  })
  play.dataset.trackedFilm=choice.id
  play.dataset.replay=choice.watched?'yes':'no'
  ui.actions.append(play)
 }else{
  note.textContent=name+word('简报 · ',' briefing · ')+(choice.phoneOff?
   word('请在副屏观看。要在手机上看，请到电脑「设置 → 副屏与动画」开启「允许手机自动播放舰船导览、任务简报和地点介绍」。','Watch on the second display. For phone playback, go to Settings → Displays on your PC and turn on “Autoplay ship tours, mission briefings and location guides on mobile”.'):
   word('当前设备暂不可播放。','Not available on this display.'))
 }
 ui.actions.append(note)
}
function describe(ui,c){
 const box=ui.ref,word=(cn,us)=>ui.en?us:cn,r=c.reference||{}
 box.replaceChildren()
 const known=c.title||c.objective
 box.hidden=!known
 if(!known)return
 const showRows=Array.isArray(r.rows)&&r.rows.length
 const alternatives=Array.isArray(r.variants)&&r.variants.length
 const blocks=showRows?[{rows:r.rows}]:alternatives?r.variants:[]
 const marks=Array.isArray(r.fields)?r.fields.filter(v=>Array.isArray(v)&&Object.hasOwn(facts,v[0])):[]
 const local=node('div','local')
 const h=node('div','caption')
 h.append(node('strong','caption-title',word('本地参考','Local reference')))
 if(Number.isSafeInteger(r.rep)&&r.rep>0)h.append(node('span','rep',r.rep.toLocaleString('en-US')+' REP'))
 local.append(h)
 if(marks.length){
  const grid=node('dl','facts')
  for(const [label,value] of marks){
    const group=node('div','fact')
    group.append(node('dt','key',word(...facts[label])),node('dd','data',label==='hostile'?affiliation(value,ui.en,true):value));grid.append(group)
  }
  local.append(grid)
 }
 if(blocks.length){
   const group=node('div','group')
   const rows=node('div','rows')
   const heading=node('div','caption')
   const quantity=node('span','count')
   heading.append(node('strong','caption-title',word('蓝图候选','Possible blueprints')),quantity)
   group.append(heading)
   if(alternatives)group.append(node('div','notice',word('多个同名合约，请按本局条件核对各组。','Several contracts share this title. Compare the alternatives with your contract.')))
   group.append(node('div','caveat',word('游戏未回传奖励明细，候选不代表实际获得。','Rewards are not reported by telemetry. Drops are not guaranteed.')))
   let block=blocks[0]
   let choose,filter
   const options=node('div','controls')
   if(alternatives){
    choose=node('select','variants')
    choose.setAttribute('aria-label',word('核对同名合约','Compare variants'))
    blocks.forEach((v,i)=>{
     const label=word('候选 ','List ')+String.fromCharCode(65+i)+(v.where?' · '+v.where:'')
     const option=node('option','',label);option.value=String(i);choose.append(option)
    })
    choose.onchange=()=>{block=blocks[Number(choose.value)]||blocks[0];render()}
    options.append(choose)
   }
   if(blocks.some(b=>b.rows?.length>6)){
    filter=node('input','filter')
    filter.type='search';filter.autocomplete='off';filter.spellcheck=false;filter.maxLength=80
    filter.placeholder=word('筛选蓝图或适用条件','Filter items or conditions')
    filter.setAttribute('aria-label',filter.placeholder);filter.oninput=render
    options.append(filter)
   }
   if(options.childElementCount)group.append(options)
   group.append(rows)
   function render(){
    rows.replaceChildren()
    let total=0,matches=0
    const term=digest(filter?.value)
    const groups=[]
    for(const item of block.rows||[]){
     if(typeof item!=='string')continue
     if(item[0]==='\t'){groups.push({name:item.slice(1),items:[]});continue}
     total++
     if(!groups.length)groups.push({name:'',items:[]})
     groups.at(-1).items.push(item)
    }
    for(const {name,items} of groups){
     const kept=!term||digest(name).includes(term)?items:items.filter(v=>digest(v).includes(term))
     if(term&&!kept.length&&!digest(name).includes(term))continue
     if(name)rows.append(node('div','condition',name))
     if(!kept.length)continue
     const list=node('ul','list')
     for(const item of kept){list.append(node('li','item',item));matches++}
     rows.append(list)
    }
    if(!matches&&!rows.childElementCount)rows.append(node('div','empty',word('未找到匹配项','No matches')))
    text(quantity,(term?matches+' / ':'')+total+word(' 项',' items'))
   }
   render();local.append(group)
 }else{
   const state=r.state==='facts'?null:r.state||(/\[蓝图\]/.test(c.title)?'marked':'missing')
   if(state&&Object.hasOwn(message,state))local.append(node('div','notice',word(...message[state])))
 }
 if(r.credit||marks.length||r.state==='marked'&&r.stamp){
   let source=r.credit?word('SC 汉化盒子  ·  数据源 scmdb.net','SC Toolbox  ·  Data from scmdb.net'):word('本机简体中文汉化资料','Local Simplified Chinese data')
   if(r.stamp>0&&Number.isFinite(new Date(r.stamp).getTime()))source+=word('  ·  文件更新 ','  ·  File dated ')+new Date(r.stamp).toISOString().slice(0,10)
   local.append(node('div','byline',source))
 }else if(r.state==='unavailable')local.append(node('div','byline',word('如需查看蓝图候选，请在游戏主机上用 SC 汉化盒子安装含任务蓝图说明的简体中文汉化。','For blueprint references, install the Simplified Chinese mission translation on the game host.')))
 box.append(local)
}
function update(popup,model){
 if(!popup?.panel||popup.panel.hidden)return
 const c=model?.contract||{},en=!!window.StarDisplay?.en,word=(cn,us)=>en?us:cn
 let ui=views.get(popup)
 if(!ui||ui.card.parentNode!==popup.body||en!==ui.en){
  ui=pane(popup,model,en)
  views.set(popup,ui)
 }
 const id=(c.id||'')+'|'+(c.title||'')
 const next=id!==ui.id
 ui.contract=c
 if(next){
  ui.id=id;ui.body.scrollTop=0
  text(ui.title,labelTitle(c.title)||(c.objective?word('跟踪任务','Tracked contract'):word(...message.none)))
 }
 const noTask=!c.title&&!c.objective
 text(ui.chip,model?.source==='demo'?word('演示数据','DEMO'):noTask?word('未跟踪合约','NO TRACKED CONTRACT'):word('游戏回传','GAME TELEMETRY'))
 if(next||c.giver!==ui.lastGiver){
  text(ui.issuer,affiliation(c.giver,en));ui.issuer.hidden=!ui.issuer.textContent
 }
 ui.clock.hidden=!Number.isSafeInteger(c.endsAt)||c.endsAt<=0||noTask
 if(!ui.clock.hidden){
  const now=Date.now()
  text(ui.deadline,timing(c.endsAt,now,en))
  const warn=c.endsAt-now<=60000?'yes':'no'
  if(ui.clock.dataset.warn!==warn)ui.clock.dataset.warn=warn
 }
 ui.objective.hidden=noTask
 const valid=Number.isFinite(c.completed)&&c.completed>=0&&Number.isFinite(c.total)&&c.total>0
 ui.meter.hidden=ui.progress.hidden=!valid
 if(valid){
  const count=c.completed+' / '+c.total
  if(count!==ui.progress.textContent){
    text(ui.progress,count)
    ui.track.style.width=Math.min(100,c.completed/c.total*100)+'%'
  }
 }
 text(ui.what,plain(c.objective)||word('当前未回传目标','No objective reported'))
 const choice=model?.source==='live'?window.SLStories?.trackedBrief?.(c):null
 const status=choice?[choice.key,choice.seq,choice.ready,choice.phoneOff,choice.watched].join('/'):null
 if(next||c.objective!==ui.lastObjective||status!==ui.filmReady||c.giver!==ui.lastGiver){
  showApplicable(ui,c,word,choice)
  ui.lastObjective=c.objective;ui.filmReady=status;ui.lastGiver=c.giver
 }
 // Main-process objects may be cloned on every frame. Keep the same input,
 // scroll position, variant choice and focus unless the local reference
 // itself changes. Host metadata changes whenever the source is reloaded.
 const r=c.reference
 const revision=[r?.state,r?.stamp,r?.rows?.length,r?.variants?.length,r?.fields?.length].join('/')
 if(next||revision!==ui.revision){
  ui.revision=revision
  describe(ui,c)
 }
 return ui.extra
}
window.SLContractCard=Object.freeze({update,route})
})()
