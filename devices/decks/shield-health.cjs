'use strict';
// Health is telemetry, independent of the shield power switch. We decorate only
// our own 96-unit keycap; the y=71..96 vendor label and power flag stay clear.
const {resolve}=require('./brand-list.cjs');

// Keep the small hardware package independent of brand-art.cjs. Its accent
// palette is checked in test-shield-health.cjs. The two light skins use the
// corresponding lighter surface on the dark meter track for legibility.
const colors=Object.freeze({
 default:'#86ECE1',rsi:'#6EDBEE',drak:'#FFC251',orig:'#EAF4F7',aegs:'#ADCEFD',
 anvl:'#8FE4A4',crus:'#E6EEF5',misc:'#D0F3AC',argo:'#FFB568',gama:'#D7ABFF',
 cnou:'#DCE490',mrai:'#96E1CD',banu:'#F7CF96',espr:'#F9B3DA',grin:'#FFD16C',
 krig:'#B4E7FF',tmbl:'#F1C397',xnaa:'#83FCE7',grey:'#FF9B7E',vncl:'#FF8C70'
});
const known=v=>Number.isInteger(v)&&v>=0&&v<=100;
const rim='#06151E',empty='#435660',red='#FF524E',amber='#FFAD39';
function strokes(brandId,health) {
 const primary=colors[resolve(brandId)];
 const faces=Array.isArray(health?.faces)&&health.faces.length===4?health.faces:[];
 const lines=[];
 // Shared geometry avoids interpreting a lone total as quadrant strengths.
 function meter(value,x,y,length,vertical,aggregate=false){
  if(!known(value)) return;
  const tint=value<25?red:value<50?amber:primary;
  function line(u,v,a,b,width,ink){
   lines.push(vertical?[x+v,y+u,x+b,y+a,width,ink]:[x+u,y+v,x+a,y+b,width,ink]);
  }
  const half=length/2, slim=y>60;
  line(-half,0,half,0,slim?5.2:6,rim);
  line(-half,0,half,0,slim?2.7:3.3,empty);
  if(aggregate) {
   // The single, wider meter has two stops and fills from the left.
   for(const end of [-half-3,half+3]){
    line(end,-2.25,end,2.25,3.1,rim);
    line(end,-2.25,end,2.25,1.35,'#C2D4DD');
   }
  }
  if(value===0){
   // A red cross denotes a depleted face, never an unreported one.
   const h=slim?1.65:2.65;
   line(-3.5,-h,3.5,h,2.05,red);
   line(-3.5,h,3.5,-h,2.05,red);
  } else {
   const size=length*value/100,from=aggregate?-half:-size/2;
   line(from,0,from+size,0,slim?2.8:3.45,tint);
  }
 }
 if(faces.some(known)){
  // Input is already normalized clockwise by the host, not protocol order.
  meter(faces[0],48,5,48,false);
  meter(faces[1],91,30,34,true);
  meter(faces[2],48,68.15,48,false);
  meter(faces[3],5,30,34,true);
 } else meter(health?.total,48,5,68,false,true);
 return lines;
}
function svg(brandId,health){
 const parts=strokes(brandId,health);
 if(!parts.length)return '';
 return '<g fill="none" stroke-linecap="round">'+parts.map(([x,y,a,b,w,color])=>
  '<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+color+'" stroke-width="'+w+'"/>'
 ).join('')+'</g>';
}

module.exports={svg,strokes};
