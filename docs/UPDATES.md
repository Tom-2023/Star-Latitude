# 下载、更新与回退 · Windows x64

> **0.5.1 文字紧急热修**　已装 0.5.0 的朋友更新电脑端即可，安卓 0.2.1-beta.12 不用重装。建议先备份自己的设置和预设。[本次修正](0.5.1-hotfix.zh-CN.md)　·　[历次更新](../CHANGELOG.md)

## 从 0.4.11 或 0.5.0 升级到 0.5.1

1. **先留一份自己的数据。** 退出游戏，从系统托盘完全退出星纬。将 `%APPDATA%\Star Latitude` 和 `%APPDATA%\Star Latitude Instruments` 两个文件夹复制到自己电脑上的其他位置。里面可能有身份和配对信息，请勿上传或发到群里。
2. **在星纬里检查更新。** 重新启动电脑端，点首页右上角版本栏 →「检查更新」。看到 0.5.1，核对公告后选「更新并重启」。程序会校验下载内容、保留旧目录并重启。更新期间手机和副屏会短暂断开。先不想换版，可以选「本次不更新」。
3. **检查手机。** 安卓建议更新到 0.2.1-beta.12。电脑端「使用教程 → 安卓」生成下载码，用系统相机扫码，下载完成后打开 APK，旧版用户选「更新」。启动星纬，在应用内选「手机仪表盘」，扫一次普通配对码。麦克风权限可先跳过。需要时在手机授权，电脑允许触控，在「语音控制」选手机，试麦后再确认开启。原 beta.9 仍走独立麦克风码。iPhone、iPad 用 Safari，浏览器和「作为副屏」使用电脑麦克风。详见[多端连接](RECEIVERS.md)。
4. **先看一眼自己的预设。** 核对常驻页面、欢迎语、自定义音效、音量、矿头组合和武器。星座半人马座旧版 P5 组有两个合并的 S3 挂点，无法准确对应新版的独立武器。原来的选择会保留，出现「部分旧版挂点已变化，待复核」时，请逐项确认后再保存。

