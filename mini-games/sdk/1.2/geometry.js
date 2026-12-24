'use strict';
const { Vector2, Vector2i, clamp, lerp_angle, is_zero_approx, is_equal_approx } = require('./math');

class Rect2 {
  constructor(x = 0, y = 0, w = 0, h = 0) {
    if (x instanceof Rect2) {
      y = x.size;
      x = x.position;
    }
    if (x instanceof Vector2) {
      this.position = new Vector2(x);
      this.size = new Vector2(y);
    } else {
      this.position = new Vector2(x, y);
      this.size = new Vector2(w, h);
    }
  }
  get end() {
    return this.position.add(this.size);
  }
  set end(value) {
    this.size = value.sub(this.position);
  }
  get_area() {
    return this.size.x * this.size.y;
  }
  get_center() {
    return this.position.add(this.size.mul(0.5));
  }
  has_area() {
    return this.size.x > 0 && this.size.y > 0;
  }
  has_point(p) {
    const { x, y } = this.position;
    return p.x >= x && p.y >= y && p.x < x + this.size.x && p.y < y + this.size.y;
  }
  encloses(r) {
    const a = this.end,
      b = r.end;
    return this.position.x <= r.position.x && this.position.y <= r.position.y && a.x >= b.x && a.y >= b.y;
  }
  intersects(r, include_borders = false) {
    const a = this.end,
      b = r.end;
    const dx = Math.min(a.x - r.position.x, b.x - this.position.x),
      dy = Math.min(a.y - r.position.y, b.y - this.position.y);
    return include_borders ? dx >= 0 && dy >= 0 : dx > 0 && dy > 0;
  }
  intersection(r) {
    if (!this.intersects(r)) return new this.constructor();
    const p = this.position.max(r.position);
    return new this.constructor(p, this.end.min(r.end).sub(p));
  }
  merge(r) {
    const p = this.position.min(r.position);
    return new this.constructor(p, this.end.max(r.end).sub(p));
  }
  expand(to) {
    return this.merge(new Rect2(to, Vector2.ZERO));
  }
  grow(amount) {
    return this.grow_individual(amount, amount, amount, amount);
  }
  grow_individual(left, top, right, bottom) {
    return new this.constructor(
      this.position.x - left,
      this.position.y - top,
      this.size.x + left + right,
      this.size.y + top + bottom,
    );
  }
  grow_side(side, amount) {
    return this.grow_individual(...[0, 1, 2, 3].map((i) => (i === side ? amount : 0)));
  }
  abs() {
    return new this.constructor(this.position.min(this.end), this.size.abs());
  }
  is_finite() {
    return this.size.is_finite() && this.position.is_finite();
  }
  is_equal_approx(r) {
    return this.size.is_equal_approx(r.size) && this.position.is_equal_approx(r.position);
  }
  get_support(direction) {
    return new Vector2(
      this.position.x + (direction.x > 0 ? this.size.x : 0),
      this.position.y + (direction.y > 0 ? this.size.y : 0),
    );
  }
}
class Rect2i extends Rect2 {
  constructor(...args) {
    super(...args);
    this.position = new Vector2i(this.position);
    this.size = new Vector2i(this.size);
  }
  get_center() {
    return this.position.add(this.size.div(2));
  }
}

