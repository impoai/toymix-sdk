import assert from 'node:assert/strict';

const registryEntry = `'use strict';
const groups = require('./modules.json');
for (const [group, names] of Object.entries(groups)) {
  const api = require('./' + group);
  for (const name of names) exports[name] = api[name];
}`;

function sourceTokens(source, fail) {
  const output = [];
  const quoted = (start, quote) => {
    let i = start + 1;
    while (i < source.length) {
      if (source[i] === '\\') { i += 2; continue; }
      if (source[i] === quote) return i + 1;
      i++;
    }
    fail('Unterminated source literal', start);
  };
  const scan = (start, templateExpression = false) => {
    let regexAllowed = true, braces = 0;
    for (let i = start; i < source.length;) {
      const c = source[i], n = source[i + 1];
      if (templateExpression && c === '}' && braces === 0) return i + 1;
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && n === '/') {
        while (i < source.length && source[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && n === '*') {
        const end = source.indexOf('*/', i + 2);
        if (end < 0) fail('Unterminated source comment', i);
        i = end + 2; continue;
      }
      if (c === '`') {
        let j = i + 1, ended = false;
        while (j < source.length) {
          if (source[j] === '\\') { j += 2; continue; }
          if (source[j] === '`') { j++; ended = true; break; }
          if (source[j] === '$' && source[j + 1] === '{') { j = scan(j + 2, true); continue; }
          j++;
        }
        if (!ended) fail('Unterminated source template', i);
        output.push({ kind: 'template', value: '', start: i });
        i = j; regexAllowed = false; continue;
      }
      if (c === '"' || c === "'") {
        const end = quoted(i, c), value = source.slice(i + 1, end - 1);
        output.push({ kind: 'literal', value, start: i });
        i = end; regexAllowed = false; continue;
      }
      if (c === '/' && regexAllowed) {
        let j = i + 1, bracket = false, ended = false;
        while (j < source.length) {
          if (source[j] === '\\') { j += 2; continue; }
          if (source[j] === '[') bracket = true;
          if (source[j] === ']') bracket = false;
          if (source[j] === '/' && !bracket) { j++; ended = true; break; }
          if (source[j] === '\n') fail('Unterminated source regex', i);
          j++;
        }
        if (!ended) fail('Unterminated source regex', i);
        while (/[a-z]/i.test(source[j] ?? '') && j < source.length) j++;
        output.push({ kind: 'regex', value: source.slice(i, j), start: i });
        i = j; regexAllowed = false; continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        const start = i++;
        while (i < source.length && /[\w$]/.test(source[i])) i++;
        const value = source.slice(start, i);
        output.push({ kind: 'word', value, start });
        regexAllowed = ['return', 'throw', 'case', 'delete', 'void', 'typeof', 'instanceof', 'in', 'of', 'yield', 'await', 'else', 'do'].includes(value);
        continue;
      }
      output.push({ kind: 'punctuation', value: c, start: i });
      if (c === '{') braces++;
      if (c === '}') braces--;
      regexAllowed = /[=([{,:;!?&|+*%<>~^-]/.test(c);
      i++;
    }
    if (templateExpression) fail('Unterminated template expression', start);
    return source.length;
  };
  scan(0);
  return output;
}

export function kitDependencies(source, { file = '<source>', registryModules, allowDynamicRequire = false, onDependency } = {}) {
  const location = (offset = 0) => {
    const before = source.slice(0, offset), line = before.split('\n').length;
    const lineStart = before.lastIndexOf('\n') + 1, column = offset - lineStart + 1;
    const end = source.indexOf('\n', offset);
    const context = source.slice(Math.max(lineStart, offset - 40), Math.min(end < 0 ? source.length : end, offset + 100)).trim();
    return file + ':' + line + ':' + column + ' near ' + JSON.stringify(context);
  };
  const fail = (message, offset) => assert.fail(message + ' at ' + location(offset));
  const ts = sourceTokens(source, fail), found = [];
  const add = (request, token) => { found.push(request); onDependency?.(request, location(token?.start)); };
  if (registryModules !== undefined) {
    if (file !== 'mini-games/sdk/1.2/godot.js') fail('Registry expansion requires the pinned SDK entry', 0);
    const expected = sourceTokens(registryEntry, fail);
    const different = ts.findIndex((token, i) => token.kind !== expected[i]?.kind || token.value !== expected[i]?.value);
    if (different >= 0 || ts.length !== expected.length) fail('Unreviewed registry loader structure', ts[different < 0 ? ts.length - 1 : different]?.start);
    if (!registryModules || typeof registryModules !== 'object' || Array.isArray(registryModules) || !Object.keys(registryModules).length) fail('Invalid pinned module registry', 0);
    const symbols = new Set();
    for (const [name, exports] of Object.entries(registryModules)) {
      if (!/^[a-z0-9]+$/.test(name) || !Array.isArray(exports)) fail('Invalid pinned module registry entry ' + name, 0);
      for (const symbol of exports) {
        if (typeof symbol !== 'string' || !/^[A-Za-z_]\w*$/.test(symbol) || symbols.has(symbol)) fail('Invalid or duplicate pinned registry export ' + symbol, 0);
        symbols.add(symbol);
      }
    }
    add('./modules.json', ts.find((token, i) => token.kind === 'word' && token.value === 'require' && ts[i + 2]?.value === './modules.json'));
    const dynamic = ts.find((token, i) => token.value === 'require' && ts[i + 2]?.value === './');
    for (const name of Object.keys(registryModules).sort()) add('./' + name, dynamic);
    return [...new Set(found)];
  }
  const literal = (token, statement) => {
    if (token?.kind !== 'literal' || token.value.includes('\\')) fail('Dependencies need plain literal paths', statement.start);
    add(token.value, statement);
  };
  for (let i = 0; i < ts.length; i++) {
    const token = ts[i];
    if (token.kind !== 'word') continue;
    if ((token.value === 'require' || token.value === 'import') && ts[i + 1]?.value === '(') {
      if (ts[i + 2]?.kind === 'literal' && ts[i + 3]?.value === ')') literal(ts[i + 2], token);
      else {
        const request = ts.slice(i + 2, i + 8).map((t) => [t.kind, t.value]);
        const metadataRule = [['literal', './'], ['punctuation', '+'], ['word', 'metadata'], ['punctuation', '.'], ['word', 'rules'], ['punctuation', ')']];
        if (!(token.value === 'require' && allowDynamicRequire && JSON.stringify(request) === JSON.stringify(metadataRule))) fail('Unreviewed dynamic dependency', token.start);
      }
      continue;
    }
    if (token.value === 'import' && ts[i + 1]?.kind === 'literal') { literal(ts[i + 1], token); continue; }
    if ((token.value === 'import' && ts[i + 1]?.value !== '.') || (token.value === 'export' && ['{', '*'].includes(ts[i + 1]?.value))) {
      for (let j = i + 1; j < ts.length && ts[j].value !== ';'; j++) {
        if (ts[j].value === 'from' && ts[j].kind === 'word') { literal(ts[j + 1], token); break; }
      }
    }
  }
  return [...new Set(found)];
}
