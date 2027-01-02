'use strict';
const canvas = wx.createCanvas(),
  ctx = canvas.getContext('2d'),
  d = require('./art')(ctx);
const { ink, cream, gold, red, sea, box, oval, ball, poly, line, ring, star, text } = d;
const game = require('./play'),
  round = require('./round'),
  config = wx.getExtConfigSync();
const strings = require('./labels.json'),
  words = strings[config.language] || strings.en;
const audio = require('./music')(wx, game.rhythm);
let metadata;
try { metadata = require('./player.json'); } catch {}
const player = metadata ? require('./player')({
  wx, metadata, rules: typeof metadata.rules === 'string' ? require('./' + metadata.rules) : null, audio,
  own: game.guide,
  pause,
  resume() {
    if (beforePause === 'ready') phase = 'ready';
    else if (game.rhythm) {
      audio.unlock(); last = 0; countdown = 3 * g.song.beat; phase = 'count';
    } else play();
  },
  finish,
  invalidate() { dirty = true; },
}) : null;
const arcade = metadata?.layout?.hud === 'arcade';
const framed = !!player && (game.playerLayout || arcade);
const accent = metadata?.layout?.accent || '#ffd58a';
let startButton = null;
let best = 0,
  beforePause = 'ready',
  returnTo,
  helpRows,
  helpSize;
try {
  const stored = wx.getStorageSync?.('best');
  if (Number.isSafeInteger(stored) && stored > 0 && stored <= 999999999) best = stored;
} catch {}
let backdrop;
function scenery() {
  if (!game.backdrop) return;
  if (!backdrop && wx.createOffscreenCanvas) {
    backdrop = wx.createOffscreenCanvas({ type: '2d', width: 720, height: 960 });
    const painter = backdrop.getContext('2d');
    painter.scale(2, 2);
    game.backdrop(require('./art')(painter));
  }
  if (backdrop) ctx.drawImage(backdrop, 0, 0, 360, 480);
  else game.backdrop(d);
}
let g,
  phase,
  countdown = 0,
  dirty = true,
  last = 0,
  acc = 0,
  pointer = null;
