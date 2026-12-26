# 星纬 Android 接收器开发与复验

2026-12-26，Windows 主程序 0.5.0 的 beta.12 测试候选。配合 [麦克风技术说明](../docs/PHONE-MIC-050.md) 使用。本文中的覆盖升级结果只涉及包身份、签名、内容和电脑升级提示。手机厂商的安装界面、权限提示和真实采集另外记录。

## 交付对象

| 检查项 | 值 |
|---|---|
| 相对工作树根的安装包 | `out/星纬-安卓测试版-0.2.1-12.apk` |
| 校验 | 同名 `.apk.sha256`，603709 字节 |
| SHA-256 | `df0f69ba81db95eeb64a89bd08f8f4e06886a87412948968ea3baf85c97bfd15` |
| 应用与入口 | `dev.starlatitude.companion`，`.MainActivity` |
| 版本 | `0.2.1-beta.12`，versionCode 32。对照包 beta.8 至 beta.11，versionCode 28 至 31 |
| 平台 | 最低 API 26，目标与编译 API 36，签名 v2 / v3 |
| 清单权限 | 网络、相机、录音。相机、任意摄像头、自动对焦与麦克风都是可选硬件 |

同签名和包名的原版 beta.8 至 beta.11 可以按系统提示覆盖安装。安装器选择「更新」，保留原数据。遇到签名冲突或待装版本过低先核对来源和版本，避免卸载或清数据导致保存的地址与设备密钥消失。模拟测试无法替特定系统确认升级保留行为。应用更新规则见 [Android Developers](https://developer.android.com/google/play/app-updates)。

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

电脑端下载模块在 `MERIDIAN-1.2/app/src/companion-download.cjs`。只提供本机短时、同网段的 APK 下载，不带游戏数据或配对凭据。中文文件名和兼容英文文件名 `Star-Latitude-12.apk` 指向同一字节内容。下载码仅用于安装。正式仪表码一次扫码，旧的专用收音码单独兼容。应用端升级提示由 `star-big-title-0.3.0/src/companion-update.cjs` 控制。只有已知旧版本升级才提示一次，首次建立基准不提示。`tools/assemble.py --android` 校验后复制到发行目录根。同步变更 `APK`、`fileName`、`versionName`、`versionCode`、`apkHash` 和兼容下载名后再打包。

## 开发环境和常规核验

从项目根目录运行。使用现有 JDK、Android SDK 36、Build Tools、ZXing Core 3.5.3，设置本进程的 `JAVA_HOME`、`ANDROID_HOME`、`ANDROID_TOOLS`、`ANDROID_JAR`、`ZXING_CORE`。正式重建需指定仓库外既有凭证目录和上一代已验证签名证书指纹，即 `LATITUDE_BETA_KEYS` 和 `LATITUDE_EXPECTED_SIGNER_SHA256`。后者是证书指纹，不能使用安装包摘要代替。没有历史凭证时停在未打包状态，避免生成其他身份的同名测试版。不要把密码、私钥或含邀请的二维码放入仓库。

```powershell
python -X utf8 -B Android-Star-Latitude/tests/pair_test.py
python -X utf8 -B Android-Star-Latitude/tests/consent_test.py
node Android-Star-Latitude/tests/receiver_test.cjs
node --test MERIDIAN-1.2/tests/mobile.cjs MERIDIAN-1.2/tests/phone-consent.cjs
node --test tools/test-phone-mic.cjs tools/test-phone-mic-v2.cjs
node tools/test-phone-mic-android.cjs
node tools/test-phone-mic-android.cjs --native
python -X utf8 -B tools/test-phone-mic-lifecycle.py
python -X utf8 -B tools/test-phone-mic-apk.py
node tools/test-apk-rollout.cjs
```

最后两项需用原签的 beta.8 至 beta.12 五个包复验，仅读公有签名信息，无需读取签名凭据或安装 APK。构建新版本时更新清单与编号，设置既有签名环境后执行 `python -X utf8 -B Android-Star-Latitude/build_android.py`。同步生成独立摘要基准，保留历史安装包与验证记录。

产品验证和原生模拟日志概况见 [技术记录](../docs/PHONE-MIC-050.md)。技术检查报告位于 `out/qa1226/continuation/phone-mic/apk-verification-12.json`。本次真机覆盖范围见下文。

离线核验通过 25 条授权策略、35 项弹窗及许可回调模拟、12 种采集生命周期、180 个双角色浏览器协议断言、3,346 个扫码和布局断言、20 种版本迁移，以及 V1、V2 的 Java 和电脑回环。模拟采集只用合成数据。2026-12-26 安卓 beta.12 已在一台手机复核扫码、前台试麦、打开与关闭星图、唤醒和停止。起落架使用模拟回传，未连接实际游戏。取消后重选、系统授权拒绝、单次退出与后台返回、横竖屏旋转和系统授权撤销仍须真机核验。
