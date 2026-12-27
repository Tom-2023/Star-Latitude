'use strict';
// Isolated synthetic artwork. No SDK, hardware, host connection or game commands.
// Run from repo root: node devices/decks/test-shield-health.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const zlib=require('node:zlib');
const {svg}=require('./shield-health.cjs');
const {paint}=require('./shield-paint.cjs');
const {svg:wrap,draw}=require('./make-icons.cjs');
const {get,face}=require('./brand-art.cjs');
const {ids}=require('./brand-list.cjs');
const {Resvg}=require(require.resolve('@resvg/resvg-js',{paths:[path.resolve(__dirname,'../../star-big-title-0.3.0'),__dirname]}));
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/continuation/remember-1227','shield');
fs.mkdirSync(out,{recursive:true});
const W=144,K=1.5;
const health={total:44,faces:[96,38,0,16]},half={total:75,faces:[82,null,48,null]};
const paintKey=(id,status='on',enabled=true)=>face('tool.shield',id,false,enabled,status);
const key=(...args)=>draw(wrap(W,W,paintKey(...args)));
const bytes=b=>b.toString('base64');
const asImage=(b,x,y,size=W)=>'<image x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" xlink:href="data:image/png;base64,'+bytes(b)+'"/>';
const doc=(w,h,content)=>'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'">'+content+'</svg>';
const pixels=src=>new Resvg(src,{font:{loadSystemFonts:false}}).render().pixels;
const result={brands:0,variants:0,roundtrips:0,invalid:0,meanError:0,worst:null};
const raw=key('rsi');
assert.equal(raw[25],6);
for(const q of [null,undefined,{}, {total:null,faces:[]},{total:-8},{total:101},{total:'20'}, {total:0.1},
 {faces:[]},{faces:[10]},{faces:[70,50]}, {faces:[null,'25',-1,110]},{faces:[null,null,null,null]}]){
 assert.equal(svg('rsi',q),'');assert.strictEqual(paint(raw,'rsi',q),raw);
}
assert.equal(svg('Drake',half),svg('drak',half));
assert.equal(svg('constructor',health),svg('default',health));
assert.equal(svg('no such brand',health),svg('default',health));
assert.notEqual(svg('aegs',health),svg('rsi',health));
assert.equal(svg('aegs',health),svg('aegs',{faces:health.faces}));
assert.equal(svg('rsi',{total:54,faces:[null,null,null,null]}),svg('rsi',{total:54,faces:[]}));
assert.ok(svg('rsi',{total:0})!==svg('rsi',{total:1}));
assert.ok(svg('rsi',{total:1}).includes('#FF524E'));
assert.ok(svg('rsi',{total:25}).includes('#FFAD39'));
assert.ok(svg('rsi',{total:50}).includes('#6EDBEE'));
assert.ok(!svg('rsi',{total:20,faces:[90,null,null,null]}).includes('#FF524E'));
for(const q of [0,1,24,25,49,50,80,100]){
 const s=svg('rsi',{total:q});
 assert.ok(!s.match(/undefined|NaN|Infinity|style=|https?:|url\(/));
}
// Independent fixtures exercise every PNG filter on RGB, opaque and translucent RGBA.
function chunk(tag,data){
 const b=Buffer.alloc(data.length+12);
 b.writeUInt32BE(data.length,0);b.write(tag,4);data.copy(b,8);
 b.writeUInt32BE(zlib.crc32(b.subarray(4,-4)),b.length-4);
 return b;
}
function synthetic(ch,f,size=W,alpha=true){
 const ihdr=Buffer.alloc(13);
 ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=ch===3?2:6;
 const width=size*ch,buf=Buffer.alloc(width*size),filtered=Buffer.alloc((1+width)*size);
 for(let n=0;n<buf.length;n++){
  buf[n]=(n*31+Math.floor(n/13)+Math.floor(n/56)**2)&255;
  if(ch===4&&n%4===3&&!alpha)buf[n]=255;
 }
 for(let y=0;y<size;y++){
  filtered[(width+1)*y]=f;
  for(let x=0;x<width;x++){
   const n=y*width+x,a=x>=ch?buf[n-ch]:0,b=y?buf[n-width]:0,c=x>=ch&&y?buf[n-width-ch]:0;
   const guess=a+b-c,dist=[a,b,c].map(k=>Math.abs(k-guess));
   const predict=[0,a,b,Math.floor((a+b)/2),[a,b,c][dist.indexOf(Math.min(...dist))]][f];
   filtered[n+1+y]=buf[n]-(predict||0);
  }
 }
 const def=zlib.deflateSync(filtered),header=chunk('IHDR',ihdr),data=Buffer.concat([chunk('IDAT',def.subarray(0,37)),chunk('IDAT',def.subarray(37))]);
 const src=Buffer.concat([raw.subarray(0,8),header,data,chunk('IEND',Buffer.alloc(0))]);
 return {buf,src};
}
function decodeGenerated(png){
 assert.equal(png.toString('latin1',37,41),'IDAT');
 assert.equal(png.readUInt32BE(33),png.length-57);
 assert.equal(png.readUInt32BE(png.length-16),zlib.crc32(png.subarray(37,-16)));
 const stream=zlib.inflateSync(png.subarray(41,-16)),pitch=1+W*(png[25]===2?3:4);
 assert.equal(stream.length,pitch*W);
 return Buffer.concat(Array.from({length:W},(_,y)=>{
  assert.equal(stream[y*pitch],0);
  return stream.subarray(y*pitch+1,(y+1)*pitch);
 }));
}
function readRGB(buf,x,y,ch=3){
 const off=(Math.floor(y*K)*W+Math.floor(x*K))*ch;
 return '#'+buf.subarray(off,off+3).toString('hex').toUpperCase();
}
for(const [ch,alpha] of [[3,false],[4,false],[4,true]]) {
 let same;
 for(const f of [0,1,2,3,4]){
  const {buf,src}=synthetic(ch,f,W,alpha),original=Buffer.from(src);
  const painted=paint(src,'rsi',health);
  assert.notStrictEqual(painted,src);assert.deepEqual(src,original);
  const cooked=decodeGenerated(painted);
  if(!same)same=cooked;else assert.deepEqual(cooked,same);
  assert.equal(readRGB(cooked,48,5,ch),'#6EDBEE');
  assert.equal(readRGB(cooked,91,30,ch),'#FFAD39');
  assert.equal(readRGB(cooked,5,30,ch),'#FF524E');
  assert.equal(readRGB(cooked,48,68.15,ch),'#FF524E');
  if(ch===4)assert.equal(cooked[4*(W*7+72)+3],255);
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){
   if(y<107&&!(x>=15&&x<=129&&y>15&&y<98)&&!(x>=105&&y>=76&&y<96))continue;
   const p=(y*W+x)*ch;
   for(let c=0;c<ch;c++)if(cooked[p+c]!==buf[p+c])assert.fail('unexpected change to title, flag or body at '+x+','+y);
  }
  result.roundtrips++;
 }
}
const rgb=synthetic(3,2);
const onlyTotal=decodeGenerated(paint(rgb.src,'rsi',{total:50,faces:[]}));
assert.deepEqual(onlyTotal.subarray(3*W*20),rgb.buf.subarray(3*W*20));
assert.equal(readRGB(onlyTotal,19,5),'#6EDBEE');
assert.equal(readRGB(onlyTotal,52,5),'#435660');
const anchors=[[48,5],[91,30],[48,68.15],[5,30]];
for(let i=0;i<4;i++){
 const partial={total:0,faces:[null,null,null,null]};
 partial.faces[i]=68;
 const meter=decodeGenerated(paint(rgb.src,'rsi',partial));
 for(const [j,[x,y]] of anchors.entries()){
  assert.equal(readRGB(meter,x,y),i===j?'#6EDBEE':readRGB(rgb.buf,x,y));
 }
}
for(const idx of [0,1,2,3]){
 const rows=[10,20,40,75,100].map(value=>{
  const f=[null,null,null,null];f[idx]=value;
  const meter=decodeGenerated(paint(rgb.src,'rsi',{faces:f}));
  let count=0;
  for(let d=-36;d<=36;d++){
   const [x,y]=anchors[idx],color=readRGB(meter,x+(idx%2?0:d/K),y+(idx%2?d/K:0));
   if(['#6EDBEE','#FFAD39','#FF524E'].includes(color))count++;
  }
  return count;
 });
 for(let n=1;n<rows.length;n++)assert.ok(rows[n]>rows[n-1],JSON.stringify(rows));
}
const corrupt=Buffer.from(raw);corrupt[54]^=1;
const tooLong=Buffer.alloc(513*1024);
for(const src of [null,'file.png',new Uint8Array(3),Buffer.alloc(0),Buffer.alloc(512),corrupt,tooLong,raw.subarray(0,-2),raw.subarray(0,34),
 synthetic(3,5).src,synthetic(4,2,96).src,Buffer.concat([raw,Buffer.alloc(1)]),
 Buffer.concat([raw.subarray(0,33),chunk('IDAT',Buffer.alloc(24)),raw.subarray(-12)]),
 Buffer.concat([raw.subarray(0,33),chunk('IDAT',zlib.deflateSync(Buffer.alloc(W*W*5))),raw.subarray(-12)])]){
 assert.strictEqual(paint(src,'rsi',health),src);result.invalid++;
}
const samples=[health,half,{total:0,faces:[]},{total:38,faces:[]},{total:94,faces:[]},
 {faces:[0,0,0,0]}, {faces:[100,100,100,100]}];
