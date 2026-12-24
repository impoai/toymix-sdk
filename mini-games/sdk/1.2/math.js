'use strict';

/* @license MIT
Parts of Toymix SDK 1.2 are adapted from Godot Engine 4.6-stable
89cea143987d564363e15d207438530651d943ac. See PORTS.md for sources.

Copyright (c) 2014-present Godot Engine contributors (see AUTHORS.md).
Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const PI = Math.PI,
  TAU = 2 * PI,
  EPS = 1e-5;
const deg_to_rad = (x) => x * (PI / 180);
const rad_to_deg = (x) => x * (180 / PI);
const is_zero_approx = (a) => Math.abs(a) < EPS;
const is_equal_approx = (a, b) => a === b || Math.abs(a - b) < EPS * Math.max(1, Math.abs(a));
const clamp = (x, min, max) => Math.min(Math.max(x, min), max);
const lerp = (a, b, t) => a + (b - a) * t;
const inverse_lerp = (a, b, x) => (x - a) / (b - a);
const remap = (x, low, high, to_low, to_high) => lerp(to_low, to_high, inverse_lerp(low, high, x));
const move_toward = (a, b, d) => (Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d);
const snapped = (x, step) => (step ? Math.floor(x / step + 0.5) * step : x);
const round = (x) => (x < 0 ? -Math.round(-x) : Math.round(x));

function fposmod(x, m) {
  const v = x % m;
  return v === 0 ? 0 : v * m < 0 ? v + m : v;
}
function wrapf(value, min, max) {
  const span = max - min;
  if (is_zero_approx(span)) return min;
  const value_in_range = value - span * Math.floor((value - min) / span);
  return is_equal_approx(value_in_range, max) ? min : value_in_range;
}
const wrapi = (value, min, max) => (max === min ? min : min + fposmod(value - min, max - min));
const pingpong = (x, len) => (len ? Math.abs(fposmod(x - len, 2 * len) - len) : 0);
function angle_difference(from, to) {
  const d = (to - from) % TAU;
  return ((2 * d) % TAU) - d;
}
const lerp_angle = (a, b, t) => a + angle_difference(a, b) * t;
function rotate_toward(from, to, delta) {
  const d = angle_difference(from, to),
    length = Math.abs(d);
  return from + clamp(delta, length - PI, length) * (d >= 0 ? 1 : -1);
}
function smoothstep(a, b, x) {
  if (is_equal_approx(a, b)) return a <= b ? Number(x > a) : Number(x <= b);
  const t = clamp(inverse_lerp(a, b, x), 0, 1);
  return t * t * (3 - 2 * t);
}
function ease(x, curve) {
  const t = clamp(x, 0, 1);
  if (curve > 0) return curve < 1 ? 1 - (1 - t) ** (1 / curve) : t ** curve;
  if (curve < 0) return t < 0.5 ? (2 * t) ** -curve / 2 : 1 - (2 - 2 * t) ** -curve / 2;
  return 0;
}
function cubic_interpolate(a, b, pre, post, t) {
  return 0.5 * (2 * a + t * (b - pre + t * (2 * pre - 5 * a + 4 * b - post + t * (-pre + 3 * a - 3 * b + post))));
}
function cubic_interpolate_in_time(a, b, pre, post, t, toTime, preTime, postTime) {
  const time = t * toTime;
  const u = toTime === 0 ? 0.5 : time / toTime;
  const left = lerp(pre, a, preTime === 0 ? 0 : (time - preTime) / -preTime);
  const middle = lerp(a, b, u);
  const right = lerp(b, post, postTime === toTime ? 1 : (time - toTime) / (postTime - toTime));
  return lerp(
    lerp(left, middle, toTime === preTime ? 0 : (time - preTime) / (toTime - preTime)),
    lerp(middle, right, postTime === 0 ? 1 : time / postTime),
    u,
  );
}
function unwrappedAngles(a, b, pre, post) {
  const from = a % TAU,
    to = from + angle_difference(from, b);
  return [from, to, from + angle_difference(from, pre), to + angle_difference(to, post)];
}
function cubic_interpolate_angle(a, b, pre, post, t) {
  return cubic_interpolate(...unwrappedAngles(a, b, pre, post), t);
}
function cubic_interpolate_angle_in_time(a, b, pre, post, t, toTime, preTime, postTime) {
  return cubic_interpolate_in_time(...unwrappedAngles(a, b, pre, post), t, toTime, preTime, postTime);
}
function bezier_interpolate(a, c1, c2, b, t) {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * b;
}
function bezier_derivative(a, c1, c2, b, t) {
  const u = 1 - t;
  return 3 * u * u * (c1 - a) + 6 * u * t * (c2 - c1) + 3 * t * t * (b - c2);
}

class Vector2 {
  constructor(x = 0, y = 0) {
    if (x instanceof Vector2) {
      y = x.y;
      x = x.x;
    }
    this.x = x;
    this.y = y;
  }
  static from_angle(angle) {
    return new Vector2(Math.cos(angle), Math.sin(angle));
  }
  clone() {
    return new Vector2(this.x, this.y);
  }
  add(v) {
    return new Vector2(this.x + v.x, this.y + v.y);
  }
  sub(v) {
    return new Vector2(this.x - v.x, this.y - v.y);
  }
  neg() {
    return new Vector2(-this.x, -this.y);
  }
  mul(v) {
    return typeof v === 'number' ? new Vector2(this.x * v, this.y * v) : new Vector2(this.x * v.x, this.y * v.y);
  }
  div(v) {
    return typeof v === 'number' ? new Vector2(this.x / v, this.y / v) : new Vector2(this.x / v.x, this.y / v.y);
  }
  dot(v) {
    return this.x * v.x + this.y * v.y;
  }
  cross(v) {
    return this.x * v.y - this.y * v.x;
  }
  length_squared() {
    return this.dot(this);
  }
  length() {
    return Math.sqrt(this.length_squared());
  }
  distance_squared_to(v) {
    return (this.x - v.x) ** 2 + (this.y - v.y) ** 2;
  }
  distance_to(v) {
    return Math.sqrt(this.distance_squared_to(v));
  }
  direction_to(v) {
    return v.sub(this).normalized();
  }
  angle() {
    return Math.atan2(this.y, this.x);
  }
  angle_to(v) {
    return Math.atan2(this.cross(v), this.dot(v));
  }
  angle_to_point(v) {
    return Math.atan2(v.y - this.y, v.x - this.x);
  }
  normalized() {
    const m = this.length();
    return m ? this.div(m) : new Vector2();
  }
  is_normalized() {
    return is_equal_approx(this.length_squared(), 1);
  }
  is_equal_approx(v) {
    return is_equal_approx(this.x, v.x) && is_equal_approx(this.y, v.y);
  }
  is_zero_approx() {
    return is_zero_approx(this.x) && is_zero_approx(this.y);
  }
  is_finite() {
    return Number.isFinite(this.x) && Number.isFinite(this.y);
  }
  limit_length(length = 1) {
    const m = this.length();
    return m > 0 && m > length ? this.mul(length / m) : this.clone();
  }
  lerp(v, t) {
    return new Vector2(lerp(this.x, v.x, t), lerp(this.y, v.y, t));
  }
  slerp(v, t) {
    const m = this.length(),
      n = v.length();
    if (!m || !n) return this.lerp(v, t);
    return this.rotated(this.angle_to(v) * t).mul(lerp(m, n, t) / m);
  }
  cubic_interpolate_in_time(b, pre, post, t, toTime, preTime, postTime) {
    return new Vector2(
      cubic_interpolate_in_time(this.x, b.x, pre.x, post.x, t, toTime, preTime, postTime),
      cubic_interpolate_in_time(this.y, b.y, pre.y, post.y, t, toTime, preTime, postTime),
    );
  }
  cubic_interpolate(b, pre, post, t) {
    return new Vector2(
      cubic_interpolate(this.x, b.x, pre.x, post.x, t),
      cubic_interpolate(this.y, b.y, pre.y, post.y, t),
    );
  }
  bezier_interpolate(c1, c2, b, t) {
    return new Vector2(
      bezier_interpolate(this.x, c1.x, c2.x, b.x, t),
      bezier_interpolate(this.y, c1.y, c2.y, b.y, t),
    );
  }
  bezier_derivative(c1, c2, b, t) {
    return new Vector2(
      bezier_derivative(this.x, c1.x, c2.x, b.x, t),
      bezier_derivative(this.y, c1.y, c2.y, b.y, t),
    );
  }
  move_toward(v, delta) {
    const d = v.sub(this),
      m = d.length();
    return m <= delta || m < EPS ? v.clone() : this.add(d.mul(delta / m));
  }
  rotated(r) {
    const c = Math.cos(r),
      s = Math.sin(r);
    return new Vector2(c * this.x - s * this.y, s * this.x + c * this.y);
  }
  orthogonal() {
    return new Vector2(this.y, -this.x);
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
  abs() {
    return new Vector2(Math.abs(this.x), Math.abs(this.y));
  }
  sign() {
    return new Vector2(Math.sign(this.x), Math.sign(this.y));
  }
  floor() {
    return new Vector2(Math.floor(this.x), Math.floor(this.y));
  }
  ceil() {
    return new Vector2(Math.ceil(this.x), Math.ceil(this.y));
  }
  round() {
    return new Vector2(round(this.x), round(this.y));
  }
  inverse() {
    return new Vector2(1 / this.x, 1 / this.y);
  }
  aspect() {
    return this.x / this.y;
  }
  posmod(m) {
    return new Vector2(fposmod(this.x, m), fposmod(this.y, m));
  }
  posmodv(v) {
    return new Vector2(fposmod(this.x, v.x), fposmod(this.y, v.y));
  }
  snapped(v) {
    return new Vector2(snapped(this.x, v.x), snapped(this.y, v.y));
  }
  snappedf(s) {
    return new Vector2(snapped(this.x, s), snapped(this.y, s));
  }
  clamp(lo, hi) {
    return new Vector2(clamp(this.x, lo.x, hi.x), clamp(this.y, lo.y, hi.y));
  }
  clampf(lo, hi) {
    return new Vector2(clamp(this.x, lo, hi), clamp(this.y, lo, hi));
  }
  max(v) {
    return new Vector2(Math.max(this.x, v.x), Math.max(this.y, v.y));
  }
  min(v) {
    return new Vector2(Math.min(this.x, v.x), Math.min(this.y, v.y));
  }
  maxf(v) {
    return new Vector2(Math.max(this.x, v), Math.max(this.y, v));
  }
  minf(v) {
    return new Vector2(Math.min(this.x, v), Math.min(this.y, v));
  }
  min_axis_index() {
    return this.x < this.y ? 0 : 1;
  }
  max_axis_index() {
    return this.x < this.y ? 1 : 0;
  }
}

class Vector2i extends Vector2 {
  constructor(x = 0, y = 0) {
    super(x, y);
    this.x = Math.trunc(this.x);
    this.y = Math.trunc(this.y);
  }
  clone() {
    return new Vector2i(this);
  }
  add(v) {
    return new Vector2i(super.add(v));
  }
  sub(v) {
    return new Vector2i(super.sub(v));
  }
  neg() {
    return new Vector2i(-this.x, -this.y);
  }
  mul(v) {
    const p = super.mul(v);
    return Number.isInteger(v) || v instanceof Vector2i ? new Vector2i(p) : p;
  }
  div(v) {
    const p = super.div(v);
    return Number.isInteger(v) || v instanceof Vector2i ? new Vector2i(p) : p;
  }
  normalized() {
    return new Vector2(this).normalized();
  }
  direction_to(v) {
    return new Vector2(v).sub(this).normalized();
  }
  abs() {
    return new Vector2i(super.abs());
  }
  sign() {
    return new Vector2i(super.sign());
  }
  clamp(lo, hi) {
    return new Vector2i(super.clamp(lo, hi));
  }
  min(v) {
    return new Vector2i(super.min(v));
  }
  max(v) {
    return new Vector2i(super.max(v));
  }
  mini(v) {
    return new Vector2i(super.minf(v));
  }
  maxi(v) {
    return new Vector2i(super.maxf(v));
  }
  clampi(lo, hi) {
    return new Vector2i(super.clampf(lo, hi));
  }
  snapped(v) {
    return new Vector2i(super.snapped(v));
  }
  snappedi(v) {
    return new Vector2i(super.snappedf(v));
  }
}

for (const type of [Vector2, Vector2i]) {
  type.AXIS_X = 0;
  type.AXIS_Y = 1;
  for (const [name, x, y] of [
    ['ZERO', 0, 0],
    ['ONE', 1, 1],
    ['UP', 0, -1],
    ['DOWN', 0, 1],
    ['LEFT', -1, 0],
    ['RIGHT', 1, 0],
  ]) {
    type[name] = Object.freeze(new type(x, y));
  }
}

Vector2.INF = Object.freeze(new Vector2(Infinity, Infinity));
Vector2i.MIN = Object.freeze(new Vector2i(-2147483648, -2147483648));
Vector2i.MAX = Object.freeze(new Vector2i(2147483647, 2147483647));

module.exports = {
  Vector2,
  Vector2i,
  PI,
  TAU,
  deg_to_rad,
  rad_to_deg,
  is_zero_approx,
  is_equal_approx,
  clamp,
  lerp,
  inverse_lerp,
  remap,
  move_toward,
  snapped,
  fposmod,
  wrapf,
  wrapi,
  pingpong,
  angle_difference,
  lerp_angle,
  rotate_toward,
  smoothstep,
  ease,
  cubic_interpolate,
  cubic_interpolate_in_time,
  cubic_interpolate_angle,
  cubic_interpolate_angle_in_time,
  bezier_interpolate,
  bezier_derivative,
};
