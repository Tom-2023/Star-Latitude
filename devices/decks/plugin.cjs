'use strict';

const path = require('node:path');
const fs = require('node:fs');
const {Controller} = require('./adapter.cjs');
const {validId} = require('./devices.cjs');
const {icons} = require('./actions.cjs');
const live = require('./state-keys.cjs');

function argumentsFor(args) {
  if (!Array.isArray(args) || args.length<8 || args.length%2) throw new Error('Plugin registration');
  const flag=(name,index)=> {
    const i=args.indexOf(name);
    return args[(i===-1?index:i)+1];
  };
  const port=Number(flag('-port',0)),uuid=flag('-pluginUUID',2),event=flag('-registerEvent',4);
  if (!Number.isSafeInteger(port) || port<1 || port>65535 || !validId(uuid) ||
      event!=='registerPlugin') throw new Error('Plugin registration');
  const info=JSON.parse(flag('-info',6));
  return {port,uuid,event,devices:Array.isArray(info?.devices)?info.devices:[]};
}
const {ids}=require('./brand-list.cjs');
function artReader(base) {
  const cache=new Map(),groups=new Map();
  const compact=fs.existsSync(path.join(base,ids[0]+'.bin'));
  function read(group,icon) {
    if(!compact)return fs.readFileSync(path.join(base,group,icon+'.png'));
    if(!groups.has(group)){
      // Only the active maker's neutral, lit and dim rows stay hot.
      if(groups.size>=3)groups.delete(groups.keys().next().value);
      groups.set(group,fs.readFileSync(path.join(base,group+'.bin')));
    }
    const b=groups.get(group),i=icons.indexOf(icon)*4;
    const start=b.readUInt32LE(i),end=b.readUInt32LE(i+4);
    if(start<4*(icons.length+1)||end>b.length||start+24>end||b.readUInt32BE(start)!==0x89504e47)
      throw new Error('Invalid key graphic');
    return b.subarray(start,end);
  }
  let lastSkin='',atlas;
  return (icon,skin,active,enabled=true,status,style)=>{

    if (!icons.includes(icon) || !ids.includes(skin)) throw new Error('Unrecognized icon');
    const health=icon==='tool.shield'?style?.shieldHealth:null;
    const suffix=health?'/h/'+JSON.stringify([health.total,health.faces]):'';
    function picture(key,png) {
      if(cache.size>=96)cache.delete(cache.keys().next().value);
      if(health)png=require('./shield-paint.cjs').paint(png,skin,health);
      cache.set(key,'data:image/png;base64,'+png.toString('base64'));
    }
    let slot=live.index(icon,enabled,status,style);
    if(slot>=0){
      if(lastSkin!==skin){
        const filename=path.join(base,skin+'-live.bin');
        atlas=fs.existsSync(filename)?fs.readFileSync(filename):null;lastSkin=skin;
      }
      if(atlas){
        const count=atlas.readUInt32LE(0)/4-1;
        if(count!==live.rows.length&&count!==live.baseSize&&count!==live.nativeSize)throw new Error('Invalid status atlas');
        if(slot>=count){
          slot=live.index(icon,enabled,status);
          if(slot<0){
            const group=skin+(enabled?'':'-dim'),file=group+'/'+icon;
            if(!cache.has(file))picture(file,read(group,icon));
            return cache.get(file);
          }
        }
        const key=skin+'/live/'+slot+suffix;
        if(!cache.has(key)){
          const a=atlas.readUInt32LE(slot*4),b=atlas.readUInt32LE(slot*4+4);
          if(a<4*(1+count)||a+24>b||b>atlas.length||atlas.readUInt32BE(a)!==0x89504e47)
            throw new Error('Invalid status graphic');
          picture(key,atlas.subarray(a,b));
        }
        return cache.get(key);
      }
    }
    const group=skin+(!enabled?'-dim':active?'-on':''),file=group+'/'+icon+suffix;
    if (!cache.has(file)) picture(file,read(group,icon));
    return cache.get(file);
  };
}
function connect({family,args,WebSocket,artwork,client,onClose=()=>{}}) {
  const reg=argumentsFor(args);
  const ws=new WebSocket('ws://127.0.0.1:'+reg.port,{maxPayload:262144,perMessageDeflate:false,
    handshakeTimeout:5000,followRedirects:false});
  const send=data=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));};
  const controller=new Controller({family,send,artwork,client});
  for (const info of reg.devices) if (info?.isConnected!==false) controller.register(info.id,info);
  let interval;
  ws.once('open',()=>{
    send({event:reg.event,uuid:reg.uuid});
    interval=setInterval(()=>controller.refresh(),950);
    interval.unref?.();
  });
  ws.on('message',(chunk,binary)=>{
    if (binary) return;
    let message;
    try { message=JSON.parse(chunk.toString('utf8')); } catch {return;}
    controller.event(message).catch(()=>ws.close());
  });
  ws.on('error',()=>ws.terminate());
  ws.once('close',()=>{
    clearInterval(interval);
    controller.close();
    onClose();
  });
  return {ws,controller};
}
function launch(family) {
  // The distributable contains its pinned WebSocket package locally.
  process.env.WS_NO_BUFFER_UTIL='1';
  process.env.WS_NO_UTF_8_VALIDATE='1';
  const WebSocket=require('./ws/index.js');
  return connect({family,WebSocket,args:process.argv.slice(2),
    artwork:artReader(path.join(__dirname,'..','keys'))});
}
module.exports={connect,argumentsFor,artReader,launch};
