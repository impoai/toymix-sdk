'use strict';
function point(value) {
  const p = value?.global_position ?? value?.position ?? value;
  if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) throw TypeError('Expected a finite 2D point');
  return p;
}
class Targeting2D {
  static in_radius(origin, target, radius) {
    if (!Number.isFinite(radius) || radius < 0) throw RangeError('Invalid radius');
    const a = point(origin), b = point(target);
    return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= radius ** 2;
  }
  static select(origin, targets, radius, predicate = () => true, priority = null) {
    const p = point(origin);
    return targets.map((target, index) => {
      const q = point(target);
      return { target, index, distance: (p.x - q.x) ** 2 + (p.y - q.y) ** 2 };
    }).filter((row) => predicate(row.target) && this.in_radius(p, row.target, radius))
      .map((row) => ({ ...row, rank: priority ? priority(row.target) : row.distance }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index).map((row) => row.target);
  }
  static nearest(origin, targets, radius, predicate = () => true, priority = null) {
    return this.select(origin, targets, radius, predicate, priority)[0] ?? null;
  }
  static segment_hit(from, to, target, radius) {
    if (!Number.isFinite(radius) || radius < 0) throw RangeError('Invalid radius');
    const a = point(from), b = point(to), c = point(target);
    const x = b.x - a.x, y = b.y - a.y;
    const ox = a.x - c.x, oy = a.y - c.y, length = x * x + y * y;
    const outside = ox * ox + oy * oy - radius * radius;
    if (outside <= 0) return 0;
    if (!length) return null;
    const dot = ox * x + oy * y, disc = dot * dot - length * outside;
    if (disc < 0) return null;
    const t = (-dot - Math.sqrt(disc)) / length;
    return t >= 0 && t <= 1 ? t : null;
  }
}
module.exports = { Targeting2D };
