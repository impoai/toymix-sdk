'use strict';
const { Vector2, clamp, snapped } = require('./math');
const { Rect2 } = require('./geometry');
const { Node2D } = require('./canvas');
const { Signal } = require('./signals');
const { InputEventScreenTouch, InputEventScreenDrag, InputEventKey } = require('./input');

const palette = {
  font_color: '#152119',
  font_size: 16,
  background: '#e8f3ed',
  normal: '#cef86a',
  pressed: '#a6d646',
  disabled: '#a7b19b',
  focus: '#fb6855',
  track: '#304337',
  fill: '#caff5d',
  thumb: '#fcfff2',
  radius: 11,
  separation: 8,
};
function rounded(ctx, x, y, w, h, r, fill, stroke = null, border = 0) {
  if (w <= 0 || h <= 0) return;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  if (fill) {
    ctx.fillStyle = String(fill);
    ctx.fill();
  }
  if (stroke && border) {
    ctx.strokeStyle = String(stroke);
    ctx.lineWidth = border;
    ctx.stroke();
  }
}
class StyleBoxFlat {
  constructor() {
    this.bg_color = palette.background;
    this.border_color = palette.focus;
    this._radius = 0;
    this._border = 0;
  }
  set_corner_radius_all(px) {
    this._radius = px;
  }
  set_border_width_all(px) {
    this._border = px;
  }
  draw(ctx, rect) {
    const { position: p, size: s } = rect;
    rounded(ctx, p.x, p.y, s.x, s.y, this._radius, this.bg_color, this.border_color, this._border);
  }
}
class Theme {
  constructor() {
    this._map = new Map();
  }
  _set(type, item, value) {
    this._map.set(type + '/' + item, value);
  }
  _get(type, item) {
    return this._map.get(type + '/' + item) ?? this._map.get('Control/' + item);
  }
  set_color(name, type, value) {
    this._set(type, name, value);
  }
  set_constant(name, type, value) {
    this._set(type, name, value);
  }
  set_font_size(name, type, value) {
    this._set(type, name, value);
  }
  set_icon(name, type, value) {
    this._set(type, 'icon:' + name, value);
  }
  set_type_variation(type, base) {
    if (type === base) throw RangeError('Theme variation cannot inherit itself');
    this._set(type, 'base_type', base);
  }
  set_stylebox(name, type, value) {
    this._set(type, 'style:' + name, value);
  }
}

const anchors = [
  [0, 0, 0, 0],
  [1, 0, 1, 0],
  [0, 1, 0, 1],
  [1, 1, 1, 1],
  [0, 0.5, 0, 0.5],
  [0.5, 0, 0.5, 0],
  [1, 0.5, 1, 0.5],
  [0.5, 1, 0.5, 1],
  [0.5, 0.5, 0.5, 0.5],
  [0, 0, 0, 1],
  [0, 0, 1, 0],
  [1, 0, 1, 1],
  [0, 1, 1, 1],
  [0.5, 0, 0.5, 1],
  [0, 0.5, 1, 0.5],
  [0, 0, 1, 1],
];

