import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const sourceRoot = fileURLToPath(new URL('../../../', import.meta.url));
export const versions = Object.freeze({ '1.2': 3, '1.3': 4, '1.4': 5, '1.5': 6, '2.0': 7 });
export function requireVersion(sdk) {
  assert(typeof sdk === 'string' && Object.hasOwn(versions, sdk), 'Unsupported exact SDK version: ' + String(sdk));
  return versions[sdk];
}

export function readSource(root, name) {
  assert(!name.includes('\\') && !name.split('/').some((s) => !s || s === '.' || s === '..'), 'Invalid source path');
  const full = resolve(root, name), base = realpathSync(root);
  const rel = relative(base, realpathSync(full));
  assert(rel && rel !== '..' && !rel.startsWith('..' + sep) && !rel.startsWith(sep), 'Source escapes root: ' + name);
  let current = resolve(root);
  for (const part of name.split('/')) {
    current = resolve(current, part);
    assert(!lstatSync(current).isSymbolicLink(), 'Symlink source: ' + name);
  }
  assert(lstatSync(full).isFile(), 'Expected regular source: ' + name);
  return readFileSync(full, 'utf8');
}

export function availableVersion(root = sourceRoot) {
  if (!existsSync(resolve(root, 'KIT-MANIFEST.json'))) return '2.0';
  const manifest = JSON.parse(readSource(root, 'KIT-MANIFEST.json'));
  assert(manifest.format === 1, 'Unsupported kit manifest');
  requireVersion(manifest.sdk);
  return manifest.sdk;
}

export function tokens(source) {
  const result = [];
  for (let i = 0; i < source.length;) {
    const start = i, c = source[i], n = source[i + 1];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && n === '/') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && n === '*') {
      const end = source.indexOf('*/', i + 2);
      assert(end >= 0, 'Unterminated comment');
      i = end + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      i++;
      while (i < source.length && source[i] !== c) {
        if (source[i] === '\\') i++;
        i++;
      }
      assert(i < source.length, 'Unterminated literal');
      result.push({ value: source.slice(start, ++i), start, end: i });
      continue;
    }
    if (/[\w$]/.test(c)) while (i < source.length && /[\w$]/.test(source[i])) i++;
    else i++;
    result.push({ value: source.slice(start, i), start, end: i });
  }
  return result;
}

function segments(source, delimiter) {
  const ts = tokens(source), parts = [];
  let depth = 0, start = 0;
  for (const t of ts) {
    if ('{(['.includes(t.value)) depth++;
    if ('})]'.includes(t.value)) depth--;
    assert(depth >= 0, 'Unbalanced declaration');
    if (depth === 0 && t.value === delimiter) {
      parts.push(source.slice(start, t.end).trim()); start = t.end;
    }
  }
  assert(depth === 0, 'Unbalanced declaration');
  if (source.slice(start).trim()) parts.push(source.slice(start).trim());
  return parts;
}

function memberInfo(source) {
  const ts = tokens(source), values = ts.map((t) => t.value);
  let i = 0, isStatic = false;
  const identifier = (value) => typeof value === 'string' && /^[A-Za-z_$][\w$]*$/.test(value);
  while (['static', 'readonly', 'abstract', 'declare', 'public', 'private', 'protected', 'override'].includes(values[i]) && (identifier(values[i + 1]) || values[i + 1] === '[')) {
    if (values[i] === 'static') isStatic = true;
    i++;
  }
  let accessor = null;
  if (['get', 'set'].includes(values[i]) && identifier(values[i + 1]) && values[i + 2] === '(') {
    accessor = values[i]; i++;
  }
  if (values[i] === '[') {
    const end = values.indexOf(']', i), colon = values.indexOf(':', i);
    assert(end > colon && colon > i, 'Unsupported computed member: ' + source);
    const key = 'index:' + values.slice(colon + 1, end).join(' ');
    return { source, key, method: false, signature: key, normalized: values.join(' ') };
  }
  const name = values[i];
  assert(typeof name === 'string' && /^[\w$]+$/.test(name), 'Unsupported declaration member: ' + source);
  const key = (isStatic ? 'static:' : '') + name;
  const afterName = values[i + 1] === '?' ? i + 2 : i + 1;
  const call = values.indexOf('(', afterName);
  const method = ['(', '<'].includes(values[afterName]) || name === 'constructor';
  let signature = key;
  const normalized = [...values];
  if (method && call >= 0) {
    let depth = 1, braces = 0, brackets = 0, angles = 0, j = call + 1;
    while (depth && j < values.length) {
      if (depth === 1 && braces === 0 && brackets === 0 && angles === 0 && /^[A-Za-z_$][\w$]*$/.test(values[j])) {
        const colon = values[j + 1] === '?' ? j + 2 : j + 1;
        if (values[colon] === ':') { normalized[j] = ''; normalized[colon] = ''; }
      }
      if (values[j] === '{') braces++;
      if (values[j] === '}') braces--;
      if (values[j] === '[') brackets++;
      if (values[j] === ']') brackets--;
      if (values[j] === '<') angles++;
      if (values[j] === '>' && values[j - 1] !== '=') angles--;
      if (values[j] === '(') depth++;
      if (values[j] === ')') depth--;
      j++;
    }
    signature += ':' + normalized.slice(afterName, j).filter(Boolean).join(' ');
  }
  return { source, key, method, accessor, signature, normalized: normalized.filter(Boolean).join(' ') };
}

