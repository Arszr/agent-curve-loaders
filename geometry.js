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

  // Asymmetric paths need optical centering and room to rotate inside the canvas.
  function fit(line, radius = 26.5) {
    const xs = line.map(p => p[0]), ys = line.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const scale = radius / Math.max(...line.map(([x, y]) => hypot(x - cx, y - cy)));
    return line.map(([x, y]) => [(x - cx) * scale, (y - cy) * scale]);
  }

  // A quadratic arc trims each vertex, leaving the middle of each edge straight.
  function polygon(sides, inner, trim) {
    const n = inner ? sides * 2 : sides;
    const vertices = Array.from({ length: n }, (_, i) =>
      polar(inner && i % 2 ? inner : 27, i * TAU / n - PI / 2));
    return trace(t => {
      const i = Math.floor(t);
      const a = vertices[(i + n - 1) % n], b = vertices[i], c = vertices[(i + 1) % n];
      const u = (t - i) * 2;
      const before = u < 1 ? trim * (1 - u) ** 2 : 0;
      const after = u < 1 ? trim * u ** 2 : trim + (u - 1) * (1 - 2 * trim);
      return b.map((x, j) => x + before * (a[j] - x) + after * (c[j] - x));
    }, n);
  }

  function butterfly(width, lift, radius) {
    // Draw the right wing from the upper notch through the waist, then mirror it.
    const points = [
      [0, -3], [9, -19], [26, -27], [22, -10],
      [21, -5], [17, -2], [11, 0],
      [24, 3], [17, 21], [10, 18],
      [5, 16], [3, 8], [0, 3],
    ];
    return fit(trace(t => {
      const right = t <= 4;
      const v = right ? t : 8 - t;
      const i = Math.min(3, Math.floor(v));
      const u = v - i, w = 1 - u;
      const [x, y] = [0, 1].map(j =>
        w ** 3 * points[i * 3][j] + 3 * w ** 2 * u * points[i * 3 + 1][j] +
        3 * w * u ** 2 * points[i * 3 + 2][j] + u ** 3 * points[i * 3 + 3][j]);
      return [(right ? width : -width) * x, y * (y < 0 ? lift : 1)];
    }, 8), radius);
  }

  function spiral(turns) {
    // Interleave two Archimedean arms half a turn apart. Join them with a
    // semicircle at the rim, avoiding a straight radial line across the coils.
    const angle = TAU * turns;
    const pitch = 26 / angle;
    const cap = pitch * PI / 2;
    return fit(trace(t => {
      if (t < angle) return polar(pitch * t, t - angle);
      const u = t - angle;
      if (u < PI) return [26 - cap + cap * cos(u), cap * sin(u)];
      return polar(pitch * (angle - u), PI - u);
    }, 2 * angle));
  }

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
      case 'heart': {
        const depth = waiting ? 3 : working ? 7 : 5;
        return fit(trace(t => [
          16 * sin(t) ** 3,
          -13 * cos(t) + depth * cos(2 * t) + 2 * cos(3 * t) + cos(4 * t),
        ]));
      }
      case 'butterfly':
        return waiting ? butterfly(.62, .9, 22) : working ? butterfly(.83, 1.23) : butterfly(1, 1);
      case 'spiral':
        return spiral(waiting ? .93 : working ? 1.95 : 1.4);
      case 'star':
        return polygon(waiting ? 4 : working ? 7 : 5, waiting ? 10 : 13, .22);
      case 'lissajous': {
        const m = waiting ? 1 : working ? 3 : 2;
        return trace(t => [20.5 * sin(m * t), 17.2 * sin((m + 1) * t)]);
      }
      case 'hexagon':
        return polygon(waiting ? 5 : working ? 8 : 6, 0, .19);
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
