'use strict';
const {
  Node2D, Node3D, Vector2, Vector3, Stage3D, Camera3D, MeshInstance3D,
  StandardMaterial3D, BoxMesh, SphereMesh, CylinderMesh,
  PhysicsWorld3D, StaticBody3D, RigidBody3D, Area3D, CollisionShape3D,
  SphereShape3D, BoxShape3D, InputEventScreenTouch, InputEventScreenDrag, InputEventKey, scene,
} = require('../../sdk/2.0/godot');
const words = require('./words.json');
const { courses, readProgress, settled } = require('./course');
const V = (x, y, z) => new Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const saveKey = 'tilt-harbor-v1';
const progress = (note) => globalThis.wx?.experimental?.progress?.(note);
exports.bg = '#173d51';
exports.night = true;
exports.words = words;
exports.cover = d => d.tile('#8fcfc9', '#145e77', () => {
  d.poly([12, 51, 50, 29, 88, 50, 50, 77], '#d8ad73');
  d.poly([12, 51, 50, 77, 50, 85, 12, 59], '#8b6049');
  d.poly([50, 77, 88, 50, 88, 59, 50, 85], '#a87550');
  d.ball(49, 42, 13, '#ffcc67'); d.ring(72, 52, 8, '#fff6c9', 3);
});
function mesh(parent, geometry, color, position = V(0, 0, 0)) {
  const node = parent.add_child(new MeshInstance3D(geometry));
  node.position = position; node.material_override = new StandardMaterial3D(color);
  return node;
}
function cylinder(parent, radius, height, color, position) {
  const geometry = new CylinderMesh();
  geometry.top_radius = geometry.bottom_radius = radius; geometry.height = height; geometry.radial_segments = 12;
  return mesh(parent, geometry, color, position);
}
class TiltHarbor extends Node2D {
  constructor(game) {
    super(game);
    this.words = words.en; this.completed = []; this.pointer = null;
    try { this.completed = readProgress(wx.getStorageSync(saveKey)); } catch {}
    this.level = this.completed.length; this.tilt = new Vector2(); this.targetTilt = new Vector2();
    this.pausedForMenu = false; this.ended = false; this.age = 0;
  }
  _configure(config) { this.words = words[config.language] ?? words.en; }
  _ready() {
    this.world = new PhysicsWorld3D({ max_bodies: 32, max_contacts: 512 });
    this.stage = this.add_child(new Stage3D(new Vector2(360, 480)));
    this.stage.ambient = 0.68;
    this.camera = this.stage.add_child(new Camera3D());
    this.camera.set_perspective(44, 0.1, 80);
    this.camera.look_at_from_position(V(0, 10, 13.5), V(0, 0, 0.4));
    this.game.score = this.completed.length * 300;
    this.hud = this.add_child(new Node2D()); this.hud._draw = () => this.drawHUD();
    this.buildCourse();
    progress({ stage: this.level + 1, of: courses.length, resumed: this.level > 0 });
  }
  save() { try { wx.setStorageSync(saveKey, this.completed); } catch {} }
  solid(parent, size, position, color) {
    const body = parent.add_child(new StaticBody3D()); body.position = position;
    body.add_child(new CollisionShape3D(new BoxShape3D(size)));
    mesh(body, new BoxMesh(size), color);
    this.world.add_body(body); return body;
  }
  buildCourse() {
    this.world.clear(); this.board?.free(); this.ball?.free();
    this.pointer = null; this.tilt = new Vector2(); this.targetTilt = new Vector2();
    this.failed = false; this.dwell = 0; this.clearing = false; this.delay = 0; this.goal = 0;
    this.game.stage = this.level + 1;
    const course = courses[this.level];
    this.board = this.stage.add_child(new Node3D());
    this.solid(this.board, V(5.7, 0.3, 6.1), V(0, -0.15, 0), '#855c49');
    for (let i = 0; i < 13; i++) mesh(this.board, new BoxMesh(V(5.6, 0.025, 0.44)), i % 2 ? '#dab481' : '#e8c593', V(0, 0.004, -2.8 + i * 0.466));
    for (const [x, z] of [[-2.5, -2.7], [2.5, -2.7], [-2.5, 2.7], [2.5, 2.7]]) {
      cylinder(this.board, 0.11, 0.65, '#4d5660', V(x, 0.12, z));
      cylinder(this.board, 0.14, 0.09, '#f3d9ab', V(x, 0.48, z));
      cylinder(this.board, 0.17, 1.2, '#6d4c40', V(x, -0.65, z));
    }
    for (const [x, z, width, depth] of course.blocks) {
      const crate = this.solid(this.board, V(width, 0.48, depth), V(x, 0.24, z), '#46868b');
      mesh(crate, new BoxMesh(V(width + 0.03, 0.055, depth + 0.03)), '#e2dbb2', V(0, 0.15, 0));
    }
    if (course.ramp) {
      const ramp = this.solid(this.board, V(1.15, 0.16, 1.2), V(1.75, 0.02, 0.1), '#c98759');
      ramp.rotation.x = 0.16;
      for (let i = 0; i < 4; i++) mesh(ramp, new BoxMesh(V(1.1, 0.03, 0.05)), '#fff0c5', V(0, 0.1, -0.4 + i * 0.27));
    }
    this.docks = course.docks.map(([x, z]) => {
      const area = this.board.add_child(new Area3D()); area.position = V(x, 0.22, z);
      area.add_child(new CollisionShape3D(new SphereShape3D(0.48)));
      this.world.add_body(area);
      const disc = cylinder(area, 0.49, 0.04, '#317d88', V(0, -0.18, 0));
      cylinder(area, 0.27, 0.048, '#d9caaa', V(0, -0.175, 0));
      const beacon = cylinder(area, 0.045, 0.75, '#f5d478', V(0.47, 0.12, -0.3));
      cylinder(beacon, 0.1, 0.14, '#fff0b8', V(0, 0.43, 0));
      return { area, disc, beacon };
    });
    this.ball = this.stage.add_child(new RigidBody3D());
    this.ball.position = V(course.start[0], 0.5, course.start[1]);
    this.ball.add_child(new CollisionShape3D(new SphereShape3D(0.25)));
    this.ball.continuous_cd = true; this.ball.linear_damp = 0.12; this.ball.angular_damp = 0.18;
    this.ball.physics_material_override.friction = 0.65; this.ball.physics_material_override.bounce = 0.12;
    const globe = new SphereMesh(); globe.radius = 0.25; globe.height = 0.5; globe.radial_segments = 12; globe.rings = 8;
    mesh(this.ball, globe, '#f5bb52');
    mesh(this.ball, new BoxMesh(V(0.1, 0.44, 0.32)), '#fff1c7');
    this.world.add_body(this.ball);
  }
  _pause() { this.pausedForMenu = true; this.release(); }
  _resume() { this.pausedForMenu = false; this.release(); }
  _exit_tree() { this.world?.dispose(); }
  release() { this.pointer = null; this.targetTilt = new Vector2(); }
  finish() {
    if (this.ended || this.game.over) return;
    progress({ result: this.completed.length === courses.length ? 'won' : 'quit' });
    this.ended = true; this.release(); this.game.finish(this.completed.length === courses.length);
  }
  get waitingForPlayer() { return !this.ended && (this.failed || this.clearing); }
  waitStep(dt) { this.delay = Math.max(0, this.delay - dt); }
  scoreSheet() { return { line: this.completed.length + ' / ' + courses.length }; }
  _unhandled_input(event) {
    if (this.ended || this.pausedForMenu || this.game.over) return;
    if (this.waitingForPlayer) {
      const p = event.position;
      if (!this.delay && ((event instanceof InputEventScreenTouch && event.is_pressed() && !event.canceled &&
          p.y > 370 && p.y < 447 && p.x > 72 && p.x < 288) ||
          (event instanceof InputEventKey && event.is_pressed() && !event.echo && event.keycode === 'Enter'))) {
        event.accept();
        if (this.clearing) this.level++;
        this.buildCourse();
        progress({ stage: this.level + 1, of: courses.length });
      }
      return;
    }
    if (event instanceof InputEventScreenTouch) {
      if (!event.is_pressed()) { if (event.index === this.pointer) this.release(); return; }
      const p = event.position;
      if (this.pointer !== null || p.y < 344 || p.y > 455 || p.x < 40 || p.x > 320) return;
      this.pointer = event.index; this.origin = p.clone(); this.learned = true;
    } else if (event instanceof InputEventScreenDrag && event.index === this.pointer) {
      const delta = event.position.sub(this.origin).div(65);
      this.targetTilt = new Vector2(clamp(delta.x, -1, 1), clamp(delta.y, -1, 1));
    }
  }
  _physics_process(dt) {
    if (!this.world || this.pausedForMenu || this.ended || this.game.over) return;
    if (this.waitingForPlayer) { this.waitStep(dt); return; }
    this.age += dt;
    this.tilt = this.tilt.lerp(this.targetTilt, Math.min(1, dt * 7));
    const previous = this.board.rotation.clone();
    this.board.rotation = V(this.tilt.y * 0.16, 0, -this.tilt.x * 0.16);
    const angular = this.board.rotation.sub(previous).div(dt);
    for (const body of this.world.bodies) if (body instanceof StaticBody3D) body.constant_angular_velocity = angular;
    this.world.step(dt);
    if (this.ball.global_position.y < -2.4) { this.failed = true; progress({ stage: this.level + 1, won: false }); this.delay = 0.32; this.release(); return; }
    const dock = this.docks[this.goal], local = this.board.to_local(this.ball.global_position);
    const inDock = dock.area.overlaps_body(this.ball) && Math.hypot(local.x - dock.area.position.x, local.z - dock.area.position.z) < 0.4;
    this.dwell = settled(inDock, this.ball.linear_velocity.length(), dt, this.dwell);
    if (this.dwell >= 0.5) {
      this.goal++; this.dwell = 0;
      if (this.goal === this.docks.length) {
        this.completed.push(true); progress({ stage: this.level + 1, won: true }); this.save(); this.game.gain(300, 180, 100, '#ffe3a1'); this.clearing = true; this.delay = 0.32; this.release();
        if (this.completed.length === courses.length) this.finish();
      }
    }
    for (let i = 0; i < this.docks.length; i++) {
      const color = i < this.goal ? '#81b89c' : i === this.goal ? '#ffd475' : '#317d88';
      this.docks[i].disc.material_override.albedo_color = new StandardMaterial3D(color).albedo_color;
      this.docks[i].beacon.visible = i <= this.goal;
    }
  }
  drawHUD() {
    const d = this.game.d, w = this.words;
    d.text(w.stages[this.level], 180, 72, 20, '#fff1d2', 300);
    d.text(this.failed ? w.fell : this.clearing ? w.clear : this.dwell > 0 ? w.hold : w.objective, 180, 101, 14, '#d6eee6', 310);
    for (let i = 0; i < this.docks.length; i++) {
      const x = 180 + (i - (this.docks.length - 1) / 2) * 26;
      d.ring(x, 125, 7, i < this.goal ? '#ffdd8d' : '#73a4ac', 1.5);
      if (i < this.goal) d.ball(x, 125, 4.5, '#ffdd8d');
    }
    if (this.ended || this.waitingForPlayer) {
      if (this.clearing) d.text('+300', 180, this.ended ? 404 : 351, 21, '#ffde95', 180);
      if (!this.ended) {
        d.box(72, 378, 216, 66, '#143444', 18);
        d.box(72, 374, 216, 66, '#ebc58c', 18);
        d.text(this.failed ? w.retry : w.next, 180, 408, 17, '#284a54', 196);
      }
      return;
    }
    d.box(43, 352, 274, 96, '#123445dd', 22);
    d.ball(180, 397, 39, '#112d3e');
    d.ring(180, 397, 37, '#c99f65', 2);
    d.ring(180, 397, 35, '#ffdf98', 1.5, -2.9, -1.2);
    d.ring(180, 397, 30, '#79afac', 1.5);
    d.line([130, 397, 230, 397], '#4b7d87', 1);
    d.line([180, 368, 180, 426], '#4b7d87', 1);
    d.ball(180 + this.tilt.x * 25, 397 + this.tilt.y * 25, 10, '#f2c777');
    // Until the first touch, a ring shows the drag that sends the ball to the bright circle.
    if (!this.learned) {
      const t = Math.min(1, (this.age % 2) / 1.2), y = 397 - 26 * t;
      d.line([180, 397, 180, 372], '#fff1d2', 3);
      d.poly([180, 361, 171, 374, 189, 374], '#fff1d2');
      d.ball(180, y, 11, '#fff8dccc'); d.ring(180, y, 14, '#ff8a5c', 4);
    }
    d.text(w.drag, 180, 466, 12, '#d5e5d8', 310);
    if (this.dwell > 0) {
      d.box(140, 139, 80, 4, '#527f88', 2); d.box(140, 139, 80 * this.dwell / 0.5, 4, '#ffdc83', 2);
    }
  }
  _draw() {
    const d = this.game.d;
    d.box(0, 0, 360, 480, d.gradient(0, 0, 0, 480, '#5ca2ad', '#286b82', '#153c54'));
    d.ball(302, 59, 28, '#ffe3aa');
    for (let i = 0; i < 18; i++) {
      const x = (i * 89) % 360, y = 153 + (i * 47) % 205;
      d.oval(x, y, 9 + i % 11, 1.3, '#a9e5dd35');
    }
    d.oval(180, 301, 129, 54, '#123b5155');
  }
}
const factory = scene(TiltHarbor);
exports.create = game => {
  const tree = factory(game);
  return Object.assign(tree, {
    finishRound: () => tree.current_scene?.finish(),
  });
};
