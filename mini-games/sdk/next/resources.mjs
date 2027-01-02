import assert from 'node:assert/strict';
export const assetLimits = Object.freeze({ files: 96, fileBytes: 16 * 1024 * 1024, totalBytes: 48 * 1024 * 1024 });
export const largeAssetLimits = Object.freeze({ files: 96, fileBytes: 128 * 1024 * 1024, totalBytes: 128 * 1024 * 1024 });
export class AssetFacts {
  constructor({ bytes, sha256 }) {
    assert(Number.isSafeInteger(bytes) && bytes > 0 && /^[0-9a-f]{64}$/.test(sha256), 'Invalid asset facts');
    this.length = bytes; this.sha256 = sha256;
  }
}
const assetSize = (body) => typeof body === 'string' ? Math.floor(body.length / 4) * 3 - (body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0) : body?.length ?? 0;
export function needsLargeHost(assets = {}) {
  const sizes = Object.values(assets).map(assetSize);
  return sizes.some((size) => size > assetLimits.fileBytes) || sizes.reduce((sum, size) => sum + size, 0) > assetLimits.totalBytes;
}
export const assetPath = /^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpg|jpeg|webp|wav|mp3|bin)$/;
export const assetTypes = Object.freeze({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', wav: 'audio/wav', mp3: 'audio/mpeg', bin: 'application/octet-stream' });
function dimensions(w, h) {
  assert(Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0 && w <= 8192 && h <= 8192 && w * h <= 16777216, 'Image dimensions exceed resource limits');
}
export function validateAsset(path, bytes, limits = largeAssetLimits) {
  assert(typeof path === 'string' && path.length <= 160 && assetPath.test(path), 'Invalid asset path ' + path);
  assert((Buffer.isBuffer(bytes) || bytes instanceof AssetFacts) && bytes.length > 0 && bytes.length <= limits.fileBytes, path + ': resource must be 1 byte to ' + limits.fileBytes / 1048576 + ' MiB');
  const ext = path.split('.').at(-1);
  if (bytes instanceof AssetFacts) return { path, bytes: bytes.length, type: assetTypes[ext] };
  const text = (start, end) => bytes.toString('ascii', start, end);
  if (ext === 'png') {
    assert(bytes.length >= 45 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])), path + ': invalid PNG');
    assert(text(12, 16) === 'IHDR' && bytes.readUInt32BE(8) === 13, path + ': invalid PNG header');
    dimensions(bytes.readUInt32BE(16), bytes.readUInt32BE(20));
    let offset = 8, data = false, ended = false;
    while (offset + 12 <= bytes.length) {
      const size = bytes.readUInt32BE(offset), kind = text(offset + 4, offset + 8);
      assert(size <= bytes.length - offset - 12, path + ': truncated PNG');
      if (kind === 'IDAT') data = true;
      offset += size + 12;
      if (kind === 'IEND') { assert(size === 0 && offset === bytes.length, path + ': invalid PNG end'); ended = true; break; }
    }
    assert(data && ended, path + ': incomplete PNG');
  } else if (ext === 'jpg' || ext === 'jpeg') {
    assert(bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes.at(-2) === 255 && bytes.at(-1) === 217, path + ': invalid JPEG');
    let i = 2, sized = false;
    while (i + 4 < bytes.length) {
      assert(bytes[i++] === 255, path + ': invalid JPEG marker');
      while (bytes[i] === 255) i++;
      const marker = bytes[i++];
      if (marker === 218 || marker === 217) break;
      const size = bytes.readUInt16BE(i);
      assert(size >= 2 && i + size <= bytes.length, path + ': truncated JPEG');
      if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) {
        assert(size >= 8, path + ': invalid JPEG dimensions');
        dimensions(bytes.readUInt16BE(i + 5), bytes.readUInt16BE(i + 3)); sized = true;
      }
      i += size;
    }
    assert(sized, path + ': missing JPEG dimensions');
  } else if (ext === 'webp') {
    assert(bytes.length >= 30 && text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP' && bytes.readUInt32LE(4) + 8 === bytes.length, path + ': invalid WebP');
    const kind = text(12, 16), size = bytes.readUInt32LE(16);
    assert(size <= bytes.length - 20, path + ': truncated WebP');
    if (kind === 'VP8X') dimensions(1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3));
    else if (kind === 'VP8L') {
      assert(bytes[20] === 47 && size >= 5, path + ': invalid lossless WebP');
      const bits = bytes.readUInt32LE(21); dimensions((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1);
    } else {
      assert(kind === 'VP8 ' && size >= 10 && bytes.subarray(23,26).equals(Buffer.from([157,1,42])), path + ': invalid WebP frame');
      dimensions(bytes.readUInt16LE(26) & 16383, bytes.readUInt16LE(28) & 16383);
    }
  } else if (ext === 'wav') {
    assert(bytes.length >= 44 && text(0, 4) === 'RIFF' && text(8, 12) === 'WAVE' && bytes.readUInt32LE(4) + 8 === bytes.length, path + ': invalid WAV');
    let i = 12, format = false, data = false, alignment = 0, payload = 0;
    while (i + 8 <= bytes.length) {
      const size = bytes.readUInt32LE(i + 4), kind = text(i, i + 4);
      assert(size <= bytes.length - i - 8, path + ': truncated WAV');
      if (kind === 'fmt ') {
        assert(size >= 16 && [1,3].includes(bytes.readUInt16LE(i + 8)) && [1,2].includes(bytes.readUInt16LE(i + 10)), path + ': use PCM/float mono or stereo WAV');
        assert(bytes.readUInt32LE(i + 12) >= 8000 && bytes.readUInt32LE(i + 12) <= 192000, path + ': invalid sample rate');
        const encoding = bytes.readUInt16LE(i + 8), channels = bytes.readUInt16LE(i + 10), rate = bytes.readUInt32LE(i + 12), bits = bytes.readUInt16LE(i + 22);
        alignment = channels * bits / 8;
        assert((encoding === 1 ? [8,16,24,32] : [32,64]).includes(bits) && bytes.readUInt16LE(i + 20) === alignment && bytes.readUInt32LE(i + 16) === rate * alignment, path + ': invalid WAV sample layout');
        format = true;
      }
      if (kind === 'data' && size > 0) { data = true; payload += size; }
      i += 8 + size + (size & 1);
    }
    assert(format && data && payload % alignment === 0 && i === bytes.length, path + ': incomplete WAV');
  } else if (ext === 'mp3') {
    let start = 0;
    if (text(0, 3) === 'ID3') {
      assert(bytes.length >= 10 && [...bytes.subarray(6,10)].every((v) => v < 128), path + ': invalid ID3');
      start = 10 + [...bytes.subarray(6,10)].reduce((size, v) => size * 128 + v, 0);
    }
    assert(start + 4 <= bytes.length && bytes[start] === 255 && (bytes[start+1] & 224) === 224 && (bytes[start+1] & 6) !== 0 && (bytes[start+2] & 240) !== 240 && (bytes[start+2] & 240) !== 0 && (bytes[start+2] & 12) !== 12, path + ': invalid MP3 frame');
  } else if (text(0, 4) === 'glTF') {
    assert(bytes.length >= 20 && bytes.readUInt32LE(4) === 2 && bytes.readUInt32LE(8) === bytes.length, path + ': invalid GLB');
    let offset = 12, count = 0;
    while (offset + 8 <= bytes.length) {
      const size = bytes.readUInt32LE(offset), kind = bytes.readUInt32LE(offset + 4);
      assert(size % 4 === 0 && size <= bytes.length - offset - 8, path + ': truncated GLB');
      if (count++ === 0) { assert(kind === 0x4e4f534a, path + ': GLB JSON must be first'); assert(size <= 16 * 1024 * 1024, path + ': the JSON of a GLB holds at most 16 MiB'); JSON.parse(bytes.toString('utf8', offset + 8, offset + 8 + size)); }
      offset += 8 + size;
    }
    assert(count > 0 && offset === bytes.length, path + ': incomplete GLB');
  }
  return { path, bytes: bytes.length, type: assetTypes[ext] };
}
export function decodeAssets(input = {}, limits = largeAssetLimits) {
  assert(input && typeof input === 'object' && !Array.isArray(input), 'assets must be a base64 map');
  assert(Object.keys(input).length <= limits.files, 'At most 96 assets');
  const files = {}; let total = 0;
  for (const [path, body] of Object.entries(input)) {
    const facts = body instanceof AssetFacts;
    assert(facts || typeof body === 'string' && body.length > 0 && body.length <= 4 * Math.ceil(limits.fileBytes / 3) && body.length % 4 === 0, path + ': expected canonical base64');
    const bytes = facts ? body : Buffer.from(body, 'base64');
    assert(facts || bytes.toString('base64') === body, path + ': expected canonical base64');
    validateAsset(path, bytes, limits);
    total += bytes.length; assert(total <= limits.totalBytes, 'Assets exceed ' + limits.totalBytes / 1048576 + ' MiB');
    files[path] = bytes;
  }
  return files;
}
export function assetManifest(files, limits = largeAssetLimits) {
  let total = 0;
  const rows = Object.keys(files).filter((path) => assetPath.test(path)).sort().map((path) => {
    total += files[path].length; return validateAsset(path, files[path], limits);
  });
  assert(rows.length <= limits.files && total <= limits.totalBytes, 'Asset count or total exceeds budget');
  return rows;
}
