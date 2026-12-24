import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { kitArchive } from '../scripts/mini-games/sdk-next/kit.mjs';

const root = new URL('../', import.meta.url), bytes = readFileSync(new URL('KIT-MANIFEST.json', root));
const manifest = JSON.parse(bytes), meta = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
assert(manifest.version === meta.version && /^\d+\.\d+\.\d+$/.test(meta.version), 'Release version mismatch');
assert(/^[a-f0-9]{40}$/.test(manifest.sourceCommit), 'Missing source provenance');
if (process.env.GITHUB_REF_NAME) assert(process.env.GITHUB_REF_NAME === 'v' + meta.version, 'Release tag mismatch');
const digest = body => createHash('sha256').update(body).digest('hex');
const files = new Map();
for (const file of manifest.files) {
  assert(/^[a-zA-Z0-9_./-]+$/.test(file.path) && !file.path.startsWith('/') && !file.path.split('/').some(p => p === '..' || p === '.' || !p), 'Unsafe manifest path');
  assert(!files.has(file.path), 'Duplicate manifest path');
  const path = new URL(file.path, root), stat = lstatSync(path);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size === file.bytes, 'Release file size mismatch: ' + file.path);
  const body = readFileSync(path);
  assert(digest(body) === file.sha256, 'Release file digest mismatch: ' + file.path);
  files.set(file.path, body);
}
files.set('KIT-MANIFEST.json', bytes);
const body = gzipSync(kitArchive(files), { level: 9 }), name = 'toymix-sdk-' + meta.version + '.tar.gz';
// RFC 1952 OS byte. Use the release runner's Unix value on every build host.
body[9] = 3;
const output = resolve('dist'); mkdirSync(output, { recursive: true });
writeFileSync(resolve(output, name), body, { flag: 'wx' });
writeFileSync(resolve(output, 'SHA256SUMS'), digest(body) + '  ' + name + '\n', { flag: 'wx' });
writeFileSync(resolve(output, 'KIT-MANIFEST.json'), bytes, { flag: 'wx' });
console.log(JSON.stringify({ version: meta.version, sdk: manifest.sdk, sourceCommit: manifest.sourceCommit, files: files.size, bytes: body.length, sha256: digest(body) }));
