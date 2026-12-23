# Pilot 04d 检查记录与复测方法

## 0.4.7 采矿与起飞

- 85 项控制台测试和 72 项仪表测试通过。另用浏览器和回环服务验证六种尺寸的矿头配置、关闭重开、切换船型、赫斯顿查周边、雷达信号查询和高度计回退。测试不使用真实游戏口令。
- 离线回放 1,346 条驾驶席状态，银河有 11 条由单独开引擎或关机修正为整船启动。铁甲突袭和鼹鼠样本的启动判断未变。这些记录不代表所有船型。
- 运行下方测试前安装桌面端和仪表端开发依赖。默认矿头测试使用临时数据。如需验证矿种、信号和地点，可将环境变量 `SL_TEST_DB` 指向更新后本机缓存 `mining-50.json` 的副本。该文件不在公开包中。

```powershell
node MERIDIAN-1.2/tests/mining-ui.cjs
node MERIDIAN-1.2/tests/controls.cjs
node MERIDIAN-1.2/tests/preflight.cjs
node tools/test-updater.cjs
```

- 实飞复核时，在未启动的停放舰船上核对「一键启动」。系统上电后检查引擎状态。若只收到部分回传，请等提示并对照游戏面板。进入 MINING 后，对照游戏内矿头仪表，点一次「碎裂 ⇄ 提取」，核对档位只变一次。切回原档后可选用「标记当前」。本地测试只能验证指令与显示，不能确认游戏执行。

## 之前的基线

本轮对公开版重新做了离线回归。79 项标题端测试包括模拟地表点位的时钟校验和联网失败回退。飞行准备在 9 种画幅共 180 组布局复核，开机及待命覆盖 126 组，地图交互 27 组。落座测试持续采样到厂商过渡结束。电源测试为部分回传留足观察时间，验证没有重复指令。

## 本地热修检查

在项目根目录执行以下检查。桌面设置测试使用隔离的模拟数据，仪表测试使用本机回环服务和浏览器。它们不连接游戏。可以设置 `CHROME_PATH` 指定本机 Chrome 路径，`SL_QA_CAPTURE` 指向已有的截图目录。

```powershell
npm.cmd --prefix star-big-title-0.3.0 run build:ui
npm.cmd --prefix star-big-title-0.3.0 test
npm.cmd --prefix MERIDIAN-1.2/app test
node tools/test-onboarding.cjs
node tools/test-live-display.cjs
node MERIDIAN-1.2/tests/apk-download.cjs out
```

- 核对首次引导和侧栏、口令字段焦点、安卓包版本、手机端授权与撤销、账单格式、更新提示及来源选择。下载测试需要把已校验的 APK 放在指定目录，缺少时会跳过成功下载项。
- 核对导航入口、触控返回、透明画布、战斗告警、离座、公共区域误报与稳定定位、区域图回退和重新上座。逐型号检查入口及已收录的武备面板。入口通过不能证明舱壁或武备数据与当前游戏逐艘一致。
- 真实手机、游戏内过门、物理副屏焦点和长时间运行仍需实测。测试不保存真实游戏口令，不动系统剪贴板。

## Pilot 04c 保留的测试范围

本页记录发布前的本机检查范围。测试使用 Windows x64、Node 24、打包版 Electron 和无界面的 Chrome。测试游戏状态由独立样例提供。用例执行时无需启动游戏、修改键位或填写玩家口令。

## 已覆盖的检查

