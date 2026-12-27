# 星纬实体控制台插件交接

2026-12-26 · 本地联调，Windows。开发和测试均未启动游戏、安装驱动、连接真实键盘或改动厂商配置。插件依赖各自厂商的桌面软件，不直接控制 USB，也不向游戏发送键盘事件。

## 安装与配对

1. 在运行星纬主程序的同一台 Windows 设备上使用对应厂商软件。MiraBox Stream Dock 至少 3.10.188.226，Elgato Stream Deck 至少 7.1。不要把两家安装包混装。
2. 直接打开 `devices/decks/dist/com.starlatitude.streamdock.sdPlugin`（妙联宝）或 `devices/decks/dist/com.starlatitude.streamdeck.streamDeckPlugin`（Elgato）。保持妙联宝文件原名，重复下载时若文件名带上 `(1)`，需先恢复。
3. 在厂商软件里新建空白配置页，把「星纬按键」拖到厂商软件中间虚拟键盘上需要使用的每一个空键格。配对成功后再按实体键试用，把「星纬旋钮」拖到软件中对应的旋钮位置。没有添加星纬动作的位置仍由原插件管理。组合动作、按住旋钮转动或独立的触摸事件都不执行星纬操作。N4 Pro 老固件可能把触摸当成旋钮按压，若担心误触可以关闭厂商软件中的触控。
4. 在星纬开启本机外设接收并获取六位配对码。在厂商软件中选中一个星纬按键，输入配对码。同一设备上的其他星纬键共用本次授权。首次匹配错误时，可在属性页先选手动行列和旋钮数。N4 / N4 Pro 的正常物理区域只有 2 × 5 键和 4 个旋钮。若厂商将触摸条计作第 0 行，请选「首行是触摸条」，并在实际控制前先用翻页检查坐标。
5. 配对后在星纬编辑键位。所有预置键盘都在底行左端和右端保留 ◀ 上页和 ▶ 下页，最右侧旋钮同样保留翻页。首个可配置位置默认为语音，语音是否可用由主程序当前能力决定。小键盘会自动多分几页，保留所有默认操作。
6. 断开插件会清掉本机内存里的令牌。可在星纬撤销对应设备，立即使接收端的令牌无效。退出星纬、插件重启或会话满 12 小时需要重新配对。设置和当前授权分离，撤销操作不删已保存的键位。

### N4 Pro 条屏

N4 Pro 请选「旋钮模式」，把「星纬旋钮」拖到触摸条对应分区。第三格需添加星纬旋钮，并把旋转和按下均设为空白，才会显示船体、护盾与优先告警原因。两项中任一项有绑定，保留用户功能。条屏与四个旋钮共用这四个显示位。新插件 1.0.1 与支持条屏读数的主程序需配套使用。无法确认设备或绘图尺寸时仍显示图标和标题；如固件报告尺寸但画面异常，可在厂商插件属性页选「本次用图标和标题」。不写入厂商配置，原按键和翻页规则不变。参见[条屏接入与实机待验](N4-STRIP.md)。

## 文件与协议

