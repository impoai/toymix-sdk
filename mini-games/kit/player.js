'use strict';
const art = require('./art');
const labels = require('./player-labels.json');
const pages = require('./player-guide');
let illustrated;
try { illustrated = require('./guide.json'); } catch {}
if (!Array.isArray(illustrated?.steps)) illustrated = undefined;

module.exports = function player(options) {
  const { wx, metadata, audio } = options;
  const language = wx.getExtConfigSync().language;
  const words = labels[language] || labels.en;
  const source = typeof metadata.rules === 'string' ? options.rules : metadata.rules;
  const localized = source?.[language] || source?.en;
  const rules = Array.isArray(localized) ? localized : localized?.[metadata.rulesKey || 'rules'] || [];
  const guide = pages({ data: options.guide || illustrated, rules, language, words, own: options.own });
  let panel = null, page = 0, finger = false, from = null, face = null, bounds, controls = [], stamp = '';
  let discovered = false, hostActions = [], asked = false, openedAt = 0;
  const invalidate = () => options.invalidate?.();
  const local = metadata.mode === 'local';
  function close(reason) {
    if (!panel) return;
    panel = null;
    options.closed?.(reason === 'action' ? 'action' : 'cancel');
    if (local) options.resume?.();
    invalidate();
  }
  function enter(next) {
    asked = next === 'guide';
    if (!panel && local) options.pause?.();
    panel = next;
    from = null;
    invalidate();
  }
  function open() {
    if (panel === 'menu') return close();
    page = 0;
    enter('menu');
  }
  function help() {
    if (panel === 'guide') return close();
    guide.first();
    enter('guide');
    openedAt = Date.now();
    wx.experimental?.progress?.({ help: true });
  }
  function resize(info) {
    const w = info.windowWidth, h = info.windowHeight;
    const safe = info.safeArea || { left: 0, top: 0, right: w, bottom: h };
    const top = safe.top + 8, left = safe.left + 8;
    bounds = {
      menu: { x: left, y: top, width: 92, height: 44 },
      buttons: { menu: { x: left, y: top, width: 44, height: 44 }, help: { x: left + 48, y: top, width: 44, height: 44 } },
      close: { x: safe.right - 52, y: safe.top, width: 52, height: 52 },
      header: { x: left + 100, y: top, width: Math.max(1, safe.right - 60 - left - 100), height: 44 },
      content: { x: safe.left, y: safe.top + 60, width: safe.right - safe.left, height: Math.max(1, safe.bottom - safe.top - 60) },
      safe, w, h,
    };
    stamp = '';
  }
  function button(x, y, width, label, run, enabled = true) {
    controls.push({ x, y, width, height: 44, label, run, enabled });
  }
  function actions() {
    const result = options.actions?.();
    const own = result ? result.map((item) => ({ ...item, run() {
      const current = options.actions?.().find((entry) => entry.label === item.label && entry.enabled !== false);
      if (!current) return;
      close('action'); current.run();
    } }))
      : options.finish ? [{ label: words.finish, run() { close('action'); options.finish(); } }] : [];
    return [...own, ...hostActions.map((action) => ({ label: words[action], run() {
      wx.invoke('playerAction', { action }, () => {});
    } }))];
  }
  function opener(d) {
    const { menu, help: ask } = bounds.buttons, on = panel === 'guide';
    d.box(menu.x, menu.y, 44, 44, '#202840', 22);
    d.text('···', menu.x + 22, menu.y + 21, 27, '#fff8e6', 38);
    d.box(ask.x, ask.y, 44, 44, on ? '#ffd58a' : '#202840', 22);
    d.ring(ask.x + 22, ask.y + 22, 14, on ? '#202840' : '#fff8e6', 2.6);
    d.text('?', ask.x + 22, ask.y + 23, 21, on ? '#202840' : '#fff8e6', 24, 'center', 800);
  }
  function controlFace(d, control) {
    const { x, y, width, label, enabled, look } = control;
    if (look === 'close') {
      d.ball(x + width / 2, y + 22, 16, '#e7e9df');
      for (const side of [-1, 1]) d.line([x + width / 2 - 5.5, y + 22 - 5.5 * side, x + width / 2 + 5.5, y + 22 + 5.5 * side], '#202840', 2.8);
      return;
    }
    const main = look === 'main';
    d.box(x, y, width, 44, main ? '#148578' : enabled ? '#e7e9df' : '#f1eee3', 14);
    d.text(label, x + width / 2, y + 22, 16, main ? '#fffdf6' : enabled ? '#202840' : '#808477', width - 16);
  }
  function draw(ctx) {
    if (!discovered) {
      discovered = true;
      wx.invoke?.('playerActions', {}, (reply) => {
        hostActions = Array.isArray(reply?.actions) ? reply.actions.filter((action) => ['shareGame', 'sendGame'].includes(action)) : [];
        invalidate();
      });
    }
    if (!bounds) resize(wx.getWindowInfo());
    const d = art(ctx), { buttons, safe, w, h } = bounds;
    ctx.save();
    ctx.setTransform(ctx.canvas.width / w, 0, 0, ctx.canvas.height / h, 0, 0);
    controls = [];
    button(buttons.menu.x, buttons.menu.y, 44, words.menu, open);
    button(buttons.help.x, buttons.help.y, 44, words.rules, help);
    if (panel) d.box(0, 0, w, h, '#101428bb');
    if (panel === 'guide') {
      const wide = w > h * 1.15 && h < 560, side = { left: bounds.menu.x + bounds.menu.width + 8, right: bounds.close.x - 8 };
      const area = wide && side.right - side.left >= 440
        ? { x: side.left, y: safe.top + 8, width: side.right - side.left, height: Math.max(1, safe.bottom - safe.top - 16) }
        : { x: safe.left + 8, y: safe.top + 60, width: safe.right - safe.left - 16, height: Math.max(1, safe.bottom - safe.top - 68) };
      face = guide.draw(d, area, (x, y, width, label, run, { enabled = true, look } = {}) => {
        controls.push({ x, y, width, height: 44, label, run, enabled, look });
      }, close);
      controls.slice(2).forEach((control) => controlFace(d, control));
    } else if (panel) {
      const width = Math.min(380, safe.right - safe.left - 16);
      const x = safe.left + (safe.right - safe.left - width) / 2;
      const top = safe.top + 8;
      const height = Math.max(1, safe.bottom - top - 8);
      const available = Math.max(44, height - 112);
      const y = top + 60;
      d.box(x, top, width, height, '#fff8e6', 20);
      const { header } = bounds, room = Math.min(width - 32, header.width, 180);
      const middle = Math.max(header.x + room / 2, Math.min(header.x + header.width - room / 2, x + width / 2));
      d.text(words.menu, middle, top + 28, 21, '#202840', room);
      const items = [
        { label: words.continue, run: close },
        ...actions(),
        ...(audio ? [
          { label: audio.music ? words.musicOn : words.musicOff, run() { audio.set('music', !audio.music); } },
          ...(options.effects === false ? [] : [{ label: audio.effects ? words.effectsOn : words.effectsOff, run() { audio.set('effects', !audio.effects); } }]),
        ] : []),
      ];
      const count = Math.max(1, Math.floor((height - 116) / 50));
      const most = Math.max(1, Math.ceil(items.length / count));
      page = Math.min(page, most - 1);
      items.slice(page * count, (page + 1) * count).forEach((item, i) => button(x + 16, y + i * 50 - 8, width - 32, item.label, item.run, item.enabled !== false));
      if (most > 1) {
        button(x + 16, top + height - 52, (width - 40) / 2, words.back, () => { page = Math.max(0, page - 1); }, page > 0);
        button(x + 24 + (width - 40) / 2, top + height - 52, (width - 40) / 2, words.next, () => { page = Math.min(most - 1, page + 1); }, page + 1 < most);
      }
      controls.slice(2).forEach((control) => controlFace(d, control));
    }
    opener(d);
    const spoken = panel === 'guide' ? guide.spoken : '';
    const next = JSON.stringify([spoken, controls.map(({ run, ...value }) => value)]);
    if (next !== stamp) {
      stamp = next;
      const first = panel === 'guide' ? controls.find((c) => c.look === 'main') : asked && controls[1];
      const order = first ? [first, ...controls.filter((c) => c !== first)] : controls;
      wx.setPlayerControls?.([...order.filter((c) => c.enabled).map((c) => ({ ...c, run: () => {
        const current = controls.find((value) => value.label === c.label && value.x === c.x && value.y === c.y);
        if (current?.enabled) current.run();
        invalidate();
      } })), ...(spoken ? [{ ...face, label: spoken, run() {} }] : [])]);
    }
    ctx.restore();
  }
  function touch(kind, x, y) {
    if (kind === 'down') {
      const hit = controls.find((c) => c.enabled && x >= c.x && x <= c.x + c.width && y >= c.y && y <= c.y + c.height);
      const { menu } = bounds, again = panel === 'guide' && hit === controls[1] && Date.now() - openedAt < 350;
      finger = !!panel || !!hit || (x >= menu.x && x <= menu.x + menu.width && y >= menu.y && y <= menu.y + menu.height);
      from = panel === 'guide' && !hit ? x : null;
      if (hit && !again) { hit.run(); invalidate(); }
      return finger;
    }
    const consumed = finger || !!panel;
    if (kind === 'up' && from !== null && panel === 'guide' && Math.abs(x - from) > 44) {
      guide.turn(x < from ? 1 : -1);
      invalidate();
    }
    if (kind === 'up' || kind === 'cancel') { finger = false; from = null; }
    return consumed;
  }
  resize(wx.getWindowInfo());
  wx.onKeyDown?.((event) => {
    if (event.repeat) return;
    if (event.key === 'Escape') { if (panel) close(); else open(); }
    else if (event.key === '?') help();
    else if (panel === 'guide' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) { guide.turn(event.key === 'ArrowRight' ? 1 : -1); invalidate(); }
  });
  return { resize, draw, touch, open, help, close, get blocked() { return local && !!panel; }, get opened() { return !!panel; }, get bounds() { return bounds; } };
};
