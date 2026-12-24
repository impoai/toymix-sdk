'use strict';
const PROFILES = Object.freeze({ '1.3': 4, '1.4': 5, '1.5': 6, '2.0': 7 });
function profile(sdk) {
  if (typeof sdk !== 'string' || !Object.hasOwn(PROFILES, sdk)) throw Error('Unsupported SDK ' + sdk);
  return { sdk, minRuntime: PROFILES[sdk] };
}
function registry(base, fragments, sdk) {
  const ceiling = profile(sdk).minRuntime;
  const modules = Object.fromEntries(Object.entries(base).map(([name, exports]) => [name, [...exports]]));
  const added = new Set();
  for (const rows of fragments) {
    if (!Array.isArray(rows)) throw Error('Registry fragment must be an array');
    for (const row of rows) {
      if (!row || typeof row.name !== 'string' || !/^[a-z0-9]+$/.test(row.name) || !Array.isArray(row.exports) ||
          !row.exports.every((name) => typeof name === 'string' && /^[A-Za-z_]\w*$/.test(name))) throw Error('Invalid SDK registry row');
      const version = profile(row.since).minRuntime;
      if (added.has(row.name)) throw Error('Duplicate SDK module ' + row.name);
      added.add(row.name);
      if (version > ceiling) continue;
      modules[row.name] = [...(modules[row.name] || []), ...row.exports];
    }
  }
  const symbols = new Set();
  for (const [name, names] of Object.entries(modules)) {
    if (!/^[a-z0-9]+$/.test(name)) throw Error('Invalid SDK module ' + name);
    for (const symbol of names) {
      if (symbols.has(symbol)) throw Error('Duplicate SDK export ' + symbol);
      symbols.add(symbol);
    }
  }
  return modules;
}
module.exports = { PROFILES, profile, registry };
