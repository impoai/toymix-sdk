'use strict';

/* @license MIT
Easing functions adapted from Godot scene/animation/easing_equations.h.
Copyright (c) 2001 Robert Penner. The MIT license is included in math.js.
*/

const { PI, TAU } = require('./math');
const { Signal, valueAt, mixValues } = require('./signals');

function bounce(t) {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) return 7.5625 * (t - 1.5 / 2.75) ** 2 + 0.75;
  if (t < 2.5 / 2.75) return 7.5625 * (t - 2.25 / 2.75) ** 2 + 0.9375;
  return 7.5625 * (t - 2.625 / 2.75) ** 2 + 0.984375;
}
function transition(t, trans, ease) {
  if (!trans) return t;
  if (trans === 1) {
    if (ease === 2) return (1 - Math.cos(t * PI)) / 2;
    if (ease === 0) return 1 - Math.cos((t * PI) / 2);
    if (ease === 1) return Math.sin((t * PI) / 2);
  }
  if (trans === 5) {
    if (ease === 0) return t === 0 ? 0 : 2 ** (10 * t - 10) - 0.001;
    if (ease === 1) return t === 1 ? 1 : 1.001 * (1 - 2 ** (-10 * t));
    if (ease === 2)
      return t === 0 || t === 1
        ? t
        : t < 0.5
          ? 0.5 * 2 ** (20 * t - 10) - 0.0005
          : 0.50025 * (2 - 2 ** (10 - 20 * t));
  }
  if (ease === 3) return t < 0.5 ? transition(t * 2, trans, 1) / 2 : 0.5 + transition(2 * t - 1, trans, 0) / 2;
  const out = (x) => {
    switch (trans) {
      case 2:
        return 1 - (1 - x) ** 5;
      case 3:
        return 1 - (1 - x) ** 4;
      case 4:
        return 1 - (1 - x) ** 2;
      case 6:
        return x === 0 || x === 1 ? x : 1 - 2 ** (-10 * x) * Math.cos((x * TAU) / (ease === 2 ? 0.45 : 0.3));
      case 7:
        return 1 - (1 - x) ** 3;
      case 8:
        return Math.sqrt(1 - (x - 1) ** 2);
      case 9:
        return bounce(x);
      case 10: {
        const s = 1.70158 * (ease === 2 ? 1.525 : 1);
        return 1 + (x - 1) ** 2 * ((s + 1) * (x - 1) + s);
      }
      case 11: {
        const s = 1 - x;
        return (Math.sin(x * PI * (0.2 + 2.5 * x ** 3)) * s ** 2.2 + x) * (1 + 1.2 * s);
      }
      default:
        throw RangeError('Unknown tween transition');
    }
  };
  if (ease === 0) return 1 - out(1 - t);
  if (ease === 1) return out(t);
  return t < 0.5 ? (1 - out(1 - 2 * t)) / 2 : (1 + out(2 * t - 1)) / 2;
}
const plus = (a, b) => (typeof a === 'number' ? a + b : a.add(b));
function duration(value) {
  if (!(value >= 0 && Number.isFinite(value))) throw RangeError('Expected finite nonnegative seconds');
  return value;
}
class Transition {
  set_trans(type) {
    this.trans = type;
    return this;
  }
  set_ease(type) {
    this.ease = type;
    return this;
  }
}
class Tweener extends Transition {
  constructor(owner, seconds, options) {
    super();
    this.duration = duration(seconds);
    this.delay = 0;
    this.trans = owner.trans;
    this.ease = owner.ease;
    this.finished = new Signal();
    Object.assign(this, options);
  }
  set_delay(seconds) {
    this.delay = duration(seconds);
    return this;
  }
  from(value) {
    this.initial = value;
    return this;
  }
  from_current() {
    return this.from(this.property.read());
  }
  as_relative() {
    this.relative = true;
    return this;
  }
  set_custom_interpolator(fn) {
    this.custom = fn;
    return this;
  }
  _start() {
    this.done = false;
    this.elapsed = 0;
    if (!this.property) return;
    const start = this.initial ?? this.property.read();
    if (start == null) throw TypeError('Missing tween property');
    this.begin = start.clone?.() ?? start;
    this.end = this.relative ? plus(this.begin, this.value) : this.value;
  }
  _step(delta) {
    if (this.done) return delta;
    if (this.target?._freed) {
      this.done = true;
      return delta;
    }
    this.elapsed += delta;
    if (this.elapsed + 1e-12 < this.delay) return -1;
    const t = Math.max(0, this.elapsed - this.delay);
    const done = t + 1e-12 >= this.duration;
    if (this.property || this.method) {
      let k = done ? 1 : transition(t / this.duration, this.trans, this.ease);
      if (this.custom) k = this.custom(k);
      const value = mixValues(this.begin, this.end, k);
      if (this.property) this.property.write(value);
      else this.method(value);
    }
    if (!done) return -1;
    this.done = true;
    this.callback?.();
    this.finished.emit();
    return Math.max(0, t - this.duration);
  }
}
class Tween extends Transition {
  constructor() {
    super();
    this.trans = 0;
    this.ease = 2;
    this.finished = new Signal();
    this.loop_finished = new Signal();
    this.step_finished = new Signal();
    this._groups = [];
    this._loops = 1;
    this._speed = 1;
    this._parallel = false;
    this._defaultParallel = false;
    this._running = true;
    this._valid = true;
    this._reset();
  }
  static interpolate_value(initial, delta, elapsed, seconds, trans, ease) {
    const end = plus(initial, delta);
    return mixValues(initial, end, seconds === 0 ? 1 : transition(elapsed / seconds, trans, ease));
  }
  _reset() {
    this._index = 0;
    this._began = false;
    this._elapsed = 0;
    this._loopsDone = 0;
    this._started = false;
  }
  _add(step) {
    if (!this._valid || this._started) throw Error('Define tween steps before playback starts');
    if (!this._parallel || !this._groups.length) this._groups.push([]);
    this._groups[this._groups.length - 1].push(step);
    this._parallel = this._defaultParallel;
    return step;
  }
  tween_property(target, property, to, seconds) {
    return this._add(new Tweener(this, seconds, { target, property: valueAt(target, property), value: to }));
  }
  tween_method(method, from, to, seconds) {
    return this._add(new Tweener(this, seconds, { method, begin: from, end: to }));
  }
  tween_callback(callback) {
    return this._add(new Tweener(this, 0, { callback }));
  }
  tween_interval(seconds) {
    return this._add(new Tweener(this, seconds));
  }
  parallel() {
    this._parallel = true;
    return this;
  }
  chain() {
    this._parallel = false;
    return this;
  }
  set_parallel(enable = true) {
    this._defaultParallel = this._parallel = enable;
    return this;
  }
  set_loops(count = 0) {
    if (!Number.isInteger(count) || count < 0) throw RangeError('Invalid loop count');
    this._loops = count;
    return this;
  }
  set_speed_scale(speed) {
    this._speed = duration(speed);
    return this;
  }
  bind_node(node) {
    this._owner = node;
    return this;
  }
  get_total_elapsed_time() {
    return this._elapsed;
  }
  get_loops_left() {
    return this._loops ? this._loops - this._loopsDone : -1;
  }
  is_running() {
    return this._running && this._valid;
  }
  is_valid() {
    return this._valid;
  }
  kill() {
    this._running = this._valid = false;
    this._groups.length = 0;
  }
  pause() {
    this._running = false;
  }
  stop() {
    this.pause();
    this._reset();
  }
  play() {
    if (this._valid) this._running = true;
  }
  _advance(delta) {
    if (this._owner?._freed) this.kill();
    if (!this.is_running() || (this._owner && !this._owner.can_process())) return this._valid;
    return this.custom_step(delta);
  }
  custom_step(delta) {
    if (!this._valid) return false;
    if (!this._groups.length) {
      this.kill();
      return false;
    }
    let left = duration(delta) * this._speed;
    let budget = 4096;
    this._elapsed += left;
    this._started = true;
    while (this._valid && left > 0) {
      if (--budget < 0) {
        this.kill();
        throw RangeError('Tween exceeded step budget');
      }
      const group = this._groups[this._index];
      if (!this._began) {
        for (const step of group) step._start();
        this._began = true;
      }
      let rest = left;
      for (const step of group) {
        rest = Math.min(rest, step._step(left));
        if (!this._valid || !this._started) return this._valid;
      }
      if (rest < 0) break;
      left = rest;
      this.step_finished.emit(this._index);
      if (!this._valid || !this._started) return this._valid;
      this._began = false;
      if (++this._index === this._groups.length) {
        this._index = 0;
        this._loopsDone++;
        if (this._loopsDone === this._loops) {
          this._valid = this._running = false;
          this.finished.emit();
          return false;
        }
        if (!this._loops && this._groups.every((g) => g.every((step) => !step.duration && !step.delay))) {
          this.kill();
          throw RangeError('An infinite tween loop must advance time');
        }
        this.loop_finished.emit(this._loopsDone);
        if (!this._started) break;
      }
    }
    return this._valid;
  }
}
Object.assign(Tween, {
  TRANS_LINEAR: 0,
  TRANS_SINE: 1,
  TRANS_QUINT: 2,
  TRANS_QUART: 3,
  TRANS_QUAD: 4,
  TRANS_EXPO: 5,
  TRANS_ELASTIC: 6,
  TRANS_CUBIC: 7,
  TRANS_CIRC: 8,
  TRANS_BOUNCE: 9,
  TRANS_BACK: 10,
  TRANS_SPRING: 11,
  EASE_IN: 0,
  EASE_OUT: 1,
  EASE_IN_OUT: 2,
  EASE_OUT_IN: 3,
});
module.exports = { Tween };
