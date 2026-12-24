'use strict';
const { Vector2, clamp } = require('./math');
const { Node2D } = require('./canvas');

function seconds(value, max = 10) {
  if (!Number.isFinite(value) || value < 0 || value > max) throw RangeError('Invalid feedback duration');
  return value;
}
function point(value) {
  if (!Number.isFinite(value?.x) || !Number.isFinite(value?.y)) throw TypeError('Expected a finite position');
  return new Vector2(value);
}
class HitStop {
  constructor({ reduced_motion = false, max_duration = 0.15 } = {}) {
    this.reduced_motion = !!reduced_motion;
    this.max_duration = seconds(max_duration, 1);
    this.remaining = 0; this.scale = 1; this.disposed = false;
  }
  trigger(duration = 0.045, scale = 0) {
    seconds(duration, 1);
    if (!Number.isFinite(scale) || scale < 0 || scale > 1) throw RangeError('Invalid hit stop scale');
    if (this.disposed || this.reduced_motion) return;
    if (!this.remaining) this.scale = scale;
    else this.scale = Math.min(this.scale, scale);
    this.remaining = Math.max(this.remaining, Math.min(duration, this.max_duration));
  }
  advance(delta) {
    seconds(delta, 600);
    if (this.disposed || this.reduced_motion) { this.reset(); return delta; }
    const frozen = Math.min(delta, this.remaining), scale = this.scale;
    this.remaining = Math.max(0, this.remaining - delta);
    if (!this.remaining) this.scale = 1;
    return delta - frozen * (1 - scale);
  }
  reset() { this.remaining = 0; this.scale = 1; }
  dispose() { this.reset(); this.disposed = true; }
}
class CameraShake {
  constructor(camera, { reduced_motion = null } = {}) {
    if (!camera?.offset) throw TypeError('Expected a camera with a Vector2 offset');
    this.camera = camera; this.reduced_motion = reduced_motion;
    this._offset = new Vector2(); this._time = 0; this._remaining = 0; this._duration = 0; this._strength = 0;
    this.disposed = false;
  }
  trigger(strength = 4, duration = 0.18) {
    seconds(duration, 2);
    if (!Number.isFinite(strength) || strength < 0 || strength > 64) throw RangeError('Invalid shake strength');
    if (this.disposed || (this.reduced_motion ?? this.camera.reduced_motion)) return;
    this._strength = Math.max(this._strength, strength);
    this._remaining = Math.max(this._remaining, duration);
    this._duration = Math.max(this._duration, this._remaining);
  }
  _remove() {
    if (this.camera?.offset) this.camera.offset = this.camera.offset.sub(this._offset);
    this._offset = new Vector2();
  }
  advance(delta) {
    seconds(delta, 600);
    if (this.disposed) return;
    this._remove();
    if (this.camera._freed || (this.reduced_motion ?? this.camera.reduced_motion)) return this.reset();
    this._remaining = Math.max(0, this._remaining - delta); this._time += delta;
    if (!this._remaining) { this._duration = this._strength = 0; return; }
    const level = this._strength * (this._remaining / this._duration) ** 2;
    this._offset = new Vector2(Math.sin(this._time * 137) * level, Math.sin(this._time * 173 + 1.1) * level);
    this.camera.offset = this.camera.offset.add(this._offset);
  }
  reset() { this._remove(); this._remaining = this._duration = this._strength = this._time = 0; }
  dispose() { this.reset(); this.disposed = true; this.camera = null; }
}
class HitFeedback2D extends Node2D {
  constructor({ hit_stop = null, camera_shake = null, reduced_motion = null, capacity = 32 } = {}) {
    super();
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 128) throw RangeError('Invalid hit capacity');
    this.hit_stop = hit_stop; this.camera_shake = camera_shake; this.motion_reduced = reduced_motion;
    this.capacity = capacity; this._hits = []; this.disposed = false;
  }
  trigger(position, { strength = 1, duration = 0.12, color = '#fff2c2', stop_seconds = 0.035 } = {}) {
    point(position); seconds(duration, 2); seconds(stop_seconds, 1);
    if (!Number.isFinite(strength) || strength < 0 || strength > 8) throw RangeError('Invalid hit strength');
    if (this.disposed) return;
    const reduced = this.motion_reduced ?? this.reduced_motion;
    this._hits.push({ position: point(position), strength, duration: Math.max(0.001, duration), age: 0, color, reduced });
    if (this._hits.length > this.capacity) this._hits.shift();
    if (!reduced) {
      this.hit_stop?.trigger(stop_seconds);
      this.camera_shake?.trigger(3 * strength, Math.min(0.3, duration * 1.5));
    }
  }
  advance(delta) {
    seconds(delta, 600);
    if (this.disposed) return;
    for (const hit of this._hits) hit.age += delta;
    this._hits = this._hits.filter((hit) => hit.age < hit.duration);
  }
  _internal_process(delta) { this.advance(delta); }
  _draw_builtin() {
    for (const hit of this._hits) {
      const t = hit.age / hit.duration, reduced = hit.reduced || (this.motion_reduced ?? this.reduced_motion);
      const radius = (reduced ? 8 : 6 + t * 22) * Math.max(0.2, hit.strength);
      this.draw_circle(hit.position, radius, hit.color, false, Math.max(1, (1 - t) * 3));
      if (!reduced) for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3, direction = new Vector2(Math.cos(angle), Math.sin(angle));
        this.draw_line(hit.position.add(direction.mul(radius + 3)), hit.position.add(direction.mul(radius + 8 * (1 - t))), hit.color, 2);
      }
    }
  }
  clear() { this._hits.length = 0; }
  _internal_exit() { this.clear(); this.camera_shake?.reset(); this.hit_stop?.reset(); }
  free() { this.dispose(); super.free(); }
  dispose() { this._internal_exit(); this.disposed = true; this.camera_shake = this.hit_stop = null; }
}
class RewardFly2D extends Node2D {
  constructor({ reduced_motion = null, capacity = 64 } = {}) {
    super();
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 256) throw RangeError('Invalid reward capacity');
    this.motion_reduced = reduced_motion; this.capacity = capacity; this._items = []; this.disposed = false;
  }
  launch(from, to, { duration = 0.48, color = '#ffd875', count = 5 } = {}) {
    from = point(from); to = point(to); seconds(duration, 4);
    if (!Number.isInteger(count) || count < 1 || count > 32) throw RangeError('Invalid reward count');
    if (this.disposed) return;
    const reduced = this.motion_reduced ?? this.reduced_motion;
    for (let i = 0; i < (reduced ? 1 : count); i++) {
      const bend = new Vector2((i % 2 ? -1 : 1) * (18 + i * 4), -42 - i * 5);
      this._items.push({ from: from.clone(), to: to.clone(), position: reduced ? to.clone() : from.clone(),
        control: from.lerp(to, 0.5).add(bend), duration: Math.max(0.001, duration), age: -i * 0.025, color, reduced });
    }
    if (this._items.length > this.capacity) this._items.splice(0, this._items.length - this.capacity);
  }
  advance(delta) {
    seconds(delta, 600);
    if (this.disposed) return;
    for (const item of this._items) {
      item.age += delta;
      const t = clamp(item.age / item.duration, 0, 1), u = 1 - (1 - t) ** 2;
      item.position = item.reduced || (this.motion_reduced ?? this.reduced_motion) ? item.to.clone() :
        item.from.mul((1 - u) ** 2).add(item.control.mul(2 * (1 - u) * u)).add(item.to.mul(u * u));
    }
    this._items = this._items.filter((item) => item.age < item.duration);
  }
  _internal_process(delta) { this.advance(delta); }
  _draw_builtin() {
    for (const item of this._items) if (item.age >= 0)
      this.draw_circle(item.position, Math.max(1, 4 * (1 - clamp(item.age / item.duration, 0, 1) * 0.5)), item.color);
  }
  clear() { this._items.length = 0; }
  _internal_exit() { this.clear(); }
  free() { this.dispose(); super.free(); }
  dispose() { this.clear(); this.disposed = true; }
}
module.exports = { HitStop, CameraShake, HitFeedback2D, RewardFly2D };
