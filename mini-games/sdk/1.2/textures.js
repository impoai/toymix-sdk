'use strict';
const { Vector2 } = require('./math');
const { Rect2 } = require('./geometry');
const { Control } = require('./gui');

const { bounds, draw_region } = require('./sprites');
class TextureRect extends Control {
  constructor(texture = null) {
    super();
    this.texture = texture;
    this.stretch_mode = 0;
    this.mouse_filter = Control.MOUSE_FILTER_IGNORE;
  }
  _draw_builtin() {
    if (!this.texture) return;
    const from = bounds(this.texture),
      size = from.size;
    if (!from.has_area()) return;
    let to = new Rect2(Vector2.ZERO, this.size);
    if (this.stretch_mode === TextureRect.STRETCH_KEEP_CENTERED)
      to = new Rect2(this.size.sub(size).mul(0.5), size);
    if (this.stretch_mode === TextureRect.STRETCH_KEEP_ASPECT_CENTERED) {
      const s = size.mul(Math.min(this.size.x / size.x, this.size.y / size.y));
      to = new Rect2(this.size.sub(s).mul(0.5), s);
    }
    draw_region(this, this.texture, to, from);
  }
}
Object.assign(TextureRect, { STRETCH_SCALE: 0, STRETCH_KEEP_CENTERED: 3, STRETCH_KEEP_ASPECT_CENTERED: 5 });
class NinePatchRect extends TextureRect {
  constructor(texture = null) {
    super(texture);
    this.draw_center = true;
    this.patch_margin_left = this.patch_margin_top = this.patch_margin_right = this.patch_margin_bottom = 0;
  }
  _draw_builtin() {
    if (!this.texture) return;
    const { position, size } = bounds(this.texture);
    const axes = (u, v, a, b) => {
      const factor = Math.min(1, Math.min(u, v) / (a + b || 1));
      return [
        [0, a, u - b, u],
        [0, a * factor, v - b * factor, v],
      ];
    };
    const [x, X] = axes(size.x, this.size.x, this.patch_margin_left, this.patch_margin_right);
    const [y, Y] = axes(size.y, this.size.y, this.patch_margin_top, this.patch_margin_bottom);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        if (!this.draw_center && i === 1 && j === 1) continue;
        const from = new Rect2(position.x + x[i], position.y + y[j], x[i + 1] - x[i], y[j + 1] - y[j]);
        const to = new Rect2(X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]);
        draw_region(this, this.texture, to, from);
      }
  }
}
module.exports = { TextureRect, NinePatchRect };
