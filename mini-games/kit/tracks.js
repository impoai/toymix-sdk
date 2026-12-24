'use strict';
const scores = require('./scores.json');
const changes = [
  [0, 5, 2, 6, 0, 3, 5, 6],
  [0, 4, 5, 3, 0, 2, 3, 4],
  [0, 2, 3, 5, 0, 5, 3, 4],
  [0, 3, 6, 4, 5, 3, 1, 4],
];
const phrases = [
  ['0...2.4.', '7..4..2.', '4.2.0..4', '2.......'],
  ['2..4.2.0', '..0.4.7.', '6..4.2..', '4.0.....'],
  ['0.4..2.0', '4...7..4', '..2.4..6', '2..0....'],
  ['4..0..2.', '7.6..4..', '2.4..0..', '0...4...'],
];
const themes = {
  'koi-duet': [
    '0.2.4--.', '..7.4.2.', '2..0.4-.', '2.0.....',
    '4.2.0--.', '..0.2.4.', '4.2..0-.', '2--.....',
    '0.2.4.7.', '7..4.2-.', '2.0..2.4', '2--.0...',
    '7.4.2.0.', '0..2.4-.', '4.2..0.2', '0--.....',
  ],
};
const patterns = {
  'prism-keys': [
    '........',
    '0.1.2.3.',
    '3.2.1.0.',
    '0.2.1.3.',
    '2.0.3...',
    '1.3.0.2.',
    '3.1.2.0.',
    '0.3.1.2.',
    '3.0.2...',
    '0--.2.3.',
    '1.2.3--.',
    '2--.0.1.',
    '3.1.0--.',
    '1--.3.2.',
    '0.2.3--.',
    '2---..1.',
    '0.3.1--.',
    '0.1..2.3',
    '.2.0.1.3',
    '.1.3.0..',
    '2.0..3.1',
    '.3.1.2.0',
    '.2.3..1.',
    '0..3.1.2',
    '.0.2.3..',
    '0.12.3..',
    '3.21.0..',
    '0.23.1.2',
    '.1.03.2.',
    '01.2.3.1',
    '.23.1.0.',
    '10.2.31.',
    '2.03.1..',
    '0--.12.3',
    '2.13.0--',
    '.12.30.2',
    '3.0--.21',
    '.3--.01.',
    '23.10.3.',
    '0.3--.12',
    '.0.3---.',
    '012.3.1.',
    '321.0.2.',
    '0.123.0.',
    '3.210.3.',
    '021.3.02',
    '1.3.203.',
    '132.0.13',
    '2.0.1...',
    '0123.2.1',
    '.3210.23',
    '1.0213.2',
    '.1302.01',
    '2--.0123',
    '.3.1.0--',
    '.1320.21',
    '3.02.1..',
    '012301.2',
    '3.210321',
    '.0213.20',
    '31.2.0..',
    '0.123012',
    '.3.20131',
    '2.031202',
    '.1.3.0..',
    '01230123',
    '.2--.103',
    '21302.1.',
    '3--.0213',
    '0231.3.2',
    '10.32012',
    '3.1--.02',
    '13.2.0..',
    '01321023',
    '.1023120',
    '3.201302',
    '13.2.0--',
    '.3120312',
    '0.213021',
    '30.12301',
    '23.1.0--',
  ],
  'echo-stage': [
    '........',
    '0.1.2.3.',
    '0.2.1.3.',
    '2.3.1.0.',
    '1.0.2.3.',
    '0..1.2.3',
    '0.1..23.',
    '0.12..3.',
    '0..12.3.',
    '01..2.3.',
    '0.12.3.1',
    '01.2.31.',
    '0..123.2',
    '0.1.23.0',
    '01..23.1',
    '3.21.0.2',
    '0.2.31.3',
    '0.12.310',
    '01.23.10',
    '012.310.',
    '3.210.12',
    '01.2.321',
    '012.3.10',
    '01.231.0',
    '0123.1.0',
    '0.1.2.3.',
    '3.2.1.0.',
    '0..1.2.3',
    '0.12..3.',
    '0.12.3.1',
    '01.2.31.',
    '0.1.23.0',
    '01..23.1',
    '0123.210',
    '012.3210',
    '01.23210',
    '0.123210',
    '01230.12',
    '012310.2',
    '0123210.',
    '.0123210',
    '0.12.310',
    '01.23.10',
    '012.310.',
    '3.210.12',
    '0123.210',
    '012.3210',
    '01.23210',
    '0.123210',
    '01230123',
    '0123.210',
    '32103210',
    '012.3210',
    '01231032',
    '01.23210',
    '03120312',
    '01233210',
  ],
  beats: [
    '....1.0.',
    '2...1.0.',
    '2.1.0...',
    '2.1.0.1.',
    '2.0.1.2.',
    '1.0.2.1.',
    '0.2.1.0.',
    '0.12..0.',
    '2.1..01.',
    '1.21.0..',
    '0.1.21.0',
    '..2.1...',
    '012...1.',
    '210...1.',
    '0.121.0.',
    '2.101.2.',
    '012.10.2',
    '.1.210.1',
    '0.2.02..',
    '2.0.20.1',
    '.02.1.20',
    '1.012.02',
    '.1.20.12',
    '0.20.121',
    '.02.10..',
    '11.0.22.',
    '00.1.221',
    '.0121.00',
    '2.2101.1',
    '1.10.022',
    '.1012.20',
    '0.2.1...',
    '01210...',
    '21012.0.',
    '01210.22',
    '.12101.0',
    '02.21012',
    '.00121.2',
    '20121.11',
    '.21012..',
    '012102..',
    '210120.1',
    '1.012210',
    '.2.20121',
    '0.110212',
    '.012201.',
    '202110.1',
    '2.01210.',
    '012021.1',
    '2102.12.',
    '021201.0',
    '0121.02.',
    '210221.2',
    '1012.00.',
    '012102.1',
    '2.1.0...',
  ],
};
const { themes: themesByGame } = require('./songbook.json');

