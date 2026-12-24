'use strict';
const {
  Vector2,
  clamp,
  lerp,
  lerp_angle,
  ease,
  cubic_interpolate,
  cubic_interpolate_angle,
  bezier_interpolate,
  is_equal_approx,
} = require('./math');
const { Color } = require('./color');
const { Signal, valueAt, mixValues } = require('./signals');
const { Node } = require('./tree');
const { AnimationCurve, sample_pose, capture_pose, mix_pose, apply_pose, clip_time } = require('./blend');

function keyIndex(keys, t, backward = false) {
  let lo = 0,
    hi = keys.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (is_equal_approx(keys[mid].time, t)) return mid;
    if (keys[mid].time < t) lo = mid + 1;
    else hi = mid - 1;
  }
  return backward ? lo : hi;
}
function cloneValue(value) {
  if (typeof value?.clone === 'function') return value.clone();
  if (Array.isArray(value)) return value.slice();
  if (value && typeof value === 'object' && typeof value.method === 'string')
    return { ...value, args: [...(value.args ?? [])] };
  return value;
}
function keyValue(type, value) {
  if (type === 6) {
    if (!Array.isArray(value) || value.length !== 5 || !value.every(Number.isFinite))
      throw TypeError('Expected [value, inX, inY, outX, outY]');
    return [value[0], Math.min(0, value[1]), value[2], Math.max(0, value[3]), value[4]];
  }
  return cloneValue(value);
}
class Animation {
  constructor() {
    this._markers = [];
    this.step = 1 / 30;
    this.clear();
  }
  clear() {
    this.length = 1;
    this.loop_mode = 0;
    this._tracks = [];
  }
  add_marker(name, time) {
    if (!name || !Number.isFinite(time)) throw RangeError('Expected a marker name and time');
    this._markers = this._markers.filter((m) => m.name !== name && !is_equal_approx(m.time, time));
    this._markers.push({ name, time, color: new Color(1, 1, 1) });
    this._markers.sort((a, b) => a.time - b.time);
  }
  has_marker(name) {
    return this._markers.some((m) => m.name === name);
  }
  get_marker_names() {
    return this._markers.map((m) => m.name);
  }
  get_marker_time(name) {
    return this._markers.find((m) => m.name === name)?.time ?? -1;
  }
  get_marker_at_time(time) {
    return this._markers.find((m) => is_equal_approx(m.time, time))?.name ?? '';
  }
  get_next_marker(time) {
    return this._markers[keyIndex(this._markers, time) + 1]?.name ?? '';
  }
  get_prev_marker(time) {
    return this._markers[keyIndex(this._markers, time)]?.name ?? '';
  }
  get_marker_color(name) {
    return this._markers.find((m) => m.name === name)?.color.clone() ?? new Color();
  }
  set_marker_color(name, color) {
    const marker = this._markers.find((m) => m.name === name);
    if (!marker) throw Error('Unknown marker ' + name);
    marker.color = color.clone();
  }
  remove_marker(name) {
    this._markers = this._markers.filter((m) => m.name !== name);
  }
  add_track(type, at = -1) {
    if (![0, 1, 2, 3, 5, 6].includes(type)) throw RangeError('Use value, transform, method or Bezier tracks');
    const track = {
      type,
      keys: [],
      path: '.',
      interpolation: 1,
      mode: 0,
      enabled: true,
      wrap: true,
      imported: false,
    };
    if (at < 0 || at >= this._tracks.length) at = this._tracks.length;
    this._tracks.splice(at, 0, track);
    return at;
  }
  _track(i, type) {
    const t = this._tracks[i];
    if (!t || (type !== undefined && type !== t.type)) throw RangeError('Invalid track index or type');
    return t;
  }
  _key(i, k, type) {
    const key = this._track(i, type).keys[k];
    if (!key) throw RangeError('Invalid key index');
    return key;
  }
  find_track(path, type) {
    return this._tracks.findIndex((t) => t.type === type && t.path === path);
  }
  remove_track(i) {
    this._track(i);
    this._tracks.splice(i, 1);
  }
  get_track_count() {
    return this._tracks.length;
  }
  track_get_type(i) {
    return this._track(i).type;
  }
  track_swap(i, j) {
    const t = this._track(i),
      other = this._track(j);
    this._tracks[i] = other;
    this._tracks[j] = t;
  }
  track_move_up(i) {
    if (i < this._tracks.length - 1) this.track_swap(i, i + 1);
  }
  track_move_down(i) {
    if (i > 0) this.track_swap(i, i - 1);
  }
  track_move_to(i, to) {
    const t = this._track(i);
    if (!Number.isInteger(to) || to < 0 || to > this._tracks.length) throw RangeError('Invalid track destination');
    this._tracks.splice(i, 1);
    this._tracks.splice(to > i ? to - 1 : to, 0, t);
  }
  copy_track(i, other) {
    const t = this._track(i);
    if (!(other instanceof Animation)) throw TypeError('Expected an Animation');
    other._tracks.push({ ...t, keys: t.keys.map((k) => ({ ...k, value: cloneValue(k.value) })) });
  }
  track_set_path(i, path) {
    this._track(i).path = path;
  }
  track_get_path(i) {
    return this._track(i).path;
  }
  track_set_enabled(i, enabled) {
    this._track(i).enabled = enabled;
  }
  track_is_enabled(i) {
    return this._track(i).enabled;
  }
  track_set_imported(i, imported) {
    this._track(i).imported = imported;
  }
  track_is_imported(i) {
    return this._track(i).imported;
  }
  track_is_compressed(i) {
    this._track(i);
    return false;
  }
  track_set_interpolation_type(i, type) {
    if (![0, 1, 2, 3, 4].includes(type)) throw RangeError('Invalid interpolation');
    this._track(i).interpolation = type;
  }
  track_get_interpolation_type(i) {
    return this._track(i).interpolation;
  }
  track_set_interpolation_loop_wrap(i, wrap) {
    this._track(i).wrap = wrap;
  }
  track_get_interpolation_loop_wrap(i) {
    return this._track(i).wrap;
  }
  value_track_set_update_mode(i, mode) {
    if (mode !== 0 && mode !== 1) throw RangeError('Use continuous or discrete updates');
    this._track(i, 0).mode = mode;
  }
  value_track_get_update_mode(i) {
    return this._track(i, 0).mode;
  }
  track_get_key_count(i) {
    return this._track(i).keys.length;
  }
  track_get_key_time(i, k) {
    return this._key(i, k).time;
  }
  track_get_key_value(i, k) {
    return cloneValue(this._key(i, k).value);
  }
  track_set_key_value(i, k, value) {
    this._key(i, k).value = keyValue(this._tracks[i].type, value);
  }
  track_set_key_time(i, k, time) {
    if (!Number.isFinite(time) || time < 0) throw RangeError('Invalid key time');
    const { value, transition } = this._key(i, k);
    this.track_remove_key(i, k);
    this.track_insert_key(i, time, value, transition);
  }
  track_set_key_transition(i, k, value) {
    if (!Number.isFinite(value)) throw RangeError('Invalid easing');
    this._key(i, k).transition = value;
  }
  track_get_key_transition(i, k) {
    return this._key(i, k).transition;
  }
  track_find_key(i, time, mode = 0, limit = false, backward = false) {
    const keys = this._track(i).keys;
    const k = keyIndex(keys, time, backward),
      item = keys[k];
    if (!item || (limit && (item.time > this.length + 1e-5 || item.time < 0))) return -1;
    if ((mode === 1 && !is_equal_approx(time, item.time)) || (mode === 2 && time !== item.time)) return -1;
    return k;
  }
  track_insert_key(i, time, value, transition = 1) {
    if (!Number.isFinite(time) || time < 0 || !Number.isFinite(transition))
      throw RangeError('Invalid key time or easing');
    const track = this._track(i),
      keys = track.keys;
    const k = keyIndex(keys, time, true),
      replace = !!keys[k] && is_equal_approx(keys[k].time, time);
    keys.splice(k, Number(replace), {
      time,
      value: keyValue(track.type, value),
      transition: replace ? keys[k].transition : transition,
    });
    return k;
  }
  track_remove_key(i, k) {
    this._key(i, k);
    this._tracks[i].keys.splice(k, 1);
  }
  track_remove_key_at_time(i, time) {
    const k = this.track_find_key(i, time, 1);
    if (k >= 0) this.track_remove_key(i, k);
  }
  method_track_get_name(i, k) {
    const v = this._key(i, k, 5).value;
    return v.method ?? v.name ?? '';
  }
  method_track_get_params(i, k) {
    return [...(this._key(i, k, 5).value.args ?? [])];
  }
  position_track_insert_key(i, time, value) {
    this._track(i, 1);
    return this.track_insert_key(i, time, value);
  }
  rotation_track_insert_key(i, time, value) {
    this._track(i, 2);
    return this.track_insert_key(i, time, value);
  }
  scale_track_insert_key(i, time, value) {
    this._track(i, 3);
    return this.track_insert_key(i, time, value);
  }
  position_track_interpolate(i, time, backward = false) {
    return this._sample(this._track(i, 1), time, backward);
  }
  rotation_track_interpolate(i, time, backward = false) {
    return this._sample(this._track(i, 2), time, backward);
  }
  scale_track_interpolate(i, time, backward = false) {
    return this._sample(this._track(i, 3), time, backward);
  }
  value_track_interpolate(i, time, backward = false) {
    return this._sample(this._track(i, 0), time, backward);
  }
  _sample(track, time, backward = false) {
    const keys = track.keys;
    const last = keyIndex(keys, this.length);
    if (last < 0) return null;
    const left = Math.min(keyIndex(keys, time), last);
    if (!last || (left >= 0 && is_equal_approx(keys[left].time, time)))
      return cloneValue(keys[Math.max(0, left)].value);
    const wrap = this.loop_mode === 1 && track.wrap;
    if (!wrap && left < 0) return cloneValue(keys[0].value);
    if (!wrap && left === last) return cloneValue(keys[last].value);
    const idx = left < 0 ? last : left,
      next = (idx + 1) % (last + 1);
    const a = keys[idx],
      b = keys[next];
    const start = left < 0 ? a.time - this.length : a.time,
      end = left === last ? b.time + this.length : b.time;
    const transition = backward ? b.transition : a.transition;
    if (track.mode === 1 || track.interpolation === 0 || transition === 0 || end <= start)
      return cloneValue(backward ? b.value : a.value);
    const progress = clamp((time - start) / (end - start), 0, 1);
    const t = backward ? 1 - ease(1 - progress, transition) : ease(progress, transition);
    if (track.interpolation === 3 || (track.type === 0 && /(^|:)(rotation|skew)$/.test(track.path) && track.interpolation === 1))
      return lerp_angle(a.value, b.value, t);
    if (track.type === 2 && track.interpolation === 1 && a.value?.slerp) return a.value.slerp(b.value, t);
    if (track.interpolation === 2 || track.interpolation === 4) {
      const pre = keys[idx - 1]?.value ?? (wrap ? keys[last].value : a.value);
      const post = keys[next < last ? next + 1 : wrap ? 0 : last].value;
      if (track.interpolation === 4) return cubic_interpolate_angle(a.value, b.value, pre, post, t);
      if (typeof a.value === 'number') return cubic_interpolate(a.value, b.value, pre, post, t);
      if (a.value?.cubic_interpolate) return a.value.cubic_interpolate(b.value, pre, post, t);
      if (a.value?.spherical_cubic_interpolate) return a.value.spherical_cubic_interpolate(b.value, pre, post, t);
    }
    return mixValues(a.value, b.value, t);
  }
  bezier_track_insert_key(i, time, value, inHandle = Vector2.ZERO, outHandle = Vector2.ZERO) {
    this._track(i, 6);
    return this.track_insert_key(i, time, [value, inHandle.x, inHandle.y, outHandle.x, outHandle.y]);
  }
  bezier_track_get_key_in_handle(i, k) {
    const v = this._key(i, k, 6).value;
    return new Vector2(v[1], v[2]);
  }
  bezier_track_get_key_out_handle(i, k) {
    const v = this._key(i, k, 6).value;
    return new Vector2(v[3], v[4]);
  }
  bezier_track_get_key_value(i, k) {
    return this._key(i, k, 6).value[0];
  }
  bezier_track_set_key_in_handle(i, k, handle) {
    const v = this._key(i, k, 6).value;
    this.track_set_key_value(i, k, [v[0], handle.x, handle.y, v[3], v[4]]);
  }
  bezier_track_set_key_out_handle(i, k, handle) {
    const v = this._key(i, k, 6).value;
    this.track_set_key_value(i, k, [v[0], v[1], v[2], handle.x, handle.y]);
  }
  bezier_track_set_key_value(i, k, value) {
    const v = this._key(i, k, 6).value;
    this.track_set_key_value(i, k, [value, ...v.slice(1)]);
  }
  bezier_track_interpolate(i, time) {
    const keys = this._track(i, 6).keys,
      last = keyIndex(keys, this.length);
    if (last < 0) return 0;
    const k = keyIndex(keys, time);
    if (k < 0) return keys[0].value[0];
    if (k >= last) return keys[last].value[0];
    const a = keys[k],
      b = keys[k + 1],
      dt = b.time - a.time,
      offset = time - a.time;
    const x = (u) => bezier_interpolate(0, a.value[3], dt + b.value[1], dt, u);
    const y = (u) =>
      bezier_interpolate(a.value[0], a.value[0] + a.value[4], b.value[0] + b.value[2], b.value[0], u);
    let lo = 0,
      hi = 1;
    for (let n = 0; n < 10; n++) {
      const mid = (lo + hi) * 0.5;
      if (x(mid) < offset) lo = mid;
      else hi = mid;
    }
    const width = x(hi) - x(lo);
    return width ? lerp(y(lo), y(hi), (offset - x(lo)) / width) : y(lo);
  }
}
Object.assign(Animation, {
  TYPE_VALUE: 0,
  TYPE_POSITION_3D: 1,
  TYPE_ROTATION_3D: 2,
  TYPE_SCALE_3D: 3,
  TYPE_METHOD: 5,
  TYPE_BEZIER: 6,
  LOOP_NONE: 0,
  LOOP_LINEAR: 1,
  LOOP_PINGPONG: 2,
  INTERPOLATION_NEAREST: 0,
  INTERPOLATION_LINEAR: 1,
  INTERPOLATION_CUBIC: 2,
  INTERPOLATION_LINEAR_ANGLE: 3,
  INTERPOLATION_CUBIC_ANGLE: 4,
  UPDATE_CONTINUOUS: 0,
  UPDATE_DISCRETE: 1,
  FIND_MODE_NEAREST: 0,
  FIND_MODE_APPROX: 1,
  FIND_MODE_EXACT: 2,
});

