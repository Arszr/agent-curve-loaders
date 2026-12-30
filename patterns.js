(() => {
  'use strict';

  // Each pattern produces the same round-capped primitives for Canvas and SVG.
  // The host scales time and eases energy from 0 (waiting) to 2 (working).
  const { sin, cos, PI } = Math;
  const TAU = 2 * PI;
  const polar = (r, a) => [r * cos(a), r * sin(a)];
  const unit = angle => .5 + .5 * cos(angle);

  function pulse(t, energy, paint) {
    for (let i = -2; i <= 2; i++) {
      const x = 10.7 * i;
      const beat = unit(t * 5 - i * 1.32);
      const envelope = 1 - .13 * i * i;
      const h = 3 + envelope * (2.5 + (7 + 5 * energy) * beat);
      paint([[x, -h], [x, h]], 6.6, .43 + .57 * beat);
    }
  }

  function orbit(t, energy, paint) {
    const electrons = [];
    for (let i = 0; i < 3; i++) {
      const axis = i * TAU / 3 + .22 * t - PI / 6;
      const c = cos(axis), s = sin(axis);
      function point(phase) {
        const x = 24.5 * cos(phase);
        const y = (6 + 2.2 * energy) * sin(phase);
        return [c * x - s * y, s * x + c * y];
      }
      const ring = Array.from({ length: 64 }, (_, j) => point(j * TAU / 64));
      paint(ring, 1.9, .36, 0, true);
      electrons.push(point(3.25 * t + .14 * (i - 1)));
    }
    paint([[0, 0]], 5.2, .68);
    for (const p of electrons) paint([p], 6, 1);
  }

  function bloom(t, energy, paint) {
    const bend = .08 + .18 * energy;
    const aperture = 10.4 + 1.9 * sin(3 * t) + 1.4 * (1 - energy);
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10 + .53 * t;
      const light = unit(a - 3.6 * t + PI / 2);
      const inside = polar(aperture - 1.5 * light, a);
      const outside = polar(22 + light * 3.4, a + bend);
      paint([inside, outside], 4.4 + 1.55 * light, .19 + .81 * light ** 1.5);
    }
  }

  function wave(t, energy, paint) {
    for (let i = -4; i <= 4; i++) {
      const theta = i * (.54 + .2 * energy) - 4.3 * t;
      const y = sin(theta) * (6.8 + 4.6 * energy) * (1 - .029 * i * i);
      const light = unit(theta - PI / 3);
      paint([[i * 5.95, y]], 4.2 + 1.5 * light, .28 + .72 * light);
    }
  }

  function dna(t, energy, paint) {
    // A tilted axis keeps this helix distinct from the horizontal wave.
    const c = cos(.36), s = sin(.36);
    const tilt = (x, y) => [x * c - y * s, y * c + x * s];
    const radius = 7 + energy * 2.9;
    const phase = i => i * (.72 + energy * .19) - 3.1 * t;
    for (const side of [-1, 1]) {
      const strand = Array.from({ length: 49 }, (_, j) => {
        const i = j / 8 - 3;
        return tilt(side * radius * cos(phase(i)), 7.15 * i);
      });
      paint(strand, 1.5, .28);
    }
    for (let i = -3; i <= 3; i++) {
      const x = radius * cos(phase(i));
      const depth = sin(phase(i));
      const y = i * 7.15;
      const near = tilt(depth < 0 ? -x : x, y);
      const far = tilt(depth < 0 ? x : -x, y);
      const d = Math.abs(depth);
      paint([far, near], 1.8, .39);
      paint([far], 5.2 - d, .72 - .44 * d);
      paint([near], 5.2 + d, .72 + .28 * d);
    }
  }

  function eclipse(t, energy, paint) {
    for (let i = 0; i < 3; i++) {
      const r = 24.5 - 7.8 * i;
      const direction = i === 1 ? -1 : 1;
      const lead = direction * t * (2.6 + .95 * i) - PI / 2 + i * 1.9;
      const sweep = PI * (.52 + .22 * energy + .54 * unit(t * 2.3 - i * 1.9));
      const arc = Array.from({ length: 49 }, (_, j) =>
        polar(r, lead - direction * sweep * (1 - j / 48)));
      paint(arc, 4.4, 1 - .26 * i);
    }
  }

  const patterns = { pulse, orbit, bloom, wave, dna, eclipse };
  const ids = Object.freeze(Object.keys(patterns));
  function draw(id, time, energy, paint) {
    if (!Object.hasOwn(patterns, id)) throw new RangeError('Unknown pattern: ' + id);
    patterns[id](time, energy, paint);
  }
  globalThis.CurvePatterns = { ids, draw };
})();
