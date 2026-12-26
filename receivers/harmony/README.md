# 星纬仪表盘 · HarmonyOS 0.1.6

在同一可信局域网内，用鸿蒙手机或平板连接 Windows 电脑上的星纬。默认使用「手机仪表盘」，也能选「作为副屏」。本目录是未签名源码。没有适合本机的签名包时，可在系统浏览器输入电脑显示的局域网地址，用浏览器查看仪表并使用电脑麦克风。

## 一次扫码

1. 电脑打开「手机与平板」，选择手机或副屏布局，保留配对页。
2. 鸿蒙端选择相同的用途。手机布局下选择「仅本次使用」「始终允许」或「取消授权」，再按系统提示操作。始终允许只记住手机仪表在前台时的选择，不保存配对码。系统拒绝后可重选，也能只用仪表。取消授权只关闭星纬收音，不改系统权限。副屏不申请麦克风权限。
3. 点「扫码配对」，使用华为系统扫码界面，扫自己电脑上的普通配对码。手机仪表与麦克风共用这一次扫码，应用不读取相册，不申请相机权限。
4. 在电脑上确认触控授权。在电脑确认麦克风是否待命。待命不采集，仪表没有麦克风栏，系统的收音提示照常显示。电脑选择手机麦克风后，测试只传电平，启用监听后才加密传音并在 Windows 本机识别。演示模式不传音。
5. 收音时按系统返回键立即暂停并打开管理面板。可恢复待命、关闭麦克风或断开配对。关闭麦克风会取消记忆。切后台、撤回权限或断线会停止采集。回前台后按返回，选择重新连接，再由电脑重新启用监听。横竖屏切换会暂停已接通的麦克风。未启用手机麦克风时，返回直接断开配对。

## 备用连接

- 旧版电脑请展开备用连接方式，开启「旧版主机扫码」再点扫码。也可以在「输入电脑地址」手输 IP 和端口，核对电脑上的六位数。两种方式都只连接仪表，不使用手机麦克风。请勿输入游戏账号或口令。
- 支持 10.x.x.x、172.16.x.x 至 172.31.x.x 和 192.168.x.x 的 HTTP 根地址，端口 42880 至 42885。省略端口时，仪表尝试 42880，副屏尝试 42883。以主机显示值为准。
- 仪表通过局域网 HTTP 和 WebSocket 加载，仅麦克风经独立 TLS 通道传输。请只扫描自己信任的电脑，不使用隔离访客网络。失败时检查系统局域网权限、防火墙的星纬专用网络规则、网络隔离和配对码时效，保持防火墙开启。
- 「复制诊断日志」只复制最近 64 条运行状态、屏幕尺寸与相对时间。分享前请核对，避免附带任何二维码。

## 复现和验收

- 在 DevEco Studio 打开含 build-profile.json5、hvigorfile.ts、AppScope、hvigor 和 entry 的工程目录。版本 0.1.6，版本号 7，最低 HarmonyOS 6.0.0（API 20）。通过默认产品的 entry 模块做未签名构建。真机联调需开发者另行配置对应设备的调试签名，勿分发个人证书、签名包或设备标识。
- 原生界面与扫码在 pages/Index.ets。Origin.ets 限制局域网地址，Identity.ets 负责设备签名，Security.ets 和 Peer.ets 负责派生校验与证书核验，PhoneMic.ets、Wire.ets、Capture.ets 分别负责前台会话、分帧和收音。网页与过场由电脑端更新。
- 回到星纬仓库根目录，执行 `node --test tools/test-harmony-mic.cjs`、`node --test --test-name-pattern=Harmony tools/test-receivers.cjs` 和 `python -X utf8 -B tools/verify-receiver-builds.py --harmony`。最后一步需本地 DevEco 与构建缓存。生成供审查的无签名源码包，调试 HAP 只做编译核查。
- 回环测试使用模拟权限、签名器和音频。还需在真机确认扫码服务、系统密钥、前台录音授权、证书校验、缩放与横竖屏、分屏、折叠、断网重试，以及不同 HarmonyOS 6.x 和 7.x 机型表现。没有安装 APK 的步骤。
- 对照华为官方的 [Scan Kit](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-references/scan-scanbarcode-api/)、[HUKS](https://developer.huawei.com/consumer/en/doc/harmonyos-references/js-apis-huks/)、[证书接口](https://developer.huawei.com/consumer/en/doc/harmonyos-references/js-apis-cert/) 和 [TLS 套接字](https://developer.huawei.com/consumer/en/doc/harmonyos-references/js-apis-socket/)。
