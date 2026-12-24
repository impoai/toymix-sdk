'use strict';
const { Vector2, Vector2i, clamp } = require('./math');
const { Rect2, Rect2i, Transform2D } = require('./geometry');
const { Node2D } = require('./canvas');
const key = (p) => p.x + ',' + p.y;
const adjacent = [Vector2i.UP, Vector2i.RIGHT, Vector2i.DOWN, Vector2i.LEFT];

class GridBoard2D {
  constructor(columns, rows, cell_size = new Vector2(40, 40), origin = Vector2.ZERO, gap = Vector2.ZERO) {
    if (
      !Number.isSafeInteger(columns) ||
      !Number.isSafeInteger(rows) ||
      columns <= 0 ||
      rows <= 0 ||
      columns * rows > 262144
    )
      throw RangeError('Invalid board dimensions');
    if (cell_size.x <= 0 || cell_size.y <= 0 || gap.x < 0 || gap.y < 0) throw RangeError('Invalid grid spacing');
    this.columns = columns;
    this.rows = rows;
    this.cell_size = new Vector2(cell_size);
    this.origin = new Vector2(origin);
    this.gap = new Vector2(gap);
  }
  get pitch() {
    return this.cell_size.add(this.gap);
  }
  get bounds() {
    return new Rect2(this.origin, this.pitch.mul(new Vector2(this.columns, this.rows)).sub(this.gap));
  }
  contains(p) {
    return (
      Number.isInteger(p.x) &&
      Number.isInteger(p.y) &&
      p.x >= 0 &&
      p.x < this.columns &&
      p.y >= 0 &&
      p.y < this.rows
    );
  }
  index(p) {
    return this.contains(p) ? p.x + p.y * this.columns : -1;
  }
  cell(i) {
    return Number.isInteger(i) && i >= 0 && i < this.columns * this.rows
      ? new Vector2i(i % this.columns, Math.floor(i / this.columns))
      : null;
  }
  rect(p) {
    return new Rect2(this.pitch.mul(p).add(this.origin), this.cell_size);
  }
  center(p) {
    return this.rect(p).get_center();
  }
  pick(point) {
    const id = new Vector2i(point.sub(this.origin).div(this.pitch).floor());
    return this.contains(id) && this.rect(id).has_point(point) ? id : null;
  }
  nearest(point) {
    return new Vector2i(
      point
        .sub(this.origin)
        .add(this.gap.mul(0.5))
        .div(this.pitch)
        .floor()
        .clamp(Vector2.ZERO, new Vector2(this.columns - 1, this.rows - 1)),
    );
  }
  neighbors(p, diagonal = false) {
    const dirs = diagonal
      ? [...adjacent, new Vector2i(-1, -1), new Vector2i(1, -1), new Vector2i(1, 1), new Vector2i(-1, 1)]
      : adjacent;
    return dirs.map((d) => d.add(p)).filter((v) => this.contains(v));
  }
  flood_fill(start, accept, diagonal = false) {
    if (!this.contains(start) || !accept(start)) return [];
    const seen = new Set([this.index(start)]),
      q = [start];
    for (let i = 0; i < q.length; i++)
      for (const p of this.neighbors(q[i], diagonal)) {
        const id = this.index(p);
        if (seen.has(id)) continue;
        seen.add(id);
        if (accept(p)) q.push(p);
      }
    return q;
  }
  line(a, b) {
    if (!this.contains(a) || !this.contains(b)) return [];
    const dx = Math.abs(b.x - a.x),
      dy = -Math.abs(b.y - a.y),
      sx = a.x < b.x ? 1 : -1,
      sy = a.y < b.y ? 1 : -1;
    let x = a.x,
      y = a.y,
      error = dx + dy;
    const path = [];
    while (true) {
      path.push(new Vector2i(x, y));
      if (x === b.x && y === b.y) return path;
      const e = error * 2;
      if (e >= dy) {
        error += dy;
        x += sx;
      }
      if (e <= dx) {
        error += dx;
        y += sy;
      }
    }
  }
}