const modes = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
};
const arrangements = {
  album: [3, 'minor', '0526 350V 2536 530V', '5--4.3 2--1.. .0.2.5 4--...'],
  abyss: [4, 'dorian', '0033 0623 5536 3600', '2---.... .4---..1 ....5--. 4----...'],
  silk: [4, 'major', '0530 0354 2315 3400', '..7--.5. 4---..21 0---.4.. 2----...'],
  festival: [4, 'minor', '0630 560V 2365 3600', '7.7..45. 4-.2..1. 0.2..4.5 7-..4...'],
  musette: [3, 'major', '0414 0525 3214 1400', '5-3.2. 4--.1. 2.3.45 4--...'],
  clock: [3, 'minor', '0526 350V 6253 5V00', '4..7.. 5.42.. 1..2.4 0--...'],
  trail: [3, 'major', '0340 5034 2154 3400', '7..8.7 5.42.4 1..4.5 7--4..'],
  bossa: [4, 'major', '0214 0355 2514 3140', '4-.5.6.. 7--..42. .3...1.2 .4--....'],
  jazz: [4, 'major', '0514 3014 2514 5140', '.7.6.5.4 ..2.1--. 3.4..57. 8-..4...'],
  noir: [5, 'dorian', '0063 032V 3613 06V0', '..2--.4.5. 1---..2... .0..1..2.4 6---......'],
  tango: [4, 'minor', '0V00 330V 2562 3V00', '5-..4.32 4-..2..0 .1.34..5 4---....'],
  lofi: [4, 'dorian', '0363 0325 4103 2600', '...4.5-7 .6--.4.. .2..0.1. 4--.....'],
  island: [4, 'mixolydian', '0360 0503 3623 3600', '.4..2..0 .5.3.2.. .7..5.4. 2-......'],
  funk: [4, 'dorian', '0030 0630 3556 4300', '.4.2..1. 0..2.45. ..7.64.. 2-.4....'],
  chip: [4, 'mixolydian', '0360 5603 1236 3600', '7.8.97.5 4.21.42. 1.2.457. 8-7-4...'],
  drive: [4, 'minor', '0562 3056 5236 5600', '2--.4-.. .7-.6-.5 4-..2-1. 0---....'],
  breaks: [4, 'minor', '0605 3600 5206 3560', '7.4..2.4 ..5.4..1 2--.7.54 .1--....'],
  surf: [4, 'mixolydian', '0030 6300 5346 3600', '5.45.7.8 .7.54.21 2..4.20. 1---....'],
  epic: [4, 'minor', '0556 0326 2536 53V0', '7----.6. 5--.4.2. 3----..5 4-----..'],
};
const palettes = {
  snow: ['album', 'abyss', 'clock', 'epic'],
  swing: ['jazz', 'musette', 'tango', 'funk'],
  breeze: ['bossa', 'trail', 'silk', 'island'],
  pulse: ['drive', 'breaks', 'chip', 'festival'],
  pop: ['surf', 'island', 'funk', 'chip'],
  sneak: ['noir', 'lofi', 'tango', 'jazz'],
};
function personalTheme(id, style, harmony, phrase) {
  let seed = harmony * 17 + phrase;
  for (let i = 0; i < id.length; i++) seed = (Math.imul(seed, 31) + id.charCodeAt(i)) >>> 0;
  const band = palettes[style][seed % 4];
  const tunes = Object.values(themesByGame).filter(([name, tune]) => name === band && tune);
  return tunes[(seed >>> 4) % tunes.length];
}
function score(id, bpm, key, style, harmony, phrase, [band, theme]) {
  const [meter, mode, progression, middle] = arrangements[band];
  const beat = 60 / bpm;
  const swing = band === 'jazz' ? 0.15 : band === 'lofi' ? 0.066 : band === 'noir' ? 0.09 : 0;
  const form = id === 'opal-clash' || meter === 5 ? [0, 1, 2, 5] :
    meter === 3 || bpm >= 118 ? [0, 1, 2, 3, 4, 1, 6, 5] : [0, 1, 2, 4, 3, 5];
  const bars = form.length * 4;
  const lines = theme.split(' '), bridge = middle.split(' '), roots = progression.split(' ');
  const scale = modes[mode];
  const tonic = key + 12 * Math.ceil((45 - key) / 12);
  const pitch = (d) => tonic + scale[(d + 7) % 7] + 12 * Math.floor(d / 7);
  const melody = [], chords = [], sections = [];
  const pentatonic = band === 'festival' || band === 'silk';
  for (let bar = 0; bar < bars; bar++) {
    const part = form[bar >> 2], i = bar % 4;
    sections.push(part);
    const group = [0, 1, 2, 0, 1, 3, 2][part];
    const root = roots[group][i];
    const degree = root === 'V' ? 4 : +root;
    const chord = [0, 2, 4, 6].map((n) => pitch(degree + n));
    if (root === 'V') chord[1] = chord[0] + 4;
    if ((part === 1 || part === 4) && i === 1 && harmony % 2) {
      const sub = (degree + 5) % 7;
      for (let k = 0; k < 4; k++) chord[k] = pitch(sub + k * 2);
    }
    chords.push(chord);
    if (part === 4 && i < 2) continue;
    if (part === 1 && i === 3 && phrase % 2) continue;
    const line = part === 2 || part === 6 ? bridge[i] :
      part === 1 ? lines[(i + 2) % 4] : part === 4 ? bridge[3 - i] :
      part === 5 && i === 3 ? '0--' : lines[i];
    for (let j = 0; j < line.length; j++) {
      if (!/\d/.test(line[j])) continue;
      let d = +line[j];
      if (!pentatonic) {
        if (part === 1) d += [2, -1, 1, -2][phrase];
        if (part === 2) d += [0, -2, 1, 2][harmony];
        if (part === 6) d = 8 - d;
        if (part === 3 && i > 1) d += 2;
      }
      let midi = pitch(d) + 12;
      let sustain = 0;
      while (line[j + sustain + 1] === '-') sustain++;
      if (!pentatonic && (j === 0 || sustain)) {
        const anchors = chord.slice(0, ['jazz', 'bossa', 'lofi'].includes(band) ? 4 : 3);
        const distance = (v) => Math.min(...anchors.map((p) => Math.abs(((v - p + 126) % 12) - 6)));
        if (distance(midi) > 0) midi += [1, -1, 2, -2].find((n) => distance(midi + n) === 0) || 0;
      }
      const at = (bar * meter + j / 2 + (j % 2 ? swing : 0)) * beat;
      melody.push({ bar, at, midi, lane: +line[j], hold: (sustain * beat) / 2 });
    }
  }
  return { id, bpm, beat, style, band, swing, meter, opening: phrase, sections, chords, melody, bars, duration: bars * meter * beat, loop: true };
}

