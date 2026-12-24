'use strict';
const {
  Vector2,
  clamp,
  snapped,
  fposmod,
  is_equal_approx,
  is_zero_approx,
  lerp,
  cubic_interpolate,
  cubic_interpolate_in_time,
  deg_to_rad,
  rad_to_deg,
} = require('./math');
const { Vector3, Transform3D } = require('./spatial');
const { Plane } = require('./geometry3d');

const axes = ['x', 'y', 'z', 'w'];
const round = (n) => (n < 0 ? -Math.round(-n) : Math.round(n));
const component = (v, k) => (typeof v === 'number' ? v : v[k]);
class Vector4 {
  constructor(x = 0, y = 0, z = 0, w = 0) {
    if (typeof x === 'object') ({ x, y, z, w } = x);
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }
  clone() {
    return new this.constructor(this);
  }
  _each(fn) {
    return new this.constructor(...axes.map((k) => fn(this[k], k)));
  }
  add(v) {
    return this._each((x, k) => x + v[k]);
  }
  sub(v) {
    return this._each((x, k) => x - v[k]);
  }
  neg() {
    return this._each((x) => -x);
  }
  mul(v) {
    return this._each((x, k) => x * component(v, k));
  }
  div(v) {
    return this._each((x, k) => x / component(v, k));
  }
  min_axis_index() {
    let i = 0;
    for (let k = 1; k < 4; k++) if (this[axes[k]] <= this[axes[i]]) i = k;
    return i;
  }
  max_axis_index() {
    let i = 0;
    for (let k = 1; k < 4; k++) if (this[axes[k]] > this[axes[i]]) i = k;
    return i;
  }
  length_squared() {
    return this.dot(this);
  }
  length() {
    return Math.sqrt(this.length_squared());
  }
  abs() {
    return this._each(Math.abs);
  }
  sign() {
    return this._each(Math.sign);
  }
  floor() {
    return this._each(Math.floor);
  }
  ceil() {
    return this._each(Math.ceil);
  }
  round() {
    return this._each(round);
  }
  lerp(v, t) {
    return this._each((x, k) => lerp(x, v[k], t));
  }
  cubic_interpolate(v, pre, post, t) {
    return this._each((x, k) => cubic_interpolate(x, v[k], pre[k], post[k], t));
  }
  cubic_interpolate_in_time(v, pre, post, t, toTime, preTime, postTime) {
    return this._each((x, k) => cubic_interpolate_in_time(x, v[k], pre[k], post[k], t, toTime, preTime, postTime));
  }
  posmod(m) {
    return this._each((x) => fposmod(x, m));
  }
  posmodv(m) {
    return this._each((x, k) => fposmod(x, m[k]));
  }
  snapped(v) {
    return this._each((x, k) => snapped(x, v[k]));
  }
  snappedf(s) {
    return this._each((x) => snapped(x, s));
  }
  clamp(lo, hi) {
    return this._each((x, k) => clamp(x, lo[k], hi[k]));
  }
  clampf(lo, hi) {
    return this._each((x) => clamp(x, lo, hi));
  }
  normalized() {
    const d = this.length();
    return d ? new Vector4(this).div(d) : new Vector4();
  }
  is_normalized() {
    return Math.abs(this.length_squared() - 1) < 0.001;
  }
  direction_to(v) {
    return v.sub(this).normalized();
  }
  distance_squared_to(v) {
    return this.sub(v).length_squared();
  }
  distance_to(v) {
    return Math.sqrt(this.distance_squared_to(v));
  }
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z + this.w * v.w;
  }
  inverse() {
    return new Vector4(1 / this.x, 1 / this.y, 1 / this.z, 1 / this.w);
  }
  is_equal_approx(v) {
    return axes.every((k) => is_equal_approx(this[k], v[k]));
  }
  is_zero_approx() {
    return axes.every((k) => is_zero_approx(this[k]));
  }
  is_finite() {
    return axes.every((k) => Number.isFinite(this[k]));
  }
  min(v) {
    return this._each((x, k) => Math.min(x, v[k]));
  }
  max(v) {
    return this._each((x, k) => Math.max(x, v[k]));
  }
  minf(n) {
    return this._each((x) => Math.min(x, n));
  }
  maxf(n) {
    return this._each((x) => Math.max(x, n));
  }
}
class Vector4i extends Vector4 {
  constructor(x = 0, y = 0, z = 0, w = 0) {
    super(x, y, z, w);
    for (const k of axes) this[k] = Math.trunc(this[k]);
  }
  mul(v) {
    return Number.isInteger(v) || v instanceof Vector4i ? super.mul(v) : new Vector4(this).mul(v);
  }
  div(v) {
    return Number.isInteger(v) || v instanceof Vector4i ? super.div(v) : new Vector4(this).div(v);
  }
  clampi(lo, hi) {
    return this.clampf(lo, hi);
  }
  snappedi(n) {
    return this.snappedf(n);
  }
  mini(n) {
    return this.minf(n);
  }
  maxi(n) {
    return this.maxf(n);
  }
}
for (const C of [Vector4, Vector4i]) {
  const all = (n) => Object.freeze(new C(n, n, n, n));
  Object.assign(C, { AXIS_X: 0, AXIS_Y: 1, AXIS_Z: 2, AXIS_W: 3, ZERO: all(0), ONE: all(1) });
  if (C === Vector4) C.INF = all(Infinity);
  else {
    C.MIN = all(-2147483648);
    C.MAX = all(2147483647);
  }
}

