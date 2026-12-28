'use strict'
// This list is shared by the offline recognizer, the desktop suggestions and the
// help index. Targets are finite action IDs. Free text never becomes an IPC
// channel, selector, path, keyboard command or game action.
const topics={
 standby:['待机画面|待机屏幕','standby screen'],
 fleet:['船厂播报|厂商播报|播报频率|船厂语音|安全提醒设置','flight announcements|manufacturer announcements|callout frequency'],
 start:['首次连接|遥测|游戏连接|游戏遥测|遥测操作','first connection|telemetry'],
 pairing:['手机配对|手机连接|扫码连接|副屏配对|自动重连|记住设备|免扫码|平板连接','phone pairing|pairing|reconnecting|remember device'],
 network:['防火墙|扫码黑屏|连不上|网络权限','firewall|black screen|network'],
 boot:['登舰动画|启动动画|欢迎语','boarding|boarding animation'],
 title:['地点大字|地点标题|大字标题','location titles|arrival titles'],
 voice:['唤醒伊森|语音控制|语音操控|语音指令|麦克风|试麦|唤醒词','voice control|microphone|wake word'],
 briefings:['任务简报|简报|任务动画|任务PV|舰长导览|驾驶员导览','briefings|captain tour|pilot tour'],
 armory:['交替射击|炮手|炮手席|武备|武器配置|炮位','turrets|weapon presets|staggered fire'],
 audio:['音频设置|音效|自定义音效|更换音频|换声音|警报音','sound settings|custom sounds'],
 'flight-alerts':['起落架提醒|起落架报警|近地提醒|拉起告警|雷达告警|导弹告警','radar warnings|gear warning|flight alerts'],
 updates:['更新|版本更新|软件更新','updates'],clocks:['天体时间|时钟','clocks'],
 balance:['收支|历史账单|余额|账单','balance|statements'],
 feedback:['游戏日志|提交日志|问题反馈','feedback|diagnostics'],
 interiors:['船内导航|舰内导航|舱位图|舱室图|楼层导航','ship interior|deck plans'],
 geodb:['站点资料|地点资料|站点更新','site data'],oled:['防烧屏|像素微移','pixel shift'],
 fly:['飞行控制|飞控|巡航|起落架|耦合','flight controls|cruise'],
 startup:['开关机|启动和关闭|退出软件','startup|closing the app'],
 combat:['战斗|战斗模式|警报|故障灯','combat|warnings'],
 qt:['量子|量子距离|量子单位|量子导航|量子倒计时','quantum travel|quantum units'],
 chart:['地图|星图|星盘|三维星图|地勤|维修补给','star map|services'],
 cargo:['配载|配货|货物配载|货运|货柜|货舱','cargo|freight'],
 mine:['挖矿|采矿|矿表|矿物分布','mining|ore'],
 salvage:['打捞|回收','salvage'],
 foot:['步行|地面导航|站内导航|步行导航','walking|walking maps'],
 privacy:['隐私|日志','privacy|logs'],
 recording:['回放|录像|录屏|仪表记录|仪表回放|录制|回放切片|切点|录屏回放','recording|replay|clips|instrument recording'],
 decks:['导台|控制台按键|桌面导台|实体控制台|妙联宝|按键自定义','deck presets|keypad|stream deck']
}
// Navigation only. A section key resolves through the same rail entry as a click.
// Include the visible names first so the two languages stay searchable.
const destinations={
 summary:['报告概览|报告概况|简洁版|简洁报告|简版|简略版|飞行概览|概览','overview|flight overview|summary|compact view|summary view|compact'],
 detail:['详细记录|详细纪录|详细版|详情版|详情页|报告详情|飞行详情|飞行明细|详细报告|收入明细|航行事件|飞行事件|飞行记录详情|详细信息|详细','flight details|details|detailed view|detailed report|flight events|flight log details|detailed'],
 atlas:['航程回顾|航行回顾|航程回放|航行轨迹|航程地图|航程动图|航程足迹|站点统计','journey|journey map|trip recap|flight recap|flight path|trip history'],
 history:['所有记录|全部记录|历史记录|历史航程|往期报告|历史报告|以往记录','history|all records|all flights|log history|past flights'],
 storage:['记录设置|记录选项|记录保存设置|飞行记录设置|记录保留时间|保存期限|保留期限','retention|record settings|retention settings|data retention'],
 latest:['本次|本次飞行|这次飞行|本次航程|本次报告|最近一次','latest|latest flight|this flight|last flight'],
 day:['近一天|近一日|最近一天|过去一天|近二十四小时|一天的记录','last day|last twenty four hours|past twenty four hours|twenty four hours|past day'],
 three:['近三天|最近三天|过去三天|三天的记录|前三天','three days|last three days|past three days'],
 week:['近七天|最近七天|过去七天|最近一周|近一周|过去一周','seven days|last seven days|past seven days|past week|last week'],
 month:['近一月|最近一月|最近一个月|近一个月|近三十天|最近三十天|过去三十天','thirty days|last thirty days|past thirty days|past month|last month'],
 draw:['今日航签|今日抽签|今天的签|抽签页面|我的航签|今日签|航签','daily draw|daily fortune|today’s draw|my fortune'],
 game:['游戏连接|连接游戏界面|连接游戏设置|游戏连接设置|游戏遥测|遥测设置','game link|game connection|telemetry settings'],
 pair:['设备配对|配对设备|设备管理|管理配对|连接设置|已连接设备|显示设备','pair devices|device pairing|manage pairing|paired devices|connected devices|connection settings'],
 run:['启动选项|启动设置|开机选项|开机启动设置|自启动设置','startup|startup options|startup settings|launch options'],
 ledger:['账户与日志|账户和日志|账号与日志|账户日志|账号和日志|日志页面|日志设置','wallet and logs|wallet logs|account and logs|account logs|logs'],
 model:['设备与型号|设备型号|设备和型号|导台型号|控制台型号','device model|keypad devices|devices and models|keypad model|deck model|devices'],
 layout:['按键布局|按键排布|键位布局|导台布局|控制台布局','layout|key layout|keypad layout|button layout'],
 assign:['功能分配|分配功能|按键分配|分配按键|键位映射','assign keys|key assignments|button assignments|key mapping'],
 dials:['旋钮与条屏|旋钮和条屏|旋钮设置|旋钮配置|条屏设置','dials and strip|dials strip|dial settings|strip settings'],
 install:['连接教程|导台连接教程|插件安装教程|控制台连接教程','get connected|keypad setup|keypad tutorial|plug in setup'],
 ask:['问伊森|问问伊森|伊森问答|伊森提问|文字提问','ask Eason|ask a question|type a question'],
 input:['麦克风与试麦|麦克风和试麦|试麦|麦克风测试|语音输入|测试麦克风','microphone|mic test|test microphone|test my mic|voice input'],
 wake:['唤醒与快捷键|唤醒和快捷键|唤醒设置|唤醒方式|语音快捷键|唤醒词设置','activation|wake settings|wake word settings|voice shortcuts'],
 speech:['语音播放|语音输出|语音播放设置|语音播报设置|旁白播放','voice output|voice playback|narration settings'],
 phrases:['口令查询|口令列表|口令大全|口令清单|语音指令|指令查询|命令列表|语音口令|试匹配','commands|command list|voice commands|available commands|command lookup']
}
const reportFields=new Set(['summary','detail','atlas','history','storage','latest','day','three','week','month','draw'])
const pages={
 ...Object.fromEntries(Object.entries(destinations).map(([key,v])=>['jump-'+key,v])),
 preferences:['设置|设置界面|设置页面|系统设置|偏好设置','settings|preferences|app settings'],
 connect:['连接与启动|连接面板','connections|connection page|connect'],
 titles:['地点大字设置|地点大字|标题设置|地点标题设置','title settings|location titles'],
 calibration:['显示校准|屏幕校准|颜色校准','display calibration|screen calibration'],
 displays:['副屏设置|副屏和动画|副屏与动画|动画设置','display settings|displays'],
 alerts:['声音设置|声音的设置|音频的设置|音频设置|音效面板|音效设置|警报设置','audio settings|sounds'],
 voice:['语音设置|伊森助手|语音助手|语音控制设置|语音控制选项|语音控制|语音操控|语音控制面板|麦克风设置|试麦面板','voice settings|microphone settings|Eason assistant'],
 reports:['飞行报告|飞行日志|航行报告|飞行统计|主界面|首页','home|flight log|flight report|flight history'],
 decks:['桌面导台|导台设置|实体控制台|按键设置','keypads|deck settings'],
 guide:['功能介绍|功能帮助|说明书|帮助|功能列表','field guide|help'],
 diagnose:['故障排查|一键排查|检查连接|自检|诊断工具','diagnostics|troubleshooting|connection diagnostics|troubleshoot'],
 compatibility:['适配情况|设备适配|适配信息|兼容性|适配机型|适配清单','supported devices|compatibility|device compatibility'],
 setup:['教程|新手引导|新手教程|使用教程|操作教程','tutorial|walkthrough'],
 credits:['来源与署名|来源和署名|致谢','credits'],
 recorder:['录屏与回放|回放面板|录屏面板|录制面板|仪表记录面板','recorder|replay panel|record and replay|record replay|recording and playback']
}
const platforms={
 ios:['苹果|苹果手机|苹果平板|苹果手机配对|苹果配对|iPhone|iPad|iOS|iOS手机|苹果设备|苹果添加到主屏幕','iPhone|iPad|iOS'],
 android:['安卓|安卓手机|安卓平板|Android|Android手机','android'],harmony:['鸿蒙|鸿蒙手机|华为手机|华为鸿蒙|鸿蒙平板','harmony|harmony OS'],
 laptop:['电脑副屏|笔记本副屏|闲置电脑|苹果电脑','laptop|Mac display'],
 devices:['设备配对|设备连接','devices'],telemetry:['游戏遥测设置|遥测开关','game telemetry settings']
}
const switches={
 fleetSafety:['安全提醒|行船不规范|亲人两行泪|两行泪|驾驶安全播报','safety message|safety reminder|seat reminders'],
 fleetControls:['操作回应|开关播报|电源播报|按键语音|操作播报','control feedback|control callouts|switch announcements'],
 fleetDamage:['护盾播报|盾量提醒|盾量播报|护盾语音|护盾余量播报|护盾值播报','shield callouts|shield announcements|shield updates'],
 fleetHull:['船体播报|船体血量播报|船体完整度提醒|船体健康值播报','hull callouts|hull announcements|hull updates'],
 fleetCaution:['低值警告|危险值提醒|低值追加提醒','extra warning|critical damage warning'],
 fleetGate:['星门广播|穿越星门广播|星门全舰广播','jump point announcement|jump gate warning'],
 fleetSubtitles:['船厂字幕|播报字幕|主屏双语字幕','announcement captions|manufacturer subtitles'],
 audioEnabled:['总音频|全部音效|所有声音|软件声音','all audio|all sounds'],
 sound:['大字音效|标题音效|地点音效','title sounds'],
 titlesEnabled:['地点大字|地点标题|大字标题','location titles|arrival titles'],
 quantumZoom:['量子缩放|量子退出缩放','quantum zoom'],
 idleNews:['待机资讯|滚动新闻|滚动资讯|新闻滚动','standby news|news ticker'],
 pixelShift:['像素微移|防烧屏','pixel shift'],
 pilotTour:['驾驶员导览|驾驶员介绍|驾驶员引导|驾驶员欢迎|驾驶员欢迎语|驾驶员导引|驾驶员导演|驾驶员动画','pilot tour|pilot briefing|pilot welcome|pilot guide'],
 captainTour:['舰长导览|舰长介绍|舰长引导|舰长欢迎|舰长欢迎语|舰长导引|舰长导演|舰长动画','captain tour|captain briefing|captain welcome|captain guide'],
 tourVoice:['导览配音|导览语音','tour voice'],tourCaptions:['导览字幕|双语导览字幕','tour captions'],
 arrivalAuto:['地点介绍|地点自动播放|地点PV|到达动画|星球介绍|空间站介绍|空间站自动播放|空港介绍|空港自动播放|到达介绍自动播放|地点介绍自动播放','location introductions|arrival videos|station introductions|station autoplay|spaceport autoplay|arrival autoplay|spaceport introductions'],
 systemAuto:['星系介绍|星系自动播放|星系PV|星系导览|三大星系|星系介绍自动播放','system introductions|system tours|system autoplay|star system introductions'],
 missionBriefings:['任务简报|任务动画','mission briefings'],
 briefingVoice:['简报人声|简报配音|任务旁白','briefing voice'],
 phoneBriefings:['手机简报|手机播放简报|手机播放导览|手机舰船导览|手机自动播放|手机自动播放导览|平板自动播放|平板播放导览|手机导览','phone briefings|mobile autoplay|phone autoplay|ship tours on mobile|ship tours on my phone|tablet autoplay'],nyxBriefing:['尼克斯一介绍|尼克斯一简报|尼克斯一自动播放|尼克斯一到达介绍','Nyx one briefing|Nyx one autoplay|Nyx I autoplay']
}
const choices={
 fleetVoice:{en:['英文播报|英语播报|英文船厂语音','English announcements|English callouts'],zh:['中文播报|普通话播报|中文船厂语音','Mandarin announcements|Chinese callouts']},
 fleetFrequency:{all:['每档播报|完整播报','all damage updates'],balanced:['精简播报|减少播报','fewer damage updates'],urgent:['紧急播报|仅紧急播报','critical updates only']},
 theme:{glass:['玻璃主题|液态玻璃|玻璃皮肤','glass theme|liquid glass'],briefing:['战术主题|战术简报主题|战术皮肤','tactical theme'],orbit:['经典主题|默认皮肤|默认主题','classic theme']},
 glassTone:{violet:['暮紫|暮紫主题|木紫|木子皮肤|暮紫皮肤|紫色皮肤|紫色主题','violet theme|purple theme|violet'],mist:['雾蓝|雾蓝皮肤|浅色皮肤|白色皮肤|雾蓝主题','mist theme|mist blue|light theme'],planet:['尼克斯一主题|尼克斯一皮肤|尼克斯主题','nyx theme'],graphite:['石墨|石墨皮肤|深色皮肤|石墨主题|黑色皮肤|黑色主题','graphite theme|graphite|dark theme'],auto:['昼夜|昼夜皮肤|昼夜模式|昼夜主题','day and night theme|day night mode|automatic theme']},
 titleStyle:{original:['原版标题|标题A','original title'],cinematic:['电影标题|标题B','cinematic title'],military:['战术标题|标题C','tactical title'],engineering:['危机标题|标题D','crisis title']}
}
const events={
 shield0:['护盾归零|护盾掉光|盾没了|掉盾|爆盾|破盾','shields depleted|shields went down'],
 shieldHit:['护盾受击|护盾被打|被打中|中弹','shield hit|impact'],
 missile:['导弹告警|导弹来袭|被导弹锁定|导弹锁定','missile warning|missile lock'],
 radar:['雷达告警|雷达锁定','radar warning'],
 fault:['故障|出故障|亮故障灯|故障灯亮','fault|failure'],
 leave:['离舰|下船|离开舰船','disembarkation|leaving the ship'],
 seatOut:['离座|站起来','leaving the seat'],
 seatIn:['落座|入座|坐下|登舰','boarding|entering the seat'],
 gear:['起落架变化|起落架动作','landing gear change'],
 nav:['位置变化|更换坐标|坐标变化|换地方','location change'],
 qtEnd:['退出量子|量子结束|落地退出量子','quantum exit'],
 jump:['量子目标|设置量子目标','jump target'],
 any:['标记|事件|切点','marker|event|cut']
}
const dockTopics={
 guide:['妙联宝怎么连接|妙联宝怎么连|怎么连接妙联宝|怎么用妙联宝|妙联宝怎么用|妙联宝教程|妙联宝连接教程|打开妙联宝教程|妙联宝怎么配对|妙联宝不会连接|我不会连妙联宝|不会连接妙联宝|妙联宝插件怎么装|怎么安装妙联宝插件|怎么装星纬插件|星纬插件怎么装|妙联宝怎么设置|妙联宝怎么添加按键|妙联宝的按键怎么拖|妙联宝按键怎么拖|星纬按键怎么拖|星纬按键拖到哪|星纬按键怎么用|把按键拖到哪|按键怎么拖|是拖文件吗|星纬旋钮在哪|星纬旋钮怎么用|导台怎么连接|导台怎么配对|控制台怎么连接|实体控制台怎么连|配对码填在哪|妙联宝配对码填在哪|妙联宝配对码在哪填|妙联宝的配对码填在哪|不会连妙联宝|妙联宝的插件怎么用|怎么拖星纬按键|星纬按键怎么添加|插件怎么装|妙联宝怎么装|妙联宝刚到怎么连|妙联宝的插件怎么装','how do I connect stream dock|how do I connect mirabox|how do I connect my stream dock|how do I connect my mirabox|how do I add the star latitude key|where do I drag the key|how do I install the plugin|how to connect stream dock|how to connect mirabox|how to pair mirabox|connect my stream dock|how to install the stream dock plugin|how to add star latitude keys|where do i drop the key|where do i enter the pairing code|how to use the dial'],
 check:['妙联宝连接自检|妙联宝连不上|妙联宝打不开|导台连不上|妙联宝没反应|查一下妙联宝|检查妙联宝连接|妙联宝自检|检查妙联宝|检查一下妙联宝|妙联宝连接失败|妙联宝配对失败|妙联宝配不上|妙联宝连接不上|妙联宝连接有问题|妙联宝插件自检|星纬插件自检|检查星纬插件|检查一下星纬插件|妙联宝装好了吗|妙联宝连不上怎么办|星纬按键在哪|星纬按键在哪儿|星纬按键在哪里|找不到星纬按键|没找到星纬按键|没有星纬按键|找不到星纬插件|为什么没有星纬按键|怎么找不到星纬按键|妙联宝里面没有星纬|妙联宝搜不到星纬|搜不到星纬|妙联宝找不到按键|妙联宝按键在哪|妙联宝的按键在哪|妙联宝没有星纬按键|妙联宝按键找不到|妙联宝里找不到星纬按键|妙联宝里面找不到星纬按键|妙联宝按键不显示|妙联宝的按键找不到|找不到星纬旋钮|妙联宝连接问题|妙联宝检查一下|妙联宝插件不显示|没有星纬插件|找不到按键|插件没反应|星纬插件装好了吗|检查一下妙联宝的连接','wheres the star latitude key|I cannot find the star latitude key|I can not find the star latitude key|I cant find the star latitude key|my stream dock will not connect|my mirabox will not connect|check stream dock|check my stream dock|check mirabox|troubleshoot stream dock|where is the star latitude key|missing star latitude key|cannot find star latitude key|stream dock not connecting|mirabox not working|check the star latitude plugin'],
 folder:['打开插件目录|打开插件文件夹|打开星纬插件目录|打开星纬插件文件夹|打开妙联宝插件目录|打开妙联宝的插件目录|打开妙联宝插件文件夹|打开妙联宝的插件文件夹|找一下星纬插件|帮我打开插件目录|插件在哪里|插件目录在哪|星纬插件在哪|妙联宝插件在哪|妙联宝插件在哪里|妙联宝的插件在哪|打开星纬按键所在目录|打开插件所在位置|打开按键插件目录|找一下妙联宝插件|把插件目录打开|把插件文件夹打开|把妙联宝插件目录打开|定位妙联宝插件|打开插件所在文件夹|打开星纬插件所在位置|打开插件安装目录|打开控制台插件目录','open plugin folder|show plugin folder|open the plugin folder|open stream dock plugin folder|show the stream dock plugin|open mirabox plugin folder|where is the mirabox plugin|open star latitude plugin folder']
}
const digits='零一二三四五六七八九'
function number(n,zh){
 if(!zh)return n<20?'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')[n]:n===100?'one hundred':['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'][Math.floor(n/10)]+(n%10?' '+number(n%10,false):'')
 return n===100?'一百':n<10?digits[n]:(n<20?'':digits[Math.floor(n/10)])+'十'+(n%10?digits[n%10]:'')
}
const vals=(item,zh)=>item[zh?0:1].split('|')

