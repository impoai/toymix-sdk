'use strict';
const {
  Node2D, Vector2, CanvasMaterial2D, MaterialCanvas2D, PointLight2D, DirectionalLight2D,
  LightLayer2D, LightOccluder2D, ParticlePool2D, RibbonTrail2D,
  light_segments, light_is_occluded, InputEventScreenTouch, InputEventScreenDrag, InputEventKey, scene,
} = require('../../sdk/1.4/godot');
const { GardenRound } = require('./garden');
const art = require('./gardenart');
const words = require('./words.json');
const key = 'glow-garden-v1';
/** @type {CanvasMaterial2D['preset'][]} */
const effects = ['none', 'ripple', 'fire', 'ice', 'flash', 'outline', 'glow'];
const tellHost = (note) => globalThis.wx?.experimental?.progress?.(note);
exports.bg = '#122e36';
exports.night = true;
exports.words = words;
exports.cover = (d) => d.tile('#345d57', '#183b40', () => {
  d.ball(50, 48, 32, '#9dc69a'); d.ball(50, 48, 25, '#436e5d');
  for (let i = 0; i < 6; i++) d.ball(50 + Math.cos(i * Math.PI / 3) * 14, 48 + Math.sin(i * Math.PI / 3) * 14, 10, '#ffe0a0');
  d.ball(50, 48, 8, '#ed9e55');
});
class Garden extends Node2D {
  _ready() {
    let saved = null;
    try { saved = wx.getStorageSync?.(key); } catch {}
    this.round = new GardenRound(saved);
    tellHost({ stage: this.round.gate + 1, of: 6, resumed: this.round.gate > 0 });
    this.words = words[this.game.language] || words.en;
    this.save_clock = 0; this.effect = 0; this.pointer = null; this.submitted = false;
    this.pool = new ParticlePool2D(128, 51);
    this._original_finish = this.game.finish;
    this.game.finish = (won = false) => {
      if (this.submitted) return;
      this.submitted = true; this.save();
      this._original_finish.call(this.game, won);
    };
    this.world = this.add_child(new MaterialCanvas2D(wx, { width: 360, height: 480, max_pixels: 360 * 480 }));
    this.world.draw_source = (ctx) => art.world(ctx, this.round, this.reduced_motion);
    this.world.material = new CanvasMaterial2D('none');
    this.anchor = this.add_child(new Node2D());
    this.anchor.position = new Vector2(this.round.lantern.x, this.round.lantern.y);
    const trail = this.add_child(new RibbonTrail2D(this.anchor));
    trail.color = '#edce83'; trail.width = 4; trail.lifetime = 0.25;
    this.light = this.add_child(new PointLight2D());
    this.light.radius = 132; this.light.energy = 0.95; this.light.color = '#ffe3a7';
    this.moon = this.add_child(new DirectionalLight2D());
    this.moon.energy = 0.14; this.moon.color = '#87bdcf'; this.moon.direction = new Vector2(0.4, 1);
    this.lighting = this.add_child(new LightLayer2D(wx, { width: 360, height: 480, ambient: '#7b9699', max_lights: 2 }));
    this.lighting.add_light(this.light); this.lighting.add_light(this.moon);
    this.occluders = [];
    this.particles = this.add_child(new Node2D());
    this.particles._draw = () => this.pool.draw(this.ctx);
    this.hud = this.add_child(new Node2D());
    this.hud._draw = () => art.hud(this.ctx, this.round, this.words, effects[this.effect]);
    this.sync();
  }
  sync() {
    const round = this.round;
    this.game.score = round.final_score;
    this.game.stage = round.gate + 1;
    this.anchor.position = this.light.position = new Vector2(round.lantern.x, round.lantern.y);
    while (this.occluders.length > round.walls.length) {
      const node = this.occluders.pop(); this.lighting.remove_occluder(node); node.queue_free();
    }
    round.walls.forEach(([x, y, width, height], i) => {
      if (!this.occluders[i]) {
        const node = this.add_child(new LightOccluder2D());
        this.occluders[i] = node; this.lighting.add_occluder(node);
      }
      this.occluders[i].polygon = [new Vector2(x, y), new Vector2(x + width, y), new Vector2(x + width, y + height), new Vector2(x, y + height)];
    });
  }
  occluded(a, b, walls) {
    const edges = walls.flatMap(([x, y, w, h]) => light_segments([
      new Vector2(x, y), new Vector2(x + w, y), new Vector2(x + w, y + h), new Vector2(x, y + h),
    ]));
    return light_is_occluded(a, b, edges);
  }
  save() {
    try { wx.setStorageSync?.(key, this.round.save()); } catch {}
  }
  _process(dt) {
    if (this.submitted) return;
    const phase = this.round.phase, gate = this.round.gate;
    this.round.update(dt, (a, b, walls) => this.occluded(a, b, walls), (flower) => {
      this.pool.reduced_motion = this.reduced_motion;
      this.pool.emit(flower, { count: 20, color: '#ffe2a1', speed: 64, lifetime: 0.6, gravity: -15 });
      this.game.tone?.(660 + this.round.score * 0.4);
    });
    this.pool.update(dt, this.reduced_motion);
    this.sync();
    if (phase === 'cleared') return;
    if (phase !== this.round.phase) tellHost({ stage: gate + 1, won: this.round.phase !== 'failed' });
    this.save_clock += dt;
    if (this.save_clock >= 1 || gate !== this.round.gate || phase !== this.round.phase) { this.save_clock = 0; this.save(); }
    if (this.round.phase === 'finished' || this.round.phase === 'failed') {
      tellHost({ result: this.round.phase === 'finished' ? 'won' : 'lost' });
      this.game.finish(this.round.phase === 'finished');
    }
  }
  change_effect() {
    this.effect = (this.effect + 1) % effects.length;
    this.world.material = new CanvasMaterial2D(effects[this.effect], { amount: this.effect === 1 || this.effect === 2 ? 0.32 : 0.55, radius: 3, color: '#ffe5a4' });
  }
  get waitingForPlayer() { return this.round.phase === 'cleared'; }
  scoreSheet() { return { line: this.words.gate + '  ' + this.round.clears.length + ' / 6' }; }
  _unhandled_input(event) {
    if (this.submitted) return;
    if (this.waitingForPlayer) {
      const p = event.position;
      if ((event instanceof InputEventKey && event.is_pressed() && !event.echo && event.keycode === 'Enter') ||
          (event instanceof InputEventScreenTouch && event.pressed && !event.canceled &&
           p.x >= 52 && p.x <= 308 && p.y >= 395 && p.y <= 443)) {
        event.accept();
        if (this.round.advance()) { tellHost({ stage: this.round.gate + 1 }); this.pointer = null; this.sync(); this.save(); }
      }
      return;
    }
    if (event instanceof InputEventKey && event.is_pressed() && !event.echo) {
      if (event.keycode === 'KeyE' || event.keycode === 'e') this.change_effect();
      const steps = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] };
      const step = steps[event.keycode];
      if (step) this.round.move_to(this.round.lantern.x + step[0], this.round.lantern.y + step[1]);
      return;
    }
    const p = event.world_position || event.position;
    if (event instanceof InputEventScreenTouch) {
      if (event.canceled || !event.pressed) {
        if (this.pointer === event.index) { this.pointer = null; this.round.stop(); this.save(); }
        return;
      }
      if (p.y >= 395 && p.y <= 441 && p.x >= 28 && p.x <= 332) { this.change_effect(); event.accept(); return; }
      if (p.y < 100 || p.y > 365 || this.pointer !== null) return;
      this.pointer = event.index; this.round.move_to(p.x, p.y); event.accept();
    } else if (event instanceof InputEventScreenDrag && this.pointer === event.index) {
      this.round.move_to(p.x, p.y); event.accept();
    }
  }
  _draw() { art.ground(this.ctx, this.round); }
  _exit_tree() { this.save(); this.pool.dispose(); this.game.finish = this._original_finish; }
}
exports.create = scene(Garden);
