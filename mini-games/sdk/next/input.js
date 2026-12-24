'use strict';
const { Vector2, clamp } = require('./math');
class InputEvent {
  constructor() {
    this.pressed = false;
    this.canceled = false;
    this._actions = [];
    this.handled = false;
  }
  is_pressed() {
    return this.pressed && !this.canceled;
  }
  is_canceled() {
    return this.canceled;
  }
  is_released() {
    return !this.pressed && !this.canceled;
  }
  is_action(action) {
    return this._actions.includes(action);
  }
  is_action_pressed(action, allow_echo = false) {
    return this.is_action(action) && this.is_pressed() && (allow_echo || !this.echo);
  }
  is_action_released(action) {
    return this.is_action(action) && this.is_released();
  }
  get_action_strength(action) {
    return this.is_action(action) && this.is_pressed() ? (this.strength ?? 1) : 0;
  }
  accept() {
    this.handled = true;
  }
}
class InputEventScreenTouch extends InputEvent {
  constructor(position = new Vector2(), pressed = false, canceled = false) {
    super();
    this.position = position;
    this.pressed = pressed;
    this.canceled = canceled;
    this.index = 0;
    this.double_tap = false;
  }
}
class InputEventScreenDrag extends InputEvent {
  constructor(position = new Vector2(), relative = new Vector2(), velocity = new Vector2()) {
    super();
    this.position = position;
    this.relative = relative;
    this.velocity = velocity;
    this.index = 0;
  }
}
class InputEventAction extends InputEvent {
  constructor(action = '', pressed = false, strength = 1) {
    super();
    this.action = action;
    this.pressed = pressed;
    this.strength = strength;
    this._actions = [action];
  }
}
class InputEventKey extends InputEvent {
  constructor(code = '', pressed = false, echo = false) {
    super();
    this.keycode = code;
    this.pressed = pressed;
    this.echo = echo;
  }
  is_echo() {
    return this.echo;
  }
}
class InputMap {
  constructor() {
    this._actions = new Map();
  }
  add_action(name, deadzone = 0.2) {
    if (!this.has_action(name)) this._actions.set(name, { events: new Map(), deadzone: clamp(deadzone, 0, 1) });
  }
  has_action(name) {
    return this._actions.has(name);
  }
  erase_action(name) {
    return this._actions.delete(name);
  }
  get_actions() {
    return Array.from(this._actions.keys());
  }
  action_set_deadzone(name, deadzone) {
    this._require(name).deadzone = clamp(deadzone, 0, 1);
  }
  action_get_deadzone(name) {
    return this._actions.get(name)?.deadzone ?? 0;
  }
  _require(name) {
    if (!this.has_action(name)) throw Error('Unknown action ' + name);
    return this._actions.get(name);
  }
  _key(e) {
    if (e instanceof InputEventScreenTouch) return 'touch:' + e.index;
    if (e instanceof InputEventKey) return 'key:' + e.keycode;
    if (e instanceof InputEventAction) return 'action:' + e.action;
    throw TypeError('Expected a touch, key or action');
  }
  action_add_event(name, event) {
    this._require(name).events.set(this._key(event), event);
  }
  action_get_events(name) {
    return Array.from(this._require(name).events.values());
  }
  action_has_event(name, event) {
    return this._require(name).events.has(this._key(event));
  }
  action_erase_event(name, event) {
    return this._require(name).events.delete(this._key(event));
  }
  action_erase_events(name) {
    this._require(name).events.clear();
  }
  event_is_action(event, name) {
    return (
      (event instanceof InputEventAction && event.action === name) ||
      (!(event instanceof InputEventScreenDrag) && this.has_action(name) && this.action_has_event(name, event))
    );
  }
}
class Input {
  constructor(map = new InputMap()) {
    this.map = map;
    this._sources = new Map();
    this._pressed = new Set();
    this._released = new Set();
  }
  _change(name, source, strength) {
    if (!this.map.has_action(name)) this.map.add_action(name);
    if (!this._sources.has(name)) this._sources.set(name, new Map());
    const list = this._sources.get(name),
      was = list.size;
    if (strength > 0) list.set(source, clamp(strength, 0, 1));
    else list.delete(source);
    if (!was && list.size) this._pressed.add(name);
    if (was && !list.size) this._released.add(name);
  }
  action_press(name, strength = 1, source = 'virtual') {
    this._change(name, source, strength);
  }
  action_release(name, source = 'virtual') {
    this._change(name, source, 0);
  }
  release_source(source) {
    for (const name of this._sources.keys()) this._change(name, source, 0);
  }
  parse_input_event(event) {
    if (
      !(
        event instanceof InputEventScreenTouch ||
        event instanceof InputEventKey ||
        event instanceof InputEventAction
      )
    )
      return;
    if (event instanceof InputEventAction && !this.map.has_action(event.action)) this.map.add_action(event.action);
    event._actions = this.map.get_actions().filter((name) => this.map.event_is_action(event, name));
    const key = this.map._key(event);
    for (const [name, sources] of this._sources)
      if (sources.has(key) && !event._actions.includes(name)) this._change(name, key, 0);
    for (const name of event._actions) this._change(name, key, event.get_action_strength(name));
  }
  is_action_pressed(name) {
    return this.map.has_action(name) && !!this._sources.get(name)?.size;
  }
  is_action_just_pressed(name) {
    return this.map.has_action(name) && this._pressed.has(name);
  }
  is_action_just_released(name) {
    return this.map.has_action(name) && this._released.has(name);
  }
  get_action_strength(name) {
    if (!this.is_action_pressed(name)) return 0;
    return Math.max(...this._sources.get(name).values());
  }
  get_action_raw_strength(name) {
    return this.get_action_strength(name);
  }
  get_axis(negative, positive) {
    return this.get_action_strength(positive) - this.get_action_strength(negative);
  }
  get_vector(left, right, up, down, deadzone = -1) {
    const v = new Vector2(this.get_axis(left, right), this.get_axis(up, down)),
      m = v.length();
    if (deadzone < 0)
      deadzone = [left, right, up, down].reduce((sum, k) => sum + this.map.action_get_deadzone(k), 0) * 0.25;
    if (m <= deadzone) return new Vector2();
    return m > 1 ? v.div(m) : v.mul((m - deadzone) / (1 - deadzone) / m);
  }
  flush_buffered_events() {
    this._pressed.clear();
    this._released.clear();
  }
  release_pressed_events() {
    this._sources.clear();
    this.flush_buffered_events();
  }
}
module.exports = {
  Input,
  InputMap,
  InputEvent,
  InputEventAction,
  InputEventKey,
  InputEventScreenTouch,
  InputEventScreenDrag,
};
