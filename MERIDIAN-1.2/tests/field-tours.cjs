// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { plans, labels } = require('../app/src/renderer/v5/field-tours.js')
const { areas, links } = require('../app/src/renderer/v5/field-index.js')
const { nets, route } = require('../app/src/renderer/v5/ground-data.js')
test('All mission sheets have indexed bilingual captions, sources and local edges', () => {
  let sheets = 0, markers = 0
  for (const [id, plan] of Object.entries(plans)) {
    const ref = areas.find(x => x.id === id)
    assert.ok(ref && ref.keys.length > 0 && ref.ver)
    for (const key of ref.keys) assert.match(links[key][1], /^https:\/\//)
    assert.equal(plan.sections.length, plan.levels.length)
    assert.equal(plan.rooms.length, plan.pins.length)
    assert.equal(new Set(plan.sections.map(s => s.code)).size, plan.sections.length)
    for (const [z, s] of plan.sections.entries()) {
      assert.ok(s.brief && s.info && s.en && s.name && s.count >= 2)
      const ix = plan.pins.slice(s.base, s.base + s.count)
      for (const [index, kind, name, x, y] of ix) {
        assert.equal(plan.rooms[index][0], z)
        assert.ok(labels[name] && name && kind)
        assert.ok(x >= 0 && x <= 100 && y <= 0 && y >= -58)
        assert.ok(plan.edges.some(([a,b]) => a === index || b === index), id + ' missing link ' + name)
      }
      markers += ix.length
      sheets++
    }
    for (const [a,b] of plan.edges) {
      assert.notEqual(a,b)
      assert.equal(plan.rooms[a][0], plan.rooms[b][0])
    }
  }
  assert.equal(Object.keys(plans).length, 7)
  assert.equal(sheets, 24)
  assert.equal(markers, 129)
})
test('The Orison transfer and Breaker walk include bilingual directions', () => {
  for (const id of ['siege', 'qv']) {
    const n=nets[id]
    for (const e of n.edges) {
      const path=route(n,e.a,e.b)
      assert.ok(path.length && path.every(x=>x.guide && x.guide.every(Boolean)))
    }
  }
  assert.deepEqual(route(nets.siege, 0, 5).map(e=>e.line), ['shuttle','lift','route','shuttle','shuttle'])
  assert.match(route(nets.qv,2,1)[0].guide[3], /capacitors/i)
})
