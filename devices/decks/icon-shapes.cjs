'use strict';
// Shared by both hardware renderers and the in-app settings preview.
const { icons } = require('./actions.cjs');
const p = d => '<path d="' + d + '"/>';
const c = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
const door = p('M12 78V22L23 11H73L84 22V78M12 83H84M48 18V35M48 62V78');
const view = p('M15 22H78L84 28V68L78 74H15L9 68V28ZM34 25V71M18 36H25M18 46H25');

const volume = p('M11 37H25L45 20V76L25 59H11Z');
const orbit = p('M15 46A33 33 0 0 1 76 31M82 17L78 34L61 30M81 50A33 33 0 0 1 20 65M14 79L18 62L35 66');
const shapes = {
  'voice.wake': p('M37 23A11 11 0 0 1 59 23V46A11 11 0 0 1 37 46ZM24 40V46A24 24 0 0 0 72 46V40M48 70V83M35 83H61M13 34V49M83 34V49'),
  'gear.toggle': p('M15 14H81M33 25H63M48 25V65M30 65H66M36 32L48 48L60 32M71 28V45M63 38L71 46L79 38') + c(25,68,12) + c(71,68,12) + c(25,68,2.6) + c(71,68,2.6),
  'coupled.toggle': p('M41 67L32 76A15 15 0 0 1 11 55L30 36A15 15 0 0 1 51 36M55 29L64 20A15 15 0 0 1 85 41L66 60A15 15 0 0 1 45 60M33 63L63 33'),
  'lock.toggle': p('M23 40H73L78 45V73L72 79H24L18 73V45ZM31 40V31A17 17 0 0 1 65 31V40M48 58V68') + c(48,54,4),
  'door.open': door + p('M37 48H22M30 40L22 48L30 56M59 48H74M66 40L74 48L66 56'),
  'door.close': door + p('M20 48H39M31 40L39 48L31 56M76 48H57M65 40L57 48L65 56'),
  'atc.request': p('M24 45H72L64 59H32ZM48 45V32M37 59L33 83M59 59L63 83M23 83H73M35 14Q21 26 35 38M61 14Q75 26 61 38M25 8Q5 26 22 42M71 8Q91 26 74 42') + c(48,26,5),
  'vtol.toggle': p('M25 30L48 10L71 30M48 14V51M11 55L33 50L48 61L63 50L85 55M26 65V80M48 71V86M70 65V80'),
  'lights.toggle': p('M53 21Q82 21 82 48Q82 75 53 75Q39 48 53 21ZM36 27L12 35M34 40L10 48M34 53L10 61M38 66L14 74'),
  'map.show': c(48,48,31)+p('M48 9V19M48 77V87M9 48H19M77 48H87M30 65L45 35L68 26L58 51ZM31 64L48 47L67 27'),
  'view.next': view + p('M51 34L66 48L51 62'),
  'view.prev': view + p('M65 34L50 48L65 62'),
  'page.next': p('M23 12L80 48L23 84Z'),
  'page.prev': p('M73 12L16 48L73 84Z'),
  'audio.mute': volume + p('M59 37L81 59M59 59L81 37'),
  'audio.up': volume + p('M56 48H83M69.5 34.5V61.5'),
  'audio.down': volume + p('M56 48H83'),
  'page.turn': orbit + p('M35 32H53L61 40V64H35ZM52 33V42H60M42 52H54'),
  'view.turn': orbit + p('M31 35H65V61H31ZM44 35V61'),
  'audio.turn': orbit + p('M32 43H39L49 35V61L39 53H32ZM57 41Q64 48 57 55'),
  'none': p('M20 33V20H33M63 20H76V33M76 63V76H63M33 76H20V63M40 48H56'),
};

function artwork(name, ink = '#e0f7fc') {
  if (!icons.includes(name)) throw new RangeError('Unknown action');
  if (!Object.hasOwn(shapes,name)) return require('./brand-art.cjs').glyph(name,'default',ink);
  return '<g fill="none" stroke="' + ink + '" stroke-width="4.25" stroke-linecap="round" stroke-linejoin="round">' + shapes[name] + '</g>';
}
module.exports={artwork};
