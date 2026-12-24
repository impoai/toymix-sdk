'use strict';
const { Vector2, PI, clamp } = require('./math');
const { Signal } = require('./signals');
const { Node2D } = require('./canvas');
const { Rect2 } = require('./geometry');
const { Shape2D, ConvexPolygonShape2D, sweep } = require('./shapes');

const { Dynamics2D, auto_inertia, center, cross } = require('./physics2d');

const EPS = 1e-7;
function mask(bit) {
  if (!Number.isInteger(bit) || bit < 1 || bit > 32) throw RangeError('Layer number must be 1 to 32');
  return 1 << (bit - 1);
}
function space(tree) {
  if (!tree) throw Error('Attach the node to a scene before a physics query');
  if (!tree._systems.has(PhysicsWorld2D)) tree._systems.set(PhysicsWorld2D, new PhysicsWorld2D(tree));
  return tree._systems.get(PhysicsWorld2D);
}
class CollisionShape2D extends Node2D {
  constructor(shape = null) {
    super();
    this.shape = shape;
    this.disabled = false;
    this.one_way_collision = false;
    this.one_way_collision_margin = 1;
  }
}
class CollisionPolygon2D extends CollisionShape2D {
  constructor(polygon = []) {
    super(new ConvexPolygonShape2D(polygon));
  }
  get polygon() {
    return this.shape.points;
  }
  set polygon(points) {
    this.shape.points = points;
  }
}
class CollisionObject2D extends Node2D {
  constructor(shape) {
    super();
    this.collision_layer = 1;
    this.collision_mask = 1;
    this._exceptions = new Set();
    if (shape instanceof Shape2D) this.add_child(new CollisionShape2D(shape));
  }
  _internal_enter() {
    space(this._tree);
  }
  get_world_2d() {
    return { direct_space_state: space(this._tree) };
  }
  set_collision_layer_value(layer, value) {
    const m = mask(layer);
    this.collision_layer = (value ? this.collision_layer | m : this.collision_layer & ~m) >>> 0;
  }
  get_collision_layer_value(layer) {
    return !!(this.collision_layer & mask(layer));
  }
  set_collision_mask_value(layer, value) {
    const m = mask(layer);
    this.collision_mask = (value ? this.collision_mask | m : this.collision_mask & ~m) >>> 0;
  }
  get_collision_mask_value(layer) {
    return !!(this.collision_mask & mask(layer));
  }
  _shapes(transform = this.global_transform) {
    const result = [];
    for (const child of this._children) {
      if (!(child instanceof CollisionShape2D) || !child.shape || child.disabled || child._queued) continue;
      const t = transform.mul(child.transform);
      result.push({
        owner: child,
        shape: child.shape._world(t),
        up: t.y.neg().normalized(),
      });
    }
    return result;
  }
}

