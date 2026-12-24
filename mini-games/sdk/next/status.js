'use strict';
const { Signal } = require('./signals');
class StatusEffect {
  constructor(id, options = {}) {
    if (typeof id !== 'string' || !id) throw TypeError('Status needs an id');
    this.id = id;
    this.duration = options.duration ?? 1;
    this.max_stacks = options.max_stacks ?? 1;
    this.policy = options.policy ?? 'refresh';
    this.interval = options.interval ?? 0;
    this.modifiers = Object.freeze({ ...options.modifiers });
    if (!Number.isFinite(this.duration) || this.duration <= 0 ||
        !Number.isInteger(this.max_stacks) || this.max_stacks < 1 || this.max_stacks > 100 ||
        !Number.isFinite(this.interval) || this.interval < 0 ||
        !['refresh', 'replace', 'stack'].includes(this.policy) ||
        Object.values(this.modifiers).some((v) => !Number.isFinite(v) || v < 0))
      throw RangeError('Invalid status definition');
    Object.freeze(this);
  }
}
class StatusStack {
  constructor() {
    this.effects = new Map();
    this.changed = new Signal();
    this.ticked = new Signal();
    this.expired = new Signal();
  }
  add(effect, source = null) {
    if (!(effect instanceof StatusEffect)) throw TypeError('Expected StatusEffect');
    const old = this.effects.get(effect.id);
    const stacks = old && effect.policy === 'stack' ? Math.min(effect.max_stacks, old.stacks + 1) : 1;
    const entry = {
      effect, source, stacks: old && effect.policy === 'refresh' ? Math.min(old.stacks, effect.max_stacks) : stacks,
      left: effect.duration, until_tick: effect.policy === 'replace' ? effect.interval : old?.until_tick ?? effect.interval,
    };
    this.effects.set(effect.id, entry);
    this.changed.emit(effect.id, entry.stacks);
    return entry.stacks;
  }
  has(id) { return this.effects.has(id); }
  count(id) { return this.effects.get(id)?.stacks ?? 0; }
  multiplier(stat) {
    let value = 1;
    for (const { effect, stacks } of this.effects.values()) value *= (effect.modifiers[stat] ?? 1) ** stacks;
    return value;
  }
  remove(id) {
    if (!this.effects.delete(id)) return false;
    this.changed.emit(id, 0);
    return true;
  }
  advance(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid time step');
    for (const [id, entry] of [...this.effects]) {
      if (this.effects.get(id) !== entry) continue;
      const elapsed = Math.min(dt, entry.left);
      entry.left = Math.max(0, entry.left - dt);
      if (entry.effect.interval > 0) {
        entry.until_tick -= elapsed;
        const count = entry.until_tick <= 1e-9
          ? Math.max(0, Math.floor((1e-9 - entry.until_tick) / entry.effect.interval) + 1) : 0;
        entry.until_tick += count * entry.effect.interval;
        if (count) this.ticked.emit(id, entry.stacks, entry.source, count);
      }
      if (entry.left <= 1e-9 && this.effects.get(id) === entry) {
        this.remove(id);
        this.expired.emit(id, entry.source);
      }
    }
  }
  clear() { for (const id of [...this.effects.keys()]) this.remove(id); }
  dispose() { this.effects.clear(); this.changed.clear(); this.ticked.clear(); this.expired.clear(); }
}
module.exports = { StatusEffect, StatusStack };
