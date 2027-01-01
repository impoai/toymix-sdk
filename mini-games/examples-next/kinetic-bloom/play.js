'use strict';
const {
  Node2D, Vector2, Bone2D, Skeleton2D, Skin2D, SkinnedMesh2D,
  Animation, AnimationLibrary, AnimationPlayer, AnimationTree, AnimationNodeAnimation,
  AnimationNodeBlendSpace1D, AnimationNodeStateMachine, AnimationNodeStateMachineTransition,
  InputEventScreenTouch, InputEventScreenDrag, InputEventKey, scene,
} = require('../../sdk/1.4/godot');
const { BloomDuel } = require('./duel');
const words = require('./words.json');
const V = (x, y) => new Vector2(x, y);
const ink = '#142d3b', cream = '#fff0c8', mint = '#79d9bd', coral = '#ff9a8c';
exports.bg = '#102c39';
exports.night = true;
exports.goal = true;
exports.playerLayout = true;
exports.words = words;
exports.cover = (d) => d.tile('#154c54', '#0e253a', () => {
  d.ball(72, 26, 22, '#e6d9aa');
  d.poly([15, 90, 40, 29, 56, 24, 68, 91], '#ee9d9c');
  d.ball(49, 27, 12, cream);
  d.line([58, 54, 87, 35], mint, 5);
  d.star(87, 35, 9, '#ffda87', 5);
});
class Limb extends Bone2D {
  constructor(name, length, color, width = 8) {
    super(); this.name = name; this.length = length; this.ink = color; this.width = width;
  }
  _draw() {
    this.draw_line(V(0, 0), V(this.length, 0), ink, this.width + 4);
    this.draw_line(V(0, 0), V(this.length, 0), this.ink, this.width);
    this.draw_circle(V(0, 0), this.width / 2, this.ink);
    this.draw_circle(V(this.length, 0), this.width / 2, this.ink);
  }
}
class Crown extends Node2D {
  _draw() {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      this.draw_circle(V(Math.cos(a) * 13, Math.sin(a) * 13), 8, i % 2 ? coral : '#d9788e');
    }
    this.draw_circle(V(0, 0), 12, ink);
    this.draw_circle(V(0, -1), 9, cream);
    this.draw_circle(V(3, -3), 1.8, ink);
    this.draw_line(V(3, 3), V(7, 2), '#c17575', 2);
  }
}
function track(clip, path, values, discrete = false) {
  const index = clip.add_track(Animation.TYPE_VALUE);
  clip.track_set_path(index, path);
  if (discrete) clip.value_track_set_update_mode(index, Animation.UPDATE_DISCRETE);
  for (let i = 0; i < values.length; i++) clip.track_insert_key(index, clip.length * i / (values.length - 1), values[i]);
}
function clip(length, loops, hip, arm, legs) {
  const a = new Animation(); a.length = length; a.loop_mode = loops ? Animation.LOOP_LINEAR : Animation.LOOP_NONE;
  track(a, 'Hero/Hip:rotation', hip);
  track(a, 'Hero/Hip/Arm:rotation', arm);
  track(a, 'Hero/Hip/LegL:rotation', legs);
  track(a, 'Hero/Hip/LegR:rotation', legs.slice().reverse());
  return a;
}
class Bloom extends Node2D {
  constructor(game) {
    super(game);
    this.duel = new BloomDuel();
    this.words = words[game.language] ?? words.en;
    this.holds = new Map();
    this.keys = new Set();
    this.paused = false;
    this.leaving = false;
    this.sweep = 0;
  }
  _ready() {
    this.hero = this.add_child(new Skeleton2D()); this.hero.name = 'Hero';
    const hip = this.hero.add_child(new Bone2D()); hip.name = 'Hip'; hip.length = 1;
    const left = hip.add_child(new Limb('LegL', 23, '#bccac3', 7)); left.rotation = 1.7; left.position = V(-5, 0);
    const right = hip.add_child(new Limb('LegR', 24, '#e5d5bd', 7)); right.rotation = 1.3; right.position = V(5, 0);
    const torso = hip.add_child(new Limb('Torso', 28, '#5ca995', 15)); torso.rotation = -Math.PI / 2;
    const head = torso.add_child(new Crown()); head.position = V(34, 0); head.rotation = Math.PI / 2;
    const arm = hip.add_child(new Limb('Arm', 23, '#e8c5a7', 7)); arm.position = V(1, -22); arm.rotation = 0.3;
    const blade = arm.add_child(new Limb('Blade', 30, mint, 5)); blade.position = V(23, 0); blade.rotation = -1;
    this.hero.capture_rest();
    const cape = this.hero.add_child(new SkinnedMesh2D()); cape.name = 'Cape'; cape.skeleton = this.hero; this.hero.move_child(cape, 0);
    cape.skin = new Skin2D().bind(this.hero);
    cape.set_mesh([V(-8, -26), V(8, -26), V(-18, -4), V(7, -4), V(-31, 17), V(-1, 19)], [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
    cape.triangle_colors = ['#d68192', '#e89b9f', '#b86482', '#d78699'];
    for (let i = 0; i < 6; i++) cape.skin.set_vertex_weights(i, [
      { bone: torso.get_index_in_skeleton(), weight: i < 2 ? 1 : 0.25 },
      { bone: left.get_index_in_skeleton(), weight: i < 2 ? 0 : 0.75 },
    ]);
    const library = new AnimationLibrary();
    library.add_animation('idle', clip(1.8, true, [-0.025, 0.025, -0.025], [0.2, 0.28, 0.2], [1.7, 1.65, 1.7]));
    library.add_animation('run', clip(0.5, true, [-0.08, 0.08, -0.08], [-0.7, 0.65, -0.7], [1, 2.2, 1]));
    const cut = clip(0.48, false, [-0.1, 0.16, -0.16, 0], [-1.1, -1.6, 0.5, 0.2], [1.9, 1.5, 1.2, 1.7]);
    const event = cut.add_track(Animation.TYPE_METHOD); cut.track_set_path(event, '.');
    cut.track_insert_key(event, 0.19, { method: 'strike', args: [] });
    library.add_animation('cut', cut);
    library.add_animation('hit', clip(0.56, false, [-0.35, 0.18, -0.1, 0], [1.6, 1, 0.4, 0.2], [2, 1.5, 1.7, 1.7]));
    const player = this.add_child(new AnimationPlayer()); player.add_animation_library('', library);
    this.anim = this.add_child(new AnimationTree(player));
    const motion = new AnimationNodeBlendSpace1D(); motion.add_blend_point('idle', 0); motion.add_blend_point('run', 1);
    const machine = new AnimationNodeStateMachine(); machine.add_node('motion', motion);
    machine.add_node('cut', new AnimationNodeAnimation('cut')); machine.add_node('hit', 'hit');
    for (const { from, to, seconds, auto } of [
      { from: 'motion', to: 'cut', seconds: 0.07, auto: false },
      { from: 'motion', to: 'hit', seconds: 0.04, auto: false },
      { from: 'cut', to: 'hit', seconds: 0.03, auto: false },
      { from: 'cut', to: 'motion', seconds: 0.12, auto: true },
      { from: 'hit', to: 'motion', seconds: 0.16, auto: true },
    ]) {
      const transition = new AnimationNodeStateMachineTransition(seconds);
      if (auto) { transition.switch_mode = 2; transition.advance_mode = 2; }
      machine.add_transition(from, to, transition);
    }
    this.anim.tree_root = machine; this.anim.process_callback = AnimationTree.ANIMATION_PROCESS_MANUAL;
    this.anim.playback.start('motion');
    this.hero.position = V(this.duel.x, 315);
  }
  _configure(config) { this.words = words[config.language] ?? words.en; }
  _pause() { this.paused = true; this.holds.clear(); this.keys.clear(); }
  _resume() { this.paused = false; }
  _still() { return !this.duel.started; }
  _input(event) {
    if (this.leaving || this.paused || this.game.over) return;
    if (event instanceof InputEventKey) {
      if (event.pressed) this.keys.add(event.keycode); else this.keys.delete(event.keycode);
      if (event.pressed && !event.echo && (event.keycode === 'Space' || event.keycode === 'KeyJ')) this.attack();
      if (event.pressed && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.keycode)) this.duel.begin();
      return;
    }
    if (!(event instanceof InputEventScreenTouch) && !(event instanceof InputEventScreenDrag)) return;
    const id = event.index ?? 0, p = event.position;
    if (event instanceof InputEventScreenTouch && !event.pressed) { this.holds.delete(id); return; }
    if (event.canceled) { this.holds.delete(id); return; }
    if (p.y < 365 || p.y > 466) { this.holds.delete(id); return; }
    event.accept(); this.duel.begin();
    if (p.x > 224) { this.holds.delete(id); if (event instanceof InputEventScreenTouch) this.attack(); }
    else this.holds.set(id, p.x < 100 ? -1 : 1);
  }
  attack() {
    if (this.anim.playback.get_current_node() === 'hit' || !this.duel.attack()) return;
    this.anim.playback.travel('cut');
  }
  strike() {
    if (this.leaving || this.game.over) return;
    const gained = this.duel.strike(); this.game.score = this.duel.score;
    this.sweep = 0.24;
    if (gained) this.game.tone?.(720);
  }
  scoreSheet() { return { line: '✿  ' + this.duel.score / 100 + '     ·     ♥  ' + this.duel.hearts }; }
  finish() {
    if (this.leaving) return;
    this.leaving = true; this.holds.clear(); this.keys.clear(); this.anim.stop();
    this.game.score = this.duel.finish();
    this.game.finish(this.duel.hearts > 0 && this.duel.time >= 45);
  }
  _process(dt) {
    if (this.paused || this.leaving || this.game.over) return;
    const direction = this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? -1 :
      this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : [...this.holds.values()].reduce((a, b) => a + b, 0);
    this.duel.move(Math.max(-1, Math.min(1, direction)), dt);
    const result = this.duel.tick(dt);
    this.hero.position = V(this.duel.x, 315);
    this.hero.modulate.a = this.duel.invulnerable > 0 && !this.reduced_motion ? 0.55 + 0.45 * Math.cos(this.duel.time * 30) : 1;
    this.anim.set('parameters/motion/blend_position', this.reduced_motion ? 0 : Math.min(1, Math.abs(this.duel.target - this.duel.x) / 8));
    if (result.hit) this.anim.playback.travel('hit');
    if (this.duel.started) this.anim.advance(dt);
    this.sweep = Math.max(0, this.sweep - dt);
    if (result.ended) this.finish();
  }
  _draw() {
    const d = this.game.d, time = this.duel.time;
    d.box(0, 0, 360, 480, d.gradient(0, 0, 0, 480, '#18384a', '#24564e'));
    const phase = time < 12 ? 0 : time < 27 ? 1 : 2;
    d.glow(284, 98, 72, '#fff6ce32');
    d.ball(284, 98, 40, '#d9d6a7');
    if (phase < 2) d.ball(270 - phase * 21, 88, 38, '#193b4b');
    for (let i = 0; i < 23; i++) d.ball((i * 83 + 17) % 360, 30 + (i * 53) % 190, i % 3 ? 1 : 1.7, '#bdd5c3');
    for (let i = 0; i < 9; i++) {
      const x = i * 57 - 50, y = 248 + Math.sin(i * 2) * 24;
      d.oval(x, y, 73, 86, '#1a4449'); d.line([x, y - 50, x + 4, 329], '#2c5b55', 5);
      d.line([x, y - 8, x - 24, y - 28], '#2c5b55', 3);
    }
    d.box(0, 330, 360, 150, '#153d41');
    d.oval(180, 339, 214, 27, '#345d52'); d.line([0, 328, 360, 328], '#6d9975', 3);
    for (let i = 0; i < 22; i++) {
      const x = (i * 47 + 9) % 360, y = 344 + (i * 19) % 38;
      d.line([x, y, x - 3, y - 7], '#7d9d71', 1.4); d.ball(x - 3, y - 8, 2, '#e9bc80');
    }
    d.oval(this.duel.x, 335, 24, 6, '#102e38');
    for (const enemy of this.duel.enemies) {
      const bob = this.reduced_motion ? 0 : Math.sin(time * 5 + enemy.id) * 3;
      const x = enemy.x, y = 303 + bob;
      d.oval(x, 335, 19, 5, '#17363d');
      d.line([x, y + 15, x - 6, y + 29, x - 13, y + 32], '#8d728c', 4);
      d.line([x, y + 15, x + 7, y + 28, x + 14, y + 31], '#8d728c', 4);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        d.ball(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 9, enemy.hit ? cream : enemy.armor > 1 ? '#bd9abd' : '#e4ac76');
      }
      d.ball(x, y, 12, ink); d.ball(x - 4, y - 1, 2.5, mint); d.ball(x + 4, y - 1, 2.5, mint);
      if (enemy.armor > 1 || enemy.hit > 0) {
        const split = enemy.armor === 1;
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4;
          d.ring(x, y, split ? 27 : 23, split ? '#fff8e2' : '#d6a6cc', split ? 1 : 3, a + 0.07, a + (split ? 0.68 : 1.13));
        }
      }
    }
    for (const effect of this.duel.effects) for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7, r = 12 + effect.age * 67;
      d.oval(effect.x + Math.cos(a) * r, 302 + Math.sin(a) * r - effect.age * 30, 3, 6, i % 2 ? cream : coral);
    }
    if (this.sweep > 0) {
      const ctx = this.ctx; ctx.beginPath(); ctx.strokeStyle = '#e7ffe1'; ctx.lineWidth = this.reduced_motion ? 3 : 7;
      ctx.arc(this.duel.x + 20, 284, 59, -1.6, 1.1); ctx.stroke();
    }
    d.box(18, 14, 326, 29, ink, 8);
    d.text(this.words.title, 26, 30, 19, cream, 244, 'left');
    d.text(String(Math.ceil(45 - time)), 332, 30, 19, '#ffffff', 48, 'right');
    for (let i = 0; i < 3; i++) d.ball(31 + i * 18, 61, 5.5, i < this.duel.hearts ? coral : '#43686a');
    d.text(this.words.phase[phase], 108, 108, 16, '#c5d5b9', 148);
    d.text('✿  ' + this.duel.score / 100, 108, 139, 20, cream, 148);
    if (this.game.over) return;
    for (const { x, glyph } of [{ x: 57, glyph: '←' }, { x: 151, glyph: '→' }]) {
      d.box(x - 37, 390, 74, 62, '#102f39', 21); d.box(x - 35, 387, 70, 60, '#2d6864', 19);
      d.text(glyph, x, 416, 27, cream);
    }
    d.box(232, 387, 107, 66, '#102f39', 24); d.box(234, 383, 103, 65, '#ed9c8e', 23);
    d.text(this.words.cut, 285, 416, 17, ink, 92);
    d.text(this.words.move, 104, 465, 12, '#bad4c3', 170);
    d.text(this.words.cutHint, 285, 465, 12, '#bad4c3', 120);
  }
}
exports.create = (game) => {
  const tree = scene(Bloom)(game);
  return Object.assign(tree, { finish: () => tree.current_scene?.finish() });
};
