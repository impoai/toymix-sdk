function replaceOnce(source, before, after) {
  const at = source.indexOf(before);
  if (at < 0 || at !== source.lastIndexOf(before))
    throw Error('Review the SDK next input adapter for ' + before);
  return source.replace(before, () => after);
}

function replaceBlock(source, start, end, replacement) {
  const from = source.indexOf(start), to = source.indexOf(end, from + start.length);
  if (from < 0 || to < 0 || source.indexOf(start, from + 1) >= 0)
    throw Error('Review the SDK next input block ' + start);
  return source.slice(0, from) + replacement + '\n' + source.slice(to);
}

const dispatch = (scene, coords) => `
const sdkMenuTouches = new Set();
function sdkTouch(kind, event) {
  const current = ${scene};
  if (!current) return;${scene === 'scene' ? '' : "\n  const start = phase === 'ready' ? sdkStartRect : null;"}
  if (sdkHidden) { current.cancel(); sdkMenuTouches.clear(); return; }
  ${scene === 'scene' ? "if (sdkTablePaused && !player) { if (kind === 'down') sdkResume(); return; }" : ''}
  if (kind === 'cancel' && !event?.changedTouches?.length) {
    sdkCancel(); dirty = true; return;
  }
  let blocked = !!player?.blocked;
  for (const point of event?.changedTouches || []) {
    const id = point.identifier ?? 0;
    const px = point.clientX ?? point.x, py = point.clientY ?? point.y;
    const menu = player?.bounds?.menu;
    const onMenu = menu && px >= menu.x && px <= menu.x + menu.width && py >= menu.y && py <= menu.y + menu.height;
    if ((kind === 'down' && (blocked || onMenu)) || sdkMenuTouches.has(id)) {
      player?.touch(kind, px, py);
      if (kind === 'down') { sdkMenuTouches.add(id); blocked = true; current.cancel(); }
      if (kind === 'up' || kind === 'cancel') sdkMenuTouches.delete(id);
      dirty = true;
      continue;
    }
    if (blocked || player?.blocked) { current.cancel(); continue; }
    ${coords}
  }
}
`;

