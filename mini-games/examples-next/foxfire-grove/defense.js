'use strict';
const { stages, heroes, invaders, curves, schedule } = require('./campaign');
const ticks = 60;
const sq = (x) => x * x;
const dist = (a, b) => sq(a.x - b.x) + sq(a.y - b.y);
function readRoute(value) {
  const wins = [];
  if (Array.isArray(value))
    for (let i = 0; i < stages.length; i++) {
      const row = value[i];
      if (
        !row ||
        row.pass !== i + 1 ||
        !Number.isSafeInteger(row.score) ||
        row.score < 0 ||
        row.score > 50000 ||
        ![1, 2, 3].includes(row.stars)
      )
        break;
      wins.push({ pass: i + 1, score: row.score, stars: row.stars });
    }
  return wins.length === stages.length ? [] : wins;
}
function waveCount(stage, wave) {
  const count = [0, 0, 0, 0];
  for (const group of stage.waves[wave]) count[group[1]] += group[2];
  return count;
}
class Defense {
  constructor(index, api, emit = (kind, source = null, amount = 0) => {}, tune = {}) {
    this.index = index;
    this.map = stages[index];
    this.api = api;
    this.tune = tune;
    this.emit = emit;
    this.paths = curves(this.map, api);
    this.pads = this.map.pads.map(([x, y], i) => ({ i, x: (x * 384) / 1086, y: (y * 512) / 1448, unit: null }));
    this.gold = this.map.money;
    this.health = new api.HealthComponent(this.map.life);
    this.skill = new api.Cooldown(tune.cooldown ?? 14);
    this.spawner = new api.WaveSpawner();
    this.spawner.spawned.connect((event) => { this.spawn(event); this.spawned++; });
    this.points = 0;
    this.kills = 0;
    this.wave = 0;
    this.phase = 'plan';
    this.tick = 0;
    this.wait = 0;
    this.spawned = 0;
    this.serial = 0;
    this.targets = [];
    this.shots = [];
    this.fires = [];
    this.aim = 0;
    this.lastLeak = -1;
    this.elapsed = 0;
    this.skillTicks = Math.round(60 * (tune.cooldown ?? 14));
    this.radius = tune.fireRadius ?? 56;
    this.buy(this.map.free, 0, true);
  }
  get life() { return this.health.value; }
  get wait() { return Math.round(this.skill.time_left * ticks); }
  set wait(value) { this.skill.time_left = value / ticks; }
  dispose() {
    this.health.dispose(); this.skill.dispose(); this.spawner.dispose();
    for (const m of this.targets) { m.health.dispose(); m.status.dispose(); }
    for (const pad of this.pads) pad.unit?.reload.dispose();
  }
  get counts() {
    return waveCount(this.map, this.wave);
  }
  get stars() {
    return this.life === this.map.life ? 3 : this.life >= 3 ? 2 : 1;
  }
  get done() {
    return this.phase === 'lost' || this.phase === 'clear' || this.phase === 'final';
  }
  get boss() {
    return this.targets.find((m) => m.kind === 3 && m.hp > 0);
  }
  near(p) {
    let best = null;
    for (const path of this.paths) {
      const q = path.curve.get_closest_point(p);
      if (!best || dist(p, q) < dist(p, best)) best = q;
    }
    return best;
  }
  buy(i, type, gift = false) {
    const pad = this.pads[i],
      hero = heroes[type];
    if (!pad || pad.unit || !hero || this.done || (!gift && this.gold < hero.price[0])) return false;
    pad.unit = { type, rank: 0, cool: 0, reload: new this.api.Cooldown(heroes[type].reload[0]), invest: hero.price[0], dir: i % 3 === 2 ? 1 : -1, shot: 0 };
    if (!gift) {
      this.gold -= hero.price[0];
      this.emit('build', pad);
    }
    return true;
  }
  upgrade(i) {
    const pad = this.pads[i],
      u = pad?.unit;
    if (!u || u.rank >= 2 || this.done) return false;
    const price = heroes[u.type].price[u.rank + 1];
    if (this.gold < price) return false;
    this.gold -= price;
    u.invest += price;
    u.rank++;
    u.cool = Math.min(0.12, u.cool);
    this.emit('upgrade', pad);
    return true;
  }
  refund(i) {
    const u = this.pads[i]?.unit;
    return u ? Math.floor(u.invest * (this.phase === 'plan' && !this.wave ? 1 : 0.75)) : 0;
  }
  sell(i) {
    const pad = this.pads[i];
    if (!pad?.unit || this.done) return false;
    const n = this.refund(i);
    this.gold += n;
    pad.unit.reload.dispose();
    pad.unit = null;
    this.emit('sell', pad, n);
    return true;
  }
  start() {
    if (this.phase !== 'plan') return false;
    this.wait = 0;
    this.tick = 0;
    this.aim = 0;
    this.spawned = 0;
    this.queue = schedule(this.map, this.wave);
    this.spawner.start(this.queue.map((event) => ({ ...event, at: event.tick / ticks })));
    this.phase = 'fight';
    this.emit('start');
    return true;
  }
  cast(p) {
    if (this.phase !== 'fight' || this.wait > 0) return false;
    const q = this.near(p);
    if (!q || dist(p, q) > sq(this.radius + 12)) return false;
    this.skill.use();
    this.fires.push({ x: q.x, y: q.y, age: 0 });
    this.emit('cast', q);
    return true;
  }
  spawn({ kind, road }) {
    const def = invaders[kind],
      path = this.paths[road];
    const strength = [
      [0.92, 0.98, 1.04],
      [0.81, 1.16, 1.55, 1.97],
      [1.04, 1.2, 1.51, 1.83, 2.05],
    ][this.index][this.wave];
    const hp = Math.round(def.hp * (kind === 3 ? 0.87 : strength) * (this.tune.strength ?? 1));
    const p = path.curve.sample_baked(0);
    const m = {
      kind,
      id: ++this.serial,
      path,
      road,
      hp,
      max: hp,
      x: p.x,
      y: p.y,
      travel: 0,
      reserved: 0,
      pace: def.pace * (1 + this.index * 0.045),
      moves: 0,
      flashing: 0,
      chill: 0,
      frost: 0,
      stun: 0,
      dir: road ? -1 : 1,
      break: 0,
      marked: false,
    };
    m.health = new this.api.HealthComponent(hp);
    m.status = new this.api.StatusStack();
    Object.defineProperty(m, 'hp', { get: () => m.health.value, set: (value) => m.health.reset(value) });
    for (const key of ['chill', 'stun', 'break']) {
      Object.defineProperty(m, key, {
        get: () => Math.round((m.status.effects.get(key)?.left ?? 0) * ticks),
        set: (value) => {
          if (value <= 0) m.status.remove(key);
          else m.status.add(new this.api.StatusEffect(key, { duration: value / ticks }));
        },
      });
    }
    this.targets.push(m);
    if (kind === 3) this.emit('boss', m);
  }
  step() {
    if (this.phase !== 'fight') return;
    this.elapsed++;
    this.skill.advance(1 / ticks);
    this.spawner.advance(this.tick === 0 ? 0 : 1 / ticks);
    this.tick++;
    for (const m of this.targets) {
      if (m.hp <= 0) continue;
      const frozen = m.stun > 0;
      m.status.advance(1 / ticks);
      if (m.flashing > 0) m.flashing--;

      const speed = frozen ? 0 : m.pace * (m.chill ? 1 - m.frost : 1);
      m.travel += speed / ticks;
      m.moves += speed / ticks;
      const p = m.path.curve.sample_baked(m.travel, true);
      if (Math.abs(p.x - m.x) > 0.025) m.dir = p.x < m.x ? -1 : 1;
      m.x = p.x;
      m.y = p.y;
      if (m.kind === 3 && m.hp < m.max * 0.5 && !m.marked) {
        m.marked = true;
        m.pace *= 1.43;
        this.emit('rage', m);
      }
    }
    for (const pad of this.pads) if (pad.unit) this.shoot(pad);
    for (const b of this.shots) {
      b.age++;
      if (b.kind !== 1 && b.target.hp > 0) {
        b.x = b.target.x;
        b.y = b.target.y;
      }
      if (b.age >= b.duration) this.impact(b);
    }
    this.shots = this.shots.filter((b) => b.age < b.duration);
    for (const f of this.fires) {
      f.age++;
      if (f.age === 14 || (f.age > 14 && (f.age - 14) % 18 === 0)) {
        const first = f.age === 14;
        this.emit(first ? 'fire' : 'flare', f);
        for (const m of this.targets) {
          if (m.hp <= 0 || dist(f, m) > sq(this.radius)) continue;
          if (first) m.stun = m.kind === 3 ? 15 : 35;
          this.damage(m, (first ? 94 : 22) * (1 + 0.43 * this.index), 3);
        }
      }
    }
    this.fires = this.fires.filter((f) => f.age < 125);
    for (const m of this.targets) {
      if (m.hp > 0 && m.travel >= m.path.length) {
        this.health.damage(invaders[m.kind].hurt, m);
        m.hp = 0;
        this.lastLeak = m.kind;
        this.emit('leak', m);
        if (!this.life) {
          this.phase = 'lost';
          this.aim = 0;
          this.emit('lost', m);
          return;
        }
      }
    }
    this.targets = this.targets.filter((m) => {
      if (m.hp > 0) return true;
      m.health.dispose(); m.status.dispose();
      return false;
    });
    if (this.aim && !this.targets.some((m) => m.id === this.aim)) this.aim = 0;
    if (this.spawned === this.queue.length && !this.targets.length) {
      this.shots = [];
      this.fires = [];
      this.wait = 0;
      this.points += 100;
      if (this.wave + 1 < this.map.waves.length) {
        this.phase = 'plan';
        this.wave++;
        this.gold += 35;
        for (const p of this.pads) if (p.unit) p.unit.cool = 0;
        this.emit('wave');
      } else {
        this.points += this.life * 50;
        this.phase = this.index === stages.length - 1 ? 'final' : 'clear';
        this.emit(this.phase);
      }
    }
  }
  shoot(pad) {
    const u = pad.unit,
      stats = heroes[u.type],
      r = u.rank,
      range = sq(stats.range[r]);
    u.reload.time_left = Math.max(0, u.cool);
    u.reload.advance(1 / ticks);
    u.cool = u.reload.time_left;
    if (u.shot > 0) u.shot--;
    if (u.cool > 0) return;
    const candidates = this.api.Targeting2D.select(pad, this.targets, Math.sqrt(range),
      (m) => m.hp > m.reserved,
      (m) => m.path.length - m.travel - (m.id === this.aim ? 3000 : 0) +
        (m.id !== this.aim && u.type === 2 && m.chill > 23 ? 64 : 0));
    const target = candidates[0], runner = candidates[1];
    if (!target) return;
    u.dir = target.x >= pad.x ? 1 : -1;
    u.shot = 10;
    u.reload.duration = stats.reload[r];
    u.reload.use();
    u.cool = u.reload.time_left;
    this.throw(pad, target, stats.power[r]);
    if (u.type === 0 && r === 2 && runner) this.throw(pad, runner, stats.power[r] * 0.6);
    this.emit('shoot', pad);
  }
  throw(pad, m, power) {
    const { type, rank } = pad.unit;
    const duration = type === 1 ? 23 : type === 2 ? 14 : Math.max(6, Math.round(Math.sqrt(dist(pad, m)) * 0.112));
    const lead =
      type === 1
        ? m.path.curve.sample_baked(
            m.travel + (m.stun > 0 ? 0 : (m.pace * (m.chill ? 1 - m.frost : 1) * duration) / ticks),
            true,
          )
        : m;
    const reserve = type === 0 ? Math.round(power * (1 - invaders[m.kind].armor)) : 0;
    m.reserved += reserve;
    this.shots.push({
      reserve,
      kind: type,
      rank,
      target: m,
      x0: pad.x + pad.unit.dir * 10,
      y0: pad.y - 21 - rank * 3,
      x: lead.x,
      y: lead.y,
      age: 0,
      duration,
      power,
    });
  }
  impact(b) {
    this.emit('strike', b);
    if (!b.kind) {
      b.target.reserved -= b.reserve;
      this.damage(b.target, b.power, 0);
      return;
    }
    const radius = heroes[b.kind].radius[b.rank];
    for (const m of this.targets) {
      if (m.hp <= 0 || dist(m, b) > radius * radius) continue;
      if (b.kind === 2) {
        const slow = [0.39, 0.51, 0.6][b.rank] * (m.kind === 3 ? 0.52 : 1);
        m.frost = slow;
        m.chill = 85;
        if (b.rank === 2 && m.kind !== 3) m.stun = Math.max(m.stun, 9);
      }
      if (b.kind === 1 && b.rank === 2) m.break = 110;
      this.damage(m, b.power, b.kind);
    }
  }
  damage(m, power, kind) {
    if (!m || m.hp <= 0) return;
    const def = invaders[m.kind];
    const damage = Math.max(1, Math.round(power * (kind === 0 && !m.break ? 1 - def.armor : 1)));
    m.health.damage(damage, kind);
    m.flashing = 6;
    if (m.hp <= 0) {
      this.points += def.points;
      this.kills++;
      this.gold += def.coins;
      this.emit('down', m, def.coins);
    }
  }
}
module.exports = { Defense, readRoute, waveCount, dist };
