// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Public route topology, not surveyed coordinates. Switchbacks follow the order of travel.
const FootRoutes=(()=>{
 const stations=typeof module==='object'&&module.exports?require('./station-guide.js'):window.StationGuide;
 const lines={
  walk:['步行','WALK','#839fb6'],lift:['电梯','LIFT','#b891ef'],city:['城际空轨','CITYFLIGHT','#55bedc'],main:['主线','MAIN LINE','#29af80'],space:['太空港线','SPACEPORT','#438def'],central:['中央线','CENTRAL','#98a7af'],trade:['商务线','COMMERCE','#37ae68'],grand:['环城线','GRAND LINE','#25bbba'],shuttle:['穿梭机','SHUTTLE','#f09c4b'],route:['任务路线','OBJECTIVE','#e7ab53'],blue:['蓝卡门','BLUE ACCESS','#3595ee'],red:['红卡门','RED ACCESS','#eb5c50'],fuse:['保险丝门','FUSE','#cb9357'],timer:['计时门','TIMER','#bd7cd4']
 };
 const nets={};
 function network(id,zh,en,test,points,links,goal,kind='transit'){
  const nodes=points.map(([z,e,alt=''],i)=>({id:i,zh:z,en:e,aliases:[z,e,...alt.split('|')].filter(Boolean)}));
  const edges=links.map(([a,b,line,hint,one=false])=>({a,b,line,hint,one}));
  nets[id]={id,zh,en,test,nodes,edges,goal,kind};
 }
 network('a18','十八区','AREA18',/area ?18|十八区|18区|adira falls|rik[e]r memorial|cityflight|arccorp plaza/i,
 [['阿迪拉公寓','Adira Falls'],['弧光广场','ArcCorp Plaza','Area18 Central|18区中心|十八区中心'],['城际站入口','CityFlight','AC CityFlight'],['空港站台','Port Platform'],['莱克太空港','Riker Memorial','Riker Memorial Spaceport|莱克纪念太空港|空港|机场|太空港'],['机库大厅','Hangar Lobby','ASOP']],
 [[0,1,'walk','公寓出口右转，沿标识走向广场'],[1,2,'walk','朝 FIZZ 标牌左侧的 CityFlight 入口前进'],[2,3,'walk','下楼后走右侧太空港方向的站台'],[3,4,'city','乘坐开往 Riker Memorial 的列车，下一站下车'],[4,5,'walk','离开站台，跟随 Hangars 标识前往取船区']],4);
 network('orison','奥里森','ORISON',/orison|cloudview|providence|green circle|dunlow spaceport|奥[里利]森|云景|天意(?:工业)?平台|普罗维登斯|顿洛空港|邓洛太空港/i,
 [['绿环公寓','Green Circle'],['云景中心','Cloudview','Cloudview Center|云锦中心'],['云景站台','Cloudview Stop','Main Line|Cloudview Station'],['天意平台','Providence','Providence Platform|天意站|天意工业平台|普罗维登斯|工业平台'],['顿洛空港','August Dunlow','August Dunlow Spaceport|Dunlow Spaceport|奥古斯特·顿洛空港|奥古斯特·邓洛太空港|邓洛太空港|太空港|机场|空港'],['十字军展厅','CI Showroom','Crusader Industries Showroom']],
 [[0,1,'walk','从后门离开绿环公寓，进入云景中心'],[1,2,'walk','从公寓后门出来，朝前方偏右的穿梭机站走'],[2,3,'main','乘主线穿梭机，在天意平台下车'],[3,4,'lift','下车向右找电梯，选奥古斯特·顿洛空港'],[1,5,'walk','沿十字军展厅的标识走']],4);
 network('lor','罗威尔','LORVILLE',/lorville|teasa|leavsden|metro center|罗威尔|洛维尔|洛威尔|罗维尔|劳威尔|蒂莎空港|提萨太空港/i,
 [['工人区车站','Leavsden','Leavsden Station'],['中央商务区','Central','Central Station|Business District'],['蒂莎空港','Teasa','Teasa Spaceport|提萨太空港|太空港|空港|机场'],['机库大厅','Hangars','ASOP'],['地铁中心','Metro Center'],['工人区','Workers District']],
 [[0,1,'central','沿中央线前往中央商务区'],[1,2,'trade','转乘绿标商务线至蒂莎空港'],[2,3,'walk','出站后沿 Hangars 方向前往取船区'],[4,2,'space','乘蓝标太空港线直达 Teasa'],[5,4,'walk','跟随 Metro Center 指示。外围东线通往 01–03 门，西线通往 04–06 门'],[5,0,'walk','沿工人区通道前往 Leavsden 站']],2);
 network('nb','新巴贝奇','NEW BABBAGE',/new babbage|the nest|aspire grand|microtech.*commons|新巴贝奇|新巴贝吉/i,
 [['巢穴公寓','The Nest'],['天际大厦','Aspire Grand'],['地铁站台','Metroloop','MT Metroloop'],['空港站台','NBIS Station'],['星际太空港','NBIS','New Babbage Interstellar Spaceport|机场|空港|太空港'],['公共区','The Commons']],
 [[0,1,'lift','乘电梯离开公寓，沿 Metroloop 标识前进'],[1,2,'walk','走下楼梯，左转找 Spaceport 标牌'],[2,3,'grand','选择 Spaceport 方向，第一站下车'],[3,4,'lift','下车直走，坐电梯到出发大厅'],[1,5,'grand','选择 The Commons 方向的列车']],4);
 network('siege','围攻奥里森','SIEGE OF ORISON',/siege of orison|solanki|hartmoore|retake platforms|orison platforms under attack|围攻奥|索兰奇|索兰基|哈特莫尔|哈特摩/i,
 [['灵感站','Inspiration Station','Inspiration|展厅屋顶'],['索兰奇平台','Solanki','Solanki Platform|索兰基平台|索兰基'],['医疗检查点','Med Bay'],['一号逆变器','Inverter 01'],['哈特莫尔平台','Hartmoore','Hartmoore Platform|哈特摩平台|哈特摩'],['行政中心','Admin Center']],
 [[0,1,'shuttle','乘梯到灵感站，换乘到集结区，过门下楼去索兰奇',true],[1,2,'lift','完成两翼节点，乘尽头电梯',true],[2,3,'route','出医疗区，按目标完成节点与第一台逆变器',true],[3,4,'shuttle','搭穿梭机前往哈特莫尔平台，恢复网络节点',true],[4,5,'shuttle','完成第二台逆变器目标后，按任务提示前往行政中心',true]],5,'mission');
 network('qv','QV 破碎站','QV BREAKER',/QV.*breaker|BRK[- ]?\d+|破碎站|碎岩站/i,
 [['入口电梯','Entry Lift'],['中央核心','Power Core'],['采矿区','Mining Area'],['操作室','Operations'],['透镜区','Lens Bay'],['激光控制室','Laser Control']],
 [[0,1,'lift','乘电梯至动力核心，确认缺失的电容器'],[1,2,'walk','从核心前往采矿区，收集电容器后沿原路返回'],[1,3,'route','安装四个电容器后恢复供电，再前往操作区'],[3,4,'route','检查催化剂和透镜的位置'],[4,5,'route','确认透镜与催化剂就绪，返回激光控制室']],5,'mission');
 network('check','死局空间站','CHECKMATE',/checkmate|死局空间站|将死站/i,
 [['东／北入口','Entry 1 / 2'],['西区制卡机','Blue Printer'],['北翼 · 主板 1','Board 1'],['北线电梯','North Lift'],['机库 · 板 2/3','Boards 2 & 3','Board 2|Board 3|主板2|主板3'],['南线电梯','South Lift']],
 [[0,1,'fuse','东入口或北入口进入，过保险丝门去西侧制卡机'],[1,2,'red','过保险丝门与中央红卡门，转向北翼'],[1,3,'red','北线经过红卡门和蓝卡门，至单向电梯'],[3,4,'lift','搭单向电梯到机库，在货梯附近撤离',true],[0,5,'blue','南线需要两道蓝卡门，通过后前往单向电梯'],[5,4,'lift','单向进入机库，前往主板终端',true]],4,'cz');
 network('orbit','轨道讣闻站','ORBITUARY',/orbituary|轨道讣闻|讣闻站|轨道墓园|轨道公墓/i,
 [['入口 A/B/C','Access A–C'],['中央路口','Junction'],['红卡门后','Red Gate'],['主板 4','Board 4'],['北侧蓝卡门','Blue Gate'],['主板 7','Board 7']],
 [[0,1,'fuse','三个入口各有保险丝门，汇入中央路口'],[1,2,'red','出示红卡，通过中央大门'],[2,3,'fuse','向北左转，穿过保险丝门前往西翼尽头'],[2,4,'fuse','向北直行，过保险丝门后在右侧找蓝卡门'],[4,5,'blue','通过两道蓝卡门，前往机库货梯旁的终端']],5,'cz');
 network('ruin','废墟空间站','RUIN STATION',/ruin station|废墟空间站/i,
 [['幽灵竞技场','Ghost Arena','CZ Entry|争夺区入口|中心通路|Access'],['密室卡机','Crypt Printer','Crypt Access Card|密室卡机'],['密室门禁','Crypt Gate'],['主板 05','Board 05','Board 5|主板5'],['定时门','Timed Gate','Timer Door|计时门'],['高处 · 主板 06','Board 06','Board 6|主板6']],
 [[0,1,'fuse','南翼穿保险丝门取密室卡'],[0,4,'timer','到大厅北侧等定时门'],[4,2,'route','单向进金库后找密室门',true],[4,5,'route','单向进金库，第二间高处找主板 06',true],[5,2,'walk','回金库岔口向南找密室门'],[2,3,'route','凭密室卡进入后找主板 05']],5,'cz');
 // Local wayfinding. Each level has one central-lift interchange, not a claimed indoor coordinate.
 network('levski','列夫斯基','LEVSKI',/levski|利[夫物]斯基|列[夫弗]斯基|莱夫斯基|grand barter|teach.?s ship shop|home & heart/i,
  [['中央电梯','Central Lift 00','Central Lift L00'],['外气闸','Main Airlock'],['露天停机坪','Landing Pads'],['货运甲板','Cargo Deck'],
   ['中央电梯','Central Lift 01','Central Lift L01'],['机库安检','Hangars','Hangar Access|Security Checkpoint|机库|空港|ASOP'],['慈悲医院','Mercy Hospital','Hospital|医院|医疗'],['家与心公寓','Home & Heart','Home and Heart|住宅|公寓'],['联盟公寓','Alliance Residences'],['蒂奇船行','Teach’s Ship Shop',"Teach's Ship Shop|Ship Shop|买船|购船|船店|船行"],
   ['中央电梯','Central Lift 02','Central Lift L02'],['大集市','Grand Barter','Grand Barter Bazaar|市集'],['武器店','Conscientious Objects'],['护甲店','Cordry’s Armor',"Cordry's Armor"],['穆桑咖啡','Café Musain','Cafe Musain'],
   ['中央电梯','Central Lift 03','Central Lift L03'],['矿石精炼厂','Ore Refinery','Refinery|精炼'],['精炼补给','Supply Shop'],['运营控制室','Operations','Operations Control Room'],['市政服务','Municipal Services','市政厅|Municipal'],['钻井站','Borehole Station','Borehole|钻井']],
  [[0,4,'lift'],[4,10,'lift'],[10,15,'lift'],[0,1,'walk'],[0,2,'walk'],[0,3,'walk'],[4,5,'walk'],[4,6,'walk'],[4,7,'walk'],[4,8,'walk'],[4,9,'walk'],[10,11,'walk'],[10,12,'walk'],[10,13,'walk'],[10,14,'walk'],[15,16,'walk'],[15,17,'walk'],[15,18,'walk'],[4,19,'walk'],[10,20,'walk']].map(([a,b,m])=>[a,b,m,'沿楼层导视前往下一处标识']),5,'levels');
 nets.levski.levels=[[0,1,2,3],[4,5,6,7,8,9,19],[10,11,12,13,14,20],[15,16,17,18]];
 nets.levski.captions=[['地表','Surface'],['居住与机库','Habitation'],['大集市','Bazaar'],['精炼','Refinery']];
 const floorOf=(n,b)=>n.levels.findIndex(row=>row.includes(b));
 const addStop=(id,zh,en,alt,at,sign,returnSign)=>{
  const net=nets[id],i=net.nodes.length;
  net.nodes.push({id:i,zh,en,aliases:[zh,en,...alt]});net.edges.push({a:at,b:i,line:'walk',hint:sign[2],one:false});
  platform[id][at+'-'+i]=sign;platform[id][i+'-'+at]=returnSign;
 };
 const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[^0-9a-z\u3400-\u9fff]/g,'');
 const match=(x,q)=>{const v=norm(q);return v&&x.aliases.some(a=>norm(a).includes(v))};
 function locate(net,q){
  const v=norm(q);if(!v||!net)return null;
  let best=null,len=0;
  for(const node of net.nodes)for(const a of node.aliases){
   const k=norm(a);if(k.length>len&&(k===v||k.length>=5&&v.includes(k))){best=node.id;len=k.length}
  }
  return best;
 }
 // Signs name the direction even when a platform's left/right depends on approach.
 // Sides are provided only relative to the exits or stairs described by the CIG city guides.
 const platform={
  siege:{
   '0-1':['索兰奇方向','To Solanki','在展厅乘电梯到灵感站，换乘到集结区。过门下楼，坐开往索兰奇的穿梭机。','Use the showroom lift to Inspiration Station. Transfer to the muster hub. Go downstairs past the gate and board for Solanki.'],
   '1-2':['两翼节点','Both wings','先确认两翼的任务节点，完成后找远端电梯，去医疗区。','Check the objectives in both wings. Use the far lift for the clinic.'],
   '2-3':['找红色天线','Red antenna','出医疗区向右找红色天线。完成两处节点，按目标取得通行卡后关闭第一台 IFF。','Look right for the red antenna. Complete both nodes. Use the objective keycard at the first IFF.'],
   '3-4':['哈特莫尔方向','To Hartmoore','在站台确认穿梭机开往哈特莫尔。下车乘梯，出电梯沿前方路线穿过铁甲。','Board for Hartmoore. Take the lift after arrival and continue through the Ironclad.'],
   '4-5':['往行政中心','Admin Center','完成球场两处节点和第二台 IFF 后，搭穿梭机去行政中心。下车找身后的下行电梯。','Complete the two course nodes and the second IFF. Take the shuttle to Admin Center. Look behind you for the lift down.']},
  qv:{
   '0-1':['往核心','Power core','从入口前往动力核心上层，检查缺失的电容器。','Head to the upper power core. Check the empty capacitor slots.'],
   '1-2':['往矿道','Mine tunnels','循二号区的采矿通道寻找电容器，带回核心上层。','Check the Sector 2 mine tunnels for capacitors and bring them back to the upper core.'],
   '2-1':['返回核心','Back to core','带上电容器返回核心上层。','Take the capacitors back to the upper core.'],
   '1-3':['往操作区','Operations','核对四个电容器。恢复供电后搭环线去操作区重启系统。','Check the four capacitors. Restore power and take the loop to Operations for the reboot.'],
   '3-4':['往激光区','Laser bay','从物流办公室调度催化剂，搭单轨车返回。催化剂放侧边，透镜放前方环座。','Release catalysts in the logistics office and return by monorail. Place catalysts at the sides and lenses in the front rings.'],
   '4-5':['往控制室','Laser control','确认折射器代码与安装情况，返回激光控制室。','Check refractor codes and installation, then head back to laser control.']},
  orison:{
   '1-2':['↗︎ 后门右前方','↗︎ Ahead right','出绿环公寓后门，找主线 Main Line。','Use the Main Line stop ahead on the right from the Green Circle rear exit.'],
   '2-3':['往天意平台','To Providence','确认下一站是天意平台。去空港在此下车，向右找电梯。','Board for Providence Platform. For the spaceport, get off there and find the lifts on the right.'],
   '3-2':['往云景中心','To Cloudview','认准云景中心方向，下一站下车。','Board toward Cloudview Center and get off there.'],
   '3-4':['→ 下车后向右','→ Right after exit','找电梯，选奥古斯特·顿洛空港，不用再坐穿梭机。','After leaving the shuttle, turn right for the August Dunlow Spaceport lift.'],
   '4-3':['往穿梭机站','To shuttles','乘电梯到穿梭机站，找开往云景中心的主线穿梭机。','Take the lift to the shuttles. Look for Main Line to Cloudview Center.']},
  a18:{
   '2-3':['→ 楼梯下方右岔','→ Right fork','下楼走右岔，认准 Spaceport，闸门在左侧。','After the stairs take the right fork for Spaceport. Gate on the left.'],
   '3-4':['← 左侧闸门','← Gate on left','确认开往 Riker Memorial Spaceport，下一站下车。','Board for Riker Memorial Spaceport. Exit at the next stop.'],
   '4-3':['往城区','To the city','找开往 Area18 城区的 CityFlight，回程按站牌走。','Board CityFlight for Area18, following the city signs.']},
  lor:{
   '4-2':['↱ 右转再两次左转','↱ Right, left, left','地铁中心下楼右转，再连续左转两次。乘左侧 Spaceport Line。','At the bottom of the Metro Center stairs turn right, then left twice. Take the Spaceport Line on the left.'],
   '2-4':['往地铁中心','To Metro Center','找 Spaceport Line，核对 Metro Center，别坐商务线。','Follow the Spaceport Line to Metro Center, not the Commerce Line.'],
   '1-2':['往蒂莎空港','To Teasa','找商务线 Commerce Line，核对目的地 Teasa。','Board the Commerce Line toward Teasa Spaceport.'],
   '2-1':['往中央商务区','To Central','认准 Commerce Line，往 Central Station。','Use the Commerce Line toward Central Station.']},
  nb:{
   '1-2':['← 下楼左转','← Left at stairs','下楼左转找 Spaceport，闸门在左侧。','Turn left at the bottom of the stairs for Spaceport. Gate on the left.'],
   '2-3':['← 左侧闸门','← Gate on left','看站牌选 Spaceport / NBIS，别坐往 The Commons 的车。','Check for Spaceport / NBIS. Avoid the train to The Commons.'],
   '3-2':['往天际大厦','To Aspire Grand','认准 Aspire Grand 方向，避开 The Commons。','Follow the Aspire Grand signs. Avoid The Commons.'],
   '1-5':['往公共区','To The Commons','看站牌选 The Commons，别坐机场方向。','Board for The Commons, away from Spaceport.']}
 };
 addStop('a18','天文舰队船行','Astro Armada',['买船','购船','卖船','船店','船行','舰船展厅'],1,['往购物区','To shopping','由弧光广场沿购物区天桥找 Astro Armada 船行。','From ArcCorp Plaza cross the shopping bridge and follow Astro Armada signs.'],['回广场','To plaza','沿天桥回弧光广场，前往 CityFlight。','Cross back to ArcCorp Plaza for CityFlight.']);
 addStop('lor','新交易船行','New Deal',['买船','购船','卖船','船店','船行','舰船展厅'],2,['空港内','Inside Teasa','留在蒂莎空港，沿取船终端附近的 New Deal 标识走。','Stay in Teasa. Follow New Deal signs near the ship terminals.'],['返回空港','To terminal','回蒂莎空港大厅，往市区找蓝色太空港线。','Return to Teasa. For the city use the blue Spaceport Line.']);
 addStop('lor','L19 公寓','L19 Residences',['住宅','公寓','居住区','L19 Habitation'],5,['往住宅','To L19','在工人区找 L19 Residences 公寓入口。','Look for L19 Residences in the Workers District.'],['往工人区','To district','到工人区后，找 Metro Center 搭乘蓝色太空港线。','Go to the Workers District and find Metro Center for the blue Spaceport Line.']);
 nets.orison.nodes[5].aliases.push('买船','购船','展厅','船店','卖船','船行');
 stations?.add(network,nets);
 function direction(net,a,b){
  if(net.station)return stations.direction(net,a,b);
  if(net.kind==='cz'){
   const zh=net.nodes[b].zh,en=net.nodes[b].en;
   const cue=net.id==='ruin'?({
    '0-1':['先过竞技场南侧的保险丝门，打印密室卡。取卡后要原路回到竞技场。','Go south through the fuse gate. Print a Crypt card, then return to the arena.'],
    '1-0':['带上密室卡，穿过南门回到幽灵竞技场。','Return to Ghost Arena through the south gate with the Crypt card.'],
    '0-4':['要拿 05，先去南侧取密室卡。北侧定时门亮蓝灯预告，白灯开放。入内后无法从里面开门。','For 05, collect a Crypt card to the south first. Wait at the north timer gate. Blue lights signal a warning, white means open. One way.'],
    '4-2':['进金库后通过第二间，沿岔口向南。没有密室卡打不开主板 05 的门。','Once inside the vault, pass through the second room. Turn south at the junction. You need the Crypt card for 05.'],
    '4-5':['定时门开放后进入金库，在第二间往高处找主板 06。','Enter when the timer opens. Look up in the second room for board 06.'],
    '5-2':['回到金库岔口，朝南侧的密室卡门前进。','Return to the vault junction and take the south branch for the Crypt.'],
    '2-3':['核对 The Crypt 门牌，使用密室卡。主板 05 的打印机在门内。','Use a Crypt card at the marked door. The board 05 printer is inside.'],
    '2-5':['返回金库第二间。在高处找主板 06。','Return to the second room of the vault. Look up for board 06.']
   })[a+'-'+b]:null;
   if(cue)return [zh,en,...cue];
  }
  if(net.levels){
   const i=floorOf(net,a),j=floorOf(net,b),n=net.nodes[b],deck='L0'+j;
   if(i!==j)return [j>i?'↓ 下行 '+deck:'↑ 上行 '+deck,(j>i?'↓ Down ':'↑ Up ')+deck,'在中央电梯沿'+(j>i?'下行':'上行')+'方向移动，确认 '+deck+' 楼层标识。','Use the central lift '+(j>i?'down':'up')+' and check the '+deck+' level sign.'];
   return [deck+' 同层',deck+' on foot','在 '+deck+' 层沿 '+n.en+' 导视前往'+n.zh+'。','On '+deck+', follow the signs for '+n.en+'.'];
  }
  return platform[net.id]?.[a+'-'+b]||null
 }
 function route(net,from,to){
  if(!net||!net.nodes[from]||!net.nodes[to])return [];
  const queue=[{at:from,path:[],score:0}],seen=new Set();
  while(queue.length){
   queue.sort((a,b)=>a.score-b.score);const t=queue.shift();
   const prev=t.path.at(-1)?.line||'',id=t.at+'/'+prev;
   if(seen.has(id))continue;seen.add(id);if(t.at===to)return t.path;
   for(const e of net.edges){
    const reverse=t.at===e.b&&!e.one;if(e.a!==t.at&&!reverse)continue;
    const n=reverse?e.a:e.b;
    const guide=direction(net,t.at,n);
    const hint=guide?guide[2]:reverse?'沿'+lines[e.line][0]+'返回'+net.nodes[n].zh:e.hint;
    queue.push({at:n,path:[...t.path,{...e,a:t.at,b:n,hint,guide}],score:t.score+1+(prev&&prev!==e.line?0.12:0)});
   }
  }
  return [];
 }
 function resolve(values,sys='',title=''){
  const text=values.join(' / ');
  const station=stations?.detect(values,sys);
  if(station){
   const m=nets[station.key];
   if(m.mission&&/contested[ _-]?zone|争夺区|CZ[-_ ](?:entrance|entry)|Executive Board|ghost arena|幽灵竞技场/i.test(text))return nets[m.mission];
   return m;
  }
  if(nets.siege.test.test(text)||nets.siege.test.test(title)&&/orison|showroom|奥里森|solanki|hartmoore/i.test(text))return nets.siege;
  return Object.values(nets).find(n=>!n.station&&n.test.test(text));
 }
 return {nets,lines,route,locate,match,norm,resolve};
})();
if(typeof module!=='undefined')module.exports=FootRoutes;