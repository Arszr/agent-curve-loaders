'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
require('../geometry.js');
require('../dynamics.js');
require('../patterns.js');
require('../loader.js');

const gradient = { from: '#F50', to: '#7811ee', angle: 90 };
const read = (loader, ink = gradient) => loader.toSVG(48, '#abc', ink);

test('gradients use the full user space for strokes, filled shapes, dots and terminal marks', t => {
  const dom = new JSDOM();
  t.after(() => dom.window.close());
  const parser = new dom.window.DOMParser();
  for (const id of ['rose', 'moon', 'precession', ...CurvePatterns.ids]) {
    const l = new CurveLoader(id);
    for (const state of ['thinking', 'working', 'waiting', 'done', 'error']) {
      l.setState(state);
      l.step(0, true);
      const xml = read(l);
      assert.equal(xml, read(l));
      assert.doesNotMatch(xml, /NaN|Infinity|undefined|href=|<image|<script/);
      const root = parser.parseFromString(xml, 'image/svg+xml').documentElement;
      const line = root.querySelector('linearGradient');
      assert.ok(line, id + ' ' + state);
      assert.equal(line.getAttribute('gradientUnits'), 'userSpaceOnUse');
      assert.deepEqual(['x1', 'y1', 'x2', 'y2'].map(k => +line.getAttribute(k)), [-20, 0, 20, 0]);
      assert.deepEqual([...line.children].map(s => s.getAttribute('stop-color')), [gradient.from, gradient.to]);
      const shapes = root.querySelectorAll('path, circle');
      assert.ok(shapes.length);
      for (const shape of shapes) {
        const paint = shape.getAttribute('stroke') ?? shape.getAttribute('fill') ?? root.getAttribute('fill');
        assert.equal(paint, 'url(#' + line.id + ')');
      }
    }
  }
});

test('Canvas and SVG counter-rotate their gradients and keep the check upright during a fade', () => {
  const loader = new CurveLoader('rose');
  loader.angle = Math.PI / 2;
  loader.setState('done');
  loader.step(.2);
  const paints = [];
  const ctx = {
    save() {}, restore() {}, setTransform() {}, clearRect() {}, rotate() {}, beginPath() {},
    moveTo() {}, lineTo() {}, closePath() {}, stroke() { paints.push(this.strokeStyle); },
    createLinearGradient(...coords) {
      return { coords: coords.map(x => x || 0), stops: [], addColorStop(t, c) { this.stops.push([t, c]); } };
    },
  };
  loader.draw({ width: 96, height: 96, getContext: () => ctx }, { gradient });
  const body = paints[0], mark = paints.at(-1);
  assert.deepEqual(body.coords, [0, 20, 0, -20]);
  assert.deepEqual(mark.coords, [-20, 0, 20, 0]);
  for (const brush of [body, mark]) assert.deepEqual(brush.stops, [[0, gradient.from], [1, gradient.to]]);
  const xml = read(loader);
  assert.match(xml, /x1="0" y1="20" x2="0" y2="-20"/);
  assert.match(xml, /x1="-20" y1="0" x2="20" y2="0"/);
  assert.equal(new Set([...xml.matchAll(/<linearGradient id="([^"]+)"/g)].map(m => m[1])).size, 2);
});

test('gradient values are validated and normalized without changing solid SVG behavior', () => {
  const loader = new CurveLoader('moon');
  assert.equal(read(loader, null), loader.toSVG(48, '#abc'));
  assert.equal(read(loader, { ...gradient, angle: undefined }), read(loader, { ...gradient, angle: 135 }));
  assert.equal(read(loader, { ...gradient, angle: -270 }), read(loader));
  const id = value => read(loader, value).match(/<linearGradient id="([^"]+)"/)[1];
  assert.notEqual(id(gradient), id({ ...gradient, from: '#a54' }));
  assert.notEqual(id(gradient), id({ ...gradient, angle: 220 }));
  for (const patch of [{ from: 'red' }, { to: '#aaa" onload="' }, { angle: NaN }, { angle: '10' }, { angle: Infinity }]) {
    const invalid = { ...gradient, ...patch };
    assert.throws(() => read(loader, invalid), TypeError);
    assert.throws(() => loader.draw({}, { gradient: invalid }), TypeError);
  }
});
