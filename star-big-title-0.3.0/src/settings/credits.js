// Shared by the welcome notice and the permanent Sources page.
const sources=[
  ["星纬 · 公开测试版", "PUBLIC BETA", "使用精简的公开地点资料和文字厂标。尼克斯一地表时间资料联网校对后缓存在本机。参考资料与许可见下方链接。", "Reduced catalogues and text marks. Nyx I surface times are available after a successful sync. See credits and licenses below.", [["repo","项目与构建说明","Source and build instructions"]]],
  ["RSI · Star Citizen Wiki","STATION SILHOUETTES","星图参考公开外观资料，以矢量线条重新绘制，供识别站点，不代表对接口方位。","Original station symbols informed by public views. They do not show docking approaches.",[["stpss","人民站资料","PSS overview"],["stnyx","人民服务站","People’s stations"],["stser","炽天使","Seraphim"],["stcheck","死局","Checkmate"],["stcru","雄心伟梦站","CRU-L1"],["storbit","轨道讣闻站","Orbituary"],["struin","废墟站","Ruin"]]],
  ["Star Citizen Wiki · UEX · Join the Verse","STATION RECORDS","杰里科旧活动设施和九处焰联远程站的状态对照。站点资料不代表当前可使用的服务。","Jericho event archives and nine FARSTAT records. A listed location does not guarantee service.",[["farwiki","远程站","FARSTAT"],["jerwiki","杰里科","Jericho"],["jeruee","活动档案","Event archive"],["jerop","补给流程","Supplies"],["uex","站点表","Station list"]]],
  ["SCANZ · LimitLoot · SC Quick Guides · RMTV · Star Citizen Wiki","MISSION DIAGRAMS","按平台、装置与任务前置条件整理 7 组任务图。星纬自行绘制，图示间距不代表实地距离。另见各任务页的资料作者和适用版本。","Seven sets of original diagrams based on platform, equipment and objective references. Map spacing is schematic. See each mission for source authors and applicable versions.",[["oscan","围攻奥里森","Orison"],["oslim","分平台","Platforms"],["oqrg","轨道激光","Hathor"],["qscan","破碎站","Breaker"],["qqrg","破碎站设备","Breaker systems"],["exwiki","执行机库","Executive"],["tsgroom","打击群","TSG"],["tsgwiki","打击群任务","TSG tasks"],["nboards","公会大厅","Guild halls"]]],
  ["Staffel Tiger · Star Docs","HANGARS AND DOCKS","对照斯坦顿休息站的机库与对接口。≈ 表示参考机位，实际分配请按空管提示。","Stanton hangar and docking references. An approximate berth still needs ATC confirmation.",[["sct","十字军","Crusader"],["sat","弧光集团","ArcCorp"],["sht","赫斯顿","Hurston"],["smt","微科","microTech"],["sdock","停放限制","Ship storage"]]],

  ["Jonrellim · Star Citizen Wiki","SPACEPORT ART","奥里森、十八区参考 Jonrellim 的实机截图，经漫创生成、去底、调色并分层合成。这两幅衍生插画沿用 CC BY-SA 4.0。其他地标为示意图。","Orison and Area18 illustrations adapt Jonrellim’s captures with AI-assisted drawing, transparency and colour work. Both remain CC BY-SA 4.0. Other landmarks are schematics.",[["airportDunlow","顿洛空港","Dunlow"],["airportRiker","莱克纪念太空港","Riker"],["imageShare","署名与相同方式共享","CC BY-SA 4.0"]]],
  ["Star Citizen Wiki · Bilibili","SYSTEM VIEW","三维视图对天体做了放大。色彩参照轨道图与公开演示。尼克斯二保留网格，待对照实机核实色彩。","Bodies are enlarged. Colours are interpreted from orbit references and footage. Nyx II remains a wireframe pending confirmation.",[["nyxIImage","尼克斯一实机","Nyx I footage"],["nyxIIInfo","尼克斯二","Nyx II"]]],
  ["SC Finder · SC Cargo · frosty024","CARGO GRIDS","只计算可核对的固定货格。分区排箱用于规划，不代表任务清单或搬运净空。","The packer covers documented secured grids only. Check cargo access separately. No mission manifest is inferred.",[["gridFinder","铁甲","Ironclad"],["gridAssault","铁甲突袭","Assault"],["scCargo","货格参考","SC Cargo"],["boxGuide","装箱参考","Grid Guide"]]],
  ["PinkNekoPunch","中文战机报警声音 · 11","感谢 PinkNekoPunch 提供雷达、导弹、近地与起落架等 11 条中文战机报警声音。","Thanks to PinkNekoPunch for 11 Chinese fighter warning sounds, including radar, missile, terrain and landing gear callouts.",[["fighterCredit","PinkNekoPunch 的 B 站主页","PinkNekoPunch on Bilibili"]]],
  ["Mildly Useless · 星纬","TITLE CUES / WARNINGS","B、C 的新版长短音效由 CC0 素材分层制作。A、D 沿用原作提示音。五组告警由星纬合成。","Styles B and C mix CC0 samples. A and D retain the original title cue. All five alerts are synthesized by Star Latitude.",[["uiTick","打字短音 · CC0","Typing · CC0"],["uiPaper","翻页声 · CC0","Paper · CC0"]]],
  ["Anonimski · russiandoll · Qvantor","LEGACY TACTICAL CUE","早期 3C 提示音采用键盘实录和 Chisper 短音。旧版文件留作版本记录。","The earlier 3C mix used keyboard recordings and Chisper effects. It is kept in version history.",[["soundM","IBM M2 · CC0","IBM M2 · CC0"],["soundSoft","键盘 · 公有领域","Keyboard · Public domain"],["soundBits","故障声 · CC0","Glitch · CC0"]]],
  ["CCU Ladder · Star Citizen Wiki","WEAPONS CHECK","抽查空挂点、可用口径与出厂装件。请以游戏当前版本为准。","Secondary check of empty mounts, size ranges and stock guns. Check your live build.",[["ccuGuns","武备对照","Loadouts"],["wikiFit","型号资料","Ship pages"]]],
  ["RSI · Star Citizen Wiki · LatticeWorks","HULL REGISTER","交叉核对 2026 年新增载具、型号名称、座舱和甲板功能。空间关系由星纬绘制，舰体轮廓和未测量舱段按示意显示。部分特别版共用基础结构。","Cross-checks for 2026 arrivals, names, seating and deck functions. Schematics by Star Latitude. Some variants share a base arrangement.",[["matrix","舰船矩阵","Ship matrix"],["year26","开发年表","Timeline"],["yearGame","5.0 记录","5.0 changes"],["yearShips","可飞记录","Flyable history"],["libRef","解放者","Liberator"],["hyunRef","混元","Hyūn"],["guarRef","守护者 MX","Guardian MX"],["auroraRef","极光 Mk II","Aurora Mk II"],["deckUpdates","逐艘清单","Coverage"]]],
  [
  "EverArk · RSI · Star Citizen Wiki",
  "ARMAMENT REFERENCES",
  "对照 5.0.0 版英仙座与银河的型号、武器数值与专用炮座。参考英仙座乘员分工问答和北极星说明书。中文搜索含玩家常用别名。",
  "Checked Perseus and Galaxy fittings and gun ratings against 5.0.0 tables. Station assignments reference the Perseus Q&A and Polaris brochure. Search includes community names.",
  [
    [
      "armoryRef",
      "秒伤表",
      "Weapon DPS"
    ],
    [
      "evaWeapons",
      "英仙座武备",
      "Perseus guns"
    ],
    [
      "evaGalaxy",
      "银河武备",
      "Galaxy guns"
    ],
    [
      "perQ",
      "英仙座问答",
      "Perseus Q&A"
    ],
    [
      "polaQ",
      "北极星手册",
      "Polaris"
    ]
  ]
],
  [
    "Old Mens Club · NEXUS",
    "MISSION MAPS",
    "参考 ASD 玛瑙设施、派罗三处争夺区与主管站的楼层、房间关系、门和电梯标记。星纬重排标注、绘制本地图层并提供路径选择，来源图的版本在各图中标明。",
    "Floor, room, door and lift references for Onyx, three Pyro contested zones and PYAM-SUPVISR. Map labels, visual layout and route selection by Star Latitude. Check the version on each map.",
    [
      [
        "omc",
        "地图目录",
        "Maps"
      ],
      [
        "omconyx",
        "玛瑙设施",
        "Onyx"
      ],
      [
        "omccz",
        "死局争夺区",
        "Checkmate CZ"
      ]
    ]
  ],
  [
    "Citadel SC · Star Citizen Wiki",
    "WAYFINDING",
    "玛瑙设施、派罗三处争夺区和主管站使用手绘分区图。地标、门禁与单向路线参考两站的实地攻略。各图另列对应页面。",
    "Our own landmark diagrams for Onyx and four Pyro sites reference these guides for access requirements and one-way travel. Direct links are on each map.",
    [
      ["citadel", "路线攻略", "Walkthroughs"],
      ["onyxwiki", "玛瑙设施", "Onyx"]
    ]
  ],
  [
    "KitsuneTvT · MrKraken · Outfliers",
    "COMMUNITY GUIDES",
    "参考公开发布的中文导览、轨道激光平台指引和围攻奥里森分区指引。原图在作者网站打开。",
    "Chinese guides, Hathor and Siege of Orison platform references. Open the authors’ websites to view the original maps.",
    [
      [
        "kitsune",
        "中文导览",
        "KitsuneINT"
      ],
      [
        "olpguide",
        "轨道激光平台",
        "MrKraken · OLP"
      ],
      [
        "outfl",
        "围攻奥里森",
        "Outfliers"
      ]
    ]
  ],
  [
    "CMDR Quattro · Citizen Starter Guide",
    "DECKS & LOADOUTS",
    "参考舰内甲板资料、武器挂点与原厂配件表，舰内图和武备交互由星纬绘制。武备预设记录用户选择，不修改游戏。",
    "Deck layout, hardpoint and stock component references. Plans and loadout UI are drawn by Star Latitude. Presets store user choices without changing the game.",
    [
      [
        "quattro",
        "甲板资料",
        "Deck reference"
      ],
      [
        "quattroFit",
        "武备资料",
        "Loadout data"
      ],
      [
        "quattroQV",
        "QV 导览",
        "Rock Breaker"
      ]
    ]
  ],
  [
    "Star Citizen Wiki · UEX · SCWiki.hu",
    "STATION WAYFINDING",
    "站点名称、服务分区和换乘标识参考。站内导视表示连接关系，不能确定玩家在室内的具体坐标。",
    "Station name and service references. The sign diagrams show connections and do not determine indoor player coordinates.",
    [
      [
        "pss",
        "人民站服务",
        "People’s stations"
      ],
      [
        "stations",
        "UEX 站点",
        "UEX stations"
      ],
      [
        "truck",
        "休息站",
        "Rest stops"
      ]
    ]
  ],
  [
    "StarMap.space · EUnivers · UEX",
    "5.0 · LOCAL INDEX",
    "用于核对三大星系的天体、站名、设施类别与参考坐标。社区资料与实机地点回传分开处理。",
    "Reference names, facility types and coordinates. Public catalogs do not establish live location reports.",
    [["starmap5","星图索引","StarMap.space"],["eunivers5","EUnivers","EUnivers"],["uex","UEX","UEX"]]
  ],
  [
    "RSI 银河 · 病床对照",
    "BED REFERENCE",
    "两组病房的参考等级由舷侧照片与同厂分级床型交叉比对。请以实船医疗终端为准。",
    "Ward defaults compare port and starboard views with tiered RSI beds. Verify with the terminal on board.",
    [["gPort","银河左舷","Galaxy port"],["gStbd","银河右舷","Galaxy starboard"],["rsiT2","T2 床型","T2 bed"],["rsiT3","T3 床型","T3 bed"]]
  ],
  [
    "Star Citizen Wiki · 列夫斯基与银河",
    "LEVELS / DECKS",
    "参考资料中的楼层名称、医疗床数量及实机视频中的隔间。星纬自行绘制示意图，未打包这些视频和截图。",
    "Floor labels, bed counts and compartment references. Diagrams are redrawn. No reference footage or stills are included.",
    [["levWiki","列夫斯基楼层","Levski levels"],["galGallery","银河医疗模块","Galaxy med bay"],["gSea","医疗舱实拍","Med bay tour"],["gMod","舱内导览","Interior tour"],["gBed","逐舱实拍","Walkthrough"]]
  ],
  [
    "CIG · RSI",
    "Star Citizen SDK",
    "官方游戏遥测、动作定义、事件和本机接口。StarDeck 用来核对可用动作，未打包其图标。",
    "Game telemetry, action definitions, events and local services. StarDeck was consulted for action names. No StarDeck icons are distributed.",
    [
      [
        "sdk",
        "遥测接口",
        "Telemetry"
      ],
      [
        "sdklic",
        "开发者条款",
        "Developer terms"
      ],
      [
        "sdk2",
        "StarDeck",
        "StarDeck"
      ],
      [
        "matrix",
        "舰船资料",
        "Ship Matrix"
      ]
    ]
  ],
  [
    "TheWanderingCitizen · SCCL",
    "42KIT",
    "中文地点和舰名译文、社区称呼。原中文译文及其改编沿用 CC BY-NC-SA 4.0。",
    "Community names and Chinese translations via 42KIT. Translations and adaptations retain CC BY-NC-SA 4.0.",
    [
      [
        "sccl",
        "汉化仓库",
        "Localization"
      ],
      [
        "kit",
        "中文社区",
        "Community"
      ]
    ]
  ],
  [
    "dydrmr · VerseTime",
    "GPL-3.0",
    "天体自转、坐标及时间参考表。已转换为本地数据，本站点时钟由本机计算。",
    "Rotation, position and reference tables converted for local clock calculations.",
    [
      [
        "verse",
        "网站",
        "Site"
      ],
      [
        "versecode",
        "GitHub",
        "GitHub"
      ]
    ]
  ],
  [
    "Sammmy1036 · Quantum / Nyx I",
    "CIG · LIVE",
    "尼克斯一自转周期及地表坐标的公开参考。仅访问 GitHub 公开资料，未连接 Quantum 社区服。游戏资料归 Cloud Imperium Games 所有。",
    "Public references for the Nyx I spin and surface coordinates. GitHub only, no connection to the Quantum community server. Game material belongs to Cloud Imperium Games.",
    [["clocknyx","数据","Data"],["quantumnotes","来源说明","Attribution"]]
  ],
  [
    "UEX Corporation",
    "UEX",
    "舰船与交易终端、价格、站点服务和工业资料。数据有采集时间，仅供查询。",
    "Terminal availability, vehicle prices and station services. Quotes are dated snapshots.",
    [
      [
        "uex",
        "参考站点",
        "Website"
      ]
    ]
  ],
  [
    "SC Miner · Citadel SC",
    "5.0",
    "矿区、矿头、贴片、雷达信号候选和路线参考。未获得岩石实时扫描结果。",
    "Reference data for ore, heads, gadgets, signatures and routes. No live rock scanner.",
    [
      [
        "miner",
        "SC Miner",
        "SC Miner"
      ],
      [
        "citadel",
        "Citadel SC",
        "Citadel SC"
      ]
    ]
  ],
  [
    "Star Citizen Wiki · SC Unpacked",
    "4.10.3",
    "星体与地点空间参考。未逐点实测 5.0 坐标。厂商身份参考 Star Citizen Wikis 资料，游戏图形归原权利人。",
    "Reference positions, not a surveyed 5.0 map. Manufacturer identity references from Star Citizen Wikis. Game artwork belongs to its respective owners.",
    [
      [
        "wiki",
        "坐标来源",
        "Coordinates"
      ],
      [
        "assets",
        "标识参考",
        "Brand references"
      ]
    ]
  ],
  [
    "RSI · Community Hub",
    "MAPS",
    "十八区出港说明与派罗争夺区路线参考。仅用于辅助理解路线。",
    "Area18 departure directions and Pyro contested-zone reference maps.",
    [
      [
        "area",
        "十八区",
        "Area18"
      ],
      [
        "cz",
        "争夺区",
        "Contested zones"
      ]
    ]
  ],
  [
    "Electron · Chromium · Node.js",
    "RUNTIME",
    "两套上游工程使用的 Electron、gRPC、协议定义、二维码、WebSocket、字体、界面组件与硬件库保留各自的许可。完整清单见许可文件。",
    "Runtime, gRPC, protocol, QR, WebSocket, fonts, UI components and sensor dependencies retain their licenses. See full notices in the distribution.",
    []
  ],
  [
    "Interface references",
    "DESIGN",
    "《控制》《使命召唤13》和《流浪地球2》为用户提出的节奏和信息层级参考。自绘界面和动效，未随源码打包影视或视频片段。",
    "Control, Infinite Warfare and The Wandering Earth II informed pacing and visual hierarchy. The source contains no film or video clips.",
    []
  ]
]
const video=[
  [
    "mx",
    "zui紫影ying",
    28069482,
    "守护者 MX",
    "Guardian MX"
  ],
  [
    "railen",
    "holier",
    16585382,
    "锐伦",
    "Railen"
  ],
  [
    "syulen",
    "黑潮理事会Official",
    14293196,
    "速伦",
    "Syulen"
  ],
  [
    "areaVid",
    "漓江之滨",
    37731648,
    "十八区乘车",
    "Area18"
  ],
  [
    "mv2",
    "喵5厨",
    481932,
    "子午线手机教程",
    "Mobile pairing"
  ],
  [
    "fortune",
    "星际快报",
    3706971981088844,
    "财运译名",
    "Fortune name"
  ],
  [
    "checkmate",
    "玩乐大叔",
    1056550132,
    "死局站译名",
    "Checkmate"
  ],
  [
    "orbituary",
    "空冥的幻想",
    521438060,
    "争夺区译名",
    "Contested zones"
  ],
  [
    "flight",
    "蜉蝣Fuyoo",
    1754897555,
    "遥测播报",
    "Telemetry alerts"
  ]
]
export const link=(id,name)=>'<button type="button" class="ref" data-open="'+id+'">'+name+' ↗</button>'
export function contributors(zh){
 const z=(a,b)=>zh?a:b;
 const who=[['GrakePCH','Star Big Title','v0.3.0 · MIT','grake','gb','gp','gv',z('沿用遥测连接、地点识别、透明叠加窗口、设置、地名表及原创提示音。增加多套排版、当地时间和站点合并显示。','Telemetry connection, location detection, overlay, settings, location tables and the original chime. Extended with layouts, local clocks and grouped arrivals.')],[z('喵5厨 · NoctiluxM5','NoctiluxM5 · Bilibili 481932'),'MERIDIAN','v1.2 · Apache-2.0','meridian','mb','mp','mv',z('沿用飞行数据模型、桌面仪表、手机配对和局域网传输。整合双屏布局、厂商主题、作业与步行页。','Flight data model, desktop instruments, phone pairing and LAN transport. Extended with dual-screen views, manufacturer themes, work and on-foot pages.')]];
 return '<div class="authors">'+who.map(([a,n,ver,key,b,g,v])=>{const s=who.find(row=>row[3]===key);return '<div class="author"><small>'+ver+'</small><h3>'+n+'</h3><b>'+a+'</b><p>'+s[7]+'</p><div>'+link(b,z('B 站主页','Bilibili'))+link(g,'GitHub')+link(key,z('原仓库','Repository'))+link(v,z('视频','Video'))+'</div></div>'}).join('')+'</div>';
}
const sourceLabels={
 '星纬 · 公开测试版':'Star Latitude · Public beta',
 '中文战机报警声音 · 11':'Chinese fighter alerts · 11 clips',
 'Mildly Useless · 星纬':'Mildly Useless · Star Latitude',
 'RSI 银河 · 病床对照':'RSI Galaxy · Medical beds',
 'Star Citizen Wiki · 列夫斯基与银河':'Star Citizen Wiki · Levski and the Galaxy'
}
export function refs(zh){
 const local=value=>zh?value:sourceLabels[value]||value
 const z=(a,b)=>zh?a:b;
 return '<div class="refs">'+sources.map(([name,tag,a,b,list])=>'<div><h3>'+local(name)+'</h3><small>'+local(tag)+'</small><p>'+z(a,b)+'</p>'+list.map(([key,n,e])=>link(key,z(n,e))).join('')+'</div>').join('')+'</div><h3>'+z('公开演示与社区称呼参考','Public demonstrations and community names')+'</h3><div class="video-refs">'+video.map(([k,n,uid,a,b])=>'<div>'+link(k+'By',zh?n:(/[\u4e00-\u9fff]/.test(n)?'Bilibili '+uid:n))+link(k,z(a,b))+'</div>').join('')+'</div>'
}
export function scope(zh){
 return '<div class="author-range"><h3>'+ (zh?'星纬 · 免费社区整合版':'Star Latitude · Free community integration')+'</h3><p>'+(zh?'感谢两位原作者开放代码。星纬的工作集中在功能整合、排版和交互优化。上游作品及第三方资料仍由各自作者享有相应权利。本项目独立维护，未经 CIG、RSI 或原作者背书。':'Thanks to both original authors for sharing their code. Star Latitude integrates the tools and revises their presentation and interaction. All rights remain with their respective holders. This is an independent project with no endorsement by CIG, RSI or upstream authors.')+'</p>'+link('repo','GitHub')+link('home',zh?'鸽up · 维护者':'Maintainer · Bilibili')+link('report',zh?'联系维护者 / 举报收费':'Support or report a fee')+'</div>'
}
