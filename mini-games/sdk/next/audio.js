'use strict';
const { Node } = require('./tree');
const { Node2D } = require('./canvas');
const { Vector2, clamp } = require('./math');
const { Signal } = require('./signals');
const { AudioMixer } = require('./sound');

function localAudioPath(path) {
  return typeof path === 'string' && /^assets\/(?:[a-z0-9][a-z0-9._-]*\/)*[a-z0-9][a-z0-9._-]*\.(wav|mp3)$/.test(path);
}
function finite(value, min, max, name) {
  if (!Number.isFinite(value) || value < min || value > max) throw RangeError('Invalid ' + name);
  return value;
}
class ToneSequence {
  constructor(notes) {
    if (!Array.isArray(notes) || notes.length > 128) throw RangeError('Expected at most 128 tones');
    this.notes = notes.map(([at, hz]) => {
      finite(at, 0, Number.MAX_VALUE, 'tone time'); finite(hz, 40, 10000, 'tone pitch');
      return { at, hz };
    }).sort((a, b) => a.at - b.at);
  }
  get_length() { return (this.notes.at(-1)?.at ?? 0) + 0.1; }
}
class AudioSample {
  constructor(buffer = null) { this.buffer = buffer; this.disposed = false; }
  static async load(loader, path, mixer) {
    if (!localAudioPath(path)) throw TypeError('Expected a local WAV or MP3 path');
    const bytes = await loader.load_bytes(path);
    return new AudioSample(await mixer.decode(bytes));
  }
  static from_pcm(mixer, channels, sample_rate = 22050) {
    finite(sample_rate, 8000, 96000, 'sample rate');
    if (!Array.isArray(channels) || channels.length < 1 || channels.length > 8 ||
        !channels.every((c) => c instanceof Float32Array && c.length === channels[0].length) ||
        !channels[0].length || channels[0].length * channels.length > 16 * 1024 * 1024 ||
        channels[0].length / sample_rate > 600) throw RangeError('Invalid PCM channels');
    for (const channel of channels) for (const sample of channel)
      if (!Number.isFinite(sample) || Math.abs(sample) > 1) throw RangeError('PCM sample exceeds [-1, 1]');
    const context = mixer._ensure();
    if (!context?.createBuffer) return new AudioSample();
    const buffer = context.createBuffer(channels.length, channels[0].length, sample_rate);
    channels.forEach((data, index) => buffer.getChannelData(index).set(data));
    return new AudioSample(buffer);
  }
  get_length() { return this.buffer?.duration ?? 0; }
  dispose() { this.disposed = true; this.buffer = null; }
}
class AudioMusic {
  constructor(loader, chunks, { loop = false } = {}) {
    if (!loader?.load_bytes || !Array.isArray(chunks) || !chunks.length || chunks.length > 96)
      throw TypeError('Expected a local loader and 1–96 audio chunks');
    this.loader = loader;
    this.chunks = chunks.map(({ path, duration }) => {
      if (!localAudioPath(path)) throw TypeError('Expected a local audio chunk');
      return { path, duration: finite(duration, 0.01, 600, 'chunk duration') };
    });
    this.loop = !!loop;
    this.disposed = false;
    this._cache = new Map();
    this._revision = 0;
  }
  get_length() { return this.chunks.reduce((sum, chunk) => sum + chunk.duration, 0); }
  locate(seconds) {
    finite(seconds, 0, 1e12, 'music position');
    const length = this.get_length();
    let offset = this.loop ? seconds % length : Math.min(seconds, length);
    for (let index = 0; index < this.chunks.length; index++) {
      if (offset < this.chunks[index].duration) return { index, offset };
      offset -= this.chunks[index].duration;
    }
    return { index: this.chunks.length, offset: 0 };
  }
  load_chunk(index, mixer) {
    if (this.disposed) return Promise.resolve(null);
    const chunk = this.chunks[index];
    if (!chunk) return Promise.resolve(null);
    const cached = this._cache.get(index);
    if (cached?.mixer === mixer && cached.generation === mixer.generation) return cached.promise;
    const revision = this._revision, loader = this.loader;
    const promise = Promise.resolve().then(() => loader.load_bytes(chunk.path)).then((bytes) => revision === this._revision && !this.disposed ? mixer.decode(bytes) : null)
      .then((buffer) => {
        if (revision !== this._revision || this.disposed) return null;
        if (buffer && Math.abs(buffer.duration - chunk.duration) > 0.015)
          throw RangeError('Audio chunk duration does not match decoded data');
        return buffer;
      });
    this._cache.delete(index);
    this._cache.set(index, { mixer, generation: mixer.generation, promise });
    while (this._cache.size > 2) this._cache.delete(this._cache.keys().next().value);
    promise.catch(() => { if (this._cache.get(index)?.promise === promise) this._cache.delete(index); });
    return promise;
  }
  release_cache() { this._revision++; this._cache.clear(); }
  dispose() { this.disposed = true; this.release_cache(); this.loader = null; }
}
const treeMixers = new WeakMap();
function defaultMixer(player) {
  const tree = player.get_tree();
  if (!tree) return null;
  let mixer = treeMixers.get(tree);
  if (!mixer || mixer.disposed) {
    mixer = new AudioMixer(); treeMixers.set(tree, mixer);
    tree.root.tree_exiting.once(() => { mixer.dispose(); treeMixers.delete(tree); });
  }
  return mixer;
}
function initialize(player, mixer) {
  player.mixer = mixer;
  player.stream = null;
  player.pitch_scale = 1;
  player.volume_db = 0;
  player.bus = 'Master';
  player.priority = 0;
  player.max_polyphony = 1;
  player.loop = false;
  player.audio_channel = 'effects';
  player.finished = new Signal();
  player.failed = new Signal();
  player._paused = false;
  player._playing = false;
  player._at = 0;
  player._next = 0;
  player._voices = [];
  player._token = 0;
  player._generation = -1;
  player._started = false;
}
const playback = {
  play(from_position = 0) {
    if (this._freed) throw Error('Cannot play a freed audio player');
    if (!(this.stream instanceof ToneSequence || this.stream instanceof AudioSample || this.stream instanceof AudioMusic))
      throw TypeError('Expected ToneSequence, AudioSample or AudioMusic');
    if (this.stream instanceof ToneSequence) from_position = Math.max(0, from_position);
    else {
      finite(from_position, 0, 1e12, 'playback position');
      finite(this.pitch_scale, 0.125, 8, 'pitch scale');
    }
    finite(this.max_polyphony, 1, 128, 'polyphony');
    this._token++;
    if (!(this.stream instanceof AudioSample)) this._stopVoices();
    this._voices = this._voices.filter((voice) => voice.active);
    while (this._voices.length >= this.max_polyphony) this._voices.shift().stop();
    this._at = from_position; this._next = 0; this._playing = true; this._started = false;
    this._musicPending = false;
    if (this.stream instanceof ToneSequence) {
      while (this._next < this.stream.notes.length && this.stream.notes[this._next].at < this._at) this._next++;
      if (this._tree) this._internal_process(0);
    } else {
      this.mixer ||= defaultMixer(this);
      this._generation = this.mixer?.generation ?? -1;
      this._lastTime = this.mixer?.current_time ?? 0;
      this._schedule();
    }
  },
  seek(seconds) { if (this.playing) { this._stopVoices(); this.play(seconds); } },
  stop() {
    this._token++; this._playing = false; this._at = 0; this._next = 0; this._started = false;
    this._musicPending = false; this._stopVoices();
  },
  get_playback_position() {
    const length = this.stream?.get_length() ?? 0;
    return length && (this.loop || this.stream?.loop) ? this._at % length : this._at;
  },
  _stopVoices() { for (const voice of this._voices.splice(0)) voice.stop(); },
  _spatial() { return { pan: 0, gain: 1 }; },
  _enabled() {
    const channel = this.stream instanceof AudioMusic ? 'music' : this.audio_channel;
    return this.game?.audio?.[channel] !== false;
  },
  _voice(buffer, when, offset, rate = false) {
    const spatial = this._spatial();
    return this.mixer?.play_buffer(buffer, {
      bus: this.bus, volume_db: this.volume_db, priority: this.priority, pitch_scale: this.pitch_scale,
      when, offset, loop: this.loop && this.stream instanceof AudioSample,
      rate_key: rate ? this : null, pan: spatial.pan, gain: this._enabled() ? spatial.gain : 0,
    });
  },
  _schedule() {
    if (!this._playing || this._paused || !this.mixer || this.mixer.suspended || this.mixer.disposed) return;
    if (this.stream instanceof AudioSample && !this._started) {
      if (this.stream.disposed) return this._complete();
      const length = this.stream.get_length();
      if (length && !this.loop && this._at >= length) return this._complete();
      const voice = this._voice(this.stream.buffer, this.mixer.current_time, length ? this._at % length : 0, true);
      if (voice) { this._voices.push(voice); this._started = true; }
    } else if (this.stream instanceof AudioMusic) this._pumpMusic();
  },
  _pumpMusic() {
    if (this._musicPending || this._voices.filter((v) => v.active).length >= 2 || this.stream.disposed ||
        !this.mixer.supported || this.mixer.context?.state !== 'running') return;
    const stream = this.stream;
    if (!this._started) {
      const location = stream.locate(this._at);
      this._chunk = location.index; this._chunkOffset = location.offset;
      this._chunkWhen = this.mixer.current_time; this._started = true;
    }
    if (this._chunk >= stream.chunks.length) {
      if (!stream.loop) return;
      this._chunk = 0;
    }
    const token = this._token, generation = this.mixer.generation, index = this._chunk;
    this._musicPending = true;
    stream.load_chunk(index, this.mixer).then((buffer) => {
      if (token !== this._token || generation !== this.mixer.generation || !this._playing || this._paused) return;
      this._musicPending = false;
      if (!buffer) return;
      const late = Math.max(0, this.mixer.current_time - this._chunkWhen) * this.pitch_scale;
      const offset = this._chunkOffset + late;
      if (offset < buffer.duration) {
        const voice = this._voice(buffer, Math.max(this.mixer.current_time, this._chunkWhen), offset);
        if (voice) this._voices.push(voice);
        else return;
      }
      this._chunkWhen += (stream.chunks[index].duration - this._chunkOffset) / this.pitch_scale;
      this._chunkOffset = 0; this._chunk++;
      this._pumpMusic();
    }).catch((error) => {
      if (token !== this._token) return;
      this.stop(); this.failed.emit(error);
    });
  },
  _complete() {
    if (!this._playing) return;
    this.stop(); this.finished.emit();
  },
  _internal_process(delta) {
    if (!this._playing || this._paused) return;
    if (!this.stream || this.stream.disposed || this.mixer?.disposed) return this.stop();
    if (this.stream instanceof ToneSequence) {
      this._at += delta;
      while (this._next < this.stream.notes.length && this.stream.notes[this._next].at <= this._at) {
        const { hz } = this.stream.notes[this._next++];
        this.game?.tone?.(clamp(hz * this.pitch_scale, 40, 10000));
      }
      if (this._at >= this.stream.get_length()) this._complete();
      return;
    }
    this.mixer ||= defaultMixer(this);
    if (this.mixer?.suspended) return;
    if (this.mixer && this._generation !== this.mixer.generation) {
      this._token++; this._stopVoices(); this._started = this._musicPending = false;
      this._generation = this.mixer.generation; this._lastTime = this.mixer.current_time;
    }
    const running = this.mixer?.context?.state === 'running', now = this.mixer?.current_time ?? 0;
    this._at += (running ? Math.max(0, now - (this._lastTime ?? now)) : delta) * this.pitch_scale;
    this._lastTime = now;
    this._voices = this._voices.filter((voice) => voice.active);
    for (const voice of this._voices) { const spatial = this._spatial(); voice.set_spatial(spatial.pan, this._enabled() ? spatial.gain : 0, this.volume_db); }
    const length = this.stream.get_length();
    if (!this.loop && !this.stream.loop && (length === 0 || this._at >= length)) return this._complete();
    this._schedule();
  },
  _internal_exit() { this.stop(); },
  free() { this.stop(); Node.prototype.free.call(this); },
  dispose() { this.free(); },
};
function install(type) {
  Object.assign(type.prototype, playback);
  Object.defineProperties(type.prototype, {
    playing: { get() { return this._playing; }, set(value) { if (value) this.play(); else this.stop(); } },
    stream_paused: {
      get() { return this._paused; },
      set(value) {
        if (this._paused === !!value) return;
        this._paused = !!value; this._token++; this._stopVoices();
        this._started = this._musicPending = false;
        this._lastTime = this.mixer?.current_time ?? 0;
      },
    },
  });
}
class AudioStreamPlayer extends Node { constructor(mixer = null) { super(); initialize(this, mixer); } }
class AudioStreamPlayer2D extends Node2D {
  constructor(mixer = null) {
    super(); initialize(this, mixer);
    this.listener_position = new Vector2(); this.max_distance = 1000; this.attenuation = 1; this.pan_range = 360;
  }
}
install(AudioStreamPlayer); install(AudioStreamPlayer2D);
AudioStreamPlayer2D.prototype._spatial = function () {
  const position = this.global_position ?? this.position, listener = this.listener_position;
  const distance = position.distance_to(listener), max = Math.max(0.001, this.max_distance);
  return { pan: clamp((position.x - listener.x) / Math.max(0.001, this.pan_range), -1, 1),
    gain: distance >= max ? 0 : (1 - distance / max) ** Math.max(0.001, this.attenuation) };
};
class BeatClock {
  constructor({ bpm = 120, beats_per_bar = 4 } = {}) {
    this.bpm = finite(bpm, 20, 400, 'tempo');
    this.beats_per_bar = finite(beats_per_bar, 1, 32, 'beats per bar');
    this.beat = new Signal(); this.running = false; this.seconds = 0; this._next = 0; this._revision = 0;
  }
  get bpm() { return this._bpm; }
  set bpm(value) {
    this._bpm = finite(value, 20, 400, 'tempo');
    if (this.seconds !== undefined) this.seek(this.seconds);
  }
  get beats_per_bar() { return this._beats; }
  set beats_per_bar(value) {
    if (!Number.isInteger(value)) throw RangeError('Expected whole beats per bar');
    this._beats = finite(value, 1, 32, 'beats per bar');
  }
  start(seconds = 0) { this.seek(seconds); this.running = true; }
  stop() { this.running = false; }
  seek(seconds) { this._revision++; this.seconds = finite(seconds, 0, 1e12, 'beat position'); this._next = Math.ceil(seconds * this.bpm / 60 - 1e-9); }
  time_at_beat(index) { return index * 60 / this.bpm; }
  get_phase() { return this.seconds * this.bpm / 60 % 1; }
  quantize(seconds, subdivision = 1) {
    finite(subdivision, 1, 64, 'subdivision');
    return Math.round(seconds * this.bpm / 60 * subdivision) / subdivision * 60 / this.bpm;
  }
  advance(delta) {
    finite(delta, 0, 600, 'beat step');
    if (!this.running) return;
    this.seconds += delta;
    const end = Math.floor(this.seconds * this.bpm / 60 + 1e-9), last = Math.max(this._next, end - 255);
    this._next = last;
    const revision = this._revision;
    while (this._next <= end && this.running && revision === this._revision) {
      const index = this._next++;
      this.beat.emit(index, this.time_at_beat(index), Math.floor(index / this.beats_per_bar));
    }
  }
  dispose() { this.stop(); this.beat.clear(); }
}
module.exports = { ToneSequence, AudioStreamPlayer, AudioStreamPlayer2D, AudioSample, AudioMusic, BeatClock };
