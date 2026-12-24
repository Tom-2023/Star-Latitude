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
  levski:{sky:['#061423','#203849','#09141d'],pin:[625,309],label:'LEVSKI'},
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
 function build(key,mono,palette,etch,icon=false){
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
  const lights=[];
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
  function levski(){
   // Oblique cut into an irregular excavated asteroid. Two broken arc roads do not form a ring station.
   const x=700,y=253;
   if(layer===1){
    for(let j=0;j<168;j++){
     const ox=u()*1190,oy=u()*580,r=20+u()**2*89,s=r*(.35+.6*u());
     path([[ox-r,oy+19],[ox-r*.5,oy-s],[ox+r*.52,oy-s*.83],[ox+r,oy+7],[ox+.21*r,oy+s]],u()>.5?dk:mid,black,2);
     path([[ox-r,oy+19],[ox-r*.5,oy-s],[ox-r*.14,oy-s*.37]],u()>.57?lit:wall);
     link([ox+r*.52,oy-s*.83],[ox+r*.72,oy+9],wall,1.4)
    }
    glow(x,y,338,214,'#020911f2');return
   }
   const pt=(r,a)=>[x+Math.cos(a)*r,y+Math.sin(a)*r*.7];
   for(let j=0;j<58;j++){
    const a=j/58*tau,b=(j+1.2)/58*tau,o=202+u()*73;
    path([pt(124,a),pt(129,b),pt(o,b),pt(o+24,a)],j%3?mid:dk,black,1.2);
    for(let i=0;i<14;i++){
     const r=132+i*6;
     link(pt(r,a),pt(r,b-.05*u()),u()>.48?wall:black,.83+i*.078)
    }
   }
   oval(x,y,132,93,dk,lit,3);oval(x,y,111,80,black,mid,6);
   for(let j=0;j<6;j++)oval(x,y+3*j,102-j*4,68-j*4,'#020d15','#18313f',1.2);
   for(let j=0;j<51;j++){
    const a=tau*j/51;
    link(pt(103,a),pt(125,a),wall,j%5===0?5:1);
    if(j%3===0)link(pt(110,a),pt(110,a+.046),signal,1.4)
   }
   for(const a of [-.72,2.39,1.19]){
    const j=pt(116,a),k=pt(494,a);
    link(j,k,black,29);link(j,k,wall,17);link(j,k,dk,13);link(j,k,signal,1);
    for(let u1=136;u1<446;u1+=26)link(pt(u1,a-12/u1),pt(u1,a+12/u1),lit,2);
   }
   for(const [a,n] of [[-.58,5],[2.58,5],[.26,3],[-2.02,4]]){
    const [u1,u2]=pt(205,a);
    for(let j=0;j<n;j++){
     const w=26+u()*33,h=7+u()*17;
     platform(u1-41+25*j,u2-17+j*4,w,h,14,wall,.16);
     if(j%2===0)tower(u1-36+25*j,u2-15+4*j,11,20+u()*25,true)
    }
   }
   for(const [a,r] of [[.82,154],[2.44,193],[2.55,152],[-1.12,196]]){
    const q=pt(r,a);platform(q[0],q[1],45,34,8,lit,.045);light(...q)
   }
   for(let j=0;j<10;j++){
    const a=u()*tau,r=295+u()*104,[u1,u2]=pt(r,a);tower(u1,u2,12,32,true)
   }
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
     const rows=key==='hex'?4:key==='people'?2:3;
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
     }else if(key==='hex')ring(x+30,y+72,147,27,-.16,6,25);
     else {truss(x+86,221,186,-77,12,8);hab(x+220,127,85,26,true)}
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
   layer=z;const c=document.createElement('canvas');c.width=icon?630:1890;c.height=icon?280:840;
   g=c.getContext('2d');g.scale(icon?.5:1.5,icon?.5:1.5);g.translate(86,40);g.lineJoin='round';
   if(spec.style)newPlate();else if(missionSite)mission();else if(layer===0)far();else if(snow)nbis();else if(rock)levski();else if(orbit)checkmate();else teasa();
   return etch?etch(c,[.67,1,1.42][z]):c
  }
  if(icon){
   const stamp=document.createElement('canvas');stamp.width=514;stamp.height=280;
   const ctx=stamp.getContext('2d'),offset=257-(spec.pin[0]+86)/2;
   ctx.filter=mono?'brightness(1.35)':'brightness(1.62) saturate(1.15)';
   for(const n of (key==='people'?[1,2]:[2]))ctx.drawImage(make(n),offset,0);
   return stamp
  }
  const planes=[0,1,2].map(make);
  function paint(g,w,h,yaw,up,dolly,t,ph){
   const sky=mono?['#100c08','#382810','#140e07']:spec.sky;
   const base=g.createLinearGradient(0,0,0,h);base.addColorStop(0,sky[0]);base.addColorStop(.46,sky[1]);base.addColorStop(1,sky[2]);
   g.fillStyle=base;g.fillRect(0,0,w,h);
   let result;
   for(let i=0;i<3;i++){
    const grounded=rock||snow||spec.style==='land';
    const z=[4.8,2.3,1.12][i],s=(1-dolly*(grounded?.17:1)/z)*Math.max(w/1088,h/480);
    const x=w*.62-(1088*.62)*s-yaw*w/z,y=h*.54-480*.54*s-up*h/z;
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
  return {paint}
 }
 const icons=new Map();
 function icon(key,mono=false){
  if(key==='qvx'&&typeof SLStrikeDirector!=='undefined'&&typeof SLStrikeDirector.icon==='function'){
   const label=key+':'+mono;
   if(!icons.has(label))icons.set(label,SLStrikeDirector.icon(mono));
   return icons.get(label)
  }
  if(!['checkmate','orbituary','ruin','people','breaker','dream','seraphim','hex','tressler','everus','baijini','kareah','jericho','gundo'].includes(key))return null;
  const tag=key+':'+mono;
  if(!icons.has(tag))icons.set(tag,build(key,mono,null,null,true));
  return icons.get(tag)
 }
 return {build,icon}
})();
