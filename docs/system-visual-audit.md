# 星图、地标与遥测界面核对

本页随本地审阅稿维护。地点图片是地标辨认示意，不能替代进近图、机场平面图或进站引导。未经核实的任务点不会借用另一个站点的外观。

## 核对方法

1. 在星图里搜索地名，点选地标，或在详情中点「查看地标」。地标左边保留名称，右边显示建筑主体。点返回星图可继续拖动。
2. 默认单指拖动旋转，双指缩放。十字键切换平移，圆箭头环绕，定位键复位。桌面可滚轮缩放。星图根据本地数据里的空间坐标计算透视、遮挡与点击命中。相机移动仅供观察，图上行星、轨道圈和标注做了可视性调整。
3. 地标视差独立于星图坐标。远景、中景和主体跟随同一视角按景深偏移。德雷克保留低彩线稿。系统开启减少动态效果时，自动动画静止，仍可手动查看。
4. 首轮只用文字生成的两个空港构图已弃用。复核后的两幅插画使用实机图作为生成节点的图片输入，白底交付后分别去底、调色、叠加环境。源图来自较早的版本，保留建筑特征，不保证与当前补丁完全重合。应用未附参考截图。

## 地标

奥里森采用 2021 年的外景，十八区采用 2019 年的 3.5 版航拍。另对照 [Star Docs 的 Alpha 4.1 四城俯视与斜视图](https://docs.sc/topics/navigation/find-spaceport/)。奥里森的输入图只覆盖多臂空港的一组支臂。十八区的辨识点是红白相间的宽甲板。新巴贝奇和洛维尔分别核对雪坡与冰湖的相对位置、泰莎太空港与赫斯顿高楼的前后关系。4.1 图仅用于核对，未输入生成工具。

| 所在地 | 参考 | 画面核对点 | 处理方式 |
|---|---|---|---|
| 奥里森 · 奥古斯特·邓洛太空港 | [图 1](https://starcitizen.tools/File:Crusader-orison-spaceport-exterior-01.jpg) · [图 2](https://starcitizen.tools/File:Crusader-orison-spaceport-exterior-02.jpg) · [图 3](https://starcitizen.tools/File:Crusader-orison-cloudview-exterior-01.jpg) | 偏置主楼、长廊、支臂与悬浮平台 | 首图作漫创图片输入。后两张仅参考 |
| 十八区 · 莱克纪念太空港 | [图 1](https://starcitizen.tools/File:Arccorp-area18-spaceport-aerial01-3.5.jpg) · [图 2](https://starcitizen.tools/File:Riker_Memorial_Spaceport_Above.jpg) | 斜向红色机坪、长条甲板、两侧廊桥与城市天际线 | 首图作漫创图片输入。第二张仅参考 |
| 洛维尔 · 泰莎太空港 | [图 1](https://starcitizen.tools/File:Lorville-TeasaSpaceport-Overview-Daytime-Alpha3.17.jpg) · [图 2](https://starcitizen.tools/File:Teasa_Spaceport,_Lorville,_Alpha_4.0.jpg) | 总部的梯形剪影与前方机坪、长廊和高架 | 矢量分层示意 |
| 新巴贝奇星际太空港 | [图 1](https://starcitizen.tools/File:Microtech-new-babbage-spaceport-03.jpg) | 积雪山脊、高台和盘顶塔楼 | 矢量分层示意 |
| 列夫斯基 | [图 1](https://starcitizen.tools/File:Levski_-_Above_complex.jpg) · [图 2](https://starcitizen.tools/File:Levski_-_Low_view_with_murial_in_the_distance.jpg) | 不规则开挖地表、深坑和向外延伸的通道 | 矢量分层示意 |
| 死局空间站 | [图 1](https://starcitizen.tools/File:Cutter_Approaching_Checkmate_Station.png) · [图 2](https://starcitizen.tools/File:Pyro-checkmate-station-exterior-4.0PTU.jpg) | 偏置主轴、暖色轮缘及断续桁架 | 矢量分层示意 |
| 轨道激光平台 | [图 1](https://starcitizen.tools/File:Lamina_OLP,_Daymar,_and_Crusader.jpg) | 环架、桁架与行星边沿 | 共用结构。4 个地点有独立名称和归属天体 |
| ASD 玛瑙设施 | [图 1](https://starcitizen.tools/File:Outside-asd-delving-2.webp) | 低矮入口、外部坡道、顶部信标 | 共用结构。120 个站点未逐站勘测地形 |

两幅空港插画的参考图作者均为 **Jonrellim**。衍生图片同样采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。署名与改动说明见 [SOURCES.md](../SOURCES.md)。程序生成的远近层与上游抵达字幕无关。

## 天体颜色

这是参考画面到界面配色的对应表。颜色是高光、基调、暗部及可选地表配色。光照、大气和摄影曝光会改变实际观感。纹理由代码生成，不代表实际海岸、云系或可着陆区域。以下参考涵盖不同版本和公开预览。

[尼克斯一实机参考一](https://www.bilibili.com/video/BV1gnUyz7EJQ/)的 00:52、01:25、04:08 以及[参考二](https://www.bilibili.com/video/BV1y8U9zwEEo/)的 00:35、02:30 用于检查海面、植被和云层。尼克斯二仅找到概念、[预览和地表画面](https://starcitizen.tools/Category:Nyx_II_images)，保留中性网格。尼克斯三采用公开轨道预览，仍待正式服确认。

| 天体 | 调色参考 | 使用的界面色值 | 备注 |
|---|---|---|---|
| [Hurston](https://starcitizen.tools/Hurston) | [配色图](https://starcitizen.tools/File:Hurston-4.3.jpg) | #eee3c0 · #9d9981 · #493d35 | 轨道或外观参考 |
| [Crusader](https://starcitizen.tools/Crusader) | [配色图](https://starcitizen.tools/File:Crusader-4.3.jpg) | #f2eee3 · #c89ca8 · #58475e | 轨道或外观参考 |
| [ArcCorp](https://starcitizen.tools/ArcCorp_%28planet%29) | [配色图](https://starcitizen.tools/File:ArcCorp-4.3.jpg) | #ccd1bd · #748782 · #303e42 | 轨道或外观参考 |
| [microTech](https://starcitizen.tools/MicroTech_%28planet%29) | [配色图](https://starcitizen.tools/File:MicroTech-4.3.jpg) | #f4ede8 · #b1c5df · #425978 | 轨道或外观参考 |
| [Pyro I](https://starcitizen.tools/Pyro_I) | [配色图](https://starcitizen.tools/File:Pyro-PyroI-orbit-4.0PTU.jpg) | #bde9ff · #209ae9 · #123170 | 轨道或外观参考 |
| [Monox](https://starcitizen.tools/Monox) | [配色图](https://starcitizen.tools/File:Pyro-Monox-orbit-4.0PTU_11.jpg) | #dfcbd9 · #ac8ea9 · #48475b | 轨道或外观参考 |
| [Bloom](https://starcitizen.tools/Bloom) | [配色图](https://starcitizen.tools/File:Pyro-bloom-orbit-4.0PTU_01.jpg) | #f0e6d9 · #578cc5 · #254675 | 轨道或外观参考 |
| [Pyro IV](https://starcitizen.tools/Pyro_IV) | [配色图](https://starcitizen.tools/File:Pyro-PyroIV-orbit-4.0PTU.jpg) | #ecd1b9 · #4eabb3 · #864c48 | 派罗五的伴星视图 |
| [Pyro V](https://starcitizen.tools/Pyro_V) | [配色图](https://starcitizen.tools/File:Pyro-PyroV-orbit-4.0PTU.jpg) | #faf4b5 · #ced978 · #608258 | 轨道或外观参考 |
| [Terminus](https://starcitizen.tools/Terminus) | [配色图](https://starcitizen.tools/File:Pyro-Terminus-orbit-4.0PTU.jpg) | #decdbd · #927d70 · #453837 | 轨道或外观参考 |
| [Nyx I](https://starcitizen.tools/Nyx_I) | [配色图](https://starcitizen.tools/File:Nyx_I_low_orbit_view_1_-_CitizenCon_2025_-_Genesis_work_in_progress.png) | #e1effe · #3c85b7 · #142f59 · #6f986f | 另核对两段实机画面 |
| [Nyx II](https://starcitizen.tools/Nyx_II) | [概念图](https://starcitizen.tools/File:Nyx_II_concept_art.png) | 线框 | 待核实轨道色 |
| [Nyx III](https://starcitizen.tools/Nyx_III) | [配色图](https://starcitizen.tools/File:Nyx_III_orbital_view.jpg) | #c5eafa · #78afca · #254574 | 仅公开预览 |
| [Delamar](https://starcitizen.tools/Delamar) | [配色图](https://starcitizen.tools/File:Delamar2024.png) | #9aa8ae · #586678 · #212c40 | 小行星 |
| [Adir](https://starcitizen.tools/Adir) | [配色图](https://starcitizen.tools/File:Adir;_moon_of_Pyro_V.png) | #f2c796 · #bf8567 · #473d46 | 轨道或外观参考 |
| [Ignis](https://starcitizen.tools/Ignis) | [配色图](https://starcitizen.tools/File:Ignis_and_Pyro_V.png) | #f9da9c · #d69752 · #653f36 | 轨道或外观参考 |
| [Vatra](https://starcitizen.tools/Vatra) | [配色图](https://starcitizen.tools/File:Pyro-PyroV-Vatra-orbit-4.0PTU.jpg) | #d9d7ba · #97a491 · #4f5150 | 轨道或外观参考 |
| [Vuur](https://starcitizen.tools/Vuur) | [配色图](https://starcitizen.tools/File:Pyro-PyroV-Vuur-orbit-4.0PTU.jpg) | #eaefe5 · #c4cbc1 · #636a63 | 轨道或外观参考 |
| [Fairo](https://starcitizen.tools/Fairo) | [配色图](https://starcitizen.tools/File:Pyro-PyroV-Fairo-orbit-4.0PTU.jpg) | #fc9e67 · #c54a42 · #662e45 | 轨道或外观参考 |
| [Fuego](https://starcitizen.tools/Fuego) | [配色图](https://starcitizen.tools/File:Pyro-PyroV-Fuego-orbit-4.0PTU.jpg) | #eac27c · #af9f84 · #504d48 | 轨道或外观参考 |
| [Arial](https://starcitizen.tools/Arial) | [配色图](https://starcitizen.tools/File:Stanton-hurston-arial-orbit-3.17.jpg) | #ffdb78 · #e68c29 · #763e14 | 轨道或外观参考 |
| [Aberdeen](https://starcitizen.tools/Aberdeen) | [配色图](https://starcitizen.tools/File:Aberdeen-4.3.jpg) | #f2d58a · #b8944c · #65502e | 轨道或外观参考 |
| [Ita](https://starcitizen.tools/Ita) | [配色图](https://starcitizen.tools/File:Stanton-hurston-ita-orbit-3.17.jpg) | #ccd3c9 · #869a8a · #474747 | 轨道或外观参考 |
| [Magda](https://starcitizen.tools/Magda) | [配色图](https://starcitizen.tools/File:Stanton-hurston-magda-orbit-3.17.jpg) | #f5d6c7 · #cf9182 · #5b5361 | 轨道或外观参考 |
| [Wala](https://starcitizen.tools/Wala) | [配色图](https://starcitizen.tools/File:Stanton-arccorp-wala-orbit-3.12.jpg) | #dfe7eb · #758194 · #394358 | 轨道或外观参考 |
| [Lyria](https://starcitizen.tools/Lyria) | [配色图](https://starcitizen.tools/File:Stanton-arccorp-lyria-orbit-3.12.jpg) | #eff5ff · #95b8d8 · #3b5979 | 轨道或外观参考 |
| [Calliope](https://starcitizen.tools/Calliope) | [配色图](https://starcitizen.tools/File:Calliope-orbit1.png) | #e9f7fc · #aecae1 · #556179 | 轨道或外观参考 |
| [Euterpe](https://starcitizen.tools/Euterpe) | [配色图](https://starcitizen.tools/File:Euterpe-orbit1.png) | #fcfbff · #c9cde2 · #6d7787 | 轨道或外观参考 |
| [Clio](https://starcitizen.tools/Clio) | [配色图](https://starcitizen.tools/File:Clio-orbit.png) | #efe0dd · #9db4b1 · #596766 | 轨道或外观参考 |
| [Yela](https://starcitizen.tools/Yela) | [配色图](https://starcitizen.tools/File:Stanton-crusader-yela-orbit-3.8.0.jpg) | #e0ecf5 · #92aec4 · #37495d | 轨道或外观参考 |
| [Daymar](https://starcitizen.tools/Daymar) | [配色图](https://starcitizen.tools/File:Stanton-crusader-daymar-3.8.0.jpg) | #eac6b2 · #b88570 · #65433a | 轨道或外观参考 |
| [Cellin](https://starcitizen.tools/Cellin) | [配色图](https://starcitizen.tools/File:Stanton-crusader-cellin-orbit-3.8.0.jpg) | #d8e4ec · #8a9ba8 · #425160 | 轨道或外观参考 |

## 炮手与告警

[官方 SDK 5.0](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/) 的座席、角色和炮塔状态用于识别炮手。座位名称和武器组来自本机遥测。名称与本地武器目录唯一匹配时才显示规格和峰值参考。缺型号、弹量、逐炮温度时不按驾驶员读数或预设猜值。没有可用字段时只能显示状态及可用信息。实船多人、遥控炮塔仍需回归。

告警音效位于副屏与动画下方，默认关闭。每类可选静音、电脑或配对的控制手机。手机首次播放需用户手势和前台页面。退出或断开时不积压告警。导弹按实际来袭信号提示，不推断瞄准锁定。紧急弹射为船体不高于 10% 的提示，不触发弹射。近地提示是基于有效离地高度和下降速度的本地估计。高度不高于 120 米、下降速度至少 12 米/秒时按持续时间判定。接近障碍物和系统故障读取对应警告灯。
