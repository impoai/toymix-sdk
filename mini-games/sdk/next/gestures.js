'use strict';
const { Vector2, clamp } = require('./math');
const { Signal } = require('./signals');
const { InputEventScreenTouch, InputEventScreenDrag } = require('./input');
const { Node2D } = require('./canvas');
const { Tween } = require('./tween');

class Gesture2D {
  constructor({ threshold = 7, long_press_time = 0.45, swipe_length = 36, swipe_time = 0.35 } = {}) {
    this.threshold = threshold;
    this.long_press_time = long_press_time;
    this.swipe_length = swipe_length;
    this.swipe_time = swipe_time;
    this.pressed = new Signal();
    this.tapped = new Signal();
    this.double_tapped = new Signal();
    this.long_pressed = new Signal();
    this.drag_started = new Signal();
    this.dragged = new Signal();
    this.drag_ended = new Signal();
    this.swiped = new Signal();
    this.canceled = new Signal();
    this.active = false;
    this.dragging = false;
    this.held = false;
    this.elapsed = 0;
  }
  advance(dt) {
    if (!this.active) return;
    this.elapsed += dt;
    if (!this.dragging && !this.held && this.elapsed >= this.long_press_time) {
      this.held = true;
      this.long_pressed.emit(this.position);
    }
  }
  cancel() {
    if (!this.active) return;
    this.active = this.dragging = this.held = false;
    this.canceled.emit(this.position);
  }
  handle_input(e) {
    if (!(e instanceof InputEventScreenTouch || e instanceof InputEventScreenDrag)) return false;
    if (e.pressed) {
      if (this.active) return false;
      this.active = true;
      this._index = e.index;
      this.elapsed = 0;
      this.held = this.dragging = false;
      this._double = e.double_tap;
      this.start = this.position = e.position;
      this.pressed.emit(this.start);
      return true;
    }
    if (!this.active || e.index !== this._index) return false;
    if (e.canceled) {
      this.cancel();
      return true;
    }
    const delta = e.position.sub(this.position),
      distance = e.position.sub(this.start);
    this.position = e.position;
    if (!this.dragging && distance.length() >= this.threshold) {
      this.dragging = true;
      this.drag_started.emit(this.start);
    }
    if (this.active && this.dragging && !delta.is_zero_approx()) this.dragged.emit(this.position, delta, distance);
    if (!this.active || e instanceof InputEventScreenDrag) return true;
    const drag = this.dragging,
      held = this.held;
    this.active = this.dragging = this.held = false;
    if (drag) {
      this.drag_ended.emit(this.position, distance);
      if (this.elapsed <= this.swipe_time && distance.length() >= this.swipe_length)
        this.swiped.emit(distance.normalized(), distance.length(), this.elapsed);
    } else if (!held) (this._double ? this.double_tapped : this.tapped).emit(this.position);
    return true;
  }
}
class DragDrop2D {
  constructor(node, { pick, accept, drop, offset = Vector2.ZERO, return_time = 0.16 }) {
    this.node = node;
    this.pick = pick;
    this.accept = accept;
    this.drop = drop;
    this.offset = offset;
    this.return_time = return_time;
    this.started = new Signal();
    this.moved = new Signal();
    this.rejected = new Signal();
    this.completed = new Signal();
    this.item = null;
    this._returns = new Map();
  }
  _return(item, origin) {
    if (item._freed) return;
    if (!this.return_time || this.node.reduced_motion || !item.is_inside_tree()) {
      item.global_position = origin;
      return;
    }
    const tween = item.create_tween().set_trans(Tween.TRANS_QUART).set_ease(Tween.EASE_OUT);
    const clear = () => {
      item.tree_exiting.disconnect(stop);
      this._returns.delete(item);
    };
    const stop = () => {
      tween.kill();
      clear();
    };
    this._returns.set(item, { stop, origin });
    tween.tween_property(item, 'global_position', origin, this.return_time);
    tween.finished.once(clear);
    item.tree_exiting.once(stop);
  }
  cancel() {
    if (!this.item) return;
    const item = this.item;
    this.item = null;
    this._return(item, this._origin);
    this.rejected.emit(item, true);
  }
  handle_input(e) {
    if (!(e instanceof InputEventScreenTouch || e instanceof InputEventScreenDrag)) return false;
    const p = e.world_position ?? e.position;
    if (e.pressed) {
      if (this.item) return false;
      const item = this.pick(p);
      if (!item || !item.is_inside_tree()) return false;
      const pending = this._returns.get(item);
      this._origin = pending?.origin ?? item.global_position;
      pending?.stop();
      this._hold = item.global_position.sub(p);
      this.item = item;
      this._index = e.index;
      this.started.emit(item);
      return true;
    }
    const item = this.item;
    if (!item || e.index !== this._index) return false;
    if (e.canceled || !item.is_inside_tree()) {
      this.cancel();
      return true;
    }
    item.global_position = p.add(this._hold).add(this.offset);
    const zone = this.accept(item, p);
    this.moved.emit(item, p, zone);
    if (e instanceof InputEventScreenDrag || this.item !== item) return true;
    this.item = null;
    if (zone !== null && zone !== undefined && zone !== false && this.drop(item, zone, p) !== false)
      this.completed.emit(item, zone);
    else {
      this._return(item, this._origin);
      this.rejected.emit(item, false);
    }
    return true;
  }
}

