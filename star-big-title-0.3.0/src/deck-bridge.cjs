'use strict';

const http = require('node:http');
const { randomBytes, randomInt, timingSafeEqual } = require('node:crypto');
const model = require('./deck-model.js');
const { validGrid, deckModel, normalizeProfile, deckState, resolveTurn, allowed } = model;

const HOST = '127.0.0.1';
const PORT = 42887;
const TTL = 43200;
const PAIR_MS = 120000;
const MAX_DEVICES = 16;
const MAX_BODY = 4096;
const guarded = action=>action==='tool.exitseat'||action==='tool.eject';
const MIN_HOLD_MS=1800, MAX_HOLD_MS=5000;
const routes = Object.freeze({
  '/v1/decks/pair':['v','code','device'],
  '/v1/decks/input':['v','id','seq','at','device','control','index','phase','step','action'],
  '/v1/decks/state':['v','device']
});
const exact = (obj,keys)=>!!obj && Object.getPrototypeOf(obj)===Object.prototype &&
  Object.keys(obj).every(k=>keys.includes(k));
const physical = ['family','id','model','type','rows','cols','dials'];
const extraModels = ['MiraBox Stream Dock','Stream Dock','Stream Deck Pedal','Stream Deck Mobile',
  'Corsair G Keys','Corsair Voyager','SCUF Controller','Virtual Stream Deck','Galleon 100 SD'];
const cleanDevice = raw => {
  if (!exact(raw,physical) || !validGrid(raw) || typeof raw.id!=='string' ||
      !/^sl-[0-9a-f]{24}$/.test(raw.id) || !Number.isSafeInteger(raw.type) ||
      raw.type < -1 || raw.type>65535 || typeof raw.model!=='string' || raw.model.length>56) return null;
  const {family,id,type,rows,cols,dials}=raw;
  const identified=model.models.find(d=>d.family===family&&d.model===raw.model)?.model;
  const label=identified || (extraModels.includes(raw.model)?raw.model:
    family==='streamdock'?'MiraBox Stream Dock':'Stream Deck');
  return Object.freeze({family,id,model:label,type,rows,cols,dials});
};
function equal(a,b) {
  if (typeof a!=='string' || typeof b!=='string') return false;
  const x=Buffer.from(a),y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
function respond(res,status,code,extra={}) {
  if (res.writableEnded || res.destroyed) return;
  const payload=JSON.stringify({ok:status===200,code,...extra});
  res.writeHead(status,{
    'Content-Type':'application/json; charset=utf-8',
    'Content-Length':Buffer.byteLength(payload),
    'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",
    'Cross-Origin-Resource-Policy':'same-origin',
    'X-Content-Type-Options':'nosniff',
    Connection:'close'
  });
  res.end(payload);
}
function acceptedHeaders(req,port) {
  const h=req.headers;
  if (req.socket.remoteAddress!==HOST || h.host!==HOST+':'+port) return false;
  if ('origin' in h || 'referer' in h || 'sec-fetch-site' in h || 'x-forwarded-for' in h ||
      'transfer-encoding' in h || 'content-encoding' in h) return false;
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(h['content-type']||'')) return false;
  return /^\d{1,4}$/.test(h['content-length']||'') && Number(h['content-length'])<=MAX_BODY &&
    ['host','authorization','content-length','content-type'].every(k=>(req.headersDistinct[k]?.length||0)<=1);
}
function validEvent(x,now) {
  if (!Number.isSafeInteger(x.seq) || x.seq<1 ||
      typeof x.id!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x.id) ||
      !Number.isSafeInteger(x.at) || Math.abs(x.at-now)>3000 ||
      !Number.isSafeInteger(x.index) || x.index<0 || x.index>63 ||
      x.control!=='key' && x.control!=='dial') return false;
  return x.phase==='press' && !Object.hasOwn(x,'step') ||
    x.control==='key' && (x.phase==='hold'||x.phase==='cancel') && guarded(x.action) && !Object.hasOwn(x,'step') ||
    x.phase==='turn' && x.control==='dial' && (x.step===1||x.step===-1);
}

