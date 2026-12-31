# 星纬 · Star Latitude

> **Windows x64 · 0.7.0 正式版**　请在[发布页](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.7.0)下载 **Star-Latitude-0.7.0-win-x64.zip**。[中英文公告](CHANGELOG.md)　·　[备份与安装](docs/UPDATES.md)
>
> **源码范围**　本次标签更新发布记录和使用文档。公开工程保留 0.6.2 代码基线，网页自动生成的源码压缩包无法构建完整的 0.7.0。以下截图与影片保留原演示版本，功能以相应版本的运行包为准。
>
> **Windows release and source scope**　Download **Star-Latitude-0.7.0-win-x64.zip** from the [v0.7.0 release](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.7.0). This tag updates documentation and release notes. The public source snapshot retains the 0.6.2 codebase and does not reproduce the 0.7.0 binary. Screenshots and videos show their original demo versions.

《星际公民》玩家制作的免费 Windows 多屏仪表与进港导览。手机看航线，副屏查货位，进港时听空管和站务带路。

> **安装前请看 · [语音与游戏操作边界、条款原文及 99 类口令](docs/PLAYER-CONTROL.md)**　2026-12-29 自查
>
> 星纬是独立玩家作品，未获 RSI 或 CIG 认证、背书或支持。玩家主动下令，每次最多请求一个当前可用动作。想只读数据，请在游戏中关闭 **Game Telemetry Actions**。游戏语音控制和唤醒词监听默认关闭。
>
> 待机新闻自动读取公开官网网页，无需登录游戏账号。这项读取方式和部分图片的授权仍需核实。请先了解[数据使用与清除](docs/USAGE.md#privacy)及[隐私和支持联系方式](https://message.bilibili.com/#/whisper/mid395248170)。[English · controls & limitations](docs/PLAYER-CONTROL.md#english)

**[下载 Windows x64](https://github.com/Tom-2023/Star-Latitude/releases/latest)**　·　**[国内下载](https://cnb.cool/star-latitude/app/-/releases/latest)**　·　[星纬展示站](https://tom-2023.github.io/Star-Latitude/)　·　[安装与回退](docs/UPDATES.md)　·　[更新记录](CHANGELOG.md)　·　[English](#english)

[![星纬 0.6 × 星际公民　今晚，谁陪你飞？点击播放宣传片](docs/showcase-06/media/trailer.webp)](https://www.bilibili.com/video/BV1Ba2WzaEKG/)

**[宣传片　02:29](https://www.bilibili.com/video/BV1Ba2WzaEKG/)**　·　**[实机演示　01:59](https://www.bilibili.com/video/BV1Ba2WzaEKG/?p=38)**　·　[18 艘舰船的舰长与驾驶员导览](docs/pilot-06-video.md)

> **0.7.0 元旦版**　元旦快乐！首次连接后选择极简或标准。打开「屏幕与仪表 → 主屏飞行 HUD」，或在游戏中长按 F10 约 0.8 秒调整布局。用手机或副屏实调时可以看到主屏内容，请先收起私人窗口。[查看变更记录](CHANGELOG.md)。下载按钮始终指向当前已公开版本。
>
> 主屏显示游戏回传的量子充能进度，量子泡随船型调整。「充能舰首光弧」默认关闭，开启后只在充能时显示。主屏、手机和副屏共用量子读数。默认显示剩余航程 %，也可选剩余时间或剩余量子燃料。
> 在「仪表布局」选择「新版战斗模式」或「旧版战斗模式」。手机和副屏默认沿用旧版，整套布局预设会保存此选择。
> 在「主屏机甲 HUD」调整上机和离机效果。「接入速度」和「离机速度」可分别选舒缓、标准或快速，默认舒缓。离机后默认等 3 秒恢复其他主屏内容，可调为 0 至 30 秒。

> **0.6.2 更新修复**　旧版可直接更新。若 0.6.0 或 0.6.1 提示需要独立解压目录，请从托盘退出星纬，将发布页的 `Star-Latitude-Upgrade-Helper.exe` 放到安装目录外运行，选中旧版 `Star Latitude.exe`，确认处理后再打开原版更新。也可直接解压完整包到全新的空目录。[查看升级步骤](docs/UPDATES.md)

> **从 0.6.0 或更早版本升级**　伊森可重新确认或取消本地增强。使用妙联宝插件时，请从「实体控制台」导入本版 `.sdPlugin` 更新到 1.0.9，退出并重启妙联宝，用原键重新配对。原有布局可以保留。还改了报告文字、玻璃主题间距、D 款字卡、锐伦与缇律全息模型和混元四层舱图。

## 从出发到返航

| 进港听空管和站务交接 | 登舰看舱内设施 | 货运按站点排箱 |
| :--- | :--- | :--- |
| [![炽天使空间站进港](docs/showcase-06/media/hero.webp)](docs/showcase-06/media/hero.webp) | [![400i 舰船导览](docs/showcase-06/media/ship.webp)](docs/showcase-06/media/ship.webp) | [![任务与配载舱图](docs/showcase-06/media/cargo.webp)](docs/showcase-06/media/cargo.webp) |
| **查矿物与商店** | **设实体按键** | **分享飞行报告** |
| [![矿物与商店查询](docs/showcase-06/media/market.webp)](docs/showcase-06/media/market.webp) | [![妙联宝按键预设](docs/showcase-06/media/deck.webp)](docs/showcase-06/media/deck.webp) | [![飞行报告](docs/showcase-06/media/report.webp)](docs/showcase-06/media/report.webp) |

点图放大。截图采用演示数据。更多画面可在[展示站](https://tom-2023.github.io/Star-Latitude/)查看。

## 写给第一次用星纬的朋友

我最初想做几段导览 PV，带新人认一认机库、商店和站内设施，顺便讲讲进港要注意的事。跑一趟货也能听到空管交接，希望这点声音能让旅途更有意思。现在框架先搭到这里。个人精力有限，我会优先修问题、调触发时机，也可能精简一些琐碎功能。大家的建议我会看，有些想法还要等游戏开放更多数据。

- **空管和导航**　目前拿不到可靠的实时距站距离、精确位置和服务器各片区人数。在识别到站区后，从星纬呼叫空管就可能播放导览。能否进港、停在哪儿，等游戏里的许可。
- **矿表、商店和货位**　第三方数据可能滞后，电脑联网同步和我的补丁也未必及时。请核对资料日期和游戏终端。只有总 SCU 时会估算箱型，部分舰船舱图和小站外观还要校对。
- **还需要复测**　噪声下的伊森唤醒、部分 iPad 重连、iPhone 全屏边距、N4 Pro 不同固件的按键与条屏、高缩放下的报告字体。模拟测试无法覆盖每一台设备。

[我的完整手记、12 组功能和测试范围](docs/NOTE-06.md)　·　[伊森游戏语音](docs/EASON-IN-GAME-060.md)　·　[反馈问题](https://github.com/Tom-2023/Star-Latitude/issues)　·　[为星纬充电](#为星纬充电)

**星纬 QQ 群　981910367**　欢迎来聊建议、反馈问题或组队开船。特别感谢两位原作者 [GrakePCH](https://space.bilibili.com/1020137) 和 [喵5厨 · NoctiluxM5](https://space.bilibili.com/481932)，感谢 [PinkNekoPunch](https://space.bilibili.com/28030578) 提供中文战机告警音效。

## 设备建议与实测占用

**Windows x64**　安装和保留旧版建议预留 **4 GiB 磁盘**。开游戏后再看可用内存，单屏可先按 **4 GiB** 留量，多屏建议 **6 GiB**。这是给游戏波动、系统和星纬共同留的余量。内存紧张可先开「设置 → 显示校准 → 轻量模式」，只连接实际使用的屏幕。

测试机为 Ryzen 9 9950X3D、RTX 5090、128 GB 内存、三星 990 PRO。关闭游戏，五种画面各测两轮，手机也由电脑模拟绘制。下面是整机占用均值，不能据此推算游戏掉帧。

| 画面 · 默认 → 轻量 | 全机 CPU | GPU 忙碌 | 工作集 MiB | 独占显存 MiB |
|---|---:|---:|---:|---:|
| 仅主界面 | 2.76% → 1.12% | 2.88% → 1.54% | 549 → 536 | 395 → 577 |
| 三屏待机 | 3.80% → 2.13% | 3.96% → 2.49% | 976 → 969 | 457 → 734 |
| 三屏巡航 | 6.42% → 4.44% | 5.81% → 3.47% | 1,361 → 1,255 | 912 → 700 |
| 三屏战斗 | 5.82% → 4.07% | 5.19% → 2.83% | 1,445 → 1,311 | 644 → 680 |
| 三屏量子 | 5.06% → 3.86% | 4.35% → 2.86% | 1,283 → 1,239 | 550 → 732 |

[查看完整测试、显存变化及不同 CPU 和显卡的估算](docs/PERFORMANCE-060.md) · [English](docs/PERFORMANCE-060.md#english)

| 设备 | 建议与验证范围 |
| --- | --- |
| 安卓手机、平板 | 建议 Android 12 及以上、6 GB 内存，更新系统 WebView。最低 API 26。可直接传输电脑完整包里的安卓 APK，也可在「使用教程 → 安卓」扫码下载。配套接收器为 0.2.1-beta.16。 |
| iPhone、iPad | 建议 iPhone 12、iPad mini 6 同级或更新设备，iOS 或 iPadOS 17 以上，用 Safari 扫码。iPhone 有真机配对记录，iPad mini 7 的 1133 × 744 横屏和竖屏做过模拟布局检查。听告警先在仪表上点「启用告警声音」，可通过 Safari「分享 → 添加到主屏幕」创建图标。普通网页请用电脑麦，网页收音须另配受信 HTTPS 并主动授权，主屏流程仍待真机复核。 |
| 鸿蒙 6 / 7 | **推荐**在华为应用市场搜索「星纬仪表盘」并安装。选「手机仪表盘」或「作为副屏」，点「扫码配对」扫电脑上的码。**免安装**可用系统相机扫同一个码，在系统浏览器里连接，语音使用电脑麦克风。两端连同一局域网，选择相同用途。|
| 另一台电脑 | 闲置 Windows 或 Mac 可用浏览器打开「副屏布局」的配对地址。电脑和接收设备须在同一可信局域网。 |

已用模拟窗口核过 16∶9、约 19.5∶9 的手机、4∶3 和 16∶10 平板、接近方形的折叠屏以及 2560 × 1080 宽屏。机型举例用于选设备，模拟布局仅检查显示，不能保证每台真机都达到相同帧率。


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

星纬免费、非官方。在本机读取游戏开放的遥测，生成标题、仪表和操作回执。首次可以选择「只用官方遥测」。允许本机读取 Game.log 后，可补充空管许可和上下舰等信息。可在「游戏连接」更改。操作需要本人授权、游戏允许相应动作。点按按钮、使用实体键或开启语音后说出指令，才会发出相应请求。实际执行以游戏回传为准。部分地点只有资料卡，地图和理论伤害仅供参考。旧版没有记录的 aUEC 交易无法补回。

- 手机连接仅限本人受信任的局域网，页面和 WebSocket 未加密。配对链接、游戏口令、OBS 源地址和诊断 ZIP 请留在本机。版本检查会访问 GitHub，网络不通时可自动切换到 CNB 和 GH-Proxy，可在软件中关闭自动切换。资料同步会按所选项目访问对应公开数据源。待机官网简讯会访问 RSI 官网，中文译文在本机生成，可在「副屏与动画」关闭简讯。上述服务可收到 IP 等正常请求信息。游戏遥测不会随资料请求上传。
- 口令可选加密保存，设置、预设和参考缓存保留至手动移除。诊断记录按大小轮换。首页可以清空余额历史，连接页可以忘记口令。退出后可移除本机和浏览器内的应用数据。见[数据用途、保留和清除](docs/USAGE.md#privacy)。
- 点「提交日志」先在本机预览。公开反馈只会在浏览器打开经你确认的摘要草稿，由你决定是否提交。与游戏服务有关的问题请联系官方。星纬的[使用支持与隐私联系](https://message.bilibili.com/#/whisper/mid395248170)由维护者处理。

[▶ 回看首版功能介绍 · 2 分 21 秒](https://www.bilibili.com/video/BV1Z9UUzgEtw/) · [第一次连接游戏和手机](docs/USAGE.md#第一次连接)

**[Windows x64 完整包和校验文件](https://github.com/Tom-2023/Star-Latitude/releases/latest)** · [国内镜像](https://cnb.cool/star-latitude/app/-/releases/latest) · [扫码黑屏和防火墙排查](docs/LAN.md) · [返回 0.4.11](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.4.11)

**初次连接**　电脑端和游戏装在同一台电脑上。游戏里按 Esc → 选项 → 通讯、面部捕捉、VR & 头瞄，把「本地服务访问」设为 **外部（External）**。

- 完整功能把「游戏遥测」「游戏遥测操作」「游戏遥测调试信息」三项都设为「是」。只读时关闭「游戏遥测操作」。查看帧率和延迟需要开启「游戏遥测调试信息」。
- 点击「游戏遥测访问口令」复制现有口令，粘贴到电脑端星纬并连接。不要点「重新生成」，它会断开旧连接。见 [RSI 遥测说明](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/)。
- 手机和平板与电脑接入同一可信局域网，选择相同布局，扫**星纬配对码**。只读无需触控授权。仅在可信局域网使用，跨设备遥测不加密。请勿向公网转发端口。详见[首次连接步骤](docs/USAGE.md#第一次连接)。

**安卓接收端 0.2.1-beta.16**　电脑「使用教程 → 安卓」提供下载码。已有旧版选「更新」。再用应用扫一次仪表配对码，在电脑勾选「记住这台设备」并点「完成」。下次先开电脑端，用同一台设备和地址恢复显示。应用彻底退出后要再用手机麦克风，需重新扫码。

**电脑有点吃紧？**　先只开一块手机仪表，有需要再连副屏。只在按键时说话，可以把「伊森助手」调成按键唤醒。不用语音就关掉语音控制，照样能从桌面输入文字问伊森。

在主程序里唤醒伊森后，直接说「详细记录」「声音设置」或「连接手机」。也可以告诉它是苹果、安卓还是鸿蒙。游戏里试试「奥里森卖什么船」「炽天使空间站卖什么配件」「北极星多少钱」。报价来自离线资料，请以游戏内商店为准。

| 想试的功能 | 从哪儿进 | 先了解一下 |
| --- | --- | --- |
| 手机或闲置电脑接收仪表 | [使用教程和设备选择](docs/USAGE.md#第一次连接) | Windows 游戏电脑运行主程序。其他设备只负责接收画面或发送经授权的控制请求 |
| 舰内导览、米拉的尼克斯一介绍、任务简报 | 副屏与动画 | 已收录船型分别提供驾驶员、舰长导览，只在副屏播。驾驶员默认开，舰长默认关。手机播放任务简报需单独开启 |
| 错过任务简报 | 当前跟踪合约 → 播放简报 / 重播简报 | 舰长、炮手等席位和步行时都能打开。只放当前任务匹配的片子。手机上先到电脑「设置 → 副屏与动画」开启「允许手机播放任务和地点简报」 |
| 仪表记录、分段回放、OBS 字幕 | [连接与启动 → 仪表录屏](docs/REPLAY.md) | 实验功能。`.slrec` 重画仪表，游戏画面另用 OBS 捕获 |
| 语音指令、资料查询、实体键 | [语音控制](docs/VOICE-CONTROL.md) · [实体控制台](docs/DECK-RECEIVERS.md) | 默认不监听。可用电脑或已授权的原生手机麦克风，查船价、标配武器、量子引擎和矿点。按键和 N4 Pro 条屏仍需实机核对 |
| 显示校准 | 设置 → 显示校准 | 主程序、手机仪表和副屏可分开调文字对比度、背景明暗与冷暖，支持单独恢复 |
| 量子音乐 | 设置 → 音频设置 → 量子音乐 → 选择本机音乐 | 这版不附歌。支持 MP3、WAV、OGG、FLAC、M4A、AAC，本机需能解码，单个文件不超过 256 MiB |
| 更换音效或单独调音量 | 音频设置 → 百分比旁的「＋」 | 支持本机可解码的音频。导入、试听与还原详见[教程](docs/USAGE.md#音频设置) |
| 地面载具 | 上车后看手机仪表和副屏 | 有数据才显示车况、地名和合约，副屏风景是场景示意 |
| 炮手看护盾和航程 | 炮手 → 护盾分区 / 量子航线 | 有四面数据才画四面，只有前后或总量就按实际数据展示。进量子时自动展开本次航线 |
| 伊德里斯炮位没认出武器 | 手动模板 / 切换模板 | 「M7A 预设」用两门 S5 M7A 做对照。识别出型号后自动示例退下，也能点「恢复自动」。模拟数据不改游戏配装 |
| 航线规划 | 手机或副屏 → 巡航、货运或舱图里的货运配载 | 三个入口共用一份计划。距离为估算，游戏内需自己设航线 |
| 航程动图和今日航签 | 飞行报告 → 航程回顾 / 今日航签 | 分享前请检查昵称、路线和金额 |
| 换一套按键 | 实体控制台 → 设备与型号 → 本机预设 | 按型号最多 24 套。先「载入」预览，点「保存布局」才更新已配对设备。见[两页按键对应表](docs/DECK-20.md) |

**想让按键自动翻页**　给页面选「本页跟随」，比如飞行、量子、战斗或采矿。手动切走后，要到下一个已绑定的状态才会再自动翻页。妙联宝 N4 / N4 Pro 的「N4 Pro 常用」示例把翻页留给最右旋钮。妙联宝 N4 Pro 可退出厂商程序后选择 USB 直连。用插件时先关闭直连，再启动厂商程序。布局与状态用模拟设备做过检查，实物上的按键、旋钮和触摸条还请大家帮我试试。

**起落架到底放没放？**　看键上的「收起」「收放中」「放下」就行。没回传时标「未知」。有分区数据时，护盾键会按对应方向画出余量。N4 Pro 在「旋钮模式」把「星纬旋钮」拖到触摸条第三格。旋转和按下都留空，默认看加力余量，也可在「本页第三格」改回「护盾和船体」。已有旋钮功能继续保留，告警优先。

**量子路上想听歌**　选好本机文件就启用。歌只在游戏电脑上放，不上传。音乐音量单独调，淡入、淡出可以分别关闭或选 1、2、3 秒。临近抵达时音乐会给退出提示让路。就算告警发到手机上，电脑也会在导弹、近地等提醒时把音乐压低，量子退出提示和紧急撤离警报响起时停播。点「移除」只取消关联。用法留到后续预告里再细讲。

**想换中文报警声**　感谢 [PinkNekoPunch](https://space.bilibili.com/28030578) 提供 11 条中文战机报警声音。在「音频设置」点对应音效旁的「＋」逐项选择，原音也保留。

**iPhone、iPad 首次听告警**　用 Safari 配对「手机仪表盘」。电脑端「音频设置」把对应告警选为「手机」，再点仪表顶部「启用告警声音」。按钮没了，点「•••」看状态。保持仪表在前台，在电脑点「试听」。要喊伊森，请选电脑麦。

**已在用 0.4.5 至 0.6.2 正式版**　退出游戏和星纬，先备份个人设置。重新打开电脑端，点右上角版本栏 →「检查更新」。看到目标版本后选「更新并重启」。星纬会校验下载内容、原位换版并保留旧程序。[先看怎样备份、回退和复核旧预设](docs/UPDATES.md)。

**从 0.4.6 起**　新版本公告会在控制台空闲时弹出。选「本次不更新」后，当次不会反复弹窗，重新启动或关到托盘再打开会再次提醒。更新可自动选源，也可指定 GitHub 或国内 CNB。安卓版本以电脑端「使用教程 → 安卓」提供的配套安装包为准。

首次使用请校验文件并完整解压，在新目录双击 `Star Latitude.exe`。04b 需要一次手动安装，请先从托盘退出旧版，保留原目录。

[查看来源与署名](SOURCES.md) · [许可范围](LICENSE) · [使用与诊断](docs/USAGE.md) · [反馈问题](https://github.com/Tom-2023/Star-Latitude/issues) · [English](#english)

感谢 [GrakePCH 的 Star Big Title](https://github.com/GrakePch/star-big-title) 和 [喵5厨的 MERIDIAN](https://github.com/NoctiluxM5/MERIDIAN)。星纬在两者基础上整合了桌面控制台、地点标题和移动仪表。提交改动前请先阅读[组件许可](LICENSE)。

## 为星纬充电

星纬所有功能免费。自愿捐助的接收方为[星纬作者（B 站 UID 395248170）](https://space.bilibili.com/395248170)，用于开发与维护。可选择 B 站充电、微信或支付宝。RSI 不代收、不背书。捐助不会带来功能、提前体验、优先支持或其他权益。

| 微信支付 | 支付宝 |
| :---: | :---: |
| [<img src="star-big-title-0.3.0/src/settings/backers-wechat.jpg" alt="微信支付收款码" width="180">](star-big-title-0.3.0/src/settings/backers-wechat.jpg) | [<img src="star-big-title-0.3.0/src/settings/backers-alipay.jpg" alt="支付宝收款码" width="166">](star-big-title-0.3.0/src/settings/backers-alipay.jpg) |

点击图片可看原图。请在支付应用内核对收款方与金额。电脑端首页右上角也可以打开「为星纬充电」。

## 0.5.0 动态预览

以下是旧版演示，最新影片见 [0.6 视频目录](docs/pilot-06-video.md)。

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

任务简报默认在副屏播放。首次读到匹配的跟踪合约后，约第 45 至 60 秒寻找播放时机。没赶上就跳过。打开当前合约就能手动播，有玛瑙支线时按合约选片。同一块屏在这段计时里提前点过，就不会再自动播一遍。尼克斯一由抵达触发。舰船导览只在副屏播放，主电源开启至少三秒且入场动画结束后才开始。任务简报、船内布局和部分武器参数是示意，不能当成实时情报。部分英文语音采用 AI 合成。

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

以下步骤适用于仓库中的 0.6.2 公开代码基线。需要使用 0.7.0 功能时，请下载正式版 Windows x64 运行包。

**自建前请核对媒体资源。** 正式运行包包含 PinkNekoPunch 提供的中文战机报警声音和 iOS 操作演示。公开源码不附这两份媒体。构建完整桌面版前，请把获准使用的报警数据放到 `star-big-title-0.3.0/src/fighter-zh-pcm.json`，把操作录屏放到 `star-big-title-0.3.0/src/settings/ios-steps.webm`。前者供中文预设读取，后者用于 iPhone 和 iPad 教程。缺少文件时，请使用正式运行包体验这两项功能。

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

iPhone 和 iPad 用 Safari。安卓建议使用 0.2.1-beta.16。系统相机扫「使用教程 → 安卓」的下载码，装过旧版选「更新」。打开应用后可跳过麦克风授权。要用手机收音，请选「手机仪表盘」，用应用扫一次电脑的普通配对码，在电脑允许触控，再到「语音控制」选择输入并确认。试麦只传电平。iPhone、iPad、浏览器和「作为副屏」布局使用电脑麦克风。仪表连接只用于可信私人网络，请勿向公网转发端口。

[闲置笔记本、Mac 与鸿蒙接收端](docs/RECEIVERS.md)各有自己的验证范围。Mac 仍在试用。鸿蒙 0.1.8 已上架，最低支持鸿蒙 6.0（API 20），在 Mate 60 Pro 和 Mate 80 Pro 上通过云端自定义测试，平板配对仍待实机验证。通过卓易通运行安卓 APK 的兼容性尚未验证。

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

> **[Read before use · Player control, sources and known issues](docs/PLAYER-CONTROL.md#english)** · Reviewed 29 December 2026. This independent project is neither endorsed nor supported by RSI or CIG. Leave Game Telemetry Actions off for read-only use. Website news retrieval and some artwork remain under review.

Star Latitude is a free, unofficial Star Citizen companion for Windows. It adds a phone dashboard, a second display and overlays for the game. [Watch the new demo](https://www.bilibili.com/video/BV1Ba2WzaEKG/?p=38) or see [test coverage and limits](docs/NOTE-06.md#english). Check [Releases](https://github.com/Tom-2023/Star-Latitude/releases/latest) for the version currently available.

**Get started.** For a new install, verify the Windows ZIP against the published SHA-256 and extract it into a short, writable path. Run `Star Latitude.exe`. See the [upgrade guide](docs/UPDATES.md#english) for rollback, profile snapshots and changes to Centaurus presets. On stable versions 0.4.5 through 0.6.2, back up both profiles, exit the game and select the version button → Check now → Update and restart. If you used a preview, keep it in a separate folder. The stable build uses your stable profile. The Windows client can try CNB and GH-Proxy if the main download fails. You can disable automatic switching.

**Connect your displays.** Use Android 0.2.1-beta.16 or open the pairing page in a browser. On iPhone and iPad, use Safari. See the [Android pairing guide](docs/RECEIVERS.md#pairing-and-optional-audio) and [local build instructions](docs/UPDATES.md#local-build-and-startup-check). For direct USB on a MiraBox N4 Pro, quit Stream Dock first. To use the vendor app instead, turn off direct mode, import the supplied MiraBox 1.0.9 plugin and pair again. The Elgato plugin is version 1.0.5.0.

**Choose what Star Latitude can read.** Start with Telemetry only or allow local processing of Game.log for features such as landing clearance detection. Change your choice under Game link. During live HUD editing, the chosen device can see the main display, including your desktop when the game is closed. Only use a trusted local network.

**Earlier features.** Version 0.6.0 adds cargo planning by contract and stop, arrival tours and configurable alerts. Open Route planner from Cruise, Cargo or the cargo grid on your phone or second display. Wake Eason on the desktop and say “Flight details” or “Audio settings”. In game, try “What ships are sold at Orison?” for offline listings. You can select Chinese alerts by PinkNekoPunch individually.

Supported ships have separate pilot and captain tours on the secondary display. Pilot tours are on by default and captain tours are opt-in. Siege of Orison, Onyx (17 contract and 3 overview tracks), Hathor and QV include English narration and bilingual captions. By default a briefing can start on foot or in flight 45 to 60 seconds after the app first sees the matching tracked contract. If a conflict lasts through that window, open the tracked contract and choose Play briefing or Replay briefing once clear. A manual start on the same screen takes the place of that timed start. Mission playback on phones is opt-in under Settings → Displays → Allow briefings on phones.

The gunner panel shows only reported shield faces or a total. On an Idris, the twin S5 M7A preset is a comparison while weapon data is missing. Manual fits do not change the game loadout. On supported keypads, the gear key shows UP, MOVING, DOWN or UNKNOWN. N4 Pro strip slot 3 defaults to boost reserve when both dial actions are blank. To switch back, select Hull and shields.

Quantum music is optional. In Settings → Audio settings → Quantum music, choose a local audio file. No music is bundled or uploaded. Fade in and fade out can each be disabled or set to 1, 2 or 3 seconds. Even when alerts play on a phone, the PC lowers music for warnings such as incoming missiles and stops it for quantum exit or evacuation cues. A future preview will cover this feature.

Transfer the Android APK from the full PC package or scan the Android setup QR. On HarmonyOS 6 or 7, we recommend searching HUAWEI AppGallery for **星纬仪表盘**. Install it, choose the same role as on your PC, and tap **Scan to pair**. To skip installation, scan the same code with the system camera and open it in the system browser. Keep both devices on the same local network. The browser uses your PC microphone. Native 0.1.8 passed a cloud test on two phones. Tablet pairing still needs device testing.

Built-in audio is on by default. Voice control and wake-word listening are off. On Android beta.16 you can skip mic access. Select Remember this device on the PC for display reconnection. Scan again to use the phone microphone after an app restart. To use it later, scan the regular phone dashboard pairing code in the app, allow touch on the PC and grant mic access on the phone. Choose the phone in **Eason** and confirm before listening. Tests send levels only. In the HarmonyOS app, choose microphone access before scanning in phone dashboard mode. Browsers, iPhone, iPad and display-only clients use the PC microphone.

**0.7.0 · 2027 Happy New Year!** Choose Minimal or Standard after pairing. Hold F10 for about 0.8 seconds to edit the main HUD. Hide private windows before starting a live preview. The download links point to the latest public build.

The main display shows the quantum drive’s reported charge. The quantum bubble fits each ship. The optional bow arc appears only while charging and is off by default. The main display, phone and second display share the same quantum readout. Distance remaining (%) is the default. You can switch to time remaining or quantum fuel remaining.

In Instrument layout, choose New combat mode or Classic combat mode for phones and second displays. Classic is the default. Full layout presets include this choice.

Under **Main display mech HUD**, choose entry and exit effects. Choose Relaxed, Standard or Fast for Entry speed and Exit speed separately. Both default to Relaxed. Other overlays return 3 seconds after exit by default. The delay is adjustable from 0 to 30 seconds.

**0.6.2 · Eason wake files and updates.** If you already had always-on wake enabled, open Eason and review the local enhancement option. Select it and confirm to download missing components. Clear the checkbox to use Windows speech recognition without a download. If the download fails, you can retry. If 0.6.0 or 0.6.1 reports an unexpected installation folder, quit from the tray. Run the upgrade helper outside that folder, choose the old Star Latitude.exe, and update before downloading wake components again.

Before installing, review the [data guide](docs/USAGE.md#privacy). Dashboard traffic uses an unencrypted LAN connection. Authorized native phone audio uses a separate encrypted link to the paired Windows PC for local recognition. Keep pairing links, OBS source URLs and recording files private. Release checks, optional reference sync and idle news use external services that can see request metadata such as your IP address. Logs rotate by size. Preferences and presets persist until you clear app and site storage. Clear local history in the app and forget saved credentials under Connect. [Support and privacy contact](https://message.bilibili.com/#/whisper/mid395248170).

**First connection.** On the game PC, open Options → Comms, FOIP, VR & Head Tracking. Set **Local Services Access** to **External**. For all features, set **Game Telemetry**, **Game Telemetry Actions** and **Game Telemetry Debug Info** to **Yes**. For read-only use, leave Actions off. Debug Info supplies frame rate and latency. Copy the current Game Telemetry Passphrase into Star Latitude on the same PC. Regenerating it disconnects existing clients. See the [RSI telemetry guide](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/).

For a phone or tablet, choose the matching layout and scan the **Star Latitude pairing code**. Use a trusted network. Remote telemetry is unencrypted. Avoid port forwarding. Select **Help → Tutorial** in the desktop sidebar. Pair each device separately on a trusted LAN. A phone can display data before control is granted. Game actions require separate approval on the PC. The official seat event cannot establish whether the player crossed a ship exit. After standing up, you can switch between the deck and pedestrian views. A multicrew vessel defaults to the onboard view. Local diagrams, medical coverage and time calculations are references, not live positions.

This is a source-available project. [Licensing](LICENSE) varies by component. [Credits and original projects](SOURCES.md) include their upstream licenses. The public package includes text badges, original diagrams, licensed cues and a limited location index. It excludes game artwork, raw logs, private keys, personal settings and commercial market snapshots.

Under [MIT + NO CLAUDE](LICENSE-Star-Latitude), Anthropic and the parties specified in Section 2 have no permission to crawl, copy, train on, evaluate on or distill from the original materials listed in [item 5 of the license index](LICENSE). Upstream and third-party terms are unchanged.
