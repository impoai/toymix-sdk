import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { encodeJPEG } from './jpeg.mjs';
import { motifs, scenes } from './poster-motifs.mjs';
import { clamp, createCanvas, disc, fromHSL, height, join, luma, mix, NIGHT, oval, pen, poly, toHSL, WHITE, width } from './poster-canvas.mjs';

export const defaultPosterBytes = 480 * 1024;

function dice(text) {
  let state = createHash('sha256').update(text).digest().readUInt32LE(0);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tokens = (text) => text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z]+/g) ?? [];
const matches = (token, word) => token === word || token === word + 's' || (word.length > 4 && token.startsWith(word));

function weigh(list, words) {
  let total = 0;
  for (const [token, weight] of words) if (list.some((word) => matches(token, word))) total += weight;
  return total;
}

function pick(table, words, allowed = () => true) {
  let best, most = 0;
  for (const [name, entry] of Object.entries(table)) {
    if (!entry.words || !allowed(entry)) continue;
    const score = weigh(entry.words, words);
    if (score > most) { best = name; most = score; }
  }
  return best;
}

function subject(project) {
  const [title, hint] = project.copy.en, told = new Map(), coded = new Map();
  const tell = (text, weight) => { for (const token of tokens(text)) told.set(token, (told.get(token) ?? 0) + weight); };
  tell(title, 6); tell(project.id, 3); tell(hint, 3);
  for (const path of Object.keys(project.assets ?? {})) tell(path.replace(/^assets\//, '').replace(/\.[a-z0-9]+$/, ''), 1);
  for (const name of Object.keys(project.files).sort()) for (const token of tokens(project.files[name])) coded.set(token, Math.min(4, (coded.get(token) ?? 0) + 1));
  const motif = pick(motifs, told) ?? pick(motifs, coded, (entry) => !entry.common) ?? (project.layout === 'table' ? 'blocks' : 'orb');
  return { motif, scene: pick(scenes, told) ?? motifs[motif].scene, words: new Set(told.keys()) };
}

const parseHex = (hex) => {
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
};
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function stand(color, back) {
  if (Math.abs(luma(color) - luma(back)) >= 0.2) return color;
  const [h, s, l] = toHSL(color);
  return fromHSL(h, Math.max(s, 0.5), luma(back) < 0.5 ? Math.max(l, 0.66) : Math.min(l, 0.42));
}

function palette(project, scene) {
  const counts = new Map();
  let ground;
  for (const name of Object.keys(project.files).sort((a, b) => (a !== 'play.js') - (b !== 'play.js') || (a < b ? -1 : 1))) {
    const source = project.files[name];
    ground ??= /\bbg\s*[:=]\s*['"]#([0-9a-f]{6}|[0-9a-f]{3})['"]/i.exec(source)?.[1];
    for (const [, hex] of source.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi)) counts.set(hex.toLowerCase(), (counts.get(hex.toLowerCase()) ?? 0) + 1);
  }
  const bright = [...counts].map(([hex, count]) => {
    const color = parseHex(hex), [, s, l] = toHSL(color);
    return { hex, color, score: s >= 0.35 && l >= 0.3 && l <= 0.82 ? Math.sqrt(count) * s * (1 - Math.abs(l - 0.58)) : 0 };
  }).filter((row) => row.score > 0).sort((a, b) => b.score - a.score || (a.hex < b.hex ? -1 : 1));
  const [base, ...spare] = scene.colors.map(parseHex), accents = [];
  for (const color of [...bright.map((row) => row.color), ...spare]) if (accents.length < 3 && accents.every((other) => apart(color, other) > 90)) accents.push(color);
  while (accents.length < 3) accents.push(spare[accents.length]);
  const [h, s, l] = toHSL(ground ? parseHex(ground) : base), hue = s < 0.08 && ground ? toHSL(accents[0])[0] : h;
  const back = fromHSL(hue, clamp(s, 0.32, 0.78), clamp(l, 0.2, 0.8)), dark = luma(back) < 0.5;
  const [a, b, c] = accents.map((color) => stand(color, back));
  return { back, dark, a, b, c };
}

function decodePNG(bytes) {
  const wide = bytes.readUInt32BE(16), tall = bytes.readUInt32BE(20), kind = bytes[25], channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind];
  if (bytes[24] !== 8 || !channels || bytes[28] || wide * tall > 4194304) return undefined;
  const parts = [];
  let colors, alphas;
  for (let i = 8; i + 12 <= bytes.length;) {
    const size = bytes.readUInt32BE(i), name = bytes.toString('latin1', i + 4, i + 8), body = bytes.subarray(i + 8, i + 8 + size);
    if (name === 'IDAT') parts.push(body);
    if (name === 'PLTE') colors = body;
    if (name === 'tRNS') alphas = body;
    i += size + 12;
  }
  const stride = wide * channels, raw = inflateSync(Buffer.concat(parts), { maxOutputLength: (stride + 1) * tall + 1024 });
  if (raw.length < (stride + 1) * tall || (kind === 3 && !colors)) return undefined;
  const rgba = new Uint8Array(wide * tall * 4), line = new Uint8Array(stride), above = new Uint8Array(stride);
  for (let y = 0; y < tall; y++) {
    const start = y * (stride + 1), filter = raw[start];
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? line[x - channels] : 0, up = above[x], corner = x >= channels ? above[x - channels] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      if (filter === 2) guess = up;
      if (filter === 3) guess = (left + up) >> 1;
      if (filter === 4) {
        const toLeft = Math.abs(up - corner), toUp = Math.abs(left - corner), toCorner = Math.abs(left + up - 2 * corner);
        guess = toLeft <= toUp && toLeft <= toCorner ? left : toUp <= toCorner ? up : corner;
      }
      line[x] = raw[start + 1 + x] + guess;
    }
    for (let x = 0; x < wide; x++) {
      const i = x * channels, o = (y * wide + x) * 4, index = line[i];
      if (kind === 3) {
        rgba[o] = colors[index * 3]; rgba[o + 1] = colors[index * 3 + 1]; rgba[o + 2] = colors[index * 3 + 2];
        rgba[o + 3] = alphas && index < alphas.length ? alphas[index] : 255;
      } else {
        const color = channels >= 3;
        rgba[o] = index; rgba[o + 1] = color ? line[i + 1] : index; rgba[o + 2] = color ? line[i + 2] : index;
        rgba[o + 3] = kind === 6 ? line[i + 3] : kind === 4 ? line[i + 1] : 255;
      }
    }
    above.set(line);
  }
  return { wide, tall, rgba };
}

