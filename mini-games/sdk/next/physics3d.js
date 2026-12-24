'use strict';
const { Vector3, Transform3D } = require('./spatial');
const { Node } = require('./tree');
const { CollisionObject3D, PhysicsBody3D, RigidBody3D, Area3D, KinematicCollision3D } = require('./body3d');
const { Joint3D } = require('./joint3d');
const { describe, contact, sweep, ray, shifted } = require('./collision3d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dynamic = b => b instanceof RigidBody3D && !b.freeze;
const live = b => !b._freed && !b._queued;
function bounded(v, lo, hi, name) {
  if (!Number.isFinite(v) || v < lo || v > hi) throw RangeError('Invalid ' + name);
  return v;
}
function vector(v) {
  if (!(v instanceof Vector3) || !v.is_finite()) throw RangeError('Expected finite Vector3');
}
function mask(v) {
  if (!Number.isInteger(v) || v < 0 || v > 0xffffffff) throw RangeError('Expected uint32 collision mask');
}
function filters(a, b) {
  return !!(a.collision_mask & b.collision_layer) && !!(b.collision_mask & a.collision_layer)
    && !a._exceptions.has(b) && !b._exceptions.has(a);
}
function near(a, b, margin = 0.01) {
  return a.kind === 'plane' || b.kind === 'plane' || a.c.distance_squared_to(b.c) <= (a.radius + b.radius + margin) ** 2;
}
function material(body) {
  const m = body.physics_material_override;
  return { friction: clamp(Number.isFinite(m?.friction) ? m.friction : 0.7, 0, 8), bounce: clamp(Number.isFinite(m?.bounce) ? m.bounce : 0, 0, 1) };
}
function responseMass(b, point, axis) {
  if (!b?._inverseMass) return 0;
  const r = point.sub(b.global_position);
  return b._inverseMass() + b._inverseInertia(r.cross(axis)).cross(r).dot(axis);
}
class PhysicsRayQueryParameters3D {
  constructor() {
    this.from = new Vector3(); this.to = new Vector3(); this.collision_mask = 0xffffffff;
    this.exclude = []; this.collide_with_bodies = true; this.collide_with_areas = false;
    this.hit_from_inside = false;
  }
  static create(from, to, collision_mask = 0xffffffff, exclude = []) {
    const q = new PhysicsRayQueryParameters3D();
    q.from = from.clone(); q.to = to.clone(); q.collision_mask = collision_mask; q.exclude = exclude.slice();
    return q;
  }
}
class PhysicsShapeQueryParameters3D {
  constructor() {
    this.shape = null; this.transform = new Transform3D(); this.motion = new Vector3();
    this.margin = 0.001; this.collision_mask = 0xffffffff; this.exclude = [];
    this.collide_with_bodies = true; this.collide_with_areas = false;
  }
}
class PhysicsDirectSpaceState3D {
  constructor(world) { this.world = world; }
  _targets(query) {
    this.world._assert(); mask(query.collision_mask);
    const exclude = new Set(query.exclude ?? []), result = [];
    for (const body of this.world.bodies) {
      if (!live(body) || exclude.has(body) || !(body.collision_layer & query.collision_mask)) continue;
      if (body instanceof Area3D ? !query.collide_with_areas : query.collide_with_bodies === false) continue;
      for (const s of body._shapes()) result.push({ body, ...s });
      if (result.length > this.world.max_shapes) throw RangeError('Physics query shape budget exceeded');
    }
    return result;
  }
  intersect_ray(query) {
    vector(query.from); vector(query.to);
    const motion = query.to.sub(query.from);
    let best = null;
    for (const s of this._targets(query)) {
      const hit = ray(query.from, motion, s.descriptor);
      if (!hit || (hit.fraction === 0 && !query.hit_from_inside)) continue;
      if (!best || hit.fraction < best.fraction) best = {
        position: query.from.add(motion.mul(hit.fraction)), normal: hit.fraction === 0 ? new Vector3() : hit.normal,
        collider: s.body, shape: s.index, fraction: hit.fraction,
      };
    }
    return best ?? {};
  }
  intersect_shape(query, max_results = 32) {
    bounded(max_results, 1, 256, 'result limit'); bounded(query.margin, 0, 1, 'query margin');
    const shape = describe(query.shape, query.transform), result = [];
    for (const s of this._targets(query)) {
      if (!near(shape, s.descriptor, query.margin)) continue;
      const c = contact(shape, s.descriptor);
      if (c && c.separation <= query.margin) {
        result.push({ collider: s.body, shape: s.index, normal: c.n.neg(), position: c.points[0], depth: Math.max(0, -c.separation) });
        if (result.length >= max_results) break;
      }
    }
    return result;
  }
  _cast(query) {
    vector(query.motion); bounded(query.margin, 0, 1, 'query margin');
    const shape = describe(query.shape, query.transform);
    if (shape.kind === 'plane') throw RangeError('Cannot sweep an infinite plane');
    let best = null;
    for (const s of this._targets(query)) {
      const hit = sweep(shape, query.motion, s.descriptor, query.margin);
      if (hit && (!best || hit.fraction < best.fraction)) best = { ...hit, collider: s.body, shape: s.index };
    }
    return best;
  }
  cast_motion(query) {
    const hit = this._cast(query);
    return hit ? [Math.max(0, hit.fraction - 1e-6), hit.fraction] : [1, 1];
  }
  get_rest_info(query) {
    const hit = this.intersect_shape(query, 1)[0];
    return hit ? { ...hit, point: hit.position, linear_velocity: hit.collider._velocityAt?.(hit.position) ?? new Vector3() } : {};
  }
}
class PhysicsWorld3D extends Node {
  constructor(options = {}) {
    super();
    this.gravity = (options.gravity ?? new Vector3(0, -9.8, 0)).clone();
    this.fixed_delta = bounded(options.fixed_delta ?? 1 / 60, 1 / 240, 1 / 20, 'fixed delta');
    this.max_substeps = bounded(options.max_substeps ?? 8, 1, 16, 'substeps') | 0;
    this.solver_iterations = bounded(options.solver_iterations ?? 12, 1, 32, 'iterations') | 0;
    this.position_iterations = bounded(options.position_iterations ?? 4, 1, 8, 'position iterations') | 0;
    this.max_bodies = bounded(options.max_bodies ?? 128, 1, 512, 'body budget') | 0;
    this.max_shapes = bounded(options.max_shapes ?? 512, 1, 2048, 'shape budget') | 0;
    this.max_pairs = bounded(options.max_pairs ?? 32768, 1, 131072, 'pair budget') | 0;
    this.max_contacts = bounded(options.max_contacts ?? 4096, 1, 16384, 'contact budget') | 0;
    this.max_joints = bounded(options.max_joints ?? 128, 1, 512, 'joint budget') | 0;
    this.sleep_linear_threshold = 0.08; this.sleep_angular_threshold = 0.1; this.sleep_time = 0.6;
    this.auto_step = false; this.bodies = new Set(); this.joints = new Set();
    this.direct_space_state = new PhysicsDirectSpaceState3D(this);
    this.stats = { steps: 0, dropped_time: 0, pairs: 0, contacts: 0, ccd_clamps: 0 };
    this._accumulator = 0; this._disposed = false; this._stepping = false;
    this._ids = new Map(); this._nextID = 1; this._cache = new Map(); this._poses = new Map();
  }
  _assert() { if (this._disposed) throw Error('PhysicsWorld3D is disposed'); }
  _validateBudgets() {
    for (const [name, lo, hi] of [['fixed_delta', 1 / 240, 1 / 20], ['max_substeps', 1, 16],
      ['solver_iterations', 1, 32], ['position_iterations', 1, 8], ['max_bodies', 1, 512],
      ['max_shapes', 1, 2048], ['max_pairs', 1, 131072], ['max_contacts', 1, 16384], ['max_joints', 1, 512]]) {
      bounded(this[name], lo, hi, name);
      if (name !== 'fixed_delta' && !Number.isInteger(this[name])) throw RangeError('Expected integer ' + name);
    }
    bounded(this.sleep_linear_threshold, 0, 10, 'sleep linear threshold');
    bounded(this.sleep_angular_threshold, 0, 10, 'sleep angular threshold');
    bounded(this.sleep_time, 0.05, 60, 'sleep time');
  }
  _physics_process(delta) { if (this.auto_step) this.step(delta); }
  _internal_exit() { this.clear(); }
  add_body(body) {
    this._assert(); this._validateBudgets();
    if (!(body instanceof CollisionObject3D) || !live(body)) throw TypeError('Expected a live CollisionObject3D');
    if (body.world && body.world !== this) throw Error('Body belongs to another world');
    if (this.bodies.has(body)) return body;
    if (this.bodies.size >= this.max_bodies) throw RangeError('Physics body budget exceeded');
    const count = [...this.bodies, body].reduce((n, b) => n + b._shapes().length, 0);
    if (count > this.max_shapes) throw RangeError('Physics shape budget exceeded');
    mask(body.collision_layer); mask(body.collision_mask);
    if (body instanceof RigidBody3D) body._updateInertia(body._shapes());
    this.bodies.add(body); this._ids.set(body, this._nextID++); body.world = this;
    this._wakeAll(); return body;
  }
  _wakeAll() { for (const b of this.bodies) b.wake_up?.(); }
  remove_body(body) {
    if (!this.bodies.delete(body)) return false;
    body.world = null; this._ids.delete(body); this._poses.delete(body); this._cache.clear();
    for (const joint of [...this.joints]) if (joint.body_a === body || joint.body_b === body) this.remove_joint(joint);
    for (const b of this.bodies) {
      b._exceptions.delete(body);
      if (b instanceof Area3D && b._overlaps.delete(body)) (body instanceof Area3D ? b.area_exited : b.body_exited).emit(body);
      if (b instanceof RigidBody3D && b._contacts.delete(body) && b.contact_monitor) b.body_exited.emit(body);
    }
    if (body instanceof Area3D) { const previous = [...body._overlaps]; body._overlaps.clear(); for (const b of previous) (b instanceof Area3D ? body.area_exited : body.body_exited).emit(b); }
    if (body instanceof RigidBody3D) body._contacts.clear();
    body._exceptions.clear();
    this._wakeAll(); return true;
  }
  add_joint(joint) {
    this._assert(); this._validateBudgets();
    if (!(joint instanceof Joint3D) || !live(joint)) throw TypeError('Expected live Joint3D');
    if (joint.world && joint.world !== this) throw Error('Joint belongs to another world');
    joint._validate();
    if (!this.bodies.has(joint.body_a) || (joint.body_b && !this.bodies.has(joint.body_b))) throw Error('Add joint bodies first');
    if (!this.joints.has(joint) && this.joints.size >= this.max_joints) throw RangeError('Physics joint budget exceeded');
    this.joints.add(joint); joint.world = this; joint._wake(); return joint;
  }
  remove_joint(joint) {
    if (!this.joints.delete(joint)) return false;
    joint.world = null; joint._wake(); return true;
  }
  clear() {
    for (const j of [...this.joints]) this.remove_joint(j);
    for (const b of [...this.bodies]) this.remove_body(b);
    this._cache.clear(); this._poses.clear(); this._ids.clear(); this._accumulator = 0;
  }
  dispose() { this.clear(); this._disposed = true; this.auto_step = false; }
  free() { this.dispose(); super.free(); }
  get_world_3d() { return this; }
  _blocked(a, b) {
    if (!filters(a, b)) return true;
    for (const j of this.joints) if (j.enabled && j.exclude_nodes_from_collision &&
      ((j.body_a === a && j.body_b === b) || (j.body_a === b && j.body_b === a))) return true;
    return false;
  }
  _entries() {
    const entries = [];
    for (const body of [...this.bodies]) {
      if (!live(body)) { this.remove_body(body); continue; }
      mask(body.collision_layer); mask(body.collision_mask);
      const shapes = body._shapes();
      if (body instanceof RigidBody3D) body._updateInertia(shapes);
      for (const s of shapes) entries.push({ body, ...s });
      if (entries.length > this.max_shapes) throw RangeError('Physics shape budget exceeded');
    }
    return entries;
  }
  _move(body, motion, test_only, margin) {
    this._assert(); bounded(margin, 0, 1, 'safe margin');
    const saved = body.global_transform;
    let correction = new Vector3(), best = null, used = 0;
    try {
      for (let recovery = 0; recovery < 4; recovery++) {
        let adjusted = false;
        const targets = this._entries();
        for (const a of body._shapes()) for (const b of targets) {
          if (b.body === body || b.body instanceof Area3D || this._blocked(body, b.body)) continue;
          if (++used > this.max_pairs) throw RangeError('Motion query budget exceeded');
          if (!near(a.descriptor, b.descriptor, margin)) continue;
          const c = contact(a.descriptor, b.descriptor);
          if (c && c.separation < -margin) {
            const push = c.n.mul(c.separation - margin);
            body.global_position = body.global_position.add(push); correction = correction.add(push); adjusted = true;
            best = new KinematicCollision3D(b.body, c.n.neg(), c.points[0], correction, motion, -c.separation, b.index, a.index);
          }
        }
        if (!adjusted) break;
      }
      let hit = null;
      const targets = this._entries();
      for (const a of body._shapes()) for (const b of targets) {
        if (b.body === body || b.body instanceof Area3D || this._blocked(body, b.body)) continue;
        if (++used > this.max_pairs) throw RangeError('Motion query budget exceeded');
        const c = sweep(a.descriptor, motion, b.descriptor, margin);
        if (c && (!hit || c.fraction < hit.fraction)) hit = { ...c, target: b, source: a };
      }
      const fraction = hit ? Math.max(0, hit.fraction - 1e-7) : 1;
      const travel = motion.mul(fraction);
      body.global_position = body.global_position.add(travel);
      if (hit) best = new KinematicCollision3D(hit.target.body, hit.n.neg(), hit.points[0], correction.add(travel), motion.sub(travel), Math.max(0, -hit.separation), hit.target.index, hit.source.index);
      else if (best) { best.travel = correction.add(travel); best.remainder = new Vector3(); }
      return best;
    } finally { if (test_only) body.global_transform = saved; }
  }
  step(delta) {
    this._assert(); this._validateBudgets(); bounded(delta, 0, 3600, 'frame delta'); vector(this.gravity);
    if (this._stepping) throw Error('Physics step cannot reenter');
    if (delta === 0) return 0;
    this._stepping = true;
    try {
      const limit = this.fixed_delta * this.max_substeps;
      const total = this._accumulator + delta;
      this._accumulator = Math.min(total, limit); this.stats.dropped_time += Math.max(0, total - limit);
      let steps = 0;
      while (this._accumulator + 1e-10 >= this.fixed_delta && steps < this.max_substeps) {
        this._tick(this.fixed_delta); this._accumulator = Math.max(0, this._accumulator - this.fixed_delta); steps++;
      }
      if (steps) for (const body of this.bodies) if (body instanceof RigidBody3D) { body._force = new Vector3(); body._torque = new Vector3(); }
      return steps;
    } finally { this._stepping = false; }
  }
  _tick(dt) {
    let entries = this._entries();
    for (const body of this.bodies) {
      const pose = this._poses.get(body), current = body.global_transform;
      if (pose && !current.is_equal_approx(pose)) this._wakeAll();
      if (!(body instanceof RigidBody3D)) continue;
      vector(body._linear); vector(body._angular); vector(body.constant_force); vector(body.constant_torque);
      if (body.sleeping && (body._linear.length_squared() > 0 || body._angular.length_squared() > 0 || body.constant_force.length_squared() > 0 || body.constant_torque.length_squared() > 0)) body.wake_up();
      if (!dynamic(body) || body.sleeping) continue;
      bounded(body.gravity_scale, -100, 100, 'gravity scale'); bounded(body.linear_damp, 0, 1000, 'linear damping'); bounded(body.angular_damp, 0, 1000, 'angular damping');
      body._linear = body._linear.add(this.gravity.mul(body.gravity_scale).add(body._force.add(body.constant_force).mul(1 / body.mass)).mul(dt)).mul(1 / (1 + body.linear_damp * dt));
      body._angular = body._angular.add(body._inverseInertia(body._torque.add(body.constant_torque)).mul(dt)).mul(1 / (1 + body.angular_damp * dt));
      if (body.lock_rotation) body._angular = new Vector3();
    }
    for (const body of this.bodies) {
      if (!dynamic(body) || body.sleeping) continue;
      const motion = body._linear.mul(dt);
      let fraction = 1, hit = null;
      if (body.continuous_cd && motion.length_squared() > 1e-12) {
        let checks = 0;
        for (const a of entries.filter(e => e.body === body)) for (const b of entries) {
          if (b.body === body || b.body instanceof Area3D || this._blocked(body, b.body)) continue;
          if (++checks > this.max_pairs) throw RangeError('CCD pair budget exceeded');
          const relative = motion.sub(dynamic(b.body) && !b.body.sleeping ? b.body._linear.mul(dt) : Vector3.ZERO);
          const c = sweep(a.descriptor, relative, b.descriptor, 0.001);
          if (c && c.fraction < fraction) { fraction = c.fraction; hit = { ...c, body: b.body }; }
        }
      }
      body.global_position = body.global_position.add(motion.mul(fraction));
      if (hit) {
        this.stats.ccd_clamps++;
        hit.body.wake_up?.();
        const point = hit.points[0], velocity = hit.body._velocityAt(point).sub(body._velocityAt(point)).dot(hit.n);
        const mass = responseMass(body, point, hit.n) + responseMass(hit.body, point, hit.n);
        if (velocity < 0 && mass > 0) {
          const impulse = hit.n.mul(-velocity * (1 + Math.max(material(body).bounce, material(hit.body).bounce)) / mass);
          body._impulse(impulse.neg(), point); hit.body._impulse(impulse, point);
        }
      }
      const speed = body._angular.length();
      if (speed > 1e-10 && !body.lock_rotation) {
        const transform = body.global_transform;
        transform.basis = transform.basis.rotated(body._angular.div(speed), speed * dt);
        body.global_transform = transform;
      }
    }
    entries = this._entries();
    const pairs = [], constraints = [], overlaps = new Map(), contacts = new Map();
    for (const b of this.bodies) { if (b instanceof Area3D) overlaps.set(b, new Set()); if (b instanceof RigidBody3D) contacts.set(b, new Set()); }
    let checks = 0;
    for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i], b = entries[j], ba = a.body, bb = b.body;
      if (ba === bb) continue;
      if (++checks > this.max_pairs) throw RangeError('Physics pair budget exceeded');
      if (!near(a.descriptor, b.descriptor)) continue;
      if (ba instanceof Area3D || bb instanceof Area3D) {
        if (ba._exceptions.has(bb) || bb._exceptions.has(ba)) continue;
        const c = contact(a.descriptor, b.descriptor);
        if (!c || c.separation > 0) continue;
        for (const [area, other] of [[ba, bb], [bb, ba]]) if (area instanceof Area3D && area.monitoring &&
          (area.collision_mask & other.collision_layer) && (!(other instanceof Area3D) || other.monitorable)) overlaps.get(area).add(other);
        continue;
      }
      if ((!dynamic(ba) && !dynamic(bb)) || this._blocked(ba, bb)) continue;
      const c = contact(a.descriptor, b.descriptor);
      if (!c || c.separation > 0.003) continue;
      contacts.get(ba)?.add(bb); contacts.get(bb)?.add(ba);
      const activeA = dynamic(ba) && !ba.sleeping, activeB = dynamic(bb) && !bb.sleeping;
      if (!activeA && !activeB) continue;
      if (activeA && dynamic(bb) && bb.sleeping) bb.wake_up();
      if (activeB && dynamic(ba) && ba.sleeping) ba.wake_up();
      const key = this._ids.get(ba) + ':' + a.index + '/' + this._ids.get(bb) + ':' + b.index;
      pairs.push({ a, b, c, key, originA: ba.global_position, originB: bb.global_position });
      const old = this._cache.get(key) ?? [], ma = material(ba), mb = material(bb);
      for (const point of c.points) {
        const previous = old.find(v => v.point.distance_squared_to(point) < 0.01 && v.n.dot(c.n) > 0.95);
        const normalSpeed = bb._velocityAt(point).sub(ba._velocityAt(point)).dot(c.n);
        constraints.push({ a: ba, b: bb, point, n: c.n, impulse: previous ? previous.impulse * 0.8 : 0,
          tangent: previous ? previous.tangent.mul(0.8) : new Vector3(), friction: Math.sqrt(ma.friction * mb.friction),
          bounce: normalSpeed < -0.8 ? -Math.max(ma.bounce, mb.bounce) * normalSpeed : 0, key });
        if (constraints.length > this.max_contacts) throw RangeError('Physics contact budget exceeded');
      }
    }
    for (const c of constraints) {
      const impulse = c.n.mul(c.impulse).add(c.tangent);
      c.a._impulse(impulse.neg(), c.point); c.b._impulse(impulse, c.point);
    }
    const joints = [...this.joints].filter(j => j.enabled && live(j));
    for (const j of joints) {
      j._begin();
      if (j.motor_enabled || (dynamic(j.body_a) && !j.body_a.sleeping) || (dynamic(j.body_b) && !j.body_b.sleeping)) {
        if (j.body_a.sleeping) j.body_a.wake_up(); if (j.body_b?.sleeping) j.body_b.wake_up();
      }
    }
    for (let i = 0; i < this.solver_iterations; i++) {
      for (const c of constraints) {
        const mass = responseMass(c.a, c.point, c.n) + responseMass(c.b, c.point, c.n);
        if (mass < 1e-12) continue;
        const speed = c.b._velocityAt(c.point).sub(c.a._velocityAt(c.point)).dot(c.n);
        const impulse = Math.max(0, c.impulse + (c.bounce - speed) / mass), change = c.n.mul(impulse - c.impulse);
        c.impulse = impulse; c.a._impulse(change.neg(), c.point); c.b._impulse(change, c.point);
        const relative = c.b._velocityAt(c.point).sub(c.a._velocityAt(c.point));
        const tangent = relative.slide(c.n), length = tangent.length();
        if (length < 1e-10) continue;
        const axis = tangent.div(length), tangentMass = responseMass(c.a, c.point, axis) + responseMass(c.b, c.point, axis);
        if (tangentMass < 1e-12) continue;
        const next = c.tangent.sub(axis.mul(length / tangentMass)).limit_length(c.friction * c.impulse);
        const friction = next.sub(c.tangent); c.tangent = next;
        c.a._impulse(friction.neg(), c.point); c.b._impulse(friction, c.point);
      }
      for (const j of joints) if (!(j.body_a.sleeping && (!j.body_b || j.body_b.sleeping))) j._solve(dt);
    }
    for (let i = 0; i < this.position_iterations; i++) for (const pair of pairs) {
      const a = pair.a.body, b = pair.b.body;
      const sa = shifted(pair.a.descriptor, a.global_position.sub(pair.originA)), sb = shifted(pair.b.descriptor, b.global_position.sub(pair.originB));
      const c = contact(sa, sb), mass = a._inverseMass() + b._inverseMass();
      if (!c || c.separation >= -0.001 || mass <= 0) continue;
      const impulse = c.n.mul(Math.min(0.2, (-c.separation - 0.001) * 0.6) / mass);
      if (dynamic(a)) a.global_position = a.global_position.sub(impulse.mul(a._inverseMass()));
      if (dynamic(b)) b.global_position = b.global_position.add(impulse.mul(b._inverseMass()));
    }
    this._cache.clear();
    for (const c of constraints) {
      if (!this._cache.has(c.key)) this._cache.set(c.key, []);
      this._cache.get(c.key).push({ point: c.point, n: c.n, impulse: c.impulse, tangent: c.tangent });
    }
    for (const j of joints) j._finish(dt);
    this._sleep(contacts, joints, dt);
    this.stats.steps++; this.stats.pairs = checks; this.stats.contacts = constraints.length;
    for (const b of this.bodies) this._poses.set(b, b.global_transform);
    for (const [body, next] of contacts) if (body.world === this) {
      const previous = body._contacts; body._contacts = new Set([...next].filter(b => b.world === this));
      if (body.contact_monitor) {
        for (const b of next) if (body.world === this && !previous.has(b) && b.world === this && body._contacts.has(b)) body.body_entered.emit(b);
        for (const b of previous) if (body.world === this && !next.has(b)) body.body_exited.emit(b);
      }
    }
    for (const [area, next] of overlaps) if (area.world === this) {
      const previous = area._overlaps; area._overlaps = new Set([...next].filter(b => b.world === this));
      for (const b of next) if (area.world === this && !previous.has(b) && b.world === this && area._overlaps.has(b)) (b instanceof Area3D ? area.area_entered : area.body_entered).emit(b);
      for (const b of previous) if (area.world === this && !next.has(b)) (b instanceof Area3D ? area.area_exited : area.body_exited).emit(b);
    }
  }
  _sleep(contacts, joints, dt) {
    const seen = new Set();
    for (const start of this.bodies) {
      if (!dynamic(start) || seen.has(start)) continue;
      const island = [], queue = [start];
      while (queue.length) {
        const b = queue.pop(); if (seen.has(b) || !dynamic(b)) continue;
        seen.add(b); island.push(b);
        for (const other of contacts.get(b) ?? []) if (dynamic(other) && !seen.has(other)) queue.push(other);
        for (const j of joints) if (j.body_a === b && j.body_b) queue.push(j.body_b); else if (j.body_b === b) queue.push(j.body_a);
      }
      const quiet = island.every(b => b.can_sleep && b._linear.length() <= this.sleep_linear_threshold && b._angular.length() <= this.sleep_angular_threshold
        && b.constant_force.length_squared() === 0 && b.constant_torque.length_squared() === 0 && b._force.length_squared() === 0 && b._torque.length_squared() === 0)
        && !joints.some(j => j.motor_enabled && (island.includes(j.body_a) || island.includes(j.body_b)));
      for (const b of island) b._sleepTime = quiet ? b._sleepTime + dt : 0;
      if (quiet && island.every(b => b._sleepTime >= this.sleep_time)) for (const b of island) b.sleeping = true;
    }
  }
}
module.exports = { PhysicsWorld3D, PhysicsDirectSpaceState3D, PhysicsRayQueryParameters3D, PhysicsShapeQueryParameters3D };
