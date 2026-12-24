'use strict';
const { Vector2, Vector2i, clamp } = require('./math');
const { Color } = require('./color');
const { Rect2i } = require('./geometry');

function dimensions(w, h, mipmaps, format) {
  if (
    !Number.isSafeInteger(w) ||
    !Number.isSafeInteger(h) ||
    w <= 0 ||
    h <= 0 ||
    w > 4096 ||
    h > 4096 ||
    w * h > 4194304
  )
    throw RangeError('Expected an image up to 4096 per side and 4194304 pixels');
  if (mipmaps || (format !== Image.FORMAT_RGB8 && format !== Image.FORMAT_RGBA8))
    throw RangeError('Use RGB8 or RGBA8 without mipmaps');
  return w * h * (format === Image.FORMAT_RGB8 ? 3 : 4);
}
function surface(width, height) {
  const canvas = typeof wx !== 'undefined' && wx.createOffscreenCanvas?.({ type: '2d', width, height });
  if (!canvas) throw Error('Image painting requires a Toymix Web canvas');
  return canvas;
}
function channels(color) {
  const c = color instanceof Color ? color : new Color(color);
  return [c.r, c.g, c.b, c.a].map((v) => Math.trunc(clamp(v, 0, 1) * 255));
}
class Image {
  constructor() {
    this._width = 0;
    this._height = 0;
    this._pixels = new Uint8Array();
    this._format = Image.FORMAT_RGBA8;
    this._stride = 4;
  }
  static create_empty(width, height, use_mipmaps = false, format = Image.FORMAT_RGBA8) {
    return Image.create_from_data(
      width,
      height,
      use_mipmaps,
      format,
      new Uint8Array(dimensions(width, height, use_mipmaps, format)),
    );
  }
  static create(width, height, use_mipmaps, format) {
    return Image.create_empty(width, height, use_mipmaps, format);
  }
  static create_from_data(w, h, mipmaps, format, bytes) {
    const image = new Image();
    image.set_data(w, h, mipmaps, format, bytes);
    return image;
  }
  set_data(w, h, mipmaps, format, bytes) {
    const length = dimensions(w, h, mipmaps, format);
    if (bytes.length !== length) throw RangeError('Unexpected pixel data size');
    const data = new Uint8Array(bytes);
    this._width = w;
    this._height = h;
    this._stride = format === Image.FORMAT_RGB8 ? 3 : 4;
    this._format = format;
    this._pixels = data;
  }
  get_width() {
    return this._width;
  }
  get_height() {
    return this._height;
  }
  get_size() {
    return new Vector2i(this._width, this._height);
  }
  get_format() {
    return this._format;
  }
  get_data() {
    return this._pixels.slice();
  }
  get_data_size() {
    return this._pixels.length;
  }
  is_empty() {
    return !this._pixels.length;
  }
  is_invisible() {
    return !this.get_used_rect().has_area();
  }
  has_mipmaps() {
    return false;
  }
  is_compressed() {
    return false;
  }
  duplicate() {
    return this.is_empty()
      ? new Image()
      : Image.create_from_data(this._width, this._height, false, this._format, this._pixels);
  }
  _offset(x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= this._width || y < 0 || y >= this._height)
      throw RangeError('Pixel outside image');
    return (y * this._width + x) * this._stride;
  }
  get_pixel(x, y) {
    const i = this._offset(x, y),
      p = this._pixels;
    return Color.from_rgba8(p[i], p[i + 1], p[i + 2], this._stride === 4 ? p[i + 3] : 255);
  }
  get_pixelv(p) {
    return this.get_pixel(p.x, p.y);
  }
  set_pixel(x, y, color) {
    this._pixels.set(channels(color).slice(0, this._stride), this._offset(x, y));
  }
  set_pixelv(p, color) {
    this.set_pixel(p.x, p.y, color);
  }
  get_used_rect() {
    if (this._stride === 3) return new Rect2i(Vector2i.ZERO, this.get_size());
    let left = this._width,
      top = this._height,
      right = -1,
      bottom = -1;
    for (let y = 0; y < this._height; y++)
      for (let x = 0; x < this._width; x++) {
        if (!this._pixels[(y * this._width + x) * 4 + 3]) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = y;
      }
    return right < 0 ? new Rect2i() : new Rect2i(left, top, right - left + 1, bottom - top + 1);
  }
  fill(color) {
    this.fill_rect(new Rect2i(Vector2i.ZERO, this.get_size()), color);
  }
  fill_rect(rect, color) {
    const bounds = new Rect2i(Vector2i.ZERO, this.get_size()).intersection(rect);
    if (!bounds.has_area()) return;
    const pixel = channels(color).slice(0, this._stride),
      row = new Uint8Array(bounds.size.x * this._stride);
    for (let i = 0; i < row.length; i += this._stride) row.set(pixel, i);
    const end = bounds.end;
    for (let y = bounds.position.y; y < end.y; y++) this._pixels.set(row, this._offset(bounds.position.x, y));
  }
  get_region(rect) {
    const result = Image.create_empty(rect.size.x, rect.size.y, false, this._format);
    result.blit_rect(this, rect, Vector2i.ZERO);
    return result;
  }
  blit_rect(source, rect, dest) {
    if (source._format !== this._format) throw RangeError('Expected matching image formats');
    const offset = dest.sub(rect.position);
    const from = new Rect2i(Vector2i.ZERO, source.get_size())
      .intersection(rect)
      .intersection(new Rect2i(offset.neg(), this.get_size()));
    if (!from.has_area()) return;
    const end = from.end,
      x = from.position.x,
      pixels = source === this ? this.get_data() : source._pixels;
    for (let y = from.position.y; y < end.y; y++) {
      const start = source._offset(x, y);
      this._pixels.set(
        pixels.subarray(start, start + from.size.x * this._stride),
        this._offset(x + offset.x, y + offset.y),
      );
    }
  }
  _transform(w, h, map) {
    const result = new Uint8Array(dimensions(w, h, false, this._format));
    const k = this._stride;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const start = map(x, y) * k;
        for (let i = 0; i < k; i++) result[(y * w + x) * k + i] = this._pixels[start + i];
      }
    this._width = w;
    this._height = h;
    this._pixels = result;
  }
  flip_x() {
    this._transform(this._width, this._height, (x, y) => (y + 1) * this._width - 1 - x);
  }
  flip_y() {
    this._transform(this._width, this._height, (x, y) => (this._height - 1 - y) * this._width + x);
  }
  rotate_180() {
    this._transform(this._width, this._height, (x, y) => (this._height - y) * this._width - 1 - x);
  }
  rotate_90(direction) {
    if (direction !== 0 && direction !== 1) throw RangeError('Use 0 for clockwise or 1 for counterclockwise');
    this._transform(this._height, this._width, (x, y) =>
      direction === 0 ? (this._height - 1 - x) * this._width + y : x * this._width + this._width - 1 - y,
    );
  }
  _canvas() {
    const canvas = surface(this._width, this._height),
      ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(this._width, this._height);
    if (this._stride === 4) pixels.data.set(this._pixels);
    else
      for (let i = 0, j = 0; i < this._pixels.length; i += 3, j += 4) {
        pixels.data.set(this._pixels.subarray(i, i + 3), j);
        pixels.data[j + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  }
  paint(draw) {
    const canvas = this._canvas(),
      ctx = canvas.getContext('2d');
    draw(ctx);
    const data = ctx.getImageData(0, 0, this._width, this._height).data;
    if (this._stride === 4) this._pixels.set(data);
    else for (let i = 0, j = 0; i < data.length; i += 4, j += 3) this._pixels.set(data.subarray(i, i + 3), j);
  }
}
Object.assign(Image, { FORMAT_RGB8: 4, FORMAT_RGBA8: 5 });
class ImageTexture {
  constructor() {
    this._image = new Image();
    this._surface = null;
  }
  static create_from_image(image) {
    const texture = new ImageTexture();
    texture.set_image(image);
    return texture;
  }
  set_image(image) {
    if (!(image instanceof Image) || image.is_empty()) throw TypeError('Expected a non-empty Image');
    this._image = image.duplicate();
    this._surface = null;
  }
  update(image) {
    if (!image.get_size().is_equal_approx(this.get_size()) || this.get_format() !== image.get_format())
      throw RangeError('The size and format must match');
    this.set_image(image);
  }
  get_image() {
    return this._image.duplicate();
  }
  get_format() {
    return this._image.get_format();
  }
  get_width() {
    return this._image.get_width();
  }
  get_height() {
    return this._image.get_height();
  }
  get width() {
    return this.get_width();
  }
  get height() {
    return this.get_height();
  }
  get_size() {
    return new Vector2(this.width, this.height);
  }
  has_alpha() {
    return this.get_format() === Image.FORMAT_RGBA8;
  }
  is_pixel_opaque(x, y) {
    return (
      x >= 0 &&
      y >= 0 &&
      x < this.width &&
      y < this.height &&
      this._image.get_pixel(Math.floor(x), Math.floor(y)).a > 0.1
    );
  }
  get_canvas() {
    return (this._surface ??= this._image._canvas());
  }
}
module.exports = { Image, ImageTexture, CLOCKWISE: 0, COUNTERCLOCKWISE: 1 };