function cutOut({ wide, tall, rgba }) {
  const cell = Math.max(1, Math.ceil(Math.max(wide, tall) / 192)), columns = Math.ceil(wide / cell), rows = Math.ceil(tall / cell);
  const label = new Int32Array(columns * rows);
  let clear = 0;
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
    const alpha = rgba[(y * wide + x) * 4 + 3];
    if (alpha < 16) clear++;
    if (alpha > 48) label[Math.floor(y / cell) * columns + Math.floor(x / cell)] = -1;
  }
  if (clear < wide * tall * 0.04) return undefined;
  let best, next = 0;
  for (let start = 0; start < label.length; start++) {
    if (label[start] !== -1) continue;
    const id = ++next, queue = [start], shades = new Set();
    let x0 = columns, y0 = rows, x1 = 0, y1 = 0;
    label[start] = id;
    for (let at = 0; at < queue.length; at++) {
      const x = queue[at] % columns, y = Math.floor(queue[at] / columns);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      const o = (Math.min(tall - 1, y * cell + (cell >> 1)) * wide + Math.min(wide - 1, x * cell + (cell >> 1))) * 4;
      shades.add((rgba[o] >> 5) * 64 + (rgba[o + 1] >> 5) * 8 + (rgba[o + 2] >> 5));
      for (let ny = Math.max(0, y - 1); ny <= Math.min(rows - 1, y + 1); ny++) for (let nx = Math.max(0, x - 1); nx <= Math.min(columns - 1, x + 1); nx++) {
        const near = ny * columns + nx;
        if (label[near] === -1) { label[near] = id; queue.push(near); }
      }
    }
    const w = (x1 - x0 + 1) * cell, h = (y1 - y0 + 1) * cell, score = queue.length * cell * cell * Math.min(1, shades.size / 5);
    if (Math.min(w, h) >= 24 && w / h <= 2.6 && h / w <= 2.6 && (!best || score > best.score)) best = { id, score, x: x0 * cell, y: y0 * cell, w, h };
  }
  return best && { ...best, cell, columns, label };
}

