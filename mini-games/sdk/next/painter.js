'use strict';
const { Color } = require('./color');

const TAU = Math.PI * 2;
const own = (object, key) => Object.hasOwn(object, key);
const names = ['block', 'line', 'oval', 'poly', 'box', 'bevel', 'grad', 'linear_gradient', 'radial_gradient', 'halo', 'text', 'gem', 'star', 'pattern', 'panel', 'rim', 'button', 'arrow', 'color'];
function number(value, low = -1000000, high = 1000000) {
  if (!Number.isFinite(value) || value < low || value > high) throw RangeError('Painter value is outside its finite bounds');
  return value;
}
function rect(x, y, width, height) {
  number(x); number(y); number(width, 0, 16384); number(height, 0, 16384);
}
function paintObject(value) {
  return value && typeof value === 'object' && (typeof value.addColorStop === 'function' || typeof value.setTransform === 'function');
}
function snapshot(value, depth = 0) {
  if (depth > 8) throw RangeError('Painter theme is too deeply nested');
  if (value == null || typeof value === 'boolean' || typeof value === 'function') return value;
  if (typeof value === 'number') return number(value);
  if (typeof value === 'string') {
    if (!value.length || value.length > 512) throw RangeError('Invalid painter theme string');
    return value;
  }
  if (value instanceof Color) return new Color(value);
  if (paintObject(value)) return value;
  if (Array.isArray(value)) {
    if (value.length > 64) throw RangeError('Painter theme array exceeds 64 entries');
    return Object.freeze(value.map((item) => snapshot(item, depth + 1)));
  }
  if (!value || typeof value !== 'object' || Object.prototype.toString.call(value) !== '[object Object]'
    || Object.getPrototypeOf(value) !== null && Object.getPrototypeOf(Object.getPrototypeOf(value)) !== null)
    throw TypeError('Expected plain painter theme data');
  const result = Object.create(null), entries = Object.entries(value);
  if (entries.length > 64) throw RangeError('Painter theme exceeds 64 entries');
  for (const [key, item] of entries) {
    if (['__proto__', 'prototype', 'constructor'].includes(key) || !/^[a-zA-Z][a-zA-Z0-9_ -]{0,63}$/.test(key))
      throw TypeError('Invalid painter theme key');
    result[key] = snapshot(item, depth + 1);
  }
  return Object.freeze(result);
}
function cssColor(value) {
  if (value instanceof Color) {
    if (![value.r, value.g, value.b, value.a].every(Number.isFinite)) throw TypeError('Invalid painter Color');
    return value.toString();
  }
  if (typeof value !== 'string' || value.length > 128) throw TypeError('Expected a painter color');
  if (Color.from_string(value, null)) return value;
  const match = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(value);
  if (!match || value.startsWith('rgba') !== (match[4] !== undefined)) throw TypeError('Unsupported painter color');
  for (let i = 1; i <= 3; i++) number(Number(match[i]), 0, 255);
  if (match[4] !== undefined) number(Number(match[4]), 0, 1);
  return value;
}
class CanvasPainter2D {
  constructor(context, theme = {}) {
    if (!context || typeof context !== 'object') throw TypeError('Expected a painter context');
    this.c = context; this._disposed = false;
    this.set_theme(theme);
    for (const name of names) this[name] = this[name].bind(this);
  }
  _ctx() {
    if (this._disposed) throw Error('Painter is disposed');
    return this.c;
  }
  set_theme(theme = {}) {
    if (this._disposed) throw Error('Painter is disposed');
    if (!theme || typeof theme !== 'object' || Array.isArray(theme)) throw TypeError('Expected a painter theme');
    this.theme = snapshot(theme);
    this.palette = this.theme.palette ?? Object.freeze(Object.create(null));
    this._buttons = new Map();
    const buttons = this.theme.buttons ?? {};
    for (const name of new Set(['default', ...Object.keys(buttons)])) {
      this._buttons.set(name, Object.freeze({
        radius: 8, inset: 2, face_radius: 6, press_y: 1, text_inset: 12,
        ...this.theme.button, ...buttons[name],
      }));
    }
    return this;
  }
  color(value) {
    this._ctx();
    const seen = new Set();
    while (typeof value === 'string' && value.startsWith('$')) {
      const key = value.slice(1);
      if (seen.size >= 16 || seen.has(key) || !own(this.palette, key)) throw RangeError('Unknown or cyclic painter palette entry');
      seen.add(key); value = this.palette[key];
    }
    if (paintObject(value)) return value;
    return cssColor(value);
  }
  _shape(path, fill, stroke, width = 1) {
    const c = this._ctx(), f = fill == null ? null : this.color(fill), s = stroke == null ? null : this.color(stroke);
    number(width, 0, 256); c.beginPath(); path(c);
    if (f !== null) { c.fillStyle = f; c.fill(); }
    if (s !== null && width > 0) { c.lineWidth = width; c.strokeStyle = s; c.stroke(); }
  }
  block(x, y, width, height, color) {
    rect(x, y, width, height);
    const c = this._ctx(); c.fillStyle = this.color(color); c.fillRect(x, y, width, height);
  }
  line(x, y, endX, endY, color, width = 1) {
    number(x); number(y); number(endX); number(endY); number(width, 0, 256);
    if (!width) return;
    const c = this._ctx(); c.strokeStyle = this.color(color); c.lineWidth = width;
    c.beginPath(); c.moveTo(x, y); c.lineTo(endX, endY); c.stroke();
  }
  oval(x, y, radiusX, radiusY, fill, stroke = null, width = 1) {
    number(x); number(y); number(radiusX, 0, 16384); number(radiusY, 0, 16384);
    this._shape((c) => c.ellipse(x, y, radiusX, radiusY, 0, 0, TAU), fill, stroke, width);
  }
  poly(points, fill, stroke = null, width = 1) {
    if (!Array.isArray(points) || points.length < 6 || points.length % 2 || points.length > 2048) throw RangeError('Expected 3 to 1024 polygon vertices');
    for (const point of points) number(point);
    this._shape((c) => {
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.closePath();
    }, fill, stroke, width);
  }
  box(x, y, width, height, radius, fill, stroke = null, strokeWidth = 1) {
    rect(x, y, width, height); number(radius, 0, 16384);
    const r = Math.min(radius, width / 2, height / 2);
    this._shape((c) => {
      c.moveTo(x + r, y); c.arcTo(x + width, y, x + width, y + height, r);
      c.arcTo(x + width, y + height, x, y + height, r); c.arcTo(x, y + height, x, y, r);
      c.arcTo(x, y, x + width, y, r); c.closePath();
    }, fill, stroke, strokeWidth);
  }
  bevel(x, y, width, height, radius, fill, stroke = null, strokeWidth = 1) {
    rect(x, y, width, height); number(radius, 0, 16384);
    this.poly([x + radius, y, x + width - radius, y, x + width, y + radius, x + width, y + height - radius,
      x + width - radius, y + height, x + radius, y + height, x, y + height - radius, x, y + radius], fill, stroke, strokeWidth);
  }
  _stops(gradient, stops) {
    if (!Array.isArray(stops) || stops.length < 2 || stops.length > 32) throw RangeError('Expected 2 to 32 gradient stops');
    let previous = -1;
    for (let i = 0; i < stops.length; i++) {
      const item = stops[i], explicit = item && typeof item === 'object' && own(item, 'offset');
      const offset = explicit ? number(item.offset, 0, 1) : i / (stops.length - 1);
      if (offset < previous) throw RangeError('Gradient offsets must be ordered');
      const color = this.color(explicit ? item.color : item);
      if (typeof color !== 'string') throw TypeError('Gradient stops must be colors');
      gradient.addColorStop(offset, color); previous = offset;
    }
    return gradient;
  }
  linear_gradient(x, y, endX, endY, stops) {
    number(x); number(y); number(endX); number(endY);
    return this._stops(this._ctx().createLinearGradient(x, y, endX, endY), stops);
  }
  radial_gradient(x, y, radius, stops) {
    number(x); number(y); number(radius, 0.000001, 16384);
    return this._stops(this._ctx().createRadialGradient(x, y, 0, x, y, radius), stops);
  }
  grad(y, height, colors) { number(height, 0.000001, 16384); return this.linear_gradient(0, y, 0, y + height, colors); }
  halo(x, y, radius, color) {
    if (radius === 0) return;
    const resolved = this.color(color);
    if (typeof resolved !== 'string') throw TypeError('Halo needs a color');
    const base = Color.from_string(resolved, null);
    const transparent = base ? new Color(base.r, base.g, base.b, 0).toString() : resolved.replace(/^rgba?\(([^)]+)\)$/, (_all, channels) => 'rgba(' + channels.split(',').slice(0, 3).join(',') + ',0)');
    const gradient = this.radial_gradient(x, y, radius, [resolved, transparent]);
    this.block(x - radius, y - radius, radius * 2, radius * 2, gradient);
  }
  text(value, x, y, size = 16, color = this.theme.text?.color ?? '#000000', max = this.theme.text?.max_width ?? 4096,
    outline = 0, align = 'center', weight = this.theme.text?.weight ?? 600, serif = false) {
    number(x); number(y); number(size, 0.01, 512); number(max, 0.01, 32768); number(weight, 1, 1000);
    if (!['left', 'right', 'center', 'start', 'end'].includes(align)) throw RangeError('Invalid painter text alignment');
    const label = String(value); if (label.length > 16384) throw RangeError('Painter label is too long');
    const t = this.theme.text ?? {}, c = this._ctx();
    const family = serif ? t.serif_family ?? 'serif' : t.family ?? 'sans-serif';
    c.font = weight + ' ' + size + 'px ' + family; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (outline) {
      c.strokeStyle = this.color(typeof outline === 'number' ? t.outline_color ?? '#ffffff' : outline);
      c.lineWidth = number(typeof outline === 'number' ? outline : t.outline_width ?? 3, 0, 256);
      c.strokeText(label, x, y + (t.outline_offset_y ?? 0), max);
    }
    c.fillStyle = this.color(color); c.fillText(label, x, y, max);
  }
  gem(x, y, radius, color, edge = null) {
    number(radius, 0, 16384); this.poly([x - radius, y, x, y - radius, x + radius, y, x, y + radius], color, edge);
  }
  star(x, y, radius, color, points = this.theme.star?.points ?? 5, inner = this.theme.star?.inner_ratio ?? 0.5) {
    number(x); number(y); number(radius, 0, 16384); number(points, 3, 64); number(inner, 0, 1);
    if (!Number.isInteger(points)) throw RangeError('Star points must be an integer');
    const vertices = [];
    for (let i = 0; i < points * 2; i++) {
      const angle = i * Math.PI / points, r = i % 2 ? radius * inner : radius;
      vertices.push(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    }
    this.poly(vertices, color);
  }
  pattern(x, y, width, height, color, options = this.theme.pattern ?? {}) {
    rect(x, y, width, height);
    const sx = number(options.spacing_x ?? 20, 0.1, 16384), sy = number(options.spacing_y ?? 20, 0.1, 16384);
    const left = number(options.overdraw_left ?? 0, 0, 16384), right = number(options.overdraw_right ?? 0, 0, 16384);
    const bottom = number(options.overdraw_bottom ?? 0, 0, 16384), radii = options.radii ?? [2];
    const stagger = number(options.stagger ?? 0), offsetY = number(options.offset_y ?? 0);
    const start = number(options.start_angle ?? 0), end = number(options.end_angle ?? TAU);
    if (!Array.isArray(radii) || !radii.length || radii.length > 32) throw RangeError('Invalid pattern radii');
    for (const r of radii) number(r, 0, 16384);
    const rows = Math.ceil((height + bottom) / sy), columns = Math.ceil((width + left + right) / sx);
    if (rows * columns * radii.length > 32768) throw RangeError('Painter pattern exceeds 32768 arcs');
    const c = this._ctx(), stroke = this.color(color); c.save();
    try {
      c.beginPath(); c.rect(x, y, width, height); c.clip(); c.strokeStyle = stroke;
      c.lineWidth = number(options.line_width ?? 1, 0.01, 256); c.beginPath();
      for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) for (const radius of radii) {
        const cx = x - left + column * sx + (row % 2 ? stagger : 0), cy = y + row * sy + offsetY;
        c.moveTo(start === Math.PI ? cx - radius : cx + Math.cos(start) * radius, start === Math.PI ? cy : cy + Math.sin(start) * radius);
        c.arc(cx, cy, radius, start, end);
      }
      c.stroke();
    } finally { c.restore(); }
  }
  _surface(value, y, height) { return Array.isArray(value) ? this.grad(y, height, value) : value; }
  panel(x, y, width, height, style = 'default', radius, active = false) {
    rect(x, y, width, height);
    const definition = typeof style === 'string' ? this.theme.panels?.[style] : style;
    if (!definition && style !== 'default') throw RangeError('Unknown painter panel');
    const p = definition ?? { fill: '#eeeeee', stroke: '#333333' }, r = number(radius ?? p.radius ?? 8, 0, 16384);
    if (p.shape !== undefined && !['bevel', 'rect', 'round'].includes(p.shape)) throw RangeError('Unknown painter panel shape');
    const draw = p.shape === 'bevel' ? this.bevel : p.shape === 'rect' ? (X, Y, W, H, _R, fill, stroke, w) => {
      rect(X, Y, W, H); this._shape((c) => c.rect(X, Y, W, H), fill, stroke, w);
    } : this.box;
    if (p.shadow) {
      const s = p.shadow; draw(x + (s.x ?? 0), y + (s.y ?? 0), width, height, r, this._surface(s.fill, y, height), s.stroke, s.width ?? 1);
    }
    draw(x, y, width, height, r, this._surface(active ? p.active_fill ?? p.fill : p.fill, y, height), p.stroke, p.width ?? 1);
    if (p.inner) {
      const i = p.inner, ix = number(i.x ?? 2, 0, 16384), iy = number(i.y ?? 2, 0, 16384);
      if (width >= 2 * ix && height >= 2 * iy)
        draw(x + ix, y + iy, width - 2 * ix, height - 2 * iy, Math.max(0, r + (i.radius_offset ?? 0)), this._surface(i.fill, y + iy, height - 2 * iy), i.stroke, i.width ?? 1);
    }
  }
  rim(x, y, width, height, radius, active = false) { this.panel(x, y, width, height, this.theme.rim ?? 'default', radius, active); }
  button(x, y, width, height, label, skin = 'default', pressed = false, size = 17) {
    rect(x, y, width, height); const s = this._buttons.get(skin);
    if (!s) throw RangeError('Unknown painter button skin');
    if (s.shape !== undefined && !['bevel', 'rect', 'round'].includes(s.shape)) throw RangeError('Unknown painter button shape');
    const inset = number(s.inset, 0, Math.min(width, height) / 2), c = this._ctx(); c.save();
    try {
      if (pressed) c.translate(s.press_x ?? 0, s.press_y);
      this.panel(x, y, width, height, s.panel ?? this.theme.rim ?? 'default', s.radius, s.active ?? false);
      const face = this._surface(s.fill, y + inset, height - 2 * inset);
      const draw = s.shape === 'round' ? this.box : s.shape === 'rect' ? (X, Y, W, H, _R, fill) => this.block(X, Y, W, H, fill) : this.bevel;
      if (face != null) draw(x + inset, y + inset, width - 2 * inset, height - 2 * inset, s.face_radius, face);
      s.decorate?.(this, x, y, width, height);
      if (label) this.text(label, x + width / 2, y + height / 2, size, s.text_color ?? this.theme.text?.color ?? '#000000', width - s.text_inset, s.text_outline ?? 0);
    } finally { c.restore(); }
  }
  arrow(x, y, scale = 1, direction = 1, color = this.theme.text?.color ?? '#000000') {
    number(x); number(y); number(scale, 0, 1024); number(direction, -1, 1);
    this.poly([x - 4 * scale * direction, y - 6 * scale, x + 4 * scale * direction, y,
      x - 4 * scale * direction, y + 6 * scale, x - scale * direction, y], color);
  }
  dispose() { if (this._disposed) return; this._buttons.clear(); this.theme = null; this.palette = null; this.c = null; this._disposed = true; }
}
module.exports = { CanvasPainter2D };
