# 站内步行导航与争夺区分区图

更新于 2026-12-26。以下验证在隔离浏览器、演示数据和发布页既有路径数据上完成。还没跟随真人逐站进游戏走完所有路线。

## 站内导视

仪表盘进入步行导航，站名下方是路线。点击地图里的地点设起点和目的地。列夫斯基可点分层卡放大。转弯、实际门位和行走距离以游戏里的标牌为准。系统不推断玩家已经持卡或门已开。

- `v5/station-guide.js` 登记空间站、服务区和别名。六角湾单列，区分抵达厅、主大厅与商店。Green Imperial Medical 的准确楼层证据不足，虚线只提示跟随医疗标牌。依据包括 [RSI 参访记录](https://robertsspaceindustries.com/en/comm-link/spectrum-dispatch/16620-Observist-Dark-Grim-HEX)、[Grim HEX](https://starcitizen.tools/Grim_HEX) 与 [Green Imperial Medical](https://starcitizen.tools/Green_Imperial_Medical)。
- `v5/ground-data.js` 保留列夫斯基中央电梯四层。L00 地表停机坪、主气闸、货运，L01 居住、医院、机库及售船，L02 大集市，L03 精炼。依据 [Levski](https://starcitizen.tools/Levski)。废墟站 05 和 06 均经定时门，05 另需密室卡。定时门仅向金库内放行。
- `v5/ground.js` 的 `directoryDiagram` 将站内换乘画在同一画布，按钮「原图」可随时返回先前示意，起点和目的地保留。选择另一层并不会把玩家位置改到那层。

## 分区示意

- `v5/field-guides.js` 的 `charts` 使用地标键名指定图面坐标和主路径明暗。若地标改名、增加或未知，沿用原示意。游戏门禁、方向和查路仍由原来的地标图决定。这里的分区号不代表游戏真实楼层编号。
- `v5/field-atlas.js` 的 `drawDistrict` 只画已有同层连线，换层点用虚环标记，空间允许时显示目标分区的快捷按钮。选起终点后高亮可达路径，切换「原图／分区」可以比对。关闭后不向外传输地图或位置。
- C1 至 C3 覆盖死局空间站的东、北入口，蓝卡机、红门、南北单向梯与 01 至 03。O1 至 O3 覆盖轨道讣闻站的三个入口、西翼 04 与机库 07。R1、R2 覆盖废墟站的三处取卡点、定时门、金库 05 和 06。S1、S2 为主管站的取卡路线。另有玛瑙设施 7 张分区图。路线依据 [Citadel 争夺区指南](https://www.citadelsc.com/en/guides/contested-zones) 与 [Executive Hangars 指南](https://starcitizen.tools/Guide:Executive_Hangars)。其余原始索引在 `v5/field-index.js` 与 `SOURCES.md`。
- `v5/field-plans.js` 是公开包的占位文件。本次没有导入外部平面图坐标或添加臆测通道。

## 复测

| 命令 | 本轮验证 |
|---|---|
| `node tools/test-tour-directories.cjs` | 52 个入口，另测列夫斯基 4 层，6 种屏幕、中英文共 672 例。检查名称、边界、文字碰撞、切换、键盘操作和原图回退。 |
| `node tools/test-field-guides.cjs` | 10 条正反向路径、17 分区、10 个尺寸、双语共 340 视图。2,280 个标签均可见，未发现文本越界、重叠或布局裁切。 |
| `node tools/test-tour-cz.cjs --check=1 --only=check,orbit,ruin,super,onyx --sizes=1440x900,390x844,844x390,320x568,568x320` | 重跑加 `--en=1`。逐张检查图块边界、可返回性、节点和连线集合一致。 |
| `node tools/test-tour-stations.cjs --rev=04 --sizes=1440x900,390x844,844x390` | 在 `out/qa1226` 生成 `tour-way-*` 站内导视与内部面板截图。 |

## 下一批空间站分层

本轮站内布局已获用户确认，保留现版和原图切换。下一批再按舰船分层标准做站内导航，每座空间站给一张总览和每个实际楼层各一张独立图。先用实机楼层指示、电梯停靠、录屏和可核实的公开资料对照，记录版本、上下层连接、转向和入口，再还原建筑分区、主廊、侧道、楼梯与升降梯。地图内统一朝向、层名、连接编号和站点名称。只有示意依据的区域标明范围，未证实的通路保持空缺。

首批可按六角湾、列夫斯基及争夺区顺序复核。保留这一批已审图供并排比较，待总览和分层版确认后再切换，不提前替换当前站内图。
