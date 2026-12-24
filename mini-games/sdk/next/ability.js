'use strict';
const { Signal } = require('./signals');
const { Button } = require('./gui');
class Cooldown {
  constructor(seconds = 1) {
    if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('Invalid cooldown duration');
    this.duration = seconds;
    this.time_left = 0;
    this.changed = new Signal();
    this.finished = new Signal();
  }
  get ready() { return this.time_left <= 0; }
  get progress() { return this.duration ? 1 - this.time_left / this.duration : 1; }
  use() {
    if (!this.ready) return false;
    this.time_left = this.duration;
    this.changed.emit(this.time_left, this.progress);
    return true;
  }
  advance(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid time step');
    if (this.ready || !dt) return;
    this.time_left = Math.max(0, this.time_left - dt);
    this.changed.emit(this.time_left, this.progress);
    if (this.ready) this.finished.emit();
  }
  reset() { this.time_left = 0; this.changed.emit(0, 1); }
  dispose() { this.changed.clear(); this.finished.clear(); }
}
class AbilityButton extends Button {
  constructor(text = '', cooldown = null) {
    super(text);
    this.activated = new Signal();
    this._sync_cooldown = () => { this.disabled = !this.cooldown.ready; };
    this.pressed.connect(() => { if (!this.disabled) this.activated.emit(); });
    if (cooldown) this.bind(cooldown);
  }
  bind(cooldown) {
    this.unbind();
    this.cooldown = cooldown;
    cooldown.changed.connect(this._sync_cooldown);
    this._sync_cooldown();
    return this;
  }
  unbind() { this.cooldown?.changed.disconnect(this._sync_cooldown); this.cooldown = null; }
  get cooldown_ratio() { return this.cooldown?.progress ?? 1; }
  _exit_tree() { this.unbind(); }
  free() { this.unbind(); super.free(); }
}
module.exports = { Cooldown, AbilityButton };
