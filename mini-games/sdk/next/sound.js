'use strict';
const { clamp } = require('./math');
const { Signal } = require('./signals');

function number(value, min, max, label) {
  if (!Number.isFinite(value) || value < min || value > max) throw RangeError(label);
  return value;
}
function disconnect(node) {
  try { node?.disconnect(); } catch {}
}
function settle(result) {
  result?.catch?.(() => {});
}
class AudioEffectFilter {
  constructor({ type = 'lowpass', frequency = 12000, q = 0.7 } = {}) {
    if (!['lowpass', 'highpass', 'bandpass', 'notch'].includes(type)) throw TypeError('Invalid filter type');
    Object.assign(this, { type, frequency: number(frequency, 20, 24000, 'Invalid frequency'), q: number(q, 0.0001, 100, 'Invalid Q') });
  }
  build(context) {
    if (!context.createBiquadFilter) throw Error('Filter unavailable');
    const node = context.createBiquadFilter();
    node.type = this.type;
    node.frequency.value = Math.min(this.frequency, context.sampleRate / 2);
    node.Q.value = this.q;
    return { input: node, output: node, dispose: () => disconnect(node) };
  }
}
class AudioEffectCompressor {
  constructor({ threshold = -18, ratio = 4, attack = 0.003, release = 0.25, knee = 12 } = {}) {
    Object.assign(this, {
      threshold: number(threshold, -100, 0, 'Invalid threshold'), ratio: number(ratio, 1, 20, 'Invalid ratio'),
      attack: number(attack, 0, 1, 'Invalid attack'), release: number(release, 0, 1, 'Invalid release'),
      knee: number(knee, 0, 40, 'Invalid knee'),
    });
  }
  build(context) {
    if (!context.createDynamicsCompressor) throw Error('Compressor unavailable');
    const node = context.createDynamicsCompressor();
    for (const key of ['threshold', 'ratio', 'attack', 'release', 'knee']) node[key].value = this[key];
    return { input: node, output: node, dispose: () => disconnect(node) };
  }
}
class AudioEffectDelay {
  constructor({ seconds = 0.16, feedback = 0.2, wet = 0.25 } = {}) {
    Object.assign(this, { seconds: number(seconds, 0.001, 2, 'Invalid delay'), feedback: number(feedback, 0, 0.85, 'Invalid feedback'), wet: number(wet, 0, 1, 'Invalid wet mix') });
  }
  build(context) {
    if (!context.createDelay) throw Error('Delay unavailable');
    const input = context.createGain(), output = context.createGain(), delay = context.createDelay(2),
      dry = context.createGain(), wet = context.createGain(), feedback = context.createGain();
    delay.delayTime.value = this.seconds;
    dry.gain.value = 1 - this.wet;
    wet.gain.value = this.wet;
    feedback.gain.value = this.feedback;
    input.connect(dry); dry.connect(output);
    input.connect(delay); delay.connect(wet); wet.connect(output);
    delay.connect(feedback); feedback.connect(delay);
    return { input, output, dispose: () => [input, output, delay, dry, wet, feedback].forEach(disconnect) };
  }
}
class AudioMixer {
  constructor(host = typeof wx === 'undefined' ? null : wx, { max_voices = 24, min_interval = 0.015 } = {}) {
    this.host = host;
    if (!Number.isInteger(max_voices)) throw RangeError('Expected a whole voice limit');
    this.max_voices = number(max_voices, 1, 128, 'Invalid voice limit');
    this.min_interval = number(min_interval, 0, 1, 'Invalid trigger interval');
    this.context = null;
    this.supported = typeof host?.createWebAudioContext === 'function';
    this.suspended = false;
    this.disposed = false;
    this.generation = 0;
    this.state_changed = new Signal();
    this._voices = new Set();
    this._buses = new Map([['Master', { parent: null, db: 0, mute: false, effects: [], nodes: [] }]]);
    this._recent = new Map();
    this._hooks = [];
    this._hook('TouchStart', () => this.unlock());
    this._hook('TouchEnd', () => this.unlock());
    this._hook('Hide', () => this.suspend());
    this._hook('AudioInterruptionBegin', () => this.suspend());
    this._hook('AudioInterruptionEnd', () => this.resume());
    this._hook('Show', () => this.resume());
  }
  _hook(name, callback) {
    if (typeof this.host?.['on' + name] !== 'function') return;
    const owner = this;
    const guarded = (...args) => { if (!owner.disposed) callback(...args); };
    const off = this.host['on' + name](guarded);
    this._hooks.push(() => {
      if (typeof off === 'function') off();
      else this.host?.['off' + name]?.(guarded);
    });
  }
  get current_time() { return this.context?.currentTime ?? 0; }
  get active_voices() { return this._voices.size; }
  _ensure() {
    if (this.disposed || this.suspended || !this.supported) return null;
    if (this.context && this.context.state !== 'closed') return this.context;
    if (this.context) this._release_context();
    try {
      this.context = this.host.createWebAudioContext();
      if (!this.context?.createBufferSource || !this.context?.createGain) throw Error('Audio unavailable');
      for (const bus of this._buses.values()) {
        bus.input = this.context.createGain();
        bus.output = this.context.createGain();
      }
      for (const [name, bus] of this._buses) this._wire(name, bus);
      this.generation++;
      return this.context;
    } catch {
      this._release_context();
      this.supported = false;
      return null;
    }
  }
  unlock() {
    if (this.suspended || this.disposed) return Promise.resolve(false);
    const ctx = this._ensure();
    if (!ctx) return Promise.resolve(false);
    try {
      const result = ctx.resume?.();
      settle(result);
      return Promise.resolve(result).then(() => !this.disposed && ctx.state === 'running', () => false);
    } catch { return Promise.resolve(false); }
  }
  resume() {
    if (this.disposed) return;
    this.suspended = false;
    this._ensure();
    this.unlock();
    this.state_changed.emit('resumed');
  }
  suspend() {
    if (this.disposed || this.suspended) return;
    this.suspended = true;
    this._release_context();
    this.generation++;
    this.state_changed.emit('suspended');
  }
  _release_context() {
    for (const voice of [...this._voices]) voice.stop();
    for (const bus of this._buses.values()) {
      for (const effect of bus.nodes) effect.dispose();
      bus.nodes = [];
      disconnect(bus.input); disconnect(bus.output);
      bus.input = bus.output = null;
    }
    try { settle(this.context?.close?.()); } catch {}
    this.context = null;
    this._recent.clear();
  }
  _bus(name) {
    const bus = this._buses.get(name);
    if (!bus) throw RangeError('Unknown audio bus: ' + name);
    return bus;
  }
  create_bus(name, parent = 'Master') {
    if (typeof name !== 'string' || !name || name.length > 64 || this._buses.has(name) || this._buses.size >= 32)
      throw RangeError('Invalid audio bus');
    this._bus(parent);
    const bus = { parent, db: 0, mute: false, effects: [], nodes: [] };
    this._buses.set(name, bus);
    if (this.context) {
      bus.input = this.context.createGain(); bus.output = this.context.createGain();
      this._wire(name, bus);
    }
    return name;
  }
  has_bus(name) { return this._buses.has(name); }
  set_bus_volume_db(name, db) {
    const bus = this._bus(name);
    bus.db = number(db, -80, 12, 'Invalid bus volume');
    this._volume(bus);
  }
  set_bus_mute(name, mute) { const bus = this._bus(name); bus.mute = !!mute; this._volume(bus); }
  get_bus_volume_db(name) { return this._bus(name).db; }
  is_bus_muted(name) { return this._bus(name).mute; }
  _volume(bus) { if (bus.output) bus.output.gain.value = bus.mute ? 0 : 10 ** (bus.db / 20); }
  add_bus_effect(name, effect) {
    const bus = this._bus(name);
    if (![AudioEffectFilter, AudioEffectCompressor, AudioEffectDelay].some((type) => effect instanceof type))
      throw TypeError('Expected a supported audio effect');
    if (bus.effects.length >= 8) throw RangeError('Too many bus effects');
    bus.effects.push(effect);
    if (this.context) this._wire(name, bus);
  }
  clear_bus_effects(name) {
    const bus = this._bus(name); bus.effects = [];
    if (this.context) this._wire(name, bus);
  }
  _wire(name, bus) {
    disconnect(bus.input); disconnect(bus.output);
    for (const effect of bus.nodes) effect.dispose();
    bus.nodes = [];
    let tail = bus.input;
    for (const effect of bus.effects) {
      try {
        const graph = effect.build(this.context);
        tail.connect(graph.input); tail = graph.output; bus.nodes.push(graph);
      } catch {}
    }
    tail.connect(bus.output);
    bus.output.connect(name === 'Master' ? this.context.destination : this._bus(bus.parent).input);
    this._volume(bus);
  }
  decode(bytes) {
    const ctx = this._ensure();
    if (!ctx?.decodeAudioData) return Promise.resolve(null);
    if (!(bytes instanceof ArrayBuffer) || !bytes.byteLength || bytes.byteLength > 16 * 1024 * 1024)
      return Promise.reject(RangeError('Expected bounded audio bytes'));
    const generation = this.generation;
    return new Promise((resolve, reject) => {
      const done = (buffer) => {
        if (this.disposed || generation !== this.generation) return resolve(null);
        if (!buffer || !Number.isFinite(buffer.duration) || buffer.duration <= 0 || buffer.duration > 600 ||
            buffer.numberOfChannels > 8 || buffer.length * buffer.numberOfChannels > 16 * 1024 * 1024)
          return reject(RangeError('Decoded audio exceeds the resource budget'));
        resolve(buffer);
      };
      try { ctx.decodeAudioData(bytes.slice(0), done, reject)?.then?.(done, reject); } catch (error) { reject(error); }
    });
  }
  play_buffer(buffer, { bus = 'Master', volume_db = 0, pitch_scale = 1, when = this.current_time,
    offset = 0, loop = false, priority = 0, pan = 0, gain = 1, rate_key = null, onended = null } = {}) {
    this._bus(bus);
    number(volume_db, -80, 12, 'Invalid voice volume'); number(pitch_scale, 0.125, 8, 'Invalid pitch');
    number(when, 0, 1e12, 'Invalid start time'); number(offset, 0, 600, 'Invalid offset');
    number(priority, -10000, 10000, 'Invalid priority'); number(pan, -1, 1, 'Invalid pan'); number(gain, 0, 1, 'Invalid gain');
    if (this.suspended || this.disposed || !buffer) return null;
    const ctx = this._ensure();
    if (!ctx || ctx.state !== 'running') return null;
    const now = this.current_time;
    if (rate_key && now - (this._recent.get(rate_key) ?? -Infinity) < this.min_interval) return null;
    if (this._voices.size >= this.max_voices) {
      const victim = [...this._voices].sort((a, b) => a.priority - b.priority || a.when - b.when)[0];
      if (victim.priority > priority) return null;
      victim.stop();
    }
    let source, level, panner;
    try {
      source = ctx.createBufferSource(); level = ctx.createGain();
      source.buffer = buffer; source.loop = !!loop; source.playbackRate.value = pitch_scale;
      level.gain.value = 10 ** (volume_db / 20) * gain;
      source.connect(level);
      if (ctx.createStereoPanner) {
        panner = ctx.createStereoPanner(); panner.pan.value = clamp(pan, -1, 1);
        level.connect(panner); panner.connect(this._bus(bus).input);
      } else if (ctx.createPanner) {
        panner = ctx.createPanner(); panner.panningModel = 'equalpower';
        panner.setPosition?.(pan, 0, 1 - Math.abs(pan));
        level.connect(panner); panner.connect(this._bus(bus).input);
      } else level.connect(this._bus(bus).input);
      let active = true;
      const voice = {
        source, priority, when: Math.max(now, when),
        get active() { return active; },
        set_spatial: (nextPan, nextGain, db = volume_db) => {
          if (!active) return;
          level.gain.value = 10 ** (clamp(db, -80, 12) / 20) * clamp(nextGain, 0, 1);
          if (panner?.pan) panner.pan.value = clamp(nextPan, -1, 1);
          else panner?.setPosition?.(clamp(nextPan, -1, 1), 0, 1 - Math.abs(clamp(nextPan, -1, 1)));
        },
        stop: () => {
          if (!active) return;
          active = false; source.onended = null;
          try { source.stop(); } catch {}
          disconnect(source); disconnect(level); disconnect(panner); this._voices.delete(voice);
        },
      };
      source.onended = () => { if (!active) return; voice.stop(); onended?.(); };
      this._voices.add(voice);
      try { source.start(voice.when, loop ? offset % buffer.duration : Math.min(offset, buffer.duration)); }
      catch (error) { voice.stop(); throw error; }
      if (rate_key) {
        this._recent.delete(rate_key); this._recent.set(rate_key, now);
        if (this._recent.size > 256) this._recent.delete(this._recent.keys().next().value);
      }
      return voice;
    } catch { disconnect(source); disconnect(level); disconnect(panner); return null; }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const remove of this._hooks.splice(0)) { try { remove(); } catch {} }
    this._release_context();
    this.state_changed.clear(); this._buses.clear(); this.host = null;
  }
}
module.exports = { AudioMixer, AudioEffectFilter, AudioEffectCompressor, AudioEffectDelay };
