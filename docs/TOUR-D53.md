# D53 · 舰名、岗位、武器和任务组织名

2026-12-26，星纬 0.5.0 联调分支。延续 [六角湾双语规范](STATION-LABELS.md)。中文界面优先中文，详情同时保留英文原名，英文界面用英文。紧凑按钮保留中文和型号，在详情、原文提示或原生选择列表补全英文。

## 数据边界

- `cockpit.js` 统一驾驶台、登舰和岗位页眉的名称。回传只含英文型号、中文名或本机类名时依照 `ship-layouts.js` 精确匹配，旧称“鲨鱼”显示为“激光鲨”。未登记型号照录。对已有舱室或用途记录的六个无职能标签型号，补本机显示用的职能。没有修改遥测、席位判定或造船厂标识。
- `fire-control.js`、`flight-pages.js` 统一炮位方向、编号和默认编组。自定义预设名和未知席位保留。武器抽屉显示英文型号和中文类型。鱼雷型号选择同时显示中英文，预设删除确认随语言切换。原存储键、原弹种和本机规划行为不变。
- `contract-card.js` 仅按完整名称匹配委托组织与敌对势力。所有 38 组中文专名已在本地 LIVE 简体汉化资料中逐项确认，主要对应 `*_RepUI_Name`、`Factions_*_DisplayName`。英文核对见 [组织声望表](https://starcitizen.tools/Reputation)、[运输公会](https://starcitizen.tools/Interstellar_Transport_Guild)、[互安防务与碎刃帮](https://starcitizen.tools/Star_Citizen_Alpha_4.10.3)。混合名单中如有未知名称则整行保留。未改任务标题、人物名、目标、触发、奖励来源与原文。资料只用于核对短名称，没有打包汉化文件。
- 手机回传白名单保持原状，类名仍留本机。实况来源会先用 `ship-profile.cjs` 填充公开名称。仅带主机内部类名、没有任何可供手机接收的公开名字时，手机无法据此认船。局域网测试对远端传入实际允许的名称，主机用单独类名测试。

## 复核与复现

- `node tools/test-tour-locale.cjs` 校验 308 型、331 个登记类名、38 组组织、705 炮位、138 件武器、45 种弹药与 101 层导览。另传整包目录可比对 33 个运行入口。独立抽取的 62 个多层候选舰型的中英文、别名、登记类名均可准确定位，7 个特殊版没有单列类名，不能仅凭基础类名判断外观特装。
- `node tools/test-ship-headers.cjs` 和 `node tools/test-ship-presence.cjs` 分别通过 2,304 次页眉和 1,312 项布局检查。
- `node tools/test-arms-26-devices.cjs` 对本机、手机、远端副屏共 78 组尺寸和页面检查通过，覆盖 320 × 320 至 2560 × 720。图见 `out/qa1226/tour-arms-phone-fire.png` 与 `tour-arms-phone-torpedo.png`。
- `node tools/test-missions-contract.cjs` 与 `$env:SL_LOCAL_SUITE='contracts'; node tools/test-live-display.cjs` 通过双端货运及步行合约检查，截图在 `out/qa1226/tour-d53`。截图中的合约和蓝图是模拟数据。上述结论限于本地浏览器与回环服务，没有用玩家账号、实体手机或游戏实机。

## 同轮补测 · 首次引导与全舰撤离

- 设置页左上与启动页版本号统一取安装版本。远端有更新、没有发布、网络错误都不改变已安装标签。修正了测试版公告第一行未套用警示样式的问题，旧 Beta 标签与新版带版本号的标签都回归。按项目原命令构建设置页后运行 `node tools/test-onboarding.cjs`。本次按 0.5.0 当前实稿核对首条警示、15 项内容、实验项目、安卓 APK 独立版本、终端引导和三种窗口尺寸。修改公告条数时须一并核对预期。图在 `out/qa1226/tour-onboarding/`。
- 390 像素竖屏复现了触按本次静音的错位。按下前中心在 195 像素，按下后移动到 145.91 像素，抬起会被全屏接收。现在 `emergency.css` 将竖屏居中和按压缩放分开，中心稳定在 195 像素。没有更改阈值、播音内容或回游戏的按键。
- `node tools/tour-broadcast-scope.cjs` 在船名变更后重建审阅用型号记录，再运行 `node tools/test-evacuation.cjs --quick` 检查 256 种船型。用 Electron 在项目根目录执行 `tools/test-evacuation-displays.cjs`，在隐藏窗口和回环手机上共 23 项通过。检查静音键图标、文字、中心点击、过期权限与旧事件编号。只读终端无法跨端停铃，授权终端可停止两端本次告警，点击别处仅收全屏并保留原页面，红框不拦触控。另用 `SL_LOCAL_SUITE=ejection` 运行 `node tools/test-live-display.cjs` 复测没有告警编号时的手机触屏和桌面。图及日志在 `out/qa1226/tour-evac/`。使用模拟遥测，测试未发出真实声音或游戏控制。

## 复查 · 厂徽与入场

- `tools/test-ship-headers.cjs` 覆盖 19 组声画风格中的 18 个厂徽和 1 个中性占位，含四个职位与横竖界面，2,304 组无失败。占位仅用于无专属标志的记录。测试在同一船型上模拟不同职位来查遮挡，不用来证明该船拥有对应的席位。
- `tools/test-ship-presence.cjs` 在副屏和手机共 12 种窗口检查职位欢迎语、长文本、中文文本，1,312 组无重叠。另用 `tools/test-ship-transitions.cjs` 检查双端登离舰，46 项通过。
- `tools/test-missions-title-b9.cjs` 对标题 B 原有代码进行回归，8 档窗口 1,296 组、预览和 SVG 标志均通过。本次只核对文字、图片加载和位置，没有替换动画、重新混音或评估实体设备的发声时间。复测的输出目录为 `out/qa1226/tour-launch-regression/`。
