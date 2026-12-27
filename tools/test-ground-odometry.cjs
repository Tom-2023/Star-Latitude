'use strict'
// Numerical regression for the R9 ground vehicles and R11 ATLS family.
// No DOM, GPU, telemetry, SDK, game, network, real profile or input devices.
// node tools/test-ground-odometry.cjs  [--json]
const assert = require('node:assert/strict')
const plate = require('../MERIDIAN-1.2/app/src/renderer/v5/ground-plate.js')
const roster = require('../MERIDIAN-1.2/app/src/renderer/v5/ground-roster.js')
const fleet = require('../MERIDIAN-1.2/app/src/renderer/v5/flight-roster.js')
const {PI,cos,sin,abs,hypot,min,max} = Math
const tau=2*PI, park=.623, pitch=.296, N=800
const rows=fleet.filter(x=>x.kind==='surface')
const sum={models:rows.length,classes:0,types:{},wheels:0,belts:0,pads:0,rollers:0,soles:0,
  poses:0,seams:0,clockSamples:0,groundStrips:0,driveIntervals:0,plantedSamples:0,worstDrift:0,arcError:0,periodError:0}
const records=[]
const magnitude=v=>Math.max(...v.map(Math.abs))
const diff=(a,b)=>a.map((n,i)=>n-b[i])
const length3=(a,b)=>hypot(...diff(a,b))
const near=(a,b,what,tol=1e-8)=>{
 if(!(abs(a-b)<=tol))assert.fail(what+' got '+a+' expected '+b+' +/- '+tol)
}
const vector=(a,b,what,tol=1e-8)=>{
 if(a.length!==b.length||!(magnitude(diff(a,b))<=tol))assert.fail(what+' got ['+a+'] expected ['+b+']')
}
const wrap=(t,c)=>t-c*Math.floor(t/c)
const posed=(v,joint,a)=>plate.relative(v,joint,a)
const fixed=(model,entry,p,done)=>{
 // The caller adds the distance carried from all completed pages, *after*
 // evaluating this leg. The first ATLS route pivots only when done is zero.
 const a=entry?model.approach(p):model.route(p,done)
 if(!entry)a.distance+=done
 return a
}
const poseKeys=['yaw','heading','rear','curvature','distance','zoom','dx','dy','roadX','roadZ','flow','bank','lift']
const snapshot=a=>[...poseKeys.map(k=>a[k]),...(a.feet||[]),...(a.soleTurn||[]),...(a.torso||[])]
const groups=new Map()
for(const row of rows){
 const key=roster.lookup({id:row.id})?.body
 const ids=groups.get(key)||[]
 ids.push(row.id)
 groups.set(key,ids)
}
assert.deepEqual(Object.fromEntries([...groups].map(([k,a])=>[k,a.length])),
 {lift:12,buggy:9,rover:7,tank:3,truck:6,utility:7,mech:8})
assert.equal(new Set(rows.map(r=>r.id)).size,52)
assert.equal(roster.lookup({name:'unknown'},'GROUND').body,'unknown')
assert.equal(roster.lookup({id:'ursa'},'SPACESHIP'),null)
assert.equal(roster.lookup({id:'atls'},'BOAT'),null)

function parts(mesh){
 const j=new Map(),feet=[[],[]],chains=new Map()
 for(const f of mesh){
  assert(f.v.length>=2&&f.v.every(p=>p.length===3&&p.every(Number.isFinite)))
  if(!f.joint)continue
  const [kind,x,z,t,y]=f.joint
  assert(Number.isInteger(kind)&&kind>=1&&kind<=6&&f.joint.every(Number.isFinite))
  const key=f.joint.join('/')
  if(!j.has(key))j.set(key,{rig:f.joint,v:f.v[0]})
  if(kind===3)for(const v of f.v)if(v[2]<.08)feet[x>0?0:1].push(v)
  if(kind===5){
   const chainKey=[x,z,y].join('/')
   if(!chains.has(chainKey))chains.set(chainKey,{a:x,b:z,y,pads:new Map()})
   chains.get(chainKey).pads.set(t,j.get(key))
  }
 }
 const bones=[...j.values()],byKind=x=>bones.filter(r=>r.rig[0]===x)
 return {bones,wheels:byKind(1),turrets:byKind(2),arms:byKind(4),rollers:byKind(6),chains:[...chains.values()],
  feet:feet.map(ps=>[...new Map(ps.map(p=>[p.join('/'),p])).values()])}
}

