// Star Latitude · Pilot 04b · adapted for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// Star Latitude. Interface retained to allow direct use by the upstream canvas renderer.
const Meridian=(()=>{
 function emblem(g,x,y,r,col,open=1){
  g.save();g.translate(x,y);g.globalAlpha*=Math.max(0,Math.min(1,open));g.scale(r/46,r/46);
  g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.arc(0,0,35,0,Math.PI*2);g.stroke();
  g.beginPath();g.moveTo(-35,0);g.lineTo(35,0);g.moveTo(-25,-22);g.quadraticCurveTo(0,-10,25,-22);g.moveTo(-25,22);g.quadraticCurveTo(0,10,25,22);g.stroke()
  g.beginPath();g.ellipse(0,0,45,15,-.56,0,2*Math.PI);g.stroke()
  g.fillStyle='#f4f8ee';g.fill(new Path2D('M10 -38L11 -15L28 -6L8 -2L0 20L-1 -1L-20 -10L2 -16Z'))
  g.fillStyle='#ff9d62';g.beginPath();g.arc(-32,25,6,0,Math.PI*2);g.fill();g.restore()
 }
 function word(g,x,y,h,col,open=1){
   g.save();g.globalAlpha*=Math.max(0,Math.min(1,open));g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font='600 '+h+'px B, sans-serif'
   g.fillText('STAR LATITUDE',x,y,h*9);g.restore()
 }
 return Object.freeze({emblem,word})
})();