- `star-big-title-0.3.0/src/deck-model.js` 提供 12 个可手选机型、双语名称和说明、布局校验、可用状态、保留键与翻页逻辑。浏览器使用 `SLDeckModel`，Node 使用相同模块。
- `star-big-title-0.3.0/src/deck-bridge.cjs` 导出 `createDeckBridge({apply,readState,onChange,profiles})`。`start()` 与 `stop()` 异步，`beginPair()` 返回一次性 `{code,expiresAt}`，`summary()` 只返回状态、匿名设备、布局及最近的按键标记。`edit(id,profile)` 返回净化后的可持久化布局，调用方保存为 `{[id]:profile}`。`revoke(id)` 撤销会话。调用方须显式提供 `readState(device).enabled[action]===true` 才能执行，翻页在桥内处理。`apply(action,device)` 的返回值为 `false` 或 `{ok:false}` 时反馈失败。
- `devices/decks/actions.cjs`、`devices.cjs`、`client.cjs`、`adapter.cjs` 与 `plugin.cjs` 负责动作、网格、配对、厂商事件与 WebSocket。`inspector.*` 只在本机厂商软件内收发配对信息。`make-icons.cjs` 与 `icons` 提供 21 套原创透明线稿，`build.cjs` 打包时按 19 个厂商和默认版生成 1,260 张键帽图，包含常规、已开启和不可用三种显示。厂牌映射见 brand-list.cjs，独立配色、边角和图形见 brand-art.cjs。未配对时可在预览中切换厂商，配对后跟随实时舰船。主标沿用星纬 `settings/mark.svg`。
- 主程序仅监听 `127.0.0.1:42887`，不需要局域网入站规则。接受固定 Host 和 JSON POST，拒绝浏览器 Origin、Referer、未知字段及任意路径。配对码有效两分钟，输错五次失效。会话令牌只保存在内存，不进入厂商配置、属性编辑器状态或设置文件。本地回环无法防止有权控制本机进程的软件，应只安装可信插件。
- `/v1/decks/pair` 接收 `{v:1,code,device}`，返回 `{ok,code,token,ttl,state}`。`/v1/decks/state` 与 `/v1/decks/input` 通过 Bearer 令牌授权。设备描述为 `{family,id,type,model,rows,cols,dials}`，其中 `id` 为厂商设备标识的截断散列。匿名标识用于重连识别，不等同于凭证。
- 按键事件为 `{v:1,id,seq,at,device,control,index,phase,step?,action?}`。`index` 从 0 开始，按键按行从左到右，旋钮按列。`control` 为 `key` 或 `dial`。`phase` 为 `press` 或 `turn`，转动只传一个正负方向。接收端依据当前档案自行解析动作，遇到旧布局、超时、重复或未启用的操作会拒绝。插件不会自动重试控制操作。
- 厂商回调只由 `willAppear` 注册位置，`keyDown`、`dialDown` 与 `dialRotate` 处理输入。`keyUp`、`dialUp` 仅解除长按占用。设备被拔除时移除对应的监听和会话缓存。识别未覆盖的机型使用厂商返回的行列，缺少可靠尺寸时需手选。

## 复现与验收

从仓库根目录执行。星纬与 MERIDIAN 原有依赖提供 `@resvg/resvg-js` 与 `ws`，归档需 Python 3。打包脚本只写入本目录下的 `icons` 与 `dist`。Elgato 官方校验工具可装在隔离工具目录中，生产安装包只需分发上文两份文件。

```powershell
node devices/decks/build.cjs
npm.cmd install @elgato/cli@1.10.8 --ignore-scripts --no-audit --no-fund --no-save --package-lock=false --prefix devices/decks/dist/elgato
node devices/decks/dist/elgato/node_modules/@elgato/cli/bin/streamdeck.mjs validate devices/decks/dist/styled/com.starlatitude.streamdeck.sdPlugin --no-update-check
node devices/decks/dist/elgato/node_modules/@elgato/cli/bin/streamdeck.mjs pack devices/decks/dist/styled/com.starlatitude.streamdeck.sdPlugin --output devices/decks/dist --no-update-check --no-file-list --force
node --test devices/decks/test-bridge.cjs devices/decks/test-devices.cjs devices/decks/test-inspector.cjs devices/decks/test-desk.cjs devices/decks/test-n4-strip.cjs
```

本轮官方 CLI 的 validate 与 pack 已通过。MiraBox 包 1,301 份文件，Elgato 包 1,299 份文件，归档路径与源码输出逐一比对。28 项隔离测试覆盖双语属性页 256–422 px、原生 PNG 及双倍尺寸、12 个机型、改型号、翻页、按键去重、网络超时、授权与撤销。模拟厂商 WebSocket 连接已打包的插件，再接到随机本地端口上的真实接收模块。仍需实测厂商软件的首次安装、N4 Pro 固件坐标是否包含触摸条、实体旋钮与屏幕显示、星纬主程序实际动作执行和游戏确认反馈。

| 2026-12-26 本地文件 | SHA-256 |
| --- | --- |
| `com.starlatitude.streamdock.sdPlugin` | `82f416c81be7af389e8e5e9a3b3c8a0ba40cfc9ca408da6e6611f981465a4872` |
| `com.starlatitude.streamdeck.streamDeckPlugin` | `980e4b5144cf51ed8564f346e43b6389cc3d648c7d0fe3c49f922d3dbd8edd5f` |

## 依据

