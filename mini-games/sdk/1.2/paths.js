'use strict';
const { Vector2, clamp, lerp, fposmod, is_zero_approx, bezier_interpolate } = require('./math');
const { Transform2D, Geometry2D } = require('./geometry');
const { Node2D } = require('./canvas');

class Curve {
  constructor() {
    this._points = [];
    this.min_domain = 0;
    this.max_domain = 1;
    this.min_value = 0;
    this.max_value = 1;
    this.bake_resolution = 100;
  }
  get point_count() {
    return this._points.length;
  }
  add_point(position, left_tangent = 0, right_tangent = 0, left_mode = 0, right_mode = 0) {
    const p = {
      position: new Vector2(
        clamp(position.x, this.min_domain, this.max_domain),
        clamp(position.y, this.min_value, this.max_value),
      ),
      left_tangent,
      right_tangent,
      left_mode,
      right_mode,
    };
    let i = this._points.findIndex((q) => q.position.x > p.position.x);
    if (i === -1) i = this._points.length;
    if (i === 1 && this._points.length === 1 && this._points[0].position.x === p.position.x) i = 0;
    this._points.splice(i, 0, p);
    this._refresh(i);
    return i;
  }
  _refresh(index) {
    const p = this._points;
    for (let i = Math.max(0, index - 1); i <= Math.min(index, p.length - 2); i++) {
      const a = p[i],
        b = p[i + 1],
        d = b.position.x - a.position.x;
      const slope = d ? (b.position.y - a.position.y) / d : 0;
      if (a.right_mode === 1) a.right_tangent = slope;
      if (b.left_mode === 1) b.left_tangent = slope;
    }
    this._baked = null;
  }
  remove_point(i) {
    this._points.splice(i, 1);
    this._refresh(i);
  }
  clean_dupes() {
    const kept = [];
    for (const p of this._points) {
      if (!kept.length || p.position.x - kept.at(-1).position.x > 1e-5) kept.push(p);
    }
    this._points = kept;
    for (let i = 0; i < kept.length; i++) this._refresh(i);
  }
  get_domain_range() {
    return this.max_domain - this.min_domain;
  }
  get_value_range() {
    return this.max_value - this.min_value;
  }
  get_point_left_mode(i) {
    return this._points[i].left_mode;
  }
  get_point_right_mode(i) {
    return this._points[i].right_mode;
  }
  get_point_left_tangent(i) {
    return this._points[i].left_tangent;
  }
  get_point_right_tangent(i) {
    return this._points[i].right_tangent;
  }
  set_point_left_mode(i, mode) {
    this._points[i].left_mode = mode;
    this._refresh(i);
  }
  set_point_right_mode(i, mode) {
    this._points[i].right_mode = mode;
    this._refresh(i);
  }
  set_point_offset(i, offset) {
    const p = this._points[i];
    if (!p || !Number.isFinite(offset)) throw RangeError('Invalid point or offset');
    this.remove_point(i);
    return this.add_point(
      new Vector2(offset, p.position.y),
      p.left_tangent,
      p.right_tangent,
      p.left_mode,
      p.right_mode,
    );
  }
  clear_points() {
    this._points = [];
    this._baked = null;
  }
  get_point_position(i) {
    return this._points[i].position.clone();
  }
  set_point_value(i, value) {
    this._points[i].position.y = value;
    this._refresh(i);
  }
  set_point_left_tangent(i, slope) {
    Object.assign(this._points[i], { left_tangent: slope, left_mode: 0 });
    this._baked = null;
  }
  set_point_right_tangent(i, slope) {
    Object.assign(this._points[i], { right_tangent: slope, right_mode: 0 });
    this._baked = null;
  }
  sample(x) {
    const p = this._points,
      i = p.findIndex((n) => n.position.x >= x);
    if (!p.length) return 0;
    if (i < 0) return p.at(-1).position.y;
    if (i === 0) return p[0].position.y;
    const a = p[i - 1],
      b = p[i],
      u = a.position,
      v = b.position,
      d = v.x - u.x;
    if (is_zero_approx(d)) return v.y;
    const slope = (v.y - u.y) / d,
      c1 = u.y + (d / 3) * (a.right_mode === 1 ? slope : a.right_tangent),
      c2 = v.y - (d / 3) * (b.left_mode === 1 ? slope : b.left_tangent);
    return bezier_interpolate(u.y, c1, c2, v.y, (x - u.x) / d);
  }
  bake() {
    const n = clamp(Math.trunc(this.bake_resolution), 2, 4096);
    this._baked = Array.from({ length: n }, (_, i) =>
      this.sample(lerp(this.min_domain, this.max_domain, i / (n - 1))),
    );
    this._bakedConfig = [this.bake_resolution, this.min_domain, this.max_domain].join();
  }
  sample_baked(offset) {
    if (!this._baked || this._bakedConfig !== [this.bake_resolution, this.min_domain, this.max_domain].join())
      this.bake();
    const b = this._baked,
      last = b.length - 1,
      x = clamp((offset - this.min_domain) / (this.max_domain - this.min_domain || 1), 0, 1) * last,
      i = Math.floor(x);
    return i === last ? b[last] : lerp(b[i], b[i + 1], x - i);
  }
}
Object.assign(Curve, { TANGENT_FREE: 0, TANGENT_LINEAR: 1 });

