'use strict';
const { Vector2i } = require('./math');
const key = (p) => p.x + ',' + p.y;
function valid_cell(p) {
  if (
    !Number.isSafeInteger(p.x) ||
    !Number.isSafeInteger(p.y) ||
    Math.abs(p.x) > 1048576 ||
    Math.abs(p.y) > 1048576
  )
    throw RangeError('Invalid tile coordinates');
}
class TileData {
  constructor(values = {}) {
    this.collision = !!values.collision;
    this.walkable = values.walkable ?? !this.collision;
    this.navigation_cost = values.navigation_cost ?? 1;
    this.terrain_set = values.terrain_set ?? -1;
    this.terrain = values.terrain ?? -1;
    this.custom_data = { ...values.custom_data };
    if (!Number.isFinite(this.navigation_cost) || this.navigation_cost < 1)
      throw RangeError('Tile navigation cost must be at least one');
  }
  get_custom_data(name) {
    return this.custom_data[name];
  }
}
class TileMapPattern {
  constructor() {
    this._cells = new Map();
  }
  set_cell(id, source, atlas = new Vector2i(0, 0), alternative = 0) {
    valid_cell(id);
    if (id.x < 0 || id.y < 0) throw RangeError('Pattern coordinates must be nonnegative');
    if (this._cells.size >= 65536 && !this._cells.has(key(id)))
      throw RangeError('Tile pattern cell budget exceeded');
    this._cells.set(key(id), {
      id: new Vector2i(id),
      source,
      atlas: new Vector2i(atlas),
      alternative,
    });
  }
  remove_cell(id) {
    this._cells.delete(key(id));
  }
  get_used_cells() {
    return [...this._cells.values()].map((c) => c.id.clone());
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
  get_size() {
    let size = new Vector2i();
    for (const { id } of this._cells.values()) size = size.max(id.add(Vector2i.ONE));
    return size;
  }
  is_empty() {
    return this._cells.size === 0;
  }
}
function collision_rectangles(cells) {
  const rows = new Map();
  for (const cell of cells) {
    if (!rows.has(cell.y)) rows.set(cell.y, []);
    rows.get(cell.y).push(cell.x);
  }
  const rectangles = [],
    active = new Map();
  let previous = -Infinity;
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    if (y !== previous + 1) active.clear();
    const xs = rows.get(y).sort((a, b) => a - b),
      next = new Map();
    for (let i = 0; i < xs.length; ) {
      const start = xs[i++];
      let end = start + 1;
      while (i < xs.length && xs[i] === end) {
        end++;
        i++;
      }
      const id = start + ':' + end;
      let r = active.get(id);
      if (r) r.height++;
      else {
        r = { x: start, y, width: end - start, height: 1 };
        rectangles.push(r);
      }
      next.set(id, r);
    }
    active.clear();
    for (const [k, v] of next) active.set(k, v);
    previous = y;
  }
  if (rectangles.length > 256) throw RangeError('Terrain collision rectangle budget exceeded');
  return rectangles;
}
module.exports = { TileData, TileMapPattern, valid_cell, collision_rectangles };