const plainNames = /(?:tile|sheet|atlas|icon|button|btn|font|cursor|shadow|particle|spark|smoke|ground|floor|wall|mask|normal|noise|texture|glyph)/;
const heroNames = /(?:hero|player|character|main|boss|title|cover)/;

function artwork(project, words) {
  let hero, scenery, budget = 24000000;
  for (const [path, body] of Object.entries(project.assets ?? {}).sort(([a], [b]) => a < b ? -1 : 1)) {
    if (!path.endsWith('.png')) continue;
    let image;
    try { image = decodePNG(Buffer.from(body, 'base64')); } catch { continue; }
    if (!image) continue;
    budget -= image.wide * image.tall;
    if (budget < 0) break;
    const name = path.slice(7), part = cutOut(image);
    if (part) {
      const known = heroNames.test(name) || tokens(name).some((token) => words.has(token));
      const score = Math.min(1, part.score / 12000) * (plainNames.test(name) ? 0.3 : 1) * (known ? 1.8 : 1);
      if (score > 0.08 && (!hero || score > hero.score)) hero = { score, image, part };
    } else if (Math.min(image.wide, image.tall) >= 360 && !plainNames.test(name)) {
      const score = image.wide * image.tall * (image.tall >= image.wide ? 1.5 : 1);
      if (!scenery || score > scenery.score) scenery = { score, image };
    }
  }
  return { hero, scenery: scenery?.image };
}

function sample({ wide, tall, rgba }, u, v, part) {
  const blend = [0, 0, 0, 0], x0 = Math.floor(u - 0.5), y0 = Math.floor(v - 0.5);
  for (let y = y0; y <= y0 + 1; y++) for (let x = x0; x <= x0 + 1; x++) {
    if (part && (x < 0 || y < 0 || x >= wide || y >= tall || part.label[Math.floor(y / part.cell) * part.columns + Math.floor(x / part.cell)] !== part.id)) continue;
    const o = (clamp(y, 0, tall - 1) * wide + clamp(x, 0, wide - 1)) * 4;
    const weight = (1 - Math.abs(u - 0.5 - x)) * (1 - Math.abs(v - 0.5 - y)) * rgba[o + 3] / 255;
    blend[0] += rgba[o] * weight; blend[1] += rgba[o + 1] * weight; blend[2] += rgba[o + 2] * weight; blend[3] += weight;
  }
  return blend;
}

function paste(canvas, image, [x0, y0, x1, y1], source, part) {
  const across = source.w / (x1 - x0), down = source.h / (y1 - y0), crisp = part && Math.max(source.w, source.h) <= 96;
  let found;
  canvas.layer([x0, y0, x1, y1], (x, y) => {
    let u = source.x + (x - x0) * across, v = source.y + (y - y0) * down;
    if (crisp) { u = Math.floor(u) + 0.5; v = Math.floor(v) + 0.5; }
    found = sample(image, u, v, part);
    return found[3];
  }, () => [found[0] / found[3], found[1] / found[3], found[2] / found[3]]);
}

