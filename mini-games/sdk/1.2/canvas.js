'use strict';
const { Vector2, TAU, clamp, deg_to_rad, rad_to_deg, lerp_angle } = require('./math');
const { Rect2, Transform2D } = require('./geometry');
const { Color } = require('./color');
const { Node } = require('./tree');

function apply(ctx, t) {
  ctx.transform(t.x.x, t.x.y, t.y.x, t.y.y, t.origin.x, t.origin.y);
}
function ink(color) {
  return color instanceof Color ? color.toString() : color;
}
function trace(ctx, points, closed) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  if (closed) ctx.closePath();
}
function paint(ctx, color, filled, width) {
  if (filled) {
    ctx.fillStyle = ink(color);
    ctx.fill();
  } else {
    ctx.lineWidth = width > 0 ? width : 1;
    ctx.strokeStyle = ink(color);
    ctx.stroke();
  }
}

class CanvasItem extends Node {
  constructor(game) {
    super(game);
    this.visible = true;
    this.z_index = 0;
    this.z_as_relative = true;
    this.y_sort_enabled = false;
    this.top_level = false;
    this.modulate = new Color(Color.WHITE);
    this.self_modulate = new Color(Color.WHITE);
  }
  get ctx() {
    return this.game.d.ctx;
  }
  show() {
    this.visible = true;
  }
  hide() {
    this.visible = false;
  }
  is_visible_in_tree() {
    if (!this._tree) return false;
    for (let n = this; n; n = n._parent) if (n.visible === false) return false;
    return true;
  }
  get_viewport_rect() {
    return this._tree.get_visible_rect();
  }
  get_canvas_transform() {
    for (let n = this._parent; n; n = n._parent) if (n instanceof CanvasLayer) return n.transform;
    return this._tree?.get_canvas_transform() ?? Transform2D.IDENTITY;
  }
  get_global_transform_with_canvas() {
    return this.get_canvas_transform().mul(this.global_transform ?? Transform2D.IDENTITY);
  }
  make_canvas_position_local(p) {
    return this.get_global_transform_with_canvas().affine_inverse().xform(p);
  }
  _render(ctx, alpha) {
    if (!this._draw && !this._draw_builtin) return;
    const transform = this.get_global_transform_with_canvas();
    if (!transform.determinant()) return;
    apply(ctx, transform);
    ctx.globalAlpha *= clamp(alpha * this.self_modulate.a, 0, 1);
    this._drawBase = null;
    this._draw_builtin?.();
    this._draw?.();
  }
  _apply_clip(ctx) {
    const t = this.get_global_transform_with_canvas(),
      end = this.size;
    trace(
      ctx,
      [Vector2.ZERO, new Vector2(end.x, 0), end, new Vector2(0, end.y)].map((p) => t.xform(p)),
      true,
    );
    ctx.clip();
  }
  move_to_front() {
    this._parent?.move_child(this, -1);
  }
  get_global_mouse_position() {
    const p = this._tree?._lastPointer ?? Vector2.ZERO;
    return this.get_canvas_transform().affine_inverse().xform(p);
  }
  get_local_mouse_position() {
    return this.make_canvas_position_local(this._tree?._lastPointer ?? Vector2.ZERO);
  }
  draw_set_transform(position, rotation = 0, scale = Vector2.ONE) {
    this.draw_set_transform_matrix(new Transform2D(rotation, scale, 0, position));
  }
  draw_set_transform_matrix(transform) {
    const ctx = this.ctx;
    if (!this._drawBase) this._drawBase = ctx.getTransform();
    else {
      const { a, b, c, d, e, f } = this._drawBase;
      ctx.setTransform(a, b, c, d, e, f);
    }
    apply(ctx, transform);
  }
  draw_line(from, to, color, width = -1) {
    this.draw_polyline([from, to], color, width);
  }
  draw_dashed_line(from, to, color, width = -1, dash = 2) {
    const ctx = this.ctx;
    ctx.save();
    try {
      ctx.setLineDash([dash, dash]);
      this.draw_line(from, to, color, width);
    } finally {
      ctx.restore();
    }
  }
  draw_polyline(points, color, width = -1) {
    if (points.length < 2) return;
    trace(this.ctx, points, points.length > 2 && points[0] === points.at(-1));
    paint(this.ctx, color, false, width);
  }
  draw_polyline_colors(points, colors, width = -1) {
    if (colors.length === 1) return this.draw_polyline(points, colors[0], width);
    if (colors.length !== points.length) throw RangeError('Expected one color per point');
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const gradient = this.ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      gradient.addColorStop(0, ink(colors[i - 1]));
      gradient.addColorStop(1, ink(colors[i]));
      this.draw_line(a, b, gradient, width);
    }
  }
  draw_multiline(points, color, width = -1) {
    this.draw_multiline_colors(points, [color], width);
  }
  draw_multiline_colors(points, colors, width = -1) {
    if (points.length % 2) throw RangeError('Each line needs a start and end point');
    if (colors.length !== 1 && colors.length !== points.length / 2 && colors.length !== points.length)
      throw RangeError('Supply one color, or one per segment or point');
    for (let i = 0; i < points.length; i += 2) {
      if (colors.length === points.length)
        this.draw_polyline_colors(points.slice(i, i + 2), colors.slice(i, i + 2), width);
      else this.draw_line(points[i], points[i + 1], colors.length === 1 ? colors[0] : colors[i / 2], width);
    }
  }
  draw_style_box(box, rect) {
    box.draw(this.ctx, rect);
  }
  draw_colored_polygon(points, color) {
    if (points.length < 3) return;
    trace(this.ctx, points, true);
    paint(this.ctx, color, true, 1);
  }
  draw_circle(center, radius, color, filled = true, width = -1) {
    if (radius <= 0) return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, TAU);
    paint(ctx, color, filled, width);
  }
  draw_ellipse(center, major, minor, color, filled = true, width = -1) {
    if (major <= 0 || minor <= 0) return;
    this.ctx.beginPath();
    this.ctx.ellipse(center.x, center.y, major, minor, 0, 0, TAU);
    paint(this.ctx, color, filled, width);
  }
  draw_arc(center, radius, from, to, count, color, width = -1) {
    return this.draw_ellipse_arc(center, radius, radius, from, to, count, color, width);
  }
  draw_ellipse_arc(center, major, minor, from, to, count, color, width = -1) {
    if (count < 2 || major <= 0 || minor <= 0) return;
    if (!Number.isSafeInteger(count) || count > 65536) throw RangeError('Use up to 65536 arc samples');
    const span = clamp(to - from, -TAU, TAU),
      ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = from + (span * i) / (count - 1);
      ctx[i ? 'lineTo' : 'moveTo'](center.x + major * Math.cos(angle), center.y + minor * Math.sin(angle));
    }
    paint(ctx, color, false, width);
  }
  draw_rect(rect, color, filled = true, width = -1) {
    const ctx = this.ctx,
      { position: p, size: s } = rect;
    ctx.beginPath();
    ctx.rect(p.x, p.y, s.x, s.y);
    paint(ctx, color, filled, width);
  }
  draw_string(font, position, text, alignment = 0, width = -1, size = 16, color = Color.WHITE) {
    const ctx = this.ctx;
    ctx.save();
    try {
      ctx.font = size + 'px ' + (font || 'sans-serif');
      ctx.textAlign = ['left', 'center', 'right'][alignment] ?? 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = ink(color);
      const x = position.x + (Math.max(0, width) * alignment) / 2;
      if (width > 0) ctx.fillText(String(text), x, position.y, width);
      else ctx.fillText(String(text), x, position.y);
    } finally {
      ctx.restore();
    }
  }
  draw_texture(texture, position) {
    if (texture.atlas && texture.region) {
      this.draw_texture_rect(texture, new Rect2(position, texture.get_size()), false);
      return;
    }
    this.ctx.drawImage(texture.get_canvas?.() ?? texture, position.x, position.y);
  }
  draw_texture_rect(texture, rect, tile = false) {
    const size = texture.get_size?.() ?? new Vector2(texture.width, texture.height);
    if (!rect.has_area() || size.x <= 0 || size.y <= 0) return;
    if (!tile) {
      this.draw_texture_rect_region(texture, rect, new Rect2(Vector2.ZERO, size));
      return;
    }
    const { position: p, size: s } = rect;
    if (Math.ceil(s.x / size.x) * Math.ceil(s.y / size.y) > 65536) throw RangeError('Too many repeated tiles');
    for (let y = 0; y < s.y; y += size.y)
      for (let x = 0; x < s.x; x += size.x) {
        const clipped = new Vector2(Math.min(size.x, s.x - x), Math.min(size.y, s.y - y));
        this.draw_texture_rect_region(
          texture,
          new Rect2(p.add(new Vector2(x, y)), clipped),
          new Rect2(Vector2.ZERO, clipped),
        );
      }
  }
  draw_texture_rect_region(texture, rect, source) {
    if (texture.atlas && texture.region) {
      source = new Rect2(source.position.add(texture.region.position), source.size);
      texture = texture.atlas;
    }
    this.ctx.drawImage(
      texture.get_canvas?.() ?? texture,
      source.position.x,
      source.position.y,
      source.size.x,
      source.size.y,
      rect.position.x,
      rect.position.y,
      rect.size.x,
      rect.size.y,
    );
  }
}

