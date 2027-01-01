const {
  Node2D, CanvasLayer, Vector2, Rect2, AdaptiveHUD, Label, Theme, StyleBoxFlat,
  InputEventKey, InputEventScreenTouch, InputEventScreenDrag, scene,
} = require('../../sdk/1.3/godot');
const { TideRun, launchSpeed } = require('./rules');
const paint = require('./paint');
const words = require('./words.json');

exports.tuning = { speed: 100 };
exports.bg = '#102b41';
exports.night = true;
exports.fps = 60;
exports.playerLayout = true;
exports.words = words;
exports.goal = true;
exports.cover = d => d.tile('#286f77', '#102b41', () => paint.cover(d.ctx));

const V = (x, y) => new Vector2(x, y);
const aliases = { 'en-US': 'en', 'zh-CN': 'zh-Hans', 'zh-TW': 'zh-Hant', 'ja-JP': 'ja', 'ko-KR': 'ko', 'es-ES': 'es' };

class TideHUD extends AdaptiveHUD {
  constructor() {
    super();
    this.words = words.en;
    this.counter = this.status.add_child(new Label());
    this.clock = this.status.add_child(new Label());
    this.hull = this.status.add_child(new Label());
    this.mode = this.status.add_child(new Label());
    for (const label of [this.counter, this.clock, this.hull, this.mode]) label.add_theme_font_size_override('font_size', 12);
    this.hull.add_theme_color_override('font_color', paint.colors.coral);
    this.mode.add_theme_color_override('font_color', paint.colors.mint);
    this.pulse = this.skills.add_skill({ id: 'pulse', action: 'pulse', icon: paint.pulseIcon });
    this.pulse.custom_minimum_size = V(52, 52);
    this.pulse.icon_size = V(28, 28);
    this.controls.left.base_color = '#8cd9c81f';
    this.controls.left.handle_color = '#a4dfce';
    this.controls.right.base_color = '#ffd38b1f';
    this.controls.right.handle_color = '#ffdc9c';
    this.theme = new Theme();
    this.theme.set_color('font_color', 'Control', paint.colors.foam);
    this.theme.set_color('cooldown_color', 'SkillButton', '#0d263b88');
    this.theme.set_constant('separation', 'Control', 10);
    const normal = new StyleBoxFlat();
    normal.bg_color = '#23475adc'; normal.border_color = '#c7dfc564';
    normal.set_corner_radius_all(18); normal.set_border_width_all(1);
    this.theme.set_stylebox('normal', 'Button', normal);
    this.theme.set_stylebox('disabled', 'Button', normal);
    this.theme.set_stylebox('pressed', 'Button', normal);
    this.theme.set_color('focus', 'Control', paint.colors.gold);
  }
  _layout() {
    const tree = this.get_tree();
    if (!tree) return;
    super._layout();
    const safe = tree.get_safe_rect();
    const center = safe.get_center();
    this.skills.position = V(center.x - 26, safe.end.y - 101);
    this.skills.size = V(52, 52);
  }
  _draw() {
    const ctx = this.ctx;
    const y = this.get_tree().get_safe_rect().end.y - 13;
    ctx.font = '600 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = paint.colors.mint;
    ctx.fillText(this.words.steer, this.controls.left.position.x, y, 110);
    ctx.fillStyle = paint.colors.gold;
    ctx.fillText(this.words.aim, this.controls.right.position.x, y, 110);
    ctx.fillText(this.words.pulse, this.skills.position.x + 26, y, 80);
  }
}