class Control extends Node2D {
  constructor(game) {
    super(game);
    this.size = new Vector2();
    this.custom_minimum_size = new Vector2();
    this.pivot_offset = new Vector2();
    this.clip_contents = false;
    this.mouse_filter = Control.MOUSE_FILTER_STOP;
    this.focus_mode = Control.FOCUS_NONE;
    this.focus_entered = new Signal();
    this.focus_exited = new Signal();
    this.gui_input = new Signal();
    this.resized = new Signal();
    this.size_flags_horizontal = Control.SIZE_FILL;
    this.size_flags_vertical = Control.SIZE_FILL;
    this.size_flags_stretch_ratio = 1;
    this.theme = null;
    this.theme_type_variation = '';
    this._anchorRect = false;
    this._anchors = [0, 0, 0, 0];
    this._offsets = [0, 0, 0, 0];
    this._overrides = new Map();
  }
  get transform() {
    const t = super.transform;
    return this.pivot_offset.is_zero_approx()
      ? t
      : t.translated(this.pivot_offset).translated_local(this.pivot_offset.neg());
  }
  set transform(t) {
    super.transform = t;
  }
  get_rect() {
    return new Rect2(this.position, this.size);
  }
  get_global_rect() {
    return this.global_transform.mul(new Rect2(Vector2.ZERO, this.size));
  }
  get_minimum_size() {
    return new Vector2();
  }
  get_combined_minimum_size() {
    return this.custom_minimum_size.max(this.get_minimum_size());
  }
  reset_size() {
    this.size = this.get_combined_minimum_size();
  }
  set_anchors_and_offsets_preset(preset, resize_mode = 0, margin = 0) {
    if (!anchors[preset]) throw RangeError('Unknown anchor preset');
    this._anchorRect = false;
    const min = this.get_combined_minimum_size();
    this._preset = {
      preset,
      margin,
      keep: new Vector2(resize_mode & 1 ? this.size.x : min.x, resize_mode & 2 ? this.size.y : min.y),
    };
    if (this._tree) this._layout();
  }
  set_anchor(side, value, keep_offset = false) {
    const key = ['left', 'top', 'right', 'bottom'][side];
    if (!key || !Number.isFinite(value)) throw RangeError('Invalid anchor');
    const parent = this._parent instanceof Control ? this._parent.size : this._tree?.size ?? Vector2.ZERO;
    const axis = side % 2 ? 'y' : 'x';
    if (!keep_offset) this['offset_' + key] += (this['anchor_' + key] - value) * parent[axis];
    this['anchor_' + key] = value;
    this._anchorRect = true;
  }
  set_offset(side, value) {
    const key = ['left', 'top', 'right', 'bottom'][side];
    if (!key || !Number.isFinite(value)) throw RangeError('Invalid offset');
    this['offset_' + key] = value;
    this._anchorRect = true;
  }
  set_anchors_preset(preset, keep_offsets = false) {
    if (!anchors[preset]) throw RangeError('Unknown anchor preset');
    anchors[preset].forEach((value, side) => this.set_anchor(side, value, keep_offsets));
  }
  _layout() {
    if (this._anchorRect && !(this._parent instanceof Container)) {
      const parent = this._parent instanceof Control ? this._parent.size : this._tree.size;
      const p = new Vector2(parent.x * this.anchor_left + this.offset_left, parent.y * this.anchor_top + this.offset_top);
      const end = new Vector2(parent.x * this.anchor_right + this.offset_right, parent.y * this.anchor_bottom + this.offset_bottom);
      this._set_rect(p, end.sub(p).max(this.get_combined_minimum_size()));
      return;
    }
    if (!this._preset || this._parent instanceof Container) return;
    const { preset, margin, keep } = this._preset,
      [x, y, r, b] = anchors[preset],
      parent = this._parent instanceof Control ? this._parent.size : this._tree.size;
    const size = keep.max(this.get_combined_minimum_size());
    const box = new Vector2(
      x === r ? size.x : parent.x - 2 * margin,
      y === b ? size.y : parent.y - 2 * margin,
    ).max(this.get_combined_minimum_size());
    const p = new Vector2(
      x * (parent.x - box.x) + (1 - 2 * x) * margin,
      y * (parent.y - box.y) + (1 - 2 * y) * margin,
    );
    this._set_rect(p, box);
  }
  _set_rect(position, size) {
    const changed = !this.size.is_equal_approx(size);
    this.position = position;
    this.size = size;
    if (changed) this.resized.emit();
  }
  _has_point(local) {
    return new Rect2(Vector2.ZERO, this.size).has_point(local);
  }
  _hit(screen) {
    const t = this.get_global_transform_with_canvas();
    return !!t.determinant() && this._has_point(t.affine_inverse().xform(screen));
  }
  _dispatch_gui(e) {
    if (e.pressed && this.focus_mode !== Control.FOCUS_NONE && !this.disabled) this.grab_focus();
    const local = Object.assign(Object.create(Object.getPrototypeOf(e)), e);
    if (e.position) {
      local.global_position = e.position;
      local.position = this.make_canvas_position_local(e.position);
    }
    this.gui_input.emit(local);
    this._gui_input?.(local);
    if (local.handled) e.accept();
  }
  accept_event() {
    this._tree.set_input_as_handled();
  }
  has_focus() {
    return this._tree?._focus === this;
  }
  grab_focus() {
    if (!this._tree || this.has_focus() || this.disabled || this._leaving) return;
    this._tree._focus?.release_focus();
    this._tree._focus = this;
    this.focus_entered.emit();
  }
  release_focus() {
    if (this.has_focus()) {
      this._tree._focus = null;
      if (this._pressSource?.startsWith('key:')) this._cancel_gui?.();
      this.focus_exited.emit();
    }
  }
  _theme(item) {
    if (this._overrides.has(item)) return this._overrides.get(item);
    for (let n = this; n; n = n._parent) {
      const theme = n.theme;
      if (!theme) continue;
      const seen = new Set();
      let type = this.theme_type_variation || this.constructor.name;
      while (type && !seen.has(type)) {
        seen.add(type);
        const value = theme._map.get(type + '/' + item);
        if (value !== undefined) return value;
        type = theme._map.get(type + '/base_type');
      }
      for (let proto = Object.getPrototypeOf(this); proto; proto = Object.getPrototypeOf(proto)) {
        const value = theme._map.get(proto.constructor.name + '/' + item);
        if (value !== undefined) return value;
      }
    }
    return palette[item];
  }
  add_theme_color_override(name, c) {
    this._overrides.set(name, c);
  }
  add_theme_constant_override(name, value) {
    this._overrides.set(name, value);
  }
  add_theme_font_size_override(name, size) {
    this._overrides.set(name, size);
  }
  add_theme_stylebox_override(name, box) {
    this._overrides.set('style:' + name, box);
  }
  add_theme_icon_override(name, icon) {
    this._overrides.set('icon:' + name, icon);
  }
  get_theme_icon(name) {
    return this._theme('icon:' + name);
  }
  remove_theme_override(name) {
    this._overrides.delete(name);
  }
  get_theme_color(name) {
    return this._theme(name);
  }
  get_theme_constant(name) {
    return this._theme(name);
  }
  get_theme_font_size(name) {
    return this._theme(name);
  }
  get_theme_stylebox(name) {
    return this._theme('style:' + name);
  }
  _panel(role, fill) {
    const style = this.get_theme_stylebox(role);
    if (style) style.draw(this.ctx, new Rect2(Vector2.ZERO, this.size));
    else rounded(this.ctx, 0, 0, this.size.x, this.size.y, this._theme('radius'), fill);
  }
  _font() {
    return this._theme('font_size') + 'px ' + (this._theme('font_family') ?? 'sans-serif');
  }
}
for (const [index, side] of ['left', 'top', 'right', 'bottom'].entries()) {
  for (const [prefix, field] of [['anchor_', '_anchors'], ['offset_', '_offsets']]) {
    Object.defineProperty(Control.prototype, prefix + side, {
      get() { return this[field][index]; },
      set(value) {
        if (!Number.isFinite(value)) throw RangeError('Expected a finite layout value');
        this[field][index] = value;
        this._anchorRect = true;
        this._preset = null;
      },
    });
  }
}
Object.assign(Control, {
  MOUSE_FILTER_STOP: 0,
  MOUSE_FILTER_PASS: 1,
  MOUSE_FILTER_IGNORE: 2,
  FOCUS_NONE: 0,
  FOCUS_CLICK: 1,
  FOCUS_ALL: 2,
  SIZE_SHRINK_BEGIN: 0,
  SIZE_FILL: 1,
  SIZE_EXPAND: 2,
  SIZE_EXPAND_FILL: 3,
  SIZE_SHRINK_CENTER: 4,
  SIZE_SHRINK_END: 8,
  PRESET_MODE_MINSIZE: 0,
  PRESET_MODE_KEEP_WIDTH: 1,
  PRESET_MODE_KEEP_HEIGHT: 2,
  PRESET_MODE_KEEP_SIZE: 3,
});
[
  'TOP_LEFT',
  'TOP_RIGHT',
  'BOTTOM_LEFT',
  'BOTTOM_RIGHT',
  'CENTER_LEFT',
  'CENTER_TOP',
  'CENTER_RIGHT',
  'CENTER_BOTTOM',
  'CENTER',
  'LEFT_WIDE',
  'TOP_WIDE',
  'RIGHT_WIDE',
  'BOTTOM_WIDE',
  'VCENTER_WIDE',
  'HCENTER_WIDE',
  'FULL_RECT',
].forEach((key, i) => (Control['PRESET_' + key] = i));