for(const id of ids){
 const b=get(id);
 assert.ok(svg(id,health).includes(b.light?b.surface:b.accent),'palette drift '+id);
 for(const [state,enabled] of [['on',true],['off',true],['pending',true],['on',false],['unknown',true]]){
  const original=key(id,state,enabled);
  for(const h of samples){
   const body=face('tool.shield',id,false,enabled,state,{shieldHealth:h});
   assert.ok(body.includes(svg(id,h)));
   const compare=pixels(wrap(W,W,body));
   const painted=paint(original,id,h);
   assert.notStrictEqual(painted,original);
   const got=decodeGenerated(painted);
   assert.equal(got.length,compare.length);
   let error=0;
   for(let n=0;n<got.length;n++)error+=Math.abs(got[n]-compare[n]);
   const mean=error/got.length;
   if(mean>result.meanError){result.meanError=mean;result.worst={id,state,enabled,h};}
   assert.ok(mean<2.5,'SVG vs PNG '+JSON.stringify(result.worst)+' '+mean);
   result.variants++;
  }
 }
 result.brands++;
}

// Each key is the actual 144-pixel PNG supplied to the host. Only the sample
// title is typeset afterwards to demonstrate the unused vendor text area.
const text=(x,y,size,content,color='#E1F3FA',weight=400,anchor='start')=>
 '<text font-family="Microsoft YaHei, Microsoft YaHei UI, sans-serif" x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+color+'">'+content+'</text>';
