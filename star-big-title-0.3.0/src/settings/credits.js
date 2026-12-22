// Shared by the welcome notice and the permanent Sources page.
const sources=[
  ["星纬 · 公开源码版", "PUBLIC SOURCE BUILD", "精简数据，使用文字厂标。未附游戏图片、原声及本机测试用的第三方资料包。下方列出本项目用到的参考来源。", "Reduced catalogues and text marks. No game images, original audio or local third-party packs are included. References follow.", [["repo","项目与构建说明","Source and build instructions"]]],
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
    "财富号译名",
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
export function refs(zh){
 const z=(a,b)=>zh?a:b;
 return '<div class="refs">'+sources.map(([name,tag,a,b,list])=>'<div><h3>'+name+'</h3><small>'+tag+'</small><p>'+z(a,b)+'</p>'+list.map(([key,n,e])=>link(key,z(n,e))).join('')+'</div>').join('')+'</div><h3>'+z('公开演示与社区称呼参考','Public demonstrations and community names')+'</h3><div class="video-refs">'+video.map(([k,n,uid,a,b])=>'<div>'+link(k+'By',zh?n:(/[\u4e00-\u9fff]/.test(n)?'Bilibili '+uid:n))+link(k,z(a,b))+'</div>').join('')+'</div>'
}
export function scope(zh){
 return '<div class="author-range"><h3>'+ (zh?'星纬 · 免费社区整合版':'Star Latitude · Free community integration')+'</h3><p>'+(zh?'感谢两位原作者开放代码。星纬的工作集中在功能整合、排版和交互优化。上游作品及第三方资料仍由各自作者享有相应权利。本项目独立维护，未经 CIG、RSI 或原作者背书。':'Thanks to both original authors for sharing their code. Star Latitude integrates the tools and revises their presentation and interaction. All rights remain with their respective holders. This is an independent project with no endorsement by CIG, RSI or upstream authors.')+'</p>'+link('repo','GitHub')+link('home',zh?'鸽up · 维护者':'Maintainer · Bilibili')+link('report',zh?'联系维护者 / 举报收费':'Support or report a fee')+'</div>'
}
