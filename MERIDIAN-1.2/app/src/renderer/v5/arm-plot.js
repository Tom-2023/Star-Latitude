// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Independent vector schematics. All views face toward the left. Fittings use the same
// longitudinal station in both projections. No hull-health inference or game commands.
const SLArmPlot=(()=>{
 const svgPath=(d,cls='')=>'<path class="'+cls+'" d="'+d+'"/>';
 const shades={
  perseus:'M0 137L108 118 192 106 203 91 219 87 224 73 257 73 266 89 279 102 330 98 386 92 474 68 499 39 576 37 604 60 676 52 708 58 720 43 736 40 741 11 758 11 771 52 833 70 870 61 952 66 968 86 994 89 992 145 951 147 949 173 818 176 789 161 649 161 617 170 560 169 521 186 450 180 316 173 209 158 186 168 148 168 130 153 99 151 0 145Z',
  polaris:'M0 121L121 96 290 85 363 87 417 67 515 67 586 37 625 34 671 54 811 56 853 74 906 63 982 89 992 132 977 147 954 150 920 179 797 191 691 180 642 181 563 193 435 180 320 156 191 164 77 145 0 132Z',
  idris:'M0 115L74 96 184 96 274 60 377 59 450 44 584 44 634 58 705 52 815 63 878 50 968 65 993 100 986 167 960 181 881 174 787 192 708 184 636 188 502 180 416 186 350 167 333 180 208 180 180 161 159 160 76 149 0 143Z',
  ironclad:'M0 94L40 76 108 72 110 43 194 43 219 65 525 65 588 49 689 48 701 28 775 28 804 42 862 43 887 64 984 66 996 166 951 169 922 194 874 194 850 182 183 182 155 195 96 195 65 166 0 161Z',
  railen:'M0 137L74 118 195 83 301 83 422 25 605 12 571 66 686 51 892 78 963 120 999 132 926 143 841 150 778 192 694 206 578 192 417 225 362 182 196 163Z',
  hull:'M0 128L62 87 139 63 197 63 226 89 268 98 287 113 721 113 777 73 889 64 968 83 989 129 966 174 894 186 793 186 744 143 286 143 258 166 154 185 64 165Z',
  galaxy:'M0 137L145 99 307 71 336 45 416 44 466 78 548 78 680 51 735 48 804 79 962 70 997 100 992 177 956 187 869 176 865 166 735 184 639 185 544 202 405 182 324 181 147 162Z',
  sweep:'M0 132L188 98 290 83 355 53 444 33 532 37 650 62 839 58 912 76 997 83 973 137 989 160 916 176 792 165 732 178 653 179 479 195 305 182 194 164 34 151Z'
 };
 const profileDetails={
  perseus:'M0 139L317 126 364 99M311 170L344 138 630 133 680 96H855L882 113H965M515 91L543 95 618 87 658 53M193 110L245 124 360 117M597 45L514 46 492 67 565 66ZM688 161L727 126 864 131 892 161M850 76L873 99H984M702 101L710 116 823 116 847 101M955 92H994V138H955Z',
  idris:'M28 134H196L317 114H768L785 89H945M263 153H534L591 161H904M256 86H740L791 66M826 116L847 78H973M8 135L136 94M327 115L385 65M876 82V152H987',
  ironclad:'M53 89H154L197 120 581 122 674 75H877L920 157M208 70V180M276 70V180M609 55V180M727 44V185M6 139H125L163 171H768L812 147H894L926 173M691 59H795L771 35H706Z',
  galaxy:'M82 131L319 98H540V191M227 117L341 58H408L440 80 377 102ZM642 87H765L813 165M703 68L813 148 926 162M661 144H857M541 100L693 79V170',
  sweep:'M104 125L304 99H463L543 61 681 82H864L911 110H969M176 145H702L765 103H852L916 172M333 93L397 50 521 51 563 68M582 82H798L851 96 743 104 662 142'
 };
 // The same hull, frame and physical station are shared by the map, gun plot
 // and captain's shield view. A small window must never squash the beam.
 function frameFor(model,side=false){
  const surveyed=typeof CommandTourSpec==='undefined'?null:CommandTourSpec.resolve(model?.base||model?.ship||model);
  const chart=typeof SLDeckPlans==='undefined'?null:SLDeckPlans.chartFor?.(model);
  const h=surveyed?.style==='caterpillar'?(chart||surveyed):(surveyed||chart);
  if(!h)return null;
  const extent=side?h.height:h.beam,box=side?240:480;
  const scale=Math.min(1000/h.length,box/extent);
  const width=scale*h.length,height=scale*extent;
  const left=(1000-width)/2,top=(box-height)/2,X=x=>left+x*scale,Y=y=>top+(side?h.height-y:y-h.minY)*scale;
  return {h,scale,left,top,width,height,X,Y}
 }
 const placements={
  caterpillar:['upperGun','lowerGun'],polaris:['chin','dorsalP','dorsalS','flankP','flankS'],
  idris:['nose','bottomP','bottomS','sidesP','sidesS','aftP','aftS','tail'],
  ironclad:['noseS','lower'],ironcladassault:['noseP','noseS','lower'],
  yacht:['upper','lower'],reclaimer:['top']
 };
 const remotes={
  polaris:['remote'],idris:['remoteForeP','remoteForeS','remoteAftP','remoteAftS'],
  ironclad:['inside','remoteP','remoteS'],ironcladassault:['ramP','ramS','inside','remoteP','remoteS'],
  yacht:['remote1','remote2'],reclaimer:['noseP','noseS','ventral','upper','aftP','aftS']
 };
 function project(model,mount,side=false,frame=frameFor(model,side)){
  const [longitudinal,lateral,height]=mount.pos;
  if(!frame)return [longitudinal*10,side?height*2.4:(100-lateral)*4.8];
  const {h,X,Y}=frame,slot=Number(mount.code.slice(1))-1;
  if(h.chart){
   const [x,y]=h.scales[mount.code]||[longitudinal/100,lateral/100];
   return [X(x*h.length),Y(side?(1-height/100)*h.height:h.minY+(1-y)*h.beam)]
  }
  const id=mount.code[0]==='M'?(placements[h.id]||placements[h.style])?.[slot]:
   mount.code[0]==='D'?'pdc'+slot:mount.code[0]==='P'?'rail':
    mount.code[0]==='R'?(remotes[h.id]||remotes[h.style])?.[slot]:null;
  const point=h.extended?h.stations.find(p=>p.code===mount.code):id&&h.stations.find(p=>p.id===id);
  return [X(point?point.x:longitudinal*h.length/100),
   Y(side?CommandTourSpec.mountZ(h,point||{x:longitudinal*h.length/100,z:(100-height)*h.height/100}):
    point?point.y:(50-lateral)*h.beam/100)]
 }
 function surveyedShape(frame,side,uid){
  const {h,X,Y}=frame,d=h.drawing,fmt=n=>Number(n.toFixed(2));
  const loops=(polys,close=true)=>polys.map(p=>{
   let twice=0;
   for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];twice+=a[0]*b[1]-a[1]*b[0];
   }
   const points=twice<0?p.slice().reverse():p;
   return 'M'+points.map(([x,y])=>fmt(X(x))+' '+fmt(Y(y))).join('L')+(close?'Z':'')
  }).join('');
  const outline=loops(side?h.sideParts:h.parts)+(side?'':(h.voids||[]).map(p=>'M'+p.map(([x,y])=>fmt(X(x))+' '+fmt(Y(y))).join('L')+'Z').join(''));
  const panels=loops(side?d.sidePanels:[...h.panelLines,d.cap,d.center]);
  let ribs='';
  if(!side&&h.style==='polaris'){
   for(let j=0;j<5;j++)ribs+=loops([[[96+10.1*j,-13.5],[96+10.1*j,13.5]]],false);
   for(const sign of [-1,1]){
    ribs+=loops([[[94,.7*sign],[137,.7*sign]],[[154,30*sign],[170,30*sign],[174,36.6*sign],[154,36.6*sign]]],false);
    for(let i=0;i<7;i++)ribs+=loops([[[154+2.5*i,31*sign],[155+2.5*i,36.5*sign]]],false)
   }
  }
  if(!side)for(const [x,y,n,step] of d.louvers)for(const a of [-y,y])for(let i=0;i<n;i++){
   const t=x+i*step;ribs+=loops([[[t,a-1.5],[t+.6,a+1.5]]],false)
  }
  if(side)for(const f of h.decks)for(const p of f.rooms){
   if(p.pin||p.kind==='pass'||p.y<0)continue;
   const x=p.x-p.l/2,b=p.x+p.l/2;
   ribs+=loops([[[x,f.z],[b,f.z],[b,f.z+2.5],[x,f.z+2.5]]]);
  }
  return '<defs><clipPath id="'+uid+'"><path d="'+outline+'"/></clipPath></defs>'+
   svgPath(outline,'sa-shell')+'<g clip-path="url(#'+uid+')">'+svgPath(panels,'sa-panels')+
   svgPath(loops([side?d.glassSide:d.glassPlan]),'sa-glass')+'<path class="sa-ribs" fill="none" d="'+ribs+'"/>'+
   (side?'':svgPath(loops([[[0,0],[h.length,0]]],false),'sa-spine'))+'</g>';
 }
 function shape(model,side,uid){
  const measure=frameFor(model,side);if(measure)return surveyedShape(measure,side,uid);
  const family=model.base==='galaxy'?'galaxy':SLDeckPlans.family(model.base,model.ship.code);
  const d=side?shades[family]||shades.sweep:family==='galaxy'?DeckSurface.sheetFor(model,0).outline:SLDeckPlans.outline(family,u=>u,v=>v+240);
  const tr=family==='galaxy'&&!side?'scale(.82 .96)':'';
  const strip=side?profileDetails[family]||profileDetails.sweep:
    'M0 240L343 186 478 93 708 64 839 72 933 180H1000M250 116L377 233 574 229 741 139H912M353 113L399 160 561 166 590 133H835M684 33L649 98 675 171 877 189 931 80M845 39L810 115 917 202H1003M304 210L492 198 583 144 732 139';
  const repeat=side?'':'<g transform="translate(0 480) scale(1 -1)">'+svgPath(strip,'sa-panels')+'</g>';
  const cockpit=side?'M302 89L364 54H496L470 84Z':'M380 240L451 211 569 224 580 240 569 256 451 269Z';
  return '<defs><clipPath id="'+uid+'"><path d="'+d+'" transform="'+tr+'"/></clipPath></defs>'+
   '<path class="sa-shell" d="'+d+'" transform="'+tr+'"/><g clip-path="url(#'+uid+')">'+svgPath(strip,'sa-panels')+repeat+
   svgPath(cockpit,'sa-glass')+Array.from({length:10},(_,i)=>svgPath('M'+(860+i*10)+' '+(side?95:67)+'l-8 '+(side?52:113)+(side?'':'m8 130l-8 109'),'sa-ribs')).join('')+
   (!side?svgPath('M0 240H1000M268 218L596 207 615 240 596 273 268 262Z','sa-spine'):'')+'</g>'
 }
 const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
 function paint(box,m,o){
  const width=box.clientWidth,h=box.clientHeight;
  if(width<50||h<40)return;
  const local=(z,e)=>o.en?e:z;
  const modes=o.view==='pair'?[false,true]:[o.view==='side'];
  const busy=[],layers=[],items=[];
  const small=width<465||h<292;
  const fs=small?10:Math.min(15,Math.round(Math.min(width/51,h/32)));
  const font=Math.max(10,fs),rw=Math.ceil(font*1.38),rh=Math.ceil(font*.84);
  const height1=modes.length===1?h:Math.round(h*.57);
  const pad=Math.min(56,Math.max(16,width*.052));
  const maxLength=width-2*pad,flag=small?10:12;
  function drawView(side,index){
   const upper=index===0?0:height1,lower=index===0?height1:h,span=lower-upper,center=(lower+upper)/2+1;
   const label=side?local('纵剖','PROFILE'):local('装甲俯视','PLAN'),hint=side?local('纵向剖面　/　PROFILE','SIDE PROFILE'):local('装甲俯视　/　TOP','TOP VIEW');
   const measured=frameFor(m,side);
   const zoom=measured?Math.min(maxLength/measured.width,span*.77/measured.height):0;
   const length=measured?measured.width*zoom:maxLength;
   const frontX=(width-length)*.5;
   const pixelH=measured?measured.height*zoom:Math.min(span*.77,length*(side?.253:.47));
   const y1=center-pixelH*.5;
   const guide=svgPath('M4 '+center+'H'+(width-4)+(index===1?'M0 '+upper+'H'+width:''),'sa-axis');
   const ox=frontX-(measured?.left||0)*zoom,oy=y1-(measured?.top||0)*zoom;
   const sx=measured?zoom:length/1000,sy=measured?zoom:pixelH/(side?240:480);
   const pic='<g transform="translate('+ox+' '+oy+') scale('+sx+' '+sy+')">'+shape(m,side,'sa-clip'+index)+'</g>';
   const anchor=upper+font+4;
   const head='<g data-static aria-hidden="true" class="sa-maptext" font-size="'+flag+'px"><text x="9" y="'+anchor+'">'+(width<365?label:hint)+'</text>'+
    '<text x="'+(width-8)+'" y="'+anchor+'" text-anchor="end">'+(small?local('◁ 艏','◁ FORE'):local('◁  舰艏     /    舰艉  ▷','◁  FORE      /     AFT  ▷'))+'</text></g>';
   busy.push([0,upper,small?85:134,anchor+5],[width-(small?49:140),upper,width,anchor+5]);
   layers.push(guide,pic,head);
   for(const t of o.places){
    if(!t.pos)continue;
    const [dx,lateral,vertical]=t.pos;
    const [u,v]=project(m,t,side,measured),px=ox+u*sx,py=oy+v*sy;
    const active=t===o.chosen,category=t.code[0],isPdc=category==='D';
    const dir=(side&&/top|upper/.test(t.where))?-1:(side&&/lower|bottom/.test(t.where))?1:py>center?1:py===center&&/bottom|lower/.test(t.where)?1:-1;
    const color=SLArms.tone(t.code);
    const visible=active||(!o.filter?(!isPdc||width>600&&h>365&&o.places.length<=13):o.filter===category);
    if(side&&category==='M'&&['perseus','polaris','idrism','idrisp'].includes(m.base)){
     const a=Math.max(4,Math.min(length*.029,span*.117)),u=a*(category==='M'?1.08:.7);
     const f=dx>60?1:-1;
     layers.push('<g transform="translate('+px+' '+py+') scale('+f+' '+dir+')" class="sa-cannon">'+
      svgPath('M-'+a+' -3L-'+(a*.85)+' '+(u*.75)+'L0 '+u+'L'+a+' '+(u*.67)+'V-3Z')+
      svgPath('M'+a+' '+(u*.57)+'h'+(a*2.4)+'v3h-'+(a*2.4)+'Z')+'</g>');
    }
    if(side&&category==='P'&&m.base==='idrism'){
     layers.push('<g class="sa-cannon">'+svgPath('M'+(px-3)+' '+(py+3)+'h-'+(length*.239)+'v-4h'+(length*.239)+'Z')+'</g>')
    }
    if(m.base==='galaxy'&&category==='R'&&!side&&lateral!==50){
     const base=y1+pixelH*(lateral<50?.861:.139),a=length*.025;
     layers.push('<g class="sa-cannon">'+svgPath('M'+(px-a)+' '+base+'L'+(px-a*.5)+' '+py+'H'+(px+a*.5)+'L'+(px+a)+' '+base+'Z')+'</g>')
    }
    if(!side&&category==='M'&&['perseus','polaris','idrism','idrisp'].includes(m.base)){
     const len=length*.057,high=Math.min(8,pixelH*.05);
     layers.push('<g class="sa-cannon" transform="translate('+px+' '+py+') scale('+(dx>60?1:-1)+' 1)">'+
      svgPath('M-'+high+' -'+high+'h'+(high*2.5)+'v'+(high*2)+'h-'+(high*2.5)+'Z M'+(high*1.5)+' -'+(high*.6)+'h'+len+'v2h-'+len+'Z M'+(high*1.5)+' '+(high*.45)+'h'+len+'v2h-'+len+'Z')+'</g>')
    }
    items.push({t,px,py,side,color,active,visible,dir,upper,lower,isPdc,index});
   }
  }
  modes.forEach(drawView);
  const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  const markers=[],points=[],lines=[];
  items.sort((a,b)=>b.active-a.active||b.visible-a.visible||a.isPdc-b.isPdc);
  for(const it of items){
   const {t,active,px,py,side,color,dir,upper,lower,index}=it;
   const tone='color="'+color+'"';
   let place=null;
   const key=t.code,tip=key+' · '+SLArms.station(t,o.en);
   const group='<g data-sa="select:'+key+'" data-gun-id="'+key+'" '+tone+' class="sa-point'+(active?' on':'')+'" aria-label="'+tip+'" role="button" tabindex="'+(index?'-1':'0')+'"><title>'+tip+'</title>';
   const rise=Math.max(16,Math.min((lower-upper)*.29,side?35:55));
   if(it.visible){
    const shifts=[0,-1,1,-2,2,-3,3,-4,4],dx=rw*2+6;
    for(const lane of [1,1.8,-1,.58,2.5,-1.75,0]){
     const y=cap(py+dir*rise*lane,upper+rh+3,lower-rh-3);
     for(const col of shifts){
      const x=cap(px+col*dx,width<250?rw:rw+5,width-5-rw),b=[x-rw-2,y-rh-2,x+rw+2,y+rh+2];
      if(busy.some(r=>hit(b,r)))continue;
      if(!active&&Math.abs(x-px)>dx*2.3)continue;
      if(items.some(u=>u.index===index&&Math.abs(u.px-x)<rw+3&&Math.abs(u.py-y)<rh+4))continue;
      place={x,y};busy.push(b);break
     }
     if(place)break
    }
   }
   const point='<circle cx="'+px+'" cy="'+py+'" r="'+(active?5.3:it.isPdc?2.5:3.8)+'"/>';
   points.push(group+point+'<circle cx="'+px+'" cy="'+py+'" r="9" fill="transparent" stroke="none" class="sa-pad"/></g>');
   if(!place)continue;
   const {x,y}=place;
   lines.push('<path '+tone+' class="sa-wire'+(active?' on':'')+'" d="M'+px+' '+py+'L'+px+' '+(py+(y-py)*.33)+'L'+x+' '+y+'"/>');
   const badge='<g data-label-block transform="translate('+x+' '+y+')"><rect x="-'+rw+'" y="-'+rh+'" width="'+2*rw+'" height="'+2*rh+'" rx="2"/><text x="0" y="'+(font*.36)+'" font-size="'+font+'px">'+key+'</text></g>';
   markers.push('<g class="sa-tag'+(active?' on':'')+'" '+tone+' data-sa="select:'+key+'" data-gun-id="'+key+'">'+badge+'</g>')
  }
  box.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" role="group" viewBox="0 0 '+width+' '+h+'" aria-label="'+local('炮塔位置示意','Gun station schematic')+'">'+layers.join('')+lines.join('')+points.join('')+markers.join('')+'</svg>';
  window.SLMapLens.svgMap(box,o.lens,{onChange:l=>o.zoom(l)});
 }
 return {paint,shape,project}
})();
