# 星纬 0.6 · 伊森游戏内语音手册 / Eason in-game voice guide

在星际公民前台使用。此表只收录游戏会话，桌面的设置、配对和飞行报告使用另一套词表。

Use these commands while Star Citizen is in the foreground. Desktop settings, pairing and flight reports use a separate vocabulary.

## 第一次试用 / First try

1. 选择识别语言，确认麦克风已有输入。先试不会发游戏按键的「打开星图」。
   Choose the recognition language and check the input meter. Start with “open the star map” to display a view without sending a game key.
2. 连续监听时先说「伊森」「你好伊森」「在吗伊森」或「Hey Eason」。听到应答后六秒内说一句。也可以连说「伊森，打开星图」。
   In continuous mode say “Eason” or “Hey Eason”, then give one command within six seconds. You can also say “Eason, open the star map” in one breath.
3. 使用按键唤醒时，先按配置的唤醒键，再说一次口令。只说「你好」「在吗」「Hey」或单独报出操作名不能从待机唤醒。
   In push-to-talk mode use your assigned trigger, then give one command. A greeting or an action alone cannot wake an idle listener.
4. 一次只说一个动作。不要把两个相反操作连着说。没听清时先等这一轮结束，再用明确的说法重试。
   Give one instruction at a time. Avoid combining opposite actions. If a phrase is missed, wait for the listening window to close before retrying.

**船控会发游戏输入。** 需要正确席位、有效遥测、可用的按键绑定和允许的当前状态。查看、查询和播放只作用于星纬。识别成功与游戏完成操作是两件事。

**Ship controls send game input.** The correct seat, current telemetry, bindings and compatible system state are required. Views, searches and playback affect Star Latitude only. Check the game for the actual result.

## 怎么查 / Finding a phrase

共 88 个指令编号，含唤醒与取消。下表每个编号各列中英文一例。完整离线索引 Eason-060.html 可按关键词、语言、用途、目标和指令编号搜索。

There are 88 command IDs including wake and cancel. Each has a Chinese and an English example below. Search the offline Eason-060.html by phrase, language, role, target or command ID.

| 识别语言 / Language | 完整音频词表 / PCM | 同时在 WinRT 直接词表 / Also in WinRT | 仅 PCM / PCM only |
|---|---:|---:|---:|
| 中文 | 13982 | 13100 | 882 |
| English | 10059 | 10059 | 0 |

数量按原始说法统计，含别名和纠音词，不把前缀排列另算为功能。Windows 的 WinRT 词表容量有限，连说覆盖更少。遇到漏听可分两步唤醒再说，或改用同一行的另一种完整说法。小模型为可选辅助，不能把任意对话变成指令。

Counts include aliases and pronunciation variants. Wake prefixes are not multiplied into the totals. WinRT has a smaller vocabulary and fewer one-shot combinations. Try waking first and speaking separately. The optional keyword model does not support open-ended dictation.

## 唤醒与停听 / Wake and cancel

仅称呼伊森不会发船控。取消只结束当次收音，不能撤回已经发出的操作。

Saying the name alone sends no ship input. Cancel ends listening and cannot undo a command.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 唤醒伊森 / Wake Eason | 唤醒与停听 / Listening | 伊森 | Eason | 58 / 12 | wake |
| 取消本次监听 / Cancel listening | 唤醒与停听 / Listening | 取消 | cancel | 5 / 4 | cancel |

## 电源与飞行 / Power and flight

关引擎和关主电源分开。先确认各系统状态，开门前先解锁。呼叫塔台只发申请，是否获批以游戏为准。

