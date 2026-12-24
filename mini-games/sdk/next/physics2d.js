'use strict';
const { Vector2, clamp } = require('./math');
const { sweep } = require('./shapes');
const { Geometry2D } = require('./geometry');
const E = 1e-8;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const spin = (w, r) => new Vector2(-w * r.y, w * r.x);
const finite = (n, min, max, name) => {
  if (!Number.isFinite(n) || n < min || n > max) throw RangeError('Invalid ' + name);
  return n;
};
let held = null;
function measure_center(body) {
  return body.to_global(body.center_of_mass ?? Vector2.ZERO);
}
function measure_mass(body) {
  return body?._dynamic2d && !body.freeze && !body.sleeping && body.can_process() ? 1 / body._mass() : 0;
}
function measure_inertia(body, mass) {
  return mass && !body.lock_rotation ? 1 / (body._solver_inertia ?? body.get_inertia()) : 0;
}
function hold(body) {
  let value = held.get(body);
  if (!value) {
    const mass = measure_mass(body);
    value = { center: measure_center(body), mass, inertia: 0 };
    held.set(body, value);
    value.inertia = measure_inertia(body, mass);
  }
  return value;
}
function center(body) {
  return held ? hold(body).center : measure_center(body);
}
function inverse_mass(body) {
  return held && body ? hold(body).mass : measure_mass(body);
}
function inverse_inertia(body) {
  return held && body ? hold(body).inertia : measure_inertia(body, measure_mass(body));
}
function velocity_at(body, point) {
  if (!body) return new Vector2();
  const v = body.linear_velocity ?? body.constant_linear_velocity ?? body.velocity ?? Vector2.ZERO;
  return v.add(spin(body.angular_velocity ?? 0, point.sub(center(body))));
}
function impulse(body, value, point) {
  const m = inverse_mass(body);
  if (!m) return;
  body.linear_velocity = body.linear_velocity.add(value.mul(m));
  body.angular_velocity += cross(point.sub(center(body)), value) * inverse_inertia(body);
}
function effective(a, b, pointA, pointB, normal) {
  const ra = a ? cross(pointA.sub(center(a)), normal) : 0;
  const rb = b ? cross(pointB.sub(center(b)), normal) : 0;
  return inverse_mass(a) + inverse_mass(b) + ra * ra * inverse_inertia(a) + rb * rb * inverse_inertia(b);
}
function pair_impulse(a, b, pa, pb, normal, magnitude) {
  const j = normal.mul(magnitude);
  impulse(a, j, pa);
  impulse(b, j.neg(), pb);
}
function auto_inertia(body) {
  const com = center(body);
  let area = 0,
    moment = 0;
  for (const { shape } of body._shapes()) {
    const vs = shape.vertices.map((p) => p.sub(com));
    let a = 0,
      i = 0;
    if (vs.length > 2 && !shape.radius) {
      for (let j = 0; j < vs.length; j++) {
        const p = vs[j],
          q = vs[(j + 1) % vs.length],
          c = cross(p, q);
        a += c / 2;
        i += (c * (p.dot(p) + p.dot(q) + q.dot(q))) / 12;
      }
      a = Math.abs(a);
      i = Math.abs(i);
    } else if (vs.length === 1 && shape.radius) {
      a = Math.PI * shape.radius ** 2;
      i = a * (shape.radius ** 2 / 2 + vs[0].length_squared());
    } else {
      const s = shape.bounds.size,
        p = shape.bounds.get_center().sub(com);
      a = Math.max(E, s.x * s.y);
      i = a * ((s.x * s.x + s.y * s.y) / 12 + p.length_squared());
    }
    area += a;
    moment += i;
  }
  return Math.max(E, body._mass() * (area > E ? moment / area : 1));
}
function allowed(a, b, joints) {
  return (
    a !== b &&
    !(a._exceptions.has(b) || b._exceptions.has(a)) &&
    (a.collision_mask & b.collision_layer || b.collision_mask & a.collision_layer) &&
    !joints.some(
      (j) =>
        j.disable_collision && ((j.body_a === a && j.body_b === b) || (j.body_b === a && j.body_a === b)),
    )
  );
}
function one_way(part, target, motion, hit) {
  if (
    target.owner.one_way_collision &&
    (motion.dot(target.up) > E ||
      hit.normal.dot(target.up) < 0.75 ||
      hit.depth > target.owner.one_way_collision_margin)
  )
    return false;
  if (
    part.owner.one_way_collision &&
    (motion.dot(part.up) < -E ||
      hit.normal.neg().dot(part.up) < 0.75 ||
      hit.depth > part.owner.one_way_collision_margin)
  )
    return false;
  return true;
}
function support_interval(shape, normal, minimum) {
  let value = minimum ? Infinity : -Infinity;
  for (const v of shape.vertices)
    value = minimum ? Math.min(value, v.dot(normal)) : Math.max(value, v.dot(normal));
  const tangent = new Vector2(-normal.y, normal.x);
  const points = shape.vertices.filter((v) => Math.abs(v.dot(normal) - value) < 1e-5);
  const ts = points.map((p) => p.dot(tangent));
  return {
    plane: value + (minimum ? -shape.radius : shape.radius),
    lo: Math.min(...ts),
    hi: Math.max(...ts),
  };
}
function rounded_contacts(a, b, normal, depth) {
  const x = support_interval(a, normal, true),
    y = support_interval(b, normal, false);
  const low = Math.max(x.lo, y.lo),
    high = Math.min(x.hi, y.hi);
  const plane = (x.plane + y.plane) / 2,
    t = new Vector2(-normal.y, normal.x);
  const mids =
    low <= high
      ? high - low > 0.02
        ? [low, high]
        : [(low + high) / 2]
      : [(Math.max(x.lo, Math.min(x.hi, y.lo)) + Math.max(y.lo, Math.min(y.hi, x.lo))) / 2];
  return mids.map((v) => {
    const point = normal.mul(plane).add(t.mul(v));
    return { pa: point, pb: point, n: normal, depth };
  });
}
function polygon_face(shape, outward) {
  const vertices = Geometry2D.convex_hull(shape.vertices);
  vertices.pop();
  let best = null;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length];
    const edge = b.sub(a);
    if (edge.length_squared() < E * E) continue;
    const tangent = edge.normalized(), normal = tangent.orthogonal();
    const alignment = normal.dot(outward);
    if (!best || alignment > best.alignment) best = { a, b, tangent, normal, alignment };
  }
  return best;
}
function clip_edge(points, axis, limit) {
  if (!points.length) return [];
  if (points.length === 1) return points[0].dot(axis) <= limit + E ? points : [];
  const [a, b] = points, da = a.dot(axis) - limit, db = b.dot(axis) - limit;
  if (da <= E && db <= E) return points;
  if (da > E && db > E) return [];
  const intersection = a.lerp(b, clamp(da / (da - db), 0, 1));
  return da > E ? [intersection, b] : [a, intersection];
}
function manifold(a, b, normal, depth, slop) {
  if (a.radius || b.radius || a.vertices.length < 3 || b.vertices.length < 3)
    return rounded_contacts(a, b, normal, depth);
  const faceA = polygon_face(a, normal.neg()), faceB = polygon_face(b, normal);
  if (!faceA || !faceB) return rounded_contacts(a, b, normal, depth);
  const referenceA = faceA.alignment >= faceB.alignment;
  const reference = referenceA ? faceA : faceB;
  const incident = polygon_face(referenceA ? b : a, reference.normal.neg());
  if (!incident) return rounded_contacts(a, b, normal, depth);
  let points = clip_edge([incident.a, incident.b], reference.tangent.neg(), -reference.a.dot(reference.tangent));
  points = clip_edge(points, reference.tangent, reference.b.dot(reference.tangent));
  const result = [];
  for (const point of points) {
    const separation = point.sub(reference.a).dot(reference.normal);
    if (separation > slop + E) continue;
    const projected = point.sub(reference.normal.mul(separation));
    if (result.some((c) => c.point.distance_squared_to(point) < E * E)) continue;
    result.push({ pa: referenceA ? projected : point, pb: referenceA ? point : projected,
      point, n: referenceA ? reference.normal.neg() : reference.normal, depth: Math.max(0, -separation) });
  }
  return result;
}
function contact_hit(a, b, slop) {
  const bounds = a.bounds.grow(E);
  const direct = sweep({ ...a, bounds }, Vector2.ZERO, b, true);
  if (direct || !slop) return direct;
  const hit = sweep({ ...a, bounds: bounds.grow(slop), radius: a.radius + slop }, Vector2.ZERO, b, true);
  return hit ? { ...hit, depth: Math.max(0, hit.depth - slop) } : null;
}
function position_impulse(body, value, point) {
  const mass = inverse_mass(body);
  if (!mass) return;
  const com = center(body), motion = value.mul(mass);
  const angle = clamp(cross(point.sub(com), value) * inverse_inertia(body), -0.1, 0.1);
  body._travel(motion);
  if (angle) {
    body.rotate(angle);
    body.global_position = body.global_position.add(com.add(motion).sub(center(body)));
  }
}
function normal_pair(first, second) {
  const a = first.a, b = first.b, n = first.n;
  const k11 = effective(a, b, first.pa, first.pb, n), k22 = effective(a, b, second.pa, second.pb, n);
  const ia = inverse_inertia(a), ib = inverse_inertia(b);
  const ra1 = cross(first.pa.sub(center(a)), n), ra2 = cross(second.pa.sub(center(a)), n);
  const rb1 = cross(first.pb.sub(center(b)), n), rb2 = cross(second.pb.sub(center(b)), n);
  const k12 = inverse_mass(a) + inverse_mass(b) + ia * ra1 * ra2 + ib * rb1 * rb2;
  const determinant = k11 * k22 - k12 * k12;
  if (k11 < E || k22 < E || determinant <= 1e-6 * k11 * k22) return false;
  const v1 = velocity_at(a, first.pa).sub(velocity_at(b, first.pb)).dot(n) - first.bounce;
  const v2 = velocity_at(a, second.pa).sub(velocity_at(b, second.pb)).dot(n) - second.bounce;
  const b1 = v1 - k11 * first.normal - k12 * second.normal;
  const b2 = v2 - k12 * first.normal - k22 * second.normal;
  let x1 = (k12 * b2 - k22 * b1) / determinant;
  let x2 = (k12 * b1 - k11 * b2) / determinant;
  if (x1 < 0 || x2 < 0) {
    x1 = 0; x2 = -b2 / k22;
    if (x2 < 0 || k12 * x2 + b1 < -E) {
      x2 = 0; x1 = -b1 / k11;
      if (x1 < 0 || k12 * x1 + b2 < -E) {
        if (b1 < -E || b2 < -E) return false;
        x1 = 0; x2 = 0;
      }
    }
  }
  pair_impulse(a, b, first.pa, first.pb, n, x1 - first.normal);
  pair_impulse(a, b, second.pa, second.pb, n, x2 - second.normal);
  first.normal = x1; second.normal = x2;
  return true;
}