// Help queries are deliberately separate from setters. A short noun opens a
// section. Even a close match must never operate a switch or a game action.
const introNames={nyxBriefing:['尼克斯一|尼克斯1|尼克斯I|尼克斯壹|尼克斯一号|倪克斯一|尼克斯一的星期|尼克斯一的星系|尼克斯一的星球','Nyx one|Nyx I|Nyx 1']}
const deviceNames={
 choose:['手机|平板|移动设备|手机仪表盘|手机仪表','phone|mobile device|tablet|mobile dashboard'],
 ios:['苹果|苹果手机|苹果平板|苹果设备|iPhone|iPad|iOS','iPhone|iPad|Apple|iOS'],
 android:['安卓|安卓手机|安卓平板|Android','Android|Android phone|Android tablet'],
 harmony:['鸿蒙|华为|华为手机|鸿蒙手机|鸿蒙平板|华为平板','HarmonyOS|Huawei phone|Huawei tablet'],
 laptop:['苹果电脑|电脑副屏|笔记本|笔记本电脑|另一台电脑|Mac|MacBook|Windows电脑','Mac|MacBook|laptop|Windows PC|second computer']
}
function helpPhrases(zh,row){
 for(const [id,names] of Object.entries(deviceNames))for(const name of vals(names,zh)){
  row('learn',id,zh?[name,'连'+name,'连接'+name,'配对'+name,'接入'+name,'怎么连'+name,'如何连接'+name,'如何连接'+name+'啊','怎么连接'+name+'啊','怎么连接'+name,'我想连'+name,name+'连接',name+'怎么连',name+'怎么连接',name+'怎么接',name+'如何连接','怎么把'+name+'连上','帮我连一下'+name,'用'+name+'怎么连','连一下'+name,'我用的是'+name,'我是'+name]:
   [name,'connect '+name,'pair '+name,'connect my '+name,'pair my '+name,'set up my '+name,'how can I connect my '+name,'how do I connect my '+name,'how do I pair my '+name,'I have a '+name,'I have an '+name])
 }
 for(const [id,names]of Object.entries(introNames))for(const base of vals(names,zh)){
  const suffixes=zh?(base==='尼克斯一'?['','PV','的PV','pv介绍','P V','皮微','到达介绍','到达动画','宣传片','简报','星系','星球介绍','的星球介绍']:['','PV']):['',' PV',' briefing',' introduction',' arrival video']
  for(const part of suffixes){
   const n=base+part
   row('find',id,zh?[n,'打开'+n,'查看'+n,n+'怎么开',n+'怎么打开',n+'怎么开启',n+'在哪开',n+'在哪',n+'设置','怎么打开'+n,'怎么开'+n,'怎么开启'+n,'如何打开'+n,'在哪里开'+n,n+'怎么关']:
    [n,'where is '+n,'show '+n+' settings','how do I enable '+n,'how do I turn on '+n,'how do I turn on the '+n,'where can I turn on '+n,'how do I turn off '+n])
  }
 }
 for(const [id,names]of Object.entries(pages))for(const n of vals(names,zh))
  row('page',id,zh?[n,n+'在哪里',n+'怎么打开','帮我打开'+n,'我想看'+n,'找一下'+n]:[n,'take me to the '+n,'show me '+n])
 row('page','alerts',zh?['声音设置','音频设置','音效怎么调','声音怎么调','声音','音频','音乐设置','音量','音量设置','音响设置','声音调节','声音在哪调','我想调声音','调一下音量','调一下声音','怎么设置声音','怎么设置音频','量子音乐设置','音频选项','声音选项','声音怎么设置','声音设置在哪儿','调节音量']:['audio','sound','sound settings','audio preferences','volume','sound options','adjust the volume','where can I change the volume'])
 row('page','calibration',zh?['显示校准','屏幕校准','调亮度','调一下对比度','文字太暗','文字看不清']:['display calibration','screen calibration','text contrast','adjust brightness'])
 for(const [id,names]of Object.entries(switches))for(const n of vals(names,zh))
  row('find',id,zh?[n,'打开'+n,'查看'+n,n+'设置',n+'怎么打开',n+'怎么设置',n+'在哪儿开','如何开启'+n,'在哪里开'+n]:[n,n+' settings','where can I find '+n,'how can I enable '+n])
 for(const [id,names]of Object.entries(topics))for(const n of vals(names,zh))
  row('topic',id,zh?[n,n+'怎么用啊','我想了解'+n,'怎么设置'+n]:[n,'tell me about '+n,'how can I use '+n])
}

