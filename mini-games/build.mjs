import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { createRequire } from 'node:module';
import { TextDecoder } from 'node:util';
import { linkSDK, nextRuntime } from './sdk/link.mjs';
export { nextRuntime as sdkRuntime } from './sdk/link.mjs';
const require = createRequire(import.meta.url);
const resourceTools = () => require('./sdk/next/resources.mjs');

export const root = import.meta.dirname;
export const locales = ['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'es'];
export const rooms = new Set(['sketch', 'five']);
export const genres = ['room', 'arcade', 'aim', 'puzzle'];
export const styles = ['pulse', 'snow', 'pop', 'sneak', 'swing', 'breeze'];
export const gameId = /^[a-z][a-z0-9-]{0,39}$/;
export const pathPattern =
  /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\.(?:js|json|png|jpg|jpeg|webp|mp3|wav|bin)$/;
export const packLimit = 8 * 1024 * 1024;
export const nextPackLimit = 64 * 1024 * 1024;
export const creatorPackLimit = 128 * 1024 * 1024;
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function validateCopy(copy, required = locales) {
  assert(copy && typeof copy === 'object' && !Array.isArray(copy), 'copy');
  for (const lang of Object.keys(copy)) assert(locales.includes(lang), 'Unknown language ' + lang);
  for (const lang of required) assert(copy[lang], 'Missing language ' + lang);
  for (const [lang, pair] of Object.entries(copy)) {
    assert(
      Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every(
          (s, i) =>
            typeof s === 'string' && s.trim() && !/[\p{Cc}\p{Cf}]/u.test(s) && s.length <= (i ? 140 : 60),
        ),
      'Title (60) or instruction (140) for ' + lang,
    );
  }
}

export const hostRevisions = Object.freeze({ '2.0': 7, '2.1': 8, '2.2': 9, '2.3': 10, '2.4': 11, '2.5': 12, '2.4+tilt': 13, '2.5+face': 14, '2.5+face+tilt': 15,
  '2.6': 16, '2.6+tilt': 17, '2.6+face': 18, '2.6+face+tilt': 19,
  '2.7': 20, '2.7+tilt': 21, '2.7+face': 22, '2.7+face+tilt': 23 });
export const toymixBaseline = hostRevisions['2.0'];
export const toymixRuntime = hostRevisions['2.5'];
export const godotRuntime = 10;
export const cameraRuntime = 11;
export const motionRuntime = hostRevisions['2.5'];
export const tiltRuntime = hostRevisions['2.4+tilt'];
export const faceRuntime = hostRevisions['2.5+face'];
export const combinedRuntime = hostRevisions['2.5+face+tilt'];
export const trackingRuntime = hostRevisions['2.6'];
export const largeRuntime = hostRevisions['2.7'];
const inputs = (runtime) => ({
  tilt: [tiltRuntime, combinedRuntime, hostRevisions['2.6+tilt'], hostRevisions['2.6+face+tilt'], hostRevisions['2.7+tilt'], hostRevisions['2.7+face+tilt']].includes(runtime),
  face: [faceRuntime, combinedRuntime, hostRevisions['2.6+face'], hostRevisions['2.6+face+tilt'], hostRevisions['2.7+face'], hostRevisions['2.7+face+tilt']].includes(runtime),
});
export const hasTilt = (runtime) => inputs(runtime).tilt;
export const hasFace = (runtime) => inputs(runtime).face;
/** The minimums above the camera host that this host still meets. */
export function extraMinimums(installed) {
  return [
    ...(hasFace(installed) || installed === motionRuntime ? [motionRuntime] : []),
    ...(hasTilt(installed) ? [tiltRuntime] : []),
    ...(hasFace(installed) ? [faceRuntime] : []),
    ...(installed >= trackingRuntime ? [trackingRuntime] : []),
    ...(installed >= largeRuntime ? [largeRuntime] : []),
  ];
}
let legacyActions;
export function legacyFaceAction(id) {
  legacyActions ??= new Map(JSON.parse(readFileSync(join(root, 'catalog.json')))
    .filter(game => game.minRuntime === motionRuntime && ['tilt', 'jaw'].includes(game.faceMotion))
    .map(game => [game.id, game.faceMotion]));
  return legacyActions.get(id);
}
export const catalogRuntime = sdk => typeof sdk === 'string' && Object.hasOwn(hostRevisions, sdk) ? hostRevisions[sdk] : undefined;
export const latestPackRuntime = 7;

export function supportsRuntime({ minRuntime, packRuntime = minRuntime }, installed) {
  return Number.isSafeInteger(minRuntime) && minRuntime >= 1 && (minRuntime <= Math.min(installed, cameraRuntime) || extraMinimums(installed).includes(minRuntime)) &&
    Number.isSafeInteger(packRuntime) && packRuntime >= 1 && packRuntime <= minRuntime && (packRuntime <= latestPackRuntime || packRuntime === godotRuntime);
}

export function supportsAnyHost(listing) {
  return supportsRuntime(listing, hostRevisions['2.7+face+tilt']);
}

export function runtimeRequirements({ minRuntime, packRuntime = minRuntime }) {
  assert(Number.isSafeInteger(minRuntime) && minRuntime > 0 && minRuntime <= 2147483647);
  assert(Number.isSafeInteger(packRuntime) && packRuntime >= 1 && packRuntime <= minRuntime);
  return { minRuntime: Math.max(toymixBaseline, minRuntime), packRuntime };
}

export function validateGame(game, required = locales) {
  const { id, genre, minRuntime, bytes, sha256, copy, icon } = game;
  assert(gameId.test(id), 'Invalid id ' + id);
  assert(genres.includes(genre));
  assert.equal(rooms.has(id), genre === 'room', 'Room requires a native grant');
  const count = rooms.has(id) ? 2 : 1;
  assert.equal(game.minPlayers, count);
  assert.equal(game.maxPlayers, count);
  const { packRuntime } = runtimeRequirements(game);
  assert(Number.isSafeInteger(bytes) && bytes > 0 && bytes <= ((packRuntime >= 4 && packRuntime <= latestPackRuntime) || packRuntime === godotRuntime ? nextPackLimit : packLimit));
  assert(/^[0-9a-f]{64}$/.test(sha256));
  if (icon !== null) {
    const png = Buffer.from(icon, 'base64');
    assert(png.length <= 65536 && png.readUInt32BE(0) === 0x89504e47);
    assert(png.readUInt32BE(16) === 160 && png.readUInt32BE(20) === 160);
  }
  validateCopy(copy, required);
}

export function sources(folder, excluded = []) {
  const dir = join(root, folder);
  assert(lstatSync(dir).isDirectory());
  const files = {};
  for (const name of readdirSync(dir, { recursive: true }).sort()) {
    if (name === '.DS_Store' || excluded.includes(name)) continue;
    const path = join(dir, name);
    const stat = lstatSync(path);
    if (stat.isDirectory()) continue;
    assert(stat.isFile() && name.length <= 160 && pathPattern.test(name), 'Invalid toy asset ' + name);
    files[name] = readFileSync(path);
  }
  return files;
}

export function parses(path, bytes) {
  if (path.endsWith('.js'))
    new Script('(function(require,module,exports){\n' + bytes + '\n})', { filename: path, lineOffset: -1 });
  if (path.endsWith('.json')) JSON.parse(bytes);
}

export function pack(id, files, { large = false } = {}) {
  const { parts, bytes } = packParts(id, files, large);
  return Buffer.concat(parts, bytes);
}

function packParts(id, files, large) {
  assert(files['game.js'] && files['game.json']);
  if (files['player.json']) validatePlayer(id, files);
  if (hasGuide(files)) validateGuide(id, files);
  const paths = Object.keys(files).sort();
  assert(paths.length <= 256, 'Pack has ' + paths.length + ' files; at most 256 including SDK and host files');
  assert(new Set(paths.map((p) => p.toLowerCase())).size === paths.length, 'Pack paths must be unique without case aliases');
  const header = {
    format: 1,
    id,
    files: paths.map((path) => {
      const bytes = files[path].length;
      assert(path.length <= 160 && pathPattern.test(path) && bytes > 0, path);
      parses(path, files[path]);
      return { path, bytes };
    }),
  };
  const metadata = Buffer.from(JSON.stringify(header) + '\n');
  assert(metadata.length <= 65536);
  validatePackFiles(files, large);
  const { requiresSDK: sdk, camera } = JSON.parse(files['game.json']);
  assert(camera === undefined || (camera === true && sdk === '2.0'), 'Only an SDK 2.0 pack can declare the camera');
  const length = metadata.length + paths.reduce((sum, path) => sum + files[path].length, 0);
  const most = nextRuntime(sdk) === undefined && sdk !== '2.3' ? packLimit : large ? creatorPackLimit : nextPackLimit;
  assert(length <= most, 'The package has ' + length + ' bytes; at most ' + most + ' (' + most / 1048576 + ' MiB)');
  return { parts: [metadata, ...paths.map((p) => files[p])], bytes: length };
}

export function validatePlayer(id, files) {
  const metadata = JSON.parse(files['player.json']);
  assert.equal(metadata.version, 1, id + ' player version');
  assert(['local', 'agent', 'room'].includes(metadata.mode), id + ' player mode');
  assert(['score', 'room'].includes(metadata.result), id + ' player result');
  assert.equal(metadata.mode === 'room', metadata.result === 'room', id + ' room result authority');
  const source = typeof metadata.rules === 'string' ? JSON.parse(files[metadata.rules] || 'null') : metadata.rules;
  const drawn = metadata.rules === undefined && hasGuide(files);
  assert(drawn || (source && typeof source === 'object'), id + ' rules source');
  for (const language of drawn ? [] : locales) {
    const value = source[language];
    const rows = Array.isArray(value) ? value : value?.[metadata.rulesKey || 'rules'];
    assert(Array.isArray(rows) && rows.length >= 4 && rows.length <= 12, id + ' rules for ' + language);
    assert(rows.every((row) => typeof row === 'string' && row.trim() && row.length <= 600), id + ' nonempty rules for ' + language);
    assert(new Set(rows.map((row) => row.trim())).size === rows.length, id + ' distinct rules for ' + language);
  }
  for (const key of ['natural', 'finish', 'retry', 'resume'])
    assert(typeof metadata.round?.[key] === 'string' && metadata.round[key].trim(), id + ' round.' + key);
  assert(typeof metadata.layout?.controls === 'string' && metadata.layout.controls.trim(), id + ' control layout');
  assert(Array.isArray(metadata.layout.stage) && metadata.layout.stage.length === 2 && metadata.layout.stage.every((n) => Number.isFinite(n) && n > 0), id + ' stage');
  return metadata;
}

export function hasGuide(files) {
  if (!files['guide.json']) return false;
  const guide = JSON.parse(files['guide.json']);
  return guide?.version === 1 || Array.isArray(guide?.steps);
}

export const guideKinds = ['goal', 'do', 'yes', 'no', 'score', 'win', 'lose', 'tip'];
const guideLengths = { en: 150, es: 170, 'zh-Hans': 64, 'zh-Hant': 64, ja: 84, ko: 84 };

export function validateGuide(id, files) {
  const where = id + ' guide.json';
  assert(files['guide.json'].length <= 131072, where + ' is larger than 128 KiB');
  const guide = JSON.parse(files['guide.json']);
  assert(guide?.version === 1 && Array.isArray(guide.steps) && guide.steps.length >= 2 && guide.steps.length <= 10, where + ' needs version 1 and 2 to 10 steps');
  assert(Object.keys(guide).every((key) => ['version', 'bg', 'words', 'steps'].includes(key)), where + ': unknown field');
  const local = (value, most, name) => {
    assert(value && typeof value === 'object' && Object.keys(value).sort().join() === [...locales].sort().join(), name + ' needs exactly ' + locales.join(', '));
    for (const language of locales) {
      const text = value[language], limit = most ?? guideLengths[language];
      assert(typeof text === 'string' && text.trim() && !/[\p{Cc}]/u.test(text) && text.length <= limit, name + ' for ' + language + ': 1 to ' + limit + ' characters');
    }
  };
  for (const [key, value] of Object.entries(guide.words ?? {})) {
    assert(/^[a-z][a-zA-Z0-9_-]{0,31}$/.test(key), where + ': word key ' + key);
    local(value, 40, where + ' word ' + key);
  }
  const { paint } = require('./kit/player-guide-art.js');
  const silent = new Proxy({}, { get: (_, key) => key === 'measureText' ? (text) => ({ width: String(text).length * 8 }) : key === 'canvas' ? {} : () => silent, set: () => true });
  const art = require('./kit/art.js')(silent);
  for (const [i, step] of guide.steps.entries()) {
    const name = where + ' step ' + (i + 1);
    assert(step && Object.keys(step).every((key) => ['kind', 'text', 'bg', 'draw'].includes(key)), name + ': unknown field');
    assert(guideKinds.includes(step.kind), name + ': kind is one of ' + guideKinds.join(', '));
    local(step.text, null, name + ' text');
    assert(Array.isArray(step.draw) && step.draw.length >= 2 && step.draw.length <= 120, name + ' needs 2 to 120 drawn items');
    const own = new Proxy({}, { get: () => () => {} });
    try { paint(art, step.draw, { words: Object.fromEntries(Object.keys(guide.words ?? {}).map((key) => [key, key])), own }); }
    catch (error) { assert.fail(name + ': ' + error.message); }
    for (const [, key] of JSON.stringify(step.draw).matchAll(/"@([a-zA-Z0-9_-]+)"/g)) assert(Object.hasOwn(guide.words ?? {}, key), name + ': missing word ' + key);
  }
  return guide;
}

function withPlayer(files, layout) {
  if (files['player.json'] || !hasGuide(files)) return files;
  assert(layout !== 'webgl', 'A WebGL toy with guide.json needs its own player.json and draws the shared player');
  return { ...files, 'player.json': Buffer.from(JSON.stringify({
    version: 1, mode: 'local', result: 'score',
    round: { natural: 'The ending of the toy.', finish: 'Finish round in the shared menu.', retry: 'Play again.', resume: 'Continue the same round.' },
    layout: { stage: layout === 'table' ? [384, 704] : [360, 480], controls: 'The controls of the toy.' },
  })) };
}

function validatePackFiles(files, large = true) {
  const manifest = JSON.parse(files['game.json']);
  const sdk = manifest.requiresSDK;
  assert(sdk === undefined || typeof sdk === 'string', 'SDK version must be an exact string');
  if (sdk === '2.3') {
    assert.equal(manifest.requiresGodot, '4.6', 'A Godot pack names its engine');
    const project = files['assets/game.bin'];
    assert(manifest.sdkModules === undefined && Object.keys(files).every((path) => path.endsWith('.json') || ['game.js', 'assets/game.bin'].includes(path)), 'A Godot pack holds one project and no other scripts');
    const { AssetFacts, assetLimits, largeAssetLimits } = resourceTools(), most = (large ? largeAssetLimits : assetLimits).fileBytes;
    assert(project && (project instanceof AssetFacts || project.subarray(0, 4).toString('latin1') === 'GDPC') && project.length <= most, 'Missing Godot project, or larger than ' + most / 1048576 + ' MiB');
    assert.deepEqual(manifest.assets, [{ path: 'assets/game.bin', bytes: project.length, type: 'application/octet-stream' }], 'Asset manifest mismatch');
    return;
  }
  if (nextRuntime(sdk) === undefined) {
    assert(sdk === undefined || sdk === '1.1' || sdk === '1.2', 'Unsupported pack SDK');
    return;
  }
  assert(Array.isArray(manifest.sdkModules) && manifest.sdkModules.every((n) => typeof n === 'string' && /^[a-z0-9]+$/.test(n)), 'Invalid SDK modules');
  assert.deepEqual(manifest.sdkModules, [...new Set(manifest.sdkModules)].sort(), 'SDK modules must be sorted and unique');
  assert.deepEqual(Object.keys(files).filter((p) => p.startsWith('toyNext/')).map((p) => p.slice(8, -3)).sort(), manifest.sdkModules, 'SDK file table mismatch');
  assert(manifest.sdkModules.includes('math') && files['godot.js'] && files['play.js'] && files['game.js'], 'Missing linked SDK entry');
  assert(!files['lobby.js'] && !files['table-client.js'] && !Object.keys(files).some((path) => /^toy12\//i.test(path)), 'SDK-next supports local games without mixed SDK modules');
  if (manifest.sdkModules.includes('random')) assert(files['licenses/pcg.json'], 'Missing PCG license');
  const code = Object.entries(files).filter(([path]) => /\.(?:js|json)$/.test(path));
  assert(code.every(([,bytes]) => bytes.length <= userLimits.fileBytes) && code.reduce((sum,[,bytes]) => sum + bytes.length,0) <= packLimit, 'Linked code exceeds 1 MiB/file or 8 MiB total');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const [path, bytes] of code) {
    try { decoder.decode(bytes); } catch { assert.fail(path + ': source must be valid UTF-8'); }
  }
  const { assetManifest, assetPath, assetLimits, largeAssetLimits } = resourceTools();
  const guard = "if (wx.getExtConfigSync().sdkVersion !== '" + sdk + "') throw Error('Requires Toymix SDK " + sdk + "');";
  assert(files['game.js'].toString().startsWith("'use strict';\n" + guard), 'Missing exact SDK launch guard');
  for (const name of Object.keys(files)) {
    if (/^toynext\//i.test(name)) assert(/^toyNext\/[a-z0-9]+\.js$/.test(name), 'SDK module paths must use canonical toyNext names');
    if (/\.(?:js|json)$/.test(name)) assert(!name.startsWith('assets/'), 'Script assets are forbidden');
    else assert(assetPath.test(name), 'Binary resources must be under assets/');
  }
  assert.deepEqual(manifest.assets, assetManifest(files, large ? largeAssetLimits : assetLimits), 'Asset manifest mismatch');
}
export function unpack(data) {
  assert(Buffer.isBuffer(data) && data.length > 0 && data.length <= creatorPackLimit, 'Pack size');
  const { id, rows } = packTable(data.subarray(0, 65536), data.length), files = {};
  for (const { path, bytes, offset } of rows) {
    files[path] = data.subarray(offset, offset + bytes);
    parses(path, files[path]);
  }
  assert(files['game.js'] && files['game.json'], 'Missing pack entry');
  validatePackFiles(files);
  const sdk = JSON.parse(files['game.json']).requiresSDK;
  assert(data.length <= (nextRuntime(sdk) !== undefined || sdk === '2.3' ? creatorPackLimit : packLimit), 'Pack exceeds runtime byte budget');
  return { id, files };
}

export function packTable(head, size) {
  const end = head.subarray(0, 65536).indexOf(10);
  assert(end > 0, 'Pack header');
  const header = JSON.parse(head.subarray(0, end));
  assert(header.format === 1 && typeof header.id === 'string' && gameId.test(header.id) && Array.isArray(header.files) && header.files.length > 0, 'Invalid pack header');
  assert(header.files.length <= 256, 'Pack has ' + header.files.length + ' files; at most 256 including SDK and host files');
  const rows = [], seen = new Set();
  let offset = end + 1;
  for (const row of header.files) {
    assert(row && typeof row === 'object', 'Invalid file entry');
    const { path, bytes } = row;
    assert(typeof path === 'string' && path.length <= 160 && pathPattern.test(path) && !seen.has(path.toLowerCase()), 'Invalid or duplicate pack path');
    assert(Number.isSafeInteger(bytes) && bytes > 0 && bytes <= size - offset, 'Invalid pack file length');
    seen.add(path.toLowerCase());
    rows.push({ path, bytes, offset });
    offset += bytes;
  }
  assert.equal(offset, size, 'Pack length');
  return { id: header.id, rows };
}

export function gameAbout(files) {
  const words = files['words.json'] ?? files['text.json'];
  if (!words) {
    if (!hasGuide(files)) return undefined;
    const { steps } = JSON.parse(files['guide.json']);
    return { rules: Object.fromEntries(locales.map((lang) => [lang, steps.map((step) => step.text[lang].trim())])) };
  }
  const parsed = JSON.parse(words);
  const rules = {};
  for (const lang of locales) {
    const lines = parsed?.[lang]?.rules;
    if (!Array.isArray(lines)) continue;
    const kept = lines.flat(Infinity).filter((line) => typeof line === 'string').map((line) => line.trim()).filter(Boolean);
    if (kept.length) rules[lang] = kept;
  }
  return Object.keys(rules).length ? { rules } : undefined;
}

function cover(id) {
  const file = join(root, 'covers', id + '.png');
  assert(lstatSync(file).isFile(), 'Cover must be a local image');
  return readFileSync(file).toString('base64');
}

export function validateMusic(id, profile) {
  assert(Array.isArray(profile) && profile.length === 5, id + ' needs a music profile');
  const [bpm, key, style, harmony, phrase] = profile;
  assert(Number.isInteger(bpm) && bpm >= 60 && bpm <= 200, id + ' tempo');
  assert(Number.isInteger(key) && key >= 36 && key <= 60, id + ' key');
  assert(styles.includes(style), id + ' style');
  assert(
    [harmony, phrase].every((x) => Number.isInteger(x) && x >= 0 && x < 4),
    id + ' arrangement',
  );
}

export function validateDesign(id, profile, stages) {
  validateMusic(id, profile);
  if (rooms.has(id)) return;
  assert(
    Array.isArray(stages) &&
      stages.length === 3 &&
      stages.every((s) => typeof s === 'string' && s.trim()) &&
      new Set(stages.map((s) => s.trim())).size === 3,
    id + ' needs distinct opening, escalation and mastery steps',
  );
}

/** What a toy tells its host about its stages and its result (progress-reports.md). A toy that says nothing has to say so here. */
export function validateReport(id, report, files) {
  const where = id + ' needs an entry in reports.json, see progress-reports.md';
  assert(report && typeof report === 'object' && ['result,stages', 'content,result,stages'].includes(Object.keys(report).sort().join()), where);
  const { result, stages, content = 1 } = report;
  assert(['goal', 'none'].includes(result), where + ': result');
  assert(stages === 'endless' || (Number.isInteger(stages) && stages >= 0 && stages <= 9999), where + ': stages');
  assert(Number.isInteger(content) && content >= 1 && content <= 9999, where + ': content');
  if (!files || (result === 'none' && stages === 0)) return;
  const kit = ['game.js', 'player.js', 'player-guide.js', 'player-guide-art.js', 'round.js', 'base-round.js'];
  const code = Object.entries(files).filter(([name]) => name.endsWith('.js') && !kit.includes(name)).map(([, data]) => data.toString()).join('\n');
  const own = files['play.js'] ? '' : (files['game.js'] ?? '').toString();
  // Most toys take only the save slot from checkpoint.js. Only its campaign says something.
  const speaks = Object.entries(files).filter(([name, data]) => name.endsWith('.js') && !kit.includes(name) && /experimental\??\.progress/.test(data)
    && (name !== 'checkpoint.js' || /\bcampaign\b/.test(code.replace(data.toString(), '')))).map(([, data]) => data.toString()).join('\n')
    + (/experimental\??\.progress/.test(own) ? own : '');
  assert(result === 'none' || /\bresult\b/.test(speaks) || /\bgoal\s*[:=]\s*true\b/.test(code), id + ' never says won or lost');
  assert(stages === 0 || /\bstage\b/.test(speaks) || /\bstages\s*[:=]/.test(code), id + ' never says a cleared stage');
}

export const playerFiles = ['player.js', 'player-labels.json', 'player-guide.js', 'player-guide-art.js'];
export const phoneFiles = ['credits.js', 'lobby.js', 'lobby.json', 'table-client.js', 'round-recap.js', 'round-recap.json', 'round-recap-view.js'];
export const serverFiles = ['banter.js', 'banter.json', 'table-core.js'];
export const roundsFile = 'rounds.js';

export function soloFolder({ id, sdk, example }) {
  assert(gameId.test(id));
  if (!example) return 'solo/' + id;
  assert(example === true && (sdk === '1.2' || nextRuntime(sdk)), 'Unknown example SDK for ' + id);
  return (sdk === '1.2' ? 'examples/' : 'examples-next/') + id;
}

function linkParts(files, id) {
  const names = new Set();
  const add = (file) => {
    if (names.has(file)) return;
    names.add(file);
    if (!file.endsWith('.js')) return;
    const body = readFileSync(join(root, 'parts', file), 'utf8');
    for (const [, , name] of body.matchAll(/require\((['"])\.\/([a-z-]+(?:\.json)?)\1\)/g)) add(name.endsWith('.json') ? name : name + '.js');
  };
  for (const [name, data] of Object.entries(files)) {
    if (!name.endsWith('.js') || !data.includes('../../parts/')) continue;
    const linked = data.toString().replace(/require\((['"])\.\.\/\.\.\/parts\/([a-z-]+(?:\.json)?)\1\)/g, (_, quote, file) => {
      add(file.endsWith('.json') ? file : file + '.js');
      return 'require(' + quote + './' + file + quote + ')';
    });
    assert(!linked.includes('../../parts/'), 'Unresolved shared part in ' + id + '/' + name);
    files[name] = Buffer.from(linked);
  }
  for (const file of names) {
    if (file === 'vision.js') names.add('licenses/vision.json');
    else if (file === 'lingo.js') names.add('licenses/lingo.json');
    else if (/^vision-[a-z-]+\.json$/.test(file)) names.add('assets/' + file.replace(/json$/, 'bin'));
    else if (file === 'piano.js')
      for (const note of readdirSync(join(root, 'parts/assets')).filter((name) => /^piano-\d+\.mp3$/.test(name)).sort()) names.add('assets/' + note);
    assert(!Object.hasOwn(files, file), 'Duplicate shared part ' + file + ' in ' + id);
    files[file] = readFileSync(join(root, 'parts', file));
  }
}

function soloSources({ id, agent, sdk, example }) {
  const files = sources(soloFolder({ id, sdk, example }), example ? ['README.md', 'toymix.json'] : []);
  const folder = agent || id === 'tarot-reading' ? 'strategy' : 'progress';
  const prefix = '../../' + folder + '/';
  const modules = new Set();
  for (const [name, data] of Object.entries(files)) {
    if (!name.endsWith('.js') || !data.includes(prefix)) continue;
    const linked = data.toString().replace(/require\((['"])\.\.\/\.\.\/(?:strategy|progress)\/([a-z-]+(?:\.json)?)\1\)/g, (_, quote, file) => {
      modules.add(file.endsWith('.json') ? file : file + '.js');
      return 'require(' + quote + './' + file + quote + ')';
    });
    assert(!linked.includes(prefix), 'Unresolved ' + folder + ' module in ' + id + '/' + name);
    files[name] = Buffer.from(linked);
  }
  if ((agent && modules.has('oracle.js')) || id === 'tarot-reading') {
    for (let i = 0; i < 3; i++) modules.add('arcana-' + i + '.webp');
  }
  if (folder === 'progress' && modules.size) modules.add('checkpoint.js');
  for (const file of modules) {
    assert(!Object.hasOwn(files, file), 'Duplicate ' + folder + ' module ' + file);
    files[file] = readFileSync(join(root, folder, file));
  }
  linkParts(files, id);
  return files;
}

function missesVoices(files) {
  return !!files['voice.json'] && Object.values(JSON.parse(files['voice.json']).clips).some(([n]) => !Object.hasOwn(files, `assets/voice-${n}.bin`));
}

function shelves() {
  const shared = sources('kit');
  const audio = Object.fromEntries(
    ['music.js', 'tracks.js', 'synth.js', 'voices.js', 'songbook.json', 'scores.json'].map((name) => [name, shared[name]]),
  );
  const player = Object.fromEntries([...playerFiles, 'art.js'].map((name) => [name, shared[name]]));
  const seated = sources('agent');
  assert.deepEqual(Object.keys(seated), [...phoneFiles, ...serverFiles, roundsFile].sort(), 'mini-games/agent files');
  const agent = Object.fromEntries(phoneFiles.map((name) => [name, seated[name]]));
  const legacy = Object.fromEntries(['kit-game.js', 'table-game.js', 'webgl-screen.js']
    .map((name) => [name, readFileSync(join(root, 'legacy', name))]));
  return { shared, audio, player, table: sources('table'), webgl: sources('webgl'), agent, rounds: seated[roundsFile], legacy };
}

function assemble(id, layout, own, { shared, audio, player, table, webgl, agent, legacy }, seated = false, { currentHost = false } = {}) {
  own = withPlayer(own, layout);
  const migrated = !!own['player.json'];
  if (layout === 'webgl') {
    const base = { ...audio, ...webgl, ...(migrated ? player : { 'screen.js': legacy['webgl-screen.js'] }) };
    assert(
      own['game.js'] && own['game.json'] && !Object.keys(own).some((key) => Object.hasOwn(base, key)),
      id + ' needs its own game.js and game.json without replacing shared files',
    );
    return { ...base, ...own };
  }
  const kit = migrated ? shared : Object.fromEntries(Object.entries(shared).filter(([name]) => !playerFiles.includes(name)));
  const base = { ...kit, ...(layout === 'table' ? table : {}), ...(seated ? agent : {}) };
  if (!migrated && !currentHost) base['game.js'] = legacy[layout === 'table' ? 'table-game.js' : 'kit-game.js'];
  assert(
    own['play.js'] && !Object.keys(own).some((key) => Object.hasOwn(base, key)),
    id + ' needs play.js and must not replace shared files',
  );
  return { ...base, ...own };
}

export const creatorProfiles = Object.freeze({ '1.3': 4, '1.4': 5, '1.5': 6, '2.0': 7, '2.3': godotRuntime });
export const isGodot = (listing) => (listing.packRuntime ?? listing.minRuntime) === godotRuntime;

export function inspectGodot(bytes) {
  const bad = (why) => 'game.pck: ' + why;
  assert(bytes.length > 112 && bytes.subarray(0, 4).toString('latin1') === 'GDPC', bad('this is not a Godot pack. Use Export PCK/ZIP and choose .pck'));
  const [format, major, minor, patch, flags] = [4, 8, 12, 16, 20].map((at) => bytes.readUInt32LE(at));
  const engine = [major, minor, patch].join('.');
  assert(major === 4 && minor === 6, bad('it was exported with Godot ' + engine + '. Use Godot 4.6'));
  assert(format === 3, bad('unknown pack format ' + format));
  assert((flags & 1) === 0, bad('encrypted packs are not supported'));
  assert((flags & 4) === 0, bad('export one single .pck file'));
  const number = (at) => {
    const value = bytes.readBigUInt64LE(at);
    assert(value <= BigInt(bytes.length), bad('the file is damaged'));
    return Number(value);
  };
  const base = flags & 2 ? number(24) : 0;
  let at = number(32);
  const u32 = () => {
    assert(at + 4 <= bytes.length, bad('the file is damaged'));
    at += 4;
    return bytes.readUInt32LE(at - 4);
  };
  const count = u32(), names = new Set();
  assert(count > 0 && count <= 4096, bad('it holds ' + count + ' files; at most 4096'));
  for (let i = 0; i < count; i++) {
    const length = u32();
    assert(length > 0 && length <= 1024 && at + length + 36 <= bytes.length, bad('the file is damaged'));
    const name = bytes.subarray(at, at + length).toString('utf8').replace(/\0+$/, '').replace(/^res:\/\//, '');
    const start = base + number(at + length), size = number(at + length + 8), kind = bytes.readUInt32LE(at + length + 32);
    at += length + 36;
    assert(name && !/[\p{Cc}\\]|^\/|(?:^|\/)\.\.(?:\/|$)/u.test(name) && !names.has(name), bad('invalid file name'));
    assert(kind === 0 && start + size <= bytes.length, bad(name + ' is encrypted or damaged'));
    assert(!/\.(?:gdextension|wasm|so|dll|dylib|a|framework|jar|aar|exe)$/i.test(name), bad('native code and extensions are not supported: ' + name));
    names.add(name);
  }
  assert(names.has('project.binary'), bad('the project settings are missing. Export the whole project, not a patch'));
  return { engine, files: count };
}

function godotPack(project) {
  return {
    'game.js': Buffer.from("'use strict';\n"),
    'game.json': Buffer.from(JSON.stringify({ requiresSDK: '2.3', requiresGodot: '4.6', assets: [{ path: 'assets/game.bin', bytes: project.length, type: 'application/octet-stream' }] })),
    'assets/game.bin': project,
  };
}

function buildGodotProject({ id, layout, files = {}, assets, music, minRuntime }) {
  assert(minRuntime === godotRuntime && layout === undefined && music === undefined, 'A Godot toy uses SDK 2.3 with runtime 10 and has no layout or music field');
  assert(Object.keys(files).length === 0 && assets && Object.keys(assets).join() === 'assets/game.bin', 'A Godot toy is one exported game.pck, without sources');
  const { 'assets/game.bin': project } = resourceTools().decodeAssets(assets);
  if (Buffer.isBuffer(project)) inspectGodot(project);
  return finished({ id, layout: 'webgl', sdk: '2.3', minRuntime }, godotPack(project), resourceTools().needsLargeHost(assets), []);
}

export function godotGuide(id, folder = join(root, 'godot', id)) {
  if (!existsSync(join(folder, 'guide.json'))) return;
  const guide = readFileSync(join(folder, 'guide.json')), again = id + ' has old guide pages: run node scripts/mini-games/guide-godot.mjs ' + id;
  validateGuide(id, { 'guide.json': guide });
  for (const name of ['guide.gd', 'pages.json']) assert(existsSync(join(folder, 'toymix', name)), again);
  assert(readFileSync(join(folder, 'toymix/guide.gd')).equals(readFileSync(join(root, 'godot/kit/guide.gd'))), again);
  assert.equal(JSON.parse(readFileSync(join(folder, 'toymix/pages.json'))).source, sha(guide), again);
}

function godotFiles(id) {
  const folder = join(root, 'godot', id);
  godotGuide(id, folder);
  const project = readFileSync(join(root, 'godot/packs', id + '.bin'));
  assert.equal(JSON.parse(readFileSync(join(root, 'godot/packs', id + '.json'))).source, godotSource(folder), id + ' changed after its export: run node mini-games/godot/pack.mjs ' + id);
  return { ...godotPack(project), 'words.json': readFileSync(join(folder, 'words.json')) };
}

export function godotSource(folder) {
  const hash = createHash('sha256');
  for (const name of readdirSync(folder, { recursive: true }).sort()) {
    if (/^(?:\.godot|tests|tools)(?:\/|$)|(?:^|\/)\.DS_Store$|\.(?:import|uid)$|^assets\/[^/]*_texture\.png$|^(?:README\.md|words\.json|guide\.json|\.gitignore)$/.test(name) || lstatSync(join(folder, name)).isDirectory()) continue;
    hash.update(name + '\0' + sha(readFileSync(join(folder, name))) + '\n');
  }
  return hash.digest('hex');
}

export function buildCatalog() {
  const catalog = JSON.parse(readFileSync(join(root, 'catalog.json')));
  const kit = shelves();
  const progression = JSON.parse(readFileSync(join(root, 'progression.json')));
  const reports = JSON.parse(readFileSync(join(root, 'reports.json')));
  const tags = JSON.parse(readFileSync(join(root, 'tags.json')));
  const scores = JSON.parse(kit.shared['scores.json']);
  const { themes } = JSON.parse(kit.shared['songbook.json']);
  const instruments = JSON.parse(readFileSync(join(root, 'instruments.json')));
  assert.deepEqual(Object.keys(kit.table), ['game.js']);
  assert.deepEqual(Object.keys(kit.agent), phoneFiles);
  const packs = new Map();
  const layouts = {};
  const agents = {};
  const betting = {};
  const llm = {};
  const held = {};
  const voiceless = {};
  const abouts = {};
  const ids = new Set();
  const reviewRuntimes = {};
  const games = catalog.map(({ id, genre, copy, minRuntime = toymixBaseline, reviewRuntime, sdk, layout = 'arcade', music, agent, rounds: deals, betting: bets, llm: asksModel, held: hold, example, godot, godotTilt, camera, tracking, faceMotion, phoneTilt, holdScore }) => {
    assert(
      layout === 'arcade' || (!rooms.has(id) && ['table', 'webgl'].includes(layout)),
      'Unknown or unsupported layout for ' + id,
    );
    assert(agent === undefined || (agent === true && !rooms.has(id)), 'agent is true on a solo title or absent for ' + id);
    if (agent) agents[id] = true;
    assert(bets === undefined || (bets === true && agent === true), 'betting is true on an agent title or absent for ' + id);
    if (bets) betting[id] = true;
    assert(deals === undefined || (deals === true && agent === true), 'rounds is true on an agent title or absent for ' + id);
    assert(asksModel === undefined || (asksModel === true && !agent && !rooms.has(id) && !godot), 'llm is true on a solo title or absent for ' + id);
    if (asksModel) llm[id] = true;
    assert(hold === undefined || hold === true, 'held is true or absent for ' + id);
    if (hold) held[id] = true;
    assert(gameId.test(id) && !id.startsWith('u-') && !ids.has(id), 'Invalid or duplicate id ' + id);
    if (example !== undefined) assert(example === true && !agent && !rooms.has(id) && layout !== 'webgl' && reviewRuntime === undefined, 'Invalid SDK game ' + id);
    ids.add(id);
    if (godot !== undefined) assert(godot === true && minRuntime === godotRuntime && !agent && !rooms.has(id) && !sdk && !music && !example && reviewRuntime === undefined, 'Invalid Godot game ' + id);
    if (godotTilt !== undefined) assert(godotTilt === true && godot && layout === 'webgl' && !camera && !tracking && !faceMotion && !phoneTilt, 'Optional tilt requires a solo Godot toy: ' + id);
    validateDesign(id, godot ? defaultMusic : music ?? scores[id], progression[id]);
    const track = music && Buffer.from(JSON.stringify({ [id]: music }));
    const gameKit = track ? { ...kit, shared: { ...kit.shared, 'scores.json': track }, audio: { ...kit.audio, 'scores.json': track } } : kit;
    const roomFiles = rooms.has(id) ? sources('room') : null;
    if (roomFiles?.['player-' + id + '.json']) roomFiles['player.json'] = roomFiles['player-' + id + '.json'];
    if (roomFiles?.['guide-' + id + '.json']) {
      roomFiles['guide.json'] = roomFiles['guide-' + id + '.json'];
      for (const room of rooms) delete roomFiles['guide-' + room + '.json'];
    }
    const own = godot ? godotFiles(id) : roomFiles || (layout === 'webgl' ? sources(id) : soloSources({ id, agent, sdk, example }));
    if (!godot && missesVoices(own)) held[id] = voiceless[id] = true;
    const files = godot ? own : rooms.has(id)
      ? { ...gameKit.audio, ...(roomFiles['player.json'] ? gameKit.player : {}), ...roomFiles }
      : assemble(id, layout, own, gameKit, agent === true, { currentHost: !!nextRuntime(sdk) || (layout === 'arcade' && !!own['checkpoint.js']) });
    if (deals) files['round-recap.js'] = kit.rounds;
    if (holdScore !== undefined) {
      assert(!agent && !hold && !godot && !rooms.has(id) && ['arcade', 'webgl'].includes(layout) && /^#[a-f0-9]{6}$/i.test(holdScore), 'Invalid score color for ' + id);
      assert(!files['base-round.js'] && !files['round-labels.json'] && !files['webgl-result.js'], 'Reserved score file in ' + id);
      if (layout === 'webgl') {
        assert(!own['art.js'], 'Reserved art file in ' + id);
        files['screen.js'] = kit.webgl['screen.js'];
        files['art.js'] = kit.shared['art.js'];
        files['webgl-result.js'] = readFileSync(join(root, 'arcade/webgl-result.js'));
      } else {
        files['base-round.js'] = files['round.js'];
        files['round.js'] = readFileSync(join(root, 'arcade/round.js'));
      }
      const labels = JSON.parse(readFileSync(join(root, 'arcade/round-labels.json')));
      files['round-labels.json'] = Buffer.from(JSON.stringify({ ...labels, accent: holdScore }));
    }
    if (!rooms.has(id)) validateReport(id, reports[id], godot ? undefined : files);
    const packRuntime = godot ? godotRuntime : sdk === undefined ? 1 : sdk === '1.1' ? 2 : sdk === '1.2' ? 3 : nextRuntime(sdk);
    assert(packRuntime && minRuntime >= toymixBaseline && minRuntime !== largeRuntime && supportsAnyHost({ minRuntime, packRuntime }), 'Invalid runtime for ' + id);
    if (phoneTilt !== undefined || minRuntime === tiltRuntime) assert(phoneTilt === true && minRuntime === tiltRuntime &&
      sdk === '2.0' && !camera && !faceMotion && !agent && !rooms.has(id) && !example && !godot && layout === 'arcade', 'Invalid tilt toy ' + id);
    if (faceMotion !== undefined || minRuntime === motionRuntime || minRuntime === faceRuntime)
      assert(['tilt', 'jaw'].includes(faceMotion) && sdk === '2.0' && [motionRuntime, faceRuntime].includes(minRuntime) &&
        !camera && !phoneTilt && !agent && !rooms.has(id) && !example && !godot && ['arcade', 'table'].includes(layout), 'Invalid motion toy ' + id);
    if (tracking !== undefined || minRuntime === trackingRuntime) assert(['body', 'hand'].includes(tracking) && minRuntime === trackingRuntime &&
      camera === true, 'Invalid tracking toy ' + id);
    if (camera !== undefined) assert(camera === true && sdk === '2.0' && [cameraRuntime, trackingRuntime].includes(minRuntime) && !agent && !rooms.has(id) && !example, 'Invalid camera game ' + id);
    if (id === 'tarot-reading') assert(minRuntime === 8 && packRuntime === 1 && !agent, 'Tarot reading requires host 2.1');
    assert(packRuntime === 1 || (!agent && !rooms.has(id)), 'A table or room must use the original bridge');
    if (reviewRuntime !== undefined) {
      assert(reviewRuntime === packRuntime && reviewRuntime <= 2 && minRuntime === toymixBaseline, 'Invalid review compatibility for ' + id);
      reviewRuntimes[id] = reviewRuntime;
    }
    const theme = godot ? undefined : Object.hasOwn(themes, id) ? themes[id] : undefined;
    if (theme) {
      const parts = instruments.bands[theme[0]];
      assert(Array.isArray(parts), id + ' needs a known ensemble');
      const samples = Object.fromEntries(parts.map((kind) => {
        const recordings = instruments.samples[kind];
        assert(recordings?.length, id + ' needs samples for ' + kind);
        return [kind, recordings];
      }));
      files['songbook.json'] = Buffer.from(JSON.stringify({ themes: { [id]: theme }, samples }));
    } else if (!godot) {
      files['songbook.json'] = Buffer.from('{"themes":{}}');
    }
    // The host reads the camera from the verified pack. A game cannot declare it in its own folder.
    assert(!Object.hasOwn(JSON.parse(files['game.json']), 'camera'), 'Declare the camera in catalog.json for ' + id);
    assert(!Object.hasOwn(JSON.parse(files['game.json']), 'faceMotion'), 'Declare face motion in catalog.json for ' + id);
    assert(!Object.hasOwn(JSON.parse(files['game.json']), 'godotTilt'), 'Declare optional Godot tilt in catalog.json for ' + id);
    assert(!Object.hasOwn(JSON.parse(files['game.json']), 'phoneTilt'), 'Declare phone tilt in catalog.json for ' + id);
    assert(!Object.hasOwn(JSON.parse(files['game.json']), 'tracking'), 'Declare tracking in catalog.json for ' + id);
    assert(!Object.hasOwn(JSON.parse(files['game.json']), 'llm'), 'Declare llm in catalog.json for ' + id);
    if (tracking) files['game.json'] = Buffer.from(JSON.stringify({ ...JSON.parse(files['game.json']), tracking }));
    if (godotTilt) files['game.json'] = Buffer.from(JSON.stringify({ ...JSON.parse(files['game.json']), godotTilt }));
    if (phoneTilt) files['game.json'] = Buffer.from(JSON.stringify({ ...JSON.parse(files['game.json']), phoneTilt }));
    if (faceMotion) files['game.json'] = Buffer.from(JSON.stringify({ ...JSON.parse(files['game.json']), faceMotion }));
    if (camera) files['game.json'] = Buffer.from(JSON.stringify({ ...JSON.parse(files['game.json']), camera }));
    if (!godot) linkSDK(files, { sdk, minRuntime: packRuntime, layout, id });
    const about = gameAbout(files);
    if (about) abouts[id] = about;
    const data = pack(id, files);
    const sha256 = sha(data);
    packs.set(sha256, data);
    const players = rooms.has(id) ? 2 : 1;
    layouts[id] = layout;
    const game = {
      id,
      genre,
      minPlayers: players,
      maxPlayers: players,
      minRuntime,
      packRuntime,
      ...(minRuntime === faceRuntime && { faceMotion }),
      ...(phoneTilt && { phoneTilt }),
      copy,
      sha256,
      bytes: data.length,
      icon: cover(id),
    };
    validateGame(game);
    return game;
  });
  // This is the full server inventory. Each delivery path limits its own selection.
  return { games, packs, layouts, agents, betting, llm, held, voiceless, abouts, reports, tags, reviewRuntimes };
}

// A server import may include rooms and agent tables. Bind the compact set
// of catalog positions to these exact bytes in both CI and the release image.
export function loadedGameDigest(build, slots, commit) {
  assert.match(commit, /^[0-9a-f]{40}$/);
  assert(Array.isArray(slots) && slots.length > 0 && slots.length === new Set(slots).size, 'Missing or duplicate Web loads');
  return sha(JSON.stringify([commit, ...slots.map(i => {
    const game = build.games[i];
    assert(Number.isSafeInteger(i) && game && !build.held[game.id], 'Unknown or held Web load');
    return [game.id, game.sha256, game.bytes];
  })]));
}

export function importSelection(build, ids) {
  assert(ids.length && ids.length <= 50 && new Set(ids).size === ids.length, 'Supply 1–50 distinct game IDs');
  const games = ids.map(id => {
    assert(gameId.test(id) && !id.startsWith('u-'), 'Expected a first-party game ID');
    const order = build.games.findIndex(item => item.id === id);
    const game = build.games[order];
    assert(!build.voiceless?.[id], `Voices of ${id} are missing. Run node scripts/fetch-game-voices.mjs`);
    assert(game && !build.held[id] && !build.agents[id] && !build.betting[id] && game.genre !== 'room'
      && supportsAnyHost(game), `Missing, held or unsupported solo game: ${id}`);
    return { game, order, layout: build.layouts[id], review: build.reviewRuntimes?.[id], about: build.abouts[id] };
  });
  return { digest: sha(JSON.stringify(games)), packs: games.map(({ game: { id, sha256, bytes } }) => ({ id, sha256, bytes })) };
}

export function buildReviewCatalog() {
  const catalog = buildCatalog();
  const games = catalog.games.filter(game => Object.hasOwn(catalog.reviewRuntimes, game.id))
    .map(({ packRuntime, ...game }) => ({ ...game, minRuntime: packRuntime }));
  return { ...catalog, games };
}

export const userLimits = { files: 96, fileBytes: 1024 * 1024, totalBytes: 4 * 1024 * 1024 };
export const projectJSONLimit = 92 * 1024 * 1024;
export const localProjectJSONLimit = 200 * 1024 * 1024;
export const userSaveBodyBytes = 6 * userLimits.totalBytes + 64 * 1024;
const unsupportedURL = /\b(?:ftp|file):\/\/|["'`]\/\/[a-z0-9]/i;
const defaultMusic = [112, 48, 'pop', 0, 1];

function authoredSources(files, strictEncoding = false) {
  assert(files && typeof files === 'object' && !Array.isArray(files), 'files');
  const names = Object.keys(files);
  assert(names.length >= 1 && names.length <= userLimits.files, 'Send 1 to ' + userLimits.files + ' files');
  const own = {};
  let total = 0;
  for (const name of names) {
    const text = files[name];
    assert(
      name.length <= 80 && /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:js|json)$/.test(name),
      name + ': use lowercase names that end in .js or .json',
    );
    assert(typeof text === 'string' && text.trim(), name + ' is empty');
    if (strictEncoding) assert(text.isWellFormed(), name + ': source contains an unpaired UTF-16 surrogate');
    assert(!text.includes('\0'), name + ' is not text');
    const bytes = Buffer.from(text.replace(/^﻿/, ''));
    assert(bytes.length <= userLimits.fileBytes, name + ' is larger than ' + userLimits.fileBytes + ' bytes');
    total += bytes.length;
    const link = unsupportedURL.exec(text);
    assert(!link, name + ': unsupported URL (found "' + (link?.[0] ?? '') + '")');
    try {
      parses(name, bytes);
    } catch (error) {
      const message = String(error?.message ?? error);
      const line = name.endsWith('.js') ? error.stack?.match(/^[^:\n]+:(\d+)/)?.[1] : message.match(/\bline (\d+)/)?.[1];
      const lines = text.split('\n').length;
      assert.fail(name + ':' + Math.min(Number(line) || lines, lines) + ' does not parse: ' + message.slice(0, 300));
    }
    own[name] = bytes;
  }
  if (own['game.json']) {
    const config = JSON.parse(own['game.json']);
    assert(config?.camera === undefined && config?.godotTilt === undefined && config?.phoneTilt === undefined && config?.faceMotion === undefined && config?.tracking === undefined,
      'game.json: camera and motion inputs are for first-party toys only');
    assert(config?.llm === undefined, 'game.json: llm is for first-party toys only');
  }
  assert(total <= userLimits.totalBytes, 'The files are larger than ' + userLimits.totalBytes + ' bytes together');
  return own;
}

export function buildSDKPreview({ id, layout, files, assets, music, sdk, minRuntime }) {
  assert(typeof id === 'string' && gameId.test(id) && !rooms.has(id) && !id.startsWith('u-'), 'Invalid preview id');
  if (sdk === '2.3') return buildGodotProject({ id, layout, files, assets, music, minRuntime });
  return buildSDKProject({ id, layout, files, assets, music, sdk, minRuntime });
}

export function checkPublishedSize(bytes, limit = creatorPackLimit) {
  assert(bytes <= limit, 'A published toy package is limited to ' + limit / 1048576 + ' MiB (' + limit + ' bytes). This one has ' + bytes + ' bytes');
}

export function buildSDKUserGame({ assets = {}, ...rest }, limit = creatorPackLimit) {
  const { AssetFacts } = resourceTools();
  const input = { ...rest, assets: Object.fromEntries(Object.entries(assets).map(([path, body]) => [path, typeof body === 'string' ? body : new AssetFacts(body)])) };
  assert(/^u-[0-9a-f]{20}$/.test(input.id), 'Invalid creator toy id');
  assert(input.sdk === '2.3' || nextRuntime(input.sdk) !== undefined, 'Creator publication requires SDK 1.3 or newer');
  const built = input.sdk === '2.3' ? buildGodotProject(input) : buildSDKProject(input);
  checkPublishedSize(built.bytes, limit);
  return built;
}

const noCredentials = (bytes) => assert(!holdsCredential(bytes), 'OAuth credentials are forbidden in a toy package');
export function holdsCredential(bytes) {
  for (let at = bytes.indexOf('tmx_'); at >= 0; at = bytes.indexOf('tmx_', at + 4))
    if (/^tmx_[ar]_[A-Za-z0-9_-]{43}$/.test(bytes.toString('latin1', at, at + 49))) return true;
  return false;
}

export function checkAsset(path, bytes, sdk) {
  resourceTools().validateAsset(path, bytes);
  if (sdk === '2.3') inspectGodot(bytes);
  noCredentials(bytes);
}

function finished(result, files, large, ownPaths) {
  const { parts, bytes } = packParts(result.id, files, large), paths = Object.keys(files).sort(), whole = parts.every(Buffer.isBuffer);
  const rows = paths.map((path) => {
    const data = files[path];
    if (Buffer.isBuffer(data)) noCredentials(data);
    return { path, bytes: data.length, sha256: Buffer.isBuffer(data) ? sha(data) : data.sha256, own: ownPaths.includes(path) };
  });
  const built = { ...result, large, bytes, files: rows };
  if (!whole) return { ...built, parts: parts.map((data, i) => Buffer.isBuffer(data) ? data : { path: paths[i - 1], bytes: data.length, sha256: data.sha256 }) };
  const data = Buffer.concat(parts, bytes);
  return { ...built, data, sha256: sha(data) };
}

function buildSDKProject({ id, layout = 'arcade', files, assets = {}, music = defaultMusic, sdk, minRuntime }) {
  const next = nextRuntime(sdk) !== undefined;
  assert((sdk === '1.2' && minRuntime === 3) || (next && minRuntime === nextRuntime(sdk)), 'Preview requires an exact SDK/runtime profile (SDK 1.2 needs runtime 3)');
  assert(next || Object.keys(assets).length === 0, 'Binary assets need runtime 4 or newer');
  assert(layout === 'arcade' || layout === 'table', 'Use arcade or a local table');
  const own = authoredSources(files, next);
  if (own['player.json']) assert(JSON.parse(own['player.json']).mode === 'local', 'Preview local toys only');
  validateMusic(id, music);
  const shared = sources('kit');
  shared['scores.json'] = Buffer.from(JSON.stringify({ [id]: music }));
  const host = layout === 'table' ? 'table-game.js' : 'kit-game.js';
  const kit = {
    shared,
    table: layout === 'table' ? sources('table') : {},
    legacy: { [host]: readFileSync(join(root, 'legacy', host)) },
  };
  const all = assemble(id, layout, own, kit, false, { currentHost: next });
  const large = next && resourceTools().needsLargeHost(assets);
  if (next) {
    const binary = resourceTools().decodeAssets(assets);
    for (const name of Object.keys(binary)) assert(!Object.hasOwn(all, name), 'Duplicate asset ' + name);
    Object.assign(all, binary);
  }
  linkSDK(all, { sdk, minRuntime, layout, id, large });
  return finished({ id, layout, sdk, minRuntime }, all, large, Object.keys(own));
}

export function buildUserGame({ id, layout = 'arcade', files, music = defaultMusic, images = {} }) {
  assert(/^u-[0-9a-f]{20}$/.test(id), 'Invalid id');
  assert(['arcade', 'webgl', 'table'].includes(layout), 'layout is arcade, webgl or table');
  const own = authoredSources(files);
  if (layout === 'table' && own['player.json']) assert(JSON.parse(own['player.json']).mode === 'local', 'Only local tables can be published');
  if (own['game.json']) {
    const metadata = JSON.parse(own['game.json']);
    assert(metadata && typeof metadata === 'object' && !Array.isArray(metadata), 'Legacy game.json must be an object');
    assert(!Object.hasOwn(metadata, 'requiresSDK') && !Object.hasOwn(metadata, 'sdkModules'), 'Legacy toys cannot declare SDK versions or modules');
  }
  for (const name of Object.keys(own)) assert(!/^(?:godot\.js$|toy12\/|toynext\/|licenses\/pcg\.json$)/i.test(name), 'Legacy toys cannot include reserved SDK files: ' + name);
  for (const [name, source] of Object.entries(own)) {
    if (name.endsWith('.js')) {
      assert(!/\brequire\s*\(\s*['"]\.\.\/\.\.\/sdk\/1\.2\//.test(source), 'SDK 1.2 needs a runtime 3 Web preview');
      assert(!source.includes('../../sdk/'), 'Versioned SDKs require the isolated preview authoring path');
    }
  }
  validateMusic('The game', music);
  const kit = shelves();
  const scores = { ...JSON.parse(kit.shared['scores.json']), [id]: music };
  const tune = Buffer.from(JSON.stringify(scores));
  kit.shared['scores.json'] = kit.audio['scores.json'] = tune;
  const all = assemble('The game', layout, own, kit, false, { currentHost: layout === 'arcade' && !!own['checkpoint.js'] });
  if (Object.keys(images).length) {
    // Legacy image names are case-sensitive (e.g. night/deskTall.webp).
    // Use lowercase aliases only for binary decoding and resource limits.
    const inherited = {}, paths = new Map();
    for (const [name, body] of Object.entries(images)) {
      const path = 'assets/' + name.toLowerCase();
      assert(/^(?:[\w-]+\/)*[\w-]+\.webp$/.test(name) && !Object.hasOwn(all, name) && !paths.has(path), 'Invalid inherited WebP path');
      inherited[path] = body;
      paths.set(path, name);
    }
    for (const [path, bytes] of Object.entries(resourceTools().decodeAssets(inherited))) all[paths.get(path)] = bytes;
  }
  const data = pack(id, all);
  return {
    data,
    sha256: sha(data),
    files: Object.keys(all)
      .sort()
      .map((path) => ({ path, bytes: all[path].length, sha256: sha(all[path]), own: Object.hasOwn(own, path) })),
  };
}

export function importedSDK(files) {
  const sdk = /\brequire\(\s*['"]\.\.\/\.\.\/sdk\/([^/'"]+)\/godot['"]\s*\)/.exec(files?.['play.js'] ?? '')?.[1];
  return nextRuntime(sdk) === undefined ? undefined : sdk;
}

export function restoreUserProject(data, ownPaths) {
  const { files } = unpack(data), { assetPaths, ...project } = restoreUserSource(files, ownPaths);
  return { ...project, assets: Object.fromEntries(assetPaths.map((path) => [path, files[path].toString('base64')])) };
}

export function restoreUserSource(files, ownPaths) {
  assert(ownPaths.length > 0 && ownPaths.every((path) => files[path]), 'This version has no editable source');
  const source = Object.fromEntries(ownPaths.map((path) => [path, files[path].toString('utf8')]));
  const { requiresSDK: sdk, assets = [] } = JSON.parse(files['game.json']);
  if (sdk === undefined) {
    return { files: source, assetPaths: Object.keys(files).filter((path) => path.endsWith('.webp')) };
  }
  const minRuntime = nextRuntime(sdk);
  assert(minRuntime !== undefined && source['play.js'], 'This version has no editable source');
  const linked = /^((?:\s*['"]use strict['"]\s*;)?\s*const\s*\{[^{};]+\}\s*=\s*require\(\s*(['"]))\.\/godot(\2\s*\)\s*;)/;
  assert(linked.test(source['play.js']), 'This version has no editable source');
  source['play.js'] = source['play.js'].replace(linked, (_, before, quote, after) => before + '../../sdk/' + sdk + '/godot' + after);
  return { sdk, minRuntime, files: source, assetPaths: assets.map(({ path }) => path) };
}

export function creatorSource(data, layout) {
  const { id, files } = unpack(data);
  assert(!id.startsWith('u-') && gameId.test(id) && !rooms.has(id), 'An official local toy is required');
  const manifest = JSON.parse(files['game.json']);
  const sdk = manifest.requiresSDK;
  const shared = new Set(['music.js', 'tracks.js', 'synth.js', 'voices.js', 'scores.json', 'songbook.json']);
  if (layout === 'webgl') shared.add('screen.js');
  else for (const name of ['game.js', 'game.json', 'art.js', 'labels.json', 'rhythm.js', 'round.js', 'base-round.js', 'round-labels.json']) shared.add(name);
  if (files['player.json']) for (const name of [...playerFiles, 'art.js']) shared.add(name);
  const own = Object.keys(files).filter(name => !shared.has(name) && !/^(godot\.js$|toy12\/|toyNext\/|licenses\/pcg\.json$|assets\/)/.test(name) && /\.(js|json)$/.test(name));
  const music = JSON.parse(files['scores.json'])[id];
  validateMusic(id, music);
  if (sdk === '1.1' || sdk === '1.2') {
    const source = Object.fromEntries(own.map(name => [name, files[name].toString('utf8')]));
    assert(source['play.js'].includes("require('./godot')"), 'Missing linked entry');
    source['play.js'] = source['play.js'].replace("require('./godot')", "require('../../sdk/1.3/godot')");
    return { sdk: '1.3', files: source, assets: {}, music };
  }
  const restored = restoreUserProject(data, own);
  return { ...restored, music };
}

export function manifest(data, ownPaths = []) {
  const { files } = unpack(data);
  return Object.keys(files)
    .sort()
    .map((path) => ({ path, bytes: files[path].length, sha256: sha(files[path]), own: ownPaths.includes(path) }));
}
