'use strict';

const { createHash } = require('node:crypto');

// Device identifiers are vendor-local. The Star Latitude bridge only sees
// the generated stable identifier, model constant and number of controls.
const MODEL = Object.freeze({
  0: ['Stream Deck', 3, 5, 0],
  1: ['Stream Deck Mini', 2, 3, 0],
  2: ['Stream Deck XL', 4, 8, 0],
  3: ['Stream Deck Mobile', 0, 0, 0],
  4: ['Corsair G Keys', 0, 0, 0],
  5: ['Stream Deck Pedal', 1, 3, 0],
  6: ['Corsair Voyager', 0, 0, 0],
  7: ['Stream Deck +', 2, 4, 4],
  8: ['SCUF Controller', 0, 0, 0],
  9: ['Stream Deck Neo', 2, 4, 0],
  10: ['Stream Deck Studio', 2, 16, 2],
  11: ['Virtual Stream Deck', 0, 0, 0],
  12: ['Galleon 100 SD', 0, 0, 2],
  13: ['Stream Deck + XL', 4, 9, 6]
});
const bounded = (x, max, min = 0) => Number.isSafeInteger(x) && x >= min && x <= max;
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 512 && !/[\x00-\x1F]/.test(id);
function idFor(family, raw) {
  if (family !== 'streamdeck' && family !== 'streamdock' || !validId(raw)) return '';
  return 'sl-' + createHash('sha256').update(family + ':' + raw).digest('hex').slice(0, 24);
}

function identify(family, raw, info = {}, choice = {}) {
  const id = idFor(family, raw);
  if (!id || !info || !choice) return null;
  const type = bounded(info.type, 65535) ? info.type : -1;
  const dock = family === 'streamdock';
  const dimension=x=>dock && typeof x==='string' && /^[1-9]\d?$/.test(x)?Number(x):x;
  const size={rows:dimension(info.size?.rows),columns:dimension(info.size?.columns),dials:dimension(info.size?.dials)};
  const reported = bounded(size.rows, 16, 1) && bounded(size.columns, 16, 1);
  const desc = String(info.name || '').slice(0, 120);
  const n4 = dock && /(?:^|[^A-Za-z0-9])N4(?:[\s_-]*PRO)?(?:$|[^A-Za-z0-9])/i.test(desc);
  const m293 = dock && desc.match(/(?:^|[^A-Za-z0-9])293(S|V3)?(?:$|[^A-Za-z0-9])/i);
  let [model, rows, cols, dials] = !dock && MODEL[type] || (n4
    ? [/N4[\s_-]*PRO/i.test(desc)?'MiraBox N4 Pro':'MiraBox N4', 2, 5, 4]
    : m293?['MiraBox 293'+(m293[1]||'').toUpperCase(),3,5,0]
    : [dock ? 'MiraBox Stream Dock' : 'Stream Deck', 0, 0, 0]);
  let rowOffset = 0;
  if (reported && !n4) {
    rows = size.rows;
    cols = size.columns;
  }
  // Some hosts include the touch stripe as row zero. Never bind that stripe
  // to a flight command. The dedicated inspector mode handles ambiguous hosts.
  if (n4 && size.columns === 5 && size.rows === 3) rowOffset = 1;
  if (n4 && reported && (size.columns !== 5 || ![2,3].includes(size.rows))) {
    rows = size.rows;
    cols = size.columns;
  }
  if (bounded(size.dials, 8)) dials = size.dials;
  if (bounded(dimension(info.dials), 8)) dials = dimension(info.dials);
  if (choice.profile === 'n4' || choice.profile === 'n4-stripe') {
    if (!dock) return null;
    [model, rows, cols, dials] = ['MiraBox N4 Pro', 2, 5, 4];
    rowOffset = choice.profile === 'n4-stripe' ? 1 : 0;
  } else if (choice.profile === 'manual') {
    ({rows, cols, dials} = choice);
    rowOffset = 0;
    model = dock ? 'Stream Dock' : 'Stream Deck';
  } else if (choice.profile && choice.profile !== 'auto') return null;
  if (!bounded(rows, 16, 1) || !bounded(cols, 16, 1) || rows * cols > 64 || !bounded(dials, 8) ||
      !dials && (rows*cols < 3 || cols < 2)) return null;
  return Object.freeze({
    device: Object.freeze({family, id, model, type, rows, cols, dials}), rowOffset
  });
}

function controlFrom(reg, kind, payload) {
  if (!reg || !payload || payload.isInMultiAction || payload.isInKeyLogicAction) return null;
  const { device, rowOffset } = reg;
  const { coordinates, controller } = payload;
  const number=v=>device.family==='streamdock' && typeof v==='string' && /^(?:0|[1-9]\d?)$/.test(v)?Number(v):v;
  const column=number(coordinates?.column),nativeRow=number(coordinates?.row);
  // The event type must agree with the action the user placed. A missing
  // controller is allowed because several Stream Dock callbacks omit it.
  if (!coordinates || !bounded(nativeRow, 16) || !bounded(column, 15)) return null;
  if (kind === 'dial') {
    if (controller && controller !== 'Encoder' && !(device.family === 'streamdock' && controller === 'Knob')) return null;
    if (nativeRow !== 0 || column >= device.dials) return null;
    return {control:'dial', index:column};
  }
  if (kind !== 'key' || controller && controller !== 'Keypad') return null;
  const row = nativeRow - rowOffset;
  if (row < 0 || row >= device.rows || column >= device.cols) return null;
  return {control:'key', index:row * device.cols + column};
}

module.exports = { validId, identify, controlFrom };
