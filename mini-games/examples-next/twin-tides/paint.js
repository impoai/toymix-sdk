'use strict';
const colors = { foam: '#d7f3d5', gold: '#ffdb95', coral: '#f79579', ink: '#102e42', mint: '#9ee9d2' };
const tau = Math.PI * 2;

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, tau);
  ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, points, color, width = 1) {
  ctx.beginPath(); ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function star(ctx, x, y, radius, color) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4, r = i % 2 ? radius * 0.34 : radius;
    const px = x + Math.cos(angle) * r, py = y + Math.sin(angle) * r;
    if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function glow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color); gradient.addColorStop(1, '#ffce7900');
  oval(ctx, x, y, radius, radius, gradient);
}
function lantern(ctx, item, time, reduced) {
  const bob = reduced ? 0 : Math.sin(time * 2.1 + item.id) * 2;
  const x = item.x, y = item.y + bob;
  oval(ctx, x, item.y + 9, 12, 4, '#082d4655');
  glow(ctx, x, y, 23 + item.charge * 12, '#ffd78755');
  ctx.save(); ctx.translate(x, y);
  if (!reduced) ctx.rotate(Math.sin(time + item.id) * 0.08);
  oval(ctx, 0, 0, 7, 9, '#de8e51');
  oval(ctx, 0, -1, 5.5, 7.8, colors.gold);
  line(ctx, [-3, -7, -2, 6, 2, 6, 3, -7], '#cb7b4a', 1);
  line(ctx, [-5, -8, 5, -8], colors.foam, 2);
  line(ctx, [0, 8, 0, 13], colors.gold, 1);
  star(ctx, 0, -1, 3, '#fffbe1');
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + tau * item.charge);
  ctx.strokeStyle = colors.foam; ctx.lineWidth = 2.5; ctx.stroke();
}
function boat(ctx, x, y, angle, time, moving, reduced, hurt) {
  ctx.save(); ctx.translate(x, y);
  if (!reduced) ctx.rotate(Math.sin(time * 2.8) * 0.045);
  oval(ctx, 1, 10, 17, 5, '#051c3155');
  if (moving) for (let i = 0; i < 3; i++) {
    const offset = reduced ? i * 5 : (time * 18 + i * 7) % 23;
    ctx.beginPath(); ctx.ellipse(0, 11 + offset * 0.5, 11 + offset * 0.5, 4, 0, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = '#d5f4dd44'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-15, 2); ctx.quadraticCurveTo(0, 12, 15, 2);
  ctx.lineTo(10, 12); ctx.quadraticCurveTo(0, 18, -10, 12); ctx.closePath();
  ctx.fillStyle = hurt ? colors.coral : '#bc7955'; ctx.fill();
  line(ctx, [-14, 2, 0, 6, 14, 2], colors.gold, 2);
  line(ctx, [0, 4, 0, -22], '#ffdda3', 1.8);
  ctx.beginPath(); ctx.moveTo(-1, -21); ctx.quadraticCurveTo(-17, -13, -12, -3);
  ctx.lineTo(-1, -3); ctx.closePath(); ctx.fillStyle = '#fff0c7'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, -19); ctx.lineTo(11, -7); ctx.lineTo(2, -5);
  ctx.closePath(); ctx.fillStyle = '#a8dfce'; ctx.fill();
  oval(ctx, 5, -1, 3, 4, '#162d43');
  const lampX = Math.cos(angle) * 9, lampY = Math.sin(angle) * 9 - 2;
  glow(ctx, lampX, lampY, 14, '#ffd78b88');
  star(ctx, lampX, lampY, 4, '#fff3bc');
  ctx.restore();
}
function reef(ctx, item, index) {
  const { x, y, radius: r } = item;
  oval(ctx, x, y + 5, r + 12, r * 0.7, '#87b9a31b');
  oval(ctx, x, y + 3, r + 4, r * 0.72, '#092e40aa');
  oval(ctx, x, y, r, r * 0.72, '#547b70');
  oval(ctx, x - 3, y - 5, r - 4, r * 0.54, '#80a28b');
  oval(ctx, x + 3, y - 8, r - 10, r * 0.26, '#adbb8d');
  line(ctx, [x - 7, y - 1, x - 9, y - 14, x - 4, y - 18], '#f79a78', 3);
  line(ctx, [x - 9, y - 12, x - 15, y - 15], '#f79a78', 2);
  line(ctx, [x + 8, y, x + 12, y - 12, x + 16, y - 13], '#d2e1a5', 2.5);
  star(ctx, x + (index ? -2 : 7), y + 1, 4, '#e4c79e');
}
function hazard(ctx, item, time, reduced) {
  const { x, y, radius } = item;
  oval(ctx, x, y + 7, radius + 5, 5, '#05243988');
  ctx.save(); ctx.translate(x, y);
  if (!reduced) ctx.rotate(time * 0.55 + item.id);
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8;
    line(ctx, [Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 17, Math.sin(a) * 17], colors.coral, 2.5);
  }
  oval(ctx, 0, 0, radius, radius, '#9d5265');
  oval(ctx, -2, -3, radius - 3, radius - 4, '#ed8a80');
  oval(ctx, -4, -3, 2, 2, '#fff1bc');
  oval(ctx, 4, -3, 2, 2, '#fff1bc');
  ctx.restore();
}
function field(ctx, model, view, reduced, moving, effects) {
  ctx.save(); ctx.translate(view.x, view.y); ctx.scale(view.scale, view.scale);
  const water = ctx.createLinearGradient(0, 0, 320, 220);
  water.addColorStop(0, '#236d73'); water.addColorStop(0.52, '#174d64'); water.addColorStop(1, '#102e50');
  ctx.beginPath(); ctx.roundRect(0, 0, 320, 220, 26); ctx.fillStyle = water; ctx.fill();
  ctx.save(); ctx.clip();
  const time = reduced ? 0 : model.elapsed;
  for (let row = 0; row < 13; row++) {
    const y = row * 20 - 8;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const x = i * 11 - 8, wave = Math.sin(i * 0.39 + row + time * 0.55) * 4;
      if (!i) ctx.moveTo(x, y + wave); else ctx.lineTo(x, y + wave);
    }
    ctx.strokeStyle = row % 3 ? '#b9ebd30c' : '#b9ebd31c'; ctx.lineWidth = 1; ctx.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const x = (i * 71 + 19) % 320, y = (i * 43 + 17) % 220;
    oval(ctx, x, y, 1.2, 0.6, '#c3ecd42b');
  }
  const { x, y } = model.boat;
  const angle = Math.atan2(model.aim.y, model.aim.x);
  const beam = ctx.createRadialGradient(x, y, 3, x, y, 110);
  beam.addColorStop(0, '#ffe5a15a'); beam.addColorStop(1, '#ffe3a100');
  ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i <= 24; i++) {
    const ray = angle - 0.37 + i * 0.74 / 24, dx = Math.cos(ray), dy = Math.sin(ray);
    let distance = 110;
    for (const item of model.reefs) {
      const rx = item.x - x, ry = item.y - y, along = rx * dx + ry * dy;
      const inside = item.radius * item.radius - (rx * rx + ry * ry - along * along);
      if (inside < 0) continue;
      const entry = along - Math.sqrt(inside);
      if (entry > 0) distance = Math.min(distance, entry);
    }
    ctx.lineTo(x + dx * distance, y + dy * distance);
  }
  ctx.closePath();
  ctx.fillStyle = beam; ctx.fill();
  for (const item of model.reefs) reef(ctx, item, model.reefs.indexOf(item));
  for (const item of model.lanterns) lantern(ctx, item, time, reduced);
  for (const item of model.hazards()) hazard(ctx, item, time, reduced);
  if (model.pulse_glow > 0) {
    ctx.beginPath(); ctx.arc(x, y, 18 + (1 - model.pulse_glow / 0.8) * 65, 0, tau);
    ctx.strokeStyle = '#cbffdfaa'; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const effect of effects) {
    const alpha = Math.max(0, effect.life / 0.7);
    ctx.save(); ctx.globalAlpha *= alpha;
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6, r = reduced ? 12 : (1 - alpha) * 26;
      star(ctx, effect.x + Math.cos(a) * r, effect.y + Math.sin(a) * r, 3, effect.type === 'hit' ? colors.coral : colors.gold);
    }
    ctx.restore();
  }
  boat(ctx, x, y, angle, time, moving, reduced, model.invulnerable > 1.2);
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(0.5, 0.5, 319, 219, 26); ctx.strokeStyle = '#b1e6d446'; ctx.lineWidth = 1; ctx.stroke();
  for (const [px, py] of [[20, 14], [302, 18], [14, 204], [302, 205]]) star(ctx, px, py, 2.5, '#f4c786aa');
  ctx.restore();
}
function pulseIcon(ctx, rect) {
  const x = rect.position.x + rect.size.x / 2, y = rect.position.y + rect.size.y / 2;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, tau); ctx.strokeStyle = colors.gold; ctx.lineWidth = 1.5; ctx.stroke();
  star(ctx, x, y, 6, colors.gold);
}
function backdrop(ctx, width, height) {
  const sky = ctx.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, '#173d51'); sky.addColorStop(0.5, '#102b41'); sky.addColorStop(1, '#091b31');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  glow(ctx, width * 0.82, 50, 85, '#b9dfbc12');
  for (let i = 0; i < 17; i++) star(ctx, (i * 83 + 21) % width, (i * 37 + 19) % 70, i % 3 ? 1 : 2, '#edd9a940');
}
function cover(ctx) {
  for (let i = 0; i < 4; i++) line(ctx, [8, 26 + i * 19, 26, 23 + i * 19, 45, 28 + i * 19, 84, 24 + i * 19], '#d8f5cf33', 1);
  lantern(ctx, { x: 72, y: 28, id: 0, charge: 0.6 }, 0, true);
  boat(ctx, 41, 61, -0.6, 0, true, true, false);
}
module.exports = { colors, field, backdrop, pulseIcon, cover };
