// Star Latitude, Pilot 04c. Local reference subset for the public build. See SOURCES.md.
// XY system reference: StarCitizenWiki/scunpacked-data, starmap_positions.json c812a75ecd 4.10.3 (meters). Names: local bilingual dictionary.
const ChartPoints=[
 {
  "system": "nyx",
  "name": "Nyx II",
  "x": -3.591210931,
  "y": 9.866771447,
  "zh": "尼克斯 II"
 },
 {
  "system": "nyx",
  "name": "Delamar",
  "x": -9.641672903,
  "y": -11.490734474,
  "zh": "德拉玛",
  "type": "Asteroid",
  "approx": true
 },
 {
  "system": "nyx",
  "name": "Nyx I",
  "x": 6.495194199,
  "y": -3.749995462,
  "zh": "尼克斯 I"
 },
 {
  "system": "nyx",
  "name": "Nyx III",
  "x": -29.109694336,
  "y": -24.425930756,
  "zh": "尼克斯 III"
 },
 {
  "system": "pyro",
  "name": "Pyro V",
  "x": 42.285288387,
  "y": -7.454572828,
  "zh": "派罗 V"
 },
 {
  "system": "pyro",
  "name": "Pyro IV",
  "x": 42.614452007,
  "y": -7.273027174,
  "zh": "派罗 IV"
 },
 {
  "system": "pyro",
  "name": "Pyro I",
  "x": 1.720027321,
  "y": -8.09198053,
  "zh": "派罗 I"
 },
 {
  "system": "pyro",
  "name": "Terminus",
  "x": -52.336519523,
  "y": -43.918227841,
  "zh": "端点星"
 },
 {
  "system": "pyro",
  "name": "Monox",
  "x": 9.198417196,
  "y": 5.310746464,
  "zh": "殁氧星"
 },
 {
  "system": "pyro",
  "name": "Bloom",
  "x": -8.900812465,
  "y": -15.417125828,
  "zh": "盛放星"
 },
 {
  "system": "stanton",
  "name": "Hurston",
  "x": 12.850457093,
  "y": 0,
  "zh": "赫斯顿"
 },
 {
  "system": "stanton",
  "name": "ArcCorp",
  "x": 18.58766474,
  "y": -22.15191692,
  "zh": "弧光星"
 },
 {
  "system": "stanton",
  "name": "microTech",
  "x": 22.462085252,
  "y": 37.185744965,
  "zh": "微科星"
 },
 {
  "system": "stanton",
  "name": "Crusader",
  "x": -18.962176,
  "y": -2.66496,
  "zh": "十字军"
 }
];
const GatewayPoints=[{"system":"nyx","name":"Pyro Gateway","zh":"派罗","gateway":[-12000044530,20784580529,-38674],"jump":[-12000043845,20784584131,0],"dest":"Pyro","connected":true},{"system":"nyx","name":"Stanton Gateway","zh":"斯坦顿","gateway":[-13499931610,-23382701964,-36662],"jump":[-13499935650,-23382715138,0],"dest":"Stanton","connected":true},{"system":"pyro","name":"Nyx Gateway","zh":"尼克斯","gateway":[32993982419,-38151730073,6728],"jump":[32994001581,-38151692231,0],"dest":"Nyx","connected":true},{"system":"pyro","name":"Stanton Gateway","zh":"斯坦顿","gateway":[-37609223453,37435743642,6728],"jump":[-37609204291,37435781484,0],"dest":"Stanton","connected":true},{"system":"stanton","name":"Nyx Gateway","zh":"尼克斯","gateway":[-62284231027,23467599567,20198394728],"jump":[-62284282868,23467602587,20198396608],"dest":"Nyx","connected":true},{"system":"stanton","name":"Pyro Gateway","zh":"派罗","gateway":[3310458973,-27979388887,-2676295323],"jump":[3310491640,-27979408221,-2676285679],"dest":"Pyro","connected":true},{"system":"stanton","name":"Terra Gateway","zh":"泰拉","gateway":[51118173666,-5269993092,-4339547546],"jump":[51118221617,-5269981303,-4339551619],"dest":"Terra","connected":false}];
const StationPoints=[{"system":"nyx","name":"QV Breaker Station BRK-425","body":"","x":27.531031539,"y":-39.318355602,"zh":"QV碎岩站 BRK-425"},{"system":"nyx","name":"QV Breaker Station BRK-546","body":"","x":16.416937214,"y":45.105181259,"zh":"QV碎岩站 BRK-546"},{"system":"nyx","name":"People's Service Station Theta","body":"","x":40.47270112,"y":-25.806231983,"zh":"人民服务空间站 西塔"},{"system":"nyx","name":"Levski","body":"Delamar","x":-9.641672903,"y":-11.490734474,"zh":"列夫斯基"},{"system":"nyx","name":"QV Breaker Station BRK-127","body":"","x":47.270353273,"y":-8.335028392,"zh":"QV碎岩站 BRK-127"},{"system":"nyx","name":"QV Breaker Station BRK-320","body":"","x":-27.531183169,"y":39.318601164,"zh":"QV碎岩站 BRK-320"},{"system":"nyx","name":"QV Breaker Station BRK-204","body":"","x":-45.105001775,"y":16.416857971,"zh":"QV碎岩站 BRK-204"},{"system":"nyx","name":"People's Service Station Alpha","body":"","x":-45.804303545,"y":-14.351319147,"zh":"人民服务空间站 阿尔法"},{"system":"nyx","name":"People's Service Station Delta","body":"","x":-6.432457406,"y":-47.567013167,"zh":"人民服务空间站 德尔塔"},{"system":"nyx","name":"People's Service Station Lambda","body":"","x":43.327760363,"y":20.656826663,"zh":"人民服务空间站 拉姆达"},{"system":"pyro","name":"Starlight Service Station","body":"","x":-7.756636101,"y":-14.008864143,"zh":"星光服务站"},{"system":"pyro","name":"Ruin Station","body":"Terminus","x":-52.336834869,"y":-43.917925432,"zh":""},{"system":"pyro","name":"Checkmate","body":"","x":1.83336239,"y":10.434543321,"zh":"死局空间站"},{"system":"pyro","name":"Orbituary","body":"Bloom","x":-8.900432615,"y":-15.417844553,"zh":"轨道讣闻站"},{"system":"stanton","name":"Everus Harbor","body":"Hurston","x":12.849949351,"y":-0.000903464,"zh":"埃弗勒斯空间站"},{"system":"stanton","name":"Baijini Point","body":"ArcCorp","x":18.586892779,"y":-22.152238268,"zh":"拜基尼空间站"},{"system":"stanton","name":"Port Tressler","body":"microTech","x":22.461523781,"y":37.185199112,"zh":"特雷斯勒空间站"},{"system":"stanton","name":"Seraphim Station","body":"Crusader","x":-18.956299902,"y":-2.666344207,"zh":"炽天使空间站"},{"system":"stanton","name":"Grim HEX","body":"Crusader","x":-19.023485458,"y":-2.613612587,"zh":"六角湾"},{"system":"stanton","name":"HUR-L1 Green Glade Station","body":"","x":11.561412556,"y":-0.000262923,"zh":"赫-L1 绿色林地站"},{"system":"stanton","name":"HUR-L5 High Course Station","body":"","x":6.425723013,"y":-11.128362131,"zh":"赫-L5 高速路线站"},{"system":"stanton","name":"CRU-L4 Shallow Fields Station","body":"","x":-7.173768307,"y":-17.750056492,"zh":"十-L4 轻浅田野站"},{"system":"stanton","name":"HUR-L3 Thundering Express Station","body":"","x":-12.844743551,"y":-0.001554387,"zh":"赫-L3 雷霆快车站"},{"system":"stanton","name":"ARC-L5 Yellow Core Station","body":"","x":-9.895751577,"y":-27.175156672,"zh":"弧-L5 黄色核心站"},{"system":"stanton","name":"HUR-L2 Faithful Dream Station","body":"","x":14.139635583,"y":-0.001967278,"zh":"赫-L2 坚贞梦想站"},{"system":"stanton","name":"CRU-L5 Beautiful Glen Station","body":"","x":-11.785012209,"y":15.091235756,"zh":"十-L5 美丽峡谷站"},{"system":"stanton","name":"MIC-L2 Long Forest Station","body":"","x":24.713774898,"y":40.912934444,"zh":"微-L2 长林站"},{"system":"stanton","name":"HUR-L4 Melodic Fields Station","body":"","x":6.427627577,"y":11.124766832,"zh":"赫-L4 旋律领域站"},{"system":"stanton","name":"ARC-L2 Lively Pathway Station","body":"","x":20.451005908,"y":-24.368053521,"zh":"弧-L2 活力小径站"},{"system":"stanton","name":"ARC-L4 Faint Glen Station","body":"","x":28.476140156,"y":5.018904179,"zh":"弧-L4 黯淡幽谷站"},{"system":"stanton","name":"ARC-L1 Wide Forest Station","body":"","x":16.729220035,"y":-19.942048186,"zh":"弧-L1 广袤森林站"},{"system":"stanton","name":"ARC-L3 Modern Express Station","body":"","x":-25.045525487,"y":14.463255233,"zh":"弧-L3 摩登快车站"},{"system":"stanton","name":"MIC-L1 Shallow Frontier Station","body":"","x":20.215827269,"y":33.467069518,"zh":"微-L1 浅边站"},{"system":"stanton","name":"CRU-L1 Ambitious Dream Station","body":"","x":-17.068753721,"y":-2.399482273,"zh":"十-L1 雄心伟梦站"},{"system":"stanton","name":"MIC-L5 Modern Icarus Station","body":"","x":43.448559857,"y":-0.857708037,"zh":"微-L5 现代伊卡洛斯站"},{"system":"stanton","name":"MIC-L4 Red Crossroads Station","body":"","x":-20.968720663,"y":38.056058357,"zh":"微-L4 红色十字路口站"},{"system":"stanton","name":"MIC-L3 Endless Odyssey Station","body":"","x":-22.452218252,"y":-37.179923023,"zh":"微-L3 无尽漫游站"}];
