/* Star Latitude · Hathor / Align & Mine
 * Original procedural diagrams. Connections are illustrative, not bearings.
 * The narrator, timing, mining team and their positions are fictional.
 * See docs/REPLAY-HATHOR.md for the operational sources and limits.
 */
;(()=>{
'use strict'
const title=['哈索尔激光平台','Hathor orbital laser']
const speaker=['工程师 莱恩','Eng. Lane','#ffcb81']
const beats=[0,8,16,24,33,42,50,58,66,74,82]
const cues=[
 [0.545,3.62,"我叫莱恩　这束光的事归我管","Lane here. Lasers are my department."],
 [4.325,8.065,"拉亚利那边研究再生故障　偏偏断了料","Rayari's short on minerals for their regeneration research."],
 [8.155,11.915,"供货商要他们等几个月　这话谁去跟病人说","The supplier says months. Try telling a patient that."],
 [12.005,15.65,"所以我才翻出哈索尔这台老家伙　咱们自己挖","Hence this old Hathor rig. We'll dig our own."],
 [16.075,20.045,"就拿Lamina来说　地上三座站得认准同一个名字","For Lamina, all three ground stations must say Lamina."],
 [20.135,23.75,"蓝卡开维修库　进去打张红卡　好进安保室","Blue opens maintenance. Print red for security."],
 [24.085,27.64,"里头有三块校准板　一次只能插一块","Three alignment blades inside. One at a time."],
 [28.155,32.37,"等天线停稳再插下一块　急性子的去帮我盯着沙地","Wait for the dish to settle. Impatient? Watch the sand."],
 [33.035,36.81,"黄门后头那块电池　才是咱们来这儿要拿的","That battery behind the yellow door? That's our prize."],
 [37.185,41.26,"每站一块　三块都上了船　咱们再回轨道","One per station. Three aboard, then back to orbit."],
 [41.845,45.56,"上头也得找Lamina　电池槽就在停机坪边上","Lamina again. The sockets are right beside the pad."],
 [45.825,50.18,"装好电池　下楼看看控制室的两排灯","Fit the batteries. Check both rows of lights downstairs."],
 [50.285,54.03,"两排全绿才能预热　这时候还打不着","All green? Prime it. It won't fire yet."],
 [54.145,57.22,"记得拿走旁边那张卡　咱们只有一次机会","Grab the keycard. It's good for one shot."],
 [58.065,61.44,"真正的扳机在地上　认准亮着红灯的掩体","The trigger's on the ground. Red light by the bunker."],
 [62.165,66.19,"插好卡　问清楚落点还有没有人　有没有船","Slot the card. Get everyone clear, ships included."],
 [66.405,69.07,"等他们给了准信　这一炮就交给你了","On their all clear, the shot's yours."],
 [69.995,73.45,"光没熄就别过去　我还指望你帮忙搬矿呢","Wait till the beam quits. I need you hauling ore."],
 [74.205,77.1,"先扫一遍　看看底下到底藏了什么","Scan first. Let's see what's down there."],
 [78.285,80.86,"要是真找着了　这几个月咱们就给他们省下了","Find it, and we've saved them months."]
]
const sections=[
 ['哈索尔轨道激光','Hathor orbital laser','STANTON   /   ALIGN & MINE'],
 ['核对平台与地面站','Match the ground sites','DAYMAR   /   LAMINA'],
 ['领取两种门卡','Get your keycards','PAF   /   ACCESS'],
 ['分三次转动天线','Align the dish','PAF   /   ALIGNMENT'],
 ['把电池带上船','Load the batteries','PAF   /   GP-XP'],
 ['轨道平台送电','Power the platform','OLP   /   POWER'],
 ['预热并领取激活卡','Prime and collect the key','OLP   /   LOWER CONTROL'],
 ['沿红灯找到掩体','Find the red beacon','SURFACE   /   BUNKER'],
 ['清场后发射','Clear the impact zone','LASER   /   FIRE'],
 ['检查矿洞入口','Check the entrance','EXTRACTION   /   SURVEY']
]
function paint(d,k){
 const {g,alpha,path,rect,ring,dot,glow,text,brackets,chevrons,hud,vignette,camera,grid,gradient,panel,extrude,vector,actor,tag,target,heading,word,steady,P}=d
 const {limit,mix,ramp,fade,interp,rng,color,tau,C,S}=k
 const brass='#f9bd62',ice='#9be9ff',teal='#68efc5',red='#ff7460',cream='#fff1d6'
 const steel={edge:'#77bace',face:'#19384d',wall:'#081b28',roof:'#79cfde80',detail:6,weight:1.25}
 const gold={edge:'#f8bc69',face:'#654427',wall:'#2b211c',roof:'#f8c16b95',detail:6,weight:1.25}
 const pale={edge:'#c4e7f4',face:'#497892',wall:'#213f58',roof:'#c4e7f496',detail:4,weight:1}
 const rand=rng(557)
 const flecks=Array.from({length:120},()=>[rand(),rand(),rand(),rand()])
 const sites=[[-305,22],[41,176],[312,-57]]
 const names=['I','II','III']
 const polar=(x,y,r,a,z=0)=>[x+r*C(a),y+r*S(a),z]
 const polygon=(x,y,r,n=10,rot=0)=>Array.from({length:n},(_,i)=>polar(x,y,r,rot+tau*i/n))
 const soil=Array.from({length:20},(_,i)=>Array.from({length:65},(_,j)=>{
   const a=tau*j/64
   return polar(-115,-75,(45+i*35)*(1+.084*C(5*a)+.052*S(7*a+i*.33)+.064*C(3*a+i*.42)),a,-3)
 }))
 let W,H,portrait,R
 const cam=(x,y,scale,yaw,pitch,focus)=>camera([x*W,y*H],R*scale,yaw,pitch,focus)
 function local(pr,x,y,z=0,s=1,rot=0){
   const c=C(rot)*s,b=S(rot)*s
   return ([i,j,h=0])=>pr([x+i*c-j*b,y+i*b+j*c,z+h*s])
 }
 function box(pr,x,y,w,h,z,b,sty=steel,cut=6){return extrude(pr,panel(x-w/2,y-h/2,w,h,Math.min(w*.28,h*.28,cut)),z,b,sty)}
 function cylinder(pr,x,y,r,z,b,sty=steel,n=12){return extrude(pr,polygon(x,y,r,n,tau/(n*2)),z,b,sty)}
 function contour(pr,x,y,z,r,ink,weight=1,dash,a=0,b=tau,steps=48){
   path(Array.from({length:steps+1},(_,i)=>pr(polar(x,y,r,mix(a,b,i/steps),z))),ink,weight,'',false,dash)
 }
 function trace(pts,p,col=teal,w=2){
   const head=vector(pts,p,col,w)
   glow(head.xy[0],head.xy[1],11,col,.42)
   dot(head.xy[0],head.xy[1],3.7,P.text)
   return head
 }
 function team(pts,p,ink=teal){
   const head=trace(pts,p,ink,1.85)
   actor(head.xy,head.heading,true,.96,1,ink)
 }
 function note(a,zh,en,sub,sx,sy,ink,show=1){
   tag(a,word(zh,en),sub,sx*W-a[0],sy*H-a[1],ink,show,{size:portrait?26:22})
 }
 function terrain(pr){
   grid(pr,0,0,-9,980,105,'#80c9ee23')
   for(let i=0;i<soil.length;i++)path(soil[i].map(pr),i%4?'#79c4db26':'#79c4db47',i%4?.81:1.24)
   for(const [a,b,q,z] of flecks){
     const [x,y]=pr([(a-.5)*1110,(b-.5)*800,0])
     const l=2.4+q*2.7
     if(z<.17)path([[x,y-l],[x+l*.84,y+l],[x-l*.84,y+l]],'#84c4df76',.83,'',true)
     else rect(x,y,l*.72,1.35,'#8bcbe067')
   }
 }
 // An engineering section through the reflector. Each rib and feed leg
 // follows the same local dish axis as the moving paraboloid.
 function antenna(pr,lift=0,azimuth=0,full=false){
   cylinder(pr,0,0,30,0,13,steel)
   cylinder(pr,0,0,20,13,64,steel)
   cylinder(pr,0,0,23,46,53,gold)
   for(const x of [-1,1])box(pr,26*x,0,9,22,28,74,pale)
   const tilt=-.23-lift*.57,rt=local(pr,0,0,74,1,azimuth)
   const point=(x,y,z)=>rt([x,y*C(tilt)-z*S(tilt),z*C(tilt)+y*S(tilt)])
   const dish=(a,r)=>point(r*C(a),r*S(a),r*r*.004)
   const rim=Array.from({length:40},(_,i)=>dish(tau*i/40,66))
   path(rim,'#cdf2fd',1.4,'#173449f4',true)
   for(let j=1;j<=(full?5:3);j++)path(rim.map((_,i)=>dish(tau*i/40,66*j/(full?6:4))),'#7fcae7ad',.9,'',true)
   for(let i=0;i<(full?24:12);i++)path([0,12,30,48,66].map(r=>dish(i*tau/(full?24:12),r)),'#9cd3e3ba',.87)
   for(let i=0;i<3;i++)path([dish(i*tau/3,62),point(0,0,66)],brass,1.45)
   const tip=point(0,0,66)
   dot(tip[0],tip[1],full?5.4:3.1,brass)
   return tip
 }

 function battery(pr){
   box(pr,0,0,58,94,0,5,pale)
   box(pr,0,0,54,88,5,46,gold)
   for(let i=-1;i<=1;i++)box(pr,0,i*26,44,18,45,50,steel)
   for(let i of [-1,1]){
     box(pr,i*22,0,5,80,46,53,pale)
     box(pr,i*13,0,4,14,50,54,{...gold,face:brass})
   }
 }
 function platform(pr,on=0,load=0,close=false){
   // The upper deck shows two landing arms; power ports are grouped
   // into a functional diagram, with no claim about exact pad layout.
   cylinder(pr,0,0,26,-140,-110,gold)
   for(let i=0;i<6;i++){
     const p=local(pr,0,0,-120,1,i*tau/6)
     box(p,30,0,12,20,-12,72,steel,2)
   }
   cylinder(pr,0,0,46,-86,-54,pale)
   cylinder(pr,0,0,64,-62,-34,steel)
   cylinder(pr,0,0,74,-50,-39,gold)
   cylinder(pr,0,0,71,-37,6,steel)
   for(const j of [-1,1]){
     const p=local(pr,0,0,0,1,j<0?tau/2:0)
     box(p,131,0,200,54,-30,-13,steel,8)
     box(p,173,0,149,100,-22,-12,pale,11)
     box(p,173,0,144,94,-12,-7,steel,9)
     path(panel(123,-38,103,76).map(([x,y])=>p([x,y,-5])),brass,1.66,'',true)
     contour(p,175,0,-5,25,'#bfe6ee',1.08)
     path([[165,-16],[165,16],[165,0],[185,0],[185,-16],[185,16]].map(([x,y])=>p([x,y,-5])),P.text,2.1)
     for(const s of [-1,1]){
       box(p,86,48*s,34,18,-36,16,steel)
       box(p,85,48*s,25,13,10,19,pale)
       box(p,228,50*s,26,9,-26,-7,gold)
       for(let k=0;k<7;k++)path([[114+18*k,s*44,-5],[121+18*k,s*44,-5]].map(p),brass,1.75)
       for(let k=0;k<4;k++)box(p,69+10*k,s*28,4,10,-29,-11,gold,1)
     }
   }
   for(const s of [-1,1]){
     box(pr,0,-77*s,46,54,-24,13,steel)
     box(pr,0,-84*s,37,34,13,21,pale)
     box(pr,0,-110*s,18,42,-13,12,gold)
     for(const x of [-16,16])path([[x,82*s,15],[x,82*s,47]].map(pr),ice,1)
   }
   cylinder(pr,0,0,49,3,26,steel,8)
   cylinder(pr,0,0,37,26,48,pale,8)
   cylinder(pr,0,0,31,48,56,steel,8)
   contour(pr,0,0,57,24,on?teal:brass,2.1)
   if(!close)return
   const active=[]
   for(let i=0;i<3;i++){
     const a=[[-92,-22],[-92,19],[93,0]][i],b=local(pr,...a,-8,.37)
     box(b,0,0,78,100,-8,20,steel)
     const amount=ramp(load,i+.11,i+.84)
     if(load>i+.02)battery(local(b,0,0,mix(245,20,amount)))
     const pin=b([0,0,78]),c=amount>=1?teal:brass
     if(amount>0&&amount<1)path([b([0,0,10]),b([0,0,278])],c,1.6,'',false,[7,6])
     active.push({pin,c,amount})
   }
   for(const {pin,c,amount} of active){
     if(amount>0&&amount<1)target(pin,17,c)
     else{glow(pin[0],pin[1],18,c,.38);dot(pin[0],pin[1],4,c)}
   }
 }
 // The diagram uses a stable topological layout. All distances and the
 // speed of the camera, lever, antenna and beam are illustrative.
 function orbit(t){
   const z=R*(1+.055*ramp(t,.2,6.85)),x=W*.47,y=H*(portrait?.437:.394)
   const pr=camera([x,y],z,-.46+.052*d.clock,.53)
   const a=pr([0,0,-140])
   const y0=H*(portrait?.659:.778),h=Math.min(H*.122,W*.106)
   for(let i=0;i<7;i++){
     const points=Array.from({length:71},(_,j)=>[W*j/70,y0-h*(1-(j/35-1)**2)+i*4])
     if(i===0)path([...points,[W,H],[0,H]],'',0,gradient(0,y0-h,0,H,[[0,'#774230c5'],[.36,'#432c2366'],[1,'#11263300']]),true)
     path(points,color('#ffd39e',.72-.10*i),i===0?2:1)
   }
   for(let i=0;i<4;i++)ring(x,y,256*z+16*i,color(ice,.20+.05*i),i===3?1.5:1,.12+d.clock*.09,4.67+d.clock*.09,(256+16*i)*z*.51,-.21)
   const beam=ramp(t,3.12,4.03),foot=[x,y0-h*.94]
   alpha(beam,()=>{
     path([a,foot],brass,2,'',false,[5,9])
     target(foot,18,brass)
     note(foot,'地面发射','Fire on site','ACTIVATION BUNKER',.62,portrait?.69:.738,brass,beam)
   })
   platform(pr)
   note(pr([196,-9,-7]),'轨道预热','Prime in orbit','OLP   /   STANDBY',.698,portrait?.255:.23,ice,ramp(t,1.24,2.25))
   alpha(ramp(t,.3,1.1),()=>{
     text('01   /   DAYMAR',W*.072,H*.705,portrait?18:16,cream,'left',W*.245,560,true)
     text('LAMINA   ·   ATTRITUS',W*.072,H*.747,portrait?21:19,brass,'left',W*.30,650,true)
     text('02   /   ABERDEEN',W*.072,H*.777,portrait?18:16,cream,'left',W*.245,560,true)
     text('RUPTURA   ·   VIVERE',W*.072,H*.813,portrait?21:19,brass,'left',W*.30,650,true)
   })
 }
 function complex(t){
   const z=ramp(t,5.43,8.7),pr=cam(.5,.515,1+z*.68,-.115+.143*z,.75+.20*z,[-257*z,0,86*(1-z)])
   terrain(pr)
   const hub=pr([0,0,281])
   platform(local(pr,0,0,281,.43))
   const layer=1-ramp(t,5.6,7.5)
   alpha(layer,()=>note(hub,'同名平台','Same prefix','LAMINA   /   OLP',.665,.255,ice,ramp(t,0,.66)))
   for(let i=0;i<3;i++){
     const [x,y]=sites[i],a=pr([x,y,14]),p=ramp(t,.65+i*.89,1.56+i*.89)
     contour(pr,x,y,0,76,color(ice,.41),1,[4,5])
     box(pr,x,y,91,73,0,14,steel)
     const tip=antenna(local(pr,x,y,14,.51),.59,-.45)
     alpha(layer,()=>{
       if(p>0)trace([hub,tip],p,ice,1.5)
       target(a,21,teal,i)
       const tx=limit(a[0],W*.18,W*.82),ty=a[1]+53
       text('LAMINA  PAF-'+names[i],tx,ty,portrait?25:21,p>.98?teal:ice,'center',W*.28,700,true)
       text(String(i+1).padStart(2,'0')+' / 03',tx,ty+26,16,P.sub,'center',115,500,true)
     })
   }
   alpha(ramp(t,5.2,6.54),()=>brackets(W*.5-132,H*.52-92,264,184,23,brass,1.8))
 }
 function chip(x,y,c,stamp,s){
   g.save();g.translate(x,y);g.scale(s,s)
   path(panel(-71,-42,142,84,6),c,1.65,'#0a1b2bf9',true)
   path(panel(-66,-37,132,74,4),color(c,.56),.86,color(c,.15),true)
   rect(-63,-35,127,12,color(c,.53))
   text(stamp,-59,-4,13,c,'left',114,700,true)
   for(let j=0;j<13;j++)rect(-57+6*j,13,1+j%3,13,c)
   chevrons(34,22,3,c,6,5,7)
   g.restore()
 }
 function keycards(t){
   const z=ramp(t,4.35,6.4),pr=cam(.493,.49,1.02+.12*z,.115-.29*z,.85,[-84+143*z,0,32])
   terrain(pr)
   const shed=[-320,52],garage=[-97,-76],dish=[137,38]
   for(const [a,b] of [[shed,garage],[garage,dish]])path([a,b].map(pr),'#a3eff52b',19)
   box(pr,...shed,88,100,1,31)
   for(let i=-1;i<=1;i++)box(pr,shed[0]+i*23,shed[1],14,78,31,39,pale)
   box(pr,...garage,166,106,0,64)
   for(const x of [-139,-55])box(pr,x,-21,74,8,1,51,{...steel,face:P.blue,wall:'#285379'})
   for(const x of [-141,-101,-61])box(pr,x,-76,27,53,65,72,pale)
   box(pr,...dish,189,165,0,41,steel)
   antenna(local(pr,...dish,42,.93),.26,-.43)
   for(let i=0;i<3;i++){
     const x=70+i*64
     box(pr,x,121,45,15,0,34,{...steel,edge:red,face:'#853428',wall:'#4e211c'})
     if(t>4.5)dot(...pr([x,131,23]).slice(0,2),3,red)
   }
   const a=pr([...shed,41]),b=pr([-97,-17,27]),c=pr([134,133,31])
   note(a,'外围小楼','Outbuildings','01 / MAINTENANCE',.335,.271,P.blue,ramp(t,-.21,.59))
   note(b,'维修库','Maintenance','02 / CARD PRINTER',.526,.247,ice,ramp(t,1.95,2.77))
   note(c,'天线下的安保室','Security rooms','03 / ACCESS',.716,.671,red,ramp(t,4.62,5.58))
   const walk=[pr([-312,130]),pr([-217,67]),pr([-210,15]),pr([-100,14]),pr([28,144]),pr([129,148])]
   team(walk,t<4?.5*ramp(t,.6,3.39):.5+.5*ramp(t,4.4,7.31))
   alpha(fade(t,.48,4.58,.48),()=>chip(W*.265,H*.75,P.blue,'PAF / MAINT',(portrait?1.21:1)*R))
   alpha(ramp(t,4.15,4.93),()=>chip(W*.265,H*.75,red,'PAF / SECURITY',(portrait?1.21:1)*R))
 }

 function alignment(t){
   const slides=[.6,3.1,5.6].map(a=>ramp(t,a,a+.66))
   const motion=[1.28,3.78,6.28].map(a=>ramp(t,a,a+1.57))
   const progress=motion.reduce((a,b)=>a+b,0)/3
   const yaw=-.35+.23*progress,pr=cam(portrait?.452:.456,portrait?.496:.47,1.35,yaw,.72,[0,0,88])
   terrain(pr)
   box(pr,0,0,216,172,-3,44)
   for(let j=-1;j<2;j++)box(pr,j*58,50,43,40,44,48,pale)
   const a=antenna(local(pr,0,-19,44,1.22),progress,-.52+1.63*progress,true)
   const b=pr([46,-305,276])
   path([a,interp(a,b,.54+.46*progress)],progress===1?teal:ice,1.66,'',false,[5,7])
   const active=motion.some(x=>x>.001&&x<.997)
   note(a,active?'等待天线停稳':progress===1?'校准完成':'校准控制台',active?'Wait for stop':progress===1?'Aligned':'Alignment',
      progress===1?'03 / 03   READY':active?'IN MOTION':'ONE BLADE AT A TIME',.677,.284,active?brass:teal,1)
   // Enlarged, deliberately nonfunctional blade sockets.
   const x=W*(portrait?.556:.60),y=H*(portrait?.672:.686),s=R*(portrait?.94:1.12)
   path([pr([85,74,46]),[x-58*s,y-38*s],[x-58*s,y]],'#84cfe6b5',1.23,'',false,[6,5])
   g.save();g.translate(x,y);g.scale(s,s)
   path(panel(-152,-36,304,106,8),ice,1,'#06141cf9',true)
   for(let i=0;i<3;i++){
     const x=(i-1)*92,z=64*(1-slides[i]),c=motion[i]===1?teal:brass
     rect(x-29,-17,58,43,'#01090e')
     rect(x-28,-18,56,2,c)
     path(panel(x-23,-40-z,46,60,5),ice,1,'#23556b',true)
     for(let j=0;j<6;j++)rect(x-16+6*j,1-z,3,13,brass)
     text('0'+(i+1),x,-21-z,17,P.text,'center',0,700,true)
     rect(x-18,38,36,6,slides[i]===1?c:'#3f5362')
     if(motion[i]>.001&&motion[i]<1)rect(x-18,38,36*motion[i],6,teal)
   }
   g.restore()
   alpha(ramp(t,4.27,5.57),()=>{
     const a=pr([-167,108,1])
     for(let i=0;i<3;i++)actor(pr([-167-i*11,108-i*17,3]),-.47,false,.8,1+i,red)
     note(a,'留人望风','Keep watch','JUVENILE VALAKKAR',.236,.686,red)
   })
 }
 function hauling(t){
   const pr=cam(.49,.482,1.01,.06-.25*ramp(t,.31,4.71),.94,[0,0,35])
   const k=ramp(t,.27,1.88)
   terrain(pr)
   box(pr,-206,-58,213,135,0,112)
   box(pr,-206,-58,195,118,111,122,pale)
   for(let j=-1;j<2;j++)box(pr,-206+j*47,-58,36,94,122,126)
   for(let y of [8,12])box(pr,-206,y,180,7,0,100,{...steel,wall:'#02101c'})
   for(let i=0;i<6;i++)box(pr,-206,18,179,8,1+i*15+k*92,15+i*15+k*92,gold,1)
   const ship=local(pr,213,1,0,1,.06)
   box(ship,0,-54,228,190,12,28,pale)
   for(let i=-1;i<=1;i++)box(ship,i*71,-55,66,175,28,32,steel)
   for(let i of [-1,1])box(ship,112*i,-55,11,184,28,61,steel)
   const cargo=[[-206,-22,0],[-206,122,12],[-2,122,60],[129,121,66],[145,-46,33]]
   const load=ramp(t,1.46,4.45)
   const pts=cargo.map(pr)
   const step=limit(load*4,0,3.99999),i=Math.floor(step)
   const b=interp(cargo[i],cargo[i+1],step-i)
   trace(pts,load,brass)
   battery(local(pr,...b,1.03))
   const count=[1,ramp(t,4.81,5.58),ramp(t,6.07,6.85)]
   for(let i=1;i<3;i++)if(count[i]>0)battery(local(pr,145+i*71,-46,33+135*(1-count[i]),1.03))
   note(pr([-250,15,99]),'电池车库','Battery garage','YELLOW DOOR',.335,.235,brass,1)
   note(pr([305,-135,35]),'船上货网','Cargo grid','GP-XP   /   INDUSTRIAL',.727,.292,ice,1)
   const tip=pr([b[0],b[1],b[2]+45])
   alpha(fade(t,1.33,4.66),()=>{
     const p=pr([0,226,85])
     path([p,tip],'#89f0ff26',12)
     path([p,tip],ice,1.76)
     glow(tip[0],tip[1],31,ice,.53);target(tip,21,ice)
   })
   alpha(ramp(t,4.24,5.24),()=>{
     for(let i=0;i<3;i++){
       const x=W*(.50+(i-1)*.202),y=H*.746,c=count[i]===1?teal:P.sub
       text('PAF-'+names[i],x,y,portrait?22:19,c,'center',W*.16,650,true)
       rect(x-W*.071,y+18,W*.142,4,'#29495b')
       rect(x-W*.071,y+18,W*.142*count[i],4,c)
     }
   })
 }
 function docking(t){
   const p=ramp(t,1.15,5.16),z=ramp(t,4.93,8.12),pr=cam(.492,.479,1.13+.15*p+.71*z,-.431+.435*p+.225*z,.57+.48*p,[0,0,24*z])
   for(let i=0;i<3;i++)contour(pr,0,0,-107,236+i*29,color(ice,.27-.066*i),1.15,[4,9])
   platform(pr,p===1,p*3,true)
   const a=pr([-213,43,-6]),b=pr([90,0,27]),c=pr([0,0,48])
   note(a,'两侧停机坪','Landing pads','LAMINA   /   OLP',.302,.717,P.sub,fade(t,.07,5.69))
   note(b,'电池槽','Power sockets','0'+[.28,.61,.946].filter(k=>p>=k).length+' / 03   GP-XP',.696,.292,p===1?teal:brass,fade(t,.47,5.72))
   const cut=ramp(t,5.82,6.67)
   alpha(cut,()=>{
     note(c,'主楼下层','Lower level','LASER CONTROL',.686,.36,teal)
     target(c,53,teal)
     const dest=pr([0,0,-63])
     trace([c,dest],ramp(t,6.11,7.66),teal)
   })
 }
 function prime(t){
   const x=W*.47,y=H*.478,s=R*(portrait?1:1.11)
   const p=ramp(t,3.86,4.34),z=ramp(t,4.62,6.58)
   const pr=cam(.47,.48,1.22,-.22+.14*p,.84,[0,0,57])
   grid(pr,0,0,-52,750,85,'#81c5e028')
   for(let i=0;i<3;i++)contour(pr,0,0,-58,225+45*i,'#86c1da3f',1,[11,4])
   g.save();g.translate(x,y);g.scale(s,s)
   path(panel(-281,-155,562,310,22),'#addced',1.3,'#0a1c28fa',true)
   path(panel(-260,-138,520,276,13),'#456d7e',1.05,'#0c2130',true)
   rect(-253,-75,500,1,'#75a8be70')
   text('OLP  /  LASER CONTROL',-225,-103,20,ice,'left',375,650,true)
   chevrons(178,-103,6,brass,7,7,10)
   for(let i=0;i<2;i++){
     const py=-33+48*i
     text(i?'GP-XP':'PAF',-216,py,21,P.text,'left',80,700,true)
     for(let n=0;n<3;n++){
       const b=n*52-113,l=ramp(t,.074+.477*n+.70*i,.43+.477*n+.70*i)
       path(panel(b-15,py-12,30,24,3),'#96cede89',1.11,'#0c1621',true)
       alpha(l,()=>{glow(b,py,27,teal,.22);rect(b-9,py-6,18,12,teal)})
     }
   }
   path(panel(-218,54,231,54,7),p===1?teal:brass,1.67,p===1?'#173e3a':'#402e1f',true)
   text(p===1?'PRIMED':'PRIME',-102,79+5*S(p*Math.PI),26,p===1?teal:brass,'center',151,700,true)
   rect(54,-55,175,142,'#06131e')
   rect(67,-23,149,7,'#486373')
   text('KEYCARD',141,-42,17,ice,'center',150,600,true)
   g.save();g.beginPath();g.rect(51,-16,185,193);g.clip()
   chip(141,-64+112*z,brass,'ACTIVATION',.95)
   g.restore();g.restore()
   const pt=(i,j)=>[x+i*s,y+j*s]
   note(pt(-42,16),'核对指示灯','Check both rows','PAF  +  GP-XP',.259,.263,teal,fade(t,.35,4.69))
   note(pt(-103,106),'预热','Prime','PRIME   /   OLP',.327,.752,brass,fade(t,2.1,5.79))
   note(pt(140,65),'别忘取卡','Take the key','LASER ACTIVATION',.699,.733,brass,ramp(t,4.41,5.42))
 }

 function impact(t){
   const load=ramp(t,1.56,3.77),safety=ramp(t,4.68,8.94),firing=ramp(t,9.55,9.95),cool=ramp(t,12.58,14.21),laser=firing*(1-cool)
   const pr=cam(.5,.501,1+.08*load-.13*firing,-.285+.45*ramp(t,-.4,15.88),1.1-.41*ramp(t,5.2,10.69),[0,0,82*firing])
   terrain(pr)
   const tower=local(pr,-276,66)
   box(tower,0,0,154,112,-4,41)
   box(tower,0,0,130,83,42,52,pale)
   box(tower,0,58,38,35,0,23,gold)
   box(tower,12,30,6,6,52,102,pale)
   const pin=tower([12,30,103]),blink=.84+.16*S(d.clock*5.8)
   glow(pin[0],pin[1],25,red,.56*blink)
   dot(pin[0],pin[1],6*blink,red)
   note(pin,'发射掩体','Activation bunker','RED BEACON',.315,.232,red,fade(t,.07,6.4))
   const area=local(pr,133,-25),hot=area([0,0,0]),a=hot[0],b=hot[1]
   for(let i=0;i<4;i++)contour(area,0,0,0,131+i*11,color(red,.59-.1*i),i===3?1.9:.91,i===3?[9,6]:undefined)
   for(let i=0;i<8;i++){
     const j=i*tau/8
     path([polar(0,0,128,j),polar(0,0,182,j)].map(area),red,1.31)
   }
   alpha(ramp(t,.68,1.89),()=>{
     path([tower([78,12,17]),area([-164,0,0])],brass,1.31,'',false,[8,7])
     target(hot,24,red)
     note(area([101,-88,0]),'落点','Impact','KEEP CLEAR',.712,.26,red,1-ramp(t,9.36,10.31))
   })
   alpha(fade(t,1.89,7.62),()=>{
     const x=W*.253,y=H*.687
     path([tower([0,63,20]),[x,y-39]],brass,1.41)
     const z=ramp(t,3.41,4.66),w=148*R
     chip(x,y-15*R-27*R*(1-z),brass,'ACTIVATION',.79*R)
     rect(x-w*.65,y-31*R,w*1.3,70*R,'#0b1c27')
     rect(x-w*.61,y-30*R,w*1.22,3,brass)
     text('FIRE',x,y,19,red,'center',96,680,true)
     if(z<1)rect(x-w*.56,y-26*R+58*R*z,w*1.12,58*R*(1-z),'#526e7d')
   })
   if(t>4.1&&t<10){
     const tracks=[[[56,49,0],[119,104,0],[78,223,0]],[[0,-55,35],[104,-178,54],[252,-208,101]]]
     alpha(fade(t,4.12,9.86),()=>{
       for(let i=0;i<tracks.length;i++)team(tracks[i].map(area),safety)
       note(area([0,166,0]),'确认全员撤出','Check all clear','CREW  +  SHIPS',.666,.738,teal,ramp(t,4.27,5.12))
     })
   }
   if(firing>0){
     const eye=area([0,0,360])
     if(cool>0)alpha(cool,()=>{
       cylinder(area,0,0,74,-11,1,{...steel,face:'#020812',edge:'#e98d4b'},19)
       for(let i=1;i<4;i++)contour(area,0,0,-5*i,69-i*10,color(brass,.8-i*.15),1.65)
     })
     alpha(laser,()=>{
       const l=interp(eye,hot,ramp(t,9.56,10.28))
       g.save();g.globalCompositeOperation='lighter'
       for(const [w,c] of [[81,'#ff673714'],[47,'#ff552329'],[25,'#ff6b3243'],[11,'#ff98579b'],[4.6,cream]])path([eye,l],c,w*R)
       glow(a,b,136*R,brass,.77*laser,72*R)
       const p=ramp(t,10.02,10.68)
       for(const [x,y,q,r] of flecks){
         const k=(x+d.clock*.69)%1
         const tip=area(polar(0,0,38+114*k,tau*y,69*q*S(k*Math.PI)))
         dot(tip[0],tip[1],(1-k)*r*2.81,color(cream,p))
       }
       g.restore()
     })
     note(eye,'激光作业中','Beam active','STAND CLEAR',.376,.29,brass,fade(t,9.75,13.95))
     note(area([65,0,3]),'光束已停','Beam off','CHECK ENTRY',.697,.667,teal,ramp(t,14.16,15.06))
   }
   if(t>6.48)alpha(ramp(t,6.5,7.8),()=>platform(local(area,0,0,386,.437)))
 }
 // Subsurface cutaway. This is a generic deposit diagram; material
 // markers are intentionally not tied to map coordinates or yields.
 function mining(t){
   const pr=cam(.495,.429,1.01+.08*ramp(t,1,7.9),-.13+.18*ramp(t,.03,7.71),.39,[0,0,-56])
   const cave=[[-415,9],[-99,8],[-85,-31],[-97,-88],[-156,-117],[-184,-168],[-218,-226],[-185,-257],[-138,-266],[-82,-246],[-33,-232],[27,-249],[86,-247],[147,-262],[198,-224],[191,-192],[165,-164],[146,-123],[91,-86],[80,-13],[97,5],[418,4]]
   const boundary=cave.map(([x,z])=>pr([x,0,z]))
   const under=[pr([411,0,-361]),pr([-411,0,-361])]
   path([...boundary,...under],'#7494ad84',1.15,gradient(0,H*.43,0,H*.85,[[0,'#3b3029b0'],[1,'#101e2a1c']]),true)
   for(let i=1;i<=12;i++)path(cave.map(([x,z])=>pr([x+Math.sign(x)*i*8,0,z-i*(z<-102?7:4)+S(x*.047+i*.56)*5])),color(brass,.287-.013*i),.88)
   path(boundary,brass,1.6)
   for(let i=0;i<5;i++)contour(pr,0,0,7-i*4,86+14*i,color(brass,.77-i*.082),1.11)
   const e=pr([-140,2,9])
   const steps=[[-354,32,11],[-210,29,11],[-104,5,11],[-35,0,-47],[0,0,-134],[-51,0,-212]].map(pr)
   team(steps,.414*ramp(t,.06,2.41)+.586*ramp(t,3.59,7.41))
   for(const p of [[185,25,6],[250,41,8],[210,-11,8]])actor(pr(p),Math.PI,false,.81,1,red)
   const lo=pr([-12,0,-168])
   alpha(ramp(t,1.73,2.67),()=>{
     const scan=steady?.75:((t-1.73)*.47)%1
     for(let i=0;i<2;i++){
       const k=(scan+.5*i)%1
       ring(lo[0],lo[1],(39+156*k)*R,color(teal,(1-k)*.28),1.3,0,tau,(24+115*k)*R)
     }
     for(let i=0;i<3;i++){
       const pt=pr([i*107-106,1,[-223,-206,-218][i]])
       for(let j=0;j<4;j++){
         const x=pt[0]+j*9-12,y=pt[1]+5*S(i+j)
         path([[x-6,y],[x-8,y-11],[x+1,y-17],[x+6,y-5],[x+3,y+4]],teal,1.04,'#2e806e',true)
       }
     }
   })
   note(e,'先看洞口','Check entrance','WATCH THE PERIMETER',.325,.225,ice,1-ramp(t,3.1,4.39))
   note(pr([198,12,3]),'留人警戒','Post a lookout','CONTACTS   /   SIM',.713,.281,red,fade(t,.47,4.38))
   note(pr([103,0,-224]),'先扫描 再选工具','Scan before mining','OREBIT   /   ROC   /   ATLS GEO',.734,.686,teal,ramp(t,3.99,4.77))
   alpha(ramp(t,4.07,5.48),()=>text('CARINITE     /     JACLIUM     /     SALDYNIUM',W*.5,H*.26,portrait?23:21,teal,'center',W*.83,620,true))
 }
 const pages=[orbit,complex,keycards,alignment,hauling,docking,prime,t=>impact(t),t=>impact(t+8),mining]
 return (t,size)=>{
   ;({W,H,portrait}=size)
   R=Math.min(W/(portrait?1024:1060),H/873)
   const index=limit(beats.findIndex(v=>v>t)-1,0,9)
   const i=t>=82?9:index,small=steady?.08:.53
   // Crossfade neighboring projections only around a cut. The bunker
   // and fire stages share one continuous camera and never dissolve.
   for(let j=0;j<10;j++){
     const last=j===9,now=t-beats[j]
     if(j===8)continue
     const start=j===0?1:ramp(t,beats[j]-small,beats[j]+small)
     const finish=last?1:1-ramp(t,beats[j===7?9:j+1]-small,beats[j===7?9:j+1]+small)
     if(start*finish>.001)alpha(start*finish,()=>pages[j](now))
   }
   vignette(.69);hud()
   const [cn,eng,smallLabel]=sections[i],opacity=(i===0?1:ramp(t,beats[i],beats[i]+.34))*(i===9?1:ramp(t,beats[i+1],beats[i+1]-.23))
   const head=steady?1:ramp(t,0,1.31)
   const titleCN=i===0?cn.slice(0,Math.ceil(head*cn.length)):cn
   const titleEN=i===0?eng.slice(0,Math.ceil(head*eng.length)):eng
   heading(String(i+1).padStart(2,'0'),titleCN,titleEN,smallLabel,opacity)
   const x=W*.947-d.rightGap
   text(word('工程示意   /   非实测','SCHEMATIC'),x,H*.083,portrait?19:17,'#a1c8cf','right',W*.277,570)
   for(let j=0;j<10;j++){
     const xx=x-(10-j)*(portrait?17:21),y=H*.083+18
     rect(xx,y,portrait?13:16,3,j<=i?brass:'#53738a91')
   }
 }
}
window.SLMissionFilm?.register('hathor',{title,beats,cues,speaker,paint,voice:'v5/hathor-voice.mp3'})
})()