class Node2D extends CanvasItem {
  constructor(game) {
    super(game);
    this.position = new Vector2();
    this.rotation = 0;
    this.scale = new Vector2(1, 1);
    this.skew = 0;
  }
  get rotation_degrees() {
    return rad_to_deg(this.rotation);
  }
  set rotation_degrees(degrees) {
    this.rotation = deg_to_rad(degrees);
  }
  get transform() {
    return new Transform2D(this.rotation, this.scale, this.skew, this.position);
  }
  set transform(t) {
    this.position = t.origin.clone();
    this.rotation = t.get_rotation();
    this.scale = t.get_scale();
    this.skew = t.get_skew();
  }
  _parentTransform() {
    return !this.top_level && this._parent instanceof CanvasItem ? this._parent.global_transform : null;
  }
  get global_transform() {
    const parent = this._parentTransform();
    return parent ? parent.mul(this.transform) : this.transform;
  }
  set global_transform(t) {
    const parent = this._parentTransform();
    this.transform = parent ? parent.affine_inverse().mul(t) : t;
  }
  get global_position() {
    const parent = this._parentTransform();
    return parent ? parent.xform(this.position) : this.position.clone();
  }
  set global_position(v) {
    const parent = this._parentTransform();
    this.position = parent ? parent.affine_inverse().xform(v) : new Vector2(v);
  }
  get global_rotation() {
    return this.global_transform.get_rotation();
  }
  set global_rotation(r) {
    const t = this.global_transform;
    this.global_transform = new Transform2D(r, t.get_scale(), t.get_skew(), t.origin);
  }
  get global_rotation_degrees() {
    return rad_to_deg(this.global_rotation);
  }
  set global_rotation_degrees(v) {
    this.global_rotation = deg_to_rad(v);
  }
  get global_scale() {
    return this.global_transform.get_scale();
  }
  set global_scale(v) {
    const t = this.global_transform;
    this.global_transform = new Transform2D(t.get_rotation(), v, t.get_skew(), t.origin);
  }
  to_global(p) {
    return this.global_transform.xform(p);
  }
  to_local(p) {
    return this.global_transform.affine_inverse().xform(p);
  }
  get_angle_to(p) {
    return this.to_local(p).mul(this.scale).angle();
  }
  look_at(p) {
    this.rotate(this.get_angle_to(p));
  }
  rotate(radians) {
    this.rotation += radians;
  }
  translate(delta) {
    this.position = this.position.add(delta);
  }
  get_relative_transform_to_parent(parent) {
    let t = new Transform2D();
    for (let p = this; p !== parent; p = p.get_parent()) {
      if (!(p instanceof Node2D) || !p.get_parent()) throw RangeError('Expected a Node2D ancestor');
      t = p.transform.mul(t);
    }
    return t;
  }
  global_translate(delta) {
    this.global_position = this.global_position.add(delta);
  }
  apply_scale(v) {
    this.scale = this.scale.mul(v);
  }
  move_local_x(delta, scaled = false) {
    const x = this.transform.x;
    this.translate((scaled ? x : x.normalized()).mul(delta));
  }
  move_local_y(delta, scaled = false) {
    const y = this.transform.y;
    this.translate((scaled ? y : y.normalized()).mul(delta));
  }
}
class CanvasLayer extends Node {
  constructor() {
    super();
    this.layer = 1;
    this.offset = new Vector2();
    this.rotation = 0;
    this.scale = new Vector2(1, 1);
    this.visible = true;
  }
  get _canvasLayer() {
    return this.layer;
  }
  get transform() {
    return new Transform2D(this.rotation, this.scale, 0, this.offset);
  }
  show() {
    this.visible = true;
  }
  hide() {
    this.visible = false;
  }
}

