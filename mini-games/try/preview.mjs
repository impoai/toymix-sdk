export function previewModules(files, images = {}) {
  const modules = {};
  for (const [path, file] of Object.entries(files)) {
    if (/^(?:[\w-]+\/)*[\w-]+\.webp$/.test(path)) {
      images[path] = "data:image/webp;base64," + file.toString("base64");
      continue;
    }
    if (!/^(?:[\w-]+\/)*[\w-]+\.(js|json)$/.test(path))
      throw Error("Unsupported preview module " + path);
    const text = file.toString("utf8");
    modules["./" + path] = path.endsWith(".js")
      ? text
      : "module.exports = JSON.parse(" + JSON.stringify(text).replaceAll("<", "\\u003c") + ");";
  }
  return modules;
}

export function previewFactory(code) {
  return "function(module,exports,require,wx,requestAnimationFrame){" + code + "\n}";
}

export function startPreview({
  game, language, canvas, events, info, audio, active, finish, guarded, requestFrame, factories, observeRound,
}) {
  const [title, hint] = game.copy[language];
  const cache = new Map();
  let pointer = null, hasScreen = false;
  const offscreen = (options = {}, width, height) => {
    const size = typeof options === "string" ? { width, height } : options;
    const surface = document.createElement("canvas");
    surface.width = size.width ?? canvas.width;
    surface.height = size.height ?? canvas.height;
    return surface;
  };
  const wx = {
    createCanvas() {
      if (hasScreen) return offscreen();
      hasScreen = true;
      const { windowWidth, windowHeight } = info();
      canvas.width = Math.max(1, Math.floor(windowWidth));
      canvas.height = Math.max(1, Math.floor(windowHeight));
      return canvas;
    },
    createImage() {
      const image = new Image();
      if (game.images) Object.defineProperty(image, 'src', {
        get: () => image.getAttribute('src'),
        set: value => image.setAttribute('src', game.images[String(value).replace(/^\.\//, '')] ?? value),
      });
      return image;
    },
    createOffscreenCanvas: offscreen,
    getLaunchOptionsSync: () => ({ query: { game: game.id } }),
    getStorageSync: (key) =>
      JSON.parse(
        localStorage.getItem("impo:preview:" + game.id + ":" + key) || "null",
      ),
    setStorageSync: (key, value) =>
      localStorage.setItem(
        "impo:preview:" + game.id + ":" + key,
        JSON.stringify(value),
      ),
    onKeyDown: (f) => (events.keydown = f),
    onKeyUp: (f) => (events.keyup = f),
    getExtConfigSync: () => ({
      ...(game.minRuntime === 2 ? { sdkVersion: '1.1' } : {}),
      ...(game.minRuntime === 3 ? {
        sdkVersion: '1.2',
        reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      } : {}),
      title,
      hint,
      language,
      minPlayers: 1,
      maxPlayers: 1,
    }),
    getWindowInfo: info,
    getSystemInfoSync: info,
    onTouchStart: (f) => (events.pointerdown = f),
    onTouchMove: (f) => (events.pointermove = f),
    onTouchEnd: (f) => (events.pointerup = f),
    onTouchCancel: (f) => (events.pointercancel = f),
    onWindowResize: (f) => (events.resize = f),
    onHide: (f) => (events.hide = f),
    onShow: (f) => (events.show = f),
    setPreferredFramesPerSecond() {},
    vibrateShort() {},
    createWebAudioContext: () => audio(true),
    invoke(action, data, callback) {
      if (action !== "finish" || !active()) return;
      const score = data?.score;
      finish(
        Number.isInteger(score) && score >= 0 && score <= 999999999 &&
        !Array.isArray(data) && Object.hasOwn(data, "score") && Object.keys(data).length === 1
          ? score
          : null,
      );
      callback?.();
    },
  };
  for (const type of [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ]) {
    canvas.addEventListener(type, (event) => {
      if (!active() || !event.isPrimary) return;
      const kind = type === "lostpointercapture" ? "pointercancel" : type;
      if (kind === "pointerdown") {
        if (event.button !== 0 || pointer != null) return;
        audio(false)?.resume().catch(() => {});
        canvas.focus({ preventScroll: true });
        canvas.setPointerCapture(event.pointerId);
        pointer = event.pointerId;
      }
      if (event.pointerId !== pointer) return;
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left, y = event.clientY - box.top;
      const input = { identifier: pointer, x, y, pageX: x, pageY: y, clientX: x, clientY: y };
      if (kind === "pointerup" || kind === "pointercancel") pointer = null;
      guarded(events[kind], {
        touches: pointer == null ? [] : [input],
        changedTouches: [input],
        timeStamp: event.timeStamp,
      });
    });
  }
  canvas.oncontextmenu = (event) => event.preventDefault();

  function load(key, parent = "./game.js") {
    const path = "." + new URL(key, "https://game.invalid/" + parent).pathname;
    const name = [path, path + ".js", path + ".json", path + "/index.js", path + "/index.json"]
      .find((candidate) => Object.hasOwn(game.modules, candidate));
    if (!name) throw Error("Module missing " + key + " from " + parent);
    if (!cache.has(name)) {
      const module = { exports: {} };
      cache.set(name, module);
      try {
        factories[game.modules[name]](
          module, module.exports, (request) => load(request, name), wx, requestFrame,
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
    }
    return cache.get(name).exports;
  }

  guarded(load, "./game");
  return () => {
    if (pointer != null && canvas.hasPointerCapture(pointer))
      canvas.releasePointerCapture(pointer);
    pointer = null;
  };
}
