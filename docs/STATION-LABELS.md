# 站点行情双语标签交接 · 2026-12-26

手机和桌面副屏共用 `MERIDIAN-1.2/app/src/renderer/v5/station-market.js`。中文界面按中文、英文顺序展示商店、货梯核实状态、分类、价格来源、库存和物品原名，英文界面保留英文。两个界面都可用中英文搜索商品、店名、地点。外部货梯没有可靠记录时仍显示待核。未匹配的新报价保留原英文。

## 数据与界限

- `station-stock.js` 的 50 个站点、2948 项、613 条地址及原始 UEX 行索引保持不变，原有 245 个中文标签优先。用本地中文语言文件补充 2686 个中文名称或已知别名。另 17 个用清楚的中文类别和原型号，包括 10 件雷达、4 件燃料舱、1 件燃料喷嘴、1 个矿袋、1 种气体，原名照留，如「燃料喷嘴 / RN-7s」。这 17 项不算新的专名翻译。
- `station-zh.js` 只包含字典短名。100 种门店首段有 53 种能直接对应本地中文或项目地名，对应 422 条地址。其余 47 种、191 条地址使用地点、经营类型或服务提示，保留英文招牌。没有把英文商号另译成虚构品牌。613 条地址都可使用中文提示检索。
- 奥里森测试样本共 938 行，含 17 条店铺地址。步行面板采用「天意平台」「顿洛空港」并保留「普罗维登斯」「邓洛太空港」等旧检索名，完整路线正文保留「奥古斯特·顿洛空港」。围攻路线沿用任务穿梭机目的地「索兰奇」「哈特莫尔」。
- 资料来自用户本机 LIVE 对应版本的 SC 汉化盒子中文语言文件、项目地点索引和 [UEX 社区报价](https://uexcorp.space/api/documentation/)。无运行时游戏目录访问、非整张语言表。短名随本版本一同更新。语料有翻译差异时保留英文，方便核对。特别是游戏汉化的「双色除尘器」对应 [CBD 长款外套 Duotone Duster](https://starcitizen.tools/Duotone_Duster)，仍为游戏内原词。
- 部分商品重名。明确保留 `Shiv` 的船型与小刀、`Guardian` 的船型与护盾两个含义。核对 [UEX M2C Swarm 炮塔](https://uexcorp.space/items/info?name=m2c-swarm)、[Oracle 头盔](https://uexcorp.space/items/info/name/oracle-helmet-base/?set_lang=en_US)、[大黄蜂 S5 底座](https://uexcorp.space/items/info?name=specialty-hornet-s5-varipuck-mount) 的类别后，再用本机同名项。[混元矿袋](https://uexcorp.space/items/info/name/hyun-miningsack/)与 [Partillium 气体](https://starcitizen.tools/Partillium)用类别提示。

## 复查

```powershell
python -B -X utf8 tools/build-station-zh.py --live "<LIVE>/data/Localization/chinese_(simplified)/global.ini" --check --report out/qa1226/station-zh-coverage.json
node tools/test-station-zh.cjs
$env:SL_LOCAL_SUITE='prices'
node tools/test-live-display.cjs
```

第一步只读检查。若 UEX 更新后出现新物品，先在报告中确认相关键和同名异物，复核完再移除 `--check` 生成新字典。命令遇未核条目会保留旧文件。包装时保证 `index.html` 和 `demo.html` 均按 stock、zh、market 顺序加载。手机脚本和资源白名单由这两张页面生成。离线回归覆盖六角湾和奥里森、两种语言、手机和桌面、横屏方屏竖屏、模拟报价刷新与断网恢复，不表示已用真实手机进游戏验证。
