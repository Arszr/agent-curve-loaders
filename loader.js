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

  function hex(color) {
    if (typeof color !== 'string' || !/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color)) {
      throw new TypeError('Expected a hex color in #rgb or #rrggbb form');
    }
    return color;
  }

  // CSS angles start at the top. Counter-rotate the gradient in the shape's
  // coordinate space so its direction stays fixed while the loader spins.
  function gradientLine({ from, to, angle = 135 }, rotation = 0) {
    if (!Number.isFinite(angle)) throw new TypeError('Expected finite gradient angle');
    const a = (angle % 360) * TAU / 360 - rotation;
    // Most ink is within 20 units of the centre of the 64-unit viewBox.
    return {
      from: hex(from), to: hex(to),
      x: fmt(20 * Math.sin(a)), y: fmt(-20 * Math.cos(a)),
    };
  }

  function canvasInk(ctx, { from, to, x, y }) {
    const ink = ctx.createLinearGradient(-x, -y, x, y);
    ink.addColorStop(0, from);
    ink.addColorStop(1, to);
    return ink;
  }

  function svgInk(defs, { from, to, x, y }) {
    // Deterministic for server rendering. Two inline icons can only share a
    // paint server if their colors and coordinates are identical.
    const id = ['acl', from.slice(1), to.slice(1), Math.round(x * 1000), Math.round(y * 1000)].join('-');
    defs.push('<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + -x +
      '" y1="' + -y + '" x2="' + x + '" y2="' + y + '">' +
      '<stop offset="0" stop-color="' + from + '"/><stop offset="1" stop-color="' + to +
      '"/></linearGradient>');
    return 'url(#' + id + ')';
  }

  // Only a partially visible rotating body and a simultaneous check/cross
  // need two different coordinate systems in a single frame.
  function markGradient(loader, gradient, line) {
    if (!line || !loader.angle || !loader.opacity) return null;
    const entering = Object.hasOwn(marks, loader.state) && loader.elapsed > .14;
    const leaving = loader.previousMark && loader.elapsed < .16;
    if (!entering && !leaving) return null;
    const fixed = gradientLine(gradient);
    return fixed.x === line.x && fixed.y === line.y ? null : fixed;
  }

  // Walk the closed path at fractional indices so the head never snaps to a vertex.
  function sampleTrail(points, line, end, count) {
    const n = line.length;
    const steps = Math.ceil(count);
    points.length = steps + 1;
    for (let i = 0; i <= steps; i++) {
      const t = (end - count * (1 - i / steps) + n) % n;
      const j = Math.floor(t);
      const a = line[j], b = line[(j + 1) % n];
      const p = points[i] ??= [0, 0];
      p[0] = mix(a[0], b[0], t - j);
      p[1] = mix(a[1], b[1], t - j);
    }
    return points;
  }

  function trail(paint, line, fade, floor, opaque) {
    const steps = line.length - 1;
    if (opaque) {
      // The original demo knows its background, so opaque segments are cheaper.
      const segment = [];
      for (let i = 1; i <= steps; i++) {
        const s = i / steps;
        segment[0] = line[i - 1];
        segment[1] = line[i];
        paint(segment, 2.8 + 2.4 * s ** 1.1, fade * mix(floor, 1, s ** 1.6));
      }
      return;
    }
    // On transparent surfaces, paint nested continuous strokes. Solve the
    // source-over equation for the extra alpha needed at each level. This
    // avoids the dark dots produced by overlapping translucent round caps.
    const levels = Math.min(steps, 32);
    let prev = floor * fade;
    for (let i = 1; i <= levels; i++) {
      const s = i / levels;
      const next = fade * mix(floor, 1, s ** 1.6);
      paint(line, 2.8 + 2.4 * s ** 1.1, clamp((next - prev) / (1 - prev)),
        Math.floor((i - 1) * steps / levels));
      prev = next;
    }
  }

  // Reuse a semicircle for the moon's limb and project it for the terminator.
  const limb = Array.from({ length: 65 }, (_, i) => {
    const t = Math.PI * (i / 64 - .5);
    return [25.4 * Math.cos(t), 25.4 * Math.sin(t)];
  });

  function moon(points, phase) {
    const side = phase < .5 ? 1 : -1;
    const cut = Math.cos(TAU * phase);
    for (let i = 0; i <= 64; i++) {
      const [x, y] = limb[i];
      const outer = points[i] ??= [0, 0];
      const inner = points[129 - i] ??= [0, 0];
      outer[0] = side * x;
      inner[0] = outer[0] * cut;
      outer[1] = inner[1] = y;
    }
    return points;
  }

  // Canvas and SVG share each path, including in-progress morphs and fades.
  // paint(points, width, opacity, startIndex?, closed?) fills when width is 0.
  function body(loader, paint, opaque, gradient) {
    const { frame, path, settings, samples } = loader;
    const fade = loader.opacity * (frame?.opacity ?? 1);
    const floor = (gradient ? .29 : .16) * settings.guide;
    if (loader.pattern) {
      CurvePatterns.draw(loader.id, loader.time, loader.energy, (line, width, alpha, start, closed) =>
        paint(line, width, fade * alpha, start, closed));
    } else if (frame) {
      paint(frame.guide, 2.8, floor * fade);
      trail(paint, frame.trail, fade, floor, opaque);
      if (frame.sun) paint([frame.sun], 6, fade);
    } else {
      paint(path, 2.8, floor * fade, 0, true);
      if (loader.id === 'moon') {
        paint(moon(samples, loader.phase), 0, fade, 0, true);
      } else {
        const heads = loader.id === 'three' ? 3 : 1;
        const count = (heads === 3 ? .08 : settings.trail) * path.length;
        for (let i = 0; i < heads; i++) {
          const end = path.length * (loader.position + i / heads);
          trail(paint, sampleTrail(samples, path, end, count), fade, floor, opaque);
        }
      }
    }
  }

  const marks = {
    done: [[-15, 1, -5, 11], [-5, 11, 15, -10]],
    error: [[-11, -11, 11, 11], [11, -11, -11, 11]],
  };

  function mark(paint, type, time, opacity) {
    if (!type || time <= .14 || opacity <= 0) return;
    const t = clamp((time - .14) / .42);
    const split = type === 'done' ? .328 : .5;
    const elapsed = Math.max(0, time - .56);
    const dx = type === 'error' ? 1.6 * Math.sin(7 * TAU * elapsed) * Math.exp(-7 * elapsed) : 0;
    marks[type].forEach(([x, y, u, v], i) => {
      const amount = i ? (t - split) / (1 - split) : Math.min(1, t / split);
      if (amount <= 0) return;
      paint([[x + dx, y], [mix(x, u, amount) + dx, mix(y, v, amount)]], 4.8, opacity);
    });
  }

  function drawMarks(loader, paint) {
    mark(paint, loader.previousMark, loader.previousMarkTime, 1 - loader.elapsed / .16);
    mark(paint, marks[loader.state] && loader.state, loader.elapsed, 1);
  }

  const fmt = value => Math.round(value * 1000) / 1000;

  function svgPath(ink, points, width, opacity, start = 0, closed = false) {
    const alpha = opacity === 1 ? '' : ' opacity="' + fmt(opacity) + '"';
    if (points.length === 1) {
      const [x, y] = points[0];
      return '<circle cx="' + fmt(x) + '" cy="' + fmt(y) + '" r="' + width / 2 + '"' + alpha + '/>';
    }
    let d = 'M';
    for (let i = start; i < points.length; i++) {
      const [x, y] = points[i];
      if (i !== start) d += ' ';
      d += fmt(x) + ',' + fmt(y);
    }
    if (closed) d += 'Z';
    const style = width ? ' fill="none" stroke="' + ink + '" stroke-width="' + fmt(width) + '"' : '';
    return '<path d="' + d + '"' + style + alpha + '/>';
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
      this.samples = [];
      this.startOpacity = 1;
      this.opacity = 1;
      this.previousMark = null;
      this.pattern = typeof CurvePatterns !== 'undefined' && CurvePatterns.ids.includes(id);
      if (this.pattern) {
        this.time = 0;
        this.energy = 1;
        this.rate = 1;
      } else if (['precession', 'lorenz', 'harmonograph'].includes(id)) {
        this.sim = new CurveDynamics(id);
        this.frame = this.sim.step(0);
      } else {
        this.path = CurveGeometry.path(id);
        this.length = length(this.path);
      }
    }

    setState(state, replay = false) {
      if (this.state === state && !replay) return;
      if (!Object.hasOwn(motion, state) && !Object.hasOwn(marks, state)) throw new RangeError('Unknown state: ' + state);
      this.previousMark = marks[this.state] ? this.state : null;
      this.previousMarkTime = this.elapsed;
      this.startOpacity = this.opacity;
      this.state = state;
      this.elapsed = 0;
      if (motion[state] && !this.sim && !this.pattern) {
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
      if (this.pattern) {
        if (!active) return;
        const k = reduced ? 1 : 1 - Math.exp(-8 * dt);
        this.energy = mix(this.energy, this.state === 'waiting' ? 0 : this.state === 'working' ? 2 : 1, k);
        this.rate = mix(this.rate, this.state === 'waiting' ? .45 : this.state === 'working' ? 1.7 : 1, k);
        if (!reduced) this.time += this.rate * dt;
        return;
      }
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
          if (this.id === 'circle' || this.id === 'heart' || this.id === 'butterfly') value = 0;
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
      const tones = typeof surface === 'string' && Object.hasOwn(colors, surface) ? colors[surface] : null;
      const gradient = surface?.gradient;
      const line = gradient == null ? null : gradientLine(gradient, this.opacity ? this.angle : 0);
      let color = tones ? tones[255] : line ? line.from : hex(surface?.color);
      const ctx = canvas.getContext('2d');
      let opaque = Boolean(tones);
      function paint(points, width, opacity, start = 0, closed = false) {
        const ink = opaque ? tones[Math.round(255 * opacity)] : color;
        ctx.globalAlpha = opaque ? 1 : opacity;
        ctx.beginPath();
        if (points.length === 1) {
          ctx.arc(...points[0], width / 2, 0, TAU);
        } else {
          ctx.moveTo(...points[start]);
          for (let i = start + 1; i < points.length; i++) ctx.lineTo(...points[i]);
          if (closed) ctx.closePath();
        }
        if (width && points.length > 1) {
          ctx.lineWidth = width;
          ctx.strokeStyle = ink;
          ctx.stroke();
        } else {
          ctx.fillStyle = ink;
          ctx.fill();
        }
      }

      ctx.save();
      ctx.setTransform(canvas.width / 64, 0, 0, canvas.height / 64, canvas.width / 2, canvas.height / 2);
      ctx.clearRect(-32, -32, 64, 64);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (line) color = canvasInk(ctx, line);
      if (this.opacity > 0) {
        ctx.save();
        ctx.rotate(this.angle);
        body(this, paint, opaque, line);
        ctx.restore();
      }
      opaque = false;
      const fixed = markGradient(this, gradient, line);
      if (fixed) color = canvasInk(ctx, fixed);
      drawMarks(this, paint);
      ctx.restore();
    }

    // No DOM required: the same frame can also be exported on the server.
    toSVG(size = 64, color = '#6366f1', gradient = null) {
      if (!Number.isFinite(size) || size <= 0) throw new RangeError('Expected a positive SVG size');
      const paths = [], defs = [];
      const line = gradient == null ? null : gradientLine(gradient, this.opacity ? this.angle : 0);
      let ink = line ? svgInk(defs, line) : 'currentColor';
      const paint = (...args) => paths.push(svgPath(ink, ...args));
      const root = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
        '" viewBox="-32 -32 64 64" color="' + hex(color) +
        '" fill="' + ink + '" stroke-linecap="round" stroke-linejoin="round">';
      if (this.opacity > 0) {
        if (this.angle) paths.push('<g transform="rotate(' + fmt(this.angle * 360 / TAU) + ')">');
        body(this, paint, false, line);
        if (this.angle) paths.push('</g>');
      }
      const fixed = markGradient(this, gradient, line);
      if (fixed) ink = svgInk(defs, fixed);
      drawMarks(this, paint);
      const definitions = defs.length ? '<defs>' + defs.join('') + '</defs>' : '';
      return root + definitions + paths.join('') + '</svg>';
    }
  }

  globalThis.CurveLoader = CurveLoader;
})();
