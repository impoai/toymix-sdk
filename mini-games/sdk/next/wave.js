'use strict';
const { Signal } = require('./signals');
class WaveSpawner {
  constructor() {
    this.spawned = new Signal();
    this.completed = new Signal();
    this.cleared = new Signal();
    this.reset();
  }
  start(events) {
    const next = events.map((event, index) => {
      if (!Number.isFinite(event.at) || event.at < 0) throw RangeError('Invalid spawn time');
      return { ...event, order: index };
    }).sort((a, b) => a.at - b.at || a.order - b.order);
    this.reset();
    this.events = next;
    this.running = true;
  }
  track(token) { this.active.add(token); return token; }
  retire(token) { this.active.delete(token); this._check_clear(); }
  advance(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid time step');
    if (!this.running) return;
    this.elapsed += dt;
    while (this.cursor < this.events.length && this.events[this.cursor].at <= this.elapsed + 1e-9) {
      const event = this.events[this.cursor++];
      this.spawned.emit(event);
      if (!this.running) return;
    }
    if (this.cursor === this.events.length && !this.exhausted) {
      this.exhausted = true;
      this.completed.emit();
    }
    this._check_clear();
  }
  _check_clear() {
    if (this.running && this.exhausted && !this.active.size) {
      this.running = false;
      this.cleared.emit();
    }
  }
  reset() {
    this.events = []; this.active = new Set(); this.elapsed = 0;
    this.cursor = 0; this.exhausted = false; this.running = false;
  }
  dispose() { this.reset(); this.spawned.clear(); this.completed.clear(); this.cleared.clear(); }
}
module.exports = { WaveSpawner };
