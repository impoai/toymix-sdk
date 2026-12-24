'use strict';

/* @license MIT
Vector2 methods adapted from Godot core/math/vector2.cpp and vector2.h
at 89cea143987d564363e15d207438530651d943ac.

Copyright (c) 2014-present Godot Engine contributors (see AUTHORS.md).
Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

class Vector2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  add(v) { return new Vector2(this.x + v.x, this.y + v.y); }
  sub(v) { return new Vector2(this.x - v.x, this.y - v.y); }
  mul(k) { return new Vector2(this.x * k, this.y * k); }
  dot(v) { return this.x * v.x + this.y * v.y; }
  length_squared() { return this.dot(this); }
  length() { return Math.sqrt(this.length_squared()); }
  distance_to(v) { return this.sub(v).length(); }
  angle() { return Math.atan2(this.y, this.x); }
  normalized() {
    const length = this.length();
    return length ? this.mul(1 / length) : new Vector2();
  }
  limit_length(length = 1) {
    const size = this.length();
    return size > 0 && length < size ? this.mul(1 / size).mul(length) : new Vector2(this.x, this.y);
  }
  lerp(to, weight) { return this.add(to.sub(this).mul(weight)); }
  move_toward(to, delta) {
    const diff = to.sub(this);
    const length = diff.length();
    return length <= delta || length < 0.00001
      ? new Vector2(to.x, to.y)
      : this.add(diff.mul(1 / length).mul(delta));
  }
  slide(normal) { return this.sub(normal.mul(this.dot(normal))); }
  reflect(line) { return line.mul(2 * this.dot(line)).sub(this); }
  bounce(normal) { return this.reflect(normal).mul(-1); }
}
for (const [name, x, y] of [
  ['ZERO', 0, 0], ['ONE', 1, 1], ['LEFT', -1, 0], ['RIGHT', 1, 0], ['UP', 0, -1], ['DOWN', 0, 1],
]) Vector2[name] = Object.freeze(new Vector2(x, y));

function ease(t, trans, mode) {
  const curve = (v) => {
    if (trans === Tween.TRANS_SINE) return 1 - Math.cos(v * Math.PI / 2);
    if (trans === Tween.TRANS_QUAD) return v * v;
    if (trans === Tween.TRANS_CUBIC) return v * v * v;
    return v;
  };
  if (mode === Tween.EASE_IN) return curve(t);
  if (mode === Tween.EASE_OUT) return 1 - curve(1 - t);
  return t < 0.5 ? curve(t * 2) / 2 : 1 - curve(2 - t * 2) / 2;
}

class Transition {
  set_trans(type) { this.trans = type; return this; }
  set_ease(type) { this.ease = type; return this; }
}
class Tween extends Transition {
  constructor() {
    super();
    this.trans = Tween.TRANS_LINEAR;
    this.ease = Tween.EASE_IN_OUT;
    this.steps = [];
  }
  tween_property(target, property, end, duration) {
    if (!(duration >= 0 && Number.isFinite(duration))) throw Error('Invalid tween duration');
    const step = Object.assign(new Transition(), {
      target, property, end, duration, elapsed: 0, trans: this.trans, ease: this.ease,
    });
    this.steps.push(step);
    return step;
  }
  kill() { this.steps.length = 0; }
  is_running() { return this.steps.length > 0; }
  custom_step(delta) {
    while (this.steps.length) {
      const step = this.steps[0];
      const { target, property, end, duration } = step;
      if (step.elapsed === 0) step.start = target[property];
      const left = duration - step.elapsed;
      if (delta < left) {
        step.elapsed += delta;
        const t = ease(step.elapsed / duration, step.trans, step.ease);
        const start = step.start;
        target[property] = start instanceof Vector2 ? start.lerp(end, t) : start + (end - start) * t;
        return true;
      }
      target[property] = end;
      this.steps.shift();
      delta -= left;
    }
    return false;
  }
}
Object.assign(Tween, {
  TRANS_LINEAR: 0, TRANS_SINE: 1, TRANS_QUAD: 4, TRANS_CUBIC: 7,
  EASE_IN: 0, EASE_OUT: 1, EASE_IN_OUT: 2,
});

class InputEventScreenTouch {
  constructor(position, pressed, canceled = false) {
    this.index = 0;
    this.position = position;
    this.pressed = pressed;
    this.canceled = canceled;
  }
}
class InputEventScreenDrag {
  constructor(position, relative) {
    this.index = 0;
    this.position = position;
    this.relative = relative;
  }
}

class Node2D {
  constructor(game) {
    this.game = game;
    this.position = new Vector2();
    this.rotation = 0;
    this.scale = new Vector2(1, 1);
    this.reduced_motion = typeof wx !== 'undefined' && wx.getExtConfigSync().reducedMotion === true;
    this._tweens = [];
    this._pointer = null;
  }
  create_tween() {
    const tween = new Tween();
    this._tweens.push(tween);
    return tween;
  }
  down(x, y) {
    if (this._pointer) return;
    this._pointer = new Vector2(x, y);
    this._input?.(new InputEventScreenTouch(this._pointer, true));
  }
  move(x, y) {
    if (!this._pointer) return;
    const last = this._pointer;
    this._pointer = new Vector2(x, y);
    this._input?.(new InputEventScreenDrag(this._pointer, this._pointer.sub(last)));
  }
  up(x, y) {
    if (!this._pointer) return;
    this._pointer = null;
    this._input?.(new InputEventScreenTouch(new Vector2(x, y), false));
  }
  cancel() {
    if (!this._pointer) return;
    const last = this._pointer;
    this._pointer = null;
    this._input?.(new InputEventScreenTouch(last, false, true));
  }
  tick(delta) {
    this._physics_process?.(delta);
    if (this._tweens.length) this._tweens = this._tweens.filter((t) => t.custom_step(delta));
  }
  draw() {
    const ctx = this.game.d.ctx;
    ctx.save();
    ctx.translate(this.position.x, this.position.y);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale.x, this.scale.y);
    this._draw?.();
    ctx.restore();
  }
  draw_circle(center, radius, color) {
    this.game.d.ball(center.x, center.y, radius, color);
  }
  draw_line(from, to, color, width = 1) {
    this.game.d.line([from.x, from.y, to.x, to.y], color, width);
  }
}

function scene(Scene) {
  return (game) => {
    const node = new Scene(game);
    node._ready?.();
    return node;
  };
}

class Slingshot2D {
  constructor(node, origin, { max_pull = 100, power = 5, min_speed = 60, draw_ratio = 0.55 } = {}) {
    if (!(max_pull > 0 && power > 0 && min_speed >= 0 && draw_ratio >= 0)) throw Error('Invalid slingshot settings');
    this.node = node;
    this.origin = origin;
    this.max_pull = max_pull;
    this.power = power;
    this.min_speed = min_speed;
    this.draw_ratio = draw_ratio;
    this.reset();
  }
  reset() {
    this._return?.kill();
    this._start = null;
    this.position = this.origin;
    this.velocity = Vector2.ZERO;
    this.charge = 0;
  }
  get aiming() { return this._start !== null; }
  get can_launch() { return this.aiming && this.velocity.length() >= this.min_speed && this.charge > 0; }
  handle_input(event) {
    if (event instanceof InputEventScreenTouch && event.pressed) {
      this.reset();
      this._start = event.position;
      return false;
    }
    if (!this.aiming) return false;
    const drag = this._start.sub(event.position).limit_length(this.max_pull);
    this.charge = Math.min(1, drag.length() / this.max_pull);
    this.velocity = drag.mul(this.power);
    this.position = this.origin.sub(drag.mul(this.draw_ratio));
    if (event instanceof InputEventScreenDrag) return false;
    const launch = !event.canceled && this.can_launch;
    this._start = null;
    if (launch) return true;
    this.velocity = Vector2.ZERO;
    this.charge = 0;
    if (this.node.reduced_motion) this.reset();
    else {
      this._return = this.node.create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT);
      this._return.tween_property(this, 'position', this.origin, 0.12);
    }
    return false;
  }
}

module.exports = { Vector2, Tween, Node2D, InputEventScreenTouch, InputEventScreenDrag, Slingshot2D, scene };