class Panel extends Control {
  _draw_builtin() {
    this._panel('panel', this._theme('background'));
  }
}
class ColorRect extends Control {
  constructor() {
    super();
    this.color = '#ffffff';
  }
  _draw_builtin() {
    this.draw_rect(new Rect2(Vector2.ZERO, this.size), this.color);
  }
}
function drawIcon(ctx, icon, rect, control) {
  if (typeof icon === 'function') {
    ctx.save();
    try { icon(ctx, rect, control); } finally { ctx.restore(); }
  } else {
    const image = icon?.get_canvas?.() ?? (typeof icon?._canvas === 'function' ? icon._canvas() : icon?._canvas) ?? icon?.image ?? icon;
    if (image) ctx.drawImage(image, rect.position.x, rect.position.y, rect.size.x, rect.size.y);
  }
}
function textLines(ctx, text, width, wrap) {
  if (!wrap || width <= 0) return String(text).split('\n');
  const rows = [];
  for (const paragraph of String(text).split('\n')) {
    let row = '';
    for (const word of paragraph.match(/[A-Za-z0-9_'-]+|./gu) ?? []) {
      if (row && ctx.measureText(row + word).width > width) {
        rows.push(row.trimEnd());
        row = '';
      }
      if (!row && word === ' ') continue;
      if (ctx.measureText(word).width <= width) row += word;
      else
        for (const ch of word) {
          if (row && ctx.measureText(row + ch).width > width) {
            rows.push(row);
            row = '';
          }
          row += ch;
        }
    }
    rows.push(row);
  }
  return rows;
}
class Label extends Control {
  constructor(text = '') {
    super();
    this.text = text;
    this.horizontal_alignment = 0;
    this.vertical_alignment = 0;
    this.autowrap_mode = 0;
    this.mouse_filter = Control.MOUSE_FILTER_IGNORE;
    this.max_lines_visible = -1;
  }
  _lines(width = this.size.x) {
    const ctx = this.ctx;
    ctx.font = this._font();
    return textLines(ctx, this.text, width, this.autowrap_mode !== 0);
  }
  get_minimum_size_for_width(width) {
    if (!this.game?.d) return new Vector2(0, this.get_line_height());
    const ctx = this.ctx;
    ctx.save();
    try {
      const lines = this._lines(width);
      const contentWidth = Math.max(0, ...lines.map(line => ctx.measureText(line).width));
      return new Vector2(this.autowrap_mode ? Math.min(width, contentWidth) : contentWidth, lines.length * this.get_line_height());
    } finally { ctx.restore(); }
  }
  get_line_height() {
    return this._theme('font_size') * 1.24;
  }
  get_visible_line_count() {
    return this.max_lines_visible < 0
      ? this.get_line_count()
      : Math.min(this.get_line_count(), this.max_lines_visible);
  }
  get_total_character_count() {
    return Array.from(this.text).length;
  }
  get_line_count() {
    return this._lines().length;
  }
  get_minimum_size() {
    const height = this.get_line_height();
    if (!this.game?.d) return new Vector2(0, height);
    const ctx = this.ctx;
    ctx.save();
    try {
      const rows = this._lines();
      return new Vector2(
        this.autowrap_mode ? 0 : Math.max(...rows.map((s) => ctx.measureText(s).width)),
        height * rows.length,
      );
    } finally {
      ctx.restore();
    }
  }
  _draw_builtin() {
    const ctx = this.ctx,
      lines = this._lines(),
      h = this.get_line_height();
    if (this.max_lines_visible >= 0) lines.length = Math.min(lines.length, this.max_lines_visible);
    ctx.fillStyle = String(this._theme('font_color'));
    ctx.textBaseline = 'middle';
    ctx.textAlign = ['left', 'center', 'right'][this.horizontal_alignment] ?? 'left';
    const x = (this.size.x * this.horizontal_alignment) / 2,
      y = ((this.size.y - lines.length * h) * this.vertical_alignment) / 2;
    lines.forEach((line, i) => ctx.fillText(line, x, y + (i + 0.5) * h, this.size.x || 1e6));
  }
}

class BaseButton extends Control {
  constructor() {
    super();
    this._down = false;
    this._inside = false;
    this._toggled = false;
    this._disabled = false;
    this.action_mode = BaseButton.ACTION_MODE_BUTTON_RELEASE;
    this.toggle_mode = false;
    this.keep_pressed_outside = false;
    this.pressed = new Signal();
    this.button_down = new Signal();
    this.button_up = new Signal();
    this.toggled = new Signal();
    this.focus_mode = Control.FOCUS_ALL;
  }
  get disabled() {
    return this._disabled;
  }
  set disabled(value) {
    this._disabled = !!value;
    if (value) {
      this._cancel_gui();
      this.release_focus();
    }
  }
  get button_pressed() {
    return this.toggle_mode ? this._toggled : this._down && (this._inside || this.keep_pressed_outside);
  }
  set button_pressed(on) {
    if (!this.toggle_mode || this._toggled === !!on) return;
    this._toggled = !!on;
    this.toggled.emit(this._toggled);
  }
  set_pressed_no_signal(pressed) {
    if (this.toggle_mode) this._toggled = !!pressed;
  }
  get_draw_mode() {
    if (this.disabled) return BaseButton.DRAW_DISABLED;
    return this.button_pressed || (this._down && (this._inside || this.keep_pressed_outside))
      ? BaseButton.DRAW_PRESSED
      : BaseButton.DRAW_NORMAL;
  }
  _activate_button() {
    if (this.disabled) return;
    if (this.toggle_mode) this.button_pressed = !this._toggled;
    this._pressed?.();
    this.pressed.emit();
  }
  _cancel_gui() {
    if (!this._down) return;
    this._down = this._inside = false;
    this._pressSource = null;
    this.button_up.emit();
  }
  _gui_input(e) {
    if (this.disabled) return;
    if (e instanceof InputEventKey) {
      if (!['Enter', 'Space', ' '].includes(e.keycode) || e.echo) return;
    } else if (!(e instanceof InputEventScreenTouch || e instanceof InputEventScreenDrag)) return;
    const source = e instanceof InputEventKey ? 'key:' + e.keycode : 'touch:' + e.index;
    if (this._down && this._pressSource !== source) return;
    e.accept();
    if (e.canceled) {
      this._cancel_gui();
      return;
    }
    if (e.pressed) {
      if (this._down) return;
      this._down = this._inside = true;
      this._pressSource = source;
      this.button_down.emit();
      if (this.action_mode === 0 && this._down) this._activate_button();
    } else if (this._down) {
      this._inside = !e.position || this._has_point(e.position);
      if (e instanceof InputEventScreenDrag) return;
      if (this._inside && this.action_mode === 1) this._activate_button();
      this._cancel_gui();
    }
  }
}
Object.assign(BaseButton, {
  DRAW_NORMAL: 0,
  DRAW_PRESSED: 1,
  DRAW_DISABLED: 3,
  ACTION_MODE_BUTTON_PRESS: 0,
  ACTION_MODE_BUTTON_RELEASE: 1,
});

class Button extends BaseButton {
  constructor(text = '') {
    super();
    this.text = text;
    this.size = new Vector2(104, 44);
    this.flat = false;
    this.icon = null;
    this.icon_size = new Vector2(24, 24);
    this.icon_gap = 8;
  }
  get_minimum_size() {
    if (!this.game?.d) return new Vector2(44, 44);
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '700 ' + this._font();
    const width = ctx.measureText(String(this.text)).width;
    ctx.restore();
    return new Vector2(Math.max(44, width + 28 + ((this.icon || this.get_theme_icon('icon')) ? this.icon_size.x + (this.text ? this.icon_gap : 0) : 0)), Math.max(44, this._theme('font_size') + 16));
  }
  _draw_builtin() {
    const ctx = this.ctx,
      { x: w, y: h } = this.size,
      mode = this.get_draw_mode();
    const name = mode === 3 ? 'disabled' : mode === 1 ? 'pressed' : 'normal';
    if (!this.flat || mode === 1) this._panel(name, this._theme(name));
    if (this.has_focus() && !this.disabled)
      rounded(ctx, -2, -2, w + 4, h + 4, this._theme('radius') + 2, null, this._theme('focus'), 2);
    const icon = this.icon || this.get_theme_icon('icon');
    const iconWidth = icon ? this.icon_size.x : 0;
    const gap = icon && this.text ? this.icon_gap : 0;
    if (icon) {
      const rect = new Rect2(this.text ? 10 : (w - iconWidth) / 2, (h - this.icon_size.y) / 2, iconWidth, this.icon_size.y);
      drawIcon(ctx, icon, rect, this);
    }
    ctx.font = '700 ' + this._font();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = String(this._theme('font_color'));
    ctx.fillText(
      String(this.text),
      (w + (this.text ? iconWidth + gap : 0)) / 2,
      h / 2 + (mode === 1 && !this.reduced_motion ? 1 : 0),
      Math.max(1, w - 12 - iconWidth - gap),
    );
  }
}
class CheckButton extends Button {
  constructor(text = '') {
    super(text);
    this.toggle_mode = true;
  }
  _draw_builtin() {
    const ctx = this.ctx,
      { x: w, y: h } = this.size;
    rounded(
      ctx,
      w - 42,
      h / 2 - 12,
      42,
      24,
      12,
      this._theme(this.disabled ? 'disabled' : this.button_pressed ? 'fill' : 'track'),
    );
    this.draw_circle(new Vector2(w - (this.button_pressed ? 12 : 30), h / 2), 9, this._theme('thumb'));
    ctx.font = this._font();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = String(this._theme('font_color'));
    ctx.fillText(String(this.text), 0, h / 2, Math.max(1, w - 50));
  }
  get_minimum_size() {
    return super.get_minimum_size().add(new Vector2(26, 0));
  }
}

class Range extends Control {
  constructor() {
    super();
    this.value_changed = new Signal();
    this.changed = new Signal();
    this._min = 0;
    this._max = 100;
    this._step = 0.01;
    this._value = 0;
    this.page = 0;
    this.rounded = false;
    this.allow_greater = false;
    this.allow_lesser = false;
  }
  get min_value() {
    return this._min;
  }
  set min_value(n) {
    this._min = n;
    this._max = Math.max(n, this._max);
    this.value = this._value;
    this.changed.emit();
  }
  get max_value() {
    return this._max;
  }
  set max_value(n) {
    this._max = Math.max(this._min, n);
    this.value = this._value;
    this.changed.emit();
  }
  get step() {
    return this._step;
  }
  set step(n) {
    this._step = Math.max(0, n);
    this.value = this._value;
    this.changed.emit();
  }
  get value() {
    return this._value;
  }
  set value(v) {
    const before = this._value;
    this.set_value_no_signal(v);
    if (before !== this._value) this.value_changed.emit(this._value);
  }
  set_value_no_signal(v) {
    if (!Number.isFinite(v)) throw RangeError('Range needs a finite value');
    if (this._step > 0) v = Number((snapped(v - this._min, this._step) + this._min).toPrecision(14));
    if (this.rounded) v = Math.round(v);
    if (!this.allow_greater) v = Math.min(v, this._max - this.page);
    if (!this.allow_lesser) v = Math.max(v, this._min);
    this._value = v;
  }
  get ratio() {
    return this._max === this._min ? 1 : clamp((this._value - this._min) / (this._max - this._min), 0, 1);
  }
  set ratio(r) {
    this.value = this._min + clamp(r, 0, 1) * (this._max - this._min);
  }
}
class ProgressBar extends Range {
  constructor() {
    super();
    this.show_percentage = true;
    this.size = new Vector2(168, 22);
    this.mouse_filter = Control.MOUSE_FILTER_IGNORE;
  }
  get_minimum_size() {
    return new Vector2(32, this.show_percentage ? 22 : 8);
  }
  _draw_builtin() {
    const { x: w, y: h } = this.size;
    this._panel('background', this._theme('track'));
    rounded(this.ctx, 0, 0, w * this.ratio, h, h / 2, this._theme('fill'));
    if (this.show_percentage) {
      const ctx = this.ctx;
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = String(this._theme('track'));
      ctx.fillStyle = String(this._theme('thumb'));
      const value = Math.round(this.ratio * 100) + '%';
      ctx.strokeText(value, w / 2, h / 2);
      ctx.fillText(value, w / 2, h / 2);
    }
  }
}
class Slider extends Range {
  constructor(vertical = false) {
    super();
    this.vertical = vertical;
    this.step = 1;
    this.editable = true;
    this.drag_started = new Signal();
    this.drag_ended = new Signal();
    this.size = this.get_minimum_size();
    this.focus_mode = Control.FOCUS_ALL;
  }
  get_minimum_size() {
    return this.vertical ? new Vector2(44, 112) : new Vector2(112, 44);
  }
  _cancel_gui() {
    if (this._drag == null) return;
    const value = this._drag;
    this._drag = null;
    this.value = value;
    this.drag_ended.emit(false);
  }
  _gui_input(e) {
    if (!this.editable || e.canceled) {
      this._cancel_gui();
      return;
    }
    if (e instanceof InputEventKey) {
      const sign = ['ArrowLeft', 'ArrowDown'].includes(e.keycode)
        ? -1
        : ['ArrowUp', 'ArrowRight'].includes(e.keycode)
          ? 1
          : 0;
      if (sign && e.pressed) {
        this.value += sign * (this.step || 1);
        e.accept();
      }
      return;
    }
    if (!e.position) return;
    if (e.pressed) {
      this._drag = this.value;
      this.drag_started.emit();
    }
    if (this._drag == null) return;
    const p = this.vertical ? this.size.y - e.position.y : e.position.x;
    this.ratio = (p - 11) / Math.max(1, (this.vertical ? this.size.y : this.size.x) - 22);
    if (e instanceof InputEventScreenTouch && !e.pressed) {
      const changed = this.value !== this._drag;
      this._drag = null;
      this.drag_ended.emit(changed);
    }
    e.accept();
  }
  _draw_builtin() {
    const { x: w, y: h } = this.size;
    const a = this.vertical ? new Vector2(w / 2, h - 11) : new Vector2(11, h / 2),
      b = this.vertical ? new Vector2(w / 2, 11) : new Vector2(w - 11, h / 2);
    const p = a.lerp(b, this.ratio);
    this.ctx.lineCap = 'round';
    this.draw_line(a, b, this._theme('track'), 7);
    this.draw_line(a, p, this._theme('fill'), 7);
    this.draw_circle(p, this._drag == null ? 9 : 11, this._theme('thumb'));
    this.draw_circle(p, this._drag == null ? 9 : 11, this._theme(this.has_focus() ? 'focus' : 'track'), false, 2);
  }
}
class HSlider extends Slider {
  constructor() {
    super(false);
  }
}
class VSlider extends Slider {
  constructor() {
    super(true);
  }
}

function shrink(flags, available, minimum) {
  const size = flags & Control.SIZE_FILL ? Math.max(available, minimum) : minimum;
  return [flags & 8 ? available - size : flags & 4 ? (available - size) / 2 : 0, size];
}
class Container extends Control {
  constructor() {
    super();
    this.mouse_filter = Control.MOUSE_FILTER_PASS;
  }
  _items() {
    return this._children.filter((c) => c instanceof Control && c.visible && !c._queued);
  }
  fit_child_in_rect(child, rect) {
    let min = child.get_combined_minimum_size();
    if (child.get_minimum_size_for_width) min = child.custom_minimum_size.max(child.get_minimum_size_for_width(rect.size.x));
    const [x, w] = shrink(child.size_flags_horizontal, rect.size.x, min.x),
      [y, h] = shrink(child.size_flags_vertical, rect.size.y, min.y);
    child._set_rect(rect.position.add(new Vector2(x, y)), new Vector2(w, h));
  }
  _layout() {
    super._layout();
    this._arrange?.(this._items());
  }
}
class BoxContainer extends Container {
  constructor(vertical = false) {
    super();
    this.vertical = vertical;
    this.alignment = 0;
  }
  _metrics(children) {
    const main = this.vertical ? 'y' : 'x',
      cross = this.vertical ? 'x' : 'y',
      flags = this.vertical ? 'size_flags_vertical' : 'size_flags_horizontal';
    const gap = this._theme('separation');
    const entries = children.map((child) => ({
      child,
      min: this.vertical && child.get_minimum_size_for_width && this.size.x > 0
        ? child.custom_minimum_size.max(child.get_minimum_size_for_width(this.size.x))
        : child.get_combined_minimum_size(),
      ratio: child[flags] & 2 ? Math.max(0, child.size_flags_stretch_ratio) : 0,
    }));
    const total = entries.reduce((sum, e) => sum + e.min[main], Math.max(0, children.length - 1) * gap);
    const breadth = Math.max(0, ...entries.map((e) => e.min[cross]));
    const stretch = entries.reduce((sum, e) => sum + e.ratio, 0);
    return { entries, total, breadth, stretch, main, cross, gap };
  }
  get_minimum_size() {
    const { total, breadth } = this._metrics(this._items());
    return this.vertical ? new Vector2(breadth, total) : new Vector2(total, breadth);
  }
  _arrange(children) {
    const { entries, total, stretch, main, gap } = this._metrics(children),
      extra = Math.max(0, this.size[main] - total);
    let at = stretch ? 0 : (extra * this.alignment) / 2;
    for (const { child, min, ratio } of entries) {
      const n = min[main] + (stretch ? (extra * ratio) / stretch : 0);
      this.fit_child_in_rect(
        child,
        this.vertical ? new Rect2(0, at, this.size.x, n) : new Rect2(at, 0, n, this.size.y),
      );
      at += n + gap;
    }
  }
}
Object.assign(BoxContainer, { ALIGNMENT_BEGIN: 0, ALIGNMENT_CENTER: 1, ALIGNMENT_END: 2 });
class HBoxContainer extends BoxContainer {
  constructor() {
    super(false);
  }
}
class VBoxContainer extends BoxContainer {
  constructor() {
    super(true);
  }
}
class GridContainer extends Container {
  constructor() {
    super();
    this.columns = 1;
  }
  _measure(children) {
    const cols = clamp(Math.trunc(this.columns), 1, Math.max(1, children.length)),
      rows = Math.ceil(children.length / cols);
    const widths = Array(cols).fill(0),
      heights = Array(rows).fill(0),
      wide = new Set(),
      tall = new Set();
    children.forEach((child, i) => {
      const size = child.get_combined_minimum_size(),
        x = i % cols,
        y = Math.floor(i / cols);
      widths[x] = Math.max(widths[x], size.x);
      heights[y] = Math.max(heights[y], size.y);
      if (child.size_flags_horizontal & 2) wide.add(x);
      if (child.size_flags_vertical & 2) tall.add(y);
    });
    const gapX = this._theme('h_separation') ?? this._theme('separation'),
      gapY = this._theme('v_separation') ?? this._theme('separation');
    const sum = (a, g) => a.reduce((x, v) => x + v, 0) + Math.max(0, a.length - 1) * g;
    return {
      cols,
      widths,
      heights,
      wide,
      tall,
      gapX,
      gapY,
      size: new Vector2(sum(widths, gapX), sum(heights, gapY)),
    };
  }
  get_minimum_size() {
    return this._measure(this._items()).size;
  }
  _arrange(children) {
    const { cols, widths, heights, wide, tall, gapX, gapY, size } = this._measure(children);
    for (const i of wide) widths[i] += Math.max(0, this.size.x - size.x) / wide.size;
    for (const i of tall) heights[i] += Math.max(0, this.size.y - size.y) / tall.size;
    let x = 0,
      y = 0;
    children.forEach((child, i) => {
      const w = widths[i % cols],
        h = heights[Math.floor(i / cols)];
      this.fit_child_in_rect(child, new Rect2(x, y, w, h));
      x += w + gapX;
      if (i % cols === cols - 1) {
        x = 0;
        y += h + gapY;
      }
    });
  }
}
class CenterContainer extends Container {
  get_minimum_size() {
    return this._items().reduce((min, c) => min.max(c.get_combined_minimum_size()), new Vector2());
  }
  _arrange(children) {
    for (const c of children) {
      const size = c.get_combined_minimum_size();
      c._set_rect(this.size.sub(size).mul(0.5), size);
    }
  }
}
class MarginContainer extends Container {
  _margins() {
    return ['left', 'top', 'right', 'bottom'].map((side) => this._theme('margin_' + side) ?? 0);
  }
  get_minimum_size() {
    const [l, t, r, b] = this._margins();
    return this._items()
      .reduce((min, c) => min.max(c.get_combined_minimum_size()), new Vector2())
      .add(new Vector2(l + r, t + b));
  }
  _arrange(children) {
    const [l, t, r, b] = this._margins();
    for (const c of children) this.fit_child_in_rect(c, new Rect2(l, t, this.size.x - l - r, this.size.y - t - b));
  }
}
class FlowContainer extends Container {
  constructor(vertical = false) {
    super();
    this.vertical = vertical;
    this.alignment = 0;
  }
  _rows(children, available) {
    const main = this.vertical ? 'y' : 'x', cross = this.vertical ? 'x' : 'y';
    const gap = this._theme('separation');
    const rows = [];
    let row = { entries: [], length: 0, breadth: 0 };
    for (const child of children) {
      let min = child.get_combined_minimum_size();
      if (!this.vertical && child.get_minimum_size_for_width)
        min = child.custom_minimum_size.max(child.get_minimum_size_for_width(available));
      const length = row.length + (row.entries.length ? gap : 0) + min[main];
      if (row.entries.length && length > available) {
        rows.push(row);
        row = { entries: [], length: 0, breadth: 0 };
      }
      row.length += (row.entries.length ? gap : 0) + min[main];
      row.breadth = Math.max(row.breadth, min[cross]);
      row.entries.push({ child, min });
    }
    if (row.entries.length) rows.push(row);
    return { rows, main, cross, gap };
  }
  get_minimum_size() {
    const available = this.size[this.vertical ? 'y' : 'x'] || Infinity;
    const { rows, gap } = this._rows(this._items(), available);
    const length = Math.max(0, ...rows.map(row => row.length));
    const breadth = rows.reduce((sum, row) => sum + row.breadth, 0) + Math.max(0, rows.length - 1) * gap;
    return this.vertical ? new Vector2(breadth, length) : new Vector2(length, breadth);
  }
  _arrange(children) {
    const available = this.size[this.vertical ? 'y' : 'x'];
    const { rows, main, gap } = this._rows(children, available);
    let across = 0;
    for (const row of rows) {
      let at = Math.max(0, available - row.length) * this.alignment / 2;
      for (const { child, min } of row.entries) {
        this.fit_child_in_rect(child, this.vertical
          ? new Rect2(across, at, row.breadth, min[main])
          : new Rect2(at, across, min[main], row.breadth));
        at += min[main] + gap;
      }
      across += row.breadth + gap;
    }
  }
}
class HFlowContainer extends FlowContainer {
  constructor() { super(false); }
}
class VFlowContainer extends FlowContainer {
  constructor() { super(true); }
}
class SafeAreaContainer extends MarginContainer {
  _arrange(children) {
    if (!this._tree) return;
    const safe = this._tree.get_safe_rect();
    const a = this.make_canvas_position_local(safe.position);
    const b = this.make_canvas_position_local(safe.end);
    const [l, t, r, bottom] = this._margins();
    const start = a.max(Vector2.ZERO).add(new Vector2(l, t));
    const end = b.min(this.size).sub(new Vector2(r, bottom));
    for (const child of children) this.fit_child_in_rect(child, new Rect2(start, end.sub(start).max(Vector2.ZERO)));
  }
}
class AspectRatioContainer extends Container {
  constructor() {
    super();
    this.ratio = 1;
  }
  get_minimum_size() {
    return this._items().reduce((size, child) => size.max(child.get_combined_minimum_size()), new Vector2());
  }
  _arrange(children) {
    if (!(this.ratio > 0 && Number.isFinite(this.ratio))) throw RangeError('Expected a positive aspect ratio');
    const width = Math.min(this.size.x, this.size.y * this.ratio);
    const size = new Vector2(width, width / this.ratio);
    for (const child of children) this.fit_child_in_rect(child, new Rect2(this.size.sub(size).mul(0.5), size));
  }
}
module.exports = {
  Control,
  Theme,
  StyleBoxFlat,
  Panel,
  ColorRect,
  Label,
  BaseButton,
  Button,
  CheckButton,
  Range,
  ProgressBar,
  Slider,
  HSlider,
  VSlider,
  Container,
  BoxContainer,
  HBoxContainer,
  VBoxContainer,
  GridContainer,
  CenterContainer,
  MarginContainer,
  FlowContainer,
  HFlowContainer,
  VFlowContainer,
  SafeAreaContainer,
  AspectRatioContainer,
};
