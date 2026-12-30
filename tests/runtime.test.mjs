import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createLoader, renderSVG } from 'agent-curve-loaders';

function environment(t) {
  const { window } = new JSDOM('<canvas></canvas><canvas></canvas>', { pretendToBeVisual: true });
  t.after(() => window.close());
  const frames = new Map();
  let id = 0;
  window.requestAnimationFrame = cb => { frames.set(++id, cb); return id; };
  window.cancelAnimationFrame = i => frames.delete(i);
  const query = new window.EventTarget();
  query.matches = false;
  window.matchMedia = () => query;
  const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}) });
  window.HTMLCanvasElement.prototype.getContext = () => ctx;
  return {
    canvases: window.document.querySelectorAll('canvas'), frames,
    reduced(value) { query.matches = value; query.dispatchEvent(new window.Event('change')); },
    tick(time) {
      const entries = [...frames.values()];
      frames.clear();
      entries.forEach(cb => cb(time));
    }
  };
}

test('instances share one frame, pause in reduced motion, and stop after terminal marks', t => {
  const env = environment(t);
  const [a, b] = [...env.canvases].map(c => createLoader(c));
  assert.equal(env.frames.size, 1);
  env.tick(10);
  env.reduced(true);
  assert.equal(env.frames.size, 0);
  b.update({ state: 'error' });
  assert.equal(b.toSVG(), renderSVG({ state: 'error' }));
  env.reduced(false);
  assert.equal(env.frames.size, 1);
  a.update({ state: 'done' });
  for (let n = 1; n <= 90; n++) env.tick(n * 20);
  assert.equal(env.frames.size, 0);
  a.replay();
  assert.equal(env.frames.size, 1);
  a.destroy();
  b.destroy();
  assert.equal(env.frames.size, 0);
});

test('invalid patches leave the prior frame intact and replacing a canvas releases its old owner', t => {
  const { canvases: [canvas], frames } = environment(t);
  const original = createLoader(canvas, { label: 'Checking', color: '#abc' });
  const before = original.toSVG();
  for (const options of [{ curve: 'toString' }, { state: '__proto__' }, { size: 0 }, { speed: NaN }, { color: 'url(x)' }]) {
    assert.throws(() => original.update(options));
    assert.equal(original.toSVG(), before);
  }
  const replacement = createLoader(canvas, { paused: true, state: 'waiting' });
  assert.equal(frames.size, 0);
  original.update({ state: 'working' });
  assert.equal(replacement.toSVG(), renderSVG({ state: 'waiting' }));
  assert.equal(canvas.getAttribute('aria-hidden'), 'true');
  replacement.destroy();
  replacement.destroy();
});
