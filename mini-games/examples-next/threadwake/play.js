'use strict';
const { Node2D, DualJoystick2D, InputEventKey, scene } = require('../../sdk/1.3/godot');
const { RiverRun, readTuning, ROUND_SECONDS } = require('./model');
const words = require('./words.json');
exports.tuning = { acceleration: 800, drag: 5, current: 63 };
exports.words = words;
exports.goal = true;
exports.bg = '#1d3639';
exports.cover = (d) => d.tile('#1d3639', '#10282c', () => {
  d.poly([50, 15, 66, 72, 50, 88, 34, 72], '#e9d9b0');
  d.poly([50, 24, 60, 65, 50, 75, 40, 65], '#b3704f');
  d.ball(50, 38, 8, '#fbdfa2');
});
class Threadwake extends Node2D {
  _ready() {
    let launch;
    try { launch = typeof wx === 'undefined' ? undefined : wx.getExtConfigSync?.()?.tuning; } catch {}
    this.tuning = readTuning(exports.tuning, launch);
    this.run = new RiverRun(this.tuning);
    this.words = words[this.game.language] ?? words.en;
    this.controls = this.add_child(new DualJoystick2D());
    this.controls.control_scale = 0.72;
    this.keys = new Set();
    this.announced = false;
  }
  _configure(config) { this.words = words[config.language] ?? words.en; }
  _input(event) {
    if (!(event instanceof InputEventKey)) return;
    if (event.pressed && !event.canceled) this.keys.add(event.keycode);
    else this.keys.delete(event.keycode);
  }
  _pause() { this.controls.cancel(); this.keys.clear(); }
  _exit_tree() { this.controls.cancel(); this.keys.clear(); this.run.dispose(); }
  _physics_process(delta) {
    let move = this.controls.move_vector;
    const aim = this.controls.aim_vector;
    const axis = (positive, negative) => Number(this.keys.has(positive)) - Number(this.keys.has(negative));
    move.x += axis('KeyD', 'KeyA'); move.y += axis('KeyS', 'KeyW');
    aim.x += axis('ArrowRight', 'ArrowLeft'); aim.y += axis('ArrowDown', 'ArrowUp');
    if (move.length() > 1) move = move.normalized();
    this.run.advance(delta, move, aim);
    this.game.score = this.run.score;
    if (this.run.ended && !this.announced) { this.announced = true; this.controls.cancel(); this.game.finish(this.run.collected >= 12); }
  }
  scoreSheet() { return { line: this.run.collected + ' / 12    ·    ♥  ' + this.run.hearts }; }
  _draw() {
    const d = this.game.d, ctx = d.ctx, run = this.run;
    d.box(0, 0, 360, 480, '#1d3639');
    d.box(18, 70, 324, 301, '#24484b', 24);
    d.box(28, 77, 304, 288, '#284f50', 20);
    const offset = this.reduced_motion ? 0 : run.time * this.tuning.current % 56;
    for (let row = -1; row < 7; row++) for (let column = 0; column < 4; column++) {
      const y = 80 + row * 56 + offset, x = 47 + column * 82;
      if (y > 84 && y < 358) d.line([x, y, x + 18, y], '#71958b36', 1);
    }
    d.text(this.words.title, 180, 29, 22, '#eddfbf');
    d.text(this.words.goal, 180, 54, 11, '#b4c9b6');
    for (let i = 0; i < 3; i++) d.ball(35 + i * 15, 88, 4, i < run.hearts ? '#e5ac83' : '#54756e');
    d.text(Math.ceil(Math.max(0, ROUND_SECONDS - run.time)) + ' s', 302, 90, 12, '#c8d7bd');
    for (const object of run.objects) {
      if (object.pearl) {
        d.ring(object.x, object.y, 12, '#eddb9f55', 2);
        d.ball(object.x, object.y, 7, '#f1dd9e');
        d.ball(object.x - 2, object.y - 3, 2.2, '#fff3cd');
      } else {
        d.ball(object.x, object.y + 4, 15, '#15383a');
        d.star(object.x, object.y, 15, '#ae785f', 7);
        d.ball(object.x, object.y, 8, '#4e4940');
        d.ball(object.x - 2, object.y - 3, 3, '#ce9a73');
      }
    }
    for (const bolt of run.bolts) { d.ball(bolt.x, bolt.y, 4, '#ffe0a2'); d.ring(bolt.x, bolt.y, 7, '#e6c08a55', 2); }
    ctx.save(); ctx.translate(run.x, run.y); ctx.rotate(run.vx / 800);
    if (run.invincible && !this.reduced_motion) ctx.globalAlpha = 0.55 + Math.sin(run.time * 25) * 0.2;
    d.oval(1, 9, 12, 21, '#122e3166');
    d.poly([0, -25, 12, 10, 8, 22, -8, 22, -12, 10], '#e4cc99');
    d.poly([0, -17, 7, 9, 0, 17, -7, 9], '#a76c4b');
    d.ball(0, -5, 7, '#f6e3ae');
    d.line([-9, 16, 9, 16], '#3b5550', 2);
    ctx.restore();
    d.text(run.collected + ' / 12', 180, 354, 14, '#ebddbc');
    d.text(this.words.move, 69, 470, 11, '#c8d7bd');
    d.text(this.words.aim, 291, 470, 11, '#c8d7bd');
    d.line([92, 388, 268, 388], '#588481', 1);
    for (let i = 0; i < 12; i++) {
      const x = 97.5 + i * 15;
      d.ball(x, 388, 5.5, i < run.collected ? '#ebd798' : '#3a6262');
      if (i < run.collected) d.ball(x - 1.5, 386.5, 1.8, '#fff9dd');
    }
  }
}
exports.create = scene(Threadwake);
