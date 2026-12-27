'use strict';
const {deflateSync,inflateSync}=require('node:zlib');
const {strokes}=require('./shield-health.cjs');
// The plugin runs in bare Node. Only our bounded, non-interlaced 144x144,
// 8-bit RGB/RGBA assets are accepted. No file paths or platform image APIs.
const side=144,signature=Buffer.from([137,80,78,71,13,10,26,10]);
const table=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xEDB88320:n>>>1;
 return n;
});
function crc(buf,from,to){
 let c=0xffffffff;
 for(let i=from;i<to;i++)c=table[(c^buf[i])&255]^(c>>>8);
 return (c^0xffffffff)>>>0;
}
function chunk(name,data){
 const out=Buffer.alloc(data.length+12);
 out.writeUInt32BE(data.length,0);
 out.write(name,4,'ascii');
 data.copy(out,8);
 out.writeUInt32BE(crc(out,4,8+data.length),8+data.length);
 return out;
}
function paeth(a,b,c){
 const u=Math.abs(b-c),v=Math.abs(a-c),w=Math.abs(a+b-2*c);
 return u<=v&&u<=w?a:v<=w?b:c;
}
function decode(src){
 if(!Buffer.isBuffer(src)||src.length>512*1024||!src.subarray(0,8).equals(signature))return;
 let pos=8,channels=0,done=false,blocks=0;
 const ids=[];
 while(pos+12<=src.length&&!done){
  if(++blocks>128)return;
  const size=src.readUInt32BE(pos),from=pos+8,end=from+size;
  if(end+4>src.length||src.readUInt32BE(end)!==crc(src,pos+4,end))return;
  const tag=src.toString('latin1',pos+4,from);
  if(pos===8){
   if(tag!=='IHDR'||size!==13||src.readUInt32BE(from)!==side||src.readUInt32BE(from+4)!==side||
    src[from+8]!==8||src[from+10]||src[from+11]||src[from+12])return;
   channels=src[from+9]===2?3:src[from+9]===6?4:0;
   if(!channels)return;
  }else if(tag==='IDAT')ids.push(src.subarray(from,end));
  else if(tag==='IEND'&&size===0)done=true;
  else return; // Ancillary chunks, palette, APNG, etc. are not generated here.
  pos=end+4;
 }
 if(!done||pos!==src.length||!ids.length)return;
 const pitch=side*channels+1;
 const buf=inflateSync(Buffer.concat(ids),{maxOutputLength:side*pitch});
 if(buf.length!==side*pitch)return;
 for(let row=0;row<buf.length;row+=pitch){
  const f=buf[row];
  if(f>4)return;
  if(f===0)continue;
  buf[row]=0; // Re-encode raw rows with filter 0 after compositing.
  for(let i=row+1;i<row+pitch;i++){
   const left=i>row+channels?buf[i-channels]:0,above=row?buf[i-pitch]:0;
   const prev=row&&i>row+channels?buf[i-pitch-channels]:0;
   buf[i]+=f===1?left:f===2?above:f===3?(left+above)>>>1:paeth(left,above,prev);
  }
 }
 return {buf,channels,pitch};
}
function stroke({buf,channels,pitch},[x,y,a,b,width,color]){
 const k=side/96,r=width*k/2,ink=Number.parseInt(color.slice(1),16);
 const rgb=[ink>>>16,(ink>>>8)&255,ink&255];
 x*=k;y*=k;a*=k;b*=k;
 const dx=a-x,dy=b-y,sq=dx*dx+dy*dy||1;
 const left=Math.max(0,Math.floor(Math.min(x,a)-r-1)),right=Math.min(side,Math.ceil(Math.max(x,a)+r+1));
 const top=Math.max(0,Math.floor(Math.min(y,b)-r-1)),bottom=Math.min(side,Math.ceil(Math.max(y,b)+r+1));
 for(let py=top;py<bottom;py++)for(let px=left;px<right;px++){
  const rx=px+.5-x,ry=py+.5-y,t=Math.max(0,Math.min(1,(rx*dx+ry*dy)/sq));
  const ux=rx-dx*t,uy=ry-dy*t;
  const coverage=Math.min(1,r+.5-Math.sqrt(ux*ux+uy*uy));
  if(coverage<=0)continue;
  const p=py*pitch+1+px*channels;
  const residual=(1-coverage)*(channels===4?buf[p+3]/255:1);
  const alpha=coverage+residual;
  for(let ch=0;ch<3;ch++)buf[p+ch]=Math.round((rgb[ch]*coverage+buf[p+ch]*residual)/alpha);
  if(channels===4)buf[p+3]=Math.round(alpha*255);
 }
}
function paint(pngBuffer,brandId,health){
 try{
  const marks=strokes(brandId,health);
  if(!marks.length)return pngBuffer;
  const image=decode(pngBuffer);
  if(!image)return pngBuffer;
  for(const mark of marks)stroke(image,mark);
  return Buffer.concat([pngBuffer.subarray(0,33),chunk('IDAT',deflateSync(image.buf,{level:3})),pngBuffer.subarray(-12)]);
 }catch{
  return pngBuffer; // A damaged key image must never interfere with deck actions.
 }
}
module.exports={paint};
