'use strict';
const { Vector3, Quaternion } = require('./spatial');

class Skin3D {
  constructor(instance, joints, inverse_bind_matrices) {
    const mesh = instance.mesh;
    if (!mesh?.joints || !joints.length || joints.length > 128 || joints.length !== inverse_bind_matrices.length)
      throw RangeError('Invalid skin binding');
    if (Array.from(mesh.joints).some(i => i >= joints.length)) throw RangeError('Skin joint out of range');
    this.instance = instance;
    this.joints = joints.slice();
    this.inverse_bind_matrices = inverse_bind_matrices.map(t => t.clone());
    this.rest_positions = mesh.positions.slice();
    this.rest_normals = mesh.normals.slice();
    this.disposed = false;
  }
  update() {
    if (this.disposed) return;
    const mesh = this.instance.mesh;
    const inverse = this.instance.global_transform.affine_inverse();
    const transforms = this.joints.map((joint, i) => inverse.mul(joint.global_transform).mul(this.inverse_bind_matrices[i]));
    const normalBases = transforms.map(t => t.basis.inverse().transposed());
    const out = new Float32Array(this.rest_positions.length), normals = new Float32Array(out.length);
    for (let i = 0; i < mesh.vertex_count; i++) {
      const point = new Vector3(...this.rest_positions.slice(i * 3, i * 3 + 3));
      const normal = new Vector3(...this.rest_normals.slice(i * 3, i * 3 + 3));
      let p = new Vector3(), n = new Vector3(), total = 0;
      for (let k = 0; k < 4; k++) {
        const weight = mesh.weights[i * 4 + k], joint = mesh.joints[i * 4 + k];
        if (!weight) continue;
        p = p.add(transforms[joint].mul(point).mul(weight));
        n = n.add(normalBases[joint].mul(normal).mul(weight));
        total += weight;
      }
      p = total ? p.div(total) : point;
      n = total ? n.normalized() : normal;
      out.set([p.x, p.y, p.z], i * 3); normals.set([n.x, n.y, n.z], i * 3);
    }
    mesh.replace_positions(out, normals);
  }
  dispose() {
    this.disposed = true; this.joints = []; this.inverse_bind_matrices = [];
    this.rest_positions = this.rest_normals = new Float32Array();
  }
}
class GLTFAnimationPlayer {
  constructor(nodes, clips = []) {
    this.nodes = nodes; this.clips = clips;
    this.current = null; this.position = 0; this.playing = false; this.loop = true;
  }
  play(name = 0, loop = true) {
    const clip = typeof name === 'number' ? this.clips[name] : this.clips.find(c => c.name === name);
    if (!clip) throw RangeError('Animation not found');
    this.current = clip; this.loop = loop; this.playing = true; this.seek(0);
    return this;
  }
  stop() { this.playing = false; }
  seek(time) {
    if (!Number.isFinite(time)) throw RangeError('Invalid animation time');
    const clip = this.current;
    if (!clip) return;
    this.position = Math.max(0, Math.min(clip.duration, time));
    for (const channel of clip.channels) {
      const { times, values, path, node, interpolation } = channel;
      let a = 0;
      while (a + 1 < times.length && times[a + 1] <= this.position) a++;
      const b = Math.min(a + 1, times.length - 1);
      const t = interpolation === 'STEP' || a === b ? 0 : Math.max(0, (this.position - times[a]) / (times[b] - times[a]));
      const size = path === 'rotation' ? 4 : 3;
      const get = i => path === 'rotation' ? new Quaternion(...values.slice(i * size, (i + 1) * size)).normalized() :
        new Vector3(...values.slice(i * size, (i + 1) * size));
      const value = path === 'rotation' ? get(a).slerp(get(b), t) : get(a).lerp(get(b), t);
      this.nodes[node][path === 'translation' ? 'position' : path === 'rotation' ? 'quaternion' : 'scale'] = value;
    }
  }
  advance(delta) {
    if (!Number.isFinite(delta) || delta < 0) throw RangeError('Invalid animation delta');
    if (!this.playing || !this.current) return;
    let time = this.position + delta;
    if (this.loop && this.current.duration) time %= this.current.duration;
    else if (time >= this.current.duration) this.playing = false;
    this.seek(time);
  }
  dispose() { this.stop(); this.nodes = []; this.clips = []; this.current = null; }
}
module.exports = { Skin3D, GLTFAnimationPlayer };
