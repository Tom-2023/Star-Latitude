// Procedural, illustrative ground silhouettes for the ground instrument.
// x longitudinal (nose left), y across axles, z up. No imported 3D mesh.
'use strict'
const GroundPlate=(()=>{
const T=2*Math.PI,TAU=T
const col=(rgb,a)=>'rgba('+rgb+','+Math.min(1,Math.max(0,a))+')'
// Path coordinates are vehicle units. The contact plane uses the same yaw,
// pitch and scale as the mesh. Every tire and track keeps its own lateral arm.
const PARK=.623,PITCH=.296
function belt(x0,x1,s){
 const r=.484,l=x1-x0,h=Math.PI*r,C=2*(l+h)
 s=(s%C+C)%C
 if(s<l)return [x0+s,.523-r,0]
 if(s<l+h){const a=(s-l)/r;return [x1+Math.sin(a)*r,.523-Math.cos(a)*r,a]}
 if(s<2*l+h)return [x1-(s-l-h),.523+r,Math.PI]
 const a=(s-2*l-h)/r+Math.PI
 return [x0+Math.sin(a)*r,.523-Math.cos(a)*r,a]
}
function shoe(A,B,t,dx,dz){
 const [x,z,q]=belt(A,B,t)
 return [x+dx*Math.cos(q)-dz*Math.sin(q),z+dx*Math.sin(q)+dz*Math.cos(q)]
}
function wheelAngle(axle,side,k,rear){
 return axle>=0?0:Math.max(-.55,Math.min(.55,Math.atan2((axle-rear)*k,1-side*k)))
}
function shape(type='rover',id='ursa'){
 const facets=[];let bias=0,joint=null
 const pane=(v,color='body',line=1,fill=1,layer=0)=>facets.push({v,color,line,fill,layer:layer+bias,joint})
 const beam=(v,color='edge',line=1,layer=0)=>pane(v,color,line,0,layer)
 const mesh=(a,b,color='body',line=1,fill=1,caps=true)=>{
  if(caps){pane(a,color,line,fill);pane(b,color,line,fill)}
  for(let i=0;i<a.length;i++){const n=(i+1)%a.length;pane([a[i],b[i],b[n],a[n]],color,line,fill)}
 }
 const block=(x,y,z,L,B,H,c,l=1,f=1)=>{
  const q=k=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*L/2,y+j*B/2,z+k*H/2])
  mesh(q(-1),q(1),c,l,f)
 }
 const section=(x,b,bot,top,shin=.22,cap=.24)=>[[x,-b+shin,bot],[x,-b,bot+shin],[x,-b,top-cap],[x,-b+cap,top],[x,b-cap,top],[x,b,top-cap],[x,b,bot+shin],[x,b-shin,bot]]
 function body(slices,color,t=1,f=1){
  const rings=slices.map(s=>section(...s))
  for(let i=1;i<rings.length;i++)mesh(rings[i-1],rings[i],color,t,f,false)
  pane(rings[0],color,t*1.2,f);pane(rings.at(-1),color,t*1.1,f)
 }
 function slab(path,y,w,color='body',l=1,f=1){
  mesh(path.map(([x,z])=>[x,y-w/2,z]),path.map(([x,z])=>[x,y+w/2,z]),color,l,f)
 }
 function wheel(x,sign,r=.86,y0=1.655,W=.76){
  const saved=joint;joint=[1,x,r,sign*y0]
  const z=r
  const p=(a,s,d)=>[x+s*Math.cos(a)*r,sign*(y0+d*W),z+s*Math.sin(a)*r]
  const disk=(s,d,n=28)=>Array.from({length:n},(_,i)=>p(i*T/n,s,d))
  const ring=(s,d,c,l=1,n=34,fill=0)=>pane(disk(s,d,n),c,l,fill)
  mesh(disk(.93,-.5),disk(.994,-.39),'rubber',.43,.8,false)
  mesh(disk(.994,-.39),disk(.994,.36),'rubber',.34,1,false)
  mesh(disk(.994,.36),disk(.9,.49),'rubber',.6,1,false)
  ring(.93,.493,'rubber',.8,36,1)
  for(let j=0;j<34;j++){
   const a=j*T/34
   for(const d of [-1,1])pane([p(a+.035,1.006,.015*d),p(a-.028,1.006,.39*d),p(a+.025,.92,.492*d),p(a+.119,.92,.492*d),p(a+.064,1.006,.39*d),p(a+.119,1.006,.015*d)],'tread',.46,.8)
   if(j%2===0)beam([p(a,.87,.5),p(a+.02,.77,.505)],'rim',.51)
  }
  for(const [s,t] of [[.86,.72],[.81,.48],[.7,.72],[.645,1.1],[.59,.85]])ring(s,.505,'rim',t)
  ring(.61,.52,'body',.64,20,.8)
  ring(.49,.55,'rubber',.65,24,1)
  for(let j=0;j<8;j++){
   const a=j*T/8
   pane([p(a-.21,.285,.58),p(a-.14,.525,.525),p(a+.11,.525,.525),p(a+.2,.285,.58)],'plate',.67,1)
   beam([p(a+.32,.54,.55),p(a+.37,.55,.55)],'lamp',1.15)
  }
  ring(.305,.58,'rim',.95,12,.98);ring(.24,.621,'body',.72,8,1);ring(.159,.632,'edge',.85,6,.55)
  ring(.08,.637,'lamp',.7,8,.65)
  joint=saved
  beam([[x-.14,sign*.94,.68],[x,sign*y0,r],[x+.54,sign*1.2,1.15]],'plate',1.8)
 }
 function rover(){
  body([[-4.08,1.16,.96,1.48,.18,.17],[-3.45,1.52,.58,1.64],[-1.3,1.54,.5,1.62],[3.73,1.59,.51,1.76],[4.18,1.4,.98,1.63]],'steel',.74)
  body([[-4.2,1.04,1.15,1.59,.12,.12],[-3.82,1.48,1.09,1.98,.24,.16],[-2.64,1.63,1.25,2.86,.34,.28],[-1.65,1.62,1.23,3.12,.25,.24],[-.81,1.59,1.12,3.1,.29,.25]],'body',1.1,.91)
  body([[-.93,1.5,.97,3.06,.29,.23],[-.5,1.68,.95,3.2,.23,.27],[1.96,1.68,1.12,3.2,.3,.27],[3.84,1.64,1.15,3.16,.2,.27],[4.2,1.48,1.43,2.99,.2,.28]],'body',.94,1)
  // Faceted panoramic glass, split panes and the central mullion.
  const med=id.startsWith("ursamedivac")
  for(const d of [-1,1]){
   bias=d===1?3.7:-3.2
   const q=(x,y,z)=>[x,d*y,z]
   bias=4.4
   pane([q(-4.12,.055,1.79),q(-3.84,1.23,1.97),q(-2.6,1.36,2.93),q(-2.72,.08,3.01)],'window',1.37,1,.24)
   beam([q(-4.13,.045,1.81),q(-2.75,.055,3.02),q(-1.75,.068,3.17)],'edge',1.87,.33)
   beam([q(-3.96,.21,1.84),q(-3.75,1.22,2)],'lamp',1.24,.32)
   bias=d===1?3.75:-3.2
   pane([q(-3.8,1.38,2.02),q(-2.75,1.68,1.98),q(-1.32,1.69,1.99),q(-1.32,1.67,2.8),q(-2.48,1.5,2.866)],'window',1.08,1,.23)
   beam([q(-3.78,1.37,2.05),q(-2.53,1.5,2.925),q(-1.48,1.56,2.99)],'edge',2,.22)
   beam([q(-2.88,1.659,1.98),q(-2.22,1.578,2.87)],'edge',1.36,.28)
   slab([[-1.26,1.3],[-1.25,2.86],[-.91,2.98],[-.78,2.81],[-.78,1.18]],d*1.62,.11,'steel',.9)
   slab([[-.65,1.1],[-.65,2.78],[-.48,2.95],[.47,2.95],[.68,2.64],[.68,1.33],[.48,1.1]],1.723*d,.08,'plate',1)
   slab([[-.53,2.16],[-.53,2.69],[-.41,2.82],[.42,2.82],[.55,2.58],[.55,2.16]],1.768*d,.03,'window',.9)
   block(-.46,d*1.821,1.92,.22,.045,.058,'lamp',.57)
   block(0,d*1.65,.86,1.31,.43,.108,'steel',.84)
   for(let i=0;i<5;i++)block(-.44+i*.2,d*1.86,.9,.136,.108,.036,'plate',.45)
   if(med){
    slab([[.791,2.068],[.778,2.659],[1.025,2.941],[3.692,2.941],[3.963,2.613],[3.85,2.056]],d*1.8,.144,'steel')
    medical(1.409,d*1.911,2.531,.653,d)
    beam([[1.97,d*1.923,2.558],[2.431,d*1.923,2.558],[2.543,d*1.923,2.429],[2.687,d*1.923,2.829],[2.79,d*1.923,2.309],[2.914,d*1.923,2.558],[3.622,d*1.923,2.558]],'lamp',2.64)
    block(2.351,d*1.198,3.292,1.879,.334,.14,'plate')
    block(3.496,d*1.386,3.354,.418,.314,.172,'lamp')
   }else{
   slab([[.71,2.13],[.71,2.67],[1,2.985],[3.56,2.98],[3.96,2.69],[3.96,2.25],[3.7,2.05],[1,2.05]],1.68*d,.125,'plate',1)
   slab([[1.13,2.35],[1.32,2.69],[3.64,2.68],[3.5,2.35]],1.76*d,.05,'steel',.76)
   bias+=.63
   for(let i=0;i<8;i++)beam([q(2.69+.1*i,1.798,2.42),q(2.77+.1*i,1.798,2.62)],'rim',1.32)
   for(const x of [1,2.14,3.69]){
    beam([q(x,1.766,2.14),q(x,1.765,2.9),q(x,1.42,3.22),q(x,.55,3.22)],'edge',.84)
   }
   }
   for(const x of [-2.94,1.44,3.28]){
    bias=d===1?4.1:-3.2;wheel(x,d);bias=d===1?4.62:-3.2
    slab([[x-1.01,1.44],[x-.62,1.88],[x+.62,1.88],[x+1,1.44],[x+.94,1.74],[x+.65,2.04],[x-.69,2.04],[x-1.04,1.65]],1.699*d,.675,'plate',.83)
    beam([q(x-.9,2.054,1.78),q(x-.64,2.054,2.034),q(x+.48,2.054,2.034)],'edge',1)
   }
   bias=4.5
   block(-4.137,d*1.065,1.51,.23,.59,.275,'steel',.8)
   block(-4.262,d*1.09,1.565,.06,.392,.084,'lamp',.97)
   block(-4.262,d*1.047,1.423,.06,.286,.056,'lamp',.74)
   beam([q(-4.15,.15,.92),q(-4.315,.91,.97),q(-4.317,1.39,1.43),q(-3.97,1.57,1.7)],'accent',2.35)
   bias=.74
   block(1.5,d*1.08,3.22,3.87,.108,.088,'steel',.78)
   block(3.8,d*1.225,3.27,.39,.14,.125,'accent',.8)
   for(const x of [-1.76,-1.42,3.24])block(x,d*1.22,x===3.24?3.254:3.17,.21,.25,.109,'plate',.82)
  }
  bias=6
  for(let i=0;i<4;i++)block(-4.24,0,1.18+i*.118,.058,1.37,.044,'steel',.65)
  block(-4.25,0,1.088,.28,2.82,.124,'plate')
  bias=1.9
  block(1.68,0,3.226,2.73,1.65,.066,'steel',.84)
  for(let j=0;j<7;j++)block(1.58+j*.17,0,3.27,.074,1.46,.06,'rim',.42)
  bias=4.33
  joint=[2,-.99,.62]
  body([[-1.44,.68,3.03,3.29,.086,.086],[-1.07,.84,3.09,3.54,.09,.116],[-.62,.84,3.1,3.54,.096,.132],[-.34,.68,3.1,3.28,.072,.074]],'plate',.94)
  for(const dir of [-1,1]){block(-1.52,dir*.428,3.4,1.266,.15,.125,'steel');block(-2.235,dir*.428,3.4,.319,.196,.142,'plate',.94)}
 }
  function lift(){
  const quad=/quad/.test(id),asian=/nox/.test(id),slim=/x1|pulse/.test(id)
  body([[-2.86,.21,.71,.85,.05,.05],[-1.86,.51,.58,1.21,.12,.11],[-.85,.58,.65,1.3,.12,.19],[.2,.45,.65,.98,.1,.1],[1.96,.43,.71,1.36,.19,.16],[2.41,.29,.98,1.23,.08,.12]],'plate')
  slab([[-1.94,1.12],[-1.34,1.62],[-1.05,1.63],[-.82,1.21]],0,.6,'window')
  slab([[-.54,.94],[-.31,1.12],[.49,1.11],[.74,1.27],[1.43,1.34],[1.32,.96]],0,.54,'rubber')
  for(const d of [-1,1]){
   bias=d*1.2
   beam([[-.77,0,1.22],[-.58,d*.28,1.52],[-.55,d*.66,1.47]],'rim',2.8)
   const off=slim?.47:quad?1.19:.93
   for(const k of [-1,1]){
    block(k*1.38,d*off*.56,.68,.35,off,.14,'steel',.72)
    const z=asian?.81:.62
    const w=slim?.3:.43
    const a=slim?1.4:1.12,x=k*(slim?1.39:1.64)
    slab([[x-a,z-.04],[x-a*.5,z+.28],[x+a*.64,z+.36],[x+a,z+.12],[x+.8*a,z-.19],[x-.7*a,z-.26]],d*off,w,'plate',1.16)
    for(let j=0;j<5;j++)beam([[x+a*(j*.09+.1),d*(off+w*.5),z+.05],[x+a*(j*.09+.22),d*(off+w*.5),z+.28]],'edge',.93)
    beam([[x-a*.67,d*(off+w*.5),z-.17],[x+a*.66,d*(off+w*.5),z-.13]],'lamp',1.85)
    if(asian)beam([[x-a*.84,d*off,z-.14],[x-.62,d*off,z-.42],[x+.86,d*off,z-.4],[x+a+.31,d*off,z+.84]],'accent',1.94)
   }
   if(quad)block(0,d*1.07,.47,.22,.26,.14,'rim')
  }
 }
 function tracks(a,b,d,y,w,top=.91,ang=0){
  // Partly exposed chain on the forward and return runs. Armour is built above it.
  const q=y*d,run=b-a
  const shape=[[a,.689+ang],[a+.194,.329+ang],[a+.865,.016+ang],[b-.752,.014],[b,.576],[b-.197,top+.12],[a+.255,top+.175]]
  bias=d*1.533
  slab(shape,q,w,'rubber',.621)
  // The pad centres run around a closed path, lower run moving aft at
  // exactly ground speed. Keep the flat area just below the roller housing.
  const A=a+.565,B=b-.566,L=2*(B-A+Math.PI*.484)
  const n=Math.round(L/.239),pitch=L/n
  for(let i=0;i<n;i++){
   const t=pitch*i,dx=.425*pitch
   joint=[5,A,B,t,q]
   bias=d*1.56
   const path=[[-dx,-.036],[dx,-.036],[dx,.055],[-dx,.055]].map(([x,z])=>shoe(A,B,t,x,z))
   slab(path,q,w+.084,'tread',.585,.99)
   const seg=(x,z,side)=>{const [X,Z]=shoe(A,B,t,x,z);return [X,q+side*(w/2+.046),Z]}
   beam([seg(-dx,-.02,d),seg(dx,.025,d)],i%4?'steel':'edge',1.18)
   if(i%5===0)beam([seg(0,-.038,-1),seg(0,-.038,1)],'edge',1.12)
  }
  joint=null
  const count=Math.max(2,Math.floor(run/1.09)),x0=a+.8
  for(let j=0;j<count;j++){
   bias=d*(3+(j/(count-1)-.5)*run*.494)
   const x=x0+(run-1.48)*j/(count-1)
   joint=[6,x,.476+ang*(1-j/(count-1)),q]
   pivot(x,(y+w*.399)*d,.476+ang*(1-j/(count-1)),.385,w*.24,d)
   joint=null
  }
  bias=d*4.018
  slab([[a+.191,.794+ang],[a+.648,.49+ang],[b-.441,.492],[b-.046,.972],[b-.238,top+.321],[a+.341,top+.378]],d*(y+w*.553),.213,'steel')
 }
 function nova(){
  // Uninterrupted wedge, broad flat fender tops, deeply shrouded running gear.
  body([[-5.73,1.689,.881,1.149,.083,.111],[-4.939,1.936,.487,1.262],[-2.314,2.125,.393,1.713],[.73,2.162,.407,2.011],[4.49,2.158,.486,2.03],[5.213,1.791,.847,1.646]],'body')
  for(const d of [-1,1]){
   const y=2.466*d
   tracks(-5.644,5.243,d,2.53,1.196,1.12)
   bias=d*4.783
   slab([[-5.706,.942],[-5.421,1.419],[-1.168,1.94],[2.42,2.075],[4.52,2.061],[5.278,1.696],[5.147,1.219],[3.916,.474],[-4.106,.485]],y,1.307,'steel',.79)
   // One continuous slant on each flank. The cheek tapers past the track nose.
   slab([[-5.527,1.232],[-5.386,1.421],[-.571,2.03],[4.638,2.117],[5.49,1.654],[4.63,1.54],[-.221,1.64]],y,1.479,'plate',.85)
   bias=d>0?6.409:-5
   slab([[-5.334,1.172],[.552,1.723],[1.516,.666],[-4.425,.592]],3.216*d,.116,'body')
   slab([[.717,1.716],[4.687,1.738],[5.175,1.391],[4.469,.523],[1.667,.592]],3.236*d,.147,'plate')
   for(const j of [-3.63,-2.01,-.41])beam([[j,d*3.297,.691],[j-.504,d*3.297,1.308+(j+4.211)*.087]],'rim',1.08)
   for(let j=0;j<3;j++)beam([[2.5+j*.52,3.334*d,1.422],[2.847+j*.51,3.334*d,.881]],'edge',2.75)
   bias=4.91
   block(-5.487,d*2.521,1.336,.141,.778,.097,'lamp')
   block(-5.628,d*1.673,1.126,.107,.28,.056,'lamp')
   beam([[-5.71,d*1.592,1.138],[-3.917,d*1.736,1.457],[.214,d*1.982,2.009]],'rim',2.6)
   for(let j=0;j<7;j++)block(-4.217+.281*j,d*1.206,1.443+j*.048,.113,.51,.041,'window')
  }
  // Large clear turret ring, setback asymmetric shoulders and raised rear salvo pod.
  joint=[2,.946,.58]
  bias=1.043
  block(.946,0,2.081,3.182,2.911,.404,'rubber')
  body([[-1.464,1.156,2.47,2.892,.087,.187],[-.811,1.951,2.127,3.178],[1.063,2.136,2.138,3.327],[3.741,1.927,2.364,3.361],[4.828,1.56,2.524,3.032]],'plate')
  for(const d of [-1,1]){
   bias=2+d*1.531
   slab([[-1.602,2.67],[-.763,3.214],[.649,3.389],[2.017,3.347],[1.407,2.45],[.494,2.295],[-1.474,2.447]],d*1.789,.843,'steel')
   beam([[-1.404,2.217*d,2.689],[1.379,d*2.219,2.658],[1.804,d*2.22,3.182]],'rim',1.513)
   block(-1.521,d*1.822,2.666,.083,.304,.089,'accent')
   block(-1.291,d*1.731,2.971,.166,.441,.143,'window')
   slab([[1.783,2.611],[2.204,3.291],[4.667,3.336],[4.986,2.895],[4.166,2.45]],d*1.807,.573,'body')
   for(let j=0;j<4;j++)beam([[2.611+j*.31,d*2.111,2.697],[2.714+j*.31,d*2.111,3.123]],'tread',2)
   // Angular paired housings, not exposed secondary main guns.
   slab([[2.178,3.483],[2.742,4.053],[4.469,3.489],[4.377,3.017],[2.272,3.081]],d*1.204,1.04,'steel')
   for(let j=0;j<2;j++)barrel(3.992,d*(.958+.484*j),3.289,1.619,.176,'rim',.457,8)
  }
  bias=4
  block(-.889,0,2.649,1.652,1.361,1.064,'steel')
  barrel(-1.597,0,2.726,5.587,.196,'steel',.268,10)
  barrel(-1.46,0,2.737,1.392,.321,'body',.074)
  barrel(-2.921,0,2.815,.254,.232,'rim',.012)
  barrel(-6.912,0,2.987,.406,.218,'rim',.021)
  block(.577,.07,3.524,1.038,.762,.392,'rubber')
  block(.589,.07,3.852,1.233,.731,.382,'steel')
  for(const d of [-1,1])barrel(.385,.07+d*.341,3.87,1.292,.074,'rim',.039)
  beam([[1.746,-1.892,3.194],[1.77,-1.893,4.259]],'edge',.8)
 }
 function storm(){
  const aa=id==='stormaa'
  // Split road gear and kick-up over the aft track. Flat nose, raised spine.
  body([[-3.888,1.032,.667,1.019,.133,.123],[-3.449,1.481,.462,1.296],[-.294,1.682,.611,2.003],[2.024,1.427,.544,1.956],[3.86,.923,.76,1.197]],'steel')
  slab([[-3.943,.97],[-3.798,1.22],[-1.33,1.969],[.279,2.256],[.887,2.028],[-.451,1.433]],0,2.017,'plate')
  for(const d of [-1,1]){
   const y=2.162*d
   tracks(-4.23,-.235,d,2.05,1.015,.851)
   tracks(.034,4.286,d,2.084,1.034,.963)
   bias=3.595
   slab([[-3.844,.992],[-1.388,1.901],[-.435,2.087],[-.091,1.863],[-2.883,1.028]],.949*d,.225,'body')
   beam([[-3.746,.27*d,1.279],[-1.352,.417*d,2.001],[-.098,.269*d,2.209]],'rim',2)
   block(-3.92,.688*d,.9,.154,.473,.349,'tread')
   for(let j=0;j<3;j++)block(-4.007,(.51+.149*j)*d,.927,.08,.043,.264,'rim')
   bias=4.58*d
   slab([[-4.184,.642],[-3.635,1.161],[-1.243,1.906],[.164,1.462],[.222,.809],[-1.11,.393],[-3.294,.384]],y,1.418,'steel')
   slab([[-.762,1.17],[-.223,1.941],[.459,2.429],[3.953,1.522],[4.227,.928],[3.396,.351],[.723,.369]],y,1.474,'body')
   bias=d*5.35
   slab([[-4.166,.67],[-3.471,1.176],[-1.244,1.911],[-.706,1.375],[-1.112,.804],[-1.792,.522],[-3.204,.484]],2.881*d,.106,'plate')
   slab([[-.847,1.472],[.419,2.496],[3.957,1.598],[4.174,1.197],[3.296,.392],[.471,.57]],2.913*d,.18,'plate')
   bias=d*6.71
   slab([[-.444,1.501],[.491,2.202],[3.689,1.419],[3.141,.72],[.823,.78]],3.014*d,.078,'steel')
   for(let j=0;j<5;j++){
    const x=.216+.606*j
    const hi=1.976-.134*j-(j===0?.28:0),lo=.945+.055*Math.abs(j-2)
    slab([[x,hi],[x+.304,hi-.047],[x+.537,lo],[x+.197,lo]],3.074*d,.026,'rim')
   }
   for(const i of [-1,1]){
    bias=4.19
    block(-3.522,d*2.202+i*.232,1.242,.105,.33,.116,'lamp')
   }
   for(let j=0;j<5;j++)block(2.85+j*.184,2.326*d,1.831-j*.045,.061,.716,.054,'rubber')
  }
  bias=4.27
  joint=[2,.624,.91]
  if(aa){
   // Single inclined rack with a wide front face.
   slab([[-.31,2.028],[.268,2.779],[2.177,2.143],[1.637,1.642]],0,1.761,'steel')
   slab([[-1.329,2.721],[-1.056,3.388],[2.012,2.846],[1.818,2.226]],0,3.037,'plate')
   for(const d of [-1,1]){
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)barrel(-.889+j*.131,d*(.202+.34*i),2.784+j*.301,.451,.137,'rubber',.104,8)
    for(let i=0;i<3;i++)beam([[-.511+i*.554,d*1.54,3.064-i*.096],[-.292+i*.554,d*1.54,2.769-i*.096]],'rim',2.8)
   }
  }else{
   slab([[.028,2.08],[.622,2.837],[.965,2.816],[.782,1.901]],0,.562,'rim')
   slab([[.38,2.615],[.801,2.948],[2.679,2.753],[2.978,2.477],[1.047,2.39]],0,1.33,'plate')
   for(const d of [-1,1]){
    slab([[-.914,2.831],[.07,3.132],[1.434,2.969],[1.336,2.667],[.13,2.639]],d*.298,.331,'steel')
    beam([[-.61,d*.471,2.88],[1.108,d*.483,2.823]],'accent',1.633)
   }
   barrel(-.429,0,2.869,2.318,.117,'rim',.048)
   barrel(-2.626,0,2.911,.224,.164,'steel',.005,8)
  }
 }
 function cyclone(){
  const gun=id==='cyclonemt'||id==='cyclonetr',rockets=id==='cycloneaa'||id==='cyclonemt'
  const scout=id==='cyclonern',race=id==='cyclonerc'
  body([[-3.61,.69,.891,1.134,.063,.066],[-2.58,1.19,.643,1.4],[-1.69,1.31,.456,1.358],[2.094,1.467,.451,1.218],[3.08,1.138,.68,1.107,.132,.122]],'steel')
  for(const d of [-1,1]){
   bias=d*.62
   // Open double cockpit, raked screen and metal roll cage.
   const y=d*1.136
   block(-.361,y*.5,1.293,.963,.838,.239,'rubber')
   slab([[-.077,1.267],[.32,2.198],[.641,2.242],[.301,1.23]],y*.51,.745,'window')
   block(.459,y*.493,2.211,.343,.548,.294,'body')
   slab([[.187,1.224],[.775,2.572],[1.109,2.45],[.513,1.077]],y,.282,'rim')
   slab([[-1.079,2.215],[-.686,2.657],[.724,2.794],[1.186,2.428],[.33,2.352],[-.906,2.126]],y,.175,'plate')
   slab([[.875,2.446],[1.148,2.456],[1.95,1.128],[1.758,1.065]],y,.198,'steel')
   slab([[-.178,1.063],[.713,2.493],[.926,2.45],[.033,1.074]],y,.106,'rim')
   slab([[-1.823,.764],[1.438,.727],[1.507,1.31],[.264,1.104],[-1.656,1.174]],y,.483,'plate')
   beam([[-1.029,y*1.165,1.333],[-.881,y*1.165,.978],[.711,y*1.165,.886],[1.558,y*1.165,1.491]],'edge',1.955)
   for(const q of [-1,1]){
    const x=q*2.389
    bias=d*2.1
    for(const k of [-1,1])beam([[x+k*.608,y*.825,.588],[x,y*1.963,.987],[x-k*.522,y*.983,1.426]],'plate',4)
    wheel(x,d,1.025,2.241,1.164)
    bias+=d*.46
    slab([[x-1,1.376],[x-.617,1.913],[x+.617,1.981],[x+1.065,1.226],[x+.588,1.767],[x-.504,1.769]],d*1.907,.78,'body')
    if(race)block(x,y*2.11,.934,.279,.111,.286,'accent')
   }
   bias=.93
   slab([[-3.61,1.008],[-3.395,1.525],[-2.352,1.589],[-1.577,1.318],[-1.743,1.012]],d*.736,.49,'plate')
   block(-3.498,d*.685,1.409,.172,.397,.119,'lamp')
  }
  bias=1.184
  slab([[-3.516,1.266],[-2.926,1.513],[-1.773,1.426],[-1.69,1.633],[-3.269,1.731]],0,1.306,'plate')
  block(.551,0,2.59,.311,2.391,.148,'plate')
  block(-.91,0,2.463,.418,2.484,.275,'plate')
  for(let j=0;j<4;j++)block(-1.137,-.598+j*.4,2.503,.15,.254,.116,'lamp')
  for(let j=0;j<5;j++)block(-3.617,0,.901+j*.059,.046,1.065,.026,'rim')
  block(-1.359,0,1.453,.558,2.24,.357,'body')
  for(let j=0;j<6;j++)block(1.276+j*.287,0,1.198,.22,2.053,.151,'tread')
  if(gun||rockets||scout){
   block(1.749,0,1.912,.593,.931,1.422,'rubber')
   block(1.702,0,2.572,1.21,1.856,.384,'plate')
  }
  if(gun||rockets||scout)joint=[2,1.705,.91]
  if(gun){
   bias=2.3
   slab([[.736,2.813],[.868,3.28],[1.633,3.426],[2.416,3.247],[2.259,2.741]],0,1.05,'steel')
   barrel(.932,0,3.114,rockets?3.4:2.874,.128,'rim',rockets?.317:.142)
   barrel(.982,0,3.086,1.087,.213,'plate',.035)
   block(1.108,0,3.451,.441,.393,.191,'window')
  }
  if(rockets){
   for(const d of [-1,1]){
    const y=1.039*d;bias=1.288+d*1.471
    slab([[.642,2.779],[.825,3.47],[2.892,3.103],[2.701,2.388]],y,.901,'body')
    for(const i of [-1,1])barrel(1.346,y+i*.211,2.997,.793,.203,'steel',.162,8)
    beam([[.744,y+d*.479,3.104],[2.707,y+d*.476,2.769]],'accent',2.6)
   }
  }
  if(scout){
   block(1.754,0,2.948,.174,.159,1.147,'rim')
   const angular=(r,x)=>Array.from({length:24},(_,i)=>[x+.06*Math.cos(T*i/24),r*Math.cos(T*i/24),3.285+r*.674*Math.sin(T*i/24)])
   mesh(angular(.751,1.719),angular(.189,2.112),'plate',.593)
   barrel(1.886,0,3.339,.653,.065,'accent')
  }
  if(race){
   block(2.812,0,2.129,.627,4.163,.148,'plate')
   for(const d of [-1,1]){
    block(2.573,d*.936,1.658,.341,.177,.945,'steel')
    block(2.824,d*2.058,2.139,.666,.113,.446,'rim')
   }
  }
 }
 function medical(x,y,z,w,d){
  bias=7.25*d
  block(x,y,z,w,.054,.272*w,'accent')
  block(x,y,z,.275*w,.061,w,'accent')
 }
 function mountGun(x,y,z,dual=true,fat=false,reach=1.63){
  const oldJoint=joint;joint=[2,x,.85]
  bias=1.85
  block(x,y,z,.841,.927,.256,'rubber')
  block(x-.067,y,z+.245,.891,.711,.39,'steel')
  for(const d of dual?[-1,1]:[0]){
   block(x+.126,y+.342*d,z+.362,.793,.364,.293,'plate')
   barrel(x-.172,y+.423*d,z+.356,reach,fat?.135:.083,'rim',.089,8)
  }
  joint=oldJoint
 }
 function transport(){
  const ambulance=id==='hm6auxilia',bus=ambulance||id==='hm6spartan',gun=id==='hm6centurion',truck=bus||gun
  // HM6 central airlock, swept cab with an overhanging leading edge, two pairs
  // of closely spaced axles. The interchangeable rear line is behind the lock.
  body([[-6.52,1.84,1.607,2.327],[-5.277,2.102,.821,2.69],[-2.6,2.128,.663,3.144],[-.832,2.326,.769,2.364],[5.428,2.298,.691,1.913],[6.366,2.079,1.32,1.697,.079,.141]],'body')
  body([[-6.603,1.718,2.185,2.648,.117,.139],[-5.773,1.918,2.048,2.962],[-3.982,2.058,1.947,3.327],[-1.262,2.278,1.926,3.292]],'plate')
  slab([[-6.717,2.241],[-6.628,2.634],[-5.631,3.079],[-5.17,3.028],[-5.462,2.459]],0,3.342,'window')
  slab([[-6.771,2.173],[-6.642,2.317],[-6.379,2.335],[-5.337,1.206],[-5.416,.871]],0,3.82,'steel')
  if(bus){
   body([[1.212,2.038,1.779,3.02],[1.655,2.283,1.781,3.642],[4.93,2.222,1.882,3.475],[6.186,1.954,1.397,3.048]],'plate')
   slab([[1.728,3.627],[2.078,3.797],[4.571,3.639],[4.961,3.472]],0,3.18,'steel')
  }
  for(const d of [-1,1]){
   bias=3.07*d
   slab([[-6.37,2.323],[-5.642,2.963],[-4.475,3.262],[-3.726,3.051],[-4.48,2.574]],d*1.94,.147,'window')
   beam([[-6.492,d*1.815,2.626],[-3.961,d*2.043,3.336],[-1.582,d*2.084,3.227]],'edge',1.88)
   block(-6.561,d*1.435,2.195,.213,.716,.094,'lamp')
   for(const [j,x] of [-4.359,-2.129,2.293,4.563].entries()){
    bias=d>0?3.95+1.273*j:-3
    wheel(x,d,1.074,2.072,.933)
    slab([[x-1.263,1.885],[x-.862,2.359],[x+.781,2.373],[x+1.181,1.949],[x+.973,1.837],[x+.606,2.126],[x-.73,2.135]],d*2.245,.755,'plate')
    beam([[x-.89,d*2.637,2.296],[x+.819,d*2.633,2.296]],'rim',1.771)
   }
   bias=d*4.76
   slab([[-1.231,1.024],[-1.021,3.042],[-.725,3.455],[.677,3.467],[1.138,3.043],[1.234,1.069],[.741,.767],[-.891,.771]],d*2.309,.542,'plate')
   slab([[-.802,1.139],[-.784,2.968],[-.31,3.263],[.518,3.139],[.726,2.853],[.802,1.137]],d*2.611,.086,'steel')
   block(.018,d*2.682,.926,2.08,.29,.135,'rim')
   block(-.472,d*2.679,2.151,.123,.122,.276,'lamp')
   if(bus){
    bias=d*7.1
    for(let j=0;j<4;j++){
     const x=1.56+j*1.09
     slab([[x,2.42],[x+.146,3.222],[x+.82,3.122],[x+.928,2.421]],2.283*d,.126,ambulance?'body':'steel')
     block(x+.466,2.36*d,2.967,.521,.046,.059,'rim')
    }
    if(ambulance)medical(2.683,2.412*d,2.804,.765,d)
   }
   if(!bus)joint=[2,3.405,.72]
   if(!truck){
    bias=d*1.52
    block(4.105,d*1.223,2.824,2.117,1.134,.906,'steel')
    for(let j=0;j<3;j++){
     const y=d*(.541+.523*j)
     barrel(5.786,y,2.7,3.539,.245,'plate',1.761,7)
     barrel(4.167,y,3.518,.178,.271,'steel',.062,7)
    }
    barrel(4.877,d*1.858,2.944,2.223,.22,'body',1.308)
   }
   if(gun){
    bias=d*2.472
    slab([[2.452,2.187],[2.276,3.47],[3.533,4.128],[4.223,3.795],[4.565,2.773]],d*1.034,1.013,'steel')
    for(const q of [-1,1])barrel(2.835,d*1.136,3.599+q*.306,3.739,.171,'rim',1.542,8)
   }
   joint=null
  }
  if(!gun)mountGun(-2.126,0,3.387,true,false,1.275)
  if(bus)for(let j=0;j<4;j++)block(-5.281+j*.257,0,3.171+j*.051,.109,2.32,.132,'steel')
  if(ambulance)for(let j=0;j<2;j++)block(2.86,0,3.788,j?.354:1.284,j?1.284:.354,.073,'accent')
 }
 function greycar(){
  const fab=id==='mfc',flak=id==='mdc'
  body([[-3.259,1.042,.938,1.814],[-2.286,1.394,.574,2.037],[-1.296,1.483,.463,2.792],[.58,1.55,.478,2.859],[2.733,1.24,.688,1.715]],'body')
  for(const d of [-1,1]){
   bias=3*d
   slab([[-1.999,1.398],[-1.834,1.953],[-1.179,2.708],[.232,2.753],[.568,2.225],[.377,1.226]],d*1.437,.122,'plate')
   slab([[-1.834,1.977],[-1.168,2.682],[.195,2.628],[.31,2.138]],d*1.518,.075,'window')
   slab([[-1.085,.745],[-1.586,1.46],[-.934,1.905],[.319,1.925],[.731,.935]],1.53*d,.111,'steel')
   for(const q of [-1,1]){
    bias=d>0?4.939+q: -3.2
    wheel(q*2.143,d,.945,1.568,.895)
    slab([[q*2.143-1.06,1.513],[q*2.143-.673,2.17],[q*2.143+.781,2.177],[q*2.143+1.06,1.444],[q*2.143+.636,1.972],[q*2.143-.628,1.953]],d*1.636,.895,'rim')
   }
   bias=4.13
   block(-2.971,1.454*d,1.765,.78,.682,.584,'steel')
   block(-3.359,1.443*d,1.802,.072,.547,.244,'lamp')
   block(-3.364,1.443*d,1.521,.085,.376,.082,'accent')
   beam([[-3.356,1.131*d,1.954],[-1.431,1.144*d,2.837],[-.613,1.161*d,2.891]],'rim',4.37)
  }
  bias=4.415
  slab([[-3.291,1.885],[-1.597,2.791],[-1.269,2.698],[-2.677,1.778]],0,2.097,'window')
  slab([[-3.43,1.123],[-3.4,1.872],[-3.287,1.953],[-3.04,1.862],[-2.949,1.12]],0,2.054,'rubber')
  block(-3.287,0,1.054,.982,2.441,.215,'plate')
  for(let j=0;j<9;j++)block(-1.671,-.761+j*.187,2.814,.151,.144,.121,'lamp')
  bias=.75
  body([[.401,1.413,1.453,2.789],[1.146,1.486,1.66,fab?3.126:2.672],[2.941,1.431,1.47,fab?3.164:2.275],[3.179,1.291,1.33,2.285]],'plate')
  if(fab)for(const d of [-1,1]){
   bias=d*5.44
   slab([[.971,2.303],[1.384,3.007],[2.873,3.023],[2.929,2.353]],d*1.522,.1,'steel')
   for(let j=0;j<5;j++)block(1.485+j*.249,d*1.604,2.656,.121,.094,.521,'rim')
   block(2.217,d*1.618,2.372,.747,.08,.067,'lamp')
  }
  if(flak){
   joint=[2,-.11,.85]
   mountGun(-.11,0,3.019,true,true,2.348)
   for(const d of [-1,1])slab([[-.437,3.438],[-.249,3.987],[1.731,3.67],[1.468,3.039]],d*.911,.403,'steel')
  }else mountGun(-.529,0,2.891,true,false,1.023)
 }

 // Articulated suspension, open axles, cantilever mining head. On the DS
 // the second operator sits outboard, on the boom side, ahead of the rear bogie.
 function miner(){
  const dual=id==='rocds',nose=dual?-3.196:-1.939,tail=dual?2.929:2.07,Y=dual?2.071:1.63,R=dual?.822:.755
  const axles=dual?[nose,1.064,tail]:[nose,tail]
  body([[-1.398,.691,.586,1.31],[-.444,1.053,.44,1.543],[1.177,.968,.517,1.529],[tail+.418,.851,.705,1.308]],'steel')
  slab([[-1.225,1.062],[-1.067,2.603],[-.53,2.909],[.712,2.83],[.921,2.261],[.713,1.218]],0,1.74,'window',1.35)
  slab([[-1.12,2.608],[-.965,2.836],[-.548,3.014],[.868,2.974],[.92,2.812],[-.615,2.873]],0,1.87,'plate')
  for(let i=0;i<5;i++)block(-.712+.316*i,0,2.999,.056,1.673,.077,'rim',.74)
  block(.792,0,1.978,.246,1.94,1.685,'steel')
  body([[.894,.951,1.006,2.663],[1.27,1.098,.859,3.023],[tail+.062,1.038,.942,2.92],[tail+.629,.87,1.546,2.58]],'plate')
  for(let i=0;i<(dual?6:3);i++)block(1.25+.281*i,0,3.035,.186,1.86,.081,'rim')
  for(const d of [-1,1]){
   bias=d*1.12
   slab([[-1.642,1.44],[-1.27,1.924],[.553,1.806],[.781,2.765],[1.094,2.661],[.881,1.337],[-.92,.912]],d*.924,.14,'plate')
   beam([[-1.276,.913*d,1.47],[-1.089,.928*d,2.619],[-.612,.948*d,2.938],[.776,.946*d,2.965]],'edge',2.9)
   block(-1.275,.61*d,1.634,.128,.279,.136,'lamp')
   for(const x of axles){
    bias=1.24*d
    const a=x<0?-.69:x-.749
    slab([[x-.199,.716],[x-.126,1.041],[a,1.295],[a+.215,.939],[x+.065,.587]],d*(Y-.416),.375,'plate')
    beam([[x,.93*d,.96],[x,Y*d,R],[a,Y*d,1.127],[a,.83*d,1.056]],'steel',3.95)
    block(x,Y*d*.648,R,.337,Y*.74,.246,'steel')
    bias=d*3.78;wheel(x,d,R,Y,.714)
   }
   bias=d*2.21
   beam([[.861,1.087*d,1.469],[1.34,1.087*d,2.691],[tail,1.056*d,2.568]],'edge',2)
  }
  bias=-2.618
  const h=dual?1.945:1.394,k=dual?-1.962:-1.227
  block(.275,-h*.89,1.841,.76,.77,1.067,'steel')
  pivot(.302,-h,2.161,.332,.38,-1)
  slab([[-.087,2.21],[.15,2.468],[k,2.38],[k-.293,1.904],[k+.047,1.912]],-h,.431,'plate')
  block(k-.426,-h,2.064,1.164,.676,.671,'steel')
  barrel(k-.772,-h,2.087,.517,.223,'rim',-.089)
  block(k-1.279,-h,1.983,.161,.256,.181,'lamp')
  if(dual){
   block(-1.156,-h,1.565,1.817,.935,.265,'plate')
   block(-.683,-h,2.357,.282,.933,1.54,'rubber')
   block(-.786,-h,3.104,.246,.681,.429,'steel')
   for(const d of [-1,1])beam([[-1.861,-h+.487*d,1.524],[-1.852,-h+.487*d,2.731],[-1.524,-h+.487*d,3.154],[-.621,-h+.487*d,3.204]],'plate',4.2)
  }
 }
 function pelican(){
  body([[-3.168,1.023,.689,1.46],[-2.639,1.182,.41,1.532],[-.862,1.117,.39,1.306],[2.955,1.085,.58,1.27]],'steel')
  slab([[-3.124,1.334],[-2.991,2.796],[-2.595,3.102],[-1.477,3.181],[-1.141,2.949],[-1.083,1.164]],0,2.075,'window')
  block(-2.058,0,3.124,1.738,2.24,.16,'plate')
  block(1.012,0,1.258,3.962,2.471,.152,'plate')
  for(const d of [-1,1]){
   bias=d*1.49
   slab([[-3.068,1.221],[-3.029,1.726],[-1.74,1.572],[-1.697,3.124],[-1.233,2.954],[-1.079,1.113]],d*1.028,.176,'plate')
   beam([[-3.071,d*1.054,1.385],[-2.937,d*1.052,2.684],[-2.596,d*1.052,3.121],[-1.409,d*1.052,3.124]],'edge',2.43)
   block(-3.152,d*.756,1.344,.083,.449,.113,'lamp')
   for(const x of [-2.123,2.03]){bias=d*3.04;wheel(x,d,.676,1.319,.644)}
   bias=1.228*d
   for(const x of [.001,1.765]){
    block(x,0,2.073,1.657,1.689,1.538,'body')
    for(const t of [-1,1])block(x+.786*t,d*.87,2.096,.073,.075,1.475,'rim')
    for(let i=0;i<5;i++)block(x-.507+i*.25,d*.883,2.192,.121,.087,.922,'steel')
    block(x,d*.913,1.623,1.401,.064,.158,'accent')
   }
  }
 }

 function bogie(){
  const cargo=/mule|csv/.test(id)
  const cart=type==='buggy'||cargo,half=cart?3:3.76
  const width=1.23
  body([[-half,width*.72,.74,1.14,.15,.09],[-half*.69,width,.49,1.65,.23,.18],[half*.8,width,.53,1.8,.21,.3],[half,width*.77,.72,1.36]],'steel')
  {
   const z=cart?2.62:3.24
   const left=-half*.87,right=.8
   slab([[left,1.18],[left+.1,1.57],[left+.92,z-.24],[left+1.34,z],[right,z-.02],[right+.12,1.2]],0,width*1.78,'window')
   block((left+1.17+right)/2,0,z,right-left-1.11,width*1.93,.15,'plate')
   if(cargo){for(let j=0;j<5;j++)block(1.01+j*.39,0,1.83,.31,2.28,.14,'plate')}
  }
  for(const q of [-1,1]){
   const y=q*width
   bias=q*1.55
   {
    const z=cart?2.685:3.34
    const front=-half*.87,last=.8
    beam([[front,1.2*q*width,1.29],[front+1.22,y,z],[last,y,z],[last+.42,y,1.16]],'plate',3)
    beam([[front+.52,y,1.39],[last+.41,y,1.47],[half-.51,y,1.71]],'edge',2.13)
    slab([[front+.54,1.48],[front+.98,1.96],[last-.12,1.96],[last+.28,1.58],[last+.22,1.28]],y,.15,'plate')
    const axles=cargo&&/mule/.test(id)?[-.63,0,.63]:[-.65,.65]
    for(const n of axles){
     bias=q*2
     const a=n*half,r=cart?.685:.791
     wheel(a,q,r,width+.15,.64)
     bias+=q*.51
     slab([[a-r*1.1,r*1.88],[a-r*.81,r*2.11],[a+r*.68,r*2.12],[a+r*1.2,r*1.61],[a+r*.66,r*2.29],[a-r*.85,r*2.29]],q*(width+.16),.63,'plate',.92)
    }
   }
   if(id==='mule'){
    // Front cargo mount, shown empty. The two pads grip a box from its
    // sides. The mount has no live state here, so never show it deployed.
    // Tie each hinge into a single cross-member, clear of the wheel hubs.
    bias=2.8
    if(q<0)block(-half+.055,0,.755,.31,1.96,.265,'steel',.82)
    const x=-half
    slab([[x+.36,.59],[x+.21,.9],[x-.10,.9],[x-.245,.76],
          [x-.245,.51],[x+.03,.49]],q*.891,.35,'plate',.86)
    slab([[x-.076,.75],[x-.27,.79],[x-.4,.68],[x-.4,.51],
          [x-.314,.435],[x-.099,.483]],q*.953,.215,'steel',.81)
    // A small inset contact pad and bright end cap read even on a phone.
    block(x-.266,q*.817,.604,.233,.079,.196,'rubber',.76)
    pane([[x-.405,q*.853,.657],[x-.405,q*1.053,.657],
          [x-.405,q*1.053,.542],[x-.405,q*.853,.542]],'accent',.8,1.42,1)
   }
   bias=3.1;block(-half+.02,q*width*.58,1.12,.13,.48,.146,'lamp')
  }
 }
  // ATLS family. The right-hand tool remains visible at the presentation angle.
  // IKTI is a combat conversion, even on the GEO frame.
  function barrel(x,y,z,L,r,c='steel',rise=0,n=10){
   const ring=(q,s)=>Array.from({length:n},(_,i)=>[x-q*L,y+s*r*Math.cos(i*T/n),z+rise*q+s*r*Math.sin(i*T/n)])
   mesh(ring(0,1),ring(.91,.96),c,.68)
   mesh(ring(.91,1.065),ring(1,1.065),'plate',.79)
   pane(ring(1.003,.70),'window',.9)
  }
  function pivot(x,y,z,r,h,q){
   const wheel=(d,s)=>Array.from({length:10},(_,i)=>[x+r*s*Math.cos(T*i/10),y+q*d,z+r*s*Math.sin(T*i/10)])
   mesh(wheel(-h*.52,1),wheel(h*.52,1),'rim',.7)
   pane(wheel(h*.538,.76),'rubber',.83)
   pane(wheel(h*.547,.45),'steel',.8)
   pane(wheel(h*.566,.22),'accent',.67)
  }
  function mech(){
   const assault=id.includes('ikti'),geo=!assault&&id!=='atls',jump=geo||id.includes('geo')||id.includes('akuma')
   const akuma=id==='atlsiktiakuma',rad=id==='argoatlsiktirad'
   block(.18,0,2.13,1.18,1.44,.37,'steel')
   slab([[.13,2.18],[.18,4.2],[.52,4.45],[.87,4.14],[.92,2.52],[.59,2.15]],0,1.26,'steel')
   // Recessed pilot seat, pedals, harness and the curved protective hoops.
   block(-.11,0,2.53,.74,.76,.22,'rim')
   slab([[.03,2.52],[.32,3.94],[.12,4.07],[-.22,2.66]],0,.73,'body')
   block(.17,0,3.76,.47,.65,.36,'rubber')
   block(.45,0,4.23,1,1.11,.17,'steel')
   for(const d of [-1,1]){
    const y=.657*d,w=.128*d,step=d>0?-.16:.15
    bias=d*.66
    const cage=[[-.73,2.26],[-.97,3.11],[-.71,3.78],[-.27,4.22],[.54,4.33]]
    for(let j=1;j<cage.length;j++){
     const [x,z]=cage[j-1],[u,t]=cage[j]
     slab([[x,z],[u,t],[u+.086,t-.08],[x+.086,z-.08]],y,.094,'rim',.82)
    }
    slab([[-.74,2.27],[-.95,2.94],[-.13,3.07],[.33,3.66],[.44,2.35]],y,.15,'plate')
    beam([[-.63,y,2.4],[-.02,y,2.66],[.48,y,3.54],[.5,y,4.18]],'edge',2)
    block(-.54,y*.8,2.97,.59,.28,.19,'window')
    block(-.65,y*.8,3.074,.19,.2,.03,'lamp')
    if(!assault){
     beam([[-.25,d*.31,3.62],[-.32,d*.13,2.98],[-.31,d*.26,2.72]],'accent',3.25)
     slab([[-.97,3.13],[-.71,3.79],[-.27,4.19],[-.14,4.16],[-.61,3.73],[-.88,3.11]],y,.09,'steel')
    }else{
     // Side armour stops at the operator's elbows. Keep the shoulder gap open.
     slab([[-.78,2.37],[-.91,2.84],[-.69,3.005],[-.09,3.05],[.38,3.4],[.53,2.45]],y,.183,'steel',.86)
     slab([[-.82,2.66],[-.85,2.834],[-.33,2.96],[-.2,2.83],[-.36,2.68]],y+d*.093,.061,'plate',.79)
     beam([[-.81,y+d*.137,2.83],[-.5,y+d*.137,2.897]],'accent',1.46)
     slab([[.075,3.31],[.08,4.16],[.27,4.27],[.39,3.82],[.279,3.36]],y,.129,'rim',.82)
     // The unglazed sides show the pilot's sleeves and control grips.
     slab([[-.407,3.46],[-.483,3.4],[-.49,3.108],[-.366,3.056],[-.281,3.29],[-.221,3.414]],d*.303,.166,'rim',.73)
     slab([[-.37,3.055],[-.448,3.017],[-.696,3.105],[-.707,3.189],[-.563,3.198],[-.387,3.143]],d*.386,.155,'body',.81)
     block(-.69,d*.399,3.128,.117,.139,.129,'rubber',.71)
     beam([[-.45,d*.29,3.41],[-.497,d*.327,3.121],[-.628,d*.365,3.179]],'rim',1.45,.128)
     beam([[-.66,d*.394,2.99],[-.723,d*.397,3.19]],'edge',1.36)
    }
    joint=[3,d,0]
    // Load-bearing shanks on real boots, with a staggered stance.
    const shin=(loop,width,mat,k=0)=>slab(loop.map(([x,z])=>[x+step*(1-z/2.5),z]),y+d*k,width,mat)
    shin([[-.16,2.32],[-.81,1.16],[-.5,.96],[.55,1.95],[.48,2.32]],.49,'steel')
    shin([[-.22,2.03],[-.53,1.49],[-.39,1.42],[.19,1.98]],.508,'plate',.08)
    shin([[-.69,1.23],[-.74,.95],[-.17,.14],[.24,.23],[-.1,1.1]],.47,'steel')
    shin([[-.22,.97],[.12,.46],[.25,.49],[.02,1.17]],.33,'rim',.13)
    shin([[-1.04,.05],[-.91,.22],[-.24,.45],[.49,.34],[.62,.05]],.75,'plate')
    shin([[-1.09,0],[-1.03,.12],[.62,.13],[.65,.02]],.795,'rubber')
    for(let j=0;j<5;j++)block(-.87+step+j*.315,y,.075,.086,.804,.086,'tread')
    block(.41+step,y,.286,.3,.67,.34,'steel')
    pivot(-.53+step*.53,y,1.153,.325,.63,d)
    pivot(.055,y,2.108,.35,.598,d)
    joint=null
    // Shoulder drive, exposed rams and articulated elbows.
    const z=1.32*d
    block(.14,d*.97,3.85,.82,.64,.712,'rubber')
    slab([[-.44,3.68],[-.51,4.07],[-.19,4.39],[.56,4.32],[.76,3.94],[.4,3.5]],z,.8,'plate')
    pivot(.05,z,3.88,.318,.83,d)
    slab([[.38,3.66],[-.21,3.78],[-.51,2.61],[-.13,2.52],[.31,3.24]],z,.38,'steel')
    slab([[-.24,3.51],[-.47,2.73],[-.26,2.62],[.08,3.38]],z+d*.158,.24,'rim')
    block(.07,d*1.196,2.998,.085,.095,.79,'accent')
    pivot(-.31,z,2.638,.318,.648,d)
    joint=[4,d,assault?1:0]
    const arm=assault?0:(d===1?.24:.49)
    slab([[-.14,2.49],[-.42,2.83],[-1.44,2.79-arm],[-1.54,2.28-arm],[-.38,2.32]],z,.57,'plate')
    beam([[-.6,z+w*2.3,2.62],[-1.36,z+w*2.3,2.615-arm]],'accent',2.25)
    block(-.516,z,4,.148,.433,.104,'lamp')
    if(jump){
     slab([[.64,2.68],[.56,4.04],[.902,4.55],[1.34,4.4],[1.47,2.92],[1.26,2.57]],d*.848,.613,'steel')
     for(let j=0;j<5;j++)block(1.281,d*.848,3.87-j*.14,.34,.72,.072,'rim')
     block(1.12,d*.848,2.533,.47,.49,.25,'rubber')
     block(1.12,d*.848,2.448,.382,.506,.07,'accent')
    }
    if(assault){
     const gz=2.559
     slab([[-.88,2.28],[-1.22,2.99],[-2.09,3.04],[-2.49,2.72],[-2.44,2.33],[-1.61,2.062]],z,.769,'steel')
     slab([[-1.13,2.76],[-1.53,3.02],[-2.14,2.96],[-2.47,2.64],[-2.36,2.39],[-1.96,2.38]],z+d*.339,.147,'plate')
     barrel(-1.94,z,gz,akuma?1.47:1.76,akuma?.238:.152)
     if(akuma)for(let j=0;j<3;j++)barrel(-2.46-j*.249,z,gz,.168,.268,'rim',0,8)
     else barrel(-2.29,z,gz+.191,.81,.064,'rim',0,6)
     for(let j=0;j<4;j++)beam([[-1.64-j*.118,z+d*.422,2.9],[-1.76-j*.118,z+d*.422,2.75]],'accent',1.7)
     if(rad)block(.42,d*.93,4.19,.615,.406,.68,'accent')
    }else if(d===1){
     const tz=2.314
     if(geo){
      barrel(-1.36,z,tz,1.12,.287,'steel')
      for(let i=0;i<3;i++)barrel(-1.73-.213*i,z,tz,.119,.316,'rim')
      barrel(-2.467,z,tz,.386,.158,'accent')
      block(-2.875,z,tz,.068,.21,.21,'lamp')
      block(.504,z,2.091,.87,.834,.991,'steel')
      for(const k of [-1,1])block(.51,z,2.09+k*.416,.936,.898,.118,'plate')
      for(let j=0;j<4;j++)block(.221+j*.191,z+.433,2.08,.052,.047,.61,'rim')
     }else{
      // Tractor emitter, not two mechanical pincers.
      block(-1.674,z,tz,.682,.854,.767,'steel')
      barrel(-1.819,z,tz,.224,.322,'accent')
      for(const q of [-1,1])slab([[-1.56,2.34+q*.18],[-1.8,2.34+q*.492],[-2.28,2.34+q*.432],[-2.3,2.34+q*.246]],z,.714,'plate')
      block(-2.04,z,tz,.087,.381,.314,'lamp')
     }
    }else{
     pivot(-1.51,z,2.05,.206,.471,d)
     for(const k of [-1,1])slab([[-1.57,2.098],[-1.78,2.06+.272*k],[-2.111,2.07+.225*k],[-2.041,2.071+.096*k],[-1.774,2.07+.127*k]],z,.36,'rim')
    }
    joint=null
   }
   bias=1.8
   if(assault){
    // Seated posture. A narrow centre guard is separate from the backrest.
    // The helmet visor belongs to the operator, not to a full-width canopy.
    bias=.32
    slab([[-.148,2.7],[-.33,2.875],[-.548,3.31],[-.517,3.486],[-.138,3.47],[.022,3.111],[.037,2.839]],0,.454,'steel',.89)
    for(const d of [-1,1]){
     beam([[-.529,d*.199,3.483],[-.557,d*.125,3.292],[-.436,d*.082,3.03]],'accent',1.69,.155)
     slab([[-.072,2.878],[-.182,2.974],[-.628,2.766],[-.645,2.632],[-.44,2.597],[-.093,2.701]],d*.197,.233,'rim',.83)
     slab([[-.636,2.71],[-.712,2.672],[-.842,2.357],[-.744,2.31],[-.568,2.53],[-.541,2.671]],d*.218,.184,'body',.76)
    }
    block(-.426,0,3.503,.25,.244,.119,'rubber',.62)
    const helm=(x,z,r,u)=>Array.from({length:8},(_,j)=>[x+r*Math.cos(j*T/8),r*Math.sin(j*T/8),z+u*Math.cos(j*T/8)])
    const jaw=helm(-.475,3.524,.143,.019),brim=helm(-.493,3.737,.188,.015),cap=helm(-.485,3.841,.115,0)
    mesh(jaw,brim,'rim',.51,1,false)
    mesh(brim,cap,'plate',.58,.96,false);pane(cap,'rim',.64,.9)
    const visor=[[-.562,-.168,3.714],[-.664,-.108,3.716],[-.697,0,3.717],[-.664,.108,3.716],[-.562,.168,3.714]]
    for(let j=0;j<visor.length-1;j++){
     const a=visor[j],b=visor[j+1],low=v=>[v[0]+.018,v[1]*.94,v[2]-.105]
     pane([a,b,low(b),low(a)],'window',.43,1,.22)
    }
    beam(visor,'lamp',2.31,.29)
    beam([[-.679,-.068,3.581],[-.697,0,3.566],[-.679,.068,3.581]],'accent',1.16,.25)
    // Folded brow, paired slim uprights, shallow lower plate and clear viewshield.
    bias=1.8
    const half=akuma?.396:rad?.39:.369
    const lip=akuma?-1.031:-1.009
    block(-.237,0,4.182,.289,half*2+.147,.127,'steel',.84)
    for(const d of [-1,1]){
     const a=d*half
     slab([[-.931,3.121],[-.726,3.77],[-.31,4.162],[-.262,4.139],[-.679,3.731],[-.887,3.131]],a,.059,'rim',.89)
     beam([[-.931,a,3.121],[-.726,a,3.77],[-.313,a,4.161]],'edge',1.54,.12)
     block(-.298,a,4.14,.174,.142,.113,'plate',.8)
     block(-.388,a,4.157,.022,.083,.039,'lamp',.51)
     beam([[lip,a,2.91],[-.924,a,3.186]],'edge',1.31,.11)
    }
    // One thin, deliberately transparent screen on the central guard.
    pane([[-.929,-half,3.16],[-.726,-half,3.77],[-.55,-half,3.938],[-.55,half,3.938],[-.726,half,3.77],[-.929,half,3.16]],'edge',.53,.117)
    const apron=[[-.935,3.177],[lip,2.897],[lip+.036,2.425],[lip+.19,2.451],[-.775,3.127]]
    slab(apron,0,half*2+.085,'steel',.93)
    pane([[lip-.01,-half,2.912],[-.941,-half,3.153],[-.941,half,3.153],[lip-.01,half,2.912]],'plate',.78,.92,.063)
    for(const d of [-1,1]){
     beam([[lip+.017,d*(half-.054),2.54],[lip-.016,d*half,2.889],[-.95,d*half,3.168]],'rim',1.49,.13)
     for(const h of [2.68,2.807])beam([[lip-.029,d*half*.61,h],[lip-.029,d*half*.71,h]],'edge',1.83,.12)
     if(akuma||rad)beam([[lip-.023,d*.08,2.83],[lip-.03,d*.212,2.951]],'accent',akuma?2.7:1.6,.16)
    }
    beam([[lip-.031,-.168,2.647],[lip-.031,.168,2.647]],'accent',1.59,.15)
   }else block(-.25,0,4.191,.15,1.45,.12,'plate')
   block(-.795,0,2.549,.226,1.49,.282,'body')
   for(let j=0;j<3;j++)block(-.911,0,2.461+j*.078,.072,.927,.025,'accent')
  }
 if(type==='truck')transport();else if(['mfc','mdc','mtc'].includes(id))greycar();else if(id==='roc'||id==='rocds')miner();else if(id==='pelican')pelican();else if(type==='rover')rover();else if(type==='mech')mech();else if(type==='lift')lift();else if(type==='tank'){if(id==='nova')nova();else storm()}else if(id.startsWith('cyclone'))cyclone();else if(type!=='unknown')bogie()
 return facets
}
 const ink={
  edge:['117,226,255',.91,'38,121,163',.32],
  steel:['101,200,235',.68,'9,36,58',.86],
  plate:['139,222,242',.74,'39,107,137',.68],
  body:['115,206,243',.72,'20,69,99',.84],
  window:['146,242,255',.86,'4,21,38',.88],
  rubber:['76,187,239',.57,'6,29,46',.89],
  rim:['119,218,255',.85,'24,78,104',.77],
  tread:['92,196,238',.75,'22,75,102',.6],
  lamp:['209,254,255',1,'175,248,255',1],
  accent:['255,210,131',.95,'239,170,93',.46]}
