'use strict';
const { Vector2, Vector2i, clamp } = require('./math');
const { Rect2, Rect2i, Transform2D } = require('./geometry');
const { Node2D } = require('./canvas');
const { Signal } = require('./signals');
const { TileData, TileMapPattern, valid_cell, collision_rectangles } = require('./terrain');
const { StaticBody2D } = require('./physics');
const { RectangleShape2D } = require('./shapes');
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
    if (cell_size.x <= 0 || cell_size.y <= 0 || gap.x < 0 || gap.y < 0)
      throw RangeError('Invalid grid spacing');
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
    this.changed = new Signal();
    this.version = 0;
    this._tile_data = new Map();
    this._terrains = new Map();
    this._collision_root = null;
    this._collision_dirty = false;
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
    valid_cell(id);
    if (this._cells.size >= 65536 && !this._cells.has(key(id))) throw RangeError('Tile cell budget exceeded');
    const old = this._cells.get(key(id));
    if (
      old &&
      old.source === source &&
      old.atlas.is_equal_approx(atlas) &&
      old.alternative === alternative &&
      old.terrain === undefined
    )
      return;
    this._cells.set(key(id), {
      id: new Vector2i(id),
      source,
      atlas: new Vector2i(atlas),
      alternative,
    });
    this._refresh_neighbors([id]);
    this._touch([new Vector2i(id)]);
  }
  erase_cell(id) {
    if (this._cells.delete(key(id))) {
      this._refresh_neighbors([id]);
      this._touch([new Vector2i(id)]);
    }
  }
  clear() {
    const ids = this.get_used_cells();
    this._cells.clear();
    this._touch(ids);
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
  _touch(ids) {
    this.version++;
    this._collision_dirty = true;
    this.changed.emit(ids);
  }
  _data_key(source, atlas, alternative) {
    return source + ':' + key(atlas) + ':' + alternative;
  }
  set_tile_data(source, atlas, data, alternative = 0) {
    this._tile_data.set(this._data_key(source, atlas, alternative), new TileData(data));
    this._touch(this.get_used_cells_by_id(source, atlas, alternative));
  }
  get_cell_tile_data(id) {
    const c = this._cells.get(key(id));
    if (!c) return null;
    const data = this._tile_data.get(this._data_key(c.source, c.atlas, c.alternative));
    const value = new TileData(data);
    if (c.terrain !== undefined) {
      value.terrain = c.terrain;
      value.terrain_set = c.terrain_set;
    }
    return value;
  }
  define_terrain(set, terrain, variants) {
    if (
      !Number.isSafeInteger(set) ||
      !Number.isSafeInteger(terrain) ||
      !variants.length ||
      variants.length > 256
    )
      throw RangeError('Invalid terrain definition');
    this._terrains.set(
      set + ':' + terrain,
      variants.map((v) => {
        if (!Number.isInteger(v.mask) || v.mask < 0 || v.mask > 15)
          throw RangeError('Terrain mask must be 0 to 15');
        return {
          ...v,
          atlas: new Vector2i(v.atlas),
          alternative: v.alternative ?? 0,
        };
      }),
    );
    this._refresh_neighbors(this.get_used_cells());
  }
  _refresh_neighbors(cells) {
    const ids = new Map();
    for (const p of cells) for (const q of [p, ...this.get_surrounding_cells(p)]) ids.set(key(q), q);
    const changed = [];
    for (const [k, id] of ids) {
      const c = this._cells.get(k);
      if (!c || c.terrain === undefined || c.terrain < 0) continue;
      const variants = this._terrains.get(c.terrain_set + ':' + c.terrain);
      if (!variants) continue;
      let mask = 0;
      for (const [i, d] of adjacent.entries()) {
        const other = this._cells.get(key(id.add(d)));
        if (other?.terrain_set === c.terrain_set && other?.terrain === c.terrain) mask |= 1 << i;
      }
      const v = variants.find((v) => v.mask === mask) ?? variants.find((v) => v.mask === 0) ?? variants[0];
      if (c.source !== v.source || !c.atlas.is_equal_approx(v.atlas) || c.alternative !== v.alternative)
        changed.push(new Vector2i(id));
      c.source = v.source;
      c.atlas = v.atlas.clone();
      c.alternative = v.alternative;
    }
    if (changed.length) this._touch(changed);
  }
  set_cells_terrain_connect(cells, set, terrain) {
    if (cells.length > 65536 || !this._terrains.has(set + ':' + terrain))
      throw RangeError('Unknown terrain or cell budget exceeded');
    for (const p of cells) valid_cell(p);
    const additions = new Set(cells.map(key).filter((k) => !this._cells.has(k)));
    if (this._cells.size + additions.size > 65536) throw RangeError('Tile cell budget exceeded');
    const first = this._terrains.get(set + ':' + terrain)[0];
    for (const id of cells)
      this._cells.set(key(id), {
        id: new Vector2i(id),
        source: first.source,
        atlas: first.atlas.clone(),
        alternative: first.alternative,
        terrain_set: set,
        terrain,
      });
    this._refresh_neighbors(cells);
    this._touch(cells.map((p) => new Vector2i(p)));
  }
  get_pattern(cells) {
    const pattern = new TileMapPattern();
    if (!cells.length) return pattern;
    let origin = new Vector2i(cells[0]);
    for (const id of cells) origin = origin.min(id);
    for (const id of cells) {
      const c = this._cells.get(key(id));
      if (!c) continue;
      const p = new Vector2i(id).sub(origin);
      pattern.set_cell(p, c.source, c.atlas, c.alternative);
      Object.assign(pattern._cells.get(key(p)), {
        terrain_set: c.terrain_set,
        terrain: c.terrain,
      });
    }
    return pattern;
  }
  set_pattern(origin, pattern) {
    const entries = [...pattern._cells.values()];
    const ids = entries.map((c) => new Vector2i(origin).add(c.id));
    ids.forEach(valid_cell);
    if (this._cells.size + ids.filter((p) => !this._cells.has(key(p))).length > 65536)
      throw RangeError('Tile cell budget exceeded');
    entries.forEach((c, i) =>
      this._cells.set(key(ids[i]), {
        ...c,
        id: ids[i],
        atlas: c.atlas.clone(),
      }),
    );
    this._refresh_neighbors(ids);
    this._touch(ids);
  }
  create_collision_body() {
    const rectangles = collision_rectangles(
      this.get_used_cells().filter((p) => this.get_cell_tile_data(p)?.collision),
    );
    if (!this._collision_root) this._collision_root = this.add_child(new Node2D());
    for (const c of this._collision_root.get_children()) c.free();
    for (const r of rectangles) {
      const size = this.cell_size.mul(new Vector2(r.width, r.height));
      const b = new StaticBody2D(new RectangleShape2D(size));
      b.position = this.cell_size.mul(new Vector2(r.x, r.y)).add(size.mul(0.5));
      this._collision_root.add_child(b);
    }
    this._collision_dirty = false;
    return this._collision_root;
  }
  _internal_physics_process() {
    if (this._collision_root && this._collision_dirty) this.create_collision_body();
  }
  sync_navigation(map) {
    const sync = (ids) => {
      for (const id of ids) {
        if (!map.grid.is_in_boundsv(id)) continue;
        const data = this.get_cell_tile_data(id);
        map.set_cell(id, {
          walkable: !!data?.walkable,
          cost: data?.navigation_cost ?? 1,
        });
      }
    };
    const region = map.grid.region;
    const ids = [];
    for (let y = region.position.y; y < region.end.y; y++)
      for (let x = region.position.x; x < region.end.x; x++) ids.push(new Vector2i(x, y));
    sync(ids);
    this.changed.connect(sync);
    return () => this.changed.disconnect(sync);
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
    if (!Number.isSafeInteger(count) || count < 0 || count > 256)
      throw RangeError('Expected at most 256 cards');
    const gap = clamp((this.width - this.card_size.x) / Math.max(1, count - 1), 0, this.card_size.x * 1.08);
    const mid = (count - 1) / 2;
    const items = Array.from({ length: count }, (_, i) => {
      const s = (i - mid) / Math.max(1, mid),
        angle = (s * this.arc) / 2;
      const origin = this.center
        .add(new Vector2((i - mid) * gap, this.rise * s * s))
        .add(Vector2.UP.rotated(angle).mul(selected === i ? this.lift : 0));
      return {
        index: i,
        transform: new Transform2D(angle, origin),
        selected: i === selected,
      };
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
