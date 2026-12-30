'use strict';
const tau = Math.PI * 2;
function disc(c, x, y, r, color) {
  c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, tau); c.fillStyle = color; c.fill();
}
function oval(c, x, y, rx, ry, color) {
  c.save(); c.translate(x, y); c.scale(rx, ry); disc(c, 0, 0, 1, color); c.restore();
}
function polygon(c, points, color) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fillStyle = color; c.fill();
}
function path(c, points, color, width = 1) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function text(c, value, x, y, size = 15, color = '#f6e4bc', width = 340, weight = 600) {
  c.font = weight + ' ' + size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(String(value), x, y, width);
}
function glow(c, x, y, radius, color) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color); gradient.addColorStop(1, '#edbe6900');
  disc(c, x, y, radius, gradient);
}
function roof(c, x, y, width) {
  const half = width / 2;
  polygon(c, [[x - half, y + 6], [x - half + 12, y - 4], [x, y - 23],
    [x + half - 12, y - 4], [x + half, y + 6], [x, y - 8]], '#0b1b29');
  polygon(c, [[x - half, y + 1], [x - half + 15, y - 7], [x, y - 26],
    [x + half - 15, y - 7], [x + half, y + 1], [x, y - 13]], '#395b65');
  path(c, [[x - half, y + 1], [x, y - 13], [x + half, y + 1]], '#78938d', 2);
  for (let i = -3; i <= 3; i++) path(c, [[x + i * width / 9, y - 8],
    [x + i * width / 8, y + 2]], '#1b3846', 2);
  path(c, [[x - 7, y - 27], [x, y - 31], [x + 7, y - 27]], '#bd9b62', 2);
}
function lantern(c, x, y, scale = 1, lit = true) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  path(c, [[0, -22], [0, -12]], '#b9a373', 2);
  oval(c, 1, 6, 12, 16, '#081923');
  const paper = c.createLinearGradient(-10, 0, 10, 0);
  paper.addColorStop(0, lit ? '#c77643' : '#4e4542');
  paper.addColorStop(0.5, lit ? '#fff1b3' : '#9a8e76');
  paper.addColorStop(1, lit ? '#d39959' : '#5e5147');
  oval(c, 0, 0, 10, 14, paper);
  for (const offset of [-5, 0, 5]) path(c, [[offset, -11], [offset, 11]], lit ? '#a76d464f' : '#302f3e66');
  c.fillStyle = '#70543b'; c.fillRect(-7, -15, 14, 3); c.fillRect(-7, 12, 14, 3);
  path(c, [[0, 15], [0, 22]], lit ? '#dfac62' : '#6f5b4a', 2);
  path(c, [[-3, 21], [0, 26], [3, 21]], lit ? '#bf6848' : '#65534d', 2);
  if (lit) disc(c, 0, -1, 3, '#fff8d7');
  c.restore();
}
function keeper(c, x, y, scale = 1, lit = true) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  oval(c, 0, 12, 16, 6, '#081c25a6');
  polygon(c, [[-9, -4], [-15, 12], [-4, 15], [8, 13], [12, -3]], '#0b2633');
  polygon(c, [[-8, -5], [-11, 10], [-3, 12], [7, 10], [7, -4]], '#568a82');
  polygon(c, [[-6, -3], [-5, 11], [2, 13], [5, -2]], '#9dc1a5');
  path(c, [[-8, 10], [-10, 15], [-3, 15]], '#23313c', 3);
  path(c, [[5, 10], [7, 14], [12, 14]], '#23313c', 3);
  oval(c, -1, -5, 7, 8, '#fae8c1');
  path(c, [[-4, -5], [-2, -4]], '#473c37', 1.4);
  path(c, [[2, -5], [4, -5]], '#473c37', 1.4);
  polygon(c, [[-8, -2], [-3, 1], [8, -2], [4, 3], [-8, 4]], '#ba694d');
  polygon(c, [[5, 1], [13, 4], [10, 7], [4, 4]], '#d58e5d');
  polygon(c, [[-16, -8], [-2, -20], [15, -8], [5, -6], [-5, -6]], '#102a36');
  polygon(c, [[-14, -10], [-2, -19], [13, -10], [-1, -11]], '#739c91');
  path(c, [[-14, -10], [-2, -12], [13, -10]], '#d2ca9a', 1.3);
  path(c, [[-2, -18], [-2, -13]], '#b9c5a1');
  path(c, [[7, 2], [13, -1], [16, 1]], '#f0d4a0', 3);
  lantern(c, 14, 7, 0.43, lit);
  c.restore();
}
function mask(c, kind, radius) {
  c.save(); c.scale(radius / 12, radius / 12);
  if (kind === 0) {
    polygon(c, [[-11, 7], [-12, -2], [-6, -12], [2, -10], [10, -5], [11, 5], [5, 12], [-2, 9]], '#102a32');
    polygon(c, [[-9, -4], [-8, -13], [-3, -8], [5, -12], [9, -2], [6, 8], [-1, 11], [-7, 6]], '#9bb0a1');
    polygon(c, [[-7, -3], [0, -8], [7, -3], [4, 6], [0, 8], [-5, 4]], '#d4d6b7');
    path(c, [[-6, -2], [-2, 0]], '#263d40', 2.5);
    path(c, [[6, -2], [2, 0]], '#263d40', 2.5);
    disc(c, 0, 4, 2, '#796654');
  } else if (kind === 1) {
    polygon(c, [[-11, -3], [-14, -15], [-4, -8], [4, -8], [14, -15], [11, 4], [0, 13]], '#322d36');
    polygon(c, [[-10, -3], [-11, -10], [-3, -5], [4, -5], [11, -10], [9, 4], [0, 11]], '#ba7150');
    polygon(c, [[-7, -2], [0, -6], [7, -2], [4, 5], [0, 8], [-4, 5]], '#dfaa76');
    path(c, [[-7, -1], [-2, 1], [0, 7], [2, 1], [7, -1]], '#533d36', 2);
    path(c, [[-12, 6], [-7, 9]], '#e6c38c', 2);
    path(c, [[12, 6], [7, 9]], '#e6c38c', 2);
  } else if (kind === 2) {
    polygon(c, [[0, -15], [13, 0], [8, 7], [4, 13], [0, 10], [-5, 14], [-9, 6], [-13, 0]], '#173443');
    polygon(c, [[0, -12], [10, 0], [4, 9], [-3, 11], [-10, 0]], '#6395a2');
    polygon(c, [[0, -8], [5, -1], [0, 6], [-5, -1]], '#d4e0ca');
    path(c, [[-3, -1], [0, 1], [3, -1]], '#2c4d59', 2);
    path(c, [[0, 6], [0, 15]], '#9dc7c7', 1.5);
    disc(c, 0, 14, 2, '#eccb84');
    path(c, [[-12, 1], [-17, -2], [-14, 5]], '#81afb2', 2);
    path(c, [[12, 1], [17, -2], [14, 5]], '#81afb2', 2);
  } else {
    polygon(c, [[-10, 8], [-13, -3], [-9, -13], [-5, -8], [0, -15], [5, -8], [9, -13], [13, -3], [10, 8], [0, 13]], '#272a3b');
    polygon(c, [[-9, 4], [-8, -7], [0, -10], [8, -7], [9, 4], [0, 10]], '#796778');
    path(c, [[-9, -9], [-7, -15], [-3, -11], [0, -16], [3, -11], [7, -15], [9, -9]], '#dfbd80', 1.5);
    oval(c, 0, -1, 6, 8, '#142632');
    path(c, [[-5, -3], [-2, -1]], '#f6cc86', 1.5);
    path(c, [[5, -3], [2, -1]], '#f6cc86', 1.5);
    polygon(c, [[0, 0], [2, 3], [0, 6], [-2, 3]], '#f4d9a0');
    path(c, [[-12, 2], [-14, 8], [-9, 9]], '#bb9470', 2);
    path(c, [[12, 2], [14, 8], [9, 9]], '#bb9470', 2);
  }
  c.restore();
}
function drawBackdrop(c, v) {
  const a = v.area;
  c.save();
  c.beginPath(); c.rect(a.x, a.y, a.width, a.height); c.clip();
  const sky = c.createLinearGradient(0, a.y, 0, a.y + a.height);
  sky.addColorStop(0, '#0c1c2b'); sky.addColorStop(0.7, '#15343e'); sky.addColorStop(1, '#102b34');
  c.fillStyle = sky; c.fillRect(a.x, a.y, a.width, a.height);
  for (const side of [-1, 1]) {
    const x = side < 0 ? a.x + 8 : a.x + a.width - 8;
    path(c, [[x, a.y + a.height], [x - side * 8, a.y + a.height * 0.7]], '#0a202b', 7);
    for (let i = 0; i < 5; i++) polygon(c, [[x, a.y + a.height * 0.74 + i * 25],
      [x - side * 26, a.y + a.height * 0.7 + i * 25], [x - side * 7, a.y + a.height * 0.72 + i * 25]], '#173944');
  }
  c.restore();
}
function drawGarden(c, v) {
  const a = v.area, f = v.field;
  drawBackdrop(c, v);
  c.save();
  c.beginPath(); c.rect(a.x, a.y, a.width, a.height); c.clip();
  c.translate(f.x, f.y); c.scale(f.scale, f.scale);
  c.beginPath(); c.rect(0, 0, 384, 440); c.clip();
  const stone = c.createLinearGradient(0, 0, 384, 440);
  stone.addColorStop(0, '#28494e'); stone.addColorStop(0.5, '#1c3b43'); stone.addColorStop(1, '#24454a');
  c.fillStyle = stone; c.fillRect(0, 0, 384, 440);
  for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) {
    const x = col * 44 - (row % 2) * 22 + 2, y = row * 46 + 2;
    c.fillStyle = (row + col) % 3 ? '#31525244' : '#4d66643b';
    c.fillRect(x, y, 40, 42);
    path(c, [[x + 2, y + 1], [x + 36, y + 1]], '#a1b5a018');
    if ((row * 3 + col) % 7 === 0) path(c, [[x + 28, y + 27], [x + 33, y + 30], [x + 35, y + 37]], '#0e30374d');
  }
  oval(c, 192, 221, 76, 72, '#6c8e8210');
  for (const radius of [48, 67, 72]) {
    c.beginPath(); c.arc(192, 220, radius, 0, tau); c.strokeStyle = '#a0b49c1c'; c.lineWidth = 1; c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const angle = i * tau / 8;
    polygon(c, [[192 + Math.cos(angle) * 19, 220 + Math.sin(angle) * 19],
      [192 + Math.cos(angle - 0.16) * 38, 220 + Math.sin(angle - 0.16) * 38],
      [192 + Math.cos(angle) * 48, 220 + Math.sin(angle) * 48],
      [192 + Math.cos(angle + 0.16) * 38, 220 + Math.sin(angle + 0.16) * 38]], '#a5b59b18');
  }
  path(c, [[6, 435], [6, 5], [378, 5], [378, 435], [6, 435]], '#101f2a', 9);
  path(c, [[12, 431], [12, 10], [372, 10], [372, 431], [12, 431]], '#769084', 2);
  path(c, [[16, 425], [16, 15], [368, 15]], '#9eb2a136');
  for (const side of [-1, 1]) {
    const x = 192 + side * 69;
    c.fillStyle = '#122934'; c.fillRect(x - 5, 24, 10, 23);
    path(c, [[x - 3, 26], [x - 3, 46]], '#80958b', 2);
  }
  roof(c, 192, 28, 186);
  for (const [x, y] of [[21, 30], [363, 30], [21, 410], [363, 410]]) {
    oval(c, x + 3, y + 13, 18, 8, '#061b26a6');
    c.fillStyle = '#18313c'; c.fillRect(x - 10, y + 8, 20, 10);
    path(c, [[x - 10, y + 8], [x + 10, y + 8]], '#7a8974', 2);
    glow(c, x, y - 2, 67, '#f5bd5f42');
    oval(c, x, y + 10, 24, 7, '#e8c47816');
    lantern(c, x, y - 3, 0.8);
  }
  for (let i = 0; i < 12; i++) {
    const x = 25 + (i * 89) % 334, y = 21 + (i * 137) % 392;
    const drift = v.reduced_motion ? 0 : Math.sin(v.visualTime * 0.6 + i) * 3;
    disc(c, x + drift, y, i % 3 ? 0.8 : 1.2, '#d9cf8b66');
  }
  c.restore();
}
function drawActors(c, v) {
  const f = v.field, b = v.battle;
  c.save(); c.translate(f.x, f.y); c.scale(f.scale, f.scale);
  c.beginPath(); c.rect(0, 0, 384, 440); c.clip();
  for (const enemy of b.enemies) {
    const { x, y, radius: r, kind, mode } = enemy;
    c.save();
    if (mode === 'enter') {
      c.strokeStyle = '#edc688'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 12, 0, tau); c.stroke();
      c.globalAlpha = Math.min(1, 0.35 + enemy.age * 0.5);
    }
    if (mode === 'warn') {
      const charge = 1 - enemy.clock / (kind === 3 ? 1.2 : 0.85);
      const radius = r + 4 + (v.reduced_motion ? 2 : 5 * charge);
      glow(c, x, y, r * 1.85, '#f8a56384');
      c.strokeStyle = '#ffd19b'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, radius, 0, tau); c.stroke();
    }
    oval(c, x + 2, y + r * 0.75, r * 1.15, r * 0.38, '#071d29a6');
    c.save(); c.translate(x, y); mask(c, kind, r); c.restore();
    if (enemy.status.has('stun')) {
      c.strokeStyle = '#b1ead6'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 5, 0, tau); c.stroke();
      for (const side of [-1, 1]) disc(c, x + side * (r + 4), y - 5, 1.5, '#edf9c9');
    }
    c.fillStyle = '#09222d'; c.fillRect(x - r - 1, y - r - 16, r * 2 + 2, 5);
    c.fillStyle = '#e6c68e'; c.fillRect(x - r, y - r - 15, r * 2 * enemy.health.ratio, 3);
    c.restore();
  }
  for (const bolt of b.bolts) {
    const p = bolt.position, length = Math.max(0.001, bolt.velocity.length());
    path(c, [[p.x - bolt.velocity.x / length * 12, p.y - bolt.velocity.y / length * 12], [p.x, p.y]], '#e9bc6477', 5);
    disc(c, p.x, p.y, 3.5, '#fff0b5');
  }
  for (const orb of b.orbs) {
    disc(c, orb.x, orb.y, 7, '#754d5d'); disc(c, orb.x, orb.y, 4, '#e9a27b'); disc(c, orb.x - 1, orb.y - 1, 1.5, '#ffe2ad');
  }
  const p = b.player;
  glow(c, p.x + 12, p.y + 4, 58, '#f3c46537');
  keeper(c, p.x, p.y);
  if (b.invulnerable > 0) {
    c.strokeStyle = '#fff1bf'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 19, 0, tau); c.stroke();
  }
  for (const effect of v.fx) {
    const pulse = effect.kind === 'pulse', duration = pulse ? 0.55 : 0.32;
    c.globalAlpha = Math.max(0, 1 - effect.age / duration);
    c.strokeStyle = pulse ? '#bcf1d3' : effect.kind === 'hurt' ? '#f2a283' : '#f4d68d'; c.lineWidth = pulse ? 3 : 2;
    c.beginPath(); c.arc(effect.x, effect.y, pulse ? (v.reduced_motion ? 112 : 112 * Math.min(1, effect.age * 7)) : 15, 0, tau); c.stroke();
  }
  c.restore();
}
function drawOverlay(c, v) {
  const a = v.area, b = v.battle, w = v.words, middle = a.x + a.width / 2;
  c.save();
  text(c, w.watch + ' ' + (b.stage + 1) + ' / 6', middle, a.y + 20, 13, '#e5d3b1', a.width * 0.28);
  text(c, v.game.score, a.x + a.width - 43, a.y + 20, 15, '#f6da92', 70);
  if (v.screen === 'fight') {
    text(c, w.move, v.moveStick.position.x, v.moveStick.position.y + v.moveStick.radius + 17, 12, '#b5d6c5', 110);
    text(c, w.aim, v.aimStick.position.x, v.aimStick.position.y + v.aimStick.radius + 17, 12, '#e7d6b4', 110);
    const cooldown = b.pulse.time_left;
    text(c, cooldown > 0 ? Math.ceil(cooldown) + 's' : w.ready, middle, a.y + a.height - 38, 12, '#b7d6c4', 95);
  } else {
    const lost = v.screen === 'lost', complete = v.screen === 'complete';
    if (v.screen === 'results') {
      const width = Math.min(a.width - 24, 360), x = middle - width / 2;
      const height = Math.min(422, a.height - 125), y = a.y + 38 + (a.height - height - 125) / 2;
      c.fillStyle = '#071926d4'; c.fillRect(a.x, a.y + 32, a.width, a.height - 32);
      c.fillStyle = '#102b37'; c.fillRect(x, y, width, height);
      path(c, [[x, y], [x + width, y]], '#e6c17b', 2);
      text(c, w.complete, middle, y + height * 0.1, 20, '#ffe2a4', width - 24, 750);
      for (const [i, row] of v.progress.wins.entries()) {
        const py = y + height * (0.23 + i * 0.105);
        lantern(c, x + 24, py, Math.min(0.57, height / 510), true);
        text(c, w.waves[i], x + width * 0.43, py, 14, '#e0e4cb', width * 0.54);
        text(c, row.score, x + width * 0.84, py, 15, '#fadd99', width * 0.22, 700);
      }
      path(c, [[x + 18, y + height * 0.83], [x + width - 18, y + height * 0.83]], '#76928a');
      text(c, w.total + '   ' + v.game.score, middle, y + height * 0.91, 18, '#ffdf9b', width - 28, 750);
      c.restore();
      return;
    }
    if (lost || complete || v.screen === 'cleared') {
      const py = a.y + a.height - 112;
      const title = lost ? w.lost : complete ? w.complete : w.clear;
      text(c, title, middle, py, 18, lost ? '#ffbfad' : '#ffdf9b', a.width - 56, 750);
      text(c, w.waves[b.stage] + '   ·   ' + b.score, middle, py + 23, 14, '#c1e4cd', a.width - 32);
      for (const side of [-1, 1]) lantern(c, middle + side * (a.width / 2 - 24), py, 0.54, !lost);
      c.restore();
      return;
    }
    const x = a.x + 6, y = a.y + a.height * 0.2, width = a.width - 12, height = a.height * 0.57;
    const accent = '#a69b72';
    c.fillStyle = '#07192666'; c.fillRect(a.x, a.y + 34, a.width, a.height - 34);
    polygon(c, [[x, y + 14], [x + 14, y], [x + width - 14, y], [x + width, y + 14],
      [x + width, y + height - 14], [x + width - 14, y + height], [x + 14, y + height], [x, y + height - 14]], '#0d2230');
    path(c, [[x + 1, y + 16], [x + 16, y + 1], [x + width - 16, y + 1], [x + width - 1, y + 16]], accent, 1.5);
    path(c, [[x + 1, y + height - 16], [x + 16, y + height - 1], [x + width - 16, y + height - 1], [x + width - 1, y + height - 16]], accent, 1.5);
    const crestY = a.y + a.height * 0.225, crestScale = Math.min(0.82, a.height / 950);
    c.save(); c.translate(middle, crestY); c.scale(crestScale, crestScale);
    disc(c, 0, 0, 23, '#344f54');
    disc(c, -5, -4, 16, '#dfd5a0');
    disc(c, 2, -8, 15, '#344f54');
    roof(c, 0, 12, 57);
    c.restore();
    for (const side of [-1, 1]) {
      const lx = middle + side * Math.min(116, width * 0.35), ly = crestY;
      glow(c, lx, ly, 36, '#edbd6629');
      lantern(c, lx, ly, crestScale * 0.8, true);
      path(c, [[lx + side * 14, ly + 2], [lx + side * 30, ly + 7]], accent);
    }
    const title = v.screen === 'upgrade' ? w.clear : w.title;
    text(c, title, middle, a.y + a.height * 0.28, 24, '#ffe2a4', a.width - 36, 750);
    const watch = v.screen === 'upgrade' ? Math.max(0, v.progress.wins.length - 1) : b.stage;
    text(c, w.waves[watch], middle, a.y + a.height * 0.35, 16, '#b3d6c5', a.width - 36);
    for (let i = 0; i < 6; i++) {
      const px = middle + (i - 2.5) * 16, py = a.y + a.height * 0.385;
      polygon(c, [[px, py - 3], [px + 3, py], [px, py + 3], [px - 3, py]], i <= watch ? accent : '#35505a');
    }
    if (v.screen === 'ready') {
      text(c, w.touch, middle, a.y + a.height * 0.43, 13, '#f1e0bf', a.width - 36);
      text(c, w.keyboard, middle, a.y + a.height * 0.49, 12, '#b9d4cc', a.width - 36);
      keeper(c, middle, a.y + a.height * 0.582, Math.min(1, a.height / 750));
    } else text(c, w.choose, middle, a.y + a.height * 0.427, 14, '#f1e0bf', a.width - 36);
    for (const side of [-1, 1]) {
      const bx = middle + side * (width / 2 - 26), by = y + height - 21;
      path(c, [[bx, by - 12], [bx, by + 3], [bx - side * 13, by + 3]], accent);
      disc(c, bx, by - 13, 1.5, accent);
    }
  }
  c.restore();
}
module.exports = { drawBackdrop, drawGarden, drawActors, drawOverlay };
