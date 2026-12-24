'use strict';
const { Vector2, clamp } = require('./math');
const { Control, HFlowContainer } = require('./gui');
const { Signal } = require('./signals');
const { TouchScreenButton, DualJoystick2D } = require('./touchcontrols');

class SkillButton extends TouchScreenButton {
  constructor({ id = '', action = '', text = '', icon = null } = {}) {
    super(action, text);
    this.skill_id = id;
    this.icon = icon;
    this.cooldown_remaining = 0;
    this.cooldown_total = 0;
    this.custom_minimum_size = new Vector2(48, 48);
    this._available = true;
  }
  set_cooldown(remaining, total = remaining) {
    if (!Number.isFinite(remaining) || !Number.isFinite(total) || remaining < 0 || total < 0)
      throw RangeError('Cooldown needs nonnegative finite seconds');
    this.cooldown_remaining = remaining;
    this.cooldown_total = Math.max(total, remaining);
    this.disabled = !this._available || remaining > 0;
  }
  set_available(available) {
    this._available = !!available;
    this.disabled = !this._available || this.cooldown_remaining > 0;
  }
  _internal_process(dt) {
    if (this.cooldown_remaining > 0) this.set_cooldown(Math.max(0, this.cooldown_remaining - dt), this.cooldown_total);
  }
  _draw_builtin() {
    super._draw_builtin();
    if (!this.cooldown_remaining || !this.cooldown_total) return;
    const ctx = this.ctx;
    ctx.fillStyle = String(this._theme('cooldown_color') ?? '#14233288');
    const height = this.size.y * clamp(this.cooldown_remaining / this.cooldown_total, 0, 1);
    ctx.fillRect(0, this.size.y - height, this.size.x, height);
  }
}

class SkillBar extends HFlowContainer {
  constructor() {
    super();
    this.activated = new Signal();
    this.alignment = 1;
    this._enabled = true;
  }
  add_skill(options) {
    if (!options?.id || this.get_skill(options.id)) throw Error('Expected a unique skill id');
    const button = this.add_child(new SkillButton(options));
    button.set_available(this._enabled);
    button.pressed.connect(() => this.activated.emit(button.skill_id));
    return button;
  }
  get_skill(id) { return this._items().find(button => button.skill_id === id) ?? null; }
  set_input_enabled(enabled) {
    this._enabled = !!enabled;
    for (const button of this._items()) button.set_available(this._enabled);
  }
}

class AdaptiveHUD extends Control {
  constructor() {
    super();
    this.mouse_filter = Control.MOUSE_FILTER_IGNORE;
    this.ui_scale = 1;
    this.margin = 12;
    this.controls = this.add_child(new DualJoystick2D());
    this.status = this.add_child(new HFlowContainer());
    this.skills = this.add_child(new SkillBar());
    this._enabled = true;
  }
  _layout() {
    if (!this._tree) return;
    this._set_rect(Vector2.ZERO, this._parent instanceof Control ? this._parent.size.clone() : this._tree.size.clone());
    this.controls._set_rect(Vector2.ZERO, this.size.clone());
    const safe = this._tree.get_safe_rect();
    const start = this.make_canvas_position_local(safe.position).max(Vector2.ZERO);
    const end = this.make_canvas_position_local(safe.end).min(this.size);
    const scale = clamp(this.ui_scale, 0.6, 2);
    const width = Math.max(0, end.x - start.x - this.margin * 2);
    this.controls.control_scale = scale;
    this.status.scale = this.skills.scale = new Vector2(scale, scale);
    this.status.position = start.add(new Vector2(this.margin, this.margin));
    this.status.size.x = width / scale;
    this.status.size.y = this.status.get_minimum_size().y;
    const wide = this.size.x > this.size.y * 1.18;
    const barWidth = Math.min(width / scale, wide ? Math.max(48, width / scale - 320) : width / scale);
    this.skills.size.x = barWidth;
    const barHeight = this.skills.get_minimum_size().y;
    this.skills.size.y = barHeight;
    const bottom = wide ? this.margin : 148 * scale;
    this.skills.position = new Vector2(start.x + (end.x - start.x - barWidth * scale) / 2,
      Math.max(start.y + this.margin, end.y - bottom - barHeight * scale));
  }
  set_input_enabled(enabled) {
    this._enabled = !!enabled;
    if (!this._enabled) this._tree?.cancel();
    this.controls.cancel();
    this.controls.left.enabled = this.controls.right.enabled = this._enabled;
    this.skills.set_input_enabled(this._enabled);
  }
}

module.exports = { SkillButton, SkillBar, AdaptiveHUD };
