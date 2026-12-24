'use strict';
const { Node2D } = require('./canvas');
const { Vector2, clamp, lerp_angle } = require('./math');
const { Transform2D } = require('./geometry');
const { Signal } = require('./signals');

function validTransform(value, invertible = false) {
  if (!(value instanceof Transform2D) || ![value.x.x, value.x.y, value.y.x, value.y.y, value.origin.x, value.origin.y].every(Number.isFinite))
    throw TypeError('Expected a finite Transform2D');
  if (invertible && Math.abs(value.determinant()) < 1e-12) throw RangeError('Singular skeleton transform');
  return new Transform2D(value);
}
class Bone2D extends Node2D {
  constructor(game) {
    super(game);
    this.rest = new Transform2D();
    this.length = 16;
  }
  get rest() { return new Transform2D(this._rest); }
  set rest(value) { this._rest = validTransform(value, true); }
  get_skeleton() {
    for (let p = this.get_parent(); p; p = p.get_parent()) if (p instanceof Skeleton2D) return p;
    return null;
  }
  get_index_in_skeleton() { return this.get_skeleton()?.get_bones().indexOf(this) ?? -1; }
  apply_rest() { this.transform = this.rest; }
  get_pose() { return this.rest.affine_inverse().mul(this.transform); }
  set_pose(pose) { this.transform = this.rest.mul(validTransform(pose)); }
  get_endpoint() { return this.to_global(new Vector2(this.length, 0)); }
}
class Skeleton2D extends Node2D {
  constructor(game) {
    super(game);
    this.process_priority = 100;
    this.pose_changed = new Signal();
    this._modifications = [];
  }
  get_bones() {
    const result = [];
    const walk = (node) => {
      for (const child of node.get_children()) {
        if (child instanceof Skeleton2D) continue;
        if (child instanceof Bone2D) result.push(child);
        walk(child);
      }
    };
    walk(this);
    return result;
  }
  get_bone_count() { return this.get_bones().length; }
  get_bone(index) {
    const bone = this.get_bones()[index];
    if (!bone) throw RangeError('Invalid bone index');
    return bone;
  }
  find_bone(name) { return this.get_bones().findIndex((bone) => bone.name === name); }
  _bone(value) {
    const bone = typeof value === 'number' ? this.get_bone(value) : typeof value === 'string' ?
      this.get_bones().find((b) => b.name === value) : value;
    if (!(bone instanceof Bone2D) || bone.get_skeleton() !== this) throw TypeError('Bone must belong to this skeleton');
    return bone;
  }
  capture_rest() {
    const bones = this.get_bones();
    const transforms = bones.map((bone) => validTransform(bone.transform, true));
    bones.forEach((bone, i) => { bone.rest = transforms[i]; });
  }
  reset_pose() {
    for (const bone of this.get_bones()) bone.apply_rest();
    this.pose_changed.emit();
  }
  get_pose() { return this.get_bones().map((bone) => bone.get_pose()); }
  set_pose(poses, weight = 1) {
    const bones = this.get_bones();
    if (!Array.isArray(poses) || poses.length !== bones.length || !Number.isFinite(weight)) throw RangeError('Invalid skeleton pose');
    const validated = poses.map((pose) => validTransform(pose));
    bones.forEach((bone, i) => bone.set_pose(bone.get_pose().interpolate_with(validated[i], clamp(weight, 0, 1))));
    this.pose_changed.emit();
  }
  get_bone_global_rest(value) {
    let node = this._bone(value), result = new Transform2D();
    while (node !== this) {
      if (!(node instanceof Node2D)) throw TypeError('Bone ancestry must use Node2D');
      result = (node instanceof Bone2D ? node.rest : node.transform).mul(result);
      node = node.get_parent();
    }
    return validTransform(result, true);
  }
  get_bone_global_pose(value) {
    return validTransform(this.global_transform, true).affine_inverse().mul(this._bone(value).global_transform);
  }
  add_modification(modification) {
    if (!(modification instanceof SkeletonModification2DTwoBoneIK) || this._modifications.includes(modification))
      throw TypeError('Expected a unique skeleton modification');
    this._modifications.push(modification);
  }
  remove_modification(modification) {
    const index = this._modifications.indexOf(modification);
    if (index >= 0) this._modifications.splice(index, 1);
  }
  _internal_process(dt) {
    for (const modification of this._modifications) if (modification.enabled) modification.execute(this, dt);
  }
  free() { this._modifications.length = 0; super.free(); }
}
class SkeletonModification2DTwoBoneIK {
  constructor(root = null, tip = null, target = new Vector2()) {
    this.root_bone = root;
    this.tip_bone = tip;
    this.target = target;
    this.flip_bend_direction = false;
    this.strength = 1;
    this.enabled = true;
  }
  execute(skeleton) {
    if (!this.enabled) return false;
    const root = skeleton._bone(this.root_bone), tip = skeleton._bone(this.tip_bone);
    if (tip.get_parent() !== root) throw TypeError('Two-bone IK requires a direct bone chain');
    const target = this.target instanceof Node2D ? this.target.global_position : this.target;
    if (!Number.isFinite(target?.x) || !Number.isFinite(target?.y) || !Number.isFinite(this.strength))
      throw RangeError('Invalid IK target or strength');
    if (this.strength <= 0) return false;
    for (let node = tip; node instanceof Node2D; node = node.get_parent()) {
      const t = node.transform, x = t.x.length(), y = t.y.length();
      if (x < 1e-10 || y < 1e-10 || t.determinant() < 0 || Math.abs(t.x.dot(t.y)) > x * y * 1e-6 || Math.abs(x - y) > Math.max(x, y) * 1e-6)
        throw RangeError('Two-bone IK requires nonsingular uniform unskewed transforms');
    }
    const origin = root.global_position, delta = new Vector2(target).sub(origin);
    const a = root.to_global(tip.position).distance_to(origin);
    const b = tip.to_global(new Vector2(tip.length, 0)).distance_to(tip.global_position);
    if (a < 1e-9 || b < 1e-9 || !Number.isFinite(a + b) || tip.length <= 0) return false;
    const distance = delta.length(), reached = distance >= Math.abs(a - b) - 1e-8 && distance <= a + b + 1e-8;
    const d = clamp(distance, Math.max(1e-9, Math.abs(a - b)), a + b);
    const sign = this.flip_bend_direction ? -1 : 1;
    const angle = distance > 1e-9 ? delta.angle() : root.global_rotation;
    const shoulder = angle - sign * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const elbow = origin.add(Vector2.from_angle(shoulder).mul(a));
    const end = origin.add(Vector2.from_angle(angle).mul(d));
    const weight = clamp(this.strength, 0, 1);
    const rootBefore = root.rotation, tipBefore = tip.rotation;
    const currentDirection = tip.global_position.sub(origin).angle();
    const rootWorld = root.global_rotation + shoulder - currentDirection;
    root.global_rotation = rootWorld;
    const rootSolved = root.rotation;
    const tipDirection = tip.get_endpoint().sub(tip.global_position).angle();
    tip.global_rotation += end.sub(elbow).angle() - tipDirection;
    const tipSolved = tip.rotation;
    root.rotation = lerp_angle(rootBefore, rootSolved, weight);
    tip.rotation = lerp_angle(tipBefore, tipSolved, weight);
    skeleton.pose_changed.emit();
    return reached;
  }
}
module.exports = { Bone2D, Skeleton2D, SkeletonModification2DTwoBoneIK };
