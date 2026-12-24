'use strict';
const { ResourceLoader } = require('./resources');
const { AtlasTexture, SpriteFrames } = require('./sprites');
const { Rect2 } = require('./geometry');
const imagePath = /^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpe?g|webp)$/;
function named(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value) &&
    !['constructor', 'prototype', '__proto__'].includes(value);
}
function entries(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Expected a sprite definition object');
  const proto = Object.getPrototypeOf(value);
  if (proto && Object.getPrototypeOf(proto) !== null) throw TypeError('Expected a plain sprite definition');
  if (keys && Object.keys(value).some((key) => !keys.includes(key))) throw TypeError('Unknown sprite definition field');
  return Object.entries(value);
}
function rectangles(value = []) {
  if (!Array.isArray(value) || value.length > 4096) throw RangeError('Expected up to 4096 sprite regions');
  return value.map((rect) => {
    if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) ||
        rect[0] < 0 || rect[1] < 0 || rect[2] <= 0 || rect[3] <= 0 ||
        rect[0] + rect[2] > 65536 || rect[1] + rect[3] > 65536)
      throw RangeError('Invalid design-space sprite region');
    return rect.slice();
  });
}
function definitions(source) {
  const sheets = entries(source);
  if (!sheets.length || sheets.length > 96) throw RangeError('Expected 1..96 sprite sheets');
  let regions = 0, animations = 0, frames = 0;
  return sheets.map(([name, value]) => {
    if (!named(name)) throw TypeError('Invalid sprite sheet name');
    const sheet = typeof value === 'string' ? { path: value } : value;
    entries(sheet, ['path', 'design_width', 'regions', 'animations']);
    if (typeof sheet.path !== 'string' || sheet.path.length > 160 || !imagePath.test(sheet.path))
      throw TypeError('Expected a local sprite image path');
    const width = sheet.design_width;
    if (width !== undefined && (!Number.isFinite(width) || width <= 0 || width > 65536))
      throw RangeError('Invalid sprite design width');
    const rects = rectangles(sheet.regions);
    regions += rects.length;
    const clips = entries(sheet.animations === undefined ? {} : sheet.animations).map(([key, clip]) => {
      if (!named(key)) throw TypeError('Invalid sprite animation name');
      entries(clip, ['regions', 'frames', 'fps', 'loop']);
      const local = clip.regions === undefined ? null : rectangles(clip.regions);
      if (local) regions += local.length;
      const source = local ?? rects;
      const order = clip.frames ?? source.map((_, i) => i);
      if (!Array.isArray(order) || !order.length || order.length > 4096 ||
          order.some((i) => !Number.isInteger(i) || i < 0 || i >= source.length))
        throw RangeError('Invalid sprite animation frame indices');
      const fps = clip.fps === undefined ? 5 : clip.fps, loop = clip.loop === undefined ? true : clip.loop;
      if (!Number.isFinite(fps) || fps <= 0 || fps > 240 || typeof loop !== 'boolean')
        throw RangeError('Invalid sprite animation speed or loop');
      animations++;
      frames += order.length;
      if (regions > 4096 || animations > 256 || frames > 4096) throw RangeError('Sprite library definition budget exceeded');
      return { name: key, regions: local, frames: order.slice(), fps, loop };
    });
    if (regions > 4096 || animations > 256 || frames > 4096) throw RangeError('Sprite library definition budget exceeded');
    return { name, path: sheet.path, width, regions: rects, clips };
  });
}
function imageSize(image) {
  if (!Number.isFinite(image?.width) || !Number.isFinite(image?.height) ||
      image.width <= 0 || image.height <= 0 || image.width > 16384 || image.height > 16384 ||
      image.width * image.height > 16777216) throw RangeError('Invalid sprite image dimensions');
}
function atlas(image, rect, scale) {
  const [x, y, width, height] = rect.map((value) => value * scale);
  if (x + width > image.width + 1 || y + height > image.height + 1)
    throw RangeError('Sprite region exceeds image bounds');
  return new AtlasTexture(image, new Rect2(x, y, width, height));
}
class SpriteLibrary2D {
  static row(columns, y, width, height) {
    if (!Array.isArray(columns) || !columns.length || columns.length > 4096) throw RangeError('Expected 1..4096 sprite columns');
    return rectangles(columns.map((x) => [x, y, width, height]));
  }
  constructor(host, source) {
    this._definitions = definitions(source);
    this._loader = new ResourceLoader(host);
    this._sheets = new Map(this._definitions.map((sheet) => [sheet.name, {
      regions: [], frames: new SpriteFrames(), texture: null,
    }]));
    this.images = Object.create(null);
    this._state = 'loading';
    this._error = null;
    this._pixels = 0;
    this._images = new Set();
    this.draw = this.draw.bind(this);
    this.loaded = new Promise((resolve) => { this._resolve = resolve; });
    const work = this._definitions.map(async (sheet) => {
      const image = await this._loader.load_image(sheet.path);
      if (this._state !== 'loading') return;
      imageSize(image);
      if (!this._images.has(image)) {
        this._images.add(image);
        this._pixels += image.width * image.height;
      }
      if (this._pixels > 67108864) throw RangeError('Sprite library exceeds 64 megapixels');
      const scale = sheet.width === undefined ? 1 : image.width / sheet.width;
      const data = this._sheets.get(sheet.name);
      const regions = sheet.regions.map((rect) => atlas(image, rect, scale));
      data.regions.push(...regions);
      for (const clip of sheet.clips) {
        const textures = clip.regions ? clip.regions.map((rect) => atlas(image, rect, scale)) : regions;
        if (!data.frames.has_animation(clip.name)) data.frames.add_animation(clip.name);
        data.frames.set_animation_speed(clip.name, clip.fps);
        data.frames.set_animation_loop(clip.name, clip.loop);
        for (const index of clip.frames) data.frames.add_frame(clip.name, textures[index]);
      }
      data.texture = new AtlasTexture(image, new Rect2(0, 0, image.width, image.height));
      this.images[sheet.name] = image;
    });
    Promise.all(work).then(() => {
      if (this._state !== 'loading') return;
      this._state = 'ready';
      this._settle(true);
    }, (error) => {
      if (this._state !== 'loading') return;
      this._error = error instanceof Error ? error : Error(String(error));
      this._state = 'failed';
      this._release();
      this._settle(false);
    });
  }
  get ready() { return this._state === 'ready'; }
  get warning() { return this._error !== null; }
  get error() { return this._error; }
  _sheet(name) {
    const sheet = this._sheets.get(name);
    if (!sheet) throw RangeError('Unknown sprite sheet ' + name);
    return sheet;
  }
  get_regions(name) { return this._sheet(name).regions; }
  get_frames(name) { return this._sheet(name).frames; }
  get_texture(name) { return this._sheet(name).texture; }
  draw(context, texture, x, y, width, height = null, flip = false, rotation = 0, anchor = [0.5, 0.5]) {
    if (!texture || this._state === 'disposed' || this._state === 'failed') return false;
    const image = texture instanceof AtlasTexture ? texture.atlas : texture;
    const raw = image?.get_canvas?.() ?? image;
    if (!raw) return false;
    imageSize(raw);
    const rect = texture instanceof AtlasTexture ? texture.region : new Rect2(0, 0, raw.width, raw.height);
    const p = rect.position, s = texture instanceof AtlasTexture ? texture.get_size() : rect.size;
    if (height == null) height = width * s.y / s.x;
    if (![x, y, width, height, rotation, p.x, p.y, s.x, s.y].every(Number.isFinite) ||
        Math.abs(x) > 1e9 || Math.abs(y) > 1e9 || width < 0 || height < 0 || width > 1e6 || height > 1e6 ||
        Math.abs(rotation) > 1e6 || p.x < 0 || p.y < 0 || s.x <= 0 || s.y <= 0 ||
        p.x + s.x > raw.width + 1 || p.y + s.y > raw.height + 1 || typeof flip !== 'boolean' ||
        !Array.isArray(anchor) || anchor.length !== 2 || anchor.some((v) => !Number.isFinite(v) || v < 0 || v > 1))
      throw RangeError('Invalid sprite drawing geometry');
    if (!width || !height) return false;
    const methods = flip || rotation ? ['drawImage', 'save', 'restore', 'translate', 'scale', 'rotate'] : ['drawImage'];
    if (methods.some((name) => typeof context?.[name] !== 'function')) throw TypeError('Expected a Canvas2D drawing context');
    const left = -width * anchor[0], top = -height * anchor[1];
    if (!flip && !rotation) context.drawImage(raw, p.x, p.y, s.x, s.y, x + left, y + top, width, height);
    else {
      context.save();
      try {
        context.translate(x, y);
        if (flip) context.scale(-1, 1);
        if (rotation) context.rotate(rotation);
        context.drawImage(raw, p.x, p.y, s.x, s.y, left, top, width, height);
      } finally { context.restore(); }
    }
    return true;
  }
  draw_frame(context, sheet, animation, frame, x, y, width, height = null, flip = false, rotation = 0, anchor = [0.5, 0.5]) {
    const frames = this.get_frames(sheet);
    if (!frames.has_animation(animation)) return false;
    if (!Number.isInteger(frame)) throw RangeError('Expected an integer sprite frame');
    const count = frames.get_frame_count(animation);
    if (!count) return false;
    const index = frames.get_animation_loop(animation) ? ((frame % count) + count) % count : Math.max(0, Math.min(count - 1, frame));
    return this.draw(context, frames.get_frame_texture(animation, index), x, y, width, height, flip, rotation, anchor);
  }
  _settle(value) {
    this._resolve?.(value);
    this._resolve = null;
  }
  _release() {
    for (const path of new Set(this._definitions.map((sheet) => sheet.path))) {
      try { this._loader.release(path); } catch (error) { this._error ??= error instanceof Error ? error : Error(String(error)); }
    }
    try { this._loader.dispose(); } catch (error) { this._error ??= error instanceof Error ? error : Error(String(error)); }
    for (const name of Object.keys(this.images)) delete this.images[name];
    for (const sheet of this._sheets.values()) {
      sheet.regions.length = 0;
      sheet.frames.clear_all();
      sheet.texture = null;
    }
    this._pixels = 0;
    this._images.clear();
  }
  dispose() {
    if (this._state === 'disposed') return;
    this._state = 'disposed';
    this._release();
    this._settle(false);
  }
}
module.exports = { SpriteLibrary2D };
