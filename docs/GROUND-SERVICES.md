# 地勤与自愿支持入口

## 触控范围

在机场附近展开「地勤服务」，或从「飞行控制 → 起降」进入。着陆后留在驾驶席，游戏提供手环动作且当前设备有权限时，首次点燃油、维修或弹药会直接请求一次切换手环。面板内再切换项目只改高亮，避免关闭刚打开的手环。发出请求后短暂显示返回结果。

手环如果本来就开着，请直接选择「着陆服务」。再次切换会关掉手环。没有切换键时，可在游戏里按默认键 F1，改键的玩家按个人绑定。具体服务和费用都要回到游戏里确认。部分机位会延迟显示服务。可稍等几分钟，再关掉并重新打开着陆服务页面。

## 依据及限制

- [CIG 官方可触发动作快照](https://github.com/cig-oss/sc-stardeck-plugin/blob/main/actions.toml) 将 `mobiglas` 列于 `player`。未查到直达着陆服务、维修或补弹动作。`v_set_refuel_mode` 是载具模式，不调用。以 [官方插件说明](https://github.com/cig-oss/sc-stardeck-plugin/blob/main/README.md) 所述的实时 `ListTriggerableActions` 为准。
- 游戏协议 `types.proto` 的 `menu_open` 仅标记暂停菜单，无法确认手环开闭。成功仅显示「手环请求已发送，请在游戏里继续」。只读时保留教程。两端操作共用 4.5 秒防重复窗口，超时不重发，不使用按键模拟、屏幕识别或自动消费。
- [RSI 地勤说明](https://support.robertsspaceindustries.com/hc/en-us/articles/360007981814-Vehicle-Maintenance-Services) 和 [已知问题](https://support.robertsspaceindustries.com/hc/en-us/articles/360056254754-Star-Citizen-Alpha-5-0-Known-Issues) 指明了驾驶席、手环操作和服务延迟时的处理方式。

## 工程和验证

- `MERIDIAN-1.2/app/src/telemetry/commands.cjs` 负责动作名称、类别、驾驶席、着陆、连接和时效校验。`renderer/v5/utility.js`、`flight-deck.js` 与 `renderer/workbench.css` 负责面板和手势。主程序教程在 `star-big-title-0.3.0/src/settings/guide.js`。
- 仅「来源与署名」页面底部新增自愿支持按钮。使用 `src/links.json` 现有 `home` 对应的 [维护者主页](https://space.bilibili.com/395248170)，不生成订单。充电入口以该账号在 B 站的实际展示为准。无启动弹窗、解锁和费用。
- 工程根目录运行 `node tools/test-ground-services.cjs` 可验证假游戏返回的 6 种结果、过时令牌、错误类别、持续低权限、双端防重复、手机与副屏中英文布局以及 B 站入口。`out/qa1226/ground-all.json` 记录本轮 37 项。断言替代外部浏览器和游戏调用，未实测游戏手环能否在对应版本、对应驾驶席内切换。

## 仍需场内验证

用有停机位的飞船实测一次，在接到停靠许可并着陆后核对游戏是否返回 `player/mobiglas`。如返回，先手环关闭再发一次，检查是否可进入手环。再核对游戏禁用操作时面板是否退回手动说明。请自行确认费用后再下单。
