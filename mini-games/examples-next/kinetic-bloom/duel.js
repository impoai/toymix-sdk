'use strict';
class BloomDuel {
  constructor() {
    this.x = 112;
    this.target = 112;
    this.hearts = 3;
    this.score = 0;
    this.time = 0;
    this.started = false;
    this.ended = false;
    this.cooldown = 0;
    this.invulnerable = 0;
    this.spawn = 2.5;
    this.sequence = 0;
    this.enemies = [{ id: 0, x: 276, armor: 1, speed: 12, hit: 0 }];
    this.effects = [];
  }
  begin() { if (!this.ended) this.started = true; }
  move(direction, dt) {
    if (this.ended) return;
    this.target = Math.max(42, Math.min(258, this.target + direction * dt * 160));
  }
  can_attack() { return !this.ended && this.cooldown <= 0; }
  attack() {
    if (!this.can_attack()) return false;
    this.begin();
    this.cooldown = 0.48;
    return true;
  }
  strike() {
    if (this.ended) return 0;
    let gained = 0;
    for (const enemy of this.enemies) {
      if (Math.abs(enemy.x - this.x) > 84 || enemy.armor <= 0) continue;
      enemy.armor--;
      enemy.hit = 0.22;
      if (enemy.armor === 0) {
        gained += 100;
        this.effects.push({ x: enemy.x, age: 0 });
      } else enemy.x += 22;
    }
    this.score += gained;
    return gained;
  }
  tick(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid duel delta');
    if (!this.started || this.ended) return { hit: false, ended: this.ended };
    const previous = this.x;
    this.x += Math.max(-dt * 150, Math.min(dt * 150, this.target - this.x));
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.time = Math.min(45, this.time + dt);
    this.spawn -= dt;
    if (this.spawn <= 0) {
      const phase = this.time < 12 ? 0 : this.time < 27 ? 1 : 2;
      this.sequence++;
      this.enemies.push({ id: this.sequence, x: 390, armor: phase > 0 && this.sequence % 3 === 0 ? 2 : 1,
        speed: 30 + phase * 10 + (phase === 2 && this.sequence % 2 ? 14 : 0), hit: 0 });
      this.spawn += phase === 0 ? 3.2 : phase === 1 ? 2.6 : 1.9;
    }
    let hit = false;
    for (const enemy of this.enemies) {
      const oldX = enemy.x;
      enemy.x -= enemy.speed * dt;
      enemy.hit = Math.max(0, enemy.hit - dt);
      const before = oldX - previous, after = enemy.x - this.x;
      if (enemy.armor > 0 && !this.invulnerable && Math.min(before, after) <= 22 && Math.max(before, after) >= -22) {
        this.hearts--;
        this.invulnerable = 1.1;
        enemy.armor = 0;
        hit = true;
      }
    }
    this.enemies = this.enemies.filter((e) => e.armor > 0 && e.x > -30);
    this.effects = this.effects.filter((e) => (e.age += dt) < 0.6);
    this.ended = this.hearts <= 0 || this.time >= 45;
    return { hit, ended: this.ended };
  }
  finish() { this.ended = true; return this.score; }
}
module.exports = { BloomDuel };
