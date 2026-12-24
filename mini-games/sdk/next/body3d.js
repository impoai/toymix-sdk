'use strict';
const { Vector3 } = require('./spatial');
const { Node3D } = require('./stage3d');
const { Signal } = require('./signals');
const { Shape3D } = require('./shape3d');
const { describe } = require('./collision3d');

function finiteVector(value) {
  if (!(value instanceof Vector3) || !value.is_finite()) throw RangeError('Expected a finite Vector3');
  return value.clone();
}
function bit(layer) {
  if (!Number.isInteger(layer) || layer < 1 || layer > 32) throw RangeError('Expected layer 1 to 32');
  return (1 << (layer - 1)) >>> 0;
}
class PhysicsMaterial3D {
  constructor(friction = 0.7, bounce = 0) {
    this.friction = friction;
    this.bounce = bounce;
  }
}
class CollisionShape3D extends Node3D {
  constructor(shape = null) {
    super();
    this.shape = shape;
    this.disabled = false;
  }
}
class CollisionObject3D extends Node3D {
  constructor() {
    super();
    this.collision_layer = 1;
    this.collision_mask = 1;
    this.world = null;
    this._exceptions = new Set();
  }
  set_collision_layer_value(layer, value) {
    const b = bit(layer);
    this.collision_layer = (value ? this.collision_layer | b : this.collision_layer & ~b) >>> 0;
  }
  get_collision_layer_value(layer) { return !!(this.collision_layer & bit(layer)); }
  set_collision_mask_value(layer, value) {
    const b = bit(layer);
    this.collision_mask = (value ? this.collision_mask | b : this.collision_mask & ~b) >>> 0;
  }
  get_collision_mask_value(layer) { return !!(this.collision_mask & bit(layer)); }
  add_collision_exception_with(body) { this._exceptions.add(body); }
  remove_collision_exception_with(body) { this._exceptions.delete(body); }
  get_collision_exceptions() { return [...this._exceptions]; }
  _velocityAt() { return new Vector3(); }
  _inverseMass() { return 0; }
  _inverseInertia() { return new Vector3(); }
  _impulse() {}
  _shapes() {
    const result = [];
    const visit = node => {
      for (const child of node.get_children()) {
        if (child instanceof CollisionObject3D || child._freed || child._queued) continue;
        if (child instanceof CollisionShape3D && !child.disabled && child.shape) {
          if (!(child.shape instanceof Shape3D)) throw TypeError('Expected a Shape3D');
          result.push({ node: child, index: result.length, descriptor: describe(child.shape, child.global_transform) });
        }
        visit(child);
      }
    };
    visit(this);
    return result;
  }
  _internal_exit() { this.world?.remove_body(this); }
  free() { this.world?.remove_body(this); super.free(); }
}
class KinematicCollision3D {
  constructor(collider, normal, position, travel, remainder, depth = 0, collider_shape = 0, local_shape = 0) {
    this.collider = collider;
    this.normal = normal.clone();
    this.position = position.clone();
    this.travel = travel.clone();
    this.remainder = remainder.clone();
    this.depth = depth;
    this.collider_shape = collider_shape;
    this.local_shape = local_shape;
  }
  get_collider() { return this.collider; }
  get_normal() { return this.normal.clone(); }
  get_position() { return this.position.clone(); }
  get_travel() { return this.travel.clone(); }
  get_remainder() { return this.remainder.clone(); }
  get_depth() { return this.depth; }
  get_collider_velocity() { return this.collider._velocityAt?.(this.position) ?? new Vector3(); }
}
class PhysicsBody3D extends CollisionObject3D {
  constructor() {
    super();
    this.physics_material_override = new PhysicsMaterial3D();
  }
  move_and_collide(motion, test_only = false, safe_margin = 0.001) {
    if (!this.world) throw Error('Add the body to PhysicsWorld3D first');
    return this.world._move(this, finiteVector(motion), test_only, safe_margin);
  }
  test_move(from, motion, collision = null, safe_margin = 0.001) {
    const saved = this.global_transform;
    try {
      this.global_transform = from;
      const hit = this.move_and_collide(motion, true, safe_margin);
      if (hit && collision) Object.assign(collision, hit);
      return !!hit;
    } finally { this.global_transform = saved; }
  }
  _velocityAt() { return new Vector3(); }
  _inverseMass() { return 0; }
  _inverseInertia() { return new Vector3(); }
  _impulse() {}
}
class StaticBody3D extends PhysicsBody3D {
  constructor() {
    super();
    this.constant_linear_velocity = new Vector3();
    this.constant_angular_velocity = new Vector3();
  }
  _velocityAt(point) {
    return this.constant_linear_velocity.add(this.constant_angular_velocity.cross(point.sub(this.global_position)));
  }
}
class RigidBody3D extends PhysicsBody3D {
  constructor() {
    super();
    this.mass = 1;
    this.inertia = new Vector3();
    this.gravity_scale = 1;
    this.linear_damp = 0.05;
    this.angular_damp = 0.1;
    this._linear = new Vector3();
    this._angular = new Vector3();
    this.constant_force = new Vector3();
    this.constant_torque = new Vector3();
    this._force = new Vector3();
    this._torque = new Vector3();
    this.freeze = false;
    this.lock_rotation = false;
    this.continuous_cd = false;
    this.can_sleep = true;
    this._sleeping = false;
    this._sleepTime = 0;
    this.sleeping_state_changed = new Signal();
    this.body_entered = new Signal();
    this.body_exited = new Signal();
    this.contact_monitor = false;
    this._contacts = new Set();
    this._inertiaDiagonal = Vector3.ONE.clone();
  }
  get linear_velocity() { return this._linear; }
  set linear_velocity(v) { this._linear = finiteVector(v); this.wake_up(); }
  get angular_velocity() { return this._angular; }
  set angular_velocity(v) { this._angular = finiteVector(v); this.wake_up(); }
  get sleeping() { return this._sleeping; }
  set sleeping(value) {
    const next = !!value;
    if (next === this._sleeping) return;
    this._sleeping = next;
    if (next) { this._linear = new Vector3(); this._angular = new Vector3(); }
    else this._sleepTime = 0;
    this.sleeping_state_changed.emit();
  }
  wake_up() { this.sleeping = false; this._sleepTime = 0; }
  _inverseMass() { return this.freeze ? 0 : 1 / this.mass; }
  _inverseInertia(v) {
    if (this.freeze || this.lock_rotation) return new Vector3();
    const b = this.global_transform.basis.orthonormalized();
    return b.mul(b.transposed().mul(v).div(this._inertiaDiagonal));
  }
  _updateInertia(shapes) {
    if (!Number.isFinite(this.mass) || this.mass <= 0) throw RangeError('Mass must be finite and positive');
    const basis = this.global_transform.basis.orthonormalized(), origin = this.global_position;
    let total = new Vector3();
    const mass = this.mass / Math.max(1, shapes.length);
    for (const { descriptor: s } of shapes) {
      if (s.kind === 'plane') throw RangeError('WorldBoundaryShape3D requires a static body or area');
      let i;
      if (s.kind === 'box') {
        const h = s.h;
        const principal = new Vector3(h.y * h.y + h.z * h.z, h.x * h.x + h.z * h.z, h.x * h.x + h.y * h.y).mul(mass / 3);
        const axes = s.axes.map(a => basis.transposed().mul(a));
        i = new Vector3(...['x', 'y', 'z'].map(k => axes.reduce((sum, a, j) => sum + a[k] * a[k] * principal[['x', 'y', 'z'][j]], 0)));
      } else {
        const length = s.a.distance_to(s.b), axial = 0.4 * mass * s.r * s.r;
        const side = axial + mass * length * length / 12;
        const axis = basis.transposed().mul(s.b.sub(s.a).normalized());
        i = new Vector3(...['x', 'y', 'z'].map(k => side + (axial - side) * axis[k] * axis[k]));
      }
      const offset = basis.transposed().mul(s.c.sub(origin));
      total = total.add(i).add(new Vector3(offset.y ** 2 + offset.z ** 2, offset.x ** 2 + offset.z ** 2, offset.x ** 2 + offset.y ** 2).mul(mass));
    }
    this._inertiaDiagonal = new Vector3(...['x', 'y', 'z'].map(k => this.inertia[k] > 0 ? this.inertia[k] : Math.max(1e-6, total[k])));
  }
  _velocityAt(point) { return this._linear.add(this._angular.cross(point.sub(this.global_position))); }
  _impulse(impulse, point) {
    if (this.freeze) return;
    this._linear = this._linear.add(impulse.mul(this._inverseMass()));
    this._angular = this._angular.add(this._inverseInertia(point.sub(this.global_position).cross(impulse)));
  }
  apply_central_impulse(impulse) { this.apply_impulse(impulse); }
  apply_impulse(impulse, position = Vector3.ZERO) {
    finiteVector(impulse); finiteVector(position);
    this._updateInertia(this._shapes()); this.wake_up();
    this._impulse(impulse, this.global_position.add(position));
  }
  apply_torque_impulse(impulse) {
    finiteVector(impulse); this._updateInertia(this._shapes()); this.wake_up();
    this._angular = this._angular.add(this._inverseInertia(impulse));
  }
  apply_central_force(force) { this.apply_force(force); }
  apply_force(force, position = Vector3.ZERO) {
    this._force = this._force.add(finiteVector(force));
    this._torque = this._torque.add(finiteVector(position).cross(force)); this.wake_up();
  }
  apply_torque(torque) { this._torque = this._torque.add(finiteVector(torque)); this.wake_up(); }
  get_colliding_bodies() { return [...this._contacts]; }
}
class CharacterBody3D extends PhysicsBody3D {
  constructor() {
    super();
    this.velocity = new Vector3();
    this.up_direction = Vector3.UP.clone();
    this.floor_max_angle = Math.PI / 4;
    this.floor_snap_length = 0.15;
    this.floor_stop_on_slope = true;
    this.max_slides = 6;
    this.safe_margin = 0.001;
    this._floor = this._wall = this._ceiling = false;
    this._floorNormal = new Vector3();
    this._slides = [];
    this._realVelocity = new Vector3();
    this._positionDelta = new Vector3();
  }
  _classify(hit) {
    const up = this.up_direction.normalized(), dot = hit.normal.dot(up);
    if (dot >= Math.cos(this.floor_max_angle) - 1e-6) { this._floor = true; this._floorNormal = hit.normal.clone(); }
    else if (dot <= -Math.cos(this.floor_max_angle)) this._ceiling = true;
    else this._wall = true;
  }
  move_and_slide(delta = 1 / 60) {
    if (!Number.isFinite(delta) || delta <= 0 || delta > 0.25) throw RangeError('Character delta must be in (0, .25]');
    finiteVector(this.velocity);
    if (!this.up_direction.is_finite() || this.up_direction.length_squared() < 1e-12) throw RangeError('Expected up direction');
    if (!Number.isFinite(this.floor_max_angle) || this.floor_max_angle < 0 || this.floor_max_angle > Math.PI / 2
      || !Number.isFinite(this.floor_snap_length) || this.floor_snap_length < 0 || this.floor_snap_length > 10
      || !Number.isInteger(this.max_slides) || this.max_slides < 1 || this.max_slides > 16) throw RangeError('Invalid character motion settings');
    const wasFloor = this._floor, before = this.global_position;
    const horizontalRequest = this.velocity.slide(this.up_direction.normalized()).length();
    const upwardRequest = this.velocity.dot(this.up_direction.normalized());
    this._floor = this._wall = this._ceiling = false; this._slides = [];
    let motion = this.velocity.mul(delta);
    for (let i = 0; i < Math.max(1, Math.min(16, this.max_slides | 0)); i++) {
      const hit = this.move_and_collide(motion, false, this.safe_margin);
      if (!hit) break;
      this._slides.push(hit); this._classify(hit);
      motion = hit.remainder;
      if (motion.dot(hit.normal) < 0) motion = motion.slide(hit.normal);
      if (this.velocity.dot(hit.normal) < 0) this.velocity = this.velocity.slide(hit.normal);
      if (this._floor && this.floor_stop_on_slope && horizontalRequest < 0.02 && upwardRequest <= 0) {
        this.velocity = new Vector3(); break;
      }
      if (motion.length_squared() < 1e-14) break;
    }
    if (!this._floor && wasFloor && this.velocity.dot(this.up_direction) <= 0) this.apply_floor_snap();
    this._positionDelta = this.global_position.sub(before);
    this._realVelocity = this._positionDelta.div(delta);
    return this._slides.length > 0;
  }
  apply_floor_snap() {
    if (this.floor_snap_length <= 0 || !this.world) return;
    const motion = this.up_direction.normalized().mul(-this.floor_snap_length);
    const hit = this.move_and_collide(motion, true, this.safe_margin);
    if (hit && hit.normal.dot(this.up_direction.normalized()) >= Math.cos(this.floor_max_angle)) {
      this.global_position = this.global_position.add(hit.travel); this._classify(hit);
    }
  }
  is_on_floor() { return this._floor; }
  is_on_wall() { return this._wall; }
  is_on_ceiling() { return this._ceiling; }
  get_floor_normal() { return this._floorNormal.clone(); }
  get_floor_angle(up = Vector3.UP) { return this._floor ? this._floorNormal.angle_to(up) : 0; }
  get_slide_collision_count() { return this._slides.length; }
  get_slide_collision(index) { return this._slides[index] ?? null; }
  get_last_slide_collision() { return this._slides.at(-1) ?? null; }
  get_real_velocity() { return this._realVelocity.clone(); }
  get_position_delta() { return this._positionDelta.clone(); }
  _velocityAt() { return this.velocity.clone(); }
}
class Area3D extends CollisionObject3D {
  constructor() {
    super();
    this.monitoring = true;
    this.monitorable = true;
    this.body_entered = new Signal(); this.body_exited = new Signal();
    this.area_entered = new Signal(); this.area_exited = new Signal();
    this._overlaps = new Set();
  }
  get_overlapping_bodies() { return [...this._overlaps].filter(b => !(b instanceof Area3D)); }
  get_overlapping_areas() { return [...this._overlaps].filter(b => b instanceof Area3D); }
  overlaps_body(body) { return this._overlaps.has(body) && !(body instanceof Area3D); }
  overlaps_area(area) { return this._overlaps.has(area) && area instanceof Area3D; }
}
module.exports = { PhysicsMaterial3D, CollisionShape3D, CollisionObject3D, PhysicsBody3D, StaticBody3D, RigidBody3D, CharacterBody3D, Area3D, KinematicCollision3D };
