'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../patterns.js');

const { ids, draw } = CurvePatterns;

function sample(id, time, energy) {
  const frame = [];
  draw(id, time, energy, (points, width, opacity, start = 0, closed = false) => {
    frame.push({ points, width, opacity, start, closed });
  });
  return frame;
}

test('each of the six patterns has distinct stills, motion and state responses', () => {
  assert.deepEqual(ids, ['pulse', 'orbit', 'bloom', 'wave', 'dna', 'eclipse']);
  for (const id of ids) {
    const still = sample(id, 0, 1);
    assert.deepEqual(still, sample(id, 0, 1));
    assert.notDeepEqual(still, sample(id, .25, 1));
    assert.notDeepEqual(still, sample(id, 0, 0));
    assert.notDeepEqual(still, sample(id, 0, 2));
  }
  assert.throws(() => sample('constructor', 0, 1), RangeError);
});

test('pattern primitives including stroke caps stay in bounds across transitions', () => {
  for (const id of ids) {
    for (let i = 0; i <= 300; i++) {
      const t = i * .071;
      const frame = sample(id, t, 1 + Math.cos(t));
      assert.ok(frame.length > 0);
      for (const { points, width, opacity } of frame) {
        assert.ok(width > 0 && opacity >= 0 && opacity <= 1, id);
        assert.ok(points.length > 0);
        for (const p of points) assert.ok(Math.hypot(...p) + width / 2 <= 29, id);
      }
    }
  }
});
