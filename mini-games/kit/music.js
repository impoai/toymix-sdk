'use strict';
const { compose } = require('./tracks');
const synth = require('./synth');
const wallTime = () => (typeof performance === 'undefined' ? Date.now() : performance.now()) / 1000;
function soundtrack(wx, id = wx.getLaunchOptionsSync?.()?.query?.game) {
  const song = compose(id);
  const voices = new Set();
  const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
  let render = synth.arrange(song),
    preparing = false,
    intro,
    leadIn,
    pcm,
    context,
    buffer,
    backing,
    playing = false,
    disposed = false,
    stale = false,
    heard = null;
  let position = 0,
    origin = 0,
    clock = wallTime,
    lastTone = -Infinity;
  const options = { music: true, effects: true };
  try {
    const saved = wx.getStorageSync?.('audio-v1');
    for (const key of Object.keys(options)) if (typeof saved?.[key] === 'boolean') options[key] = saved[key];
  } catch {}
  function time() {
    return playing ? position + Math.max(0, clock() - origin) : position;
  }
  function unlock() {
    if (disposed || (!options.music && !options.effects)) return;
    fresh();
    try {
      context ||= wx.createWebAudioContext();
      if (context.state === 'suspended' || context.state === 'interrupted')
        context.resume()?.catch?.(() => {});
    } catch {}
  }
  function silence() {
    for (const source of [leadIn, backing]) {
      if (!source) continue;
      try {
        source.stop();
      } catch {}
      source.disconnect();
    }
    leadIn = backing = null;
  }
  function makeBuffer(data) {
    const b = context.createBuffer(1, data.length, synth.rate);
    b.getChannelData(0).set(data);
    return b;
  }
  function start(b, offset, delay, loop) {
    const source = context.createBufferSource();
    source.buffer = b;
    source.loop = loop;
    source.connect(context.destination);
    source.start(context.currentTime + delay, offset % b.duration);
    return source;
  }
  function accompany() {
    if (!playing || !context || !options.music || backing || disposed) return;
    try {
      if (!buffer && pcm) {
        buffer = makeBuffer(pcm);
        pcm = intro = null;
      }
      const now = time();
      if (buffer) {
        const offset = Math.max(now, leadIn?.buffer.duration || 0);
        if (song.loop || offset < buffer.duration) backing = start(buffer, offset, offset - now, song.loop);
      } else if (intro && !leadIn && now < intro.length / synth.rate) {
        const source = start(makeBuffer(intro), now, 0, false);
        leadIn = source;
        source.onended = () => {
          source.disconnect();
          if (leadIn === source) leadIn = null;
        };
      }
    } catch {
      silence();
    }
  }
  function prepare() {
    preparing = false;
    if (!render || disposed || !options.music) return;
    const until = wallTime() + 0.005;
    do {
      const part = render.next();
      if (part.done) {
        pcm = part.value;
        render = intro = null;
        accompany();
        return;
      }
      if (part.value) {
        intro = part.value;
        accompany();
      }
    } while (!frame || wallTime() < until);
    warm();
  }
  function warm() {
    if (!render || preparing || !options.music || disposed || !frame) return;
    preparing = true;
    frame(prepare);
  }
  function rebase() {
    clock = context?.state === 'running' ? () => context.currentTime : wallTime;
    origin = clock();
    heard = null;
  }
  function play() {
    if (disposed || playing) return;
    unlock();
    if (context && !frame) prepare();
    playing = true;
    rebase();
    accompany();
    warm();
  }
  function renew() {
    const keep = playing;
    if (keep) position = time();
    silence();
    quiet();
    const old = context;
    context = null;
    heard = null;
    try {
      old?.close()?.catch?.(() => {});
    } catch {}
    if (!keep) return;
    unlock();
    rebase();
    accompany();
  }
  function fresh() {
    if (!stale) return;
    stale = false;
    if (context) renew();
  }
  function check() {
    if (disposed || !context || !playing || !options.music) return;
    const at = wallTime(),
      now = context.currentTime;
    if (context.state === 'running' && (!heard || now > heard.time)) {
      heard = { at, time: now };
      return;
    }
    if (context.state !== 'running')
      try {
        context.resume()?.catch?.(() => {});
      } catch {}
    if (!heard) heard = { at, time: now };
    else if (at - heard.at >= 1) renew();
  }
  function quiet() {
    for (const v of [...voices]) {
      try {
        v.src.stop();
      } catch {}
      v.release();
    }
  }
  function pause() {
    position = time();
    playing = false;
    heard = null;
    silence();
    quiet();
  }
  function reset() {
    pause();
    position = 0;
    lastTone = -Infinity;
  }
  function dispose() {
    if (disposed) return;
    reset();
    disposed = true;
    buffer = render = pcm = intro = null;
    try {
      context?.close()?.catch?.(() => {});
    } catch {}
    context = null;
  }
  function set(channel, enabled) {
    if (disposed || !Object.hasOwn(options, channel) || options[channel] === enabled) return;
    options[channel] = enabled;
    try {
      wx.setStorageSync?.('audio-v1', { ...options });
    } catch {}
    if (channel === 'music') {
      if (!enabled) silence();
      else {
        warm();
        if (playing) {
          unlock();
          if (context && !frame) prepare();
          accompany();
        }
      }
    } else if (!enabled) quiet();
  }
  function tone(hz) {
    if (!options.effects || disposed || !Number.isFinite(hz) || voices.size >= 6) return;
    const at = wallTime();
    if (at - lastTone < 0.046) return;
    lastTone = at;
    unlock();
    if (!context) return;
    try {
      const src = context.createOscillator(),
        gain = context.createGain(),
        now = context.currentTime;
      const v = {
        src,
        release() {
          if (!voices.delete(v)) return;
          src.onended = null;
          src.disconnect();
          gain.disconnect();
        },
      };
      src.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.108, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
      src.connect(gain);
      gain.connect(context.destination);
      src.onended = v.release;
      voices.add(v);
      try {
        src.start(now);
        src.stop(now + 0.16);
      } catch {
        v.release();
      }
    } catch {}
  }
  wx.onHide?.(() => {
    stale = true;
    heard = null;
  });
  wx.onShow?.(fresh);
  wx.onTouchEnd?.(check);
  warm();
  return {
    song,
    unlock,
    play,
    pause,
    reset,
    dispose,
    time,
    tone,
    set,
    get music() {
      return options.music;
    },
    get effects() {
      return options.effects;
    },
    get playing() {
      return playing;
    },
  };
}
module.exports = soundtrack;
