'use strict';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const dist = (x, y, X, Y) => Math.hypot(x - X, y - Y);
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function grid(x, y, left, top, size, w, h = w) {
  const a = Math.floor((x - left) / size),
    b = Math.floor((y - top) / size);
  return a < 0 || b < 0 || a >= w || b >= h ? -1 : b * w + a;
}
function round(game, d, actions) {
  const g = {
    language: actions.language || 'en',
    words: game.words?.[actions.language] || game.words?.en,
    best: actions.best || 0,
    audio: actions.audio,
    song: actions.audio?.song || (game.rhythm && require('./tracks').compose(game.rhythm)),
    get playhead() {
      return this.audio ? this.audio.time() : this.t;
    },
    d,
    clamp,
    dist,
    shuffle,
    grid,
    perform(options) {
      return require('./rhythm')(this, options);
    },
    rand: (n) => Math.floor(Math.random() * n),
    lives: game.lives || 0,
    remaining: game.time || 0,
    t: 0,
    score: 0,
    over: false,
    win: false,
    stage: 1,
    particles: [],
    bump: 0,
    flash: 0,
    bar: '',
    tone: actions.tone,
    burst(x, y, color, n = 8) {
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n,
          v = 45 + Math.random() * 95;
        if (this.particles.length < 56)
          this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, t: 0.42 });
      }
    },
    gain(n = 1, x = 180, y = 200, c = d.gold) {
      if (this.over) return;
      this.score = Math.min(999999999, this.score + n);
      this.bump = 0.2;
      this.burst(x, y, c);
      if (!game.rhythm) this.tone(460 + (this.score % 8) * 40);
    },
    hit(x, y) {
      if (this.over) return;
      this.flash = 0.28;
      this.burst(x, y, d.red);
      this.tone(143);
      if (this.lives > 0 && --this.lives === 0) this.finish();
    },
    finish(win = false) {
      this.over = true;
      this.win = win;
    },
    step(dt) {
      if (this.over) return;
      this.t += dt;
      if (game.time) {
        this.remaining = Math.max(0, game.rhythm ? game.time - this.playhead : this.remaining - dt);
        if (!this.remaining) {
          this.finish();
          return;
        }
      }
      this.bump = Math.max(0, this.bump - dt);
      this.flash = Math.max(0, this.flash - dt);
      this.particles = this.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 270 * dt;
        p.t -= dt;
        return p.t > 0;
      });
      this.scene.tick?.(dt);
    },
  };
  g.scene = game.create(g);
  return g;
}
module.exports = round;
