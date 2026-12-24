'use strict';

const { rate, frequency, drum, note } = require('./voices');
const bands = {
  album: ['felt', 'felt', 0.15, 0.25],
  abyss: ['vibes', 'air', 0.117, 0.36],
  silk: ['zither', 'flute', 0.14, 0.21],
  festival: ['zither', 'reed', 0.145, 0.13],
  musette: ['accordion', 'reed', 0.091, 0.12],
  clock: ['bell', 'thumb', 0.09, 0.25],
  trail: ['flute', 'nylon', 0.108, 0.18],
  bossa: ['tine', 'flute', 0.112, 0.105],
  jazz: ['reed', 'vibes', 0.102, 0.15],
  noir: ['vibes', 'reed', 0.12, 0.26],
  tango: ['accordion', 'pizz', 0.095, 0.13],
  lofi: ['tine', 'vibes', 0.112, 0.19],
  island: ['mallet', 'thumb', 0.153, 0.09],
  funk: ['brass', 'organ', 0.083, 0.08],
  chip: ['pulse', 'square', 0.077, 0],
  drive: ['saw', 'synth', 0.11, 0.17],
  breaks: ['synth', 'saw', 0.126, 0.085],
  surf: ['twang', 'organ', 0.131, 0.17],
  epic: ['horn', 'strings', 0.087, 0.21],
};
const drums = {
  festival: [['thud', 0.156, 'X..x..x.', 'X...x.x.'], ['wood', 0.068, '..x..x..', '..x..x.x'], ['skin', 0.08, '....X...', '.x..X.X.']],
  musette: [['brush', 0.08, '..x.x.'], ['rim', 0.04, '....x.']],
  trail: [['soft', 0.133, 'X.....', 'X...x.'], ['clap', 0.067, '...X..'], ['shake', 0.039, '.x..xx', '.xx.xx']],
  bossa: [['soft', 0.118, 'X..xx..x'], ['rim', 0.072, 'X..x..x.', '..x.x...'], ['shake', 0.043, 'xX.x.XxX']],
  jazz: [['brush', 0.126, '..X...X.'], ['soft', 0.087, 'x......x', 'x..x....'], ['open', 0.019, 'X.xxX.xx']],
  noir: [['rim', 0.061, '...x....x.', '...x..x...'], ['brush', 0.085, '......X...']],
  tango: [['soft', 0.133, 'X..xX.x.'], ['rim', 0.079, '...x..X.', '...x..Xx']],
  lofi: [['soft', 0.185, 'X....x.X........', 'X......x..X.....'], ['snare', 0.101, '..X...X.'], ['hat', 0.033, 'Xx.xX.xx', 'Xx.xXx.x']],
  island: [['skin', 0.105, '...xX..x', 'X..x...x'], ['conga', 0.087, '..x...X.', '..x..xX.'], ['shake', 0.051, '.X.x.X.x'], ['soft', 0.122, '....X...']],
  funk: [['kick', 0.199, 'X.....x...X..x..', 'X..x...x..X.....'], ['snare', 0.122, '..X...X.'], ['hat', 0.048, 'X.xxX.xxX.x.x.x.', 'X.xxX.x.X.xxX...'], ['open', 0.039, '.......x']],
  chip: [['soft', 0.141, 'X...X..x', 'X..x.X..'], ['hat', 0.052, '.x.x.x.x'], ['snare', 0.085, '..X...X.']],
  drive: [['kick', 0.207, 'X.X.X.X.'], ['clap', 0.125, '..X...X.'], ['open', 0.035, '.x.x.x.x']],
  breaks: [['kick', 0.23, 'X.........X.....', 'X......x..X...x.'], ['snare', 0.151, '....X..x....X...', '....X....x..X..x'], ['hat', 0.045, 'X.x.X.xxX.x.X.xx', 'X.xxX.x.X.xxX...'], ['open', 0.034, '...x...x']],
  surf: [['kick', 0.183, 'X...Xx..', 'X..xX..x'], ['snare', 0.13, '..X...X.'], ['open', 0.034, 'XxXxXxXx']],
  epic: [['thud', 0.188, 'X.....x.', 'X..x..x.'], ['tom', 0.105, '....X...', '....X.x.']],
};

