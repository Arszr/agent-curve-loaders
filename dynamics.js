(() => {
  'use strict';

  const { PI, sin, cos, exp, min, max, sqrt } = Math;
  const TAU = 2 * PI;
  const points = n => Array.from({ length: n }, () => [0, 0]);
  const rates = { thinking: 1, working: 1.8, waiting: 0.45, done: 0, error: 0 };

  class Precession {
    constructor() {
      this.frame = { guide: points(241), trail: points(30), sun: [0, 0] };
      this.mean = 2.4;
      this.angle = 2.6;
      this.eccentricity = 0.45;
      this.turn = 0.42;
    }

    advance(dt, state, blend) {
      const e = state === 'working' ? 0.58 : state === 'waiting' ? 0.25 : 0.45;
      const turn = state === 'working' ? 1.6 : state === 'waiting' ? 0 : 0.42;
      this.eccentricity += (e - this.eccentricity) * blend;
      this.turn += (turn - this.turn) * blend;

      const a = 24.5;
      const delta = dt * 60 / a;
      this.mean = (this.mean + delta) % TAU;
      this.angle = (this.angle + delta * this.turn / TAU) % TAU;
      const c = cos(this.angle), s = sin(this.angle);
      const b = a * sqrt(1 - this.eccentricity ** 2);

      // Solve E - e sin(E) = M. Equal time steps sweep out equal areas.
      let E = this.mean;
      for (let i = 0; i < 5; i++) {
        E -= (E - this.eccentricity * sin(E) - this.mean) / (1 - this.eccentricity * cos(E));
      }

      const { guide, trail, sun } = this.frame;
      sun[0] = a * this.eccentricity * c;
      sun[1] = a * this.eccentricity * s;
      for (let i = 0; i < guide.length; i++) {
        const t = TAU * i / (guide.length - 1);
        const x = a * cos(t), y = b * sin(t);
        guide[i][0] = c * x - s * y;
        guide[i][1] = s * x + c * y;
      }
      for (let i = 0; i < trail.length; i++) {
        const t = E - TAU * 0.12 * (1 - i / (trail.length - 1));
        const x = a * cos(t), y = b * sin(t);
        trail[i][0] = c * x - s * y;
        trail[i][1] = s * x + c * y;
      }
    }
  }

  // Retain one extra point so the head can move smoothly between integration steps.
  const HISTORY = 1001;
  const rho = { thinking: 28, working: 99.96, waiting: 160 };

  class Lorenz {
    constructor() {
      const guide = points(260);
      this.frame = { guide, trail: guide.slice(-44) };
      this.xs = new Float64Array(HISTORY);
      this.zs = new Float64Array(HISTORY);
    }

    seed(target) {
      this.x = this.xs[0] = -6;
      this.y = -8;
      this.z = this.zs[0] = 25;
      this.rho = target;
      this.index = this.fraction = 0;
      for (let i = 1; i < HISTORY; i++) this.integrate();
      this.cx = this.cy = this.scale = 0;
    }

    // Fixed-step Runge–Kutta keeps the dynamics independent of the display rate.
    integrate() {
      const h = 0.0045, beta = 8 / 3;
      const { x, y, z, rho } = this;
      let dx = 0, dy = 0, dz = 0, sx = 0, sy = 0, sz = 0;
      for (let i = 0; i < 4; i++) {
        const step = i === 3 ? h : h / 2;
        const u = x + step * dx, v = y + step * dy, w = z + step * dz;
        const weight = i === 1 || i === 2 ? 2 : 1;
        dx = 10 * (v - u);
        dy = u * (rho - w) - v;
        dz = u * v - beta * w;
        sx += weight * dx;
        sy += weight * dy;
        sz += weight * dz;
      }
      this.index = (this.index + 1) % HISTORY;
      this.xs[this.index] = this.x = x + h * sx / 6;
      this.y = y + h * sy / 6;
      this.zs[this.index] = this.z = z + h * sz / 6;
    }

    advance(dt, state, blend) {
      if (!this.scale || !dt) this.seed(rho[state]);
      this.rho += (rho[state] - this.rho) * blend;
      this.fraction += 230 * dt;
      while (this.fraction >= 1) {
        this.integrate();
        this.fraction--;
      }

      // Fit the latest 1000 samples. Ease the camera back in as old loops leave view.
      const { xs, zs, index, fraction, frame } = this;
      let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
      for (let i = 0; i < HISTORY; i++) {
        if (i === index) continue;
        left = min(left, xs[i]);
        right = max(right, xs[i]);
        low = min(low, zs[i]);
        high = max(high, zs[i]);
      }
      const ease = this.scale ? blend : 1;
      this.cx += ((left + right) / 2 - this.cx) * ease;
      this.cy += ((low + high) / 2 - this.cy) * ease;
      let radius2 = 1;
      for (let i = 0; i < HISTORY; i++) {
        radius2 = max(radius2, (xs[i] - this.cx) ** 2 + (zs[i] - this.cy) ** 2);
      }
      const fit = 26 / sqrt(radius2);
      this.scale = min(fit, this.scale + (fit - this.scale) * ease);
      const line = frame.guide;
      for (let i = 0; i < line.length; i++) {
        const j = (index + HISTORY - line.length + i) % HISTORY;
        const k = (j + 1) % HISTORY;
        line[i][0] = (xs[j] + (xs[k] - xs[j]) * fraction - this.cx) * this.scale;
        line[i][1] = (this.cy - zs[j] - (zs[k] - zs[j]) * fraction) * this.scale;
      }
    }
  }

  class Harmonograph {
    constructor() {
      // 20 samples per unit of pendulum time; the last 2.6 units carry the ink.
      const guide = points(181);
      this.frame = { guide, trail: guide.slice(-53), opacity: 1 };
      this.time = 10;
    }

    advance(dt) {
      this.time = (this.time + dt * 5) % 110;
      this.frame.opacity = min(1, this.time / 3, (110 - this.time) / 3);
      const line = this.frame.guide;
      for (let i = 0; i < line.length; i++) {
        const t = max(0, this.time - (line.length - 1 - i) / 20);
        const u = t / 2, k = 14 * exp(-0.022 * t);
        line[i][0] = k * (sin(2 * u) + 0.8 * sin(3 * u + 1.6));
        line[i][1] = k * (sin(3.006 * u) + 0.8 * sin(2.003 * u + 3.1));
      }
    }
  }

  const models = { precession: Precession, lorenz: Lorenz, harmonograph: Harmonograph };

  globalThis.CurveDynamics = class CurveDynamics {
    constructor(id) {
      this.model = new models[id]();
      this.rate = 1;
      this.state = null;
    }

    step(dt, state = 'thinking') {
      const active = rates[state] > 0;
      if (!this.state && !active) this.step(0, 'thinking');
      if (!active || (!dt && this.state === state)) return this.model.frame;
      const blend = this.state && dt ? 1 - exp(-7 * dt) : 1;
      this.state = state;
      this.rate += (rates[state] - this.rate) * blend;
      this.model.advance(dt * this.rate, state, blend);
      return this.model.frame;
    }
  };
})();
