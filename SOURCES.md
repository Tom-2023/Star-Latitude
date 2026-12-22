# 来源与许可 / Sources and notices

星纬是面向玩家的免费社区项目。这里区分直接使用的代码和数据、用于核对的资料及仅供参考的实拍。引用链接不代表作者授权转载视频、图片或游戏资产。各上游的声明和许可保留在相应目录中。星纬的问题请在[本项目](https://github.com/Tom-2023/Star-Latitude/issues)反馈。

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

## 公开版范围 / Distribution

本仓库未附带游戏商标图、厂商白色标志、商业音频、画面、个人日志、口令、二维码或签名材料。默认构建只生成文字标识。可选的原版提示音及字体只能从本地提供的上游包按已知校验值恢复。Barlow、Inter、Manrope 字体各自的 OFL 文本在 [licenses](MERIDIAN-1.2/app/licenses) 中。星纬独立部分采用 [MITNC-1.0](LICENSE-Star-Latitude)，参照 [the-shop/mitnc](https://github.com/the-shop/mitnc)。边界详见 [许可索引](LICENSE)。