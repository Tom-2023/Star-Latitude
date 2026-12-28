'use strict';

const { DeckClient } = require('./client.cjs');
const { validId, identify, controlFrom } = require('./devices.cjs');

const validContext = validId;
const guarded = action => action==='tool.exitseat' || action==='tool.eject';
const families = ['streamdeck','streamdock'];
const {resolve}=require('./brand-list.cjs');
const fallbacks = Object.freeze({invalid:'?',pairing:'···',expired:'PIN',offline:'—',denied:'!',limited:'…'});
const hardware = family=>'com.starlatitude.' + family;
// A transient action context, dimensions or a public model string cannot
// identify a physical board. Require a non-placeholder vendor ID and a
// matching native registration, even if an inspector override hides changes.
function registration(family,raw,info) {
  if (!validId(raw) || !raw.trim() || raw===info?.name || /^(unknown|none|null|undefined|default|0+|[0-9]{1,3})$/i.test(raw)) return '';
  const native=identify(family,raw,info);
  if (!native || !Number.isSafeInteger(info?.type) && !info?.size) return '';
  return JSON.stringify([native,info?.size?.rows,info?.size?.columns,info?.size?.dials,info?.dials]);
}

// The wire-level context is only a transient routing handle from the vendor.
// It is not a device ID and must never be stored as the user's control layout.
class Controller {
  constructor({family,send,artwork,client = device => new DeckClient(device),now=Date.now}) {
    if (!families.includes(family)) throw new TypeError('Unknown adapter');
    this.family=family;
    this.strip=family==='streamdock'?require('./n4-strip.cjs'):null;
    this.prefix=hardware(family);
    this.send=send;
    this.artwork=artwork;
    this.client=client;
    this.now=now;
    this.devices=new Map();
    this.slots=new Map();
    this.stopped=false;
  }
  register(raw, info={}) {
    if (this.stopped || !validId(raw)) return;
    if (info?.isConnected===false) return this.unplug(raw);
    const stamp=registration(this.family,raw,info);
    let ctx = this.devices.get(raw);
    if (ctx?.detached) {
      // Require a matching physical registration. Do not restore authorization
      // merely from another key/slot number, a similar model, or a new process.
      const reg=identify(this.family,raw,info,ctx.choice);
      if (!stamp || stamp!==ctx.stamp || !reg || !ctx.client?.paired || JSON.stringify(reg)!==JSON.stringify(ctx.reg)) {
        this.detach(raw);
        ctx=null;
      } else ctx.detached=false;
    }
    if (!ctx) {
      if (this.devices.size>=24) return;
      ctx={raw,info,choice:{},reg:null,client:null,slots:new Set()};
      this.devices.set(raw,ctx);
    }
    ctx.info=info || {};
    ctx.stamp=stamp;
    this.configure(ctx,ctx.choice);
    return ctx;
  }
  configure(ctx,choice) {
    const reg=identify(this.family,ctx.raw,ctx.info,choice);
    if (reg && ctx.reg && JSON.stringify(reg)===JSON.stringify(ctx.reg)) return;
    clearTimeout(ctx.expire);
    if (ctx.client) {
      ctx.client.removeAllListeners('display');
      ctx.client.reset();
      ctx.client=null;
    }
    ctx.reg=reg;
    ctx.iconsOnly=false;
    ctx.choice=choice;
    if (reg) {
      ctx.client=this.client(reg.device);
      ctx.client.on('display',()=>{
        clearTimeout(ctx.expire);
        ctx.stale=false;
        if (ctx.detached) {
          if (!ctx.client.paired) this.detach(ctx.raw);
          return;
        }
        if(!ctx.client.paired)ctx.iconsOnly=false;
        if (ctx.client.state?.strip || ctx.client.state?.meters) {
          // Do not retain a last-known warning or health reading if a local
          // request stalls. The next accepted snapshot restores the display.
          ctx.expire=setTimeout(()=>{ctx.stale=true;this.render(ctx);},1600);
          ctx.expire.unref?.();
        }
        this.render(ctx);
      });
    }
    this.render(ctx);
  }
  unplug(raw) {
    const ctx=this.devices.get(raw);
    if (!ctx?.stamp||!ctx.client?.paired||!ctx.client.suspend) return this.detach(raw);
    clearTimeout(ctx.expire);
    for (const slot of ctx.slots) this.remove(slot);
    ctx.detached=true;
    ctx.client.suspend();
  }
  detach(raw) {
    const ctx=this.devices.get(raw);
    if (!ctx) return;
    clearTimeout(ctx.expire);
    for (const slot of ctx.slots) { this.stopHold(slot); this.clearStrip(slot); this.slots.delete(slot.id); }
    ctx.slots.clear();
    ctx.client?.removeAllListeners('display');
    ctx.client?.reset();
    this.devices.delete(raw);
  }
  close() {
    this.stopped=true;
    for (const raw of this.devices.keys()) this.detach(raw);
  }
  isN4Pro(ctx) {
    const d=ctx.reg?.device,s=ctx.client?.state;
    return this.family==='streamdock' && s?.model==='MiraBox N4 Pro' && s.rows===2 && s.cols===5 && s.dials===4 &&
      (d?.model==='MiraBox N4 Pro'||s.modelId==='n4pro'&&['MiraBox Stream Dock','Stream Dock'].includes(d?.model));
  }
  dialGeometry(slot) {
    if(slot.kind!=='dial'||!this.strip||!this.isN4Pro(slot.ctx)||!this.slotControl(slot))return;
    return this.strip.geometry(slot.payload,true);
  }
  slotControl(slot,payload=slot.payload) {
    const {ctx,kind}=slot;
    const state=ctx.client?.state;
    if (!ctx.reg || !state) return controlFrom(ctx.reg,kind,payload);
    let rowOffset=ctx.reg.rowOffset;
    if (this.family==='streamdock' && ['n4','n4pro'].includes(state.modelId) &&
        [5,'5'].includes(ctx.info?.size?.columns) && [3,'3'].includes(ctx.info.size.rows) && ctx.choice.profile!=='n4') rowOffset=1;
    const device={...ctx.reg.device,rows:state.rows,cols:state.cols,dials:state.dials};
    const result=controlFrom({device,rowOffset},kind,payload);
    // Firmware may count the bottom key row first. This is the only
    // translation, shared by artwork, inspector and all button events.
    if(result && kind==='key' && this.isN4Pro(ctx) && state.nativeRows!==true) {
      result.index=result.index<5 ? result.index+5 : result.index-5;
    }
    return result;
  }
  // Emergency keys require a deliberate press, a server-acknowledged
  // hold and a release on the very same key. Timers only change the
  // caption or disarm. They must never execute a game action.
  stopHold(slot) {
    const h=slot.hold;
    if(!h)return;
    slot.hold=null;
    clearTimeout(h.notice);
    clearTimeout(h.timeout);
    h.canceled=true;
    if(h.accepted&&h.client.ready&&h.client.binding('key',h.index,'cancel')===h.action)
      void h.client.input({control:'key',index:h.index,phase:'cancel'});
  }
  async beginHold(slot,control,action) {
    const {client}=slot.ctx;
    const h={client,index:control.index,page:client.state?.page,action,start:this.now()};
    slot.hold=h;
    h.accepted=await client.input({...control,phase:'hold'});
    // A rapid release or unplug can precede acknowledgement.
    if(h.canceled) {
      if(h.accepted&&client.ready&&client.binding('key',h.index,'cancel')===action)
        void client.input({...control,phase:'cancel'});
      return;
    }
    if(!h.accepted || this.slots.get(slot.id)!==slot || slot.ctx.client!==client) {
      this.stopHold(slot);
      return;
    }
    const paint=()=>{if(slot.hold===h&&this.slots.get(slot.id)===slot)this.show(slot);};
    h.notice=setTimeout(paint,Math.max(1,2005-(this.now()-h.start)));
    h.timeout=setTimeout(()=>{if(slot.hold===h){this.stopHold(slot);this.show(slot);}},Math.max(1,4800-(this.now()-h.start)));
    h.notice.unref?.();h.timeout.unref?.();
    paint();
  }
  async releaseHold(slot,payload) {
    const h=slot.hold,client=slot.ctx.client;
    if(!h)return;
    const elapsed=this.now()-h.start;
    const valid=h.accepted && client===h.client && client.ready && elapsed>=2000 && elapsed<4800 &&
      h.page===client.state?.page && h.index===this.slotControl(slot)?.index &&
      h.index===this.slotControl(slot,payload)?.index && client.binding('key',h.index,'press')===h.action;
    if(!valid){this.stopHold(slot);this.show(slot);return;}
    slot.hold=null;
    clearTimeout(h.notice);clearTimeout(h.timeout);
    this.show(slot);
    const ok=await client.input({control:'key',index:h.index,phase:'press'});
    if(!ok&&this.slots.get(slot.id)===slot)this.send({event:'showAlert',context:slot.id});
  }
  clearStrip(slot) {
    clearTimeout(slot.timer);
    slot.timer=null;
    slot.stripDraw=false;
    slot.pulseUntil=slot.coolUntil=0;
    slot.page=undefined;
  }
  canSwitch(ctx) {
    return !!(this.strip && ctx.client?.paired && ctx.client.state?.strip &&
      [...ctx.slots].some(s=>this.dialGeometry(s)));
  }
  showStrip(slot,ctx,data,index,send) {
    const size=this.dialGeometry(slot);
    if (ctx.iconsOnly || !data?.strip || !size) return false;
    const now=this.now();
    if (slot.page!=null && slot.page!==data.page) {
      slot.pulseUntil=index===3?now+1180:0;
      slot.coolUntil=0;
    }
    slot.page=data.page;
    if (slot.confirmed) {
      slot.confirmed=false;
      slot.pulseUntil=now+(index===3?1180:780);
    }
    const expanded=now<slot.pulseUntil;
    const info=this.strip.cell(data,index,expanded,slot.statusTab);
    if (!info) return false;
    const {width,height}=size;
    const key=JSON.stringify([info,width,height]);
    clearTimeout(slot.timer);
    slot.timer=null;
    if (slot.draw!==key && now>=slot.coolUntil) {
      const image='data:image/svg+xml;charset=utf8,'+encodeURIComponent(this.strip.svg(info,width,height));
      send('setImage',{image,target:0});
      // The artwork already includes both lines. The plugin owns this title,
      // never the user's other actions or the host's title preferences.
      if (!slot.stripDraw) send('setTitle',{target:0,title:''});
      slot.stripDraw=true;
      slot.draw=key;
      slot.coolUntil=now+125;
    }
    // Coalesce rapid updates per context. Send only a settled frame after
    // emphasis. The timer never queues or dispatches hardware input.
    const wake=slot.draw!==key?slot.coolUntil:expanded?slot.pulseUntil:0;
    if (wake>now) {
      slot.timer=setTimeout(()=>{
        if (!this.stopped&&this.slots.get(slot.id)===slot) this.show(slot);
      },wake-now+1);
      slot.timer.unref?.();
    }
    return true;
  }
  show(slot) {
    const {id:context,ctx,kind}=slot;
    const client=ctx.client;
    const data=client?.state;
    const ctl=this.slotControl(slot);
    const binding=data && ctl ? (kind==='key'?data.keys:data.knobs)[ctl.index] : null;
    const lang=data?.lang||'zh';
    let title,icon,enabled=false,active=false;
    const page = data ? (data.page+1)+'/'+data.pages : '';
    const h=slot.hold;
    if(h&&(client!==h.client||ctx.stale||h.page!==data?.page||h.index!==ctl?.index||!binding?.enabled||binding.action!==h.action))this.stopHold(slot);
    if (binding) {
      title=binding.label;
      if (kind==='key') {
        enabled=binding.enabled;
        active=enabled && binding.active;
        icon=binding.icon;
      } else {
        icon=binding.turn==='none'?binding.press:binding.turn;
        enabled=binding.turn!=='none' && binding.turnEnabled ||
          binding.press!=='none' && binding.pressEnabled;
        if (binding.turn==='page.turn' && this.family==='streamdock') title=page;
      }
      if (!enabled && icon!=='none') title='· '+title;
      if(kind==='key'&&enabled&&guarded(binding.action)){
        const ready=slot.hold?.accepted&&this.now()-slot.hold.start>=2000;
        title=slot.hold?(ready?(lang==='en'?'RELEASE':'松开确认'):(lang==='en'?'HOLD 2s':'按住 2 秒')):
          (binding.action==='tool.eject'?(lang==='en'?'EJECT 2s':'弹射 2秒'):(lang==='en'?'EXIT 2s':'离席 2秒'));
      }
    } else {
      icon='none';
      title=client?.paired && !ctl ? '?' : (fallbacks[client?.status]||'PIN');
    }
    const send=(event,payload)=>this.send({event,context,payload});
    if(kind==='key'&&binding?.action.startsWith('read.')) {
      const reading=!ctx.stale&&data.meters?data.meters:{phase:'waiting'};
      const key=JSON.stringify(['meter',binding.action,data.maker,lang,reading.phase,reading[binding.action.slice(5)]]);
      if(slot.draw===key)return;
      const art=require('./readouts.cjs').svg(binding.action,reading,data.maker,lang);
      send('setImage',{target:0,image:'data:image/svg+xml;charset=utf8,'+encodeURIComponent(art)});
      if(!slot.meter)send('setTitle',{target:0,title:''});
      slot.meter=true;
      slot.draw=key;
      return;
    }
    slot.meter=false;
    if (kind==='dial'&&binding&&data.strip&&!ctx.stale) {
      try {
        if (this.showStrip(slot,ctx,data,ctl.index,send)) return;
      } catch { /* Dynamic rendering is optional; keep the original icon. */ }
    }
    if (slot.stripDraw||slot.timer) this.clearStrip(slot);
    const color=resolve(data?.maker);
    const status=kind==='key'&&!ctx.stale?binding?.status:'unknown';
    if (ctx.stale&&binding){active=false;enabled=false;title=lang==='zh'?'离线':'OFFLINE';}
    // Meter-only updates do not invalidate unrelated keys or stale/offline tiles.
    let style;
    if (!ctx.stale && kind==='key') {
      if (icon==='gear.toggle'||icon==='tool.gear'){
        // One line in the reserved lower third even when the key is disabled.
        title=lang==='en'?'GEAR':'起落架';
        if(!['on','off','pending'].includes(status))active=false;
        style={gearKind:data?.gearKind,lang};
      }
      else if (icon==='tool.shield') style={shieldHealth:data?.shieldHealth};
    }
    if(ctx.stale&&kind==='key'&&(icon==='gear.toggle'||icon==='tool.gear'))style={lang};
    if (!ctx.stale && kind==='key' && !enabled && slot.blocked && slot.blocked===binding?.action)
      title=lang==='en'?'N/A':'不可用';
    const key=JSON.stringify([title,icon,color,active,enabled,page,lang,status,style]);
    if (slot.draw===key) return;
    const image=this.artwork(icon,color,active,enabled,status,style);
    if (kind==='dial' && this.family==='streamdeck') {
      send('setFeedback',{title,icon:image,value:binding?.turn==='page.turn'?page:''});
    } else {
      send('setImage',{target:0,image});
      send('setTitle',{target:0,title});
    }
    slot.draw=key;
  }
  inspect(slot) {
    if (!slot.inspected) return;
    const {ctx}=slot;
    const {client}=ctx;
    const state=client?.state;
    const ctl=this.slotControl(slot);
    const status=client?.status || 'layout';
    const device=state || ctx.reg?.device;
    // Only a fixed UI snapshot returns to the inspector, never the pair
    // response, current code, token, other device names or authorization.
    const payload={
      type:'status',family:this.family,status,paired:!!client?.paired,
      model:device?.model||'',rows:device?.rows||0,cols:device?.cols||0,dials:device?.dials||0,
      page:state?state.page+1:0,pages:state?.pages||0,
      index:ctl?.index??-1,kind:slot.kind,
      ...(this.canSwitch(ctx)?{stripMode:ctx.iconsOnly?'icons':'dynamic'}:{})
    };
    const key=JSON.stringify(payload);
    if (slot.preview===key) return;
    this.send({event:'sendToPropertyInspector',action:slot.action,context:slot.id,payload});
    slot.preview=key;
  }
  render(ctx) {
    for (const slot of ctx.slots) {
      this.show(slot);
      this.inspect(slot);
    }
  }
  remove(slot) {
    this.stopHold(slot);
    this.clearStrip(slot);
    slot.ctx.slots.delete(slot);
    this.slots.delete(slot.id);
  }
  add(packet) {
    const {action,context,device,payload}=packet;
    if (!validId(device) || !validContext(context) || !payload ||
        payload.isInMultiAction || payload.isInKeyLogicAction || this.slots.size>1536) return;
    const kind=action===this.prefix+'.key'?'key':action===this.prefix+'.dial'?'dial':'';
    if (!kind || !payload.coordinates || ['SecondaryScreen','Information','Card'].includes(payload.controller)) return;
    const ctx=this.devices.get(device)||this.register(device);
    if (!ctx || ctx.detached) return;
    const previous=this.slots.get(context);
    // Vendor feedback targets a context only. Never transfer it to another
    // board while live; wait for willDisappear and a fresh willAppear.
    if (previous && previous.ctx!==ctx) return;
    if (previous) this.remove(previous);
    const slot={
      id:context,ctx,kind,action,payload:{coordinates:payload.coordinates,controller:payload.controller,
        width:payload.width,height:payload.height},coolUntil:0,pulseUntil:0,
      draw:'',preview:'',held:false,last:-Infinity,inspected:false
    };
    this.slots.set(context,slot);
    ctx.slots.add(slot);
    this.show(slot);
    if (ctx.client?.paired && ctx.slots.size===1) void ctx.client.refresh();
  }
  async inspector(slot, payload) {
    if (!payload || typeof payload!=='object') return;
    slot.inspected=true;
    slot.preview='';
    const {ctx}=slot;
    if (payload.type==='forget') ctx.client?.reset();
    if (payload.type==='stripMode' && (payload.mode==='icons'||payload.mode==='dynamic') &&
        this.canSwitch(ctx) && ctx.iconsOnly!==(payload.mode==='icons')) {
      // Local, session-only display override. No binding or credential changes.
      ctx.iconsOnly=payload.mode==='icons';
      this.render(ctx);
      return;
    }
    if (payload.type==='pair' && !ctx.client?.paired && !ctx.client?.busy) {
      const opts={profile:payload.profile,rows:payload.rows,cols:payload.cols,dials:payload.dials};
      this.configure(ctx,opts);
      if (ctx.client) await ctx.client.pair(payload.code);
    }
    if (!this.stopped && this.slots.get(slot.id)===slot) this.inspect(slot);
  }
  refresh() {
    for(const ctx of this.devices.values()) {
      if (ctx.slots.size && ctx.client?.paired) void ctx.client.refresh();
    }
  }
  async event(packet) {
    if (this.stopped || !packet || typeof packet!=='object') return;
    const {action,context,event,device,payload}=packet;
    switch(event) {
      case 'deviceDidChange':
        if (this.devices.get(device)?.detached) return;
        // fall through
      case 'deviceDidConnect':
        this.register(device,packet.deviceInfo);
        return;
      case 'deviceDidDisconnect': this.unplug(device); return;
      case 'willAppear': this.add(packet); return;
    }
    const slot=this.slots.get(context);
    if (!slot || slot.action!==action || device!==undefined && slot.ctx.raw!==device) return;
    switch(event) {
      case 'willDisappear': this.remove(slot); return;
      case 'didReceiveSettings':
      case 'titleParametersDidChange':
        if (this.strip&&slot.kind==='dial'&&(!slot.payload.controller||slot.payload.controller==='Knob')&&
            payload&&typeof payload==='object'&&(!payload.controller||payload.controller==='Knob')&&
            !payload.isInMultiAction&&!payload.isInKeyLogicAction&&
            ('width' in payload||'height' in payload)) {
          const previous=this.strip.geometry(slot.payload,true);
          if (payload.controller==='Knob')slot.payload.controller='Knob';
          slot.payload.width=payload.width;
          slot.payload.height=payload.height;
          const next=this.strip.geometry(slot.payload,true);
          if (previous?.width!==next?.width||previous?.height!==next?.height) slot.coolUntil=0;
          this.show(slot);
          this.inspect(slot);
        }
        return;
      case 'propertyInspectorDidAppear': slot.inspected=true; slot.preview=''; this.inspect(slot); return;
      case 'propertyInspectorDidDisappear': slot.inspected=false; return;
      case 'sendToPlugin': return this.inspector(slot,payload);
    }
    if (!device) return;
    const key=slot.kind==='key';
    if (event===(key?'keyUp':'dialUp')) {
      // Some Stream Dock hosts omit payload entirely on release. A release
      // without verifiable coordinates can clear a latch, never confirm a hold.
      if (!payload && this.family!=='streamdock') return;
      if (payload?.isInMultiAction || payload?.isInKeyLogicAction) return;
      if (payload?.coordinates) {
        const at=this.slotControl(slot,payload),expected=this.slotControl(slot);
        if (!at || !expected || at.index!==expected.index || at.control!==expected.control) {
          if (slot.hold) this.stopHold(slot);
          return;
        }
      }
      slot.held=false;
      if (slot.blocked) {slot.blocked=null;this.show(slot);}
      if(key&&slot.hold) {
        if (!payload?.coordinates) {this.stopHold(slot);this.show(slot);return;}
        return this.releaseHold(slot,payload);
      }
      return;
    }
    if (!payload || typeof payload!=='object' || Array.isArray(payload) ||
        payload.isInMultiAction || payload.isInKeyLogicAction || payload.isRepeat || payload.repeat) return;
    const turn=event==='dialRotate' && !key;
    if (!turn && event!==(key?'keyDown':'dialDown')) return;
    const ticks=this.family==='streamdock' && typeof payload.ticks==='string' &&
      /^-?[1-9]\d{0,2}$/.test(payload.ticks)?Number(payload.ticks):payload.ticks;
    if (turn && (payload.pressed || slot.held || !Number.isSafeInteger(ticks) || !ticks)) return;
    const {client}=slot.ctx;
    const expected=this.slotControl(slot);
    // Only use willAppear metadata for omitted coordinates on a known
    // N4 Pro slot with the same vendor device, action and context. Never
    // override coordinates actually reported by the host.
    const cached=this.isN4Pro(slot.ctx) && !Object.hasOwn(payload,'coordinates');
    const control=this.slotControl(slot,cached?{...payload,coordinates:slot.payload.coordinates}:payload);
    if (!client || !expected || !control || expected.index!==control.index ||
        expected.control!==control.control) return;
    if (!turn && slot.held) return;
    if (!client.ready || this.now()-slot.last<75) return;
    const phase=turn?'turn':'press';
    const bound=client.binding(control.control,control.index,phase);
    if (cached && guarded(bound)) return;
    if (!turn) slot.held=true;
    slot.last=this.now();
    if(!key&&!turn&&control.index===3&&slot.stripDraw&&client.state?.strip?.mode==='systems'&&
        client.state.knobs[3]?.press==='none'&&client.state.knobs[3]?.turn==='page.turn'){
      // An empty press in this panel cycles four local, read-only views.
      slot.statusTab=((slot.statusTab||0)+1)%4;
      slot.confirmed=true;
      this.show(slot);
      return;
    }
    const input={...control,phase,...(turn?{step:Math.sign(ticks)}:{})};
    if (!bound || typeof bound==='string'&&bound.startsWith('read.')) {
      const entry=key && client.state?.keys?.[control.index];
      if(this.family==='streamdock' && entry?.action && !entry.enabled &&
          entry.action!=='none' && !entry.action.startsWith('read.')) {
        slot.blocked=entry.action;
        this.show(slot);
        this.send({event:'showAlert',context});
      }
      return;
    }
    if (guarded(bound)) {
      if(key&&!turn)return this.beginHold(slot,control,bound);
      return;
    }
    // Never replay, queue or expand an input. A failed request requires a
    // confirmed refresh and another deliberate physical action.
    // Highlight only the state returned by an accepted input. A failed
    // request or disappearing slot cannot leave an animated value behind.
    const ok=await client.input(input);
    if (ok&&!key&&!slot.ctx.iconsOnly&&this.dialGeometry(slot)&&this.slots.get(context)===slot&&!this.stopped&&client.state?.strip) {
      slot.confirmed=true;
      this.show(slot);
    }
    if (!ok && this.slots.get(context)===slot && !this.stopped && key) {
      this.send({event:'showAlert',context});
    }
  }
}

module.exports = { Controller, hardware };