let dx, dy, z, ratio, w, h, wide, headX, headWidth, infoX, infoY, buttonX, buttonY, lines, hintSize;
const light = '#fbf7ec';
function reset() {
  g?.discard?.();
  audio.reset();
  g = round(game, d, { tone: audio.tone, language: config.language, best, audio });
  g.player = player;
  pointer = null;
  phase = 'ready';
  dirty = true;
  last = 0;
  acc = 0;
}
function wrap(s, size, max) {
  ctx.font = '600 ' + size + 'px sans-serif';
  const parts = /[ぁ-んァ-ン一-龥가-힣]/.test(s) ? [...s] : s.split(/(?<= )/);
  const rows = [''];
  for (const part of parts) {
    if (rows.at(-1).length && ctx.measureText(rows.at(-1) + part).width > max) rows.push('');
    rows[rows.length - 1] += part;
  }
  return rows;
}
function resize() {
  const info = wx.getWindowInfo();
  player?.resize(info);
  w = Math.max(1, info.windowWidth);
  h = Math.max(1, info.windowHeight);
  wide = w > h * 1.12;
  ratio = Math.min(2, info.pixelRatio || 1, 1800 / Math.max(w, h));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const safe = info.safeArea || { top: 0, bottom: h, left: 0, right: w };
  const top = safe.top,
    height = Math.max(200, safe.bottom - top),
    width = Math.max(200, safe.right - safe.left);
  z = wide ? Math.min(width / 608, height / 480) : Math.min(width / 360, height / 698);
  dx = safe.left + (width - z * (wide ? 608 : 360)) / 2;
  dy = top + (height - 480 * z) / 2;
  headX = wide ? 484 : 180;
  headWidth = wide ? 205 : 228;
  if (player && !framed && wide) {
    const from = player.bounds.menu.x + player.bounds.menu.width + 6;
    z = Math.min(z, Math.max(0.2, (safe.right - from) / 608));
    dx = Math.max(from, safe.left + (width - z * 608) / 2);
    dy = top + (height - 480 * z) / 2;
  } else if (player && !framed) {
    const { menu, close } = player.bounds, below = menu.y + menu.height - top + 2;
    z = Math.min(z, (height - below) / 641);
    dx = safe.left + (width - 360 * z) / 2;
    dy = Math.min(Math.max(top + (height - 480 * z) / 2, top + below + 57 * z), safe.bottom - 584 * z);
    if (dy - 94 * z < menu.y + menu.height) {
      const from = (menu.x + menu.width + 6 - dx) / z, to = (close.x - 4 - dx) / z;
      headWidth = Math.min(228, to - from);
      headX = Math.max(from + headWidth / 2, Math.min(to - headWidth / 2, 180));
    }
  }
  if (framed) {
    const content = wide
      ? { x: safe.left + 60, y: top, width: width - 120, height }
      : player.bounds.content;
    const start = arcade && metadata.layout.start;
    const rail = Math.min(106, Math.max(60, width * 0.24));
    const inline = !wide && start && width >= 300 && content.height - content.width * 480 / 360 < 60;
    const footer = !wide && start && !inline && content.height >= 390 ? 60 : 0;
    z = Math.min((wide ? width - rail * 2 : content.width) / 360, (content.height - footer) / 480);
    dx = content.x + (content.width - 360 * z) / 2;
    dy = content.y + (content.height - footer - 480 * z) / 2;
    startButton = null;
    if (start && wide) {
      const space = safe.right - dx - 360 * z;
      startButton = { x: safe.right - space / 2, y: top + height * 0.64, width: Math.min(198, space - 14) };
    } else if (inline) {
      startButton = { x: safe.right - 84, y: top + 30, width: 48, inline: true };
    } else if (footer) {
      startButton = { x: dx + 180 * z, y: dy + 480 * z + Math.min(42, (safe.bottom - dy - 480 * z) / 2), width: 180 };
    }
  }
  infoX = wide ? 484 : 180;
  infoY = wide ? 260 : 516;
  buttonX = wide ? 400 : 29;
  buttonY = wide ? 44 : -40;
  if (!framed) {
    const limit = wide ? 206 : 328;
    hintSize = 16;
    lines = wrap(config.hint, hintSize, limit);
    while (lines.length > (wide ? 6 : 2) && hintSize > 12) {
      lines = wrap(config.hint, --hintSize, limit);
    }
    for (helpSize = 16; helpSize >= 12; helpSize--) {
      helpRows = (g.words?.rules || []).map((line) => wrap(line, helpSize, 263));
      if (helpRows.reduce((n, rows) => n + rows.length * (helpSize + 5) + 13, 0) <= 300) break;
    }
  }
  if (pointer !== null) g.scene.cancel?.();
  pointer = null;
  dirty = true;
}
function scoreLine(x, y, width) {
  const hasLives = arcade && game.lives > 0;
  const hasClock = arcade && game.time > 0;
  const note = arcade && g.bar ? String(g.bar) : '';
  const stats = Number(hasLives) + Number(hasClock) + Number(!!note);
  const gap = Math.min(18, width * 0.05);
  const scale = Math.min(1, width / (84 + stats * (62 + gap)));
  const value = String(g.score);
  const sw = Math.min(112, Math.max(24, value.length * 12));
  const heartCount = hasLives && game.lives <= 4 ? game.lives : 0;
  const hearts = hasLives ? (heartCount ? heartCount * 16 : 39) : 0;
  const left = hasClock ? 49 : 0;
  const label = note ? Math.min(84, Math.max(44, note.length * 10)) : 0;
  const span = 20 + sw + hearts + left + label + stats * gap;
  const zoom = Math.min(scale, width / span);
  d.at(x, y, zoom, 0, () => {
    let at = -span / 2;
    star(at + 8, 0, 8.5, accent);
    star(at + 7, -1.5, 3.6, '#fff9de', 4);
    text(value, at + 20 + sw / 2, 0, 20, '#fffaf0', sw, 'center', 800);
    at += 20 + sw + gap;
    if (hasLives) {
      for (let i = 0; i < (heartCount || 1); i++) {
        const cx = at + i * 16 + 8;
        const c = i < g.lives ? '#ff807c' : '#596475';
        ball(cx - 2.8, -1.7, 3.65, c);
        ball(cx + 2.8, -1.7, 3.65, c);
        poly([cx - 6.3, -0.4, cx + 6.3, -0.4, cx, 6.1], c);
        if (i < g.lives) ball(cx - 3, -3, 1.2, '#ffcebb');
      }
      if (!heartCount) text(g.lives, at + 28, 0, 15, cream, 20);
      at += hearts + gap;
    }
    if (hasClock) {
      const secs = Math.max(0, Math.ceil(g.remaining));
      const c = secs <= 5 ? '#ff9483' : accent;
      ring(at + 8, 0, 7.5, '#596475', 2);
      if (g.remaining > 0) ring(at + 8, 0, 7.5, c, 2.5, -Math.PI / 2, Math.PI * 2 * Math.min(1, g.remaining / game.time) - Math.PI / 2);
      text(secs, at + 33, 0, 17, c, 30);
      at += left + gap;
    }
    if (note) text(note, at + label / 2, 0, 16, accent, label);
  });
}
function stageHud() {
  const { safe } = player.bounds;
  const side = dx - safe.left;
  const reserve = phase === 'ready' && startButton?.inline ? 56 : 0;
  const { menu, close } = player.bounds;
  const from = menu.x + menu.width + 7, to = close.x - 5 - reserve;
  const width = Math.max(48, wide ? Math.min(196, side - 12) : Math.min(430, to - from));
  const cx = wide ? safe.left + side / 2 : Math.max(from + width / 2, Math.min(to - width / 2, (safe.left + safe.right) / 2));
  const cy = wide ? safe.top + 94 : safe.top + 30;
  const narrow = wide && width < 122;
  const stats = arcade ? Number(!!game.lives) + Number(!!game.time) + Number(!!g.bar) : 0;
  const height = narrow ? 68 + stats * 21 : 48;
  const x = cx - width / 2, y = narrow ? safe.top + 59 : cy - height / 2;
  ctx.save();
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  box(x, y + 2, width, height, '#080e1d50', 20);
  box(x, y, width, height, d.gradient(x, y, x, y + height, '#303c54', '#182236'), 20);
  line([x + 20, y + 1, x + width - 20, y + 1], '#ffffff40', 1);
  if (narrow) {
    const rows = wrap(config.title, 13, width - 11);
    const two = rows.length > 1;
    text(rows[0].trim(), cx, y + (two ? 14 : 21), 13, '#fff8e9', width - 9);
    if (two) text(rows.slice(1).join('').trim(), cx, y + 29, 13, '#fff8e9', width - 9);
    text(g.score, cx, y + 50, 19, accent, width - 8);
    let row = y + 72;
    if (arcade && game.lives) {
      ball(cx - 9, row - 2, 3.6, '#ff807c');
      ball(cx - 4, row - 2, 3.6, '#ff807c');
      poly([cx - 12, row - 1, cx, row - 1, cx - 6, row + 5], '#ff807c');
      text(g.lives, cx + 8, row, 14, cream, 16);
      row += 21;
    }
    if (arcade && game.time) {
      const secs = Math.max(0, Math.ceil(g.remaining));
      ring(cx - 13, row, 6, accent, 2);
      text(secs, cx + 8, row, 14, secs <= 5 ? '#ff9483' : cream, width - 25);
      row += 21;
    }
    if (arcade && g.bar) text(g.bar, cx, row, 13, cream, width - 9);
  } else {
    text(config.title, cx, cy - 10, 14, '#e2ebfa', width - 24, 'center', 600);
    scoreLine(cx, cy + 10, width - 20);
  }
  if (startButton && phase === 'ready') {
    const { x, y, width: span } = startButton;
    box(x - span / 2, y - 20, span, 44, '#10192d66', 22);
    box(x - span / 2, y - 22, span, 44, '#202b3f', 22);
    if (span >= 120) {
      poly([x - span / 2 + 20, y - 7, x - span / 2 + 31, y, x - span / 2 + 20, y + 7], accent);
      text(words[9], x + 10, y, 16, cream, span - 54);
    } else {
      poly([x - 5, y - 9, x + 9, y, x - 5, y + 9], accent);
    }
  }
  ctx.restore();
}
function hud() {
  if (framed) return stageHud();
  const x = wide ? 389 : 62,
    y = wide ? 145 : -40;
  const fg = game.night ? cream : ink;
  text(g.score, x, y, 30 + g.bump * 36, fg, 89, 'left');
  if (game.lives)
    for (let i = 0; i < game.lives; i++) {
      const px = wide ? 502 + i * 25 : 268 + i * 27,
        py = y,
        c = i < g.lives ? red : '#c3bcb0';
      ball(px - 3.7, py - 2, 5.3, c);
      ball(px + 3.7, py - 2, 5.3, c);
      poly([px - 8.8, py - 1, px + 8.8, py - 1, px, py + 9], c);
    }
  if (game.time) {
    const secs = Math.ceil(g.remaining);
    text(secs, wide ? 555 : 315, y, 22, secs <= 5 ? red : fg);
    ring(wide ? 555 : 315, y, 20, fg, 2, -Math.PI / 2, (Math.PI * 2 * g.remaining) / game.time - Math.PI / 2);
  }
  if (g.bar) text(g.bar, wide ? 526 : 295, wide ? 153 : y, 18, fg, 98);
  if (!player && game.night) {
    ring(buttonX, buttonY, 21, '#ffffff55', 1.5);
    ring(buttonX + (wide ? 55 : 148), buttonY, 20, '#ffffff55', 1.5);
    if (g.words?.rules) ring(buttonX + (wide ? 105 : 198), buttonY, 20, '#ffffff55', 1.5);
  }
  if (!player) {
  ball(buttonX, buttonY, 21, ink);
  for (const i of [-1, 1]) box(buttonX + i * 4 - 2, buttonY - 8, 4, 16, light, 2);
  const mx = buttonX + (wide ? 55 : 148),
    hx = mx + 50;
  musicButton(mx, buttonY);
  if (g.words?.rules) {
    ball(hx, buttonY, 20, ink);
    text('?', hx, buttonY, 23, light);
  }
  }

  text(config.title, headX, wide ? 98 : -83, 19, fg, headWidth);
  lines.forEach((label, i) =>
    text(
      label.trim(),
      infoX,
      infoY + (i - (lines.length - 1) * 0.5) * (hintSize + 4),
      hintSize,
      fg,
      wide ? 210 : 338,
      'center',
      600,
    ),
  );
  if (phase === 'ready') {
    const y = wide ? 393 : 563;
    box(infoX - 85, y - 19, 170, 38, game.night ? cream : ink, 19);
    text(words[9], infoX, y, 16, game.night ? ink : cream, 148);
  }
}
function pill(x, y, label, selected) {
  box(x - 113, y - 24, 226, 48, selected ? sea : '#e9e6d9', 24);
  text(label, x, y, 18, selected ? cream : ink, 206);
}
function musicButton(x, y) {
  ball(x, y, 20, ink);
  const color = audio.music ? light : '#a2aabe';
  line([x - 4, y + 6, x - 4, y - 6, x + 8, y - 9, x + 8, y + 4], color, 2.8);
  line([x - 4, y - 3, x + 8, y - 6], color, 2);
  oval(x - 7, y + 6, 4.8, 3.6, color);
  oval(x + 5, y + 4, 4.8, 3.6, color);
  if (!audio.music) line([x - 10, y - 10, x + 10, y + 10], red, 3);
}
function overlay() {
  box(0, 0, 360, 480, 'rgba(16,20,40,0.62)');
  box(15, 16, 330, 448, light, 26);
  if (phase === 'help') {
    text(words[16], 180, 53, 23, ink, 291);
    let y = 96;
    helpRows.forEach((rows, i) => {
      ball(45, y, 12, sea);
      text(i + 1, 45, y, 13, light);
      for (const row of rows) {
        text(row.trim(), 66, y, helpSize, ink, 263, 'left', 600);
        y += helpSize + 5;
      }
      y += 13;
    });
    pill(180, 420, words[17], true);
    return;
  }
  text(words[1], 180, 55, 23, ink, 278);
  text(g.score, 180, 98, 39, ink, 247);
  text(words[0] + '  ' + Math.max(best, g.score), 180, 133, 15, sea, 258);
  pill(180, 184, words[2], true);
  pill(180, 241, words[3], false);
  text(words[10], 180, 295, 17, sea, 244);
  if (g.words?.rules) text(words[16], 180, 347, 17, ink, 236);
  for (const [x, on, label] of [
    [103, audio.music, 12],
    [257, audio.effects, 14],
  ]) {
    box(x - 70, 388, 140, 50, on ? sea : '#e9e6d9', 18);
    text(words[on ? label : label + 1], x, 413, 16, on ? light : ink, 127);
  }
}
function draw() {
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  box(0, 0, w, h, game.bg);
  if (framed) {
    box(0, 0, w, h, d.gradient(0, 0, 0, h, '#101a3215', '#101a3200', '#101a322d'));
    box(dx - 1.5, dy - 1.5, 360 * z + 3, 480 * z + 5, '#111b3638', 2);
  }
  ctx.translate(dx, dy);
  ctx.scale(z, z);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 360, 480);
  ctx.clip();
  box(0, 0, 360, 480, game.bg);
  scenery();
  g.scene.draw();
  for (const p of g.particles) ball(p.x, p.y, p.t * 9, p.color);
  if (g.flash > 0) {
    ctx.strokeStyle = red;
    ctx.lineWidth = g.flash * 56;
    ctx.strokeRect(0, 0, 360, 480);
  }
  ctx.restore();
  hud();
  if (!player && (phase === 'pause' || phase === 'help')) overlay();
  if (phase === 'count') {
    box(0, 0, 360, 480, 'rgba(16,20,40,0.4)');
    ball(180, 232, 46, ink);
    text(Math.min(3, Math.ceil(countdown / g.song.beat)), 180, 232, 44, cream);
  }
  player?.draw(ctx);
}
function advance(ms) {
  const elapsed = last ? Math.min(0.09, Math.max(0, (ms - last) / 1000)) : 0;
  last = ms;
  if (phase === 'count') {
    countdown -= elapsed;
    if (countdown <= 0) play();
    dirty = true;
  } else if (phase === 'play') {
    acc += elapsed;
    while (acc >= 1 / 60 && !g.over) {
      g.step(1 / 60);
      acc -= 1 / 60;
    }
    if (g.over) finish();
    dirty = true;
  }
  if (dirty) {
    draw();
    dirty = false;
  }
  requestAnimationFrame(advance);
}
function finish() {
  if (phase === 'done') return;
  phase = 'done';
  if (arcade && g.top > g.score) g.score = g.top;
  // An open end card closes with the result that its own button gives.
  if (!g.over) g.leave?.();
  const early = !g.over && !g.ended;
  g.finish(g.win);
  if (early) wx.experimental?.progress?.({ result: 'quit' });
  g.discard?.(g.win);
  g.scene.cancel?.();
  pointer = null;
  audio.dispose();
  if (g.score > best) {
    try {
      wx.setStorageSync?.('best', g.score);
    } catch {}
  }
  wx.invoke('finish', { score: g.score }, () => {});
}
function play() {
  audio.play();
  phase = 'play';
  last = 0;
  dirty = true;
}
function pause() {
  if (phase === 'play' || phase === 'ready' || phase === 'count') {
    beforePause = phase === 'ready' ? 'ready' : 'play';
    pointer = null;
    g.scene.cancel?.();
    audio.pause();
    phase = 'pause';
    dirty = true;
  }
}
function tapControl(x, y) {
  if (phase === 'done') return true;
  if (player) {
    if (phase === 'ready' && startButton && Math.abs(x * z + dx - startButton.x) <= startButton.width / 2 && Math.abs(y * z + dy - startButton.y) <= 22) {
      play();
      return true;
    }
    return false;
  }
  if (phase === 'help') {
    if (Math.abs(x - 180) < 117 && Math.abs(y - 420) < 27) phase = returnTo;
    return true;
  }
  if (phase === 'pause') {
    if (Math.abs(x - 180) < 117) {
      if (Math.abs(y - 184) < 26) {
        if (beforePause === 'ready') phase = 'ready';
        else if (game.rhythm) {
          audio.unlock();
          last = 0;
          countdown = 3 * g.song.beat;
          phase = 'count';
        } else play();
      } else if (Math.abs(y - 241) < 26) reset();
      else if (Math.abs(y - 295) < 24) finish();
      else if (g.words?.rules && Math.abs(y - 347) < 24) {
        returnTo = 'pause';
        phase = 'help';
        wx.experimental?.progress?.({ help: true });
      }
    }
    if (Math.abs(y - 413) < 27) {
      if (Math.abs(x - 103) < 72) audio.set('music', !audio.music);
      if (Math.abs(x - 257) < 72) {
        audio.set('effects', !audio.effects);
        audio.tone(660);
      }
    }
    return true;
  }
  const mx = buttonX + (wide ? 55 : 148);
  if (Math.hypot(x - mx, y - buttonY) < 24) {
    audio.set('music', !audio.music);
    return true;
  }
  if (g.words?.rules && Math.hypot(x - mx - 50, y - buttonY) < 24) {
    pause();
    returnTo = beforePause === 'ready' ? 'ready' : 'pause';
    phase = 'help';
    wx.experimental?.progress?.({ help: true });
    return true;
  }
  if (Math.hypot(x - buttonX, y - buttonY) < 28) {
    pause();
    return true;
  }
  if (phase === 'ready' && Math.abs(x - infoX) < 92 && Math.abs(y - (wide ? 393 : 563)) < 26) {
    play();
    return true;
  }
  return false;
}
function input(kind, id, x, y) {
  if (kind === 'down') {
    if (pointer !== null && !(game.taps && !g.scene.run?.held)) return;
    dirty = true;
    if (tapControl(x, y) || phase === 'count') return;
    if (x < 0 || y < 0 || x > 360 || y > 480) return;
    if (phase === 'ready') play();
    pointer = id;
  }
  if (phase !== 'play' || g.over || id !== pointer) return;
  g.scene[kind]?.(g.clamp(x, 0, 359.99), g.clamp(y, 0, 479.99));
  if (kind === 'up' || kind === 'cancel') pointer = null;
}
function touch(kind, e) {
  for (const p of e.changedTouches) {
    if (player?.touch(kind, p.clientX, p.clientY)) { dirty = true; continue; }
    input(kind, p.identifier, (p.clientX - dx) / z, (p.clientY - dy) / z);
  }
}
function keyboard(kind, e) {
  if (e.repeat || player?.blocked) return;
  if (framed && kind === 'down') {
    if (phase === 'ready' && startButton && (e.key === 'Enter' || e.key === ' ')) { play(); return; }
    if (phase === 'play' && (e.key === 'Enter' || e.key === 'Backspace')) {
      g.scene.key?.(e.key, true, false);
      dirty = true;
      return;
    }
  }
  if (!game.keys) return;
  if (kind === 'down' && phase !== 'ready' && phase !== 'play') return;
  const key = e.key.toLowerCase();
  const index = game.keys.indexOf(key);
  if (index < 0) return;
  input(kind, key, ((index + 0.5) * 360) / game.keys.length, 423);
}
reset();
resize();
wx.onTouchStart((e) => touch('down', e));
wx.onTouchMove((e) => touch('move', e));
wx.onTouchEnd((e) => touch('up', e));
wx.onTouchCancel((e) => touch('cancel', e));
wx.onKeyDown?.((e) => keyboard('down', e));
wx.onKeyUp?.((e) => keyboard('up', e));
wx.onHide(() => { if (player && !player.opened) player.open(); else pause(); });
wx.onAudioInterruptionBegin?.(() => { if (player && !player.opened) player.open(); else pause(); });
wx.onShow(() => {
  dirty = true;
  last = 0;
});
wx.onWindowResize(resize);
wx.setPreferredFramesPerSecond(game.fps || 40);
requestAnimationFrame(advance);