class Transform2D {
  constructor(x = 0, y = Vector2.ZERO, skew = 0, origin = Vector2.ZERO) {
    if (x instanceof Transform2D) {
      this.x = x.x.clone();
      this.y = x.y.clone();
      this.origin = x.origin.clone();
    } else if (x instanceof Vector2) {
      this.x = new Vector2(x);
      this.y = new Vector2(y);
      this.origin = new Vector2(skew);
    } else {
      const full = arguments.length >= 3;
      this.origin = new Vector2(full ? origin : y);
      const scale = full ? y : Vector2.ONE;
      this.x = Vector2.from_angle(x).mul(scale.x);
      this.y = new Vector2(-Math.sin(x + skew) * scale.y, Math.cos(x + skew) * scale.y);
    }
  }
  get_rotation() {
    return this.x.angle();
  }
  get_scale() {
    return new Vector2(this.x.length(), Math.sign(this.determinant()) * this.y.length());
  }
  get_skew() {
    return (
      Math.acos(clamp(Math.sign(this.determinant()) * this.x.normalized().dot(this.y.normalized()), -1, 1)) -
      Math.PI / 2
    );
  }
  get_origin() {
    return this.origin.clone();
  }
  is_conformal() {
    const { x, y } = this;
    return (
      (is_equal_approx(x.x, y.y) && is_equal_approx(x.y, -y.x)) ||
      (is_equal_approx(x.x, -y.y) && is_equal_approx(x.y, y.x))
    );
  }
  determinant() {
    return this.x.cross(this.y);
  }
  basis_xform(v) {
    return new Vector2(this.x.x * v.x + this.y.x * v.y, this.x.y * v.x + this.y.y * v.y);
  }
  basis_xform_inv(v) {
    return new Vector2(this.x.dot(v), this.y.dot(v));
  }
  xform(v) {
    return this.basis_xform(v).add(this.origin);
  }
  mul(t) {
    if (t instanceof Vector2) return this.xform(t);
    if (t instanceof Rect2) {
      const p = this.xform(t.position),
        x = this.x.mul(t.size.x),
        y = this.y.mul(t.size.y);
      return new Rect2(p, Vector2.ZERO).expand(p.add(x)).expand(p.add(y)).expand(p.add(x).add(y));
    }
    return new Transform2D(this.basis_xform(t.x), this.basis_xform(t.y), this.xform(t.origin));
  }
  inverse() {
    return new Transform2D(
      new Vector2(this.x.x, this.y.x),
      new Vector2(this.x.y, this.y.y),
      this.basis_xform_inv(this.origin.neg()),
    );
  }
  affine_inverse() {
    const d = this.determinant();
    if (!d) throw RangeError('Singular Transform2D');
    const inv = new Transform2D(
      new Vector2(this.y.y, -this.x.y).div(d),
      new Vector2(-this.y.x, this.x.x).div(d),
      Vector2.ZERO,
    );
    inv.origin = inv.basis_xform(this.origin.neg());
    return inv;
  }
  translated(p) {
    return new Transform2D(this.x, this.y, this.origin.add(p));
  }
  translated_local(p) {
    return new Transform2D(this.x, this.y, this.xform(p));
  }
  rotated(a) {
    return new Transform2D(a).mul(this);
  }
  rotated_local(a) {
    return this.mul(new Transform2D(a));
  }
  scaled(v) {
    return new Transform2D(this.x.mul(v), this.y.mul(v), this.origin.mul(v));
  }
  scaled_local(v) {
    return new Transform2D(this.x.mul(v.x), this.y.mul(v.y), this.origin);
  }
  orthonormalized() {
    const x = this.x.normalized(),
      y = this.y.slide(x).normalized();
    return new Transform2D(x, y, this.origin);
  }
  looking_at(target = Vector2.ZERO) {
    return new Transform2D(
      this.get_rotation() + this.affine_inverse().xform(target).mul(this.get_scale()).angle(),
      this.origin,
    );
  }
  interpolate_with(t, w) {
    return new Transform2D(
      lerp_angle(this.get_rotation(), t.get_rotation(), w),
      this.get_scale().lerp(t.get_scale(), w),
      lerp_angle(this.get_skew(), t.get_skew(), w),
      this.origin.lerp(t.origin, w),
    );
  }
  is_equal_approx(t) {
    return this.x.is_equal_approx(t.x) && this.y.is_equal_approx(t.y) && this.origin.is_equal_approx(t.origin);
  }
  is_finite() {
    return this.x.is_finite() && this.y.is_finite() && this.origin.is_finite();
  }
}
for (const [name, scale] of [
  ['IDENTITY', Vector2.ONE],
  ['FLIP_X', new Vector2(-1, 1)],
  ['FLIP_Y', new Vector2(1, -1)],
]) {
  const t = new Transform2D(0, scale, 0, Vector2.ZERO);
  for (const v of [t.x, t.y, t.origin]) Object.freeze(v);
  Transform2D[name] = Object.freeze(t);
}

function closest(p, a, b, limit) {
  const d = b.sub(a),
    sq = d.length_squared();
  if (sq < 1e-20) return a.clone();
  const t = d.dot(p.sub(a)) / sq;
  return a.lerp(b, limit ? clamp(t, 0, 1) : t);
}
function intersect(a, d, b, e, limit) {
  const cross = d.cross(e);
  if (Math.abs(cross) < 1e-12) return null;
  const r = b.sub(a),
    s = r.cross(e) / cross,
    t = r.cross(d) / cross;
  if (limit && (t < 0 || t > 1 || s < 0 || s > 1)) return null;
  return a.add(d.mul(s));
}