Engines and main power are separate. Check your systems and unlock the doors before opening them. Calling the tower requests clearance. Wait for confirmation in the game.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 开启主电源 / Ship power on | 驾驶员 / Pilot | 打开电源 | ship power on | 46 / 17 | power.on |
| 关闭主电源 / Ship power off | 驾驶员 / Pilot | 关闭电源 | ship power off | 46 / 17 | power.off |
| 开启引擎 / Engines on | 驾驶员 / Pilot | 开启引擎 | engines on | 48 / 24 | engine.on |
| 关闭引擎 / Engines off | 驾驶员 / Pilot | 关闭引擎 | engines off | 48 / 26 | engine.off |
| 开启护盾 / Shields on | 驾驶员 / Pilot | 开启护盾 | shields on | 32 / 16 | shield.on |
| 关闭护盾 / Shields off | 驾驶员 / Pilot | 关闭护盾 | shields off | 32 / 16 | shield.off |
| 开启武器电源 / Weapon power on | 驾驶员 / Pilot | 开启武器电源 | weapon power on | 24 / 17 | weapon.on |
| 关闭武器电源 / Weapon power off | 驾驶员 / Pilot | 关闭武器电源 | weapon power off | 24 / 17 | weapon.off |
| 放下起落架 / Gear down | 驾驶员 / Pilot | 放下起落架 | gear down | 134 / 45 | gear.down |
| 收起起落架 / Gear up | 驾驶员 / Pilot | 收起起落架 | gear up | 136 / 34 | gear.up |
| 开启耦合 / Coupled on | 驾驶员 / Pilot | 开启耦合 | coupled on | 31 / 19 | coupled.on |
| 关闭耦合 / Coupled off | 驾驶员 / Pilot | 关闭耦合 | coupled mode off | 36 / 18 | coupled.off |
| 开灯 / Lights on | 驾驶员 / Pilot | 开灯 | lights on | 22 / 17 | lights.on |
| 关灯 / Lights off | 驾驶员 / Pilot | 关灯 | lights off | 19 / 17 | lights.off |
| 开启垂直起降 / Vertical mode on | 驾驶员 / Pilot | 开启垂直起降 | vertical mode on | 12 / 16 | vtol.on |
| 关闭垂直起降 / Vertical mode off | 驾驶员 / Pilot | 关闭垂直起降 | vertical mode off | 12 / 16 | vtol.off |
| 展开机翼 / Deploy wings | 驾驶员 / Pilot | 展开机翼 | deploy wings | 5 / 7 | wings.open |
| 收起机翼 / Fold wings | 驾驶员 / Pilot | 收起机翼 | fold wings | 6 / 6 | wings.close |
| 打开舱门 / Open the doors | 驾驶员 / Pilot | 打开舱门 | open the doors | 35 / 12 | door.open |
| 关闭舱门 / Close the doors | 驾驶员 / Pilot | 关闭舱门 | close the doors | 35 / 12 | door.close |
| 锁定舱门 / Lock the doors | 驾驶员 / Pilot | 锁定舱门 | lock the doors | 18 / 13 | lock.on |
| 解锁舱门 / Unlock the doors | 驾驶员 / Pilot | 解锁舱门 | unlock the doors | 18 / 13 | lock.off |
| 呼叫塔台 / Call the tower | 驾驶员 / Pilot | 呼叫塔台 | call the tower | 25 / 22 | atc.request |

### 起落架常用说法 / Gear phrases

- **放下起落架 / Gear down**　放下起落架、打开起落架、起落架放下、帮我打开起落架、起落架打开 / gear down · please gear down · can you gear down · landing gear down
- **收起起落架 / Gear up**　收起起落架、起落架升起、帮我收起起落架、起落架收起、起落架收起起落架 / gear up · please gear up · can you gear up · landing gear up

## 量子与模式 / Quantum and modes

切换模式要看当前飞船、设备及飞行状态。量子航行中大部分船控暂停，切换显示单位不改变游戏航线。

