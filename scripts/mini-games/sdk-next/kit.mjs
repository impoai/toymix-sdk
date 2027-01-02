import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, posix, relative, resolve, sep } from 'node:path';
import { loadCatalog, readSource, requireVersion, sourceRoot, versions } from './api.mjs';
import { kitDependencies } from './kit-dependencies.mjs';

const tools = 'scripts/mini-games/sdk-next/';
const fixed = [
  'LICENSE', 'mini-games/package.json', 'mini-games/build.mjs', 'mini-games/build.d.mts',
  'mini-games/sdk/link.mjs', 'mini-games/sdk/link12.mjs', 'mini-games/sdk/linknext.mjs',
  'mini-games/sdk/1.1/godot.js', 'mini-games/sdk/next/profiles.js', 'mini-games/sdk/next/loader.cjs', 'mini-games/sdk/next/resources.mjs',
  'mini-games/sdk/next/adapt-input.mjs', 'mini-games/legacy/kit-game.js', 'mini-games/legacy/table-game.js',
  'mini-games/table/game.js', 'mini-games/try/preview.mjs', 'mini-games/guide.md', 'mini-games/godot/GUIDE.md', 'mini-games/godot/kit/guide.gd',
  ...['art.js', 'tracks.js', 'game.json', 'synth.js', 'voices.js', 'songbook.json', 'game.js', 'labels.json', 'round.js', 'player.js', 'rhythm.js', 'player-labels.json', 'player-guide.js', 'player-guide-art.js', 'music.js'].map((n) => 'mini-games/kit/' + n),
  ...['author.mjs', 'api.mjs', 'check.mjs', 'kit.mjs', 'kit-dependencies.mjs', 'types-overrides.json', 'types-substitutions.json', 'kit-examples.json',
    'cli.mjs', 'project.mjs', 'preview.mjs', 'loader.mjs', 'resolve.mjs', 'resources.mjs', 'guide-check.mjs', 'guide-godot.mjs',
    'jpeg.mjs', 'poster.mjs', 'poster.d.mts', 'poster-art.mjs', 'poster-canvas.mjs', 'poster-motifs.mjs',
    'toymix.mjs', 'publish.mjs', 'transfer.mjs', 'version.json', 'README.md', 'QUICKSTART.md', 'PUBLISHING.md', 'GODOT.md', 'AGENT_GUIDE.md', 'CREATING.md',
    'project.d.mts', 'publish.d.mts', 'api.d.mts',
    'toymix-create/SKILL.md', 'toymix-create/versions.md', 'toymix-create/limits.md',
    'toymix-create/workflow.md', 'toymix-create/requests.md', 'toymix-create/samples.md', 'toymix-create/PACKING.md'].map((n) => tools + n),
  'mini-games/sdk/next/README.md', 'mini-games/sdk/next/AUTHORING.md',
  ...['packaging', 'input', 'twin-tides', 'animation', 'audio', 'lighting', 'physics2d',
    'rendering3d', 'physics3d', 'hosts', 'combat'].map((name) => 'mini-games/sdk/next/docs/' + name + '.md'),
  'mini-games/sdk/1.2/godot.js', 'mini-games/sdk/1.2/godot.d.ts', 'mini-games/sdk/1.2/modules.json',
  'mini-games/sdk/1.2/Apache-2.0.txt', 'mini-games/sdk/1.2/PORTS.md',
];
const digest = (body) => createHash('sha256').update(body).digest('hex');
const safePath = (name) => typeof name === 'string' && /^[a-zA-Z0-9_./-]+$/.test(name) && !name.startsWith('/') && !name.split('/').some((s) => !s || s === '.' || s === '..' || s.startsWith('.'));

function readBytes(root, name) {
  assert(safePath(name), 'Unsafe kit path ' + name);
  const path = resolve(root, name), base = realpathSync(root), rel = relative(base, realpathSync(path));
  assert(rel !== '..' && !rel.startsWith('..' + sep) && !rel.startsWith(sep), 'Kit path escapes root');
  let current = resolve(root);
  for (const part of name.split('/')) { current = resolve(current, part); assert(!lstatSync(current).isSymbolicLink(), 'Symlink kit source ' + name); }
  assert(lstatSync(path).isFile(), 'Non-regular kit source ' + name);
  return readFileSync(path);
}

