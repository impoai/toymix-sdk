'use strict';
const { Vector2, clamp, TAU } = require('./math');
const { Vector3, Quaternion, Basis, Transform3D } = require('./spatial');
const { AABB, Geometry3D, Plane } = require('./geometry3d');
const { Projection } = require('./projection');
const { Color } = require('./color');
const { Node } = require('./tree');
const { Node2D } = require('./canvas');
const { GPURenderer3D } = require('./gpu3d');

function layerBit(layer) {
  if (!Number.isInteger(layer) || layer < 1 || layer > 20)
    throw RangeError('Expected a visibility layer from 1 to 20');
  return 1 << (layer - 1);
}

class Node3D extends Node {
  constructor() {
    super();
    this.position = new Vector3();
    this.rotation = new Vector3();
    this.scale = new Vector3(1, 1, 1);
    this.visible = true;
    this.top_level = false;
  }
  get rotation_degrees() {
    return this.rotation.mul(180 / Math.PI);
  }
  set rotation_degrees(p) {
    this.rotation = p.mul(Math.PI / 180);
  }
  get quaternion() {
    return Quaternion.from_euler(this.rotation);
  }
  set quaternion(q) {
    this.rotation = q.get_euler();
  }
  get basis() {
    return Basis.from_euler(this.rotation).mul(Basis.from_scale(this.scale));
  }
  set basis(m) {
    this.rotation = m.get_euler();
    this.scale = m.get_scale();
  }
  get transform() {
    return new Transform3D(this.basis, this.position);
  }
  set transform(t) {
    this.position = t.origin.clone();
    this.basis = t.basis;
  }
  get_parent_node_3d() {
    return this._parent instanceof Node3D ? this._parent : null;
  }
  is_visible_in_tree() {
    if (!this._tree) return false;
    for (let n = this; n; n = n._parent) if (n.visible === false || n._queued) return false;
    return true;
  }
  set_identity() {
    this.transform = new Transform3D();
  }
  orthonormalize() {
    this.transform = this.transform.orthonormalized();
  }
  _parentTransform() {
    return !this.top_level && this._parent instanceof Node3D ? this._parent.global_transform : null;
  }
  get global_transform() {
    const parent = this._parentTransform();
    return parent ? parent.mul(this.transform) : this.transform;
  }
  set global_transform(t) {
    const parent = this._parentTransform();
    this.transform = parent ? parent.affine_inverse().mul(t) : t;
  }
  get global_position() {
    return this.global_transform.origin;
  }
  set global_position(v) {
    const parent = this._parentTransform();
    this.position = parent ? parent.affine_inverse().mul(v) : v.clone();
  }
  to_global(p) {
    return this.global_transform.mul(p);
  }
  to_local(p) {
    return this.global_transform.affine_inverse().mul(p);
  }
  rotate(axis, angle) {
    this.basis = this.basis.rotated(axis, angle);
  }
  rotate_x(r) {
    this.rotate(Vector3.RIGHT, r);
  }
  rotate_y(r) {
    this.rotate(Vector3.UP, r);
  }
  rotate_z(r) {
    this.rotate(Vector3.BACK, r);
  }
  rotate_object_local(axis, r) {
    this.quaternion = this.quaternion.mul(new Quaternion(axis, r));
  }
  translate(v) {
    this.position = this.transform.mul(v);
  }
  translate_object_local(v) {
    this.translate(v);
  }
  scale_object_local(v) {
    this.scale = this.scale.mul(v);
  }
  global_rotate(axis, angle) {
    const t = this.global_transform;
    t.basis = t.basis.rotated(axis, angle);
    this.global_transform = t;
  }
  global_scale(v) {
    const t = this.global_transform;
    t.basis = t.basis.scaled(v);
    this.global_transform = t;
  }
  global_translate(v) {
    this.global_position = this.global_position.add(v);
  }
  look_at_from_position(position, target, up = Vector3.UP, use_model_front = false) {
    this.global_position = position;
    this.look_at(target, up, use_model_front);
  }
  look_at(target, up = Vector3.UP, use_model_front = false) {
    const scale = this.scale;
    this.global_transform = this.global_transform.looking_at(target, up, use_model_front);
    this.scale = scale;
  }
  show() {
    this.visible = true;
  }
  hide() {
    this.visible = false;
  }
  _stage() {
    for (let n = this._parent; n; n = n._parent) if (n instanceof Stage3D) return n;
    return null;
  }
}
class Camera3D extends Node3D {
  constructor() {
    super();
    this.fov = 75;
    this.near = 0.05;
    this.far = 4000;
    this.projection = 0;
    this.size = 1;
    this.keep_aspect = 1;
    this.h_offset = 0;
    this.v_offset = 0;
    this.frustum_offset = new Vector2();
    this.cull_mask = 0xfffff;
    this._current = false;
  }
  _internal_enter() {
    const stage = this._stage();
    if (stage && (this._current || !stage.camera)) this.make_current();
  }
  _internal_exit() {
    if (this.current) this.clear_current();
  }
  get current() {
    return this._stage()?.camera === this || (!this._stage() && this._current);
  }
  set current(on) {
    if (on) this.make_current();
    else {
      this._current = false;
      const s = this._stage();
      if (s?.camera === this) s.camera = null;
    }
  }
  clear_current(enable_next = true) {
    this._current = false;
    const stage = this._stage();
    if (stage?.camera !== this) return;
    stage.camera = null;
    if (enable_next)
      this._tree
        ?._list()
        .find(
          (n) =>
            n !== this && n instanceof Camera3D && n._tree === this._tree && !n._queued && n._stage() === stage,
        )
        ?.make_current();
  }
  set_cull_mask_value(layer, value) {
    const bit = layerBit(layer);
    this.cull_mask = value ? this.cull_mask | bit : this.cull_mask & ~bit;
  }
  get_cull_mask_value(layer) {
    return !!(this.cull_mask & layerBit(layer));
  }
  make_current() {
    this._current = true;
    const stage = this._stage();
    if (stage) {
      if (stage.camera) stage.camera._current = false;
      stage.camera = this;
      this._current = true;
    }
  }
  set_perspective(fov, near, far) {
    this.fov = fov;
    this.near = near;
    this.far = far;
    this.projection = 0;
  }
  set_orthogonal(size, near, far) {
    this.size = size;
    this.near = near;
    this.far = far;
    this.projection = 1;
  }
  set_frustum(size, offset, near, far) {
    this.size = size;
    this.frustum_offset = offset.clone();
    this.near = near;
    this.far = far;
    this.projection = 2;
  }
  _viewportSize() {
    return this._stage()?.size ?? this._tree?.size ?? new Vector2(360, 480);
  }
  get_camera_projection() {
    const size = this._viewportSize(),
      aspect = size.x / size.y,
      flip = this.keep_aspect === 0;
    if (this.projection === 1)
      return Projection.create_orthogonal_aspect(this.size, aspect, this.near, this.far, flip);
    if (this.projection === 2)
      return Projection.create_frustum_aspect(this.size, aspect, this.frustum_offset, this.near, this.far, flip);
    return Projection.create_perspective(this.fov, aspect, this.near, this.far, flip);
  }
  get_camera_transform() {
    const t = this.global_transform.orthonormalized();
    return this.h_offset || this.v_offset ? t.translated_local(new Vector3(this.h_offset, this.v_offset, 0)) : t;
  }
  get_frustum() {
    const projection = this.get_camera_projection(),
      world = this.get_camera_transform();
    return Array.from({ length: 6 }, (_, i) => {
      const plane = projection.get_projection_plane(i),
        normal = world.basis.mul(plane.normal);
      return new Plane(normal, plane.d + normal.dot(world.origin));
    });
  }
  is_position_in_frustum(point) {
    return this.get_frustum().every((p) => p.distance_to(point) <= 1e-5);
  }
  _params() {
    const size = this._viewportSize(),
      projection = this.get_camera_projection();
    const factor = size.y * projection.y.y * 0.5;
    const center = new Vector2(size.x * (1 - projection.z.x) * 0.5, size.y * (1 + projection.z.y) * 0.5);
    const world = this.get_camera_transform();
    return { center, factor, world, view: world.inverse() };
  }
  _project(v, { center, factor }) {
    const s = this.projection === 1 ? factor : factor / -v.z;
    return new Vector2(center.x + v.x * s, center.y - v.y * s);
  }
  _local(point, depth, { center, factor }) {
    const u = (this.projection === 1 ? 1 : depth) / factor;
    return new Vector3((point.x - center.x) * u, (center.y - point.y) * u, -depth);
  }
  unproject_position(p) {
    const params = this._params();
    return this._project(params.view.mul(p), params);
  }
  project_position(screen_point, z_depth) {
    const params = this._params();
    return params.world.mul(this._local(screen_point, z_depth, params));
  }
  project_ray_origin(point) {
    return this.projection === 1 ? this.project_position(point, this.near) : this.get_camera_transform().origin;
  }
  project_local_ray_normal(point) {
    return this.projection === 1 ? Vector3.FORWARD.clone() : this._local(point, 1, this._params()).normalized();
  }
  project_ray_normal(point) {
    const params = this._params();
    const local = this.projection === 1 ? Vector3.FORWARD : this._local(point, 1, params);
    return params.world.basis.mul(local).normalized();
  }
  is_position_behind(p) {
    return this._params().view.mul(p).z > -this.near;
  }
}
Object.assign(Camera3D, {
  PROJECTION_PERSPECTIVE: 0,
  PROJECTION_ORTHOGONAL: 1,
  PROJECTION_FRUSTUM: 2,
  KEEP_WIDTH: 0,
  KEEP_HEIGHT: 1,
});

