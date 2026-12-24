'use strict';
const { Node2D } = require('./canvas');
const { Vector2 } = require('./math');
const { Color } = require('./color');

const EPS = 1e-7;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const point = (p) => {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) throw TypeError('Expected a finite light point');
  return new Vector2(p.x, p.y);
};
function light_segments(points) {
  if (!Array.isArray(points) || points.length > 64) throw RangeError('Occluders accept at most 64 points');
  const vertices = points.map(point);
  return vertices.length < 2 ? [] : vertices.map((a, i) => [a, vertices[(i + 1) % vertices.length]]);
}
function intersection(origin, direction, a, b) {
  const edge = b.sub(a), d = cross(direction, edge);
  if (Math.abs(d) < EPS) return null;
  const delta = a.sub(origin), t = cross(delta, edge) / d, u = cross(delta, direction) / d;
  return t >= 0 && u >= -EPS && u <= 1 + EPS ? t : null;
}
function boundsSegments(bounds) {
  if (!bounds || ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)
    || bounds.width <= 0 || bounds.height <= 0) throw RangeError('Invalid light bounds');
  const { x, y, width: w, height: h } = bounds;
  return light_segments([new Vector2(x, y), new Vector2(x + w, y), new Vector2(x + w, y + h), new Vector2(x, y + h)]);
}
function light_visibility_polygon(origin, segments, bounds) {
  origin = point(origin);
  if (!Array.isArray(segments) || segments.length > 256) throw RangeError('At most 256 light segments are supported');
  const edges = segments.map((edge) => [point(edge[0]), point(edge[1])]).concat(boundsSegments(bounds));
  const angles = [];
  for (const edge of edges) for (const p of edge) {
    const a = Math.atan2(p.y - origin.y, p.x - origin.x);
    angles.push(a - EPS, a, a + EPS);
  }
  const rays = angles.map((a) => {
    const direction = new Vector2(Math.cos(a), Math.sin(a));
    let nearest = Infinity;
    for (const [p, q] of edges) {
      const distance = intersection(origin, direction, p, q);
      if (distance !== null && distance < nearest) nearest = distance;
    }
    return Number.isFinite(nearest) ? { a, p: origin.add(direction.mul(nearest)) } : null;
  }).filter(Boolean).sort((a, b) => a.a - b.a);
  return rays.map((ray) => ray.p);
}
function light_shadow_quads(points, direction, distance) {
  direction = point(direction);
  if (!(Number.isFinite(distance) && distance > 0) || direction.length_squared() < EPS) throw RangeError('Invalid shadow projection');
  const offset = direction.normalized().mul(distance);
  return light_segments(points).map(([a, b]) => [a, b, b.add(offset), a.add(offset)]);
}
function light_is_occluded(origin, target, segments) {
  origin = point(origin); target = point(target);
  if (!Array.isArray(segments) || segments.length > 256) throw RangeError('At most 256 light segments are supported');
  const delta = target.sub(origin), length = delta.length();
  if (length < EPS) return false;
  const direction = delta.div(length);
  return segments.some(([a, b]) => {
    const distance = intersection(origin, direction, point(a), point(b));
    return distance !== null && distance > EPS && distance < length - EPS;
  });
}
function polygon(ctx, vertices) {
  if (vertices.length < 3) return;
  ctx.beginPath(); ctx.moveTo(vertices[0].x, vertices[0].y);
  for (let i = 1; i < vertices.length; i++) ctx.lineTo(vertices[i].x, vertices[i].y);
  ctx.closePath();
}
function surface(host, w, h) {
  try { return host?.createOffscreenCanvas?.({ width: w, height: h, type: '2d' }) ?? null; }
  catch { return null; }
}
const css = (c) => c instanceof Color ? c.toString() : c;
function visible(node) {
  for (let current = node; current; current = current.get_parent()) if (current._freed || current.visible === false) return false;
  return true;
}
class PointLight2D extends Node2D {
  constructor() {
    super();
    this.enabled = true;
    this.color = '#ffdd9b';
    this.energy = 1;
    this.radius = 150;
    this.shadow_enabled = true;
  }
}
class DirectionalLight2D extends Node2D {
  constructor() {
    super();
    this.enabled = true;
    this.color = '#fff2da';
    this.energy = 0.6;
    this.direction = new Vector2(0.5, 1);
    this.shadow_enabled = true;
  }
}
class LightOccluder2D extends Node2D {
  constructor(points = []) {
    super();
    this.enabled = true;
    this.polygon = points;
  }
  get_segments() {
    return light_segments(this.polygon).map(([a, b]) => [this.to_global(a), this.to_global(b)]);
  }
}
class LightLayer2D extends Node2D {
  constructor(host, options = {}) {
    super();
    this.host = host;
    this.size = new Vector2(options.width ?? 360, options.height ?? 480);
    this.ambient = options.ambient ?? '#4b5869';
    this.max_lights = Math.max(1, Math.min(16, Math.trunc(options.max_lights) || 8));
    this.max_segments = Math.max(4, Math.min(256, Math.trunc(options.max_segments) || 128));
    this.max_pixels = Math.max(1, Math.min(1048576, Math.trunc(options.max_pixels) || 262144));
    this.render_scale = Math.max(0.25, Math.min(2, options.render_scale || 1));
    this.lights = []; this.occluders = [];
    this.backend = 'uninitialized';
    this.fallback_reason = '';
    this.stats = { lights: 0, segments: 0, skipped_lights: 0, skipped_occluders: 0, pixels: 0 };
  }
  add_light(light) {
    if (!(light instanceof PointLight2D || light instanceof DirectionalLight2D)) throw TypeError('Expected a 2D light');
    if (!this.lights.includes(light)) {
      if (this.lights.length >= this.max_lights) throw RangeError('Light budget exceeded');
      this.lights.push(light);
    }
    return light;
  }
  remove_light(light) { this.lights = this.lights.filter((item) => item !== light); }
  add_occluder(occluder) {
    if (!(occluder instanceof LightOccluder2D)) throw TypeError('Expected a light occluder');
    if (!this.occluders.includes(occluder)) {
      if (this.occluders.length >= 64) throw RangeError('Occluder budget exceeded');
      this.occluders.push(occluder);
    }
    return occluder;
  }
  remove_occluder(occluder) { this.occluders = this.occluders.filter((item) => item !== occluder); }
  _geometry() {
    const groups = [], segments = [];
    let skipped = 0;
    for (const occluder of this.occluders) {
      if (!occluder.enabled || !visible(occluder)) continue;
      light_segments(occluder.polygon);
      const vertices = occluder.polygon.map((p) => this.to_local(occluder.to_global(p)));
      const edges = light_segments(vertices);
      if (edges.length + segments.length > this.max_segments) { skipped++; continue; }
      groups.push(vertices); segments.push(...edges);
    }
    return { groups, segments, skipped };
  }
  _paintLight(ctx, light, geometry, w, h) {
    ctx.save();
    try {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (light instanceof PointLight2D) {
        const p = this.to_local(light.global_position);
        const transform = this.global_transform.affine_inverse().mul(light.global_transform);
        const scale = Math.max(transform.x.length(), transform.y.length());
        const radius = Math.max(0, Math.min(8192, light.radius * scale));
        if (!Number.isFinite(radius) || radius <= 0) return false;
        if (light.shadow_enabled) {
          if (geometry.groups.some((vertices) => inside(p, vertices))) return false;
          const visible = light_visibility_polygon(p, geometry.segments, { x: Math.min(0, p.x - 1), y: Math.min(0, p.y - 1), width: Math.max(w, p.x + 1) - Math.min(0, p.x - 1), height: Math.max(h, p.y + 1) - Math.min(0, p.y - 1) });
          if (visible.length < 3) return false;
          polygon(ctx, visible); ctx.clip();
        }
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        gradient.addColorStop(0, css(light.color)); gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = css(light.color); ctx.fillRect(0, 0, w, h);
        if (light.shadow_enabled) {
          const direction = light.direction.rotated(light.global_rotation - this.global_rotation);
          if (direction.length_squared() < EPS) return true;
          const distance = Math.hypot(w, h) * 3;
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = '#000';
          for (const vertices of geometry.groups) {
            polygon(ctx, vertices); ctx.fill();
            for (const quad of light_shadow_quads(vertices, direction, distance)) { polygon(ctx, quad); ctx.fill(); }
          }
        }
      }
      return true;
    } finally { ctx.restore(); }
  }
  draw_lighting(ctx, width = this.size.x, height = this.size.y) {
    if (!ctx?.drawImage || ![width, height].every((n) => Number.isFinite(n) && n > 0)) throw RangeError('Invalid light viewport');
    const ratio = Math.min(this.render_scale, 2048 / Math.max(width, height), Math.sqrt(this.max_pixels / (width * height)));
    const w = Math.max(1, Math.floor(width * ratio)), h = Math.max(1, Math.floor(height * ratio));
    const geometry = this._geometry();
    this.stats = { lights: 0, segments: geometry.segments.length, skipped_lights: 0, skipped_occluders: geometry.skipped, pixels: w * h };
    if (!this._mask) this._mask = surface(this.host, w, h);
    if (!this._light) this._light = surface(this.host, w, h);
    const mask = this._mask?.getContext('2d'), lightCtx = this._light?.getContext('2d');
    if (!mask || !lightCtx) {
      this.backend = 'unlit'; this.fallback_reason = 'offscreen-canvas-unavailable';
      return false;
    }
    for (const canvas of [this._mask, this._light]) if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    mask.setTransform(1, 0, 0, 1, 0, 0); mask.clearRect(0, 0, w, h);
    mask.setTransform(w / width, 0, 0, h / height, 0, 0);
    mask.fillStyle = css(this.ambient); mask.fillRect(0, 0, width, height);
    for (const light of this.lights) {
      if (!light.enabled || !visible(light) || !Number.isFinite(light.energy) || light.energy <= 0) continue;
      if (this.stats.lights >= this.max_lights) { this.stats.skipped_lights++; continue; }
      lightCtx.setTransform(1, 0, 0, 1, 0, 0); lightCtx.clearRect(0, 0, w, h);
      lightCtx.setTransform(w / width, 0, 0, h / height, 0, 0);
      if (!this._paintLight(lightCtx, light, geometry, width, height)) continue;
      mask.save();
      mask.globalCompositeOperation = 'lighter';
      mask.globalAlpha = Math.min(1, light.energy);
      mask.drawImage(this._light, 0, 0, width, height); mask.restore();
      this.stats.lights++;
    }
    ctx.save();
    try {
      ctx.globalCompositeOperation = 'multiply';
      if (ctx.globalCompositeOperation !== 'multiply') {
        this.backend = 'unlit'; this.fallback_reason = 'multiply-compositing-unavailable';
        return false;
      }
      ctx.drawImage(this._mask, 0, 0, width, height);
    } finally { ctx.restore(); }
    this.backend = 'canvas'; this.fallback_reason = '';
    return true;
  }
  _draw_builtin() { this.draw_lighting(this.ctx); }
  _exit_tree() { this.dispose(); }
  dispose() {
    for (const canvas of [this._mask, this._light]) if (canvas) { canvas.width = 1; canvas.height = 1; }
    this._mask = this._light = null;
    this.lights.length = this.occluders.length = 0;
    this.backend = 'unlit'; this.fallback_reason = 'disposed';
  }
}
function inside(p, vertices) {
  let result = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i], b = vertices[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
}
module.exports = { PointLight2D, DirectionalLight2D, LightOccluder2D, LightLayer2D, light_segments, light_visibility_polygon, light_shadow_quads, light_is_occluded };