function verifyClean(root, files) {
  if (existsSync(resolve(root, 'KIT-MANIFEST.json'))) {
    const manifest = JSON.parse(readSource(root, 'KIT-MANIFEST.json'));
    assert(manifest.format === 1 && Array.isArray(manifest.files), 'Invalid kit source manifest');
    const known = new Map(manifest.files.map((f) => [f.path, f]));
    for (const [path, body] of files) {
      const entry = known.get(path);
      assert(entry && entry.bytes === body.length && entry.sha256 === digest(body), 'Modified kit source ' + path);
    }
    return;
  }
  const tracked = new Set(execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' }).split('\0'));
  for (const path of files.keys()) assert(tracked.has(path), 'Untracked kit source ' + path);
  const changed = execFileSync('git', ['-C', root, 'diff', 'HEAD', '--name-only', '-z', '--', ...files.keys()], { encoding: 'utf8' });
  assert(!changed, 'Commit selected kit sources before export');
}

export function collectKit({ sdk = '2.0', root = sourceRoot, typescript = false } = {}) {
  assert(requireVersion(sdk) >= 4, 'Portable next kit requires SDK 1.3 or newer; 1.2 API remains available');
  const catalog = loadCatalog(sdk, { root }), files = new Map();
  const add = (name) => { if (!files.has(name)) files.set(name, readBytes(root, name)); };
  for (const name of fixed) add(name);
  const baseline = JSON.parse(files.get('mini-games/sdk/1.2/modules.json').toString('utf8'));
  for (const name of Object.keys(baseline)) add('mini-games/sdk/1.2/' + name + '.js');
  for (const file of readdirSync(resolve(root, 'mini-games/sdk/next/registry')).sort()) {
    assert(/^[a-z0-9-]+\.json$/.test(file), 'Unexpected registry file ' + file);
    const path = 'mini-games/sdk/next/registry/' + file, rows = JSON.parse(readSource(root, path));
    const selected = rows.filter((row) => requireVersion(row.since) <= versions[sdk]);
    if (selected.length) {
      add(path);
      for (const row of selected) {
        add('mini-games/sdk/next/' + row.name + '.js');
        const declaration = 'mini-games/sdk/next/types/' + row.name + '.d.ts';
        if (existsSync(resolve(root, declaration))) add(declaration);
      }
    }
  }
  const examples = JSON.parse(readSource(root, tools + 'kit-examples.json'));
  for (const example of examples) {
    if (requireVersion(example.sdk) > versions[sdk]) continue;
    assert(/^[a-z][a-z0-9-]*$/.test(example.id) && Array.isArray(example.files), 'Invalid example allowlist');
    const prefix = 'mini-games/examples-next/' + example.id + '/';
    for (const file of example.files) { assert(safePath(file) && /\.(?:js|json|png|jpg|jpeg|webp|wav|mp3|bin)$/.test(file), 'Invalid example file'); add(prefix + file); }
    const meta = JSON.parse(files.get(prefix + 'toymix.json')?.toString() ?? 'null');
    assert(meta?.sdk === example.sdk, 'Example SDK changed: review kit allowlist for ' + example.id);
  }
  verifyClean(root, files);
  files.set('mini-games/kit/scores.json', Buffer.from('{}\n'));
  const sdkSources = new Set([...files.keys()].filter((name) => /^mini-games\/sdk\/(?:1\.1|1\.2|next)\/[a-z0-9]+\.js$/.test(name)));
  const templates = new Set(['mini-games/legacy/kit-game.js', 'mini-games/legacy/table-game.js', 'mini-games/kit/game.js', 'mini-games/table/game.js', 'mini-games/kit/player.js']);
  for (const [name, bytes] of files) {
    if (!/\.(?:mjs|cjs|js)$/.test(name)) continue;
    const sites = new Map();
    for (const request of kitDependencies(bytes.toString('utf8'), {
      file: name, registryModules: name === 'mini-games/sdk/1.2/godot.js' ? baseline : undefined,
      allowDynamicRequire: templates.has(name), onDependency: (path, site) => sites.set(path, site),
    })) {
      const site = sites.get(request);
      if (request.startsWith('node:') || request === 'typescript') continue;
      assert(request.startsWith('.'), 'Non-offline dependency ' + request + ' at ' + site);
      if (name.startsWith('mini-games/examples-next/') && /^\.\.\/\.\.\/sdk\/[^/]+\/godot$/.test(request)) {
        const version = request.split('/')[3];
        assert(requireVersion(version) <= versions[sdk], 'Example exceeds kit version at ' + site);
        continue;
      }
      if (templates.has(name)) {
        assert(/^\.\/[a-z0-9-]+(?:\.json)?$/.test(request), 'Unsupported host template dependency ' + request + ' at ' + site);
        if (request === './play' || request === './player.json' || request === './guide.json') continue;
        const shared = 'mini-games/kit/' + request.slice(2);
        assert(files.has(shared) || files.has(shared + '.js'), 'Missing assembled host dependency ' + request + ' at ' + site);
        continue;
      }
      if (sdkSources.has(name) && request.startsWith('./') && !posix.extname(request)) {
        const module = request.slice(2);
        if (name.startsWith('mini-games/sdk/next/')) assert(catalog.modules[module], 'Unknown logical SDK dependency ' + request + ' at ' + site);
        else assert(files.has(posix.join(posix.dirname(name), module + '.js')), 'Missing baseline SDK dependency ' + request + ' at ' + site);
        continue;
      }
      const path = posix.normalize(posix.join(posix.dirname(name), request));
      const candidates = [path, path + '.js', path + '.cjs', path + '.mjs'];
      assert(candidates.some((p) => files.has(p)), 'Dependency outside reviewed kit allowlist: ' + request + ' at ' + site);
    }
  }
  let compilerVersion = null;
  if (typescript) {
    const require = createRequire(import.meta.url);
    let entry;
    try { entry = require.resolve('typescript/package.json'); }
    catch { throw Error('--typescript requires a preinstalled local compiler; export never downloads it'); }
    const tsRoot = dirname(realpathSync(entry)), meta = JSON.parse(readFileSync(entry, 'utf8'));
    assert(meta.name === 'typescript' && /^\d+\.\d+\.\d+/.test(meta.version), 'Invalid local TypeScript package');
    compilerVersion = meta.version;
    const names = ['package.json', 'LICENSE.txt', 'ThirdPartyNoticeText.txt', 'lib/typescript.js', 'lib/typescript.d.ts',
      ...readdirSync(resolve(tsRoot, 'lib')).filter((n) => /^lib\.[a-z0-9.]+\.d\.ts$/.test(n)).map((n) => 'lib/' + n)];
    for (const name of names) files.set('node_modules/typescript/' + name, readBytes(tsRoot, name));
  }
  files.set('SKILL.md', files.get(tools + 'toymix-create/SKILL.md'));
  const release = JSON.parse(readSource(root, tools + 'version.json'));
  for (const name of ['README.md', 'QUICKSTART.md', 'PUBLISHING.md', 'GODOT.md', 'AGENT_GUIDE.md', 'CREATING.md'])
    files.set(name, Buffer.from(files.get(tools + name).toString('utf8').replaceAll('](../../../', '](')));
  files.set('toymix.mjs', Buffer.from("#!/usr/bin/env node\nimport './scripts/mini-games/sdk-next/toymix.mjs';\n"));
  files.set('package.json', Buffer.from(JSON.stringify({ name: '@toymix/sdk', version: release.version, license: 'MIT', type: 'module',
    bin: { toymix: './toymix.mjs' }, engines: { node: '>=22.16' } }) + '\n'));
  files.set('AUTHOR-API.d.ts', Buffer.from(catalog.declarations));
  const sorted = [...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const sourceCommit = existsSync(resolve(root, 'KIT-MANIFEST.json'))
    ? JSON.parse(readSource(root, 'KIT-MANIFEST.json')).sourceCommit
    : execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const manifest = { format: 1, version: release.version, sdk, host: release.host, hostRevision: release.hostRevision, sourceCommit, minRuntime: versions[sdk], typescript: compilerVersion,
    files: sorted.map(([path, body]) => ({ path, bytes: body.length, sha256: digest(body) })) };
  files.set('KIT-MANIFEST.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'));
  return { files, manifest };
}

function tarHeader(path, bytes) {
  assert(Buffer.byteLength(path) <= 100, 'Tar path exceeds portable limit: ' + path);
  const header = Buffer.alloc(512);
  header.write(path, 0, 100);
  const octal = (value, start, length) => {
    const text = value.toString(8).padStart(length - 1, '0') + '\0';
    assert(text.length === length, 'Tar value overflow'); header.write(text, start, length);
  };
  octal(0o644, 100, 8); octal(0, 108, 8); octal(0, 116, 8); octal(bytes, 124, 12); octal(0, 136, 12);
  header.fill(32, 148, 156); header[156] = 48; header.write('ustar\0', 257, 6); header.write('00', 263, 2);
  const sum = header.reduce((total, byte) => total + byte, 0);
  header.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8);
  return header;
}

export function kitArchive(files) {
  const parts = [];
  for (const [name, body] of [...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    assert(safePath(name), 'Unsafe archive path ' + name);
    parts.push(tarHeader('toymix-create/' + name, body.length), body, Buffer.alloc((512 - body.length % 512) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return Buffer.concat(parts);
}

export function exportKit(output, options = {}) {
  assert(output.endsWith('.tar'), 'Expected new.tar destination');
  const { files, manifest } = collectKit(options), body = kitArchive(files);
  writeFileSync(output, body, { flag: 'wx', mode: 0o600 });
  return { sdk: manifest.sdk, typescript: manifest.typescript, files: files.size, bytes: body.length, sha256: digest(body), output: resolve(output) };
}