// Belt samples have an angle which wraps through 2π. Compare tangents, not
// raw angle values at the seam. Use the real pad vertices, including offsets.
function checkChain({a,b,y,pads},model){
 const len=b-a,arc=PI*.484,C=2*(len+arc)
 assert(len>0&&pads.size>=4)
 const sample=d=>{const [x,z,q]=plate.belt(a,b,d);return [x,z,cos(q),sin(q)]}
 vector(sample(0),[a,.039,1,0],'lower front seam')
 vector(sample(len),[b,.039,1,0],'lower back seam')
 vector(sample(len+arc),[b,1.007,-1,0],'upper back seam')
 vector(sample(2*len+arc),[a,1.007,-1,0],'upper front seam')
 for(const d of [0,len,len+arc,2*len+arc,C]){
  const e=1e-5,A=sample(d-e),B=sample(d+e),S=sample(d)
  vector([(B[0]-A[0])/(2*e),(B[1]-A[1])/(2*e)],S.slice(2),'C1 track path',2e-5)
  assert(length3(A,B)<5e-5,'track tangent discontinuity')
 }
 const phase=[...pads.keys()].sort((x,y)=>x-y)
 for(let i=0;i<phase.length;i++){
  const k=phase[i],{rig,v}=pads.get(k)
  near(k,i*C/phase.length,'track pitch')
  const origin=sample(k)
  const local=(u,s)=>[(u[0]-s[0])*s[2]+(u[2]-s[1])*s[3],u[1],-(u[0]-s[0])*s[3]+(u[2]-s[1])*s[2]]
  for(const d of [-3,-1,1,4]){
   const delta=d*C,cycled=posed(v,rig,{distance:delta})
   sum.periodError=max(sum.periodError,length3(v,cycled))
   vector(v,cycled,'period of pad')
   vector(origin,sample(k+delta),'period of belt')
  }
  for(const pose of [model.approach(.21),model.route(.33),model.route(.79)]){
   const step=pose.distance-y*pose.heading
   const next=sample(k+step)
   vector(local(posed(v,rig,pose),next),local(v,origin),'pad tangent and side differential')
  }
  // Roll this shoe to the centre of the bottom span and move by Δs.
  // A contact point travels rearwards by +Δs exactly as the hull advances.
  const d=.5*len-k,delta=.013
  const X=posed(v,rig,{distance:d}),Y=posed(v,rig,{distance:d+delta})
  vector(diff(Y,X),[delta,0,0],'track ground speed')
  near(plate.belt(a,b,wrap(k+d,C))[1],.039,'pad centre height')
 }
 sum.belts++;sum.pads+=phase.length
}

