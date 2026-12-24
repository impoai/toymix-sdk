'use strict';
const { Vector3 } = require('./spatial');
const { SphereShape3D, BoxShape3D, CapsuleShape3D, WorldBoundaryShape3D } = require('./shape3d');
const keys = ['x', 'y', 'z'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const unit = (v, fallback = Vector3.RIGHT) => v.length_squared() > 1e-18 ? v.normalized() : fallback.clone();

function describe(shape, transform) {
  const basis = transform.basis, axes = [basis.x, basis.y, basis.z], scales = axes.map(v => v.length());
  if (!transform.is_finite() || scales.some(v => v < 1e-8)) throw RangeError('Invalid collision transform');
  const a = axes.map((v, i) => v.div(scales[i]));
  if (Math.abs(a[0].dot(a[1])) + Math.abs(a[0].dot(a[2])) + Math.abs(a[1].dot(a[2])) > 1e-5)
    throw RangeError('Collision transforms cannot contain shear');
  const c = transform.origin.clone();
  if (shape instanceof WorldBoundaryShape3D) {
    if (!shape.normal.is_finite() || shape.normal.length_squared() < 1e-12 || !Number.isFinite(shape.d)) throw RangeError('Invalid plane');
    const n = unit(basis.inverse().transposed().mul(shape.normal));
    const p = transform.mul(shape.normal.mul(shape.d / shape.normal.length_squared()));
    return { kind: 'plane', c: p, n, d: n.dot(p), radius: Infinity };
  }
  if (shape instanceof BoxShape3D) {
    if (!shape.size.is_finite() || keys.some(k => shape.size[k] <= 0)) throw RangeError('Invalid box size');
    const h = shape.size.mul(new Vector3(...scales)).mul(0.5);
    if (!Number.isFinite(h.length())) throw RangeError('Box dimensions overflow');
    return { kind: 'box', c, axes: a, h, radius: h.length() };
  }
  if (Math.max(...scales) - Math.min(...scales) > 1e-5) throw RangeError('Round shapes need uniform scale');
  if (!(shape.radius > 0) || !Number.isFinite(shape.radius)) throw RangeError('Invalid shape radius');
  const r = shape.radius * scales[0];
  if (!Number.isFinite(r) || r <= 0) throw RangeError('Round dimensions overflow');
  if (shape instanceof SphereShape3D) return { kind: 'round', c, a: c, b: c, r, radius: r };
  if (shape instanceof CapsuleShape3D) {
    if (!Number.isFinite(shape.height) || shape.height < shape.radius * 2) throw RangeError('Invalid capsule height');
    const half = a[1].mul((shape.height * 0.5 - shape.radius) * scales[1]);
    return { kind: 'round', c, a: c.sub(half), b: c.add(half), r, radius: shape.height * 0.5 * scales[1] };
  }
  throw TypeError('Unsupported Shape3D');
}
function shifted(s, motion) {
  const result = { ...s, c: s.c.add(motion) };
  if (s.kind === 'round') { result.a = s.a.add(motion); result.b = s.b.add(motion); }
  if (s.kind === 'plane') result.d = s.d + s.n.dot(motion);
  return result;
}
function local(box, p) {
  const v = p.sub(box.c);
  return new Vector3(...box.axes.map(a => a.dot(v)));
}
function world(box, p) {
  return box.c.add(box.axes[0].mul(p.x)).add(box.axes[1].mul(p.y)).add(box.axes[2].mul(p.z));
}
function support(s, n) {
  if (s.kind === 'round') return (s.a.dot(n) > s.b.dot(n) ? s.a : s.b).add(unit(n).mul(s.r));
  let p = s.c.clone();
  for (let i = 0; i < 3; i++) p = p.add(s.axes[i].mul(s.h[keys[i]] * (n.dot(s.axes[i]) >= 0 ? 1 : -1)));
  return p;
}
function corners(box) {
  return Array.from({ length: 8 }, (_, i) => world(box, new Vector3(...keys.map((k, j) => box.h[k] * (i & (1 << j) ? 1 : -1)))));
}
function segments(a, b, c, d) {
  const u = b.sub(a), v = d.sub(c), w = a.sub(c);
  const uu = u.dot(u), vv = v.dot(v), uv = u.dot(v), uw = u.dot(w), vw = v.dot(w);
  if (uu < 1e-16) return [a.clone(), c.add(v.mul(vv < 1e-16 ? 0 : clamp(vw / vv, 0, 1)))];
  if (vv < 1e-16) return [a.add(u.mul(clamp(-uw / uu, 0, 1))), c.clone()];
  let s = uu < 1e-16 ? 0 : clamp((uv * vw - vv * uw) / (uu * vv - uv * uv || 1e-16), 0, 1);
  let t = vv < 1e-16 ? 0 : (uv * s + vw) / vv;
  if (t < 0) { t = 0; s = uu < 1e-16 ? 0 : clamp(-uw / uu, 0, 1); }
  else if (t > 1) { t = 1; s = uu < 1e-16 ? 0 : clamp((uv - uw) / uu, 0, 1); }
  return [a.add(u.mul(s)), c.add(v.mul(t))];
}
function segmentBox(round, box) {
  const a = local(box, round.a), b = local(box, round.b), delta = b.sub(a), breaks = [0, 1];
  for (const k of keys) if (Math.abs(delta[k]) > 1e-14)
    for (const sign of [-1, 1]) {
      const t = (sign * box.h[k] - a[k]) / delta[k];
      if (t > 0 && t < 1) breaks.push(t);
    }
  breaks.sort((x, y) => x - y);
  let best = null;
  const sample = t => {
    const p = a.add(delta.mul(t)), q = p.clamp(box.h.neg(), box.h), distance = p.distance_squared_to(q);
    if (!best || distance < best.distance) best = { p, q, distance };
  };
  for (let i = 0; i < breaks.length - 1; i++) {
    const lo = breaks[i], hi = breaks[i + 1], mid = a.add(delta.mul((lo + hi) * 0.5));
    let numerator = 0, denominator = 0;
    for (const k of keys) if (Math.abs(mid[k]) > box.h[k]) {
      numerator += delta[k] * (a[k] - Math.sign(mid[k]) * box.h[k]);
      denominator += delta[k] * delta[k];
    }
    sample(lo); sample(hi);
    if (denominator > 0) sample(clamp(-numerator / denominator, lo, hi));
  }
  let n, separation;
  if (best.distance > 1e-18) {
    n = unit(world(box, best.q).sub(world(box, best.p)));
    separation = Math.sqrt(best.distance) - round.r;
  } else {
    const axes = box.axes.slice(), segment = round.b.sub(round.a), delta = box.c.sub(round.c);
    for (const axis of box.axes) if (segment.cross(axis).length_squared() > 1e-12) axes.push(unit(segment.cross(axis)));
    separation = -Infinity;
    for (const axis of axes) {
      let radius = 0;
      for (let i = 0; i < 3; i++) radius += Math.abs(axis.dot(box.axes[i])) * box.h[keys[i]];
      const gap = Math.abs(delta.dot(axis)) - radius - Math.abs(segment.dot(axis)) * 0.5 - round.r;
      if (gap > separation) { separation = gap; n = axis.mul(delta.dot(axis) < 0 ? -1 : 1); }
    }
    const surface = support(round, n);
    return { n, separation, points: [surface.add(n.mul(separation * 0.5))] };
  }
  return { n, separation, points: [world(box, best.q)] };
}
function boxBox(a, b) {
  const delta = b.c.sub(a.c), axes = [...a.axes, ...b.axes];
  for (const x of a.axes) for (const y of b.axes) if (x.cross(y).length_squared() > 1e-12) axes.push(unit(x.cross(y)));
  let n = Vector3.RIGHT, separation = -Infinity;
  for (const axis of axes) {
    let ra = 0, rb = 0;
    for (let i = 0; i < 3; i++) { ra += a.h[keys[i]] * Math.abs(axis.dot(a.axes[i])); rb += b.h[keys[i]] * Math.abs(axis.dot(b.axes[i])); }
    const gap = Math.abs(delta.dot(axis)) - ra - rb;
    if (gap > separation) { separation = gap; n = axis.mul(delta.dot(axis) < 0 ? -1 : 1); }
  }
  const points = [];
  if (separation <= 0.01) {
    for (const [source, target, dir] of [[a, b, n], [b, a, n.neg()]]) {
      const furthest = support(source, dir).dot(dir);
      for (const p of corners(source)) {
        const q = local(target, p);
        if (furthest - p.dot(dir) < 0.01 && keys.every(k => Math.abs(q[k]) <= target.h[k] + 0.01))
          points.push(p.add(dir.mul(separation * 0.5)));
      }
    }
  }
  if (!points.length) points.push(support(a, n).add(support(b, n.neg())).mul(0.5));
  const unique = points.filter((p, i) => points.findIndex(q => p.distance_squared_to(q) < 1e-8) === i);
  return { n, separation, points: unique.slice(0, 8) };
}
function againstPlane(a, b) {
  const p = support(a, b.n.neg()), separation = p.dot(b.n) - b.d;
  let points = [p.sub(b.n.mul(separation * 0.5))];
  if (a.kind === 'box') points = corners(a).filter(v => v.dot(b.n) - b.d <= separation + 0.005);
  if (a.kind === 'round' && Math.abs(a.a.dot(b.n) - a.b.dot(b.n)) < 0.001 && a.a.distance_squared_to(a.b) > 1e-8)
    points = [a.a, a.b].map(v => v.sub(b.n.mul(a.r)));
  return { n: b.n.neg(), separation, points };
}
function contact(a, b) {
  if (a.kind === 'plane' && b.kind === 'plane') return null;
  if (b.kind === 'plane') return againstPlane(a, b);
  if (a.kind === 'plane') { const c = againstPlane(b, a); c.n = c.n.neg(); return c; }
  if (a.kind === 'box' && b.kind === 'box') return boxBox(a, b);
  if (a.kind === 'round' && b.kind === 'box') return segmentBox(a, b);
  if (a.kind === 'box' && b.kind === 'round') { const c = segmentBox(b, a); c.n = c.n.neg(); return c; }
  const [p, q] = segments(a.a, a.b, b.a, b.b), delta = q.sub(p), n = unit(delta, unit(b.c.sub(a.c)));
  return { n, separation: delta.length() - a.r - b.r, points: [p.add(n.mul(a.r)).add(q.sub(n.mul(b.r))).mul(0.5)] };
}
function sweep(a, motion, b, margin = 0.001, iterations = 32) {
  let t = 0;
  for (let i = 0; i < iterations; i++) {
    const c = contact(shifted(a, motion.mul(t)), b);
    if (!c) return null;
    const closing = motion.dot(c.n);
    if (c.separation <= margin + 1e-7) {
      if (t === 0 && c.separation >= -margin && closing <= 1e-10) return null;
      return { ...c, fraction: t, exhausted: false };
    }
    if (closing <= 1e-12) return null;
    t += Math.max(1e-9, (c.separation - margin) / closing);
    if (t > 1) return null;
  }
  const c = contact(shifted(a, motion.mul(t)), b);
  return { ...c, fraction: Math.min(1, t), exhausted: true };
}
function raySphere(from, motion, c, r) {
  const p = from.sub(c), a = motion.dot(motion), b = p.dot(motion), d = p.dot(p) - r * r;
  if (d <= 0) return { fraction: 0, normal: unit(motion.neg()) };
  const disc = b * b - a * d;
  if (a < 1e-18 || disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / a;
  return t >= 0 && t <= 1 ? { fraction: t, normal: unit(from.add(motion.mul(t)).sub(c)) } : null;
}
function ray(from, motion, s) {
  if (s.kind === 'plane') {
    const d = from.dot(s.n) - s.d, v = motion.dot(s.n);
    if (Math.abs(v) < 1e-12) return null;
    const fraction = -d / v;
    return fraction >= 0 && fraction <= 1 ? { fraction, normal: s.n.mul(v < 0 ? 1 : -1) } : null;
  }
  if (s.kind === 'box') {
    const p = local(s, from), v = new Vector3(...s.axes.map(a => a.dot(motion)));
    let lo = 0, hi = 1, normal = unit(motion.neg());
    for (let i = 0; i < 3; i++) {
      const k = keys[i];
      if (Math.abs(v[k]) < 1e-14) { if (Math.abs(p[k]) > s.h[k]) return null; continue; }
      const a = (-s.h[k] - p[k]) / v[k], b = (s.h[k] - p[k]) / v[k];
      if (Math.min(a, b) > lo) { lo = Math.min(a, b); normal = s.axes[i].mul(v[k] > 0 ? -1 : 1); }
      hi = Math.min(hi, Math.max(a, b));
      if (lo > hi) return null;
    }
    return { fraction: lo, normal };
  }
  const axis = s.b.sub(s.a), length = axis.length();
  if (length < 1e-12) return raySphere(from, motion, s.a, s.r);
  const up = axis.div(length), p = from.sub(s.a), v = motion.slide(up), q = p.slide(up);
  const hits = [raySphere(from, motion, s.a, s.r), raySphere(from, motion, s.b, s.r)].filter(Boolean);
  const a = v.dot(v), b = q.dot(v), c = q.dot(q) - s.r * s.r, disc = b * b - a * c;
  if (q.length_squared() <= s.r * s.r && p.dot(up) >= 0 && p.dot(up) <= length)
    hits.push({ fraction: 0, normal: unit(motion.neg()) });
  if (a > 1e-16 && disc >= 0) for (const t of [(-b - Math.sqrt(disc)) / a, (-b + Math.sqrt(disc)) / a]) {
    const height = p.add(motion.mul(t)).dot(up);
    if (t >= 0 && t <= 1 && height >= 0 && height <= length)
      hits.push({ fraction: t, normal: unit(q.add(v.mul(t))) });
  }
  return hits.sort((a, b) => a.fraction - b.fraction)[0] ?? null;
}
module.exports = { describe, shifted, contact, sweep, ray, support };
