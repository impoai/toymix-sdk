import assert from 'node:assert/strict';
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { TextDecoder } from 'node:util';
import { buildSDKPreview, creatorPackLimit, creatorProfiles, inspectGodot, validateCopy, locales, unpack, userLimits, localProjectJSONLimit as projectJSONLimit, gameId } from '../../../mini-games/build.mjs';
import { decodeAssets, assetPath, largeAssetLimits as assetLimits, validateAsset } from './resources.mjs';
import { resolveSDK } from './resolve.mjs';
import { decodePoster, folderPoster, posterFile, posterLimits, posterNames } from './poster.mjs';
const allowed = new Set(['id','sdk','minRuntime','layout','copy','music','files','assets']);
const decoder = new TextDecoder('utf-8', { fatal: true });
function readJSON(path, limit) {
  const stat = lstatSync(path);
  assert(stat.isFile() && stat.size <= limit, 'Expected a regular JSON file of at most ' + limit + ' bytes');
  const value = JSON.parse(decoder.decode(readFileSync(path)));
  assert(value && typeof value === 'object' && !Array.isArray(value), 'Expected project object');
  return value;
}
export function collect(folder) {
  assert(lstatSync(folder).isDirectory(), 'Expected project directory');
  const files = {}, assets = {}; let codeBytes = 0, assetBytes = 0;
  function visit(prefix) {
    for (const leaf of readdirSync(join(folder, prefix)).sort()) {
      const name = prefix + leaf;
      if (leaf === '.DS_Store' || name === 'toymix.json') continue;
      const path = join(folder, name), stat = lstatSync(path);
      assert(!stat.isSymbolicLink(), 'Symbolic links are forbidden: ' + name);
      if (posterNames.includes(name)) continue;
      assert(!/^poster\.(?!js$|json$)/i.test(name), 'Name the poster poster.jpg or poster.png, not ' + name);
      if (name === 'README.md') { assert(stat.isFile(), 'README.md must be a regular file'); continue; }
      if (stat.isDirectory()) {
        assert(/^[a-z0-9_-]+$/.test(leaf), 'Invalid folder ' + name);
        visit(name + '/'); continue;
      }
      assert(stat.isFile(), 'Expected regular file: ' + name);
      if (name.startsWith('assets/')) {
        const canonical = name.endsWith('.glb') ? name.slice(0,-4) + '.bin' : name;
        assert(assetPath.test(canonical) && canonical.length <= 160 && stat.size <= assetLimits.fileBytes, 'Invalid asset ' + name);
        assert(!Object.hasOwn(assets, canonical), 'Duplicate normalized asset ' + canonical);
        assetBytes += stat.size;
        assert(assetBytes <= assetLimits.totalBytes && Object.keys(assets).length < assetLimits.files, 'Asset budget exceeded');
        const bytes = readFileSync(path); validateAsset(canonical, bytes);
        assets[canonical] = bytes.toString('base64');
      } else {
        assert(name.length <= 80 && /^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:js|json)$/.test(name), 'Invalid source ' + name);
        codeBytes += stat.size;
        assert(stat.size <= userLimits.fileBytes && codeBytes <= userLimits.totalBytes && Object.keys(files).length < userLimits.files, 'Source budget exceeded (96 files, 1 MiB each, 4 MiB total)');
        files[name] = decoder.decode(readFileSync(path));
      }
    }
  }
  visit(''); return { files, assets };
}
const exported = 'game.pck', carried = 'assets/game.bin';
export const isGodotProject = (project) => project?.sdk === '2.3';
function collectGodot(folder) {
  const path = join(folder, exported);
  let stat;
  try { stat = lstatSync(path); }
  catch { throw Error('Export the Godot project to ' + exported + ' next to toymix.json. See GODOT.md'); }
  assert(stat.isFile() && stat.size <= creatorPackLimit, exported + ' must be a regular file. The whole package, with this file in it, is at most 128 MiB');
  return { files: {}, assets: { [carried]: readFileSync(path).toString('base64') } };
}
export function openWork(path) {
  const stat = lstatSync(path);
  assert(!stat.isSymbolicLink(), 'Project links are forbidden');
  if (!stat.isDirectory()) {
    const { poster, ...project } = readJSON(path, projectJSONLimit + 2 * posterLimits.bytes);
    return { project, poster: poster === undefined ? undefined : decodePoster(poster, 'The poster in ' + basename(path)) };
  }
  const meta = readJSON(join(path, 'toymix.json'), 16384);
  assert(!Object.hasOwn(meta, 'files') && !Object.hasOwn(meta, 'assets'), 'Folder metadata must use adjacent sources and assets');
  return { project: { ...meta, ...(isGodotProject(meta) ? collectGodot(path) : collect(path)) }, poster: folderPoster(path) };
}
export const openProject = (path) => openWork(path).project;
const largeNotice = (game) => game.large && { largePack: true, needs: 'An asset is over 16 MiB, or the assets are over 48 MiB together. Toymix shows this toy only in app versions that open large toys.' };
export function compile(input) {
  assert(input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).every((key) => allowed.has(key)), 'Unsupported project field');
  assert(gameId.test(input.id), 'Invalid project id');
  if (isGodotProject(input)) {
    assert(input.minRuntime === creatorProfiles['2.3'], 'A Godot toy needs "minRuntime": 10');
    validateCopy(input.copy);
    const game = buildSDKPreview(input), { files } = unpack(game.data), engine = inspectGodot(files[carried]);
    return { game, files, manifest: JSON.parse(files['game.json']), summary: {
      id: game.id, sdk: game.sdk, minRuntime: game.minRuntime, godot: engine.engine,
      locales: locales.filter((lang) => Object.hasOwn(input.copy, lang)),
      project: { files: engine.files, bytes: files[carried].length }, bytes: game.data.length, remainingBytes: creatorPackLimit - game.data.length, ...largeNotice(game), sha256: game.sha256,
    } };
  }
  const profile = resolveSDK(input.sdk);
  assert(profile.minRuntime === input.minRuntime, 'SDK/runtime mismatch');
  assert(!Object.hasOwn(input.files ?? {}, 'toymix.json'), 'Reserved project file');
  validateCopy(input.copy);
  const game = buildSDKPreview(input), { files } = unpack(game.data), manifest = JSON.parse(files['game.json']);
  const source = Object.entries(input.files).map(([name, body]) => ({ name, bytes: Buffer.byteLength(body) }));
  const bytes = source.reduce((sum, row) => sum + row.bytes, 0);
  const assetBytes = manifest.assets.reduce((sum, row) => sum + row.bytes, 0);
  const ownPaths = new Set(Object.keys(input.files)), assetPaths = new Set(manifest.assets.map((row) => row.path));
  const inventory = {
    headerBytes: game.data.subarray(0, 65536).indexOf(10) + 1,
    entries: Object.entries(files).map(([path, body]) => ({ path, bytes: body.length,
      kind: ownPaths.has(path) ? 'source' : assetPaths.has(path) ? 'asset' : /^(?:toyNext\/|godot\.js$|licenses\/)/.test(path) ? 'sdk' : 'host',
    })),
  };
  assert(inventory.headerBytes + inventory.entries.reduce((sum, row) => sum + row.bytes, 0) === game.data.length, 'Final pack inventory size mismatch');
  return { game, files, manifest, summary: {
    id: game.id, sdk: game.sdk, minRuntime: game.minRuntime, layout: game.layout,
    locales: locales.filter((lang) => Object.hasOwn(input.copy, lang)), modules: manifest.sdkModules,
    inventory,
    linkedSource: { files: Object.keys(files).filter((path) => /\.(?:js|json)$/.test(path)).length, bytes: Object.entries(files).filter(([path]) => /\.(?:js|json)$/.test(path)).reduce((sum,[,body]) => sum + body.length,0) },
    source: { files: source.length, bytes, remainingBytes: userLimits.totalBytes - bytes, remainingFiles: userLimits.files - source.length, largest: source.sort((a,b) => b.bytes-a.bytes).slice(0,3) },
    assets: { files: manifest.assets.length, bytes: assetBytes, remainingBytes: creatorPackLimit - game.data.length, remainingFiles: assetLimits.files - manifest.assets.length, largest: [...manifest.assets].sort((a,b) => b.bytes - a.bytes || a.path.localeCompare(b.path)).slice(0,3) },
    bytes: game.data.length, ...largeNotice(game), sha256: game.sha256,
  } };
}
export function exportProject(input, poster) {
  compile(input);
  const output = JSON.stringify(input, null, 2) + '\n';
  assert(Buffer.byteLength(output) <= projectJSONLimit, 'Encoded project exceeds import budget');
  return poster ? JSON.stringify({ ...input, poster: poster.bytes.toString('base64') }, null, 2) + '\n' : output;
}
export function writeProject(input, target, poster) {
  assert(!isGodotProject(input), 'Copy a Godot toy by copying its folder');
  const { summary } = compile(input), assets = decodeAssets(input.assets), { files, assets: ignored, ...meta } = input;
  const metadata = JSON.stringify(meta, null, 2) + '\n';
  assert(Buffer.byteLength(metadata) <= 16384, 'Project metadata exceeds folder import budget');
  mkdirSync(target, { mode: 0o700 });
  for (const [name, body] of Object.entries({ ...files, ...assets, 'toymix.json': metadata, ...(poster && { [posterFile(poster)]: poster.bytes }) })) {
    const out = join(target, name);
    mkdirSync(dirname(out), { recursive: true, mode: 0o700 });
    writeFileSync(out, body, { flag: 'wx', mode: 0o600 });
  }
  return summary;
}
export function createProject(selector, target, sdk = '2.0') {
  const { project, poster } = selector === 'blank' ? { project: starter(basename(resolve(target)), sdk) } : openWork(selector);
  project.id = basename(resolve(target));
  return writeProject(project, target, poster);
}
export function starter(id, sdk = '2.0') {
  const { minRuntime } = resolveSDK(sdk);
  return { id, sdk, minRuntime, layout: 'arcade', copy: {
    en: ['First light','Tap a lantern to collect light'], 'zh-Hans':['初光','点击灯笼收集光芒'],
    'zh-Hant':['初光','點擊燈籠收集光芒'], ja:['はじめの光','灯籠をタップして光を集めよう'],
    ko:['첫 빛','등불을 눌러 빛을 모으세요'], es:['Primera luz','Toca un farol para recoger luz'],
  }, files: { 'play.js': "const { Node2D, Vector2, scene, InputEventScreenTouch } = require('../../sdk/" + sdk + "/godot');\nexports.bg = '#142f32';\nexports.time = 25;\nexports.create = scene(class extends Node2D {\n  _ready() { this.light = new Vector2(180, 200); this.count = 0; }\n  _unhandled_input(event) {\n    if (!(event instanceof InputEventScreenTouch) || !event.pressed || event.position.distance_to(this.light) > 42) return;\n    this.game.gain(1, this.light.x, this.light.y);\n    this.count++; this.light = new Vector2(64 + (this.count * 97) % 232, 100 + (this.count * 71) % 270);\n  }\n  _draw() {\n    this.draw_circle(this.light, 40 + Math.sin(this.game.t * 3) * 3, '#295c57');\n    this.draw_circle(this.light, 26, '#f6ca77');\n    this.draw_circle(this.light.add(new Vector2(-7, -7)), 6, '#fff2c9');\n  }\n});\n" }, assets: {} };
}