function memberConflict(left, right) {
  if (left.accessor || right.accessor) return !left.accessor || !right.accessor || left.accessor === right.accessor;
  return !left.method || !right.method || left.signature === right.signature;
}

function heritage(header) {
  const values = tokens(header).map((t) => t.value), bases = [];
  let depth = 0, active = false;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (value === '<') depth++;
    if (value === '>') depth--;
    if (depth) continue;
    if (value === 'implements') active = false;
    if (value === 'extends') { active = true; bases.push(values[i + 1]); }
    if (active && value === ',') bases.push(values[i + 1]);
  }
  return bases;
}

export function parseDeclarations(source, origin = 'declarations') {
  const ts = tokens(source), starts = [];
  let depth = 0;
  for (const t of ts) {
    if (t.value === 'export' && depth === 0) starts.push(t.start);
    if ('{(['.includes(t.value)) depth++;
    if ('})]'.includes(t.value)) depth--;
    assert(depth >= 0, 'Unbalanced declaration in ' + origin);
  }
  assert(depth === 0 && starts.length, 'Empty or unbalanced declarations: ' + origin);
  assert(tokens(source.slice(0, starts[0])).length === 0, 'Only exported declarations allowed: ' + origin);
  return starts.map((start, index) => {
    const body = source.slice(start, starts[index + 1] ?? source.length).trim();
    const match = /^export\s+(?:declare\s+)?(?:abstract\s+)?(class|interface|type|const|function)\s+([A-Za-z_$][\w$]*)\b/.exec(body);
    assert(match, 'Unsupported declaration in ' + origin + ': ' + body.slice(0, 80));
    const [, kind, name] = match;
    if (!['class', 'interface'].includes(kind)) return { name, kind, body, origin };
    const inner = tokens(body), open = inner.findIndex((t) => t.value === '{');
    assert(open >= 0, 'Missing declaration body: ' + name);
    let close = open, level = 1;
    while (level && ++close < inner.length) {
      if (inner[close].value === '{') level++;
      if (inner[close].value === '}') level--;
    }
    assert(level === 0, 'Unbalanced declaration: ' + name);
    const header = body.slice(0, inner[open].start).trim();
    const content = body.slice(inner[open].end, inner[close].start);
    const members = [];
    for (const member of segments(content, ';').map(memberInfo)) {
      const existing = members.filter((m) => m.key === member.key);
      if (existing.some((m) => m.normalized === member.normalized)) continue;
      assert(!existing.some((m) => memberConflict(m, member)), 'Conflicting SDK member ' + name + '.' + member.key);
      members.push(member);
    }
    return { name, kind, header, members, bases: heritage(header), origin };
  });
}

const runtimeKind = (d) => ['class', 'const', 'function'].includes(d.kind);
const render = (d) => d.members ? d.header + ' {\n' + d.members.map((m) => '  ' + m.source.trim()).join('\n') + '\n}' : d.body;