function checkSpin({rig,v},model,record){
 const [kind,x,z,y]=rig,r=kind===1?z:.385
 const hub=[x,y,z],low=[x,y,z-r],axis=[x,y+.25,z]
 assert(r>0)
 for(const k of [-2,-1,1,3]){
  const rotated=posed(v,rig,{distance:k*tau*r})
  vector(v,rotated,'roller period')
  sum.periodError=max(sum.periodError,length3(rotated,v))
 }
 if(kind===1){
  near(low[2],0,'tyre touches ground')
  const delta=.00001
  near((posed(low,rig,{distance:delta})[0]-x)/delta,1,'instantaneous contact speed',1e-7)
  near(plate.wheelAngle(x,y,0,0),0,'straight axle')
  for(const k of [-2,2]){
   const turn=plate.wheelAngle(x,y,k,model.route(0).rear)
   assert(abs(turn)<=.55)
   if(x<0)assert(Math.sign(turn)===-Math.sign(k))
   else near(turn,0,'non-steering rear')
  }
 }
 for(const a of [model.approach(.52),model.route(.25),model.route(.5),model.route(.75)]){
  const k=a.curvature
  const steering=kind===1?plate.wheelAngle(x,y,k,a.rear):0
  const expected=kind===1&&x<0?max(-.55,min(.55,Math.atan2((x-a.rear)*k,1-y*k))):0
  near(steering,expected,'axle steering')
  record.maxSteering=max(record.maxSteering,abs(steering))
  vector(posed(hub,rig,a),hub,'fixed hub')
  vector(diff(posed(axis,rig,a),hub),[-.25*sin(steering),.25*cos(steering),0],'axle attitude')
  const phase=(a.distance-y*a.heading)/r
  vector(diff(posed(low,rig,a),hub),[r*sin(phase)*cos(steering),r*sin(phase)*sin(steering),-r*cos(phase)],'independent side roll')
  near(length3(posed(v,rig,a),hub),length3(v,hub),'wheel rigid radius')
 }
}

// Undo the pod's zoom, parked-frame origin and road scroll. In these world
// coordinates the virtual rear axle must advance by one arc length per tick.
// R9 constructs the centreline on 100 equal intervals, then interpolates.
function checkRoad(model,entry,record){
 const at=p=>entry?model.approach(p):model.route(p)
 const L=at(1).distance-at(0).distance
 assert(L>0)
 const focus=max(3,-model.approach(0).distance*1.06)
 function axle(a){
  const x=((a.dx+model.ox)/a.zoom-model.ox-a.roadX)/model.sx
  const dz=(model.oy-(a.dy+model.oy)/a.zoom)/(model.sy*sin(pitch))
  near(a.zoom,focus/(focus+dz),'depth-driven camera zoom')
  return [x+a.rear*cos(a.yaw),a.roadZ/model.sy-dz-a.rear*sin(a.yaw)]
 }
 let prev=at(0),sumLength=0
 for(let i=1;i<=100;i++){
  const cur=at(i/100)
  const step=diff(axle(cur),axle(prev)),yaw=(cur.yaw+prev.yaw)/2
  const expected=[-L*cos(yaw)/100,L*sin(yaw)/100]
  vector(step,expected,'rear axle follows arc')
  sum.arcError=max(sum.arcError,length3(step,expected))
  sumLength+=hypot(...step)
  prev=cur
  sum.driveIntervals++
 }
 near(sumLength,L,'integrated arc length')
 if(!entry){assert(prev.roadX>0&&prev.roadZ>0,'road must scroll');record.leg=L}
}

