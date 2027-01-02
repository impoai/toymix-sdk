import { createRequire } from 'node:module';
import { locales, validateGuide } from '../../../mini-games/build.mjs';

const require = createRequire(import.meta.url);
const { paint, WIDTH, HEIGHT } = require('../../../mini-games/kit/player-guide-art.js');
const art = require('../../../mini-games/kit/art.js');

const wide = /[ᄀ-ᅟ⺀-鿿가-힣豈-﫿︰-﹯＀-￯]/;
export const measure = (text, size) => [...text].reduce((n, c) => n + (wide.test(c) ? 1 : /[ .,'!:;|il]/.test(c) ? 0.3 : /[MW%@]/.test(c) ? 0.95 : 0.6), 0) * size;
const rgb = (color) => {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color);
  return m && { c: [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)), a: m[2] ? parseInt(m[2], 16) / 255 : 1 };
};
const light = (c) => c.map((v) => v / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function recorder(bg) {
  const stack = [], texts = [], fills = [{ x: 0, y: 0, w: WIDTH, h: HEIGHT, color: rgb(bg).c, n: 0 }];
  let s = { m: [1, 0, 0, 1, 0, 0], size: 10, align: 'left', fill: '#000000', alpha: 1 }, path = [], n = 1, broken = false;
  const at = (x, y) => [s.m[0] * x + s.m[2] * y + s.m[4], s.m[1] * x + s.m[3] * y + s.m[5]];
  const add = (...p) => { broken ||= !p.every(Number.isFinite); for (let i = 0; i < p.length; i += 2) path.push(at(p[i], p[i + 1])); };
  const times = (q) => { const [a, b, c, d, e, f] = s.m; s.m = [a * q[0] + c * q[1], b * q[0] + d * q[1], a * q[2] + c * q[3], b * q[2] + d * q[3], a * q[4] + c * q[5] + e, b * q[4] + d * q[5] + f]; };
  const bounds = (points) => { const x = points.map((p) => p[0]), y = points.map((p) => p[1]), l = Math.min(...x), t = Math.min(...y); return { x: l, y: t, w: Math.max(...x) - l, h: Math.max(...y) - t }; };
  const fill = (points) => { const color = rgb(s.fill); if (points.length) fills.push({ ...bounds(points), color: color?.c, clear: !color || color.a * s.alpha < 0.8, n: n++ }); };
  const ctx = {
    canvas: {}, save() { stack.push({ ...s, m: [...s.m] }); }, restore() { s = stack.pop(); },
    translate(x, y) { times([1, 0, 0, 1, x, y]); }, scale(x, y) { times([x, 0, 0, y, 0, 0]); },
    rotate(a) { times([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    beginPath() { path = []; }, closePath() {}, clip() {}, setLineDash() {}, stroke() {},
    moveTo: add, lineTo: add, quadraticCurveTo: add, bezierCurveTo: add,
    rect(x, y, w, h) { add(x, y, x + w, y, x + w, y + h, x, y + h); },
    roundRect(x, y, w, h) { add(x, y, x + w, y, x + w, y + h, x, y + h); },
    arc(x, y, r) { add(x - r, y - r, x + r, y - r, x + r, y + r, x - r, y + r); },
    ellipse(x, y, a, b) { add(x - a, y - b, x + a, y - b, x + a, y + b, x - a, y + b); },
    fill() { fill(path); },
    fillRect(x, y, w, h) { const own = path; path = []; add(x, y, x + w, y, x + w, y + h, x, y + h); fill(path); path = own; },
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    measureText: (text) => ({ width: measure(String(text), s.size) }),
    fillText(text, x, y) {
      const w = measure(String(text), s.size), left = s.align === 'center' ? x - w / 2 : s.align === 'right' ? x - w : x, h = s.size * 0.8;
      texts.push({ text: String(text), ...bounds([at(left, y - h / 2), at(left + w, y - h / 2), at(left + w, y + h / 2), at(left, y + h / 2)]), size: s.size * Math.hypot(s.m[0], s.m[1]), color: rgb(s.fill)?.c, n: n++ });
    },
    set font(value) { s.size = Number(/(\d*\.?\d+)px/.exec(value)?.[1] ?? 10); }, get font() { return s.size + 'px sans-serif'; },
    set textAlign(value) { s.align = value; }, set textBaseline(value) {}, set fillStyle(value) { s.fill = value; },
    set strokeStyle(value) {}, set lineWidth(value) {}, set lineCap(value) {}, set lineJoin(value) {}, get globalAlpha() { return s.alpha; }, set globalAlpha(value) { s.alpha = value; },
  };
  return { ctx, texts, fills, broken: () => broken };
}
const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const watched = (items, unread) => items.map((item) => {
  const copy = { ...item, ...(Array.isArray(item.group) && { group: watched(item.group, unread) }), ...(Array.isArray(item.row) ? { row: watched(item.row, unread) } : item.row && { row: watched([item.row], unread)[0] }) };
  const left = new Set(Object.keys(copy));
  unread.push({ item, left });
  return new Proxy(copy, { get(target, key) { left.delete(key); return target[key]; } });
});

export function lookAt(guide) {
  const notes = new Map();
  const note = (step, message, language) => { const key = 'step ' + (step + 1) + ': ' + message; notes.set(key, [...(notes.get(key) ?? []), language]); };
  for (const language of locales) guide.steps.forEach((step, i) => {
    const { ctx, texts, fills, broken } = recorder(step.bg || guide.bg || '#dcebe4');
    const words = Object.fromEntries(Object.entries(guide.words ?? {}).map(([key, value]) => [key, value[language]]));
    const own = new Proxy({}, { get: () => () => {} });
    const unread = [];
    paint(art(ctx), watched(step.draw, unread), { words, own });
    if (broken()) note(i, 'a shape has a point that is not a number', language);
    for (const { item, left } of unread) for (const key of left) if (key !== 'color' || ![item.hearts?.[0], item.stars?.[0], item.bar, item.clock].includes(0)) note(i, 'the drawing does not use "' + key + '" of ' + JSON.stringify(item).slice(0, 90), language);
    texts.forEach((t, k) => {
      if (t.x < 1 || t.y < 1 || t.x + t.w > WIDTH - 1 || t.y + t.h > HEIGHT - 1) note(i, 'text leaves the picture: ' + t.text, language);
      if (t.size < 9.5) note(i, 'text is too small (' + t.size.toFixed(1) + '): ' + t.text, language);
      for (const other of texts.slice(k + 1)) if (overlap(t, other) > Math.min(t.w * t.h, other.w * other.h) * 0.15) note(i, 'two texts overlap: ' + t.text + ' / ' + other.text, language);
      const cover = fills.filter((f) => f.n > t.n && !f.clear && overlap(t, f) > t.w * t.h * 0.5);
      if (cover.length) note(i, 'text is covered: ' + t.text, language);
      const x = t.x + t.w / 2, y = t.y + t.h / 2;
      const under = fills.filter((f) => f.n < t.n && !f.clear && x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h).at(-1);
      if (t.color && under?.color && contrast(t.color, under.color) < 2.4) note(i, 'weak contrast: ' + t.text, language);
    });
    for (const f of fills.slice(1)) if (f.x + f.w < 0 || f.y + f.h < 0 || f.x > WIDTH || f.y > HEIGHT) note(i, 'an item lies outside the picture', language);
  });
  return [...notes].map(([message, languages]) => message + (languages.length === locales.length ? '' : ' (' + [...new Set(languages)].join(', ') + ')'));
}

export const inspectGuide = (id, text) => lookAt(validateGuide(id, { 'guide.json': Buffer.from(text) }));
