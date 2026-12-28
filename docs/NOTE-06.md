# 我为什么做星纬

[看 0.6 宣传片](https://www.bilibili.com/video/BV1Ba2WzaEKG/)　·　[看实机操作](https://www.bilibili.com/video/BV1Ba2WzaEKG/?p=38)　·　[回项目首页](../README.md)　·　[English](#english)

第一次飞到一个没去过的站，机库在哪儿？下了船，去哪儿买装备、交货？有没有什么地方特别容易走错？

我做星纬，最早就想给新人做几段能在游戏里看到的导览 PV。快进港时先听到空管，接着有人给你讲站里的设施和注意事项。希望第一次到这里的朋友能少绕几圈。哪怕只是跑一趟熟悉的航线，也能多一点代入感。

后来陆续加了手机仪表、语音、舱图、货运和飞行记录，能做的事已经很多了。我一个人能用来开发和实测的时间有限，这一版先把框架定下来。接下来优先修问题，调触发时机，把零碎的选项理顺，有些用得少的功能也可能精简。大家的点子我会认真看，暂时不承诺加新功能。等 CIG 开放更多数据，我会再看看哪些能补齐。

## 这次能用来做什么

| 场景 | 0.6 系列能做的事 |
| --- | --- |
| 01　出发前 | 用中文或英文问伊森，接着追问，或用文字找功能和教程。 |
| 02　经过地标 | 四款地点字卡能调大小和位置，D 款可以切到超大，再恢复原尺寸。 |
| 03　进港 | 分开设置星系介绍和站点导览，按站点选择要听的内容。 |
| 04　登舰 | 部分舰船按驾驶员、舰长或炮手席位介绍设施，舱图可逐层查看。 |
| 05　上车 | 支持的地面载具可从步行地图切到载具仪表。 |
| 06　装货 | 按任务和站点安排货位，调整箱型、数量和卸货顺序。 |
| 07　交易 | 在手机和副屏查矿物、商店，跨站比价，按 SCU 估算收入。 |
| 08　返航 | 回看航程，保存飞行报告，选择横版或竖版星图分享。 |
| 09　听播报 | 选择船厂播报与警告的语言、音量，调整主屏字幕。 |
| 10　待机 | 选图片、视频或文件夹轮播。电脑性能监测默认关闭，可选主要、全部或自定义指标。 |
| 11　用实体键 | 妙联宝和 Elgato 可配按键和参数页。旋钮、条屏与可用动作取决于设备型号和游戏提供的数据。 |
| 12　日常使用 | 轻量模式可降低部分场景的资源占用，下载更新时可以换源和续传。 |

## 我能拿到的数据有限

**导航与空管。** 目前接入的接口没有可靠的精确坐标、实时距站距离和服务器各片区人数。我也想做，但拿不到就先留空。为了少冒风险，触发用的是个笨办法。比如默认在识别到站区后，从星纬发出空管请求就会播放导览。游戏里直接按键呼叫可能检测不到，也没有按 20 公里精确触发。听到导览时仍要等游戏空管确认许可和泊位。

**矿表与商店。** 有些资料来自第三方，源头就可能慢一拍。我试过让电脑定时同步，但网站也有连不上的时候。可以在「资料同步」手动检查，校验失败就沿用上次可用的数据。价格、库存和收购情况请看游戏终端。由我同步后再发补丁有时也赶不上，还请见谅。

**货运与舱图。** 游戏有时只给总 SCU，这时箱型是估算的。「配载舱图」展示货格位置、容量和排箱方案，手动清点只改本地记录。不同舰型和改型的资料完整度不同，部分小站的外观、舱室比例和连接通道还要再核对，走到现场以游戏为准。

## 哪些地方还容易出问题

| 项目 | 已核对的范围 | 还需要什么反馈 |
| --- | --- | --- |
| 伊森 | 0.6.1 修复了旧配置无法确认或取消本地增强的问题。确认后才下载缺少的组件。增强用于唤醒词，后续指令仍走 Windows 识别。 | 录音回放不能代表游戏环境。口音、麦克风、系统语言包和背景声都可能影响短句识别。请区分「点一下能听见」和「喊名字能唤醒」。 |
| 手机与平板 | 已检查网页配对、切换用途和横竖屏布局。安卓测试版随 Windows 包提供。鸿蒙 0.1.8 在两台云测手机上通过自定义测试。 | 仍需反馈设备复测 iPad 反复重连、iPhone 主屏模式留白、不同安卓机型的权限和休眠。鸿蒙平板和商店上架还没有确认。 |
| 妙联宝 N4 Pro | 检查了旧预设迁移、两排按键、条屏、四个旋钮、固定星图时打开配载舱图和逐层返回。使用打包插件和模拟厂商回调，仪表端使用模拟遥测。 | 还没有在反馈者的设备上逐键验收。厂商软件、固件、触屏模式或旧插件都可能影响显示。操作没有状态回传时，请看游戏实际结果。 |
| 字体与性能 | 飞行报告按窗口和屏幕缩放重绘。轻量模式的对照在关闭游戏的开发机上完成，条件见[测试记录](PERFORMANCE-060.md)。 | 还要在出现锯齿的那台电脑复测。显存变化不能推算实际游戏帧率、手机发热和续航。 |

**妙联宝用户升级后请多做一步。** 从电脑端「实体控制台」打开插件目录，双击本版 `.sdPlugin`，导入 1.0.6 后从托盘退出并重开妙联宝。点原来的星纬键重新配对，可以保留布局。N4 Pro 常用预设右下的「返回」退一层仪表，最右旋钮控制键盘翻页。实体伊森键需要在「伊森助手」勾选「按键唤醒」并确认设置。

如果遇到问题，欢迎在 [Issues](https://github.com/Tom-2023/Star-Latitude/issues) 或 QQ 群 **981910367** 留下软件版本、设备型号、系统版本、所在页面和复现步骤。请遮住配对码、遥测口令和个人信息。谢谢每一位愿意帮忙复测的朋友。

## English

I started Star Latitude to help new pilots find their way around ports. The next updates will focus on reliability, triggers and device support. Some smaller features may be combined or removed. I can revisit precise navigation and regional player counts if reliable telemetry becomes available.

An arrival film can start when you send an ATC request from Star Latitude in a recognised station area. Always wait for in-game clearance. Trade data may be stale, cargo layouts are estimates and deck plans are illustrative. Wake-word tests used recorded input. Device simulations do not cover every microphone, mobile browser, hardware control or firmware revision.

For MiraBox, import the supplied 1.0.6 `.sdPlugin`, restart Stream Dock and pair again on an existing key. The N4 Pro Back key steps out of an instrument panel. Turn the rightmost dial to change key pages. For the Eason key, enable **Wake with a key** and confirm.

## 谢谢两位原作者

感谢 [PinkNekoPunch](https://space.bilibili.com/28030578) 提供中文战机告警音效。更多资料见[来源与致谢](../SOURCES.md)。

最后特别谢谢两位最早给我启发、让星纬有了起点的作者。

- [GrakePCH 的个人主页](https://space.bilibili.com/1020137)　[Star Big Title](https://github.com/GrakePch/star-big-title) 提供了地点标题、事件流与透明窗口的基础。
- [喵5厨 · NoctiluxM5 的个人主页](https://space.bilibili.com/481932)　[MERIDIAN](https://github.com/NoctiluxM5/MERIDIAN) 提供了仪表、手机配对和局域网传输的基础。