const fold = (pitch, low) => low + ((pitch - low + 120) % 12);
function measure(song, bar, tune) {
  const { beat, meter, swing, band } = song;
  const [solo, answer, gain] = bands[band];
  const chord = song.chords[bar];
  const bass = fold(chord[0], 32), fifth = bass + chord[2] - chord[0];
  const next = fold(song.chords[(bar + 1) % song.bars][0], 34);
  const start = bar * meter * beat, fill = bar % 4 === 3;
  const part = song.sections?.[bar] ?? (bar < 4 ? 0 : bar >= song.bars / 2 ? 3 : 1);
  const soloIntro = bar === 0 && song.opening === 0;
  const quiet = part === 4 || (part === 5 && fill) || soloIntro;
  const lift = part === 3 || part === 6 || (part === 5 && !fill);
  const entries = [];
  const time = (at) => start + (at + (at % 1 === 0.5 ? swing : 0)) * beat;
  const hit = (kind, at, level) => entries.push([kind, 0, time(at), 0, level]);
  const play = (kind, pitch, at, length, level) => entries.push([kind, pitch, time(at), beat * length, level]);
  function block(kind, at, length, level, count = 3, bottom = 52, spread = 0) {
    for (let i = 0; i < count; i++) {
      const midi = fold(chord[i], bottom);
      play(kind, midi, at + i * spread, length, level * (i ? 0.95 : 0.8));
    }
  }
  function walk(kind, sequence, step, length, gain, floor = 54) {
    for (let j = 0; j < sequence.length; j++) {
      const n = sequence[j];
      if (n === '.') continue;
      const midi = fold(chord[+n % 4], floor) + (+n > 3 ? 12 : 0);
      play(kind, midi, j * step, length, gain * (j % 2 ? 0.78 : 1));
    }
  }
  const even = bar % 2 === 0;
  const subdued = song.id === 'dripbeat';
  if (!quiet && !subdued) {
    for (const [kind, level, first, second] of drums[band] || []) {
      if (bar < 2 && ['epic', 'drive', 'lofi'].includes(band) && kind !== 'kick') continue;
      const row = even || !second ? first : second;
      for (let j = 0; j < row.length; j++) {
        if (row[j] === '.') continue;
        const strong = row[j] === 'X', at = j * meter / row.length;
        if (fill && (bar % 8 === 7) && at > meter - 1) continue;
        hit(kind, at, level * (strong ? 1 : 0.64) * (lift ? 1.07 : 1));
      }
    }
    if (bar % 8 === 7 && ['breaks', 'surf', 'funk', 'festival', 'drive', 'epic'].includes(band)) {
      hit('tom', meter - 0.75, 0.07);
      hit('tom', meter - 0.5, 0.092);
      hit('thud', meter - 0.25, 0.12);
    }
    if (lift && bar % 4 === 0 && (drums[band] || band === 'abyss') && band !== 'chip') hit('wash', 0, 0.019);
  }
  switch (band) {
    case 'album':
      play('felt', bass + 12, soloIntro ? 1 : 0, 2.88, 0.111);
      if (!soloIntro) play('felt', fifth + 12, 0.51, 1.82, 0.065);
      if (!quiet) {
        play('felt', fold(chord[1], 54), 1, 1.9, 0.073);
        play('felt', fold(chord[2], 56), even ? 2.5 : 2, 1.06, 0.054);
      }
      if (bar >= 4 && !quiet) block('strings', 0, 3.25, lift ? 0.037 : 0.023, 3, 47);
      if (part === 2) play('strings', fold(chord[0], 43), 0, 3.14, 0.066);
      break;
    case 'abyss':
      play('air', bass, 0, 4.82, 0.084);
      block('air', 0, 4.85, 0.053, 4, 48, 0.19);
      if (!quiet) {
        play('bell', fold(chord[2], 69), even ? 2.5 : 1.5, 2.7, 0.029);
        if (bar % 4 === 1) play('vibes', fold(chord[1], 58), 3, 2.1, 0.051);
      }
      if (lift) walk('thumb', '0..2..1.', 0.5, 1.4, 0.048);
      break;
    case 'silk':
      play('nylon', bass + 12, 0, 3.1, 0.107);
      if (bar >= 2 && !quiet) {
        play('air', fifth, 0, 4.41, 0.055);
        walk('zither', even ? '.0..2..4' : '..2..10.', 0.5, 1.85, 0.068, 48);
      }
      if (lift) {
        play('flute', fold(chord[2], 55), 1, 2.7, 0.05);
        hit('wood', 3.5, 0.031);
      }
      break;
    case 'festival':
      play('pizz', bass, 0, 1.55, 0.185);
      if (!quiet) {
        play('pizz', fifth, 2, 1.2, 0.14);
        walk('zither', even ? '.02..21.' : '0..22.0.', 0.5, 0.86, 0.097, 47);
        if (bar > 3) block('strings', 0, 4, 0.024, 3, 49);
      }
      break;
    case 'musette':
      play('upright', even ? bass : fifth, 0, 1.05, 0.167);
      if (!quiet) {
        block('nylon', 1, 0.62, 0.072, 3, 52, 0.023);
        block('nylon', 2, 0.53, 0.064, 3, 52, 0.023);
      }
      if (lift) block('accordion', 1, 1.64, 0.028);
      break;
    case 'clock':
      play('thumb', bass + 12, 0, 1.41, 0.126);
      walk('thumb', even ? '.12.2.' : '.2.41.', 0.5, 1.15, 0.084, 49);
      if (!quiet) {
        hit('wood', 0, 0.023);
        hit('rim', 1.5, 0.021);
        if (bar >= 4) block('air', 0, 3.35, 0.037);
      }
      if (lift) play('bell', fold(chord[1], 71), 2.5, 1.25, 0.037);
      break;
    case 'trail':
      play('upright', bass, 0, 1.41, 0.159);
      if (!quiet) {
        play('upright', fifth, 1.5, 1.26, 0.113);
        walk('nylon', even ? '021424' : '201241', 0.5, 1.13, 0.1, 50);
      }
      if (lift) block('accordion', 0, 3.03, 0.024);
      break;
    case 'bossa':
      play('upright', bass, 0, 1.51, 0.183);
      play('upright', fifth, 2, 1.42, 0.144);
      for (const at of quiet ? [0] : even ? [0, 1.5, 3] : [0.5, 2, 3.5])
        block('nylon', at, 0.79, 0.071, 4, 53, 0.016);
      if (lift) play('tine', fold(chord[3], 62), 2.5, 1.14, 0.052);
      break;
    case 'jazz':
      for (const [i, n] of [bass, bass + chord[1] - chord[0], fifth, next + (next > fifth ? -1 : 1)].entries()) {
        if (!quiet || !(i % 2)) play('upright', n, i, quiet ? 1.73 : 0.98, i % 2 ? 0.134 : 0.177);
      }
      for (const at of even ? [0.5, 2] : [1, 2.5, 3.5]) block('tine', at, at === 2 ? 1.5 : 0.54, 0.05, 4, 51);
      if (lift) play('brass', fold(chord[2], 52), 2.5, 0.44, 0.05);
      break;
    case 'noir':
      for (const [i, n] of [bass, fifth, bass + 12, next - 1].entries()) {
        if (!quiet || i === 0) play('pizz', n, [0, 1.5, 3, 4][i], 1.25, i ? 0.137 : 0.187);
      }
      block('felt', even ? 1.5 : 3, 1.7, 0.04, 4, 47, 0.021);
      if (lift || part === 2) block('strings', 0.5, 4.43, 0.024);
      break;
    case 'tango':
      for (const [i, at] of [0, 1.5, 2, 3].entries()) {
        if (quiet && i > 0) break;
        play('upright', [bass, fifth, bass + 12, fifth][i], at, i ? 0.51 : 1.42, 0.157);
        if (i) block('pizz', at, 0.5, 0.077);
      }
      if (lift || part === 2) block('strings', 0, 1.59, 0.044);
      break;
    case 'lofi':
      play('sub', bass, 0, 2.1, 0.116);
      if (!quiet) play('sub', even ? fifth : next, even ? 2.75 : 3.5, even ? 1.15 : 0.46, 0.094);
      block('tine', 0.045, 2.2, 0.058, 4, 49, 0.024);
      if (!quiet && !subdued) block('tine', even ? 2.5 : 3, 0.74, 0.038, 4, 53, 0.02);
      if (lift) block('air', 0.41, 3.92, 0.022);
      break;
    case 'island':
      play('rubber', bass, 0, 1.42, 0.141);
      if (!quiet) {
        play('rubber', fifth, 1.5, 0.5, 0.104);
        play('rubber', bass + 12, 2.5, 1.27, 0.109);
        for (let i = 0; i < 4; i++) block('organ', i + 0.5, 0.28, 0.041, 3, 54);
      }
      if (lift) walk('thumb', '0..2..4.', 0.5, 0.96, 0.066, 57);
      break;
    case 'funk':
      for (const [i, at] of (even ? [0, 0.75, 1.5, 2.5, 3.25] : [0, 1, 1.75, 2.5, 3.75]).entries()) {
        if (quiet && i % 2) continue;
        play('rubber', [bass, bass + 12, fifth, bass, next - 1][i], at, i % 2 ? 0.23 : 0.57, i ? 0.143 : 0.162);
      }
      if (!quiet) {
        for (const at of even ? [0.5, 1.25, 2.75, 3.5] : [0.25, 1.5, 2.25, 3.5])
          block('mute', at, 0.26, 0.089, 3, 57, 0.012);
        if (lift) block('organ', 1.5, 1.1, 0.033, 4);
      }
      break;
    case 'chip':
      for (let i = 0; i < 8; i++) {
        if (quiet && i % 2) continue;
        play('triangle', [bass, fifth, bass + 12, fifth][(i + (even ? 0 : 2)) % 4], i / 2, 0.42, 0.117);
      }
      if (!quiet) {
        for (const at of lift ? [0, 1, 2, 3] : [1, 3])
          for (let j = 0; j < 4; j++) play('square', fold(chord[j % 3], 51), at + j / 8, 0.11, 0.035);
      }
      break;
    case 'drive':
      block('cloud', 0, 4.12, 0.031, 3, 46);
      for (let i = 0; i < 8; i++) {
        if (quiet && i % 2) continue;
        play('synth', i % 2 ? (i === 5 ? fifth : bass + 12) : bass, i / 2 + 0.014, 0.44, i % 2 ? 0.091 : 0.112);
      }
      if (lift) walk('saw', '.0.1.2.4', 0.5, 0.34, 0.045);
      break;
    case 'breaks':
      play('growl', bass, 0, 1.48, 0.142);
      if (!quiet) {
        play('growl', fifth, even ? 1.75 : 1.5, 0.58, 0.115);
        play('growl', bass, 2.5, 1.36, 0.127);
        block('saw', even ? 1.5 : 0.5, 0.39, 0.044);
        block('saw', even ? 3.25 : 2.75, 0.36, 0.039);
      }
      if (lift) walk('synth', '0.10.2.1', 0.5, 0.31, 0.051);
      break;
    case 'surf':
      for (let i = 0; i < 4; i++) {
        if (quiet && i % 2) continue;
        play('upright', [bass, fifth, bass + 12, fifth][i], i, 0.85, 0.162);
        for (const at of i % 2 ? [0, 0.5] : [0.5]) {
          play('twang', bass + 12, i + at, 0.38, 0.067);
          play('twang', fifth + 12, i + at + 0.024, 0.38, 0.058);
        }
      }
      if (lift) block('organ', 0, 3.5, 0.027);
      break;
    case 'epic':
      play('cloud', bass, 0, 4.21, 0.073);
      block('strings', 0.15, 4.13, 0.028);
      if (!quiet) {
        walk('pizz', even ? '0024.020' : '0.120024', 0.5, 0.59, 0.094, 42);
        if (lift) block('horn', 2, 1.69, 0.039);
      }
      break;
  }
  const useAnswer = part === 2 || part === 4 || (part === 1 && !even) || (part === 0 && song.opening === 2);
  const instrument = song.loop && useAnswer ? answer : solo;
  const ringing = ['felt', 'vibes', 'bell', 'zither', 'nylon', 'mallet', 'thumb'].includes(instrument);
  const space = ['album', 'abyss', 'silk', 'clock'].includes(band);
  const gate = !song.loop ? 0.67 : space ? 1.88 : ringing ? 1.2 :
    band === 'chip' || band === 'funk' || band === 'tango' ? 0.41 : 0.79;
  for (let i = 0; i < tune.length; i++) {
    const n = tune[i];
    const length = (n.hold || 0) + gate * beat;
    const len = ringing ? length : Math.min(length, (tune[i + 1]?.at ?? start + meter * beat) - n.at + 0.022);
    const emphasis = (i === 0 ? 1.08 : i % 2 ? 0.89 : 1) * (fill ? 0.92 : 1);
    const volume = gain * emphasis * (song.loop ? 1 : 1.36);
    entries.push([instrument, n.midi, n.at, len, volume * (subdued ? 0.54 : 1)]);
    if (instrument === 'bell') entries.push(['vibes', n.midi - 12, n.at, len, 0.089]);
    if (n.hold && !song.loop) entries.push(['cloud', n.midi - 12, n.at, length, 0.073]);
    if (lift && n.hold && song.loop) entries.push([answer, n.midi - 12, n.at, length, volume * 0.33]);
    if (song.sections && ['silk', 'abyss', 'drive', 'surf', 'chip'].includes(band)) {
      const after = band === 'surf' ? 0.19 : band === 'chip' ? 0.375 : 0.75;
      entries.push([instrument, n.midi, n.at + beat * after, len, volume * (band === 'abyss' ? 0.32 : 0.19)]);
    }
  }
  return entries;
}

