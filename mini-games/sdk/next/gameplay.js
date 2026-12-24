'use strict';
class FixedStepClock {
  constructor(step = 1 / 60, max_steps = 12) {
    if (!Number.isFinite(step) || step <= 0 || !Number.isInteger(max_steps) || max_steps < 1)
      throw RangeError('Invalid fixed clock');
    this.step = step; this.max_steps = max_steps; this.remainder = 0;
  }
  advance(dt, update) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid time step');
    this.remainder = Math.min(this.remainder + dt, this.step * this.max_steps);
    let count = 0;
    while (this.remainder + 1e-9 >= this.step && count < this.max_steps) {
      this.remainder = Math.max(0, this.remainder - this.step);
      count++;
      if (update(this.step) === false) { this.reset(); break; }
    }
    return count;
  }
  reset() { this.remainder = 0; }
}
class CampaignProgress {
  constructor(count, saved = []) {
    if (!Number.isInteger(count) || count < 1) throw RangeError('Invalid campaign length');
    this.count = count;
    this.wins = [];
    if (Array.isArray(saved)) for (const row of saved) {
      if (this.wins.length === count || row?.stage !== this.wins.length + 1 ||
          !Number.isSafeInteger(row.score) || row.score < 0 || row.score > 999999999) break;
      this.wins.push({ stage: row.stage, score: row.score });
    }
  }
  get complete() { return this.wins.length === this.count; }
  get stage() { return Math.min(this.wins.length, this.count - 1); }
  get score() { return Math.min(999999999, this.wins.reduce((sum, row) => sum + row.score, 0)); }
  clear(stage, score) {
    if (this.complete || stage !== this.wins.length || !Number.isSafeInteger(score) || score < 0 || score > 999999999)
      return false;
    this.wins.push({ stage: stage + 1, score });
    return true;
  }
  snapshot() { return this.wins.map((row) => ({ ...row })); }
}
class RoundScore {
  constructor(submit) {
    if (typeof submit !== 'function') throw TypeError('Expected a score submit callback');
    this.submit = submit; this.score = 0; this.finished = false;
  }
  set(score) {
    if (!Number.isFinite(score)) throw RangeError('Invalid score');
    if (!this.finished) this.score = Math.max(0, Math.min(999999999, Math.floor(score)));
    return this.score;
  }
  finish() {
    if (this.finished) return false;
    this.finished = true;
    this.submit(this.score);
    return true;
  }
}
module.exports = { FixedStepClock, CampaignProgress, RoundScore };