function substituteDeclarations(declarations, substitutions, fragments, ceiling) {
  const seen = new Set();
  for (const rule of substitutions) {
    assert(rule && /^[a-z0-9]+$/.test(rule.module) && typeof rule.symbol === 'string' && typeof rule.before === 'string' && typeof rule.after === 'string', 'Invalid type substitution');
    const since = requireVersion(rule.since);
    assert(since >= 4, 'Type substitutions require SDK 1.3 or newer');
    if (since > ceiling) continue;
    assert(fragments.some((f) => f.name === rule.module && requireVersion(f.since) <= ceiling), 'Substitution module unavailable: ' + rule.module);
    const key = [rule.symbol, rule.member ?? 'type'].join('/');
    assert(!seen.has(key), 'Duplicate type substitution ' + key); seen.add(key);
    const candidates = declarations.filter((d) => d.name === rule.symbol && (rule.member ? d.members?.some((m) => m.key === rule.member) : d.kind === 'type'));
    assert(candidates.length === 1, 'Substitution target missing or ambiguous: ' + key);
    const d = candidates[0], normalized = (s) => tokens(s).map((t) => t.value).join(' ');
    if (rule.member) {
      const members = d.members.filter((m) => m.key === rule.member);
      assert(members.length === 1 && members[0].normalized === memberInfo(rule.before).normalized, 'Substitution source changed: ' + key);
      const replacement = memberInfo(rule.after);
      assert(replacement.key === rule.member, 'Substitution changes member name: ' + key);
      d.members.splice(d.members.indexOf(members[0]), 1, replacement);
    } else {
      assert(normalized(d.body) === normalized(rule.before), 'Substitution source changed: ' + key);
      const replacement = parseDeclarations(rule.after, 'type substitution');
      assert(replacement.length === 1 && replacement[0].kind === 'type' && replacement[0].name === d.name, 'Substitution changes type identity: ' + key);
      d.body = replacement[0].body;
    }
  }
  return declarations;
}

