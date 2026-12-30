'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../geometry.js');
require('../dynamics.js');
require('../patterns.js');
require('../loader.js');

const shapes = ['rose', 'lemniscate', 'spirograph', 'knot', 'superellipse', 'ripple', 'circle', 'moon', 'three',
  'heart', 'butterfly', 'spiral', 'star', 'lissajous', 'hexagon'];
const live = ['precession', 'lorenz', 'harmonograph'];
const states = ['thinking', 'working', 'waiting'];
const inside = p => p.every(Number.isFinite) && Math.hypot(...p) <= 29;

test('all closed templates have 240 distinct intervals and fit the canvas', () => {
  for (const id of shapes) {
    for (const state of states) {
      const line = CurveGeometry.path(id, state);
      assert.equal(line.length, 240);
      assert.ok(line.every(inside));
      assert.notDeepEqual(line[0], line.at(-1));
    }
  }
  const square = [[0, 0], [4, 0], [4, 4], [0, 4]];
  assert.deepEqual(CurveGeometry.resample(square, 8),
    [[0, 0], [2, 0], [4, 0], [4, 2], [4, 4], [2, 4], [0, 4], [0, 2]]);
});

test('interrupted morph keeps its current points and reaches the final shape', () => {
  for (const id of shapes) {
    const l = new CurveLoader(id);
    const original = structuredClone(l.path);
    l.setState('working');
    for (let i = 0; i < 8; i++) l.step(.02);
    const mid = structuredClone(l.path);
    l.setState('waiting');
    l.step(0);
    assert.deepEqual(l.path, mid);
    for (let i = 0; i < 27; i++) l.step(.02);
    assert.deepEqual(l.path, CurveGeometry.path(id, 'waiting'));
    assert.deepEqual(original, CurveGeometry.path(id));
  }
});

test('live simulations stay inside the frame across rates and state changes', () => {
  for (const id of live) {
    for (const rate of [20, 60, 120]) {
      const d = new CurveDynamics(id);
      for (const state of states) {
        for (let i = 0; i < 4 * rate; i++) {
          const { guide, trail, sun } = d.step(1 / rate, state);
          assert.ok(guide.every(inside) && trail.every(inside) && (!sun || inside(sun)), id);
        }
      }
    }
  }
});

test('terminal marks replace every loader and reduced motion snaps to its target', () => {
  for (const id of shapes.concat(live, CurvePatterns.ids)) {
    const l = new CurveLoader(id);
    for (const name of ['done', 'error']) {
      l.setState(name);
      for (let i = 0; i < 16; i++) l.step(.02);
      assert.equal(l.opacity, 0);
      l.setState('waiting');
      l.step(0, true);
      assert.equal(l.opacity, 1);
      if (l.pattern) {
        assert.equal(l.energy, 0);
        continue;
      }
      assert.equal(l.settings.guide, .6);
      if (!l.sim) assert.deepEqual(l.path, CurveGeometry.path(id, 'waiting'));
    }
  }
});
