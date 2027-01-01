'use strict';
const {
  Node2D,
  Vector2,
  Curve2D,
  SpriteLibrary2D,
  AudioCueBank,
  CanvasPainter2D,
  read_tuning,
  Tween,
  PackedScene,
  RandomNumberGenerator,
  InputEventScreenTouch,
  InputEventScreenDrag,
  InputEventKey,
  scene,
  HealthComponent,
  Cooldown,
  Targeting2D,
  WaveSpawner,
  StatusEffect,
  StatusStack,
  FixedStepClock,
} = require('../../sdk/1.4/godot');
const { Defense, readRoute } = require('./defense');
const { stages, heroes, invaders } = require('./campaign');
const { layout, hit, closest, target } = require('./layout');
const { backdrop, drawHUD } = require('./hud');
const field = require('./field'),
  outcome = require('./outcome'),
  artwork = require('./artwork'),
  brush = require('./brush'),
  sound = require('./sound');
const labels = require('./words.json');
const api = { Vector2, Curve2D, SpriteLibrary2D, HealthComponent, Cooldown, Targeting2D, WaveSpawner, StatusEffect, StatusStack };
const key = 'foxfire-grove-v1';
const tellHost = (note) => globalThis.wx?.experimental?.progress?.(note);
exports.bg = '#10243a';
exports.night = true;
exports.tuning = { cooldown: 14, fireRadius: 56, strength: 1 };
const defaults = wx.getLaunchOptionsSync?.()?.envVersion === 'release'
  ? { cooldown: 10, fireRadius: 56, strength: 1.1 }
  : exports.tuning;
const tune = read_tuning(wx, defaults, {
  cooldown: { min: 8, max: 20, step: 1 },
  fireRadius: { min: 40, max: 80, step: 1 },
  strength: { min: 0.5, max: 1.5, step: 0.05, rounding: true },
});
exports.cover = (d) =>
  d.tile('#1da894', '#08284a', () => {
    d.oval(50, 74, 33, 10, '#50243a');
    d.poly([19, 40, 23, 12, 43, 27, 57, 27, 77, 12, 81, 40, 84, 62, 50, 86, 16, 62], '#381e30');
    d.poly([24, 42, 26, 21, 43, 32, 57, 32, 74, 21, 76, 42, 79, 60, 50, 80, 21, 60], '#adffeb');
    d.poly([25, 46, 42, 51, 44, 60, 29, 54, 75, 46, 58, 51, 56, 60, 71, 54], '#23668e');
    d.star(50, 43, 8, '#ffffff', 4);
    d.star(50, 18, 6, '#82ffe0', 4);
    d.oval(50, 66, 4, 3, '#4a2730');
  });
