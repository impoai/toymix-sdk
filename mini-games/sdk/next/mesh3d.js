'use strict';
const { Vector3 } = require('./spatial');
const { AABB } = require('./geometry3d');

function finiteArray(value, size, name) {
  if (!value || value.length % size || value.length > 1048576 || !Array.from(value).every(Number.isFinite))
    throw RangeError('Invalid mesh ' + name);
  const out = new Float32Array(value);
  if (!out.every(Number.isFinite)) throw RangeError('Mesh attribute overflow');
  return out;
}
class ArrayMesh {
  constructor(data = {}) {
    this.positions = finiteArray(data.positions || [], 3, 'positions');
    this.vertex_count = this.positions.length / 3;
    if (!this.vertex_count || this.vertex_count > 65536) throw RangeError('Mesh vertex budget exceeded');
    const source = data.indices || Array.from({ length: this.vertex_count }, (_, i) => i);
    if (!source.length || source.length % 3 || source.length > 196608 ||
      !Array.from(source).every(i => Number.isInteger(i) && i >= 0 && i < this.vertex_count))
      throw RangeError('Invalid mesh indices');
    this.indices = new Uint32Array(source);
    this.normals = data.normals ? finiteArray(data.normals, 3, 'normals') : this._normals();
    this.uvs = data.uvs ? finiteArray(data.uvs, 2, 'UVs') : new Float32Array(this.vertex_count * 2);
    if (this.normals.length !== this.positions.length || this.uvs.length !== this.vertex_count * 2)
      throw RangeError('Mesh attribute count mismatch');
    this.joints = data.joints ? finiteArray(data.joints, 4, 'joints') : null;
    this.weights = data.weights ? finiteArray(data.weights, 4, 'weights') : null;
    if (!!this.joints !== !!this.weights || (this.joints &&
      (this.joints.length !== this.vertex_count * 4 || this.weights.length !== this.joints.length ||
      !Array.from(this.joints).every(n => Number.isInteger(n) && n >= 0 && n < 128) ||
      !Array.from(this.weights).every(n => n >= 0)))) throw RangeError('Invalid skin attributes');
    this.material = data.material || null;
    this.revision = 0;
    this.disposed = false;
  }
  _normals() {
    const out = new Float32Array(this.positions.length);
    for (let i = 0; i < this.indices.length; i += 3) {
      const ids = Array.from(this.indices.slice(i, i + 3));
      const [a, b, c] = ids.map(k => new Vector3(...this.positions.slice(k * 3, k * 3 + 3)));
      const n = b.sub(a).cross(c.sub(a));
      for (const k of ids) { out[k * 3] += n.x; out[k * 3 + 1] += n.y; out[k * 3 + 2] += n.z; }
    }
    for (let i = 0; i < out.length; i += 3) {
      const n = new Vector3(...out.slice(i, i + 3)).normalized();
      out.set([n.x, n.y, n.z], i);
    }
    return out;
  }
  replace_positions(positions, normals = this.normals) {
    if (this.disposed) throw Error('Mesh disposed');
    if (positions.length !== this.positions.length || normals.length !== this.normals.length)
      throw RangeError('Mesh topology cannot change');
    this.positions = finiteArray(positions, 3, 'positions');
    this.normals = finiteArray(normals, 3, 'normals');
    this.revision++;
  }
  _faces() {
    if (this.disposed) return [];
    const out = [];
    for (let i = 0; i < this.indices.length; i += 3)
      out.push({ index: i / 3, vertices: Array.from(this.indices.slice(i, i + 3), k =>
        new Vector3(...this.positions.slice(k * 3, k * 3 + 3))) });
    return out;
  }
  get_aabb() {
    let box;
    for (let i = 0; i < this.positions.length; i += 3) {
      const p = new Vector3(...this.positions.slice(i, i + 3));
      box = box ? box.expand(p) : new AABB(p);
    }
    return box || new AABB();
  }
  dispose() {
    this.disposed = true;
    this.positions = this.normals = this.uvs = new Float32Array();
    this.indices = new Uint32Array();
    this.joints = this.weights = null;
    this.material = null;
    this.revision++;
  }
}
function meshArrays(mesh) {
  if (mesh instanceof ArrayMesh) return mesh;
  const positions = [], normals = [], uvs = [], face_indices = [];
  for (const face of mesh._faces()) {
    const v = face.vertices;
    const n = v[1].sub(v[0]).cross(v[2].sub(v[0])).normalized();
    for (let i = 2; i < v.length; i++) for (const j of [0, i - 1, i]) {
      face_indices.push(face.index);
      positions.push(v[j].x, v[j].y, v[j].z);
      normals.push(n.x, n.y, n.z);
      uvs.push(j === 0 || j === v.length - 1 ? 0 : 1, j < 2 ? 0 : 1);
    }
  }
  const result = new ArrayMesh({ positions, normals, uvs });
  result.face_indices = face_indices;
  return result;
}
module.exports = { ArrayMesh, meshArrays };
