'use strict';
const { Vector2 } = require('./math');
const { Rect2, Transform2D } = require('./geometry');
const { Signal } = require('./signals');
const { Tween } = require('./tween');
const { Input, InputEventScreenTouch, InputEventScreenDrag, InputEventKey } = require('./input');

function matchesName(name, pattern) {
  let i = 0,
    j = 0,
    star = -1,
    resume = 0;
  while (i < name.length) {
    if (pattern[j] === '*') {
      star = j++;
      resume = i;
      continue;
    }
    if (pattern[j] === name[i] || (pattern[j] === '?' && name[i] !== '.')) {
      i++;
      j++;
      continue;
    }
    if (star < 0) return false;
    j = star + 1;
    i = ++resume;
  }
  while (pattern[j] === '*') j++;
  return j === pattern.length;
}
function matchesType(node, type) {
  if (!type) return true;
  for (let k = Object.getPrototypeOf(node); k && k !== Object.prototype; k = Object.getPrototypeOf(k))
    if (k.constructor?.name === type) return true;
  return false;
}
function invoke(node, method, args) {
  if (method === 'constructor' || method === '__proto__' || method === 'prototype')
    throw TypeError('Invalid method');
  if (!node._freed && typeof node[method] === 'function') node[method](...args);
}
class Node {
  constructor(game = null) {
    this.game = game;
    this.name = this.constructor.name;
    this.owner = null;
    this._parent = null;
    this._children = [];
    this._tree = null;
    this._groups = new Set();
    this._freed = false;
    this._queued = false;
    this._readyDone = false;
    this._processEnabled = true;
    this._physicsEnabled = true;
    this._inputEnabled = true;
    this._unhandledEnabled = true;
    this.process_mode = Node.PROCESS_MODE_INHERIT;
    this.process_priority = 0;
    this.process_physics_priority = 0;
    this.ready = new Signal();
    this.tree_entered = new Signal();
    this.tree_exiting = new Signal();
    this.tree_exited = new Signal();
    this.child_entered_tree = new Signal();
    this.child_exiting_tree = new Signal();
  }
  get reduced_motion() {
    return this._tree?.reduced_motion ?? false;
  }
  get input() {
    return this._tree.input;
  }
  get input_map() {
    return this._tree.input.map;
  }
  get_parent() {
    return this._parent;
  }
  get_tree() {
    return this._tree;
  }
  get_viewport() {
    return this._tree;
  }
  is_inside_tree() {
    return !!this._tree;
  }
  is_node_ready() {
    return this._readyDone && this.is_inside_tree();
  }
  request_ready() {
    this._readyDone = false;
  }
  get_children() {
    return this._children.slice();
  }
  add_sibling(node) {
    if (!this._parent) throw Error('A sibling needs a parent');
    const parent = this._parent;
    parent.add_child(node);
    if (node._parent === parent && this._parent === parent) parent.move_child(node, this.get_index() + 1);
    return node;
  }
  get_path_to(node) {
    const chain = [];
    for (let p = this; p; p = p._parent) chain.push(p);
    const suffix = [];
    for (let p = node; p; p = p._parent) {
      const n = chain.indexOf(p);
      if (n >= 0) return [...Array(n).fill('..'), ...suffix.reverse()].join('/') || '.';
      suffix.push(p.name);
    }
    throw Error('Nodes do not share a parent');
  }
  find_child(pattern, recursive = true, owned = true) {
    for (const node of this._children) {
      if (owned && !node.owner) continue;
      if (matchesName(node.name, pattern)) return node;
      const match = recursive && node.find_child(pattern, true, owned);
      if (match) return match;
    }
    return null;
  }
  find_children(pattern, type = '', recursive = true, owned = true) {
    const list = [];
    const visit = (node) => {
      for (const child of node._children) {
        if (owned && !child.owner) continue;
        if (matchesName(child.name, pattern) && matchesType(child, type)) list.push(child);
        if (recursive) visit(child);
      }
    };
    visit(this);
    return list;
  }
  find_parent(pattern) {
    for (let node = this._parent; node; node = node._parent) if (matchesName(node.name, pattern)) return node;
    return null;
  }
  get_tree_string() {
    let result = '';
    const visit = (node) => {
      result += this.get_path_to(node) + '\n';
      for (const c of node._children) visit(c);
    };
    visit(this);
    return result;
  }
  is_greater_than(other) {
    if (!this._tree || other?._tree !== this._tree) return false;
    const list = this._tree._list();
    return list.indexOf(this) > list.indexOf(other);
  }
  propagate_call(method, args = [], parent_first = false) {
    const children = this.get_children();
    if (parent_first) invoke(this, method, args);
    for (const child of children) if (child._parent === this) child.propagate_call(method, args, parent_first);
    if (!parent_first) invoke(this, method, args);
  }
  propagate_notification(what) {
    this.propagate_call('_notification', [what], true);
  }
  get_child_count() {
    return this._children.length;
  }
  get_child(i) {
    return this._children.at(i) ?? null;
  }
  get_index() {
    return this._parent ? this._parent._children.indexOf(this) : 0;
  }
  is_ancestor_of(node) {
    for (let p = node._parent; p; p = p._parent) if (p === this) return true;
    return false;
  }
  add_child(node) {
    if (
      !(node instanceof Node) ||
      node === this ||
      node._parent ||
      node._tree ||
      node._freed ||
      this._leaving ||
      this._freed ||
      node.is_ancestor_of(this)
    )
      throw Error('Expected an unattached live child');
    if (this._children.some((n) => n.name === node.name)) {
      const base = node.name;
      let i = 2;
      while (this._children.some((n) => n.name === base + i)) i++;
      node.name = base + i;
    }
    node._parent = this;
    this._children.push(node);
    if (this._tree) {
      this._tree._nodes = null;
      node._enter(this._tree);
      if (this._active) node._activate();
    }
    return node;
  }
  remove_child(node) {
    if (node._parent !== this) throw Error('Not a child');
    if (node._leaving) return;
    if (node._tree) node._leave();
    this._children.splice(this._children.indexOf(node), 1);
    node._parent = null;
    const releaseOwners = (n) => {
      if (n.owner && !n.owner.is_ancestor_of(n)) n.owner = null;
      for (const c of n._children) releaseOwners(c);
    };
    releaseOwners(node);
    if (this._tree) this._tree._nodes = null;
  }
  move_child(node, index) {
    if (node._parent !== this) throw Error('Not a child');
    if (index < 0) index += this._children.length;
    this._children.splice(node.get_index(), 1);
    this._children.splice(index, 0, node);
    if (this._tree) this._tree._nodes = null;
  }
  reparent(parent, keep_global_transform = true) {
    if (parent === this || this.is_ancestor_of(parent) || parent._freed) throw Error('Invalid parent');
    const transform = keep_global_transform ? this.global_transform : null;
    this._parent?.remove_child(this);
    parent.add_child(this);
    if (transform) this.global_transform = transform;
  }
  _enter(tree) {
    this._tree = tree;
    this.game = tree.game;
    this._internal_enter?.();
    this._enter_tree?.();
    this.tree_entered.emit();
    this._parent?.child_entered_tree.emit(this);
    for (const child of this.get_children()) if (!child._tree && child._parent === this) child._enter(tree);
  }
  _activate() {
    if (this._active || !this._tree) return;
    this._active = true;
    for (const child of this.get_children()) child._activate();
    if (!this._tree) return;
    if (!this._readyDone) {
      this._readyDone = true;
      this._internal_ready?.();
      this._ready?.();
      this.ready.emit();
    }
  }
  _leave() {
    const tree = this._tree;
    this._leaving = true;
    tree._releaseNodeInput(this);
    if (tree._focus === this) this.release_focus();
    if (tree.camera === this) tree.camera = null;
    for (const child of this.get_children().reverse()) if (child._tree) child._leave();
    this._exit_tree?.();
    this._internal_exit?.();
    this.tree_exiting.emit();
    this._parent?.child_exiting_tree.emit(this);
    this._tree = null;
    this._active = false;
    tree._nodes = null;
    this.tree_exited.emit();
    this._leaving = false;
  }
  get_node_or_null(path) {
    const parts = String(path).split('/');
    let n = this;
    if (parts[0] === '') {
      n = this._tree?.root;
      parts.shift();
      if (parts[0] === 'root') parts.shift();
      if (parts[0] === n?.name) parts.shift();
    }
    for (const key of parts) {
      if (!key || key === '.') continue;
      n = key === '..' ? n?._parent : n?._children.find((child) => child.name === key);
      if (!n) return null;
    }
    return n ?? null;
  }
  has_node(path) {
    return !!this.get_node_or_null(path);
  }
  get_node(path) {
    const n = this.get_node_or_null(path);
    if (!n) throw Error('Node not found: ' + path);
    return n;
  }
  get_path() {
    return this._parent ? this._parent.get_path() + '/' + this.name : '/root/' + this.name;
  }
  add_to_group(name) {
    this._groups.add(name);
  }
  remove_from_group(name) {
    this._groups.delete(name);
  }
  is_in_group(name) {
    return this._groups.has(name);
  }
  get_groups() {
    return [...this._groups];
  }
  set_process(enable) {
    this._processEnabled = enable;
  }
  set_physics_process(enable) {
    this._physicsEnabled = enable;
  }
  set_process_input(enable) {
    this._inputEnabled = enable;
  }
  is_processing_input() {
    return this._inputEnabled;
  }
  set_process_unhandled_input(enable) {
    this._unhandledEnabled = !!enable;
  }
  is_processing_unhandled_input() {
    return this._unhandledEnabled;
  }
  is_processing() {
    return this._processEnabled;
  }
  is_physics_processing() {
    return this._physicsEnabled;
  }
  can_process() {
    if (!this._tree || this._freed || this._queued) return false;
    let mode = Node.PROCESS_MODE_INHERIT;
    for (let n = this; n; n = n._parent) {
      if (n._queued) return false;
      if (mode === Node.PROCESS_MODE_INHERIT) mode = n.process_mode;
    }
    return (
      mode === Node.PROCESS_MODE_ALWAYS ||
      (mode !== Node.PROCESS_MODE_DISABLED && (mode === Node.PROCESS_MODE_WHEN_PAUSED) === this._tree.paused)
    );
  }
  get_process_delta_time() {
    return this._tree?.delta ?? 0;
  }
  get_physics_process_delta_time() {
    return this._tree?.delta ?? 0;
  }
  create_tween() {
    if (!this._tree) throw Error('Add this node before creating its tween');
    return this._tree.create_tween().bind_node(this);
  }
  call_deferred(method, ...args) {
    if (!this._tree) throw Error('Add this node before deferring work');
    const tree = this._tree;
    tree._deferred.push(() => {
      if (this._tree === tree && !this._queued) invoke(this, method, args);
    });
  }
  is_queued_for_deletion() {
    return this._queued;
  }
  queue_free() {
    if (this._queued || this._freed) return;
    if (!this._tree) {
      this.free();
      return;
    }
    this._queued = true;
    this._tree._delete.add(this);
  }
  free() {
    if (this._freed || this._leaving) return;
    if (this._parent) this._parent.remove_child(this);
    else if (this._tree) this._leave();
    this._freed = true;
    for (const child of this.get_children()) child.free();
    for (const field of Object.values(this)) if (field instanceof Signal) field.clear();
  }
}
Object.assign(Node, {
  PROCESS_MODE_INHERIT: 0,
  PROCESS_MODE_PAUSABLE: 1,
  PROCESS_MODE_WHEN_PAUSED: 2,
  PROCESS_MODE_ALWAYS: 3,
  PROCESS_MODE_DISABLED: 4,
  CONNECT_ONE_SHOT: 4,
});

