# 星纬 Android 接收器开发与复验

2026-12-28，Windows 主程序 0.6.0 配套的 beta.14 本机候选。配合 [麦克风技术说明](../docs/PHONE-MIC-050.md) 使用。本文中的覆盖升级结果只涉及包身份、签名、内容和电脑升级提示。手机厂商的安装界面、权限提示和真实采集另外记录。

## 交付对象

| 检查项 | 值 |
|---|---|
| 相对工作树根的安装包 | `out/星纬-安卓测试版-0.2.1-14.apk` |
| 校验 | 同名 `.apk.sha256`，628285 字节 |
| SHA-256 | `5e8e146e92bee93337781c588dc4ff5f63d544a763c2fef83987d7835a6ccb93` |
| 应用与入口 | `dev.starlatitude.companion`，`.MainActivity` |
| 版本 | `0.2.1-beta.14`，versionCode 34。对照包 beta.8 至 beta.13，versionCode 28 至 33 |
| 平台 | 最低 API 26，目标与编译 API 36，签名 v2 / v3 |
| 清单权限 | 网络、相机、录音。相机、任意摄像头、自动对焦与麦克风都是可选硬件 |

同签名和包名的原版 beta.8 至 beta.13 可以按系统提示覆盖安装。安装器选择「更新」，保留原数据。遇到签名冲突或待装版本过低先核对来源和版本，避免卸载或清数据导致保存的地址与设备密钥消失。模拟测试无法替特定系统确认升级保留行为。应用更新规则见 [Android Developers](https://developer.android.com/google/play/app-updates)。

## beta.14 接收报告图片

需要电脑端支持「转到手机」，并在已配对的手机仪表盘中查看。电脑发送后，先在手机打开预览。翻到所需的一页，点「保存或分享」，再从原生窗口选择保存、分享或取消。保存由 Android 文件选择器指定位置。分享由 Android 选择接收应用。旧接收端可用系统浏览器接收。预览并不等于已经保存到相册。

- 仅前台手机仪表允许操作。副屏、演示、失联和过期请求无效。下载邀请有效两分钟，每一页总计最多读取三次，包含预览。取消原生窗口不会再读取文件。到限后从电脑重新发送。
- 接口只接受同源、限定路径的当前页元数据。必须有近期实际触摸或键盘操作，再由本机独立确认。接收端从原主机重新请求当前页，拒绝跨源、重定向、范围响应、错误类型、超限长度和无效图片头尾。只支持 PNG 和 GIF。电脑每份 PNG 报告上限 24 MiB，每份 GIF 上限 65 MiB。
- 保存使用 Android 的文件选择器，分享使用禁止外部直接访问的内容提供者。每次只给目的应用一个文件的临时只读权限，最多三分钟。分享副本仅在应用私有缓存，超时撤权清理，进程重启时也清除残留。接收应用自己保存的副本由该应用管理。
- 没有增加存储权限或通用网页桥。普通仪表沿用局域网 HTTP，只用于可信私人网络。不要把配对码、图片地址或设备密钥发到群里。

### 本地核验

`tests/ReportImageTest.java` 与 `LocalPair.java`、`ReportImage.java` 可在 JDK 11 或以上单独编译。运行 `dev.starlatitude.companion.ReportImageTest` 时将测试临时目录作为参数。141 项通过。七个版本的 WebView 双布局模拟通过 252 项。权限、重连和扫码布局分别通过 35、22、3364 项。仍需真机复测系统保存、应用分享、撤销授权、切后台和旧版覆盖安装。

## beta.13 的仪表重连

更新后先开电脑星纬，用应用扫一次配对码，在电脑端核实设备，勾选「记住这台设备」并点「完成」。仅在自己的可信设备和私人网络上使用。应用保存最近的电脑地址和显示用途，可在地址不变、身份验证通过时恢复原手机仪表或副屏。不长期保留扫码邀请、话音或麦克风票据。未勾选时，电脑程序持续运行且原会话有效，断开后最多可以续连 12 小时。改地址、撤销信任或忘记设备后重新扫码。

显示重连和触控授权分别验证。手机程序完全退出后重启，如要用手机麦克风需重扫手机仪表配对码。原生麦克风只在当前授权的前台仪表工作。纯副屏不申请录音。

## 手机麦克风选择

打开星纬后，手机仪表和纯副屏可以先选择用途。原生应用第一次扫描手机仪表配对码并载入仪表时询问授权。手动输入地址与纯副屏不会自动询问。首页的「手机麦克风」也可预选，仪表中按系统返回键进入「麦克风设置」。收音过程中按返回键立即停麦并关闭授权。手机显示小图标仅表示正在试麦或传入语音，未加入常驻栏和唤醒按钮。

| 选择 | 生效范围 |
|---|---|
| 仅本次使用 | 只保留到本次退出仪表、切为纯副屏或进程结束。下次默认关闭，不自动再次弹出。 |
| 始终允许（在使用手机仪表时） | 只保存偏好。每次都核对系统麦克风权限、手机仪表角色、前台状态和电脑触控许可。 |
| 取消授权 | 立即停止并记住关闭。主动重新选择即可再次申请，若系统拒绝再次弹出请从 Android 设置的星纬权限中调整。 |

旧版本记录过拒绝时保留关闭。旧版的允许没有选择作用范围，升级后由用户重选一次。单次、始终都不能绕过 Android 的系统许可。应用内取消不会代改系统设置。

电脑端未启用时不采集。试麦只发送电平值，电脑启动监听后才通过独立加密通道传入识别用音频。原始二维码的语音凭据不会交给网页。只连接可信私人网络中的电脑。

等授权时旋转会作废旧回调，前台和 Android 许可满足时重试同一条已选请求。已连时旋转先停采，等待系统前台稳定和服务端暂停确认后，仅恢复待命。后台时停止采集和连接。前台重连需同一授权有效，持续监听要在电脑重新确认。失去授权、过期或断开后不能把离线显示成待命。旧专用码仅作兼容。

## 文件位置

Java 代码在本目录 `src/dev/starlatitude/companion/`。

| 文件 | 责任 |
|---|---|
| `MainActivity.java`、`ConnectLayout.java` | 两种角色、原生入口、适配窗口与异形屏、系统返回、权限确认、收音图标与返回菜单 |
| `LocalPair.java`、`QRView.java`、`ScanFrame.java` | 局域网配对地址、相机帧、ZXing 扫码。麦克风模式仅接收专用格式 |
| `TouchIdentity.java`、`DeviceReport.java` | 本地设备签名与按需授权的设备资料。不可把密钥或录音转给网页 |
| `MicConsent.java` | 首次提示、授权作用范围、系统许可复核和旧版选择迁移 |
| `MicTicket.java`、`PhoneMic.java`、`NativeMic.java` | 临时邀请、证书校验、前台音频采集和加密传输 |
| `AndroidManifest.xml` | 版本、权限、硬件是否必需、窗口配置、启动入口 |
| `assets/`、`res/` | ZXing 与本项目声明、图标、资源和原生主题 |
| `build_android.py` | 本地构建、签名、验证和输出。拒绝覆盖同名已有包 |

电脑端下载模块在 `MERIDIAN-1.2/app/src/companion-download.cjs`。只提供本机短时、同网段的 APK 下载，不带游戏数据或配对凭据。中文文件名和兼容英文文件名 `Star-Latitude-13.apk` 指向同一字节内容。下载码仅用于安装。正式仪表码一次扫码，旧的专用收音码单独兼容。应用端升级提示由 `star-big-title-0.3.0/src/companion-update.cjs` 控制。只有已知旧版本升级才提示一次，首次建立基准不提示。`tools/assemble.py --android` 校验后复制到发行目录根。同步变更 `APK`、`fileName`、`versionName`、`versionCode`、`apkHash` 和兼容下载名后再打包。

## 开发环境和常规核验

从项目根目录运行。使用现有 JDK、Android SDK 36、Build Tools、ZXing Core 3.5.3，设置本进程的 `JAVA_HOME`、`ANDROID_HOME`、`ANDROID_TOOLS`、`ANDROID_JAR`、`ZXING_CORE`。正式重建需指定仓库外既有凭证目录和上一代已验证签名证书指纹，即 `LATITUDE_BETA_KEYS` 和 `LATITUDE_EXPECTED_SIGNER_SHA256`。后者是证书指纹，不能使用安装包摘要代替。没有历史凭证时停在未打包状态，避免生成其他身份的同名测试版。不要把密码、私钥或含邀请的二维码放入仓库。

```powershell
python -X utf8 -B Android-Star-Latitude/tests/pair_test.py
python -X utf8 -B Android-Star-Latitude/tests/consent_test.py
node Android-Star-Latitude/tests/receiver_test.cjs
python -X utf8 -B Android-Star-Latitude/tests/resume_test.py
node tools/test-receiver-resume.cjs
node tools/test-receiver-reboot.cjs Android
node --test MERIDIAN-1.2/tests/mobile.cjs MERIDIAN-1.2/tests/phone-consent.cjs
node --test tools/test-phone-mic.cjs tools/test-phone-mic-v2.cjs
node tools/test-phone-mic-android.cjs
node tools/test-phone-mic-android.cjs --native
python -X utf8 -B tools/test-phone-mic-lifecycle.py
python -X utf8 -B tools/test-phone-mic-apk.py
node tools/test-apk-rollout.cjs
```

最后两项需用原签的 beta.8 至 beta.14 七个包复验，仅读公有签名信息，无需读取签名凭据或安装 APK。构建新版本时更新清单与编号，设置既有签名环境后执行 `python -X utf8 -B Android-Star-Latitude/build_android.py`。同步生成独立摘要基准，保留历史安装包与验证记录。

产品验证和原生模拟日志概况见 [技术记录](../docs/PHONE-MIC-050.md)。技术检查报告位于 `out/qa1226/continuation/phone-mic/apk-verification-14.json`。原 beta.12、beta.13 的验证记录与 APK 均保留。

## beta.13 隔离复验

本机核对 beta.12 的原散列，从已验证的唯一公开签名证书取指纹，用现有签名配置锁定构建。beta.8 至 beta.13 包名相同，同一签名，versionCode 28 → 33，全部通过 v2、v3、ZIP 完整性和 4 字节对齐检查。beta.13 的 DEX 核到两项重连能力、恢复路径、显示用途及上次连接记录，保留已有三选授权。授权材料不放进源码、日志或测试归档。

`out/qa1226/continuation/android-13/` 存放离线测试摘要。升级提示与本机回环下载通过 32 组迁移和旧路径拒绝，WebView 模拟 216 个断言，扫码与界面 3,364 项，原生地址保存和清除 22 项，浏览器恢复 18 组。仪表和纯副屏都模拟了电脑及接收端进程重启、时钟推进 40 天后的已授权恢复和主动忘记。这是时间模拟，未做 40 天实机长测。另有触控和移动服务 12 项，收音协议 13 项，许可策略 25 项，许可回调 35 项，合成收音 12 组及 Java 回环 V1/V2。没有连接麦克风、安装应用、修改手机设置或在线发布。正式更新前仍需真实手机验证覆盖安装、权限和前后台流程。

## beta.12 历史测试

离线核验通过 25 条授权策略、35 项弹窗及许可回调模拟、12 种采集生命周期、180 个双角色浏览器协议断言、3,346 个扫码和布局断言、20 种版本迁移，以及 V1、V2 的 Java 和电脑回环。模拟采集只用合成数据。2026-12-26 安卓 beta.12 已在一台手机复核扫码、前台试麦、打开与关闭星图、唤醒和停止。起落架使用模拟回传，未连接实际游戏。取消后重选、系统授权拒绝、单次退出与后台返回、横竖屏旋转和系统授权撤销仍须真机核验。
