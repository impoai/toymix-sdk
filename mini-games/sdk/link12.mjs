import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('./1.2/' + file, import.meta.url), 'utf8');
const reserved = /^(?:godot\.js$|toy12\/|licenses\/pcg\.json$)/i;
const declaration =
  /^(?:\s*['"]use strict['"]\s*;)?\s*const\s*\{([^{};]+)\}\s*=\s*require\(\s*(['"])\.\.\/\.\.\/sdk\/1\.2\/godot\2\s*\)\s*;/;
let api;
export function sdk12Modules() {
  if (!api) {
    const groups = JSON.parse(read('modules.json'));
    for (const names of Object.values(groups)) Object.freeze(names);
    api = Object.freeze(groups);
  }
  return api;
}
function selected(entry, id) {
  const match = declaration.exec(entry);
  assert(match, id + " must start play.js with const { ... } = require('../../sdk/1.2/godot');");
  const names = new Set();
  for (const spec of match[1].trim().replace(/,$/, '').split(',')) {
    const item = /^([A-Za-z_]\w*)(?:\s*:\s*[a-zA-Z_$][\w$]*)?$/.exec(spec.trim());
    assert(item, id + ' requires static named SDK imports');
    names.add(item[1]);
  }
  const linked = entry.replace(match[0], () => match[0].replace('../../sdk/1.2/godot', './godot'));
  assert(!linked.includes('../../sdk/'), id + ' can only import one SDK');
  return { names, linked };
}
function replaceOnce(source, before, after) {
  const first = source.indexOf(before);
  assert(first >= 0 && first === source.lastIndexOf(before), 'Review the SDK 1.2 host adapter for ' + before);
  return source.replace(before, () => after);
}
function adaptHost(source, layout) {
  if (layout === 'table') {
    source = replaceOnce(
      source,
      "if (kind !== 'down') active = null;",
      "if (kind === 'up' || kind === 'cancel') active = null;",
    );
    source = replaceOnce(
      source,
      "wx.onTouchEnd((event) => touch('up', event));",
      "wx.onTouchMove((event) => touch('move', event));\nwx.onTouchEnd((event) => touch('up', event));",
    );
    source = source.replace(
      'round(game, d, { audio, tone: audio.tone });',
      'round(game, d, { audio, tone: audio.tone, language: config.language });',
    );
    if (!source.includes('g.player = player;'))
      source = replaceOnce(source, 'wx.onShow(() => {', 'wx.onShow(() => {\n  scene.resume();');
    source +=
      "\nfunction key(e, down) { if (g.over || e.key === 'Escape' || g.player?.blocked) return; scene.key(e.code || e.key, down, e.repeat); dirty = true; }\nwx.onKeyDown?.((e) => key(e, true));\nwx.onKeyUp?.((e) => key(e, false));\n";
  } else {
    source = replaceOnce(
      source,
      'function keyboard(kind, e) {',
      "function keyboard(kind, e) {\n  if (!game.keys && !g.over) {\n    if (phase === 'ready' && kind === 'down' && !e.repeat && (e.code === 'Space' || e.key === 'Enter')) play();\n    if (phase === 'play') g.scene.key(e.code || e.key, kind === 'down', e.repeat);\n    return;\n  }",
    );
    source = replaceOnce(source, 'function reset() {', 'function reset() {\n  g?.scene?.dispose();');
  }
  return (
    "'use strict';\nif (wx.getExtConfigSync().sdkVersion !== '1.2') throw Error('Requires Toymix SDK 1.2');\n" +
    source
  );
}
export function linkSDK12(files, { sdk, minRuntime, layout, id }) {
  assert(
    sdk === '1.2' && minRuntime === 3 && ['arcade', 'table'].includes(layout),
    id + ' needs SDK 1.2 and runtime 3 on arcade or a local table',
  );
  assert(files['play.js'] && files['game.json'] && files['game.js'], id + ' needs a game entry');
  assert(!files['lobby.js'] && !files['table-client.js'], id + ' cannot use the SDK preview for agent seats');
  for (const [path, body] of Object.entries(files)) {
    assert(!reserved.test(path), id + ' cannot replace ' + path);
    if (path !== 'play.js' && path.endsWith('.js'))
      assert(!body.includes('../../sdk/'), id + ' must import the SDK from play.js');
  }
  const { names, linked } = selected(files['play.js'].toString(), id);
  const modules = sdk12Modules(),
    sources = new Map(),
    bindings = ["'use strict';"];
  function add(group) {
    if (sources.has(group)) return;
    assert(Object.hasOwn(modules, group), 'Unknown SDK module ' + group);
    const source = read(group + '.js');
    sources.set(group, source);
    for (const [_, dep] of source.matchAll(/\brequire\(['"]\.\/([a-z0-9]+)['"]\)/g)) add(dep);
  }
  add('math');
  const unknown = new Set(names);
  for (const [group, all] of Object.entries(modules)) {
    const used = all.filter((n) => names.has(n));
    if (!used.length) continue;
    add(group);
    for (const name of used) unknown.delete(name);
    bindings.push('const { ' + used.join(', ') + " } = require('./toy12/" + group + "');");
  }
  assert(!unknown.size, id + ' imports unknown SDK 1.2 names: ' + [...unknown].join(', '));
  const manifest = { ...JSON.parse(files['game.json']), requiresSDK: sdk, sdkModules: [...sources.keys()].sort() };
  const host = adaptHost(files['game.js'].toString(), layout);
  bindings.push('module.exports = { ' + [...names].join(', ') + ' };');
  for (const [group, source] of sources) files['toy12/' + group + '.js'] = Buffer.from(source);
  if (sources.has('random'))
    files['licenses/pcg.json'] = Buffer.from(
      JSON.stringify({ name: "PCG32 (c) 2014 M.E. O'Neill", license: read('Apache-2.0.txt') }),
    );
  files['play.js'] = Buffer.from(linked);
  files['godot.js'] = Buffer.from(bindings.join('\n') + '\n');
  files['game.json'] = Buffer.from(JSON.stringify(manifest));
  files['game.js'] = Buffer.from(host);
}
