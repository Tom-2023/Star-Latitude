// Star Latitude · Fleet orientation, addendum to the main metrical survey.
// Primary dimensions from 5.0.0-LIVE.13468618. Drawings deliberately schematic.
// Container format: metres aft, port, up. Never infer a crew seat from ship class.
'use strict'
;(function(root){
 const registry={
  "liberator":["Liberator","解放者","ANVL","Light Carrier","轻型运输舰",119,67,25,400,"2–3","anvl-liberator"],
  "tiburon":["Tiburon","激光鲨","AEGS","Heavy Gunship","重型炮艇",121,68,20,64,"7","aegs-tiburon"],
  "hammerhead":["Hammerhead","锤头鲨","AEGS","Heavy Gunship","重型炮艇",120,72,16,64,"8","aegs-hammerhead-gs"],
  "perseus":["Perseus","英仙座","RSI","Heavy Gunship","重型炮艇",100,50,25,96,"6","rsi-perseus"],
  "carrack":["Carrack","克拉克","ANVL","Expedition","远征舰",126,74,30,456,"6–12","anvl-carrack"],
  "carrackexpedition":["Carrack Expedition","克拉克 远征","ANVL","Expedition","远征舰",126,74,30,456,"6–12","anvl-carrack-expedition"],
  "galaxy":["Galaxy","银河","RSI","Modular","模块舰",110,60,25,64,"6","rsi-galaxy"],
  "c2hercules":["C2 Hercules","C2 大力神","CRUS","Medium Freight","中型货船",94,70,23,696,"2","crus-starlifter-c2"],
  "m2hercules":["M2 Hercules","M2 大力神","CRUS","Medium Freight","中型货船",94,70,23,522,"3","crus-starlifter-m2"],
  "a2hercules":["A2 Hercules","A2 大力神","CRUS","Heavy Bomber","重型轰炸机",94,70,23,216,"8","crus-starlifter-a2"],
  "starlancertac":["Starlancer TAC","星际枪骑兵 TAC","MISC","Gunship","炮艇",90,60,20,96,"—","misc-starlancer-tac"],
  "starlancermax":["Starlancer MAX","星际枪骑兵 MAX","MISC","Medium Freight","中型货船",90,60,20,224,"4","misc-starlancer-max"],
  "starfarer":["Starfarer","星际远航者","MISC","Heavy Refueling","重型加油舰",102,48.5,24.5,291,"—","misc-starfarer"],
  "starfarergemini":["Starfarer Gemini","星际远航者 双子座","MISC","Heavy Refueling","重型加油舰",102,48.5,24.5,291,"2–7","misc-starfarer-gemini"],
  "600iexplorer":["600i Explorer","600i 探索","ORIG","Expedition","远征舰",91.5,52,17,44,"5","orig-600i"],
  "600itouring":["600i Touring","600i 旅行","ORIG","Luxury Touring","豪华旅行舰",91.5,52,17,20,"—","orig-600i-touring"],
  "hullc":["Hull C","货轮 C","MISC","Heavy Freight","重型货船",91.2,36.1,26.3,4608,"4–5","misc-hull-c"],
  "constellationmkvcentaurus":["Constellation Mk V Centaurus","星座 半人马座","RSI","Medium Freight / Gun Ship","武装货船",82.5,47.5,20.3,240,"4","rsi-constellation-mk5-centaurus"],
  "asgard":["Asgard","阿斯加德","ANVL","Dropship","登陆舰",48,38,12,180,"2","anvl-asgard"],
  "400i":["400i","起源 400i","ORIG","Expedition","远征舰",56,32,12.5,42,"3–4","orig-400i"]
 }
 const aliasTable={
  "liberator":["解放者","anvlliberator","anvilliberator"],
  "tiburon":["激光鲨","鲨鱼","狂鲨","激光鲨维克罗战斗","激光鲨维科洛战争版","aegstiburon","aegistiburon","aegisdynamicstiburon","tiburonwikelowarspecial","鲨鱼维克罗战斗","aegstiburonwikelowarspecial"],
  "hammerhead":["锤头鲨","aegshammerheadgs","aegshammerhead","aegishammerhead","hammerheadbestinshowedition","锤头鲨年度展会版","aegshammerheadshowdown"],
  "perseus":["英仙座","rsiperseus"],
  "carrack":["克拉克","anvlcarrack","anvlcarrackbis2950","卡拉克","anvilcarrack","carrackwc8x","克拉克含c8x"],
  "carrackexpedition":["克拉克远征","anvlcarrackexpedition","anvilcarrackexpedition","carrackexpeditionwc8x","克拉克远征含c8x"],
  "galaxy":["银河","rsigalaxy","rsigalaxytempmedical","rsigalaxytempcargo"],
  "c2hercules":["c2大力神","crusstarlifterc2","c2herculesstarlifter","c2","crusaderc2herculesstarlifter"],
  "m2hercules":["m2大力神","crusstarlifterm2","m2herculesstarlifter","m2","crusaderm2herculesstarlifter"],
  "a2hercules":["a2大力神","crusstarliftera2","a2herculesstarlifter","a2","crusadera2herculesstarlifter","a2herculesstarlifterwikelowarspecial","a2大力神维克罗战斗","a2大力神维科洛战争版","crusstarliftera2collectormilitary"],
  "starlancertac":["星际枪骑兵tac","miscstarlancertac","星枪tac","miscstarlancertacwikelowarspecial","星际枪骑兵tac维克罗战斗","星际枪骑兵tac维科洛战争版","miscstarlancertaccollectormilitary"],
  "starlancermax":["星际枪骑兵max","miscstarlancermax","星枪max","miscstarlancermaxwikeloworkspecial","星际枪骑兵max维克罗作业","星际枪骑兵max维科洛工作版","miscstarlancermaxcollectorindust"],
  "starfarer":["星际远航者","miscstarfarer","starfarerteachsspecial","星际远航者蒂奇特装","miscstarfarerteach"],
  "starfarergemini":["星际远航者双子座","miscstarfarergemini"],
  "600iexplorer":["600i探索","orig600i","orig600ibis2951","600i","origin600i","600iexecutiveedition","600i行政版","orig600iexecutiveedition"],
  "600itouring":["600i旅行","orig600itouring","origin600itouring"],
  "hullc":["货轮c","mischullc"],
  "constellationmkvcentaurus":["星座半人马座","rsiconstellationmk5centaurus","rsiconstellationmkvcentaurus"],
  "asgard":["阿斯加德","anvlasgard","anvilasgard","asgardwikelowarspecial","阿斯加德维克罗战斗","阿斯加德维科洛战争版","anvlasgardcollectormilitary"],
  "400i":["起源400i","orig400i","origin400i"]
 }
 const palettes={
  RSI:['#74dafa','#7593fb','#f8c376'],ANVL:['#96eecc','#84bbc9','#f1bf75'],AEGS:['#97cdff','#70e5ca','#ffa174'],
  CRUS:['#7ccaff','#b3eafa','#ffb26f'],ORIG:['#e5f0ff','#8cbee8','#ffdf99'],MISC:['#90d8e7','#f3a36b','#ffe2ac']
 }
 const aliases=Object.create(null),briefings=Object.create(null),takes=Object.create(null),links=Object.create(null)
 const register=({catalog,drawings,hulls,install,area:A,pair:B,passage:L,floor:F,compartment:rect})=>{
  const bevel=(x,y,l,w)=>rect({x,y,l,w})
  // A room array is [id, category, centre x, centre y, length, beam,
  // bilingual label, rank, extra fields]. The leading "+" denotes port/stbd.
  const mkRoom=([id,kind,x,y,l,w,title,rank,opts])=>id[0]==='+'?B(id.slice(1),kind,x,y,l,w,title,rank,opts):[A(id,kind,x,y,l,w,title,rank,opts)]
  const deck=(id,z,title,hint,rooms,lanes=[])=>F(id,z,title,hint,rooms.flatMap(mkRoom),lanes.map(q=>L(...q)))
  const arm=(code,x,y,z,label,size,group='guns')=>A(code,code[0]==='M'?'turret':'station',x,y,
   code[0]==='D'?1.7:4,code[0]==='D'?1.7:4,label,65,{size,group,code,z})
  const side=(stem,idx,x,y,z,label,size,group='guns')=>[1,-1].map((s,i)=>arm(stem+(idx+i),x,s*y,z,label,size,group))
  const pinch=(label,xy,side)=>xy.map(([x,y])=>[x,side*y])
  // The frame stations are [x, half beam, crown, keel]. Only primary dimensions
  // are literal. Planform stations, coamings and panel seams are original symbols.
  function build(id,o){
   const row=registry[id],h=row[7],style='add-'+id
   catalog[id]=row
   const sections=o.frame.map(([x,,z,b])=>[x,z,b])
   const cut=o.frame.map(([x,y])=>[x,y])
   const [gx,gy,gl,gw,gz]=o.glass
   const cap=bevel(...o.cap),center=bevel(...o.spine)
   const sidePanels=[],panels=[]
   for(let j=1;j<o.frame.length;j++){
    const [x,y,t,b]=o.frame[j-1],[X,Y,T,V]=o.frame[j],d=X-x
    if(d<2)continue
    const u=x+.12*d,v=x+.89*d
    const [p,q]=[y+.12*(Y-y),y+.89*(Y-y)]
    panels.push([[u,p*.46],[v,q*.5],[v,q*.85],[u+.045*d,p*.89]])
    if(d>=5)panels.push([[u,p*.04],[v,q*.04],[v-.08*d,q*.42],[u,p*.39]])
    sidePanels.push([[u,t-(t-b)*.28],[v,T-(T-V)*.27],[v-.1*d,V+(T-V)*.35],[u,b+(t-b)*.38]])
   }
   const arms=o.fins||[]
   drawings[style]={sections,sideExtras:arms.map(([z,e,,pts])=>{
    const xs=pts.map(p=>p[0]),a=Math.min(...xs),b=Math.max(...xs)
    return bevel((a+b)*.5,z+e*.5,b-a,e)
   }),sidePanels,glassSide:bevel(gx,gz,gl*.91,h*.085),glassPlan:bevel(gx,gy,gl,gw),
    louvers:o.vents||[],pods:arms.map(([z,h,engine])=>({z,h,engine})),cap,center,...o.drawing}
   if(o.sideSil)drawings[style].sideExtras.push(...o.sideSil)
   install(id,style,cut,[...(o.plan??panels),...o.plates||[]],o.drives||[],o.floors,o.focus||0,o.mounts||[],
    {extended:true,family:o.family||id,booms:arms.map(q=>q[3]),summary:o.summary,colors:palettes[row[2]],glazeZ:gz,
     blocks:o.blocks||[],ducts:o.ducts||[],gaps:o.gaps||[],margin:o.margin,openRail:o.openRail,hardware:o.hardware,turrets:o.turrets})
   aliases[id]=id
   for(const key of aliasTable[id]||[])aliases[key]=id
   for(const [key,en,zh,deck='hull',point='hull',targets=[],pause=.43] of o.lines){
    if(en){
     const prev=takes[key]
     if(prev&&(prev[0]!==en||prev[1]!==zh))throw Error('Duplicate tour line '+key)
     takes[key]=[en,zh,pause]
    }
    if(targets.length)links[key]=targets
    ;(briefings[id]||=[]).push([key,deck,point])
   }
  }
  // The inboard bridge sits above a long sloping belly. Outboard lift engines
  // and the two separated tail booms are not part of the habitable envelope.
  function starlifterBody(){
   return {
    family:'hercules',
    frame:[[0,.82,12.8,12.35],[1.1,2.25,14.16,11.85],[3.4,3.82,15.61,11.42],[7.6,5.48,16.85,10.81],[14,7.86,17.38,9.76],[21.9,10.13,17.5,8.06],[29.7,12.88,17.4,6.43],[34.3,14.85,17.2,4.03],[43.5,17.86,18.64,2.84],[52.7,19.94,20.6,1.85],[61.6,19.5,21.94,.88],[67.6,18.43,22.9,.64],[71.2,16.19,20.3,1.04],[74.6,11,16.2,2.13],[77.55,8.18,11.18,3.83],[79.35,5.55,8.56,4.62]],
    cap:[13.4,0,19.5,5.15],spine:[47,0,22,7.4],glass:[4,0,4.16,5.3,15.64],
    fins:[
     [7.4,5.4,0,[[28.2,9.3],[32.6,12.6],[38.1,23.5],[48.7,26.9],[59.4,27.1],[67.4,18.3],[57.2,12.7],[41.5,8.4]]],
     [3.65,8.36,1,[[34.37,20.8],[34.4,27.3],[35.4,28],[48.72,28.2],[52.49,26.52],[57.6,21.85],[48.33,20.4],[37.38,19.92]]],
     [5.45,3.15,0,[[45.91,19.75],[48.37,28.56],[52.57,33.09],[64.21,35],[64.9,26.55],[68.2,18.26],[64.8,16.31],[59.2,23.48]]],
     [12.3,2.48,0,[[59.52,17.13],[69.52,18.78],[87.55,19.98],[89.16,21.66],[93.78,21.6],[94,11.24],[89.6,11.06],[82.7,15.48],[75.8,15.2],[68.46,10.44]]]
    ],
    sideSil:[[[52,15],[65.5,17],[71,15.7],[83,16.55],[91.8,21],[94,21],[93.6,15.5],[72.3,11.2]]],
    ducts:[],blocks:[],drives:[[76,10.91,5.34],[71,3.91,2.27]],vents:[]
   }
  }
  function centaurusBody(){
   return {
    family:'centaurus',
    frame:[[0,1.73,11.65,11.19],[1.44,3.58,12.29,10.07],[4.18,4.79,12.93,9.22],[7.67,5.88,13.6,8.32],[11.38,6.16,13.85,8.13],[14.5,7.36,14.2,8.11],[19.84,9.93,14.42,7.75],[25.8,11.65,15.6,5.7],[33.5,12.86,15.09,3.57],[39.22,14.73,14.74,1.2],[48.52,15.11,14.06,.88],[58.54,14.17,13.15,.41],[64.66,12.35,12.56,.32],[70.34,10.2,11.86,1.67],[76.38,7.11,10.7,3.33],[80.15,5.32,10.09,4.95]],
    cap:[13.1,0,13.6,6.87],spine:[41,0,28,5.73],glass:[4.77,0,7.58,8.31,12.98],
    fins:[
     [7.25,3.65,0,[[6.07,4.12],[11.68,7.85],[21.28,9.48],[31.38,14.08],[44.56,20.31],[49.11,21.58],[56.71,16.47],[54.25,12.74],[28.14,7.68],[16.81,4.18]]],
     [10.87,3.36,0,[[15.29,6.34],[22.41,7.99],[36.51,14.53],[49.76,19.54],[51.85,18.21],[52.29,13.88],[38.9,8.49],[25.15,5.33]]],
     [11.53,4.53,0,[[39.2,10.63],[55.3,15.26],[68.9,16.54],[76.45,9.66],[63.71,5.94],[50.39,7.86]]],
     [14.58,5.52,1,[[46.33,16.33],[49.42,19.91],[62.45,22.91],[68.1,23.75],[73.04,23.26],[74.23,22.81],[74.59,17.89],[69.67,16.43],[59.55,15],[51.9,14.85]]],
     [2.44,5.38,1,[[54.5,13.76],[60.1,18.1],[70.21,21.56],[77.42,21.32],[81.23,20.14],[82.5,16.83],[80.38,14.25],[67.22,11.6],[63.51,10.98]]],
     [8.83,1.64,0,[[58.21,12.18],[70.52,17.99],[78.7,21.46],[81.17,21.23],[72.92,12.23],[67.29,10.42]]]
    ],
    drives:[[74.2,20.65,4.35],[81.4,16.88,4.93]],blocks:[],ducts:[],
    sideSil:[[[51.17,14.12],[54.8,18.53],[67.3,20.29],[74.47,19.64],[74,15.39],[61,13.74]],[[35.96,4.64],[44.1,.67],[67.46,.29],[78.08,5.09]]]
   }
  }
  const stack=['common.tour',null,null,'stack','stack']
  const sleep={fittings:'sleep'},rec={fittings:'rec'},pin={pin:true}

  // live: perseus
  // Top nose turret above the torpedo service deck, second gun under the aft hull.
  build('perseus',{
   // Two forked engine knuckles, ventral rear turret, high central bridge,
   // swept blade tips. Longest points are the outer drive braces (100 m).
   frame:[[0,.25,9.45,8.9],[4,3.2,10.1,8.3],[8,4.7,10.3,7.3],[13,6.1,11.3,6.1],[20,7.7,11.7,5.4],[24,9.2,12,5.4],
    [34,11.7,12.5,4.7],[41,13.3,12.8,3.95],[50,13.2,13.9,3.6],[54,13.1,14.1,3.5],[58,13.6,14.9,3.6],
    [65,14.7,15.3,3.7],[72,14.7,15.4,3.5],[77,13.1,15,3.4],[80,10.8,14,4.5],[84,8.2,13.6,5.1],
    [88,7.6,13,6.2],[92,4.3,12,6.7],[93.4,3.4,11.7,7.2]],
   cap:[57.2,0,13.8,9.1],spine:[68,0,32,8.2],glass:[52.1,0,4.9,6.8,18.9],margin:.55,
   vents:[[31,7.4,5,1.22],[46,9.4,6,.79],[62,5.2,6,1.06],[79,3.2,4,.88]],
   fins:[[6.3,5.2,0,[[23,7.3],[39,10.4],[37,12.8],[31,11.2],[24.5,9.2]]],
    [6.4,5.1,0,[[40,11],[42,14.5],[48,14.5],[51,12.7],[55,14.2],[57,12.7],[57,10.3]]],
    [5.1,8.2,0,[[51,5.6],[62,16.35],[72,16.6],[77.5,11.7],[82.1,6.3],[77.6,4.8],[54,4.8]]],
    [9.7,1.1,0,[[64,15.9],[72.7,25],[73.9,24.3],[71.2,14.6]]],
    [5,4.1,0,[[81,6.1],[88,9],[90,12.6],[92,12.6],[93.4,9.3],[87.9,4.5]]],
    [4.8,10.2,1,[[75.9,15.9],[79.3,9.6],[92,8.3],[96,8.8],[97.6,15.5],[89,16.8],[77,16.5]]],
    [11.5,1.3,0,[[87.4,15.4],[96,15.8],[100,15.6],[100,14.3],[88.3,14.6]]]],
   drives:[[97.5,12,4.6,9.5],[92.8,1.3,1.8,10.1]],ducts:[[84,97.5,12,9.5,2.6,3.6,8]],
   plates:[[[6.5,2.2],[22.5,7.4],[39,10.6],[49,9.2],[35,7.5],[22.7,5.4]],[[25.4,2.2],[40.9,1.5],[48.2,3.9],[33,4.3]],
    [[40.2,6.2],[51.7,6.3],[47,10.4],[40.7,9.4]],[[69,3.9],[78.6,3.9],[84,6.7],[77.2,7.5]]],
   blocks:[[74,0,13.6,13,7,3.6],[84,0,13,6.1,4.3,2.7],[46.9,0,13.4,5.9,4.4,1.3]],
   hardware:'perseus',
   turrets:[[19,0,11.6,3.6,2,-1,10.2],[71.3,0,3.5,3.4,2,-1,11.8]],
   sideSil:[[[3,10],[11,12],[32,12.4],[28,11.3],[9,10]],[[12,12],[15.4,14.6],[24,14.6],[25.1,12]],
    [[47,12],[52,18],[65,21],[76,21],[81,14]],[[70,20],[76,24.2],[76.3,24.2],[74,20]],
    [[55,3],[66,.5],[76,.5],[76.7,4],[70,3.4]],[[65,17],[68,19],[78,19],[87,13.6],[93,12.1],[81,13]]],
   focus:1,summary:'2 × 2 S8   /   2 REMOTE   /   6 PDC',
   mountHint:'survey',
   mounts:[arm('M1',19,0,14.5,'前背炮/Fore dorsal','2 × S8','heavy'),arm('M2',70.6,0,.9,'后腹炮/Aft ventral','2 × S8','heavy'),
    arm('R1',16,0,5.5,'前遥控炮/Fwd remote','2 × S3','remote'),arm('R2',75,0,18.7,'后遥控炮/Aft remote','2 × S3','remote'),
    ...side('D',1,29,8.5,14,'前近防/Forward PDC','S1','pdc'),...side('D',3,57,9.5,3,'侧近防/Flank PDC','S1','pdc'),
    arm('D5',92,0,14,'后背近防/Aft upper PDC','S1','pdc'),arm('D6',93,0,5,'后腹近防/Aft lower PDC','S1','pdc')],
   floors:[
    deck('cargo',5.4,'货运层/Cargo','左右对接口夹着货舱。向前到鱼雷间下层，向后到腹炮入口。|The collars flank the hold. Lower torpedo rooms forward, ventral turret aft.',[
     ['+torp','torp',36.8,5.9,11,4.5,'鱼雷间/Torpedoes',87],['hold','hold',49,0,12,10,'货舱 · 96/Hold · 96',112,{mesh:[8,6,2]}],
     ['+collar','dock',48.8,10.6,3.2,3.4,'对接口/Collar',93],['lift','lift',63,-3.6,3.5,2.8,'升降梯/Lift',80],
     ['ladder','ladder',60.1,-3.6,1.8,1.6,'爬梯/Ladder',42],['lower','turret',70.6,0,6,5.8,'腹炮入口/Ventral',99]
    ],[[1.9,55,0,68,0],[1.55,49,-9,49,9]]),
    deck('main',9.2,'主甲板/Main deck','从舰桥下到主甲板，向舰尾走。左舷餐厅，右舷先军械库后宿舍，舰尾工程台。|Down from the bridge, head aft. Mess to port, armory and bunks to starboard. Engineering aft.',[
     ['nose','gunLift',24,0,5.2,5,'背炮入口/Dorsal lift',82],['service','torp',34.6,0,13.5,14,'鱼雷间上层/Upper torpedoes',80],
     ['crane','bay',48.4,0,11.9,10.4,'货舱上空/Upper hold',60],['+pods','pod',57.2,3.6,2.3,6.2,'逃生舱/Escape pods',87,{cells:2}],
     ['ladder','ladder',60.1,-3.6,1.8,1.6,'爬梯/Ladder',39],['lift','lift',63,-3.6,3.5,2.8,'升降梯/Lift',59],
     ['arms','arms',61.5,-7.6,5.3,4.2,'军械库/Armory',80],['bunks','hab',70.4,-7,10.4,8,'舰员宿舍/Bunks',97,sleep],
     ['mess','mess',66.7,6.5,15,8,'餐厅/Mess',99,rec],['eng','eng',80,0,9,8,'工程台/Engineering',101],
     ['drive','drive',85.9,0,2.8,4.2,'量子引擎/Drive',50]
    ],[[1.7,54,0,75,0],[1.6,63,-2.2,63,0]]),
    deck('top',14.2,'舰桥层/Bridge','舰长室在舰桥后方。升降梯靠右舷，旁边有爬梯。|Captain’s quarters aft of the bridge. Lift and ladder to starboard.',[
     ['bridge','bridge',54,0,8.7,7.6,'舰桥/Bridge',108],['ladder','ladder',60.1,-3.6,1.8,1.6,'爬梯/Ladder',65],
     ['lift','lift',63,-3.6,3.5,2.8,'升降梯/Lift',85],['air','lock',60.4,4.6,2.5,2.5,'气闸/Airlock',74],
     ['capt','capt',73,0,9.2,7,'舰长室/Captain',100]
    ],[[2,58,0,69,0]])
   ],
   lines:[
    ['prs.home',"You're aboard the Perseus, an R S I heavy gunship.",'这里是 RSI 英仙座重型炮艇'],
    ['prs.dim','Length overall, one hundred meters. Standard crew, six.','全长一百米  标准编制六人'],stack,
    ['prs.capt','Your quarters are on the bridge deck, aft of the lift.','舰长室就在这一层  过了升降梯往后走','top','capt',['bridge','lift']],
    ['prs.exit','One deck down, the escape pods are just forward of the lift.','下到主甲板  升降梯前方两侧是逃生舱','main','pods',['lift']],
    ['prs.crew','The mess is to port. The armory and crew quarters are to starboard.','左舷是餐厅  右舷是军械库和宿舍','main','bunks',['mess','arms']],
    ['prs.eng','Continue aft to the engineering console.','再往后就是工程台','main','eng'],
    ['prs.hold','On the cargo deck the docking collars flank the hold. Capacity, ninety-six S C U.','货运层的两座对接口分列货舱两侧  货网可装九十六 SCU','cargo','hold',['collar']],
    ['prs.torp','Forward of the hold, the torpedo rooms extend up to the main deck.','货舱前方的鱼雷间一直延伸到主甲板','cargo','torp'],
    ['prs.turret','Two twin size-eight batteries. One above the bow, the other below the aft section.','两座双联装 S8 主炮  一座在舰艏上方  另一座在后段舰腹','weapons','heavy'],
    ['prs.guard','Two remote turrets and six point-defense mounts cover the approaches.','另有两座遥控炮塔  六座自动近防炮','weapons','remote',['pdc']]
   ]
  })

  // live: hammerhead
  // Empty forebody truss. Two independent passageways, no imaginary central hold.
  build('hammerhead',{
   // The carrier-like bulkheads on either side of the void run all the way
   // to the shoulders. The two aft drives sit beside the tail, not on its tip.
   frame:[[0,4.3,8,4.4],[1.7,10,9,3.7],[5.4,13.4,10.4,2.8],[12,14.4,11.1,1.3],[20,14.8,11.7,.7],
    [24,14.8,11.5,2.3],[26,15.4,11.2,3.1],[31,15.5,11.1,3.4],[36,15.5,11.2,3.6],
    [42,16.7,11.5,3.3],[46,16.7,11.9,3.1],[50,16.9,12,2.9],[57,16.9,12.4,2.5],
    [66,16.5,12.6,2],[71,12.7,12.4,1.8],[77,11,12.3,2.1],[90,10.7,11.6,2.7],
    [100,10.5,10.9,3],[108,7.5,10.4,3.2],[115,3.6,9.9,4.2],[120,.65,9.1,7.3]],
   openRail:[[26,0],[31,3.2],[36,3.2],[42,3.2],[46,2.7],[50,0]],margin:.86,
   cap:[15.1,0,19.8,7.8],spine:[65,0,21,6.8],glass:[14.8,0,5,9,1.4],vents:[[25.3,10.7,5,1.33],[49,13,6,1.41],[84,6.7,6,1.3]],
   fins:[[3.6,6.9,0,[[.9,6],[6.8,22],[20.8,22.4],[21.7,14.4],[16.1,11.6],[3.8,8.7]]],
    [2.8,7.9,0,[[49.6,13.4],[52.9,19.8],[55.6,27.6],[63.9,27.6],[71.2,16.3],[73.4,10.6],[61,10.2]]],
    [4.5,4.3,0,[[72,9.9],[79,15.9],[97,14.4],[101.4,10],[91,7.4]]],
    [1.4,9.6,1,[[72,18],[74.6,13],[85,12.5],[100.8,12.7],[102.2,16.6],[91.5,20.3],[84.8,20.3],[83.6,19.5],[75,19.5]]]],
   drives:[[102,15,5,6.8],[111,0,3,7]],ducts:[[86,102,15,6.8,2.65,2.55,8]],
   plates:[[[3,5],[9,5],[15.8,6.7],[38,7.1],[49.4,5.8],[48.1,8.7],[36,13],[12,12.8],[5.3,9.4]],
    [[55,5.7],[57,8.4],[68.3,8.4],[67.2,5.7]],[[78,6.2],[84.3,9.4],[98,9.1],[110,6],[91,6.5]]],
   blocks:[[51.1,0,11.6,7.8,5.9,1.2],[91.6,0,11.2,16,7.4,1.1],[17,0,.8,14,9,3.9]],
   hardware:'hammerhead',
   turrets:[[16.1,24.4,7,3.75,4,0,1.8],[59.6,30.3,7,3.8,4,0,2.5],[63,0,12.5,3.15,4,1,3.5],[110.6,0,3.4,3.1,4,1,4.2]],
   sideSil:[[[54,12],[60.6,14.5],[67.5,14.2],[69,12.1]],[[60,13.5],[61,16],[67,16],[71,13.6]],
    [[105,6],[106,1.2],[114,1.2],[117,5.2]],[[10,5],[13,.35],[24,.35],[29,4]]],
   focus:1,summary:'6 MAN   /   24 × S4   /   64 SCU',
   mounts:[...side('M',1,16.1,24.4,7,'前侧炮/Forward mounts','4 × S4','flank'),
    ...side('M',3,59.6,30.3,7,'后侧炮/Aft mounts','4 × S4','flank'),
    arm('M5',63,0,14.8,'背炮/Dorsal','4 × S4','high'),arm('M6',110.6,0,3.4,'尾炮/Stern','4 × S4','tail')],
   floors:[
    deck('lower',2.6,'下置舰桥/Lower bridge','舰桥位于舰艏下方。升降梯与应急梯通向主甲板。|The bridge is beneath the bow. The lift and ladder lead to the main deck.',[
     ['bridge','bridge',17,0,10,7,'舰桥/Bridge',106],['fwd','lift',24.7,0,3.6,4,'前升降梯/Fwd lift',91],
     ['ladder','ladder',25.4,3,1.65,1.7,'爬梯/Ladder',58],['lowerHatch','hatch',95,0,3,3,'后舱口/Aft hatch',63]
    ]),
    deck('main',7,'主甲板下层/Lower main','舰桥上来后沿左右通廊向后。舰员舱在中段，左右逃生舱靠近侧炮。货梯在舰尾。|Follow either passage aft. Crew amidships. Escape pods by the side turrets. Cargo lift aft.',[
     ['air','lock',7,0,3.4,5,'前气闸/Airlock',62],['fwd','lift',24.7,0,3.6,4,'前升降梯/Fwd lift',75],
     ['+front','turret',17,20.7,6.7,6.2,'前炮/Fore mount',91],['+exit','exit',38.3,8.3,3,1.7,'舷门/Hatch',66],
     ['cabin','capt',51.8,2.7,5,4.3,'独立舱/Cabin',81],['office','ops',52,-2.8,5,4.8,'办公室/Office',70],
     ['+pods','pod',58.9,18.4,4.2,6.3,'逃生舱/Escape pods',93,{cells:3}],
     ['+flank','turret',59,25.6,6.2,6,'后侧炮/Flank mount',101],['+power','eng',64.5,15.4,4.6,6.7,'配电/Power',70],
     ['high','gunLift',63,0,3.3,3.2,'背炮梯/Dorsal lift',75],['+wc','wc',64.9,4,3.4,3,'卫浴/Head',39],
     ['hab','hab',71.1,0,8.3,10.9,'舰员宿舍/Bunks',97,sleep],['aft','lift',78.8,0,3.7,5,'后升降梯/Aft lift',63],
     ['hold','hold',91.3,0,15,12,'货梯 · 64/Cargo · 64',103,{mesh:[8,4,2]}],['tail','turret',109.9,0,6,5,'尾炮/Stern gun',92]
    ],[[2.1,17,21,17,-21],[2,17,6.8,59,6.8],[2,17,-6.8,59,-6.8],[2,59,25,59,-25],[2,59,0,106,0]]),
    deck('upper',10.6,'主甲板上层/Upper main','后梯往后是主工程台。背炮梯在中段，厨房靠右舷。|Engineering control aft of the lift. Dorsal turret amidships, kitchen to starboard.',[
     ['high','gunLift',63,0,3.3,3.2,'背炮梯/Dorsal lift',95],['stores','hold',60.8,-7,6,4.8,'储藏间/Stores',61],
     ['galley','mess',69,-3.7,8.1,6.5,'厨房/Galley',95,rec],['shield','shield',72,8.2,12,3.5,'护盾/Shield',54],
     ['aft','lift',78.8,0,3.7,5,'后升降梯/Aft lift',72],['eng','eng',89,0,14,9,'主工程台/Engineering',103],
     ['stairs','stairs',103,0,5,3,'梯道/Stairs',65],['tail','gunLift',109.9,0,3.5,3.7,'尾炮梯/Stern lift',69]
    ],[[2,63,0,105,0]])
   ],
   lines:[
    ['hh.home',"Welcome to the Hammerhead, Aegis Dynamics' heavy gunship.",'这里是圣盾动力  锤头鲨重型炮艇'],
    ['hh.dim','One hundred and twenty meters overall. Eight crew at full strength.','全舰长一百二十米  满编八人'],stack,
    ['hh.bridge','The bridge sits below the bow. The forward lift takes you up to the main deck.','舰桥在舰艏下方  搭前升降梯上主甲板','lower','bridge',['fwd']],
    ['hh.front','The first two turrets are outboard, one on either side of the lift.','前两座炮塔分列升降梯两侧','main','front',['fwd']],
    ['hh.escape','Follow either passage aft. The escape pods are just inboard of the next pair.','沿任一侧通廊向后走  后两座侧炮内侧就是逃生舱','main','pods',['flank']],
    ['hh.bunks','Crew bunks are on the centerline. The galley is upstairs.','宿舍在舰体中线上  厨房在上一层','main','hab'],
    ['hh.eng','Engineering control is just aft of the lift on the upper deck.','上层后升降梯往后就是主工程台','upper','eng',['aft']],
    ['hh.hold','One deck down, the cargo lift handles sixty-four S C U.','下到主甲板  尾部货梯可载六十四 SCU','main','hold'],
    ['hh.guns','Four side turrets, one dorsal and one astern. Six mounts, four size-fours apiece.','两舷四座  舰背与舰尾各一座  六座炮塔各配四门 S4 火炮','weapons','flank',['high','tail']]
   ]
  })

  // Tiburon keeps the lower bridge and stern gun. The solid beam assembly
  // replaces the Hammerhead's open forebody and the centre dorsal gun.
  build('tiburon',{
   frame:[[0,.7,8.9,7.4],[1.6,4.6,10,6.4],[6,9.3,11.9,5.3],[13,13,12.5,3.2],
    [20,15.2,13.1,1.5],[27,15.6,13.6,.8],[34,15.9,13.9,2.6],[37,17.2,14.4,3.8],
    [45,18.1,14.5,3.8],[51,18.9,14.5,3.6],[53,18.7,14.7,3.4],[55,15,14.8,3.5],
    [68,15.2,14.2,3],[72,12,13.3,3.1],[78,10.3,12.6,3.1],[88,10,12.5,3.8],
    [101,10.1,11.8,4.1],[110,6.2,11.5,4.2],[119,1.7,10.2,7.4],[121,.42,9.4,7.9]],
   cap:[18.6,0,23,5.9],spine:[40.2,0,19,9.6],glass:[18.8,0,6.2,9.4,1.5],margin:.82,
   vents:[[38,12,7,2.1],[82,5.6,6,1.16],[105,2.8,5,.85]],
   fins:[[2.2,3.1,0,[[12,11.5],[16.4,19.7],[20.8,19.8],[26.6,14.2],[25.5,9.3]]],
    [4.8,8,0,[[51,13],[56,23],[57.6,30.3],[64.6,30.3],[65,23.5],[71.8,18.6],[74.5,10],[64,9.7]]],
    [6,4.2,0,[[72,8.1],[80.1,14.3],[96.4,13.7],[103,9.6],[96.4,8.1]]],
    [1.6,10.3,1,[[73,18.2],[75.1,12],[93.8,10.4],[101.2,11.1],[103.4,15.4],[94.8,18.8],[87,19.1],[84.5,18],[75.2,18]]]],
   drives:[[103,13.6,4.7,7.1],[114,0,3.4,7.4]],ducts:[[84.7,103,13.6,7.1,2.4,2.7,8]],
   plates:[[[3,2.7],[31,3.4],[37,6.7],[47,6.7],[33,12.8],[18,12.5],[6,7.4]],
    [[40,6.4],[50,5.6],[71.8,6],[62,10.6],[55,12]],[[79,5.7],[86,8.8],[101,8.6],[111,5.5],[90,5.8]]],
   blocks:[[20,0,1.3,16,10,4.2],[94,0,11.8,16,5.8,.9]],
   hardware:'tiburon',
   turrets:[[19.7,16.4,3.5,2.6,1,-1,6.5],[60.8,30.7,8.4,3.3,1,-1,7.3],[111.8,0,3.6,2.8,4,1,4.9]],
   sideSil:[[[3,10.9],[42,15.7],[61,15.7],[63,13.2],[16,10.2]],[[54,13],[70,20],[73.2,20],[74.4,13]],
    [[87,10.6],[101,16.6],[104,16.6],[103,10.6]],[[104,6],[107,1],[115,1],[117,5.4]],[[10,5.4],[15,.5],[30,.5],[35,4.2]]],
   focus:1,summary:'1 × S10   /   4 × S7   /   4 × S4',
   mounts:[arm('P1',33.1,0,14.6,'轴向光束炮/Spinal beam','S10','beam'),
    ...side('R',1,20,16.5,3.3,'前遥控炮/Fore remote','S7','remote'),
    ...side('R',3,61,30.8,8.4,'中遥控炮/Mid remote','S7','remote'),
    arm('M1',112,0,3.7,'尾炮/Stern','4 × S4','tail')],
   floors:[
    deck('lower',3.5,'下置舰桥/Lower bridge','舰桥在舰艏下方。驾驶员控制中轴的 S10 光束炮。|Bridge below the bow. The pilot fires the spinal size-ten beam.',[
     ['bridge','bridge',20.6,0,10,7,'舰桥/Bridge',110],['fwd','lift',28.7,-1.2,3.5,3.3,'前升降梯/Fwd lift',93],
     ['ladder','ladder',28.6,2.2,1.8,1.7,'爬梯/Ladder',63],['lowerHatch','hatch',99.3,0,3,3,'后舱口/Aft hatch',64]
    ]),
    deck('main',7.1,'火控与货运/Gunnery & cargo','前后两组火控席各管两座遥控炮。尾炮有人操作。中轴为光束炮装置，并非可穿行的走廊。|Two pairs of remote consoles. One crewed stern gun. Do not cross the beam housing.',[
     ['fwd','lift',28.7,-1.2,3.5,3.3,'前升降梯/Fwd lift',72],['ladder','ladder',28.6,2.2,1.8,1.7,'爬梯/Ladder',50],
     ['+fore','station',20.1,10.3,4.5,4.2,'前火控/Fwd control',95],
     ['+exit','exit',41.8,9,3.3,1.8,'舷门/Hatch',63],['+side','station',62.6,24.5,4.2,4.2,'中火控/Mid control',96],
     ['+pods','pod',60.3,18.3,4,7.7,'逃生舱/Escape pods',85],
     ['+power','eng',68.3,15.5,4.6,4.5,'配电/Power',72],['aftlift','lift',82,1.1,3.6,3.4,'后升降梯/Aft lift',76],['aft','ladder',82.1,-2.4,1.8,1.7,'后爬梯/Aft ladder',56],
     ['hold','hold',95,0,14,11,'货梯 · 64/Cargo · 64',105,{mesh:[8,4,2]}],['drive','drive',104,4.5,3.1,3.4,'量子引擎/Drive',67],
     ['tail','turret',112.5,0,5.2,4.6,'尾炮/Stern gun',99]
    ],[[1.7,20.1,10.3,20.1,6.8,62.6,6.8],[1.7,20.1,-10.3,20.1,-6.8,62.6,-6.8],[1.7,62.6,24.5,62.6,-24.5],[1.8,62.6,0,87,0]]),
    deck('upper',10.6,'工程与餐厅/Engineering & mess','餐厅在右舷。向后经过升降梯到主工程台，护盾模块位于左舷。|The mess is to starboard. Engineering aft of the lift, shield units to port.',[
     ['beam','station',35.2,0,10,7,'光束炮轴线/Beam axis',77,{pin:true,nav:['中轴装备位置  不可通行','Weapon axis only · not a passage']}],
     ['galley','mess',70.5,-3.5,9,6,'餐厅/Mess',95,rec],['shield','shield',76.4,8.1,13,3.1,'护盾/Shield',84],
     ['aftlift','lift',82,1.1,3.6,3.4,'后升降梯/Aft lift',78],['aft','ladder',82.1,-2.4,1.8,1.7,'后爬梯/Aft ladder',54],
     ['eng','eng',89,0,9.5,7,'主工程台/Engineering',102]
    ],[[1.7,75,0,84,0]])
   ],
   lines:[
    ['tb.home','This is the Tiburon, an Aegis heavy gunship.','这里是圣盾动力  激光鲨重型炮艇'],
    ['tb.dim','One hundred and twenty-one meters overall. Standard crew, seven.','全舰长一百二十一米  标准编制七人'],stack,
    ['tb.bridge','The bridge is under the bow. The pilot controls the size-ten beam.','舰桥在舰艏下方  S10 光束炮由驾驶员控制','lower','bridge',['fwd']],
    ['tb.remote','Up one deck, two remote stations forward. The other two are amidships.','往上一层  前部两席负责前炮  另两席在舰体中段','main','fore',['side']],
    ['tb.escape','The escape pods are just inboard of the midship stations.','中段火控席往里走就是逃生舱','main','pods',['side']],
    ['tb.galley','One deck up, the mess is to starboard.','再往上一层  右舷是餐厅','upper','galley'],
    ['hh.eng',null,null,'upper','eng',['aftlift']],
    ['hh.hold',null,null,'main','hold'],
    ['tb.rail','The main beam runs down the spine. Four size-seven cannons cover the flanks.','主炮沿舰体中轴布置  两舷另有四门 S7 火炮','weapons','beam',['remote']],
    ['tb.tail','The stern turret is crewed. Four size-fours guard our six.','舰尾保留一座有人炮塔  四门 S4 负责后方防御','weapons','tail']
   ]
  })

  // live: carrack carrackexpedition
  // C8X describes the attached scout package. The expedition and regular
  // carrier share the same five levels and three separate belly modules.
  for(const exp of [false,true]){
   const k=exp?'carrackexpedition':'carrack'
   const lift=['lift','lift',47.4,-2.5,3.6,3.3,'前升降梯/Forward lift',69]
   const aft=['aftlift','lift',84.3,0,3.8,4.3,'后升降梯/Aft lift',79]
   const grids=[[0,-5,4,4,4],[0,0,3,4,2],[0,5,4,4,4]]
   const stations=[54.1,62.5,70.9]
   build(k,{
    frame:[[0,1,12,9],[4,4.6,15,6],[9,8.8,16.5,5],[14,10.5,18.5,4.5],[23,11.6,19.5,4],[29,13,21,3.7],
     [37,13.4,21.8,3.5],[47,14.1,22,3.5],[53,15.2,22,2],[69,16.5,22,2],[78,19.8,23,2],
     [84,23.6,24,3.5],[89,29.2,24.4,5.7],[96,30.7,24.5,6],[102,24.7,22.6,6],[110,19.7,20.8,5.4],
     [116,17.2,20.5,6],[120,12,19,6.8],[124,9,19,7],[126,7.4,18,8]],
    cap:[17,0,21,17.7],spine:[62,0,22,15],glass:[13.6,0,11,16,18.5],vents:[[31,8,5,1.2],[75,12,6,1.1],[103,11,8,1]],
    fins:[[6,6.2,0,[[48,11],[59,21],[84,31],[94,29],[83,13]]],
     [7,10,1,[[78,27],[81,32],[89,37],[97,37],[104,34],[107,30],[95,24]]],
     [6,5,0,[[91,17],[104,18],[117,25],[118,27],[111,27],[96,24]]]],
    drives:[[125,5,6],[106,31,5]],ducts:[[110,126,5,12.5,3.8,5],[94,106,31,12,2.8,4]],
    blocks:[[16,0,14.5,17,17,3],[64.5,0,20,23.6,16.5,2.7,1],[64.5,0,22,20.4,14,1.2],[94,0,23.5,16.6,14,4.5],[100,0,27.6,6,6,2.4],
     ...stations.map(x=>[x,0,1,7.2,15.6,6])],
    focus:2,summary:'3 × 152 SCU   /   T2   /   4 × 2 S4',
    mounts:[...side('M',1,89.5,30.5,18,'侧炮/Side turret','2 × S4','broadside'),arm('M3',95.8,0,7,'腹炮/Lower turret','2 × S4','ventral'),
     arm('R1',87,0,25,'背炮/Dorsal remote','2 × S4','remote')],
    floors:[
     deck('cargo',4,'货运层/Cargo','三段腹舱各 152 SCU。每段两侧为大货格，中央货格较低。|Three underbelly pods, 152 SCU each. Lower grid down the middle.',[
      ...stations.map((x,i)=>['pod'+i,'hold',x,0,7.35,16,['前舱','中舱','后舱'][i]+' · 152/Pod 0'+(i+1)+' · 152',103,{group:'cargo',subgrids:grids}])
     ]),
     deck('garage',7.3,'车库与通廊/Garage','舰艏坡道进车库，后方左舷接气闸，沿中线通往三个腹舱与后升降梯。|Forward ramp to the garage. Port airlock aft, then the three pod access points and aft lift.',[
      ['ramp','ramp',32,0,4.3,11,'前坡道/Ramp',90],['garage','garage',39.5,0,10.2,13.6,'车辆舱/Garage',103],
      lift,['port','dock',47.4,10,3.6,5,'左舷气闸/Port airlock',94],
      ...stations.map((x,i)=>['hoist'+i,'freight',x,0,3.7,3.2,'货梯 '+(i+1)+'/Pod lift '+(i+1),73,{group:'podlift'}]),
      aft,['gun','gunLift',92,0,7,9,'腹炮入口/Ventral lift',86]
     ],[[1.8,44,0,89,0],[1.8,47.4,0,47.4,8]]),
     deck('bridge',13,'舰桥与生活区/Bridge','舰长室与餐厅在左舷，宿舍与休息室在右舷。中段医疗区在机库下方，轮机区在后。|Captain and mess to port. Crew bunks and lounge to starboard. Medical below the hangar.',[
      ['bridge','bridge',16,0,13.7,8.1,'下舰桥/Lower bridge',110],['capt','capt',27.9,6.8,10.1,6,'舰长室/Captain',101],
      ['bunks','hab',29.7,-6.4,10.2,6,'舰员宿舍/Bunks',96,sleep],['pods','pod',26.2,0,4.5,3.6,'逃生舱/Pods',69,{cells:3}],
      ['mess','mess',40,6.7,10.6,8.7,'餐厅/Mess',94,rec],['lounge','lounge',40.1,-6.7,9,8.5,'休息室/Lounge',72,rec],
      lift,['bath','wc',49.7,-9.1,5,5,'卫浴/Heads',48],
      ['medical','med',66,0,20,14.4,'医疗舱 T2/Medical T2',108,{beds:[[2,1]]}],aft,
      ['+eng','eng',92.2,5.25,8.4,7,'轮机间/Engineering',74],['power','power',103.6,0,12.6,12.3,'动力间/Power room',94],
      ['+plants','power',112,4,3,4,'动力装置/Plant',50]
     ],[[2.1,29,0,55,0],[2,76,0,97,0]]),
     deck('hangar',16.9,'上舰桥与机库/Hangar','上舰桥向后先到逃生舱和无人机区，再到机库。工程台在后升降梯之后。|Heading aft from the upper bridge, pass the pods and drone rooms before the hangar. Engineering aft of the lift.',[
      ['upper','bridge',20.3,0,8.8,7.7,'上舰桥/Upper bridge',101],
      ['pods','pod',28.4,0,6.4,6,'逃生舱/Pods',92,{cells:3}],
      ['+drone','drone',39.4,6,10.4,7,'无人机舱/Drones',88],lift,
      ['hangar','bay',64.7,0,22.5,14.4,'机库/Hangar',112],aft,
      ['+gunners','gunLift',85,20.5,4.8,8,'侧炮梯/Side turret',82],
      ['console','console',90.1,0,4,5.6,'工程台/Engineering',93],['engine','eng',98,0,10.4,16,'机房/Engine room',72],
      ['drive','drive',112.5,0,8.2,8,'量子引擎/Drive',68]
     ],[[1.6,32,0,52,0],[1.6,50,-8.4,80,-8.4],[1.6,50,8.4,80,8.4],[1.7,85,-16,85,16]]),
     deck('map',22.9,'测绘层/Cartography','后升降梯连接测绘层。前方为舱外活动气闸，后方是测绘简报室。|Aft lift to cartography. EVA access forward, briefing room aft.',[
      ['air','lock',78,0,6.4,8,'舱外气闸/EVA',93],aft,['+pods','pod',88.8,5.8,4,3,'逃生舱/Pods',78,{cells:2}],
      ['brief','brief',99.2,0,16,14,'测绘室/Cartography',107],['scope','nav',100,0,4.4,5,'星图台/Chart',69,pin]
     ],[[1.8,81,0,91,0]])
    ],
    lines:[
     exp?['ca.expedition',"You're aboard the Carrack Expedition, built by Anvil Aerospace.",'这里是铁砧航天  克拉克远征型']:['ca.base',"You're aboard the Carrack, Anvil's long-range exploration ship.",'这里是铁砧航天  克拉克远征舰'],
     ['ca.dim','Length overall, one hundred and twenty-six meters. Crew, six to twelve.','全舰长一百二十六米  编制六至十二人'],stack,
     ['ca.bunks','Just aft of the lower bridge, your cabin is to port. Crew quarters are opposite.','下舰桥往后走  左舷是您的舱室  对面是舰员宿舍','bridge','capt',['bunks']],
     ['ca.mess','The mess is farther aft, opposite the lounge.','继续向后  餐厅与休息室分列两侧','bridge','mess',['lounge']],
     ['ca.med','Medical is amidships, directly below the hangar. One tier-two bed.','中段机库正下方是医疗舱  配有一张二级医疗床','bridge','medical'],
     ['ca.escape','On the upper bridge level, the escape pods are just forward of the drone rooms.','上舰桥这一层  逃生舱在无人机舱前方','hangar','pods',['drone']],
     ['ca.hangar','The hangar opens through the roof. Engineering control is aft of the lift.','机库从舰背开启  过了后升降梯就是工程台','hangar','hangar',['console']],
     ['ca.chart','The aft lift also takes you up to cartography.','后升降梯还可以上到测绘室','map','brief',['aftlift']],
     ['ca.garage','Below the bridge is the vehicle bay. The airlock is to port, just aft of the garage.','舰桥下方是车库  车库后方靠左舷是气闸','garage','garage',['port']],
     ['ca.holds','Three cargo pods under the hull. A hundred and fifty-two S C U each.','舰腹三段货舱  每段一百五十二 SCU','cargo','cargo'],
     ['ca.guns','Four twin size-four turrets. Three crewed, one remote.','四座双联装 S4 炮塔  三座有人值守  一座遥控','weapons','broadside',['ventral','remote']]
    ]
   })
  }

  // live: liberator
  // Public room directions, not a walkable survey. Do not turn the open
  // pads into an internal hangar. Cargo bays are on the starboard side.
  build('liberator',{
   // Low forward pad and a deep roller-door threshold. The raised carrier
   // deck is flanked by two continuous shoulders and outboard engine pods.
   frame:[[0,16.9,8.5,5.9],[4.7,19.1,10.4,3.1],[8,21.4,11.8,2.1],[20,22.7,13.7,1.5],
    [29,23.6,15.4,1.35],[37,24.5,17.5,.9],[48,25,18,.5],[59,25,18,.5],[70,24,17.8,.9],
    [81,23,17.5,1.4],[91,23,17.5,1.1],[102,21.7,16.9,2.5],[109.4,18.2,15.2,3.1],[115,14.2,14.9,3.6],[119,12.1,14.5,4.1]],
   cap:[35.2,-17.7,12.6,7.45],spine:[74.2,0,59,23.6],glass:[31.8,-17.7,4.8,6.64,20.7],margin:.91,
   fins:[[3.3,8.3,0,[[5.3,18.8],[8.7,25.6],[31,28.9],[48,29.1],[52,22.7],[43.5,20.1],[9.2,17.1]]],
    [8.1,6.4,0,[[31,21.4],[35.8,29.6],[39,32.4],[52.3,33.5],[54,24.7],[58,21.7],[42.3,19.6]]],
    [4.3,8.7,0,[[72,20.6],[79,28.2],[85,31.3],[96,30.5],[99,23.5],[95,19.7]]],
    [9.5,14.8,1,[[78.2,15.2],[82.5,23.8],[102,24.4],[106.1,26],[114.5,26],[117.5,23.6],[117.5,15.5],[114,13.5],[106,13.5],[103.8,15.1]]]],
   sideSil:[[[26,15.3],[30,19.8],[33,22.7],[39,22.7],[43,19.2],[58,18.3],[67,18.1],[83.2,19.4],[83,15.8]],
    [[82,16.3],[88,20.1],[97,20.5],[104,23.4],[107,25],[114,25],[117.5,22],[117.5,11],[108,9.1],[83,11.5]]],
   drives:[[117.45,19.75,11.6,17.2]],focus:1,summary:'3 PADS   /   16 SEATS   /   400 SCU',
   mounts:[arm('M1',65,-18,19,'右舷炮/Starboard','2 × S5','main'),arm('R1',62,17.4,17,'上遥控炮/Dorsal','2 × S3','remote'),
    arm('R2',96,0,2,'腹部遥控炮/Ventral','2 × S3','remote'),arm('D1',37,0,2,'近防/Point defense','S1','pdc'),arm('D2',38,16.7,17,'近防/Point defense','S1','pdc')],
   floors:[
    deck('eng',3,'工程层/Engineering','01 层集中布置工程设备。仅示意功能分区，请以实舰舱口及标识为准。|Engineering on deck one. Zonal guide only. Follow ship signage for access.',[
     ['eng','eng',68,0,43,15.6,'工程区/Engineering',105],
     ['+power','power',78.7,4.8,6,4.5,'动力装置/Plant',70,pin],['+cool','cool',54.7,4.8,6,4.5,'冷却/Cooling',69,pin]
    ]),
    deck('garage',7.8,'车辆层/Vehicle deck','分区示意。前后坡道接贯通车库。左舷为搭载舱与对接口，右舷为独立货区。|Zonal guide. Two ramps serve the garage. Troops and collar to port, freight to starboard.',[
     ['bow','ramp',23.2,0,12.3,15,'前坡道/Fwd ramp',90],['garage','garage',66.15,0,71.4,19,'贯通车库/Garage',106],
     ['stern','ramp',109,0,10.6,14.1,'后坡道/Aft ramp',90],
     ['hold','hold',62,-17,55,10.6,'右舷货区 · 400/Hold · 400',106,{subgrids:[[-17.5,0,8,4,4],[0,0,8,6,4],[17.5,0,5,4,4]]}],
     ['jump','jump',30.8,15.1,17,8.2,'搭载舱 · 16/Jump seats · 16',94,{cells:8}],
     ['arms','arms',46.9,15.6,12.1,8.3,'军械库/Armory',83],['dock','dock',54.7,22.6,10,4.4,'对接口/Collar',102],
     ['heads','wc',56.7,13.8,4.6,3.3,'卫浴/Head',59],['port','lift',75.3,17.8,4.4,5.2,'左升降梯/Port lift',79],
     ['stbd','lift',99,-16.4,4.4,5.2,'右升降梯/Stbd lift',79]
    ]),
    deck('flight',16.3,'飞行层/Flight deck','三处露天起降位。前方一处低于主甲板。左舷为整备室，右舷为舰桥、生活区和有人炮塔。|The forward pad sits below the two main pads. The ready room is to port. The bridge, crew quarters and manned turret are to starboard.',[
     ['fore','upperPad',16.9,0,23.9,24.4,'前方低位/Lower pad',95,{group:'pads'}],['mid','upperPad',58.2,0,31,25.9,'中起降位/Mid pad',95,{group:'pads'}],
     ['aft','upperPad',92,0,31,25.9,'后起降位/Aft pad',95,{group:'pads'}],['ready','ready',55,18,26,8,'整备室/Ready room',98],
     ['bridge','bridge',34.9,-17.5,16.6,8.7,'舰桥/Bridge',108],['bunks','hab',52.7,-17.5,15,8,'生活区/Habitation',96,sleep],
     ['gun','turret',65,-18,6.3,6.3,'有人炮塔/Turret',90],['port','lift',75.3,17.8,4.4,5.2,'左升降梯/Port lift',71],
     ['stbd','lift',99,-16.4,4.4,5.2,'右升降梯/Stbd lift',71]
    ])
   ],
   lines:[
    ['lib.home',"You're aboard the Liberator, Anvil's light carrier.",'这里是铁砧航天  解放者轻型运输舰'],
    ['lib.dim','One hundred and nineteen meters overall. Flight crew, two to three.','全长一百一十九米  飞行编制二至三人'],stack,
    ['lib.pads','Deck three. Three open landing pads, with the ready room to port.','三层飞行甲板有三个露天起降位  左舷是整备室','flight','pads',['ready']],
    ['lib.command','The bridge is to starboard. Crew quarters are just aft.','舰桥位于右舷  后方是舰员生活区','flight','bridge',['bunks']],
    ['lib.garage','On deck two, the vehicle bay runs between the bow and stern ramps.','二层是贯通车库  前后各有一道坡道','garage','garage',['bow','stern']],
    ['lib.dock','The port docking collar opens into the troop section. Sixteen jump seats, with an armory alongside.','左舷对接口通往搭载舱  内设十六个座位  旁边是军械库','garage','jump',['dock','arms']],
    ['lib.hold','The cargo bay is to starboard. Four hundred S C U.','右舷的独立货区可装四百 SCU','garage','hold'],
    ['lib.eng','Engineering is concentrated on deck one, below the garage.','车库下方是一层  工程设备集中在这里','eng','eng'],
    ['lib.gun','The manned turret on the starboard side carries two size-fives.','右舷的有人炮塔配两门 S5 火炮','weapons','main'],
    ['lib.guard','Two twin size-three remote turrets and two point-defense mounts complete the gun fit.','另有两座双联装 S3 遥控炮塔和两座近防炮','weapons','remote',['pdc']]
   ]
  })

  // Echo the landing-pad offsets in the small top view, too.
  hulls.liberator.panels=[[[4.95,0],[4.95,12.2],[28.85,12.2],[28.85,0]],[[29,11.75],[41,11.75]],
   [[42.7,0],[42.7,12.95],[73.7,12.95],[73.7,0]],[[76.5,0],[76.5,12.95],[107.5,12.95],[107.5,0]],
   [[4,15],[27,15],[41,15.43],[77,15.43]],[[78.8,15.1],[90,13.5],[115,13.5]],
   [[116.2,23.8],[98,24.4],[85.2,24.3]],[[35,26.4],[41,31.4],[49.5,31.9],[51.3,23.2]]]

  // live: galaxy
  // The stock hull always has two small cargo grids by the aft hangar. Only a
  // confirmed module replaces the bay. Do not infer it from a cargo estimate.
  // Use the same engineering drawing datum as the approved two-deck plan.
  // Bow (32,249), aft housings x1201, port y479. The 110 x 60 x 25 metre
  // envelope is a scale reference, not a claim that rooms were surveyed.
  const datum={x0:32,y0:249,sx:110/1169,sy:60/460}
  const gx=u=>(u-datum.x0)*datum.sx,gy=v=>(v-datum.y0)*datum.sy
  const toPlan=points=>points.map(([u,v])=>[gx(u),-gy(v)])
  // Positive y is port. Mirrored entries are anchored at their port centre.
  const district=([id,kind,u,v,du,dv,...tail])=>[id,kind,gx(u),gy(v),du*datum.sx,dv*datum.sy,...tail]
  const pathOnDeck=([w,...points])=>[w,...points.map((k,i)=>i%2?gy(k):gx(k))]
  const section=(id,z,label,hint,items,paths)=>deck(id,z,label,hint,items.map(district),paths.map(pathOnDeck))
  // The hull's widest dimension is its outboard fire-control collar.
  // It is not a full-width loft. A thin paired side rail carries the
  // forward armour, swept support and aft brace, leaving two open slots.
  // Transverse stations at the beak, bridge, pressure hull, waist,
  // module lock, hangar rails and transom. Chines are independent of
  // the outrigger and docking wing that carry the port and starboard guns.
  const spine=[
   [0,2.1,12.2,11.7],[3,3.26,12.5,11.1],[7.35,4.75,12.96,10.3],[9.8,5.87,13.22,9.86],
   [12.4,6.4,13.51,9.36],[16.2,6.72,14.1,9.11],[20.4,6.88,14.38,8.85],[24.5,7.3,14.93,8.48],
   [29.4,8.13,15.5,8.11],[32.2,8.76,15.76,7.91],[36.2,10.27,16.08,7.55],[38.7,10.99,16.28,7.38],
   [41.1,11.62,16.4,7.22],[46.4,12.91,16.82,6.67],[50,13.9,17.1,6.3],[53.6,14.45,17.38,6.1],
   [57.1,14.66,17.67,5.8],[62.2,14.91,18.12,5.55],[66.7,15.15,18.32,5.47],[70.1,14.96,18.37,5.46],
   [74.3,14.78,18.48,5.41],[80.3,14.32,18.5,5.4],[83.4,13.78,18.49,5.46],[87.3,12.71,18.36,5.58],
   [91.3,11.76,18.19,5.65],[93.7,10.35,17.91,5.72],[97.9,9.41,17.69,5.88],[99.4,9,17.48,6.04],[100.6,8.4,17.1,6.2]]
  function galaxyBody(){
   const faces=[],edges=[]
   // Main shell spans about 19.6m. The 25m release measurement is the
   // bounding volume. Do not extrude the armour to its full envelope.
   function add(points,k=.2,ink=0,shine=.48,weight=.84){
    points=points.map(([x,y,z])=>[x,y,12.5+(z-12.5)*.785])
    const mid=[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length)
    const u=points[1].map((n,i)=>n-points[0][i]),v=points[2].map((n,i)=>n-points[0][i])
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const light=Math.abs(.26*n[0]+.48*n[1]+.83*n[2])/Math.max(1e-6,Math.hypot(...n))
    faces.push({points,k:k*(.68+.43*light),ink,shine:shine*(.83+.23*light),weight,mid})
   }
   function join(a,b,k=.17,ink=0,shine=.32){
    for(let j=1;j<a.length;j++)add([a[j-1],a[j],b[j],b[j-1]],k,ink,shine)
   }
   function relief(p,d,k=.28,ink=0){
    const b=p.map(([x,y,z])=>[x,y,z-d])
    join([...p,p[0]],[...b,b[0]],.15,ink,.45)
    add(b,k*.81,ink,.55);add(p,k,ink,.68)
   }
   // Use the same cross sections for lateral, dorsal and ventral views.
   // Datum z12 remains straight along the full ship. Cut the exhaust pods
   // away from the main cargo hold instead of lofting them across the beam.
   for(const side of [-1,1]){
    const v=ps=>ps.map(([x,y,z])=>[x,y*side,z])
    const slab=(ps,d,k,ink)=>relief(v(ps),d,k,ink)
    const panel=(ps,k,ink,shine,w)=>add(v(ps),k,ink,shine,w)
    const rail=spine.map(([x,y,t,b],i)=>{
     const top=12+(t-12)*.26,low=12+(b-12)*.26
     return v([[i?x:2.56,0,t],[i?x:2.56,y*.57,t],[x,y*.91,top],[x,y,12.05],[x,y*.93,low],[i?x:2.56,y*.54,b],[i?x:2.56,0,b]])
    })
    for(let i=1;i<rail.length;i++)join(rail[i-1],rail[i],i%2?.19:.22,0,.26)
    add(rail.at(-1),.19,1,.58)
    const seam=(points,aspect='deck',weight=.81)=>{
     const rib=v(points).map(([x,y,z])=>[x,y,12.5+(z-12.5)*.785])
     rib.aspect=aspect;rib.side=side;rib.weight=weight
     edges.push(rib)
    }
    // Cut lines are fixed to the underlying plates, not to the camera.
    // Each is tagged for a gentle fade into the far side of the model.
    seam([[1.8,2.51,12.23],[12.9,4.28,13.28],[21.2,4.82,13.78],[25.6,5.84,14.44],[32.6,5.46,14.82]])
    seam([[6.9,2.25,13],[12.7,2.19,13.69],[16.8,1.09,14.27],[20.1,1.09,14.56],[23.4,2.69,14.97]])
    seam([[2.48,1.54,12.24],[10.37,1.61,13.47],[12.86,0,13.71]])
    seam([[11.5,8.08,12.77],[12.9,6.63,13.45],[22.9,6.61,13.6],[24.6,7.45,13.85],[25.9,10.7,13.07]])
    seam([[16.6,8.66,12.97],[22.2,9.06,12.95],[24.4,11.62,13.03]])
    seam([[22.3,3.63,14.73],[26.5,4.91,15.45],[31.4,4.8,15.83],[33.5,3.71,16.24],[40.9,3.7,17.05]])
    seam([[21.7,0,14.57],[23.6,1.96,15.06],[27.9,2.74,15.73],[31.8,2.45,16.44],[34.7,1.64,17.5]])
    panel([[22.8,1.2,14.82],[25.3,2.2,15.36],[30.4,2.12,16.22],[31.5,.32,16.58],[24.12,.42,15.13]],.121,1,.51)
    for(let i=0;i<4;i++){
     const x=28.5+i*1.09
     seam([[x,6.66,14.37],[x+.8,9.32,13.99]],'deck',1.13)
    }
    for(let i=0;i<3;i++){
     const x=30.08+i*.51
     seam([[x,.19,16.41],[x-.43,1.6,16.07]])
    }
    seam([[31.9,.28,16.72],[33.4,1.97,17.09],[36.5,2.43,17.5],[42.8,2.33,17.9],[44.9,1.63,17.92],[44.9,0,17.92]])
    seam([[32.55,1.49,16.82],[35.3,1.49,17.48]],'deck',1.48)
    seam([[40.3,3.32,17.49],[43.7,4.72,17.54],[48.6,4.75,17.93],[52.9,3.31,18.6],[54.3,0,18.72]])
    panel([[45.1,1.67,17.93],[46.9,.45,18.02],[49.2,.45,18.29],[47.5,1.65,18.16]],.29,1,.65)
    // Recessed cooling shoulders with six distinct trapezoidal facets.
    seam([[36.2,6.9,16.18],[37.1,9.19,16.09],[40.4,11.56,15.91],[45.82,10.58,17],[47.8,7.63,17.85]])
    seam([[47.4,8.23,17.59],[50.3,13.05,17.52],[53.9,13.55,17.88],[60.3,10.93,19.1],[62.3,10.38,19.57]])
    seam([[52.1,14.04,17.76],[55.1,12.52,18.4],[59.4,9.53,19.16],[68.4,9.1,20.13]])
    panel([[50.1,5.58,18.57],[54.2,4.6,19.17],[55.6,1.32,19.36],[52.4,.43,19],[49.1,2.24,18.33]],.085,1,.82)
    for(let i=0;i<3;i++)seam([[50.4+i*.76,1.95,18.56+i*.13],[51+i*.74,4.75,18.44+i*.15]],'deck',1.16)
    seam([[55.28,5.02,19.26],[57.9,2.85,19.64],[59.81,1.12,19.83],[66.24,1.12,20.09],[68.8,2.12,20.15],[71.19,5.64,20.33]])
    seam([[55.3,6.05,19.41],[59.6,6.32,19.73],[64.2,7.12,20.03],[70.3,6.79,20.18],[82.2,6.49,20.59],[87.81,4.4,20.6]])
    seam([[60.37,4.85,19.84],[61.23,3.12,19.87],[65.2,3.12,20.03],[66.7,4.85,20.07],[60.37,4.85,19.84]])
    for(const x of [61.75,62.61,63.48,64.33])seam([[x,3.39,20],[x+.15,4.52,20]])
    seam([[65.85,1.26,20.04],[69.9,1.31,20.19],[70.8,2.09,20.26],[81.1,2.07,20.53],[83.3,.7,20.54],[86.4,.7,20.64]])
    panel([[73.5,7.59,19.51],[76.3,9.61,19.14],[81.4,9.61,19.14],[83.1,7.59,19.51]],.193,0,.84)
    seam([[67.1,11.53,19.68],[71.85,12.84,19.17],[78.2,12.61,19.18],[82.85,12.61,18.9],[87.3,9.02,18.96]])
    seam([[69.1,11.11,19.63],[74.7,11.31,19.34],[75.8,12.7,19.2]])
    seam([[81.5,0,20.64],[81.7,4.25,20.68],[79.5,6.5,20.6]],'deck',1.39)
    seam([[86.5,0,20.65],[86.5,3.79,20.66],[83.9,6.71,20.56],[85.9,9.33,18.98]])
    panel([[88.3,.33,18.63],[88.25,4.35,18.61],[92.82,6.11,18.43],[95.48,4.24,18.15],[95.48,.33,18.16]],.178,1,.78)
    for(let j=0;j<6;j++)seam([[89.2+j*.84,.67,18.72],[89.23+j*.84,3.87,18.7]])
    seam([[94.2,6.57,17.78],[96.43,5.03,17.91],[99.09,5.03,17.64],[99.09,0,17.51]])
    // Chassis and starboard/port hinge detailing.
    seam([[1.4,2.56,12.01],[11.4,7.66,11.95],[17.5,8.76,11.95],[33.61,15.61,12.1],[38,15.52,12.1]],'side',1.2)
    seam([[8,4.4,11.71],[16.5,6.27,10.06],[26.9,9.27,10.46],[33.56,11.39,10.25],[41.48,10.87,10.31]],'side')
    for(const [x,y] of [[12,7.8],[17.8,9.6],[27.4,13.3],[31.54,14.66]]){
     seam([[x,y,11.43],[x+.8,y+.09,12.65],[x+2.69,y+.67,12.69]],'side')
    }
    seam([[42.2,17.45,13.42],[47.1,17.6,13.65],[59.62,22.31,13.81],[62.41,24.65,14.05]])
    seam([[38.7,18.93,12.95],[55.3,24.11,13.08],[61.4,25.92,13.29]],'side')
    for(const [x,y] of [[47.4,21.36],[49.2,21.89],[51.1,22.45],[57.2,24.36],[59.35,24.95]]){
     seam([[x,y,11.45],[x+.6,y+.17,13.42]],'side')
    }
    seam([[59,19.79,13.89],[60.9,23.33,13.89],[64.52,26.92,13.94],[68.3,26.92,13.99],[72.8,26.91,13.91],[73.82,24.73,13.8],[71.22,21.98,13.79]])
    panel([[64.98,23.63,13.97],[65.95,24.91,13.97],[70.65,24.91,13.94],[71.2,23.63,13.94]],.22,1,.62)
    for(let j=0;j<5;j++)seam([[66.38+j*.78,23.76,14.03],[66.38+j*.78,24.7,14.01]])
    seam([[78.23,21.68,14.13],[81.06,19.7,14.33],[84.44,18.96,14.33],[87.77,16.95,14.36]])
    // Belly keel, truss locks, split hoist frame and cargo guide channels.
    seam([[8.2,2.08,10.25],[10.41,3.42,9.92],[15.86,2.35,8.83],[29.75,2.38,7.13],[33.4,.71,6.34]],'belly')
    seam([[16.06,1.51,7.57],[17.6,1.92,7.02],[20,1.07,7.13],[31.7,1.06,6.48]],'belly')
    seam([[17.45,5.31,9.17],[25.1,9.37,8.67],[34.25,10.94,8.26],[45.54,13.6,6.22],[51.3,12.4,5.47]],'belly')
    for(let j=0;j<4;j++)seam([[31.1+j*.7,7.15,7.82],[31.4+j*.7,9.54,7.97]],'belly')
    seam([[36.8,0,6.68],[39.2,2.52,6.55],[43.42,2.59,5.67],[45.14,1.48,5.49],[50.74,1.41,5.08]],'belly')
    seam([[50.36,0,3.82],[51.38,5.81,3.87],[55.76,7.59,3.73],[68.45,7.61,3.5],[72.62,5.31,3.99],[73.88,0,4.04]],'belly',1.17)
    seam([[56.4,0,2.87],[56.4,3.75,2.85],[57.58,4.82,2.82],[69.58,4.83,2.79],[71.77,3.11,2.78],[71.77,0,2.77]],'belly',1.3)
    for(const x of [58.46,61.3,63.95,66.77,69.6]){
     seam([[x,.41,2.76],[x,3.46,2.76]],'belly')
     seam([[x-.71,5.28,3.1],[x+.77,5.28,3.13],[x+1.1,6.03,3.27],[x-.65,6.03,3.26]],'belly')
    }
    seam([[72.6,2.39,4.63],[74.4,3.34,4.5],[85.67,3.42,4.3],[90.5,3.14,4.9],[92.48,.48,4.94]],'belly')
    seam([[74.6,6.11,4.42],[78,9.47,4.34],[89.22,9.41,4.36],[92,7.48,4.47],[89.5,5.25,4.16],[75.09,5.11,4.15]],'belly')
    for(let j=0;j<5;j++)seam([[83+j*.8,.5,4.72],[83+j*.8,2.9,4.72]],'belly')
    // Split shoulder armour and flat outer chine.
    slab([[0,1.98,12.2],[10,7.9,12.7],[16,8.4,12.8],[35,15.9,13.15],[39.6,12.3,13.3],[32,6.1,14.8],[18,4.4,13.8]],1.1,.3)
    panel([[0,2,12.2],[33.8,15.25,13.18],[38.2,12,13.32],[36,11.7,13.36],[33.7,14.3,13.21]],.52,1,.58)
    slab([[7,4.4,12.15],[32,12.1,11.45],[40,10.8,10.35],[44,7.6,9.25],[20,4.7,9.1]],1.1,.16,1)
    slab([[33,15.4,13.2],[35,17.9,13.36],[60.4,25.6,13.6],[65,26.2,13.6],[64,20.7,13.65],[41.2,15.82,13.2]],2.1,.34)
    slab([[52,13,13.8],[60,20.8,13.63],[64,27.45,13.67],[74.1,27.45,13.65],[78,24.4,13.5],[72.5,21,13.3],[64,12,14.8]],2.45,.31)
    slab([[70,23.6,13.67],[74.1,27.45,13.65],[91,15.9,14.29],[88.5,13.6,14.36]],2.4,.21)
    // Struts meet at the engine spars. The wedge between them remains open.
    slab([[66.6,14.1,15.2],[70,22.6,13.7],[73,22.4,13.7],[71.1,13.8,15.3]],4.1,.14,1)
    for(let j=0;j<3;j++)panel([[41+j*2.7,17.2+j*.75,13.53],[42+j*2.7,17.4+j*.75,13.5],[39.6+j*2.7,19.3+j*.82,13.55],[38.5+j*2.7,19+j*.82,13.55]],.56,1)
    // Open fork, the gun's armoured pivot and paired horizontal blades.
    slab([[0,2,12.3],[.1,1.51,12.32],[6,1.57,12.65],[10,3.14,13.2]],.8,.58,1)
    slab([[15.4,0,8.6],[15.9,1.08,8.52],[18.6,1.16,8.5],[19.2,0,8.5]],3.1,.26,1)
    slab([[13,.27,5.7],[13,.54,5.75],[18.6,.58,5.75],[18.4,.26,5.71]],.63,.49)
    // The recessed lift is set into a shallow central frame.
    slab([[50.9,5.34,5.6],[59,6.81,4.67],[69.5,6.8,4.67],[75.8,5.6,5.68],[68.6,4.3,4.52],[55,4.1,4.61]],1.16,.26,1)
    slab([[79,4.8,5.3],[87.6,4.71,5.36],[89,6,5.34],[87,7.98,5.41],[79,7.8,5.45]],1.34,.14,1)
    // Aft supports are real sloping braces, not raised contour lines.
    for(const up of [1,-1]){
     const point=(x,y,z)=>[x,y*side,12.5+up*(z-12.5)]
     join([point(70,20.7,13.25),point(73.4,22.62,13.3),point(74.4,25,13.3)],
          [point(88.9,14,19.8),point(92,14.9,20.26),point(93,16.75,21.32)],.27,1,.52)
     relief([point(84,11.6,17),point(88.6,9.56,17.6),point(100.3,7.61,17.53),point(105,12.6,21.36),point(97,16,22.1),point(91.8,16,20.9)],up*3.2,.22)
     relief([point(89.8,15.3,13.5),point(93.1,12.6,13.5),point(101.2,11,18.2),point(96.5,14.9,20.1)],up*1.7,.24,1)
     const wall=[point(104.5,11.35,17.5),point(108.8,12.96,18),point(108.8,14.7,18),point(104.3,16.6,19.3)]
     relief(wall,up*.68,.3,1)
     const ys=[10.6,11.35,12.1,12.85,13.6,14.35,15.1,15.85,16.6]
     for(let j=0;j<ys.length-1;j++){
      const y=ys[j]
      add([point(104.5,y,22.2),point(104.5,y+.32,22.2),point(104.5,y+.32,19.8),point(104.5,y,19.8)],.51,0,.48)
     }
    }
    // Three-sided turret collars. The actual battery is drawn by drawWeapons.
    slab([[63,26.5,14.2],[64.2,29.85,14.15],[66.6,30,14.15],[68.3,26.7,14.2]],3.5,.45,1)
    // Low foredeck bridge, aft dorsal spine and recessed service spine.
    slab([[32,0,16.5],[34.4,2.9,17.2],[40.7,3,17.85],[45,2.5,17.8],[47,0,17.7]],1.78,.29)
    panel([[31.8,0,16.6],[33.4,3,16.8],[35.4,3,17.25],[35,0,17.42]],.73,2,.87)
    slab([[36.7,7.4,16.35],[42.5,6.5,17.4],[49.2,7.1,18.25],[47,12,17.15],[38,11.3,15.8]],1.6,.34)
    slab([[46.4,6.3,17.5],[62.2,9.6,19.4],[69.8,9.4,20.2],[66,16.3,18.85],[55.2,15.7,18],[48.4,13.8,17.4]],2.2,.32)
    slab([[48.5,0,17.9],[59.4,6.9,19.7],[81.7,6.8,20.55],[87.3,4.5,20.45],[88.2,0,20.5]],1.9,.2)
    slab([[63.7,9,19.41],[70.6,14.2,18.9],[82,14.2,18.5],[89,9.2,18.6],[84,6,19.98]],1.5,.23,1)
    panel([[56,4.2,19.4],[60.5,1.7,19.7],[66.3,1.7,20],[70.5,4.2,20.1],[63.3,6.4,20]],.09,1,.72)
    for(let i=0;i<5;i++){
     const x=70.1+i*2.8
     panel([[x,2,20.42],[x+1,2,20.45],[x+1.8,5.4,20.55],[x+.7,5.4,20.55]],.38,1)
    }
    // A real ventral face: the centre lift, recessed keel, service strips,
    // forward mount and the two sponsons stay separate in the underside.
    slab([[11.5,.5,9.91],[15,2.2,9.15],[27,2.2,8.64],[36,1.3,7.35],[36,0,7.35],[11.5,0,9.91]],1.16,.26,1)
    slab([[17,5,10.1],[34,11.8,9.52],[51.5,14.7,7.04],[56,11.48,6.33],[51.5,7,6.15],[34,4.57,7.49]],1.21,.21)
    slab([[31,3.2,8.1],[41,4.2,6.46],[54,7.3,5.94],[47.5,7.4,5.97],[34,5,7.42]],.73,.47,1)
    slab([[51.3,0,4.75],[53,7.82,5.2],[67.6,8.7,4.91],[72,6.8,4.8],[72,0,4.7]],1.24,.22)
    slab([[57.9,.18,3.2],[57.9,3.87,3.18],[70.4,3.87,3.15],[70.4,.18,3.14]],.44,.11,1)
    slab([[73,5,6.1],[78,10.8,6.1],[90,10.79,6.01],[95,5,6.12],[89,4.21,6.1],[77,4.2,6]],1.97,.24)
    slab([[80,.2,6.12],[80,3.5,6.12],[87,3.5,6.15],[88.2,.2,6.13]],1.62,.32,1)
    // Two pairs of flattened, canted engine pods and a split stabilizer.
    for(const up of [1,-1]){
     const position=ps=>ps.map(([x,y,z])=>[x,side*y,12.5+up*(z-12.5)])
     // Low-profile exhaust blades, recessed sockets and individual braces.
     const layer=up>0?'deck':'belly'
     const mark=(ps,w=.82)=>seam(ps.map(([x,y,z])=>[x,y,12.5+up*(z-12.5)]),layer,w)
     mark([[86.2,26.1,15.25],[91.43,26.04,15.62],[98.83,18.02,20.85],[92.97,18.04,20.69],[86.2,26.1,15.25]])
     mark([[87.5,25.3,15.81],[93.43,18.9,20.04],[97.65,18.86,20.1]],1.32)
     mark([[90.3,13.61,21.69],[93.9,17.28,24.31],[98.5,17.43,25],[104.23,16.87,24.3],[107.33,15.1,23.38]])
     mark([[89.1,12.43,20.56],[93.16,11.58,21.91],[101,11.59,22.3],[104.3,12.72,22.6]])
     const flange=[]
     for(let j=0;j<=10;j++){
      const a=Math.PI*2*j/10
      flange.push([92.58+1.28*Math.cos(a),14.94+1.11*Math.sin(a),23.57+.52*Math.sin(a)])
     }
     mark(flange,1.15)
     mark(flange.map(([x,y,z])=>[92.58+.62*(x-92.58),14.94+.62*(y-14.94),z]),.69)
     mark([[101.08,12.1,22.85],[101.36,14.64,23.67],[104.53,15.63,23.71],[103.61,13.89,22.98],[101.08,12.1,22.85]])
     const nozzle=[[101.4,16.88,21.82],[103.8,17.26,22.47],[108,15.96,22.6],[110,15.06,22.32],[110,13.08,22.11],[106.44,12.43,21.86],[103.2,12.39,21.25]]
     add(position(nozzle),.17,1,.72)
     add(position([[105.6,15.83,22.63],[109.4,14.8,22.4],[109.47,13.43,22.23],[105.6,13.76,22.28]]),.38,0,.83)
     mark([[102.35,16.26,22.87],[105.96,15.76,22.81],[109.59,14.71,22.41]],.71)
     mark([[103.88,17.22,21.67],[107.11,15.7,21.37],[109.64,14.93,21.32]],.75)
     const fin=position([[85.2,26.9,15.2],[91.8,27,15.4],[101,17.5,21],[91.4,17.1,20]])
     relief(fin,up*1.09,.32,1)
     const pod=position([[88.4,13.7,20.2],[92.7,17.7,24.4],[99,17.7,25],[105,17.1,23.9],[110,15,22.2],[110,13.18,22.2],[104.7,10.9,21.7],[91.8,11,21.5]])
     relief(pod,up*4.25,.28)
     add(position([[90.6,13.7,21.8],[94,16.9,24.47],[98.8,16.9,24.72],[103,13.6,23.76],[94,12.1,22.4]]),.24,1,.48)
     for(let i=0;i<5;i++){
      const u=94+i*1.02
      add(position([[u,16.2,24.76],[u+.48,16.2,24.78],[u+1.4,13.6,23.78],[u+.88,13.6,23.78]]),.36,1,.6)
     }
    }
   }
   // Hangar coaming sits between the nacelles instead of closing the whole tail.
   add([[100.6,-6.5,7],[100.6,-7.8,8.1],[100.6,-7.8,14.7],[100.6,-6.8,16],[100.6,6.8,16],[100.6,7.8,14.7],[100.6,7.8,8.1],[100.6,6.5,7]],.17,1,.7)
   return {faces,edges}
  }
  const perimeter=[[32,232],[96,200],[200,160],[390,101],[479,91],[543,74],[722,35],[762,34],
   [783,19],[866,19],[895,40],[947,40],[984,68],[1026,68],[1000,23],[1085,23],[1149,96],[1201,116],[1201,173],[1160,190]]
  build('galaxy',{
   frame:spine.map(([x,y,t,b])=>[x,y,12.5+(t-12.5)*.785,12.5+(b-12.5)*.785]),
   cap:[38.7,0,9.2,12],spine:[75,0,13,8],glass:[34,0,7.3,10,17.3],
   fins:[],plates:[],vents:[],blocks:[],ducts:[],
   drives:[[107.9,14.4,4.7,18.5],[107.9,14.4,4.7,6.5]],summary:'3 REMOTE   /   2 × S5 EACH   /   1 MODULE',
   focus:1,
   mounts:[arm('R1',17.6,0,9.12,'前遥控炮/Forward remote','2 × S5'),...side('R',2,66,27.6,12.25,'舷侧炮/Side remote','2 × S5')],
   floors:[
    section('bay',6.6,'工程与机库/Service deck','主梯向前是工程与炮控，向后经模块舱抵达尾部机库。|From the lift go forward for engineering and fire control, aft through the module for the hangar.',[
     ['+fire','station',212,281.5,138,61,'炮控台/Fire control',81],['eng','eng',392.5,249,221,155,'工程舱/Engineering',100],
     ['term','station',316,194,24,36,'工程台/Terminal',90,pin],['lift','lift',526,249,45,42,'主梯/Lift',99],
     ['module','bay',697,249,274,220,'模块舱/Module bay',112],
     ['hangar','hangar',961.5,249,185,100,'机库/Hangar',114],['+ready','hab',950.5,363,145,60,'整备室/Ready room',77],
     ['+rack','hold',961,312.5,170,27,'货格 · 32/Grid · 32',66,{mesh:[4,2,4]}],
     ['+ladder','ladder',1069,360,37,34,'爬梯/Ladder',57],['gate','ramp',1074,249,38,110,'机库门/Hangar door',82]
    ],[[2,233,206,316,206,338,249,526,249],[2,233,292,316,292,338,249],[1.5,857,249,911,249,911,142],[1.5,911,249,911,356]]),
    section('top',13.2,'舰桥与生活区/Bridge & crew','舰桥后侧的门厅通往左舷气闸。沿右舷主廊向后抵达生活区。|Port airlock off the bridge foyer. Starboard passage aft to quarters.',[
     ['bridge','bridge',402.5,249,165,114,'四人舰桥/Bridge · 04',112],['lift','lift',542,249,34,40,'主梯/Lift',96],
     ['lock','dock',526,334.5,64,83,'对接气闸/Airlock',92],['mess','mess',612,274.5,72,181,'娱乐室/Recreation',87,rec],
     ['room1','hab',689.5,240,53,24,'船员舱/Crew cabin',56,{...sleep,group:'bunks'}],
     ['room2','hab',689.5,296,53,24,'船员舱/Crew cabin',56,{...sleep,group:'bunks'}],
     ['room3','hab',689.5,352,53,24,'船员舱/Crew cabin',56,{...sleep,group:'bunks'}],
     ['room4','hab',778.5,269,57,26,'船员舱/Crew cabin',56,{...sleep,group:'bunks'}],
     ['room5','hab',778.5,320,57,26,'船员舱/Crew cabin',60,{...sleep,group:'bunks'}],
     ['capt','capt',810,198,36,88,'舰长室/Captain',104],['+ladder','ladder',1069,360,37,34,'爬梯/Ladder',57]
    ],[[2.2,439,249,519,249,529,205,529,172,692,172,742,188,742,349],[1.5,526,249,526,347],[1.5,742,151,788,138,1069,138],[1.8,742,349,805,360,1069,360]])
   ],
   lines:[
    ['gal.home',"You're aboard the Galaxy, a modular ship built by R S I.",'这里是 RSI 银河模块舰'],
    ['gal.dim','Length overall, one hundred and ten meters. Crew assignments depend on the module fitted.','全舰长一百一十米  当班人数随模块调整'],stack,
    ['gal.dock','From the bridge, step back into the foyer. The docking airlock is to port.','从舰桥退到门厅  左舷就是对接气闸','top','lock',['bridge','lift']],
    ['gal.hab','Take the starboard passage aft for the lounge and crew cabins.','沿右舷通廊往后走  依次是休息区和舰员舱','top','bunks',['mess']],
    ['gal.capt',"The captain’s quarters are on the starboard side, near the end of that passage.",'舰长室在右舷  靠近通廊尽头','top','capt'],
    ['gal.eng','Down one deck. Engineering is forward of the main lift. Fire control is farther forward.','主梯下一层  朝舰艏走是工程舱  再往前是炮控台','bay','eng',['lift','fire','term']],
    ['gal.module','Aft of the lift is the module bay. Check your deck display for the fitted layout.','主梯后面是模块舱  具体布局请看本舰甲板图','bay','module'],
    ['gal.hangar','The hangar is at the stern. Ready rooms on either side, with thirty-two cargo units per side.','机库在舰尾  两边各有一间整备室  每侧货格可装三十二个标准货运单位','bay','hangar',['rack','ready','gate']],
    ['gal.guns','Three remote turrets, two size fives apiece. One forward and one on each beam.','三座遥控炮塔  舰艏一座  两舷各一座  都是双联 S5','weapons','guns']
   ]
  })
  const galaxy=hulls.galaxy
  galaxy.datum=datum
  galaxy.galaxyBody=galaxyBody
  const half=toPlan(perimeter)
  galaxy.outline=half.concat(half.slice().reverse().map(([x,y])=>[x,-y]))
  const fittedBay=(name,capacity,crew,rooms)=>{
   const [lower,upper]=galaxy.decks
   return {...galaxy,crew,cargo:capacity,kit:name,
    decks:[{...lower,rooms:lower.rooms.flatMap(q=>q.id==='module'?rooms.flatMap(mkRoom):[q])},upper]}
  }
  const bay={group:'module'}
  // Variants are decorated after hull compilation to share only the unchanged
  // geometry. A pilot switching modules cannot overwrite the common plan.
  galaxy.variant=kit=>{
   if(kit==='cargo')return fittedBay(kit,720,'6–8',[
    ['+load','hold',688.5,362.5,283,49,'侧舱 · 256/Side · 256',86,{...bay,mesh:[16,4,4]}],
    ['center','lift',688,249,248,152,'中央货梯 · 144/Lift · 144',106,{...bay,mesh:[12,6,2]}]
   ].map(district))
   if(kit==='medical')return fittedBay(kit,68,'6',[
    ['+ward','med',621.5,349,169,78,'病房/Ward',88,bay],['+t1','med',756,349,76,78,'医疗室 T1/Tier 1',83,bay],
    ['medlift','lift',720.5,249,267,112,'医疗升降台/Medical lift',94,bay],
    ['prep','hold',831.5,349,57,78,'整备 · 4/Prep · 4',78,{...bay,mesh:[1,2,2]}],['wc','wc',831.5,149,57,78,'卫生间/Lavatory',52,bay]
   ].map(district))
   return galaxy
  }

  // live: c2hercules m2hercules a2hercules
  // Two connected walking decks. The small height change at engineering is
  // shown in the upper-deck route, not as an extra elevator stop.
  for(const key of ['c2','m2','a2']){
   const id=key+'hercules',civil=key==='c2',bomb=key==='a2'
   const kit=key.toUpperCase()
   const steps=[
    ['lift','lift',43.62,7.9,3.5,3.5,'主梯/Lift',94],
    ['ladder','ladder',38.4,6.8,1.7,1.5,'爬梯/Ladder',72]
   ]
   const bays=bomb?[
    ['hold','hold',40.4,0,22.7,7.8,'前货格 · 216/Hold · 216',112,{mesh:[18,6,2]}],
    ['+bombs','torp',58.8,4.8,11,5.8,'弹舱/Bomb bay',98]
   ]:[
    ['hold','hold',36,0,19.2,10.3,'前货格/Forward grid',105,{mesh:[15,8,civil?4:3],group:'grid'}],
    ['aft','hold',55,0,11.9,7.9,'后货格/Aft grid',99,{mesh:[9,6,civil?4:3],group:'grid'}]
   ]
   const stations=[
    ...side('P',1,24.5,3.5,15.2,'驾驶员炮/Pilot gun','S5','pilot'),
    arm(civil?'R1':bomb?'R4':'R2',54.5,0,1.9,'腹炮/Ventral','2 × S4','remote'),
    arm(civil?'R2':bomb?'R7':'R3',66.7,0,20.3,'尾炮/Tail','2 × S4','remote')
   ]
   if(!civil)stations.push(arm('R1',7.6,0,10.2,'首炮/Nose','2 × S4','remote'))
   if(bomb)stations.push(...side('R',2,46,23.1,3.2,'舷炮/Side','S5','heavy'),...side('R',5,59.2,15.4,3.45,'后腹炮/Aft ventral','2 × S5','heavy'))
   build(id,{
    ...starlifterBody(),
    focus:1,mounts:stations,summary:kit+'   /   2 × S5   /   '+(civil?2:bomb?7:3)+' REMOTE'+(bomb?'   /   4 × S10':''),
    floors:[
     deck('hold',6.67,'货运甲板/Cargo deck',bomb?'前货格后方是两侧弹舱，标准配置每侧两枚 S10 巨像航弹。中央通道请留空。|Aft of the cargo grid, each bay normally holds two S10 Colossus bombs. Keep the centre aisle clear.':'前后坡道通货舱。主梯和爬梯在左舷。|Ramps fore and aft. Lift and ladder to port.',[
      ['nose','ramp',20.7,0,10.2,8.7,'前坡道/Nose ramp',87],...bays,...steps,
      ['rear','ramp',69.8,0,9.6,bomb?3.8:9,'后坡道/Aft ramp',77]
     ],[[1.8,26,0,27,5.8,46,5.8,50,5.8,63.5,5.8,64.7,0],[1.5,43.6,5.9,43.6,7.5],...(bomb?[[2.1,51.7,0,66,0]]:[])]),
     deck('flight',14.08,'飞行与工程/Flight & engineering',bomb?'投弹控制在舰艏驾驶舱的主驾驶席。逃生舱在驾驶舱后，工程区在舰尾。|Bomb release at the pilot’s seat in the forward cockpit. Escape pods just behind, engineering aft.':'逃生舱在驾驶舱后。向舰尾走，生活舱在右舷，工程区稍低。|Pods behind the cockpit. Aft to starboard quarters, down a step to engineering.',[
      ['bridge','bridge',8.2,0,9.3,5.4,'驾驶舱/Cockpit',110],
      ['pods','pod',16.7,0,6.8,5.9,'逃生舱/Escape pods',91],
      ['systems','power',27,0,12.4,6.8,'系统舱/Systems',85],...steps,
      ['hab','hab',53.3,-11.2,11.9,6.7,'舰员舱/Quarters',93,sleep],
      civil?['port','mess',54.3,10.8,14.3,6.5,'餐厅与休息室/Lounge',95,rec]:
       ['port','hab',52.7,10.8,11.3,6.4,bomb?'作战席位/Stations':'乘员座席/Jump seats',89],
      ...(!civil?[['armory','arms',65.1,11.1,11.5,5.8,'军械库/Armory',90]]:[]),
      ['eng','eng',65.5,0,12,9.6,'工程区/Engineering',103],['drive','drive',68.4,-9.4,4.5,4.5,'量子引擎/Drive',75]
     ],[[1.85,10,0,14,0,14,4.3,34,4.3,41,0,59.7,0],[1.5,43.6,7.9,43.6,0],[1.7,52.4,-8.2,52.4,7.9],[1.5,57.3,6.1,65,6.1,65,8.8]])
    ],
    lines:[
     [key+'.home',civil?"You're aboard Crusader's C two Hercules, the civilian transport.":bomb?"You're aboard Crusader's A two Hercules, the heavy bomber.":"You're aboard Crusader's M two Hercules, the military transport.",'这里是十字军工业 '+kit+' 大力神'+(civil?'民用运输机':bomb?'重型轰炸机':'军用运输机')],
     [key+'.dim','Length overall, ninety-four meters. Standard crew, '+(civil?'two.':bomb?'eight.':'three.'),'全舰长九十四米  标准编制'+(civil?'两人':bomb?'八人':'三人')],stack,
     ...(bomb?[['a2.release',"Bomb release controls are at the pilot's seat in the forward cockpit.",'上层前方是驾驶舱  投弹控制在主驾驶席','flight','bridge']]:[]),
     ['herc.fwd','The escape pods are just behind the cockpit. Ship systems are one compartment farther aft.','逃生舱紧靠驾驶舱后方  往后一个舱段就是系统舱','flight','pods',['bridge','systems']],
     ['herc.lift','Both the lift and the ladder are on the port side. They lead down to the cargo deck.','主梯和爬梯都在左舷  往下通到货运甲板','flight','lift',['ladder']],
     civil?['herc.lounge','Bunks to starboard. The galley and lounge are across the passage to port.','宿舍在右舷  通廊对面的左舷是厨房和休息室','flight','hab',['port']]:
      ['herc.arms','Quarters to starboard. The armory is farther aft on the port side.','宿舍在右舷  军械库在左舷靠后的位置','flight','hab',['armory']],
     ['herc.eng','Engineering sits aft, a few steps down. The quantum drive is to starboard.','往舰尾下几级台阶就是工程区  量子引擎在右舷','flight','eng',['drive']],
     bomb?['a2.rack','Cargo forward, bomb bays aft. Keep the center aisle clear. The forward grid holds two hundred and sixteen units.','前货格可装二百一十六个标准货运单位  弹舱在后  中央通道请留空','hold','hold',['bombs','rear']]:
      [key+'.grid','Ramps at both ends. The grids are rated for '+(civil?'six hundred and ninety-six':'five hundred and twenty-two')+' standard cargo units.','前后坡道都通货舱  额定容量'+(civil?'六百九十六':'五百二十二')+'个标准货运单位','hold','grid',['nose','rear']],
     ...(bomb?[['a2.bombs','The standard load is four size ten Colossus bombs, two in each bay.','标配四枚 S10 巨像航弹  左右弹舱各两枚','hold','bombs']]:[]),
     ['herc.pilot','Two size five guns are under pilot control.','驾驶员控制两门 S5 舰炮','weapons','pilot'],
     [key+'.guns',civil?'Two remote turrets cover the belly and tail. Two size fours each.':bomb?'Seven remote stations. The heavy mounts carry size five guns.':'Three remote turrets, twin size fours on the nose, belly and tail.',civil?'机腹和机尾各一座双联 S4 遥控炮塔':bomb?'七个遥控炮位  重型炮位配备 S5 舰炮':'机首  机腹和机尾各一座双联 S4 遥控炮塔','weapons','remote',bomb?['heavy']:[]]
    ]
   })
  }

  // live: starlancertac starlancermax
  // The MAX armory is a partial landing, not a full third bridge deck. The
  // TAC has a dorsal snub hangar above its drop bay instead of guest cabins.
  for(const tac of [true,false]){
   const key=tac?'tac':'max',id='starlancer'+key
   const fore=[['dock','dock',25.7,3.05,4.5,3.2,'左舷对接/Port docking',96],
    ['ladder','ladder',28.6,2.15,1.2,1.45,'爬梯/Ladder',61],
    ['lift','lift',27.4,-4.7,3,2.6,'主梯/Lift',102]]
   const aft=['+elev','lift',57.4,6.1,2.6,2.5,'后梯/Lift',78]
   const arms=['arms','arms',18,0,5.35,4.9,'军械库/Armory',87]
   const bottom=tac?[arms,['+gun','turret',36.55,2.36,5.8,3.3,'炮位/Turret',83],
    ['drop','bay',43.7,0,7,5.8,'空投舱/Drop bay',108],
    ['+hatch','ramp',43.7,4.3,3.75,2.1,'舱门/Door',72],
    ['med','med',51.35,0,6.9,7.4,'医疗舱 · 2 T3/Med · 2 T3',107]]:
    [['+broad','hold',42.8,4.3,20.1,2.8,'侧货格 · 64/Side · 64',107,{mesh:[16,2,2]}]]
   const top=tac?[
    ['bunks','hab',35,-3.3,10.5,6.5,'共用宿舍/Bunks',95,sleep],
    ['mess','mess',35,4,10.5,6.8,'餐厅/Mess',85,rec],
    ['hangar','hangar',49.2,0,12,12.45,'小型机库/Snub bay',105],
    ['hangLift','lift',56.8,0,2.4,3.5,'机库梯/Lift',76]
   ]:[
    ['mess','mess',35,1.15,11,12.3,'休息区/Lounge',94,rec],
    ['+front','hab',46.9,4.25,6.1,5.8,'前舱室/Cabin A',86,{...sleep,group:'bunks'}],
    ['+back','hab',53.15,4.25,5.75,5.8,'后舱室/Cabin B',86,{...sleep,group:'bunks'}]
   ]
   build(id,{
    family:'starlancer',
    frame:[[0,2.3,11.5,9],[2.6,5.2,14.6,6.4],[8,6.4,15,5.5],[14,6.7,15.8,4],[20,8,16.5,3],[28,8.2,16.6,2.7],
     [33,9.3,16.6,1.8],[40,10,17.4,1.4],[46,10.5,tac?17:16,1.2],[56,10.9,16.8,2],[60,11.5,17,2],
     [68,10.6,18,2.8],[74,8,16.9,4],[82,7,14.6,5.5],[90,4.6,13.1,7]],
    cap:[8.2,0,10.5,9],spine:[49.2,0,12,10],glass:[5.4,0,5.7,8.65,12.05],
    fins:[[5.8,4.2,0,[[21,7],[36,10],[46,18.7],[58,25.2],[68,30],[72,29.6],[67,21],[62,9],[43,7]]],
     [2.5,11.5,1,[[36,11.4],[45,10.5],[74,12.7],[83,15.3],[83,19.1],[76,21],[54,18.2],[45,16.6]]],
     [11.9,4.1,0,[[56,9],[66,14.4],[77,16],[74,10],[65,7.9]]]],
    vents:[[19,4.3,5,1.5],[32,5.3,6,1],[65,6.1,8,2]],
    blocks:[[6.5,0,12.8,8.3,8.9,2.7],[68,0,15.7,13,9,3],[79,0,14.6,6,4,5.3],
     ...(tac?[[49,6.1,16,13,1.3,1.6],[49,-6.1,16,13,1.3,1.6],[42.8,0,16,1.3,12,1.6],[55.2,0,16,1.3,12,1.6]]:
      [[43,8.6,3,21,1.5,4.5],[43,-8.6,3,21,1.5,4.5]])],
    ducts:[[48,83,16.7,8,3.4,5.4],[69,89,4,9.4,2.5,3.8]],drives:[[83,16.7,6.8],[89,4,4.2]],
    focus:tac?0:2,summary:tac?'2 MAN   /   2 REMOTE   /   2 × T3':'4 CABINS   /   2 REMOTE   /   4 GRIDS',
    mounts:[...side('P',1,21.6,7.8,7.6,'驾驶员炮/Pilot guns','2 × S4','pilot'),
     arm('R1',34.2,0,15.8,'前遥控炮/Fore remote','2 × S4','remote'),arm('R2',67.5,0,17,'后遥控炮/Aft remote','2 × S4','remote'),
     ...(tac?side('M',1,36.9,2.4,2.1,'侧炮/Side turret','2 × S5','heavy'):[])],
    floors:[
     deck('low',4.52,tac?'空投与医疗/Deployment':'货运甲板/Cargo',tac?'舷炮入口在空投舱前，医疗舱在后。尾部坡道通车库。|Turrets forward of the drop bay, medical aft. Stern ramp into the garage.':'左、右舷货板分开。穿过后梯之间的通道抵达车辆舱。|Separate broadside platforms. Pass between the aft lifts into the vehicle bay.',[
      ...fore,...bottom,aft,
      ['+rear','hold',64.1,4.85,10.4,2.8,'后货格 · 48/Grid · 48',86,{mesh:[8,2,3]}],
      ['ramp','ramp',70.7,0,3.6,6.4,'后坡道/Ramp',84]
     ],[[1.6,26,-3.6,26,0,69,0],[1.5,57.4,-6,57.4,6],[1.4,26,0,26,2.6]]),
     ...(!tac?[deck('arms',6.72,'军械库夹层/Armory landing','前段小平台接军械库与对接通道。|Forward landing between armory and docking access.',[arms,...fore,aft],[[1.6,20.6,0,27.4,0,27.4,-4.7],[1.4,25.7,0,25.7,2.8]])]:[]),
     deck('flight',9.53,'舰桥与生活区/Bridge & crew','驾驶舱后是逃生舱，工程区在舰尾。|Escape pods behind the cockpit. Engineering aft.',[
      ['bridge','bridge',6,0,5.55,7.15,'驾驶舱/Flight deck',108],['station','station',12.45,0,6.6,7.7,'后座/Aft seats',66],
      ['pods','pod',20.85,0,6.95,6.25,'逃生舱/Escape pods',92],fore[1],fore[2],
      ...top,aft,['eng','eng',70,0,14,10.4,'工程区/Engineering',98],
      ['drive','drive',80.4,0,4,4.6,'量子引擎/Drive',70]
     ],[[1.75,15.7,0,29.7,0],[1.6,27.4,0,27.4,-4.7],[1.6,57.4,-6,57.4,6],[1.6,57,0,63.5,0],
      ...(tac?[[1.45,40,0,42,0,42,-7.45,55,-7.45,56.3,-6.1]]:[[1.4,40,0,57.4,0]])])
    ],
    lines:[
     [key+'.home',tac?"You're aboard the Starlancer T A C, a MISC assault transport.":"You're aboard the Starlancer Max, a MISC freighter.",tac?'这里是 MISC 星际枪骑兵 TAC 突击运输舰':'这里是 MISC 星际枪骑兵 MAX 货运舰'],
     [key+'.dim',tac?'Length overall, ninety meters. Eight bunks for the ship’s company, with separate seats for the drop team.':'Length overall, ninety meters. Four private cabins for a crew of four.',tac?'全舰长九十米  舰员有八张铺位  突击队另有座席':'全舰长九十米  标准编制四人  每人一间独立舱室'],stack,
     ['sl.pods','Escape pods are just aft of the cockpit. Use the starboard lift to go below.','驾驶舱后方就是逃生舱  下层请走右舷升降梯','flight','pods',['bridge','lift']],
     [key+'.hab',tac?'The mess and shared quarters are forward of the dorsal hangar. It takes a Fury.':'Past the lounge, two cabins line each side of the passage.',tac?'餐厅和共用宿舍后面是背部机库  可停一架狂怒':'休息区后面是舰员舱  通道两侧各有两间','flight',tac?'hangar':'bunks',tac?['mess','bunks']:['mess']],
     ['sl.eng','The aft lifts are just forward of engineering. The quantum drive sits against the rear bulkhead.','后梯再往舰尾走就是工程区  量子引擎靠后舱壁','flight','eng',['elev','drive']],
     [key+'.dock','The docking port is on the port side of the forward lift. The armory is closer to the bow.','前梯左舷是对接口  军械库在更靠舰艏的位置',tac?'low':'arms','dock',['lift','arms']],
     tac?['tac.drop','The drop bay seats eight. Turret access forward, two tier-three medical beds aft.','空投舱有八个座位  往前是炮塔入口  后面有两张三级医疗床','low','drop',['gun','med']]:
      ['max.broad','The side platforms carry sixty-four units apiece. Keep clear while they lower.','两侧货板各容纳六十四个标准货运单位  降下时请避让','low','broad'],
     ['sl.hold','The stern ramp opens onto the vehicle bay. The two aft grids hold ninety-six cargo units together.','从尾部坡道进入车辆舱  两侧货格共九十六个标准货运单位','low','rear',['ramp']],
     ['sl.guns','Four pilot-controlled size fours. Two more pairs on the remote turrets.','驾驶员控制四门 S4 舰炮  两座遥控炮塔各有两门 S4','weapons','remote',['pilot']],
     ...(tac?[['tac.sides','Two crewed turrets cover the flanks with twin size fives.','两舷各有一座双联 S5 载人炮塔','weapons','heavy']]:[])
    ]
   })
  }

  // live: starfarer starfarergemini
  // Four stops. The aft gunners occupy half-height access runs. Their doors
  // register one layer lower on Gemini. The six service pods are not cargo grids.
  for(const gem of [false,true]){
   const fore=gem?'S5':'S4',id=gem?'starfarergemini':'starfarer',v=gem?'sfg':'sf'
   const guns=['+turret','turret',91,8.1,4,3.6,'尾炮入口/Aft gun',83]
   const star=['stairsS','stairs',39,-14.5,13.6,3.6,'右舷楼梯/Stbd stairs',81]
   const port=['stairsP','stairs',33.6,15.3,7.9,3,'左舷楼梯/Port stairs',81]
   const egress=gem?[guns]:[]
   const service=[...(!gem?[guns]:[])]
   // Three short service bays to either side of the stern passage. These
   // are removable pods, not nozzles, ship fuel gauges or interior grids.
   const bays=[57,69,81],rack=10.25
   const podPlan=bays.map(x=>bevel(x,rack,11,8.45))
   const servicePlan=[[48,1.7],[52,5.7],[86,5.7],[91,3.3],[99,2.4],[102,.8],[102,.03],[91,.4],[82,1.8]]
   const cowl=[[20,10],[22,15.4],[27,18.5],[28.4,21.7],[32.7,24.25],[43.3,24.25],[49.5,22.7],[52,20.8],[52,16.2],[48,13],[40,10]]
   const nacelle=[[49,11],[52,13.2],[63,15.25],[72,17.1],[83,17.1],[89,15.5],[96,14.7],[96,10.5],[91,9.9],[85,7.25],[72,7.25],[65,9.55]]
   build(id,{
    family:'starfarer',
    frame:[[0,gem?4.8:3.6,10.6,6.9],[1.7,6.3,12,5.4],[5,8.1,13.2,3.2],[10,9.25,14.1,2.6],[15,9.55,14.3,2.6],
     [20,11.65,15.3,2.5],[24,15.75,18.5,2],[29,17.2,20.4,1.6],[37,17.8,20.5,1.4],[45,16.6,20.1,1.6],[49.6,14.05,19.4,2.7],
     [52,12,18.2,8.95],[58,11.8,18.5,9],[66,11.6,18.4,9],[72,11.55,18,9.3],[81,11.55,17.6,9.3],[88,11.45,16.8,8.9],
     [92,10.5,16.2,8.4],[96,7.7,15,8.45],[98.1,4.25,13.2,8.6],[99,2.05,11.8,6.7],[102,.8,7.8,5.8]],
    cap:[11.5,0,7.6,11],spine:[62,0,18,6],glass:[6.7,0,6,10.7,12.6],
    fins:[[2,14.8,1,cowl],[10.2,7.6,1,nacelle],...podPlan.map(p=>[.96,8.48,0,p]),[4.8,2.8,0,servicePlan]],
    drawing:{
     sideExtras:[[[20,8],[27,16.1],[33,17],[48,15],[52,11.6],[52,4.3],[48,1.8],[30,1.8],[24,3.7]],
      ...bays.map(x=>bevel(x,5.2,11,8.45)),[[64,12],[74,17],[86,17],[96,14.7],[96,10.4],[87,9.6],[68,9.6]],
      [[81,8.95],[88,8.3],[101,7.8],[102,6.9],[102,5.8],[97,5.9],[87,6.2],[81,7.8]]],
     glassPlan:[[1.95,0],[3.2,5.8],[7,8.65],[11,9],[9.5,7.3],[6,5.6],[5.5,0],[6,-5.6],[9.5,-7.3],[11,-9],[7,-8.65],[3.2,-5.8]],
     glassSide:[[1.9,10.9],[4.1,12.2],[11.7,12],[9.8,10.4],[2.4,10.1]],
     sidePanels:[...bays.flatMap(x=>[bevel(x,5.2,8.45,7.2),...[-3,3].map(d=>bevel(x+d,5.2,.65,8.34))]),
      bevel(61.8,14.5,13,4),bevel(81.6,14.5,18,4.9),bevel(34.6,18.6,16,3.25)]},
    plan:[cowl,nacelle,...podPlan,servicePlan,...bays.flatMap(x=>[-3.2,3.2].map(d=>bevel(x+d,rack,.63,8.35))),
     bevel(36.6,5.4,22,7),bevel(39.8,20,14,4.7),bevel(81.5,12.35,17.4,4.25),
     [[16.5,1],[20.9,1],[28,5.8],[26,11.2],[20,8.6],[17,7.4]],
     [[52,4.2],[65,4.2],[71,6.9],[85,6.9],[89,5.6],[67,5.6],[61,3.1],[52,3.1]],
     ...(gem?[bevel(2.3,2.2,2.2,3.1),bevel(24.5,12.95,5.7,3.3)]:[bevel(2.4,2.35,3.4,4.3)])],
    vents:[[34,19,7,1.6],[72,12,5,1.4]],
    drives:[[51.8,19.8,5,8.6],[95.9,12.75,4.9,13.5]],summary:'6 FUEL PODS   /   3 MAN   /   2 × '+fore,
    focus:2,mounts:[...side('P',1,14.3,4.4,8.6,'驾驶员炮/Pilot','2 × S4','pilot'),
     arm('M1',31.3,0,18.4,'前背炮/Main','2 × '+fore,'main'),...side('M',2,91,8.1,12.5,'尾炮/Aft','2 × S3','tail')],
    floors:[
     deck('hold',4.27,'货运与对接/Hold & dock','舰艏下方为人员对接口　受油船在舰尾加油臂末端对接|Crew board under the bow. The refueling connection is at the tip of the aft boom.',[
      ['dock','dock',10.7,0,6.3,5.5,'人员对接口/Crew collar',96],['link','pass',19.6,0,9.6,3,'对接通道/Access',58],
      ['grid','hold',36.6,0,10,7.7,'主货格/Main grid',112,{mesh:[7,5,5]}],
      ['+side','hold',36.6,5.65,7.65,3,'侧货格/Side grid',71,{mesh:[5,2,5]}],
      ['+alcove','hold',41.8,7.9,2.8,2.8,'小货格/Alcove',55,{mesh:[2,2,2]}],
      ['hatch','ramp',47.3,0,2.3,9,'货舱门/Hatch',85],star
     ],[[1.6,14,0,31,0],[1.6,32,0,28,-2,28,-10,34,-13],[1.6,47,0,44,0,44,-12,40,-14]]),
     deck('bridge',9.28,'舰桥与通廊/Bridge','加油控制台在驾驶席后方　从这里展开舰尾加油臂|Use the console behind the pilot to deploy the refueling boom.',[
      ['bridge','bridge',9.5,0,8.6,6,'舰桥/Bridge',111],['+pods','pod',18.9,3.55,6.3,3,'逃生舱/Escape pods',85],
      ['link','pass',27.6,0,3.3,17,'货舱入口/Gallery',76],['ladder','ladder',31.3,-11.2,2.4,2,'爬梯/Ladder',70],star,port,...egress
     ],[[1.9,14,0,27,0,27.6,10,31,15.4],[1.65,27.6,-8.4,31.2,-11.1,37,-13.4]]),
     deck('eng',13.66,'工程与维护/Engineering','出舱气闸和重力装置都在中轴。两舷检修通道通往后方。|EVA lock and gravity unit on centerline. Outboard access ways run aft.',[
      port,['+access','pass',41.2,6.4,7,3.1,'中转/Access',61],['+crawl','pass',51,10.57,11,2.3,'检修道/Service',66],
      ['eva','lock',48.4,0,5,4.2,'出舱气闸/EVA',96],['grav','power',54.2,0,5.7,5.5,'重力装置/Gravity',86],
      ['eng','eng',62.6,0,9.5,9.8,'工程间/Engine room',108],['+pods','pod',59.2,7.55,4.8,3.7,'逃生舱/Pods',83],
      ['+aft','pass',75.8,10.45,23.6,1.9,'后检修道/Access aft',63],...service
     ],[[1.55,33,14,36,10.5,41,6.4,41,-6.4],[1.5,41,0,46,0],...[1,-1].map(s=>[1.3,41,6.4*s,44,10.5*s,87.6,10.5*s,91,8.1*s])]),
     deck('main',16.63,'主甲板/Crew deck','上层前端是背部炮位。面向舰艏，宿舍在左，舰长室在右。|Top turret forward. Facing the bow, bunks left and captain right.',[
      ['dorsal','turret',30,0,3.6,3.6,'背炮入口/Main gun',85],
      ['+lift','lift',30.7,4.34,4.5,3.5,'升降梯/Lift',67],['bath','wc',26.7,8.57,3,4.4,'卫浴/Washrooms',59],
      ['change','hab',31.1,8.8,4,3.3,'更衣室/Lockers',60],['eng','ladder',35.7,-8.4,5.1,4,'检修口/Service',69],
      ['bunks','hab',41.1,8.6,12.6,4.9,'舰员宿舍/Bunks',101,sleep],['mess','mess',44,0,9.55,8.5,'公共休息区/Mess',98,rec],
      ['capt','capt',44.1,-8.4,10.3,6.5,'舰长室/Captain',102],['drive','drive',57.6,0,4.6,4,'量子引擎/Drive',75]
     ],[[1.6,31.6,0,40,0],[1.45,35,-5.4,35,5.3,44,5.3],[1.55,35,-4.9,44,-4.9]])
    ],
    lines:[
     [v+'.home',gem?"You're aboard the Starfarer Gemini, the military refueling variant.":"You're aboard the Starfarer, a MISC refueling ship.",gem?'这里是星际远航者双子座军用加油舰':'这里是 MISC 星际远航者加油舰'],
     ['sfr.dim','Length overall, one hundred and two meters. The six external fuel pods are separate from the cargo hold.','全舰长一百零二米  六个外挂燃料罐单独计算  不占用货舱'],
     ["sfr.pods","Three pods on each side.","两舷各有三只油罐"],
     ["sfr.size","With CR-60s fitted, each holds twelve SCU.","装配 CR-60 时　每只容量为十二 SCU"],
     ["sfr.total","That's seventy-two in all.","六只合计七十二 SCU"],stack,
     ['sfr.hold','The docking collar is low in the bow. Behind it, the cargo grids hold two hundred and ninety-one units.','对接口在舰艏下方  后面是货舱  容量二百九十一个标准货运单位','hold','dock',['link','grid','side','alcove']],
     ["sfr.nozzle","For refueling, line up with the tip of the aft boom,","加油时请对准舰尾加油臂末端"],
     ["sfr.collar","not the docking collar under the bow.","别对准舰艏下方的人员对接口"],
     ['sfr.bridge','The starboard stairs take you up to the gallery. Head forward for the escape pods and the bridge.','右舷楼梯上到货舱走道  朝前经过逃生舱就是舰桥','bridge','bridge',['pods','stairsS']],
     ["sfr.console","The refueling console is just behind the pilot's seat.","加油控制台就在驾驶席后方","bridge","bridge"],
     ["sfr.deploy","Deploy the boom from there.","从这里展开加油臂","bridge","bridge"],
     ['sfr.eng','On the engineering deck, the gravity unit sits between the spacewalk airlock and the engine room.','工程层的重力装置在出舱气闸与工程间之间','eng','grav',['eva','eng']],
     ['sfr.exit','More escape pods flank the engine room. Look outboard for the maintenance passages.','工程间两侧也有逃生舱  再向外就是检修通道','eng','pods',['crawl','aft']],
     ['sfr.crew','One deck up, the mess separates the port dormitory from the captain’s quarters to starboard.','上层中间是公共休息区  左舷是宿舍  右舷是舰长室','main','mess',['bunks','capt']],
     ['sfr.top','The forward turret entrance is just ahead of the lifts.','两座升降梯向前就是背炮入口','main','dorsal',['lift']],
     [v+'.gun','Twin size '+(gem?'fives':'fours')+' up top. Two more turrets guard the stern with twin size threes.','背炮为双联 '+fore+'  舰尾另有两座双联 S3 炮塔','weapons','main',['tail']]
    ]
   })
  }

  // live: 600iexplorer 600itouring
  // Use the flown 600i deck survey. No proposed rework med-bay or bigger garage.
  for(const exp of [true,false]){
   const id=exp?'600iexplorer':'600itouring',key=exp?'oxe':'oxt'
   const bridge=['bridge','bridge',8.85,0,11.9,6.4,'舰桥/Bridge',112]
   const fwd=['lift','lift',17.75,3.4,2.95,2.6,'前梯/Lift',86]
   const aft=['rear','lift',41.7,6.9,3.2,2.6,'后梯/Aft lift',76]
   const steps=['stairs','stairs',41.4,0,2.9,8.4,'楼梯/Stairs',74]
   const pods=['pods','pod',18.75,-4.7,4.3,2,'逃生舱/Pods',88]
   const shared=[
    ['capt','capt',10.4,0,8.55,8.05,'舰长套房/Suite',110,sleep],['wc','wc',17.55,-4.15,4,3.1,'卫浴/Washroom',57],
    fwd,steps,aft,['bunks','hab',51.4,-3.6,12.7,6.2,'舰员宿舍/Bunks',103,sleep],
    ['gear','arms',55.9,4.8,4.2,5.7,'更衣间/Lockers',65],['crew','hab',61.1,0,4.1,13.45,'后舱/Aft quarters',64]
   ]
   const rooms=exp?[
    ['vehicle','lift',26.3,0,11.85,10.3,'车辆升降台/Rover lift',103],
    ['+side','hold',31.85,7.61,3.1,1.9,'侧货格/Grid',66,{group:'extra',mesh:[2,1,3]}],
    ['rack','hold',37.4,-1.83,1.9,5.3,'模块货格/Grid',66,{group:'extra',mesh:[1,4,3]}]
   ]:[
    ['salon','mess',30.1,0,16.2,12,'下层会客厅/Guest lounge',98,rec],
    ['+pods','pod',64.45,2.6,2,3.6,'后逃生舱/Pods',82]
   ]
   const guests=exp?[fwd,['pods','pod',17.6,-2.2,2.8,2.2,'逃生舱/Pods',85]]:[
    bridge,fwd,pods,['hall','mess',30.6,.45,13,4,'上层会客厅/Salon',80,rec],
    ['cabinP','hab',24,5.3,4.1,3.9,'左前客舱/Port suite',75,{...sleep,group:'guests'}],
    ['cabinS','hab',24.7,-5.65,3.63,3.8,'右前客舱/Stbd suite',75,{...sleep,group:'guests'}],
    ['guestS','hab',28.85,-5.65,3.65,3.8,'右后客舱/Stbd aft',75,{...sleep,group:'guests'}],
    ['guestA','hab',34.1,-4.2,4.2,3.4,'后客舱/Aft suite',72,{...sleep,group:'guests'}]
   ]
   // Shared Origin shell with a separate centre module. The roof, rear
   // viewing gallery and panoramic bridge follow the sections, not boxes.
   const vane=[[13,10],[20,14.65],[29,18.65],[39,22.6],[47,24.78],[54,25.77],[59.5,26],[65,25.77],[70,24.95],
    [75,23.16],[79,21.14],[82,18.85],[84.8,15.66],[85.2,14.7],[82,15.4],[77,17.2],[72,18.1],[64,18.85],[52,18.45],[31,13.9]]
   const nacelle=[[40,15.8],[50,19.7],[56,20.4],[61,20.48],[69,19.72],[77,17.46],[84,14.23],[88.9,11.7],
    [89.25,8.1],[86,8.4],[80,9.8],[71,11.7],[63,12.05],[50,11.8]]
   const window=[[.95,0],[2.1,4.3],[4.85,7.83],[9.9,10.05],[14.8,11.08],[11.9,9.24],[10,5.5],[9.5,0],[10,-5.5],[11.9,-9.24],[14.8,-11.08],[9.9,-10.05],[4.85,-7.83],[2.1,-4.3]]
   build(id,{
    family:'600i',margin:.65,
    frame:[[0,1.3,10.5,8.8],[.72,3.3,11.5,7.95],[2.5,6.55,12.75,6.9],[5.4,8.98,13.8,5.55],[10,11.1,14.85,4.2],[16,13.3,15.73,2.9],
     [23,14.82,16.25,1.8],[31,16.04,16.7,1.22],[39,17.45,16.89,.76],[47,17.91,17,.65],[55,18.07,16.78,.83],[62,17.35,16.34,1.34],
     [68.9,15.44,15.9,2.35],[74,13.66,15.12,3.47],[79,11.45,14.09,4.73],[84,9.15,12.53,5.7],[88,6.54,11.6,6.35],[90.35,4.4,10.79,7.05],[91.5,2,10.25,7.74]],
    cap:[15.3,0,6.7,8.8],spine:[30,0,exp?12.5:16.1,exp?11.2:13.1],glass:[6.75,0,6.3,8.9,13.85],
    fins:[[4.1,4.9,0,vane],[4.5,6.1,1,nacelle]],
    drawing:{glassPlan:window,glassSide:[[.77,9.6],[1.9,11.68],[5.4,13.08],[11.3,13.7],[14.2,13.58],[8.1,12.37],[3.77,11.1],[2.14,9.7]],
     sideExtras:[[[14,7.7],[33,9.4],[57,10.6],[68,10.1],[77,9.13],[89.25,8.6],[89.25,5.1],[66,4.4],[51,4.64],[26,6.85]]],
     sidePanels:[[[15.1,8.1],[30.5,10.3],[52,11.4],[66,10.7],[73,9.8],[54,10.1],[29,9.3]],
      [[21.2,6.65],[35,4.73],[48.8,4.32],[65.8,5.12],[81.4,6.6],[65.4,4],[49,2.72],[36,3.25]],
      [[50,16.42],[64,15.7],[74,14.2],[78.2,13.68],[68.5,14.1],[55,15.4]],
      exp?bevel(26.3,2.6,11.85,1.34):bevel(30,11.5,15.7,1.25)]},
    plan:[vane,nacelle,[[12,10],[27,12.05],[43,13.85],[54,14.8],[62,14.33],[68,13.3],[59,16.2],[51,16.4],[40,15.24],[20,12]],
     [[29,1.45],[37,1.75],[43,4.1],[50,9.6],[45,8.14],[39,5.15],[35,4.7],[29,4.95]],
     [[45,.32],[49,4.25],[57,8.86],[65,9.03],[73,7.88],[75,5.2],[64,6.6],[56,6.04],[51,2.7]],
     [[17,10.2],[25,9.25],[35,9.7],[45,11.8],[31,11],[24,10.9],[20,11.2]],
     [[61,22],[67,21.48],[76,19.1],[72,21.33],[64,23.12],[55,23.45]],
     ...(exp?[bevel(28.5,5.4,8.8,2.25)]:[bevel(28.1,6,4.5,1.65),bevel(34,6,4.5,1.65)])],
    drives:[[89,9.95,3.65,7.04],[90.4,3.1,3.4,8.88]],vents:[[55,17,5,1.73],[75,13,4,1.46]],
    focus:exp?2:1,summary:(exp?'EXPLORER':'TOURING')+'   /   3 × S5   /   2 REMOTE',
    mounts:[arm('P1',25.62,0,13.2,'驾驶员炮/Pilot','S5','pilot'),...side('P',2,58.55,20.25,9.6,'舷炮/Flank gun','S5','pilot'),
     arm('R1',38.45,0,4.42,'腹炮/Ventral','2 × S3','remote'),arm('R2',77.75,0,10.25,'背炮/Dorsal','2 × S3','remote')],
    floors:[
     deck('main',exp?8.83:7.17,'主甲板/Main deck','舰长套房在舰艏，宿舍在后梯之后。|Owner’s cabin in the bow. Crew quarters aft of the rear lift.',[...shared,...rooms],
      [[1.38,14.65,0,19,0,19,6.2,40.5,6.2,41.3,0,59.6,0],[1.28,17.75,0,17.75,3.35]]),
     deck('mid',11.48,exp?'设备与休闲/Equipment':'舰桥与客舱/Bridge & guests','休闲区两侧是货格，再向后是两间工程舱。|Cargo grids flank the lounge. Engineering compartments farther aft.',[
      ...guests,aft,['mess','mess',58.6,0,20.4,8.8,'休闲区/Lounge',91,rec],
      ['+hold','hold',51.2,10.65,8.3,3.6,'货格 · 10/Grid · 10',85,{subgrids:[[1.4,0,4,1,2],[-2.66,0,1,1,2]]}],
      ['+eng','eng',64.1,10.65,9.6,6.35,'工程舱/Engineering',101]
     ],[[1.4,42,6.9,57.4,6.9,57.4,-6.9,64,-6.9],[1.44,57.4,6.9,64,6.9],...(exp?[]:[[1.4,14,0,39,0,42,5.65]])]),
     deck('top',exp?13.93:16.48,exp?'舰桥层/Bridge':'上层休闲区/Upper lounge','楼梯右侧为装备间，向后是观景休闲区。|Suit room to starboard of the stairs. Upper lounge aft.',[
      ...(exp?[bridge,fwd,pods,aft,['scan','station',30,0,12.5,11.5,'探索区/Exploration',89],['drive','drive',63.5,-11.5,3.4,3.8,'量子引擎/Drive',71]]:[]),
      steps,['suits','arms',42.84,-9.45,5.45,3.2,'装备间/Suits',78],
      ['mess','mess',54.8,0,14.6,13.6,'上层休闲区/Lounge',99,rec]
     ],[[1.35,42,-8,42,0,47.5,0],...(exp?[[1.47,13.6,0,41.4,0]]:[])])
    ],
    lines:[
     [key+'.home',exp?"You're aboard Origin's six hundred i Explorer.":"You're aboard Origin's six hundred i Touring.",exp?'这里是起源 600i 探索型':'这里是起源 600i 旅行型'],
     ['ox.dim','Length overall, ninety-one and a half meters. The bridge has three seats.','全舰长九十一米半  舰桥设有三个席位'],stack,
     [key+'.lock','The forward lift is to port of the bridge junction. Escape pods are to starboard.','舰桥后方  左舷是前梯  右舷是逃生舱',exp?'top':'mid','bridge',['lift','pods']],
     ['ox.owner','Take the lift down to the main deck. The owner’s suite overlooks the bow.','乘前梯下到主甲板  舰艏就是舰长套房','main','capt',['lift']],
     exp?['oxe.rover','The central lift carries a rover. Its module adds twenty-four cargo units.','舱段中央是车辆升降台  探索模块增加二十四个标准货运单位','main','vehicle',['extra']]:
      ['oxt.suites','Guest cabins surround the upper salon. The guest lounge is one level below.','客舱围绕上层会客厅  下层还有一处会客区','mid','guests',['hall']],
     ['ox.crew','Crew quarters are aft of the main stairs. The lockers are to port.','主楼梯后面是舰员宿舍  更衣间在左舷','main','bunks',['gear','stairs']],
     ['ox.power','The lounge is flanked by two small holds. Engineering is just behind them on both sides.','休闲区两侧各有一处货格  后面就是两间工程舱','mid','hold',['eng','mess']],
     ['ox.lounge','On the upper level, the suit room is to starboard of the stairs. The lounge is aft.','上层楼梯右舷是装备间  向后走是休闲区','top','mess',['stairs','suits']],
     ['ox.guns','Three size fives under pilot control, with twin size threes on each remote turret.','驾驶员控制三门 S5 舰炮  两座遥控炮塔各配两门 S3','weapons','pilot',['remote']]
    ]
   })
  }

  // live: hullc
  // The hull envelope is stowed. To keep both sets of cargo grids visible the
  // eight *external* pads are shown as folded-out legends, not cargo rooms or
  // literal attachment positions. Counts and grid aspect ratios are unchanged.
  {
   const pad=[32.9,42.4,51.9,61.4]
   const nav=['外部货架 · 货网分组缩略示意，非船内房间或展开后坐标','External cargo · grouped icons, not rooms or deployed positions']
   const access=['ladder','ladder',18.45,0,1.7,1.9,'爬梯/Ladder',76,{pin:true}]
   build('hullc',{
    frame:[[0,1.4,13,10],[2,4.5,15.3,8],[6,6.5,16.6,6.3],[13,8.8,19.6,4.5],[19,10.8,21,4],[25,10.5,22,4],
     [29,8.5,20,5],[31,3,16,8],[63.7,3,16,8],[66,7.7,20.1,6.5],[69,11,21.5,4.8],[74,13.5,26.3,0],
     [79,11.6,25.4,2],[86,9,21,5],[91.2,8.2,20.3,5.3]],
    cap:[9.9,0,8,8.9],spine:[47.2,0,35,2.2],glass:[6.2,0,4.6,9.6,15],vents:[[11,6,7,.96],[70,8.4,5,1.15]],
    fins:[...pad.map(x=>[10,4,0,[[x-4.35,2],[x-4.35,10],[x-3.1,11.1],[x+3.5,11.1],[x+4.35,10],[x+4.35,2]]]),
     [4.3,15.3,1,[[68,7],[68,12.7],[73,17.2],[76,18.05],[84.5,18.05],[88.8,15.6],[88.8,8],[81,7.4]]]],
    blocks:[...pad.map(x=>[x,0,6.4,7.9,6,11]),[72,0,18,5.1,8,5.3],[22,0,18.5,5,4,3]],
    drives:[[91,4,6.5],[88,14,6.7]],ducts:[[81,91.2,4,12.3,3.3,6.3],[77.5,88.8,13,12.5,4.2,6]],
    summary:'8 PADS   /   4,608 SCU   /   2 REMOTE',
    mounts:[arm('R1',15.5,0,19,'前遥控炮/Fore turret','2 × S3','remote'),arm('R2',75,0,21,'后遥控炮/Aft turret','2 × S3','remote'),arm('P1',6.38,0,8,'机艏炮/Nose guns','2 × S3','pilot')],
    floors:[
     deck('bridge',7.42,'舰桥与外货架/Bridge & racks','外货架按组缩绘。中央通道伸缩，不能按图量取展开距离。|External pads diagrammed in groups. Tunnel length varies with spindle extension.',[
      ['bridge','bridge',6.5,0,8.3,7.5,'舰桥/Bridge',109],access,
      ['dock','dock',22.2,4.4,9.25,4.4,'对接气闸/Airlock',97],['pods','pod',23.5,-4.41,8.9,4.5,'逃生舱/Escape pods',86,{cells:4}],
      ['spindle','pass',47.4,0,34.2,2.9,'伸缩通道/Tunnel',85],
      ['aft','air',73.3,0,5.1,4.7,'后气闸/Aft airlock',86,{nav:['舰尾高位气闸，垂向位置单列示意','Aft airlock at a higher level. Vertical offset omitted.']}],
      ...pad.map((x,i)=>['+rack'+i,'grid',x,6.9,8.3,7.45,(i===1?'外挂 · 576/Ext · 576':'外货架/Rack'),i===1?90:18,
       {nav,group:'rack',gridScale:.46,subgrids:[[-1.55,0,8,8,6],[2.4,0,4,8,6]]}])
     ],[[1.5,10.7,0,30.1,0],[1.3,22.4,-2.5,22.4,2.5],[1.4,64.4,0,70.7,0]]),
     deck('crew',12.28,'主甲板/Main deck','牵引控制台在前，爬梯后方是生活舱。|Tractor controls forward. Habs aft of the ladder.',[
      ['tractor','station',14.64,0,4.7,4.7,'牵引控制台/Tractor console',110],access,
      ['wash','wc',18.72,-3.74,2.55,2.62,'卫浴/Bathroom',64],['gear','locker',22,-4.5,2.65,1.85,'储物柜/Lockers',45],
      ['crew','hab',24.4,.64,7.74,7.87,'舰员舱/Crew quarters',102,sleep]
     ],[[1.45,16.98,0,20.58,0]])
    ],
    lines:[
     ['hc.home','This is the Hull C, a heavy freighter built by MISC.','这里是武藏工业的重型货船  货轮 C'],
     ['hc.length','Ninety-one meters with the spindle stowed. Four to five crew.','主轴收拢时舰长约九十一米  编制四到五人'],stack,
     ['hc.dock','Leaving the bridge, the docking collar is to port. Escape pods are to starboard.','从舰桥往后  对接口在左舷  逃生舱在右舷','bridge','dock',['bridge','pods']],
     ['hc.crew','Climb the ladder to the main deck. Crew quarters aft, tractor controls forward.','爬梯通往主甲板  往后是舰员舱  往前是牵引控制台','crew','crew',['ladder','tractor']],
     ['hc.tube','The tunnel through the spindle leads aft. Its length changes as the ship extends.','沿中央通道可到舰尾  主轴展开时通道随之延长','bridge','spindle',['aft']],
     ['hc.rack','Cargo rides outside, on eight pads. Total capacity, forty-six hundred and eight cargo units.','八组货架全部外挂  总容量四千六百零八个标准货运单位','bridge','rack',['spindle']],
     ['hc.guns','The nose guns and both remote turrets each carry a pair of size threes.','舰艏和两座遥控炮塔  各配两门 S3 舰炮','weapons','remote',['pilot']]
    ]
   })
  }

    // Mk IV, updated bridge and VIP airlock. Length in metres, station positions
  // are schematic. Edition IDs keep unique introductions but reuse common takes.
  for(const [name,label,cn,code,legacy,spoken=label] of [
   ['phoenix','Phoenix','凤凰座','phoenix-gs','phoenix'],
   ['phoenixemerald','Phoenix Emerald','凤凰翡翠','phoenix-emerald','phoenixemerald'],
   ['andromeda','Andromeda','仙女座','andromeda-gs','andromeda'],
   ['aquila','Aquila','天鹰座','aquila-gs','aquila'],
   ['taurus','Taurus','金牛座','taurus-gs','taurus'],
   ['tauruswikelowarspecial','Taurus Wikelo War Special','金牛座 维科洛战争版','taurus-gs-military','taurusmilitary']
  ]){
   const id='constellationmkiv'+name,vip=name.startsWith('phoenix'),trader=name.startsWith('taurus'),explorer=name==='aquila'
   const len=trader?69:62,extra=len-62,beam=trader?14.3:13.3,scu=vip?80:trader?174:96
   registry[id]=['Constellation Mk IV '+label,'星座 '+cn,'RSI',vip?'Luxury Touring':trader?'Medium Freight':explorer?'Expedition':'Gunship',vip?'豪华客运':trader?'中型货运':explorer?'远征探索':'多用途炮艇',len,beam*2,16.3,scu,'4','rsi-constellation-'+code]
   aliasTable[id]=['星座'+cn.replace(/ /g,''),cn.replace(/ /g,''), 'rsiconstellation'+legacy,'rsiconstellation'+code.replace(/-/g,''),'rsi'+id]
   const bridgeTour=[
    ['iv.helm','The pilot sits in the center. The new canopy gives you a clear view straight ahead.','驾驶席居中  新座舱盖移除了正前方的粗支柱  视野更开阔','bridge','bridge',['copilot']],
    ['iv.crew','Just aft of the bridge, the crew lift opens beside the bunks and personal lockers.','舰桥后是舰员升降梯  旁边就是舰员床位和个人储物柜','bridge','crew',['lift','locker']]
   ]
   const aft=['iv.service','At the back, engineering gives you access to power, cooling and the quantum drive.','舰尾是工程区  从这里检修电源  冷却器和量子引擎','bridge','eng',['power','cool','drive']]
   const merlin=['iv.snub','For a quick scouting run, the P fifty-two Merlin docks at the stern.','出去探路可以用舰尾停靠的 P-52 梅林','bridge','snub']
   const pairS3=['iv.turrets','The upper and lower turrets each carry a pair of size three guns.','舰背和舰腹各有一座双联装 S3 载人炮塔','weapons','turrets']
   const commonGuns=['iv.guns','You have four size five guns up front and twenty-four size two missiles.','驾驶员控制四门 S5 舰炮  另备二十四枚 S2 导弹','weapons','pilot',['missiles']]
   const lines=[
    ['iv.'+name+'.home','This is the R S I Constellation Mark Four '+spoken+'.','这里是罗伯茨太空工业的星座四型  '+cn],
    vip?['iv.vip.size','Sixty-two meters from bow to stern, with berths for four crew and separate guest quarters.','全舰长六十二米  四个舰员床位  客房另设']:
    trader?['iv.trade.size','The longer hull gives you a hundred and seventy-four cargo units across two holds.','加长舰体分设两处货舱  总容量一百七十四个标准货运单位']:
    ['iv.size','Sixty-two meters overall, with room for four crew and ninety-six cargo units.','全舰长六十二米  编制四人  货舱容量九十六个标准货运单位'],
    stack,
    ...(explorer?[['iv.canopy','The Aquila has a rounded canopy. Take the center seat for a clear view on approach.','天鹰座用的是弧形座舱盖  居中的驾驶席便于观察进场方向','bridge','bridge',['copilot']],bridgeTour[1]]:bridgeTour),
    ...(vip?[
     ['iv.door','Meeting guests at the dock? The starboard airlock leads straight into the passenger area.','去接客人时  走右舷气闸就能直接进客舱','bridge','lock',['salon']],
     ['iv.guests','There are two private guest cabins, one on either side of the passage.','走廊两侧各有一间独立的单人客房','bridge','guestP',['guestS']],
     ['iv.drink','The bar is just a few steps away. For dinner, save a seat by the panoramic windows.','再走几步就是吧台  用餐时不妨挑个全景窗边的位子','bridge','bar',['dining']],
     ['iv.saloon','After dinner, catch a show on Spectrum in the lounge.','餐后可以到休息区  看会儿光谱频道的节目','bridge','salon'],
     ['iv.suite','Further aft, the main suite has a picture window all to itself.','再往后是主套房  整扇观景窗都留给了这里的客人','bridge','suite'],
     ['iv.bath','Across the passage is the hot tub. A good spot to unwind after a long flight.','走廊对面是按摩浴池  长途飞行后可以在这里放松一下','bridge','spa'],
     aft,['iv.arch','The P seventy-two Archimedes docks at the stern, ready for shorter trips.','短途出行可以用舰尾停靠的 P-72 阿基米德','bridge','snub'],
     ['iv.vip.lift','Below the salon, the lift takes eighty cargo units, or a Lynx rover for trips ashore.','会客区下方的货梯可装八十个标准货运单位  也能带上山猫漫游车','cargo','hold'],
     ['iv.vip.guns','The pilot has four size five guns and twenty-eight size one missiles on four racks.','驾驶员控制四门 S5 舰炮  四组挂架共备二十八枚 S1 导弹','weapons','pilot',['missiles']],
     pairS3,['iv.pdc','An automatic point-defense cannon helps intercept incoming missiles.','另有一座自动近防炮  协助拦截来袭导弹','weapons','pdc']
    ]:trader?[
     aft,['iv.secure','Where the snub would normally dock, a shielded compartment takes six cargo units.','通常停靠子机的舰尾  改成了六个标准货运单位的屏蔽货舱','bridge','secure'],
     ['iv.freight','The main lift takes the other hundred and sixty-eight cargo units. Guide the crates in with the tractor beam.','主货梯装其余一百六十八个单位  用下方的牵引光束把货箱送到位','cargo','hold',['tractor']],
     commonGuns,['iv.trade.turret','A twin size three turret covers the top. The lower station is for the tractor beam.','舰背是一座双联装 S3 炮塔  舰腹工位负责牵引光束','weapons','turrets',['utility']]
    ]:[
     aft,merlin,
     explorer?['iv.ursa','Heading down to the surface? The belly lift has room for an Ursa rover.','要到地表勘探  可以用舰腹货梯带上大熊座漫游车','cargo','hold']:
     ['iv.bay','Your cargo rides on the belly lift. Leave room for a rover if you need one on the ground.','货物从舰腹升降平台进出  要带漫游车  记得提前留出车位','cargo','hold'],
     ...(explorer?[commonGuns,['iv.scan','The upper mount carries a scanner. The twin size three gun turret sits underneath.','上方安装扫描仪  下方保留一座双联装 S3 炮塔','weapons','utility',['turrets']]]:
     [['iv.and.guns','The pilot controls four size five guns, with twenty-four size twos and twenty-eight size ones in the missile racks.','驾驶员控制四门 S5 舰炮  另备二十四枚 S2 和二十八枚 S1 导弹','weapons','pilot',['missiles']],pairS3])
    ])
   ]
   const bays=vip?[
    ['+guest','hab',27.7,3.58,4.55,3.14,'单人客房/Guest cabin',98,sleep],
    ['lock','lock',31.35,-4.7,2.1,2.04,'贵宾气闸/VIP airlock',101],
    ['bar','mess',32.1,3.76,3.1,2.46,'吧台/Bar',82],
    ['dining','mess',35.49,3.5,3.12,3.45,'全景餐区/Dining',96,rec],
    ['salon','mess',35.52,-2.82,5.71,3.6,'休息区/Lounge',111,rec],
    ['suite','hab',41.26,3.09,7.54,4.05,'主套房/Main suite',110,sleep],
    ['spa','mess',41.78,-3.17,5.39,3.54,'按摩浴池/Hot tub',92,{fittings:'spa'}]
   ]:[
    ['+lock','lock',26.75,4.36,3.11,1.95,'气闸/Airlock',89],
    ['+walk','pass',36.58+extra/2,4.36,16.34+extra,1.58,'舷侧通道/Catwalk',69]
   ]
   const turrets=[...side('P',1,35.8+extra,10.42,12.72,'主炮/Pilot gun','S5','pilot'),...side('P',3,42.72+extra,10.6,3.5,'主炮/Pilot gun','S5','pilot'),
    ...(explorer?[arm('U1',10,0,13.6,'扫描仪/Scanner','SCAN','utility')]:[arm('M1',10,0,13.6,'舰背炮塔/Dorsal','2 × S3','turrets')]),
    ...(trader?[arm('U2',10,0,3.05,'牵引光束/Tractor','S2','utility')]:[arm(explorer?'M1':'M2',10,0,3.05,'舰腹炮塔/Ventral','2 × S3','turrets')]),
    ...side('K',1,31.7+extra,6.15,10.25,'侧挂导弹/Side missiles',vip?'14 × S1':'12 × S2','missiles'),
    ...(!vip&&!trader&&!explorer?side('K',3,23.25,5.82,12.13,'弹架/Racks','14 × S1','missiles'):[]),
    ...(vip?[arm('D1',30.36,0,3.06,'自动近防炮/PDC','1 × PDC','pdc')]:[])
   ]
   const pod=(x,z)=>[z,5.0,1,[[x,8.48],[x+2.3,7.35],[len-12,7.57],[len-.51,8.24],[len,11.94],[len-8.6,beam],[x+4.2,beam-.18],[x,11.52]]]
   build(id,{
    family:'connie4',frame:[[0,explorer?.72:1.7,9,6.7],[2.33,3.63,10.7,5.8],[6.1,4.54,11.7,4.86],[10.28,5.1,12.54,3.4],[15.1,5.37,12.86,3.14],[21.6,4.75,12.31,3.45],[25.8,5.74,11.97,2.28],[32,6.44,11.79,1.65],[43.55+extra,6.46,11.65,1.65],[46.93+extra,5.96,11.53,2.38],[51.37+extra,4.88,11.29,3.44],[55+extra,3,10.6,4.23],[58.8+extra,1.76,9.54,5.03]],
    cap:[10,0,4.85,5.78],spine:[36.1+extra/2,0,18.6+extra,5.22],glass:[4.08,0,6.32,7.96,10.95],
    fins:[[7.42,2.13,0,[[6.4,4.38],[8.8,8.14],[12.57,8.78],[18.21,7.58],[21.06,4.26],[13.8,4.18]]],
     [6,4.6,0,[[28.3+extra,5.12],[36.3+extra,10.55],[45.25+extra,11.04],[54.4+extra,8.12],[50.45+extra,4.12],[40+extra,5.45]]],
     pod(31+extra,11.26),pod(36.2+extra,.04)],
    blocks:[[10,0,11.9,3.48,4.56,1.7],[10,0,2.58,3.48,4.56,1.68],[34.52+extra/2,0,1.24,17.2+extra,6.75,.94]],
    drives:[[len-.11,10.12,4.2]],ducts:[[49.6+extra,len,10.14,13.72,2.32,2.4],[49.6+extra,len,10.14,2.57,2.29,2.4]],
    vents:[[18,4,4.4,1.05],[46.48+extra,4.9,4.5,1.07]],
    focus:1,summary:'4 × S5    /    '+(vip?'4 × S3   /   28 × S1   /   PDC':trader?'2 × S3   /   24 × S2   /   TRACTOR':explorer?'2 × S3   /   24 × S2   /   SCAN':'4 × S3   /   24 × S2   /   28 × S1'),
    mounts:turrets,
    floors:[
     deck('cargo',3.35,'腹部货梯/Cargo lift','下层为升降货台  容量按出厂货格标注|Lower lift. Grid capacity as built.',[
      ['hold','freight',34.45+extra/2,0,(trader?20.2:14.78),vip?8.71:7.1,'主货梯 · '+(trader?168:scu)+'/Lift · '+(trader?168:scu),112,{subgrids:[[0,0,...(trader?[14,4,3]:vip?[8,5,2]:[8,4,3])]]}],
      ...(trader?[['tractor','console',10,0,3.13,3.82,'牵引工位/Tractor',97]]:[])
     ]),
     deck('bridge',8.7,vip?'舰桥与贵宾区/Bridge & VIP':'舰桥与工程区/Bridge & engineering',vip?'舰员住前舱  从右舷气闸可直达贵宾区|Crew forward. Board the guest section through the starboard airlock.':'前部舰员舱  工程区在舰尾|Crew forward, engineering aft.',[
      ['bridge','bridge',6.18,0,6.71,3.02,'驾驶席/Pilot',114],
      ['+copilot','console',7.26,2.68,3.54,1.59,'副驾/Copilot',76],
      [explorer?'scan':'mUp',explorer?'station':'turret',11.33,2.7,2.4,1.9,explorer?'扫描位/Scan':'上炮位/Upper',84],
      [trader?'tractor':'mDown',trader?'station':'turret',11.33,-2.7,2.4,1.9,trader?'牵引位/Tractor':'下炮位/Lower',84],
      ['lift','lift',16.01,0,2.78,2.6,'舰员梯/Lift',95],
      ['locker','rack',18.79,-3.1,5.76,1.86,'个人储物柜/Lockers',81],
      ['crew','hab',19.08,2.89,6.24,2.17,'舰员宿舍/Crew bunks',107,sleep],
      ...bays,
      ['eng','console',46.69+extra,0,2.28,2.46,'工程区/Engineering',88],
      ['power','power',49.21+extra,3.36,3.32,2.41,'电源/Power',75],
      ['cool','cool',49.21+extra,-3.36,3.32,2.41,'冷却/Cooling',75],
      ['drive','drive',49.7+extra,0,3.21,2.17,'量子引擎/Drive',72],
      ...(trader?[['secure','freight',54.41+extra,0,4.92,4.12,'屏蔽舱 · 6/Shielded · 6',101,{subgrids:[[0,0,3,2,1]]}]]:[['snub','dock',54.82,0,4.88,3.45,vip?'阿基米德/P-72':'梅林/P-52',103]])
     ],[[1.35,9.6,0,14.45,0],[1.29,17.5,0,23,0,45.37+extra,0],...(vip?[[1.25,31.35,-3.6,31.35,0]]:[])])
    ],lines
   })
  }

  // live: constellationmkvcentaurus
  // Mk V carries a separate Skylark underneath the engineering section. The
  // two gunner seats are on the bridge, not inside the two S3 turret heads.
  build('constellationmkvcentaurus',{
   ...centaurusBody(),
    focus:2,summary:'4 × S5    /    2 × 4 S3    /    32 × S2',
   mounts:[...side('P',1,21.4,8.55,9.54,'前机炮/Fore guns','S5','pilot'),...side('P',3,41.25,17.1,8.73,'侧机炮/Side guns','S5','pilot'),
    arm('R1',23,0,16.65,'舰背遥控炮/Dorsal remote','4 × S3','remote'),arm('R2',23,0,3.45,'舰腹遥控炮/Ventral remote','4 × S3','remote')],
   floors:[
    deck('cargo',3.25,'货梯/Cargo lift','货梯在舰身下方，后方对接点供子机使用。|Cargo lift beneath the hull. The docking point further aft is for the snub.',[
     ['hold','freight',53.6,0,14.6,10,'货梯 · 240/Cargo · 240',108,{subgrids:[[0,0,10,6,4]]}]
    ]),
    deck('engineering',5.6,'工程层/Engineering','两侧为工程区，后端中线连接云雀子机。|Engineering bays to either side. Skylark dock on the centreline aft.',[
     ['lift','lift',23.6,2.9,2.45,2.42,'升降梯/Lift',95],['eng','console',29.55,0,2.85,2.55,'工程终端/Console',103],
     ['drive','drive',34.78,-.5,4.68,3.35,'量子引擎/Drive',82],['+cool','cool',38.67,4.68,3.1,2.45,'冷却/Cooling',60],
     ['+rack','rack',43.72,5.42,4.9,2.22,'弹架/Racks',62],['+ladder','ladder',46.1,7.97,1.89,1.75,'爬梯/Ladder',47],
     ['+power','power',51.25,8.93,4.7,3.1,'电源/Power',76],['+work','eng',64.95,6.04,7.66,4.9,'工程舱/Engineering',92],
     ['snub','dock',66.6,0,7.41,5.75,'云雀对接口/Skylark dock',110],['tail','eng',72.22,0,3.29,4.98,'尾部工程区/Aft bay',65]
    ],[[1.3,23.6,1.7,23.6,0,28,0],[1.25,30.8,0,31.3,3,40.6,3],[1.2,30.8,0,31.3,-3.15,40.6,-3.15]]),
    deck('bridge',8.76,'舰桥与生活层/Bridge & habs','军械库后有升降梯。舰员住左舷，餐厅居中。|Lift aft of the armory. Bunks to port, mess amidships.',[
     ['bridge','bridge',9.74,0,8.57,9.25,'舰桥/Bridge',113],['arms','arms',17.65,0,6.7,6.8,'军械库/Armory',97],
     ['lift','lift',23.6,2.9,2.45,2.42,'升降梯/Lift',77],['lock','lock',23,-9.03,2.6,2.2,'侧气闸/Airlock',62],
     ['crew','hab',33.55,7.72,11.78,5.6,'舰员舱/Bunks',107,sleep],['mess','mess',34.55,.12,12.36,7.07,'餐厅/Mess',100,rec],
     ['+pods','pod',42.45,7.48,4.6,5.89,'逃生舱/Escape pods',98,{cells:2}],
     ['obs','console',68.22,0,2.6,2.15,'尾部控制台/Aft console',53]
    ],[[1.38,14.1,0,14.55,0],[1.42,21,0,28.17,0],[1.37,25.3,0,25.3,-5.86,40,-5.86]])
   ],
   lines:[
    ['cv.home','This is the Constellation Mark Five Centaurus. Built by Roberts Space Industries.','这里是罗伯茨太空工业的星座五型  半人马座'],
    ['cv.size','Length overall, eighty-two and a half meters. Four crew.','全舰长八十二米半  编制四人'],stack,
    ['cv.seats','Both remote gunners sit on the bridge. The armory is just aft.','两名遥控炮手都在舰桥  后面紧接军械库','bridge','bridge',['arms']],
    ['cv.bunks','Bunks are to port of the mess. Escape pods are on both sides, further aft.','餐厅左侧是舰员宿舍  再往后两舷都有逃生舱','bridge','crew',['mess','pods']],
    ['cv.power','Take the lift down for engineering. The console is just ahead of the quantum drive.','坐升降梯下到工程层  量子引擎前方就是工程终端','engineering','eng',['lift','drive']],
    ['cv.cargo','The belly lift carries two hundred and forty cargo units.','舰腹货梯可装二百四十个标准货运单位','cargo','hold'],
    ['cv.snub','Further aft, the Skylark docks between the engineering bays.','再往后就是云雀子机的对接口  两侧都是工程舱','engineering','snub',['work','tail']],
    ['cv.pilot','Four size fives for the pilot. Two racks carry thirty-two size two missiles in all.','驾驶员控制四门 S5 舰炮  两组导弹架共挂载三十二枚 S2 导弹','weapons','pilot'],
    ['cv.turrets','The upper and lower turrets each mount four size threes.','舰背和舰腹各有一座四联装 S3 遥控炮塔','weapons','remote']
   ]
  })

  // live: asgard
  // The pilot post and engine spaces share a level. The upper walkway only
  // covers the forward part of the bay. Do not infer an upper cockpit.
  build('asgard',{
   // Broad angular cheeks straddle a separate raised flight deck. Keep
   // open air between the four drives and the layered armoured hull.
   frame:[[0,1.63,6.1,3.55],[1.7,2.07,7.36,3.23],[3.7,2.55,8.38,2.7],[4.27,4.6,8.62,2.34],
    [6.8,6.29,8.89,1.44],[11.5,7.2,9.43,.88],[16.8,7.64,9.83,.45],[21.8,7.84,10.42,.05],
    [35,7.87,10.29,.05],[40,7.46,9.6,.36],[43.9,7.12,8.91,.9],[45.14,6.65,6.42,1.26]],
   glass:[2.88,0,4.9,3.98,7.63],cap:[11.62,0,8.99,6.84],spine:[28.17,0,20.2,5.88],vents:[[12,6.22,4,1],[29.19,6.11,6,1.17]],
   fins:[
    [3.63,3.86,0,[[1.54,3.06],[1.63,5.17],[7.13,7.82],[16.92,8.7],[17.23,6.21],[11.83,2.97],[4.86,2.45]]],
    [4.91,2.26,0,[[9.01,6.53],[12.32,16.4],[16.22,16.23],[19.65,6.64]]],
    [3.08,6.2,1,[[8.13,15.8],[9.7,17.81],[11.47,18.68],[17.32,18.68],[19.1,17.75],[19.12,14.29],[16.29,13.51],[10.38,13.95]]],
    [4.68,2.31,0,[[29.94,7.06],[36.43,16.53],[40.24,16.33],[39.6,6.86]]],
    [2.74,6.66,1,[[32.9,15.45],[35.21,18.13],[37.18,19],[45.18,19],[48,18.2],[48,14.15],[44.69,13.26],[36.6,13.46]]]],
   drives:[[48,16.04,4.22,6.03],[19,16.19,3.68,6.2]],
   plan:[bevel(13.71,16.18,6.9,3.28),bevel(40.68,16.2,10.63,3.73),bevel(20.66,1.8,5.44,2.49),
    [[4.82,2.89],[8.78,6.92],[17.78,8.34],[15.79,4.11],[9.21,3.11]],[[16.25,4.07],[19.92,8.81],[31.27,8.34],[38.91,6.46],[39.22,4.5],[25.51,4.47]],
    [[10.97,8.16],[13.14,13.8],[15.64,13.69],[16.43,8.7]],[[33.02,8.33],[36.96,13.68],[39.27,13.5],[38.43,8]],
    bevel(38.33,2.5,10.06,1.21)],
   drawing:{glassPlan:[[.54,-1.65],[.54,1.65],[2.73,2.14],[5.4,2.17],[4.67,1.43],[4.67,-1.43],[5.4,-2.17],[2.73,-2.14]],
    glassSide:[[.54,5.91],[2.69,7.82],[5.03,8.21],[4.12,6.09],[1.47,5.54]],
    sideExtras:[[[8.13,4.29],[9.9,3.14],[17.23,3.05],[19.12,3.83],[19.12,8.26],[17.23,9.28],[11.71,9.02],[8.13,6.8]],
     [[32.9,4.51],[35,3.1],[41,2.78],[48,3.51],[48,8.57],[45,9.44],[37.2,9.08],[32.9,6.9]],
     [[16.97,9.59],[17.58,11.94],[22.94,11.74],[24.48,9.41]]]},
   summary:'6 × S3    /    2 × S4    /    180 SCU',
   mounts:[arm('M1',8.14,0,1.9,'有人腹炮/Ventral turret','2 × S4','manned'),arm('P1',2.87,0,3,'前机炮/Nose guns','2 × S3','pilot'),
    arm('P2',8.64,4.56,6.6,'左机炮/Port gun','S3','pilot'),arm('P3',8.64,4.17,6.6,'左机炮/Port gun','S3','pilot'),
    arm('P4',8.64,-4.17,6.6,'右机炮/Starboard gun','S3','pilot'),arm('P5',8.64,-4.56,6.6,'右机炮/Starboard gun','S3','pilot')],
   floors:[
    deck('main',2.77,'驾驶舱与车库/Cockpit & bay','两侧舱门通往车库　车辆走尾坡道　装车时须扣除车辆所占货位|Both side doors open into the bay. Vehicles use the aft ramp and share the cargo grid.',[
     ['pilot','bridge',4.08,0,4.5,3.98,'驾驶舱/Cockpit',115,{fittings:[[3.82,0,1.26,.91,'seat']],nav:['驾驶舱在工程区前方','The cockpit is forward of engineering.']}],
     ['front','eng',9.16,0,4.83,6.93,'前工程区/Forward systems',87,{corners:[[6.745,-2.09],[8.13,-3.465],[11.575,-3.465],[11.575,3.465],[8.13,3.465],[6.745,2.09]]}],
     ['aft','eng',14.03,0,4.55,9.53,'工程区/Engineering',92,{nav:['穿过工程区可往舰艏驾驶舱','Head forward through engineering to the cockpit.']}],
     ['drive','drive',12.06,0,1.52,1.43,'量子引擎/Drive',66,pin],['+power','power',13.05,5.66,1.56,1.31,'电源/Power',55],
     ['ladder','ladder',16.82,0,1.26,1.4,'爬梯/Ladder',91,{pin:true,nav:['车库前方　上层通往铺位和卫浴','At the front of the bay. Climb to the bunks and washroom.']}],
     ['+entry','exit',20.06,6.92,2.74,1.16,'侧门/Side door',87,{nav:['左右舷侧门通往同一座车库','Both side doors open into the same bay.']}],
     ['cargo','garage',28.13,0,20.42,12.47,'车库 · 180 SCU/Bay · 180 SCU',108,{subgrids:[[1.24,0,9,5,4]],
      corners:[[17.92,-4.86],[19.18,-6.235],[37.34,-6.235],[38.34,-5.25],[38.34,5.25],[37.34,6.235],[19.18,6.235],[17.92,4.86]],
      nav:['空舱可装 180 SCU　车辆占用同一块货网','180 SCU when empty. Vehicles share the cargo grid.']}],
     ['ramp','aft',41.58,0,6.2,10.52,'尾坡道/Aft ramp',95,{corners:[[38.48,-5.26],[43.87,-5.26],[44.68,-4.74],[44.68,4.74],[43.87,5.26],[38.48,5.26]],nav:['车辆从舰尾上坡道　直接进入车库','Drive up the stern ramp into the bay.']}]
    ],[[1.20,6.11,0,6.99,0],[1.21,16.16,0,18.47,0]]),
    deck('upper',5.62,'上层生活区/Crew deck','从车库前端上爬梯　右舷有两张铺位　卫浴在左舷|Climb the ladder at the front of the bay. Two bunks to starboard, washroom to port.',[
     ['walk','pass',10.77,0,7.74,5.89,'上层通道/Upper passage',79],
     ['rack','rack',10.46,-1.47,2.04,.76,'武器架/Weapon rack',64,pin],
     ['galley','mess',10.46,1.39,2.16,.92,'小厨房/Galley',66,pin],
     ['ladder','ladder',16.82,0,1.26,1.4,'爬梯/Ladder',103],
     ['wash','wc',16.46,4.96,2.78,2.74,'卫浴/Washroom',86,{nav:['爬梯左舷侧　正对铺位','Port of the ladder, opposite the bunks.']}],
     ['crew','hab',16.46,-4.96,2.78,2.74,'双人铺位/Two bunks',96,{fittings:[[16.46,-5.56,2.02,.77,'berth'],[16.46,-4.36,2.02,.77,'berth']],nav:['上层右舷　卫浴在对面','Upper deck, starboard. The washroom is opposite.']}],
     ['+shield','shield',13.04,5.62,1.46,1.35,'护盾/Shield',44]
    ],[[1.39,14.08,0,16.82,0],[1.49,16.46,-3.67,16.46,3.67]])
   ],
   lines:[
    ['ag.home','This is the Asgard, a vehicle lander from Anvil Aerospace.','这是铁砧航天的阿斯加德车辆登陆舰'],
    ['ag.size','Forty-eight meters overall. Two crew, a pilot and a gunner.','全长约 48 米　编制两人　驾驶员和炮手各一名'],stack,
    ['ag.bay','Load vehicles up the stern ramp. Both side doors open into the same bay.','车辆从舰尾坡道驶入　两侧舱门也通往车库','main','cargo',['ramp','entry']],
    ['ag.grid','You have one hundred and eighty cargo units if the bay is clear. Vehicles share that space.','空舱可装 180 SCU　车辆也占用这块空间','main','cargo'],
    ['ag.engine','Ahead of the ladder, engineering separates the bay from the cockpit.','爬梯前方是工程区　再往前就是驾驶舱','main','aft',['pilot','front','ladder']],
    ['ag.hab','Up the ladder, bunks are to starboard. The washroom is opposite.','上爬梯后右舷是铺位　对面是卫浴','upper','crew',['ladder','wash']],
    ['ag.guns','Six size threes fire forward. The lower turret covers the landing zone with two size fours.','六门 S3 机炮朝前　舰腹炮塔用两门 S4 掩护着陆区','weapons','manned',['pilot']]
   ]
  })

  // live: 400i
  {
   const lift=['lift','lift',31.2,-2.1,1.63,1.65,'升降梯/Lift',87,pin]
   build('400i',{
    // A high ring of glass looks over the narrow beak. The cutback under
    // the X1 bay and the turned-up wingtips must survive the small UI.
    frame:[[0,.59,.79,.12],[1.35,.84,4.62,.3],[2.51,1.26,7.12,.71],[3.78,1.61,7.64,2.48],[5.35,1.82,7.96,4.38],
     [7.4,1.92,8.02,5.19],[11.5,2.15,8.21,5.42],[16,2.46,8.38,5.27],[20.2,3.46,8.53,4.71],[23.7,4.84,8.8,3.44],
     [27.64,6.32,9.07,1.92],[32.74,7.58,9.15,1.12],[38.6,8.47,9.15,1.01],[43.68,8.66,8.92,1.34],
     [48.7,7.17,8.24,2.17],[52.2,5.04,7.26,3.2],[54.63,2.81,6.58,4.03],[56,.8,5.56,4.94]],
    cap:[27.9,0,6.4,7.4],spine:[37.76,0,16.37,4.14],glass:[35.22,0,17.95,15.48,10.75],vents:[[8.55,1.26,6,1.13]],
    fins:[[5.3,2.65,0,[[12,1.93],[20,3.36],[24.4,5.31],[30.31,8.46],[36.8,12.21],[42.1,15.41],[44.58,15.99],[46.24,15.99],
     [47.41,14.48],[50.91,9.92],[55.4,3.37],[52.76,1.72],[26,2.85]]],
     [6.39,3,0,[[40,14],[42.44,15.9],[46.5,16],[47.55,15.38],[45.22,14.32]]]],
    drives:[[51.49,7.42,3.16,5.13]],
    plan:[[[3.18,.76],[8.92,1.21],[18.64,1.86],[23.8,3.67],[20.16,1.22],[6.25,.41]],
     [[21.88,3.85],[34.21,10.08],[41.54,14.52],[43.87,14.46],[38.35,10.33],[28,5.42]],
     [[29.96,8.24],[44.72,15.23],[48.93,9.36],[44.81,8.76],[40.5,9.27]],bevel(37.35,3.51,8.29,1.59),bevel(44.8,11.64,4.51,1.21)],
    drawing:{glassPlan:Array.from({length:40},(_,j)=>[35.27+10.37*Math.cos(j*Math.PI/20),8.24*Math.sin(j*Math.PI/20)]),
     glassSide:[[24.65,8.89],[27.23,11.23],[33.46,11.61],[40.6,11.34],[45.78,10.43],[46.55,8.37],[33.83,9.08]],
     sideExtras:[[[24.7,9.04],[26.32,11.1],[29.44,12.05],[35.89,12.49],[42.93,11.91],[45.7,10.73],[46.57,8.04]],
      [[13.96,6.99],[30.31,8.22],[40.1,7.91],[45.3,9.36],[47.53,9.14],[48.78,6.12],[51.2,5.87],[50.1,4.31],[34.11,4.18],[24,4.7],[16.74,6.15]]]},
    focus:1,summary:'2 × S4   /   2 × 2 S3    /    42 SCU',
    mounts:[arm('R1',48.72,0,4.25,'舰腹遥控炮/Ventral remote','2 × S3','remote'),arm('R2',49.28,0,8.88,'舰背遥控炮/Dorsal remote','2 × S3','remote'),
     arm('P1',15.1,2.56,6.13,'机炮/Forward gun','S4','pilot'),arm('P2',15.1,-2.56,6.13,'机炮/Forward gun','S4','pilot')],
    floors:[
     deck('cargo',4.12,'下层与货梯/Lower deck','舰艏的 X1 有独立升降台　工程区往前是气闸　往后是货梯|The X1 has its own lift in the bow. The airlock is forward of engineering and the cargo lift is aft.',[
      ['garage','garage',9.52,0,6.88,2.51,'X1 升降台/X1 lift',98,{nav:['舰艏独立升降台　不占主货梯','A separate lift in the bow keeps the main cargo lift free.']}],
      ['lock','lock',19.55,.18,9.28,4.52,'气闸/Airlock',99,{corners:[[14.91,-1.26],[16.41,-2.08],[24.19,-2.08],[24.19,2.44],[17.13,2.44],[14.91,1.62]]}],
      ['entry','entry',21.91,2.83,1.82,.98,'入口/Entry',68,pin],
      ['eng','eng',28.82,0,8.66,7.47,'工程区/Engineering',111,{nav:['往前通气闸　货梯在后方','The airlock is forward and the cargo lift is aft.']}],lift,
      ['radar','radar',26.36,-4.73,1.78,1.51,'雷达/Radar',35],['shield','shield',28.43,-4.73,1.78,1.5,'护盾/Shield',40],
      ['cool','cool',31.56,4.32,1.8,1.5,'冷却/Cooling',41,pin],['ladder','ladder',32.66,-1.76,.9,1.18,'爬梯/Ladder',58,pin],
      ['hold','freight',40.22,0,12.96,9.54,'货梯 · 42 SCU/Lift · 42 SCU',107,{subgrids:[[0,0,7,3,2]],
       corners:[[33.74,-3.35],[35.05,-4.77],[45.62,-4.77],[46.70,-3.41],[46.70,3.41],[45.62,4.77],[35.05,4.77],[33.74,3.35]],
       nav:['货梯容量 42 SCU　两侧均有逃生舱','The lift carries 42 SCU. Escape pods line both sides.']}],
      ['drive','drive',35.12,5.78,1.92,1.58,'量子引擎/Drive',50],['power','power',35.12,-5.78,1.92,1.58,'电源/Power',60],
      ['escS','pod',38.13,-6.36,3.68,1.52,'逃生舱/Escape pods',83,{group:'pods',cells:2}],
      ['escP','pod',42.33,6.36,3.68,1.52,'逃生舱/Escape pods',83,{group:'pods',cells:2}]
     ],[[1.45,23.87,0,24.87,0],[1.52,32.82,0,34.38,0]]),
     deck('bridge',8.02,'上层与舰桥/Bridge deck','从舰桥往后　左舷是舰长室　右舷是舰员舱　走廊尽头是休闲区|Aft of the bridge, the captain’s cabin is to port and the crew quarters to starboard. The lounge is at the end of the passage.',[
      ['bridge','bridge',27.21,0,5.41,7.13,'舰桥/Bridge',111,{fittings:[[26.51,0,1.02,.89,'seat'],[27.36,-1.69,1.06,.89,'seat'],[27.36,1.69,1.06,.89,'seat']],
       corners:[[24.505,-.97],[24.98,-2.18],[25.95,-3.565],[29.915,-3.565],[29.915,3.565],[25.95,3.565],[24.98,2.18],[24.505,.97]],
       nav:['舰桥设三个席位　后方右舷有升降梯','Three seats on the bridge. The lift is just aft to starboard.']}],lift,
      ['wash','wc',31.49,2.81,2.69,2.69,'卫浴/Washroom',83],
      ['capt','capt',35.56,3.24,5.09,4.36,'舰长室/Captain’s cabin',105,{fittings:[[34.66,4.49,2.05,1.09,'berth'],[37.24,2.26,.74,1.8,'table']],nav:['左舷　隔着走廊正对舰员舱','Port side, across the passage from the crew quarters.']}],
      ['crew','hab',35.65,-3.24,4.92,4.36,'舰员舱/Crew quarters',103,{fittings:[[35.75,-4.48,2.09,.91,'berth'],[35.75,-2.04,2.09,.91,'berth']],nav:['右舷　隔着走廊正对舰长室','Starboard, opposite the captain’s cabin.']}],
      ['mess','mess',42.16,0,7.82,9.71,'尾部休闲区/Aft lounge',100,{fittings:[[39.55,2.87,1.83,1.48,'table'],[39.55,-2.78,1.55,2.36,'counter'],[43.49,0,1.83,2.43,'map']],
       corners:[[38.25,-4.855],[42.65,-4.855],[44.21,-3.69],[45.41,-2.09],[46.07,-.85],[46.07,.85],[45.41,2.09],[44.21,3.69],[42.65,4.855],[38.25,4.855]],
       nav:['沿中廊向后　餐桌和小厨房后方是星图台','Follow the passage aft. The chart table is beyond the galley and dining area.']}]
     ],[[1.58,29.53,0,38.93,0],[1.17,31.21,1.48,31.21,-1.89]])
    ],
    lines:[
     ['oi.home','This is the Origin four hundred i, a touring ship built for exploration.','这是起源 400i　一艘适合探索的旅行舰'],
     ['oi.size','Fifty-six meters overall. Three seats on the bridge.','全长约 56 米　舰桥有三个席位'],stack,
     ['oi.crew','Leaving the bridge, the captain’s cabin is to port. Crew quarters are opposite.','离开舰桥后左舷是舰长室　对面是舰员舱','bridge','capt',['bridge','crew']],
     ['oi.rec','Follow the passage aft to the lounge.','沿走廊往舰尾走就到休闲区','bridge','mess',['capt','crew']],
     ['oi.lift','The lift takes you down to engineering. The airlock is just forward.','乘升降梯下到工程区　气闸就在前面','cargo','eng',['lift','lock']],
     ['oi.cargo','The cargo lift carries forty-two units. Escape pods flank the bay.','货梯可装 42 SCU　货舱两侧设有逃生舱','cargo','hold',['pods']],
     ['oi.bike','The X one bike travels separately, on its own lift at the bow.','X1 悬浮摩托单独存放　舰艏有专用升降台','cargo','garage'],
     ['oi.guns','Two size fours forward. A pair of twin size three turrets covers the stern.','前方两门 S4 机炮　两座双联装 S3 炮塔守住舰尾','weapons','remote',['pilot']]
    ]
   })
  }
 }
 const api=Object.freeze({register,aliases,briefings,takes,links,registry})
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.CommandTourFleet=api
})(globalThis)
