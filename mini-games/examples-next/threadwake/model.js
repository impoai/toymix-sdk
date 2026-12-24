'use strict';
const ROUND_SECONDS = 40;
function readTuning(defaults, launch) {
  const result = { ...defaults };
  if (!launch || typeof launch !== 'object' || Array.isArray(launch)) return result;
  const ranges = { acceleration: [400, 1200, 100], drag: [2, 8, 1], current: [45, 85, 1] };
  for (const [key, [min, max, step]] of Object.entries(ranges)) {
    if (!Object.hasOwn(launch, key)) continue;
    const value = launch[key];
    if (!Number.isFinite(value) || value < min || value > max) continue;
    const ticks = (value - min) / step;
    if (Math.abs(ticks - Math.round(ticks)) < 1e-8) result[key] = value;
  }
  return result;
}
class RiverRun {
  constructor(tuning) {
    this.tuning = tuning;
    this.x = 180; this.y = 268; this.vx = 0; this.vy = 0;
    this.time = 0; this.shot = 0; this.invincible = 0; this.spawn = 0.5;
    this.serial = 0; this.collected = 0; this.hearts = 3; this.score = 0;
    this.objects = []; this.bolts = []; this.ended = false;
  }
  advance(delta, move, aim) {
    if (this.ended || !Number.isFinite(delta) || delta <= 0) return;
    const dt = Math.min(delta, 1 / 20), t = this.tuning;
    this.time += dt; this.shot -= dt;
    this.invincible = Math.max(0, this.invincible - dt);
    const damping = Math.exp(-t.drag * dt);
    this.vx = (this.vx + move.x * t.acceleration * dt) * damping;
    this.vy = (this.vy + move.y * t.acceleration * dt) * damping;
    this.x = Math.max(32, Math.min(328, this.x + this.vx * dt));
    this.y = Math.max(96, Math.min(335, this.y + this.vy * dt));
    if ((this.x === 32 && this.vx < 0) || (this.x === 328 && this.vx > 0)) this.vx = 0;
    if ((this.y === 96 && this.vy < 0) || (this.y === 335 && this.vy > 0)) this.vy = 0;
    const length = Math.hypot(aim.x, aim.y);
    if (length > 0.22 && this.shot <= 0 && this.bolts.length < 24) {
      this.shot = 0.2;
      this.bolts.push({ x: this.x, y: this.y - 8, vx: aim.x / length * 340, vy: aim.y / length * 340, life: 1 });
    }
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawn += 0.84;
      const index = this.serial++, pearl = index % 3 !== 2;
      this.objects.push({ id: index, x: 48 + (index * 113 % 264), y: 70, pearl, alive: true });
    }
    for (const bolt of this.bolts) {
      bolt.x += bolt.vx * dt; bolt.y += bolt.vy * dt; bolt.life -= dt;
      for (const object of this.objects) {
        if (!object.alive || object.pearl || Math.hypot(object.x - bolt.x, object.y - bolt.y) > 18) continue;
        object.alive = false; bolt.life = 0; this.score += 15; break;
      }
    }
    for (const object of this.objects) {
      if (!object.alive) continue;
      object.y += t.current * dt;
      if (Math.hypot(object.x - this.x, object.y - this.y) > (object.pearl ? 23 : 27)) continue;
      object.alive = false;
      if (object.pearl) { this.collected++; this.score += 100; }
      else if (!this.invincible) { this.hearts--; this.invincible = 1.2; this.score = Math.max(0, this.score - 25); }
    }
    this.objects = this.objects.filter((object) => object.alive && object.y < 375);
    this.bolts = this.bolts.filter((bolt) => bolt.life > 0 && bolt.x > 0 && bolt.x < 360 && bolt.y > 60 && bolt.y < 375);
    if (this.collected >= 12) { this.score += this.hearts * 100; this.ended = true; }
    if (!this.hearts || this.time >= ROUND_SECONDS) this.ended = true;
  }
  dispose() { this.objects.length = 0; this.bolts.length = 0; this.ended = true; }
}
module.exports = { RiverRun, readTuning, ROUND_SECONDS };
