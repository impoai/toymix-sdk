'use strict';
const course = [
  [160, 62], [56, 43], [280, 52], [52, 170], [280, 45],
  [170, 184], [284, 172], [44, 54], [182, 39],
];
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const unit = (x, y) => {
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
};

function launchSpeed(host, fallback = 100) {
  let value;
  try { value = host?.getExtConfigSync?.()?.tuning?.speed; } catch {}
  if (typeof value !== 'number' || !Number.isFinite(value)) value = fallback;
  return Math.round(clamp(value, 60, 140) / 10) * 10;
}

function obstructed(from, to, reefs) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const length = dx * dx + dy * dy;
  if (!length) return false;
  return reefs.some(reef => {
    const t = clamp(((reef.x - from.x) * dx + (reef.y - from.y) * dy) / length, 0, 1);
    return Math.hypot(from.x + dx * t - reef.x, from.y + dy * t - reef.y) < reef.radius;
  });
}

class TideRun {
  constructor(speed = 100) {
    this.speed = Math.round(clamp(Number.isFinite(speed) ? speed : 100, 60, 140) / 10) * 10;
    this.elapsed = 0;
    this.duration = 72;
    this.boat = { x: 160, y: 156 };
    this.aim = { x: 0, y: -1 };
    this.reefs = [{ x: 92, y: 110, radius: 23 }, { x: 237, y: 129, radius: 21 }];
    this.lanterns = [];
    this.next = 0;
    this.rescued = 0;
    this.hull = 3;
    this.score = 0;
    this.invulnerable = 0;
    this.pulse_remaining = 0;
    this.pulse_glow = 0;
    this.outcome = null;
    this.events = [];
    this._fill();
  }
  get phase() { return Math.min(2, Math.floor(this.rescued / 3)); }
  get remaining() { return Math.max(0, this.duration - this.elapsed); }
  _fill() {
    const slots = this.rescued < 3 ? 1 : 2;
    while (this.lanterns.length < slots && this.next < course.length) {
      const id = this.next++;
      this.lanterns.push({ id, x: course[id][0], y: course[id][1], charge: 0 });
    }
  }
  hazards() {
    const t = this.elapsed;
    const hazards = [];
    if (this.phase >= 1) hazards.push({ x: 160 + Math.sin(t * 0.65) * 106, y: 88, radius: 12, id: 0 });
    if (this.phase >= 2) hazards.push({ x: 160 + Math.sin(t * 0.83 + 2) * 112, y: 175, radius: 13, id: 1 });
    return hazards;
  }
  nearest() {
    return this.lanterns.filter(lantern => !obstructed(this.boat, lantern, this.reefs))
      .slice().sort((a, b) => Math.hypot(a.x - this.boat.x, a.y - this.boat.y) -
        Math.hypot(b.x - this.boat.x, b.y - this.boat.y))[0] ?? null;
  }
  pulse() {
    if (this.outcome || this.pulse_remaining > 0) return false;
    this.pulse_remaining = 5;
    this.pulse_glow = 0.8;
    this.invulnerable = Math.max(this.invulnerable, 1.2);
    this.events.push({ type: 'pulse', ...this.boat });
    return true;
  }
  _finish(outcome) {
    if (this.outcome) return;
    this.outcome = outcome;
    if (outcome === 'saved') this.score += this.hull * 50;
    this.events.push({ type: outcome, ...this.boat });
  }
  end() { this._finish('ended'); }
  advance(realDelta, controls = {}) {
    if (!Number.isFinite(realDelta) || realDelta < 0 || realDelta > 1)
      throw RangeError('Expected a frame delta from zero to one second');
    if (this.outcome) return;
    const delta = realDelta * this.speed / 100;
    const steps = Math.max(1, Math.ceil(delta * 120));
    for (let i = 0; i < steps && !this.outcome; i++) this._step(delta / steps, controls);
  }
  _step(dt, controls) {
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.pulse_remaining = Math.max(0, this.pulse_remaining - dt);
    this.pulse_glow = Math.max(0, this.pulse_glow - dt);
    const drive = unit(controls.move?.x || 0, controls.move?.y || 0);
    const tide = this.phase ? Math.sin(this.elapsed * 0.8) * 9 : 0;
    this.boat.x = clamp(this.boat.x + (drive.x * 98 + tide) * dt, 12, 308);
    this.boat.y = clamp(this.boat.y + drive.y * 98 * dt, 12, 208);
    for (const reef of this.reefs) {
      const dx = this.boat.x - reef.x, dy = this.boat.y - reef.y;
      const distance = Math.hypot(dx, dy), limit = reef.radius + 9;
      if (distance < limit) {
        this.boat.x = reef.x + (distance ? dx / distance : 1) * limit;
        this.boat.y = reef.y + (distance ? dy / distance : 0) * limit;
      }
    }
    for (const lantern of this.lanterns) {
      const [x, y] = course[lantern.id];
      lantern.x = x + (lantern.id >= 3 ? Math.sin(this.elapsed * 0.54 + lantern.id) * 9 : 0);
      lantern.y = y + (lantern.id >= 3 ? Math.cos(this.elapsed * 0.61 + lantern.id) * 6 : 0);
    }
    const target = this.nearest();
    const aim = controls.manual ? controls.aim : target && { x: target.x - this.boat.x, y: target.y - this.boat.y };
    const aimLength = aim && Math.hypot(aim.x, aim.y);
    if (aimLength > 0.12) this.aim = { x: aim.x / aimLength, y: aim.y / aimLength };
    for (const hazard of this.hazards()) {
      if (!this.invulnerable && Math.hypot(this.boat.x - hazard.x, this.boat.y - hazard.y) < hazard.radius + 9) {
        this.hull--;
        this.invulnerable = 1.8;
        this.events.push({ type: 'hit', ...this.boat });
        if (this.hull === 0) { this._finish('lost'); return; }
      }
    }
    for (const lantern of [...this.lanterns]) {
      const dx = lantern.x - this.boat.x, dy = lantern.y - this.boat.y, distance = Math.hypot(dx, dy);
      const aligned = distance < 8 || (dx * this.aim.x + dy * this.aim.y) / distance >= 0.93;
      const lit = aligned && distance < 110 && !obstructed(this.boat, lantern, this.reefs);
      lantern.charge = clamp(lantern.charge + dt * (lit ? (this.pulse_glow > 0 ? 2.6 : 1.4) : -0.9), 0, 1);
      if (lantern.charge < 1) continue;
      this.lanterns.splice(this.lanterns.indexOf(lantern), 1);
      this.rescued++;
      this.score += 100;
      this.events.push({ type: 'rescue', ...lantern });
    }
    if (this.rescued === course.length) this._finish('saved');
    else if (this.remaining <= 0) this._finish('timeout');
    else this._fill();
  }
  drain_events() { return this.events.splice(0); }
}

module.exports = { TideRun, launchSpeed, obstructed };