const lifecycle = (layout) => {
  const arcade = layout === 'arcade';
  return `
let sdkHidden = false, sdkHolding = false, sdkAudioHeld = false, sdkHeldScene = null;
const sdkKeys = new Set();${arcade ? '\nlet sdkStartRect = null;\nconst sdkStartTouches = new Set();' : ''}
${arcade ? '' : 'let sdkTablePaused = false;'}
function sdkPlayerHost() {
  return { ...wx,
    onKeyDown(listener) { return wx.onKeyDown?.(event => { if (!sdkHidden) listener(event); }); },
    setPlayerControls(controls) {
      wx.setPlayerControls?.(controls.map(control => ({ ...control, run() { if (!sdkHidden) control.run(); } })));
    },
  };
}
function sdkCode(event) {
  const code = event.code;
  if (typeof code !== 'number') return code || event.key;
  if (code >= 65 && code <= 90) return 'Key' + String.fromCharCode(code);
  if (code >= 48 && code <= 57) return 'Digit' + String.fromCharCode(code);
  return code === 32 ? 'Space' : event.key;
}
function sdkTerminal() { return ${arcade ? "!g || g.over || phase === 'done'" : 'g.over || ended'}; }
function sdkBlocked() { return sdkHidden || player?.blocked || ${arcade ? "phase === 'pause' || phase === 'help'" : 'sdkTablePaused'}; }
function sdkRebase() { ${arcade ? 'last = 0;' : 'frameAt = null;'} dirty = true; }
function sdkCancel() {
  sdkKeys.clear();${arcade ? ' sdkInvalidateStart();' : ''}
  ${arcade ? 'g?.scene' : 'scene'}?.cancel();
  if (sdkMenuTouches.size) player?.touch('cancel', 0, 0);
  sdkMenuTouches.clear(); ${arcade ? 'pointer' : 'active'} = null;
}
function sdkHold() {
  const terminal = sdkTerminal(), first = !sdkHolding && !terminal;
  if (first) {
    sdkHolding = true; sdkHeldScene = ${arcade ? 'g.scene' : 'scene'};
    sdkAudioHeld = audio.playing === true;
  }
  sdkCancel(); sdkRebase();
  if (terminal) return;
  if (first) sdkHeldScene.pause();
  audio.pause();
}
function sdkRelease() {
  if (!sdkHolding || sdkBlocked() || sdkTerminal()) return;
  const current = ${arcade ? 'g.scene' : 'scene'};
  const restartAudio = sdkAudioHeld;
  sdkHolding = false; sdkAudioHeld = false;
  if (sdkHeldScene !== current) { sdkHeldScene = null; return; }
  sdkHeldScene = null; sdkRebase(); current.resume();
  if (restartAudio) audio.play();
}
function sdkHide() {
  if (sdkHidden) return;
  sdkHidden = true; sdkHold();
}
function sdkShow() {
  if (!sdkHidden) return;
  sdkHidden = false; sdkRebase(); sdkRelease();
}
function sdkResume() {
  ${arcade ? "if (phase === 'pause') phase = beforePause;" : 'sdkTablePaused = false;'}
  sdkRebase(); sdkRelease();
}${arcade ? `
function sdkInvalidateStart() {
  sdkStartRect = null;
  sdkStartTouches.clear();
}
function sdkStartInput(kind, id, x, y, rect) {
  if (sdkStartTouches.has(id)) {
    if (kind === 'up' || kind === 'cancel') sdkStartTouches.delete(id);
    return true;
  }
  if (kind !== 'down' || !rect || rect.scene !== g.scene || sdkHidden || player?.blocked || g.over ||
      !Number.isFinite(x) || !Number.isFinite(y) ||
      (phase !== 'ready' && phase !== 'play') || x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom)
    return false;
  sdkStartTouches.add(id);
  if (phase === 'ready') play();
  return true;
}` : ''}
`;
};

const contrast = `
function sdkLuminance(color) {
  if (typeof color !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return null;
  let hex = color.slice(1);
  if (hex.length === 3) hex = Array.from(hex, digit => digit + digit).join('');
  const linear = [0, 2, 4].map(at => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
const sdkBackground = sdkLuminance(game.bg);
function sdkContrast(color) {
  const value = sdkLuminance(color);
  return (Math.max(value, sdkBackground) + 0.05) / (Math.min(value, sdkBackground) + 0.05);
}
const sdkNight = typeof game.night === 'boolean' ? game.night : sdkBackground === null ? !!game.night : sdkContrast(cream) > sdkContrast(ink);
const sdkForeground = sdkNight ? cream : ink;
const sdkTitle = sdkBackground === null ? cream : sdkForeground;
const sdkWarning = sdkBackground === null || typeof game.night === 'boolean' || sdkContrast(red) >= 4.5 ? red : sdkForeground;
const sdkScore = sdkBackground === null || sdkContrast(gold) >= 4.5 ? gold : sdkForeground;
`;

function withFaceFrame(source) {
  source = replaceOnce(source, 'function resize() {', `
const { previewFrame } = require('./face-feedback');
let normalFrame, cameraFrame;
function resize() {`);
  source = replaceOnce(source, '  infoX = wide ? 484 : 180;', `  normalFrame = { dx, dy, z };
  cameraFrame = previewFrame(player.bounds.safe, wide, normalFrame);
  infoX = wide ? 484 : 180;`);
  source = replaceOnce(source, 'function draw() {', `function draw() {
  ({ dx, dy, z } = g.facePreview ? cameraFrame : normalFrame);`);
  source = replaceOnce(source, '  const side = dx - safe.left;', `  const side = dx - safe.left;
  const frame = g.facePreview ? cameraFrame : null;`);
  source = replaceOnce(source, 'Math.min(430, safe.right - safe.left - 120)',
    'Math.min(frame?.hudWidth ?? 430, 430, safe.right - safe.left - 120)');
  source = replaceOnce(source, 'const cy = wide ? safe.top + 94 : safe.top + 30;',
    'const cy = frame ? frame.hudTop + 24 : wide ? safe.top + 94 : safe.top + 30;');
  return replaceOnce(source, 'y = narrow ? safe.top + 59 : cy - height / 2;',
    'y = frame ? frame.hudTop : narrow ? safe.top + 59 : cy - height / 2;');
}