class Timer extends Node {
  constructor() {
    super();
    this.wait_time = 1;
    this.one_shot = false;
    this.autostart = false;
    this.paused = false;
    this.process_callback = Timer.TIMER_PROCESS_IDLE;
    this.timeout = new Signal();
    this.stop();
  }
  get wait_time() {
    return this._wait;
  }
  set wait_time(value) {
    if (!Number.isFinite(value) || value <= 0) throw RangeError('Timer needs positive seconds');
    this._wait = value;
  }
  get time_left() {
    return Math.max(0, this._time);
  }
  _internal_ready() {
    if (this.autostart) {
      this.start();
      this.autostart = false;
    }
  }
  start(seconds = -1) {
    if (seconds > 0) this.wait_time = seconds;
    this._time = this.wait_time;
    this._stopped = false;
  }
  stop() {
    this._stopped = true;
    this._time = 0;
    this.autostart = false;
  }
  is_stopped() {
    return this._stopped;
  }
  _update_timer(dt) {
    if (this.paused || this._stopped) return;
    this._time -= dt;
    if (this._time < 0) {
      if (this.one_shot) this.stop();
      else this._time += this.wait_time;
      this.timeout.emit();
    }
  }
  _internal_physics_process(dt) {
    if (this.process_callback === 0) this._update_timer(dt);
  }
  _internal_process(dt) {
    if (this.process_callback === 1) this._update_timer(dt);
  }
}
Object.assign(Timer, { TIMER_PROCESS_PHYSICS: 0, TIMER_PROCESS_IDLE: 1 });

