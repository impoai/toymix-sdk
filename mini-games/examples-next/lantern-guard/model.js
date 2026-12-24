'use strict';
const waves = [
  { name: 0, kinds: [0, 0, 0, 0, 0, 0], gap: 1.8 },
  { name: 1, kinds: [0, 1, 0, 1, 0, 1, 0, 0], gap: 1.7 },
  { name: 2, kinds: [2, 0, 0, 2, 0, 1, 2, 0], gap: 1.9 },
  { name: 3, kinds: [1, 2, 0, 1, 2, 1, 0, 2, 1, 0], gap: 1.4 },
  { name: 4, kinds: [2, 2, 1, 0, 1, 2, 0, 1, 2, 1, 0, 0], gap: 1.25 },
  { name: 5, kinds: [3, 0, 1, 2, 0, 1, 2, 1, 0], gap: 1.8 },
];
const stats = [
  { health: 28, speed: 37, radius: 11, points: 40 },
  { health: 42, speed: 28, radius: 13, points: 70 },
  { health: 34, speed: 22, radius: 12, points: 90 },
  { health: 650, speed: 17, radius: 25, points: 1200 },
];
function direction(a, b) {
  const x = b.x - a.x, y = b.y - a.y, length = Math.hypot(x, y);
  return length > 0 ? { x: x / length, y: y / length } : { x: 0, y: -1 };
}
class LanternBattle {
  constructor(api, stage = 0, upgrades = [], tune = {}) {
    if (!Number.isInteger(stage) || !waves[stage]) throw RangeError('Invalid stage');
    this.api = api;
    this.stage = stage;
    this.phase = 'ready';
    this.time = 0;
    this.score = 0;
    this.serial = 0;
    this.player = { x: 192, y: 270, radius: 12 };
    this.health = new api.HealthComponent(100 + upgrades.filter((u) => u === 'heart').length * 25);
    this.shot = new api.Cooldown((tune.cooldown ?? 400) / 1000 * 0.88 ** upgrades.filter((u) => u === 'quick').length);
    this.pulse = new api.Cooldown(6);
    this.damage = 14 + upgrades.filter((u) => u === 'bright').length * 4;
    this.events = new api.Signal();
    this.enemies = [];
    this.bolts = [];
    this.orbs = [];
    this.invulnerable = 0;
    this.spawner = new api.WaveSpawner();
    this.spawner.spawned.connect((event) => this.spawn(event));
    this.spawner.cleared.connect(() => {
      if (this.phase !== 'fight') return;
      this.phase = 'clear';
      this.score += 200 + Math.floor(this.health.value) * 2;
      this.events.emit('clear', this.player);
    });
    this.health.depleted.connect(() => { this.phase = 'lost'; this.events.emit('lost', this.player); });
  }
  start() {
    if (this.phase !== 'ready') return false;
    this.phase = 'fight';
    const wave = waves[this.stage];
    this.spawner.start(wave.kinds.map((kind, index) => ({ at: index * wave.gap, kind, index })));
    return true;
  }
  spawn({ kind, index }) {
    const positions = [[42, 36], [342, 68], [54, 412], [330, 398], [192, 26], [356, 225], [28, 218]];
    const [x, y] = positions[(index * 3 + this.stage) % positions.length];
    const enemy = {
      id: ++this.serial, kind, x, y, radius: stats[kind].radius,
      health: new this.api.HealthComponent(stats[kind].health), status: new this.api.StatusStack(),
      age: 0, mode: 'enter', clock: 0.9, aim: { x: 0, y: 1 },
    };
    this.enemies.push(enemy);
    this.spawner.track(enemy.id);
    this.events.emit('spawn', enemy);
  }
  shoot(aim) {
    if (!this.shot.use()) return;
    const bolt = new this.api.Projectile2D();
    bolt.auto_process = false;
    bolt.radius = 4;
    bolt.predicate = (enemy) => enemy.health.alive && enemy.mode !== 'enter';
    bolt.launch(this.player, { x: aim.x * 390, y: aim.y * 390 }, 1.35);
    bolt.hit.connect((enemy, at) => {
      enemy.health.damage(this.damage);
      this.events.emit('hit', at);
      if (!enemy.health.alive) { this.score += stats[enemy.kind].points; this.events.emit('down', enemy); }
    });
    this.bolts.push(bolt);
  }
  cast() {
    if (this.phase !== 'fight' || !this.pulse.use()) return false;
    const effect = new this.api.StatusEffect('stun', { duration: 1.4 });
    for (const enemy of this.enemies) {
      if (!enemy.health.alive || enemy.mode === 'enter' || !this.api.Targeting2D.in_radius(this.player, enemy, 112)) continue;
      enemy.status.add(effect);
      enemy.health.damage(32);
      if (!enemy.health.alive) { this.score += stats[enemy.kind].points; this.events.emit('down', enemy); }
    }
    this.orbs = this.orbs.filter((orb) => !this.api.Targeting2D.in_radius(this.player, orb, 112));
    this.events.emit('pulse', this.player);
    return true;
  }
  hurt(amount) {
    if (this.invulnerable > 0 || !this.health.alive) return;
    this.invulnerable = 0.75;
    this.health.damage(amount);
    this.events.emit('hurt', this.player);
  }
  update(dt, input = {}) {
    if (!Number.isFinite(dt) || dt < 0 || dt > 0.25) throw RangeError('Use a bounded simulation step');
    if (this.phase !== 'fight') return false;
    this.time += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.shot.advance(dt);
    this.pulse.advance(dt);
    const move = input.move ?? { x: 0, y: 0 }, aim = input.aim ?? { x: 0, y: 0 };
    const length = Math.max(1, Math.hypot(move.x, move.y));
    this.player.x = Math.max(20, Math.min(364, this.player.x + move.x / length * 142 * dt));
    this.player.y = Math.max(22, Math.min(418, this.player.y + move.y / length * 142 * dt));
    const aiming = Math.hypot(aim.x, aim.y);
    if (aiming > 0.22) this.shoot({ x: aim.x / aiming, y: aim.y / aiming });
    if (input.cast) this.cast();
    this.spawner.advance(dt);
    for (const enemy of this.enemies) {
      if (!enemy.health.alive) continue;
      enemy.age += dt;
      enemy.status.advance(dt);
      if (enemy.status.has('stun')) continue;
      enemy.clock -= dt;
      const toward = direction(enemy, this.player), def = stats[enemy.kind];
      if (enemy.mode === 'enter') {
        if (enemy.clock <= 0) { enemy.mode = 'hunt'; enemy.clock = 1.3; }
        continue;
      }
      if (enemy.mode === 'warn' && enemy.clock <= 0) {
        enemy.mode = enemy.kind === 1 ? 'dash' : 'recover';
        enemy.clock = enemy.kind === 1 ? 0.42 : 1.6;
        if (enemy.kind >= 2) {
          const count = enemy.kind === 3 ? 10 : 1;
          for (let i = 0; i < count; i++) {
            const angle = Math.atan2(enemy.aim.y, enemy.aim.x) + i * Math.PI * 2 / count;
            this.orbs.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 102, vy: Math.sin(angle) * 102, life: 5 });
          }
        }
      } else if (enemy.mode === 'dash') {
        enemy.x += enemy.aim.x * 255 * dt; enemy.y += enemy.aim.y * 255 * dt;
        if (enemy.clock <= 0) { enemy.mode = 'recover'; enemy.clock = 1.2; }
      } else if (enemy.mode === 'recover') {
        if (enemy.clock <= 0) { enemy.mode = 'hunt'; enemy.clock = 1.3; }
      } else if (enemy.mode === 'hunt') {
        const distance = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
        if (enemy.kind !== 2 || distance > 155) {
          enemy.x += toward.x * def.speed * dt; enemy.y += toward.y * def.speed * dt;
        }
        if (enemy.kind && enemy.clock <= 0 && distance < (enemy.kind === 1 ? 190 : 310)) {
          enemy.mode = 'warn'; enemy.clock = enemy.kind === 3 ? 1.2 : 0.85;
          enemy.aim = toward;
          this.events.emit('warn', enemy);
        }
      }
      enemy.x = Math.max(16, Math.min(368, enemy.x));
      enemy.y = Math.max(16, Math.min(424, enemy.y));
      if (this.api.Targeting2D.in_radius(enemy, this.player, enemy.radius + this.player.radius)) this.hurt(enemy.kind === 3 ? 28 : 16);
    }
    for (const bolt of this.bolts) bolt.advance(dt, this.enemies);
    this.bolts = this.bolts.filter((bolt) => { if (bolt.active) return true; bolt.free(); return false; });
    for (const orb of this.orbs) {
      const from = { x: orb.x, y: orb.y };
      orb.x += orb.vx * dt; orb.y += orb.vy * dt; orb.life -= dt;
      if (this.api.Targeting2D.segment_hit(from, orb, this.player, 17) !== null) { this.hurt(14); orb.life = 0; }
    }
    this.orbs = this.orbs.filter((orb) => orb.life > 0 && orb.x > -10 && orb.x < 394 && orb.y > -10 && orb.y < 450);
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.health.alive) return true;
      enemy.health.dispose(); enemy.status.dispose(); this.spawner.retire(enemy.id);
      return false;
    });
    return this.phase === 'fight';
  }
  dispose() {
    this.spawner.dispose(); this.health.dispose(); this.shot.dispose(); this.pulse.dispose(); this.events.clear();
    for (const enemy of this.enemies) { enemy.health.dispose(); enemy.status.dispose(); }
    for (const bolt of this.bolts) bolt.free();
    this.bolts = []; this.enemies = []; this.orbs = [];
  }
}
module.exports = { LanternBattle, waves, stats };
