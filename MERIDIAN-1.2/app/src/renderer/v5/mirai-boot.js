// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Original hexagonal display shutter. The transparent parts really expose the running
// instruments, including the live clock and map. There is no captured cockpit texture.
const MiraiBoot=(()=>{
 const duration=4580,clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>clamp(n)**2*(3-2*clamp(n));
 const pal=(a,b,p)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*p)).join(',')+')';
 function make(parent){
  const canvas=document.createElement('canvas');canvas.className='mx-glass';canvas.setAttribute('aria-hidden','true');
  parent.append(canvas);
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx){canvas.remove();return null}
  let frame=0,started=0,scale=1,width=0,height=0,ratio=0,cells=[],radius=0,still=false;
  const dark=[3,9,21],ice=[81,190,222],night=[21,30,72],edge=[128,228,252];
  const solid='#151e48';
  const form=Array.from({length:48},(_,i)=>i<8?pal(dark,ice,ease(i/7)):pal(ice,night,ease((i-7)/40)));
  const flare=Array.from({length:28},(_,i)=>pal(night,edge,ease(i/27)));
  const path=new Path2D('M1 0L.5 .866025L-.5 .866025L-1 0L-.5 -.866025L.5 -.866025Z');
  function size(){
   const w=parent.clientWidth,h=parent.clientHeight;if(!w||!h)return false;
   const d=Math.min(2.25,window.devicePixelRatio||1,2180/Math.max(w,h));
   if(width===w&&height===h&&ratio===d)return true;
   width=w;height=h;ratio=d;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
   const r=radius=Math.max(6.5,Math.min(w,h)/31,Math.max(w,h)/78);
   const stride=Math.sqrt(3)*r,limit=Math.hypot(w/2,h/2),cols=Math.ceil(w/(3*r))+1,rows=Math.ceil(h/(2*stride))+1;
   cells=[];still=false;
   for(let col=-cols;col<=cols;col++)for(let row=-rows;row<=rows;row++){
    const x=col*r*1.5,y=(row+(col&1)*.5)*stride;
    if(Math.abs(x)>w/2+1.2*r||Math.abs(y)>h/2+1.2*r)continue;
    const dist=Math.hypot(x,y),radial=dist/limit;
    const rand=Math.sin(col*35.167+row*86.91)*37615.3412,seed=rand-Math.floor(rand);
    const warp=Math.abs(x)/(w*.5)/(1+.26*(y/h)**2*4);
    const band=warp<.29?0:warp<.61?1:2;
    const start=18+band*200+radial*87+seed*92;
    const out=3480+Math.pow(radial,.92)*775+seed*133;
    const a=Math.atan2(y,x)+(seed-.5)*.26;
    cells.push({x:x+w/2,y:y+h/2,ux:Math.cos(a),uy:Math.sin(a),start,out,seed});
   }
   return true
  }
  function draw(t){
   if(!size())return;
   if(t>=920&&t<3480&&still)return;
   still=t>=950&&t<3480;
   ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
   const r=radius;
   if(t>=920&&t<3480){ctx.fillStyle=solid;ctx.fillRect(0,0,canvas.width,canvas.height);return}
   if(t<920){ctx.fillStyle='#040914';ctx.fillRect(0,0,canvas.width,canvas.height)}
   for(const cell of cells){
    const {x,y,ux,uy,start,out,seed}=cell;
    if(t<start)continue;
    const enter=t-start,exit=t-out;if(exit>=184)continue;
    let q=1,dx=0,fill=solid,angle=0;
    if(enter<310){
     const f=1-ease(enter/138);
     q=(1-f)*.955+.045;dx=r*f*(1.35+seed);angle=f*(seed-.5)*1.4;
     fill=form[Math.floor(enter/310*47)];
    }
    if(exit>0){
     const f=ease(exit/184),b=Math.sin(Math.PI*exit/184);
     dx=r*f*(2.1+seed*1.55);angle=f*(seed-.5)*1.6;q=1-f;
     fill=flare[Math.floor(27*b*(.48+.52*seed))];
    }
    const scale=(r+.31)*q*ratio,c=Math.cos(angle)*scale,s=Math.sin(angle)*scale;
    ctx.setTransform(c,s,-s,c,(x+ux*dx)*ratio,(y+uy*dx)*ratio);
    ctx.fillStyle=fill;ctx.fill(path);
    if((enter<192||exit>0)&&q>.26){ctx.lineWidth=.045/q;ctx.strokeStyle='rgba(180,237,255,.42)';ctx.stroke(path)}
   }
   ctx.resetTransform();
  }
  const stop=()=>{cancelAnimationFrame(frame);frame=0;canvas.hidden=true;still=false;cells=[];width=height=0;canvas.width=canvas.height=1};
  function step(now){
   const t=Math.max(0,now-started)*scale;
   if(parent.hidden||t>=duration){stop();return}
   draw(t);frame=requestAnimationFrame(step);
  }
  function start(now,ms=duration){stop();scale=duration/Math.max(1,ms);canvas.hidden=false;started=now;step(now)}
  function seek(now,elapsed){if(canvas.hidden)return;cancelAnimationFrame(frame);started=now-elapsed;step(now)}
  return {start,stop,seek}
 }
 return {make,duration};
})();
