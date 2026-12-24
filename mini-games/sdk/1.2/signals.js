'use strict';

class Signal {
  constructor() {
    this._connections = new Map();
  }
  connect(callback, flags = 0) {
    if (typeof callback !== 'function') throw TypeError('Expected a callable');
    if (this._connections.has(callback)) return false;
    this._connections.set(callback, { once: !!(flags & Signal.CONNECT_ONE_SHOT) });
    return true;
  }
  once(callback) {
    return this.connect(callback, Signal.CONNECT_ONE_SHOT);
  }
  disconnect(callback) {
    return this._connections.delete(callback);
  }
  is_connected(callback) {
    return this._connections.has(callback);
  }
  get_connections() {
    return Array.from(this._connections, ([callable, entry]) => ({
      signal: this,
      callable,
      flags: entry.once ? Signal.CONNECT_ONE_SHOT : 0,
    }));
  }
  has_connections() {
    return this._connections.size > 0;
  }
  clear() {
    this._connections.clear();
  }
  emit(...args) {
    if (!this._connections.size) return;
    for (const [fn, entry] of [...this._connections]) {
      if (this._connections.get(fn) !== entry) continue;
      if (entry.once) this.disconnect(fn);
      fn(...args);
    }
  }
}
Signal.CONNECT_ONE_SHOT = 4;

function valueAt(target, path) {
  const keys = String(path).split(':');
  if (keys.some((k) => !k || k === '__proto__' || k === 'prototype' || k === 'constructor'))
    throw TypeError('Invalid property path');
  const [field, ...tail] = keys;
  return {
    read: () => keys.reduce((v, key) => v[key], target),
    write(value) {
      const assign = (v, i) => {
        if (i === tail.length) return value;
        const copy = v.clone?.() ?? (Array.isArray(v) ? v.slice() : { ...v });
        copy[tail[i]] = assign(v[tail[i]], i + 1);
        return copy;
      };
      target[field] = assign(target[field], 0);
    },
  };
}
function mixValues(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (typeof a?.lerp === 'function') return a.lerp(b, t);
  if (typeof a?.interpolate_with === 'function') return a.interpolate_with(b, t);
  if (typeof a?.slerp === 'function') return a.slerp(b, t);
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((v, i) => mixValues(v, b[i], t));
  return t < 1 ? a : b;
}
module.exports = { Signal, valueAt, mixValues };
