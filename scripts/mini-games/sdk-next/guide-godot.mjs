import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { locales, root, sha, validateGuide } from '../../../mini-games/build.mjs';
import { lookAt, measure } from './guide-check.mjs';

const require = createRequire(import.meta.url);
const { paint, WIDTH, HEIGHT } = require('../../../mini-games/kit/player-guide-art.js');
const art = require('../../../mini-games/kit/art.js');
const labels = require('../../../mini-games/kit/player-labels.json');

const TURN = Math.PI * 2, SPARE = 1.12;
const round = (value) => typeof value === 'number' ? Math.round(value * 100) / 100 + 0 : value;
const strokes = ['strokeStyle', 'lineWidth', 'lineCap', 'lineJoin'];

function recorder() {
  const ops = [], stack = [];
  let wanted = { font: '10px sans-serif', textAlign: 'left', textBaseline: 'alphabetic', fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1 }, given = {};
  const add = (name, ...values) => {
    for (const value of values) if (typeof value !== 'string' && !Number.isFinite(value)) throw Error(name + ' got ' + value);
    ops.push([name, ...values.map(round)]);
  };
  const seen = (name) => {
    const value = wanted[name], whole = name.endsWith('Style') && wanted.globalAlpha < 1 && /^(#[0-9a-f]{6})([0-9a-f]{2})?$/i.exec(value);
    return whole ? whole[1] + Math.round((whole[2] ? parseInt(whole[2], 16) : 255) * wanted.globalAlpha).toString(16).padStart(2, '0') : value;
  };
  const use = (names) => { for (const name of names) { const value = seen(name); if (given[name] !== value) { add(name, value); given[name] = value; } } };
  const plain = (name) => (...values) => add(name, ...values);
  const closed = (a, b) => Math.abs(b - a) > TURN - 0.01 ? a + Math.sign(b - a) * 6.3 : b;
  const size = () => Number(/(\d*\.?\d+)px/.exec(wanted.font)[1]);
  const never = (name) => () => { throw Error(name + ' has no recorded form'); };
  const ctx = {
    canvas: {},
    save() { stack.push([{ ...wanted }, { ...given }]); add('save'); },
    restore() { [wanted, given] = stack.pop(); add('restore'); },
    arc(x, y, r, a, b) { add('arc', x, y, r, a, closed(a, b)); },
    ellipse(x, y, rx, ry, turn, a, b) { add('ellipse', x, y, rx, ry, turn, a, closed(a, b)); },
    setLineDash(list) { add('setLineDash', ...list); },
    fill() { use(['fillStyle']); add('fill'); },
    fillRect(...values) { use(['fillStyle']); add('fillRect', ...values); },
    stroke() { use(strokes); add('stroke'); },
    measureText: (text) => ({ width: measure(String(text), size()) }),
    fillText(text, x, y) {
      use(['fillStyle', 'textAlign', 'textBaseline']);
      add('font', wanted.font);
      add('fillText', String(text), x, y, measure(String(text), size()) * SPARE + 2);
    },
    createLinearGradient: never('createLinearGradient'), createRadialGradient: never('createRadialGradient'), drawImage: never('drawImage'),
  };
  for (const name of ['translate', 'scale', 'rotate', 'beginPath', 'closePath', 'clip', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'rect', 'roundRect']) ctx[name] = plain(name);
  for (const name of Object.keys(wanted)) Object.defineProperty(ctx, name, { get: () => wanted[name], set: (value) => { wanted[name] = value; } });
  return { ctx, ops };
}

function record(guide, step, language) {
  const { ctx, ops } = recorder();
  const words = Object.fromEntries(Object.entries(guide.words ?? {}).map(([key, value]) => [key, value[language]]));
  paint(art(ctx), step.draw, { words });
  return ops;
}

function merged(lists) {
  const [first] = lists;
  if (!lists.every((list) => list.length === first.length && list.every((op, i) => op[0] === first[i][0] && op.length === first[i].length)))
    return Object.fromEntries(locales.map((language, i) => [language, lists[i]]));
  return first.map((op, i) => op.map((value, k) => lists.every((list) => list[i][k] === value) ? value
    : Object.fromEntries(locales.map((language, n) => [language, lists[n][i][k]]))));
}

function pages(guide, source) {
  return {
    version: 1, source, width: WIDTH, height: HEIGHT,
    labels: Object.fromEntries(locales.map((language) => {
      const { rules, next, back, close, kinds } = labels[language];
      return [language, { rules, next, back, close, done: labels[language].continue, kinds }];
    })),
    steps: guide.steps.map((step) => ({
      kind: step.kind, bg: step.bg || guide.bg || '#dcebe4', text: step.text,
      draw: merged(locales.map((language) => record(guide, step, language))),
    })),
  };
}

function written({ steps, ...head }) {
  const line = (value) => JSON.stringify(value);
  return '{\n' + Object.entries(head).map(([key, value]) => '"' + key + '": ' + line(value)).join(',\n')
    + ',\n"steps": [\n' + steps.map(line).join(',\n') + '\n]\n}\n';
}

export function drawGodotGuide(id, folder) {
  if (!existsSync(join(folder, 'project.godot'))) throw Error(folder + ' is not a Godot project: project.godot is missing');
  if (!existsSync(join(folder, 'guide.json'))) throw Error('Write guide.json beside project.godot first');
  const bytes = readFileSync(join(folder, 'guide.json')), guide = validateGuide(id, { 'guide.json': bytes });
  const text = written(pages(guide, sha(bytes))), out = join(folder, 'toymix');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'pages.json'), text);
  writeFileSync(join(out, 'guide.gd'), readFileSync(join(root, 'godot/kit/guide.gd')));
  return { steps: guide.steps.length, remarks: lookAt(guide), pages: Buffer.byteLength(text) };
}