class Camera2D extends Node2D {
  constructor() {
    super();
    this.enabled = true;
    this.zoom = new Vector2(1, 1);
    this.offset = new Vector2();
    this.position_smoothing_enabled = false;
    this.position_smoothing_speed = 5;
    this.rotation_smoothing_enabled = false;
    this.rotation_smoothing_speed = 5;
    this.ignore_rotation = true;
    this.limit_left = this.limit_top = -1e7;
    this.limit_right = this.limit_bottom = 1e7;
  }
  _enter_tree() {
    if (this.enabled && !this._tree.camera) this.make_current();
  }
  make_current() {
    if (!this._tree) throw Error('Camera is not in a scene');
    this.enabled = true;
    this._tree.camera = this;
    this.reset_smoothing();
  }
  is_current() {
    return this.enabled && this._tree?.camera === this;
  }
  reset_smoothing() {
    this._center = this.global_position;
    this._angle = this.global_rotation;
  }
  _internal_process(dt) {
    if (!this.is_current()) return;
    this._center = this._center.lerp(this.global_position, clamp(this.position_smoothing_speed * dt, 0, 1));
    this._angle = lerp_angle(this._angle, this.global_rotation, clamp(this.rotation_smoothing_speed * dt, 0, 1));
  }
  get_target_position() {
    return this.global_position;
  }
  get_screen_rotation() {
    if (this.ignore_rotation) return 0;
    return this.rotation_smoothing_enabled && !this.reduced_motion && this._angle !== undefined
      ? this._angle
      : this.global_rotation;
  }
  align() {
    this._center = this.get_target_position();
  }
  get_screen_center_position() {
    const p =
      this.position_smoothing_enabled && !this.reduced_motion && this._center
        ? this._center
        : this.global_position;
    const half = this._tree.size.div(this.zoom).mul(0.5);
    const lo = new Vector2(this.limit_left, this.limit_top).add(half),
      hi = new Vector2(this.limit_right, this.limit_bottom).sub(half);
    return p.clamp(lo, hi.max(lo)).add(this.offset);
  }
  _view() {
    if (!(this.zoom.x > 0 && this.zoom.y > 0)) throw RangeError('Expected positive camera zoom');
    const r = this.get_screen_rotation();
    return new Transform2D(-r)
      .scaled(this.zoom)
      .translated(this._tree.size.mul(0.5))
      .translated_local(this.get_screen_center_position().neg());
  }
}
class Marker2D extends Node2D {}
class VisibleOnScreenNotifier2D extends Node2D {
  constructor() {
    super();
    const { Signal } = require('./signals');
    this.rect = new Rect2(-10, -10, 20, 20);
    this.screen_entered = new Signal();
    this.screen_exited = new Signal();
    this._in = false;
  }
  is_on_screen() {
    return this._in;
  }
  _internal_process() {
    const inside =
      this.is_visible_in_tree() &&
      this.get_viewport_rect().intersects(this.get_global_transform_with_canvas().mul(this.rect));
    if (inside === this._in) return;
    this._in = inside;
    (inside ? this.screen_entered : this.screen_exited).emit();
  }
}
module.exports = { CanvasItem, Node2D, CanvasLayer, Camera2D, Marker2D, VisibleOnScreenNotifier2D };
