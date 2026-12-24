'use strict';
const { heroes, invaders } = require('./campaign');
const tau = Math.PI * 2;
const sin = Math.sin,
  cos = Math.cos;
function field(v) {
  const { d, art, b, clock: t, slow } = v,
    { c, block, line, oval, poly, box, halo, text, gem, star, ink } = d;
  const ls = v.layout,
    ratio = ls.map.w / 384 / (ls.map.h / 512),
    aspect = Math.sqrt(ratio);
  const nx = 1 / aspect,
    ny = aspect;
  const image = art.sheets[b.map.image];
  const gold = '#fff6a3',
    road = '#f5ce78';
  c.save();
  c.translate(ls.map.x, ls.map.y);
  c.scale(ls.map.w / 384, ls.map.h / 512);
  c.beginPath();
  c.rect(0, 0, 384, 512);
  c.clip();
  if (image) c.drawImage(image, 0, 0, 384, 512);
  else block(0, 0, 384, 512, '#598d57');
  const stage = b.index;
  const goal = (b.map.goal[0] * 384) / 1086,
    gy = (b.map.goal[1] * 512) / 1448;
  const bellGlow = 0.53 + 0.19 * sin(3 * t);
  for (const [x, y] of [
    [
      [53, 53],
      [112, 48],
      [162, 463],
      [236, 468],
    ],
    [
      [21, 45],
      [58, 39],
      [324, 44],
      [368, 44],
      [151, 464],
      [232, 462],
    ],
    [
      [148, 50],
      [237, 50],
      [47, 64],
      [320, 53],
      [129, 458],
      [248, 457],
    ],
  ][stage]) {
    const r = 11 + 3 * sin(3 * t + y);
    halo(x, y, r, '#ff9a248c');
    star(x, y, 2 + sin(5 * t + x), '#fffcab');
  }
  halo(goal, gy, 18 + bellGlow * 11, '#ffc02dbe');
  art.icon(c, 5, goal, gy, 13, 19, sin(t * 2) * 0.044);
  if (!slow) {
    if (stage === 0) {
      for (let i = 0; i < 23; i++) {
        const x = 361 + cos(i * 77.3) * 10,
          y = 7 + ((i * 31.7 + t * (39 + sin(i) * 18)) % 92);
        line(x, y, x + 1.5, y + 4 + sin(i * 5) * 2, '#eeffff7a', 0.75);
      }
    }
    if (stage === 1) {
      for (let i = 0; i < 30; i++) {
        const x = ((i * 53 + 11 * t) % 392) - 5,
          y = 191 + ((i * 19.61) % 36);
        if (x > 148 && x < 234) continue;
        c.globalAlpha = 0.4 + 0.35 * sin(t * 2.6 + i);
        line(x, y, x + 3 + sin(i * 17) * 2, y - 0.6, '#bbf9fc', 0.62);
        if (i % 5 === 0) star(x, y, 2.1, '#caffff');
      }
      c.globalAlpha = 1;
    }
    if (stage === 2) {
      for (let i = 0; i < 32; i++) {
        const x = (i * 119.31 + 12 * cos(t * 0.45 + i) + 384) % 384,
          y = (i * 59.73 + 11 * sin(t * 0.62 + i) + 512) % 512;
        c.globalAlpha = 0.54 + 0.45 * sin(i * 6.11 + t * 2);
        halo(x, y, 7, '#ffe97684');
        oval(x, y, 1.1, 1.1, '#fffbb0');
      }
      c.globalAlpha = 1;
    }
  }
  const planning = b.phase === 'plan';
  if (planning) {
    for (let roadId = 0; roadId < b.paths.length; roadId++) {
      const { curve, length } = b.paths[roadId];
      const dist = slow ? 132 : (t * 61 + 120) % length;
      for (let j = 0; j < 3; j++) {
        const delta = dist - j * 11;
        if (delta < 20 || delta > length - 34) continue;
        const p = curve.sample_baked(delta),
          q = curve.sample_baked(delta + 3);
        c.save();
        c.translate(p.x, p.y);
        c.rotate(Math.atan2(q.y - p.y, q.x - p.x));
        c.globalAlpha = 0.65 - 0.16 * j;
        poly([-3, -5, 2, 0, -3, 5, 0, 5, 5, 0, 0, -5], '#fff6c2', '#a04d2c', 1);
        c.restore();
      }
      c.globalAlpha = 1;
    }
  }
  const selected = v.selection,
    hover = v.drag?.i ?? -1,
    choosing = v.chosen >= 0 && v.chosen < 3;
  const selectedId = hover >= 0 ? hover : selected;
  const sel = b.pads[selectedId];
  if (sel && (sel.unit || choosing)) {
    const kind = sel.unit?.type ?? v.chosen,
      r = heroes[kind].range[sel.unit?.rank ?? 0];
    c.save();
    c.beginPath();
    c.rect(0, 0, 384, 512);
    c.arc(sel.x, sel.y, r, 0, tau);
    c.fillStyle = '#12222e42';
    c.fill('evenodd');
    const reach = sel.unit ? heroes[kind].range[sel.unit.rank + 1] : null;
    const trace = (radius, color, width) => {
      c.save();
      c.beginPath();
      c.arc(sel.x, sel.y, radius, 0, tau);
      c.clip();
      c.beginPath();
      for (const path of b.paths) {
        const points = path.trace;
        c.moveTo(points[0].x, points[0].y);
        for (const p of points) c.lineTo(p.x, p.y);
      }
      c.lineWidth = width + 2;
      c.strokeStyle = '#37262382';
      c.stroke();
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
      c.restore();
    };
    if (reach) {
      c.save();
      c.setLineDash([5, 4]);
      oval(sel.x, sel.y, reach, reach, null, '#ffd551', 1.8);
      c.restore();
      trace(reach, '#ffbc32', 6.5);
    }
    trace(r, '#e9ffbc', 5);
    oval(sel.x, sel.y, r, r, '#f4ffff29', '#214d46af', 2.8);
    oval(sel.x, sel.y, r, r, null, '#fffbd3', 1.5);
    c.setLineDash([2, 7]);
    c.lineDashOffset = -t * 10;
    oval(sel.x, sel.y, r - 4, r - 4, null, '#fffbd3be', 1.2);
    c.restore();
  }
  const focus = v.chosen === 3;
  if (focus) {
    block(0, 0, 384, 512, '#2517334d');
    for (const path of b.paths) {
      const points = path.trace;
      c.save();
      c.setLineDash([6, 5]);
      c.lineDashOffset = -t * 31;
      c.beginPath();
      for (const p of points) c.lineTo(p.x, p.y);
      c.lineWidth = 2;
      c.strokeStyle = '#ffeca8';
      c.stroke();
      c.restore();
    }
  }
  for (const pad of b.pads) {
    if (pad.unit) continue;
    const { x, y, i } = pad,
      here = i === selectedId;
    const a = (1 + sin(4 * t + i * 0.9)) * 0.5;
    if (here || choosing) {
      oval(x, y + 1, 24 * nx, 17 * ny, '#efff8f86', here ? '#ffffff' : '#fff78f', 1.75);
      halo(x, y, 31, here ? '#fff282da' : '#faffc545');
    }
    oval(x, y + 5, 21 * nx, 11 * ny, '#31332165');
    art.icon(c, 7, x, y + 1, 47 * nx, 31 * ny);
    const r = here ? 10 : 8 + a;
    c.save();
    c.translate(x, y - 1 - (choosing ? 2 * a : 0));
    const col = here ? '#ffe764' : choosing ? '#ffffb5' : '#fff2b3';
    poly(
      [-2, -r, 2, -r, 2, -2, r, -2, r, 2, 2, 2, 2, r, -2, r, -2, 2, -r, 2, -r, -2, -2, -2],
      col,
      '#704128',
      1.8,
    );
    c.restore();
  }
  for (const fire of b.fires) flames(fire);
  const actors = [];
  if (planning) {
    for (let i = 0; i < b.paths.length; i++) {
      const path = b.paths[i],
        queue = v.orders[i];
      for (let j = 0; j < queue.length; j++) {
        const kind = queue[j],
          p = path.curve.sample_baked(17 + 30 * j, true),
          dir = path.curve.sample_baked(17 + 30 * j + 9).x < p.x ? -1 : 1;
        actors.push({ y: p.y, draw: () => enemy({ x: p.x, y: p.y, kind, dir, moves: 0, id: -1 }, true) });
      }
    }
  }
  for (const p of b.pads)
    if (p.unit) actors.push({ y: p.y, draw: () => tower(p, p.unit.type, p.unit.rank, false) });
  if (sel && !sel.unit && choosing) actors.push({ y: sel.y, draw: () => tower(sel, v.chosen, 0, true) });
  for (const m of b.targets) if (m.hp > 0) actors.push({ y: m.y, draw: () => enemy(m, false) });
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();
  for (const shot of b.shots) flight(shot);
  for (const item of v.effects) fx(item);
  if (focus && v.drag?.point) {
    const p = b.near(v.drag.point);
    const valid = Math.hypot(p.x - v.drag.point.x, p.y - v.drag.point.y) <= b.radius + 12;
    oval(p.x, p.y, b.radius, b.radius, valid ? '#ff842c5e' : '#50162770', valid ? '#fff8ba' : '#ff514c', 2.5);
    oval(p.x, p.y, 7, 7, null, gold, 1.2);
    art.icon(c, 4, p.x, p.y - 13, 32, 27);
  }
  if (!slow) {
    for (const leaf of v.leaves) {
      const y = ((leaf.y + t * leaf.speed) % 548) - 18;
      const x = ((leaf.x + 31 * sin(y * 0.028 + leaf.a) + t * 6) % 430) - 24;
      const a = leaf.a + y * 0.07,
        s = leaf.scale;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.globalAlpha = 0.84;
      c.scale(s * (0.4 + 0.6 * Math.abs(cos(a))), s);
      if (stage === 0) {
        poly(
          [-4, -0.5, -1, -1, -2, -4, 0, -2, 1, -5, 2, -1, 4, -1, 2, 1, 3, 2, 0, 2, 0, 4, -1, 1, -3, 2, -2, 1],
          leaf.a % 2 > 1 ? '#e44217' : '#ff9836',
          '#a61e19a2',
          0.45,
        );
        line(0, 2, 1, -2, '#ffe56a', 0.34);
      } else if (stage === 1) poly([-3, 1, -1, -1, 2, -2, 3, 0, 1, 2, -1, 2], '#ffe0f7', '#f77896', 0.6);
      else oval(0, 0, 1.6, 2.6, '#efbafa');
      c.restore();
    }
  }
  const tint = c.createLinearGradient(0, 0, 0, 512);
  tint.addColorStop(0, '#16132069');
  tint.addColorStop(0.065, '#12132100');
  tint.addColorStop(0.934, '#16132000');
  tint.addColorStop(1, '#16132070');
  block(0, 0, 384, 512, tint);
  c.restore();

  function tower(p, type, rank, ghost) {
    const h = p.unit;
    const active = !ghost && p.i === v.selection;
    const age = slow ? 1 : t - (v.drop[p.i] ?? -20);
    const build = age < 0.26 ? 1 + 0.1 * sin(age * 22) : 1;
    const shot = (h?.shot ?? 0) / 10;
    const dir = h?.dir ?? 1;
    const lean = sin(shot * 3.14);
    const x = p.x,
      y = p.y;
    c.save();
    c.translate(x, y);
    c.scale(nx, ny);
    if (ghost) c.globalAlpha = 0.68;
    if (active || ghost) oval(0, 1, 30, 17, '#fffabd6d', '#fff8be', 2);
    oval(1, 2, 24, 9, '#17202369');
    c.scale(build, build);
    const W = rank === 0 ? 44 : rank === 1 ? 49 : 54,
      H = rank === 0 ? 27 : rank === 1 ? 31 : 38;
    const crest = rank === 0 ? 15 : rank === 1 ? 19 : 25;
    art.unit(c, type + (rank === 0 ? 3 : 6), 0, -H / 2 + 7, W, H);
    const w = type === 2 ? 35 + rank * 1.5 : 34 + rank * 1.5;
    const bx = -dir * (1.2 + 3.3 * lean),
      by = -crest - w * 0.41 + (slow ? 0 : sin(t * 3 + p.i) * 0.92) - lean * 3.3;
    if (rank === 2) {
      halo(1, by, 24, '#ffdc5d79');
      star(15, by - 12, 2.9 + sin(t * 4), gold);
    }
    art.unit(c, type, bx, by, w, w, dir < 0, -lean * 0.14);
    if (shot > 0.62) {
      halo(dir * 16, by + 2, 12, ['#ffe65fee', '#ffb034ff', '#9bfcfffa'][type]);
      star(dir * 16, by + 2, 6 + shot * 2, '#fffedd');
    }
    if (rank > 0) for (let j = 0; j < rank + 1; j++) art.icon(c, 6, 7 * (j - rank / 2), 5, 8.2, 8.2);
    if (active) {
      const a = by - w * 0.5 - 8 + 2 * sin(t * 4);
      poly([-6, a - 3, 0, a + 3, 6, a - 3], '#ffee68', '#6a3918', 1.3);
    }
    c.restore();
  }
  function enemy(m, preview) {
    const boss = m.kind === 3,
      def = invaders[m.kind],
      w = def.size;
    const frame = preview ? 1 : Math.floor(m.moves / (boss ? 5 : 6)) % 4;
    const hit = m.flashing / 6 || 0;
    const x = m.x,
      y = m.y;
    c.save();
    c.translate(x, y);
    c.scale(nx, ny);
    oval(0, 0, w * 0.47, w * 0.17, '#31172b55');
    if (m.id === b.aim) oval(0, 0, w * 0.65, w * 0.31, '#ff4f2a49', '#ff481c', 2.2);
    if (m.chill > 0 || m.stun > 0)
      oval(0, 0, w * 0.55, w * 0.23, m.stun ? '#ffd45ad4' : '#b7faffbb', '#eaffff', 1.15);
    if (boss && m.marked) halo(0, -22, 39, '#ff382ce7');
    const rise = preview ? sin(t * 3 + y) * 1.4 : Math.abs(sin(m.moves * 0.28)) * 1.55;
    const yy = -w * 0.417 - rise;
    art.monster(c, m.kind, frame, -hit * 1.5 * m.dir, yy, w, w * 1.02, m.dir < 0, -hit * 0.126);
    if (m.chill > 0) {
      for (const side of [-1, 1]) {
        const dx = w * 0.4 * side;
        poly([dx - 4, 0, dx + side * 1, -8, dx + 3, 0], '#79effce0', '#fff', 0.9);
        gem(dx, yy + sin(t * 5 + side) * 4, 1.9, '#b1ffff', '#2985ac');
      }
    }
    if (m.break > 0) {
      const s = -w * 0.42;
      poly([s, -15, s + 5, -15, s + 1, -10, s + 4, -10, s - 2, -4, s, -9, s - 3, -9], '#ffed60', '#9e3018', 0.8);
    }
    if (hit > 0.42) star(w * 0.23, yy - 3, 7 * hit, '#fffab9');
    if (!preview && (m.hp < m.max || boss || b.aim === m.id)) {
      const xx = boss ? 42 : 23,
        cy = yy - w * 0.5 - 3;
      box(-xx / 2 - 1, cy - 1, xx + 2, 4.7, 2, '#36182a');
      const pct = m.hp / m.max;
      box(-xx / 2, cy, xx * pct, 2.5, 1, pct > 0.5 ? '#8ce93e' : pct > 0.22 ? '#ffc037' : '#fa493b');
      if (m.id === b.aim) {
        poly([-5, cy - 9, 0, cy - 3, 5, cy - 9], '#ff3b28', '#fff', 1.1);
      }
    }
    c.restore();
  }
  function flight(bolt) {
    const f = Math.min(1, bolt.age / bolt.duration),
      k = bolt.kind;
    const dx = bolt.x - bolt.x0,
      dy = bolt.y - 10 - bolt.y0;
    const arc = [4, 38, 12][k],
      x = bolt.x0 + dx * f,
      y = bolt.y0 + dy * f - 4 * arc * f * (1 - f);
    const a = Math.atan2(dy - 4 * arc * (1 - 2 * f), dx);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    if (!k) {
      line(-16, 0, 3, 0, '#56351e', 2.5);
      line(-15, -0.3, 2, -0.3, '#fff189', 1.15);
      poly([5, 0, -2, -3, -1, 0, -2, 3], '#ffffd5', '#694b21', 0.85);
      poly([-10, 0, -14, -3, -18, -3, -15, 0, -18, 3, -14, 3], '#e7ff75', '#3a681b', 0.65);
    } else if (k === 1) {
      halo(0, 0, 10, '#ffbf43c3');
      line(-10, 0, -2, 0, '#d1481a', 3);
      star(-8, 0, 3.9, '#ffed54');
      oval(0, 0, 4.8, 4.8, '#352231', '#ffb52d', 1.3);
      oval(-1, -1.8, 1.7, 1.1, '#fffccf');
    } else {
      halo(0, 0, 13, '#3cfcffff');
      line(-18, 0, -3, 0, '#80fffa96', 4);
      poly([-15, 0, -2, -4, 6, 0, -2, 4], '#54d6ff', '#eaffff', 1.3);
      poly([-8, 0, -2, -2, 6, 0], '#fff');
    }
    c.restore();
  }
  function flames(f) {
    const t = f.age / 60,
      r = b.radius;
    if (f.age < 14) {
      oval(f.x, f.y, r, r, '#ff651c44', '#ffa248', 2);
      const p = f.age / 14;
      const x = f.x + 47 * (1 - p),
        y = f.y - 152 * (1 - p);
      halo(x, y, 24, '#ff9400fc');
      art.icon(c, 4, x, y, 42, 33, -0.65);
      return;
    }
    c.save();
    c.translate(f.x, f.y);
    c.globalAlpha = Math.min(1, (125 - f.age) / 27);
    oval(0, 0, r, r, '#d7421957', '#ffc633eb', 1.9);
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9 + t * 1.5,
        rr = r * (i % 2 ? 0.73 : 0.53);
      let x = cos(a) * rr,
        y = sin(a) * rr;
      halo(x, y, 14, '#ff9c21d6');
      art.icon(c, 4, x, y, 15, 13, -0.8 + sin(a * 4) * 0.2);
    }
    c.restore();
  }
  function fx(e) {
    const f = e.age / e.life;
    if (f >= 1) return;
    const x = e.x + e.dx * f,
      y = e.y + e.dy * f + (e.gravity || 0) * f * f;
    c.save();
    c.globalAlpha = Math.min(1, 2 * (1 - f));
    c.translate(x, y);
    if (e.type === 'ring') {
      const r = e.size * (1 - (1 - f) * (1 - f));
      oval(0, 0, r, r * 0.82, null, e.color, 2.5 * (1 - f) + 0.5);
      if (f < 0.55) halo(0, 0, e.size * (1 - f), e.color + 'a3');
    } else if (e.type === 'spark') {
      c.rotate(f * 5.6 + e.r);
      star(0, 0, e.size * (1 - 0.47 * f), e.color);
    } else if (e.type === 'smoke') {
      oval(0, 0, e.size * (0.35 + f), e.size * (0.4 + f), e.color);
    } else if (e.type === 'coin') {
      art.icon(c, 1, -8, 0, 11, 11);
      text('+' + e.n, 5, 0, 10.2, '#fff6a3', 26, 2.6);
    } else if (e.type === 'life') {
      art.icon(c, 0, -8, 0, 14, 13);
      text('−' + e.n, 6, 0, 12, '#fff2d9', 25, 2.8);
    } else if (e.type === 'burst') {
      for (let i = 0; i < 7; i++) {
        const angle = (tau * i) / 7 + e.r;
        const r = e.size * f;
        oval(cos(angle) * r, sin(angle) * r, 3 + 6 * (1 - f), 3 + 6 * (1 - f), e.color, '#8c351d9c', 0.67);
        star(cos(angle) * r * 0.8, sin(angle) * r * 0.8, 7 * (1 - f), '#fff697');
      }
      halo(0, 0, 22 * (1 - f), '#fff7adf5');
    }
    c.restore();
  }
}
module.exports = field;