// Only a help destination can be inferred from keywords. The command engine
// still validates every literal against the local catalogue before dispatch.
function helpTarget(clean,lang){
 const zh=lang==='zh'
 if(!clean||/(不要|别|不用|取消|不想|先不|不准|禁止|等一下|停止监听|不要再|断开|取消配对|解除|解绑|清除|donot|dont|nevermind|cancel|unpair|disconnect|remove|forgetmy)/i.test(clean))return
 const base=clean.replace(/^(?:你好|嘿|在吗|hey)?(?:eason|eson|依森|伊森)/,'')
 const q=base.replace(/^(?:(?:请问|麻烦你|帮我|请你|想知道|能不能|该怎么|我想知道|一下|我想|说一下|我需要|请|那个|你知道|就是|给我|可以|麻烦|我|能否|请教|告诉我|教我|嗨|嘿|嗯|呃|please|couldyou|canyou|iwantto|iwouldliketo|howdoI)+)/iu,'').replace(/(?:(?:怎么弄|呢|呀|吗|啊|么|嘛|吧|呗|看看|一下|这个|please)+)$/u,'')
 const norm=t=>t.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'')
 const match=(list,text=q)=>list.map(norm).some(term=>term&&text.includes(term))
 const dest=(id,k)=>['desk.'+id,k]
 if(!q||q.length>92)return
 // Navigate to the controls only. No voice route edits consent or picks files.
 if(/待机画面|待机屏幕|待机背景|待机壁纸|待机视频|待机轮播|性能监测|性能监控|待机功耗|硬件监测|standby(?:screen|background|wallpaper|video|slideshow)|performancemonitor|hardwaremonitor/.test(q)){
  if(/帮助|说明|教程|怎么用|help|howtouse|tutorial/.test(q))return dest('topic','standby')
  return dest('find',/性能|功耗|监测|监控|monitor/.test(q)?'idleStats':'idleMedia')
 }
 if(/(?:游戏遥测操作|遥测调试|本地服务访问|帧率和延迟|gametelemetrydebuginfo|gametelemetryactions|localservicesaccess|fpsandping)/.test(q))return dest('learn','telemetry')
 if(/(?:导台|妙联宝|控制台|streamdock|streamdeck|mirabox|elgato|keypad)/.test(q)&&/(?:多台|两台|预设|改名|分开保存|多套|多个|免插件|独立保存|multiple|preset|separate|rename|withoutaplugin)/.test(q))return dest('topic','decks')
 const pairing=zh?/连(?:接|上|一下|到)?|配对|扫码|接入|接到|绑定|添加到主屏幕|加到桌面|教程/.test(q):/pair|connect|setup|link|addtohome|tutorial/.test(q)
 if(/(?:手机|平板|苹果|安卓|鸿蒙|华为|扫码|配对|ipad|iphone|android|harmony|phone|tablet|qr|wifi)/i.test(q)&&/(?:没反应|黑屏|连不上|连接不上|连不了|失败|没法连|不能连|无法连接|can[t]?notconnect|cantconnect|wontconnect|blackscreen|pairingfailed)/i.test(q))return dest('topic','network')
 if(/(?:每次|总是|每天|重新|又要|免扫码|免验证|记住|自动重连|自动连接|reconnect|everytime|remember)/.test(q)&&pairing)return dest('topic','pairing')
 if(!/麦克风|声音|告警|录制|录像|简报|外设|导台|妙联宝|streamdock|streamdeck|microphone|alert|record|audio|mirabox/.test(q)){
  const found=[]
  const rest=q.replace(/苹果电脑|苹果笔记本(?:电脑)?|applecomputer|applemac(?:book)?|macbook|macos/gi,'mac')
  for(const [key,names]of Object.entries(deviceNames)){
   if(key==='choose')continue
   const list=vals(names,zh).map(norm)
   if(list.includes(rest)||pairing&&match(list,rest))found.push(key)
  }
  if(found.length>1)return dest('learn','choose')
  if(found.length)return dest('learn',found[0])
  if((pairing&&match(vals(deviceNames.choose,zh)))||vals(deviceNames.choose,zh).map(norm).includes(q))return dest('learn','choose')
 }
 if(!/主题|背景|皮肤|时钟|天气|时间|航线|星图|theme|wallpaper|time|map|clock/.test(q)){
  for(const [key,names] of Object.entries(introNames)){
   const rest=q.replace(/尼克斯(?:壹|1|i)(?![ivx0-9])/gi,'尼克斯一').replace(/^nyx(?:i|1)(?![ivx0-9])/,'nyxone')
   if(match(vals(names,zh).filter(n=>!['Nyx I','Nyx 1','尼克斯1','尼克斯I'].includes(n)),rest)&&!/尼克斯一(?:十|百|号以外)/.test(rest)&&
      /开|启|调整|设|看|关|介绍|播|简报|星球|星期|星系|动画|到达|抵达|预告|宣传|短片|导览|片子|pv|video|briefing|intro|enable|disable|show|find|access|turn/.test(q))return dest('find',key)
  }
 }
 // Prefer the longest unambiguous feature name, never a fuzzy switch value.
 const hits=[]
 // In "飞行报告里的详细版" the named child wins over its parent.
 // Reject negatives above, only return an allow-listed read-only destination.
 const leaf=q.replace(/^(?:打开|去|查一下|看一下|看看|查看|到|帮忙|展开|切换到|显示|找|我想看|想看|看|点开|显示一下|showme|show|open|goto|takemeto|the|my)+/,'')
  .replace(/^(?:飞行报告|飞行日志|航行报告|伊森助手|连接与启动|实体控制台|设置里面|flightreport|connectionpage|keypads)(?:里面的|里边的|里的|下面的|里面|的|里)?/,'')
  .replace(/(?:这一项|这个页面|那个页面|选项|那一栏|这个选项|这一栏|页面|界面|面板|page|tab)$/,'')
 for(const [key,names] of Object.entries(destinations))if(vals(names,zh).map(norm).includes(leaf))return dest('page','jump-'+key)
 const ask=/怎么|怎样|如何|在哪|哪个|哪里|教程|打开|设置|能否|教|调整|调节|想看|功能|查看|怎么着|请问|where|how|show|help|find|settings|open|guide|tutorial/.test(base)
 for(const [kind,set]of [['page',pages],['find',switches],['topic',topics]])for(const [key,names]of Object.entries(set)){
  for(const name of vals(names,zh)){
   const nameKey=norm(name)
   if(!nameKey||!(q===nameKey||ask&&q.includes(nameKey)))continue
   if(q!==nameKey&&nameKey.length<(zh?2:4))continue
   const score=nameKey.length*10+(q===nameKey?8:0)+(kind==='find'&&/开|关|turn|enable|disable/.test(q)?4:kind==='page'?3:kind==='topic'?2:0)
   hits.push({kind,key,score})
  }
 }
 hits.sort((a,b)=>b.score-a.score)
 const best=hits[0]
 if(best&&!hits.some(h=>h.score===best.score&&(best.key!==h.key||best.kind!==h.kind)))return dest(best.kind,best.key)
}