export function adaptInput(source, layout, frameForFace = false) {
  if (typeof source !== 'string' || !['arcade', 'table'].includes(layout))
    throw TypeError('Expected an arcade or local table host source');
  const inputBlock = layout === 'table' ? 'function touch(kind, event) {' : 'function input(kind, id, x, y) {';
  if (!source.includes(inputBlock)) throw Error('Review the SDK next input block ' + inputBlock);
  source = replaceOnce(source, '  wx, metadata, rules:', '  wx: sdkPlayerHost(), metadata, rules:');
  if (layout === 'table') {
    source = replaceOnce(source, 'let metadata;', lifecycle(layout) + '\nlet metadata;');
    source = replaceOnce(source,
      '  pause() { active = null; accumulator = 0; audio.pause(); scene.pause(); },\n  resume() { frameAt = null; scene.resume?.(); },',
      '  pause() { sdkTablePaused = true; sdkHold(); },\n  resume: sdkResume,');
    source = replaceBlock(source, 'function touch(kind, event) {', 'wx.onTouchStart(', `
function touch(kind, event) {
  if (ended || g.over) return;
  sdkTouch(kind, event);
}
${dispatch('scene', `const x = (px - viewport.x) / viewport.z, y = (py - viewport.y) / viewport.z;
    if (kind === 'cancel') current.cancel_touch(id);
    else current[kind]?.(x, y, id);
    dirty = true;`)}
`);
    source = replaceOnce(source, "wx.onTouchEnd((event) => touch('up', event));",
      "wx.onTouchMove((event) => touch('move', event));\nwx.onTouchEnd((event) => touch('up', event));");
    source = replaceOnce(source, `function pause() {
  if (player) {
    audio.pause();
    if (!player.opened) player.open();
    active = null;
    dirty = true;
    return;
  }
  audio.pause();
  active = null;
  scene.pause();
  dirty = true;
}`, `function pause() {
  if (sdkTerminal()) return;
  sdkTablePaused = true; sdkHold();
  if (player && !player.opened) player.open();
}`);
    source = replaceOnce(source, '  scene.resize(viewport, layer);', '  scene.resize(viewport, layer);\n  sdkMenuTouches.clear();');
    source = replaceOnce(source, '      ended = true;', '      ended = true;\n      scene.dispose();');
    source = replaceOnce(source, 'function frame(now) {', 'function frame(now) {\n  if (sdkHidden) { frameAt = null; requestAnimationFrame(frame); return; }');
    source = replaceOnce(source, '  if (!player?.blocked && !scene.still()) {', '  if (!sdkTablePaused && !player?.blocked && !scene.still()) {');
    source = replaceOnce(source, '  } else accumulator = 0;', '  } else if (!sdkTablePaused && !player?.blocked) accumulator = 0;');
    source = replaceOnce(source, 'wx.onHide(pause);', 'wx.onHide(sdkHide);');
    source = replaceOnce(source, `wx.onShow(() => {
  frameAt = null;
  dirty = true;
});`, 'wx.onShow(sdkShow);');
    source += `
function sdkKey(event, down) {
  if (sdkHidden) { scene.cancel(); return; }
  const code = sdkCode(event);
  if (down && event.repeat && !sdkKeys.has(code)) return;
  if (!down) { sdkKeys.delete(code); scene.key(code, false, event.repeat); dirty = true; return; }
  if (sdkTablePaused && !player && !event.repeat && (code === 'Space' || event.key === 'Enter')) { sdkResume(); return; }
  if (sdkTablePaused) { sdkCancel(); return; }
  if (g.over || event.key === 'Escape' || player?.blocked) { sdkCancel(); return; }
  sdkKeys.add(code); scene.key(code, true, event.repeat); dirty = true;
}
wx.onKeyDown?.(event => sdkKey(event, true));
wx.onKeyUp?.(event => sdkKey(event, false));
`;
  } else {
    if (frameForFace) source = withFaceFrame(source);
    source = replaceOnce(source, '  resume() {', '  resume() {');
    source = replaceOnce(source, 'let metadata;', lifecycle(layout) + '\nlet metadata;');
    source = replaceOnce(source, `  resume() {
    if (beforePause === 'ready') phase = 'ready';
    else if (game.rhythm) {
      audio.unlock(); last = 0; countdown = 3 * g.song.beat; phase = 'count';
    } else play();
  },`, '  resume: sdkResume,');
    source = replaceBlock(source, 'function input(kind, id, x, y) {', 'reset();\nresize();', `
function input(kind, id, x, y, start = sdkStartRect) {
  if (sdkStartInput(kind, id, x, y, start)) return;
  if (kind === 'cancel' || (kind === 'up' && (!Number.isFinite(x) || !Number.isFinite(y)))) {
    g.scene.cancel_touch(id); dirty = true; return;
  }
  if (sdkHidden) { g.scene.cancel(); return; }
  if (g.over || phase === 'done' || !Number.isFinite(x) || !Number.isFinite(y)) return;
  if (kind === 'down') {
    dirty = true;
    if (tapControl(x, y) || phase === 'count') return;
    if (x < 0 || y < 0 || x > 360 || y > 480) return;
    if (phase === 'ready') play();
  }
  if (phase !== 'play' || g.over || player?.blocked) return;
  g.scene[kind]?.(g.clamp(x, 0, 359.99), g.clamp(y, 0, 479.99), id);
  dirty = true;
}
function touch(kind, event) { sdkTouch(kind, event); }
${dispatch('g?.scene', "input(kind, id, (px - dx) / z, (py - dy) / z, start);")}
function keyboard(kind, event) {
  if (sdkHidden) { g.scene.cancel(); return; }
  const down = kind === 'down', code = sdkCode(event);
  if (down && event.repeat && !sdkKeys.has(code)) return;
  if (!down) { sdkKeys.delete(code); g.scene.key(code, false, event.repeat); }
  if (event.key === 'Escape' || player?.blocked || g.over) { sdkCancel(); return; }
  if (phase === 'ready' && down && !event.repeat && (code === 'Space' || event.key === 'Enter')) play();
  if (phase === 'play' && down) { sdkKeys.add(code); g.scene.key(code, true, event.repeat); }
  if (!game.keys || event.repeat) { dirty = true; return; }
  const key = String(event.key).toLowerCase(), index = game.keys.indexOf(key);
  if (index >= 0) input(kind, 'key:' + code, ((index + 0.5) * 360) / game.keys.length, 423);
}
`);
    source = replaceOnce(source, 'function reset() {', 'function reset() {\n  g?.scene?.dispose();\n  sdkHolding = false; sdkAudioHeld = false; sdkHeldScene = null;\n  sdkInvalidateStart(); sdkKeys.clear(); sdkMenuTouches.clear();');
    source = replaceOnce(source, '  acc = 0;\n}', '  acc = 0;\n  if (sdkHidden) sdkHold();\n}');
    source = replaceOnce(source, "  pointer = null;\n  phase = 'ready';", `  g.scene.configure(config, strings);
  if (Number.isFinite(z)) g.scene.resize({ width: 360, height: 480, wide });
  pointer = null;
  phase = 'ready';`);
    source = replaceOnce(source, '  if (pointer !== null) g.scene.cancel?.();',
      '  g.scene.resize({ width: 360, height: 480, wide });\n  sdkInvalidateStart(); sdkMenuTouches.clear();');
    source = replaceOnce(source, `  if (phase === 'ready' && Math.abs(x - infoX) < 92 && Math.abs(y - (wide ? 393 : 563)) < 26) {
    play();
    return true;
  }
`, '');
    source = replaceOnce(source, `function pause() {
  if (phase === 'play' || phase === 'ready' || phase === 'count') {
    beforePause = phase === 'ready' ? 'ready' : 'play';
    pointer = null;
    g.scene.cancel?.();
    audio.pause();
    phase = 'pause';
    dirty = true;
  }
}`, `function pause() {
  if (phase === 'play' || phase === 'ready' || phase === 'count') {
    beforePause = phase;
    phase = 'pause';
    sdkHold();
  }
}`);
    source = replaceOnce(source, `        if (beforePause === 'ready') phase = 'ready';
        else if (game.rhythm) {
          audio.unlock();
          last = 0;
          countdown = 3 * g.song.beat;
          phase = 'count';
        } else play();`, '        sdkResume();');
    source = replaceOnce(source, "if (Math.abs(x - 180) < 117 && Math.abs(y - 420) < 27) phase = returnTo;",
      "if (Math.abs(x - 180) < 117 && Math.abs(y - 420) < 27) { phase = returnTo; sdkRelease(); }");
    source = replaceOnce(source, `function play() {
  audio.play();
  phase = 'play';
  last = 0;
  dirty = true;
}`, `function play() {
  if (sdkHidden || player?.blocked) return;
  sdkStartRect = null;
  phase = 'play';
  if (sdkHolding) sdkRelease(); else g.scene.resume();
  audio.play(); last = 0; dirty = true;
}`);
    source = replaceOnce(source, '  g.finish(g.win);', '  g.finish(g.win);\n  g.scene.dispose();');
    source = replaceOnce(source, 'function finish() {', 'function finish() {\n  if (sdkHidden) return;');
    source = replaceOnce(source, 'function advance(ms) {', 'function advance(ms) {\n  if (sdkHidden) { last = 0; requestAnimationFrame(advance); return; }');
    source = replaceOnce(source, 'wx.onHide(() => { if (player && !player.opened) player.open(); else pause(); });', 'wx.onHide(sdkHide);');
    source = replaceOnce(source, `wx.onShow(() => {
  dirty = true;
  last = 0;
});`, 'wx.onShow(sdkShow);');
    source = replaceOnce(source, "const light = '#fbf7ec';", "const light = '#fbf7ec';\n" + contrast);
    source = replaceOnce(source, '    const { x, y, width: span } = startButton;', `    const { x, y, width: span } = startButton;
    sdkStartRect = {
      left: (x - span / 2 - dx) / z, top: (y - 22 - dy) / z,
      right: (x + span / 2 - dx) / z, bottom: (y + 22 - dy) / z, scene: g.scene,
    };`);
    source = replaceOnce(source, 'function hud() {', 'function hud() {\n  sdkStartRect = null;');
    source = replaceOnce(source, `  if (phase === 'ready') {
    const y = wide ? 393 : 563;
    box(infoX - 85, y - 19, 170, 38, game.night ? cream : ink, 19);
    text(words[9], infoX, y, 16, game.night ? ink : cream, 148);
  }`, `  if (phase === 'ready') {
    const y = wide ? 393 : 563;
    box(infoX - 85, y - 19, 170, 38, game.night ? cream : ink, 19);
    text(words[9], infoX, y, 16, game.night ? ink : cream, 148);
    sdkStartRect = { left: infoX - 85, top: y - 19, right: infoX + 85, bottom: y + 19, scene: g.scene };
  }`);
    for (const [before, after] of [
      ['const fg = game.night ? cream : ink;', 'const fg = sdkForeground;'],
      ['if (!player && game.night) {', 'if (!player && sdkNight) {'],
      ["170, 38, game.night ? cream : ink, 19)", "170, 38, sdkForeground, 19)"],
      ['16, game.night ? ink : cream, 148)', '16, sdkNight ? ink : cream, 148)'],
      ['22, secs <= 5 ? red : fg)', '22, secs <= 5 ? sdkWarning : fg)'],
    ]) source = replaceOnce(source, before, after);
  }
  return source;
}
