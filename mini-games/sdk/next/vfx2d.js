'use strict';
const { Node2D } = require('./canvas');
const { Vector2 } = require('./math');
const { GL2DRenderer } = require('./gl2d');
const { CanvasMaterial2D } = require('./material2d');

class MaterialCanvas2D extends Node2D {
  constructor(host, options = {}) {
    super();
    this.host = host;
    this.size = new Vector2(options.width ?? 360, options.height ?? 480);
    this.material = new CanvasMaterial2D('none');
    this.draw_source = null;
    this._options = { ...options };
    this._time = 0; this.renderer = null;
    this.fallback_reason = '';
  }
  _internal_process(delta) { if (!this.reduced_motion && Number.isFinite(delta) && delta > 0) this._time += delta; }
  _draw_builtin() {
    if (!this.draw_source) return;
    const { x: width, y: height } = this.size;
    if (![width, height].every((n) => Number.isFinite(n) && n > 0)) throw RangeError('Invalid material canvas size');
    if (!this.renderer) this.renderer = new GL2DRenderer(this.host, { ...this._options, width, height });
    this.renderer.resize(width, height);
    const budget = this.renderer.max_pixels;
    const scale = Math.min(1, 2048 / Math.max(width, height), Math.sqrt(budget / (width * height)));
    const w = Math.max(1, Math.floor(width * scale)), h = Math.max(1, Math.floor(height * scale));
    if (!this._source) {
      try { this._source = this.host?.createOffscreenCanvas?.({ type: '2d', width: w, height: h }); } catch {}
    }
    const ctx = this._source?.getContext('2d');
    if (!ctx) {
      this.fallback_reason = 'offscreen-canvas-unavailable';
      this.ctx.save();
      try { this.draw_source(this.ctx, this.size); } finally { this.ctx.restore(); }
      return;
    }
    if (this._source.width !== w || this._source.height !== h) { this._source.width = w; this._source.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.save();
    try {
      ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
      this.draw_source(ctx, this.size);
    } finally { ctx.restore(); }
    this.renderer.render(this._source, this.ctx, this.material, { time: this._time, reduced_motion: this.reduced_motion });
    this.fallback_reason = this.renderer.fallback_reason;
  }
  _exit_tree() { this.dispose(); }
  dispose() {
    this.renderer?.dispose(); this.renderer = null;
    if (this._source) { this._source.width = 1; this._source.height = 1; }
    this._source = null;
  }
}
module.exports = { MaterialCanvas2D };
