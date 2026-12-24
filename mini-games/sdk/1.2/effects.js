'use strict';
const { Vector2, TAU, clamp, lerp, deg_to_rad } = require('./math');
const { Color } = require('./color');
const { Node2D } = require('./canvas');
const { Signal } = require('./signals');

class Polygon2D extends Node2D {
  constructor(points = []) {
    super();
    this.polygon = points;
    this.color = Color.WHITE;
    this.offset = new Vector2();
  }
  _draw_builtin() {
    this.draw_colored_polygon(
      this.offset.is_zero_approx() ? this.polygon : this.polygon.map((p) => p.add(this.offset)),
      this.color,
    );
  }
}
class Line2D extends Node2D {
  constructor(points = []) {
    super();
    this.points = points;
    this.width = 10;
    this.default_color = Color.WHITE;
    this.closed = false;
    this.gradient = null;
    this.width_curve = null;
    this.begin_cap_mode = 0;
    this.end_cap_mode = 0;
    this.joint_mode = 0;
  }
  add_point(p, index = -1) {
    this.points.splice(index < 0 ? this.points.length : index, 0, p.clone());
  }
  remove_point(i) {
    this.points.splice(i, 1);
  }
  clear_points() {
    this.points.length = 0;
  }
  get_point_count() {
    return this.points.length;
  }
  set_point_position(i, p) {
    this.points[i] = p.clone();
  }
  get_point_position(i) {
    return this.points[i].clone();
  }
  _cap(p, neighbor, mode, t) {
    if (!mode || !neighbor) return;
    const width = this.width * (this.width_curve?.sample(t) ?? 1);
    if (width <= 0) return;
    const color = this.gradient?.sample(t) ?? this.default_color;
    const direction = neighbor.direction_to(p);
    if (mode === Line2D.LINE_CAP_BOX) this.draw_line(p, p.add(direction.mul(width / 2)), color, width);
    else if (mode === Line2D.LINE_CAP_ROUND) {
      const ctx = this.ctx,
        angle = direction.angle();
      ctx.beginPath();
      ctx.arc(p.x, p.y, width / 2, angle - Math.PI / 2, angle + Math.PI / 2);
      ctx.fillStyle = color instanceof Color ? color.toString() : color;
      ctx.fill();
    }
  }
  _draw_builtin() {
    const points = this.closed ? [...this.points, this.points[0]] : this.points;
    if (points.length < 2 || this.width <= 0) return;
    this.ctx.lineJoin = ['miter', 'bevel', 'round'][this.joint_mode];
    this.ctx.lineCap = 'butt';
    if (!this.gradient && !this.width_curve) {
      this.draw_polyline(points, this.default_color, this.width);
    } else {
      let total = 0,
        offset = 0;
      for (let i = 1; i < points.length; i++) total += points[i].distance_to(points[i - 1]);
      if (!total) return;
      for (let i = 1; i < points.length; i++) {
        const segment = points[i].distance_to(points[i - 1]);
        const t = (offset + segment * 0.5) / total,
          width = this.width * (this.width_curve?.sample(t) ?? 1);
        offset += segment;
        if (width <= 0 || !segment) continue;
        const color = this.gradient?.sample(t) ?? this.default_color;
        this.draw_line(points[i - 1], points[i], color, width);
        if (i < points.length - 1 || this.closed) this.draw_circle(points[i], width * 0.5, color);
      }
    }
    if (!this.closed) {
      this._cap(points[0], points[1], this.begin_cap_mode, 0);
      this._cap(points.at(-1), points.at(-2), this.end_cap_mode, 1);
    }
  }
}
Object.assign(Line2D, {
  LINE_CAP_NONE: 0,
  LINE_CAP_BOX: 1,
  LINE_CAP_ROUND: 2,
  LINE_JOINT_SHARP: 0,
  LINE_JOINT_BEVEL: 1,
  LINE_JOINT_ROUND: 2,
});
class Trail2D extends Line2D {
  constructor(target = null) {
    super();
    this.target = target;
    this.length = 18;
    this.spacing = 2;
    this.begin_cap_mode = this.end_cap_mode = this.joint_mode = 2;
    this.width_curve = { sample: (t) => t };
  }
  _internal_process() {
    if (this.reduced_motion || !this.target?.is_inside_tree()) {
      this.clear_points();
      return;
    }
    const p = this.to_local(this.target.global_position),
      last = this.points.at(-1);
    if (!last || p.distance_to(last) >= this.spacing) this.add_point(p);
    const limit = clamp(Math.trunc(this.length) || 0, 0, 512);
    if (this.points.length > limit) this.points.splice(0, this.points.length - limit);
  }
}