// Local diagnostics only. Reasons never enter the plugin protocol. Never
// pass raw SDK messages, peer data, tokens or exceptions to the editor.
const feedbackCodes=new Set('OK OPENED UNCHANGED VIEW_BLOCKED VIEW_UNAVAILABLE NO_DISPLAY MAP_INACTIVE FILTERED RATE_LIMITED UNKNOWN_ACTION HOLD_NOT_ALLOWED FAILED UNAVAILABLE STALE OFFLINE LOCKED MENU SEAT QUANTUM POWER_PENDING STATE UNSUPPORTED ACTIONS MIC MUTED LIMIT HOLD BUSY CHANGED DISABLED'.split(' '));
function createDeckBridge({apply, onChange, readState, profiles={}, details, blockedReason, port=PORT}={}) {
  const why=action=>{
    try{const reason=blockedReason?.(action);if(feedbackCodes.has(reason))return reason}catch{}
    return 'DISABLED';
  };
  // Tests bind an OS-assigned ephemeral port. No caller or plugin can change
  // the bind address, choose a network interface or open an arbitrary port.
  if (port!==0 && port!==PORT) throw new TypeError('Reserved local port');
  const sessions=new Map();
  const saved=new Map();
  let server=null, starting=null, closing=null, timer=null;
  let pairing=null, notifyPending=false, changed='', capacity=0, nextWindow=0;
  let applying=false, lastDispatch=-Infinity;
  function running() { return !!server?.listening; }
  function currentPort() { return server?.address()?.port||port; }
  function live(item) {
    try {
      const value=readState?.(item.device);
      if (value && typeof value==='object' && !value.then) return value;
    } catch {}
    return {};
  }
  // Page changes are local display operations. Never synthesize input or
  // rewrite a layout. A deliberate page selection holds until a *different*
  // confirmed mode arrives, even across brief gaps in telemetry.
  const modeOf=value=>model.followModes.includes(value)?value:null;
  function effective(item,input=live(item)) {
    const mode=modeOf(input.follow);
    if(mode&&item.lastMode!==mode){
      item.lastMode=mode;
      const index=item.profile.pages.findIndex(row=>row.follow===mode);
      if(index!==-1)item.page=index;
    }
    const state=deckState(item.device,item.profile,item.page,input);
    // A page, seat, link or permission change invalidates the whole gesture.
    // The identity object stays in the main process and is never serialized.
    const hold=item.hold;
    if (hold && (input.holdContext!==hold.context || item.page!==hold.page ||
        state.keys[hold.index]?.action!==hold.action || !allowed(hold.action,input)
    )) item.hold=null;
    const key=JSON.stringify({...state,revision:0});
    if (key!==item.lastRender) {
      item.lastRender=key;
      item.revision++;
    }
    state.revision=item.revision;
    return state;
  }
  function expire(now) {
    if (pairing && (now>=pairing.expiresAt || now<pairing.start)) pairing=null;
    for (const [id,item] of sessions) {
      if (now>=item.expiresAt || now<item.start) sessions.delete(id);
    }
  }
  function summary() {
    const now=Date.now(); expire(now);
    const devices=Array.from(sessions.values(),item=>{
      const state=effective(item);
      const disabled={};
      if(blockedReason){
        for(const k of state.keys)if(!k.enabled&&k.action!=='none'&&!model.isMeter(k.action))disabled[k.action]??=why(k.action);
        for(const k of state.knobs)if(!k.pressEnabled&&k.press!=='none')disabled[k.press]??=why(k.press);
      }
      return {
        ...(blockedReason?{disabled}:{}),
        ...details?.(item.device),...item.device,paired:true,online:now-item.seen<4200,page:state.page,pages:state.pages,
        revision:state.revision,profile:normalizeProfile(item.device,item.profile),
        lastInput:item.lastInput?{...item.lastInput}:null,state
      };
    });
    return {running:running(),port:currentPort(),pairing:!!pairing,expiresAt:pairing?.expiresAt||0,devices};
  }
  function changedSoon() {
    if (notifyPending || typeof onChange!=='function') return;
    notifyPending=true;
    queueMicrotask(()=>{
      notifyPending=false;
      const data=summary(), key=JSON.stringify(data);
      if (key===changed) return;
      changed=key;
      try { Promise.resolve(onChange(data)).catch(()=>{}); } catch {}
    });
  }
  function beginPair() {
    if (!running()) throw new Error('Deck bridge is stopped');
    const start=Date.now();
    const code=String(randomInt(1000000)).padStart(6,'0');
    pairing={start,code,expiresAt:start+PAIR_MS,remaining:5};
    changedSoon();
    return {code,expiresAt:pairing.expiresAt};
  }
  function edit(id,profile) {
    expire(Date.now());
    const item=sessions.get(id);
    if (!item || !profile || typeof profile!=='object') return null;
    const next=normalizeProfile(item.device,profile);
    if (next.modelId!==item.profile.modelId || item.page>=next.pages.length) item.page=0;
    item.hold=null;
    item.profile=next;
    item.lastMode=null;
    if (typeof profiles!=='function') saved.set(id,next);
    changedSoon();
    return normalizeProfile(item.device,next);
  }
  function page(id,index) {
    expire(Date.now());
    const item=sessions.get(id);
    if (!item || !Number.isSafeInteger(index) || index<0 || index>=item.profile.pages.length) return false;
    item.hold=null;
    item.page=index;
    item.lastMode=modeOf(live(item).follow)||item.lastMode;
    changedSoon();
    return true;
  }
  function revoke(id) {
    const removed=sessions.delete(id);
    changedSoon();
    return removed;
  }
  function pair(res,data,device,now) {
    if (!pairing) return respond(res,403,'closed');
    if (!equal(pairing.code,data.code)) {
      if (--pairing.remaining<=0) pairing=null;
      changedSoon();
      return respond(res,403,'denied');
    }
    pairing=null;
    if (sessions.size>=MAX_DEVICES && !sessions.has(device.id)) {
      changedSoon(); return respond(res,429,'limit');
    }
    const profile=normalizeProfile(device,typeof profiles==='function'?profiles(device):
      saved.get(device.id) || (Object.hasOwn(profiles||{},device.id) ? profiles[device.id] : undefined));
    const token=randomBytes(32).toString('base64url');
    const item={device,profile,token,seq:0,page:0,revision:0,lastRender:'',
      start:now,expiresAt:now+TTL*1000,seen:now,ids:new Map(),lastInput:null,lastAction:-Infinity};
    sessions.set(device.id,item);
    changedSoon();
    respond(res,200,'paired',{token,ttl:TTL,state:effective(item)});
  }
  async function input(res,item,data,now) {
    if (!validEvent(data,now)) return respond(res,400,'invalid');
    const eventId=data.id.toLowerCase();
    for (const [id,t] of item.ids) if (now-t>6500) item.ids.delete(id);
    if (data.seq<=item.seq || item.ids.has(eventId)) return respond(res,409,'duplicate');
    const {control,index,phase,step}=data;
    const context=live(item), state=effective(item,context);
    const held=item.hold;
    // Every new input consumes the pending gesture, even a wrong release.
    item.hold=null;
    if (phase==='cancel') {
      item.seq=data.seq;item.ids.set(eventId,now);
      return respond(res,200,'canceled',{state});
    }
    const raw=control==='key'?state.keys[index]?.action:state.knobs[index]?.[phase];
    if (!raw || raw==='none') return respond(res,409,'unassigned');
    const action=phase==='turn'?resolveTurn(raw,step):raw;
    const record=(ok,reason,page=state.page)=>{
      item.lastInput={control,index,phase,action,page,at:now,ok,
        ...(feedbackCodes.has(reason)?{reason}:{}),
        ...(phase==='turn'?{step}:{}),
        ...(control==='key'?{row:Math.floor(index/state.cols),column:index%state.cols}:{})};
      changedSoon();
    };
    function refuse(status,code,reason,body){
      record(false,reason);
      return respond(res,status,code,body);
    }
    if ((Object.hasOwn(data,'action')||item.profile.pages.some(row=>row.follow)) && data.action!==raw) return refuse(409,'changed','CHANGED');
    const protectedKey=guarded(action);
    if (protectedKey && (control!=='key' || data.action!==action ||
        !context.holdContext || typeof context.holdContext!=='object')) return refuse(409,'disabled',why(action),{state});
    if (protectedKey) {item.seq=data.seq;item.ids.set(eventId,now);}
    if (!allowed(action,context)) return refuse(409,'disabled',why(action),{state});
    if (phase==='hold') {
      if (!protectedKey) return respond(res,400,'invalid');
      item.hold={context:context.holdContext,page:item.page,index,action,start:performance.now()};
      return respond(res,200,'holding',{state});
    }
    if (protectedKey) {
      if (!held || held.index!==index || held.action!==action || held.page!==item.page ||
          held.context!==context.holdContext) return refuse(409,'hold_required','HOLD',{state});
      const elapsed=performance.now()-held.start;
      if (elapsed<MIN_HOLD_MS) return refuse(409,'hold_short','HOLD',{state});
      if (elapsed>MAX_HOLD_MS) return refuse(409,'hold_expired','HOLD',{state});
    }
    // Paging one physical surface never consumes another surface's dispatch
    // slot. Game inputs keep the global guard; nothing is queued or replayed.
    const local=action==='page.next' || action==='page.prev';
    if (now-item.lastAction<70 || !local && (applying || now-lastDispatch<35)) return refuse(429,'busy','BUSY');
    item.seq=data.seq;
    item.ids.set(eventId,now);
    item.lastAction=now;
    if (!local) lastDispatch=now;
    const page=item.page;
    let success=true,reason;
    if (local) {
      item.page=(page+(action==='page.next'?1:-1)+state.pages)%state.pages;
    } else {
      if (typeof apply!=='function') return respond(res,409,'unavailable');
      applying=true;
      try {
        const result=await apply(action,item.device,protectedKey?held.context:undefined);
        success=result!==false && result?.ok!==false;
        reason=result?.reason;
      } catch { success=false; }
      finally { applying=false; }
    }
    if (sessions.get(item.device.id)!==item) return respond(res,401,'ended');
    record(success,reason,page);
    respond(res,success?200:409,success?'ok':'rejected',{state:effective(item)});
  }
  async function handle(req,res) {
    const now=Date.now();
    if (now>=nextWindow || now+1000<nextWindow) {capacity=72;nextWindow=now+1000;}
    if (--capacity<0) return respond(res,429,'busy');
    if (req.method!=='POST' || !Object.hasOwn(routes,req.url)) return respond(res,404,'route');
    if (!acceptedHeaders(req,currentPort())) return respond(res,403,'blocked');
    const chunks=[];
    let size=0;
    for await (const chunk of req) {
      size+=chunk.length;
      if (size>MAX_BODY) return respond(res,413,'size');
      chunks.push(chunk);
    }
    let data;
    try { data=JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch {}
    if (!exact(data,routes[req.url]) || data.v!==1) return respond(res,400,'invalid');
    const device=cleanDevice(data.device);
    if (!device) return respond(res,400,'device');
    const at=Date.now();
    expire(at);
    if (req.url==='/v1/decks/pair') return pair(res,data,device,at);
    const item=sessions.get(device.id);
    if (!item || !equal('Bearer '+item.token, req.headers.authorization) ||
        !physical.every(k=>device[k]===item.device[k])) return respond(res,401,'expired');
    item.seen=at;
    if (req.url==='/v1/decks/input') return input(res,item,data,at);
    const state=effective(item);
    changedSoon();
    respond(res,200,'ok',{state});
  }
  async function start() {
    if (closing) await closing;
    if (starting) return starting;
    if (running()) return summary();
    const candidate=http.createServer({maxHeaderSize:4096,headersTimeout:3500,requestTimeout:4500},(req,res)=>{
      handle(req,res).catch(()=>respond(res,400,'invalid'));
    });
    candidate.maxConnections=32;
    candidate.maxRequestsPerSocket=1;
    candidate.setTimeout(5000,socket=>socket.destroy());
    candidate.on('clientError',(_error,socket)=>socket.destroy());
    candidate.on('upgrade',(_req,socket)=>socket.destroy());
    server=candidate;
    starting=new Promise((resolve,reject)=>{
      const fail=error=>{server=null;reject(error);};
      candidate.once('error',fail);
      candidate.listen({port,host:HOST,exclusive:true},()=>{
        candidate.off('error',fail);
        candidate.on('error',()=>{void stop();});
        timer=setInterval(changedSoon,1100);
        timer.unref?.();
        changedSoon();
        resolve(summary());
      });
    });
    try {return await starting;} finally {starting=null;}
  }
  async function stop() {
    if (starting) await starting.catch(()=>{});
    if (closing) return closing;
    const previous=server;
    server=null;
    pairing=null;
    clearInterval(timer);
    timer=null;
    sessions.clear();
    changedSoon();
    if (previous) {
      closing=new Promise(resolve=>{previous.close(resolve);previous.closeAllConnections();});
      try {await closing;} finally {closing=null;}
    }
  }
  return Object.freeze({start,stop,beginPair,summary,edit,page,revoke});
}

module.exports = {createDeckBridge,...model};
