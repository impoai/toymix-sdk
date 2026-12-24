'use strict';
const { Vector2, Vector2i, clamp } = require('./math');
const { Rect2 } = require('./geometry');
const { Node2D } = require('./canvas');
const { Signal } = require('./signals');

class AtlasTexture {
  constructor(atlas = null, region = new Rect2()) {
    this.atlas = atlas;
    this.region = region;
  }
  get width() {
    return this.region.size.x || this.atlas?.width || 0;
  }
  get height() {
    return this.region.size.y || this.atlas?.height || 0;
  }
  get_size() {
    return new Vector2(this.width, this.height);
  }
}
function bounds(texture) {
  return texture instanceof AtlasTexture
    ? new Rect2(texture.region.position, texture.get_size())
    : new Rect2(0, 0, texture?.width ?? 0, texture?.height ?? 0);
}
function draw_region(node, texture, to, from) {
  const image = texture instanceof AtlasTexture ? texture.atlas : texture;
  if (!image || !to.has_area() || !from.has_area()) return;
  node.draw_texture_rect_region(image, to, from);
}
class Sprite2D extends Node2D {
  constructor(texture = null) {
    super();
    this.texture = texture;
    this.centered = true;
    this.offset = new Vector2();
    this.flip_h = false;
    this.flip_v = false;
    this.region_enabled = false;
    this.region_rect = new Rect2();
    this._frame = 0;
    this.hframes = 1;
    this.vframes = 1;
    this.frame_changed = new Signal();
  }
  get frame() {
    return this._frame;
  }
  set frame(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.hframes * this.vframes)
      throw RangeError('Invalid sprite frame');
    if (this._frame !== i) {
      this._frame = i;
      this.frame_changed.emit();
    }
  }
  get frame_coords() {
    return new Vector2i(this.frame % this.hframes, Math.floor(this.frame / this.hframes));
  }
  set frame_coords(p) {
    this.frame = p.x + p.y * this.hframes;
  }
  _source(texture) {
    const r = bounds(texture);
    if (this.region_enabled) {
      r.position = r.position.add(this.region_rect.position);
      r.size = this.region_rect.size;
    }
    const size = r.size.div(new Vector2(this.hframes, this.vframes));
    return new Rect2(r.position.add(size.mul(this.frame_coords)), size);
  }
  _texture() {
    return this.texture;
  }
  is_pixel_opaque(p) {
    const texture = this._texture();
    if (!texture) return false;
    const rect = this.get_rect();
    if (!rect.has_point(p)) return false;
    const image = texture instanceof AtlasTexture ? texture.atlas : texture;
    if (!image) return false;
    const src = this._source(texture),
      local = p.sub(rect.position).floor();
    const x = Math.floor(src.position.x + (this.flip_h ? src.size.x - 1 - local.x : local.x));
    const y = Math.floor(src.position.y + (this.flip_v ? src.size.y - 1 - local.y : local.y));
    if (x < 0 || x >= image.width || y < 0 || y >= image.height) return false;
    if (image.is_pixel_opaque) return image.is_pixel_opaque(x, y);
    const ctx = image.getContext?.('2d');
    if (ctx?.getImageData) return ctx.getImageData(x, y, 1, 1).data[3] > 25;
    if (typeof wx === 'undefined' || !wx.createOffscreenCanvas) return false;
    const scratch = wx.createOffscreenCanvas({ type: '2d', width: 1, height: 1 }).getContext('2d');
    scratch.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    return scratch.getImageData(0, 0, 1, 1).data[3] > 25;
  }
  get_rect() {
    const size = this._source(this._texture()).size;
    return new Rect2(this.centered ? this.offset.sub(size.mul(0.5)) : this.offset, size);
  }
  _draw_builtin() {
    const texture = this._texture();
    if (!texture) return;
    const to = this.get_rect(),
      from = this._source(texture);
    const ctx = this.ctx;
    ctx.save();
    try {
      ctx.translate(to.position.x + (this.flip_h ? to.size.x : 0), to.position.y + (this.flip_v ? to.size.y : 0));
      ctx.scale(this.flip_h ? -1 : 1, this.flip_v ? -1 : 1);
      draw_region(this, texture, new Rect2(Vector2.ZERO, to.size), from);
    } finally {
      ctx.restore();
    }
  }
}
class SpriteFrames {
  constructor() {
    this._animations = new Map();
    this.add_animation('default');
  }
  _anim(name) {
    const a = this._animations.get(name);
    if (!a) throw Error('Unknown sprite animation ' + name);
    return a;
  }
  add_animation(name) {
    if (this.has_animation(name)) throw Error('Duplicate sprite animation');
    this._animations.set(name, { loop: true, speed: 5, frames: [] });
  }
  has_animation(name) {
    return this._animations.has(name);
  }
  clear_all() {
    this._animations.clear();
    this.add_animation('default');
  }
  duplicate_animation(from, to) {
    const a = this._anim(from);
    if (this.has_animation(to)) throw Error('Duplicate sprite animation');
    this._animations.set(to, { ...a, frames: a.frames.map((f) => ({ ...f })) });
  }
  rename_animation(from, to) {
    if (this.has_animation(to)) throw Error('Duplicate sprite animation');
    this._animations.set(to, this._anim(from));
    this._animations.delete(from);
  }
  remove_animation(name) {
    this._animations.delete(name);
  }
  get_animation_names() {
    return Array.from(this._animations.keys()).sort();
  }
  set_animation_loop(name, loop) {
    this._anim(name).loop = loop;
  }
  get_animation_loop(name) {
    return this._anim(name).loop;
  }
  set_animation_speed(name, fps) {
    if (!Number.isFinite(fps) || fps < 0) throw RangeError('Invalid sprite speed');
    this._anim(name).speed = fps;
  }
  get_animation_speed(name) {
    return this._anim(name).speed;
  }
  add_frame(name, texture, duration = 1, at = -1) {
    const list = this._anim(name).frames;
    list.splice(at < 0 ? list.length : at, 0, { texture, duration: Math.max(0.01, duration) });
  }
  remove_frame(name, i) {
    this._anim(name).frames.splice(i, 1);
  }
  set_frame(name, i, texture, duration = 1) {
    this._anim(name).frames[i] = { texture, duration: Math.max(0.01, duration) };
  }
  clear(name) {
    this._anim(name).frames.length = 0;
  }
  get_frame_count(name) {
    return this._anim(name).frames.length;
  }
  get_frame_texture(name, i) {
    return this._anim(name).frames[i]?.texture ?? null;
  }
  get_frame_duration(name, i) {
    return this._anim(name).frames[i]?.duration ?? 1;
  }
}
class AnimatedSprite2D extends Sprite2D {
  constructor() {
    super();
    this.sprite_frames = new SpriteFrames();
    this._animation = 'default';
    this.autoplay = '';
    this._playing = false;
    this.speed_scale = 1;
    this._custom = 1;
    this.frame_progress = 0;
    this.animation_finished = new Signal();
    this.animation_changed = new Signal();
    this.animation_looped = new Signal();
  }
  _internal_ready() {
    if (this.autoplay) this.play(this.autoplay);
  }
  get animation() {
    return this._animation;
  }
  set animation(name) {
    if (name === this._animation) return;
    this._animation = name;
    this.set_frame_and_progress(0, 0);
    this.animation_changed.emit();
  }
  get frame() {
    return this._frame;
  }
  set frame(i) {
    this.set_frame_and_progress(i, this.get_playing_speed() < 0 ? 1 : 0);
  }
  set_frame_and_progress(i, progress) {
    const count = this.sprite_frames?.has_animation(this.animation)
      ? this.sprite_frames.get_frame_count(this.animation)
      : 0;
    const old = this._frame;
    this._frame = clamp(Math.trunc(i), 0, Math.max(0, count - 1));
    this.frame_progress = clamp(progress, 0, 1);
    if (old !== this._frame) this.frame_changed.emit();
  }
  play(name = '', speed = 1, from_end = false) {
    name = name || this.animation;
    const count = this.sprite_frames.get_frame_count(name);
    if (!count) return;
    this._playing = true;
    this._custom = speed;
    const back = this.get_playing_speed() < 0;
    if (this.animation !== name) {
      this._animation = name;
      this.set_frame_and_progress(from_end ? count - 1 : 0, from_end ? 1 : 0);
      this.animation_changed.emit();
    } else if (from_end && back && this.frame === 0 && this.frame_progress === 0)
      this.set_frame_and_progress(count - 1, 1);
    else if (!from_end && !back && this.frame === count - 1 && this.frame_progress === 1)
      this.set_frame_and_progress(0, 0);
  }
  play_backwards(name = '') {
    this.play(name, -1, true);
  }
  pause() {
    this._playing = false;
  }
  stop() {
    this.pause();
    this._custom = 1;
    this.set_frame_and_progress(0, 0);
  }
  is_playing() {
    return this._playing;
  }
  get_playing_speed() {
    return this._playing ? this.speed_scale * this._custom : 0;
  }
  _texture() {
    return this.sprite_frames?.has_animation(this.animation)
      ? this.sprite_frames.get_frame_texture(this.animation, this.frame)
      : null;
  }
  _source(texture) {
    return bounds(texture);
  }
  _internal_process(dt) {
    let budget = 512;
    while (this._playing && dt > 1e-12 && budget-- > 0) {
      const frames = this.sprite_frames,
        name = this.animation;
      if (!frames?.has_animation(name)) return;
      const count = frames.get_frame_count(name),
        speed = this.get_playing_speed() * frames.get_animation_speed(name);
      if (!speed || !count) return;
      const back = speed < 0,
        dir = back ? -1 : 1;
      if (back ? this.frame_progress <= 0 : this.frame_progress >= 1) {
        let next = this.frame + dir;
        if (next >= count || next < 0) {
          if (!frames.get_animation_loop(name)) {
            this.pause();
            this.animation_finished.emit();
            return;
          }
          next = back ? count - 1 : 0;
          this.animation_looped.emit();
        }
        this.set_frame_and_progress(next, back ? 1 : 0);
        if (this.animation !== name || !this._playing) continue;
      }
      const rate = Math.abs(speed) / frames.get_frame_duration(name, this.frame);
      const remains = (back ? this.frame_progress : 1 - this.frame_progress) / rate;
      const step = Math.min(dt, remains);
      this.frame_progress = step === remains ? (back ? 0 : 1) : this.frame_progress + dir * step * rate;
      dt -= step;
    }
  }
}
module.exports = { AtlasTexture, Sprite2D, SpriteFrames, AnimatedSprite2D, bounds, draw_region };
