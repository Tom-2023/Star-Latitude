// Star Latitude · local aerodrome plates. Original vertical profiles and perspective
// layers. The subject images are directional illustrations, NOT landing charts.
'use strict';
const PortScenes=(()=>{
 const sites={
  Orison:['orison','奥古斯特·顿洛空港','August Dunlow Spaceport','CRUSADER','sky','#dbab9e',.32,.5],
  Area18:['area18','莱克纪念太空港','Riker Memorial Spaceport','ARCCORP','city','#d4867b',.445,.52],
  Lorville:['teasa','泰莎太空港','Teasa Spaceport','HURSTON','industrial','#ffc477'],
  'New Babbage':['nbis','新巴贝奇星际太空港','New Babbage Interstellar Spaceport','MICROTECH','snow','#9ce5ff'],
  Levski:['levski','列夫斯基','Levski','DELAMAR','rock','#83c9e9'],
  Checkmate:['checkmate','死局空间站','Checkmate','PYRO','station','#ff7532']
 };
 const stationKeys={
  'Seraphim Station':'seraphim','Everus Harbor':'everus','Baijini Point':'baijini','Port Tressler':'tressler',
  'Grim HEX':'hex','Orbituary':'orbituary','Ruin Station':'ruin','Security Post Kareah':'kareah',
  'INS Jericho':'jericho','Covalex Shipping Hub Gundo':'gundo','CRU-L1 Ambitious Dream Station':'dream'
 };
 const special={
  'Siege of Orison':['siege','围攻奥里森','Siege of Orison','CRUSADER','surface','#f3b9a0']
 };
 const aliases={'奥古斯特·顿洛空港':'Orison','奥古斯特·邓洛太空港':'Orison','Riker Memorial Spaceport':'Area18','August Dunlow Spaceport':'Orison','Teasa Spaceport':'Lorville','New Babbage Interstellar Spaceport':'New Babbage','TSG':'Tactical Strike Group','围攻奥里森':'Siege of Orison','战术打击群':'Tactical Strike Group'};
 const siteClass={
  'Orbital Laser Platform':'olp','Planetary Alignment Facility':'paf','Onyx Facility':'onyx','Distribution Center':'dc',
  'Underground Facility':'bunker','Security Outpost':'bunker','Drug Lab':'lab','Prison':'prison','Cave':'cave','Racetrack':'circuit','Outpost':'settlement',
  'Forward Operating Base':'fob','Scrapyard':'yard','Derelict Settlement':'ruins','Comm Array':'comm','RestStop':'relay',
  Station:'ring','Orbital Station':'ring',AsteroidBase:'rockbase',Gateway:'gateway'
 };
 function site(name){
  if(!name||typeof name!=='string')return null;
  if(/^(?:levski|列夫斯基|利夫斯基)$/i.test(name.trim()))return sites.Levski;
  if(/^(?:grim[ _-]?hex|六角湾|格里姆黑克斯)$/i.test(name))return ['hex','六角湾','Grim HEX','YELA','station','#efac68'];
  if(Object.hasOwn(aliases,name))name=aliases[name];
  if(Object.hasOwn(sites,name))return sites[name];
  if(Object.hasOwn(special,name))return special[name];
  if(typeof SiteGuide5==='undefined')return null;
  const q=SiteGuide5.rows.find(r=>(r.name===name||r.zh===name)&&!['removed','external'].includes(r.status));
  if(!q)return null;
  if(Object.hasOwn(sites,q.name))return sites[q.name];
  let k=stationKeys[q.name]||siteClass[q.type];
  if(/^People.s Service Station/.test(q.name))k='people';
  if(/^QV /.test(q.name))k=/Breaker/.test(q.name)?'breaker':/Extraction/.test(q.name)?'extract':'logistics';
  if(/^PYAM-/.test(q.name))k=/SUPVISR/.test(q.name)?'supervisor':/FARSTAT/.test(q.name)?'ruin':'rockbase';
  if(/^Wikelo Emporium/.test(q.name))k='emporium';
  if(/^Lazarus Transport Hub/.test(q.name))k='hub';
  // Show a schematic for shared designs. Unknown types never turn into an invented port.
  if(!k||!['olp','onyx','seraphim','everus','baijini','tressler','dream','orbituary','ruin','breaker','people','extract','logistics','kareah','jericho','gundo','settlement','hub','lab','fob','bunker','yard','dc','paf','prison','ruins','cave','circuit','rockbase','emporium','relay','supervisor','gateway','comm','ring'].includes(k))return null;
  const station=['Station','Orbital Station','RestStop','AsteroidBase','Gateway','Comm Array'].includes(q.type)||k==='hex';
  return [k,k==='seraphim'?'炽天使空间站':q.zh||q.name,q.name,(q.body||q.system).toUpperCase(),k==='olp'?'platform':k==='onyx'?'rock':station?'station':'surface',q.system==='pyro'?'#ffab66':q.system==='nyx'?'#9dddf4':'#c2eaff']
 }
 const tau=Math.PI*2,cl=v=>Math.max(0,Math.min(1,v)),smooth=v=>cl(v)**2*(3-2*cl(v));
 const rnd=n=>{let x=Math.sin(21.987*n+7.578)*1784.49;return x-Math.floor(x)};
 // Build distant landmarks on their own planes. No photo background is ever installed.
 function backdrop(theme,ink,dim,tint,depth,mono,sampling=1.5){
  const c=surface(Math.round(1088*sampling),Math.round(480*sampling));
  const g=c.getContext('2d');g.scale(c.width/1088,c.height/480);
  const poly=(arr,col,fill,sw=.7)=>{
   g.beginPath();for(const a of arr)g.lineTo(...a);if(fill){g.fillStyle=fill;g.fill()}
   if(col){g.strokeStyle=col;g.lineWidth=sw;g.stroke()}
  };
  function tower(x,y,w,h,n,antenna=false){
   const x1=x+w*.48,x2=x+w*.88,y1=y-h,p=w*.13;
   const col=depth===1?dim:'#0a1a27',st=mono?ink:'#8099a7';
   poly([[x,y],[x,y1],[x1,y1+p],[x1,y+p]],st,col);
   poly([[x1,y+p],[x1,y1+p],[x2,y1],[x2,y]],st,'#0b202c');
   poly([[x,y1],[x+w*.41,y1-p],[x2,y1],[x1,y1+p],[x,y1]],ink,st);
   const ledge=(dy,s)=>poly([[x+w*.06,y1+dy],[x1,y1+dy+p],[x2,y1+dy]],s,null,.75);
   if(antenna){
    poly([[x1-3,y1],[x1-3,y1-h*.13],[x1+2,y1-h*.16],[x1+2,y1]],st,col);
    poly([[x1,y1],[x1,y1-h*.28]],ink,null,1.25);
    ledge(p+1,tint);ledge(p+4,tint)
   }
   for(let j=0;j<Math.floor(h/7);j++)if(rnd(j*n+depth)>.75)ledge(7*j+2,j%4===0?tint:st)
  }
  if(theme==='sky'){
   // Cloudview's garden towers sit on suspended platforms with tapered pylons.
   for(let j=0;j<5;j++){
    const x=j*252+(depth===1?5:88),y=120+62*depth+rnd(j+depth)*64;
    const f=(j===0?1.27:.58+rnd(j+7)*.38)*(.6+depth*.2);
    g.save();g.translate(x,y);g.scale(f,f);
    const deck='#102c39';
    poly([[-285,18],[-35,-1],[165,-50]],ink,null,2.4);
    poly([[0,2],[75,8],[195,29]],ink);
    poly([[-16,3],[9,106],[26,-2]],dim,deck);
    poly([[-102,3],[-29,-21],[49,-19],[86,-4],[33,11],[-70,15],[-102,3]],ink,deck);
    poly([[-70,15],[-70,20],[31,17],[86,3],[86,-4],[33,11],[-70,15]],ink,dim);
    for(const [i,k] of [[0,84],[1,118],[2,46],[3,62]])tower(-44+i*23,-6-i*3,16,k,j+i+22,i===1);
    poly([[-88,1],[-34,-8],[39,-7]],tint,null,2);
    g.restore()
   }
  }else if(theme==='city'||theme==='industrial'||theme==='snow'){
   for(let k=0;k<4;k++)for(let i=0;i<53;i++){
    const a=i*497+k+depth*40;
    const x=i*22-30+rnd(a)*25,y=206+depth*33+k*48+rnd(a+2)*40;
    const h=(55+10*k+rnd(a+4)**3*126)*(theme==='snow'?.59:1);
    // Keep the roof at its registered height and continue the walls to the bottom.
    const foot=Math.max(0,496-y);
    tower(x,y+foot,10+46*rnd(a+5),h+foot,a,h>129)
   }
   if(theme==='industrial'&&depth===1){
    poly([[0,310],[270,243],[515,63],[728,85],[830,211],[1100,332]],ink,'#101e26');
    poly([[515,63],[460,220],[270,243],[515,63],[728,85],[616,239],[460,220]],tint,dim);
    poly([[526,71],[484,214],[286,235],[509,81]],ink)
   }
  }else{
   for(let j=0;j<6;j++){
    const p=[[0,480]];for(let i=0;i<80;i++)p.push([i*14,168+depth*22+j*52+Math.sin(i*.42+depth)*24-rnd(i+depth*35+j)*46]);
    p.push([1100,480]);poly(p,ink,dim)
   }
  }
  return c
 }
 // Convert individual depth planes into a warm technical print once. The
 // terrain remains opaque behind the etching, keeping foreground occlusion.
 // Quantize luminance once per pixel and tabulate the nonlinear terms.
 // The edge, scanline and source alpha conventions match the large print.
 const tints=Float32Array.from({length:256},(_,n)=>{const v=n/255;return .21*v+.36*v**4});
 const edges=Float32Array.from({length:511},(_,n)=>.62*Math.min(1,.009*n));
 const amber=Uint8ClampedArray.from({length:1025},(_,n)=>Math.min(218,155*n/1024+71*(n/1024)**2)+12);
 function etch(img,strength=1,limit=1580,inPlace=false){
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  const reuse=inPlace&&iw<=limit&&typeof img.getContext==='function';
  const c=reuse?img:surface(Math.min(limit,iw),Math.round(Math.min(limit,iw)*ih/iw));
  const ctx=c.getContext('2d',inWorker&&!reuse?undefined:{willReadFrequently:true}),w=c.width,h=c.height;
  if(!reuse)ctx.drawImage(img,0,0,w,h);
  let pixels;
  try{pixels=ctx.getImageData(0,0,w,h)}catch{return img}
  // One ring of padding avoids branchy edge tests and keeps all arrays
  // within bounds, including the first and last rows on Android.
  const p=pixels.data,size=w*h,m=new Uint8Array(size+w*2);
  for(let i=w,a=0;i<size+w;i++,a+=4)if(p[a+3]>=5)m[i]=(p[a]*3+p[a+1]*6+p[a+2])*p[a+3]/2550;
  for(let y=0,i=w,a=0;y<h;y++){
   let scan=y%9;
   for(let x=0;x<w;x++,i++,a+=4){
    if(p[a+3]>=5){
     const level=m[i],difference=Math.abs(m[i+1]-m[i-1])+Math.abs(m[i+w]-m[i-w]);
     const v=Math.min(1,(tints[level]+edges[difference]+(level>=80&&!scan ? .095:0))*strength);
     p[a]=15+240*v;p[a+1]=amber[Math.round(v*1024)];p[a+2]=6+v*33+90*v*v
    }
    if(++scan===9)scan=0
   }
  }
  ctx.putImageData(pixels,0,0);return c
 }
 function register(g,w,h,phase,ink){
  g.save();g.strokeStyle=ink;g.lineWidth=.8;g.globalAlpha=.075;
  const step=Math.max(28,Math.round(w/20));g.beginPath();
  for(let x=w*.64%step;x<w;x+=step){g.moveTo(x,0);g.lineTo(x,h)}
  for(let y=h*.55%step;y<h;y+=step){g.moveTo(0,y);g.lineTo(w,y)}
  g.stroke();g.globalAlpha=.29;g.beginPath();
  for(let x=w*.64%(2*step);x<w;x+=2*step)for(let y=h*.55%(2*step);y<h;y+=2*step){
   g.moveTo(x-3,y);g.lineTo(x+3,y);g.moveTo(x,y-3);g.lineTo(x,y+3)
  }
  g.stroke();
  const x=w*(-.18+1.36*(phase*3/tau%1)),r=w*.13;
  const halo=g.createLinearGradient(x-r,0,x+r,0);
  halo.addColorStop(0,'transparent');halo.addColorStop(.48,ink);halo.addColorStop(1,'transparent');
  g.globalAlpha=.063;g.fillStyle=halo;g.globalCompositeOperation='screen';g.fillRect(x-r,0,r*2,h);
  g.restore()
 }
 // Mobile insets often occupy only a few hundred CSS pixels. Share
 // immutable planes across page changes. Bound the raw RGBA budget and
 // never retain a card element, event handler, frame or animation clock.
 // On a phone the same local script can rasterize the immutable layers
 // away from input handling. The compositor, depth transforms and all
 // hit targets stay on the page. No worker is required for file: or older
 // WebViews. Only the existing two local PNGs and local art JS are read.
 const inWorker=typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope;
 const source=!inWorker&&typeof document!=='undefined'&&document.currentScript?.src;
 function surface(w,h){
  if(inWorker)return new OffscreenCanvas(w,h);
  const c=document.createElement('canvas');c.width=w;c.height=h;return c
 }
 if(inWorker){
  importScripts('./landmark-relief.js');
  self.onmessage=async event=>{
   const {n,key,mono,rate,palette,theme,ink,signal}=event.data;
   const images=[];
   try{
    const data=LandmarkRelief.build(key,mono,palette,mono?etch:null,false,rate,{extract:true});
    let ratio;
    if(data){
     for(const p of data.planes)images.push(p.transferToImageBitmap())
    }else{
     if(key!=='orison'&&key!=='area18')throw Error('Unknown plate');
     const foreground=event.data.bitmap;
     ratio=foreground.height/foreground.width;
     try{
      for(const depth of [1,2])images.push(backdrop(theme,ink,'#173746',signal,depth,mono,rate*(depth===1?.74:.92)).transferToImageBitmap());
      images.push(mono?etch(foreground,1.38).transferToImageBitmap():foreground)
     }finally{if(mono||images.length!==3)foreground.close()}
    }
    self.postMessage({n,images,lights:data?.lights,ratio},images)
   }catch{
    for(const img of images)img.close();
    self.postMessage({n,failed:true})
   }
  }
  return {}
 }
 // ArkWeb can advertise ImageBitmap transfers yet display only the sky
 // gradient after the worker closes. Use the same art on native canvases.
 const nativeCanvas=/StarLatitudeHarmony\/|\b(?:OpenHarmony|HarmonyOS|OHOS|ArkWeb)\b/i.test(globalThis.navigator?.userAgent||'');
 let rasterizer=null,idle=0,next=0,blocked=nativeCanvas;
 const waiting=new Map();
 function stopRasterizer(){
  clearTimeout(idle);rasterizer?.terminate();rasterizer=null
 }
 function finishRaster(){
  if(waiting.size)return;
  clearTimeout(idle);idle=setTimeout(stopRasterizer,1450)
 }
 function blockedRaster(){
  blocked=true;stopRasterizer();
  const jobs=[...waiting.values()];waiting.clear();
  for(const job of jobs){clearTimeout(job.expire);job.ready(null)}
 }
 function canOffload(){
  return source&&!blocked&&/^https?:/.test(source)&&typeof Worker==='function'&&
   typeof OffscreenCanvas==='function'&&typeof OffscreenCanvas.prototype.transferToImageBitmap==='function'&&
   typeof createImageBitmap==='function'
 }
 function offload(params,ready){
  if(!canOffload())return null;
  clearTimeout(idle);
  const n=++next;
  try{
   if(!rasterizer){
    const worker=rasterizer=new Worker(source,{name:'star-latitude-local-plate'});
    worker.onerror=e=>{e.preventDefault();if(worker===rasterizer)blockedRaster()};
    worker.onmessageerror=()=>{if(worker===rasterizer)blockedRaster()};
    worker.onmessage=event=>{
     const result=event.data,job=waiting.get(result.n);
     if(!job){result.images?.forEach(img=>img.close());return}
     waiting.delete(result.n);clearTimeout(job.expire);
     finishRaster();job.ready(result.failed?null:result)
    }
   }
   rasterizer.postMessage({...params,n},params.bitmap?[params.bitmap]:[]);
   waiting.set(n,{ready,expire:setTimeout(blockedRaster,1550)})
  }catch{blockedRaster();return null}
  return ()=>{
   const job=waiting.get(n);
   if(job){clearTimeout(job.expire);waiting.delete(n)}
   if(!waiting.size)stopRasterizer()
  }
 }
 const smallArt=new Map(),limitPixels=2*1024*1024;
 let smallPixels=0,expireCache=0;
 function dispose(asset){
  if(!asset||asset.cached||asset.owners)return;
  asset.images?.forEach(img=>img.close())
 }
 function forget(id){
  const asset=smallArt.get(id);
  if(!asset)return;
  smallArt.delete(id);smallPixels-=asset.pixels;
  asset.cached=false;dispose(asset)
 }
 function ageCache(){
  clearTimeout(expireCache);
  if(smallArt.size)expireCache=setTimeout(()=>{for(const id of smallArt.keys())forget(id)},15000)
 }
 function keepSmall(id,asset){
  if(!id||asset.pixels>limitPixels)return;
  const old=smallArt.get(id);
  if(old===asset)smallArt.delete(id);
  else{forget(id);smallPixels+=asset.pixels}
  asset.cached=true;smallArt.set(id,asset);
  while(smallPixels>limitPixels||smallArt.size>3)forget(smallArt.keys().next().value);
  ageCache()
 }
 function sampleFor(w,h,k){
  const demand=Math.max(w*k/1088,h*k/480);
  return Math.min(1.5,Math.max(.5,Math.ceil(demand*1.22*8)/8))
 }
 // Handsets keep the small navigation plate mounted while the atlas / a film
 // opens. Suspend only under an opaque surface. Watch the owning surface while
 // asleep instead of polling layout; resume at the beginning of its exit.
 function coverSensor(mini,wake){
  if(window.latitudeUnit==='desktop'||typeof MutationObserver!=='function')return null;
  if(window.latitudeUnit!=='phone'&&document.body?.dataset.device!=='mobile')return null;
  let atlas=null,waiting=null,watch=null;
  function release(){waiting=null;watch?.disconnect()}
  function shown(node){
   if(!node?.isConnected)return false;
   if(node===atlas)return !node.hidden&&!node.hasAttribute('inert');
   return node.dataset.flight==='play'||node.dataset.flight==='hold'
  }
  function blocked(){
   if(waiting)return true;
   const film=window.SLMissionFilm?.current?.root||window.StrikeBrief?.current?.root;
   if(mini&&!atlas?.isConnected)atlas=document.querySelector('.map-detail.atlas');
   const node=shown(film)?film:shown(atlas)?atlas:null;
   if(!node)return false;
   waiting=node;
   watch??=new MutationObserver(()=>{
    if(waiting&&!shown(waiting)){release();wake()}
   });
   watch.observe(node,{attributes:true,attributeFilter:['data-flight','hidden','inert']});
   if(node.parentNode)watch.observe(node.parentNode,{childList:true});
   return true
  }
  return {blocked,get paused(){return !!waiting},close:release}
 }
 function mount(root,name,maker,done,{mini=false,still:locked=false}={}){
  const spec=site(name);if(!spec)return null;
  const [key,zh,en,body,theme,tone,fx,fy]=spec;
  const css=getComputedStyle(root),mono=maker==='drak',eng=!!window.StarDisplay?.en;
  const accent=css.getPropertyValue('--accent').trim()||'#9ee1ed';
  const ink=mono?accent:'#e5f5fa',signal=mono?accent:tone;
  const el=document.createElement('div');el.className='sl-port-scene';el.dataset.port=key;el.dataset.print=mono?'amber':'relief';
  if(mini){el.dataset.mini='';el.setAttribute('aria-hidden','true')}
  el.style.opacity='0';el.inert=true;
  const camera=root.querySelector('.sl-space-camera');
  const art=document.createElement('canvas'),g=art.getContext('2d');if(!g)return null;
  const text=(tag,txt,cls)=>{const a=document.createElement(tag);a.className=cls;a.textContent=txt;el.append(a);return a};
  el.append(art);art.setAttribute('aria-hidden','true');
  const kind=theme==='station'||key==='levski'?['空间站','STATION','◈']:theme==='platform'?['激光平台','OLP','◇']:theme==='surface'||theme==='rock'?['地面站点','SITE','◇']:['空港','SPACEPORT','◇'];
  const generic=!Object.hasOwn(sites,name)&&!Object.hasOwn(aliases,name)&&!Object.hasOwn(stationKeys,name)&&!Object.hasOwn(special,name)&&key!=='hex';
  const own=typeof SiteGuide5!=='undefined'&&Object.entries(SiteGuide5.bodies||{}).find(([n])=>n.toUpperCase()===body);
  const home=own?.[1]?.[2]||({STANTON:'斯坦顿',PYRO:'派罗',NYX:'尼克斯',YELA:'耶拉',DELAMAR:'德拉玛'})[body]||'';
  const label=mini?kind[2]+' '+(eng?'':kind[0]+' ')+kind[1]+(generic?(eng?' · REF':' · 示意'):''):
   (eng?'':(home?home+' · ':'')+kind[0]+'  /  ')+body+' · '+kind[1];
  text('small',label,'sl-port-code');
  text('b',eng?en:zh,'sl-port-name');
  if(!eng&&en!==zh)text('span',en,'sl-port-en');
  if(!mini)text('small',(generic?(eng?'':'同类设施示意 · 非实测地形 / ')+'Illustrative site':(eng?'':'地标示意 · 非进场航图 / ')+'Reference only'),'sl-port-hint');
  const back=mini?null:text('button',eng?'↶ Map':'↶ 星图 / Map','atlas-action sl-port-return');
  if(back){back.type='button';back.onclick=done}root.append(el);
  const handheld=mini&&(window.latitudeUnit==='phone'||!window.latitudeUnit&&window.document?.body?.dataset.device==='mobile');
  const palette=typeof SectorChart==='undefined'?null:SectorChart.palettes?.[body];
  let relief,layer,sourceAspect=1,loading=null,sampling=0,upgrade=0,original=null;
  let active=null,cancelRaster=null,imageDeadline=0,stagingTimer=0,staged=false;
  function releaseActive(){
   if(active){active.owners--;dispose(active);active=null}
  }
  function install(asset,hit=false){
   if(!alive){dispose(asset);return}
   const first=!loaded;
   releaseActive();active=asset;asset.owners=(asset.owners||0)+1;
   ({relief,layer,subject,sourceAspect,sampling}=asset);
   if(handheld)el.dataset.layers=hit?'cached':asset.images?'worker':'local';
   loaded=true;last=-1000;
   if(first)started=scheduled?Math.max(started,performance.now()-60):performance.now();
   upgradeIfNeeded();request()
  }
  // An image can finish decoding after the device was unfolded or rotated.
  // Keep the existing card visible while the larger image is prepared.
  function upgradeIfNeeded(){
   if(!handheld||!w||!h||!loaded)return;
   clearTimeout(upgrade);
   const desired=sampleFor(w,h,k);
   if(desired>sampling*1.21)upgrade=setTimeout(()=>prepare(desired),220)
  }
  function prepare(rate,local=false,photo=null,bitmap=null){
   if(!alive||loading||cancelRaster||rate<=sampling){bitmap?.close();return}
   const id=handheld?[key,body,signal,ink,rate,mono].join('|'):'';
   const hit=smallArt.get(id);
   if(hit){bitmap?.close();keepSmall(id,hit);install(hit,true);return}
   const city=key==='orison'||key==='area18';
   // Decode a city PNG once, on its normal resource path. Retain the
   // decoded image until delivery so slow Wi-Fi or a worker failure never
   // forces a second download or loses transparency around the platform.
   if(city&&!photo){
    const img=new Image();loading=img;img.decoding='async';
    const abandon=()=>{
     if(loading!==img)return;
     clearTimeout(imageDeadline);loading=null;
     img.onload=img.onerror=null;img.removeAttribute('src');
     if(alive&&!loaded)done()
    };
    if(handheld)imageDeadline=setTimeout(abandon,4000);
    img.onload=async()=>{
     img.onload=img.onerror=null;
     let texture=null;
     if(alive&&id&&!local&&canOffload())try{texture=await createImageBitmap(img)}catch{}
     if(!alive||loading!==img){texture?.close();return}
     clearTimeout(imageDeadline);
     const wanted=handheld&&w&&h?sampleFor(w,h,k):rate;
     loading=null;original=texture?img:null;prepare(wanted,!texture,img,texture)
    };
    img.onerror=abandon;
    img.src='landmarks/'+key+'.png';return
   }
   if(id&&!local){
    cancelRaster=offload({key,mono,rate,palette,theme,ink,signal,bitmap},result=>{
     cancelRaster=null;
     if(!result){prepare(rate,true,photo);return}
     const {images,lights,ratio}=result;
     if(!alive){images.forEach(img=>img.close());return}
     const relief=lights?LandmarkRelief.build(key,mono,palette,null,false,rate,{planes:images,lights}):null;
     const pixels=images.reduce((area,o)=>area+o.width*o.height,0);
     const asset={relief,images,pixels,layer:relief?null:images.slice(0,2),subject:relief?null:images[2],sourceAspect:ratio||1,sampling:rate};
     keepSmall(id,asset);install(asset)
    });
    if(cancelRaster)return
   }
   bitmap?.close();
   const relief=LandmarkRelief.build(key,mono,palette,mono?etch:null,false,rate);
   if(relief){
    const asset={relief,layer:null,subject:null,sourceAspect:1,sampling:rate,pixels:relief.pixels};
    keepSmall(id,asset);install(asset);return
   }
   if(!photo){if(!loaded)done();return}
   const layer=[1,2].map(d=>backdrop(theme,ink,'#173746',signal,d,mono,rate<1.5?rate*(d===1?.74:.92):1.5));
   const subject=mono?etch(photo,1.38):photo;
   const pixels=layer.reduce((n,c)=>n+c.width*c.height,0)+subject.width*subject.height;
   const asset={relief:null,layer,subject,sourceAspect:photo.naturalHeight/photo.naturalWidth,sampling:rate,pixels};
   keepSmall(id,asset);install(asset)
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),signalHub=new AbortController();
  const on=(t,k,f)=>t.addEventListener(k,f,{signal:signalHub.signal});
  let started=performance.now(),frame=0,last=-1000,loaded=false,alive=true,mx=0,my=0,px=0,py=0;
  let w=1,h=1,k=1,subject,scheduled=false,duration=1010;
  let phaseStart=started;
  function enter(delay=0,ms=1010){
   if(!alive||!mini||reduce.matches||locked)return;
   scheduled=true;started=performance.now()+Math.max(0,delay);
   duration=Math.max(410,Math.min(1580,ms));last=-1000;
   el.inert=true;request()
  }
  const obstruction=coverSensor(mini,request);
  function request(){if(!frame&&alive&&!document.hidden&&!obstruction?.paused)frame=requestAnimationFrame(paint)}
  function resize(){
   w=el.clientWidth;h=el.clientHeight;
   k=Math.min(mini?1.65:2,devicePixelRatio||1.4,1920/Math.max(1,w));
   const desired=handheld?sampleFor(w,h,k):1.5;
   clearTimeout(upgrade);
   if(w&&h&&!loaded)prepare(desired);
   else upgradeIfNeeded();
   // Resize at the start of the next draw. Clearing now would blank one frame.
   last=-1000;request()
  }
  const observer=new ResizeObserver(resize);observer.observe(el);
  on(document,'visibilitychange',request);on(reduce,'change',request);
  on(el,'pointermove',e=>{const r=art.getBoundingClientRect();mx=cl((e.clientX-r.left)/r.width)-.5;my=cl((e.clientY-r.top)/r.height)-.5;request()});
  on(el,'pointerleave',()=>{mx=my=0;request()});
  function paint(now){
   try{draw(now)}catch(error){
    // A transferred bitmap may outlive its backing store on older WebViews.
    // Rebuild from the local source only once, never loop or cache broken planes.
    if(!active?.images||!alive)throw error;
    const rate=sampling;
    cancelRaster?.();cancelRaster=null;
    clearTimeout(upgrade);
    for(const [id,asset] of smallArt)if(asset.images)forget(id);
    releaseActive();blockedRaster();
    loaded=false;sampling=0;
    art.width=art.width;
    const photo=original;original=null;
    prepare(rate,true,photo)
   }
  }
  function draw(now){
   frame=0;if(!alive||!loaded||document.hidden||w<1||h<1||obstruction?.blocked())return;
   const still=locked||reduce.matches;
   if(loaded&&!still)request();
   if(!still&&now-last<(now-started<duration+190?14:mini?50:42))return;
   const dt=Math.max(1,Math.min(64,now-last));last=now;
   const t=still?1:loaded?cl((now-started)/duration):0;
   const ph=still?0:tau*((now-phaseStart)%24000)/24000;
   const ease=still?1:1-Math.exp(-dt/184);
   px+=((still?0:mx)-px)*ease;py+=((still?0:my)-py)*ease;
   const yaw=.026*Math.sin(ph)+.092*px,up=.018*Math.cos(ph)+.065*py,dolly=(1-smooth(t))*.26;
   if(art.width!==Math.ceil(w*k))art.width=Math.ceil(w*k);
   if(art.height!==Math.ceil(h*k))art.height=Math.ceil(h*k);
   g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;g.clearRect(0,0,w,h);
   let ax,ay;
   if(relief)[ax,ay]=relief.paint(g,w,h,yaw,up,dolly,t,ph);
   else {
   const base=g.createLinearGradient(0,0,0,h);base.addColorStop(0,mono?'#130e09':'#06141e');
   base.addColorStop(.46,mono?'#251e14':theme==='sky'?'#58464b':theme==='snow'?'#567280':'#223246');
   base.addColorStop(1,mono?'#180f06':'#081824');g.fillStyle=base;g.fillRect(0,0,w,h);
   const glow=g.createRadialGradient(w*.64,h*.41,1,w*.64,h*.41,w*.58);
   glow.addColorStop(0,signal);glow.addColorStop(1,'transparent');
   g.globalAlpha=mono?.14:.41;g.fillStyle=glow;g.fillRect(0,0,w,h);
   for(let j=0;j<2;j++){
    const z=j?2.4:4.6,u=w*.5-yaw*w/z,v=h*.55-up*h/z;
    const s=Math.max((1-dolly/z)*Math.max(w*1.22/1088,h*1.06/480),(h-v+4)/240,(Math.max(u,w-u)+4)/544);
    g.globalAlpha=(j===1?.52:.28)*(.35+.65*smooth(t*2));
    g.drawImage(layer[j],u-544*s,v-240*s,1088*s,480*s);
    for(let i=0;i<8;i++){
     g.globalAlpha=.046+.053*rnd(i+3);
     const x=(rnd(i+43+j*9)+.09*Math.sin(ph+2*i))*w,y=h*(.3+rnd(i+j)*.68);
     g.save();g.translate(x,y);g.scale(.44*w,.085*h);
     const mist=g.createRadialGradient(0,0,0,0,0,1);
     mist.addColorStop(0,ink);mist.addColorStop(1,'transparent');g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore()
    }
   }
   // A single perspective camera looking through multiple rigid planes.
   const urban=key==='area18',ratio=sourceAspect;
   // At Area18 the runway meets the left edge in the bottom 7% of the plate.
   // Keep that entire seam beyond the viewport, including the first dolly frame.
   // At Orison the two rails cross opposite edges, so both must stay outside.
   const size=urban?Math.max(.98*w,h*1.165/ratio)*(1-dolly*.15):
     Math.max(w*.92,h*1.13/ratio)*(1-dolly*.12);
   const height=size*ratio;
   const x=urban?w*(.65-yaw*.58)-size*fx:Math.max(w+4-size,w*.60-size*fx-yaw*w*.78);
   const y=urban?Math.max(h*(1.114-up*.42)-height,h+3-.918*height)
                :Math.min(-2,Math.max(h+2-height,(h-height)*.50-h*up*.72));
   if(loaded){
    g.globalAlpha=urban?1:smooth(t*1.55);g.drawImage(subject,x,y,size,height)
   }
   ax=x+size*fx;ay=y+height*fy;
   }
   if(mono)register(g,w,h,ph,ink);
   const v=g.createLinearGradient(0,0,w*.67,0);
   if(mono){v.addColorStop(0,'#140e08fe');v.addColorStop(.4,'#140e08dd');v.addColorStop(1,'#140e0800')}else{
   v.addColorStop(0,'#07131efa');v.addColorStop(.3,'#08131ed9');v.addColorStop(.71,'#08131e17');v.addColorStop(1,'#07131e00');}
   g.fillStyle=v;g.globalAlpha=1;g.fillRect(0,0,w,h);
   g.fillStyle=ink;
   for(let n=0;n<40;n++){g.globalAlpha=n%5?.23:.70;g.fillRect(w*(.025+n*.024),h-4,1,n%5?-2:-4)}
   if(!loaded)return;
   // Wait for an actual foreground frame. The 3D canvas stays below during the dissolve.
   reveal();
   const rad=Math.max(5,Math.min(w/42,18));
   const line=(pts,color,alpha)=>{g.beginPath();g.strokeStyle=color;for(const p of pts)g.lineTo(...p);g.globalAlpha=alpha;g.stroke()};
   g.lineWidth=Math.max(.8,w/990);
   const mark=smooth((t-.3)*1.7);
   for(let i=0;i<4;i++){
    const angle=tau*i/4+.12,r=rad*(1.78-.78*mark)+.9*Math.sin(ph*4);
    g.beginPath();g.arc(ax,ay,r,angle,angle+1.06);
    g.globalAlpha=.93*mark;g.strokeStyle=accent;g.stroke()
   }
   if(!mini||ax>w*.55)line([[ax-rad,ay],[ax-rad*2.25,ay-rad],[w*(mini?.465:.36),ay-rad]],ink,mark*(mini?.48:.71));
   if(mini&&t<1){
    const u=smooth(t),x=w*u,fade=4*u*(1-u);
    g.globalAlpha=.22*fade;g.strokeStyle=accent;
    g.beginPath();g.ellipse(ax,ay,rad+(1-u)*w*.45,rad+(1-u)*h*.42,-.14,.5,5.65);g.stroke();
    const sweep=g.createLinearGradient(x-w*.21,0,x,0);
    sweep.addColorStop(0,'transparent');sweep.addColorStop(.9,accent);sweep.addColorStop(1,'transparent');
    g.fillStyle=sweep;g.globalAlpha=.12*fade;g.fillRect(x-w*.21,0,w*.21,h)
   }
   g.fillStyle=accent;g.globalAlpha=mark;g.beginPath();g.arc(ax,ay,2,0,tau);g.fill();g.globalAlpha=1;
  }
  // Let ResizeObserver provide the first phone measurement. A synchronous
  // read here used to force font layout while the ship console mounted.
  if(!handheld)resize();
  else stagingTimer=setTimeout(()=>{
   if(!alive||loaded||el.clientWidth<1||el.clientHeight<1||document.hidden)return;
   // On a slow first visit the selected bilingual name is already useful.
   // Leave the label steady when its art finishes to avoid a second entrance.
   staged=true;el.style.opacity='1';
   if(!reduce.matches&&!locked)el.animate([{opacity:0},{opacity:1}],{duration:165,easing:'ease-out'})
  },350);
  function reveal(){
   if(!el.inert)return;
   clearTimeout(stagingTimer);
   if(camera)camera.inert=true;
   el.style.opacity='1';el.inert=false;
   if(reduce.matches||locked)return;
   if(staged){staged=false;art.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});return}
   if(mini){
    const delay=Math.max(0,started-performance.now()),ease='cubic-bezier(.22,.78,.18,1)';
    el.getAnimations({subtree:true}).forEach(a=>a.cancel());
    el.animate([{opacity:.45,clipPath:'inset(30% 40% 30% 40% round 18%)'},{opacity:1,clipPath:'inset(0% 0% 0% 0% round 0%)'}],
      {delay,duration:duration*.79,easing:ease,fill:'backwards'});
    [...el.children].slice(1).forEach((label,i)=>label.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
     {duration:duration*.38,delay:delay+duration*(.21+.085*i),easing:ease,fill:'backwards'}));return
   }
   el.animate([{opacity:0},{opacity:1}],{duration:310,easing:'ease-out'});
   [...el.children].slice(1,4).forEach((a,i)=>a.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
    {duration:300,delay:80+i*52,easing:'cubic-bezier(.22,.78,.18,1)',fill:'backwards'}));
  }
  return {name,maker,enter,close(immediate=false){
   alive=false;cancelAnimationFrame(frame);observer.disconnect();obstruction?.close();signalHub.abort();clearTimeout(upgrade);
   cancelRaster?.();releaseActive();original=null;if(handheld)ageCache();
   clearTimeout(stagingTimer);clearTimeout(imageDeadline);
   if(loading){loading.onload=loading.onerror=null;loading.removeAttribute('src');loading=null}
   if(back)back.onclick=null;
   const opacity=immediate||reduce.matches?0:Number(getComputedStyle(el).opacity);
   el.inert=true;
   if(camera)camera.inert=false;
   if(immediate||reduce.matches||opacity===0)el.remove();
   else el.animate([{opacity},{opacity:0}],{duration:235,easing:'ease-out',fill:'forwards'}).finished.then(()=>el.remove(),()=>el.remove())
  }}
 }
 return {site,mount,coverSensor}
})();