const vec = (p, w) => new Vector4(p.x, p.y, p.z, w);
function span(size, aspect, flip) {
  const w = flip ? size : size * aspect;
  return [w * 0.5, w / (aspect * 2)];
}
function box(left, right, bottom, top, near, far, perspective) {
  const w = right - left,
    h = top - bottom,
    d = far - near;
  if (
    !(w > 0 && h > 0 && d > 0) ||
    (perspective && near <= 0) ||
    ![left, right, bottom, top, near, far].every(Number.isFinite)
  )
    throw RangeError('Invalid projection bounds');
  const scale = perspective ? 2 * near : 2;
  const centerX = (left + right) / w,
    centerY = (top + bottom) / h;
  return new Projection(
    new Vector4(scale / w, 0, 0, 0),
    new Vector4(0, scale / h, 0, 0),
    perspective ? new Vector4(centerX, centerY, -(far + near) / d, -1) : new Vector4(0, 0, -2 / d, 0),
    perspective
      ? new Vector4(0, 0, (-2 * far * near) / d, 0)
      : new Vector4(-centerX, -centerY, -(far + near) / d, 1),
  );
}
function reduceColumns(m, invert) {
  const rows = axes.map((row, i) => axes.map((col) => m[col][row]).concat(axes.map((_, k) => Number(i === k))));
  let det = 1;
  for (let j = 0; j < 4; j++) {
    let best = j;
    for (let i = j + 1; i < 4; i++) if (Math.abs(rows[i][j]) > Math.abs(rows[best][j])) best = i;
    if (rows[best][j] === 0) {
      if (invert) throw RangeError('Singular projection');
      return 0;
    }
    if (best !== j) {
      [rows[best], rows[j]] = [rows[j], rows[best]];
      det = -det;
    }
    const pivot = rows[j][j];
    det *= pivot;
    const width = invert ? 8 : 4;
    for (let k = j; k < width; k++) rows[j][k] /= pivot;
    for (let i = invert ? 0 : j + 1; i < 4; i++) {
      if (i === j) continue;
      const factor = rows[i][j];
      for (let k = j; k < width; k++) rows[i][k] -= factor * rows[j][k];
    }
  }
  if (!invert) return det;
  return new Projection(...axes.map((_, col) => new Vector4(...rows.map((r) => r[4 + col]))));
}
class Projection {
  constructor(x, y, z, w) {
    if (x instanceof Projection) ({ x, y, z, w } = x);
    else if (x instanceof Transform3D) {
      const m = x;
      x = vec(m.basis.x, 0);
      y = vec(m.basis.y, 0);
      z = vec(m.basis.z, 0);
      w = vec(m.origin, 1);
    }
    this.x = x ? new Vector4(x) : new Vector4(1, 0, 0, 0);
    this.y = y ? new Vector4(y) : new Vector4(0, 1, 0, 0);
    this.z = z ? new Vector4(z) : new Vector4(0, 0, 1, 0);
    this.w = w ? new Vector4(w) : new Vector4(0, 0, 0, 1);
  }
  clone() {
    return new Projection(this);
  }
  mul(b) {
    if (b instanceof Projection) return new Projection(...axes.map((k) => this.mul(b[k])));
    if (!(b instanceof Vector4)) throw TypeError('Expected a Projection or Vector4');
    return new Vector4(
      ...axes.map((row) => this.x[row] * b.x + this.y[row] * b.y + this.z[row] * b.z + this.w[row] * b.w),
    );
  }
  static create_depth_correction(flip_y) {
    const p = new Projection();
    p.y.y = flip_y ? -1 : 1;
    p.z.z = -0.5;
    p.w.z = 0.5;
    return p;
  }
  static create_light_atlas_rect(rect) {
    const p = new Projection();
    p.x.x = rect.size.x;
    p.y.y = rect.size.y;
    p.w.x = rect.position.x;
    p.w.y = rect.position.y;
    return p;
  }
  static create_orthogonal(left, right, bottom, top, near, far) {
    return box(left, right, bottom, top, near, far, false);
  }
  static create_orthogonal_aspect(size, aspect, near, far, flip = false) {
    const [x, y] = span(size, aspect, flip);
    return box(-x, x, -y, y, near, far, false);
  }
  static create_frustum(left, right, bottom, top, near, far) {
    return box(left, right, bottom, top, near, far, true);
  }
  static create_frustum_aspect(size, aspect, offset, near, far, flip = false) {
    const [x, y] = span(size, aspect, flip);
    return box(offset.x - x, offset.x + x, offset.y - y, offset.y + y, near, far, true);
  }
  static get_fovy(fovx, aspect) {
    return rad_to_deg(2 * Math.atan(aspect * Math.tan(deg_to_rad(fovx) * 0.5)));
  }
  static create_perspective(fovy, aspect, near, far, flip = false) {
    return Projection.create_perspective_hmd(fovy, aspect, near, far, flip, 0, 0, 1);
  }
  static create_perspective_hmd(fovy, aspect, near, far, flip, eye, dist, convergence) {
    if (flip) fovy = Projection.get_fovy(fovy, 1 / aspect);
    const y = near * Math.tan(deg_to_rad(fovy) * 0.5),
      x = y * aspect;
    const move = eye === 1 ? dist * 0.5 : eye === 2 ? -dist * 0.5 : 0,
      shift = move ? (move * near) / convergence : 0;
    const m = box(-x + shift, x + shift, -y, y, near, far, true);
    m.w.x += move * m.x.x;
    return m;
  }
  static create_for_hmd(eye, aspect, dist, width, distance, oversample, near, far) {
    if (eye !== 1 && eye !== 2) return new Projection();
    const pad = (width * (oversample - 1)) / 4;
    const a = (near * (dist * 0.5 + pad)) / distance,
      b = (near * ((width - dist) * 0.5 + pad)) / distance;
    const y = (near * width * oversample) / (4 * distance * aspect);
    return box(eye === 1 ? -b : -a, eye === 1 ? a : b, -y, y, near, far, true);
  }
  static create_fit_aabb(bounds) {
    const p = new Projection();
    for (const k of ['x', 'y', 'z']) {
      const extent = bounds.size[k];
      if (!extent) throw RangeError('Expected a box of nonzero volume');
      p[k][k] = 2 / extent;
      p.w[k] = -1 - (bounds.position[k] * 2) / extent;
    }
    return p;
  }
  determinant() {
    return reduceColumns(this, false);
  }
  inverse() {
    return reduceColumns(this, true);
  }
  perspective_znear_adjusted(near) {
    const p = this.clone(),
      far = this.get_z_far();
    p.z.z = -(far + near) / (far - near);
    p.w.z = (-2 * near * far) / (far - near);
    return p;
  }
  get_projection_plane(index) {
    if (!Number.isInteger(index) || index < 0 || index >= 6) throw RangeError('Invalid frustum plane');
    const axis = ['z', 'z', 'x', 'y', 'x', 'y'][index],
      sign = [1, -1, 1, -1, -1, 1][index];
    const row = axes.map((k) => this[k].w + this[k][axis] * sign);
    return new Plane(-row[0], -row[1], -row[2], row[3]).normalized();
  }
  flipped_y() {
    const p = this.clone();
    p.y = p.y.neg();
    return p;
  }
  jitter_offseted(offset) {
    const p = this.clone();
    p.w.x += offset.x;
    p.w.y += offset.y;
    return p;
  }
  get_z_near() {
    return (this.w.w + this.w.z) / (this.z.w + this.z.z);
  }
  get_z_far() {
    return (this.w.w - this.w.z) / (this.z.w - this.z.z);
  }
  get_aspect() {
    return this.y.y / this.x.x;
  }
  get_fov() {
    const f = Math.fround,
      x = f(this.x.x),
      z = f(this.z.x);
    const right = f(Math.atan2(f(z + 1), x)),
      left = f(Math.atan2(f(z - 1), x));
    return f(f(right - left) * f(180 / f(Math.PI)));
  }
  is_orthogonal() {
    return this.z.w === 0;
  }
  _extent(z) {
    const w = this.w.w - z * this.z.w;
    return new Vector2(w / this.x.x, w / this.y.y);
  }
  get_viewport_half_extents() {
    return this._extent(this.get_z_near());
  }
  get_far_plane_half_extents() {
    return this._extent(this.get_z_far());
  }
  get_pixels_per_meter(width) {
    return Math.trunc(width / (this.get_viewport_half_extents().x * 2));
  }
  get_lod_multiplier() {
    return 2 / this.x.x;
  }
}
Object.assign(Projection, {
  PLANE_NEAR: 0,
  PLANE_FAR: 1,
  PLANE_LEFT: 2,
  PLANE_TOP: 3,
  PLANE_RIGHT: 4,
  PLANE_BOTTOM: 5,
});
for (const [name, cur] of [
  ['IDENTITY', new Projection()],
  ['ZERO', new Projection(...Array(4).fill(Vector4.ZERO))],
]) {
  for (const k of axes) Object.freeze(cur[k]);
  Projection[name] = Object.freeze(cur);
}
module.exports = { Vector4, Vector4i, Projection };
