'use strict';

const rate = 22050;
const frequency = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const tau = 2 * Math.PI;
const size = 4096;
const sine = Float32Array.from({ length: size }, (_, i) => Math.sin(i * tau / size));

const voices = {
  felt: [0.007, 0.32, 1.32, 4.8, [0.51, 0.28, 0.08, 0.09, 0, 0.03]],
  tine: [0.004, 0.15, 1.76, 6, [0.14, 0.06, 0, 0.31, 0.06, 0.05]],
  bell: [0.003, 0.46, 1.56, 3, [0.25, 0, 0.21]],
  mallet: [0.001, 0.1, 5.4, 16, [0.08, 0, 0.47, 0, 0, 0, 0, 0.19]],
  thumb: [0.002, 0.1, 4.4, 12, [0.21, 0, 0.16, 0, 0.3]],
  vibes: [0.008, 0.38, 1.1, 4, [0.08, 0, 0.22, 0, 0, 0, 0.05]],
  flute: [0.085, 0.12, 0.27, 0.54, [0.36, 0.11, 0.08, 0.028]],
  reed: [0.041, 0.092, 0.55, 0.9, [0.08, 0.48, 0.04, 0.19, 0.035, 0.08]],
  accordion: [0.032, 0.073, 0.44, 0.52, [0.57, 0.31, 0.25, 0.12, 0.13, 0.06, 0.08]],
  horn: [0.079, 0.14, 0.36, 0.8, [0.79, 0.52, 0.3, 0.09, 0.045]],
  brass: [0.018, 0.065, 0.84, 1.45, [0.92, 0.65, 0.47, 0.3, 0.18, 0.15, 0.09, 0.07]],
  strings: [0.19, 0.27, 0.22, 0.39, [0.57, 0.46, 0.29, 0.34, 0.15, 0.11, 0.04, 0.064]],
  air: [0.27, 0.48, 0.12, 0.31, [0.31, 0.07, 0.061]],
  cloud: [0.15, 0.25, 0.18, 0.54, [0.37, 0.21, 0.08, 0.024]],
  saw: [0.011, 0.087, 0.58, 2.5, [0.51, 0.35, 0.25, 0.2, 0.167, 0.142, 0.125, 0.11, 0.1, 0.09, 0.08]],
  square: [0.001, 0.016, 0.41, 0.19, [0, 0.33, 0, 0.2, 0, 0.143, 0, 0.111, 0, 0.09]],
  pulse: [0.001, 0.012, 0.41, 0.17, [0.71, 0.33, 0, -0.2, -0.236, -0.14, 0, 0.111, 0.14]],
  triangle: [0.002, 0.014, 0.32, 0.35, [0, -0.111, 0, 0.04, 0, -0.02]],
  synth: [0.003, 0.06, 1.65, 10, [0.7, 0.41, 0.39, 0.24, 0.21, 0.13, 0.105]],
  rubber: [0.006, 0.058, 1.72, 14, [0.64, 0.21, 0.39, 0.23, 0.11, 0, 0.15]],
  sub: [0.016, 0.096, 0.51, 1.4, [0.29, 0.12]],
  growl: [0.006, 0.098, 0.79, 3.5, [0.6, 0.5, 0.05, 0.21, 0.06, 0.21]],
  organ: [0.013, 0.068, 0.36, 0.6, [0.68, 0.17, 0.44, 0, 0.28]],
};

