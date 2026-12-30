(() => {
  'use strict';

  const { PI, sin, cos, abs, sign, hypot } = Math;
  const TAU = 2 * PI;
  const cache = new Map();

  // Include the closing segment in the length, but never emit the start point twice.
  function resample(points, count = 240) {
    const n = points.length;
    if (!n) return [];
    const lengths = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) {
      const [x, y] = points[i];
      const [u, v] = points[(i + 1) % n];
      lengths[i + 1] = lengths[i] + hypot(u - x, v - y);
    }

    let segment = 0;
    return Array.from({ length: count }, (_, i) => {
      const d = lengths[n] * i / count;
      while (segment < n - 1 && lengths[segment + 1] <= d) segment++;
      const span = lengths[segment + 1] - lengths[segment];
      const t = span ? (d - lengths[segment]) / span : 0;
      const [x, y] = points[segment];
      const [u, v] = points[(segment + 1) % n];
      return [x + (u - x) * t, y + (v - y) * t];
    });
  }

  function trace(point, period = TAU) {
    const n = 240 * 8;
    return resample(Array.from({ length: n }, (_, i) => point(period * i / n)));
  }

  const polar = (r, t) => [r * cos(t), r * sin(t)];
  const circle = (r = 23, offset = 0) => trace(t => polar(r, t + offset));

  function makePath(id, state) {
    const working = state === 'working';
    const waiting = state === 'waiting';
    switch (id) {
      case 'rose': {
        const k = waiting ? 2 : working ? 5 : 3;
        // Odd k traces the entire rose in half a revolution.
        return trace(t => polar(26 * cos(k * t), t - PI / 2), k % 2 ? PI : TAU);
      }
      case 'lemniscate':
        if (waiting) return circle();
        return trace(t => {
          const x = 25.5 * cos(t) / (1 + sin(t) ** 2);
          return [x, x * sin(t)];
        });
      case 'spirograph': {
        const [R, r, d] = waiting ? [3, 1, 1.2] : working ? [7, 4, 6] : [5, 3, 5];
        const a = R - r;
        const scale = 26 / (a + d);
        // For these coprime radii, the small circle's centre completes r orbits.
        return trace(t => [
          scale * (a * cos(r * t) + d * cos(a * t)),
          scale * (a * sin(r * t) - d * sin(a * t)),
        ]);
      }
      case 'knot': {
        if (waiting) return circle(23, -PI / 2);
        const [p, s] = working ? [3, 8.4] : [2, 8.6];
        return trace(t => [
          s * (sin(t) + 2 * sin(p * t)),
          s * (cos(t) - 2 * cos(p * t)),
        ]);
      }
      case 'superellipse': {
        if (waiting) return circle();
        const [n, r] = working ? [2 / 3, 26] : [4, 22];
        const axis = value => r * sign(value) * abs(value) ** (2 / n);
        return trace(t => [axis(cos(t)), axis(sin(t))]);
      }
      case 'ripple': {
        const [n, a] = waiting ? [3, 3] : working ? [9, 4.5] : [6, 4];
        return trace(t => polar(22 + a * sin(n * t), t));
      }
      case 'circle': return circle();
      case 'moon': return circle(24);
      case 'three':
        return waiting ? circle() : trace(t => [25.5 * cos(t), 14 * sin(2 * t)]);
      default: throw new RangeError('Unknown curve: ' + id);
    }
  }

  // Coordinates are relative to the canvas centre. Keep templates unchanged during morphs.
  function path(id, state = 'thinking') {
    const key = id + '/' + state;
    if (!cache.has(key)) cache.set(key, makePath(id, state));
    return cache.get(key);
  }

  globalThis.CurveGeometry = { path, resample };
})();
