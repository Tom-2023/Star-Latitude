'use strict'
// Each row shows one example per command first. Opposite actions share a row.
// The host supplies the actual local phrases. Never invent commands for unknown slots.
const sections=[
 ['电源与飞行','Power and flight','驾驶席 · 先接通主电源，再分别给各系统供电。','Pilot · Switch on ship power before powering individual systems.',[
  ['主电源','Main power','power.on power.off','打开电源|关闭电源'],
  ['引擎','Engines','engine.on engine.off'],
  ['护盾','Shields','shield.on shield.off'],
  ['武器电源','Weapon power','weapon.on weapon.off'],
  ['起落架','Landing gear','gear.down gear.up'],
  ['飞行耦合','Coupled flight','coupled.on coupled.off'],
  ['灯光','Lights','lights.on lights.off'],
  ['垂直起降','VTOL','vtol.on vtol.off'],
  ['机翼','Wings','wings.open wings.close'],
  ['舱门','Doors','door.open door.close'],
  ['门锁','Door locks','lock.on lock.off'],
  ['塔台','Air traffic control','atc.request','呼叫塔台|请求起飞|请求降落','contact ATC|request takeoff|request landing']
 ]],
 ['量子与模式','Quantum and modes','驾驶席 · 开关量子只切换导航模式。跃迁途中不执行。采矿、打捞需要对应船型。','Pilot · Quantum changes navigation mode only. No changes in transit. Mining and salvage require compatible ships.',[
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
 ['炮手与火控','Gunnery','驾驶员和炮手均可尝试交替射击、前后置瞄准。其余火控开关需要对应炮位开放。打开面板不会切换游戏席位。','Pilots and gunners can request staggered fire and lead or lag aiming. Other switches require a supported turret. Opening the panel does not change seats.',[
  ['交替射击','Staggered fire','stagger.on stagger.off','开启交替射击|关闭交替射击|改为齐射'],
  ['前后置瞄准','Lead and lag','lag.off lag.on','切换前置瞄准|切换后置瞄准'],
  ['云台锁定','Gimbal lock','gimbal.on gimbal.off','打开云台锁定|关闭云台锁定'],
  ['增光与夜视','Night vision','amplify.on amplify.off','打开夜视|关闭夜视','turn on night vision|turn off night vision'],
  ['精确瞄准线','Precision lines','lines.on lines.off'],
  ['独立瞄准点','Single pips','single.on single.off'],
  ['准星淡出','Fading pips','fade.on fade.off'],
  ['炮手面板','Gunner panel','gunner.open','打开炮手面板|查看火控面板']
 ]],
 ['星图与仪表','Map and dashboard','这里切换的是星纬画面。查看地点不会修改游戏里的航线。','These commands change Star Latitude views. Looking up a location does not change your in-game route.',[
  ['打开或收起星图','Star map','map.open map.close','打开星图|关闭星图|打开地图|打开量子地图'],
  ['星图定位','Look up a location','map.place','查看十八区|查看奥里森|查看戴玛尔','show Area18|show Orison|show Daymar'],
  ['量子读数','Quantum readout','qt.toggle qt.time qt.distance','切换量子单位|切换秒数|切换量子距离'],
  ['工程面板','Engineering','engineering.open','打开工程面板'],
  ['合约','Contracts','contract.open','打开任务面板|任务详情'],
  ['返回','Return','view.back','返回|回到仪表盘']
 ]],
 ['船内与步行','Ship and station interiors','按当前地图可用的楼层和舱室切换。船名、地点和甲板名都可以在上面搜索。','Switch between available decks or floors on the current map. Search by ship, location or deck name.',[
  ['舰内导航','Ship layout','ship.open','打开舱位图|船内导航'],
  ['货物配载','Cargo','cargo.open','查看货物|查看货网格|查看货仓'],
  ['医疗舱和范围','Medical','medical.open medical.range','查看医疗舱|查看医疗复活范围'],
  ['武备','Armory','armory.open','查看本舰武器'],
  ['步行导航','Walking maps','walk.open walk.place','打开步行导航|十八区步行导航|奥里森步行导航'],
  ['上下楼','Change floor','deck.next deck.previous deck.up deck.down'],
  ['楼层与甲板','Specific level','deck.level deck.name','第一层|切换第二层|第三层|切到上层甲板','first floor|second floor|third floor|switch to Bridge']
 ]],
 ['价格与资料','Prices and reference','按本地资料查询，价格和库存以游戏内为准。','Local reference data may differ from live prices and stock.',[
  ['船价与售点','Ship prices and shops','ship.price','北极星多少钱|银河在哪买|铁甲突袭多少钱','how much is the Polaris|where to buy the Galaxy'],
  ['出厂武器','Stock weapons','ship.weapons','北极星的武器配置|银河的默认武器配置','show Polaris weapons|Galaxy loadout'],
  ['量子引擎售点','Drive shops','drive.shop','一级量子引擎哪里买|二级量子引擎哪里买|三级量子引擎在哪买|四级量子引擎在哪买','find size one quantum drive|find size two quantum drive|find size three quantum drive|find size four quantum drive'],
  ['矿表与分布','Ore data','mineral.list mineral.find','查看矿表|查看矿产分布|量子矿在哪挖','show mineral list|where to mine Quantainium']
 ]],
 ['任务简报与监听','Briefings and listening','没有最近播放记录时，重播不会启动其他简报。想停止这次监听，直接说取消。','Replaying without a history does nothing. Say cancel to end the active listening window.',[
  ['重播简报','Replay briefing','film.play','重播PV|重播围攻奥里森|重播玛瑙设施|重播哈索尔|重播尼克斯一|重播战术打击群','replay last briefing|replay siege of orison|replay onyx|replay hathor|replay nyx one|replay tactical strike group'],
  ['结束监听','Stop listening','cancel','取消|停止监听']
 ]]
]
function rows(groups,locale){
 const ix=locale==='zh'?3:4
 return sections.map(([cn,en,tip,hint,cards])=>({cn,en,tip,hint,cards:cards.map(row=>{
  const ids=row[2].split(' '),all=ids.flatMap(id=>groups[id]||[])
  const main=(row[ix]||'').split('|').filter(x=>all.includes(x))
  for(const id of ids){
   const items=groups[id]
   if(items?.length&&!main.some(x=>items.includes(x)))main.push(items[0])
  }
  return {cn:row[0],en:row[1],main,all}
 }).filter(card=>card.main.length)}))
}
module.exports={sections,rows}
