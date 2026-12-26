// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Star Latitude · landmark-only navigation. The coordinates below are layout
// units on our own drawing grid. They do not describe positions in the game.
// References and original maps are linked by field-index.js and SOURCES.md.
(function(){
 const plans={},labels={}
 function facility(id){
   const rooms=[],edges=[],pins=[],levels=[],sections=[],byKey=new Map()
   plans[id]={guide:true,siteKeys:[],rooms,edges,pins,levels,sections}
   function sheet(code,zh,en,brief,info){
     const z=sections.length
     levels.push([z,null]);sections.push({code,zh,en,brief,info})
   }
   function site(key,kind,zh,en,x,y,width=15,height=9){
     if(byKey.has(key)||labels[en]&&labels[en]!==zh)throw Error('Duplicate landmark '+key)
     const index=rooms.length
     plans[id].siteKeys.push(key);byKey.set(key,index);labels[en]=zh
     const type=({med:'med',in:'gate',exit:'gate',hatch:'vent',ladder:'gate',lift:'lift',door:'gate',power:'area',core:'area',tram:'hall'})[kind]||'room'
     rooms.push([sections.length-1,type,x,-y,x-width/2,-y-height/2,x+width/2,-y+height/2])
     pins.push([index,kind,en,x,-y])
   }
   // Every edge means "the next named landmark", never a measured door or
   // a prediction of access. A > between names records a one-way movement.
   function link(...paths){
     for(const path of paths){
       let a=null,oneWay=false
       for(const code of path.split(/ +/)){
         if(code==='>'){oneWay=true;continue}
         const b=byKey.get(code);if(b===undefined)throw Error('Missing landmark '+code)
         if(a!==null)edges.push([a,b,oneWay?'oneway':'pass'])
         a=b;oneWay=false
       }
     }
   }
   return [sheet,site,link]
 }
 {
   const [sheet,site,link]=facility('onyx')
   sheet('L','机库与大厅','Hangars & lobby','从机库面向接待台，左去工程，右去研究。绕过停用的中央梯可到医疗站。','From the hangars face reception. Engineering is to the left, Research to the right. Find Medical behind the inactive lift.')
   site('bay','in','机库入口','Hangar entry',50,59,30,9)
   site('asop','terminal','取船终端','ASOP',50,46)
   site('desk','room','接待台','Lobby desk',50,33,22)
   site('left','lift','A 区工程梯','A · Engineering',16,28,20,14)
   site('right','lift','B 区研究梯','B · Research',84,28,20,14)
   site('med','med','医疗站 · T1','Med station · T1',50,10,22,11)
   link('bay asop desk','left desk right','desk med')
   sheet('A','工程区','Engineering','主道被石笋阻断，检查左侧石洞。冷凝器左侧有出口梯，右侧是控制室。','Look for the cave left of the obstructed walkway. At the condensers, look left for the exit lift and right for the controls.')
   site('stg','in','工程入口','Engineering access',15,52,19)
   site('cave','hatch','左侧石洞','Left cave',12,32)
   site('con','power','冷凝器','Condensers',44,32,25,20)
   site('back','exit','出口梯','Exit lift',40,53)
   site('ctrl','terminal','控制室','Control room',44,11)
   site('fuel','power','燃料反应堆','Fuel reactor',71,32,18,12)
   site('rings','tram','环形步道','Ring walkways',91,32,10,13)
   site('core','core','动力核心','Power core',91,10,19,15)
   site('store','room','仓储区','Reactor storage',71,53,19)
   link('left stg cave con fuel rings core','con back > desk','con ctrl','fuel store')
   sheet('B4','研究区 04–05','Research 04–05','04 层两座梯井有一座封闭。注意单向落差。02 和 03 层不列为可通行。','At 04 one of the shafts is sealed. Watch for one-way drops. 02 and 03 are excluded from the route.')
   site('rec','in','04 · 接待处','04 · Reception',15,15,22,14)
   site('shaft','hatch','开放梯井','Open shaft',45,15,14,14)
   site('ops','room','05 · 办公室','05 · Operations',45,43,22,14)
   site('drop','hatch','下落井','Drop shaft',78,43,16,14)
   link('right rec shaft > ops drop')
   sheet('B6','异星科技与数据','Xenotech & data','06 层找悬挂的外星战机。左侧 B 楼梯连接 08 与 09 层。07 层是数据处理区。','Find the suspended ship on 06. Stair B on the left leads to 08 and 09. Data processing is on 07.')
   site('xeno','in','06 · 异星科技','06 · Xenotech',44,12,25,13)
   site('energy','power','能量实验室','Energy lab',77,12,20,13)
   site('stair','ladder','B 楼梯','Stair B',13,12,14,13)
   site('data','terminal','07 · 数据处理','07 · Data',44,42,25,15)
   site('server','room','服务器室','Server room',77,42,20,12)
   site('well','hatch','07 · 下落井','07 · Shaft',94,42,8,10)
   link('drop > xeno energy','xeno stair','xeno > data server well')
   sheet('B8','医疗实验室与中庭','Labs & atrium','08 层的医疗实验室与大厅医疗站分开。去 B 区深处，先到 09 层中庭，乘主梯返回 01 层。','The lab on 08 is separate from the lobby med station. To reach Site B, take the main lift from 09 to 01.')
   site('sl8','ladder','08 · B 楼梯','08 · Stair B',12,15,13)
   site('lab','med','08 · 医疗实验室','08 · Medical lab',40,15,23,14)
   site('pens','room','动物实验区','Animal pens',69,15,20,14)
   site('lobby','exit','08 · 大厅梯','08 · Lobby lift',91,15,12)
   site('at','room','09 · 中庭','09 · Atrium',40,44,24,15)
   site('lift','lift','中庭主梯','Atrium lift',69,44,16,14)
   site('one','lift','01 · 出口层','01 · Exit level',91,44,14,11)
   link('stair sl8 lab pens','lab lobby > desk','sl8 at lift one','well > at','one > desk')
   sheet('SB','B 区货检','Site B · cargo','入口右侧是安保室。大货梯下到底舱后，找货检区左侧的水平货梯。','Check for security on the right. Ride the large cargo lift down, then look left of inspection for the horizontal mover.')
   site('sb','in','B 区入口','Site B entry',13,13)
   site('guard','room','安保室','Security office',13,45,18,12)
   site('freight','lift','大型货梯','Cargo lift',40,13,20,14)
   site('inspect','room','货物检查','Inspection',40,45,23,14)
   site('shuttle','tram','水平货梯','Cargo mover',70,45,20)
   site('security','door','安检点','Checkpoint',90,45,12)
   site('up','ladder','左转上楼','Upstairs on left',90,13,14,14)
   link('one sb freight inspect shuttle security up','sb guard')
   sheet('H','海伯利安','Hyperion','由前室经试剂库进入实验区。控制区入口在实验区两侧，一侧是梯子，另一侧是电梯。','From the antechamber, pass the reagent store. Access the control room by ladder or lift on opposite sides of the chamber.')
   site('entry','in','主楼大厅','Main building',12,33,18,14)
   site('ante','room','实验前室','Antechamber',36,33,20,14)
   site('disposal','room','仓储与处理','Storage & disposal',36,54,20,10)
   site('reagent','room','试剂仓','Reagents',58,33,14,12)
   site('specimen','core','实验区','Test chamber',81,33,18,13)
   site('lad','ladder','左侧爬梯','Left ladder',65,11,12)
   site('el','lift','右侧电梯','Right lift',97,11,12)
   site('console','terminal','控制区','Lab controls',81,11,14)
   link('up entry ante reagent specimen','ante disposal','specimen lad console el specimen')
 }
 {
   const [sheet,site,link]=facility('check')
   sheet('C1','入口与蓝卡','Entries & blue cards','01 东门或 02 北门进入。先找西边的蓝卡机。主板 01 走中央红门，02 和 03 可绕行南线。','Enter at 01 east or 02 north. Find the blue printer in the west. Use the central red door for board 01, or take the south route to 02 and 03.')
   site('east','in','01 · 东入口','01 · East entry',92,33,16)
   site('north','in','02 · 北入口','02 · North entry',60,9,18)
   site('jct','room','入口交会','Entry junction',60,33,19,14)
   site('fuses','fuse','西线保险丝门 ×2','West · 2 fuse doors',36,33,15)
   site('print','print','西侧蓝卡机','West · blue cards',12,33,22,14)
   site('central','fuse','中央保险丝门','Central fuse door',37,9,15)
   site('red','door','主管红卡门','Red access',13,9,17)
   site('south','door','南线蓝卡门 ×2','South · 2 blue doors',38,55,21)
   site('s-lift','lift','南单向梯','South lift ↑',12,55,16)
   link('east jct north','jct fuses print','print central red','print south s-lift')
   sheet('C2','北翼 · 01','North · 01','找北翼主板。若继续进机库，需蓝卡。单向梯无法原路返回。','Look for board 01 in the north wing. A blue card opens the hangar approach. The lift only goes one way.')
   site('n1','in','红门内侧','Past red door',14,34,16)
   site('n2','room','北翼路口','North junction',42,34,23,14)
   site('cb1','terminal','主板 01','Board 01',42,11,17,11)
   site('blue','door','北线蓝卡门','North blue door',69,34,15)
   site('n-lift','lift','北单向梯','North lift ↑',90,34,15)
   link('red n1 n2 cb1','n2 blue n-lift')
   sheet('C3','机库 · 02 与 03','Hangar · 02 & 03','南北两条线在机库汇合。找主板 02 与 03，撤离可走货梯或机库出口。','Both one-way lifts lead to the hangar. Check for boards 02 and 03. Leave by the freight lift or the hangar exit.')
   site('n','in','北梯到达','North arrival',13,12,16)
   site('s','in','南梯到达','South arrival',13,46,16)
   site('hangar','room','机库区','Zone hangar',42,29,24,21)
   site('cb23','terminal','主板 02 + 03','Boards 02 + 03',68,29,21,14)
   site('exit','exit','机库撤离','Hangar exfil',89,12,15)
   site('cargo','exit','货梯撤离','Freight exfil',89,46,15)
   link('n-lift > n hangar s','s-lift > s','hangar cb23','cb23 > exit','cb23 > cargo')
 }
 {
   const [sheet,site,link]=facility('orbit')
   sheet('O1','三处入口','Access A / B / C','三个入口各有一道保险丝门，进入后向中部路口汇合。先确认带了红卡。','Each entrance has a fuse gate. Look for the central crossing and check that you have a red keycard.')
   for(let i=0;i<3;i++){
     const key='ABC'[i]
     site('in'+i,'in','入口 '+key,'Access '+key,18+i*32,52,19)
     site('f'+i,'fuse','保险丝门 '+key,'Fuse door '+key,18+i*32,35,14)
   }
   site('cross','room','中央路口','Central crossing',50,17,21,11)
   site('red','door','红卡门','Red door',50,2,16,8)
   link('in0 f0 cross','in1 f1 cross','in2 f2 cross','cross red')
   sheet('O2','西翼与北线','West & north','红卡门后向北，左转进西翼找 04 和蓝卡机。直行过北门后向右，去 07 需两张蓝卡。','Head north past the red door. Take the west branch for 04 and the printer. For 07, continue north, then go right with two blue cards.')
   site('r','in','红门内侧','Inside red door',62,56)
   site('branch','room','分岔口','Branch point',62,34,16,12)
   site('west','fuse','西翼保险丝门','West fuse gate',45,34,13)
   site('printer','print','蓝卡机','Blue printer',26,34,16)
   site('cb4','terminal','主板 04','Board 04',6,34,15,12)
   site('loot','room','北侧物资','North loot',6,11,15,12)
   site('nf','fuse','北线保险丝门','North fuse gate',62,11)
   site('blue','door','右侧蓝卡门','Blue gate 1',86,11,14)
   link('red r branch west printer cb4 loot','branch nf blue')
   sheet('O3','机库 · 07','Hangar · 07','再开一道蓝卡门进机库。07 在货梯附近，货梯可用于撤离。','Use the next blue card to enter the hangar. Check near the freight lift for 07, then extract via that lift.')
   site('gate','door','机库蓝卡门','Blue gate 2',10,25,14)
   site('hang','room','机库','Hangar',36,25,21,17)
   site('cb7','terminal','主板 07','Board 07',64,25,17,12)
   site('lift','exit','货梯出口','Freight lift',88,25,16)
   link('blue gate hang cb7 > lift')
 }
 {
   const [sheet,site,link]=facility('ruin')
   sheet('R1','竞技场 · 三张卡','Arena & keycards','主板 05 要密室卡。先往南取卡，再回大厅北侧等定时门。进金库后无法从内侧开定时门。','For 05, get the Crypt card to the south. Come back north to the timed gate. It cannot be opened from inside the vault.')
   site('hub','in','幽灵竞技场','Ghost Arena',44,27,23,16)
   site('timer','door','北侧定时门','North timer gate',44,6,19)
   site('south','fuse','南门','South fuse',44,46)
   site('crypt','print','密室卡机','Crypt printer',44,63,19,10)
   site('east','fuse','东门','East fuse',69,27)
   site('waste','print','荒原卡机','Wasteland printer',91,27,19,12)
   site('sw','fuse','西南门','SW fuse',20,42)
   site('last','print','最后避难所卡机','Last Resort printer',7,60,21,10)
   link('crypt south hub timer','waste east hub sw last')
   sheet('R2','金库 · 05 与 06','Vault · 05 & 06','第二间的高处找 06，岔口南侧凭密室卡找 05。用货梯或东北口撤出。','Look up in the second room for 06. Open the south door with the Crypt card for 05. Extract by the lift or northeast exit.')
   site('start','in','金库入口','Vault entry',8,34)
   site('second','room','第二间','Second room',31,34,20,14)
   site('high','terminal','高处 · 主板 06','High · board 06',31,11,18,11)
   site('fork','room','金库岔口','Vault junction',57,34,18,14)
   site('gate','door','密室卡门','Crypt door',57,57)
   site('board','terminal','主板 05','Board 05',85,57,18,11)
   site('freight','exit','货运电梯','Freight elevator',85,34,18,11)
   site('end','exit','东北撤离点','NE exfil',85,11,18,11)
   link('timer > start second high','second fork gate board','fork > freight','fork > end')
 }
 {
   const [sheet,site,link]=facility('super')
   sheet('S1','主管站入口','Base access','确认 3-4 或 3-5 站。从南侧气闸向里走，到东侧支路取保险丝，返回西北门。','Confirm station 3-4 or 3-5. From the south airlock, use the east branch for a fuse and return to the northwest gate.')
   site('air','in','南气闸','South airlock',44,55,16)
   site('hall','room','主通道','Main corridor',44,31,20,13)
   site('east','room','东侧支路','East branch',68,31,17)
   site('fuse','fuse','保险丝','Spare fuse',91,31,18)
   site('gate','door','西北保险丝门','NW fuse gate',18,13,21,12)
   link('air hall east fuse','hall gate')
   sheet('S2','通风口与红卡','Duct & red card','爬上叠箱，回身跳上高台，经顶棚通风口进锁房。取卡后检查侧门或下方爬行通道。','Climb the crates. Turn to the ledge, then enter the locked room through the overhead duct. Check the side exit or crawlspace after printing.')
   site('stack','ladder','叠箱','Stacked crates',12,40,14,15)
   site('ledge','ladder','高台','Ledge',12,13,17)
   site('duct','hatch','顶棚通风口','Ceiling duct',40,13,21)
   site('key','print','主管红卡机','Red supervisor card',65,13,22,13)
   site('side','exit','侧门','Side door',90,13,14)
   site('crawl','exit','爬行通道','Crawlspace',65,40,17)
   link('gate stack > ledge duct > key > side','key > crawl')
 }
 // Panel coordinates (percent), not world coordinates. Hash by landmark so a
 // new/renamed site falls back to the old sheet instead of reassigning a pin.
 // The trunk only changes contrast on existing links. It grants no access.
 const charts={
   C1:[{east:[89,50,16,23],north:[65,15,18,22],jct:[65,50,20,28],fuses:[40,50,17,22],print:[14,50,21,30],central:[32,15,16,22],red:[11,15,15,22],south:[32,85,21,22],'s-lift':[11,85,15,22]},'east jct fuses print'],
   C2:[{n1:[12,62,18,31],n2:[39,62,23,39],cb1:[39,17,19,25],blue:[65,62,17,26],'n-lift':[87,34,18,32]},'n1 n2 cb1'],
   C3:[{n:[12,20,18,27],s:[12,80,18,27],hangar:[39,50,27,70],cb23:[66,50,20,32],exit:[88,20,17,25],cargo:[88,80,17,25]},'n hangar cb23|s hangar'],
   O1:[{in0:[16,85,23,22],f0:[16,57,19,19],in1:[50,85,23,22],f1:[50,57,19,19],in2:[84,85,23,22],f2:[84,57,19,19],cross:[50,34,26,19],red:[50,11,19,15]},'cross red'],
   O2:[{r:[69,84,20,23],branch:[69,49,19,26],west:[49,49,13,20],printer:[31,49,15,24],cb4:[11,49,16,24],loot:[11,15,16,22],nf:[69,15,15,20],blue:[89,15,15,20]},'r branch west printer cb4|branch nf blue'],
   O3:[{gate:[12,72,18,35],hang:[41,51,30,73],cb7:[72,24,21,32],lift:[85,72,20,32]},'gate hang cb7'],
   R1:[{hub:[40,42,25,28],timer:[40,11,20,16],south:[40,67,16,15],crypt:[40,88,20,17],east:[64,42,14,19],waste:[86,42,21,24],sw:[19,58,16,18],last:[14,87,23,19]},'crypt south hub timer'],
   R2:[{start:[11,50,16,21],second:[33,50,18,29],high:[33,14,18,21],fork:[58,50,18,26],gate:[58,85,16,20],board:[85,85,20,21],freight:[85,50,21,23],end:[85,14,19,20]},'start second fork gate board|second high'],
   S1:[{air:[37,80,22,28],hall:[37,44,23,29],east:[64,44,19,24],fuse:[87,44,17,24],gate:[14,18,21,25]},'air hall east fuse|hall gate'],
   S2:[{stack:[12,75,18,32],ledge:[12,24,18,25],duct:[37,24,21,24],key:[64,24,23,27],side:[88,24,17,25],crawl:[64,75,20,28]},'stack ledge duct key'],
   L:[{bay:[50,88,29,17],asop:[50,65,18,15],desk:[50,40,25,21],left:[15,40,21,28],right:[85,40,21,28],med:[50,13,24,18]},'bay asop desk|left desk right'],
   A:[{stg:[12,84,18,24],cave:[12,50,16,20],con:[38,50,23,30],back:[38,85,17,22],ctrl:[38,15,19,21],fuel:[65,50,18,23],rings:[87,50,15,24],core:[87,15,17,23],store:[65,85,20,22]},'stg cave con fuel rings core'],
   B4:[{rec:[17,24,25,34],shaft:[50,24,19,29],ops:[50,73,26,36],drop:[83,73,21,30]},'rec shaft ops drop'],
   B6:[{xeno:[37,23,23,34],energy:[72,23,23,31],stair:[12,23,16,26],data:[37,75,24,33],server:[65,75,19,30],well:[88,75,15,27]},'xeno data server well|xeno stair'],
   B8:[{sl8:[12,32,17,22],lab:[40,32,21,26],pens:[72,14,25,19],lobby:[87,43,17,23],at:[40,79,24,28],lift:[66,79,17,25],one:[88,79,16,23]},'sl8 lab|sl8 at lift one'],
   SB:[{sb:[12,24,17,27],guard:[12,75,18,28],freight:[36,24,20,29],inspect:[36,75,21,31],shuttle:[63,75,20,27],security:[87,75,18,27],up:[87,24,17,28]},'sb freight inspect shuttle security up'],
   H:[{entry:[11,54,16,23],ante:[33,54,17,21],disposal:[33,86,19,20],reagent:[53,54,15,21],specimen:[78,54,22,28],lad:[61,16,14,21],el:[92,16,13,21],console:[77,16,13,21]},'entry ante reagent specimen']
 }
 for(const plan of Object.values(plans)){
   plan.sections.forEach((sheet,z)=>{
     const [sizes,trunk]=charts[sheet.code]||[]
     if(!sizes)return
     const chart={},main=[],ids={}
     for(const [id,kind] of plan.pins){
       if(plan.rooms[id][0]!==z)continue
       const key=plan.siteKeys[id]
       if(!sizes[key])return
       chart[id]={box:sizes[key],key,kind};ids[key]=id
     }
     for(const leg of trunk.split('|')){
       const route=leg.split(' ').map(k=>ids[k])
       for(let i=1;i<route.length;i++)main.push([route[i-1],route[i]])
     }
     sheet.diagram={chart,main}
   })
   delete plan.siteKeys
 }
 const api={plans,labels}
 if(typeof window==='object'){
   window.FieldGuides=api
   window.FieldPlans={...plans,...window.FieldPlans}
 }
 if(typeof module==='object'&&module.exports)module.exports=api
})();
