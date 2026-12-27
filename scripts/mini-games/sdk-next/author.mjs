import assert from 'node:assert/strict';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { loadCatalog, apiText, findAPI, minimumVersion, projectVersion, availableVersion, requireVersion, versions } from './api.mjs';

const usage = `Toymix offline author tools (Node.js 22.16+)
  api [module | symbol ...] [--sdk 2.0] [--inherited]
  find <name | Class.member> [--sdk 2.0]
  samples [--sdk 2.0]
  guide [versions | limits | workflow | requests | samples]
  types [new.d.ts] [--sdk 2.0]
  version [project] [--uses API ...]
  select <project> <new.toymix.json> [--uses API ...]
  check <project> [--uses Class.member ...] (optional local TypeScript)
  kit <new.tar> [--sdk 2.0] [--typescript]
Use sdk-next/cli.mjs for init, inspect, export, pack and preview.
No commands fetch packages, publish games or execute project JavaScript.`;

export async function main(argv = process.argv.slice(2), print = (value) => console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))) {
  const { positionals: [action, ...args], values } = parseArgs({ args: argv, allowPositionals: true, options: {
    sdk: { type: 'string' }, inherited: { type: 'boolean' }, uses: { type: 'string', multiple: true, default: [] },
    typescript: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
  } });
  if (!action || values.help) return print(usage);
  assert(!values.sdk || ['api', 'find', 'types', 'kit', 'samples'].includes(action), '--sdk is for api/find/types/kit/samples');
  assert(!values.inherited || action === 'api', '--inherited is for api');
  assert(!values.typescript || action === 'kit', '--typescript is for kit');
  assert(!values.uses.length || ['version', 'select', 'check'].includes(action), '--uses is for version/select/check');
  const sdk = values.sdk ?? availableVersion();
  if (action === 'guide' && args.length <= 1) {
    const topics = { versions: 'versions.md', limits: 'limits.md', workflow: 'workflow.md', requests: 'requests.md', samples: 'samples.md' };
    assert(!args[0] || Object.hasOwn(topics, args[0]), 'Unknown guide topic');
    return print(readFileSync(new URL('./toymix-create/' + (args[0] ? topics[args[0]] : 'SKILL.md'), import.meta.url), 'utf8'));
  }
  if (action === 'samples' && !args.length) {
    assert(requireVersion(sdk) <= requireVersion(availableVersion()), 'SDK exceeds this kit');
    const samples = JSON.parse(readFileSync(new URL('./kit-examples.json', import.meta.url), 'utf8'));
    return print(samples.filter((s) => requireVersion(s.sdk) <= versions[sdk]).map((s) => ({
      id: s.id, sdk: s.sdk, minRuntime: versions[s.sdk], project: 'mini-games/examples-next/' + s.id,
    })));
  }
  if (action === 'api') {
    const catalog = loadCatalog(sdk);
    return print(args.length ? apiText(catalog, args, { inherited: values.inherited }) : { sdk, minRuntime: catalog.minRuntime, modules: catalog.modules });
  }
  if (action === 'find' && args.length === 1) {
    const hits = findAPI(loadCatalog(sdk), args[0]);
    return print({ sdk, available: hits.length > 0, hits, hint: 'Only listed signatures are supported. Use api <symbol> --inherited.' });
  }
  if (action === 'types' && args.length <= 1) {
    const catalog = loadCatalog(sdk);
    if (!args.length) return print(catalog.declarations);
    assert(args[0].endsWith('.d.ts'), 'Expected new.d.ts output');
    writeFileSync(args[0], catalog.declarations, { flag: 'wx', mode: 0o600 });
    return print({ sdk, output: resolve(args[0]) });
  }
  if (action === 'version' && args.length === 0) return print(minimumVersion(values.uses));
  if ((['version', 'check'].includes(action) && args.length === 1) || (action === 'select' && args.length === 2)) {
    const { openWork } = await import('./project.mjs');
    const { project: input, poster } = openWork(args[0]);
    if (action === 'check') {
      const { checkProject } = await import('./check.mjs');
      const report = await checkProject(input, { uses: values.uses });
      if (report.diagnostics.length) process.exitCode = 1;
      return print(report);
    }
    const report = projectVersion(input, { uses: values.uses });
    if (action === 'version') return print(report);
    assert(args[1].endsWith('.toymix.json'), 'Expected new.toymix.json output');
    const selected = report.minimum.minRuntime < 4 ? { sdk: '1.3', minRuntime: versions['1.3'] } : report.minimum;
    const files = { ...input.files, 'play.js': input.files['play.js'].replace('../../sdk/' + input.sdk + '/godot', '../../sdk/' + selected.sdk + '/godot') };
    const output = { ...input, ...selected, files };
    const { exportProject } = await import('./project.mjs');
    writeFileSync(args[1], exportProject(output, poster), { flag: 'wx', mode: 0o600 });
    return print({ ...report, selected, output: resolve(args[1]), hint: 'Selection uses named imports and explicit --uses. Declare every newer instance method in --uses.' });
  }
  if (action === 'kit' && args.length === 1) {
    const { exportKit } = await import('./kit.mjs');
    return print(exportKit(args[0], { sdk, typescript: values.typescript }));
  }
  throw Error(usage);
}

export function isEntryPoint(moduleURL = import.meta.url, entryPath = process.argv[1]) {
  if (typeof entryPath !== 'string' || !entryPath || ['-', '[stdin]', '[eval]'].includes(entryPath)) return false;
  const url = new URL(moduleURL);
  if (url.protocol !== 'file:' || url.search || url.hash) return false;
  try {
    return realpathSync(fileURLToPath(url)) === realpathSync(resolve(entryPath));
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
    throw error;
  }
}

if (isEntryPoint()) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
