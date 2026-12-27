export const width = 720, height = 1280;
export const WHITE = [255, 255, 255], NIGHT = [16, 14, 34], INK = [38, 32, 58], CREAM = [255, 247, 230];
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const luma = ([r, g, b]) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;

export function toHSL(color) {
  const [r, g, b] = color.map((value) => value / 255), most = Math.max(r, g, b), least = Math.min(r, g, b), l = (most + least) / 2, range = most - least;
  if (!range) return [0, 0, l];
  const sector = most === r ? (g - b) / range + 6 : most === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [(sector % 6) / 6, range / (1 - Math.abs(2 * l - 1)), l];
}

export function fromHSL(h, s, l) {
  const channel = (n) => {
    const k = (n + h * 12) % 12;
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}

export const disc = (x, y, r) => ({ at: (px, py) => Math.hypot(px - x, py - y) - r, box: [x - r, y - r, x + r, y + r] });

export function oval(x, y, rx, ry, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), far = Math.max(rx, ry);
  return {
    at(px, py) {
      const dx = px - x, dy = py - y, u = (dx * c + dy * s) / rx, v = (dy * c - dx * s) / ry, slope = Math.hypot(u / rx, v / ry);
      return slope ? (Math.hypot(u, v) - 1) * Math.hypot(u, v) / slope : -Math.min(rx, ry);
    },
    box: [x - far, y - far, x + far, y + far],
  };
}

export function slab(x, y, w, h, round = 0, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), far = Math.hypot(w, h);
  return {
    at(px, py) {
      const dx = px - x, dy = py - y, u = Math.abs(dx * c + dy * s) - w + round, v = Math.abs(dy * c - dx * s) - h + round;
      return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - round;
    },
    box: turn ? [x - far, y - far, x + far, y + far] : [x - w, y - h, x + w, y + h],
  };
}

export function bar(ax, ay, bx, by, r) {
  const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy || 1;
  return {
    at(px, py) {
      const t = clamp(((px - ax) * dx + (py - ay) * dy) / length);
      return Math.hypot(px - ax - dx * t, py - ay - dy * t) - r;
    },
    box: [Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r],
  };
}

export function poly(points, round = 0) {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return {
    at(px, py) {
      let near = Infinity, inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i], [bx, by] = points[j], dx = bx - ax, dy = by - ay;
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
        near = Math.min(near, Math.hypot(px - ax - dx * t, py - ay - dy * t));
        if ((ay > py) !== (by > py) && px < dx * (py - ay) / dy + ax) inside = !inside;
      }
      return (inside ? -near : near) - round;
    },
    box: [Math.min(...xs) - round, Math.min(...ys) - round, Math.max(...xs) + round, Math.max(...ys) + round],
  };
}

export const edge = (form, half) => ({ at: (x, y) => Math.abs(form.at(x, y)) - half, box: [form.box[0] - half, form.box[1] - half, form.box[2] + half, form.box[3] + half] });
export const both = (a, b) => ({
  at: (x, y) => Math.max(a.at(x, y), b.at(x, y)),
  box: [Math.max(a.box[0], b.box[0]), Math.max(a.box[1], b.box[1]), Math.min(a.box[2], b.box[2]), Math.min(a.box[3], b.box[3])],
});
export const join = (...forms) => ({
  at: (x, y) => forms.reduce((near, form) => Math.min(near, form.at(x, y)), Infinity),
  box: [0, 1, 2, 3].map((side) => (side < 2 ? Math.min : Math.max)(...forms.map((form) => form.box[side]))),
});

export function pen(cx, cy, size, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (x, y) => [cx + (x * c - y * s) * size, cy + (x * s + y * c) * size];
  return {
    size,
    disc: (x, y, r) => disc(...at(x, y), r * size),
    oval: (x, y, rx, ry, angle = 0) => oval(...at(x, y), rx * size, ry * size, turn + angle),
    slab: (x, y, w, h, round = 0, angle = 0) => slab(...at(x, y), w * size, h * size, round * size, turn + angle),
    bar: (ax, ay, bx, by, r) => bar(...at(ax, ay), ...at(bx, by), r * size),
    poly: (points, round = 0) => poly(points.map(([x, y]) => at(x, y)), round * size),
    edge: (form, half) => edge(form, half * size),
  };
}

export function createCanvas() {
  const pixels = new Float32Array(width * height * 3);
  function layer([x0, y0, x1, y1], cover, tint) {
    const left = Math.max(0, Math.floor(x0)), right = Math.min(width, Math.ceil(x1)), bottom = Math.min(height, Math.ceil(y1));
    for (let y = Math.max(0, Math.floor(y0)); y < bottom; y++) for (let x = left; x < right; x++) {
      const alpha = Math.min(1, cover(x + 0.5, y + 0.5));
      if (!(alpha > 0)) continue;
      const color = typeof tint === 'function' ? tint(x + 0.5, y + 0.5) : tint, i = (y * width + x) * 3;
      for (let n = 0; n < 3; n++) pixels[i + n] += (color[n] - pixels[i + n]) * alpha;
    }
  }
  function ink(form, color, { cast = false, shade = 0.16, opacity = 1, soft = 1 } = {}) {
    const [x0, y0, x1, y1] = form.box, tall = Math.max(1, y1 - y0);
    if (cast) layer([x0 - 30, y0, x1 + 30, y1 + 60], (x, y) => clamp(0.5 - form.at(x, y - 30) / 60) * 0.3, NIGHT);
    const light = mix(color, WHITE, shade), deep = mix(color, NIGHT, shade);
    layer([x0 - soft, y0 - soft, x1 + soft, y1 + soft], (x, y) => clamp(0.5 - form.at(x, y) / soft) * opacity,
      shade ? (x, y) => mix(light, deep, clamp((y - y0) / tall)) : color);
  }
  function glow(x, y, r, color, opacity) {
    layer([x - r, y - r, x + r, y + r], (px, py) => {
      const near = 1 - Math.hypot(px - x, py - y) / r;
      return near > 0 ? near * near * (3 - 2 * near) * opacity : 0;
    }, color);
  }
  function ridge(y, rise, wave, phase, color, opacity = 1) {
    const line = (x) => y - rise * (Math.sin(x / wave + phase) * 0.6 + Math.sin(x / wave * 0.47 + phase * 2.1) * 0.4);
    const light = mix(color, WHITE, 0.1), deep = mix(color, NIGHT, 0.24), start = y - rise;
    layer([0, start - 1, width, height], (x, py) => clamp(py - line(x) + 0.5) * opacity, (x, py) => mix(light, deep, clamp((py - start) / (height - start))));
  }
  return { pixels, layer, ink, glow, ridge };
}
