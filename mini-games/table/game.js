'use strict';
const canvas = wx.createCanvas(),
  ctx = canvas.getContext('2d');
const art = require('./art'),
  round = require('./round'),
  game = require('./play');
const config = wx.getExtConfigSync(),
  d = art(ctx);
const audio = require('./music')(wx);
let frameAt,
  accumulator = 0,
  active = null,
  ended = false,
  dirty = true;
let viewport, layer;
let metadata;
try { metadata = require('./player.json'); } catch {}
const g = round(game, d, { audio, tone: audio.tone, language: config.language });
const scene = g.scene;
scene.configure(config, require('./labels.json'));
const player = metadata ? require('./player')({
  wx, metadata, rules: typeof metadata.rules === 'string' ? require('./' + metadata.rules) : null, audio,
  own: game.guide,
  pause() { active = null; accumulator = 0; audio.pause(); scene.pause(); },
  resume() { frameAt = null; scene.resume?.(); },
  closed: (reason) => scene.playerClosed?.(reason),
  actions: () => scene.playerActions?.() ?? (metadata.mode === 'local' && scene.finishRound
    ? [{ label: require('./player-labels.json')[config.language]?.finish || require('./player-labels.json').en.finish, run() {
      const early = !g.over;
      scene.finishRound();
      // A toy may only open its own question here, or close a round that is already won.
      if (early && g.over && !g.win && !g.crowned) wx.experimental?.progress?.({ result: 'quit' });
    } }] : []),
  invalidate() {
    if (player?.opened && active !== null) { active = null; scene.cancel?.(); }
    dirty = true;
  },
}) : null;
g.player = player;
function resize() {
  const info = wx.getWindowInfo(),
    w = info.windowWidth,
    h = info.windowHeight;
  const safe = info.safeArea || { left: 0, top: 0, right: w, bottom: h };
  const width = Math.max(1, safe.right - safe.left),
    height = Math.max(1, safe.bottom - safe.top);
  const wide = width / height > 1.18;
  const z = wide ? Math.min(width / 760, height / 420) : Math.min(width / 384, height / 704);
  const span = wide ? 760 : Math.max(384, Math.min(512, width / z));
  const units = wide || scene.fluidWidth || game.fluidWidth ? span : 384;
  const ratio = Math.min(2, info.pixelRatio || 1, 1920 / Math.max(w, h));
  const v = wide ? 420 : Math.min(795, height / z);
  viewport = {
    z,
    ratio,
    wide,
    w,
    h,
    width: units,
    margin: (span - units) / 2,
    height: v,
    x: safe.left + (width - units * z) / 2,
    y: safe.top + (height - v * z) / 2,
  };
  if (player) {
    player.resize(info);
    viewport.player = Object.fromEntries(['menu', 'close', 'header', 'content'].map((key) => {
      const b = player.bounds[key];
      return [key, { x: (b.x - viewport.x) / z, y: (b.y - viewport.y) / z, width: b.width / z, height: b.height / z }];
    }));
  }
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  if (layer) layer.ctx.canvas.destroy?.();
  layer = null;
  if (wx.createOffscreenCanvas) {
    const pixels = Math.ceil(384 * z * ratio);
    const cache = wx.createOffscreenCanvas({ type: '2d', width: pixels, height: pixels });
    const paint = cache.getContext('2d');
    paint.scale(pixels / 384, pixels / 384);
    layer = art(paint);
  }
  scene.resize(viewport, layer);
  active = null;
  dirty = true;
}
function frame(now) {
  const elapsed = frameAt == null ? 0 : Math.min(0.1, Math.max(0, (now - frameAt) / 1000));
  frameAt = now;
  if (!player?.blocked && !scene.still()) {
    accumulator += elapsed;
    while (accumulator >= 1 / 60 && !g.over) {
      g.step(1 / 60);
      accumulator -= 1 / 60;
    }
    dirty = true;
  } else accumulator = 0;
  if (g.over) {
    if (!ended) {
      ended = true;
      audio.dispose();
      wx.invoke('finish', { score: g.score }, () => {});
    }
    return;
  }
  if (dirty || player?.opened) {
    const { ratio, w, h, x, y, z } = viewport;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    d.box(0, 0, w, h, game.bg);
    ctx.translate(x, y);
    ctx.scale(z, z);
    scene.draw();
    player?.draw(ctx);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
function touch(kind, event) {
  if (ended || g.over) return;
  const point = event.changedTouches[0];
  if (!point) return;
  if (player?.touch(kind, point.clientX, point.clientY)) { active = null; dirty = true; return; }
  if (kind === 'down') {
    if (active !== null) return;
    active = point.identifier;
  }
  if (active !== point.identifier) return;
  const { x, y, z } = viewport;
  if (kind !== 'down') active = null;
  scene[kind]?.((point.clientX - x) / z, (point.clientY - y) / z);
  dirty = true;
}
wx.onTouchStart((event) => touch('down', event));
wx.onTouchEnd((event) => touch('up', event));
wx.onTouchCancel((event) => touch('cancel', event));
function pause() {
  if (player) {
    audio.pause();
    if (!player.opened) player.open();
    active = null;
    dirty = true;
    return;
  }
  audio.pause();
  active = null;
  scene.pause();
  dirty = true;
}
wx.onHide(pause);
wx.onAudioInterruptionBegin?.(pause);
wx.onShow(() => {
  frameAt = null;
  dirty = true;
});
wx.onWindowResize(resize);
wx.setPreferredFramesPerSecond(36);
resize();
requestAnimationFrame(frame);
