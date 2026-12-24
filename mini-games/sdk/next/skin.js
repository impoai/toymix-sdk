'use strict';
const { Node2D } = require('./canvas');
const { Vector2 } = require('./math');
const { Transform2D } = require('./geometry');
const { Skeleton2D } = require('./skeleton');

class Skin2D {
  constructor() {
    this._binds = [];
    this._weights = [];
  }
  bind(skeleton) {
    if (!(skeleton instanceof Skeleton2D)) throw TypeError('Expected a Skeleton2D');
    const binds = skeleton.get_bones().map((bone) => ({ bone, inverse: skeleton.get_bone_global_rest(bone).affine_inverse() }));
    this._binds = binds;
    this._weights = [];
    return this;
  }
  get_bind_count() { return this._binds.length; }
  add_bind(bone, inverse_bind) {
    if (!(inverse_bind instanceof Transform2D) || ![inverse_bind.x.x, inverse_bind.x.y, inverse_bind.y.x,
      inverse_bind.y.y, inverse_bind.origin.x, inverse_bind.origin.y].every(Number.isFinite) || Math.abs(inverse_bind.determinant()) < 1e-12)
      throw RangeError('Expected an invertible finite inverse bind transform');
    this._binds.push({ bone, inverse: new Transform2D(inverse_bind) });
    return this._binds.length - 1;
  }
  set_vertex_weights(vertex, influences) {
    if (!Number.isInteger(vertex) || vertex < 0 || vertex >= 65536 || !Array.isArray(influences) || influences.length > 16)
      throw RangeError('Expected a vertex and up to 16 bone influences');
    const weights = new Map();
    for (const { bone, weight } of influences) {
      if (!Number.isInteger(bone) || bone < 0 || bone >= this._binds.length || !Number.isFinite(weight) || weight < 0)
        throw RangeError('Invalid bone index or weight');
      weights.set(bone, (weights.get(bone) ?? 0) + weight);
    }
    const total = [...weights.values()].reduce((a, b) => a + b, 0);
    if (!Number.isFinite(total)) throw RangeError('Bone weights overflow');
    this._weights[vertex] = total > 0 ? [...weights].filter(([, weight]) => weight > 0)
      .map(([bone, weight]) => ({ bone, weight: weight / total })) : [];
  }
  get_vertex_weights(vertex) { return (this._weights[vertex] ?? []).map((entry) => ({ ...entry })); }
  deform(skeleton, vertices) {
    if (!(skeleton instanceof Skeleton2D)) throw TypeError('Expected a Skeleton2D');
    const transforms = this._binds.map((bind) => skeleton.get_bone_global_pose(bind.bone).mul(bind.inverse));
    return vertices.map((point, i) => {
      if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) throw RangeError('Expected finite skin vertices');
      const weights = this._weights[i];
      if (!weights?.length) return new Vector2(point);
      return weights.reduce((sum, influence) => sum.add(transforms[influence.bone].xform(point).mul(influence.weight)), new Vector2());
    });
  }
  clear() { this._binds = []; this._weights = []; }
}
class SkinnedMesh2D extends Node2D {
  constructor(game) {
    super(game);
    this.skeleton = null;
    this.skin = new Skin2D();
    this.vertices = [];
    this.triangles = [];
    this.color = '#73dcca';
    this.triangle_colors = [];
  }
  set_mesh(vertices, triangles) {
    if (!Array.isArray(vertices) || vertices.length > 65536 || !Array.isArray(triangles) || triangles.length > 196608 || triangles.length % 3)
      throw RangeError('Expected bounded vertices and triangle indices');
    const points = vertices.map((p) => {
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) throw RangeError('Expected finite vertices');
      return new Vector2(p);
    });
    if (triangles.some((i) => !Number.isInteger(i) || i < 0 || i >= points.length)) throw RangeError('Invalid mesh triangle');
    this.vertices = points;
    this.triangles = triangles.slice();
  }
  deform_vertices() {
    const skeleton = typeof this.skeleton === 'string' ? this.get_node(this.skeleton) : this.skeleton;
    if (!(skeleton instanceof Skeleton2D) || !(this.skin instanceof Skin2D)) throw TypeError('Expected skeleton and skin');
    const toMesh = this.global_transform.affine_inverse().mul(skeleton.global_transform);
    return this.skin.deform(skeleton, this.vertices).map((point) => toMesh.xform(point));
  }
  _draw_builtin() {
    if (!this.triangles.length) return;
    const points = this.deform_vertices();
    for (let i = 0; i < this.triangles.length; i += 3)
      this.draw_colored_polygon(this.triangles.slice(i, i + 3).map((id) => points[id]), this.triangle_colors[i / 3] ?? this.color);
  }
  free() { this.vertices = []; this.triangles = []; super.free(); }
}
module.exports = { Skin2D, SkinnedMesh2D };