class KinematicCollision2D {
  constructor(values = {}) {
    Object.assign(this, values);
  }
  get_collider() {
    return this.collider;
  }
  get_collider_shape() {
    return this.other;
  }
  get_local_shape() {
    return this.local;
  }
  get_collider_velocity() {
    return (
      this.collider?.constant_linear_velocity ??
      this.collider?.linear_velocity ??
      this.collider?.velocity ??
      new Vector2()
    );
  }
  get_normal() {
    return this.normal;
  }
  get_position() {
    return this.point;
  }
  get_angle(up_direction = Vector2.UP) {
    return Math.acos(clamp(up_direction.normalized().dot(this.normal), -1, 1));
  }
  get_remainder() {
    return this.remainder;
  }
  get_travel() {
    return this.travel;
  }
  get_depth() {
    return this.depth;
  }
}
class PhysicsBody2D extends CollisionObject2D {
  constructor(shape) {
    super(shape);
    this._paths = [];
  }
  add_collision_exception_with(node) {
    this._exceptions.add(node);
  }
  remove_collision_exception_with(node) {
    this._exceptions.delete(node);
  }
  get_collision_exceptions() {
    return Array.from(this._exceptions);
  }
  get_gravity() {
    return space(this._tree).gravity.clone();
  }
  _cast(from, motion, margin) {
    const pieces = this._shapes(from),
      world = space(this._tree);
    let hit = null;
    for (const other of world.objects()) {
      if (
        other === this ||
        !(other instanceof PhysicsBody2D) ||
        this._exceptions.has(other) ||
        other._exceptions.has(this)
      )
        continue;
      if (!(this.collision_mask & other.collision_layer) && !(other.collision_mask & this.collision_layer))
        continue;
      const targets = other._shapes();
      for (const part of pieces)
        for (const target of targets) {
          const info = sweep(part.shape, motion, target.shape);
          if (!info || (hit && hit.time <= info.time)) continue;
          if (target.owner.one_way_collision) {
            if (
              motion.dot(target.up) >= 0 ||
              info.normal.dot(target.up) < 0.75 ||
              info.depth > target.owner.one_way_collision_margin
            )
              continue;
          }
          const inward = -motion.dot(info.normal);
          const distance = inward > EPS ? Math.max(0, info.time - margin / inward) : info.time;
          const advance = motion.mul(distance);
          const correction = info.depth > 0 ? info.normal.mul(info.depth + margin) : Vector2.ZERO;
          hit = new KinematicCollision2D({
            ...info,
            collider: other,
            local: part.owner,
            other: target.owner,
            travel: advance.add(correction),
            remainder: motion.sub(advance),
          });
        }
    }
    return hit;
  }
  test_move(from, motion, collision = null, safe_margin = 0.08, recovery_as_collision = false) {
    const hit = this._cast(from, motion, Math.max(0, safe_margin));
    if (!hit || (hit.depth > 0 && !recovery_as_collision && motion.dot(hit.normal) >= 0)) return false;
    if (collision) Object.assign(collision, hit);
    return true;
  }
  _travel(delta) {
    if (!delta.length_squared()) return;
    if (space(this._tree).has_swept_areas()) this._paths.push({ pieces: this._shapes(), motion: delta });
    this.global_position = this.global_position.add(delta);
  }
  move_and_collide(motion, test_only = false, safe_margin = 0.08, recovery_as_collision = false) {
    const margin = Math.max(0, safe_margin);
    let at = this.global_transform,
      correction = new Vector2(),
      hit = null;
    for (let i = 0; i < 4; i++) {
      hit = this._cast(at, motion, margin);
      if (!hit || !hit.depth || recovery_as_collision || motion.dot(hit.normal) < 0) break;
      correction = correction.add(hit.travel);
      at = at.translated(hit.travel);
      hit = null;
    }
    if (hit) hit.travel = hit.travel.add(correction);
    if (!test_only) this._travel(hit ? hit.travel : motion.add(correction));
    return hit;
  }
}
class StaticBody2D extends PhysicsBody2D {
  constructor(shape) {
    super(shape);
    this.constant_linear_velocity = new Vector2();
  }
}