export function composeCatalog({ sdk, baseSource, baseModules, fragments = [], overrides = [], substitutions = [] }) {
  const ceiling = requireVersion(sdk), types = new Map(), modules = Object.create(null), rules = new Map(), used = new Set();
  for (const rule of overrides) {
    assert(rule && /^[a-z0-9]+$/.test(rule.module) && typeof rule.symbol === 'string' && typeof rule.member === 'string', 'Invalid override rule');
    const since = requireVersion(rule.since);
    assert(since >= 4, 'Type overrides require SDK 1.3 or newer');
    if (since > ceiling) continue;
    const key = [rule.module, rule.symbol, rule.member].join('/');
    assert(!rules.has(key), 'Duplicate override rule ' + key); rules.set(key, rule);
  }
  function add(d, module, since) {
    const entry = types.get(d.name);
    if (!entry) { types.set(d.name, { name: d.name, since, module, declarations: [d] }); return; }
    if (d.kind === 'class' && since === '1.2' && entry.declarations.every((p) => p.kind === 'interface')) {
      entry.declarations.push(d); return;
    }
    assert(d.kind === 'interface' && entry.declarations.some((p) => ['class', 'interface'].includes(p.kind)), 'Duplicate SDK symbol ' + d.name + ' in ' + d.origin);
    for (const member of d.members) {
      const key = [module, d.name, member.key].join('/');
      const existing = entry.declarations.flatMap((p) => p.members ?? []).filter((m) => m.key === member.key);
      if (rules.has(key) && !used.has(key)) {
        assert(existing.length, 'Override target missing: ' + key);
        for (const p of entry.declarations) if (p.members) p.members = p.members.filter((m) => m.key !== member.key);
        const target = entry.declarations.find((p) => p.kind === 'class') ?? entry.declarations[0];
        target.members.push(...d.members.filter((m) => m.key === member.key));
        used.add(key);
        continue;
      }
      if (rules.has(key)) continue;
      if (existing.some((m) => m.normalized === member.normalized)) continue;
      assert(!existing.some((m) => memberConflict(m, member)), 'Conflicting SDK member ' + d.name + '.' + member.key + '; add an explicit override rule');
      assert(!member.key.startsWith('static:') && member.key !== 'constructor', 'Static/constructor additions require an override rule: ' + d.name + '.' + member.key);
      const target = entry.declarations.find((p) => p.kind === 'class');
      if (target) target.members.push(member);
      else entry.declarations[0].members.push(member);
    }
    if (d.bases.length && !entry.declarations.some((p) => p.header === d.header)) entry.declarations.push({ ...d, members: [] });
  }
  for (const [name, exports] of Object.entries(baseModules)) modules[name] = [...exports];
  const owner = new Map();
  for (const [module, names] of Object.entries(modules)) for (const name of names) {
    assert(!owner.has(name), 'Duplicate SDK export ' + name); owner.set(name, module);
  }
  const baseline = substituteDeclarations(parseDeclarations(baseSource, '1.2/godot.d.ts'), substitutions, fragments, ceiling);
  for (const d of baseline) add(d, owner.get(d.name) ?? null, '1.2');
  const seen = new Set();
  for (const f of [...fragments].sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    assert(/^[a-z0-9]+$/.test(f.name) && Array.isArray(f.exports), 'Invalid registry module');
    assert(!seen.has(f.name), 'Duplicate SDK module ' + f.name); seen.add(f.name);
    if (requireVersion(f.since) > ceiling) continue;
    modules[f.name] ??= [];
    for (const name of f.exports) {
      assert(/^[A-Za-z_]\w*$/.test(name) && !owner.has(name), 'Duplicate or invalid SDK export ' + name);
      owner.set(name, f.name); modules[f.name].push(name);
    }
    assert(typeof f.source === 'string', 'Missing declaration source for ' + f.name);
    const declarations = f.source.trim() ? parseDeclarations(f.source, 'types/' + f.name + '.d.ts') : [];
    assert(declarations.length || !f.exports.length, 'Missing declarations for ' + f.name);
    for (const d of declarations) {
      if (runtimeKind(d)) assert(owner.get(d.name) === f.name, 'Unregistered runtime declaration ' + d.name);
      add(d, f.name, f.since);
    }
  }
  for (const [name, module] of owner) {
    assert(types.has(name) && types.get(name).declarations.some(runtimeKind), 'Missing runtime declaration for ' + module + '.' + name);
  }
  for (const entry of types.values()) for (const d of entry.declarations) {
    if (runtimeKind(d)) assert(owner.has(entry.name), 'Unregistered runtime declaration ' + entry.name);
  }
  for (const key of rules.keys()) assert(used.has(key), 'Unused override rule ' + key);
  const declarations = [...types.values()].flatMap((e) => e.declarations.map(render)).join('\n\n') + '\n';
  return { sdk, minRuntime: ceiling, modules, types, declarations };
}

export function loadCatalog(sdk, { root = sourceRoot } = {}) {
  const available = availableVersion(root);
  sdk ??= available;
  requireVersion(sdk);
  assert(versions[sdk] <= versions[available], 'SDK ' + sdk + ' exceeds this kit (' + available + ')');
  const read = (name) => readSource(root, name);
  const baseSource = read('mini-games/sdk/1.2/godot.d.ts');
  const baseModules = JSON.parse(read('mini-games/sdk/1.2/modules.json'));
  const fragments = [];
  if (sdk !== '1.2') {
    const registry = 'mini-games/sdk/next/registry';
    for (const file of readdirSync(resolve(root, registry)).sort()) {
      assert(/^[a-z0-9-]+\.json$/.test(file), 'Unexpected registry file ' + file);
      const rows = JSON.parse(read(registry + '/' + file));
      assert(Array.isArray(rows), 'Registry fragment must be an array');
      for (const row of rows) {
        assert(row && /^[a-z0-9]+$/.test(row.name) && Array.isArray(row.exports), 'Invalid registry row');
        const selected = requireVersion(row.since) <= versions[sdk];
        const path = 'mini-games/sdk/next/types/' + row.name + '.d.ts';
        fragments.push({ ...row, source: selected && (row.exports.length || existsSync(resolve(root, path))) ? read(path) : '' });
      }
    }
  }
  const rules = 'scripts/mini-games/sdk-next/types-overrides.json';
  const overrides = existsSync(resolve(root, rules)) ? JSON.parse(read(rules)) : [];
  const replacements = 'scripts/mini-games/sdk-next/types-substitutions.json';
  const substitutions = existsSync(resolve(root, replacements)) ? JSON.parse(read(replacements)) : [];
  return composeCatalog({ sdk, baseSource, baseModules, fragments, overrides, substitutions });
}

