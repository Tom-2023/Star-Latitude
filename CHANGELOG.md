# 星纬更新记录 · Changelog

[下载与升级](docs/UPDATES.md) · [逐艘记录](docs/VEHICLES.md) · [资料与署名](SOURCES.md)

## 0.4.4 · 2026-12-23

### 修复 · Fixed

- **updates** GitHub 接口限流或不可达时，改由正式发布页核验签名清单。限流等待期间暂停源码请求，显示可重查的时间。 If the GitHub API is rate limited or unreachable, verify the signed manifest through the stable release link. Source requests pause until the displayed retry time.
- **updates** 升级后只给有新变化或尚未查看的功能标红。点开条目可查看对应版本的说明。 Keep read status for unchanged features. Open a marked topic to see the relevant release notes.

## 0.4.3 · 2026-12-23

### 新增 · Added

- **updates** 启动时分别检查 GitHub 源码和正式更新包。安装前核验发布签名、大小与 SHA-256，新版启动失败时恢复原目录。 Check GitHub source and stable builds at startup. Verify the signature, size and SHA-256. Restore the previous directory if startup fails.
- **updates** 功能介绍按版本标红，打开侧栏后清除入口红点。各功能的标记在点击对应条目后单独清除。 Version-specific markers clear independently when you open the guide or select an updated topic.
- **balance** 在电脑首页离线回看最近的 aUEC 变化。在已配对的仪表上点击 FPS 或延迟，再选明细、历史记录。 Review recent aUEC changes offline on the PC or via FPS or ping → Details → History on a paired instrument.
- **foot** 任务、舰内与站点图支持平移、双指缩放、旋转、全屏及单独移动标注。字号保持稳定。 Pan, pinch, rotate, expand and move individual labels in deck, mission and station plans without scaling the type.
- **feedback** 按已知事件提取游戏和星纬记录，预览、确认后可打开 GitHub 问题草稿。帧率、网络、座位和操作采样只保存在本机。 Preview a summary of recognized game and app events before opening a GitHub draft. Frame rate, network, seat and control samples stay on this device.
- **armory** 舰内图可打开武备配置。按颜色与编号对照俯视、纵剖和炮位，按尺寸筛选武器，支持中文首字母、单炮秒伤和同型船多套预设。 Match deck stations to plan and side views. Compare per-gun peak DPS, filter compatible parts and save named builds for each ship.
- **interiors** 按资料区分甲板图、舱段方位、座舱与地面载具。解放者分三层、海恩分四层，守护者 MX 单独标注设备通道。 Separate deck, cabin, seat and vehicle diagrams. Three Liberator decks, four Hyūn levels and a dedicated Guardian MX layout.
- **foot** 新增 7 组任务图，共 24 张、129 个地标。可点选步骤，单独拖动地名，查看来源和适用版本。 Browse 24 sheets across seven mission guides. Select any of 129 landmarks, drag labels and check sources and reference versions.
- **foot** 增加杰里科和九处焰联远程站资料卡。远程站 3-5 可跳转至主管站的红卡分层图。 Add records for Jericho and nine FARSTATs. FARSTAT-3-5 links to the separate SUPVISR red-keycard map.
- **foot** 玛瑙设施和派罗四区新增 17 张分区图、114 个双语地标。沿线点选换层，已知单向门和电梯不再反向指路。 Explore 114 bilingual landmarks in 17 sections at Onyx and four Pyro sites. Select a route step to switch sections. Known one-way gates and lifts are directional.

### 修复 · Fixed

- **fly** 副屏按显示器的物理边界裁剪，游戏前台默认锁定副屏点击。舱门分开显示操作回执和状态变化，未确认时不重复发送。 Constrain the instrument window to its physical monitor and block clicks while the game is active. Show door acknowledgements separately from movement, without automatic retries.
- **geodb** 同一空间站的机库和大厅不再每分钟重复播报。补充站点指引和地图覆盖说明。 Suppress duplicate arrivals while moving between station hangars and lobbies. Add station directions and map coverage notes.
- **title** B 样式默认左边距固定为屏宽 7%，首字对齐，阴影从屏幕左缘渐隐。手动设置仍然有效。 Style B aligns the first glyph at a default 7% margin with a soft screen-edge fade. Custom placement is preserved.
- **interiors** 统一乘员、舱外和离座过渡。重画银河上层、医疗升降台和整备室，货运高亮覆盖两舷、中央货梯和机库货格。 Unify crew, EVA and seat-exit states. Redraw the Galaxy upper deck, LifeLift and prep room. Highlight the side grids, freight lift and hangar strips.
- **chart** 按所在星系和具体站名匹配维修点。补齐星门站、死局站和衍生船型机位。缺少机位尺寸时明确提示待核。 Resolve repair locations in the correct system, including gateways and Checkmate. Preserve variant hangar classes and flag unconfirmed berths.
- **fly** 主电源和引擎等待回传时联动禁用。按住开关时若摇杆、键盘或其他设备改变状态，松手不会发出反向请求。 Power and engine inputs wait for each other. If another device changes the state while a switch is held, releasing it does not send the opposite action.

### 调整 · Changed

- **start** 使用教程按平台和本机是否提供 APK 显示步骤。没有安装包时，安卓用户可直接扫码打开网页，两台设备分别配对。 The tutorial adapts to the platform and local APK availability. Android users can scan to use the web view directly. Pair each device separately.
- **geodb** 站点资料可按需同步。自动合并休息站后缀与星门旧称，区分三种 QV 站。同步失败保留本机资料。 Optional site sync merges old rest-stop and gateway aliases, distinguishes three QV station types and preserves the local index on failure.

## 0.2.1 · 2026-12-22

### 基线 · Baseline

- **start** Pilot 04b 公开源码基线。首次使用软件内更新需先安装 04c。 Pilot 04b source snapshot. Install 04c once to enable in-app updates.