// Include all sole vertices under 0.08, not just a fabricated central pivot.
// Track each planted interval in world space. Never reset an anchor at a page
// boundary: a still-planted shoe must be in exactly the same place afterwards.
function sampleFeet(model,parts,a,entry,state,record){
 const c=cos(a.yaw),s=sin(a.yaw)
 const X=entry?a.dx/(a.zoom*model.sx):-a.distance
 const D=entry?-7.6*(1/a.zoom-1):0
 const up=[a.feet[1],a.feet[3]]
 const down=up.map(u=>u<=1e-12)
 assert(down.some(Boolean),'both boots airborne')
 for(let leg=0;leg<2;leg++){
  const bone=[3,leg===0?1:-1,0],foot=parts.feet[leg]
  if(!down[leg]&&!state.moving[leg]){
   state.lifts.push(leg)
   if(!entry&&a.distance===0&&a.yaw>1e-7)state.pivots++
  }
  state.moving[leg]=!down[leg]
  const world=[]
  let floor=Infinity
  for(let j=0;j<foot.length;j++){
   const q=foot[j],[x,y,z]=posed(q,bone,a)
   near(z,q[2]+up[leg],'sole clearance')
   floor=min(floor,z)
   const pos=[x*c+y*s+X,-x*s+y*c+D,z]
   if(state.last[leg]){
    const delta=length3(pos,state.last[leg][j])
    assert(delta<.07,'foot jump between adjacent poses')
    record.maxFootStep=max(record.maxFootStep,delta)
   }
   if(down[leg]&&state.anchor[leg]){
    const drift=length3(pos,state.anchor[leg][j])
    assert(drift<=1e-8,'support foot slides '+drift)
    record.maxDrift=max(record.maxDrift,drift)
    sum.worstDrift=max(sum.worstDrift,drift)
    sum.plantedSamples++
   }
   world.push(pos)
  }
  near(floor,up[leg],'floor height')
  assert(floor>=-1e-9&&floor<=.34200001,'floor penetration or excessive lift')
  state.anchor[leg]=down[leg]?state.anchor[leg]||world:null
  state.last[leg]=world
 }
 if(entry){
  near(a.yaw,PI/2-(.296+.173*a.distance/3.05),'entry tangent')
  near(a.zoom,7.6/(7.6-D),'walker perspective')
 }else{
  near(a.zoom,1,'no camera pop while stepping')
  near(a.dy,0,'stable vertical stage')
  near(a.dx,-146*(1-Math.exp(-a.distance/3.74)),'camera tracks total distance')
  if(a.yaw>1e-9)near(a.distance,0,'walking forward before completing pivot')
  if(a.distance>1e-9)near(a.yaw,0,'continued forward leg faces left')
 }
}

// The scene owner uses a smoothstep travel clock, with a constant middle
// cadence for boots. Check its boundary hand-off as well as the raw curves.
function clock(p,walking){
 if(!walking)return p*p*p*(10-15*p+6*p*p)
 const a=.22,ramp=z=>a*z*z*z*(1-z*.5)
 return (p<a?ramp(p/a):p>1-a?1-a-ramp((1-p)/a):p-a*.5)/(1-a)
}
function checkJunction(a,b,parts){
 const join=s=>[s.dx,s.dy,s.zoom,s.yaw,s.distance,s.curvature,s.lift,s.bank,s.flow,...(s.feet||[]),...(s.soleTurn||[]),...(s.torso||[])]
 vector(join(a),join(b),'page pose discontinuity')
 near(b.roadX,0,'new road begins at local zero')
 near(b.roadZ,0,'new road depth begins at local zero')
 for(const {v,rig} of parts.bones)vector(posed(v,rig,a),posed(v,rig,b),'articulation discontinuity')
 sum.seams++
}

// Use actual tread and pad vertices, independent of the ideal rolling centre.
// The drawing includes small raised lugs and planar shoes on circular returns;
// compare the contact strip against its geometric envelope, not z===0.
function checkFloor(mesh,rig,model,rec){
 if(!rig.wheels.length&&!rig.chains.length)return
 const runs=new Map()
 for(const face of mesh){
  const j=face.joint
  if(!j||!(j[0]===5||j[0]===1&&face.color==='tread'))continue
  const [k,x,r,y,side]=j
  const id=[k,x,r,k===5?side:y].join('/')
  if(!runs.has(id))runs.set(id,{k,r,points:new Map()})
  const pts=runs.get(id).points
  for(const p of face.v){
   // Y has no effect on the vertical component of either of these joints.
   pts.set([y,p[0],p[2]].join('/'),[p,j])
  }
 }
 assert.equal(runs.size,rig.wheels.length+rig.chains.length)
 const bounds=[Infinity,-Infinity]
 for(const {k,r,points} of runs.values()){
  assert(points.size>=16)
  const samples=[model.approach(0),model.approach(.264),model.approach(1),model.route(.23),model.route(.78),model.route(1)]
  if(k===1)for(let n=0;n<32;n++)samples.push({distance:tau*r*n/32})
  else for(let n=0;n<8;n++)samples.push({distance:-.237*n/8})
  for(const pose of samples){
   let floor=Infinity
   for(const [src,bone] of points.values())floor=min(floor,posed(src,bone,pose)[2])
   if(k===1){
    // Lug tips are drawn at 100.6% of radius. At least one of 34 lugs
    // must lie within half a pitch of straight down.
    assert(floor>=-.006*r-1e-9&&floor<=r*(1-1.006*cos(PI/34))+1e-9,'wheel tread loses contact')
   }else{
    // A shoe spans 85% of the pitch. Rounded belt ends can place an
    // outer corner below z=0 by less than one hundredth of a model unit.
    assert(floor>=-.01&&floor<=.0030001,'track lower run missing or too deep')
   }
   bounds[0]=min(bounds[0],floor);bounds[1]=max(bounds[1],floor)
   sum.groundStrips++
  }
 }
 rec.groundEnvelope=bounds
}

