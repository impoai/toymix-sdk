'use strict';
const { Vector3 } = require('./spatial');
const { Node } = require('./tree');
const { Signal } = require('./signals');
const { PhysicsBody3D, RigidBody3D } = require('./body3d');
const axes = [Vector3.RIGHT, Vector3.UP, Vector3.BACK];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function effective(body, point, axis) {
  if (!body) return 0;
  const r = point.sub(body.global_position);
  return body._inverseMass() + body._inverseInertia(r.cross(axis)).cross(r).dot(axis);
}
function angular(body, impulse) {
  if (body instanceof RigidBody3D && !body.freeze)
    body._angular = body._angular.add(body._inverseInertia(impulse));
}
class Joint3D extends Node {
  constructor(body_a, body_b = null) {
    super();
    if (!(body_a instanceof PhysicsBody3D) || (body_b !== null && !(body_b instanceof PhysicsBody3D)) || body_a === body_b)
      throw TypeError('Expected distinct physics bodies');
    this.body_a = body_a; this.body_b = body_b;
    this.local_anchor_a = new Vector3(); this.local_anchor_b = new Vector3();
    this.world_anchor = body_a.global_position.clone();
    this.exclude_nodes_from_collision = true;
    this.enabled = true; this.bias = 0.2; this.max_force = 100000;
    this.break_force = Infinity; this.broken = new Signal(); this.world = null;
    this._linearImpulse = new Vector3(); this._angularImpulse = new Vector3();
  }
  _anchors() {
    return [this.body_a.to_global(this.local_anchor_a), this.body_b ? this.body_b.to_global(this.local_anchor_b) : this.world_anchor.clone()];
  }
  _validate() {
    for (const v of [this.local_anchor_a, this.local_anchor_b, this.world_anchor])
      if (!(v instanceof Vector3) || !v.is_finite()) throw RangeError('Invalid joint anchor');
    if (!Number.isFinite(this.bias) || this.bias < 0 || this.bias > 1 || !Number.isFinite(this.max_force) || this.max_force < 0
      || !(this.break_force >= 0)) throw RangeError('Invalid joint force settings');
  }
  _begin() { this._validate(); this._linearImpulse = new Vector3(); this._angularImpulse = new Vector3(); }
  _wake() {
    this.body_a.wake_up?.(); this.body_b?.wake_up?.();
  }
  _linear(axis, error, dt, softness = 0, target = 0) {
    const [a, b] = this._anchors(), ba = this.body_a, bb = this.body_b;
    const mass = effective(ba, a, axis) + effective(bb, b, axis) + softness;
    if (mass < 1e-12) return;
    const velocity = (bb?._velocityAt(b) ?? new Vector3()).sub(ba._velocityAt(a)).dot(axis);
    const old = this._linearImpulse.dot(axis);
    const next = clamp(old - (velocity + error * this.bias / dt - target + softness * old) / mass, -this.max_force * dt, this.max_force * dt);
    const impulse = axis.mul(next - old);
    this._linearImpulse = this._linearImpulse.add(impulse);
    ba._impulse(impulse.neg(), a); bb?._impulse(impulse, b);
  }
  _angular(axis, error, dt, target = 0, limit = this.max_force) {
    const a = this.body_a, b = this.body_b;
    const mass = a._inverseInertia(axis).dot(axis) + (b?._inverseInertia(axis).dot(axis) ?? 0);
    if (mass < 1e-12) return;
    const speed = (b?._angular ?? Vector3.ZERO).sub(a._angular ?? Vector3.ZERO).dot(axis);
    const old = this._angularImpulse.dot(axis);
    const next = clamp(old - (speed + error * this.bias / dt - target) / mass, -limit * dt, limit * dt);
    const impulse = axis.mul(next - old);
    this._angularImpulse = this._angularImpulse.add(impulse);
    angular(a, impulse.neg()); angular(b, impulse);
  }
  _finish(dt) {
    if (Math.max(this._linearImpulse.length(), this._angularImpulse.length()) / dt > this.break_force) {
      this.enabled = false; this.broken.emit();
    }
  }
  _internal_exit() { this.world?.remove_joint(this); }
  free() { this.world?.remove_joint(this); super.free(); }
}
class PinJoint3D extends Joint3D {
  _solve(dt) {
    const [a, b] = this._anchors(), error = b.sub(a);
    for (const axis of axes) this._linear(axis, error.dot(axis), dt);
  }
}
class DistanceJoint3D extends Joint3D {
  constructor(a, b = null) {
    super(a, b);
    const [p, q] = this._anchors();
    this.length = p.distance_to(q);
    this.min_length = -1; this.max_length = -1;
    this.stiffness = 0; this.damping = 1;
  }
  _validate() {
    super._validate();
    for (const k of ['length', 'stiffness', 'damping']) if (!Number.isFinite(this[k]) || this[k] < 0) throw RangeError('Invalid distance joint');
    if (!Number.isFinite(this.min_length) || !Number.isFinite(this.max_length)) throw RangeError('Invalid distance limits');
  }
  _solve(dt) {
    const [p, q] = this._anchors(), delta = q.sub(p), distance = delta.length();
    const axis = distance > 1e-9 ? delta.div(distance) : Vector3.UP;
    let target = this.length;
    if (this.min_length >= 0 || this.max_length >= 0) {
      const lo = Math.max(0, this.min_length), hi = this.max_length < 0 ? Infinity : Math.max(lo, this.max_length);
      target = clamp(distance, lo, hi);
      if (target === distance) return;
    }
    const softness = this.stiffness > 0 ? 1 / (dt * (Math.max(0, this.damping) + dt * this.stiffness)) : 0;
    this._linear(axis, distance - target, dt, softness);
  }
}
class HingeJoint3D extends PinJoint3D {
  constructor(a, b = null) {
    super(a, b);
    this.local_axis_a = Vector3.UP.clone(); this.local_axis_b = Vector3.UP.clone();
    this.world_axis = a.global_transform.basis.mul(Vector3.UP).normalized();
    this.world_reference = a.global_transform.basis.mul(Vector3.RIGHT).normalized();
    this.limit_enabled = false; this.limit_lower = -Math.PI; this.limit_upper = Math.PI;
    this.motor_enabled = false; this.motor_target_velocity = 0; this.motor_max_torque = 10;
  }
  _validate() {
    super._validate();
    for (const v of [this.local_axis_a, this.local_axis_b, this.world_axis, this.world_reference])
      if (!(v instanceof Vector3) || !v.is_finite() || v.length_squared() < 1e-12) throw RangeError('Invalid hinge axis');
    if (!Number.isFinite(this.limit_lower) || !Number.isFinite(this.limit_upper) || this.limit_lower > this.limit_upper
      || !Number.isFinite(this.motor_target_velocity) || !Number.isFinite(this.motor_max_torque) || this.motor_max_torque < 0)
      throw RangeError('Invalid hinge settings');
  }
  get_joint_angle() {
    const a = this.body_a.global_transform.basis.orthonormalized(), b = this.body_b?.global_transform.basis.orthonormalized();
    const axis = a.mul(this.local_axis_a).normalized();
    const reference = Math.abs(this.local_axis_a.normalized().dot(Vector3.RIGHT)) < 0.9 ? Vector3.RIGHT : Vector3.BACK;
    const ra = a.mul(reference).slide(axis).normalized();
    const rb = (b ? b.mul(Math.abs(this.local_axis_b.normalized().dot(Vector3.RIGHT)) < 0.9 ? Vector3.RIGHT : Vector3.BACK) : this.world_reference).slide(axis).normalized();
    return ra.signed_angle_to(rb, axis);
  }
  _solve(dt) {
    super._solve(dt);
    const a = this.body_a.global_transform.basis.orthonormalized();
    const b = this.body_b?.global_transform.basis.orthonormalized();
    const axis = a.mul(this.local_axis_a).normalized(), other = b ? b.mul(this.local_axis_b).normalized() : this.world_axis.normalized();
    const tangent = axis.cross(Math.abs(axis.x) < 0.9 ? Vector3.RIGHT : Vector3.UP).normalized();
    const cross = axis.cross(other), angleError = Math.atan2(cross.length(), axis.dot(other));
    const error = (cross.length_squared() > 1e-16 ? cross.normalized() : tangent).mul(angleError);
    for (const t of [tangent, axis.cross(tangent)]) this._angular(t, error.dot(t), dt);
    const angle = this.get_joint_angle();
    if (this.limit_enabled && (angle < this.limit_lower || angle > this.limit_upper))
      this._angular(axis, angle - clamp(angle, this.limit_lower, this.limit_upper), dt);
    else if (this.motor_enabled) this._angular(axis, 0, dt, this.motor_target_velocity, this.motor_max_torque);
  }
}
module.exports = { Joint3D, PinJoint3D, DistanceJoint3D, HingeJoint3D };
