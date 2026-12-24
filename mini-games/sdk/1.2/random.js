'use strict';

/* @license Apache-2.0
Minimal PCG32, Copyright (c) 2014 M.E. O'Neill, pcg-random.org.
Adapted from Godot thirdparty/misc/pcg.cpp for JavaScript BigInt.
See Apache-2.0.txt in source or licenses/pcg.json in packed games.
*/

const u64 = (x) => BigInt.asUintN(64, BigInt(x));
const inc = (1442695040888963407n << 1n) | 1n;
const range = 4294967296;

class RandomNumberGenerator {
  constructor(seed) {
    if (seed == null) this.randomize();
    else this.seed = seed;
  }
  get seed() {
    return this._seed;
  }
  set seed(seed) {
    this._seed = seed;
    this._state = u64(inc + u64(seed));
    this.randi();
  }
  get state() {
    return this._state;
  }
  set state(value) {
    this._state = u64(value);
  }
  randomize() {
    this.seed = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
  }
  randi() {
    const old = this._state;
    this._state = u64(old * 6364136223846793005n + inc);
    const bits = Number(BigInt.asUintN(32, ((old >> 18n) ^ old) >> 27n));
    const rotation = Number(old >> 59n);
    return ((bits >>> rotation) | (bits << (-rotation & 31))) >>> 0;
  }
  randf() {
    const proto = this.randi();
    if (!proto) return 0;
    return Math.fround(((this.randi() | 0x80000001) >>> 0) * 2 ** (-32 - Math.clz32(proto)));
  }
  randi_range(from, to) {
    const min = Math.min(from, to),
      width = Math.abs(to - from) + 1;
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || width > range)
      throw RangeError('Expected integer bounds spanning at most 2^32 values');
    if (width === 1) return min;
    let r = this.randi();
    const threshold = range % width;
    while (r < threshold) r = this.randi();
    return min + (r % width);
  }
  randf_range(a, b) {
    return Math.fround(a + Math.fround((b - a) * this.randf()));
  }
  randfn(mean = 0, deviation = 1) {
    let u = this.randf();
    if (u < 1e-5) u += 1e-5;
    return mean + deviation * Math.cos(2 * Math.PI * this.randf()) * Math.sqrt(-2 * Math.log(u));
  }
  rand_weighted(weights) {
    let sum = 0,
      last = -1;
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i];
      if (!Number.isFinite(w) || w < 0) throw RangeError('Weights must be finite and nonnegative');
      if (w > 0) last = i;
      sum += w;
    }
    if (!weights.length) return -1;
    let d = sum * this.randf();
    for (let i = 0; i < weights.length; i++) if ((d -= weights[i]) < 0) return i;
    return last;
  }
  shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = this.randi_range(0, i);
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
  pick_random(array) {
    return array.length ? array[this.randi_range(0, array.length - 1)] : null;
  }
}

module.exports = { RandomNumberGenerator };
