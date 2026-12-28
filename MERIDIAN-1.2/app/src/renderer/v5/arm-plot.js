// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Independent vector schematics. Most views face left; the Syulen stands bow-up.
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
 // The Syulen stands on three legs. Its bow points up on all vertical
 // panels. This is a static clearance drawing, not an inferred gear state.
 // Never add a tour just for these figures: the single-seater has no take.
 // Independent engineering study, estimated from public silhouettes. Axes in landed space.
 // X ramp to cargo in the broad arch view, Y fore of this camera, Z pad to crown. No navigation data.
 function hyunBody(){
  const faces=[]
  const face=(points,ink=0,part='skin')=>faces.push({points,ink,part})
  const loft=(rows,ink,part,cap=0)=>{
   for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
    const k=(j+1)%rows[i].length
    face([rows[i-1][j],rows[i-1][k],rows[i][k],rows[i][j]],typeof ink==='function'?ink(i,j):ink,part)
   }
   if(cap!==-1){face(rows[0],cap,part);face(rows[rows.length-1],cap,part)}
  }
  const V=(side=1)=>(x,y,z)=>[side*x,y,z]
  const oct=(p,x,y,z,w,h,c=.35)=>{
   const a=w*(1-c),b=h*(1-c)
   return [[-a,h],[a,h],[w,b],[w,-b],[a,-h],[-a,-h],[-w,-b],[-w,b]].map(([u,v])=>p(x+u,y+v,z))
  }
  const column=(p,bands,ink,part,cap=0)=>loft(bands.map(b=>oct(p,...b)),ink,part,cap)
  const piece=(p,pts,ink,part)=>face(pts.map(q=>p(...q)),ink,part)
  // Wide hexagonal facets of a shield running over one shoulder and into its landing shoe.
  const arch=(p,seq,tone,part)=>{
   const pts=seq.map(([z,x,y,w,h])=>[
    p(x+.38*w,y+.84*h,z),p(x+.94*w,y+.53*h,z),p(x+w,y-.24*h,z),
    p(x+.56*w,y-.75*h,z),p(x-.24*w,y-h,z),p(x-.89*w,y-.61*h,z),
    p(x-w,y+.13*h,z),p(x-.42*w,y+.99*h,z)
   ])
   loft(pts,tone,part,1)
  }
  const P=V()
  // The cabin and cargo plates diverge from the upper joint. Leave the underside open.
  const axis=(x,y,z)=>P(x-14.02+.356*z,y,z)
  const mirrored=d=>(x,y,z)=>P(x,d*y,z)
  const edge=(p,seq,ink,part,cap=0)=>loft(seq.map(([x,y,z,w,h])=>[p(x-w,y,z-h*.44),p(x-w*.64,y,z-h),p(x+w*.69,y,z-h),p(x+w,y,z-h*.38),p(x+w,y,z+h*.43),p(x+w*.58,y,z+h),p(x-w*.61,y,z+h),p(x-w,y,z+h*.43)]),ink,part,cap)
  const line=(p,a,b,w,ink,part)=>{const [x,y,z]=a,[u,v,t]=b;column(p,[[x,y,z,w,w,.25],[u,v,t,w,w,.25]],ink,part,ink)}
  column(axis,[[0,0,2.02,1.78,2.41],[0,0,6.3,2.83,3.93],[0,0,9.1,3.3,4.34],[0,0,16.42,3.92,4.8],[0,0,20.4,4.73,4.94],[0,0,23.9,4.62,4.24],[0,0,26.41,3,3.7]],(i,j)=>i===2&&j%2||i===5&&j%2===0?1:0,'spine')
  for(const z of [8.36,13.8,19.93]){
   const w=z<9?3.34:z<16?3.96:4.74,h=z<9?4.35:z<16?4.88:5.13
   column(axis,[[0,0,z-.15,w,h],[0,0,z+.09,w+.19,h+.16],[0,0,z+.36,w,h]],1,'belt')
  }
  // Lower boarding support and the down-facing levitating ramp.
  column(P,[[-16.35,0,.07,1.73,2.14],[-16.6,0,.38,1.6,2.19],[-16.6,0,.76,1.17,1.73]],0,'heel',1)
  column(P,[[-17,0,.6,.58,1.12],[-17.6,0,3.98,.72,1.55],[-15.87,0,10.32,1.96,3.22]],1,'heel')
  column(axis,[[.72,0,4.28,2.31,3],[1.47,0,9.23,2.01,3.57],[1.15,0,13.74,2.42,3.62]],0,'airlock')
  for(let k=0;k<9;k++){
   const z=1.16+k*1.025,x=-8.54-.022*k
   column(P,[[x,0,z-.3,.68,1.71],[x,0,z+.06,.52,1.78]],1,'ramp')
   piece(P,[[x+.47,-1.57,z-.16],[x+.58,-1.57,z-.3],[x+.58,1.57,z-.3],[x+.47,1.57,z-.16]],2,'ramp')
  }
  for(const d of [-1,1]){
   const R=mirrored(d)
   line(R,[-8.87,1.74,1.08],[-8.81,1.74,9.73],.18,0,'ramp-rail')
   // Staggered cheek armour and four side fins framing the habitat.
   arch(R,[[1.29,-17.29,.48,.58,.64],[3.1,-16.33,.59,1.74,1.71],[8.7,-14.06,1.23,2.71,2.67],[12.49,-12.54,1.56,3.67,3.27],[19.58,-9.73,1.98,3.26,3.24],[24.49,-7.58,2.81,2.17,1.97],[27.11,-5.47,2.26,.49,.88]],(i,j)=>j===4||j===5||j===6?1:0,'hab-shell')
   piece(R,[[-17.96,1.27,2.08],[-17.69,2.15,8.16],[-16.14,3.01,13.25],[-14.8,3.14,14.76],[-14.91,3.17,12.17],[-16.67,2.56,6.07]],1,'keel')
   piece(R,[[-17.55,1.85,3.23],[-17.29,2.61,7.26],[-15.93,3.28,12.47],[-15.46,3.37,12.74],[-17.18,2.61,7.2]],2,'keel-edge')
   arch(R,[[5.14,-14.38,3.53,.36,.39],[11.48,-12.43,4.65,2.05,1.37],[17.97,-10.22,5.01,3,1.62],[22.06,-8.41,5.41,2.84,1.61],[25.88,-6.95,4.64,1.03,1.08]],(i,j)=>j===0||j===7?1:0,'scapula')
   arch(R,[[9.63,-12.6,5.36,.29,.24],[15.31,-10.09,6.72,1.85,.57],[21.44,-8.36,7.16,2.48,.79],[23.97,-7.13,6.7,1.58,.58]],1,'cheek')
   piece(R,[[-9.69,7.68,19.2],[-8.81,7.87,22.07],[-6.46,7.67,22.8],[-7.04,7.97,20.05],[-8.89,7.93,18.59]],0,'port')
   piece(R,[[-9.11,7.99,19.69],[-8.69,8.02,21.49],[-6.98,7.96,22.13],[-7.57,8.08,20.2]],2,'port')
   for(let k=0;k<3;k++)piece(R,[[-12.46+.32*k,6.65+.12*k,14.28+k],[-11.01+.32*k,7.13+.12*k,15.06+k],[-10.89+.32*k,7.17+.12*k,15.31+k],[-12.32+.32*k,6.81+.12*k,14.57+k]],2,'cheek-light')
   // A pair of compact stowed tool rails. No deployed beams in a landed view.
   line(R,[-9.55,5.73,21.07],[-10.64,5.62,26.73],.24,0,'work-tool')
   line(R,[-9.29,4.98,21.65],[-10.13,5.01,26.01],.18,1,'work-tool')
   column(R,[[-9.72,5.34,23.83,.62,.64],[-10.14,5.35,24.62,.77,.74],[-10.37,5.35,25.48,.49,.57]],0,'work-tool')
   line(R,[-10.64,5.62,26.36],[-10.63,5.62,26.71],.25,3,'work-light')
  }
  // Forward pilot capsule beneath a shallow ridge. The top bridge is a pivot, not a solid arch.
  column(P,[[-5.22,0,21.07,3.13,4.12],[-4,0,23.98,3.68,4.34],[-3.85,0,26.16,3.49,3.7],[-4.03,0,28.31,2.24,2.76],[-3.73,0,29.03,1.05,1.48]],(i,j)=>i>1&&(j===0||j===1||j===3||j===4||j===5||j===6||j===7)?2:0,'canopy',2)
  edge(P,[[.55,-4.26,24.72,.56,.93],[.88,-2.96,24.71,2.78,2.11],[.88,2.96,24.71,2.78,2.11],[.55,4.26,24.72,.56,.93]],0,'hinge')
  for(const d of [-1,1]){
   const R=mirrored(d)
   edge(R,[[.66,3.38,24.73,1.47,1.56],[.66,4.5,24.73,1.12,1.2]],1,'pivot')
   edge(R,[[.66,4.53,24.73,.74,.74],[.66,4.65,24.73,.62,.62]],0,'pivot',2)
   line(R,[-5.97,3.31,21.91],[-3.08,3.04,28.58],.22,1,'canopy-frame')
  }
  // Cargo-side monolithic armour. Each ring has a pronounced central fold,
  // two flat shoulders, a chamfered edge and a much darker inner cheek.
  const shield=[[1.81,16.85,3.02,1.35],[4.32,16.43,3.53,2.08],[10.6,14.38,4.49,3.07],[19.43,10.41,5.61,4.25],[26.72,6.14,6.62,4.72],[29.67,2.39,6.11,3.62],[31.46,1.23,4.91,2.61]]
  const shellRow=([z,x,w,r])=>[[x+r,0,z],[x+r*.61,w*.79,z],[x+r*.28,w,z],[x-r*.63,w*.88,z],[x-r,w*.47,z],[x-r,-w*.47,z],[x-r*.63,-w*.88,z],[x+r*.28,-w,z],[x+r*.61,-w*.79,z]]
  loft(shield.map(shellRow),(i,j)=>j===0||j===8?1:j===1&&i>3||j===7&&i>3?1:0,'mantle',1)
  column(P,[[.56,0,27.77,4.2,5.12,.56],[.34,0,30.32,3.76,5.35,.48],[.63,0,31.9,3.24,4.43,.44]],1,'crown',1)
  // Cargo grid faces into the arch. Four captive mineral pods below, general grid above.
  const rear=(s,r,z)=>P(13.11-.324*z-.84*r,s,z)
  column(rear,[[0,0,.64,3.03,1.45],[0,0,2,3.44,1.74],[0,0,11.97,4.13,1.67],[0,0,14.21,4.05,1.89]],0,'rack-spine')
  for(const x of [-1.44,1.44])for(const z of [2.24,5.13]){
   column(rear,[[x,1.71,z-1.31,.91,1.05],[x,1.71,z-1.09,1.28,1.44],[x,1.71,z+.99,1.28,1.44],[x,1.71,z+1.29,.89,1.15]],(i,j)=>i===2&&j===0?0:1,'pod')
   for(const d of [-1,1])column(rear,[[x,1.7,z+.75*d,1.29,1.47],[x,1.7,z+.75*d+.13,1.31,1.48]],1,'pod-band')
   for(const [r,tone]of [[.79,1],[.58,0],[.29,3]])piece(rear,Array.from({length:8},(_,i)=>[x+r*Math.cos(i*Math.PI/4),3.38-r*.18,z+r*Math.sin(i*Math.PI/4)]),tone,'pod-cap')
  }
  for(const d of [-1,1]){
   const R=mirrored(d)
   column(rear,[[d*3.17,1,.58,.23,1.8],[d*3.35,1,12.71,.23,1.96]],1,'rack')
   for(let i=0;i<2;i++){
    const z=7.73+2.91*i
    for(const [r,tone] of [[1.34,1],[1,0],[.62,1]]){
     const k=1.49
     piece(rear,[[d*(k-r),3.08-.12*r,z-r*.52],[d*(k+r*.63),3.08-.12*r,z-r],[d*(k+r),3.08-.12*r,z],[d*(k-r*.64),3.08-.12*r,z+r],[d*(k-r),3.08-.12*r,z+r*.7]],tone,'freight')
    }
   }
   // Split narrow auxiliary struts outside the main armoured support.
   arch(R,[[1.6,9.96,10.18,.79,.41],[4.3,9.38,9.93,1.68,.66],[8.8,8.99,8.14,2.21,.89],[15.08,8.24,5.96,1.03,.74],[16.88,8.85,4.74,.58,.61]],(i,j)=>j===0||j===7?1:0,'spar')
   line(R,[9.36,10.81,.29],[9.81,10.34,2.43],.32,1,'strut')
   line(R,[9.75,10.21,2.24],[9.41,9.09,5.31],.28,1,'strut')
   line(R,[9.77,9.82,1.09],[10.71,10.97,4.71],.19,0,'toe-shell')
   column(R,[[9.81,10.08,0,1.61,1.22,.58],[9.88,10.14,.23,1.53,1.16,.58],[9.86,10.24,.44,1.16,.87,.38]],0,'pad',1)
   // Narrow contrasting joint plate and inner wall baffles.
   arch(R,[[10.72,11.76,3.99,.74,.61],[17.61,7.2,5.17,1.59,1.24],[23.63,4.81,5.47,2.32,1.11],[27.46,2.18,4.84,1.44,.78],[29.33,.17,4.63,.79,.32]],(i,j)=>j===0||j===7?1:0,'mantle-rib')
   for(let i=0;i<6;i++){
    const z=12.2+i*.71,x=12.09-z*.286
    column(R,[[x,0,z,1.68,4.29,.25],[x-.08,0,z+.38,1.71,4.31,.25]],1,'vent')
   }
   for(let i=0;i<shield.length-1;i++){
    const interp=([z,x,w,r],s,j=0)=>[x+r*(1-.39*s)+.065,d*w*.79*s,z+j]
    const a=shield[i],b=shield[i+1]
    piece(P,[interp(a,.048),interp(a,.074),interp(b,.074),interp(b,.048)],i===4?2:0,'mantle-line')
    piece(P,[interp(a,.956),interp(a,.977),interp(b,.977),interp(b,.956)],1,'mantle-line')
   }
   piece(R,[[11.1,.21,26.83],[11.12,.21,26.4],[9.57,4.52,26.62],[9.08,5.07,27.67],[9.45,4.15,26.92]],2,'crown-light')
   for(let i=0;i<3;i++){
    const x=6.93-i*.062,z=19.47+i*.27
    piece(R,[[x,6.53,z],[8.12,6.47,z-.68],[8.02,6.47,z-.55],[x-.11,6.54,z+.16]],2,'rib-stripe')
   }
  }
  // Strong narrow shoe and dark pentagonal recess at the toe of the long shield.
  column(P,[[16.31,0,0,1.82,1.95,.19],[16.39,0,.35,1.96,2.08,.31],[16.97,0,2.39,1.43,2.21,.32],[16.64,0,4.02,1.53,1.36,.43]],0,'podium',1)
  for(const [r,tone]of [[1.95,1],[1.57,0],[.58,3]]){
   piece(P,[[18.39,-r,1.23],[18.39,r,1.23],[18.37,r*.43,1.09+r*1.62],[18.37,-r*.43,1.09+r*1.62]],tone,'podium')
  }
  // Match the published landed envelope. All indicia and interior stations are illustrative.
  const pts=[...new Set(faces.flatMap(f=>f.points))]
  for(const [i,size] of [36.8,22.6,31.9].entries()){
   const min=Math.min(...pts.map(a=>a[i])),max=Math.max(...pts.map(a=>a[i]))
   for(const p of pts)p[i]=(p[i]-min)*size/(max-min)-(i===2?0:size*.5)
  }
  return {faces}
 }
 function isHyun(model){
  return (model?.base||model?.ship?.base||model?.ship?.id||model?.id)==='hyun'
 }
 const hyunPlans=[]
 function hyunPlan(side){
  const ix=Number(!!side)
  if(hyunPlans[ix])return hyunPlans[ix]
  const plan=[{"outline":"M488 18L542 19L555 23L558 38L566 46L624 84L641 98L635 89L633 89L632 78L646 96L647 103L645 105L648 107L665 144L668 146L685 183L694 197L732 319L736 352L738 354L737 358L739 360L738 364L740 366L739 370L741 372L740 376L742 378L741 382L743 384L747 424L746 452L737 462L688 461L687 455L700 432L675 382L689 426L691 445L682 453L673 456L632 455L622 432L620 455L611 456L610 461L607 461L605 469L623 469L629 472L629 476L626 478L585 477L587 472L596 469L599 455L579 418L571 360L579 289L577 274L579 272L575 270L574 264L576 262L573 261L571 256L573 253L569 249L569 245L572 242L561 230L525 159L513 157L483 158L478 174L480 179L471 186L449 225L436 253L440 260L429 269L404 328L405 333L401 335L394 350L395 355L389 361L393 363L395 369L387 373L387 376L393 376L395 383L387 387L387 389L392 389L395 397L387 401L387 403L393 403L396 410L388 414L387 417L394 417L396 424L391 428L387 428L387 430L394 431L396 438L390 442L374 441L373 392L368 397L362 397L350 418L341 426L299 426L295 425L295 415L290 418L280 427L281 434L292 434L300 438L307 444L302 450L261 451L254 448L254 444L262 438L253 400L257 313L263 307L270 304L277 276L288 265L321 190L349 150L349 143L341 133L341 122L344 119L341 104L349 104L350 112L356 112L357 121L363 129L371 123L371 120L364 112L365 99L369 98L367 87L365 87L366 81L373 81L374 90L378 93L378 98L380 98L385 108L387 108L403 93L411 76L419 69L436 62L447 61L447 51L458 31L463 26L469 21Z","glass":"M440 61L446 61L447 79L439 97L444 98L451 84L453 88L469 92L479 92L483 98L477 104L476 128L478 140L412 139L411 119L455 120L455 106L414 106L409 105L411 100L397 103L414 73L421 68ZM601 74L608 79ZM631 78L646 96L647 103L645 105L615 109L608 96L641 98L639 95L637 96L638 94L633 89ZM612 81L619 86ZM626 90L633 95ZM492 124L502 124L505 127L505 137L503 140L491 140L489 127ZM386 171L388 173L381 196L360 203L365 179ZM574 199L590 207L592 210L576 202ZM574 202L591 213L579 207ZM575 206L592 217ZM333 239L327 245L327 242ZM331 251L328 256L323 258L324 254ZM331 262L334 264L319 271L320 267ZM285 284L280 315L273 316L279 288ZM270 335L273 342L273 350L261 405L263 353L267 337L269 341Z","ribs":"M366 82L373 83L371 87L365 87ZM341 104L349 105L347 109L341 109Z","panels":"M488 18L542 19L555 23L558 38L566 46L624 84L640 97L608 96L615 109L644 105L679 175L682 175L682 180L692 200L694 198L694 207L698 219L700 217L701 229L704 238L706 237L707 247L709 246L708 251L710 257L712 256L713 266L715 265L715 273L716 276L718 275L718 282L720 281L719 285L722 288L722 295L724 294L723 298L725 297L724 301L726 301L725 304L727 304L727 310L729 310L728 314L730 313L729 317L731 317L730 322L732 322L731 328L733 328L732 333L734 334L733 339L735 340L734 345L736 346L735 351L737 352L736 356L738 358L737 362L739 364L738 368L740 370L739 374L746 412L746 423L742 427L740 427L739 410L734 416L730 427L730 439L728 439L728 405L707 322L662 206L640 208L585 113L531 71L514 43L502 42L507 59L488 65L488 68L525 105L531 114L568 138L579 152L601 232L654 320L654 322L649 323L640 322L615 290L609 267L609 255L607 268L626 349L627 362L619 453L618 455L608 456L605 469L623 469L623 471L591 471L592 469L596 469L601 449L591 421L586 361L588 266L595 253L589 256L572 234L537 154L508 98L497 84L495 83L498 92L469 92L453 88L450 84L444 98L439 97L447 79L447 51L458 31L469 21ZM558 41L563 47L560 44L561 42L559 43ZM566 48L571 54ZM573 54L578 60ZM602 74L602 76L608 79L604 76L605 74ZM613 81L613 83L619 86L615 83L616 81ZM366 82L373 83L371 87L365 87ZM627 90L627 92L633 95ZM372 92L378 93L379 103L373 100ZM407 100L410 101L406 105L401 104ZM341 104L349 105L347 109L341 109ZM645 105L681 175ZM488 110L503 110L506 116L488 116L486 118L483 123L484 142L488 148L508 148L513 132L516 141L512 150L492 150L487 149L485 146L481 139L481 121ZM397 111L397 113L410 114L408 115L408 144L410 144L408 171L375 259L366 271L410 271L425 269L438 256L440 260L420 276L373 278L363 277L364 273L329 341L372 342L374 337L385 337L386 335L392 335L390 340L394 340L404 330L405 333L393 344L386 347L375 367L380 351L380 348L378 348L367 371L364 373L358 372L369 349L325 347L304 387L297 387L308 308L318 270L320 271L334 264L331 262L319 268L322 255L324 258L332 252L323 255L331 225L338 177L363 148L368 143L372 143L388 117L383 115L383 113ZM350 112L356 112L357 121L351 119ZM380 113L376 122L364 134L362 129L369 125ZM412 145L454 146L439 189L405 188L413 169ZM349 149L350 151L343 158ZM479 157L484 157L478 174L480 179L462 195L437 198L400 197L403 190L441 191L464 188L478 176L476 175L465 185L472 163ZM393 162L364 171L363 175L381 174L365 179L360 204L353 208L362 217L388 199L396 163ZM331 175L332 177L311 219L296 298L295 315L267 407L263 428L263 430L271 427L275 430L280 428L281 434L292 434L295 437L288 441L263 441L260 440L262 434L259 431L259 423L253 400L257 314L262 316L283 316L280 315L280 310L286 284L279 288L273 315L266 315L277 276L288 265L318 196ZM685 183L693 198ZM575 199L576 202L592 210ZM575 202L576 205L591 213ZM576 206L577 209L592 217ZM331 240L327 242L327 245L333 241ZM569 246L577 248L580 253L572 253ZM571 255L575 258L585 258L585 261L583 263L576 263L573 261ZM574 265L581 267L581 272L576 271ZM271 335L269 341L267 337L263 353L261 405L273 350ZM392 351L395 355L385 360ZM392 364L395 367L394 370L390 373L387 372L387 374L380 374L381 369L386 369ZM392 378L394 378L395 383L390 387L379 386L379 383L388 382ZM627 388L644 437L661 438L667 441L673 456L631 454L623 434ZM393 391L395 397L391 400L379 401L379 396L388 396ZM393 405L396 410L391 414L379 415L379 410L387 410ZM615 415L609 437L609 441L611 442L614 441L620 417L620 415ZM393 419L395 419L396 424L391 428L379 428L379 424L389 423ZM746 426L747 439L739 446L739 435L741 437L746 432ZM394 432L396 438L392 441L374 441L374 439L379 439L379 437L389 437Z"},{"outline":"M458 18L534 19L541 22L551 32L569 57L585 99L582 170L582 196L584 198L582 197L581 204L579 249L589 263L615 329L641 400L644 415L648 404L655 403L644 433L647 438L650 460L656 464L656 468L628 469L619 467L626 460L641 460L639 448L637 452L631 452L633 443L625 409L597 350L577 291L576 332L568 416L561 452L555 452L556 465L550 464L550 473L547 478L494 478L487 474L487 465L464 466L459 464L457 442L407 442L403 440L401 434L407 430L415 429L415 423L413 418L405 414L393 374L391 374L383 392L373 422L369 448L371 456L365 456L363 450L360 461L360 464L378 466L383 472L353 473L347 471L357 438L356 420L352 408L357 407L376 346L376 339L361 292L359 276L349 239L344 156L357 123L369 121L366 112L369 99L369 82L376 82L377 99L379 99L379 92L385 92L385 96L403 96L404 78L399 42L412 21ZM450 424L449 429L456 430L455 424Z","glass":"M486 58L489 59L499 101L502 103L502 109L439 105L431 90L498 102ZM495 58L508 102L568 88L562 103L507 109L507 101ZM349 150L348 173L344 180L345 156Z","ribs":"M369 82L376 83L371 83L369 87Z","panels":"M458 18L521 18L534 19L541 22L567 53L585 99L582 204L569 205L566 332L560 413L554 452L551 452L552 444L550 440L541 434L543 444L503 444L509 430L507 428L494 440L492 453L489 453L450 207L430 206L412 131L419 228L450 326L443 325L424 275L423 250L413 264L389 350L365 413L363 453L360 464L373 464L375 466L351 466L350 461L357 438L356 423L360 436L362 433L362 420L359 409L356 407L376 346L376 339L361 292L359 276L349 239L346 176L348 173L350 151L353 151L355 148L355 141L348 146L357 123L369 121L379 100L379 92L385 92L385 96L403 96L404 78L399 42L412 21ZM483 33L486 59L498 102L431 91L439 105L499 108L510 215L522 438L519 332L511 206L501 115L502 103L499 101ZM490 33L492 50L507 101L511 141L523 321L526 436L525 342L520 239L509 108L562 103L568 88L508 102ZM369 82L376 83L371 83L369 87ZM391 98L376 151L378 205L376 293L382 327L404 267L386 263L384 258L389 256L393 259L408 259L415 251L406 226L402 184L392 183L388 179L390 175L401 178L401 173L399 176L394 174L393 171L398 151L397 136L402 98ZM346 151L348 153L344 159ZM579 249L589 263L629 369L587 263L579 252ZM409 326L418 326L418 331L424 331L425 333L445 333L446 337L418 338L418 359L416 358L411 338L407 338L408 363L397 362L406 331L409 331ZM438 350L447 350L448 354L436 354L435 352ZM430 363L449 363L449 368L436 368L435 366L434 368L430 368ZM629 370L633 380ZM430 377L451 377L451 382L436 382L435 380L434 382L430 382ZM430 391L452 391L453 396L436 396L435 394L434 396L430 396ZM619 394L622 395L626 403L630 421ZM379 402L380 404L374 419ZM430 405L454 405L455 414L454 410L436 410L435 408L434 410L430 410ZM643 413L644 429ZM455 416L459 445L465 450L470 466L458 463L456 438L437 439L436 437L429 437L430 433L456 433L456 431L432 432L432 424L430 424L430 419L455 419ZM415 418L420 421L427 421L427 432L409 431L415 429ZM450 424L449 429L456 430L455 424ZM644 433L647 438L650 460L653 462L626 461L641 460L638 447L644 446ZM502 446L503 454L543 453L545 447L549 461L497 462ZM554 454L556 465L551 465Z"}][ix]
  const d=side?.5:1,cx=500
  const path='<g data-sl-hull="hyun" data-bow="up"'+(side?' transform="translate(250 0) scale(.5)"':'')+'>'+
   svgPath(plan.outline,'sa-shell')+svgPath(plan.panels,'sa-panels')+svgPath(plan.ribs,'sa-ribs')+svgPath(plan.glass,'sa-glass')+'</g>'
  const p=plan.outline.match(/\d+ \d+/g).map(s=>s.split(' ').map(Number))
  const xs=p.map(([x])=>cx+(x-cx)*d),ys=p.map(([,y])=>y*d),left=Math.min(...xs),top=Math.min(...ys)
  return hyunPlans[ix]={path,outline:plan.outline,width:Math.max(...xs)-left,height:Math.max(...ys)-top,left,top}
 }
 function hyunShape(side,uid){
  const d=hyunPlan(side)
  return '<defs><clipPath id="'+uid+'"><path d="'+d.outline+'"'+(side?' transform="translate(250 0) scale(.5)"':'')+'/></clipPath></defs>'+d.path
 }
 const vertical=model=>isHyun(model)||['syulen','syulenpyamexec'].includes(model?.base||model?.ship?.base||model?.ship?.id||model?.id);
 const tailPlans=[];
 // Original radial engineering sketch. XYZ = right, near, up. Do not turn the nose sideways.
 // Shape anchors are a visual estimate, not loadout, collision, or navigation data.
 function syulenBody(flight=false){
  const faces=[],tau=Math.PI*2;
  const facet=(points,ink=0)=>faces.push({points,ink});
  const loft=(rows,ink=0,cap=0)=>{
   const n=rows[0].length;
   for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
    const k=(j+1)%n;
    facet([rows[i-1][j],rows[i-1][k],rows[i][k],rows[i][j]],typeof ink==='function'?ink(i,j):ink)
   }
   if(cap>=0){facet(rows[0],cap);facet(rows[rows.length-1],cap)}
  };
  const z0=flight?4.4:0;
  const radial=(a,r,u,z)=>[r*Math.sin(a)+u*Math.cos(a),r*Math.cos(a)-u*Math.sin(a),z];
  const core=(rings,skin=0,n=12)=>loft(rings.map(([z,r,d=0])=>Array.from({length:n},(_,j)=>{
   const a=tau*j/n;
   return radial(a,r*(1+d*Math.cos(a*3)),0,z+z0)
  })),skin);
  // A squat triangular pressure vessel, rounded entry base and interrupted shoulder plates.
  core([[.54,1.82],[1.52,2.36],[3.04,2.69],[6.82,3.03,.055],[9.75,3.17,.028],
   [12.48,3.13,-.035],[14.93,2.53,-.066],[16.76,1.52]],(i,j)=>i===1||i===4&&j%4===2?1:0);
  core([[.53,1.87],[.91,2.14]],1,9);
  core([[2.48,2.71],[3.01,2.85],[3.31,2.65]],0,9);
  core([[15.2,2.37],[16.57,1.69],[17.28,1.16]],1,9);
  // Six-facet glazed prow tucked inside three hood ribs, with a separate roof cap.
  core([[16.43,1.8],[17.87,2.02],[19.35,1.13],[19.82,.69]],(i,j)=>i===3?0:j%4===0?1:2);
  core([[19.37,1.13],[19.87,.79],[20,.53]],1,9);
  for(let i=0;i<3;i++){
   const alpha=tau*i/3;
   const local=(a=alpha)=>(r,u,z)=>radial(a,r,u,z+z0);
   const P=local(),Q=local(alpha+Math.PI/3);
   // Closed chevron cross-section with a separate edge and recessed belly.
   const limb=(p,seq,ink,cap=0)=>loft(seq.map(([r,z,w,h,u=0])=>[
     p(r,u-w*.8,z+h*.46),p(r,u,z+h*.93),p(r,u+w*.8,z+h*.46),
     p(r,u+w,z-h*.25),p(r,u+w*.58,z-h),p(r,u-w*.58,z-h),p(r,u-w,z-h*.25)
    ]),ink,cap);
   const plate=(p,seq,ink)=>loft(seq.map(([r,z,w,h,u=0])=>[
    p(r+h*.4,u-w,z),p(r+h,u,z),p(r+h*.4,u+w,z),
    p(r-h*.64,u+w*.87,z),p(r-h,u-w*.87,z)
   ]),ink);
   const quad=(p,vs,ink)=>facet(vs.map(v=>p(...v)),ink);
   // Blunt swept wing shields. The leading edge folds down onto a small toe, not a spike.

   const wing=flight?[[2.9,8.25,1.36,1],[4.2,6.89,1.98,1.42],[7.22,5.49,2.33,1.59],[10.04,3.77,1.62,1.51],[14.66,1.83,.99,1.11],[15.54,1.64,.86,.86]]:
     [[2.82,14.97,1.17,.74],[3.94,14.05,1.82,1.21],[6.15,10.89,2.23,1.67],[7.74,8.15,1.69,1.52],[11.23,3.8,.86,.92],[11.73,3.19,.71,.79]];
   limb(P,wing,(k,j)=>j===0||j===1?1:0);
   // Trapezoidal wing mantle and a dark lip under each side.
   const shell=flight?[[3.15,9.67,1.1,.33],[5.25,8.37,1.65,.33],[7.22,7.22,1.98,.32],[10.04,5.39,1.39,.31],[14.91,2.83,.84,.21]]:
    [[2.86,16.54,.97,.33],[4.58,14.68,1.61,.42],[6.18,12.57,2.03,.42],[7.8,9.75,1.49,.32],[11.51,4.63,.78,.23]];
   limb(P,shell,(k,j)=>j===0||j===1?1:0,1);
   // Fit each illuminated channel to its own curved lower shell.
   const lamps=(p,seq,widths)=>{
    const edge=(j,d)=>{const [r,z,w,h]=seq[j];return [r,d*w*widths[j],z-h-.034]};
    for(let j=1;j<seq.length;j++)quad(p,[edge(j-1,1),edge(j-1,-1),edge(j,-1),edge(j,1)],3)
   };
   lamps(P,wing,[.02,.06,.28,.065,.23,.04]);
   // Four shallow inspection covers in the broad central plate.
   for(const [k,t,u] of [[0,.57,0],[1,.46,-.57],[1,.46,.57],[2,.27,0]]){
    const pts=[];
    for(let j=0;j<6;j++){
     const a=j*tau/6,w=t+.085*Math.cos(a),v=u+.15*Math.sin(a);
     const [r,z,b,h]=shell[k].map((m,r)=>m+(shell[k+1][r]-m)*w);
     pts.push([r,v,z+h*(.96-.58*Math.abs(v)/b)+.045])
    }
    quad(P,pts,0)
   }
   // Three outriggers and paired cargo frames interleave with the primary wings.
   const b=flight?1.17:1;
   const stub=[[1.77,6.1,1.48,.85],[3.18,5.58,1.58,1.34],[4.19*b,4,1.36,1.29],[6.92*b,1.48,.81,.86],[7.62*b,1.04,.68,.49]];
   limb(Q,stub,(k,j)=>j===0||j===1||k===4?1:0,1);
   lamps(Q,stub,[.06,.09,.32,.28,.02]);
   for(const d of [-1,1]){
    const M=(r,u,z)=>Q(r,d*u,z);
    // Split triangular shoulder scales, negative space under the large outer fins.
    plate(M,[[2.94,11,.48,.29,.65],[4.17,13.6,1.16,.54,1.22],[4.81,16.98,1.29,.52,1.38],[4.97,18.41,.62,.24,2.25]],
     (k,j)=>j<2&&k>1?1:0);
    quad(M,[[4.4,.07,13.59],[5.16,.11,16.88],[5.2,.23,16.97],[4.5,.27,13.52]],3);
    // Two separated nacelle vents per shoulder with angled internal fins.
    plate(M,[[3.04,9.3,.42,.25,1.85],[4.92,12.36,.58,.46,2.51],[5.33,16.76,.49,.42,2.87],[5.16,17.45,.41,.37,2.74]],0);
    for(let k=0;k<4;k++){
     const z=12.38+k*.78,r=5.39+k*.07,u=2.55+.052*k;
     quad(M,[[r,u-.33,z],[r,u+.34,z+.29],[r,u+.34,z+.42],[r,u-.33,z+.13]],1)
    }
    // Each outboard hinge has a splayed cheek and an open diamond above the primary spar.
    const N=(r,u,z)=>P(r,d*u,z);
    limb(N,[[2.41,9.8,.56,.71,1.8],[4.28,8.72,.58,.93,1.93],[5.88,8.34,.44,.63,1.26]],0);
    plate(N,[[2.51,12.76,.17,.13,.9],[2.21,16.12,.28,.28,.72],[1.94,17.49,.23,.29,.52],[1.12,19.46,.16,.15,.24]],1);
    // Faceted cowl around the six storage slots, two on each branch.
    limb(M,[[2.6,9.66,.67,.57,.8],[3.91,9.7,.94,.56,.97],[5.58,9.05,1.27,.44,1.29],[6.19,8.59,.77,.21,1.82]],
     (k,j)=>j<2?1:0);
   }
   // Two recessed pallet pockets, not six extra fins.
   for(const z of [6.29,7.76]){
    plate(Q,[[3.15,z-.66,.71,.51],[3.31,z+.62,.71,.55]],0);
    quad(Q,[[3.93,.57,z-.49],[3.94,.57,z+.53],[3.94,-.57,z+.53],[3.93,-.57,z-.49]],1);
    quad(Q,[[3.97,.57,z+.46],[3.98,.57,z+.56],[3.98,-.57,z+.56],[3.97,-.57,z+.46]],3)
   }
   // Nose armour and slim center hardpoint. Luminous edges remain below the glass.
   plate(Q,[[3.19,10.21,.54,.29],[3.78,11.73,.72,.34],[3.83,13.16,.16,.25]],1);
   plate(Q,[[3.54,11.16,.21,.08],[3.67,14.57,.11,.15],[3.71,15.63,.084,.094]],0);
   // A discrete hinge, thin shock strut and small articulated pad at each of the three contact points.
   if(!flight){
    plate(P,[[11.69,2.32,.59,.53],[11.64,3.68,.59,.51],[11.15,4.41,.31,.26]],0);
    plate(P,[[11.83,.27,.42,.18],[12.02,1.4,.38,.24],[11.97,2.89,.42,.27]],1);
    limb(P,[[10.56,.16,.33,.13],[11.52,.29,.62,.29],[12.13,.17,.39,.17]],0);

   }
  }
  // Independent radial arms change sweep in flight. The cabin itself keeps its full scale.
  if(flight){
   const points=faces.flatMap(q=>q.points),zMin=Math.min(...points.map(p=>p[2]));
   for(const p of new Set(points))p[2]=.54+(p[2]-zMin)*25/(20+z0-zMin);
  }
  return {faces}
 }
 function syulenPlan(side){
  const ix=Number(!!side);
  if(tailPlans[ix])return tailPlans[ix];
  const geometry=syulenBody(),a=side?.46:.095,b=side?.1:.21;
  const project=([x,y,z])=>{
   const depth=y*Math.cos(a)+x*Math.sin(a);
   return [x*Math.cos(a)-y*Math.sin(a),depth*Math.sin(b)-(z-10)*Math.cos(b),depth*Math.cos(b)+(z-10)*Math.sin(b)]
  };
  const plan=planFromMesh({faces:geometry.faces.map(f=>({ink:f.ink,points:f.points.map(project)}))});
  const d=side?.5:1,cx=500;
  const path='<g data-sl-hull="syulen" data-bow="up"'+(side?' transform="translate(250 0) scale(.5)"':'')+'>'+
   svgPath(plan.outline,'sa-shell')+svgPath(plan.panels,'sa-panels')+svgPath(plan.ribs,'sa-ribs')+svgPath(plan.glass,'sa-glass')+'</g>';
  const p=plan.outline.match(/\d+ \d+/g).map(s=>s.split(' ').map(Number));
  const xs=p.map(([x])=>cx+(x-cx)*d),ys=p.map(([,y])=>y*d);
  const left=Math.min(...xs),top=Math.min(...ys);
  return tailPlans[ix]={path,outline:plan.outline,width:Math.max(...xs)-left,height:Math.max(...ys)-top,left,top}
 }
 function syulenShape(side,uid){
  const d=syulenPlan(side);
  return '<defs><clipPath id="'+uid+'"><path d="'+d.outline+'"'+(side?' transform="translate(250 0) scale(.5)"':'')+'/></clipPath></defs>'+d.path
 }
 // The same hull, frame and physical station are shared by the map, gun plot
 // and captain's shield view. A small window must never squash the beam.
 function frameFor(model,side=false,guard=false){
  if(isHyun(model))return hyunPlan(side);
  if(vertical(model))return syulenPlan(side);
  const surveyed=typeof CommandTourSpec==='undefined'?null:CommandTourSpec.resolve(model?.base||model?.ship||model);
  const chart=typeof SLDeckPlans==='undefined'?null:SLDeckPlans.chartFor?.(model);
  // The armoury retains its deck anchors. Command and gunner guards use
  // the tour hull with the tour's own mounting positions.
  const h=!guard&&surveyed?.style==='caterpillar'?(chart||surveyed):(surveyed||chart);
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
  if(vertical(model)){
   const [fore,lateral]=mount?.pos||[50,50],z=side?120:240;
   return [500+((lateral-50)/50)*z*.87,z+(fore/50-1)*z*.96]
  }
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
 // The compiled arrival films supply the same geometry as the dealer stands.
 // Only build a plan on the first visit to that hull. No DOM, GPU or animation
 // work is needed to keep the route, equipment or shield values up to date.
 const dealerIds=new Map([
  ['cutlassblack','cutlass'],['hulla','hulla'],['mole','mole'],
  ['argomolecarbonedition','mole'],['argomoletalusedition','mole']
 ]);
 const guardPlans=new Map();
 let makeDealer;
 function bindDealer(make){
  if(typeof make==='function'&&make!==makeDealer){makeDealer=make;guardPlans.clear()}
 }
 function planFromMesh({faces}){
  // Orthographic depth buffer in the existing bow-left 1000 x 480 frame.
  // A uniform scale preserves the beam and leaves room for the shield arcs.
  const w=250,h=120,depth=new Float32Array(w*h).fill(-Infinity),material=new Uint8Array(w*h);
  let lo=Infinity,hi=-Infinity,half=0;
  for(const face of faces)for(const [x,y] of face.points){
   lo=Math.min(lo,x);hi=Math.max(hi,x);half=Math.max(half,Math.abs(y))
  }
  if(!(hi>lo&&half>0))return null;
  const scale=Math.min((w-3)/(hi-lo),(h-3)/(2*half));
  const point=([x,y,z])=>[(w-1)/2+(x-(hi+lo)/2)*scale,(h-1)/2+y*scale,z];
  for(const face of faces){
   const pts=face.points.map(point),[x0,y0,z0]=pts[0];
   for(let i=2;i<pts.length;i++){
    const [x1,y1,z1]=pts[i-1],[x2,y2,z2]=pts[i];
    const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0,det=ax*by-bx*ay;
    if(Math.abs(det)<1e-7)continue;
    const l=Math.ceil(Math.min(x0,x1,x2)),r=Math.max(x0,x1,x2);
    const top=Math.ceil(Math.min(y0,y1,y2)),bottom=Math.max(y0,y1,y2);
    for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
     const a=((x-x0)*by-(y-y0)*bx)/det,b=((y-y0)*ax-(x-x0)*ay)/det;
     if(a< -1e-6||b< -1e-6||a+b>1.000001)continue;
     const n=y*w+x,z=z0+a*(z1-z0)+b*(z2-z0);
     if(z>=depth[n]){
      depth[n]=z;
      // The dealer's glass, frame and trim are separate materials. Keep
      // trim lines visible even where two steel panels touch.
      material[n]=face.ink===2?4:face.ink===0?1:face.ink===3||face.ink===6?10:2
     }
    }
   }
  }
  // Trace only the visible hull, panel and glass boundaries. Winding keeps
  // the gaps between engines and cargo racks open in the scanning mask.
  function contours(mask){
   const edges=new Map(),step=w+1;
   function link(a,b){if(!edges.has(a))edges.set(a,[]);edges.get(a).push(b)}
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const n=y*w+x,k=y*step+x;
    if(!(material[n]&mask))continue;
    if(!(material[n-w]&mask))link(k,k+1);
    if(!(material[n+1]&mask))link(k+1,k+1+step);
    if(!(material[n+w]&mask))link(k+1+step,k+step);
    if(!(material[n-1]&mask))link(k+step,k)
   }
   let d='';
   while(edges.size){
    const start=edges.keys().next().value,path=[];
    let k=start;
    do{
     path.push([k%step,Math.floor(k/step)]);
     const next=edges.get(k),end=next.pop();
     if(!next.length)edges.delete(k);
     k=end
    }while(k!==start);
    if(path.length<8)continue;
    // Reduce sub-pixel staircase steps before emitting the vector path.
    path.push(path[0]);
    function simplify(i,j){
     const [x,y]=path[i],dx=path[j][0]-x,dy=path[j][1]-y,len=dx*dx+dy*dy;
     let best=.75*.75,split=-1;
     for(let m=i+1;m<j;m++){
      const u=path[m][0]-x,v=path[m][1]-y,t=len?Math.max(0,Math.min(1,(u*dx+v*dy)/len)):0;
      const dist=(u-t*dx)**2+(v-t*dy)**2;
      if(dist>best){best=dist;split=m}
     }
     if(split>0){simplify(i,split);simplify(split,j)}
     else d+=(i?'L':'M')+(4*x)+' '+(4*y)
    }
    simplify(0,path.length-1);d+='Z'
   }
   return d
  }
  return {outline:contours(7),panels:contours(2),glass:contours(4),ribs:contours(8),mid:(lo+hi)/2,scale:4*scale}
 }
 function dealerPlan(model){
  const id=dealerIds.get(model.base);
  if(!id||!makeDealer)return null;
  if(!guardPlans.has(id))guardPlans.set(id,planFromMesh(makeDealer(id)));
  return guardPlans.get(id)
 }
 function guardProject(model,mount){
  const plan=dealerPlan(model);
  if(!plan?.outline)return project(model,mount,false,frameFor(model,false,true));
  // Stock mounts use percentages. Dealer meshes use lengths centred on
  // the ship, positive Y to port. Apply exactly the same fit as the hull.
  const [longitudinal,lateral]=mount.pos;
  return [500+(longitudinal/100-.5-plan.mid)*plan.scale,240+(.5-lateral/100)*plan.scale]
 }
 function guardShape(model,uid){
  if(model.base==='caterpillar'){
   const frame=frameFor(model,false,true);
   return frame?surveyedShape(frame,false,uid):''
  }
  const plan=dealerPlan(model);
  if(!plan?.outline)return '';
  return '<defs><clipPath id="'+uid+'"><path d="'+plan.outline+'"/></clipPath></defs>'+
   svgPath(plan.outline,'sa-shell')+'<g clip-path="url(#'+uid+')">'+
   svgPath(plan.panels,'sa-panels')+(plan.ribs?svgPath(plan.ribs,'sa-ribs'):'')+
   (plan.glass?svgPath(plan.glass,'sa-glass'):'')+'</g>'
 }
 function shape(model,side,uid){
  if(isHyun(model))return hyunShape(side,uid);
  if(vertical(model))return syulenShape(side,uid);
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
   const upright=vertical(m);
   const label=upright?(side?local('斜侧','PROFILE'):local('立面','UPRIGHT')):side?local('纵剖','PROFILE'):local('装甲俯视','PLAN');
   const hint=upright?(side?local('斜侧视图　/　PROFILE','THREE-QUARTER VIEW'):local('垂直停放　/　UPRIGHT','LANDING STANCE')):side?local('纵向剖面　/　PROFILE','SIDE PROFILE'):local('装甲俯视　/　TOP','TOP VIEW');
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
    '<text x="'+(width-8)+'" y="'+anchor+'" text-anchor="end">'+(upright?(small?local('△ 艏','△ BOW'):local('△  舰艏     /    支脚  ▽','△  BOW     /     FEET  ▽')):small?local('◁ 艏','◁ FORE'):local('◁  舰艏     /    舰艉  ▷','◁  FORE      /     AFT  ▷'))+'</text></g>';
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
 // Scale the measured plan once for compact engineering and directory views.
 // For Origin the outer rim is one fair curve, without individual plate lines.
 function compactHull(model){
  if(isHyun(model))return hyunPlan(false).outline;
  if(vertical(model))return syulenPlan(false).outline;
  if(!['600iexplorer','600itouring','starfarer','starfarergemini','asgard','400i'].includes(model?.base))return '';
  const f=frameFor(model);
  if(!f?.h)return '';
  const {h,X,Y}=f,fmt=v=>Math.round(v*100)/100;
  if(h.family!=='600i')return h.parts.map(p=>'M'+p.map(([x,y])=>fmt(X(x))+' '+fmt(Y(y))).join('L')+'Z').join('');
  const widths=x=>h.parts.reduce((best,p)=>{
   for(let i=0;i<p.length;i++){
    const [a,u]=p[i],[b,v]=p[(i+1)%p.length];
    if(x>=Math.min(a,b)&&x<=Math.max(a,b))best=Math.max(best,b===a?Math.max(u,v):u+(v-u)*(x-a)/(b-a))
   }
   return best
  },0);
  const edge=[.72,2.5,5.4,10,16,23,31,39,47,54,59.5,65,70,75,79,82,86,89,90.35].map(x=>[x,widths(x)]);
  const rim=[[0,0],...edge,[h.length,0],...edge.slice().reverse().map(([x,y])=>[x,-y])].map(([x,y])=>[X(x),Y(y)]);
  const pts=v=>v.map(fmt).join(' ');
  let d='M'+pts(rim[0]);
  for(let i=0;i<rim.length;i++){
   const p=rim[(i+rim.length-1)%rim.length],a=rim[i],b=rim[(i+1)%rim.length],q=rim[(i+2)%rim.length];
   d+='C'+pts(a.map((t,j)=>t+(b[j]-p[j])/6))+' '+pts(b.map((t,j)=>t-(q[j]-a[j])/6))+' '+pts(b)
  }
  return d+'Z'
 }
 return {paint,shape,project,guardShape,guardProject,bindDealer,vertical,syulenBody,hyunBody,compactHull}
})();
