import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { loadCatalog, projectVersion, sourceRoot } from './api.mjs';

export function localCompiler() {
  try { return createRequire(import.meta.url)('typescript'); }
  catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    throw Error('Optional check requires a local TypeScript installation or a kit exported with --typescript. No package is downloaded. API, guide, version and types work without TypeScript.');
  }
}

export async function checkProject(input, { uses = [], root = sourceRoot, compiler = localCompiler } = {}) {
  const version = projectVersion(input, { uses, root });
  if (input.sdk === '1.2') {
    const { buildSDKPreview } = await import('../../../mini-games/build.mjs');
    buildSDKPreview(input);
  } else {
    const { compile } = await import('./project.mjs');
    compile(input);
  }
  const catalog = loadCatalog(input.sdk, { root }), ts = compiler();
  const options = {
    allowJs: true, checkJs: true, noEmit: true, resolveJsonModule: true,
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    types: [], lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'], skipLibCheck: false,
  };
  const lib = dirname(ts.getDefaultLibFilePath(options));
  const base = resolve('/toymix-author-virtual'), dir = join(base, 'examples', 'project');
  const files = new Map(Object.entries(input.files).map(([name, value]) => [join(dir, name), value]));
  const declarationPath = join(base, 'sdk', input.sdk, 'godot.d.ts');
  files.set(join(base, 'package.json'), '{"type":"commonjs"}');
  files.set(declarationPath, catalog.declarations);
  const globals = join(base, 'host.d.ts');
  files.set(globals, "declare const wx: import('./sdk/" + input.sdk + "/godot').ToymixHost;\n");
  const folders = new Set([base, lib]);
  for (const file of files.keys()) for (let d = dirname(file); d.startsWith(base); d = dirname(d)) folders.add(d);
  function read(file) {
    const full = resolve(file);
    if (!files.has(full) && dirname(full) === lib && /^lib\.[a-z0-9.]+\.d\.ts$/.test(basename(full))) {
      try { files.set(full, readFileSync(full, 'utf8')); } catch { return undefined; }
    }
    return files.get(full);
  }
  const host = {
    getDefaultLibFileName: (opts) => ts.getDefaultLibFilePath(opts),
    getCurrentDirectory: () => dir, getCanonicalFileName: (file) => file,
    useCaseSensitiveFileNames: () => true, getNewLine: () => '\n',
    directoryExists: (path) => folders.has(resolve(path)), getDirectories: () => [],
    fileExists: (path) => read(path) !== undefined, readFile: read,
    getSourceFile(file, opts) {
      const source = read(file);
      return source === undefined ? undefined : ts.createSourceFile(file, source, opts, true);
    },
    writeFile() { assert.fail('Type checking cannot write files'); },
  };
  const names = [...files.keys()].filter((name) => name.endsWith('.js'));
  const program = ts.createProgram([...names, declarationPath, globals], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program).map((d) => {
    const pos = d.file?.getLineAndCharacterOfPosition(d.start ?? 0);
    return { file: d.file ? relative(dir, d.file.fileName).replaceAll('\\', '/') : null,
      line: pos ? pos.line + 1 : null, column: pos ? pos.character + 1 : null,
      code: 'TS' + d.code, message: ts.flattenDiagnosticMessageText(d.messageText, '\n') };
  });
  return { id: input.id, ...version, typescript: ts.version, files: names.length, diagnostics };
}
