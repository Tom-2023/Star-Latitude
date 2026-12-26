// Offline vector landmarks · original relief studies for the navigation panel.
// Independent depth planes. Each city has its own ground, contours, light and locator.
// Schematic compositions. No game screenshot or captured mesh is embedded.
'use strict';
const LandmarkRelief=(()=>{
 const tau=Math.PI*2;
 const specs={
  olp:{sky:['#050b11','#0a121b','#172635'],pin:[723,215]},
  onyx:{sky:['#111f2f','#46637c','#0a1826'],pin:[709,230]},
  teasa:{sky:['#2e303d','#be8964','#623f33'],pin:[719,294],label:'TEASA SPACEPORT'},
  nbis:{sky:['#204062','#a0c8d9','#314554'],pin:[728,278],label:'NBIS'},
  levski:{sky:['#061423','#203849','#09141d'],pin:[622,286],label:'LEVSKI'},
  checkmate:{sky:['#080f1b','#341d22','#070f1a'],pin:[710,214],label:'CHECKMATE'}
 };
  const kinds={
   land:'settlement hub lab fob bunker yard dc paf prison ruins cave circuit',
   sky:'siege',rock:'people hex rockbase emporium',quarry:'breaker extract',
   ring:'ring seraphim everus baijini tressler dream',habitat:'orbituary',relay:'relay ruin supervisor',
   dock:'kareah jericho logistics gundo gateway comm'
  };
  for(const [style,ids] of Object.entries(kinds)){
   for(const [i,id] of ids.split(' ').entries()){
    const shift=[-11,34,5,23,-28,61,-41,16,-57,45,41,32][i];
    const sky=style==='land'?['#1d3348','#77969a','#132335']:style==='sky'?['#916975','#e6ac97','#aa7075']:
     style==='relay'||style==='habitat'?['#0b121f','#45262a','#100e18']:['#040b14','#152e42','#070d18'];
    specs[id]={style,shift,pin:[656+shift,style==='land'?299:202],sky}
   }
  }
 function build(key,mono,palette,etch,icon=false,sampling=1.5,source=null){
  const laser=key==='olp',missionSite=laser||key==='onyx';
  const spec=specs[key];if(!spec)return null;
  const snow=key==='nbis',rock=key==='levski',orbit=key==='checkmate',rust=key==='teasa';
  const shattered=orbit||key==='orbituary'||key==='ruin';
  const colours=mono?['#130f0b','#302619','#7b6240','#b99554','#ffcc78','#ffdfa9','#ffbe57']:
   snow?['#071722','#172e43','#38516a','#678795','#9ebaca','#e0eff0','#9ff6ff']:
   rust?['#121921','#222735','#47383a','#865e47','#bb8963','#f8cc96','#fae9a4']:
   shattered?['#0f151f','#261f26','#503128','#a34b28','#dc6530','#ffbb7d','#ffa657']:
   ['#030a12','#0c1d2a','#20394a','#38576a','#5c7f93','#9bc5d8','#ffb76c'];
  const [black,dk,mid,wall,lit,top,signal]=colours;
  const lights=source?.lights||[];
  let g,seed=425,layer=0;
  const u=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const path=(pts,c,stroke,line=1,close=true)=>{
   g.beginPath();for(const p of pts)g.lineTo(...p);
   if(close)g.closePath();
   if(c){g.fillStyle=c;g.fill()}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}
  };
  const link=(a,b,c,w=1)=>path([a,b],null,c,w,false);
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const oval=(x,y,a,b,c,s,l=1)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,tau);
   if(c){g.fillStyle=c;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke()}
  };
  const light=(x,y,c=signal)=>{oval(x,y,1.7,1.7,c);lights.push([x,y,layer,c])};
  const glow=(x,y,w,h,c,ctx=g)=>{
   ctx.save();ctx.translate(x,y);ctx.scale(w,h);
   const r=ctx.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,c);r.addColorStop(1,'transparent');
   ctx.fillStyle=r;ctx.fillRect(-1,-1,2,2);ctx.restore()
  };
  const antenna=(x,y,h=19)=>{link([x,y],[x,y-h],black,1.6);link([x-3,y-h*.36],[x+4,y-h*.36],lit,1.3);light(x,y-h)};
  function tower(x,y,w,h,anten=false){
   const e=y-h,a=w*.28,b=w*.91;
   path([[x,y],[x,e],[x+a,e-5],[x+a,y]],dk,mid,.64);
   path([[x+a,y],[x+a,e-5],[x+b,e],[x+b,y]],mid,wall,.65);
   path([[x,e],[x+a,e-5],[x+b,e],[x+w,e+1],[x+w*.27,e+2]],wall,lit,.6);
   for(let i=0;i<h/6;i++){
    const f=y-6*i-2;
    link([x+a,f-2],[x+b,f],u()<.45?wall:black,.9);
    if(u()<.38)box(x+a+w*.16,f-2,w*.19,1,u()<.28?signal:lit)
   }
   link([x+b,e],[x+b,y],lit,1);
   if(anten)antenna(x+w*.47,e,14+u()*21)
  }
  function ridge(y,amp,depth){
   // Triangular rock faces with a lit ridge. A ground silhouette never stands in for a station.
   let prev=[-160,y];
   for(let i=0;i<47;i++){
    const x=i*31-125,point=[x,y+Math.sin(x/47+depth)*amp*.52+amp*(u()-.52)];
    const low=[x-amp*(.03+u()*.54),y+amp*(.38+u())];
    path([prev,point,[x,610],[prev[0]-1,610]],depth?mid:wall);
    path([prev,point,low],u()<.4?lit:wall);
    if(snow)path([prev,point,[x-18,point[1]+u()*24+5],[(prev[0]+x)*.5,prev[1]+8]],u()<.36?top:'#b0cad7');
    else path([point,low,[low[0]+12,low[1]-14]],u()<.7?dk:lit);
    path([prev,point],null,snow?top:lit,.8,false);
    prev=point
   }
  }
  function platform(x,y,w,d,h,roof,scale=.22){
   const p=(a,b,z=0)=>[x+a-.62*b,y+a*scale+b*.39-z];
   path([p(w,0),p(w,d),p(w,d,-h),p(w,0,-h)],dk,black,.96);
   path([p(0,d),p(w,d),p(w,d,-h),p(0,d,-h)],mid,black,.96);
   path([p(0,0),p(w,0),p(w,d),p(0,d)],roof,lit,.95);
   for(let a=9;a<w;a+=17)link(p(a,d,-h*.17),p(a,d,-h*.93),black,1.3);
   link(p(0,d,-3),p(w,d,-3),lit,.84);
   return p
  }
  function far(){
   if(orbit){
    for(let i=0;i<440;i++)box(1234*u()-50,550*u()-30,1+u(),1,u()<.65?'#aac5d77a':'#9086ae54');
    for(let i=0;i<20;i++)glow(185+1000*u(),400*u(),193,124,u()<.5?'#dc8b3b1c':'#6c453244');
    for(let i=0;i<54;i++){
     const x=1100*u(),y=510*u(),w=2+u()**5*30;
     path([[x-w,y],[x-w*.3,y-w*.58],[x+w*.9,y-w*.24],[x+w*.71,y+w*.63],[x,y+w*.42]],black,mid,1);
     link([x-w,y],[x-w*.3,y-w*.58],wall,.86)
    }
   }else if(rust){
    const corners=[[249,232],[444,83],[483,83],[487,39],[588,44],[593,91],[626,94],[797,240],[656,232],[576,148],[467,141],[367,237]];
    path(corners,mid,lit,1.4);
    path([[249,232],[444,83],[469,99],[366,237]],dk,wall,1.5);
    path([[593,91],[626,94],[797,240],[727,228]],wall,dk);
    path([[483,83],[487,39],[588,44],[593,91],[579,122],[469,112]],dk,mid);
    path([[487,39],[509,50],[578,53],[588,44]],wall,lit);
    for(let i=0;i<11;i++){
     link([436-i*13,90+i*11],[489-i*10,93+i*12],wall,.96);
     link([587+i*12,98+i*11],[623+i*13,99+i*11],dk,1.3)
    }
    for(let i=0;i<7;i++)box(516,59+i*5,57,1,wall);
    box(506,68,6,27,lit);box(570,70,1.4,28,lit);
    for(let i=0;i<84;i++)tower(43+i*14,253+u()*19,12+u()*13,28+u()**3*56,false);
    glow(651,206,585,131,'#c492639e')
   }else if(snow){
    ridge(133,73,0);ridge(165,53,1);
    glow(742,136,507,159,'#d0e8f2aa');
    for(let i=0;i<48;i++)tower(70+i*23,241+u()*17,10+u()*20,22+u()*50,false)
   }else{
    for(let i=0;i<280;i++)box(1200*u(),520*u(),1.3,1.3,'#d9edf5a6');
    ridge(190,160,1);ridge(230,94,2)
   }
  }
  function teasa(){
   if(layer===1){
    for(let i=0;i<44;i++)tower(29*i,273+u()*21,16+u()*25,34+u()**2*99,i%8===2);
    for(const [x,h] of [[388,116],[833,89],[912,142],[962,119],[1028,177]])tower(x,308,41,h,true);
    box(0,266,1268,298,mid);glow(757,289,495,73,'#cea0696f');return
   }
   // The east-west terminal, two approach concourses and aligned pad markings.
   const p=platform(418,242,690,543,20,wall,.085);
   for(let j=0;j<6;j++)for(let i=0;i<6;i++){
    const x=i*112+6,y=j*89+2;
    path([p(x,y),p(x+107,y),p(x+107,y+84),p(x,y+84)],u()<.53?mid:'#614839',lit,.72);
    path([p(x+10,y+7),p(x+97,y+7),p(x+97,y+76),p(x+10,y+76)],null,wall,1);
    link(p(x+54,y+7),p(x+54,y+76),dk,1.7);
    for(let k=0;k<7;k++)link(p(x+6+14*k,y+8),p(x+12+14*k,y+8),lit,.95)
   }
   for(const x of [133,144,440,447,453])link(p(x,6),p(x,510),x===144||x===447?dk:lit,2);
   for(let j=0;j<25;j++)link(p(429,21*j),p(460,21*j),top,.82);
   platform(768,233,259,47,28,dk,.145);
   for(let j=0;j<7;j++)tower(824+24*j,288+j*3,21,32+u()*12,false);
   tower(785,277,52,82,true);tower(809,297,19,86);
   path([[527,269],[555,249],[760,256],[745,288],[532,291]],dk,wall,1.3);
   g.font='600 16px system-ui';g.fillStyle=top;g.fillText('T E A S A   S P A C E P O R T',539,277);
   for(const x of [533,732])light(x,261);
   for(const x of [512,1005]){
    tower(x,398,30,120,true);platform(x-16,268,82,39,13,mid,.12)
   }
  }
  function nbis(){
   if(layer===1){
    // Set the terminal on a ledge halfway up the ridge. Keep a visible
    // valley below the elevated approach rather than trees up to the gates.
    ridge(187,93,2);
    path([[-90,386],[249,313],[474,335],[669,264],[892,192],[1210,135],[1210,546],[-90,546]],dk,mid);
    path([[-90,386],[238,314],[462,341],[542,354],[379,394],[215,386],[-90,449]],lit,mid);
    for(let i=0;i<360;i++){
     const x=u()*1076,y=423-.126*x+u()*55,h=u()**3*16+5;
     path([[x,y-h],[x+h*.17,y],[x-h*.13,y]],u()>.48?dk:mid);
    }
    path([[-90,454],[217,395],[427,389],[632,404],[947,537],[-90,540]],wall,lit);
    for(let i=0;i<86;i++){
     const x=u()*678,y=415+u()*100;
     link([x-32,y+3],[x+52,y-6],i%3===0?lit:mid,.62)
    }
    path([[426,344],[571,257],[839,212],[1170,94],[1179,563],[687,572],[517,467]],mid,lit);
    for(let i=0;i<47;i++){
     const x=452+u()*762,y=476-(x-460)*.29+u()*58,h=66+u()*145;
     path([[x,y-h],[x+51,y-h+17],[x+66,y+50],[x-14,y+85]],i%3?dk:wall,mid);
     path([[x,y-h],[x+52,y-h+17],[x+34,y-h+29],[x+14,y-h+24],[x-9,y-33]],lit,wall,.62);
    }
    for(const [x,y,w,h] of [[400,285,60,182],[492,262,76,121],[971,266,71,78]]){
     tower(x,y,w,h);oval(x+w*.45,y-h,w*.93,9,mid,lit);oval(x+w*.45,y-h-4,w*.82,7,lit,top)
    }
    glow(672,228,564,87,'#dfedf6a2');return
   }
   // Cliff-top plate with a sheltered, stepped main hall and satellite watch towers.
   // Approach viaduct and cliff belong to the same plane as the hangars.
   path([[410,349],[520,299],[993,215],[1184,152],[1184,552],[672,565],[513,471]],dk,lit);
   for(let j=0;j<48;j++){
    const x=448+j*16,y=342-j*3.3+u()*29,s=11+u()*39;
    path([[x,y],[x+22,y-17],[x+s,y+151],[x+6,y+139]],j%3?mid:wall,dk);
    link([x,y],[x+19,y+36],lit,.72)
   }
   for(let i=0;i<6;i++){const x=202+i*55,y=397-i*10;link([x,y],[x+2,y+97],mid,9);link([x,y],[x+7,y+92],lit,2)}
   link([129,405],[585,316],black,14);link([129,402],[585,313],mid,10);link([129,398],[585,309],top,2.2);
   const p=platform(563,246,461,231,48,lit,-.085);
   for(let j=0;j<7;j++)for(let i=0;i<11;i++){
    const x=i*40+9,y=j*29+12;
    path([p(x,y),p(x+37,y),p(x+37,y+24),p(x,y+24)],u()>.74?wall:top,mid,.71);
   }
   for(let j=0;j<9;j++)link(p(j*52,231,-6),p(j*52+28,231,-6),signal,1.6);
   platform(659,236,183,94,29,top,-.09);
   platform(661,224,153,73,13,lit,-.083);
   platform(664,215,144,59,9,mid,-.089);
   for(let i=0;i<7;i++)link([672+17*i,221-1.5*i],[649+17*i,236-1.6*i],top,2.4);
   for(const [x,y,w,h] of [[594,269,64,132],[881,242,53,93],[993,246,42,125],[434,363,38,94]]){
    const left=x-w*.48,right=x+w*.51;
    path([[left,y],[left+7,y-h],[right-3,y-h],[right,y]],mid,dk);
    for(let i=0;i<7;i++){
     const u1=left+7+i*w*.124;link([u1,y-h+6],[u1-4,y-8],i%2?wall:dk,4)
    }
    for(let i=0;i<4;i++){
     const z=y-h+21-i*7,b=(.62+i*.13)*w;
     oval(x,z,b,.146*b,i===3?top:dk,i===3?mid:wall,1);
     if(i===2)link([x-b,z],[x+b,z],top,1)
    }
    oval(x+3,y-h-4,w*.57,w*.079,lit,mid);antenna(x+6,y-h-7,13)
   }
   for(let i=0;i<42;i++)link(p(i*11,231,-31),p(i*11+7,231,-31),lit,1.3);
   for(let i=0;i<24;i++){
    const x=834+u()*116,y=239+u()*21;
    platform(x,y,10,14,7,wall,-.09)
   }
   light(520,310);light(857,305);
  }
  // Both rock ports use the same fractured planes. A fixed local seed keeps
  // every ridge in registration between card, detailed view and stamp.
  function strata(points,spacing,brightness=1){
   const xx=points.map(p=>p[0]),yy=points.map(p=>p[1]),x=Math.min(...xx),y=Math.min(...yy),
    w=Math.max(...xx)-x,h=Math.max(...yy)-y;
   g.save();path(points,dk,mid,1.9);g.clip();
   let prev=[];
   for(let j=-1;j<h/spacing+2;j++){
    const row=[];
    for(let k=-1;k<w/spacing+2;k++){
     const xx=x+spacing*(k+.91*u()-.29),yy=y+spacing*(j+.91*u()-.29),p=[xx,yy];
     row.push(p);if(!prev.length||k<0)continue;
     const a=prev[k],b=prev[k+1],c=row[k],
      left=(2-(xx-x)/w-(yy-y)/h)*.5,split=[(a[0]+p[0])*.5+spacing*(u()-.5)*.76,(a[1]+p[1])*.5+spacing*(u()-.5)*.76],
      steep=u()>.71,bright=left*brightness+u()*.33;
     path([a,b,p,c],steep?black:dk);
     path([a,b,p,split],steep?dk:bright>.86?mid:dk);
     path([a,split,c],bright>.98?wall:bright>.73?mid:dk);
     path([split,p,c],u()>.46?dk:black);
     if(u()>.45)link(a,split,bright>1.05?lit:wall,.65+u());
     if(!icon&&u()>.5){
      const f=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],m=f(split,a,.42);
      path([f(b,a,.66),m,f(a,split,.34)],steep?mid:dk);
      link(m,f(a,split,.34),bright>.92?top:mid,.83);
     }
    }
    prev=row
   }
   if(!icon&&layer===2){
    // Fracture the silhouettes inside the clipped bedrock rather than
    // putting a repeating grain layer in front of the instrument.
    const saved=seed;
    for(let j=0;j<w*h/(mono?1340:652);j++){
     let a=[x+u()*w,y+u()*h],dx=spacing*(u()-.5)*.62;
     for(let k=0;k<4;k++){
      const b=[a[0]+dx+spacing*(u()-.5)*.44,a[1]+spacing*u()*.31];
      const c=[b[0]+2+u()*8,b[1]+u()*4];
      path([a,b,c],j%4===0?wall+'74':black+'9d');
      if(k!==2)link(a,b,u()>.83?lit+'95':dk,mono?.68:.83);
      a=b
     }
    }
    for(let j=0;j<w*h/(mono?404:147);j++){
     const a=x+u()*w,b=y+u()*h,l=1+u()*5;
     link([a,b],[a+l,b-.48*l],u()<.2?lit+'82':black+'bd',.9)
    }
    seed=saved
   }
   g.restore();
   for(let i=1;i<points.length;i++)link(points[i-1],points[i],points[i][1]<y+h*.49?lit:mid,1.55)
  }
  function levski(){
   // Delamar's excavated shaft, seen obliquely. The rim is discontinuous,
   // with freestanding gantries and a cable crossing the void on the NE side.
   const x=691,y=235,ys=.76,pt=(r,a)=>[x+Math.cos(a)*r,y+Math.sin(a)*r*ys];
   seed=layer===1?649:63921;
   if(layer===1){
    strata([[-90,-51],[1210,-51],[1210,541],[-90,541]],79,.81);
    glow(x,y,568,414,'#020911da');return
   }
   const ledge=[[272,218],[336,170],[380,162],[402,107],[454,130],[519,99],[521,42],[572,28],[594,66],[621,66],[642,118],[745,107],[764,52],[810,28],[885,64],[977,47],[1009,99],[989,151],[1100,178],[1074,211],[1020,239],[1001,322],[914,359],[872,400],[823,397],[799,442],[738,423],[679,456],[632,420],[609,394],[580,412],[561,362],[483,339],[389,392],[321,371],[357,319],[338,282],[298,280]];
   path(ledge.map(([a,b])=>[a+10,b+49]),black);
   strata(ledge,39,1.14);
   const arc=(r,a,b,hue,l,dy=0)=>{
    g.beginPath();g.ellipse(x,y+dy,r,r*ys,0,a,b);g.strokeStyle=hue;g.lineWidth=l;g.stroke()
   };
   oval(x,y,157,157*ys,black);
   for(let j=0;j<29;j++){
    const a=j*tau/29,b=(j+1.02)*tau/29,r=143+u()*54;
    path([pt(110,a),pt(110,b),pt(r,b),pt(r+9,a)],u()>.63?dk:mid,black,1.1);
    if(j%4!==1)arc(r-7,a,b-.01,wall,1.15);
    if(j%7!==2){
     arc(123,a,b-.01,wall,9);arc(124,a,b-.04,lit,1.2);
     link(pt(113,a),pt(142,a),j%3?black:lit,j%3?1.1:2.2)
    }
   }
   oval(x,y,110,110*ys,black,dk,7);
   // The back wall descends behind the near lip. No spokes cross the shaft.
   g.save();g.clip();
   for(let j=0;j<5;j++){
    arc(109-j*1.4,Math.PI,tau,mid,5,j*9);
    arc(108-j*1.4,Math.PI+.35,tau-.93,wall,1.2,j*9+2)
   }
   for(let j=0;j<31;j++){
    const a=Math.PI+tau*j/62,p=pt(108,a);
    link(p,[p[0],p[1]+31+u()*19],j%4===0?wall:dk,2+u()*3)
   }
   g.restore();
   arc(114,.05,Math.PI-.22,lit,2.6);
   for(let i=0;i<42;i++){
    const a=i*tau/42;arc(110,a,a+.05,i%4?wall:signal,i%4?1.7:2.4)
   }
   // A broken light line picks out the upper lip and leaves the bore dark.
   // One diagonal service deck enters from the southwest, another from
   // the northeast. The southern hoist is separate from the mouth.
   const lamp=mono?top:'#c2eaff',work=mono?signal:'#ffac60';
   for(let i=0;i<87;i++){
    const a=i*tau/87,b=a+.044;
    if(i%12<9)arc(105.8,a,b,dk,4.6);
    if(i%13<7)arc(116.2,a,b,black,2.9);
    if(i%4===2)link(pt(116,a),pt(123,a),lit,1.1);
    if(i%6===1)arc(127,a,a+.063,work,1.65);
    if(i%4===3)arc(136.3,a,b,lit,1.1);
    if(a>.49&&a<2.45){
     arc(108,a,b+.017,work,i%5===2?2.6:1.23);
     if(i%6===0)glow(...pt(107,a),18,12,work+'66')
    }
    if(i%7===3)link(pt(148,a),pt(166,a),black,3.3)
   }
   g.save();oval(x,y,104,104*ys);g.clip();
   const frost=g.createLinearGradient(x,y-89,x-9,y+70);
   frost.addColorStop(0,'#00030e12');frost.addColorStop(.63,mono?'#160b0475':'#0820317d');frost.addColorStop(1,black+'46');
   box(x-116,y-92,232,192,frost);
   for(let j=0;j<5;j++)arc(97-j*10,3.11,6.77,mono?'#ce943336':'#5b93b23a',1.45,18+j*13);
   for(let j=0;j<19;j++){
    const a=.73+j*.092;
    arc(102,a,a+.016,j%4?lit:lamp,1.9);
    if(j%5===0)arc(98,a,a+.023,work,2.35)
   }
   g.restore();
   // Narrow utility cables above the south edge of the opening.
   for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(x-90,y+38+i*2.2);
    g.quadraticCurveTo(x-26,y+59+i*2.2,x+72,y+53+i*2.2);
    g.strokeStyle=i===1?black:wall;g.lineWidth=.92;g.stroke()
   }
   function gantry(a,r,span,width,beam){
    const rt=(d,o=0)=>[x+d*Math.cos(a)-o*Math.sin(a),y+(d*Math.sin(a)+o*Math.cos(a))*ys];
    const p=rt(r),q=rt(r+span);
    link(p,q,black,width*1.3);link(p,q,mid,width);link(p,q,dk,width*.7);
    for(const side of [-1,1]){
     link(rt(r,side*width*.42),rt(r+span,side*width*.42),wall,2.6);
     link(rt(r,side*width*.27),rt(r+span,side*width*.27),lit,1);
    }
    for(let k=0;k<span;k+=29){
     link(rt(r+k,-width*.43),rt(r+k,width*.43),black,2);
     link(rt(r+k,-width*.45),rt(r+k+11,-width*.45),beam?signal:lit,2.3)
    }
   }
   function depot(a,r,len,side,units){
    const p=(d,h)=>[x+(r+d)*Math.cos(a)-h*side*Math.sin(a),y+((r+d)*Math.sin(a)+h*side*Math.cos(a))*ys];
    const shade=mono?'#9f5d27':'#944d34',stripe=mono?top:'#ec9c5d';
    for(let j=0;j<units;j++){
     const d=j*len,l=len-3,h=21+4*(j%3),b=h+55-(j%4)*5;
     path([p(d,h),p(d+l,h),p(d+l,b),p(d,b)],mid,black,3.2);
     path([p(d+2,h+2),p(d+l-2,h+2),p(d+l-2,b-3),p(d+2,b-3)],j%3===1?shade:wall,lit,1.3);
     for(let k=h+3;k<b-3;k+=5)link(p(d+3,k),p(d+l-3,k),dk,1.58);
     link(p(d+1,h),p(d+1,b),black,3.6);
     link(p(d+4,h),p(d+4,b),j%3?lit:stripe,1.46);
     if(j%3===1)glow(...p(d+l*.5,h+9),18,11,stripe+'79')
    }
   }
   depot(2.61,298,28,1,6);depot(2.61,306,34,-1,5);
   depot(-.56,205,36,1,4);depot(-.56,242,29,-1,4);
   for(let j=0;j<2;j++){
    const edge=j?1:-1;
    link([x+36+edge*10,y+170],[x+81+edge*16,y+272],black,4);
    link([x+35+edge*10,y+170],[x+80+edge*16,y+272],work,1.2)
   }
   gantry(2.61,82,407,28,true);gantry(-.56,49,329,20,true);gantry(1.33,164,70,29,false);
   for(const [a,r,end,step]of [[2.61,88,459,20],[-.56,48,336,14]]){
    for(let d=r;d<end;d+=step){
     const [a1,b1]=pt(d,a);
     for(const q of [-1,1])oval(a1+q*3.9,b1+q*5.5,1.6,1.1,d%3?work:lamp);
     if(d%5===0)glow(a1,b1,11,8,work+'71')
    }
   }
   for(const [a,b,n,dir]of [[362,330,5,-.42],[786,168,4,-.32],[810,273,4,.25],[507,172,3,-.2],[568,257,3,-.48]]){
    for(let j=0;j<n;j++){
     const h=a+j*27,k=b+j*27*dir;
     platform(h,k,22+u()*18,23+u()*18,14,wall,.08);
     if(j===0||j===n-1)tower(h+6,k-4,12,18+u()*30,j===0);
     else{box(h+1,k+5,17,3,black);light(h+2,k+6)}
    }
   }
   for(const [ax,ay,bx,by] of [[801,110,847,186],[799,111,914,152],[487,224,536,145],[532,139,581,181],[530,138,599,157]])link([ax,ay],[bx,by],lit,1.2);
   tower(794,167,14,53,true);tower(521,208,18,69,true);
   platform(561,247,31,37,9,wall,.04);light(574,245);
   link([x-96,y+29],[x-67,y+19],lit,2.2);
   glow(526,238,172,74,mono?'#ffaf4226':'#8dd0ef2d')
  }
  function grim(){
   // The original housing exchange has its hangar facade sunk into rough rock.
   // Foreground aprons step down on the left. These are visual landmarks only.
   const red=mono?signal:'#fe7065',amber=mono?lit:'#ffd369',lamp=mono?top:'#bdefff';
   if(layer===1){
    glow(719,207,364,231,mono?'#c882271e':'#91d6f92c');return
   }
   seed=84771;
   const ridge=[[416,198],[450,136],[470,128],[485,92],[556,59],[578,74],[647,43],[685,59],[724,32],[768,49],[809,42],[884,85],[902,77],[949,117],[966,137],[944,171],[974,209],[967,236],[997,257],[958,298],[962,320],[932,354],[901,351],[872,398],[795,378],[746,403],[699,388],[651,410],[620,403],[605,376],[566,382],[522,334],[469,343],[457,305],[426,304],[438,264],[401,224]];
   path(ridge.map(([a,b])=>[a+6,b+19]),black);
   strata(ridge,40,1.05);
   const P=(a,b)=>[702+a*(1+.00035*b)+.046*b,212+b-.118*a],line=(a,b,c,d,col,w)=>link(P(a,b),P(c,d),col,w),
    quad=(a,b,w,h,col,stroke,sw)=>path([P(a,b),P(a+w,b),P(a+w,b+h),P(a,b+h)],col,stroke,sw),
    throat=[[-191,-67],[-133,-122],[122,-124],[180,-84],[171,63],[119,119],[-167,126],[-189,63]].map(z=>P(...z));
   path(throat,black,mid,5);
   for(let i=0;i<3;i++){
    for(let j=0;j<3;j++){
     const x=-133+94*i,y=-106+74*j;
     const gate=(r,c,s,w)=>path([[x+r,y+14],[x+14,y+r],[x+65,y+r],[x+78-r,y+14],[x+78-r,y+45],[x+66,y+58-r],[x+13,y+58-r],[x+r,y+44]].map(z=>P(...z)),c,s,w);
     const recess=mono?'#342007':'#13212a',brace=mono?'#80562d':'#713337';
     quad(x-2,y-5,83,70,dk,mid,1.5);
     gate(0,black,wall,4.1);gate(3,dk,black,2.3);gate(6,recess,mid,3.6);
     // Unevenly lit, recessed steel shutters with three yellow hazard posts.
     const shade=g.createLinearGradient(...P(x+26,y+8),...P(x+31,y+53));
     shade.addColorStop(0,black);shade.addColorStop(.53,wall);shade.addColorStop(1,dk);
     gate(9,shade,black,2.1);
     for(let t=0;t<7;t++)line(x+10,y+12+5.3*t,x+68,y+12+5.3*t,dk+'c9',1.3);
     for(const t of [18,39,60]){
      line(x+t,y+9,x+t,y+49,black,6.3);
      line(x+t+2.9,y+9,x+t+2.9,y+48,wall,.9);
      for(let r=0;r<6;r++)line(x+t-2.1,y+10+r*6.16,x+t+2.1,y+13+r*6.16,amber,2.55)
     }
     line(x+8,y-1,x+70,y-1,brace,6.2);line(x+10,y-3,x+68,y-3,red,1.34);
     for(let t=0;t<5;t++)line(x+12+t*12,y-4,x+14+t*12,y+2,black,1.56);
     for(const u of [x+2,x+71]){quad(u,y+18,5,23,mid,black,1);line(u,y+19,u,y+34,lit,1.2)}
     line(x+22,y+6,x+56,y+6,lamp,2.1);
     line(x+10,y+54,x+68,y+54,dk,3.6);line(x+14,y+53,x+65,y+53,lit,1.25);
     for(const t of [9,64])line(x+t,y+54,x+t+6,y+54,red,2.3);
     glow(...P(x+39,y+10),32,24,mono?'#ffdc9f5c':'#91d2fe5c');
     light(...P(x+39,y+6),lamp)
    }
   }
   for(let i=0;i<=3;i++){
    const x=-141+i*94,offset=i===3?13:-17;
    line(x,-106,x,99,black,15);line(x,-102,x,98,mid,8);line(x-2,-102,x-2,98,lit,1.1);
    for(let j of [-1,1]){
     line(x,j*55,x+offset,j*117,black,17);
     line(x,j*55,x+offset,j*117,wall,9);
     line(x,j*55,x+offset,j*117,dk,6);
     line(x,j*57,x+offset*.68,j*100,red,2.3);line(x+2,j*59,x+2+offset*.61,j*97,lamp,.91)
    }
   }
   for(const p of [
    [[432,198],[437,133],[476,121],[489,98],[537,122],[567,184],[561,225],[542,242],[552,271],[518,305],[478,295],[454,275]],
    [[847,66],[897,82],[923,117],[895,175],[865,209],[891,230],[845,323],[907,322],[975,287],[951,179],[970,142]],
    [[524,93],[560,44],[643,31],[700,52],[748,22],[817,48],[873,61],[833,79],[778,69],[727,95],[663,86],[639,110],[606,99],[560,147]],
    [[582,337],[653,336],[717,341],[752,320],[809,325],[863,303],[890,327],[832,371],[781,360],[716,380],[651,372]]
   ])strata(p,23,1.24);
   // Low bridge, utility spine and the stacked pad approach below the mouth.
   const right=mono?'#7d5026':'#743639',towerHue=mono?'#ffd277':'#f97871';
   for(let j=0;j<5;j++){
    const d=481+19*j;
    box(d,271,17,18,wall);box(d+1,272,15,10,dk);
    link([d,273],[d+15,281],mid,1.6);link([d,282],[d+15,273],mid,1.6);
    box(d,271,17,3,right);box(d+4,270,7,1.2,lamp)
   }
   for(const i of [0,1,2,3]){
    const p=418+i*15;
    g.beginPath();g.moveTo(p,278);g.lineTo(p,261);g.quadraticCurveTo(p,251,p+9,251);g.lineTo(p+30,251);
    g.strokeStyle=black;g.lineWidth=7;g.stroke();
    g.strokeStyle=wall;g.lineWidth=3.4;g.stroke();
    g.strokeStyle=lit;g.lineWidth=1.05;g.stroke()
   }
   link([337,267],[543,264],black,18);link([337,260],[540,257],lit,1.3);
   for(let j=0;j<14;j++){link([337+12*j,268],[346+12*j,268],red,1.8);link([336+12*j,264],[340+12*j,264],wall,1.1)}
   // Taper the approach spine towards a beacon instead of ending it in air.
   path([[311,264],[323,250],[337,248],[351,260],[350,274],[337,284],[323,282],[311,273]],dk,wall,1.7);
   path([[316,263],[325,254],[336,254],[344,262],[344,273],[336,278],[326,278],[316,270]],mid,right,2);
   link([323,264],[335,264],red,2.1);light(330,264,red);glow(330,264,22,16,red+'5f');
   for(const [tw,ty]of [[461,289],[503,281]]){
    tower(tw-9,ty,26,64);
    box(tw-8,ty-67,23,53,black);
    for(const d of [0,6]){
     link([tw+d,ty-64],[tw+d,ty-22],towerHue,2.24);
     light(tw+d,ty-63,towerHue)
    }
    glow(tw+3,ty-44,24,36,towerHue+'50');
    box(tw-6,ty-13,20,5,mid);box(tw-2,ty-12,11,2.5,lamp)
   }
   for(const [a,b]of [[412,296],[512,293],[544,319],[581,318],[604,335]]){
    box(a,b-27,3.5,29,black);link([a,b-29],[a+7,b-29],lamp,2.8);
    glow(a+4,b-29,18,15,lamp+'89')
   }
   for(const [x,y,w,z] of [[425,286,105,72],[522,316,103,79],[634,361,86,67]]){
    const t=platform(x,y,w,z,10,mid,.035);
    path([t(4,4),t(w-4,4),t(w-4,z-4),t(4,z-4)],wall,lit,1.4);
    path([t(w*.07,z,-8),t(w*.25,z,-18),t(w*.83,z,-18),t(w*.97,z,-8)],dk,wall,1.3);
    for(let j=0;j<5;j++){
     const d=w*(.11+j*.158);
     link(t(d,z,-8),t(d+w*.12,z,-17),wall,1.8);
     link(t(d,z,-16),t(d+w*.12,z,-8),mid,1.5)
    }
    for(let n=0;n<w;n+=15)link(t(n,z,-4),t(n+10,z,-4),red,3.1);
    link(t(7,10),t(7,z-10),lamp,1.5);link(t(w-7,10),t(w-7,z-10),lamp,1.5);
    const cX=w*.5,cZ=z*.55;
    for(let j=0;j<4;j++){
     const mk=(a)=>t(cX+w*.178*Math.cos(a),cZ+z*.197*Math.sin(a)),a=j*tau/4;
     link(mk(a+.12),mk(a+.73),right,3.1);link(mk(a+.73),mk(a+1.41),right,3.1);
     link(t(w*.12+j*w*.226,z-9),t(w*.18+j*w*.226,z-9),lit,1.68)
    }
    for(const d of [9,w-8])link(t(d,10),t(d,z-9),dk,2.64);
    for(const d of [5,w-8]){
     const [u,v]=t(d,z,-3);light(u,v,red);glow(u,v,15,11,mono?'#ffb31d7f':'#ff453c77')
    }
    const [px,py]=t(w*.5,z*.53);glow(px,py,w*.4,z*.2,mono?'#f7bb627f':'#a1d8ff74')
   }
   glow(510,311,156,74,mono?'#ff803424':'#f553432a')
  }
  function checkmate(){
   if(layer===1){
    glow(703,224,398,193,'#c65d2d68');
    for(let i=0;i<52;i++){
     const x=u()*1360,y=u()*482,r=7+u()**3*43;
     if(x>500&&x<900)continue;
     path([[x-r*.84,y],[x-r*.5,y-r*.57],[x+r*.38,y-r],[x+r,y],[x+r*.48,y+r*.46],[x-r*.41,y+r*.68]],black,mid,1);
     path([[x-r*.84,y],[x-r*.5,y-r*.57],[x+r*.38,y-r],[x-r*.22,y-r*.17]],mid,wall,.7)
    }
    return
   }
   const cx=712,cy=218;
   g.save();g.translate(cx,cy);g.rotate(.29);
   // A long offset truss, short masts, pressure rings and a bright orange hub.
   for(const [angle,r,rw] of [[3.06,722,15],[1.55,366,18],[.28,542,24],[-1.31,285,24],[-.36,234,13]]){
    g.save();g.rotate(angle);
    for(let j=-rw;j<=rw;j+=rw)link([45,j],[r,j*.34],mid,j===0?6:2);
    for(let j=0;j<r/17-3;j++){
     const x=51+17*j,w=rw*(1-.65*x/r);
     link([x,-w],[x,w],wall,1);link([x,w],[x+17,-w],j%2?mid:wall,1.6);
     if(u()<.48)box(x,-w-u()*12,12,w*2+u()*14,u()<.5?mid:dk);
     if(j%5===2)link([x,w-4],[x+10,w-4],lit,1)
    }
    for(let j=0;j<4;j++){
     const p=109+u()*(r-147),ext=12+u()*36;
     box(p,-ext,13,ext*1.8,dk);box(p+4,-ext,3,ext*1.8,wall)
    }
    g.restore()
   }
   g.scale(1,.66);
   for(let j=0;j<46;j++){
    const a=tau*j/46;g.save();g.rotate(a);
    box(86,-4,u()*72+14,12,mid);box(69,-7,75,8,j%3?wall:dk);
    if(j%7===2)box(107,-13,34,29,wall);
    g.restore()
   }
   for(let j=0;j<9;j++)oval(0,8-j*3,119-j*3,112-j*3,dk,j%2===0?lit:mid,1.74);
   for(let j=0;j<32;j++){
    g.save();g.rotate(j*tau/32);
    link([12,2],[96,1],wall,1.8);box(44,2,u()*30,6,j%5?mid:lit);g.restore()
   }
   oval(0,-14,68,66,mid,signal,2.3);oval(0,-17,48,46,dk,lit,1);
   g.restore();
   for(let i=0;i<12;i++)tower(cx-57+i*9,cy-12+u()*6,14,18+u()*39,i%5===1);
   for(const x of [cx-10,cx+30,cx+17]){
    tower(x,cy-30,19,88+u()*26,true);
    link([x+3,cy-42],[x+3,cy-99],lit,1.6)
   }
   glow(cx-20,cy,131,64,'#ff833237');light(805,251);light(612,191)
  }
    function mission(){
   if(laser){
    const hues=mono?[lit,wall,dk]:palette||['#9abeca','#547586','#283548'];
    if(!layer){
     for(let i=0;i<362;i++)box(1240*u(),530*u(),1.35,1.35,'#f5e7db88');
     const sun=g.createRadialGradient(377,342,42,255,966,872);
     sun.addColorStop(0,hues[0]);sun.addColorStop(.72,hues[1]);sun.addColorStop(1,hues[2]);
     oval(255,966,875,875,sun,hues[0],5);
     g.save();g.beginPath();g.arc(255,966,874,0,tau);g.clip();g.globalAlpha=.46;
     for(let j=0;j<2420;j++){
      const x=u()*1090,y=u()*610,r=1+u()**4*14;
      link([x,y],[x+r,y+Math.sin(18*x+10*y)*r*.29],u()<.7?hues[1]:hues[2],1.6);
     }
     g.restore();oval(255,966,882,882,null,hues[0]+'82',3);return
    }
    if(layer===1){
     glow(541,192,291,75,hues[0]+'88');
     return
    }
    g.save();g.translate(723,215);g.rotate(.386);
    box(-3,-208,6,427,black);box(0,-207,2,373,lit);
    for(let i=0;i<7;i++)box(-9,-144+i*11,18,5,wall);
    for(const sign of [-1,1]){
     link([sign*9,-48],[sign*92,119],dk,9);
     link([sign*9,-48],[sign*92,119],wall,4);
     link([sign*49,42],[sign*21,88],mid,6);
     link([sign*14,77],[sign*78,108],mid,6);
     box(sign*92-9,94,18,41,dk);box(sign*92-6,96,8,36,lit);
     for(let i=0;i<13;i++){
      const x=sign*(i*6+24),y=105+i*(-2);box(x-5,y,9,6+u()*12,mid)
     }
    }
    for(let i=0;i<37;i++){
     const y=-89+6*i,w=10+u()*13;
     box(-w*.54,y,w,6,mid);box(-w*.54,y,4,5,lit)
    }
    for(const [y,c,w] of [[3,black,15],[0,wall,11],[-4,top,2]])oval(0,y,151,68,null,c,w);
    for(let i=0;i<62;i++){
     const a=tau*i/62,x=151*Math.cos(a),y=68*Math.sin(a);
     link([x*.93,y*.92-2],[x*1.055,y*1.064-4],dk,2.7);
     if(i%8===0){box(x-4,y-5,8,12,mid);box(x-2,y-3,4,3,signal)}
    }
    oval(0,136,52,21,null,mid,6);oval(0,136,52,21,null,lit,1.36);
    for(const y of [112,161,179,198,211])box(-11,y,22,5,wall);
    g.restore();light(795,27);light(684,319);
   }else{
    // Common ASD exterior, not the floor plan or the terrain of a particular contract.
    if(layer===0){ridge(155,29,0);glow(341,30,615,257,'#bddffece');return}
    if(layer===1){
     ridge(212,58,1);ridge(265,25,1);
     const ground=g.createLinearGradient(0,236,0,524);
     ground.addColorStop(0,'#41576f00');ground.addColorStop(.13,mid);ground.addColorStop(1,black);box(-94,230,1300,330,ground);
     for(let i=0;i<3318;i++){
      let x=1210*u(),y=255+u()*322;
      link([x,y],[x+44*u(),y-2+u()*4],u()<.5?dk:wall,.6)
     }
     glow(665,220,453,157,'#748ca079');return
    }
    const p=platform(546,226,460,368,19,dk,.084);
    for(let i=0;i<13;i++){
     const x=28+i*33;
     link(p(x,4),p(x,360),mid,.92);
     for(let j=0;j<8;j++)link(p(x,41*j),p(x+24,41*j),wall,.59)
    }
    for(const x of [157,161,219,223])link(p(x,18),p(x,332),lit,1.1);
    for(let i=0;i<6;i++){
     const a=p(142,52*i+50),b=p(244,52*i+50);
     light(...a,'#a7deed');light(...b,'#a7deed')
    }
    platform(637,161,169,56,75,mid,.03);
    platform(672,136,71,34,17,dk,.04);
    for(const x of [624,765]){
     box(x,178,17,84,dk);box(x,178,7,84,wall);link([x,240],[x+15,240],top,1.2)
    }
    box(660,213,86,49,black);for(let i=0;i<5;i++)box(663,217+i*9,81,5,mid);
    light(715,135,'#ff624f');glow(715,135,72,52,'#fb635579');
    glow(727,259,334,175,'#748ca055');
    for(let i=0;i<32;i++){
     const x=207+u()*1034,y=438+u()*90,w=35+71*u(),h=18+u()*52;
     glow(x+27,y+17,162,51,'#020c17b7');
     path([[x-w,y],[x-w*.29,y-h],[x+w*.54,y-h*.89],[x+w,y+10],[x,y+h]],black,dk,1);
     path([[x-w,y],[x-w*.29,y-h],[x+w*.54,y-h*.89],[x-w*.39,y-h*.5]],mid,dk,.65);
     for(let k=0;k<15;k++){
      const r=x-w*.76+u()*w;
      link([r,y-8],[r+12,y-22],dk,2.6)
     }
    }
   }
  }
  // Original profile plates. The tiered look is common to a facility family.
  // They are illustrations, never geometry for landing or path finding.
  function newPlate(){
   const {style}=spec,shift=spec.shift||0;
   const frost=key==='tressler',warm=['orbituary','ruin','relay','supervisor','hex','fob'].includes(key);
   const hue=mono?signal:warm?'#f28742':key==='seraphim'?'#ffb69e':'#71ddff';
   const curve=(a,b,c,d,r=0,col=lit,l=1,start=0,end=tau)=>{
    g.beginPath();g.ellipse(a,b,c,d,r,start,end);g.strokeStyle=col;g.lineWidth=l;g.stroke()
   };
   const shape=(p,c=mid,edge=lit,s=1)=>path(p,c,edge,s);
   const truss=(x,y,dx,dy,n=11,r=8)=>{
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));const len=Math.hypot(dx,dy),w=len/n;
    box(0,-r,len,2*r,black);box(0,-r,len,1.6,lit);box(0,r-1,len,1,wall);
    for(let i=0;i<n;i++){link([w*i,i%2?r:-r],[w*(i+1),i%2?-r:r],wall,2);box(i*w,-r,1.6,2*r,mid)}
    g.restore()
   };
   const ring=(x,y,r,h,a,thick=14,segments=30)=>{
    curve(x,y,r,h,a,black,thick+5);curve(x,y,r,h,a,wall,thick);
    for(let i=0;i<segments;i++){
     const start=tau*i/segments, end=start+tau*.91/segments;
     curve(x,y,r,h,a,[mid,dk,mid,black,mid][i%5],thick*.9,start,end);
     curve(x,y,r,h,a,i%5===0?hue:lit,1.6,start,end);
     if(i%4===0)curve(x,y,r-2,h-3,a,top,1,start,start+.022)
    }
    curve(x,y,r+thick*.48,h+thick*.48,a,lit,1,.97*Math.PI,1.79*Math.PI)
   };
   const hab=(x,y,w,h,bright=false)=>{
    const s=Math.min(8,h*.21);
    shape([[x+s,y],[x+w-s,y],[x+w,y+s],[x+w,y+h-s],[x+w-s,y+h],[x+s,y+h],[x,y+h-s],[x,y+s]],dk,mid);
    shape([[x+s,y],[x+w-s,y],[x+w,y+s],[x+w*.26,y+s*1.3],[x,y+s]],wall,lit,.68);
    shape([[x,y+s],[x+w*.23,y+s*1.3],[x+w*.23,y+h-2],[x+s,y+h],[x,y+h-s]],mid,wall,.4);
    box(x+w*.25,y+h*.37,w*.69,h*.31,black);
    for(let i=0;i<w*.64-2;i+=4)box(x+w*.28+i,y+h*.45,2,1.5,u()>.82?hue:lit);
    for(let t=0;t<4;t++)box(x+4+t*3,y+h*.43,1,h*.36,wall);
    link([x+w*.28,y+h-3],[x+w*.8,y+h-3],bright?hue:wall,bright?2:1);
    if(bright)light(x+w-6,y+5,hue)
   };
   const asteroid=(x,y,w,h,cut)=>{
    const pts=[];for(let i=0;i<31;i++){
     const t=i*tau/31,r=.83+u()*.25;
     pts.push([x+w*Math.cos(t)*r,y+h*Math.sin(t)*r])
    }
    shape(pts,dk,mid);
    const inner=pts.map(([a,b])=>[x+(a-x)*(.44+.21*u()),y+(b-y)*(.48+.14*u())]);
    for(let j=0;j<31;j++){
     const i=(j+1)%31,a=pts[j],b=pts[i],c=inner[i],d=inner[j];
     const left=(a[1]<y)&&a[0]<x+w*.45;
     path([a,b,c,d],left?u()<.4?wall:mid:u()>.5?dk:black);
     path([a,c,d],left?u()<.6?lit:wall:u()<.35?mid:dk);
     link(a,b,left?top:mid,.7);
     for(let n=0;n<4;n++){
      const k=.22+u()*.5,v=[a[0]+k*(c[0]-a[0]),a[1]+k*(c[1]-a[1])];
      path([v,[v[0]+w*.049,v[1]-h*.041],[v[0]+w*.037,v[1]+h*.03]],u()<.5?mid:dk)
     }
    }
    if(cut){
     shape(inner,black,mid,3);
     for(let j=0;j<9;j++){const a=inner[j*3],b=inner[j*3+1];link(a,b,wall,2)}
    }
   };
   const city=style==='land'||style==='sky';
   if(layer===0){
    if(city){
     glow(807,91,234,162,mono?'#ffc45a40':'#fff9df50');
     for(let i=0;i<24;i++){const x=1150*u(),y=145+u()*141;glow(x,y,50+u()*215,5+u()*23,mono?'#dba24e26':'#eee5c938')}
     if(style==='land'){g.globalAlpha=.57;ridge(238,83,2);ridge(296,64,3);g.globalAlpha=1}
     else for(let i=0;i<8;i++){const a=340+u()*730,b=90+180*u();platform(a,b,73,40,6,mid);tower(a+25,b+14,11,23+u()*64)}
    }else{
     for(let i=0;i<675;i++)box(1240*u()-66,558*u()-30,u()*1.7+.5,.45+u(),u()<.12?top:wall);
     for(let i=0;i<8;i++)glow(1300*u(),500*u(),140+u()*190,115+u()*50,warm?'#c4653725':'#7dbfe523');
     if(style==='rock'||style==='quarry')for(let i=0;i<33;i++){const w=1+u()**3*19;asteroid(30+u()*1090,20+u()*430,w,w*.76)}
     if(key==='seraphim'){
      const bx=333+shift,by=1044;
      const horizon=g.createRadialGradient(bx,by,594,bx,by,778);
      const tone=mono?'#d7aa55':frost?'#badbea':key==='seraphim'?'#e9baad':warm?'#ac7256':'#609cb6';
      horizon.addColorStop(0,black);horizon.addColorStop(.89,tone+'91');horizon.addColorStop(.965,tone+'ed');horizon.addColorStop(.984,top);horizon.addColorStop(1,tone+'00');
      box(-84,215,1260,350,horizon);
      for(let i=0;i<80;i++){const r=634+120*u();curve(bx,by,r,r,0,tone+'5a',.7+u()*2,4.03+u()*.76,4.85+u()*.32)}
     }
    }
    return
   }
   const x=658+shift,y=221;
   // Stations are keyed individually. An orbital ring near a planet and a
   // remote L1 spoke station do not share a silhouette. Reference log in SOURCES.md.
   if(key==='seraphim'){
    if(layer===1){
     glow(x,y+42,355,114,mono?'#eabb4e24':'#bbe5ef26');
     for(let a=0;a<36;a++){const xx=160+u()*892,yy=345+u()*114;glow(xx,yy,57+100*u(),3+14*u(),mono?'#ae7a172b':'#ffc8bc2b')}
     return
    }
    g.save();g.translate(x-4,y-3);g.rotate(.365);
    const wheels=[[-182,86],[-77,67],[16,103],[119,119],[226,54]];
    function arch(side){
     for(let [q,r] of wheels){
      const w=r*.61,st=side?-.52*Math.PI:.48*Math.PI;
      curve(q,0,w,r,-.07,black,11,st,st+Math.PI);
      curve(q,0,w,r,-.07,wall,8,st,st+Math.PI);
      for(let i=0;i<20;i++){
       const a=st+i*Math.PI/20;
       curve(q,0,w,r,-.07,i%4===0?top:lit,i%3===0?5:2,a,a+.145);
       curve(q,0,w-5,r-5,-.07,mid,2,a,a+.112);
       if(i%5===2)curve(q,0,w+2,r+2,-.07,hue,2,a,a+.065);
       if(i%6===0)link([q+w*Math.cos(a),r*Math.sin(a)],[q+18,0],side?wall:mid,side?1.45:2.6);
      }
     }
    }
    arch(false);truss(-371,0,746,0,47,5);truss(-252,1,487,0,24,13);
    for(let n=0;n<61;n++){
     const p=-337+n*11,l=(Math.abs(p)<152?23:5)*(u()+.56);
     box(p,-l,9+u()*8,l*2,dk);box(p,-l,9,l*.48,wall);box(p,-l*.77,8,1.4,lit);
     if(n%2===1)box(p,l*.49,7,1,signal)
    }
    for(let p of [-337,-220,-105,-60,62,159,243,328]){
     const len=26+u()*29;link([p,-len],[p,len],wall,3);hab(p-8,-len,19,13);hab(p-5,len-7,12,11)
    }
    arch(true);g.restore();light(x+305,y+116);light(x-193,y-78);return
   }
   if(key==='dream'){
    if(layer===1){
     for(let i=0;i<103;i++){const r=1+u()**4*23;asteroid(1110*u(),20+426*u(),r,r*.65)}
     glow(x+236,y-140,204,107,mono?'#fac85835':'#c6e0ee54');return
    }
    g.save();g.translate(x,y-27);g.rotate(.058);
    // A shallow ring with an underslung spine and uneven docking spars.
    const boom=(dx,dy,n,w)=>{
      truss(0,0,dx,dy,n,w);
      for(let j=1;j<10;j++){
       const f=.21+.079*j,xx=dx*f,yy=dy*f;
       if(u()<.16)continue;
       const d=7+u()*22;hab(xx-10,yy-d*.6,16+u()*13,d);if(j%4===1){link([xx+3,yy+5],[xx+3,yy-d-12],lit,1.3);box(xx,yy-d-12,7,4,wall)}
      }
    };
    boom(305,-71,23,4);boom(-255,-42,20,4);
    truss(0,-62,0,201,16,7);for(let j=0;j<8;j++)hab(-14,10+13*j,34-j*2,14);
    for(let j=0;j<3;j++)ring(0,j*6-16,121,33,0,7,44);
    boom(378,33,28,4);boom(-479,44,30,5);boom(-255,218,22,6);boom(178,175,18,4);
    for(let i=0;i<29;i++){const a=tau*i/29;hab(119*Math.cos(a)-10,32*Math.sin(a)-18,20,14)}
    hab(-19,-33,42,51);g.restore();light(x+113,y-34);light(x-44,y-21);return
   }
   if(key==='orbituary'||key==='ruin'){
    const ruin=key==='ruin',cx=x+10,cy=y+5;
    if(layer===1){
     if(ruin){
      const q=g.createRadialGradient(763,61,60,735,34,388);
      q.addColorStop(0,mono?'#966727':'#a48665');q.addColorStop(.92,mono?'#523b1b':'#705442');q.addColorStop(1,black);
      oval(733,29,356,356,q,lit,1.8);
      g.save();g.beginPath();g.arc(733,29,354,0,tau);g.clip();
      g.globalAlpha=.4;for(let j=0;j<183;j++){let xx=372+u()*734,yy=-34+u()*410;glow(xx,yy,10+u()*113,2+u()*42,u()>.48?'#ffddb04a':'#160e10c0')}
      g.globalAlpha=1;g.restore()
     }
     for(let n=0;n<(ruin?92:32);n++){
      const xx=u()*1090,yy=u()*463,r=2+u()**4*(ruin?24:12);
      shape([[xx-r,yy],[xx-4,yy-r*.52],[xx+r,yy-1],[xx+r*.44,yy+.36*r]],black,mid,.77)
     }
     return
    }
    glow(cx-20,cy-5,246,122,ruin?'#ffa1432f':'#ff472741');
    g.save();g.translate(cx,cy);g.rotate(ruin?.27:-.32);
    // Damaged spars end in fractured rails. Only short ribs bridge a missing panel.
    for(let [a,r,w] of (ruin?[[.08,411,10],[2.96,424,8],[.99,190,8],[4.41,142,9],[2.36,275,7],[5.34,184,5]]:[[3.05,579,10],[.89,378,6],[-.05,211,6],[1.97,232,7],[-1.21,240,7],[2.53,389,4]])){
     g.save();g.rotate(a);
     link([6,-w],[r+25,-2],mid,1.7);link([8,w],[r-36,0],wall,1.2);
     for(let j=26;j<r;j+=15){
      const wid=w*(1-j/r*.75);
      const breach=(ruin?u()<.27:u()<.15)||j>r-32;
      if(!breach)truss(j,0,16,0,2,wid);
      if(breach){link([j,-wid],[j+u()*13,-wid-u()*18],wall,1.5);continue}
      if(u()<.43){const hi=8+u()*27;hab(j,-hi*.38,13+u()*20,hi)}
      if(u()<.25){
       const h=19+u()*48;truss(j,0,0,h,4,2.5);box(j-4,h-2,12,5,mid);
       if(u()>.55)link([j+2,h-3],[j+33,h+32],wall,1)
      }
     }
     g.restore()
    }
    g.scale(1,ruin?.52:.72);
    for(let j=0;j<40;j++){
     let a=tau*j/40;
     if((j>4&&j<10)||(ruin&&j>25&&j<30)||j===20)continue;
     for(let r of [81,111,129]){
      curve(0,0,r,r,0,black,10,a,a+.14);
      curve(0,0,r,r,0,wall,3.7,a,a+.14);
      curve(0,0,r+3,r+2,0,j%6===0?hue:lit,1,a,a+.125)
     }
     g.save();g.rotate(a);link([35,0],[136,0],mid,5);hab(71,-11,27+u()*37,13);g.restore()
    }
    for(let j=0;j<45;j++){g.save();g.rotate(u()*tau);box(22,-6,u()*61,8,mid);box(20,-5,u()*40,1.2,j%3?lit:signal);g.restore()}
    oval(0,0,41,41,dk,lit,2);oval(0,0,29,29,black,wall,4);g.restore();
    for(let k=0;k<(ruin?10:19);k++)tower(cx-46+u()*78,cy-12+u()*24,5+u()*10,u()*(ruin?42:92),k===3);
    light(cx+86,cy+15);light(cx-45,cy-8);light(cx-164,cy+(ruin?-27:62));return
   }
   if(key==='breaker'){
    if(layer===1){
     glow(x+100,y-38,275,226,mono?'#fcbf5a2a':'#36ebcb21');
     for(let i=0;i<24;i++){const q=2+u()**3*22;asteroid(u()*1060,u()*468,q,q*.64)}
     return
    }
    ring(x,y,245,173,-.63,20,61);ring(x,y,232,162,-.63,4,49);
    asteroid(x+1,y+10,134,157,false);
    const ends=[[x-200,y+73],[x-44,y-169],[x+203,y-73]];
    for(const [j,pt]of ends.entries()){let t=ends[(j+1)%3];link(pt,t,mono?lit:'#fc834378',1.5);hab(pt[0]-19,pt[1]-9,49,22);light(pt[0],pt[1])}
    link(ends[0],[x-89,y+40],mono?top:'#ffb087',3);glow(x-89,y+40,31,26,mono?'#ffbf6ce0':'#ff4419ee');light(x-89,y+40);return
   }
   if(key==='hex'){grim();return}
   if(style==='rock'||style==='quarry'){
    if(layer===1){
     asteroid(x,y+6,245,159,true);
     if(style==='quarry')ring(x-14,y,247,147,.27,10,45);
     if(key==='people'||key==='emporium'){
      for(let j=0;j<3;j++){truss(x-128+j*120,172,-15,-92+j*17,8,5);antenna(x-144+j*120,81+j*17,22)}
     }
     return
    }
    if(style==='quarry'){
     for(let j=0;j<(key==='breaker'?4:2);j++){
      const a=1.02+j*Math.PI*.5,dx=Math.cos(a),dy=Math.sin(a);
      truss(x+dx*48,y+dy*42,dx*221,dy*143,12,12);
      hab(x+dx*198-36,y+dy*126,72,35,true);
      link([x+dx*48,y+dy*42],[x+dx*77,y+dy*64],hue,5)
     }
     ring(x,y,75,54,.16,11,20);ring(x,y,52,34,.16,5,12);
     if(key==='breaker')for(let i=0;i<6;i++){const a=tau*i/6;link([x+53*Math.cos(a),y+38*Math.sin(a)],[x+27*Math.cos(a),y+19*Math.sin(a)],top,4)}
     else hab(x-53,y-28,106,49,true)
    }else{
     truss(x-213,y+30,406,19,26,7);
     const rows=key==='people'?2:3;
     for(let i=0;i<rows;i++)for(let j=0;j<5;j++){
      if(i===0&&j===2)continue;
      const px=x-142+j*58+11*i,py=y-9+i*29-.041*j*58;
      hab(px,py,52,20,i===0&&j%2===0);
      if(i===0&&j===1)antenna(px+13,py,36)
     }
     if(key==='people'){
      for(let i=0;i<3;i++){
       const px=x-88+i*66;shape([[px,282],[px+57,282],[px+45,301],[px-13,301]],mid,lit);light(px-10,299)
      }
      truss(x-188,222,-123,61,8,5);hab(x-340,276,69,19,true)
     }else {truss(x+86,221,186,-77,12,8);hab(x+220,127,85,26,true)}
    }
    glow(x-103,211,91,39,hue+'36');return
   }
   if(city){
    if(layer===1){
     if(style==='land')ridge(338,36,1);
     if(key==='paf'){
      for(let i=0;i<3;i++){const xx=514+i*131;truss(xx,310,0,-169+i*27,18,10);ring(xx,143+i*27,56,16,-.35,9,16);light(xx,114+i*27)}
     }else if(key==='dc'||key==='hub'||key==='prison'){
      for(let i=0;i<8;i++){const xx=405+i*64;tower(xx,312,50,46+90*u(),i%3===0);hab(xx-8,276,73,35)}
      truss(393,243,523,-6,26,7);
     }else if(style==='sky'){
      for(let i=0;i<3;i++){platform(530+i*102,181+i*7,102,96,19,mid);tower(547+i*102,228,29,90-i*23,true)}
     }else{
      for(let i=0;i<5;i++)hab(457+i*96,304-i%2*26,89,38,i%2===1);
      truss(610,315,0,-126,19,5);antenna(611,191,34)
     }
     return
    }
    if(style==='land'){
     path([[-100,349],[383,329],[820,302],[1180,348],[1180,550],[-110,550]],dk,mid);
     for(let i=0;i<80;i++){const a=180+940*u(),b=350+150*u();link([a,b],[a+65*u(),b-6],u()<.45?mid:black,1.1)}
    }
    if(style==='sky'){
     platform(482,228,375,133,30,wall,.087);
     for(let i=0;i<9;i++){const a=541+i*34;link([a,307],[a,379+i%3*10],dk,10);light(a,378+i%3*10)}
     truss(520,296,273,29,20,6);tower(646,258,47,140,true);
     for(let i=0;i<4;i++)hab(525+i*82,255+i*7,69,24)
    }else if(key==='cave'){
     asteroid(679,358,185,120,true);shape([[445,480],[556,392],[746,381],[936,492],[923,580],[439,580]],dk,mid);
     for(let i=0;i<18;i++)asteroid(456+u()*340,409+u()*52,5+u()*30,6+u()*14)
    }else if(key==='circuit'){
     for(let i=0;i<4;i++){const scale=.25+.25*i;ring(424+i*115,300+19*i,72*scale,100*scale,-.32,8*scale,28)}
     for(let j=0;j<2;j++)link([401,311],[768+j*94,448],signal,1)
    }else if(key==='bunker'||key==='lab'||key==='prison'){
     shape([[415,328],[485,242],[701,213],[838,262],[902,350],[544,387]],mid,wall);
     shape([[544,387],[571,284],[840,260],[906,350]],dk,lit);
     shape([[482,243],[700,214],[840,261],[577,284]],wall,lit);
     hab(610,273,188,46,true);box(647,309,107,58,black);
     for(let i=0;i<6;i++)box(653,313+i*5,95,2,mid);light(646,318);light(758,313);
     shape([[648,366],[752,360],[695,422],[505,433]],mid,wall);link([657,373],[562,414],hue,2);tower(515,285,29,88,true)
    }else{
     const wide=key==='dc'||key==='hub';
     platform(528,282,325,155,23,mid,.071);
     for(let i=0;i<(wide?6:4);i++){const a=501+i*61;hab(a,294+i*6,61,wide?61:38,true);if(!wide)tower(a+18,291+i*6,22,23+u()*44)}
     if(key==='fob'||key==='yard'||key==='ruins'){truss(740,348,116,-142,9,8);truss(853,207,-99,6,9,7);link([779,215],[779,280],lit,1.3)}
     if(wide)for(let i=0;i<7;i++)link([471+54*i,375],[339+66*i,456],lit,1.8)
    }
    return
   }
   const a=.105+shift*.003;
   if(layer===1){
    if(style==='ring'||style==='habitat'){
     ring(x,y,259,74,a,23,48);
     if(key!=='baijini')ring(x,y+18,232,64,a,9,42);
     if(key==='tressler'||key==='dream')ring(x,y-68,194,54,a,11,34);
     if(key==='orbituary')ring(x,y-13,293,97,-.43,16,44);
     for(let i=0;i<6;i++){
      const theta=tau*i/6;truss(x,y,238*Math.cos(theta),67*Math.sin(theta)+21*Math.cos(theta),12,5)
     }
    }else{
     truss(x-271,y+49,554,-80,34,11);truss(x-40,y-113,71,246,18,9);
     if(key==='comm'||key==='gateway')ring(x,y,140,146,.23,13,38);
     if(key==='ruin'||key==='supervisor'){asteroid(x+87,y,168,102,true);truss(x-170,y,58,-149,16,7)}
    }
    return
   }
   const hub=key==='seraphim'?90:key==='comm'?23:64;
   tower(x-hub*.45,314,hub,190,true);
   for(let i=0;i<8;i++){const w=hub+u()*47;hab(x-w*.5,110+i*25,w,26,i%3===0)}
   const piers=['seraphim','dream','kareah'].includes(key)?5:key==='relay'?2:3;
   for(let j=0;j<piers;j++){
    const side=j%2?1:-1,dx=(100+110*u())*side,dy=-36+43*j;
    truss(x,y+15,dx,dy,12,6);hab(x+dx-42,y+dy+1,84,29,true);
    platform(x+dx-27,y+dy+25,73,37,8,mid,.09)
   }
   if(style==='relay'||style==='dock'){
    for(let i=0;i<4;i++){const ax=x-164+i*123;hab(ax-37,176-i*8,74,47,true);truss(ax,206-i*8,8,96,8,6)}
   }
   if(key==='seraphim'||key==='everus')ring(x,134,98,24,-.04,10,20);
   if(key==='comm'){for(let j=0;j<3;j++)ring(x,132+j*40,113,26,-.2,7,22)}
   glow(x,126,72,38,hue+'30');
  }
  function make(z){
   // On detail-heavy foregrounds preserve the etched lines. Far planes
   // need fewer samples because they are viewed through the foreground.
   const printFront=mono&&source?.extract&&z>=1;
   const resample=sampling<1.5&&!printFront;
   const sample=icon?.5:resample?Math.min(1.5,sampling*[.68,.86,source?.extract?1.45:1][z]):1.5;
   layer=z;const c=source?.extract?new OffscreenCanvas(1,1):document.createElement('canvas');
   c.width=Math.round(1260*sample);c.height=Math.round(560*sample);
   g=c.getContext('2d',etch&&resample?{willReadFrequently:true}:undefined);
   g.scale(c.width/1260,c.height/560);g.translate(86,40);g.lineJoin='round';
   if(spec.style)newPlate();else if(missionSite)mission();else if(layer===0)far();else if(snow)nbis();else if(rock)levski();else if(orbit)checkmate();else teasa();
   if(!etch)return c;
   const plate=etch(c,[.67,1,1.42][z],1580,resample);
   if(printFront&&z===1&&sampling<1.25){
    const mid=new OffscreenCanvas(Math.round(1260*sampling),Math.round(560*sampling));
    mid.getContext('2d').drawImage(plate,0,0,mid.width,mid.height);return mid
   }
   return plate
  }
  if(icon){
   const stamp=document.createElement('canvas');stamp.width=514;stamp.height=280;
   const ctx=stamp.getContext('2d'),offset=257-(spec.pin[0]+86)/2;
   ctx.filter=mono?'brightness(1.35)':'brightness(1.62) saturate(1.15)';
   for(const n of (key==='people'?[1,2]:[2]))ctx.drawImage(make(n),offset,0);
   return stamp
  }
  const planes=source?.planes||[0,1,2].map(make);g=null;
  if(source?.extract)return {planes,lights};
  function paint(g,w,h,yaw,up,dolly,t,ph){
   const sky=mono?['#100c08','#382810','#140e07']:spec.sky;
   const base=g.createLinearGradient(0,0,0,h);base.addColorStop(0,sky[0]);base.addColorStop(.46,sky[1]);base.addColorStop(1,sky[2]);
   g.fillStyle=base;g.fillRect(0,0,w,h);
   let result;
   for(let i=0;i<3;i++){
    const grounded=rock||snow||spec.style==='land';
    // Keep the full mouth and pad lights in the wide status strip. Only
    // constrain the subject plane. Background strata still fill the card.
    const specimen=i===2&&(rock||key==='hex'),z=[4.8,2.3,1.12][i];
    const basis=specimen?Math.min(w/(rock?1070:960),h/(rock?392:418)):Math.max(w/1088,h/480);
    const s=(1-dolly*(grounded?.17:1)/z)*basis;
    const x=specimen?w*.66-(rock?690:678)*s-yaw*w*.59/z:w*.62-1088*.62*s-yaw*w/z;
    const y=specimen?h*.50-(rock?228:216)*s-up*h*.42/z:h*.54-480*.54*s-up*h/z;
    const am=i===0?.81:i===1?.9:1;
    const u1=grounded?1:Math.min(1,Math.max(0, t*1.9-i*.255));
    g.globalAlpha=am*u1*u1*(3-2*u1);
    g.drawImage(planes[i],x-86*s,y-40*s,1260*s,560*s);
    for(let j=0;j<lights.length;j++){
     const [a,b,l,c]=lights[j];if(l!==i)continue;
     g.globalAlpha=u1*(.41+.29*Math.sin(ph*5+1.2*j));
     glow(x+a*s,y+b*s,7*s,7*s,mono?signal:c,g)
    }
    if(i===2)result=[x+spec.pin[0]*s,y+spec.pin[1]*s];
   }
   if(shattered){
    g.save();g.translate(w*.61-yaw*w*.61,h*.44-up*h*.6);
    for(let i=0;i<56;i++){
     const f=i*2.39996,r=1+(i%5)**2*.37,s=w/1120;
     g.save();g.translate((155+((i*57)%358))*s*Math.cos(f+ph*.003)+s*Math.sin(f+ph*.31)*7,(87+((i*73)%207))*s*Math.sin(f)+s*8*Math.sin(f+ph*.18));
     g.rotate(f+ph*(.04+(i%3)*.023));g.scale(s,s);g.globalAlpha=i%3===0?.86:.6;g.fillStyle=i%3===0?wall:mid;g.fillRect(-r,-r*.22,r*2.2,r*.41);g.fillStyle=i%5?lit:signal;g.fillRect(-r,-r*.22,1.6*r,.68);g.restore()
    }
    g.restore()
   }
   g.globalAlpha=1;
   return result
  }
  return {paint,pixels:planes.reduce((area,p)=>area+p.width*p.height,0)}
 }
 const icons=new Map();
 function icon(key,mono=false){
  if(key==='qvx'&&typeof SLStrikeDirector!=='undefined'&&typeof SLStrikeDirector.icon==='function'){
   const label=key+':'+mono;
   if(!icons.has(label))icons.set(label,SLStrikeDirector.icon(mono));
   return icons.get(label)
  }
  if(!['levski','checkmate','orbituary','ruin','people','breaker','dream','seraphim','hex','tressler','everus','baijini','kareah','jericho','gundo'].includes(key))return null;
  const tag=key+':'+mono;
  if(!icons.has(tag))icons.set(tag,build(key,mono,null,null,true));
  return icons.get(tag)
 }
 // A paint-only LOD for the chart. Keep the silhouette, pads and hangar
 // lights readable at 20–90 px. The same station keys still open the plates.
 function marker(key,mono=false){
  if(key!=='levski'&&key!=='hex')return icon(key,mono);
  const tag='orbit:'+key+':'+mono;
  if(icons.has(tag))return icons.get(tag);
  const c=document.createElement('canvas');c.width=256;c.height=140;
  const g=c.getContext('2d');g.lineJoin='round';
  const [black,base,shadow,light,blue,rim,amber,red]=mono?
   ['#100c06','#4e361d','#261812','#ac7b32','#ffcb69','#fff0bb','#ffe99e','#ffb638']:
   ['#030911','#36566c','#152738','#6594ad','#99d9ef','#ecfdff','#ffd27a','#ff7670'];
  const poly=(pts,fill,stroke,width=2)=>{
   g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
  };
  const line=(pts,col,w)=>poly(pts,null,col,w);
  const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  if(key==='hex'){
   poly([42,89,34,67,48,51,53,30,75,20,81,14,100,17,119,4,133,12,162,4,180,15,194,13,212,22,227,49,217,59,225,78,212,103,176,119,146,113,127,127,99,118,55,118],shadow,light,3);
   poly([43,67,60,33,113,11,136,19,70,51,58,80],base);
   poly([55,41,76,22,117,16,82,30,62,48],light);
   poly([168,6,197,16,222,42,200,24,192,48],base);
   poly([215,46,212,87,194,102,203,72],base);
   g.save();g.transform(1,-.11,.04,1,79,33);
   box(-5,-3,124,88,black);
   for(let x of [1,41,81])for(let y of [0,28,56]){
    const u=x+32;
    line([x,y+20,x,y+4,x+4,y,u-4,y,u,y+5,u,y+20],blue,2.7);
    box(x+4,y+4,24,15,base);
    for(const d of [8,17,24])box(x+d,y+5,2.4,13,amber);
    line([x+8,y+22,u-8,y+22],red,2.5);
   }
   for(const x of [0,40,80,119])line([x,69,x-6,87],light,4);
   g.restore();
   line([11,84,82,83],red,3);line([57,85,57,66],red,4);
   for(const [x,y] of [[46,89],[77,102],[111,117]]){
    poly([x,y,x+38,y,x+20,y+14,x-20,y+14],base,light);
    line([x-19,y+15,x+18,y+15],red,4.5);
    line([x-8,y+12,x+5,y+12],rim,2.9);
   }
  }else{
   poly([10,98,35,78,48,73,52,48,77,43,87,29,111,39,125,16,162,28,179,12,214,23,210,45,236,57,218,81,204,80,177,112,147,101,130,125,95,115,80,103,37,125],base,light,2.3);
   poly([15,103,48,70,64,80,83,55,74,94,104,115,78,105,41,121],shadow);
   poly([93,36,113,42,136,19,108,66],light);
   poly([164,96,176,49,197,61,213,48,206,71,216,77,177,108],shadow);
   const arc=(r,col,w)=>{g.beginPath();g.ellipse(126,67,r,.69*r,0,0,tau);g.lineWidth=w;g.strokeStyle=col;g.stroke()};
   arc(53,black,9);arc(52,light,3.4);
   g.beginPath();g.ellipse(126,67,43,30,0,0,tau);g.fillStyle=black;g.fill();
   arc(43,blue,3.8);
   for(const [a,b] of [[.15,.55],[.76,1.05],[1.91,2.44],[3.37,4.29],[5.17,5.81]]){
    g.beginPath();g.ellipse(126,67,48,33,0,a,b);g.lineWidth=4;g.strokeStyle=amber;g.stroke()
   }
   for(const [x,y,xx,yy,w]of [[6,130,91,83,13],[155,54,243,9,10],[143,100,162,135,6]]){
    line([x,y,xx,yy],black,w+6);line([x,y,xx,yy],light,w);
    line([x,y,xx,yy],shadow,w*.47);line([x,y-2,xx,yy-2],amber,2.2)
   }
   for(const [x,y,h] of [[58,77,34],[72,65,55],[83,67,23],[186,67,42],[202,52,24]]){
    box(x,y-h,7,h,shadow);box(x,y-h,2.5,h,blue);box(x-1,y-h-1,6,4,amber)
   }
   line([36,56,72,9,84,45],blue,1.7);line([48,86,72,9,126,35],light,1.6);
  }
  icons.set(tag,c);return c
 }
 // Dark, irregular lobes and a side-lit shoulder seen on the Delamar
 // approach. A single generated relief is shared by the chart and card.
 // This depicts the body, not a measured surface or a landing position.
 function asteroid(mono=false){
  const tag='delamar:'+mono;
  if(icons.has(tag))return icons.get(tag);
  const n=320,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const g=canvas.getContext('2d'),img=g.createImageData(n,n),rgba=img.data;
  const heights=new Float32Array(n*n),chips=new Float32Array(n*n);
  let seed=2493;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
  // Coherent fracture ridges. Heights, lighting and all microgeometry stay
  // fixed between frames. Only the camera and the locator move.
  for(let span=64;span>=2;span/=2){
   const side=Math.ceil(n*1.5/span)+3;
   const grid=Float32Array.from({length:side*side},random);
   const angle=span*.41,cs=Math.cos(angle)/span,sn=Math.sin(angle)/span;
   const center=side*.5,strength=Math.pow(span/n,.72);
   for(let j=0;j<n;j++){
    let x=center-cs*n*.5-sn*(j-.5*n),y=center-sn*n*.5+cs*(j-.5*n);
    for(let i=0;i<n;i++,x+=cs,y+=sn){
     const m=Math.floor(y)*side+Math.floor(x),a=x%1,b=y%1;
     const s=(1-a)*grid[m]+a*grid[m+1],d=(1-a)*grid[m+side]+a*grid[m+side+1];
     const f=s*(1-b)+d*b;
     chips[j*n+i]+=(.21-Math.abs(f)+.52*f)*strength
    }
   }
  }
  const lobe=(x,y,rx,ry)=>1-(x/rx)**2-(y/ry)**2;
  for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
   const k=j*n+i,x=2*i/n-1,y=2*j/n-1;
   const seam=1.2*chips[k],a=lobe(x+.07,y+.066,.82,.9)+seam;
   const b=lobe(x+.124,y-.288,.577,.62)+seam,c=lobe(x-.057,y+.38,.571,.54)+seam;
   const d=lobe(x+.533,y+.15,.327,.465)+seam,e=lobe(x-.555,y+.06,.31,.34)+seam;
   const ridge=Math.min(.95-x-y,.893+.8*x+.71*y,.856+.81*x-.92*y);
   const f=Math.min(ridge*1.8+seam,Math.max(a*.67,b*.73,c*.57,d*.36,e*.41));
   if(f<=0)continue;
   heights[k]=.69*Math.sqrt(f)+chips[k]*.91+random()*.008
  }
  for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
   const k=j*n+i,z=heights[k];if(z<=0)continue;
   const a=(heights[k-1]-heights[k+1])*n*.19,b=(heights[k-n]-heights[k+n])*n*.19;
   const facing=(a*.65-b*.57+.24)/Math.sqrt(a*a+b*b+1);
   const x=2*i/n-1,y=2*j/n-1,exposure=Math.max(.09,.42+.59*x-.57*y);
   const diff=Math.max(0,exposure*facing+.17*chips[k]);
   const drop=heights[k-1]===0||heights[k+1]===0||heights[k-n]===0||heights[k+n]===0;
   const glint=drop?.51:Math.max(0,1-z*4)*.33;
   const value=Math.min(1,.035+diff*.88+glint+Math.abs(chips[k])*.26);
   const l=mono?Math.round(value*11)/11:value;
   rgba[k*4]=(mono?20:7)+l*(mono?234:148);
   rgba[k*4+1]=(mono?14:16)+l*(mono?176:192);
   rgba[k*4+2]=(mono?6:26)+l*(mono?84:222);
   rgba[k*4+3]=255
  }
  g.putImageData(img,0,0);
  icons.set(tag,canvas);return canvas
 }
 // Local Delamar view. Keep the little static chart stamp for a sector
 // overview. The close-up is a closed 3D surface, not a spinning bitmap.
 // Body-space relief, changing light and the locator share one depth buffer.
 // The historic silhouette and side lighting are intentional. This is still
 // an illustrative shape and pin, never a claim about a surveyed landing site.
 let delamarMesh=null;
 function sculptDelamar(){
  const nx=192,ny=108,length=nx*(ny+1);
  const x=new Float32Array(length),y=new Float32Array(length),z=new Float32Array(length);
  const a=new Float32Array(length),b=new Float32Array(length),c=new Float32Array(length);
  const chips=new Float32Array(length);
  let seed=2493;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5};
  // Periodic, ridged terrain. Join column 191 to column 0 without seams.
  for(let layer=0;layer<6;layer++){
   const cols=6<<layer,rows=4<<layer,w=Math.pow(1/cols,.73);
   const grid=Float32Array.from({length:(rows+1)*cols},random);
   for(let j=1;j<ny;j++){
    const v=rows*j/ny,lo=Math.floor(v)*cols,t=v%1;
    for(let i=0;i<nx;i++){
     const u=cols*i/nx+v*.311,ix=Math.floor(u)%cols,ix1=(ix+1)%cols,s=u%1;
     const e=grid[lo+ix]*(1-s)+grid[lo+ix1]*s;
     const f=grid[lo+cols+ix]*(1-s)+grid[lo+cols+ix1]*s;
     const h=e*(1-t)+f*t;
     chips[j*nx+i]+=(.215-Math.abs(h)+.50*h)*w
    }
   }
  }
  const sq=q=>q*q;
  const lobe=(x,y,z,rx,ry,rz)=>1-sq(x/rx)-sq(y/ry)-sq(z/rz);
  function solid(x,y,z){
   const hi=lobe(x+.07,y+.066,z,.82,.9,.595);
   const lo=lobe(x+.124,y-.288,z-.02,.577,.62,.536);
   const head=lobe(x-.057,y+.38,z+.057,.571,.54,.473);
   const west=lobe(x+.533,y+.15,z+.082,.327,.465,.42);
   const east=lobe(x-.555,y+.06,z-.04,.31,.34,.44);
   const ridge=Math.min(.95-x-y,.893+.8*x+.71*y,.856+.81*x-.92*y);
   return ridge>.011&&Math.max(hi,lo,head,west,east)>0
  }
  for(let j=0;j<=ny;j++){
   const v=Math.PI*(j/ny-.5),cy=Math.cos(v),sy=Math.sin(v);
   for(let i=0;i<nx;i++){
    const k=j*nx+i,u=2*Math.PI*(i/nx-.5),xx=Math.sin(u)*cy,zz=Math.cos(u)*cy;
    let lo=.2,hi=1.25;
    for(let step=0;step<10;step++){
     const m=(lo+hi)*.5;
     if(solid(xx*m,sy*m,zz*m))lo=m;else hi=m
    }
    const grain=(chips[k]+random()*.011)*Math.min(1,cy*4);
    const radius=lo+.83*grain;
    x[k]=xx*radius;y[k]=sy*radius;z[k]=zz*radius
   }
  }
  for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++){
   const k=j*nx+i;
   if(j===0||j===ny){b[k]=j===0?-1:1;continue}
   const left=k+(i===0?nx-1:-1),right=k+(i===nx-1?1-nx:1);
   const u=x[right]-x[left],v=y[right]-y[left],w=z[right]-z[left];
   const p=x[k+nx]-x[k-nx],q=y[k+nx]-y[k-nx],r=z[k+nx]-z[k-nx];
   const l=v*r-w*q,m=w*p-u*r,n=u*q-v*p;
   const norm=1/(Math.sqrt(l*l+m*m+n*n)||1);
   a[k]=l*norm;b[k]=m*norm;c[k]=n*norm
  }
  // Microscopic facets remain fixed in body space; filtering before shading
  // avoids sparkling or regenerating grains when the projected size changes.
  const res=3,stride=nx*res+1,h=ny*res,sz=stride*(h+1);
  const detail=new Float32Array(sz),field=new Float32Array(sz);
  for(const spacing of [10,5,2]){
   const tiles=Math.round(nx*res/spacing),rows=Math.ceil(h/spacing)+1,weight=spacing**.7;
   const grid=Float32Array.from({length:tiles*rows},random);
   for(let j=0;j<=h;j++){
    const v=j/spacing,lo=Math.floor(v)*tiles,t=v%1;
    for(let i=0;i<stride;i++){
     const u=tiles*i/(stride-1)+v*.25,ix=Math.floor(u)%tiles,ix1=(ix+1)%tiles,s=u%1;
     const e=grid[lo+ix]*(1-s)+grid[lo+ix1]*s;
     const f=grid[lo+tiles+ix]*(1-s)+grid[lo+tiles+ix1]*s;
     const d=e*(1-t)+f*t;
     field[j*stride+i]+=(.215-Math.abs(d)+.42*d)*weight
    }
   }
  }
  for(let j=1;j<h;j++)for(let i=0;i<stride;i++){
   const k=i+j*stride;
   const u=field[i?k-1:k+stride-2]-field[i===stride-1?k-stride+2:k+1],v=field[k-stride]-field[k+stride];
   detail[k]=Math.max(-1.15,Math.min(.80,(u*.65-v*.57)*.82+field[k]*.16))
  }
  return {nx,ny,length,x,y,z,a,b,c,chips,pin:30*nx+85,res,stride,detail}
 }
 function delamarSurface(amber=false,compact=false){
  const {nx,ny,length,x,y,z,a,b,c,chips,pin,res,stride,detail}=delamarMesh||(delamarMesh=sculptDelamar());
  const canvas=document.createElement('canvas'),side=compact?240:384,half=side*.5;
  canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),frame=ctx.createImageData(side,side),rgba=frame.data;
  const px=new Float32Array(length),py=new Float32Array(length),pz=new Float32Array(length);
  const level=new Float32Array(length),depth=new Float32Array(side*side),lit=new Uint8ClampedArray(side*side);
  const rgb=Array.from({length:256},(_,v)=>{
   const l=amber?Math.round(v/255*11)/11:v/255;
   return [(amber?20:7)+l*(amber?234:148),(amber?14:16)+l*(amber?176:192),(amber?6:26)+l*(amber?84:222)]
  });
  function face(i,j,k,origin,lower){
   const ix=px[i],iy=py[i],u=px[j]-ix,v=py[j]-iy,q=px[k]-ix,r=py[k]-iy;
   const det=u*r-q*v;
   if(det<=.001)return;
   const left=Math.max(0,Math.ceil(Math.min(ix,px[j],px[k]))),right=Math.min(side-1,Math.floor(Math.max(ix,px[j],px[k])));
   const top=Math.max(0,Math.ceil(Math.min(iy,py[j],py[k]))),bottom=Math.min(side-1,Math.floor(Math.max(iy,py[j],py[k])));
   const iz=pz[i],ju=pz[j]-iz,ku=pz[k]-iz,li=level[i],jl=level[j]-li,kl=level[k]-li,inv=1/det;
   for(let row=top;row<=bottom;row++){
    let s=(left-ix)*r-(row-iy)*q,t=(row-iy)*u-(left-ix)*v,id=row*side+left;
    for(let col=left;col<=right;col++,id++,s+=r,t-=v){
     if(s<-.00001||t<-.00001||s+t>det+.00001)continue;
     const h=iz+(s*ju+t*ku)*inv;
     if(h>depth[id]){
      depth[id]=h;
      const ix=Math.min(res-.00001,(lower?s+t:s)*inv*res),iy=Math.min(res-.00001,(lower?det-s:t)*inv*res);
      const ax=ix|0,ay=iy|0,index=origin+ax+ay*stride,fx=ix-ax,fy=iy-ay;
      const top=detail[index]*(1-fx)+detail[index+1]*fx;
      const low=detail[index+stride]*(1-fx)+detail[index+stride+1]*fx;
      const grain=top*(1-fy)+low*fy;
      const value=li+(s*jl+t*kl)*inv;
      lit[id]=Math.max(10,value*.89+(value*.88+12)*grain)
     }
    }
   }
  }
  let prevYaw=null,prevPitch=null,anchor=null;
  function render(yaw,pitch){
   if(prevYaw===yaw&&prevPitch===pitch)return anchor;
   prevYaw=yaw;prevPitch=pitch;
   const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
   for(let k=0;k<length;k++){
    const xx=x[k]*ca-z[k]*sa,zz=x[k]*sa+z[k]*ca;
    const yy=y[k]*cp+zz*sp,d=zz*cp-y[k]*sp;
    const f=half*.985*7.5/(7.5-d);
    px[k]=half+f*xx;py[k]=half+f*yy;pz[k]=d;
    const dx=a[k]*ca-c[k]*sa,dz=a[k]*sa+c[k]*ca;
    const dy=b[k]*cp+dz*sp,front=dz*cp-b[k]*sp;
    const facing=.65*dx-.57*dy+.24*front;
    const expo=Math.max(.09,.42+.59*xx-.57*yy);
    const diffuse=Math.max(0,expo*facing+.17*chips[k]);
    level[k]=255*(.036+diffuse*.88+Math.abs(chips[k])*.26)
   }
   depth.fill(-2);
   for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const right=k+(i===nx-1?1-nx:1);
    const origin=(j*stride+i)*res;
    face(k,right,k+nx,origin,false);face(k+nx,right,right+nx,origin,true)
   }
   for(let i=0,j=0;i<depth.length;i++,j+=4){
    if(depth[i]===-2){rgba[j+3]=0;continue}
    const edge=depth[i-1]===-2||depth[i+1]===-2||depth[i-side]===-2||depth[i+side]===-2;
    const color=rgb[edge?Math.min(255,lit[i]+98):lit[i]];
    rgba[j]=color[0];rgba[j+1]=color[1];rgba[j+2]=color[2];rgba[j+3]=255
   }
   ctx.putImageData(frame,0,0);
   const surface=depth[Math.round(py[pin])*side+Math.round(px[pin])];
   anchor={x:px[pin]/half-1,y:py[pin]/half-1,cover:Math.max(0,Math.min(1,(surface-pz[pin]-.055)*5))};
   return anchor
  }
  return {render,canvas}
 }
 return {build,icon,marker,asteroid,delamarSurface}
})();