// Replay the two camera crop limits (portrait / landscape) and the owner's
// motion clocks. All comparisons are in the unscaled pod coordinate system.
function checkPlayback(car,model,entry,done,record){
 const mech=car.body==='mech',legLength=mech?(done?3.66:4.18):car.body==='tank'?3.78:3.56
 // The entry progress range is independently normalised (.215–.970 in the
 // scene owner), so here it is tested in 180 samples rather than wall time.
 const sizes=entry?[180]:[30,60,120].map(hz=>Math.ceil(hz*legLength))
 const cameraCut=(limit,p,a)=>a.dx-(1-p)*max(0,model.approach(0).dx-limit)
 for(const samples of sizes){
  let last=null,lastP=0
  for(let i=0;i<=samples;i++){
   const p=clock(i/samples,mech),a=fixed(model,entry,p,done)
   assert(p>=lastP-1e-10&&p>=-1e-9&&p<=1+1e-9)
   const position=[a.dx,a.dy,a.zoom,a.yaw,a.distance,a.roadX,a.roadZ,a.flow]
   if(entry)position.push(cameraCut(102,p,a),cameraCut(204,p,a))
   assert(position.every(Number.isFinite))
   if(last){
    const e=diff(position,last)
    assert(e[4]>=-1e-9&&abs(e[2])<.04&&abs(e[3])<.135,'timed travel jump')
    record.maxPlaybackAngle=max(record.maxPlaybackAngle,abs(e[3]))
    if(i===1||i===samples)assert(max(abs(e[0]),abs(e[1]),abs(e[5]),abs(e[6]))<.25,'hard start or stop')
    if(entry)assert(max(abs(e[8]),abs(e[9]))<16,'camera crop jump')
   }
   if(entry&&i===samples)vector(position.slice(8),[0,0],'camera crop endpoint')
   last=position;lastP=p;sum.clockSamples++
  }
 }
}

