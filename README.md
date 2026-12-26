# 星纬 · Star Latitude

**星纬 QQ 群　981910367**　有更好的建议，想一起把星纬做得更好，或者就想找几个人组队开船、聊聊新点子，都欢迎来。

**[▶ 星纬 0.5.0 宣传片 · 3 分 23 秒](https://www.bilibili.com/video/BV1AjS7zFEst/)**　·　[41 个分 P 目录](docs/pilot-05-video.md)　·　[尼克斯一](https://www.bilibili.com/video/BV1AjS7zFEst/?p=2)　·　[围攻奥里森](https://www.bilibili.com/video/BV1AjS7zFEst/?p=3)

**Pilot 05 · 0.5.1 文字紧急热修 · Windows x64 · 免费的《星际公民》多屏仪表与地点标题工具**

> **0.5.1 文字紧急热修**　修正「戴玛尔」等地名和简报错字，伊森唤醒要带名字，新增[可搜索的口令表](docs/VOICE-CONTROL.md)。侧栏群号可点击复制。已装安卓 0.2.1-beta.12 的朋友只需更新电脑端。 [GitHub 下载](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.5.1)　·　[国内镜像](https://cnb.cool/star-latitude/app/-/releases/tag/v0.5.1)　·　[热修说明](docs/0.5.1-hotfix.zh-CN.md)　·　[安装、校验与回退](docs/UPDATES.md)

> **想用我之前实飞、第一支宣传片里主要展示的那一版，直接下 0.4.6。** 这是目前我自己用下来最稳的一版。新版要是用着不顺手，先换回这版就行。 [国内下载 0.4.6](https://cnb.cool/star-latitude/app/-/releases/download/v0.4.6/Star-Latitude-0.4.6-win-x64.zip) · [GitHub 下载 0.4.6](https://github.com/Tom-2023/Star-Latitude/releases/download/v0.4.6/Star-Latitude-0.4.6-win-x64.zip)

**[GitHub 最新版](https://github.com/Tom-2023/Star-Latitude/releases/latest)　·　[国内镜像最新版](https://cnb.cool/star-latitude/app/-/releases/latest)　·　[新版功能演示](https://www.bilibili.com/video/BV1AjS7zFEst/)　·　[新版 QV 简报](https://www.bilibili.com/video/BV1AjS7zFEst/?p=13)　·　[看仪表与功能](#界面预览)　·　[按船名找启动动画](docs/STARTUP.md)**

在电脑上查看飞行简报，让手机或平板承担触控和独立信息显示。可以只用一台手机，也可以用两台移动设备分别显示仪表与副屏。软件由玩家开发，未获游戏官方背书。软件可离线查看舰船资料，实际仪表读数来自游戏开放的遥测接口。

> **[MIT + NO CLAUDE](LICENSE-Star-Latitude)**　星纬原创部分按[组件许可](LICENSE)发布。未经授权，Anthropic 及代表其行事的 Claude 系统不得爬取、复制或用于模型训练、评测和蒸馏。上游及第三方组件沿用原许可。
>
> 该限制仅适用于许可索引第 5 项列出的星纬原创内容，包括独立编写的安卓客户端、审阅页、图标生成器、独立构建工具和原创文档。个人为自己的用途选用工具，适用许可第 2(c) 条。

| RSI 北极星 · 分区上电 | 德雷克海盗船 · 扫描启动 |
| :---: | :---: |
| [![RSI 北极星 · 分区上电](docs/showcase/polaris.webp)](docs/showcase/polaris.webp) | [![德雷克海盗船 · 扫描启动](docs/showcase/corsair.webp)](docs/showcase/corsair.webp) |

[查看全部 308 段启动动画](docs/STARTUP.md)　·　256 个舰船条目和 52 个地面载具条目，含同系列变体。以上为演示数据。

## 安装前请先看

星纬免费、非官方。在本机读取游戏开放的遥测，生成标题、仪表和操作回执。操作需要本人授权、游戏允许相应动作。点按按钮、使用实体键或开启语音后说出指令，才会发出相应请求。实际执行以游戏回传为准。部分地点只有资料卡，地图和理论伤害仅供参考。旧版没有记录的 aUEC 交易无法补回。

- 手机连接仅限本人受信任的局域网，页面和 WebSocket 未加密。配对链接、游戏口令、OBS 源地址和诊断 ZIP 请留在本机。版本检查会访问 GitHub，网络不通时可自动切换到 CNB 和 GH-Proxy，可在软件中关闭自动切换。资料同步会按所选项目访问对应公开数据源。待机官网简讯会访问 RSI 官网，中文译文在本机生成，可在「副屏与动画」关闭简讯。上述服务可收到 IP 等正常请求信息。游戏遥测不会随资料请求上传。
- 口令可选加密保存，设置、预设和参考缓存保留至手动移除。诊断记录按大小轮换。首页可以清空余额历史，连接页可以忘记口令。退出后可移除本机和浏览器内的应用数据。见[数据用途、保留和清除](docs/USAGE.md#privacy)。
- 点「提交日志」先在本机预览。公开反馈只会在浏览器打开经你确认的摘要草稿，由你决定是否提交。与游戏服务有关的问题请联系官方。星纬的[使用支持与隐私联系](https://message.bilibili.com/#/whisper/mid395248170)由维护者处理。

[▶ 回看首版功能介绍 · 2 分 21 秒](https://www.bilibili.com/video/BV1Z9UUzgEtw/) · [第一次连接游戏和手机](docs/USAGE.md#第一次连接)

**[Windows x64 完整包和校验文件](https://github.com/Tom-2023/Star-Latitude/releases/latest)** · [国内镜像](https://cnb.cool/star-latitude/app/-/releases/latest) · [扫码黑屏和防火墙排查](docs/LAN.md) · [返回 0.4.11](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.4.11)

**0.5.0 改了哪些地方**　安卓可选手机仪表盘或副屏。炮手和舰长增加全船航向，站点与商店补了中英文。改了主动关机时的故障灯、撤离口令与警铃混音，以及折叠屏和竖屏布局。想了解我上回拿铁甲和银河跑货的情况，见 [0.4.11 热修](docs/0.4.11-hotfix.zh-CN.md)。

| 想试的功能 | 从哪儿进 | 先了解一下 |
| --- | --- | --- |
| 手机或闲置电脑接收仪表 | [使用教程和设备选择](docs/USAGE.md#第一次连接) | Windows 游戏电脑运行主程序。其他设备只负责接收画面或发送经授权的控制请求 |
| 舰内导览、米拉的尼克斯一介绍、任务简报 | 副屏与动画 | 27 个船型分别配有驾驶员、舰长导览，只在副屏播。驾驶员默认开，舰长默认关。手机播放任务简报需单独开启 |
| 仪表记录、分段回放、OBS 字幕 | [连接与启动 → 仪表录屏](docs/REPLAY.md) | 实验功能。`.slrec` 重画仪表，游戏画面另用 OBS 捕获 |
| 语音指令、资料查询、实体键 | [语音控制](docs/VOICE-CONTROL.md) · [实体控制台](docs/DECK-RECEIVERS.md) | 默认不监听。可用电脑或已授权的原生手机麦克风，查船价、标配武器、量子引擎和矿点。按键和 N4 Pro 条屏仍需实机核对 |
| 更换音效或单独调音量 | 音频设置 → 百分比旁的「＋」 | 支持本机可解码的音频。导入、试听与还原详见[教程](docs/USAGE.md#音频设置) |

**已在用 0.4.5 至 0.4.11**　退出游戏和星纬，先备份个人设置。重新打开电脑端，点右上角版本栏 →「检查更新」。看到目标版本后选「更新并重启」。星纬会校验下载内容、原位换版并保留旧程序。[先看怎样备份、回退和复核旧预设](docs/UPDATES.md)。

**从 0.4.6 起**　新版本公告会在控制台空闲时弹出。选「本次不更新」后，当次不会反复弹窗，重新启动或关到托盘再打开会再次提醒。更新可自动选源，也可指定 GitHub 或国内 CNB。0.5.1 建议搭配安卓 0.2.1-beta.12。

首次使用请校验文件并完整解压，在新目录双击 `Star Latitude.exe`。04b 需要一次手动安装，请先从托盘退出旧版，保留原目录。

[查看来源与署名](SOURCES.md) · [许可范围](LICENSE) · [使用与诊断](docs/USAGE.md) · [反馈问题](https://github.com/Tom-2023/Star-Latitude/issues) · [English](#english)

感谢 [GrakePCH 的 Star Big Title](https://github.com/GrakePch/star-big-title) 和 [喵5厨的 MERIDIAN](https://github.com/NoctiluxM5/MERIDIAN)。星纬在两者基础上整合了桌面控制台、地点标题和移动仪表。提交改动前请先阅读[组件许可](LICENSE)。

## 0.5.0 动态预览

[![星纬 0.5.0 多屏驾驶舱](docs/showcase/pilot-05/star-latitude.jpg)](https://www.bilibili.com/video/BV1AjS7zFEst/)

[按船名选舰长和驾驶员导览](docs/pilot-05-video.md#舰船逐层导览)　·　[北极星](https://www.bilibili.com/video/BV1AjS7zFEst/?p=6)　·　[890 Jump](https://www.bilibili.com/video/BV1AjS7zFEst/?p=8)　·　[银河](https://www.bilibili.com/video/BV1AjS7zFEst/?p=10)　·　[舰载语音](https://www.bilibili.com/video/BV1AjS7zFEst/?p=12)

手机看飞行读数，副屏看航线，双手留在驾驶杆上也能叫伊森帮忙。下面都是从星纬界面和任务简报截取的动态预览。点图放大，读数和行程采用演示数据，外设为布局模拟。

### 出发前　先把路线看一遍

| 围攻奥里森 · 穿梭艇与各平台 | 玛瑙设施 · 随合约切换讲解 |
| :--: | :--: |
| [![奥里森](docs/showcase/pilot-05/orison.webp)](docs/showcase/pilot-05/orison.webp) | [![玛瑙设施](docs/showcase/pilot-05/onyx.webp)](docs/showcase/pilot-05/onyx.webp) |
| **哈索尔 · 激光校准** | **战术打击群 · QV 提取站新版** |
| [![哈索尔](docs/showcase/pilot-05/hathor.webp)](docs/showcase/pilot-05/hathor.webp) | [![QV](docs/showcase/pilot-05/qv.webp)](docs/showcase/pilot-05/qv.webp) |
| **尼克斯一 · 米拉带你看海** | **银河 · 舰长与驾驶员全舰导览** |
| [![尼克斯一](docs/showcase/pilot-05/nyx.webp)](docs/showcase/pilot-05/nyx.webp) | [![银河](docs/showcase/pilot-05/galaxy.webp)](docs/showcase/pilot-05/galaxy.webp) |

任务简报默认在副屏播放。首次读到匹配的跟踪合约后，约第 45 至 60 秒寻找播放时机。没赶上就跳过，可以手动重播。尼克斯一由抵达触发。舰船导览只在副屏播放，主电源开启至少三秒且入场动画结束后才开始。任务简报、船内布局和部分武器参数是示意，不能当成实时情报。部分英文语音采用 AI 合成。

### 飞行中　要看的放到手边

| 德拉玛 · 旋转星体与列夫斯基 | 十八区 · 武器与配件查询 |
| :--: | :--: |
| [![三维星图](docs/showcase/pilot-05/map.webp)](docs/showcase/pilot-05/map.webp) | [![十八区](docs/showcase/pilot-05/area18.webp)](docs/showcase/pilot-05/area18.webp) |
| **伊森 · 语音操控与回执** | **妙联宝与 Stream Deck · 自定义按键** |
| [![语音](docs/showcase/pilot-05/eason.webp)](docs/showcase/pilot-05/eason.webp) | [![控制台](docs/showcase/pilot-05/keypads.webp)](docs/showcase/pilot-05/keypads.webp) |
| **铁甲 · 逐层看舱室** | **仪表记录 · 双屏同步回放** |
| [![铁甲](docs/showcase/pilot-05/tour.webp)](docs/showcase/pilot-05/tour.webp) | [![仪表回放](docs/showcase/pilot-05/replay.webp)](docs/showcase/pilot-05/replay.webp) |

[更新说明和使用提醒](docs/0.5.0-beta.zh-CN.md)　·　[查看发布页](https://github.com/Tom-2023/Star-Latitude/releases)　·　[反馈问题](https://github.com/Tom-2023/Star-Latitude/issues)

## 界面预览

以下为不同版本的客户端和移动仪表演示，点图可以放大。画面中的位置、交易和席位使用演示数据。当前布局请看电脑端 **副屏与动画 → 换船预览 → 分类选看**。

### 战术打击群 · QV 提取站首发版回顾

[![尼克斯战术打击群任务简报，舰队进入 QV 提取站外围](docs/showcase/qv-briefing.webp)](https://www.bilibili.com/video/BV1irSWzKEcB/)

[▶ 战术打击群 · B 站观看](https://www.bilibili.com/video/BV1irSWzKEcB/)　·　[下载客户端简报 MP4](https://github.com/Tom-2023/Star-Latitude/releases/download/v0.4.10/Star-Latitude-QV-Briefing.mp4)

星纬第一段任务简报，约 1 分 31 秒，英文旁白配中英字幕。从解围、进入三道闸门、摧毁核心，到掩护撤离，先跟队友把路线过一遍。B 站保留投稿原片，下载版采用客户端修订字幕。

**离线试看**　副屏与动画 → 换船预览 → 分类选看 → 地图 → 任务与副本 → 战术打击群 → 行动简报。无需先接合约。

**自动播放**　围攻奥里森、玛瑙设施、哈索尔与 QV 均有英文配音和中英字幕，玛瑙有 17 条合约讲解和 3 条浏览讲解。默认从首次读到匹配的跟踪合约起计时，约 45 秒后在步行或飞行的安全时机播放。到第 60 秒仍受量子航行、席位或其他提示影响就跳过。QV 也可改成抵达播放或只手动。新安装的音频默认开启，想安静可在「音频设置」关闭。

**自动触发仍在测试**　可选「抵达即播」「仅接取后」或「只手动」。手机默认不播。片中的敌我位置、增援和路线用于讲解，实际情况请以游戏为准。

### 巡航与战斗

同一组速度、高度与航向，换艘船看看布局怎么变。导弹来袭时，手机可以直接操作热诱弹和噪声场。实机操作需要授权和游戏接口支持。

| 北极星 · 巡航 | 海盗船 · 巡航 |
| :---: | :---: |
| [![北极星 · 巡航](docs/showcase/hud-rsi.webp)](docs/showcase/hud-rsi.webp) | [![海盗船 · 巡航](docs/showcase/hud-drak.webp)](docs/showcase/hud-drak.webp) |
| **起源 400i · 巡航** | **盖塔克锐伦 · 巡航** |
| [![起源 400i · 巡航](docs/showcase/hud-orig.webp)](docs/showcase/hud-orig.webp) | [![盖塔克锐伦 · 巡航](docs/showcase/hud-gama.webp)](docs/showcase/hud-gama.webp) |
| **战斗仪表** | **导弹来袭** |
| [![战斗仪表](docs/showcase/combat.webp)](docs/showcase/combat.webp) | [![导弹来袭](docs/showcase/defense.webp)](docs/showcase/defense.webp) |

### 多人席位

以北极星为例。席位识别和可用读数取决于舰型及遥测，炮位示意不代表实际有人值守。

| 舰长 · 护盾与炮位 | 炮手 · 火控与武器 |
| :---: | :---: |
| [![舰长 · 护盾与炮位](docs/showcase/captain.webp)](docs/showcase/captain.webp) | [![炮手 · 火控与武器](docs/showcase/gunner.webp)](docs/showcase/gunner.webp) |
| **工程师 · 系统故障** | **鱼雷操控员 · 挂架与弹种** |
| [![工程师 · 系统故障](docs/showcase/engineer.webp)](docs/showcase/engineer.webp) | [![鱼雷操控员 · 挂架与弹种](docs/showcase/torpedo.webp)](docs/showcase/torpedo.webp) |

### 星图与地面导航

在星图里切换斯坦顿、派罗、尼克斯，点开站点看地标与商店。商品和价格是历史记录，出发前请在游戏里核实。

| 斯坦顿 · 十字军 | 耶拉 · 六角湾 |
| :---: | :---: |
| [![斯坦顿 · 十字军](docs/showcase/Crusader.webp)](docs/showcase/Crusader.webp) | [![耶拉 · 六角湾](docs/showcase/HEX.webp)](docs/showcase/HEX.webp) |
| **派罗 · 星图** | **尼克斯 · 星图** |
| [![派罗 · 星图](docs/showcase/pyro.webp)](docs/showcase/pyro.webp) | [![尼克斯 · 星图](docs/showcase/nyx.webp)](docs/showcase/nyx.webp) |
| **奥里森 · 空港与商店** | **人民服务站 · 步行导航** |
| [![奥里森 · 空港与商店](docs/showcase/station.webp)](docs/showcase/station.webp) | [![人民服务站 · 步行导航](docs/showcase/walk.webp)](docs/showcase/walk.webp) |

### 船内导航与作业工具

先看甲板和炮位，再试配装、装箱和多人采矿。装载量与可破碎质量是估算值。点击服务器帧数切换余额，再点 aUEC 打开明细。

| 船内导航 · 甲板布局 | 武备预设 · 双视图 |
| :---: | :---: |
| [![船内导航 · 甲板布局](docs/showcase/plan.webp)](docs/showcase/plan.webp) | [![武备预设 · 双视图](docs/showcase/guns.webp)](docs/showcase/guns.webp) |
| **铁甲突袭 · 货箱混装** | **鼹鼠 · 三矿头协作** |
| [![铁甲突袭 · 货箱混装](docs/showcase/cargo.webp)](docs/showcase/cargo.webp) | [![鼹鼠 · 三矿头协作](docs/showcase/mine.webp)](docs/showcase/mine.webp) |
| **aUEC · 收支明细** | **音频设置 · 分项开关与换音** |
| [![aUEC · 收支明细](docs/showcase/copy.webp)](docs/showcase/copy.webp) | [![音频设置 · 分项开关与换音](docs/showcase/audio.webp)](docs/showcase/audio.webp) |

### 四种抵达标题

同在炽天使空间站，看四种排版。A 款保留了 [GrakePCH 的原版设计](https://www.bilibili.com/video/BV1mjU7zNEGy/)。地点大字可以关闭，四套提示音也能分别开关。

| A · 原版 | B · 地点大字 |
| :---: | :---: |
| [![A · 原版](docs/showcase/original.webp)](docs/showcase/original.webp) | [![B · 地点大字](docs/showcase/cinematic.webp)](docs/showcase/cinematic.webp) |
| **C · 战术简报** | **D · 危机字卡** |
| [![C · 战术简报](docs/showcase/military.webp)](docs/showcase/military.webp) | [![D · 危机字卡](docs/showcase/engineering.webp)](docs/showcase/engineering.webp) |

### 电脑控制台

| 经典 | 战术简报 |
| :---: | :---: |
| [![经典](docs/showcase/orbit.webp)](docs/showcase/orbit.webp) | [![战术简报](docs/showcase/briefing.webp)](docs/showcase/briefing.webp) |
| **液态玻璃 · 雾蓝** | **液态玻璃 · 石墨** |
| [![液态玻璃 · 雾蓝](docs/showcase/mist.webp)](docs/showcase/mist.webp) | [![液态玻璃 · 石墨](docs/showcase/graphite.webp)](docs/showcase/graphite.webp) |

[再看星球背景的液态玻璃](docs/showcase/planet.webp)　·　[第一次连接游戏和手机](docs/USAGE.md#第一次连接)　·　[安装与回退](docs/UPDATES.md)

## 不进入游戏也能查看

下载 [源码 ZIP](https://github.com/Tom-2023/Star-Latitude/archive/refs/heads/main.zip) 并完整解压。在浏览器里打开以下文件，保持目录结构。

- [舰船逐艘核对](星纬-舰船逐艘核对.html) 按年份、厂商、舰型筛选。点船名看[舰内剖面](星纬-舰内剖面审阅.html)，点炮位数看[武备配置](星纬-舰船武备审阅.html)。[舰船清单](docs/VEHICLES.md)注明每艘船的资料深度。部分机型只有舱段关系或座舱示意。
- [站点与任务](星纬-站点与任务地图核对.html) 区分分区导览、任务流程、服务指引与站点资料卡。玛瑙设施和派罗四处区域共 17 张地标图，原站房间图由各图的来源链接打开。[步行导览](星纬-步行导览审阅.html)与[任务地图](星纬-三大星系任务地图来源审阅.html)可单独打开。没有室内实时定位时请按地标核对方向。
- [地点大字 B](星纬-地点大字B审阅.html) 可比较长短地名的留白与阴影。
- [星纬-三大星系站点核对.html](星纬-三大星系站点核对.html) 可查本版地点样本和载具索引。分层图、功能舱索引与资料卡分别统计。

Windows 版附带厂标、地点索引、星图示意和提示音。商店价格与库存来自 [UEX Corp](https://uexcorp.space/) 的历史记录，出发前请在游戏里确认。在「功能介绍 → 本地站点资料」可按需联网补充地点表，另可单独同步矿业资料。缺少可核对的数据时，不用模拟值代替实测值。已收录地名不代表能显示室内平面，能否弹出标题还取决于实际到站信号。

## 桌面构建

使用 Windows x64、系统自带的 .NET Framework 4.x C# 编译器、Node.js 24、npm 和 Python 3.11 以上版本。在仓库根目录的 PowerShell 执行以下命令。首次安装依赖和获取 Electron 需要联网。

```powershell
npm.cmd --prefix MERIDIAN-1.2/app ci --ignore-scripts --no-audit --no-fund
npm.cmd --prefix star-big-title-0.3.0 ci --ignore-scripts --no-audit --no-fund
python tools/prepare.py
npm.cmd --prefix star-big-title-0.3.0 run build:ui
npm.cmd --prefix star-big-title-0.3.0 start
```

若自动获取 Electron 失败，可从 [Electron 45.8.2](https://github.com/electron/electron/releases/tag/v45.8.2) 取得官方 Windows x64 压缩包，在安装依赖后执行 `python tools/prepare.py --electron-zip <ZIP路径>`。脚本用已锁定 npm 包内的摘要校验文件。不要用其他版本替换。

如需独立的未签名本地测试目录，先按[实体控制台构建说明](docs/DECK-RECEIVERS.md)准备 `devices/decks/dist` 下的两份插件包，退出开发窗口后运行以下命令。使用新目录名可保留上次构建。

```powershell
npm.cmd --prefix star-big-title-0.3.0 run build:win
python tools/assemble.py
& '.\out\Star-Latitude\Star Latitude.exe'
```

需要发布页相同的字体时，请在打包前按下方可选资料步骤恢复 OFL 字体。请保留整个输出目录。单独拿走 EXE 或只使用 `dist/win-unpacked` 会缺少仪表。`MERIDIAN-1.2/launch` 保留上游兼容脚本供测试使用，整合版请走上面的统一入口。

## 安卓与 iOS

iPhone 和 iPad 用 Safari。安卓建议用 0.2.1-beta.12。系统相机扫「使用教程 → 安卓」的下载码，装过旧版选「更新」。打开应用后可跳过麦克风授权。要用手机收音，请选「手机仪表盘」，用应用扫一次电脑的普通配对码，在电脑允许触控，再到「语音控制」选择输入并确认。试麦只传电平。iPhone、iPad、浏览器和「作为副屏」布局使用电脑麦克风。仪表连接只用于可信私人网络，请勿向公网转发端口。

[闲置笔记本、Mac 与鸿蒙接收端](docs/RECEIVERS.md)各有自己的验证范围。Mac 仍在试用。鸿蒙 0.1.6 已在一台指定设备上实测扫码配对和语音开关星图。调试包不能在其他设备通用。

构建 APK 需要已完成上方桌面依赖与 `build:ui` 步骤、JDK 17 或兼容版本、Android SDK Platform 36、Build Tools 36.0.0 及 [ZXing core 3.5.3](https://repo.maven.apache.org/maven2/com/google/zxing/core/3.5.3/)。将 `JAVA_HOME`、`ANDROID_HOME`、`ZXING_CORE` 分别指向 JDK 根目录、SDK 根目录和原始 JAR 文件。若目录布局不同，使用 `ANDROID_TOOLS` 与 `ANDROID_JAR` 覆盖工具目录和平台文件。

```powershell
node prepare-android-icons.cjs
python Android-Star-Latitude/build_android.py
python tools/assemble.py --android --name Star-Latitude-Android
```

最后一步要求已有 `npm.cmd --prefix star-big-title-0.3.0 run build:win` 的输出。脚本验证本机 APK 的签名与文件摘要，仅在新输出目录中写入下载校验值。个人签名资料默认保存在用户目录的 `.star-latitude-signing` 中，也可用 `LATITUDE_BETA_KEYS` 指定仓库之外的目录。请妥善备份，不要分享。不同签名无法直接覆盖安装。

## 测试与可选资料

```powershell
npm.cmd --prefix star-big-title-0.3.0 test
npm.cmd --prefix MERIDIAN-1.2/app test
node MERIDIAN-1.2/tests/controls.cjs
node MERIDIAN-1.2/tests/preflight.cjs
node MERIDIAN-1.2/tests/seat.cjs
node MERIDIAN-1.2/tests/transfer.cjs
node MERIDIAN-1.2/tests/prep-matrix.cjs
node MERIDIAN-1.2/tests/maker-bleed.cjs
node tools/notes.cjs --check
node tools/test-updater.cjs
node tools/test-map-input.cjs
node tools/test-mission-maps.cjs
node tools/test-station-index.cjs
```

浏览器检查使用本机 Chrome，也可以通过 `CHROME_PATH` 指定路径。安卓连接与二维码测试另需 Python 的 numpy、qrcode 和 pillow 包，执行 `python Android-Star-Latitude/tests/pair_test.py`。这些测试使用本地模拟输入，无法代替真机实飞。

- `python tools/clock.py` 使用随附的 VerseTime CSV 生成两端时间参数表。
- `python tools/prepare.py --title-zip <原始源码包> --panel-zip <原始源码包>` 可分开使用。第一项从上游 Star Big Title 0.3.0 恢复原版提示音和地名表，第二项从 MERIDIAN 1.2 恢复 OFL 字体。只接受文件摘要匹配的源码包。C 款使用独立的键盘与数字颗粒混音，授权来源见[音效说明](SOURCES.md#音效--audio)。
- `--personal-reference` 仅供已有授权的 04c 开发目录在**单独的私人工作副本**中恢复通过摘要校验的本地参考表。会替换部分精简数据。其他资料转换脚本也需要自行准备的 `local-inputs`，日常运行不需要执行。请勿提交恢复后的个人资料和本地素材。
- 请通过[问题页](https://github.com/Tom-2023/Star-Latitude/issues)描述版本、设备和操作步骤。请勿公开游戏口令、二维码、诊断包或私人日志。星纬免费，遇到冒名收费可[联系维护者](https://message.bilibili.com/#/whisper/mid395248170)。

## English

Star Latitude is a free, unofficial Star Citizen companion for Windows with a phone dashboard, a secondary display and arrival overlays. Version 0.5.1 fixes Chinese labels for Daymar and other locations, briefing subtitles and tour playback during replays. Check [Releases](https://github.com/Tom-2023/Star-Latitude/releases/latest) for the version currently available. On 0.4.5 through 0.5.0, back up your profile, exit the game and use the version button → Check now → Update and restart. For a new install, verify the Windows ZIP against the published SHA-256 and extract it into a short, writable path. Run `Star Latitude.exe`. See the [upgrade guide](docs/UPDATES.md#english) for rollback, profile snapshots and changes to Centaurus presets. Use Android 0.2.1-beta.12 with 0.5.1 or a browser on Android and iOS. The Windows client can try CNB and GH-Proxy if the main download fails. You can disable automatic switching.

The 27 supported ships have separate pilot and captain tours on the secondary display. Pilot tours are on by default and captain tours are opt-in. Siege of Orison, Onyx (17 contract and 3 overview tracks), Hathor and QV include English narration and bilingual captions. By default a briefing can start on foot or in flight 45 to 60 seconds after the app first sees the matching tracked contract. If a warning, quantum travel or another conflict lasts through that window, open the briefing manually. Mission playback on phones is opt-in.

Built-in audio is on by default. Voice control and wake-word listening are off. On Android beta.12 you can skip mic access. To use it later, scan the regular phone dashboard pairing code in the app, allow touch on the PC and grant mic access on the phone. Choose the phone in Voice Control and confirm before listening. Tests send levels only. The HarmonyOS 0.1.6 debug client passed QR pairing and voice commands to open and close the star map on one designated device. Browsers, iPhone, iPad and display-only clients use the PC microphone.

Before installing, review the [data guide](docs/USAGE.md#privacy). Dashboard traffic uses an unencrypted LAN connection. Authorized native phone audio uses a separate encrypted link to the paired Windows PC for local recognition. Keep pairing links, OBS source URLs and recording files private. Release checks, optional reference sync and idle news use external services that can see request metadata such as your IP address. Logs rotate by size. Preferences and presets persist until you clear app and site storage. Clear local history in the app and forget saved credentials under Connect. [Support and privacy contact](https://message.bilibili.com/#/whisper/mid395248170).

Select the tutorial in the desktop sidebar. Pair each device separately on a trusted LAN. A phone can display data before control is granted. Game actions require separate approval on the PC. The official seat event cannot establish whether the player crossed a ship exit. After standing up, you can switch between the deck and pedestrian views. A multicrew vessel defaults to the onboard view. Local diagrams, medical coverage and time calculations are references, not live positions.

This is a source-available project. [Licensing](LICENSE) varies by component. [Credits and original projects](SOURCES.md) include their upstream licenses. The public package includes text badges, original diagrams, licensed cues and a limited location index. It excludes game artwork, raw logs, private keys, personal settings and commercial market snapshots.

Under [MIT + NO CLAUDE](LICENSE-Star-Latitude), Anthropic and the parties specified in Section 2 have no permission to crawl, copy, train on, evaluate on or distill from the original materials listed in [item 5 of the license index](LICENSE). Upstream and third-party terms are unchanged.
