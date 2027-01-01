'use strict';
const {
  Node2D,
  Vector2,
  RigidBody2D,
  RectangleShape2D,
  RopeJoint2D,
  PhysicsWorld2D,
  InputEventScreenTouch,
  InputEventScreenDrag,
  InputEventKey,
  scene,
} = require('../../sdk/1.5/godot');
const words = require('./words.json');
const progress = (note) => globalThis.wx?.experimental?.progress?.(note);
const V = (x, y) => new Vector2(x, y),
  cream = '#ffedc1',
  ink = '#183e49',
  gold = '#f7bd66';
exports.bg = ink;
exports.words = words;
exports.goal = true;
exports.night = true;
exports.fps = 60;
exports.cover = (d) =>
  d.tile('#1d6573', '#103848', () => {
    d.line([18, 8, 31, 64, 70, 64, 83, 8], cream, 3);
    d.box(18, 61, 66, 15, gold, 6);
    d.box(38, 38, 24, 23, '#ef845b', 4);
    d.star(50, 49, 7, cream, 4);
  });
class Ferry extends Node2D {
  _ready() {
    this.w = words[this.game.language] ?? words.en;
    this.clock = 0;
    this.active = false;
    this.hold = null;
    this.side = 0;
    this.steady = 0;
    this.deliveries = 0;
    this.waitingForPlayer = false;
    this.delay = 0;
    this.anchorL = V(120, 76);
    this.anchorR = V(240, 76);
    const world = PhysicsWorld2D.for_node(this);
    world.gravity = V(0, 320);
    world.velocity_iterations = 16;
    this.deck = this.add_child(new RigidBody2D(new RectangleShape2D(V(106, 16))));
    this.deck.position = V(180, 280);
    this.deck.mass = 10;
    this.deck.linear_damp = 0.35;
    this.deck.angular_damp = 1.4;
    this.deck.physics_material_override.friction = 0.85;
    this.add_child(new RopeJoint2D(null, this.deck, this.anchorL, this.deck.to_global(V(-48, -4)), 205));
    this.add_child(new RopeJoint2D(null, this.deck, this.anchorR, this.deck.to_global(V(48, -4)), 205));
    this.load();
    progress({ stage: 1, of: 3 });
    this.deck._draw = () => {
      const d = this.game.d;
      d.box(-54, -5, 108, 19, '#0e343c', 7);
      d.box(-54, -9, 108, 16, gold, 6);
      for (let x = -44; x < 50; x += 15) d.line([x, -7, x, 6], '#ac7044', 1.3);
      d.line([-48, -6, 48, -6], cream, 2);
    };
  }
  load() {
    this.crate?.free();
    this.crate = this.add_child(new RigidBody2D(new RectangleShape2D(V(24, 24))));
    this.crate.mass = 1 + this.deliveries;
    this.crate.position = this.deck.to_global(V(this.deliveries === 1 ? 24 : -16, -24));
    this.crate.rotation = this.deck.rotation;
    this.crate.linear_velocity = this.deck.linear_velocity.clone();
    this.crate.physics_material_override.friction = 0.8;
    this.crate._draw = () => {
      const d = this.game.d;
      d.box(-13, -11, 26, 26, '#8d493e', 4);
      d.box(-12, -13, 24, 24, '#ef9767', 4);
      d.line([-9, -10, 9, 8, 9, -10, -9, 8], cream, 2);
      d.star(0, -1, 5, '#f8da8f', 4);
    };
  }
  steer(p) {
    return p.y > 421 && p.x < 258 ? (p.x < 131 ? -1 : 1) : p.x < 180 ? -1 : 1;
  }
  scoreSheet() { return { line: this.deliveries + ' / 3' }; }
  waitStep(dt) { this.delay = Math.max(0, this.delay - dt); }
  _unhandled_input(e) {
    if (this.game.over) return;
    if (this.waitingForPlayer) {
      if (this.delay || !e.pressed || e.canceled || e.echo) return;
      const touch = e instanceof InputEventScreenTouch && e.world_position.y > 421 && e.world_position.y < 471;
      if (touch && e.world_position.x > 266) { this.game.finish(false); progress({ result: 'quit' }); return; }
      if ((touch && e.world_position.x >= 14 && e.world_position.x <= 248) ||
          (e instanceof InputEventKey && e.keycode === 'Enter')) {
        this.waitingForPlayer = false;
        this.load();
        progress({ stage: this.deliveries + 1, of: 3 });
      }
      return;
    }
    if (e instanceof InputEventScreenTouch) {
      if (e.pressed && e.world_position.y > 421 && e.world_position.x > 266) {
        this.game.finish(false);
        progress({ result: 'quit' });
        return;
      }
      if (e.pressed && this.hold === null) {
        this.active = true;
        this.hold = e.index;
        this.side = this.steer(e.world_position);
      } else if (!e.pressed && e.index === this.hold) {
        this.hold = null;
        this.side = 0;
      }
    }
    if (e instanceof InputEventScreenDrag && e.index === this.hold) this.side = this.steer(e.world_position);
    if (e instanceof InputEventKey && (e.keycode === 'ArrowLeft' || e.keycode === 'ArrowRight')) {
      this.active = true;
      this.side = e.pressed ? (e.keycode === 'ArrowLeft' ? -1 : 1) : 0;
    }
  }
  _physics_process(dt) {
    if (this.waitingForPlayer) { this.waitStep(dt); return; }
    if (!this.active || this.game.over) return;
    this.clock += dt;
    this.deck.apply_force(V(this.side * 1250, 0), V(0, -5));
    const target = this.deliveries % 2 ? 88 : 272;
    const cargo = this.deck.to_local(this.crate.global_position);
    const docked =
      Math.abs(this.deck.position.x - target) < 23 &&
      Math.abs(this.deck.linear_velocity.x) < 46 &&
      Math.abs(this.deck.rotation) < 0.38 &&
      Math.abs(cargo.x) < 52 &&
      cargo.y < -12 &&
      cargo.y > -50;
    this.steady = docked ? this.steady + dt : 0;
    if (this.steady > 0.65) {
      this.steady = 0;
      this.deliveries++;
      progress({ stage: this.deliveries, won: true });
      this.game.gain(100, this.deck.position.x, this.deck.position.y - 30, cream);
      this.hold = null;
      this.side = 0;
      if (this.deliveries === 3 || this.clock >= 75) {
        this.game.finish(this.deliveries === 3);
        return;
      }
      this.waitingForPlayer = true;
      this.delay = 0.32;
      return;
    }
    if (this.crate.position.y > 437 || this.clock > 75) {
      progress({ stage: this.deliveries + 1, won: false });
      this.game.finish(false);
    }
  }
  _draw() {
    const d = this.game.d,
      time = this.get_tree().reduced_motion ? 0 : this.game.t;
    d.box(0, 0, 360, 480, d.gradient(0, 0, 360, 480, '#102f43', '#347b7d', '#123949'));
    d.ball(292, 55, 27, '#ffe7a1');
    d.ball(281, 48, 27, '#173d4b');
    for (let i = 0; i < 24; i++) d.ball((i * 79) % 360, 20 + ((i * 43) % 105), 1 + (i % 2), '#ffefc15b');
    d.poly([0, 166, 34, 127, 73, 164, 98, 140, 154, 193, 0, 226], '#24565c');
    d.poly([360, 140, 325, 107, 290, 156, 248, 130, 203, 192, 360, 215], '#214f59');
    for (let i = 0; i < 19; i++) {
      const y = 173 + i * 14,
        x = (i * 83 + Math.sin(time * 0.8 + i) * 10) % 350;
      d.line([x, y, x + 22, y - 2, x + 46, y], '#b5dfce25', 1.4);
    }
    for (const x of [50, 310]) {
      d.box(x - 17, 236, 8, 110, '#8c7455', 3);
      d.box(x + 9, 236, 8, 110, '#8c7455', 3);
      d.box(x - 29, 242, 58, 16, '#dba66a', 5);
      d.line([x - 26, 246, x + 25, 246], cream, 2);
    }
    d.line([84, 76, 276, 76], '#cca777', 9);
    d.line([84, 72, 276, 72], cream, 2);
    const left = this.deck.to_global(V(-48, -4)),
      right = this.deck.to_global(V(48, -4));
    d.line([this.anchorL.x, this.anchorL.y, left.x, left.y], cream, 2.6);
    d.line([this.anchorR.x, this.anchorR.y, right.x, right.y], cream, 2.6);
    const dock = this.deliveries - (this.waitingForPlayer || this.deliveries === 3 ? 1 : 0);
    const tx = dock % 2 ? 88 : 272;
    d.glow(tx, 284, 44, '#ffc77644');
    d.ring(tx, 284, 23, gold, 3);
    d.star(tx, 284, 10, cream, 4);
    if (this.steady)
      d.ring(tx, 284, 28, '#bcebd0', 4, -Math.PI / 2, -Math.PI / 2 + (this.steady / 0.65) * Math.PI * 2);
    d.box(18, 17, 200, 36, '#163744b8', 12);
    d.text(this.w.title, 118, 35, 18, cream, 190);
    d.text(this.deliveries + ' / 3', 287, 35, 20, cream, 90);
    if (this.active) {
      for (let i = 0; i < 3; i++) {
        const x = 138 + i * 42, done = i < this.deliveries;
        d.box(x - 13, 379, 26, 26, done ? '#d9975a' : '#173b49', 6);
        d.box(x - 10, 382, 20, 20, done ? gold : '#38636b', 5);
        if (done) d.line([x - 6, 392, x - 1, 397, x + 6, 387], ink, 2.5);
      }
    } else d.text(this.w.begin, 180, 391, 13, cream, 320);
    if (this.game.over) return;
    if (this.waitingForPlayer) {
      d.box(14, 425, 234, 44, gold, 14);
      d.text(this.w.next, 131, 447, 16, ink, 206);
    } else {
      d.box(14, 425, 112, 44, this.side < 0 ? gold : '#38636b', 13);
      d.text('←', 70, 447, 25, this.side < 0 ? ink : cream, 90);
      d.box(136, 425, 112, 44, this.side > 0 ? gold : '#38636b', 13);
      d.text('→', 192, 447, 25, this.side > 0 ? ink : cream, 90);
    }
    d.box(268, 427, 78, 38, '#714f4a', 13);
    d.text(this.w.end, 307, 447, 13, cream, 70);
    if (this.active) d.text(Math.max(0, 75 - Math.floor(this.clock)) + 's', 180, 351, 14, cream, 80);
  }
}
exports.create = scene(Ferry);
