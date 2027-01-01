'use strict';
const {
  Node2D, Vector2, Signal, VirtualJoystick2D, Button, InputEventKey, scene,
  HealthComponent, HealthBar2D, Cooldown, AbilityButton, Targeting2D, WaveSpawner,
  StatusEffect, StatusStack, Projectile2D, UpgradePanel, FixedStepClock, CampaignProgress, RoundScore,
  HitFeedback2D, read_tuning,
} = require('../../sdk/1.4/godot');
const { LanternBattle, waves } = require('./model');
const { drawGarden, drawActors, drawOverlay } = require('./paint');
const labels = require('./words.json');
const api = { Vector2, Signal, HealthComponent, Cooldown, Targeting2D, WaveSpawner, StatusEffect, StatusStack, Projectile2D };
const saveKey = 'lantern-guard-v1';
/** @type {any} */
const root = globalThis;
const say = (note) => root.wx?.experimental?.progress?.(note);
exports.bg = '#101f2c';
exports.night = true;
exports.tuning = { cooldown: 400 };
const tune = read_tuning(wx, exports.tuning, { cooldown: { min: 200, max: 600, step: 50 } });
exports.cover = (d) => d.tile('#142d38', '#87cfc1', () => {
  d.oval(50, 78, 33, 11, '#0b2027');
  d.poly([18, 38, 50, 19, 82, 38, 73, 43, 27, 43], '#dd9a55');
  d.poly([27, 43, 73, 43, 68, 74, 50, 85, 32, 74], '#f7d98a');
  d.star(50, 59, 15, '#fff3c5', 4);
});
class LanternGuard extends Node2D {
  constructor(game) {
    super(game);
    this.words = labels.en;
    this.clock = new FixedStepClock();
    this.keys = new Set();
    this.fx = [];
    this.paused = false;
    this.ending = 0;
    this.visualTime = 0;
    this.lastTone = -1;
    this.castRequested = false;
  }
  _ready() {
    /** @type {{ stage: number, score: number }[]} */
    const wins = [];
    /** @type {string[]} */
    const upgrades = [];
    try {
      const saved = wx.getStorageSync(saveKey);
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        if ('wins' in saved && Array.isArray(saved.wins)) {
          /** @type {unknown[]} */
          const rows = saved.wins;
          for (const row of rows) {
            if (wins.length === waves.length || !row || typeof row !== 'object' || Array.isArray(row) ||
                !('stage' in row) || typeof row.stage !== 'number' || row.stage !== wins.length + 1 ||
                !('score' in row) || typeof row.score !== 'number' || !Number.isSafeInteger(row.score) ||
                row.score < 0 || row.score > 999999999) break;
            wins.push({ stage: row.stage, score: row.score });
          }
        }
        if ('upgrades' in saved && Array.isArray(saved.upgrades)) {
          /** @type {unknown[]} */
          const ids = saved.upgrades;
          for (const id of ids) {
            if (upgrades.length === wins.length || typeof id !== 'string' ||
                !['bright', 'quick', 'heart'].includes(id)) break;
            upgrades.push(id);
          }
        }
      }
    } catch {}
    this.progress = new CampaignProgress(waves.length, wins);
    if (this.progress.complete) this.progress = new CampaignProgress(waves.length);
    this.upgrades = upgrades.slice(0, this.progress.wins.length);
    this.result = new RoundScore((score) => { this.game.score = score; this.game.finish(this.completed); });
    this.moveStick = this.add_child(new VirtualJoystick2D());
    this.moveStick.actions = ['move_left', 'move_right', 'move_up', 'move_down'];
    this.aimStick = this.add_child(new VirtualJoystick2D());
    this.aimStick.actions = ['aim_left', 'aim_right', 'aim_up', 'aim_down'];
    this.moveStick.base_color = this.aimStick.base_color = '#82c7bc27';
    this.healthBar = this.add_child(new HealthBar2D());
    this.pulseButton = this.add_child(new AbilityButton());
    this.pulseButton.activated.connect(() => { this.castRequested = true; });
    this.startButton = this.add_child(new Button());
    this.startButton.pressed.connect(() => this.begin());
    this.backButton = this.add_child(new Button());
    this.backButton.pressed.connect(() => this.show('complete'));
    this.upgradePanel = this.add_child(new UpgradePanel());
    this.feedback = this.add_child(new HitFeedback2D({ reduced_motion: this.reduced_motion }));
    this.makeBattle();
    this.screen = this.upgrades.length < this.progress.wins.length ? 'upgrade' : 'ready';
    this.refreshUI();
  }
  makeBattle() {
    const resumed = !this.battle && this.progress.wins.length > 0;
    say({ stage: this.progress.stage + 1, of: waves.length, resumed });
    this.battle?.dispose();
    this.battle = new LanternBattle(api, this.progress.stage, this.upgrades, tune);
    this.battle.events.connect((kind, at) => {
      if (this.fx.length < 64) this.fx.push({ kind, x: at.x, y: at.y, age: 0 });
      const tones = { hit: 530, hurt: 143, down: 784, clear: 1047, warn: 293, pulse: 332, lost: 196 };
      if (tones[kind] && this.visualTime - this.lastTone > 0.09) {
        this.game.tone?.(tones[kind]); this.lastTone = this.visualTime;
      }
      if (kind === 'hit' || kind === 'hurt') {
        const p = this.worldToScreen(at);
        this.feedback.trigger(new Vector2(p.x, p.y), { color: kind === 'hurt' ? '#fb967e' : '#ffe3a2', strength: 0.5 });
      }
      if (kind === 'clear') this.clearStage();
      if (kind === 'lost') {
        say({ stage: this.battle.stage + 1, won: false });
        this.show('lost');
      }
    });
    this.healthBar.bind(this.battle.health);
    this.pulseButton.bind(this.battle.pulse);
    this.screen = 'ready';
    this.clock.reset();
    this.game.stage = this.battle.stage + 1;
    this.game.score = this.progress.score;
  }
  save() {
    try { wx.setStorageSync(saveKey, { wins: this.progress.snapshot(), upgrades: this.upgrades.slice() }); } catch {}
  }
  clearStage() {
    this.progress.clear(this.battle.stage, this.battle.score);
    say({ stage: this.battle.stage + 1, won: true, result: this.progress.complete ? 'won' : undefined });
    this.save();
    this.game.score = this.progress.score;
    this.show(this.progress.complete ? 'complete' : 'cleared');
  }
  show(screen) {
    if (this.result.finished || this.paused) return;
    this.screen = screen;
    this.game.audio?.pause();
    this.ending = 0;
    this.refreshUI();
  }
  refreshUI() {
    if (!this.battle) return;
    const fight = this.screen === 'fight';
    this.moveStick.visible = this.aimStick.visible = fight;
    this.pulseButton.visible = fight;
    this.healthBar.visible = true;
    this.pulseButton.text = this.words.pulse;
    const action = { lost: 'retry', cleared: 'gift', complete: 'recap', results: 'finish', ready: 'start' }[this.screen];
    this.startButton.visible = !!action;
    if (action) this.startButton.text = this.words[action];
    this.backButton.visible = this.screen === 'results';
    this.backButton.text = this.words.back;
    this.placeActions();
    this.upgradePanel.visible = this.screen === 'upgrade';
    if (this.screen === 'upgrade') {
      this.upgradePanel.set_options(['bright', 'quick', 'heart'].map((id) => ({ id, label: this.words[id], apply: () => {
        this.upgrades.push(id); this.save(); return true;
      } })));
      this.upgradePanel.chosen.clear();
      this.upgradePanel.chosen.connect(() => { this.makeBattle(); this.refreshUI(); });
    }
    if (!fight) {
      this.keys.clear(); this.castRequested = false;
      this.get_tree().cancel();
    }
  }
  placeActions() {
    if (!this.area) return;
    const { x, y, width, height } = this.area;
    const pair = this.screen === 'results';
    const size = pair ? Math.min(165, (width - 32) / 2) : Math.min(230, width - 40);
    const center = x + width / 2;
    const top = this.screen === 'ready' ? y + height * 0.64 : y + height - 69;
    this.startButton.size = new Vector2(size, 50);
    this.startButton.position = new Vector2(pair ? center + 5 : center - size / 2, top);
    this.backButton.size = new Vector2(size, 50);
    this.backButton.position = new Vector2(center - 5 - size, top);
  }
  begin() {
    if (this.paused || this.result.finished) return;
    if (this.screen !== 'ready' && this.ending < 0.32) return;
    if (this.screen === 'results') return this.finish();
    if (this.screen === 'complete') return this.show('results');
    if (this.screen === 'cleared') return this.show('upgrade');
    if (this.screen === 'lost') this.makeBattle();
    if (this.screen !== 'ready') return;
    this.game.audio?.play();
    this.battle.start(); this.screen = 'fight'; this.clock.reset(); this.refreshUI();
  }
  _configure(config) { this.words = labels[config.language] ?? labels.en; this.refreshUI(); }
  _resize(view) {
    const area = view.player?.content ?? { x: 0, y: 0, width: view.width, height: view.height };
    this.area = area;
    const top = area.y + 44, bottom = area.y + area.height - 145;
    const scale = Math.max(0.1, Math.min((area.width - 20) / 384, (bottom - top) / 440));
    this.field = { x: area.x + (area.width - 384 * scale) / 2, y: top, scale };
    const radius = Math.max(24, Math.min(49, area.width * 0.13, area.height * 0.08));
    this.moveStick.position = new Vector2(area.x + area.width * 0.19, area.y + area.height - 76);
    this.aimStick.position = new Vector2(area.x + area.width * 0.81, area.y + area.height - 76);
    this.moveStick.radius = this.aimStick.radius = radius;
    this.healthBar.position = new Vector2(area.x + 14, area.y + 14);
    this.healthBar.size = new Vector2(Math.min(128, area.width * 0.32), 12);
    this.pulseButton.size = new Vector2(Math.min(106, area.width * 0.28), 48);
    this.pulseButton.position = new Vector2(area.x + (area.width - this.pulseButton.size.x) / 2, area.y + area.height - 102);
    this.placeActions();
    this.upgradePanel.position = new Vector2(area.x + (area.width - 246) / 2, area.y + Math.min(area.height - 163, area.height * 0.47));
    this.upgradePanel.size = new Vector2(246, 156);
    this.clock.reset(); this.keys.clear();
  }
  worldToScreen(point) {
    const f = this.field ?? { x: 0, y: 0, scale: 1 };
    return { x: f.x + point.x * f.scale, y: f.y + point.y * f.scale };
  }
  _unhandled_input(event) {
    if (!(event instanceof InputEventKey) || this.result.finished || this.paused) return;
    if (event.canceled) { this.keys.clear(); return; }
    if (event.pressed) this.keys.add(event.keycode); else this.keys.delete(event.keycode);
    if (!event.pressed || event.echo) return;
    if (event.keycode === 'Enter') this.begin();
    if (event.keycode === 'Space') this.castRequested = true;
    if (this.screen === 'upgrade' && /^Digit[1-3]$/.test(event.keycode))
      this.upgradePanel.choose(['bright', 'quick', 'heart'][Number(event.keycode.slice(-1)) - 1]);
  }
  _pause() { this.paused = true; this.keys.clear(); this.castRequested = false; this.clock.reset(); }
  _resume() {
    this.paused = false; this.keys.clear(); this.clock.reset();
    if (this.screen === 'fight') this.game.audio?.play();
  }
  _physics_process(dt) {
    if (this.paused || this.result.finished) return;
    this.visualTime += dt;
    for (const effect of this.fx) effect.age += dt;
    this.fx = this.fx.filter((effect) => effect.age < (effect.kind === 'pulse' ? 0.55 : 0.32));
    if (this.screen !== 'fight') {
      this.ending += dt;
      return;
    }
    const axis = (minus, plus) => Number(this.keys.has(plus)) - Number(this.keys.has(minus));
    const moveKeys = { x: axis('KeyA', 'KeyD'), y: axis('KeyW', 'KeyS') };
    const aimKeys = { x: axis('ArrowLeft', 'ArrowRight'), y: axis('ArrowUp', 'ArrowDown') };
    const move = Math.hypot(moveKeys.x, moveKeys.y) ? moveKeys : this.moveStick.direction;
    const aim = Math.hypot(aimKeys.x, aimKeys.y) ? aimKeys : this.aimStick.direction;
    this.clock.advance(dt, (step) => {
      const cast = this.castRequested;
      this.castRequested = false;
      return this.battle.update(step, { move, aim, cast });
    });
    this.game.score = this.progress.score + (this.screen === 'fight' || this.screen === 'lost' ? this.battle.score : 0);
  }
  finish() {
    if (this.result.finished) return;
    this.completed = this.progress.complete;
    say({ result: this.completed ? 'won' : 'quit' });
    this.result.set(this.progress.score + (this.screen === 'fight' || this.screen === 'lost' ? this.battle.score : 0));
    this.keys.clear(); this.castRequested = false; this.get_tree().cancel();
    this.game.audio?.pause();
    this.result.finish();
  }
  _draw() {
    if (!this.area || !this.field) return;
    const c = this.game.d.ctx;
    drawGarden(c, this);
    drawActors(c, this);
    drawOverlay(c, this);
  }
  _exit_tree() { this.battle?.dispose(); this.clock.reset(); this.keys.clear(); this.feedback?.clear(); }
}
const factory = scene(LanternGuard);
exports.create = (game) => {
  const tree = factory(game);
  return Object.assign(tree, { finishRound: () => tree.current_scene?.finish() });
};