Modes depend on your ship, equipment and flight state. Most ship inputs are blocked in quantum travel. Display units do not change the route.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 量子模式 / Quantum mode | 驾驶员 / Pilot | 打开量子 | quantum mode | 48 / 14 | mode.quantum |
| 退出量子导航 / Exit quantum mode | 驾驶员 / Pilot | 关闭量子 | exit quantum mode | 23 / 8 | mode.exitqt |
| 飞行模式 / Flight mode | 驾驶员 / Pilot | 切回飞行模式 | flight mode | 16 / 6 | mode.flight |
| 巡航模式 / Cruise mode | 驾驶员 / Pilot | 切换巡航模式 | cruise mode | 28 / 16 | mode.nav |
| 战斗模式 / SCM mode | 驾驶员 / Pilot | 切换战斗模式 | scm mode | 21 / 12 | mode.scm |
| 武器模式 / Weapons mode | 驾驶员 / Pilot | 切换武器模式 | weapons mode | 30 / 14 | mode.weapons |
| 扫描模式 / Scan mode | 驾驶员 / Pilot | 切换扫描模式 | scan mode | 14 / 10 | mode.scan |
| 采矿模式 / Mining mode | 驾驶员 / Pilot | 切换采矿模式 | mining mode | 23 / 6 | mode.mining |
| 打捞模式 / Salvage mode | 驾驶员 / Pilot | 切换打捞模式 | salvage mode | 23 / 6 | mode.salvage |
| 开启过载保护 / G-safe on | 驾驶员 / Pilot | 开启过载保护 | g safe on | 16 / 12 | gsafe.on |
| 关闭过载保护 / G-safe off | 驾驶员 / Pilot | 关闭过载保护 | g safe off | 16 / 12 | gsafe.off |
| 开启瞄准辅助 / ESP on | 驾驶员 / Pilot | 开启瞄准辅助 | turn on enhanced stick precision | 16 / 6 | esp.on |
| 关闭瞄准辅助 / ESP off | 驾驶员 / Pilot | 关闭瞄准辅助 | turn off enhanced stick precision | 16 / 6 | esp.off |
| 开启近距辅助 / Proximity assist on | 驾驶员 / Pilot | 开启近距辅助 | proximity assist on | 24 / 6 | assist.on |
| 关闭近距辅助 / Proximity assist off | 驾驶员 / Pilot | 关闭近距辅助 | proximity assist off | 24 / 6 | assist.off |
| 开启高级显示 / Advanced HUD on | 驾驶员 / Pilot | 开启高级显示 | advanced hud on | 16 / 6 | hud.on |
| 关闭高级显示 / Advanced HUD off | 驾驶员 / Pilot | 关闭高级显示 | advanced hud off | 16 / 6 | hud.off |

## 炮手与火控 / Gunnery

交替开火控制射击方式，伊森不会替你开炮。看炮手面板不会让你换座。

Staggered fire changes firing mode. Eason does not pull the trigger. Viewing the gunner panel does not change seats.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 开启交替射击 / Staggered fire on | 驾驶员或炮手 / Pilot or gunner | 开启交替射击 | staggered fire on | 57 / 17 | stagger.on |
| 关闭交替射击 / Staggered fire off | 驾驶员或炮手 / Pilot or gunner | 关闭交替射击 | staggered fire off | 57 / 16 | stagger.off |
| 前置瞄准 / Lead pip | 驾驶员或炮手 / Pilot or gunner | 切换前置瞄准 | lead pip | 35 / 16 | lag.off |
| 后置瞄准 / Lag pip | 驾驶员或炮手 / Pilot or gunner | 切换后置瞄准 | lag pip | 35 / 16 | lag.on |
| 开启万向锁定 / Gimbal lock on | 炮手 / Gunner | 打开云台锁定 | gimbal lock on | 24 / 8 | gimbal.on |
| 关闭万向锁定 / Gimbal lock off | 炮手 / Gunner | 关闭云台锁定 | gimbal lock off | 24 / 8 | gimbal.off |
| 开启夜视 / Night vision on | 炮手 / Gunner | 打开夜视 | night vision on | 32 / 12 | amplify.on |
| 关闭夜视 / Night vision off | 炮手 / Gunner | 关闭夜视 | night vision off | 32 / 12 | amplify.off |
| 开启精确瞄准线 / Precision lines on | 炮手 / Gunner | 开启精确瞄准线 | precision lines on | 24 / 6 | lines.on |
| 关闭精确瞄准线 / Precision lines off | 炮手 / Gunner | 关闭精确瞄准线 | precision lines off | 24 / 6 | lines.off |
| 开启独立瞄准点 / Single pips on | 炮手 / Gunner | 开启独立瞄准点 | single pips on | 16 / 6 | single.on |
| 关闭独立瞄准点 / Single pips off | 炮手 / Gunner | 关闭独立瞄准点 | single pips off | 16 / 6 | single.off |
| 开启瞄准点淡出 / Fading pips on | 炮手 / Gunner | 开启瞄准点淡出 | fading pips on | 16 / 6 | fade.on |
| 关闭瞄准点淡出 / Fading pips off | 炮手 / Gunner | 关闭瞄准点淡出 | fading pips off | 16 / 6 | fade.off |
| 炮手面板 / Gunner panel | 星纬显示或播放 / View or play | 打开炮手面板 | gunner panel | 49 / 15 | gunner.open |