class Dynamics2D {
  constructor(world) {
    this.world = world;
    this.cache = new Map();
    this.ids = new WeakMap();
    this.next_id = 1;
    this.poses = new Map();
    this.joints = new Set();
    this.stats = {
      bodies: 0,
      pairs: 0,
      contacts: 0,
      ccd_events: 0,
      dropped_time: 0,
    };
  }
  id(obj) {
    if (!this.ids.has(obj)) this.ids.set(obj, this.next_id++);
    return this.ids.get(obj);
  }
  pairs(objects, joints, h) {
    const entries = [];
    for (const body of objects) {
      const motion =
        body._dynamic2d && !body.freeze && !body.sleeping ? body.linear_velocity.mul(h) : Vector2.ZERO;
      this.id(body);
      const parts = body._shapes();
      if (parts.length > 16) throw RangeError('At most 16 shapes per physics body');
      for (const part of parts) {
        const r = part.shape.bounds;
        entries.push({
          body,
          part,
          min: r.position.add(motion.minf(0)),
          max: r.end.add(motion.maxf(0)),
        });
      }
    }
    entries.sort((a, b) => a.min.x - b.min.x || this.id(a.body) - this.id(b.body));
    const pairs = [];
    const margin = Math.max(0.01, this.world.contact_slop);
    let scanned = 0;
    for (let i = 0; i < entries.length; i++) {
      const a = entries[i];
      for (let j = i + 1; j < entries.length && entries[j].min.x <= a.max.x + margin; j++) {
        const b = entries[j];
        if (++scanned > this.world.max_pairs * 8) throw RangeError('2D broadphase scan budget exceeded');
        if (
          a.min.y > b.max.y + margin ||
          b.min.y > a.max.y + margin ||
          !((a.body._dynamic2d && !a.body.freeze) || (b.body._dynamic2d && !b.body.freeze)) ||
          !allowed(a.body, b.body, joints)
        )
          continue;
        if (pairs.length >= this.world.max_pairs) throw RangeError('2D broadphase pair budget exceeded');
        pairs.push(this.id(a.body) < this.id(b.body) ? [a, b] : [b, a]);
      }
    }
    this.stats.pairs = Math.max(this.stats.pairs, pairs.length);
    return pairs;
  }
  contacts(objects, joints, touched) {
    const out = [];
    for (const [a, b] of this.pairs(objects, joints, 0)) {
      const hit = contact_hit(a.part.shape, b.part.shape, this.world.contact_slop);
      if (
        !hit ||
        !one_way(
          a.part,
          b.part,
          a.body.linear_velocity?.sub(b.body.linear_velocity ?? Vector2.ZERO) ?? Vector2.ZERO,
          hit,
        )
      )
        continue;
      touched.get(a.body)?.add(b.body);
      touched.get(b.body)?.add(a.body);
      const matA = a.body.physics_material_override, matB = b.body.physics_material_override;
      for (const m of [matA, matB])
        if (m && (!Number.isFinite(m.friction) || m.friction < 0 || !Number.isFinite(m.bounce)))
          throw RangeError('Invalid contact material');
      const friction = Math.sqrt(Math.max(0, matA?.friction ?? 1) * Math.max(0, matB?.friction ?? 1));
      const bounce = clamp((matA?.bounce ?? 0) + (matB?.bounce ?? 0), 0, 1);
      const key = [this.id(a.body), this.id(a.part.owner), this.id(b.body), this.id(b.part.owner)].join(':');
      const previous = this.cache.get(key), used = new Set();
      const scale = previous && this.h ? this.h / previous.h : 1;
      for (const contact of manifold(a.part.shape, b.part.shape, hit.normal, hit.depth, this.world.contact_slop)) {
        if (out.length >= this.world.max_contacts) throw RangeError('2D contact budget exceeded');
        const { pa, pb, n, depth } = contact, tangent = new Vector2(-n.y, n.x);
        const local_a = a.body.to_local(pa), local_b = b.body.to_local(pb);
        const relative = velocity_at(a.body, pa).sub(velocity_at(b.body, pb)), speed = relative.dot(n);
        if (relative.length() > this.world.sleep_linear_threshold * 2 ||
            (inverse_mass(a.body) && b.body.sleeping) ||
            (inverse_mass(b.body) && a.body.sleeping)) {
          if (a.body.sleeping) this.wake_connected(a.body);
          if (b.body.sleeping) this.wake_connected(b.body);
        }
        let normalImpulse = 0, tangentImpulse = 0, selected = -1, distance = Infinity;
        let restitution = speed < -this.world.bounce_threshold ? -bounce * speed : 0;
        const limit = Math.max(0.01, this.world.contact_slop * 4) ** 2;
        if (previous && scale >= 0.5 && scale <= 2) for (let i = 0; i < previous.points.length; i++) {
          const p = previous.points[i];
          if (used.has(i) || p.n.dot(n) < 0.995) continue;
          const da = local_a.distance_squared_to(p.local_a), db = local_b.distance_squared_to(p.local_b);
          if (da > limit || db > limit || da + db >= distance) continue;
          selected = i; distance = da + db;
        }
        if (selected !== -1) {
          used.add(selected);
          const p = previous.points[selected], t = new Vector2(-p.n.y, p.n.x);
          const value = p.n.mul(p.normal).add(t.mul(p.tangent)).mul(scale);
          if (previous.generation === this.generation) restitution = Math.max(restitution, p.bounce);
          normalImpulse = Math.max(0, value.dot(n));
          tangentImpulse = clamp(value.dot(tangent), -friction * normalImpulse, friction * normalImpulse);
        }
        out.push({ a: a.body, b: b.body, pa, pb, point: pa.add(pb).mul(0.5), n, depth, friction,
          bounce: restitution,
          normal: normalImpulse, tangent: tangentImpulse, local_a, local_b, key });
      }
    }
    this.stats.contacts = Math.max(this.stats.contacts, out.length);
    return out;
  }
  remember(contacts, h = this.h) {
    const next = new Map();
    for (const c of contacts) {
      if (!next.has(c.key)) next.set(c.key, { h, generation: this.generation, points: [] });
      next.get(c.key).points.push({ local_a: c.local_a.clone(), local_b: c.local_b.clone(), n: c.n.clone(),
        normal: c.normal, tangent: c.tangent, bounce: c.bounce });
    }
    this.cache = next;
  }
  solve(contacts, joints, h, warm = true) {
    held = new Map();
    try {
      this.solve_velocity(contacts, joints, h, warm);
    } finally {
      held = null;
    }
  }
  solve_velocity(contacts, joints, h, warm) {
    const groups = new Map();
    for (const c of contacts) {
      if (!groups.has(c.key)) groups.set(c.key, []);
      groups.get(c.key).push(c);
      if (warm) {
        const t = new Vector2(-c.n.y, c.n.x);
        impulse(c.a, c.n.mul(c.normal).add(t.mul(c.tangent)), c.pa);
        impulse(c.b, c.n.mul(-c.normal).add(t.mul(-c.tangent)), c.pb);
      }
    }
    for (let i = 0; i < this.world.velocity_iterations; i++) {
      for (const group of groups.values()) {
        const block = group.length === 2 && normal_pair(group[0], group[1]);
        for (const c of group) {
          if (!block) {
            const k = effective(c.a, c.b, c.pa, c.pb, c.n);
            if (k < E) continue;
            const speed = velocity_at(c.a, c.pa).sub(velocity_at(c.b, c.pb)).dot(c.n);
            const old = c.normal;
            c.normal = Math.max(0, old + (c.bounce - speed) / k);
            pair_impulse(c.a, c.b, c.pa, c.pb, c.n, c.normal - old);
          }
          const t = new Vector2(-c.n.y, c.n.x), k = effective(c.a, c.b, c.pa, c.pb, t);
          const old = c.tangent;
          c.tangent = clamp(old - velocity_at(c.a, c.pa).sub(velocity_at(c.b, c.pb)).dot(t) / Math.max(E, k),
            -c.friction * c.normal, c.friction * c.normal);
          pair_impulse(c.a, c.b, c.pa, c.pb, t, c.tangent - old);
        }
      }
      for (const joint of joints) joint._solve_velocity(h);
    }
  }
  advance(bodies, h) {
    for (const b of bodies)
      if (!b.freeze && !b.sleeping) {
        const com = center(b),
          angle = b.lock_rotation ? 0 : b.angular_velocity * h;
        b._travel(b.linear_velocity.mul(h));
        if (angle) {
          b.rotate(angle);
          b.global_position = b.global_position.add(com.add(b.linear_velocity.mul(h)).sub(center(b)));
        }
      }
  }
  move(objects, bodies, joints, h, touched) {
    let remaining = h;
    for (let event = 0; event < this.world.max_ccd_events && remaining > E; event++) {
      let earliest = 1,
        found = null;
      for (const [a, b] of this.pairs(objects, joints, remaining)) {
        if (!(a.body.continuous_cd || b.body.continuous_cd)) continue;
        const av = inverse_mass(a.body) && !a.body.sleeping ? a.body.linear_velocity : Vector2.ZERO;
        const bv = inverse_mass(b.body) && !b.body.sleeping ? b.body.linear_velocity : Vector2.ZERO;
        const motion = av.sub(bv).mul(remaining);
        const hit = sweep(a.part.shape, motion, b.part.shape);
        if (!hit || hit.depth > 0.01 || motion.dot(hit.normal) >= -E || !one_way(a.part, b.part, motion, hit))
          continue;
        const near = hit.time * -motion.dot(hit.normal) <= this.world.contact_slop;
        if (near) {
          const radius = (entry) => Math.max(...entry.part.shape.vertices.map((p) => p.distance_to(center(entry.body)))) + entry.part.shape.radius;
          const turnA = (a.body.angular_velocity ?? 0) * remaining, turnB = (b.body.angular_velocity ?? 0) * remaining;
          const curve = 0.5 * (radius(a) * turnA * turnA + radius(b) * turnB * turnB);
          const points = manifold(a.part.shape, b.part.shape, hit.normal, hit.depth, this.world.contact_slop);
          if (curve <= this.world.contact_slop && points.length && points.every((c) =>
              velocity_at(a.body, c.pa).sub(velocity_at(b.body, c.pb)).dot(c.n) >= -E)) continue;
        }
        if (hit.time < earliest) {
          earliest = hit.time;
          const key = [this.id(a.body), this.id(a.part.owner), this.id(b.body), this.id(b.part.owner)].join(':');
          found = { a: a.body, b: b.body, hit, key, point: hit.point.add(bv.mul(remaining * hit.time)) };
        }
      }
      this.advance(bodies, remaining * earliest);
      if (!found) return;
      this.stats.ccd_events++;
      remaining *= 1 - earliest;
      const cs = this.contacts(objects, joints, touched);
      const hasImpact = cs.some((c) => c.key === found.key);
      if (!hasImpact) {
        const { a, b, hit, point: p } = found;
        const k = effective(a, b, p, p, hit.normal);
        const v = velocity_at(a, p).sub(velocity_at(b, p)).dot(hit.normal);
        if (k > E && v < 0) pair_impulse(a, b, p, p, hit.normal, -v / k);
      }
      if (cs.length) { this.solve(cs, joints, h, false); this.remember(cs, h); }
    }
  }
  pose(body) {
    return [
      body.global_position.x,
      body.global_position.y,
      body.global_rotation,
      body.freeze,
      ...body
        ._shapes()
        .flatMap(({ shape }) => [
          shape.bounds.position.x,
          shape.bounds.position.y,
          shape.bounds.size.x,
          shape.bounds.size.y,
        ]),
    ].join(',');
  }
  wake_connected(body, seen = new Set()) {
    if (!body._dynamic2d || body.freeze || !body.can_process() || seen.has(body)) return;
    const queue = [body]; seen.add(body);
    for (let i = 0; i < queue.length; i++) {
      const b = queue[i];
      if (b.sleeping) b.wake_up();
      for (const other of b._contacts) {
        if (!other._dynamic2d || other.freeze || !other.can_process() || seen.has(other)) continue;
        seen.add(other); queue.push(other);
      }
    }
  }
  sleep_islands(bodies, contacts, elapsed) {
    const active = new Set(bodies.filter((b) => !b.freeze)), neighbors = new Map([...active].map((b) => [b, []]));
    for (const c of contacts) if (active.has(c.a) && active.has(c.b)) {
      neighbors.get(c.a).push(c.b); neighbors.get(c.b).push(c.a);
    }
    const seen = new Set();
    for (const first of active) {
      if (seen.has(first)) continue;
      const island = [first]; seen.add(first);
      for (let i = 0; i < island.length; i++) for (const next of neighbors.get(island[i])) {
        if (!seen.has(next)) { seen.add(next); island.push(next); }
      }
      const quiet = island.every((b) => b.can_sleep && b.linear_velocity.length() < this.world.sleep_linear_threshold &&
        Math.abs(b.angular_velocity) < this.world.sleep_angular_threshold && !b.constant_force.length_squared() &&
        !b.constant_torque && !b._forces.length_squared() && !b._torques);
      const time = quiet ? Math.min(this.world.sleep_time, Math.min(...island.map((b) => b._sleep_time)) + elapsed) : 0;
      for (const b of island) {
        b._sleep_time = time;
        if (time >= this.world.sleep_time) {
          b.sleeping = true; b.linear_velocity = new Vector2(); b.angular_velocity = 0;
        }
      }
    }
  }
  wake_changed(objects, joints, bodies) {
    const next = new Map(objects.map((b) => [b, this.pose(b)]));
    for (const b of bodies)
      if (b.sleeping) {
        const moved = this.poses.has(b) && this.poses.get(b) !== next.get(b);
        const lostSupport = [...b._contacts].some(
          (other) => !next.has(other) || this.poses.get(other) !== next.get(other),
        );
        if (moved || lostSupport || !b.can_sleep) b.wake_up();
      }
    const active = new Set(joints);
    for (const j of this.joints)
      if (!active.has(j)) {
        j.body_a?.wake_up?.();
        j.body_b?.wake_up?.();
      }
    this.joints = active;
    const seen = new Set();
    for (const b of bodies) if (!b.sleeping) this.wake_connected(b, seen);
  }
  step(objects, joints, dt) {
    const w = this.world;
    for (const [key, lo, hi] of [
      ['velocity_iterations', 1, 32],
      ['position_iterations', 1, 16],
      ['max_substeps', 1, 32],
      ['max_ccd_events', 1, 64],
      ['max_bodies', 1, 1024],
      ['max_pairs', 1, 131072],
      ['max_contacts', 1, 16384],
      ['max_joints', 1, 512],
    ]) {
      finite(w[key], lo, hi, key);
      if (!Number.isInteger(w[key])) throw RangeError('Expected integer ' + key);
    }
    finite(w.max_step, 1 / 1000, 1 / 15, 'max_step');
    for (const [name, lo, hi] of [
      ['contact_slop', 0, 1],
      ['max_correction', 0.001, 100],
      ['bounce_threshold', 0, 10000],
      ['sleep_linear_threshold', 0, 100],
      ['sleep_angular_threshold', 0, 10],
      ['sleep_time', 0.01, 60],
    ])
      finite(w[name], lo, hi, name);
    if (!Number.isFinite(w.gravity.x + w.gravity.y)) throw RangeError('Expected finite gravity');
    if (objects.length > w.max_bodies || joints.length > w.max_joints)
      throw RangeError('2D world budget exceeded');
    const bodies = objects.filter((b) => b._dynamic2d && b.can_process());
    this.wake_changed(objects, joints, bodies);
    const touched = new Map(bodies.map((b) => [b, new Set()]));
    const elapsed = Math.min(dt, w.max_step * w.max_substeps),
      steps = Math.max(1, Math.ceil(elapsed / w.max_step)),
      h = elapsed / steps;
    this.stats = {
      bodies: objects.length,
      pairs: 0,
      contacts: 0,
      ccd_events: 0,
      dropped_time: dt - elapsed,
    };
    if (!h) return;
    this.h = h;
    for (const b of bodies) {
      b._mass();
      b._solver_inertia = b.get_inertia();
      if (
        ![
          b.linear_velocity.x,
          b.linear_velocity.y,
          b.angular_velocity,
          b.constant_force.x,
          b.constant_force.y,
          b._forces.x,
          b._forces.y,
          b.constant_torque,
          b._torques,
          b.gravity_scale,
          b.linear_damp,
          b.angular_damp,
        ].every(Number.isFinite)
      )
        throw RangeError('Expected finite rigid body state');
      for (const material of [b.physics_material_override])
        if (
          material &&
          (!Number.isFinite(material.friction) || material.friction < 0 || !Number.isFinite(material.bounce))
        )
          throw RangeError('Expected finite physics material');
    }
    for (let s = 0; s < steps; s++) {
      this.generation = (this.generation ?? 0) + 1;
      for (const b of bodies)
        if (!b.freeze && !b.sleeping && b.can_process()) {
          const acc = w.gravity.mul(b.gravity_scale).add(b.constant_force.add(b._forces).mul(1 / b.mass));
          b.linear_velocity = b.linear_velocity.add(acc.mul(h)).mul(1 / (1 + Math.max(0, b.linear_damp) * h));
          b.angular_velocity = b.lock_rotation
            ? 0
            : (b.angular_velocity + (b.constant_torque + b._torques) * inverse_inertia(b) * h) /
              (1 + Math.max(0, b.angular_damp) * h);
        }
      for (const j of joints) j._prepare(h);
      let contacts = this.contacts(objects, joints, touched);
      this.solve(contacts, joints, h);
      this.remember(contacts, h);
      this.move(objects, bodies, joints, h, touched);
      contacts = this.contacts(objects, joints, touched);
      this.solve(contacts, joints, h, false);
      this.remember(contacts, h);
      for (let iteration = 0; iteration < w.position_iterations; iteration++) {
        for (const c of this.contacts(objects, joints, touched)) {
          const pa = c.a.to_global(c.local_a), pb = c.b.to_global(c.local_b);
          const initial = c.depth - Math.max(0, c.pa.sub(c.pb).dot(c.n));
          const depth = initial - pa.sub(c.pa).sub(pb.sub(c.pb)).dot(c.n);
          const k = effective(c.a, c.b, pa, pb, c.n);
          if (!k || depth <= w.contact_slop) continue;
          const value = c.n.mul(Math.min(w.max_correction, (depth - w.contact_slop) * 0.4) / k);
          position_impulse(c.a, value, pa);
          position_impulse(c.b, value.neg(), pb);
        }
        for (const j of joints) j._solve_position();
      }
    }
    this.sleep_islands(bodies, this.contacts(objects, joints, touched), elapsed);
    for (const b of bodies) {
      b._forces = new Vector2();
      b._torques = 0;
      const contacts = touched.get(b);
      if (b.contact_monitor) {
        for (const n of contacts) if (!b._contacts.has(n)) b.body_entered.emit(n);
        for (const n of b._contacts) if (!contacts.has(n)) b.body_exited.emit(n);
      }
      b._contacts = contacts;
      b._solver_inertia = null;
    }
    this.poses = new Map(objects.filter((b) => b._tree && !b._queued).map((b) => [b, this.pose(b)]));
  }
}
module.exports = {
  Dynamics2D,
  auto_inertia,
  center,
  cross,
  spin,
  inverse_mass,
  inverse_inertia,
  velocity_at,
  impulse,
  effective,
  pair_impulse,
};