const box=(x,y,w,h,ink,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+ink+'"/>';
const examples=[
 ['四面读数','96   /   38   /   0   /   16',health],
 ['右侧失盾','68   /   0   /   11   /   93',{faces:[68,0,11,93]}],
 ['仅前后','82   /   —   /   48   /   —',half],
 ['只有总量','总盾   73%',{total:73,faces:[]}],
 ['低盾','总盾   15%',{total:15,faces:[]}],
 ['失盾','总盾   0%',{total:0,faces:[]}],
 ['暂无数据','保留原键面',{total:null,faces:[]}]
];
const makers=[['rsi','罗伯茨'],['drak','德雷克'],['orig','起源'],['aegs','圣盾'],['crus','十字军']];
let gallery=box(0,0,1680,1250,'#081722')+box(49,47,6,38,'#6CE5DB')+
 text(75,78,35,'星纬    /    护盾按键',undefined,700)+text(483,77,20,'前 ↑        右 →        后 ↓        左 ←','#96BFCC')+
 text(1626,75,21,'实体导台     /     模拟遥测     /     144 px','#96BFCC',400,'end')+
 box(49,112,1577,1,'#224555')+text(54,159,18,'按键主题','#87ABBA');
for(const [c,[title,sub]] of examples.entries()){
 const x=340+195*c;
 gallery+=text(x,148,21,title,'#E3F3F8',700,'middle')+text(x,181,16,sub,'#96BFCC',400,'middle');
}
for(const [row,[id,display]] of makers.entries()){
 const y=208+183*row,b=get(id);
 gallery+=box(49,y,1577,167,row%2?'#0D2333':'#112838',12)+text(75,y+75,24,display,undefined,700)+text(75,y+109,17,b.name,b.light?b.surface:b.accent);
 const original=key(id,'on',true);
 for(const [col,[,,h]] of examples.entries()){
  const x=340+195*col;
  const image=paint(original,id,h);
  gallery+=asImage(image,x-72,y+12)+text(x,y+143,18,'护盾','#FFFFFF',700,'middle');
 }
}
gallery+=box(49,1134,1577,1,'#224555')+
 text(55,1175,21,'各侧从中间向两端延长。少于 50% 变为琥珀色，少于 25% 变红。红叉表示归零，未回传的方向留空。','#B2CDD8')+
 text(55,1213,18,'只有总量时，顶部单条从左向右填充。盾牌和右下角勾号仍表示供电状态。按键底部的“护盾”为模拟宿主标题。','#83A6BA');
fs.writeFileSync(path.join(out,'01-shield-health.png'),draw(doc(1680,1250,gallery)));
let compare=box(0,0,1536,780,'#081722')+box(50,47,6,37,'#6CE5DB')+
 text(75,78,34,'星纬    /    预览与实体按键',undefined,700)+
 text(1482,75,20,'同一回传    96% 前    38% 右    0% 后    16% 左','#96BFCC',400,'end');
const cases=[['rsi','on','罗伯茨 · 已开'],['drak','pending','德雷克 · 等待'],['orig','off','起源 · 已关'],['aegs','unknown','圣盾 · 未知'],['crus','on','十字军 · 已开']];
for(const [row,msg] of ['桌面 SVG','插件 PNG','缩小预览'].entries()){
 const y=140+203*row;
 compare+=box(48,y,1440,182,row%2?'#0D2333':'#112838',12)+text(80,y+97,22,msg,'#B2CDD8',700);
 for(const [i,[id,state,label]] of cases.entries()){
  const cx=380+238*i;
  if(!row)compare+=text(cx,125,19,label,'#DCEDF4',400,'middle');
  if(!row)compare+='<g transform="translate('+(cx-72)+' '+(y+20)+') scale(1.5)">'+face('tool.shield',id,false,true,state,{shieldHealth:health})+'</g>';
  else compare+=asImage(paint(key(id,state),'rsi'===id?'RSI':id,health),cx-(row===2?36:72),y+(row===2?56:20),row===2?72:144);
  compare+=text(cx,y+(row===2?122:151),row===2?10:18,'护盾','#FFFFFF',700,'middle');
 }
}
fs.writeFileSync(path.join(out,'02-shield-scale.png'),draw(doc(1536,780,compare)));
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