## 星图与仪表 / Map and dashboard

星图定位只改变星纬的显示。没有回传的距离、倒计时或任务点不会凭空生成。

Map searches move the display in Star Latitude. Distance, countdowns and waypoints depend on the data available.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 打开星图 / Star map | 星纬显示或播放 / View or play | 打开星图 | star map | 51 / 18 | map.open |
| 关闭星图 / Close map | 星纬显示或播放 / View or play | 关闭星图 | close map | 16 / 7 | map.close |
| 星图定位 / Locate in map | 星纬显示或播放 / View or play | 尼克斯在哪儿 | where is Nyx | 3328 / 2834 | map.place |
| 切换量子单位 / Quantum units | 星纬显示或播放 / View or play | 切换量子单位 | switch quantum units | 9 / 7 | qt.toggle |
| 量子倒计时 / Quantum time | 星纬显示或播放 / View or play | 切换秒数 | show seconds | 21 / 11 | qt.time |
| 量子距离 / Quantum distance | 星纬显示或播放 / View or play | 切换量子距离 | show quantum distance | 21 / 9 | qt.distance |
| 工程面板 / Engineering | 星纬显示或播放 / View or play | 打开工程面板 | engineering | 35 / 14 | engineering.open |
| 任务合约 / Contracts | 星纬显示或播放 / View or play | 打开任务面板 | contracts | 66 / 17 | contract.open |
| 返回仪表 / Go back | 星纬显示或播放 / View or play | 返回 | go back | 8 / 6 | view.back |

## 船内与步行 / Ship and station interiors

选择甲板、房间和步行目的地需要有对应的地图。楼层号、甲板名以当前图为准。

Choose a deck, room or walking destination supported by the current map. Floor numbers and names vary by location.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 舰内导航 / Deck plan | 星纬显示或播放 / View or play | 打开舱位图 | deck plan | 86 / 21 | ship.open |
| 查看货舱 / Cargo hold | 星纬显示或播放 / View or play | 查看货物 | cargo hold | 127 / 30 | cargo.open |
| 医疗舱 / Med bay | 星纬显示或播放 / View or play | 查看医疗舱 | med bay | 59 / 15 | medical.open |
| 医疗复活范围 / Respawn range | 星纬显示或播放 / View or play | 查看医疗复活范围 | respawn range | 63 / 15 | medical.range |
| 本舰武器 / Armory | 星纬显示或播放 / View or play | 查看本舰武器 | armory | 54 / 15 | armory.open |
| 步行导航 / Walking map | 星纬显示或播放 / View or play | 打开步行导航 | walking map | 35 / 15 | walk.open |
| 站内导航 / Station map | 星纬显示或播放 / View or play | 十八区步行导航 | walking map of AREA18 | 184 / 138 | walk.place |
| 下一层 / Next level | 星纬显示或播放 / View or play | 下一层 | next level | 4 / 2 | deck.next |
| 上一层 / Previous level | 星纬显示或播放 / View or play | 上一层 | previous level | 4 / 2 | deck.previous |
| 上楼 / Go up | 星纬显示或播放 / View or play | 上楼 | go upstairs | 5 / 2 | deck.up |
| 下楼 / Go down | 星纬显示或播放 / View or play | 下楼 | go downstairs | 5 / 2 | deck.down |
| 切换楼层 / Switch level | 星纬显示或播放 / View or play | 切到第二层 | second deck | 270 / 230 | deck.level |
| 查看甲板 / Deck plan | 星纬显示或播放 / View or play | 切到上层甲板 | switch to Upper deck | 468 / 276 | deck.name |

## 价格与资料 / Prices and reference

价格和店铺来自离线资料。查无记录不代表停售，成交前请核对游戏内终端。

