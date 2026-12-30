'use strict';
const levels = [
  { flowers: [[180, 182]], walls: [], moths: [], seconds: 45 },
  { flowers: [[252, 180], [104, 136]], walls: [[162, 154, 36, 128]], moths: [], seconds: 48 },
  { flowers: [[74, 144], [282, 148], [180, 220]], walls: [[112, 122, 28, 145], [220, 180, 28, 124]], moths: [], seconds: 54 },
  { flowers: [[76, 132], [284, 132], [180, 248]], walls: [[120, 170, 120, 28]], moths: [[180, 275, 94, 0.8, 0]], seconds: 54 },
  { flowers: [[70, 142], [284, 220], [184, 120]], walls: [[116, 196, 30, 112], [216, 130, 30, 118]], moths: [[176, 302, 108, 0.9, 0], [180, 170, 74, 0.7, 1.7]], seconds: 58 },
  { flowers: [[70, 130], [286, 140], [92, 254], [270, 280]], walls: [[142, 124, 30, 114], [210, 238, 30, 86]], moths: [[180, 190, 100, 1.0, 0], [175, 305, 92, 0.8, 2.1]], seconds: 60, moving: true },
];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const valid = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
function inWall(p, walls, padding = 9) {
  return walls.some(([x, y, w, h]) => p.x > x - padding && p.x < x + w + padding && p.y > y - padding && p.y < y + h + padding);
}
class GardenRound {
  constructor(saved = null) {
    this.clears = [];
    if (saved?.version === 1 && Array.isArray(saved.clears)) {
      for (let i = 0; i < Math.min(saved.clears.length, levels.length - 1); i++) {
        const item = saved.clears[i];
        if (!item || item.gate !== i || !Number.isInteger(item.score) || !valid(item.score, 0, 10000)) break;
        this.clears.push({ gate: i, score: item.score });
      }
    }
    this.gate = this.clears.length;
    this.total = this.clears.reduce((sum, entry) => sum + entry.score, 0);
    this.open();
    if (saved?.version === 1 && saved.gate === this.gate && saved.phase === 'playing') {
      const p = saved.lantern;
      if (p && valid(p.x, 35, 325) && valid(p.y, 104, 350) && !inWall(p, this.walls)) this.lantern = { x: p.x, y: p.y };
      if (valid(saved.remaining, 0.01, this.spec.seconds)) this.remaining = saved.remaining;
      if (Array.isArray(saved.bloomed) && saved.bloomed.length === this.flowers.length)
        this.flowers.forEach((flower, i) => { flower.bloomed = saved.bloomed[i] === true; flower.charge = flower.bloomed ? 1 : 0; });
      this.score = this.flowers.filter((flower) => flower.bloomed).length * 100;
      this.started = saved.started === true;
      this.target = { ...this.lantern };
    }
  }
  open() {
    this.spec = levels[this.gate];
    this.flowers = this.spec.flowers.map(([x, y]) => ({ x, y, charge: 0, bloomed: false }));
    this.walls = this.spec.walls.map((wall) => wall.slice());
    this.lantern = { x: 56, y: 336 }; this.target = { ...this.lantern };
    this.remaining = this.spec.seconds; this.clock = 0; this.score = 0;
    this.started = false; this.phase = 'playing'; this.cooldown = 0; this.transition = 0;
    this.notice = ''; this.notice_time = 0;
  }
  move_to(x, y) {
    if (this.phase !== 'playing' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    this.started = true;
    this.target = { x: clamp(x, 35, 325), y: clamp(y, 104, 350) };
  }
  advance() {
    if (this.phase !== 'cleared' || this.transition < 0.32) return false;
    this.gate++;
    this.open();
    return true;
  }
  stop() { this.target = { ...this.lantern }; }
  moths() {
    return this.spec.moths.map(([x, y, radius, speed, phase]) => ({
      x: x + Math.sin(this.clock * speed + phase) * radius,
      y: y + Math.cos(this.clock * speed * 0.7 + phase) * 14,
    }));
  }
  /** @param {(flower: {x: number, y: number, charge: number, bloomed: boolean}) => void} [bloom] */
  update(delta, occluded, bloom = () => {}) {
    if (!Number.isFinite(delta) || delta < 0) throw RangeError('Invalid garden delta');
    if (this.phase === 'finished' || this.phase === 'failed') return;
    if (this.phase === 'cleared') {
      this.transition += delta;
      return;
    }
    if (!this.started) return;
    const dt = Math.min(delta, 0.1);
    this.clock += dt; this.cooldown = Math.max(0, this.cooldown - dt);
    this.notice_time = Math.max(0, this.notice_time - dt);
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.spec.moving) this.walls[0][1] = 124 + Math.sin(this.clock * 0.65) * 25;
    if (inWall(this.lantern, this.walls)) { this.lantern = { x: 56, y: 336 }; this.stop(); this.notice = 'wall'; this.notice_time = 0.8; }
    const dx = this.target.x - this.lantern.x, dy = this.target.y - this.lantern.y;
    const distance = Math.hypot(dx, dy), travel = Math.min(distance, dt * 146), steps = Math.max(1, Math.ceil(travel / 4));
    for (let i = 0; i < steps; i++) {
      const amount = distance ? travel / steps / distance : 0;
      const next = { x: this.lantern.x + dx * amount, y: this.lantern.y + dy * amount };
      if (!inWall(next, this.walls)) this.lantern = next;
      else { this.notice = 'wall'; this.notice_time = 0.8; break; }
    }
    for (const moth of this.moths()) {
      if (!this.cooldown && Math.hypot(moth.x - this.lantern.x, moth.y - this.lantern.y) < 23) {
        this.remaining = Math.max(0, this.remaining - 3); this.cooldown = 1.5;
        this.notice = 'moth'; this.notice_time = 1.2;
      }
    }
    for (const flower of this.flowers) {
      if (flower.bloomed) continue;
      const lit = Math.hypot(flower.x - this.lantern.x, flower.y - this.lantern.y) < 76 && !occluded(this.lantern, flower, this.walls);
      flower.charge = clamp(flower.charge + dt * (lit ? 0.85 : -0.3), 0, 1);
      if (flower.charge >= 1) { flower.bloomed = true; this.score += 100; bloom(flower); }
    }
    if (this.flowers.every((flower) => flower.bloomed)) {
      this.score += Math.floor(this.remaining);
      this.clears.push({ gate: this.gate, score: this.score }); this.total += this.score;
      this.phase = this.gate === levels.length - 1 ? 'finished' : 'cleared'; this.transition = 0;
    } else if (!this.remaining) this.phase = 'failed';
  }
  get final_score() { return this.total + (this.phase === 'playing' || this.phase === 'failed' ? this.score : 0); }
  save() {
    if (this.phase === 'finished') return null;
    if (this.phase === 'failed' || this.phase === 'cleared') return { version: 1, clears: this.clears.slice() };
    return {
      version: 1, clears: this.clears.slice(), gate: this.gate, phase: 'playing',
      lantern: { ...this.lantern }, remaining: this.remaining, started: this.started,
      bloomed: this.flowers.map((flower) => flower.bloomed),
    };
  }
}
module.exports = { GardenRound };