class TileMapLayer extends Node2D {
  constructor(cell_size = new Vector2(16, 16)) {
    super();
    this.cell_size = new Vector2(cell_size);
    this._cells = new Map();
    this.sources = new Map();
  }
  local_to_map(p) {
    return new Vector2i(new Vector2(p).div(this.cell_size).floor());
  }
  map_to_local(id) {
    return this.cell_size.mul(new Vector2(id.x + 0.5, id.y + 0.5));
  }
  set_cell(id, source = -1, atlas = new Vector2i(-1, -1), alternative = 0) {
    if (source === -1 || atlas.x === -1 || atlas.y === -1 || alternative === -1) {
      this.erase_cell(id);
      return;
    }
    this._cells.set(key(id), { id: new Vector2i(id), source, atlas: new Vector2i(atlas), alternative });
  }
  erase_cell(id) {
    this._cells.delete(key(id));
  }
  clear() {
    this._cells.clear();
  }
  get_cell_source_id(id) {
    return this._cells.get(key(id))?.source ?? -1;
  }
  get_cell_atlas_coords(id) {
    return this._cells.get(key(id))?.atlas.clone() ?? new Vector2i(-1, -1);
  }
  get_cell_alternative_tile(id) {
    return this._cells.get(key(id))?.alternative ?? -1;
  }
  get_used_cells() {
    return Array.from(this._cells.values(), (c) => c.id.clone());
  }
  get_used_cells_by_id(source = -1, atlas = new Vector2i(-1, -1), alternative = -1) {
    return [...this._cells.values()]
      .filter(
        (c) =>
          (source === -1 || c.source === source) &&
          (atlas.x === -1 || c.atlas.is_equal_approx(atlas)) &&
          (alternative === -1 || c.alternative === alternative),
      )
      .map((c) => c.id.clone());
  }
  get_used_rect() {
    let rect;
    for (const { id } of this._cells.values()) {
      const tile = new Rect2i(id, Vector2i.ONE);
      rect = rect ? rect.merge(tile) : tile;
    }
    return rect ?? new Rect2i();
  }
  get_surrounding_cells(id) {
    return adjacent.map((d) => d.add(id));
  }
  _draw_builtin() {
    const size = this.cell_size;
    for (const { id, source, atlas, alternative } of this._cells.values()) {
      const tile = this.sources.get(source);
      if (!tile) continue;
      const rect = new Rect2(size.mul(id), size);
      if (typeof tile === 'function') tile(this, rect, id, atlas, alternative);
      else this.draw_texture_rect_region(tile, rect, new Rect2(size.mul(atlas), size));
    }
  }
}

class CardFan2D {
  constructor({
    center = new Vector2(180, 405),
    card_size = new Vector2(74, 106),
    width = 318,
    arc = 0.62,
    rise = 18,
    lift = 20,
  } = {}) {
    Object.assign(this, { center, card_size, width, arc, rise, lift });
  }
  layout(count, selected = -1) {
    if (!Number.isSafeInteger(count) || count < 0 || count > 256) throw RangeError('Expected at most 256 cards');
    const gap = clamp((this.width - this.card_size.x) / Math.max(1, count - 1), 0, this.card_size.x * 1.08);
    const mid = (count - 1) / 2;
    const items = Array.from({ length: count }, (_, i) => {
      const s = (i - mid) / Math.max(1, mid),
        angle = (s * this.arc) / 2;
      const origin = this.center
        .add(new Vector2((i - mid) * gap, this.rise * s * s))
        .add(Vector2.UP.rotated(angle).mul(selected === i ? this.lift : 0));
      return { index: i, transform: new Transform2D(angle, origin), selected: i === selected };
    });
    if (selected >= 0 && selected < count) items.push(...items.splice(selected, 1));
    return items;
  }
  hit_test(point, layout) {
    const rect = new Rect2(this.card_size.mul(-0.5), this.card_size);
    for (let i = layout.length - 1; i >= 0; i--)
      if (rect.has_point(layout[i].transform.affine_inverse().xform(point))) return layout[i].index;
    return -1;
  }
  draw(ctx, layout, paint) {
    for (const item of layout) {
      const { x, y, origin } = item.transform;
      ctx.save();
      try {
        ctx.transform(x.x, x.y, y.x, y.y, origin.x, origin.y);
        paint(item.index, item.selected, this.card_size);
      } finally {
        ctx.restore();
      }
    }
  }
}
module.exports = { GridBoard2D, CardFan2D, TileMapLayer };