function session(game, host) {
  let wins = [];
  try {
    wins = readRoute(host.getStorageSync(key));
  } catch {}
  if (wins.length) tellHost({ resumed: true });
  const art = artwork(api, host);
  return {
    wins,
    index: wins.length,
    art,
    host,
    sfx: sound(host, game, AudioCueBank),
    audio: game.audio,
    save() {
      try {
        host.setStorageSync(key, this.wins);
      } catch {}
    },
  };
}
function mark(v, type, x, y, color, size, life = 0.38, dx = 0, dy = 0, gravity = 0, n = 0) {
  if (v.effects.length > 150) return;
  v.effects.push({ type, x, y, color, size, life, age: 0, dx, dy, gravity, n, r: v.rng.randf() * 6 });
}
function flurry(v, x, y, color, n) {
  if (v.slow) return;
  for (let i = 0; i < n; i++) {
    const a = (i * 6.283) / n + v.clock,
      s = v.rng.randf_range(10, 25);
    mark(
      v,
      'spark',
      x,
      y,
      i % 2 ? color : '#fff2ab',
      v.rng.randf_range(2.4, 5),
      0.27 + 0.13 * v.rng.randf(),
      s * Math.cos(a),
      s * Math.sin(a) - 10,
      17,
    );
  }
}
class Watch extends Node2D {
  constructor(game, state = null) {
    super(game);
    this.session = state ?? session(game, wx);
    this.wins = this.session.wins;
    this.art = this.session.art;
    this.sfx = this.session.sfx;
    this.clock = 0;
    this.simulation = new FixedStepClock();
    this.hold = false;
    this.leaving = false;
    this.speed = 1;
    this.readyForInput = false;
    this.pausedForMenu = false;
    this.selection = -1;
    this.chosen = -1;
    this.press = null;
    this.drag = null;
    this.banner = null;
    this.msg = null;
    this.hpPulse = 0;
    this.coinPulse = 0;
    this.warn = 0;
    this.drop = {};
    this.effects = [];
    this.outTime = 0;
    this.zoom = 1;
    this.results = false;
    this.counts = [];
    this.words = labels.en;
    this.rng = new RandomNumberGenerator(31);
    this.leaves = Array.from({ length: 18 }, () => ({
      x: this.rng.randf_range(0, 420),
      y: this.rng.randf_range(0, 520),
      speed: this.rng.randf_range(9, 26),
      scale: this.rng.randf_range(0.48, 1.18),
      a: this.rng.randf_range(0, 6),
    }));
  }
  _ready() {
    this.d = brush(this.game.d.ctx, CanvasPainter2D);
    this.slow = this.reduced_motion;
    const index = this.session.index;
    this.base = this.wins.slice(0, index).reduce((n, row) => n + row.score, 0);
    this.game.score = this.base;
    this.game.stage = index + 1;
    tellHost({ stage: index + 1, of: stages.length });
    this.b = new Defense(index, api, (kind, src, amt) => this.event(kind, src, amt), tune);
    this.counts = this.b.counts;
  }
  _configure(config) {
    this.words = labels[config.language] ?? labels.en;
  }
  _resize(view) {
    this.viewport = view;
    this.layout = layout(view);
    this.cancelPress();
  }
  _pause() {
    this.pausedForMenu = true;
    this.sfx.pause();
    this.simulation.reset();
    this.cancelPress();
  }
  _resume() {
    if (!this.hold && !this.leaving && !this.game.over) {
      if (this.pausedForMenu && this.b.phase === 'fight') this.session.audio.play();
      this.sfx.resume();
    }
    this.pausedForMenu = false;
  }
  get selected() {
    const p = this.b.pads[this.selection];
    return p?.unit ? p : null;
  }
  say(text, left = 1.5) {
    this.msg = { text, left };
  }
  announce(text, left = 1.18) {
    this.banner = { text, left };
  }
  event(kind, p, n) {
    const b = this.b,
      w = this.words;
    const tone = (name) => this.sfx.play(name);
    const burst = (col, r = 21) => {
      mark(this, 'ring', p.x, p.y - 6, col, r);
      flurry(this, p.x, p.y - 11, col, 8);
    };
    switch (kind) {
      case 'start':
        tone('bell');
        this.announce(w.wave + '   ' + (b.wave + 1) + ' / ' + b.map.waves.length, 0.93);
        break;
      case 'build':
      case 'upgrade':
        this.drop[p.i] = this.clock;
        tone(kind === 'build' ? 'buy' : 'upgrade');
        burst('#ffde49', 30);
        this.coinPulse = 0.12;
        if (kind === 'upgrade')
          this.say(w.levelup + '   ·   ' + w.names[p.unit.type] + ' ' + w.lvl + ' ' + (p.unit.rank + 1), 1.18);
        break;
      case 'sell':
        tone('sell');
        mark(this, 'coin', p.x, p.y - 10, '', 0, 0.7, 0, -24, 0, n);
        burst('#ffd155');
        break;
      case 'cast':
        tone('fire');
        break;
      case 'fire':
        burst('#fff177', b.radius);
        mark(this, 'burst', p.x, p.y, '#ff622a', b.radius * 0.7, 0.34);
        break;
      case 'flare':
        if (!this.slow) flurry(this, p.x, p.y, '#ff8c37', 5);
        break;
      case 'down':
        this.counts[p.kind]--;
        this.coinPulse = 0.19;
        tone('gem');
        if (!this.slow || p.kind === 3) mark(this, 'coin', p.x, p.y - 20, '', 0, 0.69, 1, -23, 0, n);
        mark(this, 'smoke', p.x, p.y - 7, '#4c3548a8', 10, 0.35, 0, -10);
        flurry(this, p.x, p.y - 9, '#ffda4d', p.kind === 3 ? 15 : 5);
        break;
      case 'shoot':
        tone(['arrow', 'boom', 'ice'][p.unit.type]);
        break;
      case 'strike':
        if (p.kind === 0) {
          if (!this.slow) mark(this, 'spark', p.x, p.y - 9, '#fff59a', 8, 0.15);
          break;
        }
        if (p.kind === 1) {
          mark(this, 'burst', p.x, p.y - 5, '#fc7226', heroes[1].radius[p.rank] * 0.7, 0.265);
          mark(this, 'smoke', p.x, p.y - 7, '#773b3588', 15, 0.41, 0, -12);
          burst('#ffdf4c', heroes[1].radius[p.rank]);
        } else {
          tone('frost');
          burst('#99ffff', heroes[2].radius[p.rank]);
        }
        break;
      case 'rage':
        tone('warn');
        this.announce(w.warning, 1.65);
        burst('#f04629', 37);
        break;
      case 'boss':
        tone('warn');
        this.announce(w.creeps[3], 1.24);
        break;
      case 'leak':
        this.counts[p.kind]--;
        this.hpPulse = 0.34;
        this.warn = 0.21;
        tone('warn');
        mark(this, 'life', p.x, p.y - 15, '', 0, 0.8, 0, -26, 0, invaders[p.kind].hurt);
        this.say(w.creeps[p.kind] + ' ' + w.out, 1.3);
        break;
      case 'wave':
        this.session.audio.pause();
        tone('bell');
        this.resetChoice();
        this.counts = this.b.counts;
        this.announce(w.clear + '   +35');
        break;
      case 'clear':
      case 'final':
      case 'lost': {
        this.resetChoice();
        this.banner = null;
        this.session.audio.pause();
        const won = kind !== 'lost';
        tellHost({ stage: b.index + 1, won, stars: won ? b.stars : undefined });
        if (won) {
          this.wins[b.index] = { pass: b.index + 1, stars: b.stars, score: b.points };
          this.session.save();
        }
        tone(won ? 'win' : 'fall');
        this.panel();
        break;
      }
    }
  }
  panel() {
    this.outTime = 0;
    this.zoom = this.slow ? 1 : 0.82;
    this.cancelPress();
    if (!this.slow)
      this.create_tween()
        .tween_property(this, 'zoom', 1, 0.29)
        .set_trans(Tween.TRANS_BACK)
        .set_ease(Tween.EASE_OUT);
  }
  pause() {
    if (this.b.done || this.leaving || this.game.over) return;
    this.hold = !this.hold;
    this.cancelPress();
    if (this.hold) {
      this.session.audio.pause();
      this.sfx.pause();
      this.panel();
    } else if (!this.pausedForMenu) {
      this.sfx.resume();
      if (this.b.phase === 'fight') this.session.audio.play();
    }
  }
  finish() {
    if (this.game.over || this.leaving) return;
    this.cancelPress();
    this.hold = false;
    this.leaving = true;
    tellHost({ result: this.b.phase === 'final' ? 'won' : 'quit' });
    this.game.score = this.base + this.b.points;
    this.session.audio.pause();
    this.sfx.pause();
  }
  restart() {
    const tree = this.get_tree();
    const state = this.session;
    if (this.b.phase === 'clear') state.index += 1;
    const now = state.index;
    tree.scene_changed.once(() => {
      if (state.index === now) state.sfx.play('pick');
    });
    tree.change_scene_to_packed(new PackedScene(() => new Watch(this.game, state)));
  }
  _physics_process(dt) {
    if (!this.art.ready || this.pausedForMenu || this.game.over || this.leaving) return;
    this.readyForInput = true;
    if (this.b.done || this.hold) {
      this.outTime += dt;
      return;
    }
    this.clock += dt;
    this.coinPulse = Math.max(0, this.coinPulse - dt * 1.2);
    this.hpPulse = Math.max(0, this.hpPulse - dt * 1.2);
    this.warn = Math.max(0, this.warn - dt);
    for (const k of ['msg', 'banner'])
      if (this[k]) {
        this[k].left -= dt;
        if (this[k].left <= 0) this[k] = null;
      }
    const b = this.b;
    this.simulation.advance(dt * this.speed, (step) => {
      b.step();
      for (const obj of this.effects) obj.age += step;
      return !b.done && b.phase === 'fight';
    });
    this.effects = this.effects.filter((item) => item.age < item.life);
    this.game.score = this.base + b.points;
  }
  _exit_tree() {
    this.b?.dispose();
    this.simulation.reset();
  }
  _draw() {
    if (this.leaving && !this.game.over) this.game.finish(this.b.phase === 'final');
    if (!this.layout) return;
    const l = this.layout,
      c = this.d.c;
    c.save();
    c.translate(l.X, l.Y);
    c.scale(l.s, l.s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (!this.art.ready) {
      this.d.block(l.bounds.x, l.bounds.y, l.bounds.w, l.bounds.h, '#172333');
      this.d.text(
        this.art.warning ? this.words.imageError : this.words.title,
        l.w / 2,
        l.h / 2,
        this.art.warning ? 16 : 25,
        '#ffd87b',
        l.w - 56,
        2,
      );
      c.restore();
      return;
    }
    backdrop(this);
    field(this);
    drawHUD(this);
    if (!this.leaving && (this.results || this.hold)) outcome(this);
    c.restore();
  }
  resetChoice(keepMessage = false) {
    this.chosen = -1;
    this.selection = -1;
    this.drag = null;
    if (!keepMessage) this.msg = null;
  }
  cancelPress() {
    if (this.press?.moved) {
      this.chosen = this.press.prev;
      this.selection = this.press.sel;
    }
    this.drag = null;
    this.press = null;
  }
  missing(message) {
    this.say(message || this.words.poor);
    this.sfx.play('poor');
  }
  launch() {
    if (this.b.phase === 'fight') {
      this.pause();
      return;
    }
    if (!this.b.pads.some((p) => p.unit)) return this.missing(this.words.empty);
    this.resetChoice();
    this.session.audio.play();
    this.b.start();
  }
  card(i) {
    const w = this.words;
    if (i === 3) {
      if (this.b.phase !== 'fight' || this.b.wait > 0) {
        this.missing(this.b.wait > 0 ? w.spell + '  ' + Math.ceil(this.b.wait / 60) + 's' : w.notyet);
        return;
      }
    } else {
      if (this.b.gold < heroes[i].price[0]) {
        this.missing();
        return;
      }
      if (this.selection >= 0 && !this.selected) {
        if (this.b.buy(this.selection, i)) this.resetChoice();
        return;
      }
    }
    const next = this.chosen === i ? -1 : i;
    this.resetChoice();
    this.chosen = next;
    this.sfx.play('pick');
  }
  actMap(p) {
    const b = this.b;
    if (this.chosen === 3) {
      const ok = b.cast(p);
      if (!ok) this.missing(this.words.aim);
      else this.resetChoice();
      return;
    }
    const id = closest(this, p),
      m = target(b, p);
    if (m && this.chosen < 0 && (id < 0 || Math.hypot(m.x - p.x, m.y - 10 - p.y) < (m.kind === 3 ? 18 : 9))) {
      this.resetChoice();
      b.aim = b.aim === m.id ? 0 : m.id;
      this.sfx.play('pick');
      return;
    }
    if (id >= 0 && !b.pads[id].unit && this.chosen >= 0) {
      if (b.buy(id, this.chosen)) this.resetChoice();
      else this.missing();
      return;
    }
    const last = this.selection;
    this.resetChoice();
    this.selection = last === id ? -1 : id;
    if (this.selection >= 0) this.sfx.play('pick');
  }
  keyAction(id, p = null) {
    const b = this.b;
    this.msg = null;
    if (b.done && this.outTime < 0.32) return;
    if (b.done && (id === 'results' || id === 'field')) {
      this.results = id === 'results';
      if (this.results) this.panel();
      else this.outTime = 0;
      return;
    }
    if (id === 'end') {
      this.finish();
      return;
    }
    if (id === 'resume') {
      if (this.hold) this.pause();
      else if (b.phase === 'lost' || b.phase === 'clear') this.restart();
      return;
    }
    if (this.hold || b.done || !this.readyForInput) return;
    if (id.startsWith('hand')) this.card(Number(id.slice(4)));
    else if (id === 'action') this.launch();
    else if (id === 'speed') {
      this.speed = 3 - this.speed;
      this.sfx.play('pick');
    } else if (id === 'map' && p) this.actMap(this.layout.toWorld(p, Vector2));
    else if (id === 'upgrade' && this.selected) {
      if (b.upgrade(this.selection)) this.resetChoice(true);
      else if (this.selected.unit.rank < 2) this.missing();
      else this.say(this.words.max);
    } else if (id === 'sell' && this.selected) {
      b.sell(this.selection);
      this.resetChoice();
    } else if (id === 'back') this.resetChoice();
  }
  _unhandled_input(e) {
    if (!this.layout || !this.readyForInput || this.game.over || this.pausedForMenu || this.leaving) return;
    if (e instanceof InputEventKey) {
      if (!e.pressed || e.echo || e.canceled) return;
      this.sfx.touch();
      if (e.keycode === 'Space' || e.keycode === 'Enter') {
        if (this.b.done && !this.results) this.keyAction('results');
        else if (this.b.phase === 'final') this.keyAction('end');
        else this.keyAction(this.b.done || this.hold ? 'resume' : 'action');
      } else if (e.keycode === 'KeyS') this.keyAction('speed');
      else if (e.keycode === 'KeyU') this.keyAction('upgrade');
      else if (/^Digit[1-4]$/.test(e.keycode) && !this.hold && !this.b.done) {
        if (this.selected) this.resetChoice();
        this.keyAction('hand' + (Number(e.keycode.slice(-1)) - 1));
      }
      return;
    }
    if (!e.position) return;
    const p = this.layout.toUI(e.position);
    if (e instanceof InputEventScreenTouch) {
      if (e.canceled) {
        this.cancelPress();
        return;
      }
      if (e.pressed) {
        this.sfx.touch();
        this.press = { key: hit(this, p), p, prev: this.chosen, sel: this.selection, moved: false };
      } else if (this.press) {
        const from = this.press;
        const key = hit(this, p);
        if (from.moved) {
          const picked = this.chosen;
          this.cancelPress();
          if (key === 'map' && picked >= 0) {
            const point = this.layout.toWorld(p, Vector2),
              id = closest(this, point);
            if (picked === 3) {
              if (this.b.cast(point)) this.resetChoice();
              else this.missing(this.words.aim);
            } else if (id >= 0 && !this.b.pads[id].unit) {
              if (this.b.buy(id, picked)) this.resetChoice();
              else this.missing();
            }
          }
        } else {
          this.press = null;
          this.drag = null;
          if (key && key === from.key && (key !== 'map' || Math.hypot(p.x - from.p.x, p.y - from.p.y) < 22))
            this.keyAction(key, p);
        }
      }
    } else if (e instanceof InputEventScreenDrag && this.press) {
      const from = this.press;
      if (!from.moved && Math.hypot(p.x - from.p.x, p.y - from.p.y) < 8) return;
      if (!from.key.startsWith('hand') && !(from.key === 'map' && this.chosen === 3)) return;
      const choice = from.key === 'map' ? 3 : Number(from.key.slice(4));
      if (choice === 3 && (this.b.phase !== 'fight' || this.b.wait > 0)) return;
      if (choice < 3 && this.b.gold < heroes[choice].price[0]) return;
      from.moved = true;
      this.chosen = choice;
      this.selection = -1;
      const cur = this.layout.inWorld(p) ? this.layout.toWorld(p, Vector2) : null;
      this.drag = { pointer: p, point: cur, i: cur && choice !== 3 ? closest(this, cur) : -1 };
    }
  }
}
const factory = scene(Watch);
exports.create = (game) => {
  const tree = factory(game);
  const state = tree.current_scene.session;
  const dispose = tree.dispose.bind(tree);
  return Object.assign(tree, {
    dispose() {
      state.art.dispose();
      state.sfx.dispose();
      dispose();
    },
    finishRound() {
      tree.current_scene?.finish();
    },
  });
};