function compose(id) {
  const [bpm, key, style, harmony, phrase] = scores[id] || scores.garden;
  const minor = ['pulse', 'snow', 'sneak'].includes(style);
  const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const note = (degree) => key + scale[degree % 7] + 12 * Math.floor(degree / 7);
  const chart = patterns[id];
  const selection = Object.hasOwn(themesByGame, id) ? themesByGame[id] :
    typeof id === 'string' && id.startsWith('u-') ? personalTheme(id, style, harmony, phrase) : null;
  if (selection?.[1]) return score(id, bpm, key, style, harmony, phrase, selection);
  const bars = chart?.length || 16;
  const beat = 60 / bpm;
  const chords = [],
    melody = [];
  for (let bar = 0; bar < bars; bar++) {
    const root = changes[harmony][bar % 8];
    const base = note(root);
    chords.push([base, note(root + 2), note(root + 4), note(root + 6)]);
    const line = chart?.[bar] || themes[id]?.[bar] || phrases[(phrase + Math.floor(bar / 8)) % 4][bar % 4];
    if (!chart && !themes[id] && bar % 8 === 5) continue;
    for (let i = 0; i < line.length; i++) {
      if (!/\d/.test(line[i])) continue;
      const lane = Number(line[i]);
      const degree = chart ? [0, 2, 4, 7][lane] : lane;
      let sustain = 0;
      while (line[i + sustain + 1] === '-') sustain++;
      const start = (bar * 4 + i / 2 + (!chart && style === 'swing' && i % 2 ? 0.115 : 0)) * beat;
      const midi = note(root + degree) + (root < 4 ? 12 : 0);
      melody.push({ at: start, midi, lane, hold: (sustain * beat) / 2, bar });
    }
  }
  const band = selection?.[0] || palettes[style][harmony];
  return { id, bpm, beat, style, band, meter: 4, swing: 0, chords, melody, bars, duration: bars * 4 * beat, loop: !chart };
}
module.exports = { compose, scores };
