'use strict';

const path = require('node:path');
const fs = require('node:fs');
const {Controller} = require('./adapter.cjs');
const {validId} = require('./devices.cjs');
const {icons} = require('./actions.cjs');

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
  const cache=new Map();
  return (icon,skin,active,enabled=true)=>{
    if (!icons.includes(icon) || !ids.includes(skin)) throw new Error('Unrecognized icon');
    const file=skin+(!enabled?'-dim':active?'-on':'')+'/'+icon+'.png';
    if (!cache.has(file) && cache.size>=96) cache.delete(cache.keys().next().value);
    if (!cache.has(file)) cache.set(file,'data:image/png;base64,'+fs.readFileSync(path.join(base,file)).toString('base64'));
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
