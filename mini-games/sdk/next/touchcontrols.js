'use strict';
const { Vector2, clamp } = require('./math');
const { Button, Control } = require('./gui');
const { VirtualJoystick2D } = require('./gestures');

class TouchScreenButton extends Button {
  constructor(action = '', text = '') {
    super(text);
    this.action = action;
    this.keep_pressed_outside = true;
    this.button_down.connect(() => {
      if (this.action && this._tree) this.input.action_press(this.action, 1, this);
    });
    this.button_up.connect(() => this._tree?.input.release_source(this));
  }
  _internal_exit() {
    this._cancel_gui();
    this._tree?.input.release_source(this);
  }
}

class DualJoystick2D extends Control {
  constructor() {
    super();
    this.mouse_filter = Control.MOUSE_FILTER_IGNORE;
    this.control_scale = 1;
    this.margin = 14;
    this.left = this.add_child(new VirtualJoystick2D());
    this.right = this.add_child(new VirtualJoystick2D());
    this.left.name = 'Move';
    this.right.name = 'Aim';
    this.left.actions = ['move_left', 'move_right', 'move_up', 'move_down'];
    this.right.actions = ['aim_left', 'aim_right', 'aim_up', 'aim_down'];
  }
  get move_vector() { return this.left.direction.clone(); }
  get aim_vector() { return this.right.direction.clone(); }
  _layout() {
    super._layout();
    if (!this._tree) return;
    if (!(this._parent instanceof Control)) this._set_rect(Vector2.ZERO, this._tree.size.clone());
    const safe = this._tree.get_safe_rect();
    const start = this.make_canvas_position_local(safe.position).max(Vector2.ZERO);
    const end = this.make_canvas_position_local(safe.end).min(this.size);
    const available = end.sub(start).max(Vector2.ZERO);
    const margin = Math.min(this.margin, Math.max(0, available.x / 12), Math.max(0, available.y / 12));
    const radius = Math.max(0, Math.min(52 * clamp(this.control_scale, 0.6, 2),
      (available.x - margin * 4) / 5, (available.y - margin * 2) / 2.5));
    const inset = radius * 1.25 + margin;
    this.left.radius = this.right.radius = radius;
    this.left.position = new Vector2(start.x + inset, end.y - inset);
    this.right.position = new Vector2(end.x - inset, end.y - inset);
  }
  cancel() {
    this.left.cancel();
    this.right.cancel();
  }
  _internal_exit() { this.cancel(); }
}

module.exports = { TouchScreenButton, DualJoystick2D };