class Curve2D {
  constructor() {
    this.bake_interval = 5;
    this._points = [];
    this._cache = null;
  }
  get point_count() {
    return this._points.length;
  }
  add_point(position, incoming = Vector2.ZERO, outgoing = Vector2.ZERO, index = -1) {
    const p = { position: position.clone(), incoming: incoming.clone(), outgoing: outgoing.clone() };
    if (index < 0) this._points.push(p);
    else this._points.splice(index, 0, p);
    this._cache = null;
  }
  remove_point(i) {
    this._points.splice(i, 1);
    this._cache = null;
  }
  clear_points() {
    this._points = [];
    this._cache = null;
  }
  get_point_position(i) {
    return this._points[i].position.clone();
  }
  get_point_in(i) {
    return this._points[i].incoming.clone();
  }
  get_point_out(i) {
    return this._points[i].outgoing.clone();
  }
  set_point_position(i, p) {
    this._points[i].position = p.clone();
    this._cache = null;
  }
  set_point_in(i, p) {
    this._points[i].incoming = p.clone();
    this._cache = null;
  }
  set_point_out(i, p) {
    this._points[i].outgoing = p.clone();
    this._cache = null;
  }
  sample(i, t) {
    if (!this.point_count) return new Vector2();
    if (i < 0 || i >= this.point_count - 1) return this.get_point_position(i < 0 ? 0 : this.point_count - 1);
    const a = this._points[i],
      b = this._points[i + 1];
    return a.position.bezier_interpolate(a.position.add(a.outgoing), b.position.add(b.incoming), b.position, t);
  }
  samplef(f) {
    const i = Math.floor(f);
    return this.sample(i, f - i);
  }
  tessellate(max_stages = 5, tolerance_degrees = 4) {
    if (!this.point_count) return [];
    const depthLimit = clamp(Math.trunc(max_stages), 0, 12);
    if ((this.point_count - 1) * 2 ** (depthLimit + 1) > 262144)
      throw RangeError('Curve exceeds subdivision budget');
    const threshold = Math.cos((tolerance_degrees * Math.PI) / 180);
    const points = [this.get_point_position(0)];
    const segment = (i, u, v, a, b, depth) => {
      const t = (u + v) / 2,
        mid = this.sample(i, t);
      if (depth < depthLimit) segment(i, u, t, a, mid, depth + 1);
      if (a.direction_to(mid).dot(mid.direction_to(b)) < threshold) points.push(mid);
      if (depth < depthLimit) segment(i, t, v, mid, b, depth + 1);
      if (points.length > 65536) throw RangeError('Curve exceeds 65536 samples');
    };
    for (let i = 0; i + 1 < this.point_count; i++) {
      const end = this.get_point_position(i + 1);
      segment(i, 0, 1, this.get_point_position(i), end, 0);
      points.push(end);
    }
    return points;
  }
  tessellate_even_length(max_stages = 5, tolerance_length = 20) {
    if (!this.point_count) return [];
    const points = [this.get_point_position(0)];
    const segment = (i, u, v, a, b, depth) => {
      if (depth < Math.min(12, max_stages) && a.distance_to(b) > tolerance_length) {
        const t = (u + v) / 2,
          mid = this.sample(i, t);
        segment(i, u, t, a, mid, depth + 1);
        segment(i, t, v, mid, b, depth + 1);
      } else points.push(b);
      if (points.length > 65536) throw RangeError('Curve exceeds 65536 samples');
    };
    for (let i = 0; i < this.point_count - 1; i++)
      segment(i, 0, 1, this.get_point_position(i), this.get_point_position(i + 1), 0);
    return points;
  }
  _bake() {
    if (this._cache?.step === this.bake_interval) return this._cache;
    const p = this.tessellate_even_length(10, this.bake_interval),
      d = [0];
    for (let i = 1; i < p.length; i++) d.push(d[i - 1] + p[i - 1].distance_to(p[i]));
    return (this._cache = { p, d, step: this.bake_interval });
  }
  get_baked_length() {
    return this._bake().d.at(-1);
  }
  get_baked_points() {
    return this._bake().p.map((v) => v.clone());
  }
  sample_baked(offset = 0, cubic = false) {
    const { p, d } = this._bake();
    if (!p.length) return new Vector2();
    if (offset <= 0) return p[0].clone();
    if (offset >= d.at(-1)) return p.at(-1).clone();
    let lo = 0,
      hi = p.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (d[mid] <= offset) lo = mid;
      else hi = mid;
    }
    const f = (offset - d[lo]) / (d[hi] - d[lo] || 1);
    return cubic
      ? p[lo].cubic_interpolate(p[hi], p[lo - 1] ?? p[lo], p[hi + 1] ?? p[hi], f)
      : p[lo].lerp(p[hi], f);
  }
  sample_baked_with_rotation(offset = 0, cubic = false) {
    const s = clamp(offset, 0, this.get_baked_length()),
      step = Math.max(this.bake_interval * 0.25, 0.01);
    const angle = this.sample_baked(s - step, cubic).angle_to_point(this.sample_baked(s + step, cubic));
    return new Transform2D(angle, this.sample_baked(s, cubic));
  }
  _nearest(point) {
    const { p, d } = this._bake();
    let best = Infinity,
      offset = 0,
      closest = p[0] ?? new Vector2();
    for (let i = 1; i < p.length; i++) {
      const near = Geometry2D.get_closest_point_to_segment(point, p[i - 1], p[i]),
        sq = near.distance_squared_to(point);
      if (sq < best) {
        best = sq;
        closest = near;
        offset = d[i - 1] + p[i - 1].distance_to(near);
      }
    }
    return { point: closest.clone(), offset };
  }
  get_closest_point(p) {
    return this._nearest(p).point;
  }
  get_closest_offset(p) {
    return this._nearest(p).offset;
  }
}
class Path2D extends Node2D {
  constructor(curve = new Curve2D()) {
    super();
    this.curve = curve;
  }
}
class PathFollow2D extends Node2D {
  constructor() {
    super();
    this._progress = 0;
    this._h = 0;
    this._v = 0;
    this.loop = true;
    this.rotates = true;
    this.cubic_interp = true;
  }
  _internal_enter() {
    this._sync();
  }
  get h_offset() {
    return this._h;
  }
  set h_offset(x) {
    this._h = x;
    this._sync();
  }
  get v_offset() {
    return this._v;
  }
  set v_offset(y) {
    this._v = y;
    this._sync();
  }
  get progress() {
    return this._progress;
  }
  set progress(value) {
    if (!Number.isFinite(value)) throw RangeError('Invalid path offset');
    this._progress = value;
    this._sync();
  }
  get progress_ratio() {
    return this.progress / (this._parent?.curve?.get_baked_length() || 1);
  }
  set progress_ratio(r) {
    this.progress = r * this._parent.curve.get_baked_length();
  }
  _sync() {
    const curve = this._parent?.curve;
    if (!curve) return;
    const total = curve.get_baked_length(),
      value = this._progress;
    let s = clamp(value, 0, total);
    if (this.loop && total) {
      s = fposmod(value, total);
      if (!is_zero_approx(value) && is_zero_approx(s)) s = total;
    }
    this._progress = s;
    const offset = new Vector2(this.h_offset, this.v_offset);
    if (this.rotates) {
      const t = curve.sample_baked_with_rotation(s, this.cubic_interp);
      this.position = t.xform(offset);
      this.rotation = t.get_rotation();
    } else this.position = curve.sample_baked(s, this.cubic_interp).add(offset);
  }
}
module.exports = { Curve, Curve2D, Path2D, PathFollow2D };
