'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
require('../geometry.js');
require('../dynamics.js');
require('../patterns.js');
require('../loader.js');

const families = [
  'rose', 'lemniscate', 'spirograph', 'knot', 'superellipse', 'ripple',
  'circle', 'moon', 'three', 'precession', 'lorenz', 'harmonograph',
  'heart', 'butterfly', 'spiral', 'star', 'lissajous', 'hexagon', ...CurvePatterns.ids,
];

test('all 120 combinations export self-contained SVG without a browser', () => {
  const dom = new JSDOM();
  const parser = new dom.window.DOMParser();
  for (const family of families) {
    const loader = new CurveLoader(family);
    for (const state of ['thinking', 'working', 'waiting', 'done', 'error']) {
      loader.setState(state);
      for (let n = 0; n < 65; n++) loader.step(.02);
      const svg = loader.toSVG(48, '#FA2');
      const root = parser.parseFromString(svg, 'image/svg+xml').documentElement;
      assert.equal(root.localName, 'svg');
      assert.equal(root.getAttribute('viewBox'), '-32 -32 64 64');
      assert.equal(root.getAttribute('width'), '48');
      assert.equal(root.getAttribute('height'), '48');
      assert.equal(root.getAttribute('color'), '#FA2');
      assert.ok(root.querySelector('path, circle'));
      assert.equal(root.querySelector('script, foreignObject, image, rect'), null);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|data:|href=/);
      if (state === 'done' || state === 'error') {
        assert.equal(root.querySelectorAll('path').length, 2);
        assert.equal(root.querySelector('g, circle'), null);
        assert.equal(root.querySelector('path').getAttribute('stroke-width'), '4.8');
      } else if (family === 'precession') {
        assert.ok(root.querySelector('circle'));
      } else if (state === 'waiting' && !loader.pattern) {
        assert.equal(root.querySelector('path').getAttribute('opacity'), '0.096');
      }
    }
  }
  dom.window.close();
});

test('an SVG snapshot preserves a live transition without advancing it', () => {
  const loader = new CurveLoader('knot');
  loader.setState('working');
  loader.step(.04);
  const partial = loader.toSVG();
  assert.match(partial, /transform="rotate\(/);
  assert.equal(loader.toSVG(), partial);
  loader.step(.04);
  assert.notEqual(loader.toSVG(), partial);
  loader.setState('done');
  loader.step(.2);
  assert.match(loader.toSVG(), /stroke-width="4.8"/);
  assert.match(loader.toSVG(), /stroke-width="2.8"/);
});

test('invalid color and size cannot become SVG attributes', () => {
  const loader = new CurveLoader('rose');
  for (const color of ['#fff" onload="alert(1)', '#xyz', '#aaaa', '#12345678', '', {}, null]) {
    assert.throws(() => loader.toSVG(32, color), TypeError);
    assert.throws(() => loader.draw({}, { color }), TypeError);
  }
  for (const size of [0, -1, NaN, Infinity, '1" onload="alert(1)']) {
    assert.throws(() => loader.toSVG(size), RangeError);
  }
});

test('custom canvas trails maintain their ink color and increase opacity without round-cap overlap', () => {
  const strokes = [];
  const ctx = {
    save() {}, restore() {}, setTransform() {}, clearRect() {}, rotate() {}, beginPath() {},
    moveTo() {}, lineTo() {}, closePath() {},
    stroke() { strokes.push({ ink: this.strokeStyle, opacity: this.globalAlpha }); },
  };
  const canvas = { width: 96, height: 96, getContext: () => ctx };
  const loader = new CurveLoader('rose');
  loader.draw(canvas, { color: '#6366F1' });
  assert.ok(strokes.every(({ ink }) => ink === '#6366F1'));
  assert.equal(strokes[0].opacity, .16);
  let coverage = 0;
  for (const { opacity } of strokes) {
    const next = coverage + (1 - coverage) * opacity;
    assert.ok(next > coverage && next <= 1);
    coverage = next;
  }
  assert.equal(coverage, 1);
  for (const surface of ['paper', 'dark', 'active']) {
    strokes.length = 0;
    loader.draw(canvas, surface);
    assert.ok(strokes.every(({ ink, opacity }) => ink.startsWith('rgb(') && opacity === 1));
  }
});
