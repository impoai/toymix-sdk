'use strict';
const {
  Vector2,
  clamp,
  lerp,
  is_equal_approx,
  is_zero_approx,
  cubic_interpolate,
  cubic_interpolate_in_time,
  bezier_interpolate,
  bezier_derivative,
  fposmod,
  snapped,
} = require('./math');
class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    if (x instanceof Vector3) {
      y = x.y;
      z = x.z;
      x = x.x;
    }
    this.x = x;
    this.y = y;
    this.z = z;
  }
  clone() {
    return new Vector3(this);
  }
  add(v) {
    return new Vector3(this.x + v.x, this.y + v.y, this.z + v.z);
  }
  sub(v) {
    return new Vector3(this.x - v.x, this.y - v.y, this.z - v.z);
  }
  neg() {
    return new Vector3(-this.x, -this.y, -this.z);
  }
  mul(v) {
    return typeof v === 'number'
      ? new Vector3(this.x * v, this.y * v, this.z * v)
      : new Vector3(this.x * v.x, this.y * v.y, this.z * v.z);
  }
  div(v) {
    return typeof v === 'number'
      ? new Vector3(this.x / v, this.y / v, this.z / v)
      : new Vector3(this.x / v.x, this.y / v.y, this.z / v.z);
  }
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  cross(v) {
    return new Vector3(this.y * v.z - this.z * v.y, this.z * v.x - this.x * v.z, this.x * v.y - this.y * v.x);
  }
  length_squared() {
    return this.dot(this);
  }
  length() {
    return Math.sqrt(this.length_squared());
  }
  distance_squared_to(v) {
    return this.sub(v).length_squared();
  }
  distance_to(v) {
    return this.sub(v).length();
  }
  normalized() {
    const length = this.length();
    return length ? this.div(length) : new Vector3();
  }
  is_normalized() {
    return is_equal_approx(this.length_squared(), 1);
  }
  is_zero_approx() {
    return is_zero_approx(this.x) && is_zero_approx(this.y) && is_zero_approx(this.z);
  }
  is_equal_approx(v) {
    return is_equal_approx(this.x, v.x) && is_equal_approx(this.y, v.y) && is_equal_approx(this.z, v.z);
  }
  is_finite() {
    return Number.isFinite(this.x) && Number.isFinite(this.y) && Number.isFinite(this.z);
  }
  direction_to(v) {
    return v.sub(this).normalized();
  }
  angle_to(v) {
    return Math.atan2(this.cross(v).length(), this.dot(v));
  }
  signed_angle_to(v, axis) {
    return (this.cross(v).dot(axis) < 0 ? -1 : 1) * this.angle_to(v);
  }
  project(v) {
    return v.mul(this.dot(v) / v.length_squared());
  }
  slide(n) {
    return this.sub(n.mul(this.dot(n)));
  }
  reflect(n) {
    return n.mul(2 * this.dot(n)).sub(this);
  }
  bounce(n) {
    return this.reflect(n).neg();
  }
  rotated(axis, angle) {
    const n = axis.normalized(),
      c = Math.cos(angle),
      s = Math.sin(angle);
    return this.mul(c)
      .add(n.cross(this).mul(s))
      .add(n.mul(n.dot(this) * (1 - c)));
  }
  limit_length(limit = 1) {
    const m = this.length();
    return m > limit && m > 0 ? this.mul(limit / m) : this.clone();
  }
  move_toward(v, delta) {
    const d = v.sub(this),
      m = d.length();
    return m <= delta || m < 1e-5 ? v.clone() : this.add(d.mul(delta / m));
  }
  lerp(v, t) {
    return new Vector3(lerp(this.x, v.x, t), lerp(this.y, v.y, t), lerp(this.z, v.z, t));
  }
  cubic_interpolate(b, pre, post, t) {
    return new Vector3(...['x', 'y', 'z'].map((k) => cubic_interpolate(this[k], b[k], pre[k], post[k], t)));
  }
  cubic_interpolate_in_time(b, pre, post, t, toTime, preTime, postTime) {
    return new Vector3(
      ...['x', 'y', 'z'].map((k) =>
        cubic_interpolate_in_time(this[k], b[k], pre[k], post[k], t, toTime, preTime, postTime),
      ),
    );
  }
  bezier_interpolate(c1, c2, b, t) {
    return new Vector3(...['x', 'y', 'z'].map((k) => bezier_interpolate(this[k], c1[k], c2[k], b[k], t)));
  }
  bezier_derivative(c1, c2, b, t) {
    return new Vector3(...['x', 'y', 'z'].map((k) => bezier_derivative(this[k], c1[k], c2[k], b[k], t)));
  }
  slerp(v, t) {
    const axis = this.cross(v);
    if (!axis.length_squared()) return this.lerp(v, t);
    return this.rotated(axis, this.angle_to(v) * t).mul(lerp(this.length(), v.length(), t) / this.length());
  }
  abs() {
    return new Vector3(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z));
  }
  sign() {
    return new Vector3(Math.sign(this.x), Math.sign(this.y), Math.sign(this.z));
  }
  floor() {
    return new Vector3(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z));
  }
  ceil() {
    return new Vector3(Math.ceil(this.x), Math.ceil(this.y), Math.ceil(this.z));
  }
  min(v) {
    return new Vector3(Math.min(this.x, v.x), Math.min(this.y, v.y), Math.min(this.z, v.z));
  }
  max(v) {
    return new Vector3(Math.max(this.x, v.x), Math.max(this.y, v.y), Math.max(this.z, v.z));
  }
  min_axis_index() {
    return this.z <= Math.min(this.x, this.y) ? 2 : this.y <= this.x ? 1 : 0;
  }
  max_axis_index() {
    return this.x >= Math.max(this.y, this.z) ? 0 : this.y >= this.z ? 1 : 2;
  }
  inverse() {
    return new Vector3(1 / this.x, 1 / this.y, 1 / this.z);
  }
  round() {
    const r = (x) => (x < 0 ? -Math.round(-x) : Math.round(x));
    return new Vector3(r(this.x), r(this.y), r(this.z));
  }
  snapped(step) {
    return new Vector3(snapped(this.x, step.x), snapped(this.y, step.y), snapped(this.z, step.z));
  }
  snappedf(step) {
    return this.snapped(new Vector3(step, step, step));
  }
  posmodv(step) {
    return new Vector3(fposmod(this.x, step.x), fposmod(this.y, step.y), fposmod(this.z, step.z));
  }
  posmod(step) {
    return this.posmodv(new Vector3(step, step, step));
  }
  minf(limit) {
    return this.min(new Vector3(limit, limit, limit));
  }
  maxf(limit) {
    return this.max(new Vector3(limit, limit, limit));
  }
  outer(v) {
    return new Basis(this.mul(v.x), this.mul(v.y), this.mul(v.z));
  }
  octahedron_encode() {
    const { x, y, z } = this.div(Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z));
    const u = z >= 0 ? x : (1 - Math.abs(y)) * (x < 0 ? -1 : 1);
    const v = z >= 0 ? y : (1 - Math.abs(x)) * (y < 0 ? -1 : 1);
    return new Vector2(u * 0.5 + 0.5, v * 0.5 + 0.5);
  }
  static octahedron_decode(p) {
    const u = 2 * p.x - 1,
      v = 2 * p.y - 1,
      z = 1 - Math.abs(u) - Math.abs(v);
    const fold = clamp(-z, 0, 1);
    return new Vector3(u + (u < 0 ? fold : -fold), v + (v < 0 ? fold : -fold), z).normalized();
  }
  clamp(lo, hi) {
    return this.max(lo).min(hi);
  }
  clampf(lo, hi) {
    return new Vector3(clamp(this.x, lo, hi), clamp(this.y, lo, hi), clamp(this.z, lo, hi));
  }
}
class Vector3i extends Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    super(x, y, z);
    this.x = Math.trunc(this.x);
    this.y = Math.trunc(this.y);
    this.z = Math.trunc(this.z);
  }
  clone() {
    return new Vector3i(this);
  }
  add(v) {
    return new Vector3i(super.add(v));
  }
  sub(v) {
    return new Vector3i(super.sub(v));
  }
  neg() {
    return new Vector3i(super.neg());
  }
  mul(v) {
    const p = super.mul(v);
    return Number.isInteger(v) || v instanceof Vector3i ? new Vector3i(p) : p;
  }
  div(v) {
    const p = super.div(v);
    return Number.isInteger(v) || v instanceof Vector3i ? new Vector3i(p) : p;
  }
  normalized() {
    return new Vector3(this).normalized();
  }
  direction_to(v) {
    return new Vector3(v).sub(this).normalized();
  }
  abs() {
    return new Vector3i(super.abs());
  }
  sign() {
    return new Vector3i(super.sign());
  }
  min(v) {
    return new Vector3i(super.min(v));
  }
  max(v) {
    return new Vector3i(super.max(v));
  }
  mini(v) {
    return new Vector3i(super.minf(v));
  }
  maxi(v) {
    return new Vector3i(super.maxf(v));
  }
  clamp(lo, hi) {
    return new Vector3i(super.clamp(lo, hi));
  }
  clampi(lo, hi) {
    return new Vector3i(super.clampf(lo, hi));
  }
  snapped(step) {
    return new Vector3i(super.snapped(step));
  }
  snappedi(step) {
    return new Vector3i(super.snappedf(step));
  }
}
for (const [name, x, y, z] of [
  ['ZERO', 0, 0, 0],
  ['ONE', 1, 1, 1],
  ['UP', 0, 1, 0],
  ['DOWN', 0, -1, 0],
  ['LEFT', -1, 0, 0],
  ['RIGHT', 1, 0, 0],
  ['FORWARD', 0, 0, -1],
  ['BACK', 0, 0, 1],
])
  for (const type of [Vector3, Vector3i]) type[name] = Object.freeze(new type(x, y, z));