class Slingshot2D {
  constructor(node, origin, { max_pull = 100, power = 5, min_speed = 60, draw_ratio = 0.55 } = {}) {
    if (!(max_pull > 0 && power > 0 && min_speed >= 0 && draw_ratio >= 0))
      throw RangeError('Invalid slingshot settings');
    Object.assign(this, { node, origin, max_pull, power, min_speed, draw_ratio });
    this.reset();
  }
  reset() {
    this._return?.kill();
    this._start = null;
    this._index = null;
    this.position = this.origin.clone();
    this.velocity = new Vector2();
    this.charge = 0;
  }
  get aiming() {
    return this._start != null;
  }
  get can_launch() {
    return this.aiming && this.velocity.length() >= this.min_speed && this.charge > 0;
  }
  handle_input(e) {
    if (!(e instanceof InputEventScreenTouch || e instanceof InputEventScreenDrag)) return false;
    if (e.pressed) {
      if (this.aiming) return false;
      this.reset();
      this._index = e.index;
      this._start = e.position;
      return false;
    }
    if (!this.aiming || e.index !== this._index) return false;
    const drag = this._start.sub(e.position).limit_length(this.max_pull);
    this.charge = Math.min(1, drag.length() / this.max_pull);
    this.velocity = drag.mul(this.power);
    this.position = this.origin.sub(drag.mul(this.draw_ratio));
    if (e instanceof InputEventScreenDrag) return false;
    const launch = !e.canceled && this.can_launch;
    this._start = null;
    if (launch) return true;
    this.velocity = new Vector2();
    this.charge = 0;
    if (this.node.reduced_motion) this.reset();
    else {
      this._return = this.node.create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT);
      this._return.tween_property(this, 'position', this.origin, 0.12);
    }
    return false;
  }
  trajectory(advance, count = 30, dt = 1 / 60) {
    const path = [this.position.clone()];
    let p = path[0].clone(),
      v = this.velocity.clone();
    for (let i = 0; i < clamp(count, 0, 512); i++) {
      const state = advance(p, v, dt);
      if (!state) break;
      p = state.position;
      v = state.velocity;
      path.push(p.clone());
    }
    return path;
  }
}

class VirtualJoystick2D extends Node2D {
  constructor() {
    super();
    this.radius = 44;
    this.deadzone = 0.15;
    this.direction = new Vector2();
    this.active = false;
    this._index = null;
    this.enabled = true;
    this.actions = ['ui_left', 'ui_right', 'ui_up', 'ui_down'];
    this.changed = new Signal();
    this.base_color = '#16284077';
    this.handle_color = '#fbf9d9';
  }
  get enabled() { return this._enabled; }
  set enabled(value) {
    this._enabled = !!value;
    if (!this._enabled) this.cancel();
  }
  hide() {
    this.cancel();
    super.hide();
  }
  _update(p) {
    const raw = p.div(Math.max(1, this.radius)).limit_length(),
      len = raw.length();
    this.direction =
      len <= clamp(this.deadzone, 0, 0.99) ? new Vector2() : raw.normalized().mul((len - clamp(this.deadzone, 0, 0.99)) / (1 - clamp(this.deadzone, 0, 0.99)));
    const { x, y } = this.direction;
    [-x, x, -y, y].forEach((v, i) => {
      if (this.actions[i]) this.input._change(this.actions[i], this, v);
    });
    this.changed.emit(this.direction);
  }
  _unhandled_input(e) {
    if (!(e instanceof InputEventScreenTouch || e instanceof InputEventScreenDrag)) return;
    if (!this.enabled || !this.is_visible_in_tree()) { this.cancel(); return; }
    const p = this.make_canvas_position_local(e.position);
    if (e instanceof InputEventScreenTouch && e.pressed) {
      if (this.active || p.length() > this.radius * 1.25 || !this._tree.claim_touch(e.index, this)) return;
      this.active = true;
      this._index = e.index;
    }
    if (!this.active || this._index !== e.index) return;
    if (e instanceof InputEventScreenTouch && !e.pressed) this.cancel();
    else this._update(p);
    e.accept();
  }
  cancel() {
    if (!this.active && this.direction.is_zero_approx()) return;
    this._tree?.release_touch(this._index, this);
    this.active = false;
    this._index = null;
    this.direction = new Vector2();
    this._tree?.input.release_source(this);
    this.changed.emit(this.direction);
  }
  _internal_exit() {
    this.cancel();
  }
  _draw_builtin() {
    this.draw_circle(Vector2.ZERO, this.radius, this.base_color);
    this.draw_circle(this.direction.mul(this.radius * 0.65), this.radius * 0.39, this.handle_color);
  }
}
module.exports = { Gesture2D, DragDrop2D, Slingshot2D, VirtualJoystick2D };