// Canvas fallback: keep the same framing as the parked mesh.
function relative([x,y,z],rig,{distance=0,turn=0,lift=0,bank=0,feet=[],soleTurn=[],torso=[],heading=0,curvature=0,rear=0}){
 const [kind,h,j,k=0,side=0]=rig||[]
 const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
 if(kind===1||kind===6){
  const [u,v]=rot(x-h,z-j,(distance-k*heading)/(kind===1?j:.385))
  const [a,b]=rot(u,y-k,kind===1?wheelAngle(h,k,curvature,rear):0)
  return [h+a,k+b,j+v]
 }
 if(kind===5){
  const a=belt(h,j,k),b=belt(h,j,k+distance-side*heading)
  const [u,v]=rot(x-a[0],z-a[1],b[2]-a[2])
  return [b[0]+u,y,b[1]+v]
 }
 if(kind===2){
  const [u,v]=rot(x-h,y,turn*j);x=u+h;y=v
 }
 if(kind===3||kind===4){
  const n=h>0?0:2,u=feet?.[n]||0,v=feet?.[n+1]||0
  if(kind===3){
   const q=Math.min(1,Math.max(0,(z-.42)/1.75)),a=1-q*q*(3-2*q)
   const [tx,ty]=rot(x,y,(soleTurn[n+1]||0)*a)
   return [tx+u*a-v*.51*Math.max(0,1-Math.abs(1-z)),ty+(soleTurn[n]||0)*a+bank*(1-a),z+v*a+lift*(1-a)]
  }
  const r=rot(x+.31,z-2.638,u*.235+turn*(.055+j*.28))
  x=r[0]-.31;z=r[1]+2.638
  if(j>0)y-=Math.max(0,-x-.38)*turn*.36
 }
 if(torso.length){
  const [a,b]=rot(x,y,torso[0]),[dy,dh]=rot(b,z-2.15,torso[1])
  return [a,dy+bank,dh+2.15+lift]
 }
 return [x,y+bank,z+lift]
}
function project(ctx,facets,rect,yaw=.68,pitch=.31,pose){
 const s=Math.sin(yaw),c=Math.cos(yaw),h=Math.sin(pitch),v=Math.cos(pitch)
 const ps=([x,y,z])=>[x*c+y*s,(-x*s+y*c)*h-z*v,(-x*s+y*c)*v+z*h]
 const parked=pose?([x,y,z])=>[x*Math.cos(PARK)+y*Math.sin(PARK),(-x*Math.sin(PARK)+y*Math.cos(PARK))*h-z*v,(-x*Math.sin(PARK)+y*Math.cos(PARK))*v+z*h]:ps
 const list=facets.map(q=>{const a=q.v.map(parked);return {...q,a,depth:q.layer+a.reduce((t,p)=>t+p[2],0)/a.length}})
 const flats=list.flatMap(q=>q.a),xs=flats.map(p=>p[0]),ys=flats.map(p=>p[1])
 const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,H=Math.max(...ys)-y0
 const sc=Math.min(rect.w/w,rect.h/H)
 const x=rect.x+(rect.w-sc*w)/2-x0*sc,y=rect.y+(rect.h-sc*H)/2-y0*sc
 if(pose)for(const item of list)item.a=item.v.map(p=>ps(relative(p,item.joint,pose)))
 const scale=rect.w/850
 ctx.save();ctx.translate(x,y);ctx.lineCap='round';ctx.lineJoin='round'
 list.sort((a,b)=>a.depth-b.depth)
 for(const q of list){
  const [line,la,fill,fa]=ink[q.color]
  ctx.beginPath()
  for(let i=0;i<q.a.length;i++){
   const a=q.a[i]; if(!i)ctx.moveTo(a[0]*sc,a[1]*sc);else ctx.lineTo(a[0]*sc,a[1]*sc)
  }
  if(q.fill){
   ctx.closePath()
   ctx.fillStyle=col(fill,q.fill*fa)
   ctx.fill()
  }
  if(q.color==='lamp'){ctx.shadowBlur=13*scale;ctx.shadowColor='#7feaff'}
  ctx.lineWidth=Math.max(.35,scale*q.line*1.16)
  ctx.strokeStyle=col(line,la*(.89+q.depth*.045))
  ctx.stroke()
  ctx.shadowBlur=0
 }
 ctx.restore()
}
// One interleaved draw for an entire model. Stable drawing order at the
// presentation angle keeps translucent edges from flickering on slow turns.
// Fixed camera for the last pose, matching mount(). Draw contact once per
// model, on the parking plane directly beneath the wheels, tracks or feet.
function footprint(canvas,facets,hover,tint){
 const g=canvas.getContext('2d')
 if(!g)return
 g.clearRect(0,0,canvas.width,canvas.height)
 if(!facets.length)return
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity,lo=Infinity
 const a=Math.cos(.623),s=Math.sin(.623),h=Math.sin(.296),v=Math.cos(.296)
 const pts=[]
 for(const f of facets)for(const [x,y,z] of f.v){
  const X=x*a+y*s,Y=(-x*s+y*a)*h
  l=Math.min(l,X);r=Math.max(r,X)
  t=Math.min(t,Y-z*v);b=Math.max(b,Y-z*v);lo=Math.min(lo,z)
  pts.push([X,Y,z])
 }
 const scale=Math.min(1176*.93/(r-l),604*.878/(b-t)),pc=scale*983.04/1176,py=scale*504.14/604
 const cx=512-(l+r)*pc*.5,cy=252.07-((b+t)*.5+(hover?lo-.38:lo)*v)*py
 const floor=new Map(),top=new Map()
 for(const [x,y,z] of pts){
  const X=cx+pc*x,Y=cy+py*y
  if(z-lo<.11)floor.set(Math.round(X/5)+','+Math.round(Y/4),[X,Y])
  if(z-lo<1.25||hover)top.set(Math.round(X/6)+','+Math.round(Y/6),[X,Y])
 }
 function cast(values,dx,dy,fill,blur){
  if(values.size<3)return
  const q=[...values.values()].sort((p,q)=>p[0]-q[0]||p[1]-q[1])
  function span(list){
   const a=[]
   for(const p of list){
    while(a.length>=2){
     const A=a.at(-2),B=a.at(-1)
     if((B[0]-A[0])*(p[1]-A[1])>(B[1]-A[1])*(p[0]-A[0]))break
     a.pop()
    }
    a.push(p)
   }
   return a
  }
  const path=[...span(q),...span(q.reverse())]
  g.save();g.beginPath()
  for(const [x,y] of path)g.lineTo(x+dx,y+dy)
  g.closePath();g.filter='blur('+blur+'px)';g.fillStyle=fill;g.fill();g.restore()
 }
 cast(top,30,13,'#000512b9',hover?19:12)
 cast(floor,4,4,hover?'#05132384':'#00030cca',6)
 if(!hover)for(const [x,y] of floor.values()){
  g.save();g.translate(x,y);g.scale(26,6)
  const q=g.createRadialGradient(0,0,0,0,0,1)
  q.addColorStop(0,'#000211c4');q.addColorStop(1,'#00021100')
  g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
 }
 const rim=canvas.width*.42
 g.save();g.translate(cx-47,cy);g.scale(rim,54)
 const q=g.createRadialGradient(0,0,0,0,0,1)
 q.addColorStop(0,tint+(hover?'55':'23'));q.addColorStop(1,tint+'00')
 g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
}
function mount(canvas,facets,tint,trim){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'})
 if(!gl){
  const ctx=canvas.getContext('2d')
  return (yaw=.623,pose)=>{
   if(!ctx)return
   ctx.clearRect(0,0,canvas.width,canvas.height)
   const w=Math.min(1176,canvas.width),h=Math.min(604,canvas.height)
   project(ctx,facets,{x:(canvas.width-w*.93)*.5,y:(canvas.height-h*.878)*.5,w:w*.93,h:h*.878},yaw,.296,pose)
  }
 }
 const prog=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(prog,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`attribute vec3 p; attribute vec3 twin; attribute float edge;
 attribute vec4 paint; uniform vec4 camera; uniform vec2 viewport; uniform vec3 offset;
 attribute vec4 rig; attribute float flank; uniform vec3 corner;
 uniform vec4 movement; // path, turret azimuth, frame lift, frame roll
 uniform vec4 pivotFeet; uniform vec2 torso;
 uniform vec4 legs; // right fore/aft + height, left fore/aft + height
 varying vec4 ink;
 vec2 rotate2(vec2 p,float a){
   float s=sin(a),c=cos(a);
   return vec2(p.x*c-p.y*s,p.y*c+p.x*s);
 }
 vec3 belt(float a, float b, float s){
   const float r=.484;
   float l=b-a,h=3.14159265*r;
   s=mod(s,2.*(l+h));
   if(s<l)return vec3(a+s,.039,0.);
   if(s<l+h){
     float v=(s-l)/r;
     return vec3(b+sin(v)*r,.523-cos(v)*r,v);
   }
   if(s<2.*l+h)return vec3(b-(s-l-h),1.007,3.14159265);
   float v=(s-2.*l-h)/r+3.14159265;
   return vec3(a+sin(v)*r,.523-cos(v)*r,v);
 }
 vec3 pose(vec3 u){
   if(rig.x==1.){
     vec2 axis=rig.yz;
     float d=movement.x-rig.w*corner.y;
     u.xz=rotate2(u.xz-axis,d/axis.y)+axis;
     if(axis.x<0. && abs(corner.x)>.00001){
       vec2 pivot=vec2(axis.x,rig.w);
       float a=clamp(atan((axis.x-corner.z)*corner.x,1.-rig.w*corner.x),-.55,.55);
       u.xy=rotate2(u.xy-pivot,a)+pivot;
     }
     return u;
   }
   if(rig.x==5.){
     vec3 a=belt(rig.y,rig.z,rig.w);
     vec3 b=belt(rig.y,rig.z,rig.w+movement.x-flank*corner.y);
     u.xz=rotate2(u.xz-a.xy,b.z-a.z)+b.xy;
     return u;
   }
   if(rig.x==6.){
     u.xz=rotate2(u.xz-rig.yz,(movement.x-rig.w*corner.y)/.385)+rig.yz;
     return u;
   }
   if(rig.x==2.){
     vec2 pivot=vec2(rig.y,0.);
     u.xy=rotate2(u.xy-pivot,movement.y*rig.z)+pivot;
   }else if(rig.x==3.){
     vec2 foot=rig.y>0.?legs.xy:legs.zw;
     vec2 pivot=rig.y>0.?pivotFeet.xy:pivotFeet.zw;
     float sole=1.-smoothstep(.42,2.17,u.z);
     u.xy=rotate2(u.xy,pivot.y*sole);
     u.y+=pivot.x*sole;
     // Knee flexion and the heel stay continuous about the hip.
     u.x+=foot.x*sole-foot.y*.51*(1.-abs(1.-clamp(u.z,0.,2.)));
     u.z+=foot.y*sole+movement.z*(1.-sole);
     u.y+=movement.w*(1.-sole);
     return u;
   }else if(rig.x==4.){
     vec2 arm=rig.y>0.?legs.xy:legs.zw;
     vec2 elbow=vec2(-.31,2.638);
     u.xz=rotate2(u.xz-elbow,arm.x*.235+movement.y*(.055+rig.z*.28))+elbow;
     if(rig.z>0.)u.y-=max(0.,-u.x-.38)*movement.y*.36;
   }
   if(torso.x!=0.||torso.y!=0.){
     u.xy=rotate2(u.xy,torso.x);
     u.yz=rotate2(u.yz-vec2(0.,2.15),torso.y)+vec2(0.,2.15);
   }
   u.z+=movement.z;u.y+=movement.w;
   return u;
 }
 vec2 proj(vec3 pt){vec3 v=pose(pt);return vec2(dot(v.xy,camera.xy),dot(v.xy,vec2(-camera.y,camera.x))*camera.z-v.z*camera.w);}
 void main(){vec2 a=proj(p);vec2 n=proj(twin)-a;vec2 q=(a-offset.xy)*offset.z;
 q+=edge*vec2(n.y,-n.x)/max(length(n),0.0001);
 gl_Position=vec4(q*vec2(2.,-2.)/viewport,0.,1.);ink=paint;}`)
 shader(gl.FRAGMENT_SHADER,`precision mediump float; varying vec4 ink;
 void main(){float band=0.95+0.05*sin(gl_FragCoord.y*2.12);
 gl_FragColor=vec4(ink.rgb*band*ink.a,ink.a);}`)
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog)
 const cos=Math.cos(.623),sin=Math.sin(.623),h=Math.sin(.296),v=Math.cos(.296)
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(const f of facets){
  let d=0
  for(const [x,y,z] of f.v){
   const X=x*cos+y*sin,Y=(-x*sin+y*cos)*h-z*v
   left=Math.min(left,X);right=Math.max(right,X);top=Math.min(top,Y);bottom=Math.max(bottom,Y)
   d+=(-x*sin+y*cos)*v+z*h
  }
  f.z=f.layer+d/f.v.length
 }
 const W=canvas.width,H=canvas.height,gw=Math.min(1176,W),gh=Math.min(604,H)
 const scale=Math.min(gw*.93/(right-left),gh*.878/(bottom-top))
 const parse=s=>[1,3,5].map(n=>parseInt(s.slice(n,n+2),16)/255)
 const light=parse(tint),amber=parse(trim)
 function color(rgb,a,c){
  const p=rgb.split(',').map(Number),t=c==='accent'?amber:light
  const amt=c==='lamp'?.31:c==='accent'?.8:.92
  return p.map((j,i)=>{const w=Math.max(...p)/255;return (t[i]*w+(1-t[i])*Math.max(0,Math.min(...p)/255-.29)*.77)*amt+(1-amt)*j/255}).concat(Math.min(1,Math.max(0,a)))
 }
 const stream=[],stationary=[0,0,0];let rig=stationary
 function vert(p,t,k,c){stream.push(p[0],p[1],p[2],t[0],t[1],t[2],k,c[0],c[1],c[2],c[3],rig[0],rig[1],rig[2],rig[3]||0,rig[4]||0)}
 for(const f of facets.sort((a,b)=>a.z-b.z)){
  rig=f.joint||stationary
  const [rgb,alpha,paper,opacity]=ink[f.color],s=f.v
  const fill=color(paper,opacity*f.fill,f.color),stroke=color(rgb,alpha*(.89+f.z*.045),f.color)
  if(f.fill)for(let i=1;i<s.length-1;i++)for(const p of [s[0],s[i],s[i+1]])vert(p,p,0,fill)
  const k=Math.max(.277,f.line*.58*gw/970)
  for(let i=0;i<s.length-(f.fill?0:1);i++){
   const p=s[i],t=s[(i+1)%s.length]
   vert(p,t,k,stroke);vert(p,t,-k,stroke);vert(t,p,k,stroke)
   vert(t,p,k,stroke);vert(t,p,-k,stroke);vert(p,t,k,stroke)
  }
 }
 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(stream),gl.STATIC_DRAW)
 for(const [key,len,off] of [['p',3,0],['twin',3,3],['edge',1,6],['paint',4,7],['rig',4,11],['flank',1,15]]){
  const a=gl.getAttribLocation(prog,key);gl.vertexAttribPointer(a,len,gl.FLOAT,false,64,off*4);gl.enableVertexAttribArray(a)
 }
 gl.uniform2f(gl.getUniformLocation(prog,'viewport'),W,H)
 gl.uniform3f(gl.getUniformLocation(prog,'offset'),(left+right)/2,(top+bottom)/2,scale)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const location=gl.getUniformLocation(prog,'camera'),count=stream.length/16
 stream.length=0
 const pivotFeet=gl.getUniformLocation(prog,'pivotFeet'),torso=gl.getUniformLocation(prog,'torso')
 const mv=gl.getUniformLocation(prog,'movement'),leg=gl.getUniformLocation(prog,'legs'),curve=gl.getUniformLocation(prog,'corner')
 function draw(yaw=.623,pose){
  gl.uniform4f(mv,pose?.distance||0,pose?.turn||0,pose?.lift||0,pose?.bank||0)
  gl.uniform3f(curve,pose?.curvature||0,pose?.heading||0,pose?.rear||0)
  const feet=pose?.feet,boot=pose?.soleTurn
  gl.uniform2f(torso,pose?.torso?.[0]||0,pose?.torso?.[1]||0)
  gl.uniform4f(pivotFeet,boot?.[0]||0,boot?.[1]||0,boot?.[2]||0,boot?.[3]||0)
  gl.uniform4f(leg,feet?.[0]||0,feet?.[1]||0,feet?.[2]||0,feet?.[3]||0)
  gl.viewport(0,0,W,H)
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(location,Math.cos(yaw),Math.sin(yaw),h,v)
  gl.drawArrays(gl.TRIANGLES,0,count)
 }
 draw.dispose=()=>{gl.deleteBuffer(buf);gl.deleteProgram(prog)}
 return draw
}
// Motion is sampled in metres of this model, not in page pixels.
// The rear axle is constrained to the path. Turn the front hubs about
// their own kingpins and allow each belt to accumulate its own distance.
function vehicleMotion(mesh,body,contact,tint){
 const walking=body==='mech',tracked=body==='tank',hover=body==='lift'
 const a=Math.cos(PARK),s=Math.sin(PARK),h=Math.sin(PITCH),v=Math.cos(PITCH)
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity,left=Infinity,right=-Infinity,breadth=0
 const hubs=new Map(),soles=new Map(),tracks=new Map()
 for(const f of mesh){
  const [k,x,z,y,side]=f.joint||[]
  if(k===1)hubs.set(x+'/'+y,[x,y,z])
  if(k===5)tracks.set(x+'/'+side,[x,z,side])
  for(const [X,Y,Z] of f.v){
   const u=X*a+Y*s,w=(-X*s+Y*a)*h-Z*v
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,w);b=Math.max(b,w)
   if(k===3&&Z<.08){
    if(!soles.has(x))soles.set(x,[Infinity,-Infinity,Infinity,-Infinity])
    const q=soles.get(x);q[0]=Math.min(q[0],X);q[1]=Math.max(q[1],X)
    q[2]=Math.min(q[2],Y);q[3]=Math.max(q[3],Y)
   }
   if(k!==2&&k!==4){left=Math.min(left,X);right=Math.max(right,X);breadth=Math.max(breadth,Math.abs(Y))}
  }
 }
 const S=Math.min(1176*.93/(r-l),604*.878/(b-t))
 const sx=S*983.04/1176,sy=S*504.14/604,ox=-(r+l)*sx*.5,oy=-24.93-(b+t)*sy*.5
 const axle=[...new Set([...hubs.values()].map(([x])=>x).filter(x=>x>=0))]
 const rear=axle.length?axle.reduce((c,d)=>c+d,0)/axle.length:0
 const length=Math.max(1,right-left)
 // A shallow arc keeps the chest in view. When the page changes the operator
 // steps round on the spot before advancing toward screen left. Each boot
 // owns a world-space landing pose; only a lifted boot may change it.
 function walk(entry,p,done=0){
  const near=.296,far=.123,head=Math.PI/2-near,turning=!entry&&!done
  const pivot=turning?3:0,steps=pivot+5
  const clamp=t=>Math.min(1,Math.max(0,t))
  const ease=t=>t*t*t*(10+t*(-15+6*t))
  const stride=entry?.61:.55,L=stride*5
  // Subtle asymmetric step timing keeps the weight transfer continuous.
  const base=clamp(p)*steps
  const u=base-.022*Math.sin(base*Math.PI*2)+.035*Math.sin(Math.PI*base)
  const radius=L/(near-far)
  const endX=(Math.cos(near)-Math.cos(far))*radius
  const endZ=(Math.sin(near)-Math.sin(far))*radius
  function pathAt(k){
   if(entry){
    const a=far+(near-far)*k/steps
    return {yaw:Math.PI/2-a,x:radius*(Math.cos(a)-Math.cos(far)),z:radius*(Math.sin(a)-Math.sin(far)),meters:k*stride}
   }
   const yaw=turning?head*(1-ease(clamp(k/pivot))):0
   // Ease out of the pivot with the first advancing boot, not the hip.
   const d=Math.max(0,k-pivot)
   const meters=turning&&d<1?stride*d*d*(2-d):stride*d
   return {yaw,x:-meters,z:0,meters}
  }
  const {yaw,x,z,meters}=pathAt(u)
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const feet=[],soleTurn=[]
  for(let side=0;side<2;side++){
   let anchor=pathAt(0),up=0
   for(let j=side;j<steps;j+=2){
    if(u<=j)break
    const f=clamp(u-j)
    const next=pathAt(j>=steps-2?steps:Math.min(j+1.5,j<pivot?pivot:steps))
    if(f===1){anchor=next;continue}
    const a=ease(f)
    for(const k of ['x','z','yaw'])anchor[k]+=a*(next[k]-anchor[k])
    up=Math.sin(f*Math.PI)**2*(j<pivot?.187:side?.318:.342)
   }
   const X=anchor.x-x,Z=anchor.z-z
   feet.push(c*X-s*Z,up)
   soleTurn.push(s*X+c*Z,yaw-anchor.yaw)
  }
  const blend=ease(clamp(u*1.55))*ease(clamp((steps-u)*1.55))
  const phase=Math.PI*u,wave=Math.sin(phase-.19)*blend
  const lift=blend*(.077*Math.sin(phase-.27)**2-.014+.008*Math.cos(phase))
  const bank=-.122*wave
  const torso=[.047*Math.sin(phase-1.16)*blend,.038*wave]
  const dz=entry?endZ-z:0,zoom=7.6/(7.6+dz)
  // Let the first steps travel in frame before the camera picks up the
  // subject. Keep the final framing between page changes and resizes.
  const follow=d=>-146*(1-Math.exp(-d/3.74))
  const dx=entry?(x-endX)*sx*zoom:follow(done+meters)
  const roadX=entry?0:meters*sx+dx-follow(done)
  return {yaw,heading:yaw-PARK,rear:0,curvature:0,feet,soleTurn,torso,bank,lift,
   distance:entry?meters-L:meters,zoom,dx,dy:(oy-dz*sy*h)*zoom-oy,
   roadX,roadZ:0,flow:4*clamp(p)*(1-clamp(p))}
 }
 const span=Math.min(length*(tracked?.87:hover?.96:.98),910/sx)
 function path(entry){
  if(walking)return (p,done)=>walk(entry,p,done)
  const L=span*(entry?1:tracked?.75:.77)
  const bend=entry?(tracked?.518:hover?.431:.526):(tracked?.211:hover?.192:.176)
  const N=100,points=[]
  let dx=0,depth=0
  for(let i=0;i<=N;i++){
   const p=i/N,angle=PARK+bend*(entry?(1+Math.cos(p*Math.PI))*.5:Math.sin(p*Math.PI)**2)
   if(i){
    const mid=.5*(points[i-1].angle+angle)
    dx+=L*Math.cos(mid)/N;depth+=L*Math.sin(mid)/N
   }
   points.push({angle,X:dx+rear*Math.cos(angle),Z:depth+rear*Math.sin(angle)})
  }
  return function sample(p){
   p=Math.min(1,Math.max(0,p))
   const k=Math.min(N-1,Math.floor(N*p)),t=p*N-k
   const q=points[k],n=points[k+1],yaw=q.angle+t*(n.angle-q.angle)
   const x=q.X+t*(n.X-q.X)-points[0].X,z=q.Z+t*(n.Z-q.Z)-points[0].Z
   const X=points[N].X-points[0].X,Z=points[N].Z-points[0].Z
   const curvature=bend*(entry?-.5*Math.sin(Math.PI*p):Math.sin(2*Math.PI*p))*Math.PI/L
   const heading=yaw-PARK
   const flow=4*p*(1-p)
   // First approach is seen from a fixed parking camera. In a subsequent
   // shot the camera follows the road, catching the subject as it stops.
   const lag=entry?1-p:-flow*(.196-.257*p)
   const dx=entry?X-x:lag*X,dz=entry?Z-z:lag*Z
   const focus=Math.max(3,span*1.06)
   const zoom=focus/(focus+dz)
   const groundX=entry?0:x+dx,groundZ=entry?0:z+dz
   const feet=null,bank=0,lift=hover?.096*flow:0
   return {yaw,heading,rear,curvature,feet,bank,lift,distance:(entry?p-1:p)*L,
    zoom,dx:(dx*sx+ox)*zoom-ox,dy:(oy-dz*sy*h)*zoom-oy,
    roadX:groundX*sx,roadZ:groundZ*sy,flow}
  }
 }
 const g=contact?.getContext('2d')
 function shade(pose){
  if(!g)return
  g.clearRect(0,0,1024,554)
  g.save();g.translate(512+ox,277+oy);g.scale(sx,sy*h);g.rotate(-pose.yaw)
  function patch(x,y,w,d,c){
   g.save();g.translate(x,y);g.scale(w,d)
   const q=g.createRadialGradient(0,0,0,0,0,1)
   q.addColorStop(0,c);q.addColorStop(.43,c+'ba');q.addColorStop(1,c+'00')
   g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
  }
  const belly=walking?.16:(left+right)*.5
  g.globalAlpha=hover?.6:.89
  patch(belly+.16,-.115,length*.68,breadth*1.41,'#000410')
  g.globalAlpha=.42
  patch(belly-.37,.18,length*.74,breadth*.72,tint)
  g.globalAlpha=1
  const slip=pose.flow||0
  function grit(x,y,size,k){
   if(slip<.035)return
   for(let j=0;j<8;j++){
    const t=((4+(pose.distance/1.61%1)+j*.618+k*.347)%1)
    g.fillStyle=tint
    g.globalAlpha=.54*slip*(1-t)**2
    g.beginPath();g.arc(x+size*(.04+t*1.67),y+size*(.58*Math.sin(1.93*j+k)+.35*t),size*(.015+.032*t),0,T);g.fill()
   }
   g.globalAlpha=1
  }
  for(const [x,y,r] of hubs.values()){
   g.save();g.translate(x,y);g.rotate(wheelAngle(x,y,pose.curvature,rear))
   patch(0,0,r*.72,r*.9,'#01030c');patch(0,0,r*.415,r*.75,'#000009')
   grit(.12,0,r,x+y);g.restore()
  }
  for(const [x0,x1,y] of tracks.values()){
   const l=x1-x0
   for(let j=0;j<9;j++)patch(x0+l*(.075+.85*j/8),y,l*.155,.89,'#00040b')
   grit(x1,y,1.12,x1)
  }
  for(const [k,[x0,x1,y0,y1]] of soles){
   const n=k>0?0:2,H=pose.feet?.[n+1]||0,X=pose.feet?.[n]||0
   g.globalAlpha=1-H*2
   g.save();g.translate(X,pose.soleTurn?.[n]||0);g.rotate(pose.soleTurn?.[n+1]||0)
   patch((x0+x1)/2,(y0+y1)/2,(x1-x0)*.87,(y1-y0)*.95,'#00030a')
   g.restore()
   g.globalAlpha=1
  }
  g.restore()
 }
 return {approach:path(true),route:path(false),shade,sx,sy,ox,oy}
}
return {shape,project,mount,footprint,vehicleMotion,relative,wheelAngle,belt}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=GroundPlate
