'use strict';

// Closed set shared by both adapters. The app assigns slots. An action name is
// an assertion about the last display, never a plugin command or a file path.
const press = Object.freeze([
  'voice.wake', 'gear.toggle', 'coupled.toggle', 'lock.toggle',
  'door.open', 'door.close', 'atc.request', 'vtol.toggle', 'lights.toggle',
  'map.show', 'view.next', 'view.prev', 'page.next', 'page.prev',
  'audio.mute', 'audio.up', 'audio.down',
  'wings.open', 'wings.close', 'qt.toggle', 'ship.open', 'cargo.open',
  'medical.open', 'mode.nav', 'mode.scm', 'mode.quantum', 'mode.weapons',
  'engineering.open', 'armory.open', 'contract.open', 'mineral.list', 'view.back',
  'gunner.open', 'walk.open', 'deck.up', 'deck.down', 'film.play.recent',
  'map.open', 'map.close', 'qt.time', 'qt.distance', 'medical.range',
  'deck.next', 'deck.previous', 'mode.flight', 'mode.mining', 'mode.salvage',
  'mode.scan', 'power.on', 'power.off', 'engine.on', 'engine.off',
  'shield.on', 'shield.off', 'weapon.on', 'weapon.off', 'gsafe.on',
  'gsafe.off', 'esp.on', 'esp.off', 'assist.on', 'assist.off',
  'hud.on', 'hud.off', 'stagger.on', 'stagger.off', 'gimbal.on',
  'gimbal.off', 'lag.on', 'lag.off', 'amplify.on', 'amplify.off',
  'lines.on', 'lines.off', 'single.on', 'single.off', 'fade.on',
  'fade.off', 'film.play.tsg', 'film.play.orison', 'film.play.onyx', 'film.play.nyx',
  'film.play.hathor', 'tool.gear', 'tool.door', 'tool.lock', 'tool.atc',
  'tool.cargo', 'tool.dock', 'tool.power', 'tool.engine', 'tool.shield',
  'tool.weapon', 'tool.lights', 'tool.vtol', 'tool.gsafe', 'tool.coupled',
  'tool.ready', 'tool.hud', 'tool.map', 'tool.mode', 'tool.ping',
  'tool.assist', 'tool.scan', 'tool.nav', 'tool.scm', 'tool.esp',
  'tool.minetype', 'tool.salfrac', 'tool.saldiss', 'tool.salcycle', 'tool.salleft',
  'tool.salright', 'tool.salboth', 'tool.salplus', 'tool.salminus', 'tool.salreset',
  'tool.fcstagger', 'tool.fclight', 'tool.fcgimbal', 'tool.fclag', 'tool.fcsingle',
  'tool.fcline', 'tool.fcfade', 'tool.decoy', 'tool.noise', 'tool.mobiglas',
  'tool.doortoggle', 'tool.wipe', 'tool.agree', 'tool.angry', 'tool.atease',
  'tool.attention', 'tool.blah', 'tool.bored', 'tool.bow', 'tool.burp',
  'tool.cheer', 'tool.chicken', 'tool.clap', 'tool.come', 'tool.cry',
  'tool.dance', 'tool.disagree', 'tool.failure', 'tool.flex', 'tool.flirt',
  'tool.gasp', 'tool.gloat', 'tool.greet', 'tool.laugh', 'tool.launch',
  'tool.point', 'tool.rude', 'tool.salute', 'tool.sit', 'tool.sleep',
  'tool.smell', 'tool.taunt', 'tool.threaten', 'tool.wait', 'tool.wave',
  'tool.whistle', 'drive.shop.s1', 'drive.shop.s2', 'drive.shop.s3', 'drive.shop.s4',
  'deck.level.0', 'deck.level.1', 'deck.level.2', 'deck.level.3', 'deck.level.4',
  'deck.level.5', 'deck.level.6', 'deck.level.7', 'deck.level.8', 'deck.level.9',
  'deck.level.10', 'deck.level.11', 'deck.level.12', 'deck.level.13', 'deck.level.14',
  'deck.level.15', 'deck.level.16', 'deck.level.17', 'deck.level.18', 'deck.level.19',
  'deck.level.20', 'deck.level.b1', 'deck.level.b2', 'deck.level.b3', 'deck.level.b4',
  'deck.level.b5', 'deck.level.b6', 'deck.level.b7', 'deck.level.b8', 'deck.level.b9',
  'deck.level.b10', 'deck.level.b11', 'deck.level.b12', 'deck.level.b13', 'deck.level.b14',
  'deck.level.b15', 'deck.level.b16', 'deck.level.b17', 'deck.level.b18', 'deck.level.b19',
  'deck.level.b20', 'none'
]);
const turn = Object.freeze(['page.turn', 'view.turn', 'audio.turn', 'none']);
const icons = Object.freeze([...press, ...turn.filter(key => key !== 'none')]);
module.exports = { press, turn, icons };