class CPUParticles2D extends Node2D {
  constructor() {
    super();
    this.amount = 8;
    this.lifetime = 1;
    this.one_shot = false;
    this.explosiveness = 0;
    this.speed_scale = 1;
    this.emission_shape = 0;
    this.emission_sphere_radius = 1;
    this.emission_rect_extents = new Vector2(1, 1);
    this.local_coords = true;
    this.direction = new Vector2(1, 0);
    this.spread = 45;
    this.gravity = new Vector2(0, 98);
    this.initial_velocity_min = 0;
    this.initial_velocity_max = 0;
    this.angular_velocity_min = this.angular_velocity_max = 0;
    this.angle_min = this.angle_max = 0;
    this.damping_min = this.damping_max = 0;
    this.scale_amount_min = this.scale_amount_max = 1;
    this.scale_amount_curve = null;
    this.color = Color.WHITE;
    this.color_ramp = null;
    this.texture = null;
    this.particle_radius = 2;
    this.finished = new Signal();
    this.seed = 1;
    this.use_fixed_seed = false;
    this._state = 1;
    this._particles = [];
    this._emitting = true;
    this._elapsed = 0;
    this._index = 0;
    this._pending = false;
  }
  get amount() {
    return this._amount;
  }
  set amount(n) {
    this._amount = clamp(Math.trunc(n) || 1, 1, 256);
  }
  get lifetime() {
    return this._life;
  }
  set lifetime(t) {
    if (!(t > 0 && Number.isFinite(t))) throw RangeError('Invalid particle lifetime');
    this._life = t;
  }
  get emitting() {
    return this._emitting;
  }
  set emitting(value) {
    if (value && !this._emitting) this.restart();
    else this._emitting = !!value;
  }
  _internal_ready() {
    if (this._emitting) this.restart();
  }
  restart(keep_seed = false) {
    if (!this.use_fixed_seed && !keep_seed) this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    this._state = this.seed >>> 0;
    this._emitting = true;
    this._elapsed = 0;
    this._index = 0;
    this._particles = [];
    this._pending = true;
  }
  _random() {
    this._state = (Math.imul(this._state, 1664525) + 1013904223) >>> 0;
    return this._state / 4294967296;
  }
  _spawn(age) {
    const range = (a, b) => lerp(a, b, this._random());
    let p = new Vector2();
    if (this.emission_shape === 1 || this.emission_shape === 2)
      p = Vector2.from_angle(this._random() * TAU).mul(
        this.emission_sphere_radius * (this.emission_shape === 1 ? Math.sqrt(this._random()) : 1),
      );
    if (this.emission_shape === 3) p = new Vector2(range(-1, 1), range(-1, 1)).mul(this.emission_rect_extents);
    const angle = this.direction.angle() + deg_to_rad(range(-this.spread, this.spread));
    let v = Vector2.from_angle(angle).mul(range(this.initial_velocity_min, this.initial_velocity_max));
    if (!this.local_coords) {
      p = this.to_global(p);
      v = v.rotated(this.global_rotation);
    }
    const particle = {
      p,
      v,
      t: 0,
      r: deg_to_rad(range(this.angle_min, this.angle_max)),
      turn: deg_to_rad(range(this.angular_velocity_min, this.angular_velocity_max)),
      size: range(this.scale_amount_min, this.scale_amount_max),
      damp: range(this.damping_min, this.damping_max),
    };
    if (this._integrate(particle, age)) this._particles.push(particle);
  }
  _integrate(p, t) {
    p.t += t;
    if (p.t >= this.lifetime) return false;
    p.v = p.v.add(this.gravity.mul(t)).move_toward(Vector2.ZERO, Math.max(0, p.damp) * t);
    p.p = p.p.add(p.v.mul(t));
    p.r += p.turn * t;
    return true;
  }
  _internal_process(delta) {
    const dt = delta * clamp(this.speed_scale, 0, 100);
    if (!dt) return;
    this._particles = this.reduced_motion ? [] : this._particles.filter((p) => this._integrate(p, dt));
    if (this.emitting) {
      this._elapsed += dt;
      const span = (this.lifetime * (1 - clamp(this.explosiveness, 0, 1))) / this.amount;
      let budget = 512;
      while (this._emitting && budget-- > 0) {
        const at = this._index * span;
        if (at > this._elapsed) break;
        if (!this.reduced_motion && this._particles.length < this.amount) this._spawn(this._elapsed - at);
        if (++this._index === this.amount) {
          if (this.one_shot) {
            this._emitting = false;
            break;
          }
          this._index = 0;
          this._elapsed -= this.lifetime;
          if (this._elapsed < 0) break;
          this._elapsed %= this.lifetime;
        }
      }
    }
    if (this.one_shot && this._pending && !this._emitting && !this._particles.length) {
      this._pending = false;
      this.finished.emit();
    }
  }
  _draw_builtin() {
    if (this.reduced_motion) return;
    const ctx = this.ctx,
      tint =
        typeof this.color === 'string' && (this.color_ramp || this.texture)
          ? Color.from_string(this.color, Color.WHITE)
          : this.color,
      inv = this.local_coords ? null : this.global_transform.affine_inverse();
    for (const p of this._particles) {
      const f = clamp(p.t / this.lifetime, 0, 1),
        scale = p.size * (this.scale_amount_curve?.sample(f) ?? 1);
      if (scale <= 0) continue;
      const position = inv ? inv.xform(p.p) : p.p;
      const color = this.color_ramp ? this.color_ramp.sample(f).mul(tint) : tint;
      if (this.texture) {
        ctx.save();
        ctx.translate(position.x, position.y);
        ctx.rotate(p.r);
        ctx.scale(scale, scale);
        ctx.globalAlpha *= color.a ?? 1;
        ctx.drawImage(this.texture, -this.texture.width / 2, -this.texture.height / 2);
        ctx.restore();
      } else this.draw_circle(position, this.particle_radius * scale, color);
    }
  }
}
Object.assign(CPUParticles2D, {
  EMISSION_SHAPE_POINT: 0,
  EMISSION_SHAPE_SPHERE: 1,
  EMISSION_SHAPE_SPHERE_SURFACE: 2,
  EMISSION_SHAPE_RECTANGLE: 3,
});

