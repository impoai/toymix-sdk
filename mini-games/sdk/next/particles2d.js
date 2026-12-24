'use strict';
const { Node2D } = require('./canvas');

const finite = (n, fallback, min, max) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
class ParticlePool2D {
  constructor(capacity = 128, seed = 1) {
    this.capacity = Math.trunc(finite(capacity, 128, 1, 2048));
    this._state = seed >>> 0;
    this._slots = Array.from({ length: this.capacity }, () => ({ active: false }));
    this._cursor = 0;
    this.active_count = 0;
    this.dropped_count = 0;
    this.reduced_motion = false;
    this._disposed = false;
  }
  _random() {
    this._state = (Math.imul(this._state, 1664525) + 1013904223) >>> 0;
    return this._state / 4294967296;
  }
  emit(position, options = {}) {
    if (this._disposed) throw Error('Particle pool is disposed');
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) throw TypeError('Invalid particle position');
    if (this.reduced_motion) return 0;
    const requested = Math.trunc(finite(options.count, 8, 0, 2048));
    const count = Math.min(requested, this.capacity - this.active_count);
    const lifetime = finite(options.lifetime, 0.6, 0.01, 30);
    const speed = finite(options.speed, 70, 0, 2000);
    const direction = finite(options.direction, -Math.PI / 2, -1000, 1000);
    const spread = finite(options.spread, Math.PI, 0, Math.PI);
    let spawned = 0;
    for (let i = 0; i < this.capacity && spawned < count; i++) {
      const slot = this._slots[this._cursor];
      this._cursor = (this._cursor + 1) % this.capacity;
      if (slot.active) continue;
      const a = direction + (this._random() * 2 - 1) * spread;
      const velocity = speed * (0.55 + this._random() * 0.45);
      Object.assign(slot, {
        active: true, x: position.x, y: position.y,
        vx: Math.cos(a) * velocity, vy: Math.sin(a) * velocity,
        gravity: finite(options.gravity, 60, -2000, 2000),
        drag: finite(options.drag, 0.6, 0, 100),
        size: finite(options.size, 3, 0.1, 64),
        color: options.color ?? '#ffe8a0', age: 0, lifetime,
      });
      spawned++;
    }
    this.active_count += spawned; this.dropped_count += requested - spawned;
    return spawned;
  }
  update(delta, reducedMotion = false) {
    if (this._disposed) return;
    if (!Number.isFinite(delta) || delta < 0) throw RangeError('Invalid particle delta');
    this.reduced_motion = !!reducedMotion;
    if (this.reduced_motion) { this.clear(); return; }
    for (const p of this._slots) {
      if (!p.active) continue;
      const dt = Math.min(delta, p.lifetime - p.age);
      p.age += delta;
      if (p.age >= p.lifetime) { p.active = false; this.active_count--; continue; }
      const drag = p.drag, decay = Math.exp(-drag * dt);
      if (drag > 1e-6) {
        const terminal = p.gravity / drag;
        p.x += p.vx * (1 - decay) / drag;
        p.y += terminal * dt + (p.vy - terminal) * (1 - decay) / drag;
        p.vx *= decay; p.vy = terminal + (p.vy - terminal) * decay;
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt + p.gravity * dt * dt / 2; p.vy += p.gravity * dt;
      }
    }
  }
  draw(ctx) {
    if (this._disposed || this.reduced_motion) return;
    ctx.save();
    const opacity = ctx.globalAlpha;
    try {
      for (const p of this._slots) {
        if (!p.active) continue;
        const alpha = 1 - p.age / p.lifetime;
        ctx.globalAlpha = opacity * alpha;
        ctx.fillStyle = String(p.color); ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.3 + alpha * 0.7), 0, Math.PI * 2); ctx.fill();
      }
    } finally { ctx.restore(); }
  }
  snapshot() {
    return this._slots.filter((p) => p.active).map((p) => ({ ...p }));
  }
  clear() { for (const p of this._slots) p.active = false; this.active_count = 0; }
  dispose() { this.clear(); this._slots.length = 0; this._disposed = true; }
}
class PooledParticles2D extends Node2D {
  constructor(capacity = 128, seed = 1) {
    super(); this.pool = new ParticlePool2D(capacity, seed);
  }
  emit(position, options = {}) {
    this.pool.reduced_motion = this.reduced_motion;
    return this.pool.emit(position, options);
  }
  _internal_process(delta) { this.pool.update(delta, this.reduced_motion); }
  _draw_builtin() { this.pool.draw(this.ctx); }
  _exit_tree() { this.pool.clear(); }
}
class RibbonTrail2D extends Node2D {
  constructor(target = null) {
    super();
    this.target = target;
    this.max_points = 64; this.lifetime = 0.4; this.spacing = 2;
    this.width = 10; this.color = '#9ae9db';
    this._points = []; this._clock = 0;
  }
  clear() { this._points.length = 0; }
  _internal_process(delta) {
    if (!Number.isFinite(delta) || delta < 0) return;
    this._clock += delta;
    if (this.reduced_motion || !this.target || this.target._freed) { this.clear(); return; }
    const lifetime = finite(this.lifetime, 0.4, 0.01, 10);
    this._points = this._points.filter((p) => this._clock - p.t < lifetime);
    const position = this.to_local(this.target.global_position), last = this._points.at(-1);
    if (!last || Math.hypot(last.x - position.x, last.y - position.y) >= finite(this.spacing, 2, 0.1, 1000))
      this._points.push({ x: position.x, y: position.y, t: this._clock });
    const limit = Math.trunc(finite(this.max_points, 64, 2, 512));
    if (this._points.length > limit) this._points.splice(0, this._points.length - limit);
  }
  _draw_builtin() {
    const ctx = this.ctx, lifetime = finite(this.lifetime, 0.4, 0.01, 10);
    ctx.save();
    try {
      ctx.strokeStyle = String(this.color); ctx.lineCap = ctx.lineJoin = 'round';
      for (let i = 1; i < this._points.length; i++) {
        const a = this._points[i - 1], b = this._points[i];
        const f = Math.max(0, 1 - (this._clock - a.t) / lifetime);
        ctx.lineWidth = finite(this.width, 10, 0.1, 128) * f;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    } finally { ctx.restore(); }
  }
  _exit_tree() { this.clear(); }
}
module.exports = { ParticlePool2D, PooledParticles2D, RibbonTrail2D };
