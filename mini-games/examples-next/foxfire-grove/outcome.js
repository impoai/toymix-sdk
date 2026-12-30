'use strict';
module.exports = function outcome(v) {
  const { d, layout: l, words: w, b, art, clock: t } = v;
  const { c, halo, block, grad, rim, bevel, gem, line, text, gold, cream, pattern, button } = d;
  const cx = l.w / 2,
    cy = l.h / 2;
  const lost = b.phase === 'lost',
    last = b.phase === 'final',
    won = !lost && !v.hold;
  block(l.bounds.x, l.bounds.y, l.bounds.w, l.bounds.h, '#0a0d1bc4');
  c.save();
  c.translate(cx, cy);
  c.scale(v.zoom, v.zoom);
  const tone = won ? '#ffe39a' : cream;
  halo(0, -69, 170, won ? '#ffab4b73' : '#887fca52');
  rim(-147, -128, 294, 279, 18, true);
  bevel(-143, -124, 286, 271, 15, grad(-130, 282, ['#423047', '#20263b', '#142334']));
  c.save();
  c.beginPath();
  c.rect(-139, -103, 278, 231);
  c.clip();
  pattern(-140, -111, 280, 229, '#ffe58d0d');
  c.restore();
  if (won) art.icon(c, last ? 8 : 5, 0, -125, last ? 80 : 57, 73, Math.sin(t * 5) * 0.09);
  else if (lost) art.monster(c, b.lastLeak, 1, 0, -125, 73, 75);
  else art.icon(c, 3, 0, -126, 68, 72);
  const title = v.hold ? w.paused : lost ? w.stop : last ? w.victory : w.won;
  text(title, 0, -73, 24, tone, 256, 3, 'center', 950, true);
  if (won) {
    for (let j = 0; j < 3; j++) {
      c.save();
      const x = (j - 1) * 43,
        can = j < b.stars,
        delay = v.outTime - 0.12 * j;
      const width = !j || j === 2 ? 31 : 40;
      if (!can || delay < 0.05) c.globalAlpha = 0.2;
      if (can && delay > 0.05) halo(x, -37, 24, '#ffb21da3');
      art.icon(c, 6, x, j === 1 ? -41 : -35, width, width, Math.max(0.0, 0.42 - delay) * (j - 1));
      c.restore();
    }
  } else if (lost) {
    text(w.creeps[b.lastLeak] + ' ' + w.out, 0, -44, 15, '#ffa594', 244, 1.8);
    text(w.wave + '  ' + (b.wave + 1) + ' / ' + b.map.waves.length, 0, -21, 14, cream, 262, 1);
  } else {
    text(
      w.stages[b.index] + '   ·   ' + w.wave + ' ' + (b.wave + 1) + ' / ' + b.map.waves.length,
      0,
      -39,
      16,
      cream,
      225,
      1.7,
    );
  }
  text(w.score + '   ' + v.game.score, 0, 9, 18, gold, 218, 2.2);
  if (last) {
    const stage = [...v.wins.slice(0, 2).map((row) => row.stars), b.stars];
    for (let i = 0; i < 3; i++) {
      text(w.stages[i], -82 + i * 82, 48, 12.5, cream, 74, 2);
      for (let j = 0; j < 3; j++) {
        c.globalAlpha = j < stage[i] ? 1 : 0.23;
        art.icon(c, 6, -82 + i * 82 + (j - 1) * 17, 73, 17, 17);
      }
    }
    c.globalAlpha = 1;
  } else {
    button(
      -118,
      35,
      236,
      49,
      v.hold ? w.resume : lost ? w.retry : w.nextLevel.replace('{n}', b.index + 2),
      lost ? 'red' : 'jade',
      v.press?.key === 'resume',
      18,
    );
  }
  if (v.hold) {
    text(w.finish, 0, 112, 15, cream, 140, 1.7);
    for (const side of [-1, 1]) {
      line(side * 52, 112, side * 94, 112, '#ae8646');
      gem(side * 52, 112, 2.9, gold);
    }
  } else {
    button(-125, 93, 119, 43, w.field, 'blue', v.press?.key === 'field', 15);
    button(6, 93, 119, 43, w.finish, last ? 'jade' : 'brown', v.press?.key === 'end', 15);
  }
  c.restore();
};