class CharacterBody2D extends PhysicsBody2D {
  constructor(shape) {
    super(shape);
    this.velocity = new Vector2();
    this.up_direction = new Vector2(0, -1);
    this.motion_mode = CharacterBody2D.MOTION_MODE_GROUNDED;
    this.max_slides = 4;
    this.safe_margin = 0.08;
    this.floor_max_angle = PI / 4;
    this.floor_snap_length = 1;
    this.floor_stop_on_slope = true;
    this.slide_on_ceiling = true;
    this._reset_contacts();
    this._delta = new Vector2();
    this._last = new Vector2();
    this._real = new Vector2();
  }
  _reset_contacts() {
    this._collisions = [];
    this._floor = this._ceiling = this._wall = null;
  }
  is_on_floor() {
    return !!this._floor;
  }
  is_on_ceiling() {
    return !!this._ceiling;
  }
  is_on_wall() {
    return !!this._wall;
  }
  is_on_floor_only() {
    return !!this._floor && !this._wall && !this._ceiling;
  }
  is_on_wall_only() {
    return !!this._wall && !this._floor && !this._ceiling;
  }
  is_on_ceiling_only() {
    return !!this._ceiling && !this._floor && !this._wall;
  }
  get_floor_normal() {
    return this._floor?.normal ?? Vector2.ZERO;
  }
  get_wall_normal() {
    return this._wall?.normal ?? Vector2.ZERO;
  }
  get_floor_angle(up = this.up_direction) {
    return this._floor?.get_angle(up) ?? 0;
  }
  get_platform_velocity() {
    return this._floor?.get_collider_velocity() ?? Vector2.ZERO;
  }
  get_last_motion() {
    return this._last;
  }
  get_position_delta() {
    return this._delta;
  }
  get_real_velocity() {
    return this._real;
  }
  get_slide_collision_count() {
    return this._collisions.length;
  }
  get_slide_collision(index) {
    return this._collisions[index] ?? null;
  }
  get_last_slide_collision() {
    return this._collisions.at(-1) ?? null;
  }
  _kind(hit) {
    if (this.motion_mode === CharacterBody2D.MOTION_MODE_FLOATING) return '_wall';
    const angle = hit.get_angle(this.up_direction);
    if (angle <= this.floor_max_angle + 0.01) return '_floor';
    return PI - angle <= this.floor_max_angle + 0.01 ? '_ceiling' : '_wall';
  }
  apply_floor_snap() {
    if (this.is_on_floor() || !this.floor_snap_length || this.motion_mode !== 0) return;
    const down = this.up_direction.normalized().mul(-Math.max(this.safe_margin, this.floor_snap_length));
    const hit = this.move_and_collide(down, true, this.safe_margin);
    if (hit && this._kind(hit) === '_floor') {
      this._travel(hit.travel);
      this._floor = hit;
    }
  }
  move_and_slide() {
    const dt = this.get_physics_process_delta_time(),
      start = this.global_position,
      up = this.up_direction.normalized();
    const grounded = this.is_on_floor(),
      rising = this.velocity.dot(up) > 0;
    const carry = grounded ? this.get_platform_velocity() : Vector2.ZERO;
    let rest = this.velocity.add(carry).mul(dt);
    this._reset_contacts();
    this._last = new Vector2();
    for (let i = 0; i < this.max_slides; i++) {
      const hit = this.move_and_collide(rest, false, this.safe_margin);
      this._last = hit?.travel ?? rest;
      if (!hit) break;
      this._collisions.push(hit);
      const kind = this._kind(hit),
        n = hit.normal;
      this[kind] = hit;
      if (kind === '_floor' && this.floor_stop_on_slope && this.velocity.slide(up).is_zero_approx()) {
        this.velocity = new Vector2();
        break;
      }
      const floating = this.motion_mode === 1;
      const normal = kind === '_ceiling' && !this.slide_on_ceiling ? up.neg() : n;
      if (this.velocity.dot(normal) < 0) this.velocity = this.velocity.slide(normal);
      rest = hit.remainder.slide(normal);
      if (rest.is_zero_approx()) break;
      if (floating && i === 0) rest = rest.normalized().mul(hit.remainder.length());
    }
    if (grounded && !this._floor && !rising) this.apply_floor_snap();
    this._delta = this.global_position.sub(start);
    this._real = dt > 0 ? this._delta.div(dt) : new Vector2();
    return this._collisions.length > 0;
  }
}
Object.assign(CharacterBody2D, {
  MOTION_MODE_GROUNDED: 0,
  MOTION_MODE_FLOATING: 1,
});

