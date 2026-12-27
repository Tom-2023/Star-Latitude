// The lens stays on the ground. Only background planes have parallax.
// These illustrations are ambient art, never a source for location labels.
'use strict'
const GroundRegion=(()=>{
 const tau=2*Math.PI
 const palettes={
  orison:['#111d40','#786a99','#f8b092','#734e73','#42315b','#242144','#0c192d','#ffe5bf'],
  city:['#0f1734','#496394','#f6b88a','#92516b','#443d66','#202c51','#0a1425','#ffcf91'],
  port:['#112938','#578793','#eebf83','#997354','#664445','#2e303c','#141e2e','#ffc667'],
  ice:['#082338','#47698b','#a8e4fc','#83aebe','#416b8a','#18374e','#071d35','#cbf6ff'],
  rock:['#151b38','#8e566a','#f4ae74','#ae725a','#71444e','#3a2e40','#110f23','#ffdc98'],
  alpine:['#101932','#397286','#d1e9d0','#698a97','#39647a','#163450','#0a1b2e','#dcfeeb'],
  dusk:['#160c37','#714993','#ffb7a8','#ac6b83','#623a6a','#35244e','#121127','#ffc4ae'],
  combat:['#0d1726','#39435d','#eb8c5a','#86494b','#563644','#242536','#0d1825','#ffba70'],
  cargo:['#080f1e','#32334c','#dea066','#83513c','#4b414c','#26273a','#10182a','#ffbd6e'],
  cave:['#06111f','#124652','#76e0c6','#236976','#224554','#182540','#081728','#55f0e4']
 }
 function classify(car,map,fallback){
  const id=car.id
  if(car.body==='mech')return car.work==='combat'?'combat':car.work==='mine'?'cave':'cargo'
  if(car.work==='mine')return 'cave'
  const at=[map.place,map.site,map.placeZh,map.siteZh,map.zh].filter(Boolean).join(' ')
  if(/grim[ ._-]*hex|六角湾|格里姆/i.test(at))return 'grimhex'
  if(/levski|列夫斯基|列夫斯奇/i.test(at))return 'levski'
  if(/checkmate|ruin station|samson|rats?.?nest|scrapyard|junkyard|废品场|废弃场|派罗废墟|乔拉海滩|chawla.?s beach/i.test(at))return 'ruin'
  if(/seraphim|everus|baijini|port tressler|炽天使|赤天使|长青港|永恒港|白吉尼|特雷斯勒|特雷斯勒港|空间站|orbital station|rest .? relax/i.test(at))return 'orbital'
  if(/distribution cent(er|re)|security ?(post|center)|HDMS|manufacturing|mining (facility|area)|shubin|processing facility|outpost|工业制造设施|配送中心|地面安保站|物流仓|采矿区|采矿设施|安保哨站|前哨站|矿场|舒宾/i.test(at))return 'facility'
  const land=[map.terrain,map.biome,at].join(' ')
  if(!/station|空间站/i.test(at)){
   if(/lava|volcanic|火山|熔岩/i.test(land))return 'volcanic'
   if(/woodland|forest|森林|林场|林地/i.test(land))return 'woods'
   if(/coastal|seashore|海岸|海滨/i.test(land))return 'shore'
  }
  const s=[map.place,map.city,map.site,map.zh,map.cityZh,map.siteZh,map.placeZh,map.body,map.bodyZh].filter(Boolean).join(' ')
  if(/orison|奥里森|奥利森|顿洛|dunlow/i.test(s))return 'orison'
  if(/grim[ ._-]*hex|六角湾|格里姆/i.test(s))return 'grimhex'
  if(/levski|列夫斯基|列夫斯奇/i.test(s))return 'levski'
  if(/lorville|洛[里利]维尔|洛里威尔|teasa/i.test(s))return 'lorville'
  if(/new[ _-]*babbage|新巴贝奇|新巴贝[吉奇]|新巴比奇|nbis|nb interstellar/i.test(s))return 'babbage'
  if(/area[ _-]*(18|eighteen)|十八区|弧光星际/i.test(s))return 'area18'
  if(/arccorp|弧光星/i.test(s))return 'city'
  if(/checkmate|ruin station|samson|rats?.?nest|废品场|废弃场|派罗废墟/i.test(s))return 'ruin'
  if(/lorville|洛[尔威维]维?尔?|tev[ae]sa|spaceport|空港|航天港|teasa/i.test(s))return 'port'
  if(/microtech|calliope|euterpe|yela|微科|耶拉|克利欧/i.test(s))return 'ice'
  if(/daymar|ariel|hurston|aberdeen|pyro|戴玛尔|赫斯顿|派罗/i.test(s))return 'rock'
  if(car.work==='haul'||id==='mfc')return 'cargo'
  if(car.body==='tank'||car.work==='combat')return 'combat'
  return fallback
 }
 function primitives(g,rnd){
  function gradient(y1,y2,...colors){
   const q=g.createLinearGradient(0,y1,0,y2)
   colors.forEach((c,i)=>q.addColorStop(i/(colors.length-1),c))
   return q
  }
  function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function poly(pts,c,l){
   g.beginPath()
   for(const [x,y] of pts)g.lineTo(x,y)
   if(l){g.strokeStyle=c;g.lineWidth=l;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function orb(x,y,r,c){
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
  }
  function halo(x,y,r,h,c){
   g.save()
   g.translate(x,y);g.scale(r,h)
   const s=g.createRadialGradient(0,0,0,0,0,1)
   s.addColorStop(0,c);s.addColorStop(1,c.slice(0,7)+'00')
   fill(-1,-1,2,2,s);g.restore()
  }
  function path(x,y,X,Y,amp,n=6){
   if(n<=0)return [[x,y],[X,Y]]
   const mx=(x+X)*.5,my=(y+Y)*.5+amp*(rnd()-.5)
   return path(x,y,mx,my,amp*.56,n-1).slice(0,-1).concat(path(mx,my,X,Y,amp*.56,n-1))
  }
  function ridge(p,tone,shine,dark,depth=1,ceiling=false){
   const a=p.flatMap(([x,y],j)=>j?path(p[j-1][0],p[j-1][1],x,y,Math.min(135,Math.abs(x-p[j-1][0])*.44),5).slice(1):[[x,y]])
   const end=ceiling?0:630,dir=ceiling?-1:1
   g.save()
   poly([...a,[1630,end],[-30,end]],tone)
   g.clip()
   for(let i=1;i<a.length;i+=2){
    const [x,y]=a[i],[u,v]=a[i-1]
    const face=v>y?shine:dark
    const dx=-16-rnd()*97,dy=(26+rnd()*151)*dir
    g.globalAlpha=depth*(.096+rnd()*.23)
    poly([[u,v],[x,y],[x+dx,y+dy],[x+dx*.62,y+dy*.3]],face)
    if(i%5===1)poly([[x,y],[x-11,y+dy*.16],[x+dx,y+dy]],shine,1.15)
   }
   g.restore()
   poly(a,shine+'69',1.15)
  }
  return {fill,poly,gradient,orb,halo,path,ridge}
 }
 function paintSky(g,kind,p,rnd){
  const {fill,poly,gradient,orb,halo,ridge}=primitives(g,rnd)
  const [night,blue,sky,far,mid,near,ink,light]=p
  const city=['orison','city','port'].includes(kind)
  fill(0,0,1600,900,gradient(0,553,night,blue,sky))
  const sun=kind==='orison'?852:kind==='combat'?1291:992
  halo(sun,323,504,329,light+'a1')
  for(let j=0;j<272;j++)orb(1600*rnd(),338*rnd(),.3+1.05*rnd(),'#fff9d9'+(j%3?'66':'a2'))
  if(!city&&kind!=='combat'){
   const radius=84+rnd()*82,x=sun-76,y=260
   halo(x,y,radius*1.57,radius*1.6,light+'78')
   g.save()
   orb(x,y,radius,light+'dd');g.clip()
   orb(x+radius*.092,y+radius*.055,radius,gradient(y-radius,y+radius,night+'de',blue+'cd',sky+'88'))
   for(let j=0;j<75;j++){
    const k=y-radius+j*radius*.029
    poly([[x-radius,k+19],[x-12,k],[x+radius,k-32]],light+'22',rnd()*2.1)
   }
   g.restore()
   g.save();g.translate(x,y);g.rotate(-.27)
   for(let i=0;i<3;i++){
    g.beginPath();g.ellipse(0,0,radius*(1.96+i*.066),.238*radius,0,-.12,3.37)
    g.strokeStyle=light+'60';g.lineWidth=i+1;g.stroke()
   }g.restore()
  }else{
   halo(sun,335,127,127,light+'96');orb(sun,335,kind==='combat'?42:61,light+'ec')
   halo(sun,365,544,61,light+'87')
  }
  for(let j=0;j<29;j++){
   const x=1600*rnd(),y=155+rnd()*351,w=51+rnd()*348
   halo(x,y,w,3+rnd()*31,rnd()>.54?light+'37':night+'23')
   poly([[x-w,y+3],[x-w*.34,y-1],[x+w*.45,y-7],[x,y-1]],light+'24')
  }
  if(!city||kind==='port'){
   ridge([[-20,326],[267,245],[398,372],[631,274],[870,395],[1125,358],[1422,174],[1630,257]],far,light,ink,.68)
   ridge([[-20,367],[226,320],[546,423],[760,359],[910,449],[1166,403],[1382,315],[1547,274],[1620,319]],mid,sky,ink)
   halo(826,433,979,110,sky+'7e')
  }
  for(let n=0;n<2;n++){
   const x=695+n*649,y=310-49*n
   poly([[x-212,y+38],[x,y],[x-52,y+12]],light+'80');orb(x,y,1.8,light)
  }
 }
 function skyline(g,kind,p,rnd){
  const {fill,poly,gradient,orb,halo}=primitives(g,rnd)
  const [night,blue,sky,far,mid,near,ink,light]=p
  const plaza=kind==='orison'
  function tower(x,y,w,s,star=false){
   fill(x-w/2,y,w,556-y,s)
   fill(x-w/2,y,w*.088,556-y,light+'8a')
   fill(x+w*.137,y,w*.37,551-y,night+'53')
   fill(x-w*.34,y-5,w*.726,5,s)
   for(let i=y+9;i<540;i+=7+rnd()*6){
    fill(x-w*.44,i,w*.37,1.8,sky+'72')
    if(rnd()>.54)fill(x-w*.4,i,w*.41,1.2,light+'db')
   }
   if(star){fill(x,y-25,1.5,26,s);orb(x+.6,y-25,2.4,light);halo(x,y-25,16,16,light+'78')}
  }
  function garden(x,y,s,shade){
   g.save();g.translate(x,y);g.scale(s,s)
   g.save();g.beginPath();g.rect(-62,-117,124,118);g.clip()
   for(let i=-2;i<=2;i++)tower(i*19,-14-rnd()*49,10+rnd()*9,shade,i===1)
   g.restore()
   for(const d of [-1,1]){
    poly([[d*4,139],[d*13,39],[d*84,13],[d*114,0],[d*94,0],[d*6,29]],shade)
    poly([[d*19,132],[d*12,46],[d*74,14]],sky+'7c',2)
    poly([[d*125,-4],[d*279,-10],[d*278,-5],[d*96,4]],shade)
    for(let j=0;j<9;j++)fill(d*(137+j*16),-5,3,2,light)
   }
   g.beginPath();g.ellipse(0,0,140,13,0,0,tau);g.fillStyle=shade;g.fill()
   for(let j=0;j<5;j++){
    g.beginPath();g.ellipse(0,1+j*4,138-j*12,10,0,0,Math.PI)
    g.strokeStyle=j===0?light:blue;g.lineWidth=2.3;g.stroke()
   }
   for(let j=0;j<31;j++){
    const a=rnd()*Math.PI,r=1.3+rnd()*3.5
    orb(117*Math.cos(a),-5+6*Math.sin(a),r,j%3?'#e39da6':'#ffc9ae')
   }
   g.restore()
  }
  if(plaza){
   for(const [x,y,s] of [[117,395,.82],[384,352,.6],[662,403,.46],[1148,340,.62],[1548,353,.48]])garden(x,y,s,far)
   halo(808,455,1234,86,sky+'de')
   garden(1356,288,1.28,mid);garden(735,379,.92,mid);garden(315,395,1.52,near)
   for(let j=0;j<10;j++)halo(1560*rnd(),440+rnd()*63,284,27,sky+'68')
  }else{
   for(let j=0;j<81;j++)tower(21*j,313+rnd()*159,13+rnd()*33,far,j%6===0)
   halo(907,439,839,102,sky+'b3')
   for(let j=0;j<36;j++)tower(46*j,361+rnd()*139,29+rnd()*36,mid,j%4===0)
   tower(1332,199,40,mid,true);tower(1369,234,34,near);tower(1281,282,36,near)
   tower(780,244,25,mid,true);tower(802,276,29,mid)
  }
  for(let j=0;j<3;j++){
   const y=476+j*14
   poly([[0,y+42],[1003,y],[1600,y+7]],near,9-j)
   poly([[0,y+38],[1003,y-4],[1600,y+3]],light+'94',1.9)
  }
 }
 // A static 1600 x 530 scenic layer, built once on a change of location.
 // Main silhouettes stay off the caption at left and above the parked vehicle.
 function settlement(g,kind,p,rnd){
  if(!['area18','lorville','babbage','levski','grimhex','ruin'].includes(kind))return false
  const {fill,poly,gradient,orb,halo,ridge}=primitives(g,rnd)
  const [night,blue,sky,far,mid,near,ink,light]=p
  const stroke=(points,c,w=1)=>poly(points,c,w)
  const ring=(x,y,rx,ry,c,w=0,start=0,end=tau,tilt=0)=>{
   g.beginPath();g.ellipse(x,y,rx,ry,tilt,start,end)
   if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function lamps(x,y,n,pitch,dx=3,col=light){
   for(let i=0;i<n;i++)if(rnd()>.16)fill(x+pitch*i,y,dx,1.9,col)
  }
  function beacon(x,y,s=1){
   halo(x,y,22*s,15*s,light+'87')
   fill(x-5*s,y-.44*s,10*s,.95*s,light+'bd');orb(x,y,1.75*s,light)
  }
  function beam(x,y,w,h,col){
   fill(x,y,w,h,col)
   fill(x,y,w,1.3,light+'97')
   fill(x,y+h-2,w,2,ink+'c8')
   for(let k=8;k<w-8;k+=21)fill(x+k,y+1,3,h-3,ink+'72')
  }
  function gantry(x,y,w,h,col){
   const n=Math.max(2,Math.ceil(w/23)),d=w/n
   for(let i=0;i<n;i++)stroke([[x+d*i,y+h],[x+d*(i+.5),y],[x+d*(i+1),y+h]],col,3)
   beam(x,y-3,w,4,col);beam(x,y+h-1,w,5,col)
  }
  function cityline(bottom,peak,n,tone){
   for(let i=0;i<n;i++){
    const x=i*1600/n,w=10+rnd()*(1100/n),y=bottom-peak*(.25+.75*rnd())
    fill(x,y,w,bottom-y,tone)
    if(i%3===0)fill(x+w*.4,y-13,w*.27,13,tone)
    fill(x,y,1,bottom-y,light+'49')
    lamps(x+2,y+4,Math.max(1,Math.floor(w/6)),5,2,light+'7f')
   }
  }
  // Layered glass superblocks taper toward a split, illuminated roof.
  function spire(x,y,w,base,tone){
   g.save();g.translate(x,y)
   const h=base-y,q=w*.5,b=h*.15
   poly([[-q,h],[-q,b],[-q*.67,b-9],[-q*.67,4],[q*.26,-7],[q*.68,5],[q*.68,b],[q,b+7],[q,h]],tone)
   poly([[q*.23,-6],[q*.68,5],[q*.68,b],[q,b+7],[q,h],[q*.23,h]],ink+'97')
   stroke([[-q+1,h],[-q+1,b],[-q*.66,b-9],[-q*.66,4],[q*.22,-6]],sky+'a1',2)
   fill(-q*.44,7,w*.13,h-7,night+'bf')
   fill(-q*.43,10,w*.046,h*.61,light+'b0')
   for(let j=12;j<h;j+=8){
    fill(-q*.09,j,q*.25,1.4,light+(rnd()>.46?'a9':'50'))
    if(j>b+12)fill(-q*.93,j,q*.37,1.5,sky+(rnd()>.42?'a9':'49'))
    if(j>b+12&&j%4===0)fill(q*.36,j,q*.56,1.5,blue+'94')
   }
   for(let k=0;k<2;k++){
    const d=h*(k?.67:.31)
    beam(-q-4,d,w+8,6,near);fill(-q+1,d+3,q*.63,1.5,light)
   }
   fill(q*.21,-31,1.5,29,tone)
   fill(-q*.42,-15,2,20,tone)
   beacon(q*.21,-31,.73);g.restore()
  }
  function arcology(){
   paintSky(g,'city',p,rnd)
   cityline(530,222,85,far)
   halo(765,411,915,111,sky+'c3')
   for(const [x,y,w] of [[142,241,47],[315,260,41],[413,304,31],[596,203,35],[893,278,21],[1101,244,38],[1236,215,53],[1476,238,45]])spire(x,y,w,530,mid)
   halo(863,431,819,100,sky+'8a')
   // Stacked flight paths and short navigation markers receding into haze.
   for(let k=0;k<3;k++){
    const run=(v)=>[v*1610,201+k*64+(k===0?148:78)*Math.sin(2.44*v+.57*k)-58*v]
    const pts=Array.from({length:61},(_,j)=>run(j/60))
    stroke(pts,light+'40',2.3-k*.43)
    if(k===0)stroke(pts.map(([x,y])=>[x,y+8]),light+'37')
    for(let n=3;n<57;n+=3){
     const [x,y]=pts[n];fill(x-3,y,6,1.6,light+'cb')
    }
   }
   cityline(530,129,65,mid)
   for(const [x,y,w] of [[-10,166,91],[241,198,61],[442,252,43],[521,202,62],[727,142,74],[791,193,42],[849,256,51],[1360,143,78],[1432,194,42],[1580,217,54]])spire(x,y,w,533,near)
   for(const [x,y,w] of [[507,310,217],[792,348,102],[1240,275,114],[1355,243,233]]){
    beam(x,y,w,10,near);lamps(x+4,y+3,w/17,16,6)
    stroke([[x,y],[x+20,y+15],[x+w-23,y+15],[x+w,y]],mid,3)
   }
   // Offset emissive facade strips, no branding or signage text.
   for(const [x,y,w,h] of [[463,310,18,72],[753,212,15,79],[1397,192,19,51]]){
    fill(x-3,y-4,w+6,h+8,ink)
    fill(x,y,w,h,gradient(y,y+h,light+'e6',sky+'7e',mid))
    for(let j=6;j<h;j+=5)fill(x,y+j,w,1,night+'60')
    halo(x+w*.5,y+h*.4,w*2.4,h*.9,light+'4e')
   }
   halo(889,441,620,92,sky+'64')
  }
  function industry(){
   paintSky(g,'port',p,rnd)
   cityline(530,143,83,mid)
   // The two faces of the stepped city share a spine, skewed in perspective.
   const x=751,y=135
   for(let j=0;j<14;j++){
    const top=y+j*24,d=25+j*22,e=23+j*17,front=x-12-j*4.8
    poly([[x-d,top+8],[front,top-4],[x+e,top+6],[x+e+12,top+12],[x-d-13,top+13]],sky+'b9')
    poly([[x-d-8,top+10],[front,top-2],[front-4.8,top+29],[x-d-8,top+38]],mid)
    poly([[front,top-2],[x+e+9,top+8],[x+e+9,top+36],[front-4.8,top+29]],near)
    stroke([[x-d-8,top+10],[front,top-2],[x+e+9,top+8]],light+'c0',1.6)
    for(let n=0;n<3;n++){
     stroke([[x-d+2,top+15+5*n],[front-4,top+4+5*n],[x+e+5,top+13+5*n]],ink+'91',2.2)
     if(!n)stroke([[front+1,top+5],[front+e*.48,top+9]],light+'d6',1)
    }
    for(let n=0;n<j;n++){
     const u=(n+.48)/j
     fill(x-d+(front-x+d)*u,top+15-11*u,3,2,rnd()>.49?light:sky+'70')
    }
   }
   fill(x-18,y-14,41,12,near);fill(x-3,y-49,2,39,near);fill(x+8,y-29,2,19,near);beacon(x-2,y-49)
   poly([[686,437],[744,143],[760,146],[713,440]],near)
   stroke([[688,438],[746,144]],light+'b8',2)
   stroke([[724,416],[760,145]],sky+'70',1.5)
   halo(849,409,661,102,sky+'a9')
   // Refinery stacks, steam, and converging exposed pipe runs.
   for(const [x,y,w] of [[195,272,20],[264,242,23],[381,307,13],[431,262,20],[1075,275,18],[1274,242,24],[1342,276,19],[1541,288,18]]){
    for(let k=1;k<7;k++)halo(x+7*k,y-k*12,w+k*11,14+k*3,sky+'32')
    poly([[x-w*.8,532],[x-w*.5,y],[x+w*.5,y],[x+w*.8,532]],near)
    for(let j=0;j<5;j++)beam(x-w*.68,y+j*16,w*1.36,6,mid)
    fill(x-w*.44,y+3,2,134,sky+'79');beacon(x,y,.64)
   }
   for(let k=0;k<3;k++){
    const h=373+k*21,d=k*24
    const path=[[0,h-24],[377-d,h-24],[410-d,h],[595-d,h],[650-d,h+29],[803-d,h+29],[875-d,h+86],[1620,h+86]]
    stroke(path,ink,17);stroke(path,mid,12);stroke(path.map(([x,y])=>[x,y-4]),light+'99',2)
    for(let j=0;j<7;j++)fill(423+j*24-d,h-9,5,18,near)
   }
   gantry(944,337,654,20,near)
   for(const a of [1055,1192,1392,1540])fill(a,356,13,177,near)
  }
  function snowcity(){
   paintSky(g,'port',p,rnd)
   ridge([[-16,320],[214,237],[382,312],[594,195],[667,285],[902,231],[1122,316],[1464,196],[1610,278]],mid,light,near,.77)
   halo(828,318,935,145,sky+'b6')
   const water=391
   fill(0,water,1600,139,gradient(water,530,sky,blue,near))
   halo(805,423,413,118,light+'b9')
   function mirror(x,r){
    for(let j=0;j<22;j++){
     const y=water+4+j*4.4,w=(1-j/28)*r
     fill(x-w+rnd()*23,y,w*1.85,.92+rnd()*3.8,j%3?mid+'56':light+'cb')
    }
   }
   for(const [x,y,w] of [[540,292,31],[606,261,34],[645,230,31],[694,176,44],[742,202,25],[786,256,19],[883,226,32],[931,282,26],[1328,214,43],[1370,270,35],[1449,300,32]]){
    const h=water-y,r=w/2
    g.beginPath();g.moveTo(x-r,water);g.lineTo(x-r,y+25)
    g.quadraticCurveTo(x-r,y+7,x+r*.77,y)
    g.lineTo(x+r,water);g.fillStyle=gradient(y,water,near,mid,blue);g.fill()
    stroke([[x-r+2,water],[x-r+2,y+24],[x+r*.68,y+1]],light+'b9',2)
    fill(x+1,y+18,w*.36,h-18,near+'aa')
    for(let d=23;d<h;d+=5)fill(x-r*.89,y+d,w*.41,1.3,d%3?light+'ad':light)
    if(w>30){
     ring(x,y+40,r+6,5,sky);ring(x,y+37,r+4,4.2,near)
     fill(x+r*.64,y-26,1.4,30,light);beacon(x+r*.64,y-26,.67)
    }
    mirror(x,w*.6)
   }
   function dome(x,y,r){
    const a=r*.73
    ring(x,y,r,a,gradient(y-a,y,light,sky,blue,mid),0,Math.PI,tau)
    ring(x,y,r,a,light+'ef',2,Math.PI,tau)
    for(let j=1;j<=4;j++)ring(x,y,r*j/5,a,near+'70',1.2,Math.PI,tau)
    for(let j=1;j<=4;j++){
     const w=r*Math.sqrt(1-j*j/25),h=y-a*j/5
     stroke([[x-w,h],[x,h-3.5],[x+w,h]],light+'b1',1.25)
    }
    ring(x,y,r*1.08,r*.098,near)
    stroke([[x-r,y],[x,y+3],[x+r,y]],light+'ee',1.7)
    lamps(x-r*.91,y+4,Math.floor(2*r/9),8,4)
    mirror(x,r)
   }
   dome(371,388,86);dome(631,386,48);dome(781,384,97);dome(903,380,54);dome(1448,384,122)
   for(let j=0;j<188;j++){
    const x=1600*rnd(),y=395+113*rnd()
    stroke([[x-12,y-2],[x,y],[x+5+49*rnd(),y-1]],light+'79',rnd()*1.6+.32)
   }
   for(let j=0;j<20;j++){
    const x=1600*rnd(),y=399+rnd()*108
    stroke([[x-76,y+6],[x-13,y-2],[x,y+1],[x+27,y-1],[x+86,y+2]],near+'68',1.4)
   }
   // One skytrain entering from the left, following the same arc as the piers.
   const rail=x=>206+148*(1-((x-1110)/1110)**2)
   for(let x=0;x<1601;x+=201){
    const y=rail(x),w=15-6*x/1600
    poly([[x-w,y],[x+w*2,y],[x+5,y+26],[x+3,407],[x-6,404],[x-5,y+25]],near)
    stroke([[x+w*2,y],[x+4,y+24],[x+2,404]],light,1.2)
    ring(x,405,w*1.3,2.2,near)
   }
   const track=Array.from({length:82},(_,j)=>[j*20,rail(j*20)])
   stroke(track,near,10);stroke(track.map(([x,y])=>[x,y-3]),light,2.4)
   for(let i=0;i<4;i++){
    const x=362+56*i
    g.save();g.translate(x,rail(x)-5);g.rotate(Math.atan2(rail(x+13)-rail(x),13))
    poly([[0,-1],[0,-15],[5,-18],[42,-18],[53,i===3?-6:-15],[53,-1]],light)
    fill(1,-13,i===3?38:49,7,near);lamps(3,-12,i===3?5:7,6,4,sky)
    if(i===3)beacon(51,-4)
    g.restore()
   }
   for(let i=0;i<114;i++)orb(1600*rnd(),118+357*rnd(),.35+rnd()*.94,light+'a4')
  }
  function crane(x,y,h,s,dir){
   g.save();g.translate(x,y);g.scale(dir*s,s)
   fill(-9,0,19,h,ink);fill(-7,0,4,h,blue)
   for(let i=16;i<h-20;i+=37)beam(-11,i,23,5,mid)
   gantry(-54,4,232,12,near)
   fill(-9,-38,15,43,near);fill(-51,18,34,22,near)
   stroke([[-54,6],[0,-38],[128,3]],ink,2)
   stroke([[19,4],[0,-34],[176,4]],mid,1.4)
   fill(8,-5,21,10,mid);fill(10,-4,14,5,light)
   fill(121,18,1.6,69,ink);fill(128,18,1.6,69,ink)
   beam(119,85,13,7,mid);stroke([[125,92],[125,99],[130,99],[131,95]],ink,2)
   beacon(176,8,.88);beacon(0,-38,.65);g.restore()
  }
  function asteroid(x,y,r,tone){
   const pts=[]
   for(let i=0;i<11;i++){
    const a=tau*i/11,z=(.72+.36*rnd())*r
    pts.push([x+z*Math.cos(a),y+.68*z*Math.sin(a)])
   }
   poly(pts,tone)
   for(let i=6;i<10;i++)poly([pts[i],pts[i+1],[x-r*.18,y-r*.13]],i%2?sky+'5f':light+'38')
   stroke(pts.slice(6,11),light+'88',.75)
  }
  function cavern(){
   // Delamar's maintenance galleries, excavator hoist and terraced mine.
   fill(0,0,1600,530,gradient(0,525,ink,mid,blue,near))
   halo(814,327,529,295,sky+'ec')
   for(let j=0;j<13;j++){
    const x=630+310*rnd()
    poly([[x,0],[x+7+rnd()*27,0],[x-115,470],[x-198,508]],light+'16')
   }
   ridge([[-13,284],[183,185],[332,296],[561,262],[753,393],[1021,313],[1230,245],[1358,284],[1620,159]],mid,light,ink,.85)
   ridge([[-17,240],[89,294],[288,147],[552,182],[736,70],[942,117],[1103,103],[1398,236],[1620,167]],near,sky,ink,1,true)
   ridge([[-4,232],[133,161],[258,108],[395,145],[552,87],[768,15],[1134,63],[1295,143],[1494,146],[1604,211]],ink,blue,night,.94,true)
   for(let n=0;n<5;n++){
    const y=384+n*29
    ring(791,y,626-n*76,64-n*7,near)
    ring(791,y-7,626-n*76,64-n*7,ink)
    ring(791,y-7,625-n*76,64-n*7,sky+'88',1.8)
    for(let j=0;j<28;j++){
     const a=(j+1)*tau/29
     fill(791+(626-n*76)*Math.cos(a),y-3+(64-n*7)*Math.sin(a),4,2,light)
    }
   }
   for(const [x,y,w,h] of [[-27,248,252,214],[225,209,175,156],[367,266,239,150],[1083,236,287,178],[1364,222,269,240]]){
    fill(x,y,w,h,near)
    const o=12,z=25
    poly([[x+o,y+h-8],[x+o,y+z+18],[x+31,y+z],[x+w-28,y+z],[x+w-o,y+z+18],[x+w-o,y+h-8]],ink)
    stroke([[x+o,y+h-8],[x+o,y+z+18],[x+31,y+z],[x+w-28,y+z],[x+w-o,y+z+18],[x+w-o,y+h-8]],sky+'c5',3)
    for(let k=0;k<3;k++){
     const a=x+28+k*13,b=y+47+k*5
     stroke([[a,y+h-17],[a,b],[x+w-a+x,b],[x+w-a+x,y+h-17]],blue+'b4',3.6)
    }
    for(const d of [35,w-35]){
     fill(x+d,y+52,3,h-69,light)
     halo(x+d,y+98,27,93,sky+'86')
    }
    beam(x-3,y+h-13,w+6,17,near);lamps(x+9,y+h-8,(w-18)/13,13,6)
    fill(x+w*.36,y+12,w*.31,4,light);halo(x+w*.52,y+20,w*.56,43,light+'6b')
   }
   crane(574,235,332,.88,1);crane(1288,188,336,.78,-1)
   gantry(688,163,455,15,near)
   // Twin lift rails and an open suspended cage.
   for(const x of [756,773,859,876]){
    fill(x,98,3.5,350,near)
    fill(x+1,103,1,315,sky+'9c')
    ring(x,166,10,10,ink);ring(x,166,6,6,light+'bd',2)
   }
   beam(752,223,127,12,near);beam(752,286,127,14,near)
   for(let k=0;k<6;k++)fill(762+k*21,235,4,53,near)
   stroke([[759,281],[870,239],[870,281],[759,239]],near,2)
   beacon(765,223);beacon(867,223)
   gantry(126,419,591,15,near);gantry(874,403,716,16,near)
   halo(798,427,393,113,sky+'65')
   for(let k=0;k<121;k++)orb(rnd()*1600,rnd()*459,.35+rnd()*.92,light+'95')
  }
  function hexhaven(){
   // Fractured rock on both sides of a dark, outboard hexagonal docking collar.
   fill(0,0,1600,530,gradient(0,516,ink,night,mid))
   for(let j=0;j<290;j++)orb(rnd()*1600,rnd()*480,.33+1.18*rnd(),light+(j%5?'8e':'fe'))
   halo(999,242,433,248,blue+'e0')
   g.save()
   orb(1041,309,159,sky);g.clip()
   orb(1052,315,158,gradient(140,356,near,mid,blue))
   for(let i=0;i<70;i++)ring(915+rnd()*251,156+rnd()*248,4+rnd()*27,3+rnd()*12,night+'3a')
   g.restore()
   for(let i=0;i<48;i++)asteroid(1660*rnd(),108+rnd()*245,2.4+rnd()**2*33,near)
   ridge([[-4,130],[150,177],[221,195],[414,213],[526,315],[702,377],[893,418],[1256,345],[1356,293],[1579,206],[1626,199]],mid,light,ink)
   ridge([[-3,200],[165,254],[362,172],[534,287],[681,270],[847,400],[1065,487],[1235,422],[1548,265],[1627,289]],near,sky,ink)
   for(let i=0;i<16;i++){
    const x=rnd()>.58?1350+rnd()*255:rnd()*563,y=268+rnd()*150
    g.save();g.translate(x,y);g.rotate(.5-rnd())
    beam(-22,-21,64,45,mid);fill(-15,-14,47,26,ink);lamps(-11,16,5,8,4);g.restore()
   }
   gantry(163,317,444,18,ink);gantry(783,361,604,15,near)
   g.save();g.translate(677,291);g.rotate(-.082)
   const hex=(x,r)=>Array.from({length:7},(_,i)=>[x+r*Math.cos(i*tau/6),r*.93*Math.sin(i*tau/6)])
   for(let j=0;j<5;j++){
    const x=65-j*16,r=144+j*7
    stroke(hex(x,r),ink,29);stroke(hex(x,r-8),blue+'b0',4);stroke(hex(x,r+11),mid,2)
   }
   const outline=hex(0,177)
   stroke(outline,near,21);stroke(hex(0,170),light+'c9',2)
   for(let i=0;i<6;i++){
    g.save();g.rotate((i+.5)*tau/6)
    fill(131,-35,24,70,ink);fill(136,-27,7,54,sky)
    for(let j=0;j<3;j++)fill(149,-25+19*j,5,12,light)
    for(let j=0;j<4;j++)fill(130,41+j*9,17,3,mid)
    beacon(143,-23,.84);g.restore()
   }
   for(const j of [-1,1]){
    poly([[j*94,135],[j*128,54],[j*70,84],[j*53,137]],near)
    stroke([[j*118,78],[j*69,98],[j*60,134]],sky+'b4',2)
   }
   g.restore()
   crane(389,267,229,.87,1)
   for(let j=0;j<3;j++){
    g.beginPath();g.moveTo(87,134+j*11);g.quadraticCurveTo(362,321+j*22,538,201+j*9)
    g.strokeStyle=ink;g.lineWidth=2+j;g.stroke()
   }
   halo(692,404,429,123,sky+'47')
  }
  function scrapyard(){
   paintSky(g,'combat',p,rnd)
   ridge([[-16,351],[135,275],[342,332],[502,291],[776,361],[922,337],[1033,359],[1217,258],[1392,278],[1623,250]],mid,sky,ink)
   halo(817,323,695,155,sky+'c9')
   for(let j=0;j<20;j++){
    const x=54+j*84,y=289+rnd()*99
    g.save();g.translate(x,y);g.rotate(rnd()*.65-.32)
    fill(0,0,11,163,near);beam(-7,0,29,10,mid)
    for(let k=0;k<4;k++)fill(1,16+k*11,7,3,blue)
    if(j%4===0){fill(2,-48,1.5,56,near);beacon(2,-48,.88)}
    g.restore()
   }
   // A stripped annular hull, visibly open at the fracture. A few detached
   // segments lie in its shadow rather than completing a second intact ring.
   g.save();g.translate(704,358);g.rotate(-.23);g.scale(.89,1)
   ring(0,0,159,159,near,37,1.92,4.86)
   ring(0,0,159,159,near,28,5.46,7.21)
   for(const [a,b] of [[2.46,4.89],[5.47,6.91]]){
    ring(0,0,177,177,ink,4,a,b);ring(0,0,142,142,sky,2.6,a,b)
    ring(0,0,149,149,mid,7,a,b)
    for(let d=a;d<b;d+=.142){
     g.save();g.rotate(d)
     fill(136,-3,45,7,ink);fill(138,-3,32,1.6,sky+'b9')
     if(rnd()>.57)fill(161,5,3,9,light)
     g.restore()
    }
   }
   for(const [x,y,u,v] of [[29,-153,66,-146],[30,-165,45,-159],[101,-112,66,-128],[-144,-63,-72,-11],[-125,-83,-85,-66]])stroke([[x,y],[u,v]],near,4)
   g.restore()
   crane(1026,192,430,1.12,-1);crane(413,257,359,.76,-1)
   // Discarded fuselages, rusted structural ribs, and half-buried containers.
   for(let j=0;j<53;j++){
    const x=rnd()*1610,y=369+124*rnd(),w=20+rnd()*93,h=w*.37
    g.save();g.translate(x,y);g.rotate(.86-rnd()*1.56)
    if(j%4===0){
     poly([[-w,0],[0,-h],[w,-h],[w*.74,0],[w*.53,h],[-w*.45,h]],near)
     stroke([[-w,0],[0,-h],[w,-h]],sky+'84',2)
     for(let k=0;k<4;k++)fill(k*w*.17,-h*.63,4,h*.4,ink)
    }else{
     beam(0,0,w,h,ink);fill(4,3,w-7,h-7,near)
     for(let d=6;d<w-6;d+=11)fill(d,3,3,h-6,blue+'8b')
    }
    g.restore()
   }
   halo(785,423,725,82,sky+'5a')
   for(let i=0;i<97;i++){
    const x=rnd()*1600,y=195+rnd()*298
    stroke([[x-2,y+1],[x+2,y-.58]],light+'b4',.5+.95*rnd())
   }
  }
  g.save()
  g.beginPath();g.rect(0,0,1600,530);g.clip()
  if(kind==='area18')arcology()
  if(kind==='lorville')industry()
  if(kind==='babbage')snowcity()
  if(kind==='levski')cavern()
  if(kind==='grimhex')hexhaven()
  if(kind==='ruin')scrapyard()
  g.restore()
  return true
 }

 // Secondary terrain and port silhouettes. Render once per geographic change.
 function outskirts(g,kind,p,rnd){
  if(!['orbital','facility','woods','volcanic','shore'].includes(kind))return false
  const {fill,gradient,poly,orb,halo,path,ridge}=primitives(g,rnd)
  const [night,blue,sky,far,mid,near,ink,light]=p
  function oval(x,y,w,h,col,l=0,a=0,b=tau){
   g.beginPath();g.ellipse(x,y,w,h,0,a,b)
   if(l){g.lineWidth=l;g.strokeStyle=col;g.stroke()}else{g.fillStyle=col;g.fill()}
  }
  function lamp(x,y,s=1){
   halo(x,y,20*s,14*s,light+'ac');orb(x,y,2.2*s,light)
   fill(x-11*s,y-.5,22*s,1,light+'90')
  }
  function truss(x,y,w,h,col=near){
   const n=Math.max(2,Math.ceil(w/h*.74)),step=w/n
   for(let i=0;i<n;i++){
    const k=x+i*step
    poly([[k,y],[k+step*.5,y+h],[k+step,y]],col,2.5)
   }
   for(const j of [y-4,y+h]){fill(x,j,w,5,col);fill(x,j,w,1.2,light+'a1')}
  }
  function stars(n){
   for(let i=0;i<n;i++){
    const x=1600*rnd(),y=410*rnd()
    if(i%41===0)halo(x,y,8,8,sky+'95')
    orb(x,y,.34+1.1*rnd(),i%2?light+'bd':sky+'89')
   }
  }
  function quay(){
   fill(0,0,1600,530,gradient(8,518,ink,night,mid))
   halo(1061,245,657,282,blue+'6d')
   stars(325)
   // The planet's limb lies behind both the ring frames and docking rail.
   const cx=1235,cy=2510,R=2227
   g.save()
   orb(cx,cy,R+4,light+'c1')
   orb(cx,cy,R,gradient(280,531,light,sky,blue,mid,near));g.clip()
   for(let i=0;i<87;i++){
    const k=R-rnd()*241,a=4.14+rnd()*.596
    oval(cx,cy,k,k*.998,i%4?light+'29':night+'35',.82+3.2*rnd(),a,a+.075+.36*rnd())
   }
   g.restore()
   halo(955,301,620,134,light+'6b')
   // Emphasize ribs and alternate the aperture sizes around the axial truss.
   g.save()
   g.translate(806,255);g.rotate(.199)
   const rings=[[-368,82],[-226,121],[-61,161],[122,157],[286,98]]
   for(const [x,r] of rings){
    const w=r*.373
    for(const a of [0,.25,.5,.75,1,1.25,1.5,1.75]){
     const z=Math.PI*a,dx=w*Math.cos(z),dy=r*Math.sin(z)
     poly([[x,0],[x+dx,dy]],near,5)
     poly([[x,0],[x+dx-1,dy]],sky+'aa',1.4)
    }
    oval(x,0,w,r,ink,18)
    oval(x,0,w+1,r+1,mid,11)
    oval(x-3,0,w,r,light+'b8',1.8)
    for(let j=0;j<20;j++){
     const a=j*tau/20
     oval(x,0,w,r,near,12,a,a+.04)
     if(j%2===1)oval(x,0,w+1,r+1,light,2.6,a+.07,a+.184)
    }
   }
   truss(-555,-8,1082,15)
   for(let i=0;i<4;i++){
    const x=-472+259*i,y=i%2===0?-16:12,sign=y<0?-1:1
    fill(x,-20,9,44,near)
    poly([[x+9,y],[x+27,y+sign*29],[x+48,y+sign*29],[x+48,y+sign*36],[x+24,y+sign*36],[x,y]],near)
    fill(x+32,y+sign*36,37,6,blue)
    fill(x+32,y+sign*36,37,1.4,light)
    fill(x+65,y+sign*36-4,3,13,sky)
   }
   for(const x of [-492,-140,66,226,403]){
    fill(x-5,-26,10,55,mid);fill(x,-29,2,60,light+'a4')
    for(const dir of [-1,1]){
     fill(x+1,dir*50,1.4,-dir*52,sky)
     fill(x-12,dir*46-2,25,4,mid)
     orb(x,dir*50,1.7,light)
    }
   }
   for(let j=-8;j<=7;j++){
    const x=j*63,h=(j+8)%3===0?63:27
    fill(x-23,-h*.5,46,h,ink);fill(x-23,-h*.5,46,h*.38,mid);fill(x-23,-h*.5,46,1.7,sky)
    for(let k=0;k<4;k++){
     fill(x-21+k*10,3,5,1.8,light)
     fill(x-22+k*10,-h*.5+2,8,6,near)
     if(h>28){
      fill(x-21+k*10,-h*.5+14,5,1.7,sky)
      fill(x-21+k*10,14,7,11,near);fill(x-20+k*10,15,2,9,blue)
     }
    }
   }
   for(const [x,r] of rings){
    const w=r*.373
    oval(x,0,w,r,ink,18,-1.31,1.32)
    oval(x-3,0,w,r,mid,11,-1.31,1.32)
    oval(x,0,w-7,r-5,light+'a7',1.6,-1.31,1.32)
    for(let i=-3;i<=3;i++)oval(x,0,w-2,r-1,light,2.5,i*.36-.04,i*.36+.055)
    for(const y of [-r,r]){
     fill(x-11,y-4,22,11,near);fill(x-9,y-4,11,2,sky)
    }
   }
   lamp(-552,0);lamp(527,0);g.restore()
   // Exposed airlock, framed loading pier and a distant tug on final.
   for(const [x,y,w] of [[122,362,242],[1403,272,201]]){
    truss(x-72,y+75,w+160,22)
    const portal=(k,c)=>poly([[x+k,520],[x+k,y+35],[x+32,y+k],[x+w-32,y+k],[x+w-k,y+35],[x+w-k,520]],c)
    portal(0,near);portal(8,blue);portal(13,ink)
    fill(x+43,y+3,w-86,3,light)
    for(let j=0;j<5;j++)fill(x+32+j*27,y+42,8,2,sky)
    fill(x+13,y+56,w-26,425-y,gradient(y+54,465,near,mid))
    for(let j=y+57;j<464;j+=14)fill(x+16,j,w-32,3,ink+'9c')
    fill(x+w*.48,y+55,9,413-y,ink)
    fill(x+w*.5,y+59,2,409-y,light+'63')
    for(const side of [-1,1]){
     const centre=x+w*.5+side*38
     for(let i=0;i<4;i++)poly([[centre+side*9,y+62+8*i],[centre,y+66+8*i],[centre+side*9,y+70+8*i]],sky+'bc',2)
    }
    for(const a of [x+5,x+w-6])lamp(a,y+55,.8)
   }
   poly([[1090,163],[1261,157],[1261,159]],light+'8a')
   poly([[1255,151],[1268,151],[1273,146],[1284,146],[1299,154],[1282,158],[1253,158]],mid)
   lamp(1255,155,.85)
   fill(0,445,1600,90,gradient(445,530,ink+'10',near,ink))
  }
  function facility(){
   paintSky(g,'port',p,rnd)
   const silo=(x,base,w,h,col)=>{
    const y=base-h
    oval(x,y,w,w*.25,col);fill(x-w,y,w*2,h,col)
    fill(x-w*.78,y,w*.2,h,light+'63');fill(x+w*.33,y,w*.67,h,ink+'55')
    for(let k=0;k<3;k++){
     oval(x,y+k*h*.38,w,w*.19,sky+'ac',2,0,Math.PI)
     oval(x,y+3+k*h*.38,w,w*.19,ink,3,0,Math.PI)
    }
    for(let i=0;i<7;i++)fill(x-w*.8+i*w*.25,y-10,1.6,10,near)
    oval(x,y-10,w*.8,w*.18,near,2)
   }
   for(let i=0;i<13;i++){
    const x=140*i+7,y=300+rnd()*93
    silo(x,456,22+rnd()*32,460-y,far)
   }
   for(const [x,y] of [[259,198],[1163,215],[1217,169],[1465,252]]){
    fill(x-17,y,34,480-y,mid);fill(x-12,y,6,480-y,sky+'78')
    for(let j=0;j<4;j++)fill(x-21,y+j*24,42,9,j%2?light+'ba':near)
    for(let j=0;j<9;j++)halo(x+14*j,y-4*j-9,23+9*j,19+4*j,sky+'22')
    lamp(x+11,y-8,.81)
   }
   truss(-60,360,1770,23)
   halo(909,408,890,149,sky+'a3')
   silo(1326,518,63,212,near);silo(1470,520,66,209,near)
   for(const x of [98,324,535,789,1066])fill(x,365,12,136,near)
   // Transfer headers and a walkway around the tanks.
   for(let i=0;i<3;i++){
    const y=374+i*16,x=1301+i*17
    const pipe=[[1199,y],[x-23,y],[x,y+21],[x,497]]
    poly(pipe,ink,13);poly(pipe,mid,10);poly(pipe,sky+'85',1.8)
    fill(x-10,449,21,10,near)
   }
   fill(1225,420,369,12,near)
   fill(1225,420,369,1.7,light)
   for(let j=0;j<21;j++)fill(1239+j*17,399,1.5,21,sky)
   fill(1239,398,343,2,sky)
   for(const x of [721,1081]){
    fill(x,280,5,137,near);fill(x-22,280,49,7,ink)
    for(let k=0;k<3;k++)lamp(x-15+17*k,287,.78)
   }
   for(let i=0;i<3;i++)poly([[-12,391+i*13],[829,391+i*13],[872,423+i*13],[1233,423+i*13]],mid,11)
   for(let i=0;i<14;i++){
    const x=121*i-10,h=22+28*rnd(),y=481-h
    fill(x,y,116,h,near);fill(x,y,116,2,sky)
    for(let j=0;j<12;j++)fill(x+6+j*9,y+5,4,h-7,ink+'8c')
   }
   // Elevated checkpoint and glazed observation gallery, with a dish mast.
   for(const x of [564,707]){
    fill(x,324,19,159,near);fill(x,324,3,153,sky+'7d')
   }
   poly([[561,349],[711,458],[711,349],[566,461]],near,9)
   poly([[531,289],[741,289],[721,348],[552,348]],near)
   fill(519,278,236,13,near);fill(530,290,212,2,light)
   for(let k=0;k<7;k++){
    const x=537+29*k
    poly([[x,296],[x+24,296],[x+20,319],[x+4,319]],gradient(296,320,sky,blue))
   }
   fill(544,323,183,3,sky+'9f')
   fill(608,195,6,82,near);fill(568,234,4,46,near)
   g.save();g.translate(615,222);g.rotate(-.48)
   g.beginPath();g.moveTo(-39,0);g.quadraticCurveTo(0,44,39,0);g.fillStyle=near;g.fill()
   oval(0,0,39,7,blue);oval(0,0,39,7,sky,1.4)
   poly([[-31,0],[0,-25],[31,0]],near,2.4);orb(0,-25,3,light)
   g.restore();lamp(568,234);lamp(609,193)
   truss(717,343,308,22)
   for(const x of [756,977]){
    fill(x,328,27,168,near);fill(x,333,26,6,light)
    for(let j=0;j<7;j++)fill(x+4,385+j*11,19,5,j%2?light:ink)
    lamp(x+13,324)
   }
   fill(741,372,290,9,near);fill(759,377,251,2,sky)
   poly([[751,465],[860,396]],near,11)
   for(let k=0;k<8;k++)poly([[757+13*k,460-8.2*k],[763+13*k,456-8.2*k]],light,6)
   halo(857,476,710,68,blue+'a7')
   fill(0,480,1600,60,gradient(480,530,mid,ink))
  }
  // Fragmented light reflected on calm water. Break stripes at their ends.
  function ripples(y0,y1,x0,n){
   for(let i=0;i<n;i++){
    const t=rnd(),x=rnd()*1640-20,y=y0+(y1-y0)*t,w=(12+rnd()*82)*(.43+t*.88)
    poly([[x-w,y],[x,y-.94],[x+w,y-.12],[x,y+.59+t]],i%3?light+'49':ink+'46')
    const u=x0+(rnd()-.5)*(123+t*233)
    fill(u,y,w*.51,t*1.07+.51,light+(i%3?'60':'c8'))
   }
  }
  // Evergreen profile. Polygonal notches keep tree crowns legible on mobile.
  function pine(x,y,h,tone,highlight=false){
   const w=h*(.106+rnd()*.093),segments=h>96?11:6
   const left=[],right=[]
   for(let i=1;i<=segments;i++){
    const v=i/segments,z=y-h+h*v*.92,d=w*v**.7
    for(const [a,dir] of [[left,-1],[right,1]]){
     const xx=x+dir*d*(.76+.24*rnd()),yy=z-rnd()*h*.04
     a.push([xx,yy],[x+dir*d*.27,yy-h*.03])
    }
   }
   fill(x-w*.057,y-h*.46,w*.114,h*.48,tone)
   poly([[x,y-h],...left,...right.reverse()],tone)
   if(highlight){
    const edge=x<853?1:-1
    for(let i=1;i<segments;i++){
     const v=i/segments,z=y-h+h*v*.92,d=edge*w*v**.7
     poly([[x,y-h+h*(v-.092)*.92],[x+d*.87,z],[x+d*.33,z-3]],sky+'62')
    }
   }
  }
  function forest(){
   paintSky(g,'alpine',p,rnd)
   const floor=(x,row)=>301+Math.sin((x+220+row*46)*.0039)*28+Math.cos(x*.009)*13+row*41
   for(let row=0;row<3;row++){
    const col=[far,mid,near][row]
    const line=Array.from({length:51},(_,j)=>[32*j,floor(32*j,row)])
    poly([...line,[1600,535],[0,535]],col)
    for(let i=0;i<71;i++){
     const x=i*23+9*rnd()
     const h=(.37+rnd()*.81)*(58+row*24)*(.6+.44*Math.abs(x-830)/650)
     pine(x,floor(x,row)+5,h,col)
    }
    halo(813,329+row*48,987,64,sky+'89')
   }
   // A thin glacial river behind an open meadow and a trail of seed heads.
   fill(0,396,1600,134,gradient(396,459,sky,blue,near))
   ripples(398,463,844,86)
   for(let k=0;k<3;k++){
    const y=435+k*22
    const line=Array.from({length:45},(_,j)=>[37*j,y-27*Math.sin(j*.16+1.73*k)-rnd()*3])
    poly([...line,[1635,542],[-32,542]],[far,mid,near][k])
    poly(line,light+'64',1.2)
    for(let j=0;j<132;j++){
     const x=rnd()*1600,b=y-27*Math.sin(x/37*.16+1.73*k),h=3+rnd()*(10+k*5)
     poly([[x-1,b+1],[x+h*.31,b-h],[x+1.71,b+1]],j%2?mid:ink+'79')
     if(j%5===1)orb(x+h*.31,b-h,1.3,light+'bc')
    }
   }
   // Shelves taper into the water so there is solid land beneath the trunks.
   const bank=[[-14,407],[99,411],[246,381],[294,367],[424,384],[529,407],[672,414],[731,438],[847,457],[916,439],[1014,436],[1177,403],[1245,382],[1376,406],[1601,346]]
   poly([...bank,[1640,531],[-9,531]],gradient(357,518,mid,near,ink))
   poly(bank,light+'5b',1.6)
   for(let j=1;j<bank.length;j++){
    const [x,y]=bank[j],[a,b]=bank[j-1]
    for(let n=0;n<19;n++){
     const u=rnd(),k=a+u*(x-a),z=b+u*(y-b),h=3+12*rnd()
     poly([[k-1,z+3],[k+h*.3,z-h],[k+3,z+4]],n%4?near:sky+'75')
     if(n%7===0)orb(k+h*.3,z-h,1.54,light)
    }
   }
   for(const [x,y,h] of [[67,429,315],[191,422,192],[367,405,253],[426,409,177],[575,418,144],[633,431,106],[1170,414,138],[1281,416,219],[1436,411,241],[1520,393,299],[1596,414,316]]){
    pine(x,y,h,near,true)
    pine(x+h*.131,y-1,h*.67,ink,true)
   }
   for(const [x,y] of [[73,447],[174,453],[318,427],[470,433],[601,449],[714,455],[983,444],[1416,438]]){
    for(let i=0;i<19;i++){
     const u=x+rnd()*55,v=y-10+21*rnd(),h=6+rnd()*15
     poly([[u,v],[u+h*.37,v-h]],blue,1.42)
     orb(u+h*.37,v-h,1.61,light+'cb')
    }
   }
   halo(852,376,493,104,light+'9b')
   halo(778,455,669,32,light+'48')
   for(let i=0;i<31;i++){
    const x=358+1054*rnd(),y=319+rnd()*145
    orb(x,y,1.3,light+'c4')
    if(i%4===1)halo(x,y,8,11,light+'71')
   }
  }
  function volcanic(){
   fill(0,0,1600,530,gradient(0,478,night,mid,sky,blue))
   stars(139)
   halo(754,258,627,245,light+'89')
   orb(1188,268,82,sky+'b2')
   g.save();orb(1188,268,81,light+'90');g.clip()
   orb(1159,247,86,mid);g.restore()
   const silhouette=[[-23,251],[251,338],[399,301],[836,434],[1095,355],[1369,282],[1591,204],[1639,209]]
   ridge(silhouette,far,light,ink,.68)
   // Layered lee-side smoke, then the illuminated caldera rim and ash plume.
   for(let i=41;i>=0;i--){
    const t=i/41,x=694+t*t*279+(rnd()-.5)*(27+t*190),y=228-183*t+22*rnd()
    halo(x,y,53+114*t,38+t*56,i%3?ink+'cc':far+'a8')
    halo(x-7,y+8,53+84*t,19+t*33,i%3?mid+'78':sky+'31')
   }
   halo(721,233,198,134,light+'d4')
   for(let i=0;i<122;i++){
    const u=rnd(),x=716+(rnd()-.46)*(110+u*360),y=238-u*129
    poly([[x,y],[x+1.4,y-1-6*rnd()]],i%4?light+'d7':sky,1+rnd())
   }
   ridge([[-20,406],[206,387],[411,348],[593,264],[661,222],[727,240],[759,223],[889,315],[1123,369],[1283,445],[1632,406]],mid,sky,ink)
   poly([[404,381],[601,260],[663,230],[696,249],[517,382]],near+'6c')
   poly([[752,230],[858,288],[1101,374],[1004,368]],light+'42')
   oval(711,229,57,7,light);halo(707,229,134,27,light+'dd')
   for(let j=0;j<17;j++){
    const x=678+rnd()*68,h=rnd()*35+6,u=(x-720)*.6
    poly([[x-4,229],[x-2+u*.31,228-h*.55],[x+u,229-h],[x+1+u*.5,225-h*.33],[x+4,229]],light+'cb')
    if(j%3===0)halo(x+u,229-h*.8,14,21,light+'77')
   }
   const lava=(points,s)=>{
    const stream=points.flatMap(([x,y],i)=>{
     if(!i)return [[x,y]]
     const [a,b]=points[i-1]
     return path(a,b,x,y,17,3).slice(1)
    })
    poly(stream,light+'25',12*s);poly(stream,sky+'9e',6*s);poly(stream,light,2.75*s)
    for(let i=3;i<stream.length;i+=4){
     const [x,y]=stream[i]
     halo(x,y,16,9,light+'92')
     if(y>268)fill(x-rnd()*11,y+1,13,1.7,light+'a9')
    }
   }
   lava([[682,230],[662,267],[609,294],[594,335],[557,358],[484,386],[331,414]],1.1)
   lava([[632,283],[568,305],[514,337],[442,358]],.67)
   lava([[725,229],[771,283],[777,325],[840,359],[853,389],[918,431]],1.48)
   lava([[761,268],[804,281],[862,327],[970,364]],.69)
   lava([[713,232],[688,277],[691,309],[646,342],[665,365],[611,402]],.81)
   halo(751,242,214,47,light+'78')
   ridge([[-24,347],[211,412],[402,367],[596,427],[745,380],[1098,444],[1270,361],[1484,291],[1613,286]],near,sky,ink,.85)
   // Polygonal basalt walls recede toward the warm valley.
   for(const side of [-1,1]){
    for(let i=0;i<14;i++){
     const x=(side===1?1581:17)-side*i*28,w=17+12*rnd(),y=222+i*16+64*rnd()
     poly([[x-w,y],[x+w*.12,y-13],[x+w,y-3],[x+w,528],[x-w,528]],ink)
     poly([[x-w,y],[x+w*.12,y-13],[x+w,y-3],[x,y+11]],mid)
     poly([[x,y+11],[x-side*w,y],[x-side*w,527],[x,527]],near)
     poly([[x,y+11],[x-side*w*.96,y],[x-side*w*.96,y+112]],sky+'78',1.4)
    }
   }
   ridge([[-26,291],[150,376],[389,429],[562,489],[873,474],[1210,429],[1343,418],[1495,339],[1649,290]],near,blue,ink,.94)
   halo(672,442,653,63,light+'73')
   for(let i=0;i<39;i++){
    const x=286+959*rnd(),y=427+81*rnd()
    fill(x,y,18+rnd()*81,1.8,i%3?light+'78':sky)
   }
   for(let i=0;i<106;i++){
    const x=1600*rnd(),y=164+314*rnd()
    orb(x,y,.35+1.32*rnd(),light+'9e')
   }
  }
  function shoreline(){
   fill(0,0,1600,535,gradient(0,357,night,blue,sky))
   stars(152)
   halo(915,285,463,251,light+'bf')
   orb(915,273,58,light);halo(915,288,143,103,light+'ac')
   for(let i=0;i<27;i++){
    const x=rnd()*1600,y=189+rnd()*138,w=72+314*rnd()
    halo(x,y,w,5+rnd()*15,i%2?light+'65':near+'22')
    poly([[x-w,y+1],[x+8,y-2],[x+w*.71,y+2],[x+8,y+1]],light+'4b')
   }
   ridge([[-26,255],[208,289],[448,322],[590,306],[672,330],[902,335],[1053,321],[1306,308],[1521,197],[1617,207]],far,sky,ink,.75)
   fill(0,332,1600,211,gradient(330,501,sky,blue,near))
   fill(0,332,1600,1.5,light)
   halo(898,332,765,27,light+'a0')
   // A cut-through sea stack. The open centre retains the horizon and swell.
   const stack=(x,y,s,col)=>{
    g.save();g.translate(x,y);g.scale(s,s)
    const cliff=[[-185,0],[-144,-37],[-126,-90],[-81,-119],[-61,-156],[14,-145],[47,-162],[108,-139],[125,-79],[159,-27],[177,0],[69,0],[76,-29],[54,-71],[17,-97],[-19,-91],[-58,-63],[-85,0]]
    poly(cliff,col);g.clip()
    for(let j=-15;j<=13;j++){
     const k=j*12,b=rnd()*40
     poly([[k,-182],[k+17,-147],[k-b,10],[k-8,4]],j%2?light+'30':night+'4e')
    }
    for(let i=0;i<11;i++){
     const y=-i*15
     poly(path(-155,y,160,y-17,17,4),light+'4b',2.2)
    }
    poly(cliff,sky+'b2',3.2)
    g.restore()
    oval(x,y+3,144*s,5*s,light+'5e')
   }
   for(const [x,y,w,h] of [[1281,373,65,113],[1374,356,56,87],[365,359,72,65],[299,368,32,51],[1101,354,23,35]]){
    poly([[x-w,y],[x-w*.5,y-h*.84],[x+w*.1,y-h],[x+w*.41,y-h*.67],[x+w,y]],mid)
    poly([[x-w,y],[x-w*.5,y-h*.84],[x+w*.1,y-h],[x-w*.13,y-h*.42]],sky+'9d')
    oval(x,y+2,w*1.19,3,light+'8c')
   }
   stack(631,385,1.1,near)
   ripples(336,468,919,204)
   for(let j=0;j<6;j++){
    const y=389+j*15
    const top=path(-34,y,1634,y-4,27,6)
    poly(top,ink+'38',4.4)
    for(let k=0;k<top.length-2;k+=3)poly(top.slice(k,k+3),j%2?light+'7d':sky+'91',1.4)
   }
   for(const side of [-1,1]){
    const x=side>0?1600:0
    g.save();g.translate(x,0);g.scale(-side,1)
    const ledge=[[0,210],[63,227],[79,260],[178,274],[210,331],[238,384],[320,393],[330,456],[426,469],[551,533],[-21,538]]
    poly(ledge,near)
    poly(ledge.slice(0,10),sky+'ac',3)
    poly([[15,279],[130,294],[209,333],[188,359],[17,340]],mid)
    for(let i=0;i<31;i++){
     const u=i*10,z=231+u*.55
     poly([[u,z],[u+27,z+19],[u-61,z+126]],i%2?sky+'28':ink+'5a')
    }
    for(let i=0;i<14;i++){
     const u=335+215*rnd(),v=398+81*rnd(),w=14+44*rnd()
     poly([[u-w,v],[u-.42*w,v-.25*w],[u+.46*w,v-.26*w],[u+w,v]],ink)
     fill(u-w,v,w*2.51,1.45,light+'88')
    }
    g.restore()
   }
   halo(902,388,338,91,light+'78')
   // Distant gliders over the sea, not UI threat markers.
   for(const [x,y,z] of [[733,173,1],[691,189,.72],[767,213,.86],[884,231,.46]]){
    poly([[x-20*z,y-5*z],[x-6*z,y-3*z],[x,y],[x+7*z,y-4*z],[x+18*z,y-4*z],[x,y+2*z]],near)
   }
  }
  g.save()
  g.beginPath();g.rect(0,0,1600,530);g.clip()
  if(kind==='orbital')quay()
  if(kind==='facility')facility()
  if(kind==='woods')forest()
  if(kind==='volcanic')volcanic()
  if(kind==='shore')shoreline()
  g.restore()
  return true
 }

 function world(g,kind,p,rnd){
  if(outskirts(g,kind,p,rnd))return
  if(settlement(g,kind,p,rnd))return
  const {fill,poly,gradient,orb,halo,ridge}=primitives(g,rnd)
  const [night,blue,sky,far,mid,near,ink,light]=p
  if(kind==='cave'){
   fill(0,0,1600,900,gradient(25,577,ink,blue,mid))
   halo(902,316,543,363,sky+'ef')
   for(let i=0;i<17;i++){
    const x=907+rnd()*177
    poly([[x,25],[x+7+rnd()*43,25],[x-247,521],[x-484,521]],light+'22')
   }
   ridge([[-10,339],[173,282],[461,191],[687,425],[949,394],[1128,317],[1319,230],[1634,378]],mid,light,ink)
   ridge([[-10,393],[417,261],[737,456],[1201,409],[1454,271],[1610,355]],near,sky,night)
   ridge([[-20,401],[98,244],[369,227],[568,345],[757,213],[893,163],[1024,193],[1151,109],[1286,216],[1437,196],[1625,309]],mid,light,ink,.9,true)
   ridge([[-20,242],[243,185],[480,258],[657,143],[721,175],[910,112],[1082,127],[1362,97],[1514,182],[1610,127]],near,sky,night,1,true)
   for(let j=0;j<58;j++){
    const x=1600*rnd(),w=8+34*rnd(),bottom=113+139*rnd()
    poly([[x-w,0],[x,bottom],[x+w,bottom*.46],[x+w*1.4,0]],near+'c9')
    poly([[x-w,0],[x,bottom],[x-1,bottom*.67]],far+'9d')
   }
   function crystal(x,y,s){
    halo(x,y-s*.55,s*1.2,s*1.61,light+'69')
    for(let i=0;i<9;i++){
     const h=s*(.36+.68*rnd()),w=4+h*(.07+rnd()*.06),skew=(rnd()-.5)*s*.7
     const xx=x+(rnd()-.5)*s*.96
     const l=xx+skew
     poly([[xx-w,y],[l-w,y-h*.75],[l+w*.07,y-h],[l+w,y-h*.76],[xx+w,y]],gradient(y-h,y,'#fff4e5',light,blue))
     poly([[l-w,y-h*.75],[l+w*.074,y-h],[xx,y],[xx-w,y]],blue+'99')
     poly([[l-w,y-h*.75],[l+w*.074,y-h],[l+w,y-h*.76],[xx+w,y]],light+'cf',1.57)
    }
   }
   for(const a of [[366,369,99],[626,466,124],[1031,392,64],[1383,396,114],[1495,436,162]])crystal(...a)
   ridge([[-20,416],[190,329],[383,368],[672,498],[1046,459],[1220,485],[1461,377],[1650,269]],ink,light,near)
   for(let j=0;j<253;j++)orb(1600*rnd(),169+rnd()*307,.18+rnd()*1.65,light+'ab')
  }else if(kind==='cargo'){
   fill(0,0,1600,900,gradient(0,595,night,blue,far))
   halo(1059,324,758,487,light+'7f')
   for(let i=0;i<12;i++){
    const x=i*182-88
    poly([[x-47,0],[x+48,0],[x+19,180],[x+19,530],[x-18,530],[x-18,180]],near)
    fill(x-8,144,4,273,far)
    fill(x-17,203,9,136,light)
    fill(x+17,224,133,4,blue)
    for(let j=0;j<4;j++)fill(x+24,239+j*21,53+rnd()*82,3,night+'91')
    halo(x,252,46,160,light+'8c')
   }
   for(const y of [112,163,187,324]){fill(0,y,1600,17,near);fill(0,y+2,1600,2,sky+'94')}
   for(let j=0;j<31;j++)poly([[j*54,165],[j*54+41,117],[j*54+55,117],[j*54+15,165]],ink)
   for(let i=0;i<5;i++){
    const x=115+i*349
    fill(x-66,184,131,9,'#ffedc4')
    halo(x,197,197,54,light+'97')
    poly([[x-67,193],[x+67,193],[x+190,518],[x-182,518]],'#fff3c512')
   }
   const box=(x,y,w,h,c,serial)=>{
    const dw=w*.19
    poly([[x,y],[x+dw,y-dw*.32],[x+w+dw,y-dw*.32],[x+w,y]],sky+'ab')
    poly([[x+w,y],[x+w+dw,y-dw*.32],[x+w+dw,y+h-dw*.32],[x+w,y+h]],ink)
    fill(x,y,w,h,c)
    fill(x+5,y+6,w-10,h-12,ink+'ab')
    fill(x+7,y+8,w-14,h-16,c)
    for(let j=0;j<7;j++){
     const xx=x+w*.128+j*w*.118
     fill(xx,y+h*.18,w*.05,h*.63,ink+'9b')
     fill(xx+w*.05,y+h*.18,1.6,h*.63,light+'86')
    }
    for(const v of [0,1]){
     fill(x+4,y+(h-7)*v,w-6,4,ink)
     fill(x+w*.09,y+(h-11)*v,w*.23,7,sky)
     fill(x+w*.69,y+(h-11)*v,w*.21,6,sky)
    }
    fill(x+w*.1,y+h*.29,w*.574,h*.25,ink)
    g.font='bold '+Math.round(h*.131)+'px monospace';g.fillStyle='#ffdfaa';g.fillText(serial+' SCU',x+w*.147,y+h*.485)
    fill(x+3,y+1,w-5,2,light+'ad')
   }
   for(let i=0;i<14;i++){
    const x=-40+i*132
    const n=[2,3,2,1,2,3,2,1,2,1,2,3,2,1][i]
    for(let j=0;j<n;j++)box(x,493-86*(j+1),116,82,(i+j)%3?mid:far,2)
   }
   for(const [x,n] of [[26,2],[382,1],[569,2],[788,1],[1283,2],[1461,3]])for(let j=0;j<n;j++)box(x,524-(j+1)*116,159,112,j%2?mid:'#a35830',2)
   halo(1104,446,824,133,light+'42')
  }else{
   paintSky(g,kind,p,rnd)
   if(['orison','city','port'].includes(kind))skyline(g,kind,p,rnd)
   else{
    if(kind==='combat'){
     for(const x of [527,764,1430]){
      for(let j=0;j<50;j++){
       const t=rnd(),y=445-t*246,w=(1+t*5)*12
       halo(x+t*t*131+w*(rnd()-.5),y,w*1.7,w,night+(t>.5?'46':'8c'))
      }
      for(let j=0;j<7;j++)fill(x-55+j*14,394+rnd()*52,8+rnd()*22,103,ink)
      halo(x,452,186,126,'#ff7b32cc');halo(x,446,58,64,'#ffd760eb')
     }
     for(let i=0;i<17;i++){
      const d=i%2?-1:1,x=(d<0?1412:571)+128*rnd(),y=266+141*rnd()
      poly([[x,y],[x+d*157,y+64]],i%2?'#64e6ff80':'#ffa863c9',1.55)
      halo(x,y,17,5,i%2?'#74efffec':'#ffc783f1')
     }
    }
    ridge([[-20,398],[258,374],[501,420],[621,395],[830,469],[1190,465],[1508,365],[1624,287]],near,light,ink,1.29)
    if(kind==='combat'){
     for(const x of [449,642,1467]){
      const h=x===1467?179:99
      for(let j=0;j<8;j++)poly([[x,485-j*h/8],[x+24,485-(j+1)*h/8],[x+1,485-(j+1)*h/8]],ink,4)
      fill(x+23,485-h,4,h,ink);fill(x,485-h,4,h,ink)
      fill(x-5,481-h,36,7,ink);fill(x+12,453-h,2,29,ink)
      orb(x+13,453-h,2.3,'#ffd27d');halo(x+13,453-h,17,18,'#ff8032bd')
     }
    }
   }
  }
 }
 function surface(g,kind,p,rnd){
  const {fill,poly,gradient,orb,halo,path,ridge}=primitives(g,rnd)
  const [night,blue,sky,far,mid,near,ink,light]=p
  const deck=['orison','city','port','cargo','area18','babbage','lorville','levski','grimhex','orbital','facility'].includes(kind)
  if(deck){
   fill(0,500,1600,400,gradient(500,901,near,blue,near,ink))
   fill(0,494,1600,8,ink);fill(0,494,1600,1.32,light+'cd')
   for(let j=0;j<22;j++){
    const x=4+j*81
    fill(x,479,3,16,ink)
    if(j%3===0){
     fill(x-3,472,9,23,near)
     fill(x-2,473,7,4,light)
     halo(x,475,30,23,light+'96')
    }
   }
   fill(0,479,1600,2,sky+'cc')
   for(let i=0;i<2;i++)fill(0,505+i*11,1600,4,ink+'ae')
   halo(933,542,727,198,light+'58')
   halo(1080,588,516,91,sky+'23')
  }else{
   const ice=kind==='ice',cave=kind==='cave'
   ridge([[-20,492],[99,481],[400,450],[813,524],[1011,504],[1347,468],[1608,427]],near,sky,night,.74)
   fill(0,521,1600,379,gradient(521,900,near,ink,night))
   halo(974,575,861,160,sky+(ice?'ad':'70'))
   for(let j=0;j<50;j++)fill(rnd()*1596,524+rnd()*18,2+rnd()*7,1,sky+'51')
   for(const x of [198,660,1544]){
    const y=536+rnd()*104
    poly([[x-105,y+8],[x-49,y-20],[x-25,y-29],[x+14,y-26],[x+68,y-2],[x+77,y+19],[x-12,y+16]],ink)
    poly([[x-105,y+8],[x-49,y-20],[x-25,y-29],[x-27,y-16],[x-49,y-9]],sky+'bc')
    if(cave)halo(x-31,y-16,51,26,light+'43')
   }
  }
  halo(1064,540,390,46,light+'38')
  fill(0,683,1600,220,gradient(683,900,ink+'00',ink+'b4'))
 }
 // Grade only once when a new illustration is mounted. The same theme
 // tokens feed instrument keys, edge highlights and the colour of the air.
 function adapted(kind,theme,strength){
  const parse=c=>[1,3,5].map(n=>parseInt(c.slice(n,n+2),16))
  const mix=(c,d,u)=>parse(c).map((n,i)=>Math.round(n*(1-u)+parse(d)[i]*u).toString(16).padStart(2,'0')).join('').padStart(6,'0')
  const lerp=(a,b,t)=>'#'+mix(a,b,t)
  const {key,field,base,warm}=theme
  const tone=[lerp(base,field,.15),lerp(field,key,.37),lerp(key,warm,.73),lerp(field,key,.36),lerp(field,key,.12),lerp(base,field,.6),base,lerp(key,'#ffffff',.54)]
  const gain=kind==='cargo'?.67:kind==='cave'?.68:kind==='combat'?.78:strength
  const variant={area18:'city',lorville:'port',babbage:'ice',levski:'cave',grimhex:'combat',ruin:'rock',orbital:'ice',facility:'port',woods:'alpine',volcanic:'combat',shore:'dusk'}[kind]||kind
  return palettes[variant].map((c,j)=>lerp(c,tone[j],gain))
 }
 // Motion lives in small cached textures. No redraw of the 2.5D city,
 // no per-frame timers, and no traffic mixed into the player's telemetry.
 function atmosphere(holder,kind,p,rnd){
  const [night,blue,sky,far,mid,near,ink,light]=p
  const interior=['levski','cargo','cave'].includes(kind)
  const metropolis=['city','port','area18','orison','babbage','lorville','facility'].includes(kind)
  const orbital=['grimhex','orbital'].includes(kind)
  const battle=kind==='combat', winter=kind==='babbage'||kind==='ice'
  const hot=kind==='volcanic'||battle
  const compact=innerWidth<=960
  const texture=(name,w,h,scale)=>{
   const el=document.createElement('canvas')
   el.className='sg-air '+name
   el.width=Math.round(w*scale);el.height=Math.round(h*scale)
   el.style.width=(w/16)+'%';el.style.height=(h/9)+'%'
   const g=el.getContext('2d');g.scale(scale,scale)
   holder.append(el)
   return [el,primitives(g,rnd),g]
  }
  // Cropped, slow moving field. Two layers never breathe in unison.
  if(!interior){
   for(let j=0;j<2;j++){
    const ceiling=orbital?366:metropolis?241:296
    const [el,{orb,halo,fill},g]=texture('sg-astral',1760,ceiling,compact?.57:.78)
    el.style.left='-5%'
    el.style.animationDelay=(j?'-19s, -2.6s':'-7s, -1s')
    el.style.animationDuration=(j?'53s, 6.3s':'38s, 4.2s')
    for(let i=0;i<(orbital?112:64);i++){
     const x=rnd()*1760,y=rnd()*ceiling,r=.52+rnd()*(j?.98:1.26)
     g.globalAlpha=(.55+.45*rnd())*Math.min(1,(ceiling-y)/42)
     if(i%10===0){
      halo(x,y,6*r,5*r,light+'80')
      fill(x-.48,y-3,1,6,light+'8a');fill(x-3,y-.48,6,1,light+'7a')
     }
     orb(x,y,r,i%3?light:'#fff9ea')
    }
   }
  }
  const animated=!matchMedia('(prefers-reduced-motion: reduce)').matches
  // Sample a curved flight path once, then let the compositor fly the
  // pre-painted craft. Heading comes from the tangent of the curve.
  function route(el,w,h,seconds,phase,curve,bank){
   if(!animated||typeof el.animate!=='function')return
   const frames=[]
   for(let i=0;i<=64;i++){
    const t=i/64,[x,y,z,opacity]=curve(t)
    const A=curve(Math.max(0,t-.002)),B=curve(Math.min(1,t+.002))
    const pitch=Math.atan2(B[1]-A[1],Math.max(1,Math.abs(B[0]-A[0])))*Math.sign(B[0]-A[0])
    const angle=bank?bank(t,pitch):pitch
    frames.push({transform:'translate3d('+((x/w-.5)*100)+'%,'+((y/h-.5)*100)+'%,0) rotate('+angle+'rad) scale('+z+')',opacity})
   }
   el.animate(frames,{duration:seconds*1000,delay:-seconds*1000*phase,iterations:Infinity,easing:'linear'})
  }
  const smooth=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
  const arc=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*(1-t)*t*t+d*t*t*t
  function inbound(which){
   const [el,{poly,halo,orb,fill},g]=texture('sg-approach',234,83,1.35)
   g.translate(117,40);g.scale(which?-1:1,1)
   const gleam=battle?'#ffd095':light
   // Foreshortened fuselage, belly lights, two swept nacelles and tips.
   for(const d of [-1,1]){
    g.save();g.scale(d,1)
    poly([[8,-8],[38,-15],[104,-4],[110,1],[63,2],[36,9],[7,9]],ink)
    poly([[12,-7],[37,-13],[100,-4],[43,-4],[24,2]],mid)
    poly([[44,-6],[97,-3],[78,-1],[42,-1]],far)
    poly([[18,-6],[23,-27],[27,-26],[36,-5]],near)
    poly([[23,-24],[27,-24],[31,-8]],light+'91')
    const x=which?48:40
    halo(x,1,19,9,gleam+'a9')
    poly([[x-9,-10],[x+9,-8],[x+8,8],[x+4,12],[x-8,8]],ink)
    poly([[x-7,-6],[x+5,-5],[x+4,4],[x-6,2]],near)
    fill(x-6,5,9,1.7,gleam)
    halo(96,-1,12,4,gleam+'ab');orb(98,-1,1.65,gleam)
    g.restore()
   }
   poly([[-23,-1],[-13,-12],[-7,-16],[4,-16],[16,-10],[24,4],[10,14],[-7,15]],ink)
   poly([[-17,-8],[-7,-14],[4,-15],[16,-8],[11,-5],[-12,-5]],sky)
   poly([[-16,-4],[8,-4],[20,2],[10,4],[-9,3]],near)
   poly([[-10,-2],[3,-1],[3,1],[-8,0]],gleam)
   halo(4,10,9,6,gleam+'dd');orb(4,10,1.8,'#fffef0')
   route(el,234,83,which?21.4:17.3,which?.756:.143,t=>{
    const q=Math.min(1,t/.83),z=.041+1.07*q*q*q
    const x=which?arc(1160,1052,575,-185,q):arc(811,884,1110,1800,q)
    const y=which?arc(288,216,280,46,q):arc(265,184,289,13,q)
    return [x,y,z,smooth(t,.015,.235)*(1-smooth(t,.74,.825))*(.43+.55*q)]
   },t=>(which?-1:1)*(.226*Math.sin(t*7.2)-.102))
  }
  if((metropolis||battle||orbital)&&animated){inbound(0);inbound(1)}
  if(!interior&&!metropolis&&!battle&&animated){
   for(let j=0;j<(compact?2:3);j++){
    const [star,{poly,halo,orb},g]=texture('sg-meteor',236,26,1.24)
    const c=j===0?'#ffefd0':light
    halo(211,13,22,5,c+'b8');orb(211,13,1.55,'#fffaef')
    const streak=g.createLinearGradient(0,13,211,13)
    streak.addColorStop(0,c+'00');streak.addColorStop(.84,c+'62');streak.addColorStop(1,c+'f8')
    poly([[0,12.8],[211,11.8],[211,14],[0,13.2]],streak)
    route(star,236,26,j===2?27:14.9,j===2?.73:j===1?.87:.92,t=>{
     const q=Math.min(1,t/(j===2?.047:.094))
     const x=600+j*126+668*q,y=48+j*28+174*q-19*q*q
     return [x,y,(j===1?.48:1)*(.3+.73*Math.sin(Math.PI*q)),smooth(q,0,.24)*(1-smooth(q,.54,1))]
    })
   }
  }
  const flight=(row)=>{
   const [lane,start,delta,span,duration,phase,dir,type]=row
   const [el,{poly,halo,orb,fill},g]=texture('sg-ferry',span,span*.3125,1.45)
   const speed=span>120?.92:.82
   route(el,span,span*.3125,duration,phase,t=>{
    const u=dir===1?t:1-t
    const x=arc(-span,432,1148,1600+span,u)
    const curve=(lane>=0?-1:1)*(41+Math.abs(lane)*1.9)
    const y=arc(start,start+curve+delta*.13,start+curve*.91+delta*.72,start+delta,u)
    const scale=speed+.21*Math.sin(t*Math.PI-.45)
    return [x,y,scale,smooth(t,.015,.14)*(1-smooth(t,.87,.99))*(type===2?.95:span>130?.86:.71)]
   })
   g.translate(dir>0?span*.755:span*.245,span*.157);g.scale(dir*span/160,span/160)
   const jet=type===2?'#ffdab0':light
   halo(-29,1,31,6,jet+'80')
   poly([[-117,2],[-20,-.6],[-20,2]],jet+'55')
   if(type===1){
    poly([[-22,3],[-26,-5],[-12,-5],[-6,-10],[3,-10],[7,-5],[16,-4],[26,3],[17,5],[-21,5]],ink)
    poly([[-18,6],[12,6],[9,9],[-16,9]],near)
    fill(-17,-4,17,2,blue)
    for(let x=-12;x<10;x+=6)fill(x,1,2.2,1.7,jet)
   }else if(type===2){
    poly([[-28,1],[-15,-2],[-25,-10],[9,-3],[29,2],[5,5],[-18,10],[-12,5],[-24,5]],ink)
    poly([[-11,-4],[9,-3],[17,0],[-7,-1]],mid)
    poly([[-22,6],[-14,6],[-110,8]],jet+'6c')
   }else{
    poly([[-24,1],[-27,-7],[-19,-6],[-11,-2],[-1,-7],[10,-6],[25,0],[28,3],[14,5],[-17,4]],ink)
    poly([[-19,1],[-1,0],[10,4],[-8,5]],near)
    fill(-6,-3,4,1.2,jet)
   }
   poly([[4,-5],[10,-4],[17,-1],[6,-1]],sky)
   halo(-22,1,12,4,jet+'de');fill(-25,.1,6,2.2,jet);orb(19,1,1.25,jet)
  }
  if(battle){
   flight([-16,305,-136,181,9.4,.07,1,2])
   flight([-16,335,-136,142,9.4,.014,1,2])
   flight([11,198,78,120,12.8,.88,-1,2])
  }else if(metropolis||orbital){
   const y=kind==='area18'?8:kind==='lorville'?-13:0
   flight([4,177+y,55,85,27.8,.46,1,0])
   flight([-12,228+y,-27,115,22.3,.83,-1,0])
   flight([-17,303+y,-78,148,16.2,.15,1,1])
   if(!compact){
    flight([13,222+y,63,75,32.5,.16,-1,1])
    flight([-8,195+y,47,94,20.7,.89,1,0])
   }
  }
  // Dust motes wrap by one exact tile. The copies share the same random
  // sample incl. halo and size, so the last frame rolls into the first.
  for(let j=0;j<2;j++){
   const period=j?487:673,h=j?390:466
   const [el,{orb,halo},g]=texture('sg-motes',1600+period*1.09,h,compact?.48:.7)
   el.style.top=(j?31:13)+'%'
   el.style.animationDelay=j?'-5.1s':'-19s'
   el.style.animationDuration=(j?'14s, 6.5s':'32s, 13s')
   el.style.setProperty('--sg-wrap',(-100*period/(1600+period*1.09))+'%')
   el.style.setProperty('--sg-lift',winter?'6%':hot?'-9%':j?'-4%':'2.8%')
   if(!j)el.style.animationDirection='reverse'
   const count=(winter||interior||hot?21:14)+(j?0:11)
   for(let i=0;i<count;i++){
    const ox=period*rnd(),y=14+(h-28)*rnd(),r=(j?1.15:.67)+rnd()*(j?1.64:1)
    const col=hot&&i%3?'#ffb477':winter?'#effeff':light
    g.globalAlpha=(.29+.52*rnd())*Math.min(1,y/70,(h-y)/72)
    for(let x=ox-period;x<1600+1.09*period+14;x+=period){
     if(i%3===0)halo(x,y,r*4.2,r*3.4,col+'75')
     orb(x,y,r,col)
    }
   }
  }
 }
 // One seamless road tile follows the same odometer as the wheels. Distant
 // ridges, railings and hangars always stay on their original canvases.
 function pavement(set,kind,p,rnd){
  const [night,blue,sky,far,mid,near,ink,light]=p
  const deck=['orison','city','port','cargo','area18','babbage','lorville','levski','grimhex','orbital','facility'].includes(kind)
  const clip=document.createElement('div'),stage=document.createElement('div'),plane=document.createElement('div')
  const road=document.createElement('canvas'),tile=document.createElement('canvas')
  clip.className='sg-street';stage.className='sg-route-camera';plane.className='sg-foreshorten';road.className='sg-stone'
  const w=innerWidth<=960?144:252
  tile.width=tile.height=w
  const g=tile.getContext('2d'),size=512
  g.scale(w/size,w/size)
  const {poly,fill,halo,orb}=primitives(g,rnd)
  if(deck){
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=i*128,y=j*size/3
    fill(x,y,128,size/3,(i+j)%3?blue+'29':sky+'1c')
    fill(x,y,2.3,size/3,ink+'c7');fill(x+2.3,y,1.4,size/3,sky+'56')
    fill(x,y,128,4.1,ink+'d1');fill(x,y+4.1,128,3.1,light+'55')
    fill(x+7,y+2,24,3,light+'82')
    for(const u of [7,118])for(const v of [13,157])orb(x+u,y+v,2.1,ink+'cc')
    if(i===3&&j!==1){
     for(let k=0;k<3;k++)fill(x+24,y+10+k*9,55,3.7,ink+'7a')
    }
   }
   for(const y of [90,355]){
    fill(91,y,19,4,light+'ac');fill(65,y,19,4,light+'ac')
    halo(87,y,65,24,light+'28')
   }
   for(let i=0;i<420;i++)fill(11+489*rnd(),5+500*rnd(),1+9*rnd(),1,light+'26')
  }else{
   for(let i=0;i<690;i++){
    const x=16+rnd()*480,y=22+rnd()*468,h=1+11*rnd()**5,b=h*(.33+.67*rnd())
    poly([[x-h,y+b],[x-h*.55,y-b],[x+h*.4,y-b*1.5],[x+h,y],[x+h*.22,y+b*.75]],ink+'95')
    poly([[x-h,y+b],[x-h*.55,y-b],[x+h*.4,y-b*1.5],[x-h*.26,y-b*.15]],light+(i%2?'6f':'b1'))
   }
   for(let i=0;i<92;i++)fill(rnd()*461,7+rnd()*496,10+36*rnd(),1+rnd()*1.46,light+'31')
  }
  road.width=road.height=w*8
  const c=road.getContext('2d')
  c.fillStyle=c.createPattern(tile,'repeat')
  c.fillRect(0,0,road.width,road.height)
  plane.append(road);stage.append(plane);clip.append(stage);set.append(clip)
 }
 function scenery(host,kind,seed,theme,maker){
  const p=adapted(kind,theme,maker==='rsi'?.75:maker==='anvl'?.85:.8)
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const set=document.createElement('div')
  set.className='sg-scene';set.dataset.land=kind;set.style.background=p[0]
  for(const [i,draw] of [world,surface].entries()){
   const layer=document.createElement('canvas')
   const factor=innerWidth>1080?1:.7
   layer.width=(i?2400:1600)*factor;layer.height=900*factor;layer.className=i?'sg-floor':'sg-land'
   const g=layer.getContext('2d')
   g.scale(factor,factor);if(i)g.translate(400,0);draw(g,kind,p,rnd)
   if(i){
    // Guard tiles stay outside the parked frame. They fill the tracking pan.
    g.save();g.scale(-1,1)
    g.drawImage(layer,400*factor,0,400*factor,layer.height,0,0,400,900)
    g.drawImage(layer,1600*factor,0,400*factor,layer.height,-2000,0,400,900)
    g.restore()
   }
   set.append(layer)
   if(!i){
    let skySeed=seed>>>0
    atmosphere(set,kind,p,()=>((skySeed=Math.imul(1664525,skySeed)+1013904223)>>>0)/4294967296)
   }
  }
  pavement(set,kind,p,rnd)
  const glow=document.createElement('i');glow.className='sg-glints';set.append(glow)
  host.append(set)
  return set
 }
 function create(drive,local,desktop,car,theme,road){
  const stack=document.createElement('div');stack.className='sg-stack'
  if(desktop){drive.before(stack);stack.append(drive)}
  const scenic=document.createElement('div');scenic.className='sg-region'
  const image=document.createElement('div');image.className='sg-picture'
  const mono=document.createElement('div');mono.className='sg-caption';scenic.append(mono)
  const face=drive.closest('.sg-face')
  const backdrop=document.createElement('div')
  backdrop.className='sg-horizon'
  backdrop.setAttribute('aria-hidden','true')
  face.prepend(backdrop)
  backdrop.append(image);if(desktop)stack.append(scenic)
  const random=Math.floor(Math.random()*1000000)
  const fallback=['rock','alpine','dusk','ice','woods','volcanic','shore'][random%7]
  let target=null,current='',placeStamp='',pending='',pendingAt=0,raf=0,next=0,from=0,ms=0,at=0,progress=0,droppedAt=0
  let sample=null,scene=null,blending=0
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function resize(layout){
   const {W,H,level,carArea,portrait}=layout
   const width=Math.max(W*1.074,Math.min(H*1.35,W*1.98))
   const y=level+carArea*(car.body==='mech'?-11:-68)
   unit=width/1600;contactY=500+(level-y+carArea*(car.body==='mech'?149:car.body==='tank'?86:106))/unit
   contactX=(layout.side-(W-width)*(portrait?.5:.68))/unit
   // The seam sits on the far edge of the parking plane, not on the card.
   image.style.width=width+'px';image.style.height=(width*9/16)+'px'
   image.style.top=(y-width*.3125)+'px'
   image.style.left=((W-width)*(portrait?.5:.68))+'px'
   if(position)track(position.x,position.z,position.flow,carArea,position.entry)
  }
  const move=e=>{
   const box=face.getBoundingClientRect()
   if(!box.width||reduce.matches)return
   image.style.setProperty('--sg-x',String((.5-(e.clientX-box.x)/box.width)*16)+'px')
   image.style.setProperty('--sg-y',String((.5-(e.clientY-box.y)/box.height)*5)+'px')
  }
  const centre=()=>{image.style.removeProperty('--sg-x');image.style.removeProperty('--sg-y')}
  face.addEventListener('pointermove',move,{passive:true})
  face.addEventListener('pointerleave',centre)
  function change(){
   if(!sample||current===placeStamp)return
   const {name,second,kind}=sample
   current=placeStamp
   if(!scene||scene.dataset.land!==kind){
    const old=scene
    for(const el of Array.from(image.children))if(el!==old)el.remove()
    scene=scenery(image,kind,random,theme,car.maker)
    if(position)track(position.x,position.z,position.flow,position.scale,position.entry)
    else track(0,0,0,1)
    if(old){
     road()
     cancelAnimationFrame(blending);blending=0
     if(reduce.matches||document.hidden)old.remove()
     else{
      const start=performance.now(),entering=scene
      old.style.opacity='1'
      entering.style.opacity='0'
      const blend=now=>{
       const v=Math.max(0,Math.min(1,(now-start-365)/1930))
       entering.style.opacity=String(v*v*(3-2*v))
       if(v>=1){old.remove();blending=0;return}
       blending=requestAnimationFrame(blend)
      }
      blending=requestAnimationFrame(blend)
     }
    }
   }
   mono.replaceChildren();mono.title=''
   if(name){
    const small=document.createElement('small');small.textContent=local('所在区域  /  AREA','CURRENT AREA')
    const mark=document.createElement('b');mark.textContent=name
    const other=document.createElement('span');other.textContent=second
    mono.append(small,mark,other);mono.title=[name,second].filter(Boolean).join(' / ')
   }
   scenic.dataset.source=name?'regional':'landscape'
   scenic.setAttribute('aria-label',mono.title||local('地表风景示意','Scenic landscape'))
  }
  function render(value){
   progress=value
   const q=Math.min(1,Math.max(0,value))
   const fade=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
   const reveal=fade((q-.23)/.77),exit=fade(q/.6)
   backdrop.style.opacity=String(1-.26*q)
   image.style.setProperty('--sg-push',String(q))
   drive.style.visibility=q===0?'hidden':'visible'
   drive.style.opacity=String(reveal)
   drive.style.transform='translateY('+(18*(1-reveal))+'px)'
   for(const [j,child] of Array.from(drive.children).entries()){
    const f=fade((q-.22-.05*Math.min(j,5))/.52)
    child.style.opacity=String(f);child.style.translate=(14*(1-f))+'px 0'
   }
   scenic.style.opacity=String(1-exit)
   scenic.style.transform='translateY('+(-21*exit)+'px)'
   scenic.hidden=q===1
  }
  function draw(now){
   raf=0
   const u=Math.min(1,Math.max(0,(now-at)/ms))
   const ease=u*u*(3-2*u)
   render(u===1?next:from+(next-from)*ease)
   if(u<1)raf=requestAnimationFrame(draw)
   else stack.dataset.view=next?'task':'area'
  }
  function show(task,still){
   if(task===target)return
   const instant=target===null||still||reduce.matches||document.hidden
   target=next=task;cancelAnimationFrame(raf)
   change()
   if(instant){
    render(next);stack.dataset.view=task?'task':'area'
    return
   }
   road()
   stack.dataset.view='dissolve'
   from=progress;ms=580+1620*Math.abs(from-next);at=performance.now()
   raf=requestAnimationFrame(draw)
  }
  function update(m,car,where,quiet){
   const map=m.location?.map||{},task=!!(m.contract?.title||m.contract?.objective)
   const now=performance.now(),key=[map.city,map.place,map.site,map.zh,map.body,map.terrain,map.biome,map.system,where.zh,where.en,car.maker,!!window.StarDisplay?.en].join('|')
   if(placeStamp!==key){
    if(key!==pending){pending=key;pendingAt=now}
    if(!sample||target===1||now-pendingAt>=360||!map.place&&!map.body&&!map.city){
     const place=map.place||map.city||map.site||map.body
     const kind=classify(car,map,fallback)
     const label=place?(where.zh||where.en):''
     sample={kind,name:label,second:label&&where.zh?where.en:''}
     placeStamp=key
    }
   }
   if(!desktop){change();return}
   if(!task&&target===1&& !quiet){
    if(!droppedAt)droppedAt=now
    if(now-droppedAt<340)return
   }
   droppedAt=0
   show(task?1:0,quiet)
   if(current!==placeStamp)change()
  }
  // Offset the texture by whole periods before it can reach the viewport.
  // Only the projected road moves. Never swap or remove a duplicate floor.
  let unit=1,contactY=623,contactX=1100,position=null
  function track(x,z,flow,scale,entry=0){
   position={x,z,flow,scale,entry}
   if(!scene)return
   const k=scale/unit
   const wrap=x=>x-512*Math.floor(x/512+.5)
   const px=wrap(x*k),pz=wrap(-z*k)
   const offset=car.body==='mech'?0:entry*scale*(car.body==='lift'?161:141)
   image.style.translate=offset>0?'0 '+(-offset)+'px':''
   const amount=flow*.012
   image.style.setProperty('--sg-parallax',(1.32*flow)+'%')
   image.style.setProperty('--sg-focus',String(amount))
   image.style.setProperty('--sg-moving',String(flow*.4))
   for(const child of image.children){
    const lane=child.querySelector('.sg-route-camera'),road=child.querySelector('.sg-stone')
    if(lane){
     lane.style.transform='scale('+unit+')'
     lane.style.transformOrigin='0 0'
     lane.style.setProperty('--sg-contact-x',contactX+'px')
     lane.style.setProperty('--sg-contact-y',(contactY+offset/unit)+'px')
     road.style.transform='translate3d('+px+'px,'+pz+'px,0)'
    }
   }
  }
  return {update,resize,track,close(){
   cancelAnimationFrame(raf);cancelAnimationFrame(blending);face.removeEventListener('pointermove',move);face.removeEventListener('pointerleave',centre)
   image.replaceChildren();backdrop.remove();stack.remove()
  }}
 }
 return {create,classify}
})()
