'use strict';

const { DeckClient } = require('./client.cjs');
const { validId, identify, controlFrom } = require('./devices.cjs');

const validContext = validId;
const families = ['streamdeck','streamdock'];
const {resolve}=require('./brand-list.cjs');
const fallbacks = Object.freeze({invalid:'?',pairing:'···',expired:'PIN',offline:'—',denied:'!',limited:'…'});
const hardware = family=>'com.starlatitude.' + family;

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
    let ctx = this.devices.get(raw);
    if (ctx?.detached) {
      // Require a matching physical registration. Do not restore authorization
      // merely from another key/slot number, a similar model, or a new process.
      const reg=identify(this.family,raw,info,ctx.choice);
      if (!reg || !ctx.client?.paired || JSON.stringify(reg)!==JSON.stringify(ctx.reg)) {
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
        if (ctx.client.state?.strip) {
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
    if (this.family!=='streamdock'||!ctx?.client?.paired||!ctx.client.suspend) return this.detach(raw);
    clearTimeout(ctx.expire);
    for (const slot of ctx.slots) this.remove(slot);
    ctx.detached=true;
    ctx.client.suspend();
  }
  detach(raw) {
    const ctx=this.devices.get(raw);
    if (!ctx) return;
    clearTimeout(ctx.expire);
    for (const slot of ctx.slots) { this.clearStrip(slot); this.slots.delete(slot.id); }
    ctx.slots.clear();
    ctx.client?.removeAllListeners('display');
    ctx.client?.reset();
    this.devices.delete(raw);
  }
  close() {
    this.stopped=true;
    for (const raw of this.devices.keys()) this.detach(raw);
  }
  slotControl(slot,payload=slot.payload) {
    const {ctx,kind}=slot;
    const state=ctx.client?.state;
    if (!ctx.reg || !state) return controlFrom(ctx.reg,kind,payload);
    let rowOffset=ctx.reg.rowOffset;
    if (this.family==='streamdock' && ['n4','n4pro'].includes(state.modelId) &&
        ctx.info?.size?.columns===5 && ctx.info.size.rows===3) rowOffset=1;
    const device={...ctx.reg.device,rows:state.rows,cols:state.cols,dials:state.dials};
    return controlFrom({device,rowOffset},kind,payload);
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
      [...ctx.slots].some(s=>s.kind==='dial' && this.strip.supported(s.payload) && this.slotControl(s)));
  }
  showStrip(slot,ctx,data,index,send) {
    if (ctx.iconsOnly || !this.strip || !data?.strip || !this.strip.supported(slot.payload)) return false;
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
    const info=this.strip.cell(data,index,expanded);
    if (!info) return false;
    const {width,height}=slot.payload;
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
    } else {
      icon='none';
      title=client?.paired && !ctl ? '?' : (fallbacks[client?.status]||'PIN');
    }
    const send=(event,payload)=>this.send({event,context,payload});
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
    this.inspect(slot);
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
      case 'deviceDidConnect':
      case 'deviceDidChange':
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
        if (this.strip&&slot.kind==='dial'&&slot.payload.controller==='Knob'&&
            payload&&typeof payload==='object'&&(!payload.controller||payload.controller==='Knob')&&
            !payload.isInMultiAction&&!payload.isInKeyLogicAction&&
            ('width' in payload||'height' in payload)) {
          slot.payload.width=payload.width;
          slot.payload.height=payload.height;
          this.show(slot);
          this.inspect(slot);
        }
        return;
      case 'propertyInspectorDidAppear': slot.inspected=true; slot.preview=''; this.inspect(slot); return;
      case 'propertyInspectorDidDisappear': slot.inspected=false; return;
      case 'sendToPlugin': return this.inspector(slot,payload);
    }
    if (!device || !payload || payload.isInMultiAction || payload.isInKeyLogicAction) return;
    const key=slot.kind==='key';
    if (event===(key?'keyUp':'dialUp')) {slot.held=false;return;}
    const turn=event==='dialRotate' && !key;
    if (!turn && event!==(key?'keyDown':'dialDown')) return;
    if (turn && (payload.pressed || slot.held || !Number.isSafeInteger(payload.ticks) || !payload.ticks)) return;
    const {client}=slot.ctx;
    const expected=this.slotControl(slot);
    const control=this.slotControl(slot,payload);
    if (!client || !expected || !control || expected.index!==control.index ||
        expected.control!==control.control) return;
    if (!turn) {
      if (slot.held) return;
      slot.held=true;
    }
    if (!client.ready || this.now()-slot.last<75) return;
    slot.last=this.now();
    const input={...control,phase:turn?'turn':'press',...(turn?{step:Math.sign(payload.ticks)}:{})};
    if (!client.binding(control.control,control.index,input.phase)) return;
    // Never replay, queue or expand an input. A failed request requires a
    // confirmed refresh and another deliberate physical action.
    // Highlight only the state returned by an accepted input. A failed
    // request or disappearing slot cannot leave an animated value behind.
    const ok=await client.input(input);
    if (ok&&!key&&!slot.ctx.iconsOnly&&this.strip?.supported(slot.payload)&&this.slots.get(context)===slot&&!this.stopped&&client.state?.strip) {
      slot.confirmed=true;
      this.show(slot);
    }
    if (!ok && this.slots.get(context)===slot && !this.stopped && key) {
      this.send({event:'showAlert',context});
    }
  }
}

module.exports = { Controller, hardware };
