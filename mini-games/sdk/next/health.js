'use strict';
const { Signal } = require('./signals');
const { ProgressBar } = require('./gui');
function amount(value) {
  if (!Number.isFinite(value) || value < 0) throw RangeError('Expected a finite nonnegative amount');
  return value;
}
class HealthComponent {
  constructor(maximum = 100, value = maximum) {
    if (amount(maximum) === 0) throw RangeError('Maximum health must be positive');
    this.maximum = maximum;
    this.value = Math.min(maximum, amount(value));
    this.changed = new Signal();
    this.damaged = new Signal();
    this.depleted = new Signal();
  }
  get alive() { return this.value > 0; }
  get ratio() { return this.value / this.maximum; }
  damage(value, source = null) {
    const before = this.value;
    this.value = Math.max(0, before - amount(value));
    const taken = before - this.value;
    if (taken) {
      this.changed.emit(this.value, this.maximum);
      this.damaged.emit(taken, source);
      if (!this.alive) this.depleted.emit(source);
    }
    return taken;
  }
  heal(value) {
    const before = this.value;
    this.value = Math.min(this.maximum, before + amount(value));
    if (before !== this.value) this.changed.emit(this.value, this.maximum);
    return this.value - before;
  }
  set_maximum(value, preserve_ratio = false) {
    if (amount(value) === 0) throw RangeError('Maximum health must be positive');
    const next = preserve_ratio ? this.ratio * value : Math.min(this.value, value);
    this.maximum = value;
    this.value = next;
    this.changed.emit(this.value, this.maximum);
  }
  reset(value = this.maximum) {
    this.value = Math.min(this.maximum, amount(value));
    this.changed.emit(this.value, this.maximum);
  }
  dispose() { this.changed.clear(); this.damaged.clear(); this.depleted.clear(); }
}
class HealthBar2D extends ProgressBar {
  constructor(health = null) {
    super();
    this.show_percentage = false;
    this.step = 0;
    this._sync_health = () => {
      this.max_value = this.health.maximum;
      this.value = this.health.value;
    };
    if (health) this.bind(health);
  }
  bind(health) {
    this.unbind();
    this.health = health;
    health.changed.connect(this._sync_health);
    this._sync_health();
    return this;
  }
  unbind() { this.health?.changed.disconnect(this._sync_health); this.health = null; }
  _exit_tree() { this.unbind(); }
  free() { this.unbind(); super.free(); }
}
module.exports = { HealthComponent, HealthBar2D };
