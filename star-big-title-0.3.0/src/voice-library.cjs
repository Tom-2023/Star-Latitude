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
 nyx:['尼克斯一|尼克斯一号|尼克斯|尼克斯星球介绍','nyx one|nyx'],
 hathor:['哈索尔|哈索尔设施|激光校准|激光校准平台|校准平台|激光平台|哈索尔激光校准','hathor|laser calibration|laser platform'],
 onyx:['玛瑙|玛瑙设施|马脑|玛瑙任务|玛瑙基地','onyx|onyx facility']
}
const nums=['零','一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十']
const numbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty']
const ord=['ground','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth']
const common={
 '奥里森':['奥迪森','奥利森'], '十八区':['十八区','十八号区'], '尼克斯 I':['尼克斯一','尼克斯一号'], '炽天使空间站':['赤天使空间站','炽天使','赤天使'],
 '六角湾':['六角湾空间站'], '列夫斯基':['列夫司机'], '新巴贝奇':['新巴贝奇','新巴贝基'], '微科星':['微科','威科星'], '弧光星':['弧光','弧光集团'],
 '铁甲突袭':['铁甲突袭版'], '北极星':['北极星号'], '银河':['银河号'], '回收者':['回收者号'], '英仙座':['英仙'], '激光鲨':['激光鲨'], '锤头鲨':['垂头鲨'],
 '量子矿':['量子矿石'], '快帆':['快帆号']
}
const replacements={ '890jump':['八九零','八九零跃动','起源八九零'],hullc:['货轮西','货西','货C'], '400i':['四百艾','四百i'], '600itouring':['六百艾旅行','六百旅行版'], '600iexplorer':['六百艾探索','六百探索版'] }
function build(lang){
 if(!['zh','en'].includes(lang))throw Error('language')
 if(cache.has(lang))return cache.get(lang)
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
 for(const w of phrases(lang,false))add(w.id,w.text,undefined,'base')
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
   if(!zh)add(id+(on?'.on':'.off'),w+(on?' on':' off'),undefined,'control')
   if(zh)add(id+(on?'.on':'.off'),'把'+w+(on?'打开':'关掉'),undefined,'control')
  }
 }
 if(zh){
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
 }
 adds('mode.exitqt',zh?['关闭量子','退出量子','关掉量子','退出量子模式','关闭量子模式','退出量子导航模式','关闭量子导航','关闭量子导航模式']:['exit quantum mode','leave quantum mode','turn off quantum mode'],undefined,'control')
 adds('mineral.list',zh?['矿表','查看矿表','查一下矿表','查矿表','查找矿表','查找一个矿表','打开矿表','矿产分布','矿产分布图','打开矿产分布','查看矿产分布','看看矿产分布','矿点分布','打开矿产分布图','查看矿产分布图','矿石分布','看矿表','打开矿物表']:['mineral list','show mineral list','show mineral distribution','mineral distribution','ore map','show ore map'],'all')
 adds('film.play',zh?['重播','重播PV','重播批微','重播简报','重播任务简报','重放PV','再放一遍','再播一遍','重新播放','重播上一个PV','重新播放上一段','重播最近的简报']:['replay','replay briefing','replay last briefing','replay pv','play that again'],'recent')
 for(const [key,names] of Object.entries(brief))for(const n of names[ix].split('|')){
 adds('film.play',zh?['重播'+n,'重播'+n+'PV','播放'+n+'PV','播放'+n,'重播'+n+'简报','播放'+n+'的简报','重播'+n+'的PV']:['replay '+n,'play '+n,'replay '+n+' briefing','play '+n+' briefing'],key)
 }
 for(let n=0;n<nums.length;n++){
  const name=nums[n],ordinal=ord[n],num=numbers[n]
  adds('deck.level',zh?['第'+name+'层','切换第'+name+'层','切换到第'+name+'层','到第'+name+'层','切到第'+name+'层',name+'层',name+'楼','甲板'+name,'第'+name+'层甲板','显示第'+name+'层']:[ordinal+' floor','switch to the '+ordinal+' floor','floor '+num,'show deck '+num,'deck '+num,'level '+num],n)
  if(n)adds('deck.level',zh?['地下'+name+'层','负'+name+'层','切到地下'+name+'层']:['basement '+num],-n)
 }
 for(let n=1;n<=4;n++){
  for(const d of zh?['S'+nums[n],nums[n]+'级',nums[n]+'号',nums[n]+'尺寸']:['size '+numbers[n],'s '+numbers[n]])
   for(const engine of zh?['量子','量子引擎','量子驱动器','量子发动机']:[' quantum drive',' quantum engine'])
    adds('drive.shop',zh?[d+engine+'哪里买',d+engine+'在哪买',d+engine+'怎么买','查一下'+d+engine,'查看'+d+engine,d+engine+'的购买地点',d+engine+'怎么获得','哪里能买到'+d+engine]:['where to buy a '+d+engine,'find '+d+engine,'show '+d+engine],'s'+n)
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
  const names=zh?[cn,...(common[cn]||[]),...(replacements[value]||[])]:[en]
  if(id==='ship.price')addNames(id,value,names,zh?['#多少钱','#在哪买','#哪里买','#怎么买','查看#价格','查一下#多少钱','#的购买地点','哪里能买到#']:['how much is the #','where to buy the #','price of #','find the #'])
  if(id==='ship.weapons')addNames(id,value,names,zh?['#的武器配置','查看#的默认武器配置','#默认武器配置','#的默认武器配置','#的配装','#带什么武器']:['show # weapons','# loadout','weapons on the #'])
  if(id==='mineral.find')addNames(id,value,names,zh?['查看#','查找#','打开#','#在哪挖','#分布','#的分布','#哪里有','查一下#','查#']:['find #','show #','where to mine #'])
 }
 for(const {value,zh:cn,en} of places['map.place']){
  const primary=typeof value==='string'||[165,267,269,503,566,14].includes(value)
  addNames('map.place',value,zh?[cn,...(common[cn]||[])]:[en],zh?(primary?['查看#','打开#','看看#','定位#','星图查看#','打开#的星图','看一下#','切换到#']:['查看#','星图查看#']):['show #','locate #'])
 }
 for(const {value,zh:cn,en} of places['walk.place'])addNames('walk.place',value,[zh?cn:en],zh?['#步行导航','打开#步行地图','查看#站内地图','打开#的步行导航']:['walking map of #','walking directions for #'])
 for(const name of places['deck.name']){
  if(/[\u3400-\u9fff]/.test(name)!==zh||/^\d+$/.test(name))continue
  addNames('deck.name',name,[name],zh?['切到#','切换到#','切换#','查看#甲板']:['switch to #','show deck #'])
 }
 const items=Object.freeze([...byName.values()].map(Object.freeze))
 const lib={items,valid,byName,head,ambiguous}
 cache.set(lang,lib)
 return lib
}
// The same named calls are accepted on their own and before a command.
// Match longest first so an opening such as "伊森你好" is consumed whole.
const namedCalls=new Map()
function resolve(text,lang='zh'){
 const dict=build(lang)
 const raw=norm(text),key=lang==='zh'?raw.replace(/s([1-4])(?=量子)/gu,(_,n)=>'s'+nums[Number(n)]):raw
 const direct=dict.byName.get(key)
 if(direct)return direct
 if(!namedCalls.has(lang))namedCalls.set(lang,dict.items.filter(x=>x.id==='wake').map(x=>norm(x.text)).sort((a,b)=>b.length-a.length))
 const call=namedCalls.get(lang).find(lead=>key.startsWith(lead))
 const body=call?key.slice(call.length):key
 const polite=lang==='zh'?/^(麻烦你|麻烦|请你|请|帮我|给我)/u:/^(canyou|please|couldyou)/u
 const row=dict.byName.get(body)||dict.byName.get(body.replace(polite,''))
 if(!row||['wake','cancel'].includes(row.id))return
 return {...row,prompt:!!call}
}
function isIntent(word,lang){
 if(Object.hasOwn(vocabulary,word?.id))return 'base'
 const row=build(lang).byName.get(norm(word?.text||''))
 if(!row||row.id!==word.id||row.value!==word.value)return ''
 return row.kind
}
module.exports={build,resolve,isIntent,norm,base}
