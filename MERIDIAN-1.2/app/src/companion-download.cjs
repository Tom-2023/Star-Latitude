// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// A deliberately separate short-lived download endpoint. No pairing key or game state is served here.
const fs=require('node:fs'),http=require('node:http'),net=require('node:net'),path=require('node:path');
const {createHash,randomBytes}=require('node:crypto');
const QRCode=require('qrcode-terminal/vendor/QRCode');
const {networks}=require('./mobile-host.cjs');
const fileName='星纬-安卓测试版-0.2.1-07.apk';
const apkHash='52802d5b9921b3b06b13c917c649c74a6470e11d20757a2f0ac8fa51592d29d1';
const versionCode=27,versionName='0.2.1-beta.7';
const num=s=>s.split('.').reduce((x,v)=>(x<<8)|Number(v),0);
function createDownload(folder,interfaces=networks,ttl=600000){
 let server,timer,serial=0;
 function stop(){
  ++serial;clearTimeout(timer);
  const h=server;server=null;
  if(h){h.close();h.closeIdleConnections?.()}
 }
 async function open(address){
  stop();
  const ticket=serial;
  const choices=interfaces(),item=address?choices.find(x=>x.address===address):choices[0];
  if(!item)return {error:'network'};
  let bytes;
  try{bytes=await fs.promises.readFile(path.join(folder,fileName))}catch{return {error:'missing'}}
  if(createHash('sha256').update(bytes).digest('hex')!==apkHash)return {error:'digest'};
  if(ticket!==serial)return {error:'closed'};
  const token=randomBytes(21).toString('base64url');
  const suffix='/'+token+'/Star-Latitude-07.apk';
  const expires=Date.now()+ttl;
  const h=http.createServer({requestTimeout:12000,headersTimeout:8000},(req,res)=>{
   const ip=req.socket.remoteAddress,host=item.address+':'+req.socket.localPort;
   if(ticket!==serial||Date.now()>=expires||!net.isIPv4(ip)||((num(ip)^num(item.address))&num(item.netmask))!==0||
      req.headers.host!==host||req.url!==suffix||!['GET','HEAD'].includes(req.method)){
    res.writeHead(404,{'Connection':'close'});res.end();return
   }
   res.writeHead(200,{'Content-Type':'application/vnd.android.package-archive','Content-Length':bytes.length,
    'Content-Disposition':"attachment; filename=\"Star-Latitude-07.apk\"; filename*=UTF-8''"+encodeURIComponent(fileName),
    'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Connection':'close'});
   res.end(req.method==='HEAD'?undefined:bytes);
  });
  server=h;h.maxConnections=6;
  try{
   await new Promise((resolve,reject)=>{
    h.once('error',reject);h.once('close',()=>reject(new Error('closed')));
    h.listen({host:item.address,port:0,exclusive:true},resolve);
   });
   if(ticket!==serial){h.close();return {error:'closed'}}
   h.on('error',()=>{if(server===h)stop()});
   const url='http://'+item.address+':'+h.address().port+suffix;
   const qr=new QRCode(-1,0);qr.addData(url);qr.make();
   timer=setTimeout(stop,ttl);timer.unref();
   return {versionName,modules:qr.modules,expires,network:item.address,choices:choices.map(({address,name})=>({address,name})),url};
  }catch{if(h===server)stop();return {error:'network'}}
 }
 return {open,stop}
}
module.exports={createDownload,fileName,apkHash,versionCode,versionName};