function* arrange(song, bank = require('./songbook.json').samples) {
  const { beat, meter, band, duration, loop } = song;
  const data = new Float32Array(Math.round(rate * duration));
  const samples = new Map();
  let memory = 0;
  const tunes = Array.from({ length: song.bars }, () => []);
  for (const n of song.melody) tunes[n.bar].push(n);
  const room = bands[band][3];
  const trim = { breaks: 0.73, epic: 0.79, surf: 0.69, chip: 0.72, trail: 0.8, festival: 0.84, drive: 0.85,
    silk: 0.86, album: 1.03, clock: 1.08, jazz: 1.01, lofi: 1.01, musette: 1.06, tango: 1.04 };
  const scale = (trim[band] ?? 0.96) * (loop ? 1 : 0.84);
  const a = new Float32Array(809), b = new Float32Array(1291), c = new Float32Array(1801);
  let pos = 0, air = 0, dc = 0;
  function* master(end) {
    const fade = (loop ? 0.063 : 0.24) * rate;
    while (pos < end) {
      const i = pos++;
      if (i && !(i & 16383)) yield;
      const dry = data[i];
      if (room) {
        const x = a[i % a.length], y = b[i % b.length], z = c[i % c.length];
        air += 0.49 * (dry - air);
        const mean = 2 / 3 * (x + y + z);
        a[i % a.length] = air + 0.58 * (x - mean);
        b[i % b.length] = air + 0.64 * (y - mean);
        c[i % c.length] = air + 0.69 * (z - mean);
        data[i] += room * (x + y - z) * 0.73;
      }
      dc += 0.004 * (data[i] - dc);
      const v = scale * (data[i] - dc) * Math.min(1, (data.length - 1 - i) / fade);
      data[i] = v / (1 + Math.abs(v));
    }
  }
  for (let bar = 0; bar < song.bars; bar++) {
    for (const [kind, midi, at, seconds, level] of measure(song, bar, tunes[bar])) {
      const frames = Math.ceil(seconds * rate);
      const key = kind + '/' + midi + '/' + frames;
      let pcm = samples.get(key);
      if (!pcm) {
        pcm = midi ? yield* note(kind, midi, frames, bank) : yield* drum(kind);
        while (memory + pcm.length > 1500000 && samples.size) {
          const first = samples.keys().next().value;
          memory -= samples.get(first).length;
          samples.delete(first);
        }
        memory += pcm.length;
        samples.set(key, pcm);
      }
      const from = Math.round(at * rate), n = Math.min(pcm.length, data.length - from);
      for (let i = 0; i < n; i++) {
        if (i && !(i & 16383)) yield;
        data[i + from] += pcm[i] * level;
      }
      yield;
    }
    if (bar === 1) {
      const end = Math.round(2 * meter * beat * rate);
      yield* master(end);
      yield data.slice(0, end);
    }
  }
  yield* master(data.length);
  return data;
}
function render(song, bank) {
  const parts = arrange(song, bank);
  let step;
  do step = parts.next();
  while (!step.done);
  return step.value;
}
module.exports = { rate, arrange, render, frequency };
