'use strict';
const tau = Math.PI * 2;
function disk(ctx, x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, tau); ctx.fill();
}
function leaf(ctx, x, y, angle, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, -size * 0.55, size * 0.35, size, -0.25, 0, tau); ctx.fill(); ctx.restore();
}
function ground(ctx, round) {
  const gradient = ctx.createLinearGradient(0, 80, 360, 370);
  gradient.addColorStop(0, '#223f47'); gradient.addColorStop(1, '#173139');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 360, 480);
  ctx.fillStyle = '#365b5b'; ctx.fillRect(22, 94, 316, 272);
  ctx.fillStyle = '#29494a'; ctx.fillRect(28, 100, 304, 260);
  for (let row = 0; row < 10; row++) for (let col = 0; col < 12; col++) {
    const x = 32 + col * 26, y = 100 + row * 26;
    ctx.strokeStyle = (row + col) % 3 ? '#315152' : '#3c5b58'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 24, 24);
    if ((row * 7 + col) % 7 === 0) {
      leaf(ctx, x + 4, y + 19, -0.8, 4, '#4e7b63'); leaf(ctx, x + 6, y + 20, 0.7, 3, '#668a6a');
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = i * 31 + 7;
    leaf(ctx, x, 100, -0.7, 11 + i % 5, '#203c37');
    leaf(ctx, x + 7, 364, 2.5, 9 + i % 4, '#577e62');
  }
  for (const [x, y, w, h] of round.walls) {
    ctx.fillStyle = '#112b32'; ctx.fillRect(x + 4, y + 7, w, h);
    ctx.fillStyle = '#78918a'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#93aa96'; ctx.fillRect(x, y, w, 4);
    ctx.strokeStyle = '#4e706a'; ctx.lineWidth = 2;
    for (let yy = y + 22; yy < y + h; yy += 22) {
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
    }
    for (let i = 0; i < 3; i++) leaf(ctx, x + 7 + i * (w - 10) / 3, y + 8, 0.3 + i, 9, '#4a775e');
  }
}
function world(ctx, round, reduced) {
  for (const flower of round.flowers) {
    const { x, y } = flower, open = flower.bloomed ? 1 : flower.charge;
    disk(ctx, x, y + 7, 14, '#153533');
    leaf(ctx, x - 4, y + 5, -0.8, 12, '#67906c'); leaf(ctx, x + 5, y + 6, 0.8, 11, '#8fa66d');
    const sway = reduced ? 0 : Math.sin(round.clock * 2 + x) * 0.08;
    for (let i = 0; i < 6; i++) {
      const angle = i * tau / 6 + sway;
      const radius = 4 + open * 7;
      disk(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 5 + open * 2.5, flower.bloomed ? '#ffdca4' : '#a1b9b8');
    }
    disk(ctx, x, y, 4.5, flower.bloomed ? '#ffb862' : '#607f85');
    if (!flower.bloomed) {
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#83cbbb'; ctx.beginPath();
      ctx.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + tau * open); ctx.stroke();
    }
  }
  for (const moth of round.moths()) {
    const flap = reduced ? 1 : 0.7 + Math.sin(round.clock * 14) * 0.3;
    ctx.save(); ctx.translate(moth.x, moth.y); ctx.scale(1, flap);
    leaf(ctx, -2, 2, -1.1, 11, '#b385b7'); leaf(ctx, 2, 2, 1.1, 11, '#d5a3ca'); ctx.restore();
    disk(ctx, moth.x, moth.y, 3.6, '#49395d');
    disk(ctx, moth.x - 1, moth.y - 2, 1, '#fff0d5');
  }
  const { x, y } = round.lantern;
  disk(ctx, x, y + 11, 11, '#132e32');
  ctx.strokeStyle = '#e9b76e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 8, 6, Math.PI, tau); ctx.stroke();
  ctx.fillStyle = '#d59a56'; ctx.fillRect(x - 9, y - 6, 18, 18);
  ctx.fillStyle = '#fff1bf'; ctx.fillRect(x - 5, y - 4, 10, 13);
  ctx.fillStyle = '#805736'; ctx.fillRect(x - 11, y + 10, 22, 3);
  ctx.strokeStyle = '#fff0bc'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 9); ctx.stroke();
}
function label(ctx, text, x, y, size = 14, color = '#f7e5bd', max = 320) {
  ctx.font = '600 ' + size + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(text, x, y, max);
}
function hud(ctx, round, words, preset) {
  ctx.fillStyle = '#122e36'; ctx.fillRect(0, 0, 360, 90); ctx.fillRect(0, 374, 360, 106);
  label(ctx, words.gate + ' ' + (round.gate + 1) + ' / 6', 72, 22, 14);
  label(ctx, Math.ceil(round.remaining) + ' s', 297, 22, 16, round.remaining < 10 ? '#ffaf94' : '#ffe6a5');
  round.flowers.forEach((flower, i) => {
    const x = 180 + 43 * (i - (round.flowers.length - 1) / 2);
    for (let j = 0; j < 6; j++) {
      const a = j * tau / 6;
      disk(ctx, x + Math.cos(a) * 8, 52 + Math.sin(a) * 8, 4.5, flower.bloomed ? '#ffe4ad' : '#426769');
    }
    disk(ctx, x, 52, 5, flower.bloomed ? '#e39c53' : '#254950');
  });
  const done = round.phase !== 'playing';
  const notice = done ? (round.phase === 'failed' ? words.empty : words.clear) : round.notice_time > 0 ? words[round.notice] : '';
  if (notice) label(ctx, notice, 180, 78, 14, '#afe1c9');
  if (round.phase === 'cleared') {
    ctx.fillStyle = '#ffe6a5';
    ctx.beginPath(); ctx.roundRect(52, 395, 256, 48, 16); ctx.fill();
    label(ctx, words.next, 180, 419, 17, '#153840', 234);
  } else if (!done) {
    ctx.fillStyle = '#355559';
    ctx.beginPath(); ctx.roundRect(28, 395, 304, 46, 15); ctx.fill();
    label(ctx, words.effects[preset], 129, 418, 15, '#ffe6ad', 180);
    label(ctx, words.switch, 285, 418, 13, '#d5e6de', 86);
  }
  if (done) label(ctx, '+' + round.score, 180, round.phase === 'cleared' ? 461 : 425, 17, '#ffe6ad');
}
module.exports = { ground, world, hud, disk };
