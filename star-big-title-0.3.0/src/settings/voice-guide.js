'use strict'
// Each row shows one example per command first. Opposite actions share a row.
// The host supplies the actual local phrases. Never invent commands for unknown slots.
const sections=[
 ['电源与飞行','Power and flight','驾驶席 · 先接通主电源，再分别给各系统供电。','Pilot · Switch on ship power before powering individual systems.',[
  ['主电源','Main power','power.on power.off','打开电源|关闭电源'],
  ['引擎','Engines','engine.on engine.off'],
  ['护盾','Shields','shield.on shield.off'],
  ['武器电源','Weapon power','weapon.on weapon.off'],
  ['起落架','Landing gear','gear.down gear.up','放下起落架|收起起落架|帮我收一下起落架|把起落架放下去'],
  ['飞行耦合','Coupled flight','coupled.on coupled.off'],
  ['灯光','Lights','lights.on lights.off'],
  ['垂直起降','VTOL','vtol.on vtol.off'],
  ['机翼','Wings','wings.open wings.close'],
  ['舱门','Doors','door.open door.close'],
  ['门锁','Door locks','lock.on lock.off'],
  ['塔台','Air traffic control','atc.request','呼叫塔台|请求起飞|请求降落','contact ATC|request takeoff|request landing'],
  ['装卸区','Cargo loading','cargo.request','申请装卸区|申请装货区|申请卸货区','request a loading area|request cargo loading|request cargo unloading']
 ]],
 ['量子与模式','Quantum and modes','驾驶席 · 开关量子只切换导航模式。跃迁途中不执行。采矿、打捞需要对应船型。','Pilot · These commands switch navigation modes. You can’t switch during quantum travel. Mining and salvage require a compatible ship.',[
  ['量子导航','Quantum navigation','mode.quantum mode.exitqt','打开量子|关闭量子|进入量子导航模式|退出量子导航模式'],
  ['飞行与巡航','Flight and cruise','mode.flight mode.nav','切回飞行模式|切换巡航模式'],
  ['战斗与武器','Combat and weapons','mode.scm mode.weapons','切换战斗模式|切换武器模式'],
  ['扫描','Scan','mode.scan','切换扫描模式'],
  ['采矿与打捞','Mining and salvage','mode.mining mode.salvage','切换采矿模式|切换打捞模式'],
  ['过载保护','G-safe','gsafe.on gsafe.off'],
  ['瞄准辅助','ESP','esp.on esp.off'],
  ['近距辅助','Proximity assist','assist.on assist.off'],
  ['高级显示','Advanced HUD','hud.on hud.off']
 ]],
 ['炮手与火控','Gunnery','驾驶员和炮手均可尝试交替射击、前后置瞄准。其余火控开关需要对应炮位开放。打开面板不会切换游戏席位。','Pilots and gunners can toggle staggered fire and switch between lead and lag pips. Other controls depend on the turret. Opening this panel won’t change your seat.',[
  ['交替射击','Staggered fire','stagger.on stagger.off','开启交替射击|关闭交替射击|改为齐射'],
  ['前后置瞄准','Lead and lag pips','lag.off lag.on','切换前置瞄准|切换后置瞄准'],
  ['云台锁定','Gimbal lock','gimbal.on gimbal.off','打开云台锁定|关闭云台锁定'],
  ['增光与夜视','Night vision','amplify.on amplify.off','打开夜视|关闭夜视','turn on night vision|turn off night vision'],
  ['精确瞄准线','Precision lines','lines.on lines.off'],
  ['独立瞄准点','Single pips','single.on single.off'],
  ['准星淡出','Fading pips','fade.on fade.off'],
  ['炮手面板','Gunner panel','gunner.open','打开炮手面板|查看火控面板']
 ]],
 ['星图与仪表','Map and dashboard','这里切换的是星纬画面。查看地点不会修改游戏里的航线。','These commands change Star Latitude views. Looking up a location does not change your in-game route.',[
  ['打开或收起星图','Star map','map.open map.close','打开星图|关闭星图|打开地图|打开量子地图'],
  ['星图定位','Look up a location','map.place','查看十八区|查奥迪森|奥里森在哪儿|赤天使空间站有什么服务|死局空间站怎么走|尼克斯在哪儿|查看戴玛尔','show Area18|show Orison|where is Seraphim Station|how do I get to Checkmate|show Nyx|show Daymar'],
  ['量子读数','Quantum readout','qt.toggle qt.time qt.distance','切换量子单位|切换秒数|切换量子距离'],
  ['工程面板','Engineering','engineering.open','打开工程面板'],
  ['合约','Contracts','contract.open','打开任务面板|任务详情'],
  ['返回','Return','view.back','返回|回到仪表盘']
 ]],
 ['船内与步行','Ship and station interiors','按当前地图可用的楼层和舱室切换。船名、地点和甲板名都可以在上面搜索。','Switch between available decks or floors on the current map. Search by ship, location or deck name.',[
  ['舰内导航','Ship layout','ship.open','打开舱位图|船内导航'],
  ['货物配载','Cargo','cargo.open','查看货物|查看货网格|查看货仓|我想看一下货舱'],
  ['医疗舱和范围','Medical','medical.open medical.range','查看医疗舱|查看医疗复活范围'],
  ['武备','Armory','armory.open','查看本舰武器'],
  ['步行导航','Walking maps','walk.open walk.place','打开步行导航|十八区步行导航|奥里森步行导航'],
  ['上下楼','Change floor','deck.next deck.previous deck.up deck.down'],
  ['楼层与甲板','Specific level','deck.level deck.name','第一层|切换第二层|第三层|切到上层甲板','first floor|second floor|third floor|switch to Bridge']
 ]],
 ['价格与资料','Prices and reference','按本地资料查询，价格和库存以游戏内为准。','Local reference data may differ from live prices and stock.',[
  ['船价与售点','Ship prices and shops','ship.price','北极星多少钱|银河在哪买|铁甲突袭多少钱','how much is the Polaris|where to buy the Galaxy'],
  ['出厂武器','Stock weapons','ship.weapons','北极星的武器配置|银河的默认武器配置','show Polaris weapons|Galaxy loadout'],
  ['按地点查售船','Ships by location','site.ships','奥里森卖什么船','what ships are sold at Orison|ships at Orison'],
  ['按地点查配件','Parts by location','site.parts','炽天使空间站卖什么配件','what parts are sold at Seraphim Station|parts at Seraphim Station'],
  ['量子引擎售点','Drive shops','drive.shop','一级量子引擎哪里买|二级量子引擎哪里买|三级量子引擎在哪买|四级量子引擎在哪买','find size one quantum drive|find size two quantum drive|find size three quantum drive|find size four quantum drive'],
  ['矿表与分布','Ore data','mineral.list mineral.find','查看矿表|查看矿产分布|量子矿在哪挖','show mineral list|where to mine Quantainium']
 ]],
 ['导览、简报与监听','Tours, briefings and listening','「重播简报」播放上次看过的影片，「打开任务PV」只看正在追踪的合约。登舰导览需要坐在对应岗位、接通主电源并开启该岗位的导览。手机和平板还要在「副屏与动画」开启手机自动播放。','Replay the briefing plays the last film. Open the mission briefing follows your tracked contract. For a ship tour, take the matching seat, switch on ship power and enable the tour for your role. On phones and tablets, also enable mobile autoplay under Displays.',[
  ['任务和地点简报','Mission and location briefings','film.play','打开任务PV|重播简报|打开当前地点介绍|打开尼克斯一介绍|重播围攻奥里森|重播玛瑙设施|重播哈索尔|重播战术打击群','open the mission briefing|replay last briefing|open the location introduction|open the nyx one introduction|replay siege of orison|replay onyx|replay hathor|replay tactical strike group'],
  ['登舰导览','Boarding tours','tour.play','打开导览|再放一次导览|重播舰长欢迎语|播放驾驶员导览|打开舰长引导|重播驾驶员导引','open the ship tour|show me around|replay the welcome message for the captain|play the tour for the pilot|open the boarding tour for the captain'],
  ['结束本轮','End the conversation','cancel','拜拜|白白|停止监听|取消','bye|stop listening|cancel']
 ]]
]
function rows(groups,locale){
 const ix=locale==='zh'?3:4
 const consoleCommands=['星纬主程序和回放','Star Latitude and replay','星纬或回放在前台时，常驻唤醒后说「换个皮肤」，接着说「暮紫」。说「拜拜」或点正在听的小球结束本轮。麦克风关闭时可点箭头打字。','In desktop wake-word mode, try “Hey Eason”, “Change the theme”, then “Violet”. Say “bye” or click the listening orb to finish. Use the arrow to type with the mic off.',[
  ['找界面和设置','Pages and controls','desk.page desk.find','详细记录|打开详细记录|近三天|所有记录|航程回顾|切换皮肤|记录设置|音频设置|声音设置|尼克斯一怎么开|打开回放面板|警报在哪设置|试麦在哪|待机资讯在哪','flight details|open flight details|three days|journey|retention|audio settings|open recorder|where can I test my microphone'],
  ['妙联宝连接与排查','Stream Dock setup','desk.dock','妙联宝怎么连|星纬按键在哪|找不到星纬按键|妙联宝连不上|打开插件目录|配对码填在哪','how to connect stream dock|check mirabox|where is the star latitude key|open plugin folder'],
  ['按设备学连接','Pairing','desk.learn','苹果手机怎么配对|安卓怎么连接|鸿蒙怎么连接|遥测在哪开','pairing on iPhone|how to connect android'],
  ['问使用方法','Ask for a tutorial','desk.topic','怎么免扫码|怎么配载|怎么唤醒你|怎么换按键|回放教程在哪里','how to reconnect|how to record'],
  ['显示和声音','Display and audio','desk.switch desk.number','关闭待机资讯|打开驾驶员导览|标题音量调到五十|警报音量调到六十','turn off standby news|set title volume to fifty'],
  ['外观和标题','Themes and titles','desk.skin','换成雾蓝|切换到战术主题|换成标题B','switch to mist theme|switch to Graphite|switch to Violet'],
  ['仪表录屏','Recording and playback','desk.record','开始录制双端|停止录制|打开最新回放','record both devices|stop recording|open replay'],
  ['回到某个事件','Find an event','desk.event','上一个切点|刚才盾掉光那会儿|下一次离舰|找一下刚才被锁定那段','next marker|when my shields went down'],
  ['定位和剪辑','Seek and trim','desk.seek desk.mark','跳到两分十秒|暂停回放|标记入点|标记出点','go to two minutes ten seconds|pause replay|mark in|mark out']
 ]]
 return (groups['desk.page']?[consoleCommands,...sections]:sections).map(([cn,en,tip,hint,cards])=>({cn,en,tip,hint,cards:cards.map(row=>{
  const ids=row[2].split(' '),all=ids.flatMap(id=>groups[id]||[])
  const main=(row[ix]||'').split('|').filter(x=>all.includes(x))
  for(const id of ids){
   const items=groups[id]
   if(items?.length&&!main.some(x=>items.includes(x)))main.push(items[0])
  }
  return {cn:row[0],en:row[1],ids,main,all}
 }).filter(card=>card.main.length)}))
}
module.exports={sections,rows}