| 模块 | 验证方法和范围 |
| --- | --- |
| 版本检查和安装 | 核对来源、版本和签名。模拟 GitHub 限流、断网、过期与恢复，验证暂停请求、重开应用、独立发布地址、错签拒收和功能已读迁移。独立目录测试校验失败、额外文件、清单缺项、不安全路径、文件损坏、启动失败回退和正常替换。另用打包程序自检启动及故障恢复。 |
| 发布文件 | 构建时直接检查 app.asar 里的模块、导入、界面文件、声音、数据、协议和更新器。缺文件或内容不同就停止。打包前后逐个复读校验清单及 ZIP 内容。 |
| 首次连接与功能入口 | 隔离设置目录检查首次公告、教程、不同平台说明、两个设备入口、功能标记和更新日志。问题反馈核对公开摘要、确认框、取消与本地导出，测试不发布 Issue。 |
| 操作与回传 | 浏览器通过真实回环 WebSocket 连接模拟接口。对照操作名、一次点击的请求数、权限、舱门和电源回传、采矿校准、切回操作页、打捞头选择与步行动作。仅地勤说明的三个入口不向游戏发指令。 |
| 地点与站内 | 资料恢复、离线读取、异常缓存、同名站区分、机库与大厅抑制重复、跨系统和量子分支。77 个入口中有 10 个是站点资料卡。点开入口不等于已有实测楼层。 |
| 地图交互 | 舰内、站内和任务页的平移、缩放、旋转、文字拖动、复位和全屏，9 种窗口尺寸。沿途导览 17 张、114 个地标，另有任务流程 24 张、129 个地标，双语及 10 种尺寸，检查地标是否可点、是否缺少文字、重叠或裁切。 |
| 舰船与武备 | 308 条载具资料按深度分为 124 条甲板分区、52 条舱段、80 条座舱和 52 条地面载具。测试挂载组合、专用限制、型号切换、保存、克隆、导入已有记录与损坏数据。 |
| 屏幕与焦点 | 多分辨率、负坐标、DPI 与副屏边界，隐藏窗口测试裁剪。检查不同厂商启动背景、离座状态和手机横竖屏控件。 |
| 余额与诊断 | Windows 本机加密的历史读写、会话切换、历史账单复制和清空。诊断测试使用合成样本，区分本地文件和公开草稿。 |

## 从源码复测

先按[构建说明](../README.md#桌面构建)安装依赖并执行 `build:ui`。在仓库根目录运行以下命令。浏览器测试默认从标准目录启动 Chrome，其他路径可通过环境变量 `CHROME_PATH` 指定。

```powershell
npm.cmd --prefix star-big-title-0.3.0 test
npm.cmd --prefix MERIDIAN-1.2/app test
node tools/notes.cjs --check
node tools/test-updater.cjs
node tools/test-map-input.cjs
node tools/test-mission-maps.cjs
node tools/test-field-guides.cjs
node tools/test-station-index.cjs
node MERIDIAN-1.2/tests/controls.cjs
node MERIDIAN-1.2/tests/preflight.cjs
node MERIDIAN-1.2/tests/seat.cjs
node MERIDIAN-1.2/tests/transfer.cjs
node MERIDIAN-1.2/tests/prep-matrix.cjs
node MERIDIAN-1.2/tests/maker-bleed.cjs
```

安卓扫码测试见[安卓与 iOS](../README.md#安卓与-ios)。对正式包可按[自检方法](UPDATES.md)验证入口。升级演练使用支持更新器的测试副本，04b 本身没有自动升级功能。

## 仍需实机复测

- 真实 iOS 主屏接续、Android 曲面屏安全区、外接屏缩放与激烈连点时的游戏焦点。
- 先用键盘或摇杆操作，再点仪表关闭舱门。请记录「待回传」「已收到新状态」或「未确认」以及游戏画面。动作回执与实际舱门状态分别核对。
- 进出座位、人物离船、传送、量子抵达、不同服务器的加载和停顿。没有可靠回传的项目不会模拟成功。
- 站内图和舰船图是导视。请结合版本、任务、模块和现场路牌复核，尤其是银河两舷的病床等级。武器选择不会改变游戏中的实装。

[提交问题与保护个人信息](USAGE.md#privacy)

## 本地仪表审阅

在仓库目录用 PowerShell 执行。需要 Chrome 和桌面项目的 Playwright 依赖。使用隔离的页面与模拟遥测，手机服务仅监听回环。浏览器静音，音效路由按播放事件计数。不会向游戏发送指令。

```powershell
npm.cmd --prefix star-big-title-0.3.0 run build:ui
npm.cmd --prefix star-big-title-0.3.0 test
npm.cmd --prefix MERIDIAN-1.2/app test
node tools/test-onboarding.cjs
node tools/test-live-display.cjs
$env:SL_CHECK_INSTRUMENTS = '1'
try {
    node tools/test-live-display.cjs
} finally {
    Remove-Item Env:SL_CHECK_INSTRUMENTS -ErrorAction SilentlyContinue
}
node tools/test-map-input.cjs
node tools/test-field-guides.cjs
node tools/test-mission-maps.cjs
node tools/test-station-index.cjs
```

增加的检查覆盖 MOLE 空白区域、轨道旋转、手机双指缩放、桌面滚轮、视角复位、六个地标的进入和退出、货轮轴架、铁甲两种配置、炮手和驾驶员切换、无遥测降级以及手机声音授权前后的分发。实际舰船的炮位字段、系统音频设备、安卓 WebView 和 iOS 主屏仍需实机复核。位置与参考来源见 [地标核对](system-visual-audit.md) 和 [配载核对](freight-grid-audit.md)。
