import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const senders = 4, stallMs = 60_000, tries = 6;
const mebibytes = (bytes) => (bytes / 1048576).toFixed(1) + ' MiB';

function storageAddress(value, origin) {
  const url = new URL(value);
  assert(!url.username && !url.password && (url.protocol === 'https:' || origin.startsWith('http:')), 'Unexpected storage address');
  return url.href;
}

export function cutAssets(assets, chunkBytes) {
  const table = {}, parts = new Map();
  for (const [path, body] of Object.entries(assets)) {
    const bytes = Buffer.from(body, 'base64'), chunks = [];
    for (let at = 0; at < bytes.length; at += chunkBytes) {
      const part = bytes.subarray(at, at + chunkBytes), sha256 = digest(part);
      chunks.push(sha256); parts.set(sha256, part);
    }
    table[path] = { bytes: bytes.length, sha256: digest(bytes), chunks };
  }
  return { table, parts };
}

export async function sendParts(parts, tickets, { origin, failed, fetcher = fetch, wait = delay, signal, report = () => {} }) {
  const total = [...parts.values()].reduce((sum, part) => sum + part.length, 0);
  let wanted = Infinity, idle = 0;
  for (;;) {
    const missing = await tickets();
    assert(Array.isArray(missing) && missing.every((row) => parts.has(row?.sha256)), 'Unexpected upload answer');
    if (!missing.length) return;
    if (missing.length < wanted) idle = 0;
    else if (++idle >= 3) throw failed('upload_stopped');
    wanted = missing.length;
    let left = missing.reduce((sum, row) => sum + parts.get(row.sha256).length, 0);
    report('Uploading ' + mebibytes(total) + ', ' + mebibytes(left) + ' left');
    const queue = [...missing], stop = new AbortController();
    const send = async () => {
      for (let row = queue.shift(); row; row = queue.shift()) {
        const part = parts.get(row.sha256);
        for (let attempt = 0; attempt < 3; attempt++) {
          const response = await fetcher(storageAddress(row.url, origin), { method: 'PUT', body: part, redirect: 'error', credentials: 'omit', headers: { 'Content-Type': row.headers?.['Content-Type'] ?? 'application/octet-stream' },
            signal: AbortSignal.any([stop.signal, ...(signal ? [signal] : []), AbortSignal.timeout(stallMs + Math.ceil(part.length / 32_768) * 1000)]) }).catch(() => undefined);
          if (signal?.aborted) throw failed('cancelled');
          await response?.body?.cancel().catch(() => {});
          if (response?.ok) { left -= part.length; report('Uploading ' + mebibytes(total) + ', ' + mebibytes(left) + ' left'); break; }
          if (response?.status === 403) return;
          await wait(1000 * 2 ** attempt, undefined, { signal });
        }
      }
    };
    try { await Promise.all(Array.from({ length: senders }, send)); } finally { stop.abort(); }
  }
}

export async function fetchPack(address, { origin, failed, fetcher = fetch, wait = delay, signal, report = () => {} }) {
  let { url, bytes: size, sha256 } = await address();
  assert(Number.isSafeInteger(size) && size > 0 && size <= 134_217_728 && /^[0-9a-f]{64}$/.test(sha256), 'Unexpected package answer');
  const bytes = Buffer.allocUnsafe(size);
  let at = 0;
  for (let attempt = 0; at < size; attempt++) {
    if (attempt >= tries) throw failed('download_stopped');
    const before = at, stall = new AbortController();
    let timer = setTimeout(() => stall.abort(), stallMs);
    try {
      const response = await fetcher(storageAddress(url, origin), { redirect: 'error', credentials: 'omit', cache: 'no-store', headers: at ? { Range: 'bytes=' + at + '-' } : {},
        signal: AbortSignal.any([stall.signal, ...(signal ? [signal] : [])]) });
      if (response.status === 403) {
        await response.body?.cancel();
        const next = await address();
        assert(next.sha256 === sha256 && next.bytes === size, 'The toy changed during the download. Run pull again');
        url = next.url; continue;
      }
      if (at && response.status === 200) at = 0;
      else if (at ? response.status !== 206 || response.headers.get('content-range') !== 'bytes ' + at + '-' + (size - 1) + '/' + size : response.status !== 200) throw failed('download_failed');
      for await (const part of response.body) {
        clearTimeout(timer); timer = setTimeout(() => stall.abort(), stallMs);
        assert(part.length <= size - at, 'The package is longer than expected');
        bytes.set(part, at); at += part.length;
      }
    } catch (error) {
      if (signal?.aborted) throw failed('cancelled');
      if (error?.code === 'ERR_ASSERTION') throw error;
    } finally { clearTimeout(timer); }
    if (at > before) attempt = 0;
    report('Downloaded ' + mebibytes(at) + ' of ' + mebibytes(size));
    if (at < size) await wait(1000 * 2 ** Math.min(attempt, 4), undefined, { signal });
  }
  assert(digest(bytes) === sha256, 'The downloaded package is damaged. Run pull again');
  return bytes;
}