class Area2D extends CollisionObject2D {
  constructor(shape) {
    super(shape);
    this.monitoring = true;
    this.monitorable = true;
    this.continuous = false;
    this.body_entered = new Signal();
    this.body_exited = new Signal();
    this.area_entered = new Signal();
    this.area_exited = new Signal();
    this._overlap = new Set();
  }
  get_overlapping_bodies() {
    return [...this._overlap].filter((n) => n instanceof PhysicsBody2D);
  }
  get_overlapping_areas() {
    return [...this._overlap].filter((n) => n instanceof Area2D);
  }
  has_overlapping_bodies() {
    return this.get_overlapping_bodies().length > 0;
  }
  has_overlapping_areas() {
    return this.get_overlapping_areas().length > 0;
  }
  overlaps_body(n) {
    return n instanceof PhysicsBody2D && this._overlap.has(n);
  }
  overlaps_area(n) {
    return n instanceof Area2D && this._overlap.has(n);
  }
  _internal_exit() {
    this._overlap.clear();
  }
  _monitor(objects) {
    const next = new Set(),
      transient = [],
      zones = this._shapes();
    if (this.monitoring)
      for (const other of objects) {
        if (
          this === other ||
          other._queued ||
          !other._tree ||
          !(other.collision_layer & this.collision_mask) ||
          other.monitorable === false
        )
          continue;
        const touches = (pieces, motion) =>
          pieces.some((p) => zones.some((z) => sweep(p.shape, motion, z.shape, true)));
        if (touches(other._shapes(), Vector2.ZERO)) next.add(other);
        else if (
          this.continuous &&
          !this._overlap.has(other) &&
          other._paths?.some((path) => touches(path.pieces, path.motion))
        )
          transient.push(other);
      }
    const prev = this._overlap;
    this._overlap = next;
    const enter = (n) => (n instanceof Area2D ? this.area_entered : this.body_entered).emit(n);
    const exit = (n) => (n instanceof Area2D ? this.area_exited : this.body_exited).emit(n);
    for (const item of prev) if (!next.has(item)) exit(item);
    for (const item of next) if (!prev.has(item) && !this._queued && item._tree && !item._queued) enter(item);
    for (const item of transient) {
      if (this._queued || !item._tree || item._queued) continue;
      next.add(item);
      enter(item);
      next.delete(item);
      exit(item);
    }
  }
}

