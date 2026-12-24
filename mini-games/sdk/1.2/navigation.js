'use strict';
const { Vector2, Vector2i } = require('./math');
const { Rect2i } = require('./geometry');

function before(a, b) {
  return a.f < b.f || (a.f === b.f && (a.g > b.g || (a.g === b.g && a.order < b.order)));
}
class Frontier {
  constructor() {
    this.items = [];
    this.order = 0;
  }
  push(id, g, h, minimum) {
    const a = this.items,
      v = { id, g, h, f: g + h * minimum, order: this.order++ };
    let i = a.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!before(v, a[parent])) break;
      a[i] = a[parent];
      i = parent;
    }
    a[i] = v;
  }
  pop() {
    const a = this.items,
      first = a[0],
      last = a.pop();
    if (a.length) {
      let i = 0;
      while (2 * i + 1 < a.length) {
        let j = 2 * i + 1;
        if (j + 1 < a.length && before(a[j + 1], a[j])) j++;
        if (before(last, a[j])) break;
        a[i] = a[j];
        i = j;
      }
      a[i] = last;
    }
    return first;
  }
}
function solve(start, goal, partial, neighbors, cost, estimate, minimum) {
  const queue = new Frontier(),
    scores = new Map([[start, 0]]),
    parent = new Map();
  let best = null;
  queue.push(start, 0, estimate(start), minimum);
  while (queue.items.length) {
    const n = queue.pop();
    if (scores.get(n.id) !== n.g) continue;
    if (n.id === goal) {
      best = n;
      break;
    }
    if (!best || n.h < best.h || (n.h === best.h && n.g < best.g)) best = n;
    for (const next of neighbors(n.id)) {
      const g = n.g + cost(n.id, next);
      if (!(g >= n.g && Number.isFinite(g))) throw RangeError('Expected a finite nonnegative edge cost');
      if (g >= (scores.get(next) ?? Infinity)) continue;
      scores.set(next, g);
      parent.set(next, n.id);
      queue.push(next, g, estimate(next), minimum);
    }
  }
  if (!best || (!partial && best.id !== goal)) return [];
  const path = [best.id];
  while (path.at(-1) !== start) path.push(parent.get(path.at(-1)));
  return path.reverse();
}
function weight(x) {
  if (!Number.isFinite(x) || x < 0) throw RangeError('Expected a finite nonnegative weight');
  return x;
}
function heuristic(mode, a, b) {
  const dx = Math.abs(a.x - b.x),
    dy = Math.abs(a.y - b.y);
  if (mode === 0) return Math.hypot(dx, dy);
  if (mode === 1) return dx + dy;
  if (mode === 2) return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  if (mode === 3) return Math.max(dx, dy);
  throw RangeError('Unknown heuristic');
}
const directions = [Vector2i.UP, Vector2i.RIGHT, Vector2i.DOWN, Vector2i.LEFT];
class AStarGrid2D {
  constructor() {
    this.region = new Rect2i();
    this.offset = new Vector2();
    this.cell_size = new Vector2(1, 1);
    this.cell_shape = 0;
    this.diagonal_mode = 0;
    this.default_compute_heuristic = 0;
    this.default_estimate_heuristic = 0;
    this._key = null;
  }
  _settings() {
    const { position: p, size: s } = this.region;
    return [
      p.x,
      p.y,
      s.x,
      s.y,
      this.cell_size.x,
      this.cell_size.y,
      this.offset.x,
      this.offset.y,
      this.cell_shape,
    ].join(',');
  }
  is_dirty() {
    return this._key !== this._settings();
  }
  update() {
    if (!this.is_dirty()) return;
    const { position: p, size: s } = this.region,
      count = s.x * s.y;
    if (![p.x, p.y, s.x, s.y].every(Number.isSafeInteger) || s.x < 0 || s.y < 0 || count > 262144)
      throw RangeError('Expected an integer grid of up to 262144 cells');
    this._solid = new Uint8Array(count);
    this._weights = new Float64Array(count).fill(1);
    this._least = 1;
    this._key = this._settings();
  }
  clear() {
    this.region = new Rect2i();
    this._key = null;
    this.update();
  }
  is_in_bounds(x, y) {
    return this.region.has_point({ x, y });
  }
  is_in_boundsv(p) {
    return this.region.has_point(p);
  }
  _id(p) {
    return (p.y - this.region.position.y) * this.region.size.x + p.x - this.region.position.x;
  }
  _point(i) {
    const width = this.region.size.x;
    return new Vector2i((i % width) + this.region.position.x, Math.floor(i / width) + this.region.position.y);
  }
  _index(p) {
    if (this.is_dirty()) throw Error('Call update() after configuring the grid');
    if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || !this.is_in_boundsv(p))
      throw RangeError('Cell outside the grid');
    return this._id(p);
  }
  is_point_solid(p) {
    return !!this._solid[this._index(p)];
  }
  set_point_solid(p, solid = true) {
    this._solid[this._index(p)] = solid ? 1 : 0;
  }
  set_point_weight_scale(p, scale) {
    this._weights[this._index(p)] = weight(scale);
    this._least = Math.min(scale, this._least);
  }
  get_point_weight_scale(p) {
    return this._weights[this._index(p)];
  }
  get_point_data_in_region(rect) {
    if (this.is_dirty()) throw Error('Call update() after configuring the grid');
    const entries = [];
    this._each(rect, (id) =>
      entries.push({
        id,
        position: this.get_point_position(id),
        solid: this.is_point_solid(id),
        weight_scale: this.get_point_weight_scale(id),
      }),
    );
    return entries;
  }
  _each(rect, visit) {
    const bounds = this.region.intersection(rect),
      end = bounds.end;
    for (let y = bounds.position.y; y < end.y; y++)
      for (let x = bounds.position.x; x < end.x; x++) visit(new Vector2i(x, y));
  }
  fill_solid_region(rect, solid = true) {
    this._each(rect, (p) => this.set_point_solid(p, solid));
  }
  fill_weight_scale_region(rect, scale) {
    this._each(rect, (p) => this.set_point_weight_scale(p, scale));
  }
  get_point_position(id) {
    this._index(id);
    const { x, y } = id,
      half = this.cell_size.mul(0.5);
    if (this.cell_shape === 1) return this.offset.add(half.mul(new Vector2(1 + x + y, 1 + y - x)));
    if (this.cell_shape === 2) return this.offset.add(half.mul(new Vector2(1 + x - y, 1 + x + y)));
    return this.offset.add(this.cell_size.mul(id));
  }
  _walkable(v) {
    return this.is_in_boundsv(v) && !this._solid[this._id(v)];
  }
  _neighbors(i) {
    const p = this._point(i),
      result = [],
      ok = [];
    for (const d of directions) {
      const cell = p.add(d);
      const clear = this._walkable(cell);
      ok.push(clear);
      if (clear) result.push(this._id(cell));
    }
    if (this.diagonal_mode !== 1)
      for (let j = 0; j < 4; j++) {
        const prev = (j + 3) % 4;
        if (
          (this.diagonal_mode === 2 && !ok[j] && !ok[prev]) ||
          (this.diagonal_mode === 3 && (!ok[j] || !ok[prev]))
        )
          continue;
        const cell = p.add(directions[prev]).add(directions[j]);
        if (this._walkable(cell)) result.push(this._id(cell));
      }
    return result;
  }
  _compute_cost(a, b) {
    return heuristic(this.default_compute_heuristic, a, b);
  }
  _estimate_cost(a, b) {
    return heuristic(this.default_estimate_heuristic, a, b);
  }
  get_id_path(from, to, allow_partial_path = false) {
    const start = this._index(from),
      goal = this._index(to);
    if (this._solid[start] || (this._solid[goal] && !allow_partial_path)) return [];
    return solve(
      start,
      goal,
      allow_partial_path,
      (i) => this._neighbors(i),
      (i, j) => this._compute_cost(this._point(i), this._point(j)) * this._weights[j],
      (i) => this._estimate_cost(this._point(i), to),
      this._least,
    ).map((i) => this._point(i));
  }
  get_point_path(from, to, allow_partial_path = false) {
    return this.get_id_path(from, to, allow_partial_path).map((p) => this.get_point_position(p));
  }
}
Object.assign(AStarGrid2D, {
  HEURISTIC_EUCLIDEAN: 0,
  HEURISTIC_MANHATTAN: 1,
  HEURISTIC_OCTILE: 2,
  HEURISTIC_CHEBYSHEV: 3,
  DIAGONAL_MODE_ALWAYS: 0,
  DIAGONAL_MODE_NEVER: 1,
  DIAGONAL_MODE_AT_LEAST_ONE_WALKABLE: 2,
  DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES: 3,
  CELL_SHAPE_SQUARE: 0,
  CELL_SHAPE_ISOMETRIC_RIGHT: 1,
  CELL_SHAPE_ISOMETRIC_DOWN: 2,
});