Shop and price data come from the offline catalogue. Missing listings do not establish availability. Check the in-game terminal before buying.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 舰船售价与售点 / Ship prices | 星纬显示或播放 / View or play | 北极星多少钱 | how much is the Polaris | 2586 / 2580 | ship.price |
| 出厂武器 / Stock weapons | 星纬显示或播放 / View or play | 北极星的武器配置 | show Polaris weapons | 1650 / 1541 | ship.weapons |
| 本地售船 / Ships for sale | 星纬显示或播放 / View or play | 奥里森卖什么船 | what ships are sold at Orison | 546 / 260 | site.ships |
| 配件商店 / Parts shops | 星纬显示或播放 / View or play | 炽天使空间站卖什么配件 | what parts are sold at Seraphim Station | 546 / 312 | site.parts |
| 量子引擎售点 / Drive shops | 星纬显示或播放 / View or play | 一级量子引擎哪里买 | where to buy a size one quantum drive | 512 / 112 | drive.shop |
| 矿表 / Ore list | 星纬显示或播放 / View or play | 查看矿表 | mineral list | 18 / 11 | mineral.list |
| 矿物分布 / Ore locations | 星纬显示或播放 / View or play | 量子矿在哪挖 | find Quantainium | 261 / 185 | mineral.find |

## 导览与简报 / Tours and briefings

只播放已有且适用于当前岗位、地点或合约的内容。没有匹配片段时可换用当前任务或地点的说法。

Playback requires an existing clip for the seat, location or contract. You can request the tracked mission or current location directly.

| 功能 / Function | 使用条件 / Role | 中文示例 | English example | 说法数 中 / 英 · Variants ZH / EN | ID |
|---|---|---|---|---:|---|
| 播放简报 / Play briefing | 星纬显示或播放 / View or play | 重播任务 | replay the briefing | 777 / 354 | film.play |
| 登舰导览 / Ship tour | 星纬显示或播放 / View or play | 播放舰船导览 | start tour | 433 / 277 | tour.play |

### 导览与影片索引 / Playback targets

| 内容 / Target | 中文示例 | English example |
|---|---|---|
| 当前岗位 / Current role | 播放舰船导览 | start tour |
| 舰长 / Captain | 打开舰长导览 | open the tour for the captain |
| 驾驶员 / Pilot | 打开驾驶员导览 | open the tour for the pilot |
| 追踪中的合约 / Tracked contract | 打开任务PV | open mission PV |
| 最近一次 / Most recent | 重播 | replay |
| 所在地点 / Current location | 打开地点介绍 | open location introduction |
| 尼克斯 I / Nyx I | 重播尼克斯一 | replay nyx one |
| 围攻奥里森 / Siege of Orison | 重播围攻奥里森 | replay siege of orison |
| 战术打击群 / Tactical Strike Group | 重播战术打击群 | replay tactical strike group |
| 哈索尔 / Hathor | 重播哈索尔 | replay hathor |
| 玛瑙 / Onyx | 重播玛瑙 | replay onyx |

## 资料范围 / Coverage

各目标按游戏词表中的独立参数统计。别名、编号和相对层数可能指向同一对象，数字不能当作可飞船只或已建模地点总数。

The counts below are distinct vocabulary parameters. An alias, a numbered deck or a relative floor can point to the same object. These are not counts of available ships or modelled locations.

| 查询 / Query | 中文 | English |
|---|---:|---:|
| 星图定位 / Locate in map | 555 | 555 |
| 站内导航 / Station map | 46 | 46 |
| 切换楼层 / Switch level | 41 | 41 |
| 查看甲板 / Deck plan | 117 | 138 |
| 舰船售价与售点 / Ship prices | 256 | 256 |
| 出厂武器 / Stock weapons | 256 | 256 |
| 本地售船 / Ships for sale | 50 | 50 |
| 配件商店 / Parts shops | 50 | 50 |
| 量子引擎售点 / Drive shops | 4 | 4 |
| 矿表 / Ore list | 1 | 1 |
| 矿物分布 / Ore locations | 28 | 37 |
| 播放简报 / Play briefing | 8 | 8 |
| 登舰导览 / Ship tour | 3 | 3 |

词表来源为 voice-library.cjs 的游戏 pcmItems 和 voice-engine.cjs 的 WinRT 直接词表。可从项目根目录运行以下命令重建两份手册。

Both guides are generated from the game PCM vocabulary and the WinRT direct list. Rebuild from the project root with the following command.

    node tools/wake-060/game-guide.cjs