function trace(car,mesh,model,parts,record){
 const walking=car.body==='mech',initial=model.approach(0),parked=model.approach(1)
 const state={anchor:[null,null],last:[null,null],moving:[false,false],lifts:[]}
 assert(model.sx>0&&model.sy>0&&Number.isFinite(model.ox)&&Number.isFinite(model.oy))
 assert(initial.zoom>.45&&initial.zoom<.85&&initial.distance<0&&initial.dx>0)
 assert(initial.yaw>parked.yaw)
 vector([parked.dx,parked.dy,parked.zoom,parked.distance,parked.flow],[0,0,1,0,0],'parked handover')
 if(walking){
  near((PI/2-initial.yaw)*180/PI,7.05,'mech oblique approach',.02)
  near((PI/2-parked.yaw)*180/PI,16.96,'mech parking angle',.02)
  assert(parts.arms.length>=2&&parts.feet.every(f=>f.length>=4),'missing rigged boot or arm')
  sum.soles+=2
  for(const {rig:j,v} of parts.arms){
   vector(posed(v,j,parked),v,'neutral arm position')
   assert(length3(posed(v,j,model.approach(.248)),v)>.001,'stationary arm during step')
  }
  record.soleVertices=parts.feet[0].length+parts.feet[1].length
  record.maxDrift=0;record.maxFootStep=0;record.steps=[]
 }else{
  near(parked.yaw,park,'R9 parked angle')
  const axle=[...new Set(parts.wheels.map(x=>x.rig[1]).filter(x=>x>=0))]
  near(parked.rear,axle.length?axle.reduce((a,b)=>a+b,0)/axle.length:0,'virtual rear axle')
  checkRoad(model,true,record)
  checkRoad(model,false,record)
 }
 let done=0,end=null
 for(let leg=0;leg<4;leg++){
  const entry=leg===0
  checkPlayback(car,model,entry,done,record)
  const at=p=>fixed(model,entry,p,done)
  const start=at(0),finish=at(1)
  vector(snapshot(at(-.2)),snapshot(start),'clamp before travel')
  vector(snapshot(at(1.1)),snapshot(finish),'clamp after travel')
  if(end)checkJunction(end,start,parts)
  else near(start.distance,initial.distance,'first travel distance')
  if(!entry)near(start.distance,done,'previous cumulative distance')
  near(finish.zoom,1,'stops with original framing')
  near(finish.dy,0,'vertical home')
  near(finish.flow,0,'settle road')
  if(!walking||entry)near(finish.dx,0,'horizontal home')
  if(!walking&&!entry)assert(at(.26).zoom>1&&at(.92).zoom<1,'tracking zoom')
  if(!walking&&car.body==='lift')near(at(.5).lift,.096,'levitation excursion')
  const smooth = a=>[a.dx,a.dy,a.zoom*300,a.yaw*100,a.distance*model.sx,a.roadX,a.roadZ]
  for(const p of [.0002,.9998]){
   const reference=p<.5?start:finish
   assert(magnitude(diff(smooth(at(clock(p,walking))),smooth(reference)))<.0005,'camera fails to settle')
  }
  let prev
  state.lifts=[];state.pivots=0
  for(let i=0;i<=N;i++){
   const p=i/N,a=at(p)
   assert(snapshot(a).every(Number.isFinite),'non-finite pose at '+p)
   assert(a.zoom>.4&&a.zoom<1.12,'implausible zoom')
   assert(abs(a.bank)<.124&&abs(a.lift)<.1)
   near(a.heading,a.yaw-park,'heading-yaw convention')
   near(a.flow,4*p*(1-p),'road envelope')
   if(prev){
    const d=a.distance-prev.distance,dyaw=a.yaw-prev.yaw
    assert(d>=-1e-10&&d<.05,'wrong way or discontinuous odometer')
    assert(abs(dyaw)<.018&&abs(a.zoom-prev.zoom)<.005,'sharp yaw or zoom jump')
    assert(max(abs(a.dx-prev.dx),abs(a.dy-prev.dy))<4,'camera position jump')
    if(entry||walking){
     assert(dyaw<=1e-10&&a.zoom>=prev.zoom-1e-10&&a.dx<=prev.dx+1e-8,'entrance backs up')
    }else{
     assert(i<=N/2?dyaw>=-1e-10:dyaw<=1e-10,'unexpected change of turn direction')
    }
    record.maxDyaw=max(record.maxDyaw,abs(dyaw))
    record.maxDz=max(record.maxDz,abs(a.zoom-prev.zoom))
   }
   if(walking)sampleFeet(model,parts,a,entry,state,record)
   else{
    near(a.distance,start.distance+p*(finish.distance-start.distance),'linear arc distance')
    if(car.body!=='lift')near(a.lift,0,'drive train lifted')
    if(abs(a.curvature)>1e-9)assert(Math.sign(a.curvature)===(entry||p>.5?-1:1),'curvature sign')
   }
   prev=a;sum.poses++
  }
  if(walking){
   const expected=leg===1?8:5
   assert.deepEqual(state.lifts,Array.from({length:expected},(_,i)=>i%2),'alternate steps')
   record.steps.push(state.lifts.length)
   assert.equal(state.pivots,leg===1?3:0,'three pivot steps only on the first route')
   if(!entry){near(finish.yaw,0,'left-facing');near(finish.distance,2.75*leg,'mech distance')}
   vector(finish.feet,[0,0,0,0],'boots at rest')
   vector(finish.soleTurn,[0,0,0,0],'boots untwisted')
  }
  end=finish
  done=end.distance
 }
 // Final parked boot/axle poses must not depend on animation history or
 // a previous vehicle. Rebuilding the rig must not perturb the model.
 const rebuilt=plate.vehicleMotion(mesh,car.body)
 vector(snapshot(rebuilt.approach(.283)),snapshot(model.approach(.283)),'rebuild changed entry')
 vector(snapshot(rebuilt.route(.68,done)),snapshot(model.route(.68,done)),'rebuild changed route')
}

