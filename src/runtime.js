// scripts/build.mjs provides CurveLoader in this module's private scope.
export const curves = Object.freeze(['rose', 'lemniscate', 'spirograph', 'knot', 'superellipse', 'ripple',
  'circle', 'moon', 'three', 'precession', 'lorenz', 'harmonograph',
  'heart', 'butterfly', 'spiral', 'star', 'lissajous', 'hexagon',
  'pulse', 'orbit', 'bloom', 'wave', 'dna', 'eclipse']);
export const states = Object.freeze(['thinking', 'working', 'waiting', 'done', 'error']);
const defaults = { curve: 'rose', state: 'thinking', size: 32, color: '#6366f1', gradient: null, speed: 1, paused: false, label: '' };

function normalize(options, previous = defaults) {
  const next = { ...previous };
  for (const name of Object.keys(defaults)) {
    if (Object.hasOwn(options, name)) next[name] = options[name] === undefined ? defaults[name] : options[name];
  }
  if (!curves.includes(next.curve)) throw new RangeError('Unknown curve: ' + next.curve);
  if (!states.includes(next.state)) throw new RangeError('Unknown loader state: ' + next.state);
  if (typeof next.color !== 'string' || !/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(next.color)) throw new TypeError('Expected #rgb or #rrggbb');
  if (next.gradient !== null) {
    const { from, to, angle = 135 } = next.gradient;
    if (![from, to].every(c => typeof c === 'string' && /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(c)))
      throw new TypeError('Gradient endpoints must be #rgb or #rrggbb');
    if (!Number.isFinite(angle)) throw new TypeError('Expected finite gradient angle');
    next.gradient = { from, to, angle: angle % 360 };
  }
  for (const [key, min, max] of [['size', 8, 512], ['speed', .1, 4]]) {
    if (!Number.isFinite(next[key]) || next[key] < min || next[key] > max) throw new RangeError(key + ' must be in ' + min + '–' + max);
  }
  if (typeof next.paused !== 'boolean' || typeof next.label !== 'string') throw new TypeError('Expected boolean paused and string label');
  return next;
}

function initial(options) {
  const loader = new CurveLoader(options.curve);
  loader.setState(options.state);
  return loader;
}

export function renderSVG(options = {}) {
  const config = normalize(options);
  const loader = initial(config);
  loader.step(0, true);
  return loader.toSVG(config.size, config.color, config.gradient);
}

// A single requestAnimationFrame per window, including when many framework components mount.
const clocks = new WeakMap();
const instances = new WeakMap();
function clockFor(win) {
  if (clocks.has(win)) return clocks.get(win);
  const active = new Set();
  let frame = null;
  function tick(time) {
    frame = null;
    for (const step of active) step(time);
    if (active.size && frame === null) frame = win.requestAnimationFrame(tick);
  }
  const clock = (step, enabled) => {
    if (enabled) {
      active.add(step);
      if (frame === null) frame = win.requestAnimationFrame(tick);
    } else {
      active.delete(step);
      if (!active.size && frame !== null) {
        win.cancelAnimationFrame(frame);
        frame = null;
      }
    }
  };
  clocks.set(win, clock);
  return clock;
}

export function createLoader(canvas, options = {}) {
  if (!canvas?.getContext?.('2d')) throw new TypeError('A 2D canvas is required');
  let config = normalize(options);
  instances.get(canvas)?.destroy();
  const doc = canvas.ownerDocument;
  const win = doc.defaultView;
  const clock = clockFor(win);
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  let visible = true, disposed = false, last = null;
  let loader = initial(config);
  const observer = win.IntersectionObserver && new win.IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    sync();
  });

  function sync() {
    if (disposed) return;
    const settled = (config.state === 'done' || config.state === 'error') && loader.elapsed >= 1.2;
    const run = visible && !doc.hidden && !config.paused && !reduced?.matches && !settled;
    if (!run) last = null;
    clock(step, run);
  }
  function step(time) {
    const dt = last == null ? 0 : Math.min(.1, Math.max(0, time - last) / 1000) * config.speed;
    last = time;
    const count = Math.max(1, Math.ceil(dt / .05));
    for (let i = 0; i < count; i++) loader.step(dt / count);
    loader.draw(canvas, config);
    sync();
  }
  function paint(snap = false) {
    if (disposed) return;
    const pixelSize = Math.round(config.size * Math.max(2, Math.min(3, win.devicePixelRatio || 1)));
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) canvas.width = canvas.height = pixelSize;
    canvas.style.width = canvas.style.height = config.size + 'px';
    if (config.label) {
      canvas.removeAttribute('aria-hidden');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', config.label);
    } else {
      canvas.removeAttribute('role');
      canvas.removeAttribute('aria-label');
      canvas.setAttribute('aria-hidden', 'true');
    }
    if (snap || reduced?.matches) loader.step(0, true);
    loader.draw(canvas, config);
    sync();
  }
  function repaint() { paint(); }
  const handle = {
    update(patch) {
      if (disposed) return;
      const next = normalize(patch, config);
      const shapeChanged = next.curve !== config.curve;
      const stateChanged = next.state !== config.state;
      if (shapeChanged) loader = initial(next);
      else if (stateChanged) loader.setState(next.state);
      config = next;
      paint((stateChanged || shapeChanged) && config.paused);
    },
    replay() {
      if (disposed) return;
      loader = initial(config);
      last = null;
      paint(config.paused);
    },
    toSVG() { return loader.toSVG(config.size, config.color, config.gradient); },
    destroy() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      doc.removeEventListener('visibilitychange', sync);
      reduced?.removeEventListener('change', repaint);
      win.removeEventListener('resize', repaint);
      clock(step, false);
      instances.delete(canvas);
    }
  };
  paint(config.paused);
  observer?.observe(canvas);
  reduced?.addEventListener('change', repaint);
  win.addEventListener('resize', repaint);
  doc.addEventListener('visibilitychange', sync);
  instances.set(canvas, handle);
  return handle;
}
