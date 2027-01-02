'use strict';
const { heroes } = require('./campaign');
const sin = Math.sin;
const tau = 2 * Math.PI;
const plates = [
  ['#beea75', '#6cac39', '#234e32'],
  ['#ffc368', '#e86626', '#832926'],
  ['#baf9ff', '#63cede', '#245581'],
  ['#ffda6b', '#d5452c', '#88203f'],
];
const deep = '#111d30',
  wood = '#3d2230';
function backdrop(v) {
  const { layout: l, d, art, b } = v,
    { bounds: r, w, h, wide } = l;
  const { c, block, grad, pattern } = d;
  block(r.x - 2, r.y - 2, r.w + 4, r.h + 4, deep);
  if (r.x < -0.1 || r.y < -0.1) {
    const img = art.sheets[b.map.image];
    if (img) {
      c.save();
      c.globalAlpha = 0.42;
      const scale = Math.max(r.w / img.width, r.h / img.height);
      c.drawImage(
        img,
        (w - img.width * scale) / 2,
        (h - img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
      c.restore();
    }
    block(r.x - 1, r.y - 1, r.w + 2, r.h + 2, grad(r.y, r.h, ['#0c182793', '#1c1728b5', '#111827ef']));
    pattern(r.x - 2, r.y - 2, r.w + 4, r.h + 4, '#86cdd611');
  }
  if (!wide) {
    block(0, 0, w, h, '#132136');
  }
}
function drawHUD(v) {
  const { d, layout: l, art, b, words: w, clock: t } = v;
  const { w: W, h: H, wide, pad: L, side: R, map, bottom: Y } = l;
  const {
    c,
    text,
    block,
    grad,
    box,
    bevel,
    gem,
    star,
    line,
    rim,
    halo,
    arrow,
    pattern,
    poly,
    button,
    cream,
    gold,
  } = d;
  const pressed = (id) => v.press?.key === id;
  const fighting = b.phase === 'fight',
    plan = b.phase === 'plan',
    boss = b.boss;
  const count = plan ? [] : v.counts;
  const active = v.selected;
  const price = (n, x, y, size = 13, width = 44, col = '#ffe292') => {
    art.icon(c, 1, x - width * 0.33, y - 1, size + 2, size + 2);
    text(n, x + size * 0.51, y, size, col, width * 0.66, 2.1);
  };
  const divider = (x, y, len) => {
    line(x, y, x + len, y, '#0a111d', 2.3);
    line(x, y + 0.3, x + len, y + 0.3, '#ebc1768e', 0.85);
    gem(x + len / 2, y, 3.6, '#edb55b', wood);
  };
  function beam(y, width) {
    block(0, y - 4, width, 7, '#211827');
    block(0, y - 3, width, 4, grad(y - 3, 4, ['#ffe8a1', '#c27836', '#71311e']));
    for (let i = 7; i < width; i += 46) gem(i, y - 1.4, 1.5, '#ffd789');
  }
  function stat(id, value, x, y, bw, scale = 1) {
    box(x - bw / 2, y - 13, bw, 26, 10, '#0c1727', '#916143', 1.1);
    line(x - bw / 2 + 8, y + 12, x + bw / 2 - 8, y + 12, '#f8bc6242', 1);
    const z = 26 * scale;
    art.icon(c, id, x - bw / 2 + 9, y - 0.5, z, z * 0.97);
    text(value, x + 9.6, y + 0.5, 16, id === 1 ? gold : '#fff8df', bw - 26, 2);
  }
  function sign(title, x, y, width, H, size = 14) {
    const f = width / 2;
    poly(
      [x - f, y - H * 0.5, x + f, y - H * 0.5, x + f - 6, y, x + f, y + H * 0.5, x - f, y + H * 0.5, x - f + 6, y],
      grad(y - H / 2, H, ['#913b20', '#702122', '#481528']),
      '#401728',
      1.3,
    );
    for (const i of [-1, 1]) {
      line(x - f + 6, y + i * (H / 2 - 2), x + f - 6, y + i * (H / 2 - 2), '#edaf4a', 1);
      gem(x + i * (f - 12), y, 2.8, '#ffcb5b');
    }
    text(title, x, y + 0.5, size, '#fff0bd', width - 32, 2.4);
  }
  function card(i) {
    const { x, y, w: width, h } = l.hand[i];
    const sp = i === 3;
    const chosen = v.chosen === i || v.press?.key === 'hand' + i;
    const pay = sp ? 0 : heroes[i].price[0];
    const enough = sp ? fighting && !b.wait : b.gold >= pay;
    const mid = x + width / 2,
      cy = y + h / 2;
    c.save();
    if (chosen) c.translate(0, -3);
    if (pressed('hand' + i)) c.translate(0, 1.8);
    if (chosen) halo(mid, cy, width * 0.7, '#ffd135aa');
    rim(x, y, width, h, 8, chosen);
    const bg = !enough ? ['#686e72', '#414256', '#282738'] : plates[i];
    bevel(x + 3, y + 3, width - 6, h - 6, 5, grad(y, h, bg));
    c.save();
    c.beginPath();
    c.rect(x + 3, y + 4, width - 6, h - 8);
    c.clip();
    const px = wide ? x + width * 0.235 : mid;
    const py = wide ? cy - 1 : y + h * 0.35;
    const rw = wide ? width * 0.48 : width - 4;
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10 + 0.1;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      poly(
        [px, py, px + dx * rw, py + dy * rw, px + (dx - dy * 0.21) * rw, py + (dy + dx * 0.21) * rw],
        '#ffffdc21',
      );
    }
    if (!wide)
      block(
        x,
        y + h * 0.52,
        width,
        h * 0.49,
        grad(y + h * 0.52, h * 0.43, ['#12142500', '#130f23b7', '#171429ee']),
      );
    else block(x + width * 0.35, y, width * 0.65, h, grad(y, h, ['#18132244', '#201426ae']));
    c.restore();
    const sz = wide ? Math.min(59, width * 0.455) : h * 0.64;
    const ax = wide ? x + width * 0.235 : mid,
      ay = wide ? cy - 3 : y + h * 0.296;
    c.save();
    if (!enough) c.globalAlpha = 0.7;
    if (sp) {
      if (enough) halo(ax, ay, sz * 0.7, '#fff98bdb');
      art.icon(c, 4, ax, ay, sz * 0.86, sz * 0.77, -0.26);
      if (b.wait > 0) {
        c.save();
        c.beginPath();
        c.moveTo(ax, ay);
        c.arc(ax, ay, sz * 0.44, -Math.PI / 2, (tau * b.wait) / b.skillTicks - Math.PI / 2);
        c.closePath();
        c.fillStyle = '#171229aa';
        c.fill();
        c.restore();
        text(Math.ceil(b.wait / 60), ax, ay + 1, 19, '#fff8f1', 42, 3);
      }
    } else {
      art.unit(c, i, ax, ay - (chosen ? 0.9 + sin(t * 5) * 0.9 : 0), sz, sz);
    }
    c.restore();
    const apt = wide ? x + width * 0.708 : mid;
    const top = wide ? y + 13 : y + h * 0.648;
    const nm = sp ? w.spell : w.names[i];
    text(nm, apt, top, wide ? 14.6 : 12.3, '#fff8e7', wide ? width * 0.52 : width - 9, 2.85);
    if (wide)
      text(sp ? (fighting ? w.aim : w.notyet) : w.roles[i], apt, y + 30, 10.5, '#fff4cf', width * 0.51, 1.95);
    if (sp) {
      if (b.wait || !fighting) {
        const bx = wide ? apt - 20 : mid - 17,
          by = y + h - 13;
        box(bx, by, wide ? 40 : 34, 5, 2, '#241929', '#0b0c1b', 1.3);
        const f = fighting ? 1 - b.wait / b.skillTicks : 1;
        if (f > 0) box(bx, by, (wide ? 40 : 34) * f, 5, 2, fighting ? '#ffbb42' : '#ceb888');
      } else text(w.okay, apt, wide ? y + h - 14 : y + h * 0.854, 12.5, '#ffe976', width - 16, 2);
    } else {
      if (wide) box(apt - 25, y + h - 23, 50, 19, 8, '#28162295');
      price(pay, apt, wide ? y + h - 13 : y + h * 0.862, wide ? 14 : 13, 40, enough ? '#fff197' : '#ff9480');
    }
    if (chosen) {
      bevel(x + 1.4, y + 1.3, width - 2.8, h - 2.6, 7, null, '#fff792', 2.5);
      star(x + width - 8, y + 7, 5, '#fffca8');
    }
    c.restore();
  }
  function waveIcons(x, y, width) {
    if (plan) {
      const total = b.map.waves.length;
      const step = Math.min(18, (width - 14) / total);
      line(x - (total - 1) * step / 2, y, x + (total - 1) * step / 2, y, '#9f7555', 1.5);
      for (let i = 0; i < total; i++) {
        const px = x + (i - (total - 1) / 2) * step;
        gem(px, y, i === b.wave ? 6.5 : 4.5, i < b.wave ? gold : i === b.wave ? cream : '#766078', wood);
      }
      return;
    }
    const list = count.map((n, i) => ({ n, i })).filter((row) => row.n);
    const n = list.length;
    const step = Math.min(width / n, wide ? 64 : 50);
    for (let k = 0; k < n; k++) {
      const { n: qty, i } = list[k];
      const ax = x + (k - (n - 1) / 2) * step;
      const wy = wide ? 30 : Math.min(30, step * 0.605);
      art.monster(c, i, 1, ax - 6, y, wy, wy);
      text(qty, ax + 9, y + 6, 12.6, '#fff4d9', 22, 2.5);
    }
  }
  function selectedPanel() {
    const u = active.unit,
      kind = u.type,
      r = u.rank;
    const hero = heroes[kind];
    const up = l.upgrade,
      sell = l.sell,
      back = l.back;
    if (wide) {
      art.unit(c, kind, W - R / 2, 69, 76, 76);
      text(w.names[kind] + '  ·  ' + w.lvl + ' ' + (r + 1), W - R / 2, 116, 14, cream, R - 15, 2.2);
    }
    const atMax = r === 2;
    for (const [rect, hue, title, n, k] of [
      [
        up,
        atMax ? 'brown' : hero.price[r + 1] > b.gold ? 'gray' : 'jade',
        atMax ? w.max : w.upgrade,
        hero.price[r + 1],
        'upgrade',
      ],
      [sell, 'brown', !b.wave && plan ? w.undo : w.sell, '+' + b.refund(active.i), 'sell'],
      [back, 'blue', w.back, null, 'back'],
    ]) {
      const { x, y, w: width, h } = rect,
        mid = x + width / 2;
      button(x, y, width, h, null, hue, pressed(k));
      if (k === 'back') {
        text(title, mid, y + h * 0.49, 14, cream, width - 16, 2);
        continue;
      }
      const shift = !wide && k === 'upgrade' ? 19 : 0;
      if (shift) art.unit(c, kind, x + 28, y + h / 2, 43, 43);
      text(title, mid + shift, y + h * 0.34, 15, cream, width - 23 - shift * 2, 2.5);
      if (n == null) text(w.perks[kind], mid + shift, y + h * 0.68, 12, gold, width - 15 - shift * 2, 2);
      else price(n, mid + shift, y + h * 0.69, 14, 52);
    }
  }
  function report() {
    if (v.msg && v.msg.left > 0) return v.msg.text;
    if (v.chosen === 3) return w.aim;
    if (v.chosen >= 0) return w.names[v.chosen] + '  ·  ' + w.roles[v.chosen];
    if (active) {
      const { rank: r, type: i } = active.unit;
      const stats = heroes[i];
      if (r === 2) return w.names[i] + '  ·  ' + w.perks[i] + '   ·   ' + w.range + ' ' + stats.range[r];
      const range = w.range + ' ' + stats.range[r] + ' → ' + stats.range[r + 1];
      const power = r === 1 ? '↑ ' + w.perks[i] : w.power + ' ' + stats.power[r] + ' → ' + stats.power[r + 1];
      const name = wide ? '' : w.names[i] + ' ' + (r + 1) + '   ·   ';
      return name + range + '   ·   ' + power;
    }
    if (v.selection >= 0) return w.choose;
    if (plan) return (b.wave === b.map.waves.length - 1 ? w.final : w.phase) + '   ·   ' + w.help;
    if (b.aim) {
      const m = b.targets.find((o) => o.id === b.aim);
      if (m) return w.focus + '   ·   ' + w.creeps[m.kind] + '   ' + m.hp + ' / ' + m.max;
    }
    return w.go;
  }
  if (b.done) {
    const r = l.results;
    const x = r.x + r.w / 2;
    const y = wide ? 201 : Y + 47;
    const size = wide ? R - 24 : W - 32;
    const lost = b.phase === 'lost';
    if (wide) {
      block(0, 0, L, H, grad(0, H, ['#372538', '#141a2b']));
      block(W - R, 0, R, H, grad(0, H, ['#372538', '#141a2b']));
      art.icon(c, 8, L / 2, 138, 70, 68);
      sign(w.stages[b.index], L / 2, 204, L - 15, 30, 14);
      stat(0, b.life, L / 2, 253, L - 38);
      stat(1, b.gold, L / 2, 294, L - 38);
      if (lost) art.monster(c, b.lastLeak, 1, x, y - 83, 78, 78);
      else for (let i = 0; i < b.stars; i++) art.icon(c, 6, x + (i - (b.stars - 1) / 2) * 31, y - 77, 30, 31);
    } else {
      block(0, -2, W, 61, grad(-2, 60, ['#342635', '#172437']));
      beam(55, W);
      sign(w.stages[b.index], W / 2, 26, 134, 28, 15);
      stat(0, b.life, W - 49, 26, 68);
      block(0, Y, W, H - Y + 1, grad(Y, H - Y, ['#372538', '#141a2b']));
      pattern(0, Y, W, H - Y, '#fff2bc10');
      beam(Y, W);
    }
    text(lost ? w.stop : b.phase === 'final' ? w.victory : w.won, x, y, wide ? 18 : 21, lost ? '#ffaf99' : cream, size, 2.5);
    text(w.score + '  ' + v.game.score, x, y + (wide ? 39 : 28), 17, gold, size, 1.6);
    button(r.x, r.y, r.w, r.h, w.scoreboard, 'jade', pressed('results'), 17);
    return;
  }
  if (wide) {
    for (const [x, width] of [
      [0, L],
      [W - R, R],
    ]) {
      block(x, 0, width, H, grad(0, H, ['#152235', '#253047', '#1e263d', '#12192b']));
      pattern(x, 0, width, H, '#bcdbce15');
      block(x, 0, width, H, grad(0, H, ['#1713236e', '#15142500', '#18142268']));
      for (const ex of [x, x + width - 5]) {
        block(ex, 0, 5, H, '#432431');
        block(ex + 1, 0, 1.3, H, '#dd9457');
        block(ex + 3, 0, 0.7, H, '#ffc16f');
        for (let j = 8; j < H; j += 22) gem(ex + 2, j, 1.55, '#ffe099');
      }
    }
    const left = L * 0.5;
    const menu = v.viewport.player?.menu,
      crest = Math.max(left, menu ? (menu.x + menu.width - l.X) / l.s + 30 : 0);
    if (crest + 27 <= L) art.icon(c, 3, crest, 41, 51, 53, -0.04);
    text(w.title, left, 85, 23, '#fff1a2', L - 19, 3.2, 'center', 950, true);
    sign(b.index + 1 + '  ' + w.stages[b.index], left, 114, L - 17, 24, 13.3);
    stat(0, b.life, left - 27, 149, 44, v.hpPulse + 1);
    stat(1, b.gold, left + 26, 149, 58, v.coinPulse + 1);
    divider(13, 176, L - 26);
    art.icon(c, 2, left, 202, 29, 27);
    text(w.wave + '  ' + (b.wave + 1) + ' / ' + b.map.waves.length, left, 229, 16, cream, L - 16, 2);
    if (count.filter((q) => q > 0).length > 2) {
      let n = 0;
      count.forEach((q, i) => {
        if (!q) return;
        const col = n % 2;
        const cx = left + (col ? 26 : -26),
          cy = n < 2 ? 261 : 294;
        art.monster(c, i, 1, cx - 6, cy, 28, 28);
        text(q, cx + 11, cy + 5, 12.5, cream, 23, 2.2);
        n++;
      });
    } else waveIcons(left, 275, L - 22);
    divider(13, 320, L - 26);
    text(w.score, left, 341, 11, '#dfb975', L - 20, 0, 'center', 800);
    text(v.game.score, left, 363, 23, '#fff6d3', L - 10, 2.9);
    const key = pressed('hand3') || v.chosen === 3 ? 4 : 5;
    art.icon(c, key, left, 400, 26, 31);
    for (const s of [-1, 1]) {
      line(left + s * 18, 400, left + s * 40, 400, '#c59758', 1);
      gem(left + s * 40, 400, 2, '#edc974');
    }
    text(active ? w.upgrade : w.build, W - R / 2, 15, 14, gold, R - 16, 2.1);
    const message = report();
    if (plan || v.chosen >= 0 || active || v.msg || b.aim) {
      const y = map.h - 18,
        ww = Math.min(304, Math.max(146, 16 + message.length * 13));
      box(map.x + map.w / 2 - ww / 2, y - 12, ww, 24, 10, '#181526d9', '#ffd985bd', 1);
      text(message, map.x + map.w / 2, y, 12.2, '#fff6d3', ww - 17, 1.8);
    }
  } else {
    block(0, -2, W, 61, grad(-2, 60, ['#342635', '#172437', '#1e1c2b']));
    pattern(0, -5, W, 62, '#ecc68812');
    beam(55, W);
    const hLeft = Math.max(
      60,
      (v.viewport.player?.menu?.width ?? 41) / l.s + (v.viewport.player?.menu?.x ?? 0) / l.s - l.X / l.s + 6,
    );
    const inside = W - hLeft - 60;
    stat(0, b.life, hLeft + inside * 0.12, 27, inside * 0.21, v.hpPulse + 1);
    stat(1, b.gold, hLeft + inside * 0.447, 27, inside * 0.326, v.coinPulse + 1);
    stat(2, b.wave + 1 + ' / ' + b.map.waves.length, hLeft + inside * 0.817, 27, inside * 0.317);
    sign(w.stages[b.index], 63, Y - 22, 112, 23, 13);
    box(W - 98, Y - 34, 89, 23, 10, '#111622d4', '#dca761', 1);
    art.icon(c, 6, W - 85, Y - 22, 16, 15);
    text(v.game.score, W - 49, Y - 22, 13.6, cream, 54, 2.1);
    block(0, Y, W, H - Y + 1, grad(Y, H - Y, ['#372538', '#222d42', '#141a2b']));
    pattern(0, Y, W, H - Y, '#f8b97613');
    beam(Y, W);
    text(report(), W / 2, Y + 14 + (H - Y - 161) * 0.075, 13, '#fff1c7', W - 42, 1.9);
    const cy = l.action.y + l.action.h / 2;
    waveIcons(W * 0.25, cy + 5, W * 0.48);
    const wt = plan ? w.phase : w.live;
    text(wt, W * 0.25, cy - 15, 10.5, '#ffdb90', 90, 1);
  }
  if (active) selectedPanel();
  else for (let i = 0; i < 4; i++) card(i);
  const action = l.action;
  if (fighting) {
    button(action.x, action.y, action.w, action.h, '', 'blue', pressed('action'));
    const cx = action.x + action.w * 0.5;
    for (const dx of [-5, 1]) box(cx + dx, action.y + action.h * 0.5 - 7, 4, 14, 1.1, cream);
  } else {
    const label = plan ? (b.wave ? w.next : w.start) : w.go;
    const cx = action.x + action.w * 0.5;
    button(action.x, action.y, action.w, action.h, '', plan ? 'red' : 'brown', pressed('action'));
    const cy = action.y + action.h / 2;
    text(label, cx - 6, cy, wide ? 18.7 : 17, '#fffce4', action.w - 43, 3);
    if (plan) {
      const dx = wide ? 12 : 18;
      arrow(action.x + action.w - dx - 6 + sin(5 * t), cy, 1.06);
      arrow(action.x + action.w - dx + sin(5 * t), cy, 1.06);
    }
  }
  const speed = l.speed;
  box(
    speed.x + 1,
    speed.y + (wide ? 0 : 3),
    speed.w - 2,
    speed.h - (wide ? 0 : 6),
    10,
    v.speed === 2 ? '#a44719' : '#3d3944',
    v.speed === 2 ? '#ffc867' : '#c19765',
    1.4,
  );
  text(
    (wide ? w.speed + '   ' : '') + v.speed + '×',
    speed.x + speed.w / 2,
    speed.y + speed.h / 2 + 0.5,
    wide ? 14.4 : 15.3,
    gold,
    speed.w - 8,
    1.7,
  );
  if (boss) {
    const x = map.x + map.w / 2 - 69,
      y = map.y + 12;
    box(x - 9, y - 4, 156, 31, 7, '#28192deb', '#f9ce82', 1);
    text(w.creeps[3] + '  ' + Math.ceil((100 * boss.hp) / boss.max) + '%', x + 69, y + 5, 12.2, cream, 136, 2);
    box(x, y + 15, 138, 5, 2, '#382231');
    box(x, y + 15, Math.max(0.4, (138 * boss.hp) / boss.max), 5, 2, '#f64444');
  }
  if (v.banner?.left > 0) {
    const title = v.banner.text,
      mid = map.x + map.w / 2;
    c.save();
    c.globalAlpha = Math.min(1, v.banner.left * 4);
    sign(title, mid, map.y + (boss ? 76 : 47), Math.min(map.w - 12, 233), 37, 17);
    c.restore();
  }
  if (v.drag?.pointer && v.chosen >= 0 && v.drag.i < 0 && v.chosen !== 3) {
    c.save();
    c.globalAlpha = 0.88;
    art.unit(c, v.chosen, v.drag.pointer.x, v.drag.pointer.y - 19, 50, 50);
    c.restore();
  }
  if (v.warn > 0) {
    block(
      l.bounds.x,
      l.bounds.y,
      l.bounds.w,
      l.bounds.h,
      grad(map.y, map.h, ['#e4161400', '#ef091000', '#ff501b00', '#f7342866']),
    );
  }
}
module.exports = { drawHUD, backdrop };
