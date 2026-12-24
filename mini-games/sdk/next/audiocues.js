'use strict';
const { AudioMixer } = require('./sound');

function bounded(value, low, high, label) {
  if (!Number.isFinite(value) || value < low || value > high) throw RangeError('Invalid cue ' + label);
  return value;
}
function envelope(source = {}) {
  if (!source || typeof source !== 'object' || Array.isArray(source) ||
      Object.keys(source).some((key) => !['attack', 'floor', 'tail'].includes(key))) throw TypeError('Invalid cue envelope');
  return {
    attack: bounded(source.attack ?? 0.007, 0, 1, 'attack'),
    floor: bounded(source.floor ?? 0.0001, 0.000001, 1, 'floor'),
    tail: bounded(source.tail ?? 0.01, 0, 1, 'tail'),
  };
}
function cuesFrom(source, cooldown) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw TypeError('Expected named cues');
  const entries = Object.entries(source);
  if (!entries.length || entries.length > 128) throw RangeError('Expected 1..128 cues');
  const cues = new Map(); let total = 0;
  for (const [name, value] of entries) {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name) || ['constructor', 'prototype', '__proto__'].includes(name))
      throw TypeError('Invalid cue name');
    const spec = Array.isArray(value) ? { notes: value } : value;
    if (!spec || typeof spec !== 'object' || Object.keys(spec).some((key) => !['notes', 'cooldown', 'envelope'].includes(key)))
      throw TypeError('Invalid cue definition');
    if (!Array.isArray(spec.notes) || !spec.notes.length || spec.notes.length > 32 || (total += spec.notes.length) > 2048)
      throw RangeError('Expected 1..32 notes per cue and at most 2048 notes');
    const shape = envelope(spec.envelope), notes = [];
    for (const note of spec.notes) {
      if (!Array.isArray(note) || note.length < 3 || note.length > 6) throw TypeError('Expected a cue note tuple');
      const [from, to, duration, delay = 0, gain = 0.04, wave = 'sine'] = note;
      bounded(from, 20, 20000, 'start frequency'); bounded(to, 20, 20000, 'end frequency');
      bounded(duration, 0.001, 10, 'duration'); bounded(delay, 0, 10, 'delay'); bounded(gain, shape.floor, 1, 'gain');
      if (shape.attack > duration) throw RangeError('Cue attack exceeds note duration');
      if (!['sine', 'triangle', 'square', 'sawtooth'].includes(wave)) throw TypeError('Invalid cue waveform');
      notes.push({ from, to, duration, delay, gain, wave });
    }
    cues.set(name, { notes, envelope: shape, cooldown: bounded(spec.cooldown ?? cooldown, 0, 60, 'cooldown') });
  }
  return cues;
}
function transport(host, owns) {
  if (typeof host?.createWebAudioContext !== 'function') return null;
  return { createWebAudioContext() {
    const context = host.createWebAudioContext();
    if (!context || owns) return context;
    return new Proxy(context, { get(target, key) {
      if (key === 'close') return () => Promise.resolve();
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    } });
  } };
}
function disconnect(node) { try { node?.disconnect(); } catch {} }
class AudioCueBank {
  constructor(host, cues, { cooldown = 0, max_voices = 24, enabled = () => true, owns_context = false } = {}) {
    bounded(cooldown, 0, 60, 'cooldown');
    if (!Number.isInteger(max_voices) || max_voices < 1 || max_voices > 128) throw RangeError('Expected 1..128 cue voices');
    if (typeof enabled !== 'function' || typeof owns_context !== 'boolean') throw TypeError('Invalid cue options');
    this._cues = cuesFrom(cues, cooldown);
    this._limit = max_voices; this._enabled = enabled;
    this._mixer = new AudioMixer(transport(host, owns_context));
    this._context = null; this._voices = new Set(); this._heard = new Map();
    this._muted = false; this._paused = false; this._disposed = false; this._epoch = 0;
  }
  get supported() { return this._mixer.supported && (!this._context || typeof this._context.createOscillator === 'function'); }
  get active_voices() { return this._voices.size; }
  get muted() { return this._muted; }
  get paused() { return this._paused; }
  get disposed() { return this._disposed; }
  has(name) { return this._cues.has(name); }
  _allowed() {
    let enabled = false;
    try { enabled = this._enabled() === true; } catch {}
    if (this._disposed || this._paused || this._muted || !enabled) { this.stop(); return false; }
    return true;
  }
  touch() {
    if (!this._allowed()) return Promise.resolve(false);
    const ready = this._mixer.unlock(), context = this._mixer.context;
    if (context !== this._context) { this.stop(); this._context = context; }
    const epoch = this._epoch;
    return ready.then((running) => running && this.supported && epoch === this._epoch && this._allowed()).catch(() => false);
  }
  play(name) {
    if (!this._allowed()) return false;
    const cue = this._cues.get(name), context = this._context;
    if (!cue || !context || context.state !== 'running' || !this.supported) return false;
    const now = context.currentTime;
    if (!Number.isFinite(now) || now < 0) return false;
    for (const voice of [...this._voices]) if (voice.end <= now) voice.release();
    if (now - (this._heard.get(name) ?? -Infinity) < cue.cooldown || this._voices.size + cue.notes.length > this._limit)
      return false;
    const created = [];
    for (const note of cue.notes) {
      let oscillator, gain, voice;
      try {
        oscillator = context.createOscillator(); gain = context.createGain();
        const when = now + note.delay, shape = cue.envelope, end = when + note.duration + shape.tail;
        let active = true;
        voice = { end, release: () => {
          if (!active) return;
          active = false; oscillator.onended = null;
          try { oscillator.stop(); } catch {}
          disconnect(oscillator); disconnect(gain); this._voices.delete(voice);
        } };
        this._voices.add(voice); created.push(voice);
        oscillator.onended = voice.release;
        oscillator.type = note.wave;
        oscillator.frequency.setValueAtTime(note.from, when);
        oscillator.frequency.exponentialRampToValueAtTime(note.to, when + note.duration);
        gain.gain.setValueAtTime(shape.floor, when);
        gain.gain.exponentialRampToValueAtTime(note.gain, when + shape.attack);
        gain.gain.exponentialRampToValueAtTime(shape.floor, when + note.duration);
        oscillator.connect(gain); gain.connect(context.destination);
        oscillator.start(when); oscillator.stop(end);
      } catch {
        if (!voice) { try { oscillator?.stop(); } catch {} disconnect(oscillator); disconnect(gain); }
        for (const partial of created) partial.release();
        return false;
      }
    }
    this._heard.set(name, now);
    return true;
  }
  set_muted(value) {
    this._muted = !!value;
    if (this._muted) this.stop();
  }
  stop() {
    this._epoch++;
    for (const voice of [...this._voices]) voice.release();
    this._heard.clear();
  }
  pause() { this._paused = true; this.stop(); }
  resume() {
    if (this._disposed) return Promise.resolve(false);
    this._paused = false;
    return this.touch();
  }
  dispose() {
    if (this._disposed) return;
    this._disposed = true; this.stop(); this._mixer.dispose();
    this._context = null; this._cues.clear(); this._enabled = () => false;
  }
}
module.exports = { AudioCueBank };