class AStar2D {
  constructor() {
    this._points = new Map();
  }
  add_point(id, position, weight_scale = 1) {
    if (!Number.isSafeInteger(id) || id < 0) throw RangeError('Expected a nonnegative point ID');
    const node = this._points.get(id) ?? { next: new Set(), disabled: false };
    node.position = position.clone();
    node.scale = weight(weight_scale);
    this._points.set(id, node);
  }
  _get(id) {
    const p = this._points.get(id);
    if (!p) throw RangeError('Unknown point ID');
    return p;
  }
  get_available_point_id() {
    let i = 0;
    while (this._points.has(i)) i++;
    return i;
  }
  has_point(id) {
    return this._points.has(id);
  }
  get_point_count() {
    return this._points.size;
  }
  get_point_ids() {
    return [...this._points.keys()];
  }
  remove_point(id) {
    this._points.delete(id);
    for (const n of this._points.values()) n.next.delete(id);
  }
  clear() {
    this._points.clear();
  }
  get_point_position(id) {
    return this._get(id).position.clone();
  }
  set_point_position(id, p) {
    this._get(id).position = p.clone();
  }
  get_point_weight_scale(id) {
    return this._get(id).scale;
  }
  set_point_weight_scale(id, w) {
    this._get(id).scale = weight(w);
  }
  set_point_disabled(id, disabled = true) {
    this._get(id).disabled = disabled;
  }
  is_point_disabled(id) {
    return this._get(id).disabled;
  }
  get_point_connections(id) {
    return [...this._get(id).next];
  }
  connect_points(a, b, bidirectional = true) {
    const p = this._get(a),
      q = this._get(b);
    p.next.add(b);
    if (bidirectional) q.next.add(a);
  }
  disconnect_points(a, b, bidirectional = true) {
    this._get(a).next.delete(b);
    if (bidirectional) this._get(b).next.delete(a);
  }
  are_points_connected(a, b, bidirectional = true) {
    return this._get(a).next.has(b) || (bidirectional && this._get(b).next.has(a));
  }
  get_closest_point(p, include_disabled = false) {
    let found = -1,
      dist = Infinity;
    for (const [id, node] of this._points) {
      if (node.disabled && !include_disabled) continue;
      const d = node.position.distance_squared_to(p);
      if (d < dist || (d === dist && id < found)) {
        dist = d;
        found = id;
      }
    }
    return found;
  }
  _compute_cost(a, b) {
    return this._get(a).position.distance_to(this._get(b).position);
  }
  _estimate_cost(a, b) {
    return this._get(a).position.distance_to(this._get(b).position);
  }
  get_id_path(from, to, allow_partial_path = false) {
    if (this.is_point_disabled(from) || (this.is_point_disabled(to) && !allow_partial_path)) return [];
    let least = 1;
    for (const p of this._points.values()) least = Math.min(least, p.scale);
    return solve(
      from,
      to,
      allow_partial_path,
      (i) => this.get_point_connections(i).filter((j) => !this.is_point_disabled(j)),
      (i, j) => this._compute_cost(i, j) * this.get_point_weight_scale(j),
      (i) => this._estimate_cost(i, to),
      least,
    );
  }
  get_point_path(from, to, allow_partial_path = false) {
    return this.get_id_path(from, to, allow_partial_path).map((i) => this.get_point_position(i));
  }
}
module.exports = { AStarGrid2D, AStar2D };
