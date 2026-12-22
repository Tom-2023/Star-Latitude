# 星纬 · Star Latitude

**Pilot 04b · Windows x64 · 免费的《星际公民》双屏仪表与地点标题工具**

在电脑上查看飞行简报，让手机或平板承担触控和独立信息显示。可以只用一台手机，也可以用两台移动设备分别显示仪表与副屏。软件由玩家开发，未获游戏官方背书。**此仓库提供可构建的公开源码，未发布安装包。**

[查看来源与署名](SOURCES.md) · [许可范围](LICENSE) · [使用与诊断](docs/USAGE.md) · [反馈问题](https://github.com/Tom-2023/Star-Latitude/issues) · [English](#english)

感谢 [GrakePCH 的 Star Big Title](https://github.com/GrakePch/star-big-title) 和 [喵5厨的 MERIDIAN](https://github.com/NoctiluxM5/MERIDIAN)。星纬在两者基础上整合了桌面控制台、地点标题和移动仪表。提交改动前请先阅读[组件许可](LICENSE)。

## 不进入游戏也能查看

下载 [源码 ZIP](https://github.com/Tom-2023/Star-Latitude/archive/refs/heads/main.zip) 并完整解压。在浏览器里打开以下文件，保持目录结构。

- [review-atlas.html](review-atlas.html) 可查看银河上下层、不同功能模块、病房等级校正和再生范围。舰内示意不提供玩家实时坐标。
- [星纬-三大星系站点核对.html](星纬-三大星系站点核对.html) 可查本版地点样本和载具索引。分层图、功能舱索引与资料卡分别统计。

公开版保留程序逻辑与精简资料，使用文字厂标。默认无游戏音频、截图、厂徽、完整站点库或原始矿业行情。未提供的音效会显示为缺失。没有可靠数据时不填写模拟读数。不同版本的资料覆盖和触发率请分开理解。

## 桌面构建

使用 Windows x64、Node.js 24、npm 和 Python 3.11 以上版本。在仓库根目录的 PowerShell 执行以下命令。首次安装依赖和获取 Electron 需要联网。

```powershell
npm.cmd --prefix MERIDIAN-1.2/app ci --ignore-scripts --no-audit --no-fund
npm.cmd --prefix star-big-title-0.3.0 ci --ignore-scripts --no-audit --no-fund
python tools/prepare.py
npm.cmd --prefix star-big-title-0.3.0 run build:ui
npm.cmd --prefix star-big-title-0.3.0 start
```

若自动获取 Electron 失败，可从 [Electron 45.8.2](https://github.com/electron/electron/releases/tag/v45.8.2) 取得官方 Windows x64 压缩包，在安装依赖后执行 `python tools/prepare.py --electron-zip <ZIP路径>`。脚本用已锁定 npm 包内的摘要校验文件。不要用其他版本替换。

如需独立的未签名本地测试目录，退出开发窗口后运行以下命令。使用新目录名可保留上次构建。

```powershell
npm.cmd --prefix star-big-title-0.3.0 run build:win
python tools/assemble.py
& '.\out\Star-Latitude\Star Latitude.exe'
```

请保留整个输出目录。单独拿走 EXE 或只使用 `dist/win-unpacked` 会缺少仪表。`MERIDIAN-1.2/launch` 保留上游兼容脚本供测试使用，整合版请走上面的统一入口。

## 安卓与 iOS

iOS 使用局域网网页和 Safari 主屏入口，不需要付费账号。安卓可用网页，也可构建带扫码功能的原生外壳。没有随包 APK 时请直接扫码使用网页。请仅在可信的私人网络中启用，勿向公网转发端口。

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
node MERIDIAN-1.2/tests/preflight.cjs
node MERIDIAN-1.2/tests/seat.cjs
node MERIDIAN-1.2/tests/transfer.cjs
node MERIDIAN-1.2/tests/prep-matrix.cjs
node MERIDIAN-1.2/tests/maker-bleed.cjs
```

浏览器检查使用本机 Chrome，也可以通过 `CHROME_PATH` 指定路径。安卓连接与二维码测试另需 Python 的 numpy、qrcode 和 pillow 包，执行 `python Android-Star-Latitude/tests/pair_test.py`。这些测试使用本地模拟输入，无法代替真机实飞。

- `python tools/clock.py` 使用随附的 VerseTime CSV 生成两端时间参数表。
- `python tools/prepare.py --title-zip <原始源码包> --panel-zip <原始源码包>` 可分开使用。第一项从上游 Star Big Title 0.3.0 恢复原版提示音和地名表，第二项从 MERIDIAN 1.2 恢复 OFL 字体。只接受文件摘要匹配的源码包。C 款专用音效没有随包提供。
- `--personal-reference` 仅供已有授权的 04b 开发目录在**单独的私人工作副本**中恢复通过摘要校验的本地参考表。会替换部分精简数据。其他资料转换脚本也需要自行准备的 `local-inputs`，日常运行不需要执行。请勿提交恢复后的个人资料和本地素材。
- 请通过[问题页](https://github.com/Tom-2023/Star-Latitude/issues)描述版本、设备和操作步骤。请勿公开游戏口令、二维码、诊断包或私人日志。星纬免费，遇到冒名收费可[联系维护者](https://message.bilibili.com/#/whisper/mid395248170)。

## English

Star Latitude is a free, unofficial Star Citizen companion for Windows with a phone view, secondary dashboard and arrival overlays. This repository provides a reduced, buildable source edition. Download the source archive and open `review-atlas.html` for an offline preview. Use the PowerShell build steps above with Node.js 24, Python 3.11+ and Windows x64. A browser is sufficient for either mobile platform. The optional Android shell is built and signed locally.

Select the tutorial in the desktop sidebar. Pair each device separately on a trusted LAN. A phone can display data before control is granted. Game actions require separate approval on the PC. The official seat event cannot establish whether the player crossed a ship exit. Select the deck or pedestrian guide manually after standing up. Local diagrams, medical coverage and time calculations are references, not live positions.

This is a source-available project. [Licensing](LICENSE) varies by component. [Credits and original projects](SOURCES.md) include their upstream licenses. No game media, private telemetry, signing keys, prebuilt installers or commercial data snapshots are distributed here.