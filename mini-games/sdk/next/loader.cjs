'use strict';
const { readFileSync, readdirSync, lstatSync } = require('node:fs');
const { join } = require('node:path');
const Module = require('node:module');
const { profile, registry } = require('./profiles');
function resolveSDK(sdk = '2.0') {
  const selected = profile(sdk);
  const base = JSON.parse(readFileSync(join(__dirname, '../1.2/modules.json'), 'utf8'));
  const fragments = readdirSync(join(__dirname, 'registry')).filter((p) => /^[a-z0-9-]+\.json$/.test(p)).sort()
    .map((p) => JSON.parse(readFileSync(join(__dirname, 'registry', p), 'utf8')));
  const modules = registry(base, fragments, sdk);
  const overlays = new Set(fragments.flat().filter((row) => profile(row.since).minRuntime <= selected.minRuntime).map((row) => row.name));
  const paths = {};
  for (const name of Object.keys(modules)) {
    const file = join(__dirname, overlays.has(name) ? name + '.js' : '../1.2/' + name + '.js');
    if (!lstatSync(file).isFile()) throw Error('Missing regular SDK module ' + name);
    paths[name] = file;
  }
  return { ...selected, modules, paths };
}
function loadSDK(sdk = '2.0') {
  const resolved = resolveSDK(sdk), cache = new Map();
  function load(name) {
    if (!Object.hasOwn(resolved.paths, name)) throw Error('Unknown SDK dependency ' + name);
    if (cache.has(name)) return cache.get(name).exports;
    const file = resolved.paths[name], module = new Module(file);
    cache.set(name, module);
    module.filename = file;
    module.require = (request) => {
      const match = /^\.\/([a-z0-9]+)$/.exec(request);
      if (!match) throw Error('SDK modules must use literal local dependencies: ' + request);
      return load(match[1]);
    };
    try { module._compile(readFileSync(file, 'utf8'), file); }
    catch (error) { cache.delete(name); throw error; }
    return module.exports;
  }
  const api = {};
  for (const [name, symbols] of Object.entries(resolved.modules)) {
    const group = load(name);
    for (const symbol of symbols) {
      if (group[symbol] === undefined) throw Error('Missing SDK export ' + name + '.' + symbol);
      api[symbol] = group[symbol];
    }
  }
  return api;
}
module.exports = { resolveSDK, loadSDK };
