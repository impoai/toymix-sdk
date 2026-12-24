'use strict';
module.exports = function art(ctx) {
  const tau = Math.PI * 2,
    ink = '#202840',
    cream = '#fff8e6',
    gold = '#ffbd39',
    red = '#f85c4e',
    sea = '#148578';
  function gradient(x, y, x2, y2, ...colors) {
    const g = ctx.createLinearGradient(x, y, x2, y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function glow(x, y, r, color) {
    const fade = ctx.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, color);
    fade.addColorStop(1, color.slice(0, 7) + '00');
    ball(x, y, r, fade);
  }
  function path(x, y, segments, color, width = 0) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (const part of segments) {
      if (part.length === 6) ctx.bezierCurveTo(...part);
      else if (part.length === 4) ctx.quadraticCurveTo(...part);
      else ctx.lineTo(...part);
    }
    if (width) stroke(color, width);
    else {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function box(x, y, w, h, fill, r = 0) {
    ctx.fillStyle = fill;
    if (!r) ctx.fillRect(x, y, w, h);
    else {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, Math.min(w / 2, h / 2, r));
      ctx.fill();
    }
  }
  function oval(x, y, w, h, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.01, w), Math.max(0.01, h), 0, 0, tau);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function ball(x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, tau);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function stroke(color, n) {
    ctx.strokeStyle = color;
    ctx.lineWidth = n;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function line(v, c = ink, n = 3, closed = false) {
    ctx.beginPath();
    ctx.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) ctx.lineTo(v[i], v[i + 1]);
    if (closed) {
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    } else stroke(c, n);
  }
  function poly(v, c) {
    line(v, c, 0, true);
  }
  function ring(x, y, r, c = ink, n = 3, a = 0, b = tau) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), a, b);
    stroke(c, n);
  }
  function at(x, y, scale, angle, paint) {
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    if (scale !== 1) ctx.scale(scale, scale);
    paint();
    ctx.restore();
  }
  function text(s, x, y, size, c = ink, max = 344, align = 'center', weight = 700) {
    s = String(s);
    ctx.font = weight + ' ' + size + 'px sans-serif';
    if (s.length > 3 && max) {
      const w = ctx.measureText(s).width;
      if (w > max) ctx.font = weight + ' ' + Math.floor((size * max) / w) + 'px sans-serif';
    }
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c;
    ctx.fillText(s, x, y);
  }
  function star(x, y, r, c = gold, sides = 5, phase = -Math.PI / 2) {
    let p = [];
    for (let i = 0; i < sides * 2; i++) {
      const a = phase + (i * Math.PI) / sides,
        len = r * (i % 2 === 0 ? 1 : 0.48);
      p.push(x + Math.cos(a) * len, y + Math.sin(a) * len);
    }
    poly(p, c);
  }
  function face(x, y, r, sad = false) {
    const q = r * 0.12;
    for (const i of [-1, 1]) {
      if (sad) line([x + i * r * 0.62, y - r * 0.2, x + i * r * 0.32, y], ink, q);
      else oval(x + i * r * 0.49, y, q, q * 1.3, ink);
      oval(x + i * r * 0.78, y + 0.29 * r, q * 1.8, q, '#fa8975');
    }
    ring(x, y + (sad ? 0.55 : 0.18) * r, 0.21 * r, ink, q, sad ? Math.PI : 0, sad ? tau : Math.PI);
  }
  function cat(x, y, r, c = gold, a = 0, sad = false) {
    at(x, y, r / 30, a, () => {
      poly([-28, -2, -25, -31, -5, -15, 5, -15, 25, -31, 28, -2], c);
      poly([-22, -13, -21, -24, -10, -14, 10, -14, 21, -24, 22, -13], '#e88670');
      oval(0, 2, 30, 23, c);
      oval(0, 12, 15, 11, cream);
      face(0, 1, 21, sad);
      poly([-3, 7, 3, 7, 0, 10], ink);
      for (let i of [-1, 1]) {
        line([i * 22, 5, i * 33, 2], ink, 1.8);
        line([i * 22, 10, i * 31, 13], ink, 1.8);
      }
    });
  }
  function fish(x, y, r, c = '#3a9cb6', a = 0) {
    at(x, y, r / 21, a, () => {
      poly([9, 0, 24, -12, 24, 12], c);
      oval(-2, 0, 18, 12, c);
      line([0, 5, 7, 4, 4, 9], cream, 2);
      ball(-11, -2, 2.5, ink);
    });
  }
  function cloud(x, y, r, c = cream) {
    ball(x, y, r * 0.55, c);
    ball(x - r * 0.5, y + r * 0.13, r * 0.34, c);
    ball(x + r * 0.53, y + r * 0.08, r * 0.4, c);
    box(x - r * 0.8, y + r * 0.2, r * 1.6, r * 0.33, c, r * 0.2);
  }
  function leaf(x, y, r, a = 0, c = sea) {
    at(x, y, r, a, () => {
      oval(0, -0.54, 0.36, 0.61, c);
      line([0, 0, 0, -0.72], '#a8d775', 0.085);
    });
  }
  function tile(c, b, paint) {
    box(0, 0, 100, 100, c);
    ball(24, 80, 67, b);
    star(13, 18, 7, cream, 4);
    star(87, 31, 4, cream, 4);
    paint();
  }
  return {
    ctx,
    gradient,
    glow,
    path,
    ink,
    cream,
    gold,
    red,
    sea,
    tau,
    box,
    oval,
    ball,
    line,
    poly,
    ring,
    at,
    text,
    star,
    face,
    cat,
    fish,
    cloud,
    leaf,
    tile,
  };
};
