'use strict';
// The desktop editor and loopback server use the very same input grid. This
// module intentionally has no IO, storage, Electron or vendor SDK dependency.
(function (root, build) {
  const model = build();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.SLDeckModel = model;
})(globalThis, function () {
  const entries = [
    ['voice.wake','伊森','Eason','唤醒伊森　游戏前台控制仪表和舰船，桌面控制星纬','Wake Eason · Active game for cockpit controls, otherwise Star Latitude'],
    ['gear.toggle','起落架','Gear','收放起落架','Toggle landing gear'],
    ['coupled.toggle','耦合','Coupled','切换飞行耦合','Toggle coupled flight'],
    ['lock.toggle','门锁','Lock','切换舰船门锁','Toggle the ship door lock'],
    ['door.open','开门','Open','请求打开舱门','Request doors open'],
    ['door.close','关门','Close','请求关闭舱门','Request doors closed'],
    ['atc.request','塔台','ATC','呼叫空中交通管制','Request air traffic control'],
    ['vtol.toggle','垂直','VTOL','切换垂直起降','Toggle VTOL'],
    ['lights.toggle','灯光','Lights','切换舰船灯光','Toggle ship lights'],
    ['map.show','星图','Map','固定星纬星图到副屏或手机。要打开游戏地图，请选「游戏地图」','Pin the Star Latitude map on a display. Choose GameMap for the in-game map.'],
    ['view.next','下视图','View +','切至下一屏仪表','Next instrument view'],
    ['view.prev','上视图','View −','切至上一屏仪表','Previous instrument view'],
    ['page.next','下页','Next','键盘翻到下一页','Next control page'],
    ['page.prev','上页','Back','键盘翻到上一页','Previous control page'],
    ['audio.mute','静音','Mute','切换星纬告警静音','Mute or restore Star Latitude alerts'],
    ['audio.up','音量＋','Vol +','调高星纬告警音量','Increase Star Latitude alert volume'],
    ['audio.down','音量－','Vol −','调低星纬告警音量','Decrease Star Latitude alert volume'],
    ['tool.portlock','挂点锁','Ports','切换所有挂点锁','Toggle all item ports'],
    ['tool.exitseat','紧急离席','Exit','紧急离席　按住 2 秒后松手','Emergency exit · Hold 2 s then release'],
    ['tool.transform','切换变形','Transform','按当前舰船状态切换变形','Cycle ship transformation'],
    ['tool.eject','座椅弹射','Eject','座椅弹射　按住 2 秒后松手','Eject · Hold 2 s then release'],
    ['tool.turret1','遥控炮塔1','Turret 1','进入一号遥控炮塔','Enter remote turret 1'],
    ["wings.open","展翼","Deploy","展开机翼","Deploy wings"],
    ["wings.close","收翼","Fold","收起机翼","Fold wings"],
    ["qt.toggle","量子单位","QT unit","切换量子时间和距离","Switch quantum units"],
    ["ship.open","舱位图","Decks","查看船舱分布","Show deck plan"],
    ["cargo.open","配载舱图","Grid","在副屏或手机查看本舰三维货格、容量和试排方案。仅支持有货格资料的船型","Show the 3D cargo planner on a panel or phone for ships with grid data."],
    ["medical.open","医疗","Medical","查看医疗舱","Show medical bay"],
    ["mode.nav","巡航","Cruise","切换巡航模式","Select navigation mode"],
    ["mode.scm","战斗","Combat","切换战斗模式","Select combat mode"],
    ["mode.quantum","量子","QT","切换量子模式","Select quantum mode"],
    ["mode.weapons","武器","Guns","切换武器模式","Select guns mode"],
    ["engineering.open","工程","Engineer","查看工程面板","Show engineering panel"],
    ["armory.open","武备","Armory","查看本舰武备","Show ship armory"],
    ["contract.open","合约","Task","查看当前合约","Show tracked contract"],
    ["mineral.list","矿表","Minerals","查看矿物分布","Show mineral list"],
    ["view.back","返回","Return","返回上一级仪表。翻实体键页请用翻页键或最右旋钮","Go back one panel. To change key pages, use the page keys or rightmost dial."],
    ["gunner.open","炮手","Gunner","查看炮手面板","Show gunner panel"],
    ["walk.open","步行","Walking","查看步行导航","Show walking map"],
    ["deck.up","上一层","Up","上移一层","Deck up"],
    ["deck.down","下一层","Down","下移一层","Deck down"],
    ["film.play.recent","重播","Replay","重播最近的简报","Replay recent briefing"],
    ['map.open', '开星图', 'Map +', '展开三维星图', 'Open star map'],
    ['map.close', '关星图', 'Map −', '收起三维星图', 'Close star map'],
    ['qt.time', '倒计时', 'QT time', '显示量子剩余时间', 'Show quantum countdown'],
    ['qt.distance', '余距', 'QT dist', '显示量子剩余距离', 'Show quantum distance'],
    ['medical.range', '医疗范围', 'Med R', '查看医疗床有效范围', 'Show medical bed range'],
    ['deck.next', '后甲板', 'Next L', '顺序切换到下一甲板', 'Next deck in list'],
    ['deck.previous', '前甲板', 'Prev L', '顺序切换到上一甲板', 'Previous deck in list'],
    ['mode.exitqt','退量子','Exit QT','切出量子模式','Leave quantum navigation mode'],
    ['mode.flight', '飞行', 'Flight', '切换飞行模式', 'Select flight mode'],
    ['mode.mining', '采矿', 'Mine', '切换采矿模式', 'Select mining mode'],
    ['mode.salvage', '回收', 'Salvage', '切换回收模式', 'Select salvage mode'],
    ['mode.scan', '扫描', 'Scan', '切换扫描模式', 'Select scan mode'],
    ['power.on', '电源开', 'Power +', '开启主电源', 'Enable main power'],
    ['power.off', '电源关', 'Power −', '关闭主电源', 'Disable main power'],
    ['engine.on', '引擎开', 'Engine +', '开启引擎电源', 'Enable engines'],
    ['engine.off', '引擎关', 'Engine −', '关闭引擎电源', 'Disable engines'],
    ['shield.on', '护盾开', 'Shield +', '开启护盾电源', 'Enable shields'],
    ['shield.off', '护盾关', 'Shield −', '关闭护盾电源', 'Disable shields'],
    ['weapon.on', '武器开', 'Guns +', '开启武器电源', 'Enable weapon power'],
    ['weapon.off', '武器关', 'Guns −', '关闭武器电源', 'Disable weapon power'],
    ['gsafe.on', '过载开', 'G-safe +', '开启过载保护', 'Enable G-force safety'],
    ['gsafe.off', '过载关', 'G-safe −', '关闭过载保护', 'Disable G-force safety'],
    ['esp.on', '瞄辅开', 'ESP +', '开启瞄准辅助', 'Enable aim assist'],
    ['esp.off', '瞄辅关', 'ESP −', '关闭瞄准辅助', 'Disable aim assist'],
    ['assist.on', '近辅开', 'Prox +', '开启近距辅助', 'Enable proximity assist'],
    ['assist.off', '近辅关', 'Prox −', '关闭近距辅助', 'Disable proximity assist'],
    ['hud.on', '高级开', 'HUD +', '开启高级抬头显示', 'Enable advanced HUD'],
    ['hud.off', '高级关', 'HUD −', '关闭高级抬头显示', 'Disable advanced HUD'],
    ['stagger.on', '交替开', 'Stag +', '开启交替射击', 'Enable staggered fire'],
    ['stagger.off', '交替关', 'Stag −', '关闭交替射击', 'Disable staggered fire'],
    ['gimbal.on', '锁炮开', 'Lock +', '开启万向炮座锁定', 'Enable gimbal lock'],
    ['gimbal.off', '锁炮关', 'Lock −', '关闭万向炮座锁定', 'Disable gimbal lock'],
    ['lag.on', '后置开', 'Lag +', '开启后置瞄准点', 'Enable lag pips'],
    ['lag.off', '后置关', 'Lag −', '关闭后置瞄准点', 'Disable lag pips'],
    ['amplify.on', '增光开', 'Gain +', '开启夜视增光', 'Enable light amplification'],
    ['amplify.off', '增光关', 'Gain −', '关闭夜视增光', 'Disable light amplification'],
    ['lines.on', '准线开', 'Lines +', '开启精确瞄准线', 'Enable precision lines'],
    ['lines.off', '准线关', 'Lines −', '关闭精确瞄准线', 'Disable precision lines'],
    ['single.on', '单点开', 'Pip +', '开启单独瞄准点', 'Enable single pips'],
    ['single.off', '单点关', 'Pip −', '关闭单独瞄准点', 'Disable single pips'],
    ['fade.on', '淡出开', 'Fade +', '开启瞄准点淡出', 'Enable fading pips'],
    ['fade.off', '淡出关', 'Fade −', '关闭瞄准点淡出', 'Disable fading pips'],
    ['film.play.tsg', '打击群', 'TSG', '重播战术打击群简报', 'Replay Tactical Strike Group briefing'],
    ['film.play.orison', '奥里森', 'Orison', '重播围攻奥里森简报', 'Replay Siege of Orison briefing'],
    ['film.play.onyx', '玛瑙', 'Onyx', '重播玛瑙设施简报', 'Replay Onyx Facility briefing'],
    ['film.play.nyx', '尼克斯', 'Nyx I', '重播尼克斯 I简报', 'Replay Nyx I briefing'],
    ['film.play.hathor', '哈索尔', 'Hathor', '重播哈索尔激光平台简报', 'Replay Hathor laser platform briefing'],
    ['tool.gear', '起落切换', 'Gear', '收放起落架', 'Toggle landing gear'],
    ['tool.door', '舱门', 'Doors', '切换舱门', 'Toggle doors'],
    ['tool.lock', '锁切换', 'Locks', '切换舱门锁', 'Toggle door lock'],
    ['tool.atc', '管制', 'ATC', '呼叫空管', 'Request traffic control'],
    ['tool.cargo', '装卸区', 'Cargo', '申请装卸区', 'Request a cargo loading area'],
    ['tool.dock', '对接', 'Dock', '申请或取消对接', 'Toggle docking request'],
    ['tool.power', '主电源', 'Power', '切换主电源', 'Toggle main power'],
    ['tool.engine', '引擎', 'Engine', '切换引擎电源', 'Toggle engines'],
    ['tool.shield', '护盾', 'Shield', '切换护盾电源', 'Toggle shields'],
    ['tool.weapon', '武器电源', 'WPN', '切换武器电源', 'Toggle weapon power'],
    ['tool.lights', '船灯', 'Lamps', '切换舰船灯光', 'Toggle lights'],
    ['tool.vtol', '垂直切换', 'VTOL', '切换垂直起降', 'Toggle VTOL'],
    ['tool.gsafe', '过载保护', 'G-safe', '切换过载保护', 'Toggle G-force safety'],
    ['tool.coupled', '耦合切换', 'CPLD', '切换飞行耦合', 'Toggle coupled flight'],
    ['tool.ready', '飞行准备', 'Ready', '进入飞行就绪状态', 'Flight ready'],
    ['tool.hud', '高级抬显', 'HUD', '切换高级抬头显示', 'Toggle advanced HUD'],
    ['tool.map', '游戏地图', 'GameMap', '切换游戏内星图', 'Toggle in-game map'],
    ['tool.mode', '主模式', 'Master', '循环切换主模式', 'Cycle master mode'],
    ['tool.ping', '脉冲', 'Ping', '请求一次扫描脉冲，实际响应以游戏为准', 'Request a single scan ping. Check the game for the result.'],
    ['tool.assist', '近距辅助', 'Prox', '切换近距辅助', 'Toggle proximity assist'],
    ['tool.scan', '扫描模式', 'Radar', '进入扫描模式，已进入时不重复切换', 'Select scan mode. No change if already scanning.'],
    ['tool.nav', '导航模式', 'NAV', '设置导航主模式', 'Set NAV master mode'],
    ['tool.scm', '作战模式', 'SCM', '设置作战主模式', 'Set SCM master mode'],
    ['tool.esp', '瞄准辅助', 'ESP', '切换瞄准辅助', 'Toggle aim assist'],
    ['tool.minetype', '矿头类型', 'Laser', '切换采矿激光类型', 'Change mining laser type'],
    ['tool.salfrac', '破碎', 'Fract', '回收对焦破碎模式', 'Focus fracture'],
    ['tool.saldiss', '解离', 'Split', '回收对焦解离模式', 'Focus disintegration'],
    ['tool.salcycle', '改装轮换', 'Mods', '轮换回收头改装件', 'Cycle salvage modifiers'],
    ['tool.salleft', '左回收头', 'Left', '选中左回收头', 'Focus left salvage head'],
    ['tool.salright', '右回收头', 'Right', '选中右回收头', 'Focus right salvage head'],
    ['tool.salboth', '双回收头', 'Both', '选中全部回收头', 'Focus all salvage heads'],
    ['tool.salplus', '拉宽光束', 'Wider', '增大光束间距', 'Widen beam spacing'],
    ['tool.salminus', '收窄光束', 'Narrow', '缩小光束间距', 'Narrow beam spacing'],
    ['tool.salreset', '回收归中', 'Reset', '回收云台归中', 'Centre salvage gimbal'],
    ['tool.fcstagger', '交替射击', 'Stagger', '切换交替射击', 'Toggle staggered fire'],
    ['tool.fclight', '夜视增光', 'Gain', '切换夜视增光', 'Toggle light amplification'],
    ['tool.fcgimbal', '炮座锁定', 'Gimbal', '切换炮座锁定', 'Toggle gimbal lock'],
    ['tool.fclag', '前后置', 'Lead', '切换前置或后置瞄准', 'Toggle lead and lag pips'],
    ['tool.fcsingle', '独立瞄点', 'Single', '切换独立瞄准点', 'Toggle individual pips'],
    ['tool.fcline', '精确准线', 'Lines', '切换精确瞄准线', 'Toggle precision lines'],
    ['tool.fcfade', '瞄点淡出', 'Fade', '切换瞄准点淡出', 'Toggle fading pips'],
    ['tool.decoy', '热诱弹', 'Decoy', '释放热诱弹', 'Release decoy'],
    ['tool.noise', '噪声场', 'Noise', '释放噪声场', 'Release noise'],
    ['tool.mobiglas', '手环', 'Wrist', '切换手环页面', 'Toggle mobiGlas'],
    ['tool.doortoggle', '门切换', 'Hatch', '切换全部舱门', 'Toggle all doors'],
    ['tool.wipe', '擦面罩', 'Wipe', '步行动作 · 擦面罩', 'On foot · Wipe visor'],
    ['tool.agree', '同意', 'Agree', '步行动作 · 同意', 'On foot · Agree'],
    ['tool.angry', '生气', 'Angry', '步行动作 · 生气', 'On foot · Angry'],
    ['tool.atease', '稍息', 'AtEase', '步行动作 · 稍息', 'On foot · At ease'],
    ['tool.attention', '立正', 'Stand', '步行动作 · 立正', 'On foot · Attention'],
    ['tool.blah', '喋喋不休', 'Blah', '步行动作 · 喋喋不休', 'On foot · Blah'],
    ['tool.bored', '无聊', 'Bored', '步行动作 · 无聊', 'On foot · Bored'],
    ['tool.bow', '鞠躬', 'Bow', '步行动作 · 鞠躬', 'On foot · Bow'],
    ['tool.burp', '打嗝', 'Burp', '步行动作 · 打嗝', 'On foot · Burp'],
    ['tool.cheer', '欢呼', 'Cheer', '步行动作 · 欢呼', 'On foot · Cheer'],
    ['tool.chicken', '胆小鬼', 'Chicken', '步行动作 · 胆小鬼', 'On foot · Chicken'],
    ['tool.clap', '鼓掌', 'Clap', '步行动作 · 鼓掌', 'On foot · Clap'],
    ['tool.come', '过来', 'Come', '步行动作 · 过来', 'On foot · Come'],
    ['tool.cry', '哭泣', 'Cry', '步行动作 · 哭泣', 'On foot · Cry'],
    ['tool.dance', '跳舞', 'Dance', '步行动作 · 跳舞', 'On foot · Dance'],
    ['tool.disagree', '反对', 'Oppose', '步行动作 · 反对', 'On foot · Disagree'],
    ['tool.failure', '失落', 'Fail', '步行动作 · 失落', 'On foot · Failure'],
    ['tool.flex', '秀肌肉', 'Flex', '步行动作 · 秀肌肉', 'On foot · Flex'],
    ['tool.flirt', '调情', 'Flirt', '步行动作 · 调情', 'On foot · Flirt'],
    ['tool.gasp', '惊讶', 'Gasp', '步行动作 · 惊讶', 'On foot · Gasp'],
    ['tool.gloat', '得意', 'Gloat', '步行动作 · 得意', 'On foot · Gloat'],
    ['tool.greet', '问好', 'Greet', '步行动作 · 问好', 'On foot · Greet'],
    ['tool.laugh', '大笑', 'Laugh', '步行动作 · 大笑', 'On foot · Laugh'],
    ['tool.launch', '起飞', 'Launch', '步行动作 · 起飞', 'On foot · Launch'],
    ['tool.point', '指向', 'Point', '步行动作 · 指向', 'On foot · Point'],
    ['tool.rude', '粗鲁', 'Rude', '步行动作 · 粗鲁', 'On foot · Rude'],
    ['tool.salute', '敬礼', 'Salute', '步行动作 · 敬礼', 'On foot · Salute'],
    ['tool.sit', '坐下', 'Sit', '步行动作 · 坐下', 'On foot · Sit'],
    ['tool.sleep', '睡觉', 'Sleep', '步行动作 · 睡觉', 'On foot · Sleep'],
    ['tool.smell', '闻气味', 'Smell', '步行动作 · 闻气味', 'On foot · Smell'],
    ['tool.taunt', '挑衅', 'Taunt', '步行动作 · 挑衅', 'On foot · Taunt'],
    ['tool.threaten', '威胁', 'Warn', '步行动作 · 威胁', 'On foot · Threaten'],
    ['tool.wait', '等待', 'Wait', '步行动作 · 等待', 'On foot · Wait'],
    ['tool.wave', '挥手', 'Wave', '步行动作 · 挥手', 'On foot · Wave'],
    ['tool.whistle', '吹哨', 'Whistle', '步行动作 · 吹哨', 'On foot · Whistle'],
    ['drive.shop.s1', 'S1量子', 'S1 QT', '查询 S1 量子引擎购买点', 'Find size 1 quantum drives'],
    ['drive.shop.s2', 'S2量子', 'S2 QT', '查询 S2 量子引擎购买点', 'Find size 2 quantum drives'],
    ['drive.shop.s3', 'S3量子', 'S3 QT', '查询 S3 量子引擎购买点', 'Find size 3 quantum drives'],
    ['drive.shop.s4', 'S4量子', 'S4 QT', '查询 S4 量子引擎购买点', 'Find size 4 quantum drives'],
    ['deck.level.0', '0层', 'L0', '跳转到0 层', 'Show floor 0'],
    ['deck.level.1', '1层', 'L1', '跳转到1 层', 'Show floor 1'],
    ['deck.level.2', '2层', 'L2', '跳转到2 层', 'Show floor 2'],
    ['deck.level.3', '3层', 'L3', '跳转到3 层', 'Show floor 3'],
    ['deck.level.4', '4层', 'L4', '跳转到4 层', 'Show floor 4'],
    ['deck.level.5', '5层', 'L5', '跳转到5 层', 'Show floor 5'],
    ['deck.level.6', '6层', 'L6', '跳转到6 层', 'Show floor 6'],
    ['deck.level.7', '7层', 'L7', '跳转到7 层', 'Show floor 7'],
    ['deck.level.8', '8层', 'L8', '跳转到8 层', 'Show floor 8'],
    ['deck.level.9', '9层', 'L9', '跳转到9 层', 'Show floor 9'],
    ['deck.level.10', '10层', 'L10', '跳转到10 层', 'Show floor 10'],
    ['deck.level.11', '11层', 'L11', '跳转到11 层', 'Show floor 11'],
    ['deck.level.12', '12层', 'L12', '跳转到12 层', 'Show floor 12'],
    ['deck.level.13', '13层', 'L13', '跳转到13 层', 'Show floor 13'],
    ['deck.level.14', '14层', 'L14', '跳转到14 层', 'Show floor 14'],
    ['deck.level.15', '15层', 'L15', '跳转到15 层', 'Show floor 15'],
    ['deck.level.16', '16层', 'L16', '跳转到16 层', 'Show floor 16'],
    ['deck.level.17', '17层', 'L17', '跳转到17 层', 'Show floor 17'],
    ['deck.level.18', '18层', 'L18', '跳转到18 层', 'Show floor 18'],
    ['deck.level.19', '19层', 'L19', '跳转到19 层', 'Show floor 19'],
    ['deck.level.20', '20层', 'L20', '跳转到20 层', 'Show floor 20'],
    ['deck.level.b1', 'B1层', 'B1', '跳转到地下 1 层', 'Show basement 1'],
    ['deck.level.b2', 'B2层', 'B2', '跳转到地下 2 层', 'Show basement 2'],
    ['deck.level.b3', 'B3层', 'B3', '跳转到地下 3 层', 'Show basement 3'],
    ['deck.level.b4', 'B4层', 'B4', '跳转到地下 4 层', 'Show basement 4'],
    ['deck.level.b5', 'B5层', 'B5', '跳转到地下 5 层', 'Show basement 5'],
    ['deck.level.b6', 'B6层', 'B6', '跳转到地下 6 层', 'Show basement 6'],
    ['deck.level.b7', 'B7层', 'B7', '跳转到地下 7 层', 'Show basement 7'],
    ['deck.level.b8', 'B8层', 'B8', '跳转到地下 8 层', 'Show basement 8'],
    ['deck.level.b9', 'B9层', 'B9', '跳转到地下 9 层', 'Show basement 9'],
    ['deck.level.b10', 'B10层', 'B10', '跳转到地下 10 层', 'Show basement 10'],
    ['deck.level.b11', 'B11层', 'B11', '跳转到地下 11 层', 'Show basement 11'],
    ['deck.level.b12', 'B12层', 'B12', '跳转到地下 12 层', 'Show basement 12'],
    ['deck.level.b13', 'B13层', 'B13', '跳转到地下 13 层', 'Show basement 13'],
    ['deck.level.b14', 'B14层', 'B14', '跳转到地下 14 层', 'Show basement 14'],
    ['deck.level.b15', 'B15层', 'B15', '跳转到地下 15 层', 'Show basement 15'],
    ['deck.level.b16', 'B16层', 'B16', '跳转到地下 16 层', 'Show basement 16'],
    ['deck.level.b17', 'B17层', 'B17', '跳转到地下 17 层', 'Show basement 17'],
    ['deck.level.b18', 'B18层', 'B18', '跳转到地下 18 层', 'Show basement 18'],
    ['deck.level.b19', 'B19层', 'B19', '跳转到地下 19 层', 'Show basement 19'],
    ['deck.level.b20', 'B20层', 'B20', '跳转到地下 20 层', 'Show basement 20'],
    ["panel.auto", "自动", "Auto", "恢复按飞行状态自动切换仪表", "Follow flight state automatically"],
    ["panel.cruise", "巡航仪表", "Flight", "固定巡航仪表", "Pin cruise display"],
    ["panel.quantum", "量子仪表", "QT info", "固定量子导航仪表", "Pin quantum navigation"],
    ["panel.combat", "战斗仪表", "Combat", "固定战斗仪表", "Pin combat display"],
    ["panel.cargo", "货运总览", "Freight", "查看货运容量和运输目标", "Pin cargo capacity and objectives"],
    ["panel.mining", "采矿助手", "Mining", "固定采矿助手面板", "Pin mining assistant"],
    ["panel.salvage", "打捞面板", "Salvage", "固定打捞面板", "Pin salvage display"],
    ["app.reports", "飞行报告", "Report", "在主程序查看飞行报告", "Open flight reports"],
    ["app.recorder", "仪表回放", "Replay", "查找仪表记录和回放", "Locate the instrument recorder"],
    ["app.alerts", "音频设置", "Audio", "打开主程序音频设置", "Open audio settings"],
    ["app.voice", "试麦", "Voice", "打开语音控制与试麦", "Open voice and mic settings"],
    ["app.displays", "屏幕设置", "Screens", "设置副屏与动画", "Open display preferences"],
    ["app.setup", "教程", "Guide", "打开使用教程", "Open connection guide"],
    ["app.connect", "主程序", "Home", "回到连接与启动", "Show connections and startup"],
    ["app.titles", "地点大字", "Titles", "打开地点大字设置", "Open location titles"],
    ['read.speed','速度','Speed','显示参数 · 速度（米每秒） · 只读','Readout · Speed in m/s · Read-only'],
    ['read.altitude','高度','Altitude','显示参数 · 海拔高度（米） · 只读','Readout · Altitude in metres · Read-only'],
    ['read.shield','护盾','Shield','显示参数 · 护盾总量 · 只读','Readout · Shield strength · Read-only'],
    ['read.h2','氢燃料','Hydrogen','显示参数 · 氢燃料余量 · 只读','Readout · Hydrogen fuel · Read-only'],
    ['read.boost','加力','Boost','显示参数 · 加力余量 · 只读','Readout · Boost reserve · Read-only'],
    ['read.heading','航向','Heading','显示参数 · 航向角度 · 只读','Readout · Heading in degrees · Read-only'],
    ['read.qf','量子油','QT fuel','显示参数 · 量子燃料余量 · 只读','Readout · Quantum fuel · Read-only'],
    ['read.hull','船体','Hull','显示参数 · 船体完整度 · 只读','Readout · Hull integrity · Read-only'],
    ['read.radarAltitude','离地','Radar alt','显示参数 · 雷达离地高度（米） · 只读','Readout · Radar altitude in metres · Read-only'],
    ['none','空白','Empty','不执行操作','No action'],
    ['page.turn','翻页','Pages','旋转切换键盘页面','Turn to change control pages'],
    ['view.turn','视图','Views','旋转切换仪表','Turn to change instrument view'],
    ['audio.turn','音量','Volume','旋转调整星纬告警音量','Turn to change Star Latitude alert volume']
  ];
  const actions = Object.freeze(entries.filter(row=>!row[0].endsWith('.turn')).map(row=>row[0]));
  // Extra controls are an allowlist. They require a current panel permission and a
  // positive response; they never fall through to local shortcuts or generic inputs.
  const physicalOnly=Object.freeze(actions.slice(actions.indexOf('tool.portlock'),actions.indexOf('wings.open')));
  const extras=Object.freeze(actions.slice(actions.indexOf('wings.open'),actions.indexOf('panel.auto')));
  const views=Object.freeze(['auto','cruise','quantum','combat','map','cargo','mining','salvage']);
  const panels=Object.freeze(Object.fromEntries(views.map(v=>[v==='map'?'map.show':'panel.'+v,v])));
  const desktop=Object.freeze(actions.filter(id=>id.startsWith('app.')));
  const turns = Object.freeze(entries.filter(row=>row[0]==='none'||row[0].endsWith('.turn')).map(row=>row[0]));
  const localized = (i,j) => Object.freeze(Object.fromEntries(entries.map(row =>
    [row[0], Object.freeze({zh:row[i],en:row[j]})])));
  const labels = localized(1,2), descriptions = localized(3,4);
  const models = Object.freeze([
    ['n4pro','streamdock','MiraBox N4 Pro',2,5,4],
    ['n4','streamdock','MiraBox N4',2,5,4],
    ['293','streamdock','MiraBox 293',3,5,0],
    ['293s','streamdock','MiraBox 293S',3,5,0],
    ['293v3','streamdock','MiraBox 293V3',3,5,0],
    ['mini','streamdeck','Stream Deck Mini',2,3,0],
    ['neo','streamdeck','Stream Deck Neo',2,4,0],
    ['standard','streamdeck','Stream Deck',3,5,0],
    ['xl','streamdeck','Stream Deck XL',4,8,0],
    ['plus','streamdeck','Stream Deck +',2,4,4],
    ['plusxl','streamdeck','Stream Deck + XL',4,9,6],
    ['studio','streamdeck','Stream Deck Studio',2,16,2]
  ].map(([id,family,model,rows,cols,dials])=>Object.freeze({
    id,family,model,rows,cols,dials,
    zh: model+' · '+(rows*cols)+' 键'+(dials?' · '+dials+' 旋钮':''),
    en: model+' · '+(rows*cols)+' keys'+(dials?' · '+dials+' dials':'')
  })));
  function validGrid(d) {
    return d && (d.family==='streamdeck'||d.family==='streamdock') &&
      Number.isSafeInteger(d.rows) && d.rows>0 && d.rows<=16 &&
      Number.isSafeInteger(d.cols) && d.cols>0 && d.cols<=16 &&
      d.rows*d.cols<=64 && Number.isSafeInteger(d.dials) && d.dials>=0 && d.dials<=8 &&
      (d.dials>0 || d.rows*d.cols>=3 && d.cols>=2);
  }
  function deckModel(device, modelId='auto',dialOnly=false) {
    if (!validGrid(device)) throw new TypeError('Invalid device grid');
    const override=models.find(item=>item.family===device.family && item.id===modelId);
    const result={...device,modelId:override?.id || 'auto'};
    if (override) {
      const {model,rows,cols,dials}=override;
      Object.assign(result,{model,rows,cols,dials});
    }
    // Offline legacy rows omit the model string. Revalidate against the
    // actual registration (or an explicit override) before the first render.
    if(dialOnly===true&&result.family==='streamdock'&&result.rows===2&&result.cols===5&&result.dials===4&&
       (!result.model||['MiraBox N4 Pro','MiraBox N4'].includes(result.model))) result.dialOnly=true;
    return result;
  }
  const pageKeys=d=>!d.dialOnly && d.cols>=2 && d.rows*d.cols>=3;
  // Follow is opt-in per stored page. Unknowns are deliberately not aliases of idle.
  const followModes=Object.freeze(['mining','salvage','quantum','combat','landing','flight','crew','foot','idle','scan']);
  const MAX_PAGES=72; // A 3-key legacy dial grid may need 3 pages per original page.
  function locked(d, control, index, phase='press') {
    if (control==='dial' && d.dials>0 && index===d.dials-1 && phase==='turn') return 'page.turn';
    if (control==='key' && pageKeys(d) && phase==='press') {
      if (index===(d.rows-1)*d.cols) return 'page.prev';
      if (index===d.rows*d.cols-1) return 'page.next';
    }
    return '';
  }
  function defaultProfile(device, modelId='auto') {
    const d=deckModel(device,modelId);
    const capacity=d.rows*d.cols-(pageKeys(d)?2:0);
    // Each line describes one physical page. The lower corners and page dial
    // are inserted separately. Keep user-edited pages (including blanks) intact.
    const list=s=>s.split(' ');
    const xl=list('voice.wake gear.toggle atc.request coupled.toggle vtol.toggle lights.toggle wings.open wings.close door.open door.close lock.toggle map.show qt.toggle ship.open cargo.open medical.open mode.nav mode.scm mode.quantum mode.weapons engineering.open armory.open contract.open mineral.list view.prev view.next audio.down audio.mute audio.up view.back');
    const pins=Object.keys(panels);
    const pv=list('film.play.recent film.play.tsg film.play.orison film.play.onyx film.play.nyx film.play.hathor');
    const maps=list('gunner.open walk.open ship.open medical.range deck.up deck.down deck.previous deck.next');
    const zoom=list('map.open map.close qt.time qt.distance');
    const layers=Array.from({length:8},(_,i)=>'deck.level.'+(i+1));
    const media=list('audio.down audio.mute audio.up');
    const shortcuts=list('cargo.open mineral.list engineering.open armory.open contract.open medical.open ship.open walk.open');
    const controls=list('gear.toggle atc.request coupled.toggle vtol.toggle lights.toggle');
    const gate=list('door.open door.close lock.toggle map.show view.prev view.next');
    const systems=list('wings.open wings.close mode.nav mode.scm mode.quantum mode.weapons mode.mining mode.salvage');
    const pages=[];
    function row(...sets){
      const keys=[...new Set(sets.flat())];
      if(keys.length!==capacity)throw new Error('Invalid factory layout '+capacity+' / '+keys.length);
      let cursor=0;
      const knobs=Array.from({length:d.dials},(_,i)=>{
        if(i===2&&n4Pro(d))return {press:'none',turn:'none'}; // read-only strip, boost reserve by default
        const end=i===d.dials-1;
        const press=i===0?'audio.mute':i===1?'map.show':end?'panel.auto':['ship.open','cargo.open','contract.open','mineral.list'][(i-2)%4];
        return {press,turn:locked(d,'dial',i,'turn')||(i===0?'audio.turn':'view.turn')};
      });
      pages.push({keys:Array.from({length:d.rows*d.cols},(_,i)=>locked(d,'key',i)||keys[cursor++]),knobs});
    }
    if(capacity===4){
      row('voice.wake','gear.toggle','atc.request','coupled.toggle');
      row('door.open','door.close','lock.toggle','lights.toggle');
      row('map.show','view.prev','view.next','panel.auto');
      row('panel.cruise','panel.quantum','panel.combat','vtol.toggle');
      row('panel.cargo','cargo.open','ship.open','medical.open');
      row('panel.mining','mineral.list','panel.salvage','contract.open');
      row('app.reports',media);
    }else if(capacity===6){
      row('voice.wake',controls);row(gate);
      row(pins.slice(0,4),'qt.toggle','view.back');
      row('panel.cargo','cargo.open','panel.mining','mineral.list','panel.salvage','contract.open');
      row('ship.open','walk.open','medical.open','engineering.open','armory.open','gunner.open');
      row('app.reports','app.recorder','film.play.recent',media);
    }else if(capacity===8){
      row('voice.wake',controls,'wings.open','wings.close');
      row(gate,'qt.toggle','view.back');
      row(pins);
      row(shortcuts);
      row('app.reports','app.recorder','app.alerts','app.setup','film.play.recent',media);
    }else if(capacity===13){
      row('voice.wake',controls,'door.open','door.close','lock.toggle','map.show','view.prev','view.next','qt.toggle');
      row(pins,'cargo.open','mineral.list','contract.open','ship.open','view.back');
      row(systems,'engineering.open','armory.open','medical.open','gunner.open','walk.open');
      row('app.reports','app.recorder','app.voice','app.setup',pv,media);
    }else if(capacity===30||capacity===34){
      // The original XL's first page is intentionally unchanged.
      row(xl,capacity===34?['panel.mining','panel.salvage','panel.cargo','panel.auto']:[]);
      row(maps,pv,'map.open','map.close',layers,xl.slice(-6),capacity===34?zoom.slice(-2).concat(['tool.scan','tool.ping']):[]);
      row(pins,shortcuts,desktop,'voice.wake','view.prev','view.next',media,
        capacity===34?['gunner.open','film.play.recent','medical.range','view.back']:[]);
    }else{
      // Unknown grids reported by the vendor, including legacy short rows.
      const pending=[...new Set(['voice.wake',...controls,...gate,...pins,...shortcuts,...media,...desktop])];
      while(pending.length){
        const batch=pending.splice(0,capacity);
        for(const k of [...xl,...maps,...pv,...layers,...systems,...pins,...desktop,...zoom]){
          if(batch.length>=capacity)break;
          if(!batch.includes(k))batch.push(k);
        }
        row(batch);
      }
    }
    return {modelId:d.modelId,pages};
  }
  // One optional two-page preset. No changes to factory or user layouts.
  function n4ParameterProfile(device){
    if(!n4Pro(device))throw new TypeError('N4 Pro required');
    const page=(upper,step)=>({keys:[...upper,'gear.toggle','lights.toggle','atc.request','tool.ping',step],
      stripMode:'instruments',knobs:['none','none','tool.fclight','none'].map((press,j)=>({press,turn:j===3?'page.turn':'none'}))});
    return {dialOnly:true,pages:[
      page(['read.speed','read.altitude','read.shield','read.h2','read.boost'],'page.next'),
      page(['read.heading','read.qf','read.hull','read.radarAltitude','read.shield'],'page.prev')
    ]};
  }
  const isMeter=k=>typeof k==='string'&&k.startsWith('read.');
  function meters(keys,strip){
    const f=strip?.flight,phase=f?.phase==='live'?'live':f?.phase==='unseated'?'unseated':'waiting';
    const out={phase};
    if(phase!=='live')return out;
    for(const key of keys.filter(isMeter)){
      const name=key.slice(5);
      const value=['shield','boost','hull'].includes(name)?strip[name]:f[name];
      const min=name==='altitude'?-1000000:0;
      const max={heading:359,speed:1e6,altitude:1e8,radarAltitude:1e8}[name]??100;
      out[name]=Number.isSafeInteger(value)&&value>=min&&value<=max?value:null;
    }
    return out;
  }
  const guardKey=k=>isMeter(k)||k==='tool.exitseat'||k==='tool.eject';
  const flightStrip=mode=>mode==='route'||mode==='systems'||mode==='instruments';
  function n4FlightProfile(device){
    if(!n4Pro(device))throw new TypeError('N4 Pro required');
    const page=(keys,stripMode,buttons)=>({keys:keys.split(' '),stripMode,
      knobs:buttons.map((press,i)=>({press,turn:i===3?'page.turn':'none'}))});
    return {dialOnly:true,pages:[
      page('tool.portlock lock.toggle tool.exitseat tool.transform tool.eject tool.dock tool.cargo vtol.toggle tool.turret1 tool.fclight',
        'route',['tool.mode','none','map.show','contract.open']),
      page('tool.fcstagger tool.fcgimbal atc.request tool.doortoggle coupled.toggle tool.shield tool.engine tool.weapon tool.ready gear.toggle',
        'systems',['map.show','none','tool.mode','none'])
    ]};
  }
  // Only catalogue IDs, category codes and bounded numbers. No mission
  // text, player-supplied strings, account IDs, ship names or raw frames.
  function readout(s,route){
    if(!s||s.phase!=='live')return {phase:s?.phase==='unseated'?'unseated':'waiting'};
    const num=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;
    const place=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id)?id:null;
    return {phase:'live',master:['SCM','NAV','STEALTH'].includes(s.master)?s.master:null,
      heading:num(s.heading,0,359),speed:num(s.speed,0,1000000),
      altitude:num(s.altitude,-1e6,1e8),vsi:num(s.vsi,-100000,100000),
      place:place(s.place),region:place(s.region),
      ...(route?{task:num(s.task,0,20),done:num(s.done,0,999),total:num(s.total,1,999)}:
        {h2:pct(s.h2),qf:pct(s.qf),decoy:num(s.decoy,0,9999),noise:num(s.noise,0,9999)})};
  }
  function normalizeProfile(device, profile) {
    const d=deckModel(device,profile?.modelId,profile?.dialOnly);
    if (!Array.isArray(profile?.pages) || !profile.pages.length) return defaultProfile(device,d.modelId);
    const choose=(key,allowed)=>allowed.includes(key)?key:'none';
    const assigned=new Set();
    const pages=Array.from({length:Math.min(profile.pages.length,MAX_PAGES)},(_,page)=>{
      const input=profile.pages[page];
      const keys=Array.from({length:d.rows*d.cols},(_,i)=>
        locked(d,'key',i) || choose(input?.keys?.[i],actions));
      const knobs=Array.from({length:d.dials},(_,i)=>({
        press:guardKey(input?.knobs?.[i]?.press)?'none':choose(input?.knobs?.[i]?.press,actions),
        turn:locked(d,'dial',i,'turn') || choose(input?.knobs?.[i]?.turn,turns)
      }));
      // On disk a model selected by auto-detection stores only the grid.
      // Revalidate against the model on the next authenticated registration.
      const readout=n4Layout(d)&&(!d.model||n4Pro(d))&&(input?.stripMode==='health'||d.dialOnly&&flightStrip(input?.stripMode))?
        {stripMode:input.stripMode}:{};
      const follow=input?.follow;
      if(followModes.includes(follow)&&!assigned.has(follow)) {
        assigned.add(follow);
        return {keys,knobs,follow,...readout};
      }
      return {keys,knobs,...readout};
    });
    return {modelId:d.modelId,pages,...(d.dialOnly?{dialOnly:true}:{})};
  }
  // Profiles saved before dial grids gained page keys used both bottom
  // corners. Preserve all other positions and append their displaced actions.
  // Idempotent: pages already carrying the two arrows will never grow again.
  function migrateProfile(device,profile) {
    const out=normalizeProfile(device,profile);
    const d=deckModel(device,out.modelId,out.dialOnly);
    if (!pageKeys(d) || !d.dials || !Array.isArray(profile?.pages)) return out;
    const displaced=[];
    for (const page of profile.pages.slice(0,MAX_PAGES)) {
      for (const i of [(d.rows-1)*d.cols,d.rows*d.cols-1]) {
        const action=page?.keys?.[i];
        if (actions.includes(action) && action!=='none' && !action.startsWith('page.')) displaced.push(action);
      }
    }
    while (displaced.length && out.pages.length<MAX_PAGES) {
      const keys=Array.from({length:d.rows*d.cols},(_,i)=>locked(d,'key',i)||displaced.shift()||'none');
      const knobs=Array.from({length:d.dials},(_,i)=>({press:'none',turn:locked(d,'dial',i,'turn')||'none'}));
      out.pages.push({keys,knobs});
    }
    if (displaced.length) throw new RangeError('Invalid legacy layout size');
    return out;
  }
  function resolveTurn(action,step) {
    if (step!==1 && step!==-1) return 'none';
    if (action==='page.turn') return step===1 ? 'page.next' : 'page.prev';
    if (action==='view.turn') return step===1 ? 'view.next' : 'view.prev';
    if (action==='audio.turn') return step===1 ? 'audio.up' : 'audio.down';
    return 'none';
  }
  function allowed(action, live) {
    return action==='page.prev'||action==='page.next'||(
      actions.includes(action) && !isMeter(action) && action!=='none' && live?.enabled?.[action]===true
    );
  }
  // N4 Pro's strip is a read-only extension of four dial contexts. The
  // authenticated client never gets raw telemetry or any new action.
  const dialViews=views;
  const warnings=Object.freeze(['mamba','eject','pull','missile','terrain','sink','traffic',
    'powerAlarm','weaponAlarm','engineAlarm','shieldAlarm','coolAlarm','driveAlarm','radarAlarm']);
  const pct=v=>Number.isInteger(v)&&v>=0&&v<=100?v:null;
  const n4Layout=d=>d?.family==='streamdock'&&d.rows===2&&d.cols===5&&d.dials===4;
  const n4Pro=d=>n4Layout(d)&&d.model==='MiraBox N4 Pro';
  const factory=defaultProfile(models.find(m=>m.id==='n4pro')).pages;
  function stripState(d,live,keys,knobs,mode='boost') {
    if(!n4Pro(d)||live?.v!==1)return;
    const cockpit=flightStrip(mode);
    const free=cockpit||knobs[2]?.turn==='none'&&knobs[2]?.press==='none';
    const has=turn=>knobs.some(k=>k.turn===turn);
    const group=factory.findIndex(p=>p.keys.every((key,i)=>keys[i]===key)&&
      p.knobs.every((k,i)=>knobs[i]?.turn===k.turn&&knobs[i]?.press===k.press));
    return {
      v:1,group,
      volume:has('audio.turn')?pct(live.volume):null,
      view:has('view.turn')&&dialViews.includes(live.view)?live.view:null,
      mode:cockpit?mode:mode==='health'?'health':'boost',boost:free?pct(live.boost):null,
      ...(mode==='instruments'?{flight:{phase:live.flight?.phase==='live'?'live':live.flight?.phase==='unseated'?'unseated':'waiting',
        heading:readout(live.flight)?.heading??null,scene:followModes.includes(live.scene)?live.scene:null}}:
        cockpit?{flight:readout(live.flight,mode==='route')}:{}),
      hull:free?pct(live.hull):null,shield:free?pct(live.shield):null,
      warning:free&&warnings.includes(live.warning)?live.warning:null
    };
  }
  // Keep only integer percentages, never forward the telemetry object itself.
  function shieldSnapshot(value) {
    const pct=x=>Number.isInteger(x)&&x>=0&&x<=100?x:null;
    const faces=Array.isArray(value?.faces)&&value.faces.length===4?Array.from(value.faces,pct):[];
    return {total:pct(value?.total),faces:faces.some(x=>x!==null)?faces:[]};
  }
  function deckState(device,profile,page=0,live={}) {
    const normalized=normalizeProfile(device,profile);
    const d=deckModel(device,normalized.modelId,normalized.dialOnly);
    const count=normalized.pages.length;
    const at=Number.isInteger(page) && page>=0 && page<count ? page : 0;
    const lang=live?.lang==='en'?'en':'zh';
    const maker=typeof live?.maker==='string' && /^[a-z]{2,8}$/.test(live.maker)?live.maker:'default';
    const {keys,knobs}=normalized.pages[at];
    const label=action=>action==='none'?'':labels[action][lang];
    return {
      page:at,pages:count,lang,maker,model:d.model,modelId:d.modelId,
      ...(keys.some(isMeter)?{meters:meters(keys,live?.strip)}:{}),
      ...(keys.some(id=>id==='gear.toggle'||id==='tool.gear')?{gearKind:['wheel','foot'].includes(live?.gearKind)?live.gearKind:'neutral'}:{}),
      ...(keys.includes('tool.shield')?{shieldHealth:shieldSnapshot(live?.shieldHealth)}:{}),
      rows:d.rows,cols:d.cols,dials:d.dials,
      ...(n4Pro(d)&&live?.nativeRows===true?{nativeRows:true}:{}),
      revision:Number.isSafeInteger(live?.revision)?live.revision:0,
      ...(n4Pro(d)&&live?.strip?.v===1?{strip:stripState(d,live.strip,keys,knobs,normalized.pages[at].stripMode)}:{}),
      keys:keys.map(action=>({
        action,icon:action,label:label(action),
        status:['on','off','pending'].includes(live?.status?.[action])?live.status[action]:'unknown',
        active:action!=='none' && live?.active?.[action]===true,
        enabled:allowed(action,live)
      })),
      knobs:knobs.map(({turn,press})=>({
        turn,press,label:label(turn==='none'?press:turn),
        status:['on','off','pending'].includes(live?.status?.[press])?live.status[press]:'unknown',
        pressEnabled:allowed(press,live),
        turnEnabled:allowed(resolveTurn(turn,1),live)||allowed(resolveTurn(turn,-1),live)
      }))
    };
  }
  return Object.freeze({
    models,actions,physicalOnly,extras,turns,labels,descriptions,panels,desktop,validGrid,deckModel,defaultProfile,
    normalizeProfile,migrateProfile,MAX_PAGES,followModes,deckState,locked,resolveTurn,allowed,n4Pro,dialViews,warnings,stripState,
    n4FlightProfile,n4ParameterProfile,isMeter,guardKey,flightStrip
  });
});