export function apiText(catalog, names, { inherited = false } = {}) {
  const wanted = new Set(names.flatMap((n) => catalog.modules[n] ?? [n]));
  const found = [];
  for (const name of wanted) {
    const entry = catalog.types.get(name);
    assert(entry, 'Unknown API ' + name + ' in SDK ' + catalog.sdk);
    found.push(entry.declarations.map(render).join('\n'));
    if (inherited) for (const d of entry.declarations) for (const base of d.bases ?? []) wanted.add(base);
  }
  return found.join('\n\n');
}

export function findAPI(catalog, query) {
  assert(typeof query === 'string' && query.trim(), 'Expected an API search term');
  const [prefix, member] = query.trim().replace(/\(\)$/, '').toLowerCase().split('.', 2);
  const hits = [];
  for (const e of catalog.types.values()) {
    const name = e.name.toLowerCase(), body = e.declarations.map(render).join('\n').toLowerCase(), term = member ?? prefix;
    const members = e.declarations.flatMap((d) => d.members ?? []);
    const rank = member !== undefined ? (name === prefix && members.some((m) => m.key.toLowerCase() === term) ? 0 : -1)
      : name === term ? 0 : name.startsWith(term) ? 1 : name.includes(term) ? 2 : e.module?.includes(term) ? 3 : body.includes(term) ? 4 : -1;
    if (rank >= 0) hits.push({ name: e.name, module: e.module, since: e.since, rank });
  }
  return hits.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'en'));
}

export function minimumVersion(symbols, options = {}) {
  assert(symbols.length, 'Provide at least one API or module');
  const ceiling = versions[availableVersion(options.root)];
  for (const sdk of Object.keys(versions)) {
    if (versions[sdk] > ceiling) break;
    const catalog = loadCatalog(sdk, options);
    if (symbols.every((s) => Object.hasOwn(catalog.modules, s) || catalog.types.has(s) || findAPI(catalog, s).some((h) => h.rank === 0))) return { sdk, minRuntime: versions[sdk] };
  }
  throw Error('Unknown APIs: ' + symbols.join(', '));
}

export function projectVersion(input, { uses = [], ...options } = {}) {
  const entry = input.files?.['play.js'];
  assert(typeof entry === 'string', 'Project needs play.js');
  const match = /^(?:\s*['"]use strict['"]\s*;)?\s*const\s*\{([^{};]+)\}\s*=\s*require\(\s*(['"])\.\.\/\.\.\/sdk\/(1\.2|1\.3|1\.4|1\.5|2\.0)\/godot\2\s*\)\s*;/.exec(entry);
  assert(match, 'play.js must start with one static named exact-version SDK import');
  const names = match[1].replace(/,\s*$/, '').split(',').map((raw) => {
    const spec = /^\s*([A-Za-z_]\w*)(?:\s*:\s*[A-Za-z_$][\w$]*)?\s*$/.exec(raw);
    assert(spec, 'Use static named SDK imports'); return spec[1];
  });
  assert(input.sdk === match[3] && input.minRuntime === requireVersion(input.sdk), 'Project SDK, runtime and play.js import must agree');
  const current = loadCatalog(input.sdk, options), runtime = new Set(Object.values(current.modules).flat());
  for (const name of names) assert(runtime.has(name), 'Unavailable runtime API ' + name + ' in SDK ' + input.sdk);
  const minimum = minimumVersion([...names, ...uses], options);
  assert(versions[input.sdk] >= minimum.minRuntime, 'Project needs SDK ' + minimum.sdk);
  if (Object.keys(input.assets ?? {}).length) assert(input.minRuntime >= 4, 'Binary assets require SDK 1.3/runtime 4');
  return { declared: { sdk: input.sdk, minRuntime: input.minRuntime }, minimum: Object.keys(input.assets ?? {}).length && minimum.minRuntime < 4 ? { sdk: '1.3', minRuntime: 4 } : minimum, imports: names, uses, memberInference: false };
}
