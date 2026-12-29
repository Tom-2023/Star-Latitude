# 星纬的语音、实体按键和游戏操作边界

核对日期为 **2026 年 12 月 29 日**。适用版本为公开的 [Windows 0.6.2](https://github.com/Tom-2023/Star-Latitude/releases/tag/v0.6.2)。文中另标出尚未发布的 0.6.3 本机测试结果。

**星纬由玩家独立制作，免费使用。RSI 与 Cloud Imperium Games 未对本项目提供认证、背书或支持。** 本页列明我们检查过的行为、依据和待解决事项。它不能替代你所在地区适用的条款，也不保证账号不会受到处理。

[English summary](#english) · [官方条款](#条款依据) · [使用建议](#使用建议) · [已知问题](#已知问题) · [99 类口令](#逐项口令)

## 使用建议

想只看仪表，可以在游戏中保留遥测读取，关闭 **Game Telemetry Actions**。这会影响依赖该接口的其他工具。手机只需要看数据时，使用只读配对。不要公开口令、二维码、游戏日志或其他玩家资料。

| 使用场景 | 星纬如何处理 |
| --- | --- |
| 想看地图、查矿价、看报告或听导览 | 这些口令在星纬内部处理。“打开星图”打开星纬自己的地图。游戏星图按钮是另一项手动操作。 |
| 想收起落架、开灯、切换耦合或请求降落 | 玩家明确下令后，检查当前席位、状态与游戏返回的可用动作。一次至多发一项请求。已满足、暂不可用或缺乏可靠状态时可以不发。 |
| 看到申请已发送 | 塔台仍可能拒绝。到站影片和字幕仅供导览，请以游戏里的许可、机库号和回执为准。 |
| 想加油、看航路或导航 | 符合着陆条件时地勤入口可打开手环，加油和付款由玩家完成。搜索时优先用地点的英文正式名，保留原有空格和连字符。比如 Seraphim Station、Area18。重名时核对星系。复制英文名后请自行粘贴、选点和设航线。 |
| 想使用实体按键、手机或副屏 | 实体按键和获得权限的触屏有独立的手动操作路径。语音开关只管语音。不要把外设绑定为连发、定时或多步骤宏。 |
| 护盾降低、遭到锁定、接取任务、进入站区 | 允许更新显示、告警和播放本地内容。不要让这些条件自动释放诱饵、开火、接任务、申请降落或操作飞船。 |
| 想让它自动起飞、连续扫描或挂机 | 星纬不提供这类流程。一次说话串起供电、启动、起飞、收轮等一系列动作也超出了本项目的使用边界。 |

**0.6.2** 在「伊森助手」关闭语音控制即可停止语音操作。要保留仪表、同时拦住游戏指令，可在游戏里关闭 Game Telemetry Actions。担心声音误识别时，请直接关掉相关功能。

**0.6.3 本机测试** 将「游戏语音控制」独立出来。新装和升级默认关闭。开启需要阅读提示、手动输入“我已了解误操作风险，自愿开启并承担相应后果”并再次确认。该操作不代替麦克风或游戏授权。关闭不用打字，已被游戏执行的动作无法撤回。确认用于提醒本人了解操作风险，不赋予额外的接口权限，也不改变法定权利。此设置尚未随 0.6.2 发行。

## 条款依据

以下为便于核对的短摘录和项目解释。英文原文及玩家适用的版本优先。

| 官方资料 | 日期与原文 | 我们据此采取的边界 |
| --- | --- | --- |
| [SDK 开发者许可第 4 节](https://github.com/cig-oss/starcitizen-sdk/blob/4139a4b7754f812ab833d8968d6f5fb5d8c2c277/LICENSE#L29-L45) | [许可文件提交记录](https://github.com/cig-oss/starcitizen-sdk/commit/4139a4b7754f812ab833d8968d6f5fb5d8c2c277)为 2026-12-18。“The player controls each action.” “Do not automate gameplay” | 仅用获准的接口和文档指令，玩家逐次主动发起。允许遥测更新显示，不可让遥测代为操作。许可没有点名批准语音产品。将单句对应一个游戏请求是星纬自己的保守做法。 |
| [官方遥测文档 · Game actions](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/#game-actions) | 2026-12-29 查阅。“not in a loop or on a timer” | 开启 Game Telemetry Actions 后，按 ListTriggerableActions 可用名单和限频执行。无权、断线、席位改变或状态过期不能排队补发。 |
| [RSI 服务条款第 IV 节，美国版](https://robertsspaceindustries.com/en/tos/61)及[地区入口](https://robertsspaceindustries.com/en/tos) | 美国版标注 2026-10-30 生效。列举 “bots”, “spiders”, “scrapers” | 禁止未获授权的连接及自动化抓取等行为。[国际版历史文本](https://robertsspaceindustries.com/en/tos/57)第 IV 节也有相关规定，历史版本标注 2023-09-28，仅供对照。请按自己账号和地区确认适用文本。 |
| [SDK 许可第 2、3、5、8 节](https://github.com/cig-oss/starcitizen-sdk/blob/main/LICENSE) | 同一许可文件。提交日期和本页核对日期均不能代替法律生效日期。 | 工具和功能免费，捐助公开收款方且无回报，品牌与素材权利另查。仅在本人设备和相连本地外设处理获准遥测，除非符合文档例外。游玩和账号仍受适用的服务条款及 EULA 约束。 |

## 已知问题

1. 在 0.6.2 和当前本机测试版中，[待机新闻](https://github.com/Tom-2023/Star-Latitude/blob/bffc0ac51cf98965fa94808d08fb84b7a0f551e5/MERIDIAN-1.2/app/src/official-news.cjs)自动请求和解析 RSI 公开网页，不登录玩家账号，也不在游戏内抓取。服务条款把官网也纳入 RSI 服务。没有找到免登录页面可自动抓取的明确例外。这种读取方式与开发者许可第 4 节禁止抓取服务的规定存在冲突风险。审查游戏动作不能涵盖这条网络路径。
2. 正式包有厂商图形和背景资源。SDK 的接口许可不自动授予图像、标志或商标再分发权。相关独立许可仍需逐项复核，不能只依据包内文字说明判断。见[素材清单](../SOURCES.md)与[官方资产许可](https://github.com/cig-oss/starcitizen-sdk/tree/main/assets)。
3. 星纬所有功能免费。自愿捐助的接收方是星纬作者（[B 站 UID 395248170](https://space.bilibili.com/395248170)），用于项目开发与维护。RSI 不代收、不背书。捐助不附带功能、优先支持或抢先体验资格。旧版应用内说明不够完整，以此补充。
4. 语音可能把附近人声、回音或扬声器声音当成命令。不同游戏版本、语言包、硬件和席位的真实识别与可用动作有差异。请在安全场景验证，关键时刻优先亲自操作。
5. 本机读取的遥测用于仪表、提示和记录。配对设备请放在可信局域网。更新与外部资料请求会连接对应站点。请查看[数据用途与清除方法](USAGE.md#privacy)。[隐私与使用问题私信](https://message.bilibili.com/#/whisper/mid395248170) · [公开问题反馈](https://github.com/Tom-2023/Star-Latitude/issues)。

## 核对方法

核对 [0.6.2 的固定源码版本](https://github.com/Tom-2023/Star-Latitude/tree/bffc0ac51cf98965fa94808d08fb84b7a0f551e5)及本机开发版。抽取两种语言的[词表](../star-big-title-0.3.0/src/voice-library.cjs)，按语义 ID 合并同义词，单列[驾驶口令](../MERIDIAN-1.2/app/src/voice-guard.cjs)、[扩展动作](../MERIDIAN-1.2/app/src/voice-actions.cjs)和[实际发送位置](../MERIDIAN-1.2/app/src/telemetry/commands.cjs#L293-L330)。识别唤醒与取消另计。

两版均用模拟席位运行 55 类游戏口令。每类在构造的可用状态下恰好调用一次模拟发送函数，清空可用动作后不再调用。另核对 32 类本地仪表与查询、12 类桌面词条。可在包含依赖的源码根目录运行[离线核对脚本](audit-voice-actions.cjs)，它用记录器代替游戏连接，仅输出本地表格。结果不能替代真机、真实麦克风、在线游戏测试或官方审查。

游戏语音不含弹射、紧急离座、释放干扰物、锁定敌机和开火。部分手动入口另有独立的许可和状态判断，例如[实体控制台的席位操作](../MERIDIAN-1.2/app/src/telemetry/commands.cjs#L166-L203)和[仪表干扰物按钮](../MERIDIAN-1.2/app/src/renderer/v5/countermeasures.js)。交替开火、武器供电和瞄准点设置只调整模式，不发射武器。

## English

Star Latitude is a free, independent community project. RSI and Cloud Imperium Games do not endorse or support it. This review covers our code and simulated requests. It does not certify the app or guarantee account safety.

Keep Game Telemetry Actions off for a read-only game connection. In 0.6.2 you can turn off Eason voice controls. A separate, initially disabled game voice switch with typed confirmation is under local testing. Each deliberate command can request at most one available action. A request to ATC does not grant landing clearance. Do not automate flight, combat, input sequences or timed actions.

We are reviewing the automatic reading of public RSI news pages without game login and the rights to specific artwork. Voluntary contributions go to the [project author](https://space.bilibili.com/395248170). RSI neither collects nor endorses donations. Donors receive no benefits. See [privacy and retention](USAGE.md#privacy) or [contact the maintainer privately](https://message.bilibili.com/#/whisper/mid395248170).

## 逐项口令

下列为中英文可识别样例。指令 ID 代表一类意图，地名、楼层、金额等参数随提问变化。游戏动作列只列一种模拟结果，游戏可能只开放等价的切换指令，也可能完全不开放。已在 NAV 的量子导航界面说“巡航模式”可切回飞行界面。“关量子”只退出导航模式，不能中止正在进行的跃迁。切换面板、播放影片和设定音量均只作用于星纬。

### 游戏动作 · 驾驶与空管（14）

| 中文示例 | English example | 指令 ID | 模拟席位下的一种游戏动作 |
|---|---|---|---|
| 收起起落架 | gear up | <code>gear.up</code> | <code>v_retract_landing_system</code> |
| 放下起落架 | gear down | <code>gear.down</code> | <code>v_deploy_landing_system</code> |
| 开启耦合 | coupled mode on | <code>coupled.on</code> | <code>v_ifcs_vector_decoupling_off</code> |
| 关闭耦合 | coupled mode off | <code>coupled.off</code> | <code>v_ifcs_vector_decoupling_on</code> |
| 打开灯光 | lights on | <code>lights.on</code> | <code>v_lights_on</code> |
| 关闭灯光 | lights off | <code>lights.off</code> | <code>v_lights_off</code> |
| 开启垂直起降 | vertical mode on | <code>vtol.on</code> | <code>v_vtol_on</code> |
| 关闭垂直起降 | vertical mode off | <code>vtol.off</code> | <code>v_vtol_off</code> |
| 锁定舱门 | lock the doors | <code>lock.on</code> | <code>v_lock_all_doors</code> |
| 解锁舱门 | unlock the doors | <code>lock.off</code> | <code>v_unlock_all_doors</code> |
| 打开舱门 | open the doors | <code>door.open</code> | <code>v_open_all_doors</code> |
| 关闭舱门 | close the doors | <code>door.close</code> | <code>v_close_all_doors</code> |
| 呼叫塔台 | contact ATC | <code>atc.request</code> | <code>v_atc_request</code> |
| 申请装卸区 | request a loading area | <code>cargo.request</code> | <code>v_atc_loading_area_request</code> |

### 游戏动作 · 供电、模式、辅助与炮手设置（41）

| 中文示例 | English example | 指令 ID | 模拟席位下的一种游戏动作 |
|---|---|---|---|
| 打开主电源 | turn on main power | <code>power.on</code> | <code>v_power_set_on</code> |
| 关闭主电源 | turn off main power | <code>power.off</code> | <code>v_power_set_off</code> |
| 打开引擎 | turn on engines | <code>engine.on</code> | <code>v_power_set_thrusters_on</code> |
| 关闭引擎 | turn off engines | <code>engine.off</code> | <code>v_power_set_thrusters_off</code> |
| 打开护盾 | turn on shields | <code>shield.on</code> | <code>v_power_set_shields_on</code> |
| 关闭护盾 | turn off shields | <code>shield.off</code> | <code>v_power_set_shields_off</code> |
| 打开武器电源 | turn on weapon power | <code>weapon.on</code> | <code>v_power_set_weapons_on</code> |
| 关闭武器电源 | turn off weapon power | <code>weapon.off</code> | <code>v_power_set_weapons_off</code> |
| 打开过载保护 | turn on g safe | <code>gsafe.on</code> | <code>v_ifcs_gsafe_on</code> |
| 关闭过载保护 | turn off g safe | <code>gsafe.off</code> | <code>v_ifcs_gsafe_off</code> |
| 打开瞄准辅助 | turn on enhanced stick precision | <code>esp.on</code> | <code>v_ifcs_toggle_esp</code> |
| 关闭瞄准辅助 | turn off enhanced stick precision | <code>esp.off</code> | <code>v_ifcs_toggle_esp</code> |
| 打开近距辅助 | turn on proximity assist | <code>assist.on</code> | <code>v_ifcs_proximity_assist_toggle</code> |
| 关闭近距辅助 | turn off proximity assist | <code>assist.off</code> | <code>v_ifcs_proximity_assist_toggle</code> |
| 打开高级抬头显示 | turn on advanced hud | <code>hud.on</code> | <code>v_flight_advanced_hud_toggle</code> |
| 关闭高级抬头显示 | turn off advanced hud | <code>hud.off</code> | <code>v_flight_advanced_hud_toggle</code> |
| 打开交替射击 | turn on staggered fire | <code>stagger.on</code> | <code>v_weapon_staggered_fire_on</code> |
| 关闭交替射击 | turn off staggered fire | <code>stagger.off</code> | <code>v_weapon_staggered_fire_off</code> |
| 打开万向节锁定 | turn on gimbal lock | <code>gimbal.on</code> | <code>v_weapon_gimbals_state_set_locked</code> |
| 关闭万向节锁定 | turn off gimbal lock | <code>gimbal.off</code> | <code>v_weapon_gimbals_state_set_unlocked</code> |
| 后置瞄准 | lag pip | <code>lag.on</code> | <code>v_weapon_pip_set_lag</code> |
| 前置瞄准 | lead pip | <code>lag.off</code> | <code>v_weapon_pip_set_lead</code> |
| 打开增光 | turn on light amplification | <code>amplify.on</code> | <code>v_light_amplification_on</code> |
| 关闭增光 | turn off light amplification | <code>amplify.off</code> | <code>v_light_amplification_off</code> |
| 打开精确瞄准线 | turn on precision lines | <code>lines.on</code> | <code>v_weapon_pip_prec_line_on</code> |
| 关闭精确瞄准线 | turn off precision lines | <code>lines.off</code> | <code>v_weapon_pip_prec_line_off</code> |
| 打开单独瞄准点 | turn on single pips | <code>single.on</code> | <code>v_weapon_pip_combination_type_set_single</code> |
| 关闭单独瞄准点 | turn off single pips | <code>single.off</code> | <code>v_weapon_pip_combination_type_set_combined_weapon_group</code> |
| 打开瞄准点淡出 | turn on fading pips | <code>fade.on</code> | <code>v_weapon_pip_fade_on</code> |
| 关闭瞄准点淡出 | turn off fading pips | <code>fade.off</code> | <code>v_weapon_pip_fade_off</code> |
| 关量子 | turn off quantum | <code>mode.exitqt</code> | <code>v_set_flight_mode</code> |
| 飞行模式 | flight mode | <code>mode.flight</code> | <code>v_set_flight_mode</code> |
| 量子模式 | quantum mode | <code>mode.quantum</code> | <code>v_set_quantum_mode</code> |
| 武器模式 | guns mode | <code>mode.weapons</code> | <code>v_set_guns_mode</code> |
| 采矿模式 | mining mode | <code>mode.mining</code> | <code>v_set_mining_mode</code> |
| 打捞模式 | salvage mode | <code>mode.salvage</code> | <code>v_set_salvage_mode</code> |
| 扫描模式 | scan mode | <code>mode.scan</code> | <code>v_set_scan_mode</code> |
| 巡航模式 | cruise mode | <code>mode.nav</code> | <code>v_master_mode_set_nav</code> |
| 战斗模式 | combat mode | <code>mode.scm</code> | <code>v_master_mode_set_scm</code> |
| 展开机翼 | deploy wings | <code>wings.open</code> | <code>v_transform_deploy</code> |
| 收起机翼 | fold wings | <code>wings.close</code> | <code>v_transform_retract</code> |

### 星纬的仪表、回放与查询（32）

| 中文示例 | English example | 指令 ID | 处理位置 |
|---|---|---|---|
| 打开地图 | open map | <code>map.open</code> | 仅星纬 |
| 关闭地图 | close map | <code>map.close</code> | 仅星纬 |
| 上一页 | go back | <code>view.back</code> | 仅星纬 |
| 切换量子单位 | switch quantum units | <code>qt.toggle</code> | 仅星纬 |
| 切换秒数 | show seconds | <code>qt.time</code> | 仅星纬 |
| 切换量子距离 | show quantum distance | <code>qt.distance</code> | 仅星纬 |
| 炮手面板 | gunner panel | <code>gunner.open</code> | 仅星纬 |
| 舰船导览 | ship layout | <code>ship.open</code> | 仅星纬 |
| 货网格 | cargo grid | <code>cargo.open</code> | 仅星纬 |
| 医疗舱 | medical bay | <code>medical.open</code> | 仅星纬 |
| 医疗复活范围 | respawn range | <code>medical.range</code> | 仅星纬 |
| 武备 | armory | <code>armory.open</code> | 仅星纬 |
| 步行导航 | walking map | <code>walk.open</code> | 仅星纬 |
| 任务面板 | contracts | <code>contract.open</code> | 仅星纬 |
| 工程面板 | engineering | <code>engineering.open</code> | 仅星纬 |
| 下一层 | next level | <code>deck.next</code> | 仅星纬 |
| 上一层 | previous level | <code>deck.previous</code> | 仅星纬 |
| 上楼 | go upstairs | <code>deck.up</code> | 仅星纬 |
| 下楼 | go downstairs | <code>deck.down</code> | 仅星纬 |
| 矿表 | mineral list | <code>mineral.list</code> | 仅星纬 |
| 重播 | replay | <code>film.play</code> | 仅星纬 |
| 播放舰船导览 | start tour | <code>tour.play</code> | 仅星纬 |
| 一层 | level one | <code>deck.level</code> | 仅星纬 |
| S一量子哪里买 | where to buy a size one quantum drive | <code>drive.shop</code> | 仅星纬 |
| 极光 Mk I ES多少钱 | how much is the Aurora Mk I ES | <code>ship.price</code> | 仅星纬 |
| 极光 Mk I ES的武器配置 | show Aurora Mk I ES weapons | <code>ship.weapons</code> | 仅星纬 |
| 查看艾格瑞金属 | find Agricium | <code>mineral.find</code> | 仅星纬 |
| 十八区卖什么船 | what ships are sold at Area18 | <code>site.ships</code> | 仅星纬 |
| 十八区卖什么配件 | what parts are sold at Area18 | <code>site.parts</code> | 仅星纬 |
| 斯坦顿在哪儿 | show Stanton | <code>map.place</code> | 仅星纬 |
| 十八区步行导航 | walking map of AREA18 | <code>walk.place</code> | 仅星纬 |
| 切到舰桥 | switch to Bridge | <code>deck.name</code> | 仅星纬 |

### 星纬的桌面操作（12）

| 中文示例 | English example | 指令 ID | 处理位置 |
|---|---|---|---|
| 妙联宝怎么连接 | how do I connect stream dock | <code>desk.dock</code> | 仅星纬 |
| 打开实体控制台 | open keypads | <code>desk.page</code> | 仅星纬 |
| 怎么重新分配按键 | how do I remap keys | <code>desk.topic</code> | 仅星纬 |
| 电脑性能监测 | PC performance monitor | <code>desk.find</code> | 仅星纬 |
| 船厂播报换成中文 | switch announcements to Chinese | <code>desk.skin</code> | 仅星纬 |
| 苹果教程 | how do I use iPhone | <code>desk.learn</code> | 仅星纬 |
| 打开安全提醒 | enable safety message | <code>desk.switch</code> | 仅星纬 |
| 打开最新回放 | open latest recording | <code>desk.record</code> | 仅星纬 |
| 这里标个入点 | mark in | <code>desk.mark</code> | 仅星纬 |
| 刚才护盾归零那会儿 | show the last shields depleted | <code>desk.event</code> | 仅星纬 |
| 警报音量调到五十 | set alert volume to fifty | <code>desk.number</code> | 仅星纬 |
| 跳到三十秒 | go to thirty seconds | <code>desk.seek</code> | 仅星纬 |
