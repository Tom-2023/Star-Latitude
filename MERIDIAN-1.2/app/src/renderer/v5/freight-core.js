// Star Latitude · secured grid planner. No job or cargo commands are issued.
// The two axes on a deck may be exchanged. Container heights stay upright.
'use strict';
const SLFreight=(()=>{
 const DB=typeof module!=='undefined'&&module.exports?require('./freight-grids.js'):SLFreightGrids;
 const dims={1:[1,1,1],2:[2,1,1],4:[2,2,1],8:[2,2,2],16:[4,2,2],24:[6,2,2],32:[8,2,2]};
 const sizes=[32,24,16,8,4,2,1];
 const cap=g=>g[1]*g[2]*g[3];
 const counts=()=>Object.fromEntries(sizes.map(s=>[s,0]));
 const total=q=>sizes.reduce((v,s)=>v+s*(q[s]||0),0);
 function profile(id,kit='',options){
  // The former boolean 'legacy' forced the lower limit. Only an explicit manual
  // opt-in may add the speculative third tier. Never infer it from older data.
  const manualThree=id==='galaxy'&&kit==='cargo'&&options?.manualThree===true;
  const item=Object.hasOwn(DB,id)&&DB[id];
  if(!item)return null;
  const rows=item.rows.slice();
  if(id==='galaxy'){
   if(kit==='cargo')rows.push(['module-left',16,4,4],['lift-centre',12,6,manualThree?3:2],['module-right',16,4,4]);
   if(kit==='medical')rows.push(['prep',1,2,2]);
  }
  const nominal=id==='galaxy'?(kit==='medical'?68:kit==='cargo'?720:64):item.nominal;
  return {id,kit,manualThree,rows,nominal,
   capacity:rows.reduce((n,g)=>n+cap(g),0),ref:item.ref,placement:item.placement}
 }
 // Find the best guillotine split of ONE layer. Ties favour long uninterrupted rows.
 // A split can rotate the remainder by 90° (e.g. three 32 crates on a 10 × 6 floor).
 const layers=new Map();
 function layout(x,y,s){
  const id=x+'/'+y+'/'+s;
  if(layers.has(id))return layers.get(id);
  const [l,w]=dims[s];
  const a=Math.floor(x/l),b=Math.floor(y/w),c=Math.floor(x/w),d=Math.floor(y/l);
  let plan=a*b>=c*d ? {n:a*b,dx:l,dy:w}:{n:c*d,dx:w,dy:l};
  const max=Math.floor(x*y/(l*w));
  if(plan.n&&plan.n<max&&l!==w){
   // Cuts at a crate boundary suffice for these rectilinear, integer-cell grids.
   for(let i=w;i<=x/2&&plan.n<max;i+=w){
    const left=layout(i,y,s),right=layout(x-i,y,s),n=left.n+right.n;
    if(n>plan.n)plan={n,left,right,axis:0,i};
   }
   for(let i=w;i<=y/2&&plan.n<max;i+=w){
    const left=layout(x,i,s),right=layout(x,y-i,s),n=left.n+right.n;
    if(n>plan.n)plan={n,left,right,axis:1,i};
   }
  }
  layers.set(id,plan);return plan
 }
 function uniform(grid,s){
  const [,l,w,h,max=32]=grid;
  if(!dims[s]||s>max||dims[s][2]>h)return {n:0,stacks:0,rows:[],per:0};
  const plan=layout(l,w,s),rows=[];
  function walk(part,x,y,a,b){
   if(!part.n)return;
   if(part.left){
    const {axis,i}=part;
    walk(part.left,x,y,axis?a:i,axis?i:b);
    walk(part.right,x+(axis?0:i),y+(axis?i:0),axis?a:a-i,axis?b-i:b);return
   }
   const {dx,dy}=part;
   if(dy>dx){
    for(let j=0;j+dx<=a;j+=dx)rows.push({x:x+j,y,dx,dy,n:Math.floor(b/dy),across:true})
   }else{
    for(let j=0;j+dy<=b;j+=dy)rows.push({x,y:y+j,dx,dy,n:Math.floor(a/dx),across:false})
   }
  }
  walk(plan,0,0,l,w);
  const stacks=plan.n?Math.floor(h/dims[s][2]):0;
  return {n:plan.n*stacks,stacks,rows,per:plan.n}
 }
 function limits(grids,s){
  return grids.reduce((a,g)=>a+uniform(g,s).n,0)
 }
 // Large first. Every box is supported across its whole base. Never fill the gap
 // between two independent cargo plates, or assume a free-floating upper shelf.
 function pack(grids,demand){
  const want=counts(),left=counts(),placed=counts();
  for(const n of sizes)left[n]=want[n]=Math.min(99999,Math.max(0,Math.floor(+demand?.[n]||0)));
  const plans=grids.map(grid=>({grid,boxes:[],used:counts(),top:new Uint8Array(grid[1]*grid[2])}));
  for(const s of sizes){
   if(!left[s])continue;
   const [dx,dy,dz]=dims[s];
   // Respect the displayed bay order for predictable allocation.
   for(const plan of plans){
    if(!left[s])break;
    const {grid,top,boxes,used}=plan,[,l,w,h,max=32]=grid;
    if(s>max||h<dz)continue;
    const {rows,stacks}=uniform(grid,s);
    if(!stacks)continue;
    const place=(x,y,z,a,b)=>{
     for(let j=y;j<y+b;j++)for(let i=x;i<x+a;i++)if(top[j*l+i]!==z)return;
     for(let j=y;j<y+b;j++)for(let i=x;i<x+a;i++)top[j*l+i]=z+dz;
     boxes.push({s,x,y,z,a,b,h:dz});used[s]++;placed[s]++;left[s]--
    };
    if(!boxes.length){
     for(let z=0;z<stacks*dz&&left[s];z+=dz)for(const r of rows){
      for(let j=0;j<r.n&&left[s];j++)place(r.x+(r.across?0:r.dx*j),r.y+(r.across?r.dy*j:0),z,r.dx,r.dy)
     }
    }else{
     for(let z=0;z<=h-dz&&left[s];z++){
      // Try both axes at the same height before building the next storey.
      for(const [a,b] of dx===dy?[[dx,dy]]:[[dx,dy],[dy,dx]]){
       for(let y=0;y<=w-b&&left[s];y++)for(let x=0;x<=l-a&&left[s];x++)place(x,y,z,a,b)
      }
     }
    }
   }
  }
  const capacity=grids.reduce((n,g)=>n+cap(g),0);
  return {plans,want,left,placed,capacity,requested:total(want),loaded:total(placed),pending:total(left)}
 }
 function fill(grids){
  const wish=Object.fromEntries(sizes.map(s=>[s,99999]));
  return pack(grids,wish).placed
 }
 return {profile,sizes,dims,cap,counts,uniform,limits,pack,fill,total};
})();
if(typeof module!=='undefined')module.exports=SLFreight;
