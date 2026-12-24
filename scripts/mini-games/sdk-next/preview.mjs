import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { startNextPreview } from './loader.mjs';
import { assetPath } from './resources.mjs';
const labels = {
  en: ['Score','Play again','Preview stopped','Invalid score'],
  'zh-Hans': ['得分','再玩一次','预览已停止','分数无效'],
  'zh-Hant': ['得分','再玩一次','預覽已停止','分數無效'],
  ja: ['スコア','もう一度遊ぶ','プレビューが停止しました','無効なスコア'],
  ko: ['점수','다시 플레이','미리보기가 중지되었습니다','잘못된 점수'],
  es: ['Puntuación','Volver a jugar','Vista previa detenida','Puntuación no válida'],
};
const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
const escape = (value) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function previewModules(files) {
  const modules = {}, assets = {}, objects = {}, factories = [];
  for (const [path, bytes] of Object.entries(files)) {
    if (assetPath.test(path)) continue;
    assert(/\.(?:js|json)$/.test(path), 'Unsupported module ' + path);
    const source = bytes.toString('utf8');
    assert(!/<\/script|<!--/i.test(source), 'Unsafe inline HTML delimiter in ' + path);
    modules['./' + path] = factories.length;
    if (path.endsWith('.json')) objects[path] = source;
    factories.push('function(module,exports,require,wx,requestAnimationFrame,cancelAnimationFrame,performance){' +
      (path.endsWith('.json') ? 'module.exports=JSON.parse(' + json(source) + ');' : source) + '\n}');
  }
  const manifest = JSON.parse(files['game.json']);
  for (const row of manifest.assets) assets[row.path] = { ...row, base64: files[row.path].toString('base64') };
  return { modules, assets, json: objects, factories: '[' + factories.join(',\n') + ']' };
}
function run(game, factories, language, words) {
  const canvas = document.querySelector('canvas'), dialog = document.querySelector('dialog');
  const heading = dialog.querySelector('h1'), button = dialog.querySelector('button');
  const events = {}, frames = new Set();
  let running = true, dispose, context;
  const audioContexts = new Set();
  const listeners = [];
  function listen(type, callback) { addEventListener(type, callback); listeners.push([type, callback]); }
  function stop() {
    if (!running) return;
    running = false; dispose?.();
    frames.forEach(cancelAnimationFrame); frames.clear();
    for (const current of audioContexts) { try { if (current.state !== 'closed') Promise.resolve(current.close()).catch(() => {}); } catch {} }
    audioContexts.clear();
    for (const [type, callback] of listeners) removeEventListener(type, callback);
    button.onclick = null;
  }
  function done(message) {
    if (!running) return;
    stop();
    button.onclick = () => window.parent.postMessage({ kind:'toymix:restart', id:game.id, token:game.previewSession }, '*');
    heading.textContent = message; button.textContent = words[1]; dialog.showModal();
  }
  function guarded(fn, ...args) {
    if (!running || !fn) return;
    try { return fn(...args); }
    catch (error) { done(words[2] + ' · ' + String(error?.message ?? error)); }
  }
  function audio(create, options) {
    if (!create) return running && context?.state !== 'closed' ? context : undefined;
    if (!running) return;
    let current;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (typeof Context !== 'function') return;
      current = new Context(options);
      if (current.state === 'closed') return;
      audioContexts.add(current);
      const released = () => { if (current.state === 'closed') { audioContexts.delete(current); current.removeEventListener?.('statechange', released); } };
      current.addEventListener?.('statechange', released);
      context = current;
      return current;
    } catch {
      try { if (current?.state !== 'closed') Promise.resolve(current?.close()).catch(() => {}); } catch {}
    }
  }
  function info() {
    return { windowWidth: innerWidth, windowHeight: innerHeight, pixelRatio: devicePixelRatio,
      safeArea: { left:0, top:0, right:innerWidth, bottom:innerHeight, width:innerWidth, height:innerHeight } };
  }
  dialog.oncancel = (event) => event.preventDefault();
  listen('error', (event) => done(words[2] + ' · ' + String(event.error?.message ?? event.message)));
  listen('unhandledrejection', (event) => done(words[2] + ' · ' + String(event.reason?.message ?? event.reason)));
  listen('pagehide', (event) => { if (!event.persisted) stop(); });
  canvas.setAttribute('aria-label', game.copy[language].join(' · '));
  dispose = startNextPreview({ game, factories, language, canvas, events, info, audio, guarded,
    active: () => running,
    requestFrame(fn) {
      if (!running) return 0;
      const id = requestAnimationFrame((time) => { frames.delete(id); guarded(fn,time); });
      frames.add(id); return id;
    },
    cancelFrame(id) { cancelAnimationFrame(id); frames.delete(id); },
    finish: (score) => done(score == null ? words[3] : words[0] + ' · ' + score),
  });
  if (!running) dispose?.();
  canvas.focus({ preventScroll:true });
}
function outer(id, child, nonce) {
  const frame = document.querySelector('iframe');
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem('toymix:preview:' + id) || '{}');
      if (!value || Array.isArray(value) || typeof value !== 'object' || Object.keys(value).length > 64) return {};
      const clean = {};
      for (const [key, encoded] of Object.entries(value)) {
        if (key.length > 128 || typeof encoded !== 'string' || encoded.length > 65536) continue;
        JSON.parse(encoded); Object.defineProperty(clean,key,{value:encoded,enumerable:true,configurable:true,writable:true});
      }
      return clean;
    } catch { return {}; }
  }
  let storage = read();
  let generation = 0, token;
  function start() {
    token = nonce + ':' + (++generation);
    const seed = JSON.stringify(storage).replaceAll('<','\\u003c');
    frame.srcdoc = child.replace('__TOYMIX_SEED__', () => '<script nonce="' + nonce + '">globalThis.__toymixStorage=' + seed + ';globalThis.__toymixSession=' + JSON.stringify(token) + ';' + '<' + '/script>');
  }
  addEventListener('message', (event) => {
    const data = event.data;
    if (event.source !== frame.contentWindow || !data || Array.isArray(data) || data.id !== id || data.token !== token) return;
    if (data.kind === 'toymix:restart' && Object.keys(data).length === 3) { start(); return; }
    if (Object.keys(data).length !== 5 || !['kind', 'id', 'token', 'key', 'value'].every((key) => Object.hasOwn(data,key))) return;
    if (data.kind !== 'toymix:storage' || typeof data.key !== 'string' || data.key.length > 128 || typeof data.value !== 'string' || data.value.length > 65536 || (!Object.hasOwn(storage,data.key) && Object.keys(storage).length >= 64)) return;
    try {
      JSON.parse(data.value);
      Object.defineProperty(storage,data.key,{value:data.value,enumerable:true,configurable:true,writable:true});
      localStorage.setItem('toymix:preview:' + id, JSON.stringify(storage));
    } catch {}
  });
  start();
}
export function renderPreview({ game, files, manifest }, copy, language = 'en') {
  assert(Object.hasOwn(copy,language) && Object.hasOwn(labels,language), 'Unknown preview language');
  assert(manifest.requiresSDK === game.sdk && game.minRuntime >= 4, 'Requires a linked new runtime');
  const table = previewModules(files), nonce = randomBytes(18).toString('base64');
  const title = escape(copy[language][0]);
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; img-src data:; media-src data:; script-src 'nonce-" + nonce + "'; style-src 'nonce-" + nonce + "'";
  const style = 'html,body,iframe,canvas{margin:0;border:0;width:100%;height:100%;display:block;overflow:hidden;background:#142b2e;color:#fff;font:17px system-ui}canvas{touch-action:none;outline:none;user-select:none}dialog{max-width:80vw;background:#1d393b;color:#fff;border:1px solid #547875;border-radius:24px;padding:24px;text-align:center}dialog::backdrop{background:#071e24b8}h1{font-size:1.3rem}button{font:inherit;padding:12px 24px;border:0;border-radius:30px;background:#f6ca77;color:#1b3232}';
  const head = (parent) => '<!doctype html><html lang="' + escape(language) + '"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + (parent ? "; frame-src 'self' about:" : '') + '"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><style nonce="' + nonce + '">' + style + '</style></head><body>';
  const project = { id: game.id, sdk:game.sdk, minRuntime:game.minRuntime, copy, modules:table.modules, assets:table.assets, json:table.json };
  const script = startNextPreview.toString() + '\n' + run.toString() + '\nconst game=' + json(project) + ';game.storage=globalThis.__toymixStorage;game.previewSession=globalThis.__toymixSession;run(game,' + table.factories + ',' + json(language) + ',' + json(labels[language]) + ');';
  const child = head(false) + '__TOYMIX_SEED__<canvas tabindex="0"></canvas><dialog><h1></h1><button autofocus></button></dialog><script nonce="' + nonce + '">' + script + '</script></body></html>';
  const shell = outer.toString() + '\nouter(' + json(game.id) + ',' + json(child) + ',' + json(nonce) + ');';
  assert(!/<\/script|<!--/i.test(shell), 'Unsafe inline HTML delimiter in preview shell');
  return head(true) + '<iframe sandbox="allow-scripts" title="' + title + '"></iframe><script nonce="' + nonce + '">' + shell + '</script></body></html>';
}