Object.assign(Vector3, { AXIS_X: 0, AXIS_Y: 1, AXIS_Z: 2 });
Object.assign(Vector3, {
  INF: Object.freeze(new Vector3(Infinity, Infinity, Infinity)),
  MODEL_LEFT: Vector3.RIGHT,
  MODEL_RIGHT: Vector3.LEFT,
  MODEL_TOP: Vector3.UP,
  MODEL_BOTTOM: Vector3.DOWN,
  MODEL_FRONT: Vector3.BACK,
  MODEL_REAR: Vector3.FORWARD,
});
Vector3i.MIN = Object.freeze(new Vector3i(-2147483648, -2147483648, -2147483648));
Vector3i.MAX = Object.freeze(new Vector3i(2147483647, 2147483647, 2147483647));

const rotationOrders = ['xyz', 'xzy', 'yxz', 'yzx', 'zxy', 'zyx'];
function axes(order) {
  if (!Number.isInteger(order) || !rotationOrders[order]) throw RangeError('Unknown Euler order');
  return rotationOrders[order];
}
class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) {
    if (x instanceof Vector3 && y instanceof Vector3) {
      const from = x.normalized(),
        to = y.normalized(),
        dot = from.dot(to);
      if (from.is_zero_approx() || to.is_zero_approx() || dot > 0.99999975) return new Quaternion();
      if (dot < -0.99999975) {
        const axis = from
          .cross(Math.abs(from.x) <= Math.min(Math.abs(from.y), Math.abs(from.z)) ? Vector3.RIGHT : Vector3.UP)
          .normalized();
        return new Quaternion(axis.x, axis.y, axis.z, 0);
      }
      const v = from.cross(to);
      return new Quaternion(v.x, v.y, v.z, 1 + dot).normalized();
    }
    if (x instanceof Basis) return x.get_rotation_quaternion();
    if (x instanceof Vector3) {
      const axis = x.normalized().mul(Math.sin(y / 2));
      w = Math.cos(y / 2);
      x = axis.x;
      y = axis.y;
      z = axis.z;
    } else if (x instanceof Quaternion) {
      w = x.w;
      z = x.z;
      y = x.y;
      x = x.x;
    }
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }
  static from_euler(e, order = 2) {
    const [a, b, c] = axes(order);
    const q = {
      x: new Quaternion(Vector3.RIGHT, e.x),
      y: new Quaternion(Vector3.UP, e.y),
      z: new Quaternion(Vector3.BACK, e.z),
    };
    return q[a].mul(q[b]).mul(q[c]);
  }
  clone() {
    return new Quaternion(this);
  }
  dot(q) {
    return this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w;
  }
  length_squared() {
    return this.dot(this);
  }
  length() {
    return Math.sqrt(this.length_squared());
  }
  normalized() {
    const m = this.length();
    return m ? this.mul(1 / m) : new Quaternion();
  }
  is_normalized() {
    return is_equal_approx(this.length_squared(), 1);
  }
  inverse() {
    return new Quaternion(-this.x, -this.y, -this.z, this.w);
  }
  get_angle() {
    return 2 * Math.acos(clamp(this.w, -1, 1));
  }
  get_axis() {
    const v = new Vector3(this.x, this.y, this.z);
    return Math.abs(this.w) > 1 - 1e-5 ? v : v.div(Math.sqrt(1 - this.w * this.w));
  }
  get_euler(order = 2) {
    return new Basis(this).get_euler(order);
  }
  angle_to(q) {
    const dot = this.dot(q);
    return Math.acos(clamp(2 * dot * dot - 1, -1, 1));
  }
  add(q) {
    return new Quaternion(this.x + q.x, this.y + q.y, this.z + q.z, this.w + q.w);
  }
  mul(q) {
    if (typeof q === 'number') return new Quaternion(this.x * q, this.y * q, this.z * q, this.w * q);
    const u = new Vector3(this.x, this.y, this.z);
    if (q instanceof Vector3) {
      const v = u.cross(q);
      return q.add(v.mul(this.w).add(u.cross(v)).mul(2));
    }
    const v = new Vector3(q.x, q.y, q.z),
      m = u.mul(q.w).add(v.mul(this.w)).add(u.cross(v));
    return new Quaternion(m.x, m.y, m.z, this.w * q.w - u.dot(v));
  }
  is_equal_approx(q) {
    return (
      is_equal_approx(this.x, q.x) &&
      is_equal_approx(this.y, q.y) &&
      is_equal_approx(this.z, q.z) &&
      is_equal_approx(this.w, q.w)
    );
  }
  is_finite() {
    return [this.x, this.y, this.z, this.w].every(Number.isFinite);
  }
  log() {
    const v = this.get_axis().mul(this.get_angle());
    return new Quaternion(v.x, v.y, v.z, 0);
  }
  exp() {
    const v = new Vector3(this.x, this.y, this.z),
      theta = v.length();
    return theta < 1e-5 ? new Quaternion() : new Quaternion(v, theta);
  }
  slerpni(to, t) {
    const d = this.dot(to);
    if (Math.abs(d) > 0.9999) return this.clone();
    const a = Math.acos(d),
      inv = 1 / Math.sin(a);
    return this.mul(Math.sin((1 - t) * a) * inv).add(to.mul(Math.sin(t * a) * inv));
  }
  _cubic(b, pre, post, t, evaluate) {
    let [from, to, before, after] = [this, b, pre, post].map((q) => new Basis(q).get_rotation_quaternion());
    if (from.dot(before) < 0) before = before.mul(-1);
    const flip = from.dot(to) < 0;
    if (flip) to = to.mul(-1);
    if (flip ? to.dot(after) <= 0 : to.dot(after) < 0) after = after.mul(-1);
    function around(base) {
      const inv = base.inverse();
      const local = [from, to, before, after].map((q) =>
        q === base ? new Quaternion(0, 0, 0, 0) : inv.mul(q).log(),
      );
      const v = ['x', 'y', 'z'].map((k) => evaluate(...local.map((q) => q[k])));
      return base.mul(new Quaternion(v[0], v[1], v[2], 0).exp());
    }
    return around(from).slerp(around(to), t);
  }
  spherical_cubic_interpolate(b, pre, post, t) {
    return this._cubic(b, pre, post, t, (...p) => cubic_interpolate(...p, t));
  }
  spherical_cubic_interpolate_in_time(b, pre, post, t, toTime, preTime, postTime) {
    return this._cubic(b, pre, post, t, (...p) => cubic_interpolate_in_time(...p, t, toTime, preTime, postTime));
  }
  slerp(to, t) {
    let d = this.dot(to);
    if (d < 0) {
      d = -d;
      to = to.mul(-1);
    }
    if (1 - d < 1e-5)
      return this.mul(1 - t)
        .add(to.mul(t))
        .normalized();
    const theta = Math.acos(d),
      s = Math.sin(theta);
    return this.mul(Math.sin((1 - t) * theta) / s).add(to.mul(Math.sin(t * theta) / s));
  }
}

