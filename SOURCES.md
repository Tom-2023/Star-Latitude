# 来源与许可 / Sources and notices

星纬是面向玩家的免费社区项目。这里区分直接使用的代码和数据、用于核对的资料及仅供参考的实拍。引用链接不代表作者授权转载视频、图片或游戏资产。各上游的声明和许可保留在相应目录中。星纬的问题请在[本项目](https://github.com/Tom-2023/Star-Latitude/issues)反馈。

<a id="pilot-mesh"></a>

## 驾驶员体征示意图 / Pilot display meshes

`pilot-suit-data.js` 包含人体外轮廓和骨架两层独立数据，用于游戏仪表与设置预览。图形经过简化，仅作游戏内示意。

### 骨架 / Skeleton

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

[BodyParts3D 4.0 IS-A 数据下载 / Data](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) · [原始授权与署名 / Attribution terms](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [CC BY 4.0 协议 / Licence](https://creativecommons.org/licenses/by/4.0/)

星纬从 `isa_BP3D_4.0_obj_99.zip` 选取部分骨骼、胸骨、软骨与椎间盘，去除重复部件，按仪表轮廓重采样、缩放、旋转及对齐。逐部件简化三角网格，标注身体区域，量化坐标后编码。

Star Latitude selected bones, sternum, cartilage and discs from BodyParts3D 4.0 IS-A, removed a duplicate and resampled, scaled, rotated and aligned the parts to the display silhouette. Each mesh was simplified separately. Body regions were labelled and coordinates quantised for the game display.

### 外轮廓 / Body silhouette

[MakeHuman](http://www.makehumancommunity.org) / MPFB2 · `base.obj` · basemesh hm08 · [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)

Copyright (C) 2020 Data Collection AB, Joel Palmius and Jonas Hauquier.

原文件注明此基础网格于 2020 年 9 月以 CC0 发布。星纬选用衣物辅助层和部分头部、手部网格，重新调整姿态与比例，三角化、分区并编码。使用范围为 MPFB 随附的网格素材，未纳入 MPFB 插件程序代码。

The source header records the September 2020 CC0 release. Star Latitude selected the garment helper and parts of the head and hands, adjusted the pose and proportions, triangulated and labelled the mesh and encoded it for display. Only asset data was used. The MPFB add-on code is not included.

## 主屏简报收台音 / Radio sign-off

`MERIDIAN-1.2/app/src/renderer/v5/brief-channel-close.wav` 使用 Freesound 的 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 对讲机提示音。

| 作者与作品 | 使用的片段和处理 |
| --- | --- |
| bruce965 · [Walkie Talkie - Roger Beep](https://freesound.org/people/bruce965/sounds/321906/) · [HQ MP3](https://cdn.freesound.org/previews/321/321906_1755779-hq.mp3) | 只取前 95 毫秒内的干净短音，通过变速使音高缓慢下降，轻收尾。 |

生成脚本为 `tools/build-brief-channel-063.cjs`。源文件命名为 `321906.mp3`，脚本先核验文件摘要再处理。运行时仅播放本地 48 kHz 单声道短音，无需访问音效网站。

## 代码与协议 / Code and protocols

| 来源 | 本项目采用的内容 | 声明 |
| --- | --- | --- |
| [GrakePCH · Star Big Title 0.3.0](https://github.com/GrakePch/star-big-title/releases/tag/v0.3.0) · [B 站](https://space.bilibili.com/1020137) · [介绍视频](https://www.bilibili.com/video/BV1mjU7zNEGy/) | 地点标题、事件流、透明窗口、设置和音量等基础实现。在其上增加时间、样式、编辑、到站分组及整合入口。 | [MIT](star-big-title-0.3.0/LICENSE) · [原第三方声明](star-big-title-0.3.0/THIRD_PARTY_NOTICES.txt) |
| [喵5厨 / NoctiluxM5 · MERIDIAN](https://github.com/NoctiluxM5/MERIDIAN) · [B 站](https://space.bilibili.com/481932) · [介绍视频](https://www.bilibili.com/video/BV1JMSFzrE4e/) · [移动端](https://www.bilibili.com/video/BV1yESczXEdn/) | 以 1.2 LIVE 为底稿，沿用遥测、显示、移动配对和局域网服务，修改手机、副屏、会话、配色、控制和动效。保留原 NOTICE 中的历史版本号。 | [Apache 2.0](MERIDIAN-1.2/LICENSE) · [NOTICE](MERIDIAN-1.2/NOTICE) · [依赖](MERIDIAN-1.2/THIRD_PARTY.md) · [商标](MERIDIAN-1.2/TRADEMARK.md) · [变更](docs/MODIFICATIONS.md) |
| [CIG · Star Citizen SDK 5.0](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/) · [StarDeck 示例](https://github.com/cig-oss/sc-stardeck-plugin) | 使用 SDK 协议定义和本机接口，参考示例核对字段。两个组件各保留协议文件与 NOTICE。 | [SDK 许可](https://github.com/cig-oss/starcitizen-sdk/blob/main/LICENSE) · [本地副本](star-big-title-0.3.0/sdk/LICENSE) |
| [ZXing core 3.5.3](https://github.com/zxing/zxing) | Android 在本机解析二维码。构建时需提供未经改动的 core 库。 | [Apache 2.0](Android-Star-Latitude/assets/ZXing-Apache-2.0.txt) |
| [VerseTime](https://dydrmr.github.io/VerseTime/) · [dydrmr / 源码](https://github.com/dydrmr/VerseTime) | 星球参数与时间换算的独立数据来源。保留 [CSV](reference/VerseTime/data) 与 [转换程序](tools/clock.py)。2026-12-22 转换为标题端 verse-time-data.json 和仪表端 clock-table.cjs，转换后的表仍适用原许可。 | [GNU GPL v3](reference/VerseTime/LICENSE) |
| [TheWanderingCitizen / SCCL](https://github.com/TheWanderingCitizen/SCCL) · [汉化项目](https://citizenwiki.cn/Localization) | 部分地点、飞船和装备中文名。中英对照做过删节、名称修订及别名补充。凡沿用或改编该社群译名的条目继续采用原署名及相同方式共享条件。 | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |

The original licenses of these components remain in force. Individual name adaptations, data files and bundled SDK definitions are distinct from the surrounding executable code. The desktop build includes a combined notice. Android assets retain their own notices. Local package managers supply the remaining runtime and build dependencies, which retain their respective licenses.

## 资料核对 / Reference only

- [官方舰船矩阵](https://robertsspaceindustries.com/en/ship-matrix)、[Star Citizen Wiki 数据](https://github.com/StarCitizenWiki/scunpacked-data)、[资源索引](https://github.com/The-Star-Citizen-Wikis/star-citizen-assets)、[Starmap](https://starmap.space/api/docs.php)、[SC Miner](https://scminer.rocks/) 与 [UEX](https://uexcorp.space/) 用于核对载具、站点、采矿和服务信息。公开包不携带完整游戏资源、商业行情快照或从游戏提取的全量表。
- 采矿助手按需核对 SCMINER 的 [区域丰度与伴生矿](https://scminer.rocks/data/ore-by-location)、[单矿岩雷达信号](https://scminer.rocks/data/mineral-directory)、[矿头](https://scminer.rocks/data/mining-heads) 和 [配件](https://scminer.rocks/data/gadgets)。数据按页面标注的 5.0 版本校验，缓存保存在本机。区域没有细分到每个地表站点，实际成分以游戏扫描为准。
- [十八区交通](https://support.robertsspaceindustries.com/hc/en-us/articles/360047674554-Now-Leaving-Area18)、[派罗争夺区地图](https://robertsspaceindustries.com/community-hub/post/accurate-pyro-contested-zone-maps-c-zs-7l8Ih9mXyPDpu)、[Citadel](https://www.citadelsc.com/)、[列夫斯基](https://starcitizen.tools/Levski)、[eUnivers](https://eunivers.net/usc/carte/?lieu=levski) 用于路线与地标对照。导览只表达参考关系，没有跟踪玩家在楼层内的实时位置。
- 银河医疗舱参考 [模块图集](https://starcitizen.tools/Galaxy_Med_Bay_Module)、[左舷](https://starcitizen.tools/File:RSI_Galaxy_Module_-_Medical_Beds_Larboard_1.webp)、[右舷](https://starcitizen.tools/File:RSI_Galaxy_Module_-_Medical_Beds_Starboard.webp)、[T2 对照](https://starcitizen.tools/File:Apollo_tier_2_room.jpg)、[T3 对照](https://starcitizen.tools/File:Apollo_module_-_Tier_3.jpg)、[实拍一](https://www.bilibili.com/video/BV1G5W66bEtp/?t=198)、[实拍二](https://www.bilibili.com/video/BV17XWd6mEuK/?t=280)、[实拍三](https://www.bilibili.com/video/BV14ZWB6nEzj/?t=245)。床型左右由外观比对暂定，可在图中校正。参考图未打包。
- 以下视频供界面、俗称和路线核对。感谢参与分享的玩家。视频、配乐和画面均未随此源码分发。

  - [守护者 MX](https://www.bilibili.com/video/BV16amRzdEB8/?t=4) · [作者主页](https://space.bilibili.com/28069482)
  - [速轮](https://www.bilibili.com/video/BV1M71HzgEoh/?t=170) · [作者主页](https://space.bilibili.com/14293196)
  - [锐伦](https://www.bilibili.com/video/BV1cvyLz6E7g/?t=49) · [作者主页](https://space.bilibili.com/16585382)
  - [载具播报](https://www.bilibili.com/video/BV1CBUWz5ELv/) · [作者主页](https://space.bilibili.com/1754897555)
  - [十八区](https://www.bilibili.com/video/BV1jvak6wEzh/?t=711) · [作者主页](https://space.bilibili.com/37731648)
  - [Fortune](https://www.bilibili.com/video/BV1gooEBjE5W/) · [作者主页](https://space.bilibili.com/3706971981088844)
  - [Checkmate](https://www.bilibili.com/video/BV1xrckzEEJA/) · [作者主页](https://space.bilibili.com/1056550132)
  - [Orbituary](https://www.bilibili.com/video/BV1AcWG6eEgK/) · [作者主页](https://space.bilibili.com/521438060)

## 导航与武备 / Navigation and fittings

- 地名可选同步使用 [Star Big Title 地名表](https://github.com/GrakePch/star-big-title/blob/v0.3.0/src/data/locations.json) 与 [StarMap.space POI API](https://starmap.space/api/docs.php)，仅在用户主动选择后获取。保留上游字典的拼写及授权。按站点生命周期、星系、别名和重名情况筛选补充记录，保留英文专名并补中文设施类别。同步缓存不随公开包分发。
- 杰里科的位置与旧活动物资终端参考 [Star Citizen Wiki](https://starcitizen.tools/INS_Jericho)、[异种威胁档案](https://star-citizen.wiki/Comm-Link%3A19854/en) 和 [Join the Verse](https://www.jointheverse.com/xeno-threat-guide/)。焰联部分停用站对照[派罗废弃站](https://starcitizen.tools/Pyro#Abandoned_stations)。没有室内平面图的十处仅列可核对信息。

- **站点和维修**。对照 [UEX 空间站资料](https://uexcorp.space/api/documentation/id/get_space_stations)、[SCWiki.hu 人民服务站](https://scwiki.hu/People%27s_service_stations)、[Wiki 休息站](https://starcitizen.tools/Truck_Stop)、[Wikelo](https://starcitizen.tools/Wikelo) 和[格里姆黑克斯](https://starcitizen.tools/Green_Imperial_Housing_Exchange)核对站名、服务和入口。服务清单不能证明当时可用的机位和维修能力。星门站与星门是不同地点。
- **机位参考**。补充核对 Staffel Tiger 的[十字军](https://staffel-tiger.de/crusader.php)、[弧光集团](https://staffel-tiger.de/arccorp.php)、[赫斯顿](https://staffel-tiger.de/hurston.php)、[微科](https://staffel-tiger.de/microtech.php)资料与 [Star Docs 停放说明](https://docs.sc/topics/ships/storing-ships/)。缺失数据按具体站点补充，有「≈」的机位仅作参考，以游戏当前 ATC 为准。
- **分层地图**。感谢 [Old Mens Club · NEXUS](https://oldmensclub.de/citizen-hub/maps/)。[ASD Onyx](https://oldmensclub.de/citizen-hub/maps/spieldaten/asd-onyx-facility.de.html)、[Checkmate](https://oldmensclub.de/citizen-hub/maps/spieldaten/contested-zone-checkmate.de.html)、[Orbituary](https://oldmensclub.de/citizen-hub/maps/spieldaten/contested-zone-orbituary.de.html)、[Ruin](https://oldmensclub.de/citizen-hub/maps/spieldaten/contested-zone-ruin-station.de.html) 和 [PYAM-SUPVISR](https://oldmensclub.de/citizen-hub/maps/spieldaten/pyam-supvisr.de.html) 提供在线细图，4.10.2 的高度切片可能与电梯标牌不同。图中保留原图入口，公开版本不分发 OMC 的图片、房间坐标或路径表。
- **沿途地标**。星纬按任务和区域重新安排了 17 张分区图。出入口、地标、门卡及单向通行参考 [Star Citizen Wiki · Onyx](https://starcitizen.tools/Onyx_Facility_%28ASD%29) 与 Citadel SC 的 [Onyx](https://www.citadelsc.com/en/guides/onyx)、[死局](https://www.citadelsc.com/en/contested-zones/checkmate)、[轨道讣闻](https://www.citadelsc.com/en/contested-zones/orbituary)、[废墟](https://www.citadelsc.com/en/contested-zones/ruin)、[主管站](https://www.citadelsc.com/en/contested-zones/supervisor)。图示是星纬独立绘制的路线提示，不能推断实际房间大小和距离。
- **任务流程图**。7 组 24 张由星纬绘制的任务图按步骤和分支排列，图上间距不代表测量距离。核对了 [SCANZ · 奥里森](https://scanz.space/news/guides/guide-to-siege-of-orison)、[LimitLoot · 平台路线](https://limitloot.de/star-citizen/guides/siege-of-orison)、[SC Quick Guides · 轨道激光](https://scquickguides.com/guides/activities/hathor/)、[破碎站](https://scquickguides.com/guides/activities/rock-breaker/)、[SCANZ · 破碎站](https://scanz.space/news/guides/complete-guide-to-rock-breaker-cracker)、[Star Citizen Wiki · 执行机库](https://starcitizen.tools/Guide%3AExecutive_Hangars)、[Mike · 战术打击群](https://rmtv.uk/tsg)、[打击群资料](https://starcitizen.tools/Tactical_Strike_Groups)、[尼克斯公会板](https://starcitizenreferralcodes.com/star-citizen-5-0-guild-halls-contract-boards/)。向这些作者和维护者致谢。
- **合约参考**。感谢 [KitsuneTvT · KitsuneINT 中文图集](https://www.kitsuneint.com/guides)、[MrKraken × 星际报](https://www.bilibili.com/opus/1197102488905318408)、[Outfliers 围攻奥里森](https://www.outflierssc.com/mission-guides/4-10-siege-of-orison)、[Hathor 激光站](https://robertsspaceindustries.com/community-hub/post/hathor-laser-one-page-guide-V4mCVfAgVSXbc)、[CMDR Quattro 破碎站](https://citizen-starter-guide.com/rock-breaker-interactive-guide/)、[战术打击群](https://citizen-starter-guide.com/tactical-strike-groups-guide/)及 [CCU Ladder 争夺区](https://cculadder.com/guides/contested-zones-executive-hangar/)。具体资料、版本及跳转链接见[任务索引](MERIDIAN-1.2/app/src/renderer/v5/field-index.js)。跨版本路线请对照游戏内标牌。
- **船舱与炮位**。感谢 [CMDR Quattro · Citizen Starter Guide](https://citizen-starter-guide.com/star-citizen-ship-interiors/)、[Ship Deck Maps](https://sc-loadout-builder.pages.dev/deck-maps/?ship=rsi_galaxy)、[Loadout Builder](https://sc-loadout-builder.pages.dev/) 与[武器资料](https://citizen-starter-guide.com/star-citizen-ship-weapon-dps/)。用于核对舱段相对位置、楼层、挂点、尺寸、适配限制及理论伤害。星纬采用自己的简化示意和双语标注，仅保留所需的技术事实。原站图形、完整模型、源文件与原始数据库未随包发布。
- **数值交叉检查**。对照 [CCU Ladder](https://cculadder.com/loadouts/)、[EverArk 英仙座](https://everark-sc.com/zh-CN/ships/perseus)、[银河](https://everark-sc.com/zh-CN/ships/galaxy)、[RSI 英仙座问答](https://starcitizen.tools/Comm-Link%3AQ%26A_-_RSI_Perseus_-_2025-11-22) 和[北极星资料](https://media.robertsspaceindustries.com/9kbjk79zwgy37/source.pdf#page=5)。基准为 5.0.0-live.13468618，理论单炮峰值采用对应版本资料的口径。出厂装件、实际索赔后的装件及个别玩家换装可能不同。
- **年份与型号**。对照 [开发时间线](https://starcitizen.tools/Development_timeline#2026)、[5.0 版本说明](https://starcitizen.tools/Update%3AStar_Citizen_Alpha_5.0.0)、[SC Ship Timeline](https://scshiptimeline.space/timeline.html) 及 [Liberator](https://starcitizen.tools/Liberator)、[Hyun](https://starcitizen.tools/Hyun)、[Guardian MX](https://starcitizen.tools/Guardian_MX)、[Aurora Mk II](https://starcitizen.tools/Aurora_Mk_II) 等单舰词条。每艘的资料类别分列于[舰船清单](docs/VEHICLES.md)。

## 音效 / Audio

- [寒寒暮雪为霜](https://space.bilibili.com/8304222) 提供美玲·霍克（メイリン・ホーク）日语语音包。当前在本机尝鲜版核对伊森播报、应答和舰船导览。语音包的提供者与配音角色分开署名。
- [PinkNekoPunch](https://space.bilibili.com/28030578) 提供 11 条中文战机告警，涵盖雷达、导弹、近地和起落架等提示。

- A、D 沿用上游 Star Big Title 的合成提示音 `arrival.wav`，见其[第三方声明](star-big-title-0.3.0/THIRD_PARTY_NOTICES.txt)。
- 早期试听稿 B 地点大字以纸张掠过、短促机械音衔接出场。C 战术简报的打字颗粒跟随字幕出现顺序。长短版使用 [Mildly Useless](https://mildlyuseless.com/) 的 [UI Typing Tick](https://mildlyuseless.com/res/ui-typing-tick)、[Paper Swipe](https://mildlyuseless.com/res/foley-paper-swipe) 等八条 CC0 音源。原页、直链与校验值见 [素材表](tools/title-cc0.json)。混制脚本见 [render-title-sounds.py](tools/render-title-sounds.py)。
- 告警采用[实录节选](MERIDIAN-1.2/app/src/renderer/v5/warning-audio.js)，并独立标明来源。各片段只作游戏提示，分配给哪种情况由星纬决定，不代表某机型的原始告警含义。
  - 来袭、接近：[美国空军 F-16 座舱记录，1991-01-19](https://commons.wikimedia.org/wiki/File:USAF_F-16_dodging_6_Iraqi_SAM_launches_on_January_19,_1991.webm) 194.688 秒和 151.377 秒起。美国政府作品，公有领域。
  - 弹射提示：[美国海军 T-45C HUD 记录 210919-N-N0436-1001](https://commons.wikimedia.org/wiki/File:210919-N-N0436-1001_T-45C_Crash_HUD_Video.webm) 71.520 秒起，无人声片段。美国政府作品，公有领域。
  - 地形：[Airplane warning · OutofPhaze](https://freesound.org/people/OutofPhaze/sounds/412197/)，DHC-6 客机通话系统直录，6.04 秒起，CC0。
  - 系统故障：[General quarters](https://commons.wikimedia.org/wiki/File:General_quarters.ogg)，美国海军警铃节选，公有领域。
- [独立民航音频](MERIDIAN-1.2/app/src/renderer/v5/cabin-audio.js) 来自 [FlyByWire Simulations A32NX Wwise](https://github.com/flybywiresim/a32nx-wwise) 的 evachorncockpit.wav、pullup.wav、mastercaution.wav、masterwarning.wav。裁切、电平调整、单声道 16 kHz 转码，主告警按原录音连播三次。原文件与这些改编段均按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 署名、非商业性使用、相同方式共享。与星纬代码分别授权。没有空客或 FlyByWire 的授权背书。
- 旧 C 版的两个长短版本（02，保留于版本库）使用 [Anonimski · IBM M2](https://commons.wikimedia.org/wiki/File:IBM_M2_sound.ogg)（CC0）、[russiandoll · Computer keyboard](https://commons.wikimedia.org/wiki/File:Computer_keyboard.ogg)（公有领域）和 [Qvantor · Chisper](https://qvantor.itch.io/glitch-sfx-digital-glitches-stutters-errors-static)（CC0）。对录音做了截取、频率调整和分层混音。原始素材各自的[公有领域贡献条件](https://creativecommons.org/publicdomain/zero/1.0/)不因整合改变。
- The previous tactical cue layers trimmed keyboard recordings and short digital effects with EQ and timing changes. The source recordings remain CC0 or public domain. No recorded in-game soundtrack or movie audio is included.

## 空港和星图 / Spaceports and system view

- 0.6.4 航程图核对了 [StarCitizenWiki 星图位置表](https://github.com/StarCitizenWiki/scunpacked-data/blob/HEAD/starmap_positions.json)（文件标识 05cc0daf68fee186e0b0e05eb7abc6e6e6456195）和 [Citizen Starter Guide 的 5.0 星图](https://citizen-starter-guide.com/star-citizen-location-finder/)（[数据日期 2026-12-21](https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/manifest.json)）。按米取整更新尼克斯 I 与人民服务站德尔塔的位置，并将空间站归入尼克斯 I。尼克斯 II 和 III 仍保留原星图参考位置。

- [奥里森实机图](https://starcitizen.tools/File:Crusader-orison-spaceport-exterior-01.jpg) 和 [十八区实机图](https://starcitizen.tools/File:Arccorp-area18-spaceport-aerial01-3.5.jpg) 均为 Jonrellim 在 Star Citizen Wiki 发布的作品。星纬用这两张图作为漫创 Nano Banana 3 的对应参考，生成白底插画，再进行透明化、调色、景深分层和矢量环境合成。衍生插画 [orison.png](MERIDIAN-1.2/app/src/renderer/landmarks/orison.png) 与 [area18.png](MERIDIAN-1.2/app/src/renderer/landmarks/area18.png) 以 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。原作及游戏相关权利归相应权利人。
- Adapted from Jonrellim’s [Dunlow capture](https://starcitizen.tools/File:Crusader-orison-spaceport-exterior-01.jpg) and [Riker capture](https://starcitizen.tools/File:Arccorp-area18-spaceport-aerial01-3.5.jpg). The two adapted landmark images, including AI-assisted illustration, keying and colour changes, are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No endorsement is implied.
- 其他四处空港及站点、轨道激光平台和玛瑙设施均为手工编写的结构示意。对照 [MERIDIAN 城市图层](https://github.com/NoctiluxM5/MERIDIAN/blob/a7707513475bc91d6f108e1c8e92964504e0cf63/app/src/renderer/v5/horizon-sky.js) 的分层方式和 [作者演示](https://www.bilibili.com/video/BV1ZfUXzpEz4/)，没有搬用抵达动画。控制台动效参考 [Andrew H](https://www.andrewh.tv/cod-infinite-warfare/) 与 [Alasdair Willson](https://www.alasdairwillson.com/motion/call-of-duty-infinite-war) 公开的界面动效项目。各层自行绘制，未提取这些作品的音画素材。
- [逐个天体、地标和界面说明](docs/system-visual-audit.md) 列出使用的参考和待确认项。天体大小经过放大，纹理为程序生成。地标视差不用于判断航向、精确入口或降落位置。

## 货运配载 / Freight planning

- [SC Finder 铁甲](https://scblueprintfinder.duckdns.org/vehicles/drake-ironclad/)、[铁甲突袭](https://scblueprintfinder.duckdns.org/vehicles/drake-ironclad-assault/)、[SC Cargo](https://sc-cargo.space/)、[frosty024 货格手册](https://github.com/frosty024/Cargo_Grid_Reference_Guide)。本地使用独立货格的事实尺寸与相对位置。几何图、分区选择、排箱和余量算法由星纬实现。逐项来源、适用范围和冲突数据见 [货格核对表](docs/freight-grid-audit.md)。

## 公开版范围 / Distribution

源码构建不附带游戏原始厂徽包、个人日志、口令、二维码或签名私钥。发布签名公钥用于验证更新清单。默认构建生成文字标识。可从上游 MERIDIAN 源码包按校验值恢复 OFL 字体。Windows 发布包包含这些字体。Barlow、Inter、Manrope 字体各自的 OFL 文本在 [licenses](MERIDIAN-1.2/app/licenses) 中。星纬独立部分采用 [MITNC-1.0](LICENSE-Star-Latitude)，参照 [the-shop/mitnc](https://github.com/the-shop/mitnc)。边界详见 [许可索引](LICENSE)。

## 0.4.5 · Pilot 04d

[Quantum](https://github.com/Sammmy1036/Quantum/blob/main/game_bodies.json) · Sammy, Nyx I rotation and optional position refresh via public static data only. No connection to Quantum community services. [Terms](https://github.com/Sammmy1036/Quantum/blob/main/LICENSE.txt).

[CNB](https://cnb.cool/star-latitude/app) and [GH-Proxy](https://gh-proxy.com/) · optional download sources. Device verification fallback uses [Noble](https://github.com/paulmillr/noble-curves). See bundled licenses.

- Ironclad and Ironclad Assault. Independently drawn diagrams informed by Citizen Starter Guide https://citizen-starter-guide.com/star-citizen-ship-interiors/ and Star Citizen Wiki https://starcitizen.tools/Ironclad_Assault .
- Station icons. Locally drawn with references to https://starcitizen.tools/Seraphim_Station and https://robertsspaceindustries.com/roadmap/release-view/1502-Peoples-Service-Stations .

## 0.4.8 机内提示与标题声音 / Cockpit & title audio

本页记录 [新增音频](MERIDIAN-1.2/app/src/renderer/v5/flight-audio.js) 的出处。音源来自模拟器或录音作者，触发逻辑为星纬的游戏提示。空管批准与独立火警暂时只可试听。星纬的组件使用说明不限制以下原作者许可范围内的使用。

| 用途 | 作者和音源 | 处理与许可 |
|---|---|---|
| 下降率、拉起、接近、旅游船退出前奏、客舱、舱门、门锁和起落架提示 | [FlyByWire Simulations · A32NX Wwise](https://github.com/flybywiresim/a32nx-wwise/tree/b4c58ff3875ef00b61a680ccbb35acc4bcebc2ef/sound/Originals/SFX) 的 sinkrate、pullup、TrafficTraffic、apdisengage、cabincrewbell、cabincrewbell1、cabincrewbell3、2chimes | 节选、淡入淡出、调平及重采样。前奏重复一次，分别用作单音与双音广播、锁、耦合、垂直起降。原片段及改编音频均按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 提供。 |
| 近地未放起落架 | [FlightGear 737-800 / too-low-gear.wav](https://github.com/soitanen/737-800/blob/5faef486500aba227804b59b014faf9619e3a18d/Sounds/gpws/too-low-gear.wav) | 完整 GPWS 语句转为 16 kHz 单声道，消除直流、调整电平和首尾淡化。修改后音频沿用 [GPL v2](https://github.com/soitanen/737-800/blob/5faef486500aba227804b59b014faf9619e3a18d/LICENSE)。 |
| 近地未放起落架 · A32NX | [FlyByWire Simulations / A32NX Wwise](https://github.com/flybywiresim/a32nx-wwise/blob/b4c58ff3875ef00b61a680ccbb35acc4bcebc2ef/sound/Originals/SFX/too-low-gear.wav) | 合并双声道、转为 16 kHz、去直流、调平及首尾淡化。音频及改编沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。 |
| 近地未放起落架 · 777 | [Boeing-777-Flightgear / too-low-gear.wav](https://github.com/franck-vmd/Boeing-777-Flightgear/blob/cfa61378d1210a33e0520d4459d0baf1cf1511f5/777-VMD/Sounds/GPWS/too-low-gear.wav) | 转为 16 kHz 单声道、去直流、调平及首尾淡化。音频及改编沿用 [GPL v2](https://github.com/franck-vmd/Boeing-777-Flightgear/blob/cfa61378d1210a33e0520d4459d0baf1cf1511f5/LICENSE)。 |
| 起落架状态、本机英文提醒与疑似雷达锁定 | 离线生成的 Microsoft Zira Desktop 和 [Piper Joe 美式英语](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/joe/medium) | 固定短句，安装包只含处理后的波形。 |
| 运输机退出前奏 | [FlightGear 737-800 / Apdisco.wav](https://github.com/soitanen/737-800/blob/HEAD/Sounds/Apdisco.wav) | 取 0.02 至 3.62 秒，调整电平、淡入淡出和采样率。[GPL v2](https://github.com/soitanen/737-800) |
| 火警铃 | [Boeing-777-Flightgear / 777 fire test.wav](https://github.com/franck-vmd/Boeing-777-Flightgear/blob/HEAD/777-VMD/Sounds/777%20fire%20test.wav) | 取首 1.39 秒，去噪、淡入淡出、调平和重采样。[GPL v2](https://github.com/franck-vmd/Boeing-777-Flightgear) |
| 大型旗舰的三音广播 | [nachosose · Freesound 244583](https://freesound.org/people/nachosose/sounds/244583/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。实录分段取音、软化起音、余音去杂和淡出。 |

B、C 新旧款的颗粒及退出量子三声取自本项目大羽 Seed Audio 1.5 第二轮确认片段，按标题动画节奏分段、调平并淡入淡出。B 款在原重音之后接入。A 和 D 的来源沿用上方记录。原始航空录音的修改日期为 2026-12-24，压缩包内的 THIRD_PARTY_NOTICES.txt 包含相应音源的许可说明。

### 尼克斯战术打击群与站点视图

航线、舱门和兵力为星纬绘制的任务示意，不能代替本次合约、实地标志或实时雷达。章节依据 [任务记录](https://api.star-citizen.wiki/missions/tactical-strike-group-needed?version=4.8.1-LIVE.11952564)、[Citizen Starter Guide 的实拍及攻略](https://citizen-starter-guide.com/tactical-strike-groups-guide/)、[CCU Ladder](https://cculadder.com/guides/tactical-strike-group/) 与 [玩家实录](https://www.bilibili.com/video/BV1NJ9rBFEmN/)。各站外观参考 [Star Citizen Wiki](https://starcitizen.tools/Orbituary) 对应站点页面。图形与转场由星纬自行绘制。星球背景图片来源为 [RSI 旅行指南](https://robertsspaceindustries.com/en/comm-link/transmission/21475-Travelers-Guide-To-The-Galaxy-Nyx-I)。

## 0.4.9 Beta 2 · 资料与界面参考

- 感谢 [原子软糖At](https://www.bilibili.com/video/BV1J8QSBqEpy/) 的[玻璃效果示例](https://gitee.com/greyd097/yzrt/tree/master/)（GPL-2.0，视觉参考）和 [青音iin](https://www.bilibili.com/video/BV1bcUazkEgy/) 的 [Qyin Liquid Glass](https://github.com/Qyin24/qyin-liquid-glass/tree/cb2d2fd71c240a2d9c618d133fa09758c95f2398)（MIT，交互与动效思路）。本项目独立实现控制台，不将这两套示例当作发行依赖。
- 可选星球背景取自 [RSI · Traveler’s Guide to the Galaxy, Nyx I](https://robertsspaceindustries.com/en/comm-link/transmission/21475-Travelers-Guide-To-The-Galaxy-Nyx-I)。Windows 包中随附经校验的原版厂标。未包含厂标的源码构建可通过 `tools/prepare.py --maker-art <MERIDIAN厂标目录>` 导入匹配的文件。相关商标及美术权利归原权利人所有。
- 商店参考数据来自 [UEX Corp](https://uexcorp.space/) 的 [API 2.0](https://uexcorp.space/api/documentation/)。此独立玩家项目与 UEX 无隶属关系。感谢社区贡献者。报价以每条记录的时间为准，缺记录不代表不售卖。大宗商品附有记录库存时以 SCU 标示。离线重建可运行 `python tools/station-stock.py <JSON目录>`，目录中需要 terminals、vehicles_purchases_prices_all、vehicles_rentals_prices_all、commodities_prices_all、items_prices_all 五份同名 .json 快照。
- 外部货梯单独参考[斯坦顿玩家记录](https://www.reddit.com/r/starcitizen/comments/1tt1r6u/)和[派罗 SCANZ 跑货记录](https://scanz.space/news/guides/scanz-red-wind-rep-rookie-master)。并非所有站点都已验证，普通货梯、装卸终端与外部货梯不能混用。
- 战术打击群为玩家制作的流程示意，非实时战斗数据。使用项目创作者提供的英文录音和独立制作的应答音效。未附带游戏影片或官方音轨。

## 12 月 26 日告警试听确认

[FlyByWire A32NX Wwise 原始录音](https://github.com/flybywiresim/a32nx-wwise/tree/b4c58ff3875ef00b61a680ccbb35acc4bcebc2ef/sound/Originals/SFX) 中的 masterwarning、evachorncockpit、2chimes 用于 flight-chimes.cjs。节选、调平、淡入淡出、重采样，主警告重复两次，广播首尾各一组双铃。录音和改编段按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 提供。触发规则为游戏辅助提示，不代表真实飞机操作规范。本段只说明 flight-chimes.cjs 的三种提示。其他舰内警铃与配音见下文。

## 0.5.0 舰内警铃与配音 / Ship alarms and voices

下列五条警铃仅保留历史来源。0.7.0 安装包排除 A 至 E，旧设置自动改用航空双响或通用撤舰提示，玩家导入的音频保留。

Version 0.7.0 excludes alarm recordings A through E. Legacy selections use the aviation chime or general evacuation siren. Imported audio stays on the user's device.

舰内警铃 A 至 E 为剪辑后的游戏辅助提示。项目对录音做了截取、滤波、调平和循环衔接，D、E 另有变速。原始文件名、录音场景与片段起点如下，时间相对于各自来源。

| 选项 | 来源及说明 | 起点 |
| --- | --- | --- |
| A 低音总警铃 | `newgq1.wav`，AN/SIA-114B 通用警铃 | 0.59 秒 |
| B 福特号舱内脉冲 | `cvn78alarms.wav`，福特号 CVN-78 服役仪式警报测试 | 1.75 秒 |
| C 动力事故双音 | `cvn77alarms.wav`，乔治·H·W·布什号 CVN-77 服役仪式警报测试 | 21.38 秒 |
| D 飞行甲板缓扫 | `LPD27 flight crash.wav`，波特兰号 LPD-27 飞行事故警报 | 2.75 秒 |
| E 舰内电子短波 | 大羽本地音效库条目 25876，`M50 电子合成警报循环.mp3` | 0.13 秒 |

A 至 D 来自 [Police Interceptor 舰船警铃汇集页](https://www.policeinterceptor.com/navysounds.htm)。该页对公有领域的描述是站主的判断，未逐条列明录音的权利归属。E 的编号只用于追溯这次使用的素材。现有记录未能逐条确认 A 至 E 的软件再分发许可。上述来源说明不构成授权。星纬的代码许可不授予第三方录音的使用权。提取、改编或再次分发前，请自行向对应权利人核实使用范围。

另有通用撤离警报 `evac-general.wav`，节选自 [guitarguy1985 的 t128.wav，Freesound 51909](https://freesound.org/people/guitarguy1985/sounds/51909/)，来源标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。项目使用了为星纬生成的 AI 英文配音。伊森为虚构的舰载系统。游戏提示不代表实际应急程序。列明舰名、平台和设备仅为说明来源，不表示官方或相关机构为本项目背书。

The table identifies edited alarms A–D from Police Interceptor and E from the local Dayu sound library. The collector’s belief that the recordings are in the public domain and the local library ID do not establish permission to redistribute them. Redistribution rights for these five recordings have not been confirmed individually. The software license does not grant rights to third-party recordings. Check those rights before extracting, adapting or redistributing any of them. The separate general evacuation cue uses Freesound 51909 under CC0. Some English dialogue is AI-generated. Eason is fictional. No official endorsement is implied.

### 伊森 · 客户端玻璃提示

- 主程序液态玻璃用 A 组「轻柔双音」。`glass-wake.wav` 和 `glass-timeout.wav` 采用 Freesound 上 deadrobotmusic 的 [Notification Sound 2](https://freesound.org/people/deadrobotmusic/sounds/750608/) 和 [Notification Sound 1](https://freesound.org/people/deadrobotmusic/sounds/750607/)，以及 paep3nguin 的 [beep_down.wav](https://freesound.org/people/paep3nguin/sounds/388047/)。三份来源页均标明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，核对日期 2026-12-27。取短段混合与调整响度后转为 16 kHz 单声道。飞船原应答保留。
