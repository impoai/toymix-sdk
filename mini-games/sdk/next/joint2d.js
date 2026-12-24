'use strict';
const { Vector2, clamp } = require('./math');
const { Node2D } = require('./canvas');
const { PhysicsWorld2D } = require('./physics');
const { inverse_mass, inverse_inertia, velocity_at, effective, pair_impulse } = require('./physics2d');
const E = 1e-8;
const local = (body, p) => (body ? body.to_local(p) : p.clone());
const world = (body, p) => (body ? body.to_global(p) : p.clone());
function axis_velocity(a, b, pa, pb, n, error, h, limit = Infinity) {
  if (Math.abs(error) > 0.05) {
    a?.wake_up?.();
    b?.wake_up?.();
  }
  const k = effective(a, b, pa, pb, n);
  if (k < E) return;
  const relative = velocity_at(a, pa).sub(velocity_at(b, pb)).dot(n);
  const correction = clamp((error * 0.18) / h, -200, 200);
  pair_impulse(a, b, pa, pb, n, clamp(-(relative + correction) / k, -limit, limit));
}
function axis_position(a, b, n, error) {
  const ma = inverse_mass(a),
    mb = inverse_mass(b),
    k = ma + mb;
  if (k < E) return;
  const d = n.mul(clamp(error * 0.6, -4, 4) / k);
  if (ma) a._travel(d.mul(-ma));
  if (mb) b._travel(d.mul(mb));
}
class Joint2D extends Node2D {
  constructor(body_a = null, body_b = null) {
    super();
    this.body_a = body_a;
    this.body_b = body_b;
    this.disable_collision = true;
    this.enabled = true;
    this._joint2d = true;
  }
  _internal_enter() {
    PhysicsWorld2D.for_node(this);
  }
  _valid(tree) {
    return (
      this.enabled &&
      (this.body_a || this.body_b) &&
      this.body_a !== this.body_b &&
      [this.body_a, this.body_b].every((b) => !b || (b._tree === tree && !b._queued))
    );
  }
  _prepare(h) {
    this._h = h;
    for (const name of ['anchor_a', 'anchor_b', 'groove_start', 'groove_end']) {
      const p = this[name];
      if (p && !Number.isFinite(p.x + p.y)) throw RangeError('Expected finite joint anchors');
    }
  }
  _solve_velocity() {}
  _solve_position() {}
}
class PinJoint2D extends Joint2D {
  constructor(a = null, b = null, anchor = Vector2.ZERO) {
    super(a, b);
    this.anchor_a = local(a, anchor);
    this.anchor_b = local(b, anchor);
    this.angular_limit_enabled = false;
    this.angular_limit_lower = -Math.PI;
    this.angular_limit_upper = Math.PI;
    this.motor_enabled = false;
    this.motor_target_velocity = 0;
    this.motor_max_torque = 1000;
    this.reference_angle = (a?.global_rotation ?? 0) - (b?.global_rotation ?? 0);
  }
  _solve_velocity(h) {
    const a = this.body_a,
      b = this.body_b,
      pa = world(a, this.anchor_a),
      pb = world(b, this.anchor_b),
      delta = pa.sub(pb);
    axis_velocity(a, b, pa, pb, Vector2.RIGHT, delta.x, h);
    axis_velocity(a, b, pa, pb, Vector2.DOWN, delta.y, h);
    const ia = inverse_inertia(a),
      ib = inverse_inertia(b),
      k = ia + ib;
    if (!k) return;
    if (this.motor_enabled) {
      const relative = (a?.angular_velocity ?? 0) - (b?.angular_velocity ?? 0);
      const j = clamp(
        (this.motor_target_velocity - relative) / k,
        -this.motor_max_torque * h,
        this.motor_max_torque * h,
      );
      const applied =
        clamp(this._motor_impulse + j, -this.motor_max_torque * h, this.motor_max_torque * h) -
        this._motor_impulse;
      this._motor_impulse += applied;
      if (ia) a.angular_velocity += applied * ia;
      if (ib) b.angular_velocity -= applied * ib;
    }
    if (this.angular_limit_enabled) {
      const angle = (a?.global_rotation ?? 0) - (b?.global_rotation ?? 0) - this.reference_angle;
      const error = angle - clamp(angle, this.angular_limit_lower, this.angular_limit_upper);
      if (error) {
        const j = -((a?.angular_velocity ?? 0) - (b?.angular_velocity ?? 0) + (error * 0.2) / h) / k;
        if (ia) a.angular_velocity += j * ia;
        if (ib) b.angular_velocity -= j * ib;
      }
    }
  }
  _prepare(h) {
    super._prepare(h);
    if (
      ![
        this.angular_limit_lower,
        this.angular_limit_upper,
        this.motor_target_velocity,
        this.motor_max_torque,
      ].every(Number.isFinite) ||
      this.angular_limit_lower > this.angular_limit_upper ||
      this.motor_max_torque < 0
    )
      throw RangeError('Invalid pin motor or angular limits');
    if (this.motor_enabled && this.motor_max_torque > 0 && this.motor_target_velocity) {
      this.body_a?.wake_up?.();
      this.body_b?.wake_up?.();
    }
    this._motor_impulse = 0;
  }
  _solve_position() {
    const d = world(this.body_a, this.anchor_a).sub(world(this.body_b, this.anchor_b));
    axis_position(this.body_a, this.body_b, Vector2.RIGHT, d.x);
    axis_position(this.body_a, this.body_b, Vector2.DOWN, d.y);
  }
}
class DampedSpringJoint2D extends Joint2D {
  constructor(a = null, b = null, anchor_a = Vector2.ZERO, anchor_b = Vector2.ZERO) {
    super(a, b);
    this.anchor_a = local(a, anchor_a);
    this.anchor_b = local(b, anchor_b);
    this.rest_length = anchor_a.distance_to(anchor_b);
    this.stiffness = 20;
    this.damping = 2;
  }
  _prepare(h) {
    super._prepare(h);
    if (![this.rest_length, this.stiffness, this.damping].every((v) => Number.isFinite(v) && v >= 0))
      throw RangeError('Invalid spring parameters');
    const a = this.body_a,
      b = this.body_b,
      pa = world(a, this.anchor_a),
      pb = world(b, this.anchor_b),
      d = pa.sub(pb),
      length = d.length();
    if (length < E) return;
    const n = d.div(length),
      k = effective(a, b, pa, pb, n),
      speed = velocity_at(a, pa).sub(velocity_at(b, pb)).dot(n);
    const j =
      (-(this.stiffness * (length - this.rest_length) + this.damping * speed) * h) /
      (1 + k * (this.damping * h + this.stiffness * h * h));
    if (Math.abs(j) > 0.1) {
      a?.wake_up?.();
      b?.wake_up?.();
    }
    pair_impulse(a, b, pa, pb, n, j);
  }
}
class RopeJoint2D extends Joint2D {
  constructor(
    a = null,
    b = null,
    anchor_a = Vector2.ZERO,
    anchor_b = Vector2.ZERO,
    length = anchor_a.distance_to(anchor_b),
  ) {
    super(a, b);
    this.anchor_a = local(a, anchor_a);
    this.anchor_b = local(b, anchor_b);
    this.length = length;
  }
  _prepare(h) {
    super._prepare(h);
    if (!Number.isFinite(this.length) || this.length < 0) throw RangeError('Invalid rope length');
    this._tension = 0;
  }
  _solve_velocity(h) {
    const a = this.body_a,
      b = this.body_b,
      pa = world(a, this.anchor_a),
      pb = world(b, this.anchor_b),
      d = pa.sub(pb),
      length = d.length();
    if (length < E) return;
    if (length - this.length > 0.05) {
      a?.wake_up?.();
      b?.wake_up?.();
    }
    const n = d.div(length),
      k = effective(a, b, pa, pb, n);
    if (!k) return;
    const speed = velocity_at(a, pa).sub(velocity_at(b, pb)).dot(n),
      error = length - this.length;
    const j = -(speed + (error > 0 ? (0.2 * error) / h : error / h)) / k;
    const next = Math.min(0, this._tension + j);
    pair_impulse(a, b, pa, pb, n, next - this._tension);
    this._tension = next;
  }
  _solve_position() {
    const d = world(this.body_a, this.anchor_a).sub(world(this.body_b, this.anchor_b)),
      length = d.length();
    if (length > this.length && length > E)
      axis_position(this.body_a, this.body_b, d.div(length), length - this.length);
  }
}
class GrooveJoint2D extends Joint2D {
  constructor(a = null, b = null, start = Vector2.ZERO, end = Vector2.RIGHT, anchor_b = Vector2.ZERO) {
    super(a, b);
    this.groove_start = local(a, start);
    this.groove_end = local(a, end);
    this.anchor_b = local(b, anchor_b);
  }
  _geometry() {
    const start = world(this.body_a, this.groove_start),
      end = world(this.body_a, this.groove_end),
      p = world(this.body_b, this.anchor_b),
      edge = end.sub(start),
      sq = edge.length_squared();
    const t = sq ? clamp(p.sub(start).dot(edge) / sq, 0, 1) : 0;
    return {
      pa: start.add(edge.mul(t)),
      pb: p,
      n: sq ? edge.normalized().orthogonal() : Vector2.RIGHT,
      t,
    };
  }
  _solve_velocity(h) {
    const { pa, pb, n, t } = this._geometry(),
      d = pa.sub(pb);
    axis_velocity(this.body_a, this.body_b, pa, pb, n, d.dot(n), h);
    const tangent = n.orthogonal().neg();
    const error = d.dot(tangent);
    const relative = velocity_at(this.body_a, pa).sub(velocity_at(this.body_b, pb)).dot(tangent);
    if ((t === 0 && (error > 0.001 || relative > 0)) || (t === 1 && (error < -0.001 || relative < 0))) {
      axis_velocity(this.body_a, this.body_b, pa, pb, tangent, error, h);
    }
  }
  _solve_position() {
    const { pa, pb, n, t } = this._geometry(),
      d = pa.sub(pb);
    axis_position(this.body_a, this.body_b, n, d.dot(n));
    if (t === 0 || t === 1) axis_position(this.body_a, this.body_b, n.orthogonal(), d.dot(n.orthogonal()));
  }
}
module.exports = {
  Joint2D,
  PinJoint2D,
  DampedSpringJoint2D,
  GrooveJoint2D,
  RopeJoint2D,
};