function test(row){
 const car=roster.lookup(row)
 assert.equal(car.id,row.id)
 assert.equal(roster.lookup({id:row.id}).body,car.body)
 for(const className of row.classes||[]){
  assert.equal(roster.lookup({className})?.id,row.id)
  sum.classes++
 }
 sum.types[car.body]=(sum.types[car.body]||0)+1
 const mesh=plate.shape(car.body,car.id)
 assert(mesh.length>0)
 const model=plate.vehicleMotion(mesh,car.body)
 const rig=parts(mesh)
 const rec={id:car.id,type:car.body,facets:mesh.length,wheels:rig.wheels.length,chains:rig.chains.length,rollers:rig.rollers.length,
  maxDyaw:0,maxDz:0,maxSteering:0,maxPlaybackAngle:0,approachLength:-model.approach(0).distance,initialZoom:model.approach(0).zoom}
 if(car.body==='tank'){
  assert(rig.chains.length>=2&&rig.rollers.length>=4&&!rig.wheels.length)
  assert(rig.chains.some(c=>c.y<0)&&rig.chains.some(c=>c.y>0))
 }else if(['lift','mech'].includes(car.body)){
  assert.equal(rig.wheels.length+rig.chains.length+rig.rollers.length,0)
 }else{
  assert(rig.wheels.length>=4&&rig.wheels.length%2===0)
  assert(rig.wheels.some(r=>r.rig[1]<0)&&rig.wheels.some(r=>r.rig[1]>=0))
  for(const {rig:[,x,r,y]} of rig.wheels)assert(rig.wheels.some(t=>t.rig[1]===x&&t.rig[2]===r&&t.rig[3]===-y),'missing opposite wheel')
 }
 checkFloor(mesh,rig,model,rec)
 sum.wheels+=rig.wheels.length;sum.rollers+=rig.rollers.length
 for(const r of [...rig.wheels,...rig.rollers])checkSpin(r,model,rec)
 if(rig.wheels.length)assert(rec.maxSteering>0)
 for(const chain of rig.chains)checkChain(chain,model)
 for(const {rig:j,v} of rig.turrets){
  const h=[j[1],0,v[2]]
  for(const turn of [-.293,.156]){
   const a=posed(v,j,{turn})
   const theta=turn*j[2],u=v[0]-h[0]
   vector(a,[h[0]+u*cos(theta)-v[1]*sin(theta),u*sin(theta)+v[1]*cos(theta),v[2]],'turret orientation')
   near(length3(a,h),length3(v,h),'turret radius')
   vector(posed(h,j,{turn}),h,'fixed turret pivot')
  }
 }
 trace(car,mesh,model,rig,rec)
 records.push(rec)
}

for(const row of rows){
 try{test(row)}
 catch(error){error.message=row.id+': '+error.message;throw error}
}
assert.equal(sum.poses,52*4*(N+1))
assert.equal(sum.seams,52*3)
assert.equal(sum.driveIntervals,44*2*100)
assert(sum.plantedSamples>0&&sum.wheels>0&&sum.belts>0&&sum.soles===16)
const result={ok:true,suite:'R9 vehicles / R11 ATLS',stepsPerLeg:N,legs:'approach, turn, advance, advance',sum,
 limits:'Numerical JavaScript rig and trajectory checks only. No browser, WebGL render, game, device or telemetry test.',records}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log('Ground odometry passed',JSON.stringify(sum))