const Geometry2D = {
  bresenham_line(a, b) {
    if (![a.x, a.y, b.x, b.y].every(Number.isSafeInteger)) throw RangeError('Use integer endpoints');
    const dx = Math.abs(b.x - a.x),
      dy = Math.abs(b.y - a.y),
      sx = Math.sign(b.x - a.x),
      sy = Math.sign(b.y - a.y);
    const steps = Math.max(dx, dy),
      points = [];
    if (steps > 262143) throw RangeError('Line exceeds 262144 points');
    let x = a.x,
      y = a.y,
      error = steps;
    for (let i = 0; i <= steps; i++) {
      points.push(new Vector2i(x, y));
      if (dx > dy) {
        x += sx;
        error -= 2 * dy;
        if (error < 0) {
          y += sy;
          error += 2 * dx;
        }
      } else {
        y += sy;
        error -= 2 * dx;
        if (error < 0) {
          x += sx;
          error += 2 * dy;
        }
      }
    }
    return points;
  },
  triangulate_polygon(points) {
    if (points.length > 512) throw RangeError('Use at most 512 polygon vertices');
    const ids = [],
      result = [];
    const same = (a, b) => a.x === b.x && a.y === b.y;
    for (let i = 0; i < points.length; i++) if (!i || !same(points[i], points[i - 1])) ids.push(i);
    if (ids.length > 1 && same(points[0], points[ids.at(-1)])) ids.pop();
    if (Geometry2D.is_polygon_clockwise(points)) ids.reverse();
    const area = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    let cursor = 0,
      skipped = 0;
    while (ids.length >= 3) {
      const n = ids.length;
      if (skipped >= n) return [];
      const next = (cursor + 1) % n,
        i = ids[(cursor + n - 1) % n],
        j = ids[cursor],
        k = ids[next];
      const a = points[i],
        b = points[j],
        c = points[k];
      const turn = area(a, b, c);
      if (
        turn > 0 &&
        !ids.some(
          (id) =>
            id !== i &&
            id !== j &&
            id !== k &&
            area(a, b, points[id]) >= 0 &&
            area(b, c, points[id]) >= 0 &&
            area(c, a, points[id]) >= 0,
        )
      ) {
        result.push(i, j, k);
      } else if (turn !== 0 || n === 3) {
        skipped++;
        cursor = next;
        continue;
      }
      ids.splice(cursor, 1);
      cursor %= ids.length;
      skipped = 0;
    }
    return result;
  },
  get_closest_point_to_segment: (p, a, b) => closest(p, a, b, true),
  get_closest_point_to_segment_uncapped: (p, a, b) => closest(p, a, b, false),
  get_closest_points_between_segments(a, b, c, d) {
    const hit = intersect(a, b.sub(a), c, d.sub(c), true);
    if (hit) return [hit, hit.clone()];
    const pairs = [
      [a, closest(a, c, d, true)],
      [b, closest(b, c, d, true)],
      [closest(c, a, b, true), c],
      [closest(d, a, b, true), d],
    ];
    return pairs.sort(([u, v], [x, y]) => u.distance_squared_to(v) - x.distance_squared_to(y))[0];
  },
  line_intersects_line: (a, dir, b, other_dir) => intersect(a, dir, b, other_dir, false),
  segment_intersects_segment: (a, b, c, d) => intersect(a, b.sub(a), c, d.sub(c), true),
  segment_intersects_circle(a, b, center, radius) {
    const p = a.sub(center),
      d = b.sub(a),
      u = d.dot(d),
      v = p.dot(d),
      w = p.dot(p) - radius * radius;
    const disc = v * v - u * w;
    if (!u || disc < 0) return -1;
    const t = (-v - Math.sqrt(disc)) / u;
    if (t >= 0 && t <= 1) return t;
    const exit = (-v + Math.sqrt(disc)) / u;
    return exit >= 0 && exit <= 1 ? exit : -1;
  },
  is_point_in_circle: (p, c, r) => p.distance_squared_to(c) <= r * r,
  point_is_inside_triangle(p, a, b, c) {
    const u = a.sub(p),
      v = b.sub(p),
      w = c.sub(p),
      positive = u.cross(v) > 0;
    return positive === v.cross(w) > 0 && positive === w.cross(u) > 0;
  },
  is_point_in_polygon(p, vertices) {
    if (vertices.length < 3) return false;
    let odd = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const a = vertices[i],
        b = vertices[j];
      if (is_zero_approx(a.sub(p).cross(b.sub(p))) && a.sub(p).dot(b.sub(p)) <= 0) return true;
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
    }
    return odd;
  },
  is_polygon_clockwise(points) {
    let twice = 0;
    for (let i = 0; i < points.length; i++) twice += points[i].cross(points[(i + 1) % points.length]);
    return twice < 0;
  },
  convex_hull(points) {
    const sorted = points
      .slice()
      .sort((a, b) => a.x - b.x || a.y - b.y)
      .filter((p, i, list) => !i || p.x !== list[i - 1].x || p.y !== list[i - 1].y);
    if (sorted.length < 2) return sorted;
    const half = (list) => {
      const out = [];
      for (const p of list) {
        while (
          out.length >= 2 &&
          out
            .at(-1)
            .sub(out.at(-2))
            .cross(p.sub(out.at(-2))) <= 0
        )
          out.pop();
        out.push(p);
      }
      out.pop();
      return out;
    };
    return [...half(sorted), ...half(sorted.slice().reverse()), sorted[0]];
  },
};

module.exports = { Rect2, Rect2i, Transform2D, Geometry2D };
