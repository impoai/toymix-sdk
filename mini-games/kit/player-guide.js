'use strict';
const pictures = require('./player-guide-art');
const { WIDTH, HEIGHT } = pictures;
const word = /[A-Za-zÀ-ɏ가-힣0-9'’%.,:;!?+\-]+\s*|./gu, hangs = /^[，。！？、：；）」』”’…,.!?:;)]/u;
const tints = { goal: '#3f6fb0', do: '#148578', yes: '#168a5b', no: '#c8402f', score: '#a06a00', win: '#168a5b', lose: '#c8402f', tip: '#5d6578' };

function wrap(ctx, text, width, font) {
  ctx.font = font;
  const lines = [''];
  for (const token of String(text).match(word) || []) {
    const next = lines.at(-1) + token;
    if (lines.at(-1) && !hangs.test(token) && ctx.measureText(next.trimEnd()).width > width) lines.push('');
    lines[lines.length - 1] += token;
  }
  return lines.map((line) => line.trim());
}

module.exports = function guide({ data, rules = [], language, words, own }) {
  const local = (value) => value?.[language] ?? value?.en ?? '';
  const labels = Object.fromEntries(Object.entries(data?.words || {}).map(([key, value]) => [key, local(value)]));
  const steps = Array.isArray(data?.steps) ? data.steps : null;
  let page = 0, count = 1;

  function picture(d, step, x, y, width) {
    const { ctx } = d, scale = width / WIDTH;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, HEIGHT * scale, 14);
    ctx.clip();
    d.box(x, y, width, HEIGHT * scale, step.bg || data.bg || '#dcebe4');
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    try { pictures.paint(d, step.draw || [], { words: labels, own }); }
    catch (error) { globalThis.console?.warn?.('guide', String(error?.message || error)); }
    ctx.restore();
  }
  function caption(d, step, x, y, width, height) {
    const { ctx } = d, label = words.kinds?.[step.kind], text = local(step.text);
    let size = 19, lines;
    const top = label ? 32 : 4;
    for (;; size--) {
      lines = wrap(ctx, text, width, '600 ' + size + 'px sans-serif');
      if (size <= 12 || lines.length * size * 1.38 <= height - top) break;
    }
    if (label) {
      ctx.font = '800 14px sans-serif';
      const chip = Math.min(width, ctx.measureText(label).width + 22);
      d.box(x, y, chip, 25, tints[step.kind] || tints.tip, 12.5);
      d.text(label, x + chip / 2, y + 13, 14, '#fffdf6', chip - 12, 'center', 800);
    }
    lines.forEach((row, i) => d.text(row, x, y + top + (i + 0.6) * size * 1.38, size, '#202840', 0, 'left', 600));
  }
  function plain(d, x, y, width, height) {
    const { ctx } = d, size = 17, high = 24;
    const rows = rules.flatMap((rule, i) => [...wrap(ctx, rule, width - 34, '600 ' + size + 'px sans-serif').map((text, n) => ({ text, n: n ? 0 : i + 1 })), null]);
    const room = Math.max(1, Math.floor(height / high)), pages = [[]];
    for (const row of rows) {
      if (!row && !pages.at(-1).length) continue;
      if (pages.at(-1).length >= room) pages.push([]);
      if (row || pages.at(-1).length) pages.at(-1).push(row);
    }
    if (pages.length > 1 && !pages.at(-1).some(Boolean)) pages.pop();
    count = Math.max(1, pages.length);
    page = Math.min(page, count - 1);
    pages[page].forEach((row, i) => {
      if (!row) return;
      const cy = y + (i + 0.5) * high;
      if (row.n) { d.ball(x + 12, cy, 11, '#148578'); d.text(row.n, x + 12, cy, 13, '#fffdf6', 20); }
      d.text(row.text, x + 32, cy, size, '#202840', 0, 'left', 600);
    });
  }
  function draw(d, area, control, close) {
    const flat = area.width > area.height * 1.15 && area.height < 500;
    const width = Math.min(area.width, flat ? 740 : 460);
    const natural = flat ? 420 : 52 + (width - 24) * HEIGHT / WIDTH + 168 + 60;
    const height = Math.min(area.height, steps ? natural : Math.max(natural, 560));
    const x = area.x + (area.width - width) / 2, y = area.y + (area.height - height) * (flat ? 0.5 : 0.35);
    d.box(x, y + 3, width, height, '#0b102455', 20);
    d.box(x, y, width, height, '#fff8e6', 20);
    d.text(words.rules, x + 18, y + 27, 20, '#202840', width - 90, 'left', 800);
    control(x + width - 48, y + 5, 44, words.close || words.continue, close, { look: 'close' });
    if (steps) { count = steps.length; page = Math.min(page, count - 1); }
    let footX = x + 12, footWidth = width - 24;
    const foot = y + height - 52;
    if (steps && flat) {
      const high = height - 62, wide = Math.min((width - 36) * 0.56, high * WIDTH / HEIGHT);
      picture(d, steps[page], x + 12, y + 50 + Math.max(0, (high - wide * HEIGHT / WIDTH) / 2), wide);
      footX = x + 24 + wide;
      footWidth = width - wide - 36;
      caption(d, steps[page], footX, y + 52, footWidth, foot - y - 60);
    } else if (steps) {
      const wide = Math.max(60, Math.min(width - 24, (height - 52 - 60 - 96) * WIDTH / HEIGHT));
      picture(d, steps[page], x + (width - wide) / 2, y + 50, wide);
      const below = y + 50 + wide * HEIGHT / WIDTH + 14;
      caption(d, steps[page], x + 18, below, width - 36, foot - below - 6);
    } else plain(d, x + 14, y + 54, width - 28, foot - y - 60);
    const last = page + 1 >= count, side = Math.min(128, (footWidth - 52) / 2);
    if (count > 1) control(footX, foot, side, words.back, () => turn(-1), { enabled: page > 0 });
    control(count > 1 ? footX + footWidth - side : footX + (footWidth - side) / 2, foot, side, last ? words.continue : words.next, last ? close : () => turn(1), { look: 'main' });
    if (count > 1) {
      const cx = footX + footWidth / 2, gap = Math.min(11, (footWidth - side * 2 - 12) / count);
      if (gap >= 7) for (let i = 0; i < count; i++) d.ball(cx + (i - (count - 1) / 2) * gap, foot + 22, i === page ? 4.2 : 3, i === page ? '#148578' : '#c6c8bd');
      else d.text(page + 1 + '/' + count, cx, foot + 22, 15, '#202840', footWidth - side * 2 - 6);
    }
    return { x, y, width, height };
  }
  function turn(by) { page = Math.max(0, Math.min(count - 1, page + by)); }
  return {
    draw, turn,
    first() { page = 0; },
    get spoken() { return steps ? page + 1 + '/' + count + ' ' + (words.kinds?.[steps[page]?.kind] || '') + ' ' + local(steps[page]?.text) : rules.join(' '); },
    get illustrated() { return !!steps; },
  };
};
