// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Official Star Citizen local telemetry for the Electron monitor.
// Uses the supplied telemetry schema and the original local LiveLink transport.
// The passphrase is supplied in memory only; this module never logs or exposes it.
const path = require('node:path');
const { LiveLink, buildLiveModel } = require('./flight-model.cjs');

const {withContext}=require('./context.cjs');
class LiveService {
  constructor(options) {
    this.options = options || {};
    this.boot=require('../renderer/v5/boot-timing.js').session();
    this.ledger=this.options.cashBook||require('./ledger.cjs').ledger(this.options.makeStore?.());
    this.commands=require('./commands.cjs').commands(()=>this.link,Date.now,this.options.onCapabilities,this.options.atcIssued);
    this.route=require('./star-map.cjs').trackRoute();
    this.timeContract=require('./contract-timing.cjs').trackingClock();
    this.port=require('./port-context.cjs').portContext();
    this.reports=require('./reports.cjs').reports();
    this.link = null;
    this.status = { kind: 'idle', label: 'IDLE', message: '' };
    this.frames = 0;
    this.startedAt = Date.now();
    this.lastLogKey = '';
  }

  _emitStatus(status) {
    this.status = status;
    if (this.options.onStatus) { try { this.options.onStatus(status); } catch { /* UI may be closing */ } }
  }

  start() {
    const password = String(this.options.password || '').trim();
    const log = this.options.log || {};
    const protoDir = this.options.protoDir || path.join(__dirname, 'proto');
    const source = {
      address: this.options.address || '127.0.0.1:2942',
      password,
      protoDir,
      allowDiscovery: false,
      onStatus: s => {
        if(s.kind!=='connected'){this.boot.clear();if(!this.options.cashBook)this.ledger.reset();this.commands.reset();this.reports.reset();this.route.reset();this.port.reset();}
        this._emitStatus(s);
        const k = s.kind + '|' + s.label;
        if (k !== this.lastLogKey) {
          this.lastLogKey = k;
          if (log.info) log.info('Telemetry ' + k + (s.origin ? ' (' + s.origin + ')' : ''));
        }
      },
      onData: raw => {
        try {
          const now = Date.now();
          const model = withContext(buildLiveModel(raw, now),raw);
          this.timeContract(model.contract,performance.now(),now);
          this.boot.set(model,now);
          this.maker=model.ship?.makerKey;
          this.route.update(model,raw,now);
          this.port.update(model,now);
          model.wallet=this.options.cashBook?this.ledger.current():this.ledger.sample(raw,model,now);
          this.commands.frame(model);
          model.reports=this.reports.read(model,raw,now);
          this.frames++;
          if (this.options.onFrame) this.options.onFrame(model,raw.game?.debug,raw.actor?.state?.playerName);
        } catch (err) {
          if (log.error) log.error('Telemetry model mapping failed: ' + (err && err.message || err));
        }
      },
      log: {
        info: msg => { if (log.info) log.info('[telemetry] ' + String(msg)); },
        error: msg => { if (log.error) log.error('[telemetry] ' + String(msg)); },
      },
    };
    this.link = this.options.attach ? this.options.attach({onStatus:source.onStatus,onData:source.onData}) : new LiveLink(source);
  }

  async press(key,stamp,onAction){
    const maker=this.maker;
    const output=await this.commands.press(key,stamp,onAction);
    if(output==='OK'&&['atc','dock','cargo','ready','ping','map','scan'].includes(key))this.reports.push('cmd'+key,maker);
    return output;
  }
  stop() {
    this.boot.clear();if(!this.options.cashBook)this.ledger.close();this.commands.reset();this.reports.reset();this.route.reset();this.port.reset();
    try { if (this.link) this.link.close(); } catch { /* ignore */ }
    this.link = null;
  }
}

module.exports = { LiveService, buildLiveModel };
