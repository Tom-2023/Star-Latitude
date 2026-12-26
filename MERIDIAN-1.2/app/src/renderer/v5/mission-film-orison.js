// Siege of Orison. Diagram of the current Northrock instance, with the
// historical date of the attack. No coordinates are represented as live data.
// Spatial evidence, what varies and what is schematic are in docs/MISSIONS-1226.md.
(() => {
'use strict'
const beats=[0,5.6,11.3,17.8,25.2,31.9,37.6,41.5,48.7,55.9,61.6,65.6,72.7,81.2,87.1,92.5]
const title=['奥里森之围','Siege of Orison']
const speaker=['沃德指挥官','Cmdr. Ward','#99eccb']
const cues=[
 [6.275,8.74,"要是平常  我会派一队战机送你们进去","Normally, I’d give you fighter cover."],
 [9.125,13.335,"今天不行  九尾把奥里森的防空接了过去","Today, I can’t. Nine Tails controls Orison’s guns."],
 [13.425,15.47,"咱们的船一露头就会挨打","They’d shoot our ships down."],
 [15.585,19.45,"所以得委屈各位了  坐一趟公共交通","Which means, for once... you’re taking public transit."],
 [19.835,22.54,"他们改了三处敌我识别信号","Three inverters are spoofing our ID."],
 [22.685,24.92,"得有人上去  把那三台转换器关掉","I need all three shut down."],
 [25.325,28.965,"医疗床我都标好了  腿断了就去治","Med beds are marked. Break a leg, get it fixed."],
 [29.055,30.74,"逞英雄的事往后放放","Heroics can wait."],
 [30.905,32.545,"索兰奇是第一站","First stop, Solanki."],
 [32.635,36.01,"凯特尔手上那张卡  能给十字军的战机打开一条路","Kettle’s keycard will give Crusader’s pilots a way in."],
 [36.175,38.322,"等他们接手空中  你们就能去找雷诺兹了","They’ll cover your move to Reynolds."],
 [39.085,41.265,"他的小队还守在哈特莫尔","That squad’s been holding Hartmoore,"],
 [41.355,43.25,"一直等着咱们过去换防","waiting for us to relieve them."],
 [43.945,46.34,"九尾倒是帮了个忙  在那儿停了艘铁甲","Nine Tails left us an Ironclad."],
 [46.685,48.85,"机甲就在货舱里","There’s power armor in the hold."],
 [49.095,52.53,"用它们过球场  尽量走两侧","Use them to cross the course. Stick to the edges."],
 [52.745,55.39,"中间那块草坪从哪栋楼都看得见","Every rooftop overlooks that green."],
 [55.535,57.86,"开尔文守着第二台","Kelvin guards the second inverter."],
 [58.535,60.86,"别在楼顶跟他耗  雷诺兹那边还等着你们呢","Keep it short. Reynolds needs you."],
 [61.735,63.205,"最后是行政中心","That leaves Admin."],
 [63.295,66.23,"门多把指挥所搬上了驳船","Mendo’s moved his command post onto a barge."],
 [66.405,68.09,"他手里有最后一张卡","He’s got the last key."],
 [68.245,71.95,"从右边的栈道进去  白门前还有两张医疗床","Right-hand walkway. Two more beds before the white hatch."],
 [72.065,73.69,"过了那道门就没这条件了","That’s your last stop."],
 [73.925,76.185,"进去以后  你们四个得先分好工","Inside, here’s how I’d split it."],
 [76.275,78.37,"三座反应堆  一人一座","One of you on each reactor."],
 [78.735,80.75,"留一个盯着门","Fourth man watches the door."],
 [81.095,84.62,"门多要保住那艘驳船  早晚得自己下来","If Mendo wants to keep that barge, he’ll have to come down."],
 [85.275,86.292,"你们犯不着上去找他","Let him."],
 [87.075,88.855,"雷诺兹问我能派多少人","Reynolds asked how many."],
 [88.945,90.69,"我报了你们的名字","I gave him your names."],
 [90.825,92.23,"他没再问","That was enough."]
]
function paint(d,k){
 const {g,alpha,path,line,rect,ring,dot,glow,text,ticks,brackets,chevrons,hud,vignette,camera,grid,gradient,panel,extrude,
   runner,vector,actor:unitIcon,tag:callout,target:cross,heading,word,en,steady,P}=d
 const {limit,ease,mix,ramp,fade,interp,rng,color,tau,C,S}=k
 const hue='#83d8ea',pearl='#d1eef0',gold='#ffc184',green=P.green,red=P.red
 let W,H,portrait,clock
 const oval=(x,y,a,b,n=16)=>Array.from({length:n},(_,i)=>[x+a*C(tau*i/n),y+b*S(tau*i/n)])
 const slab=(x,y,a,b,t=0)=>panel(x-a/2,y-b/2,a,b,t||Math.min(a,b)*.2)
 const shape=(pr,q,z,c,l=1.4,face='',closed=true,dash=null)=>path(q.map(a=>pr([a[0],a[1],a[2]??z])),c,l,face,closed,dash)
 const seg=(pr,a,b,c='#abdeec80',lw=1.1)=>{const p=pr(a),q=pr(b);line(p[0],p[1],q[0],q[1],c,lw)}
 function loc(pr,x,y,z=0,scale=1,a=0){
   const c=scale*C(a),s=scale*S(a)
   return ([u,v,w=0])=>pr([x+u*c-v*s,y+v*c+u*s,z+w*scale])
 }
 function flash(pr,x,y,z=0,col=P.warm,r=2.8,s=0){
   const p=pr([x,y,z]),b=.74+.26*S(clock*3+s)
   glow(p[0],p[1],r*6,col,b*.49)
   dot(p[0],p[1],r*b,col)
 }
 function columns(pr,rows,draw){
   rows.slice().sort((a,b)=>pr(a)[2]-pr(b)[2]).forEach(row=>draw(...row))
 }
 const darkStyle={face:'#122f45',edge:'#478298',wall:'#071b2d',weight:1.15,detail:3}
 const mainStyle={face:'#28546a',edge:'#80cee0',wall:'#0c2b41',weight:1.24,detail:10,roof:'#6aa0b8'}
 const topStyle={face:'#407286',edge:'#9ad5dc',wall:'#164259',weight:1.26,detail:5}
 const ivoryStyle={face:'#82aeb8',edge:'#e7f8ff',wall:'#2d576c',weight:1.28,detail:7}
 const landingStyle={face:'#143f55',edge:'#86afbc',wall:'#092030',weight:1.06,roof:'#79acc0'}
 const glassStyle={face:'#447d92',edge:'#aedce0',wall:'#173f55',weight:1,detail:10}
 function module(pr,x,y,z,w,l,h,style=mainStyle){
   extrude(pr,slab(x,y,w,l),z,z+h,style)
 }
 function mast(pr,a,b,h,r=5){
   const foot=pr([a,b,0]),tip=pr([a,b,h])
   line(foot[0],foot[1],tip[0],tip[1],pearl,1.63)
   for(const side of [-1,1]){
     seg(pr,[a+r*side,b,0],[a,b,h*.78],'#7fb2be',.72)
     seg(pr,[a+r*side,b,h*.62],[a,b,h*.62],pearl,.9)
   }
   flash(pr,a,b,h,gold,1.65,a*.4)
 }
 function elevator(pr,x,y,z,h=23){
   module(pr,x,y,z,34,34,h,glassStyle)
   module(pr,x,y,z+h,28,28,4,topStyle)
   shape(pr,[[x-8,y+5],[x,y-4],[x+8,y+5]],z+h+5,P.light,2,'',false)
 }
 function pads(pr,x,y,z,r,pink=false){
   const ink=pink?'#ffc98d':'#a4d9ec'
   const plate=slab(x,y,r*2.26,r*2.12,r*.36)
   extrude(pr,plate,z-5,z+2,landingStyle)
   shape(pr,oval(x,y,r*.83,r*.83,32),z+3,ink,1.25,'',true,[9,5])
   for(const a of [-1,1]){
     seg(pr,[x+a*r*.26,y-r*.39,z+3],[x+a*r*.26,y+r*.39,z+3],ink,1.9)
     for(const b of [-1,1])flash(pr,x+a*r*.93,y+b*r*.86,z+3,pink?P.hot:P.light,1.3)
   }
   seg(pr,[x-r*.26,y,z+3],[x+r*.26,y,z+3],ink,2.4)
 }
 function thruster(pr,x,y,r,z,boost=1){
   const a=pr([x,y,z-22]),b=pr([x,y,z-46]),s=Math.max(.6,Math.min(1.6,r*a[3]*.034)),p=.72+.19*C(clock*2.4+x)
   const ny=Math.max(b[1]-a[1],2)
   const rr=Math.max(1,r*a[3]*.54)
   const burn=gradient(a[0],a[1],b[0],b[1]+ny*.95,[[0,color(P.light,.65*boost)],[.35,'#57ceff45'],[1,'#5abaff00']])
   path([[a[0]-rr,a[1]],[a[0]+rr,a[1]],[b[0]+rr*.48,b[1]+ny*p*2],[b[0]-rr*.49,b[1]+ny*p*2]],'',0,burn,true)
   glow(a[0],a[1]+ny*.34,rr*2.8,'#87e1ff',.42*boost,ny*1.75)
   for(let i=0;i<3;i++)seg(pr,[x+(i-1)*r*.23,y,z-23],[x+(i-1)*r*.21,y,z-35-p*12],'#d3f8ff68',s)
   extrude(pr,oval(x,y,r*.64,r*.64,10),z-26,z-20,{...darkStyle,edge:'#8ddff9',weight:1.1})
   extrude(pr,oval(x,y,r*.92,r*.92,10),z-20,z-9,darkStyle)
   shape(pr,oval(x,y,r*.9,r*.9,12),z-16,gold,1.7)
   extrude(pr,oval(x,y,r,r,10),z-9,z-1,mainStyle)
 }
 // Towers have flared ribs and spaced decks rather than identical solid boxes.
 function spire(pr,x,y,z,h,r,seed){
   const R=rng(seed),floors=Math.max(4,Math.round(h/18))
   const offset=(x,y,z)=>pr([x,y,z])
   const ribbon=(u,w)=>seed===709||seed===117?slab(x,y,r*w*2,r*w*1.5,r*w*.27):oval(x,y,r*w,r*w*.74,8)
   const radius=u=>seed===18?.59-.23*S(u*3.8)+.34*u:seed===709?.92-.49*u+.11*S(u*5):seed===518?.65+.25*S(u*4):.79-.15*u+.11*S(u*8)
   extrude(pr,ribbon(0,1.17),z,z+h*.14,topStyle)
   for(let i=0;i<floors;i++){
     const p=i/floors,b=z+h*p,dep=h/floors,curve=radius(p)
     const plate=ribbon(p,curve)
     extrude(pr,plate,b,b+dep,{face:'#659199',wall:i%3?'#123247':'#1a4758',edge:i%3?'#4e849c':'#8bc4d5',weight:.97,detail:2})
     shape(pr,ribbon(p,curve*1.11),b+dep,pearl,i%3?.81:1.35)
     const m=R()*tau
     for(let j=0;j<3;j++){
       const a=m+j*.29
       seg(pr,[x+r*curve*C(a),y+r*.75*curve*S(a),b+dep*.62],[x+r*curve*C(a+.18),y+r*.75*curve*S(a+.18),b+dep*.62],i%4?gold:'#d2f7ff',1.12)
     }
   }
   for(let i=0;i<7;i++){
     const a=tau*i/7
     const q=[]
     for(let j=0;j<=12;j++){
       const u=j/12,w=radius(u)+.13
       q.push(offset(x+C(a)*r*w,y+S(a)*r*w*.74,z+h*u))
     }
     path(q,i%2?'#86acbb':pearl,i%2?.9:1.8)
   }
   extrude(pr,ribbon(1,1.08),z+h,z+h+5,ivoryStyle)
   shape(pr,ribbon(1,.78),z+h+6,'#ffe6c6',1.35,'#336579')
   if(r>16)mast(loc(pr,x,y,z+h+6),0,0,h*.18,7)
   flash(pr,x-r*.65,y,z+h+8,gold,1.6,r)
 }
 function walkway(pr,a,b,w=12,level=0){
   const [x,y]=a,[X,Y]=b,n=Math.hypot(X-x,Y-y),nx=(y-Y)/n*w,ny=(X-x)/n*w
   const bridge=[[x-nx,y-ny],[X-nx,Y-ny],[X+nx,Y+ny],[x+nx,y+ny]]
   extrude(pr,bridge,level-9,level,glassStyle)
   for(const side of [-1,1])seg(pr,[x+side*nx,y+side*ny,level+5],[X+side*nx,Y+side*ny,level+5],side>0?pearl:hue,1.2)
   const steps=Math.ceil(n/22)
   for(let i=1;i<steps;i++){
     const t=i/steps,u=mix(x,X,t),v=mix(y,Y,t)
     seg(pr,[u-nx,v-ny,level],[u+nx,v+ny,level],i%3?'#9ccee380':P.hot,.94)
   }
 }
 function suburb(pr,detail=1){
   for(const s of [-1,1])thruster(pr,s*24,0,21,-11)
   extrude(pr,slab(0,0,120,74),-15,-5,mainStyle)
   extrude(pr,slab(0,0,124,78),-5,1,topStyle)
   extrude(pr,slab(0,0,105,67),1,4,darkStyle)
   module(pr,0,-8,5,70,26,14,glassStyle)
   for(let j=-1;j<=1;j++)module(pr,28*j,16,5,23,14,8,topStyle)
   if(detail)mast(loc(pr,9,-7,19),0,0,41)
   for(const s of [-1,1])flash(pr,s*44,32,3,gold,1.6)
 }
 function central(pr,detail=1){
   const floor=[[-130,-124],[-67,-146],[50,-136],[117,-109],[144,-67],[140,29],[101,95],[56,117],[-85,110],[-141,69],[-154,-65]]
   for(const [x,y] of [[-88,-63],[89,-53],[-65,55],[60,53]])thruster(pr,x,y,36,-19)
   extrude(pr,oval(0,0,106,78,11),-45,-28,darkStyle)
   extrude(pr,floor.map(([x,y])=>[x*.88,y*.88]),-30,-19,glassStyle)
   extrude(pr,floor,-19,-6,mainStyle)
   extrude(pr,floor.map(([x,y])=>[x*1.04,y*1.04]),-6,-2,topStyle)
   extrude(pr,floor,-2,1,darkStyle)
   for(const s of [-1,1])for(let i=0;i<5;i++){
     const y=-73+34*i
     module(pr,-108*s,y,1,32,23,5+i%2*6,i%2?topStyle:mainStyle)
     seg(pr,[-132*s,y,1],[-127*s,y+17,1],i%3?gold:pearl,2)
   }
   shape(pr,oval(0,0,82,82,54),1,hue,1.5)
   shape(pr,oval(0,0,89,89,58),1,pearl,1,'',true,[9,8])
   for(let i=0;i<12;i++){
     const a=i*tau/12
     module(loc(pr,C(a)*83,S(a)*83,2,1,a),0,0,0,14,30,5+i%3*5,i%3?mainStyle:topStyle)
   }
   if(detail){
    columns(pr,[[-58,-48,0,104,16,518],[49,-60,0,127,20,709],[15,-6,0,191,26,18],[-43,34,0,71,18,117],[47,45,0,48,16,525]],(...a)=>spire(pr,...a))
    for(let i=1;i<=3;i++){
      const j=i*9
      shape(pr,[[20,-71,20],[62+j,-67,53+j],[74+j,-60,95+j*1.54],[80+j,-51,151+j*1.29]],0,i%2?pearl:gold,1.34,'',false)
    }
    // Double skybridge looping around the central terraced towers.
    for(let i=0;i<2;i++){
      const q=Array.from({length:32},(_,j)=>{
        const a=tau*(j/54+.002)
        return [8+(106+i*6)*C(a),-9+(95+i*6)*S(a),33+16*S(a*1.21+.4)]
      })
      shape(pr,q,0,i?pearl:'#c69a63',i?1.4:3,'',false)
    }
   }
   for(const [x,y] of floor)flash(pr,x*.97,y*.97,3,gold,1.6,x)
 }
 function floatingCity(pr,detail=1){
   const rows=[[-233,-53,0,1.18,.12],[-52,-227,12,1.42,-.11],[228,-94,0,1.32,.2],[210,82,10,1.04,-.44],[-123,198,-9,1.2,-.4],[59,204,-13,.85,-.23]]
   for(const [x,y] of rows)walkway(pr,[x*.44,y*.44],[x,y],12,-3)
   columns(pr,[...rows,[0,0,0,0,0]],(x,y,z,w,a)=>{
     if(!w)return central(pr,detail)
     const local=loc(pr,x,y,z,w,a);suburb(local,detail)
     if(y<0&&detail){
       spire(local,17,-4,17,y<-200?77:45,14,90)
       mast(local,-11,8,55)
     }
   })
 }
 function dial(x,y,r,k){
   const t=clock
   alpha(k,()=>{
     const q=Array.from({length:96},(_,i)=>i*tau/96+t*.013)
     ticks(x,y,r,120,tau,t*.012,'#92ddff6a',4,11,12)
     ticks(x,y,r*1.24,210,tau,-t*.021,'#b5eefa29',2,7)
     for(let i=0;i<9;i++){
       const a=i*tau/9+t*.021
       ring(x,y,r*.98,i%3?'#9ce6fd59':'#f6b06eaf',i%3?1.2:2.6,a,a+(i%3?.34:.17))
       ring(x,y,r*1.194,'#84c8de3a',.99,-a,-a+.56)
       const d=r*1.04
       const p=[x+C(a)*d,y+S(a)*d],v=[x+C(a-.011)*(d+8),y+S(a-.011)*(d+8)],w=[x+C(a+.011)*(d+8),y+S(a+.011)*(d+8)]
       path([p,v,w],'',0,i%3?hue:gold,true)
     }
     ring(x,y,r*.83,'#b3eeff28',1.25)
     for(const a of q)if(C(a)>.21)dot(x+r*.785*C(a),y+r*.785*S(a),1,'#c2edf84d')
   })
 }
 function orbit(pr,scale,amount){
   alpha(amount,()=>{
     for(let i=0;i<3;i++){
       const r=scale*(1+.16*i),a=clock*(.1-.03*i)+2.1*i
       const q=Array.from({length:81},(_,j)=>pr([r*C(j*tau/80),r*S(j*tau/80),0]))
       path(q,i===1?'#ffcca975':'#b3eeff52',1.35,'',false,i===1?[10,17]:undefined)
       const m=pr([r*C(a),r*S(a),0]);dot(m[0],m[1],2.3,i===2?gold:pearl)
       glow(m[0],m[1],12,i===2?gold:pearl,.32)
     }
   })
 }
 function opening(t){
   const out=ramp(t,4.68,6.92),enter=ramp(t,-.46,2.36),spin=steady?0:(1-enter)*.28-clock*.035
   const grow=steady?1:.82+enter*.18
   const sx=portrait?W*.5:W*.698,sy=portrait?H*.647:H*.552
   const sc=Math.min(W*(portrait?.00136:.00082),H*(portrait?.00083:.00161))*grow
   const proj=camera(interp([sx,sy],worldPos(0),out),mix(sc,worldSize()*.356,out),mix(-.30+spin,worldYaw(),out),mix(.48,worldPitch(),out),[0,0,31*(1-out)],2.07)
   const radius=Math.min(W*(portrait?.403:.214),H*(portrait?.243:.386))
   glow(sx+radius*.28,sy-radius*.28,radius*1.74,'#9bc5dd',.38,radius*.96)
   glow(sx+radius*.54,sy-radius*.4,radius*1.02,'#ffb177',.37,radius*.26)
   dial(sx,sy-radius*.07,radius,1-out)
   alpha(1-out,()=>grid(proj,0,0,-69,645,52,'#82ccdf2a'))
   orbit(proj,292,1-out)
   floatingCity(proj)
   const a=proj([11,-7,228]),b=proj([11,-7,-9])
   alpha(enter*(1-out),()=>{
     line(a[0],a[1]-radius*.15,a[0],a[1]-14,'#adf6ff8c',1.15)
     dot(a[0],a[1]-radius*.15,2,P.hot)
     path([[a[0]-5,a[1]-19],[a[0],a[1]-14],[a[0]+5,a[1]-19]],gold,1.5)
     ring(b[0],b[1],radius*.64,'#ffe3bd6b',1.52,.25,2.9,radius*.28,-.113)
   })
   vignette()
   alpha(1-out,()=>{if(!portrait)rect(0,0,W*.595,H,gradient(0,0,W*.585,0,[[0,'#020d17f4'],[.49,'#030f1bca'],[1,'#02132900']]))
   else rect(0,0,W,H*.52,gradient(0,0,0,H*.52,[[0,'#020d17f5'],[.45,'#030f1bd9'],[1,'#02132900']]))
   })
   const start=portrait?W*.11:W*.081, base=portrait?H*.131:H*.259
   const step=portrait?Math.min(107,H*.081):Math.min(105,H*.119)
   const s=limit(step/100,.72,1.08)
   const inset=portrait?142:129*s,x=start+inset, max=portrait?W*.682:W*.323
   const rows=[
    [word('日期','DATE'),'2952.07.28',.2,.73,43,pearl],
    [word('地点','SITE'),word('十字军  /  奥里森','CRUSADER  /  ORISON'),.94,.74,49,P.text],
    [word('人员','TEAM'),word('行动小队  04 人','04  OPERATORS'),1.73,.6,39,P.text],
    [word('目标','TASK'),word('夺回三台敌我识别转换器','RECLAIM ALL THREE IFFIs'),2.43,.93,39,gold]
   ]
   alpha(1-ramp(t,4.55,5.52),()=>{
     const v=ramp(t,0,1.15)
     line(start-26,base-step*.43,start-26,base-step*.43+step*3.86*ramp(t,0,3.31),'#bdf3ff6a',1.35)
     rect(start-32,base-step*.43,13,3,gold)
     for(const [i,row] of rows.entries()){
       const [l,value,ts,dur,fs,col]=row
       const y=base+i*step,reveal=limit((t-ts)/dur),n=Math.floor(value.length*(steady?1:reveal)),a=ramp(t,ts-.19,ts+.08)
       if(a<.01)continue
       alpha(a,()=>{
         const plain=fs*(portrait?1:s)
         line(start,y+step*.436,start+(inset+max)*ease(reveal+.015),y+step*.436,'#b4ebfd2e')
         path([[start-31,y-4],[start-22,y],[start-31,y+4]],'',0,i===3?P.hot:pearl,true)
         text(l,start+5,y,portrait?24:23*s,i===3?P.hot:'#8cb9c8','left',inset-14,580)
         text(value.slice(0,n),x,y,plain,col,'left',max,i===0?500:650,i===0)
         if(!steady&&t<ts+dur+.16){
           const full=Math.max(1,g.measureText(value).width),w=g.measureText(value.slice(0,n)).width
           rect(x+Math.min(w,w/full*max)+3,y-plain*.42,Math.max(5,plain*.19),plain*.92,gold)
         }
       })
     }
     // Fictional narrator for the film, not the name of an in-game NPC.
     // Keep the four objective rows intact and put the radio signature on
     // the existing chevrons' baseline, outside the subtitle band.
     const sigY=base+3.81*step,sigX=start+32,sigW=W*(portrait?.695:.384)
     const sig=portrait?Math.min(1.18,step/88):s
     alpha(ramp(t,2.24,2.8),()=>{
       chevrons(start-29,sigY,5,gold,8,6,10)
       text('民防军行动指挥官  丹尼尔·沃德',sigX,sigY-16*sig,26*sig,speaker[2],'left',sigW,640)
       text('Daniel Ward · CDF Operations Commander',sigX,sigY+15*sig,23*sig,pearl,'left',sigW,530)
     })
     alpha(v,()=>{rect(start,base-.67*step,34,3,P.hot);rect(start+40,base-.67*step,10,3,hue)})
   })
 }


 // The three featured platforms are linked schematically. Their placement is
 // tuned to aspect ratio. Only shuttles connect distinct platform maps.
 const worldSize=()=>Math.min(W/(portrait?1000:1460),H/(portrait?1160:760))
 const worldYaw=()=>-.23+S(clock*.36)*.097
 const worldPitch=()=>.94+.09*S(clock*.4)
 function worldPos(i){
   const [x,y]=portrait?[[.257,.29],[.67,.399],[.32,.588],[.71,.731]][i]:[[.193,.587],[.405,.369],[.608,.617],[.82,.363]][i]
   return [x*W,y*H]
 }
 const route=[['云景中心','CLOUDVIEW'],['索兰奇','SOLANKI'],['哈特莫尔','HARTMOORE'],['行政中心','ADMIN CENTER']]
 const solankiHull=[[-26,392],[-33,375],[-35,347],[-50,334],[-51,245],[-70,222],[-73,70],[-59,40],[-59,13],[-145,13],[-164,-3],[-164,-93],[-144,-116],[-67,-116],[-65,-180],[-57,-208],[-57,-258],[-46,-291],[-46,-370],[-29,-389],[10,-389],[30,-371],[30,-290],[45,-256],[45,-200],[186,-200],[207,-184],[207,-118],[226,-99],[323,-99],[344,-86],[388,-86],[402,-67],[402,-20],[389,-4],[327,-4],[310,13],[274,13],[248,31],[61,31],[61,136],[52,148],[52,331],[37,349],[36,377],[27,391]]
 const hartHull=[[-596,-57],[-317,-65],[-297,-84],[-64,-90],[-35,-110],[-4,-110],[7,-97],[58,-97],[72,-158],[149,-161],[208,-109],[258,-88],[453,-83],[539,-72],[539,-158],[588,-158],[591,-73],[602,-59],[597,11],[398,34],[365,76],[318,75],[303,62],[303,36],[226,36],[198,62],[69,61],[37,91],[-88,91],[-88,136],[-106,147],[-229,146],[-250,170],[-353,170],[-507,32],[-593,31]]
 const bargeHull=[[-255,-60],[-170,-96],[23,-101],[124,-73],[204,-74],[256,-29],[265,4],[246,48],[128,62],[92,89],[-156,95],[-255,55]]
 function flange(pr,outline,count){
   extrude(pr,outline.map(([x,y])=>[x*.88,y*.87]),-43,-23,darkStyle)
   extrude(pr,outline,-23,-9,mainStyle)
   extrude(pr,outline.map(([x,y])=>[x*1.018,y*1.016]),-9,-5,topStyle)
   extrude(pr,outline,-5,0,landingStyle)
   for(let i=0;i<outline.length;i+=count){
     const [x,y]=outline[i]
     flash(pr,x*.98,y*.98,2,gold,1.35,i)
   }
 }
 function wingModel(pr,index){
   if(index===1){
     for(const [x,y] of [[0,271],[227,-79],[0,-275]])thruster(pr,x,y,52,-38)
     flange(pr,solankiHull,3)
     for(let i=-2;i<=2;i++)module(pr,-4,129*i,2,i?83:108,95,19+17*(i%2===0),i%2?glassStyle:mainStyle)
     for(let i=0;i<6;i++)module(pr,i*40+120,-62,0,31,65,21,topStyle)
     spire(pr,-7,-107,21,117,42,18)
   }else if(index===2){
     for(const x of [-395,34,412])thruster(pr,x,0,79,-41)
     flange(pr,hartHull,2)
     for(const x of [-350,-200,-50,100,250,400]){
       module(pr,x+2,-38,0,115,85,31,mainStyle)
       module(pr,x-9,69,0,117,42,10,topStyle)
     }
     spire(pr,-291,-72,0,155,52,709)
     pads(pr,-493,-8,0,53)
   }else{
     flange(pr,bargeHull,1)
     for(const s of [-1,1]){
       thruster(pr,s*179,-21,46,-36)
       for(let i=0;i<=3;i++)module(pr,-144+i*87,s*49,0,64,45,15,topStyle)
     }
     module(pr,-53,1,0,144,83,51,glassStyle)
     module(pr,-52,3,52,66,40,29,ivoryStyle)
     mast(loc(pr,-79,5,76),0,0,64)
     shape(pr,oval(121,-5,91,78,19),8,pearl,2)
     pads(pr,121,-2,1,49)
   }
 }
 function panelRing(cx,cy,r,ink,progress=0){
   const rot=clock*.16
   for(let i=0;i<3;i++){
     const a=rot+i*tau/3
     ring(cx,cy,r,color(ink,.73),1.3,a,a+1.35,r*.65,-.12)
     ring(cx,cy,r*1.12,color(ink,.44),1,-a,-a+.36,r*.74,-.12)
   }
   if(progress>0)ring(cx,cy,r*.88,ink,2.85,-1.57,-1.57+progress*tau,r*.566,-.12)
 }
 function quadr(a,b,bias){
   return Array.from({length:48},(_,j)=>{
     const u=j/47
     return [mix(a[0],b[0],u)+bias[0]*4*u*(1-u),mix(a[1],b[1],u)+bias[1]*4*u*(1-u)]
   })
 }
 function network(t,segment,phase,show,finish=false){
   const q=worldSize(),n=[0,1,2,3],co=n.map(worldPos)
   const o=segment===0&&!finish
   const active=finish?3:segment,progress=o?0:segment
   const origin=co[0],rides=[]
   const drift=0
   grid(camera([.5*W,.52*H],q,.07,.991),0,0,-55,1090,108,'#86dbf328')
   if(!o||t>=6.92)floatingCity(camera(origin,q*.356,worldYaw(),worldPitch(),[0,0,0],2.07))
   for(const i of [0,1,2]){
     const a=co[i],b=co[i+1]
     if(i===active&&!o)continue
     const z=i===0?quadr(a,b,portrait?[i===1?92:-84,0]:[0,-90]):approach(a,b,...arrivalAngles(i),.4)
     const col=i<active?green:i===active?gold:'#b0dbe9'
     const v=o?limit(phase*3-i):i<progress?1:i>progress?0:phase
     const m=vector(z,v,col,2)
     if(o&&v>0&&v<1||!o&&i===active&&v<1){
       rides.push(m)
     }
     for(let n=1;n<8;n++)if(n%3)dot(z[n*6][0],z[n*6][1],1.85,col)
   }
   for(const i of n){
     const [x,y]=co[i],a=y+drift
     const secured=i<=progress,rr=(portrait?116:126)*q,k=i===1?.31:i===2?.234:.4
     const ink=secured?green:red
     const light=secured?hue:'#ff946c'
     glow(x,a,rr*1.75,light,.22)
     panelRing(x,a,rr,light,secured?1:0)
     if(i!==0){
       const tilt=i===1?.47:i===2?-.2:.11
       const pr=camera([x,a],q*k,worldYaw()+tilt,worldPitch())
       wingModel(pr,i)
       if(!secured)for(let j=0;j<2;j++){
         const p=clock*.065+j*3.1416-1.17
         cluster([x+C(p)*rr*.93,a+S(p)*rr*.62],[x,a],.83,j+i*2,7)
       }
     }
     const labelBelow=i%2===0
     const Y=limit(a+(labelBelow?1:-1)*Math.max(97,rr*(labelBelow?(portrait?1.21:.89):1.23)),H*.154,H*.78)
     const w=portrait?306:W*.192
     screenBlocks.push([x-w*.34,Y-17,x+w*.34,Y+51])
     line(x-w*.34,Y+16,x+w*.34,Y+16,color(ink,.68),1)
     text('0'+i+'   '+word(...route[i]),x,Y,portrait?29:24,P.text,'center',w,650)
     text(i===0?word('集合点','STAGING'):secured?word('转换器离线','IFFI OFFLINE'):word('九尾控制','NINE TAILS'),x,Y+35,portrait?20:17,ink,'center',w,650)
   }
   for(const m of rides){
     // The overview is a route preview. A pulse, not the shuttle itself,
     // sweeps the itinerary before we zoom back to the departure point.
     glow(m.xy[0],m.xy[1],26,gold,.82)
     dot(m.xy[0],m.xy[1],5,pearl)
     ring(m.xy[0],m.xy[1],13+5*S(clock*3),gold,1.24)
   }
   vignette()
   const message=[
     ['围攻奥里森','Siege of Orison','01','SITUATION'],
     ['转场  /  哈特莫尔','Transfer to Hartmoore','06','TRANSIT  01–02'],
     ['转场  /  行政中心','Transfer to Admin','09','TRANSIT  02–03'],
     ['空域恢复','Airspace clear','13','IFF   03 / 03']
   ][active]
   heading(message[2],message[0],message[1],message[3],show)
 }
 function arrow([x,y],a,s,col){
   g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)
   path([[24,0],[-10,12],[-7,6],[-15,6],[-15,-6],[-7,-6],[-10,-12]],col,1.65,'#0b2633',true)
   path([[16,0],[-4,3],[-4,-3]],'',0,col,true)
   glow(-16,0,12,col,.63)
   line(-41,0,-17,0,col,2)
   g.restore()
 }
 function sceneInk(v){
   const x=W*.947-d.rightGap,y=H*.081
   alpha(v,()=>{
     text(word('行动示意','SCHEMATIC'),x,y,portrait?19:17,'#9fc7cf','right',W*.216,580)
     chevrons(x-40,y+20,4,'#b4d6dc89',6,6,10)
   })
 }

 // Non-data edge markings follow the current beat, with no extra text pane.
 function telemetryEdges(t){
   const show=fade(t,4.7,92.6,.7)
   const i=Math.max(0,beats.findLastIndex(x=>x<=t))
   const width=Math.min(204,W*.167),left=W*.063,y=H*.816
   const unit=width/(beats.length-1)
   alpha(show,()=>{
     for(let j=0;j<beats.length-1;j++){
       const x=left+unit*j
       const high=j===i?13:j%3?5:8,ink=j>i?'#94c2d06c':j===i?P.hot:green
       line(x,y-high,x-3,y,ink,2.23)
     }
     const v=(t-beats[i])/((beats[i+1]||t+1)-beats[i])
     line(left,y+6,left+width,y+6,'#93c4d350',1.2)
     line(left,y+6,left+unit*(i+v),y+6,hue,1.4)
     for(const sign of [1,-1]){
       const x=sign>0?W*.944:W*.056
       const low=H*.345,high=H*.685
       line(x,low,x,high,'#b8d8e54c',1)
       for(let j=0;j<=24;j++){
         const h=mix(low,high,j/24)
         const step=S(j*.82+clock*1.21)+C(j*.248+clock*.87)
         const c=j%6?'#b6eeff66':'#c8eeffbb'
         line(x,h,x+sign*((j%6?4:13)+2*step),h,c,.95)
       }
       const scl=mix(low,high,.5+.43*S(clock*.66+sign*.69))
       path([[x,scl],[x+sign*8,scl-5],[x+sign*8,scl+5]],'',0,gold,true)
     }
     for(const end of beats.slice(2,-1)){
       const ph=(t-end+.42)/.79
       if(ph>0&&ph<1){
         const v=ease(ph),a=S(ph*Math.PI),x=(W+160)*v-80
         const scan=gradient(x-92,0,x,0,[[0,'#7bddff00'],[.95,color(hue,.093*a)],[1,'#87e5ff00']])
         rect(x-92,H*.096,92,.761*H,scan)
         line(x,H*.11,x,H*.83,color(hue,.35*a),1.3)
         for(const yy of [.11,.83])path([[x,H*yy],[x-7,H*yy-5],[x-7,H*yy+5]],'',0,color(gold,.8*a),true)
       }
     }
   })
 }


 // Contact clouds are illustrative. Keep the same formation offsets between
 // frames and fade individual members as they enter a protected area.
 const screenBlocks=[],contacts=[],ports={},allies=[]
 function hold(a,r){
   if(g.globalAlpha>.08)screenBlocks.push([a[0]-r,a[1]-r,a[0]+r,a[1]+r])
 }
 function actor(a,theta,friend=true,size=1,id=0,ink){
   if(!friend){unitIcon(a,theta,false,size,id,ink);return}
   // The same four members survive a cut, split, stairwell or change of deck.
   // Interpolate observations by member ID, so a dissolve never creates a
   // second squad. Circular interpolation respects ±π heading wrap.
   const f=g.globalAlpha
   if(f<.001)return
   const prev=allies[id]
   if(!prev){allies[id]={a,theta,size,f,ink};return}
   const v=f/(prev.f+f),dd=theta-prev.theta
   allies[id]={a:interp(prev.a,a,v),theta:prev.theta+Math.atan2(S(dd),C(dd))*v,
     size:mix(prev.size,size,v),f:prev.f+f,ink}
 }
 function paintTeam(){
   allies.forEach(({a,theta,size,ink,f},i)=>alpha(f,()=>{
     hold(a,17*size)
     hold([a[0]+32*C(theta)*size,a[1]+32*S(theta)*size],17*size)
     unitIcon(a,theta,true,size,i*.65,ink)
   }))
 }
 function target(a,r,ink,phase){
   hold(a,r+2);cross(a,r,ink,phase)
 }
 function tag(...args){
   const r=callout(...args)
   if(r&&g.globalAlpha>.08){
     screenBlocks.push(r)
     hold(args[0],9)
   }
 }
 function beginFormation(){
   contacts.length=0;screenBlocks.length=0;allies.length=0
   for(const name of Object.keys(ports))delete ports[name]
   screenBlocks.push([0,0,.35*W,.163*H],[.74*W,0,W,H*.19])
 }
 const contactOffsets=[[0,0],[22,-16],[-8,27],[-32,8],[-24,-25],[21,18],[-49,-16],[2,-43]]
 function cluster(anchor,to,size=1,seed=0,n=6,ink=red){
   const [x,y]=anchor,th=Math.atan2(to[1]-y,to[0]-x)
   const s=S(th),c=C(th)
   for(let i=0;i<n;i++){
     const [a,b]=contactOffsets[i]
     const l=clock*.72+i*1.61+seed*1.71
     const dx=(a+2.9*S(l))*size,dy=(b+2.1*C(l))*size
     const pos=[x+c*dx-s*dy,y+s*dx+c*dy]
     const heading=th+.13*S(l+2)+b*.011
     contacts.push({pos,heading,ink,seed:i+seed,size:(i?.53:.76)*size,amount:g.globalAlpha})
   }
 }
 function paintContacts(){
   const used=[],top=H*.15,bot=H*.833
   for(const item of contacts){
     const {pos,heading,ink,size,amount,seed}=item
     const [x,y]=pos
     let a=amount*ramp(x,27,61)*ramp(x,W-27,W-61)*ramp(y,top-38,top)*ramp(y,bot+21,bot-10)
     const r=21*size
     const X=x+C(heading)*r,Y=y+S(heading)*r
     for(const b of screenBlocks){
       const l=Math.max(b[0]-x,x-b[2],b[1]-y,y-b[3])
       const tip=Math.max(b[0]-X,X-b[2],b[1]-Y,Y-b[3])
       a*=ramp(Math.min(l,tip+1),3,15)
       if(a<.012)break
     }
     if(a<.012)continue
     for(const [u,v,rad,l] of used){
       const d=Math.hypot(x-u,y-v)
       if(d<r+rad+6)a*=1-l*(1-ramp(d,.49*(r+rad),.86*(r+rad)))
       if(a<.012)break
     }
     if(a<.012)continue
     used.push([x,y,r,a])
     alpha(a,()=>unitIcon(pos,heading,false,size,seed,ink))
   }
 }
 function sentry(pr,points,facing,motion=1,col=red,k=.81){
   const to=pr(facing)
   points.forEach(([x,y,z=0,r=1],i)=>{
     const off=clock*.97+i*.76
     const p=pr([x+C(off)*5*motion,y+S(off)*6*motion,z])
     cluster(p,to,r*k*1.26,i+1,7,col)
   })
 }
 // A single polyline drives both painted track and vessel. The two controls
 // describe departure/approach headings. Neither trajectory nor yaw is
 // recomputed from an independent world-space interpolation.
 function approach(a,b,takeoff,arrival,k=.34){
   const len=Math.max(34,Math.hypot(b[0]-a[0],b[1]-a[1])*k)
   const p=[a[0]+len*C(takeoff),a[1]+len*S(takeoff)]
   const q=[b[0]-len*C(arrival),b[1]-len*S(arrival)]
   return Array.from({length:121},(_,i)=>{
     const t=i/120,u=1-t
     return [a[0]*u*u*u+3*p[0]*u*u*t+3*q[0]*u*t*t+b[0]*t*t*t,a[1]*u*u*u+3*p[1]*u*u*t+3*q[1]*u*t*t+b[1]*t*t*t]
   })
 }
 function craftAt(position,angle,scale,engine=1){
   const pr=camera([0,0],scale,0,1.04,[0,0,9],1.6)
   const c=C(angle),s=S(angle),[x,y]=position
   const oriented=q=>{
     const [a,b,z,d]=pr(q)
     return [x+a*c-b*s,y+a*s+b*c,z,d]
   }
   hold(position,scale*33)
   shuttle(oriented,0,0,0,1,0,engine)
   const f=oriented([51,0,9])
   const p=oriented([68,0,9])
   const a=oriented([56,-9,9]),b=oriented([56,9,9])
   path([a,p,b,f],green,1.26,'#61f9b89e',true)
   return {center:oriented([0,0,9]),nose:f}
 }
 function fly(key,track,u,size,ink=green,engine=1,routeOpacity=1){
   g.save();g.globalAlpha*=routeOpacity
   const tr=vector(track,u,ink,2.07)
   g.restore()
   const {center,nose}=craftAt(tr.xy,tr.heading,size,engine)
   const r=size*57
   for(let j=0;j<2;j++)ring(center[0],center[1],r,color(ink,.82*routeOpacity),1.41,tr.heading+j*Math.PI+1.15,tr.heading+j*Math.PI+2.04)
   return tr
 }
 // Keep the matching dock fixed while the local model dissolves into the
 // overview projection. This is a camera pan on the entire deck, not an
 // offset applied to the shuttle on its own.
 function pinDeck(pr,local,anchor,k){
   if(k<=0)return pr
   const p=pr(local),x=(anchor[0]-p[0])*k,y=(anchor[1]-p[1])*k
   return q=>{
     const pt=pr(q)
     return [pt[0]+x,pt[1]+y,pt[2],pt[3]]
   }
 }
 const inspirationPier=()=>[W*(portrait?.73:.789),H*(portrait?.652:.574)]
 const solankiPier=()=>[W*.506,H*(portrait?.56:.687)]
 function port(name,point,theta,scale){
   ports[name]={point:point.slice(0,2),theta,scale}
 }
 function localHop(t){
   const a=ports.inspiration,b=ports.solanki
   if(!a&&!b)return
   if(t<17.26&&a){
     alpha(ramp(t,15.4,16.41),()=>craftAt(a.point,a.theta,a.scale,.33))
     return
   }
   if(t>18.35&&b){
     alpha(ramp(t,19.51,18.87),()=>craftAt(b.point,b.theta,b.scale,.26))
     return
   }
   const u=ramp(t,17.26,18.35)
   const route=approach(inspirationPier(),solankiPier(),portrait?-1.98:-2.55,portrait?-3.10:-3.31,.4)
   fly('solanki',route,u,mix(.81,.76,u),green,.28+.72*S(u*Math.PI),fade(t,17.26,18.35,.16))
 }
 function arrivalAngles(index){
   const [x,y]=worldPos(index),[X,Y]=worldPos(index+1)
   const angle=Math.atan2(Y-y,X-x)
   return index===1?[angle+.5,angle-.49]:[angle-.53,angle+.49]
 }
 function handoff(t,modelA,modelB,start,stop,index){
   const s=ports[modelA],e=ports[modelB]
   const climb=ramp(t,start,start+.93),land=ramp(t,stop-.94,stop)
   const src=worldPos(index),dest=worldPos(index+1)
   const a=s?interp(s.point,src,climb):src,b=e?interp(dest,e.point,land):dest
   const size=portrait?.52:.63
   const [theta0,theta1]=arrivalAngles(index)
   const h0=s?mix(s.theta,theta0,climb):theta0,h1=e?mix(theta1,e.theta,land):theta1
   const scale=mix(s?mix(s.scale,size,climb):size,e?mix(size,e.scale,land):size,ramp(t,start,stop))
   const route=approach(a,b,h0,h1,.4),u=ramp(t,start+.92,stop-.93)
   if(t<start){
     if(s)craftAt(s.point,s.theta,s.scale,.24)
     return
   }
   if(t>stop){
     if(e)craftAt(e.point,e.theta,e.scale,.24)
     return
   }
   fly(modelB,route,u,scale,gold,.24+.76*S(Math.PI*u),fade(t,start,stop,.82))
 }



 function group([x,y],angle,u=1,spacing=1,idx=0,count=4,c=green){
   const steps=count===2?[[0,0],[-18,20]]:[[6,0],[-23,-21],[-25,22],[-53,2]]
   steps.forEach(([dx,dy],j)=>{
     const bob=steady?0:S(clock*1.5+j*.7)
     const i=j+idx,a=angle+(j%2?-.15:.15)*u
     const p=[x+(dx*C(angle)-dy*S(angle))*spacing,y+(dx*S(angle)+dy*C(angle))*spacing]
     actor(p,a+bob*.12,true,.96*spacing,i,c)
   })
 }
 function unit(pr,points,p,scale=1,i=0,count=4,forceHeading=null){
   const route=points.map(a=>pr(a))
   const tr=vector(route,p,green,1.9)
   const e=runner(route,p+.045).xy,s=runner(route,p-.045).xy
   const angle=forceHeading??Math.atan2(e[1]-s[1],e[0]-s[0])
   group(tr.xy,angle,1,scale,i,count)
   return tr.xy
 }

 function hotspot(p,r=66,col=red,a=1,phase=0){
   const [x,y]=p,turn=clock*.38+phase,flow=(clock*.92+phase)%1
   alpha(a,()=>{
     for(let i=0;i<3;i++){
       const x0=turn+i*tau/3
       ring(x,y,r,color(col,.89),2.3,x0,x0+1.61,r*.67,-.03)
     }
     ring(x,y,r*(1+flow*.8),color(col,.5*(1-flow)),1.56,0,tau,r*.67*(1+flow*.8))
     glow(x,y,r*1.7,col,.32,r*.97)
   })
 }
 const deckScale=()=>Math.min(W/(portrait?928:1420),H/(portrait?1080:810))
 function shuttle(pr,x,y,z,scale=1,a=0,engine=1){
   const p=loc(pr,x,y,z,scale,a)
   for(const m of [-1,1]){
     const q=p([-52,19*m,6])
     glow(q[0],q[1],21,'#83e4f4',.6*engine)
     seg(p,[-51,19*m,6],[-51-27*engine,19*m,6],'#84e9feaa',2.45)
     module(p,-15,m*20,2,78,9,8,topStyle)
   }
   const hull=[[-49,-13],[23,-13],[42,-8],[54,-2],[54,6],[27,13],[-49,13]]
   extrude(p,hull,0,16,ivoryStyle)
   module(p,-6,0,16,68,21,4,topStyle)
   module(p,32,0,16,11,15,2,darkStyle)
   for(let i=0;i<5;i++)seg(p,[-37+i*14,-12,20],[-37+i*14,12,20],pearl,1.3)
 }
 function muster(t){
   const f=ramp(t,10.78,12.27),q=ramp(t,12.55,14.54),u=ramp(t,14.41,17.37)
   const z=deckScale(),a=portrait?.74:-.14
   const aim=portrait?[W*.5,H*.49]:[W*.50,H*.484]
   const p=pinDeck(camera(interp(worldPos(0),aim,f),mix(worldSize()*.356/.73,z*(1+q*.084+u*.047),f),mix(worldYaw()-.24,a,f)+f*clock*.004,mix(worldPitch(),.74,f)+.23*q,interp([-427,62,-2],[2+78*u,-5,38],f),mix(2.07,2.6,f)),[461,88,48],inspirationPier(),ramp(t,16.18,17.25))
   grid(p,0,0,-59,1105,68,'#79d8ee35')
   const src=loc(p,-427,62,-2,.73,.24)
   floatingCity(src)
   alpha(ramp(t,11,11.95),()=>{
     const transfer=loc(p,43,-69,25,1.36,-.13),end=loc(p,443,86,0,.88,.28)
     walkway(p,[121,-61],[304,21],26,27)
     walkway(p,[303,21],[417,88],26,27)
     suburb(transfer)
     suburb(end)
     for(const s of [-1,1])module(transfer,22,s*21,12,32,13,52,glassStyle)
     elevator(p,76,-76,24,51)
     const gate=p([258,3,43]),p1=p([-423,58,148]),p2=p([36,-67,68]),p3=p([461,88,48])
     const track=approach(p1,p2,portrait?-.25:-.83,portrait?1.07:.64,.42)
     alpha(ramp(t,15.57,14.95),()=>fly('inspiration',track,q,.83-.11*S(q*Math.PI),green,.29+.71*S(q*Math.PI)))
     port('inspiration',p([461,88,48]),portrait?-1.98:-2.55,.81)
     const ink=u>.49?green:gold
     const door=[p([260,-19,28]),p([260,-19,83]),p([260,25,83]),p([260,25,28])]
     path(door,ink,2.7,color(ink,(1-u)*.23))
     for(let i=-1;i<=1;i++)chevrons(gate[0]+12*i-8,gate[1]-37,1,ink,5,7,12)
     const start=p([-467,41,91])
     alpha(1-ramp(t,12.27,12.93),()=>group(start,-.1,1,.88))
     alpha(ramp(t,14,14.68),()=>unit(p,[[70,-55,59],[119,-58,30],[304,21,30],[391,83,30],[453,92,30]],u,.91))
     tag(p1,word('云景中心','Cloudview'),word('十字军工业展厅楼顶','SHOWROOM ROOF'),portrait?-44:-92,portrait?96:102,hue,fade(t,11.45,14.61))
     tag(p2,word('灵感园区','Inspiration Park'),word('到达中心  /  换乘电梯','ARRIVALS  /  LIFT'),portrait?59:91,-103,gold,fade(t,12,15.92))
     tag(gate,word('通过闸门','Instance gate'),word('下楼  /  自动接取合约','STAIRS  /  AUTO CONTRACT'),portrait?-73:-94,portrait?123:143,ink,fade(t,14.02,17.4))
     tag(p3,word('前往索兰奇','To Solanki'),word('穿梭机','SHUTTLE'),portrait?52:55,portrait?-78:-122,hue,ramp(t,15.52,16.04))
   })
   vignette()
   heading('02','经灵感园区集结','Form up at Inspiration','DEPLOY  /  CLOUDVIEW',f)
 }
 // Lower and upper floors share a fixed lift shaft and the same local X/Y
 // projection. High ground remains faintly visible during the level change.
 function fence(pr,q,z,height=9,color='#89cada'){
   shape(pr,q,z,color,1.23,'',false)
   shape(pr,q,z+height,color,1.43,'',false)
   for(let i=1;i<q.length;i++){
     const a=q[i-1],b=q[i],n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/20))
     for(let j=0;j<=n;j++){
       const p=interp(a,b,j/n)
       seg(pr,[...p,z],[...p,z+height],color,.93)
     }
   }
 }
 function tree(pr,x,y,z,h=15,seed=0){
   seg(pr,[x,y,z],[x,y,z+h],'#9ec8cb',1.3)
   for(const [ox,oy,q] of [[.36,-.25,.79],[-.41,.21,.67],[0,.09,1]]){
     const a=seed*.81
     const b=oval(x+h*(ox*C(a)+oy*S(a)),y+h*(ox*S(a)-oy*C(a)),h*.39*q,h*.34*q,6)
     extrude(pr,b,z+h*q,z+h*q+3.6*q,{face:'#436e7f',wall:'#1b445e',edge:'#88c4cb',weight:.67})
   }
 }
 function lawn(pr,x,y,w,h,z=1){
   const q=slab(x,y,w,h)
   extrude(pr,q,z,z+2,{face:'#205051',wall:'#153744',edge:'#7cc8b9',weight:.86})
   const seed=rng(Math.floor(x*53+y))
   for(let i=0;i<Math.floor(w*h/1250)+2;i++)tree(pr,x+w*(seed()-.5)*.71,y+h*(seed()-.5)*.72,z+2,13+seed()*6,i)
 }
 function medical(pr,x,y,z,n=4){
   const a=loc(pr,x,y,z)
   module(a,0,0,0,n*18+12,45,13,darkStyle)
   for(let i=0;i<n;i++){
     const u=(i-(n-1)*.5)*18
     module(a,u,0,14,13,28,2,{...topStyle,edge:'#b3ebd1'})
     module(a,u,-9,16,12,7,4,ivoryStyle)
   }
   const p=a([0,0,34])
   dot(p[0],p[1],13,'#103349')
   line(p[0]-7,p[1],p[0]+7,p[1],green,4);line(p[0],p[1]-7,p[0],p[1]+7,green,4)
 }
 function antenna(pr,x,y,z,k,offset=0,lit=0){
   const a=loc(pr,x,y,z),ink=k>.66?green:gold
   module(a,0,0,0,24,19,7,darkStyle)
   module(a,0,0,7,16,15,8,ivoryStyle)
   mast(a,0,0,52,8)
   for(let j=0;j<4;j++)shape(a,oval(0,0,8-j*.86,8-j*.86,9),24+j*6,j%2?gold:hue,1.27)
   const p=a([0,0,51])
   if(lit)hotspot(p,29,ink,lit,offset)
   flash(a,0,0,52,k>.66?green:red,4.4,offset)
   return p
 }
 function sideMarker(p,i,t0,now,phase,left=true){
   const ink=phase>.7?green:gold
   const progress=phase>.7?word('已重置','ONLINE'):word('重置安保节点','RESET NODE')
   target(p,24,ink,i)
   tag(p,word('节点 ','NODE ')+i,progress,(left?-1:1)*(portrait?60:136),left?-32:-69,ink,ramp(now,t0,t0+.43))
 }
 function powerCounter(label,n,items,amt){
   const x=W*.943,y=H*.145
   alpha(amt,()=>{
     text(label,x,y,portrait?23:19,P.text,'right',W*.38,630)
     const w=portrait?34:31,gap=8,v=y+21
     for(let j=0;j<n;j++){
       const q=items[j],a=x-(w+gap)*(n-j)
       path([[a,v],[a+9,v-9],[a+w,v-9],[a+w-9,v]],color(green,.63),1.19,color(green,.12),true)
       if(q>0)path([[a,v],[a+9,v-9],[a+w*q,v-9],[a+w*q-9,v]],green,1.13,green,true)
     }
   })
 }
 // Six med-room references are building-level waypoints. A bed count is
 // shown only where independent sources describe it. No regen guarantee.
 function aid(a,index,where,dx,dy,k,label=word('医疗站','Med station')){
   alpha(k,()=>{
     const [x,y]=a,spin=clock*.66,r=17
     hold(a,25)
     glow(x,y,48,green,.45)
     dot(x,y,16,'#032c2d')
     for(let j=0;j<3;j++){
       const theta=spin+j*tau/3
       ring(x,y,22,green,1.75,theta,theta+1.33)
     }
     line(x-r*.61,y,x+r*.61,y,green,5.1);line(x,y-r*.61,x,y+r*.61,green,5.1)
     tag([x+(dx>0?19:-19),y],label,where,dx,dy,green,k)
   })
 }
 // Non-interactive fly-past. The first inverter is off, but the airspace
 // remains restricted. These symbols convey pursuit, not clearance to fly.
 function flypast(t){
   const a=fade(t,35.91,38.63,.38)
   if(a<=0)return
   alpha(a,()=>{
     const y=portrait?H*.265:H*.283
     const track=approach([W*1.035,y+45],[-.055*W,y+67],-2.79,-3.55,.43)
     const phase=limit((t-35.91)/2.54)
     for(const [lag,ink,k,offset] of [[0,red,.96,-5],[.152,P.blue,1.11,9]]){
       const u=limit(phase-lag)
       if(u<=0||u>=1)continue
       const trail=Array.from({length:15},(_,j)=>runner(track,u-(1-j/14)*.146).xy)
       for(let j=1;j<15;j++){
         const [x0,y0]=trail[j-1],[x1,y1]=trail[j]
         const h=offset
         line(x0,y0+h,x1,y1+h,color(ink,j*.048),.78+j*.14)
       }
       const {xy,heading}=runner(track,u)
       const pos=[xy[0],xy[1]+offset]
       hold(pos,26);arrow(pos,heading,k,ink)
     }
     const x=portrait?W*.208:W*.364,v=portrait?H*.196:H*.159
     const width=portrait?339:326
     screenBlocks.push([x-8,v-14,x+width,v+14])
     const labels=[word('十字军安保','CRUSADER'),word('九尾','NINE TAILS')]
     const fb=gradient(x-8,v,x+width,v,[[0,'#051726dd'],[1,'#05172612']])
     rect(x-8,v-17,width,34,fb)
     for(let i=0;i<2;i++){
       const xx=x+i*(width/2),tone=i?red:P.blue
       dot(xx+10,v,4.8,tone)
       text(labels[i],xx+23,v,portrait?21:19,tone,'left',width*.46,660)
     }
   })
 }


 const lowerPoints=[[-47,75],[39,75]],upperPoints=[[46,-16],[87,-131]]
 function solankiDeck(pr,t,q,level){
   for(const [x,y,r] of [[0,273,33],[-125,-44,24],[0,-260,37],[116,-47,51],[312,-47,43]])thruster(pr,x,y,r,-38)
   flange(pr,solankiHull,3)
   for(const side of [-1,1]){
     const s=side*31
     for(let i=0;i<3;i++)module(pr,s,279+i*34,2,17,27,11,i===1?topStyle:mainStyle)
     shape(pr,[[s,355],[s,320],[s,270],[s*.57,229],[s*.53,174]],4,pearl,1.6,'',false)
     for(let i=0;i<3;i++)module(pr,s+side*4,229-i*29,2,29,21,8,darkStyle)
     for(const iy of [179,215])lawn(pr,s-3,iy,22,22,10)
     flash(pr,s,356,13,hue,1.65)
   }
   pads(pr,-113,-52,2,43)
   for(let i=0;i<4;i++)module(pr,i*42+90,-2,2,37,43,13+i%2*8,glassStyle)
   for(const x of [-39,34])for(let i=0;i<2;i++)module(pr,x,102+i*34,1,31,24,21-i*12,mainStyle)
   lawn(pr,13,135,12,69)
   lawn(pr,-20,128,13,55)
   // Low island's long raised western work area and paired opposing nodes.
   const island=[[-21,151],[-41,152],[-58,74],[-58,13],[-46,-9],[-18,-9],[-2,11],[-2,76]]
   extrude(pr,island,1,16,glassStyle)
   shape(pr,island,17,pearl,1.5)
   lawn(pr,-29,41,40,51,16)
   elevator(pr,-29,7,18,15)
   module(pr,34,42,1,23,31,27,glassStyle)
   for(let i=0;i<3;i++)module(pr,-7+i*23,206+i*8,1,15,7,8,topStyle)
   for(const [x,y,z] of [[-18,206,11],[26,152,18],[-48,84,17],[44,88,2],[-21,54,17],[44,51,4]])module(pr,x,y,z,9,8,6,{...topStyle,edge:'#78d6ff'})
   for(let i=0;i<8;i++)seg(pr,[-38-i*.02,258+i*13,6],[39,258+i*13,6],'#99cddd64',1)
   // Broad northern platform and eastern spur.
   shape(pr,[[25,4],[58,4],[99,-27],[223,-27],[286,-39]],3,'#aedbe083',2.4,'',false)
   for(let i=0;i<3;i++)module(pr,-35+i*36,-61,1,23,32,13+i*6,mainStyle)
   const c=slab(267,-53,155,63,16)
   extrude(pr,c,2,20,topStyle)
   shape(pr,c,21,pearl,1.3)
   lawn(pr,240,-56,77,44,21)
   elevator(pr,311,-48,20,22)
   for(const x of [-34,23])module(pr,x,-278,1,21,55,23,glassStyle)
   if(!level){
     // Keep the far platform wireframe visible above the first lift.
     shape(pr,slab(96,-104,173,156),1,hue,1.25,'',true,[4,6])
     for(let s=0;s<4;s++)module(pr,33+s*31,-152,1,25,46,19,darkStyle)
   }
 }
 function solankiUpper(pr){
   const floor=[[-56,-21],[-49,-73],[-54,-165],[-33,-253],[22,-245],[39,-187],[178,-187],[188,-172],[188,-111],[159,-95],[148,-39],[102,-10],[90,12],[-40,18]]
   extrude(pr,floor,-16,-3,mainStyle)
   extrude(pr,floor,-3,0,landingStyle)
   shape(pr,[[9,4],[26,-46],[25,-146],[116,-149]],1,hue,1,'',false)
   module(pr,-29,6,0,42,34,4,glassStyle)
   medical(pr,-26,-34,1)
   for(const [x,y] of [[18,-10],[62,-56],[117,-130],[61,-150]])lawn(pr,x,y,22,29,1)
   // Obstructed upper enclosure and second enclosure with two approaches.
   module(pr,25,2,0,19,18,10,mainStyle)
   module(pr,25,0,10,10,10,6,glassStyle)
   fence(pr,[[25,-46],[78,-46],[78,7],[25,7],[25,-46]],0,21)
   fence(pr,[[57,-107],[57,-165],[122,-165],[122,-146]],0,16)
   fence(pr,[[122,-124],[122,-107],[99,-107]],0,16)
   fence(pr,[[74,-107],[57,-107]],0,16)
   module(pr,-24,-119,1,57,77,37,mainStyle)
   module(pr,-17,-123,38,42,34,11,glassStyle)
   module(pr,116,-79,1,54,34,19,topStyle)
   module(pr,53,-75,1,29,28,21,glassStyle)
   module(pr,151,-132,0,31,64,31,topStyle)
   elevator(pr,142,-133,31,29)
   lawn(pr,-5,-202,57,64,0)
   for(let i=0;i<3;i++)module(pr,69+21*i,-178,0,15,12,18,glassStyle)
 }
 function mortar(pr,t,active){
   const n=clock%1.24/1.24
   alpha(active,()=>{
     const q=[[18,206,15],[-18,327,7]]
     const track=Array.from({length:19},(_,i)=>{
       const f=i/18,pt=interp(q[0],q[1],f);pt[2]+=S(f*Math.PI)*65;return pr(pt)
     })
     path(track,'#ff9c73ba',1.67,'',false,[5,4])
     const p=runner(track,n)
     glow(...p.xy.slice(0,2),14,red,.7)
     dot(...p.xy.slice(0,2),3.8,red)
     hotspot(track.at(-1),32,red,.89)
     target(track[0],23,red)
   })
 }
 function solanki(t){
   const s=deckScale(),enter=ramp(t,17.29,18.81),arrival=ramp(t,18.52,20.77),split=ramp(t,20.84,23.28)
   const a=ramp(t,23.16,23.82),b=ramp(t,23.55,24.29),exit=ramp(t,23.94,25.09)
   const lift=ramp(t,24.74,26.17),rise=ramp(t,25.05,26.49),hike=ramp(t,26.51,28.45),hike2=ramp(t,28.74,30.57),loft=ramp(t,30.58,31.87)
   const first=ramp(t,28.21,28.89),second=ramp(t,30.28,30.93)
   const base=portrait?1.47:1.35
   const curr=mix(base,2.01,arrival)+split*.39-(exit*.44)
   const z=lift*113,baseAim=interp([0,232,4],[0,108,4],arrival)
   const shift=interp(baseAim,[-26,32,0],exit)
   const focal=interp(shift,[-2+46*hike+47*hike2,-23-38*hike-56*hike2,113],lift)
   const yaw=mix(-.40,-.03,arrival)+.045*S(clock*.68)-.13*lift+.25*hike2
   const p=pinDeck(camera([W*.49,H*.516],s*mix(curr*(.8+.2*enter),2.68,lift),yaw,mix(.73,1.23,arrival)-.31*lift+.16*hike,focal),[0,364,17],solankiPier(),ramp(t,19.35,18.36))
   grid(p,0,0,-41,912,43,'#78bbe32d')
   const raised=loc(p,0,0,z)
   alpha(1-.75*rise,()=>solankiDeck(p,t,arrival,lift>.01))
   alpha(ramp(t,17.29,17.9)*ramp(t,26.06,24.91),()=>{
     const x=ramp(t,19.55,20.54)
     const approach=p([1,365,6])
     port('solanki',p([0,364,17]),portrait?-3.10:-3.31,.76)
     tag(approach,word('穿梭机靠站','Landing'),word('索兰奇','SOLANKI'),portrait?-87:-118,portrait?-72:-32,hue,fade(t,17.63,19.28))
     alpha(1-ramp(t,20.03,21.2),()=>{
       sentry(p,[[-25,206,32],[28,224,19],[19,201,14,1.21],[-13,239,5]],[-10,329,6])
       mortar(p,t,1-x)
       tag(p([18,206,15]),word('迫击炮火力点','Mortar team'),word('九尾','NINE TAILS'),portrait?74:153,-35,red,fade(t,17.9,20.99))
     })
     alpha(fade(t,19.25,23.32),()=>sentry(p,[[-53,142,25],[-28,115,8],[41,130,23],[24,97,6]],[-4,203,4],.86))
     alpha(ramp(t,19.55,20.76),()=>{
       lowerPoints.forEach(([x,y],i)=>{
         const h=i===0?16:2,phase=i?b:a
         const pin=antenna(p,x,y,h,phase,i,1-phase)
         sideMarker(pin,i+1,20.28+i*.31,t,phase,!i)
       })
     })
     if(t<21.41)alpha(ramp(t,18.15,18.79)*(1-ramp(t,20.84,21.41)),()=>unit(p,[[0,355,12],[-7,313,5],[7,259,5],[-11,237,5],[8,193,5],[7,162,5]],arrival,.92))
     alpha(fade(t,20.85,24.67,.44),()=>{
       unit(p,[[7,162,5],[-13,138,5],[-36,110,16],[-38,83,21]],split,1,0,2)
       unit(p,[[9,170,5],[16,125,5],[29,86,6]],split,.99,2,2)
     })
     alpha(ramp(t,23.99,24.55),()=>{
       const xp=p([-29,7,33])
       tag(xp,word('升至医疗区','Medical lift'),word('节点已恢复','NODES ONLINE'),portrait?-49:-128,-71,hue,b)
       unit(p,[[-5,76,17],[-12,37,16],[-29,12,30]],exit,.89)
     })
   })
   if(lift>0)alpha(ramp(t,24.74,25.18),()=>{
     for(const x of [-44,-14])for(const y of [-4,18])seg(p,[x,y,24],[x,y,z+10],green,1.4)
     elevator(p,-29,7,z)
   })
   alpha(ramp(t,24.89,26.04),()=>{
     solankiUpper(raised)
     const mp=raised([-26,-34,35])
     aid(mp,1,word('4 张医疗床  /  红色补给箱','4 BEDS  /  RED CRATES'),portrait?-49:-112,-152,fade(t,25.4,28.27))
     alpha(fade(t,26.08,28.38),()=>sentry(raised,[[34,-26,8],[59,-36,2],[70,-22,5],[56,-3,11]],[8,2,7]))
     alpha(fade(t,27.41,30.31),()=>sentry(raised,[[75,-129,4],[113,-111,12],[95,-147,1]],[78,-82,4]))
     upperPoints.forEach(([x,y],i)=>{
       const phase=i?second:first
       const pin=antenna(raised,x,y,1,phase,i,ramp(t,26,26.8)*(1-phase))
       sideMarker(pin,i+1,26.51+i*1.7,t,phase,!i)
     })
     alpha(ramp(t,29.5,28.65),()=>unit(raised,[[-29,7,4],[2,8,5],[22,1,18],[25,0,22],[40,-9,3]],hike,.98))
     alpha(fade(t,28.68,31.38),()=>unit(raised,[[44,-10,3],[82,-34,3],[87,-72,3],[88,-121,3]],hike2,.97))
     alpha(ramp(t,30.5,31.14),()=>{
       const e=raised([142,-133,55])
       aid(e,2,word('楼顶电梯楼内','ROOF LIFT BUILDING'),portrait?51:105,89,ramp(t,30.4,31.08))
       unit(raised,[[100,-132,5],[128,-131,33],[140,-132,50]],loft,.88)
     })
   })
   vignette()
   const lower=ramp(t,25.59,25.18)
   heading('03','索兰奇  /  下层','Solanki  /  Lower deck','01  /  SOLANKI',lower*enter)
   heading('04','索兰奇  /  上层','Solanki  /  Upper deck','01  /  SOLANKI',1-lower)
   powerCounter(word('安保节点','SECURITY NODES'),2,lift>.52?[first,second]:[a,b],fade(t,20.49,31.71))
 }


 function keycard(p,scale,a,turn=0){
   g.save();g.translate(...p.slice(0,2));g.scale(scale,scale);g.rotate(turn)
   alpha(a,()=>{
     glow(0,0,51,gold,.43)
     path(panel(-20,-31,40,62,5),P.warm,1.86,'#2a332e',true)
     rect(-17,-27,34,8,P.hot);rect(-14,13,27,3,P.warm);rect(-14,18,15,2,P.hot)
     brackets(-12,-9,15,13,3,P.hot)
     for(let j=0;j<3;j++)rect(7+3*j,-6,1.4,8,P.warm)
   })
   g.restore()
 }
 // Abstract IFFI cut-in, drawn above the current deck. The callout shows a
 // handover of control, not a facsimile of the game's terminal or a prompt.
 function inverter(p,f,n){
   const ink=f>.83?green:gold
   const m=loc(p,0,0,2)
   extrude(m,slab(0,0,42,38),0,8,topStyle)
   module(m,0,-7,8,23,19,29,mainStyle)
   for(const x of [-13,13]){
     module(m,x,-2,8,8,15,47,ivoryStyle)
     const v=m([x,4,48]);flash(m,x,0,56,ink,2.7,x)
     seg(m,[x,6,17],[x,6,48],ink,2)
   }
   module(m,0,0,38,27,11,27,darkStyle)
   shape(m,[[-10,6,42],[10,6,42],[10,6,61],[-10,6,61]],0,ink,1.55,color(ink,.57))
   const label=m([0,0,51])
   const rr=31+24*f
   ring(...label.slice(0,2),rr,color(ink,.42),2)
   ring(...label.slice(0,2),rr,ink,2.8,-1.57,-1.57+tau*f)
   target(label,rr*1.44,ink,n)
   hotspot(m([0,0,3]),50,ink,1-f*.51,n)
   return label
 }
 function roof(t,level){
   const single=level===1,start=single?31.54:55.97,span=single?6.58:6.02
   const f=limit((t-start)/span),a=ramp(f,0,.26),kill=ramp(f,.29,.41),obtain=ramp(f,.39,.67)
   const end=ramp(f,.67,.83),arrival=ramp(f,.54,.78),clear=ramp(f,.81,1)
   const aim=interp([-81,7,-45],[21,-6,39],a)
   const pr=pinDeck(camera([W*.49,H*.531],deckScale()*mix(1.88,3.26,arrival),.13-a*.26+obtain*.18+.06*S(clock*.55),mix(.93,.5,arrival),interp(aim,[53,11,34],arrival)),[153,-56,44],worldPos(level),single?ramp(t,36.22,37.08):ramp(t,60.17,61.06))
   grid(pr,0,0,-95,729,43)
   const hull=single?[[-210,13],[-158,-72],[-66,-94],[145,-92],[213,-55],[210,34],[58,99],[-114,113],[-193,77]]:slab(0,0,498,268,66)
   flange(pr,hull,2)
   for(const x of [-145,-78,78,153]){
     module(pr,x,-53,1,35,33,22,topStyle)
     module(pr,x,-53,23,19,30,9,glassStyle)
   }
   if(!single){
     pads(pr,-155,-102,1,32)
     pads(pr,169,-101,1,32)
   }
   fence(pr,[[-172,-60],[-61,-83],[136,-82],[176,-56]],0,14)
   shape(pr,oval(34,2,65,61,41),2,'#94dce6a0',1.55,'',true,[12,5])
   for(let i=1;i<7;i++){
     const x=-105+37*i
     shape(pr,slab(x,65,29,22,2),1,'#a8dcec63',1.16)
   }
   lawn(pr,-93,-58,36,43)
   for(const x of [-44,-1,47])module(pr,x,31,2,18,12,9,mainStyle)
   for(const x of [-110,106])for(let j=0;j<4;j++)module(pr,x,54-j*17,0,17,11,10,topStyle)
   elevator(pr,-153,18,1,18)
   port(single?'roof1':'roof2',pr([153,-56,44]),single?.63:-.72,.85)
   const enemy=pr([-14,-24,17]),term=inverter(loc(pr,53,7,0),end,level)
   const hostile=single?[[-60,-18,6],[-53,0,11],[4,25,5],[70,-6,5]]:[[-98,-25,3],[-42,14,3],[23,-16,2],[10,-43,2],[63,31,2]]
   alpha(1-kill,()=>{
     sentry(pr,hostile,[-131,21,2])
     actor(enemy,2.41,false,1.43,.65)
     target(enemy,29,red)
     tag(enemy,single?word('雷米·凯特尔','Remy Kettle'):word('阿特·开尔文','Art Kelvin'),word('九尾  /  门禁卡','NINE TAILS  /  KEYCARD'),portrait?-85:-133,-115,red,ramp(f,.04,.11))
   })
   if(!single){
     alpha(fade(f,.06,.61,.11),()=>{
       const wave=quadr([W*.913,H*.61],[W*.319,H*.276],[-183,-121])
       const j=runner(wave,ramp(f,.06,.66))
       path(wave,'#ff8e855c',1.1,'',false,[4,5])
       arrow(j.xy,j.heading,.93,red)
       tag(j.xy,word('空中支援','Air support'),word('九尾','NINE TAILS'),portrait?56:100,-69,red,fade(f,.14,.49,.09))
     })
   }
   const pos=unit(pr,[[-138,19,11],[-87,6,8],[-44,-17,8],[-10,-21,6],[18,-3,3],[38,13,6]],.64*ramp(f,.04,.37)+.36*ramp(f,.44,.65),.98)
   alpha(fade(f,.31,.84,.097),()=>{
     const v=quadr(enemy,term,[9,-103])
     const m=vector(v,obtain,gold,1.72)
     keycard(m.xy,1.14,1,-.24+.32*obtain)
   })
   tag(term,'IFFI  0'+level,end>.83?word('转换器已离线','SIGNAL WEAKENED'):word('敌我识别转换器','IFF INVERTER'),portrait?81:157,-25,end>.83?green:gold,ramp(f,.2,.45))
   if(end>.1){
     alpha(end,()=>{
       const [x,y]=term
       const rad=72+Math.pow(ramp(f,.7,1),1.38)*W*.872
       ring(x,y,rad,color(green,.7*(1-clear)),2.6)
       ring(x,y,rad*.91,color(green,.36*(1-clear)),1.7)
     })
   }
   vignette()
   heading(single?'05':'08',single?'索兰奇  /  楼顶':'哈特莫尔  /  楼顶',single?'Solanki  /  Roof':'Hartmoore  /  Roof',single?'01  /  SOLANKI':'02  /  HARTMOORE')
   powerCounter(word('转换器','INVERTERS'),3,single?[end,0,0]:[1,end,0],1)
 }
 function aerial(t,a,b,n){
   const amt=fade(t,a,b,.87),u=ramp(t,a+.77,b-.58)
   alpha(amt,()=>network(t,n,u,amt,n===3))
 }


 // A pilot-scale overlay for the Ironclad cross-section.
 function walker(pr,x,y,z,a,scale,lit=green){
   const v=loc(pr,x,y,z,scale,a)
   for(const s of [-1,1]){
     module(v,-2,s*9,0,17,8,5,mainStyle)
     module(v,-4,s*8,5,8,9,16,glassStyle)
     module(v,2,s*8,19,14,12,7,ivoryStyle)
     seg(v,[0,s*14,6],[7,s*12,18],pearl,1.47)
     seg(v,[7,s*12,17],[-4,s*9,29],pearl,1.37)
     module(v,-2,s*15,26,11,13,9,topStyle)
     module(v,-12,s*16,27,22,6,4,mainStyle)
     flash(v,-18,s*16,30,lit,1.29)
   }
   module(v,0,0,22,20,16,14,mainStyle)
   module(v,-4,0,36,11,12,6,glassStyle)
   seg(v,[-9,-4,40],[-9,4,40],lit,2.2)
 }
 // The commander tour owns the ship plan. Keep a single set of dimensions,
 // contours, independently docked command pod and cargo compartment meshes.
 // Local units below are metres until transformed by the enclosing camera.
 const tour=window.CommandTour?.compile?.('ironclad')
 const ship=tour?.hull,diagram=window.CommandTourSpec
 const cargo=ship?.decks.find(deck=>deck.id==='cargo')
 const walkers=[[33,6.35],[33,-6.35],[49,6.35],[49,-6.35]]
 const sourceWidth=2.93
 const routes=cargo?.rooms.map(room=>({room,contour:diagram.compartment(room),grids:diagram.grids(room)}))||[]
 const extendX=v=>(v-(ship?.length||117)*.5)*sourceWidth
 function freight(p,reveal,picked){
   if(!ship||!tour?.body||!cargo||!routes.length)return null
   const pr=loc(p,extendX(0),0,2,sourceWidth)
   const colored=f=>f.ink?gold:hue
   const z=cargo.z
   const skin=tour.body.faces.map(f=>[pr(f.mid)[2],f]).sort((a,b)=>a[0]-b[0])
   const cutaway=reveal>.001
   // The body is shown intact for identification. A moving optical section
   // reveals only the cargo compartment. No false opening in the bow.
   for(const [depth,f] of skin){
     const [x,y,height]=f.mid
     const tone=colored(f)
     const cover=height>z+1&&x>11&&x<70&&Math.abs(y)<14.3
     const transparent=cutaway&&cover?1-.87*reveal:1
     const glow=limit((f.k*1.3+f.shine*.37),0,1)
     const c=f.ink?[107,75,39]:[25,72,92]
     const fill='rgba('+c.map((v,i)=>Math.round(v+glow*(f.ink?62:[51,62,57][i]))).join(',')+','+transparent+')'
     const edge=color(tone,(.24+.46*f.shine)*transparent)
     path(f.points.map(pr),edge,f.weight,fill,true)
   }
   for(const q of tour.body.edges)path(q.map(pr),'#b2edf5cc',1.11)
   for(const part of ship.parts.slice(1)){
     shape(pr,part,17,'#ffc88edf',1.43,'#5d432967')
   }
   for(const m of [-1,1]){
     for(const [x,y,r] of ship.engines){
       if(!y&&m===1)continue
       const a=pr([x,m*y,10.6])
       glow(a[0],a[1],r*4.4,'#ff9654',.41)
       seg(pr,[x,m*y-r*.53,12],[x,m*y+r*.53,12],gold,1.73)
     }
   }
   if(cutaway){
     alpha(reveal,()=>{
       const floor=loc(pr,0,0,z)
       for(const lane of cargo.lanes){
         const points=Array.from({length:lane.xy.length/2},(_,i)=>[lane.xy[i*2],lane.xy[i*2+1],.2])
         shape(floor,points,.2,'#65ebd98f',3.2,'',false)
       }
       for(const {room,contour,grids} of routes){
         const c=room.kind==='grid'?hue:room.kind==='lift'?gold:'#99c1cc'
         const obscure=['rear','eng'].includes(room.kind)
         shape(floor,contour,.28,color(c,obscure?.5:.87),1.25,obscure?'#0a1f36b8':'#092936eb')
         for(const [x,y,l,w] of grids){
           const x0=x-l*.625,y0=y-w*.625
           for(let i=1;i<l;i++)seg(floor,[x0+i*1.25,y0,.4],[x0+i*1.25,y0+w*1.25,.4],'#85ddef65',.79)
           for(let j=1;j<w;j++)seg(floor,[x0,y0+j*1.25,.4],[x0+l*1.25,y0+j*1.25,.4],'#85ddef65',.79)
         }
       }
       const cut=20+reveal*45
       if(reveal<.99)shape(pr,[[cut,-12,z],[cut,12,z],[cut,12,17],[cut,-12,17]],0,hue,1.12,'#5fe0f23e')
       for(const [x,y] of walkers){
         const c=picked>.5?green:gold
         const marker=pr([x,y,z+.72])
         glow(marker[0],marker[1],26,c,.38)
         walker(pr,x,y,z+.55,0,.092,c)
         const f=pr([x,y,z+4.8])
         brackets(f[0]-18,f[1]-16,36,32,5,c,1.35)
       }
     })
   }
   return pr
 }
 function board(t){
   const e=deckScale(),v=ramp(t,42.28,43.95),up=ramp(t,43.33,44.76)
   const run=ramp(t,44.48,46.89),open=ramp(t,44.87,46.08),pilots=ramp(t,46.75,47.98)
   const zoom=portrait?2.13:2.77
   const head=mix(-.2,portrait?.61:-.43,up)+.28*open
   const p=pinDeck(camera([W*.50,H*.51],e*mix(1.11,zoom,up)*mix(1,1.085,open),head,mix(.665,1.21,open),interp([-298,64,0],[-49+run*31,2,133],up)),[-510,43,2],worldPos(2),ramp(t,43.2,42.13))
   grid(p,0,0,-59,920,51)
   const island=loc(p,-281,42,-9)
   alpha(1-up*.91,()=>{
     flange(island,slab(0,0,523,238),1)
     for(let i=0;i<5;i++){
       module(island,-141+i*63,5,0,48,47,i%3?47:25,i%3?mainStyle:topStyle)
       module(island,-133+57*i,55,0,39,45,29,glassStyle)
     }
     lawn(island,-71,-76,212,41)
     for(const x of [-183,31,157])mast(island,x,-91,44,6)
     elevator(island,-38,-48,0,49)
     port('hart',island([-229,1,11]),-.76,.87)
     sentry(island,[[-144,-41,3],[-151,26,5],[-92,4,27],[-17,-22,11]],[-161,-52,4])
     alpha(ramp(t,42.09,42.57),()=>unit(island,[[-212,-34,2],[-178,-73,4],[-74,-55,4],[-38,-48,42]],v,.89))
     aid(island([-38,-48,53]),3,word('铁甲停靠楼内','BELOW THE IRONCLAD'),portrait?-83:106,portrait?91:-109,ramp(t,42.26,42.91))
   })
   const plane=loc(p,0,0,106)
   alpha(ramp(t,43.26,44.41),()=>{
     for(const y of [-19,11])for(const x of [-333,-305])seg(p,[x,y,6],[x,y,101],'#87e4fdaf',1.4)
     const h=[[-341,-101],[-227,-111],[-172,-109],[-111,-137],[83,-137],[224,-87],[227,95],[101,127],[-139,128],[-202,92],[-313,96],[-353,31]]
     flange(plane,h,2);elevator(plane,-319,0,0,12)
     for(const y of [-61,63])for(let j=0;j<3;j++)module(plane,-275+j*24,y,1,19,27,14,glassStyle)
     const onboard=freight(plane,open,pilots)
     if(!onboard){
       // A missing optional tour bundle must never substitute a generic hull.
       tag(plane([0,0,20]),word('铁甲货舱','Ironclad cargo bay'),'ATLS / IKTI',93,-54,green,1)
       return
     }
     const top=onboard([33,-11,16.8]),floor=cargo.z
     tag(top,word('铁甲  /  顶部入口','Ironclad  /  Top entry'),word('从上方进入货舱','DROP INTO THE BAY'),portrait?86:-85,portrait?-113:-95,gold,fade(t,43.46,46.74))
     alpha(1-ramp(t,44.81,45.62),()=>sentry(plane,[[-209,-29,5],[-194,-7,7],[-210,28,6]],[-297,1,3]))
     alpha(fade(t,45.15,47.05,.39),()=>sentry(onboard,[[56,-4,5],[63,6,6],[43,-8,5]],[38,1,5],.36))
     const roof=2+16.6*sourceWidth,deck=2+(floor+1.32)*sourceWidth
     const entry=extendX(33),end=extendX(39)
     const journey=[[-304,0,8],[-214,0,8],[extendX(5),0,roof],[entry,0,roof],[entry,0,deck],[end,0,deck]]
     alpha(1-pilots,()=>unit(plane,journey,run,.788))
     alpha(ramp(t,46.7,47.66),()=>{
       for(let i=0;i<4;i++){
         const [x,y]=walkers[i]
         actor(onboard([x,y,floor+5.5]),Math.PI,true,.71,i)
       }
       tag(onboard([33,7,5.3]),word('机甲  × 4','Four walkers'),'ATLS  /  IKTI',portrait?-55:-76,portrait?164:117,green,pilots)
     })
   })
   vignette()
   heading('07','哈特莫尔  /  登舰','Hartmoore  /  Boarding','02  /  HARTMOORE')
 }
 function course(p){
   for(const [x,y] of [[-445,-10],[-160,57],[39,-14],[214,-39],[437,-18]])thruster(p,x,y,58,-37)
   flange(p,hartHull,3)
   // Right side of chart is the start. The golf course leads westward on the
   // drawing; the first marker is on the operator's left, second far right.
   pads(p,-456,-5,1,54)
   for(let i=0;i<4;i++){
     module(p,-320+i*71,12,0,58,68,34+i*9,glassStyle)
     module(p,-312+i*69,18,36+i*9,30,39,9,mainStyle)
   }
   for(let j=0;j<3;j++)module(p,-336+j*69,93,0,51,76,22,topStyle)
   lawn(p,-285,-44,124,35)
   elevator(p,-26,-64,2,42)
   lawn(p,280,-29,188,49)
   lawn(p,453,-19,114,53)
   for(const [x,y,w,l] of [[341,-6,35,19],[227,18,23,17],[477,-35,31,17],[292,-63,35,11],[156,11,38,21]]){
     shape(p,oval(x,y,w,l,13),3,'#6baeb2',1.2,'#23596a')
     shape(p,oval(x-4,y,w*.65,l*.75,15),3.2,'#6ebdc669',1)
   }
   for(const q of [ [[507,-56],[311,-47],[210,-43],[129,-32],[96,-71]], [[534,6],[474,14],[351,11],[228,25],[91,28],[68,-44]] ])shape(p,q,5,'#b1d6d2ad',1.88,'',false)
   fence(p,[[552,-16],[573,-64],[547,-79],[546,-136]],0,12)
   for(let i=0;i<6;i++)module(p,104+(i%2)*41,-55-32*Math.floor(i/2),1,32,27,18+i*2,topStyle)
   module(p,337,37,0,55,59,25,mainStyle)
   module(p,342,43,25,31,31,5,topStyle)
   module(p,174,-124,0,37,43,14,mainStyle)
   spire(p,128,-92,22,75,21,709)
   for(const x of [69,220,324,380,474])tree(p,x,-59,3,13,x)
   elevator(p,44,22,2,23)
 }
 function fairway(t){
   const s=deckScale(),depart=ramp(t,48.21,49.81),split=ramp(t,49.67,51.47)
   const north=ramp(t,51.23,53.14),drive=ramp(t,53.18,55.93),lift=ramp(t,55.1,56.3)
   const a=ramp(t,51.26,51.93),b=ramp(t,52.96,53.72)
   const center=interp([379,-17,21],[220,-40,17],north)
   const aim=interp(center,[15,-9,5],drive),angle=portrait?.91:.09
   const p=camera([W*.506,H*.503],s*(1.56+split*.27+drive*.26),angle+S(clock*.49)*.067,.939+.16*split-.28*lift,aim)
   grid(p,0,0,-77,903,56)
   course(p)
   const wh=loc(p,637,-44,18,.48,.0)
   freight(wh,0,1)
   const left=antenna(p,342,47,29,a,1,1-a),right=antenna(p,168,-124,14,b,2,1-b)
   alpha(fade(t,48.24,50.93),()=>sentry(p,[[467,2,2],[439,-51,6],[412,6,3],[353,19,31]],[509,3,5],.78))
   alpha(fade(t,50.1,52.81),()=>sentry(p,[[258,-28,3],[199,-42,8],[178,-69,4],[115,-103,38]],[325,12,4]))
   alpha(fade(t,52.43,55.24),()=>sentry(p,[[95,11,9],[79,-36,3],[18,4,14],[68,23,3]],[129,-5,6]))
   const pos=unit(p,[[543,-22,11],[459,-18,8],[374,-4,8],[340,31,31],[298,-11,8],[220,-14,7],[179,-51,11],[159,-114,18],[103,-62,21],[59,-18,5],[43,15,17]],.18*depart+.152*split+.408*north+.26*drive,.98)
   alpha(1-drive,()=>{
     target(left,23,a>.6?green:gold)
     tag(left,word('节点 1','Node 1'),a>.6?word('已重置','RESET'):word('左手边低楼','LEFT  /  ROOF'),portrait?0:69,132,a>.6?green:gold,fade(t,48.96,53.58))
   })
   alpha(ramp(t,50.33,51.84),()=>{
     target(right,23,b>.6?green:gold)
     tag(right,word('节点 2','Node 2'),b>.6?word('已重置','RESET'):word('右前方高塔旁','RIGHT  /  TOWER'),portrait?91:139,-69,b>.6?green:gold,fade(t,50.83,55.47))
   })
   const liftSpot=p([44,22,28])
   aid(liftSpot,4,word('球场尽头  /  电梯楼内','FAIRWAY  /  LIFT BUILDING'),portrait?-65:-119,113,ramp(t,53.57,54.25))
   alpha(lift,()=>hotspot(liftSpot,39,green))
   vignette()
   heading('07B','哈特莫尔  /  球场','Hartmoore  /  Fairway','02  /  IKTI')
   powerCounter(word('安保节点','SECURITY NODES'),2,[a,b],fade(t,49.28,56.09))
 }


 function gangway(p,a,b,width=11){
   const [x,y,z=0]=a,[u,v,w=0]=b,d=Math.hypot(u-x,v-y),nx=(y-v)/d*width,ny=(u-x)/d*width
   const edges=[[x+nx,y+ny,z],[u+nx,v+ny,w],[u-nx,v-ny,w],[x-nx,y-ny,z]]
   shape(p,edges,0,hue,1.55,'#1b4152')
   for(let i=0;i<Math.floor(d/7);i++){
     const t=i/Math.floor(d/7)
     seg(p,interp(edges[0],edges[1],t),interp(edges[3],edges[2],t),i%4?'#759fa69f':'#c9e2e7b0',1.23)
   }
   for(let i of [0,3]){
     const j=i===0?1:2
     const [x,y,z]=edges[i],[u,v,w]=edges[j]
     seg(p,[x,y,z+7],[u,v,w+7],gold,1.04)
     for(let i=0;i<4;i++)seg(p,interp([x,y,z],[u,v,w],i/4),interp([x,y,z+7],[u,v,w+7],i/4),hue,1.23)
   }
 }
 function fighter(p,x,y,z){
   const v=loc(p,x,y,z,.55,.36)
   const hull=[[-58,0],[-17,-31],[37,-28],[55,-11],[56,12],[41,28],[-18,27]]
   extrude(v,hull,3,14,mainStyle)
   module(v,-11,0,13,51,18,11,topStyle)
   for(const s of [-1,1]){
     module(v,14,37*s,1,49,23,19,mainStyle)
     seg(v,[-43,s*8,9],[-69,s*18,8],pearl,2.41)
     flash(v,41,34*s,12,hue,2)
   }
 }
 function dock(pr){
   const upper=loc(pr,-315,-76,85)
   flange(upper,slab(0,0,245,216,38),2)
   pads(upper,-52,13,1,42)
   fighter(upper,-46,13,4)
   for(let i=0;i<5;i++)module(upper,-86+i*39,-64,0,27,33,17,mainStyle)
   module(upper,-84,70,0,43,28,21,glassStyle)
   module(upper,74,76,0,40,26,12,topStyle)
   for(const y of [-83,-39])mast(upper,92,y,42)
   for(const y of [13,51])for(const x of [-8,26])seg(upper,[x,y,-118],[x,y,0],pearl,1.23)
   elevator(pr,-306,-44,-32,120)
   const p=loc(pr,97,-20,0)
   for(const x of [-185,161])for(const y of [-52,36])thruster(p,x,y,37,-31)
   flange(p,bargeHull,2)
   module(p,-48,-28,0,178,82,32,mainStyle)
   module(p,-75,-39,32,97,46,28,glassStyle)
   for(let i=0;i<3;i++)mast(loc(p,-113+i*31,-41,63),0,0,19)
   module(p,113,-2,0,96,95,41,mainStyle)
   module(p,177,-7,0,44,57,31,topStyle)
   module(p,109,0,41,55,63,21,glassStyle)
   for(let i=0;i<5;i++)for(let j=0;j<2;j++)module(p,-122+i*43,33+18*j,0,38,16,17,j?mainStyle:topStyle)
   shape(p,oval(-180,0,42,49,20),4,gold,1.43,'',true,[6,4])
   shape(p,oval(-180,0,29,36,20),4,pearl,1.23)
   for(let j=0;j<6;j++){
     const a=j*tau/6
     module(p,-180+35*C(a),42*S(a),2,7,12,9,ivoryStyle)
   }
   module(pr,96,143,-27,175,66,17,darkStyle)
   medical(pr,94,141,-10,2)
   // The outer approach has a break between ramps.
   for(const [i,j] of [
     [[-314,-46,-32],[-229,-46,-27]],[[-226,-46,-27],[-181,73,-23]],[[-181,73,-23],[-82,123,-17]],
     [[-73,127,-17],[18,142,-10]],[[166,142,-9],[218,124,1]],[[227,119,3],[244,49,12]],
     [[244,49,12],[257,13,20]]
   ])gangway(pr,i,j,14)
   module(pr,267,7,20,14,27,28,ivoryStyle)
   seg(pr,[258,-3,21],[258,-3,49],P.text,3.13)
   seg(pr,[258,17,21],[258,17,49],P.text,3.13)
 }
 function barge(t){
   const u=ramp(t,66.19,67.47),s=ramp(t,67.12,68.26),v=ramp(t,68.02,70.42),h=ramp(t,70.66,72.63)
   const e=deckScale(),head=portrait?.95:-.07
   const aim=interp([-168,-13,30],[31,54,0],v)
   const p=pinDeck(camera([W*.501,H*.512],e*mix(1.22,1.53,h)+.07*u,head-.13*(1-u)-.11*h,.74+v*.31,interp(aim,[134,41,5],h)),[-389,-21,99],worldPos(3),ramp(t,67.23,66.19))
   grid(p,0,0,-110,803,49)
   dock(p)
   port('admin',p([-389,-21,99]),1.31,.81)
   const high=p([-353,-64,96]),a=p([-80,-17,4]),b=p([91,142,19]),c=p([263,9,44])
   alpha(fade(t,65.46,68.57,.45),()=>{
     tag(high,word('黑弯刀旁','By the Cutlass'),word('高处视野','HIGH GROUND'),portrait?-27:-73,-104,hue,u)
     const point=p([-218,-63,103])
     const fringe=[p([-62,-64,22]),p([86,-63,45]),p([32,46,22])]
     path([point,...fringe],color(green,.48),1.22,gradient(point[0],point[1],point[0]+225,point[1],[[0,'#62ecae70'],[1,'#62ecae15']]),true,[13,6])
     tag(a,word('守住对接环','Hold the ring'),word('货运驳船','CARGO BARGE'),portrait?55:147,-104,red,u)
   })
   aid(p([-306,-44,42]),5,word('下行电梯楼内','DESCENT LIFT'),portrait?-63:-109,104,fade(t,66.85,69.11,.43))
   alpha(1-s,()=>sentry(p,[[-98,-22,5],[-78,-54,8],[-56,-11,3],[-31,6,5],[3,-60,32]],[-251,-61,82]))
   alpha(fade(t,67.23,70.52),()=>sentry(p,[[-182,73,-21],[-126,113,-17],[-20,130,-12],[76,34,25],[169,92,24]],[-282,-61,-25]))
   alpha(fade(t,69.15,72.23),()=>sentry(p,[[181,133,-4],[204,115,3],[239,71,11],[239,25,18]],[102,141,12]))
   const track=[[-398,-15,90],[-310,-4,90],[-212,-65,94],[-306,-43,94],[-306,-43,-27],[-225,-44,-22],[-181,73,-17],[-82,123,-12],[-78,125,-3],[-73,127,-12],[34,143,-5],[82,143,4],[169,139,-3],[219,120,6],[222,116,18],[227,109,10],[244,49,17],[254,7,21]]
   const pp=track.map(q=>p(q))
   const dist=pp.reduce((v,q,i)=>v.concat([(v.at(-1)||0)+(i?Math.hypot(q[0]-pp[i-1][0],q[1]-pp[i-1][1]):0)]),[])
   const progress=(u*dist[2]+s*(dist[4]-dist[2])+v*(dist[11]-dist[4])+h*(dist.at(-1)-dist[11]))/dist.at(-1)
   alpha(ramp(t,66.16,66.48),()=>unit(p,track,progress,.89))
   alpha(fade(t,68.04,71.67),()=>{
     aid(b,6,word('驳船右侧外沿','RIGHT WALKWAY'),portrait?46:108,portrait?99:85,ramp(t,68.64,69.14),word('2 张医疗床','Two med beds'))
     hotspot(b,32,green,.79)
   })
   tag(c,word('白色舱门','White hatch'),word('指挥中心','COMMAND DECK'),portrait?38:103,-93,P.text,ramp(t,70.24,71.09))
   vignette()
   heading('10','行政中心  /  驳船','Admin  /  Barge','03  /  BOARDWALK')
 }
 function rod(p,x,y,active,set,phase){
   const m=loc(p,x,y,0)
   const c=set>.74?green:active>.62?gold:hue
   extrude(m,oval(0,0,36,36,14),1,8,darkStyle)
   extrude(m,oval(0,0,28,28,12),8,21,mainStyle)
   for(const s of [-1,1]){
     module(m,19*s,0,14,8,17,41,topStyle)
     seg(m,[s*17,-9,18],[s*17,-9,52],c,2.6)
   }
   const top=50+active*27-set*27
   for(let i=0;i<6;i++){
     const h=i*tau/6
     seg(m,[11*C(h),11*S(h),17],[11*C(h),11*S(h),top],c,3.5)
     seg(m,[25*C(h),25*S(h),8],[21*C(h),21*S(h),26],pearl,1.43)
   }
   for(let i=0;i<4;i++){
     const ring=oval(0,0,21,21,18)
     shape(m,ring,18+(top-18)*i/4,c,1.1)
   }
   extrude(m,oval(0,0,22,22,12),top,top+4,glassStyle)
   shape(m,oval(0,0,11,11,12),top+5,c,1.54,color(c,.28))
   module(m,0,29,0,13,14,15,darkStyle)
   seg(m,[0,29,14],[0,32-9*set,27-9*set],c,2.85)
   const pt=m([0,0,top+7])
   if(active>.02)hotspot(pt,26,c,active*(1-.69*set),phase)
   return pt
 }
 // Functional diagram: three elevated lanes, three reactor stations and an
 // opposite exit. It intentionally avoids presenting fixed enemy coordinates.
 function arena(t){
   const u=ramp(t,72.34,74.31),n=ramp(t,80.75,82.38),c=ramp(t,82.93,84.16),f=ramp(t,83.56,85.75)
   const e=deckScale()*(portrait?.84:.92),rot=steady?0:.20*C(clock*.46)-.164
   const p=camera([W*.497,H*.49],e*(1.6+u*.49+f*.55),rot,.74+u*.21-n*.26,interp([0,0,35],[70,-97,46],f))
   grid(p,0,0,-91,781,40)
   const shape0=slab(0,0,504,349,84)
   extrude(p,shape0,-39,-4,mainStyle)
   extrude(p,shape0,-4,0,darkStyle)
   shape(p,slab(0,0,465,309,76),.5,hue,1.13)
   for(let i=0;i<7;i++)shape(p,oval(0,17,45+i*18,22+i*11,37),1,'#8cc8da57',1.18,'',true,[9,7])
   const walks=[[[-198,90],[-198,-87],[-142,-139]],[[-139,-139],[126,-139]],[[145,-139],[198,-93],[198,90]]]
   const boss=[[-198,-74,75],[-64,-139,75],[198,-67,75],[0,-149,17]]
   walks.forEach((q,i)=>{
     for(const [x,y] of q)module(p,x,y,1,19,19,59,mainStyle)
     for(let j=0;j<q.length-1;j++)gangway(p,[...q[j],60],[...q[j+1],60],14)
   })
   for(const y of [-164,164]){
     const m=loc(p,0,y,0)
     module(m,0,0,0,61,14,49,darkStyle)
     for(const s of [-1,1])module(m,s*38,0,1,16,29,57,topStyle)
     shape(m,[[-26,8,1],[-26,8,43],[26,8,43],[26,8,1]],0,y>0?P.text:red,2.75,'',false)
   }
   for(const x of [-137,-67,67,137])for(const y of [-88,72])module(p,x,y,0,29,31,16,mainStyle)
   const phase=limit((t-73.55)/2.46,0,3),step=Math.floor(phase),pct=phase-step,progress=step===3?1:ramp(pct,.43,.76)
   const ports=[[-89,-24],[0,36],[89,-24]],enabled=[]
   ports.forEach(([x,y],i)=>{
     const on=step===3||i<=step?1:0,show=step===3?1:ramp(pct,.01,.28)*ramp(pct,1,.83)
     enabled.push(progress*on)
     const a=rod(p,x,y,on*show,on*progress*show,i)
     if(show*on>.01&&step<3){
       const lit=progress>.73?green:gold
       const col=progress>.73?word('复位','RESET'):word('拉杆','LEVER')
       const v=i===0?-1:1
       alpha(show,()=>{
         const [j,l]=a
         const Y=l-(i===1?55:37)
         line(j,l-8,j,Y+11,lit,1.39)
         text(col+'  '+(i+1),j,Y,18,lit,'center',127)
       })
     }
   })
   const snapshots=step<3?ramp(pct,.72,.99):0
   const targetPos=interp(boss[step],boss[Math.min(3,step+1)],snapshots)
   const mp=p(targetPos)
   alpha(1-c,()=>{
     actor(mp,1.55,false,1.43,1.3,red)
     target(mp,24,red)
     if(step===3)tag(mp,word('门多·雷恩','Mendo Ren'),word('入口对侧','OPPOSITE DOOR'),portrait?-65:-129,-68,red,n)
     sentry(p,[[-122,67,17],[121,83,17],[84,-74,7],[-56,-64,6],[-138,-96,12]],[0,124,5],2.15)
   })
   const one=step===3?1:ramp(pct,0,.31),two=step===3?0:ramp(pct,.68,.98)
   const push=phase<3?one-two:1
   const dist=[[-86,21,7],[-7,73,9],[83,21,7],[34,111,11]]
   for(let i=0;i<4;i++){
     const start=[-49+31*i,i%2?108:132,6],goal=step>=i?dist[i]:start
     const pt=interp(interp(start,goal,push),[26+i*17,-58+(i%2)*22,9],n)
     const loc=p(pt),dir=mp
     actor(loc,Math.atan2(dir[1]-loc[1],dir[0]-loc[0]),true,.95,i)
     if(i<=step&&step<3)path([p(start),loc],color(green,.68),1.48,'',false,[6,6])
   }
   tag(p([1,163,34]),word('白色舱门','Entry'),word('进入','WHITE HATCH'),portrait?-58:-93,42,hue,fade(t,72.48,75.1))
   alpha(ramp(t,83.45,84.4),()=>{
     const m=inverter(loc(p,120,-111,12),ramp(t,85.19,86.41),3)
     const pos=vector(quadr(mp,m,[16,-91]),f,gold,1.89)
     keycard(pos.xy,1.09,fade(t,83.5,86.27),-.09)
     tag(m,'IFFI  03',word('驳船转换器','BARGE INVERTER'),portrait?82:134,-45,t>86?green:gold,f)
   })
   vignette()
   const sub=step===3?word('对侧舱门','FAR HATCH'):word('反应堆  × '+(step+1),'REACTORS   × '+(step+1))
   heading('11','指挥中心  /  第 '+(step+1)+' 阶段','Command  /  Phase '+(step+1),'03  /  MENDO REN',1-ramp(t,83.85,84.17))
   heading('12','驳船  /  最后一台','Barge  /  Final inverter','03  /  IFFI',ramp(t,83.85,84.17))
   if(t<84)powerCounter(sub,3,step===3?[1,1,1]:enabled,ramp(t,73.29,73.73))
   else powerCounter(word('转换器','INVERTERS'),3,[1,1,ramp(t,85.35,86.4)],1)
 }


 return (t,size)=>{
   ;({W,H,portrait}=size);clock=d.clock
   beginFormation()
   if(t<6.92)opening(t)
   if(t>=5.1&&t<=11.8){
     const h=ramp(t,5.12,6.91)
     alpha(h*ramp(t,11.8,10.8),()=>network(t,0,ramp(t,6.54,10.81),h))
   }
   if(t>=10.8&&t<18.41)alpha(fade(t,10.8,18.41,1.22),()=>muster(t))
   if(t>17.19&&t<32.55)alpha(fade(t,17.21,32.55,1.07),()=>solanki(t))
   if(t>=31.5&&t<38.13)alpha(fade(t,31.5,38.13,.97),()=>roof(t,1))
   if(t>37&&t<42.04)aerial(t,37.11,42.04,1)
   if(t>41.06&&t<49.14)alpha(fade(t,41.06,49.14,1.02),()=>board(t))
   if(t>48.07&&t<56.57)alpha(fade(t,48.07,56.57,.99),()=>fairway(t))
   if(t>=55.57&&t<62.11)alpha(fade(t,55.57,62.11,.96),()=>roof(t,2))
   if(t>61.08&&t<66.1)aerial(t,61.08,66.1,2)
   if(t>65.09&&t<73.16)alpha(fade(t,65.09,73.16,.94),()=>barge(t))
   if(t>72.09&&t<87.66)alpha(fade(t,72.09,87.66,1.05),()=>arena(t))
   if(t>86.59)alpha(ramp(t,86.59,87.75),()=>network(t,3,1,1,true))
   if(t>15.38&&t<19.55)localHop(t)
   if(t>32.23&&t<43.98)alpha(fade(t,32.23,43.98,.73),()=>handoff(t,'roof1','hart',37.11,42.13,1))
   if(t>56.17&&t<67.78)alpha(fade(t,56.17,67.78,.78),()=>handoff(t,'roof2','admin',61.08,66.19,2))
   if(t>35.91&&t<38.63)flypast(t)
   paintTeam()
   paintContacts()
   if(t>=5.3)sceneInk(ramp(t,5.3,7.05))
   telemetryEdges(t)
   hud()
 }
}
window.SLMissionFilm?.register('orison',{title,beats,cues,paint,speaker,voice:'v5/orison-voice.mp3'})
})()
