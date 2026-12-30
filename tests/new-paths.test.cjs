'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../geometry.js');

const states = ['thinking', 'working', 'waiting'];

test('six additional paths have distinct, bounded contours with no seam jumps', () => {
  for (const id of ['heart', 'butterfly', 'spiral', 'star', 'lissajous', 'hexagon']) {
    const paths = states.map(state => CurveGeometry.path(id, state));
    for (const [i, line] of paths.entries()) {
      assert.equal(line.length, 240);
      assert.notDeepEqual(line, paths[(i + 1) % paths.length]);
      assert.ok(line.every(p => Math.hypot(...p) <= 27), id);
      const lengths = line.map(([x, y], j) => {
        const [u, v] = line[(j + 1) % line.length];
        return Math.hypot(u - x, v - y);
      });
      assert.ok(Math.min(...lengths) > .1 && Math.max(...lengths) < 2, id);
    }
  }
});

test('rounded stars and polygons retain the exact corner count in each state', () => {
  for (const [id, expected] of [['star', [5, 7, 4]], ['hexagon', [6, 8, 5]]]) {
    const counts = states.map(state => {
      const radii = CurveGeometry.path(id, state).map(p => Math.hypot(...p));
      return radii.filter((r, i) => r >= radii.at(i - 1) && r > radii[(i + 1) % radii.length]).length;
    });
    assert.deepEqual(counts, expected);
  }
});