class SceneTreeTimer {
  constructor(seconds, always) {
    if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('Expected nonnegative seconds');
    this.time_left = seconds;
    this.timeout = new Signal();
    this._always = always;
  }
}
class PackedScene {
  constructor(factory) {
    this._factory = factory;
  }
  can_instantiate() {
    return typeof this._factory === 'function';
  }
  instantiate() {
    const node = this._factory();
    if (!(node instanceof Node) || node._freed || node.is_inside_tree() || node.get_parent())
      throw TypeError('Expected a new scene root');
    return node;
  }
}

class SceneTree {
  constructor(root, game, options = {}) {
    if (root._parent || root._tree || root._freed) throw Error('Expected an unattached scene');
    this.root = this.current_scene = root;
    this._source = options.source ?? null;
    this._unique = new Set();
    this.scene_changed = new Signal();
    this.game = game;
    this.size = new Vector2(options.size ?? new Vector2(360, 480));
    this.reduced_motion =
      options.reduced_motion ?? (typeof wx !== 'undefined' && wx.getExtConfigSync?.()?.reducedMotion === true);
    this.input = new Input();
    this.paused = false;
    this.camera = null;
    this._tweens = [];
    this._timers = [];
    this._deferred = [];
    this._delete = new Set();
    this._systems = new Map();
    this._nodes = null;
    this._pointer = null;
    this._pointers = new Map();
    this._captures = new Map();
    this._touchOwners = new Map();
    this.safe_area = null;
    this._keys = new Set();
    this._capture = null;
    this._focus = null;
    this._time = 0;
    this.delta = 1 / 60;
    this.frame = 0;
    this.process_frame = new Signal();
    this.physics_frame = new Signal();
    this.size_changed = new Signal();
    root._enter(this);
    root._activate();
  }
  _list() {
    if (!this._nodes) {
      const nodes = [];
      const visit = (n) => {
        nodes.push(n);
        for (const child of n._children) visit(child);
      };
      if (this.root._tree === this) visit(this.root);
      this._nodes = nodes;
    }
    return this._nodes;
  }
  get_frame() {
    return this.frame;
  }
  get_node_count() {
    return this._list().length;
  }
  has_group(name) {
    return this.get_first_node_in_group(name) !== null;
  }
  get_node_count_in_group(group) {
    return this.get_nodes_in_group(group).length;
  }
  queue_delete(node) {
    if (node._tree !== this) throw Error('The node must belong to this scene');
    node.queue_free();
  }
  set_group(group, property, value) {
    this.set_group_flags(0, group, property, value);
  }
  get_nodes_in_group(name) {
    return this._list().filter((n) => n.is_in_group(name));
  }
  get_first_node_in_group(name) {
    return this._list().find((n) => n.is_in_group(name)) ?? null;
  }
  _group(flags, group, op, run) {
    const deferred = flags & 2,
      unique = deferred && flags & 4,
      key = JSON.stringify([group, op]);
    if (unique && this._unique.has(key)) return;
    if (unique) this._unique.add(key);
    const runList = (nodes) => {
      if (flags & 1) nodes.reverse();
      for (const node of nodes) if (node._tree === this && !node._queued) run(node);
    };
    if (!deferred) {
      runList(this.get_nodes_in_group(group));
      return;
    }
    const targets = unique ? null : this.get_nodes_in_group(group);
    this._deferred.push(() => {
      if (unique) this._unique.delete(key);
      runList(targets ?? this.get_nodes_in_group(group));
    });
  }
  call_group(group, method, ...args) {
    this.call_group_flags(0, group, method, ...args);
  }
  call_group_flags(flags, group, method, ...args) {
    this._group(flags, group, ['call', method], (n) => invoke(n, method, args));
  }
  set_group_flags(flags, group, property, value) {
    if (
      typeof property !== 'string' ||
      property.startsWith('_') ||
      property === 'constructor' ||
      property === 'prototype'
    )
      throw TypeError('Expected a public field');
    this._group(flags, group, ['set', property], (n) => {
      if (property in n && typeof n[property] !== 'function') n[property] = value;
    });
  }
  notify_group(group, what) {
    this.notify_group_flags(0, group, what);
  }
  notify_group_flags(flags, group, what) {
    this._group(flags, group, ['notify', what], (n) => n._notification?.(what));
  }
  get_visible_rect() {
    return new Rect2(Vector2.ZERO, this.size);
  }
  create_timer(seconds, process_always = true) {
    const t = new SceneTreeTimer(seconds, process_always);
    this._timers.push(t);
    return t;
  }
  create_tween() {
    const t = new Tween();
    this._tweens.push(t);
    return t;
  }
  get_processed_tweens() {
    return this._tweens.filter((t) => t.is_valid());
  }
  _runList(key, run) {
    const old = this[key];
    this[key] = [];
    for (const item of old) {
      if (!this.current_scene) {
        if (key === '_tweens') item.kill();
        continue;
      }
      const keep = run(item);
      if (keep && this.current_scene) this[key].push(item);
      else if (keep && key === '_tweens') item.kill();
    }
  }
  _processNodes(physics) {
    const field = physics ? 'process_physics_priority' : 'process_priority';
    let nodes = this._list();
    if (nodes.some((n) => n[field])) nodes = nodes.slice().sort((a, b) => a[field] - b[field]);
    for (const n of nodes) {
      if (n._tree !== this || !n.can_process()) continue;
      if (physics) {
        n._internal_physics_process?.(this.delta);
        if (n._physicsEnabled && n._tree === this && !n._queued) n._physics_process?.(this.delta);
      } else {
        n._internal_process?.(this.delta);
        if (n._processEnabled && n._tree === this && !n._queued) n._process?.(this.delta);
      }
    }
  }
  tick(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid time step');
    if (this._disposed) return;
    if (!this.current_scene || this.root._freed) {
      this._installScene();
      return;
    }
    this._sweepInput();
    this.delta = dt;
    this.frame++;
    this._time += dt;
    this.physics_frame.emit();
    this._processNodes(true);
    for (const system of this._systems.values()) if (this.current_scene) system.after_physics?.();
    if (!this.current_scene) return this._installScene();
    this.process_frame.emit();
    this._processNodes(false);
    if (!this.current_scene) return this._installScene();
    this._runList('_timers', (timer) => {
      if (this.paused && !timer._always) return true;
      timer.time_left -= dt;
      if (timer.time_left > 0) return true;
      timer.time_left = 0;
      timer.timeout.emit();
      return false;
    });
    this._runList('_tweens', (t) => {
      if (!t._owner && this.paused) return t.is_valid();
      return t._advance(dt);
    });
    this.input.flush_buffered_events();
    for (const fn of this._deferred.splice(0)) if (this.current_scene) fn();
    for (const node of this._delete) node.free();
    this._delete.clear();
    this._installScene();
  }
  _layout() {
    for (const node of this._list()) if (node._tree === this) node._layout?.();
  }
  _paintOrder() {
    const entries = [];
    const visit = (n, z, layer, alpha, clip) => {
      if (n.visible === false || n._queued) return;
      z = (n.z_as_relative === false ? 0 : z) + (n.z_index ?? 0);
      layer = n._canvasLayer ?? layer;
      alpha *= n.modulate?.a ?? 1;
      if (n._render || n._dispatch_gui) entries.push({ node: n, z, layer, alpha, clip });
      if (n.clip_contents) clip = { node: n, parent: clip };
      let children = n._children;
      if (n.y_sort_enabled)
        children = children.slice().sort((a, b) => (a.position?.y ?? 0) - (b.position?.y ?? 0));
      for (const child of children) visit(child, z, layer, alpha, clip);
    };
    if (this.root._tree === this) visit(this.root, 0, 0, 1, null);
    return entries.sort((a, b) => a.layer - b.layer || a.z - b.z);
  }
  get_canvas_transform() {
    return this.camera?.enabled ? this.camera._view() : Transform2D.IDENTITY;
  }
  _screenPosition(p) {
    return this.get_canvas_transform().affine_inverse().xform(p);
  }
  draw() {
    const ctx = this.game.d.ctx;
    this._layout();
    for (const { node, alpha, clip } of this._paintOrder()) {
      if (!node._render || !node._tree || alpha <= 0) continue;
      ctx.save();
      try {
        for (let c = clip; c; c = c.parent) c.node._apply_clip(ctx);
        node._render(ctx, alpha);
      } finally {
        ctx.restore();
      }
    }
  }
  set_input_as_handled() {
    this._event?.accept();
  }
  is_input_handled() {
    return !!this._event?.handled;
  }
  _inputLive(node) {
    return node?._tree === this && node.can_process() &&
      (typeof node.is_visible_in_tree !== 'function' || node.is_visible_in_tree()) &&
      node.mouse_filter !== 2 && !node.disabled;
  }
  claim_touch(index, owner) {
    if (!this._pointers.has(index) || this._captures.has(index) || owner?._tree !== this) return false;
    const current = this._touchOwners.get(index);
    if (current && current !== owner) return false;
    if ([...this._touchOwners.values()].includes(owner) && current !== owner) return false;
    this._touchOwners.set(index, owner);
    return true;
  }
  release_touch(index, owner) {
    if (this._touchOwners.get(index) === owner) this._touchOwners.delete(index);
  }
  get_touch_owner(index) {
    return this._captures.get(index) ?? this._touchOwners.get(index) ?? null;
  }
  _releaseNodeInput(node) {
    for (const [index, owner] of [...this._captures, ...this._touchOwners])
      if (owner === node) this.cancel_touch(index);
  }
  _sweepInput() {
    for (const [index, node] of [...this._captures, ...this._touchOwners])
      if (!this._inputLive(node)) this.cancel_touch(index);
    if (this._focus && !this._inputLive(this._focus)) this._focus.release_focus();
  }
  _cancelCapture(index) {
    const entries = index === undefined ? [...this._captures] : [[index, this._captures.get(index)]];
    for (const [id, node] of entries) {
      this._captures.delete(id);
      node?._cancel_gui?.();
    }
    this._capture = this._captures.get(0) ?? null;
  }
  _gui(e) {
    if (e instanceof InputEventKey && this._inputLive(this._focus)) this._focus._dispatch_gui(e);
    if (!e.position) return;
    const touch = e instanceof InputEventScreenTouch, index = e.index;
    if (touch && e.pressed) {
      this._layout();
      for (const { node, clip } of this._paintOrder().reverse()) {
        if (!node._dispatch_gui || !this._inputLive(node) || !node._hit(e.position)) continue;
        let blocked = false;
        for (let c = clip; c; c = c.parent) if (!c.node._hit(e.position)) blocked = true;
        if (blocked) continue;
        if ([...this._captures.values()].includes(node)) { e.accept(); break; }
        node._dispatch_gui(e);
        if (node.mouse_filter === 0 || e.handled) {
          if (this._inputLive(node) && this._pointers.has(index)) this._captures.set(index, node);
          this._capture = this._captures.get(0) ?? null;
          e.accept();
          break;
        }
      }
    } else if (this._captures.has(index)) {
      const node = this._captures.get(index);
      if (!this._inputLive(node)) this._cancelCapture(index);
      else {
        if (touch) this._captures.delete(index);
        node._dispatch_gui(e);
        if (e.canceled) node._cancel_gui?.();
      }
      this._capture = this._captures.get(0) ?? null;
      e.accept();
    }
  }
  push_input(e) {
    if (!this.current_scene) return;
    const previous = this._event;
    this._event = e;
    try {
      if (e.position) {
        this._lastPointer = e.position.clone();
        e.world_position = this._screenPosition(e.position);
      }
      this.input.parse_input_event(e);
      const owner = this._touchOwners.get(e.index);
      const releasing = e instanceof InputEventScreenTouch && !e.pressed;
      if (owner && e.position) {
        owner._unhandled_input?.(e);
        if (releasing) this.release_touch(e.index, owner);
        e.accept();
      }
      const list = this._list().slice().reverse();
      for (const node of list) {
        if (e.handled) break;
        if (node._tree === this && node._inputEnabled && node.can_process()) node._input?.(e);
      }
      if (!e.handled) this._gui(e);
      else if (releasing) this._cancelCapture(e.index);
      for (const node of list) {
        if (e.handled) break;
        if (node._tree === this && node._unhandledEnabled && node.can_process()) node._unhandled_input?.(e);
      }
      if (releasing) this._touchOwners.delete(e.index);
    } finally {
      this._event = previous;
    }
  }
  down(x, y, index = 0) {
    if (!this.current_scene || this._disposed || this._canceling || this._pointers.has(index)) return;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this._sweepInput();
    const p = new Vector2(x, y);
    const pointer = { p, at: this._time, start: p, began: this._time, dragged: false };
    this._pointers.set(index, pointer);
    if (index === 0) this._pointer = pointer;
    const e = new InputEventScreenTouch(p, true);
    e.index = index;
    e.double_tap = !!this._lastTap && this._time - this._lastTap.at <= 0.32 && p.distance_to(this._lastTap.p) < 20;
    this._lastTap = null;
    this.push_input(e);
  }
  move(x, y, index = 0) {
    this._sweepInput();
    const pointer = this._pointers.get(index);
    if (!pointer || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const p = new Vector2(x, y), relative = p.sub(pointer.p);
    const velocity = relative.div(Math.max(1 / 120, this._time - pointer.at));
    pointer.dragged ||= p.distance_to(pointer.start) >= 12;
    pointer.p = p;
    pointer.at = this._time;
    const e = new InputEventScreenDrag(p, relative, velocity);
    e.index = index;
    this.push_input(e);
  }
  up(x, y, index = 0) {
    this._sweepInput();
    const pointer = this._pointers.get(index);
    if (!pointer) return;
    const p = Number.isFinite(x) && Number.isFinite(y) ? new Vector2(x, y) : pointer.p;
    if (!pointer.dragged && this._time - pointer.began <= 0.32 && p.distance_to(pointer.start) < 12)
      this._lastTap = { p, at: this._time };
    this._pointers.delete(index);
    if (index === 0) this._pointer = null;
    const e = new InputEventScreenTouch(p, false);
    e.index = index;
    this.push_input(e);
  }
  cancel_touch(index = 0) {
    const pointer = this._pointers.get(index);
    this._pointers.delete(index);
    if (index === 0) this._pointer = null;
    this._lastTap = null;
    if (pointer) {
      const e = new InputEventScreenTouch(pointer.p, false, true);
      e.index = index;
      this.push_input(e);
    }
    const owner = this._touchOwners.get(index);
    this._touchOwners.delete(index);
    owner?.cancel?.();
    this._cancelCapture(index);
  }
  cancel() {
    if (this._canceling) return;
    this._canceling = true;
    try {
      for (const index of [...this._pointers.keys()]) this.cancel_touch(index);
      this._lastTap = null;
      this._cancelCapture();
      this._touchOwners.clear();
      const held = [...this._keys];
      this._keys.clear();
      for (const code of held) {
        const up = new InputEventKey(code, false);
        up.canceled = true;
        this.push_input(up);
      }
      this._focus?._cancel_gui?.();
      this.input.release_pressed_events();
    } finally {
      this._canceling = false;
    }
  }
  key(code, pressed, echo = false) {
    if (!this.current_scene || this._disposed || (pressed && this._canceling)) return;
    this._sweepInput();
    if (pressed) this._keys.add(code);
    else this._keys.delete(code);
    this.push_input(new InputEventKey(code, pressed, echo));
  }
  get_safe_rect() {
    return this.safe_area ? new Rect2(this.safe_area.position, this.safe_area.size) : this.get_visible_rect();
  }
  configure(config, labels) {
    this.game.language = config.language ?? 'en';
    this._config = [config, labels];
    this.current_scene?._configure?.(config, labels);
  }
  resize(viewport, layer) {
    this.cancel();
    this.size = new Vector2(viewport.width, viewport.height);
    const safe = viewport.safeArea;
    if (safe) {
      const left = Math.max(0, Math.min(this.size.x, safe.left ?? safe.x ?? 0));
      const top = Math.max(0, Math.min(this.size.y, safe.top ?? safe.y ?? 0));
      const right = Math.max(left, Math.min(this.size.x, safe.right ?? left + (safe.width ?? this.size.x - left)));
      const bottom = Math.max(top, Math.min(this.size.y, safe.bottom ?? top + (safe.height ?? this.size.y - top)));
      this.safe_area = new Rect2(left, top, right - left, bottom - top);
    } else this.safe_area = null;
    this._viewport = [viewport, layer];
    this.current_scene?._resize?.(viewport, layer);
    this.size_changed.emit();
  }
  still() {
    if (this._pending) return false;
    return this.current_scene?._still?.() ?? false;
  }
  pause() {
    this.cancel();
    this.current_scene?._pause?.();
  }
  resume() {
    this.current_scene?._resume?.();
  }
  change_scene_to_packed(scene) {
    if (!(scene instanceof PackedScene) || !scene.can_instantiate())
      throw TypeError('Expected an instantiable PackedScene');
    return this._replace(scene.instantiate(), scene);
  }
  change_scene_to_node(node) {
    return this._replace(node, null);
  }
  reload_current_scene() {
    if (!this.current_scene || !this._source) return 3;
    return this.change_scene_to_packed(this._source);
  }
  _replace(node, source) {
    if (this._disposed || this._changing) throw Error('Scene tree unavailable during cleanup');
    if (!(node instanceof Node) || node._parent || node._freed || node._tree || node._queued || node === this.root)
      throw TypeError('Expected an unattached scene root');
    if (this._pending?.node === node) return 0;
    this._detachScene();
    this._pending?.node.free();
    this._pending = { node, source };
    return 0;
  }
  _detachScene() {
    if (!this.current_scene) return;
    this._changing = true;
    try {
      this.cancel();
      this._event?.accept();
      if (this.root._tree === this) this.root._leave();
      this.current_scene = null;
      this._source = null;
    } finally {
      this._changing = false;
    }
  }
  _freeScene() {
    this.root.free();
    for (const node of this._delete) node.free();
    for (const tween of this._tweens) tween.kill();
    this._tweens = [];
    this._timers = [];
    this._systems.clear();
    this._deferred = [];
    this._delete.clear();
    this._unique.clear();
    this._nodes = null;
    this._lastPointer = null;
    this.input.flush_buffered_events();
  }
  _installScene() {
    const next = this._pending;
    if (!next || this._disposed) return;
    this._pending = null;
    this._freeScene();
    const node = next.node;
    if (node._freed || node._parent || node._tree) throw Error('Scene root changed while pending');
    this.root = this.current_scene = node;
    this._source = next.source;
    node._enter(this);
    node._activate();
    if (this.current_scene === node && this._config) node._configure?.(...this._config);
    if (this.current_scene === node && this._viewport) node._resize?.(...this._viewport);
    if (this.current_scene === node) this.scene_changed.emit();
  }
  unload_current_scene() {
    if (this._changing) throw Error('Cannot unload during scene cleanup');
    this._detachScene();
    this._pending?.node.free();
    this._pending = null;
    this._freeScene();
  }
  dispose() {
    if (this._disposed || this._changing) return;
    this._disposed = true;
    this.unload_current_scene();
    for (const signal of [this.process_frame, this.physics_frame, this.size_changed, this.scene_changed])
      signal.clear();
  }
}
Object.assign(SceneTree, {
  GROUP_CALL_DEFAULT: 0,
  GROUP_CALL_REVERSE: 1,
  GROUP_CALL_DEFERRED: 2,
  GROUP_CALL_UNIQUE: 4,
});

function scene(Scene, options = {}) {
  return (game) => {
    const source = new PackedScene(() => new Scene(game));
    return new SceneTree(source.instantiate(), game, { ...options, source });
  };
}

module.exports = { Node, SceneTree, Timer, SceneTreeTimer, PackedScene, scene };