如果还看不到 0.5.1，请先核对[正式发布页](https://github.com/Tom-2023/Star-Latitude/releases/latest)上的版本和文件名。只提交了源码、尚未发布安装包时，软件不会更新。国内镜像同步较晚时可以在软件里指定 GitHub。

**显示更新包失败时也请看一下路径。** 更新器会在原目录旁边临时解压。实测有一组路径达到 260 个字符时会停止，旧版仍能使用。目录过深、混有私人文件或文件被占用时，请先退出所有星纬窗口和托盘程序。保留原目录，把校验通过的完整包解压到新的空目录，如 `D:\Games\StarLatitude`。

## 如果想退回 0.4.11

- 在线升级后，从托盘退出新版，打开原程序目录的上一级。在 `Star-Latitude-backup-0.4.11-编号` 中运行 `Star Latitude.exe`，有提示时选「本次不更新」。如果新程序启动检查失败，更新器会先尝试自动恢复并打开旧程序。
- 手动解压的用户可以直接运行保留的旧版。旧目录已丢失时，从 [0.4.11 发布页](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.4.11) 取 Windows 完整包，校验后解压到另一个空目录。不要往新版文件夹里覆盖。
- 旧程序会重存它认识的设置。若想保留新版专有选择，回退之前请再备份个人目录。例如在 0.5.0 打开的「手机播放简报」，退回 0.4.11 再升级后可能恢复默认关闭。回退程序无需清空个人目录。

**程序备份与设置快照分别保留。** 0.5.1 首次正常启动会尝试把已有的 `latitude.json`、`settings.json`、`display.json` 复制到 `%APPDATA%\Star Latitude\Rollback\before-0.5.1`，完成后写入 `.done`。控制台设置与标题设置原本保存在 `Star Latitude`，显示设置原本保存在 `Star Latitude Instruments`。只想恢复某一项时，退出星纬并另存现有文件，再把对应的快照文件复制回原目录。快照不包含自定义音频、矿头预设、口令、账单和手机浏览器数据。请保留手机原来的浏览器、站点数据和配对入口。

## 推荐的旧版本

> **想用我之前实飞、宣传片里主要展示的那一版，直接下 0.4.6。** 这是目前我自己用下来最稳的一版。新版要是用着不顺手，先换回这版就行。 [国内下载 0.4.6](https://cnb.cool/star-latitude/app/-/releases/download/v0.4.6/Star-Latitude-0.4.6-win-x64.zip) · [GitHub 下载 0.4.6](https://github.com/Tom-2023/Star-Latitude/releases/download/v0.4.6/Star-Latitude-0.4.6-win-x64.zip)

如果已安装其他版本，请从托盘退出，下载旧版完整包并解压到新目录。保留原安装目录和已备份的设置。启动时选「本次不更新」。[查看 0.4.6 的文件校验与版本说明](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.4.6)。

## 已安装 0.4.5 至 0.4.10

退出游戏，点星纬电脑首页右上角的版本栏，选择「检查更新」。看到目标版本并读完公告后点「更新并重启」并确认。星纬会自动下载、校验、在原路径换版并重启，旧版放在旁边。群测版和公开版操作相同。0.4.5 在版本栏显示提示，没有自动弹窗。

## 第一次使用或从 04b 升级

1. 在 [星纬正式发布页](https://github.com/Tom-2023/Star-Latitude/releases/latest) 下载名称以 `-win-x64.zip` 结尾的文件和同名 `.zip.sha256`。GitHub 自动生成的 Source code 包只含源码。
2. 将命令中的文件名换成实际下载的 ZIP 文件名，再比较结果与发布页上的 SHA-256。包内还含每个文件的校验清单。项目使用独立发布密钥签署更新清单。EXE 没有 Windows Authenticode 证书。不要停用操作系统防护。
3. 从托盘退出上一版。完整解压到一个新的、本人可写的短路径，例如 `D:\Apps\StarLatitude`。请把压缩包、校验文件和私人文档放在程序目录外。双击 `Star Latitude.exe`。保留整个目录结构。
4. 原来的 04b 没有在线更新器，需要这一次手动解压。使用相同 Windows 用户账户时，应用会沿用配置目录。游戏重置了遥测口令或手机接续失败时，请按「使用教程」重新连接。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\Star-Latitude-0.5.1-win-x64.zip'
```

## 下载渠道

- [国内下载](https://cnb.cool/star-latitude/app/-/releases) 请按发布页实际版本和文件名选择 Windows 完整包。镜像稍晚同步时，可先在软件中指定 GitHub 检查更新。核对下载文件名、发布标签和 SHA-256。若首选渠道不可达，可由更新器尝试镜像。签名不符时停止。

## 检查更新和启动自检

- 电脑端启动并完成首次确认后检查版本，运行中约每 30 分钟复查。休眠后如已到检查时间，唤醒时补查。点首页版本栏可看功能视频、版本、检查时间和更新记录。主分支变更与可安装版本分开显示，单独提交源码不会触发安装。
- 版本号相同也会核对签名清单里的构建编号。提示「同版本，构建不同」时，本机可能是较早的测试构建，程序不会覆盖。下一次有更高版本时，照常通过软件内更新。缺少本机构建编号或无法核验清单时，界面会说明哪一步尚未核对。
- 自 0.4.4 起，GitHub 接口[限制请求](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)时，程序会记住可重试时间。即使重新启动也会等到该时间之后再查源码。这时仍可点「检查更新」，程序会从[最新正式发布链接](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)读取签名清单。无法访问源码接口时，不会显示源码一致。限流结束后可再次点击检查，或在下次启动时核对。0.4.3 若已受限，等网络恢复或手动安装 0.4.4。
- 检测到更新且签名清单通过校验时，控制台在前台空闲时弹出公告。首次引导、其他对话框和输入中会暂缓。选择「本次不更新」后，当次不再自动提醒同一版本，仍可从版本栏主动更新。重启软件或关到托盘再打开会再次提醒。切换窗口、最小化再还原不会重复弹出。下载可选自动、GitHub 或国内 CNB。指定来源失败时不会私自换站。
- 点「更新并重启」并确认，才下载并核对大小与 SHA-256。清单签名、版本、项目、包名或来源不符都会停止。请在退出游戏后更新，手机与平板会短时断开。
- 更新先在同级目录完整解压，核对文件清单，再退出应用并替换文件夹。旧版保留在旁边的 `Star-Latitude-backup-版本-编号`。新控制台与仪表模块未正常启动时，更新器会尝试恢复并重新打开旧程序。请预留压缩包、新程序与备份需要的磁盘空间。
- 目录里有额外文件、链接、权限不足或文件被占用时会停止。保留个人资料，将正式 ZIP 解压到新的空目录。离线或 GitHub 限流不会阻止继续使用已安装的版本。
- 查阅「功能介绍」后，侧栏红点消失。每项功能打开后才清除自己的标记。检查记录与已读标记保存在该用户的 `updates.json`。
- 手动回退时，先从托盘退出所有窗口，再去备份目录运行原来的 `Star Latitude.exe`。保留独立目录，避免覆盖。程序备份不包括 Windows 用户配置与手机浏览器数据。
- 如果要核对程序能否启动，可以在程序目录使用下方命令。自检用单独的临时配置，启动隐藏窗口验证控制台和仪表模块后自动退出。不会连接游戏，也不会用已保存的口令。退出码 0 表示本机入口加载成功，21 表示仪表模块未加载，23 表示启动超时。

```powershell
$check = Start-Process -FilePath '.\Star Latitude.exe' -ArgumentList '--check-installation' -WindowStyle Hidden -PassThru -Wait
$check.ExitCode
```

## 开发与发布

[更新记录](../CHANGELOG.md)和[舰船清单](VEHICLES.md)由 `node tools/notes.cjs` 生成，`node tools/notes.cjs --check` 检查它们与内置版本记录、构建号、地图索引是否一致。每次发布使用独立的 Git 标签。04b 的源码保留为 [v0.2.1](https://github.com/Tom-2023/Star-Latitude/tree/v0.2.1)。

按 [构建说明](https://github.com/Tom-2023/Star-Latitude#桌面构建) 可生成本机测试版。开发目录和普通自建版本可以查看更新，默认不启用原位替换。维护者从已审核的版本提交构建，运行 `python tools/bundle.py <40位提交号>` 生成带来源标记的单根目录 ZIP，并单独签署发布清单。下载文件名、版本标签和清单版本必须一致。公钥随源码分发，签名私钥只保存在维护者电脑上。

## English

If you use 0.4.5 through 0.5.0, exit the game and quit Star Latitude from the tray. Back up both `%APPDATA%\Star Latitude` and `%APPDATA%\Star Latitude Instruments` privately. Reopen the console, select the version button and check for updates. Once 0.5.1 is available, review the notice and confirm **Update and restart**. Starting with 0.4.6, **Not this time** defers the offer until you relaunch or reopen from the tray.

Use Android 0.2.1-beta.12. Scan the APK download code with your system camera and install the update. In the app, choose Phone dashboard and scan the regular pairing code once. Mic access is optional. If you want phone audio, grant mic access, authorize touch on the PC and select the phone in Voice Control. Test levels first, then confirm before listening. A separate mic code is only needed on the older beta.9 client. iPhone and iPad use Safari. Use the PC microphone for browsers and display-only clients. The HarmonyOS 0.1.6 debug build passed QR pairing and voice commands to open and close the star map on one designated device.

For a new install, download the Windows x64 ZIP and its SHA-256 companion from [Releases](https://github.com/Tom-2023/Star-Latitude/releases/latest). Verify the digest, then fully extract into a new writable folder with a short path such as `D:\Games\StarLatitude`. Run `Star Latitude.exe` there. Long temporary paths can interrupt an update. Keep personal files outside the program directory. The 04b build needs a one-time manual upgrade. The Windows executable has no Authenticode certificate.

To roll back, quit from the tray and launch `Star Latitude.exe` in the sibling `Star-Latitude-backup-0.4.11-…` folder or extract the [0.4.11 release](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.4.11) to a separate directory. A failed startup check prompts an automatic recovery attempt. Back up your profile again before the downgrade. The older build may discard settings added in 0.5.0 when it saves.

The first normal startup of 0.5.1 attempts to save `latitude.json`, `settings.json` and `display.json` under `%APPDATA%\Star Latitude\Rollback\before-0.5.1`. Keep your full backup for custom recordings, mining presets and other profile files. Preserve your phone browser’s site data separately. Review weapon presets on the Constellation Mk V Centaurus. Two old P5 size-three slots are retained but cannot be assigned automatically to individual mounts.