class AnimationLibrary {
  constructor() {
    this._clips = new Map();
  }
  has_animation(name) {
    return this._clips.has(name);
  }
  add_animation(name, clip) {
    if (!(clip instanceof Animation)) throw TypeError('Expected Animation');
    this._clips.set(name, clip);
  }
  get_animation_list_size() {
    return this._clips.size;
  }
  rename_animation(from, to) {
    if (!this.has_animation(from) || this.has_animation(to)) throw Error('Missing source or duplicate animation');
    this._clips.set(to, this._clips.get(from));
    this._clips.delete(from);
  }
  remove_animation(name) {
    this._clips.delete(name);
  }
  get_animation(name) {
    return this._clips.get(name) ?? null;
  }
  get_animation_list() {
    return Array.from(this._clips.keys()).sort();
  }
}
class AnimationPlayer extends Node {
  constructor() {
    super();
    this.root_node = '..';
    this.speed_scale = 1;
    this.autoplay = '';
    this.animation_started = new Signal();
    this.animation_finished = new Signal();
    this.animation_changed = new Signal();
    this.default_blend_time = 0;
    this.transition_curve = new AnimationCurve();
    this._blend_times = new Map();
    this._fade = null;
    this._libraries = new Map();
    this._queue = [];
    this._next = new Map();
    this.reset_section();
    this._name = '';
    this._time = 0;
    this._playing = false;
    this._serial = 0;
  }
  _internal_ready() {
    if (this.autoplay) this.play(this.autoplay);
  }
  add_animation_library(name, library) {
    this._libraries.set(name, library);
  }
  get_animation_library(name) {
    return this._libraries.get(name) ?? null;
  }
  get_animation_list() {
    return [...this._libraries]
      .flatMap(([prefix, library]) => library.get_animation_list().map((n) => (prefix ? prefix + '/' + n : n)))
      .sort();
  }
  get_animation(name) {
    const i = name.indexOf('/');
    return this._libraries.get(i < 0 ? '' : name.slice(0, i))?.get_animation(name.slice(i + 1)) ?? null;
  }
  has_animation(name) {
    return this.get_animation(name) != null;
  }
  get current_animation() {
    return this._playing ? this._name : '';
  }
  get assigned_animation() {
    return this._name;
  }
  get current_animation_position() {
    return this._time;
  }
  get current_animation_length() {
    return this.get_animation(this._name)?.length ?? 0;
  }
  get_playing_speed() {
    return this._playing ? this.speed_scale * this._speed : 0;
  }
  is_playing() {
    return this._playing;
  }
  animation_get_next(name) {
    return this._next.get(name) ?? '';
  }
  animation_set_next(name, next) {
    if (!this.has_animation(name) || (next && !this.has_animation(next))) throw Error('Unknown animation');
    if (next) this._next.set(name, next);
    else this._next.delete(name);
  }
  get_queue() {
    return this._queue.slice();
  }
  get_root() {
    return this.root_node;
  }
  set_root(path) {
    this.root_node = path;
  }
  _bounds(clip, start, end) {
    if (!clip || !Number.isFinite(clip.length) || clip.length <= 0)
      throw RangeError('Missing animation or invalid length');
    const a = start < 0 ? 0 : start,
      b = end < 0 ? clip.length : Math.min(end, clip.length);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !(b > a)) throw RangeError('Invalid animation section');
    return [a, b];
  }
  get_section_start_time() {
    return this._start < 0 ? 0 : this._start;
  }
  get_section_end_time() {
    return this._end < 0 ? this.current_animation_length : Math.min(this._end, this.current_animation_length);
  }
  has_section() {
    return this._start >= 0 || this._end >= 0;
  }
  reset_section() {
    this._start = this._end = -1;
  }
  set_section(start = -1, end = -1) {
    const [a, b] = this._bounds(this.get_animation(this._name), start, end);
    this._fade = null;
    this._start = start;
    this._end = end;
    this._time = clamp(this._time, a, b);
    this._serial++;
  }
  _marker(clip, marker) {
    if (!marker) return -1;
    if (!clip?.has_marker(marker)) throw RangeError('Missing animation marker ' + marker);
    return clip.get_marker_time(marker);
  }
  set_section_with_markers(start = '', end = '') {
    const clip = this.get_animation(this._name);
    this.set_section(this._marker(clip, start), this._marker(clip, end));
  }
  play(name = '', custom_blend = -1, custom_speed = 1, from_end = false) {
    this.play_section(name, -1, -1, custom_blend, custom_speed, from_end);
  }
  play_backwards(name = '', blend = -1) {
    this.play(name, blend, -1, true);
  }
  play_section_with_markers(name = '', start = '', end = '', blend = -1, speed = 1, fromEnd = false) {
    const clip = this.get_animation(name || this._name);
    this.play_section(name, this._marker(clip, start), this._marker(clip, end), blend, speed, fromEnd);
  }
  play_section_with_markers_backwards(name = '', start = '', end = '', blend = -1) {
    this.play_section_with_markers(name, start, end, blend, -1, true);
  }
  play_section_backwards(name = '', start = -1, end = -1, blend = -1) {
    this.play_section(name, start, end, blend, -1, true);
  }
  play_section(name = '', start = -1, end = -1, blend = -1, speed = 1, fromEnd = false) {
    name = name || this._name;
    if (!Number.isFinite(speed)) throw RangeError('Invalid animation speed');
    if (!Number.isFinite(blend)) throw RangeError('Invalid blend duration');
    const duration = blend < 0 ? this.get_blend_time(this._name, name) : blend;
    if (!Number.isFinite(duration) || duration < 0) throw RangeError('Invalid blend duration');
    const nextClip = this.get_animation(name);
    const [a, b] = this._bounds(nextClip, start, end);
    const previous = this.get_animation(this._name);
    const continuing = name === this._name && start === this._start && end === this._end &&
      !(fromEnd && this._time <= Math.max(0, start)) &&
      !(!fromEnd && this._time >= (end < 0 ? nextClip.length : end));
    let fade = continuing ? this._fade : null;
    if (!continuing && duration > 0 && previous && this.is_inside_tree()) {
      if (typeof this.transition_curve?.sample !== 'function') throw TypeError('Expected an animation curve');
      const from = sample_pose(this, previous, this._time, this._speed < 0);
      const to = sample_pose(this, nextClip, fromEnd ? (end < 0 ? nextClip.length : end) : Math.max(0, start));
      const baseline = capture_pose(from, to);
      fade = { from: this._fade ? capture_pose(this._fade.from, from, to) : baseline,
        source: this._fade ? null : { clip: previous, time: this._time, speed: this.get_playing_speed(),
          start: this.get_section_start_time(), end: this.get_section_end_time() },
        baseline, duration, elapsed: 0, curve: this.transition_curve };
    }
    this._fade = fade;
    this._serial++;
    if (
      name !== this._name ||
      start !== this._start ||
      end !== this._end ||
      (fromEnd && this._time <= a) ||
      (!fromEnd && this._time >= b)
    ) {
      this._time = fromEnd ? b : a;
      this._initial = true;
    }
    this._start = start;
    this._end = end;
    this._name = name;
    this._speed = speed;
    this._playing = true;
    this._fade_tail = false;
    this.clear_queue();
    const next = this.animation_get_next(name);
    if (next && this.has_animation(next)) this._queue.push(next);
    this.animation_started.emit(name);
  }
  set_blend_time(from, to, seconds) {
    if (!this.has_animation(from) || !this.has_animation(to)) throw Error('Unknown animation');
    if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('Invalid blend duration');
    this._blend_times.set(JSON.stringify([from, to]), seconds);
  }
  get_blend_time(from, to) {
    return this._blend_times.get(JSON.stringify([from, to])) ?? this.default_blend_time;
  }
  is_blending() {
    return !!this._fade;
  }
  pause() {
    this._playing = false;
    this._fade_tail = false;
    this._serial++;
  }
  stop(keep_state = false) {
    this.pause();
    this._fade = null;
    this.clear_queue();
    this.reset_section();
    this._time = 0;
    this._initial = true;
    if (!keep_state && this._name && this.is_inside_tree()) this._apply();
  }
  queue(name) {
    if (!this.has_animation(name)) throw Error('Missing animation ' + name);
    if (!this._playing) this.play(name);
    else this._queue.push(name);
  }
  clear_queue() {
    this._queue.length = 0;
  }
  seek(time, update = false) {
    if (!Number.isFinite(time)) throw RangeError('Invalid animation time');
    this._serial++;
    this._fade = null;
    this._time = clamp(time, this.get_section_start_time(), this.get_section_end_time());
    this._initial = false;
    if (update) this._apply();
  }
  _apply() {
    const clip = this.get_animation(this._name);
    if (!clip) {
      this._playing = false;
      return;
    }
    let pose = sample_pose(this, clip, this._time, this._speed < 0);
    const fade = this._fade;
    if (fade) {
      const source = fade.source;
      const from = source ? sample_pose(this, source.clip, source.start + clip_time({
        length: source.end - source.start, loop_mode: source.clip.loop_mode,
      }, source.time - source.start), source.speed < 0) : fade.from;
      pose = mix_pose(from, pose, fade.curve.sample(fade.elapsed / fade.duration), fade.baseline);
      if (fade.elapsed >= fade.duration) this._fade = null;
    }
    apply_pose(pose);
  }

  _methods(clip, a, b, initial) {
    const serial = this._serial,
      forward = b >= a;
    for (const track of clip._tracks) {
      if (!track.enabled || track.type !== 5) continue;
      const target = this.get_node(this.root_node).get_node(track.path);
      const keys = forward ? track.keys : track.keys.slice().reverse();
      for (const { time, value } of keys) {
        if (time === a ? !initial : forward ? time < a || time > b : time > a || time < b) continue;
        if (typeof value === 'function') value.call(target);
        else {
          if (
            !value ||
            typeof value.method !== 'string' ||
            ['constructor', '__proto__', 'prototype'].includes(value.method)
          )
            throw TypeError('Invalid animation method');
          target[value.method](...(value.args ?? []));
        }
        if (this._serial !== serial) return;
      }
    }
  }
  advance(dt) {
    if (!this._name) return;
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid animation delta');
    if (!dt || !this._playing || !this.get_playing_speed()) {
      if (this._fade_tail) this._advance_fade(dt);
      this._apply();
      return;
    }
    let budget = 512;
    while (dt > 1e-12 && this._playing) {
      if (--budget <= 0) throw RangeError('Animation exceeded step budget');
      const serial = this._serial,
        speed = this.get_playing_speed(),
        clip = this.get_animation(this._name);
      if (!clip) {
        this._playing = false;
        this.clear_queue();
        return;
      }
      if (!speed) return;
      const start = this._time,
        end = speed > 0 ? this.get_section_end_time() : this.get_section_start_time(),
        span = (end - start) / speed;
      this._time = dt >= span ? end : start + speed * dt;
      this._advance_fade(Math.min(dt, Math.max(0, span)));
      this._apply();
      const initial = this._initial;
      this._initial = false;
      this._methods(clip, start, this._time, initial);
      if (this._serial !== serial || dt < span) return;
      dt -= span;
      if (clip.loop_mode === Animation.LOOP_PINGPONG) this._speed *= -1;
      else if (clip.loop_mode === Animation.LOOP_LINEAR) {
        this._time = speed > 0 ? this.get_section_start_time() : this.get_section_end_time();
        this._initial = true;
        this._apply();
      } else {
        const name = this._name;
        if (this._queue.length) {
          const [next, ...rest] = this._queue;
          this.play(next);
          this._queue.unshift(...rest);
          this.animation_changed.emit(name, next);
        } else {
          this._playing = false;
          this._fade_tail = !!this._fade;
          this.animation_finished.emit(name);
          if (this._serial === serial && this._fade_tail && dt > 0) {
            this._advance_fade(dt);
            this._apply();
          }
          return;
        }
      }
    }
  }
  _advance_fade(dt) {
    if (!this._fade) return;
    this._fade.elapsed += dt;
    if (this._fade.source) this._fade.source.time += dt * this._fade.source.speed;
  }
  _exit_tree() {
    this.pause();
    this._fade = null;
  }
  free() {
    this._animation_tree_owner?.stop();
    this._fade = null;
    this._libraries.clear();
    this._blend_times.clear();
    this._next.clear();
    this.clear_queue();
    super.free();
  }
  _internal_process(dt) {
    if (!this._animation_tree_owner && (this._playing || (this._fade && this._fade_tail))) this.advance(dt);
  }
}

module.exports = { Animation, AnimationLibrary, AnimationPlayer };
