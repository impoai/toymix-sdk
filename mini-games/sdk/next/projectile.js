'use strict';
const { Node2D } = require('./canvas');
const { Vector2 } = require('./math');
const { Signal } = require('./signals');
const { Targeting2D } = require('./targeting');
class Projectile2D extends Node2D {
  constructor() {
    super();
    this.auto_process = true;
    this.radius = 3;
    this.pierce = 0;
    this.homing = null;
    this.target_radius = (target) => target.radius ?? 0;
    this.predicate = () => true;
    this.targets = () => [];
    this.hit = new Signal();
    this.expired = new Signal();
    this.active = false;
    this._hits = new Set();
  }
  launch(position, velocity, lifetime = 2) {
    if (![position.x, position.y, velocity.x, velocity.y, lifetime].every(Number.isFinite) || lifetime <= 0)
      throw RangeError('Invalid projectile');
    if (!Number.isFinite(this.radius) || this.radius < 0 || !Number.isInteger(this.pierce) || this.pierce < 0 || this.pierce > 128)
      throw RangeError('Invalid projectile radius or pierce count');
    this.global_position = new Vector2(position.x, position.y);
    this.velocity = new Vector2(velocity.x, velocity.y);
    this.time_left = lifetime;
    this.active = true;
    this._remaining_hits = Math.max(1, Math.floor(this.pierce) + 1);
    this._hits.clear();
    return this;
  }
  advance(dt, targets = this.targets()) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid time step');
    if (!this.active || !dt) return;
    const elapsed = Math.min(dt, this.time_left), start = this.global_position.clone();
    if (this.homing && this.predicate(this.homing)) {
      const p = this.homing.global_position ?? this.homing.position ?? this.homing;
      const dx = p.x - start.x, dy = p.y - start.y, distance = Math.hypot(dx, dy);
      if (distance) this.velocity = new Vector2(dx / distance, dy / distance).mul(this.velocity.length());
    }
    const end = start.add(this.velocity.mul(elapsed));
    const hits = [];
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      if (this._hits.has(target) || !this.predicate(target)) continue;
      const t = Targeting2D.segment_hit(start, end, target, this.radius + this.target_radius(target));
      if (t !== null) hits.push({ target, t, index: i });
    }
    hits.sort((a, b) => a.t - b.t || a.index - b.index);
    for (const { target, t } of hits) {
      if (!this.active) break;
      if (!this.predicate(target)) continue;
      this.global_position = start.lerp(end, t);
      this._hits.add(target);
      this._remaining_hits--;
      this.hit.emit(target, this.global_position.clone());
      if (this._remaining_hits <= 0) this.expire('hit');
    }
    if (this.active) {
      this.global_position = end;
      this.time_left = Math.max(0, this.time_left - elapsed);
      if (this.time_left <= 1e-9) this.expire('timeout');
    }
  }
  expire(reason = 'cancelled') {
    if (!this.active) return;
    this.active = false;
    this.expired.emit(reason);
  }
  _physics_process(dt) { if (this.auto_process) this.advance(dt); }
  _exit_tree() { this.expire(); this._hits.clear(); }
  free() { this.expire(); this._hits.clear(); super.free(); }
}
module.exports = { Projectile2D };
