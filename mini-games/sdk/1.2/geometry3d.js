'use strict';
const { Vector3 } = require('./spatial');
const { clamp, is_zero_approx, is_equal_approx } = require('./math');

class Plane {
  constructor(normal = Vector3.ZERO, d = 0, z, offset) {
    if (normal instanceof Plane) {
      this.normal = normal.normal.clone();
      this.d = normal.d;
    } else if (typeof normal === 'number') {
      this.normal = new Vector3(normal, d, z);
      this.d = offset ?? 0;
    } else if (z instanceof Vector3) {
      this.normal = normal.sub(z).cross(normal.sub(d)).normalized();
      this.d = this.normal.dot(normal);
    } else {
      this.normal = normal.clone();
      this.d = d instanceof Vector3 ? normal.dot(d) : d;
    }
  }
  get x() {
    return this.normal.x;
  }
  set x(x) {
    this.normal.x = x;
  }
  get y() {
    return this.normal.y;
  }
  set y(y) {
    this.normal.y = y;
  }
  get z() {
    return this.normal.z;
  }
  set z(z) {
    this.normal.z = z;
  }
  is_equal_approx(p) {
    return this.normal.is_equal_approx(p.normal) && is_equal_approx(this.d, p.d);
  }
  is_finite() {
    return this.normal.is_finite() && Number.isFinite(this.d);
  }
  intersect_3(b, c) {
    const cross = this.normal.cross(b.normal),
      denominator = cross.dot(c.normal);
    if (is_zero_approx(denominator)) return null;
    return b.normal
      .cross(c.normal)
      .mul(this.d)
      .add(c.normal.cross(this.normal).mul(b.d))
      .add(cross.mul(c.d))
      .div(denominator);
  }
  normalized() {
    const length = this.normal.length();
    return length ? new Plane(this.normal.div(length), this.d / length) : new Plane(new Vector3(), 0);
  }
  distance_to(p) {
    return this.normal.dot(p) - this.d;
  }
  has_point(p, tolerance = 1e-5) {
    return Math.abs(this.distance_to(p)) <= tolerance;
  }
  is_point_over(p) {
    return this.distance_to(p) > 0;
  }
  get_center() {
    return this.normal.mul(this.d);
  }
  project(p) {
    return p.sub(this.normal.mul(this.distance_to(p)));
  }
  _hit(from, dir, max) {
    const denom = this.normal.dot(dir);
    if (Math.abs(denom) < 1e-10) return null;
    const t = -this.distance_to(from) / denom;
    return t < -1e-7 || t > max + 1e-7 ? null : from.add(dir.mul(t));
  }
  intersects_ray(from, dir) {
    return this._hit(from, dir, Infinity);
  }
  intersects_segment(a, b) {
    return this._hit(a, b.sub(a), 1);
  }
}
for (const [key, n] of [
  ['YZ', Vector3.RIGHT],
  ['XZ', Vector3.UP],
  ['XY', Vector3.BACK],
]) {
  const p = new Plane(n);
  Object.freeze(p.normal);
  Plane['PLANE_' + key] = Object.freeze(p);
}
const dimensions = ['x', 'y', 'z'];
const directions = [Vector3.RIGHT, Vector3.UP, Vector3.BACK];
class AABB {
  constructor(position = Vector3.ZERO, size = Vector3.ZERO) {
    if (position instanceof AABB) return new AABB(position.position, position.size);
    this.position = position.clone();
    this.size = size.clone();
  }
  get end() {
    return this.position.add(this.size);
  }
  set end(value) {
    this.size = value.sub(this.position);
  }
  abs() {
    return new AABB(this.position.add(this.size.minf(0)), this.size.abs());
  }
  is_equal_approx(b) {
    return this.position.is_equal_approx(b.position) && this.size.is_equal_approx(b.size);
  }
  is_finite() {
    return this.position.is_finite() && this.size.is_finite();
  }
  has_surface() {
    return this.size.x > 0 || this.size.y > 0 || this.size.z > 0;
  }
  encloses(b) {
    return this.has_point(b.position) && this.has_point(b.end);
  }
  intersection(b) {
    const p = this.position.max(b.position),
      s = this.end.min(b.end).sub(p);
    return s.x < 0 || s.y < 0 || s.z < 0 ? new AABB() : new AABB(p, s);
  }
  intersects_plane(p) {
    return p.distance_to(this.get_support(p.normal)) > 0 && p.distance_to(this.get_support(p.normal.neg())) <= 0;
  }
  get_support(v) {
    const p = this.position.clone();
    for (const k of dimensions) if (v[k] > 0) p[k] += this.size[k];
    return p;
  }
  get_longest_axis_index() {
    return this.size.max_axis_index();
  }
  get_longest_axis() {
    return directions[this.get_longest_axis_index()].clone();
  }
  get_longest_axis_size() {
    return this.size[dimensions[this.get_longest_axis_index()]];
  }
  get_shortest_axis_index() {
    const { x, y, z } = this.size;
    return x <= Math.min(y, z) ? 0 : y <= z ? 1 : 2;
  }
  get_shortest_axis() {
    return directions[this.get_shortest_axis_index()].clone();
  }
  get_shortest_axis_size() {
    return this.size[dimensions[this.get_shortest_axis_index()]];
  }
  get_endpoint(index) {
    if (!Number.isInteger(index) || index < 0 || index >= 8)
      throw RangeError('Expected a vertex index from 0 to 7');
    const { x, y, z } = this.size;
    return this.position.add(new Vector3(index & 4 ? x : 0, index & 2 ? y : 0, index & 1 ? z : 0));
  }
  get_volume() {
    return this.size.x * this.size.y * this.size.z;
  }
  has_volume() {
    return this.size.x > 0 && this.size.y > 0 && this.size.z > 0;
  }
  get_center() {
    return this.position.add(this.size.mul(0.5));
  }
  has_point(p) {
    const end = this.end;
    return ['x', 'y', 'z'].every((k) => p[k] >= this.position[k] && p[k] <= end[k]);
  }
  intersects(other) {
    const a = this.end,
      b = other.end;
    return ['x', 'y', 'z'].every((k) => a[k] > other.position[k] && b[k] > this.position[k]);
  }
  merge(other) {
    const p = this.position.min(other.position);
    return new AABB(p, this.end.max(other.end).sub(p));
  }
  expand(p) {
    return this.merge(new AABB(p));
  }
  grow(by) {
    return new AABB(this.position.sub(Vector3.ONE.mul(by)), this.size.add(Vector3.ONE.mul(2 * by)));
  }
  intersects_ray(from, dir) {
    return this._clip(from, dir, Infinity);
  }
  intersects_segment(a, b) {
    return this._clip(a, b.sub(a), 1);
  }
  _clip(from, dir, max) {
    const end = this.end;
    let enter = -Infinity,
      exit = Infinity;
    for (const k of ['x', 'y', 'z']) {
      if (Math.abs(dir[k]) < 1e-12) {
        if (from[k] < this.position[k] || from[k] > end[k]) return null;
        continue;
      }
      const a = (this.position[k] - from[k]) / dir[k],
        b = (end[k] - from[k]) / dir[k];
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      if (enter > exit) return null;
    }
    return exit < 0 || enter > max ? null : from.add(dir.mul(Math.max(enter, 0)));
  }
}
function triangle(from, dir, a, b, c, max) {
  const u = b.sub(a),
    v = c.sub(a),
    p = dir.cross(v),
    det = u.dot(p);
  if (Math.abs(det) < 1e-10) return null;
  const t = from.sub(a),
    x = t.dot(p) / det;
  if (x < 0 || x > 1) return null;
  const q = t.cross(u),
    y = dir.dot(q) / det;
  if (y < 0 || x + y > 1) return null;
  const distance = v.dot(q) / det;
  return distance >= 0 && distance <= max ? from.add(dir.mul(distance)) : null;
}
const Geometry3D = {
  ray_intersects_triangle: (from, dir, a, b, c) => triangle(from, dir, a, b, c, Infinity),
  segment_intersects_triangle: (from, to, a, b, c) => triangle(from, to.sub(from), a, b, c, 1),
  get_closest_point_to_segment(point, a, b) {
    const d = b.sub(a),
      m = d.length_squared();
    return m < 1e-20 ? a.clone() : a.lerp(b, clamp(point.sub(a).dot(d) / m, 0, 1));
  },
  segment_intersects_sphere(from, to, center, radius) {
    const d = to.sub(from),
      p = from.sub(center),
      a = d.dot(d),
      b = d.dot(p),
      c = p.dot(p) - radius * radius;
    const disc = b * b - a * c;
    if (!a || disc < 0) return [];
    const t = (-b - Math.sqrt(disc)) / a;
    if (t < 0 || t > 1) return [];
    const hit = from.lerp(to, t);
    return [hit, hit.sub(center).normalized()];
  },
};
module.exports = { Plane, AABB, Geometry3D };
