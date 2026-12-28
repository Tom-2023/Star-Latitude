'use strict';

const http = require('node:http');
const { randomUUID } = require('node:crypto');
const { press, turn, icons } = require('./actions.cjs');
const { EventEmitter } = require('node:events');

const routes = Object.freeze({pair:'/v1/decks/pair', state:'/v1/decks/state', input:'/v1/decks/input'});
const MAX_PAYLOAD = 65536;
const MAX_TTL = 43200;
const FRESH = 3200;
const alphabet = /^\d{6}$/;
const text = (value, n = 28) => typeof value === 'string'
  ? Array.from(value.replace(/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('') : '';
const oneOf = (x, allowed) => allowed.includes(x) ? x : 'none';

// No URL, proxy, credentials, environment or redirects accepted from a host or
// inspector. Only the desktop application's three fixed endpoints are reachable.
function post(route, body, token = '') {
  return new Promise((resolve, reject) => {
    if (!Object.hasOwn(routes,route)) return reject(new Error('route'));
    const payload = Buffer.from(JSON.stringify(body),'utf8');
    if (payload.length > 4096) return reject(new Error('size'));
    const request = http.request({
      host:'127.0.0.1', port:42887, method:'POST', path:routes[route], agent:false,
      headers:{
        'Content-Type':'application/json; charset=utf-8',
        'Content-Length':payload.length,
        Accept:'application/json',
        ...(token ? {Authorization:'Bearer ' + token} : {})
      }
    }, response => {
      const status = response.statusCode || 0;
      let bytes = 0;
      const chunks = [];
      if (status === 401 || status === 403) {
        response.resume();
        finish({status});
        return;
      }
      response.on('data', chunk => {
        if ((bytes += chunk.length) > MAX_PAYLOAD) {
          request.destroy();
          failed();
        } else chunks.push(chunk);
      });
      response.once('aborted',failed);
      response.once('error',failed);
      response.once('end',() => {
        try {
          if (status < 200 || status >= 300) return finish({status});
          const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          finish({status,data});
        } catch { failed(); }
      });
    });
    const timer = setTimeout(() => { request.destroy(); failed(); }, 2200);
    function finish(value) { clearTimeout(timer); resolve(value); }
    function failed() { clearTimeout(timer); reject(new Error('offline')); }
    request.once('error',failed);
    request.end(payload);
  });
}

const statusOf=value=>['on','off','pending'].includes(value)?value:'unknown';
function snapshot(raw, device) {
  // The user may explicitly override the model in the paired desktop.
  const override = typeof raw?.modelId === 'string' && raw.modelId !== 'auto' &&
    /^[a-z0-9]{1,20}$/.test(raw.modelId);
  if (!raw || (!override && (raw.rows !== device.rows || raw.cols !== device.cols || raw.dials !== device.dials)) ||
      !Number.isSafeInteger(raw.rows) || raw.rows < 1 || raw.rows > 16 ||
      !Number.isSafeInteger(raw.cols) || raw.cols < 1 || raw.cols > 16 || raw.rows*raw.cols > 64 ||
      !Number.isSafeInteger(raw.dials) || raw.dials < 0 || raw.dials > 8 ||
      !Number.isSafeInteger(raw.page) || !Number.isSafeInteger(raw.pages) || raw.page < 0 ||
      raw.page >= raw.pages || raw.pages > 128 || !Array.isArray(raw.keys) ||
      raw.keys.length !== raw.rows*raw.cols ||
      !(raw.knobs == null && !raw.dials || Array.isArray(raw.knobs) && raw.knobs.length === raw.dials)) return null;
  const pct=v=>Number.isInteger(v)&&v>=0&&v<=100?v:null;
  const shield=raw.shieldHealth;
  const faces=Array.isArray(shield?.faces)&&shield.faces.length===4?Array.from(shield.faces,pct):[];
  const safe = {
    page:raw.page, pages:raw.pages, lang:raw.lang === 'en' ? 'en' : 'zh',
    gearKind:['wheel','foot'].includes(raw.gearKind)?raw.gearKind:'neutral',
    shieldHealth:Object.freeze({total:pct(shield?.total),faces:Object.freeze(faces.some(v=>v!==null)?faces:[])}),
    revision:Number.isSafeInteger(raw.revision) ? raw.revision : 0,
    rows:raw.rows,cols:raw.cols,dials:raw.dials,
    modelId:override?raw.modelId:'auto',model:text(raw.model,56)||device.model,
    maker:/^[a-z]{2,8}$/.test(raw.maker) ? raw.maker : 'default',
    keys:raw.keys.map(key => {
      const action = oneOf(key?.action,press);
      return Object.freeze({
        action, label:action==='none' ? '' : text(key?.label),
        icon:action!=='none' && icons.includes(key?.icon) ? key.icon : action,
        status:statusOf(key?.status),
        active:key?.active === true,
        enabled:action !== 'none' && !action.startsWith('read.') && key?.enabled === true
      });
    }),
    knobs:(raw.knobs || []).map(knob => Object.freeze({
      turn:oneOf(knob?.turn,turn), press:oneOf(knob?.press,press), label:text(knob?.label),status:statusOf(knob?.status),
      pressEnabled:knob?.pressEnabled!==false,turnEnabled:knob?.turnEnabled!==false
    }))
  };
  if(safe.keys.some(k=>k.action.startsWith('read.'))){
    const from=raw.meters;
    const meters={phase:['unseated','live'].includes(from?.phase)?from.phase:'waiting'};
    if(meters.phase==='live')for(const k of safe.keys){
      if(!k.action.startsWith('read.'))continue;
      const name=k.action.slice(5),value=from[name];
      const min=name==='altitude'?-1000000:0;
      const max={heading:359,speed:1e6,altitude:1e8,radarAltitude:1e8}[name]??100;
      meters[name]=Number.isSafeInteger(value)&&value>=min&&value<=max?value:null;
    }
    safe.meters=Object.freeze(meters);
  }
  if(device.family==='streamdock' && safe.model==='MiraBox N4 Pro' && raw.nativeRows===true)safe.nativeRows=true;
  if (device.family==='streamdock'&&raw.strip?.v===1) {
    const strip=require('./n4-strip.cjs').clean(raw.strip,safe,device);
    if (strip) safe.strip=strip;
  }
  Object.freeze(safe.keys);
  Object.freeze(safe.knobs);
  return Object.freeze(safe);
}

class DeckClient extends EventEmitter {
  #request;
  #now;
  #token='';
  #expires=0;
  #expiresTimer=null;
  #requestId=0;
  #seq=0;
  #lastRead=0;
  #job='';
  constructor(device, options={}) {
    super();
    this.device = device;
    this.#request = options.request ?? post;
    this.#now = options.now ?? Date.now;
    this.status = 'unpaired';
    this.state = null;
  }

  get paired() {
    if (this.#token && this.#now() >= this.#expires) this.reset('expired');
    return !!this.#token;
  }
  get busy() { return this.#job === 'input' || this.#job === 'pair'; }
  get ready() {
    const age = this.#now() - this.#lastRead;
    return this.paired && !this.busy && !!this.state && age >= 0 && age <= FRESH;
  }
  #set(status,state = null) {
    this.state = state;
    this.status = status;
    this.emit('display');
  }
  suspend() {
    // Keep only the current in-memory device grant. Cancel any in-flight
    // read or input reply; the first reattached slot has to fetch fresh state.
    if (!this.paired) return this.reset();
    this.#requestId++;
    this.#lastRead = -Infinity;
    this.#job = '';
    this.#set('offline');
  }
  reset(reason = 'unpaired') {
    this.#requestId++;
    this.#job = '';
    this.#lastRead = this.#expires = this.#seq = 0;
    this.#token = '';
    clearTimeout(this.#expiresTimer);
    this.#expiresTimer = null;
    this.#set(reason);
  }
  #accept(payload) {
    const state = snapshot(payload,this.device);
    if (!state) {
      this.#set('invalid');
      return false;
    }
    this.#lastRead = this.#now();
    this.#set('connected',state);
    return true;
  }

  async pair(code) {
    if (this.busy || this.paired || typeof code !== 'string' || !alphabet.test(code)) return false;
    this.#job = 'pair';
    const capture = ++this.#requestId;
    this.#set('pairing');
    let result;
    try { result = await this.#request('pair',{v:1,code,device:this.device}); } catch {}
    if (capture !== this.#requestId) return false;
    this.#job = '';
    const { data } = result ?? {};
    if (!data?.ok || typeof data.token!=='string' || !/^[0-9A-Za-z._~+\/=-]{16,512}$/.test(data.token) ||
        !Number.isSafeInteger(data.ttl) || data.ttl < 1) {
      this.reset(result?.status === 429 ? 'limited' : result ? 'denied' : 'offline');
      return false;
    }
    this.#token = data.token;
    const ms = Math.min(MAX_TTL,data.ttl) * 1000;
    this.#expires = this.#now() + ms;
    this.#expiresTimer = setTimeout(()=>this.reset('expired'),ms);
    this.#expiresTimer.unref?.();
    return data.state ? this.#accept(data.state) : this.refresh();
  }

  async refresh() {
    if (!this.paired || this.#job) return false;
    return this.#perform('state',{v:1,device:this.device});
  }
  async #perform(route, body) {
    // A key press takes priority over a read. Its older reply must not
    // re-paint a stale page after the newer input has switched pages.
    const capture = ++this.#requestId;
    this.#job = route;
    let result;
    try { result = await this.#request(route,body,this.#token); } catch {}
    if (capture !== this.#requestId || !this.paired) return false;
    this.#job = '';
    const { status, data } = result ?? {};
    if (status === 401 || status === 403) {
      this.reset('expired');
      return false;
    }
    if (!data?.ok) {
      // Rejection, stale page or short inter-key interval: refresh only
      // the authenticated snapshot. Never repeat or queue a physical input.
      // A failure of this single read keeps the normal offline/expiry path.
      if (route==='input' && this.device.family==='streamdock' && (status===409 || status===429)) {
        this.#lastRead = -Infinity;
        await this.refresh();
        return false;
      }
      this.#set(status === 429 ? 'limited' : result ? 'denied' : 'offline');
      return false;
    }
    if (route === 'input' && !data.state) {
      // Do not dispatch another input on an unconfirmed mapping.
      this.#lastRead = -Infinity;
      return this.refresh();
    }
    return this.#accept(data.state);
  }
  async input({control,index,phase,step} = {}) {
    if (!this.ready || !Number.isSafeInteger(index) || index < 0) return false;
    const action = this.binding(control,index,phase);
    if (!action || phase === 'turn' && step !== 1 && step !== -1 ||
        phase === 'press' && step !== undefined) return false;
    return this.#perform('input',{
      v:1, id:randomUUID(), seq:++this.#seq, at:this.#now(), device:this.device,
      control,index,phase, ...(phase==='turn' ? {step} : {}), action
    });
  }
  binding(control,index,phase) {
    const state = this.state;
    if (!state) return '';
    if (control === 'key') {
      const entry = state.keys[index];
      const safeHold=(phase==='hold'||phase==='cancel')&&['tool.exitseat','tool.eject'].includes(entry?.action);
      return (phase==='press'||safeHold) && entry?.enabled ? entry.action : '';
    }
    if (control !== 'dial' || phase !== 'press' && phase !== 'turn') return '';
    const knob=state.knobs[index];
    const command = knob?.[phase+'Enabled'] ? knob[phase] : '';
    return command && !command.startsWith('read.') && !['none','tool.exitseat','tool.eject'].includes(command) ? command : '';
  }
}

module.exports = { DeckClient, snapshot, post };
