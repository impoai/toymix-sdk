export function startNextPreview({
  game, language, canvas, events, info, audio, active, finish, guarded, requestFrame, factories, observeRound,
  cancelFrame, onSuspend, initiallySuspended = false, now = () => performance.now(),
}) {
  const [title, hint] = game.copy[language];
  const cache = new Map();
  const pointers = new Map(), keys = new Map(), storage = new Map(Object.entries(game.storage || {}));
  const requests = new Map(), reasons = new Set();
  if (initiallySuspended) reasons.add('parent');
  if (document.hidden) reasons.add('hidden');
  let hasScreen = false, pendingReads = 0, disposed = false, suspended = false, ready = false, bootstrap = initiallySuspended, hiddenDelivered = false;
  let nextFrame = 0, pendingFrame = null, pausedAt = null, excluded = 0, frameTime = 0, resized = false, inputAfter = -Infinity;
  let pendingFinish;
  const audioContexts = new Map();
  const alive = () => !disposed && active();
  const playable = () => alive() && reasons.size === 0;
  const subscriptions = new Map();
  function eventSlot(type) {
    if (subscriptions.has(type)) return subscriptions.get(type);
    const slot = { handlers: new Map(), injected: events[type] };
    const dispatch = (...args) => {
      if (!alive()) return;
      const injected = slot.injected, batch = [...slot.handlers];
      if (typeof injected === 'function') guarded(injected, ...args);
      for (const [callback, entry] of batch) {
        if (!alive()) break;
        if (callback !== injected && slot.handlers.get(callback) === entry) guarded(callback, ...args);
      }
    };
    Object.defineProperty(events, type, { configurable: true, enumerable: true, get: () => dispatch, set: (callback) => { slot.injected = alive() ? callback : null; } });
    subscriptions.set(type, slot);
    return slot;
  }
  function on(type, callback) {
    if (typeof callback !== 'function') throw TypeError('Expected an event listener');
    if (!alive()) return () => {};
    const slot = eventSlot(type);
    if (slot.handlers.has(callback)) return slot.handlers.get(callback).remove;
    const entry = { remove() { if (slot.handlers.get(callback) === entry) slot.handlers.delete(callback); } };
    slot.handlers.set(callback, entry);
    return entry.remove;
  }
  function off(type, callback) {
    const slot = subscriptions.get(type);
    if (callback === undefined) slot?.handlers.clear();
    else slot?.handlers.delete(callback);
  }
  const clock = new Proxy(globalThis.performance ?? {}, {
    get(target, key) {
      if (key === 'now') return () => Math.max(0, (pausedAt ?? now()) - excluded);
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  function silence(entry) {
    if (entry.context.state === 'closed') return;
    try { return Promise.resolve(entry.context.suspend()).catch(() => {}); } catch {}
  }
  function resumeAudio(entry) {
    if (!playable() || audioContexts.get(entry.context) !== entry) return Promise.resolve(silence(entry));
    entry.wanted = true;
    if (entry.resuming) return entry.resuming.promise;
    try {
      const pending = {};
      entry.resuming = pending;
      pending.promise = Promise.resolve(entry.context.resume()).then(() => {
        if (!playable() || audioContexts.get(entry.context) !== entry) return silence(entry);
      }).catch(() => {}).finally(() => { if (entry.resuming === pending) entry.resuming = null; });
      return pending.promise;
    } catch { entry.resuming = null; return Promise.resolve(); }
  }
  function previewAudio(create, options) {
    if (!alive()) return;
    let context;
    try { context = audio(create, options); } catch { return; }
    if (!context || typeof context !== 'object' || context.state === 'closed') return;
    if (!audioContexts.has(context)) {
      const entry = { context, wanted: false, resuming: null };
      entry.facade = new Proxy(context, {
        get(target, key) {
          if (key === 'resume') return () => resumeAudio(entry);
          if (key === 'close') return () => closeAudio(entry);
          const member = Reflect.get(target, key, target);
          return typeof member === 'function' ? member.bind(target) : member;
        },
        set: (target, key, value) => Reflect.set(target, key, value, target),
      });
      audioContexts.set(context, entry);
    }
    const entry = audioContexts.get(context);
    if (!playable()) silence(entry);
    return entry.facade;
  }
  function closeAudio(entry) {
    entry.resuming = null;
    entry.wanted = false;
    silence(entry);
    audioContexts.delete(entry.context);
    return entry.context.close();
  }
  function unlockAudio() {
    for (const entry of [...audioContexts.values()]) {
      if (entry.context.state === 'closed') audioContexts.delete(entry.context);
      else resumeAudio(entry);
    }
  }
  function unschedule() {
    const pending = pendingFrame;
    pendingFrame = null;
    if (pending) cancelFrame?.(pending.id);
  }
  function schedule() {
    if (!playable() || pendingFrame || !requests.size) return;
    const pending = {};
    pendingFrame = pending;
    pending.id = requestFrame((time) => {
      if (pendingFrame !== pending) return;
      pendingFrame = null;
      if (!playable()) return;
      frameTime = Math.max(frameTime, time - excluded);
      const batch = [...requests];
      for (const [id, callback] of batch) {
        if (!playable()) break;
        if (!requests.delete(id)) continue;
        guarded(callback, frameTime);
      }
      schedule();
    });
  }
  function frame(callback) {
    if (!alive() || typeof callback !== 'function') return 0;
    const id = ++nextFrame;
    requests.set(id, callback);
    schedule();
    return id;
  }
  function cancel(id) {
    requests.delete(id);
    if (!requests.size) unschedule();
  }
  function cancelKeys() {
    const held = [...keys.values()];
    keys.clear();
    for (const key of held) guarded(events.keyup, { ...key, repeat: false, timeStamp: clock.now() });
  }
  function reconcile() {
    if (!ready || !alive()) return;
    const next = reasons.size > 0;
    if (next === suspended) return;
    suspended = next;
    if (suspended) {
      pausedAt = now();
      unschedule();
      cancelPointers(); cancelKeys();
      for (const entry of audioContexts.values()) { entry.wanted ||= entry.context.state === 'running'; entry.resuming = null; silence(entry); }
      if (!bootstrap) { hiddenDelivered = true; guarded(events.hide); }
    } else {
      excluded += Math.max(0, now() - pausedAt);
      pausedAt = null;
      inputAfter = now();
      bootstrap = false;
      if (resized) { resized = false; guarded(events.resize, info()); }
      if (hiddenDelivered) { hiddenDelivered = false; guarded(events.show); }
      if (pendingFinish) {
        const { score, callback } = pendingFinish;
        complete(score, callback);
        return;
      }
      for (const entry of [...audioContexts.values()]) if (entry.wanted) resumeAudio(entry);
      schedule();
    }
  }
  function suspend(reason = 'parent') {
    if (!alive() || reasons.has(reason)) return;
    reasons.add(reason);
    reconcile();
    if (reason !== 'parent') onSuspend?.();
  }
  function resume(focus = false) {
    if (!alive() || document.hidden) return false;
    reasons.clear();
    reconcile();
    if (focus && alive()) canvas.focus({ preventScroll: true });
    return true;
  }
  const offscreen = (options = {}, width, height) => {
    if (!alive()) throw Error('Preview disposed');
    const size = typeof options === "string" ? { width, height } : options;
    const surface = document.createElement("canvas");
    surface.width = size.width ?? canvas.width;
    surface.height = size.height ?? canvas.height;
    return surface;
  };
  const wx = {
    createCanvas() {
      if (!alive()) throw Error('Preview disposed');
      if (hasScreen) return offscreen();
      hasScreen = true;
      const { windowWidth, windowHeight } = info();
      canvas.width = Math.max(1, Math.floor(windowWidth));
      canvas.height = Math.max(1, Math.floor(windowHeight));
      return canvas;
    },
    createImage() {
      if (!alive()) throw Error('Preview disposed');
      const image = new Image();
      Object.defineProperty(image, 'src', {
        get: () => image.getAttribute('src'),
        set: (value) => {
          const asset = game.assets[value];
          if (!asset || !asset.type.startsWith('image/')) throw Error('Unknown local image ' + value);
          image.setAttribute('src', 'data:' + asset.type + ';base64,' + asset.base64);
        },
      });
      return image;
    },
    readPackAsset(path) {
      if (pendingReads >= 2) return Promise.reject(Error('Too many concurrent pack reads'));
      pendingReads++;
      return Promise.resolve().then(() => {
        const asset = Object.hasOwn(game.assets, path) && game.assets[path];
        if (!alive() || !asset || asset.bytes > 128 * 1024 * 1024) throw Error('Unknown local resource ' + path);
        const text = atob(asset.base64), bytes = new Uint8Array(text.length);
        if (text.length !== asset.bytes) throw Error('Resource length mismatch');
        for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
        return bytes.buffer;
      }).finally(() => { pendingReads--; });
    },
    readPackJSON(path) {
      return Promise.resolve().then(() => {
        if (!alive() || !Object.hasOwn(game.json, path)) throw Error('Unknown local JSON ' + path);
        return JSON.parse(game.json[path]);
      });
    },
    createOffscreenCanvas: offscreen,
    getLaunchOptionsSync: () => ({ query: { game: game.id } }),
    getStorageSync: (key) => storage.has(String(key)) ? JSON.parse(storage.get(String(key))) : null,
    setStorageSync(key, value) {
      if (!alive()) return;
      const name = String(key), encoded = JSON.stringify(value);
      if (name.length > 128 || typeof encoded !== 'string' || encoded.length > 65536) throw Error('Storage value exceeds preview limit');
      if (!storage.has(name) && storage.size >= 64) throw Error('Preview storage is full');
      storage.set(name, encoded);
      const message = { kind: 'toymix:storage', id: game.id, key: name, value: encoded };
      if (typeof game.previewSession === 'string') message.token = game.previewSession;
      window.parent.postMessage(message, '*');
    },
    getExtConfigSync: () => ({
      sdkVersion: game.sdk,
      reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      title,
      hint,
      language,
      minPlayers: 1,
      maxPlayers: 1,
    }),
    getWindowInfo: info,
    getSystemInfoSync: info,
    setPreferredFramesPerSecond() {},
    vibrateShort() {},
    createWebAudioContext: (options) => previewAudio(true, options),
    invoke(action, data, callback) {
      if (action !== "finish" || !alive() || pendingFinish) return;
      const score = data?.score;
      const value = Number.isInteger(score) && score >= 0 && score <= 999999999 &&
        !Array.isArray(data) && Object.hasOwn(data, "score") && Object.keys(data).length === 1
          ? score
          : null;
      if (!playable()) pendingFinish = { score: value, callback };
      else complete(value, callback);
    },
  };
  for (const [name, type] of Object.entries({ KeyDown: 'keydown', KeyUp: 'keyup', TouchStart: 'pointerdown', TouchMove: 'pointermove', TouchEnd: 'pointerup', TouchCancel: 'pointercancel', WindowResize: 'resize', Hide: 'hide', Show: 'show', AudioInterruptionBegin: 'audioInterruptionBegin', AudioInterruptionEnd: 'audioInterruptionEnd' })) {
    wx['on' + name] = (callback) => on(type, callback);
    wx['off' + name] = (callback) => off(type, callback);
  }
  function complete(score, callback) {
    if (!alive()) return;
    dispose();
    finish(score);
    callback?.();
  }
  function cancelPointers() {
    for (const [identifier, point] of [...pointers]) {
      pointers.delete(identifier);
      guarded(events.pointercancel, { touches: [...pointers.values()], changedTouches: [point], timeStamp: clock.now() });
      if (canvas.hasPointerCapture(identifier)) canvas.releasePointerCapture(identifier);
    }
  }
  function pointerEvent(type, event) {
    if (!playable() || (Number.isFinite(event.timeStamp) && event.timeStamp < inputAfter)) return;
    const kind = type === 'lostpointercapture' ? 'pointercancel' : type;
    const identifier = event.pointerId;
    if (kind === 'pointerdown') {
      if (event.button !== 0 || pointers.has(identifier) || pointers.size >= 16) return;
      unlockAudio();
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(identifier);
    } else if (!pointers.has(identifier)) return;
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    const point = kind === 'pointercancel' ? pointers.get(identifier) : { identifier, x, y, pageX: x, pageY: y, clientX: x, clientY: y };
    if (kind === 'pointerup' || kind === 'pointercancel') pointers.delete(identifier);
    else pointers.set(identifier, point);
    guarded(events[kind], { touches: [...pointers.values()], changedTouches: [point], timeStamp: clock.now() });
    if (kind === 'pointerup' && canvas.hasPointerCapture(identifier)) canvas.releasePointerCapture(identifier);
  }
  const listeners = [];
  for (const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']) {
    const listener = (event) => pointerEvent(type, event);
    canvas.addEventListener(type, listener); listeners.push([type, listener]);
  }
  function keyboard(type, event) {
    if (!playable() || (Number.isFinite(event.timeStamp) && event.timeStamp < inputAfter) || event.ctrlKey || event.metaKey || event.altKey || event.key === 'Tab') return;
    const id = event.code || event.key;
    if (type === 'keydown') {
      if (event.repeat && !keys.has(id)) return;
      keys.set(id, { key: event.key, code: event.code });
    } else if (!keys.delete(id)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    guarded(events[type], event);
  }
  const hide = () => suspend('blur');
  const show = () => {
    if (onSuspend || document.hidden || document.hasFocus?.() === false) return;
    reasons.delete('blur'); reasons.delete('hidden');
    reconcile();
  };
  const visibility = () => { if (document.hidden) suspend('hidden'); else show(); };
  const resize = () => { if (playable()) guarded(events.resize, info()); else resized = true; };
  const pageListeners = [['blur', hide], ['focus', show], ['resize', resize], ['pagehide', (event) => { if (event.persisted) suspend('hidden'); }], ['pageshow', (event) => { if (event.persisted) show(); }], ['keydown', (event) => keyboard('keydown', event)], ['keyup', (event) => keyboard('keyup', event)]];
  for (const [type, listener] of pageListeners) addEventListener(type, listener);
  document.addEventListener('visibilitychange', visibility);
  canvas.oncontextmenu = (event) => event.preventDefault();

  function load(key, parent = "./game.js") {
    if (!alive()) throw Error('Preview disposed');
    if (typeof key !== 'string' || !/^\.\.?\/[a-zA-Z0-9_./-]+$/.test(key)) throw Error('Only local module imports are permitted');
    const path = "." + new URL(key, "https://game.invalid/" + parent).pathname;
    const name = [path, path + ".js", path + ".json", path + "/index.js", path + "/index.json"]
      .find((candidate) => Object.hasOwn(game.modules, candidate));
    if (!name) throw Error("Module missing " + key + " from " + parent);
    if (!cache.has(name)) {
      const module = { exports: {} };
      cache.set(name, module);
      try {
        factories[game.modules[name]](
          module, module.exports, (request) => load(request, name), wx, frame, cancel, clock,
        );
        if (observeRound && name === "./round.js") {
          const round = module.exports;
          module.exports = (...args) => {
            const state = round(...args);
            observeRound(state);
            return state;
          };
        }
      } catch (error) {
        cache.delete(name);
        throw error;
      }
      return module.exports;
    }
    return cache.get(name).exports;
  }

  guarded(load, "./game");
  ready = true;
  reconcile();
  function dispose() {
    if (disposed) return;
    disposed = true;
    pendingFinish = null;
    cancelPointers(); cancelKeys();
    unschedule(); requests.clear();
    for (const entry of [...audioContexts.values()]) {
      try { if (entry.context.state !== 'closed') Promise.resolve(closeAudio(entry)).catch(() => {}); } catch {}
    }
    audioContexts.clear();
    for (const [type, listener] of listeners) canvas.removeEventListener(type, listener);
    for (const [type, listener] of pageListeners) removeEventListener(type, listener);
    document.removeEventListener('visibilitychange', visibility);
    for (const slot of subscriptions.values()) { slot.handlers.clear(); slot.injected = null; }
    subscriptions.clear();
    canvas.oncontextmenu = null;
    cache.clear();
  }
  dispose.suspend = () => suspend();
  dispose.resume = (focus = false) => resume(focus);
  dispose.isSuspended = () => !playable();
  if (!alive()) dispose();
  return dispose;
}