class Feedback2D {
  constructor(node) {
    this.node = node;
    this._active = new WeakMap();
  }
  tone(hz) {
    if (Number.isFinite(hz) && hz >= 40 && hz <= 10000) this.node.game.tone?.(hz);
  }
  _animate(target, property, frames) {
    let active = this._active.get(target);
    if (!active) {
      active = new Map();
      this._active.set(target, active);
    }
    const last = active.get(property),
      base = last?.base ?? target[property].clone();
    last?.tween.kill();
    target[property] = base;
    if (target.reduced_motion) {
      active.delete(property);
      return;
    }
    const tween = target.create_tween().set_trans(4).set_ease(1);
    active.set(property, { tween, base });
    for (const [point, seconds] of frames) tween.tween_property(target, property, point(base), seconds);
    tween.finished.once(() => active.delete(property));
    return tween;
  }
  pop(target, factor = 1.15) {
    return this._animate(target, 'scale', [
      [(s) => s.mul(factor), 0.06],
      [(s) => s, 0.13],
    ]);
  }
  shake(target, pixels = 5) {
    return this._animate(
      target,
      'position',
      [-1, 0.75, -0.45, 0.2, 0].map((v) => [(p) => p.add(new Vector2(v * pixels, 0)), 0.035]),
    );
  }
  burst(at, color = Color.WHITE, amount = 12) {
    if (this.node.reduced_motion) return null;
    const p = new CPUParticles2D();
    p.position = at;
    p.amount = amount;
    p.lifetime = 0.38;
    p.one_shot = true;
    p.explosiveness = 1;
    p.initial_velocity_min = 34;
    p.initial_velocity_max = 118;
    p.gravity = new Vector2(0, 150);
    p.spread = 180;
    p.particle_radius = 3;
    p.color = color;
    p.scale_amount_curve = { sample: (t) => 1 - t * t };
    p.finished.once(() => p.queue_free());
    this.node.add_child(p);
    return p;
  }
}
module.exports = { Polygon2D, Line2D, Trail2D, CPUParticles2D, Feedback2D };
