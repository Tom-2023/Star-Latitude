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
 function build(key,mono,palette){
  const laser=key==='olp',missionSite=laser||key==='onyx';
  const spec=specs[key];if(!spec)return null;
  const snow=key==='nbis',rock=key==='levski',orbit=key==='checkmate',rust=key==='teasa';
  const colours=mono?['#130f0b','#302619','#7b6240','#b99554','#ffcc78','#ffdfa9','#ffbe57']:
   snow?['#071722','#172e43','#38516a','#678795','#9ebaca','#e0eff0','#9ff6ff']:
   rust?['#121921','#222735','#47383a','#865e47','#bb8963','#f8cc96','#fae9a4']:
   orbit?['#0f151f','#261f26','#503128','#a34b28','#dc6530','#ffbb7d','#ffa657']:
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
    ridge(265,64,2);
    for(let i=0;i<2320;i++){
     const x=u()*1194,y=u()*218+260,h=u()**3*21+6;
     path([[x,y-h],[x+h*.17,y],[x-h*.13,y]],u()>.48?dk:mid);
     link([x,y-h],[x+h*.088,y-h*.54],lit,.7);
    }
    for(const [x,y,w,h] of [[400,285,60,182],[492,262,76,121],[971,266,71,78]]){
     tower(x,y,w,h);oval(x+w*.45,y-h,w*.93,9,mid,lit);oval(x+w*.45,y-h-4,w*.82,7,lit,top)
    }
    glow(672,228,564,87,'#dfedf6a2');return
   }
   // Cliff-top plate with a sheltered, stepped main hall and satellite watch towers.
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
  function make(z){
   layer=z;const c=document.createElement('canvas');c.width=1890;c.height=840;
   g=c.getContext('2d');g.scale(1.5,1.5);g.translate(86,40);g.lineJoin='round';
   if(missionSite)mission();else if(layer===0)far();else if(snow)nbis();else if(rock)levski();else if(orbit)checkmate();else teasa();
   return c
  }
  const planes=[0,1,2].map(make);
  function paint(g,w,h,yaw,up,dolly,t,ph){
   const sky=mono?['#100f0d','#483920','#060b10']:spec.sky;
   const base=g.createLinearGradient(0,0,0,h);base.addColorStop(0,sky[0]);base.addColorStop(.46,sky[1]);base.addColorStop(1,sky[2]);
   g.fillStyle=base;g.fillRect(0,0,w,h);
   let result;
   for(let i=0;i<3;i++){
    const z=[4.8,2.3,1.12][i],s=(1-dolly/z)*Math.max(w/1088,h/480);
    const x=w*.62-(1088*.62)*s-yaw*w/z,y=h*.54-480*.54*s-up*h/z;
    const am=i===0?.81:i===1?.9:1;
    const u1=Math.min(1,Math.max(0, t*1.9-i*.255));
    g.globalAlpha=am*u1*u1*(3-2*u1);
    g.drawImage(planes[i],x-86*s,y-40*s,1260*s,560*s);
    for(let j=0;j<lights.length;j++){
     const [a,b,l,c]=lights[j];if(l!==i)continue;
     g.globalAlpha=u1*(.41+.29*Math.sin(ph*5+1.2*j));
     glow(x+a*s,y+b*s,7*s,7*s,c,g)
    }
    if(i===2)result=[x+spec.pin[0]*s,y+spec.pin[1]*s];
   }
   g.globalAlpha=1;
   return result
  }
  return {paint}
 }
 return {build}
})();
