import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateAsset } from './resources.mjs';

export const posterNames = ['poster.jpg', 'poster.jpeg', 'poster.png'];
export const posterLimits = Object.freeze({ bytes: 1024 * 1024, minWidth: 480, maxWidth: 2160, minHeight: 800, maxHeight: 3840, minRatio: 0.5, maxRatio: 0.8 });
const advice = ' Use one still, upright picture: JPEG or PNG, at most 1 MiB, 480 to 2160 pixels wide, 800 to 3840 high, with a width of 0.5 to 0.8 of the height. 720 x 1280 is best.';
const frames = [0xc0, 0xc1, 0xc2];
const pngChunks = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT']);

function orientation(tiff) {
  const little = tiff.toString('latin1', 0, 2) === 'II';
  const short = (at) => at + 2 <= tiff.length ? little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at) : 0;
  if (tiff.length < 8 || short(2) !== 42) return 1;
  const start = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  for (let i = 0; i < short(start); i++) {
    const entry = start + 2 + i * 12;
    if (short(entry) === 0x0112) return short(entry + 8) >= 1 && short(entry + 8) <= 8 ? short(entry + 8) : 1;
  }
  return 1;
}

function orientationSegment(value) {
  const segment = Buffer.alloc(36);
  segment.writeUInt16BE(0xffe1, 0); segment.writeUInt16BE(34, 2);
  segment.write('Exif\0\0MM', 4, 'latin1');
  segment.writeUInt16BE(42, 12); segment.writeUInt32BE(8, 14); segment.writeUInt16BE(1, 18);
  segment.writeUInt16BE(0x0112, 20); segment.writeUInt16BE(3, 22); segment.writeUInt32BE(1, 24); segment.writeUInt16BE(value, 28);
  return segment;
}

function cleanJPEG(bytes) {
  const kept = [bytes.subarray(0, 2)];
  let i = 2, width = 0, height = 0, turn = 1, scanned = false;
  while (i + 1 < bytes.length) {
    assert(bytes[i] === 0xff, 'Damaged JPEG.');
    const marker = bytes[i + 1];
    if (marker === 0xff) { i++; continue; }
    if (marker === 0xd9) {
      assert(width && height && scanned, 'Incomplete JPEG.');
      kept.push(bytes.subarray(i, i + 2));
      if (turn > 1) kept.splice(1, 0, orientationSegment(turn));
      return { bytes: Buffer.concat(kept), type: 'image/jpeg', ...(turn > 4 ? { width: height, height: width } : { width, height }) };
    }
    assert(i + 4 <= bytes.length, 'Incomplete JPEG.');
    let end = i + 2 + bytes.readUInt16BE(i + 2);
    assert(end >= i + 4 && end <= bytes.length, 'Incomplete JPEG.');
    const segment = bytes.subarray(i, end), name = segment.toString('latin1', 4, 16);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      assert(frames.includes(marker) && segment.length >= 10 && segment[4] === 8 && [1, 3].includes(segment[9]), 'Save the JPEG as an ordinary RGB or gray picture.');
      height = segment.readUInt16BE(5); width = segment.readUInt16BE(7);
    }
    if (marker === 0xe1 && name.startsWith('Exif\0\0')) turn = orientation(segment.subarray(10));
    if (marker === 0xda) {
      scanned = true;
      while (end + 1 < bytes.length && !(bytes[end] === 0xff && bytes[end + 1] !== 0 && bytes[end + 1] !== 0xff && (bytes[end + 1] < 0xd0 || bytes[end + 1] > 0xd7))) end++;
    }
    const isPrivate = marker === 0xfe || (marker === 0xe0 && !name.startsWith('JFIF')) || (marker >= 0xe1 && marker <= 0xef && marker !== 0xee && !(marker === 0xe2 && name.startsWith('ICC_PROFILE')));
    if (!isPrivate) kept.push(bytes.subarray(i, end));
    i = end;
  }
  assert.fail('Incomplete JPEG.');
}

function cleanPNG(bytes) {
  validateAsset('assets/poster.png', bytes);
  const kept = [bytes.subarray(0, 8)];
  for (let i = 8; i < bytes.length;) {
    const end = i + 12 + bytes.readUInt32BE(i);
    if (pngChunks.has(bytes.toString('latin1', i + 4, i + 8))) kept.push(bytes.subarray(i, end));
    i = end;
  }
  return { bytes: Buffer.concat(kept), type: 'image/png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

export function readPoster(input, name = 'The poster') {
  try {
    assert(Buffer.isBuffer(input) && input.length > 0 && input.length <= posterLimits.bytes, 'It is empty or larger than 1 MiB.');
    const jpeg = input[0] === 0xff && input[1] === 0xd8, png = input.length >= 45 && input.readUInt32BE(0) === 0x89504e47;
    assert(jpeg || png, 'It is not a JPEG or PNG file.');
    const poster = jpeg ? cleanJPEG(input) : cleanPNG(input), { width, height } = poster;
    assert(width >= posterLimits.minWidth && width <= posterLimits.maxWidth && height >= posterLimits.minHeight && height <= posterLimits.maxHeight &&
      width / height >= posterLimits.minRatio && width / height <= posterLimits.maxRatio, 'It measures ' + width + ' x ' + height + '.');
    return { ...poster, sha256: createHash('sha256').update(poster.bytes).digest('hex') };
  } catch (error) {
    throw Error(name + ' cannot be the poster. ' + error.message + advice);
  }
}

export function decodePoster(text, name) {
  assert(typeof text === 'string' && text.length <= 4 * Math.ceil(posterLimits.bytes / 3), 'Expected a base64 poster of at most 1 MiB');
  const bytes = Buffer.from(text, 'base64');
  assert(bytes.toString('base64') === text, 'Expected canonical base64 for the poster');
  return readPoster(bytes, name);
}

export function folderPoster(folder) {
  const found = posterNames.filter((name) => existsSync(join(folder, name)));
  assert(found.length <= 1, 'Keep one poster: ' + found.join(' or '));
  if (!found.length) return undefined;
  const path = join(folder, found[0]), stat = lstatSync(path);
  assert(stat.isFile(), found[0] + ' must be a regular file');
  assert(stat.size <= posterLimits.bytes, found[0] + ' is larger than 1 MiB.' + advice);
  return { ...readPoster(readFileSync(path), found[0]), file: found[0] };
}

export const posterFile = (poster) => poster.type === 'image/png' ? 'poster.png' : 'poster.jpg';