const overtones = new Map();
function partials(kind, hz) {
  const harmonics = voices[kind][4];
  const count = Math.min(harmonics.length, Math.floor(rate * 0.45 / hz) - 1);
  const key = kind + '/' + count;
  if (overtones.has(key)) return overtones.get(key);
  const wave = new Float32Array(size);
  for (let h = 0; h < count; h++) {
    if (!harmonics[h]) continue;
    for (let i = 0; i < size; i++) wave[i] += harmonics[h] * sine[(i * (h + 2)) & 4095];
  }
  overtones.set(key, wave);
  return wave;
}
const strings = {
  nylon: [0.55, 0.82, 0.47, 0.1],
  zither: [0.25, 0.36, 0.79, 0.13],
  upright: [0.37, 1.6, 0.3, 0.11],
  mute: [0.41, 7.2, 0.51, 0.036],
  twang: [0.2, 0.84, 0.94, 0.09],
  pizz: [0.41, 3.6, 0.55, 0.07],
};
function* string(out, kind, hz) {
  const [pick, fall, brightness, tail] = strings[kind];
  const period = rate / hz, count = Math.floor(period), fraction = period - count;
  const ring = new Float32Array(count + 1);
  const end = Math.min(out.length * 0.41, rate * tail);
  const feedback = Math.exp(-fall / hz);
  let seed = 472;
  for (let i = 0; i <= count; i++) {
    const x = i / period;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const shape = 2 * Math.min(x / pick, (1 - x) / (1 - pick)) - 1;
    ring[i] = 0.92 * shape + brightness * (0.21 * sine[(2 * x * size) & 4095] + 0.39 * (seed / 2147483648 - 1));
  }
  const high = kind === 'twang' || kind === 'zither';
  let p = 0, smooth = 0, dc = 0;
  for (let i = 0; i < out.length; i++) {
    if (i && !(i & 16383)) yield;
    const next = p === count ? 0 : p + 1;
    const sample = ring[next] + fraction * (ring[p] - ring[next]);
    ring[p] = sample * feedback;
    p = next;
    dc += 0.003 * (sample - dc);
    smooth += (high ? 0.66 : 0.34) * (sample - dc - smooth);
    const body = kind === 'twang' ? 1.75 * smooth / (1 + Math.abs(smooth)) : smooth;
    out[i] = body * Math.min(1, i / 43, (out.length - i - 1) / end);
  }
}
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const steps = [230, 230, 230, 230, 310, 375, 455, 550];
const decoded = new WeakMap();
function* decode(sample) {
  if (decoded.has(sample)) return decoded.get(sample);
  const data = new Float32Array(sample.pcm.length * 3 / 2);
  let previous = 0, step = 16, j = 0, bits = 0, code = 0;
  for (let i = 0; i < sample.pcm.length; i++) {
    const v = alphabet.indexOf(sample.pcm[i]);
    if (v < 0) break;
    code = (code << 6) | v;
    bits += 6;
    if (bits < 8) continue;
    bits -= 8;
    const byte = code >>> bits;
    for (const shift of [0, 4]) {
      const x = (byte >> shift) & 15, mag = x & 7;
      const delta = ((2 * mag + 1) * step) >> 1;
      previous += x & 8 ? -delta : delta;
      step = Math.max(2, Math.min(16384, (step * steps[mag]) >> 8));
      data[j++] = previous * sample.gain / 30000;
    }
    if (!(j & 4095)) yield;
  }
  const pcm = data.subarray(0, j);
  decoded.set(sample, pcm);
  return pcm;
}
const decay = { felt: 1.7, upright: 2.1, nylon: 3.1, zither: 2.7, pizz: 6, mallet: 6, brass: 6, bell: 2.4 };
function* sampled(out, kind, hz, records) {
  const take = records.reduce((a, b) => hz * hz < a.hz * b.hz ? a : b);
  const data = yield* decode(take);
  const stride = (12000 / rate) * (hz / take.hz);
  const fade = Math.min(out.length * 0.44, rate * (kind === 'felt' || kind === 'strings' ? 0.23 : 0.099));
  const drop = Math.exp(-(decay[kind] || 0.31) / rate);
  let at = 0, amp = 1, holding = false, filtered = 0;
  const smoothing = kind === 'bell' ? 0.35 : 1;
  for (let i = 0; i < out.length; i++) {
    if (i && !(i & 16383)) yield;
    if (at >= data.length) {
      at -= data.length - take.loop;
      holding = true;
    }
    const k = Math.floor(at), a = data[k], b = data[k + 1] ?? data[take.loop];
    filtered += smoothing * (a + (at - k) * (b - a) - filtered);
    out[i] = filtered * amp * Math.min(1, i / 57, (out.length - i - 1) / fade);
    at += stride;
    if (holding) amp *= drop;
  }
}
function* note(kind, midi, frames, samples) {
  const hz = frequency(midi), pcm = new Float32Array(frames);
  if (samples?.[kind]) {
    yield* sampled(pcm, kind, hz, samples[kind]);
    return pcm;
  }
  if (Object.hasOwn(strings, kind)) {
    yield* string(pcm, kind, hz);
    return pcm;
  }
  const [on, off, loss, damp] = voices[kind];
  const attack = Math.min(frames * 0.36, rate * on), release = Math.min(frames * 0.45, rate * off);
  const colour = partials(kind, hz);
  const delta = hz * size / rate, fade = Math.exp(-loss / rate), darken = Math.exp(-damp / rate);
  const wide = ['accordion', 'strings', 'air', 'cloud', 'saw', 'growl'].includes(kind);
  const wind = ['flute', 'reed', 'brass', 'horn', 'accordion'].includes(kind);
  const vibrato = wind ? 0.005 : wide ? 0.002 : 0;
  const ratio = kind === 'bell' ? 2.714 : kind === 'thumb' ? 5.89 : kind === 'tine' ? 3.51 : 1.0019;
  const strike = ['felt', 'vibes', 'bell', 'thumb', 'tine'].includes(kind);
  const bend = wind ? -0.022 : kind === 'rubber' || kind === 'synth' ? 0.057 : 0;
  const lfo = (4.7 + midi % 5 * 0.13) * size / rate;
  let phase = 0, level = 1, bright = 1, pitch = bend, breath = 0, seed = midi + 19;
  for (let i = 0; i < frames; i++) {
    if (i && !(i & 16383)) yield;
    const trem = sine[(i * lfo) & 4095];
    phase += delta * (1 + pitch + vibrato * trem * Math.min(1, i / 6000));
    pitch *= 0.9974;
    const index = phase & 4095;
    let v = sine[index] + bright * colour[index];
    if (wide) {
      const second = (phase * 1.0057) & 4095;
      v = v * 0.58 + 0.42 * (sine[second] + bright * colour[second]);
    }
    if (strike) {
      v = 0.82 * v + 0.27 * sine[(phase * ratio) & 4095] * (ratio > 2 ? bright : 1);
      if (kind === 'vibes') v *= 0.87 + 0.13 * trem;
    }
    if (wind || (strike && i < 800)) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      breath += 0.42 * (seed / 2147483648 - 1 - breath);
      v += breath * (wind ? 0.068 : 0.12 * (1 - i / 800));
    }
    pcm[i] = v * level * Math.min(1, i / attack, (frames - 1 - i) / release);
    bright *= darken;
    level *= fade;
  }
  return pcm;
}
const drums = {
  kick: [52, 141, 48, 13, 0.16, 270],
  soft: [73, 57, 36, 16, 0.11, 125],
  thud: [77, 68, 42, 7, 0.37, 41],
  tom: [118, 55, 31, 9, 0.13, 63],
  skin: [217, 56, 31, 14, 0.36, 47],
  conga: [317, 73, 59, 17, 0.26, 61],
  snare: [182, 116, 65, 27, 0.99, 17],
  clap: [311, 23, 55, 67, 1.47, 24],
  rim: [493, 34, 99, 51, 0.71, 101],
  wood: [841, 76, 65, 36, 0.39, 84],
  hat: [0, 0, 0, 0, 1, 60],
  open: [0, 0, 0, 0, 1, 13],
  brush: [0, 0, 0, 0, 1, 9],
  shake: [0, 0, 0, 0, 1, 36],
  wash: [0, 0, 0, 0, 1, 3.8],
};
function* drum(kind) {
  const [hz, dive, speed, damp, hiss, decay] = drums[kind];
  const n = Math.ceil(rate * 5.5 / (hz ? Math.min(decay, damp) : decay));
  const out = new Float32Array(n);
  const metal = kind === 'hat' || kind === 'open' || kind === 'wash';
  const swell = kind === 'brush' ? 950 : kind === 'shake' ? 370 : 14;
  const toneDecay = Math.exp(-damp / rate), noiseDecay = Math.exp(-decay / rate), drop = Math.exp(-speed / rate);
  let pitch = dive, level = hz ? 0.76 : 0, noise = hiss, seed = 71487, low = 0, previous = 0, phase = 0;
  for (let i = 0; i < n; i++) {
    if (i && !(i & 16383)) yield;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const x = seed / 2147483648 - 1;
    low += 0.31 * (x - low);
    let rattle = metal ? x - previous : kind === 'thud' || kind === 'brush' ? low : (x - low) * 0.73 + low;
    previous = x;
    if (kind === 'clap' && i < 790) rattle *= 1 - (i % 260) / 270;
    phase += (hz + pitch) * size / rate;
    const body = sine[phase & 4095] + (kind === 'thud' ? 0.42 : 0.18) * sine[(phase * 1.58) & 4095];
    out[i] = (level * body + noise * rattle) * Math.min(1, i / swell, (n - i - 1) / 108);
    pitch *= drop;
    level *= toneDecay;
    noise *= noiseDecay;
  }
  return out;
}

module.exports = { rate, frequency, drum, note };
