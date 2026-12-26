# 固定货格与配载核对

船内导航页 → 配载 → 选择全船或一个独立货格 → 选单规格或混装。两种范围各保留自己的方案。选择「看排箱」检查当前区域，点另一处货格可换区。图中格子采用 SCU 单位。标注数值为容积，不代表门洞净空或已装入的货物。

## 使用边界

- 只为有货格数据的船型显示入口。以下记录含衍生型。其他同型引用会显示「同型参考」。无资料的船型、矿袋、临时地板、回收输出口和无固定网格的车位不计。模块船需核对所装模块。
- [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/) 用于核对格子尺寸和相对位置。[SC Cargo](https://sc-cargo.space/) 用于补充箱规限制和有尺寸的分区。并参阅 [frosty024 货格手册](https://github.com/frosty024/Cargo_Grid_Reference_Guide)。资料为参考快照，不保证与每次补丁一致。原站图、三维模型与源程序不随本表分发。
- 111 条记录，331 个独立货格。83 条有 SC Finder 尺寸。42 条多区记录有 219 组相对位置。铁甲及突袭另绘俯视图。没有位置数据时只画实测尺寸的箱组，或按资料序号区分，避免臆造舱门、左右舷和通路。
- 轴架纵深不同的货轮 B、C 将前组和后组分开，从舰艉朝舰艏查看。其余分布图采用等轴方向示意。货格视图只画货格，实际驾驶视角和船体比例请以游戏为准。
- 单种箱规按每层矩形切分，允许底面旋转和多种排向。混装从大到小尝试，保持支撑且不跨独立货格。显示一个可行方案，不能保证所有混装达到最优。琥珀色表示本方案有剩余箱，红色表示所选总量超过货格容积。没有获得多任务清单，本工具不把单个跟踪目标当成全部任务。
- 箱规采用 1、2、4、8、16、24、32 SCU，格长宽高分别为 1×1×1、2×1×1、2×2×1、2×2×2、4×2×2、6×2×2、8×2×2。表中「≤」为单箱的保守规格上限。安装和搬运条件以游戏为准。

## 重点船型

| 区域 | 数量与尺寸 | 2 SCU | 8 SCU | 32 SCU |
|---|---|---|---|---|
| 铁甲和突袭的左前、右前 | 每侧 20×6×6，共 1,440 SCU | 每侧 360 箱 | 每侧 90 箱 | 每侧 18 箱 |
| 铁甲的左后、右后 | 每侧 10×6×6，共 720 SCU | 每侧 180 箱 | 每侧 45 箱 | 每侧 9 箱 |
| 铁甲保密仓 | 5 格，每格 2×2×2，共 40 SCU | 每格 4 箱 | 未计入 | 未计入 |
| 突袭后车位 | 两个车位，无后货格 | 0 | 0 | 0 |

铁甲 [32 SCU 实装参考](https://www.reddit.com/r/starcitizen/comments/1taxypi/filled_the_ironclad_with_32scu_boxes/) 和[保密仓搬运反馈](https://www.reddit.com/r/starcitizen/comments/1tbex9f/ironclad_secure_cargo_storage/)。铁甲单一 32 SCU 规格按 54 箱估算，突袭为 36 箱。两者不共享后货格。

银河按模块识别。空载模块或未识别时只计机库 64 SCU，医疗模块加整备室 4，合计 68。货运模块两舷各 256，中央货梯标准两层 144，模块共 656，加机库 64 后全船 720。手动选择三层试排才把中央货梯按 216 计算，合计 792，不保证支持自动装卸。切回标准保留箱数，超出时提示核对。[船型资料](https://starcitizen.tools/RSI_Galaxy) · [第三层实测讨论](https://www.reddit.com/r/starcitizen/comments/1xy3j8x/galaxy_changes_50_ptu/) · [自动装卸讨论](https://www.reddit.com/r/starcitizen/comments/1ycgwf1/my_galaxy_can_haul_as_much_as_your_ironclad/)。

[毛虫资料](https://starcitizen.tools/Caterpillar) 与本地遥测表均列长 111.5 米、高 13.4 米，本次纠正船型表中混用的长度。装箱依赖分区尺寸，不依赖船体总长。

## 逐条核对

舰船表与货格和不相等时单独标示。货格栏中同尺寸同限制的项目合并计数。三维分布图只使用对应货格的位置及朝向。具体区域名和限制见 [本地表](../MERIDIAN-1.2/app/src/renderer/v5/freight-grids.js)。

| 船型 | 舰船表 SCU | 试排 SCU | 分区尺寸 | 资料 | 图示或差异 |
|---|---:|---:|---|---|---|
| AEGS 复仇者 泰坦 / Avenger Titan | 8 | 8 | 4×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-avenger-titan/) | 按格 |
| AEGS 复仇者 泰坦变节者 / Avenger Titan Renegade | 8 | 8 | 4×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-avenger-titan-renegade/) | 按格 |
| AEGS 锤头鲨 / Hammerhead | 64 | 64 | 8×4×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-hammerhead/) | 按格 |
| AEGS 伊德里斯-M / Idris-M | 1326 | 1326 | 4×4×4 × 16 格 · 5×14×2 ≤16 · 4×18×2 ≤16 · 5×1×2 ≤16 · 2×1×2 ≤16 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-idris-m/) | 分区图 |
| AEGS 伊德里斯-P / Idris-P | 1374 | 1374 | 4×4×4 × 16 格 · 5×14×2 ≤16 · 4×18×2 ≤16 · 5×1×2 ≤16 · 2×1×2 ≤16 × 2 格 · 2×3×2 ≤2 × 4 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-idris-p/) | 分区图 |
| AEGS 回收者 / Reclaimer | 420 | 420 | 2×3×3 ≤16 × 4 格 · 3×3×3 ≤16 × 4 格 · 5×7×2 ≤16 × 2 格 · 5×5×2 ≤16 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-reclaimer/) | 分区图 |
| AEGS 救赎者 / Redeemer | 2 | 2 | 1×1×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-redeemer/) | 按格 |
| AEGS 报复者 / Retaliator | 102 | 74 | 6×3×2 · 6×2×2 · 1×2×2 · 5×1×2 | [SC Cargo](https://sc-cargo.space/) | 货运模块参考 · 容量有出入 |
| AEGS 激光鲨 / Tiburon | 64 | 64 | 8×4×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/aegis-tiburon/) | 按格 |
| ANVL 阿斯加德 / Asgard | 180 | 180 | 9×5×4 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/anvil-asgard/) | 按格 |
| ANVL C8 双鱼座 / C8 Pisces | 4 | 4 | 2×1×1 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/anvil-c8-pisces/) | 分区图 |
| ANVL C8X 双鱼座 远征 / C8X Pisces Expedition | 4 | 4 | 2×1×1 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/anvil-c8x-pisces-expedition/) | 分区图 |
| ANVL 克拉克 / Carrack | 457 | 456 | 4×4×4 × 6 格 · 3×4×2 ≤8 × 3 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/anvil-carrack/) | 分区图 · 容量有出入 |
| ANVL 克拉克 远征 / Carrack Expedition | 457 | 456 | 4×4×4 × 6 格 · 3×4×2 ≤8 × 3 格 | [SC Cargo](https://sc-cargo.space/) | 同型货格参考 · 容量有出入 |
| ANVL 克拉克 远征 含 C8X / Carrack Expedition w/C8X | 456 | 456 | 4×4×4 × 6 格 · 3×4×2 ≤8 × 3 格 | [SC Cargo](https://sc-cargo.space/) | 同型货格参考 |
| ANVL 克拉克 含 C8X / Carrack w/C8X | 456 | 456 | 4×4×4 × 6 格 · 3×4×2 ≤8 × 3 格 | [SC Cargo](https://sc-cargo.space/) | 同型货格参考 |
| ANVL F7C 大黄蜂 Mk I / F7C Hornet Mk I | 2 | 2 | 1×2×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| ANVL F7C 大黄蜂 Mk II / F7C Hornet Mk II | — | 2 | 1×2×1 | [SC Cargo](https://sc-cargo.space/) | 按格 · 额定待确认 |
| ANVL HM6 辅助军 / HM6 Auxilia | — | 2 | 2×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 · 额定待确认 |
| ANVL 解放者 / Liberator | 400 | 400 | 4×8×4 · 6×8×4 · 5×4×4 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| ANVL 圣骑士 / Paladin | 4 | 4 | 4×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/anvil-paladin/) | 按格 |
| ANVL 女武神 / Valkyrie | 90 | 90 | 5×6×3 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/anvil-valkyrie/) | 按格 |
| ANVL 女武神 解放者版 / Valkyrie Liberator Edition | 90 | 90 | 6×5×3 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| ARGO 鼹鼠 炭黑 / Argo Mole Carbon Edition | 32 | 32 | 4×4×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-mole/) | 按格 |
| ARGO 鼹鼠 岩白 / Argo Mole Talus Edition | 32 | 32 | 4×4×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-mole/) | 按格 |
| ARGO 工程车 / CSV-SM | 4 | 4 | 2×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-csv-sm/) | 按格 |
| ARGO 鼹鼠 / MOLE | 32 | 32 | 4×4×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-mole/) | 按格 |
| ARGO 飞蛾 / MOTH | 320 | 224 | 4×4×2 ≤16 · 6×4×4 ≤8 · 4×6×4 ≤8 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-moth/) | 分区图 · 容量有出入 |
| ARGO 小黄车 / MPUV | 16 | 16 | 4×2×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-mpuv-tractor/) | 按格 |
| ARGO 小黄车 货运 / MPUV Cargo | 2 | 2 | 2×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-mpuv-cargo/) | 按格 |
| ARGO 木筏 / RAFT | 224 | 192 | 12×8×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-raft/) | 按格 · 容量有出入 |
| ARGO 拖船 / SRV | 12 | 12 | 3×4×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/argo-srv/) | 按格 |
| CNOU 野马 阿尔法 / Mustang Alpha | 4 | 4 | 1×4×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/c-o-mustang-alpha/) | 按格 |
| CNOU 野马 阿尔法 维护者 / Mustang Alpha Vindicator | 4 | 4 | 4×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| CNOU 游牧者 / Nomad | 24 | 24 | 4×3×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/c-o-nomad/) | 按格 |
| CRUS A2 大力神 / A2 Hercules | 216 | 216 | 18×6×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/crusader-a2-hercules-starlifter/) | 按格 |
| CRUS C1 星灵 / C1 Spirit | 64 | 64 | 8×2×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/crusader-c1-spirit/) | 分区图 |
| CRUS C2 大力神 / C2 Hercules | 696 | 696 | 15×8×4 · 9×6×4 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/crusader-c2-hercules-starlifter/) | 分区图 |
| CRUS 无畏 / Intrepid | 8 | 8 | 4×1×1 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/crusader-intrepid/) | 分区图 |
| CRUS M2 大力神 / M2 Hercules | 522 | 522 | 15×8×3 · 9×6×3 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/crusader-m2-hercules-starlifter/) | 分区图 |
| CRUS 水星快递 / Mercury | 114 | 114 | 6×6×3 · 3×1×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/crusader-mercury-star-runner/) | 分区图 |
| DRAK 毛虫 / Caterpillar | 576 | 576 | 4×5×3 · 2×5×2 · 6×4×4 × 4 格 · 1×4×2 × 4 格 · 5×1×4 × 4 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-caterpillar/) | 分区图 |
| DRAK 快帆 / Clipper | 12 | 12 | 3×2×2 ≤2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-clipper/) | 按格 |
| DRAK 海盗船 / Corsair | 72 | 72 | 6×4×3 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-corsair/) | 按格 |
| DRAK 黑弯刀 / Cutlass Black | 46 | 46 | 5×4×2 · 3×1×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-cutlass-black/) | 分区图 |
| DRAK 蓝弯刀 / Cutlass Blue | 12 | 12 | 3×1×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-cutlass-blue/) | 分区图 |
| DRAK 红弯刀 / Cutlass Red | 12 | 12 | 3×1×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-cutlass-red/) | 分区图 |
| DRAK 小刀 / Cutter | 4 | 4 | 1×2×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-cutter/) | 按格 |
| DRAK 小刀 漫步者 / Cutter Rambler | 2 | 2 | 1×1×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-cutter-rambler/) | 按格 |
| DRAK 小刀 侦察 / Cutter Scout | 2 | 2 | 1×1×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-cutter-scout/) | 按格 |
| DRAK 魔像 OX / Golem OX | 64 | 64 | 8×4×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-golem-ox/) | 按格 |
| DRAK 铁甲 / Ironclad | 2200 | 2200 | 20×6×6 × 2 格 · 10×6×6 × 2 格 · 2×2×2 ≤2 × 5 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-ironclad/) | 俯视图 |
| DRAK 铁甲突袭 / Ironclad Assault | 1440 | 1440 | 20×6×6 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-ironclad-assault/) | 俯视图 |
| DRAK 骡子 / Mule | 1 | 1 | 1×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-mule/) | 按格 |
| DRAK 秃鹫 / Vulture | 12 | 12 | 3×2×2 ≤1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/drake-vulture/) | 按格 |
| ESPR 徘徊者 多功能 / Prowler Utility | 32 | 32 | 4×2×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/esperia-prowler-utility/) | 分区图 |
| GAMA 混元 / Hyūn | 32 | 32 | 4×4×2 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| GAMA 锐伦 / Railen | 640 | 640 | 8×4×4 × 4 格 · 8×4×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/gatac-railen/) | 分区图 |
| GAMA 速伦 / Syulen | 6 | 6 | 1×1×1 × 6 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/gatac-syulen/) | 分区图 |
| GAMA 缇律 / Tyilui | 96 | 96 | 6×4×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/gatac-tyilui/) | 分区图 |
| GREY 锈刃 / Shiv | 32 | 32 | 8×2×2 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| GRIN 移动制造中心 / MFC | — | 2 | 1×2×1 | [SC Cargo](https://sc-cargo.space/) | 按格 · 额定待确认 |
| GRIN 多用途车 / UTV | 1 | 1 | 1×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/greycat-utv/) | 按格 |
| MISC 财运 / Fortune | 16 | 16 | 3×2×1 ≤1 × 2 格 · 2×2×1 ≤1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-fortune/) | 分区图 |
| MISC 自由枪骑兵 / Freelancer | 66 | 66 | 9×2×3 · 1×2×3 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-freelancer/) | 分区图 |
| MISC 自由枪骑兵 DUR / Freelancer DUR | 36 | 36 | 4×2×3 · 1×2×3 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-freelancer-dur/) | 分区图 |
| MISC 自由枪骑兵 MAX / Freelancer MAX | 120 | 120 | 9×4×3 · 1×2×3 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-freelancer-max/) | 分区图 |
| MISC 自由枪骑兵 MIS / Freelancer MIS | 36 | 36 | 4×2×3 · 1×2×3 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-freelancer-mis/) | 分区图 |
| MISC 货轮 A / Hull A | 64 | 64 | 4×2×2 × 4 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-hull-a/) | 横剖 |
| MISC 货轮 B / Hull B | 512 | 512 | 8×2×2 × 16 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-hull-b/) | 横剖 |
| MISC 货轮 C / Hull C | 4608 | 4608 | 8×8×6 × 8 格 · 8×4×6 × 8 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-hull-c/) | 横剖 |
| MISC 信赖 基础 / Reliant Kore | 6 | 6 | 1×3×1 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-reliant-kore/) | 分区图 |
| MISC 信赖 武装 / Reliant Tana | 1 | 1 | 1×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-reliant-tana/) | 按格 |
| MISC 星际远航者 / Starfarer | 291 | 291 | 7×5×5 · 2×5×5 × 2 格 · 2×2×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-starfarer/) | 分区图 |
| MISC 星际远航者 双子座 / Starfarer Gemini | 291 | 291 | 7×5×5 · 2×5×5 × 2 格 · 2×2×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-starfarer-gemini/) | 分区图 |
| MISC 星际枪骑兵 MAX / Starlancer MAX | 224 | 224 | 8×2×3 × 2 格 · 16×2×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-starlancer-max/) | 分区图 |
| MISC 星际枪骑兵 TAC / Starlancer TAC | 96 | 96 | 8×2×3 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/misc-starlancer-tac/) | 分区图 |
| ORIG 起源 100i / 100i | 2 | 2 | 2×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-100i/) | 按格 |
| ORIG 起源 125a / 125a | 2 | 2 | 2×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-125a/) | 按格 |
| ORIG 起源 135c / 135c | 4 | 6 | 2×1×1 · 4×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-135c/) | 分区图 · 容量有出入 |
| ORIG 起源 300i / 300i | 8 | 8 | 4×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-300i/) | 按格 |
| ORIG 起源 315p / 315p | 12 | 12 | 4×2×1 · 2×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-315p/) | 分区图 |
| ORIG 起源 325a / 325a | 4 | 4 | 2×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-325a/) | 按格 |
| ORIG 起源 350r / 350r | 4 | 4 | 2×2×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-350r/) | 按格 |
| ORIG 起源 400i / 400i | 42 | 42 | 7×3×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-400i/) | 按格 |
| ORIG 600i 探索 / 600i Explorer | 44 | 44 | 1×4×2 × 2 格 · 1×1×2 × 2 格 · 1×4×3 · 1×2×3 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-600i-explorer/) | 分区图 |
| ORIG 600i 旅行 / 600i Touring | 20 | 20 | 1×4×2 × 2 格 · 1×1×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-600i-touring/) | 分区图 |
| ORIG 890 跃动 / 890 Jump | 388 | 388 | 5×3×2 × 2 格 · 5×1×2 × 4 格 · 12×6×4 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-890-jump/) | 分区图 |
| ORIG 起源 M80 / M80 | 2 | 2 | 2×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/origin-m80/) | 按格 |
| RSI 阿波罗 医疗 / Apollo Medivac | 32 | 32 | 4×2×2 ≤2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/rsi-apollo-medivac/) | 分区图 |
| RSI 阿波罗 分诊 / Apollo Triage | 32 | 32 | 4×2×2 ≤2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/rsi-apollo-triage/) | 分区图 |
| RSI 极光 Mk I CL / Aurora Mk I CL | 6 | 6 | 6×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 极光 Mk I ES / Aurora Mk I ES | 3 | 3 | 3×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 极光 Mk I LN / Aurora Mk I LN | 3 | 3 | 3×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 极光 Mk I LX / Aurora Mk I LX | 3 | 3 | 3×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 极光 Mk I MR / Aurora Mk I MR | 3 | 3 | 3×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 极光 Mk I SE / Aurora Mk I SE | 6 | 6 | 6×1×1 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 极光 Mk II / Aurora Mk II | 5 | 2 | 1×1×1 × 2 格 | [SC Cargo](https://sc-cargo.space/) | 按格 · 容量有出入 |
| RSI 星座 仙女座 / Constellation Mk IV Andromeda | 96 | 96 | 8×4×3 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 星座 天鹰座 / Constellation Mk IV Aquila | 96 | 96 | 8×4×3 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 星座 凤凰座 / Constellation Mk IV Phoenix | 80 | 80 | 8×5×2 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 星座 金牛座 / Constellation Mk IV Taurus | 174 | 174 | 14×4×3 · 3×2×1 ≤2 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 星座 半人马座 / Constellation Mk V Centaurus | 240 | 240 | 10×6×4 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 银河 / Galaxy | 64 | 64 | 4×2×4 × 2 格 | [SC Cargo](https://sc-cargo.space/) | 不含可选模块 |
| RSI 赫尔墨斯 / Hermes | 288 | 288 | 18×4×2 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/rsi-hermes/) | 分区图 |
| RSI 英仙座 / Perseus | 96 | 96 | 6×8×2 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/rsi-perseus/) | 按格 |
| RSI 北极星 / Polaris | 576 | 576 | 12×6×4 × 2 格 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/rsi-polaris/) | 分区图 · [5.0 复核](https://www.7hills.space/star-citizen/ships/rsi-polaris) |
| RSI 拯救 / Salvation | 6 | 6 | 3×2×1 ≤1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/rsi-salvation/) | 按格 |
| RSI 宙斯 Mk II CL / Zeus Mk II CL | 128 | 128 | 8×5×3 · 2×1×2 × 2 格 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| RSI 宙斯 Mk II ES / Zeus Mk II ES | 32 | 32 | 4×4×2 | [SC Cargo](https://sc-cargo.space/) | 按格 |
| TMBL 旋风 / Cyclone | 1 | 1 | 1×1×1 | [SC Finder](https://scblueprintfinder.duckdns.org/vehicles/tumbril-cyclone/) | 按格 |
