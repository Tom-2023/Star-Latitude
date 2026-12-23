// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Local solar time for named areas, based on VerseTime body rotation and
// coordinates. Terrain shadow, weather and dynamic lights are not available.
function solarKey(name){
 const n=String(name||'').normalize('NFKC').toLowerCase().replace(/[\s._‐–—-]/g,'');
 if(/^(?:nyx|尼克斯)(?:1|i|一)(?:号星|星|号|号行星|行星)?$/.test(n))return 'nyxi';
 return n.replace(/[^a-z0-9]/g,'');
}
function solarReading(table,label,bodyName,now=Date.now()){
 const key=solarKey;
 const mod=(v,n)=>(v%n+n)%n,deg=n=>n*180/Math.PI,rad=n=>n*Math.PI/180;
 const {bodies,places}=table,rows=places[key(label)]||[],bk=key(bodyName);
 const select=rows.filter(p=>p.body===bk);
 const p=select.length===1?select[0]:rows.length===1&&(!bodies[bk]?.rate||rows[0].body===bk)?rows[0]:null;
 const b=bodies[p?.body||key(label)]||bodies[bk],star=bodies[b?.star];
 if(!b?.rate||!star||!Number.isFinite(Number(now)))return {timeBasis:'unknown'};
 const [px,py,pz]=p?.coordinates||[1,0,0];
 const lon=deg(Math.atan2(py,px));
 const [x,y,z]=star.coordinates.map((n,i)=>n-b.coordinates[i]);
 const [w,i,j,k]=b.quaternion;
 const u=(1-2*j*j-2*k*k)*x+(2*i*j-2*k*w)*y+(2*i*k+2*j*w)*z;
 const v=(2*i*j+2*k*w)*x+(1-2*i*i-2*k*k)*y+(2*j*k-2*i*w)*z;
 const r=(2*i*k-2*j*w)*x+(2*j*k+2*i*w)*y+(1-2*i*i-2*j*j)*z;
 const ref=deg(Math.atan2(v,u))-(b.frame==='bodyXYZ'?0:90);
 const turns=(now-Date.UTC(2020,0,1))/(b.rate*3600000);
 const hour=mod(180+mod(turns,1)*360+b.correction+lon-ref,360);
 const seconds=Math.floor(hour*240);
 const fmt=n=>String(n).padStart(2,'0');
 const time=fmt(Math.floor(seconds/3600))+':'+fmt(Math.floor(seconds%3600/60));
 const out={time,seconds,rate:b.rate,timeBasis:p?'local':'reference'};
 if(!p||/Station|Orbital|Gateway|CommArray|Lagrange|Asteroid|Jump Point|Space/i.test(p.type||''))return out;
 const radius=Math.hypot(px,py,pz);
 if(!radius||radius>b.radius*1.12)return out;
 const latitude=Math.atan2(pz,Math.hypot(px,py)),dec=Math.atan2(r,Math.hypot(u,v));
 const lim=-Math.tan(latitude)*Math.tan(dec);
 if(lim>=1||lim<=-1){out.phase=lim>=1?'polarNight':'polarDay';return out}
 const diameter=deg(Math.asin(Math.min(1,star.radius/Math.hypot(u,v,r))));
 const elevation=deg(Math.acos(Math.min(1,b.radius/radius)));
 const half=deg(Math.acos(lim))+diameter+elevation;
 const fromNoon=Math.abs(hour-180);
 const morning=hour<180;
 out.phase=Math.abs(fromNoon-half)<=Math.max(.55,diameter)?(morning?'sunrise':'sunset'):
   fromNoon>half+6?'night':fromNoon>half?(morning?'dawn':'dusk'):
   fromNoon<3?'noon':morning?'morning':fromNoon>half-22?'evening':'afternoon';
 return out;
}
if(typeof module!=='undefined')module.exports={solarReading,solarKey};
