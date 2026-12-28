# 星纬仪表盘与副屏接收器交接

## 连接前

游戏和主程序只装在 Windows 游戏电脑上。两台设备连同一可信网络，保持主机「手机与平板」配对窗打开，选所需布局。副屏输入配对窗显示的内网地址和端口，例如 `192.168.1.20:42883`。请按主机实际地址填写，不能复制含密钥的配对链接，也不用输入游戏口令。两端六位数字一致后再由主机确认权限。

原生入口接受 `10.x.x.x`、`172.16.x.x` 到 `172.31.x.x`、`192.168.x.x` 的 HTTP 根地址，只允许 42880 至 42885。省略端口默认为 42880。应用打不开时可用系统浏览器访问相同地址，尽量只在可信专用网络内使用。地址不通时参考[局域网排查](LAN.md)。

## 手机重开与换设备（本地待合并）

- 以下接续流程对应电脑端 0.5.2 与安卓 0.2.1-beta.13，实际可下载版本以[发布页](https://github.com/Tom-2023/Star-Latitude/releases/latest)为准。首次使用这项改动，安卓和鸿蒙需更新手机端与电脑端并成功配对一次。iPhone、iPad 用更新后的电脑端页面。用 Safari 添加到主屏幕后，请先从主屏幕打开一次完成接续。
- 核对数字并通过设备验证后，在电脑勾「记住这台设备」并点「完成」。下次先开电脑端，再打开原应用、主屏幕图标或同一浏览器中的原地址，可恢复已记住的布局。即使两端都重启也可恢复。地址或端口改变、更换浏览器、清除存储或撤销配对后，请重新配对。没有勾选时属于临时连接，电脑端及对应输出需要保持运行，设备离线少于 12 小时。显示和触控分别授权，记住显示也可只读。手机麦克风在应用重启后要重新扫码。
- 连接中可取消。安卓和鸿蒙按系统返回键回到连接页，选「继续上次连接」重试，选「忘记连接」取消下次自动连接。手动切换用途要重新配对。电脑端点「关闭此设备」会撤销对应会话。
- 电脑重启后，若同一地址仍可打开，先在电脑显示对应配对码，手机点连接并核对两端六位数字，无需再次扫码。地址发生变化就扫新码。浏览器清除站点数据、使用隐私模式或限制存储都可能阻止恢复。
- 恢复的是仪表显示。手机麦克风继续遵守独立授权，应用进程结束后要重新扫描手机仪表码才能使用手机收音。iPhone 和纯副屏使用电脑麦克风。
- 同一台电脑上的多个浏览器标签共享同一来源的临时会话。请只在可信的私人设备和网络上使用。手机浏览器用仪表菜单的「断开连接」退出，电脑端撤销立即生效。

| 设备 | 用法 | 本次验证边界 |
|---|---|---|
| Windows 闲置电脑 | 使用 `StarLatitude.Display.exe`，输入地址，点「连接星纬」。会在标准安装路径寻找 Edge 或 Chrome 并以应用窗口显示，之后点「连接并全屏」。浏览器也可按 [F11](https://support.microsoft.com/zh-cn/edge/keyboard-shortcuts-in-microsoft-edge)。 | 已在空构建目录重新生成查看器并核对清单和 7 档图标，未启动真实浏览器窗口。 |
| Mac | [试用说明](../receivers/macOS/试用说明.md) 内有全屏、换主机和导出诊断步骤。目标 macOS 12+，支持 Intel 与 Apple 芯片。 | 0.2 为 Windows 交叉构建、临时签名，未获 Apple 公证，未在 Mac 真机测过。保留系统防护，遇到限制请用浏览器。 |
| 鸿蒙 | 用浏览器，或由开发者从 [HarmonyOS 源码](../receivers/harmony/README.md) 为指定测试设备单独签名。 | 0.1.6 调试版支持应用内扫码、两种布局及可选手机麦克风。已在一台指定设备验证扫码、前台试麦、语音开关星图和停麦。 |

## 手机与平板

- 电脑上每次打开一个配对位置，设备用途和电脑上的布局要选成同一个。填地址时以电脑这一格的端口为准。两台连接后，可在电脑互换布局。触控授权跟着物理设备走。
- **安卓 0.2.1-beta.14**　电脑端「使用教程 → 安卓」显示下载码时，用系统相机扫，等下载结束再装。旧版可选「更新」。首次打开可跳过麦克风授权，之后按系统返回键开启。使用应用内扫码连接「手机仪表盘」，一次普通配对即可建立可选的收音通道。粘贴链接、输地址核对六位数仍可单独连接仪表。
- **安卓接收图片**　0.6.0 本机候选配合 beta.14。电脑点「转到手机」，在手机仪表预览中选当前页，点「保存或分享」，再在安卓原生窗口确认。旧版接收器可改用系统浏览器。副屏不接收。请在两分钟内操作，过期或重复读取到限时在电脑重发。系统保存和分享窗口待真机验证。
- **试麦与收音**　手机与电脑选择相同的手机布局。手机授予麦克风权限，电脑允许这台手机触控。连接后仅待命，不收音。在电脑「语音控制」选择手机输入，点「测试麦克风」只看 10 秒电平。点「确认设置 → 同意并开启」后，才会按所选模式监听，通过加密连接传给本机识别。按键模式还需按键。锁屏、离开前台、失联或撤权都会停麦。安卓旋转后自动恢复待命，不会自动复录。按系统返回键可管理或停麦。旧版 beta.9 若需收音，用系统返回键选「手机麦克风」再扫专用码。
- **iPhone 和 iPad**　用 Safari 扫配对码，选用途后连接。添加到主屏幕后尽快打开以完成接续。没有接续时用新码重新配对。浏览器、iPhone、iPad 和所有「作为副屏」客户端请选电脑麦克风。手机和副屏只显示语音响应，按键唤醒使用电脑键盘或桌面控制台。
- **鸿蒙 6 / 7**　0.1.6 调试版默认手机仪表盘，也可「作为副屏」。需要收音时，先在手机布局选「仅本次使用」或「始终允许」再点「扫码配对」。始终允许只记住选择，无法替代系统权限。点「取消授权」可清除记忆。旧版主机扫码和手输地址只连接仪表。已在一台指定设备核对同签升级、启动、首页三项选择、扫码配对和空港背景，其他机型仍待验证。仪表顶部不显示麦克风栏。使用系统返回管理收音，系统隐私指示保留。签名调试 HAP 不能给其他设备安装。
- **播放范围**　只有手机时默认保留触控页面。手机播放地点和任务简报需单独开启。已适配舰船的驾驶员和舰长逐层导览只在副屏播放。

### Pairing and optional audio

**Android 0.2.1-beta.14** supports Android 8.0 (API 26) and later. For smoother operation, we recommend Android 12 or later, 6 GB of RAM and an up-to-date Android System WebView. The beta.13 package retains the previous application ID and signing certificate. We verified the package and simulated reconnection. A device upgrade still needs testing.

**Save or share a report on Android.** The local 0.6.0 preview works with beta.14. Select Send to phone on your PC, open the preview on the phone dashboard, then select one page and confirm in Android. If the two-minute link expires, send the report again. Older receivers can use the system browser. The Android picker and share sheet still need device testing.

Open **Help → Tutorial → Android** on the PC. Scan the download QR code with the phone’s system camera and choose **Update** if prompted. Open the app, select **Phone dashboard** and scan the regular pairing code. Check the device on the PC, select **Remember this device** and click **Done**. Start the PC app first next time. For microphone use after a phone app restart, scan the pairing code again.

**Microphone access is optional.** Allow touch on the PC if you want to use the phone microphone. In the HarmonyOS 0.1.6 debug build, select microphone access before scanning. QR pairing and voice commands to open and close the star map were tested on one designated HarmonyOS device. Manual addresses and legacy pairing connect the dashboard only. Use the PC microphone on iPhone, iPad, in browsers and with display-only clients.

Select the phone in **Eason** on the PC. A 10-second test sends levels only. Review the settings and confirm before listening. Standby captures no audio. During listening, the app encrypts audio in transit to the paired PC for local recognition. Moving the app to the background, disconnecting or revoking permission stops capture. After rotation Android returns to standby. Use Back to stop capture.

## 开发复核

从工程根目录在 Windows 执行。脚本默认留存的是纯源码和检查记录，路径为 `out/qa1226/receivers`。验收不连接真机、主机或游戏，也不执行系统设置。

```powershell
node --test --test-reporter=spec tools/test-receivers.cjs
python -X utf8 tools/verify-receiver-builds.py --windows
python -X utf8 tools/verify-receiver-builds.py --mac
python -X utf8 tools/verify-receiver-builds.py --harmony
```

- Windows。依赖主项目中已安装的 Node 模块、.NET Framework 编译器和 Windows SDK。构建时先生成 `app.ico`，再运行 `star-big-title-0.3.0/build/build-updater.cjs`。主安装包的 `verify-package.cjs` 同时检查查看器与 `runner.json` 的摘要以及 EXE 内 16、24、32、48、64、128、256 像素图标。验证工具只运行测试类，正式查看器不会打开。旧编译器的模块标识和时间戳会随编译变化，以同次生成清单为准。
- Mac。工具缓存需预先放好 Zig 0.14.1、rcodesign 0.29.0，安装带 Darwin 链接器的 Rust 及 MSVC 编译工具。具体路径见 `tools/build-mac-receiver.py` 和 `tools/test-mac-receiver.py`。本次隔离重编保留已发布的 0.2 原包，另检查新包和原包的 ZIP 权限、Info.plist、系统库、图标、每页完整性与两种架构。源包与存档一致，二进制只有两架构各自的 LLD 构建 UUID 和对应首段签名摘要不同。不要拿重编包的 SHA-256 替换发布页面的摘要。
- 鸿蒙。默认离线 DevEco 在 `out/harmony-tools/DevEco`，也可以用 `--deveco` 传入已安装的 DevEco 根目录。主机缓存固定在本工程下。DevEco Studio 26.0.1.450 和 SDK 26.0.1.130 已核。编译工具要求纯英文工程和 SDK 路径。工程路径含中文时使用系统临时目录，SDK 路径含中文时在临时目录创建只用于定位 SDK 的目录链接，结束后清理。若本机不能创建链接，可在英文路径下用 IDE 编译。请勿把个人测试签名、凭证或 USB 联调配置打包。仅生成源码时执行 `python -X utf8 tools/verify-receiver-builds.py`。
- 旧的 `out/跨端副屏核对/harmony-receiver-source.zip` 与 `out/qa1226/receivers/StarLatitude-Display-Harmony-0.1.2-source.zip` 属于历史核对件。0.1.6 请用当前 `receivers/harmony` 目录，按 AppScope 清单和[构建说明](../receivers/harmony/README.md)复核。请勿将设备专用调试包作为通用安装包分发。

## 证据和留项

2026-12-26 本轮 Windows、鸿蒙和 Mac 共 6 项离线测试通过，包含 Windows 地址 19 项、鸿蒙相同地址及端口范围、图标缺件拒绝和构建顺序。Mac 另测 42 组地址及 64 条诊断上限。检查文件为 `windows-verified.json`、`mac-verified.json`、`source-release.json`、`harmony-verified.json`。实际游戏、网络条件和商业分发签名均单列验收。Mac 来源见[本机构建文档](../receivers/macOS/README.md)及 [Apple 公证说明](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)，鸿蒙兼容声明参见[华为工具说明](https://developer.huawei.com/consumer/cn/doc/doccenter-release-notes/deveco-studio-new-features-600/)。