class StandardMaterial3D {
  constructor(color = Color.WHITE) {
    this.albedo_color = new Color(color);
    this.shading_mode = 1;
    this.cull_mode = 0;
    this.albedo_texture = null;
    this.roughness = 0.8;
    this.metallic = 0;
    this.emission = new Color('#000000');
    this.alpha_mode = 'OPAQUE';
    this.alpha_cutoff = 0.5;
  }
}
Object.assign(StandardMaterial3D, {
  SHADING_MODE_UNSHADED: 0,
  SHADING_MODE_PER_PIXEL: 1,
  CULL_BACK: 0,
  CULL_FRONT: 1,
  CULL_DISABLED: 2,
});
class DirectionalLight3D extends Node3D {
  constructor() {
    super();
    this.light_color = Color.WHITE;
    this.light_energy = 1;
  }
}
class Mesh {
  constructor() {
    this.material = null;
  }
  _rebuild(key, build) {
    if (this._key !== key) {
      this._key = key;
      this._cache = build().map((vertices, i) => ({ vertices, index: i }));
    }
    return this._cache;
  }
  get_aabb() {
    let box;
    for (const face of this._faces()) for (const p of face.vertices) box = box ? box.expand(p) : new AABB(p);
    return box ?? new AABB();
  }
}
class BoxMesh extends Mesh {
  constructor(size = Vector3.ONE) {
    super();
    this.size = size.clone();
  }
  _faces() {
    const { x, y, z } = this.size;
    return this._rebuild([x, y, z].join(), () => {
      const p = Array.from(
        { length: 8 },
        (_, i) => new Vector3(((i & 1 ? 1 : -1) * x) / 2, ((i & 2 ? 1 : -1) * y) / 2, ((i & 4 ? 1 : -1) * z) / 2),
      );
      return [
        [4, 5, 7, 6],
        [1, 0, 2, 3],
        [5, 1, 3, 7],
        [0, 4, 6, 2],
        [6, 7, 3, 2],
        [0, 1, 5, 4],
      ].map((f) => f.map((i) => p[i]));
    });
  }
}
class PlaneMesh extends Mesh {
  constructor(size = new Vector2(2, 2)) {
    super();
    this.size = size.clone();
  }
  _faces() {
    const x = this.size.x / 2,
      z = this.size.y / 2;
    return this._rebuild([x, z].join(), () => [
      [new Vector3(-x, 0, z), new Vector3(x, 0, z), new Vector3(x, 0, -z), new Vector3(-x, 0, -z)],
    ]);
  }
}
function ring(r, y, n) {
  return Array.from(
    { length: n },
    (_, i) => new Vector3(r * Math.sin((TAU * i) / n), y, r * Math.cos((TAU * i) / n)),
  );
}
class CylinderMesh extends Mesh {
  constructor() {
    super();
    this.top_radius = 0.5;
    this.bottom_radius = 0.5;
    this.height = 2;
    this.radial_segments = 12;
    this.cap_top = this.cap_bottom = true;
  }
  _faces() {
    const n = clamp(this.radial_segments | 0, 3, 64),
      r = this.top_radius,
      s = this.bottom_radius,
      h = this.height / 2;
    return this._rebuild([n, r, s, h, this.cap_top, this.cap_bottom].join(), () => {
      const a = ring(s, -h, n),
        b = ring(r, h, n),
        faces = [];
      if (r && this.cap_top) faces.push(b);
      if (s && this.cap_bottom) faces.push(a.slice().reverse());
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        faces.push([a[i], ...(s ? [a[j]] : []), b[j], ...(r ? [b[i]] : [])]);
      }
      return faces;
    });
  }
}
class SphereMesh extends Mesh {
  constructor() {
    super();
    this.radius = 0.5;
    this.height = 1;
    this.radial_segments = 12;
    this.rings = 6;
  }
  _faces() {
    const n = clamp(this.radial_segments | 0, 3, 48),
      m = clamp(this.rings | 0, 2, 32),
      r = this.radius,
      h = this.height / 2;
    return this._rebuild([n, m, r, h].join(), () => {
      const faces = [];
      let a = [new Vector3(0, -h, 0)];
      for (let layer = 1; layer <= m; layer++) {
        const t = Math.PI * (layer / m - 0.5),
          b = ring(r * Math.cos(t), h * Math.sin(t), n);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          if (layer === 1) faces.push([a[0], b[j], b[i]]);
          else if (layer === m) faces.push([a[i], a[j], b[i]]);
          else faces.push([a[i], a[j], b[j], b[i]]);
        }
        a = b;
      }
      return faces;
    });
  }
}
class MeshInstance3D extends Node3D {
  constructor(mesh = null) {
    super();
    this.mesh = mesh;
    this.material_override = null;
    this.layers = 1;
    this._surfaceMaterial = null;
    this.face_colors = [];
    this.pickable = true;
    this.cast_shadow = true;
    this.receive_shadow = true;
  }
  set_layer_mask_value(layer, value) {
    const bit = layerBit(layer);
    this.layers = value ? this.layers | bit : this.layers & ~bit;
  }
  get_layer_mask_value(layer) {
    return !!(this.layers & layerBit(layer));
  }
  get_surface_override_material_count() {
    return this.mesh ? 1 : 0;
  }
  get_surface_override_material(surface) {
    return surface === 0 && this.mesh ? this._surfaceMaterial : null;
  }
  set_surface_override_material(surface, material) {
    if (surface !== 0 || !this.mesh) throw RangeError('Expected primitive surface 0');
    this._surfaceMaterial = material;
  }
  get_active_material(surface) {
    return surface === 0 && this.mesh
      ? (this.material_override ?? this._surfaceMaterial ?? this.mesh.material ?? null)
      : null;
  }
  get_aabb() {
    return this.mesh?.get_aabb() ?? new AABB();
  }
}
function clipDepth(vertices, z, sign) {
  const result = [];
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i],
      b = vertices[(i + 1) % vertices.length];
    const inside = (a.z - z) * sign >= 0,
      next = (b.z - z) * sign >= 0;
    if (inside) result.push(a);
    if (inside !== next) result.push(a.lerp(b, (z - a.z) / (b.z - a.z)));
  }
  return result;
}
class DepthSurface {
  constructor(canvas, w, h) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = w;
    this.height = h;
    this.image = this.ctx.createImageData(w, h);
    this.depth = new Float32Array(w * h);
    this.owner = new Uint16Array(w * h);
    this.ids = new Map();
  }
  begin(size) {
    this.scaleX = this.width / size.x;
    this.scaleY = this.height / size.y;
    this.depth.fill(-Infinity);
    this.owner.fill(0);
    this.image.data.fill(0);
    this.ids.clear();
    this.nodes = [null];
  }
  sample(p) {
    const x = Math.floor(p.x * this.scaleX),
      y = Math.floor(p.y * this.scaleY);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.nodes[this.owner[y * this.width + x]] ?? null;
  }
  paint(pts, rgb, node) {
    if (!this.ids.has(node)) {
      this.ids.set(node, this.nodes.length);
      this.nodes.push(node);
    }
    const id = this.ids.get(node),
      color = [rgb.r8, rgb.g8, rgb.b8, rgb.a8];
    for (const p of pts) {
      p.x *= this.scaleX;
      p.y *= this.scaleY;
    }
    for (let i = 2; i < pts.length; i++) this.triangle(pts[0], pts[i - 1], pts[i], color, id);
  }
  triangle(a, b, c, color, id) {
    const w = this.width,
      h = this.height,
      pixels = this.image.data,
      depth = this.depth,
      owner = this.owner;
    const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))),
      maxX = Math.min(w - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))),
      maxY = Math.min(h - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    if (minX > maxX || minY > maxY) return;
    const dx1 = b.x - a.x,
      dy1 = b.y - a.y,
      dx2 = c.x - a.x,
      dy2 = c.y - a.y;
    const area = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(area) < 1e-8) return;
    const du = dy2 / area,
      dv = -dy1 / area,
      dzu = b.z - a.z,
      dzv = c.z - a.z;
    for (let y = minY; y <= maxY; y++) {
      const dy = y + 0.5 - a.y,
        dx = minX + 0.5 - a.x;
      let u = (dx * dy2 - dy * dx2) / area,
        v = (dy * dx1 - dx * dy1) / area;
      for (let x = minX, k = w * y + x; x <= maxX; x++, k++, u += du, v += dv) {
        if (u < -1e-7 || v < -1e-7 || u + v > 1.0000001) continue;
        const z = a.z + u * dzu + v * dzv;
        if (z <= depth[k]) continue;
        depth[k] = z;
        owner[k] = id;
        const i = k * 4;
        pixels[i] = color[0];
        pixels[i + 1] = color[1];
        pixels[i + 2] = color[2];
        pixels[i + 3] = color[3];
      }
    }
  }
  draw(ctx, size, outline) {
    if (outline) {
      const color = new Color(outline),
        w = this.width,
        b = this.image.data;
      for (let i = 0; i < this.owner.length; i++) {
        const id = this.owner[i];
        if (!id || (id === this.owner[i + 1] && id === this.owner[i + w])) continue;
        b[i * 4] = color.r8;
        b[i * 4 + 1] = color.g8;
        b[i * 4 + 2] = color.b8;
      }
    }
    this.ctx.putImageData(this.image, 0, 0);
    ctx.drawImage(this.canvas, 0, 0, size.x, size.y);
  }
}

