'use strict'
// Offline grammar expansions. Only the main process can load this module.
// Slots contain catalogue IDs, never free text, URLs or executable selectors.
const path=require('node:path')
const {phrases,vocabulary}=require('./voice-commands.cjs')
const cache=new Map()
const base=()=>process.versions.electron&&require('electron').app?.isPackaged?
 path.resolve(path.dirname(process.execPath),'Instruments/runtime/resources/app/src'):path.resolve(__dirname,'../../MERIDIAN-1.2/app/src')
const tables=()=>path.join(base(),'renderer/v5')
const norm=t=>String(t).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'')
const dictionary={
 'map.open':['打开地图|打开量子地图|打开量子图|打开星图|看看星图|看看地图|显示星图|把星图打开|开星图|量子地图|星图|打开三维星图|看看量子图|看下地图|把地图打开|打开星盘|星际地图|打开星级地图|地图打开一下','open map|show the map|open quantum map|star map|open the star map'],
 'map.close':['关闭地图|关闭星图|关掉地图|收起星图|收起地图|退出星图|关掉量子图','close map|close star map'],
 'view.back':['上一页|返回|退回去|返回上一级|回到仪表|回到仪表盘|关掉这个页面|把这个关了','go back|back to dashboard|previous page'],
 'qt.toggle':['切换量子单位|切换量子的计算单位|切换量子计算单位|切换量子显示|换个单位|切换距离单位|切换量子显示单位|切换一下量子单位|换个量子单位','switch quantum units|toggle quantum display|change units'],
 'qt.time':['切换秒数|切换到秒数|看剩余时间|查看量子时间|显示秒数|换成秒数|切换量子时间|显示倒计时|还有多少秒|量子还剩多久|还要多久|切换时间|显示剩余时间|切换成时间','show seconds|show quantum time|time remaining|switch to countdown'],
 'qt.distance':['切换量子距离|切换这个量子距离|切换成距离|查看量子距离|显示量子距离|换成距离|看距离|切换距离|剩余距离|量子还剩多远|还有多远|显示剩余距离','show quantum distance|distance remaining|show distance|switch to distance'],
 'gunner.open':['炮手面板|炮位|炮手位|炮手界面|切到炮手面板|炮塔|火控面板','gunner panel|turret view|fire control'],
 'ship.open':['舰船导览|船内导航|舰内导航|船舱地图|船内地图|舱位图|舰内地图|舱室|甲板图|甲板布局|舱图','ship layout|deck plan|interior map'],
 'cargo.open':['货网格|货物|货物网格|货仓|货舱|仓库|载货|货运网格|配载|货格|货舱网格|货物列表|货物清单','cargo grid|cargo|cargo bay|freight grid|cargo hold'],
 'medical.open':['医疗舱|医疗仓|医务室|医护室|医疗区|医疗床|医疗站','medical bay|med bay|medical deck'],
 'medical.range':['医疗复活范围|医疗复活距离|复活范围|重生距离|医疗范围|复活距离|医疗床复活范围|重生范围|医疗复复范围','respawn range|med bed range|regeneration range'],
 'armory.open':['武备|武器库|本舰武器|武器配置|武备配置|武器配装|本船武器','armory|ship weapons|weapon loadout'],
 'walk.open':['步行导航|步行地图|地面导航|站内地图|站内导航','walking map|walking directions|station map'],
 'contract.open':['任务面板|合约|当前合约|任务详情|任务合约|合同|当前任务|任务列表','contracts|current mission|mission details'],
 'engineering.open':['工程面板|工程监控|工程页|工程界面|工程状态','engineering|engineering panel|ship systems'],
 'deck.next':['下一层|切到下一层|切换下一层|下个甲板','next level|next deck'],
 'deck.previous':['上一层|切到上一层|切换上一层|上个甲板','previous level|previous deck'],
 'deck.up':['上楼|上去一层|往上一层|向上一层|上楼一层','go upstairs|one floor up'],
 'deck.down':['下楼|下去一层|往下一层|向下一层|下楼一层','go downstairs|one floor down'],
 'mode.nav':['巡航模式|导航模式|导航主模式|巡航','cruise mode|navigation mode|nav mode'],
 'mode.scm':['战斗模式|战斗主模式|空战模式','combat mode|scm mode'],
 'mode.flight':['飞行模式|普通飞行模式','flight mode'],
 'mode.quantum':['量子模式|量子导航模式|量子跃迁模式|量子飞行模式','quantum mode|quantum navigation mode'],
 'mode.weapons':['武器模式|火炮模式|机炮模式|枪炮模式','guns mode|weapons mode|gun mode'],
 'mode.mining':['采矿模式|挖矿模式|矿业模式','mining mode'],
 'mode.salvage':['打捞模式|回收模式|残骸回收模式','salvage mode'],
 'mode.scan':['扫描模式|扫描仪模式','scan mode|scanning mode'],
 'wings.open':['展开机翼|打开机翼|展开侧翼|把机翼展开|机翼展开','deploy wings|open the wings|extend wings'],
 'wings.close':['收起机翼|关闭机翼|折叠机翼|收拢机翼|把机翼收起来|机翼收起','fold wings|retract wings|close the wings'],
 'lag.off':['前置瞄准|前置瞄准模式|前导瞄准|前置准星|前导模式','lead pip|lead aiming|lead reticle'],
 'lag.on':['后置瞄准|后置瞄准模式|后导瞄准|后置准星|后导模式','lag pip|lag aiming|lag reticle']
}
const systems={
 power:['主电源|全船电源|全舰电源|舰船电源','main power|ship power'],
 engine:['引擎|发动机|推进器|引擎电源|推进器电源|引擎供电','engines|thrusters|engine power'],
 shield:['护盾|护盾电源|护盾供电|护盾系统','shields|shield power'],
 weapon:['武器电源|武器供电|武器系统供电','weapon power|weapons power'],
 gsafe:['过载保护|过载安全保护','g safe|g force safety'],
 esp:['瞄准辅助|精准操控辅助','enhanced stick precision'],
 assist:['近距辅助|接近辅助|近距离辅助','proximity assist'],
 hud:['高级抬头显示|高级显示','advanced hud'],
 stagger:['交替射击|交错射击|轮流射击|交替开火模式|交替射击模式','staggered fire|staggered firing'],
 gimbal:['万向节锁定|万向锁定|云台锁定','gimbal lock'],
 amplify:['增光|光放大|夜视|夜视模式','light amplification|night vision'],
 lines:['精确瞄准线|精准线|瞄准辅助线','precision lines'],
 single:['单独瞄准点|独立瞄准点','single pips'],
 fade:['瞄准点淡出|准星淡出','fading pips']
}
const brief={
 recent:['最近的|上一个|刚才的|上次的|刚才那个|上一段','last|previous|latest'],
 tsg:['战术打击群|战术打击组|战斗打击群|战术小队|提取站|QV|QV提取站|Q空间站|Q V空间站|Q V站|Q站|战术打击','tactical strike group|q v|extraction station'],
 orison:['围攻奥里森|围攻奥利森|围攻奥迪森|奥里森|奥利森|奥迪森|围攻奥里森行动','siege of orison|orison'],
 nyx:['尼克斯一|尼克斯一号|尼克斯|尼克斯星球介绍|尼克斯1|尼克斯 I','nyx one|nyx|nyx I|nyx 1'],
 hathor:['哈索尔|哈索尔设施|激光校准|激光校准平台|校准平台|激光平台|哈索尔激光校准','hathor|laser calibration|laser platform'],
 onyx:['玛瑙|玛瑙设施|马脑|玛瑙任务|玛瑙基地','onyx|onyx facility']
}
// These are full utterances. Never infer an action from a partial or opposite command.
const spokenEnglish={
 'gear.up':'gear up please|raise gear|raise landing gear|retract the landing gear|retract gear|bring the gear up|put the gear up|wheels up',
 'gear.down':'gear down please|lower gear|lower landing gear|deploy gear|deploy landing gear|deploy the landing gear|extend the landing gear|put the gear down|wheels down',
 'coupled.on':'coupled on|couple|enable coupled mode|coupled mode|switch to coupled|turn on coupled mode|turn off decoupled mode',
 'coupled.off':'decouple|decoupled mode|switch to decoupled|turn off coupled mode|enable decoupled mode|disable coupled mode',
 'lights.on':'turn the lights on|turn on lights|switch the lights on|turn on the headlights|external lights on',
 'lights.off':'turn the lights off|turn off lights|switch the lights off|turn off the headlights|external lights off',
 'vtol.on':'VTOL on|turn on VTOL|engage VTOL|switch to VTOL',
 'vtol.off':'VTOL off|turn off VTOL|disengage VTOL|exit VTOL',
 'lock.on':'lock doors|lock the ship|lock all the doors|lock the ship doors',
 'lock.off':'unlock doors|unlock the ship|unlock all the doors|unlock the ship doors',
 'door.open':'open doors|open all the doors|open the ship doors|open all ship doors',
 'door.close':'close doors|close all the doors|close the ship doors|close all ship doors',
 'atc.request':'call ATC|contact the tower|request landing clearance|request takeoff clearance|request permission to land|contact air traffic control|hail ATC',
 'cargo.request':'request loading area|request a loading zone|request an unloading area|request cargo unloading|request a cargo loading zone',
 'power.on':'power on|turn on power|turn the power on|turn on the power|power up the ship|turn on ship power',
 'power.off':'power off|turn off power|turn the power off|turn off the power|power down the ship|turn off ship power',
 'engine.on':'engine on|start engine|start the engine|start engines|start the engines|turn on the engines|turn the engines on|power up engines',
 'engine.off':'engine off|stop engine|stop the engine|stop engines|stop the engines|turn off the engines|turn the engines off|shut down engines|shut down the engines|cut engines',
 'shield.on':'shield on|shields up|raise shields|raise the shields|turn on the shields|turn the shields on',
 'shield.off':'shield off|shields down|lower shields|lower the shields|turn off the shields|turn the shields off',
 'weapon.on':'weapons on|turn on weapons|power up weapons|turn on the weapons|enable weapons',
 'weapon.off':'weapons off|turn off weapons|power down weapons|turn off the weapons|disable weapons',
 'stagger.on':'enable staggered firing mode|switch to staggered fire|stagger fire on|enable stagger fire|turn on staggered firing|switch to staggered firing',
 'stagger.off':'turn off staggered firing|disable staggered firing mode|stagger fire off|disable stagger fire|switch to simultaneous fire',
 'lag.on':'lag pips|switch to lag pips|use lag pips|enable lag pips',
 'lag.off':'lead pips|switch to lead pips|use lead pips|enable lead pips',
 'gimbal.on':'lock gimbals|lock the gimbals',
 'gimbal.off':'unlock gimbals|unlock the gimbals',
 'mode.nav':'NAV|switch to NAV|switch to cruise|enter NAV mode',
 'mode.scm':'SCM|switch to SCM|switch to combat|enter combat mode',
 'mode.quantum':'turn on quantum|quantum on|enable quantum|enter quantum mode|switch to quantum|turn on quantum mode',
 'mode.exitqt':'turn off quantum|quantum off|disable quantum|exit quantum navigation|switch out of quantum mode',
 'mode.flight':'back to flight mode|return to flight mode',
 'mode.mining':'switch to mining|enter mining mode',
 'mode.salvage':'switch to salvage|enter salvage mode',
 'mode.weapons':'switch to weapons|switch to guns',
 'mode.scan':'switch to scanning|enter scan mode',
 'wings.open':'deploy the wings|extend the wings|unfold wings|open wings',
 'wings.close':'retract the wings|fold the wings|close wings',
 'map.open':'open the map|open star map|show star map|show the star map|show me the star map|show me the map|bring up the star map|open the quantum map|show the quantum map|show quantum map|open the three D star map|open the 3D star map|pull up the star map',
 'map.close':'close the map|close the star map|hide the star map|close quantum map|close the quantum map',
 'qt.toggle':'change quantum units|toggle quantum units|switch units|switch the quantum display',
 'qt.time':'show the countdown|show quantum countdown|show remaining time|how much time is left|how long until we arrive|how long until arrival|switch to seconds',
 'qt.distance':'show remaining distance|show the distance|how far to go|how far is it|how far do we have left',
 'cargo.open':'open the cargo grid|open the cargo bay|show the cargo bay|show my cargo|show me my cargo|show the cargo grid|open the cargo hold|what am I hauling|what is in the cargo hold|show cargo manifest',
 'ship.open':'show the ship decks|show ship decks|ship decks and loadout|show the deck plan|show me the ship layout|open the ship map|ship map|interior navigation|ship navigation',
 'medical.open':'open the med bay|show me the medical bay|show the infirmary',
 'medical.range':'show the respawn range|what is the respawn range|show medical bed range',
 'contract.open':'show my contracts|show my current mission|show the mission|open the mission panel|open the contract panel',
 'gunner.open':'open the gunner panel|open fire control panel|show me the gunner view',
 'armory.open':'show my weapons|open the armory|show the weapon loadout',
 'walk.open':'show walking navigation|open the station map|open walking navigation',
 'engineering.open':'open the engineering panel|show engineering status',
 'view.back':'back to the dashboard|go back one page|return to the dashboard'
}
const nums=['零','一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十']
const numbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty']
const ord=['ground','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth']
const common={
 '死局空间站':['死星空间站','死星站','死局站','死局','死局太空站','死星太空站'],
 '罗威尔':['洛维尔','洛威尔','罗维尔','劳威尔','罗威尔市'], '奥里森':['奥迪森','奥利森'], '十八区':['十八区','十八号区'], '尼克斯 I':['尼克斯一','尼克斯一号'],'尼克斯 II':['尼克斯二','尼克斯二号'],'尼克斯 III':['尼克斯三','尼克斯三号'], '炽天使空间站':['赤天使空间站','炽天使','赤天使','炽天使站','赤天使站','炽天使太空站','赤天使太空站'],
 '六角湾':['六角湾空间站'], '列夫斯基':['列夫司机'], '新巴贝奇':['新巴贝奇','新巴贝基'], '微科星':['微科','威科星'], '弧光星':['弧光','弧光集团'],
 '铁甲突袭':['铁甲突袭版'], '北极星':['北极星号'], '银河':['银河号'], '回收者':['回收者号'], '英仙座':['英仙'], '激光鲨':['激光鲨'], '锤头鲨':['垂头鲨'],
 '量子矿':['量子矿石'], '快帆':['快帆号']
}
const replacements={ '890jump':['八九零','八九零跃动','起源八九零'],hullc:['货轮西','货西','货C'], '400i':['四百艾','四百i'], '600itouring':['六百艾旅行','六百旅行版'], '600iexplorer':['六百艾探索','六百探索版'] }
// Keep typed spellings (Nyx II, 1, etc.) in byName. Some Mandarin
// recognizers skip Latin numerals and return a planet for the system.
// Omit a spelling only when its spoken equivalent routes identically.
function spokenEntries(byName,zh){
 const all=[...byName.values()].map(Object.freeze)
 if(!zh)return Object.freeze(all)
 return Object.freeze(all.filter(row=>{
  if(!row.text.includes('尼克斯'))return true
  const say=row.text.replace(/尼克斯\s*(III|II|I|1|壹)(?![ivx0-9])/i,(_,n)=>
   '尼克斯'+(n.length===3?'三':n.length===2?'二':'一'))
  if(say===row.text)return true
  const equivalent=byName.get(norm(say))
  return !equivalent||equivalent.id!==row.id||equivalent.value!==row.value||equivalent.kind!==row.kind
 }))
}
function build(lang,desktop=false){
 if(!['zh','en'].includes(lang))throw Error('language')
 const cacheKey=desktop?'desktop/'+lang:lang
 if(cache.has(cacheKey))return cache.get(cacheKey)
 const ix=lang==='en'?1:0,zh=ix===0,byName=new Map(),ambiguous=new Set(),valid=new Map()
 let fixed=0
 const add=(id,text,value,kind='view')=>{
  text=String(text).normalize('NFKC').replace(/[^a-zA-Z0-9\u3400-\u9fff]/gu,' ').replace(/\s+/g,' ').trim()
  if(!text||text.length>70)return
  const key=norm(text),seen=byName.get(key)
  if(!key||ambiguous.has(key))return
  if(seen){
   if(seen.id!==id||seen.value!==value){byName.delete(key);ambiguous.add(key)}
   return
  }
  byName.set(key,{text,id,kind,...(value==null?{}:{value})})
  if(!valid.has(id))valid.set(id,new Set())
  valid.get(id).add(value)
 }
 const adds=(id,words,value,kind)=>{for(const w of words)add(id,w,value,kind)}
 // Use separate recognizers. A desktop help question must never be resolved
 // as a similar-sounding game control. Switching focus invalidates the session.
 if(desktop){
  for(const w of phrases(lang,false))if(w.id==='wake'||w.id==='cancel')add(w.id,w.text,undefined,'base')
  require('./voice-home.cjs').sentences(lang,(id,text,value,kind)=>{
   if(!byName.has(norm(text)))add(id,text,value,kind)
  })
  const pcmItems=spokenEntries(byName,zh)
  // WinRT accepts a flat 16,384-item list. Preserve every destination and
  // leave space for a named variant of each. PCM composes the full vocabulary.
  const leading=new Set(),ranked=[]
  for(const r of pcmItems){
   if(r.kind==='base')continue
   const key=r.id+'/'+r.value
   if(!leading.has(key)){leading.add(key);continue}
   const weight=/教程在哪里|怎么弄|那会儿|怎么用啊|^我想了解|^请问如何|^教我|^找到|^展开|^哪里|^找一下|^在哪里开|^怎么关掉|怎么接入|在哪儿开|^我想连接|^如何接入|如何配对|怎么连接啊|^帮我打开|^你能否/.test(r.text)?0:
    /^(回放到第|标题音量设为|警报音量设为|把标题音量调到|把警报音量调到|往后跳|往回退)/.test(r.text)?1:2
   if(weight!==2)ranked.push({r,weight})
  }
  const drop=Math.max(0,pcmItems.length-(16384-leading.size-550))
  const skip=new Set(ranked.sort((a,b)=>a.weight-b.weight).slice(0,drop).map(x=>x.r))
  const items=skip.size?Object.freeze(pcmItems.filter(x=>!skip.has(x))):pcmItems
  const lib={items,pcmItems,valid,byName,head:items.length,ambiguous,desktop:true}
  cache.set(cacheKey,lib)
  return lib
 }
 for(const w of phrases(lang,false))add(w.id,w.text,undefined,'base')
 if(!zh){
  for(const [id,verbs] of [['gear.up',['retract','raise']],['gear.down',['lower','deploy','extend']]]){
   for(const verb of verbs)for(const noun of ['gear','the gear','landing gear','the landing gear']){
    for(const lead of ['','please ','can you '])add(id,lead+verb+' '+noun,undefined,'base')
   }
  }
 }
 for(const [id,names] of Object.entries(dictionary)){
  const game=/^(mode|wings|lag)\./.test(id)
  let before=['']
  if(id.startsWith('mode.')||id.startsWith('lag.'))before=zh?['','切换','切换到','切到','打开','切换成','开启']:['','switch to ','set ','enable ']
  else if(id.endsWith('.open')&&id!=='map.open'&&id!=='wings.open'||id==='medical.range')before=zh?['','查看','打开','看看','显示','看一下','看下']:['','show ','open ','show me ']
  for(const p of before)for(const w of names[ix].split('|'))add(id,p+w,undefined,game?'control':'view')
 }
 for(const [id,names] of Object.entries(systems))for(const on of [true,false]){
  const words=zh?(on?['打开','开启','接通']:['关闭','关掉','切断']):(on?['turn on ','enable ']:['turn off ','disable '])
  for(const w of names[ix].split('|')){
   adds(id+(on?'.on':'.off'),words.map(p=>p+w),undefined,'control')
   if(!zh)adds(id+(on?'.on':'.off'),[w+(on?' on':' off'),'turn the '+w+(on?' on':' off'),
    (on?'turn on the ':'turn off the ')+w,(on?'switch on ':'switch off ')+w],undefined,'control')
   if(zh)add(id+(on?'.on':'.off'),'把'+w+(on?'打开':'关掉'),undefined,'control')
  }
 }
 if(zh){
  // Explicit complete requests only. Spoken repairs may repeat the object,
  // never a different direction. Nothing on the desktop emits these actions.
  for(const [id,verbs] of [['gear.up',['收起','升起','收回','收上去','收起来','抬起','关掉','关闭']],['gear.down',['放下','打开','降下','放下来','放出来','展开','放出','开启']]]){
   for(const verb of verbs){
    const noun='起落架'
    const tail=/[来去]$/.test(verb)
    const forms=[noun+verb,'把'+noun+verb,...(tail?[]:[verb+noun,noun+verb+noun])]
    for(const form of forms)for(const prefix of ['','帮我','请','给我'])add(id,prefix+form,undefined,'base')
   }
  }
  for(const [id,names] of [...Object.entries(systems),['lights',['灯光|大灯']],['vtol',['垂直起降']],['coupled',['耦合|偶合']]]){
   for(const on of [true,false]){
    const key=id+(on?'.on':'.off'),verb=on?'打开':'关闭',kind=Object.hasOwn(vocabulary,key)?'base':'control'
    for(const noun of names[0].split('|')){
     adds(key,[noun+verb,noun+(on?'开启':'关掉'),'帮我'+verb+noun,'帮我把'+noun+verb],undefined,kind)
    }
   }
  }
  for(const [id,verbs] of [['door.open',['打开','开启']],['door.close',['关闭','关上']]]){
   for(const verb of verbs)for(const noun of ['舱门','船门'])adds(id,[noun+verb,verb+noun,'帮我'+verb+noun,'把'+noun+verb],undefined,'base')
  }
  // Put spoken variants in the recognizer vocabulary, not just in a help search index.
  // Switch directions are never inferred from a similar sounding transcript.
  for(const [id,list] of Object.entries({
   'gear.up':'起落架收上来|把起落架收上来|起落架收一下|收一下起落架|收回起落架|把轮子收了|起落架收了|收轮子',
   'gear.down':'把起落架放下去|起落架放下去|放一下起落架|起落架放一下|把起落架放出来|把轮子放下来|放轮子',
   'coupled.on':'打开偶合|开启偶合|切回耦合|把耦合打开',
   'coupled.off':'关闭偶合|解除偶合|解耦一下|把耦合关了',
   'door.open':'舱门全开|全开舱门|开一下舱门|把舱门全打开',
   'door.close':'舱门全关|全关舱门|关一下舱门|把舱门全关了',
   'lock.on':'上锁舱门|把舱门锁上','lock.off':'解开门锁|把舱门解锁',
   'atc.request':'叫一下塔台|叫塔台|帮我联系一下塔台',
   'cargo.request':'申请装货区|申请卸货区|请求装卸区|请求装货区|请求卸货区|申请货运装卸区|请申请装货区|请申请卸货区',
   'power.on':'开电源|开一下电源|把电源打开|给全船上电|给我通电',
   'power.off':'关电源|关一下电源|把电源关了|把电源关掉|关闭全船电源',
   'mode.quantum':'开量子|开一下量子|把量子打开|切到量子|换成量子模式',
   'mode.exitqt':'关量子|关一下量子|把量子关掉|把量子关了|退回普通飞行模式',
   'stagger.on':'切到交替射击|切换交替射击|开交替射击|武器交替开火|开启交替开火|切成交替开火|开一下交替射击|把交替射击打开',
   'stagger.off':'关交替射击|切回齐射|关闭交替开火|关掉交替开火|把交替射击关上',
   'map.open':'开一下星图|让我看看星图|调出三维星图|给我看看星图|看一下星盘|看一下星图|展开星图',
   'map.close':'把星图关了|把星图关掉|关一下星图',
   'cargo.open':'让我看看货仓|让我看看货舱|打开一下货仓|看看我拉了什么|看看配货|调出货物网格',
   'qt.time':'换成倒计时|我还要飞多久|还有多久到',
   'qt.distance':'换成剩余距离|剩下多远|还有多远到'
  })){
   const kind=Object.hasOwn(vocabulary,id)?'base':id.startsWith('map.')||id.startsWith('qt.')||id==='cargo.open'?'view':'control'
   const variants=list.split('|')
   adds(id,variants,undefined,kind)
   for(const v of variants.slice(0,5))if(!/^(让|给|帮|我)/u.test(v))adds(id,['帮我'+v,'给我'+v],undefined,kind)
  }
  for(const [id,list] of Object.entries({'cargo.open':'货舱|货物|货仓|配载|货物网格','map.open':'星图|地图|量子地图|三维星图','medical.open':'医务室|医疗舱','ship.open':'舱位图|舰内地图','armory.open':'武器配置','contract.open':'合约|当前任务'}))
   for(const noun of list.split('|'))adds(id,['我想看一下'+noun,'帮我看一下'+noun,'看看这个'+noun,'调出'+noun,'我想看看'+noun])
  adds('gear.down',['放下轮子','起落架放下来','把轮子放下','展开起落架'],undefined,'base')
  adds('gear.up',['起落架收起来','收下起落架','收起轮子','把轮子收起来'],undefined,'base')
  adds('coupled.off',['关掉耦合','打开解耦','切换到解耦'],undefined,'base')
  adds('power.on',['打开电源','接通电源','开启电源'],undefined,'control')
  adds('power.off',['关闭电源','切断主电源'],undefined,'control')
  adds('stagger.off',['改为齐射','切换齐射模式'],undefined,'control')
  adds('mode.quantum',['打开量子','开启量子','进入量子导航模式','进入量子模式','进入量子导航'],undefined,'control')
  adds('mode.flight',['切回飞行模式','切回普通飞行'],undefined,'control')
  adds('mode.mining',['切到挖矿','切到采矿'],undefined,'control')
  adds('mode.salvage',['切到打捞','切到回收'],undefined,'control')
  adds('mode.weapons',['切换到武器','切武器模式'],undefined,'control')
 }else{
  for(const [id,aliases] of Object.entries(spokenEnglish)){
   const control=Object.hasOwn(systems,id.split('.')[0])||/^(mode|wings|lag)\./.test(id)
   const kind=Object.hasOwn(vocabulary,id)?'base':control?'control':'view'
   adds(id,aliases.split('|'),undefined,kind)
  }
 }
 adds('mode.exitqt',zh?['关闭量子','退出量子','关掉量子','退出量子模式','关闭量子模式','退出量子导航模式','关闭量子导航','关闭量子导航模式']:['exit quantum mode','leave quantum mode','turn off quantum mode'],undefined,'control')
 adds('mineral.list',zh?['矿表','查看矿表','查一下矿表','查矿表','查找矿表','查找一个矿表','打开矿表','矿产分布','矿产分布图','打开矿产分布','查看矿产分布','看看矿产分布','矿点分布','打开矿产分布图','查看矿产分布图','矿石分布','看矿表','打开矿物表']:['mineral list','show mineral list','show mineral distribution','mineral distribution','ore map','show ore map','open the ore map','open the mineral list','show ore distribution','mining chart','show the mining chart'],'all')
 adds('film.play',zh?['重播','重播PV','重播批微','重播简报','重播任务简报','重放PV','再放一遍','再播一遍','重新播放','重播上一个PV','重新播放上一段','重播最近的简报']:['replay','replay briefing','replay the briefing','replay last briefing','replay pv','play that again','replay the last briefing','replay the last mission briefing','replay the last PV','play the last PV again','play the last briefing again'],'recent')
 for(const [key,names] of Object.entries(brief))for(const n of names[ix].split('|')){
 adds('film.play',zh?['重播'+n,'重播'+n+'PV','播放'+n+'PV','播放'+n,'重播'+n+'简报','播放'+n+'的简报','重播'+n+'的PV']:['replay '+n,'play '+n,'replay '+n+' briefing','play '+n+' briefing','play '+n+' PV','replay '+n+' PV','replay the '+n+' briefing'],key)
  // A bare place name remains a map query. Opening a movie needs a media noun.
  adds('film.play',zh?['打开'+n+'PV','打开'+n+'的PV','打开'+n+'简报','打开'+n+'的简报','播放'+n+'的PV','重放'+n+'PV']:['open '+n+' PV','open '+n+' briefing','open the '+n+' briefing','play the '+n+' briefing'],key)
  if(key==='nyx')for(const verb of zh?['打开','播放','重播','重放']:['open ','play ','replay ']){
   adds('film.play',zh?['介绍','的介绍','地点介绍','星球介绍','导览','的导览'].map(word=>verb+n+word):[verb+n+' introduction',verb+'the '+n+' introduction',verb+n+' tour',verb+'the '+n+' tour'],'nyx')
  }
 }
 adds('film.play',zh?['打开PV','播放PV','打开最近的PV','播放最近的PV','打开上一个PV']:['open PV','play PV','open last briefing','open the last briefing','play the last briefing'],'recent')
 // Seat-neutral requests are resolved at dispatch using the live seat.
 adds('tour.play',zh?['打开舰船导览','播放舰船导览','重播舰船导览','打开船舶导览','播放当前导览','重播当前导览','打开当前导览','打开当前席位导览','播放当前席位导览','重播当前席位导览','再放一次导览','再播一次导览','再看一次导览','我想看导览','给我放一下导览','给我介绍一下这艘船','介绍一下这艘船','播放登舰介绍','打开座位导览','打开这艘船的导览','打开本船导览','来个导览','开始导览','带我参观一下','重新看导览','看一下导览','打开导揽','播放导揽','打开导蓝']:['start tour','start the tour','start the ship tour','show me around','give me a tour','give me a ship tour','play my tour','replay my tour','play the tour for my seat','play the tour again','show me around the ship','play the current tour','show me the ship tour'],'current')
 // Keep the last watched film separate from the current mission or current body.
 for(const verb of zh?['打开','播放','重播','重放','重新播放']:['open ','play ','replay ','show ']){
  const words=(key,cn,en)=>{
   for(const name of (zh?cn:en).split('|')){
    if(zh&&verb+name==='重播任务简报')continue // historical alias for the last briefing
    add('film.play',verb+name,key)
    if(!zh)add('film.play',verb+'the '+name,key)
   }
  }
  // "Open missions" still navigates to the panel. Only playback verbs
  // may use a bare mission or place name as a request to replay its video.
  if(zh?verb!=='打开':verb==='replay '||verb==='play '){
   words('tracked','任务|当前任务|合约|当前合约','mission|current mission|contract')
   words('location','地点|当前地点','location|current location')
  }
  words('tracked','任务PV|当前任务PV|当前任务的PV|当前任务简报|当前任务的简报|当前合约简报|合约简报|任务简报|任务介绍|任务讲解|合约介绍|合约PV|任务批微','mission PV|mission briefing|current mission briefing|contract briefing|current briefing|mission video')
  words('location','地点介绍|当前地点介绍|当前地点的介绍|地点导览|地点PV|星球介绍|当前星球介绍|星球PV|航站介绍|空间站介绍','location introduction|location tour|planet introduction|planet tour|current location briefing')
  for(const [value,cn,en] of [['captain','舰长|船长','captain'],['pilot','驾驶员|飞行员','pilot'],['current','','']]){
   if(zh)for(const who of cn.split('|'))for(const name of ['导览','引导','导引','欢迎','欢迎语','导演','登舰导览','欢迎动画','全舰导览']){
    add('tour.play',verb+who+name,value)
    if(who)add('tour.play',verb+who+'的'+name,value)
   }
   if(!zh&&en)for(const name of ['tour','welcome message','boarding tour'])add('tour.play',verb+'the '+name+' for the '+en,value)
   if(!zh)for(const who of en?[en+' ',en+'s ']:[''])for(const name of ['tour','welcome','welcome message','boarding tour','ship tour','guide']){
    add('tour.play',verb+who+name,value)
    add('tour.play',verb+'the '+who+name,value)
   }
  }
 }
 for(let n=0;n<nums.length;n++){
  const name=nums[n],ordinal=ord[n],num=numbers[n]
  adds('deck.level',zh?['第'+name+'层','切换第'+name+'层','切换到第'+name+'层','到第'+name+'层','切到第'+name+'层',name+'层',name+'楼','甲板'+name,'第'+name+'层甲板','显示第'+name+'层']:[ordinal+' floor','switch to the '+ordinal+' floor','floor '+num,'show deck '+num,'deck '+num,'level '+num,'switch to deck '+num,'go to deck '+num,'go to the '+ordinal+' floor',ordinal+' deck'],n)
  if(n)adds('deck.level',zh?['地下'+name+'层','负'+name+'层','切到地下'+name+'层']:['basement '+num],-n)
 }
 for(let n=1;n<=4;n++){
  for(const d of zh?['S'+nums[n],nums[n]+'级',nums[n]+'号',nums[n]+'尺寸']:['size '+numbers[n],'s '+numbers[n]])
   for(const engine of zh?['量子','量子引擎','量子驱动器','量子发动机']:[' quantum drive',' quantum engine'])
    adds('drive.shop',zh?[d+engine+'哪里买',d+engine+'在哪买',d+engine+'怎么买','查一下'+d+engine,'查看'+d+engine,d+engine+'的购买地点',d+engine+'怎么获得','哪里能买到'+d+engine]:['where to buy a '+d+engine,'find '+d+engine,'show '+d+engine,'where can I buy a '+d+engine,'where can I get a '+d+engine,'where to buy '+d+engine,'where can I buy '+d+engine],'s'+n)
 }
 const catalog=require(path.join(tables(),'voice-catalog-data.cjs')).terms()
 const places=require(path.join(tables(),'voice-sites.json'))
 const head=byName.size
 const addNames=(id,value,names,templates)=>{
  for(const name of new Set(names)){
   if(!name||String(name).length>49||norm(name).length<2)continue
   for(const form of templates)add(id,form.replace('#',name),value)
  }
 }
 for(const row of catalog){
  let {id,value,zh:cn,en}=row
  if(id==='drive.shop')continue
  const names=zh?[cn,...(common[cn]||[]),...(replacements[value]||[])]:value==='890jump'?[en,'eight ninety Jump','eight nine zero Jump']:[en]
  // A weak final nasal can make the Mandarin recognizer hear Scorpius
  // for Perseus. Keep this sound-alike local to price and shop queries.
  if(zh&&id==='ship.price'&&value==='perseus')names.push('音仙座')
  if(id==='ship.price')addNames(id,value,names,zh?['#多少钱','#在哪买','#哪里买','#怎么买','#的价格','#卖的地点','在哪里买#','查看#价格',...(['polaris','perseus','ironclad','galaxy','c2hercules','890jump','caterpillar','ironcladassault','idrisp','idrism'].includes(value)?['#价格','在哪里买这个#','查一下#多少钱','#的购买地点','哪里能买到#','这个#的价格','这个#多少钱','#卖多少钱','#在哪儿买','#在哪卖','#哪里有卖','#在哪里买','哪儿能买到#','哪里可以买到#','查一下#价格','查#的价格','查#多少钱','哪里卖#','#售价','#的售价','#的价格是多少']:[])]:['how much is the #','where to buy the #','price of #','find the #','where can I buy the #','where can I buy a #','how much does the # cost','how much is a #','what is the price of the #','where is the # sold'])
  if(id==='ship.weapons')addNames(id,value,names,zh?['#的武器配置','查看#的默认武器配置','#默认武器配置','#的默认武器配置','#的配装','#带什么武器']:['show # weapons','# loadout','weapons on the #','show the default weapons on the #','what weapons does the # have','show the # loadout'])
  if(id==='mineral.find')addNames(id,value,names,zh?['查看#','查找#','打开#','#在哪挖','#分布','#的分布','#哪里有','查一下#','查#']:['find #','show #','where to mine #','where can I mine #','show # distribution'])
 }
 // The source is a shipped JSON literal. Do not execute renderer code or
 // interpret anything a player says as a filename or a selector.
 const systemNames={stanton:['斯坦顿','Stanton'],nyx:['尼克斯','Nyx'],pyro:['派罗','Pyro']}
 const bySite=new Map()
 for(const item of places['map.place']){
  const source=typeof item.value==='string'?item.value.split('|')[0]:''
  bySite.set(source+'|'+item.en,item)
 }
 const marketSites=new Set()
 const data=require('node:fs').readFileSync(path.join(tables(),'station-stock.js'),'utf8')
 const literal=/\bconst\s+SLStationStock\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(data)
 if(literal)for(const site of Object.keys(JSON.parse(literal[1]).sites)){
  const [sys,en]=site.split('/')
  const place=bySite.get(sys+'|'+en)||bySite.get('|'+en)
  if(!place||!Object.hasOwn(systemNames,sys))continue
  marketSites.add(place.value)
  const extended=[17,269,267,503,14,566,390,165].includes(place.value)
  const gate=typeof place.value==='string'
  const names=zh?gate?[systemNames[sys][0]+place.zh]:[place.zh,...common[place.zh]||[]]:
   gate?[en+' in '+systemNames[sys][1]]:[en,...en==='Checkmate'?['Checkmate Station']:en==='Seraphim Station'?['Seraphim']:[]]
  addNames('site.ships',site,names,zh?['#卖什么船','#卖哪些船','#有什么船','查#卖什么船',...(extended?['#能买什么船','#可以买什么船','在#能买到什么船','#的船价','#有哪些船卖','#有哪些飞船','#有什么船卖','#都卖什么船','查一下#卖什么船','我想知道#卖什么船']:[])]:
    ['what ships are sold at #','ships at #','what ships can I buy at #','what ships does # sell','show ships at #'])
  addNames('site.parts',site,names,zh?['#卖什么配件','#卖哪些配件','#有什么配件','查#卖什么配件',...(extended?['#卖什么装备','#有哪些配件','#卖哪些部件','#可以买什么配件','#的配件','#有什么配件卖','#能买到什么配件','#都卖什么配件','查询#配件','查一下#卖什么配件']:[])]:
    ['what parts are sold at #','parts at #','what parts can I buy at #','what components are sold at #','what parts does # sell','show parts at #'])
 }
 for(const [sys,pair]of Object.entries(systemNames)){
  const names=zh?[pair[0],pair[0]+'星系',...(sys==='stanton'?['史坦顿']:sys==='pyro'?['派洛']:[])]:[pair[1],pair[1]+' system']
  addNames('map.place',sys+'|@system',names,zh?['#在哪儿','#在哪','#怎么走','#在哪里','查#','打开#','查看#','去#怎么走','#怎么去','导航到#','这个#在哪儿','打开#的星图','定位#']:['show #','show me #','where is #','locate #','how do I get to #','open # on the star map'])
 }
 for(const {value,zh:cn,en} of places['map.place']){
  const important=[17,269,267,503,14,566,390,165].includes(value)
  const primary=typeof value==='string'||marketSites.has(value)
  const names=zh?[cn,...(common[cn]||[])]:/^area\s*18$/i.test(en)?[en,'Area eighteen']:value===269?[en,'Seraphim']:value===17?[en,'Checkmate Station']:[en]
  addNames('map.place',value,names,zh?['查看#','#在哪儿','#怎么走',...(primary?['#','星图查看#','打开#','查#','#在哪','#在哪里','#怎么去']:[]),...(important?['看看#','定位#','打开#的星图','看一下#','切换到#','导航到#','去#怎么走','#的位置','查一下#','怎么去#','这个#在哪儿']:[])]:
    ['show #','locate #','where is #','how do I get to #',...(primary?['show me #','open # on the star map','open #','navigate to #','directions to #']:[])])
  if(marketSites.has(value)){
   addNames('map.place',value,names,zh?['#有什么服务','#卖什么',...([269,17,267].includes(value)?['#有哪些服务','#有什么商店','查看#服务','#提供什么服务','#有什么设施','#能干什么','#卖什么东西','#哪里买东西','#在什么位置','#在哪个星系','怎么到#','怎么能去#','我想去#','给我查一下#','帮我查#','查#的位置','查#有什么服务','#资料','#站内服务','介绍一下#']:[])]:
     ['services at #','what services are available at #','what does # sell','show shops at #'])
  }
 }
 for(const {value,zh:cn,en} of places['walk.place'])addNames('walk.place',value,[zh?cn:en],zh?['#步行导航','打开#步行地图','查看#站内地图','打开#的步行导航']:['walking map of #','walking directions for #','open the walking map of #'])
 for(const name of places['deck.name']){
  if(/[\u3400-\u9fff]/.test(name)!==zh||/^\d+$/.test(name))continue
  addNames('deck.name',name,[name],zh?['切到#','切换到#','切换#','查看#甲板']:['switch to #','show deck #'])
 }
 const pcmItems=spokenEntries(byName,zh)
 // A flat constraint has room for 16,384 phrases including wake+action.
 // Keep every action and named destination and its key forms. The larger
 // compositional PCM grammar and typed input retain every spoken synonym.
 const seenDest=new Set(),extra=[]
 if(zh)for(const row of pcmItems){
  const key=row.id+'/'+row.value
  if(!seenDest.has(key)){seenDest.add(key);continue}
  if(row.value==null||['tour.play','film.play'].includes(row.id))continue
  if(/^(?:星图查看|看一下|查看.+的步行导航|打开.+的步行导航|切换到|舰船查询|显示|想去|看看|查一下)|(?:的购买地点|的售卖地点|卖的地点|有什么服务|在哪里|怎么去|在哪里买|的星图)$/.test(row.text))extra.push(row)
 }
 const omit=new Set(extra.slice(0,Math.max(0,pcmItems.length-13100)))
 const items=omit.size?Object.freeze(pcmItems.filter(x=>!omit.has(x))):pcmItems
 const lib={items,pcmItems,valid,byName,head,ambiguous}
 cache.set(lang,lib)
 return lib
}
// The same named calls are accepted on their own and before a command.
// Match longest first so an opening such as "伊森你好" is consumed whole.
// Windows dictation and the text tester may use digits instead of number words.
// Expand only delimited, bounded values. Keep ship labels such as 890 Jump intact.
function numericEnglish(text,desktop){
 let s=String(text).normalize('NFKC').trim()
 if(!/\d/.test(s)){
  // Older builds printed plural units for one. Keep pasted examples usable.
  return desktop?s.replace(/\b(go to|skip back|skip forward) one (minutes|seconds)\b/gi,(_,lead,unit)=>lead+' one '+unit.slice(0,-1)):s
 }
 if(/[-+−.]\s*\d|\d\s*[.]\s*\d/.test(s)&&desktop)return ''
 if(!desktop)return s.replace(/\b(deck|level|floor|basement|size|s)\s*(\d{1,2})\b/gi,
  (raw,unit,n)=>numbers[+n]?unit+' '+numbers[+n]:raw)
 const {number}=require('./voice-home.cjs')
 const time=/^((?:(?:(?:hey|hello|are you there)\s+)?ea?son(?:\s+are you there)?[,\s]+)?(?:(?:can you|please|could you)\s+)?)(?:(?:go to|jump to|seek to)\s+)?(\d{1,2}):(\d{2})$/i.exec(s)
 if(time){
  const m=+time[2],n=+time[3]
  if(m>60||n>59||m>30&&n)return ''
  s=time[1]+'go to '+(m?m+(m===1?' minute':' minutes'):'')+(n||!m?' '+n+(n===1?' second':' seconds'):'')
 }
 if(s.includes(':')||/\d{4,}/.test(s))return ''
 return s.replace(/(\d)\s*%/g,'$1 percent')
   .replace(/\b(?:jump|seek) to (?=\d+ minutes? \d+ seconds?)/i,'go to ')
   .replace(/\b1 (seconds|minutes)\b/gi,(_,unit)=>'1 '+unit.slice(0,-1))
   .replace(/\b(\d{1,3})\b/g,(_,n)=>+n<=100?number(+n,false):'invalid')
}
const namedCalls=new Map()
function resolve(text,lang='zh',desktop=false){
 const dict=build(lang,desktop)
 if(lang==='en'&&!desktop&&/\b(?:deck|level|floor|basement|size|s)\s*(?:[+−-]\s*\d|\d+\s*[.]\s*\d)/i.test(text))return
 // A named location (for example S1 or Deck 1) wins over a numeric alias.
 // The toolbar prints "24 h". Its spoken form is "twenty four hours".
 if(desktop&&lang==='en')text=String(text).replace(/\b24\s*h(?:rs?)?\b/gi,'twenty four hours')
 const raw=norm(lang==='en'&&desktop?numericEnglish(text,true):text),key=lang==='zh'?raw.replace(/s([1-4])(?=量子)/gu,(_,n)=>'s'+nums[Number(n)]):raw
 const direct=dict.byName.get(key)
 if(direct)return direct
 if(!namedCalls.has(lang))namedCalls.set(lang,dict.items.filter(x=>x.id==='wake').map(x=>norm(x.text)).sort((a,b)=>b.length-a.length))
 const call=namedCalls.get(lang).find(lead=>key.startsWith(lead))
 const body=call?key.slice(call.length):key
 const polite=lang==='zh'?/^(麻烦你|麻烦|请你|请|帮我|给我)/u:/^(canyou|please|couldyou)/u
 const request=body.replace(polite,'')
 const row=dict.byName.get(body)||dict.byName.get(request)||
  (lang==='en'?dict.byName.get(request.replace(/please$/,'')):undefined)
 // Extra read-only variants are resolved to an existing dictionary entry.
 // Never infer an action, a setting, a partial ship name or a price from speech.
 if(!row&&!desktop&&lang==='zh'&&!/(别|取消|不想|不要|不准|停止|关闭|关掉|断开|禁止|清空)/.test(request)){
  const q=request.replace(/^(?:请问|我想知道|我想查一下|我想查|我想去|告诉我|麻烦查一下|查一下|查询|这个|那个|查查|帮我查一下)+/,'').replace(/[吧呢啊呀吗嘛]+$/,'')
  const aliases=[
   ['ship.price',q.replace(/^(?:哪里能买到|哪里可以买到|在哪里买(?:这个)?|哪里卖|在哪可以买到|哪儿能买到|哪里买|哪儿卖|怎么购买)(.+)$/,'$1在哪买').replace(/(?:的购买地点|在哪里有卖|在哪里卖|在哪儿卖|在哪卖|在哪里可以买|的售卖地点|哪里有卖|在哪里买|在哪儿买)$/,'在哪买').replace(/(?:的售价|价格是多少|的价格是多少|售价|卖多少钱|的?价格)$/,'多少钱')],
   ['map.place',q.replace(/^(?:星图查看|看一下|导航到|定位|查|打开|切换到|看看|怎么去|如何前往|怎么到|去)(.+?)(?:的星图|怎么走)?$/,'查看$1').replace(/(?:怎么去|在哪里|在哪|怎么飞过去|的位置|在哪个星系)$/,'在哪儿')],
   ['site.ships',q.replace(/(?:都卖什么船|卖什么飞船|有卖什么船|有哪些飞船|都有哪些船|有哪些船|卖哪些船只|可以买到什么船)$/,'卖什么船')],
   ['site.parts',q.replace(/(?:都卖什么配件|都有哪些配件|有什么部件|有哪些配件|有哪些零件|卖什么零件|卖什么组件|卖什么部件)$/,'卖什么配件')]
  ]
  for(const [id,phrase]of aliases)for(const test of [phrase,q]){
   const exact=dict.byName.get(test)
   if(exact?.kind==='view'&&exact.id===id)return {...exact,prompt:!!call}
  }
 }
 if(!row&&lang==='en'&&!desktop&&/\d/.test(raw)){
  const numeric=numericEnglish(text,false)
  if(norm(numeric)!==raw)return resolve(numeric,lang,false)
 }
 if(!row||['wake','cancel'].includes(row.id))return
 return {...row,prompt:!!call}
}
function isIntent(word,lang){
 if(Object.hasOwn(vocabulary,word?.id))return 'base'
 const row=build(lang,word?.kind==='desk').byName.get(norm(word?.text||''))
 if(!row||row.id!==word.id||row.value!==word.value)return ''
 return row.kind
}
module.exports={build,resolve,isIntent,norm,base}
