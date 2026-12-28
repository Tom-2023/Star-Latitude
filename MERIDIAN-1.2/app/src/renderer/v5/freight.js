// Star Latitude · offline freight workbench, not a live cargo manifest.
'use strict';
const SLFreightPanel=(()=>{
 const F=SLFreight,nums=F.sizes;
 const colours={1:'#bce2ef',2:'#76e4cd',4:'#93b0ff',8:'#78c7fb',16:'#cba7ff',24:'#f4be76',32:'#5fdbce'};
 const dictionary={cargo:'货',cargodoor:'货门',cargogrid:'货格',plate:'挂架',carrier:'吊架',front:'前',forward:'前',aft:'后',rear:'后',back:'后',top:'上',bottom:'下',lower:'下层',upper:'上层',mid:'中段',middle:'中',port:'左舷',starboard:'右舷',right:'右',left:'左',room:'舱',main:'主',small:'小',medium:'中',large:'大',hold:'舱',bay:'舱',external:'外挂',internal:'内部',hangar:'机库',secure:'保密仓',lift:'货梯',centre:'中央',center:'中',nose:'舰艏',grid:'货格',module:'模块',spindle:'轴架',vehicle:'车库',bed:'斗',utility:'通用',flatbed:'平台',salvage:'回收',additional:'附加',ramp:'坡道',ladder:'梯间',walkway:'步道',side:'侧',freight:'货运',alcove:'壁龛',access:'入口',prep:'医疗整备室'};
 const namemap={'lift-centre':'中央货梯','front-hold-left':'左前舱','front-hold-right':'右前舱','rear-hold-left':'左后舱','rear-hold-right':'右后舱','module-right':'右舷货舱','module-left':'左舷货舱','hangar-left':'机库左舷','hangar-right':'机库右舷','rear-freight-lift':'后货梯','cargo-lift':'货梯','cargo-lift-grid':'货梯','main-hold':'主舱','cargo-bed':'货斗'};
 function zoneName(id,en){
  if(en)return id.replaceAll('-',' ').replace(/\b\w/g,v=>v.toUpperCase()).replace('Centre','Center');
  if(namemap[id])return namemap[id];
  return id.split('-').map(w=>dictionary[w]??w).join('').replace(/货货(格|梯)/g,'货$1').replace('舱货格','货舱')
 }
 function get(view,manualThree=false){
  const s=view?.ship;
  if(!s||s.id==='retaliatorbomber')return null;
  const direct=F.profile(s.id,view.kit,{manualThree});
  if(direct)return direct;
  const mother=s.base&&F.profile(s.base,view.kit,{manualThree});
  return mother?{...mother,variant:true}:null
 }
 function iron(info,sel,plans,en){
  const assault=info.id==='ironcladassault';
  let h='<svg viewBox="0 0 1200 665" class="fr-iron" aria-hidden="true"><defs><pattern id="fr-hatch" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 12L12 0" stroke="#82c7db" stroke-opacity=".43" stroke-width="3"/></pattern></defs><g transform="translate(0 68)"><path d="'+SLDeckPlans.ironShell()+'" stroke="#80adbe" stroke-width="3" fill="#6ba5bd" fill-opacity=".127"/><path d="M42 264H1164" stroke="#76bdde" stroke-dasharray="20 8" opacity=".3" stroke-width="2"/><path d="M272 133H664V395H272ZM689 126H986V402H689ZM864 134V394M908 134V394M947 134V394M1005 191H1106L1131 209V319L1106 337H1005Z" fill="none" stroke="#779aac" stroke-width="3" opacity=".46"/>';
  for(let j=0;j<4;j++){
   const port=j%2===0,aft=j>1,px=aft?545:303,py=port?277:168,w=aft?113:226,cx=px+w/2;
   const grid=info.rows[j],hit=sel<0||sel===j;
   const tint=!grid?'#758fa3':hit?'#68e5cf':'#82a8c1';
   const alert=!!(grid&&plans[j]?.overflow);
   const label=grid?zoneName(grid[0],en)+'  '+F.cap(grid):en?'Parking':'车位';
   const anchor=aft?824:(!port&&!assault?432:324),end=port?548:-22;
   h+='<g data-f-area="'+(grid?j:'')+'" color="'+tint+'"><g data-overflow="'+alert+'" color="'+(alert?'#ff7465':tint)+'"><rect x="'+px+'" y="'+py+'" width="'+w+'" height="83" fill="currentColor" fill-opacity="'+(hit&&grid ? .41 : .11)+'" stroke="currentColor" stroke-width="4"/>';
   h+='<rect x="'+px+'" y="'+py+'" width="'+w+'" height="83" fill="url(#fr-hatch)"/></g>';
   h+='<path fill="none" stroke="currentColor" stroke-width="3" d="M'+cx+' '+(py+41)+'V'+(port?426:102)+'L'+anchor+' '+(end+(port?-32:30))+'"/><circle fill="currentColor" cx="'+cx+'" cy="'+(py+41)+'" r="7"/><text x="'+anchor+'" y="'+(end+16)+'" text-anchor="middle" fill="currentColor" font-size="'+(en?35:43)+'" font-weight="650">'+label+'</text></g>';
  }
  h+='<text x="142" y="276" font-size="34" text-anchor="middle" fill="#b5d5de">◁ '+(en?'FORE':'舰艏')+'</text>';
  if(!assault)h+='<g><rect x="172" y="192" width="74" height="144" fill="#ffc178" opacity=".31"/><path d="M207 192V101L134 28" stroke="#ffc178" stroke-width="3" fill="none"/><text x="38" y="18" fill="#ffd08f" font-size="32">'+(en?'Secure 40':'保密仓 40')+'</text></g>';
  return h+'</g></svg>'
 }
 // An orthographic isometric cutaway of the selected physical grid. Each box has its own three faces.
 function block(plan){
  const [,l,w,h]=plan.grid;
  const p=(i,j,z)=>[+(i-j*.84).toFixed(3),+(.35*i+.46*j-z*.995).toFixed(3)];
  const width=l+.84*w,height=.35*l+.46*w+h;
  const a=.032*Math.max(width,height);
  let html='<svg class="fr-block" viewBox="'+[-w*.84-a,-h-a,width+2*a,height+2*a].join(' ')+'" aria-hidden="true">';
  const q=(...pts)=>pts.map(i=>p(...i).join(',')).join(' ');
  const shape=(pts,c,f,line)=>'<polygon points="'+pts+'" fill="'+c+'" fill-opacity="'+f+'" stroke="'+line+'" stroke-width=".024"/>';
  html+=shape(q([0,0,0],[l,0,0],[l,w,0],[0,w,0]),'#3a5868',.55,'#779eb7');
  for(let i=1;i<l;i++)html+='<polyline points="'+q([i,0,0],[i,w,0])+'" stroke="#5d859a" stroke-width=".017"/>';
  for(let j=1;j<w;j++)html+='<polyline points="'+q([0,j,0],[l,j,0])+'" stroke="#5d859a" stroke-width=".017"/>';
  html+='<polyline points="'+q([0,w,0],[0,w,h],[0,0,h],[l,0,h],[l,0,0])+'" stroke="#a7cbdc" stroke-width=".04" stroke-dasharray=".2 .09" fill="none"/>';
  for(const b of [...plan.boxes].sort((a,b)=>a.z-b.z||a.x-b.x||a.y-b.y)){
   const x=b.x,y=b.y,z=b.z,X=x+b.a,Y=y+b.b,Z=z+b.h,col=colours[b.s];
   html+='<g fill="'+col+'">'+shape(q([X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z]),col,.43,'#0c2838')+shape(q([x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]),col,.65,'#0c2838')+shape(q([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]),col,.91,'#0c2838')+'</g>';
  }
  if(plan.overflow){
   // Project the three visible load faces with the same camera as the boxes.
   // The voids outside the grid remain transparent, including on narrow displays.
   const contour=q([0,0,h],[l,0,h],[l,w,h],[0,w,h],[0,0,h]);
   html+='<g data-overflow="true" pointer-events="none">'+
    shape(q([l,0,0],[l,w,0],[l,w,h],[l,0,h]),'#ff594e',.56,'#ff9783')+
    shape(q([0,w,0],[l,w,0],[l,w,h],[0,w,h]),'#f23937',.63,'#ff9783')+
    shape(contour,'#ff5242',.51,'#ffbea8')+'</g>'
  }
  return html+'</svg>'
 }
 // Local frame +Y is forward. Preserve the measured gaps, canted racks and vertical offsets.
 // There is no invented fuselage or connector between independent grids.
 // Looking forward from behind the Hull spindle separates radially opposed racks.
 // Split the fore/aft stations so that neither half conceals the other.
 const crossSection=info=>['hulla','hullb','hullc'].includes(info.id);
 function racks(info,spot,plans,en){
  const all=info.placement,n=info.id==='hulla'?1:2;
  const stations=all.map(v=>v[1]),mid=(Math.max(...stations)+Math.min(...stations))/2;
  const by=Array.from({length:n},()=>[]);
  let half=0;
  all.forEach(([x,y,z,...a],i)=>{
   const [,l,w,h]=info.rows[i],t=n===2&&y<mid?1:0;
   const corners=[];
   // A transverse section discards length. Some racks turn the local long axis.
   const r=a.length?a.map(f=>f/1000):[1,0,0,0,1,0,0,0,1];
   const transverse=[0,1,2].sort((u,v)=>Math.abs(r[u+3])-Math.abs(r[v+3])).slice(0,2);
   for(const [u,v] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
    const d=[0,0,0],dims=[w,l,h];d[transverse[0]]=u*dims[transverse[0]]*6.25;d[transverse[1]]=v*dims[transverse[1]]*6.25;
    const cx=x+r[0]*d[0]+r[1]*d[1]+r[2]*d[2],cz=z+r[6]*d[0]+r[7]*d[1]+r[8]*d[2];
    corners.push([cx,cz]);half=Math.max(half,Math.abs(cx),Math.abs(cz))
   }
   by[t].push({i,corners,x,z})
  });
  const scale=192/half;
  let svg='<svg class="fr-plan fr-cross" viewBox="0 0 1024 492" aria-hidden="true">';
  for(const [j,items] of by.entries()){
   const dx=(j+.5)*1024/n,dy=217;
   const point=([x,z])=>[Math.round(dx+x*scale),Math.round(dy-z*scale)];
   const label=n===1?(en?'HANGING RACKS':'外挂货格'):j===0?(en?'FORE':'前组'):(en?'AFT':'后组');
   const volume=items.reduce((sum,g)=>sum+F.cap(info.rows[g.i]),0);
   svg+='<g stroke="#70afcb" stroke-width="2" fill="none" opacity=".48"><circle cx="'+dx+'" cy="'+dy+'" r="16"/><circle cx="'+dx+'" cy="'+dy+'" r="178" stroke-dasharray="2 10"/><path d="M'+(dx-217)+' '+dy+'h434M'+dx+' 5v420" stroke-dasharray="12 8"/></g>';
   for(const g of items){
    const color=plans[g.i].overflow?'#ff8272':spot===g.i?'#a0ffe6':'#84b4cc';
    const [tx,ty]=point([g.x,g.z]);
    svg+='<g data-f-area="'+g.i+'" data-overflow="'+!!plans[g.i].overflow+'"><polygon points="'+g.corners.map(a=>point(a).join(',')).join(' ')+'" stroke="'+color+'" stroke-width="'+(spot===g.i?5:2)+'" fill="#071923"/>'+
      '<polygon points="'+g.corners.map(a=>point(a).join(',')).join(' ')+'" fill="'+color+'" fill-opacity="'+(spot===g.i?'.64':plans[g.i].overflow?'.50':'.13')+'"/>'+
      '<text x="'+tx+'" y="'+(ty+10)+'" font-size="31" font-weight="700" text-anchor="middle" fill="'+(spot===g.i?'#011722':'#e7f4ff')+'">'+String(g.i+1).padStart(2,'0')+'</text></g>'
   }
   svg+='<text x="'+dx+'" y="472" font-size="36" text-anchor="middle" fill="#bcdae8">'+label+'　'+volume+' SCU</text>'
  }
  return svg+'</svg>'
 }
 function distribution(info,spot,plans,en){
  if(crossSection(info))return racks(info,spot,plans,en);
  const positions=info.placement,detail=positions.length>6;
  const hull=positions.map(([x,y,z,...rot],i)=>{
   const [,l,w,h]=info.rows[i];
   const a=rot.length?rot.map(n=>n/1000):[1,0,0,0,1,0,0,0,1];
   const project=(dx,dy,dz)=>{
    const px=x*.1+dx*a[0]+dy*a[1]+dz*a[2];
    const py=y*.1+dx*a[3]+dy*a[4]+dz*a[5];
    const pz=z*.1+dx*a[6]+dy*a[7]+dz*a[8];
    return [-py+px*.21,-px*.73-pz*.68-py*.13,-px*.69+pz*.73-py*.14]
   };
   const corners=Array.from({length:8},(_,n)=>project((n&1?1:-1)*w*.625,(n&2?1:-1)*l*.625,(n&4?1:-1)*h*.625));
   return {i,corners,c:project(0,0,0)}
  });
  const all=hull.flatMap(g=>g.corners),x=all.map(n=>n[0]),y=all.map(n=>n[1]);
  const lx=Math.min(...x),ty=Math.min(...y),w=Math.max(...x)-lx,h=Math.max(...y)-ty;
  const s=Math.min(836/w,(detail?332:286)/h);
  const project=([a,b])=>[Math.round(512+(a-lx-w/2)*s),Math.round(244+(b-ty-h/2)*s)];
  const seq=[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]];
  const marker=i=>String(i+1).padStart(2,'0');
  let body='<svg class="fr-plan" viewBox="0 0 1024 488" aria-hidden="true"><g fill="none" stroke="#618699" opacity=".52" stroke-width="2"><path d="M64 62H24V420H64M960 62H1000V420H960"/><path d="M24 244H1000" stroke-dasharray="14 10"/><path d="M55 225L31 244 55 263"/></g>';
  const ink=i=>spot===i?'#9dffed':'#89c2e2';
  const label=(a,b,colour,txt,fs=35)=>'<text x="'+a+'" y="'+b+'" text-anchor="middle" font-size="'+fs+'" font-weight="650" fill="'+colour+'">'+txt+'</text>';
  const boxes=hull.slice().sort((a,b)=>a.c[2]-b.c[2]);
  for(const g of boxes){
   const face=k=>seq[k].map(j=>g.corners[j]);
   const depth=k=>face(k).reduce((m,c)=>m+c[2],0);
   const faces=[0,2,4].map(i=>depth(i)>depth(i+1)?i:i+1);
   const paint=plans[g.i].overflow?'#ff7064':ink(g.i);
   body+='<g data-f-area="'+g.i+'" data-overflow="'+!!plans[g.i].overflow+'" stroke="'+paint+'" stroke-width="'+(g.i===spot?3.3:2)+'" stroke-linejoin="round">';
   for(const k of faces){
    const pts=face(k).map(a=>project(a).join(',')).join(' ');
    body+='<polygon points="'+pts+'" fill="#081b27"/><polygon points="'+pts+'" fill="'+paint+'" fill-opacity="'+((k<2 ? .31 : k<4 ? .22 : .11)+(g.i===spot ? .24 : 0)+(plans[g.i].overflow ? .24 : 0))+'"/>'
   }
   body+='</g>'
  }
  const active=hull[spot];
  const [cx,cy]=project(active.c);
  body+='<circle cx="'+cx+'" cy="'+cy+'" r="15" stroke="'+ink(spot)+'" stroke-width="3" fill="none" pointer-events="none"/>';
  // Sort call-outs into two lanes; a crowded deck labels only the selected bay.
  const lanes=detail?[[active],[]]:hull.slice().sort((a,b)=>a.c[1]-b.c[1]).reduce((a,g,i)=>{a[i<hull.length/2?0:1].push(g);return a},[[],[]]);
  for(const [row,list] of lanes.entries()){
   list.sort((a,b)=>a.c[0]-b.c[0]).forEach((g,j)=>{
    const [gx,gy]=project(g.c),tx=list.length===1?Math.max(204,Math.min(820,gx)):Math.round((j+.5)*992/list.length+16);
    const ty=row?468:41,unit=F.cap(info.rows[g.i]);
    body+='<g data-f-area="'+g.i+'"><path d="M'+gx+' '+gy+'V'+(row?398:88)+'L'+tx+' '+(row?427:55)+'" fill="none" stroke="'+ink(g.i)+'" stroke-width="2.5"/><circle cx="'+gx+'" cy="'+gy+'" r="7" fill="'+ink(g.i)+'"/>';
    body+=label(tx,ty,ink(g.i),marker(g.i)+'  ·  '+unit+' SCU',list.length>=3?32:37)+'</g>'
   })
  }
  return body+'</svg>'
 }
 const drafts=new Map();
 function mount(host,view,en){
  const root=host.querySelector('.fr-root');
  const z=(a,b)=>en?b:a,id=view.ship.id;
  let info=get(view),sel=-1,manualThree=false,spot=0,mapping=true;
  if(!info)return;
  const grids=()=>sel===-1?info.rows:[info.rows[sel]],scope=()=>[id,info.kit,sel].join('/');
  const labels=()=>sel===-1?z('全船','All grids'):zoneName(info.rows[sel][0],en);
  const same=()=>info.id==='galaxy'&&info.kit==='cargo';
  const largest=()=>nums.find(s=>F.limits(grids(),s)>0)||1;
  let size=largest(),mixed=false,qty=F.counts();
  const remember=()=>drafts.set(scope(),{size,mixed,qty:{...qty}});
  function restore(){
   const saved=drafts.get(scope());
   size=saved?.size||largest();mixed=!!saved?.mixed;qty={...(saved?.qty||F.counts())};spot=Math.max(0,sel)
  }
  const btn=(key,name,on=false,props='')=>'<button type="button" data-f="'+key+'" class="'+(on?'hot':'')+'" '+props+'>'+name+'</button>';
  function tally(counts){
   return nums.filter(s=>counts[s]).map(s=>'<span data-box="'+s+'"><b>'+s+'</b> × '+counts[s]+'</span>').join('')||'—'
  }
  function rows(g){
   const a=F.uniform(g,size);if(!a.n)return z('此格不适用','Not supported');
   const amounts={};
   for(const r of a.rows)amounts[r.n]=(amounts[r.n]||0)+1;
   const k=Object.keys(amounts);
   return k.map(n=>amounts[n]+z(' 排 × ',' rows × ')+n+z(' 箱','')).join(' + ')+(k.length>1?z(' / 层',' per tier'):'')+' × '+a.stacks+z(' 层',' tiers')
  }
  function calc(){
   const targets=grids(),demand=mixed?qty:{[size]:F.limits(targets,size)};
   return F.pack(targets,demand)
  }
  const labelAt=index=>index<0?z('全船货格','All grids'):zoneName(info.rows[index][0],en);
  const capacityAt=index=>index<0?info.capacity:F.cap(info.rows[index]);
  function chooseGrid(invoke){
   if(root.querySelector('.fr-picker'))return;
   const picker=document.createElement('dialog');
   picker.className='fr-picker';
   picker.setAttribute('aria-label',z('选择货格','Select cargo grid'));
   picker.innerHTML='<header><strong>'+z('选择货格','Select cargo grid')+'</strong><button type="button" aria-label="'+z('取消','Cancel')+'">×</button></header><div class="fr-choices"></div>';
   const list=picker.lastElementChild;
   for(let i=-1;i<info.rows.length;i++){
    const row=document.createElement('button');
    row.type='button';row.dataset.grid=String(i);row.setAttribute('aria-pressed',String(sel===i));
    for(const item of [sel===i?'✓':i<0?'◆':String(i+1).padStart(2,'0'),labelAt(i),capacityAt(i)+' SCU']){
     const cell=document.createElement('span');cell.textContent=item;row.append(cell)
    }
    list.append(row)
   }
   invoke.setAttribute('aria-expanded','true');
   root.append(picker);
   function dismiss(next){
    if(!picker.isConnected)return;
    if(picker.open&&picker.close)picker.close();
    picker.remove();invoke.setAttribute('aria-expanded','false');
    if(Number.isInteger(next)&&next!==sel)select(next);
    root.querySelector('[data-f=choose]')?.focus({preventScroll:true})
   }
   picker.oncancel=e=>{e.preventDefault();dismiss()};
   picker.onclick=e=>{
    e.stopPropagation();
    const b=e.target.closest('button');
    if(b)dismiss(b.hasAttribute('data-grid')?Number(b.dataset.grid):null);
    else if(e.target===picker){const a=picker.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)dismiss()}
   };
   picker.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();dismiss();return}
    const step={ArrowUp:-1,ArrowDown:1,Home:-Infinity,End:Infinity}[e.key];
    if(step){e.preventDefault();const at=Number(e.target.dataset.grid??sel)+1;list.children[Math.min(info.rows.length,Math.max(0,at+step))].focus()}
   };
   if(picker.showModal)picker.showModal();else picker.setAttribute('open','');
   const active=list.children[sel+1];active.focus({preventScroll:true});
   list.scrollTop=active.offsetTop-list.offsetTop-(list.clientHeight-active.offsetHeight)/2
  }
  function header(){
   const label=labelAt(sel)+' · '+capacityAt(sel)+' SCU';
   return '<div class="fr-select">'+btn('choose','<span>'+label+'</span><i aria-hidden="true"></i>',false,'aria-haspopup="dialog" aria-expanded="false"')+
    (same()?btn('height',manualThree?z('手动 3 层','Manual ×3'):z('标准 2 层','Std ×2'),true,'aria-pressed="'+manualThree+'" title="'+z('切换中央货梯层数，保留装箱数量','Switch lift height and retain box counts')+'"'):'')+
    '<div>'+btn('single',z('单规格','One size'),!mixed)+btn('mix',z('混装','Mixed'),mixed)+'</div></div>'
  }
  const note=()=>{
   if(info.id==='ironclad')return z('保密仓 5 × 8 SCU，通道狭窄，按箱规不超过 2 SCU 试排。','5 × 8 SCU secure. Narrow access, try 1 or 2 SCU only.');
   if(info.id==='ironcladassault')return z('后段两个车位没有固定货格。','Two aft parking bays are ungridded.');
   if(info.id==='galaxy'){
    if(same())return manualThree
     ?z('手动三层试排 792 SCU，自动装卸可能只支持 720。','Manual 792 SCU. Auto-handling may be limited to 720.')
     :z('两舷各 256，中央货梯 144，机库 64。','Two sides 256 each, lift 144, hangar 64.');
    if(info.kit==='medical')return z('机库 64，医疗整备室 4。','Hangar 64, medical prep 4.');
    return z('仅计算机库。可在甲板页选货运或医疗模块。','Hangar only. Choose a freight or medical module on deck.')
   }
   if(info.id.includes('mole'))return z('只计算后货梯，矿袋不能固定货箱。','Rear lift only. Ore pods excluded.');
   if(info.id==='vulture')return z('不含打印机出口，按 1 SCU 箱试排。','Printer output excluded. Single crates only.');
   if(info.nominal&&info.nominal!==info.capacity)return z('资料有差异。舰船表 '+info.nominal+'，按可核实的 '+info.capacity+' SCU 试排。','Roster '+info.nominal+' · '+info.capacity+' SCU confirmed on grids.');
   if(!info.nominal)return z('按货运配置试排，请先核对实际模块。','Check cargo module before use.');
   return z('仅计货格，开口和搬运净空请实测。','Check door clearance in game. Secured grids only.')
  };
  function display(){
   const m=calc(),o=m.requested>m.capacity,flags=m.pending?(o?'over':'blocked'):'ok';
   const plans=info.rows.map((g,i)=>{const p=m.plans[sel<0?i:0];
    if(sel>=0&&i!==sel)return {grid:g,used:F.counts(),boxes:[]};
    const applicable=nums.some(s=>m.left[s]&&F.uniform(g,s).n);
    return {...p,overflow:o&&(sel>=0||info.rows.length===1||applicable||F.total(p.used)>=F.cap(g))}
   });
   const isIron=info.id.startsWith('ironclad');
   const grid=info.rows[spot];
   const switchable=sel<0&&!!info.placement,overview=switchable&&mapping;
   const g=plans[spot],graphic=isIron&&sel===-1?iron(info,sel,plans,en):overview?distribution(info,spot,plans,en):block(g);
   const hints=grid.slice(1,4).join(' × ')+z(' 格',' cells')+(grid[4]?z(' · 箱规 ≤ ',' · box ≤ ')+grid[4]:'');
   const listing=info.rows.map((row,i)=>{
    const active=i===spot&&(sel!==-1||!isIron);
    const label=(info.placement?String(i+1).padStart(2,'0')+'　':'')+zoneName(row[0],en);
    return btn('zone-'+i,'<span>'+label+'</span><strong>'+F.cap(row)+'<small> SCU</small></strong>',active,'title="'+zoneName(row[0],en)+'"')
   }).join('');
   const guide=sel<0&&isIron?z('点货舱查看排布 · 单位 SCU','Inspect a hold · SCU'):overview?
    (crossSection(info)?z('舰艉 → 舰艏　横剖','AFT → FORE　Section'):z('◁ 舰艏　货格分布','◁ FORE　Cargo grids')):zoneName(grid[0],en)+'　'+hints;
   const used=F.total(g.used);
   const current=sel<0&&isIron?z('左、右按面朝舰艏区分','Port and starboard face the bow'):overview?
    String(spot+1).padStart(2,'0')+'　'+zoneName(grid[0],en)+'　'+used+' / '+F.cap(grid)+' SCU':mixed?'<div class="fr-count">'+tally(g.used)+'</div>':rows(grid);
   const headerMsg=m.pending?(o?z('超出容量 ','Over by ')+ (m.requested-m.capacity)+' SCU':z('本方案未放下 ','Unplaced ')+m.pending+' SCU'):z('余量 ','Free ')+(m.capacity-m.loaded)+' SCU';
   root.dataset.state=flags;
   root.querySelector('.fr-canvas').innerHTML='<div class="fr-caption"><b>'+guide+'</b>'+(isIron&&sel<0?'':switchable?btn('mapping',overview?z('看排箱 ›','Boxes ›'):z('‹ 看分布','‹ Bays'),false):'<strong>'+used+' / '+F.cap(grid)+'</strong>')+'</div>'+
    '<div class="fr-picture">'+graphic+'</div><div class="fr-layout">'+current+'</div>';
   const rail=root.querySelector('.fr-rail'),before=rail.scrollTop;
   rail.innerHTML=listing;rail.scrollTop=before;
   root.querySelector('.fr-load').innerHTML='<div><b>'+labels()+'</b><span>'+headerMsg+'</span></div><div><strong>'+m.loaded+' <i>/ '+m.capacity+' SCU</i></strong><small>'+(mixed?z('计划 ','Plan ')+m.requested+' SCU':z('仅装 ','Only ')+size+' SCU')+'</small></div><div class="fr-meter"><i></i></div>';
   root.querySelector('.fr-meter i').style.width=Math.min(100,100*m.loaded/m.capacity)+'%';
   const suggest=m.pending&&m.capacity>m.loaded&&nums.find(k=>k<m.pending+1&&m.capacity-m.loaded>=k&&F.pack(grids(),{...m.placed,[k]:m.placed[k]+1}).loaded===m.loaded+k);
   root.querySelector('.fr-info').innerHTML=m.pending?
    '<div class="fr-count">'+z('剩余箱 ','Left ')+tally(m.left)+(suggest?'　'+z('可补 ','Try ')+suggest+' SCU':'')+'</div>':
    (mixed?'<div class="fr-count">'+tally(m.placed)+'</div>':z('同规格合计 ','Same-size total ')+m.placed[size]+z(' 箱',' boxes'));
   const detail=root.querySelector('.fr-foot');
   detail.textContent=(same()&&mixed&&o?z('计划保留，请核对超量部分。','Plan retained. Check excess. '):'')+(info.variant?z('同型参考 · ','Base model · '):'')+note()+'  /  '+(info.ref?'SC Finder':'SC Cargo')+(same()?' · 5.0':'');
   root.querySelectorAll('[data-amt]').forEach(e=>{
    if(e!==document.activeElement)e.value=mixed?qty[e.dataset.amt]:0
   });
  }
  function paint(){
   root.innerHTML=header()+'<div class="fr-left"><div class="fr-canvas"></div><div class="fr-rail"></div></div>'+
     '<div class="fr-right"><div class="fr-load" role="status"></div><div class="fr-titles"><span>'+z('箱规 · SCU','Box · SCU')+'</span><span>'+z('占格 · 长×宽×高','Grid · L×W×H')+'</span><span>'+z('单装箱数','If alone')+'</span>'+(mixed?'<span>'+z('计划箱数','Quantity')+'</span>':'')+'</div>'+
     '<div class="fr-lines">'+nums.map(s=>{
      const n=F.limits(grids(),s),swatch='<b><i data-box="'+s+'"></i>'+s+'</b><span>'+F.dims[s].join(' × ')+'</span><strong>'+n+'</strong>';
      if(!mixed)return btn('size-'+s,swatch,s===size,n?'':'disabled');
      return '<div class="fr-mixline">'+swatch+'<div>'+btn('less-'+s,'−',false,'aria-label="− 1 × '+s+' SCU"')+'<input aria-label="'+s+' SCU '+z('箱数','boxes')+'" inputmode="numeric" type="text" maxlength="5" value="'+qty[s]+'" data-amt="'+s+'">'+btn('more-'+s,'+',false,'aria-label="+ 1 × '+s+' SCU"')+'</div></div>'
     }).join('')+'</div><div class="fr-info"></div><div class="fr-tools">'+(mixed?btn('fill',z('大箱优先装满','Fill largest first'))+btn('clear',z('清空','Clear')):btn('mix',z('组合不同箱规 ↗︎','Mix sizes ↗︎')))+
     (window.SLCargoPlan?.available()?btn('contracts',z('按合约配载','Contracts')):'<small>'+z('手动试排','Manual plan')+'</small>')+'</div></div><div class="fr-foot"></div>';
   root.dataset.mixed=String(mixed);display();
  }
  function select(index){
   if(!(index===-1||info.rows[index]))return;
   remember();sel=index;restore();paint()
  }
  root.onchange=e=>{
   if(e.target.hasAttribute('data-amt'))e.target.value=qty[e.target.dataset.amt]
  };
  root.oninput=e=>{
   const k=+e.target.dataset.amt;if(!nums.includes(k))return;
   const val=e.target.value.replace(/\D/g,'').slice(0,5);
   if(e.target.value!==val)e.target.value=val;
   qty[k]=+val;remember();display()
  };
  root.onclick=e=>{
   const flag=e.target.closest('[data-f-area]')?.dataset.fArea;
   if(flag){if(info.placement&&sel<0){spot=+flag;display();return}return select(+flag)}
   const b=e.target.closest('button[data-f]');if(!b||b.disabled)return;
   const [what,s]=b.dataset.f.split('-'),k=Number(s);
   if(what==='contracts'){
    e.stopPropagation();
    const result=calc();
    window.SLCargoPlan.open({ship:id,kit:info.kit,manualThree,draft:{qty:result.placed,zone:sel<0?null:sel,scu:result.loaded}});
    return
   }
   if(what==='choose'){e.stopPropagation();chooseGrid(b);return}
   if(what==='mapping'){mapping=!mapping;display();root.querySelector('[data-f=mapping]')?.focus({preventScroll:true});return}
   if(what==='zone'){
    if(sel<0&&!isNaN(k)&&!info.id.startsWith('ironclad')){
     spot=k;display();return
    }
    select(k);return
   }
   if(what==='size'){size=k;remember();root.querySelectorAll('[data-f^=size-]').forEach(x=>x.classList.toggle('hot',x===b));display();return}
   if(what==='height'){remember();manualThree=!manualThree;info=get(view,manualThree);restore();paint();return}
   if(what==='single'||what==='mix'){mixed=what==='mix';remember();paint();return}
   if(what==='less'||what==='more')qty[k]=Math.min(99999,Math.max(0,qty[k]+(what==='more'?1:-1)));
   else if(what==='fill')qty=F.fill(grids());
   else if(what==='clear')qty=F.counts();
   remember();display()
  };
  restore();paint()
 }
 return {get,mount,zoneName,block}
})();