class Stage3D extends Node2D {
  constructor(size = new Vector2(360, 480)) {
    super();
    this.size = size.clone();
    this.camera = null;
    this.ambient = 0.48;
    this.outline = null;
    this.max_faces = 65536;
    this.max_triangles = 65536;
    this.renderer_mode = 'auto';
    this.gpu_available = false;
    this.last_frame_backend = null;
    this.gpu_error = null;
    this._gpu = null;
    this._gpu_failed = false;
    this.shadows_enabled = true;
    this.shadow_extent = 12;
    this.shadow_resolution = 512;
    this.shadow_bias = 0.0015;
    this.shadow_center = new Vector3();
    this.create_gpu_surface = (width, height) =>
      typeof wx !== 'undefined' && wx.createOffscreenCanvas?.({ type: 'webgl2', width, height });
    this.render_scale = 1.5;
    this._surface = null;
    this.create_surface = (width, height) =>
      typeof wx !== 'undefined' && wx.createOffscreenCanvas?.({ type: '2d', width, height });
    this.default_material = new StandardMaterial3D();
  }
  dispose() {
    this._gpu?.dispose();
    this._gpu?.canvas.destroy?.();
    this._gpu = null;
    this.gpu_available = false;
    this.last_frame_backend = null;
    this._surface?.canvas.destroy?.();
    this._surface = null;
  }
  _internal_exit() {
    this.dispose();
  }
  _beginDepth() {
    const { x, y } = this.size;
    if (!(x > 0 && y > 0)) throw RangeError('Stage3D needs a positive size');
    const ratio = Math.min(clamp(this.render_scale, 0.5, 3), Math.sqrt(1048576 / (x * y)), 2048 / x, 2048 / y);
    const w = Math.max(1, Math.floor(x * ratio)),
      h = Math.max(1, Math.floor(y * ratio));
    if (this._surface?.width !== w || this._surface?.height !== h) {
      this._surface?.canvas.destroy?.();
      this._surface = null;
      const canvas = this.create_surface(w, h);
      if (!canvas?.getContext?.('2d')?.createImageData) { canvas?.destroy?.(); return null; }
      this._surface = new DepthSurface(canvas, w, h);
    }
    this._surface.begin(this.size);
    return this._surface;
  }
  visible_object_at(screen_point) {
    if (!this.camera || !this.is_visible_in_tree()) return null;
    if (this.gpu_available || !this._surface) return this.pick(screen_point)?.collider ?? null;
    const node = this._surface.sample(this.make_canvas_position_local(screen_point));
    if (node && (!node.is_visible_in_tree() || !(node.layers & this.camera.cull_mask)))
      return this.pick(screen_point)?.collider ?? null;
    return node;
  }
  _gather() {
    const meshes = [],
      lights = [];
    const visit = (n) => {
      if (n.visible === false || n._queued) return;
      if (n instanceof MeshInstance3D && n.mesh && n.layers & this.camera.cull_mask) meshes.push(n);
      if (n instanceof DirectionalLight3D)
        lights.push({ normal: n.global_transform.basis.z.normalized(), color: n.light_color.mul(n.light_energy) });
      for (const c of n._children) if (c instanceof Node3D) visit(c);
    };
    visit(this);
    if (!lights.length) lights.push({ normal: new Vector3(-0.45, 0.8, 0.55).normalized(), color: Color.WHITE });
    return { meshes, lights };
  }
  _worldFaces(meshes) {
    const faces = [];
    for (const node of meshes) {
      const world = node.global_transform;
      for (const { index, vertices } of node.mesh._faces()) {
        if (faces.length >= this.max_faces) throw RangeError('Stage3D face budget exceeded');
        const points = vertices.map((p) => world.mul(p));
        const normal = points[1].sub(points[0]).cross(points[2].sub(points[0])).normalized()
          .mul(world.basis.determinant() < 0 ? -1 : 1);
        faces.push({ node, index, normal, points });
      }
    }
    return faces;
  }
  pick(screen_point) {
    if (!this.camera || !this.is_visible_in_tree()) return null;
    const local = this.make_canvas_position_local(screen_point);
    if (local.x < 0 || local.y < 0 || local.x >= this.size.x || local.y >= this.size.y) return null;
    const cam = this.camera,
      origin = cam.project_ray_origin(local),
      dir = cam.project_ray_normal(local),
      view = cam._params().view;
    let hit = null;
    for (const { node, index, normal, points } of this._worldFaces(this._gather().meshes)) {
      const mat = node.get_active_material(0) ?? this.default_material;
      const front = normal.dot(dir) < 0;
      if ((mat.cull_mode === 0 && !front) || (mat.cull_mode === 1 && front)) continue;
      for (let i = 2; i < points.length; i++) {
        const p = Geometry3D.ray_intersects_triangle(origin, dir, points[0], points[i - 1], points[i]);
        if (!p) continue;
        const distance = p.distance_to(origin),
          depth = -view.mul(p).z;
        if (depth < cam.near || depth > cam.far || (hit && hit.distance <= distance)) continue;
        hit = { collider: node, position: p, normal, face: index, distance };
      }
    }
    return hit?.collider.pickable ? hit : null;
  }
  _drawGPU() {
    if (this.renderer_mode === 'canvas' || this._gpu_failed) { this.gpu_available = false; return false; }
    let canvas;
    try {
      const x = this.size.x, y = this.size.y;
      if (!(Number.isFinite(x) && Number.isFinite(y) && x > 0 && y > 0)) throw RangeError('Invalid 3D viewport');
      if (![256,512,1024,2048].includes(this.shadow_resolution) || !(this.shadow_extent > 0 && this.shadow_extent <= 256))
        throw RangeError('Invalid shadow configuration');
      const ratio = Math.min(clamp(this.render_scale,0.5,3),Math.sqrt(1048576/(x*y)),2048/x,2048/y);
      const width = Math.max(1,Math.floor(x*ratio)), height = Math.max(1,Math.floor(y*ratio));
      if (!this._gpu) {
        canvas = this.create_gpu_surface(width,height);
        this._gpu = new GPURenderer3D(canvas);
      }
      if (this._gpu.canvas.width !== width) this._gpu.canvas.width = width;
      if (this._gpu.canvas.height !== height) this._gpu.canvas.height = height;
      if (!this._gpu.draw(this)) throw Error('WebGL2 context lost');
      this.ctx.drawImage(this._gpu.canvas,0,0,this.size.x,this.size.y);
      this.gpu_available = true;
      return true;
    } catch (error) {
      this.gpu_error = String(error.message || error);
      this._gpu?.dispose(); this._gpu?.canvas.destroy?.();
      if (!this._gpu) canvas?.destroy?.();
      this._gpu = null; this._gpu_failed = true; this.gpu_available = false;
      return false;
    }
  }
  retry_gpu() { this._gpu_failed = false; this.gpu_error = null; }
  _draw_builtin() {
    this.last_frame_backend = null;
    const cam = this.camera;
    if (!cam) return;
    if (this._drawGPU()) { this.last_frame_backend = 'webgl2'; return; }
    const depthBuffer = this._beginDepth();
    const { meshes, lights } = this._gather(),
      params = cam._params(),
      faces = [];
    for (const { node, index, normal, points } of this._worldFaces(meshes)) {
      const mat = node.get_active_material(0) ?? this.default_material;
      const front =
        normal.dot(cam.projection === 1 ? params.world.basis.z : params.world.origin.sub(points[0])) > 0;
      if ((mat.cull_mode === 0 && !front) || (mat.cull_mode === 1 && front)) continue;
      const vertices = clipDepth(
        clipDepth(
          points.map((p) => params.view.mul(p)),
          -cam.near,
          -1,
        ),
        -cam.far,
        1,
      );
      if (vertices.length < 3) continue;
      const depth = vertices.reduce((sum, p) => sum + p.z, 0) / vertices.length;
      const color = new Color(node.face_colors[index] ?? mat.albedo_color);
      let fill = color;
      if (mat.shading_mode) {
        let shade = new Color(this.ambient, this.ambient, this.ambient, 1);
        for (const l of lights)
          shade = shade.add(l.color.mul(Math.max(0, normal.dot(l.normal)) * (1 - this.ambient)));
        fill = new Color(color.mul(shade), color.a);
      }
      const projected = vertices.map((p) => {
        const xy = cam._project(p, params);
        return { x: xy.x, y: xy.y, z: cam.projection === 1 ? p.z : -1 / p.z };
      });
      if (depthBuffer) depthBuffer.paint(projected, fill, node);
      else faces.push({ depth, fill: fill.toString(), points: projected });
    }
    if (depthBuffer) {
      depthBuffer.draw(this.ctx, this.size, this.outline);
      this.last_frame_backend = 'canvas';
      return;
    }
    faces.sort((a, b) => a.depth - b.depth);
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.rect(0, 0, this.size.x, this.size.y);
    ctx.clip();
    ctx.lineJoin = 'round';
    for (const face of faces) {
      this.draw_colored_polygon(face.points, face.fill);
      ctx.lineWidth = this.outline ? 1.3 : 0.6;
      ctx.strokeStyle = String(this.outline ?? face.fill);
      ctx.stroke();
    }
    this.last_frame_backend = 'canvas';
  }
}
module.exports = {
  Node3D,
  Camera3D,
  MeshInstance3D,
  BoxMesh,
  CylinderMesh,
  SphereMesh,
  PlaneMesh,
  StandardMaterial3D,
  DirectionalLight3D,
  Stage3D,
};