妙联宝的 [型号说明](https://mirabox.net/blogs/blogs/stream-dock-model-guide-how-to-choose-between-293s-293v3-n4-and-n4-pro)、[N4 Pro 设备定义](https://github.com/MiraboxSpace/StreamDock-Device-SDK/blob/main/Python-SDK/src/StreamDock/Devices/StreamDockN4Pro.py)、[插件事件类型](https://github.com/MiraboxSpace/StreamDock-Plugin-SDK/blob/main/SDVueSDK/vue/src/types/_streamdock.d.ts) 和 [安装包说明](https://wiki.mirabox.net/wiki/wiki-e7gidk72/page/page-83dfae17-6163-4a98-a372-51a778babe55?lang=en) 用于核对设备和通信方式。Elgato 参考 [设备枚举](https://docs.elgato.com/streamdeck/sdk/guides/devices/)、[旋钮显示](https://docs.elgato.com/streamdeck/sdk/guides/dials/)、[清单规范](https://docs.elgato.com/streamdeck/sdk/references/manifest/)、[插件 WebSocket](https://docs.elgato.com/streamdeck/sdk/references/websocket/plugin/) 和 [官方封装工具](https://docs.elgato.com/streamdeck/cli/commands/pack/)。插件自带本项目现有 ws 包及其 MIT LICENSE。

## 实体控制台接入

2026-12-26 批次。主程序设置页里的「实体控制台」使用同一个设备模型、图标路径和保留键位。选择设备，改动键位或按下与旋转动作，点保存后才生效。可以预览未连接的 12 种布局。离线预览不会持久化。用户可手动增至 24 页。旧版旋钮键盘底行两角的操作自动追加到新页，原布局文件在用户点保存前不会改写。迁移最多容纳 72 页。按键设备底行左右两端保留上一页和下一页。旋钮设备最右旋钮的转动用于翻页，按下仍可绑定其他动作。页码按钮切的是键盘布局。显示切页优先控制副屏，只有手机时控制手机。音量键控制星纬告警音量。

- 主程序模块为 `star-big-title-0.3.0/src/deck-desk.cjs`、`deck-bridge.cjs`、`deck-model.js` 和 `settings/decks.{js,css}`。界面可请求读取、生成配对码、停止、撤销、切页、保存和打开固定安装目录。没有向页面暴露执行游戏操作的入口。
- 仅点生成配对码后在本机回环地址监听。过期且没有已配对设备时释放端口。停止接收会结束全部会话。磁盘只留 `deck-layouts-v1.json` 里的匿名设备索引与布局。损坏档案不自动覆盖，需先备份再恢复。配对码、控制用会话和游戏凭据不存入布局。
- 本机实体设备接入后无需额外显示器。后台 `MERIDIAN-1.2/app/src/panel-session.cjs` 复用原来的遥测连接和 `deck-control.cjs`。无显示输出且键盘离线时停止这条订阅。仅当前有效的驾驶座帧可以触发起落架、耦合、门锁、开门、关门、塔台、垂直模式、灯光。开关门只接受有明确方向的动作。动作不可用、超时、演示、离座、菜单打开或数据过旧时禁用，不会模拟键盘。
- `build/windows.cjs` 只将上述两份插件安装包带入 `resources/decks`。构建前需先按本文的命令在 `devices/decks/dist` 构建两份插件。其余测试文件、临时目录与 CLI 不进入成品。构建后 `build/verify-package.cjs` 对照仓库产物逐字节复核。
- `node --test devices/decks/test-*.cjs` 不含交互预览时请显式列出 `test-bridge.cjs`、`test-devices.cjs`、`test-inspector.cjs` 、`test-desk.cjs` 和 `test-n4-strip.cjs`。本轮 28 项通过。`node devices/decks/test-editor.cjs --film` 通过 12 型号 × 5 外观 × 2 宽度 × 2 语言共 240 组布局检查，含按键、旋钮、手动型号、撤销和重配。用的是隔离本地服务、模拟厂商输入与遥测，未安装驱动、未录真实设备或进入游戏。录屏中配对码为示例。成果在 `out/qa1226/deck-brands.mp4（附带 --brands）`、`deck-all-brands.png`、`deck-editor.mp4`、`deck-live-n4.png`、`deck-live-mist.png`、`deck-editor-checks.json`。
