'use strict';
const { Vector2, clamp } = require('./math');
const { Rect2, Transform2D, Geometry2D } = require('./geometry');

const EPS = 1e-8;
function hull(points) {
  if (points.length < 2) return points;
  const vertices = Geometry2D.convex_hull(points);
  if (vertices.length > 1) vertices.pop();
  return vertices;
}
function rounded(vertices, radius = 0) {
  let min = vertices[0],
    max = min;
  for (const v of vertices) {
    min = min.min(v);
    max = max.max(v);
  }
  return { vertices, radius, bounds: new Rect2(min, max.sub(min)).grow(radius) };
}
function circleScale(t) {
  const sx = t.x.length(),
    sy = t.y.length();
  if (Math.abs(sx - sy) > 1e-5 || Math.abs(t.x.dot(t.y)) > 1e-5)
    throw RangeError('Round collision shapes require a uniform scale');
  return sx;
}
class Shape2D {
  get_rect() {
    return this._world(Transform2D.IDENTITY).bounds;
  }
  collide(transform, other, other_transform) {
    return !!sweep(this._world(transform), Vector2.ZERO, other._world(other_transform), true);
  }
  collide_with_motion(transform, motion, other, other_transform, other_motion) {
    return !!sweep(this._world(transform), motion.sub(other_motion), other._world(other_transform), true);
  }
}
class CircleShape2D extends Shape2D {
  constructor(radius = 10) {
    super();
    this.radius = radius;
  }
  _world(t) {
    if (!(this.radius >= 0)) throw RangeError('Invalid circle radius');
    return rounded([t.origin], this.radius * circleScale(t));
  }
}
class RectangleShape2D extends Shape2D {
  constructor(size = new Vector2(20, 20)) {
    super();
    this.size = size;
  }
  _world(t) {
    const x = t.x.mul(this.size.x / 2),
      y = t.y.mul(this.size.y / 2),
      p = t.origin;
    return rounded([p.sub(x).sub(y), p.add(x).sub(y), p.add(x).add(y), p.sub(x).add(y)]);
  }
}
class CapsuleShape2D extends Shape2D {
  constructor(radius = 10, height = 30) {
    super();
    this.radius = radius;
    this.height = Math.max(height, 2 * radius);
  }
  _world(t) {
    if (!(this.radius > 0 && this.height >= this.radius * 2))
      throw RangeError('Capsule height must include both end caps');
    const d = t.y.mul(this.height / 2 - this.radius);
    return rounded([t.origin.sub(d), t.origin.add(d)], this.radius * circleScale(t));
  }
}
class SegmentShape2D extends Shape2D {
  constructor(a = new Vector2(0, 0), b = new Vector2(0, 10)) {
    super();
    this.a = a;
    this.b = b;
  }
  _world(t) {
    return rounded([t.xform(this.a), t.xform(this.b)]);
  }
}
class ConvexPolygonShape2D extends Shape2D {
  constructor(points = []) {
    super();
    this.points = points;
  }
  set_point_cloud(points) {
    this.points = hull(points);
  }
  _world(t) {
    if (!this.points.length || this.points.length > 64) throw RangeError('Expected 1 to 64 polygon points');
    return rounded(this.points.map((p) => t.xform(p)));
  }
}

function support(shape, normal) {
  let best = Infinity,
    sum = new Vector2(),
    n = 0;
  for (const p of shape.vertices) {
    const value = p.dot(normal);
    if (value < best - EPS) {
      best = value;
      sum = p;
      n = 1;
    } else if (value < best + EPS) {
      sum = sum.add(p);
      n++;
    }
  }
  return sum.div(n).sub(normal.mul(shape.radius));
}
function proximity(vertices, motion) {
  if (vertices.length === 1) {
    const v = vertices[0],
      distance = v.length();
    return {
      distance,
      normal: distance ? v.div(-distance) : motion.length_squared() ? motion.neg().normalized() : Vector2.UP,
    };
  }
  let near = Infinity,
    point,
    face = -Infinity,
    m;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i],
      b = vertices[(i + 1) % vertices.length],
      edge = b.sub(a);
    const n = edge.orthogonal().normalized(),
      d = -a.dot(n);
    if (d > face) {
      face = d;
      m = n;
    }
    const p = a.add(edge.mul(clamp(-a.dot(edge) / edge.length_squared(), 0, 1)));
    const sq = p.length_squared();
    if (sq < near) {
      near = sq;
      point = p;
    }
  }
  if (vertices.length > 2 && face <= 0) return { distance: face, normal: m };
  if (near < EPS * EPS) return { distance: 0, normal: m.dot(motion) > 0 ? m.neg() : m };
  const distance = Math.sqrt(near);
  return { distance, normal: point.div(-distance) };
}
function sweep(moving, motion, fixed, includeInitial = false) {
  const a = moving.bounds,
    b = fixed.bounds;
  const path = new Rect2(a.position.add(motion.minf(0)), a.size.add(motion.abs()));
  if (!path.intersects(b, true)) return null;
  const points = [];
  for (const target of fixed.vertices) for (const p of moving.vertices) points.push(target.sub(p));
  const vertices = hull(points),
    r = moving.radius + fixed.radius;
  const start = proximity(vertices, motion);
  const make = (time, normal, depth = 0) => ({
    time,
    normal,
    depth,
    point: support(moving, normal).add(motion.mul(time)),
  });
  if (start.distance <= r + EPS) {
    if (includeInitial || start.distance < r - EPS || start.normal.dot(motion) < -EPS)
      return make(0, start.normal, Math.max(0, r - start.distance));
    return null;
  }
  const speed2 = motion.length_squared();
  if (!speed2) return null;
  let time = Infinity,
    normal;
  for (let i = 0; i < vertices.length; i++) {
    const v = vertices[i];
    if (vertices.length > 1) {
      const edge = vertices[(i + 1) % vertices.length].sub(v);
      const n = edge.orthogonal().normalized(),
        speed = n.dot(motion);
      if (speed < -EPS) {
        const t = (v.dot(n) + r) / speed;
        if (t >= 0 && t <= 1 && t < time) {
          const u = motion.mul(t).sub(v).dot(edge);
          if (u >= -EPS && u <= edge.length_squared() + EPS) {
            time = t;
            normal = n;
          }
        }
      }
    }
    if (!r) continue;
    const along = v.dot(motion),
      h = along * along - speed2 * (v.length_squared() - r * r);
    if (along < 0 || h <= 0) continue;
    const t = (along - Math.sqrt(h)) / speed2;
    if (t >= 0 && t <= 1 && t < time) {
      time = t;
      normal = motion.mul(t).sub(v).normalized();
    }
  }
  return normal ? make(time, normal) : null;
}

module.exports = {
  Shape2D,
  CircleShape2D,
  RectangleShape2D,
  CapsuleShape2D,
  SegmentShape2D,
  ConvexPolygonShape2D,
  sweep,
};