function paint(project) {
  const [title, hint] = project.copy.en, { motif, scene: place, words } = subject(project), scene = scenes[place];
  const colors = palette(project, scene), { back, dark, a, b } = colors, roll = dice(title + '\n' + hint);
  const canvas = createCanvas(), { layer, ink, glow } = canvas, k = { ...canvas, ...colors, roll };
  const { hero, scenery } = artwork(project, words), everywhere = [0, 0, width, height];
  const top = dark ? mix(back, NIGHT, 0.42) : mix(back, WHITE, 0.4), low = mix(back, dark ? a : b, 0.36);
  layer(everywhere, () => 1, (x, y) => mix(top, low, clamp((y + (x - width / 2) * 0.25) / height)));
  const cx = width / 2, cy = 590, size = 236;
  if (scenery) {
    const zoom = Math.max(width / scenery.wide, height / scenery.tall), w = width / zoom, h = height / zoom;
    paste(canvas, scenery, everywhere, { x: (scenery.wide - w) / 2, y: (scenery.tall - h) / 2, w, h });
  } else {
    glow(width * (0.1 + roll() * 0.2), 180, 460, b, 0.34);
    glow(width * (0.75 + roll() * 0.2), 1080, 520, a, 0.28);
    scene.back(k);
  }
  if (hero) {
    const { image, part } = hero, zoom = Math.min(500 / part.w, 520 / part.h, 12), w = part.w * zoom, h = part.h * zoom;
    glow(cx, cy, 430, mix(b, WHITE, 0.45), 0.6);
    ink(oval(cx, cy + h / 2 + 8, w * 0.4, 26), NIGHT, { shade: 0, soft: 44, opacity: 0.36 });
    paste(canvas, image, [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], part, part);
  } else if (!scenery) {
    const entry = motifs[motif];
    if (entry.crowd) for (const [x, y, r] of [[128, 316, 58], [596, 262, 44], [610, 902, 66], [112, 872, 46]])
      entry.draw({ ...k, a: mix(b, back, 0.3), b: mix(a, back, 0.3), c: mix(k.c, back, 0.3), p: pen(x + roll() * 30, y + roll() * 40, r, roll() - 0.5) });
    glow(cx, cy, 440, mix(b, WHITE, 0.5), dark ? 0.55 : 0.7);
    if (entry.grounded) ink(oval(cx, cy + size * entry.grounded, size * 0.8, 30), NIGHT, { shade: 0, soft: 46, opacity: 0.34 });
    entry.draw({ ...k, p: pen(cx, cy, size, (entry.tilt ?? 0) + (roll() - 0.5) * 0.12) });
  }
  if (!scenery) scene.front?.(k);
  for (let i = 0; i < 9; i++) {
    const angle = roll() * Math.PI * 2, far = 300 + roll() * 260, x = cx + Math.cos(angle) * far * 0.9, y = cy + Math.sin(angle) * far, r = 9 + roll() * 17;
    const points = Array.from({ length: 8 }, (_, n) => [x + Math.cos(n * Math.PI / 4) * (n % 2 ? r * 0.26 : r), y + Math.sin(n * Math.PI / 4) * (n % 2 ? r * 0.26 : r)]);
    ink(join(poly(points), disc(x, y, r * 0.2)), WHITE, { shade: 0, opacity: 0.8 });
  }
  layer(everywhere, (x, y) => clamp((Math.hypot((x - cx) / width, (y - 610) / height) - 0.42) * 1.1) * (dark ? 0.6 : 0.3), NIGHT);
  return canvas.pixels;
}

export function defaultPoster(project) {
  const pixels = paint(project);
  let bytes;
  for (const quality of [88, 78, 66, 50, 35]) {
    bytes = encodeJPEG(pixels, width, height, quality);
    if (bytes.length <= defaultPosterBytes) break;
  }
  return bytes;
}
