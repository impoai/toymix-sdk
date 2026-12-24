'use strict';
const { AtlasTexture } = require('./sprites');
const { Rect2 } = require('./geometry');
const binaryPath = /^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpg|jpeg|webp|wav|mp3|bin)$/;
const jsonPath = /^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.json$/;
const hostQueues = new WeakMap();
function pumpReads(state) {
  while (state.active < 2 && state.waiting.length) {
    const job = state.waiting.shift();
    if (job.cancelled) continue;
    job.started = true;
    state.active++;
    let result;
    try { result = state.host.readPackAsset(job.path); }
    catch (error) { result = Promise.reject(error); }
    Promise.resolve(result).then(job.resolve, job.reject).finally(() => {
      state.active--;
      pumpReads(state);
    });
  }
}
function queuedRead(host, path, entry) {
  let state = hostQueues.get(host);
  if (!state) { state = { host, active: 0, waiting: [] }; hostQueues.set(host, state); }
  if (state.waiting.length >= 192) return Promise.reject(Error('Pack read queue exceeds 192 waiting requests'));
  return new Promise((resolve, reject) => {
    const job = { path, resolve, reject, started: false, cancelled: false };
    entry.cancel = () => {
      if (job.cancelled) return;
      job.cancelled = true;
      if (!job.started) {
        const index = state.waiting.indexOf(job);
        if (index >= 0) state.waiting.splice(index, 1);
      }
      reject(Error('Resource released: ' + path));
      pumpReads(state);
    };
    state.waiting.push(job);
    pumpReads(state);
  });
}
class ResourceLoader {
  constructor(host = typeof wx === 'undefined' ? null : wx, options = {}) {
    this.host = host;
    if (options.timeout !== undefined && (!Number.isFinite(options.timeout) || options.timeout <= 0 || options.timeout > 60000)) throw RangeError('Image timeout must be 1..60000 ms');
    this.options = options;
    this._cache = new Map();
    this._disposed = false;
  }
  _load(path, type, factory) {
    if (this._disposed) return Promise.reject(Error('ResourceLoader is disposed'));
    if (typeof path !== 'string' || path.length > 160 || !(type === 'json' ? jsonPath : binaryPath).test(path))
      return Promise.reject(Error('Invalid resource path ' + path));
    const key = type + ':' + path;
    if (this._cache.has(key)) return this._cache.get(key).promise;
    const entry = { value: null, settled: false };
    entry.promise = Promise.resolve().then(() => {
      if (this._cache.get(key) !== entry) throw Error('Resource released: ' + path);
      return factory(entry);
    }).then((value) => {
      if (this._cache.get(key) === entry) { entry.value = value; entry.settled = true; }
      else { value?.close?.(); throw Error('Resource released: ' + path); }
      return value;
    }, (error) => { if (this._cache.get(key) === entry) this._cache.delete(key); throw error; });
    this._cache.set(key, entry);
    return entry.promise;
  }
  load_bytes(path) {
    return this._load(path, 'bytes', async (entry) => {
      if (typeof this.host?.readPackAsset !== 'function') throw Error('Host does not support pack bytes');
      const bytes = await queuedRead(this.host, path, entry);
      if (!(bytes instanceof ArrayBuffer) && Object.prototype.toString.call(bytes) !== '[object ArrayBuffer]') throw TypeError('Host must return ArrayBuffer');
      if (!bytes.byteLength || bytes.byteLength > 16 * 1024 * 1024) throw RangeError('Invalid resource size');
      return bytes;
    });
  }
  load_image(path) {
    if (typeof path !== 'string' || !/\.(?:png|jpe?g|webp)$/.test(path)) return Promise.reject(Error('Expected a local image'));
    return this._load(path, 'image', (entry) => new Promise((resolve, reject) => {
      if (!this.host?.createImage) throw Error('Host does not support images');
      const image = this.host.createImage();
      let timer;
      const cleanup = () => { clearTimeout(timer); image.onload = null; image.onerror = null; };
      entry.cancel = () => { cleanup(); image.close?.(); reject(Error('Resource released: ' + path)); };
      timer = setTimeout(() => { cleanup(); reject(Error('Image load timed out: ' + path)); }, this.options.timeout ?? 30000);
      image.onload = () => { cleanup(); resolve(image); };
      image.onerror = () => { cleanup(); reject(Error('Image load failed: ' + path)); };
      try { image.src = path; } catch (error) { cleanup(); reject(error); }
    }));
  }
  load_json(path) {
    return this._load(path, 'json', async () => {
      const value = this.host?.readPackJSON ? await this.host.readPackJSON(path) : this.options.json?.[path];
      if (value === undefined) throw Error('JSON resource is unavailable: ' + path);
      return JSON.parse(JSON.stringify(value));
    });
  }
  async load_atlas(path, regions) {
    if (!regions || typeof regions !== 'object' || Array.isArray(regions)) throw TypeError('Expected atlas regions');
    const image = await this.load_image(path), result = {};
    for (const [name, rect] of Object.entries(regions)) {
      if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) || rect[0] < 0 || rect[1] < 0 || rect[2] <= 0 || rect[3] <= 0 || rect[0] + rect[2] > image.width || rect[1] + rect[3] > image.height) throw RangeError('Invalid atlas region ' + name);
      Object.defineProperty(result, name, { value: new AtlasTexture(image, new Rect2(...rect)), enumerable: true });
    }
    return result;
  }
  async preload(items) {
    if (!Array.isArray(items) || items.length > 192) throw RangeError('Preload accepts up to 192 resources');
    const results = new Array(items.length);
    let next = 0;
    const worker = async () => {
      while (next < items.length) {
        const index = next++, item = items[index];
        const path = typeof item === 'string' ? item : item?.path;
        const type = typeof item === 'string' ? (/\.(?:png|jpe?g|webp)$/.test(path) ? 'image' : path.endsWith('.json') ? 'json' : 'bytes') : item?.type;
        if (!['image','json','bytes'].includes(type)) throw Error('Unknown resource type ' + type);
        results[index] = await this['load_' + type](path);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
    return results;
  }
  has_cached(path, type) {
    return (type ? [type] : ['image','json','bytes']).some((kind) => this._cache.get(kind + ':' + path)?.settled === true);
  }
  release(path) {
    for (const type of ['image','json','bytes']) {
      const key = type + ':' + path, entry = this._cache.get(key);
      this._cache.delete(key);
      if (entry?.settled) entry.value?.close?.(); else entry?.cancel?.();
    }
  }
  clear() {
    for (const entry of this._cache.values()) {
      if (entry.settled) entry.value?.close?.(); else entry.cancel?.();
    }
    this._cache.clear();
  }
  dispose() { this._disposed = true; this.clear(); }
}
module.exports = { ResourceLoader };