class TwinTides extends Node2D {
  _ready() {
    const host = typeof wx === 'undefined' ? null : wx;
    this.model = new TideRun(launchSpeed(host, exports.tuning.speed));
    this.effects = [];
    this.waypoint = null;
    this.route_index = null;
    this.submitted = false;
    this.moving = false;
    this.manual_aim = false;
    this.words = words.en;
    const canvas = this.add_child(new CanvasLayer());
    this.hud = canvas.add_child(new TideHUD());
    const bindings = {
      move_left: ['KeyA'], move_right: ['KeyD'], move_up: ['KeyW'], move_down: ['KeyS'],
      aim_left: ['ArrowLeft'], aim_right: ['ArrowRight'], aim_up: ['ArrowUp'], aim_down: ['ArrowDown'],
      pulse: ['Space'],
    };
    for (const [action, codes] of Object.entries(bindings)) {
      this.input_map.add_action(action, 0);
      for (const code of codes) this.input_map.action_add_event(action, new InputEventKey(code));
    }
    this._resize();
    this._sync();
  }
  _configure(config) {
    this.words = words[aliases[config.language] || config.language] || words.en;
    this.hud.words = this.words;
    this._sync();
  }
  _resize() {
    const safe = this.get_tree().get_safe_rect();
    const scale = Math.max(0.1, Math.min((safe.size.x - 32) / 320, (safe.size.y - 236) / 220));
    this.view = { x: safe.position.x + (safe.size.x - 320 * scale) / 2, y: safe.position.y + 77, scale };
    this.waypoint = null;
    this.route_index = null;
  }
  _pause() {
    this.waypoint = null;
    this.route_index = null;
    this.get_tree().paused = true;
  }
  _resume() { this.get_tree().paused = false; }
  _unhandled_input(event) {
    if (!(event instanceof InputEventScreenTouch || event instanceof InputEventScreenDrag)) return;
    if (event.canceled) { this.route_index = null; this.waypoint = null; return; }
    const p = event.position.sub(V(this.view.x, this.view.y)).div(this.view.scale);
    if (event instanceof InputEventScreenTouch && event.pressed) {
      if (this.route_index !== null || !new Rect2(0, 0, 320, 220).has_point(p) ||
          !this.get_tree().claim_touch(event.index, this)) return;
      this.route_index = event.index;
    }
    if (event.index !== this.route_index) return;
    this.waypoint = p.clamp(V(12, 12), V(308, 208));
    if (event instanceof InputEventScreenTouch && !event.pressed) {
      this.get_tree().release_touch(event.index, this);
      this.route_index = null;
    }
    event.accept();
  }
  _physics_process(dt) {
    if (this.game.over || this.submitted) return;
    let move = this.input.get_vector('move_left', 'move_right', 'move_up', 'move_down', 0);
    const aim = this.input.get_vector('aim_left', 'aim_right', 'aim_up', 'aim_down', 0);
    if (this.hud.controls.left.active || move.length() > 0.1) this.waypoint = null;
    if (this.waypoint && move.length() < 0.1) {
      const delta = this.waypoint.sub(V(this.model.boat.x, this.model.boat.y));
      if (delta.length() <= 4) this.waypoint = null;
      else move = delta.normalized().mul(Math.min(1, delta.length() / 14));
    }
    this.manual_aim = this.hud.controls.right.active || aim.length() > 0.1;
    if (this.input.is_action_just_pressed('pulse') && this.model.pulse())
      this.hud.pulse.set_cooldown(5 * 100 / this.model.speed);
    this.moving = move.length() > 0.1;
    this.model.advance(dt, { move, aim, manual: this.manual_aim });
    for (const effect of this.effects) effect.life -= dt;
    this.effects = this.effects.filter(effect => effect.life > 0);
    for (const event of this.model.drain_events()) {
      if (event.type === 'hit' || event.type === 'rescue') this.effects.push({ ...event, life: 0.7 });
      if (event.type === 'rescue') this.game.tone?.(440 + this.model.rescued * 37);
      if (event.type === 'hit') this.game.tone?.(146);
      if (event.type === 'pulse') this.game.tone?.(660);
    }
    this.game.score = this.model.score;
    this._sync();
    if (this.model.outcome) {
      this.submitted = true;
      this.get_tree().cancel();
      this.game.finish(this.model.outcome === 'saved');
    }
  }
  scoreSheet() { return { line: this.words.lanterns + '  ' + this.model.rescued + ' / 9   ·   ♥ ' + this.model.hull }; }
  _sync() {
    this.hud.counter.text = this.words.lanterns + ' ' + this.model.rescued + '/9';
    this.hud.clock.text = Math.ceil(this.model.remaining) + ' ' + this.words.seconds;
    this.hud.hull.text = '♥'.repeat(this.model.hull) + '♡'.repeat(3 - this.model.hull);
    this.hud.mode.text = this.manual_aim ? this.words.manual : this.words.heading;
  }
  _draw() {
    const ctx = this.ctx, size = this.get_tree().size, safe = this.get_tree().get_safe_rect();
    paint.backdrop(ctx, size.x, size.y);
    paint.field(ctx, this.model, this.view, this.reduced_motion, this.moving, this.effects);
    ctx.font = '600 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = paint.colors.gold;
    ctx.fillText(this.words.phases[this.model.phase], safe.get_center().x, safe.position.y + 53, safe.size.x - 36);
    const y0 = this.view.y + 220 * this.view.scale + 20;
    for (let i = 0; i < 9; i++) {
      const x0 = safe.get_center().x + (i - 4) * 17 + (Math.floor(i / 3) - 1) * 6;
      const lit = i < this.model.rescued;
      this.game.d.box(x0 - 3, y0 - 7, 6, 14, lit ? '#b17c52' : '#355264', 1);
      this.game.d.box(x0 - 5, y0 - 5, 10, 10, lit ? paint.colors.gold : '#486271', 4);
      if (lit) this.game.d.ball(x0 - 1, y0 - 1, 2, '#fff2cc');
    }
    if (this.waypoint) {
      const x = this.view.x + this.waypoint.x * this.view.scale;
      const y = this.view.y + this.waypoint.y * this.view.scale;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#c4ffe299'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
}

exports.create = scene(TwinTides);
