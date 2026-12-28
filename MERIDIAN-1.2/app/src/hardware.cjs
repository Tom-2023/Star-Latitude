'use strict';
// Real local metrics for the optional standby monitor.
// CPU usage/memory: Node os. GPU load/temp/power/fan: nvidia-smi (works without elevation).
// CPU temperature/power are optional. Read an existing SensorBridge snapshot only.
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');

const SENSOR_FILE = path.resolve(__dirname, '..', 'tools', 'sensors', 'runtime', 'sensor-live.json');
const SENSOR_MAX_AGE_MS = 5000;
const gpuKeys = Object.freeze({
  gpu: ['utilization.gpu', 'gpuLoadPct'],
  gpuPower: ['power.draw', 'gpuPowerW'],
  gpuTemp: ['temperature.gpu', 'gpuTempC'],
  gpuFan: ['fan.speed', 'gpuFanPct'],
  vram: ['memory.used', 'gpuMemoryUsedMB'],
  vramTotal: ['memory.total', 'gpuMemoryTotalMB']
});
const known = new Set(['cpu','ram','cpuTemp','cpuPower','gpu','vram','gpuTemp','gpuFan','gpuPower']);
function fromGpu(s) {
  const value = s?.trim();
  return value && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
}

class HardwareSampler {
  constructor(onSample) {
    this.onSample = onSample;
    this.gpuPath = path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'nvidia-smi.exe');
    this.timer = this.child = this.prev = null;
    this.epoch = this.tryAfter = 0;
    this.tick = this.tick.bind(this);
  }

  _snapshot() {
    let idle = 0, total = 0;
    for (const {times} of os.cpus()) {
      for (const ms of Object.values(times)) total += ms;
      idle += times.idle;
    }
    return { idle, total };
  }

  _readCpuSensors(now) {
    try {
      const details = fs.statSync(SENSOR_FILE);
      if (!details.isFile() || details.size > 65536) return null;
      const data = JSON.parse(fs.readFileSync(SENSOR_FILE, 'utf8'));
      if (data?.ok !== true || !Number.isFinite(data.at) || data.at > now || now - data.at > SENSOR_MAX_AGE_MS) return null;
      return data;
    } catch { return null; }
  }

  _compose() {
    const p = {at: Date.now()};
    const selected = this.selected;
    if (selected.has('cpu')) {
      const snap = this._snapshot();
      p.cpuLoadPct = null;
      if (this.prev && snap.total > this.prev.total && snap.idle >= this.prev.idle) {
        const load = 1 - (snap.idle - this.prev.idle) / (snap.total - this.prev.total);
        p.cpuLoadPct = Math.max(0, Math.min(100, load * 100));
      }
      this.prev = snap;
    }
    if (selected.has('ram')) {
      const total = os.totalmem(), used = Math.min(total, Math.max(0,total - os.freemem()));
      p.memUsedGB = total > 0 ? used / 1073741824 : null;
      p.memTotalGB = total > 0 ? total / 1073741824 : null;
      p.mem = total > 0 ? used / total : null;
    }
    if (selected.has('cpuTemp') || selected.has('cpuPower')) {
      const data = this._readCpuSensors(p.at);
      if (selected.has('cpuTemp')) p.cpuTempC = Number.isFinite(data?.cpuTempC) ? data.cpuTempC : null;
      if (selected.has('cpuPower')) p.cpuPowerW = Number.isFinite(data?.cpuPowerW) ? data.cpuPowerW : null;
    }
    for (const [,field] of this.gpu) p[field] = null;
    return p;
  }

  tick() {
    if (!this.timer || this.child) return;
    const sample = this._compose(), epoch = this.epoch;
    const emit = () => {
      if (this.timer && this.epoch === epoch) this.onSample?.(sample);
    };
    if (!this.gpu.length || sample.at < this.tryAfter) return emit();
    if (!fs.existsSync(this.gpuPath)) {
      this.tryAfter = sample.at + 60000;
      return emit();
    }
    const query = this.gpu.map(([name]) => name).join(',');
    // One bounded query for the selected counters. Unsupported sensors stay blank.
    try {
      this.child = execFile(this.gpuPath, ['--query-gpu=' + query, '--format=csv,noheader,nounits'],
        { timeout: 1500, maxBuffer: 16384, windowsHide: true }, (err, stdout) => {
          if (this.epoch !== epoch) return;
          this.child = null;
          const row = String(stdout || '').split(/\r?\n/,1)[0].split(',');
          if (!err && row.length === this.gpu.length) {
            this.gpu.forEach(([,field],i) => { sample[field] = fromGpu(row[i]); });
          } else this.tryAfter = Date.now() + 15000;
          emit();
        });
    } catch {
      this.child = null;
      this.tryAfter = sample.at + 15000;
      emit();
    }
  }

  start(lowMemory=false,fields=[...known]) {
    const selected = new Set(Array.isArray(fields) ? fields.filter(k => known.has(k)).sort() : []);
    if (!selected.size) return this.stop();
    const interval = lowMemory ? 4000 : 2000;
    const key = interval + ':' + [...selected].join(',');
    if (this.timer && this.key === key) return;
    this.stop();
    this.key = key;
    this.selected = selected;
    this.gpu = Object.entries(gpuKeys).filter(([k])=>selected.has(k==='vramTotal'?'vram':k)).map(([,spec])=>spec);
    this.timer = setInterval(this.tick, interval);
    this.timer.unref?.();
    this.tick();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.epoch++;
    const child = this.child;
    this.timer = this.child = this.prev = null;
    this.tryAfter = 0;
    if (child) try {child.kill();} catch {}
  }
}

module.exports = { HardwareSampler };
