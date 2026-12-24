'use strict';
const { Node } = require('./tree');
const { Vector2, clamp } = require('./math');
const { Signal } = require('./signals');
const { AnimationPlayer } = require('./animation');
const { AnimationCurve, sample_pose, capture_pose, mix_pose, apply_pose, clip_time } = require('./blend');

function animationNode(value) {
  if (typeof value === 'string') return new AnimationNodeAnimation(value);
  if (!value || typeof value.get_weights !== 'function') throw TypeError('Expected an animation blend node');
  return value;
}
function compact(entries) {
  const map = new Map();
  for (const entry of entries) {
    if (entry.weight <= 0) continue;
    const key = JSON.stringify([entry.animation, entry.speed]);
    const previous = map.get(key);
    map.set(key, { ...entry, weight: (previous?.weight ?? 0) + entry.weight });
  }
  return [...map.values()];
}
class AnimationNodeAnimation {
  constructor(animation = '') {
    this.animation = animation;
    this.speed = 1;
  }
  get_weights() {
    if (!Number.isFinite(this.speed) || this.speed <= 0) throw RangeError('Blend node speed must be positive');
    return [{ animation: this.animation, weight: 1, speed: this.speed }];
  }
}
class AnimationNodeBlendSpace1D {
  constructor() {
    this.blend_position = 0;
    this._points = [];
  }
  add_blend_point(node, position) {
    if (this._points.length >= 64 || !Number.isFinite(position) || this._points.some((p) => p.position === position))
      throw RangeError('Expected a unique finite blend position');
    this._points.push({ node: animationNode(node), position });
    return this._points.length - 1;
  }
  get_blend_point_count() { return this._points.length; }
  get_weights(position = this.blend_position) {
    if (!Number.isFinite(position)) throw RangeError('Invalid blend position');
    const points = this._points.slice().sort((a, b) => a.position - b.position);
    if (!points.length) return [];
    let right = points.findIndex((p) => p.position >= position);
    if (right <= 0) return points[right < 0 ? points.length - 1 : 0].node.get_weights();
    const a = points[right - 1], b = points[right], t = (position - a.position) / (b.position - a.position);
    return compact([...a.node.get_weights().map((e) => ({ ...e, weight: e.weight * (1 - t) })),
      ...b.node.get_weights().map((e) => ({ ...e, weight: e.weight * t }))]);
  }
}
class AnimationNodeBlendSpace2D {
  constructor() {
    this.blend_position = new Vector2();
    this._points = [];
    this._triangles = [];
  }
  add_blend_point(node, position) {
    if (this._points.length >= 32 || !Number.isFinite(position?.x) || !Number.isFinite(position?.y) ||
        this._points.some((p) => p.position.distance_squared_to(position) < 1e-16))
      throw RangeError('Expected a unique finite blend point');
    this._points.push({ node: animationNode(node), position: new Vector2(position) });
    return this._points.length - 1;
  }
  get_blend_point_count() { return this._points.length; }
  add_triangle(a, b, c) {
    if (new Set([a, b, c]).size !== 3 || [a, b, c].some((i) => !Number.isInteger(i) || !this._points[i]))
      throw RangeError('Invalid blend triangle');
    const p = this._points;
    if (Math.abs(p[b].position.sub(p[a].position).cross(p[c].position.sub(p[a].position))) < 1e-10)
      throw RangeError('Degenerate blend triangle');
    this._triangles.push([a, b, c]);
  }
  get_weights(position = this.blend_position) {
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) throw RangeError('Invalid blend position');
    const p = this._points;
    if (!p.length) return [];
    const exact = p.findIndex((e) => e.position.distance_squared_to(position) < 1e-16);
    if (exact >= 0) return p[exact].node.get_weights();
    const triangles = this._triangles.slice();
    if (!triangles.length && p.length > 16) throw RangeError('Large blend spaces require explicit triangles');
    if (!triangles.length) for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++)
      for (let c = b + 1; c < p.length; c++) triangles.push([a, b, c]);
    for (const ids of triangles) {
      const [a, b, c] = ids.map((i) => p[i].position), v = b.sub(a), w = c.sub(a), q = position.sub(a);
      const det = v.cross(w);
      if (Math.abs(det) < 1e-10) continue;
      const y = q.cross(w) / det, z = v.cross(q) / det, x = 1 - y - z;
      if (Math.min(x, y, z) >= -1e-9) return this._weighted(ids, [Math.max(0, x), Math.max(0, y), Math.max(0, z)]);
    }
    let best = { distance: Infinity, ids: [0], weights: [1] };
    const edges = this._triangles.length ? this._triangles.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]]) :
      p.flatMap((_, a) => p.slice(a + 1).map((__, j) => [a, a + j + 1]));
    for (const [a, b] of edges) {
      const start = p[a].position, edge = p[b].position.sub(start);
      const t = clamp(position.sub(start).dot(edge) / edge.length_squared(), 0, 1);
      const distance = start.add(edge.mul(t)).distance_squared_to(position);
      if (distance < best.distance) best = { distance, ids: [a, b], weights: [1 - t, t] };
    }
    return this._weighted(best.ids, best.weights);
  }
  _weighted(ids, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    return compact(ids.flatMap((id, i) => this._points[id].node.get_weights()
      .map((e) => ({ ...e, weight: e.weight * weights[i] / sum }))));
  }
}
class AnimationNodeStateMachineTransition {
  constructor(seconds = 0.15) {
    this.xfade_time = seconds;
    this.xfade_curve = new AnimationCurve();
    this.switch_mode = 0;
    this.advance_mode = 1;
    this.advance_condition = '';
    this.reset = true;
    this.priority = 1;
  }
}
Object.assign(AnimationNodeStateMachineTransition, {
  SWITCH_MODE_IMMEDIATE: 0, SWITCH_MODE_SYNC: 1, SWITCH_MODE_AT_END: 2,
  ADVANCE_MODE_DISABLED: 0, ADVANCE_MODE_ENABLED: 1, ADVANCE_MODE_AUTO: 2,
});
class AnimationNodeStateMachine {
  constructor() {
    this._states = new Map();
    this._transitions = [];
    this.start_node = '';
  }
  add_node(name, node) {
    if (!name || this._states.has(name)) throw Error('Expected a unique state name');
    this._states.set(name, animationNode(node));
    if (!this.start_node) this.start_node = name;
  }
  has_node(name) { return this._states.has(name); }
  get_node(name) { return this._states.get(name) ?? null; }
  add_transition(from, to, transition = new AnimationNodeStateMachineTransition()) {
    if (!this.has_node(from) || !this.has_node(to) || from === to ||
        this._transitions.some((e) => e.from === from && e.to === to)) throw Error('Invalid state transition');
    if (!(transition instanceof AnimationNodeStateMachineTransition)) throw TypeError('Expected state transition');
    this._transitions.push({ from, to, transition });
  }
}
class AnimationNodeStateMachinePlayback {
  constructor(tree) { this._tree = tree; }
  start(name, reset = true) { this._tree._start(name, reset); }
  travel(name, reset_on_teleport = true) { this._tree._travel(name, reset_on_teleport); }
  next() { this._tree._next(); }
  stop() { this._tree.stop(); }
  is_playing() { return !!this._tree._current; }
  get_current_node() { return this._tree._current?.state ?? ''; }
  get_current_play_position() { return this._tree._current?.time ?? 0; }
  get_current_length() { return this._tree._current ? this._tree._length(this._tree._current) : 0; }
  get_fading_from_node() { return this._tree._fade?.state ?? ''; }
  get_travel_path() { return this._tree._path.slice(); }
}
class AnimationTree extends Node {
  constructor(player = null) {
    super();
    this.animation_player = player;
    this.anim_player = '';
    this.tree_root = null;
    this.active = true;
    this.process_callback = AnimationTree.ANIMATION_PROCESS_IDLE;
    this.state_changed = new Signal();
    this.animation_finished = new Signal();
    this.playback = new AnimationNodeStateMachinePlayback(this);
    this._parameters = new Map();
    this._saved = new Map();
    this._current = null;
    this._fade = null;
    this._path = [];
    this._serial = 0;
    this._rest = new Map();
  }
  get active() { return this._active; }
  set active(value) {
    this._active = !!value;
    if (!value) this._release();
  }
  _player() {
    const player = this.animation_player ?? (this.anim_player ? this.get_node(this.anim_player) : null);
    if (!(player instanceof AnimationPlayer) || player._freed) throw TypeError('AnimationTree needs an AnimationPlayer');
    return player;
  }
  _claim() {
    const player = this._player();
    if (player._animation_tree_owner && player._animation_tree_owner !== this) throw Error('AnimationPlayer is already controlled');
    if (this._claimed && this._claimed !== player) this._release();
    if (!player._animation_tree_owner) player.pause();
    player._animation_tree_owner = this;
    this._claimed = player;
    return player;
  }
  _release() {
    if (this._claimed?._animation_tree_owner === this) this._claimed._animation_tree_owner = null;
    this._claimed = null;
  }
  set(path, value) {
    if (path === 'parameters/playback') throw Error('Playback is read-only');
    this._parameters.set(path, value);
  }
  get(path) { return path === 'parameters/playback' ? this.playback : this._parameters.get(path); }
  _machine() {
    if (!(this.tree_root instanceof AnimationNodeStateMachine)) throw TypeError('Expected an AnimationNodeStateMachine root');
    return this.tree_root;
  }
  _weights(context) {
    const node = this._machine().get_node(context.state);
    const value = this.get('parameters/' + context.state + '/blend_position');
    const weights = node.get_weights(value === undefined ? node.blend_position : value);
    if (!weights.length) throw Error('Animation state has no blend points');
    const player = this._player();
    for (const entry of weights) {
      const clip = player.get_animation(entry.animation);
      if (!clip || !Number.isFinite(clip.length) || clip.length <= 0) throw Error('Missing animation or invalid length: ' + entry.animation);
    }
    return weights;
  }
  _length(context) {
    return Math.max(...this._weights(context).map((e) => this._player().get_animation(e.animation).length / e.speed));
  }
  _pose(context) {
    const player = this._player(), entries = this._weights(context);
    const poses = entries.map((e) => ({ weight: e.weight,
      pose: sample_pose(player, player.get_animation(e.animation), clip_time(player.get_animation(e.animation), context.time * e.speed)) }));
    const captured = capture_pose(...poses.map((e) => e.pose));
    for (const [target, fields] of captured) {
      if (!this._rest.has(target)) this._rest.set(target, new Map());
      for (const [path, entry] of fields) if (!this._rest.get(target).has(path)) this._rest.get(target).set(path, entry);
    }
    const complete = poses.map((e) => ({ weight: e.weight, pose: mix_pose(this._rest, e.pose, 1, this._rest) }));
    let pose = complete[0].pose, sum = complete[0].weight;
    for (const entry of complete.slice(1)) {
      pose = mix_pose(pose, entry.pose, entry.weight / (sum + entry.weight), this._rest);
      sum += entry.weight;
    }
    return pose;
  }
  _display() {
    if (!this._current) return new Map();
    const pose = this._pose(this._current), fade = this._fade;
    if (!fade) return pose;
    const from = fade.context ? this._pose(fade.context) : fade.pose;
    return mix_pose(from, pose, fade.curve.sample(fade.elapsed / fade.duration), this._rest);
  }
  _start(state, reset = true, transition = null) {
    if (!this._machine().has_node(state)) throw Error('Unknown animation state ' + state);
    if (transition && (!Number.isFinite(transition.xfade_time) || transition.xfade_time < 0))
      throw RangeError('Invalid transition duration');
    if (transition?.xfade_time > 0 && typeof transition.xfade_curve?.sample !== 'function')
      throw TypeError('Expected a transition curve');
    this.active = true;
    const player = this._claim(), old = this._current;
    const context = { state, time: reset ? 0 : (this._saved.get(state) ?? 0), initial: reset, finished: false };
    this._weights(context);
    const oldPose = old ? this._display() : null;
    if (old) this._saved.set(old.state, old.time);
    if (old && transition?.switch_mode === 1) context.time = old.time / this._length(old) * this._length(context);
    this._fade = oldPose && transition?.xfade_time > 0 ? {
      state: old.state, context: this._fade ? null : { ...old }, pose: oldPose,
      elapsed: 0, duration: transition.xfade_time, curve: transition.xfade_curve,
    } : null;
    this._current = context;
    this._serial++;
    player._serial++;
    apply_pose(this._display());
    this.state_changed.emit(old?.state ?? '', state);
  }
  _allowed(edge) {
    return edge.transition.advance_mode !== 0 && (!edge.transition.advance_condition ||
      this.get('parameters/conditions/' + edge.transition.advance_condition) === true);
  }
  _travel(target, reset) {
    const machine = this._machine();
    if (!machine.has_node(target)) throw Error('Unknown animation state ' + target);
    if (!this._current) { this._start(target, reset); return; }
    if (this._current.state === target) { this._path = []; return; }
    const queue = [[this._current.state]], seen = new Set(queue[0]);
    while (queue.length) {
      const route = queue.shift(), from = route[route.length - 1];
      for (const edge of machine._transitions.filter((e) => e.from === from && this._allowed(e))
        .sort((a, b) => a.transition.priority - b.transition.priority)) {
        if (seen.has(edge.to)) continue;
        const next = [...route, edge.to];
        if (edge.to === target) { this._path = next.slice(1); this._next(); return; }
        seen.add(edge.to);
        queue.push(next);
      }
    }
    this._path = [];
    this._start(target, reset);
  }
  _next() {
    if (!this._current) return;
    const edges = this._machine()._transitions.filter((e) => e.from === this._current.state && this._allowed(e));
    const edge = this._path.length ? edges.find((e) => e.to === this._path[0]) :
      edges.filter((e) => e.transition.advance_mode === 2).sort((a, b) => a.transition.priority - b.transition.priority)[0];
    if (!edge) return;
    if (edge.transition.switch_mode === 2 && this._current.time < this._length(this._current)) return;
    if (this._path[0] === edge.to) this._path.shift();
    this._start(edge.to, edge.transition.reset, edge.transition);
  }
  _events(context, previous) {
    const player = this._player(), entries = this._weights(context);
    const dominant = entries.reduce((a, b) => b.weight > a.weight ? b : a);
    const clip = player.get_animation(dominant.animation), length = clip.length;
    let cursor = previous * dominant.speed, end = context.time * dominant.speed;
    let initial = (context.initial && !context.eventClip) || (context.loopInitial && context.eventClip === dominant.animation);
    context.loopInitial = false;
    context.initial = false;
    context.eventClip = dominant.animation;
    const serial = this._serial;
    let budget = 512;
    while (cursor < end - 1e-12) {
      if (--budget <= 0) throw RangeError('AnimationTree exceeded event step budget');
      if (!clip.loop_mode && cursor >= length) break;
      const turn = Math.floor(cursor / length);
      const boundary = (turn + 1) * length, next = Math.min(end, boundary);
      const reverse = clip.loop_mode === 2 && turn % 2 === 1;
      const a = clip.loop_mode ? (reverse ? length - (cursor - turn * length) : cursor - turn * length) : cursor;
      const b = clip.loop_mode ? (reverse ? length - (next - turn * length) : next - turn * length) : Math.min(next, length);
      player._methods(clip, a, b, initial);
      if (this._serial !== serial || !this._current || player._freed) return;
      cursor = next;
      initial = clip.loop_mode === 1 && cursor === boundary;
      context.loopInitial = initial;
    }
  }
  advance(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid AnimationTree delta');
    if (!this.active) return;
    this._claim();
    if (!this._current) this._start(this._machine().start_node);
    this._next();
    const context = this._current, previous = context.time, serial = this._serial;
    context.time += dt;
    if (this._fade) {
      this._fade.elapsed += dt;
      if (this._fade.context) this._fade.context.time += dt;
    }
    apply_pose(this._display());
    if (dt > 0) this._events(context, previous);
    if (serial !== this._serial) return;
    if (this._fade && this._fade.elapsed >= this._fade.duration) this._fade = null;
    const entries = this._weights(context), player = this._player();
    if (!context.finished && context.time >= this._length(context) && entries.every((e) => !player.get_animation(e.animation).loop_mode)) {
      context.finished = true;
      this.animation_finished.emit(context.state);
      if (serial !== this._serial) return;
    }
    this._next();
  }
  stop() {
    if (this._current) this._saved.set(this._current.state, this._current.time);
    this._current = null;
    this._fade = null;
    this._path = [];
    this._serial++;
    if (this._claimed) this._claimed._serial++;
    this.active = false;
  }
  _internal_process(dt) { if (this.active && this.process_callback === 1) this.advance(dt); }
  _internal_physics_process(dt) { if (this.active && this.process_callback === 0) this.advance(dt); }
  _exit_tree() { this.stop(); }
  free() { this.stop(); this._rest.clear(); this._saved.clear(); super.free(); }
}
Object.assign(AnimationTree, { ANIMATION_PROCESS_PHYSICS: 0, ANIMATION_PROCESS_IDLE: 1, ANIMATION_PROCESS_MANUAL: 2 });
module.exports = { AnimationNodeAnimation, AnimationNodeBlendSpace1D, AnimationNodeBlendSpace2D,
  AnimationNodeStateMachineTransition, AnimationNodeStateMachine, AnimationNodeStateMachinePlayback, AnimationTree };
