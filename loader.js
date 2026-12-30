(() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => 1 - (1 - clamp(x)) ** 3;
  const mix = (a, b, t) => a + (b - a) * t;
  const motion = {
    thinking: { speed: 60, spin: 0, trail: .28, guide: 1, moon: .5 },
    working:  { speed: 96, spin: .9, trail: .22, guide: 1, moon: .95 },
    waiting:  { speed: 26, spin: 0, trail: .42, guide: .6, moon: 0 },
  };

  // Opaque tones avoid beads at the overlapping round ends of the trail.
  function palette(bg, fg) {
    return Array.from({ length: 256 }, (_, i) => {
      const rgb = bg.map((c, j) => Math.round(mix(c, fg[j], i / 255)));
      return 'rgb(' + rgb.join(',') + ')';
    });
  }
  const colors = {
    paper: palette([253, 253, 253], [17, 17, 19]),
    dark: palette([26, 26, 29], [248, 248, 250]),
    active: palette([37, 37, 41], [255, 255, 255]),
  };

  function length(path) {
    let d = 0, prev = path.at(-1);
    for (const p of path) {
      d += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      prev = p;
    }
    return d;
  }

  function guide(ctx, line, closed) {
    ctx.beginPath();
    ctx.moveTo(...line[0]);
    for (let i = 1; i < line.length; i++) ctx.lineTo(...line[i]);
    if (closed) ctx.closePath();
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }

  // For closed curves, walk through fractional indices to avoid quantizing the head.
  function trail(ctx, line, tones, fade, floor, end, count, loop = true) {
    const n = line.length;
    let x, y;
    const steps = Math.ceil(count);
    for (let i = 0; i <= steps; i++) {
      const s = i / steps;
      const index = loop ? (end - count * (1 - s) + n) % n : i;
      const j = Math.floor(index);
      const a = line[j], b = line[(j + 1) % n];
      const nx = mix(a[0], b[0], index - j);
      const ny = mix(a[1], b[1], index - j);
      if (i) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.lineWidth = 2.8 + 2.4 * s ** 1.1;
        ctx.strokeStyle = tones[Math.round(fade * mix(floor, 1, s ** 1.6))];
        ctx.stroke();
      }
      x = nx;
      y = ny;
    }
  }

  function moon(ctx, phase) {
    const side = phase < .5 ? 1 : -1;
    const cut = Math.cos(TAU * phase);
    const r = 25.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, side < 0);
    for (let i = 0; i <= 64; i++) {
      const t = Math.PI * (.5 - i / 64);
      ctx.lineTo(side * cut * r * Math.cos(t), r * Math.sin(t));
    }
    ctx.fill();
  }

  const marks = {
    done: [[-15, 1, -5, 11], [-5, 11, 15, -10]],
    error: [[-11, -11, 11, 11], [11, -11, -11, 11]],
  };

  function mark(ctx, type, time, opacity) {
    if (!type || time <= .14 || opacity <= 0) return;
    const t = clamp((time - .14) / .42);
    const split = type === 'done' ? .328 : .5;
    const elapsed = Math.max(0, time - .56);
    ctx.save();
    if (type === 'error') ctx.translate(1.6 * Math.sin(7 * TAU * elapsed) * Math.exp(-7 * elapsed), 0);
    ctx.globalAlpha = opacity;
    ctx.lineWidth = 4.8;
    marks[type].forEach(([x, y, u, v], i) => {
      const amount = i ? (t - split) / (1 - split) : Math.min(1, t / split);
      if (amount <= 0) return;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(mix(x, u, amount), mix(y, v, amount));
      ctx.stroke();
    });
    ctx.restore();
  }

  class CurveLoader {
    constructor(id, initialPhase = .1) {
      this.id = id;
      this.state = 'thinking';
      this.lineState = 'thinking';
      this.elapsed = 2;
      this.angle = 0;
      this.position = initialPhase;
      this.phase = .33;
      this.moonTime = 0;
      this.settings = { ...motion.thinking };
      this.startOpacity = 1;
      this.opacity = 1;
      this.previousMark = null;
      if (['precession', 'lorenz', 'harmonograph'].includes(id)) {
        this.sim = new CurveDynamics(id);
        this.frame = this.sim.step(0);
      } else {
        this.path = CurveGeometry.path(id);
        this.length = length(this.path);
      }
    }

    setState(state, replay = false) {
      if (this.state === state && !replay) return;
      if (!motion[state] && !marks[state]) throw new RangeError('Unknown state: ' + state);
      this.previousMark = marks[this.state] ? this.state : null;
      this.previousMarkTime = this.elapsed;
      this.startOpacity = this.opacity;
      this.state = state;
      this.elapsed = 0;
      if (motion[state] && !this.sim) {
        this.toPath = CurveGeometry.path(this.id, state);
        // Snapshot the actual interpolated curve, including interrupted transitions.
        this.fromPath = this.path === this.toPath ? null : this.path;
        if (this.fromPath) this.path = this.path.map(p => p.slice());
      }
      if (motion[state]) this.lineState = state;
    }

    step(dt, reduced = false) {
      const active = motion[this.state];
      this.elapsed = reduced ? 2 : this.elapsed + dt;
      this.opacity = mix(this.startOpacity, active ? 1 : 0, clamp(this.elapsed / .24));
      if (!active && !this.opacity) return;
      if (active && this.fromPath) {
        const u = ease(this.elapsed / .52);
        if (u === 1) {
          this.path = this.toPath;
          this.fromPath = null;
        } else {
          for (let i = 0; i < this.path.length; i++) {
            this.path[i][0] = mix(this.fromPath[i][0], this.toPath[i][0], u);
            this.path[i][1] = mix(this.fromPath[i][1], this.toPath[i][1], u);
          }
        }
        this.length = length(this.path);
      }
      const settings = this.settings;
      const target = motion[this.lineState];
      const k = reduced ? 1 : Math.min(1, dt * (active ? 7 : this.state === 'error' ? 16 : 4));
      for (const key in target) {
        let value = target[key];
        if (key === 'spin' && value) {
          if (this.id === 'moon') value = 2.4;
          if (this.id === 'three') value = 1.3;
          if (this.id === 'circle') value = 0;
        }
        if (this.id === 'three' && key === 'speed') value = this.lineState === 'working' ? 108 : this.lineState === 'waiting' ? 27 : 60;
        if (!active && (key === 'speed' || key === 'spin' || key === 'moon')) value = 0;
        settings[key] = mix(settings[key], value, k);
      }
      if (this.sim) {
        this.frame = this.sim.step(reduced ? 0 : dt, this.state);
        return;
      }
      if (reduced) return;
      this.position = (this.position + settings.speed * dt / Math.max(1, this.length)) % 1;
      this.angle = (this.angle + settings.spin * dt) % TAU;
      const lunar = this.id === 'moon';
      if ((lunar || this.id === 'three') && active && !target.spin) {
        const period = lunar ? TAU : Math.PI;
        this.angle -= (this.angle - period * Math.round(this.angle / period)) * k;
      }
      if (lunar && active) {
        this.moonTime += dt;
        if (this.state === 'waiting') {
          const dest = .27 + .1 * Math.sin(1.7 * this.moonTime);
          const delta = dest - this.phase;
          this.phase = (this.phase + (delta - Math.round(delta)) * k + 1) % 1;
        } else {
          this.phase = (this.phase + settings.moon * dt) % 1;
        }
      }
    }

    // A single simulation can be drawn on the tile and beside the live status.
    draw(canvas, surface = 'paper') {
      const ctx = canvas.getContext('2d');
      const tones = colors[surface];
      ctx.setTransform(canvas.width / 64, 0, 0, canvas.height / 64, canvas.width / 2, canvas.height / 2);
      ctx.clearRect(-32, -32, 64, 64);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (this.opacity > 0) {
        ctx.save();
        const frame = this.frame;
        const fade = 255 * this.opacity * (frame?.opacity ?? 1);
        const floor = .16 * this.settings.guide;
        ctx.strokeStyle = tones[Math.round(floor * fade)];
        ctx.fillStyle = tones[Math.round(fade)];
        if (frame) {
          guide(ctx, frame.guide, false);
          trail(ctx, frame.trail, tones, fade, floor, 0, frame.trail.length - 1, false);
          if (frame.sun) {
            ctx.beginPath();
            ctx.arc(...frame.sun, 3, 0, TAU);
            ctx.fill();
          }
        } else {
          ctx.rotate(this.angle);
          guide(ctx, this.path, true);
          if (this.id === 'moon') moon(ctx, this.phase);
          else {
            const heads = this.id === 'three' ? 3 : 1;
            const n = this.path.length;
            const count = (heads === 3 ? .08 : this.settings.trail) * n;
            for (let i = 0; i < heads; i++) {
              trail(ctx, this.path, tones, fade, floor, n * (this.position + i / heads), count);
            }
          }
        }
        ctx.restore();
      }
      ctx.strokeStyle = tones[255];
      mark(ctx, this.previousMark, this.previousMarkTime, 1 - this.elapsed / .16);
      mark(ctx, marks[this.state] && this.state, this.elapsed, 1);
    }
  }

  globalThis.CurveLoader = CurveLoader;
})();