function sentences(lang,add){
 const zh=lang==='zh'
 function row(id,key,list){for(const phrase of list)add('desk.'+id,phrase,key,'desk')}
 for(const [key,names]of Object.entries(dockTopics))row('dock',key,vals(names,zh))
 // Spoken shortcuts use the same navigation IDs as the visible report controls.
 if(zh)row('page','decks',['控制台','打开控制台','实体键盘','打开实体键盘','实体控制台设置','妙联宝设置','打开妙联宝设置','打开妙联宝控制台'])
 row('topic','decks',zh?['怎么重新分配按键']:['how do I remap keys'])
 row('find','idleStats',zh?['电脑性能监测','待机性能监测','性能监控在哪','电脑性能监测在哪开','待机性能监测怎么开','待机怎么显示显卡功耗','怎么显示显存','待机功耗','怎么开性能监测','待机监控怎么开','待机看电脑性能']:['PC performance monitor','standby performance monitor','find PC performance monitor','where is the performance monitor','how do I show GPU power on standby','how do I enable PC monitoring'])
 row('find','idleMedia',zh?['待机背景','待机壁纸','待机轮播','待机背景怎么换','怎么换待机背景','我想换待机背景','打开待机画面','待机视频怎么设','待机背景怎么同步到手机','怎么设置待机轮播']:['standby background','standby wallpaper','open standby screen','how do I change the standby background','change standby wallpaper','find standby background','how do I set a standby video','how do I use a slideshow on standby'])
 row('find','appearance',zh?['皮肤','主题','换肤','切换皮肤','换个皮肤','换皮肤','更换皮肤','调皮肤','皮肤设置','打开皮肤','怎么换皮肤','怎么换主题','调整主题','切换主题','换个主题','界面风格','更换主题','外观','换个颜色','皮肤在哪','打开界面风格']:['appearance','change theme','change the theme','switch themes','switch theme','switch skin','change my theme','theme settings','open appearance','change the skin','how do I change the theme'])
 for(const [key,cn,en] of [
  ['history','所有的记录|所有飞行记录|全部飞行记录|查看所有的记录|查看全部记录|打开所有的记录|看下所有记录|查看所有飞行记录|所有的飞行记录|看看全部记录|给我看所有记录|打开飞行记录|所有航程|全部航程|全部飞行|所有报告|所有航班|所有航程记录','all my flights|show all my flights|show all flight records|show my flight history|view history|all flight records|open history'],
  ['atlas','航程回顾一下|回顾航程|回顾一下航程|回顾这次航程|航程的回顾|回看航程|航程历史回顾|航行回放|看下航程回顾|航程回看|看看这次飞了多远|我的航程|航程轨迹|看航程回顾|旅程回顾|飞行回顾','review my flight|review my trip|review my journey|open journey|journey recap|show my route|show my trip|view journey'],
  ['summary','简洁版|简洁报告|简版|简要记录|切换到简洁版|看简洁版','brief report|short report|summary view|switch to summary'],
  ['detail','详情版|详版|航程详情|飞行详情|飞行明细|看详细版|查看明细|切换到详细版','detailed view|switch to details|flight details|show details'],
  ['day','这一天|一天|过去二十四小时|近一天的|近一天的记录','one day|last one day'],
  ['three','这三天|三天|三天内|近三日|近三天的|近三天的记录','last three days of flights'],
  ['week','这一周|七天|七天内|这一星期|近一个星期|近七日|近七天的记录','last seven days of flights'],
  ['month','这个月的记录|过去一个月|近一个月的记录|一个月|最近一月的记录','last thirty days of flights'],
  ['latest','这一趟|这一次|这一趟航程|这次的记录|当前航程','current flight|current session']
 ])row('page','jump-'+key,(zh?cn:en).split('|'))
 for(const key of ['latest','day','three','week','month','history','detail','summary','atlas','storage','draw']){
  for(const t of vals(destinations[key],zh).slice(0,2))row('page','jump-'+key,zh?['看'+t,'看下'+t,'给我看'+t,'调出'+t,'帮我打开'+t,'切换'+t,'我想看'+t,'我想看看'+t]:['view '+t,'take me to '+t,'switch to '+t])
 }
 for(const key of ['day','three','week','month']){
  for(const t of vals(destinations[key],zh).slice(0,4))row('page','jump-'+key,zh?[t+'记录',t+'的记录',t+'的飞行记录','查看'+t+'的记录','打开'+t+'的记录','看看'+t+'的飞行报告']:['flights in the '+t])
 }
 row('page','voice',zh?['打开伊森','打开医生助手','打开伊森设置','打开Eason']:['open Eason','go to Eason','show Eason','open the assistant'])
 row('page','jump-input',zh?['试麦在哪','在哪里试麦','麦克风在哪','麦克风设置在哪','选择麦克风','换个麦克风']:['where can I test my mic','where is microphone testing','choose microphone','where can I test my microphone','change my microphone','where is the microphone'])
 row('page','jump-wake',zh?['唤醒键在哪','唤醒快捷键','唤醒按键在哪']:['where is the wake key','wake key'])
 row('find','fleetSafety',zh?['船厂播报','厂商播报','船厂语音','船厂播报设置','打开船厂播报设置','两行泪怎么设置','播报频率','调整播报频率']:['flight announcements','manufacturer announcements','open announcement settings','adjust callout frequency'])
 row('skin','fleetVoice/zh',zh?['船厂播报换成中文','播报改成中文','切换成中文播报']:['switch announcements to Chinese','use Mandarin for callouts'])
 row('skin','fleetVoice/en',zh?['船厂播报换成英文','播报改成英文','切换成英语播报']:['switch announcements to English','use English for callouts'])
 row('find','titlesEnabled',zh?['地点大字在哪','在哪里开地点大字']:['where are location titles'])
 row('page','jump-draw',zh?['抽签','抽个签','打开抽签','我想抽签']:['draw a fortune','open the daily draw'])
 row('page','jump-model',zh?['控制台设备与型号','导台设备']:['keypads devices','keypad device selection'])
 // The visible menu label itself is a command on the desktop. Reserve it
 // ahead of the tutorial tags. Avoid treating bare control names as writes.
 for(const [id,names]of Object.entries(destinations)){
  const words=vals(names,zh),key='jump-'+id
  for(const t of words)row('page',key,zh?[t,'查看'+t,'看一下'+t,'展开'+t]:[t,'show me '+t,'switch to '+t])
  for(const t of words.slice(0,2)){
   if(reportFields.has(id))row('page',key,zh?['飞行报告'+t,'飞行报告的'+t,'打开飞行报告的'+t,'打开飞行报告里面的'+t,'看看'+t,'我想看一下'+t,'帮我看看'+t]:['flight report '+t,'open flight report '+t,'show my '+t])
  }
 }
 for(const [key,names]of Object.entries(pages))for(const t of vals(names,zh))
  row('page',key,zh?['打开'+t,'去'+t,'切到'+t,'切换到'+t,t+'在哪']:['open '+t,'show '+t,'go to '+t,'open the '+t,'where is '+t,'take me to '+t])
 for(const [kind,set]of [['topic',topics],['learn',platforms]])for(const [key,names]of Object.entries(set))for(const t of vals(names,zh)){
  row(kind,key,zh?[t+'教程',t+'教程在哪',t+'的教程在哪里','打开'+t+'教程','找一下'+t+'教程',t+'怎么用','怎么用'+t,'教我'+t,t+'怎么弄',t+'是什么']:['how do I use '+t,'show '+t+' tutorial','how to use '+t,t+' tutorial','help with '+t,'where is the '+t+' guide','where is the '+t+' tutorial','how does '+t+' work','teach me about '+t])
  if(kind==='learn')row(kind,key,zh?[t+'怎么连接',t+'怎么连',t+'怎么配对',t+'教程在哪里','怎么连接'+t,'如何连接'+t,'如何配对'+t,'如何接入'+t,'怎么配对'+t,'怎么接入'+t,'怎么连'+t,'怎样连接'+t,'怎样配对'+t,t+'如何连接',t+'如何配对',t+'怎么接入',t+'怎样连接','教我连接'+t,'怎么把'+t+'连上电脑','如何把'+t+'连上电脑','帮我连接'+t,'请问如何连接'+t,'我想连接'+t]:['how to connect '+t,'pairing on '+t,'how do I connect my '+t,'how do I pair my '+t,'how do I set up my '+t])
 }
 row('find','arrivalAuto',zh?['地点介绍','星球PV设置','地点PV设置','选择自动播放','抵达动画','播放设置','PV播放设置','空间站自动播放','地点播放清单','到达介绍','地点播放设置','空港播放设置','自动播放清单','到达介绍在哪','空间站播放设置']:['location introductions','arrival settings','choose arrival videos','autoplay settings','station autoplay','arrival introductions','arrival checklist','location autoplay settings','arrival playback settings'])
 row('find','systemAuto',zh?['星系介绍','星系播放设置','星系PV设置','星系导览','三大星系的介绍','星系播放清单']:['system introductions','system tour settings','star system autoplay settings'])
 for(const [key,names]of Object.entries(switches))for(const t of vals(names,zh)){
  row('find',key,zh?[t+'在哪',t+'在哪里',t+'在哪关',t+'怎么关','怎么关掉'+t,t+'怎么开',t+'在哪开',t+'开关在哪','怎么关闭'+t,'怎么打开'+t,'找到'+t]:['where is '+t,'where are '+t,'find '+t,'how do I turn off '+t,'how do I turn on '+t,'how do I disable '+t,'how do I enable '+t,'where can I turn off '+t])
  for(const on of [true,false]){
   const verb=on?'打开':'关闭'
   row('switch',key+'/'+Number(on),zh?[verb+t,(on?'开启':'关掉')+t,'把'+t+verb,'把'+t+(on?'打开吧':'关了'),t+(on?'打开':'关掉')]:[on?'enable '+t:'disable '+t,'turn '+(on?'on ':'off ')+t,'turn '+t+(on?' on':' off'),'turn '+(on?'on the ':'off the ')+t,t+(on?' on':' off')])
  }
 }
 for(const [key,opts] of Object.entries(choices))for(const [value,names] of Object.entries(opts))for(const t of vals(names,zh))
  row('skin',key+'/'+value,zh?[...(key==='glassTone'?['把皮肤换成'+t,'换到'+t,'改成'+t,'皮肤切换到'+t,'切换成'+t,'皮肤换成'+t]:[]),'换成'+t,'切到'+t,'切换到'+t,'切换'+t,'用'+t]:['switch to '+t,'use '+t,'change to '+t,'switch to the '+t,'change my theme to '+t,'set the theme to '+t])
 // Short spoken names are also valid answers to the theme picker. Keep
 // bare Nyx I as a destination outside that choice.
 for(const [value,names] of Object.entries(zh?{
  mist:['雾蓝','木兰','雾兰','雾蓝色'],graphite:['石墨','石墨色'],violet:['暮紫','木子','木紫','暮紫色'],
  auto:['昼夜','昼夜模式'],planet:['尼克斯一','尼克斯1','尼克斯I','尼克斯壹','尼克斯一号']
 }:{
  mist:['Mist','Mist blue'],graphite:['Graphite'],violet:['Violet','Purple'],
  auto:['Auto','Day and night','Day night','Automatic'],planet:['Nyx','Nyx one','Nyx I']
 })){
  for(const t of names){
   const id='glassTone/'+value
   if(zh){
    const forms=['换'+t,'换个'+t,'换成'+t,'换到'+t,'切到'+t,'切换到'+t,'切换为'+t,'切换'+t,'换一个'+t,'换成那个'+t]
    row('skin',id,[...(value==='planet'?[]:[t,t+'啊',t+'吧']),t+'皮肤',t+'主题','打开'+t+'皮肤',...forms,...forms.slice(0,8).map(s=>s+'皮肤'),'换个'+t+'主题'])
   }else row('skin',id,[...(value==='planet'&&t!=='Nyx'?[]:[t]),t+' theme',t+' skin','switch to '+t,'select '+t,'change to '+t,'use '+t,'use the '+t+' theme','switch to the '+t+' theme'])
  }
 }
 for(const [key,cn,en]of [['glass','液态玻璃','liquid glass'],['orbit','经典','classic'],['briefing','战术简报','tactical briefing']])
  row('skin','theme/'+key,zh?[cn,cn+'皮肤','换'+cn,'换个'+cn,'换个'+cn+'皮肤','换成'+cn+'皮肤']:[en,en+' theme','switch to '+en])
 for(const [id,z,e] of [
  ['learn/ios','苹果手机怎么加到桌面|怎么添加到主屏幕|苹果怎么加到主屏幕|苹果怎么添加到主屏幕|怎么把星纬放到桌面|苹果平板怎么用|苹果手机怎么扫|平板怎么添加到桌面','add to home screen|install on my iphone|how do I add this to my home screen|how do I add it to the home screen|how do I install this on my iPad'],
  ['learn/choose','如何连接手机|如何配对手机|手机如何连接|如何连接平板|手机怎么连|手机怎么连接|怎么连接手机|怎么配对手机|手机怎么弄|平板怎么连|帮我连手机|手机怎么配对|平板怎么连接|怎么把手机连上|连接一下手机','how do I connect my phone|how to connect a tablet|how do I pair my phone|how do I connect my tablet|connect my phone|help me pair my tablet'],
  ['learn/devices','手机的配对教程在哪|在哪看手机配对教程|配对教程在哪|扫码教程','where is the pairing guide'],
  ['learn/telemetry','遥测在哪开|游戏里怎么设置|游戏遥测怎么打开|游戏遥测操作在哪|游戏怎么连接|游戏遥测调试信息|游戏遥测调试信息在哪开|游戏遥测调试信息怎么开|遥测调试信息在哪|遥测调试信息怎么开|调试信息在哪开|帧率和延迟怎么看|为什么看不到帧率|为什么看不到延迟|怎么显示帧率和延迟|游戏遥测开哪几项|遥测要开哪三个|本地服务访问选什么|游戏遥测操作怎么开|游戏口令在哪里|找不到游戏口令','how to enable telemetry|how do I set up game telemetry|game telemetry debug info|how do I enable game telemetry debug info|where is game telemetry debug info|where can I see fps and ping|how do I show fps and ping|where is local services access|which telemetry settings do I need|how do I enable telemetry actions|where is my game passphrase'],
  ['topic/pairing','怎么自动连接|明天还要扫码吗|怎么免扫码|怎么不用每次扫码|怎么记住这台设备|为什么每次都要扫码','do I have to scan again|how do I reconnect|how to reconnect|how do I reconnect automatically|how can I remember this device|why do I have to scan every time'],
  ['page/diagnose','帮我排查|帮我检查连接|怎么排查|一键排查|查一下哪里出问题了|检查一下网络','check my connection|troubleshoot'],
  ['page/compatibility','支持哪些手机|哪些设备能用|能用什么手机|平板能用吗|支持哪些设备|适配了哪些机型','which devices are supported'],
  ['topic/network','手机黑屏|扫码后黑屏|手机扫码黑屏怎么办|手机连不上|扫码失败怎么办|手机连不上怎么办|连接失败怎么办','phone cannot connect|black screen after scanning|my phone will not connect|my phone shows a black screen|pairing failed'],
  ['topic/recording','怎么录像|怎么录屏|回放教程在哪里|怎么回看刚才的录像|怎么回放|怎么找切点|怎么截取片段|录屏在哪|录像怎么回看|怎么保存片段','how to record|how do I replay a recording|where can I find clips'],
  ['topic/voice','怎么叫你|怎么唤醒你|怎么和你说话|你能干什么|你能做什么|能做什么|你会什么|你都能做什么|怎么试麦|怎么开麦','what can you do|how do I wake you up|how do I test my mic'],
  ['topic/decks','怎么换按键|导台怎么设置|怎么切页|按键怎么改|如何分配按键|多台导台怎么保存预设|多台导台怎么配对|导台预设怎么保存|怎么保存导台预设|怎么切换导台预设|妙联宝怎么保存预设|怎么管理多个导台|导台怎么改名|怎么应用到本台|妙联宝需要插件吗','how to remap keys|how to change pages|how do I save presets for multiple keypads|how do I pair multiple keypads|how do I save a keypad preset|how do I apply a preset|how do I rename a keypad|does stream dock need a plugin'],
  ['page/reports','我今天赚了多少|今天飞了多远|看一下飞行报告|看看今天飞了多远|看看我赚了多少钱','how far did I fly|show my flight report|show my flight log|open my flight report|how far did I fly today|how much did I earn today|how much did I make today|show my earnings'],
  ['page/voice','麦克风在哪|麦克风设置在哪|在哪里试麦|试麦在哪|选择麦克风|找一下麦克风|换个麦克风|切换麦克风|唤醒键在哪','where can I test my mic|where is microphone testing|choose microphone|where can I test my microphone|change my microphone|open Eason settings|where is the wake key|where is the microphone'],
  ['page/alerts','音量在哪|声音在哪|音量怎么调|怎么调音量|调声音|音量设置|警报在哪设置','volume settings|where is the volume'],
  ['page/recorder','录制在哪|录像在哪|回放在哪|录屏回放在哪|录像面板在哪|怎么找到录屏','where is the recorder'],
  ['page/decks','导台在哪|按键在哪|导台在哪改|控制台怎么打开','where are the keypad settings|open stream deck settings|open stream dock settings|open mirabox settings'],
  ['page/displays','动画在哪|怎么切换副屏|副屏在哪','where are the display settings'],
  ['page/setup','我想看教程|打开新手教程|教程在哪|教程在哪里|第一次怎么用','where is the tutorial'],
  ['topic/armory','交替射击在哪|交替射击怎么开|炮手怎么开交替射击','how do I use staggered fire'],
  ['topic/chart','哪里查船价|在哪里看卖船的地方|在哪查武器|怎么加油|怎么维修','how to find prices|where can I buy weapons|how do I buy a ship|how do I refuel|how do I repair my ship|where can I see ship prices'],
  ['topic/cargo','怎么配载|怎么配货|怎么摆箱子','how to load cargo|how do I load cargo|how do I arrange cargo'],
  ['topic/qt','怎么切换量子单位|怎么切量子距离|量子时间在哪','how to change quantum units|how do I change quantum units|where is the quantum timer'],
  ['topic/briefings','任务简报怎么触发|舰长导览怎么触发|怎么重播简报','how to replay a briefing|how do I replay a briefing|how do I replay a mission briefing|how do I start a captain tour'],
  ['record/latest','打开最新回放|打开录屏回放|打开回放|回放最近一段|看看刚才的录像|回看刚才的录像|打开最近的录像|播放上次录像|回放上次录制','open latest recording|open replay|watch my last recording|open my last recording|replay my last recording|open my latest recording'],
  ['record/phone','开始记录手机|只录手机仪表|开始录制手机','start recording phone|record my phone|record the dashboard|start recording the phone'],
  ['record/desktop','开始记录副屏|只录副屏|开始录制副屏','start recording display|record the second screen|start recording the second display'],
  ['record/both','开始录制双端|开始双端录制|同时录制手机和副屏|开始记录双端','record both devices|record both screens|start recording both screens'],
  ['record/stop','停止录制|结束录像|停止记录仪表|结束双端录制','stop recording|stop the recording'],
  ['mark/in','这里标个入点|这里打个入点|标记入点|设置入点|从这开始剪|从这里开始|设为入点|打入点','mark in|set in point'],
  ['mark/out','这里标个出点|这里打个出点|标记出点|设置出点|剪到这|到这里结束|设为出点|打出点','mark out|set out point'],
  ['mark/pause','暂停回放|回放暂停|暂停录像回放','pause replay'],
  ['mark/play','继续回放|继续播放录像|继续播放回放','resume replay'],
  ['mark/list','看看回放标记|打开回放事件|打开事件列表','show replay events']
 ]){
  const [cmd,key]=id.split('/');row(cmd,key,(zh?z:e).split('|'))
 }
 for(const [type,names] of Object.entries(events)){
  const terms=vals(names,zh)
  for(const name of terms){
   row('event',type+'/last',zh?['刚才'+name+'那会儿','回到刚才'+name+'的时候','找一下'+name,'看一下'+name,'回放'+name,'最后一次'+name,'跳到最后一次'+name]:['show the last '+name,'last '+name,'find '+name,'go to the last '+name,'find the last '+name,'jump to the last '+name])
   for(const [direction,cn,en] of [['prev','上一次','previous'],['next','下一次','next'],['first','第一次','first']])
    row('event',type+'/'+direction,zh?[cn+name,'跳到'+cn+name,'回到'+cn+name]:[en+' '+name,'go to the '+en+' '+name,'jump to the '+en+' '+name])
  }
 }
 row('page','recorder',zh?['开始录制','开始录像','开始录屏','录屏','录制仪表']:['start recording','record instruments'])
 row('event','shield0/last',zh?['查一下刚才护盾没了那段','刚才盾没了那段','回到刚才护盾没了那段','找下刚才破盾那一下','刚才护盾掉光那会','刚才护盾掉光的时候','回到刚才破盾那一下','刚才盾掉光那会儿','找一下护盾归零的位置','护盾刚才是什么时候没的']:['when my shields went down','go back to when my shields went down','when did my shields go down','find the last shield failure'])
 row('event','missile/last',zh?['看下刚才被导弹锁定的时候','查一下刚才被锁定那段','刚才被锁定那段','刚才导弹锁我那会儿','刚才被导弹锁的地方','找一下刚才被锁定那段','回到刚才被导弹锁定那里']:['when the missile locked on','go back to the last missile lock','when was I locked on','show me the last missile lock'])
 for(const [dir,z,e] of [['prev','上一个','previous'],['next','下一个','next']])for(const n of ['切点','事件','标记'])row('event','any/'+dir,zh?[z+n,'跳到'+z+n]:[e+' marker'])
 // Put everyday questions before numeric time codes in the Windows list.
 helpPhrases(zh,row)
 for(let n=0;n<=100;n++){
  const a=number(n,zh)
  for(const [id,k,en]of [['alertVolume','警报音量','alert volume'],['volume','标题音量','title volume']])
   row('number',id+'/'+n,zh?[k+'调到'+a,k+'调到百分之'+a,'把'+k+'调到'+a,k+'设为'+a]:['set '+en+' to '+a,'set '+en+' to '+a+' percent','set the '+en+' to '+a+' percent','change '+en+' to '+a+' percent'])
  if(n<=60&&n>0)for(const [dir,b,c]of [['forward','快进','forward'],['back','后退','back']])
   row('seek',dir+'/'+n,zh?[b+a+'秒',(dir==='forward'?'往后跳':'往回退')+a+'秒']:['skip '+c+' '+a+(n===1?' second':' seconds'),(dir==='forward'?'fast forward ':'rewind ')+a+(n===1?' second':' seconds')])
  if(n>0&&n<=60)row('seek','time/'+(n*60),zh?['跳到'+a+'分钟','回放到第'+a+'分钟']:['go to '+a+(n===1?' minute':' minutes'),'jump to '+a+(n===1?' minute':' minutes')])
  if(n<60)row('seek','time/'+n,zh?['跳到'+a+'秒','回放到第'+a+'秒']:['go to '+a+(n===1?' second':' seconds'),'jump to '+a+(n===1?' second':' seconds')])
 }
 for(let m=1;m<=30;m++)for(let sec=1;sec<60;sec++){
  const mins=number(m,zh),ss=number(sec,zh)
  row('seek','time/'+(m*60+sec),zh?['跳到'+mins+'分'+ss+'秒']:['go to '+mins+(m===1?' minute ':' minutes ')+ss+(sec===1?' second':' seconds')])
  if(zh&&m===2)row('seek','time/'+(m*60+sec),['跳到两分'+ss+'秒'])
 }
}
// Each hint is a query for a real help/navigation destination. No raw keypresses.
function suggestions(locale){
 const zh=locale==='zh',pick=pair=>pair[zh?0:1].split('|')[0]
 const launch=[
  ['妙联宝怎么连','How do I connect Stream Dock?'],['找不到星纬按键','Where is the Star Latitude key?'],
  ['苹果手机怎么配对','How do I pair my iPhone?'],['打开音频设置','Open audio settings'],
  ['所有记录','All records'],['航程回顾','Review my flight'],['近三天','Last three days'],['怎么换皮肤','How do I change the theme?'],
  ['如何连接安卓手机','How do I connect my Android phone?'],['怎么调音量','Volume settings'],['试麦在哪','Where can I test my mic?'],
  ['连接手机','Connect my phone'],['怎么免扫码','How do I reconnect?'],['护盾播报在哪','Where are shield updates?'],
  ['怎么配载','Help with cargo'],['尼克斯一怎么开','Nyx one briefing'],['鸿蒙怎么配对','How do I connect HarmonyOS?'],
  ['怎么唤醒你','How do I wake you up?'],['怎么打开地点大字','Find location titles'],['怎么换按键','How to remap keys'],
  ['打开飞行报告','Open flight report'],['怎么找切点','Where can I find clips?'],['在哪查武器','Where can I buy weapons?'],
  ['扫码失败怎么办','Black screen after scanning'],['如何连接苹果电脑','How do I connect my Mac display?'],
  ['今日航签','Daily draw'],['导台在哪改','Where are the keypad settings?'],['怎么切量子距离','How do I change quantum units?']
 ]
 const all=launch.map(pair=>pair[zh?0:1])
 for(const names of Object.values(pages))all.push((zh?'打开':'Open ')+pick(names))
 for(const names of Object.values(topics))all.push(zh?pick(names)+'教程在哪':'Help with '+pick(names))
 for(const names of Object.values(switches))all.push(zh?pick(names)+'在哪开':'Find '+pick(names))
 return [...new Set(all.map(x=>x.charAt(0).toUpperCase()+x.slice(1)))]
}
module.exports={suggestions,destinations,helpTarget,introNames,dockTopics,number,sentences,topics,pages,platforms,switches,choices,events}
