import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import loader from './next/loader.cjs';
import { adaptInput } from './next/adapt-input.mjs';
import { assetLimits, assetManifest, largeAssetLimits } from './next/resources.mjs';
const largeReads = {
  resources: [['bytes.byteLength > 16 * 1024 * 1024', 'bytes.byteLength > 128 * 1024 * 1024']],
  sound: [['bytes.byteLength > 16 * 1024 * 1024', 'bytes.byteLength > 128 * 1024 * 1024']],
  gltf: [['const MAX_BYTES = 16 * 1024 * 1024;', 'const MAX_BYTES = 128 * 1024 * 1024;'], ['resource_bytes: 48*1024*1024', 'resource_bytes: 128*1024*1024']],
};
function replaceScoreSource(source, before, after, part) {
  const first = source.indexOf(before);
  assert(first >= 0 && first === source.lastIndexOf(before), 'Review SDK-next soundtrack ' + part + ' source');
  return source.replace(before, () => after);
}
function routeScore(files, layout, id) {
  assert(files['music.js'], 'SDK-next soundtrack needs music.js');
  assert(files['tracks.js'] && files['scores.json'], 'SDK-next soundtrack needs tracks.js and scores.json');
  const scores = JSON.parse(files['scores.json']);
  assert(scores && typeof scores === 'object' && !Array.isArray(scores) && Object.hasOwn(scores, id), 'SDK-next soundtrack needs its project score');
  for (const profile of Object.values(scores)) {
    assert(Array.isArray(profile) && profile.length === 5, 'SDK-next soundtrack needs a valid music profile');
    const [bpm, key, style, harmony, phrase] = profile;
    assert(Number.isInteger(bpm) && bpm >= 60 && bpm <= 200 && Number.isInteger(key) && key >= 36 && key <= 60 &&
      ['pulse', 'snow', 'pop', 'sneak', 'swing', 'breeze'].includes(style) &&
      [harmony, phrase].every((value) => Number.isInteger(value) && value >= 0 && value < 4), 'SDK-next soundtrack needs a valid music profile');
  }
  const call = layout === 'arcade' ? "const audio = require('./music')(wx, game.rhythm);" : "const audio = require('./music')(wx);";
  const routed = layout === 'arcade' ? "const audio = require('./music')(wx, game.rhythm, game.customMusic === true);" : "const audio = require('./music')(wx, undefined, game.customMusic === true);";
  const entry = replaceScoreSource(files['game.js'].toString(), call, routed, layout + ' entry');
  let music = replaceScoreSource(files['music.js'].toString(),
    'function soundtrack(wx, id = wx.getLaunchOptionsSync?.()?.query?.game) {',
    'function soundtrack(wx, id = wx.getLaunchOptionsSync?.()?.query?.game, customMusic = false) {', 'factory signature');
  music = replaceScoreSource(music, '  let render = synth.arrange(song),',
    '  let render = customMusic === true ? null : synth.arrange(song),', 'renderer initialization');
  let tracks = replaceScoreSource(files['tracks.js'].toString(),
    'function compose(id) {\n  const [bpm, key, style, harmony, phrase] = scores[id] || scores.garden;',
    'function compose(id) {\n  if (typeof id !== \'string\') id = ' + JSON.stringify(id) + ';\n' +
    '  const [bpm, key, style, harmony, phrase] = Object.hasOwn(scores, id) ? scores[id] : scores[' + JSON.stringify(id) + '];', 'profile selection');
  tracks = replaceScoreSource(tracks, '  const chart = patterns[id];',
    '  const chart = Object.hasOwn(patterns, id) ? patterns[id] : undefined;\n' +
    '  const theme = Object.hasOwn(themes, id) ? themes[id] : undefined;', 'chart selection');
  tracks = replaceScoreSource(tracks,
    '    const line = chart?.[bar] || themes[id]?.[bar] || phrases[(phrase + Math.floor(bar / 8)) % 4][bar % 4];',
    '    const line = chart?.[bar] || theme?.[bar] || phrases[(phrase + Math.floor(bar / 8)) % 4][bar % 4];', 'theme selection');
  tracks = replaceScoreSource(tracks, '    if (!chart && !themes[id] && bar % 8 === 5) continue;',
    '    if (!chart && !theme && bar % 8 === 5) continue;', 'phrase selection');
  return { entry, music, tracks };
}
export const resolveSDK = loader.resolveSDK;
export const sdkNextModules = (sdk = '2.0') => resolveSDK(sdk).modules;
export function linkSDKNext(files, { sdk, minRuntime, layout, id, large = false }) {
  const resolved = resolveSDK(sdk);
  assert(minRuntime === resolved.minRuntime && ['arcade', 'table'].includes(layout), id + ': SDK/runtime/layout mismatch');
  assert(files['game.js'] && files['game.json'] && files['play.js'], id + ' needs a game entry');
  assert(!files['lobby.js'] && !files['table-client.js'], 'SDK-next supports local games only');
  for (const [path, body] of Object.entries(files)) {
    assert(!/^(?:godot\.js$|toyNext\/|toy12\/|licenses\/pcg\.json$)/i.test(path), 'Cannot replace ' + path);
    if (path !== 'play.js' && path.endsWith('.js')) assert(!body.includes('../../sdk/'), 'Import SDK only from play.js');
  }
  const entry = files['play.js'].toString();
  const match = /^(?:\s*['"]use strict['"]\s*;)?\s*const\s*\{([^{};]+)\}\s*=\s*require\(\s*(['"])\.\.\/\.\.\/sdk\/([^/]+)\/godot\2\s*\)\s*;/.exec(entry);
  assert(match && match[3] === sdk, 'play.js must start with a static named import of SDK ' + sdk);
  const names = new Set();
  for (const spec of match[1].trim().replace(/,$/, '').split(',')) {
    const item = /^([A-Za-z_]\w*)(?:\s*:\s*[A-Za-z_$][\w$]*)?$/.exec(spec.trim());
    assert(item, 'Use static named SDK imports');
    names.add(item[1]);
  }
  const linked = entry.replace(match[0], () => match[0].replace('../../sdk/' + sdk + '/godot', './godot'));
  assert(!linked.includes('../../sdk/'), 'Only one exact SDK import is supported');
  const sources = new Map(), bindings = ["'use strict';"], unknown = new Set(names);
  function add(name) {
    if (sources.has(name)) return;
    assert(Object.hasOwn(resolved.paths, name), 'Unknown SDK dependency ' + name);
    let source = readFileSync(resolved.paths[name], 'utf8');
    if (large) for (const [before, after] of largeReads[name] ?? []) source = replaceScoreSource(source, before, after, name + ' size');
    sources.set(name, source);
    const requires = [...source.matchAll(/\brequire\s*\(([^)]*)\)/g)];
    for (const [, request] of requires) {
      const dep = /^['"]\.\/([a-z0-9]+)['"]$/.exec(request.trim());
      assert(dep, 'Nonlocal SDK dependency in ' + name);
      add(dep[1]);
    }
  }
  add('math');
  for (const [name, all] of Object.entries(resolved.modules)) {
    const used = all.filter((symbol) => names.has(symbol));
    if (!used.length) continue;
    add(name);
    used.forEach((symbol) => unknown.delete(symbol));
    bindings.push('const { ' + used.join(', ') + " } = require('./toyNext/" + name + "');");
  }
  assert(!unknown.size, 'Unknown SDK ' + sdk + ' exports: ' + [...unknown].join(', '));
  const manifest = { ...JSON.parse(files['game.json']), requiresSDK: sdk, sdkModules: [...sources.keys()].sort(), assets: assetManifest(files, large ? largeAssetLimits : assetLimits) };
  const score = routeScore(files, layout, id);
  const frameForFace = !!manifest.faceMotion && !!files['face-feedback.js'];
  const host = adaptInput(score.entry, layout, frameForFace);
  bindings.push('module.exports = { ' + [...names].join(', ') + ' };');
  for (const [name, source] of sources) files['toyNext/' + name + '.js'] = Buffer.from(source);
  if (sources.has('random')) files['licenses/pcg.json'] = Buffer.from(JSON.stringify({
    name: "PCG32 (c) 2014 M.E. O'Neill", license: readFileSync(new URL('./1.2/Apache-2.0.txt', import.meta.url), 'utf8'),
  }));
  files['music.js'] = Buffer.from(score.music);
  files['tracks.js'] = Buffer.from(score.tracks);
  files['play.js'] = Buffer.from(linked);
  files['godot.js'] = Buffer.from(bindings.join('\n') + '\n');
  files['game.json'] = Buffer.from(JSON.stringify(manifest));
  files['game.js'] = Buffer.from("'use strict';\nif (wx.getExtConfigSync().sdkVersion !== '" + sdk +
    "') throw Error('Requires Toymix SDK " + sdk + "');\n" + host);
}
