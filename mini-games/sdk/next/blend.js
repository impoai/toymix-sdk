'use strict';
const { clamp, lerp_angle } = require('./math');
const { valueAt, mixValues } = require('./signals');

class AnimationCurve {
  constructor(mode = 'smoothstep', controls = [0.25, 0.1, 0.25, 1]) {
    if (!['linear', 'ease_in', 'ease_out', 'smoothstep', 'smootherstep', 'bezier'].includes(mode))
      throw RangeError('Unknown animation curve');
    if (!Array.isArray(controls) || controls.length !== 4 || !controls.every(Number.isFinite) ||
        controls[0] < 0 || controls[0] > 1 || controls[2] < 0 || controls[2] > 1)
      throw RangeError('Expected finite Bezier controls with x in [0, 1]');
    this.mode = mode;
    this.controls = controls.slice();
  }
  sample(value) {
    if (!Number.isFinite(value)) throw RangeError('Invalid curve position');
    const t = clamp(value, 0, 1);
    if (this.mode === 'linear') return t;
    if (this.mode === 'ease_in') return t * t;
    if (this.mode === 'ease_out') return 1 - (1 - t) ** 2;
    if (this.mode === 'smoothstep') return t * t * (3 - 2 * t);
    if (this.mode === 'smootherstep') return t ** 3 * (t * (t * 6 - 15) + 10);
    if (t === 0 || t === 1) return t;
    const [x1, y1, x2, y2] = this.controls;
    const cubic = (u, a, b) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (cubic(mid, x1, x2) < t) lo = mid;
      else hi = mid;
    }
    return clamp(cubic((lo + hi) / 2, y1, y2), 0, 1);
  }
}
function copy(value) {
  if (typeof value?.clone === 'function') return value.clone();
  if (Array.isArray(value)) return value.map(copy);
  return value;
}
function blend_animation_values(a, b, weight, kind = 'continuous') {
  if (!Number.isFinite(weight)) throw RangeError('Invalid animation weight');
  const t = clamp(weight, 0, 1);
  if (kind === 'discrete') return copy(t < 0.5 ? a : b);
  if (kind === 'angle') return lerp_angle(a, b, t);
  if (kind === 'quaternion' && typeof a?.slerp === 'function') return a.slerp(b, t);
  return copy(mixValues(a, b, t));
}
function put(pose, target, path, value, kind) {
  if (!pose.has(target)) pose.set(target, new Map());
  pose.get(target).set(path, { value: copy(value), kind });
}
function sample_pose(player, clip, time, backward = false) {
  const pose = new Map(), root = player.get_node(player.root_node);
  for (const [i, track] of clip._tracks.entries()) {
    if (!track.enabled || track.type === 5 || !track.keys.length) continue;
    const [nodePath, ...fields] = track.path.split(':');
    const target = root.get_node(nodePath || '.');
    const path = track.type >= 1 && track.type <= 3
      ? ['', 'position', 'quaternion', 'scale'][track.type] : fields.join(':');
    const value = track.type === 6 ? clip.bezier_track_interpolate(i, time) : clip._sample(track, time, backward);
    if (value === null && track.type !== 0) continue;
    const kind = track.mode === 1 || track.interpolation === 0 ||
      (typeof value !== 'number' && typeof value !== 'object') ? 'discrete' :
      track.type === 2 ? 'quaternion' : track.interpolation === 3 || track.interpolation === 4 ||
      /(^|:)(rotation|skew)$/.test(path) ? 'angle' : 'continuous';
    put(pose, target, path, value, kind);
  }
  return pose;
}
function capture_pose(...poses) {
  const result = new Map();
  for (const pose of poses) for (const [target, fields] of pose) for (const [path, entry] of fields)
    put(result, target, path, valueAt(target, path).read(), entry.kind);
  return result;
}
function mix_pose(a, b, weight, baseline = null) {
  const result = new Map();
  const targets = new Set([...a.keys(), ...b.keys()]);
  for (const target of targets) {
    const aa = a.get(target) ?? new Map(), bb = b.get(target) ?? new Map();
    for (const path of new Set([...aa.keys(), ...bb.keys()])) {
      const x = aa.get(path), y = bb.get(path), entry = y ?? x;
      const rest = baseline?.get(target)?.get(path)?.value ?? valueAt(target, path).read();
      put(result, target, path, blend_animation_values(x ? x.value : rest, y ? y.value : rest, weight, entry.kind), entry.kind);
    }
  }
  return result;
}
function apply_pose(pose) {
  for (const [target, fields] of pose) {
    if (target._freed || target._queued) continue;
    for (const [path, entry] of fields) valueAt(target, path).write(copy(entry.value));
  }
}
function clip_time(clip, elapsed) {
  if (clip.loop_mode === 1) return ((elapsed % clip.length) + clip.length) % clip.length;
  if (clip.loop_mode === 2) {
    const t = ((elapsed % (2 * clip.length)) + 2 * clip.length) % (2 * clip.length);
    return t <= clip.length ? t : 2 * clip.length - t;
  }
  return clamp(elapsed, 0, clip.length);
}
module.exports = { AnimationCurve, blend_animation_values, sample_pose, capture_pose, mix_pose, apply_pose, clip_time };
