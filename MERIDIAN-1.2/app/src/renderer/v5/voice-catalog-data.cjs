// Node-only lexicon for read-only reference requests. Never use a prefix or default variant.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
let cache;

function key(s) {
  return typeof s === 'string' && s.length <= 100
    ? s.normalize('NFKC').toLowerCase().replace(/[\s._·•‐‑–—-]+/gu, '') : '';
}

function index() {
  if (cache) return cache;
  const roster = require('./flight-roster.js');
  const terms = [], ids = new Map(), exact = new Map();
  function add(id, value, zh, en, aliases = []) {
    if (!ids.has(id)) { ids.set(id, new Set()); exact.set(id, new Map()); }
    ids.get(id).add(value);
    const names = [...new Set([zh, en, ...aliases].filter(s => key(s)))];
    for (const name of [...names, value]) {
      const k = key(name), map = exact.get(id);
      map.set(k, map.has(k) && map.get(k) !== value ? '' : value);
    }
    terms.push({id, value, zh, en, aliases: names.slice(2)});
  }
  for (const row of roster) {
    if (row.kind !== 'ship') continue;
    // Some classes share a telemetry base but have a different commercial name.
    const alt = row.classLabel || {};
    const names = (row.aliases || []).filter(s => s !== alt.name && s !== alt.zh);
    for (const id of ['ship.price', 'ship.weapons']) add(id, row.id, row.zh, row.name, names);
  }
  for (let size = 1; size <= 4; size++) {
    const cn = '一二三四'[size-1];
    add('drive.shop', 's'+size, cn+'号', 'S'+size,
      [String(size), size+'号', cn+'级', size+'级', 'S'+cn, '尺寸'+size, '尺寸'+cn, cn+'尺寸', size+'尺寸']);
  }
  // atlas-data.js ships as a JSON literal. Parse data only, without running renderer code.
  const code = fs.readFileSync(path.join(__dirname, 'atlas-data.js'), 'utf8');
  const source = /\bconst\s+AtlasData\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(code);
  if (source) {
    const atlas = JSON.parse(source[1]);
    const ore = new Set(Object.values(atlas.locations).flatMap(site =>
      ['ship', 'roc', 'hand'].flatMap(method => site[method] || [])));
    const other = {Quantainium:['Quantanium','量子矿石'], Aluminium:['Aluminum','铝矿'], Gold:['黄金','金矿'],
      Copper:['铜矿'], Iron:['铁矿'], Titanium:['钛矿'], Tungsten:['钨矿'], Hadanite:['哈丹矿']};
    for (const en of [...ore].sort()) {
      add('mineral.find', en.toLowerCase(), atlas.language[en] || en, en, other[en]);
    }
  }
  for (const term of terms) {
    term.aliases = Object.freeze(term.aliases.filter(a => exact.get(term.id).get(key(a)) === term.value));
    Object.freeze(term);
  }
  return cache = {terms:Object.freeze(terms), exact, ids};
}
module.exports = Object.freeze({
  terms: () => index().terms,
  valid: (id, value) => index().ids.get(id)?.has(value) === true,
  resolve: (id, text) => index().exact.get(id)?.get(key(text)) || ''
});