class Basis {
  constructor(x = Vector3.RIGHT, y = Vector3.UP, z = Vector3.BACK) {
    if (x instanceof Basis) return x.clone();
    const rotation = x instanceof Quaternion ? x : typeof y === 'number' ? new Quaternion(x, y) : null;
    if (rotation) {
      this.x = rotation.mul(Vector3.RIGHT);
      this.y = rotation.mul(Vector3.UP);
      this.z = rotation.mul(Vector3.BACK);
    } else {
      this.x = x.clone();
      this.y = y.clone();
      this.z = z.clone();
    }
  }
  static from_euler(e, order = 2) {
    return new Basis(Quaternion.from_euler(e, order));
  }
  static from_scale(scale) {
    return new Basis().scaled(scale);
  }
  static looking_at(target, up = Vector3.UP, use_model_front = false) {
    if (target.is_zero_approx()) throw RangeError('Expected a direction');
    const z = target.normalized().mul(use_model_front ? 1 : -1);
    let x = up.cross(z);
    if (x.is_zero_approx()) x = (Math.abs(z.x) < 0.9 ? Vector3.RIGHT : Vector3.UP).cross(z);
    x = x.normalized();
    return new Basis(x, z.cross(x), z);
  }
  clone() {
    return new Basis(this.x, this.y, this.z);
  }
  determinant() {
    return this.x.dot(this.y.cross(this.z));
  }
  transposed() {
    const { x, y, z } = this;
    return new Basis(new Vector3(x.x, y.x, z.x), new Vector3(x.y, y.y, z.y), new Vector3(x.z, y.z, z.z));
  }
  inverse() {
    const d = this.determinant();
    if (!d) throw RangeError('Singular basis');
    return new Basis(
      this.y.cross(this.z).div(d),
      this.z.cross(this.x).div(d),
      this.x.cross(this.y).div(d),
    ).transposed();
  }
  mul(v) {
    if (v instanceof Basis) return new Basis(this.mul(v.x), this.mul(v.y), this.mul(v.z));
    return this.x.mul(v.x).add(this.y.mul(v.y)).add(this.z.mul(v.z));
  }
  scaled(scale) {
    return new Basis(this.x.mul(scale), this.y.mul(scale), this.z.mul(scale));
  }
  rotated(axis, angle) {
    return new Basis(axis, angle).mul(this);
  }
  get_scale() {
    return new Vector3(this.x.length(), this.y.length(), this.z.length()).mul(Math.sign(this.determinant()));
  }
  orthonormalized() {
    const x = this.x.normalized(),
      y = this.y.slide(x).normalized(),
      z = this.z.slide(x).slide(y).normalized();
    return new Basis(x, y, z);
  }
  get_euler(order = 2) {
    const m = this.orthonormalized(),
      [a, b, c] = axes(order);
    const sign = order === 0 || order === 3 || order === 4 ? 1 : -1;
    const sin = sign * m[c][a],
      v = new Vector3();
    if (
      (order === 0 || order === 2) &&
      m[a][b] === 0 &&
      m[b][a] === 0 &&
      m[b][c] === 0 &&
      m[c][b] === 0 &&
      m[b][b] === 1
    ) {
      v[b] = Math.atan2(sin, m[a][a]);
    } else if (Math.abs(sin) >= 0.99999975) {
      v[a] = Math.atan2(sign * m[b][c], m[b][b]);
      v[b] = (Math.sign(sin) * Math.PI) / 2;
    } else {
      v[a] = Math.atan2(-sign * m[c][b], m[c][c]);
      v[b] = Math.asin(sin);
      v[c] = Math.atan2(-sign * m[b][a], m[a][a]);
    }
    return v;
  }
  tdotx(v) {
    return this.x.dot(v);
  }
  tdoty(v) {
    return this.y.dot(v);
  }
  tdotz(v) {
    return this.z.dot(v);
  }
  scaled_local(v) {
    return new Basis(this.x.mul(v.x), this.y.mul(v.y), this.z.mul(v.z));
  }
  is_conformal() {
    const { x, y, z } = this,
      s = x.length_squared();
    return (
      is_equal_approx(s, y.length_squared()) &&
      is_equal_approx(s, z.length_squared()) &&
      is_zero_approx(x.dot(y)) &&
      is_zero_approx(y.dot(z)) &&
      is_zero_approx(x.dot(z))
    );
  }
  is_equal_approx(b) {
    return this.x.is_equal_approx(b.x) && this.y.is_equal_approx(b.y) && this.z.is_equal_approx(b.z);
  }
  is_finite() {
    return this.x.is_finite() && this.y.is_finite() && this.z.is_finite();
  }
  get_rotation_quaternion() {
    const { x, y, z } = this.orthonormalized(),
      trace = x.x + y.y + z.z;
    if (trace > 0) {
      const s = 2 * Math.sqrt(1 + trace);
      return new Quaternion((y.z - z.y) / s, (z.x - x.z) / s, (x.y - y.x) / s, s / 4);
    }
    if (x.x > y.y && x.x > z.z) {
      const s = 2 * Math.sqrt(1 + x.x - y.y - z.z);
      return new Quaternion(s / 4, (x.y + y.x) / s, (x.z + z.x) / s, (y.z - z.y) / s);
    }
    if (y.y > z.z) {
      const s = 2 * Math.sqrt(1 + y.y - x.x - z.z);
      return new Quaternion((x.y + y.x) / s, s / 4, (y.z + z.y) / s, (z.x - x.z) / s);
    }
    const s = 2 * Math.sqrt(1 + z.z - x.x - y.y);
    return new Quaternion((x.z + z.x) / s, (y.z + z.y) / s, s / 4, (x.y - y.x) / s);
  }
  slerp(b, t) {
    return new Basis(this.get_rotation_quaternion().slerp(b.get_rotation_quaternion(), t));
  }
}
Quaternion.IDENTITY = Object.freeze(new Quaternion());
function freezeBasis(b) {
  for (const v of [b.x, b.y, b.z]) Object.freeze(v);
  return Object.freeze(b);
}
Basis.IDENTITY = freezeBasis(new Basis());
class Transform3D {
  constructor(basis = Basis.IDENTITY, origin = Vector3.ZERO, z, offset) {
    if (basis instanceof Transform3D) return basis.clone();
    if (basis instanceof Vector3) {
      basis = new Basis(basis, origin, z);
      origin = offset ?? Vector3.ZERO;
    }
    this.basis = basis.clone();
    this.origin = origin.clone();
  }
  clone() {
    return new Transform3D(this.basis, this.origin);
  }
  mul(v) {
    if (v instanceof Transform3D) return new Transform3D(this.basis.mul(v.basis), this.mul(v.origin));
    return this.basis.mul(v).add(this.origin);
  }
  inverse() {
    const b = this.basis.transposed();
    return new Transform3D(b, b.mul(this.origin.neg()));
  }
  affine_inverse() {
    const b = this.basis.inverse();
    return new Transform3D(b, b.mul(this.origin.neg()));
  }
  looking_at(target, up = Vector3.UP, use_model_front = false) {
    return new Transform3D(Basis.looking_at(target.sub(this.origin), up, use_model_front), this.origin);
  }
  orthonormalized() {
    return new Transform3D(this.basis.orthonormalized(), this.origin);
  }
  translated(p) {
    return new Transform3D(this.basis, this.origin.add(p));
  }
  translated_local(p) {
    return new Transform3D(this.basis, this.mul(p));
  }
  rotated(axis, angle) {
    return new Transform3D(new Basis(axis, angle)).mul(this);
  }
  rotated_local(axis, angle) {
    return this.mul(new Transform3D(new Basis(axis, angle)));
  }
  scaled(scale) {
    return new Transform3D(this.basis.scaled(scale), this.origin.mul(scale));
  }
  scaled_local(scale) {
    return new Transform3D(this.basis.mul(Basis.from_scale(scale)), this.origin);
  }
  is_equal_approx(t) {
    return this.basis.is_equal_approx(t.basis) && this.origin.is_equal_approx(t.origin);
  }
  is_finite() {
    return this.basis.is_finite() && this.origin.is_finite();
  }
  interpolate_with(t, w) {
    const rotation = this.basis.slerp(t.basis, w);
    const scale = this.basis.get_scale().lerp(t.basis.get_scale(), w);
    return new Transform3D(rotation.mul(Basis.from_scale(scale)), this.origin.lerp(t.origin, w));
  }
}
for (const [name, vector] of [
  ['IDENTITY', Vector3.ONE],
  ['FLIP_X', new Vector3(-1, 1, 1)],
  ['FLIP_Y', new Vector3(1, -1, 1)],
  ['FLIP_Z', new Vector3(1, 1, -1)],
]) {
  if (name !== 'IDENTITY') Basis[name] = freezeBasis(Basis.from_scale(vector));
  const t = new Transform3D(Basis[name]);
  freezeBasis(t.basis);
  Object.freeze(t.origin);
  Transform3D[name] = Object.freeze(t);
}
module.exports = { Vector3, Vector3i, Quaternion, Basis, Transform3D };
for (const [index, order] of rotationOrders.entries())
  module.exports['EULER_ORDER_' + order.toUpperCase()] = index;
