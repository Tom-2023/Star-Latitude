# 下载、更新与回退 · Windows x64

> **0.4.11 · Beta 2 测试版**　今天拿铁甲跟银河跑了几个拉货任务，实测了一部分功能。船和地图的建模都还只是个大概，很多细节我还没改好。北极星的外形、宽度还有剖面图也得再改。[查看完整公告](0.4.11-hotfix.zh-CN.md)

> **回退**　从系统托盘完全退出星纬。打开原安装文件夹的上一级，在 `Star-Latitude-backup-…` 里运行原来的 `Star Latitude.exe`。手动安装的用户请把新版解压到新目录，保留旧文件夹。
>
> **数据**　程序目录备份不包含全部个人资料。建议退出后先自行备份 `%APPDATA%\Star Latitude` 与 `%APPDATA%\Star Latitude Instruments`，保存在本人电脑上，勿上传。0.4.11 首次正常启动时会尝试另存现有控制台、标题和显示设置到 `%APPDATA%\Star Latitude\Rollback\before-0.4.11`。这份设置快照不含口令、账单和手机浏览器数据。回退程序时不用清空或覆盖这些目录。

## 推荐的旧版本

> **想用我之前实飞、宣传片里主要展示的那一版，直接下 0.4.6。** 这是目前我自己用下来最稳的一版。新版要是用着不顺手，先换回这版就行。 [国内下载 0.4.6](https://cnb.cool/star-latitude/app/-/releases/download/v0.4.6/Star-Latitude-0.4.6-win-x64.zip) · [GitHub 下载 0.4.6](https://github.com/Tom-2023/Star-Latitude/releases/download/v0.4.6/Star-Latitude-0.4.6-win-x64.zip)

如果已安装其他版本，请从托盘退出，下载旧版完整包并解压到新目录。保留原安装目录和已备份的设置。启动时选「本次不更新」。[查看 0.4.6 的文件校验与版本说明](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.4.6)。

## 已安装 0.4.5 至 0.4.10

退出游戏，点星纬电脑首页右上角的版本栏，选择「检查更新」。看到 0.4.11 后点「更新并重启」并确认。星纬会自动下载、校验、在原路径换版并重启，旧版放在旁边。群测版和公开版操作相同。0.4.5 在版本栏显示提示，没有自动弹窗。

## 第一次使用或从 04b 升级

1. 在 [星纬正式发布页](https://github.com/Tom-2023/Star-Latitude/releases/latest) 下载名称以 `-win-x64.zip` 结尾的文件和同名 `.zip.sha256`。GitHub 自动生成的 Source code 包只含源码。
2. 比较下面命令的结果与发布页上的 SHA-256。包内还含每个文件的校验清单。项目使用独立发布密钥签署更新清单。EXE 没有 Windows Authenticode 证书。不要停用操作系统防护。
3. 从托盘退出上一版。完整解压到一个新的、本人可写的短路径，例如 `D:\Apps\StarLatitude`。请把压缩包、校验文件和私人文档放在程序目录外。双击 `Star Latitude.exe`。保留整个目录结构。
4. 原来的 04b 没有在线更新器，需要这一次手动解压。使用相同 Windows 用户账户时，应用会沿用配置目录。游戏重置了遥测口令或手机接续失败时，请按「使用教程」重新连接。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\Star-Latitude-0.4.11-win-x64.zip'
```

## 0.4.11 Beta 2 测试版 · [本次更新公告](0.4.11-hotfix.zh-CN.md)

- [国内下载](https://cnb.cool/star-latitude/app/-/releases) 提供 Windows 完整包。镜像稍晚同步时，可先在软件中指定 GitHub 检查更新。核对下载文件名、发布标签和 SHA-256。若首选渠道不可达，可由更新器尝试镜像。签名不符时停止。
- 安卓继续使用 0.2.1-beta.7。已装这一版无需再次安装。新设备可在电脑教程中扫码安装。iPhone 和 iPad 继续用 Safari。安装码与配对码分开。

## 之后的版本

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

按 [构建说明](../README.md) 可生成本机测试版。开发目录和普通自建版本可以查看更新，默认不启用原位替换。维护者从已审核的版本提交构建，运行 `python tools/bundle.py <40位提交号>` 生成带来源标记的单根目录 ZIP，并单独签署发布清单。下载文件名、版本标签和清单版本必须一致。公钥随源码分发，签名私钥只保存在维护者电脑上。

## English

If you use 0.4.5 through 0.4.10, open the version button, check for updates and confirm Update and restart. In 0.4.6, Not this time defers the offer until you relaunch or reopen from the tray.

For a new install, download the Windows x64 asset and its SHA-256 companion from [Releases](https://github.com/Tom-2023/Star-Latitude/releases/latest). Verify the digest. Exit the previous tray app and fully extract into a new writable directory. Run `Star Latitude.exe` from that directory. The 04b build needs a one-time manual upgrade. Later releases check the source revision and the latest stable release separately. From 0.4.4 the stable release link also works during API rate limits. Retry the source check after the displayed time or on the next launch. Updates require confirmation and a verified release manifest. The Windows executable has no Authenticode certificate.

Exit the game before updating. Keep personal files out of the installation directory. A previous installation is retained alongside the upgraded folder. If the new application fails its startup check, the updater tries to restore the previous version. You can also quit and open the executable from the backup. User profiles are separate from the application backup.