class PhysicsRayQueryParameters2D {
  constructor() {
    this.from = new Vector2();
    this.to = new Vector2();
    this.collision_mask = 0xffffffff;
    this.exclude = [];
    this.collide_with_areas = false;
    this.collide_with_bodies = true;
    this.hit_from_inside = false;
  }
  static create(from, to, collision_mask = 0xffffffff, exclude = []) {
    return Object.assign(new PhysicsRayQueryParameters2D(), {
      from,
      to,
      collision_mask,
      exclude,
    });
  }
}
class PhysicsPointQueryParameters2D {
  constructor() {
    this.position = new Vector2();
    this.collision_mask = 0xffffffff;
    this.exclude = [];
    this.collide_with_areas = false;
    this.collide_with_bodies = true;
  }
}
class PhysicsWorld2D {
  constructor(tree) {
    this.tree = tree;
    this.gravity = new Vector2(0, 980);
    Object.assign(this, {
      velocity_iterations: 12,
      position_iterations: 4,
      max_substeps: 8,
      max_step: 1 / 120,
      max_ccd_events: 16,
      max_bodies: 256,
      max_pairs: 32768,
      max_contacts: 4096,
      max_joints: 128,
      contact_slop: 0.005,
      max_correction: 4,
      bounce_threshold: 20,
      sleep_linear_threshold: 1,
      sleep_angular_threshold: 0.03,
      sleep_time: 0.75,
    });
    this._dynamics = new Dynamics2D(this);
  }
  static for_node(node) {
    return space(node._tree);
  }
  get stats() {
    return { ...this._dynamics.stats };
  }
  objects() {
    const nodes = this.tree._list();
    if (this._source !== nodes) {
      this._source = nodes;
      this._objects = nodes.filter((n) => n instanceof CollisionObject2D);
    }
    return this._objects.filter((n) => n._tree === this.tree && !n._queued);
  }
  has_swept_areas() {
    return this.objects().some((n) => n instanceof Area2D && n.monitoring && n.continuous);
  }
  after_physics() {
    const all = this.objects();
    const bodies = all.filter((n) => n instanceof PhysicsBody2D);
    const joints = this.tree
      ._list()
      .filter((n) => n._joint2d && !n._queued && n.can_process() && n._valid(this.tree));
    this._dynamics.step(bodies, joints, this.tree.delta);
    for (const n of all) if (n instanceof Area2D && n.can_process()) n._monitor(all);
    for (const n of all) if (n._paths) n._paths.length = 0;
  }
  _query(shape, motion, q) {
    const contacts = [];
    for (const obj of this.objects()) {
      if (!(obj.collision_layer & q.collision_mask) || q.exclude.includes(obj)) continue;
      if (obj instanceof Area2D ? !q.collide_with_areas : !q.collide_with_bodies) continue;
      for (const [index, piece] of obj._shapes().entries()) {
        const hit = sweep(shape, motion, piece.shape, true);
        if (!hit || (hit.depth > EPS && !q.hit_from_inside)) continue;
        contacts.push({
          collider: obj,
          position: hit.point,
          normal: hit.depth > EPS ? Vector2.ZERO : hit.normal,
          shape: index,
          time: hit.time,
        });
      }
    }
    return contacts.sort((a, b) => a.time - b.time);
  }
  intersect_ray(q) {
    const shape = {
      vertices: [q.from],
      radius: 0,
      bounds: new Rect2(q.from, Vector2.ZERO),
    };
    return this._query(shape, q.to.sub(q.from), q)[0] ?? {};
  }
  intersect_point(q, max_results = 32) {
    const shape = {
      vertices: [q.position],
      radius: 0,
      bounds: new Rect2(q.position, Vector2.ZERO),
    };
    return this._query(shape, Vector2.ZERO, {
      ...q,
      hit_from_inside: true,
    }).slice(0, max_results);
  }
}
class RayCast2D extends Node2D {
  constructor() {
    super();
    this.enabled = true;
    this.exclude_parent = true;
    this.target_position = new Vector2(0, 50);
    this.collision_mask = 1;
    this.collide_with_bodies = true;
    this.collide_with_areas = false;
    this.hit_from_inside = false;
    this._exclude = new Set();
    this._hits = [];
  }
  add_exception(node) {
    this._exclude.add(node);
  }
  remove_exception(node) {
    this._exclude.delete(node);
  }
  clear_exceptions() {
    this._exclude.clear();
  }
  is_colliding() {
    return this._hits.length > 0;
  }
  get_collider(index = 0) {
    return this._hits[index]?.collider ?? null;
  }
  get_collision_normal(index = 0) {
    return this._hits[index]?.normal ?? Vector2.ZERO;
  }
  get_collision_point(index = 0) {
    return this._hits[index]?.position ?? Vector2.ZERO;
  }
  get_collider_shape(index = 0) {
    return this._hits[index]?.shape ?? -1;
  }
  _internal_physics_process() {
    if (this.enabled) this.force_raycast_update();
    else this._hits = [];
  }
  _query() {
    const exclude = [...this._exclude];
    if (this.exclude_parent) exclude.push(this._parent);
    const q = PhysicsRayQueryParameters2D.create(
      this.global_position,
      this.to_global(this.target_position),
      this.collision_mask,
      exclude,
    );
    q.collide_with_areas = this.collide_with_areas;
    q.collide_with_bodies = this.collide_with_bodies;
    q.hit_from_inside = this.hit_from_inside;
    return q;
  }
  force_raycast_update() {
    const hit = space(this._tree).intersect_ray(this._query());
    this._hits = hit.collider ? [hit] : [];
  }
}
class ShapeCast2D extends RayCast2D {
  constructor(shape = null) {
    super();
    this.shape = shape;
    this.max_results = 32;
  }
  get_collision_count() {
    return this._hits.length;
  }
  get_closest_collision_safe_fraction() {
    return this._hits[0]?.time ?? 1;
  }
  _internal_physics_process() {
    if (this.enabled) this.force_shapecast_update();
    else this._hits = [];
  }
  force_shapecast_update() {
    if (!this.shape) {
      this._hits = [];
      return;
    }
    const q = this._query();
    q.hit_from_inside = true;
    this._hits = space(this._tree)
      ._query(this.shape._world(this.global_transform), q.to.sub(q.from), q)
      .slice(0, this.max_results);
  }
}
class PhysicsMaterial {
  constructor() {
    this.bounce = 0;
    this.friction = 1;
  }
}
class RigidBody2D extends PhysicsBody2D {
  constructor(shape) {
    super(shape);
    Object.assign(this, {
      _dynamic2d: true,
      mass: 1,
      inertia: 0,
      gravity_scale: 1,
      linear_damp: 0,
      angular_damp: 0,
      angular_velocity: 0,
      constant_torque: 0,
      _torques: 0,
      freeze: false,
      _sleeping: false,
      can_sleep: true,
      _sleep_time: 0,
      continuous_cd: true,
      lock_rotation: false,
      contact_monitor: false,
    });
    this.center_of_mass = new Vector2();
    this.linear_velocity = new Vector2();
    this.constant_force = new Vector2();
    this._forces = new Vector2();
    this.physics_material_override = new PhysicsMaterial();
    this.body_entered = new Signal();
    this.body_exited = new Signal();
    this.sleeping_state_changed = new Signal();
    this._contacts = new Set();
  }
  get sleeping() {
    return this._sleeping;
  }
  set sleeping(value) {
    const next = !!value;
    if (next === this._sleeping) return;
    this._sleeping = next;
    if (!next) this._sleep_time = 0;
    this.sleeping_state_changed.emit();
  }
  wake_up() {
    this.sleeping = false;
    this._sleep_time = 0;
  }
  _mass() {
    if (!Number.isFinite(this.mass) || this.mass <= 0) throw RangeError('Expected a positive mass');
    return this.mass;
  }
  get_inertia() {
    if (!Number.isFinite(this.inertia) || this.inertia < 0) throw RangeError('Expected nonnegative inertia');
    return this.inertia || auto_inertia(this);
  }
  apply_impulse(value, position = Vector2.ZERO) {
    this.apply_central_impulse(value);
    this.apply_torque_impulse(cross(this.global_position.add(position).sub(center(this)), value));
  }
  apply_central_impulse(value) {
    this.wake_up();
    this.linear_velocity = this.linear_velocity.add(value.div(this._mass()));
  }
  apply_torque_impulse(value) {
    if (!Number.isFinite(value)) throw RangeError('Expected finite torque impulse');
    this.wake_up();
    if (!this.lock_rotation) this.angular_velocity += value / this.get_inertia();
  }
  apply_force(value, position = Vector2.ZERO) {
    this.apply_central_force(value);
    this.apply_torque(cross(this.global_position.add(position).sub(center(this)), value));
  }
  apply_central_force(value) {
    this.wake_up();
    this._forces = this._forces.add(value);
  }
  apply_torque(value) {
    if (!Number.isFinite(value)) throw RangeError('Expected finite torque');
    this.wake_up();
    this._torques += value;
  }
  add_constant_force(value, position = Vector2.ZERO) {
    this.add_constant_central_force(value);
    this.add_constant_torque(cross(this.global_position.add(position).sub(center(this)), value));
  }
  add_constant_central_force(value) {
    this.wake_up();
    this.constant_force = this.constant_force.add(value);
  }
  add_constant_torque(value) {
    if (!Number.isFinite(value)) throw RangeError('Expected finite torque');
    this.wake_up();
    this.constant_torque += value;
  }
  get_contact_count() {
    return this._contacts.size;
  }
  _internal_physics_process() {}
}

module.exports = {
  PhysicsWorld2D,
  CollisionShape2D,
  CollisionPolygon2D,
  CollisionObject2D,
  PhysicsBody2D,
  StaticBody2D,
  CharacterBody2D,
  RigidBody2D,
  PhysicsMaterial,
  Area2D,
  KinematicCollision2D,
  PhysicsRayQueryParameters2D,
  PhysicsPointQueryParameters2D,
  RayCast2D,
  ShapeCast2D,
};
